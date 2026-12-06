"""Conversation behavior through the same interface used by the writing app."""

import json
import threading
from pathlib import Path
from types import SimpleNamespace

import pytest

from talk_to_write import thinking
from talk_to_write.codex_completion import ThinkingAnswer, ThinkingError
from talk_to_write.thinking_context import history_messages


def answer(text: str = "A thought to explore.", *, changes: bool = False) -> ThinkingAnswer:
    return ThinkingAnswer.model_validate({
        "reply": text,
        "changes": [{"find": "before", "replace": "after", "why": "Your wording.", "source_message_ids": ["one"]}] if changes else [],
    })


def setup_conversation(tmp_path: Path, monkeypatch: pytest.MonkeyPatch, responses: list):
    workers, prompts, proposals = [], [], []
    document = {"body": "before"}
    real_thread = threading.Thread

    def make_thread(**kwargs):
        worker = real_thread(**kwargs)
        workers.append(worker)
        return worker

    class Completion:
        def __init__(self):
            self.cancelled = threading.Event()

        def cancel(self):
            self.cancelled.set()

        def complete(self, prompt, **kwargs):
            prompts.append(json.loads(prompt))
            value = responses.pop(0)
            if isinstance(value, ThinkingError):
                raise value
            return value() if callable(value) else value

    monkeypatch.setattr(thinking.EssayIntentions, "schedule", lambda *args: None)
    provider = SimpleNamespace(key="test", name="Test", account_dir=tmp_path,
                               models=[{"id": "model", "label": "Model"}], default_model="model", completion=Completion)
    monkeypatch.setattr(thinking, "connected_providers", lambda: ([provider], {}))
    monkeypatch.setattr(thinking, "threading", SimpleNamespace(RLock=threading.RLock, Thread=make_thread))

    def read(side, kind, item_id):
        if document.get("missing"):
            raise ThinkingError("The piece was moved.")
        return {"body": document["body"], "title": item_id}

    def propose(data):
        if document.get("proposal_failure"):
            raise OSError("Writing is temporarily unavailable.")
        proposals.append(data)
        return {"ids": ["suggestion"], "not_found": []}

    manager = thinking.Thinking(tmp_path / "thinking", read, propose)
    return SimpleNamespace(manager=manager, workers=workers, prompts=prompts, document=document, proposals=proposals)


def finish(worker: threading.Thread) -> None:
    worker.join(timeout=5)
    assert not worker.is_alive(), "The thinking request did not terminate."


def test_completed_request_is_not_run_twice(tmp_path, monkeypatch):
    case = setup_conversation(tmp_path, monkeypatch, [answer()])
    case.manager.submit("canvas", "doc", "essay", "My thought.", "one")
    finish(case.workers[0])
    repeated = case.manager.submit("canvas", "doc", "essay", "My thought.", "one")
    assert len(case.workers) == 1
    assert len(repeated["messages"]) == 2
    assert case.prompts[0]["messages"][0]["text"] == "My thought."
    assert "request" not in case.prompts[0]  # A long dictated answer is sent once.


def test_speech_selection_history_and_voice_reach_the_model(tmp_path, monkeypatch):
    case = setup_conversation(tmp_path, monkeypatch, [answer()])
    earlier = {"id": "old-speech", "role": "user", "text": "Keep the anger.", "at": 1, "imported": True}
    case.manager.read_history = lambda *args: [earlier]
    case.manager.read_context = lambda entry: {"voice": {"guide": "Concrete language", "samples": [{"text": "The writer's finished prose"}]}}
    selection = {"pointing": {"text": "before", "in_passage": "before"}}
    case.manager.submit("canvas", "doc", "essay", "Make this clearer.", "speech", context=selection, how="spoken")
    finish(case.workers[0])
    prompt = case.prompts[0]
    assert prompt["entry"]["body"] == "before"
    assert "voice" not in prompt
    assert prompt["messages"][0]["text"] == "Keep the anger."
    assert prompt["messages"][1]["context"] == selection
    assert prompt["messages"][1]["how"] == "spoken"
    for _ in range(2):
        saved = case.manager.get("canvas", "doc", "essay")
        assert [m["id"] for m in saved["messages"]].count("old-speech") == 1


def test_followup_can_see_its_previous_suggestion_and_the_current_essay(tmp_path, monkeypatch):
    case = setup_conversation(tmp_path, monkeypatch, [answer(changes=True), answer()])
    case.manager.submit("canvas", "doc", "essay", "Rewrite this.", "one")
    finish(case.workers[0])
    case.document["body"] = "My own revision, not the proposed wording."
    case.manager.submit("canvas", "doc", "essay", "Your suggestion sounds generic.", "two")
    finish(case.workers[1])
    followup = case.prompts[1]
    previous = next(m for m in followup["messages"] if m["role"] == "assistant")
    assert previous["changes"][0]["replace"] == "after"
    assert followup["entry"]["body"] == "My own revision, not the proposed wording."


