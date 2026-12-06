"""Thinking runs on whichever connected account the writer prefers."""

import json
from types import SimpleNamespace

import pytest

from talk_to_write import claude_completion, thinking_providers
from talk_to_write.codex_completion import CodexCompletion, ThinkingError
from talk_to_write.claude_completion import ClaudeCompletion

CHATGPT = {"id": "gpt1", "harness": "codex", "reauth_method": "chatgpt"}
CLAUDE = {"id": "cla1", "harness": "claude", "reauth_method": "subscription"}
GOOGLE = {"id": "goo1", "harness": "antigravity", "reauth_method": "oauth"}


@pytest.fixture
def accounts(monkeypatch, tmp_path):
    index: dict = {"accounts": []}
    monkeypatch.setattr(thinking_providers, "chat_request", lambda path: index)
    monkeypatch.setattr(thinking_providers.Path, "home", lambda: tmp_path)
    for row in (CHATGPT, CLAUDE, GOOGLE):
        (tmp_path / ".minds" / "accounts" / row["id"]).mkdir(parents=True)
    chatgpt_models = [{"id": "gpt-6.2-astra", "label": "GPT 6.2 Astra"}, {"id": "gpt-mini", "label": "GPT mini"}]
    index["billing"] = {}
    monkeypatch.setattr(thinking_providers, "_KINDS", tuple(
        (key, name, accepts, completion, (lambda _id: chatgpt_models) if key == "chatgpt" else models, default,
         None if verify is None else (lambda folder: billing(index, folder)))
        for key, name, accepts, completion, models, default, verify in thinking_providers._KINDS
    ))
    return index


def billing(index, folder):
    answer = index["billing"].get(folder.name, True)
    if isinstance(answer, Exception):
        raise answer
    return answer


def keys(result) -> list[str]:
    return [p.key for p in result[0]]


def test_claude_only(accounts, tmp_path):
    accounts.update(accounts=[CLAUDE, GOOGLE], default="cla1")
    (provider,), _ = thinking_providers.connected_providers()
    assert provider.key == "claude"
    assert provider.completion is ClaudeCompletion
    assert provider.default_model == "opus"
    assert provider.account_dir == tmp_path / ".minds" / "accounts" / "cla1"


def test_chatgpt_only_keeps_the_original_default(accounts):
    accounts.update(accounts=[CHATGPT], default="gpt1")
    (provider,), _ = thinking_providers.connected_providers()
    assert provider.completion is CodexCompletion
    assert provider.default_model == "gpt-6.2-astra"


def test_default_account_comes_first(accounts):
    accounts.update(accounts=[CHATGPT, CLAUDE], default="cla1", mru="gpt1")
    assert keys(thinking_providers.connected_providers()) == ["claude", "chatgpt"]
    accounts.update(default="gpt1", mru="cla1")
    assert keys(thinking_providers.connected_providers()) == ["chatgpt", "claude"]


def test_most_recent_decides_when_the_default_is_another_kind(accounts):
    accounts.update(accounts=[CHATGPT, CLAUDE, GOOGLE], default="goo1", mru="cla1")
    assert keys(thinking_providers.connected_providers()) == ["claude", "chatgpt"]


def test_chatgpt_first_when_nothing_prefers_either(accounts):
    accounts.update(accounts=[CLAUDE, CHATGPT, GOOGLE], default="goo1", mru="goo1")
    assert keys(thinking_providers.connected_providers()) == ["chatgpt", "claude"]


def test_missing_sign_in_falls_back_to_the_other_account(accounts, tmp_path):
    (tmp_path / ".minds" / "accounts" / "gpt1").rmdir()
    accounts.update(accounts=[CHATGPT, CLAUDE], default="gpt1")
    providers, problems = thinking_providers.connected_providers()
    assert keys((providers, problems)) == ["claude"]
    assert "ChatGPT sign-in" in problems["chatgpt"]


def test_claude_api_key_accounts_are_not_used(accounts):
    accounts.update(accounts=[{**CLAUDE, "reauth_method": "api_key"}, CHATGPT], default="cla1")
    assert keys(thinking_providers.connected_providers()) == ["chatgpt"]


def test_nothing_connected_says_what_to_do(accounts):
    accounts.update(accounts=[GOOGLE], default="goo1")
    with pytest.raises(ThinkingError, match="Connect a ChatGPT or Claude account"):
        thinking_providers.connected_providers()


def test_a_pay_per_use_claude_sign_in_is_not_used_and_says_why(accounts):
    # Studio lists a Console (pay-per-use) browser sign-in like a subscription; Claude's own status tells them apart.
    accounts.update(accounts=[CLAUDE, CHATGPT], default="cla1", billing={"cla1": False})
    providers, problems = thinking_providers.connected_providers()
    assert keys((providers, problems)) == ["chatgpt"]
    assert "billed per use" in problems["claude"]


def test_a_claude_sign_in_that_cannot_be_checked_is_not_used(accounts):
    accounts.update(accounts=[CLAUDE, CHATGPT], default="cla1",
                    billing={"cla1": ThinkingError("Couldn't check your Claude sign-in. Try again shortly.")})
    providers, problems = thinking_providers.connected_providers()
    assert keys((providers, problems)) == ["chatgpt"]
    assert problems["claude"] == "Couldn't check your Claude sign-in. Try again shortly."


@pytest.mark.parametrize(("status", "expected"), [
    ({"loggedIn": True, "authMethod": "claude.ai", "subscriptionType": "max"}, True),
    ({"loggedIn": True, "authMethod": "claude.ai"}, False),
    ({"loggedIn": True, "authMethod": "api_key", "subscriptionType": "max"}, False),
    ({"loggedIn": False}, False),
])
def test_claude_reports_whether_a_sign_in_is_a_subscription(monkeypatch, tmp_path, status, expected):
    seen = {}

    def run(argv, **kwargs):
        seen.update(argv=argv, env=kwargs["env"])
        return SimpleNamespace(stdout=json.dumps(status))
    monkeypatch.setattr(claude_completion.subprocess, "run", run)
    monkeypatch.setenv("ANTHROPIC_API_KEY", "a-key-that-must-not-reach-the-check")
    assert claude_completion.is_subscription(tmp_path) is expected
    assert seen["argv"] == ["claude", "auth", "status", "--json"]
    assert seen["env"]["CLAUDE_CONFIG_DIR"] == str(tmp_path)
    assert "ANTHROPIC_API_KEY" not in seen["env"]
