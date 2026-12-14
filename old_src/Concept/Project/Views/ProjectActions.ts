// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Project: UI actions (pickers) on a project. Mixed into the plugin (ProjectNotebook).
export const ProjectActions = {
  // ==== GROUP: Pickers ====
  // What: pick the next action; pick the involved people (moved from the plugin class)
  // Kind: Views (UI action)
  // Why grouped: each opens a palette or dialog, then changes the project
  pickNextAction(project: string) {
    const open = this.tasks().filter(t => this.containersOf(t).includes(project) && !this.isDone(t));
    const items = [{ label: '(none: worked out from the order)', id: null }, ...this.sortList(open, true).map(t => ({ label: this.titleOf(t), sub: [this.parentOf(t) ? '↑ ' + this.titleOf(this.parentOf(t)!) : '', this.text(t, 'status') || ''].filter(Boolean).join(' · '), id: t }))];
    new PickPalette(this, items, `Next action of ${this.titleOf(project)}`, it => this.setNextAction(project, it.id)).open();
  },
  pickPeople(project: string) {
    const cur = new Set(this.store.targets('ProjectPerson', project));
    new MultiPickDialog(this, `People involved in ${this.titleOf(project)}`, this.people(), cur, async (picked, news) => { const transaction = new Transaction(this, `Involved people: ${this.titleOf(project)}`); for (const p of cur) if (!picked.has(p)) transaction.detach('ProjectPerson', project, p); for (const p of picked) if (!cur.has(p)) transaction.attach('ProjectPerson', project, p); for (const p of this.peopleIn(transaction, news.map(name => ({ name })))) transaction.attach('ProjectPerson', project, p); await this.runOrShow(transaction); }, '+ New person').open();
  },
  // ==== END GROUP: Pickers ====
} satisfies ThisType<ProjectNotebook>;
