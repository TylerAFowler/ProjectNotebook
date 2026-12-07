// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// =====================================================================================================
// Our note view: Obsidian's own note view with only the tab text changed
// =====================================================================================================
import { Notice, MarkdownRenderChild, MarkdownView, editorLivePreviewField, editorInfoField } from 'obsidian';
import type { App, TFile, View, WorkspaceLeaf, ViewStateResult } from 'obsidian';
import { StateField, StateEffect, RangeSetBuilder } from '@codemirror/state';
import type { EditorState } from '@codemirror/state';
import { Decoration, EditorView, ViewPlugin, WidgetType } from '@codemirror/view';
import type { DecorationSet, ViewUpdate } from '@codemirror/view';
import type { ObjectName } from './schema-types';
import type ProjectNotebook from './80-plugin';
import type { Rules } from './30-rules';
type Expectation = Rules['expectationsList'][number];
import { moment, norm, VIEW, KNOWLEDGE, KNOWLEDGE_LABEL, TYPE_LABEL, today, plural, cap, nearView, titleText, LAST } from './00-head';
import { TextPrompt, LogModal, TaskForm } from './70-forms';

type PN = ProjectNotebook;
// a view that may show a file (FileView and its kind; other views have none)
export type MaybeFileView = View & { file?: TFile | null };
// what the plugin keeps redrawing: the blocks and the task lists in them
export type LiveChild = Block | TaskList;
type TitleBoxEvent = Event & { target: HTMLElement };

export class TitledView extends MarkdownView {
  declare P: PN; declare _done: boolean;
  constructor(leaf: WorkspaceLeaf, P: PN) {
    super(leaf); this.P = P;
    // the header's title box and the inline title change the TITLE, not the file name (capture phase on our own
    // view's container). Only for notes with a `title`.
    // a cast, not `targetNode`: paste and cut are not UIEvents. Listened for on our container, so the target is a node
    const isTitleBox = (e: Event): e is TitleBoxEvent => { const n = e.target as Node | null; return n !== null && n.instanceOf(HTMLElement) && (n.classList.contains('view-header-title') || n.classList.contains('inline-title')); };
    const wants = () => this.file && P.fm(this.file.basename)?.title != null && !P.isViewPage(this.file.basename) && this.getMode() !== 'preview';
    const commit = async (el: HTMLElement) => { const t = el.innerText.replace(/\s+/g, ' ').trim(); const cur = this.getDisplayText(); if (t && t !== cur) { P.note('title-box', { id: this.file!.basename, t }); await P.changeTitle(this.file!.basename, t); } else el.innerText = cur; };
    this.containerEl.addEventListener('keydown', e => {
      if (!isTitleBox(e) || !wants()) return;
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); this._done = true; commit(e.target).then(() => { e.target.blur(); this._done = false; }); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); e.target.innerText = this.getDisplayText(); this._done = true; e.target.blur(); this._done = false; }
    }, true);
    this.containerEl.addEventListener('blur', e => { if (!isTitleBox(e) || !wants()) return; e.stopPropagation(); if (!this._done) commit(e.target); }, true);
    // a view's title is fixed, and Reading view is for reading: there the title boxes take no typing (also
    // from F2 to rename), and leaving one puts the title back before Obsidian's own handler could rename the file. Titles change
    // from the Edit form, the Change title command, or the title boxes in Editing view
    const fixed = () => this.file && (P.isViewPage(this.file.basename) || this.getMode() === 'preview');
    const MOVE = ['Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Shift', 'Control', 'Alt', 'Meta'];
    this.containerEl.addEventListener('keydown', e => {
      if (!isTitleBox(e) || !fixed() || MOVE.includes(e.key) || ((e.ctrlKey || e.metaKey) && ['c', 'a'].includes(e.key.toLowerCase()))) return;
      e.preventDefault(); e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') e.target.blur();
    }, true);
    for (const ev of ['beforeinput', 'paste', 'drop', 'cut']) this.containerEl.addEventListener(ev, e => { if (isTitleBox(e) && fixed()) { e.preventDefault(); e.stopPropagation(); } }, true);
    this.containerEl.addEventListener('blur', e => { if (!isTitleBox(e) || !fixed()) return; e.stopPropagation(); e.target.innerText = this.getDisplayText(); }, true);
  }
  async onLoadFile(file: TFile) { await super.onLoadFile(file); this.containerEl.toggleClass('pn-fixed-title', this.P.isViewPage(file.basename)); }
  getViewType() { return VIEW; }
  getDisplayText() { const id = this.file?.basename; return id && this.P.fm(id)?.title != null ? titleText(this.P.fm(id).title, id) : super.getDisplayText(); }
  async setState(state: unknown, result: ViewStateResult) { const swap = !!(state as { pnSwap?: boolean } | null)?.pnSwap; await super.setState(state, result); if (swap && result) result.history = false; }
}

