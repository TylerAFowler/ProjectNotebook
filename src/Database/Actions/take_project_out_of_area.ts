// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { projectInArea } from '../../Relationship/index.ts';
import type { NotebookDatabase } from '../Core/index.ts';

// The project stays, also when this was its last area.
export function takeProjectOutOfArea(db: NotebookDatabase, link: string): void {
    db.write('take_project_out_of_area', (tx) => tx.detach(projectInArea, link));
}
