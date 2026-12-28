// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { and, asc, desc, eq, gt, isNull, lte, max } from 'drizzle-orm';
import type { DataTable, Row } from '../Schema/index.ts';
import { getDataTable, listColumns } from './definitions.ts';
import { actionTable, columnChangeTable, rowChangeTable, type RowChangeKind } from '../Schema/history_table.ts';
import { RefusedError } from './refusals.ts';
import { fromStored, readRow, toStored, type DrizzleTransaction, type RowWriter } from './row_writer.ts';

const ACTIONS_KEPT = 1000;

const REVERSED_KINDS: Readonly<Record<RowChangeKind, RowChangeKind>> = {
    insert: 'delete',
    update: 'update',
    delete: 'insert',
};

export type ReplayDirection = 'undo' | 'redo';

export interface RecordedAction {
    number: number;
    name: string;
}

export function trimHistory(tx: DrizzleTransaction): void {
    const newestToGo = tx.select({ number: actionTable.number }).from(actionTable)
        .orderBy(desc(actionTable.number)).limit(1).offset(ACTIONS_KEPT).get();
    if (newestToGo !== undefined) {
        tx.delete(actionTable).where(lte(actionTable.number, newestToGo.number)).run();
    }
}

// Undo takes the newest action that is not undone. Redo takes the one undone last, as long as no action came after it.
export function findReplayTarget(tx: DrizzleTransaction, direction: ReplayDirection): RecordedAction | undefined {
    const actions = tx.select({ number: actionTable.number, name: actionTable.name }).from(actionTable);
    if (direction === 'undo') {
        return actions.where(and(isNull(actionTable.target), isNull(actionTable.undoneBy)))
            .orderBy(desc(actionTable.number)).limit(1).get();
    }
    const newestAction = tx.select({ number: max(actionTable.number) }).from(actionTable).where(isNull(actionTable.target));
    return actions.where(gt(actionTable.undoneBy, newestAction)).orderBy(desc(actionTable.undoneBy)).limit(1).get();
}

// Makes the row changes of `target` again; for an undo, the reverse of each, last one first. They go through the row
// functions, so the undo or redo is recorded like any action.
export function replayAction(
    tx: DrizzleTransaction,
    rows: RowWriter,
    target: RecordedAction,
    direction: ReplayDirection,
): void {
    const undoing = direction === 'undo';
    const rowChanges = tx.select().from(rowChangeTable).where(eq(rowChangeTable.action, target.number))
        .orderBy(undoing ? desc(rowChangeTable.position) : asc(rowChangeTable.position)).all();
    for (const { position, kind, tableName, rowUuid } of rowChanges) {
        const table = getDataTable(tableName);
        const { before, after } = readRecordedRow(tx, table, target.number, position, kind);
        const [expected, wanted] = undoing ? [after, before] : [before, after];
        const step = undoing ? REVERSED_KINDS[kind] : kind;
        if (step === 'insert') {
            rows.insertRow(table, wanted);
            continue;
        }
        if (!isStillAs(table, readRow(tx, table, rowUuid), expected)) {
            throw new RefusedError(`Cannot ${direction} ${target.name}: ${tableName} ${rowUuid} has changed since.`);
        }
        if (step === 'update') {
            rows.updateRow(table, rowUuid, wanted);
        } else {
            rows.deleteRow(table, rowUuid);
        }
    }
    const number = rows.getActionNumber();
    tx.update(actionTable).set({ target: target.number }).where(eq(actionTable.number, number)).run();
    tx.update(actionTable).set({ undoneBy: undoing ? number : null }).where(eq(actionTable.number, target.number)).run();
}

// An update recorded the columns it changed. An insert or delete stands for the whole row, and recorded the columns
// that had a value: the others were NULL.
function readRecordedRow(
    tx: DrizzleTransaction,
    table: DataTable,
    action: number,
    position: number,
    kind: RowChangeKind,
): { before: Row; after: Row } {
    const changes = tx.select().from(columnChangeTable)
        .where(and(eq(columnChangeTable.action, action), eq(columnChangeTable.position, position))).all();
    const before: Record<string, unknown> = {};
    const after: Record<string, unknown> = {};
    for (const [key, column] of listColumns(table)) {
        const change = changes.find((candidate) => candidate.columnName === column.name);
        if (change !== undefined || kind !== 'update') {
            before[key] = fromStored(column, change?.before ?? null);
            after[key] = fromStored(column, change?.after ?? null);
        }
    }
    return { before, after };
}

function isStillAs(table: DataTable, row: Row, expected: Row): boolean {
    const columns = listColumns(table).filter(([key]) => key in expected);
    return columns.every(([key, column]) => toStored(column, row[key]) === toStored(column, expected[key]));
}
