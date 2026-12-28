// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { createInsertSchema } from 'drizzle-orm/zod';

const columns = {
  txid: integer().primaryKey(),
  name: text().notNull(),
  txDate: text().notNull(),
  undone_by: integer()
}

export const Transaction = sqliteTable('Transaction', columns);
export const insertTransactionSchema = createInsertSchema(Transaction);


