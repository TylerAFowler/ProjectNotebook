// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { createInsertSchema } from 'drizzle-orm/zod';
import { ConceptDefinition } from '../ConceptDefinition.ts';
import * as Schema from '../../Schema/index.ts';

export const projectInsertSchema = createInsertSchema(Schema.Project);

export const Project = new ConceptDefinition({
  table: Schema.Project,
  schema: projectInsertSchema,
  label: 'Project'
});
