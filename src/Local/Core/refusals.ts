// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { z } from 'zod';
import type { Change, IDefinition, Reader } from './definition.ts';
import { RefusedError } from './RefusedError.ts';


// Returns the input as the schema reads it; refused input names each field that failed ("title: A person needs a
// title.").
export function checkInput<Schema extends z.ZodType>(schema: Schema, input: unknown): z.output<Schema> {
  const result = schema.safeParse(input);
  if (!result.success) {
    throw new RefusedError(result.error.issues.map(describeIssue).join('; '));
  }
  return result.data;
}

export function checkChange(definition: IDefinition, change: Change, reader: Reader): void {
  const refusal = definition.findRefusal(change, reader);
  if (refusal !== undefined) {
    throw new RefusedError(refusal);
  }
}

function describeIssue(issue: z.core.$ZodIssue): string {
  return issue.path.length === 0 ? issue.message : `${issue.path.map(String).join('.')}: ${issue.message}`;
}
