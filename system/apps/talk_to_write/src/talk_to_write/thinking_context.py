"""Bring the existing spoken and typed history about a document into its Thinking chat.

Original transcripts stay untouched. Imported messages retain their source IDs,
selection and timestamps; unrelated essays are never imported into this chat.
"""

import hashlib
import json
from datetime import datetime
from pathlib import Path

from talk_to_write import threads


def history_messages(records: list[dict], side: str, item_id: str, source: Path) -> list[dict]:
    wanted = threads.key(side, item_id)
    messages = []
    for record in records:
        context = record.get("context") or {}
        if wanted not in threads.where(context) or context.get("thinking_request_id"):
            continue
        text = record.get("text", "").strip()
        if not text:
            continue
        identity = record.get("id") or hashlib.sha256(json.dumps(record, sort_keys=True).encode()).hexdigest()
        try:
            timestamp = datetime.fromisoformat(record["at"].replace("Z", "+00:00")).timestamp()
        except (KeyError, ValueError):
            timestamp = 0
        messages.append({
            "id": "history-" + identity, "role": "user", "text": text,
            "at": timestamp, "context": context, "how": record.get("how", "spoken"),
            "source": {"file": str(source), "record_id": record.get("id"), "at": record.get("at")},
            "imported": True,
        })
    return messages
