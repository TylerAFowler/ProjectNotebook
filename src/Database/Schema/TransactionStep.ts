// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { createInsertSchema } from 'drizzle-orm/zod';

type ColumnValues = Record<string, string | number | null>;

const columns = {
  txid: integer().notNull(),
  step: integer().notNull(),
  kind: text(),
  tableName: text().notNull(),
  uuid: text().notNull(),
  before: text({ mode: 'json' }).$type<ColumnValues>(),
  after: text({ mode: 'json' }).$type<ColumnValues>()
}

export const TransactionStep = sqliteTable('Transaction', columns);
export const insertTransactionStepSchema = createInsertSchema(TransactionStep);


