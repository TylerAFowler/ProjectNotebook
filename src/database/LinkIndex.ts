// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// The link index: the links in a notebook note's text, read from that text, never stored as the truth.
import type { Database, Row } from './Database';
import type { Layout } from './Layout';
import { MENTIONS, SECTIONS } from './Layout';
import { linkRefsOf } from '../Concept/Section';

// ==== GROUP: Mentions from text ====
// What: a link in a note's text; the links of a note's own text and sections
// Kind: Helpers (pure)
// Why grouped: what the index stores, worked out from text
// a link in a note's text: the note and the piece it is in (section null: the note's own text), what it links to
export interface Mention { note: string; section: string | null; object: string; objectSection: string | null }

// the links in a note's text, given as its own text and its sections' texts
export function mentionsOfText(note: string, own: string, sections: readonly { id: string | null; text: string }[], isId: (s: string) => boolean): Mention[] {
  const out: Mention[] = [];
  for (const [section, text] of [[null, own] as const, ...sections.map(s => [s.id, s.text] as const)]) {
    for (const r of linkRefsOf(text, isId)) out.push({ note, section, object: r.object, objectSection: r.section });
  }
  return out;
}
// ==== END GROUP: Mentions from text ====

// ==== GROUP: Row shape ====
// What: a mentions row and its conversion
// Kind: Definition (types)
// Why grouped: the table's shape
// a row as the table holds it (STRICT TEXT columns)
interface MentionRow { note: string; section: string | null; object: string; object_section: string | null }
const ofRows = (rs: Row[]): Mention[] => (rs as unknown as MentionRow[]).map(r => ({ note: r.note, section: r.section, object: r.object, objectSection: r.object_section }));
// ==== END GROUP: Row shape ====

// ==== GROUP: Link index ====
// What: rebuild a note's rows, which notes a write touches, the committed links
// Kind: Database (link index)
// Why grouped: one class over the `mentions` table
export class LinkIndex {
  // table `mentions` (the design's Mentions relationship, which Obsidian's own index keeps for Markdown notes but not
  // for a .pnote): one row per link in a note's own text or a section's text, to an ID and, for a section link, to that
  // section. Rebuilt for a note from the database's text whenever a write changes that text, in the same SQLite
  // transaction; never a history step, so Undo restores the text and the index follows. Reads that must see typing not
  // committed yet read the note's file instead (relationships/Mentions.ts)
  database: Database; layout: Layout; isId: (s: string) => boolean;
  constructor(database: Database, layout: Layout, isId: (s: string) => boolean) { this.database = database; this.layout = layout; this.isId = isId; }
  rebuild(notes: Iterable<string>) {
    // a note's rows made again from the database's text of it (none when the database no longer holds it as an object)
    const db = this.database;
    for (const note of new Set(notes)) {
      db.run(`DELETE FROM ${MENTIONS} WHERE note = ?`, note);
      const type = db.typeOf(note), t = type ? this.layout.objectOfType(type) : null; if (!t) continue;
      const own = db.ownText(t.name, note) ?? '';
      for (const m of mentionsOfText(note, own, db.sectionsOf(note), this.isId)) db.run(`INSERT INTO ${MENTIONS} (note, section, object, object_section) VALUES (?, ?, ?, ?)`, m.note, m.section, m.object, m.objectSection);
    }
  }
  notesOf(steps: readonly { t: string; k: Row; b?: Row | null; a?: Row | null }[]): string[] {
    // the notes a set of row steps (or rows) changes the text of: object rows (their own text) and section rows
    const out = new Set<string>();
    for (const s of steps) {
      if (s.t === SECTIONS) { for (const r of [s.b, s.a]) if (typeof r?.note === 'string') out.add(r.note); continue; }
      if (this.layout.object(s.t) && typeof s.k.id === 'string') out.add(s.k.id);
    }
    return [...out];
  }
  // the committed links: from a note, or to an object (and, given, to one of its sections)
  from(note: string): Mention[] { return ofRows(this.database.select(`SELECT * FROM ${MENTIONS} WHERE note = ? ORDER BY rowid`, note)); }
  to(object: string, section?: string | null): Mention[] {
    return ofRows(section === undefined ? this.database.select(`SELECT * FROM ${MENTIONS} WHERE object = ? ORDER BY rowid`, object) : section === null ? this.database.select(`SELECT * FROM ${MENTIONS} WHERE object = ? AND object_section IS NULL ORDER BY rowid`, object) : this.database.select(`SELECT * FROM ${MENTIONS} WHERE object = ? AND object_section = ? ORDER BY rowid`, object, section));
  }
  all(): Mention[] { return ofRows(this.database.select(`SELECT * FROM ${MENTIONS} ORDER BY rowid`)); }
}
// ==== END GROUP: Link index ====
