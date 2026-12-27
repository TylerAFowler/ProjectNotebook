// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { projectPerson } from '../../Relationship/index.ts';
import type { NotebookDatabase } from '../Core/index.ts';

export function removePersonFromProject(db: NotebookDatabase, link: string): void {
    db.write('remove_person_from_project', (tx) => tx.detach(projectPerson, link));
}
