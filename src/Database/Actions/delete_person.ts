// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { NotebookDatabase } from '../Core/index.ts';

// You is refused: its definition is not deletable.
export function deletePerson(db: NotebookDatabase, person: string): void {
    db.write('delete_person', (tx) => tx.deleteObject(person));
}
