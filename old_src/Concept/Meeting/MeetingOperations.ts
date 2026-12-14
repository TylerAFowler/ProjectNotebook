// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Meeting: changes to meetings, each through a transaction. Mixed into the plugin (ProjectNotebook).
export const MeetingOperations = {
  // ==== GROUP: Attendance and delete ====
  // What: set a person's attendance; delete a meeting with its action items kept or deleted
  // Kind: Operations
  // Why grouped: the meeting's own changes
  async setAttendance(meeting: string, person: string | PersonRef, status: string) {
    // person: an ID, or { name } for "+ New person" (made in the same transaction)
    const transaction = new Transaction(this, `${this.titleOf(meeting)}: ${typeof person === 'string' ? this.label(person) : person.name} ${status}`);
    person = this.peopleIn(transaction, [person])[0]!;
    if (status === 'remove') transaction.detach('Attendance', meeting, person);
    else if (transaction.linkNotes('Attendance', meeting, person).length) transaction.setLinkAttribute('Attendance', meeting, person, 'status', status);
    else transaction.attach('Attendance', meeting, person, { status });
    await this.runOrShow(transaction);
  },
  async deleteMeeting(id: string) {
    const items = this.store.sources('TaskFromMeeting', id), name = this.titleOf(id);
    let choice: string | null = 'keep';
    if (items.length) { choice = await ask(this, `Delete ${name}?`, `It has ${plural(items.length, 'action item')}.`, [['keep', 'Keep them as tasks', { cta: true }], ['delete', 'Delete them too', { warning: true }], ['back', 'Back', { cancel: true }]]); if (!choice || choice === 'back') return; }
    const transaction = new Transaction(this, `Delete meeting: ${name}`);
    // kept action items with no projects of their own get the meeting's (they used them through the meeting)
    for (const t of items) { if (choice === 'delete') { for (const d of [...this.descendants(t), t]) { transaction.detachAllLinkNotes(d); transaction.trash(d); } } else { transaction.detach('TaskFromMeeting', t, id); if (!this.parentOf(t) && !this.store.targets('TaskIn', t).length) for (const h of this.ownParentsOf(id)) this.attachHome(transaction, t, h); } }
    transaction.detachAllLinkNotes(id); transaction.trash(id);
    const r = await this.runOrShow(transaction); if (!r?.ok) return;
    await this.refreshTrash(); this.choiceNotice(`Deleted ${name}.`, [['Undo', () => this.undoLast()]], 10000);
  },
  // ==== END GROUP: Attendance and delete ====
} satisfies ThisType<ProjectNotebook>;
