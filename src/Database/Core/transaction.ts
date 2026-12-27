// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { eq, sql, type EmptyRelations } from 'drizzle-orm';
import type { NodeSQLiteRunResult } from 'drizzle-orm/node-sqlite';
import type { SQLiteAsyncTransaction, SQLiteTable } from 'drizzle-orm/sqlite-core';
import { randomUUIDv7 } from 'node:crypto';
import { getConceptDefinition, objectTable, type ConceptRow, type IConceptDefinition } from '../../Concept/index.ts';
import { checkRules, checkWritableFields, RefusedError } from './refusals.ts';

type DrizzleTransaction = SQLiteAsyncTransaction<'sync', NodeSQLiteRunResult, EmptyRelations>;
export interface NotebookTransaction extends DrizzleTransaction, Omit<TransactionHandler, 'get'> {}

export function wrapTransaction(tx: DrizzleTransaction): NotebookTransaction {
    const handler = new TransactionHandler(tx);
    return new Proxy(tx, handler) as NotebookTransaction;
}

// NotebookTransaction is a proxy, like NotebookDatabase: a function on this class is used first, anything else goes
// to Drizzle. Write objects with these functions: Drizzle's own `insert` etc. still work, but skip the rules.
class TransactionHandler implements ProxyHandler<DrizzleTransaction> {
    private readonly tx: DrizzleTransaction;

    constructor(tx: DrizzleTransaction) {
        this.tx = tx;
    }

    get(target: DrizzleTransaction, property: string | symbol): unknown {
        if (property in this && property !== 'get') {
            return Reflect.get(this, property);
        }
        return Reflect.get(target, property);
    }

    // Writes the `object` row, then the concept row, and returns the new ID.
    createObject(type: string, fields: ConceptRow): string {
        const definition = getConceptDefinition(type);
        checkWritableFields(definition, fields);

        const uuid = randomUUIDv7();
        const row = { ...fields, uuid, type };
        checkRules(definition.rules, { kind: 'create', after: row });

        this.tx.insert(objectTable).values({ uuid, type }).run();
        this.tx.insert(conceptTable(definition)).values(row).run();
        return uuid;
    }

    // Writes only the fields given. `undefined` counts as not given; `null` clears the field.
    updateObject(uuid: string, fields: ConceptRow): void {
        const definition = findDefinition(this.tx, uuid);
        checkWritableFields(definition, fields);

        const given = dropUndefined(fields);
        if (Object.keys(given).length === 0) {
            return;
        }
        const before = readConceptRow(this.tx, definition, uuid);
        checkRules(definition.rules, { kind: 'update', before, after: { ...before, ...given } });

        this.tx.update(conceptTable(definition)).set(given).where(eq(definition.table.uuid, uuid)).run();
    }

    // Deletes the `object` row; the database removes the concept row with it (`ON DELETE CASCADE`).
    deleteObject(uuid: string): void {
        const definition = findDefinition(this.tx, uuid);
        if (!definition.deletable) {
            throw new RefusedError(`${definition.label} cannot be deleted.`);
        }
        const before = readConceptRow(this.tx, definition, uuid);
        checkRules(definition.rules, { kind: 'delete', before });

        this.tx.delete(objectTable).where(eq(objectTable.uuid, uuid)).run();
    }

    // Gives an object another type stored in the same table (person ↔ you). Needs a transaction with
    // `deferForeignKeys`: between the two writes, `object` and the concept row disagree on the type.
    changeType(uuid: string, newType: string): void {
        checkForeignKeysDeferred(this.tx);
        const oldDefinition = findDefinition(this.tx, uuid);
        const newDefinition = getConceptDefinition(newType);
        if (newDefinition.type === oldDefinition.type) {
            return;
        }
        if (newDefinition.table !== oldDefinition.table) {
            throw new RefusedError(`A ${oldDefinition.label} cannot become a ${newDefinition.label}.`);
        }
        const before = readConceptRow(this.tx, oldDefinition, uuid);
        const rules = new Set([...oldDefinition.rules, ...newDefinition.rules]);
        checkRules([...rules], { kind: 'change_type', before, after: { ...before, type: newType } });

        this.tx.update(objectTable).set({ type: newType }).where(eq(objectTable.uuid, uuid)).run();
        this.tx.update(conceptTable(newDefinition)).set({ type: newType }).where(eq(newDefinition.table.uuid, uuid)).run();
    }
}

// Drizzle cannot type a query on a table it only knows as `ConceptTable`, so it gets the plain table type.
function conceptTable(definition: IConceptDefinition): SQLiteTable {
    return definition.table;
}

// The definition of the type the object has now, as the `object` table records it.
function findDefinition(tx: DrizzleTransaction, uuid: string): IConceptDefinition {
    const row = tx.select({ type: objectTable.type }).from(objectTable).where(eq(objectTable.uuid, uuid)).get();
    if (row === undefined) {
        throw new Error(`No object has the ID ${uuid}.`);
    }
    return getConceptDefinition(row.type);
}

function readConceptRow(tx: DrizzleTransaction, definition: IConceptDefinition, uuid: string): ConceptRow {
    const row = tx.select().from(conceptTable(definition)).where(eq(definition.table.uuid, uuid)).get();
    if (row === undefined) {
        throw new Error(`The ${definition.label} with the ID ${uuid} has no row in its table.`);
    }
    return row;
}

function checkForeignKeysDeferred(tx: DrizzleTransaction): void {
    const row = tx.get(sql`PRAGMA defer_foreign_keys`);
    if (row?.defer_foreign_keys !== 1) {
        throw new Error('changeType needs a transaction run with deferForeignKeys.');
    }
}

function dropUndefined(fields: ConceptRow): ConceptRow {
    const entries = Object.entries(fields).filter(([, value]) => value !== undefined);
    return Object.fromEntries(entries);
}
