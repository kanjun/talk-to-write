// A piece owns its conversation. The model runs only while a reply is requested.
"use strict";

class ThinkingView {
  constructor({ api, getEntry, getContext = () => ({}), beforeThinking, changed, toast, reviewSuggestions = async () => {}, modeChanged = () => {}, spokenReply = () => {}, beforeSend = async () => true }) {
    Object.assign(this, { api, getEntry, getContext, beforeThinking, changed, toast, reviewSuggestions, modeChanged, spokenReply, beforeSend });
    this.entry = null;
    this.conversation = null;
    this.active = false;
    this.generation = 0;
    this.timer = null;
    this.sending = false;
    this.loadError = false;
    this.input = document.getElementById("thinkingInput");
    this.messages = document.getElementById("thinkingMessages");
    this.status = document.getElementById("thinkingStatus");
    this.sendButton = document.getElementById("thinkingSend");
    this.model = document.getElementById("thinkingModel");
    this.split = false; this.focusThinking = false; this.scrollPositions = [0, 0];
    this.setupSplit();
    const intentionsDialog = document.getElementById("intentionsDialog");
    document.getElementById("intentionsBtn").onclick = () => this.showIntentions();
    document.getElementById("intentionsClose").onclick = () => intentionsDialog.close();
    intentionsDialog.addEventListener("close", () => document.querySelector(".document-menu summary")?.focus({preventScroll: true}));
    intentionsDialog.addEventListener("click", (event) => {
      if (event.target !== intentionsDialog) return;
      const r = intentionsDialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) intentionsDialog.close();
    });
    this.attachments = document.getElementById("thinkingAttach") ? new ThinkingAttachments(this) : null;
    document.getElementById("writingTab").onclick = () => this.show(false);
    document.getElementById("thinkingTab").onclick = () => this.show(true);
    this.sendButton.onclick = () => this.send();
    document.getElementById("thinkingCancel").onclick = () => this.cancel();
    document.getElementById("thinkingRetry").onclick = () => this.retry();
    this.input.oninput = () => { this.draftEdited = true; this.saveDraft(); this.resizeInput(); };
    new ResizeObserver(() => this.resizeInput()).observe(this.input.closest(".thinking-composer") || this.input.parentElement);
    this.input.onkeydown = (e) => {
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey) && !e.isComposing) {
        e.preventDefault(); this.send();
      }
    };
    this.model.onchange = async () => {
      const previous = this.selectedModel;
      let openNow = false;
      this.modelSaving = true; this.model.disabled = true;
      this.sendButton.disabled = true;
      try {
        const settings = await this.api("/api/thinking/settings", { method: "PUT", json: { model: this.model.value } });
        this.selectedModel = settings.model;
        if (this.conversation?.status === "running") this.toast("Model changed for your next reply.");
        else if (this.conversation) {
          // A working model replaces the broken account's error on the status line, and a new piece whose
          // opening reply failed on that account gets it now, as it would have on load.
          this.draw();
          openNow = this.active && !this.conversation.messages.some((m) => !m.imported);
        }
      } catch (err) { this.model.value = previous; this.toast(err.message); }
      finally {
        this.modelSaving = false; this.model.disabled = false;
        this.sendButton.disabled = !this.conversation || this.conversation.status === "running" || this.sending || !!this.attachments?.pending();
      }
      if (openNow) await this.send(true);
    };
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible" && this.active) this.poll();
      else this.saveDraft();
    });
    addEventListener("pagehide", () => this.saveDraft());
  }

  async showIntentions() {
    const entry = this.getEntry();
    if (!entry) return;
    const dialog = document.getElementById("intentionsDialog");
    const content = document.getElementById("intentionsContent");
    const request = this.intentionsRequest = (this.intentionsRequest || 0) + 1;
    content.textContent = "Loading essay intentions…";
    if (!dialog.open) dialog.showModal();
    try {
      const value = await this.api("/api/thinking?" + new URLSearchParams(entry));
      if (!dialog.open || request !== this.intentionsRequest) return;
      content.replaceChildren();
      if (value.intentions_error) {
        const warning = document.createElement("p");
        warning.textContent = "The summary could not update. Another Thinking message will retry; any previous summary is shown below.";
        content.append(warning);
      }
      if (!value.essay_intentions?.length) {
        const empty = document.createElement("p");
        empty.textContent = "No broader intentions have been saved for this essay yet. Thinking gathers them in the background when you discuss the piece’s purpose, audience, or direction.";
        content.append(empty);
      }
      for (const note of value.essay_intentions || []) {
        const section = document.createElement("section");
        const text = document.createElement("p"); text.textContent = note.text; section.append(text);
        const sources = document.createElement("details");
        const label = document.createElement("summary"); label.textContent = "Your original comments";
        sources.append(label);
        for (const id of note.source_message_ids || []) {
          const source = value.messages.find(m => m.id === id);
          if (source) { const quote = document.createElement("blockquote"); quote.textContent = source.text; sources.append(quote); }
        }
        section.append(sources); content.append(section);
      }
    } catch (err) {
      if (dialog.open && request === this.intentionsRequest) content.textContent = "Could not load essay intentions. Close and try again.";
    }
  }

  setupSplit() {
    this.splitButton = document.getElementById("entrySplit");
    this.workspace = document.getElementById("entryWorkspace");
    if (!this.splitButton || !this.workspace) return;
    try {
      this.splitPreferred = localStorage.getItem("ttw-entry-split") === "true";
      this.splitRatio = Number(localStorage.getItem("ttw-entry-ratio")) || 60;
    } catch { this.splitRatio = 60; }
    this.setRatio(this.splitRatio);
    this.splitButton.onclick = async () => {
      this.splitPreferred = !this.split;
      await this.show(this.focusThinking);
      try { localStorage.setItem("ttw-entry-split", String(this.splitPreferred)); } catch { /* storage unavailable */ }
    };
    new ResizeObserver(() => {
      const available = this.workspace.clientWidth >= 960;
      document.body.classList.toggle("split-available", available);
      if (this.entry && this.split !== !!(available && this.splitPreferred)) this.show(this.focusThinking);
      this.positionMic();
    }).observe(this.workspace);
    const divider = document.getElementById("entryDivider");
    divider.onpointerdown = (e) => {
      if (e.button !== 0) return;
      e.preventDefault(); divider.setPointerCapture(e.pointerId);
      document.body.classList.add("entry-resizing");
    };
    divider.onpointermove = (e) => {
      if (!divider.hasPointerCapture(e.pointerId)) return;
      const rect = this.workspace.getBoundingClientRect();
      this.setRatio(100 * (e.clientX - rect.left) / rect.width);
    };
    const finish = () => {
      document.body.classList.remove("entry-resizing");
      try { localStorage.setItem("ttw-entry-ratio", String(this.splitRatio)); } catch { /* storage unavailable */ }
    };
    divider.onpointerup = (e) => { divider.releasePointerCapture(e.pointerId); finish(); };
    divider.onlostpointercapture = finish;
    divider.onkeydown = (e) => {
      if (!["ArrowLeft", "ArrowRight", "Home"].includes(e.key)) return;
      e.preventDefault(); this.setRatio(e.key === "Home" ? 60 : this.splitRatio + (e.key === "ArrowLeft" ? -2 : 2)); finish();
    };
  }

  setRatio(ratio) {
    this.splitRatio = Math.max(35, Math.min(70, ratio));
    this.workspace.style.setProperty("--writing-width", `${this.splitRatio}%`);
    document.getElementById("entryDivider").setAttribute("aria-valuenow", String(Math.round(this.splitRatio)));
    requestAnimationFrame(() => this.positionMic());
  }

  positionMic() {
    if (!this.split) return;
    const right = document.getElementById("docScroll").getBoundingClientRect().right;
    document.body.style.setProperty("--writing-mic-right", `${innerWidth - right + 14}px`);
  }

  updateSelection(selected) {
    const box = document.getElementById("thinkingSelection");
    if (!box) return;
    const text = selected?.text || selected?.caption || selected?.src || "";
    document.getElementById("thinkingQuote").textContent = text;
    box.hidden = !text;
  }

  resizeInput() {
    if (!this.active || !this.input.clientWidth) return;
    this.input.style.height = "auto";
    this.input.style.height = `${this.input.scrollHeight}px`;
    const composer = this.input.closest(".thinking-composer");
    if (composer) document.documentElement.style.setProperty("--thinking-composer-height", `${composer.offsetHeight}px`);
  }

  key() { return this.entry ? `${this.entry.side}/${this.entry.id}` : ""; }
  draftKey() { return "ttw-thinking-draft:" + (this.conversation?.id || this.key()); }
  pendingKey() { return "ttw-thinking-request:" + this.key(); }
  saveDraft() {
    if (!this.entry) return;
    try { localStorage.setItem(this.draftKey(), this.input.value); } catch { /* storage unavailable */ }
  }
  query() { return new URLSearchParams(this.entry).toString(); }

  leave() {
    document.getElementById("intentionsDialog").close();
    this.saveDraft(); clearTimeout(this.timer); this.generation++;
    this.active = false; this.entry = null; this.conversation = null;
    this.sending = false;
    this.draftEdited = false;
    this.input.value = "";
    document.getElementById("thinkingThread").replaceChildren();
    delete document.getElementById("thinkingThread").dataset.signature;
    this.status.textContent = "";
    document.getElementById("thinkingCancel").hidden = true;
    document.getElementById("thinkingRetry").hidden = true;
    this.split = false; this.scrollPositions = [0, 0];
    document.body.classList.remove("thinking-entry", "entry-split");
    this.splitButton?.setAttribute("aria-pressed", "false");
    this.modeChanged(false);
    document.getElementById("writingTab").setAttribute("aria-selected", "true");
    document.getElementById("thinkingTab").setAttribute("aria-selected", "false");
  }

  async show(active, { refresh = true } = {}) {
    const split = !!(this.splitPreferred && this.workspace?.clientWidth >= 960);
    const visible = active || split;
    if (visible && !this.active && !(await this.beforeThinking())) return;
    const entry = this.getEntry();
    if (!entry) return;
    if (this.key() !== `${entry.side}/${entry.id}`) {
      this.leave(); this.entry = entry;
    }
    const writing = document.getElementById("docScroll");
    if (writing?.clientHeight) this.scrollPositions[0] = writing.scrollTop;
    if (this.messages.clientHeight) this.scrollPositions[1] = this.messages.scrollTop;
    this.focusThinking = active;
    this.active = visible; this.split = split;
    document.body.classList.toggle("entry-split", split);
    document.body.classList.toggle("thinking-entry", active && !split);
    this.splitButton?.setAttribute("aria-pressed", String(split));
    if (this.splitButton) this.splitButton.title = this.splitButton.ariaLabel = split ? "Return to one pane" : "Show Writing and Thinking side by side";
    this.modeChanged(visible);
    document.body.classList.remove("tucked");
    document.getElementById("writingTab").setAttribute("aria-selected", String(!active));
    document.getElementById("thinkingTab").setAttribute("aria-selected", String(active));
    if (writing) writing.scrollTop = this.scrollPositions[0];
    this.messages.scrollTop = this.scrollPositions[1];
    this.positionMic();
    try { localStorage.setItem("ttw-thinking-view:" + this.key(), active ? "thinking" : "writing"); } catch { /* storage unavailable */ }
    this.attachments?.draw();
    if (!visible) { this.saveDraft(); clearTimeout(this.timer); if (refresh) this.changed(); return; }
    if (this.conversation && this.model.options.length && !this.loadError) { this.draw(); this.poll(); return; }
    const generation = ++this.generation;
    this.loadError = false;
    this.status.textContent = "Loading this piece’s conversation…";
    this.sendButton.disabled = true;
    try {
      const [historyResult, settingsResult] = await Promise.allSettled([
        this.api("/api/thinking?" + this.query()), this.api("/api/thinking/settings"),
      ]);
      if (generation !== this.generation) return;
      if (historyResult.status === "rejected") throw historyResult.reason;
      const conversation = historyResult.value;
      this.conversation = conversation;
      try {
        const fallback = "ttw-thinking-draft:" + this.key();
        if (!this.draftEdited) this.input.value = localStorage.getItem(this.draftKey()) ?? localStorage.getItem(fallback) ?? "";
        localStorage.setItem(this.draftKey(), this.input.value);
        if (fallback !== this.draftKey()) localStorage.removeItem(fallback);
      } catch { /* storage unavailable */ }
      this.draw(true);
      if (settingsResult.status === "rejected") throw settingsResult.reason;
      const settings = settingsResult.value;
      this.model.replaceChildren(...settings.models.map((m) => {
        const option = document.createElement("option"); option.value = m.id; option.textContent = m.label; return option;
      }));
      this.model.value = settings.model;
      this.selectedModel = settings.model;
      if (settings.error) this.status.textContent = settings.error;
      if (!conversation.messages.some((m) => !m.imported)) await this.send(true);
      else this.schedule();
    } catch (err) {
      if (generation === this.generation) {
        this.loadError = true;
        this.status.textContent = err.message; this.model.disabled = false;
        document.getElementById("thinkingRetry").hidden = false;
      }
    }
  }

  restore() {
    const entry = this.getEntry();
    if (!entry) return;
    let active = false;
    try { active = localStorage.getItem(`ttw-thinking-view:${entry.side}/${entry.id}`) === "thinking"; } catch { /* storage unavailable */ }
    this.show(active);
  }

  async send(begin = false, retryMessage = null) {
    if (!this.entry || !this.conversation || this.sending || this.modelSaving || this.attachments?.pending() || this.conversation.status === "running") return;
    const text = retryMessage ? retryMessage.text : (begin ? "" : this.input.value.trim());
    const attachments = retryMessage ? (retryMessage.attachments || []).map(x => x.id) : (begin ? [] : this.attachments?.ids() || []);
    if (!begin && !text && !attachments.length) return;
    const generation = this.generation;
    let pending = null;
    try { pending = JSON.parse(localStorage.getItem(this.pendingKey())); } catch { /* storage unavailable */ }
    const requestId = retryMessage?.id || (pending?.text === text && pending.begin === begin && JSON.stringify(pending.attachments || []) === JSON.stringify(attachments) ? pending.id : crypto.randomUUID());
    const pendingKey = this.pendingKey();
    try { localStorage.setItem(pendingKey, JSON.stringify({ id: requestId, text, begin, attachments })); } catch { /* storage unavailable */ }
    this.sending = true; this.sendButton.disabled = true;
    try {
      if (!(await this.beforeSend()) || generation !== this.generation) return;
      const value = await this.api("/api/thinking", { json: {
        ...this.entry, request_id: requestId, text: begin ? "" : text, attachments,
        begin: retryMessage ? !!retryMessage.begin : begin,
        context: retryMessage?.context || this.getContext(),
      } });
      try { localStorage.removeItem(pendingKey); } catch { /* storage unavailable */ }
      if (generation !== this.generation) return;
      this.conversation = value;
      if (!begin && !retryMessage) this.attachments?.clear(attachments);
      if (!begin && !retryMessage && this.input.value.trim() === text) { this.input.value = ""; this.saveDraft(); }
      this.draw(true); this.schedule();
    } catch (err) {
      if (generation === this.generation) { this.status.textContent = err.message; this.toast(err.message); }
    } finally {
      if (generation === this.generation) {
        this.sending = false;
        this.sendButton.disabled = this.conversation?.status === "running" || !!this.attachments?.pending();
      }
    }
  }

  schedule() {
    clearTimeout(this.timer);
    if (this.active && this.conversation?.status === "running") this.timer = setTimeout(() => this.poll(), 1500);
  }

  async poll() {
    if (!this.entry || !this.active || document.visibilityState !== "visible") return;
    const generation = this.generation;
    try {
      const value = await this.api("/api/thinking?" + this.query());
      if (generation !== this.generation) return;
      const before = this.conversation?.messages.length;
      const wasRunning = this.conversation?.status === "running";
      this.conversation = value;
      this.draw(value.messages.length !== before);
      if (wasRunning && value.status === "idle") {
        const reply = value.messages.at(-1);
        const request = value.messages.find((m) => m.id === reply?.request_id);
        if (reply?.role === "assistant" && request?.how === "spoken") this.spokenReply(reply.text);
      }
      if (wasRunning && value.status !== "running") this.changed();
    } catch (err) { if (generation === this.generation) this.status.textContent = "Reconnecting. Your conversation is saved."; }
    if (generation === this.generation) this.schedule();
  }

  async cancel() {
    if (!this.conversation || !this.entry) return;
    const generation = this.generation;
    try {
      await this.api("/api/thinking/cancel", { json: { ...this.entry, request_id: this.conversation.request_id } });
      if (generation === this.generation) { this.status.textContent = "Stopping…"; this.schedule(); }
    } catch (err) { this.toast(err.message); }
  }

  retry() {
    if (this.loadError) { this.show(true); return; }
    const message = this.conversation?.messages.find((m) => m.id === this.conversation.request_id);
    if (message) this.send(false, message);
    else this.show(true);
  }

  async receive(value) {
    const entry = this.getEntry();
    if (!entry || entry.side !== value.entry.side || entry.id !== value.entry.id) return;
    if (this.key() !== `${entry.side}/${entry.id}`) { this.leave(); this.entry = entry; }
    this.conversation = value;
    await this.show(true);
  }

  // Render Markdown with a small allowlist. Model output cannot install HTML handlers.
  safeMarkdown(html) {
    const template = document.createElement("template"); template.innerHTML = html;
    const allowed = new Set(["P", "BR", "STRONG", "EM", "OL", "UL", "LI", "BLOCKQUOTE", "H1", "H2", "H3", "H4", "A", "CODE", "PRE", "HR", "TABLE", "THEAD", "TBODY", "TR", "TH", "TD", "SUP", "SPAN"]);
    [...template.content.querySelectorAll("*")].reverse().forEach((el) => {
      if (!allowed.has(el.tagName)) { el.replaceWith(document.createTextNode(el.textContent)); return; }
      const href = el.tagName === "A" ? el.getAttribute("href") : null;
      [...el.attributes].forEach((a) => el.removeAttribute(a.name));
      if (href && /^https?:\/\//i.test(href)) {
        el.setAttribute("href", href); el.setAttribute("target", "_blank"); el.setAttribute("rel", "noopener noreferrer");
      }
    });
    return template.content;
  }

  draw(scroll = false) {
    const value = this.conversation;
    if (!value) return;
    this.resizeInput();
    this.attachments?.draw();
    const content = document.getElementById("thinkingThread");
    // Avoid rebuilding a message while the user is reading or selecting it.
    const signature = value.messages.map((m) => m.id).join(",") + value.status;
    if (content.dataset.signature !== signature) {
      content.dataset.signature = signature; content.replaceChildren();
      for (const message of value.messages) {
        if (message.begin) continue;
        const box = document.createElement("section");
        box.className = "thinking-message " + message.role; box.id = "thinking-message-" + message.id;
        const text = document.createElement("div"); text.className = "thinking-text";
        if (message.role === "assistant") text.append(this.safeMarkdown(message.html || ""));
        else text.textContent = message.text;
        if (message.attachments?.length && typeof ThinkingAttachments !== "undefined") box.append(ThinkingAttachments.render(message.attachments));
        box.append(text);
        const selected = message.context?.pointing;
        if (selected) {
          const details = document.createElement("details"), summary = document.createElement("summary");
          details.className = "thinking-original";
          summary.textContent = "Selected passage";
          const quote = document.createElement("blockquote");
          quote.textContent = selected.in_passage || selected.text || selected.caption || selected.src;
          details.append(summary, quote); box.append(details);
        }
        if (message.imported) {
          const details = document.createElement("details"), summary = document.createElement("summary");
          details.className = "thinking-original";
          summary.textContent = "From earlier Talk history";
          const original = document.createElement("p");
          const date = message.at ? new Date(message.at * 1000).toLocaleString() : "Date unavailable";
          original.textContent = `${message.how === "spoken" ? "Spoken" : "Typed"} on ${date}. Carried over from your earlier discussion of this piece.`;
          details.append(summary, original); box.append(details);
        }
        for (const warning of message.warnings || []) {
          const note = document.createElement("p"); note.className = "thinking-warning"; note.textContent = warning; box.append(note);
        }
        if (message.proposal_ids?.length) {
          const button = document.createElement("button"); button.className = "btn thinking-proposals";
          button.textContent = `Review ${message.proposal_ids.length === 1 ? "suggestion" : "suggestions"} in Writing`;
          button.onclick = async () => {
            button.disabled = true;
            try {
              await this.show(false, { refresh: false });
              await this.reviewSuggestions(message.proposal_ids);
            } catch (err) { this.toast(err.message); }
            finally { button.disabled = false; }
          }; box.append(button);
        }
        if (message.changes?.length && !message.proposal_ids?.length) {
          const details = document.createElement("details"), summary = document.createElement("summary");
          summary.textContent = "Proposed wording"; details.append(summary);
          for (const change of message.changes) {
            const paragraph = document.createElement("p"); paragraph.textContent = change.replace || "Remove: " + change.find; details.append(paragraph);
          }
          box.append(details);
        }
        content.append(box);
      }
      if (scroll) this.messages.scrollTop = this.messages.scrollHeight;
    }
    const busy = value.status === "running";
    const request = value.messages.find((m) => m.id === value.request_id);
    this.status.textContent = busy ? (request?.begin ? "Drafting questions…" : "Writing a reply…") : (value.error || "");
    this.sendButton.disabled = busy || this.sending || !!this.modelSaving || !!this.attachments?.pending();
    this.model.disabled = !!this.modelSaving;
    this.model.title = busy ? "Model for your next reply" : "Thinking model";
    document.getElementById("thinkingCancel").hidden = !busy;
    document.getElementById("thinkingRetry").hidden = value.status !== "failed";
  }
}
