// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { inArray } from 'drizzle-orm';
import { check, foreignKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { createInsertSchema } from 'drizzle-orm/zod';
import { conceptColumns } from './column.helpers.ts';
import { ConceptDefinition } from '../Core/concept_definition.ts';

const columns = {
  ...conceptColumns
}

export const project = sqliteTable('project', columns);

export const insertProjectSchema = createInsertSchema(project)

export const projectDefinition = new ConceptDefinition({
  table: project,
  schema: insertProjectSchema,
  label: 'Project',
  deletable: true,
  rules: []
});
