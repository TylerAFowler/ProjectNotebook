// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { sqliteTable } from 'drizzle-orm/sqlite-core';
import { createInsertSchema } from 'drizzle-orm/zod';
import { conceptColumns } from './column.helpers.ts';
import { ConceptDefinition } from '../Core/concept_definition.ts';

const columns = {
  ...conceptColumns
}

export const Project = sqliteTable('Project', columns);

export const insertProjectSchema = createInsertSchema(Project)

export const projectDefinition = new ConceptDefinition({
  table: Project,
  schema: insertProjectSchema,
  label: 'Project',
  deletable: true,
  rules: []
});
