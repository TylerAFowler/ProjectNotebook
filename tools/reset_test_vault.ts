// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler

// Deletes the notebook in `test_vault/` and puts in what Obsidian needs to load the plugin; `npm run dev` adds `main.js`.
// Everything else in the vault is left alone. Run with plain Node, while Obsidian is closed.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const REPO_FOLDER = resolve(import.meta.dirname, '..');
const VAULT_FOLDER = join(REPO_FOLDER, 'test_vault');
const SETTINGS_FOLDER = join(VAULT_FOLDER, '.obsidian');
// The same names as in src/Plugin/config.ts, manifest.json and esbuild.config.mjs.
const NOTEBOOK_FOLDER = '.project-notebook';
const PLUGIN_ID = 'project-notebook';

const PLUGIN_FILES = ['manifest.json', 'styles.css'];

deleteNotebook();
installPlugin();
enablePlugin();

function deleteNotebook(): void {
  rmSync(join(VAULT_FOLDER, NOTEBOOK_FOLDER), { recursive: true, force: true });
}

function installPlugin(): void {
  const pluginFolder = join(SETTINGS_FOLDER, 'plugins', PLUGIN_ID);
  mkdirSync(pluginFolder, { recursive: true });
  for (const file of PLUGIN_FILES) {
    copyFileSync(join(REPO_FOLDER, file), join(pluginFolder, file));
  }
}

// Obsidian keeps the IDs of the enabled plugins in this file.
function enablePlugin(): void {
  const file = join(SETTINGS_FOLDER, 'community-plugins.json');
  const enabled = existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as string[]) : [];
  if (!enabled.includes(PLUGIN_ID)) {
    writeFileSync(file, JSON.stringify([...enabled, PLUGIN_ID], null, 2));
  }
}
