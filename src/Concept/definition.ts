// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { EmptyRelations } from 'drizzle-orm';
import type { NodeSQLiteRunResult } from 'drizzle-orm/node-sqlite';
import type { SQLiteAsyncTransaction, SQLiteColumn, SQLiteTable } from 'drizzle-orm/sqlite-core';
import type { z } from 'zod';

export type DataTable = SQLiteTable & { uuid: SQLiteColumn };

// A row by column key.
export type Row = Readonly<Record<string, unknown>>;

// What a definition is asked to judge. `before` is the row as stored; `after` the row as it would be once written.
export type Change =
  | { readonly kind: 'create'; readonly after: Row }
  | { readonly kind: 'update' | 'change_type'; readonly before: Row; readonly after: Row }
  | { readonly kind: 'delete'; readonly before: Row };

// The transaction, as far as a definition may use it: reading only.
export type Reader = Pick<SQLiteAsyncTransaction<'sync', NodeSQLiteRunResult, EmptyRelations>, 'select'>;

export interface Part {
  readonly definition: IDefinition;
  readonly uuid: string;
}

// Who `create`, `update` and `delete` ask what to do. They work the same for everything that has a definition.
export interface IDefinition<Schema extends z.ZodObject = z.ZodObject> {
  readonly label: string;
  readonly table: DataTable;
  // Where the shared part of the row is, for a definition that has one (`object`).
  readonly baseTable?: DataTable;
  // What a caller may supply.
  readonly schema: Schema;

  // The fields a new row gets that no caller supplies.
  getOwnFields(): Row;
  // Two definitions can share a table (Person and You): whose row is this?
  isFor(row: Row): boolean;
  // Why the change is refused, or nothing to allow it.
  findRefusal(change: Change, reader: Reader): string | undefined;
  // The objects this definition makes a part of the object `whole`.
  findPartsOf(whole: string, reader: Reader): Part[];
  // Whether this definition makes the object a part of any other.
  isPart(uuid: string, reader: Reader): boolean;
}
