"""The Claude engine runs isolated: no file or shell tools, its own account, its own MCP server only."""

import json
from pathlib import Path

import pytest

from talk_to_write import claude_completion
from talk_to_write.claude_completion import build_argv, build_message, child_env, final_result


def flag(argv: list[str], name: str) -> str:
    return argv[argv.index(name) + 1]


def test_argv_has_no_tools_settings_or_outside_mcp():
    argv = build_argv(model="opus", instructions="Be helpful.", schema={"type": "object"}, suggestions_path=None)
    assert flag(argv, "--tools") == ""
    assert flag(argv, "--setting-sources") == ""
    assert "--strict-mcp-config" in argv
    assert "--allowedTools" not in argv
    assert "--mcp-config" not in argv
    assert flag(argv, "--system-prompt") == "Be helpful."
    assert flag(argv, "--model") == "opus"


def test_suggestion_lookup_is_the_only_allowed_tool(tmp_path):
    argv = build_argv(model="opus", instructions="x", schema={}, suggestions_path=tmp_path / "s.json")
    assert flag(argv, "--tools") == ""
    assert flag(argv, "--allowedTools") == "mcp__essay_suggestions__lookup_suggestions"
    servers = json.loads(flag(argv, "--mcp-config"))["mcpServers"]
    assert list(servers) == ["essay_suggestions"]
    assert servers["essay_suggestions"]["args"][-1] == str((tmp_path / "s.json").resolve())


def test_images_travel_inline_in_order(tmp_path):
    first, second = tmp_path / "model.jpg", tmp_path / "two.png"
    first.write_bytes(b"jpeg-bytes")
    second.write_bytes(b"png-bytes")
    content = build_message("prompt", [first, second])["message"]["content"]
    assert content[0] == {"type": "text", "text": "prompt"}
    assert [c["source"]["media_type"] for c in content[1:]] == ["image/jpeg", "image/png"]
    assert content[1]["source"]["data"] == "anBlZy1ieXRlcw=="


def test_unreadable_image_formats_are_refused(tmp_path):
    odd = tmp_path / "scan.tiff"
    odd.write_bytes(b"x")
    with pytest.raises(claude_completion.ThinkingError, match="PNG or JPEG"):
        build_message("prompt", [odd])


def test_child_env_keeps_only_the_subscription(monkeypatch, tmp_path):
    for key in ("ANTHROPIC_API_KEY", "ANTHROPIC_BASE_URL", "ANTHROPIC_AUTH_TOKEN", "CLAUDE_CODE_USE_BEDROCK",
                "CLAUDE_CODE_OAUTH_TOKEN", "CLAUDECODE", "MAIN_CLAUDE_SESSION_ID", "MNGR_AGENT_NAME"):
        monkeypatch.setenv(key, "1")
    monkeypatch.setenv("CLAUDE_CONFIG_DIR", "/elsewhere")
    monkeypatch.setenv("PATH", "/usr/bin")
    env = child_env(tmp_path)
    assert env["CLAUDE_CONFIG_DIR"] == str(tmp_path)
    assert env["PATH"] == "/usr/bin"
    assert not [k for k in env if k.startswith(("ANTHROPIC_", "CLAUDE_CODE_", "CLAUDECODE", "MNGR_"))]
    assert "MAIN_CLAUDE_SESSION_ID" not in env


def test_final_result_reads_the_last_result_event(tmp_path):
    events = tmp_path / "events.jsonl"
    events.write_text("\n".join([
        json.dumps({"type": "system"}), "not json",
        json.dumps({"type": "result", "subtype": "success", "structured_output": {"reply": "hi"}}),
    ]))
    assert final_result(events)["structured_output"] == {"reply": "hi"}
    assert final_result(tmp_path / "missing.jsonl") == {}


def test_prose_mentioning_context_limits_is_not_a_context_error(monkeypatch, tmp_path):
    class Done:
        returncode = 0
        pid = 0

        def __init__(self, *args, stdout, **kwargs):
            stdout.write(json.dumps({"type": "result", "subtype": "success", "is_error": False,
                                     "result": "The context has a limit."}) + "\n")

        def communicate(self, **kwargs):
            return None, None

    monkeypatch.setattr(claude_completion.subprocess, "Popen", Done)
    instructions = tmp_path / "prompt.md"
    instructions.write_text("x")
    completion = claude_completion.ClaudeCompletion()
    try:
        completion._execute("p", account_dir=tmp_path, model="opus", run_dir=tmp_path / "run",
                            instructions=instructions, schema={})
    except claude_completion.ThinkingError as exc:
        assert "too large" not in str(exc)
        assert "wasn't complete" in str(exc)
    else:
        raise AssertionError("A reply without structured output must fail.")
    assert Path(tmp_path / "run" / "events.jsonl").exists()
