// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { Transaction } from '../../old_concepts/transactions/Transaction';
import type { TransactionView } from '../../old_concepts/transactions/TransactionView';
import { entriesOf } from '../../shared/util';
import { Constraint } from '../Rule';
import type { RuleContext, Found } from '../Rule';

// ==== GROUP: C-composition-one-whole ====
// What: a part's parents come from one Composition relationship at a time
// Kind: Rules (constraint)
// Why grouped: one rule per file
export class CompositionOneWhole extends Constraint {
  // a part's parents come from one Composition relationship at a time (several parents through it are fine)
  check(v: TransactionView, transaction: Transaction, ctx: RuleContext) {
    const out: Found[] = [];
    for (const id of ctx.objects) {
      if (!v.exists(id)) continue; const n = v.nameOf(id);
      const wholes = entriesOf(v.schema.relationships).filter(([rn, r]) => r.kind === 'Composition' && r.storage.form !== 'ObsidianIndex' && !!n && r.from.types.includes(n) && v.outgoing(rn, id).length);
      if (wholes.length > 1) out.push({ id, message: wholes.some(([rn]) => rn === 'SubtaskOf') ? `${v.title(id)} is a subtask and also has its own project or area.` : `${v.title(id)} is part of two kinds of whole.` });
    }
    return out;
  }
}
// ==== END GROUP: C-composition-one-whole ====
