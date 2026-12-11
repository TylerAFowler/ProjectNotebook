// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler

export interface Settings {
  you: string; setupDone: boolean; undoHistory: number; muted: string[]; hangingOff: boolean;
  restoreOnBack: boolean; restoreMode: string; statuses: string[];
  ownView: boolean; brokenLinkCreates: boolean; aliasPickObsidian: boolean; homeAtStart: boolean;
  // round 2: the Obsidian version last warned about (a newer patch), the newer version the user chose "Continue anyway"
  // for, and whether the plugin itself added the managed folder to Excluded files (removed again only then)
  versionWarned: string; continuedOn: string; excludedAdded: boolean;
}
export const DEFAULTS: Settings = {
  you: '', setupDone: false, undoHistory: 100, muted: [], hangingOff: false,
  restoreOnBack: true, restoreMode: 'back', statuses: ['in progress', 'waiting', 'blocked', 'cancelled'],
  ownView: true, brokenLinkCreates: false, aliasPickObsidian: false, homeAtStart: true,
  versionWarned: '', continuedOn: '', excludedAdded: false,
};
