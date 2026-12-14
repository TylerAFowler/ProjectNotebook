// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { hangingRule, isType } from './hanging';

// ==== GROUP: E-issue-has-home ====
// What: an issue has a project or area
// Kind: Rules (expectation)
// Why grouped: one rule per file
export const IssueHasHome = hangingRule('Issues with no project or area', isType('Issue'), 'project or area');
// ==== END GROUP: E-issue-has-home ====
