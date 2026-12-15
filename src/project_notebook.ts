// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Notice, Plugin } from 'obsidian';
import { closeDatabase, DATABASE_FILE_NAME, openDatabase, type Database } from './Database/Core/database.ts';
import { applyMigrations } from './Database/Core/apply_migrations.ts';
import { preparePluginFile } from './Vault/plugin_folder.ts';

export default class ProjectNotebook extends Plugin {
  private database: Database | null = null;

  async onload(): Promise<void> {
    try {
      this.database = await this.startDatabase();
    } catch (error) {
      showStartupFailure(error);
    }
  }

  private async startDatabase(): Promise<Database> {
    const path = await preparePluginFile(this.app, DATABASE_FILE_NAME);
    const database = openDatabaseOrExplain(path);
    updateDatabaseOrExplain(database);
    this.register(() => closeDatabase(database));
    return database;
  }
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

function showStartupFailure(error: unknown): void {
  // 0 keeps the notice until it is clicked away.
  new Notice(`Project Notebook did not start: ${describeError(error)}`, 0);
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
