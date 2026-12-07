// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { RuleId } from '../../schema-types';
import type { Host } from '../Host';
import type { RuleDef } from '../schema/SchemaJson';
import type { Edge, View } from '../store/types';
import type { Tx } from '../transactions/Tx';
import type { TxView } from '../transactions/TxView';
import type { Problem } from '../transactions/types';

class Rule {
  id: RuleId; type: RuleDef['type']; def: RuleDef; P!: Host;
  constructor(id: RuleId, def: RuleDef) { this.id = id; this.type = def.type; this.def = def; }
}

// what a transaction changes, for the constraints: the objects it touches and the links it adds
export interface Ctx { objects: string[]; newEdges: Edge[] }
export type Found = Omit<Problem, 'rule'>;

// ---------- constraints ----------
export class Constraint extends Rule {
  // checked on what the transaction changes; returns problems [{ id, message }]
  check(v: TxView, tx: Tx, ctx: Ctx): Found[] { return []; }
}

// ---------- expectations ----------
export class Expectation extends Rule {
  applies(v: View, id: string) { return false; }      // is this object one the expectation is about?
  fails(v: View, id: string) { return false; }        // does it fail now?
  label = '';                                         // the Warnings section
  aboutToBreak(v: View, ids: string[]) { return ''; } // the dialog text
  askOnCreate?: boolean;                              // false: never asked about an object the action creates
  askInForms?: boolean;                               // asked by the forms themselves, not by the generic dialog
}
