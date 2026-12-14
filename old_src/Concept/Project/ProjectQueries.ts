// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Project: answers about projects (no changes). Mixed into the plugin (ProjectNotebook).
export const ProjectQueries = {
  // ==== GROUP: Next action ====
  // What: the picked or worked-out next action
  // Kind: Queries
  // Why grouped: one answer with its own rule
  nextAction(project: string) {
    // the picked task if there is one; else, over the top-level tasks in order: done, cancelled, waiting and blocked
    // tasks are skipped with everything under them; the first remaining task gives its first remaining subtask found
    // the same way, at any depth, else itself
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
  // ==== END GROUP: Next action ====
  // ==== GROUP: Related people ====
  // What: people linked to the project through its tasks and meetings
  // Kind: Queries
  // Why grouped: drawn in the project page's People part
  relatedPeople(project: string) {
    // owners and Notify-when-done people of its tasks and attendees of its meetings, not those marked Involved
    const inv = new Set(this.store.targets('ProjectPerson', project)), out = new Set<string>();
    for (const t of this.tasks()) if (this.containersOf(t).includes(project)) { for (const p of this.ownersOf(t)) out.add(p); for (const p of this.notifyOf(t)) out.add(p); }
    for (const m of this.meetingsOf(project)) for (const p of this.attended(m)) out.add(p);
    return this.people(true).filter(p => out.has(p) && !inv.has(p));
  },
  // ==== END GROUP: Related people ====
} satisfies ThisType<ProjectNotebook>;
