// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { TFolder } from 'obsidian';

// Undocumented Obsidian members, each approved one by one and checked after every Obsidian update (U1, U16: the rows
// of that checklist).
// Only these may be used, only through undocumented('<row>', obj), and each is optional: Obsidian may remove it, so
// every use must be guarded (`?.`) and the plugin carries on without it.
interface Undocumented {
  U1: { updateTitle?(): void };   // Workspace: refresh the window title
  U16: { hide?(): void };         // HoverPopover: close a link preview
  // SQLite prototype, round 2 (Claude's judgement, listed in the write-up): FileManager: where Obsidian makes a new file
  // of an extension when a link to a file that does not exist is opened. Without a creator for an extension Obsidian
  // makes a Markdown file instead ("ID.pnote.md"). Obsidian's own Canvas and Bases register theirs the same way
  UP1: { registerFileParentCreator?(extension: string, parent: (sourcePath: string) => TFolder): void; unregisterFileCreator?(extension: string): void };
  // (UP2 is a value convention, not a member: the ephemeral-state keys line / startLoc / endLoc, TitledView)
  // Vault: read and write one of the vault's own settings (app.json); used for "Excluded files" (`userIgnoreFilters`, a
  // list of path prefixes or /regex/). Takes effect at once; Obsidian writes app.json about 1 s later (9 Dec test F)
  UP3: { getConfig?(key: string): unknown; setConfig?(key: string, value: unknown): void };
}
export const undocumented = <R extends keyof Undocumented>(row: R, o: object) => o as Undocumented[R];
