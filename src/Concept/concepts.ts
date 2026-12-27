// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import * as Area from './Area/index.ts';
import type { ConceptDefinition } from './concept_definition.ts';
import * as Person from './Person/index.ts';
import * as Project from './Project/index.ts';

// Every type of object. A type missing here cannot be updated or deleted.
export const CONCEPT_DEFINITIONS: readonly ConceptDefinition[] = [
  Area.definition,
  Person.definition,
  Person.youDefinition,
  Project.definition,
];
