// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Project: its constraints and expectations (moved from rules/constraints and rules/expectations).
// ==== GROUP: Constraints ====
// What: the next action is an open task in the project; a project is not inside a project
// Kind: Rules (constraints)
// Why grouped: the constraints that only concern projects
export class NextActionInProject extends Constraint {
  check(v: TransactionView, transaction: Transaction) {
    const out: Found[] = [];
    for (const e of transaction.store.allEdges('NextAction').concat(transaction.view().added.get('NextAction') || [])) {
      if (!v.exists(e.from) || !e.to) continue; const t = v.target('NextAction', e.from); if (t !== e.to) continue;
      if (!v.exists(t) || Derived.done(v, t) || !Derived.containers(v, t).includes(e.from)) out.push({ id: e.from, message: `${v.title(t)} is not an open task in ${v.title(e.from)}, so it cannot be its next action.` });
    }
    return out;
  }
}


export class ProjectNotInProject extends Constraint { }
// ==== END GROUP: Constraints ====
// ==== GROUP: Expectations ====
// What: a project has an area
// Kind: Rules (expectations)
// Why grouped: the expectations that only concern projects

export const ProjectInArea = hangingRule('Projects with no area', (v, id) => v.schema.implements(v.nameOf(id), 'IProject'), 'area');
// ==== END GROUP: Expectations ====