// ---------- small drawing helpers ----------
function linkTo(P: PN, parent: HTMLElement, id: string | null | undefined, text?: string | null, cls = '') {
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
const DRAW = { arch: null as boolean | null };
function linksTo(P: PN, parent: HTMLElement, ids: string[], empty = '—') { if (!ids.length) { parent.appendText(empty); return; } ids.forEach((id, i) => { if (i) parent.appendText(', '); linkTo(P, parent, id); }); }
export const fmtDate = (d: string | null | undefined) => d ? moment(d).format('ddd D MMM YYYY') : '';
export const shortDate = (d: string | null | undefined) => d ? moment(d).format('D MMM') : '';
// a value that cannot be read, shown as typed, in red with ⚠ (step 4c)
function badVal(parent: HTMLElement, shown: string) { return parent.createSpan({ cls: 'pn-badval', text: `⚠ ${shown}` }); }
// a value for a table cell or a facts bit: its text, or [shown, true] when it cannot be read
type Val = string | [string, true];
const valOf = (P: PN, id: string, k: string, fmt: (s: string) => string = s => s): Val => P.bad(id, k) ? [P.shown(id, k), true] : fmt(P.str(id, k) || '');
function drawVal(parent: HTMLElement, v: Val) { if (Array.isArray(v)) badVal(parent, v[0]); else parent.appendText(v); }
export function btn(parent: HTMLElement, text: string, fn: (e: MouseEvent) => unknown, cls = '') { const b = parent.createEl('button', { text, cls }); b.onclick = e => { e.preventDefault(); e.stopPropagation(); fn(e); }; return b; }

// =====================================================================================================
// Step 11: what the plugin draws. An object's note holds one ```pn-view``` block and a fixed page one ```pn-page```
// block; the plugin draws everything into it from the type (a plugin update changes a page without rewriting it).
// A Block is a list of parts; each part works out a small spec and is redrawn only when the spec changes. Task lists
// are TaskList children with their own drill-down.
// =====================================================================================================
interface PartOpts { cls?: string; h3?: boolean; always?: boolean }
// a part's spec is any JSON-able value; it is drawn again only when it changes
interface Part<S = unknown> { wrap: HTMLDivElement; h: HTMLElement | null; body: HTMLDivElement; spec: () => S | null | undefined; draw(s: S, el: HTMLDivElement, part: Part<S>): void; sig: string | null; shown: Set<string>; opts: PartOpts }
// the filters of a fixed page (each page uses some)
interface PageState { q?: string; area?: string; scope?: string; kind?: string; home?: string; arch: boolean }
export class Block extends MarkdownRenderChild {
  declare P: PN; declare app: App; declare mode: 'view' | 'page'; declare cfg: Record<string, unknown>; declare id: string; declare parts: Part[];
  declare lists: { tl: TaskList; wrap: HTMLDivElement; opts: { hideEmpty?: boolean } }[]; declare showOther: Map<string, boolean>;
  declare root: HTMLDivElement; declare io: IntersectionObserver; declare dirty: boolean; declare state: PageState;
  constructor(P: PN, el: HTMLElement, sourcePath: string, mode: 'view' | 'page', cfg?: Record<string, unknown> | null) { super(el); this.P = P; this.app = P.app; this.mode = mode; this.cfg = cfg || {}; this.id = sourcePath.split('/').pop()!.replace(/\.md$/, ''); this.parts = []; this.lists = []; this.showOther = new Map(); }
  // the page's state: an object's own; a view is active, apart from the Archive page
  pageArch() { return this.mode === 'view' ? this.P.archived(this.id) : this.P.pageKeyOf(this.id) === 'archive'; }
  onload() {
    const P = this.P; P.live.add(this);
    this.root = this.containerEl.createDiv({ cls: 'pn-block' }); this.root.dataset.id = this.id;
    try { (this.mode === 'page' ? PageLayouts : ViewLayouts)(this); } catch (e) { console.error(e); this.root.createDiv({ cls: 'pn-err', text: 'This page could not be drawn: ' + (e as Error).message }); }
    this.io = new IntersectionObserver(es => { if (this.dirty && es.some(e => e.isIntersecting)) this.update(); }, { rootMargin: '400px' });
    this.io.observe(this.root); this.register(() => this.io.disconnect());
    this.update(true);
  }
  onunload() { this.P.live.delete(this); }
  stateKey(): string | null { return null; }
  // a part: a heading (optional) and a body redrawn from its spec
  part<S>(heading: string | null, spec: () => S | null | undefined, draw: (s: S, el: HTMLDivElement, part: Part<S>) => void, opts: PartOpts = {}) {
    const wrap = this.root.createDiv({ cls: 'pn-part' + (opts.cls ? ' ' + opts.cls : '') });
    const h = heading ? wrap.createEl(opts.h3 ? 'h3' : 'h2', { cls: 'pn-h', text: heading }) : null;
    const body = wrap.createDiv(); const p: Part<S> = { wrap, h, body, spec, draw, sig: null, shown: new Set(), opts }; this.parts.push(p as Part); return p;
  }
  list(heading: string | null, cfg: ListCfg, opts: { hideEmpty?: boolean } = {}) {
    const wrap = this.root.createDiv({ cls: 'pn-part' });
    if (heading) wrap.createEl('h2', { cls: 'pn-h', text: heading });
    const tl = new TaskList(this.P, wrap.createDiv(), cfg, this.id);
    if (opts.hideEmpty) tl.parentBlock = () => wrap.toggle(!!tl.rowCount || !!tl.stack.length);
    this.addChild(tl); this.lists.push({ tl, wrap, opts }); return tl;
  }
  update(force?: boolean) {
    if (!force && !nearView(this.root)) { this.dirty = true; return; }
    this.dirty = false;
    if (this.mode === 'view' && !this.P.exists(this.id)) return;
    DRAW.arch = this.pageArch() ? null : false;
    // a note whose properties cannot be read shows only its property error bar (nothing is read from it)
    const broken = this.mode === 'view' && this.P.store.broken.has(this.id);
    for (const l of this.lists) l.wrap.toggle(!broken && (!l.opts.hideEmpty || !!l.tl.rowCount || !!l.tl.stack.length));
    for (const p of this.parts) {
      if (broken && !p.opts.always) { p.wrap.hide(); p.sig = null; continue; }
      let s: unknown; try { s = p.spec(); } catch (e) { console.error(e); s = { err: (e as Error).message }; }
      if (s === null || s === undefined) { p.wrap.hide(); p.sig = null; continue; }
      p.wrap.show();
      const sig = JSON.stringify(s); if (sig === p.sig) continue; p.sig = sig;
      p.body.empty(); p.shown = new Set();
      if ((s as { err?: string }).err) { p.body.createDiv({ cls: 'pn-err', text: (s as { err: string }).err }); continue; }
      try { p.draw(s, p.body, p); } catch (e) { console.error(e); p.body.createDiv({ cls: 'pn-err', text: (e as Error).message }); }
    }
    DRAW.arch = null;
  }
  wouldShow(id: string): boolean { return this.parts.some(p => p.shown.has(id)) || this.lists.some(l => l.tl.wouldShow(id)); }
}

// a table of notes: cols = header labels; rows = [{ id, cells: [ {id,text} | string ] }]
type LinkCell = { id: string; text?: string };
type Cell = string | undefined | LinkCell | { btn: string; fn: () => unknown } | [string, true];
interface Row { id: string; cells: Cell[]; cls?: string }
function drawTable(P: PN, el: HTMLElement, cols: string[], rows: Row[], part?: { shown: Set<string> }) {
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
function archSplit(B: Block, key: string, ids: string[]): ArchSplit {
  const P = B.P, arch = B.pageArch(), show = !!B.showOther.get(key), same = ids.filter(x => !P.nameOf(x) || P.archived(x) === arch);
  return { ids: show ? ids : same, hidden: ids.length - same.length, show };
}
function archSwitch(B: Block, key: string, el: HTMLElement, a: Omit<ArchSplit, 'ids'>) {
  if (!a.hidden) return;
  const lab = el.createDiv().createEl('label', { cls: 'pn-donesw pn-archsw' }), cb = lab.createEl('input', { type: 'checkbox' }); cb.checked = a.show;
  lab.appendText(` ${B.pageArch() ? 'Show active' : 'Show archived'} (${a.hidden})`); cb.onchange = () => { B.showOther.set(key, cb.checked); B.update(true); };
}
function emptyHint(P: PN, el: HTMLElement, text: string, label?: string, fn?: () => unknown) { const d = el.createDiv({ cls: 'pn-empty' }); d.appendText(text + ' '); if (label) { const a = d.createEl('a', { text: label }); a.onclick = e => { e.preventDefault(); fn!(); }; } return d; }

// ---------- the object pages ----------
function ViewLayouts(B: Block) {
  const P = B.P, id = B.id, name = P.nameOf(id);
  if (!name) { B.root.createDiv({ cls: 'pn-err', text: 'This block belongs on a Project Notebook note.' }); return; }
  // property errors first (never dismissed)
  B.part(null, () => { const es = P.propErrors(id); return es.length ? es : null; }, (es, el) => drawPropErrors(P, id, es, el), { cls: 'pn-errbar', always: true });
  // the line under the title: where it is, the facts, the actions (every type)
  B.part(null, () => factsSpec(P, id), (s, el) => drawFacts(P, id, s, el), { cls: 'pn-facts' });
  if (name === 'Task') { B.list('Subtasks', { list: 'subtasks' }); return; }
  if (name === 'Project') {
    B.part(null, () => projectTop(P, id), (s, el) => drawProjectTop(P, id, s, el), { cls: 'pn-nextbox' });
    B.list('Tasks', { list: 'home' });
    meetingsPart(B, id); knowledgePart(B, id);
    B.part('People', () => ({ inv: P.store.targets('ProjectPerson', id), rel: P.relatedPeople(id) }), (s, el) => { const a = el.createDiv(); a.createSpan({ cls: 'pn-k', text: 'Involved: ' }); linksTo(P, a, s.inv, 'nobody yet'); btn(a, '+ Add person', () => P.pickPeople(id)); const b = el.createDiv(); b.createSpan({ cls: 'pn-k', text: 'Related: ' }); linksTo(P, b, s.rel, 'nobody'); });
    B.list('Related work', { list: 'related', show: 'open' }, { hideEmpty: true });
    return;
  }
  if (name === 'Area') {
    // its projects, and the projects that name it as a related area, marked "related"
    B.part('Projects', () => { const own = P.projectsIn(id, true), rel = P.relatedProjectsIn(id).filter(p => !own.includes(p)), a = archSplit(B, 'projects', [...own, ...rel]); return { a, rows: a.ids.map(p => projectRow(P, p, id, rel.includes(p))) }; }, (s, el, part) => { if (!s.rows.length) emptyHint(P, el, 'No projects in this area yet.', '+ New project', () => P.openNewForm('Project', { areas: [id] })); else drawTable(P, el, ['Project', 'How', 'Also in', 'Next action', 'Open tasks', 'Next due'], s.rows, part); archSwitch(B, 'projects', el, s.a); btn(el, '+ New project', () => P.openNewForm('Project', { areas: [id] }), 'pn-add'); });
    B.list('Routine work', { list: 'home' });
    meetingsPart(B, id); knowledgePart(B, id);
    B.list('Related work', { list: 'related', show: 'open' }, { hideEmpty: true });
    return;
  }
  if (name === 'Meeting') {
    B.part('Attendance', () => ({ rows: P.attendance(id).map((a): [string, string, string] => [a.person, P.label(a.person), a.status]), locked: P.isMeetingLocked(id) }), (s, el) => {
      const tb = el.createEl('table', { cls: 'pn-ntable' });
      for (const [pid, , st] of s.rows) {
        const tr = tb.createEl('tr'); linkTo(P, tr.createEl('td'), pid); tr.createEl('td', { text: st });
        const td = tr.createEl('td');
        if (st !== 'absent') btn(td, 'Mark absent', () => P.setAttendance(id, pid, 'absent'), 'pn-tbtn'); else btn(td, 'Was there', () => P.setAttendance(id, pid, 'invited'), 'pn-tbtn');
        btn(td, 'Remove', () => P.setAttendance(id, pid, 'remove'), 'pn-tbtn');
      }
      if (!s.rows.length) el.createDiv({ cls: 'pn-empty', text: 'Nobody invited yet.' });
      const row = el.createDiv({ cls: 'pn-btnrow' });
      btn(row, '+ Invite', () => P.pickPerson(`Invite to ${P.titleOf(id)}`, pid => P.setAttendance(id, pid, 'invited')));
      btn(row, '+ Add someone who came (extra)', () => P.pickPerson(`Who came to ${P.titleOf(id)} without an invitation?`, pid => P.setAttendance(id, pid, 'extra')));
      if (s.locked && P.str(id, 'date')) row.createSpan({ cls: 'pn-sub', text: ` The record opens on ${fmtDate(P.str(id, 'date'))}.` });
    });
    B.list('Action items', { list: 'meeting', show: 'all' });
    return;
  }
  if (name === 'Person') {
    B.list('Open tasks they own', { list: 'personOwns', show: 'open' });
    B.list('Tasks to tell them about', { list: 'personNotify', show: 'open' }, { hideEmpty: true });
    B.part('Meetings', () => { const all = P.byDateDesc(P.store.sources('Attendance', id).filter(m => P.attended(m).includes(id))), a = archSplit(B, 'meetings', all), ms = a.ids.slice(0, 20); return all.length ? { a, rows: ms.map(m => ({ id: m, cells: [valOf(P, m, 'date', fmtDate), { id: m }] })) } : null; }, (s, el, part) => { if (s.rows.length) drawTable(P, el, ['Date', 'Meeting'], s.rows, part); archSwitch(B, 'meetings', el, s.a); });
    B.part('Projects', () => { const inv = P.store.sources('ProjectPerson', id), seen = new Set<string>(); for (const t of P.tasks()) if (!P.isDone(t) && (P.ownersOf(t).includes(id) || P.notifyOf(t).includes(id))) for (const h of P.containersOf(t)) seen.add(h); const all = P.byTitle([...new Set([...inv, ...seen])].filter(h => P.nameOf(h) === 'Project')), a = archSplit(B, 'projects', all); return all.length ? { a, rows: a.ids.map((p): Row => ({ id: p, cells: [{ id: p }, inv.includes(p) ? 'involved' : 'seen through tasks'] })) } : null; }, (s, el, part) => { if (s.rows.length) drawTable(P, el, ['Project', 'How'], s.rows, part); archSwitch(B, 'projects', el, s.a); });
    return;
  }
  // knowledge items: the facts line is all
}
function meetingsPart(B: Block, host: string) {
  const P = B.P;
  B.part('Meetings', () => { const a = archSplit(B, 'meetings', P.meetingsOf(host)), ms = a.ids, now = today(), g = meetingGroups(P, ms, now); return { a, up: g.up, past: g.past.slice(0, 10), more: Math.max(0, g.past.length - 10), bad: g.bad }; }, (s, el, part) => {
    const row = (m: string): Row => ({ id: m, cells: [valOf(P, m, 'date', fmtDate), { id: m }, String(P.store.sources('TaskFromMeeting', m).filter(t => !P.isDone(t)).length || '')] });
    if (!s.up.length && !s.past.length && !s.bad.length) emptyHint(P, el, 'No meetings yet.', '+ New meeting', () => P.openNewForm('Meeting', { homes: [host] }));
    if (s.up.length) { el.createDiv({ cls: 'pn-ngroup', text: 'Coming up' }); drawTable(P, el, ['Date', 'Meeting', 'Open action items'], s.up.map(row), part); }
    if (s.past.length) { el.createDiv({ cls: 'pn-ngroup', text: 'Past' }); drawTable(P, el, ['Date', 'Meeting', 'Open action items'], s.past.map(row), part); if (s.more) el.createDiv({ cls: 'pn-sub', text: `and ${s.more} older (Meetings page)` }); }
    if (s.bad.length) { el.createDiv({ cls: 'pn-ngroup', text: "Date can't be read" }); drawTable(P, el, ['Date', 'Meeting', 'Open action items'], s.bad.map(row), part); }
    archSwitch(B, 'meetings', el, s.a);
    if (s.up.length || s.past.length || s.bad.length) btn(el, '+ New meeting', () => P.openNewForm('Meeting', { homes: [host] }), 'pn-add');
  });
}
// meetings newest first split by date: coming up (oldest first), past, and a group for dates that cannot be read
function meetingGroups(P: PN, ms: string[], now: string) { const k = (m: string) => P.dateKey(m); return { up: ms.filter(m => k(m) !== LAST && k(m) >= now).reverse(), past: ms.filter(m => k(m) < now), bad: ms.filter(m => k(m) === LAST) }; }
function knowledgePart(B: Block, host: string) {
  const P = B.P;
  B.part('Knowledge', () => { const k = P.knowledgeOf(host), a = archSplit(B, 'knowledge', k.items), r = archSplit(B, 'knowledge', k.related); return { a: { hidden: a.hidden + r.hidden, show: a.show }, items: a.ids, rel: r.ids }; }, (s, el, part) => {
    if (!s.items.length && !s.rel.length) emptyHint(P, el, 'No knowledge yet.');
    if (s.items.length) { const ul = el.createEl('ul'); for (const i of s.items) { const li = ul.createEl('li'); linkTo(P, li, i); li.createSpan({ cls: 'pn-sub', text: ' ' + KNOWLEDGE_LABEL[P.nameOf(i)!] }); part.shown.add(i); } }
    if (s.rel.length) { el.createDiv({ cls: 'pn-ngroup', text: 'Related knowledge' }); const ul = el.createEl('ul'); for (const i of s.rel) { const li = ul.createEl('li'); linkTo(P, li, i); li.createSpan({ cls: 'pn-sub', text: ' ' + KNOWLEDGE_LABEL[P.nameOf(i)!] + ' · related' }); part.shown.add(i); } }
    archSwitch(B, 'knowledge', el, s.a);
    btn(el, '+ Add knowledge', e => P.knowledgeMenu(e, { homes: [host] }), 'pn-add');
  });
}
function projectRow(P: PN, p: string, area: string | null, related?: boolean): Row {
  const open = P.tasks().filter(t => P.containersOf(t).includes(p) && !P.isDone(t)), due = open.map(t => P.str(t, 'due') || '').filter(Boolean).sort()[0], na = P.nextAction(p);
  const cells: Cell[] = [{ id: p }, P.areasOf(p).filter(a => a !== area).map(a => P.titleOf(a)).join(', '), na ? { id: na.id } : '', String(open.length || ''), due ? shortDate(due) + (due < today() ? ' (overdue)' : '') : ''];
  if (area) cells.splice(1, 0, related ? 'related' : 'in this area');
  return { id: p, cells, cls: P.archived(p) ? 'is-archived' : '' };
}
function projectTop(P: PN, id: string) { const na = P.nextAction(id); return { na: na ? [na.id, P.titleOf(na.id), na.picked] as [string, string, boolean] : null, left: valOf(P, id, 'left_off'), leftOn: valOf(P, id, 'left_off_on', shortDate), arch: P.archived(id) }; }
function drawProjectTop(P: PN, id: string, s: ReturnType<typeof projectTop>, el: HTMLElement) {
  const a = el.createDiv(); a.createSpan({ cls: 'pn-k', text: 'Next action: ' });
  if (s.na) { linkTo(P, a, s.na[0], s.na[1]); a.createSpan({ cls: 'pn-sub', text: s.na[2] ? '  (picked)' : '  (worked out from the order)' }); } else a.appendText('nothing open');
  btn(a, s.na?.[2] ? 'Change or clear' : 'Pick', () => P.pickNextAction(id), 'pn-tbtn');
  const b = el.createDiv(); b.createSpan({ cls: 'pn-k', text: 'Where I left off: ' });
  if (s.left) drawVal(b, s.left); else b.appendText('—'); if (s.leftOn) { const sp = b.createSpan({ cls: 'pn-sub', text: '  (' }); drawVal(sp, s.leftOn); sp.appendText(')'); }
  if (!s.arch && !Array.isArray(s.left)) btn(b, 'Write', () => new TextPrompt(P, `Where I left off: ${P.titleOf(id)}`, s.left as string, v => P.writeLeftOff(id, v)).open(), 'pn-tbtn');
}
// ---------- property errors: the bar on the note (step 4c; never dismissed, no pop-up) ----------
type PropErr = ReturnType<PN['propErrors']>[number];
export function drawPropErrors(P: PN, id: string, es: PropErr[], el: HTMLElement) {
  for (const e of es) {
    const d = el.createDiv({ cls: 'pn-properr' }); d.createEl('strong', { text: 'Property error: ' }); d.appendText(e.text);
    propErrorButtons(P, id, e, d.createDiv({ cls: 'pn-btnrow' }));
  }
}
function propErrorButtons(P: PN, id: string, e: PropErr, el: HTMLElement) {
  btn(el, 'Open at line', () => P.openAtLine(id, e.prop), 'pn-tbtn');
  btn(el, 'Copy for help', () => P.copyForHelp(id), 'pn-tbtn');
  if (e.conv && e.prop) { const c = e.conv, k = e.prop; btn(el, c.label, () => P.convertProp(id, k, c.value), 'pn-tbtn mod-cta'); }
}
// the facts line for every type, plus the actions
interface Facts {
  n: ObjectName | null; arch: boolean; own: boolean; holders?: string[]; homes?: string[]; derived?: boolean; anc?: string[]; gone?: [string, string];
  owners?: string[]; notify?: string[]; related?: string[]; meeting?: string | null; count?: string; pos?: string; sb?: string | null; status?: string;
  due?: Val; wait?: [string, string] | null; rel?: [string | null, string][]; areas?: string[]; relAreas?: string[]; scope?: Val; started?: Val;
  startedSet?: boolean; date?: Val; time?: Val; locked?: boolean; you?: boolean; bits?: Val[]; for?: string[]; url?: Val; path?: Val; rev?: Val;
}
function factsSpec(P: PN, id: string) {
  const n = P.nameOf(id), s: Facts = { n, arch: P.archived(id), own: P.ownMark(id) };
  if (s.arch && !s.own) s.holders = P.parentsOf(id);
  if (n === 'Task') {
    const homes = P.containersOf(id), pe = P.store.outEdges('SubtaskOf', id)[0];
    s.homes = homes; s.derived = !P.parentOf(id) && !P.store.targets('TaskIn', id).length && homes.length > 0; s.anc = P.ancestors(id).reverse();
    if (pe && !P.exists(pe.to)) s.gone = [pe.to!, P.titleOf(pe.to!, pe.text)];
    s.owners = P.ownersOf(id); s.notify = P.notifyOf(id); s.related = P.store.targets('RelatedTo', id);
    s.meeting = P.store.target('TaskFromMeeting', id); const c = P.counts(id); s.count = c.total ? `${c.done}/${c.total} subtasks done` : '';
    const pos = P.positions(id); s.pos = pos.map(x => `step ${x.n} of ${x.of}${pos.length > 1 ? ' in ' + P.titleOf(x.owner) : ''}`).join(' · ');
    s.sb = P.splitOrBlock(id); s.status = !P.doneKnown(id) ? `⚠ done: ${P.shown(id, 'done')}` : P.bad(id, 'status') ? `⚠ ${P.shown(id, 'status')}` : P.isDone(id) ? (P.str(id, 'status') === 'cancelled' ? 'cancelled' : 'done') : P.str(id, 'status') || 'open';
    s.due = valOf(P, id, 'due', fmtDate); s.wait = P.waitLabel(id); s.rel = P.store.outEdges('RelatedTo', id).filter(e => !P.exists(e.to)).map(e => [e.to, e.text]);
  } else if (n === 'Project') { s.areas = P.areasOf(id); s.relAreas = P.relatedAreasOf(id); s.scope = P.bad(id, 'scope') ? [P.shown(id, 'scope'), true] : P.str(id, 'scope') || 'work'; s.startedSet = !!P.str(id, 'started') || P.bad(id, 'started'); s.started = s.startedSet ? valOf(P, id, 'started', fmtDate) : P.bad(id, 'created') ? '' : fmtDate((P.str(id, 'created') || '').slice(0, 10)); }
  else if (n === 'Meeting') { s.date = valOf(P, id, 'date', fmtDate); s.time = valOf(P, id, 'time'); s.homes = P.ownParentsOf(id); s.related = P.store.targets('RelatedTo', id); s.locked = P.isMeetingLocked(id) && !P.bad(id, 'date'); }
  else if (n === 'Person') { s.you = P.isYou(id); s.bits = ['role', 'org', 'email', 'phone'].map(k => valOf(P, id, k)).filter(v => v !== ''); }
  else if ((KNOWLEDGE as readonly unknown[]).includes(n)) { s.homes = P.ownParentsOf(id); s.for = P.store.targets('KnowledgeFor', id); s.url = valOf(P, id, 'url'); s.path = valOf(P, id, 'path'); s.rev = valOf(P, id, 'last_reviewed', fmtDate); }
  return s;
}
function drawFacts(P: PN, id: string, s: Facts, box: HTMLElement) {
  const n = s.n, line = box.createDiv({ cls: 'pn-crumbs' }), meta = box.createDiv({ cls: 'pn-pagemeta' });
  const bit = (label: string | null, fn: (sp: HTMLSpanElement) => void) => { const sp = meta.createSpan({ cls: 'pn-bit' }); if (label) sp.createSpan({ cls: 'pn-k', text: label + ' ' }); fn(sp); };
  line.createSpan({ cls: 'pn-type', text: cap(TYPE_LABEL[n!]!) });
  if (s.arch) { const t = line.createSpan({ cls: 'pn-tag is-archived', text: 'archived' }); if (s.holders) t.setAttr('title', `Archived because ${s.holders.map(h => P.titleOf(h)).join(', ')} ${s.holders.length === 1 ? 'is' : 'are'} archived`); }
  if (n === 'Task') {
    if (s.homes!.length) { line.appendText(' in '); s.homes!.forEach((h, i) => { if (i) line.appendText(', '); linkTo(P, line, h); }); if (s.derived) line.createSpan({ cls: 'pn-sub', text: ' (from the meeting)' }); }
    for (const a of s.anc!) { line.appendText(' › '); linkTo(P, line, a); }
    if (s.gone) { line.appendText(' › '); linkTo(P, line, s.gone[0], s.gone[1]); }
    if (!s.homes!.length && !s.gone) line.createSpan({ cls: 'pn-sub', text: ' · no project or area (Warnings)' });
    bit('Status:', sp => sp.appendText(s.status!)); bit('Owners:', sp => linksTo(P, sp, s.owners!, 'nobody'));
    if (s.notify!.length) bit('Notify when done:', sp => linksTo(P, sp, s.notify!));
    if (s.meeting) bit('From:', sp => linkTo(P, sp, s.meeting));
    if (s.related!.length || s.rel!.length) bit('Related to:', sp => { linksTo(P, sp, s.related!, ''); for (const [x, t] of s.rel!) { sp.appendText(' '); linkTo(P, sp, x, t); } });
    if (s.due) bit('Due:', sp => drawVal(sp, s.due!));
    if (s.sb) bit(null, sp => sp.appendText(s.sb === 'block' ? 'blocks the parent' : 'split of the work'));
    if (s.wait) bit(null, sp => sp.createSpan({ cls: 'pn-tag ' + (s.wait![0] === 'blocked by' ? 'is-blocked' : 'is-wait'), text: s.wait!.join(' ') }));
    if (s.count) bit(null, sp => sp.appendText(s.count!)); if (s.pos) bit(null, sp => sp.appendText(s.pos!));
  }
  if (n === 'Project') { bit('Areas:', sp => linksTo(P, sp, s.areas!, 'none')); if (s.relAreas!.length) bit('Related areas:', sp => linksTo(P, sp, s.relAreas!)); bit('Scope:', sp => drawVal(sp, s.scope!)); bit('Started:', sp => { drawVal(sp, s.started!); if (!s.startedSet) sp.appendText(' (created)'); }); }
  if (n === 'Meeting') { bit(null, sp => { drawVal(sp, s.date!); if (s.time) { sp.appendText(' '); drawVal(sp, s.time); } }); bit('In:', sp => linksTo(P, sp, s.homes!, 'no project or area')); if (s.related!.length) bit('Related to:', sp => linksTo(P, sp, s.related!)); bit(null, sp => sp.appendText(s.locked ? 'planned (record opens on the day)' : 'held')); }
  if (n === 'Person') { if (s.you) bit(null, sp => sp.createSpan({ cls: 'pn-tag', text: 'You' })); if (s.bits!.length) bit(null, sp => s.bits!.forEach((b, i) => { if (i) sp.appendText(' · '); drawVal(sp, b); })); }
  if ((KNOWLEDGE as readonly unknown[]).includes(n)) {
    bit('In:', sp => linksTo(P, sp, s.homes!, 'no project or area'));
    if (s.for!.length) bit('Related to:', sp => linksTo(P, sp, s.for!));
    const url = s.url, path = s.path;
    if (Array.isArray(url)) bit(null, sp => drawVal(sp, url)); else if (url) bit(null, sp => { const a = sp.createEl('a', { cls: 'external-link', text: url, href: url }); a.target = '_blank'; });
    if (Array.isArray(path)) bit('Path:', sp => drawVal(sp, path)); else if (path) bit('Path:', sp => { sp.createEl('code', { text: path }); btn(sp, 'Copy', async () => { await navigator.clipboard.writeText(path); new Notice('Path copied'); }, 'pn-tbtn'); });
    if (s.rev) bit('Last reviewed:', sp => drawVal(sp, s.rev!));
  }
  // archived: read-only for our actions, so no Edit or progress note; Restore instead. Making new things inside it and
  // links stay (links to archived things are free; a new part is archived at once)
  const act = box.createDiv({ cls: 'pn-pageacts' });
  if (s.arch) btn(act, 'Restore…', () => P.restore(id), 'mod-cta'); else btn(act, '✎ Edit', () => P.openEdit(id));
  if (n === 'Task') { btn(act, '+ Subtask', () => new TaskForm(P, { parent: id }).open()); if (!s.arch) btn(act, 'Progress note', () => new LogModal(P, id).open()); btn(act, 'Move under…', () => P.pickParent(id)); btn(act, 'Related to…', () => P.pickRelated(id)); }
  if (n === 'Project' || n === 'Area') { btn(act, '+ Task', () => new TaskForm(P, { homes: [id] }).open()); btn(act, '+ Meeting', () => P.openNewForm('Meeting', { homes: [id] })); if (n === 'Area') btn(act, '+ Project', () => P.openNewForm('Project', { areas: [id] })); btn(act, '+ Knowledge', e => P.knowledgeMenu(e, { homes: [id] })); }
  if (n === 'Meeting') btn(act, '+ Action item', () => new TaskForm(P, { meeting: id }).open());
  if (n === 'Person' && !s.you) btn(act, '+ Task for them', () => new TaskForm(P, { owners: [id] }).open());
  if ((KNOWLEDGE as readonly unknown[]).includes(n)) btn(act, 'Related to…', () => P.pickKnowledgeFor(id));
  btn(act, '⋯', e => P.objectMenu(id, e));
}

// ---------- the fixed pages (views: never archived) ----------
// a filter bar with "Include archive" (the archive check box of a view)
function includeArchive(B: Block, bar: HTMLElement) { const lab = bar.createEl('label', { cls: 'pn-donesw' }), cb = lab.createEl('input', { type: 'checkbox' }); lab.appendText(' Include archive'); cb.onchange = () => { B.state.arch = cb.checked; B.update(true); }; }
function PageLayouts(B: Block) {
  const P = B.P, key = P.pageKeyOf(B.id);
  if (key === 'home') {
    B.part(null, () => (P.settings.setupDone ? null : { setup: true }), (s, el) => emptyHint(P, el, 'Project Notebook is not set up yet.', 'Set it up', () => P.openSetup()));
    B.part('Work projects', () => { const ps = P.containers(['Project']).filter(p => P.isWorkProject(p)); return { rows: ps.map((p): Row => { const na = P.nextAction(p), lo = valOf(P, p, 'left_off'), on = P.str(p, 'left_off_on'); return { id: p, cells: [{ id: p }, na ? { id: na.id } : '—', Array.isArray(lo) ? lo : lo ? `${lo}${on ? ' (' + shortDate(on) + ')' : ''}` : ''] }; }) }; }, (s, el, part) => { if (!s.rows.length) emptyHint(P, el, 'No projects yet.', '+ New project', () => P.openNewForm('Project', {})); else drawTable(P, el, ['Project', 'Next action', 'Where I left off'], s.rows, part); });
    B.list('Mine', { list: 'mine', show: 'open', empty: 'Nothing here yet.' });
    B.list('Waiting on others', { list: 'waiting', show: 'open' }, { hideEmpty: true });
    B.list('Others waiting on me', { list: 'waitingOnMe', show: 'open' }, { hideEmpty: true });
    B.part('Upcoming meetings', () => { const now = today(), work = (m: string) => { const hs = P.ownParentsOf(m); return !hs.length || hs.some(h => P.isWorkProject(h)); }, ms = P.ofName('Meeting').filter(m => (P.str(m, 'date') || '') >= now && work(m)).sort((a, b) => P.str(a, 'date')!.localeCompare(P.str(b, 'date')!)).slice(0, 10); return { rows: ms.map((m): Row => ({ id: m, cells: [fmtDate(P.str(m, 'date')) + (P.str(m, 'time') ? ' ' + P.str(m, 'time') : ''), { id: m }, P.ownParentsOf(m).map(h => P.titleOf(h)).join(', ')] })) }; }, (s, el, part) => { if (!s.rows.length) emptyHint(P, el, 'No meetings coming up.', '+ New meeting', () => P.openNewForm('Meeting', {})); else drawTable(P, el, ['When', 'Meeting', 'Projects and areas'], s.rows, part); });
    B.part(null, () => ({ n: P.rules.warningsCount() }), (s, el) => { const d = el.createDiv({ cls: 'pn-warnlink' }); const pg = P.page('warnings'); d.appendText('Warnings: '); if (pg) linkTo(P, d, pg, plural(s.n, 'thing') + ' to sort'); else d.appendText(String(s.n)); });
    return;
  }
  if (key === 'warnings') {
    B.part(null, () => ({ n: P.rules.warningsCount(), muted: (P.settings.muted || []).length, hanging: !!P.settings.hangingOff }), (s, el) => { if (!s.n) el.createDiv({ cls: 'pn-empty', text: 'No warnings.' }); if (s.hanging) el.createDiv({ cls: 'pn-sub', text: 'Hanging items are switched off in the settings.' }); if (s.muted) el.createDiv({ cls: 'pn-sub', text: `${plural(s.muted, 'check')} switched off in the settings.` }); });
    // Errors first: Constraints found broken in the vault, never dismissed (step 4c: property errors)
    B.part('Property errors', () => { const ids = P.rules.propertyErrors(); return ids.length ? { rows: P.byTitle(ids).map(x => ({ id: x, type: P.isLinkNote(x) ? 'link' : cap(TYPE_LABEL[P.nameOf(x)!] || 'note'), errs: P.propErrors(x) })) } : null; }, (s, el, part) => {
      el.createDiv({ cls: 'pn-sub', text: 'A value typed in the properties (YAML) was read as a different type than the notebook needs, or the properties could not be read at all. Editing a value in the Properties box saves it correctly. These stay listed until fixed.' });
      const tb = el.createEl('table', { cls: 'pn-ntable' }), hr = tb.createEl('thead').createEl('tr'); for (const c of ['Item', 'Type', 'Problem', 'Action']) hr.createEl('th', { text: c });
      const bd = tb.createEl('tbody');
      for (const r of s.rows) for (const [i, e] of r.errs.entries()) {
        const tr = bd.createEl('tr'); tr.dataset.id = r.id; part.shown.add(r.id);
        const td = tr.createEl('td'); if (!i) linkTo(P, td, r.id, P.store.broken.has(r.id) ? r.id : null);
        tr.createEl('td', { text: i ? '' : r.type });
        const pd = tr.createEl('td'); pd.createEl('strong', { text: 'Property error: ' }); pd.appendText(e.text);
        propErrorButtons(P, r.id, e, tr.createEl('td'));
      }
    });
    B.list('Tasks with no project or area', { list: 'noHome', show: 'open' }, { hideEmpty: true });
    B.list('Tasks with no owner', { list: 'noOwner', show: 'open' }, { hideEmpty: true });
    for (const rule of ['E-project-in-area', 'E-knowledge-has-home', 'E-meeting-has-home', 'E-series-has-home', 'E-issue-has-home', 'E-requirement-has-home', 'E-unique-title']) {
      const r = P.rules.byId(rule) as Expectation | undefined; if (!r) continue; // the Warnings sections are expectations
      B.part(r.label, () => { const sec = P.rules.warnings().find(x => x.rule === rule); if (!sec || !sec.ids.length) return null; return { rows: P.byTitle(sec.ids).map((x): Row => ({ id: x, cells: [{ id: x }, cap(TYPE_LABEL[P.nameOf(x)!]!), { btn: 'Leave it as it is', fn: () => { P.rules.addException(rule, x); P.store.v++; P.bump(); } }] })) }; }, (s, el, part) => drawTable(P, el, ['Item', 'Type', 'Action'], s.rows, part));
    }
    return;
  }
  if (key === 'projects') {
    B.state = { q: '', area: '', scope: '', arch: false };
    const bar = B.root.createDiv({ cls: 'pn-topbar' });
    btn(bar, '+ New project', () => P.openNewForm('Project', { fromAll: true }), 'pn-add');
    const fi = bar.createEl('input', { type: 'text', cls: 'pn-filter', attr: { placeholder: 'Filter projects' } }); fi.oninput = () => { B.state.q = fi.value; B.update(true); };
    const ar = bar.createEl('select', { cls: 'dropdown' }); const fillAreas = () => { const cur = ar.value; ar.empty(); ar.createEl('option', { text: 'Every area', value: '' }); ar.createEl('option', { text: 'No area', value: '-' }); for (const a of P.containers(['Area'])) ar.createEl('option', { text: P.titleOf(a), value: a }); ar.value = cur; }; fillAreas(); ar.onfocus = fillAreas; ar.onchange = () => { B.state.area = ar.value; B.update(true); };
    const sc = bar.createEl('select', { cls: 'dropdown' }); for (const [v, t] of [['', 'Work and personal'], ['work', 'Work'], ['personal', 'Personal']]) sc.createEl('option', { text: t, value: v }); sc.onchange = () => { B.state.scope = sc.value; B.update(true); };
    includeArchive(B, bar);
    B.part(null, () => { const st = B.state, q = norm(st.q); const ps = P.containers(['Project'], st.arch).filter(p => (!q || (!P.bad(p, 'title') && norm(P.titleOf(p)).includes(q))) && (!st.scope || (!P.bad(p, 'scope') && (P.str(p, 'scope') || 'work') === st.scope)) && (!st.area || (st.area === '-' ? !P.areasOf(p).length : P.areasOf(p).includes(st.area)))); return { rows: ps.map(p => { const r = projectRow(P, p, null); r.cells.splice(2, 0, P.bad(p, 'scope') ? [P.shown(p, 'scope'), true] : P.str(p, 'scope') || 'work'); return r; }), any: P.ofName('Project', true).length }; }, (s, el, part) => { if (!s.rows.length) emptyHint(P, el, s.any ? 'Nothing matches.' : 'No projects yet.'); else drawTable(P, el, ['Project', 'Areas', 'Scope', 'Next action', 'Open tasks', 'Next due'], s.rows, part); });
    return;
  }
  if (key === 'meetings') {
    B.state = { q: '', arch: false };
    const bar = B.root.createDiv({ cls: 'pn-topbar' }); btn(bar, '+ New meeting', () => P.openNewForm('Meeting', { fromAll: true }), 'pn-add');
    const fi = bar.createEl('input', { type: 'text', cls: 'pn-filter', attr: { placeholder: 'Filter meetings' } }); fi.oninput = () => { B.state.q = fi.value; B.update(true); };
    includeArchive(B, bar);
    B.part(null, () => { const q = norm(B.state.q), now = today(), where = (m: string) => P.ownParentsOf(m).map(h => P.titleOf(h)).join(', '); const ms = P.byDateDesc(P.ofName('Meeting', B.state.arch).filter(m => !q || norm(P.titleOf(m) + ' ' + where(m) + ' ' + (P.str(m, 'date') || '')).includes(q))); const row = (m: string): Row => ({ id: m, cells: [valOf(P, m, 'date', fmtDate), { id: m }, where(m), String(P.store.sources('TaskFromMeeting', m).filter(t => !P.isDone(t)).length || '')] }); const g = meetingGroups(P, ms, now); return { up: g.up.map(row), past: g.past.map(row), bad: g.bad.map(row), any: P.ofName('Meeting', true).length }; }, (s, el, part) => { const cols = ['Date', 'Meeting', 'Projects and areas', 'Open action items']; if (!s.up.length && !s.past.length && !s.bad.length) emptyHint(P, el, s.any ? 'Nothing matches.' : 'No meetings yet.'); if (s.up.length) { el.createDiv({ cls: 'pn-ngroup', text: 'Coming up' }); drawTable(P, el, cols, s.up, part); } if (s.past.length) { el.createDiv({ cls: 'pn-ngroup', text: 'Past' }); drawTable(P, el, cols, s.past, part); } if (s.bad.length) { el.createDiv({ cls: 'pn-ngroup', text: "Date can't be read" }); drawTable(P, el, cols, s.bad, part); } });
    return;
  }
  if (key === 'people') {
    B.state = { arch: false };
    const bar = B.root.createDiv({ cls: 'pn-topbar' }); btn(bar, '+ New person', () => P.openNewForm('Person', {}), 'pn-add'); includeArchive(B, bar);
    B.part(null, () => { const owns = new Map<string, number>(), notif = new Map<string, number>(), inc = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) || 0) + 1); for (const t of P.tasks()) { if (P.isDone(t) || P.archived(t)) continue; for (const p of P.ownersOf(t)) inc(owns, p); for (const p of P.notifyOf(t)) inc(notif, p); } return { rows: P.people(B.state.arch).map((p): Row => ({ id: p, cells: [{ id: p, text: P.isYou(p) ? `${P.titleOf(p)} (You)` : P.titleOf(p) }, [P.str(p, 'role'), P.str(p, 'org')].filter(Boolean).join(', '), String(owns.get(p) || ''), String(notif.get(p) || '')], cls: P.archived(p) ? 'is-archived' : '' })) }; }, (s, el, part) => { if (!s.rows.length) emptyHint(P, el, 'No people yet.', '+ New person', () => P.openNewForm('Person', {})); else drawTable(P, el, ['Person', 'Role', 'Open tasks they own', 'Open tasks to tell them about'], s.rows, part); });
    return;
  }
  if (key === 'knowledge') {
    // Knowledge: a view of all knowledge, a table with filters
    B.state = { q: '', kind: '', home: '', arch: false };
    const bar = B.root.createDiv({ cls: 'pn-topbar' });
    btn(bar, '+ Add knowledge', e => P.knowledgeMenu(e, { fromAll: true }), 'pn-add');
    const fi = bar.createEl('input', { type: 'text', cls: 'pn-filter', attr: { placeholder: 'Filter knowledge' } }); fi.oninput = () => { B.state.q = fi.value; B.update(true); };
    const kd = bar.createEl('select', { cls: 'dropdown' }); kd.createEl('option', { text: 'Every kind', value: '' }); for (const k of KNOWLEDGE) kd.createEl('option', { text: KNOWLEDGE_LABEL[k], value: k }); kd.onchange = () => { B.state.kind = kd.value; B.update(true); };
    const hd = bar.createEl('select', { cls: 'dropdown' }); const fill = () => { const cur = hd.value; hd.empty(); hd.createEl('option', { text: 'Every project and area', value: '' }); hd.createEl('option', { text: 'No project or area', value: '-' }); for (const h of P.containers(['Project', 'Area'])) hd.createEl('option', { text: P.titleOf(h), value: h }); hd.value = cur; }; fill(); hd.onfocus = fill; hd.onchange = () => { B.state.home = hd.value; B.update(true); };
    includeArchive(B, bar);
    B.part(null, () => { const st = B.state, q = norm(st.q); const ks = P.knowledgeAll(st.arch).filter(k => (!q || norm(P.titleOf(k)).includes(q)) && (!st.kind || P.nameOf(k) === st.kind) && (!st.home || (st.home === '-' ? !P.ownParentsOf(k).length : [...P.ownParentsOf(k), ...P.store.targets('KnowledgeFor', k)].includes(st.home)))); return { rows: ks.map((k): Row => ({ id: k, cells: [{ id: k }, KNOWLEDGE_LABEL[P.nameOf(k)!], P.ownParentsOf(k).map(h => P.titleOf(h)).join(', '), P.store.targets('KnowledgeFor', k).map(h => P.titleOf(h)).join(', ')], cls: P.archived(k) ? 'is-archived' : '' })), any: P.knowledgeAll(true).length }; }, (s, el, part) => { if (!s.rows.length) emptyHint(P, el, s.any ? 'Nothing matches.' : 'No knowledge yet.'); else drawTable(P, el, ['Item', 'Kind', 'Projects and areas', 'Related to'], s.rows, part); });
    return;
  }
  if (key === 'archive') {
    B.part(null, () => { const ids = P.store.sources('ArchivedIn', 'Archive'); const by: Record<string, string[]> = {}; for (const x of ids) { const n = P.nameOf(x)!; (by[n] = by[n] || []).push(x); } return { groups: Object.entries(by).map(([n, xs]): [string, string[]] => [n, P.byTitle(xs)]) }; }, (s, el, part) => { if (!s.groups.length) { el.createDiv({ cls: 'pn-empty', text: 'Nothing is archived. Archive a project, area, person or knowledge item from its ⋯ menu.' }); return; } el.createDiv({ cls: 'pn-sub', text: 'What was archived on its own. Things archived because all their parents are archived are shown under those parents.' }); for (const [n, xs] of s.groups) { el.createDiv({ cls: 'pn-ngroup', text: n === 'Person' ? 'People' : cap(TYPE_LABEL[n]!) + 's' }); drawTable(P, el, ['Item', 'Action'], xs.map((x): Row => ({ id: x, cells: [{ id: x }, { btn: 'Restore…', fn: () => P.restore(x) }] })), part); } });
    return;
  }
  B.root.createDiv({ cls: 'pn-err', text: `Unknown page "${key}".` });
}

