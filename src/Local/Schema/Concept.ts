// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { sqliteTable, text} from 'drizzle-orm/sqlite-core';

const columns = { 
  uuid: text().primaryKey(),
  conceptName: text().notNull(),
}

export const Concept = sqliteTable('Concept', columns);



// Every type of object. A type missing here cannot be updated or deleted.
// export const CONCEPT_DEFINITIONS: readonly ConceptDefinition[] = [
//   Area.definition,
//   Person.definition,
//   Person.youDefinition,
//   Project.definition,
// ];

