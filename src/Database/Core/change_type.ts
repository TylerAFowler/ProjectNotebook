// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { eq, sql } from 'drizzle-orm';
import type { SQLiteTable } from 'drizzle-orm/sqlite-core';
import { getConceptDefinition } from '../../Concept/concepts.ts';
import { objectTable } from '../../Concept/Object/object_table.ts';
import type { Transaction } from './database.ts';
import { findObjectDefinition, readConceptRow } from './read_object.ts';
import { checkRules, RefusedError } from './refusals.ts';

// Gives an object another type stored in the same table (person ↔ you); moving a row to another table is not part
// of the design. Both types' rules judge the change. The action must run with `deferForeignKeys`: between the two
// writes, `object` and the concept row disagree on the type.
export function changeType(tx: Transaction, id: string, newType: string): void {
  checkForeignKeysDeferred(tx);
  const oldDefinition = findObjectDefinition(tx, id);
  const newDefinition = getConceptDefinition(newType);
  if (newDefinition.type === oldDefinition.type) {
    return;
  }
  if (newDefinition.table !== oldDefinition.table) {
    throw new RefusedError(`A ${oldDefinition.label} cannot become a ${newDefinition.label}.`);
  }
  const before = readConceptRow(tx, oldDefinition, id);
  const rules = new Set([...oldDefinition.rules, ...newDefinition.rules]);
  checkRules([...rules], { kind: 'change_type', before, after: { ...before, type: newType } });
  // Drizzle cannot type an update of a table it only knows as `ConceptTable`.
  const conceptTable: SQLiteTable = newDefinition.table;
  tx.update(objectTable).set({ type: newType }).where(eq(objectTable.id, id)).run();
  tx.update(conceptTable).set({ type: newType }).where(eq(newDefinition.table.id, id)).run();
}

function checkForeignKeysDeferred(tx: Transaction): void {
  // The step does not turn deferral on itself: that would change how every later step of the action is checked.
  const row = tx.get(sql`PRAGMA defer_foreign_keys`);
  if (row?.defer_foreign_keys !== 1) {
    throw new Error('changeType needs a transaction run with deferForeignKeys.');
  }
}
