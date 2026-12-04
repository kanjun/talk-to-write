"""Search the writer's voice samples (built by build_voice_bank.py) for words or phrases.

    uv run --no-sync python .agents/skills/suggest-voice-edits/python/suggest_voice_edits_skill/find_passages.py "deeply" "understand" --limit 8

Every term is a word or a quoted phrase; a passage scores by how many terms it
contains. Prints each hit with where it came from.
"""

import argparse
import json
import os
import re
from pathlib import Path

BANK = Path(os.environ.get("TALK_TO_WRITE_DATA_DIR", "data/.apps/talk-to-write")) / "voice" / "passages.jsonl"


def main() -> None:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("terms", nargs="+")
    parser.add_argument("--limit", type=int, default=10)
    parser.add_argument("--bank", type=Path, default=BANK)
    args = parser.parse_args()

    if not args.bank.exists():
        raise SystemExit(
            f"No voice samples at {args.bank}; the writer hasn't added any (see build_voice_bank.py)."
        )
    patterns = [re.compile(r"\b" + re.escape(t.lower()) + r"\b") for t in args.terms]
    hits = []
    with args.bank.open() as handle:
        for line in handle:
            p = json.loads(line)
            text = p["text"].lower()
            score = sum(1 for pat in patterns if pat.search(text))
            if score:
                hits.append((score, p))
    hits.sort(key=lambda h: h[0], reverse=True)
    for score, p in hits[: args.limit]:
        when = f", {p['date']}" if p.get("date") else ""
        print(
            f"[{p.get('kind')}] {p.get('title')}{when}  ({score}/{len(patterns)})\n  {p['text']}\n  source: {p.get('source')}\n"
        )
    if not hits:
        print("No passages match.")


if __name__ == "__main__":
    main()