// =====================================================================================================
// The task list, by ID. Lists: home (a project's or area's top-level tasks), subtasks, meeting,
// personOwns, personNotify, related, mine, waiting, waitingOnMe, noHome, noOwner.
// =====================================================================================================
export interface ListCfg { list: string; name?: string; show?: string; empty?: string }
// a piece the list shows: [key, signature, build]; it is built again only when the signature changes
type Wanted = [key: string, sig: string, build: () => HTMLElement];
interface Built { sig: string; el: HTMLElement }
interface RowOpts { list: string; host: string | null; drilled: boolean; full: string[] | null }
interface RowSpec {
  id: string; title: string; done: boolean; kids: number; step: boolean; arrows: boolean; status: string; num?: number; count?: string; next?: string;
  ctx?: [string, boolean, boolean?]; restore?: string; proj?: string; arch?: boolean; owners?: [string, boolean]; block?: boolean; notify?: string;
  wait?: string; blocked?: boolean; due?: [string, boolean, true?]; na?: boolean; err?: boolean;
}
export class TaskList extends MarkdownRenderChild {
  declare P: PN; declare app: App; declare cfg: ListCfg; declare host: string | null; declare list: string; declare name: string; declare show: string;
  declare root: HTMLDivElement; declare rowEls: Map<string, Built>; declare rowsBox: HTMLDivElement | null; declare stack: string[]; declare rowCount: number;
  declare local: { stack: string[]; showDone: Map<string, boolean> }; declare leaf: WorkspaceLeaf | null; declare leafPath: string | null; declare showOther: boolean;
  declare stats: { updates: number; built: number; reused: number; removed: number; ms: number }; declare io: IntersectionObserver; declare dirty: boolean;
  declare unloaded: boolean; declare parentBlock?: () => void; declare rowIds?: Set<string>; declare headStore?: Map<string, Built>; declare tailStore?: Map<string, Built>;
  constructor(P: PN, el: HTMLElement, cfg: ListCfg, hostId: string | null) {
    super(el); this.P = P; this.app = P.app; this.cfg = cfg; this.host = hostId || null;
    this.list = cfg.list; this.name = cfg.name || cfg.list;
    this.show = cfg.show || (['home', 'subtasks', 'meeting'].includes(cfg.list) ? 'all' : 'open');
    this.root = el.createDiv({ cls: 'pn-tasklist' }); this.root.dataset.list = this.list;
    this.rowEls = new Map(); this.rowsBox = null; this.stack = []; this.rowCount = 0;
    this.local = { stack: [], showDone: new Map() }; this.leaf = null; this.leafPath = null; this.showOther = false;
    this.stats = { updates: 0, built: 0, reused: 0, removed: 0, ms: 0 };
  }
  onload() {
    this.P.live.add(this);
    this.registerDomEvent(this.root, 'pointerdown', () => { if (this.findLeaf()) this.update(); }, { capture: true });
    this.io = new IntersectionObserver(es => { if (this.dirty && es.some(e => e.isIntersecting)) this.update(); }, { rootMargin: '400px' });
    this.io.observe(this.root); this.register(() => this.io.disconnect());
    this.update(true);
    let n = 0; const wait = () => { if (this.unloaded) return; if (this.root.isConnected) { if (this.findLeaf()) this.update(); return; } if (++n < 120) window.requestAnimationFrame(wait); };
    window.requestAnimationFrame(wait);
  }
  onunload() { this.unloaded = true; this.P.live.delete(this); }
  findLeaf() {
    if (!this.root.isConnected) return false;
    let found = null as WorkspaceLeaf | null; this.app.workspace.iterateAllLeaves(l => { if (!found && l.view?.containerEl?.contains(this.root)) found = l; });
    const path = (found?.view as MaybeFileView | undefined)?.file?.path || null;
    if (found === this.leaf && path === this.leafPath) return false;
    this.leaf = found; this.leafPath = path; return true;
  }
  wouldShow(id: string): boolean { const lv = this.levelId(); return lv ? this.P.parentOf(id) === lv : this.rowIds?.has(id) || (this.P.inList(id, this.list, this.host) && !this.P.archived(id)); }
  stateKey(): string | null { return this.leaf && this.leafPath ? `${this.P.leafId(this.leaf)}|${this.leafPath}|${this.host || ''}#${this.name}` : null; }
  getStack() { const k = this.stateKey(); return (k ? this.P.drill.get(k) : this.local.stack) || []; }
  setStack(s: string[]) { const k = this.stateKey(); if (k) { if (s.length) this.P.drill.set(k, s); else this.P.drill.delete(k); } else this.local.stack = s; this.refreshSame(); this.root.firstElementChild?.scrollIntoView({ block: 'nearest' }); }
  levelId() { return this.stack.length ? this.stack[this.stack.length - 1]! : ''; }
  getShowDone(level: string) { const k = this.stateKey(), v = k ? this.P.showDone.get(k + '|' + level) : this.local.showDone.get(level); return v === undefined ? this.show !== 'open' : v; }
  setShowDone(level: string, on: boolean) { const k = this.stateKey(); if (k) this.P.showDone.set(k + '|' + level, on); else this.local.showDone.set(level, on); this.refreshSame(); }
  refreshSame() { const k = this.stateKey(); this.update(true); if (k) this.P.updateLive(c => c !== this && c.stateKey?.() === k); }
  update(force?: boolean) {
    if (!force && !nearView(this.root)) { this.dirty = true; this.P.stats.skipped = (this.P.stats.skipped || 0) + 1; return; }
    this.dirty = false;
    const t0 = performance.now(); let m: { head: Wanted[]; rows: Wanted[]; tail: Wanted[] };
    try { m = this.compute(); } catch (e) { console.error(e); m = { head: [['err', 'err:' + (e as Error).message, () => createDiv({ cls: 'pn-err', text: 'Task list failed: ' + (e as Error).message })]], rows: [], tail: [] }; }
    this.patch(m);
    this.stats.updates++; this.stats.ms = performance.now() - t0; this.P.stats.updates++; this.P.stats.computeMs += this.stats.ms;
    this.parentBlock?.();
  }
  place(parent: HTMLElement, wanted: Wanted[], store: Map<string, Built>, firstAnchor: HTMLElement | null) {
    const S = this.stats, G = this.P.stats; let prev: HTMLElement | null = firstAnchor; const keep = new Set<string>();
    for (const [key, sig, build] of wanted) {
      keep.add(key); let cur = store.get(key);
      if (!cur || cur.sig !== sig) { const el = build(); if (cur) cur.el.replaceWith(el); cur = { sig, el }; store.set(key, cur); S.built++; G.built++; } else { S.reused++; G.reused++; }
      const at = prev ? prev.nextSibling : parent.firstChild; if (at !== cur.el) parent.insertBefore(cur.el, at); prev = cur.el;
    }
    for (const [key, cur] of [...store]) if (!keep.has(key)) { cur.el.remove(); store.delete(key); S.removed++; G.removed++; }
    return prev;
  }
  patch(m: { head: Wanted[]; rows: Wanted[]; tail: Wanted[] }) {
    if (!this.rowsBox) this.rowsBox = this.root.createDiv({ cls: 'pn-rows' });
    const headStore = this.headStore || (this.headStore = new Map()), tailStore = this.tailStore || (this.tailStore = new Map());
    const lastHead = this.place(this.root, m.head, headStore, null);
    const at = lastHead ? lastHead.nextSibling : this.root.firstChild; if (at !== this.rowsBox) this.root.insertBefore(this.rowsBox, at);
    this.place(this.rowsBox, m.rows, this.rowEls, null);
    this.place(this.root, m.tail, tailStore, this.rowsBox);
  }
  compute() {
    const P = this.P, list = this.list, host = this.host && P.exists(this.host) ? this.host : null;
    const stack = this.stack = this.getStack().filter(s => P.exists(s));
    const level = stack.length ? stack[stack.length - 1]! : null;
    const isHomeList = list === 'home' && host, barFor = level || (list === 'subtasks' && host) || (isHomeList ? host : null);
    const finished = barFor ? this.getShowDone(level || '') : null;
    // a task whose done cannot be read is left out where the list filters on done, and shown where it shows everything
    const showOk = (t: string) => !P.doneKnown(t) ? (barFor ? !!finished : this.show === 'all') : barFor ? (finished || !P.isDone(t)) : (this.show === 'all' || (this.show === 'open' ? !P.isDone(t) : P.isDone(t)));
    const head: Wanted[] = [], tail: Wanted[] = [];
    let rows: string[] | undefined;
    if (stack.length) {
      const rootText = host ? P.titleOf(host) : `All: ${this.name}`, items = stack.map(s => P.titleOf(s));
      head.push(['crumb', JSON.stringify([rootText, items, stack]), () => {
        const bc = createDiv({ cls: 'pn-breadcrumb' }); const r = bc.createEl('a', { text: rootText }); r.onclick = () => this.setStack([]);
        items.forEach((t, i) => { bc.appendText(' › '); const a = bc.createEl(i === items.length - 1 ? 'span' : 'a', { text: t }); if (i < items.length - 1) a.onclick = () => this.setStack(stack.slice(0, i + 1)); });
        return bc;
      }]);
    }
    if (level) rows = P.children(level).filter(showOk);
    else if (list === 'subtasks' && host) rows = P.children(host).filter(showOk);
    else if (isHomeList) rows = P.topTasksOf(host!).filter(showOk);
    // a list shows things in the page's own state; "Show archived" (or "Show active") brings the rest
    const pageArch = !!host && !!P.nameOf(host) && P.archived(host);
    let hidden = 0;
    if (rows) { const same = rows.filter(t => P.archived(t) === pageArch); hidden = rows.length - same.length; if (!this.showOther) rows = same; }
    else {
      // one rule in every list; a task whose parent is in the list shows under it, not again
      const inl = P.tasks().filter(t => P.inList(t, list, host) && showOk(t) && !P.archived(t));
      const inSet = new Set(inl); rows = P.sortList(inl.filter(t => { const p = P.parentOf(t); return !(p && inSet.has(p)); }), false);
    }
    const ordered = barFor ? P.isOrdered(barFor) : false;
    if (barFor) {
      const lv = level || '', c = P.isTask(barFor) ? P.counts(barFor) : (() => { const l = P.topTasksOf(barFor); return { done: l.filter(x => P.isDone(x)).length, total: l.length }; })();
      head.push(['bar', JSON.stringify([barFor, c.done, c.total, ordered, finished]), () => {
        const hdr = createDiv({ cls: 'pn-levelbar' }); hdr.createSpan({ text: `${c.done}/${c.total} done` });
        const sw = hdr.createEl('label', { cls: 'pn-ordsw' }); const cb = sw.createEl('input', { type: 'checkbox' }); cb.checked = ordered; sw.appendText(' In order'); cb.onchange = () => P.setOrdered(barFor, cb.checked);
        const dw = hdr.createEl('label', { cls: 'pn-donesw' }); const dc = dw.createEl('input', { type: 'checkbox' }); dc.checked = finished!; dw.appendText(' Show finished'); dc.onchange = () => this.setShowDone(lv, dc.checked);
        return hdr;
      }]);
    }
    const addText = level ? `+ Add subtask to ${P.titleOf(level)}` : list === 'subtasks' ? '+ Add subtask' : list === 'meeting' ? '+ Add action item' : ['home', 'mine', 'noHome'].includes(list) ? '+ Add task' : null;
    const stepParent = level || (list === 'subtasks' ? host : null);
    head.push(['top', JSON.stringify([addText, level, host, stepParent]), () => {
      const top = createDiv({ cls: 'pn-topbar' });
      if (addText) btn(top, addText, () => new TaskForm(P, level ? { parent: level } : P.contextOf(host!)).open(), 'pn-add');
      if (stepParent) {
        // a one-line shortcut on the same create code as the form
        const si = top.createEl('input', { type: 'text', cls: 'pn-stepbox', attr: { placeholder: 'Add a step: type and press Enter' } });
        si.onkeydown = async e => { if (e.key === 'Enter' && si.value.trim()) { e.preventDefault(); const t = si.value.trim(); si.value = ''; try { const id = await P.createTask({ title: t, parent: stepParent, kind: 'step', owners: P.stepOwner(stepParent) }); if (id) P.afterCreate(id); else si.value = t; } catch (err) { si.value = t; new Notice('Not done: ' + (err as Error).message); } } };
      }
      return top;
    }]);
    const out: Wanted[] = [], full = ordered ? (P.isTask(barFor as string) ? P.children(barFor as string) : P.topTasksOf(barFor as string)) : null, o: RowOpts = { list, host, drilled: !!level, full };
    for (const t of rows) { const s = this.rowSpec(t, o); out.push([t, JSON.stringify(s), () => this.buildRow(s)]); }
    this.rowCount = rows.length; this.rowIds = new Set(rows);
    if (!rows.length) { const t = level ? 'No subtasks here.' : this.cfg.empty || 'No tasks.'; tail.push(['empty', t, () => createDiv({ cls: 'pn-empty', text: t })]); }
    if (hidden) tail.push(['arch', JSON.stringify([hidden, this.showOther, pageArch]), () => {
      const lab = createEl('label', { cls: 'pn-donesw pn-archsw' }), cb = lab.createEl('input', { type: 'checkbox' }); cb.checked = this.showOther;
      lab.appendText(` ${pageArch ? 'Show active' : 'Show archived'} (${hidden})`); cb.onchange = () => { this.showOther = cb.checked; this.update(true); };
      return lab;
    }]);
    return { head, rows: out, tail };
  }
  rowSpec(t: string, o: RowOpts) {
    const P = this.P, fm = P.fm(t), kids = P.children(t), done = kids.filter(k => P.isDone(k)).length;
    const s: RowSpec = { id: t, title: P.titleOf(t), done: P.isDone(t), kids: kids.length, step: fm.kind === 'step', arrows: !!o.full, status: P.str(t, 'status') || '' };
    if (P.hasError(t)) s.err = true;
    if (o.full) s.num = o.full.indexOf(t) + 1;
    if (kids.length) s.count = `${done}/${kids.length}`;
    const nx = P.nextStep(t); if (nx && !s.done) s.next = P.titleOf(nx);
    const pe = P.store.outEdges('SubtaskOf', t)[0];
    if (pe && !P.exists(pe.to)) { const inT = P.trash.has(pe.to!); s.ctx = [`↑ ${P.titleOf(pe.to!, pe.text)}${inT ? ' (deleted)' : ''}`, false, true]; if (inT) s.restore = pe.to!; }
    else if (!o.drilled && o.list !== 'subtasks') { const p = P.parentOf(t); if (p) s.ctx = [`↑ ${P.titleOf(p)}${P.isDone(p) ? ' (done)' : ''}`, false]; }
    const homes = P.containersOf(t).filter(h => !(o.list === 'home' && o.host === h));
    if (homes.length && !o.drilled && o.list !== 'subtasks') s.proj = homes.map(h => P.titleOf(h)).join(', ');
    if (P.archived(t) && !(o.host && P.nameOf(o.host) && P.archived(o.host))) s.arch = true; // no "(active)" label
    const ow = P.ownersOf(t), you = P.you();
    if (ow.length && !(ow.length === 1 && ow[0] === you)) s.owners = [ow.map(x => P.label(x)).join(', '), false];
    else if (!ow.length) s.owners = ['no owner', true];
    if (P.splitOrBlock(t) === 'block') s.block = true;
    const nt = P.notifyOf(t); if (nt.length) s.notify = '👤 ' + nt.map(x => P.label(x)).join(', ');
    const wl = P.waitLabel(t); if (wl) { s.wait = `${wl[0]} ${wl[1]}`; s.blocked = wl[0] === 'blocked by'; }
    const due = P.str(t, 'due'); if (P.bad(t, 'due')) s.due = [`⚠ ${P.shown(t, 'due')}`, false, true]; else if (due) s.due = [shortDate(due), due < today() && !s.done];
    if (o.host && P.nameOf(o.host) === 'Project' && P.nextAction(o.host)?.id === t) s.na = true;
    return s;
  }
  buildRow(s: RowSpec) {
    const P = this.P, id = s.id;
    const r = createDiv({ cls: 'pn-row' + (s.done ? ' is-done' : '') + (s.kids ? ' has-kids' : '') + (s.step ? ' is-step' : '') }); r.dataset.id = id;
    const ch = r.createSpan({ cls: 'pn-chev' + (s.kids ? '' : ' is-empty'), text: s.kids ? '›' : '' });
    if (s.kids) { ch.setAttr('aria-label', 'Show its subtasks'); ch.onclick = () => this.setStack([...this.stack, id]); }
    if (s.num) r.createSpan({ cls: 'pn-ordnum', text: String(s.num) });
    const cb = r.createEl('input', { type: 'checkbox', cls: 'task-list-item-checkbox' }); cb.checked = s.done;
    cb.onclick = ev => { ev.preventDefault(); if (P.exists(id)) P.requestDone(id, !P.isDone(id)); };
    const a = r.createEl('a', { cls: 'internal-link pn-title' + (s.err ? ' pn-bad' : ''), text: s.title, attr: { 'data-href': id } }); a.onclick = ev => { ev.preventDefault(); P.openId(id, ev.ctrlKey || ev.metaKey); };
    if (s.err) r.createSpan({ cls: 'pn-badval', text: '⚠ (property error)' });
    if (s.na) r.createSpan({ cls: 'pn-tag is-next', text: 'next action' });
    if (s.count) r.createSpan({ cls: 'pn-count', text: s.count });
    if (s.next) r.createSpan({ cls: 'pn-next', text: `next: ${s.next}` });
    if (s.ctx) { const c = r.createSpan({ cls: 'pn-ctx' + (s.ctx[1] ? ' is-bad' : '') + (s.ctx[2] ? ' pn-plain' : ''), text: s.ctx[0] }); if (s.restore) { const b = c.createEl('a', { cls: 'pn-restore', text: ' Restore' }); b.onclick = e => { e.preventDefault(); P.restoreId(s.restore!); }; } }
    if (s.proj) r.createSpan({ cls: 'pn-proj', text: s.proj });
    if (s.arch) r.createSpan({ cls: 'pn-sub pn-archlabel', text: '(archived)' });
    if (s.owners) r.createSpan({ cls: 'pn-owners' + (s.owners[1] ? ' is-none' : ''), text: s.owners[0] });
    if (s.block) r.createSpan({ cls: 'pn-tag is-block', text: 'blocks' });
    if (s.notify) r.createSpan({ cls: 'pn-people', text: s.notify });
    if (s.wait) r.createSpan({ cls: 'pn-tag ' + (s.blocked ? 'is-blocked' : 'is-wait'), text: s.wait });
    if (s.due) r.createSpan({ cls: 'pn-due' + (s.due[1] ? ' is-overdue' : '') + (s.due[2] ? ' pn-badval' : ''), text: s.due[0] });
    const sel = r.createEl('select', { cls: 'dropdown pn-status', attr: { 'aria-label': 'Status' } });
    for (const x of ['—', ...P.settings.statuses]) sel.createEl('option', { text: x, value: x });
    sel.value = s.status && P.settings.statuses.includes(s.status) ? s.status : '—';
    sel.onchange = async () => { if (!P.exists(id)) return; await P.setStatus(id, sel.value); const st = P.fm(id)?.status; sel.value = st && P.settings.statuses.includes(st as string) ? st as string : '—'; };
    if (s.arrows) { const up = r.createEl('a', { cls: 'pn-mv', text: '↑' }); up.onclick = () => this.move(id, -1); const dn = r.createEl('a', { cls: 'pn-mv', text: '↓' }); dn.onclick = () => this.move(id, 1); }
    const ed = r.createEl('a', { cls: 'pn-edit', text: '✎', attr: { 'aria-label': 'Edit task' } }); ed.onclick = () => { if (P.exists(id)) P.openEdit(id); };
    const more = r.createEl('a', { cls: 'pn-more', text: '⋯', attr: { 'aria-label': 'More' } }); more.onclick = ev => { if (P.exists(id)) P.objectMenu(id, ev); };
    return r;
  }
  async move(id: string, delta: number) {
    const P = this.P, via = this.list === 'home' ? this.host : null, { owner, list } = P.siblingsOf(id, via); if (!owner) return;
    const i = list.indexOf(id), j = i + delta; if (i < 0 || j < 0 || j >= list.length) return;
    const lv = this.levelId(); if (P.isDone(list[j]!) && !this.getShowDone(lv)) this.setShowDone(lv, true);
    await P.moveInOrder(id, delta, via);
  }
}

