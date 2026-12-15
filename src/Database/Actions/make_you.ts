// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { personDefinition, youDefinition } from '../../Concept/Person/person_definition.ts';
import { changeType } from '../Core/change_type.ts';
import { runTransaction, type Database } from '../Core/database.ts';
import { findCurrentYou, readObjectType } from '../Reads/lookups.ts';

// The current You, if any, becomes a plain person again.
export function makeYou(db: Database, id: string): void {
  runTransaction(db, (tx) => {
    if (readObjectType(tx, id) === youDefinition.type) {
      return;
    }
    const currentYou = findCurrentYou(tx);
    if (currentYou !== undefined) {
      changeType(tx, currentYou, personDefinition.type);
    }
    changeType(tx, id, youDefinition.type);
  }, { deferForeignKeys: true });
}
