"""Markdown to the HTML the document view shows.

Plain markdown plus a few conventions a writer needs:

- an image or video on its own line, followed straight away by a line in
  italics, is a figure with that line as its caption::

      ![Learning versus research](/media/diagram.png)
      *Learning is understanding what someone else already understands.*

- a "picture" whose address is a video file (.mp4, .mov, .webm, .m4v) is a
  playable video; a YouTube or Vimeo link is embedded;
- footnotes: ``text[^why]`` and ``[^why]: the note`` at the end, numbered by where each
  marker first appears (see footnotes.py); a marker with no words yet and a note with no
  marker both stay visible;
- a ``> [!kind] Title`` blockquote is a titled callout box.
"""

import html
import re

import markdown

from talk_to_write import footnotes
from talk_to_write.list_rendering import ListsAfterParagraphs

FRONTMATTER = re.compile(r"\A---\n(.*?)\n---\n?", re.S)
IMAGE_LINE = re.compile(r"^!\[([^\]]*)\]\(([^)\s]+)(?:\s+\"[^\"]*\")?\)\s*$")
CAPTION_LINE = re.compile(r"^(?:\*([^*].*?)\*|_([^_].*?)_)\s*$")
VIDEO_EXT = re.compile(r"\.(mp4|mov|webm|m4v)(\?.*)?$", re.I)
YOUTUBE = re.compile(r"(?:youtube\.com/watch\?v=|youtu\.be/)([\w-]{6,})")
VIMEO = re.compile(r"vimeo\.com/(\d+)")
CALLOUT = re.compile(
    r"<blockquote>\s*<p>\[!(\w+)\][ \t]*([^\n<]*)(?:\n|<br />\n?)?", re.S
)
FENCE = re.compile(r"^(```|~~~)")


def strip_frontmatter(text: str) -> str:
    match = FRONTMATTER.match(text)
    return text[match.end() :] if match else text


def inline(text: str) -> str:
    out = markdown.markdown(text, extensions=[])
    return re.sub(r"^<p>(.*)</p>$", r"\1", out.strip(), flags=re.S)


def media_html(src: str, alt: str) -> str:
    src_attr = html.escape(src, quote=True)
    if found := YOUTUBE.search(src):
        return (
            f'<div class="embed"><iframe src="https://www.youtube-nocookie.com/embed/{found.group(1)}" '
            'allow="fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>'
        )
    if found := VIMEO.search(src):
        return (
            f'<div class="embed"><iframe src="https://player.vimeo.com/video/{found.group(1)}" '
            'allow="fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>'
        )
    if VIDEO_EXT.search(src):
        return (
            f'<video src="{src_attr}" controls playsinline preload="metadata"></video>'
        )
    return f'<img src="{src_attr}" alt="{html.escape(alt, quote=True)}" loading="lazy">'


def figures(md: str) -> str:
    """Turn a picture/video line (and the italic line under it) into a <figure>."""
    lines = md.split("\n")
    out: list[str] = []
    in_fence = False
    i = 0
    while i < len(lines):
        line = lines[i]
        if FENCE.match(line.strip()):
            in_fence = not in_fence
        media = None
        if not in_fence:
            if found := IMAGE_LINE.match(line.strip()):
                media = (found.group(2), found.group(1))
        if media is None:
            out.append(line)
            i += 1
            continue
        caption = ""
        if i + 1 < len(lines) and (cap := CAPTION_LINE.match(lines[i + 1].strip())):
            caption = cap.group(1) or cap.group(2) or ""
            i += 1
        block = f'<figure class="fig" data-src="{html.escape(media[0], quote=True)}">{media_html(*media)}'
        if caption:
            block += f"<figcaption>{inline(caption)}</figcaption>"
        out.extend(["", block + "</figure>", ""])
        i += 1
    return "\n".join(out)


def note_markers(md: str) -> tuple[str, list[tuple[str, str, bool]], list[tuple[str, str]]]:
    """Take the notes out of `md` and put a numbered marker in place of each [^label].

    Returns the text, the numbered notes ([(label, words, missing)] in reading order) and the
    loose ones ([(label, words)]: no marker in the text)."""
    found = footnotes.scan(md)
    if not found.refs and not found.notes:
        return md, [], []
    numbers, words = found.numbers(), found.by_label()
    missing = set(found.missing())
    in_text = [r for r in found.refs if not any(n.start <= r.start < n.end for n in found.notes)]
    body = md
    for r in sorted(in_text, key=lambda r: r.start, reverse=True):
        cls = "fn missing" if r.label in missing else "fn"
        sup = f'<sup class="{cls}" data-fn="{html.escape(r.label, quote=True)}">{numbers[r.label]}</sup>'
        body = body[: r.start] + sup + body[r.end :]
    # Positions shift once markers are swapped in, so take the notes out by scanning again.
    body = footnotes.without_notes(body)
    numbered = [(lab, words[lab].text if lab in words else "", lab in missing) for lab in numbers]
    loose = [(n.label, n.text) for n in found.loose()]
    return body, numbered, loose


def note_words(text: str) -> str:
    """A note's words as html; markers inside it point at other notes by number."""
    return markdown.markdown(text, extensions=["tables", "sane_lists", ListsAfterParagraphs()])


def notes_html(numbered: list, loose: list, numbers: dict[str, int]) -> str:
    if not numbered and not loose:
        return ""

    def words(text: str) -> str:
        out = note_words(text)
        return re.sub(
            r"\[\^([^\]\s]+)\]",
            lambda m: f'<sup class="fn" data-fn="{html.escape(m.group(1), quote=True)}">{numbers.get(m.group(1), "")}</sup>',
            out,
        )

    parts = ['<section class="footnote notes">']
    if numbered:
        parts.append('<ol class="note-list">')
        for lab, text, missing in numbered:
            key = html.escape(lab, quote=True)
            parts.append(
                f'<li class="note{" missing" if missing else ""}" data-fn="{key}">'
                f'<span class="note-num">{numbers[lab]}</span><div class="note-text">{words(text) if text.strip() else ""}</div></li>'
            )
        parts.append("</ol>")
    if loose:
        parts.append('<div class="notes-loose"><div class="notes-loose-head">Notes not in the text</div><ol class="note-list">')
        for lab, text in loose:
            key = html.escape(lab, quote=True)
            parts.append(
                f'<li class="note loose" data-fn="{key}"><span class="note-num"></span>'
                f'<div class="note-text">{words(text)}</div>'
                '<div class="note-acts"><button class="btn" data-note-place>Put it in the text</button>'
                '<button class="btn" data-note-trash>Move to Trash</button></div></li>'
            )
        parts.append("</ol></div>")
    parts.append("</section>")
    return "\n".join(parts)


def render(text: str) -> str:
    md = strip_frontmatter(text)
    md, numbered, loose = note_markers(md)
    md = figures(md)
    out = markdown.markdown(md, extensions=["tables", "fenced_code", "sane_lists", ListsAfterParagraphs()])

    def callout(found: re.Match) -> str:
        kind, label = found.group(1).lower(), found.group(2).strip()
        heading = html.escape(label) or {"claude": "Claude's words"}.get(
            kind, kind.capitalize()
        )
        return f'<blockquote class="callout callout-{kind}"><div class="callout-title">{heading}</div><p>'

    numbers = {lab: i + 1 for i, (lab, _, _) in enumerate(numbered)}
    return CALLOUT.sub(callout, out) + notes_html(numbered, loose, numbers)
