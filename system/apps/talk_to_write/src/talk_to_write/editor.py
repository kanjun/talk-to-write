"""Voice edits: a deep edit of the writer's draft, in the writer's own voice.

Two passes. First one Claude call reads the whole piece the way a top editor would:
what it argues, what the writer is wrestling with (from the draft and what they have
said out loud about it), where the logic, structure and pacing fail, and which darlings
to cut. It returns that read plus whole-piece edits (cuts and moves of any size). Then
one call per section, run in parallel, makes line edits that follow from the read. Opus
does the read; Sonnet drafts the line edits. There is no checking pass after the
drafts: such a pass tended to throw out worthwhile cuts.

Voice comes from the draft itself and, optionally, a fixed sample of the writer's own
finished writing (``voice/passages.jsonl``, empty until the writer adds samples with the
suggest-voice-edits skill's tool). The sample is the same for every call, never passages
picked for sharing words with the draft: those pull edits back toward older phrasings.
With no samples, edits follow the draft's own voice. What makes a good edit is the
shared editing guide.

Runs keyless on the workspace's Claude subscription through ``claude -p`` (see the
use-ai-integration skill; ``claude_p.py`` is its helper, copied in).
"""

import json
import logging
import math
import re
import subprocess
import tempfile
import threading
import time
from collections.abc import Callable
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from typing import TypedDict

from talk_to_write import claude_p


class _EditBatchState(TypedDict):
    count: int
    errors: list[str]


# Which model and how hard it thinks. Opus reads the whole piece (the judgment); Sonnet
# drafts the line edits from that read. High effort, since mediocre edits cost the writer
# more than a slower wait does.
EDIT_MODEL = "opus"
DRAFT_MODEL = "sonnet"
EDIT_EFFORT = "high"
PARALLEL_SECTIONS = 3
SECTION_WORDS = 700
GUIDE = Path(".agents/skills/suggest-voice-edits/editing-guide.md")
# The writer's own finished pieces, whole, longest first, up to this many words in total.
# Style comes only from their writing; what they said aloud is given separately, for meaning.
VOICE_SAMPLE_WORDS = 15000
# What the writer has said to the app (dictation, word for word): all of it about this piece first.
SAID_HERE = 10  # messages said while on this document, most like the section first
SAID_HERE_READ = 60  # the whole-piece read hears much more of it
SAID_ELSEWHERE = 4  # messages said about other things that share the most words with it
SAID_MAX_WORDS = 600  # a long message is cut to its part most like the section
STOP = set(
    "about above after again against also although always among another anyone because been before being below between both "
    "cannot could does doing down during each even every from further have having here hers herself himself into itself just "
    "more most much must myself never only other ought ours ourselves over same should some such than that their theirs them "
    "themselves then there these they this those through under until very were what when where which while whom will with "
    "would your yours yourself yourselves really things thing like make made many people other want going know think".split()
)
WORD = re.compile(r"[a-z][a-z']{3,}")
HEADING = re.compile(r"^#{1,4} ")

LINE_KINDS = ["cut", "argument", "pacing", "voice"]
READ_KINDS = ["cut", "argument", "structure", "pacing", "voice"]
READ_SCHEMA = {
    "type": "object",
    "properties": {
        "read": {"type": "string"},
        "edits": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "kind": {"type": "string", "enum": READ_KINDS},
                    "find": {"type": "string"},
                    "options": {"type": "array", "items": {"type": "string"}},
                    "why": {"type": "string"},
                },
                "required": ["kind", "find", "options", "why"],
            },
        },
    },
    "required": ["read", "edits"],
}

SCHEMA = {
    "type": "object",
    "properties": {
        "edits": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "kind": {
                        "type": "string",
                        "enum": LINE_KINDS,
                    },
                    "find": {"type": "string"},
                    "small": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {
                                "from": {"type": "string"},
                                "to": {"type": "string"},
                            },
                            "required": ["from", "to"],
                        },
                    },
                    "rewrites": {"type": "array", "items": {"type": "string"}},
                    "why": {"type": "string"},
                    "quote": {"type": "string"},
                    "source_title": {"type": "string"},
                },
                "required": ["kind", "find", "small", "rewrites", "why"],
            },
        }
    },
    "required": ["edits"],
}

