// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { Plugin } from 'obsidian';
import type { Database } from './Database/Core/database.ts';
import { checkElectronVersion } from './Shared/electron_version.ts';
import { preparePluginFile } from './Vault/plugin_folder.ts';

const DATABASE_FILE_NAME = 'notebook.db';

// Checks that the plugin can run here, then opens the vault's database; the database is closed on unload.
export async function startUp(plugin: Plugin): Promise<Database> {
  checkElectronVersion(process.versions.electron);
  // The database code is loaded only after the check: it requires `node:sqlite` as soon as it loads.
  const { closeDatabase } = await import('./Database/Core/database.ts');
  const { startDatabase } = await import('./Database/Core/start_database.ts');
  const path = await preparePluginFile(plugin.app, DATABASE_FILE_NAME);
  const database = startDatabase(path);
  plugin.register(() => closeDatabase(database));
  return database;
}