// ---------- Live Preview: the heading that repeats the title is left out on the note's own page ----------
export function headingHideField(P: PN) {
  const build = (state: EditorState) => {
    if (!state.field(editorLivePreviewField, false)) return Decoration.none;
    const info = state.field(editorInfoField, false); if (!(info instanceof TitledView)) return Decoration.none;
    const t = info.file && P.str(info.file.basename, 'title'); if (t == null) return Decoration.none;
    let inFm = false;
    for (let n = 1; n <= Math.min(state.doc.lines, 120); n++) {
      const l = state.doc.line(n);
      if (n === 1 && l.text === '---') { inFm = true; continue; }
      if (inFm) { if (l.text === '---') inFm = false; continue; }
      if (l.text.trim() === '# ' + t.trim()) return Decoration.set([Decoration.replace({ block: true }).range(l.from, l.to)]);
      if (/^#{1,6}\s/.test(l.text)) break;
    }
    return Decoration.none;
  };
  return StateField.define<DecorationSet>({ create: build, update: (v, tr) => build(tr.state), provide: f => EditorView.decorations.from(f) });
}
// ---------- Live Preview: bare [[ID]] shown as the title while the cursor is elsewhere ----------
// A rename writes only the renamed note, so open editors are told to redraw (redrawLivePreviewTitles).
const titlesChanged = StateEffect.define<null>();
const lpViews = new Set<EditorView>();
export function redrawLivePreviewTitles() { for (const v of lpViews) v.dispatch({ effects: titlesChanged.of(null) }); }
export function livePreviewTitles(P: PN) {
  class TitleWidget extends WidgetType {
    declare text: string; declare target: string;
    constructor(text: string, target: string) { super(); this.text = text; this.target = target; }
    eq(o: TitleWidget) { return o.text === this.text && o.target === this.target; }
    toDOM() { const s = createSpan({ cls: 'cm-hmd-internal-link pn-lp-title' }); const a = s.createEl('a', { cls: 'internal-link', text: this.text, href: '#' }); a.onclick = e => { e.preventDefault(); P.app.workspace.openLinkText(this.target, '', e.ctrlKey || e.metaKey); }; return s; }
    ignoreEvent() { return false; }
  }
  const build = (view: EditorView) => {
    const b = new RangeSetBuilder<Decoration>();
    if (!view.state.field(editorLivePreviewField)) return b.finish();
    const sel = view.state.selection.main;
    for (const { from, to } of view.visibleRanges) {
      const text = view.state.doc.sliceString(from, to);
      for (const m of text.matchAll(/\[\[([^\]|#\n]+)(#[^\]|\n]+)?\]\]/g)) {
        const s = from + m.index, e = s + m[0].length; if (sel.from <= e && sel.to >= s) continue;
        const id = m[1]!.split('/').pop()!; if (!P.exists(id) || P.fm(id)?.title == null) continue;
        // only the text inside the brackets: Obsidian hides the [[ ]] itself, and a widget overlapping its hidden brackets
        // is dropped when the editor redraws it with a new title (seen in 1.15.1 after a rename)
        b.add(s + 2, e - 2, Decoration.replace({ widget: new TitleWidget(P.titleOf(id) + (m[2] ? ' › ' + m[2].slice(1) : ''), m[1]! + (m[2] || '')) }));
      }
    }
    return b.finish();
  };
  return ViewPlugin.fromClass(class {
    declare decorations: DecorationSet; declare view: EditorView;
    constructor(v: EditorView) { this.view = v; lpViews.add(v); this.decorations = build(v); }
    update(u: ViewUpdate) { if (u.docChanged || u.viewportChanged || u.selectionSet || u.transactions.some(tr => tr.effects.some(e => e.is(titlesChanged)))) this.decorations = build(u.view); }
    destroy() { lpViews.delete(this.view); }
  }, { decorations: v => v.decorations });
}
