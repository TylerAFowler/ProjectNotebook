// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { RelName } from '../../schema-types';
import type { Schema } from '../schema/Schema';
import type { Store } from '../store/Store';
import type { View, Edge } from '../store/types';
import type { Tx } from './Tx';

// The vault as the transaction will leave it: what constraints and expectations are checked against
export class TxView implements View {
  tx: Tx; S: Store; schema: Schema;
  added = new Map<RelName, Edge[]>(); // rel -> edges contributed by changed notes
  constructor(tx: Tx) {
    this.tx = tx; this.S = tx.S; this.schema = tx.S.schema;
    for (const c of tx.changes.values()) {
      if (c.kind === 'trash') continue;
      for (const e of this.S.edgesOfFm(c.id, tx.post(c.id), c.path)) { const l = this.added.get(e.rel) || []; l.push(e); this.added.set(e.rel, l); }
    }
  }
  exists(id: string | null | undefined) { return this.tx.exists(id); }
  fm(id: string | null | undefined) { return this.tx.post(id); }
  nameOf(id: string | null | undefined) { const fm = this.fm(id); if (fm && typeof fm.type === 'string') return this.schema.nameOfType(fm.type); return id && this.exists(id) && !this.tx.changes.has(id) ? this.S.nameOf(id) : null; }
  title(id: string) { return this.tx.titleOf(id); }
  hasError(id: string | null | undefined) { return this.S.hasError(id); }
  live(e: Edge) { return !this.tx.changes.has(e.via || e.from); }
  ok(rel: RelName, e: Edge) { return this.schema.relationships[rel].storage.form === 'LinkNote' ? this.exists(e.from) && this.exists(e.via) : this.exists(e.from); }
  out(rel: RelName, id: string) { return [...(this.S.out.get(rel)?.get(id) || []).filter(e => this.live(e)), ...(this.added.get(rel) || []).filter(e => e.from === id)].filter(e => this.ok(rel, e)); }
  inn(rel: RelName, id: string) { return [...(this.S.inn.get(rel)?.get(id) || []).filter(e => this.live(e)), ...(this.added.get(rel) || []).filter(e => e.to === id)].filter(e => this.ok(rel, e)); }
  target(rel: RelName, id: string) { const e = this.out(rel, id)[0]; return e && this.exists(e.to) ? e.to : null; }
}
