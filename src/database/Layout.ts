// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { ObjectName, RelName } from '../schema/schema-types';
import type { Schema } from '../schema/Schema';
import type { RelationshipDefinition } from '../schema/SchemaJson';
import { ruleTriggers } from './ruleTriggers';
import { q, lit } from './sql';

// =====================================================================================================
// The database's tables, generated from the schema at start-up (SQLite prototype, PLAN decision 9): one table per
// object type in the database, one per relationship among them, `object` (every ID with its type, so a link can point
// at "an area or a project"), `search` (FTS5, `searchSql`), `history` (Undo) and `meta`. The design's constraints are written as
// SQLite constraints and triggers, so invalid data never enters the database.
// Round 3, phase 2 (decision 3): `sections` (each object's body as its sections, objects/Section.ts) and `section_objects`
// (which IDs each section's text links to). Layout version 2: a version-1 database is refused at open (prepareLayout).
// Round 3, phase 3 (decisions 5, 6): an object row's `body` (the search cache) is kept by SQLite from the note's sections
// and title (triggers, `bodySql`); the plugin never writes it and it is in no history step, so a commit, an action or an
// Undo that changes one section writes that section's row only. Layout version 3.
// Round 4, phase 2 (decisions 5, 6): a section is an object (`sections`: id, note, parent, level, ord, name, text; its
// name is not in the note's text), and the note's own text (above its first section) is the object row's `text`
// column. Layout version 5.
// Round 4, phase 3 (decisions 11, 12): `section_objects` replaced by the link index `mentions` (the design's Mentions
// relationship: a note's text mentioning another note, read-only): every link in a notebook note's text (its own text
// and each section's), rebuilt from that text whenever a write changes it (database/LinkIndex.ts), never part of a history
// step: it is read from the text, not stored as the truth. Layout version 6.
// Round 4, phase 4 (decision 13): log entries are objects (the schema's LogEntry, its table and LogEntryOf's, made from the
// schema like every other type's). Layout version 7: a layout-6 database (no LogEntry table) is refused; vaults are rebuilt.
// =====================================================================================================
export const LAYOUT_VERSION = 7;
export const SECTIONS = 'sections';
export const MENTIONS = 'mentions';
// the search table's layout (phase 6): a database with another one gets its search table made again (Database.prepareSearch)
export const SEARCH_LAYOUT = 'fts5(title, aliases, type, body) contentless detail=full';

// a column of an object or relationship table: its name and its schema property type
export interface Column { name: string; type: string }
export interface ObjectTable {
  name: string;          // the object or singleton name (Task, Archive): also the table's name
  type: string;          // its `type:` value
  idCheck: string;       // SQL that holds for a valid ID
  singleton: boolean;
  columns: Column[];     // title, aliases, created and the attributes (not id, type, body, extra)
}
export interface LinkTable {
  name: RelName;         // the relationship name: also the table's name
  relationship: RelationshipDefinition;
  fromTypes: string[];   // `type:` values allowed at each end (only those in the database)
  toTypes: string[];
  linkNote: boolean;     // stored as link notes (keeps the link note's ID and created) or as a pointer
  attributes: Column[];  // link attributes
}

const RESERVED = new Set(['id', 'type', 'body', 'text', 'extra', 'from_id', 'from_type', 'to_id', 'to_type', 'link_note', 'created']);
const globOfId = (prefix: string) => `${prefix}${'[0-9]'.repeat(8)}-${'[0-9]'.repeat(6)}-${'[a-z0-9]'.repeat(3)}`;
const jsonList = (c: string) => `${c} IS NULL OR (json_valid(${c}) AND json_type(${c}) = 'array')`;

// C-property-type as SQL: the column type and check for each schema property type (dates are text, as the rule says)
function columnSql(c: Column): string {
  const n = q(c.name);
  switch (c.type) {
    case 'text': case 'date': case 'datetime': return `${n} TEXT`;
    case 'checkbox': return `${n} INTEGER CHECK (${n} IN (0, 1))`;
    case 'number': return `${n} REAL`;
    case 'list': case 'aliases': return `${n} TEXT CHECK (${jsonList(n)})`;
    default: throw new Error(`the database has no column type for the property type "${c.type}" (${c.name})`);
  }
}

