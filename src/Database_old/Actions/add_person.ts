// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Person } from '../../Concept/index.ts';
import { formatLocalTimestamp } from '../../Utils/utils.ts';
import { checkInput, createObject, runTransaction, type Database } from '../Core/index.ts';

// Returns the new person's ID.
export function addPerson(db: Database, person: Person.New): string {
  const fields = checkInput(Person.newSchema, person);
  return runTransaction(db, (tx) => createObject(tx, Person.definition.type, {
    ...fields,
    created: formatLocalTimestamp(new Date()),
  }));
}
