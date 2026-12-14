// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Ordering: a task's place in a list, In order on / off, renumbering, Move up / down.
// Its methods are mixed into the plugin (ProjectNotebook).
import { textKey } from '../Concept/propertyValues';
import type ProjectNotebook from '../ProjectNotebook';
import { LAST } from '../shared/constants';
import { today } from '../shared/dates';
import { plural } from '../shared/util';
import { Transaction } from './transactions/Transaction';

export const OrderingModel = {
  // ==== GROUP: Order in a list ====
  // What: a task's place in a list, its own link, setting it, sorting lists and Home's sections, whether a list is in order
  // Kind: Queries (Task ordering)
  // Why grouped: how ordered lists read and sort
  orderIn(t: string, owner: string | null | undefined): number {
    // a subtask's `order` is on the task; a top-level task's is on its link to that project or area (one per parent,
    // TaskIn). An action item with no link of its own has no place (it sorts last)
    if (!owner || this.isTask(owner)) return this.number(t, 'order') ?? NaN;
    const e = this.store.outEdges('TaskIn', t).find(x => x.to === owner); return e && typeof e.attributes?.order === 'number' ? e.attributes.order : NaN;
  },
  hasOwnLink(t: string, owner: string | null | undefined) { return !owner || this.isTask(owner) || this.store.outEdges('TaskIn', t).some(x => x.to === owner); },
  setOrderIn(transaction: Transaction, t: string, owner: string, n: number | undefined) { if (this.isTask(owner)) transaction.set(t, 'order', n); else if (transaction.linkNotes('TaskIn', t, owner).length) transaction.setLinkAttribute('TaskIn', t, owner, 'order', n); },
  sortList(ids: string[], ordered: boolean, owner?: string | null) {
    const c = (id: string) => textKey(this.store.frontMatter(id)?.created) || LAST, o = (id: string) => { const n = this.orderIn(id, owner); return Number.isFinite(n) && n > 0 ? n : 1e9; };
    return [...ids].sort((a, b) => (ordered ? o(a) - o(b) : 0) || c(a).localeCompare(c(b)) || this.titleOf(a).localeCompare(this.titleOf(b)) || a.localeCompare(b));
  },
  sortHome(ids: string[], heldUp: boolean) {
    // Home's sections: overdue, due today, in progress before no status, due date (none last), the lowest In order
    // number among its ordered projects (none last), title, ID. Held up: blocked before waiting first
    const now = today(), key = (t: string) => {
      const due = this.text(t, 'due'), orders = this.containersOf(t).filter(h => this.isOrdered(h)).map(h => this.orderIn(t, h)).filter(n => Number.isFinite(n) && n > 0);
      return { held: heldUp && this.heldUpAs(t) === 'waiting' ? 1 : 0, when: !due ? 2 : due < now ? 0 : due === now ? 1 : 2, going: this.text(t, 'status') === 'in progress' ? 0 : 1, due: due || LAST, order: orders.length ? Math.min(...orders) : 1e9, title: this.titleOf(t) };
    };
    const keys = new Map(ids.map(t => [t, key(t)]));
    return [...ids].sort((a, b) => { const x = keys.get(a)!, y = keys.get(b)!; return x.held - y.held || x.when - y.when || x.going - y.going || x.due.localeCompare(y.due) || x.order - y.order || x.title.localeCompare(y.title) || a.localeCompare(b); });
  },
  isOrdered(id: string) { return this.store.frontMatter(id)?.ordered === true; },
  // ==== END GROUP: Order in a list ====
  // ==== GROUP: Changing the order ====
  // What: In order on / off, renumbering, the next number, Move up / down
  // Kind: Operations (Task ordering)
  // Why grouped: every change to an ordered list
  async setOrdered(owner: string, on: boolean) {
    // on a task (its subtasks) or a project or area (its top-level tasks)
    const list = this.isTask(owner) ? this.children(owner) : this.topTasksOf(owner);
    const transaction = new Transaction(this, `In order ${on ? 'on' : 'off'}: ${this.titleOf(owner)}`);
    transaction.set(owner, 'ordered', on ? true : undefined);
    list.forEach((k, i) => this.setOrderIn(transaction, k, owner, on ? i + 1 : undefined));
    const r = await this.runOrShow(transaction);
    if (r?.ok && !on) this.choiceNotice(`In order is off: ${plural(list.length, 'number')} removed.`, [['Undo', () => this.undoLast()]], 8000);
  },
  renumberIn(transaction: Transaction, list: string[], owner: string) {
    // numbers a list 1…n in the owner (tasks with no link of their own to it are skipped)
    let n = 0; for (const k of list) { if (!this.hasOwnLink(k, owner) && !transaction.linkNotes('TaskIn', k, owner).length) continue; n++; if (this.orderIn(k, owner) !== n || transaction.changes.get(k)) this.setOrderIn(transaction, k, owner, n); }
  },
  nextOrderIn(owner: string | null | undefined) { if (!owner || !this.isOrdered(owner)) return null; const list = this.isTask(owner) ? this.children(owner) : this.topTasksOf(owner); return Math.max(list.length, ...list.map(x => this.orderIn(x, owner) || 0)) + 1; },
  async moveInOrder(id: string, delta: number, via: string | null) {
    const { owner, list } = this.siblingsOf(id, via); if (!owner || !this.isOrdered(owner)) return;
    const i = list.indexOf(id), j = i + delta; if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j]!, list[i]!];
    const transaction = new Transaction(this, `Reorder: ${this.titleOf(id)}`); this.renumberIn(transaction, list, owner); await this.runOrShow(transaction);
  },
  // ==== END GROUP: Changing the order ====
} satisfies ThisType<ProjectNotebook>;
