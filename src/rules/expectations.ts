// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Every expectation by its rule ID; each rule is in its own file in expectations/.
import type { RuleId, ExpectationId } from '../schema/schema-types';
import type { RuleDefinition } from '../schema/SchemaJson';
import type { Expectation } from './Rule';
import { TaskHasHome } from './expectations/E-task-has-home';
import { ProjectInArea } from './expectations/E-project-in-area';
import { KnowledgeHasHome } from './expectations/E-knowledge-has-home';
import { MeetingHasHome } from './expectations/E-meeting-has-home';
import { SeriesHasHome } from './expectations/E-series-has-home';
import { IssueHasHome } from './expectations/E-issue-has-home';
import { RequirementHasHome } from './expectations/E-requirement-has-home';
import { TaskHasOwner } from './expectations/E-task-has-owner';
import { UniqueTitle } from './expectations/E-unique-title';

// ==== GROUP: Expectation registry ====
// What: every expectation class by its rule ID
// Kind: Wiring (registry)
// Why grouped: the one list the rules engine reads
export const EXPECTATIONS: Partial<Record<RuleId, new (id: RuleId, def: RuleDefinition) => Expectation>> = {
  'E-task-has-home': TaskHasHome,
  'E-project-in-area': ProjectInArea,
  'E-knowledge-has-home': KnowledgeHasHome,
  'E-meeting-has-home': MeetingHasHome,
  'E-series-has-home': SeriesHasHome,
  'E-issue-has-home': IssueHasHome,
  'E-requirement-has-home': RequirementHasHome,
  'E-task-has-owner': TaskHasOwner,
  'E-unique-title': UniqueTitle,
} satisfies Partial<Record<ExpectationId, unknown>>;
// ==== END GROUP: Expectation registry ====
