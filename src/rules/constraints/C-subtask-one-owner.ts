// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { Transaction } from '../../old_concepts/transactions/Transaction';
import type { TransactionView } from '../../old_concepts/transactions/TransactionView';
import { Constraint } from '../Rule';
import type { RuleContext } from '../Rule';

export class SubtaskOneOwner extends Constraint { check(v: TransactionView, transaction: Transaction, ctx: RuleContext) { return ctx.objects.filter(id => v.exists(id) && v.nameOf(id) === 'Task' && v.target('SubtaskOf', id) && v.outgoing('TaskOwner', id).length > 1).map(id => ({ id, message: `A subtask can have one owner (${v.title(id)}).` })); } }
