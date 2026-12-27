// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { inArray } from 'drizzle-orm';
import { check, foreignKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { objectTable } from '../Object/object_table.ts';
import { randomUUIDv7 } from 'node:crypto';
import { createInsertSchema } from 'drizzle-orm/zod';
import type { z } from 'zod';

const PROJECT_TYPES = ['project'] as const;

const columns = {
  uuid: text().primaryKey().$defaultFn(() => randomUUIDv7()),
  type: text({ enum: PROJECT_TYPES }).notNull(),
  title: text().notNull(),
  created: text()
}

export const projectTable = sqliteTable('project', columns, (table) => [
  check('project_type', inArray(table.type, PROJECT_TYPES).inlineParams()),
  foreignKey({
    columns: [table.uuid, table.type],
    foreignColumns: [objectTable.uuid, objectTable.type],
  }).onDelete('cascade'),
]);

export const newProjectSchema = createInsertSchema(projectTable)
  .omit({ uuid: true, type: true, created: true });

export type NewProject = z.infer<typeof newProjectSchema>;
