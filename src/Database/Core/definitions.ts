// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { getColumns, getTableName } from 'drizzle-orm';
import { getTableConfig, type SQLiteColumn } from 'drizzle-orm/sqlite-core';
import { CONCEPT_DEFINITIONS, type DataTable, type IDefinition, type Part, type Reader, type Row } from '../../Concept/index.ts';
import { RELATIONSHIP_DEFINITIONS } from '../../Relationship/index.ts';

// A column of one table that holds the ID of a row in another.
export interface Reference {
    table: DataTable;
    column: SQLiteColumn;
}

const DEFINITIONS: readonly IDefinition[] = [...CONCEPT_DEFINITIONS, ...RELATIONSHIP_DEFINITIONS];

// Every table that holds the user's data. The history tables are not among them: writing those is never undone.
export const DATA_TABLES: ReadonlySet<DataTable> = new Set(
    DEFINITIONS.flatMap(({ baseTable, table }) => baseTable === undefined ? [table] : [baseTable, table]));

// The definition that `row` belongs to now. It can be another one than the caller has: a person can be You.
export function findDefinitionOf(row: Row, table: DataTable): IDefinition {
    const definition = DEFINITIONS.find((candidate) => candidate.table === table && candidate.isFor(row));
    if (definition === undefined) {
        throw new Error(`No definition fits the row ${String(row.uuid)} in ${getTableName(table)}.`);
    }
    return definition;
}

// Every part of the object `whole`, once each: two relationships can make the same object a part of it.
export function findPartsOf(whole: string, reader: Reader): Part[] {
    const parts = DEFINITIONS.flatMap((definition) => definition.findPartsOf(whole, reader));
    return [...new Map(parts.map((part) => [part.uuid, part])).values()];
}

export function isPartOfAnything(uuid: string, reader: Reader): boolean {
    return DEFINITIONS.some((definition) => definition.isPart(uuid, reader));
}

export function getDataTable(name: string): DataTable {
    const table = [...DATA_TABLES].find((candidate) => getTableName(candidate) === name);
    if (table === undefined) {
        throw new Error(`No data table has the name ${name}.`);
    }
    return table;
}

// Every column with the key its value has in a row.
export function listColumns(table: DataTable): [string, SQLiteColumn][] {
    return Object.entries<SQLiteColumn>(getColumns(table));
}

// The columns that point at the `uuid` of `target`, read from the foreign keys of every data table.
export function findReferencesTo(target: DataTable): Reference[] {
    const references: Reference[] = [];
    for (const table of DATA_TABLES) {
        for (const foreignKey of getTableConfig(table).foreignKeys) {
            const { columns, foreignColumns } = foreignKey.reference();
            const column = columns[foreignColumns.indexOf(target.uuid)];
            if (column !== undefined) {
                references.push({ table, column });
            }
        }
    }
    return references;
}
