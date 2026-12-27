// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { eq, getTableName, type EmptyRelations } from 'drizzle-orm';
import type { NodeSQLiteRunResult } from 'drizzle-orm/node-sqlite';
import type { SQLiteAsyncTransaction, SQLiteColumn, SQLiteTable } from 'drizzle-orm/sqlite-core';
import type { DataTable, Reader, Row } from '../../Concept/index.ts';
import { findReferencesTo, listColumns } from './definitions.ts';
import { actionTable, columnChangeTable, rowChangeTable, type RowChangeKind, type StoredValue } from './history_table.ts';

export type DrizzleTransaction = SQLiteAsyncTransaction<'sync', NodeSQLiteRunResult, EmptyRelations>;

// The only code that writes data: each function writes its row and records it as the next row change of the action.
export class RowWriter {
    private readonly tx: DrizzleTransaction;
    private readonly actionName: string;
    private actionNumber: number | undefined;
    private rowChangeCount = 0;

    constructor(tx: DrizzleTransaction, actionName: string) {
        this.tx = tx;
        this.actionName = actionName;
    }

    // Adds the action to the history on first use: one that writes nothing must not take a turn of Undo or end Redo.
    getActionNumber(): number {
        this.actionNumber ??= this.tx.insert(actionTable).values({ name: this.actionName })
            .returning({ number: actionTable.number }).get().number;
        return this.actionNumber;
    }

    insertRow(table: DataTable, row: Row): void {
        const after = this.tx.insert(untyped(table)).values(row).returning().get() as Row;
        this.record('insert', table, {}, after);
    }

    updateRow(table: DataTable, uuid: string, fields: Row): void {
        const before = readRow(this.tx, table, uuid);
        const after = this.tx.update(untyped(table)).set(fields).where(eq(table.uuid, uuid)).returning().get() as Row;
        this.record('update', table, before, after);
    }

    // Deletes the rows that point at this one first: left to the database (`ON DELETE CASCADE`), they would go
    // without being recorded, and an undo could not bring them back.
    deleteRow(table: DataTable, uuid: string): void {
        const before = readRow(this.tx, table, uuid);
        for (const reference of findReferencesTo(table)) {
            for (const child of findRowsPointingAt(this.tx, reference.table, reference.column, uuid)) {
                this.deleteRow(reference.table, child);
            }
        }
        this.tx.delete(untyped(table)).where(eq(table.uuid, uuid)).run();
        this.record('delete', table, before, {});
    }

    private record(kind: RowChangeKind, table: DataTable, before: Row, after: Row): void {
        const changes = listChanges(table, before, after);
        if (changes.length === 0) {
            return;
        }
        const rowChange = { action: this.getActionNumber(), position: this.rowChangeCount };
        const rowUuid = String(kind === 'insert' ? after.uuid : before.uuid);
        this.tx.insert(rowChangeTable).values({ ...rowChange, kind, tableName: getTableName(table), rowUuid }).run();
        this.tx.insert(columnChangeTable).values(changes.map((change) => ({ ...rowChange, ...change }))).run();
        this.rowChangeCount += 1;
    }
}

export function readRow(reader: Reader, table: DataTable, uuid: string): Row {
    const row = reader.select().from(untyped(table)).where(eq(table.uuid, uuid)).get();
    if (row === undefined) {
        throw new Error(`No row in ${getTableName(table)} has the ID ${uuid}.`);
    }
    return row;
}

// The history keeps a value the way the database stores it (a checkbox as 0 or 1), not the way Drizzle hands it over.
export function toStored(column: SQLiteColumn, value: unknown): StoredValue | null {
    return value === undefined || value === null ? null : column.mapToDriverValue(value) as StoredValue;
}

export function fromStored(column: SQLiteColumn, value: StoredValue | null): unknown {
    return value === null ? null : column.mapFromDriverValue(value);
}

interface Change {
    columnName: string;
    before: StoredValue | null;
    after: StoredValue | null;
}

function listChanges(table: DataTable, before: Row, after: Row): Change[] {
    const changes = listColumns(table).map(([key, column]) => ({
        columnName: column.name,
        before: toStored(column, before[key]),
        after: toStored(column, after[key]),
    }));
    return changes.filter((change) => change.before !== change.after);
}

function findRowsPointingAt(tx: DrizzleTransaction, table: DataTable, column: SQLiteColumn, uuid: string): string[] {
    const rows = tx.select({ uuid: table.uuid }).from(untyped(table)).where(eq(column, uuid)).all();
    return rows.map((row) => String(row.uuid));
}

// Drizzle cannot type a query on a table it only knows as `DataTable`, so it gets the plain table type.
function untyped(table: DataTable): SQLiteTable {
    return table;
}
