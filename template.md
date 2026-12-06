---
title: "Talk to Write"
description: "Think through your writing, speak your ideas, and review edits in your own voice"
thumbnail: "template.svg"
version: v7
format: v2
---

# Talk to Write

This file is the manifest for the **Talk to Write** template (slug:
`talk-to-write`). It is the one document a future agent reads to understand,
present, and adapt this template. If you are an agent in a workspace that was
created from this template, this file is your script: read all of it, then
follow "How to adapt it" below.

## What it is

Think through your writing, speak your ideas, and review edits in your own voice

Talk to Write is a writing app for working on your own essays and drafts. Its one
list, the **Canvas**, holds your documents (it starts empty: you add your own writing)
and any HTML pages an agent makes for you. Every document has two views: **Writing**,
the document itself, where you type, add footnotes and images, and accept or skip
proposed changes one at a time (each can be switched between the original and the
proposed wording first); and **Thinking**, one saved conversation per document with
a thoughtful writing partner that reads the whole draft every turn, explores the
problem with you when you're still working it out, and proposes reviewable edits when
you ask for them. You can type or tap the microphone and speak; spoken words are
kept word for word. **Suggest edits** asks an editor for a whole-piece read plus line
edits in your own voice. The app also installs as its own app on a phone.

## How it works

The snapshot includes these paths (each is a repo-root-relative path copied
from the original agent onto a clean default-workspace-template base):

- `system/apps/talk_to_write`
- `system/supervisord.conf.d/talk-to-write.conf`
- `.agents/skills/talk-to-write`
- `.agents/skills/suggest-voice-edits`

- `system/apps/talk_to_write` -- the app (Flask, Python package `talk_to_write`,
  with its tests). `runner.py` serves the page and API; `store.py` keeps Canvas
  documents and pages; `versions.py` keeps version history; `thinking.py`,
  `codex_completion.py`, `thinking_focus.py` and `essay_intentions.py` run the
  Thinking conversations; `thinking-prompt.md` is Thinking's writing-craft
  instructions; `editor.py` runs Suggest edits; `talkback.py` holds the reply-style
  settings (a mode and five dials); `footnotes.py`, `render.py` and the `editor/`
  CodeMirror source (built into `static/editor.js`) make the writing view.
- `system/supervisord.conf.d/talk-to-write.conf` -- the supervisord program
  `talk-to-write`, which registers the app with `forward_port.py` from `app.toml`
  and runs the `talk-to-write` console script, serving on port **8099**. The app is a
  standalone uv project with its own `pyproject.toml` and `uv.lock`, outside the root
  workspace: the program syncs the app's own `.venv` from that lock
  (`uv sync --locked`) before it starts it.
- `.agents/skills/talk-to-write` -- how a chat agent helps with a piece: where
  documents and the writer's spoken history live, and how to propose changes
  (`POST /api/proposals`), make a document or an HTML page.
- `.agents/skills/suggest-voice-edits` -- the shared `editing-guide.md` that defines
  a good edit (read by the app on every Suggest edits round), how to start edits from
  a chat (`POST /api/suggest`), and an optional tool that builds voice samples from
  files of the writer's own finished writing.

