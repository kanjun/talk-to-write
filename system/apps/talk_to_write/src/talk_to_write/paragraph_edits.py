"""Split independent sentence revisions without changing their combined result."""

import re
from difflib import SequenceMatcher


def paragraph_changes(before: str, after: str) -> list[tuple[str, str]]:
    """Align paragraphs by wording, then give each source paragraph one decision.

    Word matching across the entire passage can mistake moved phrases for anchors
    and join unrelated paragraphs. Align at paragraph boundaries first instead.
    Pure insertions attach to their preceding paragraph (the first for a prepend).
    """
    old = re.findall(r'.+?(?:\n[ \t]*\n|$)', before, re.S)
    new = re.findall(r'.+?(?:\n[ \t]*\n|$)', after, re.S)
    return _aligned_changes(old, new) if len(old) > 1 else [(before, after)]


def _aligned_changes(old: list[str], new: list[str]) -> list[tuple[str, str]]:
    n, m = len(old), len(new)
    costs = [[0.0] * (m + 1) for _ in range(n + 1)]
    choices = {}
    for i in range(n, -1, -1):
        for j in range(m, -1, -1):
            if i == n and j == m:
                continue
            options = []
            if i < n and j < m:
                similarity = SequenceMatcher(None, old[i].split(), new[j].split(), autojunk=False).ratio()
                options.append((2 * (1 - similarity) + costs[i + 1][j + 1], 'match'))
            if i < n:
                options.append((1 + costs[i + 1][j], 'delete'))
            if j < m:
                options.append((1 + costs[i][j + 1], 'insert'))
            costs[i][j], choices[i, j] = min(options, key=lambda option: option[0])
    replacements = [''] * n
    prefix = ''
    i, j = 0, 0
    for _ in range(n + m):
        if i == n and j == m:
            break
        choice = choices[i, j]
        if choice == 'match':
            replacements[i] = prefix + new[j]
            prefix = ''
            i += 1
            j += 1
        elif choice == 'delete':
            replacements[i] = prefix
            prefix = ''
            i += 1
        else:
            if i:
                replacements[i - 1] += new[j]
            else:
                prefix += new[j]
            j += 1
    return [(text, replacement) for text, replacement in zip(old, replacements) if text != replacement]



def _sentences(text: str) -> list[str]:
    """Keep exact spacing and markup; avoid common abbreviations and initials."""
    parts = []
    start = 0
    for match in re.finditer(r'[.!?]+["’”\)\]]*(?:\[\^[^\]]+\])?\s+|\n[ \t]*\n', text):
        end = match.end() - len(match.group()) + len(match.group().rstrip())
        prefix = text[start:match.start() + 1]
        if match.group().startswith('.') and re.search(
                r'(?i)(?:\b(?:mr|mrs|ms|dr|prof|sr|jr|st|vs|etc|e\.g|i\.e)|\b[A-Z])\.$', prefix):
            continue
        parts.append(text[start:end])
        start = end
    if start < len(text):
        parts.append(text[start:])
    return parts


def sentence_changes(before: str, after: str) -> list[tuple[str, str]]:
    """Keep paragraph alignment, then package its revisions by source sentence."""
    result = []
    for old, new in paragraph_changes(before, after):
        old_core, new_core = old.rstrip(), new.rstrip()
        if old[len(old_core):] != new[len(new_core):]:
            result.append((old, new))
            continue
        sentences = _sentences(old_core)
        result.extend(_aligned_changes(sentences, _sentences(new_core))
                      if len(sentences) > 1 else [(old, new)])
    return result


def split_suggestions(items: list[dict], body: str) -> list[dict]:
    """Expand pending proposals in memory; normal decision saves persist the children.

    The parent remains as an unchanged source record with status 'split'. Stable
    child IDs make reload and undo work without a data migration on reads.
    """
    result = []
    for item in items:
        before = item.get('find', '')
        if (item.get('status') != 'pending' or item.get('review_granularity') == 'sentence'
                or item.get('source') not in {'chat', 'editor'}
                or item.get('notes') or len(item.get('options', [])) > 1
                or body.count(before) != 1):
            result.append(item)
            continue
        parts = sentence_changes(before, item.get('replace', ''))
        if len(parts) < 2 or any(not old or body.count(old) != 1 for old, _ in parts):
            result.append(item)
            continue
        result.append({**item, 'status': 'split'})
        for index, (old, new) in enumerate(parts):
            result.append({**item, 'id': f"{item['id']}-p{index}", 'parent_suggestion': item['id'],
                           'find': old, 'replace': new, 'options': [new], 'review_granularity': 'sentence'})
    return result
