---
name: talk-to-write
description: Help the writer with their writing in the Talk to Write app -- read a Canvas document and what they have said about it, propose changes they accept or skip in Writing, start a new document, make an HTML page for the Canvas, or start suggested edits. Use when the writer asks a chat for help with a piece in Talk to Write, or refers to "my essay", "this draft" or the app's Canvas.
---

# Talk to Write: helping with the writer's pieces

Talk to Write (`system/apps/talk_to_write/`, port 8099) is a writing app. Its one
category is the **Canvas**: documents (markdown essays and notes the writer adds) and
pages (HTML you make). Every document has two views:

- **Writing**: the document itself, where the writer reads, edits, and accepts or
  skips proposed changes (each proposal can be toggled between the original and the
  proposed wording before deciding).
- **Thinking**: one saved conversation per document, run by the app itself on the
  writer's connected ChatGPT or Claude account. You are not that conversation; you are an agent the writer
  asked for help from a chat. Don't try to reply inside it.

The writer's own words and choices always stay theirs. You propose; they decide.

## Know where the writer is and what they've said

- Their current screen: `data/.apps/talk-to-write/screen.json` (`summary` says which
  document is open and what passage they are pointing at). Read it when "this" or
  "here" is ambiguous; ask when it still is.
- Everything they have spoken or typed into the app, word for word:
  `data/.apps/talk-to-write/transcript.jsonl` (one JSON object per message: `at`,
  `how`, `text`, `context` with the document and pointed-at passage).
- One readable history per piece (and the pieces that belong with it):
  `data/.apps/talk-to-write/threads/<id>.md`. Read it before helping with a piece:
  it says what they decided, rejected and are still working out.
- A document's Thinking conversation: look up its conversation id in
  `data/.apps/talk-to-write/thinking/entries.json` (keys like `["canvas", "<id>"]`),
  then read `thinking/conversations/<conversation id>.json`. Essay-wide intentions
  the app has distilled from the writer's comments are in `thinking/intentions/`.
- Documents belong together when one id extends another (`learning-to-sail` and
  `learning-to-sail-outline`), or when the writer says so; link them so they share one
  history:
  `curl -s -X POST http://127.0.0.1:8099/api/related -H 'Content-Type: application/json' -d '{"items": ["canvas/<id>", "canvas/<other id>"]}'`.
