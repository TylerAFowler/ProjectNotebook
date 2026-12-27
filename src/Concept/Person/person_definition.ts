// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { ConceptDefinition } from '../concept_definition.ts';
import { newPersonSchema, personTable } from './person_table.ts';

export const personDefinition = new ConceptDefinition({
  type: 'person',
  table: personTable,
  schema: newPersonSchema,
  label: 'Person',
  deletable: true,
  rules: []
});

// You is a person: the same table, schema and rules.
export const youDefinition = new ConceptDefinition({
  ...personDefinition,
  type: 'you',
  label: 'You',
  deletable: false,
});
