// Talk to Write: the page. Canvas (documents and pages), each document's Writing and Thinking views,
// and the floating mic that sends what you say, with where you are and what you're pointing at.
"use strict";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const TRASH_ICON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M9 3h6l1 2h4v2H4V5h4zM6 9h12l-1 12H7z"/></svg>';
const PAGE_ICON = '<svg class="kind" width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><path d="M4 4h7v7H4zM13 4h7v4h-7zM13 10h7v10h-7zM4 13h7v7H4z"/></svg>';
// Side by side: the second pane is this same page in a frame (address ?beside=1). It runs on its
// own, but tells the outer page where it is, and the outer page passes that on to the chat.
const BESIDE = new URLSearchParams(location.search).has("beside");
if (BESIDE) document.body.classList.add("beside");
const isDesktop = () => BESIDE || matchMedia("(min-width: 761px)").matches;
const toOuter = (msg) => parent.postMessage({ ttw: true, ...msg }, location.origin);

async function api(path, opts = {}) {
  const init = { ...opts };
  if (opts.json !== undefined) {
    init.method = init.method || "POST";
    init.headers = { "Content-Type": "application/json" };
    init.body = JSON.stringify(opts.json);
  }
  const res = await fetch(path, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong. Try again.");
  return data;
}

function when(seconds) {
  const t = new Date(seconds * 1000), now = new Date();
  const days = Math.floor((new Date(now.toDateString()) - new Date(t.toDateString())) / 864e5);
  if (days === 0) return t.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (days === 1) return "Yesterday";
  return t.toLocaleDateString([], { month: "short", day: "numeric", ...(t.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}) });
}

function toast(text, undo) {
  $("toastText").textContent = text;
  $("undoBtn").hidden = !undo;
  $("undoBtn").onclick = async () => { $("toast").hidden = true; await undo(); };
  $("toast").hidden = false;
  clearTimeout(toast.t);
  // Long enough to read: a sentence about why talking stopped is longer than "Accepted".
  toast.t = setTimeout(() => ($("toast").hidden = true), undo ? 6000 : Math.max(3500, text.length * 60));
}

// A second tap on the same button confirms something that can't be undone.
function armed(btn) {
  if (btn.classList.contains("armed")) return true;
  document.querySelectorAll(".armed").forEach((b) => { b.classList.remove("armed"); b.textContent = b.dataset.label; });
  btn.dataset.label = btn.textContent;
  btn.classList.add("armed");
  btn.textContent = "Delete for good";
  setTimeout(() => { if (btn.isConnected && btn.classList.contains("armed")) { btn.classList.remove("armed"); btn.textContent = btn.dataset.label; } }, 4000);
  return false;
}

// ---------------------------------------------------------------------------
// Where we are. The hash holds the right-hand side: #canvas, #canvas/doc/<id>,
// #canvas/page/<id>, #canvas/trash. Anything else opens the Canvas list.
// ---------------------------------------------------------------------------
const state = { side: "canvas", view: "list", kind: null, id: null, title: null, doc: null, editing: false };
let thinkingPointing = null;
const thinkingView = new ThinkingView({
  api, toast,
  getContext: () => screen(),
  spokenReply: (text) => speak(text),
  getEntry: () => state.view === "doc" ? { side: state.side, kind: state.kind, id: state.id } : null,
  beforeThinking: async () => {
    if (listening || sendQueued) { toast("Finish your recording before switching to Thinking."); return false; }
    const selected = thinkingView.active && !thinkingView.split ? thinkingPointing : pointing();
    saveSpot();
    if (state.editing) await finishEditing();
    closeHistory();
    if (!thinkingView.active) stopSpeaking();
    thinkingPointing = selected;
    thinkingView.updateSelection(selected);
    if (selected) showAbout(selected.text || selected.caption || "Selected image");
    return true;
  },
  beforeSend: async () => {
    if (listening || sendQueued) { toast("Finish your recording before sending a message."); return false; }
    if (state.editing) await finishEditing();
    return true;
  },
  changed: () => { if (state.view === "doc") refreshDoc(); },
  reviewSuggestions: async (ids) => {
    const entry = docQuery();
    holdBars();
    document.body.classList.remove("tucked");
    if (state.editing) await finishEditing();
    closeHistory(); closePop();
    await loadDoc(true);
    if (entry !== docQuery() || state.view !== "doc") return;
    const matches = (id) => ids.some(parent => id === parent || id.startsWith(parent + "-p"));
    const target = [...art.querySelectorAll(".edit[data-sid]")]
      .find(node => node.dataset.sid.split(",").some(matches));
    if (!target) { toast("These suggestions have already been reviewed or are no longer available."); return; }
    const scroller = $("docScroll");
    holdBars();
    scroller.scrollTop += target.getBoundingClientRect().top - visibleTop() - 24;
    thinkingView.scrollPositions[0] = scroller.scrollTop;
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
    saveSpot();
  },
});

function parseHash() {
  const h = decodeURIComponent(location.hash.slice(1));
  const parts = h.split("/");
  if (parts[0] !== "canvas") return { side: "canvas", view: "list" };
  if (parts[1] === "trash") return { side: "canvas", view: "trash" };
  if (parts[1] === "doc" && parts[2]) return { side: "canvas", view: "doc", kind: "doc", id: parts[2] };
  if (parts[1] === "page" && parts[2]) return { side: "canvas", view: "page", kind: "page", id: parts[2] };
  return { side: "canvas", view: "list" };
}

const hashFor = (side, view, kind, id) => {
  void side;  // Canvas is the only side
  if (view === "list") return "#canvas";
  if (view === "trash") return "#canvas/trash";
  return `#canvas/${kind}/${encodeURIComponent(id)}`;
};

function go(side, view, kind, id) {
  goHash(hashFor(side, view, kind, id));
}

function goHash(h) {
  if (location.hash !== h) history.pushState({}, "", h);
  route();
}

// Where the writer was, kept on this device: the last screen on each tab, and for each document
// the paragraph that was at the top of the screen, so the app opens right back there.
const places = (() => { try { return JSON.parse(localStorage.getItem("ttw-places")) || {}; } catch { return {}; } })();
places.spots = places.spots || {};
function keepPlaces() { try { localStorage.setItem("ttw-places", JSON.stringify(places)); } catch { /* storage full or off */ } }
function rememberScreen(r) {
  if (BESIDE) { toOuter({ type: "at", hash: location.hash }); return; }
  const h = r.view === "trash" ? hashFor(r.side, "list") : location.hash;
  places.last = h; places[r.side] = h;
  keepPlaces();
}

function setTab(tab) {
  document.body.dataset.tab = tab;
  document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
}

async function route() {
  document.querySelectorAll(".document-menu[open]").forEach((menu) => { menu.open = false; });
  const r = parseHash();
  clearTimeout(spotTimer); saveSpot();
  if (state.editing) await finishEditing();
  thinkingView.leave();
  Object.assign(state, { side: r.side, view: r.view, kind: r.kind || null, id: r.id || null, title: null, doc: null });
  rememberScreen(r);
  setTab(r.side);
  document.body.classList.remove("tucked");
  document.body.classList.toggle("doc-open", r.view === "doc");
  if (r.view !== "doc") document.body.classList.remove("full");
  $("canvasList").hidden = r.view !== "list";
  $("trashView").hidden = r.view !== "trash";
  $("pageView").hidden = r.view !== "page";
  $("docView").hidden = r.view !== "doc";
  document.querySelectorAll(".back-label").forEach((el) => {
    el.textContent = "Canvas";
    el.closest("button").setAttribute("aria-label", "Back to " + el.textContent);
  });
  clearPick();
  if (r.view === "list") loadCanvas();
  else if (r.view === "trash") loadTrash();
  else if (r.view === "page") loadPage();
  else loadDoc();
  reportScreen();
}

document.querySelectorAll(".tabs button[data-tab]").forEach((b) => (b.onclick = () => {
  const tab = b.dataset.tab;
  if (tab === state.side) { go(tab, "list"); return; }
  setTab(tab);
  if (tab !== state.side) goHash(places[tab] || hashFor(tab, "list")); else reportScreen();
}));
// The back button always goes to this tab's list. (Retracing history could land on the other
// tab, or go nowhere when the app opened straight into a document.)
document.querySelectorAll("[data-back]").forEach((b) => (b.onclick = () => go(state.side, "list")));
document.addEventListener("click", (event) => {
  document.querySelectorAll(".document-menu[open]").forEach((menu) => {
    if (!menu.contains(event.target) || event.target.closest(".document-menu button")) menu.open = false;
  });
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") document.querySelectorAll(".document-menu[open]").forEach((menu) => {
    menu.open = false; menu.querySelector("summary").focus();
  });
});
addEventListener("popstate", route);

// ---------------------------------------------------------------------------
// Lists
// ---------------------------------------------------------------------------
const COLS_ICON = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/></svg>';
function rowHtml(title, right, icon = "") {
  return `<span class="t">${icon}<span>${esc(title)}</span></span><span class="right">${right}<button class="side" title="Open side by side">${COLS_ICON}</button><button class="trash" title="Move to Trash">${TRASH_ICON}</button></span><button class="row-del">Delete</button>`;
}

// A row can be dragged onto either pane, or onto the right edge to open it side by side.
const DRAG_TYPE = "text/x-ttw-place";
function wireRow(li, open, del, hash) {
  li.draggable = true;
  li.addEventListener("dragstart", (e) => { e.dataTransfer.setData(DRAG_TYPE, hash); e.dataTransfer.setData("text/plain", li.querySelector(".t").textContent); e.dataTransfer.effectAllowed = "copy"; });
  li.onclick = (e) => {
    if (e.target.closest(".side")) { e.stopPropagation(); openBeside(hash); return; }
    if (e.target.closest(".trash, .row-del")) { e.stopPropagation(); li.classList.remove("swiped"); del(); return; }
    if (li.classList.contains("swiped")) { li.classList.remove("swiped"); return; }
    open();
  };
  let x0 = null, y0 = null;
  li.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  li.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
    x0 = null;
    if (Math.abs(dy) > Math.abs(dx)) return;
    if (dx < -40) { document.querySelectorAll(".swiped").forEach((o) => o.classList.remove("swiped")); li.classList.add("swiped"); }
    else if (dx > 40) li.classList.remove("swiped");
  });
}

async function loadCanvas() {
  const data = await api("/api/canvas");
  const ul = $("canvasItems");
  ul.innerHTML = "";
  for (const it of data.items) {
    const li = document.createElement("li");
    li.dataset.kind = it.kind; li.dataset.id = it.id;
    li.innerHTML = rowHtml(it.title, `<span class="when">${when(it.modified)}</span>`, it.kind === "page" ? PAGE_ICON : "");
    wireRow(li, () => go("canvas", it.kind, it.kind, it.id), () => trashItem("canvas", it.kind, it.id), hashFor("canvas", it.kind, it.kind, it.id));
    ul.append(li);
  }
  $("canvasEmpty").hidden = data.items.length > 0;
  const add = document.createElement("li");
  add.className = "new"; add.textContent = "+ New";
  add.onclick = async () => { const made = await api("/api/canvas/new", { json: {} }); go("canvas", "doc", "doc", made.id); setTimeout(() => startEditing(true), 150); };
  ul.append(add);
  setTrashCount("canvas", data.trash);
}

function setTrashCount(side, n) {
  document.querySelector(`.trash-row[data-trash="${side}"] .count`).textContent = n;
}
document.querySelectorAll(".trash-row").forEach((b) => (b.onclick = () => go(b.dataset.trash, "trash")));

async function trashItem(side, kind, id) {
  try {
    const res = await api("/api/trash", { json: { side, kind, id } });
    if (state.view !== "list") go(side, "list"); else loadCanvas();
    toast("Moved to Trash", async () => {
      const back = await api("/api/trash/restore", { json: { side, name: res.name } });
      loadCanvas();
      void back;
    });
  } catch (err) { toast(err.message); }
}

async function loadTrash() {
  const side = state.side;
  const data = await api("/api/trash?side=" + side);
  const ul = $("trashList");
  ul.innerHTML = data.items.map((it) =>
    `<li data-name="${esc(it.id)}"><span>${esc(it.title)}<span class="gone">Deleted ${when(it.deleted)}</span></span><span class="acts"><button class="btn" data-restore>Restore</button><button class="btn danger" data-forever>Delete forever</button></span></li>`).join("");
  $("trashEmpty").hidden = data.items.length > 0;
  $("emptyTrash").hidden = !data.items.length;
}
$("trashList").onclick = async (e) => {
  const li = e.target.closest("li");
  if (!li) return;
  try {
    if (e.target.matches("[data-restore]")) { await api("/api/trash/restore", { json: { side: state.side, name: li.dataset.name } }); toast("Restored"); loadTrash(); }
    if (e.target.matches("[data-forever]") && armed(e.target)) { await api("/api/trash/purge", { json: { side: state.side, name: li.dataset.name } }); loadTrash(); }
  } catch (err) { toast(err.message); }
};
$("emptyTrash").onclick = async (e) => {
  if (!armed(e.currentTarget)) return;
  e.currentTarget.classList.remove("armed"); e.currentTarget.textContent = "Empty Trash";
  await api("/api/trash/empty", { json: { side: state.side } });
  loadTrash();
};
document.querySelectorAll("[data-delete]").forEach((b) => (b.onclick = () => trashItem(state.side, state.kind, state.id)));

// ---------------------------------------------------------------------------
// Pages the agent made
// ---------------------------------------------------------------------------
async function loadPage() {
  try {
    const data = await api(`/api/doc?side=canvas&kind=page&id=${encodeURIComponent(state.id)}`);
    state.title = data.title;
    $("pageFrame").srcdoc = data.source;
    reportScreen();
  } catch (err) { toast(err.message); go("canvas", "list"); }
}

// ---------------------------------------------------------------------------
// Documents
// ---------------------------------------------------------------------------
const docQuery = () => `side=${state.side}&kind=${state.kind}&id=${encodeURIComponent(state.id)}`;

async function loadDoc(keepScroll) {
  pendingRefresh = false;  // this load brings everything up to date
  const scroll = $("docScroll").scrollTop;
  let data;
  try { data = await api("/api/doc?" + docQuery()); }
  catch (err) { toast(err.message); go(state.side, "list"); return; }
  showDoc(data);
  if (state.editing) {
    // While the writer is typing (after accepting or skipping a suggestion): the changed words are
    // replaced in place and the suggestions redrawn; the page stays where it is.
    ed().replaceAll(data.body);
    ed().setMarks(editorMarks());
    $("docScroll").scrollTop = scroll;
    reopenInEditor();
  } else if (keepScroll) $("docScroll").scrollTop = scroll; else returnToSpot();
  reportScreen();
  if (!keepScroll) thinkingView.restore();
}

// The document as it came from the server, drawn on the page.
function showDoc(data) {
  state.doc = data; state.title = data.title;
  $("thinkingTitle").textContent = data.title;
  $("entryTitle").textContent = data.title;
  setSuggesting(!!data.suggesting);
  $("sourceLink").hidden = !data.source_url;
  if (data.source_url) $("sourceLink").href = data.source_url;
  closeHistory();
  $("saveStatus").textContent = "";
  renderArticle();
}

// --- the writer's spot in each document -------------------------------------------------
const spotKey = () => `${state.side}/${state.id}`;
let spotTimer, returning = false;

function saveSpot() {
  if (state.view !== "doc" || !state.doc || historyOpen || returning || (thinkingView.active && !thinkingView.split)) return;
  let text = "", offset = 0;
  if (state.editing) {
    const at = topIndexInEditor();
    text = squash(ed().value.slice(at, at + 160).replace(/^\S*\s+/, ""));
  } else {
    const place = topBlock();
    if (place) { text = squash(place.block.textContent); offset = place.offset; }
  }
  places.spots[spotKey()] = { text: text.slice(0, 80), offset, top: $("docScroll").scrollTop, at: Date.now() };
  // Keep the 60 most recent documents.
  const keys = Object.keys(places.spots).sort((a, b) => places.spots[b].at - places.spots[a].at);
  keys.slice(60).forEach((k) => delete places.spots[k]);
  keepPlaces();
}

