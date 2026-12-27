// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { getColumns, getTableName } from 'drizzle-orm';
import { getTableConfig, type SQLiteColumn, type SQLiteTable } from 'drizzle-orm/sqlite-core';
import { CONCEPT_DEFINITIONS, objectTable } from '../../Concept/index.ts';
import { RELATIONSHIPS } from '../../Relationship/index.ts';

export type DataTable = SQLiteTable & { uuid: SQLiteColumn };

// A column of one table that holds the ID of a row in another.
export interface Reference {
    table: DataTable;
    column: SQLiteColumn;
}

// Every table that holds the user's data. The history tables are not among them: writing those is never undone.
const DATA_TABLES: ReadonlySet<DataTable> = new Set([
    objectTable,
    ...CONCEPT_DEFINITIONS.map((definition) => definition.table),
    ...RELATIONSHIPS.map((relationship) => relationship.table),
]);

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