log = logging.getLogger(__name__)


def words_of(text: str) -> set[str]:
    return {w for w in WORD.findall(text.lower()) if w not in STOP}


class PassageBank:
    """Optional samples of the writer's own finished writing, one passage per line.

    Empty by default. Each line is ``{"text", "title", "source", "date", "kind"}``; the
    passages of one piece (same title) are joined back into the whole piece."""

    def __init__(self, path: Path) -> None:
        self.path = path
        self._loaded: tuple[float, list[dict]] | None = None
        self._lock = threading.Lock()

    def passages(self) -> list[dict]:
        with self._lock:
            mtime = self.path.stat().st_mtime if self.path.exists() else 0.0
            if self._loaded is None or self._loaded[0] != mtime:
                rows: list[dict] = []
                if self.path.exists():
                    for line in self.path.open():
                        if line.strip():
                            p = json.loads(line)
                            if isinstance(p.get("text"), str) and p["text"].strip():
                                rows.append(p)
                self._loaded = (mtime, rows)
            return self._loaded[1]

    def voice_sample(self) -> list[dict]:
        """The same for every call: the writer's pieces whole, longest first, within a word budget."""
        pieces: dict[str, dict] = {}
        for p in self.passages():
            piece = pieces.setdefault(p.get("title") or p.get("source") or "", {**p, "text": ""})
            piece["text"] = (piece["text"] + "\n\n" + p["text"]).strip()
        chosen, words = [], 0
        for piece in sorted(pieces.values(), key=lambda n: len(n["text"].split()), reverse=True):
            n = len(piece["text"].split())
            if chosen and words + n > VOICE_SAMPLE_WORDS:
                continue
            chosen.append(piece)
            words += n
        return chosen


def said_about(transcript: Path, item_id: str, section: str, here_max: int = SAID_HERE) -> list[dict]:
    """What the writer has said to the app that bears on this section: everything said while on this
    document (most like the section first), then the closest things said elsewhere."""
    if not transcript.exists():
        return []
    want = words_of(section)
    here, elsewhere = [], []
    for line in transcript.open():
        entry = json.loads(line)
        text = entry.get("text", "").strip()
        if not text:
            continue
        item = (entry.get("context") or {}).get("item") or {}
        score = len(want & words_of(text)) / math.sqrt(len(text.split()) + 5)
        row = (score, {"text": trim_to(text, want), "at": entry.get("at", ""), "title": item.get("title", "")})
        (here if item.get("id") == item_id else elsewhere).append(row)
    here.sort(key=lambda r: r[0], reverse=True)
    elsewhere = [r for r in elsewhere if r[0] > 0]
    elsewhere.sort(key=lambda r: r[0], reverse=True)
    return [r[1] for r in here[:here_max]] + [r[1] for r in elsewhere[:SAID_ELSEWHERE]]


def trim_to(text: str, want: set[str]) -> str:
    """A long message cut to the stretch of it most like the section."""
    words = text.split()
    if len(words) <= SAID_MAX_WORDS:
        return text
    best, best_at = -1, 0
    for at in range(0, len(words) - SAID_MAX_WORDS + 1, 50):
        score = len(want & words_of(" ".join(words[at : at + SAID_MAX_WORDS])))
        if score > best:
            best, best_at = score, at
    return "... " + " ".join(words[best_at : best_at + SAID_MAX_WORDS]) + " ..."


