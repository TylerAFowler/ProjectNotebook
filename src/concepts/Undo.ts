// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Undo and Redo from the journal history.
// Its methods are mixed into the plugin (ProjectNotebook).
import { Notice } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import { TransactionRunner } from './transactions/TransactionRunner';

export const UndoModel = {
  // ---------- Undo / Redo (step 4) ----------
  async undoLast(): Promise<boolean> { const e = TransactionRunner.lastUndoable(this); if (!e) { new Notice('Nothing to undo.'); return false; } const ok = await TransactionRunner.undoEntry(this, e, 'undo'); if (ok) new Notice(`Undone: ${e.title}`); return ok; },
  async redoLast(): Promise<boolean> { const e = TransactionRunner.lastRedoable(this); if (!e) { new Notice('Nothing to redo.'); return false; } const ok = await TransactionRunner.undoEntry(this, e, 'redo'); if (ok) new Notice(`Redone: ${e.title.replace(/^Undo: /, '')}`); return ok; },
  async undoEntryById(hid: string): Promise<boolean> { const e = this.journal.history.find(x => x.id === hid); if (!e) return false; const ok = await TransactionRunner.undoEntry(this, e, e.kind === 'undo' ? 'redo' : 'undo'); if (ok) new Notice(`${e.kind === 'undo' ? 'Redone' : 'Undone'}: ${e.title.replace(/^Undo: /, '')}`); return ok; },
} satisfies ThisType<ProjectNotebook>;
