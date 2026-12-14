// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Section: its definition. No schema.json entry: sections are stored in the database's own `sections` table (database/Layout.ts).
// ==== GROUP: Text model ====
// What: the marker characters and the shapes a section has in text, in the sections table and as a mark in a file
// Kind: Definition (types, constants)
// Why grouped: what a section is; everything in Concept/Section/ builds on it
// A note's text is its own text, then its sections (rows of `sections`: name, level, order, text; parent = the note
// or a section). The file holds only text: the plugin draws a read-only marker where each section starts, at
// positions it keeps for that text (WorkingCopies). Inside the plugin the whole text is one string with a marker line
// in front of each section's text, `MARK id SEP level SEP name \n`; MARK and SEP are Unicode noncharacters the editor
// refuses, so a marker line can never be typed. An empty ID is a section with no row yet. ENTRY marks a log entry's
// text in its task's working copy (Concept/LogEntry/).

export const MARK = '\uFDD0', SEP = '\uFDD1', ENTRY = '\uFDD2';
// a section as a note's text holds it (id null: new, no row yet)
export interface Section { id: string | null; level: number; name: string; text: string }
// a note's text below its properties: its own text and its sections, in order
export interface NoteBody { text: string; sections: Section[] }
// a section as the `sections` table holds it (parent null: the note itself)
export interface SectionRow { id: string; note: string; parent: string | null; ord: number; level: number; name: string; text: string }
// where a section starts in a file's text (the plain text, no marker lines): its marker's position. For a
// log entry's text in its task's working copy (`entry`: level 0, no name; `pos` right after its separator line break)
export interface Mark { id: string; level: number; name: string; pos: number; entry?: true }
// ==== END GROUP: Text model ====
