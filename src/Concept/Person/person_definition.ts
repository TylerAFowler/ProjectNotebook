// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { IConceptDefinition } from '../concept_definition.ts';
import { personRules } from './person_rules.ts';
import { PERSON_ID_PREFIX, personTable } from './person_table.ts';

export const personDefinition: IConceptDefinition = {
  type: 'person',
  table: personTable,
  idPrefix: PERSON_ID_PREFIX,
  label: 'Person',
  deletable: true,
  rules: personRules,
};

// You is a person: the same table, ID prefix and rules.
export const youDefinition: IConceptDefinition = {
  ...personDefinition,
  type: 'you',
  label: 'You',
  deletable: false,
};
