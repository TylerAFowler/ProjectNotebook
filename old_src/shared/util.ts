// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { getIconIds } from 'obsidian';

// ==== GROUP: Small helpers ====
// What: sleep, escaping, lists, IDs from paths, plurals, text, typed keys, icons
// Kind: Helpers
// Why grouped: small things used everywhere
export const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
export const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const toArray = (v: unknown): unknown[] => Array.isArray(v) ? v : v === undefined || v === null || v === '' ? [] : [v];
// a note's ID from its path: the file's name without `.md`, `.pnote` or `.pnview` (a view's file: its name)
export const idOfPath = (path: string) => path.split('/').pop()!.replace(/\.(md|pnote|pnview)$/, '');
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export const capitalize = (s: string) => s ? s[0]!.toUpperCase() + s.slice(1) : s;
export const normalizeText = (s: string | null | undefined) => (s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
// Object.keys / Object.entries keeping the key type of a record whose keys are a fixed list
export const keysOf = <K extends string>(o: Partial<Record<K, unknown>>) => Object.keys(o) as K[];
export const entriesOf = <K extends string, V>(o: Partial<Record<K, V>>) => Object.entries(o) as [K, V][];
export function iconOr(...names: [string, ...string[]]): string { try { const ids = new Set(getIconIds()); return names.find(n => ids.has(n) || ids.has('lucide-' + n)) || names[names.length - 1]!; } catch { return names[0]; } }
// ==== END GROUP: Small helpers ====
