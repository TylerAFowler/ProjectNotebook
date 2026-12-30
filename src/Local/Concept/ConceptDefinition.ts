// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { z } from 'zod';
import type { IConceptTable } from '../Schema';


interface ConceptSettings<Schema extends z.ZodObject> {
  readonly table: IConceptTable;
  readonly schema: Schema;
  readonly label: string;
}

export class ConceptDefinition<Schema extends z.ZodObject = z.ZodObject> {
  readonly table: IConceptTable;
  readonly schema: Schema;
  readonly label: string;

  constructor(settings: ConceptSettings<Schema>) {
    this.table = settings.table;
    this.schema = settings.schema;
    this.label = settings.label;
  }
}