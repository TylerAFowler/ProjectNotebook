// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { Transaction } from '../../old_concepts/transactions/Transaction';
import type { TransactionView } from '../../old_concepts/transactions/TransactionView';
import { Derived } from '../Derived';
import { Constraint } from '../Rule';
import type { Found } from '../Rule';

export class NextActionInProject extends Constraint {
  check(v: TransactionView, transaction: Transaction) {
    const out: Found[] = [];
    for (const e of transaction.store.allEdges('NextAction').concat(transaction.view().added.get('NextAction') || [])) {
      if (!v.exists(e.from) || !e.to) continue; const t = v.target('NextAction', e.from); if (t !== e.to) continue;
      if (!v.exists(t) || Derived.done(v, t) || !Derived.containers(v, t).includes(e.from)) out.push({ id: e.from, message: `${v.title(t)} is not an open task in ${v.title(e.from)}, so it cannot be its next action.` });
    }
    return out;
  }
}
