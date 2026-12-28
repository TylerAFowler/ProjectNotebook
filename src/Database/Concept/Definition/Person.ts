import { createInsertSchema } from 'drizzle-orm/zod';
import { ConceptDefinition } from '../ConceptDefinition.ts';
import * as Schema from '#Schema';

export const personInsertSchema = createInsertSchema(Schema.Person);

export const Person = new ConceptDefinition({
  table: Schema.Person,
  schema: personInsertSchema,
  label: 'Person'
});
