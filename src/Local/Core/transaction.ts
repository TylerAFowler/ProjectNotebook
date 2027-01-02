// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { NodeSQLiteRunResult } from 'drizzle-orm/node-sqlite';
import type { SQLiteAsyncTransaction } from 'drizzle-orm/sqlite-core';
import { getTableName, eq, type EmptyRelations } from 'drizzle-orm';
import type { ConceptDefinition } from '#Concept';
import type { z }  from 'zod';
import { formatLocalTimestamp } from '#Utils';
import { Concept } from '#Schema';
import { RefusedError, DuplicateUuidError } from './RefusedError.ts';

export type DrizzleTransaction = SQLiteAsyncTransaction<'sync', NodeSQLiteRunResult, EmptyRelations>;
export interface NotebookTransaction extends Omit<DrizzleTransaction, 'insert' | 'update' | 'delete' | 'transaction'>, Omit<TransactionHandler, 'get'> {}

export function openTransaction(tx: DrizzleTransaction): NotebookTransaction {
    const handler = new TransactionHandler(tx);
    return new Proxy(tx, handler) as unknown as NotebookTransaction;
}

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

    create<Schema extends z.ZodObject>(definition: ConceptDefinition<Schema>, uuid: string, values: z.output<Schema>): string {
        const conceptName = getTableName(definition.table);
        const created = formatLocalTimestamp(new Date());

        const row = this.tx.select().from(Concept).where(eq(Concept.uuid, uuid)).get();
        if (row) throw new DuplicateUuidError(uuid);

        this.tx.insert(Concept).values({ uuid, conceptName}).run();
        this.tx.insert(definition.table).values({ ...values, uuid, created }).run();

        return uuid;
    }

    update<Schema extends z.ZodObject>(definition: ConceptDefinition<Schema>, uuid: string, values: Partial<z.output<Schema>>): void {
        const row = this.tx.select().from(definition.table).where(eq(definition.table.uuid, uuid)).get();
        if (!row) throw new RefusedError(`uuid: ${uuid} not found for concept ${definition.label}.`);

        const updated = { ...row, ...values };
        this.tx.update(definition.table).set(updated).where(eq(definition.table.uuid, uuid)).run();
    }

    delete(definition: ConceptDefinition, uuid: string): void {
        const row = this.tx.select().from(definition.table).where(eq(definition.table.uuid, uuid)).get();
        if (!row) throw new RefusedError(`uuid: ${uuid} not found for concept ${definition.label}.`);

        this.tx.delete(definition.table).where(eq(definition.table.uuid, uuid)).run();
        this.tx.delete(Concept).where(eq(Concept.uuid, uuid)).run();
    }

    changeType(): void {

    }
}