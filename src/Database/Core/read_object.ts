// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { eq } from 'drizzle-orm';
import type { SQLiteTable } from 'drizzle-orm/sqlite-core';
import type { ConceptRow, IConceptDefinition } from '../../Concept/concept_definition.ts';
import { getConceptDefinition } from '../../Concept/concepts.ts';
import { objectTable } from '../../Concept/Object/object_table.ts';
import type { Transaction } from './database.ts';

// The definition of the type the object has now, as the `object` table records it.
export function findObjectDefinition(tx: Transaction, id: string): IConceptDefinition {
  const row = tx.select({ type: objectTable.type }).from(objectTable).where(eq(objectTable.id, id)).get();
  if (row === undefined) {
    throw new Error(`No object has the ID ${id}.`);
  }
  return getConceptDefinition(row.type);
}

export function readConceptRow(tx: Transaction, definition: IConceptDefinition, id: string): ConceptRow {
  // Drizzle cannot type a select from a table it only knows as `ConceptTable`.
  const conceptTable: SQLiteTable = definition.table;
  const row = tx.select().from(conceptTable).where(eq(definition.table.id, id)).get();
  if (row === undefined) {
    throw new Error(`The ${definition.label} with the ID ${id} has no row in its table.`);
  }
  return row;
}
