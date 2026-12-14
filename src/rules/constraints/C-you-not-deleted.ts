// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { Transaction } from '../../old_concepts/transactions/Transaction';
import type { TransactionView } from '../../old_concepts/transactions/TransactionView';
import { Constraint } from '../Rule';

export class YouNotDeleted extends Constraint { check(v: TransactionView, transaction: Transaction) { const y = transaction.plugin.settings.you; return y && transaction.changes.get(y)?.kind === 'trash' ? [{ id: y, message: 'You cannot be deleted.' }] : []; } }
