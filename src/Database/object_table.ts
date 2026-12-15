// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { sql } from 'drizzle-orm';
import { check, sqliteTable, text, unique } from 'drizzle-orm/sqlite-core';

// Every object has a row here; each concept table points at it by (id, type), so a concept row cannot exist without
// one, and deleting it removes the concept row. No check lists the allowed types: it would change with every concept.
export const objectTable = sqliteTable('object', {
  id: text().primaryKey(),
  type: text().notNull(),
}, (table) => [
  unique().on(table.id, table.type),
  // A text primary key accepts NULL in SQLite, and drizzle-kit writes no NOT NULL on a primary key.
  check('object_id_not_null', sql`${table.id} IS NOT NULL`),
]);
