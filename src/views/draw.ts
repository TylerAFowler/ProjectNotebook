// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type ProjectNotebook from '../ProjectNotebook';
import { LAST } from '../shared/constants';
import { moment, today } from '../shared/dates';
import type { Block } from './Block';

type PN = ProjectNotebook;
// on screen or within 400px of it (a hidden copy measures 0 high)
export function nearView(el: HTMLElement) {
  if (!el.isConnected) return false;
  const r = el.getBoundingClientRect(), h = el.ownerDocument.defaultView?.innerHeight || 0;
  return r.height > 0 && r.bottom > -400 && r.top < h + 400;
}

// ---------- small drawing helpers ----------
export function linkTo(P: PN, parent: HTMLElement, id: string | null | undefined, text?: string | null, cls = '') {
  if (!id || !P.exists(id)) {
    const inT = id && P.trash.has(id), s = parent.createSpan({ cls: 'pn-plain ' + cls, text: `${text || P.trashTitle(id!) || id || '?'}${inT ? ' (deleted)' : ''}` });
    if (inT) { const b = s.createEl('a', { cls: 'pn-restore', text: ' Restore' }); b.onclick = e => { e.preventDefault(); P.restoreId(id!); }; }
    return s;
  }
  const err = P.hasError(id);
  const a = parent.createEl('a', { cls: 'internal-link ' + cls + (err ? ' pn-bad' : ''), text: text ?? P.label(id), attr: { 'data-href': id } });
  a.onclick = e => { e.preventDefault(); P.openId(id, e.ctrlKey || e.metaKey); };
  if (err) parent.createSpan({ cls: 'pn-badval', text: ' ⚠ (property error)' });
  if (DRAW.arch === false && P.nameOf(id) && P.archived(id)) parent.createSpan({ cls: 'pn-sub pn-archlabel', text: ' (archived)' });
  return a;
}
// the state of the page being drawn (references show their target's state from where you are). null: no
// labels (the Archive page, and archived pages, where archived is the normal state)
export const DRAW = { arch: null as boolean | null };
export function linksTo(P: PN, parent: HTMLElement, ids: string[], empty = '—') { if (!ids.length) { parent.appendText(empty); return; } ids.forEach((id, i) => { if (i) parent.appendText(', '); linkTo(P, parent, id); }); }
export const fmtDate = (d: string | null | undefined) => d ? moment(d).format('ddd D MMM YYYY') : '';
export const shortDate = (d: string | null | undefined) => d ? moment(d).format('D MMM') : '';
// a value that cannot be read, shown as typed, in red with ⚠ (step 4c)
function badVal(parent: HTMLElement, shown: string) { return parent.createSpan({ cls: 'pn-badval', text: `⚠ ${shown}` }); }
// a value for a table cell or a facts bit: its text, or [shown, true] when it cannot be read
export type Val = string | [string, true];
export const valOf = (P: PN, id: string, k: string, fmt: (s: string) => string = s => s): Val => P.bad(id, k) ? [P.shown(id, k), true] : fmt(P.str(id, k) || '');
export function drawVal(parent: HTMLElement, v: Val) { if (Array.isArray(v)) badVal(parent, v[0]); else parent.appendText(v); }
export function btn(parent: HTMLElement, text: string, fn: (e: MouseEvent) => unknown, cls = '') { const b = parent.createEl('button', { text, cls }); b.onclick = e => { e.preventDefault(); e.stopPropagation(); fn(e); }; return b; }

