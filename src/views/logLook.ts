// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// =====================================================================================================
// How a task's log entries look on its page (SQLite prototype round 5, phase 3; decision 3; #322, #324). After the task's
// sections the plugin draws a "Log" header (a frame like a level 1 section, with "+ Add progress note"), and each entry's
// text sits in a frame of its own inside it, under a drawn entry header (a frame's first row, like a level 2 section's):
// the fold arrow, the entry's date, type and title (never part of the text), a button that opens the entry as its own
// note, and (in the editor) a ⋯ menu: Open, Edit details, Delete. The pieces and CSS classes of the sections' look
// (views/sectionLook.ts) are reused for the frames; the headers have classes of their own (pn-logh, pn-entry), so a
// section header is never taken for an entry's. The same in Live Preview, Source mode (editor/sectionMarkers.ts) and
// Reading view (views/ReadingSections.ts).
// =====================================================================================================
import { setIcon } from 'obsidian';
import { shortDate } from './draw';

// the Log's header and its entries are items of the page's outline after the sections: the Log at level 1, its entries at
// level 2 (so the sections' frames end above the Log, and folding the Log hides every entry)
export const LOG_ID = 'pn-log';
export interface EntryInfo { date: string; kind: string; title: string; locked: boolean }

function bottoms(parent: HTMLElement, n: number) {
  let c = parent;
  for (let i = 0; i < n; i++) { c = c.createDiv({ cls: 'pn-sec-close' }); if (i === n - 1) c.addClass('is-inner'); }
}
const button = (el: HTMLElement, fn: (e: MouseEvent) => void) => {
  el.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); });
  el.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); fn(e); });
};
// the frame's top: the bottoms of the frames that end right above it (prev: the depth drawn right above)
function frameTop(d: HTMLElement, level: number, prev: number) {
  const closing = prev >= level ? prev - level + 1 : 0;
  if (closing) bottoms(d.createDiv({ cls: 'pn-sec-closes' }), closing); else d.addClass('is-open-above');
}

export interface LogHeaderSpec {
  prev: number; folded: boolean; reading: boolean; count: number; canAdd: boolean;
  onFold: (e: MouseEvent) => void;
  onAdd: (e: MouseEvent) => void;
}
export function logHeader(doc: Document, s: LogHeaderSpec): HTMLElement {
  const d = doc.createElement('div');
  d.className = ['pn-logh', s.reading ? 'pn-logh-rv' : '', s.folded ? 'is-folded' : ''].filter(Boolean).join(' ');
  d.dataset.prev = String(s.prev); d.dataset.count = String(s.count);
  frameTop(d, 1, s.prev);
  const row = d.createDiv({ cls: 'pn-ent-row pn-lv1' });
  const fold = row.createSpan({ cls: 'pn-sec-btn pn-logh-fold clickable-icon', attr: { 'aria-label': s.folded ? 'Unfold' : 'Fold' } });
  setIcon(fold, s.folded ? 'chevron-right' : 'chevron-down'); button(fold, s.onFold);
  row.createSpan({ cls: 'pn-logh-name', text: 'Log' });
  if (s.canAdd) { const add = row.createEl('button', { cls: 'pn-tbtn pn-logh-add', text: '+ Add progress note' }); button(add, s.onAdd); }
  if (!s.count) d.createDiv({ cls: 'pn-logh-empty pn-framed pn-d1', text: 'No progress notes yet.' });
  return d;
}

export interface EntryHeaderSpec {
  id: string; info: EntryInfo; prev: number; folded: boolean; reading: boolean;
  onFold: (e: MouseEvent) => void;
  onOpen: (e: MouseEvent) => void;
  onMenu?: (e: MouseEvent) => void;
  onClick?: (e: MouseEvent) => void;
}
export function entryHeader(doc: Document, s: EntryHeaderSpec): HTMLElement {
  const d = doc.createElement('div');
  d.className = ['pn-entry', s.reading ? 'pn-entry-rv' : '', 'pn-framed', 'pn-d1', s.folded ? 'is-folded' : '', s.info.locked ? 'is-locked' : ''].filter(Boolean).join(' ');
  d.dataset.id = s.id; d.dataset.prev = String(s.prev);
  frameTop(d, 2, s.prev);
  const row = d.createDiv({ cls: 'pn-ent-row pn-lv2' });
  const fold = row.createSpan({ cls: 'pn-sec-btn pn-entry-fold clickable-icon', attr: { 'aria-label': s.folded ? 'Unfold' : 'Fold' } });
  setIcon(fold, s.folded ? 'chevron-right' : 'chevron-down'); button(fold, s.onFold);
  row.createSpan({ cls: 'pn-entry-date', text: s.info.date ? `${shortDate(s.info.date)} ${s.info.date.slice(0, 4)}` : '—' });
  row.createSpan({ cls: 'pn-tag pn-entry-kind', text: s.info.kind || '—' });
  row.createSpan({ cls: 'pn-entry-title', text: s.info.title });
  if (s.info.locked) row.createSpan({ cls: 'pn-entry-lock', text: 'being edited in another tab' });
  const open = row.createSpan({ cls: 'pn-sec-btn pn-entry-open clickable-icon', attr: { 'aria-label': 'Open as its own note' } });
  setIcon(open, 'external-link'); button(open, s.onOpen);
  if (!s.reading && s.onMenu) { const more = row.createSpan({ cls: 'pn-sec-btn pn-entry-more clickable-icon', attr: { 'aria-label': 'Log entry menu' } }); setIcon(more, 'more-horizontal'); button(more, s.onMenu); }
  if (s.onClick) { const fn = s.onClick; d.addEventListener('mousedown', e => { e.preventDefault(); fn(e); }); }
  return d;
}
// an entry's own page while its text is being edited on its task's page (#326): read-only here, with this note
export function lockNote(doc: Document, task: string): HTMLElement {
  const d = doc.createElement('div'); d.className = 'pn-entry-locknote';
  d.createEl('strong', { text: 'Being edited in another tab: ' });
  d.appendText(`this entry's text has changes not saved yet on the page of ${task}, so it is read-only here until they are saved there (Ctrl+S, or closing that tab) or undone.`);
  return d;
}
