// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { createInsertSchema } from 'drizzle-orm/zod';
import { conceptColumns } from './column.helpers.ts';
import { ConceptDefinition } from '../Core/concept_definition.ts';


const columns = {
  ...conceptColumns,
  role: text(),
  org: text(),
  email: text(),
  phone: text(),
}

export const Person = sqliteTable('Person', columns);

export const personInsertSchema = createInsertSchema(Person)

export const personDefinition = new ConceptDefinition({
  table: Person,
  schema: personInsertSchema,
  label: 'Person',
  deletable: true,
  rules: []
});

// You is a person: the same table, schema and rules.
export const youDefinition = new ConceptDefinition({
  ...personDefinition,
  label: 'You',
  deletable: false,
});
