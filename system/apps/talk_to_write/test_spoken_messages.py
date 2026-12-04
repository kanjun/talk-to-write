import json
import os
import tempfile

# Everything the app writes while these run goes to a throwaway folder, never real writing.
os.environ["TALK_TO_WRITE_DATA_DIR"] = tempfile.mkdtemp(prefix="ttw-test-", dir="/var/tmp")

from talk_to_write import editor, runner  # noqa: E402

ESSAY = '---\ntitle: "Notes on a slow kettle"\n---\n\nFirst paragraph.\n\nThe kettle takes forever. Waiting became the ritual.\n\nLast paragraph.\n'


def test_spoken_selection_goes_to_the_essays_thinking_chat(monkeypatch):
    received = []
    monkeypatch.setattr(runner, "read_item", lambda *args: (ESSAY, 0.0))

    def submit(side, kind, item_id, text, request_id, **kwargs):
        received.append((side, kind, item_id, text, kwargs))
        return {"entry": {"side": side, "kind": kind, "id": item_id}, "messages": []}

    monkeypatch.setattr(runner.thinking, "submit", submit)
    context = {
            "side": "canvas",
            "view": "doc",
            "item": {"kind": "doc", "id": "slow-kettle", "title": "Notes on a slow kettle"},
            "pointing": {"what": "text", "text": "takes forever", "in_passage": "The kettle takes forever. Waiting became the ritual."},
        }
    response = runner.app.test_client().post("/api/say", json={"text": "I don't love this.", "context": context, "cid": "spoken-selection"})
    assert response.status_code == 200
    assert response.get_json()["thinking"]["entry"]["id"] == "slow-kettle"
    side, kind, item_id, text, options = received[0]
    assert (side, kind, item_id, text) == ("canvas", "doc", "slow-kettle", "I don't love this.")
    assert options["context"]["pointing"] == context["pointing"]
    assert options["how"] == "spoken"
    assert "First paragraph." in runner.thinking_entry(side, kind, item_id)["body"]
    assert "Last paragraph." in runner.thinking_entry(side, kind, item_id)["body"]


def test_speech_outside_an_essay_does_not_start_a_general_agent(monkeypatch):
    calls = []
    monkeypatch.setattr(runner.thinking, "submit", lambda *args, **kwargs: calls.append(args))
    response = runner.app.test_client().post("/api/say", json={"text": "My thought", "context": {"view": "list"}})
    assert response.status_code == 400
    assert "Open a document" in response.get_json()["error"]
    assert calls == []
    assert runner.app.test_client().get("/api/chat").status_code == 404


def test_suggested_edits_match_visible_passages_without_losing_footnotes(monkeypatch):
    calls = []
    monkeypatch.setattr(runner.editor, "busy", lambda *args: False)
    monkeypatch.setattr(runner.editor, "start", lambda *args: calls.append(args) or 1)
    monkeypatch.setattr(runner.hub, "publish", lambda event: None)
    client = runner.app.test_client()
    for label in ("1", "kettle-history"):
        passage = f"The kettle sat on the stove all morning, humming but never boiling.[^{label}] Nobody minded the wait."
        document = f"---\ntitle: Essay\n---\n\nBefore.\n\n{passage}\n\nAfter."
        monkeypatch.setattr(runner, "read_item", lambda *args: (document, 0.0))
        visible = passage.replace(f"[^{label}]", "")
        response = client.post("/api/suggest", json={"id": "essay", "scope": visible})
        assert response.status_code == 200
        assert calls[-1][4] == passage  # The model still sees the footnote in source.
        assert passage in calls[-1][3]
    # A genuine numeral is meaningful text, not a footnote marker to discard.
    count = len(calls)
    response = client.post("/api/suggest", json={"id": "essay", "scope": "The kettle sat 1 on the stove all morning"})
    assert response.status_code == 400
    assert len(calls) == count


def test_a_long_edit_prompt_goes_in_on_stdin_with_the_writers_samples(monkeypatch, tmp_path):
    (tmp_path / "voice").mkdir()
    bank = tmp_path / "voice" / "passages.jsonl"
    sample = " ".join(f"word{i}" for i in range(30000))  # well past one argument's 128 KiB
    bank.write_text(json.dumps({"text": sample, "title": "A sample piece", "kind": "essay"}) + "\n")
    seen = {}

    class Done:
        returncode, stderr = 0, ""
        stdout = json.dumps({"type": "result", "subtype": "success", "is_error": False, "result": '{"edits": []}',
                             "total_cost_usd": 0.0, "usage": {"input_tokens": 1, "output_tokens": 1}})

    def fake_run(argv, *, input, **kwargs):
        seen["argv"], seen["stdin"] = argv, input
        return Done()

    monkeypatch.setattr(editor.subprocess, "run", fake_run)
    edits = editor.Editor(tmp_path).edit_section("A short section.", "A title", "Guide.", False)
    assert edits == []
    assert max(len(a) for a in seen["argv"]) < 128 * 1024
    assert "word29999" in seen["stdin"] and "A sample piece" in seen["stdin"]


def test_without_samples_edits_follow_the_drafts_own_voice(tmp_path):
    prompt = editor.build_prompt("A section.", "A title", editor.PassageBank(tmp_path / "none.jsonl").voice_sample(), [], False)
    assert "No samples of the writer's other writing were supplied" in prompt
    assert "<section>\nA section.\n</section>" in prompt


def test_removed_categories_are_refused(monkeypatch):
    client = runner.app.test_client()
    assert client.get("/talkback").status_code == 404
    response = client.get("/api/doc?side=notes&kind=note&id=anything")
    assert response.status_code == 400
    assert client.post("/api/thinking", json={"side": "notes", "kind": "note", "id": "x", "text": "hi", "request_id": "r1"}).status_code == 400


def test_attachment_script_is_served():
    response = runner.app.test_client().get('/static/thinking-images.js')
    assert response.status_code == 200
    assert b'class ThinkingAttachments' in response.data
