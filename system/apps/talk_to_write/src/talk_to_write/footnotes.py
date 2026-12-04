"""Footnotes: one model of a document's notes that the page, the editor and suggestions share.

A note is a marker in the text (``[^why-ai]``) plus its words, kept at the end of the file as
``[^why-ai]: the words``. The label is only a name that ties the two together; the number a
reader sees is never stored. It is worked out from where the marker first appears in the text,
so the notes always read 1, 2, 3 from the top.

Two ways a note can come apart are kept visible rather than dropped:

- a marker whose note has no words yet ("missing"): it still gets its number;
- a note with no marker in the text ("loose"): listed under the notes, so it can be put back.

``tidy`` keeps the file in shape: every note moved to the end, in reading order (loose ones last),
a blank line between each, so text typed after a note can't run into it.
"""

from __future__ import annotations

import re
from typing import NamedTuple

DEF_LINE = re.compile(r"^\[\^([^\]\s]+)\]:[ \t]?(.*)$")
REF = re.compile(r"\[\^([^\]\s]+)\]")
FENCE = re.compile(r"^\s*(```|~~~)")
CODE_SPAN = re.compile(r"`+[^`\n]*`+")
INDENT = re.compile(r"^(?: {1,4}|\t)")


class Note(NamedTuple):
    label: str
    text: str
    start: int  # where its definition starts in the body
    end: int  # just past it (its last line break included)


class Ref(NamedTuple):
    label: str
    start: int
    end: int


class Notes:
    """A document's markers (`refs`) and notes (`notes`, in file order; a repeated label's extra copies too)."""

    def __init__(self) -> None:
        self.refs: list[Ref] = []
        self.notes: list[Note] = []

    def by_label(self) -> dict[str, Note]:
        out: dict[str, Note] = {}
        for n in self.notes:
            out.setdefault(n.label, n)
        return out

    def numbers(self) -> dict[str, int]:
        """Each marked label's number: the order its marker first appears in."""
        out: dict[str, int] = {}
        for r in self.refs:
            if r.label not in out:
                out[r.label] = len(out) + 1
        return out

    def missing(self) -> list[str]:
        """Labels with a marker in the text but no words (no definition, or an empty one)."""
        have = self.by_label()
        return [lab for lab in self.numbers() if not (lab in have and have[lab].text.strip())]

    def loose(self) -> list[Note]:
        """Notes with no marker in the text, and any later copy of a label already defined."""
        marked, seen, out = set(self.numbers()), set(), []
        for n in self.notes:
            if n.label not in marked or n.label in seen:
                out.append(n)
            seen.add(n.label)
        return out


def scan(body: str) -> Notes:
    """Find every marker and note in `body` (code blocks and `code` left alone)."""
    lines = body.split("\n")
    found = Notes()
    i, in_fence = 0, False
    starts: list[int] = []
    pos = 0
    for line in lines:
        starts.append(pos)
        pos += len(line) + 1
    while i < len(lines):
        line = lines[i]
        offset = starts[i]
        if FENCE.match(line):
            in_fence = not in_fence
            i += 1
            continue
        if in_fence:
            i += 1
            continue
        if m := DEF_LINE.match(line):
            parts = [m.group(2)]
            j = i + 1
            # Its words go on over indented lines, and over blank lines followed by indented ones.
            while j < len(lines):
                nxt = lines[j]
                if nxt.strip() and INDENT.match(nxt):
                    parts.append(INDENT.sub("", nxt, count=1))
                    j += 1
                    continue
                if not nxt.strip():
                    k = j
                    while k < len(lines) and not lines[k].strip():
                        k += 1
                    if k < len(lines) and INDENT.match(lines[k]) and not DEF_LINE.match(lines[k].strip()):
                        parts.extend([""] * (k - j))
                        j = k
                        continue
                break
            end = starts[j] if j < len(lines) else len(body)
            found.notes.append(Note(m.group(1), "\n".join(parts).strip("\n"), offset, end))
            # Markers inside a note's words count too (a note can point at another).
            for r in _refs_in(line[m.end(1) + 2 :], offset + m.end(1) + 2):
                found.refs.append(r)
            i = j
            continue
        found.refs.extend(_refs_in(line, offset))
        i += 1
    # A marker inside a note's words reads after every marker in the text.
    in_notes = [r for r in found.refs if any(n.start <= r.start < n.end for n in found.notes)]
    in_text = [r for r in found.refs if r not in in_notes]
    found.refs = in_text + in_notes
    return found


def _refs_in(line: str, offset: int) -> list[Ref]:
    masked = CODE_SPAN.sub(lambda m: " " * len(m.group(0)), line)
    return [Ref(m.group(1), offset + m.start(), offset + m.end()) for m in REF.finditer(masked)]


def definition(label: str, text: str) -> str:
    """A note written out the way the file keeps it: later lines indented under the first."""
    lines = text.strip("\n").split("\n") if text.strip() else [""]
    head = f"[^{label}]: {lines[0]}".rstrip()
    rest = ["    " + ln if ln.strip() else "" for ln in lines[1:]]
    return "\n".join([head, *rest])


def without_notes(body: str, found: Notes | None = None) -> str:
    """The text with every note's definition taken out, the gaps they leave closed up."""
    found = found or scan(body)
    pieces, at = [], 0
    for n in sorted(found.notes, key=lambda n: n.start):
        pieces.append(body[at : n.start])
        at = n.end
    pieces.append(body[at:])
    out = ""
    for p in pieces:
        if not out:
            out = p
        elif p.strip():
            out = out.rstrip("\n") + "\n\n" + p.lstrip("\n")
        else:
            out += p if not out.endswith("\n\n") else ""
    return out


