"""Bound model context without altering the saved conversation."""

import re

RECENT_MESSAGES = 12
MAX_COMMENT = 8000
MAX_PASSAGE = 4000


def focused_message(message: dict) -> dict:
    result = {k: message[k] for k in ('id', 'role', 'how', 'source', 'attachments') if k in message}
    text = message.get('text', '')
    # Older assistants sometimes put whole replacement drafts into fenced blocks.
    text = re.sub(r"```[^\n]*\n([\s\S]*?)```",
                  lambda m: '[Earlier draft omitted.]' if len(m.group(1)) > MAX_PASSAGE else m.group(), text)
    result['text'] = text[:MAX_COMMENT]
    if len(text) > MAX_COMMENT:
        result['text'] += '\n[Long historical message omitted beyond this point; current essay is in entry.]'
    pointing = (message.get('context') or {}).get('pointing') or {}
    if pointing:
        result['context'] = {'pointing': {k: pointing[k][:MAX_PASSAGE]
                                         for k in ('text', 'in_passage') if isinstance(pointing.get(k), str)}}
    # Retain passage proposals so "your last suggestion" has a referent, never
    # carry full replacement drafts or unrelated captured screen/document state.
    if message.get('changes'):
        result['changes'] = [c for c in message['changes']
                             if len(c.get('find', '')) + len(c.get('replace', '')) <= MAX_PASSAGE][:8]
        if len(result['changes']) != len(message['changes']):
            result['omitted_large_proposals'] = True
    return result


def recent_messages(messages: list[dict]) -> list[dict]:
    return [focused_message(m) for m in messages[-RECENT_MESSAGES:]]
