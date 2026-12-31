// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { getTableName } from 'drizzle-orm';
import type { ConceptDefinition } from './ConceptDefinition.ts';
import { Area } from './Definition/Area.ts';
import { Person } from './Definition/Person.ts';
import { Project } from './Definition/Project.ts';

const definitions: readonly ConceptDefinition[] = [Area, Person, Project];

export const ConceptMap: ReadonlyMap<string, ConceptDefinition> = new Map(
  definitions.map((definition) => [getTableName(definition.table), definition]),
);