"""Talk to Write: talk out loud and turn the best of what you say into writing in your own voice.

Writing and conversation, on one page:

- Canvas: documents (markdown) and pages (HTML the agent made) under DATA_DIR.
- Thinking: each document's spoken and typed conversation, with the whole draft,
  selected passage, recent discussion and essay intentions on every reply.
- Suggest edits: an editor's read and line edits for the writer to accept or skip.

Thinking submits suggestions for the writer to accept in Writing.

Services run from the workspace repo root. Persistent state lives under ``DATA_DIR``
(``TALK_TO_WRITE_DATA_DIR`` overrides it; never hardcode the path) and the port is
``PORT`` (``TALK_TO_WRITE_PORT``).
"""

import hashlib
import json
import os
import queue
import re
import secrets
import threading
import time
import atexit
import signal
import sys
from pathlib import Path

from flask import (
    Flask,
    Response,
    abort,
    jsonify,
    request,
    send_file,
    stream_with_context,
)
from werkzeug.serving import run_simple

from talk_to_write import footnotes, talkback, threads
from talk_to_write.editor import Editor
from talk_to_write.render import render
from talk_to_write.store import (
    FRONTMATTER,
    Store,
    StoreError,
    body_of,
    item_title,
    set_title,
)
from talk_to_write.versions import Versions
from talk_to_write.codex_completion import ThinkingError
from talk_to_write.thinking import Thinking
from talk_to_write.thinking_images import MAX_IMAGE_BYTES
from talk_to_write.thinking_context import history_messages
from talk_to_write.paragraph_edits import split_suggestions

DATA_DIR = Path(os.environ.get("TALK_TO_WRITE_DATA_DIR", "data/.apps/talk-to-write"))
PORT = int(os.environ.get("TALK_TO_WRITE_PORT", "8099"))

SHELL_STATIC_MODULES_DIR = Path(
    "system/apps/system_interface/imbue/system_interface/static/_static"
)
SHELL_STATIC_MODULE_NAMES = ("app_contract.js", "context_menu.js")
SHELL_PAGE_SCRIPT = """<script type="module">
  import { connectToShell } from "/_static/app_contract.js";
  import { installElementContextMenu } from "/_static/context_menu.js";
  let handshake = null;
  const connection = connectToShell({
    onHandshake: (received) => {
      handshake = received;
      connection.location(location.pathname + location.search + location.hash, document.title);
    },
  });
  installElementContextMenu({ connection, handshake: () => handshake });
  addEventListener("hashchange", () => { if (handshake) connection.location(location.pathname + location.search + location.hash, document.title); });
</script>"""

STATIC_DIR = Path(__file__).parent / "static"
ICON = Path(__file__).resolve().parents[2] / "icon.svg"
SENTENCE = re.compile(r"[^.!?\n]+[.!?]*")

app = Flask("talk_to_write", static_folder=None)
store = Store(DATA_DIR)
versions = Versions(DATA_DIR / "versions")
editor = Editor(DATA_DIR)
# (side, id) -> mtime of the app's own last write, so the change watcher can tell
# the app's writes (the writer's) from everyone else's (the agent's, or another app's).
own_writes: dict[tuple[str, str], float] = {}


def fail(message: str, status: int = 400) -> tuple[Response, int]:
    return jsonify({"error": message}), status


@app.errorhandler(StoreError)
@app.errorhandler(ThinkingError)
def plain_error(err: Exception) -> tuple[Response, int]:
    return fail(str(err))


# ---------------------------------------------------------------------------
# Page and static files
# ---------------------------------------------------------------------------


def page_version() -> str:
    """Changes whenever the page's files change: a phone never keeps an old copy, and an open
    page reloads itself when it sees a new one."""
    return str(
        int(
            max(
                (STATIC_DIR / n).stat().st_mtime
                for n in (
                    "app.js",
                    "app.css",
                    "editor.js",
                    "index.html",
                    "thinking.js",
                    "thinking-images.js",
                    "voice/voice.js",
                )
            )
        )
    )


@app.route("/api/page-version")
def page_version_route() -> Response:
    return jsonify({"version": page_version()})


@app.route("/")
def index() -> Response:
    page = (STATIC_DIR / "index.html").read_text()
    version = page_version()
    # The second pane of side by side is this page in a frame: only the outer page talks to the shell.
    shell = "" if request.args.get("beside") else SHELL_PAGE_SCRIPT
    page = page.replace("{{VERSION}}", version).replace("{{SHELL_PAGE_SCRIPT}}", shell)
    return Response(page, mimetype="text/html", headers={"Cache-Control": "no-cache"})


@app.route("/api/talk-settings")
def get_talk_settings() -> Response:
    return jsonify(talkback.load_settings(DATA_DIR))


@app.route("/api/talk-settings", methods=["PUT"])
def put_talk_settings() -> Response:
    saved = talkback.save_settings(DATA_DIR, request.get_json(force=True))
    return jsonify(saved)


@app.route("/static/<name>")
def static_file(name: str) -> Response:
    if name not in {"app.js", "app.css", "editor.js", "thinking.js", "thinking-images.js", "tour.js"}:
        abort(404)
    return send_file((STATIC_DIR / name).absolute(), max_age=0)


VOICE_DIR = STATIC_DIR / "voice"
VOICE_TYPES = {
    ".js": "text/javascript",
    ".mjs": "text/javascript",
    ".wasm": "application/wasm",
    ".onnx": "application/octet-stream",
}


# The speech runtime's own files (ONNX Runtime's WebAssembly, the speech detector's worklet and model) are not
# kept here: every workspace's chat build already ships them, at the versions voice/build.sh pins the bundle to.
VOICE_RUNTIME_DIR = Path(
    os.environ.get("TALK_TO_WRITE_VOICE_RUNTIME_DIR", Path(__file__).resolve().parents[3] / "chat/imbue/chat/static/assets/voice")
)


def _send_voice_file(root: Path, name: str) -> Response:
    path = (root / name).resolve()
    if not path.is_relative_to(root.resolve()) or not path.is_file() or path.suffix not in VOICE_TYPES:
        abort(404)
    return send_file(path, mimetype=VOICE_TYPES[path.suffix], max_age=0)


@app.route("/voice/<path:name>")
def voice_file(name: str) -> Response:
    """The Talk button's on-device listener for computers, built by voice/build.sh: its module and the worker
    the speech model runs in."""
    return _send_voice_file(VOICE_DIR, name)


