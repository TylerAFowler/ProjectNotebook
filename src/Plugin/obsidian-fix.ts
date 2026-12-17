// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { moment as obsidianMoment } from 'obsidian';

if (typeof obsidianMoment !== 'function') {
    console.error('This version of Obsidian no longer provides the moment API.');
}

export const moment = obsidianMoment as unknown as typeof import("moment");

