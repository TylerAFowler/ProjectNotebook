// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { entriesOf } from '../shared/util';
import type { View } from '../relationships/types';

// ==== GROUP: Derived values ====
// What: done, parents, containers, archived, owners: worked out on any view
// Kind: Queries (on a view; Task / archive branches)
// Why grouped: every rule and view reads these the same way
export const Derived = {
  // derived values every rule and view uses, on any view (store or transaction)
  isTask: (v: View, id: string) => v.nameOf(id) === 'Task',
  done: (v: View, id: string) => v.frontMatter(id)?.done === true,
  parent: (v: View, id: string) => v.target('SubtaskOf', id),
  ownParents(v: View, id: string): string[] {
    // its stored parents: every Composition relationship it is the part of (a subtask's parent task; a top-level task's
    // projects and areas; a project's areas; a meeting's or a knowledge item's projects and areas). Several, none
    // primary
    const n = v.nameOf(id), out: string[] = []; if (!n) return out;
    for (const [rn, r] of entriesOf(v.schema.relationships)) {
      if (r.kind !== 'Composition' || r.storage.form === 'ObsidianIndex' || !r.from.types.includes(n)) continue;
      for (const e of v.outgoing(rn, id)) if (e.to && v.exists(e.to) && !out.includes(e.to)) out.push(e.to);
    }
    return out;
  },
  parents(v: View, id: string): string[] {
    // its parents as the archive and hanging rules read them: the stored ones; an action item with none uses its
    // meeting's (a task created from a meeting stores nothing unless its parents are changed)
    const own = Derived.ownParents(v, id); if (own.length) return own;
    if (v.nameOf(id) === 'Task') { const m = v.target('TaskFromMeeting', id); if (m && v.exists(m)) return Derived.ownParents(v, m); }
    return [];
  },
  containers(v: View, id: string | null, seen = new Set<string>()): string[] {
    // the work containers (projects, areas) it belongs to; a subtask: its top task's
    if (!id || seen.has(id)) return []; seen.add(id);
    if (v.nameOf(id) === 'Task') { const p = v.target('SubtaskOf', id); if (p) return Derived.containers(v, p, seen); }
    return Derived.parents(v, id);
  },
  ownMark: (v: View, id: string) => v.outgoing('ArchivedIn', id).some(e => e.to),
  archived(v: View, id: string | null, seen = new Set<string>()): boolean {
    // archived = its own mark, or all of its parents archived
    if (!id || seen.has(id)) return false; seen.add(id);
    if (Derived.ownMark(v, id)) return true;
    const ps = Derived.parents(v, id);
    return ps.length > 0 && ps.every(p => Derived.archived(v, p, new Set(seen)));
  },
  owners: (v: View, id: string) => v.outgoing('TaskOwner', id).map(e => e.to).filter(t => !!t),
};
// ==== END GROUP: Derived values ====
