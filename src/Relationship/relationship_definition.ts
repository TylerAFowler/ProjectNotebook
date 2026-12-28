// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { and, eq, ne } from 'drizzle-orm';
import type { SQLiteColumn, SQLiteTable } from 'drizzle-orm/sqlite-core';
import type { z } from 'zod';
import type { Change, DataTable, IDefinition, Part, Reader, Row } from '../Database/Schema/index.ts';

// A table whose rows are links: `from` and `to` are the IDs of the two objects.
export type LinkTable = DataTable & {
  from: SQLiteColumn;
  to: SQLiteColumn;
};

// Composition: `from` is a part of `to`, and is deleted together with the last object it is a part of.
// Association: the two only know each other; deleting one leaves the other.
export type RelationshipKind = 'composition' | 'association';

interface RelationshipSettings<Schema extends z.ZodObject> {
  readonly table: LinkTable;
  readonly schema: Schema;
  readonly label: string;
  readonly kind: RelationshipKind;
  readonly from: IDefinition;
  // Two objects already linked by one of these cannot be linked by this relationship too.
  readonly excludedBy: readonly RelationshipDefinition[];
}

// One way in which two objects can be linked.
export class RelationshipDefinition<Schema extends z.ZodObject = z.ZodObject> implements IDefinition<Schema> {
  readonly table: LinkTable;
  readonly schema: Schema;
  readonly label: string;
  readonly kind: RelationshipKind;
  readonly from: IDefinition;
  readonly excludedBy: readonly RelationshipDefinition[];

  constructor(settings: RelationshipSettings<Schema>) {
    this.table = settings.table;
    this.schema = settings.schema;
    this.label = settings.label;
    this.kind = settings.kind;
    this.from = settings.from;
    this.excludedBy = settings.excludedBy;
  }

  getOwnFields(): Row {
    return {};
  }

  isFor(): boolean {
    return true;
  }

  findRefusal(change: Change, reader: Reader): string | undefined {
    if (change.kind === 'delete') {
      return undefined;
    }
    const { uuid, from, to } = change.after;
    const linkedBy = [this, ...this.excludedBy].find(({ table }) => {
      const sameEnds = and(eq(table.from, from), eq(table.to, to), ne(table.uuid, uuid));
      return reader.select({ uuid: table.uuid }).from(untyped(table)).where(sameEnds).get() !== undefined;
    });
    return linkedBy === undefined ? undefined : `${linkedBy.label}: these two are already linked.`;
  }

  findPartsOf(whole: string, reader: Reader): Part[] {
    if (this.kind !== 'composition') {
      return [];
    }
    const links = reader.select({ from: this.table.from }).from(untyped(this.table)).where(eq(this.table.to, whole)).all();
    return links.map((link) => ({ definition: this.from, uuid: String(link.from) }));
  }

  isPart(uuid: string, reader: Reader): boolean {
    if (this.kind !== 'composition') {
      return false;
    }
    const isFrom = eq(this.table.from, uuid);
    return reader.select({ uuid: this.table.uuid }).from(untyped(this.table)).where(isFrom).get() !== undefined;
  }
}

// Drizzle cannot type a query on a table it only knows as `LinkTable`, so it gets the plain table type.
function untyped(table: LinkTable): SQLiteTable {
  return table;
}
