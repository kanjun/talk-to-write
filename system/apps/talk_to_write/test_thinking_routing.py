"""Each reply runs on the account behind the chosen model; a broken account is never silently swapped."""

import json
import threading
from types import SimpleNamespace

import pytest

from talk_to_write import thinking
from talk_to_write.codex_completion import ThinkingAnswer, ThinkingError


def provider(key, name, tmp_path, models, completion=None):
    return SimpleNamespace(key=key, name=name, account_dir=tmp_path / key, models=models,
                           default_model=models[0]["id"], completion=completion)


GPT = [{"id": "gpt-6.2-astra", "label": "GPT-6.2-Astra"}]
CLAUDE = [{"id": "opus", "label": "Claude Opus"}, {"id": "sonnet", "label": "Claude Sonnet"}]


@pytest.fixture
def make(tmp_path, monkeypatch):
    state: dict = {}
    monkeypatch.setattr(thinking, "connected_providers", lambda: state["result"])
    monkeypatch.setattr(thinking.EssayIntentions, "schedule", lambda *args: None)

    def build(providers, problems=None):
        state["result"] = (providers, problems or {})
        return thinking.Thinking(tmp_path / "thinking", lambda s, k, i: {"body": "text", "title": i},
                                 lambda data: {"ids": []})
    return build


def test_models_from_both_accounts_are_labelled_once(make, tmp_path):
    manager = make([provider("claude", "Claude", tmp_path, CLAUDE), provider("chatgpt", "ChatGPT", tmp_path, GPT)])
    settings = manager.settings()
    assert settings["model"] == "opus"
    assert settings["connection"] == "Claude subscription"
    assert [m["label"] for m in settings["models"]] == ["Claude Opus", "Claude Sonnet", "GPT-6.2-Astra (ChatGPT)"]


def test_one_account_needs_no_labels(make, tmp_path):
    manager = make([provider("chatgpt", "ChatGPT", tmp_path, GPT)])
    assert [m["label"] for m in manager.settings()["models"]] == ["GPT-6.2-Astra"]
    assert manager.settings()["connection"] == "ChatGPT subscription"


def test_choosing_a_model_remembers_its_account(make, tmp_path):
    manager = make([provider("claude", "Claude", tmp_path, CLAUDE), provider("chatgpt", "ChatGPT", tmp_path, GPT)])
    assert manager.set_model("gpt-6.2-astra")["connection"] == "ChatGPT subscription"
    assert json.loads((tmp_path / "thinking" / "settings.json").read_text()) == {
        "model": "gpt-6.2-astra", "provider": "chatgpt"}
    assert manager.settings()["model"] == "gpt-6.2-astra"
    with pytest.raises(ThinkingError):
        manager.set_model("not-a-model")


@pytest.mark.parametrize("saved", [{"model": "gpt-6.2-astra", "provider": "chatgpt"}, {"model": "gpt-6.2-astra"}])
def test_a_failing_chosen_account_shows_its_error_but_can_be_left(make, tmp_path, saved):
    (tmp_path / "thinking").mkdir()
    (tmp_path / "thinking" / "settings.json").write_text(json.dumps(saved))
    manager = make([provider("claude", "Claude", tmp_path, CLAUDE)],
                   {"chatgpt": "Your subscription's model list isn't available. Try again shortly."})
    settings = manager.settings()
    assert settings["model"] == "gpt-6.2-astra"
    assert "model list isn't available" in settings["error"]
    assert settings["models"][-1] == {"id": "gpt-6.2-astra", "label": "gpt-6.2-astra (unavailable)", "provider": "chatgpt"}
    with pytest.raises(ThinkingError, match="model list isn't available"):
        manager.submit("canvas", "doc", "one", "Hello", "r1")
    assert manager.set_model("opus")["connection"] == "Claude subscription"
    assert "error" not in manager.settings()


def test_a_retired_model_stays_on_its_account(make, tmp_path):
    (tmp_path / "thinking").mkdir()
    (tmp_path / "thinking" / "settings.json").write_text(json.dumps({"model": "gpt-old", "provider": "chatgpt"}))
    manager = make([provider("claude", "Claude", tmp_path, CLAUDE), provider("chatgpt", "ChatGPT", tmp_path, GPT)])
    assert manager.settings()["model"] == "gpt-6.2-astra"


