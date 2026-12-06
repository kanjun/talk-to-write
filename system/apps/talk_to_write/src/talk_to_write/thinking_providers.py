"""Which signed-in AI accounts Thinking can run on, in the writer's order of preference.

Studio's account settings list every connected account and the writer's default.
Thinking runs on a ChatGPT subscription (through Codex) or a Claude subscription
(through Claude Code), whichever is connected. When both are, the writer's default
account decides which comes first; with no default among them, the most recently
used one does, and ChatGPT before Claude otherwise. The model picker offers the
models of every connected account, so the writer can still choose either.

This module reads account metadata only. Each harness reads its own credentials.
"""

from pathlib import Path

from pydantic import BaseModel, ConfigDict

from talk_to_write.claude_completion import ClaudeCompletion, claude_models, is_subscription
from talk_to_write.codex_completion import CodexCompletion, ThinkingError, chat_request, chatgpt_models


Completion = CodexCompletion | ClaudeCompletion


class Provider(BaseModel):
    """One connected account Thinking can run on."""

    model_config = ConfigDict(frozen=True, arbitrary_types_allowed=True)

    key: str
    name: str
    account_dir: Path
    models: list[dict]
    default_model: str
    completion: type[CodexCompletion] | type[ClaudeCompletion]


# key, display name, the account row it accepts, its completion, its models, its preferred default, and a check
# of the signed-in account folder that it bills a subscription (None when the account row already says so)
_KINDS = (
    ("chatgpt", "ChatGPT", lambda a: a.get("harness") == "codex" and a.get("reauth_method") == "chatgpt",
     CodexCompletion, chatgpt_models, "gpt-6.2-astra", None),
    ("claude", "Claude", lambda a: a.get("harness") == "claude" and a.get("reauth_method") == "subscription",
     ClaudeCompletion, claude_models, "opus", is_subscription),
)


def _account_dir(account_id: str) -> Path | None:
    if not account_id.isalnum():
        return None
    path = Path.home() / ".minds" / "accounts" / account_id
    return path if path.is_dir() else None


def connected_providers() -> tuple[list[Provider], dict[str, str]]:
    """Every usable connected account, the one Thinking should default to first.

    Also returns, by provider key, why a connected account couldn't be used, so a
    writer who chose that account's model sees the problem instead of silently
    getting a reply from the other account.
    """
    index = chat_request("/api/accounts")
    accounts = [a for a in index.get("accounts", []) if isinstance(a.get("id"), str)]
    preferred = [index.get("default"), index.get("mru")]
    ranked: list[tuple[int, int, Provider]] = []
    problems: dict[str, str] = {}
    for position, (key, name, accepts, completion, list_models, preferred_model, bills_subscription) in enumerate(_KINDS):
        rows = [a for a in accounts if accepts(a)]
        if not rows:
            continue
        chosen = next((a for wanted in preferred for a in rows if a["id"] == wanted), rows[0])
        account_dir = _account_dir(chosen["id"])
        if account_dir is None:
            problems[key] = f"Your {name} sign-in isn't available on this workspace."
            continue
        try:
            if bills_subscription is not None and not bills_subscription(account_dir):
                problems[key] = (f"Your {name} sign-in is billed per use, not a subscription. "
                                 f"Thinking only runs on a {name} subscription.")
                continue
            models = list_models(chosen["id"])
        except ThinkingError as exc:
            problems[key] = str(exc)
            continue
        ids = [m["id"] for m in models]
        rank = next((i for i, wanted in enumerate(preferred) if wanted == chosen["id"]), len(preferred))
        ranked.append((rank, position, Provider(
            key=key, name=name, account_dir=account_dir, models=models,
            default_model=preferred_model if preferred_model in ids else ids[0], completion=completion,
        )))
    if not ranked:
        raise ThinkingError(next(iter(problems.values()), None) or
                            "Connect a ChatGPT or Claude account in Studio to use Thinking.")
    return [provider for _, _, provider in sorted(ranked, key=lambda r: (r[0], r[1]))], problems
