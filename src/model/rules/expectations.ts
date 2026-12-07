// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { RuleId, ExpectationId } from '../../schema-types';
import { norm } from '../../shared/util';
import type { RuleDef } from '../schema/SchemaJson';
import type { View } from '../store/types';
import { D } from './D';
import { Expectation } from './Rule';

// "…-has-home": hanging = expected to have a parent and has none. Nothing asks on
// create (the user, 5 Dec 2026); removing the last parent in a form still asks.
const hangingRule = (label: string, applies: (v: View, id: string) => boolean, what: string) => class extends Expectation {
  label = label;
  askOnCreate = false;
  applies(v: View, id: string) { return applies(v, id); }
  fails(v: View, id: string) { return !D.parents(v, id).length; }
  aboutToBreak(v: View, ids: string[]) { return ids.length === 1 ? `${v.title(ids[0]!)} will have no ${what}. It will be listed in Warnings.` : `${ids.length} items will have no ${what}. They will be listed in Warnings.`; }
};
const isType = (n: string) => (v: View, id: string) => v.nameOf(id) === n;
export const EXPECTATIONS: Partial<Record<RuleId, new (id: RuleId, def: RuleDef) => Expectation>> = {
  'E-task-has-home': hangingRule('Tasks with no project or area', (v, id) => v.nameOf(id) === 'Task' && !v.target('SubtaskOf', id), 'project or area'),
  'E-project-in-area': hangingRule('Projects with no area', (v, id) => v.schema.implements(v.nameOf(id), 'IProject'), 'area'),
  'E-knowledge-has-home': hangingRule('Knowledge with no project or area', (v, id) => v.schema.implements(v.nameOf(id), 'IKnowledge'), 'project or area'),
  'E-meeting-has-home': hangingRule('Meetings with no project or area', isType('Meeting'), 'project or area'),
  'E-series-has-home': hangingRule('Series with no project or area', isType('RecurringMeeting'), 'project or area'),
  'E-issue-has-home': hangingRule('Issues with no project or area', isType('Issue'), 'project or area'),
  'E-requirement-has-home': hangingRule('Requirements with no project or area', isType('Requirement'), 'project or area'),
  'E-task-has-owner': class extends Expectation {
    label = 'Tasks with no owner';
    applies(v: View, id: string) { return v.nameOf(id) === 'Task' && !D.done(v, id); }
    fails(v: View, id: string) { return !D.owners(v, id).length; }
    aboutToBreak(v: View, ids: string[]) { return ids.length === 1 ? `${v.title(ids[0]!)} has no owner. It will be listed under "Tasks with no owner".` : `${ids.length} tasks will have no owner. They will be listed under "Tasks with no owner".`; }
  },
  'E-unique-title': class extends Expectation {
    label = 'Repeated titles';
    applies(v: View, id: string) { const n = v.nameOf(id); return !!n && (this.def.objects || []).includes(n); }
    fails(v: View, id: string) { const t = v.fm(id)?.title; return typeof t === 'string' && (this.P.titleGroups().get(`${v.nameOf(id)}|${norm(t)}`) || []).length > 1; }
    aboutToBreak() { return ''; } // the forms' "same title" warning is this event; saving = Continue
    askInForms = true;
  },
} satisfies Partial<Record<ExpectationId, unknown>>;
