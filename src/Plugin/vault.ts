import { normalize } from "node:path";
import { FileSystemAdapter, Vault } from "obsidian";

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
    if (createIfMissing) await createFolder(adapter, folderPath);
    return adapter.getFullPath(normalize(folderPath));
}

async function createFolder(adapter: FileSystemAdapter, folderPath: string): Promise<void> {
  const normalizedFolderPath = normalize(folderPath);
  if (!(await adapter.exists(normalizedFolderPath))) {
    await adapter.mkdir(normalizedFolderPath);
  }
}