// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { eq } from 'drizzle-orm';
import type { SQLiteTable } from 'drizzle-orm/sqlite-core';
import type { ConceptRow } from '../../Concept/index.ts';
import type { Transaction } from './database.ts';
import { findObjectDefinition, readConceptRow } from './read_object.ts';
import { checkRules, checkWritableFields } from '../../Database/Core/refusals.ts';

// Writes only the fields given, so a field changed by someone else in the meantime is kept. A field set to
// `undefined` counts as not given; `null` clears it.
export function updateObject(tx: Transaction, id: string, fields: ConceptRow): void {
  const definition = findObjectDefinition(tx, id);
  checkWritableFields(definition, fields);
  const given = dropUndefined(fields);
  if (Object.keys(given).length === 0) {
    return;
  }
  const before = readConceptRow(tx, definition, id);
  checkRules(definition.rules, { kind: 'update', before, after: { ...before, ...given } });
  // Drizzle cannot type an update of a table it only knows as `ConceptTable`; the fields were checked above.
  const conceptTable: SQLiteTable = definition.table;
  tx.update(conceptTable).set(given).where(eq(definition.table.id, id)).run();
}

function dropUndefined(fields: ConceptRow): ConceptRow {
  const entries = Object.entries(fields).filter(([, value]) => value !== undefined);
  return Object.fromEntries(entries);
}
