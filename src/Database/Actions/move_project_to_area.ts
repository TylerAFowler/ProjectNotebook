// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { projectInArea } from '../../Relationship/index.ts';
import type { NotebookDatabase } from '../Core/index.ts';

// `link` says which of the project's areas is replaced.
export function moveProjectToArea(db: NotebookDatabase, link: string, area: string): void {
    db.write('move_project_to_area', (tx) => tx.move(projectInArea, link, area));
}
