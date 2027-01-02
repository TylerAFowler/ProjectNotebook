// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { z } from 'zod';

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

export const DefintiionsAnswer = z.object({
  contractVersions: z.object({ oldest: z.int(), newest: z.int() }),
  definitionsVersion: z.string(),    // of the definitions; only the server knows how it is made
  concepts: z.array(ConceptDescription).optional(),    // left out when the client already has this version
});
export type DefintiionsAnswer = z.infer<typeof DefintiionsAnswer>;