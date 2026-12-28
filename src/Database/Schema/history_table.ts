// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { inArray } from 'drizzle-orm';
import { check, customType, foreignKey, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { randomUUIDv7 } from 'node:crypto';

const ROW_CHANGE_KINDS = ['insert', 'update', 'delete'] as const;
export type RowChangeKind = typeof ROW_CHANGE_KINDS[number];

// SQLite converts what goes into a TEXT or NUMERIC column. A BLOB column keeps text as text and numbers as numbers.
export type StoredValue = string | number;
const anyValue = customType<{ data: StoredValue }>({ dataType: () => 'blob' });

// What the user did. An undo or redo is an action too: `target` is the action it is about.
const actionColumns = {
    number: integer().primaryKey({ autoIncrement: true }),
    uuid: text().notNull().unique().$defaultFn(() => randomUUIDv7()),
    time: text().notNull().$defaultFn(() => new Date().toISOString()),
    name: text().notNull(),
    // No foreign keys: the action they name may already be trimmed from the history.
    target: integer(),
    undoneBy: integer('undone_by'),
}

// One row that an action inserted, updated or deleted.
const rowChangeColumns = {
    action: integer().notNull(),
    position: integer().notNull(),
    kind: text({ enum: ROW_CHANGE_KINDS }).notNull(),
    tableName: text('table_name').notNull(),
    rowUuid: text('row_uuid').notNull(),
}

// One column of that row, before and after.
const columnChangeColumns = {
    action: integer().notNull(),
    position: integer().notNull(),
    columnName: text('column_name').notNull(),
    before: anyValue(),
    after: anyValue(),
}

export const actionTable = sqliteTable('action', actionColumns);

export const rowChangeTable = sqliteTable('row_change', rowChangeColumns, (table) => [
    primaryKey({ columns: [table.action, table.position] }),
    check('row_change_kind', inArray(table.kind, ROW_CHANGE_KINDS).inlineParams()),
    foreignKey({
        columns: [table.action],
        foreignColumns: [actionTable.number],
    }).onDelete('cascade'),
]);

export const columnChangeTable = sqliteTable('column_change', columnChangeColumns, (table) => [
    primaryKey({ columns: [table.action, table.position, table.columnName] }),
    foreignKey({
        columns: [table.action, table.position],
        foreignColumns: [rowChangeTable.action, rowChangeTable.position],
    }).onDelete('cascade'),
]);