@app.route("/voice/assets/voice/<path:name>")
def voice_runtime_file(name: str) -> Response:
    """The speech runtime's own files, served from the workspace chat's build."""
    return _send_voice_file(VOICE_RUNTIME_DIR, name)


@app.route("/icon.svg")
def icon() -> Response:
    return send_file(ICON, mimetype="image/svg+xml")


PWA_DIR = STATIC_DIR / "pwa"
PWA_MANIFEST = {
    "name": "Talk to Write",
    "short_name": "Talk to Write",
    "id": "/",
    "start_url": "/",
    "scope": "/",
    "display": "standalone",
    "background_color": "#FBF6EC",
    "theme_color": "#FBF6EC",
    "icons": [
        {"src": "/pwa/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
        {"src": "/pwa/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
        {"src": "/pwa/icon-maskable-192.png", "sizes": "192x192", "type": "image/png", "purpose": "maskable"},
        {"src": "/pwa/icon-maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
    ],
}


@app.route("/manifest.webmanifest")
def pwa_manifest() -> Response:
    """What a phone or computer reads to install Talk to Write as its own app: name, colours, icons."""
    response = jsonify(PWA_MANIFEST)
    response.mimetype = "application/manifest+json"
    return response


@app.route("/sw.js")
def pwa_worker() -> Response:
    """The installed app's background worker, served from the top so it covers every page."""
    response = send_file((PWA_DIR / "sw.js").absolute(), mimetype="text/javascript", max_age=0)
    response.headers["Service-Worker-Allowed"] = "/"
    return response


@app.route("/pwa/<name>")
def pwa_icon(name: str) -> Response:
    """The installed app's icons."""
    path = (PWA_DIR / name).resolve()
    if path.parent != PWA_DIR.resolve() or not path.is_file() or path.suffix not in (".png", ".svg"):
        abort(404)
    return send_file(path, max_age=86400)


@app.route("/_static/<basename>")
def shell_module(basename: str) -> Response:
    if basename not in SHELL_STATIC_MODULE_NAMES:
        abort(404)
    module_path = SHELL_STATIC_MODULES_DIR / basename
    if not module_path.is_file():
        abort(404)
    return send_file(module_path.absolute(), mimetype="text/javascript")


@app.route("/health")
def health() -> Response:
    return Response('{"status": "ok"}', mimetype="application/json")


@app.route("/media/<name>")
def media(name: str) -> Response:
    path = (store.media / name).resolve()
    if path.parent != store.media.resolve() or not path.is_file():
        abort(404)
    return send_file(path, conditional=True)


@app.route("/api/media", methods=["POST"])
def upload_media() -> Response | tuple[Response, int]:
    file = request.files.get("file")
    if not file or not file.filename:
        return fail("No file came through. Try again.")
    name = store.save_media(file.filename, file.read())
    return jsonify({"url": f"/media/{name}"})


# ---------------------------------------------------------------------------
# Lists
# ---------------------------------------------------------------------------


@app.route("/api/canvas")
def canvas_list() -> Response:
    return jsonify({"items": store.items(), "trash": len(store.trash())})


@app.route("/api/canvas/new", methods=["POST"])
def canvas_new() -> Response:
    title = (request.get_json(silent=True) or {}).get("title") or "Untitled"
    return jsonify({"id": store.create_doc(title)})


# ---------------------------------------------------------------------------
# One document or page
# ---------------------------------------------------------------------------


def stash_undo(side: str, item_id: str, payload: dict) -> str:
    """Keep what's needed to undo one card action; returns its token. The last 30 are kept."""
    path = suggestions_file(side, item_id).with_suffix(".undo.json")
    saved = json.loads(path.read_text()) if path.exists() else {}
    token = secrets.token_hex(6)
    saved[token] = {**json.loads(json.dumps(payload)), "at": time.time()}
    for old in sorted(saved, key=lambda k: saved[k]["at"])[:-30]:
        del saved[old]
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(saved, ensure_ascii=False))
    return token


def take_undo(side: str, item_id: str, token: str) -> dict | None:
    path = suggestions_file(side, item_id).with_suffix(".undo.json")
    saved = json.loads(path.read_text()) if path.exists() else {}
    found = saved.pop(token, None)
    if found is not None:
        path.write_text(json.dumps(saved, ensure_ascii=False))
    return found


def suggestions_file(side: str, item_id: str) -> Path:
    digest = hashlib.sha1(f"{side}:{item_id}".encode()).hexdigest()[:16]
    return DATA_DIR / "suggestions" / f"{digest}.json"


def load_suggestions(side: str, item_id: str) -> list[dict]:
    path = suggestions_file(side, item_id)
    if not path.exists():
        return []
    items = json.loads(path.read_text()).get("suggestions", [])
    if any(s.get("status") == "pending"
           and s.get("review_granularity") != "sentence" for s in items):
        text, _ = read_item(side, "doc", item_id)
        return split_suggestions(items, split_doc(text)[1])
    return items


def save_suggestions(side: str, item_id: str, items: list[dict]) -> None:
    path = suggestions_file(side, item_id)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(
            {"side": side, "id": item_id, "suggestions": items},
            indent=1,
            ensure_ascii=False,
        )
    )


def norm(text: str) -> str:
    return re.sub(r"[^\w]+", " ", text.lower()).strip()


def said_in(body: str) -> list[dict]:
    """Which things the writer said appear in this document, and when they were said."""
    doc = norm(body)
    found = []
    for entry in store.transcript():
        for sentence in SENTENCE.findall(entry.get("text", "")):
            s = norm(sentence)
            if len(s) > 12 and s in doc:
                found.append({"text": sentence.strip(), "at": entry["at"]})
    return found


def split_doc(text: str) -> tuple[str, str]:
    """(the property block, the body) of a document."""
    match = FRONTMATTER.match(text)
    return (text[: match.end()], text[match.end() :]) if match else ("", text)


SOURCE_PROP = re.compile(r"^source:\s*\"?(https?://[^\"\s]+)\"?\s*$", re.M)


def source_url(text: str) -> str | None:
    """Where an imported document came from (its ``source:`` property), to link back to it."""
    front = split_doc(text)[0]
    found = SOURCE_PROP.search(front)
    return found.group(1) if found else None


def write_item(
    side: str, kind: str, item_id: str, text: str, who: str = "you", fresh: bool = False
) -> float:
    """Write a document or note, keeping version history: the state before (if it was never
    recorded) and the new state."""
    old, _ = read_item(side, kind, item_id)
    if not versions.has_any(side, item_id):
        versions.record(side, item_id, old, "earlier")
    modified = store.write(kind, item_id, text)
    own_writes[(side, item_id)] = modified
    versions.record(side, item_id, text, who, fresh=fresh)
    return modified


def read_item(side: str, kind: str, item_id: str) -> tuple[str, float]:
    """Canvas is the only side: anything else is refused rather than read from elsewhere."""
    if side != "canvas":
        raise StoreError("That document isn't on the Canvas.")
    return store.read(kind, item_id), store.path(kind, item_id).stat().st_mtime


def doc_stamp(side: str, modified: float, pending: list[dict], item_id: str) -> str:
    """Changes whenever the document, its pending edits, or whether edits are coming changes."""
    ids = ",".join(sorted(s["id"] for s in pending))
    return f"{modified}|{ids}|{int(editor.busy(side, item_id))}"


@app.route("/api/stamp")
def get_stamp() -> Response:
    """A cheap check the open page makes every few seconds, in case a live update was missed."""
    side, kind, item_id = (
        request.args.get("side", "canvas"),
        request.args.get("kind", "doc"),
        request.args.get("id", ""),
    )
    try:
        _, modified = read_item(side, kind, item_id)
    except (OSError, ValueError, KeyError):
        return jsonify({"stamp": "gone"})
    pending = [
        s for s in load_suggestions(side, item_id) if s.get("status") == "pending"
    ]
    return jsonify({"stamp": doc_stamp(side, modified, pending, item_id)})


@app.route("/api/doc")
def get_doc() -> Response:
    side, kind, item_id = (
        request.args.get("side", "canvas"),
        request.args.get("kind", "doc"),
        request.args.get("id", ""),
    )
    text, modified = read_item(side, kind, item_id)
    if not versions.has_any(side, item_id):
        versions.record(side, item_id, text, "earlier")
    if side == "canvas" and kind == "page":
        return jsonify(
            {
                "kind": "page",
                "title": item_title("page", text, item_id),
                "source": text,
                "modified": modified,
            }
        )
    body, title = body_of(text).lstrip("\n"), item_title("doc", text, item_id)
    pending = [
        s for s in load_suggestions(side, item_id) if s.get("status") == "pending"
    ]
    return jsonify(
        {
            "kind": "doc",
            "title": title,
            "body": body,
            "html": render(text),
            "modified": modified,
            "said": said_in(body),
            "source_url": source_url(text),
            "suggestions": pending,
            "suggesting": editor.busy(side, item_id),
            "stamp": doc_stamp(side, modified, pending, item_id),
        }
    )


@app.route("/api/doc", methods=["PUT"])
def put_doc() -> Response | tuple[Response, int]:
    data = request.get_json(force=True)
    side, kind, item_id, body = (
        data.get("side"),
        data.get("kind"),
        data.get("id", ""),
        data.get("body", ""),
    )
    text, modified = read_item(side, kind, item_id)
    base = data.get("base")
    if base is not None and modified > float(base) + 0.01:
        return fail(
            "This changed while you were editing (the agent may have just edited it). Copy anything you need, then tap Done to see the latest.",
            409,
        )
    front = split_doc(text)[0]
    if data.get("tidy"):
        # Done typing: notes go to the end in reading order (never mid-typing).
        body = footnotes.tidy(body)
    new = front + "\n" + body.lstrip("\n")
    new = set_title(new, (data.get("title") or "Untitled").strip())
    return jsonify({"modified": write_item(side, kind, item_id, new), "body": body.lstrip("\n")})


# ---------------------------------------------------------------------------
# Notes (footnotes): edited from the card that opens on a note's number
# ---------------------------------------------------------------------------


def shown_body(side: str, text: str) -> str:
    """The body as the page and the editor get it."""
    return body_of(text).lstrip("\n")


def change_notes(change) -> Response | tuple[Response, int]:
    """Read the document, let `change(body)` rewrite its body, write it back; answer with the new body.
    `base` (when sent) guards against writing over a change made meanwhile."""
    data = request.get_json(force=True)
    side, kind, item_id = data.get("side"), data.get("kind"), data.get("id", "")
    text, modified = read_item(side, kind, item_id)
    base = data.get("base")
    if base is not None and modified > float(base) + 0.01:
        return fail("This changed a moment ago. Tap the note again to see the latest.", 409)
    front, body = split_doc(text)
    new_body = change(body, data)
    if isinstance(new_body, tuple):
        return new_body
    token = None
    if data.get("undoable"):
        token = stash_undo(side, item_id, {"start": 0, "old": body, "new": new_body, "items": load_suggestions(side, item_id)})
    modified = write_item(side, kind, item_id, front + new_body, "you", fresh=bool(data.get("undoable")))
    if data.get("undoable"):
        versions.seal(side, item_id)
    return jsonify({"modified": modified, "body": shown_body(side, front + new_body), "token": token})


@app.route("/api/note", methods=["POST"])
def save_note() -> Response | tuple[Response, int]:
    """Give one note new words: {side, kind, id, label, text, base}. Adds the note if it has none."""
    return change_notes(lambda body, d: footnotes.set_note(body, str(d.get("label", "")), str(d.get("text", ""))))


@app.route("/api/note/remove", methods=["POST"])
def remove_note() -> Response | tuple[Response, int]:
    """Take a note out (its words and its markers): {side, kind, id, label, base}. Undoable."""
    return change_notes(lambda body, d: footnotes.remove_note(body, str(d.get("label", ""))))


@app.route("/api/note/undo", methods=["POST"])
def undo_note() -> Response | tuple[Response, int]:
    """Undo a note change ({side, kind, id, token}): the text goes back if nothing changed it since."""
    data = request.get_json(force=True)
    side, kind, item_id = data.get("side"), data.get("kind"), data.get("id", "")
    saved = take_undo(side, item_id, str(data.get("token", "")))
    if not saved:
        return fail("That can't be undone any more.")
    text, _ = read_item(side, kind, item_id)
    front, body = split_doc(text)
    if body != saved["new"]:
        return fail("The text has changed since, so it can't be undone here. Version history has the earlier text.")
    write_item(side, kind, item_id, front + saved["old"], "you", fresh=True)
    versions.seal(side, item_id)
    return jsonify({"ok": True})


@app.route("/api/note/place", methods=["POST"])
def place_note() -> Response | tuple[Response, int]:
    """Put a loose note's marker into the text: {side, kind, id, label, at, base} (`at` an index in the body)."""

    def place(body: str, d: dict):
        at = int(d.get("at", -1))
        if not 0 <= at <= len(body):
            return fail("Couldn't find that spot in the text.")
        return footnotes.place_marker(body, str(d.get("label", "")), at)

    return change_notes(place)


# ---------------------------------------------------------------------------
# Suggested edits (posted by the agent or Thinking, accepted or skipped by the writer)
# ---------------------------------------------------------------------------


suggestions_lock = threading.Lock()


def keep_edit_markers(e: dict) -> dict:
    """A voice edit never drops a note's marker: each option and small fix keeps the markers it covers."""
    e = dict(e)
    find = e.get("find", "")
    if not footnotes.labels_in(find):
        return e
    for key in ("options", "rewrites"):
        if isinstance(e.get(key), list):
            e[key] = [footnotes.keep_markers(find, o)[0] if isinstance(o, str) and o.strip() else o for o in e[key]]
    if isinstance(e.get("replace"), str) and e["replace"].strip():
        e["replace"] = footnotes.keep_markers(find, e["replace"])[0]
    if isinstance(e.get("small"), list):
        e["small"] = [
            {**f, "to": footnotes.keep_markers(f.get("from", ""), f.get("to", ""))[0]} if f.get("to", "").strip() else f
            for f in e["small"]
        ]
    return e


def add_edits(side: str, item_id: str, edits: list[dict]) -> None:
    """A section's edits are ready: add them to the document's pending suggestions."""
    with suggestions_lock:
        items = load_suggestions(side, item_id)
        # A new round adds ideas next to the earlier ones; only an exact repeat is left out.
        def same(e: dict) -> tuple:
            return (e["find"], tuple(e.get("options") or [e.get("replace", "")]))

        taken = {same(i) for i in items if i.get("status") == "pending"}
        for e in edits:
            e = keep_edit_markers(e)
            if same(e) in taken:
                continue
            taken.add(same(e))
            items.append(
                {
                    **e,
                    "id": secrets.token_hex(4),
                    "status": "pending",
                    "at": time.time(),
                }
            )
        save_suggestions(side, item_id, items)
    changes.mark(side, item_id)


@app.route("/api/suggest", methods=["POST"])
def suggest() -> Response | tuple[Response, int]:
    """Start voice edits on a document, or on one passage of it (`scope`). Returns at once;
    edits appear as each section finishes (the page hears about it on /api/events)."""
    data = request.get_json(force=True)
    side, kind, item_id = (
        data.get("side", "canvas"),
        data.get("kind", "doc"),
        data.get("id", ""),
    )
    scope = (data.get("scope") or "").strip() or None
    if editor.busy(side, item_id):
        return fail("Edits for this are already on their way.")
    text, _ = read_item(side, kind, item_id)
    body = split_doc(text)[1]
    if scope and scope not in body:
        # A pointed-at passage arrives as rendered text; find the paragraph it came from.
        # Reading-view selection omits superscript footnotes. Ignore their Markdown
        # references for matching only; keep the original source in the edit request.
        def visible_words(passage: str) -> str:
            return norm(re.sub(r"\[\^[^\]\s]+\]", "", passage))

        want = visible_words(scope)
        scope = next(
            (p for p in re.split(r"\n\s*\n", body) if want and want in visible_words(p)), None
        )
        if not scope:
            return fail("Couldn't find that passage in the document.")
    title = item_title("doc", text, item_id)
    def done(count: int, error: str | None) -> None:
        hub.publish(
            {
                "type": "suggesting",
                "side": side,
                "id": item_id,
                "state": "done",
                "count": count,
                "error": error,
            }
        )
        changes.mark(side, item_id)

    n = editor.start(
        side,
        item_id,
        title,
        body,
        scope,
        bool(data.get("small")),
        lambda edits: add_edits(side, item_id, edits),
        done,
    )
    hub.publish({"type": "suggesting", "side": side, "id": item_id, "state": "started"})
    return jsonify({"started": True, "sections": n})


@app.route("/api/proposals", methods=["POST"])
def add_proposals() -> Response | tuple[Response, int]:
    """The writing chat proposes changes for the writer to accept: {side, kind, id, changes: [{find, replace, why}]}.
    `find` is exact text in the document (empty to add at the end); `replace` is what goes there
    (empty to cut it)."""
    result = record_proposals(request.get_json(force=True))
    return jsonify({"added": result["added"], "not_found": result["not_found"]})


def record_proposals(data: dict) -> dict:
    """Place writing suggestions from either conversation in the same review flow."""
    side, kind, item_id = (
        data.get("side", "canvas"),
        data.get("kind", "doc"),
        data.get("id", ""),
    )
    text, _ = read_item(side, kind, item_id)
    body = split_doc(text)[1]
    added, missing = [], []
    with suggestions_lock:
        items = load_suggestions(side, item_id)
        thinking_request = data.get("thinking_request_id")
        if thinking_request:
            previous = [s for s in items if s.get("thinking_request_id") == thinking_request]
            if previous:
                return {"added": len(previous), "ids": [s["id"] for s in previous], "not_found": []}
        for c in merge_note_changes(body, data.get("changes", [])):
            find, replace = c.get("find", ""), c.get("replace", "")
            if find and find not in body:
                missing.append(find)
                continue
            if not find and not replace.strip() and not c.get("notes"):
                continue
            extra = {k: c[k] for k in ("notes", "note_of") if c.get(k)}
            entry = {
                **extra,
                "source": "chat",
                "kind": "chat",
                "find": find,
                "options": [replace],
                "replace": replace,
                "why": c.get("why", ""),
                "id": secrets.token_hex(4),
                "status": "pending",
                "at": time.time(),
            }
            if thinking_request:
                entry.update(
                    thinking_request_id=thinking_request,
                    conversation_id=data.get("conversation_id"),
                    source_message_ids=c.get("source_message_ids", []),
                )
            items.append(entry)
            added.append(entry["id"])
        save_suggestions(side, item_id, items)
    changes.mark(side, item_id)
    return {"added": len(added), "ids": added, "not_found": missing}


def thinking_entry(side: str, kind: str, item_id: str) -> dict:
    if side != "canvas" or kind != "doc":
        raise ThinkingError("Thinking is available on Canvas documents.")
    try:
        text, _ = read_item(side, kind, item_id)
    except StoreError as exc:
        raise ThinkingError(str(exc)) from exc
    return {
        "side": side, "kind": kind, "id": item_id,
        "title": item_title(kind, text, item_id),
        "body": split_doc(text)[1],
        "source": source_url(text),
    }


def thinking_proposals(data: dict) -> dict:
    try:
        return record_proposals(data)
    except StoreError as exc:
        raise ThinkingError(str(exc)) from exc


def thinking_history(side: str, kind: str, item_id: str) -> list[dict]:
    return history_messages(store.transcript(), side, item_id, store.transcript_file)


def thinking_context(entry: dict) -> dict:
    return {"reply_preferences": talkback.chat_lines(talkback.load_settings(DATA_DIR))}


thinking = Thinking(DATA_DIR / "thinking", thinking_entry, thinking_proposals,
                    read_history=thinking_history, read_context=thinking_context,
                    suggestions_path=suggestions_file)
atexit.register(thinking.shutdown)


def rendered_thinking(value: dict) -> dict:
    value = json.loads(json.dumps(value))
    for message in value["messages"]:
        if message["role"] == "assistant":
            message["html"] = render(message["text"])
    return value


def thinking_response(value: dict) -> Response:
    return jsonify(rendered_thinking(value))


utterance_lock = threading.RLock()


def submit_thought(side: str, kind: str, item_id: str, text: str, request_id: str,
                   *, begin: bool = False, context: dict | None = None, how: str = "typed", attachments: list | None = None) -> dict:
    """Keep the existing raw dictation/voice record, but deliver it only to this piece."""
    images = thinking.images.resolve(attachments or [])
    entry = thinking_entry(side, kind, item_id)
    context = {**(context or {}), "side": "canvas",
               "view": "doc", "item": {"id": item_id, "kind": kind, "title": entry["title"]},
               "thinking_request_id": request_id, "attachments": images}
    if not request_id or len(request_id) > 100 or not all(c.isalnum() or c in "-_" for c in request_id):
        raise ThinkingError("This message couldn't be identified. Please send it again.")
    if not isinstance(text, str) or len(text) > 150000 or (not begin and not text.strip() and not images):
        raise ThinkingError("Send a nonempty message of at most 150,000 characters.")
    with utterance_lock:
        if not begin:
            previous = next((r for r in store.transcript() if r.get("cid") == request_id), None)
            if previous:
                if previous["context"].get("attachments", []) != images or previous["text"] != text.strip() or threads.where(previous.get("context") or {})[:1] != [threads.key(side, item_id)]:
                    raise ThinkingError("This request belongs to a different message.")
                context, how = previous["context"], previous["how"]
            else:
                store.record(text.strip(), context, how, request_id)
                refresh_threads(context)
        return thinking.submit(side, kind, item_id, text, request_id, begin=begin, context=context, how=how, attachments=attachments)


@app.route("/api/thinking")
def thinking_conversation() -> Response:
    """Read the thinking conversation saved with this document."""
    side, kind, item_id = request.args.get("side", "canvas"), request.args.get("kind", "doc"), request.args.get("id", "")
    thinking_entry(side, kind, item_id)
    return thinking_response(thinking.get(side, kind, item_id))


@app.route("/api/thinking", methods=["POST"])
def thinking_send() -> Response:
    """Send a thought on the connected ChatGPT or Claude account and save the exchange."""
    data = request.get_json(force=True)
    return thinking_response(submit_thought(
        data.get("side", "canvas"), data.get("kind", "doc"), data.get("id", ""),
        data.get("text", ""), data.get("request_id", ""), begin=bool(data.get("begin")),
        context=data.get("context"), attachments=data.get("attachments"),
    ))


@app.route("/api/thinking/images", methods=["POST"])
def thinking_image_upload() -> Response:
    """Save an image for a Thinking message, retaining its original and a model-sized copy."""
    request.max_content_length = MAX_IMAGE_BYTES + 1024 * 1024
    file = request.files.get("file")
    if not file or not file.filename:
        raise ThinkingError("Choose an image to attach.")
    return jsonify(thinking.images.save(file.filename, file.read(MAX_IMAGE_BYTES + 1)))


@app.route("/api/thinking/images/<identity>")
@app.route("/api/thinking/images/<identity>/preview")
def thinking_image(identity: str) -> Response:
    """View the original attachment or its smaller preview."""
    return send_file(thinking.images.path(identity, preview=request.path.endswith("/preview")).resolve(), conditional=True)


@app.route("/api/thinking/cancel", methods=["POST"])
def thinking_cancel() -> Response:
    """Stop the current reply while keeping what you said."""
    data = request.get_json(force=True)
    return thinking_response(thinking.cancel(
        data.get("side", "canvas"), data.get("kind", "doc"), data.get("id", ""), data.get("request_id", ""),
    ))


@app.route("/api/thinking/settings", methods=["GET", "PUT"])
def thinking_settings() -> Response:
    """Choose a thinking model offered by your connected ChatGPT or Claude account."""
    if request.method == "PUT":
        return jsonify(thinking.set_model(request.get_json(force=True).get("model", "")))
    return jsonify(thinking.settings())


def with_notes(body: str, start: int, old: str, new: str, taken: list[dict], data: dict) -> str:
    """The body with `new` in place of `old`, every note kept whole.

    A marker the change would lose goes back where it reads best; the writer can choose to let a
    note go instead (`drop_notes`). A suggested new note (`notes` on the suggestion, or the writer's words
    for it in `note_text`) gets its words along with its marker."""
    drop = {str(x) for x in data.get("drop_notes") or []}
    out = footnotes.apply_change(body, start, old, new, drop)
    raw = data.get("note_text")
    edited: dict = raw if isinstance(raw, dict) else {}
    for s in taken:
        for label, words in (s.get("notes") or {}).items():
            words = str(edited.get(label, words))
            if f"[^{label}]" in footnotes.without_notes(out):
                out = footnotes.set_note(out, label, words)
    return out


def undo_record(body: str, start: int, old: str, new: str, new_body: str) -> dict:
    """What undoing a change needs: just the changed words when that's all that changed (so it
    still works after later edits elsewhere), else the whole body (a note moved or got words)."""
    if new_body == body[:start] + new + body[start + len(old) :]:
        return {"start": start, "old": old, "new": new}
    return {"start": 0, "old": body, "new": new_body}


def merge_note_changes(body: str, changes: list[dict]) -> list[dict]:
    """A suggested note arrives as one change: its marker and its words together.

    The chat may post a marker change and a separate `[^x]: words` addition; those become one
    change carrying `notes: {x: words}`. Words for a note whose marker is already in the text
    (one with no words yet) become a change to that note. Markers a rewrite would drop are put back."""
    words: dict[str, str] = {}
    rest = []
    for c in changes:
        rep = c.get("replace", "")
        defs = footnotes.scan(rep).notes if not c.get("find") or c.get("find", "").strip() == "" else []
        if defs and not footnotes.without_notes(rep).strip():
            for n in defs:
                words[n.label] = n.text
            continue
        rest.append(c)
    have = footnotes.scan(body)
    out = []
    for c in rest:
        c = dict(c)
        find, rep = c.get("find", ""), c.get("replace", "")
        if find:
            rep, _ = footnotes.keep_markers(find, rep)
            c["replace"] = rep
        notes = dict(c.get("notes") or {})
        for label in footnotes.labels_in(rep):
            if label in words and label not in footnotes.labels_in(find):
                notes[label] = words.pop(label)
        if notes:
            c["notes"] = notes
        out.append(c)
    by_label = have.by_label()
    for label, text in words.items():
        note = by_label.get(label)
        if note and note.text.strip():
            old_def = body[note.start : note.end].rstrip("\n")
            out.append({"find": old_def, "replace": footnotes.definition(label, text), "why": "", "note_of": label})
        elif label in have.numbers():
            out.append({"find": "", "replace": "", "notes": {label: text}, "note_of": label, "why": ""})
        else:
            # Words for a note with no marker anywhere: kept as a loose note the writer can place.
            out.append({"find": "", "replace": footnotes.definition(label, text), "why": "", "note_of": label})
    return out


@app.route("/api/suggestion", methods=["POST"])
def decide_suggestion() -> Response | tuple[Response, int]:
    data = request.get_json(force=True)
    side, kind, item_id, sid, action = (
        data.get("side"),
        data.get("kind"),
        data.get("id", ""),
        data.get("sid"),
        data.get("action"),
    )
    items = load_suggestions(side, item_id)
    target = next((s for s in items if s["id"] == sid), None)
    if not target:
        return fail("That suggestion is gone.")
    if action == "undo":
        # Put an accepted change's words back the way they were, and the change back on the page.
        if target.get("status") == "accepted":
            text, _ = read_item(side, kind, item_id)
            front, body = split_doc(text)
            undo = target.get("undo")
            if (
                undo
                and body[undo["start"] : undo["start"] + len(undo["new"])]
                == undo["new"]
            ):
                restored = (
                    body[: undo["start"]]
                    + undo["old"]
                    + body[undo["start"] + len(undo["new"]) :]
                )
            else:
                return fail(
                    "That part has changed since, so it can't be undone here. Version history has the earlier text."
                )
            write_item(side, kind, item_id, front + restored, "you", fresh=True)
            versions.seal(side, item_id)
        target["status"] = "pending"
        target.pop("chosen", None)
        target.pop("undo", None)
        for other in items:
            # Ideas set aside when the writer picked this one come back too.
            if other.get("with") == target["id"]:
                other["status"] = "pending"
                other.pop("with", None)
        save_suggestions(side, item_id, items)
        return jsonify({"ok": True})
    if action == "undo_snapshot":
        # Undo a card action: put the words back and every suggestion as it was just before.
        saved = take_undo(side, item_id, str(data.get("token", "")))
        if not saved:
            return fail("That can't be undone any more.")
        if saved.get("old") is not None:
            text, _ = read_item(side, kind, item_id)
            front, body = split_doc(text)
            at, new = saved["start"], saved["new"]
            if body[at : at + len(new)] != new:
                found = body.find(new)
                if found < 0:
                    return fail(
                        "That part has changed since, so it can't be undone here. Version history has the earlier text."
                    )
                at = found
            write_item(side, kind, item_id, front + body[:at] + saved["old"] + body[at + len(new) :], "you", fresh=True)
            versions.seal(side, item_id)
        save_suggestions(side, item_id, saved["items"])
        return jsonify({"ok": True})
    if action == "accept_group":
        # Several suggestions for the same words; the writer switched on any of them (`applied`, each a
        # {sid, find, rep} piece, in order) and maybe changed the result. `text` replaces the whole
        # stretch they cover, and that spot is done: what the writer took is accepted, the rest set aside.
        group = [g for g in items if g["id"] in set(data.get("sids") or [])]
        text, _ = read_item(side, kind, item_id)
        front, body = split_doc(text)
        spans = [(body.find(g["find"]), len(g["find"])) for g in group if g.get("find")]
        if not spans or any(at < 0 for at, _ in spans):
            return fail("That text has changed since these were suggested.")
        start = min(at for at, _ in spans)
        end = max(at + n for at, n in spans)
        old, new = body[start:end], str(data.get("text", ""))
        new_body = with_notes(body, start, old, new, group, data)
        token = stash_undo(side, item_id, {**undo_record(body, start, old, new, new_body), "items": items})
        items = json.loads(json.dumps(items))
        write_item(side, kind, item_id, front + new_body, "you", fresh=True)
        versions.seal(side, item_id)
        applied = [a for a in data.get("applied") or [] if isinstance(a, dict)]
        used = {piece.get("sid") for piece in applied}
        in_group = {g["id"] for g in group}
        for g in items:
            if g["id"] in in_group:
                g["status"] = "accepted" if g["id"] in used else "skipped"
                g["decided"] = time.time()
            elif g.get("status") == "pending" and g.get("find"):
                # Still waiting: follow the words the writer just changed, so it still points at them.
                for piece in applied:
                    f, rep = piece.get("find", ""), piece.get("rep", "")
                    if f and f in g["find"]:
                        g["find"] = g["find"].replace(f, rep, 1)
                        for fix in g.get("small") or []:
                            if f in fix["from"]:
                                fix["from"] = fix["from"].replace(f, rep, 1)
        save_suggestions(side, item_id, items)
        return jsonify({"ok": True, "token": token})
    if action == "skip_piece":
        # Set aside one change from the card: a chat change, one small fix, or one rewrite.
        token = stash_undo(side, item_id, {"old": None, "items": items})
        items = json.loads(json.dumps(items))
        g = next(i for i in items if i["id"] == sid)
        f, rep = data.get("find", ""), data.get("rep", "")
        if g.get("source") == "chat":
            g["status"] = "skipped"
        else:
            g["small"] = [x for x in g.get("small") or [] if not (x["from"] == f and x["to"] == rep)]
            g["rewrites"] = [x for x in g.get("rewrites") or g.get("options") or [] if not (f == g["find"] and x == rep)]
            g["options"] = g["rewrites"]
            if not g["small"] and not g["rewrites"]:
                g["status"] = "skipped"
        g["decided"] = time.time()
        save_suggestions(side, item_id, items)
        return jsonify({"ok": True, "token": token})
    if action == "accept":
        text, _ = read_item(side, kind, item_id)
        front, body = split_doc(text)
        options = target.get("options") or [target.get("replace", "")]
        choice = int(data.get("option") or 0)
        if not 0 <= choice < len(options):
            return fail("That option isn't there.")
        own = data.get("text")
        if isinstance(own, str):
            # The writer changed the suggestion before accepting it: their words go in.
            options = [*options[:choice], own, *options[choice + 1 :]]
            target["edited"] = own
        if target["find"] == "" and target.get("notes") and not options[choice].strip():
            # Words for a note already marked in the text: nothing else changes.
            start, old, new = len(body), "", ""
        elif target["find"] == "":
            # An addition at the end of the document (the notes then move back below it).
            start = len(body.rstrip("\n"))
            old = body[start:]
            new = ("\n\n" if start else "") + options[choice].strip("\n") + "\n"
        else:
            start = body.find(target["find"])
            if start < 0:
                return fail("That text has changed since the suggestion was made.")
            old, new = target["find"], options[choice]
        new_body = with_notes(body, start, old, new, [target], data)
        write_item(side, kind, item_id, front + new_body, "you", fresh=True)
        versions.seal(side, item_id)
        target["undo"] = undo_record(body, start, old, new, new_body)
    target["status"] = "accepted" if action == "accept" else "skipped"
    if action == "accept":
        target["chosen"] = int(data.get("option") or 0)
    target["decided"] = time.time()
    save_suggestions(side, item_id, items)
    return jsonify({"ok": True})


# ---------------------------------------------------------------------------
# Version history
# ---------------------------------------------------------------------------


@app.route("/api/versions")
def list_versions() -> Response:
    side, item_id = request.args.get("side", "canvas"), request.args.get("id", "")
    return jsonify({"versions": versions.list(side, item_id)})


@app.route("/api/version")
def get_version() -> Response | tuple[Response, int]:
    side, item_id, vid = (
        request.args.get("side", "canvas"),
        request.args.get("id", ""),
        request.args.get("vid", ""),
    )
    try:
        text = versions.text(side, item_id, vid)
    except KeyError:
        return fail("That version isn't there.")
    return jsonify(
        {
            "html": render(text),
            "title": item_title("doc", text, item_id),
        }
    )


@app.route("/api/version/restore", methods=["POST"])
def restore_version() -> Response | tuple[Response, int]:
    data = request.get_json(force=True)
    side, kind, item_id, vid = (
        data.get("side"),
        data.get("kind"),
        data.get("id", ""),
        str(data.get("vid", "")),
    )
    try:
        text = versions.text(side, item_id, vid)
    except KeyError:
        return fail("That version isn't there.")
    versions.seal(side, item_id)
    write_item(side, kind, item_id, text, "restored", fresh=True)
    versions.seal(side, item_id)
    return jsonify({"ok": True})


# ---------------------------------------------------------------------------
# Trash
# ---------------------------------------------------------------------------


@app.route("/api/trash")
def trash_list() -> Response:
    return jsonify({"items": store.trash()})


@app.route("/api/trash", methods=["POST"])
def trash_item() -> Response:
    data = request.get_json(force=True)
    return jsonify({"name": store.delete(data.get("kind", "doc"), data["id"])})


@app.route("/api/trash/restore", methods=["POST"])
def trash_restore() -> Response:
    data = request.get_json(force=True)
    return jsonify(store.restore(data["name"]))


@app.route("/api/trash/purge", methods=["POST"])
def trash_purge() -> Response:
    data = request.get_json(force=True)
    store.purge(data["name"])
    return jsonify({"ok": True})


@app.route("/api/trash/empty", methods=["POST"])
def trash_empty() -> Response:
    store.empty_trash()
    return jsonify({"ok": True})


# ---------------------------------------------------------------------------
# Talking: what the writer says goes to Thinking with where they are
# ---------------------------------------------------------------------------


def describe(context: dict) -> str:
    """One header line (or a few) telling the agent where the writer is and what they point at.

    With two documents side by side, the second pane's screen follows, indented under its own line.
    """
    text = describe_pane(context)
    beside = context.get("beside")
    if isinstance(beside, dict):
        text += "\nAlso open side by side, in the right-hand pane:\n" + "\n".join(
            "  " + line for line in describe_pane(beside).split("\n")
        )
    return text


def describe_pane(context: dict) -> str:
    """Where the writer is in one pane, and what they're pointing at there."""
    where = "Canvas"
    view = context.get("view", "list")
    item = context.get("item") or {}
    lines = []
    if view in ("doc", "page") and item:
        ext = ".html" if item.get("kind") == "page" else ".md"
        file = (DATA_DIR / "canvas" / f"{item.get('id')}{ext}").resolve()
        label = "page" if item.get("kind") == "page" else "document"
        lines.append(
            f'Screen: {where} > {label} "{item.get("title")}" (side=canvas kind={item.get("kind")} id={item.get("id")}, file: {file})'
        )
    elif view == "trash":
        lines.append(f"Screen: {where} > Trash")
    else:
        lines.append(
            f"Screen: {where} list"
            + (f' (searching "{context["search"]}")' if context.get("search") else "")
        )
    ptr = context.get("pointing")
    if ptr:
        if ptr.get("what") == "text":
            lines.append(f'Pointing at: "{ptr.get("text")}"')
            if ptr.get("in_passage") and ptr.get("in_passage") != ptr.get("text"):
                lines.append(f'  in the passage: "{ptr.get("in_passage")}"')
        else:
            cap = f' captioned "{ptr.get("caption")}"' if ptr.get("caption") else ""
            lines.append(
                f"Pointing at: the {ptr.get('what')} {ptr.get('src', '')}{cap}"
            )
    return "\n".join(lines)


@app.route("/api/say", methods=["POST"])
def say() -> Response | tuple[Response, int]:
    data = request.get_json(force=True)
    text = (data.get("text") or "").strip()
    context = data.get("context") or {}
    if not text:
        return fail("Nothing was heard.")
    how = data.get("how", "spoken")
    item = context.get("item") or {}
    if context.get("view") == "doc" and item.get("id") and item.get("kind", "doc") == "doc":
        value = submit_thought("canvas", "doc", item["id"], text,
                               str(data.get("cid") or secrets.token_hex(16)), context=context, how=how)
        return jsonify({"ok": True, "thinking": rendered_thinking(value)})
    return fail("Open a document to send a Thinking message.")


def known_documents(records: list[dict]) -> tuple[set[str], dict[str, str]]:
    """Every document there is or that the writer has talked about, and their titles."""
    titles: dict[str, str] = {}
    for r in records:
        for pane in (r.get("context") or {}, (r.get("context") or {}).get("beside") or {}):
            item = pane.get("item") or {} if isinstance(pane, dict) else {}
            if item.get("id") and item.get("title"):
                titles[threads.key(pane.get("side", "canvas"), item["id"])] = item["title"]
    known = set(titles)
    for path in (DATA_DIR / "canvas").glob("*"):
        if path.suffix in (".md", ".html") and not path.name.endswith(".data.json"):
            known.add(f"canvas/{path.stem}")
    return known, titles


def groups_for(context: dict, records: list[dict]) -> list[list[str]]:
    known, _ = known_documents(records)
    return [threads.group_of(DATA_DIR, k, known | {k}) for k in threads.where(context)]


def refresh_threads(context: dict) -> list[Path]:
    """Rewrite the history file of each document group this message was about."""
    records = store.transcript()
    _, titles = known_documents(records)
    return [threads.write(DATA_DIR, records, group, titles) for group in groups_for(context, records)]


@app.route("/api/related", methods=["POST"])
def relate() -> Response | tuple[Response, int]:
    """Link documents so they share one history: {"items": ["canvas/<id>", "canvas/<id>", ...]}."""
    items = [str(i) for i in (request.get_json(force=True) or {}).get("items", []) if str(i).startswith("canvas/")]
    if len(items) < 2:
        return fail("Name at least two documents to link.")
    return jsonify({"groups": threads.link(DATA_DIR, items)})


def write_screen(context: dict) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    payload = {"at": time.time(), "summary": describe(context), "context": context}
    (DATA_DIR / "screen.json").write_text(
        json.dumps(payload, indent=1, ensure_ascii=False)
    )


@app.route("/api/screen", methods=["POST"])
def screen() -> Response:
    write_screen(request.get_json(force=True) or {})
    return jsonify({"ok": True})


# ---------------------------------------------------------------------------
# Live updates for the page: replies to read aloud, and files that changed
# ---------------------------------------------------------------------------


class Hub:
    def __init__(self) -> None:
        self.clients: list[queue.Queue] = []
        self.lock = threading.Lock()

    def publish(self, event: dict) -> None:
        with self.lock:
            for q in list(self.clients):
                q.put(event)

    def subscribe(self) -> queue.Queue:
        q: queue.Queue = queue.Queue()
        with self.lock:
            self.clients.append(q)
        return q

    def unsubscribe(self, q: queue.Queue) -> None:
        with self.lock:
            if q in self.clients:
                self.clients.remove(q)


hub = Hub()


class Changes:
    """Watches the Canvas folder for changes (mostly the agent's edits)."""

    def __init__(self) -> None:
        self.seen: dict[tuple[str, str], float] = {}

    def mark(self, side: str, item_id: str) -> None:
        hub.publish({"type": "changed", "side": side, "id": item_id})

    def snapshot(self) -> dict[tuple[str, str], float]:
        snap: dict[tuple[str, str], float] = {}
        if store.canvas.is_dir():
            for path in store.canvas.iterdir():
                if path.suffix in (".md", ".html") and not path.name.startswith("."):
                    snap[("canvas", path.stem)] = path.stat().st_mtime
        return snap

    def record_outside_change(self, side: str, item_id: str) -> None:
        """Someone other than the writer's editor changed it (usually the agent): keep that as a version."""
        try:
            kind = "doc" if store.path("doc", item_id).exists() else "page"
            text = store.read(kind, item_id)
        except (StoreError, OSError):
            return
        versions.record(side, item_id, text, "outside")

    def run(self) -> None:
        self.seen = self.snapshot()
        while True:
            time.sleep(1.5)
            try:
                now = self.snapshot()
            except OSError:
                continue
            for key in set(now) | set(self.seen):
                if now.get(key) != self.seen.get(key):
                    self.mark(*key)
                    if key in now and own_writes.get(key) != now[key]:
                        self.record_outside_change(*key)
            self.seen = now


changes = Changes()


@app.route("/api/events")
def events() -> Response:
    def stream():
        q = hub.subscribe()
        try:
            yield "retry: 3000\n\n"
            yield f"data: {json.dumps({'type': 'hello', 'version': page_version()})}\n\n"
            while True:
                try:
                    event = q.get(timeout=20)
                    yield f"data: {json.dumps(event)}\n\n"
                except queue.Empty:
                    yield ": keepalive\n\n"
        finally:
            hub.unsubscribe(q)

    return Response(
        stream_with_context(stream()),
        mimetype="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


def start_background() -> None:
    store.ensure()
    threading.Thread(target=changes.run, daemon=True, name="changes").start()


def main() -> None:
    def stop_thinking(signum: int, frame: object) -> None:
        thinking.shutdown()
        sys.exit(0)

    signal.signal(signal.SIGTERM, stop_thinking)
    start_background()
    run_simple(
        "127.0.0.1", PORT, app, threaded=True, use_reloader=False, use_debugger=False
    )


if __name__ == "__main__":
    main()