function returnToSpot() {
  const scroller = $("docScroll"), spot = places.spots[spotKey()];
  if (!spot) { scroller.scrollTop = 0; return; }
  // Find the paragraph by its words (so edits above it don't throw the place off); fall back to the distance.
  const apply = () => {
    const want = spot.text.split(" ").slice(0, 6).join(" ");
    const block = want && [...art.querySelectorAll("p, li, h1, h2, h3, h4, blockquote, figcaption, td")]
      .find((b) => squash(b.textContent).includes(want));
    if (block) scroller.scrollTop += block.getBoundingClientRect().top - scroller.getBoundingClientRect().top - spot.offset;
    else scroller.scrollTop = spot.top;
  };
  returning = true;
  apply();
  // Pictures above their place load after this and push it down: follow them until the writer scrolls themselves.
  let done = false;
  const stop = () => { done = true; returning = false; art.removeEventListener("load", follow, true); };
  const follow = () => { if (!done) apply(); };
  art.addEventListener("load", follow, true);
  scroller.addEventListener("touchstart", stop, { once: true, passive: true });
  scroller.addEventListener("wheel", stop, { once: true, passive: true });
  setTimeout(stop, 2500);
}

$("docScroll").addEventListener("scroll", () => { clearTimeout(spotTimer); spotTimer = setTimeout(saveSpot, 400); });
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") saveSpot(); });
addEventListener("pagehide", saveSpot);

// The title and text the page was last drawn from.
let drawnAs = "", readingMap = null;
function renderArticle() {
  const art = $("article");
  const d = state.doc;
  art.innerHTML = (d.kind === "page" ? "" : `<h1>${esc(d.title)}</h1>`) + d.html;
  drawnAs = d.title + "\n" + d.body;
  wrapWords(art);
  showSuggestions();
  markNoteSuggestions(art);
  readingMap = TTWEditor.createReadingMap(art, d.body, {title: d.kind === "page" ? null : art.firstElementChild});
}

// --- pointing: tap picks one word, drag picks more; figures as a whole -------
let words = [], anchor = -1, focus = -1, pickedFig = null, dragging = false, moved = false, downAt = -1;
const SKIP_WRAP = "a, del, ins, code, pre, .sug-card, figure, .callout-title, sup";

function wrapWords(root) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.parentElement.closest(SKIP_WRAP) || !n.textContent.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  for (const n of nodes) {
    const frag = document.createDocumentFragment();
    for (const part of n.textContent.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) { frag.append(part); continue; }
      const w = document.createElement("span");
      w.className = "w"; w.textContent = part;
      frag.append(w);
    }
    n.replaceWith(frag);
  }
  words = [...root.querySelectorAll(".w")];
  anchor = focus = -1;
}

function blockOf(el) { return el.closest("p, li, h1, h2, h3, h4, blockquote, figcaption, td, th") || el; }

function pickedText() {
  if (pickedFig) return null;
  if (anchor < 0) return null;
  const [a, b] = [Math.min(anchor, focus), Math.max(anchor, focus)];
  return words.slice(a, b + 1).map((w) => w.textContent).join(" ");
}

function saidWhen(text) {
  const said = (state.doc && state.doc.said) || [];
  const norm = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const t = norm(text);
  if (!t) return "";
  const hit = said.find((s) => norm(s.text).includes(t));
  return hit ? "said " + when(Date.parse(hit.at) / 1000) : "";
}

function paint() {
  const [a, b] = [Math.min(anchor, focus), Math.max(anchor, focus)];
  words.forEach((w, i) => {
    const on = anchor >= 0 && i >= a && i <= b;
    w.classList.toggle("picked", on);
    w.classList.toggle("first", on && i === a);
    w.classList.toggle("last", on && i === b);
  });
  if (anchor >= 0) {
    const text = pickedText();
    showAbout("“" + text + "”", saidWhen(blockOf(words[a]).textContent.includes(text) ? text : text));
  }
  scopeChanged();
}

function showAbout(label, said) {
  if (BESIDE) { toOuter({ type: "picked" }); reportScreen(); }
  else if (besideOpen()) $("besideFrame").contentWindow.postMessage({ ttw: true, type: "clear-pick" }, location.origin);
  $("aboutText").textContent = label;
  if (said) { const w = document.createElement("span"); w.className = "when"; w.textContent = said; $("aboutText").append(w); }
  $("about").hidden = false;
  refreshBubble();
}

function clearPick() {
  thinkingPointing = null;
  anchor = focus = -1;
  words.forEach((w) => w.classList.remove("picked", "first", "last"));
  if (pickedFig) { pickedFig.classList.remove("picked"); pickedFig = null; }
  $("about").hidden = true;
  refreshBubble();
  scopeChanged();
  thinkingPointing = null;
  thinkingView.updateSelection(null);
  if (BESIDE) reportScreen(); // the outer page sends what the writer points at here along with what the writer says
}
$("clearAbout").onclick = clearPick;
$("clearThinkingSelection").onclick = clearPick;
for (const event of ["pointerup", "keyup"]) $("mdsrc").addEventListener(event, () => {
  if (!thinkingView.split || !state.editing) return;
  const selection = ed().cursorText();
  if (selection.picked) {
    thinkingPointing = { what: "text", text: selection.picked, in_passage: selection.line };
    thinkingView.updateSelection(thinkingPointing);
  }
});

const art = $("article");
const wordAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.classList.contains("w") ? words.indexOf(el) : -1; };
art.addEventListener("touchstart", (e) => { if (!state.editing && e.target.classList && e.target.classList.contains("picked")) e.preventDefault(); }, { passive: false });
art.addEventListener("pointerdown", (e) => {
  if (state.editing) return;
  const i = words.indexOf(e.target);
  if (i >= 0 && (e.pointerType === "mouse" || e.target.classList.contains("picked"))) {
    dragging = true; moved = false;
    if (e.pointerType === "mouse" || anchor < 0) downAt = i;
    else {
      const a = Math.min(anchor, focus), b = Math.max(anchor, focus);
      if (i - a < b - i) { anchor = b; focus = a; } else { anchor = a; focus = b; }
    }
    e.preventDefault();
  }
});
art.addEventListener("pointermove", (e) => {
  if (!dragging) return;
  const i = wordAt(e.clientX, e.clientY);
  if (i < 0) return;
  if (downAt >= 0) { if (i === downAt) return; clearPick(); anchor = downAt; downAt = -1; }
  if (!moved) art.setPointerCapture(e.pointerId);
  if (i !== focus) { focus = i; moved = true; paint(); }
});
art.addEventListener("pointerup", () => { downAt = -1; if (dragging && moved) art.dataset.justDragged = "1"; dragging = false; });
// A second tap in the same spot soon after the first: start typing there. On a phone it's caught
// as the finger lifts (a tap on a highlighted word never becomes a click: that's how dragging works).
let lastTap = { at: 0, x: 0, y: 0 }, lastTouchEnd = 0;
function doubleTap(x, y, target) {
  const now = Date.now(), near = Math.hypot(x - lastTap.x, y - lastTap.y) < 30;
  if (!(now - lastTap.at < 400 && near)) { lastTap = { at: now, x, y }; return false; }
  lastTap = { at: 0, x: 0, y: 0 };
  if (historyOpen) return true;
  const block = target.closest && target.closest("p, li, h1, h2, h3, h4, blockquote, figcaption, td");
  if (block && block.tagName === "H1" && block === art.firstElementChild) startEditing(true);
  else startEditing(false, { x, y, block });
  return true;
}
art.addEventListener("touchend", (e) => {
  lastTouchEnd = Date.now();
  if (state.editing || dragging && moved || e.touches.length || e.target.closest("a, button, video, iframe, .edit")) return;
  const t = e.changedTouches[0];
  if (doubleTap(t.clientX, t.clientY, e.target)) e.preventDefault();
});
art.addEventListener("click", (e) => {
  if (state.editing || e.target.closest("a, button, video, iframe, .edit")) return;
  if (art.dataset.justDragged) { delete art.dataset.justDragged; return; }
  if (Date.now() - lastTouchEnd > 800 && doubleTap(e.clientX, e.clientY, e.target)) return;
  const i = words.indexOf(e.target);
  const fig = e.target.closest("figure");
  if (i >= 0) {
    const single = anchor === focus && anchor === i;
    clearPick();
    if (!single) { anchor = focus = i; paint(); }
  } else if (fig) {
    const was = fig === pickedFig;
    clearPick();
    if (!was) {
      pickedFig = fig; fig.classList.add("picked");
      const cap = fig.querySelector("figcaption");
      const what = fig.querySelector("video, iframe") ? "the video" : "the image";
      showAbout(cap ? `${what}: “${cap.textContent.trim()}”` : what, "");
      scopeChanged();
    }
  }
});

