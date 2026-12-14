// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { hangingRule, isType } from './hanging';

// ==== GROUP: E-requirement-has-home ====
// What: a requirement has a project or area
// Kind: Rules (expectation)
// Why grouped: one rule per file
export const RequirementHasHome = hangingRule('Requirements with no project or area', isType('Requirement'), 'project or area');
// ==== END GROUP: E-requirement-has-home ====
