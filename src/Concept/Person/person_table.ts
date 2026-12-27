// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { inArray, sql } from 'drizzle-orm';
import { check, foreignKey, sqliteTable, text, uniqueIndex, primaryKey } from 'drizzle-orm/sqlite-core';
import { objectTable } from '../Object/object_table.ts';
import { randomUUIDv7 } from 'node:crypto';
import { createInsertSchema } from 'drizzle-orm/zod';
import type { z } from 'zod';

const PERSON_TYPES = ['person', 'you'] as const;

const columns = {
  uuid: text().primaryKey().$defaultFn(() => randomUUIDv7()),
  type: text({ enum: PERSON_TYPES }).notNull(),
  title: text().notNull(),
  role: text(),
  org: text(),
  email: text(),
  phone: text(),
  created: text()
}

export const personTable = sqliteTable('person', columns, (table) => [
  check('person_type', inArray(table.type, PERSON_TYPES).inlineParams()),
  foreignKey({
    columns: [table.uuid, table.type],
    foreignColumns: [objectTable.uuid, objectTable.type],
  }).onDelete('cascade'),
  uniqueIndex('person_only_one_you').on(table.type).where(sql`${table.type} = 'you'`),
]);

export const newPersonSchema = createInsertSchema(personTable)
  .omit({ uuid: true, type: true, created: true});
  
export type NewPerson = z.infer<typeof newPersonSchema>;