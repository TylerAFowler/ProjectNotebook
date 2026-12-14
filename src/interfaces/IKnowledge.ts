// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// IKnowledge (Note, Runbook, Write-up, File path, Web link): knowledge of a project or area, Related to…, delete (the note only).
// Its methods are mixed into the plugin (ProjectNotebook).
import { Transaction } from '../old_concepts/transactions/Transaction';
import { MultiPickDialog } from '../dialogs/MultiPickDialog';
import type ProjectNotebook from '../ProjectNotebook';
import { KNOWLEDGE, TYPE_LABEL } from '../shared/constants';

export const IKnowledgeModel = {
  // ---------- lists of objects ----------
  // knowledge of a project or area: the items it is a parent of, and the items related to it (KnowledgeFor)
  knowledgeOf(host: string) { return { items: this.byTitle(this.store.sources('KnowledgeIn', host)), related: this.byTitle(this.store.sources('KnowledgeFor', host)) }; },
  knowledgeAll(includeArchived = false) { return this.byTitle(KNOWLEDGE.flatMap(n => this.ofName(n, includeArchived))); },
  // ---------- containers and the archive (IContainer) ----------
  // a knowledge item: the note only, never a file or page it points at
  async deleteSimple(id: string) {
    const name = this.titleOf(id), transaction = new Transaction(this, `Delete ${TYPE_LABEL[this.nameOf(id)!] || 'note'}: ${name}`);
    transaction.detachAllLinkNotes(id); transaction.trash(id);
    const r = await this.runOrShow(transaction); if (!r?.ok) return;
    await this.refreshTrash(); this.choiceNotice(`Deleted ${name}.`, [['Undo', () => this.undoLast()]], 10000);
  },
  // ---------- knowledge (step 8) ----------
  // RelatedTo (step 9): pickRelated is in IWorkItemModel; knowledge "Related to…" (KnowledgeFor)
  pickKnowledgeFor(id: string) {
    const cur = new Set(this.store.targets('KnowledgeFor', id)), homes = this.ownParentsOf(id);
    new MultiPickDialog(this, `${this.titleOf(id)} is related to…`, this.containers(['Project', 'Area']).filter(h => !homes.includes(h)), cur, async picked => {
      const transaction = new Transaction(this, `Knowledge related to: ${this.titleOf(id)}`);
      for (const h of cur) if (!picked.has(h)) transaction.detach('KnowledgeFor', id, h);
      for (const h of picked) if (!cur.has(h)) transaction.attach('KnowledgeFor', id, h);
      await this.runOrShow(transaction);
    }).open();
  },
} satisfies ThisType<ProjectNotebook>;
