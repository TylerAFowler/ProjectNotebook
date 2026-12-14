// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { App } from 'obsidian';
import type { Settings } from './settings/Settings';
import type { Rules } from './rules/Rules';
import type { Store } from './relationships/Store';
import type { WorkingCopies } from './old_concepts/WorkingCopies';

// What the core (store, transactions, rules) uses of the plugin. The plugin class implements it (step 3).
export interface Host {
  app: App;
  store: Store;
  workingCopies: WorkingCopies;        // phase 5: which notes have a file
  rules: Rules;
  settings: Settings;
  busy: number;
  debug: { failAtStep: number; pauseAtStep: number; pauseMs: number; spinInDbMs: number; skipFlush: boolean; skipPatch: boolean };
  trash: Map<string, string>;          // .trash: ID -> path of its newest copy
  note(ev: string, extra?: unknown): void;
  bump(): void;
  save(): Promise<void>;
  writeState(name: string, data: unknown): Promise<void>;
  awaitIndexed(path: string): Promise<unknown>;
  resolveWaiters(path: string): void;
  refreshTrash(): Promise<void>;
  titleOf(id: string): string;
  titleGroups(): Map<string, string[]>;
  pageKeyOf(id: string): string | null;
  redrawSectionLinks(): void;         // round 4, phase 3: links to sections drawn again (a section renamed, removed or back)
}