// a table of notes: cols = header labels; rows = [{ id, cells: [ {id,text} | string ] }]
type LinkCell = { id: string; text?: string };
type Cell = string | undefined | LinkCell | { btn: string; fn: () => unknown } | [string, true];
export interface Row { id: string; cells: Cell[]; cls?: string }
export function drawTable(P: PN, el: HTMLElement, cols: string[], rows: Row[], part?: { shown: Set<string> }) {
  const tb = el.createEl('table', { cls: 'pn-ntable' });
  const hr = tb.createEl('thead').createEl('tr'); for (const c of cols) hr.createEl('th', { text: c });
  const bd = tb.createEl('tbody');
  for (const r of rows) {
    const tr = bd.createEl('tr'); if (r.id) { tr.dataset.id = r.id; part?.shown.add(r.id); }
    if (r.cls) tr.addClass(r.cls);
    for (const c of r.cells) {
      const td = tr.createEl('td');
      if (Array.isArray(c)) badVal(td, c[0]);
      else if (c && typeof c === 'object' && 'btn' in c && c.btn) btn(td, c.btn, c.fn, 'pn-tbtn');
      else if (c && typeof c === 'object') linkTo(P, td, (c as LinkCell).id, (c as LinkCell).text);
      else td.setText((c as string | undefined) ?? '');
    }
  }
  return tb;
}
// "Show archived" on a section rows whose state differs from the page's are hidden unless switched on
interface ArchSplit { ids: string[]; hidden: number; show: boolean }
export function archSplit(B: Block, key: string, ids: string[]): ArchSplit {
  const P = B.P, arch = B.pageArch(), show = !!B.showOther.get(key), same = ids.filter(x => !P.nameOf(x) || P.archived(x) === arch);
  return { ids: show ? ids : same, hidden: ids.length - same.length, show };
}
export function archSwitch(B: Block, key: string, el: HTMLElement, a: Omit<ArchSplit, 'ids'>) {
  if (!a.hidden) return;
  const lab = el.createDiv().createEl('label', { cls: 'pn-donesw pn-archsw' }), cb = lab.createEl('input', { type: 'checkbox' }); cb.checked = a.show;
  lab.appendText(` ${B.pageArch() ? 'Show active' : 'Show archived'} (${a.hidden})`); cb.onchange = () => { B.showOther.set(key, cb.checked); B.update(true); };
}
export function emptyHint(P: PN, el: HTMLElement, text: string, label?: string, fn?: () => unknown) { const d = el.createDiv({ cls: 'pn-empty' }); d.appendText(text + ' '); if (label) { const a = d.createEl('a', { text: label }); a.onclick = e => { e.preventDefault(); fn!(); }; } return d; }
// meetings newest first split by date: coming up (oldest first), past, and a group for dates that cannot be read
export function meetingGroups(P: PN, ms: string[], now: string) { const k = (m: string) => P.dateKey(m); return { up: ms.filter(m => k(m) !== LAST && k(m) >= now).reverse(), past: ms.filter(m => k(m) < now), bad: ms.filter(m => k(m) === LAST) }; }
export function projectRow(P: PN, p: string, area: string | null, related?: boolean): Row {
  const open = P.tasks().filter(t => P.containersOf(t).includes(p) && !P.isDone(t)), due = open.map(t => P.str(t, 'due') || '').filter(Boolean).sort()[0], na = P.nextAction(p);
  const cells: Cell[] = [{ id: p }, P.areasOf(p).filter(a => a !== area).map(a => P.titleOf(a)).join(', '), na ? { id: na.id } : '', String(open.length || ''), due ? shortDate(due) + (due < today() ? ' (overdue)' : '') : ''];
  if (area) cells.splice(1, 0, related ? 'related' : 'in this area');
  return { id: p, cells, cls: P.archived(p) ? 'is-archived' : '' };
}
// ---------- property errors: the bar on the note (step 4c; never dismissed, no pop-up) ----------
type PropErr = ReturnType<PN['propErrors']>[number];
export function drawPropErrors(P: PN, id: string, es: PropErr[], el: HTMLElement) {
  for (const e of es) {
    const d = el.createDiv({ cls: 'pn-properr' }); d.createEl('strong', { text: 'Property error: ' }); d.appendText(e.text);
    propErrorButtons(P, id, e, d.createDiv({ cls: 'pn-btnrow' }));
  }
}
export function propErrorButtons(P: PN, id: string, e: PropErr, el: HTMLElement) {
  btn(el, 'Open at line', () => P.openAtLine(id, e.prop), 'pn-tbtn');
  btn(el, 'Copy for help', () => P.copyForHelp(id), 'pn-tbtn');
  if (e.conv && e.prop) { const c = e.conv, k = e.prop; btn(el, c.label, () => P.convertProp(id, k, c.value), 'pn-tbtn mod-cta'); }
}
