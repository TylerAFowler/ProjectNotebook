// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { View } from '../../relationships/types';
import { normalizeText } from '../../shared/util';
import { Expectation } from '../Rule';

// ==== GROUP: E-unique-title ====
// What: titles are not repeated within a type
// Kind: Rules (expectation)
// Why grouped: one rule per file
export class UniqueTitle extends Expectation {
  label = 'Repeated titles';
  applies(v: View, id: string) { const n = v.nameOf(id); return !!n && (this.definition.objects || []).includes(n); }
  fails(v: View, id: string) { const t = v.frontMatter(id)?.title; return typeof t === 'string' && (this.plugin.titleGroups().get(`${v.nameOf(id)}|${normalizeText(t)}`) || []).length > 1; }
  aboutToBreak() { return ''; } // the forms' "same title" warning is this event; saving = Continue
  askInForms = true;
}
// ==== END GROUP: E-unique-title ====
