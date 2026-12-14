// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Every constraint by its rule ID; each rule is in its own file in constraints/.
import type { RuleId, ConstraintId } from '../schema/schema-types';
import type { RuleDefinition } from '../schema/SchemaJson';
import type { Constraint } from './Rule';
import { HasTitle } from './constraints/C-has-title';
import { UniqueId } from './constraints/C-unique-id';
import { TargetType } from './constraints/C-target-type';
import { LinkEndsExist } from './constraints/C-link-ends-exist';
import { HowMany } from './constraints/C-how-many';
import { CompositionOneWhole } from './constraints/C-composition-one-whole';
import { SubtaskNoHome } from './constraints/C-subtask-no-home';
import { NoCycles } from './constraints/C-no-cycles';
import { SubtaskOneOwner } from './constraints/C-subtask-one-owner';
import { YouNotDeleted } from './constraints/C-you-not-deleted';
import { ArchivedReadOnly } from './constraints/C-archived-read-only';
import { NextActionInProject } from './constraints/C-next-action-in-project';
import { MeetingRecordLocked } from './constraints/C-meeting-record-locked';
import { PropertyHoldsType } from './constraints/C-property-type';
import { AreaTopLevel } from './constraints/C-area-top-level';
import { ProjectNotInProject } from './constraints/C-project-not-in-project';
import { OneTypePerProperty } from './constraints/C-one-type-per-property';

// ==== GROUP: Constraint registry ====
// What: every constraint class by its rule ID
// Kind: Wiring (registry)
// Why grouped: the one list the rules engine reads
export const CONSTRAINTS: Partial<Record<RuleId, new (id: RuleId, def: RuleDefinition) => Constraint>> = {
  'C-has-title': HasTitle,
  'C-unique-id': UniqueId,
  'C-target-type': TargetType,
  'C-link-ends-exist': LinkEndsExist,
  'C-how-many': HowMany,
  'C-composition-one-whole': CompositionOneWhole,
  'C-subtask-no-home': SubtaskNoHome,
  'C-no-cycles': NoCycles,
  'C-subtask-one-owner': SubtaskOneOwner,
  'C-you-not-deleted': YouNotDeleted,
  'C-archived-read-only': ArchivedReadOnly,
  'C-next-action-in-project': NextActionInProject,
  'C-meeting-record-locked': MeetingRecordLocked,
  'C-property-type': PropertyHoldsType,
  'C-area-top-level': AreaTopLevel,
  'C-project-not-in-project': ProjectNotInProject,
  'C-one-type-per-property': OneTypePerProperty,
} satisfies Partial<Record<ConstraintId, unknown>>;
// ==== END GROUP: Constraint registry ====
