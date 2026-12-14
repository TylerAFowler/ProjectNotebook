// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Area: its constraints (moved from rules/constraints).
// ==== GROUP: Constraints ====
// What: an area is at the top level
// Kind: Rules (constraints)
// Why grouped: the constraints that only concern areas

export class AreaTopLevel extends Constraint {
  // a schema check: the generator refuses a schema that breaks it, so nothing is left to check at run time
}
// ==== END GROUP: Constraints ====
