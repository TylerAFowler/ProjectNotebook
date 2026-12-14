// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { RuleId } from '../schema/schema-types';
import type { Host } from '../Host';
import type { RuleDefinition } from '../schema/SchemaJson';
import type { Edge, View } from '../relationships/types';
import type { Transaction } from '../old_concepts/transactions/Transaction';
import type { TransactionView } from '../old_concepts/transactions/TransactionView';
import type { Problem } from '../old_concepts/transactions/types';

// ==== GROUP: Rule base and context ====
// What: the base every rule extends; what a transaction changes, for the constraints; a found problem
// Kind: Rules engine (definition)
// Why grouped: the shapes every rule shares
class Rule {
  id: RuleId; type: RuleDefinition['type']; definition: RuleDefinition; plugin!: Host;
  constructor(id: RuleId, def: RuleDefinition) { this.id = id; this.type = def.type; this.definition = def; }
}

// what a transaction changes, for the constraints: the objects it touches and the links it adds
export interface RuleContext { objects: string[]; newEdges: Edge[] }
export type Found = Omit<Problem, 'rule'>;
// ==== END GROUP: Rule base and context ====

// ==== GROUP: Constraint ====
// What: the constraint base: checked on what a transaction changes
// Kind: Rules engine (definition)
// Why grouped: one base class
export class Constraint extends Rule {
  // checked on what the transaction changes; returns problems [{ id, message }]
  check(v: TransactionView, transaction: Transaction, ctx: RuleContext): Found[] { return []; }
}
// ==== END GROUP: Constraint ====

// ==== GROUP: Expectation ====
// What: the expectation base: applies, fails, its Warnings label and question
// Kind: Rules engine (definition)
// Why grouped: one base class
export class Expectation extends Rule {
  applies(v: View, id: string) { return false; }      // is this object one the expectation is about?
  fails(v: View, id: string) { return false; }        // does it fail now?
  label = '';                                         // the Warnings section
  aboutToBreak(v: View, ids: string[]) { return ''; } // the dialog text
  askOnCreate?: boolean;                              // false: never asked about an object the action creates
  askInForms?: boolean;                               // asked by the forms themselves, not by the generic dialog
}
// ==== END GROUP: Expectation ====
