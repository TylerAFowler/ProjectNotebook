// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { eq } from 'drizzle-orm';
import { objectTable, Person } from '../../Concept/index.ts';
import { findObjectDefinition, type Transaction } from '../Core/index.ts';

// The ID of the current You, or nothing when no one is You yet.
export function findCurrentYou(tx: Transaction): string | undefined {
  const row = tx
    .select({ id: objectTable.id })
    .from(objectTable)
    .where(eq(objectTable.type, Person.youDefinition.type))
    .get();
  return row?.id;
}

// The type the object has now. An unknown ID is a fault.
export function readObjectType(tx: Transaction, id: string): string {
  return findObjectDefinition(tx, id).type;
}
