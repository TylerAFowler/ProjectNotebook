// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Task: its constraints and expectations (moved from rules/constraints and rules/expectations).
// ==== GROUP: Constraints ====
// What: a subtask has no project or area of its own; a subtask has one owner
// Kind: Rules (constraints)
// Why grouped: the constraints that only concern tasks

export class SubtaskNoHome extends Constraint {
  // the exclusive pair is enforced by C-composition-one-whole (same message)
  check() { return []; }
}

export class SubtaskOneOwner extends Constraint { check(v: TransactionView, transaction: Transaction, ctx: RuleContext) { return ctx.objects.filter(id => v.exists(id) && v.nameOf(id) === 'Task' && v.target('SubtaskOf', id) && v.outgoing('TaskOwner', id).length > 1).map(id => ({ id, message: `A subtask can have one owner (${v.title(id)}).` })); } }
// ==== END GROUP: Constraints ====
// ==== GROUP: Expectations ====
// What: a task has a project or area; a task has an owner
// Kind: Rules (expectations)
// Why grouped: the expectations that only concern tasks

export const TaskHasHome = hangingRule('Tasks with no project or area', (v, id) => v.nameOf(id) === 'Task' && !v.target('SubtaskOf', id), 'project or area');

export class TaskHasOwner extends Expectation {
  label = 'Tasks with no owner';
  applies(v: View, id: string) { return v.nameOf(id) === 'Task' && !Derived.done(v, id); }
  fails(v: View, id: string) { return !Derived.owners(v, id).length; }
  aboutToBreak(v: View, ids: string[]) { return ids.length === 1 ? `${v.title(ids[0]!)} has no owner. It will be listed under "Tasks with no owner".` : `${ids.length} tasks will have no owner. They will be listed under "Tasks with no owner".`; }
}
// ==== END GROUP: Expectations ====
