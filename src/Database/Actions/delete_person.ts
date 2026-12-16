// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { deleteObject, runTransaction, type Database } from '../Core/index.ts';

// You is refused: its definition is not deletable.
export function deletePerson(db: Database, id: string): void {
  runTransaction(db, (tx) => {
    deleteObject(tx, id);
  });
}
