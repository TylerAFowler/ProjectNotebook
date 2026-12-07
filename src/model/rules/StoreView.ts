// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { titleText } from '../properties';
import type { Schema } from '../schema/Schema';
import type { Store } from '../store/Store';
import type { View, Edge } from '../store/types';

// The vault as it is now, with the same reading interface as a transaction's overlay view
export class StoreView implements View {
  S: Store; schema: Schema;
  constructor(S: Store) { this.S = S; this.schema = S.schema; }
  exists(id: string | null | undefined) { return this.S.exists(id); }
  fm(id: string | null | undefined) { return this.S.fm(id); }
  nameOf(id: string | null | undefined) { return this.S.nameOf(id); }
  title(id: string) { return titleText(this.S.fm(id)?.title, id); }
  hasError(id: string | null | undefined) { return this.S.hasError(id); }
  out(rel: Edge['rel'], id: string) { return this.S.outEdges(rel, id); }
  inn(rel: Edge['rel'], id: string) { return this.S.inEdges(rel, id); }
  target(rel: Edge['rel'], id: string) { return this.S.target(rel, id); }
}
