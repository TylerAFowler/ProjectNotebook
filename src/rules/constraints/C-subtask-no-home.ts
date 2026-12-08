// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Constraint } from '../Rule';

export class SubtaskNoHome extends Constraint { check() { return []; } } // the exclusive pair is enforced by C-composition-one-whole (same message)
