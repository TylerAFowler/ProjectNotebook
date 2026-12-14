// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { hangingRule, isType } from './hanging';

// ==== GROUP: E-series-has-home ====
// What: a recurring meeting has a project or area
// Kind: Rules (expectation)
// Why grouped: one rule per file
export const SeriesHasHome = hangingRule('Series with no project or area', isType('RecurringMeeting'), 'project or area');
// ==== END GROUP: E-series-has-home ====
