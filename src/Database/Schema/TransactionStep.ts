// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { integer, sqliteTable, text, primaryKey, foreignKey } from 'drizzle-orm/sqlite-core';
import { createInsertSchema } from 'drizzle-orm/zod';
import { Transaction } from './Transaction';

type ColumnValues = Record<string, string | number | null>;

const columns = {
  txid: integer(),
  step: integer().notNull(),
  kind: text(),
  tableName: text().notNull(),
  uuid: text().notNull(),
  before: text({ mode: 'json' }).$type<ColumnValues>(),
  after: text({ mode: 'json' }).$type<ColumnValues>()
}

export const TransactionStep = sqliteTable('TransactionStep', columns, 
  (table) => [
    primaryKey({ columns: [table.txid, table.step]}),
    foreignKey({
      columns: [table.txid],
      foreignColumns: [Transaction.txid]
    })
  ]);
  
export const insertTransactionStepSchema = createInsertSchema(TransactionStep);


