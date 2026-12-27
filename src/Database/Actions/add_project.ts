// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Project } from '../../Concept/index.ts';
import { projectInArea } from '../../Relationship/index.ts';
import { formatLocalTimestamp } from '../../Utils/utils.ts';
import { checkInput, type NotebookDatabase } from '../Core/index.ts';

// Puts the new project in `areas` as part of the same action. Returns the new project's ID.
export function addProject(db: NotebookDatabase, project: Project.New, areas: readonly string[] = []): string {
    const fields = checkInput(Project.newSchema, project);
    const created = formatLocalTimestamp(new Date());
    const links = areas.map((area) => ({ relationship: projectInArea, to: area }));
    return db.write('add_project', (tx) => tx.createObject(Project.definition.type, { ...fields, created }, links));
}
