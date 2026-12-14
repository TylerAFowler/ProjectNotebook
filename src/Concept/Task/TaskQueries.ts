// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Task: answers about tasks (no changes). Mixed into the plugin (ProjectNotebook).
export const TaskQueries = {
  // ==== GROUP: Reading a task ====
  // What: whether an ID is a task, whether it is done, every task
  // Kind: Queries
  // Why grouped: the basic reads every other task answer builds on
  doneKnown(id: string) {
    // whether done can be told: the properties can be read and `done` is true or false
    return !this.store.broken.has(id) && !this.store.isBad(id, 'done');
  },
  tasks(): string[] { return this.store.memo('tasks', '', () => this.store.ofName('Task')); },
  isTask(id: string | null | undefined) { return this.store.nameOf(id) === 'Task'; },
  isDone(id: string) { return this.store.frontMatter(id)?.done === true; },
  // ==== END GROUP: Reading a task ====
  // ==== GROUP: Subtask tree ====
  // What: parent, ancestors, children, descendants, loop check
  // Kind: Queries
  // Why grouped: all walk SubtaskOf
  parentOf(id: string) { return this.store.target('SubtaskOf', id); },
  ancestors(id: string) { const out: string[] = [], seen = new Set([id]); let p = this.parentOf(id); while (p && !seen.has(p)) { out.push(p); seen.add(p); p = this.parentOf(p); } return out; },
  inLoop(id: string) { const seen = new Set([id]); let p = this.parentOf(id); while (p) { if (p === id) return true; if (seen.has(p)) return false; seen.add(p); p = this.parentOf(p); } return false; },
  children(id: string): string[] { return [...this.store.memo('kids', id, () => this.sortList(this.store.sources('SubtaskOf', id).filter(k => this.isTask(k)), this.isOrdered(id), id))]; },
  descendants(id: string): string[] { return [...this.store.memo('desc', id, () => { const out: string[] = [], seen = new Set([id]), q = [id]; while (q.length) { const x = q.shift()!; for (const k of this.store.sources('SubtaskOf', x)) { if (seen.has(k)) continue; seen.add(k); out.push(k); q.push(k); } } return out; })]; },
  // ==== END GROUP: Subtask tree ====
  // ==== GROUP: Task lists and positions ====
  // What: top-level tasks per home, the list a task is in, step n of m, counts, next step
  // Kind: Queries
  // Why grouped: how tasks are listed and ordered under a project, area or parent task
  topIndex(): Map<string, string[]> {
    // top-level tasks of every project and area in one pass; a task with several homes is in each list
    return this.store.memo('topIndex', '', () => {
      const m = new Map<string, string[]>(), put = (h: string, t: string) => { if (!m.has(h)) m.set(h, []); m.get(h)!.push(t); };
      for (const t of this.tasks()) { if (this.parentOf(t)) continue; const hs = this.containersOf(t); if (!hs.length) put('', t); for (const h of hs) put(h, t); }
      for (const [h, l] of m) m.set(h, this.sortList(l, !!h && this.isOrdered(h), h));
      return m;
    });
  },
  topTasksOf(home: string | null | undefined) { return [...(this.topIndex().get(home || '') || [])]; },
  siblingsOf(id: string, via?: string | null): { owner: string | null; list: string[] } {
    // the list a task is in: its parent's subtasks, or the top-level tasks of `via` (the project or area it is seen
    // from), else of its first project or area
    const p = this.parentOf(id); if (p) return { owner: p, list: this.children(p) };
    const hs = this.containersOf(id), h = via && hs.includes(via) ? via : hs[0];
    return h ? { owner: h, list: this.topTasksOf(h) } : { owner: null, list: [] };
  },
  positions(id: string) {
    // "step n of m" in each ordered list it is in
    const p = this.parentOf(id), owners = p ? [p] : this.containersOf(id), out: { step: number; total: number; owner: string }[] = [];
    for (const o of owners) { if (!this.isOrdered(o) || !this.hasOwnLink(id, o)) continue; const l = p ? this.children(p) : this.topTasksOf(o); out.push({ step: l.indexOf(id) + 1, total: l.length, owner: o }); }
    return out;
  },
  counts(id: string) { const k = this.children(id); return { done: k.filter(x => this.isDone(x)).length, total: k.length }; },
  nextStep(id: string) { if (!this.isOrdered(id)) return null; return this.children(id).find(x => !this.isDone(x)) || null; },
  // ==== END GROUP: Task lists and positions ====
  // ==== GROUP: Owners and held-up state ====
  // What: owners, notify, owned by You, split or block, waiting / blocked, the step owner default
  // Kind: Queries
  // Why grouped: who a task belongs to and whether it waits on someone else
  ownerEdges(id: string) { return this.store.outEdges('TaskOwner', id); },
  ownersOf(id: string): string[] { return this.store.targets('TaskOwner', id); },
  notifyOf(id: string): string[] { return this.store.targets('NotifyWhenDone', id); },
  ownedByYou(id: string) { const y = this.you(); return !!y && this.ownersOf(id).includes(y); },
  splitOrBlock(id: string) { const p = this.parentOf(id), own = this.ownersOf(id); if (!p || !own.length) return null; const theirs = new Set(this.ownersOf(p)); return own.every(x => theirs.has(x)) ? 'split' : 'block'; },
  waitLabel(id: string) {
    // "waiting on Tom" / "blocked by Tom" on a task you own: worked out, never stored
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
  heldUpAs(id: string): 'blocked' | 'waiting' | null {
    // Home's sections: a set status decides; the worked-out label counts only when no status is set. Every open task
    // you own is in Open or Held up, never both
    const st = this.text(id, 'status');
    if (st === 'blocked' || st === 'waiting') return st;
    if (st) return null;
    const w = this.waitLabel(id); return w ? (w[0] === 'blocked by' ? 'blocked' : 'waiting') : null;
  },
  stepOwner(parent: string): string[] {
    // the step box: the parent's one owner; with several, You if you are one of them; else none
    const o = this.ownersOf(parent); if (o.length === 1) return [o[0]!]; const y = this.you(); return y && o.includes(y) ? [y] : [];
  },
  // ==== END GROUP: Owners and held-up state ====
  // ==== GROUP: List membership ====
  // What: which named lists (Home, a project, a person…) show a task
  // Kind: Queries
  // Why grouped: the one rule every task list asks
  isWork(id: string) {
    // work views count work projects only: a task whose home is a personal project stays on that project's page
    const hs = this.containersOf(id); return !hs.length || hs.some(h => this.isWorkProject(h));
  },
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
  // ==== END GROUP: List membership ====
} satisfies ThisType<ProjectNotebook>;
