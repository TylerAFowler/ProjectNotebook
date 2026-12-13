// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler

// SQL text: a quoted name (table, column, trigger) and a quoted text value
export const q = (name: string) => `"${name.replace(/"/g, '""')}"`;
export const lit = (text: string) => `'${text.replace(/'/g, "''")}'`;
