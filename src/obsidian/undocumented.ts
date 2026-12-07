// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler

// Undocumented Obsidian members, each approved one by one and checked after every Obsidian update (U1, U16: the rows
// of that checklist).
// Only these may be used, only through undocumented('<row>', obj), and each is optional: Obsidian may remove it, so
// every use must be guarded (`?.`) and the plugin carries on without it.
interface Undocumented {
  U1: { updateTitle?(): void };   // Workspace: refresh the window title
  U16: { hide?(): void };         // HoverPopover: close a link preview
}
export const undocumented = <R extends keyof Undocumented>(row: R, o: object) => o as Undocumented[R];
