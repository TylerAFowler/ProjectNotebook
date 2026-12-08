// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { hangingRule, isType } from './hanging';

export const IssueHasHome = hangingRule('Issues with no project or area', isType('Issue'), 'project or area');
