// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// LogEntry: changes to log entries, each through a transaction. Mixed into the plugin (ProjectNotebook).
export const LogEntryOperations = {
  // ==== GROUP: Add and edit ====
  // What: add a progress note to a task; save an entry's form
  // Kind: Operations
  // Why grouped: the entry's own changes (moved from Concept/Shared.ts)
  async addLogEntry(task: string, v: LogValues): Promise<string | null> {
    // a log entry is an object of its own, the part of one task (LogEntryOf); made like any other object, in one
    // transaction (one Undo step). Nothing is written into the task's text
    const transaction = new Transaction(this, `Progress note: ${this.titleOf(task)}`);
    const id = transaction.create('LogEntry', v.title, { date: v.date, kind: v.kind }, bodyFor('LogEntry', v.text));
    transaction.attach('LogEntryOf', id, task);
    const r = await this.runOrShow(transaction); if (!r?.ok) return null;
    this.note('log-entry-added', { id, task, date: v.date, kind: v.kind });
    // no notice when the task's page is open: its Log shows the new entry
    if (this.workingCopies.entryOf(task)) this.bump(); else this.afterCreate(id);
    return id;
  },
  async saveLogEntryEdit(id: string, v: LogValues, start: LogValues): Promise<boolean> {
    const transaction = new Transaction(this, `Edit log entry: ${this.titleOf(id)}`);
    if (v.title !== start.title) this.retitleIn(transaction, id, v.title);
    if (v.date !== start.date) transaction.set(id, 'date', v.date);
    if (v.kind !== start.kind) transaction.set(id, 'kind', v.kind);
    if (transaction.isEmpty()) return true;
    const r = await this.runOrShow(transaction); return !!r?.ok;
  },
  // ==== END GROUP: Add and edit ====
} satisfies ThisType<ProjectNotebook>;
