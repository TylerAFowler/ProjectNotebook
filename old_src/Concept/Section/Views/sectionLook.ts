// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Section: how a note's sections look: nested frames like a tree table's rows, drawn the same in the editor and in Reading view. The look is CSS (styles.css). Moved from views/sectionLook.ts.

// ==== GROUP: Frame pieces ====
// What: the depth classes and the bottoms of nested frames
// Kind: Helpers (views)
// Why grouped: the building blocks every header and end below uses
export const MAX_LEVEL = 6;
const depthClass = (d: number) => `pn-d${Math.max(0, Math.min(MAX_LEVEL, d))}`;
export function framedClasses(depth: number): string[] { return depth > 0 ? ['pn-framed', depthClass(depth)] : []; }

function bottoms(parent: HTMLElement, n: number) {
  // the bottoms of `n` nested frames ending here (the outermost first), inside an element whose own margins hold the
  // rails of the frames around them
  let c = parent;
  for (let i = 0; i < n; i++) { c = c.createDiv({ cls: 'pn-sec-close' }); if (i === n - 1) c.addClass('is-inner'); }
}
// ==== END GROUP: Frame pieces ====

// ==== GROUP: Section header and end ====
// What: a section's drawn header row and the closing bottoms after the last text
// Kind: Views (page part)
// Why grouped: the two pieces drawn in the editor and in Reading view
export interface HeaderSpec {
  id: string; level: number; name: string;
  prev: number;            // the depth of what is drawn right above the header (0: the note's own text or the top)
  folded: boolean;
  reading: boolean;        // Reading view: the fold arrow only
  onFold: (e: MouseEvent) => void;
  onMenu?: (e: MouseEvent) => void;
  onClick?: (e: MouseEvent) => void;
}
export function sectionHeader(doc: Document, s: HeaderSpec): HTMLElement {
  // classes and data attributes pn-sec, data-level, data-id (Reading view also pn-sec-rv and data-name), so the name is
  // the element's only text
  const d = doc.createElement('div');
  d.className = ['pn-sec', s.reading ? 'pn-sec-rv' : '', 'pn-framed', depthClass(s.level - 1), s.folded ? 'is-folded' : ''].filter(Boolean).join(' ');
  d.dataset.level = String(s.level); d.dataset.id = s.id; d.dataset.prev = String(s.prev); if (s.reading) d.dataset.name = s.name;
  const closing = s.prev >= s.level ? s.prev - s.level + 1 : 0;
  if (closing) bottoms(d.createDiv({ cls: 'pn-sec-closes' }), closing); else d.addClass('is-open-above');
  const row = d.createDiv({ cls: `pn-sec-row pn-lv${Math.min(MAX_LEVEL, s.level)}` });
  const fold = row.createSpan({ cls: 'pn-sec-btn pn-sec-fold clickable-icon', attr: { 'aria-label': s.folded ? 'Unfold' : 'Fold' } });
  setIcon(fold, s.folded ? 'chevron-right' : 'chevron-down');
  row.createSpan({ cls: 'pn-sec-name', text: s.name || '(no name)' });
  const button = (el: HTMLElement, fn: (e: MouseEvent) => void) => {
    el.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); });
    el.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); fn(e); });
  };
  button(fold, s.onFold);
  if (!s.reading && s.onMenu) { const more = row.createSpan({ cls: 'pn-sec-btn pn-sec-more clickable-icon', attr: { 'aria-label': 'Section menu' } }); setIcon(more, 'more-horizontal'); button(more, s.onMenu); }
  if (s.onClick) { const fn = s.onClick; d.addEventListener('mousedown', e => { e.preventDefault(); fn(e); }); }
  return d;
}
export function sectionEnd(doc: Document, depth: number, reading: boolean): HTMLElement {
  // the bottoms of the frames still open after the note's last text
  const d = doc.createElement('div'); d.className = `pn-sec-end${reading ? ' pn-sec-end-rv' : ''}`; d.dataset.depth = String(depth);
  if (depth > 0) bottoms(d, depth);
  return d;
}
// ==== END GROUP: Section header and end ====

// ==== GROUP: Section order and folding ====
// What: where a section ends; which sections show when some are folded
// Kind: Queries (pure, no plugin state)
// Why grouped: both walk the marks in order
export interface Leveled { id: string; level: number }
export function endOf(marks: readonly Leveled[], k: number): number {
  // the index of the section that ends section k (the next one at its level or above), or -1 when it runs to the end
  const lv = marks[k]!.level; for (let j = k + 1; j < marks.length; j++) if (marks[j]!.level <= lv) return j; return -1;
}
export function shown(marks: readonly Leveled[], folded: ReadonlySet<string>): { visible: boolean[]; prev: number[]; endDepth: number } {
  // which sections are shown when some are folded (a folded section's subsections are not), and the depth drawn right
  // above each shown one (the level of the shown section before it; 0 for the first)
  const visible: boolean[] = [], prev: number[] = []; let hideTo = -1, last = 0;
  marks.forEach((m, k) => {
    const vis = hideTo < 0 || k >= hideTo;
    if (vis) hideTo = -1;
    visible.push(vis); prev.push(vis ? last : 0);
    if (vis) { last = m.level; if (folded.has(m.id)) { const e = endOf(marks, k); hideTo = e < 0 ? marks.length : e; } }
  });
  return { visible, prev, endDepth: last };
}
// ==== END GROUP: Section order and folding ====
