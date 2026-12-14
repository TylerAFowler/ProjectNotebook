// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// IContainer (Project, Area, External project): Move contents to…, the delete dialog and what "Delete everything" deletes.
// Its methods are mixed into the plugin (ProjectNotebook).
import { Transaction } from '../old_concepts/transactions/Transaction';
import { ask } from '../dialogs/AskDialog';
import { PickPalette } from '../palettes/PickPalette';
import type ProjectNotebook from '../ProjectNotebook';
import type { RelName } from '../schema/schema-types';
import type { RelationshipDefinition } from '../schema/SchemaJson';
import { TYPE_LABEL } from '../shared/constants';
import { plural } from '../shared/util';

export const IContainerModel = {
  // ==== GROUP: Move contents ====
  // What: move a container's contents to another container, with its picker
  // Kind: Operations and UI action (interface)
  // Why grouped: the Move contents to… path
  moveContentsIn(transaction: Transaction, id: string, target: string) {
    // each part's link to this container is replaced by a link to the target when the relationship takes it; its other
    // parents stay; a part already in the target just loses this link. Related links are not moved. Action items that
    // use the meeting's projects follow their meeting
    const tn = this.nameOf(target), moved: { relationship: RelName; id: string }[] = [];
    for (const [rn, r] of Object.entries(this.store.schema.relationships) as [RelName, RelationshipDefinition][]) {
      if (r.kind !== 'Composition' || r.storage.form !== 'LinkNote' || !r.to.types.includes(this.nameOf(id)!)) continue;
      for (const x of this.store.sources(rn, id)) {
        if (!r.to.types.includes(tn!)) continue;
        transaction.detach(rn, x, id);
        if (this.store.targets(rn, x).includes(target)) continue;
        if (rn === 'TaskIn') { this.attachHome(transaction, x, target, moved.filter(m => m.relationship === 'TaskIn').length); } else transaction.attach(rn, x, target);
        moved.push({ relationship: rn, id: x });
      }
    }
    return moved;
  },
  async moveContentsTo(id: string, target: string) {
    const transaction = new Transaction(this, `Move contents of ${this.titleOf(id)} to ${this.titleOf(target)}`);
    this.moveContentsIn(transaction, id, target);
    const r = await this.runOrShow(transaction); if (r?.ok) this.choiceNotice(`Moved the contents of ${this.titleOf(id)} to ${this.titleOf(target)}.`, [['Undo', () => this.undoLast()]], 8000);
    return !!r?.ok;
  },
  pickContainerFor(id: string, title: string, then: (target: string) => unknown) {
    new PickPalette(this, this.containers(['Project', 'Area']).filter(c => c !== id).map(c => ({ label: this.titleOf(c), sub: TYPE_LABEL[this.nameOf(c)!], id: c })), title, it => then(it.id!)).open();
  },
  // ==== END GROUP: Move contents ====
  // ==== GROUP: Delete a container ====
  // What: what "Delete everything" deletes; the delete dialog; finishing the delete
  // Kind: Operations (interface)
  // Why grouped: the container delete path
  deleteSet(id: string) {
    // what "Delete everything" deletes: the container, and every part whose parents are all being deleted (repeated
    // down the tree); parts with another parent only lose the link
    const set = new Set([id]); let grew = true;
    while (grew) { grew = false; for (const x of [...set]) for (const y of this.partsOf(x)) if (!set.has(y) && this.parentsOf(y).every(p => set.has(p))) { set.add(y); grew = true; } }
    return set;
  },
  async deleteContainer(id: string) {
    // Move its contents to… · Archive · Delete everything · Back
    const name = this.titleOf(id), set = this.deleteSet(id), gone = [...set].filter(x => x !== id), keep = this.partsOf(id).filter(x => !set.has(x));
    const count = (ids: string[]) => { const by: Record<string, number> = {}; for (const x of ids) { const n = TYPE_LABEL[this.nameOf(x)!] || 'note'; by[n] = (by[n] || 0) + 1; } return Object.entries(by).map(([n, k]) => plural(k, n, n.endsWith('y') ? n.slice(0, -1) + 'ies' : undefined)).join(', '); };
    const what = [gone.length && `It holds ${count(gone)} only here.`, keep.length && `${count(keep)} also in other places keep those.`].filter(Boolean).join(' ') || 'It is empty.';
    const a = await ask(this, `Delete ${name}?`, what, [['move', 'Move its contents to…'], ['archive', 'Archive', { cta: true }], ['delete', 'Delete everything', { warning: true }], ['back', 'Back', { cancel: true }]]);
    if (!a || a === 'back') return;
    if (a === 'archive') return this.archive(id);
    if (a === 'move') {
      return this.pickContainerFor(id, `Move the contents of ${name} to…`, async target => {
        const transaction = new Transaction(this, `Delete ${name} (contents moved to ${this.titleOf(target)})`);
        this.moveContentsIn(transaction, id, target);
        await this.finishContainerDelete(transaction, id, true);
      });
    }
    const transaction = new Transaction(this, `Delete ${name} and everything only in it`);
    for (const x of gone) { transaction.detachAllLinkNotes(x); transaction.trash(x); if (this.nameOf(x) === 'Meeting') for (const t of this.store.sources('TaskFromMeeting', x)) if (!set.has(t)) transaction.detach('TaskFromMeeting', t, x); }
    await this.finishContainerDelete(transaction, id, false);
  },
  async finishContainerDelete(transaction: Transaction, id: string, moved: boolean) {
    const name = this.titleOf(id);
    transaction.detachAllLinkNotes(id); transaction.trash(id);
    const r = await this.runOrShow(transaction); if (!r?.ok) return;
    await this.refreshTrash();
    this.choiceNotice(`Deleted ${name}${moved ? '; its contents were moved' : ''}.`, [['Undo', () => this.undoLast()]], 10000);
  },
  // ==== END GROUP: Delete a container ====
} satisfies ThisType<ProjectNotebook>;