def sections(body: str) -> list[str]:
    """Split a document at its headers, then into chunks of about SECTION_WORDS words."""
    parts: list[list[str]] = [[]]
    for para in re.split(r"\n\s*\n", body):
        if HEADING.match(para.strip()) and parts[-1]:
            parts.append([])
        parts[-1].append(para)
    chunks = []
    for part in parts:
        current: list[str] = []
        count = 0
        for para in part:
            n = len(para.split())
            if current and count + n > SECTION_WORDS:
                chunks.append("\n\n".join(current))
                current, count = [], 0
            current.append(para)
            count += n
        if current:
            chunks.append("\n\n".join(current))
    # Fold a tiny chunk (a lone header, a one-liner) into the next one.
    merged: list[str] = []
    for chunk in chunks:
        if merged and len(merged[-1].split()) < 40:
            merged[-1] = merged[-1] + "\n\n" + chunk
        else:
            merged.append(chunk)
    return [
        m
        for m in merged
        if m.strip() and not re.fullmatch(r"\[\^\d+\]:.*", m.strip(), re.S)
    ]


def _voice_block(passages: list[dict]) -> str:
    if not passages:
        return (
            "# The writer's voice\n\nNo samples of the writer's other writing were supplied. "
            "Judge their voice from the draft itself (its strongest sentences) and from what they "
            "have said about it; don't impose a house style.\n\n"
        )
    shown = "\n\n".join(
        f'[{p.get("kind") or "writing"}] "{p.get("title")}"{" (" + str(p.get("date")) + ")" if p.get("date") else ""}\n{p['text']}'
        for p in passages
    )
    return (
        "# The writer's own finished writing (read it for how they sound: their voice and vibe. "
        "Don't reuse its phrases; write new sentences that sound like them at their best)\n\n"
        f"{shown}\n\n"
    )


def _said_block(said: list[dict]) -> str:
    if not said:
        return ""
    spoken = "\n\n".join(
        f"[{d['at']}{' — while on ' + repr(d['title']) if d['title'] else ''}]\n{d['text']}"
        for d in said
    )
    return (
        "# What the writer has said out loud about this piece (dictation to the app, rough and "
        "mis-heard in places). Read it for what they mean and what they are wrestling with, not "
        "for wording.\n\n"
        f"{spoken}\n\n"
    )


def build_read_prompt(title: str, body: str, passages: list[dict], said: list[dict]) -> str:
    """The whole-piece read: what the piece is doing, and edits of any size."""
    return (
        _voice_block(passages)
        + _said_block(said)
        + f'# The draft: "{title}"\n\n<piece>\n{body}\n</piece>\n\n'
        "Read the whole piece as the writer's editor, following the editing guide. Answer with:\n"
        "- `read`: your editor's read, at most about 250 words, plain: what the piece argues and "
        "what the reader should feel at the end; the few things the writer is really wrestling with "
        "(protected from cuts); and the main problems of logic, structure and pacing, and the "
        "darlings that should go. The line editors working on each section will follow it.\n"
        "- `edits`: the edits that need the whole piece in view, most valuable first: cuts (a "
        "sentence, a paragraph, a run of paragraphs), points made twice, moves and merges, a "
        "missing step in the argument, a weak opening or ending. Not small line fixes: those come "
        "next, section by section. `find` is copied exactly from <piece> (it may span paragraphs, "
        "separated by a blank line exactly as in the draft). `options` are 1-3 genuinely different "
        "replacements for `find`; a cut is the option \"\" (empty), or a short bridge if the text "
        "around it needs one. A move is a replacement of the stretch that holds both places. "
        "Be bold about cuts that make the piece stronger."
    )


