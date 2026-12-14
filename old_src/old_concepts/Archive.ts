// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// The archive: whether an object is archived (its own mark, or all its parents), Archive and Restore.
// Its methods are mixed into the plugin (ProjectNotebook).
import { Notice } from 'obsidian';
import { ArchiveDialog } from '../dialogs/ArchiveDialog';
import type ProjectNotebook from '../ProjectNotebook';
import { Derived } from '../rules/Derived';
import { Transaction } from './transactions/Transaction';

export const ArchiveModel = {
  // ==== GROUP: Archived or not ====
  // What: archived (own mark or all parents), own mark, same state as the page
  // Kind: Queries
  // Why grouped: how archive state is read
  archived(id: string): boolean { return this.store.memo('arch', id, () => Derived.archived(this.storeView(), id)); },
  ownMark(id: string) { return Derived.ownMark(this.storeView(), id); },
  sameState(id: string, pageArch: unknown) {
    // what a list shows from where you are: things in the page's own state
    return this.archived(id) === !!pageArch;
  },
  // ==== END GROUP: Archived or not ====
  // ==== GROUP: Archive and Restore ====
  // What: the tree dialog for both; applying the marks in one action
  // Kind: Operations and UI action
  // Why grouped: one Undo step per archive or restore
  archive(id: string) {
    // Archive and Restore: one tree dialog with tick boxes (ArchiveDialog); the boxes follow the rule
    if (this.archived(id)) { new Notice(`${this.titleOf(id)} is already archived.`); return; } new ArchiveDialog(this, id, 'archive').open();
  },
  restore(id: string) { if (!this.archived(id)) { new Notice(`${this.titleOf(id)} is not archived.`); return; } new ArchiveDialog(this, id, 'restore').open(); },
  async applyArchive(kind: 'archive' | 'restore', root: string, marks: string[]) {
    // marks: IDs to mark (archive) or unmark (restore), one action, one Undo
    const transaction = new Transaction(this, `${kind === 'archive' ? 'Archive' : 'Restore'}: ${this.titleOf(root)}${marks.length > 1 ? ` (+${marks.length - 1})` : ''}`);
    for (const x of marks) { if (kind === 'archive') transaction.attach('ArchivedIn', x, 'Archive'); else transaction.detach('ArchivedIn', x); }
    const r = await this.runOrShow(transaction);
    if (r?.ok) this.choiceNotice(kind === 'archive' ? `Archived ${this.titleOf(root)}.` : `${this.titleOf(root)} is active again.`, [['Undo', () => this.undoLast()]], 8000);
    return !!r?.ok;
  },
  // ==== END GROUP: Archive and Restore ====
} satisfies ThisType<ProjectNotebook>;
