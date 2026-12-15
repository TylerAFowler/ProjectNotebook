// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { Plugin } from 'obsidian';
import { applyMigrations } from './Database/Core/apply_migrations.ts';
import { closeDatabase, DATABASE_FILE_NAME, openDatabase, type Database } from './Database/Core/database.ts';
import { describeError } from './Shared/describe_error.ts';
import { preparePluginFile } from './Vault/plugin_folder.ts';

// Opens the vault's database and brings it up to date; the plugin closes it on unload.
export async function startDatabase(plugin: Plugin): Promise<Database> {
  const path = await preparePluginFile(plugin.app, DATABASE_FILE_NAME);
  const database = openDatabaseOrExplain(path);
  updateDatabaseOrExplain(database);
  plugin.register(() => closeDatabase(database));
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
    // The close is registered only once the database is up to date, so a failed update closes it here.
    closeDatabase(database);
    throw new Error(`its database could not be updated (${describeError(error)})`, { cause: error });
  }
}