def build_prompt(
    section: str,
    title: str,
    passages: list[dict],
    said: list[dict],
    small_only: bool,
    whole: str = "",
    read: str = "",
) -> str:
    ask = (
        "Suggest only the line edits to this section that make it clearly better, following the "
        "editing guide and the editor's read, most valuable first. Cuts first. No edits is a "
        "fine answer for a strong section. Leave out anything the editor's read already covers "
        "with an edit of its own."
        if not small_only
        else "The writer asked for small edits only this time: give `small` fixes and leave `rewrites` empty."
    )
    whole_block = (
        f"# The whole piece, for context (edit only the section below)\n\n<piece>\n{whole}\n</piece>\n\n"
        if whole.strip() and whole.strip() != section.strip()
        else ""
    )
    read_block = f"# The editor's read of the whole piece (follow it)\n\n{read}\n\n" if read.strip() else ""
    return (
        _voice_block(passages)
        + _said_block(said)
        + whole_block
        + read_block
        + f'# The draft: a section of "{title}"\n\n'
        f"<section>\n{section}\n</section>\n\n"
        f"{ask} "
        "`find` must be copied exactly from inside <section>, within one paragraph. `small` holds "
        "independent fixes inside `find` (`from` an exact stretch of it, `to` its replacement; an "
        "empty `to` cuts it). `rewrites` holds 1-3 genuinely different fuller versions of the whole "
        "`find`, in the writer's voice, never longer than `find` unless they add a missing step. A real "
        "problem with no clearly better fix is a note: `small` and `rewrites` both empty, `why` "
        "saying the problem."
    )


