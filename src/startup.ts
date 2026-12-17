// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { Plugin } from 'obsidian';
import type { Database } from './Database/Core/database.ts';
import { describeError, isVersionAtLeast, getFileLocation } from './Utils/index.ts';
import { MINIMUM_ELECTRON_VERSION, NOTEBOOK_FOLDER, DATABASE_FILE } from './config.ts';

export async function startup(): Promise<void> {
  checkElectronVersion();
  await loadDependencies();
}

function checkElectronVersion(): void {
  const electron_version = process.versions?.electron;
  if (!electron_version) throw new Error('Electron was not found');
  if (!isVersionAtLeast(electron_version)) throw new Error(`Electron version ${electron_version} is too old. Minimum version need is ${MINIMUM_ELECTRON_VERSION}, please update the obsidian installer`);
}

async function loadDependencies(): Promise<void> {
    try { await import('./Database/Core/index.ts') } catch (error) { throw new Error(`Unable to load node:sqlite (${describeError(error)})`, { cause: error }); }
    try { await import('./Utils/obsidian-fix.ts')  } catch (error) { throw new Error(`Unable to load obisidian.moment (${describeError(error)})`, { cause: error }); }
}

export async function startDatabase(plugin: Plugin): Promise<Database> {
  const databasePath = await getFileLocation(`${NOTEBOOK_FOLDER}/${DATABASE_FILE}`, plugin.app.vault);
  const { openDatabase, closeDatabase, applyMigrations } = await import('./Database/Core/index.ts');
  let database: Database;
  try {
    database = openDatabase(databasePath);
  } catch (error) {
    throw new Error(`The database could not be opened (${describeError(error)})`, { cause: error });
  }
  try {
    applyMigrations(database);
  } catch (error) {
    closeDatabase(database);
    throw new Error(`The database could not be updated (${describeError(error)})`, { cause: error });
  }
  plugin.register(() => closeDatabase(database));
  return database;
}
