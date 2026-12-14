// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { LAST } from '../shared/constants';

// A note's properties as read from Obsidian: anything a person may have typed, so every value is checked before use
export type FrontMatter = Record<string, unknown>;
export const textKey = (v: unknown) => typeof v === 'string' ? v : isBlank(v) ? '' : LAST;
export const frontMatterText = (s: string) => s.match(/^---\n[\s\S]*?\n---\n?/)?.[0] || '';

// =====================================================================================================
// Property errors (step 4c, C-property-type). YAML's rules apply: a value is whatever YAML read, and a value of the
// wrong type for the schema cannot be read: it counts as null (filters leave it out, sorted lists show it last), the
// plugin never acts on it and never writes over it, and it is shown as typed with its error. An empty value is "not
// set", never an error.
// =====================================================================================================
export type PropertyType = 'text' | 'checkbox' | 'number' | 'date' | 'datetime' | 'list' | 'link' | 'aliases';
export const isBlank = (v: unknown) => v === undefined || v === null || v === '';
const isUnquotedLink = (v: unknown): v is [[string]] => Array.isArray(v) && v.length === 1 && Array.isArray(v[0]) && v[0].length === 1 && typeof v[0][0] === 'string';
// a value as YAML would show it in flow style: `[a, b]`, `{a: 1}`, `2024`, `true`, an unquoted link `[[X]]`
export function shownValue(v: unknown): string {
  if (v === undefined || v === null) return '';
  if (Array.isArray(v)) return `[${v.map(shownValue).join(', ')}]`;
  if (typeof v === 'object') return `{${Object.entries(v).map(([k, x]) => `${k}: ${shownValue(x)}`).join(', ')}}`;
  if (typeof v === 'string') return v;
  return typeof v === 'number' || typeof v === 'boolean' ? String(v) : '';
}
// what YAML read a value as, in words
export function readAs(v: unknown): string {
  if (typeof v === 'string') return 'text';
  if (typeof v === 'number') return 'a number';
  if (typeof v === 'boolean') return 'true or false';
  if (isUnquotedLink(v)) return 'a list (a link written without quotes)';
  if (Array.isArray(v)) return 'a list';
  return 'a group of names and values';
}
export const EXPECTED: Record<PropertyType, string> = { text: 'text', checkbox: 'true or false', number: 'a number', date: 'a date written as text', datetime: 'a date and time written as text', list: 'a list of text', link: 'a link written as text', aliases: 'a list of text' };
// true: the value fits (or is not set); false: it cannot be read
export function typeFits(t: string, v: unknown): boolean {
  if (isBlank(v)) return true;
  switch (t as PropertyType) {
    case 'text': case 'date': case 'datetime': case 'link': return typeof v === 'string';
    case 'checkbox': return typeof v === 'boolean';
    case 'number': return typeof v === 'number' && Number.isFinite(v);
    case 'list': case 'aliases': return Array.isArray(v) && v.every(x => typeof x === 'string');
    default: return true;
  }
}
// the obvious conversion for a value that does not fit, or null when it is not obvious (a date typed 01012026)
export function conversionFor(t: string, v: unknown): { label: string; value: unknown } | null {
  if (typeFits(t, v)) return null;
  switch (t as PropertyType) {
    case 'link': return isUnquotedLink(v) ? { label: 'Convert to link', value: `[[${v[0][0]}]]` } : null;
    case 'text': return { label: 'Convert to text', value: shownValue(v) };
    case 'number': return typeof v === 'string' && /^\s*-?\d+(\.\d+)?\s*$/.test(v) ? { label: 'Convert to a number', value: Number(v) } : null;
    case 'checkbox': return typeof v === 'string' && /^(true|false)$/i.test(v.trim()) ? { label: 'Convert to true or false', value: v.trim().toLowerCase() === 'true' } : null;
    case 'list': case 'aliases': return typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' ? { label: 'Convert to a list', value: [String(v)] } : null;
    default: return null;
  }
}
// a title as shown: text as is; a value of another type as typed (`[a, b]`, shown with its error); none: the ID
export const titleText = (v: unknown, id: string) => typeof v === 'string' ? (v.trim() ? v : id) : isBlank(v) ? id : shownValue(v) || id;
// the error text, pointing at the YAML (the user's wording, 5 Dec 2026)
export function propErrorText(prop: string, t: string, v: unknown): string {
  const textLike = ['text', 'date', 'datetime', 'link'].includes(t);
  return `\`${prop}\` was read as ${readAs(v)}, but it must be ${EXPECTED[t as PropertyType] || t}. ${textLike ? `In the YAML, put it in quotes (\`${prop}: "${shownValue(v)}"\`), or edit it in the Properties box, which saves it correctly.` : 'Edit it in the Properties box, which saves it correctly, or correct it in the YAML.'}`;
}

// =====================================================================================================
// Links. Plugin-written links are a bare [[ID]]: titles are drawn from the ID, so a rename writes only the renamed note.
// =====================================================================================================
const LINK_PATTERN = /^\s*\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]*))?\]\]\s*$/;
export type LinkParts = { bad: true; text: string } | { bad?: undefined; target: string; text: string; raw: string; isLink: boolean };
export function linkParts(value: unknown): LinkParts | null {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') return { bad: true, text: JSON.stringify(value) };
  const m = value.match(LINK_PATTERN);
  const target = (m ? m[1]! : value).trim();
  return { target, text: m && m[2] ? m[2] : target, raw: value, isLink: !!m };
}
