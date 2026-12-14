// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Project: changes to projects, each through a transaction. Mixed into the plugin (ProjectNotebook).
export const ProjectOperations = {
  // ==== GROUP: Next action and left off ====
  // What: set or clear the picked next action; write "where I left off"
  // Kind: Operations
  // Why grouped: the two page-level facts a project keeps
  async setNextAction(project: string, task: string | null | undefined) {
    const transaction = new Transaction(this, task ? `Next action of ${this.titleOf(project)}: ${this.titleOf(task)}` : `Next action of ${this.titleOf(project)}: worked out`);
    if (task) transaction.attach('NextAction', project, task); else transaction.detach('NextAction', project);
    await this.runOrShow(transaction);
  },
  async writeLeftOff(project: string, text: string) {
    const transaction = new Transaction(this, `Where I left off: ${this.titleOf(project)}`);
    transaction.set(project, 'left_off', text.trim() || undefined); transaction.set(project, 'left_off_on', text.trim() ? today() : undefined);
    await this.runOrShow(transaction);
  },
  // ==== END GROUP: Next action and left off ====
  // ==== GROUP: Edit ====
  // What: save from the project form
  // Kind: Operations
  // Why grouped: the form's save path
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
  // ==== END GROUP: Edit ====
} satisfies ThisType<ProjectNotebook>;
