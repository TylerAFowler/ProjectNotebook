// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { RelName } from '../../schema/schema-types';
import type { Schema } from '../../schema/Schema';
import type { Store } from '../../relationships/Store';
import type { View, Edge } from '../../relationships/types';
import type { Transaction } from './Transaction';

// ==== GROUP: Transaction view ====
// What: the vault as the transaction will leave it
// Kind: Rules engine (view)
// Why grouped: one class
export class TransactionView implements View {
  // the vault as the transaction will leave it: what constraints and expectations are checked against
  transaction: Transaction; store: Store; schema: Schema;
  added = new Map<RelName, Edge[]>(); // rel -> edges contributed by changed notes
  constructor(transaction: Transaction) {
    this.transaction = transaction; this.store = transaction.store; this.schema = transaction.store.schema;
    for (const c of transaction.changes.values()) {
      if (c.kind === 'trash') continue;
      for (const e of this.store.edgesOfFrontMatter(c.id, transaction.post(c.id), c.path)) { const l = this.added.get(e.relationship) || []; l.push(e); this.added.set(e.relationship, l); }
    }
  }
  exists(id: string | null | undefined) { return this.transaction.exists(id); }
  frontMatter(id: string | null | undefined) { return this.transaction.post(id); }
  nameOf(id: string | null | undefined) { const fm = this.frontMatter(id); if (fm && typeof fm.type === 'string') return this.schema.nameOfType(fm.type); return id && this.exists(id) && !this.transaction.changes.has(id) ? this.store.nameOf(id) : null; }
  title(id: string) { return this.transaction.titleOf(id); }
  hasError(id: string | null | undefined) { return this.store.hasError(id); }
  live(e: Edge) { return !this.transaction.changes.has(e.via || e.from); }
  edgeExists(rel: RelName, e: Edge) { return this.schema.relationships[rel].storage.form === 'LinkNote' ? this.exists(e.from) && this.exists(e.via) : this.exists(e.from); }
  outgoing(rel: RelName, id: string) { return [...(this.store.outgoing.get(rel)?.get(id) || []).filter(e => this.live(e)), ...(this.added.get(rel) || []).filter(e => e.from === id)].filter(e => this.edgeExists(rel, e)); }
  incoming(rel: RelName, id: string) { return [...(this.store.incoming.get(rel)?.get(id) || []).filter(e => this.live(e)), ...(this.added.get(rel) || []).filter(e => e.to === id)].filter(e => this.edgeExists(rel, e)); }
  target(rel: RelName, id: string) { const e = this.outgoing(rel, id)[0]; return e && this.exists(e.to) ? e.to : null; }
}
// ==== END GROUP: Transaction view ====
