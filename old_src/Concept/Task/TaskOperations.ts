// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Task: changes to tasks, each through a transaction. Mixed into the plugin (ProjectNotebook).
// ==== GROUP: Create input ====
// What: what createTask takes
// Kind: Type
// Why grouped: belongs to createTask
export interface TaskInput {
  // IDs for links; a new person as { name }, made in the same transaction
  title: string; parent?: string | null; homes?: string[]; meeting?: string | null; owners?: (string | PersonRef)[]; notify?: (string | PersonRef)[];
  related?: string[]; status?: string; due?: string; target?: string; priority?: string; branch?: string; needed?: string; kind?: string; reopenParent?: boolean;
}
// ==== END GROUP: Create input ====

export const TaskOperations = {
  // ==== GROUP: Done and status ====
  // What: tick, cancel, reopen, status changes, with their questions
  // Kind: Operations
  // Why grouped: every way a task's done / status changes
  stampDone(transaction: Transaction, id: string, done: boolean, cancel: boolean) {
    transaction.set(id, 'done', done);
    if (done) { if (!this.store.frontMatter(id)?.done_date) transaction.set(id, 'done_date', today()); if (cancel) transaction.set(id, 'status', 'cancelled'); else if (this.store.frontMatter(id)?.status) transaction.set(id, 'status', undefined); }
    else { transaction.set(id, 'done_date', undefined); if (this.store.frontMatter(id)?.status === 'cancelled') transaction.set(id, 'status', undefined); }
  },
  async requestDone(id: string, done: boolean, cancel = false, transaction: Transaction | null = null): Promise<boolean> {
    // ticking or cancelling with open subtasks asks first; so does reopening under a finished parent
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
  async setStatus(id: string, s: string): Promise<boolean> {
    // the row's status drop-down: cancelled goes through the close question; another status reopens a finished task
    if (s === 'cancelled') return this.requestDone(id, true, true);
    const transaction = new Transaction(this, `Status: ${this.titleOf(id)} → ${s && s !== '—' ? s : 'none'}`);
    if (this.isDone(id)) { const ok = await this.requestDone(id, false, false, transaction); if (!ok) return false; }
    transaction.set(id, 'status', !s || s === '—' ? undefined : s);
    return !!(await this.runOrShow(transaction))?.ok;
  },
  // ==== END GROUP: Done and status ====
  // ==== GROUP: Create ====
  // What: createTask and its home link helper
  // Kind: Operations
  // Why grouped: one create function for every way in
  attachHome(transaction: Transaction, t: string, h: string, extra = 0) {
    // a new link to a project or area, numbered last when the list is in order
    const o = this.nextOrderIn(h); transaction.attach('TaskIn', t, h, o ? { order: o + extra } : {});
  },
  async createTask(v: TaskInput, opts: { ask?: boolean } = {}) {
    // one create function for every way in; IDs for links, new people as { name }, made in the same transaction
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
      templateBody('', [["What's needed", `${v.needed ? v.needed.trim() + '\n' : ''}\n`], ['Notes', '']]));
    if (v.reopenParent) this.stampDone(transaction, parent!, false, false);
    if (parent) { transaction.attach('SubtaskOf', id, parent); const o = this.nextOrderIn(parent); if (o) transaction.set(id, 'order', o); }
    else for (const h of v.homes || []) this.attachHome(transaction, id, h);
    if (v.meeting) transaction.attach('TaskFromMeeting', id, v.meeting); // with no projects of its own, the task uses the meeting's
    for (const p of this.peopleIn(transaction, v.owners)) transaction.attach('TaskOwner', id, p);
    for (const p of this.peopleIn(transaction, v.notify)) transaction.attach('NotifyWhenDone', id, p);
    for (const h of v.related || []) transaction.attach('RelatedTo', id, h);
    const r = await this.run(transaction); // a refusal is thrown to the caller (the form shows it)
    if (!r?.ok) return null;
    this.note('created', { id, title: v.title, kind: v.kind || 'task' });
    return id;
  },
  // ==== END GROUP: Create ====
  // ==== GROUP: Edit ====
  // What: save from the task form
  // Kind: Operations
  // Why grouped: the form's save path
  async saveTaskEdit(id: string, v: FormValues, start: FormValues) {
    // the form writes only the fields that were changed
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
    // Owners changed: "Also change the owner on its N subtasks that had X?" Never automatic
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
  // ==== END GROUP: Edit ====
  // ==== GROUP: Move ====
  // What: move under another task or to the top level
  // Kind: Operations
  // Why grouped: changes the subtask tree
  async moveUnder(id: string, newParent: string | null | undefined) {
    // newParent null = top level, in the projects and areas it was in (the old parent's parents are written)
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
  // ==== END GROUP: Move ====
  // ==== GROUP: Delete ====
  // What: delete a task, its subtasks trashed or moved up
  // Kind: Operations
  // Why grouped: the delete path with its question
  async deleteTask(id: string) {
    // with subtasks: Trash them too · Move them up a level · Back; without: no question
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
    // log entries are parts of their task: they go with it (Undo brings them back)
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
  // ==== END GROUP: Delete ====
} satisfies ThisType<ProjectNotebook>;
