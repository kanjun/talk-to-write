# talk-to-write

Write on a Canvas, think each document through in its own conversation, and review
suggested edits in your own voice.

## Canvas

The Canvas is the app's one list: documents (markdown, under `canvas/<id>.md`) and
pages (self-contained HTML an agent made, under `canvas/<id>.html`). A fresh install
starts empty; `+ New` makes a document. Deleted items go to the Trash, where they can
be restored. Every change is kept in version history.

A document has Writing and Thinking in its toolbar. Writing is the document itself:
double-tap to type, add footnotes, images, videos and captions. On a laptop the two
views can sit side by side, and a second document can open beside the first.

## Thinking conversations

Thinking is one saved conversation per document. Its first reply offers an
intellectual reading and relevant questions; later messages can explore, synthesize,
outline, or propose changes. Its text box accepts typing and desktop dictation, and
images can be attached. Proposed changes appear in Writing through the normal
accept/skip flow, where each one can be switched between the original and the
proposed wording before deciding.

The red microphone in Writing sends speech to that document's Thinking conversation,
with the selected text and surrounding passage. Its destination is captured when
recording begins, so navigating does not send it to another document. Spoken replies
use the read-aloud toggle; typing never triggers speech. Everything said or typed is
also kept word for word in `transcript.jsonl` and in one readable history per
document group under `threads/`.

Every model request includes the freshly read whole draft, the latest focused
conversation (selected passages and comments, without old document snapshots), the
document's essay intentions (explicit essay-wide aims distilled from the writer's own
comments), and the reply preferences set in the app's settings (a mode and five
dials). `thinking-prompt.md` holds the writing-craft instructions: reader knowledge
and earned argument, movement and tension, whole-essay judgment, discussion first
when the writer is exploring, direct edits when they ask, and adapting to each
writer's own draft and stated preferences rather than a house style.

Thinking runs on whichever AI account is connected in Studio: a ChatGPT
subscription (through `codex exec`) or a Claude subscription (through `claude -p`).
With both connected, the writer's default account in Studio decides which model
is selected first (then the most recently used; ChatGPT otherwise), and the
selector offers both accounts' models, labelled by account. Accounts are re-read
at most every 30 seconds, so connecting one needs no restart; if Studio doesn't
answer, the last good list is kept. A writer whose chosen model's account fails
to load sees that account's error rather than a reply from the other account. `thinking_providers.py`
owns that choice. One short-lived process runs per reply at high effort; no
per-document agent stays in memory. `thinking-prompt.md` replaces the built-in
instructions; the child runs in an empty directory with project guidance,
settings, skills and shell tools disabled (Claude gets no built-in tools at all;
attached images travel inline in its message). Claude runs only on a
subscription account, never an API key. Its one tool reads this document's saved suggestion
decisions. Authentication stays with each harness, and an ambient API key is
removed from the child environment so the subscription is not silently replaced.

`thinking/` under the app's data directory holds entry identities, conversations,
model settings, intentions, and each run's inputs and outputs. Unsent drafts stay on
the device. A restart interrupts pending replies honestly; retry keeps the original
message. Stop cancels the current child process and keeps the conversation.

The validated response model defines both the expected reply and the generated output
schema. The app checks the current document revision before submitting changes, keeps
unplaced wording in the conversation, and writes accepted suggestions through the
versioned document mechanism. Neither the thinking model nor its subprocess gets
direct access to the app's data.

## Suggest edits

The Suggest edits button asks Claude (through `claude -p` on the workspace's Claude
access) for an editor's read of the whole piece, then line edits per section that
follow it. Each suggestion is reviewed on its own in Writing. What makes a good edit
lives in `.agents/skills/suggest-voice-edits/editing-guide.md`. Voice comes from the
draft itself, plus optional samples of the writer's own finished writing in
`voice/passages.jsonl` (empty by default; the suggest-voice-edits skill's tool builds
it from files the writer chooses).

## Data

Everything lives under `TALK_TO_WRITE_DATA_DIR` (default `data/.apps/talk-to-write`):
`canvas/`, `trash/`, `media/`, `versions/`, `suggestions/`, `thinking/`, `threads/`,
`voice/`, `transcript.jsonl`, `talkback-settings.json` and `screen.json`. Verify
data-changing behavior against an isolated app instance with its own data directory.

## Position during editing transitions

Entering and leaving editing preserve the currently visible passage at its screen
height. The cursor and selection do not determine the exit position. Scrolling while
editing updates a cheap viewport snapshot; transactions map its source position
through edits. Keyboard expansion freezes the last stable snapshot before blur, which
may arrive after the browser has already scrolled.

`editor/reading-map.js` pairs complete parsed source passages with the actual rendered
DOM, preserving character offsets through links, emphasis, entities, escapes and
footnotes. Repeated passages pair in document order only when their counts agree. A
map belongs to exactly one source revision. Unsupported rendering, ambiguous counts,
or a stale revision use the existing scroll distance instead of searching for a short
phrase. No persistent paragraph IDs are stored.

The transition waits for CodeMirror to draw the source position before measuring it,
keeps an article in layout throughout the swap, and releases corrections on user
interaction. Background document refreshes wait until the transition ends. Leaving
editing does not reorder footnote definitions; that would change source positions
during the swap. Source mapping is rebuilt only with the reading view, not on each
scroll event.

`editor/build.sh` rebuilds `src/talk_to_write/static/editor.js` from `editor/`
(needs Node and npm). Browser checks cover passage mapping and viewport snapshots.
Native phone keyboard animation still requires checking on a device.
