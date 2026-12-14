// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type ProjectNotebook from '../ProjectNotebook';
import { LAST } from '../shared/constants';
import { moment, today } from '../shared/dates';
import type { Block } from './Block';

// ==== GROUP: Near view ====
// What: whether an element is on screen or close to it
// Kind: Helpers (views)
// Why grouped: used to skip drawing what is far away
export function nearView(el: HTMLElement) {
  // on screen or within 400px of it (a hidden copy measures 0 high)
  if (!el.isConnected) return false;
  const r = el.getBoundingClientRect(), h = el.ownerDocument.defaultView?.innerHeight || 0;
  return r.height > 0 && r.bottom > -400 && r.top < h + 400;
}
// ==== END GROUP: Near view ====

// ==== GROUP: Links and values ====
// What: links to notes, the page's draw state, dates, values that cannot be read, buttons
// Kind: Helpers (views)
// Why grouped: the small drawing helpers
export function linkTo(plugin: ProjectNotebook, parent: HTMLElement, id: string | null | undefined, text?: string | null, cls = '') {
  if (!id || !plugin.exists(id)) {
    const inT = id && plugin.trash.has(id), s = parent.createSpan({ cls: 'pn-plain ' + cls, text: `${text || plugin.trashTitle(id!) || id || '?'}${inT ? ' (deleted)' : ''}` });
    if (inT) { const b = s.createEl('a', { cls: 'pn-restore', text: ' Restore' }); b.onclick = e => { e.preventDefault(); plugin.restoreId(id!); }; }
    return s;
  }
  const err = plugin.hasError(id);
  // pn-held: a note the database holds is a note even with no file, so Obsidian's unresolved style is not applied
  const a = parent.createEl('a', { cls: 'internal-link ' + cls + (err ? ' pn-bad' : '') + (plugin.workingCopies.inDatabase(id) ? ' pn-held' : ''), text: text ?? plugin.label(id), attr: { 'data-href': id } });
  a.onclick = e => { e.preventDefault(); plugin.openId(id, e.ctrlKey || e.metaKey); };
  if (err) parent.createSpan({ cls: 'pn-badval', text: ' ⚠ (property error)' });
  else if (plugin.workingCopies.isBlocked(id)) parent.createSpan({ cls: 'pn-badval pn-wc-mark', text: ' ⚠ (not saved)' });
  if (DRAW.arch === false && plugin.nameOf(id) && plugin.archived(id)) parent.createSpan({ cls: 'pn-sub pn-archlabel', text: ' (archived)' });
  return a;
}
// the state of the page being drawn (references show their target's state from where you are). null: no
// labels (the Archive page, and archived pages, where archived is the normal state)
export const DRAW = { arch: null as boolean | null };
export function linksTo(plugin: ProjectNotebook, parent: HTMLElement, ids: string[], empty = '—') { if (!ids.length) { parent.appendText(empty); return; } ids.forEach((id, i) => { if (i) parent.appendText(', '); linkTo(plugin, parent, id); }); }
export const formatDate = (d: string | null | undefined) => d ? moment(d).format('ddd D MMM YYYY') : '';
export const shortDate = (d: string | null | undefined) => d ? moment(d).format('D MMM') : '';
function drawBadValue(parent: HTMLElement, shown: string) {
  // a value that cannot be read, shown as typed, in red with ⚠
  return parent.createSpan({ cls: 'pn-badval', text: `⚠ ${shown}` });
}
// a value for a table cell or a facts bit: its text, or [shown, true] when it cannot be read
export type DrawnValue = string | [string, true];
export const readValue = (plugin: ProjectNotebook, id: string, k: string, fmt: (s: string) => string = s => s): DrawnValue => plugin.bad(id, k) ? [plugin.shown(id, k), true] : fmt(plugin.text(id, k) || '');
export function drawValue(parent: HTMLElement, v: DrawnValue) { if (Array.isArray(v)) drawBadValue(parent, v[0]); else parent.appendText(v); }
export function addButton(parent: HTMLElement, text: string, fn: (e: MouseEvent) => unknown, cls = '') { const b = parent.createEl('button', { text, cls }); b.onclick = e => { e.preventDefault(); e.stopPropagation(); fn(e); }; return b; }
// ==== END GROUP: Links and values ====

