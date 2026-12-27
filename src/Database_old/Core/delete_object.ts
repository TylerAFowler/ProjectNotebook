// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { eq } from 'drizzle-orm';
import { objectTable } from '../../Concept/index.ts';
import type { Transaction } from './database.ts';
import { findObjectDefinition, readConceptRow } from './read_object.ts';
import { checkRules, RefusedError } from '../../Database/Core/refusals.ts';

// Deletes the `object` row; the database removes the concept row with it (`ON DELETE CASCADE`).
export function deleteObject(tx: Transaction, id: string): void {
  const definition = findObjectDefinition(tx, id);
  if (!definition.deletable) {
    throw new RefusedError(`${definition.label} cannot be deleted.`);
  }
  const before = readConceptRow(tx, definition, id);
  checkRules(definition.rules, { kind: 'delete', before });
  tx.delete(objectTable).where(eq(objectTable.id, id)).run();
}
