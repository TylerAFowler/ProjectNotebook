// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { NodeSQLiteRunResult } from 'drizzle-orm/node-sqlite';
import type { SQLiteAsyncTransaction } from 'drizzle-orm/sqlite-core';
import type { EmptyRelations } from 'drizzle-orm';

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


    create(): void {

    }

    update(): void {

    }

    delete(): void {

    }

    changeType(): void {

    }
}