// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { z } from 'zod';

export const RefusalReason = z.enum(['duplicate_uuid', 'other']);
export type RefusalReason = z.infer<typeof RefusalReason>;

export const Refusal = z.object({
  ok: z.literal(false),
  reason: RefusalReason.catch('other'),  // a newer server may send a reason this side doesn't know
  message: z.string(),
});
export type Refusal = z.infer<typeof Refusal>;
