// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { randomUUIDv7 } from 'node:crypto';
import type { SQLiteTable } from 'drizzle-orm/sqlite-core';
import type { ConceptRow } from '../../Concept/concept_definition.ts';
import { getConceptDefinition } from '../../Concept/concepts.ts';
import { objectTable } from '../../Concept/Object/object_table.ts';
import type { Transaction } from './database.ts';
import { checkRules, checkWritableFields } from './refusals.ts';

// Writes the `object` row, then the concept row; returns the new ID. `fields` holds neither `id` nor `type`.
export function createObject(tx: Transaction, type: string, fields: ConceptRow): string {
  const definition = getConceptDefinition(type);
  checkWritableFields(definition, fields);
  const id = randomUUIDv7();
  const row = { ...fields, id, type };
  checkRules(definition.rules, { kind: 'create', after: row });
  // Drizzle cannot type an insert into a table it only knows as `ConceptTable`; the fields were checked above.
  const conceptTable: SQLiteTable = definition.table;
  tx.insert(objectTable).values({ id, type }).run();
  tx.insert(conceptTable).values(row).run();
  return id;
}
