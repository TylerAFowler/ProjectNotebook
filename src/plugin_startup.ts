// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { Plugin } from 'obsidian';
import { closeDatabase, type Database } from './Database/Core/database.ts';
import { startDatabase } from './Database/Core/start_database.ts';
import { preparePluginFile } from './Vault/plugin_folder.ts';

const DATABASE_FILE_NAME = 'notebook.db';

// Opens the vault's database; the database is closed on unload.
export async function startUp(plugin: Plugin): Promise<Database> {
  const path = await preparePluginFile(plugin.app, DATABASE_FILE_NAME);
  const database = startDatabase(path);
  plugin.register(() => closeDatabase(database));
  return database;
}
