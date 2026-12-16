// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type * as PluginStartup from './plugin_startup.ts';
import { describeError } from './Shared/describe_error.ts';
import { checkElectronVersion } from './Shared/electron_version.ts';

// Checks that the plugin can run here, then loads the rest of its code. Only this file and the entry file are loaded
// with `main.js`: the rest requires `node:sqlite` as soon as it loads, so it is reached only through this import.
export async function loadDependencies(): Promise<typeof PluginStartup> {
  checkElectronVersion(process.versions.electron);
  try {
    return await import('./plugin_startup.ts');
  } catch (error) {
    throw new Error(`its code could not be loaded (${describeError(error)})`, { cause: error });
  }
}
