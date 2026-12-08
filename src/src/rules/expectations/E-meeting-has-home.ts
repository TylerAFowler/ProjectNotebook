// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { hangingRule, isType } from './hanging';

export const MeetingHasHome = hangingRule('Meetings with no project or area', isType('Meeting'), 'project or area');
