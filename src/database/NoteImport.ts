// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { App, TFile } from 'obsidian';
import type { Store } from '../relationships/Store';
import { brokenReason } from '../relationships/Store';
import type { Edge } from '../relationships/types';
import { frontMatterText, isBlank, typeFits } from '../objects/propertyValues';
import type { FrontMatter } from '../objects/propertyValues';
import type { Database, Row } from './Database';
import type { Layout, ObjectTable, LinkTable, Column } from './Layout';

// =====================================================================================================
// The one-time import (SQLite prototype, phase 2): an existing vault's notes into an empty database. Reads the notes
// the way the plugin already does (the Store's index, Obsidian's parsed properties, the Store's link resolving); a
// note the database refuses is left out and reported with the reason, and the rest goes in. One transaction: all
// of it is recorded, or nothing (then it runs again at the next start).
// =====================================================================================================
export interface Failure { id: string; reason: string }
export interface ImportReport {
  at: string; ms: number;
  objects: Record<string, { notes: number; imported: number; failed: Failure[] }>;
  // found = imported + failed + outside (an end, or the note holding the pointer, is of a type outside the database)
  links: Record<string, { found: number; imported: number; failed: Failure[]; outside: number }>;
  // not imported because the database does not hold them: notes per type (object types outside the prototype, pages),
  // link notes per relationship, and notes that are not the plugin's at all
  skipped: { types: Record<string, number>; linkNotes: Record<string, number>; notOurs: number };
}

// a property value as stored: checkbox 1 / 0, list as JSON, anything not set as null (values were checked by typeFits)
export function stored(type: string, v: unknown): Row[string] {
  if (isBlank(v)) return null;
  if (type === 'checkbox') return v ? 1 : 0;
  if (type === 'list' || type === 'aliases') return JSON.stringify(v);
  return v as string | number;
}
const bump = (m: Record<string, number>, k: string) => { m[k] = (m[k] || 0) + 1; };

export class NoteImport {
  app: App; store: Store; layout: Layout; database: Database;
  constructor(app: App, store: Store, layout: Layout, database: Database) { this.app = app; this.store = store; this.layout = layout; this.database = database; }
  async run(): Promise<ImportReport> {
    const t0 = performance.now(), store = this.store, schema = store.schema;
    const report: ImportReport = { at: new Date().toISOString(), ms: 0, objects: {}, links: {}, skipped: { types: {}, linkNotes: {}, notOurs: 0 } };
    for (const o of this.layout.objects) report.objects[o.name] = { notes: 0, imported: 0, failed: [] };
    for (const l of this.layout.links) report.links[l.name] = { found: 0, imported: 0, failed: [], outside: 0 };
    // sort the vault's notes: ours in the database, link notes, and what is skipped
    const objects: { table: ObjectTable; id: string; file: TFile }[] = [], linkNotes = new Map<string, LinkTable>();
    for (const [id, file] of store.files) {
      const fm = store.frontMatter(id);
      const singleton = schema.isSingleton(id) && fm?.type === schema.singletons[id].type ? this.layout.object(id) : null;
      if (singleton) { objects.push({ table: singleton, id, file }); continue; }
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
    // a second file with the same ID (C-unique-id): only the first is known to the store
    for (const [id, paths] of store.duplicateIds) {
      const name = store.nameOf(id) ?? store.outsideName(id), r = name ? report.objects[name] : undefined;
      if (r) for (const p of paths.slice(1)) { r.notes++; r.failed.push({ id: p, reason: `C-unique-id: another file has the ID ${id}` }); }
    }
    // the bodies, read before the transaction (nothing else may wait inside it)
    const texts = new Map<string, string>();
    for (const o of objects) texts.set(o.id, await this.app.vault.cachedRead(o.file));
    const imported = new Set<string>();
    this.database.transaction(() => {
      for (const o of objects) {
        const r = report.objects[o.table.name]!;
        // already written by a transaction that ran before the import (phase 3): the database has it
        if (this.database.exists(o.id)) { r.imported++; imported.add(o.id); continue; }
        const row = this.objectRow(o.table, o.id, texts.get(o.id) ?? '');
        const err = typeof row === 'string' ? row : this.database.attempt(() => this.database.insertObject(o.table, row));
        if (err) r.failed.push({ id: o.id, reason: err }); else { r.imported++; imported.add(o.id); }
      }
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
          const key = e.via || e.from, row = this.linkRow(l, e, imported);
          if (row === null) { r.outside++; continue; }
          if (typeof row !== 'string' && this.database.row(l.name, { from_id: row.from_id!, to_id: row.to_id! })) { r.imported++; continue; }
          const err = typeof row === 'string' ? row : this.database.attempt(() => this.database.insertLink(l, row));
          if (err) r.failed.push({ id: key, reason: err }); else r.imported++;
        }
      }
      report.ms = Math.round(performance.now() - t0);
      this.database.setMeta('import_report', JSON.stringify(report));
      this.database.setMeta('imported', report.at);
    });
    return report;
  }
  // a note as a row, or the reason it cannot be one
  objectRow(table: ObjectTable, id: string, text: string): Row | string {
    const fm = this.store.frontMatter(id);
    if (!fm) return `C-property-type: its properties cannot be read (${brokenReason(text)?.message ?? 'not indexed'})`;
    const bad = this.store.badProps(id);
    if (bad.length) return `C-property-type: ${bad.map(b => `${b.prop} is not ${b.type}`).join('; ')}`;
    const row: Row = { id }, known = new Set(['type']);
    const cols: Column[] = table.singleton ? table.columns : [...table.columns, { name: 'created', type: 'datetime' }];
    for (const c of cols) { known.add(c.name); if (!typeFits(c.type, fm[c.name])) return `C-property-type: ${c.name} is not ${c.type}`; row[c.name] = stored(c.type, fm[c.name]); }
    // the pointers this note holds (and their link attributes) are links, imported with their relationship
    for (const l of this.layout.links) {
      const p = l.relationship.storage.property;
      if (l.linkNote || !p || !l.fromTypes.includes(table.type) || isBlank(fm[p])) continue;
      known.add(p); for (const a of l.attributes) known.add(a.name);
    }
    row.body = text.slice(frontMatterText(text).length);
    row.extra = JSON.stringify(Object.fromEntries(Object.entries(fm).filter(([k]) => !known.has(k))));
    return row;
  }
  // an edge as a row; null when an end's type is not in the database; a reason when it cannot be imported
  linkRow(l: LinkTable, e: Edge, imported: Set<string>): Row | string | null {
    if (e.bad) return `C-property-type: the link is not text (${e.text})`;
    if (!e.to) return `C-link-ends-exist: "${e.text}" is not found`;
    const fromType = this.typeOf(e.from), toType = this.typeOf(e.to);
    if (!fromType || !toType) return `C-link-ends-exist: ${fromType ? e.to : e.from} is not found`;
    if (!this.layout.objectOfType(fromType) || !this.layout.objectOfType(toType)) return null;
    for (const end of [e.from, e.to]) if (!imported.has(end)) return `${end} was not imported`;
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
  // a note's `type:` value (the singleton's for the Archive note), or null when it is not found
  typeOf(id: string): string | null {
    const schema = this.store.schema;
    if (schema.isSingleton(id)) return this.store.exists(id) ? schema.singletons[id].type : null;
    const n = this.store.nameOf(id) ?? this.store.outsideName(id);
    return n ? schema.objects[n].type : null;
  }
}
