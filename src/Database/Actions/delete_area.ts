// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { NotebookDatabase } from '../Core/index.ts';

// Takes along the projects that are in no other area.
export function deleteArea(db: NotebookDatabase, area: string): void {
    db.write('delete_area', (tx) => tx.deleteObject(area));
}
