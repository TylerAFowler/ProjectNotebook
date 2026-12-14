// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { Transaction } from '../../old_concepts/transactions/Transaction';
import type { TransactionView } from '../../old_concepts/transactions/TransactionView';
import { isBlank } from '../../Concept/propertyValues';
import { TYPE_LABEL } from '../../shared/constants';
import { Constraint } from '../Rule';
import type { RuleContext } from '../Rule';

// ==== GROUP: C-has-title ====
// What: every object has a title
// Kind: Rules (constraint)
// Why grouped: one rule per file
export class HasTitle extends Constraint { check(v: TransactionView, transaction: Transaction, ctx: RuleContext) { return ctx.objects.filter(id => v.exists(id) && v.nameOf(id) && !transaction.store.broken.has(id) && !(typeof v.frontMatter(id)?.title === 'string' ? (v.frontMatter(id)!.title as string).trim() : !isBlank(v.frontMatter(id)?.title))).map(id => ({ id, message: `A title is needed (${TYPE_LABEL[v.nameOf(id) ?? ''] || 'note'} ${id}).` })); } }
// ==== END GROUP: C-has-title ====
