import { text } from 'drizzle-orm/sqlite-core';
import { randomUUIDv7 } from 'node:crypto';
import { Concept } from './Concept.ts';

export const conceptColumns = {
  uuid: text()
        .primaryKey()
        .$defaultFn(() => randomUUIDv7())
        .references(() => Concept.uuid, { onDelete: 'cascade' }),
  title: text().notNull(),
  created: text(),
};