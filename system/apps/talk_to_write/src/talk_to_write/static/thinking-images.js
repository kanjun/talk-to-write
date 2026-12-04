// Uploads belong to the essay draft, including when the user navigates mid-upload.
"use strict";
class ThinkingAttachments {
  constructor(view) {
    this.view = view;
    this.drafts = new Map();
    this.list = document.getElementById("thinkingAttachments");
    this.button = document.getElementById("thinkingAttach");
    this.picker = document.getElementById("thinkingImageInput");
    this.button.onclick = () => this.picker.click();
    this.picker.onchange = () => { this.add(this.picker.files); this.picker.value = ""; };
    const pane = document.getElementById("thinkingView");
    pane.addEventListener("paste", (e) => {
      const files = [...(e.clipboardData?.files || [])].filter(f => f.type.startsWith("image/"));
      if (files.length) { e.preventDefault(); this.add(files); }
    });
    let depth = 0;
    pane.addEventListener("dragenter", (e) => {
      if (!e.dataTransfer.types.includes("Files")) return;
      e.preventDefault(); depth++; pane.classList.add("image-drop");
    });
    pane.addEventListener("dragover", (e) => {
      if (e.dataTransfer.types.includes("Files")) { e.preventDefault(); e.dataTransfer.dropEffect = "copy"; }
    });
    pane.addEventListener("dragleave", () => { if (--depth <= 0) { depth = 0; pane.classList.remove("image-drop"); } });
    pane.addEventListener("drop", (e) => {
      if (!e.dataTransfer.files.length) return;
      e.preventDefault(); depth = 0; pane.classList.remove("image-drop"); this.add(e.dataTransfer.files);
    });
  }

  key() { return this.view.key(); }
  items(key = this.key()) {
    if (!key) return [];
    if (!this.drafts.has(key)) {
      let saved = [];
      try { saved = JSON.parse(localStorage.getItem("ttw-thinking-images:" + key)) || []; } catch { /* storage unavailable */ }
      this.drafts.set(key, Array.isArray(saved) ? saved.filter(x => /^[a-f0-9]{32}$/.test(x.id)) : []);
    }
    return this.drafts.get(key);
  }
  save(key) {
    try { localStorage.setItem("ttw-thinking-images:" + key, JSON.stringify(this.items(key).filter(x => x.id))); } catch { /* storage unavailable */ }
  }
  ids() { return this.items().filter(x => x.id).map(x => x.id); }
  pending() { return this.items().some(x => !x.id); }
  clear(ids) {
    const key = this.key();
    this.drafts.set(key, this.items(key).filter(x => !ids.includes(x.id)));
    this.save(key); this.draw();
  }
  add(files) {
    const key = this.key();
    if (!key) return;
    for (const file of files) {
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
        this.view.toast("Choose a PNG, JPEG, or WebP image."); continue;
      }
      if (file.size > 20 * 1024 * 1024) { this.view.toast("Choose an image smaller than 20 MB."); continue; }
      if (this.items(key).length >= 6) { this.view.toast("Attach up to six images per message."); break; }
      const item = {name: file.name, file, preview: URL.createObjectURL(file), uploading: true};
      this.items(key).push(item); this.upload(key, item);
    }
    this.draw();
  }
  async upload(key, item) {
    item.error = ""; item.uploading = true; this.draw();
    const form = new FormData(); form.append("file", item.file);
    try {
      const response = await fetch("/api/thinking/images", {method: "POST", body: form});
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Upload failed. Try again.");
      if (!this.items(key).includes(item)) return;
      Object.assign(item, data); item.uploading = false;
      URL.revokeObjectURL(item.preview); delete item.preview; delete item.file;
      this.save(key);
    } catch (err) { item.error = err.message; item.uploading = false; }
    finally { if (key === this.key()) this.draw(); }
  }
  draw() {
    this.list.replaceChildren();
    this.list.hidden = !this.items().length;
    for (const item of this.items()) {
      const card = document.createElement("div"); card.className = "thinking-attachment";
      const link = document.createElement("a"); link.href = item.id ? `/api/thinking/images/${item.id}` : item.preview;
      link.target = "_blank"; link.rel = "noopener"; link.title = item.name;
      const img = document.createElement("img"); img.src = item.id ? `/api/thinking/images/${item.id}/preview` : item.preview; img.alt = item.name;
      link.append(img); card.append(link);
      const remove = document.createElement("button"); remove.className = "attachment-remove"; remove.textContent = "×";
      remove.setAttribute("aria-label", "Remove " + item.name);
      remove.onclick = () => {
        const key = this.key(); this.drafts.set(key, this.items().filter(x => x !== item));
        if (item.preview) URL.revokeObjectURL(item.preview);
        this.save(key); this.draw();
      };
      card.append(remove);
      if (item.uploading || item.error) {
        const status = document.createElement(item.error ? "button" : "span"); status.className = "attachment-status";
        status.textContent = item.error ? "Retry upload" : "Uploading…";
        if (item.error) { status.title = item.error; status.onclick = () => this.upload(this.key(), item); }
        status.setAttribute("role", item.error ? "button" : "status"); card.append(status);
      }
      this.list.append(card);
    }
    this.button.disabled = !this.view.entry || this.items().length >= 6;
    this.view.sendButton.disabled = !this.view.conversation || this.view.conversation.status === "running" || this.view.sending || this.view.modelSaving || this.pending();
  }

  static render(images) {
    const row = document.createElement("div"); row.className = "thinking-message-images";
    for (const image of images || []) {
      if (!/^[a-f0-9]{32}$/.test(image.id)) continue;
      const link = document.createElement("a"); link.href = `/api/thinking/images/${image.id}`; link.target = "_blank"; link.rel = "noopener";
      const img = document.createElement("img"); img.src = link.href + "/preview"; img.alt = image.name; img.loading = "lazy";
      link.title = "Open " + image.name; link.append(img); row.append(link);
    }
    return row;
  }
}
