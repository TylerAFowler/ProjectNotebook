// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler

// ==== GROUP: Settings ====
// What: the settings and their defaults
// Kind: Definition (settings)
// Why grouped: the shape and its defaults go together
export interface Settings {
  you: string; setupDone: boolean; undoHistory: number; muted: string[]; hangingOff: boolean;
  restoreOnBack: boolean; restoreMode: string; statuses: string[];
  brokenLinkCreates: boolean; aliasPickObsidian: boolean; homeAtStart: boolean;
  // the Obsidian version last warned about (a newer patch), the newer version the user chose "Continue anyway"
  // for, and whether the plugin itself added the managed folder to Excluded files (removed again only then)
  versionWarned: string; continuedOn: string; excludedAdded: boolean;
}
export const DEFAULTS: Settings = {
  you: '', setupDone: false, undoHistory: 100, muted: [], hangingOff: false,
  restoreOnBack: true, restoreMode: 'back', statuses: ['in progress', 'waiting', 'blocked', 'cancelled'],
  brokenLinkCreates: false, aliasPickObsidian: false, homeAtStart: true,
  versionWarned: '', continuedOn: '', excludedAdded: false,
};
// ==== END GROUP: Settings ====
