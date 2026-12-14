// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { titleText } from '../Concept/propertyValues';
import type { Schema } from '../schema/Schema';
import type { Store } from '../relationships/Store';
import type { View, Edge } from '../relationships/types';

// ==== GROUP: Store view ====
// What: the vault as it is now, read like a transaction's overlay view
// Kind: Rules engine (view)
// Why grouped: one class
export class StoreView implements View {
  // the vault as it is now, with the same reading interface as a transaction's overlay view
  store: Store; schema: Schema;
  constructor(store: Store) { this.store = store; this.schema = store.schema; }
  exists(id: string | null | undefined) { return this.store.exists(id); }
  frontMatter(id: string | null | undefined) { return this.store.frontMatter(id); }
  nameOf(id: string | null | undefined) { return this.store.nameOf(id); }
  title(id: string) { return titleText(this.store.frontMatter(id)?.title, id); }
  hasError(id: string | null | undefined) { return this.store.hasError(id); }
  outgoing(rel: Edge['relationship'], id: string) { return this.store.outEdges(rel, id); }
  incoming(rel: Edge['relationship'], id: string) { return this.store.inEdges(rel, id); }
  target(rel: Edge['relationship'], id: string) { return this.store.target(rel, id); }
}
// ==== END GROUP: Store view ====