def tidy(body: str) -> str:
    """Notes at the end, in reading order, loose ones last, a blank line between each."""
    found = scan(body)
    if not found.notes:
        return body
    text = without_notes(body, found).rstrip()
    numbers = found.numbers()
    first = found.by_label()
    marked = [first[lab] for lab in numbers if lab in first]
    chosen = {id(n) for n in marked}
    rest = [n for n in found.notes if id(n) not in chosen]
    defs = "\n\n".join(definition(n.label, n.text) for n in marked + rest)
    out = (text + "\n\n" if text else "") + defs + "\n"
    return out


def set_note(body: str, label: str, text: str) -> str:
    """Give a note new words (adding the note if it has none yet), then tidy."""
    found = scan(body)
    note = found.by_label().get(label)
    new_def = definition(label, text)
    if note:
        body = body[: note.start] + new_def + "\n" + body[note.end :]
    else:
        body = body.rstrip("\n") + "\n\n" + new_def + "\n"
    return tidy(body)


def remove_note(body: str, label: str) -> str:
    """Take a note out: its words and every marker for it."""
    found = scan(body)
    cuts = [(n.start, n.end) for n in found.notes if n.label == label]
    cuts += [(r.start, r.end) for r in found.refs if r.label == label]
    for a, b in sorted(cuts, reverse=True):
        body = body[:a] + body[b:]
    return tidy(body) if scan(body).notes else body.rstrip("\n") + "\n"


def place_marker(body: str, label: str, at: int) -> str:
    """Put a loose note's marker into the text at `at` (moved to the end of the word it's in)."""
    while at < len(body) and not body[at].isspace() and body[at] not in "[":
        at += 1
    return tidy(body[:at] + f"[^{label}]" + body[at:])


def labels_in(text: str) -> list[str]:
    """The labels of the markers in a stretch of text, in order (each once)."""
    out: list[str] = []
    for m in REF.finditer(text):
        if m.group(1) not in out and not text[m.end() : m.end() + 1] == ":":
            out.append(m.group(1))
    return out


SENTENCE_END = re.compile(r"[.!?\u2026][\"\u201d\u2019)\]]*(?=\s|$|\[\^)")


def keep_markers(old: str, new: str, drop: set[str] | frozenset[str] = frozenset()) -> tuple[str, list[str]]:
    """Carry the markers `old` had over into `new`, its replacement, unless the writer chose to `drop` them.

    Each marker goes back after the words it followed in `old` when the new text still has them
    (two or more words, found once); otherwise at the end of the matching sentence (the same
    sentence number, counted from the start, or the last one). Returns the new text and the
    labels that had nowhere to go (the new text is empty): the caller puts those just before
    the change.
    """
    lost = [lab for lab in labels_in(old) if lab not in labels_in(new) and lab not in drop]
    homeless: list[str] = []
    for lab in lost:
        if not new.strip():
            homeless.append(lab)
            continue
        m = re.search(r"\[\^" + re.escape(lab) + r"\](?!:)", old)
        before = REF.sub("", old[: m.start()]) if m else old
        words = before.split()
        spot = -1
        for k in range(min(6, len(words)), 1, -1):
            spot = _find_words(new, " ".join(words[-k:]))
            if spot >= 0:
                break
        if spot < 0:
            stripped = before.rstrip()
            ends = list(SENTENCE_END.finditer(stripped))
            index = len(ends) - 1 if ends and ends[-1].end() == len(stripped) else len(ends)
            new_ends = [e.end() for e in SENTENCE_END.finditer(new)]
            spot = new_ends[min(index, len(new_ends) - 1)] if new_ends else len(new.rstrip())
        while mm := REF.match(new, spot):
            if new[mm.end() : mm.end() + 1] == ":":
                break
            spot = mm.end()
        new = new[:spot] + f"[^{lab}]" + new[spot:]
    return new, homeless


def _find_words(text: str, words: str) -> int:
    """Where the run of `words` ends in `text` (markers between them ignored), if it's there just once; else -1."""
    pattern = r"\s+".join(re.escape(w) + r"(?:\[\^[^\]\s]+\])*" for w in words.split())
    found = list(re.finditer(pattern, text))
    return found[0].end() if len(found) == 1 else -1


def apply_change(body: str, start: int, old: str, new: str, drop: set[str] | frozenset[str] = frozenset()) -> str:
    """Put `new` in place of `old` at `start`, keeping every note (unless the writer chose to drop it).

    A marker the new words would lose goes back where it reads best (see `keep_markers`); one
    whose sentence is cut entirely goes on the end of the text just before the cut. A note the writer
    chose to drop loses its words too. The result is tidied.
    """
    new, homeless = keep_markers(old, new, drop)
    before = body[:start]
    if homeless:
        end = len(before.rstrip())
        marks = "".join(f"[^{lab}]" for lab in homeless)
        if end:
            before = before[:end] + marks + before[end:]
        else:
            new = marks + new
    after = body[start + len(old) :]
    if not new.strip() and (before.endswith("\n") or after.startswith("\n")):
        # A cut paragraph leaves one blank line, not a pile of them.
        if before.strip() and after.strip():
            new, before, after = "", before.rstrip("\n") + "\n\n", after.lstrip("\n")
    out = before + new + after
    for lab in drop:
        if lab in labels_in(old) and lab not in labels_in(out.replace(f"[^{lab}]:", "")):
            out = remove_note(out, lab)
    return tidy(out) if scan(out).notes else out
