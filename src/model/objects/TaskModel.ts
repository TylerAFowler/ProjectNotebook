// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// =====================================================================================================
// Step 6, tasks. Derived values (parents, owners, order, "2/4", "next:", split / block, waiting on / blocked by, list
// membership, next action) and every write a task has, each one transaction. Methods are mixed into the plugin.
// =====================================================================================================
import { TFile, Notice } from 'obsidian';
import { ask } from '../../dialogs/Ask';
import type { AskButton } from '../../dialogs/Ask';
import { MultiPickModal } from '../../dialogs/MultiPickModal';
import type { PersonRef, FormV } from '../../forms/types';
import { PickModal } from '../../palettes/PickModal';
import type { PickItem } from '../../palettes/PickModal';
import type ProjectNotebook from '../../ProjectNotebook';
import type { RelName } from '../../schema-types';
import { PAGES, LAST, TYPE_LABEL } from '../../shared/constants';
import { today } from '../../shared/dates';
import { plural, cap, esc } from '../../shared/util';
import { titleText, shownValue, textKey } from '../properties';
import type { Fm } from '../properties';
import { D } from '../rules/D';
import { StoreView } from '../rules/StoreView';
import type { Edge } from '../store/types';
import { Refused } from '../transactions/errors';
import type { TxError } from '../transactions/errors';
import { Tx } from '../transactions/Tx';
import { TxRunner } from '../transactions/TxRunner';
import { PERSON_BODY } from './ObjectModel';

// what createTask takes: IDs for links; new people as { name }, made in the same transaction
export interface TaskInput {
  title: string; parent?: string | null; homes?: string[]; meeting?: string | null; owners?: (string | PersonRef)[]; notify?: (string | PersonRef)[];
  related?: string[]; status?: string; due?: string; target?: string; priority?: string; branch?: string; needed?: string; kind?: string; reopenParent?: boolean;
}

