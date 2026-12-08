// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { hangingRule } from './hanging';

export const KnowledgeHasHome = hangingRule('Knowledge with no project or area', (v, id) => v.schema.implements(v.nameOf(id), 'IKnowledge'), 'project or area');
