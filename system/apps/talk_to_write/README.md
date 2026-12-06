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

### Listening on a phone and on a computer

The microphone turns speech into words with one of two listeners, picked when the
writer taps it:

- **A phone or tablet** (a finger is the pointer) uses the browser's own speech
  recognition (`webkitSpeechRecognition`), which phones do well.
- **A computer** uses the workspace's on-device dictation
  (`system/libs/workspace_voice`, the same engine as the chat's mic): a speech model
  runs in the page, in a worker, so talking works where the browser has no speech
  service of its own, as in the Imbue Studio desktop app (Electron). The first tap
  downloads the model once from Hugging Face (roughly 60 to 250 MB, larger where the
  computer has WebGPU; its progress shown in the bubble); the browser keeps it after that. A computer whose page can't run it (no
  secure context, audio worklet, WebAssembly or workers) falls back to the browser's
  own recognition.

Either way the mic behaves the same: tap to talk and tap to send, live words in the
bubble, Discard with Undo, words kept on the device until the app has them
(`ttw-live`, `ttw-outbox`), and a tap while a reply is read aloud stops it. When
listening fails (the microphone blocked or missing, the browser's speech service
unreachable, the model's download failing, or a recognizer that keeps ending at
once), the mic stops, a message says why, and what was heard so far is sent.

`app.toml` declares `uses_microphone = true`, so the workspace hands the app's
window the microphone (and the screen wake lock that keeps a phone awake while it
listens); without it a framed page can't listen at all.

The computer's listener is built output, like `editor.js`: `voice/build.sh` builds
`src/talk_to_write/static/voice/voice.js` (the page's module, which `app.js` imports on
the first tap) and `engine-worker.js` (the worker the model runs in), served at
`/voice/`, from `voice/voice.ts` and the workspace's voice library. The speech
runtime's own files (ONNX Runtime's WebAssembly, the speech detector's worklet and
model, about 38 MB) are not kept with the app: every workspace's chat build already
ships them, and the app serves them at `/voice/assets/voice/` from
`system/apps/chat/imbue/chat/static/assets/voice/` (`TALK_TO_WRITE_VOICE_RUNTIME_DIR`
overrides it). If they are missing, the mic says so plainly instead of listening.

The bundle's runtime code must match those files exactly. The build pins both to the
workspace's npm lock (`system/package-lock.json`): `voice/fetch_packages.mjs` fetches
just the packages the bundle needs at the lock's versions (checked against its
hashes) rather than running a full `npm install`, and `voice/build.mjs` then compares
the library's list of runtime files, made from those packages, byte for byte with
the chat's built copies, failing the build on any difference (set `CHAT_STATIC` to
another checkout's `system/apps/chat/imbue/chat/static` when this one has no chat
build). Rebuild after the workspace's voice library or its lock changes. The build
needs a workspace checkout; outside one the built files work as they are, given the
runtime files at that path.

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
