// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { eq } from 'drizzle-orm';
import { objectTable, Person } from '../../Concept/index.ts';
import type { NotebookTransaction } from '../Core/index.ts';

// The ID of the current You, or nothing when no one is You yet.
export function findCurrentYou(tx: NotebookTransaction): string | undefined {
    const row = tx
        .select({ uuid: objectTable.uuid })
        .from(objectTable)
        .where(eq(objectTable.type, Person.youDefinition.type))
        .get();
    return row?.uuid;
}
