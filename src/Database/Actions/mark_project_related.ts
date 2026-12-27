// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { projectRelatedTo } from '../../Relationship/index.ts';
import type { NotebookDatabase } from '../Core/index.ts';

// Refused for an area the project is already in. Returns the ID of the link.
export function markProjectRelated(db: NotebookDatabase, project: string, area: string): string {
    return db.write('mark_project_related', (tx) => tx.attach(projectRelatedTo, project, area));
}
