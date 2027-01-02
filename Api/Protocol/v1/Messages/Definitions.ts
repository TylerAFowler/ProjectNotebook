// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { z } from 'zod';
import { Refusal } from '../Refusal.ts'

export const DefinitionsRequest = z.object({
  cachedDefinitionsVersion: z.string().optional(),    // the version of the definitions the client still has
});
export type DefinitionsRequest = z.infer<typeof DefinitionsRequest>;

export const FieldDescription = z.object({
  name: z.string(),
  label: z.string(),
  type: z.string(),
  required: z.boolean(),
});
export type FieldDescription = z.infer<typeof FieldDescription>;

export const ConceptDescription = z.object({
  name: z.string(),
  label: z.string(),
  fields: z.array(FieldDescription),
});
export type ConceptDescription = z.infer<typeof ConceptDescription>;

export const DefinitionsAnswer = z.discriminatedUnion('ok', [
  z.object({
    ok: z.literal(true),
    definitionsVersion: z.string(),    // only the server knows how it is made
    concepts: z.array(ConceptDescription).optional(),    // left out when the client already has this version
  }),
  Refusal,
]);
export type DefinitionsAnswer = z.infer<typeof DefinitionsAnswer>;