// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Undo and Redo from the history table (the transaction manager does them and returns a result; the notices are here).
// Its methods are mixed into the plugin (ProjectNotebook).
import { Notice } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import type { Result } from './transactions/TransactionManager';
import { putBackText } from './transactions/Transactions';

export const UndoModel = {
  // ---------- Undo / Redo (step 4) ----------
  async undoLast(): Promise<boolean> { const n = this.transactions.lastUndoable(); if (n === null) { new Notice('Nothing to undo.'); return false; } return this.showUndone(await this.transactions.undo(n)); },
  async redoLast(): Promise<boolean> { const n = this.transactions.lastRedoable(); if (n === null) { new Notice('Nothing to redo.'); return false; } return this.showUndone(await this.transactions.undo(n)); },
  async undoEntryById(hid: string): Promise<boolean> { return this.showUndone(await this.transactions.undo(Number(hid))); },
  async showUndone(r: Result): Promise<boolean> {
    if (r.ok) { if (r.entry) new Notice(r.entry.kind === 'undo' ? `Redone: ${r.entry.title.replace(/^Undo: /, '')}` : `Undone: ${r.entry.title}`); await this.refreshTrash(); return true; }
    const verb = 'entry' in r && r.entry?.kind === 'undo' ? 'redo' : 'undo';
    if (r.why === 'nothing') new Notice(`Nothing to ${verb}.`);
    else if (r.why === 'changed') new Notice(`Can't ${verb} "${r.title}": ${r.what} has changed since.`, 8000);
    // round 3, phase 3: typing not committed yet in a piece the Undo would change (typing elsewhere does not block it)
    else if (r.why === 'typed') new Notice(`Can't ${verb} "${r.title}": ${r.what} has typing not saved to the notebook yet in ${r.pieces.map(p => p.replace(/^§/, '')).join(', ')}. Close its tab to save it, then try again.`, 8000);
    else if (r.why === 'failed') new Notice(r.trashFailed ? `Can't ${verb} "${r.title}": ${r.error}. ${putBackText(r.rollback)}` : `Undo failed: ${r.error}${r.rollback.conflicts.length ? '' : ' Nothing was changed.'}`, 8000);
    else if (r.why === 'refused') new Notice(`Can't ${verb}: ${r.problems.map(p => p.message).join(' ')}`, 8000);
    return false;
  },
} satisfies ThisType<ProjectNotebook>;
