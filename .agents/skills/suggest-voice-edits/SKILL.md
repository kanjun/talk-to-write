---
name: suggest-voice-edits
description: Start suggested line edits on a Talk to Write document, in the writer's own voice. Use when the writer asks for edits (whole document or just the part they're pointing at or name), wants to add or remove samples of their own writing for the edits to sound like, or asks how edits are chosen.
---

# Suggest edits in the writer's voice

The Talk to Write app does the work itself, in two passes, on the workspace's Claude
access (`claude -p`). First one call reads the whole piece as the writer's editor:
what it argues, what the writer is wrestling with (from the draft and what they have
said to the app about it), and where the logic, structure and pacing fail. It proposes
edits of any size, cuts first, each with up to three genuinely different options. Then
one call per section, run in parallel, drafts line edits that follow that read.

Voice comes from the draft itself, plus optional samples of the writer's own finished
writing when they have added some. Edits never pull the draft back toward older
phrasings; plain rewording is not an edit, and a real problem with no clearly better
fix comes as a note. What the writer said aloud is for meaning, never wording. In
Writing, the writer reviews each suggestion on its own, can switch between the
original and the proposed wording, change any option, and accept or skip it. The
"Suggest edits" button in the app calls the same thing directly.

What makes a good edit is defined once, in [`editing-guide.md`](editing-guide.md)
(most valuable first: cuts, argument, structure, pacing, voice; then notes). Read it
if the writer asks how edits are chosen or wants that changed; change it there.

## Asking for edits

Whole document, or one part of it (`scope` is the exact passage text, e.g. the passage
the writer is pointing at in `data/.apps/talk-to-write/screen.json`):

```bash
curl -s -X POST http://127.0.0.1:8099/api/suggest -H 'Content-Type: application/json' \
  -d '{"side": "canvas", "kind": "doc", "id": "<document id>"}'
curl -s -X POST http://127.0.0.1:8099/api/suggest -H 'Content-Type: application/json' \
  -d '{"side": "canvas", "kind": "doc", "id": "<document id>", "scope": "<exact passage text>"}'
```

Add `"small": true` when the writer asks for small edits only. It returns at once
(`{"started": true, "sections": N}`); the edits show up in the document over the next
couple of minutes. Tell the writer they're on their way; don't wait for them, and
don't post edits yourself.

## Optional voice samples

Without samples, edits follow the draft's own voice -- that is the default, and it
works. If the writer wants edits to sound more like other writing of theirs, ask which
of their own finished pieces to use (only writing that is theirs, never other people's
words or private notes they wouldn't want quoted), then build the samples from exactly
those files or folders:

```bash
uv run --no-sync python .agents/skills/suggest-voice-edits/python/suggest_voice_edits_skill/build_voice_bank.py \
  --source "<folder of their essays>" --file "<one essay.md>"
```

That writes `data/.apps/talk-to-write/voice/passages.jsonl`; every later edit round
reads it. `--clear` removes the samples again. Search them with
`uv run --no-sync python .agents/skills/suggest-voice-edits/python/suggest_voice_edits_skill/find_passages.py <words>`.
