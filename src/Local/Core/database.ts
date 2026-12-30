// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-sqlite';
import { DatabaseSync, type DatabaseSyncOptions } from 'node:sqlite';
import { openTransaction, type NotebookTransaction } from './transaction.ts';

const BUSY_TIMEOUT_MS = 5000;
const JOURNAL_SIZE_LIMIT_BYTES = 4 * 1024 * 1024;

const options: DatabaseSyncOptions = {
    enableForeignKeyConstraints: true,
    timeout: BUSY_TIMEOUT_MS
}

type DrizzleDatabase = ReturnType<typeof drizzle>;
export interface NotebookDatabase extends Omit<DrizzleDatabase, 'insert' | 'update' | 'delete' | 'transaction'>, Omit<DatabaseHandler, 'get'> {};

// An async `work` is refused: the transaction would commit before it finished.
export type ActionWork<T> = (tx: NotebookTransaction) => T extends PromiseLike<unknown> ? never : T;

export function openDatabase(path: string): NotebookDatabase {
    const client = new DatabaseSync(path, options);
    //TODO: Investigate using JIT here
    const database = drizzle({ client });
    const handler  = new DatabaseHandler(database);
    try {
        useWal(database);
        makeCommitsDurable(database);
        emptyWal(database);
    } catch (error) {
        client.close();
        throw error;
    }

    return new Proxy(database, handler) as unknown as NotebookDatabase;
}

class DatabaseHandler implements ProxyHandler<DrizzleDatabase> {
    private readonly db: DrizzleDatabase;

    constructor(db: DrizzleDatabase) {
        this.db = db;
    }

    get(target: DrizzleDatabase, property: string | symbol): unknown {
        if(property in this && property != 'get') {
            return Reflect.get(this, property)
        }
        return Reflect.get(target, property)
    }

    // Runs one action: everything `work` writes is kept, and recorded under `name`, or nothing is. An action never
    // calls another one: SQLite refuses a transaction inside a transaction.
    write<T>(work: ActionWork<T>): T {
        const finished = this.db.transaction<{ result: T }>(
            (tx) => ({ result: work(openTransaction(tx)) }),
            { behavior: 'immediate' },
        );
        return finished.result;
    }

    close(): void {
        if (this.db.$client.isOpen) {
            this.db.$client.close();
        }
    }
}

function useWal(db: DrizzleDatabase): void {
    // SQLite answers with the mode it actually uses, and keeps the old one without an error when WAL is not possible.
    const row = db.get(sql`PRAGMA journal_mode = WAL`);
    const journalMode = row?.journal_mode;
    if (journalMode !== 'wal') {
        throw new Error(`the database could not use WAL (journal mode ${String(journalMode)})`);
    }
}

function makeCommitsDurable(db: DrizzleDatabase): void {
    // With WAL, FULL makes a commit survive a power cut once it returns.
    db.run(sql`PRAGMA synchronous = FULL`);
    db.run(sql.raw(`PRAGMA journal_size_limit = ${JOURNAL_SIZE_LIMIT_BYTES}`));
}

function emptyWal(db: DrizzleDatabase): void {
    // Folds in and empties a log left over from a crash.
    db.run(sql`PRAGMA wal_checkpoint(TRUNCATE)`);
}