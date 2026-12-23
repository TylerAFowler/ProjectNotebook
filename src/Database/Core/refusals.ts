// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { getColumns } from 'drizzle-orm';
import type { z } from 'zod';
import type { ConceptChange, ConceptRow, ConceptRule, IConceptDefinition } from '../../Concept/index.ts';

// A write refused on purpose (the input, a rule, or what the definition allows), as opposed to a fault. The input is
// checked before the action's transaction; the steps throw inside it, so the whole action rolls back.
export class RefusedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RefusedError';
  }
}

// Returns the input as the schema reads it; refused input names each field that failed ("title: A person needs a
// title.").
export function checkInput<Schema extends z.ZodType>(schema: Schema, input: unknown): z.output<Schema> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new RefusedError(result.error.issues.map(describeIssue).join('; '));
  }
  return result.data;
}

export function checkRules(rules: readonly ConceptRule[], change: ConceptChange): void {
  for (const rule of rules) {
    const refusal = rule(change);
    if (refusal !== undefined) {
      throw new RefusedError(refusal);
    }
  }
}

// `id` and `type` are written only by the steps that own them: Create and change_type.
export function checkWritableFields(definition: IConceptDefinition, fields: ConceptRow): void {
  if ('id' in fields || 'type' in fields) {
    throw new RefusedError(`${definition.label}: the ID and type cannot be written as fields.`);
  }
  const columns = getColumns(definition.table);
  const unknown = Object.keys(fields).filter((key) => !(key in columns));
  if (unknown.length > 0) {
    throw new Error(`${definition.label} has no field named ${unknown.join(', ')}.`);
  }
}

function describeIssue(issue: z.core.$ZodIssue): string {
  return issue.path.length === 0 ? issue.message : `${issue.path.map(String).join('.')}: ${issue.message}`;
}
