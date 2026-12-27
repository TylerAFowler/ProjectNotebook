// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { ConceptDefinition } from '../concept_definition.ts';
import { newProjectSchema, projectTable } from './project_table.ts';

export const projectDefinition = new ConceptDefinition({
  type: 'project',
  table: projectTable,
  schema: newProjectSchema,
  label: 'Project',
  deletable: true,
  rules: []
});
