// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { projectPerson } from '../../Relationship/index.ts';
import type { NotebookDatabase } from '../Core/index.ts';

// Returns the ID of the link.
export function addPersonToProject(db: NotebookDatabase, project: string, person: string): string {
    return db.write('add_person_to_project', (tx) => tx.attach(projectPerson, project, person));
}