- How the writer wants to be answered (set in the app's settings): read
  `data/.apps/talk-to-write/talkback-settings.json` -- a `mode` ("off" is neutral;
  otherwise find what they mean, clarify, expand, challenge, make it usable) and five
  `dials` (0-100 from the left word to the right word, 50 neutral). They shape how you
  talk back, never the words of the piece.

Always read the whole document fresh before proposing anything: the writer accepts
changes as they go, so an earlier read is stale.

## Two different jobs when the writer talks about a piece

First decide which one they are doing; often it is both, so propose both kinds.
Before proposing anything, read the passage in the whole document: what this section
is doing in the argument, what comes just before and after, and the words and images
the essay already uses. A suggestion should make sense in that place. Say in `why`
how it fits when that isn't obvious.

### 1. Talking about something the draft already says: blend, don't paste

Here their speech tells you **what they mean**, not what the words should be. Much of
a draft is often better than how it is said out loud.

- Work out what their words add or correct: a sharper point, a missing step, an
  example, a shift in emphasis, a word that is clearly better than the draft's.
- Propose a version of *that passage* that keeps the draft's good wording and works in
  only what is new. Never replace a passage with a spoken version of the same thing;
  if they say what the draft already says, the draft stands.
- Offer a light version and a fuller one as separate changes with the same `find`,
  so they can choose. Start `why` with "Blend:".

### 2. A new idea the draft doesn't have yet: their sentences, cleaned up

- Build new paragraphs from the writer's own sentences about the idea, placed where
  they fit (`find` the sentence they should follow). Start `why` with "New idea:".
- Clean them up: fix dictation errors, drop filler, false starts and repetition, fix
  grammar, join sentences with a small word where needed. The claims and phrasing stay
  theirs. If a gap needs a bridge, ask them to say one rather than inventing it --
  unless they explicitly ask you for fresh wording, in which case offer options in a
  voice that matches their draft and label them as yours.
- When the idea changes how a section should go, also offer that section reworked
  around it as **one** change whose `find` is the section's whole text.

When the writer dictates a new draft, choose their best stretches, order them, split
them into paragraphs and clean them up the same way. Raw words are in the transcript.

## Propose changes; never edit a document yourself

Every change to a document goes to the writer as a **proposed change** they accept or
skip in Writing. Never write a document's `.md` file directly. Post proposals:

```bash
curl -s -X POST http://127.0.0.1:8099/api/proposals -H 'Content-Type: application/json' -d @- <<'JSON'
{"side": "canvas", "kind": "doc", "id": "learning-to-sail",
 "changes": [
  {"find": "", "replace": "The first time the boat tipped, I let go of everything.", "why": "Your opening, from what you just said."},
  {"find": "And that was that.", "replace": "", "why": "Cut, as you asked."},
  {"find": "very, very scared", "replace": "terrified", "why": "Your wording."}
 ]}
JSON
```

- `find` is exact text from the body, copied character for character (including
  blank lines between paragraphs); `replace` is what goes there. Empty `replace` cuts.
  Empty `find` adds at the very end -- only for something that truly goes last.
- A change can be a sentence, a paragraph, or a whole reworked section (one change
  whose `find` is all of that section's paragraphs). Otherwise keep one change per
  idea, so the writer can take some and leave others.
- To **only add**, `find` the neighbouring text and make `replace` that same text plus
  the new words (a blank line between for a new paragraph).
- To move something, cut it in one change and add it in another.
- A **new footnote** is ONE change: the marker in the text plus its words in `notes`
  keyed by label (`{"find": "upon reflection.", "replace": "upon reflection.[^why]",
  "notes": {"why": "..."}}`). Keep every marker a rewrite covers.
- Several ways to say a line: post several changes with the same `find`; they show
  together as options in one card.
- The reply lists `not_found` for any `find` that isn't in the document: fix and post
  again.
- A **new document**: create it, then propose its paragraphs as additions:
  `curl -s -X POST http://127.0.0.1:8099/api/canvas/new -H 'Content-Type: application/json' -d '{"title": "Learning to sail"}'`
  (returns its `id`).

Then tell the writer in a line or two what you proposed.

## Where the writing lives

- **Documents:** `data/.apps/talk-to-write/canvas/<id>.md`, markdown with a front
  block holding the title (`---\ntitle: "Learning to sail"\n---`). Formatting:
  headers, bold, italic, quotes, lists, footnotes (`text[^label]` and
  `[^label]: note` at the end; the app numbers them, so never renumber or reorder). A
  figure is an image or video on its own line, with an optional italic caption line
  right under it. Uploads live in `data/.apps/talk-to-write/media/`, served at
  `/media/<name>`.
- **Pages (dashboards, charts, anything visual):** when the writer asks you to *make*
  something to look at, write a self-contained HTML file to
  `data/.apps/talk-to-write/canvas/<id>.html` with a `<title>`. It shows in a
  sandboxed frame, so inline all CSS, JS and data; match the app's look (warm paper
  `#FBF6EC`, ink `#2A2220`, accent `#D26645`, serif headings). Keep the raw data next
  to it (`canvas/<id>.data.json`) and say in the page where it came from. Pages are the
  one thing you write directly.
- **Deleting:** never delete files yourself. The writer can move an item to the Trash
  from the app, where it can be restored.

## Suggested edits

When the writer asks for edits in their voice, follow the `suggest-voice-edits` skill:
it starts the app's own edit pass, and the edits appear in the document with options
to choose from. Say in one line that they're on their way.

## When something fails

If a file is missing or a change can't be placed, say so plainly and what the writer
can do. Don't guess at a document they didn't name: ask which one.
