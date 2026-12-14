// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { hangingRule } from './hanging';

// ==== GROUP: E-knowledge-has-home ====
// What: a knowledge item has a project or area
// Kind: Rules (expectation)
// Why grouped: one rule per file
export const KnowledgeHasHome = hangingRule('Knowledge with no project or area', (v, id) => v.schema.implements(v.nameOf(id), 'IKnowledge'), 'project or area');
// ==== END GROUP: E-knowledge-has-home ====