export class Layout {
  schema: Schema;
  objects: ObjectTable[] = [];
  links: LinkTable[] = [];
  outside: { objects: ObjectName[]; relationships: RelName[] } = { objects: [], relationships: [] };
  constructor(schema: Schema, inDatabase: readonly string[]) {
    this.schema = schema;
    const names = Object.keys(schema.objects) as ObjectName[];
    // (SQLite's table names ignore case; a relationship Obsidian's index keeps, as the design's Mentions, gets no table)
    const tables = [...names, ...Object.keys(schema.singletons), ...Object.entries(schema.relationships).filter(([, r]) => r.storage.form !== 'ObsidianIndex').map(([n]) => n)];
    for (const n of tables) if ([SECTIONS, MENTIONS].includes(n.toLowerCase())) throw new Error(`${n} is a table the database keeps for itself`);
    const typeOf = new Map<string, string>();
    for (const n of names) {
      if (!inDatabase.includes(n)) { this.outside.objects.push(n); continue; }
      const o = schema.objects[n];
      for (const a of o.attributes) if (RESERVED.has(a.name)) throw new Error(`attribute ${n}.${a.name} has a name the database keeps for itself`);
      typeOf.set(n, o.type);
      this.objects.push({
        name: n, type: o.type, singleton: false, idCheck: `id GLOB ${lit(globOfId(o.prefix))}`,
        columns: [{ name: 'title', type: 'text' }, { name: 'aliases', type: 'aliases' }, ...o.attributes],
      });
    }
    for (const [n, s] of Object.entries(schema.singletons)) {
      const id = s.note.replace(/\.md$/, '');
      typeOf.set(n, s.type);
      this.objects.push({ name: n, type: s.type, singleton: true, idCheck: `id = ${lit(id)}`, columns: [{ name: 'title', type: 'text' }] });
    }
    for (const rn of Object.keys(schema.relationships) as RelName[]) {
      const r = schema.relationships[rn];
      const from = r.from.types.filter(t => typeOf.has(t)), to = r.to.types.filter(t => typeOf.has(t));
      if (r.storage.form === 'ObsidianIndex' || !from.length || !to.length) { this.outside.relationships.push(rn); continue; }
      for (const a of r.link_attributes) if (RESERVED.has(a.name)) throw new Error(`link attribute ${rn}.${a.name} has a name the database keeps for itself`);
      this.links.push({
        name: rn, relationship: r, linkNote: r.storage.form === 'LinkNote', attributes: r.link_attributes,
        fromTypes: from.map(t => typeOf.get(t)!), toTypes: to.map(t => typeOf.get(t)!),
      });
    }
    // Composition first, then Aggregation, then Association: rules on a link may read the parents (C-next-action-in-project)
    const rank = { Composition: 0, Aggregation: 1, Association: 2 };
    this.links.sort((a, b) => rank[a.relationship.kind] - rank[b.relationship.kind]);
  }
  // the order rows are written in: object rows (-1), the relationship tables in the layout's order, then a note's sections
  // (written after the object they belong to, removed before it)
  rankOf(table: string) { const i = this.links.findIndex(l => l.name === table); return i >= 0 ? i : table === SECTIONS ? this.links.length : -1; }
  object(name: string) { return this.objects.find(o => o.name === name) || null; }
  link(name: string) { return this.links.find(l => l.name === name) || null; }
  objectOfType(type: string) { return this.objects.find(o => o.type === type) || null; }
  // every statement that makes an empty database, in order
  sql(): string[] {
    const out: string[] = [
      `CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT`,
      // every object's ID once (C-unique-id across types), with its type; `n` is its row in `search`
      `CREATE TABLE object (n INTEGER PRIMARY KEY, id TEXT NOT NULL UNIQUE, type TEXT NOT NULL CHECK (type IN (${this.objects.map(o => lit(o.type)).join(', ')})), UNIQUE (id, type)) STRICT`,
      // Undo (phase 3 fills it): one row per finished action
      `CREATE TABLE history (n INTEGER PRIMARY KEY, at TEXT NOT NULL, title TEXT NOT NULL, kind TEXT NOT NULL, undo_of INTEGER REFERENCES history (n), undone_by INTEGER REFERENCES history (n), changes BLOB NOT NULL) STRICT`,
    ];
    for (const o of this.objects) out.push(...this.objectSql(o));
    for (const l of this.links) out.push(...this.linkSql(l));
    out.push(...this.sectionSql(), ...this.compositionTriggers(), ...ruleTriggers(this));
    return out;
  }
  // a note's sections, in order (`ord`: the order in the note, from 0), for every object the database holds (link notes
  // have none: their text below the properties is not stored). Round 4, phase 2: a section is an object of its own:
  // its name and level are not in the text; `parent` is the section it sits under (one level up), NULL for the note
  // itself (level 1). The nesting rule (level n under a section of level n - 1) is kept by the plugin's editor and
  // forms; the reference is checked at the end of each transaction (deferred), so rows may be written in any order. No
  // UNIQUE (note, ord): sections swapping places are updated one row at a time. Round 4, phase 3: `mentions`, the link
  // index: one row per link in a note's text (`section` NULL: the note's own text) to an ID (`object`, whether or not the
  // database holds it: no reference to `object`), and to one of its sections (`object_section`, NULL: the note itself);
  // written only by LinkIndex, from the text
  sectionSql(): string[] {
    return [
      `CREATE TABLE ${SECTIONS} (\n  id TEXT PRIMARY KEY,\n  note TEXT NOT NULL REFERENCES object (id),\n  parent TEXT REFERENCES ${SECTIONS} (id),\n  ord INTEGER NOT NULL,\n  level INTEGER NOT NULL CHECK (level BETWEEN 1 AND 6),\n  name TEXT NOT NULL,\n  text TEXT NOT NULL\n) STRICT`,
      `CREATE INDEX ${q(SECTIONS + '_note')} ON ${SECTIONS} (note, ord)`,
      `CREATE TABLE ${MENTIONS} (\n  note TEXT NOT NULL REFERENCES object (id),\n  section TEXT REFERENCES ${SECTIONS} (id),\n  object TEXT NOT NULL,\n  object_section TEXT\n) STRICT`,
      `CREATE INDEX ${q(MENTIONS + '_note')} ON ${MENTIONS} (note)`,
      `CREATE INDEX ${q(MENTIONS + '_object')} ON ${MENTIONS} (object, object_section)`,
      ...this.bodySql(),
    ];
  }
  // round 3, phase 3: each object row's `body` (the search cache, never written by the plugin) kept by triggers. Round 4,
  // phase 2: the note as Markdown: its own text (`text`), then each section as a heading of its level and its text (the
  // names are found by search, as Export writes them)
  bodySql(): string[] {
    const body = (t: string) => `${t}.text || coalesce((SELECT group_concat(substr('######', 1, s.level) || ' ' || s.name || char(10) || s.text, '' ORDER BY s.ord) FROM ${SECTIONS} s WHERE s.note = ${t}.id), '')`;
    const set = (ids: string) => this.objects.map(o => `UPDATE ${q(o.name)} SET body = ${body(q(o.name))} WHERE id IN (${ids});`).join(' ');
    return [
      `CREATE TRIGGER ${q(SECTIONS + '_body_insert')} AFTER INSERT ON ${SECTIONS} BEGIN ${set('new.note')} END`,
      `CREATE TRIGGER ${q(SECTIONS + '_body_update')} AFTER UPDATE ON ${SECTIONS} BEGIN ${set('old.note, new.note')} END`,
      `CREATE TRIGGER ${q(SECTIONS + '_body_delete')} AFTER DELETE ON ${SECTIONS} BEGIN ${set('old.note')} END`,
      ...this.objects.flatMap(o => [
        `CREATE TRIGGER ${q(o.name + '_body_text_insert')} AFTER INSERT ON ${q(o.name)} BEGIN UPDATE ${q(o.name)} SET body = ${body(q(o.name))} WHERE id = new.id; END`,
        `CREATE TRIGGER ${q(o.name + '_body_text_update')} AFTER UPDATE OF text ON ${q(o.name)} BEGIN UPDATE ${q(o.name)} SET body = ${body(q(o.name))} WHERE id = new.id; END`,
      ]),
    ];
  }
  objectSql(o: ObjectTable): string[] {
    const t = q(o.name), type = lit(o.type);
    const cols = [
      `id TEXT PRIMARY KEY CHECK (${o.idCheck})`,
      `type TEXT NOT NULL DEFAULT ${type} CHECK (type = ${type})`,
      ...o.columns.map(c => c.name === 'title' && !o.singleton ? `title TEXT NOT NULL CHECK (trim(title) <> '')` : columnSql(c)), // C-has-title
      ...(o.singleton ? [] : ['created TEXT']),
      // round 4, phase 2: the note's own text (above its first section); `body` is the search cache (bodySql)
      `text TEXT NOT NULL DEFAULT ''`,
      `body TEXT NOT NULL DEFAULT ''`,
      // properties the schema does not define for this type, kept as they were (a JSON object)
      `extra TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(extra) AND json_type(extra) = 'object')`,
      `FOREIGN KEY (id, type) REFERENCES object (id, type)`,
    ];
    const out = [
      `CREATE TABLE ${t} (\n  ${cols.join(',\n  ')}\n) STRICT`,
      // the ID registry follows the table; an ID never changes (the file name is the ID)
      `CREATE TRIGGER ${q(o.name + '_insert')} BEFORE INSERT ON ${t} BEGIN INSERT INTO object (id, type) VALUES (new.id, ${type}); END`,
      `CREATE TRIGGER ${q(o.name + '_delete')} AFTER DELETE ON ${t} BEGIN DELETE FROM object WHERE id = old.id; END`,
      `CREATE TRIGGER ${q(o.name + '_id')} BEFORE UPDATE OF id ON ${t} BEGIN SELECT RAISE(ABORT, 'C-unique-id: an ID never changes'); END`,
    ];
    return out;
  }
  // the search table (FTS5) and the triggers that keep it in step with the object tables, made again from the rows when
  // the database has another search layout (it holds nothing of its own: every word in it comes from a row). Contentless
  // (the text is not stored twice: phase 1's standalone table tripled the file), detail=full (bm25 counts how often a
  // word occurs; a typed piece like "cut-over" is matched as a phrase); rowid = object.n. Columns: title, aliases, the
  // type word (task, project…: typing it finds that type, as the old palette did) and body. Singletons are not indexed
  searchSql(): string[] {
    const tables = this.objects.filter(o => !o.singleton);
    const out = [
      `DROP TRIGGER IF EXISTS object_search_delete`,
      ...tables.flatMap(o => [`DROP TRIGGER IF EXISTS ${q(o.name + '_search_insert')}`, `DROP TRIGGER IF EXISTS ${q(o.name + '_search_update')}`]),
      `DROP TABLE IF EXISTS search`,
      `CREATE VIRTUAL TABLE search USING fts5(title, aliases, type, body, content='', contentless_delete=1, detail=full)`,
      `CREATE TRIGGER object_search_delete AFTER DELETE ON object BEGIN DELETE FROM search WHERE rowid = old.n; END`,
    ];
    for (const o of tables) {
      const t = q(o.name), type = lit(o.type), row = `(SELECT n FROM object WHERE id = new.id)`;
      out.push(
        `CREATE TRIGGER ${q(o.name + '_search_insert')} AFTER INSERT ON ${t} BEGIN INSERT INTO search (rowid, title, aliases, type, body) VALUES (${row}, new.title, new.aliases, ${type}, new.body); END`,
        `CREATE TRIGGER ${q(o.name + '_search_update')} AFTER UPDATE OF title, aliases, body ON ${t} BEGIN DELETE FROM search WHERE rowid = ${row}; INSERT INTO search (rowid, title, aliases, type, body) VALUES (${row}, new.title, new.aliases, ${type}, new.body); END`,
        `INSERT INTO search (rowid, title, aliases, type, body) SELECT o.n, x.title, x.aliases, ${type}, x.body FROM ${t} x JOIN object o ON o.id = x.id`,
      );
    }
    return out;
  }
  linkSql(l: LinkTable): string[] {
    const r = l.relationship, t = q(l.name);
    const cols = [
      `from_id TEXT NOT NULL`, `from_type TEXT NOT NULL CHECK (from_type IN (${l.fromTypes.map(lit).join(', ')}))`, // C-target-type
      `to_id TEXT NOT NULL`, `to_type TEXT NOT NULL CHECK (to_type IN (${l.toTypes.map(lit).join(', ')}))`,
      ...(l.linkNote ? [`link_note TEXT NOT NULL UNIQUE CHECK (link_note GLOB ${lit(globOfId(this.schema.linkNotes.id_prefix))})`, `created TEXT`] : []),
      ...l.attributes.map(columnSql),
      ...(l.linkNote ? [`extra TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(extra) AND json_type(extra) = 'object')`] : []),
      `PRIMARY KEY (from_id, to_id)`,
      // C-how-many: at most one link on a "0..1" / "1" end
      ...(['0..1', '1'].includes(r.from.many) ? ['UNIQUE (from_id)'] : []),
      ...(['0..1', '1'].includes(r.to.many) ? ['UNIQUE (to_id)'] : []),
      // C-link-ends-exist, C-target-type: both ends are objects of an allowed type
      `FOREIGN KEY (from_id, from_type) REFERENCES object (id, type)`,
      `FOREIGN KEY (to_id, to_type) REFERENCES object (id, type)`,
    ];
    const out = [`CREATE TABLE ${t} (\n  ${cols.join(',\n  ')}\n) STRICT`, `CREATE INDEX ${q(l.name + '_to')} ON ${t} (to_id)`];
    // C-no-cycles: containment that can lead back to its own type
    if (r.kind !== 'Association' && l.fromTypes.some(x => l.toTypes.includes(x))) {
      const loop = `new.from_id = new.to_id OR EXISTS (WITH RECURSIVE up(id) AS (SELECT new.to_id UNION SELECT s.to_id FROM ${t} s JOIN up ON s.from_id = up.id) SELECT 1 FROM up WHERE id = new.from_id)`;
      const raise = `SELECT RAISE(ABORT, ${lit(`C-no-cycles: ${l.name} would make a loop`)})`;
      out.push(
        `CREATE TRIGGER ${q(l.name + '_no_cycles')} BEFORE INSERT ON ${t} WHEN ${loop} BEGIN ${raise}; END`,
        `CREATE TRIGGER ${q(l.name + '_no_cycles_update')} BEFORE UPDATE OF from_id, to_id ON ${t} WHEN ${loop} BEGIN ${raise}; END`,
      );
    }
    return out;
  }
  // C-composition-one-whole: an object is the part of at most one Composition relationship at a time (named by the rule
  // that lists the pair as exclusive, C-subtask-no-home, when there is one)
  compositionTriggers(): string[] {
    const out: string[] = [];
    const comps = this.links.filter(l => l.relationship.kind === 'Composition');
    for (const a of comps) for (const b of comps) {
      if (a === b || !a.fromTypes.some(x => b.fromTypes.includes(x))) continue;
      const rule = Object.entries(this.schema.rules).find(([, d]) => d.exclusive.includes(a.name) && d.exclusive.includes(b.name))?.[0] || 'C-composition-one-whole';
      const raise = `SELECT RAISE(ABORT, ${lit(`${rule}: already the part of ${b.name}, cannot also be in ${a.name}`)})`;
      const when = `EXISTS (SELECT 1 FROM ${q(b.name)} WHERE from_id = new.from_id)`;
      out.push(
        `CREATE TRIGGER ${q(`${a.name}_not_${b.name}`)} BEFORE INSERT ON ${q(a.name)} WHEN ${when} BEGIN ${raise}; END`,
        `CREATE TRIGGER ${q(`${a.name}_not_${b.name}_update`)} BEFORE UPDATE OF from_id ON ${q(a.name)} WHEN ${when} BEGIN ${raise}; END`,
      );
    }
    return out;
  }
}
