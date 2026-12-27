// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { ConceptDefinition } from '../concept_definition.ts';
import { newAreaSchema, areaTable } from './area_table.ts';

export const areaDefinition = new ConceptDefinition({
  type: 'area',
  table: areaTable,
  schema: newAreaSchema,
  label: 'Area',
  deletable: true,
  rules: []
});
