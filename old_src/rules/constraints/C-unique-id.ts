// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { Transaction } from '../../old_concepts/transactions/Transaction';
import type { TransactionView } from '../../old_concepts/transactions/TransactionView';
import { Constraint } from '../Rule';

// ==== GROUP: C-unique-id ====
// What: IDs are unique
// Kind: Rules (constraint)
// Why grouped: one rule per file
export class UniqueId extends Constraint { check(v: TransactionView, transaction: Transaction) { return [...transaction.changes.values()].filter(c => c.kind === 'create' && (transaction.store.exists(c.id) || transaction.store.duplicateIds.has(c.id))).map(c => ({ id: c.id, message: `Two notes have the ID ${c.id}.` })); } }
// ==== END GROUP: C-unique-id ====
