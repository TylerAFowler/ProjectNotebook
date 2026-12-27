// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import * as ProjectInArea from './project_in_area_table.ts';
import * as ProjectPerson from './project_person_table.ts';
import * as ProjectRelatedTo from './project_related_to_table.ts';
import type { RelationshipDefinition } from './relationship_definition.ts';

// Every relationship. The links of one missing here are not found when an object is deleted.
export const RELATIONSHIP_DEFINITIONS: readonly RelationshipDefinition[] = [
  ProjectInArea.definition,
  ProjectPerson.definition,
  ProjectRelatedTo.definition,
];
