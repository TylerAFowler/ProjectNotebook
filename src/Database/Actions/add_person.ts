// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { personDefinition } from '../../Concept/Person/person_definition.ts';
import { formatLocalTimestamp } from '../../Shared/local_time.ts';
import { createObject } from '../Core/create_object.ts';
import { runTransaction, type Database } from '../Core/database.ts';

export interface NewPerson {
  title: string;
  role?: string;
  org?: string;
  email?: string;
  phone?: string;
}

// Returns the new person's ID.
export function addPerson(db: Database, person: NewPerson): string {
  return runTransaction(db, (tx) => createObject(tx, personDefinition.type, {
    ...person,
    created: formatLocalTimestamp(new Date()),
  }));
}
