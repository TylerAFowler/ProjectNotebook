// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { sql } from 'drizzle-orm';
import { randomUUIDv7 } from 'node:crypto';
import type { z } from 'zod';
import type { ConceptDefinition, IDefinition, Row } from '../../Concept/index.ts';
import { findDefinitionOf, findPartsOf, isPartOfAnything } from './definitions.ts';
import { checkChange, checkInput } from './refusals.ts';
import { readRow, type DrizzleTransaction, type RowWriter } from './row_writer.ts';

export interface NotebookTransaction extends Omit<DrizzleTransaction, 'insert' | 'update' | 'delete' | 'transaction'>, Omit<TransactionHandler, 'get'> {}

export function wrapTransaction(tx: DrizzleTransaction, rows: RowWriter): NotebookTransaction {
    const handler = new TransactionHandler(tx, rows);
    return new Proxy(tx, handler) as unknown as NotebookTransaction;
}

// NotebookTransaction is a proxy, like NotebookDatabase: a function on this class is used first, anything else goes
// to Drizzle. Drizzle's own `insert`, `update` and `delete` are hidden: they ask no definition and record nothing.
// `create`, `update` and `delete` here work on anything that has a definition.
class TransactionHandler implements ProxyHandler<DrizzleTransaction> {
    private readonly tx: DrizzleTransaction;
    private readonly rows: RowWriter;

    constructor(tx: DrizzleTransaction, rows: RowWriter) {
        this.tx = tx;
        this.rows = rows;
    }

    get(target: DrizzleTransaction, property: string | symbol): unknown {
        if (property in this && property !== 'get') {
            return Reflect.get(this, property);
        }
        return Reflect.get(target, property);
    }

    // Returns the ID of the new row.
    create<Schema extends z.ZodObject>(definition: IDefinition<Schema>, input: z.input<Schema>): string {
        const uuid = randomUUIDv7();
        const after = { ...checkInput(definition.schema, input), ...definition.getOwnFields(), uuid };
        checkChange(definition, { kind: 'create', after }, this.tx);

        if (definition.baseTable !== undefined) {
            this.rows.insertRow(definition.baseTable, after);
        }
        this.rows.insertRow(definition.table, after);
        return uuid;
    }

    // Writes only the fields given. `undefined` counts as not given; `null` clears the field.
    update<Schema extends z.ZodObject>(definition: IDefinition<Schema>, uuid: string, input: Partial<z.input<Schema>>): void {
        const given = dropUndefined(checkInput(definition.schema.partial(), input));
        const before = readRow(this.tx, definition.table, uuid);
        if (Object.keys(given).length === 0) {
            return;
        }
        checkChange(findDefinitionOf(before, definition.table), { kind: 'update', before, after: { ...before, ...given } }, this.tx);

        this.rows.updateRow(definition.table, uuid, given);
    }

    // Deletes the row, the links that point at it, and every object that was a part of this one only (a project in no
    // other area).
    delete(definition: IDefinition, uuid: string): void {
        const before = readRow(this.tx, definition.table, uuid);
        checkChange(findDefinitionOf(before, definition.table), { kind: 'delete', before }, this.tx);

        const parts = findPartsOf(uuid, this.tx);
        this.rows.deleteRow(definition.baseTable ?? definition.table, uuid);
        // Chosen before the first one goes: deleting a part can delete parts of its own.
        const leftAlone = parts.filter((part) => !isPartOfAnything(part.uuid, this.tx));
        for (const part of leftAlone) {
            this.delete(part.definition, part.uuid);
        }
    }

    // Makes an object another type stored in the same table (person ↔ you). Needs an action with `deferForeignKeys`:
    // between the two writes, `object` and the concept row disagree on the type.
    changeType(newDefinition: ConceptDefinition, uuid: string): void {
        checkForeignKeysDeferred(this.tx);
        const { table, baseTable, type } = newDefinition;
        const before = readRow(this.tx, table, uuid);
        const oldDefinition = findDefinitionOf(before, table);
        if (oldDefinition === newDefinition) {
            return;
        }
        for (const definition of [oldDefinition, newDefinition]) {
            checkChange(definition, { kind: 'change_type', before, after: { ...before, type } }, this.tx);
        }

        this.rows.updateRow(baseTable, uuid, { type });
        this.rows.updateRow(table, uuid, { type });
    }
}

function checkForeignKeysDeferred(tx: DrizzleTransaction): void {
    const row = tx.get(sql`PRAGMA defer_foreign_keys`);
    if (row?.defer_foreign_keys !== 1) {
        throw new Error('changeType needs an action run with deferForeignKeys.');
    }
}

function dropUndefined(fields: Row): Row {
    const entries = Object.entries(fields).filter(([, value]) => value !== undefined);
    return Object.fromEntries(entries);
}
