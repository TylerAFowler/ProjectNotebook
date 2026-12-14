// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Projects: the next action, "left off", the project edit form, related people.
// Its methods are mixed into the plugin (ProjectNotebook).
import { Transaction } from '../old_concepts/transactions/Transaction';
import type { FormValues } from '../forms/types';
import { PickPalette } from '../palettes/PickPalette';
import type ProjectNotebook from '../ProjectNotebook';
import { today } from '../shared/dates';

export const ProjectModel = {
  // ---------- tasks ----------
  // Next action: the picked task if there is one; else the rule over the top-level tasks in
  // order: done, cancelled, waiting and blocked tasks are skipped with everything under them; the first remaining task
  // gives its first remaining subtask found the same way, at any depth, else itself.
  nextAction(project: string) {
    return this.store.memo<{ id: string; picked: boolean } | null>('nextAction', project, () => {
      const picked = this.store.target('NextAction', project);
      if (picked && !this.isDone(picked)) return { id: picked, picked: true };
      // a task whose done or status cannot be read is skipped: it cannot be judged the next action
      const skip = (t: string) => this.isDone(t) || !this.doneKnown(t) || this.bad(t, 'status') || ['waiting', 'blocked'].includes(this.text(t, 'status') || '') || !!this.waitLabel(t);
      const pick = (list: string[], seen: Set<string>): string | null => { for (const t of list) { if (seen.has(t) || skip(t)) continue; seen.add(t); return pick(this.children(t), seen) || t; } return null; };
      const id = pick(this.topTasksOf(project), new Set());
      return id ? { id, picked: false } : null;
    });
  },
  // ---------- lists of objects ----------
  // Related People: owners and Notify-when-done people of its tasks and attendees of its meetings, not Involved
  relatedPeople(project: string) {
    const inv = new Set(this.store.targets('ProjectPerson', project)), out = new Set<string>();
    for (const t of this.tasks()) if (this.containersOf(t).includes(project)) { for (const p of this.ownersOf(t)) out.add(p); for (const p of this.notifyOf(t)) out.add(p); }
    for (const m of this.meetingsOf(project)) for (const p of this.attended(m)) out.add(p);
    return this.people(true).filter(p => out.has(p) && !inv.has(p));
  },
  // ---------- projects ----------
  async setNextAction(project: string, task: string | null | undefined) {
    const transaction = new Transaction(this, task ? `Next action of ${this.titleOf(project)}: ${this.titleOf(task)}` : `Next action of ${this.titleOf(project)}: worked out`);
    if (task) transaction.attach('NextAction', project, task); else transaction.detach('NextAction', project);
    await this.runOrShow(transaction);
  },
  pickNextAction(project: string) {
    const open = this.tasks().filter(t => this.containersOf(t).includes(project) && !this.isDone(t));
    const items = [{ label: '(none: worked out from the order)', id: null }, ...this.sortList(open, true).map(t => ({ label: this.titleOf(t), sub: [this.parentOf(t) ? '↑ ' + this.titleOf(this.parentOf(t)!) : '', this.text(t, 'status') || ''].filter(Boolean).join(' · '), id: t }))];
    new PickPalette(this, items, `Next action of ${this.titleOf(project)}`, it => this.setNextAction(project, it.id)).open();
  },
  async writeLeftOff(project: string, text: string) {
    const transaction = new Transaction(this, `Where I left off: ${this.titleOf(project)}`);
    transaction.set(project, 'left_off', text.trim() || undefined); transaction.set(project, 'left_off_on', text.trim() ? today() : undefined);
    await this.runOrShow(transaction);
  },
  async saveProjectEdit(id: string, v: FormValues, start: FormValues) {
    const transaction = new Transaction(this, `Edit project: ${this.titleOf(id)}`, { ask: true });
    if (v.title !== start.title) this.retitleIn(transaction, id, v.title);
    if (v.scope !== start.scope) transaction.set(id, 'scope', v.scope);
    if (v.started !== start.started) transaction.set(id, 'started', v.started || undefined);
    this.diffLinks(transaction, 'ProjectInArea', id, start.areas!, v.areas!);
    this.diffLinks(transaction, 'ProjectRelatedTo', id, start.relatedAreas!, v.relatedAreas!);
    this.diffLinks(transaction, 'ProjectPerson', id, start.people!.map(r => r.id) as string[], this.peopleIn(transaction, v.people));
    const r = await this.run(transaction); return !!r?.ok;
  },
} satisfies ThisType<ProjectNotebook>;
