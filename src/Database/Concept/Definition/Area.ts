
import { createInsertSchema } from 'drizzle-orm/zod';
import { ConceptDefinition } from '../ConceptDefinition.ts';
import * as Schema from '../../Schema/index.ts';


export const areaInsertSchema = createInsertSchema(Schema.Area);

export const areaDefinition = new ConceptDefinition({
  table: Schema.Area,
  schema: areaInsertSchema,
  label: 'Area',
  deletable: true,
  rules: []
});
