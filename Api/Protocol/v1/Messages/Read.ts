// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { z } from 'zod';
import { Refusal } from '../Refusal.ts'

export const ReadRequest = z.object({
  concept: z.string(),
});
export type ReadRequest = z.infer<typeof ReadRequest>;

export const ReadAnswer = z.discriminatedUnion('ok', [
  z.object({
    ok: z.literal(true),
    rows: z.array(z.record(z.string(), z.unknown())),
  }),
  Refusal,
]);
export type ReadAnswer = z.infer<typeof ReadAnswer>;