At runtime there is one program, `talk-to-write`, on port 8099; it keeps running
after its window closes so Thinking replies can finish. Data lives under
`data/.apps/talk-to-write/` (override with `TALK_TO_WRITE_DATA_DIR`). Each Thinking
reply runs a short-lived `codex exec` on the ChatGPT account signed in with Studio
(found through the chat app's account API on port 8010); Suggest edits runs
`claude -p` calls in parallel. Neither model process gets direct access to the
app's data: the app checks each proposed change against the current draft and places
it in Writing for the writer to accept or skip.

## Recipe

This template is version `v7`. It is not a fork of the
workspace it came from -- it is DERIVED from it by a recipe: include these
paths, leave these out, apply these published-version rules. An update re-runs
the recipe against the current workspace and publishes the result as the next
version, so anything excluded stays excluded even though it still exists in the
source workspace.

The recipe is machine-read, so it lives in the sibling
[`template.toml`](template.toml) -- its `[recipe]` table -- along with
the structured requirements and the environment this template needs
installed. That file is authoritative for all of it; this one holds the prose.

## Requirements

Everything the adopting agent must deal with before this template is really
theirs. Two kinds of entry, handled at different times:

- **Activation** -- what must be SET UP before anything runs, in the
  machine-readable `requires_` forms below. The adopting agent acts on these
  ITSELF, first, before asking anything.
- **Adaptation** -- what must be DECIDED or REWIRED, in prose. Worked through
  interactively with the user, after activation.


- requires_llm: keyless. Suggest edits calls Claude through `claude -p` on the workspace's Claude subscription (Opus for the whole-piece read, Sonnet for line edits). Thinking (and its essay-intentions memory) instead runs `codex exec` on a ChatGPT subscription signed in through Imbue Studio; without that sign-in, Thinking shows "Connect your ChatGPT subscription in Studio to use Thinking." and the rest of the app still works.

Adaptation:

- **ChatGPT sign-in for Thinking.** Thinking needs a ChatGPT (Codex) account signed
  in with Studio on this workspace; it never uses an API key. Ask the user to sign in
  with ChatGPT in Studio if they want Thinking; Writing, the Canvas and Suggest edits
  work without it.
- **Claude access for Suggest edits.** Suggest edits uses `claude -p` (keyless).
  On a workspace that reaches Claude only through `ANTHROPIC_API_KEY`, switch
  `editor.py`'s calls to the keyed path per the use-ai-integration skill, or leave
  Suggest edits unavailable.
- **The Canvas starts empty.** No documents, conversations or voice samples ship.
  The user adds their own writing with `+ New` (or asks a chat to import a draft as a
  new document).
- **Voice samples are optional.** Suggest edits follows the draft's own voice by
  default. If the user wants edits to sound more like their other finished writing,
  ask which of their own pieces to use and build samples from exactly those files or
  folders with `.agents/skills/suggest-voice-edits/python/suggest_voice_edits_skill/build_voice_bank.py`
  (`--source <folder>` / `--file <file>`; `--clear` removes them).

## Environment

What this template needs INSTALLED, beyond what the template already has.
Declared in `template.toml`'s `[environment]` table; an adopting agent
converges it at ITS OWN pinned apt snapshot timestamp, so package versions come
out consistent with the rest of that agent's environment rather than frozen to
whatever this publisher happened to have.

Nothing extra -- runs on the stock workspace environment. (It uses the stock
`codex` and `claude` CLIs, both installed by the workspace build; Node and npm, also
stock, are needed only to rebuild `static/editor.js` with `editor/build.sh`.)

## How to adapt it

Instructions for the NEXT agent -- the one adapting this template into a
new agent. This is the `use-template` skill's template path; in short:

1. Read this entire file first, especially "Requirements" below. It holds two
   kinds of entry and they are handled at different times: the machine-readable
   `requires_` lines are ACTIVATION (set them up before anything runs), and
   the prose bullets are ADAPTATION (decide or rewire them afterwards).
2. Present the template to the user in plain, non-technical language: what
   it is, what it does, and what it needs from them (name the activation
   requirements).
3. Ask whether they want to use the same connectors (e.g. their own Slack).
   If YES: ACTIVATE FIRST -- initiate every `requires_permission` line NOW
   via a latchkey permission request (see the `connect-external-service` skill; the request
   opens the approval/login flow in the Imbue Studio app), wire up any
   `requires_secret` values, start the services, and get the app showing
   THE USER'S OWN DATA. Done for a data-backed app means the user can open it
   and see their own data -- NOT that a service starts or an endpoint returns
   200. Then tell them it is live and to take a look.
4. Only AFTER that (or immediately, if they chose different connectors -- the
   swap is then the first adaptation) ask: "How do you want to adapt it?"
5. Work through each requirement interactively, one at a time. Translate each
   into plain language, ask for a decision only when you genuinely need one,
   and resolve the obvious ones yourself.
6. When done, append a dated entry to "Adaptation history" below (never
   rewrite earlier entries) and commit.

## Publication history

This template's changelog: what each published version changed. The PUBLISHER
appends one entry per version (newest last); earlier entries are never rewritten.
This is distinct from "Adaptation history" below, which is the ADOPTERS' log.

### v1 (2026-10-29) -- first version: the Talk to Write app, its writing-chat skill and the voice-edit skill, with the notes folder and voice samples left for the adopter to connect

### v2 (2026-11-23) -- rendered markdown tables, cleaner phone recording handoff, and updated voice-edit commands

### v3 (2026-11-23) -- an actual app recording in the README, using explicitly authorized rendered excerpts from “Who does your AI serve?”

### v4 (2026-11-23) -- actual desktop and phone views in the README, with the writing conversation beside the essay and a framed phone view

### v5 (2026-11-25) -- steadier editing position on phones and passage matching that preserves footnote references

### v6 (2026-12-04) -- the current app: Canvas only (the Talk tab, Garden notes folder and talk-back council are gone), a Writing and a Thinking view per document with a discussion-first Thinking partner on a ChatGPT subscription signed in through Studio, suggestions reviewed one sentence-sized change at a time with a reversible original/proposed preview, a deeper Suggest edits pass, optional voice samples, a phone-friendly header, and no demo media

### v7 (2026-12-04) -- desktop and mobile screenshots with fictional demonstration content

## Adaptation history

Each agent that adapts this template appends one dated entry below. Earlier
entries are never rewritten.