def test_a_disconnected_chosen_account_falls_back_to_the_default(make, tmp_path):
    (tmp_path / "thinking").mkdir()
    (tmp_path / "thinking" / "settings.json").write_text(json.dumps({"model": "gpt-6.2-astra", "provider": "chatgpt"}))
    manager = make([provider("claude", "Claude", tmp_path, CLAUDE)])
    assert manager.settings()["model"] == "opus"


def test_last_good_accounts_are_kept_when_studio_does_not_answer(make, tmp_path, monkeypatch):
    manager = make([provider("chatgpt", "ChatGPT", tmp_path, GPT)])
    assert manager.settings()["model"] == "gpt-6.2-astra"

    def down():
        raise ThinkingError("The account settings aren't answering. Try again shortly.")
    monkeypatch.setattr(thinking, "connected_providers", down)
    monkeypatch.setattr(thinking, "ACCOUNTS_TTL", 0.0)
    assert manager.settings()["model"] == "gpt-6.2-astra"


def test_reply_runs_on_the_chosen_models_account(make, tmp_path, monkeypatch):
    calls = []

    def engine(name):
        class Completion:
            def __init__(self):
                self.cancelled = threading.Event()

            def cancel(self):
                self.cancelled.set()

            def complete(self, prompt, *, account_dir, model, **kwargs):
                calls.append((name, account_dir, model))
                return ThinkingAnswer(reply="ok", changes=[])
        return Completion

    manager = make([provider("claude", "Claude", tmp_path, CLAUDE, engine("claude")),
                    provider("chatgpt", "ChatGPT", tmp_path, GPT, engine("chatgpt"))])
    workers = []
    real_thread = threading.Thread
    monkeypatch.setattr(thinking, "threading", SimpleNamespace(
        RLock=threading.RLock, Thread=lambda **kw: workers.append(real_thread(**kw)) or workers[-1]))
    manager.set_model("gpt-6.2-astra")
    manager.submit("canvas", "doc", "one", "Hello", "r1")
    workers[-1].join(timeout=5)
    manager.set_model("sonnet")
    manager.submit("canvas", "doc", "one", "Again", "r2")
    workers[-1].join(timeout=5)
    assert calls == [("chatgpt", tmp_path / "chatgpt", "gpt-6.2-astra"), ("claude", tmp_path / "claude", "sonnet")]


def test_the_model_a_writer_starts_on_stays_on_its_account_when_that_account_fails(make, tmp_path, monkeypatch):
    # No model was ever chosen: the one shown first is still bound to its account, so a later ChatGPT
    # failure shows it as unavailable instead of sending replies to Claude.
    manager = make([provider("chatgpt", "ChatGPT", tmp_path, GPT), provider("claude", "Claude", tmp_path, CLAUDE)])
    assert manager.settings()["model"] == "gpt-6.2-astra"
    monkeypatch.setattr(thinking, "connected_providers",
                        lambda: ([provider("claude", "Claude", tmp_path, CLAUDE)], {"chatgpt": "ChatGPT is down"}))
    monkeypatch.setattr(thinking, "ACCOUNTS_TTL", 0.0)
    settings = manager.settings()
    assert settings["model"] == "gpt-6.2-astra"
    assert settings["error"] == "ChatGPT is down"
    with pytest.raises(ThinkingError, match="ChatGPT is down"):
        manager.submit("canvas", "doc", "one", "Hello", "r1")


def test_a_failed_account_read_keeps_the_last_good_answer_for_a_full_window(make, tmp_path, monkeypatch):
    manager = make([provider("chatgpt", "ChatGPT", tmp_path, GPT)])
    manager.settings()
    attempts = []

    def down():
        attempts.append(1)
        raise ThinkingError("The account settings aren't answering. Try again shortly.")
    monkeypatch.setattr(thinking, "connected_providers", down)
    manager._accounts = (manager._accounts[0] - thinking.ACCOUNTS_TTL - 1, *manager._accounts[1:])
    for _ in range(3):
        assert manager.settings()["model"] == "gpt-6.2-astra"
    assert len(attempts) == 1
