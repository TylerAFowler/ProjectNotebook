// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler

// The oldest Electron the plugin is tested on (Obsidian 1.15.1's installer). Older ones may lack `node:sqlite`.
export const MINIMUM_ELECTRON_VERSION = '43.8.9';

// Throws when the Electron running Obsidian (`process.versions.electron`) is older than the plugin needs. A version
// that is missing or cannot be read counts as too old: the plugin cannot tell whether the database would work.
export function checkElectronVersion(found: string | undefined): void {
  if (found !== undefined && isVersionAtLeast(found, MINIMUM_ELECTRON_VERSION)) {
    return;
  }
  const foundText = found === undefined ? 'no Electron found' : `Electron ${found} found`;
  throw new Error(`it needs a newer Obsidian installer (${foundText}, ${MINIMUM_ELECTRON_VERSION} needed)`);
}

// Compares `major.minor.patch` number by number; anything after the patch number (a `-beta.1`) is ignored.
export function isVersionAtLeast(found: string, needed: string): boolean {
  const foundParts = parseVersion(found);
  const neededParts = parseVersion(needed);
  if (foundParts === null || neededParts === null) {
    return false;
  }
  for (let i = 0; i < foundParts.length; i++) {
    const foundPart = foundParts[i] ?? 0;
    const neededPart = neededParts[i] ?? 0;
    if (foundPart !== neededPart) {
      return foundPart > neededPart;
    }
  }
  return true;
}

function parseVersion(version: string): number[] | null {
  const match = /^(\d+)\.(\d+)\.(\d+)/.exec(version);
  return match === null ? null : match.slice(1).map(Number);
}
