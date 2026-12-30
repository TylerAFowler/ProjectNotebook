// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { conceptColumns } from './column.helpers.ts';

const columns = {
  ...conceptColumns,
  role: text(),
  org: text(),
  email: text(),
  phone: text(),
}

export const Person = sqliteTable('Person', columns);


