// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { createInsertSchema } from 'drizzle-orm/zod';
import type { z } from 'zod';
import { personTable } from './person_table.ts';

// What a caller supplies to create a person. `id`, `type` and `created` are written by the steps and the action.
// Unknown fields are refused rather than dropped. Table CHECKs are not carried over by Drizzle, so the title check
// is repeated here to give a readable message before the database refuses the row.
export const newPersonSchema = createInsertSchema(personTable, {
  // `refine`, not `trim()`: `trim()` would also change the title that is written.
  title: (title) => title.refine((value) => value.trim() !== '', 'A person needs a title.'),
}).omit({ id: true, type: true, created: true }).strict();

export type NewPerson = z.infer<typeof newPersonSchema>;
