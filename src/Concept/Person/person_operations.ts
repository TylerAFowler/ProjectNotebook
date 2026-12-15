// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { eq } from 'drizzle-orm';
import { runTransaction, type Database, type Transaction } from '../../Database/database.ts';
import { insertObject } from '../../Database/insert_object.ts';
import { objectTable } from '../../Database/object_table.ts';
import { formatLocalTimestamp } from '../../Shared/local_time.ts';
import { PERSON_ID_PREFIX, personTable } from './person_table.ts';

type PersonType = typeof personTable.$inferSelect.type;

export interface NewPerson {
  title: string;
  role?: string;
  org?: string;
  email?: string;
  phone?: string;
}

// Returns the new person's ID.
export function createPerson(db: Database, person: NewPerson): string {
  if (person.title.trim() === '') {
    throw new Error('A person needs a title.');
  }
  return insertObject(db, personTable, PERSON_ID_PREFIX, {
    ...person,
    type: 'person',
    created: formatLocalTimestamp(new Date()),
  });
}

// Deletes the `object` row; the database removes the person row with it.
export function deletePerson(db: Database, id: string): void {
  runTransaction(db, (tx) => {
    // Until a rules engine exists, "You cannot be deleted" is checked here.
    if (readPersonType(tx, id) === 'you') {
      throw new Error('You cannot be deleted. Make someone else You first.');
    }
    tx.delete(objectTable).where(eq(objectTable.id, id)).run();
  });
}

// The current You, if any, becomes a plain person again.
export function makeYou(db: Database, id: string): void {
  // References are checked at COMMIT: in between, `object` and `person` disagree on the type.
  runTransaction(db, (tx) => {
    if (readPersonType(tx, id) === 'you') {
      return;
    }
    const currentYou = findYou(tx);
    if (currentYou !== undefined) {
      setPersonType(tx, currentYou, 'person');
    }
    setPersonType(tx, id, 'you');
  }, { deferForeignKeys: true });
}

function readPersonType(tx: Transaction, id: string): PersonType {
  const row = tx.select({ type: personTable.type }).from(personTable).where(eq(personTable.id, id)).get();
  if (row === undefined) {
    throw new Error(`No person has the ID ${id}.`);
  }
  return row.type;
}

function findYou(tx: Transaction): string | undefined {
  const row = tx.select({ id: personTable.id }).from(personTable).where(eq(personTable.type, 'you')).get();
  return row?.id;
}

function setPersonType(tx: Transaction, id: string, type: PersonType): void {
  tx.update(objectTable).set({ type }).where(eq(objectTable.id, id)).run();
  tx.update(personTable).set({ type }).where(eq(personTable.id, id)).run();
}
