// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { RelName, ObjectName } from '../schema/schema-types';
import type { FrontMatter } from '../Concept/propertyValues';
import type { Schema } from '../schema/Schema';

// ==== GROUP: Edges and views ====
// What: one stored link; a resolved link; the view rules read the vault through
// Kind: Definition (types)
// Why grouped: the relationship engine's shared shapes
// one link between two objects, as stored: a pointer property on the From note (via null) or a link note (via its ID)
export interface Edge { relationship: RelName; from: string; to: string | null; text: string; via: string | null; attributes: FrontMatter; bad?: boolean }
export interface Resolved { to: string | null; text: string; bad?: boolean; typed?: boolean }
// the vault read the same way now (StoreView) or as a transaction will leave it (TransactionView): what rules are checked on
export interface View {
  schema: Schema;
  exists(id: string | null | undefined): boolean;
  frontMatter(id: string | null | undefined): FrontMatter | null | undefined;
  nameOf(id: string | null | undefined): ObjectName | null;
  title(id: string): string;
  hasError(id: string | null | undefined): boolean; // a property error: broken YAML or a value of the wrong type
  outgoing(rel: RelName, id: string): Edge[];
  incoming(rel: RelName, id: string): Edge[];
  target(rel: RelName, id: string): string | null;
}
// ==== END GROUP: Edges and views ====
