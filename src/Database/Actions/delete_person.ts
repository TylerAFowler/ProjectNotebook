// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { runTransaction, type Database } from '../Core/database.ts';
import { deleteObject } from '../Core/delete_object.ts';

// You is refused: its definition is not deletable.
export function deletePerson(db: Database, id: string): void {
  runTransaction(db, (tx) => {
    deleteObject(tx, id);
  });
}
