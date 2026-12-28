// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { text, SQLiteTable, SQLiteColumn } from 'drizzle-orm/sqlite-core';
import { randomUUIDv7 } from 'node:crypto';
import { Concept } from './Concept.ts';


export interface IConceptTable extends SQLiteTable, Record<keyof typeof conceptColumns, SQLiteColumn> {}

export const conceptColumns = {
  uuid: text()
        .primaryKey()
        .$defaultFn(() => randomUUIDv7())
        .references(() => Concept.uuid, { onDelete: 'cascade' }),
  title: text().notNull(),
  created: text(),
};