// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { describeError } from '../../Shared/describe_error.ts';
import { applyMigrations } from './apply_migrations.ts';
import { closeDatabase, openDatabase, type Database } from './database.ts';

// Opens the database at `path` and brings it up to date; the caller closes it.
export function startDatabase(path: string): Database {
  const database = openDatabaseOrExplain(path);
  updateDatabaseOrExplain(database);
  return database;
}

function openDatabaseOrExplain(path: string): Database {
  try {
    return openDatabase(path);
  } catch (error) {
    throw new Error(`its database could not be opened (${describeError(error)})`, { cause: error });
  }
}

function updateDatabaseOrExplain(database: Database): void {
  try {
    applyMigrations(database);
  } catch (error) {
    // The caller only gets a database that is up to date, so a failed update closes it here.
    closeDatabase(database);
    throw new Error(`its database could not be updated (${describeError(error)})`, { cause: error });
  }
}
