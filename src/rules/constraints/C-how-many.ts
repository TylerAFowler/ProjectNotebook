// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { Transaction } from '../../old_concepts/transactions/Transaction';
import type { TransactionView } from '../../old_concepts/transactions/TransactionView';
import { entriesOf } from '../../shared/util';
import { Constraint } from '../Rule';
import type { RuleContext, Found } from '../Rule';

// ==== GROUP: C-how-many ====
// What: a relationship's how-many is kept
// Kind: Rules (constraint)
// Why grouped: one rule per file
export class HowMany extends Constraint {
  check(v: TransactionView, transaction: Transaction, ctx: RuleContext) {
    const out: Found[] = [];
    for (const e of ctx.newEdges) { const r = v.schema.relationships[e.relationship]; if (r.how_many === 'OneToOne' && e.to && v.incoming(e.relationship, e.to).length > 1) out.push({ id: e.from, message: `${v.title(e.to)} is already ${e.relationship === 'NextAction' ? 'the next action of another project' : 'linked once'}.` }); }
    for (const id of ctx.objects) { const n = v.nameOf(id); for (const [rn, r] of entriesOf(v.schema.relationships)) if (r.storage.form === 'LinkNote' && r.from.many !== '0..n' && !!n && r.from.types.includes(n) && v.outgoing(rn, id).length > 1) out.push({ id, message: `${v.title(id)} has more than one ${r.from.name}.` }); }
    return out;
  }
}
// ==== END GROUP: C-how-many ====
