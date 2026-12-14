// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { Transaction } from '../../old_concepts/transactions/Transaction';
import type { TransactionView } from '../../old_concepts/transactions/TransactionView';
import { readAs, EXPECTED, typeFits, shownValue } from '../../Concept/propertyValues';
import type { PropertyType } from '../../Concept/propertyValues';
import { Constraint } from '../Rule';
import type { Found } from '../Rule';

// ==== GROUP: C-property-type ====
// What: a property holds its schema type
// Kind: Rules (constraint)
// Why grouped: one rule per file
export class PropertyHoldsType extends Constraint {
  // our own actions are checked on what they write; a note whose properties cannot be read is never changed, and a
  // value that cannot be read is never written over, except by a conversion button (opts.convert). Notes edited outside
  // the plugin are shown live (Rules.propertyErrors)
  check(v: TransactionView, transaction: Transaction) {
    const out: Found[] = [], store = transaction.store, said = (k: string, val: unknown, t: string) => `\`${k}\` would be written as ${readAs(val)}, but it must be ${EXPECTED[t as PropertyType] || t}.`;
    for (const c of transaction.changes.values()) {
      if (c.kind === 'create') { for (const [k, t] of store.propTypesFor(c.frontMatter, store.schema.nameOfType(c.frontMatter.type))) if (!typeFits(t, c.frontMatter[k])) out.push({ id: c.id, message: `${v.title(c.id)}: ${said(k, c.frontMatter[k], t)}` }); continue; }
      if (store.broken.has(c.id)) { const b = store.broken.get(c.id)!; out.push({ id: c.id, message: `${v.title(c.id)} has a property error: its properties can't be read${b.line ? ` (line ${b.line})` : ''}, so it can't be changed. Fix it first (Warnings, Property errors).` }); continue; }
      if (c.kind !== 'modify') continue;
      const pre = store.writeBase(c.id) || {}, post = transaction.post(c.id) || {};
      for (const [k, t] of store.propTypes(c.id)) {
        if (JSON.stringify(pre[k]) === JSON.stringify(post[k])) continue;
        if (!typeFits(t, pre[k]) && !transaction.options.convert) out.push({ id: c.id, message: `${v.title(c.id)} has a property error: \`${k}\` was read as ${readAs(pre[k])} (${shownValue(pre[k])}), so it is not changed. Fix it first (Warnings, Property errors).` });
        else if (!typeFits(t, post[k])) out.push({ id: c.id, message: `${v.title(c.id)}: ${said(k, post[k], t)}` });
      }
    }
    return out;
  }
}
// ==== END GROUP: C-property-type ====
