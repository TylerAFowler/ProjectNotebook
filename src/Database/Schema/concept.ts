// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { blob, sqliteTable, text} from 'drizzle-orm/sqlite-core';
import { randomUUIDv7 } from 'node:crypto';

const columns = { 
  uuid: text().primaryKey().$defaultFn(() => randomUUIDv7()),
  type: text().notNull(),
}

export const concept = sqliteTable('concept', columns);



// Every type of object. A type missing here cannot be updated or deleted.
// export const CONCEPT_DEFINITIONS: readonly ConceptDefinition[] = [
//   Area.definition,
//   Person.definition,
//   Person.youDefinition,
//   Project.definition,
// ];

