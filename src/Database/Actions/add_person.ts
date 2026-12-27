// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Person } from '../../Concept/index.ts';
import { formatLocalTimestamp } from '../../Utils/utils.ts';
import { checkInput, type NotebookDatabase } from '../Core/index.ts';

// Returns the new person's ID.
export function addPerson(db: NotebookDatabase, person: Person.New): string {
    const fields = checkInput(Person.newSchema, person);
    const created = formatLocalTimestamp(new Date());
    return db.write('add_person', (tx) => tx.createObject(Person.definition.type, { ...fields, created }));
}
