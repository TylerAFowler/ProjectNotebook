// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { App, TFile } from 'obsidian';
import { PNOTE } from '../shared/constants';
import type { Store } from '../relationships/Store';
import { brokenReason } from '../relationships/Store';
import type { Edge } from '../relationships/types';
import { frontMatterText, isBlank, typeFits } from '../Concept/propertyValues';
import type { FrontMatter } from '../Concept/propertyValues';
import type { Database, Row } from './Database';
import type { Layout, ObjectTable, LinkTable, Column } from './Layout';
import type { NoteRows, TableRow } from './NoteRows';
import type { LinkIndex } from './LinkIndex';
import { parseBody } from '../Concept/Section';

// Building the database at a start with none: filled from the vault's `.pnote` files.
// ==== GROUP: Build report ====
// What: what the build found, made and refused
// Kind: Definition (types)
// Why grouped: the report's shape
export interface Failure { id: string; reason: string }
export interface BuildReport {
  at: string; ms: number;
  // per table: the .pnote files found for it, the rows made, the ones refused
  objects: Record<string, { notes: number; built: number; failed: Failure[] }>;
  // found = built + failed + outside (an end, or the note holding the pointer, is of a type outside the database)
  links: Record<string, { found: number; built: number; failed: Failure[]; outside: number }>;
  // .pnote files the database does not hold: notes per type (object types outside the prototype), link notes per
  // relationship, and files with no type of ours. Files that are not .pnote are not counted (never read)
  skipped: { types: Record<string, number>; linkNotes: Record<string, number>; notOurs: number };
}
// ==== END GROUP: Build report ====

// ==== GROUP: Stored values ====
// What: a property value as stored; a counter
// Kind: Helpers (database)
// Why grouped: used by the build and by NoteRows' callers
export function stored(type: string, v: unknown): Row[string] {
  // checkbox 1 / 0, list as JSON, anything not set as null (values were checked by typeFits)
  if (isBlank(v)) return null;
  if (type === 'checkbox') return v ? 1 : 0;
  if (type === 'list' || type === 'aliases') return JSON.stringify(v);
  return v as string | number;
}
const bump = (m: Record<string, number>, k: string) => { m[k] = (m[k] || 0) + 1; };
// ==== END GROUP: Stored values ====

