// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { sqliteTable } from 'drizzle-orm/sqlite-core';
import { conceptColumns } from './column.helpers.ts';

const columns = {
  ...conceptColumns
}

export const Project = sqliteTable('Project', columns);
