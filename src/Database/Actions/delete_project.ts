// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { NotebookDatabase } from '../Core/index.ts';

export function deleteProject(db: NotebookDatabase, project: string): void {
    db.write('delete_project', (tx) => tx.deleteObject(project));
}
