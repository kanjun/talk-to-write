#!/usr/bin/env python3
"""Build the optional voice samples: short passages of the writer's own finished writing.

Suggested edits work without any samples (they follow the draft's own voice). When the
writer points at writing of their own that they like -- published essays, finished
pieces -- this turns it into ``voice/passages.jsonl`` under the Talk to Write data
folder, and every later edit round reads it for how the writer sounds.

Each output line is {"text", "source", "title", "date", "kind": "writing"}. Only the
files and folders named on the command line are read; there are no default sources.
Use only writing that is the writer's own: never other people's words, chats with an
AI, or notes the writer would not want quoted beside a draft.

Dropped from every file: front matter, headings, code, tables, quotes, link lists,
images and short fragments. Re-runnable: the output file is rewritten each run.

Usage:
  python build_voice_bank.py --source DIR [--source DIR ...] [--file FILE ...] [--out FILE]
  python build_voice_bank.py --clear          # remove the samples again
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from pathlib import Path

DATA_DIR = Path(os.environ.get("TALK_TO_WRITE_DATA_DIR", "data/.apps/talk-to-write"))
DEFAULT_OUT = DATA_DIR / "voice" / "passages.jsonl"
SUFFIXES = {".md", ".markdown", ".txt"}

MIN_CHARS, MAX_CHARS, MIN_WORDS = 40, 600, 8
TARGET_CHARS = 420  # soft target when splitting long paragraphs into sentence groups
SENT_SPLIT = re.compile(r"(?<=[.!?…])[\"”’)]*\s+(?=[\"“(]?[A-Z0-9])")


def strip_frontmatter(text: str) -> tuple[dict, str]:
    meta: dict = {}
    if text.startswith("---\n"):
        end = text.find("\n---", 4)
        if end != -1:
            for line in text[4:end].splitlines():
                m = re.match(r"^([A-Za-z_]+):\s*(.*)$", line)
                if m:
                    meta[m.group(1)] = m.group(2).strip().strip('"')
            text = text[end + 4 :]
    return meta, text


def clean_inline(s: str) -> str:
    s = re.sub(r"<[^>]+>", " ", s)  # html tags
    s = re.sub(r"!\[[^\]]*\]\([^)]*\)", " ", s)  # images
    s = re.sub(r"\[([^\]]+)\]\([^)]*\)", r"\1", s)  # [text](url)
    s = re.sub(r"\[\^[^\]]*\]", "", s)  # footnote refs
    s = s.replace("\\_", "_").replace("\\*", "*")
    s = re.sub(r"[ \t\r\f\v]+", " ", s)
    s = re.sub(r" *\n *", "\n", s)
    return s.strip()


def is_bad(text: str) -> bool:
    if len(text) < MIN_CHARS or len(text.split()) < MIN_WORDS:
        return True
    if re.search(r"https?://|www\.", text):
        return True
    if text.count("|") >= 2:
        return True
    if re.search(r"[{};]\s*$|^\s*(def |class |import |from \S+ import|\$ |>>>)|=>", text):
        return True
    if sum(c.isalpha() for c in text) < 0.6 * len(text):
        return True
    return text.rstrip().endswith(":")


def chunk(paragraph: str) -> list[str]:
    """Split a paragraph into groups of 1-4 sentences of at most MAX_CHARS."""
    p = paragraph.strip()
    if len(p) <= MAX_CHARS:
        return [p]
    groups, cur = [], []
    for s in (s.strip() for s in SENT_SPLIT.split(p) if s.strip()):
        if cur and (len(" ".join(cur)) + len(s) + 1 > TARGET_CHARS or len(cur) >= 4):
            groups.append(" ".join(cur))
            cur = []
        cur.append(s)
    if cur:
        groups.append(" ".join(cur))
    return [g for g in groups if len(g) <= MAX_CHARS]


def prose_paragraphs(body: str) -> list[str]:
    """Paragraphs of a markdown or text file, skipping headings, code, tables and quotes."""
    paras: list[str] = []
    cur: list[str] = []
    in_code = False

    def flush() -> None:
        if cur:
            paras.append(" ".join(cur))
            cur.clear()

    for raw in body.splitlines():
        s = raw.strip()
        if s.startswith(("```", "~~~")):
            in_code = not in_code
            flush()
            continue
        if in_code:
            continue
        if not s or s in ("---", "***") or s.startswith(("#", ">", "|", "<")):
            flush()
            continue
        item = re.match(r"^([-*+]|\d+[.)])\s+(.*)$", s)
        if item:
            flush()
            paras.append(item.group(2))
            continue
        cur.append(s)
    flush()
    return paras


def passages_of(path: Path) -> list[dict]:
    meta, body = strip_frontmatter(path.read_text(encoding="utf-8", errors="replace"))
    title = meta.get("title") or path.stem.replace("-", " ").replace("_", " ")
    date = meta.get("date") or None
    rows = []
    for paragraph in prose_paragraphs(body):
        for piece in chunk(clean_inline(paragraph)):
            if not is_bad(piece):
                rows.append({"text": piece, "source": str(path), "title": title, "date": date, "kind": "writing"})
    return rows


def files_in(sources: list[Path], files: list[Path]) -> list[Path]:
    found: list[Path] = []
    for folder in sources:
        if not folder.is_dir():
            raise SystemExit(f"Not a folder: {folder}")
        found += sorted(p for p in folder.rglob("*") if p.suffix.lower() in SUFFIXES and p.is_file()
                        and not any(part.startswith(".") for part in p.relative_to(folder).parts))
    for f in files:
        if not f.is_file():
            raise SystemExit(f"Not a file: {f}")
        found.append(f)
    return found


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--source", type=Path, action="append", default=[], help="a folder of the writer's own writing")
    ap.add_argument("--file", type=Path, action="append", default=[], help="one file of the writer's own writing")
    ap.add_argument("--out", type=Path, default=DEFAULT_OUT)
    ap.add_argument("--clear", action="store_true", help="remove the voice samples")
    a = ap.parse_args(argv)
    if a.clear:
        a.out.unlink(missing_ok=True)
        print(f"Removed {a.out}")
        return 0
    if not a.source and not a.file:
        ap.error("name at least one --source folder or --file of the writer's own writing")
    seen: set[str] = set()
    rows = []
    for path in files_in(a.source, a.file):
        for row in passages_of(path):
            key = re.sub(r"\W+", " ", row["text"].lower()).strip()
            if key not in seen:
                seen.add(key)
                rows.append(row)
    a.out.parent.mkdir(parents=True, exist_ok=True)
    tmp = a.out.with_suffix(".jsonl.tmp")
    with tmp.open("w", encoding="utf-8") as fh:
        for r in rows:
            fh.write(json.dumps(r, ensure_ascii=False) + "\n")
    tmp.replace(a.out)
    print(f"Wrote {len(rows)} passages to {a.out}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
