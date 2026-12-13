// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// =====================================================================================================
// How a note's sections look (SQLite prototype round 5, phase 2; decisions 4-6; #328, #330): nested framed blocks, like
// the rows of a tree table. Each section is a frame; its drawn header is the frame's first row (shaded a little more per
// level), its text the frame's body; a subsection's frame sits inside its parent's, so the frames nest. Nothing is
// indented beyond the frames' small padding (--pn-pad per level). The same pieces are drawn in the editor (Live Preview
// and Source mode: editor/sectionMarkers.ts) and in Reading view (views/ReadingSections.ts):
//   - a header: the bottoms of the frames that end right above it, then its row (fold arrow, name, and the ⋯ button in
//     the editor); the rails of the frames it sits in are drawn in its left and right margins;
//   - the text of a section at depth d: the rails of d frames in its margins (CSS class pn-framed pn-d<d>);
//   - the end: the bottoms of the frames still open after the last text.
// The look is CSS (styles.css, "round 5, phase 2"); colours are Obsidian's own variables, so both themes work.
// =====================================================================================================
import { setIcon } from 'obsidian';

export const MAX_LEVEL = 6;
const depthClass = (d: number) => `pn-d${Math.max(0, Math.min(MAX_LEVEL, d))}`;
export function framedClasses(depth: number): string[] { return depth > 0 ? ['pn-framed', depthClass(depth)] : []; }

// the bottoms of `n` nested frames ending here (the outermost first), inside an element whose own margins hold the
// rails of the frames around them
function bottoms(parent: HTMLElement, n: number) {
  let c = parent;
  for (let i = 0; i < n; i++) { c = c.createDiv({ cls: 'pn-sec-close' }); if (i === n - 1) c.addClass('is-inner'); }
}

export interface HeaderSpec {
  id: string; level: number; name: string;
  prev: number;            // the depth of what is drawn right above the header (0: the note's own text or the top)
  folded: boolean;
  reading: boolean;        // Reading view: the fold arrow only (#328)
  onFold: (e: MouseEvent) => void;
  onMenu?: (e: MouseEvent) => void;
  onClick?: (e: MouseEvent) => void;
}
// a section's header. Classes and data attributes as round 4's markers (pn-sec, data-level, data-id; Reading view also
// pn-sec-rv and data-name), so the name is still the element's only text
export function sectionHeader(doc: Document, s: HeaderSpec): HTMLElement {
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
// the bottoms of the frames still open after the note's last text
export function sectionEnd(doc: Document, depth: number, reading: boolean): HTMLElement {
  const d = doc.createElement('div'); d.className = `pn-sec-end${reading ? ' pn-sec-end-rv' : ''}`; d.dataset.depth = String(depth);
  if (depth > 0) bottoms(d, depth);
  return d;
}

// ---------- the order of a note's sections ----------
export interface Leveled { id: string; level: number }
// the index of the section that ends section k (the next one at its level or above), or -1 when it runs to the end
export function endOf(marks: readonly Leveled[], k: number): number {
  const lv = marks[k]!.level; for (let j = k + 1; j < marks.length; j++) if (marks[j]!.level <= lv) return j; return -1;
}
// which sections are shown when some are folded (a folded section's subsections are not), and the depth drawn right
// above each shown one (the level of the shown section before it; 0 for the first)
export function shown(marks: readonly Leveled[], folded: ReadonlySet<string>): { visible: boolean[]; prev: number[]; endDepth: number } {
  const visible: boolean[] = [], prev: number[] = []; let hideTo = -1, last = 0;
  marks.forEach((m, k) => {
    const vis = hideTo < 0 || k >= hideTo;
    if (vis) hideTo = -1;
    visible.push(vis); prev.push(vis ? last : 0);
    if (vis) { last = m.level; if (folded.has(m.id)) { const e = endOf(marks, k); hideTo = e < 0 ? marks.length : e; } }
  });
  return { visible, prev, endDepth: last };
}
