// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { IConceptDefinition } from '../concept_definition.ts';
import { personTable } from './person_table.ts';

export const personDefinition: IConceptDefinition = {
  type: 'person',
  table: personTable,
  label: 'Person',
  deletable: true,
  rules: []
};

// You is a person: the same table and rules.
export const youDefinition: IConceptDefinition = {
  ...personDefinition,
  type: 'you',
  label: 'You',
  deletable: false,
};
