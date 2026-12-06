"""One saved thinking conversation per piece, with no resident model per piece."""

import hashlib
import json
import threading
import time
import uuid
from collections.abc import Callable
from pathlib import Path

from talk_to_write.codex_completion import ThinkingAnswer, ThinkingError
from talk_to_write.thinking_providers import Completion, Provider, connected_providers

from talk_to_write.thinking_images import ThinkingImages
from talk_to_write.thinking_focus import recent_messages
from talk_to_write.essay_intentions import EssayIntentions


# How long a read of the connected accounts is reused before asking Studio again.
ACCOUNTS_TTL = 30.0


def save_json(path: Path, value: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(value, ensure_ascii=False, indent=1))
    tmp.replace(path)


def revision(body: str) -> str:
    return hashlib.sha256(body.encode()).hexdigest()


class Thinking:
    """Own conversation identity, messages, retries, and proposal submission.

    The application supplies its existing document reader and suggestion writer.
    The model returns proposed edits and can look up saved suggestion decisions.
    It cannot write to the essay itself.
    """

    def __init__(
        self,
        root: Path,
        read_entry: Callable[[str, str, str], dict],
        propose: Callable[[dict], dict],
        *,
        read_history: Callable[[str, str, str], list[dict]] | None = None,
        read_context: Callable[[dict], dict] | None = None,
        suggestions_path: Callable[[str, str], Path] | None = None,
    ) -> None:
        self.root = root
        self.images = ThinkingImages(root / "images")
        self.intentions = EssayIntentions(root / "intentions")
        self.read_entry = read_entry
        self.propose = propose
        self.read_history = read_history
        self.read_context = read_context
        self.suggestions_path = suggestions_path
        self._lock = threading.RLock()
        self._active: dict[str, Completion] = {}
        self._accounts: tuple[float, list[Provider], dict[str, str]] | None = None

    def _connected(self) -> tuple[list[Provider], dict[str, str]]:
        """Connected accounts, re-read at most every ACCOUNTS_TTL seconds.

        Connecting or switching an account in Studio takes effect within that
        window without restarting the app. If the account settings don't answer,
        the last good answer keeps Thinking working.
        """
        now = time.monotonic()
        with self._lock:
            cached = self._accounts
        if cached is not None and now - cached[0] < ACCOUNTS_TTL:
            return cached[1], cached[2]
        try:
            providers, problems = connected_providers()
        except ThinkingError:
            if cached is None:
                raise
            # Keep the last good answer for another full window rather than asking again on every read:
            # each attempt can block for the account settings' whole timeout.
            with self._lock:
                self._accounts = (now, cached[1], cached[2])
            return cached[1], cached[2]
        with self._lock:
            self._accounts = (now, providers, problems)
        return providers, problems

    def _resolve(self) -> tuple[dict, Provider | None, dict[str, Provider]]:
        """The settings to show, the account the chosen model runs on, and every model's account.

        When the chosen model's account can't be loaded, the account is None and the
        settings carry its error: the picker still opens, listing that model as
        unavailable, so the writer can move to another account's model.
        """
        providers, problems = self._connected()
        labelled = len(providers) > 1
        models, by_model = [], {}
        for provider in providers:
            for m in provider.models:
                if m["id"] in by_model:
                    continue
                by_model[m["id"]] = provider
                label = m["label"]
                if labelled and not label.startswith(provider.name):
                    label = f"{label} ({provider.name})"
                models.append({"id": m["id"], "label": label, "provider": provider.key})
        path = self.root / "settings.json"
        with self._lock:
            saved = json.loads(path.read_text()) if path.exists() else {}
        model = saved.get("model")
        # Settings saved before Claude was supported have no provider; they were all ChatGPT.
        saved_key = saved.get("provider", "chatgpt")
        error = None
        if model not in by_model:
            same_account = next((p for p in providers if p.key == saved_key), None)
            if model and saved_key in problems:
                error = problems[saved_key]
                models.append({"id": model, "label": f"{model} (unavailable)", "provider": saved_key})
            elif model and same_account is not None:
                # A model the account no longer offers: stay on that account.
                model = same_account.default_model
            else:
                model = providers[0].default_model
        provider = by_model.get(model) if error is None else None
        if not saved and provider is not None:
            # Bind the model the writer starts on to its account, so if that account later fails the
            # model shows as unavailable instead of replies quietly moving to the other account.
            with self._lock:
                if not path.exists():
                    save_json(path, {"model": model, "provider": provider.key})
        settings = {"model": model, "effort": "high", "models": models,
                    "connection": provider.name + " subscription" if provider else "Unavailable"}
        if error is not None:
            settings["error"] = error
        return settings, provider, by_model

    def settings(self) -> dict:
        return self._resolve()[0]

    def set_model(self, model: str) -> dict:
        settings, _, by_model = self._resolve()
        provider = by_model.get(model)
        if provider is None:
            raise ThinkingError("That model isn't offered by your connected accounts.")
        with self._lock:
            save_json(self.root / "settings.json", {"model": model, "provider": provider.key})
        return {**settings, "model": model, "connection": provider.name + " subscription"}

    def _identity(self, side: str, item_id: str) -> str:
        path = self.root / "entries.json"
        index = json.loads(path.read_text()) if path.exists() else {}
        key = json.dumps([side, item_id])
        if key not in index:
            index[key] = uuid.uuid4().hex
            save_json(path, index)
        return index[key]

    def _path(self, conversation_id: str) -> Path:
        return self.root / "conversations" / f"{conversation_id}.json"

    def _load(self, side: str, kind: str, item_id: str) -> dict:
        identity = self._identity(side, item_id)
        path = self._path(identity)
        value: dict = json.loads(path.read_text()) if path.exists() else {
            "id": identity, "entry": {"side": side, "kind": kind, "id": item_id},
            "messages": [], "status": "idle", "request_id": None, "error": None,
        }
        if self.read_history and not value.get("history_imported"):
            existing = {m["id"] for m in value["messages"]}
            imported = [m for m in self.read_history(side, kind, item_id) if m["id"] not in existing]
            value["messages"] = sorted(imported + value["messages"], key=lambda m: m.get("at", 0))
            value["history_imported"] = True
            save_json(path, value)
        if value["status"] == "running" and identity not in self._active:
            value["status"] = "failed"
            value["error"] = "The app restarted before this reply finished. Your message is saved; you can retry."
            save_json(path, value)
        return value

    def get(self, side: str, kind: str, item_id: str) -> dict:
        with self._lock:
            value = self._load(side, kind, item_id)
            memory = self.intentions.read(value['id'])
            return {**value, 'essay_intentions': memory['intentions'],
                    'intentions_error': (self.root / 'intentions' / value['id'] / 'error.txt').exists()}

    def submit(
        self, side: str, kind: str, item_id: str, text: str, request_id: str,
        *, begin: bool = False, context: dict | None = None, how: str = "typed", attachments: list | None = None,
    ) -> dict:
        if not request_id or len(request_id) > 100 or not all(c.isalnum() or c in "-_" for c in request_id):
            raise ThinkingError("This message couldn't be identified. Please send it again.")
        if not isinstance(text, str) or len(text) > 150000:
            raise ThinkingError("This message is too long. Please send it in smaller parts.")
        images = self.images.resolve(attachments or [])
        if not begin and not text.strip() and not images:
            raise ThinkingError("Write a message before sending.")
        settings, provider, _ = self._resolve()
        if provider is None:
            raise ThinkingError(settings.get("error") or "That model isn't offered by your connected accounts.")
        entry = self.read_entry(side, kind, item_id)
        background = self.read_context(entry) if self.read_context else {}
        with self._lock:
            value = self._load(side, kind, item_id)
            # Entering Thinking is idempotent, including from several clients.
            if begin and any(not m.get("imported") for m in value["messages"]) and not (
                value["status"] == "failed" and value["request_id"] == request_id
            ):
                return value
            previous = next((m for m in value["messages"] if m["id"] == request_id), None)
            if previous and (previous["text"] != text.strip() or previous.get("begin", False) != begin or previous.get("attachments", []) != images):
                raise ThinkingError("This request belongs to a different message. Please send your new thought separately.")
            if previous and (value["request_id"] != request_id or value["status"] in {"running", "idle"}):
                return value
            if value["status"] == "running":
                raise ThinkingError("A reply is already being written for this piece.")
            completion = provider.completion()
            identity = value["id"]
            if not previous:
                value["messages"].append({
                    "id": request_id, "role": "user", "text": text.strip(),
                    "at": time.time(), "begin": begin,
                    "context": context or {}, "how": how, "attachments": images,
                })
            messages = recent_messages(value["messages"])
            image_paths = []
            # Image numbers match the ordered image inputs, including earlier messages.
            for message in messages:
                message["attachments"] = [dict(image) for image in message.get("attachments", [])]
                for image in message["attachments"]:
                    image_paths.append(self.images.path(image["id"], preview=True))
                    image["image_number"] = len(image_paths)
            prompt_context: dict = {
                "reply_preferences": background.get("reply_preferences", []),
                "essay_intentions": self.intentions.read(identity)["intentions"],
                "messages": messages,
                "entry": entry,
            }
            if begin:
                prompt_context["request"] = "Read this piece and offer your intellectual reading and a list of questions."
            prompt = json.dumps(prompt_context, ensure_ascii=False)
            value.update(status="running", request_id=request_id, error=None)
            self._active[identity] = completion
            save_json(self._path(identity), value)
            attempt = uuid.uuid4().hex
            run_dir = self.root / "runs" / identity / attempt
            worker = threading.Thread(
                target=self._run,
                args=(identity, request_id, completion, prompt, entry, settings["model"], run_dir, image_paths,
                      provider.account_dir),
                name="thinking-" + identity[:8], daemon=True,
            )
            worker.start()
            self.intentions.schedule(identity, provider.account_dir, settings['model'], provider.completion)
            return value

    def _run(
        self, identity: str, request_id: str, completion: Completion,
        prompt: str, entry: dict, model: str, run_dir: Path, images: list[Path], account_dir: Path,
    ) -> None:
        try:
            path = self.suggestions_path(entry["side"], entry["id"]) if self.suggestions_path else None
            answer = completion.complete(prompt, account_dir=account_dir, model=model,
                                         run_dir=run_dir, images=images, suggestions_path=path)
            self._finish(identity, request_id, answer, entry, model, run_dir)
        except (ThinkingError, OSError, ValueError) as exc:
            with self._lock:
                path = self._path(identity)
                value = json.loads(path.read_text())
                value.update(status="failed", error=str(exc))
                save_json(path, value)
        finally:
            with self._lock:
                # A new reply may have started after this one's final state was saved.
                if self._active.get(identity) is completion:
                    self._active.pop(identity, None)

    def _finish(
        self, identity: str, request_id: str, answer: ThinkingAnswer,
        entry: dict, model: str, run_dir: Path,
    ) -> None:
        with self._lock:
            completion = self._active.get(identity)
            if completion is not None and completion.cancelled.is_set():
                raise ThinkingError("Thinking was stopped. Your message is saved.")
            path = self._path(identity)
            value = json.loads(path.read_text())
            warnings, proposal_ids = [], []
            changes = [c.model_dump() for c in answer.changes]
            if changes:
                try:
                    current = self.read_entry(value["entry"]["side"], value["entry"]["kind"], value["entry"]["id"])
                    if revision(current["body"]) != revision(entry["body"]):
                        warnings.append("Your draft changed while I was thinking. The proposed wording is saved here; ask me to fit it into the current draft.")
                    else:
                        result = self.propose({
                            **value["entry"], "changes": changes,
                            "thinking_request_id": request_id, "conversation_id": identity,
                        })
                        proposal_ids = result.get("ids", [])
                        if result.get("not_found"):
                            warnings.append("Some suggestions couldn't be placed in the draft. Their wording is saved with this reply.")
                except (ThinkingError, OSError) as exc:
                    warnings.append("The reply is saved, but the suggestions couldn't be submitted: " + str(exc))
            value["messages"].append({
                "id": uuid.uuid4().hex, "role": "assistant", "text": answer.reply,
                "at": time.time(), "model": model, "request_id": request_id,
                "changes": changes, "proposal_ids": proposal_ids, "warnings": warnings,
                "raw": answer.model_dump(), "run": str(run_dir.relative_to(self.root)),
            })
            value.update(status="idle", error=None)
            save_json(path, value)

    def cancel(self, side: str, kind: str, item_id: str, request_id: str) -> dict:
        with self._lock:
            value = self._load(side, kind, item_id)
            if value["request_id"] == request_id:
                completion = self._active.get(value["id"])
                if completion:
                    completion.cancel()
            return value

    def shutdown(self) -> None:
        """Do not leave a model running if the shared application is stopped."""
        self.intentions.shutdown()
        with self._lock:
            for completion in self._active.values():
                completion.cancel()
