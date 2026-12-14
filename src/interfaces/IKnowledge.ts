// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// IKnowledge (Note, Runbook, Write-up, File path, Web link): knowledge of a project or area, Related to…, delete (the note only).
// Its methods are mixed into the plugin (ProjectNotebook).
import { Transaction } from '../old_concepts/transactions/Transaction';
import { MultiPickDialog } from '../dialogs/MultiPickDialog';
import type ProjectNotebook from '../ProjectNotebook';
import { KNOWLEDGE, TYPE_LABEL } from '../shared/constants';

export const IKnowledgeModel = {
  // ==== GROUP: Knowledge lists ====
  // What: knowledge of a project or area; every knowledge item
  // Kind: Queries (interface)
  // Why grouped: both list knowledge
  knowledgeOf(host: string) {
    // the items it is a parent of, and the items related to it (KnowledgeFor)
    return { items: this.byTitle(this.store.sources('KnowledgeIn', host)), related: this.byTitle(this.store.sources('KnowledgeFor', host)) };
  },
  knowledgeAll(includeArchived = false) { return this.byTitle(KNOWLEDGE.flatMap(n => this.ofName(n, includeArchived))); },
  // ==== END GROUP: Knowledge lists ====
  // ==== GROUP: Delete ====
  // What: delete a knowledge item (the note only)
  // Kind: Operations (interface)
  // Why grouped: its delete path
  async deleteSimple(id: string) {
    // the note only, never a file or page it points at
    const name = this.titleOf(id), transaction = new Transaction(this, `Delete ${TYPE_LABEL[this.nameOf(id)!] || 'note'}: ${name}`);
    transaction.detachAllLinkNotes(id); transaction.trash(id);
    const r = await this.runOrShow(transaction); if (!r?.ok) return;
    await this.refreshTrash(); this.choiceNotice(`Deleted ${name}.`, [['Undo', () => this.undoLast()]], 10000);
  },
  // ==== END GROUP: Delete ====
  // ==== GROUP: Related to… ====
  // What: the knowledge "Related to…" picker (KnowledgeFor)
  // Kind: Views (UI action, interface)
  // Why grouped: one picker; the work items' pickRelated is in IWorkItem
  pickKnowledgeFor(id: string) {
    const cur = new Set(this.store.targets('KnowledgeFor', id)), homes = this.ownParentsOf(id);
    new MultiPickDialog(this, `${this.titleOf(id)} is related to…`, this.containers(['Project', 'Area']).filter(h => !homes.includes(h)), cur, async picked => {
      const transaction = new Transaction(this, `Knowledge related to: ${this.titleOf(id)}`);
      for (const h of cur) if (!picked.has(h)) transaction.detach('KnowledgeFor', id, h);
      for (const h of picked) if (!cur.has(h)) transaction.attach('KnowledgeFor', id, h);
      await this.runOrShow(transaction);
    }).open();
  },
  // ==== END GROUP: Related to… ====
} satisfies ThisType<ProjectNotebook>;