class Editor:
    def __init__(self, data_dir: Path) -> None:
        self.data_dir = data_dir
        self.bank = PassageBank(data_dir / "voice" / "passages.jsonl")
        self.pool = ThreadPoolExecutor(
            max_workers=PARALLEL_SECTIONS, thread_name_prefix="voice-edits"
        )
        self.running: dict[
            tuple[str, str], int
        ] = {}  # (side, id) -> calls still to come
        self._lock = threading.Lock()

    def busy(self, side: str, item_id: str) -> bool:
        return self.running.get((side, item_id), 0) > 0

    def start(
        self,
        side: str,
        item_id: str,
        title: str,
        body: str,
        scope: str | None,
        small_only: bool,
        on_edits: Callable[[list[dict]], None],
        on_done: Callable[[int, str | None], None],
    ) -> int:
        """Begin edits for the whole body (or just `scope`): the whole-piece read first, then
        line edits per section that follow it. Calls on_edits as edits arrive, then on_done once."""
        chunks = [scope] if scope else sections(body)
        if not chunks:
            on_done(0, None)
            return 0
        guide = GUIDE.read_text()
        key = (side, item_id)
        deep = not small_only
        with self._lock:
            self.running[key] = self.running.get(key, 0) + len(chunks) + (1 if deep else 0)
        state: _EditBatchState = {"count": 0, "errors": []}

        def finish_one() -> None:
            with self._lock:
                self.running[key] -= 1
                left = self.running[key]
            if left == 0:
                on_done(
                    state["count"],
                    state["errors"][0] if state["errors"] and not state["count"] else None,
                )

        def run(chunk: str, read: str) -> None:
            try:
                edits = self.edit_section(chunk, title, guide, small_only, item_id, body, read)
                state["count"] += len(edits)
                if edits:
                    on_edits(edits)
            except Exception as err:  # one section failing shouldn't stop the others
                log.exception("voice edits failed for a section")
                state["errors"].append(str(err))
            finally:
                finish_one()

        def read_then_sections() -> None:
            read = ""
            try:
                read, edits = self.read_piece(title, body, guide, item_id)
                # Kept whole, so the editor's read of each round can be read back later.
                with (self.data_dir / "editor_reads.jsonl").open("a") as f:
                    f.write(json.dumps({"side": side, "id": item_id, "at": time.time(), "read": read,
                                        "edits": edits}, ensure_ascii=False) + "\n")
                if scope:
                    edits = [e for e in edits if e["find"] in scope]
                state["count"] += len(edits)
                if edits:
                    on_edits(edits)
            except (claude_p.ClaudeCLIError, OSError, ValueError, KeyError) as err:  # line edits still come without the read
                log.exception("whole-piece read failed")
                state["errors"].append(str(err))
            for chunk in chunks:
                self.pool.submit(run, chunk, read)
            finish_one()

        if deep:
            threading.Thread(target=read_then_sections, name="voice-edits-read", daemon=True).start()
        else:
            for chunk in chunks:
                self.pool.submit(run, chunk, "")
        return len(chunks)

    def _ask(self, prompt: str, guide: str, schema: dict, model: str = EDIT_MODEL) -> dict:
        system = guide + "\n\nAnswer with the JSON object only."
        # The prompt (voice samples, what the writer said, the piece) runs past the system's limit on
        # one command-line argument, so it goes in on stdin; claude -p reads it from there.
        argv = claude_p._completion_argv("", system=system, model=model)
        cut = argv.index("--")
        argv = argv[:cut] + ["--effort", EDIT_EFFORT, "--json-schema", json.dumps(schema)]
        with tempfile.TemporaryDirectory(prefix="voice_edits_") as cwd:
            proc = subprocess.run(argv, input=prompt, capture_output=True, text=True,
                                  env=dict(claude_p._child_env(False)), check=False, cwd=cwd)
        if proc.returncode != 0:
            raise claude_p.ClaudeCLIError(f"claude -p exited {proc.returncode}: {proc.stderr.strip()[:500]}")
        result = claude_p._parse_result(json.loads(proc.stdout))
        text = re.sub(r"^```(?:json)?\s*|\s*```$", "", result.text.strip())
        return json.loads(text)

    def read_piece(self, title: str, body: str, guide: str, item_id: str = "") -> tuple[str, list[dict]]:
        """The editor's read of the whole piece, and its edits of any size: one suggestion per
        option, each a whole-text change (`source` "editor") the page shows like the chat's."""
        said = said_about(self.data_dir / "transcript.jsonl", item_id, body, SAID_HERE_READ)
        answer = self._ask(build_read_prompt(title, body, self.bank.voice_sample(), said), guide, READ_SCHEMA)
        out = []
        for e in answer.get("edits", []):
            find = e.get("find", "")
            if not find or find not in body:
                continue
            options = [o for o in e.get("options", []) if isinstance(o, str) and o != find]
            if not options and e.get("kind") == "cut":
                options = [""]
            for n, option in enumerate(options[:3]):
                why = e.get("why", "")
                if len(options) > 1:
                    why = f"Option {n + 1} of {min(len(options), 3)}. {why}"
                out.append({"source": "editor", "kind": e.get("kind", ""), "find": find,
                            "options": [option], "replace": option, "why": why})
        return str(answer.get("read", "")), out

    def edit_section(
        self,
        section: str,
        title: str,
        guide: str,
        small_only: bool,
        item_id: str = "",
        whole: str = "",
        read: str = "",
    ) -> list[dict]:
        said = said_about(self.data_dir / "transcript.jsonl", item_id, section)
        prompt = build_prompt(section, title, self.bank.voice_sample(), said, small_only, whole, read)
        edits = self._ask(prompt, guide, SCHEMA, DRAFT_MODEL).get("edits", [])
        out = []
        for e in edits:
            find = e.get("find", "")
            if not find or find not in section:
                continue
            # Small fixes: each one changes a stretch inside `find`, and they can be combined.
            small, seen = [], set()
            for fix in e.get("small", []):
                old, new = fix.get("from", ""), fix.get("to", "")
                if not old or old == new or old not in find or old in seen:
                    continue
                seen.add(old)
                small.append({"from": old, "to": new})
            rewrites = [
                r
                for r in e.get("rewrites", [])
                if isinstance(r, str) and r.strip() and r != find
            ][:3]
            if e.get("kind") == "cut" and not small and not rewrites:
                # A cut that names no replacement removes all of `find` (not a note).
                small = [{"from": find, "to": ""}]
            all_small = find
            for fix in small:
                all_small = all_small.replace(fix["from"], fix["to"], 1)
            # `options` keeps what accepting without the card would put in (all small fixes, then rewrites).
            options = ([all_small] if small else []) + rewrites
            out.append(
                {
                    "kind": e.get("kind", ""),
                    "find": find,
                    "small": small,
                    "rewrites": rewrites,
                    "options": options,
                    "replace": options[0] if options else "",
                    "why": e.get("why", ""),
                    "quote": e.get("quote", ""),
                    "source_title": e.get("source_title", ""),
                }
            )
        return out
