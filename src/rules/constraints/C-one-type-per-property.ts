// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Constraint } from '../Rule';

// ==== GROUP: C-one-type-per-property ====
// What: one type per property name (checked on the schema, nothing at run time)
// Kind: Rules (constraint)
// Why grouped: one rule per file
export class OneTypePerProperty extends Constraint { }
// ==== END GROUP: C-one-type-per-property ====