def test_legacy_history_stays_with_its_essay_and_retains_the_selection():
    records = [
        {"id": "a", "text": "My words", "at": "2026-11-30T09:00:00Z", "context": {
            "side": "canvas", "view": "doc", "item": {"id": "essay"}, "pointing": {"text": "selected"}}},
        {"id": "b", "text": "Other essay", "context": {"side": "canvas", "view": "doc", "item": {"id": "other"}}},
        {"id": "c", "text": "Already in Thinking", "context": {"side": "canvas", "view": "doc", "item": {"id": "essay"}, "thinking_request_id": "new"}},
    ]
    messages = history_messages(records, "canvas", "essay", Path("transcript.jsonl"))
    assert len(messages) == 1
    assert messages[0]["text"] == "My words"
    assert messages[0]["source"]["record_id"] == "a"
    assert messages[0]["context"]["pointing"]["text"] == "selected"


def test_a_request_id_cannot_change_its_message(tmp_path, monkeypatch):
    case = setup_conversation(tmp_path, monkeypatch, [answer()])
    case.manager.submit("canvas", "doc", "essay", "First thought.", "one")
    finish(case.workers[0])
    with pytest.raises(ThinkingError, match="different message"):
        case.manager.submit("canvas", "doc", "essay", "A different thought.", "one")


def test_failed_first_reply_can_retry_without_another_user_message(tmp_path, monkeypatch):
    case = setup_conversation(tmp_path, monkeypatch, [ThinkingError("Unavailable"), answer()])
    case.manager.submit("canvas", "doc", "essay", "", "one", begin=True)
    finish(case.workers[0])
    assert case.manager.get("canvas", "doc", "essay")["status"] == "failed"
    case.manager.submit("canvas", "doc", "essay", "", "one", begin=True)
    finish(case.workers[1])
    value = case.manager.get("canvas", "doc", "essay")
    assert value["status"] == "idle"
    assert len(value["messages"]) == 2


@pytest.mark.parametrize("mode", ["changed", "missing", "proposal_failure"])
def test_valid_replies_survive_changes_to_the_writing_target(tmp_path, monkeypatch, mode):
    def complete():
        case.document.update({"body": "a revised draft"} if mode == "changed" else {mode: True})
        return answer(changes=True)

    case = setup_conversation(tmp_path, monkeypatch, [complete])
    case.manager.submit("canvas", "doc", "essay", "Propose an edit.", "one")
    finish(case.workers[0])
    value = case.manager.get("canvas", "doc", "essay")
    assert value["status"] == "idle"
    assert value["messages"][-1]["raw"]["reply"] == "A thought to explore."
    assert value["messages"][-1]["changes"][0]["replace"] == "after"
    assert value["messages"][-1]["warnings"]
    assert case.proposals == []


def test_finishing_old_run_cannot_unregister_the_next_reply(tmp_path, monkeypatch):
    first_finished, release_first, second_started, release_second = [threading.Event() for _ in range(4)]

    def second_reply():
        second_started.set()
        assert release_second.wait(timeout=5)
        return answer("Second reply.")

    case = setup_conversation(tmp_path, monkeypatch, [answer("First reply."), second_reply])
    original_finish = case.manager._finish

    def delayed_return(identity, request_id, *args):
        original_finish(identity, request_id, *args)
        if request_id == "one":
            first_finished.set()
            assert release_first.wait(timeout=5)

    monkeypatch.setattr(case.manager, "_finish", delayed_return)
    try:
        case.manager.submit("canvas", "doc", "essay", "First thought.", "one")
        assert first_finished.wait(timeout=5)
        case.manager.submit("canvas", "doc", "essay", "Second thought.", "two")
        assert second_started.wait(timeout=5)
        release_first.set()
        finish(case.workers[0])
        assert case.manager.get("canvas", "doc", "essay")["status"] == "running"
    finally:
        release_first.set()
        release_second.set()
        for worker in case.workers:
            finish(worker)
    assert case.manager.get("canvas", "doc", "essay")["status"] == "idle"


def test_image_only_message_and_followup_retain_the_image(tmp_path, monkeypatch):
    case = setup_conversation(tmp_path, monkeypatch, [answer(), answer()])
    app, workers, prompts = case.manager, case.workers, case.prompts
    metadata = {"id": "a" * 32, "name": "screenshot.png", "url": "/api/thinking/images/" + "a" * 32}
    monkeypatch.setattr(app.images, "get", lambda identity: metadata)
    monkeypatch.setattr(app.images, "path", lambda identity, **kwargs: tmp_path / "image.png")
    app.submit("canvas", "doc", "essay", "", "image-one", attachments=[metadata["id"]])
    workers[-1].join(timeout=5)
    assert app.get("canvas", "doc", "essay")["messages"][0]["attachments"] == [metadata]
    app.submit("canvas", "doc", "essay", "What about the diagram?", "image-two")
    workers[-1].join(timeout=5)
    assert prompts[-1]["messages"][0]["attachments"][0]["image_number"] == 1
    with pytest.raises(ThinkingError):
        app.submit("canvas", "doc", "essay", "", "image-one", attachments=[])
