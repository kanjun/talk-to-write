"""Incremental, essay-scoped memory of the author's explicit broad intentions."""

import json
import threading
import uuid
from pathlib import Path

from pydantic import BaseModel, ConfigDict, Field

from talk_to_write.codex_completion import ThinkingError
from talk_to_write.thinking_providers import Completion
from talk_to_write.thinking_focus import focused_message


class Intention(BaseModel):
    model_config = ConfigDict(extra='forbid')
    text: str = Field(max_length=600)
    source_message_ids: list[str]


class Intentions(BaseModel):
    model_config = ConfigDict(extra='forbid')
    intentions: list[Intention] = Field(max_length=12)


class EssayIntentions:
    def __init__(self, root: Path):
        self.root = root
        self.lock = threading.RLock()
        self.active: dict[str, Completion] = {}

    def read(self, identity: str) -> dict:
        path = self.root / identity / 'summary.json'
        return json.loads(path.read_text()) if path.exists() else {'intentions': [], 'processed': []}

    def schedule(self, identity: str, account: Path, model: str, completion_class: type[Completion]) -> None:
        """Summarize new author messages on the same account and model as the reply."""
        with self.lock:
            if identity in self.active:
                return
            completion = completion_class()
            self.active[identity] = completion
            threading.Thread(target=self._run, args=(identity, account, model, completion),
                             name='essay-intentions-' + identity[:8], daemon=True).start()

    def _run(self, identity: str, account: Path, model: str, completion: Completion) -> None:
        try:
            while not completion.cancelled.is_set():
                conversation = json.loads((self.root.parent / 'conversations' / (identity + '.json')).read_text())
                state = self.read(identity)
                processed = set(state.get('processed', []))
                pending = [m for m in conversation['messages'] if m['role'] == 'user' and m['id'] not in processed][:40]
                if not pending:
                    return
                sources = {m['id']: m for m in conversation['messages'] if m['role'] == 'user'}
                messages = [focused_message(m) for m in pending]
                for message in messages:
                    message.pop('attachments', None)
                    message.pop('changes', None)
                prompt = {'previous_intentions': state['intentions'], 'user_messages': messages}
                run = self.root / identity / 'runs' / uuid.uuid4().hex
                raw = completion._execute(json.dumps(prompt, ensure_ascii=False), account_dir=account,
                                          model=model, run_dir=run,
                                          instructions=Path(__file__).with_name('essay-intentions-prompt.md'),
                                          schema=Intentions.model_json_schema())
                summary = Intentions.model_validate_json(raw)
                notes = []
                for note in summary.intentions:
                    if not note.source_message_ids or any(i not in sources for i in note.source_message_ids):
                        raise ThinkingError('An essay intention did not have a saved user source.')
                    notes.append(note.model_dump())
                state = {'intentions': notes, 'processed': list(dict.fromkeys([*state.get('processed', []), *[m['id'] for m in pending]]))}
                path = self.root / identity / 'summary.json'
                path.parent.mkdir(parents=True, exist_ok=True)
                tmp = path.with_suffix('.tmp')
                tmp.write_text(json.dumps(state, ensure_ascii=False, indent=2))
                tmp.replace(path)
                (path.parent / "error.txt").unlink(missing_ok=True)
        except (ThinkingError, OSError, ValueError) as exc:
            path = self.root / identity / 'error.txt'
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(str(exc))
        finally:
            with self.lock:
                self.active.pop(identity, None)

    def shutdown(self) -> None:
        with self.lock:
            for completion in self.active.values():
                completion.cancel()
