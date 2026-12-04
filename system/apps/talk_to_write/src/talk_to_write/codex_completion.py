"""Short-lived thinking calls on the user's existing ChatGPT/Codex account.

Codex owns authentication. This module never reads a token or API key. The
thinking prompt replaces the built-in instructions, in an empty working
directory with project guidance and automatic skills context disabled.
"""

import json
import os
import signal
import subprocess
import sys
import tempfile
import threading
import urllib.error
import urllib.request
from pathlib import Path

from pydantic import BaseModel, ConfigDict, Field, ValidationError


class ThinkingError(RuntimeError):
    """A thinking request could not be completed."""


class EssayChange(BaseModel):
    model_config = ConfigDict(extra="forbid")

    find: str
    replace: str
    why: str
    source_message_ids: list[str]


class ThinkingAnswer(BaseModel):
    model_config = ConfigDict(extra="forbid")

    reply: str = Field(min_length=1)
    changes: list[EssayChange]


def chat_request(path: str) -> dict:
    try:
        with urllib.request.urlopen("http://127.0.0.1:8010" + path, timeout=20) as res:
            return json.load(res)
    except (urllib.error.URLError, TimeoutError, ValueError) as exc:
        raise ThinkingError("The account settings aren't answering. Try again shortly.") from exc


def subscription_account() -> tuple[str, Path]:
    """Resolve account metadata only; Codex itself reads its own credentials."""
    index = chat_request("/api/accounts")
    rows = [
        a for a in index.get("accounts", [])
        if a.get("harness") == "codex" and a.get("reauth_method") == "chatgpt"
    ]
    if not rows:
        raise ThinkingError("Connect your ChatGPT subscription in Studio to use Thinking.")
    chosen = next(
        (a for a in rows if a["id"] == index.get("default")),
        next((a for a in rows if a["id"] == index.get("mru")), rows[0]),
    )
    account_id = str(chosen["id"])
    if not account_id.isalnum():
        raise ThinkingError("The OpenAI account could not be identified.")
    account_dir = Path.home() / ".minds" / "accounts" / account_id
    if not account_dir.is_dir():
        raise ThinkingError("Your ChatGPT sign-in isn't available on this workspace.")
    return account_id, account_dir


def offered_models(account_id: str) -> list[dict]:
    rows = chat_request(f"/api/accounts/{account_id}/model-options").get("options", [])
    models = [
        {"id": row["id"], "label": row.get("label", row["id"])}
        for row in rows if row.get("in_picker", True) and isinstance(row.get("id"), str)
    ]
    if not models:
        raise ThinkingError("Your subscription's model list isn't available. Try again shortly.")
    return models


