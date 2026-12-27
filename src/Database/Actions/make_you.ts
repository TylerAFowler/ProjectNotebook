// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Person } from '../../Concept/index.ts';
import type { NotebookDatabase } from '../Core/index.ts';
import { findCurrentYou } from '../Reads/index.ts';

// The current You, if any, becomes a plain person again.
export function makeYou(db: NotebookDatabase, person: string): void {
    db.write('make_you', (tx) => {
        const currentYou = findCurrentYou(tx);
        if (currentYou === person) {
            return;
        }
        if (currentYou !== undefined) {
            tx.changeType(Person.definition, currentYou);
        }
        tx.changeType(Person.youDefinition, person);
    }, { deferForeignKeys: true });
}
