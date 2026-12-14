// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { Transaction } from '../../old_concepts/transactions/Transaction';
import type { TransactionView } from '../../old_concepts/transactions/TransactionView';
import { Derived } from '../Derived';
import { Constraint } from '../Rule';
import type { Found } from '../Rule';
import { StoreView } from '../StoreView';

// ==== GROUP: C-archived-read-only ====
// What: archived things are read-only for our actions
// Kind: Rules (constraint)
// Why grouped: one rule per file
export class ArchivedReadOnly extends Constraint {
  // their own content (title, properties, body) cannot change. Links are free, whichever side they are stored on: link
  // notes, relationship pointers and their link attributes, the archive mark itself, and link words rewritten after a
  // title change (maintenance). Obsidian's own editor is not blocked. Deleting is not a content change
  check(v: TransactionView, transaction: Transaction) {
    const out: Found[] = [], store = transaction.store, base = new StoreView(store);
    for (const c of transaction.changes.values()) {
      if (c.link || c.kind !== 'modify' || c.maintenance) continue;
      const n = store.nameOf(c.id); if (!n || !Derived.archived(base, c.id)) continue;
      const free = new Set<string>();
      for (const r of store.schema.pointersOf.get(n) || []) { free.add(r.storage.property!); for (const la of r.link_attributes) free.add(la.name); }
      const before = store.writeBase(c.id) || {}, after = transaction.post(c.id) || {};
      const content = [...new Set([...Object.keys(before), ...Object.keys(after)])].some(k => !free.has(k) && JSON.stringify(before[k]) !== JSON.stringify(after[k]));
      if (content || c.bodyOps.length) out.push({ id: c.id, message: `${v.title(c.id)} is archived. Restore it to change it.` });
    }
    return out;
  }
}
// ==== END GROUP: C-archived-read-only ====
