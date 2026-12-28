import { createInsertSchema } from 'drizzle-orm/zod';
import { ConceptDefinition } from '../ConceptDefinition.ts';
import * as Schema from '#Schema';

export const projectInsertSchema = createInsertSchema(Schema.Project);

export const Project = new ConceptDefinition({
  table: Schema.Project,
  schema: projectInsertSchema,
  label: 'Project'
});
