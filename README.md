# Talk to Write

<p align="center">
  <img alt="Talk to Write on a laptop, with an essay in Writing beside its Thinking conversation, and on a phone, reviewing a suggested change with Accept and Skip" src="docs/demo/talk-to-write-desktop-phone.png" width="1200">
</p>

Laptop: the essay in Writing beside its Thinking conversation, with the suggested change
marked in place. Phone: reviewing that change before accepting it.
Actual app screens with a fictional essay and sample conversation.
[Desktop screenshot](docs/demo/talk-to-write-desktop.png) ·
[Phone screenshot](docs/demo/talk-to-write-mobile.png) ·
[Phone Thinking screenshot](docs/demo/talk-to-write-mobile-thinking.png)

<p align="center">
  <a href="https://studio.imbue.com/open?git_url=https://github.com/kanjun/talk-to-write"><img alt="Open in Imbue Studio" height="64" src="https://img.shields.io/badge/Open%20in%20Imbue%20Studio-D8D1C0?style=for-the-badge"></a>
</p>

Didn't work? Create a Studio workspace and paste this to your agent:
` /use-template https://github.com/kanjun/talk-to-write`

## Why you care

Most writing help either rewrites you into generic prose or only asks questions.
Talk to Write gives each of your drafts a thinking partner that reads the whole piece,
helps you work out what you actually mean, and proposes edits you review one at a time
-- so the essay gets sharper and still sounds like you.

## How to use it

1. **Add a draft.** Open Talk to Write, tap **+ New** on the Canvas, and type or
   paste your writing. Double-tap anywhere in a document to keep editing; footnotes,
   images, videos and captions are in the toolbar.
2. **Think it through.** Switch the document to **Thinking** (or show both side by
   side on a laptop). Its first reply gives a reading of the piece and a few real
   questions. Select a passage and say "this paragraph loses steam" to explore the
   problem together, or "rewrite this" when you want wording. Type, dictate, or tap the
   red microphone in Writing to speak; attach screenshots when they help.
3. **Review changes in Writing.** Proposed edits appear in place. Each one is
   reviewed on its own: flip between the original and the proposal, tweak the words,
   then accept or skip. Every change is in version history and can be undone.
4. **Ask for an editor's pass.** **Suggest edits** returns a whole-piece read plus
   line edits -- cuts first, each with a few genuinely different options.
5. **Tune how it talks back.** The sliders icon sets a mode (find what I mean,
   clarify, expand, challenge, make it usable) and five dials such as affirm vs.
   push back and fast vs. deep.

<p align="center">
  <img alt="Thinking on a phone: a question about a selected paragraph, a reply about what the scene does for the essay, and a button to review the resulting suggestions in Writing" src="docs/demo/talk-to-write-mobile-thinking.png" width="320">
</p>

You can also ask your workspace chat for help ("propose a tighter ending for my
sailing essay"); its proposals land in the same review flow. Thinking runs on your
ChatGPT subscription signed in with Studio; Suggest edits uses your workspace's
Claude access.

## Ideas for making it yours

- Add samples of your own published essays so suggested edits match your voice more
  closely (ask the agent to build voice samples from a folder you choose).
- Rewrite `thinking-prompt.md` to emphasize the craft you care about -- say, shorter
  sentences, or a particular form like personal essays or op-eds.
- Edit the editing guide to change what counts as a good edit, for example fewer
  cuts and more structural notes.
- Add a scheduled routine that gathers the week's Thinking conversations into a
  summary of open questions for each draft.
- Change the app's colors and fonts in `static/app.css` to match your own site.

## What this is

This repository is a published **Imbue Studio template**: a clean, bootable
snapshot of what an agent built, ready to adapt into your own. It is NOT the
generic workspace template -- it is this specific project.

[`template.md`](template.md) is the full manifest -- what it is, how it
works, what it needs to run, and what to adapt -- with the
machine-readable half (recipe, requirements, and the environment it needs
installed) in [`template.toml`](template.toml).
