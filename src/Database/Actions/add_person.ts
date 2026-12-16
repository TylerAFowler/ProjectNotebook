// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Person } from '../../Concept/index.ts';
import { formatLocalTimestamp } from '../../Shared/local_time.ts';
import { createObject, runTransaction, type Database } from '../Core/index.ts';

export interface NewPerson {
  title: string;
  role?: string;
  org?: string;
  email?: string;
  phone?: string;
}

// Returns the new person's ID.
export function addPerson(db: Database, person: NewPerson): string {
  return runTransaction(db, (tx) => createObject(tx, Person.definition.type, {
    ...person,
    created: formatLocalTimestamp(new Date()),
  }));
}
