// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { getColumns } from 'drizzle-orm';
import type { ConceptChange, ConceptRow, ConceptRule, IConceptDefinition } from '../../Concept/concept_definition.ts';

// A write the steps refused on purpose (a rule, or what the definition allows), as opposed to a fault. Thrown inside
// the action's transaction, so the whole action rolls back.
export class RefusedError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'RefusedError';
  }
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