function pointing() {
  if (state.editing && editorInst) {
    const { line, picked } = ed().cursorText();
    const passage = line.replace(/^(#{1,6}|>|[-*+]|\d+\.)\s+/, "").trim();
    return passage ? { what: "text", text: picked || passage, in_passage: passage } : null;
  }
  if (pickedFig) {
    const cap = pickedFig.querySelector("figcaption");
    return { what: pickedFig.querySelector("video, iframe") ? "video" : "image", src: pickedFig.dataset.src || "", caption: cap ? cap.textContent.trim() : "" };
  }
  const text = pickedText();
  if (!text) return null;
  const block = blockOf(words[Math.min(anchor, focus)]);
  const clean = block.cloneNode(true);
  clean.querySelectorAll("ins.sug, sup, .edit-acts").forEach((el) => el.remove());
  return { what: "text", text, in_passage: clean.textContent.replace(/\s+/g, " ").trim() };
}

// --- editing (the markdown underneath) ---------------------------------------
let saveTimer = null, saving = Promise.resolve();

// --- keeping their place when switching between reading and editing --------------
const squash = (t) => t.replace(/[*_`#>\[\]()!^~-]+/g, "").replace(/\s+/g, " ").trim().toLowerCase();

// Where in the markdown a stretch of rendered text starts (formatting marks ignored).
function indexInSource(src, text, textOffset = 0) {
  const words = squash(text).split(" ").filter(Boolean).slice(0, 8);
  // Map each character of the squashed source back to its position in the real source.
  let flat = "", map = [], lastSpace = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (/[*_`#>\[\]()!^~-]/.test(c)) continue;
    if (/\s/.test(c)) { if (!lastSpace && flat) { flat += " "; map.push(i); } lastSpace = true; continue; }
    flat += c.toLowerCase(); map.push(i); lastSpace = false;
  }
  for (let n = words.length; n >= 2; n--) {
    const at = flat.indexOf(words.slice(0, n).join(" "));
    if (at >= 0) {
      const ahead = textOffset ? squash(text.slice(0, textOffset) + "|").length - 1 : 0;
      return map[Math.min(at + ahead, map.length - 1)];
    }
  }
  return -1;
}

// The first block of the article showing at the top of the screen, and how far down it sits.
// With `whole`, the first block that starts on the screen: the one the writer's looking at.
function topBlock(whole = false) {
  const scroller = $("docScroll"), top = scroller.getBoundingClientRect().top;
  const blocks = art.querySelectorAll("p, li, h1, h2, h3, h4, blockquote, figcaption, td");
  for (const b of blocks) {
    const r = b.getBoundingClientRect();
    if ((whole ? r.top >= top - 1 : r.bottom > top + 4) && b.textContent.trim()) return { block: b, offset: r.top - top };
  }
  return null;
}

// The character position at the top of the screen while editing.
function topIndexInEditor() {
  const visibleTop = $("docScroll").scrollTop - $("mdsrc").offsetTop;
  return visibleTop <= 0 ? 0 : ed().posAtHeight(visibleTop);
}

// The editor: markdown underneath, but it reads like the page (see editor/editor.js).
let editorInst = null;
function ed() {
  if (!editorInst) editorInst = TTWEditor.createEditor($("mdsrc"), "", {
    onChange: () => { clearTimeout(saveTimer); saveTimer = setTimeout(save, 900); },
    onUpdate: (update) => {
      if (editViewport.place && update.docChanged) {
        editViewport.place = {...editViewport.place,
          pos: update.changes.mapPos(editViewport.place.pos, 1), doc: update.state.doc};
      }
      if (update.docChanged || update.geometryChanged) scheduleViewportCapture();
    },
    drawMark: (key) => drawSpot(key),
    onNote: (label, el) => openNoteCard(label, el),
  });
  return editorInst;
}

// There's no Edit button: a double-tap starts typing right where the writer tapped (`tap` is the
// point and the paragraph under it), and lowering the keyboard or tapping away goes back to reading.
function startEditing(focusTitle, tap) {
  if (!state.doc || state.editing || stopping) return;
  cancelReadingPosition();
  const scroller = $("docScroll"), vv = window.visualViewport;
  const bounds = scroller.getBoundingClientRect();
  const top = Math.max(bounds.top, vv?.offsetTop || 0, $("docBars").getBoundingClientRect().bottom) + 8;
  const bottom = Math.min(bounds.bottom, (vv?.offsetTop || 0) + (vv?.height || innerHeight)) - 8;
  const mapped = readingMap?.source === state.doc.body ? readingMap.capture(top, bottom) : null;
  const entry = mapped ? {pos: mapped.pos, y: mapped.range.getBoundingClientRect().top - (vv?.offsetTop || 0)} : null;
  const distance = scroller.scrollTop;
  let tapped = null;
  if (tap) {
    const range = document.caretRangeFromPoint?.(tap.x, tap.y);
    if (range) tapped = readingMap?.fromDOM(range.startContainer, range.startOffset)?.pos;
  }
  state.editing = true;
  editViewport = {place: null, frozen: false, height: vv?.height || innerHeight, opening: true};
  clearPick();
  const unfreeze = freezeArticle();
  $("titleInput").hidden = false;
  $("titleInput").value = state.doc.title;
  holdBars();
  document.body.classList.remove("tucked");
  document.body.classList.add("editing");
  clipFrozen();
  $("mdsrc").hidden = false;
  const e = ed();
  e.reset(state.doc.body);
  e.setMarks(editorMarks());
  scroller.scrollTop = distance;
  if (focusTitle) {
    unfreeze(); editViewport.opening = false;
    $("titleInput").focus({preventScroll: true}); $("titleInput").select(); return;
  }
  const keepPlace = () => {
    if (!entry) return;
    const rect = editorGlyph(entry.pos);
    if (!rect) {
      // Estimated heights can change once wrapped paragraphs are drawn. Ask the
      // editor to materialize this source position before measuring its glyph.
      e.scrollTo(entry.pos, entry.y - scroller.getBoundingClientRect().top);
      return;
    }
    const delta = rect.top - ((window.visualViewport?.offsetTop || 0) + entry.y);
    if (Math.abs(delta) > 0.5) scroller.scrollTop += delta;
  };
  // Source positions come from complete rendered passages. A missing mapping never
  // means position zero: align by distance, then hit-test the visible editor instead.
  if (entry) { e.select(entry.pos); scroller.scrollTop = $("mdsrc").offsetTop + e.topOf(entry.pos) - entry.y; }
  if (entry && !editorGlyph(entry.pos)) e.scrollTo(entry.pos, entry.y - bounds.top);
  keepPlace();
  const cursor = tapped ?? (tap ? e.posAt(tap.x, tap.y) : null) ?? entry?.pos ?? e.posAt(bounds.left + 40, top + 20);
  cancelEditPosition();
  const transition = holdScroll(() => { keepPlace(); scheduleViewportCapture(); });
  cancelEditPosition = transition;
  if (cursor != null) e.placeCursor(cursor); else e.focus();
  let frames = 0, last = null, stable = 0;
  const settle = () => {
    if (!state.editing || !transition.active()) { unfreeze(); editViewport.opening = false; scheduleViewportCapture(); return; }
    keepPlace();
    const y = entry ? editorGlyph(entry.pos)?.top : scroller.scrollTop;
    stable = y != null && y === last ? stable + 1 : 0; last = y;
    if (stable < 2 && frames++ < 20) { requestAnimationFrame(settle); return; }
    unfreeze(); editViewport.opening = false; scheduleViewportCapture();
  };
  requestAnimationFrame(settle);
}

// The page as it is on screen, held still (and covering the editor) until `unfreeze`.
function freezeArticle() {
  const r = art.getBoundingClientRect();
  art.style.cssText = `position:fixed;top:${r.top}px;left:${r.left}px;width:${r.width}px;box-sizing:border-box;margin:0;z-index:4;background:var(--paper);pointer-events:none`;
  art.dataset.frozenTop = r.top;
  return () => { art.hidden = true; art.style.cssText = ""; delete art.dataset.frozenTop; };
}
// Only the part inside the text area shows (the formatting bar may have appeared above it).
function clipFrozen() {
  const s = $("docScroll").getBoundingClientRect(), top = +art.dataset.frozenTop;
  art.style.minHeight = `${s.bottom - top}px`;
  art.style.clipPath = `inset(${Math.max(0, s.top - top)}px 0 0 0)`;
  const below = art.getBoundingClientRect().bottom - s.bottom;
  if (below > 0) art.style.clipPath = `inset(${Math.max(0, s.top - top)}px 0 ${below}px 0)`;
}

// Keep the editor in place while the phone's keyboard slides up and the browser tries to
// scroll the cursor into view on its own.
let cancelEditPosition = () => {};
function holdScroll(place) {
  const scroller = $("docScroll"), vv = window.visualViewport;
  let stopped = false, frame = 0;
  const apply = () => {
    frame = 0;
    if (!stopped && state.editing) place();
  };
  const schedule = () => { if (!stopped && !frame) frame = requestAnimationFrame(apply); };
  const release = () => {
    stopped = true;
    cancelAnimationFrame(frame);
    clearTimeout(deadline);
    if (vv) { vv.removeEventListener("resize", schedule); vv.removeEventListener("scroll", schedule); }
    window.removeEventListener("resize", schedule);
    window.removeEventListener("scroll", schedule);
    scroller.removeEventListener("scroll", schedule);
    scroller.removeEventListener("touchstart", release);
    scroller.removeEventListener("pointerdown", release);
    scroller.removeEventListener("wheel", release);
    $("mdsrc").removeEventListener("beforeinput", release);
    $("mdsrc").removeEventListener("keydown", release);
  };
  // Observe real geometry changes, rather than fighting the browser at fixed intervals.
  if (vv) { vv.addEventListener("resize", schedule); vv.addEventListener("scroll", schedule); }
  window.addEventListener("resize", schedule);
  window.addEventListener("scroll", schedule, { passive: true });
  scroller.addEventListener("scroll", schedule, { passive: true });
  scroller.addEventListener("touchstart", release, { passive: true });
  scroller.addEventListener("pointerdown", release, { passive: true });
  scroller.addEventListener("wheel", release, { passive: true });
  $("mdsrc").addEventListener("beforeinput", release);
  $("mdsrc").addEventListener("keydown", release);
  const deadline = setTimeout(release, 1500);
  schedule();
  release.active = () => !stopped;
  return release;
}

async function finishEditing() {
  if (!state.editing) return;
  cancelEditPosition();
  clearTimeout(saveTimer);
  await save(true);
  state.editing = false;
  $("titleInput").hidden = true;
  $("mdsrc").hidden = true;
  document.body.classList.remove("editing");
  art.hidden = false;
}

// `tidy` (once the writer's done typing): the notes go to the end of the file in reading order.
async function save(tidy = false) {
  if (!state.doc) return;
  const body = ed().value, title = $("titleInput").value.trim() || "Untitled";
  if (body === state.doc.body && title === state.doc.title) return true;
  $("saveStatus").textContent = "Saving...";
  saving = api("/api/doc", { method: "PUT", json: { side: state.side, kind: state.kind, id: state.id, body, title, base: state.doc.modified, tidy } })
    .then((res) => { state.doc.body = res.body ?? body; state.doc.title = title; state.doc.modified = res.modified; $("saveStatus").textContent = "Saved"; return true; })
    .catch((err) => { $("saveStatus").textContent = ""; toast(err.message); return false; });
  return saving;
}

$("titleInput").addEventListener("input", () => { clearTimeout(saveTimer); saveTimer = setTimeout(save, 900); });
// The suggestions waiting on this document, as stretches of the text for the editor to underline.
function editorMarks() {
  const body = (state.doc && state.doc.body) || "";
  const { groups, blocks } = suggestionSpots(body);
  editorSpots = Object.fromEntries(groups.map((g) => [g.key, g]));
  editorBlocks = Object.fromEntries(blocks.map((b) => ["block:" + b.id, b]));
  return groups.map((g) => ({ from: g.start, to: g.end, key: g.key }))
    .concat(blocks.map((b) => { const at = body.indexOf(b.find); return { from: at, to: at + b.find.length, key: "block:" + b.id, block: blockKind(b) }; }));
}

// Lowering the keyboard or tapping away ends typing. Not when the focus went to the formatting
// buttons, the title, a suggestion's card, or a file picker the writer opened from the bar.
let holdEditingUntil = 0, placeBeforeBlur = null;
// Capture before the editor's own blur handler hides syntax and changes line wrapping.
$("mdsrc").addEventListener("blur", () => {
  if (state.editing) {
    placeBeforeBlur = editViewport.place || captureReadingPlace();
    editViewport.frozen = true;
  }
}, true);
$("mdsrc").addEventListener("focusin", () => {
  placeBeforeBlur = null; editViewport.frozen = false; scheduleViewportCapture();
});
function maybeStopEditing() {
  const place = state.editing ? placeBeforeBlur || editViewport.place || captureReadingPlace() : null;
  placeBeforeBlur = null;
  cancelEditPosition();
  setTimeout(() => {
    if (!state.editing || Date.now() < holdEditingUntil) return;
    const a = document.activeElement;
    if (ed().hasFocus() || $("mdsrc").contains(a) || a === $("titleInput") || $("toolbar").contains(a) || !$("sugPop").hidden) return;
    stopEditing(place);
  }, 250);
}
$("mdsrc").addEventListener("focusout", maybeStopEditing);
// Tapping a suggestion in the text (its words, its tick or cross) keeps the keyboard up and typing on.
["pointerdown", "mousedown"].forEach((t) => $("mdsrc").addEventListener(t, (e) => { if (e.target.closest(".edit")) e.preventDefault(); }, true));
$("titleInput").addEventListener("blur", maybeStopEditing);

// Capture the VIEWPORT, never the selection. These positions belong to one editor
// document and map through its transactions; they do not identify paragraphs permanently.
let editViewport = {place: null, frozen: false, height: 0, opening: false};
let captureFrame = 0;
function editorGlyph(pos) {
  const e = ed(), point = e.view.domAtPos(pos);
  if (point.node.nodeType === Node.TEXT_NODE && point.node.length) {
    const offset = Math.min(point.offset, point.node.length - 1);
    const range = document.createRange();
    range.setStart(point.node, offset); range.setEnd(point.node, offset + 1);
    const rect = range.getBoundingClientRect();
    if (rect.height) return rect;
  }
  return e.view.coordsAtPos(pos);
}
function captureReadingPlace() {
  const e = ed(), vv = window.visualViewport, bounds = $("docScroll").getBoundingClientRect();
  const top = Math.max(bounds.top, vv?.offsetTop || 0, $("docBars").getBoundingClientRect().bottom) + 8;
  const bottom = Math.min(bounds.bottom, (vv?.offsetTop || 0) + (vv?.height || innerHeight)) - 8;
  // CodeMirror only draws the nearby lines. Scan those visible glyphs, ignoring
  // suggestion controls and syntax widgets, instead of walking the entire essay.
  for (const line of e.view.contentDOM.querySelectorAll('.cm-line')) {
    const bounds = line.getBoundingClientRect();
    if (bounds.bottom <= top || bounds.top >= bottom) continue;
    const walk = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const node = walk.currentNode;
      if (node.parentElement.closest('.edit,.md-fold,.md-footref')) continue;
      const range = document.createRange();
      range.selectNodeContents(node);
      const nodeBounds = range.getBoundingClientRect();
      if (nodeBounds.bottom <= top || nodeBounds.top >= bottom) continue;
      // A single paragraph can be thousands of characters. Locate the visible
      // wrapped line with logarithmic measurements, then inspect its first glyph.
      let low = 0, high = node.length;
      while (low < high) {
        const mid = (low + high) >> 1;
        range.setStart(node, mid); range.setEnd(node, mid + 1);
        if (range.getBoundingClientRect().top < top) low = mid + 1; else high = mid;
      }
      for (let offset = low; offset < node.length; offset++) {
        if (/\s/.test(node.data[offset])) continue;
        range.setStart(node, offset); range.setEnd(node, offset + 1);
        const rect = range.getBoundingClientRect();
        if (rect.height && rect.top >= top && rect.bottom <= bottom) {
          return {pos: e.view.posAtDOM(node, offset), doc: e.view.state.doc,
            y: rect.top - (vv?.offsetTop || 0), scrollTop: $("docScroll").scrollTop};
        }
      }
    }
  }
  return null;
}
function scheduleViewportCapture() {
  if (captureFrame || !state.editing || editViewport.frozen || editViewport.opening) return;
  captureFrame = requestAnimationFrame(() => {
    captureFrame = 0;
    if (!state.editing || editViewport.frozen || editViewport.opening || !ed().hasFocus()) return;
    const height = window.visualViewport?.height || innerHeight;
    if (height > editViewport.height + 8) { editViewport.frozen = true; return; }
    editViewport.height = height;
    editViewport.place = captureReadingPlace() || editViewport.place;
  });
}
$("docScroll").addEventListener('scroll', scheduleViewportCapture, {passive: true});
window.visualViewport?.addEventListener('resize', () => {
  if (!state.editing) return;
  const height = window.visualViewport.height;
  // Native Done may resize before blur. Preserve the last stable view, not the
  // browser's transient scroll to the old selection during keyboard dismissal.
  if (!editViewport.opening && height > editViewport.height + 8) editViewport.frozen = true;
  else { editViewport.height = height; scheduleViewportCapture(); }
});
for (const type of ['pointerdown', 'touchstart', 'wheel', 'beforeinput', 'keydown']) {
  $("docScroll").addEventListener(type, () => {
    if (!state.editing || stopping) return;
    editViewport.frozen = false;
    editViewport.height = window.visualViewport?.height || innerHeight;
    scheduleViewportCapture();
  }, {passive: true});
}
function readingPlaceRange(place) {
  // Reject stale maps. Never apply a source offset to a different document revision.
  if (!place || !readingMap || place.doc?.toString() !== readingMap.source) return null;
  return readingMap.toDOM(place.pos);
}

// Follow actual keyboard geometry changes. Yield as soon as the writer touches or scrolls the page.
let cancelReadingPosition = () => {}, readingTransition = false;
function holdReadingPlace(range, y) {
  cancelReadingPosition();
  readingTransition = true;
  const scroller = $("docScroll"), vv = window.visualViewport;
  let frame = 0, stopped = false;
  const align = () => {
    frame = 0;
    if (stopped || state.editing || !range.startContainer.isConnected) return;
    const r = range.getBoundingClientRect(), viewportTop = vv ? vv.offsetTop : 0;
    const bounds = scroller.getBoundingClientRect();
    const wanted = Math.max(bounds.top + 8, Math.min(viewportTop + y,
      Math.min(bounds.bottom, viewportTop + (vv ? vv.height : innerHeight)) - r.height - 8));
    const delta = r.top - wanted;
    if (Math.abs(delta) > 1) scroller.scrollTop += delta;
  };
  const schedule = () => { if (!stopped && !frame) frame = requestAnimationFrame(align); };
  const stop = () => {
    stopped = true; readingTransition = false; cancelAnimationFrame(frame); clearTimeout(deadline);
    if (vv) { vv.removeEventListener("resize", schedule); vv.removeEventListener("scroll", schedule); }
    window.removeEventListener("resize", schedule); window.removeEventListener("scroll", schedule);
    scroller.removeEventListener("scroll", schedule); art.removeEventListener("load", schedule, true);
    for (const type of ["touchstart", "pointerdown", "wheel", "keydown"]) document.removeEventListener(type, stop, true);
  };
  const deadline = setTimeout(stop, 2000);
  if (vv) { vv.addEventListener("resize", schedule); vv.addEventListener("scroll", schedule); }
  window.addEventListener("resize", schedule); window.addEventListener("scroll", schedule, { passive: true });
  scroller.addEventListener("scroll", schedule, { passive: true }); art.addEventListener("load", schedule, true);
  for (const type of ["touchstart", "pointerdown", "wheel", "keydown"]) document.addEventListener(type, stop, { capture: true, passive: true });
  cancelReadingPosition = stop;
  align();
}

let stopping = false;
async function stopEditing(place) {
  if (!state.editing || stopping) return;
  stopping = true;
  const current = place || (editViewport.frozen ? editViewport.place : captureReadingPlace()) || editViewport.place;
  editViewport.frozen = true;
  try { await backToReading(current); } finally { stopping = false; }
}
async function backToReading(place) {
  const scroller = $("docScroll");
  const scrollTop = place?.scrollTop ?? scroller.scrollTop;
  cancelEditPosition();
  holdBars();
  clearTimeout(saveTimer);
  closeNoteCard();
  if (saving) await saving;
  if (await save(false) === false) {
    editViewport.frozen = false;
    return;
  }
  let data = null;
  if (pendingRefresh || drawnAs !== state.doc.title + "\n" + state.doc.body) {
    try { data = await api("/api/doc?" + docQuery()); pendingRefresh = false; } catch { /* the page as last drawn */ }
  }
  if (!state.editing) return;
  state.editing = false;
  // Put the reading page into layout BEFORE removing the editor. If both are hidden,
  // a keyboard/focus layout pass can collapse the scroll range and clamp scrollTop to zero.
  if (data) showDoc(data);
  art.hidden = false;
  $("titleInput").hidden = true;
  $("mdsrc").hidden = true;
  document.body.classList.remove("editing");
  // Always restore a distance fallback, even when formatting or changed suggestions
  // prevent the precise text match. Losing an anchor must never mean returning to the top.
  scroller.scrollTop = scrollTop;
  const range = readingPlaceRange(place);
  if (range) holdReadingPlace(range, place.y);
  reportScreen();
}

let uploadKind = "image";
document.querySelectorAll("[data-md]").forEach((b) => {
  // Tapping a button keeps the keyboard up and the cursor where it was.
  b.addEventListener("pointerdown", (e) => e.preventDefault());
  b.addEventListener("mousedown", (e) => e.preventDefault());
  b.addEventListener("click", () => {
    const k = b.dataset.md;
    if (k === "done") { stopEditing(); return; }
    if (k === "link") {
      holdEditingUntil = Date.now() + 120000;
      const url = prompt("Link address");
      holdEditingUntil = 0;
      if (url) ed().format("link", url.trim()); else ed().focus();
      return;
    }
    if (k === "caption") { ed().insertBlock("*Caption*", 1, 8); return; }
    if (k === "image" || k === "video") {
      holdEditingUntil = Date.now() + 120000;
      uploadKind = k;
      $("fileInput").accept = k === "image" ? "image/*" : "video/*";
      $("fileInput").click();
      return;
    }
    ed().format(k);
  });
});
$("fileInput").onchange = async () => {
  const file = $("fileInput").files[0];
  $("fileInput").value = "";
  if (!file) return;
  $("saveStatus").textContent = "Uploading...";
  const form = new FormData();
  form.append("file", file);
  try {
    const res = await fetch("/api/media", { method: "POST", body: form }).then((r) => r.json());
    if (!res.url) throw new Error(res.error || "Upload failed.");
    holdEditingUntil = 0;
    const md = `![${uploadKind === "image" ? "" : "video"}](${res.url})`;
    ed().insertBlock(`${md}\n*Caption*`, md.length + 2, md.length + 9);
    $("saveStatus").textContent = "";
  } catch (err) { $("saveStatus").textContent = ""; toast(err.message); }
};

// --- version history -----------------------------------------------------------
const WHO = { you: "Your edits", outside: "The agent's edits", restored: "Restored an earlier version", earlier: "Before any changes here" };
let historyOpen = false, viewingVid = null;

async function openHistory() {
  if (state.editing) await finishEditing();
  clearPick();
  historyOpen = true; viewingVid = null;
  const data = await api(`/api/versions?side=${state.side}&id=${encodeURIComponent(state.id)}`);
  $("historyBar").hidden = false; $("docView").classList.add("history");
  $("historyBackLabel").textContent = "Back to the document";
  $("restoreBtn").hidden = true;
  art.hidden = true;
  const ul = $("historyList");
  ul.hidden = false;
  ul.innerHTML = data.versions.map((v, i) =>
    `<li data-vid="${v.vid}"><span>${new Date(v.at * 1000).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}${i === 0 ? " (current)" : ""}<br><span class="who">${esc(WHO[v.who] || v.who)} · ${v.words} words</span></span></li>`).join("")
    || `<li class="new">No earlier versions yet.</li>`;
  ul.querySelectorAll("li[data-vid]").forEach((li, i) => (li.onclick = () => viewVersion(li.dataset.vid, i === 0)));
  $("docScroll").scrollTop = 0;
}

async function viewVersion(vid, isCurrent) {
  const data = await api(`/api/version?side=${state.side}&id=${encodeURIComponent(state.id)}&vid=${vid}`);
  viewingVid = vid;
  $("historyList").hidden = true;
  art.hidden = false;
  art.classList.add("old-version");
  art.innerHTML = `<h1>${esc(data.title)}</h1>` + data.html;
  words = [];
  $("historyBackLabel").textContent = "All versions";
  $("restoreBtn").hidden = isCurrent;
  $("docScroll").scrollTop = 0;
}

function closeHistory() {
  if (!historyOpen) return;
  historyOpen = false; viewingVid = null;
  $("historyBar").hidden = true; $("docView").classList.remove("history");
  $("historyList").hidden = true;
  art.classList.remove("old-version");
  art.hidden = false;
}

$("historyBtn").onclick = () => (historyOpen ? (closeHistory(), loadDoc(true)) : openHistory());
$("historyBack").onclick = () => (viewingVid ? openHistory() : (closeHistory(), loadDoc(true)));
$("restoreBtn").onclick = async () => {
  await api("/api/version/restore", { json: { side: state.side, kind: state.kind, id: state.id, vid: viewingVid } });
  closeHistory();
  await loadDoc();
  toast("Restored. The version before it is still in the history.");
};

// --- full screen and tucking bars away on a phone -----------------------------
// On a phone the bars float over the top of the document and slide away over it, so the text
// only ever moves with their finger. The top of what the writer can see is the bottom of the bars.
const visibleTop = () => Math.max($("docScroll").getBoundingClientRect().top, $("docBars").getBoundingClientRect().bottom);
$("fullBtn").onclick = () => document.body.classList.add("full");
$("exitFull").onclick = () => document.body.classList.remove("full");
addEventListener("keydown", (e) => { if (e.key === "Escape") document.body.classList.remove("full"); });
let lastY = 0, switchingUntil = 0;
// Switching between reading and editing moves the scroll position on its own; that isn't their
// scrolling, so the bars stay as they were.
function holdBars() { switchingUntil = Date.now() + 1500; }
$("docScroll").addEventListener("scroll", (e) => {
  const y = e.target.scrollTop;
  if (Date.now() < switchingUntil) { lastY = y; return; }
  if (y > lastY + 8 && y > 60) document.body.classList.add("tucked");
  else if (y < lastY - 8 || y < 20) document.body.classList.remove("tucked");
  lastY = y;
});

// --- suggested edits ----------------------------------------------------------
function scopeChanged() { if (thinkingView.split) thinkingPointing = pointing(); thinkingView.updateSelection(thinkingView.active ? thinkingPointing : pointing()); if (suggesting) return; $("sugBtn").textContent = anchor >= 0 || pickedFig ? "Suggest edits here" : "Suggest edits"; }

let suggesting = false;
function setSuggesting(on) {
  suggesting = on;
  $("sugBtn").disabled = on;
  if (on) $("sugBtn").textContent = "Suggesting...";
  else scopeChanged();
}

$("sugBtn").onclick = async () => {
  const ptr = pointing();
  const scope = ptr ? (ptr.what === "text" ? ptr.in_passage : ptr.caption) || null : null;
  try {
    setSuggesting(true);
    await api("/api/suggest", { json: { side: state.side, kind: state.kind, id: state.id, scope } });
    clearPick();
    setSuggesting(true);
  } catch (err) { setSuggesting(false); toast(err.message); }
};

const KIND_LABEL = { chat: "From your chat", ai: "Sounds like AI", concrete: "Make it concrete", landing: "Land it", rhythm: "Rhythm", trim: "Trim",
  cut: "Cut", argument: "Argument", structure: "Structure", pacing: "Pacing", fresh: "Fresh words", voice: "Voice" };
// Markdown in an edit's text, as it reads on the page.
// Line markers (headings, lists, quotes) and footnote marks never show on the page as typed.
// The same, keeping each note's marker (as a token the word diff treats as part of its word);
// viewHtml then draws the tokens as the note's number, or + for a note the suggestion adds.
const NOTE_TOKEN = /\uE000([^\uE001]*)\uE001/g;
// Each marker is its own word to the diff (so a kept one reads as unchanged); the space that
// makes it one is taken out again when it's drawn.
const tokenLabels = [];
const tokenOf = (label) => { let i = tokenLabels.indexOf(label); if (i < 0) i = tokenLabels.push(label) - 1; return ` \uE000${i}\uE001`; };
const mdView = (md) => mdText(String(md).replace(/\[\^([^\]\s]+)\](?!:)/g, (_, l) => tokenOf(l)));
const tightNotes = (h) => h.replace(/\s+((?:<\/?(?:del|ins)[^>]*>)*<sup class="fn)/g, "$1");
function viewHtml(text) {
  const nums = noteNumbers();
  return tightNotes(esc(text).replace(NOTE_TOKEN, (_, i) => {
    const label = tokenLabels[+i], n = nums.get(label);
    return `<sup class="fn${n ? "" : " proposed"}" data-fn="${esc(label)}">${n || "+"}</sup>`;
  }));
}
const mdText = (md) => md.replace(/^[ \t]*(#{1,6}[ \t]+|>[ \t]?|[-*+][ \t]+|\d+\.[ \t]+)/gm, "").replace(/\[\^[^\]\s]+\]/g, "").replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/(\*\*|__|\*|_|`)/g, "");

// Each suggested edit sits in the text itself: the old words struck through, the new ones after,
// and a tick and a cross to accept or skip right there. Tapping the edit opens its details:
// why, the other options, and the line of the writer's it's based on.
const CHECK = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.5l5 5L20 6.5"/></svg>';
const PENCIL = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/></svg>';
const CROSS = '<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';

// Where each suggestion sits in their text (`body`): suggestions touching the same words become one
// spot with all of them as ideas. Those without words are additions; those whose words aren't
// there any more are strays.
// A chat change that only adds: it keeps the words it's attached to (`find`) and puts new words
// before or after them. {where, sep, added} (`sep` is what goes between), or null.
function additionOf(s, rep = s.replace || "") {
  if (!whole(s) || !s.find || rep.length <= s.find.length) return null;
  if (rep.startsWith(s.find)) {
    const rest = rep.slice(s.find.length), sep = rest.match(/^\s*/)[0];
    return { where: "after", sep, added: rest.slice(sep.length) };
  }
  if (rep.endsWith(s.find)) {
    const rest = rep.slice(0, rep.length - s.find.length), sep = rest.match(/\s*$/)[0];
    return { where: "before", sep, added: rest.slice(0, rest.length - sep.length) };
  }
  return null;
}
// Whole-text changes: the chat's, and the editor's read of the whole piece (cuts and moves of any
// size, one replacement each). Replacements use the same inline diff at every size.
function whole(s) { return s.source === "chat" || s.source === "editor"; }
function wholeLabel(s) { return s.source === "editor" ? "Editor · " + (KIND_LABEL[s.kind] || "Edit") : "From your chat"; }
// Only standalone paragraph additions need a separate block. Revisions belong in place.
function blockKind(s) {
  if (!whole(s) || !s.find) return null;
  const add = additionOf(s);
  if (add) return add.sep.includes("\n") ? add.where : null;
  return null;
}
// What a chat change puts in, without the words it's attached to when it only adds.
function newPart(s, rep = s.replace || "") { const add = additionOf(s, rep); return add ? add.added : rep; }
// Its full text from the new part the writer may have changed in the card.
function fullText(s, part) {
  const add = additionOf(s);
  return !add ? part : add.where === "after" ? s.find + add.sep + part : part + add.sep + s.find;
}
// Markdown paragraphs drawn the way the page shows them (headings and paragraphs).
function blockHtml(md) {
  return md.trim().split(/\n\s*\n/).filter(Boolean).map((chunk) => {
    const h = chunk.match(/^(#{1,4})\s+([\s\S]*)$/);
    if (h) return `<h${h[1].length}>${viewHtml(mdView(h[2]))}</h${h[1].length}>`;
    const lines = chunk.split("\n");
    const items = lines.map((line) => line.match(/^\s*([-*+]|\d+\.)\s+(.*)$/));
    if (items.every(Boolean)) {
      const ordered = /^\d/.test(items[0][1]), tag = ordered ? "ol" : "ul";
      const start = ordered ? ` start="${parseInt(items[0][1], 10)}"` : "";
      return `<${tag}${start}>${items.map((item) => `<li>${viewHtml(mdView(item[2]))}</li>`).join("")}</${tag}>`;
    }
    if (lines.every((line) => /^>\s?/.test(line))) return `<blockquote>${viewHtml(mdView(lines.map((line) => line.replace(/^>\s?/, "")).join("\n"))).replace(/\n/g, "<br>")}</blockquote>`;
    return `<p>${viewHtml(mdView(chunk.replace(/^(>|[-*+]|\d+\.)\s+/gm, ""))).replace(/\n/g, "<br>")}</p>`;
  }).join("");
}

function suggestionSpots(body) {
  const list = [...((state.doc && state.doc.suggestions) || [])].sort((x, y) => (y.at || 0) - (x.at || 0));
  const spots = [], strays = [], additions = [], blocks = [];
  for (const s of list) {
    if (noteOfSuggestion(s, body)) continue;  // shown in that note's card
    if (!s.find) { additions.push(s); continue; }
    if (blockKind(s)) { if (body.includes(s.find)) blocks.push(s); else strays.push(s); continue; }
    const at = body.indexOf(s.find);
    if (at < 0) strays.push(s); else spots.push({ s, at, end: at + s.find.length });
  }
  spots.sort((x, y) => x.at - y.at);
  const groups = [];
  for (const p of spots) {
    const last = groups[groups.length - 1];
    if (last && p.at < last.end) { last.items.push(p.s); last.end = Math.max(last.end, p.end); }
    else groups.push({ start: p.at, end: p.end, items: [p.s] });
  }
  for (const g of groups) {
    // Alternatives inside one suggestion belong in its card. Only independent
    // suggestions that overlap need the combine-changes interface.
    g.single = g.items.length === 1;
    if (!g.single) g.items.sort((x, y) => (y.at || 0) - (x.at || 0));
    g.union = body.slice(g.start, g.end);
    g.key = g.items.map((x) => x.id).sort().join(",");
  }
  return { groups, strays, additions, blocks };
}

// One spot drawn on its own, the same as in reading, for the editor to show in place of its words.
let editorSpots = {}, editorBlocks = {};
function drawSpot(key) {
  if (key.startsWith("block:")) { const s = editorBlocks[key]; return s ? blockEdit(s, blockKind(s)) : document.createElement("div"); }
  const g = editorSpots[key], host = document.createElement("span");
  if (!g) return host;
  host.textContent = mdText(g.union);
  const range = document.createRange();
  range.selectNodeContents(host);
  if (g.single) placeEdit(g.items[0], range); else placeGroup(g.items, g.union, range);
  return host;
}

function showSuggestions() {
  closePop();
  const body = (state.doc && state.doc.body) || "";
  let { groups, strays, additions, blocks } = suggestionSpots(body);
  // Paragraph-sized ones first: they only mark whole paragraphs, so the others still find their words.
  for (const s of blocks) if (!placeBlock(s, blockKind(s))) strays.push(s);
  for (const s of additions) placeEdit(s, null);
  for (const g of groups) {
    if (g.single) {
      const range = findText(art, mdText(g.items[0].find), g.items[0].find);
      if (range) placeEdit(g.items[0], range); else strays.push(g.items[0]);
      continue;
    }
    const range = findText(art, mdText(g.union), g.union);
    if (range) placeGroup(g.items, g.union, range); else strays.push(...g.items);
  }
  if (reopenFor && !state.editing) {
    const spot = [...art.querySelectorAll(".edit.group")].find((w) => w.dataset.sid.split(",").some((id) => reopenFor.includes(id)));
    reopenFor = null;
    if (spot) setTimeout(() => spot.querySelector(".vtext").click(), 0);
  }
  // Any whose words aren't in the text as it now reads sit under the paragraph most like them;
  // only one that shares no words with any paragraph is listed at the end. Never hidden.
  const unplaced = [];
  for (const s of strays) {
    const near = nearestBlock(art, mdText(s.find || ""));
    if (!near) { unplaced.push(s); continue; }
    let box = near.nextElementSibling;
    if (!box || !box.classList.contains("stray-near")) {
      box = document.createElement("div");
      box.className = "stray stray-near";
      box.innerHTML = `<div class="stray-head">Suggested for an earlier version of this part</div>`;
      near.after(box);
    }
    placeEdit(s, null, box);
  }
  strays = unplaced;
  if (strays.length) {
    const box = document.createElement("div");
    box.className = "stray";
    box.innerHTML = `<div class="stray-head">More suggestions (the words they were for have changed or moved)</div>`;
    const footnotes = art.querySelector(".footnote");
    footnotes ? footnotes.before(box) : art.append(box);
    for (const s of strays) placeEdit(s, null, box);
  }
}

// --- several suggestions for the same words ------------------------------------------
// Every change offered for the spot is its own switch: the chat's changes, each small fix, each
// rewrite. The writer turns on the ones the writer wants; they're combined in the order the writer chose them.
const groupOn = {}, groupText = {};

function piecesFor(items) {
  const pieces = [], seen = new Set();
  const add = (s, label, find, rep) => {
    const k = find + "\u0000" + rep;
    if (!find || find === rep || seen.has(k)) return;
    seen.add(k);
    pieces.push({ sid: s.id, label, find, rep, why: s.why || "", chat: whole(s) });
  };
  for (const s of items) {
    if (whole(s)) { add(s, wholeLabel(s), s.find, s.replace || ""); continue; }
    const label = KIND_LABEL[s.kind] || "Edit";
    smallOf(s).forEach((f) => add(s, label + " · small fix", f.from, f.to));
    rewritesOf(s).forEach((r) => add(s, label + " · rewrite", s.find, r));
  }
  return pieces;
}

// The stretch with the switched-on pieces combined word by word, in the order the writer switched them
// on: each piece's changed words go in, and where two change the same words the later one wins.
// `applied` is the pieces with words still in; `covered` the ones switched on but wholly replaced.
function composeGroup(union, pieces, on) {
  const lead = union.match(/^\s*/)[0];
  const words = union.slice(lead.length).match(/\S+\s*/g) || [];
  let hunks = [];
  for (const i of on) {
    const p = pieces[i], at = union.indexOf(p.find);
    if (at < 0) continue;
    const variant = union.slice(0, at) + p.rep + union.slice(at + p.find.length);
    const next = wordHunks(words, variant.slice(variant.match(/^\s*/)[0].length).match(/\S+\s*/g) || []).map((h) => ({ ...h, i }));
    const clash = (a, b) => (a.from === a.to && b.from === b.to ? a.from === b.from : a.from < b.to && b.from < a.to) || (a.from === a.to && b.from < a.from && a.from < b.to) || (b.from === b.to && a.from < b.from && b.from < a.to);
    hunks = hunks.filter((h) => !next.some((n) => clash(h, n))).concat(next);
  }
  hunks.sort((a, b) => a.from - b.from || a.to - b.to);
  let text = lead, k = 0;
  for (const h of hunks) { text += words.slice(k, h.from).join("") + h.text; k = h.to; }
  text += words.slice(k).join("");
  // A last word that lost its trailing space or line break to a change keeps the original ending.
  const tail = union.match(/\s*$/)[0];
  if (!text.endsWith(tail)) text = text.trimEnd() + tail;
  const kept = new Set(hunks.map((h) => h.i));
  return { text, applied: on.filter((i) => kept.has(i)), covered: on.filter((i) => !kept.has(i)) };
}
// Where `b` differs from `a`, word by word: [{from, to, text}] replacing a's words from..to.
function wordHunks(a, b) {
  const x = a.map((t) => t.trim()), y = b.map((t) => t.trim()), n = x.length, m = y.length;
  const L = Array.from({ length: n + 1 }, () => new Int16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = x[i] === y[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = [];
  let i = 0, j = 0, cur = null;
  const flush = () => { if (cur) { cur.to = i; out.push(cur); cur = null; } };
  while (i < n || j < m) {
    if (i < n && j < m && x[i] === y[j]) { flush(); i++; j++; continue; }
    if (!cur) cur = { from: i, to: i, text: "" };
    if (j >= m || (i < n && L[i + 1][j] >= L[i][j + 1])) i++;
    else cur.text += b[j++];
  }
  flush();
  return out;
}

function groupState(key, union, pieces) {
  if (!groupOn[key]) groupOn[key] = pieces.length ? [0] : [];
  return groupText[key] ?? composeGroup(union, pieces, groupOn[key]).text;
}

function placeGroup(items, union, range) {
  const key = items.map((s) => s.id).sort().join(",");
  const pieces = piecesFor(items);
  const wrap = document.createElement("span");
  wrap.className = "edit vedit group";
  wrap.dataset.sid = key;
  range.deleteContents();
  range.insertNode(wrap);
  const text = document.createElement("span");
  text.className = "vtext";
  wrap.append(text);
  showDiff(text, union, groupState(key, union, pieces));
  const more = document.createElement("span");
  more.className = "more";
  more.textContent = pieces.length > 1 ? `${pieces.length} suggestions` : "1 suggestion";
  wrap.append(more);
  const acts = document.createElement("span");
  acts.className = "edit-acts";
  acts.innerHTML = `<button class="edit-btn ok" title="Accept">${CHECK}</button><button class="edit-btn no" title="Skip all">${CROSS}</button>`;
  wrap.append(acts);
  acts.querySelector(".ok").addEventListener("click", (e) => { e.stopPropagation(); acceptGroup(items, union, key, pieces); });
  acts.querySelector(".no").addEventListener("click", (e) => { e.stopPropagation(); skipGroup(items); });
  wrap.addEventListener("click", (e) => { if (!e.target.closest(".edit-btn")) { e.stopPropagation(); openGroupCard(items, union, pieces, wrap, key); } });
}

function openGroupCard(items, union, pieces, wrap, key) {
  const pop = $("sugPop");
  const notes = items.filter((s) => !whole(s) && !smallOf(s).length && !rewritesOf(s).length && s.why);
  const shownWhy = new Set();
  pop.className = "sug-pop sheet";
  pop.innerHTML = `<div class="kind-label">${pieces.length} suggestions</div>`
    + `<div class="sec">Will read</div><textarea class="own" rows="2"></textarea>`
    + `<div class="fixes">${pieces.map((p, i) => {
      const why = p.why && !shownWhy.has(p.sid) ? (shownWhy.add(p.sid), `<span class="iw">${esc(p.why)}</span>`) : "";
      return `<div class="piece-row"><button class="fix piece${p.chat ? " chat" : ""}" data-i="${i}"><span class="box">${CHECK}</span><span class="body"><span class="lbl">${esc(p.label)}</span><span class="txt">${diffHtml(p.find, p.rep)}</span>${why}</span></button><button class="edit-btn no piece-skip" data-i="${i}" title="Skip this one">${CROSS}</button></div>`;
    }).join("")}</div>`
    + notes.map((s) => `<div class="src">Note: ${esc(s.why)}</div>`).join("")
    + `<div class="acts"><button class="btn primary" data-act="accept">Accept selected</button><button class="btn" data-act="skip">Skip all</button></div>`;
  const box = pop.querySelector(".own"), vtext = wrap.querySelector(".vtext");
  const fit = () => { box.style.height = "auto"; box.style.height = box.scrollHeight + 2 + "px"; };
  const draw = () => {
    box.value = groupState(key, union, pieces);
    showDiff(vtext, union, box.value); fit();
    // Switched on but every word of it changed again by one switched on later: dimmed.
    const { covered } = composeGroup(union, pieces, groupOn[key]);
    pop.querySelectorAll(".piece").forEach((b) => {
      const i = +b.dataset.i, on = groupOn[key].includes(i);
      b.classList.toggle("on", on);
      b.classList.toggle("blocked", covered.includes(i));
    });
    const n = groupOn[key].length - covered.length;
    pop.querySelector('[data-act="accept"]').textContent = n > 1 ? `Accept ${n} selected` : "Accept selected";
  };
  pop.querySelectorAll(".piece").forEach((b) => (b.onclick = () => {
    const i = +b.dataset.i, on = groupOn[key];
    // Any can be on together; the one switched on last wins where they change the same words.
    groupOn[key] = on.includes(i) ? on.filter((x) => x !== i) : [...on, i];
    delete groupText[key];
    draw();
  }));
  pop.querySelectorAll(".piece-skip").forEach((b) => (b.onclick = () => skipPiece(pieces[+b.dataset.i], key)));
  box.oninput = () => { groupText[key] = box.value; showDiff(vtext, union, box.value); fit(); };
  box.onfocus = () => { sitSheet(pop, wrap); setTimeout(() => sitSheet(pop, wrap), 350); };
  pop.querySelector('[data-act="accept"]').onclick = () => acceptGroup(items, union, key, pieces);
  pop.querySelector('[data-act="skip"]').onclick = () => skipGroup(items);
  document.querySelectorAll(".edit.open").forEach((x) => x.classList.remove("open"));
  wrap.classList.add("open");
  pop.hidden = false;
  draw();
  sitSheet(pop, wrap);
}

async function acceptGroup(items, union, key, pieces) {
  await saveTyping();
  const text = groupState(key, union, pieces);
  if (text === union) { toast("Nothing selected"); return; }
  const on = groupText[key] === undefined ? composeGroup(union, pieces, groupOn[key] || []).applied : groupOn[key] || [];
  const applied = on.map((i) => ({ sid: pieces[i].sid, find: pieces[i].find, rep: pieces[i].rep }));
  closePop();
  const where = { side: state.side, kind: state.kind, id: state.id };
  try {
    const res = await api("/api/suggestion", { json: { ...where, sid: items[0].id, action: "accept_group", sids: items.map((s) => s.id), applied, text } });
    delete groupText[key]; delete groupOn[key];
    await loadDoc(true);
    toast("Accepted", () => undoSnapshot(where, items[0].id, res.token));
  } catch (err) { toast(err.message); }
}

// Set aside one change from the card; the rest stay. The card stays open on what's left.
async function skipPiece(p, key) {
  await saveTyping();
  const where = { side: state.side, kind: state.kind, id: state.id };
  try {
    const res = await api("/api/suggestion", { json: { ...where, sid: p.sid, action: "skip_piece", find: p.find, rep: p.rep } });
    delete groupText[key]; delete groupOn[key];
    reopenFor = [p.sid];
    closePop();
    await loadDoc(true);
    toast("Skipped", () => undoSnapshot(where, p.sid, res.token));
  } catch (err) { toast(err.message); }
}

async function undoSnapshot(where, sid, token) {
  await saveTyping();
  try {
    await api("/api/suggestion", { json: { ...where, sid, action: "undo_snapshot", token } });
    if (state.id === where.id) await loadDoc(true);
  } catch (err) { toast(err.message); }
}
let reopenFor = null;
function reopenInEditor() {
  if (!reopenFor) return;
  const ids = reopenFor;
  reopenFor = null;
  const spot = [...$("mdsrc").querySelectorAll(".edit.group")].find((w) => w.dataset.sid.split(",").some((id) => ids.includes(id)));
  if (spot) setTimeout(() => spot.querySelector(".vtext").click(), 0);
}
// Before a suggestion changes the file, what the writer's typed is saved first.
async function saveTyping() {
  if (!state.editing) return;
  cancelEditPosition();
  clearTimeout(saveTimer);
  await save();
  await saving;
}

async function skipGroup(items) {
  await saveTyping();
  closePop();
  const where = { side: state.side, kind: state.kind, id: state.id };
  try {
    for (const s of items) await api("/api/suggestion", { json: { ...where, sid: s.id, action: "skip" } });
    await loadDoc(true);
    toast(items.length > 1 ? `Skipped ${items.length} suggestions` : "Skipped", async () => {
      try { await saveTyping(); for (const s of items) await api("/api/suggestion", { json: { ...where, sid: s.id, action: "undo" } }); if (state.id === where.id) await loadDoc(true); }
      catch (err) { toast(err.message); }
    });
  } catch (err) { toast(err.message); }
}

// Put one suggestion in the document: in the text at `range`, or as its own block in `box`.
// A paragraph-sized chat change: the paragraphs it covers crossed out ("replace"), and the new
// ones as a block of their own under them (or above, for "before").
const BLOCKS = "p, li, h1, h2, h3, h4, blockquote, figcaption, td";
function placeBlock(s, kind) {
  const range = findText(art, mdText(s.find), s.find);
  if (!range) return false;
  const covered = [...art.querySelectorAll(BLOCKS)].filter((b) => !b.closest(".edit") && range.intersectsNode(b));
  if (!covered.length) return false;
  const top = (b) => { while (b.parentElement && b.parentElement !== art) b = b.parentElement; return b; };
  const wrap = blockEdit(s, kind);
  if (kind === "replace") { markDeletedRange(range); wrap.dataset.covers = "1"; }
  if (kind === "before") top(covered[0]).before(wrap); else top(covered[covered.length - 1]).after(wrap);
  return true;
}
// Strike only the selected characters, even when a replacement adds paragraphs.
// Keep the existing paragraph and formatting nodes in place.
function markDeletedRange(range) {
  const walk = document.createTreeWalker(art, NodeFilter.SHOW_TEXT), parts = [];
  while (walk.nextNode()) {
    const node = walk.currentNode;
    if (!range.intersectsNode(node) || node.parentElement.closest(".edit, .stray")) continue;
    const start = node === range.startContainer ? range.startOffset : 0;
    const end = node === range.endContainer ? range.endOffset : node.length;
    if (end > start) parts.push({node, start, end});
  }
  for (const {node, start, end} of parts.reverse()) {
    const part = document.createRange(); part.setStart(node, start); part.setEnd(node, end);
    const deleted = document.createElement("del"); deleted.className = "sug-old";
    part.surroundContents(deleted);
  }
}
function blockEdit(s, kind) {
  const wrap = document.createElement("div");
  wrap.className = "edit chat block" + (kind === "replace" ? "" : " add");
  wrap.dataset.sid = s.id;
  const ins = document.createElement("ins");
  ins.className = "sug block";
  wrap.append(ins);
  updateSuggestionPreview(s, wrap, cardText[s.id] ?? startText(s));
  const acts = document.createElement("span");
  acts.className = "edit-acts";
  acts.innerHTML = `<button class="edit-btn ok" title="Accept">${CHECK}</button><button class="edit-btn no" title="Skip">${CROSS}</button>`;
  wrap.append(acts);
  acts.querySelector(".ok").addEventListener("click", (e) => { e.stopPropagation(); acceptText(s); });
  acts.querySelector(".no").addEventListener("click", (e) => { e.stopPropagation(); decide(s.id, "skip"); });
  wrap.addEventListener("click", (e) => { if (!e.target.closest(".edit-btn")) { e.stopPropagation(); openPop(s, wrap); } });
  return wrap;
}

function placeEdit(s, range, box) {
  const flag = !smallOf(s).length && !rewritesOf(s).length;
  const block = !s.find || !range;
  const wrap = document.createElement(block ? "div" : "span");
  wrap.className = "edit vedit" + (flag ? " flag" : "") + (whole(s) ? " chat" : "") + (block ? " append" : "");
  wrap.dataset.sid = s.id;
  if (range) { range.deleteContents(); range.insertNode(wrap); }
  else if (box) box.append(wrap);
  else { const footnotes = art.querySelector(".footnote"); footnotes ? footnotes.before(wrap) : art.append(wrap); }
  const text = document.createElement("span");
  text.className = "vtext";
  wrap.append(text);
  if (cardText[s.id] === undefined) cardText[s.id] = startText(s);
  if (flag && cardText[s.id] === s.find) text.innerHTML = `<mark class="sug">${esc(mdText(s.find))}</mark>`;
  else showDiff(text, s.find, cardText[s.id]);
  const acts = document.createElement("span");
  acts.className = "edit-acts";
  acts.innerHTML = (flag ? "" : `<button class="edit-btn ok" title="Accept">${CHECK}</button>`) + `<button class="edit-btn no" title="${flag ? "Got it" : "Skip"}">${CROSS}</button>`;
  wrap.append(acts);
  acts.querySelector(".ok")?.addEventListener("click", (e) => { e.stopPropagation(); acceptText(s); });
  acts.querySelector(".no").addEventListener("click", (e) => { e.stopPropagation(); decide(s.id, "skip"); });
  wrap.addEventListener("click", (e) => { if (!e.target.closest(".edit-btn")) { e.stopPropagation(); openPop(s, wrap); } });
}

// Every suggestion source opens the same review card, including additions and older saved edits.
function openPop(s, wrap) { openCard(s, wrap); }

// What each voice edit will put in, as the writer shapes it in the card (kept until the writer decides).
const cardText = {}, cardSelection = {};
const smallOf = (s) => s.small || [];
const rewritesOf = (s) => s.small ? s.rewrites || [] :
  Array.isArray(s.options) ? s.options : typeof s.replace === "string" ? [s.replace] : [];
function startText(s) {
  const small = smallOf(s);
  if (small.length) return small.reduce((t, f) => t.replace(f.from, f.to), s.find);
  return rewritesOf(s)[0] ?? s.find;
}
function acceptText(s) {
  const text = cardText[s.id] ?? startText(s);
  if (text === s.find) { toast("Original preview only. Select a change to accept, or Skip to dismiss it."); return; }
  return decide(s.id, "accept", 0, text);
}

// Word by word: words that stay are plain, removed ones crossed out, new ones in green.
// Each word carries its trailing space; within a run of changes, removals come before additions.
function wordDiff(a, b) {
  const x = a.match(/\S+\s*/g) || [], y = b.match(/\S+\s*/g) || [];
  const xw = x.map((t) => t.trim()), yw = y.map((t) => t.trim());
  const n = x.length, m = y.length, L = Array.from({ length: n + 1 }, () => new Int16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = xw[i] === yw[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = [];
  let dels = "", inss = "";
  const flush = () => { if (dels) out.push({ type: "del", text: dels }); if (inss) out.push({ type: "ins", text: inss }); dels = inss = ""; };
  let i = 0, j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && xw[i] === yw[j]) { flush(); out.push({ type: "same", text: x[i] }); i++; j++; }
    else if (j >= m || (i < n && L[i + 1][j] >= L[i][j + 1])) dels += x[i++];
    else inss += y[j++];
  }
  flush();
  return out;
}
function showDiff(el, from, to) {
  el.style.whiteSpace = "pre-wrap";
  el.innerHTML = diffHtml(from, to);
}
function diffHtml(from, to) {
  return wordDiff(mdView(from), mdView(to)).map((p) => {
    if (p.type === "same") return viewHtml(p.text);
    const core = p.text.trimEnd(), trail = p.text.slice(core.length);
    const tag = p.type === "del" ? "del" : "ins";
    return `<${tag} class="sug">${viewHtml(core)}</${tag}>${esc(trail)}`;
  }).join("").replace(/\s+((?:<\/?(?:del|ins)[^>]*>)*<sup class="fn)/g, "$1");
}

// The card for a voice edit, at the bottom of the screen: why, what the sentence will read
// (editable), the small fixes as switches that can be combined, and the fuller rewrites.
function updateSuggestionPreview(s, wrap, text) {
  const vtext = wrap.querySelector(".vtext");
  if (vtext) showDiff(vtext, s.find, text);
  else {
    // Standalone additions leave their anchor in the essay; preview only the new block here.
    const ins = wrap.querySelector("ins.sug.block");
    if (ins) ins.innerHTML = text === s.find ? "" : blockHtml(newPart(s, text));
  }
}

function openCard(s, wrap) {
  const pop = $("sugPop");
  const small = smallOf(s), rewrites = rewritesOf(s);
  const selection = cardSelection[s.id] ||= { on: small.map(() => true), rw: small.length ? -1 : rewrites.length ? 0 : -1 };
  const compose = () => (selection.rw >= 0 ? rewrites[selection.rw] : small.reduce((t, f, i) => (selection.on[i] ? t.replace(f.from, f.to) : t), s.find));
  pop.className = "sug-pop sheet";
  pop.innerHTML = `<div class="kind-label">${whole(s) ? wholeLabel(s) : KIND_LABEL[s.kind] || "Edit"}</div><div class="why">${esc(s.why || "")}</div>`
    + `<div class="sec preview-label">Will read</div><textarea class="own" rows="2" aria-label="Passage preview"></textarea>`
    + (small.length || rewrites.length ? `<div class="preview-help">Uncheck to read the original. Previewing does not accept or reject a suggestion.</div>` : "")
    + (small.length ? `<div class="sec">Small fixes</div><div class="fixes">${small.map((f, i) => `<button class="fix" data-i="${i}" role="checkbox" aria-checked="false"><span class="box">${CHECK}</span><span>${diffHtml(f.from, f.to)}</span></button>`).join("")}</div>` : "")
    + (rewrites.length ? `<div class="sec">${small.length ? "Or rewrite it" : "Suggested wording"}</div><div class="opts">${rewrites.map((r, i) => `<button class="fix opt" data-r="${i}" role="checkbox" aria-checked="false"><span class="box">${CHECK}</span><span>${esc(mdText(r)) || "<i>Delete this passage</i>"}</span></button>`).join("")}</div>` : "")
    + (s.quote ? `<div class="src">Like when you wrote: “${esc(s.quote)}”${s.source_title ? " — " + esc(s.source_title) : ""}</div>` : "")
    + `<div class="acts"><button class="btn primary" data-act="accept">Accept</button><button class="btn" data-act="skip">${small.length || rewrites.length ? "Skip" : "Got it"}</button></div>`;
  const box = pop.querySelector(".own");
  const draw = () => {
    cardText[s.id] = box.value;
    updateSuggestionPreview(s, wrap, box.value);
    showNoteKeep(pop, s, box.value);
    box.style.height = "auto"; box.style.height = box.scrollHeight + 2 + "px";
    pop.querySelector(".preview-label").textContent = box.value === s.find ? "Original passage" : "Will read";
    pop.querySelector('[data-act="accept"]').disabled = box.value === s.find;
    pop.querySelectorAll("[data-i], [data-r]").forEach((b) => {
      const on = b.dataset.r !== undefined ? selection.rw === +b.dataset.r : selection.rw < 0 && selection.on[+b.dataset.i];
      b.classList.toggle("on", on); b.setAttribute("aria-checked", String(on));
    });
  };
  pop.querySelectorAll("[data-i]").forEach((b) => (b.onclick = () => {
    if (selection.rw >= 0) selection.rw = -1;
    else selection.on[+b.dataset.i] = !selection.on[+b.dataset.i];
    box.value = compose(); draw();
  }));
  pop.querySelectorAll("[data-r]").forEach((b) => (b.onclick = () => {
    selection.rw = selection.rw === +b.dataset.r ? -1 : +b.dataset.r;
    if (selection.rw < 0) selection.on.fill(false);
    box.value = compose(); draw();
  }));
  box.oninput = () => { selection.rw = -1; selection.on.fill(false); draw(); };
  box.onfocus = () => { sitSheet(pop, wrap); setTimeout(() => sitSheet(pop, wrap), 350); };
  pop.querySelector('[data-act="accept"]').onclick = () => acceptText(s);
  pop.querySelector('[data-act="skip"]').onclick = () => decide(s.id, "skip");
  document.querySelectorAll(".edit.open").forEach((x) => x.classList.remove("open"));
  wrap.classList.add("open");
  pop.hidden = false;
  box.value = cardText[s.id] ?? compose();
  draw();
  sitSheet(pop, wrap);
}

// Above the phone's keyboard when it's up, and scroll the sentence into view above the card.
// While the writer types in the card on a phone, the card takes the whole space above the keyboard
// (the box the writer's typing in at its top, the rest scrolling inside the card), so nothing the writer's
// working on is under the keyboard.
function sitSheet(pop, wrap) {
  const vv = window.visualViewport;
  const visible = vv ? vv.height : innerHeight;
  const typing = vv && innerHeight - vv.height > 120 && pop.contains(document.activeElement);
  pop.classList.toggle("typing", !!typing);
  pop.style.bottom = (vv ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0) + 10 + "px";
  if (typing) {
    pop.style.top = vv.offsetTop + 10 + "px";
    pop.style.maxHeight = "none";
    pop.querySelector(".own").style.maxHeight = Math.round(visible * 0.45) + "px";
    return;
  }
  pop.style.top = "";
  const own = pop.querySelector(".own");
  if (own) own.style.maxHeight = "";
  pop.style.maxHeight = Math.round(visible * 0.62) + "px";
  const cardTop = pop.getBoundingClientRect().top, r = wrap.getBoundingClientRect();
  const scroller = $("docScroll"), barBottom = visibleTop();
  if (r.bottom > cardTop - 12 || r.top < barBottom) scroller.scrollTop += r.top - Math.max(barBottom + 12, cardTop - 12 - r.height);
}
const resitSheet = () => {
  const pop = $("sugPop"), wrap = document.querySelector(".edit.open, sup.open");
  if (!pop.hidden && pop.classList.contains("sheet") && wrap) sitSheet(pop, wrap);
};
// The keyboard opening resizes the visible area, and a phone also scrolls it to show the box.
if (window.visualViewport) { visualViewport.addEventListener("resize", resitSheet); visualViewport.addEventListener("scroll", resitSheet); }
$("sugPop").addEventListener("focusout", () => setTimeout(resitSheet, 50));

// Under the edit when there's room, else above it; always on screen.
function place(pop, target) {
  const r = target.getBoundingClientRect(), vw = innerWidth, vh = window.visualViewport ? visualViewport.height : innerHeight;
  const w = Math.min(380, vw - 24);
  pop.style.width = w + "px";
  pop.style.left = Math.max(12, Math.min(r.left, vw - w - 12)) + "px";
  const h = pop.offsetHeight;
  const below = r.bottom + 8, above = r.top - h - 8;
  pop.style.top = (below + h < vh - 12 || above < 12 ? Math.min(below, vh - h - 12) : above) + "px";
}

function closePop() {
  if ($("sugPop").classList.contains("note-card")) { closeNoteCard(); return; }
  const was = !$("sugPop").hidden;
  $("sugPop").hidden = true;
  document.querySelectorAll(".edit.open").forEach((x) => x.classList.remove("open"));
  if (was && pendingRefresh) setTimeout(refreshDoc, 0);
}
// Judged by where the tap landed when it happened: a button in the pop-up may have been redrawn since.
document.addEventListener("click", (e) => { if (!e.composedPath().some((el) => el.id === "sugPop" || el.classList?.contains("edit") || el.dataset?.fn)) closePop(); });
$("docScroll").addEventListener("scroll", () => { if (!$("sugPop").classList.contains("sheet")) closePop(); }, { passive: true });

// The top-level paragraph of the page sharing the most words with `text` (null if none shares any).
function nearestBlock(root, text) {
  const wordsOf = (t) => new Set(t.toLowerCase().match(/[\p{L}\p{N}’']+/gu) || []);
  const want = wordsOf(text);
  if (!want.size) return null;
  let best = null, bestScore = 0;
  for (const b of root.querySelectorAll(BLOCKS)) {
    if (b.closest(".edit, .stray, .footnote")) continue;
    let top = b; while (top.parentElement && top.parentElement !== root) top = top.parentElement;
    const have = wordsOf(b.textContent);
    let shared = 0; for (const w of want) if (have.has(w)) shared++;
    const score = shared / want.size + shared / Math.max(have.size, 1) / 100;  // most of its words, then the tighter fit
    if (shared >= Math.min(3, want.size) && score > bestScore) { best = top; bestScore = score; }
  }
  return best;
}

// `source` (the words as written): note markers at its very end are part of the stretch too, so
// the page's numbers for them go with it instead of being left behind after it.
function findText(root, needle, source = "") {
  // Compared with runs of spaces and line breaks counted as one space, the way the page shows them.
  needle = (needle || "").replace(/\s+/g, " ").trim();
  if (!needle) return null;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest(".edit, sup, .stray") ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  const map = []; let text = "", lastSpace = false;
  while (walk.nextNode()) {
    const node = walk.currentNode, t = node.textContent;
    for (let k = 0; k < t.length; k++) {
      const space = /\s/.test(t[k]);
      if (space && lastSpace) continue;
      text += space ? " " : t[k]; map.push([node, k]); lastSpace = space;
    }
  }
  const at = text.indexOf(needle);
  if (at < 0) return null;
  const [sn, so] = map[at], [en, eo] = map[at + needle.length - 1];
  const range = document.createRange();
  range.setStart(sn, so); range.setEnd(en, eo + 1);
  let marks = (/(\[\^[^\]\s]+\])+\s*$/.exec(source) || [""])[0].match(/\[\^/g)?.length || 0;
  if (marks && eo + 1 === en.textContent.length) {
    let next = en.nextSibling || (en.parentElement !== root ? en.parentElement.nextSibling : null);
    while (marks-- > 0 && next && next.nodeType === 1 && next.matches("sup.fn")) { range.setEndAfter(next); next = next.nextSibling; }
  }
  return range;
}

// Put the edits back as they were (after the writer started changing one and cancelled).
function showSuggestionsAgain() { renderArticle(); }

async function decide(sid, action, option = 0, text) {
  await saveTyping();
  closePop();
  try {
    const where = { side: state.side, kind: state.kind, id: state.id };
    const notes = action === "accept" ? { note_text: noteDraft[sid] || {}, drop_notes: [...(dropNotes[sid] || [])] } : {};
    await api("/api/suggestion", { json: { ...where, sid, action, option, ...notes, ...(text === undefined ? {} : { text }) } });
    delete noteDraft[sid]; delete dropNotes[sid];
    delete cardSelection[sid];
    delete cardText[sid];
    await loadDoc(true);
    toast(action === "accept" ? "Edit accepted" : "Edit skipped", async () => {
      try { await saveTyping();
        await api("/api/suggestion", { json: { ...where, sid, action: "undo" } });
        if (state.side === where.side && state.id === where.id) await loadDoc(true);
      } catch (err) { toast(err.message); }
    });
  } catch (err) { toast(err.message); }
}

// ---------------------------------------------------------------------------
// Notes (footnotes). The file keeps a label per note; the number is where its marker first
// appears. Tapping a number opens the note right there to read or change; the list at the end
// is only drawn from them. A note with no words yet has an outlined number; a note with no
// marker sits under "Notes not in the text" until the writer puts it in or moves it to Trash.
// ---------------------------------------------------------------------------
const noteDraft = {};   // their words for a note a suggestion adds, by suggestion then label
const dropNotes = {};   // notes the writer chose to delete along with the words a suggestion cuts
const noteNumbers = () => TTWEditor.notesOf((state.doc && state.doc.body) || "").numbers;
const labelsIn = (t) => [...new Set([...String(t || "").matchAll(/\[\^([^\]\s]+)\](?!:)/g)].map((m) => m[1]))];

// Each note in the body: where its words sit and what they are (later lines un-indented).
function noteDefs(body) {
  const out = new Map(), lines = body.split("\n");
  let pos = 0, fence = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i], start = pos;
    pos += line.length + 1;
    if (/^\s*(```|~~~)/.test(line)) { fence = !fence; continue; }
    const m = !fence && /^\[\^([^\]\s]+)\]:[ \t]?(.*)$/.exec(line);
    if (!m) continue;
    const words = [m[2]];
    let j = i + 1, end = pos;
    while (j < lines.length) {
      if (lines[j].trim() && /^( {1,4}|\t)/.test(lines[j])) { words.push(lines[j].replace(/^( {1,4}|\t)/, "")); end += lines[j].length + 1; j++; continue; }
      if (!lines[j].trim()) {
        let k = j; while (k < lines.length && !lines[k].trim()) k++;
        if (k < lines.length && /^( {1,4}|\t)/.test(lines[k])) { for (; j < k; j++) { words.push(""); end += lines[j].length + 1; } continue; }
      }
      break;
    }
    if (!out.has(m[1])) out.set(m[1], { start, end, words: words.join("\n").replace(/^\n+|\n+$/g, "") });
    pos = end; i = j - 1;
  }
  return out;
}

// The note a suggestion is about, when it changes only that note's words (null otherwise).
function noteOfSuggestion(s, body) {
  if (s.note_of) return s.note_of;
  if (!s.find) return null;
  const at = body.indexOf(s.find);
  if (at < 0) return null;
  for (const [label, d] of noteDefs(body)) if (at >= d.start && at + s.find.length <= d.end) return label;
  return null;
}
function suggestionsForNote(label) {
  const body = (state.doc && state.doc.body) || "";
  return ((state.doc && state.doc.suggestions) || []).filter((s) => noteOfSuggestion(s, body) === label);
}
function markNoteSuggestions(root) {
  const body = (state.doc && state.doc.body) || "";
  const waiting = new Set(((state.doc && state.doc.suggestions) || []).map((s) => noteOfSuggestion(s, body)).filter(Boolean));
  root.querySelectorAll("sup.fn[data-fn]").forEach((sup) => sup.classList.toggle("has-sug", waiting.has(sup.dataset.fn)));
}

// In a suggestion's card: a note whose marker the new words would lose stays, moved to the
// nearest sentence, unless the writer ticks the box to delete it with them.
function showNoteKeep(pop, s, text) {
  pop.querySelector(".note-keep")?.remove();
  const lost = labelsIn(s.find).filter((l) => !labelsIn(text).includes(l));
  if (!lost.length) return;
  const nums = noteNumbers(), drop = (dropNotes[s.id] ||= new Set());
  const box = document.createElement("div");
  box.className = "note-keep";
  box.innerHTML = lost.map((l) => `<div>Note ${nums.get(l) || ""} stays, moved to the nearest sentence. <label><input type="checkbox" data-l="${esc(l)}"${drop.has(l) ? " checked" : ""}> Delete it instead</label></div>`).join("");
  box.querySelectorAll("input").forEach((c) => (c.onchange = () => { if (c.checked) drop.add(c.dataset.l); else drop.delete(c.dataset.l); }));
  (pop.querySelector(".acts") || pop.lastChild).before(box);
}

let noteOpen = null;  // {label, sid?, timer, changed}
function closeNoteCard() {
  const open = noteOpen;
  if (!open) return;
  noteOpen = null;
  clearTimeout(open.timer);
  const pop = $("sugPop");
  pop.hidden = true; pop.classList.remove("note-card");
  document.querySelectorAll("sup.open").forEach((x) => x.classList.remove("open"));
  const done = open.flush ? open.flush() : Promise.resolve();
  done.then(() => { if (open.changed && !state.editing) loadDoc(true); });
}

function noteAnchor(label, sid) {
  if (sid) return document.querySelector(`.edit[data-sid="${sid}"] sup[data-fn="${CSS.escape(label)}"]`);
  return state.editing ? ed().noteMarker(label) : art.querySelector(`sup.fn[data-fn="${CSS.escape(label)}"]`);
}

async function openNoteCard(label, anchor, sid) {
  if (noteOpen && noteOpen.label === label && noteOpen.sid === sid) { closeNoteCard(); return; }
  closeNoteCard();
  closePop();
  if (state.editing && !sid) await saveTyping();
  const pop = $("sugPop");
  const s = sid && (state.doc.suggestions || []).find((x) => x.id === sid);
  const body = state.doc.body, defs = noteDefs(body), nums = noteNumbers();
  const missing = !s && !((defs.get(label) || {}).words || "").trim();
  const words = s ? (noteDraft[sid] && noteDraft[sid][label]) ?? ((s.notes || {})[label] || (defs.get(label) || {}).words || "") : (defs.get(label) || {}).words || "";
  pop.className = "sug-pop sheet note-card";
  pop.innerHTML = `<div class="note-card-head">`
    + (s ? `<span class="note-card-num" style="color:#34407A">+</span><span>New note, suggested</span>`
         : `<span class="note-card-num${missing ? " missing" : ""}">${nums.get(label) || ""}</span><span>Note</span>`)
    + `<span class="spacer"></span>${s ? "" : `<button class="btn icon" data-act="remove" title="Remove this note">${TRASH_ICON}</button>`}</div>`
    + `<textarea class="own" rows="3"></textarea>`
    + `<div class="note-sugs"></div>`
    + (s ? `<div class="acts"><button class="btn primary" data-act="accept">Accept</button><button class="btn" data-act="skip">Skip</button></div>` : "");
  const box = pop.querySelector(".own");
  box.value = words;
  const fit = () => { box.style.height = "auto"; box.style.height = Math.max(box.scrollHeight + 2, 70) + "px"; };
  const open = (noteOpen = { label, sid, timer: null, changed: false, flush: null });
  if (s) {
    // A note the suggestion adds: their changes to its words go in when the writer accepts it.
    box.oninput = () => { fit(); (noteDraft[sid] ||= {})[label] = box.value; };
    pop.querySelector('[data-act="accept"]').onclick = () => { noteOpen = null; pop.classList.remove("note-card"); decide(sid, "accept", 0); };
    pop.querySelector('[data-act="skip"]').onclick = () => { noteOpen = null; pop.classList.remove("note-card"); decide(sid, "skip"); };
  } else {
    // The writer's own note: saved as the writer types, the page redrawn once the writer closes it.
    let sent = words;
    const push = () => {
      if (box.value === sent) return Promise.resolve();
      const text = box.value;
      return api("/api/note", { json: { side: state.side, kind: state.kind, id: state.id, label, text, base: state.doc.modified } })
        .then((res) => {
          sent = text; open.changed = true;
          state.doc.body = res.body; state.doc.modified = res.modified;
          if (state.editing) { ed().replaceAll(res.body); }
        })
        .catch((err) => toast(err.message));
    };
    open.flush = () => { clearTimeout(open.timer); return push(); };
    box.oninput = () => { fit(); clearTimeout(open.timer); open.timer = setTimeout(push, 700); };
    pop.querySelector('[data-act="remove"]').onclick = () => removeNote(label);
    drawNoteSuggestions(pop, label);
  }
  const where = () => noteAnchor(label, sid) || (anchor && anchor.isConnected ? anchor : null) || pop;
  box.onfocus = () => { sitSheet(pop, where()); setTimeout(() => sitSheet(pop, where()), 350); };
  document.querySelectorAll("sup.open").forEach((x) => x.classList.remove("open"));
  if (anchor) anchor.classList.add("open");
  pop.hidden = false;
  fit();
  sitSheet(pop, where());
  if (!words.trim() || missing) box.focus({ preventScroll: true });
}

// Changes waiting on this note's words: each with its own tick and cross, as in the text.
function drawNoteSuggestions(pop, label) {
  const list = pop.querySelector(".note-sugs");
  const body = state.doc.body, defs = noteDefs(body);
  const wordsOf = (def) => def.replace(/^\[\^[^\]\s]+\]:[ \t]?/, "").replace(/\n( {1,4}|\t)/g, "\n");
  list.innerHTML = "";
  for (const s of suggestionsForNote(label)) {
    const row = document.createElement("div");
    row.className = "note-sug";
    const now = (defs.get(label) || {}).words || "";
    const from = s.find ? wordsOf(s.find) : now, to = s.find ? wordsOf(s.replace || "") : (s.notes || {})[label] || "";
    row.innerHTML = `<div>${diffHtml(from, to)}</div><div class="acts"><button class="edit-btn ok" title="Accept">${CHECK}</button><button class="edit-btn no" title="Skip">${CROSS}</button></div>`;
    row.querySelector(".ok").onclick = (e) => { e.stopPropagation(); const o = noteOpen; noteOpen = null; pop.classList.remove("note-card"); (o && o.flush ? o.flush() : Promise.resolve()).then(() => decide(s.id, "accept")); };
    row.querySelector(".no").onclick = (e) => { e.stopPropagation(); const o = noteOpen; noteOpen = null; pop.classList.remove("note-card"); (o && o.flush ? o.flush() : Promise.resolve()).then(() => decide(s.id, "skip")); };
    list.append(row);
  }
}

async function noteChange(path, extra, done) {
  const where = { side: state.side, kind: state.kind, id: state.id };
  try {
    const res = await api(path, { json: { ...where, ...extra, base: state.doc.modified, undoable: true } });
    await loadDoc(true);
    if (done) toast(done, async () => {
      try { await api("/api/note/undo", { json: { ...where, token: res.token } }); if (state.id === where.id) await loadDoc(true); }
      catch (err) { toast(err.message); }
    });
    return res;
  } catch (err) { toast(err.message); return null; }
}
async function removeNote(label) {
  noteOpen = null;
  $("sugPop").hidden = true; $("sugPop").classList.remove("note-card");
  await saveTyping();
  noteChange("/api/note/remove", { label }, "Note removed");
}

// Putting a loose note into the text: the writer taps "Put it in the text", then the word it goes after.
let placingNote = null;
function startPlacing(li) {
  stopPlacing();
  placingNote = li.dataset.fn;
  li.classList.add("placing");
  document.body.classList.add("placing-note");
  li.querySelector("[data-note-place]").textContent = "Tap the word it goes after";
}
function stopPlacing() {
  if (!placingNote) return;
  art.querySelectorAll(".note.placing").forEach((li) => { li.classList.remove("placing"); li.querySelector("[data-note-place]").textContent = "Put it in the text"; });
  document.body.classList.remove("placing-note");
  placingNote = null;
}
function placeAt(e) {
  const label = placingNote;
  const block = e.target.closest("p, li, h1, h2, h3, h4, blockquote, figcaption, td");
  if (!block || block.closest(".footnote")) return false;
  let range = document.caretRangeFromPoint ? document.caretRangeFromPoint(e.clientX, e.clientY) : null;
  if (!range && document.caretPositionFromPoint) {
    const p = document.caretPositionFromPoint(e.clientX, e.clientY);
    if (p) { range = document.createRange(); range.setStart(p.offsetNode, p.offset); }
  }
  if (!range || !block.contains(range.startContainer)) return false;
  const prefix = document.createRange(); prefix.selectNodeContents(block); prefix.setEnd(range.startContainer, range.startOffset);
  const at = indexInSource(state.doc.body, block.textContent, prefix.toString().length);
  stopPlacing();
  if (at < 0) { toast("Couldn't find that spot. Try a word in the middle of a sentence."); return true; }
  noteChange("/api/note/place", { label, at }, "Note put in the text");
  return true;
}

// Taps on notes come first, before word picking and suggestion cards see them.
function onNoteTap(e) {
  if (placingNote) {
    if (e.target.closest("[data-note-place]")) { e.stopPropagation(); stopPlacing(); return; }
    if (!state.editing && placeAt(e)) { e.preventDefault(); e.stopPropagation(); return; }
  }
  const sup = e.target.closest("sup.fn[data-fn]");
  if (sup) {
    e.preventDefault(); e.stopPropagation();
    const sug = sup.closest(".edit");
    const ids = sug ? sug.dataset.sid.split(",") : [];
    const sid = ids.find((id) => ((state.doc.suggestions || []).find((x) => x.id === id)?.notes || {})[sup.dataset.fn]) || ids[0];
    if (sug && sup.classList.contains("proposed")) openNoteCard(sup.dataset.fn, sup, sid);
    else openNoteCard(sup.dataset.fn, sup);
    return;
  }
  const li = e.target.closest(".footnote .note[data-fn]");
  if (!li) return;
  if (e.target.closest("[data-note-place]")) { e.stopPropagation(); startPlacing(li); return; }
  if (e.target.closest("[data-note-trash]")) { e.stopPropagation(); noteChange("/api/note/remove", { label: li.dataset.fn }, "Note moved to Trash"); return; }
  if (e.target.closest(".note-num")) {
    // Its number in the list: back up to where it sits in the text.
    e.stopPropagation();
    const mark = art.querySelector(`sup.fn[data-fn="${CSS.escape(li.dataset.fn)}"]:not(.footnote sup)`);
    if (mark) { const sc = $("docScroll"); sc.scrollTop += mark.getBoundingClientRect().top - sc.getBoundingClientRect().top - sc.clientHeight / 3; openNoteCard(li.dataset.fn, mark); }
  }
}
art.addEventListener("click", onNoteTap, true);
$("mdsrc").addEventListener("click", (e) => { const sup = e.target.closest(".edit sup.fn.proposed"); if (sup) onNoteTap(e); }, true);
document.addEventListener("keydown", (e) => { if (e.key === "Escape") stopPlacing(); });

// ---------------------------------------------------------------------------
// The mic: tap to talk, tap again to send; while a reply is read aloud, tap stops it.
//
// Two listeners turn speech into words. On a phone or tablet (a finger is the pointer) it is the
// browser's own speech recognition, which phones do well. On a computer it is the workspace's
// on-device dictation (static/voice/, built by voice/build.sh): the speech model runs in this page,
// so talking works where the browser has no speech service of its own, as in the Imbue Studio
// desktop app. A computer whose page can't run it falls back to the browser's own.
// ---------------------------------------------------------------------------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const mic = $("mic");
let listening = false, finalText = "", interimText = "", voiceOn = localStorage.getItem("ttw-voice") !== "off";
// A line about getting the listener ready (the speech model's first download), shown until words come.
let voiceStatus = "";
let recordingContext = null;
// The listener of the recording under way, or being sent: { start(), stop(), abort(), stopWaitMs }.
let listener = null;
$("voiceToggle").classList.toggle("off", !voiceOn);

function refreshBubble() {
  $("discardRec").hidden = !listening || !$("liveText").textContent;
  $("bubble").hidden = $("about").hidden && !$("liveText").textContent;
}
function showLive() {
  const box = $("liveText");
  // Follow the newest words, unless the writer has scrolled up to reread.
  const atEnd = box.scrollHeight - box.scrollTop - box.clientHeight < 24;
  box.innerHTML = finalText || interimText ? `<span class="final">${esc(finalText)}</span> ${esc(interimText)}`
    : voiceStatus ? `<span class="status">${esc(voiceStatus)}</span>` : "";
  refreshBubble();
  if (atEnd) box.scrollTop = box.scrollHeight;
}

const isTouchDevice = () => matchMedia("(pointer: coarse)").matches;
let voiceModule = null;
// The on-device listener's module, fetched the first time a computer's writer taps Talk.
function loadVoice() {
  voiceModule ??= import(`/voice/voice.js?v=${window.PAGE_VERSION}`).catch((err) => { voiceModule = null; throw err; });
  return voiceModule;
}
// The on-device listener needs the speech runtime from the workspace chat's build; a workspace on an older
// Studio release has none, and the browser's own listener (where there is one) is used instead.
const OLD_WORKSPACE_MESSAGE = "Talking on this computer needs a newer Studio workspace. Talk from your phone, or open Talk to Write in a Chrome tab.";
let runtimePresent = null;
function hasSpeechRuntime() {
  runtimePresent ??= fetch("/voice/assets/voice/vad/silero_vad_v5.onnx", { method: "HEAD", cache: "no-store" })
    .then((r) => r.ok, () => false);
  return runtimePresent;
}
async function pickListener() {
  if (!isTouchDevice()) {
    if (!(await hasSpeechRuntime())) return SR ? browserListener() : OLD_WORKSPACE_MESSAGE;
    try {
      const voice = await loadVoice();
      if (voice.isSupported()) return deviceListener(voice);
    } catch (err) { console.warn("On-device talking isn't available here:", err); }
  }
  return SR ? browserListener() : null;
}

async function startListening() {
  primeSpeech();
  recordingContext = screen();
  finalText = ""; interimText = ""; voiceStatus = "";
  listening = true;
  mic.classList.add("rec"); mic.title = "Send";
  keepAwake();
  const take = listener = {};
  const picked = await pickListener();
  // Tapped again (or discarded) while the listener was being picked: nothing was heard.
  if (listener !== take) return;
  if (!picked || typeof picked === "string") {
    listener = null; listening = false; stopUi();
    toast(picked || "This browser can't turn speech into text. Use the keyboard's dictation key in the chat instead.");
    return;
  }
  listener = picked;
  picked.start();
}

// Talking stopped on its own (no microphone, no speech service, a failed download): say why, and send
// what was heard, as a tap would have.
function endRecording(problem) {
  if (problem) toast(problem);
  if (!listening) return;
  const current = listener;
  listening = false; stopUi(); sendQueued = true;
  finishSend();
  current?.abort?.();
}

// The browser's own speech recognition: what phones use.
const BROWSER_SPEECH_PROBLEMS = {
  "not-allowed": () => window.top !== window
    ? "The microphone isn't allowed in this window. Allow it and try again, or open Talk to Write in its own browser tab."
    : "The microphone isn't allowed for this page. Allow it in your browser's settings.",
  "service-not-allowed": () => BROWSER_SPEECH_PROBLEMS["not-allowed"](),
  network: () => "This browser couldn't reach its speech service, so talking stopped. Check your connection and try again.",
  "audio-capture": () => "No microphone was found. Connect one and try again.",
  "language-not-supported": () => "This browser can't turn your language into text.",
};
// A recognizer that ends this soon after starting, this many times in a row with nothing heard, isn't working.
const QUICK_END_MS = 1000, QUICK_ENDS_ALLOWED = 3;
function browserListener() {
  let rec = null, startedAt = 0, quickEnds = 0;
  const self = { stopWaitMs: 1500 };
  const begin = () => {
    rec = new SR();
    // A recording the writer discarded can still report or end after the writer's started the next one: ignored.
    const me = rec;
    startedAt = Date.now();
    rec.lang = navigator.language || "en-US";
    rec.continuous = true;
    rec.interimResults = true;
    rec.onresult = (e) => {
      // Words the phone hands over after the recording was sent (or thrown away) would sit in the bubble: ignored.
      if (rec !== me || (!listening && !sendQueued)) return;
      quickEnds = 0;
      interimText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText = (finalText + " " + r[0].transcript).trim();
        else interimText += r[0].transcript;
      }
      keepLive();
      showLive();
    };
    rec.onerror = (e) => {
      // Silence and our own abort are part of listening; anything else ends the recording, visibly.
      if (rec !== me || e.error === "no-speech" || e.error === "aborted") return;
      const problem = BROWSER_SPEECH_PROBLEMS[e.error];
      rec = null;
      endRecording(problem ? problem() : `Talking stopped (${e.error}). Try again.`);
    };
    // Phones stop listening after a pause; keep going until the mic is tapped again.
    rec.onend = () => {
      if (rec !== me) return;
      if (!listening) { finishSend(); return; }
      if (Date.now() - startedAt < QUICK_END_MS && ++quickEnds >= QUICK_ENDS_ALLOWED) {
        rec = null;
        endRecording("Talking keeps stopping in this browser. Try again, or open Talk to Write in another browser.");
        return;
      }
      try { begin(); } catch { /* already restarting */ }
    };
    rec.start();
  };
  self.start = begin;
  self.stop = () => { try { rec.stop(); } catch { finishSend(); } };
  self.abort = () => { const r = rec; rec = null; try { r?.abort(); } catch { /* already stopped */ } };
  return self;
}

// The workspace's on-device dictation: what computers use.
function deviceListener(voice) {
  // dropped: the writer threw the recording away, so nothing more from it is shown.
  let session = null, dropped = false;
  const self = { stopWaitMs: 15000 };
  const mine = () => listener === self && !dropped;
  const setStatus = (status) => { if (mine()) { voiceStatus = status || ""; showLive(); } };
  self.start = async () => {
    if (!voice.isReady()) {
      try { await voice.prepare(setStatus); }
      catch (err) { if (mine()) endRecording(err.message); return; }
      if (!mine() || !listening) return;
    }
    session = voice.createSession({
      onState: (state) => {
        if (!mine()) return;
        setStatus(state === "starting" ? "Opening the microphone..." : "");
        // It stopped by itself (the microphone failed, talking started in another window): keep what was heard.
        if (state === "idle" && listening) endRecording(null);
      },
      onFinalWords: (words) => {
        if (!mine() || !words.trim()) return;
        finalText = (finalText + " " + words.trim()).trim();
        keepLive(); showLive();
      },
      onTentativeWords: (words) => {
        if (!mine()) return;
        interimText = words.trim();
        keepLive(); showLive();
      },
      onProblem: (message) => { if (!dropped) endRecording(message); },
    });
    await session.start();
  };
  // Finish the words already heard, then send.
  self.stop = async () => {
    const current = session;
    if (current) {
      if (current.state === "listening") await current.stop();
      else await current.cancel();
      current.dispose();
    }
    if (listener === self) finishSend();
  };
  // Stop listening; the writer throwing the recording away also silences anything it still has to say.
  self.abort = (byWriter) => {
    if (byWriter) dropped = true;
    const current = session;
    session = null;
    if (current) current.cancel().finally(() => current.dispose());
  };
  return self;
}

function stopUi() { mic.classList.remove("rec"); mic.title = "Talk"; releaseAwake(); }

// While the mic is on, keep the screen from dimming and locking: a phone stops a page's
// microphone once the screen goes off. (Pressing the side button still stops it.)
let awake = null;
async function keepAwake() {
  if (!listening || awake || !navigator.wakeLock || document.visibilityState !== "visible") return;
  try {
    awake = await navigator.wakeLock.request("screen");
    awake.addEventListener("release", () => { awake = null; });
    if (!listening) releaseAwake();
  } catch { awake = null; /* low battery mode, or not allowed */ }
}
function releaseAwake() { if (awake) { awake.release().catch(() => {}); awake = null; } }
// The phone drops the hold whenever the page is hidden; take it back on return if still listening.
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") keepAwake(); });

let sendQueued = false;
function stopAndSend() {
  listening = false; stopUi(); sendQueued = true;
  mic.classList.add("sending");
  const current = listener;
  // Tapped before a listener was picked: nothing was heard.
  if (!current || !current.stop) { finishSend(); return; }
  current.stop();
  setTimeout(() => { if (sendQueued && listener === current) finishSend(); }, current.stopWaitMs);
}

async function finishSend() {
  if (!sendQueued) return;
  sendQueued = false;
  listener = null;
  mic.classList.remove("sending");
  const text = (finalText + " " + interimText).trim();
  finalText = interimText = voiceStatus = "";
  showLive();
  if (text) await send(text, {}, recordingContext);
}

// Throw the recording away instead of sending it. Undo sends it after all.
function discardRecording() {
  const text = (finalText + " " + interimText).trim();
  const context = recordingContext;
  listening = false; sendQueued = false; stopUi();
  listener?.abort?.(true);
  listener = null;
  finalText = interimText = voiceStatus = "";
  dropLive();
  showLive();
  toast("Recording discarded", text ? () => send(text, {}, context) : undefined);
}
$("discardRec").onclick = discardRecording;

mic.onclick = () => {
  if (mic.classList.contains("speaking")) { stopSpeaking(); return; }
  if (listening) stopAndSend(); else startListening();
};

// The writer's words are kept on this device until the app has them (a long
// dictation was lost when the app restarted mid-send). While the writer speaks, the words so far sit
// in "ttw-live"; once sent, each message waits in "ttw-outbox" until the app answers, and is
// tried again until it does -- after a failed send, a reload, or the app coming back. Each
// carries an id, so a retry the app already has is not recorded twice.
const OUTBOX = "ttw-outbox", LIVE = "ttw-live";
const readJson = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const writeJson = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or off */ } };
function keepLive() {
  const text = (finalText + " " + interimText).trim();
  if (text) writeJson(LIVE, { text, context: recordingContext || screen(), at: Date.now() });
}
function dropLive() { try { localStorage.removeItem(LIVE); } catch { /* storage off */ } }
let flushing = false, retryTimer = null;
async function flushOutbox() {
  if (flushing) return;
  flushing = true;
  clearTimeout(retryTimer);
  try {
    for (const m of readJson(OUTBOX, [])) {
      try {
        const result = await api("/api/say", { json: { text: m.text, how: m.how, cid: m.cid, context: m.context } });
        if (result.thinking) await thinkingView.receive(result.thinking);
      } catch (err) {
        // Nothing heard is not worth keeping; anything else (the app restarting, no signal) is tried again.
        if (err.message === "Nothing was heard.") { writeJson(OUTBOX, readJson(OUTBOX, []).filter((x) => x.cid !== m.cid)); continue; }
        if (!m.warned) { toast(err.message === "A reply is already being written for this piece." ? "Your words are saved and will send when this reply finishes." : "Couldn't send yet. Your words are kept here and will go through on their own."); writeJson(OUTBOX, readJson(OUTBOX, []).map((x) => x.cid === m.cid ? { ...x, warned: true } : x)); }
        retryTimer = setTimeout(flushOutbox, 4000);
        return;
      }
      writeJson(OUTBOX, readJson(OUTBOX, []).filter((x) => x.cid !== m.cid));
    }
  } finally { flushing = false; }
}
async function send(text, extra = {}, context = null) {
  const cid = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  writeJson(OUTBOX, [...readJson(OUTBOX, []), { cid, text, how: extra.action ? "button" : "spoken", context: context || { ...screen(), ...extra } }]);
  dropLive();
  await flushOutbox();
}
// Words from before a reload: a recording the page lost mid-sentence goes out as it stood.
{
  const live = readJson(LIVE, null);
  if (live && live.text) { send(live.text, {}, live.context); toast("Sent what you were saying before the page reloaded."); }
  else flushOutbox();
}
window.addEventListener("online", flushOutbox);

// What the agent should know about the screen.
function screen() {
  const s = { tab: document.body.dataset.tab, side: "canvas", view: state.view };
  if (state.view === "doc" || state.view === "page") s.item = { kind: state.kind, id: state.id, title: state.title };
  const ptr = state.view === "doc" ? (thinkingView.active ? thinkingPointing : pointing()) : null;
  if (ptr) s.pointing = ptr;
  if (!BESIDE && besideOpen() && besideScreen) s.beside = besideScreen;
  return s;
}
let screenTimer;
function reportScreen() {
  clearTimeout(screenTimer);
  screenTimer = setTimeout(() => (BESIDE ? toOuter({ type: "screen", screen: screen() }) : api("/api/screen", { json: screen() }).catch(() => {})), 300);
}

// --- reading replies aloud ---
let speakingCount = 0;
function primeSpeech() {
  // iPhones only let a page speak after a tap; an empty utterance during the tap unlocks it.
  if (primeSpeech.done || !window.speechSynthesis) return;
  primeSpeech.done = true;
  speechSynthesis.speak(new SpeechSynthesisUtterance(""));
}
function speak(text) {
  if (!voiceOn || !window.speechSynthesis || !text.trim()) return;
  const plain = text.replace(/```[\s\S]*?```/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*_`#>|]/g, "").trim();
  if (!plain) return;
  const u = new SpeechSynthesisUtterance(plain);
  u.rate = 1.05;
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.startsWith((navigator.language || "en").slice(0, 2)));
  const nice = voices.find((v) => /premium|enhanced|natural|samantha|ava|allison|google us/i.test(v.name)) || voices[0];
  if (nice) u.voice = nice;
  u.onstart = () => { speakingCount++; if (!listening) { mic.classList.add("speaking"); mic.title = "Stop the reply"; } };
  u.onend = u.onerror = () => { speakingCount = Math.max(0, speakingCount - 1); if (!speakingCount) { mic.classList.remove("speaking"); mic.title = "Talk"; } };
  speechSynthesis.speak(u);
}
function stopSpeaking() { speechSynthesis.cancel(); speakingCount = 0; mic.classList.remove("speaking"); mic.title = "Talk"; }
$("voiceToggle").onclick = () => {
  voiceOn = !voiceOn;
  localStorage.setItem("ttw-voice", voiceOn ? "on" : "off");
  $("voiceToggle").classList.toggle("off", !voiceOn);
  $("voiceToggle").title = voiceOn ? "Replies are read aloud. Tap to mute." : "Replies are muted. Tap to hear them.";
  if (!voiceOn) stopSpeaking(); else primeSpeech();
};

// --- live updates: replies to speak, and documents the agent changed ---
function listen() {
  const es = new EventSource("/api/events");
  es.onmessage = (e) => {
    const ev = JSON.parse(e.data);
    if (ev.type === "hello" && ev.version !== window.PAGE_VERSION && !reloading) { reloading = true; reloadWhenIdle(); }
    if (ev.type === "reply" && state.view !== "doc") speak(ev.text);
    if (ev.type === "suggesting" && state.view === "doc" && ev.side === state.side && ev.id === state.id) {
      if (ev.state === "started") setSuggesting(true);
      if (ev.state === "done") {
        setSuggesting(false);
        toast(ev.error ? "Couldn't make edits just now. Try again." : ev.count ? `${ev.count} edit${ev.count === 1 ? "" : "s"} to look at.` : "No edits to suggest here.");
      }
    }
    if (ev.type === "changed") {
      if (state.view === "doc" && ev.side === state.side && ev.id === state.id) refreshDoc();
      else if (state.view === "page" && ev.side === "canvas" && ev.id === state.id) loadPage();
      else if (state.view === "list" && ev.side === state.side) loadCanvas();
      else if (state.view === "trash") loadTrash();
    }
  };
  es.onerror = () => { es.close(); setTimeout(listen, 3000); };
}

// Live updates can be missed (a phone pauses the page, a connection drops quietly), so while a
// document is open the page also checks every few seconds whether it or its edits changed.
// It never reloads under them: while the writer's typing, in history, or has an edit open, it waits.
let pendingRefresh = false;
function refreshDoc() {
  if (state.view !== "doc" || !state.doc) return;
  if (state.editing || stopping || readingTransition || historyOpen || !$("sugPop").hidden) { pendingRefresh = true; return; }
  pendingRefresh = false;
  loadDoc(true);
}
async function checkStamp() {
  if (document.visibilityState !== "visible" || state.view !== "doc" || !state.doc) return;
  try {
    const { stamp } = await api("/api/stamp?" + docQuery());
    if (state.doc && stamp !== state.doc.stamp) refreshDoc();
  } catch { /* offline for a moment */ }
}
setInterval(checkStamp, 4000);
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") checkStamp(); });

// A newer version of the app is out: reload as soon as the writer isn't typing, talking, or deciding.
function reloadWhenIdle() {
  const busy = state.editing || stopping || readingTransition || listening || mic.classList.contains("speaking") || !$("sugPop").hidden || document.activeElement === $("thinkingInput");
  if (busy) { setTimeout(reloadWhenIdle, 5000); return; }
  location.reload();
}
// Check for a newer version whenever the writer comes back to the page (phones pause pages in the background).
let reloading = false;
async function checkVersion() {
  if (reloading || document.visibilityState !== "visible") return;
  try { const v = await api("/api/page-version"); if (v.version !== window.PAGE_VERSION) { reloading = true; reloadWhenIdle(); } } catch { /* offline */ }
}
document.addEventListener("visibilitychange", checkVersion);

if (!location.hash) history.replaceState({}, "", places.last || "#canvas");
route();
listen();

// Settings: the modes and dials that steer how the writing chat talks back.
const SET_MODES = [
  ["off", "Normal", "Nothing in particular: it answers however fits."],
  ["find", "Find what I mean", "Reflects back the idea under what you said, and asks if that's it."],
  ["clarify", "Clarify", "Points at the fuzziest word or claim and asks what you mean."],
  ["expand", "Expand", "Shows the bigger version of the idea."],
  ["challenge", "Challenge", "Gives the strongest objection."],
  ["usable", "Make it usable", "Turns it toward something you could do or decide."],
];
const SET_DIALS = [["affirm", "Affirm", "Challenge"], ["explore", "Explore", "Solve"], ["grounded", "Grounded", "Wild"], ["fast", "Fast", "Deep"], ["asks", "Asks first", "Goes ahead"]];
let talkSettings = null, settingsTimer = 0;
function drawSettings() {
  const s = talkSettings, modes = $("setModes"), dials = $("setDials");
  modes.innerHTML = "";
  for (const [key, label] of SET_MODES) {
    const b = document.createElement("button");
    b.textContent = label; b.classList.toggle("on", s.mode === key);
    b.onclick = () => { s.mode = key; drawSettings(); saveSettings(); };
    modes.appendChild(b);
  }
  const note = document.createElement("div"); note.className = "set-mode-note";
  note.textContent = SET_MODES.find((m) => m[0] === s.mode)[2]; modes.appendChild(note);
  dials.innerHTML = "";
  for (const [key, left, right] of SET_DIALS) {
    const d = document.createElement("div"); d.className = "set-dial";
    d.innerHTML = `<div class="ends"><span>${left}</span><span>${right}</span></div>`;
    const r = document.createElement("input"); r.type = "range"; r.min = 0; r.max = 100; r.value = s.dials[key];
    r.oninput = () => { s.dials[key] = +r.value; saveSettings(); };
    d.appendChild(r); dials.appendChild(d);
  }
}
function saveSettings() {
  $("setStatus").textContent = "";
  clearTimeout(settingsTimer);
  settingsTimer = setTimeout(async () => {
    const r = await fetch("/api/talk-settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(talkSettings) });
    $("setStatus").textContent = r.ok ? "Saved" : "Couldn't save";
  }, 300);
}
async function openSettings() {
  talkSettings = await (await fetch("/api/talk-settings")).json();
  drawSettings(); $("setStatus").textContent = "";
  $("settingsPane").hidden = false; $("settingsBtn").classList.add("on");
}
function closeSettings() { $("settingsPane").hidden = true; $("settingsBtn").classList.remove("on"); }
$("settingsBtn").onclick = () => ($("settingsPane").hidden ? openSettings() : closeSettings());
$("settingsClose").onclick = closeSettings;
$("setReset").onclick = () => { talkSettings = { ...talkSettings, mode: "off", dials: Object.fromEntries(SET_DIALS.map((d) => [d[0], 50])) }; drawSettings(); saveSettings(); };

// ---------------------------------------------------------------------------
// Side by side (laptop only): a second document, list or page in a pane to the right.
// It stays open, on whatever it last showed, until the writer closes it.
// ---------------------------------------------------------------------------
let besideScreen = null;
const besideOpen = () => !$("besidePane").hidden;
function openBeside(hash) {
  if (BESIDE) { toOuter({ type: "open", hash }); return; }
  if (!isDesktop()) { goHash(hash); return; }
  if (besideOpen()) $("besideFrame").contentWindow.postMessage({ ttw: true, type: "go", hash }, location.origin);
  else { $("besideFrame").src = "/?beside=1" + hash; $("besidePane").hidden = false; document.body.classList.add("two"); }
  places.beside = hash; keepPlaces();
}
function closeBeside() {
  $("besidePane").hidden = true; $("besideFrame").src = "about:blank";
  document.body.classList.remove("two");
  besideScreen = null; delete places.beside; keepPlaces();
  reportScreen();
}
$("besideBtn").onclick = () => openBeside(hashFor(state.side, "list"));
$("closeBeside").onclick = () => toOuter({ type: "close" });
addEventListener("message", (e) => {
  const m = e.data;
  if (e.origin !== location.origin || !m || !m.ttw) return;
  if (BESIDE) {
    if (m.type === "go") goHash(m.hash);
    if (m.type === "clear-pick") { clearPick(); reportScreen(); }
    return;
  }
  if (e.source !== $("besideFrame").contentWindow) return;
  if (m.type === "at") { places.beside = m.hash; keepPlaces(); }
  if (m.type === "screen") { besideScreen = m.screen; reportScreen(); }
  if (m.type === "picked") { clearPick(); reportScreen(); }
  if (m.type === "open") openBeside(m.hash);
  if (m.type === "close") closeBeside();
});

// Dragging a row: drop it on a pane to show it there, or (with one pane) on the right edge.
let dragTimer;
const isPlaceDrag = (e) => e.dataTransfer && [...e.dataTransfer.types].includes(DRAG_TYPE);
document.addEventListener("dragover", (e) => {
  if (!isPlaceDrag(e)) return;
  e.preventDefault();
  e.dataTransfer.dropEffect = "copy";
  document.body.classList.add("dragging");
  $("besideDrop").classList.toggle("over", !!e.target.closest("#besideDrop"));
  clearTimeout(dragTimer);
  dragTimer = setTimeout(() => document.body.classList.remove("dragging"), 250);
});
document.addEventListener("drop", (e) => {
  if (!isPlaceDrag(e)) return;
  e.preventDefault();
  document.body.classList.remove("dragging");
  const hash = e.dataTransfer.getData(DRAG_TYPE);
  if (!hash) return;
  if (e.target.closest("#besideDrop")) openBeside(hash);
  else if (e.target.closest("#sidePane")) goHash(hash);
});
if (!BESIDE && places.beside && isDesktop()) openBeside(places.beside);