// ==== GROUP: Database build ====
// What: reads every .pnote the way the plugin reads it and writes the rows, the links and the link index in one SQLite transaction
// Kind: Database (start-up build)
// Why grouped: one class, one run
export class DatabaseBuild {
  // Markdown files are user files and are never read here. A note the database refuses is left out and reported with
  // the reason (its file stays; the start-up shows it as a file that can't be saved). Singletons (Archive) get their
  // rows from the schema. No history rows: the build is not an action. One SQLite transaction: all of it or nothing
  // (then it runs again at the next start). Meta: `built` (when), `build_report` (this report). Each object's sections
  // go in with its row through the same NoteRows code a commit uses, so a built note and a committed one give the same
  // rows
  app: App; store: Store; layout: Layout; database: Database; rows: NoteRows; links: LinkIndex;
  constructor(app: App, store: Store, layout: Layout, database: Database, rows: NoteRows, links: LinkIndex) { this.app = app; this.store = store; this.layout = layout; this.database = database; this.rows = rows; this.links = links; }
  async run(): Promise<BuildReport> {
    const t0 = performance.now(), store = this.store;
    const report: BuildReport = { at: new Date().toISOString(), ms: 0, objects: {}, links: {}, skipped: { types: {}, linkNotes: {}, notOurs: 0 } };
    for (const o of this.layout.objects) report.objects[o.name] = { notes: 0, built: 0, failed: [] };
    for (const l of this.layout.links) report.links[l.name] = { found: 0, built: 0, failed: [], outside: 0 };
    // sort the vault's .pnote files: ours in the database, link notes, and what is skipped
    const objects: { table: ObjectTable; id: string; file: TFile | null }[] = [], linkNotes = new Map<string, LinkTable>();
    for (const t of this.layout.objects) if (t.singleton) objects.push({ table: t, id: t.name, file: null });
    for (const [id, file] of store.files) {
      if (file.extension !== PNOTE) continue;
      const fm = store.frontMatter(id);
      if (store.isLinkNote(id)) {
        const l = typeof fm?.rel === 'string' ? this.layout.link(fm.rel) : null;
        if (l) { linkNotes.set(id, l); report.links[l.name]!.found++; } else bump(report.skipped.linkNotes, typeof fm?.rel === 'string' ? fm.rel : '(no relationship)');
        continue;
      }
      const name = store.nameOf(id) ?? store.outsideName(id), table = name ? this.layout.object(name) : null;
      if (table) objects.push({ table, id, file });
      else if (name) bump(report.skipped.types, name);
      else if (typeof fm?.type === 'string') bump(report.skipped.types, `type: ${fm.type}`);
      else report.skipped.notOurs++;
    }
    for (const o of objects) report.objects[o.table.name]!.notes++;
    const ours = new Set(objects.map(o => o.id));
    // a second .pnote with the same ID (C-unique-id): only the first is known to the store
    for (const [id, paths] of store.duplicateIds) {
      const name = store.nameOf(id) ?? store.outsideName(id), r = name ? report.objects[name] : undefined;
      if (r) for (const p of paths.slice(1)) if (p.endsWith(`.${PNOTE}`)) { r.notes++; r.failed.push({ id: p, reason: `C-unique-id: another file has the ID ${id}` }); }
    }
    // the bodies, read before the transaction (nothing else may wait inside it)
    const texts = new Map<string, string>();
    for (const o of objects) if (o.file) texts.set(o.id, await this.app.vault.cachedRead(o.file));
    const built = new Set<string>();
    this.database.transaction(() => {
      for (const o of objects) {
        const r = report.objects[o.table.name]!;
        // already written by a transaction that ran before the build: the database has it
        if (this.database.exists(o.id)) { r.built++; built.add(o.id); continue; }
        const row = o.file ? this.objectRow(o.table, o.id, texts.get(o.id) ?? '') : { id: o.id, title: o.id };
        // the note's own text in the row, its sections from the marker lines of the file the build reads
        // (the conversion's output); a .pnote with no marker lines is all the note's own text
        const body = typeof row === 'string' || typeof row.body !== 'string' ? null : parseBody(row.body);
        const sections: TableRow[] = body ? this.rows.sectionRows(o.id, body) : [];
        // the row's `body` is SQLite's (kept from the sections by triggers), not written here
        if (typeof row !== 'string') { delete row.body; row.text = body?.text ?? ''; }
        const err = typeof row === 'string' ? row : this.database.attempt(() => { this.database.insertObject(o.table, row); for (const s of sections) this.database.put(s.table, s.key, s.row); });
        if (err) r.failed.push({ id: o.id, reason: err }); else { r.built++; built.add(o.id); }
      }
      // the link index, read from the texts just written
      this.links.rebuild(built);
      for (const l of this.layout.links) {
        const r = report.links[l.name]!;
        // link notes: the edge the store read from each; pointers: the edges of the notes that hold them
        const edges: Edge[] = [];
        if (l.linkNote) {
          for (const [id, lt] of linkNotes) {
            if (lt !== l) continue;
            const bad = store.badProps(id), e = store.contrib.get(id)?.[0];
            if (store.broken.has(id) || !store.frontMatter(id)) r.failed.push({ id, reason: 'C-property-type: its properties cannot be read' });
            else if (bad.length) r.failed.push({ id, reason: `C-property-type: ${bad.map(b => b.prop).join(', ')} not ${bad.map(b => b.type).join(', ')}` });
            else if (!e) r.failed.push({ id, reason: 'C-link-ends-exist: its from end is not found' });
            else edges.push(e);
          }
        } else for (const e of store.allEdges(l.name)) {
          r.found++;
          if (ours.has(e.from)) edges.push(e); else r.outside++; // held by a note outside the database
        }
        for (const e of edges) {
          const key = e.via || e.from, row = this.linkRow(l, e, built);
          if (row === null) { r.outside++; continue; }
          if (typeof row !== 'string' && this.database.row(l.name, { from_id: row.from_id!, to_id: row.to_id! })) { r.built++; continue; }
          const err = typeof row === 'string' ? row : this.database.attempt(() => this.database.insertLink(l, row));
          if (err) r.failed.push({ id: key, reason: err }); else r.built++;
        }
      }
      report.ms = Math.round(performance.now() - t0);
      this.database.setMeta('build_report', JSON.stringify(report));
      this.database.setMeta('built', report.at);
    });
    return report;
  }
  objectRow(table: ObjectTable, id: string, text: string): Row | string {
    // a note as a row, or the reason it cannot be one
    const fm = this.store.frontMatter(id);
    if (!fm) return `C-property-type: its properties cannot be read (${brokenReason(text)?.message ?? 'not indexed'})`;
    const bad = this.store.badProps(id);
    if (bad.length) return `C-property-type: ${bad.map(b => `${b.prop} is not ${b.type}`).join('; ')}`;
    const row: Row = { id }, known = new Set(['type']);
    const cols: Column[] = table.singleton ? table.columns : [...table.columns, { name: 'created', type: 'datetime' }];
    for (const c of cols) { known.add(c.name); if (!typeFits(c.type, fm[c.name])) return `C-property-type: ${c.name} is not ${c.type}`; row[c.name] = stored(c.type, fm[c.name]); }
    // the pointers this note holds (and their link attributes) are links, built with their relationship
    for (const l of this.layout.links) {
      const p = l.relationship.storage.property;
      if (l.linkNote || !p || !l.fromTypes.includes(table.type) || isBlank(fm[p])) continue;
      known.add(p); for (const a of l.attributes) known.add(a.name);
    }
    row.body = text.slice(frontMatterText(text).length);
    row.extra = JSON.stringify(Object.fromEntries(Object.entries(fm).filter(([k]) => !known.has(k))));
    return row;
  }
  linkRow(l: LinkTable, e: Edge, built: Set<string>): Row | string | null {
    // an edge as a row; null when an end's type is not in the database; a reason when it cannot be built
    if (e.bad) return `C-property-type: the link is not text (${e.text})`;
    if (!e.to) return `C-link-ends-exist: "${e.text}" is not found`;
    const fromType = this.typeOf(e.from), toType = this.typeOf(e.to);
    if (!fromType || !toType) return `C-link-ends-exist: ${fromType ? e.to : e.from} is not found`;
    if (!this.layout.objectOfType(fromType) || !this.layout.objectOfType(toType)) return null;
    for (const end of [e.from, e.to]) if (!built.has(end)) return `${end} is not in the database`;
    const row: Row = { from_id: e.from, from_type: fromType, to_id: e.to, to_type: toType };
    for (const a of l.attributes) row[a.name] = stored(a.type, e.attributes[a.name]);
    if (l.linkNote && e.via) {
      const fm: FrontMatter = this.store.frontMatter(e.via) || {};
      const known = new Set(['type', 'rel', 'from', 'to', 'created', ...l.attributes.map(a => a.name)]);
      row.link_note = e.via; row.created = stored('datetime', fm.created);
      row.extra = JSON.stringify(Object.fromEntries(Object.entries(fm).filter(([k]) => !known.has(k))));
    }
    return row;
  }
  typeOf(id: string): string | null {
    // a note's `type:` value (the singleton's for Archive), or null when it is not found
    const schema = this.store.schema;
    if (schema.isSingleton(id)) return schema.singletons[id].type; // its row is made from the schema
    const n = this.store.nameOf(id) ?? this.store.outsideName(id);
    return n ? schema.objects[n].type : null;
  }
}
// ==== END GROUP: Database build ====
