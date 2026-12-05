"""Short-lived thinking calls on the workspace's Claude subscription.

Same contract as ``codex_completion.CodexCompletion`` so the rest of the app is
unchanged: one ``claude -p`` subprocess per reply, cancellable, bounded in time,
with the thinking prompt replacing the built-in instructions. It runs in an empty
directory with no settings sources, no project guidance, and no built-in tools
except Read (only when images are attached, confined to that directory). Its one
other tool is the essay-scoped, read-only suggestion lookup. Claude owns
authentication: this module only points the child at the account folder.
"""

import json
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import threading
from pathlib import Path

from pydantic import ValidationError

from talk_to_write.codex_completion import ThinkingAnswer, ThinkingError

# The account settings list no model options for Claude, so the picker offers
# Claude Code's model aliases, which always resolve to the latest of each family.
CLAUDE_MODELS = [
    {"id": "opus", "label": "Claude Opus"},
    {"id": "sonnet", "label": "Claude Sonnet"},
    {"id": "fable", "label": "Claude Fable"},
]


def claude_models(account_id: str) -> list[dict]:
    return [dict(m) for m in CLAUDE_MODELS]


class ClaudeCompletion:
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
        env = {
            key: value for key, value in os.environ.items()
            if key not in {"MAIN_CLAUDE_SESSION_ID", "ANTHROPIC_API_KEY", "CLAUDE_CODE_OAUTH_TOKEN"}
            and not key.startswith("MNGR_")
        }
        env["CLAUDE_CONFIG_DIR"] = str(account_dir)
        argv = [
            "claude", "-p", "--output-format", "json", "--no-session-persistence",
            "--model", model, "--effort", "high",
            "--setting-sources", "", "--strict-mcp-config",
            "--system-prompt", instructions.read_text(),
            "--json-schema", json.dumps(schema),
        ]
        allowed: list[str] = []
        if suggestions_path is not None:
            # own-process: server -- Claude communicates with this essay-scoped MCP server over stdio; an import cannot serve that protocol.
            argv += ["--mcp-config", json.dumps({"mcpServers": {"essay_suggestions": {
                "command": sys.executable,
                "args": [str((package / "suggestion_lookup.py").resolve()), str(suggestions_path.resolve())],
            }}})]
            allowed.append("mcp__essay_suggestions__lookup_suggestions")
        image_note = ""
        if images:
            argv += ["--tools", "Read"]
            allowed.append("Read")
            names = [f"image-{n}{image.suffix}" for n, image in enumerate(images, 1)]
            image_note = "\n\nAttached images, by image_number (open each with the Read tool before replying):\n" + "\n".join(
                f"{n}: ./{name}" for n, name in enumerate(names, 1))
        else:
            argv += ["--tools", ""]
        if allowed:
            argv += ["--allowedTools", ",".join(allowed)]
        full_prompt = prompt + image_note
        (run_dir / "settings.json").write_text(json.dumps({"model": model, "effort": "high", "harness": "claude"}))
        (run_dir / "input.json").write_text(full_prompt)
        (run_dir / "instructions.md").write_text(instructions.read_text())
        (run_dir / "response-schema.json").write_text(json.dumps(schema))
        output = run_dir / "result.json"
        with tempfile.TemporaryDirectory(prefix="ttw-thinking-") as cwd:
            for n, image in enumerate(images or [], 1):
                shutil.copyfile(image, Path(cwd) / f"image-{n}{image.suffix}")
            with output.open("w") as out, (run_dir / "stderr.log").open("w") as err:
                with self._lock:
                    if self.cancelled.is_set():
                        raise ThinkingError("Thinking was stopped. Your message is saved.")
                    self._process = subprocess.Popen(
                        argv, cwd=cwd, env=env, stdin=subprocess.PIPE,
                        stdout=out, stderr=err, text=True, start_new_session=True,
                    )
                    process = self._process
                try:
                    process.communicate(input=full_prompt, timeout=300)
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
        try:
            result = json.loads(output.read_text())
        except (OSError, ValueError):
            result = {}
        if process.returncode != 0 or result.get("is_error") or result.get("structured_output") is None:
            detail = (run_dir / "stderr.log").read_text() + str(result.get("result", ""))
            if "prompt is too long" in detail.lower() or "context" in detail.lower() and "limit" in detail.lower():
                raise ThinkingError("This conversation's context is too large for the model. Your message is saved; the attached context needs to be reduced.")
            raise ThinkingError("Claude couldn't finish this reply. Your message is saved; try again or check your Studio sign-in.")
        answer = json.dumps(result["structured_output"])
        (run_dir / "answer.json").write_text(answer)
        return answer
