// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { SQLiteColumn, SQLiteTable } from 'drizzle-orm/sqlite-core';

// A table whose rows are objects: its `id` and `type` point at the row in `object`.
export type ConceptTable = SQLiteTable & {
  id: SQLiteColumn;
  type: SQLiteColumn;
};

// A concept row by column key, as the steps read or are about to write it.
export type ConceptRow = Readonly<Record<string, unknown>>;

// What a rule is asked to judge. `before` is the row as stored; `after` the row as it would be once written.
export type ConceptChange =
  | { readonly kind: 'create'; readonly after: ConceptRow }
  | { readonly kind: 'update' | 'change_type'; readonly before: ConceptRow; readonly after: ConceptRow }
  | { readonly kind: 'delete'; readonly before: ConceptRow };

// Returns why the change is refused, or nothing to allow it. Rules judge only the change: they never read the
// database, so a concept never depends on `Database/`.
export type ConceptRule = (change: ConceptChange) => string | undefined;

// What the generic steps need to know about one type of object.
export interface IConceptDefinition {
  readonly type: string;
  readonly table: ConceptTable;
  readonly idPrefix: string;
  readonly label: string;
  readonly deletable: boolean;
  readonly rules: readonly ConceptRule[];
}
