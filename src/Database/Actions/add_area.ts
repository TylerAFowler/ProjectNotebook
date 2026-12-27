// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Area } from '../../Concept/index.ts';
import { formatLocalTimestamp } from '../../Utils/utils.ts';
import { checkInput, type NotebookDatabase } from '../Core/index.ts';

// Returns the new area's ID.
export function addArea(db: NotebookDatabase, area: Area.New): string {
    const fields = checkInput(Area.newSchema, area);
    const created = formatLocalTimestamp(new Date());
    return db.write('add_area', (tx) => tx.createObject(Area.definition.type, { ...fields, created }));
}
