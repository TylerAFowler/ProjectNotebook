// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { Store } from '../relationships/Store';
import type { Edge } from '../relationships/types';
import { frontMatterText, isBlank, typeFits } from '../objects/propertyValues';
import type { FrontMatter } from '../objects/propertyValues';
import type { Row } from './Database';
import type { Layout, ObjectTable, LinkTable, Column } from './Layout';
import { stored } from './NoteImport';

// =====================================================================================================
// A note as database rows (SQLite prototype, phase 3): its object row and the links it holds (its pointers), or a link
// note's one link. Worked out from the note's properties and text as a transaction leaves them, the same way the
// one-time import reads a note (NoteImport), so a note written by a transaction and an imported note give the same rows.
// =====================================================================================================

// one row and where it goes; `key` names it (object tables: id; relationship tables: from_id, to_id); `rank` orders
// writes: object rows first, then the relationship tables in the layout's order (Composition first)
export interface TableRow { table: string; key: Row; row: Row; rank: number }
// an object's `type:` value as the transaction leaves it, or null when there is no such object
export type TypeOf = (id: string) => string | null;
export interface NoteAsRows {
  rows: TableRow[];
  table: ObjectTable | LinkTable | null; // null: the note is not in the database (a type outside it, a page)
  problem?: string;                      // the note cannot be rows (a property of the wrong type): nothing is written for it
  dropped: string[];                     // links it holds that cannot be rows (an end not found), left out
}

export class NoteRows {
  layout: Layout; store: Store;
  constructor(layout: Layout, store: Store) { this.layout = layout; this.store = store; }
  // the object table a note's properties put it in (singletons by ID), or null
  objectTable(id: string, fm: FrontMatter | null | undefined): ObjectTable | null {
    const schema = this.store.schema;
    if (!fm) return null;
    if (schema.isSingleton(id)) return fm.type === schema.singletons[id].type ? this.layout.object(id) : null;
    if (typeof fm.type !== 'string' || fm.type === schema.linkNotes.note_type) return null;
    const t = this.layout.objectOfType(fm.type);
    return t && !t.singleton ? t : null;
  }
  rowsOf(id: string, path: string, fm: FrontMatter | null | undefined, text: string, typeOf: TypeOf): NoteAsRows {
    const schema = this.store.schema, out: NoteAsRows = { rows: [], table: null, dropped: [] };
    if (!fm) return out;
    if (fm.type === schema.linkNotes.note_type) {
      const l = typeof fm.rel === 'string' ? this.layout.link(fm.rel) : null;
      if (!l || !l.linkNote) return out;
      out.table = l;
      const bad = [...this.store.propTypesFor(fm, null)].filter(([k, t]) => !typeFits(t, fm[k]));
      if (bad.length) { out.problem = `C-property-type: ${bad.map(([k, t]) => `${k} is not ${t}`).join('; ')}`; return out; }
      const e = this.store.edgesOfFrontMatter(id, fm, path)[0];
      if (!e) { out.problem = 'C-link-ends-exist: its from end is not found'; return out; }
      const r = this.linkRow(l, e, typeOf, fm);
      if (typeof r === 'string') out.problem = r; else if (r) out.rows.push(r);
      return out;
    }
    const table = this.objectTable(id, fm); if (!table) return out;
    out.table = table;
    const name = table.singleton ? null : schema.nameOfType(fm.type);
    const bad = [...this.store.propTypesFor(fm, name)].filter(([k, t]) => !typeFits(t, fm[k]));
    if (bad.length) { out.problem = `C-property-type: ${bad.map(([k, t]) => `${k} is not ${t}`).join('; ')}`; return out; }
    const row: Row = { id }, known = new Set(['type']);
    const cols: Column[] = table.singleton ? table.columns : [...table.columns, { name: 'created', type: 'datetime' }];
    for (const c of cols) { known.add(c.name); if (!typeFits(c.type, fm[c.name])) { out.problem = `C-property-type: ${c.name} is not ${c.type}`; return out; } row[c.name] = stored(c.type, fm[c.name]); }
    for (const l of this.layout.links) {
      const p = l.relationship.storage.property;
      if (l.linkNote || !p || !l.fromTypes.includes(table.type) || isBlank(fm[p])) continue;
      known.add(p); for (const a of l.attributes) known.add(a.name);
    }
    row.body = text.slice(frontMatterText(text).length);
    row.extra = JSON.stringify(Object.fromEntries(Object.entries(fm).filter(([k]) => !known.has(k))));
    out.rows.push({ table: table.name, key: { id }, row, rank: -1 });
    for (const e of this.store.edgesOfFrontMatter(id, fm, path)) {
      const l = this.layout.link(e.relationship); if (!l || l.linkNote) continue;
      const r = this.linkRow(l, e, typeOf, null);
      if (typeof r === 'string') out.dropped.push(`${e.relationship}: ${r}`); else if (r) out.rows.push(r);
    }
    return out;
  }
  // an edge as a row; null when an end's type is outside the database; a reason when it cannot be a row
  linkRow(l: LinkTable, e: Edge, typeOf: TypeOf, linkNoteFm: FrontMatter | null): TableRow | string | null {
    if (e.bad) return `C-property-type: the link is not text (${e.text})`;
    if (!e.to) return `C-link-ends-exist: "${e.text}" is not found`;
    const fromType = typeOf(e.from), toType = typeOf(e.to);
    if (!fromType || !toType) return `C-link-ends-exist: ${fromType ? e.to : e.from} is not found`;
    if (!this.layout.objectOfType(fromType) || !this.layout.objectOfType(toType)) return null;
    const row: Row = { from_id: e.from, from_type: fromType, to_id: e.to, to_type: toType };
    for (const a of l.attributes) row[a.name] = stored(a.type, e.attributes[a.name]);
    if (l.linkNote && e.via && linkNoteFm) {
      const known = new Set(['type', 'rel', 'from', 'to', 'created', ...l.attributes.map(a => a.name)]);
      row.link_note = e.via; row.created = stored('datetime', linkNoteFm.created);
      row.extra = JSON.stringify(Object.fromEntries(Object.entries(linkNoteFm).filter(([k]) => !known.has(k))));
    }
    return { table: l.name, key: { from_id: e.from, to_id: e.to }, row, rank: this.layout.links.indexOf(l) };
  }
}
