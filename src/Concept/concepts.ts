// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { IConceptDefinition } from './concept_definition.ts';
import { personDefinition, youDefinition } from './Person/person_definition.ts';

// Every type of object. A type missing here cannot be written by the steps.
const CONCEPT_DEFINITIONS: readonly IConceptDefinition[] = [personDefinition, youDefinition];

export function getConceptDefinition(type: string): IConceptDefinition {
  const definition = CONCEPT_DEFINITIONS.find((candidate) => candidate.type === type);
  if (definition === undefined) {
    throw new Error(`No concept has the type ${type}.`);
  }
  return definition;
}
