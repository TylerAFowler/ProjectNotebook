// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { apiVersion, requireApiVersion } from 'obsidian';
import { TESTED_UP_TO } from '../shared/constants';

// Round 2, decision 10: the running Obsidian against the last version tested. "minor" = a newer minor or major version
// (stops the features), "patch" = a newer patch of the tested minor version (warns once), "tested" = the tested version or
// older (minAppVersion in manifest.json keeps out older ones)
export interface VersionCheck { running: string; tested: string; result: 'tested' | 'patch' | 'minor' }
export function checkVersion(tested = TESTED_UP_TO): VersionCheck {
  const [major = 0, minor = 0, patch = 0] = tested.split('.').map(Number);
  const result = requireApiVersion(`${major}.${minor + 1}.0`) ? 'minor' : requireApiVersion(`${major}.${minor}.${patch + 1}`) ? 'patch' : 'tested';
  return { running: apiVersion, tested, result };
}
// "1.15.x" for the notices
export const testedLine = (tested = TESTED_UP_TO) => `${tested.split('.').slice(0, 2).join('.')}.x`;
