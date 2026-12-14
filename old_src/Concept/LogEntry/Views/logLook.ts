// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// LogEntry: how a task's Log looks: a "Log" header framed like a level 1 section, each entry framed under its own header (date, type, title: never part of the text). Reuses sectionLook's CSS classes; the headers have their own (pn-logh, pn-entry). Moved from views/logLook.ts.

// ==== GROUP: Log outline IDs and types ====
// What: the Log's outline ID and what an entry's header shows
// Kind: Definition (types, constants)
// Why grouped: shared by the editor and Reading view
// the Log's header and its entries are items of the page's outline after the sections: the Log at level 1, its entries at
// level 2 (so the sections' frames end above the Log, and folding the Log hides every entry)
export const LOG_ID = 'pn-log';
export interface EntryInfo { date: string; kind: string; title: string; locked: boolean }
// ==== END GROUP: Log outline IDs and types ====

// ==== GROUP: Frame helpers ====
// What: frame bottoms, the click-safe button, a frame's top
// Kind: Helpers (views)
// Why grouped: used by both headers below; copies of sectionLook's pieces
function bottoms(parent: HTMLElement, n: number) {
  let c = parent;
  for (let i = 0; i < n; i++) { c = c.createDiv({ cls: 'pn-sec-close' }); if (i === n - 1) c.addClass('is-inner'); }
}
const button = (el: HTMLElement, fn: (e: MouseEvent) => void) => {
  el.addEventListener('mousedown', e => { e.preventDefault(); e.stopPropagation(); });
  el.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); fn(e); });
};
function frameTop(d: HTMLElement, level: number, prev: number) {
  // the frame's top: the bottoms of the frames that end right above it (prev: the depth drawn right above)
  const closing = prev >= level ? prev - level + 1 : 0;
  if (closing) bottoms(d.createDiv({ cls: 'pn-sec-closes' }), closing); else d.addClass('is-open-above');
}
// ==== END GROUP: Frame helpers ====

// ==== GROUP: Log header ====
// What: the drawn "Log" header with "+ Add progress note"
// Kind: Views (page part)
// Why grouped: its spec type and its builder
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
// ==== END GROUP: Log header ====

// ==== GROUP: Entry header ====
// What: one log entry's header: fold, date, type, title, open, ⋯
// Kind: Views (page part)
// Why grouped: its spec type and its builder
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
// ==== END GROUP: Entry header ====
// ==== GROUP: Locked entry note ====
// What: the note shown on an entry's own page while it is edited elsewhere
// Kind: Views (page part)
// Why grouped: one small part
export function lockNote(doc: Document, task: string): HTMLElement {
  // an entry's own page while its text is being edited on its task's page: read-only here, with this note
  const d = doc.createElement('div'); d.className = 'pn-entry-locknote';
  d.createEl('strong', { text: 'Being edited in another tab: ' });
  d.appendText(`this entry's text has changes not saved yet on the page of ${task}, so it is read-only here until they are saved there (Ctrl+S, or closing that tab) or undone.`);
  return d;
}
// ==== END GROUP: Locked entry note ====
