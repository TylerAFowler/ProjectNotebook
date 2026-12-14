// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// IWorkItem (tasks, meetings, series, issues, requirements): the projects and areas it belongs to, and Related to….
// Its methods are mixed into the plugin (ProjectNotebook).
import { Transaction } from '../old_concepts/transactions/Transaction';
import { MultiPickDialog } from '../dialogs/MultiPickDialog';
import type ProjectNotebook from '../ProjectNotebook';
import { Derived } from '../rules/Derived';

export const IWorkItemModel = {
  // ==== GROUP: Containers ====
  // What: the projects and areas a work item belongs to
  // Kind: Queries (interface)
  // Why grouped: one answer
  containersOf(id: string): string[] {
    // several, none primary; a subtask: its top task's; an action item with none of its own: its meeting's
    return [...this.store.memo('cont', id, () => Derived.containers(this.storeView(), id))];
  },
  // ==== END GROUP: Containers ====
  // ==== GROUP: Related to… ====
  // What: the work item "Related to…" picker (RelatedTo)
  // Kind: Views (UI action, interface)
  // Why grouped: one picker
  pickRelated(id: string) {
    // work related to projects and areas other than its parents (RelatedTo, link notes)
    const homes = this.containersOf(id), cur = new Set(this.store.targets('RelatedTo', id));
    new MultiPickDialog(this, `${this.titleOf(id)} is related to…`, this.containers(['Project', 'Area']).filter(h => !homes.includes(h)), cur, async picked => {
      const transaction = new Transaction(this, `Related to: ${this.titleOf(id)}`);
      for (const h of cur) if (!picked.has(h)) transaction.detach('RelatedTo', id, h);
      for (const h of picked) if (!cur.has(h)) transaction.attach('RelatedTo', id, h);
      await this.runOrShow(transaction);
    }).open();
  },
  // ==== END GROUP: Related to… ====
} satisfies ThisType<ProjectNotebook>;
