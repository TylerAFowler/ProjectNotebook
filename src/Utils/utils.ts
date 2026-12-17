// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { normalize } from "node:path";
import { FileSystemAdapter, Vault } from "obsidian";
import { MINIMUM_ELECTRON_VERSION } from "../config";


export function getFileSystemAdapter (vault: Vault) {
    const adapter = vault.adapter;
    if (!(adapter instanceof FileSystemAdapter)) {
        throw new Error('The opened vault was not on a Desktop.');
    }
    return adapter;
}

export async function getFileLocation(filePath: string,  vault: Vault): Promise<string> {
    const adapter = getFileSystemAdapter(vault);
    const fullPath = adapter.getFullPath(normalize(filePath));

    return fullPath;
}

export async function getFolderLocation(folderPath: string, vault: Vault, createIfMissing: boolean): Promise<string> {
    const adapter = getFileSystemAdapter(vault);
    if (createIfMissing) createFolder(adapter, folderPath);
    return adapter.getFullPath(normalize(folderPath));
}

export function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function isVersionAtLeast(currentVersion: string): boolean {
    const currentParts = parseVersion(currentVersion);
    const targetParts = parseVersion(MINIMUM_ELECTRON_VERSION);
    if (currentParts === null || targetParts === null) return false;

    const minLength = Math.min(currentParts.length, targetParts.length);
    for (let i=0; i < minLength; i++) {
        if (currentParts[i] !== targetParts[i]) {
            return currentParts[i]! > targetParts[i]!;
        }
    }
    return true
} 

async function createFolder(adapter: FileSystemAdapter, folderPath: string): Promise<void> {
  const normalizedFolderPath = normalize(folderPath);
  if (!(await adapter.exists(normalizedFolderPath))) {
    await adapter.mkdir(normalizedFolderPath);
  }
}

function parseVersion(version: string): Number [] | null {
    const match = /^(\d+)\.(\d+)\.(\d+)/.exec(version);
    if(match === null) return null;
    return match.slice(1).map(Number);
}

