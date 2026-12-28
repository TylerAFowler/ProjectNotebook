// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { sql } from 'drizzle-orm';
import { readMigrationsFromRecord } from 'drizzle-orm/migrator.utils';
import { migrateSync } from 'drizzle-orm/sqlite-core';
import type { NotebookDatabase } from '../Core/database.ts';
import { MIGRATIONS } from './migrations/migrations.ts';

// The history records rows as the tables were: after a migration they may no longer fit. Foreign keys are off then, so
// deleting the actions does not take the rest along.
const CLEAR_HISTORY = ['DELETE FROM `column_change`', 'DELETE FROM `row_change`', 'DELETE FROM `action`'];

// Applies the migrations the database does not have yet, all or none of them. Drizzle keeps the applied ones in
// its `__drizzle_migrations` table and matches them by tag.
export function applyMigrations(
    db: NotebookDatabase,
    migrations: Readonly<Record<string, string>> = MIGRATIONS,
): void {
    // Drizzle runs the migrations inside BEGIN…COMMIT, where the `PRAGMA foreign_keys=OFF` drizzle-kit writes for a
    // table rebuild does nothing: dropping the old `object` table would then cascade-delete every concept row.
    setForeignKeys(db, false);
    try {
        const steps = readMigrationsFromRecord(migrations);
        migrateSync(steps.map((step) => ({ ...step, sql: [...step.sql, ...CLEAR_HISTORY] })), db._.session);
    } finally {
        setForeignKeys(db, true);
    }
    checkForeignKeys(db);
}

function setForeignKeys(db: NotebookDatabase, on: boolean): void {
    // SQLite ignores this pragma without an error inside a transaction, so the setting is read back.
    db.run(sql.raw(`PRAGMA foreign_keys = ${on ? 'ON' : 'OFF'}`));
    const row = db.get(sql`PRAGMA foreign_keys`);
    const expected = on ? 1 : 0;
    if (row?.foreign_keys !== expected) {
        throw new Error(`foreign keys could not be turned ${on ? 'on' : 'off'} for the database update`);
    }
}

function checkForeignKeys(db: NotebookDatabase): void {
    const rows = db.all(sql`PRAGMA foreign_key_check`);
    if (rows.length === 0) {
        return;
    }
    const tables = new Set(rows.map((row) => String(row.table)));
    throw new Error(`the database update left rows pointing at missing rows in: ${[...tables].join(', ')}`);
}