// ==== GROUP: Tables, archive splits and rows ====
// What: the notes table, "Show archived", empty hints, meeting groups, project rows
// Kind: Helpers (views; Meeting and Project rows)
// Why grouped: table drawing and its row builders
// a table of notes: cols = header labels; rows = [{ id, cells: [ {id,text} | string ] }]
type LinkCell = { id: string; text?: string };
type Cell = string | undefined | LinkCell | { button: string; action: () => unknown } | [string, true];
export interface Row { id: string; cells: Cell[]; cls?: string }
export function drawTable(plugin: ProjectNotebook, el: HTMLElement, cols: string[], rows: Row[], part?: { shown: Set<string> }) {
  const tb = el.createEl('table', { cls: 'pn-ntable' });
  const hr = tb.createEl('thead').createEl('tr'); for (const c of cols) hr.createEl('th', { text: c });
  const bd = tb.createEl('tbody');
  for (const r of rows) {
    const tr = bd.createEl('tr'); if (r.id) { tr.dataset.id = r.id; part?.shown.add(r.id); }
    if (r.cls) tr.addClass(r.cls);
    for (const c of r.cells) {
      const td = tr.createEl('td');
      if (Array.isArray(c)) drawBadValue(td, c[0]);
      else if (c && typeof c === 'object' && 'button' in c && c.button) addButton(td, c.button, c.action, 'pn-tbtn');
      else if (c && typeof c === 'object') linkTo(plugin, td, (c as LinkCell).id, (c as LinkCell).text);
      else td.setText((c as string | undefined) ?? '');
    }
  }
  return tb;
}
// "Show archived" on a section rows whose state differs from the page's are hidden unless switched on
interface ArchiveSplit { ids: string[]; hidden: number; show: boolean }
export function archiveSplit(block: Block, key: string, ids: string[]): ArchiveSplit {
  const plugin = block.plugin, arch = block.pageArchived(), show = !!block.showOther.get(key), same = ids.filter(x => !plugin.nameOf(x) || plugin.archived(x) === arch);
  return { ids: show ? ids : same, hidden: ids.length - same.length, show };
}
export function archiveSwitch(block: Block, key: string, el: HTMLElement, a: Omit<ArchiveSplit, 'ids'>) {
  if (!a.hidden) return;
  const lab = el.createDiv().createEl('label', { cls: 'pn-donesw pn-archsw' }), cb = lab.createEl('input', { type: 'checkbox' }); cb.checked = a.show;
  lab.appendText(` ${block.pageArchived() ? 'Show active' : 'Show archived'} (${a.hidden})`); cb.onchange = () => { block.showOther.set(key, cb.checked); block.update(true); };
}
export function emptyHint(plugin: ProjectNotebook, el: HTMLElement, text: string, label?: string, fn?: () => unknown) { const d = el.createDiv({ cls: 'pn-empty' }); d.appendText(text + ' '); if (label) { const a = d.createEl('a', { text: label }); a.onclick = e => { e.preventDefault(); fn!(); }; } return d; }
// meetings newest first split by date: coming up (oldest first), past, and a group for dates that cannot be read
export function meetingGroups(plugin: ProjectNotebook, ms: string[], now: string) { const k = (m: string) => plugin.dateKey(m); return { up: ms.filter(m => k(m) !== LAST && k(m) >= now).reverse(), past: ms.filter(m => k(m) < now), bad: ms.filter(m => k(m) === LAST) }; }
export function projectRow(plugin: ProjectNotebook, p: string, area: string | null, related?: boolean): Row {
  const open = plugin.tasks().filter(t => plugin.containersOf(t).includes(p) && !plugin.isDone(t)), due = open.map(t => plugin.text(t, 'due') || '').filter(Boolean).sort()[0], na = plugin.nextAction(p);
  const cells: Cell[] = [{ id: p }, plugin.areasOf(p).filter(a => a !== area).map(a => plugin.titleOf(a)).join(', '), na ? { id: na.id } : '', String(open.length || ''), due ? shortDate(due) + (due < today() ? ' (overdue)' : '') : ''];
  if (area) cells.splice(1, 0, related ? 'related' : 'in this area');
  return { id: p, cells, cls: plugin.archived(p) ? 'is-archived' : '' };
}
// ==== END GROUP: Tables, archive splits and rows ====
// ==== GROUP: Property error bar ====
// What: the bar on a note and its buttons
// Kind: Views (page part)
// Why grouped: never dismissed, no pop-up
type PropertyError = ReturnType<ProjectNotebook['propErrors']>[number];
export function drawPropErrors(plugin: ProjectNotebook, id: string, es: PropertyError[], el: HTMLElement) {
  for (const e of es) {
    const d = el.createDiv({ cls: 'pn-properr' }); d.createEl('strong', { text: 'Property error: ' }); d.appendText(e.text);
    propErrorButtons(plugin, id, e, d.createDiv({ cls: 'pn-btnrow' }));
  }
}
export function propErrorButtons(plugin: ProjectNotebook, id: string, e: PropertyError, el: HTMLElement) {
  addButton(el, 'Open at line', () => plugin.openAtLine(id, e.prop), 'pn-tbtn');
  addButton(el, 'Copy for help', () => plugin.copyForHelp(id), 'pn-tbtn');
  if (e.conv && e.prop) { const c = e.conv, k = e.prop; addButton(el, c.label, () => plugin.convertProp(id, k, c.value), 'pn-tbtn mod-cta'); }
}
// ==== END GROUP: Property error bar ====
