// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { inArray, sql } from 'drizzle-orm';
import { check, foreignKey, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { objectIdGlob } from '../../Database/object_id.ts';
import { objectTable } from '../../Database/object_table.ts';

export const PERSON_ID_PREFIX = 'PE-';
const PERSON_TYPES = ['person', 'you'] as const;

// You is a person whose type is `you`.
export const personTable = sqliteTable('person', {
  id: text().primaryKey(),
  type: text({ enum: PERSON_TYPES }).notNull(),
  title: text().notNull(),
  created: text(),
  role: text(),
  org: text(),
  email: text(),
  phone: text(),
}, (table) => [
  // A text primary key accepts NULL in SQLite, and drizzle-kit writes no NOT NULL on a primary key.
  check('person_id_not_null', sql`${table.id} IS NOT NULL`),
  // Values inlined: drizzle-kit would otherwise write them as `?` parameters, which a CHECK cannot have.
  check('person_id_format', sql`${table.id} GLOB ${objectIdGlob(PERSON_ID_PREFIX)}`.inlineParams()),
  check('person_type', inArray(table.type, PERSON_TYPES).inlineParams()),
  check('person_title_not_blank', sql`trim(${table.title}) <> ''`),
  foreignKey({
    columns: [table.id, table.type],
    foreignColumns: [objectTable.id, objectTable.type],
  }).onDelete('cascade'),
  uniqueIndex('person_only_one_you').on(table.type).where(sql`${table.type} = 'you'`),
]);
