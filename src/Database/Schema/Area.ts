// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { sqliteTable } from 'drizzle-orm/sqlite-core';
import { createInsertSchema } from 'drizzle-orm/zod';
import { ConceptDefinition } from '../Core/concept_definition.ts';
import { conceptColumns } from './column.helpers.ts';


const columns = {
  ...conceptColumns
}

export const Area = sqliteTable('Area', columns);

export const areaInsertSchema = createInsertSchema(Area);

export const areaDefinition = new ConceptDefinition({
  table: Area,
  schema: areaInsertSchema,
  label: 'Area',
  deletable: true,
  rules: []
});
