"""Short-lived thinking calls on the workspace's Claude subscription.

Same contract as ``codex_completion.CodexCompletion`` so the rest of the app is
unchanged: one ``claude -p`` subprocess per reply, cancellable, bounded in time,
with the thinking prompt replacing the built-in instructions. It runs in an empty
directory with no settings sources, no project guidance, and no built-in tools at
all: attached images travel inside the message itself, so the model never needs
to open a file. Its one tool is the essay-scoped, read-only suggestion lookup.
Claude owns authentication: this module only points the child at the account
folder, and strips anything from the environment that could swap the
subscription for a key, another endpoint, or a parent session.
"""

import json
import os
import base64
import mimetypes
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


# How long `claude auth status` may take to say what kind of sign-in an account holds.
AUTH_STATUS_TIMEOUT = 20


def is_subscription(account_dir: Path) -> bool:
    """Whether the account folder holds a Claude subscription sign-in, as Claude itself reports it.

    Studio's account list cannot tell: a Console (pay-per-use) browser sign-in is listed the same way as a
    subscription. `claude auth status` reports both as a "claude.ai" sign-in, with a subscription type only for a
    subscription, which is how Studio's own Claude sign-in check tells them apart.
    """
    try:
        done = subprocess.run(["claude", "auth", "status", "--json"], capture_output=True, text=True,
                              timeout=AUTH_STATUS_TIMEOUT, env=child_env(account_dir), cwd=tempfile.gettempdir(),
                              check=False)
        status = json.loads(done.stdout)
    except (OSError, subprocess.TimeoutExpired, ValueError) as exc:
        raise ThinkingError("Couldn't check your Claude sign-in. Try again shortly.") from exc
    return (isinstance(status, dict) and status.get("loggedIn") is True
            and status.get("authMethod") == "claude.ai" and bool(status.get("subscriptionType")))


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
        argv = build_argv(model=model, instructions=instructions.read_text(), schema=schema,
                          suggestions_path=suggestions_path)
        message = build_message(prompt, images or [])
        (run_dir / "settings.json").write_text(json.dumps({"model": model, "effort": "high", "harness": "claude"}))
        (run_dir / "input.json").write_text(prompt)
        (run_dir / "instructions.md").write_text(instructions.read_text())
        (run_dir / "response-schema.json").write_text(json.dumps(schema))
        output = run_dir / "events.jsonl"
        with tempfile.TemporaryDirectory(prefix="ttw-thinking-") as cwd:
            with output.open("w") as out, (run_dir / "stderr.log").open("w") as err:
                with self._lock:
                    if self.cancelled.is_set():
                        raise ThinkingError("Thinking was stopped. Your message is saved.")
                    self._process = subprocess.Popen(
                        argv, cwd=cwd, env=child_env(account_dir), stdin=subprocess.PIPE,
                        stdout=out, stderr=err, text=True, start_new_session=True,
                    )
                    process = self._process
                try:
                    process.communicate(input=json.dumps(message) + "\n", timeout=300)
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
        result = final_result(output)
        if process.returncode != 0 or result.get("is_error") or result.get("subtype") != "success":
            failure = (run_dir / "stderr.log").read_text() + " " + str(result.get("result", ""))
            if "prompt is too long" in failure.lower():
                raise ThinkingError("This conversation's context is too large for the model. Your message is saved; the attached context needs to be reduced.")
            raise ThinkingError("Claude couldn't finish this reply. Your message is saved; try again or check your Studio sign-in.")
        if result.get("structured_output") is None:
            raise ThinkingError("The reply wasn't complete. Your message is saved; please retry.")
        answer = json.dumps(result["structured_output"])
        (run_dir / "answer.json").write_text(answer)
        return answer


# Anything here could replace the subscription with a key, another endpoint or
# provider, or make the child look like part of a parent Claude Code session.
_STRIPPED_PREFIXES = ("ANTHROPIC_", "CLAUDE_CODE_", "CLAUDECODE", "MNGR_", "AWS_BEARER_TOKEN_BEDROCK")
_STRIPPED = {"MAIN_CLAUDE_SESSION_ID", "CLAUDE_CONFIG_DIR"}


def child_env(account_dir: Path) -> dict[str, str]:
    env = {key: value for key, value in os.environ.items()
           if key not in _STRIPPED and not key.startswith(_STRIPPED_PREFIXES)}
    env["CLAUDE_CONFIG_DIR"] = str(account_dir)
    return env


def build_argv(*, model: str, instructions: str, schema: dict, suggestions_path: Path | None) -> list[str]:
    """One isolated, tool-less ``claude -p`` run reading a single message from stdin."""
    argv = [
        "claude", "-p", "--input-format", "stream-json", "--output-format", "stream-json", "--verbose",
        "--no-session-persistence", "--model", model, "--effort", "high",
        "--setting-sources", "", "--strict-mcp-config", "--tools", "",
        "--system-prompt", instructions, "--json-schema", json.dumps(schema),
    ]
    if suggestions_path is not None:
        # own-process: server -- Claude communicates with this essay-scoped MCP server over stdio; an import cannot serve that protocol.
        argv += ["--mcp-config", json.dumps({"mcpServers": {"essay_suggestions": {
            "command": sys.executable,
            "args": [str((Path(__file__).parent / "suggestion_lookup.py").resolve()), str(suggestions_path.resolve())],
        }}}), "--allowedTools", "mcp__essay_suggestions__lookup_suggestions"]
    return argv


def build_message(prompt: str, images: list[Path]) -> dict:
    """The user turn: the prompt, then each image inline in image_number order."""
    content: list[dict] = [{"type": "text", "text": prompt}]
    for image in images:
        media_type = mimetypes.guess_type(image.name)[0]
        if media_type not in {"image/png", "image/jpeg", "image/gif", "image/webp"}:
            raise ThinkingError("One attached image isn't in a format the model can read. Please attach it as PNG or JPEG.")
        content.append({"type": "image", "source": {
            "type": "base64", "media_type": media_type, "data": base64.b64encode(image.read_bytes()).decode()}})
    return {"type": "user", "message": {"role": "user", "content": content}}


def final_result(events: Path) -> dict:
    """The last ``result`` event of a stream-json run, or {} when there is none."""
    result: dict = {}
    try:
        lines = events.read_text().splitlines()
    except OSError:
        return result
    for line in lines:
        try:
            event = json.loads(line)
        except ValueError:
            continue
        if isinstance(event, dict) and event.get("type") == "result":
            result = event
    return result
