// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { View } from '../../relationships/types';
import { Derived } from '../Derived';
import { Expectation } from '../Rule';

export class TaskHasOwner extends Expectation {
  label = 'Tasks with no owner';
  applies(v: View, id: string) { return v.nameOf(id) === 'Task' && !Derived.done(v, id); }
  fails(v: View, id: string) { return !Derived.owners(v, id).length; }
  aboutToBreak(v: View, ids: string[]) { return ids.length === 1 ? `${v.title(ids[0]!)} has no owner. It will be listed under "Tasks with no owner".` : `${ids.length} tasks will have no owner. They will be listed under "Tasks with no owner".`; }
}
