// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Tasks: subtasks, owners, waiting / blocked, list membership, done and status, create, edit, move, delete.
// Its methods are mixed into the plugin (ProjectNotebook).
import { templateBody } from '../Section';
import { Notice } from 'obsidian';
import { Transaction } from '../../old_concepts/transactions/Transaction';
import { ask } from '../../dialogs/AskDialog';
import type { AskButton } from '../../dialogs/AskDialog';
import type { PersonRef, FormValues } from '../../forms/types';
import { PickPalette } from '../../palettes/PickPalette';
import type { PickItem } from '../../palettes/PickPalette';
import type ProjectNotebook from '../../ProjectNotebook';
import type { RelName } from '../../schema/schema-types';
import { today } from '../../shared/dates';
import { plural } from '../../shared/util';
import type { FrontMatter } from '../propertyValues';

// what createTask takes: IDs for links; new people as { name }, made in the same transaction
export interface TaskInput {
  title: string; parent?: string | null; homes?: string[]; meeting?: string | null; owners?: (string | PersonRef)[]; notify?: (string | PersonRef)[];
  related?: string[]; status?: string; due?: string; target?: string; priority?: string; branch?: string; needed?: string; kind?: string; reopenParent?: boolean;
}

export const TaskModel = {
  // ---------- property values (step 4c): typed readers. A value of the wrong type cannot be read: null, like not set ----------
  // whether a task is done can be told (its properties can be read and `done` is true or false)
  doneKnown(id: string) { return !this.store.broken.has(id) && !this.store.isBad(id, 'done'); },
  // ---------- tasks ----------
  tasks(): string[] { return this.store.memo('tasks', '', () => this.store.ofName('Task')); },
  isTask(id: string | null | undefined) { return this.store.nameOf(id) === 'Task'; },
  isDone(id: string) { return this.store.frontMatter(id)?.done === true; },
  parentOf(id: string) { return this.store.target('SubtaskOf', id); },
  ancestors(id: string) { const out: string[] = [], seen = new Set([id]); let p = this.parentOf(id); while (p && !seen.has(p)) { out.push(p); seen.add(p); p = this.parentOf(p); } return out; },
  inLoop(id: string) { const seen = new Set([id]); let p = this.parentOf(id); while (p) { if (p === id) return true; if (seen.has(p)) return false; seen.add(p); p = this.parentOf(p); } return false; },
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
    const p = this.parentOf(id), owners = p ? [p] : this.containersOf(id), out: { step: number; total: number; owner: string }[] = [];
    for (const o of owners) { if (!this.isOrdered(o) || !this.hasOwnLink(id, o)) continue; const l = p ? this.children(p) : this.topTasksOf(o); out.push({ step: l.indexOf(id) + 1, total: l.length, owner: o }); }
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
      const st = this.store.frontMatter(id)?.status; if (blocked && st && st !== 'cancelled') blocked = false;
      return [blocked ? 'blocked by' : 'waiting on', names.join(', ')];
    });
  },
  // Home's sections (13 Dec 2026, interim until TODO 154): a set status decides; the worked-out label counts only when no
  // status is set. Every open task you own is in Open or Held up, never both
  heldUpAs(id: string): 'blocked' | 'waiting' | null {
    const st = this.text(id, 'status');
    if (st === 'blocked' || st === 'waiting') return st;
    if (st) return null;
    const w = this.waitLabel(id); return w ? (w[0] === 'blocked by' ? 'blocked' : 'waiting') : null;
  },
  // work views count work projects only: a task whose home is a personal project stays on that project's page
  isWork(id: string) { const hs = this.containersOf(id); return !hs.length || hs.some(h => this.isWorkProject(h)); },
  inList(id: string, list: string, host: string | null | undefined): boolean {
    const y = this.you();
    switch (list) {
      case 'open': return this.ownedByYou(id) && this.isWork(id) && !this.heldUpAs(id);
      case 'neededByOthers': return this.ownedByYou(id) && this.notifyOf(id).some(p => p !== y) && this.isWork(id);
      case 'heldUp': return this.ownedByYou(id) && this.isWork(id) && !!this.heldUpAs(id);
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
  // ---------- done, status, order ----------
  stampDone(transaction: Transaction, id: string, done: boolean, cancel: boolean) {
    transaction.set(id, 'done', done);
    if (done) { if (!this.store.frontMatter(id)?.done_date) transaction.set(id, 'done_date', today()); if (cancel) transaction.set(id, 'status', 'cancelled'); else if (this.store.frontMatter(id)?.status) transaction.set(id, 'status', undefined); }
    else { transaction.set(id, 'done_date', undefined); if (this.store.frontMatter(id)?.status === 'cancelled') transaction.set(id, 'status', undefined); }
  },
  // tick or cancel with open subtasks asks first; reopening under a finished parent asks first
  async requestDone(id: string, done: boolean, cancel = false, transaction: Transaction | null = null): Promise<boolean> {
    const own = !transaction; transaction = transaction || new Transaction(this, `${done ? (cancel ? 'Cancel' : 'Done') : 'Reopen'}: ${this.titleOf(id)}`);
    const p = this.parentOf(id);
    if (done) {
      const open = this.descendants(id).filter(d => !this.isDone(d));
      if (open.length) {
        const nested = open.filter(d => this.parentOf(d) !== id).length;
        const choice = await ask(this, `${cancel ? 'Cancel' : 'Close'} ${this.titleOf(id)}?`, `It has ${plural(open.length, 'open subtask')}${nested ? ` (${nested} nested)` : ''}.`, (cancel ? [['cancel', 'Cancel them too', { cta: true }], ['done', 'Mark them done'], ['leave', 'Leave them open'], ['back', 'Back', { cancel: true }]] : [['done', 'Done too', { cta: true }], ['cancel', 'Cancel them'], ['leave', 'Leave them open'], ['back', 'Back', { cancel: true }]]));
        if (!choice || choice === 'back') return false;
        if (choice === 'done') for (const d of open) this.stampDone(transaction, d, true, false);
        if (choice === 'cancel') for (const d of open) this.stampDone(transaction, d, true, true);
      }
    } else if (p && this.isDone(p)) {
      const choice = await ask(this, `Reopen ${this.titleOf(id)}?`, `It is part of ${this.titleOf(p)}, which is done.`, [['reopen', `Reopen ${this.titleOf(p)}`, { cta: true }], ['keep', `Keep ${this.titleOf(p)} done`], ['back', 'Back', { cancel: true }]]);
      if (!choice || choice === 'back') return false;
      if (choice === 'reopen') this.stampDone(transaction, p, false, false);
    }
    this.stampDone(transaction, id, done, cancel);
    if (!own) return true;
    const r = await this.runOrShow(transaction); if (!r?.ok) return false;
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
    const transaction = new Transaction(this, `Status: ${this.titleOf(id)} → ${s && s !== '—' ? s : 'none'}`);
    if (this.isDone(id)) { const ok = await this.requestDone(id, false, false, transaction); if (!ok) return false; }
    transaction.set(id, 'status', !s || s === '—' ? undefined : s);
    return !!(await this.runOrShow(transaction))?.ok;
  },
  // a new link to a project or area, numbered last when it is in order
  attachHome(transaction: Transaction, t: string, h: string, extra = 0) { const o = this.nextOrderIn(h); transaction.attach('TaskIn', t, h, o ? { order: o + extra } : {}); },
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
    const transaction = new Transaction(this, `New ${parent ? 'subtask' : 'task'}: ${v.title}`, { ask: !!opts.ask });
    const st = v.status || 'open', done = st === 'done' || st === 'cancelled';
    const id = transaction.create('Task', v.title, { kind: v.kind || 'task', done, done_date: done ? today() : undefined, status: st !== 'open' && st !== 'done' ? st : undefined, due: v.due, target: v.target, priority: v.priority, branch: v.branch, ordered: true },
      // round 4, phase 2 (decision 9): sections "What's needed" and "Notes" (phase 4: no Log section; log entries are objects)
      templateBody('', [["What's needed", `${v.needed ? v.needed.trim() + '\n' : ''}\n`], ['Notes', '']]));
    if (v.reopenParent) this.stampDone(transaction, parent!, false, false);
    if (parent) { transaction.attach('SubtaskOf', id, parent); const o = this.nextOrderIn(parent); if (o) transaction.set(id, 'order', o); }
    else for (const h of v.homes || []) this.attachHome(transaction, id, h);
    if (v.meeting) transaction.attach('TaskFromMeeting', id, v.meeting); // with no projects of its own it uses the meeting's (Derive)
    for (const p of this.peopleIn(transaction, v.owners)) transaction.attach('TaskOwner', id, p);
    for (const p of this.peopleIn(transaction, v.notify)) transaction.attach('NotifyWhenDone', id, p);
    for (const h of v.related || []) transaction.attach('RelatedTo', id, h);
    const r = await this.run(transaction); // a refusal is thrown to the caller (the form shows it)
    if (!r?.ok) return null;
    this.note('created', { id, title: v.title, kind: v.kind || 'task' });
    return id;
  },
  // ---------- edit (rule 7: the form writes only the fields that were changed) ----------
  async saveTaskEdit(id: string, v: FormValues, start: FormValues) {
    const changed = (k: keyof FormValues) => JSON.stringify(v[k]) !== JSON.stringify(start[k]);
    const transaction = new Transaction(this, `Edit task: ${this.titleOf(id)}`, { ask: true });
    if (changed('title')) this.retitleIn(transaction, id, v.title);
    if (changed('status')) {
      const fm: FrontMatter = this.store.frontMatter(id) || {}, wasDone = fm.done === true, nowDone = v.status === 'done' || v.status === 'cancelled';
      if (nowDone !== wasDone || (v.status === 'cancelled') !== (fm.status === 'cancelled')) { const ok = await this.requestDone(id, nowDone, v.status === 'cancelled', transaction); if (!ok) return false; }
      if (!nowDone) transaction.set(id, 'status', v.status === 'open' ? undefined : v.status);
    }
    for (const k of ['due', 'target', 'priority', 'branch'] as const) if (changed(k)) transaction.set(id, k, v[k] || undefined);
    if (changed('homes') && !this.parentOf(id)) {
      const was = start.homes!, now = v.homes!;
      for (const h of was.filter(x => !now.includes(x))) { transaction.detach('TaskIn', id, h); if (this.isOrdered(h)) this.renumberIn(transaction, this.topTasksOf(h).filter(x => x !== id), h); }
      for (const h of now.filter(x => !was.includes(x))) this.attachHome(transaction, id, h);
    }
    if (changed('meeting')) { const old = this.store.target('TaskFromMeeting', id); if (old) transaction.detach('TaskFromMeeting', id, old); if (v.meeting) transaction.attach('TaskFromMeeting', id, v.meeting); }
    const diff = (key: 'owners' | 'notify', rel: RelName) => { if (!changed(key)) return { added: [] as string[], removed: [] as string[] }; const now = this.peopleIn(transaction, v[key]), was = start[key]!.map(r => r.id).filter(Boolean) as string[]; const removed = was.filter(x => !now.includes(x)), added = now.filter(x => !was.includes(x)); for (const x of removed) transaction.detach(rel, id, x); for (const x of added) transaction.attach(rel, id, x); return { added, removed }; };
    const od = diff('owners', 'TaskOwner'); diff('notify', 'NotifyWhenDone');
    if (changed('related')) { const now = v.related!, was = start.related!; for (const x of was.filter(x => !now.includes(x))) transaction.detach('RelatedTo', id, x); for (const x of now.filter(x => !was.includes(x))) transaction.attach('RelatedTo', id, x); }
    // Owners changed: "Also change the owner on its N subtasks that had X?" Never automatic (3 Dec 2026)
    for (const gone of od.removed) {
      const subs = this.descendants(id).filter(d => this.ownersOf(d).includes(gone)); if (!subs.length) continue;
      const to = od.added.length === 1 ? od.added[0] : null;
      const name = this.label(gone), toName = to ? (transaction.changes.get(to)?.kind === 'create' ? transaction.titleOf(to) : this.label(to)) : null;
      const a = await ask(this, `Also change the owner on its ${plural(subs.length, 'subtask')} that had ${name}?`, subs.map(s => this.titleOf(s)).join(' · '), [...(to ? [['change', `Change them to ${toName}`, { cta: true }] as AskButton] : []), ['leave', 'Leave them'], ['back', 'Back', { cancel: true }]]);
      if (!a || a === 'back') return false;
      if (a === 'change') for (const s of subs) { transaction.detach('TaskOwner', s, gone); transaction.attach('TaskOwner', s, to!); }
    }
    const r = await this.run(transaction);
    return !!r?.ok;
  },
  // ---------- move ----------
  // Move under… (the picker leaves out the task and its descendants); null = top level in the projects and areas it
  // was in (the old parent's parents are written)
  async moveUnder(id: string, newParent: string | null | undefined) {
    if (newParent && (newParent === id || this.descendants(id).includes(newParent))) { new Notice('Not done: that would make a loop. Circular relationships are not allowed.'); return; }
    const transaction = new Transaction(this, newParent ? `Move ${this.titleOf(id)} under ${this.titleOf(newParent)}` : `Move ${this.titleOf(id)} to the top level`);
    const oldHomes = this.containersOf(id), oldParent = this.parentOf(id), own = this.store.targets('TaskIn', id);
    if (oldParent) { transaction.detach('SubtaskOf', id, oldParent); if (this.isOrdered(oldParent)) this.renumberIn(transaction, this.children(oldParent).filter(x => x !== id), oldParent); }
    for (const h of own) { transaction.detach('TaskIn', id, h); if (this.isOrdered(h)) this.renumberIn(transaction, this.topTasksOf(h).filter(x => x !== id), h); }
    if (newParent) { transaction.attach('SubtaskOf', id, newParent); const o = this.nextOrderIn(newParent); transaction.set(id, 'order', o || undefined); }
    else { transaction.set(id, 'order', undefined); for (const h of oldHomes) this.attachHome(transaction, id, h); }
    // a subtask has one owner: moving a task with several owners under a parent is refused by C-subtask-one-owner
    const r = await this.runOrShow(transaction);
    if (r?.ok) new Notice(newParent ? `Moved under ${this.titleOf(newParent)}` : `${this.titleOf(id)} is now a top-level task${oldHomes.length ? ` in ${oldHomes.map(h => this.titleOf(h)).join(', ')}` : ''}`);
  },
  // (the default is set in the body: TypeScript cannot type `this` in a mixed-in method's default parameter)
  pickParent(id: string, showDone?: boolean): void {
    if (showDone === undefined) showDone = this.isDone(id);
    const banned = new Set([id, ...this.descendants(id)]);
    const items: PickItem[] = [{ label: '(top level: no parent)', id: null }, ...this.tasks().filter(t => !banned.has(t) && !this.archived(t) && (showDone || !this.isDone(t))).map(t => ({ label: this.titleOf(t) + (this.isDone(t) ? ' ✓' : ''), sub: this.containersOf(t).map(h => this.titleOf(h)).join(', ') || 'no project or area', id: t }))];
    if (!showDone) items.push({ label: 'Show finished tasks too', subtitle: 'Finished tasks are hidden here', showDone: true });
    new PickPalette(this, items, 'Move under which task?', it => { if (it.showDone) setTimeout(() => this.pickParent(id, true), 50); else this.moveUnder(id, it.id); }).open();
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
    const transaction = new Transaction(this, `Delete task: ${name}${choice === 'trash' ? ` and ${plural(desc.length, 'subtask')}` : ''}`);
    const up = this.parentOf(id), homes = this.containersOf(id);
    const owners = up ? [up] : homes.filter(h => this.hasOwnLink(id, h));
    const victims = choice === 'trash' ? [...desc, id] : [id];
    if (choice === 'up') for (const k of kids) {
      transaction.detach('SubtaskOf', k, id);
      // a moved-up subtask under a parent keeps one owner; at the top level its owner stays as it is
      if (up) transaction.attach('SubtaskOf', k, up); else { transaction.set(k, 'order', undefined); for (const h of homes) transaction.attach('TaskIn', k, h); }
    }
    for (const v of victims) { transaction.detachAllLinkNotes(v); transaction.trash(v); }
    // round 4, phase 4 (decision 13): log entries are parts of their task (Composition): they go with it (Undo brings them back)
    const entries = victims.flatMap(v => this.store.sources('LogEntryOf', v));
    for (const e of entries) transaction.trash(e);
    if (entries.length) transaction.title += ` (with ${plural(entries.length, 'log entry', 'log entries')})`;
    // each ordered list it was in: renumbered, its moved-up subtasks in its place
    for (const o of owners) {
      if (!this.isOrdered(o)) continue;
      const l = up ? this.children(up) : this.topTasksOf(o), i = l.indexOf(id);
      this.renumberIn(transaction, [...l.slice(0, i), ...(choice === 'up' ? kids : []), ...l.slice(i + 1)].filter(x => !victims.includes(x)), o);
    }
    if (choice === 'up' && up && !this.isOrdered(up)) for (const k of kids) transaction.set(k, 'order', undefined);
    const r = await this.runOrShow(transaction); if (!r?.ok) return;
    await this.refreshTrash();
    this.choiceNotice(`Deleted ${name}${choice === 'trash' ? ` and ${plural(desc.length, 'subtask')}` : choice === 'up' ? `; ${plural(kids.length, 'subtask')} moved up` : ''}.`, [['Undo', () => this.undoLast()]], 10000);
  },
} satisfies ThisType<ProjectNotebook>;
