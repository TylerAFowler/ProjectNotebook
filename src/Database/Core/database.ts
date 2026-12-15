// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { sql, type EmptyRelations } from 'drizzle-orm';
import { drizzle, type NodeSQLiteDatabase, type NodeSQLiteRunResult } from 'drizzle-orm/node-sqlite';
import type { SQLiteAsyncTransaction } from 'drizzle-orm/sqlite-core';
import { DatabaseSync } from 'node:sqlite';

export const DATABASE_FILE_NAME = 'notebook.db';

const BUSY_TIMEOUT_MS = 5000;
const JOURNAL_SIZE_LIMIT_BYTES = 4 * 1024 * 1024;

export type Database = NodeSQLiteDatabase & { $client: DatabaseSync };
export type Transaction = SQLiteAsyncTransaction<'sync', NodeSQLiteRunResult, EmptyRelations>;

// An async `work` is refused: the transaction would commit before it finished.
export type TransactionWork<T> = (tx: Transaction) => T extends PromiseLike<unknown> ? never : T;

export interface TransactionOptions {
  deferForeignKeys?: boolean;
}

interface FinishedWork<T> {
  result: T;
}

export function openDatabase(path: string): Database {
  const client = new DatabaseSync(path, {
    timeout: BUSY_TIMEOUT_MS,
    enableForeignKeyConstraints: true,
  });
  const db = drizzle({ client });
  try {
    useWriteAheadLog(db);
    makeCommitsDurable(db);
    emptyWriteAheadLog(db);
  } catch (error) {
    client.close();
    throw error;
  }
  return db;
}

export function closeDatabase(db: Database): void {
  if (db.$client.isOpen) {
    db.$client.close();
  }
}

export function runTransaction<T>(
  db: Database,
  work: TransactionWork<T>,
  options: TransactionOptions = {},
): T {
  // The result travels wrapped: Drizzle's types can only see that a wrapper is not a Promise.
  // 'immediate' takes the write lock at BEGIN, so a busy database fails there and not halfway through `work`.
  const finished = db.transaction<FinishedWork<T>>((tx) => {
    if (options.deferForeignKeys === true) {
      deferForeignKeyChecks(tx);
    }
    return { result: work(tx) };
  }, { behavior: 'immediate' });
  return finished.result;
}

function useWriteAheadLog(db: Database): void {
  // SQLite answers with the mode it actually uses, and keeps the old one without an error when WAL is not possible.
  const row = db.get(sql`PRAGMA journal_mode = WAL`);
  const journalMode = row?.journal_mode;
  if (journalMode !== 'wal') {
    throw new Error(`the database could not use WAL (journal mode ${String(journalMode)})`);
  }
}

function makeCommitsDurable(db: Database): void {
  // With WAL, FULL makes a commit survive a power cut once it returns.
  db.run(sql`PRAGMA synchronous = FULL`);
  db.run(sql.raw(`PRAGMA journal_size_limit = ${JOURNAL_SIZE_LIMIT_BYTES}`));
}

function emptyWriteAheadLog(db: Database): void {
  // Folds in and cuts to zero a log left large by a crash.
  db.run(sql`PRAGMA wal_checkpoint(TRUNCATE)`);
}

function deferForeignKeyChecks(tx: Transaction): void {
  // References are checked at COMMIT, so the writes inside need no order for them. Ends with the transaction.
  tx.run(sql`PRAGMA defer_foreign_keys = ON`);
}
