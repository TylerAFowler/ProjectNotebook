// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { z } from 'zod';
import { Refusal } from '../Refusal.ts'

export const CONTRACT_VERSIONS = { oldest: 1, newest: 1 };

export const ConnectionRequest = z.object({
  oldest: z.int(),
  newest: z.int(),
});
export type ConnectionRequest = z.infer<typeof ConnectionRequest>;

export const ConnectionAnswer = z.discriminatedUnion('ok', [
  z.object({
    ok: z.literal(true),
    contractVersion: z.int(),    // the version both sides use until the connection closes
  }),
  Refusal,
]);
export type ConnectionAnswer = z.infer<typeof ConnectionAnswer>;