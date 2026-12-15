// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { FileSystemAdapter, normalizePath, type App } from 'obsidian';

const PLUGIN_FOLDER = '.project-notebook';

export async function preparePluginFile(app: App, fileName: string): Promise<string> {
  const adapter = getFolderOnDisk(app);
  await createFolderIfMissing(adapter, PLUGIN_FOLDER);
  return adapter.getFullPath(normalizePath(`${PLUGIN_FOLDER}/${fileName}`));
}

function getFolderOnDisk(app: App): FileSystemAdapter {
  // The adapter, not the Vault API: files in hidden folders can only be reached through the adapter, and SQLite
  // needs a real path on disk, which only the desktop adapter has.
  const adapter = app.vault.adapter;
  if (!(adapter instanceof FileSystemAdapter)) {
    throw new Error('the vault is not a folder on this computer.');
  }
  return adapter;
}

async function createFolderIfMissing(adapter: FileSystemAdapter, folder: string): Promise<void> {
  if (!(await adapter.exists(folder))) {
    await adapter.mkdir(folder);
  }
}
