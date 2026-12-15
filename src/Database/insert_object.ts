// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { eq, type InferInsertModel } from 'drizzle-orm';
import type { SQLiteColumn, SQLiteTable } from 'drizzle-orm/sqlite-core';
import { runTransaction, type Database, type Transaction } from './database.ts';
import { makeObjectId } from './object_id.ts';
import { objectTable } from './object_table.ts';

// A table whose rows are objects: its `id` and `type` point at the row in `object`.
export type ConceptTable = SQLiteTable & {
  id: SQLiteColumn;
  type: SQLiteColumn;
};

// A concept row as written: the ID is made by `insertObject`.
export type NewConceptRow<TTable extends ConceptTable> = Omit<InferInsertModel<TTable>, 'id'> & { type: string };

// Writes the `object` row, then the concept row, in one transaction; returns the new ID.
export function insertObject<TTable extends ConceptTable>(
  db: Database,
  table: TTable,
  idPrefix: string,
  row: NewConceptRow<TTable>,
): string {
  // Drizzle cannot type an insert into a table it only knows as a type parameter; `row` was checked against the
  // table where `insertObject` is called.
  const conceptTable: SQLiteTable = table;
  return runTransaction(db, (tx) => {
    const id = pickFreeObjectId(tx, idPrefix);
    tx.insert(objectTable).values({ id, type: row.type }).run();
    tx.insert(conceptTable).values({ ...row, id }).run();
    return id;
  });
}

function pickFreeObjectId(tx: Transaction, idPrefix: string): string {
  // Two objects made in the same second share all but the three random characters.
  for (;;) {
    const id = makeObjectId(idPrefix);
    if (!objectIdExists(tx, id)) {
      return id;
    }
  }
}

function objectIdExists(tx: Transaction, id: string): boolean {
  const found = tx.select({ id: objectTable.id }).from(objectTable).where(eq(objectTable.id, id)).get();
  return found !== undefined;
}
