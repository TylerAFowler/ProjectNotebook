// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Person } from '../../Concept/index.ts';
import { changeType, runTransaction, type Database } from '../Core/index.ts';
import { findCurrentYou, readObjectType } from '../Reads/index.ts';

// The current You, if any, becomes a plain person again.
export function makeYou(db: Database, id: string): void {
  runTransaction(db, (tx) => {
    if (readObjectType(tx, id) === Person.youDefinition.type) {
      return;
    }
    const currentYou = findCurrentYou(tx);
    if (currentYou !== undefined) {
      changeType(tx, currentYou, Person.definition.type);
    }
    changeType(tx, id, Person.youDefinition.type);
  }, { deferForeignKeys: true });
}
