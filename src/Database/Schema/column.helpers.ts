import { text } from 'drizzle-orm/sqlite-core';
import { randomUUIDv7 } from 'node:crypto';
import { concept } from './concept.ts';

export const conceptColumns = {
  uuid: text()
        .primaryKey()
        .$defaultFn(() => randomUUIDv7())
        .references(() => concept.uuid, { onDelete: 'cascade' }),
  title: text().notNull(),
  created: text(),
};