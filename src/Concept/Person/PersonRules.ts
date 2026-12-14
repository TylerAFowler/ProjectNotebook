// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Person: its constraints (moved from rules/constraints).
// ==== GROUP: Constraints ====
// What: You cannot be deleted
// Kind: Rules (constraints)
// Why grouped: the constraint that only concerns people (You)

export class YouNotDeleted extends Constraint { check(v: TransactionView, transaction: Transaction) { const y = transaction.plugin.settings.you; return y && transaction.changes.get(y)?.kind === 'trash' ? [{ id: y, message: 'You cannot be deleted.' }] : []; } }
// ==== END GROUP: Constraints ====
