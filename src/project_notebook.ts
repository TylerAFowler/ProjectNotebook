// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { NotebookDatabase } from './Database/Core/index.ts';
import { Notice, Plugin } from 'obsidian';
import { describeError } from './Utils/utils.ts';
import { startup, startDatabase } from './startup.ts';

export default class ProjectNotebook extends Plugin {
  private database: NotebookDatabase | null = null;
  async onload(): Promise<void> {
    try {
      await startup(this);
      this.database = await startDatabase(this);
    } catch (error) {
      showStartupFailure(error);
    }
  }
}

function showStartupFailure(error: unknown): void {
  // 0 keeps the notice until it is clicked away.
  new Notice(`Project Notebook did not start: ${describeError(error)}`, 0);
}
