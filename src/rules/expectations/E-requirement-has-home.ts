// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { hangingRule, isType } from './hanging';

export const RequirementHasHome = hangingRule('Requirements with no project or area', isType('Requirement'), 'project or area');
