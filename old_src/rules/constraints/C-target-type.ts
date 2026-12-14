// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { Transaction } from '../../old_concepts/transactions/Transaction';
import type { TransactionView } from '../../old_concepts/transactions/TransactionView';
import { BUILT, TYPE_LABEL } from '../../shared/constants';
import { Constraint } from '../Rule';
import type { RuleContext, Found } from '../Rule';

// ==== GROUP: C-target-type ====
// What: a link's target is of a type its relationship allows
// Kind: Rules (constraint)
// Why grouped: one rule per file
export class TargetType extends Constraint {
  check(v: TransactionView, transaction: Transaction, ctx: RuleContext) {
    const out: Found[] = [];
    for (const e of ctx.newEdges) {
      const r = v.schema.relationships[e.relationship];
      if (!e.to) { out.push({ id: e.from, missing: 'text:' + e.text, message: `${v.title(e.from)}: “${e.text}” cannot be found.` }); continue; }
      const n = v.nameOf(e.to) || (v.schema.isSingleton(e.to) ? e.to : null);
      if (!v.exists(e.to) && !v.schema.isSingleton(e.to)) out.push({ id: e.from, missing: e.to, message: `${v.title(e.from)}: ${v.title(e.to)} cannot be found.` });
      else if (!n || !r.to.types.includes(n)) { const ok = r.to.types.filter(t => BUILT.includes(t) || v.schema.isSingleton(t)).map(t => TYPE_LABEL[t] || t), an = (w: string) => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w; out.push({ id: e.from, message: `${v.title(e.to)} is not ${ok.map(an).join(' or ')}.` }); }
    }
    return out;
  }
}
// ==== END GROUP: C-target-type ====
