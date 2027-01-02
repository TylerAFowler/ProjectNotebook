// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { z } from 'zod';
import { Refusal } from '../Refusal.ts'

const CreateAction = z.object({
  action: z.literal('create'),
  concept: z.string(),
  uuid: z.uuidv7(),
  input: z.record(z.string(), z.unknown()),
});

const UpdateAction = z.object({
  action: z.literal('update'),
  concept: z.string(),
  uuid: z.uuidv7(),
  input: z.record(z.string(), z.unknown()),
});

const DeleteAction = z.object({
  action: z.literal('delete'),
  concept: z.string(),
  uuid: z.uuidv7(),
});

export const Action = z.discriminatedUnion('action', [CreateAction, UpdateAction, DeleteAction]);
export type Action = z.infer<typeof Action>;

export const WriteRequest = z.object({
  actions: z.array(Action).min(1),
});
export type WriteRequest = z.infer<typeof WriteRequest>;

export const WriteAnswer = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true) }),
  Refusal,
]);
export type WriteAnswer = z.infer<typeof WriteAnswer>;