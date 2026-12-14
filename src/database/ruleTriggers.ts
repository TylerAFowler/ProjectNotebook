// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { Layout } from './Layout';
import { q, lit } from './sql';

// Constraints that name their own relationships, as SQLite triggers.
// ==== GROUP: Helper ====
// What: the RAISE statement
// Kind: Helpers (SQL)
// Why grouped: one helper
const raise = (rule: string, text: string) => `SELECT RAISE(ABORT, ${lit(`${rule}: ${text}`)})`;
// ==== END GROUP: Helper ====

export function ruleTriggers(layout: Layout): string[] {
  // the generic constraints (how many, target type, link ends, cycles, one whole, title, property types, unique ID)
  // come from Layout. A trigger is made only when every table it reads is in the database. C-archived-read-only is not
  // here: it refuses our actions only, while Obsidian's editor stays free, so it belongs to the transaction manager
  const out: string[] = [];
  const has = (...names: string[]) => names.every(n => layout.object(n) || layout.link(n));
  // ==== GROUP: Task trigger: C-subtask-one-owner ====
  // What: a task with a parent has at most one owner
  // Kind: Rules as SQL (Task)
  // Why grouped: a Task constraint; candidate for Concept/Task/
  // C-subtask-one-owner: a task with a parent has at most one owner
  if (has('Task', 'SubtaskOf', 'TaskOwner')) {
    const r = raise('C-subtask-one-owner', 'a subtask has at most one owner');
    out.push(
      `CREATE TRIGGER ${q('C-subtask-one-owner_owner')} BEFORE INSERT ON ${q('TaskOwner')} WHEN EXISTS (SELECT 1 FROM ${q('SubtaskOf')} WHERE from_id = new.from_id) AND EXISTS (SELECT 1 FROM ${q('TaskOwner')} WHERE from_id = new.from_id) BEGIN ${r}; END`,
      `CREATE TRIGGER ${q('C-subtask-one-owner_parent')} BEFORE INSERT ON ${q('SubtaskOf')} WHEN (SELECT count(*) FROM ${q('TaskOwner')} WHERE from_id = new.from_id) > 1 BEGIN ${r}; END`,
    );
  }
  // ==== END GROUP: Task trigger: C-subtask-one-owner ====
  // ==== GROUP: Project trigger: C-next-action-in-project ====
  // What: the picked task is open and in the project
  // Kind: Rules as SQL (Project)
  // Why grouped: a Project constraint; candidate for Concept/Project/
  // C-next-action-in-project: the picked task is open and the project is one of its effective parents (its own TaskIn
  // links, or its top task's for a subtask: C-subtask-no-home). Checked when the link is written; a task finished
  // or moved later is the NextAction hooks' job (onPartFinished, onPartMoved), done by the transaction
  if (has('Task', 'Project', 'NextAction', 'SubtaskOf', 'TaskIn')) {
    const inProject = `EXISTS (WITH RECURSIVE up(id) AS (SELECT new.to_id UNION SELECT s.to_id FROM ${q('SubtaskOf')} s JOIN up ON s.from_id = up.id) SELECT 1 FROM ${q('TaskIn')} t JOIN up ON t.from_id = up.id WHERE t.to_id = new.from_id)`;
    const when = `NOT ${inProject} OR coalesce((SELECT done FROM ${q('Task')} WHERE id = new.to_id), 0) = 1`;
    const r = raise('C-next-action-in-project', 'the next action must be an open task in the project');
    out.push(
      `CREATE TRIGGER ${q('C-next-action-in-project')} BEFORE INSERT ON ${q('NextAction')} WHEN ${when} BEGIN ${r}; END`,
      `CREATE TRIGGER ${q('C-next-action-in-project_update')} BEFORE UPDATE ON ${q('NextAction')} WHEN ${when} BEGIN ${r}; END`,
    );
  }
  // ==== END GROUP: Project trigger: C-next-action-in-project ====
  // ==== GROUP: Person trigger: C-you-not-deleted ====
  // What: You cannot be deleted
  // Kind: Rules as SQL (Person / You)
  // Why grouped: a Person constraint; candidate for Concept/Person/
  // C-you-not-deleted: You is a setting (the Person's ID), copied into meta `you` by the database layer
  if (has('Person')) out.push(`CREATE TRIGGER ${q('C-you-not-deleted')} BEFORE DELETE ON ${q('Person')} WHEN old.id = (SELECT value FROM meta WHERE key = 'you') BEGIN ${raise('C-you-not-deleted', 'You cannot be deleted')}; END`);
  // ==== END GROUP: Person trigger: C-you-not-deleted ====
  return out;
}
