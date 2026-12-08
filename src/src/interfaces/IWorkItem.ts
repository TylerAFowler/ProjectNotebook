// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// IWorkItem (tasks, meetings, series, issues, requirements): the projects and areas it belongs to, and Related to….
// Its methods are mixed into the plugin (ProjectNotebook).
import { Transaction } from '../concepts/transactions/Transaction';
import { MultiPickDialog } from '../dialogs/MultiPickDialog';
import type ProjectNotebook from '../ProjectNotebook';
import { Derived } from '../rules/Derived';

export const IWorkItemModel = {
  // ---------- tasks ----------
  // the projects and areas it belongs to (several, none primary; a subtask: its top task's; an action item with none
  // of its own: its meeting's)
  containersOf(id: string): string[] { return [...this.store.memo('cont', id, () => Derived.containers(this.storeView(), id))]; },
  // ---------- progress notes: a list item under ## Log, newest first ----------
  // Related to… (RelatedTo, link notes): work related to projects and areas other than its parents
  pickRelated(id: string) {
    const homes = this.containersOf(id), cur = new Set(this.store.targets('RelatedTo', id));
    new MultiPickDialog(this, `${this.titleOf(id)} is related to…`, this.containers(['Project', 'Area']).filter(h => !homes.includes(h)), cur, async picked => {
      const transaction = new Transaction(this, `Related to: ${this.titleOf(id)}`);
      for (const h of cur) if (!picked.has(h)) transaction.detach('RelatedTo', id, h);
      for (const h of picked) if (!cur.has(h)) transaction.attach('RelatedTo', id, h);
      await this.runOrShow(transaction);
    }).open();
  },
} satisfies ThisType<ProjectNotebook>;
