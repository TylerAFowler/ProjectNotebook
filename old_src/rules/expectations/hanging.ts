// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { View } from '../../relationships/types';
import { Derived } from '../Derived';
import { Expectation } from '../Rule';

// ==== GROUP: Hanging rules ====
// What: the "…-has-home" expectation maker and its type test
// Kind: Rules (expectation factory)
// Why grouped: every "has home" expectation is made here
export const hangingRule = (label: string, applies: (v: View, id: string) => boolean, what: string) => class extends Expectation {
  // "…-has-home": hanging = expected to have a parent and has none. Nothing asks on create; removing the last parent in
  // a form still asks
  label = label;
  askOnCreate = false;
  applies(v: View, id: string) { return applies(v, id); }
  fails(v: View, id: string) { return !Derived.parents(v, id).length; }
  aboutToBreak(v: View, ids: string[]) { return ids.length === 1 ? `${v.title(ids[0]!)} will have no ${what}. It will be listed in Warnings.` : `${ids.length} items will have no ${what}. They will be listed in Warnings.`; }
};
export const isType = (n: string) => (v: View, id: string) => v.nameOf(id) === n;
// ==== END GROUP: Hanging rules ====
