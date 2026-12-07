// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler

export interface Settings {
  you: string; setupDone: boolean; undoHistory: number; muted: string[]; hangingOff: boolean;
  restoreOnBack: boolean; restoreMode: string; statuses: string[];
  ownView: boolean; brokenLinkCreates: boolean; aliasPickObsidian: boolean; homeAtStart: boolean;
}
export const DEFAULTS: Settings = {
  you: '', setupDone: false, undoHistory: 100, muted: [], hangingOff: false,
  restoreOnBack: true, restoreMode: 'back', statuses: ['in progress', 'waiting', 'blocked', 'cancelled'],
  ownView: true, brokenLinkCreates: false, aliasPickObsidian: false, homeAtStart: true,
};
