// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { sqliteTable, text, unique } from 'drizzle-orm/sqlite-core';
import { createInsertSchema } from 'drizzle-orm/zod';
import { randomUUIDv7 } from 'node:crypto';
import { Person, Project } from '../Database/Schema/index.ts';
import { RelationshipDefinition } from './relationship_definition.ts';

const columns = {
  uuid: text().primaryKey().$defaultFn(() => randomUUIDv7()),
  from: text().notNull().references(() => Project.table.uuid, { onDelete: 'cascade' }),
  to: text().notNull().references(() => Person.table.uuid, { onDelete: 'cascade' }),
}

export const table = sqliteTable('project_person', columns, (table) => [
  unique().on(table.from, table.to),
]);

export const newSchema = createInsertSchema(table)
  .omit({ uuid: true });

export const definition = new RelationshipDefinition({
  table,
  schema: newSchema,
  label: 'Person on project',
  kind: 'association',
  from: Project.definition,
  excludedBy: [],
});
