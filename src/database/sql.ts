// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler

// ==== GROUP: SQL quoting ====
// What: a quoted name and a quoted text value
// Kind: Helpers (SQL)
// Why grouped: two quoting helpers
// SQL text: a quoted name (table, column, trigger) and a quoted text value
export const q = (name: string) => `"${name.replace(/"/g, '""')}"`;
export const lit = (text: string) => `'${text.replace(/'/g, "''")}'`;
// ==== END GROUP: SQL quoting ====
