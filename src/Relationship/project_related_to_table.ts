// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { sqliteTable, text, unique } from 'drizzle-orm/sqlite-core';
import { createInsertSchema } from 'drizzle-orm/zod';
import { randomUUIDv7 } from 'node:crypto';
import { Area, Project } from '../Database/Schema/index.ts';
import { definition as projectInArea } from './project_in_area_table.ts';
import { RelationshipDefinition } from './relationship_definition.ts';

const columns = {
  uuid: text().primaryKey().$defaultFn(() => randomUUIDv7()),
  from: text().notNull().references(() => Project.table.uuid, { onDelete: 'cascade' }),
  to: text().notNull().references(() => Area.table.uuid, { onDelete: 'cascade' }),
}

export const table = sqliteTable('project_related_to', columns, (table) => [
  unique().on(table.from, table.to),
]);

export const newSchema = createInsertSchema(table)
  .omit({ uuid: true });

export const definition = new RelationshipDefinition({
  table,
  schema: newSchema,
  label: 'Project related to area',
  kind: 'association',
  from: Project.definition,
  excludedBy: [projectInArea],
});
