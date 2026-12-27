// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { projectInArea } from '../../Relationship/index.ts';
import type { NotebookDatabase } from '../Core/index.ts';

// A project can be in several areas. Returns the ID of the link.
export function putProjectInArea(db: NotebookDatabase, project: string, area: string): string {
    return db.write('put_project_in_area', (tx) => tx.attach(projectInArea, project, area));
}
