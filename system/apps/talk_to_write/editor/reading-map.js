// Match complete rendered passages to parsed source passages once per render. Never
// search for a first word: duplicate passages are paired in document order. Unsupported
// rendering gets no mapping, so callers retain their distance fallback instead of guessing.
import { markdownLanguage } from '@codemirror/lang-markdown';

const blocks = /^(Paragraph|ATXHeading\d|SetextHeading\d|CodeBlock|FencedCode)$/;
const hidden = /^(HeaderMark|EmphasisMark|LinkMark|URL|LinkTitle|CodeMark|QuoteMark|ListMark|HTMLTag)$/;
const selector = 'p,h1,h2,h3,h4,h5,h6,li,pre,figcaption,td,th';
const ignored = 'sup,.note-num,.note-acts,ins.sug,.edit-acts,.sug-card,.stray,.callout-title';
function compact(chars) {
  const out = [];
  for (const c of chars) {
    if (/\s/u.test(c.char)) {
      if (out.length && out[out.length - 1].char !== ' ') out.push({...c, char: ' '});
    } else out.push(c);
  }
  if (out.at(-1)?.char === ' ') out.pop();
  return {text: out.map(c => c.char).join(''), chars: out};
}
function projection(source, node) {
  const omitted = new Uint8Array(node.to - node.from), replacements = new Map();
  const decoder = document.createElement('textarea');
  const skip = (a, b) => omitted.fill(1, Math.max(a, node.from) - node.from, Math.min(b, node.to) - node.from);
  const visit = n => {
    if (hidden.test(n.name)) { skip(n.from, n.to); return; }
    if (n.name === 'Entity') {
      decoder.innerHTML = source.slice(n.from, n.to);
      replacements.set(n.from, decoder.value); skip(n.from + 1, n.to); return;
    }
    if (n.name === 'Escape') { skip(n.from, n.from + 1); return; }
    for (let child = n.firstChild; child; child = child.nextSibling) visit(child);
  };
  visit(node);
  for (const ref of source.slice(node.from, node.to).matchAll(/\[\^[^\]\s]+\]/g)) skip(node.from + ref.index, node.from + ref.index + ref[0].length);
  const chars = [];
  for (let pos = node.from; pos < node.to; pos++) {
    if (omitted[pos - node.from]) continue;
    const value = replacements.get(pos) ?? source[pos];
    for (let i = 0; i < value.length; i++) chars.push({char: value[i], pos});
  }
  return compact(chars);
}
function domText(block) {
  const chars = [], walk = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node = walk.currentNode;
    if (node.parentElement.closest(ignored) || node.parentElement.closest(selector) !== block) continue;
    for (let offset = 0; offset < node.length; offset++) chars.push({char: node.data[offset], node, offset});
  }
  return compact(chars);
}
export function createReadingMap(root, source, {title = null} = {}) {
  const candidates = new Map();
  const add = (p, from, to, label = '') => {
    if (!p.text) return;
    const key = label + '\0' + p.text, queue = candidates.get(key) || [];
    queue.push({...p, from, to}); candidates.set(key, queue);
  };
  const notes = [];
  for (const match of source.matchAll(/^\[\^([^\]\s]+)\]:[ \t]?(.*)(?:\n(?:[ \t]+[^\n]*|(?=\n[ \t]+)))*/gm)) {
    const from = match.index + match[0].indexOf(':') + 1;
    notes.push({from: match.index, to: match.index + match[0].length});
    const text = source.slice(from, match.index + match[0].length);
    const noteTree = markdownLanguage.parser.parse(text);
    const collect = node => {
      if (blocks.test(node.name)) {
        const p = projection(text, node);
        p.chars.forEach(c => { c.pos += from; });
        add(p, node.from + from, node.to + from, match[1]);
      } else for (let child = node.firstChild; child; child = child.nextSibling) collect(child);
    };
    collect(noteTree.topNode);
  }
  const visit = node => {
    if (blocks.test(node.name)) {
      const p = projection(source, node);
      if (!notes.some(n => node.from >= n.from && node.from < n.to)) add(p, node.from, node.to);
      return;
    }
    for (let child = node.firstChild; child; child = child.nextSibling) visit(child);
  };
  visit(markdownLanguage.parser.parse(source).topNode);
  const passages = [], points = new WeakMap(), rendered = [], counts = new Map();
  for (const block of root.querySelectorAll(selector)) {
    if (block === title || block.closest('.stray,.sug-card')) continue;
    const dom = domText(block);
    if (!dom.text) continue;
    const label = block.closest('.note')?.dataset.fn || '';
    const key = label + '\0' + dom.text;
    rendered.push({block, dom, key}); counts.set(key, (counts.get(key) || 0) + 1);
  }
  const usable = new Map([...candidates].filter(([key, queue]) => queue.length === counts.get(key)));
  for (const {block, dom, key} of rendered) {
    const candidate = usable.get(key)?.shift();
    if (!candidate) continue;
    const passage = {...candidate, block, dom: dom.chars};
    passages.push(passage);
    dom.chars.forEach((point, i) => {
      let offsets = points.get(point.node);
      if (!offsets) { offsets = new Map(); points.set(point.node, offsets); }
      offsets.set(point.offset, {pos: candidate.chars[i].pos, passage});
    });
  }
  const glyph = point => {
    if (!point?.node.isConnected) return null;
    const range = document.createRange();
    range.setStart(point.node, point.offset);
    range.setEnd(point.node, Math.min(point.offset + 1, point.node.length));
    return range;
  };
  return {
    source,
    passages,
    fromDOM(node, offset) {
      const offsets = points.get(node);
      if (!offsets) return null;
      const exact = offsets.get(offset);
      if (exact) return exact;
      const previous = offsets.get(offset - 1);
      return previous ? {...previous, pos: previous.pos + 1} : null;
    },
    toDOM(pos) {
      const passage = passages.find(p => pos >= p.from && pos <= p.to);
      if (!passage) return null;
      let index = passage.chars.findIndex(c => c.pos >= pos);
      if (index < 0) index = passage.chars.length - 1;
      else if (index > 0 && passage.chars[index].pos > pos) index--;
      // Hidden destinations/formatting belong to the preceding visible glyph
      // within this passage; an entity's spelling likewise maps to its glyph.
      return glyph(passage.dom[index]);
    },
    capture(top, bottom) {
      for (const passage of passages) {
        const bounds = passage.block.getBoundingClientRect();
        if (bounds.bottom <= top || bounds.top >= bottom) continue;
        for (let i = 0; i < passage.dom.length; i++) {
          const range = glyph(passage.dom[i]), rect = range?.getBoundingClientRect();
          if (rect && rect.height && rect.top >= top && rect.bottom <= bottom) return {pos: passage.chars[i].pos, range};
        }
      }
      return null;
    },
  };
}
