// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { hangingRule, isType } from './hanging';

export const SeriesHasHome = hangingRule('Series with no project or area', isType('RecurringMeeting'), 'project or area');
