// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { Transaction } from '../../old_concepts/transactions/Transaction';
import type { TransactionView } from '../../old_concepts/transactions/TransactionView';
import type { Edge } from '../../relationships/types';
import { Constraint } from '../Rule';
import type { RuleContext } from '../Rule';

// ==== GROUP: C-link-ends-exist ====
// What: a new link's ends exist
// Kind: Rules (constraint)
// Why grouped: one rule per file
export class LinkEndsExist extends Constraint { check(v: TransactionView, transaction: Transaction, ctx: RuleContext) { return ctx.newEdges.filter((e): e is Edge & { via: string } => !!e.via && (!v.exists(e.from) || !e.to || !v.exists(e.to))).map(e => ({ id: e.via, missing: !v.exists(e.from) ? e.from : e.to || 'text:' + e.text, message: `A ${e.relationship} link points at ${!v.exists(e.from) ? v.title(e.from) : e.to ? v.title(e.to) : e.text}, which cannot be found.` })); } }
// ==== END GROUP: C-link-ends-exist ====
