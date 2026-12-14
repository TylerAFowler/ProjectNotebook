// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { Transaction } from '../../old_concepts/transactions/Transaction';
import type { TransactionView } from '../../old_concepts/transactions/TransactionView';
import { entriesOf } from '../../shared/util';
import { Constraint } from '../Rule';
import type { RuleContext, Found } from '../Rule';

// ==== GROUP: C-no-cycles ====
// What: no circular Composition / Aggregation chains
// Kind: Rules (constraint)
// Why grouped: one rule per file
export class NoCycles extends Constraint {
  check(v: TransactionView, transaction: Transaction, ctx: RuleContext) {
    const out: Found[] = [];
    const rels = entriesOf(v.schema.relationships).filter(([, r]) => (r.kind === 'Composition' || r.kind === 'Aggregation') && r.from.types.some(t => r.to.types.includes(t)));
    for (const id of ctx.objects) for (const [rn] of rels) {
      const chain = [id], seen = new Set([id]); let cur = id;
      for (;;) { const t = v.target(rn, cur); if (!t) break; if (t === id) { out.push({ id, message: `Circular relationships are not allowed (${[...chain, id].map(x => v.title(x)).join(' → ')}).` }); break; } if (seen.has(t)) break; seen.add(t); chain.push(t); cur = t; }
    }
    return out;
  }
}
// ==== END GROUP: C-no-cycles ====