class CodexCompletion:
    """Own exactly one subprocess, including cancellation and a bounded lifetime."""

    def __init__(self) -> None:
        self.cancelled = threading.Event()
        self._lock = threading.Lock()
        self._process: subprocess.Popen | None = None

    def cancel(self) -> None:
        self.cancelled.set()
        with self._lock:
            process = self._process
            if process is not None and process.poll() is None:
                try:
                    os.killpg(process.pid, signal.SIGKILL)
                except ProcessLookupError:
                    pass

    def complete(
        self, prompt: str, *, account_dir: Path, model: str, run_dir: Path, images: list[Path] | None = None,
        suggestions_path: Path | None = None,
    ) -> ThinkingAnswer:
        raw = self._execute(prompt, account_dir=account_dir, model=model, run_dir=run_dir,
                            images=images, suggestions_path=suggestions_path,
                            instructions=Path(__file__).with_name("thinking-prompt.md"),
                            schema=ThinkingAnswer.model_json_schema())
        try:
            return ThinkingAnswer.model_validate_json(raw)
        except ValidationError as exc:
            raise ThinkingError("The reply wasn't complete. Your message is saved; please retry.") from exc

    def _execute(
        self, prompt: str, *, account_dir: Path, model: str, run_dir: Path,
        instructions: Path, schema: dict, images: list[Path] | None = None,
        suggestions_path: Path | None = None,
    ) -> str:
        run_dir.mkdir(parents=True, exist_ok=True)
        package = Path(__file__).parent
        answer_file = run_dir.resolve() / "answer.json"
        prompt_file = instructions
        schema_file = run_dir.resolve() / "response-schema.json"
        schema_file.write_text(json.dumps(schema))
        env = {
            key: value for key, value in os.environ.items()
            if key not in {"OPENAI_API_KEY", "MAIN_CLAUDE_SESSION_ID"}
            and not key.startswith("MNGR_")
        }
        env["CODEX_HOME"] = str(account_dir)
        argv = [
            "codex", "exec", "--ignore-user-config", "--ignore-rules", "--ephemeral",
            "--skip-git-repo-check", "--sandbox", "read-only", "--color", "never",
            "--model", model,
            "-c", f"model_instructions_file={json.dumps(str(prompt_file.resolve()))}",
            "-c", "model_reasoning_effort=\"high\"",
            "-c", "project_doc_max_bytes=0",
            "-c", "skills.include_instructions=false",
            "-c", "skills.bundled.enabled=false",
            "-c", "features.shell_tool=false",
            "-c", "web_search=\"disabled\"",
            "--output-schema", str(schema_file),
            "--output-last-message", str(answer_file), "--json", "-",
        ]
        if suggestions_path is not None:
            # own-process: server -- Codex communicates with this essay-scoped MCP server over stdio; an import cannot serve that protocol.
            argv[2:2] = [
                "-c", f"mcp_servers.essay_suggestions.command={json.dumps(sys.executable)}",
                "-c", 'mcp_servers.essay_suggestions.default_tools_approval_mode="writes"',
                "-c", "mcp_servers.essay_suggestions.args=" + json.dumps([
                    str((package / "suggestion_lookup.py").resolve()), str(suggestions_path.resolve())]),
            ]
        for image in reversed(images or []):
            argv[2:2] = ["--image", str(image.resolve())]
        (run_dir / "settings.json").write_text(json.dumps({"model": model, "effort": "high"}))
        (run_dir / "input.json").write_text(prompt)
        (run_dir / "instructions.md").write_text(prompt_file.read_text())
        with tempfile.TemporaryDirectory(prefix="ttw-thinking-") as cwd:
            with (run_dir / "events.jsonl").open("w") as out, (run_dir / "stderr.log").open("w") as err:
                with self._lock:
                    if self.cancelled.is_set():
                        raise ThinkingError("Thinking was stopped. Your message is saved.")
                    self._process = subprocess.Popen(
                        argv, cwd=cwd, env=env, stdin=subprocess.PIPE,
                        stdout=out, stderr=err, text=True, start_new_session=True,
                    )
                    process = self._process
                try:
                    process.communicate(input=prompt, timeout=300)
                except subprocess.TimeoutExpired as exc:
                    try:
                        os.killpg(process.pid, signal.SIGKILL)
                    except ProcessLookupError:
                        pass
                    process.communicate()
                    raise ThinkingError("The reply took too long. Your message is saved; you can retry.") from exc
                finally:
                    with self._lock:
                        self._process = None
        if self.cancelled.is_set():
            raise ThinkingError("Thinking was stopped. Your message is saved.")
        if process.returncode != 0 or not answer_file.exists():
            failure = (run_dir / "stderr.log").read_text()
            if "input_too_large" in failure or "context_length_exceeded" in failure:
                raise ThinkingError("This conversation's context is too large for the model. Your message is saved; the attached context needs to be reduced.")
            raise ThinkingError("OpenAI couldn't finish this reply. Your message is saved; try again or check your Studio sign-in.")
        try:
            return answer_file.read_text()
        except (OSError, ValidationError) as exc:
            raise ThinkingError("The reply wasn't complete. Your message is saved; please retry.") from exc
