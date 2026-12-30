// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { createInsertSchema } from 'drizzle-orm/zod';
import { ConceptDefinition } from '../ConceptDefinition.ts';
import * as Schema from '../../Schema/index.ts';

export const areaInsertSchema = createInsertSchema(Schema.Area);

export const Area = new ConceptDefinition({
  table: Schema.Area,
  schema: areaInsertSchema,
  label: 'Area'
});
