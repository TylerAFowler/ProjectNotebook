// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { createInsertSchema } from 'drizzle-orm/zod';
import { ConceptDefinition } from '../ConceptDefinition.ts';
import * as Schema from '../../Schema/index.ts';

export const personInsertSchema = createInsertSchema(Schema.Person);

export const Person = new ConceptDefinition({
  table: Schema.Person,
  schema: personInsertSchema,
  label: 'Person'
});
