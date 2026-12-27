// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { sql } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-sqlite';
import { DatabaseSync, type DatabaseSyncOptions } from 'node:sqlite';
import { findReplayTarget, replayAction, trimHistory, type ReplayDirection } from './history.ts';
import { RowWriter, type DrizzleTransaction } from './row_writer.ts';
import { wrapTransaction, type NotebookTransaction } from './transaction.ts';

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

export interface WriteOptions {
    // Checks what points at what at the end of the action, not after each write (changeType needs it).
    deferForeignKeys?: boolean;
}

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
    write<T>(name: string, work: ActionWork<T>, options: WriteOptions = {}): T {
        return this.runAction(name, options, (tx, rows) => work(wrapTransaction(tx, rows)));
    }

    // Undoes the newest action that is not undone. Returns its name, or nothing when there is none.
    undo(): string | undefined {
        return this.replay('undo');
    }

    // Does the action undone last again. Returns its name, or nothing when there is none: a new action ends Redo.
    redo(): string | undefined {
        return this.replay('redo');
    }

    close(): void {
        if (this.db.$client.isOpen) {
            this.db.$client.close();
        }
    }

    private replay(direction: ReplayDirection): string | undefined {
        // Deferred, since the action may have been: undoing a type change passes the same in-between state.
        return this.runAction(direction, { deferForeignKeys: true }, (tx, rows) => {
            const target = findReplayTarget(tx, direction);
            if (target !== undefined) {
                replayAction(tx, rows, target, direction);
            }
            return target?.name;
        });
    }

    private runAction<T>(name: string, options: WriteOptions, work: (tx: DrizzleTransaction, rows: RowWriter) => T): T {
        // The result travels wrapped: Drizzle's types can only see that a wrapper is not a Promise.
        // 'immediate' takes the write lock at BEGIN, so a busy database fails there and not halfway through `work`.
        const finished = this.db.transaction<{ result: T }>((tx) => {
            if (options.deferForeignKeys === true) {
                tx.run(sql`PRAGMA defer_foreign_keys = ON`);
            }
            const result = work(tx, new RowWriter(tx, name));
            trimHistory(tx);
            return { result };
        }, { behavior: 'immediate' });
        return finished.result;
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