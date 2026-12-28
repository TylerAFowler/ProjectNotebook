import type { z } from 'zod';
import type { IConceptTable } from '#Schema';


interface ConceptSettings<Schema extends z.ZodObject> {
  readonly table: IConceptTable;
  readonly schema: Schema;
}

export class ConceptDefinition<Schema extends z.ZodObject = z.ZodObject> {
  readonly table: IConceptTable;
  readonly schema: Schema;

  constructor(settings: ConceptSettings<Schema>) {
    this.table = settings.table;
    this.schema = settings.schema;
  }
}