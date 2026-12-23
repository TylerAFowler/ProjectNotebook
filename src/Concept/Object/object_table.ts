// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { sqliteTable, text, unique } from 'drizzle-orm/sqlite-core';
import { randomUUIDv7 } from 'node:crypto';

const columns = { 
  uuid: text().primaryKey().$defaultFn(() => randomUUIDv7()),
  type: text().notNull(),
}

export const objectTable = sqliteTable('object', columns, (table) => [
    unique().on(table.uuid, table.type)
]);

