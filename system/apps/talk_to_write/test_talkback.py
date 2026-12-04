import os
import tempfile

# The app writes to a throwaway folder while these run, never real writing.
os.environ.setdefault("TALK_TO_WRITE_DATA_DIR", tempfile.mkdtemp(prefix="ttw-test-", dir="/var/tmp"))

from talk_to_write import runner, talkback  # noqa: E402


def test_settings_start_neutral_and_add_nothing_for_the_chat(tmp_path):
    settings = talkback.load_settings(tmp_path)
    assert settings == {"mode": "off", "dials": dict.fromkeys(talkback.DIALS, 50)}
    assert talkback.chat_lines(settings) == ""


def test_saved_settings_reach_the_writing_chat(tmp_path):
    talkback.save_settings(tmp_path, {"mode": "challenge", "dials": {"fast": 5, "grounded": 250}})
    settings = talkback.load_settings(tmp_path)
    assert settings["dials"]["grounded"] == 100 and settings["dials"]["affirm"] == 50
    lines = talkback.chat_lines(settings)
    assert lines.startswith("Talking back, mode: " + talkback.MODES["challenge"])
    assert "strongly answer in a sentence or two (5/100)" in lines
    assert "strongly go wild, with surprising leaps (100/100)" in lines
    talkback.save_settings(tmp_path, {"mode": "nonsense", "dials": {"fast": 80}})
    assert "mode:" not in talkback.chat_lines(talkback.load_settings(tmp_path))


def test_settings_saved_by_an_older_page_drop_unknown_fields(tmp_path):
    (tmp_path / "talkback-settings.json").write_text('{"mode": "clarify", "dials": {"asks": 10}, "room": ["Someone"]}')
    settings = talkback.load_settings(tmp_path)
    assert settings == {"mode": "clarify", "dials": {**dict.fromkeys(talkback.DIALS, 50), "asks": 10}}
    assert "Someone" not in talkback.chat_lines(settings)


def test_settings_round_trip_through_the_app(tmp_path, monkeypatch):
    monkeypatch.setattr(runner, "DATA_DIR", tmp_path)
    client = runner.app.test_client()
    saved = client.put("/api/talk-settings", json={"mode": "expand", "dials": {"explore": 0}}).get_json()
    assert saved["mode"] == "expand" and saved["dials"]["explore"] == 0
    assert client.get("/api/talk-settings").get_json() == saved
    assert runner.thinking_context({})["reply_preferences"].startswith("Talking back, mode: Expand")
