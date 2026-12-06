// A short first-run tour: one card on the Canvas, then a few on the first document opened.
// Each card spotlights the real control it describes. Shown once per device (remembered in
// localStorage); "Take the tour again" in Settings shows it again. Never runs in a side-by-side frame.
(() => {
  if (new URLSearchParams(location.search).has("beside")) return;

  const PARTS = {
    canvas: [
      { target: "#canvasList .list", title: "Welcome to Talk to Write",
        body: "This is your Canvas, the list of everything you write. Tap a piece to open it, or + New to start one. Deleted pieces wait in Trash. Open a piece to see the rest of the tour." },
    ],
    doc: [
      { target: "#writingTab", title: "Writing",
        body: "Your document. Double-tap the text to type; a toolbar appears for headers, footnotes and images. Everything saves on its own." },
      { target: "#thinkingTab", title: "Thinking",
        body: "A conversation about this piece. Ask what it's saying, where it drags, or for a new outline. Proposed changes show up in Writing for you to accept or skip." },
      { target: "#entrySplit", title: "See both at once",
        body: "Put Writing and Thinking side by side, so you can read the draft while you talk it through." },
      { target: ".mic-wrap", title: "Talk instead of type",
        body: "Tap the mic and speak, tap again to send it to Thinking. If you selected a passage first, Thinking knows which part you mean. Replies to spoken messages are read aloud; the small speaker mutes them." },
      { target: "#sugBtn", title: "Suggest edits",
        body: "Line edits across the whole piece, written to sound like you. Review each one in Writing: compare it with your original, then accept or skip." },
      { target: "#settingsBtn, .document-menu summary", title: "Make it yours",
        body: "The sliders set how Thinking replies: its mode, and dials like how blunt it is. The ... menu holds Version history. You can take this tour again from the sliders." },
    ],
  };
  const KEY = (part) => `ttw-tour-${part}`;
  const seen = (part) => { try { return localStorage.getItem(KEY(part)) === "done"; } catch { return true; } };
  const remember = (part) => { try { localStorage.setItem(KEY(part), "done"); } catch { /* storage off */ } };

  const shown = (el) => { if (!el) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const targets = (stop) => [...document.querySelectorAll(stop.target)].filter(shown);
  const visible = (id) => { const v = document.getElementById(id); return v && !v.hidden && shown(v); };

  let part = null, stops = [], at = 0, layer = null;

  function build() {
    layer = document.createElement("div");
    layer.className = "tour";
    layer.innerHTML = `<div class="tour-hole"></div>
      <div class="tour-card" role="dialog" aria-live="polite" aria-labelledby="tourTitle">
        <h3 id="tourTitle"></h3><p></p>
        <div class="tour-row"><span class="tour-count"></span>
          <button class="tour-skip">Skip tour</button><button class="btn tour-back">Back</button><button class="btn tour-next">Next</button></div>
      </div>`;
    document.body.append(layer);
    layer.querySelector(".tour-next").onclick = () => (at < stops.length - 1 ? go(at + 1) : finish(false));
    layer.querySelector(".tour-back").onclick = () => go(at - 1);
    layer.querySelector(".tour-skip").onclick = () => finish(true);
  }

  function start(which) {
    stops = PARTS[which].filter((s) => targets(s).length);
    if (!stops.length) return;
    part = which; at = 0;
    if (!layer) build();
    layer.hidden = false;
    go(0);
  }

  function go(i) {
    at = i;
    const stop = stops[at];
    layer.querySelector("h3").textContent = stop.title;
    layer.querySelector("p").textContent = stop.body;
    layer.querySelector(".tour-count").textContent = stops.length > 1 ? `${at + 1} of ${stops.length}` : "";
    layer.querySelector(".tour-back").hidden = at === 0;
    layer.querySelector(".tour-skip").hidden = part === "doc" && at === stops.length - 1;
    layer.querySelector(".tour-next").textContent = at < stops.length - 1 ? "Next" : part === "canvas" ? "Got it" : "Start writing";
    place();
    // Only take the keyboard when nothing else has it, so a writer already typing keeps their keystrokes.
    if (document.activeElement === document.body || layer.contains(document.activeElement)) layer.querySelector(".tour-next").focus({ preventScroll: true });
  }

  function place() {
    if (!layer || layer.hidden) return;
    const els = targets(stops[at]);
    if (!els.length) return;
    const rs = els.map((e) => e.getBoundingClientRect());
    const pad = 6;
    const box = { x: Math.min(...rs.map((r) => r.left)) - pad, y: Math.min(...rs.map((r) => r.top)) - pad };
    box.w = Math.max(...rs.map((r) => r.right)) + pad - box.x;
    box.h = Math.max(...rs.map((r) => r.bottom)) + pad - box.y;
    Object.assign(layer.querySelector(".tour-hole").style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` });
    const card = layer.querySelector(".tour-card");
    const cw = card.offsetWidth, ch = card.offsetHeight, vw = innerWidth, vh = innerHeight;
    let top = box.y + box.h + 12;
    if (top + ch > vh - 8) top = box.y - ch - 12;
    if (top < 8) top = Math.max(8, Math.min(vh - ch - 8, box.y + box.h / 2 - ch / 2));
    const left = Math.max(8, Math.min(vw - cw - 8, box.x + box.w / 2 - cw / 2));
    Object.assign(card.style, { left: `${left}px`, top: `${top}px` });
  }

  function finish(skipAll) {
    remember(part);
    if (skipAll) Object.keys(PARTS).forEach(remember);
    layer.hidden = true;
    part = null;
  }

  // Start a part the first time its view is on screen.
  function check() {
    if (part) { place(); return; }
    if (!document.getElementById("settingsPane")?.hidden) return;
    if (visible("docView") && !seen("doc")) start("doc");
    else if (visible("canvasList") && !seen("canvas")) start("canvas");
  }
  addEventListener("resize", () => place());
  addEventListener("keydown", (e) => { if (part && e.key === "Escape") finish(false); });
  setInterval(check, 600);

  // Settings: take the tour again.
  const foot = document.querySelector("#settingsPane .settings-body");
  if (foot) {
    const again = document.createElement("button");
    again.className = "btn tour-again";
    again.id = "tourAgain";
    again.textContent = "Take the tour again";
    again.onclick = () => {
      Object.keys(PARTS).forEach((p) => { try { localStorage.removeItem(KEY(p)); } catch { /* storage off */ } });
      document.getElementById("settingsClose")?.click();
    };
    foot.append(again);
  }
})();
