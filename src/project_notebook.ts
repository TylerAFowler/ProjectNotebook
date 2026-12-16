// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Notice, Plugin } from 'obsidian';
import type { Database } from './Database/Core/database.ts';
import { describeError } from './Shared/describe_error.ts';
import { loadDependencies } from './load_dependencies.ts';

export default class ProjectNotebook extends Plugin {
  private database: Database | null = null;

  async onload(): Promise<void> {
    try {
      const { startUp } = await loadDependencies();
      this.database = await startUp(this);
    } catch (error) {
      showStartupFailure(error);
    }
  }
}

function showStartupFailure(error: unknown): void {
  // 0 keeps the notice until it is clicked away.
  new Notice(`Project Notebook did not start: ${describeError(error)}`, 0);
}
