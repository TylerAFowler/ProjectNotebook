// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { inArray } from 'drizzle-orm';
import { check, foreignKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { objectTable } from '../Object/object_table.ts';
import { randomUUIDv7 } from 'node:crypto';
import { createInsertSchema } from 'drizzle-orm/zod';
import type { z } from 'zod';

const AREA_TYPES = ['area'] as const;

const columns = {
  uuid: text().primaryKey().$defaultFn(() => randomUUIDv7()),
  type: text({ enum: AREA_TYPES }).notNull(),
  title: text().notNull(),
  created: text()
}

export const areaTable = sqliteTable('area', columns, (table) => [
  check('area_type', inArray(table.type, AREA_TYPES).inlineParams()),
  foreignKey({
    columns: [table.uuid, table.type],
    foreignColumns: [objectTable.uuid, objectTable.type],
  }).onDelete('cascade'),
]);

export const newAreaSchema = createInsertSchema(areaTable)
  .omit({ uuid: true, type: true, created: true });

export type NewArea = z.infer<typeof newAreaSchema>;
