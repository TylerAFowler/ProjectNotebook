// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { SQLiteColumn } from 'drizzle-orm/sqlite-core';
import type { z } from 'zod';
import { formatLocalTimestamp } from '../Utils/utils.ts';
import type { Change, DataTable, IDefinition, Part, Row } from './definition.ts';
import { objectTable } from './Object/object_table.ts';

// A table whose rows are objects: its `uuid` and `type` point at the row in `object`.
export type ConceptTable = DataTable & {
  type: SQLiteColumn;
  created: SQLiteColumn;
};

// Returns why the change is refused, or nothing to allow it. Rules judge only the change: they never read the
// database.
export type ConceptRule = (change: Change) => string | undefined;

interface ConceptSettings<Schema extends z.ZodObject> {
  readonly type: string;
  readonly table: ConceptTable;
  readonly schema: Schema;
  readonly label: string;
  readonly deletable: boolean;
  readonly rules: readonly ConceptRule[];
}

// One type of object.
export class ConceptDefinition<Schema extends z.ZodObject = z.ZodObject> implements IDefinition<Schema> {
  readonly type: string;
  readonly table: ConceptTable;
  readonly baseTable = objectTable;
  readonly schema: Schema;
  readonly label: string;
  readonly deletable: boolean;
  readonly rules: readonly ConceptRule[];

  constructor(settings: ConceptSettings<Schema>) {
    this.type = settings.type;
    this.table = settings.table;
    this.schema = settings.schema;
    this.label = settings.label;
    this.deletable = settings.deletable;
    this.rules = settings.rules;
  }

  getOwnFields(): Row {
    return { type: this.type, created: formatLocalTimestamp(new Date()) };
  }

  isFor(row: Row): boolean {
    return row.type === this.type;
  }

  findRefusal(change: Change): string | undefined {
    if (change.kind === 'delete' && !this.deletable) {
      return `${this.label} cannot be deleted.`;
    }
    return this.rules.map((rule) => rule(change)).find((refusal) => refusal !== undefined);
  }

  // What is a part of what is up to the relationships.
  findPartsOf(): Part[] {
    return [];
  }

  isPart(): boolean {
    return false;
  }
}