export const TaskModel = {
  // ---------- basics ----------
  sv(): StoreView { return this.store.memo('sv', '', () => new StoreView(this.store)); },
  exists(id: string | null | undefined): id is string { return this.store.exists(id); },
  fm(id: string | null | undefined): Fm { return this.store.fm(id) || {}; },
  nameOf(id: string | null | undefined) { return this.store.nameOf(id); },
  idOf(f: TFile | string | null | undefined) { return f instanceof TFile ? f.basename : f || null; },
  fileOf(id: string | null | undefined) { return this.store.file(id); },
  // the title shown everywhere; a note that cannot be found: its title from .trash, else the words of the link
  titleOf(id: string, text?: string | null): string { if (this.store.exists(id)) return titleText(this.store.fm(id)?.title, id); return this.trashTitle(id) || text || id; },
  label(id: string) { return this.isYou(id) ? 'You' : this.titleOf(id); },
  // ---------- property values (step 4c): typed readers. A value of the wrong type cannot be read: null, like not set ----------
  // text-like properties (text, date, datetime, link): a string fits, anything else is not set or cannot be read
  str(id: string | null | undefined, k: string): string | null { const v = this.store.fm(id)?.[k]; return typeof v === 'string' && v !== '' ? v : null; },
  num(id: string | null | undefined, k: string): number | null { const v = this.store.fm(id)?.[k]; return typeof v === 'number' && Number.isFinite(v) ? v : null; },
  bad(id: string | null | undefined, k: string) { return this.store.isBad(id, k); },
  // a value as typed, for showing next to its error
  shown(id: string | null | undefined, k: string) { return shownValue(this.store.fm(id)?.[k]); },
  hasError(id: string | null | undefined) { return this.store.hasError(id); },
  // whether a task is done can be told (its properties can be read and `done` is true or false)
  doneKnown(id: string) { return !this.store.broken.has(id) && !this.store.isBad(id, 'done'); },
  you(): string | null { const y = this.settings.you; return y && this.store.exists(y) ? y : null; },
  isYou(id: string | null | undefined) { return !!id && id === this.settings.you; },
  isOurs(id: string) { const n = this.store.nameOf(id); return !!n || !!this.pageKeyOf(id); },
  pageKeyOf(id: string): string | null { const fm = this.store.fm(id); if (!fm) return null; if (fm.type === 'page' && typeof fm.page === 'string' && fm.page) return fm.page; if (fm.type === 'archive') return 'archive'; return null; },
  // the plugin's own pages are views, not objects: their titles are fixed; Knowledge is one
  isViewPage(id: string | null | undefined) { return !!id && PAGES.some(p => this.page(p.key) === id); },
  page(key: string): string | null { const p = PAGES.find(x => x.key === key); const f = p && this.app.vault.getAbstractFileByPath(p.file); return f instanceof TFile ? f.basename : null; },
  linkText(id: string) { return `[[${id}]]`; },
  // a reference as the views draw it: { id, text, state: ok | deleted | missing }
  ref(e: Edge | null | undefined) { if (!e) return null; if (e.to && this.store.exists(e.to)) return { id: e.to, text: this.label(e.to), state: 'ok' }; if (e.to && this.trash.has(e.to)) return { id: e.to, text: `${this.trashTitle(e.to) || e.text}`, state: 'deleted' }; return { id: e.to, text: e.text || e.to || '?', state: 'missing' }; },
  // ---------- tasks ----------
  tasks(): string[] { return this.store.memo('tasks', '', () => this.store.ofName('Task')); },
  isTask(id: string | null | undefined) { return this.store.nameOf(id) === 'Task'; },
  isDone(id: string) { return this.store.fm(id)?.done === true; },
  // the projects and areas it belongs to (several, none primary; a subtask: its top task's; an action item with none
  // of its own: its meeting's)
  containersOf(id: string): string[] { return [...this.store.memo('cont', id, () => D.containers(this.sv(), id))]; },
  parentsOf(id: string): string[] { return [...this.store.memo('parents', id, () => D.parents(this.sv(), id))]; },
  ownParentsOf(id: string): string[] { return [...this.store.memo('ownParents', id, () => D.ownParents(this.sv(), id))]; },
  archived(id: string): boolean { return this.store.memo('arch', id, () => D.archived(this.sv(), id)); },
  ownMark(id: string) { return D.ownMark(this.sv(), id); },
  // what a list shows from where you are: things in the page's own state
  sameState(id: string, pageArch: unknown) { return this.archived(id) === !!pageArch; },
  // parts: every object whose parents include this one (the archive and delete trees)
  partsOf(id: string): string[] {
    return [...(this.store.memo('partsIndex', '', () => {
      const m = new Map<string, string[]>();
      for (const [x] of this.store.files) { if (!this.nameOf(x)) continue; for (const p of this.parentsOf(x)) { if (!m.has(p)) m.set(p, []); m.get(p)!.push(x); } }
      return m;
    }).get(id) || [])];
  },
  parentOf(id: string) { return this.store.target('SubtaskOf', id); },
  ancestors(id: string) { const out: string[] = [], seen = new Set([id]); let p = this.parentOf(id); while (p && !seen.has(p)) { out.push(p); seen.add(p); p = this.parentOf(p); } return out; },
  inLoop(id: string) { const seen = new Set([id]); let p = this.parentOf(id); while (p) { if (p === id) return true; if (seen.has(p)) return false; seen.add(p); p = this.parentOf(p); } return false; },
  // a task's place in a list: a subtask's `order` is on the task; a top-level task's is on its link to that project
  // or area (one per parent, TaskIn). An action item with no link of its own has no place (it sorts last)
  orderIn(t: string, owner: string | null | undefined): number {
    if (!owner || this.isTask(owner)) return this.num(t, 'order') ?? NaN;
    const e = this.store.outEdges('TaskIn', t).find(x => x.to === owner); return e && typeof e.attrs?.order === 'number' ? e.attrs.order : NaN;
  },
  hasOwnLink(t: string, owner: string | null | undefined) { return !owner || this.isTask(owner) || this.store.outEdges('TaskIn', t).some(x => x.to === owner); },
  setOrderIn(tx: Tx, t: string, owner: string, n: number | undefined) { if (this.isTask(owner)) tx.set(t, 'order', n); else if (tx.linkNotes('TaskIn', t, owner).length) tx.setLinkAttr('TaskIn', t, owner, 'order', n); },
  sortList(ids: string[], ordered: boolean, owner?: string | null) {
    const c = (id: string) => textKey(this.store.fm(id)?.created) || LAST, o = (id: string) => { const n = this.orderIn(id, owner); return Number.isFinite(n) && n > 0 ? n : 1e9; };
    return [...ids].sort((a, b) => ordered ? (o(a) - o(b) || c(a).localeCompare(c(b))) : c(a).localeCompare(c(b)));
  },
  isOrdered(id: string) { return this.store.fm(id)?.ordered === true; },
  children(id: string): string[] { return [...this.store.memo('kids', id, () => this.sortList(this.store.sources('SubtaskOf', id).filter(k => this.isTask(k)), this.isOrdered(id), id))]; },
  descendants(id: string): string[] { return [...this.store.memo('desc', id, () => { const out: string[] = [], seen = new Set([id]), q = [id]; while (q.length) { const x = q.shift()!; for (const k of this.store.sources('SubtaskOf', x)) { if (seen.has(k)) continue; seen.add(k); out.push(k); q.push(k); } } return out; })]; },
  // top-level tasks of every project and area, one pass; a task with several parents is in each list
  topIndex(): Map<string, string[]> {
    return this.store.memo('topIndex', '', () => {
      const m = new Map<string, string[]>(), put = (h: string, t: string) => { if (!m.has(h)) m.set(h, []); m.get(h)!.push(t); };
      for (const t of this.tasks()) { if (this.parentOf(t)) continue; const hs = this.containersOf(t); if (!hs.length) put('', t); for (const h of hs) put(h, t); }
      for (const [h, l] of m) m.set(h, this.sortList(l, !!h && this.isOrdered(h), h));
      return m;
    });
  },
  topTasksOf(home: string | null | undefined) { return [...(this.topIndex().get(home || '') || [])]; },
  // the list a task is in: its parent's subtasks, or the top-level tasks of `via` (the project or area you see it
  // from), else of its first project or area
  siblingsOf(id: string, via?: string | null): { owner: string | null; list: string[] } {
    const p = this.parentOf(id); if (p) return { owner: p, list: this.children(p) };
    const hs = this.containersOf(id), h = via && hs.includes(via) ? via : hs[0];
    return h ? { owner: h, list: this.topTasksOf(h) } : { owner: null, list: [] };
  },
  // "step n of m" in each ordered list it is in
  positions(id: string) {
    const p = this.parentOf(id), owners = p ? [p] : this.containersOf(id), out: { n: number; of: number; owner: string }[] = [];
    for (const o of owners) { if (!this.isOrdered(o) || !this.hasOwnLink(id, o)) continue; const l = p ? this.children(p) : this.topTasksOf(o); out.push({ n: l.indexOf(id) + 1, of: l.length, owner: o }); }
    return out;
  },
  counts(id: string) { const k = this.children(id); return { done: k.filter(x => this.isDone(x)).length, total: k.length }; },
  nextStep(id: string) { if (!this.isOrdered(id)) return null; return this.children(id).find(x => !this.isDone(x)) || null; },
  ownerEdges(id: string) { return this.store.outEdges('TaskOwner', id); },
  ownersOf(id: string): string[] { return this.store.targets('TaskOwner', id); },
  notifyOf(id: string): string[] { return this.store.targets('NotifyWhenDone', id); },
  ownedByYou(id: string) { const y = this.you(); return !!y && this.ownersOf(id).includes(y); },
  splitOrBlock(id: string) { const p = this.parentOf(id), own = this.ownersOf(id); if (!p || !own.length) return null; const theirs = new Set(this.ownersOf(p)); return own.every(x => theirs.has(x)) ? 'split' : 'block'; },
  // "waiting on Tom" / "blocked by Tom" on a task you own, worked out, never stored (3 Dec 2026)
  waitLabel(id: string) {
    return this.store.memo<[string, string] | null>('wait', id, () => {
      if (this.isDone(id) || !this.ownedByYou(id)) return null;
      const open = this.children(id).filter(k => !this.isDone(k)), theirs = open.filter(k => this.splitOrBlock(k) === 'block');
      if (!theirs.length) return null;
      const own = new Set(this.ownersOf(id)), names: string[] = [];
      for (const k of theirs) for (const o of this.ownersOf(k)) if (!own.has(o)) { const l = this.label(o); if (!names.includes(l)) names.push(l); }
      let blocked = open.length === theirs.length; const nx = this.nextStep(id); if (nx && theirs.includes(nx)) blocked = true;
      const st = this.store.fm(id)?.status; if (blocked && st && st !== 'cancelled') blocked = false;
      return [blocked ? 'blocked by' : 'waiting on', names.join(', ')];
    });
  },
  // work views count work projects only: a task whose home is a personal project stays on that project's page
  isWork(id: string) { const hs = this.containersOf(id); return !hs.length || hs.some(h => this.isWorkProject(h)); },
  inList(id: string, list: string, host: string | null | undefined): boolean {
    const y = this.you();
    switch (list) {
      case 'mine': return this.ownedByYou(id) && this.isWork(id);
      case 'waiting': return !this.ownedByYou(id) && !!y && this.notifyOf(id).includes(y) && this.isWork(id);
      case 'waitingOnMe': return this.ownedByYou(id) && this.notifyOf(id).some(p => p !== y) && this.isWork(id);
      case 'noHome': return this.rules.warnings().find(s => s.rule === 'E-task-has-home')?.ids.includes(id) || false;
      case 'noOwner': return this.rules.warnings().find(s => s.rule === 'E-task-has-owner')?.ids.includes(id) || false;
      case 'home': return !!host && this.containersOf(id).includes(host);
      case 'meeting': return !!host && this.store.target('TaskFromMeeting', id) === host;
      case 'person': return !!host && (this.ownersOf(id).includes(host) || this.notifyOf(id).includes(host));
      case 'personOwns': return !!host && this.ownersOf(id).includes(host);
      case 'personNotify': return !!host && this.notifyOf(id).includes(host) && !this.ownersOf(id).includes(host);
      case 'subtasks': return !!host && this.parentOf(id) === host;
      case 'related': return !!host && this.store.targets('RelatedTo', id).includes(host);
      default: return true;
    }
  },
  // Next action: the picked task if there is one; else the rule over the top-level tasks in
  // order: done, cancelled, waiting and blocked tasks are skipped with everything under them; the first remaining task
  // gives its first remaining subtask found the same way, at any depth, else itself.
  nextAction(project: string) {
    return this.store.memo<{ id: string; picked: boolean } | null>('nextAction', project, () => {
      const picked = this.store.target('NextAction', project);
      if (picked && !this.isDone(picked)) return { id: picked, picked: true };
      // a task whose done or status cannot be read is skipped: it cannot be judged the next action
      const skip = (t: string) => this.isDone(t) || !this.doneKnown(t) || this.bad(t, 'status') || ['waiting', 'blocked'].includes(this.str(t, 'status') || '') || !!this.waitLabel(t);
      const pick = (list: string[], seen: Set<string>): string | null => { for (const t of list) { if (seen.has(t) || skip(t)) continue; seen.add(t); return pick(this.children(t), seen) || t; } return null; };
      const id = pick(this.topTasksOf(project), new Set());
      return id ? { id, picked: false } : null;
    });
  },
  // ---------- running transactions ----------
  async run(tx: Tx) { return TxRunner.run(this, tx); },
  // run, and show a refusal as a notice (actions not started from a form)
  async runOrShow(tx: Tx) {
    try { return await this.run(tx); }
    catch (e) { if (e instanceof Refused) { new Notice(`Not done: ${e.problems.map(p => p.message).join(' ')}`, 10000); this.note('refused', e.problems); return null; } if (!(e as TxError).rolledBack) { console.error(e); new Notice(`Not done: ${(e as TxError).message}`); } return null; }
  },
  // ---------- done, status, order ----------
  stampDone(tx: Tx, id: string, done: boolean, cancel: boolean) {
    tx.set(id, 'done', done);
    if (done) { if (!this.store.fm(id)?.done_date) tx.set(id, 'done_date', today()); if (cancel) tx.set(id, 'status', 'cancelled'); else if (this.store.fm(id)?.status) tx.set(id, 'status', undefined); }
    else { tx.set(id, 'done_date', undefined); if (this.store.fm(id)?.status === 'cancelled') tx.set(id, 'status', undefined); }
  },
  // tick or cancel with open subtasks asks first; reopening under a finished parent asks first
  async requestDone(id: string, done: boolean, cancel = false, tx: Tx | null = null): Promise<boolean> {
    const own = !tx; tx = tx || new Tx(this, `${done ? (cancel ? 'Cancel' : 'Done') : 'Reopen'}: ${this.titleOf(id)}`);
    const p = this.parentOf(id);
    if (done) {
      const open = this.descendants(id).filter(d => !this.isDone(d));
      if (open.length) {
        const nested = open.filter(d => this.parentOf(d) !== id).length;
        const choice = await ask(this, `${cancel ? 'Cancel' : 'Close'} ${this.titleOf(id)}?`, `It has ${plural(open.length, 'open subtask')}${nested ? ` (${nested} nested)` : ''}.`, (cancel ? [['cancel', 'Cancel them too', { cta: true }], ['done', 'Mark them done'], ['leave', 'Leave them open'], ['back', 'Back', { cancel: true }]] : [['done', 'Done too', { cta: true }], ['cancel', 'Cancel them'], ['leave', 'Leave them open'], ['back', 'Back', { cancel: true }]]));
        if (!choice || choice === 'back') return false;
        if (choice === 'done') for (const d of open) this.stampDone(tx, d, true, false);
        if (choice === 'cancel') for (const d of open) this.stampDone(tx, d, true, true);
      }
    } else if (p && this.isDone(p)) {
      const choice = await ask(this, `Reopen ${this.titleOf(id)}?`, `It is part of ${this.titleOf(p)}, which is done.`, [['reopen', `Reopen ${this.titleOf(p)}`, { cta: true }], ['keep', `Keep ${this.titleOf(p)} done`], ['back', 'Back', { cancel: true }]]);
      if (!choice || choice === 'back') return false;
      if (choice === 'reopen') this.stampDone(tx, p, false, false);
    }
    this.stampDone(tx, id, done, cancel);
    if (!own) return true;
    const r = await this.runOrShow(tx); if (!r?.ok) return false;
    if (done) this.afterFinished(id);
    return true;
  },
  // the last open subtask finished: an ignorable notice (whether finished or cancelled)
  afterFinished(id: string) {
    const p = this.parentOf(id); if (!p || this.isDone(p)) return;
    const k = this.children(p); if (k.length && k.every(x => this.isDone(x))) this.choiceNotice(`All ${plural(k.length, 'subtask')} of ${this.titleOf(p)} done. Mark it done?`, [['Mark done', () => this.requestDone(p, true)]], 10000);
  },
  // the row's status drop-down: cancelled goes through the close question; another status reopens a finished task
  async setStatus(id: string, s: string): Promise<boolean> {
    if (s === 'cancelled') return this.requestDone(id, true, true);
    const tx = new Tx(this, `Status: ${this.titleOf(id)} → ${s && s !== '—' ? s : 'none'}`);
    if (this.isDone(id)) { const ok = await this.requestDone(id, false, false, tx); if (!ok) return false; }
    tx.set(id, 'status', !s || s === '—' ? undefined : s);
    return !!(await this.runOrShow(tx))?.ok;
  },
  // In order on / off, on a task (its subtasks) or a project or area (its top-level tasks)
  async setOrdered(owner: string, on: boolean) {
    const list = this.isTask(owner) ? this.children(owner) : this.topTasksOf(owner);
    const tx = new Tx(this, `In order ${on ? 'on' : 'off'}: ${this.titleOf(owner)}`);
    tx.set(owner, 'ordered', on ? true : undefined);
    list.forEach((k, i) => this.setOrderIn(tx, k, owner, on ? i + 1 : undefined));
    const r = await this.runOrShow(tx);
    if (r?.ok && !on) this.choiceNotice(`In order is off: ${plural(list.length, 'number')} removed.`, [['Undo', () => this.undoLast()]], 8000);
  },
  // numbers a list 1…n in the owner (tasks with no link of their own to it are skipped)
  renumberIn(tx: Tx, list: string[], owner: string) { let n = 0; for (const k of list) { if (!this.hasOwnLink(k, owner) && !tx.linkNotes('TaskIn', k, owner).length) continue; n++; if (this.orderIn(k, owner) !== n || tx.changes.get(k)) this.setOrderIn(tx, k, owner, n); } },
  nextOrderIn(owner: string | null | undefined) { if (!owner || !this.isOrdered(owner)) return null; const list = this.isTask(owner) ? this.children(owner) : this.topTasksOf(owner); return Math.max(list.length, ...list.map(x => this.orderIn(x, owner) || 0)) + 1; },
  // a new link to a project or area, numbered last when it is in order
  attachHome(tx: Tx, t: string, h: string, extra = 0) { const o = this.nextOrderIn(h); tx.attach('TaskIn', t, h, o ? { order: o + extra } : {}); },
  async moveInOrder(id: string, delta: number, via: string | null) {
    const { owner, list } = this.siblingsOf(id, via); if (!owner || !this.isOrdered(owner)) return;
    const i = list.indexOf(id), j = i + delta; if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j]!, list[i]!];
    const tx = new Tx(this, `Reorder: ${this.titleOf(id)}`); this.renumberIn(tx, list, owner); await this.runOrShow(tx);
  },
  // ---------- create (one create function for every way in) ----------
  // v: { title, parent, homes[], meeting, owners[], notify[], related[], status, due, target, priority, branch, needed, kind }
  // ids for links; new people come as { name } and are made in the same transaction
  async createTask(v: TaskInput, opts: { ask?: boolean } = {}) {
    const parent = v.parent || null;
    if (parent && this.isDone(parent) && !['done', 'cancelled'].includes(v.status!)) {
      const t = this.titleOf(parent);
      const c = await ask(this, `${t} is done`, `Add “${v.title}” under it?`, [['reopen', `Reopen ${t}`, { cta: true }], ['keep', `Keep ${t} done`], ['back', 'Back', { cancel: true }]]);
      if (!c || c === 'back') return null;
      v.reopenParent = c === 'reopen';
    }
    const tx = new Tx(this, `New ${parent ? 'subtask' : 'task'}: ${v.title}`, { ask: !!opts.ask });
    const st = v.status || 'open', done = st === 'done' || st === 'cancelled';
    const id = tx.create('Task', v.title, { kind: v.kind || 'task', done, done_date: done ? today() : undefined, status: st !== 'open' && st !== 'done' ? st : undefined, due: v.due, target: v.target, priority: v.priority, branch: v.branch, ordered: true },
      `\`\`\`pn-view\n\`\`\`\n\n## What's needed\n${v.needed ? v.needed.trim() + '\n' : ''}\n## Log\n\n## Notes\n`);
    if (v.reopenParent) this.stampDone(tx, parent!, false, false);
    if (parent) { tx.attach('SubtaskOf', id, parent); const o = this.nextOrderIn(parent); if (o) tx.set(id, 'order', o); }
    else for (const h of v.homes || []) this.attachHome(tx, id, h);
    if (v.meeting) tx.attach('TaskFromMeeting', id, v.meeting); // with no projects of its own it uses the meeting's (Derive)
    for (const p of this.peopleIn(tx, v.owners)) tx.attach('TaskOwner', id, p);
    for (const p of this.peopleIn(tx, v.notify)) tx.attach('NotifyWhenDone', id, p);
    for (const h of v.related || []) tx.attach('RelatedTo', id, h);
    const r = await this.run(tx); // a refusal is thrown to the caller (the form shows it)
    if (!r?.ok) return null;
    this.note('created', { id, title: v.title, kind: v.kind || 'task' });
    return id;
  },
  // people picked in a form: ids, or { name } for "+ New person" (made on save, in the same transaction)
  peopleIn(tx: Tx, list: (string | PersonRef | null | undefined)[] | null | undefined) { return (list || []).map(r => typeof r === 'string' ? r : r?.id ? r.id : r?.name ? (r.madeId || (r.madeId = tx.create('Person', r.name, {}, PERSON_BODY))) : null).filter(Boolean) as string[]; },
  // no notice when a list on the page you are on shows the new note; otherwise "<Type> created: X · Open"
  afterCreate(id: string | null) {
    if (!id) return;
    this.bump();
    setTimeout(() => {
      const leaf = this.app.workspace.getMostRecentLeaf();
      const shown = [...this.live].some(c => c.wouldShow && c.root?.isConnected && leaf?.view?.containerEl?.contains(c.root) && c.wouldShow(id));
      this.note('after-create', { id, shown });
      if (!shown) this.choiceNotice(`${cap(TYPE_LABEL[this.nameOf(id)!] || 'note')} created: ${this.titleOf(id)}`, [['Open', () => this.openId(id)]], 8000);
    }, 150);
  },
  // ---------- edit (rule 7: the form writes only the fields that were changed) ----------
  async saveTaskEdit(id: string, v: FormV, start: FormV) {
    const changed = (k: keyof FormV) => JSON.stringify(v[k]) !== JSON.stringify(start[k]);
    const tx = new Tx(this, `Edit task: ${this.titleOf(id)}`, { ask: true });
    if (changed('title')) this.retitleIn(tx, id, v.title);
    if (changed('status')) {
      const fm: Fm = this.store.fm(id) || {}, wasDone = fm.done === true, nowDone = v.status === 'done' || v.status === 'cancelled';
      if (nowDone !== wasDone || (v.status === 'cancelled') !== (fm.status === 'cancelled')) { const ok = await this.requestDone(id, nowDone, v.status === 'cancelled', tx); if (!ok) return false; }
      if (!nowDone) tx.set(id, 'status', v.status === 'open' ? undefined : v.status);
    }
    for (const k of ['due', 'target', 'priority', 'branch'] as const) if (changed(k)) tx.set(id, k, v[k] || undefined);
    if (changed('homes') && !this.parentOf(id)) {
      const was = start.homes!, now = v.homes!;
      for (const h of was.filter(x => !now.includes(x))) { tx.detach('TaskIn', id, h); if (this.isOrdered(h)) this.renumberIn(tx, this.topTasksOf(h).filter(x => x !== id), h); }
      for (const h of now.filter(x => !was.includes(x))) this.attachHome(tx, id, h);
    }
    if (changed('meeting')) { const old = this.store.target('TaskFromMeeting', id); if (old) tx.detach('TaskFromMeeting', id, old); if (v.meeting) tx.attach('TaskFromMeeting', id, v.meeting); }
    const diff = (key: 'owners' | 'notify', rel: RelName) => { if (!changed(key)) return { added: [] as string[], removed: [] as string[] }; const now = this.peopleIn(tx, v[key]), was = start[key]!.map(r => r.id).filter(Boolean) as string[]; const removed = was.filter(x => !now.includes(x)), added = now.filter(x => !was.includes(x)); for (const x of removed) tx.detach(rel, id, x); for (const x of added) tx.attach(rel, id, x); return { added, removed }; };
    const od = diff('owners', 'TaskOwner'); diff('notify', 'NotifyWhenDone');
    if (changed('related')) { const now = v.related!, was = start.related!; for (const x of was.filter(x => !now.includes(x))) tx.detach('RelatedTo', id, x); for (const x of now.filter(x => !was.includes(x))) tx.attach('RelatedTo', id, x); }
    // Owners changed: "Also change the owner on its N subtasks that had X?" Never automatic (3 Dec 2026)
    for (const gone of od.removed) {
      const subs = this.descendants(id).filter(d => this.ownersOf(d).includes(gone)); if (!subs.length) continue;
      const to = od.added.length === 1 ? od.added[0] : null;
      const name = this.label(gone), toName = to ? (tx.changes.get(to)?.kind === 'create' ? tx.titleOf(to) : this.label(to)) : null;
      const a = await ask(this, `Also change the owner on its ${plural(subs.length, 'subtask')} that had ${name}?`, subs.map(s => this.titleOf(s)).join(' · '), [...(to ? [['change', `Change them to ${toName}`, { cta: true }] as AskButton] : []), ['leave', 'Leave them'], ['back', 'Back', { cancel: true }]]);
      if (!a || a === 'back') return false;
      if (a === 'change') for (const s of subs) { tx.detach('TaskOwner', s, gone); tx.attach('TaskOwner', s, to!); }
    }
    const r = await this.run(tx);
    return !!r?.ok;
  },
  // ---------- move ----------
  // Move under… (the picker leaves out the task and its descendants); null = top level in the projects and areas it
  // was in (the old parent's parents are written)
  async moveUnder(id: string, newParent: string | null | undefined) {
    if (newParent && (newParent === id || this.descendants(id).includes(newParent))) { new Notice('Not done: that would make a loop. Circular relationships are not allowed.'); return; }
    const tx = new Tx(this, newParent ? `Move ${this.titleOf(id)} under ${this.titleOf(newParent)}` : `Move ${this.titleOf(id)} to the top level`);
    const oldHomes = this.containersOf(id), oldParent = this.parentOf(id), own = this.store.targets('TaskIn', id);
    if (oldParent) { tx.detach('SubtaskOf', id, oldParent); if (this.isOrdered(oldParent)) this.renumberIn(tx, this.children(oldParent).filter(x => x !== id), oldParent); }
    for (const h of own) { tx.detach('TaskIn', id, h); if (this.isOrdered(h)) this.renumberIn(tx, this.topTasksOf(h).filter(x => x !== id), h); }
    if (newParent) { tx.attach('SubtaskOf', id, newParent); const o = this.nextOrderIn(newParent); tx.set(id, 'order', o || undefined); }
    else { tx.set(id, 'order', undefined); for (const h of oldHomes) this.attachHome(tx, id, h); }
    // a subtask has one owner: moving a task with several owners under a parent is refused by C-subtask-one-owner
    const r = await this.runOrShow(tx);
    if (r?.ok) new Notice(newParent ? `Moved under ${this.titleOf(newParent)}` : `${this.titleOf(id)} is now a top-level task${oldHomes.length ? ` in ${oldHomes.map(h => this.titleOf(h)).join(', ')}` : ''}`);
  },
  // (the default is set in the body: TypeScript cannot type `this` in a mixed-in method's default parameter)
  pickParent(id: string, showDone?: boolean): void {
    if (showDone === undefined) showDone = this.isDone(id);
    const banned = new Set([id, ...this.descendants(id)]);
    const items: PickItem[] = [{ label: '(top level: no parent)', id: null }, ...this.tasks().filter(t => !banned.has(t) && !this.archived(t) && (showDone || !this.isDone(t))).map(t => ({ label: this.titleOf(t) + (this.isDone(t) ? ' ✓' : ''), sub: this.containersOf(t).map(h => this.titleOf(h)).join(', ') || 'no project or area', id: t }))];
    if (!showDone) items.push({ label: 'Show finished tasks too', sub: 'Finished tasks are hidden here', showDone: true });
    new PickModal(this, items, 'Move under which task?', it => { if (it.showDone) setTimeout(() => this.pickParent(id, true), 50); else this.moveUnder(id, it.id); }).open();
  },
  // ---------- delete ----------
  // With subtasks: Trash them too · Move them up a level · Back. Without: no question. Undo from the history.
  async deleteTask(id: string) {
    const desc = this.descendants(id), kids = this.children(id), name = this.titleOf(id);
    let choice: string | null = 'alone';
    if (desc.length) {
      choice = await ask(this, `Delete ${name}?`, `It has ${plural(desc.length, 'subtask')}${desc.length > kids.length ? ` (${desc.length - kids.length} nested)` : ''}.`, [['trash', 'Trash them too', { warning: true }], ['up', 'Move them up a level'], ['back', 'Back', { cancel: true }]]);
      if (!choice || choice === 'back') return;
    }
    const tx = new Tx(this, `Delete task: ${name}${choice === 'trash' ? ` and ${plural(desc.length, 'subtask')}` : ''}`);
    const up = this.parentOf(id), homes = this.containersOf(id);
    const owners = up ? [up] : homes.filter(h => this.hasOwnLink(id, h));
    const victims = choice === 'trash' ? [...desc, id] : [id];
    if (choice === 'up') for (const k of kids) {
      tx.detach('SubtaskOf', k, id);
      // a moved-up subtask under a parent keeps one owner; at the top level its owner stays as it is
      if (up) tx.attach('SubtaskOf', k, up); else { tx.set(k, 'order', undefined); for (const h of homes) tx.attach('TaskIn', k, h); }
    }
    for (const v of victims) { tx.detachAllLinkNotes(v); tx.trash(v); }
    // each ordered list it was in: renumbered, its moved-up subtasks in its place
    for (const o of owners) {
      if (!this.isOrdered(o)) continue;
      const l = up ? this.children(up) : this.topTasksOf(o), i = l.indexOf(id);
      this.renumberIn(tx, [...l.slice(0, i), ...(choice === 'up' ? kids : []), ...l.slice(i + 1)].filter(x => !victims.includes(x)), o);
    }
    if (choice === 'up' && up && !this.isOrdered(up)) for (const k of kids) tx.set(k, 'order', undefined);
    const r = await this.runOrShow(tx); if (!r?.ok) return;
    await this.refreshTrash();
    this.choiceNotice(`Deleted ${name}${choice === 'trash' ? ` and ${plural(desc.length, 'subtask')}` : choice === 'up' ? `; ${plural(kids.length, 'subtask')} moved up` : ''}.`, [['Undo', () => this.undoLast()]], 10000);
  },
  // ---------- progress notes: a list item under ## Log, newest first ----------
  async addEntry(id: string, dateStr: string, type: string, text: string) {
    const added = today(), lines = text.trim().split('\n').map(s => s.trim()).filter(Boolean);
    const entry = [`- ${dateStr} · ${type}: ${lines[0]}${dateStr !== added ? ` (added ${added})` : ''}`, ...lines.slice(1).map(s => '  ' + s)];
    const tx = new Tx(this, `Progress note: ${this.titleOf(id)}`);
    tx.body(id, b => insertUnder(b, 'Log', entry, dateStr));
    await this.runOrShow(tx);
  },
  // Related to… (RelatedTo, link notes): work related to projects and areas other than its parents
  pickRelated(id: string) {
    const homes = this.containersOf(id), cur = new Set(this.store.targets('RelatedTo', id));
    new MultiPickModal(this, `${this.titleOf(id)} is related to…`, this.containers(['Project', 'Area']).filter(h => !homes.includes(h)), cur, async picked => {
      const tx = new Tx(this, `Related to: ${this.titleOf(id)}`);
      for (const h of cur) if (!picked.has(h)) tx.detach('RelatedTo', id, h);
      for (const h of picked) if (!cur.has(h)) tx.attach('RelatedTo', id, h);
      await this.runOrShow(tx);
    }).open();
  },
} satisfies ThisType<ProjectNotebook>;
// a list entry inserted under a ## heading, kept in date order (newest first) when entries carry dates
function insertUnder(body: string, heading: string, entry: string[], dateStr: string) {
  const ls = body.split('\n');
  let s = ls.findIndex(l => new RegExp(`^##\\s+${esc(heading)}\\s*$`).test(l));
  if (s < 0) { while (ls.length && ls[ls.length - 1]!.trim() === '') ls.pop(); ls.push('', `## ${heading}`, ''); s = ls.length - 2; }
  let e = ls.findIndex((l, i) => i > s && /^##?\s/.test(l)); if (e < 0) e = ls.length;
  let at = -1, last = -1;
  for (let i = s + 1; i < e; i++) { const m = ls[i]!.match(/^- (\d{4}-\d{2}-\d{2})\b/); if (!m) continue; last = i; if (at < 0 && dateStr && m[1]! <= dateStr) at = i; }
  if (at < 0) { if (last >= 0) { at = last + 1; while (at < e && /^\s{2,}\S/.test(ls[at]!)) at++; } else { at = s + 1; if (ls[at] === '') at++; else ls.splice(at++, 0, ''); } }
  ls.splice(at, 0, ...entry);
  return ls.join('\n');
}
