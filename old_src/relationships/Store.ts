// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// The relationship engine and the store: every object and link the plugin knows, by ID, with in-memory indexes.
import { parseYaml, stringifyYaml, normalizePath, TFile, FileSystemAdapter, getFrontMatterInfo } from 'obsidian';
import * as nodeFs from 'fs';
import type { App, TAbstractFile } from 'obsidian';
import type { RelName, ObjectName } from '../schema/schema-types';
import { LAST, MANAGED, PNOTE, PNVIEW } from '../shared/constants';
import { keysOf, idOfPath } from '../shared/util';
import type { Host } from '../Host';
import { typeFits, linkParts, textKey } from '../Concept/propertyValues';
import type { FrontMatter } from '../Concept/propertyValues';
import { Obj, buildAccessors } from '../schema/Obj';
import type { Schema } from '../schema/Schema';
import type { Edge, Resolved } from './types';
import type { Database, Row } from '../database/Database';
import type { Layout, ObjectTable, LinkTable, Column } from '../database/Layout';
import { bodyOf } from '../Concept/Section';

// ==== GROUP: Broken properties ====
// What: a note whose properties cannot be read; a property of the wrong type; why a text gives no properties
// Kind: Definition (types) and helper
// Why grouped: property errors as the store records them
// a note named by an ID whose properties cannot be read (broken YAML, or no property block): known by its ID, read from
// and written to by nothing. `line` is the line in the file (the opening --- is line 1)
export interface Broken { line: number | null; message: string }
// a property holding a value of the wrong type for the schema
export interface BadProperty { prop: string; type: string; value: unknown }
export function brokenReason(text: string): Broken | null {
  // why a note's text gives no properties, or null when they can be read (Obsidian's own parser, public parseYaml)
  const t = text.replace(/^\uFEFF/, '');
  if (!/^---\r?\n/.test(t)) return { line: 1, message: 'The note has no properties: its first line should be ---, then the properties, then another --- line.' };
  const m = t.match(/^---\r?\n(?:([\s\S]*?)\r?\n)?---[ \t]*(?:\r?\n|$)/);
  if (!m) return { line: 1, message: 'The properties are not closed: they should end with a --- line.' };
  try {
    const v: unknown = parseYaml(m[1] ?? '');
    if (v === null || v === undefined) return { line: 1, message: 'The properties are empty.' };
    if (typeof v !== 'object' || Array.isArray(v)) return { line: 2, message: 'The properties are not written as name: value lines.' };
    return null;
  } catch (e) {
    const lp = (e as { linePos?: { line: number }[] }).linePos?.[0]?.line;
    const msg = (e instanceof Error ? e.message : String(e)).split('\n')[0]!.replace(/ at line \d+, column \d+:?$/, '');
    return { line: typeof lp === 'number' ? lp + 1 : null, message: msg };
  }
}
// ==== END GROUP: Broken properties ====

// ==== GROUP: Note files ====
// What: which files the store knows by ID
// Kind: Helper
// Why grouped: one test
// a file the store knows by its ID: Markdown, a `.pnote` or a view's `.pnview`
export const isNoteFile = (f: TAbstractFile | null | undefined): f is TFile => f instanceof TFile && (f.extension === 'md' || f.extension === PNOTE || f.extension === PNVIEW);
// ==== END GROUP: Note files ====

export class Store {
  // one relationship description per schema entry (how many, kind, storage), two storage forms (Pointer: a property on
  // the From side; LinkNote: one small note per link) and an in-memory index per relationship, all keyed by ID (= the
  // file's basename), so a folder never matters.
  // The database is the truth: the objects and links it holds are loaded from it at start-up and reloaded per ID after
  // each committed transaction; their notes' properties in Obsidian's index are not read. Notes it does not hold
  // (pages, notes made by hand with no row yet, link notes whose other end was deleted) are read from Obsidian's index;
  // types outside the prototype are not read at all. Property errors come from the note's file.
  // A working copy (a note's file while a tab shows it) is read per piece: unmodified pieces from the database,
  // modified ones from the file (`pieceProps`, `textPending`); a blocked copy (the database refused it) is read wholly
  // from its file (`fileTruth`). Changes are worked out on the database's properties (`writeBase`). `.md` files are
  // user files: never one of the database's notes; Markdown still known: Archive.md and types outside the prototype.
  // `.pnote` properties are read from the file (`frontMatterOfFile`): Obsidian's index keeps none
  // ==== GROUP: State (fields) and constructor ====
  // What: files, indexes, versions, memo, broken notes, the database's rows, working-copy state
  // Kind: State
  // Why grouped: everything the store keeps
  plugin: Host; app: App; schema: Schema;
  files = new Map<string, TFile>();       // id -> TFile (every Markdown file by basename)
  duplicateIds = new Map<string, string[]>();   // id -> [paths] when two files share a basename (C-unique-id)
  outgoing = new Map<RelName, Map<string, Edge[]>>(); incoming = new Map<RelName, Map<string, Edge[]>>(); // rel -> Map(id -> Edge[])
  contrib = new Map<string, Edge[]>();    // contributor id (the note holding the pointer, or the link note) -> Edge[]
  version = 0;                                  // bumped on every change; derived values are memoised per version
  memoMap = new Map<string, unknown>(); memoV = -1;
  classes: Partial<Record<ObjectName, typeof Obj>>;
  stats = { builds: 0, buildMs: 0, ingests: 0, loadMs: 0 };
  broken = new Map<string, Broken>();     // id -> why its properties cannot be read
  checking = new Set<string>();           // ids whose text is being read to tell why they have no properties
  byPrefix = new Map<string, ObjectName | 'Link'>(); // ID prefix (without the dash) -> object name
  database: Database | null; layout: Layout | null;   // null: no database, everything read from the notes
  held = new Map<string, FrontMatter>();  // the database's objects and link notes: id -> their properties, rebuilt from the rows
  fileTruth = new Set<string>();          // working copies: read from their file, not the database (every open one: the file wins while open)
  pnoteProps = new Map<string, { text: string; fm: FrontMatter | undefined }>(); // path -> a .pnote's properties, read from its text
  pieceProps = new Map<string, FrontMatter>(); // an open note's properties, modified ones from its file, the rest from the database
  textPending = new Set<string>();             // open notes whose file has modified sections
  constructor(plugin: Host, schema: Schema, database: Database | null = null, layout: Layout | null = null) {
    this.plugin = plugin; this.app = plugin.app; this.schema = schema; this.database = database; this.layout = layout;
    for (const rn of keysOf(schema.relationships)) { this.outgoing.set(rn, new Map()); this.incoming.set(rn, new Map()); }
    for (const n of keysOf(schema.objects)) this.byPrefix.set(schema.objects[n].prefix.replace(/-$/, ''), n);
    this.byPrefix.set(schema.linkNotes.id_prefix.replace(/-$/, ''), 'Link');
    this.classes = buildAccessors(schema);
  }
  // ==== END GROUP: State (fields) and constructor ====
  // ==== GROUP: Basics: files, paths, properties, types ====
  // What: a note's file and path, exists, every ID, its properties (database, file, write base), its type name
  // Kind: Queries (store)
  // Why grouped: the basic reads everything else is built on
  file(id: string | null | undefined) { return id ? this.files.get(id) || null : null; }
  pathOf(id: string): string {
    // where a note's file is (or would be written): its file's path, else its type's folder by the ID's prefix
    const f = this.files.get(id); if (f) return f.path;
    const n = this.byPrefix.get(id.split('-')[0]!);
    if (this.layout && n && (n === 'Link' || this.inPrototype(n)) && this.schema.idRe.test(id)) return this.managedPath(id);
    if (n === 'Link') return normalizePath(`${this.schema.linkNotes.folder}/${id}.md`);
    return n && this.schema.idRe.test(id) ? normalizePath(`${this.schema.objects[n].folder}/${id}.md`) : `${id}.md`;
  }
  managedPath(id: string) {
    // where the database's notes are written: `<MANAGED>/<ID>.pnote`, one flat folder
    return normalizePath(`${MANAGED}/${id}.${PNOTE}`);
  }
  exists(id: string | null | undefined): id is string { return !!id && (this.held.has(id) || this.files.has(id)); }
  *ids(): Generator<string> {
    // every ID the store knows: the database's, then the notes it does not hold
    yield* this.held.keys(); for (const id of this.files.keys()) if (!this.held.has(id)) yield id;
  }
  frontMatter(id: string | null | undefined): FrontMatter | undefined { return id ? this.held.get(id) ?? this.fileFrontMatter(id) : undefined; }
  writeBase(id: string | null | undefined): FrontMatter | undefined {
    // the properties a change starts from: the note's file's when it has a property error (a value that cannot be read
    // is never written over), else the database's (an open note with modified pieces: the database's, not the file's,
    // which are not committed)
    return id && this.hasError(id) ? this.fileFrontMatter(id) : (id && this.pieceProps.has(id) ? this.fromDatabase(id)?.fm : undefined) ?? this.frontMatter(id);
  }
  fileFrontMatter(id: string | null | undefined): FrontMatter | undefined {
    // the properties in the note's file as Obsidian's index has them (property errors; notes the database does not
    // hold)
    const f = this.file(id); return f ? this.frontMatterOfFile(f) : undefined;
  }
  frontMatterOfFile(f: TFile): FrontMatter | undefined {
    // a file's properties: Obsidian's index for Markdown; read from the file for a `.pnote` (Obsidian's index keeps
    // none); undefined when they cannot be read
    if (f.extension !== PNOTE) return this.app.metadataCache.getFileCache(f)?.frontmatter;
    const ad = this.app.vault.adapter; let text: string;
    try { if (!(ad instanceof FileSystemAdapter)) return undefined; text = nodeFs.readFileSync(ad.getFullPath(f.path), 'utf8'); } catch { this.pnoteProps.delete(f.path); return undefined; }
    const c = this.pnoteProps.get(f.path); if (c && c.text === text) return c.fm;
    let fm: FrontMatter | undefined;
    try { const info = getFrontMatterInfo(text); const v: unknown = info.exists ? parseYaml(info.frontmatter) : null; fm = v && typeof v === 'object' && !Array.isArray(v) ? v as FrontMatter : undefined; } catch { fm = undefined; }
    this.pnoteProps.set(f.path, { text, fm });
    return fm;
  }
  nameOf(id: string | null | undefined): ObjectName | null {
    // a note's type: its `type`; when that cannot be read (broken YAML, `type` not text), the one its ID gives. Types
    // outside the prototype give null (outsideName tells them)
    if (!id) return null;
    const h = this.held.get(id); if (h) return typeof h.type === 'string' ? this.schema.nameOfType(h.type) : null;
    const n = this.fileName(id); return n && this.inPrototype(n) && !this.userFile(this.files.get(id)) ? n : null;
  }
  userFile(f: TFile | null | undefined) {
    // with a database, a Markdown file is the user's, never one of the database's notes
    return !!f && !!this.layout && f.extension === 'md';
  }
  fileName(id: string): ObjectName | null {
    const fm = this.fileFrontMatter(id);
    if (fm && typeof fm.type === 'string') return this.schema.nameOfType(fm.type);
    return (fm || this.broken.has(id)) && this.files.has(id) ? this.prefixName(id) : null;
  }
  inPrototype(n: ObjectName) { return !this.layout || !!this.layout.object(n); }
  outsideName(id: string | null | undefined): ObjectName | null {
    // a note of an object type outside the prototype (not read): its type
    if (!id || this.held.has(id)) return null; const n = this.fileName(id); return n && !this.inPrototype(n) ? n : null;
  }
  prefixName(id: string): ObjectName | null { if (!this.schema.idRe.test(id)) return null; const n = this.byPrefix.get(id.split('-')[0]!); return n && n !== 'Link' ? n : null; }
  isLinkNote(id: string) { const h = this.held.get(id); if (h) return h.type === this.schema.linkNotes.note_type; const t = this.fileFrontMatter(id)?.type; return t === this.schema.linkNotes.note_type || (t === undefined && this.broken.has(id) && this.byPrefix.get(id.split('-')[0]!) === 'Link'); }
  // ==== END GROUP: Basics: files, paths, properties, types ====
  // ==== GROUP: Property errors, memo, resolve ====
  // What: the schema's property types for a note, bad properties, broken notes checked; lists by type; memo; a link value resolved
  // Kind: Queries (store)
  // Why grouped: what the store answers beyond plain reads
  propTypes(id: string): Map<string, string> {
    // the properties the schema defines for a note, with their types: its attributes, title, aliases, created and type,
    // its pointers and their link attributes; a link note's rel, from, to and its relationship's link attributes
    return this.propTypesFor(this.fileFrontMatter(id), this.nameOf(id));
  }
  propTypesFor(fm: FrontMatter | null | undefined, n: ObjectName | null): Map<string, string> {
    const types = this.schema.raw.properties as Record<string, string>, out = new Map<string, string>();
    const add = (k: string, t?: string) => { const tt = t || types[k]; if (tt) out.set(k, tt); };
    if (fm?.type === this.schema.linkNotes.note_type) {
      for (const [k, t] of Object.entries(this.schema.linkNotes.properties)) add(k, t);
      add('created'); add('type');
      if (this.schema.isRelationship(fm.rel)) for (const la of this.schema.relationships[fm.rel].link_attributes) add(la.name, la.type);
      return out;
    }
    if (!n) return out;
    for (const k of ['type', 'title', 'aliases', 'created']) add(k);
    for (const a of this.schema.objects[n].attributes) add(a.name, a.type);
    for (const r of this.schema.pointersOf.get(n) || []) { add(r.storage.property!, 'link'); for (const la of r.link_attributes) add(la.name, la.type); }
    return out;
  }
  badProps(id: string | null | undefined): BadProperty[] {
    if (!id || !this.exists(id)) return [];
    return this.memo('badProps', id, () => { const fm = this.fileFrontMatter(id); if (!fm) return []; const out: BadProperty[] = []; for (const [k, t] of this.propTypes(id)) if (!typeFits(t, fm[k])) out.push({ prop: k, type: t, value: fm[k] }); return out; });
  }
  isBad(id: string | null | undefined, prop: string) { return this.badProps(id).some(b => b.prop === prop); }
  hasError(id: string | null | undefined) { return !!id && (this.broken.has(id) || this.badProps(id).length > 0); }
  checkBroken(f: TFile) {
    // a note named by an ID with no properties in Obsidian's index: read its text to tell why (async; redraws when
    // known)
    const id = f.basename; if (this.checking.has(id)) return; this.checking.add(id);
    void this.app.vault.cachedRead(f).then(text => {
      this.checking.delete(id);
      if (this.files.get(id) !== f || this.frontMatterOfFile(f)) { if (this.broken.delete(id)) { this.version++; this.plugin.bump(); } return; }
      const b = brokenReason(text), cur = this.broken.get(id);
      if (JSON.stringify(b) === JSON.stringify(cur ?? null)) return;
      if (b) this.broken.set(id, b); else this.broken.delete(id);
      this.version++; this.plugin.bump();
    }, () => { this.checking.delete(id); });
  }
  ofName(name: string) { const out: string[] = []; for (const id of this.ids()) if (this.nameOf(id) === name) out.push(id); return out; }
  obj(id: string) { const n = this.nameOf(id); if (!n || !this.exists(id)) return null; return new (this.classes[n] || Obj)(this, id); }
  memo<T>(name: string, key: string, fn: () => T): T {
    if (this.memoV !== this.version) { this.memoMap = new Map(); this.memoV = this.version; }
    const k = name + '|' + key; if (this.memoMap.has(k)) return this.memoMap.get(k) as T;
    const val = fn(); this.memoMap.set(k, val); return val;
  }
  resolve(value: unknown, sourcePath?: string): Resolved | null {
    // a link value -> { to: id | null, text } (an ID-shaped target is taken as is; a typed title is resolved by
    // Obsidian)
    const p = linkParts(value); if (!p) return null; if (p.bad) return { to: null, text: p.text, bad: true };
    const base = idOfPath(p.target);
    if (this.schema.idRe.test(base)) return { to: base, text: p.text };
    const f = this.app.metadataCache.getFirstLinkpathDest(p.target, sourcePath || '');
    return { to: f ? f.basename : null, text: p.text, typed: true };
  }
  // ==== END GROUP: Property errors, memo, resolve ====
  // ==== GROUP: Edges of a note ====
  // What: what a note contributes, worked out from its properties
  // Kind: Relationship engine
  // Why grouped: used by the index and by a transaction's overlay view, so both read the same way
  edgesOfFrontMatter(id: string, fm: FrontMatter | null | undefined, sourcePath: string): Edge[] {
    if (!fm) return [];
    const store = this.schema, out: Edge[] = [];
    if (fm.type === store.linkNotes.note_type) {
      if (!store.isRelationship(fm.rel)) return [];
      const r = store.relationships[fm.rel]; if (r.storage.form !== 'LinkNote') return [];
      const a = this.resolve(fm.from, sourcePath), b = this.resolve(fm.to, sourcePath);
      if (!a || !a.to) return [];
      const attrs: FrontMatter = {}; for (const la of r.link_attributes) if (fm[la.name] !== undefined) attrs[la.name] = fm[la.name];
      out.push({ relationship: fm.rel, from: a.to, to: b?.to || null, text: b?.text || '', via: id, attributes: attrs });
      return out;
    }
    const name = store.nameOfType(fm.type); if (!name) return [];
    for (const r of store.pointersOf.get(name) || []) {
      const v = fm[r.storage.property!]; if (v === undefined || v === null || v === '') continue;
      const t = this.resolve(v, sourcePath); if (!t) continue;
      const attrs: FrontMatter = {}; for (const la of r.link_attributes) if (fm[la.name] !== undefined) attrs[la.name] = fm[la.name];
      out.push({ relationship: r.name, from: id, to: t.to, text: t.text, via: null, attributes: attrs, bad: !!t.bad });
    }
    return out;
  }
  // ==== END GROUP: Edges of a note ====
  // ==== GROUP: Building and keeping up to date ====
  // What: the first build, files added, a note read again, its edges contributed
  // Kind: Relationship engine (index)
  // Why grouped: how the indexes are filled
  build() {
    const t0 = performance.now();
    this.files.clear(); this.duplicateIds.clear(); this.contrib.clear(); this.broken.clear(); this.held.clear();
    for (const m of this.outgoing.values()) m.clear(); for (const m of this.incoming.values()) m.clear();
    const notes = this.app.vault.getFiles().filter(isNoteFile);
    // the database first: a Markdown file named by one of its notes is then left out (notTheNotesFile)
    this.loadDatabase();
    for (const f of notes) this.addFile(f);
    for (const f of notes) this.ingest(f);
    this.version++; this.stats.builds++; this.stats.buildMs = Math.round(performance.now() - t0);
  }
  notTheNotesFile(f: TFile) {
    // a Markdown file named by a note the database holds is not that note's file: the note stays its .pnote (or its
    // row), and the file is left as it is (`.md` files are user files)
    return this.userFile(f) && this.schema.idRe.test(f.basename) && (this.held.has(f.basename) || this.fromDatabase(f.basename) !== null || this.app.vault.getAbstractFileByPath(this.managedPath(f.basename)) instanceof TFile);
  }
  addFile(f: TFile) {
    if (this.notTheNotesFile(f)) return;
    const id = f.basename, cur = this.files.get(id);
    if (cur && this.userFile(cur) && f.extension === PNOTE && this.schema.idRe.test(id)) { this.files.set(id, f); return; }
    if (cur && cur.path !== f.path) { const d = this.duplicateIds.get(id) || [cur.path]; if (!d.includes(f.path)) d.push(f.path); this.duplicateIds.set(id, d); return; }
    this.files.set(id, f);
  }
  ingest(f: TAbstractFile) {
    // a note's file read again: its property errors always; its properties and links only when the database does not
    // hold it
    if (!isNoteFile(f)) return;
    const id = f.basename; if (this.files.get(id) !== f) return;
    const fm = this.frontMatterOfFile(f);
    if (fm) this.broken.delete(id); else if (this.schema.idRe.test(id) && !this.userFile(f)) this.checkBroken(f);
    if (this.held.has(id)) return;
    this.retract(id);
    if (this.outsideName(id) || this.userFile(f)) return;
    const edges = this.edgesOfFrontMatter(id, fm, f.path).filter(e => !this.layout || this.layout.link(e.relationship));
    if (!edges.length) return;
    this.contribute(id, edges);
    this.stats.ingests++;
  }
  contribute(id: string, edges: Edge[]) {
    this.contrib.set(id, edges);
    for (const e of edges) {
      const o = this.outgoing.get(e.relationship), i = this.incoming.get(e.relationship); if (!o) continue;
      const ol = o.get(e.from) || []; ol.push(e); o.set(e.from, ol);
      if (e.to && i) { const il = i.get(e.to) || []; il.push(e); i.set(e.to, il); }
    }
  }
  // ==== END GROUP: Building and keeping up to date ====
  // ==== GROUP: The database's rows ====
  // What: loading and reloading from the database, a note's pieces, a note as the database holds it, rows turned into properties and edges, retract
  // Kind: Database (read into memory)
  // Why grouped: everything the store reads from SQLite
  loadDatabase() {
    // every object and link the database holds, into memory
    const db = this.database, layout = this.layout; if (!db || !layout) return;
    const t0 = performance.now();
    for (const id of this.held.keys()) this.retract(id);
    this.held.clear();
    const pointers = new Map<string, { l: LinkTable; row: Row }[]>();
    for (const l of layout.links) for (const row of db.rows(l.name)) {
      if (l.linkNote) { const id = String(row.link_note); if (this.fileTruth.has(id)) continue; this.retract(id); if (this.byPieces(id)) continue; this.held.set(id, this.linkNoteProps(l, row)); this.contribute(id, [this.edgeOfRow(l, row)]); }
      else { const k = String(row.from_id), list = pointers.get(k) || []; list.push({ l, row }); pointers.set(k, list); }
    }
    for (const t of layout.objects) for (const row of db.rows(t.name)) {
      const id = String(row.id), ps = pointers.get(id) || [];
      if (this.fileTruth.has(id)) continue;
      this.retract(id); if (this.byPieces(id)) continue; this.held.set(id, this.objectProps(t, row, ps));
      if (ps.length) this.contribute(id, ps.map(p => this.edgeOfRow(p.l, p.row)));
    }
    this.version++; this.stats.loadMs = performance.now() - t0;
  }
  reload(ids: Iterable<string>) {
    // after a committed transaction: these IDs (objects, or link notes) read again from the database; an ID it no
    // longer holds is read from its note, if there is one
    if (!this.database || !this.layout) return;
    for (const id of new Set(ids)) {
      this.retract(id); this.held.delete(id);
      const d = this.fileTruth.has(id) ? null : this.fromDatabase(id);
      if (d && this.byPieces(id)) continue;
      if (d) { this.held.set(id, d.fm); if (d.edges.length) this.contribute(id, d.edges); }
      else { const f = this.files.get(id); if (f) this.ingest(f); }
    }
    this.version++;
  }
  private byPieces(id: string): boolean {
    // an open note with modified properties: held as the file's modified ones over the database's, its links worked out
    // from those properties (a pointer typed in the file counts). False when it has none
    const fm = this.pieceProps.get(id); if (!fm || !this.layout) return false;
    this.held.set(id, fm);
    const edges = this.edgesOfFrontMatter(id, fm, this.pathOf(id)).filter(e => !!this.layout!.link(e.relationship));
    if (edges.length) this.contribute(id, edges);
    return true;
  }
  fromDatabase(id: string): { fm: FrontMatter; edges: Edge[]; body: string } | null {
    // an object or link note as the database holds it: its properties (the shape of a note's), the links it holds, and
    // its body: the note's own text and its sections, each with its marker line (link notes have none); null when the
    // database does not hold it. The row's `body` column is only the search cache
    const db = this.database, layout = this.layout; if (!db || !layout) return null;
    const type = db.typeOf(id), t = type ? layout.objectOfType(type) : null, row = t ? db.row(t.name, { id }) : null;
    if (t && row) {
      const ps: { l: LinkTable; row: Row }[] = [];
      for (const l of layout.links) if (!l.linkNote) for (const r of db.rowsWhere(l.name, 'from_id', id)) ps.push({ l, row: r });
      return { fm: this.objectProps(t, row, ps), edges: ps.map(p => this.edgeOfRow(p.l, p.row)), body: bodyOf({ text: typeof row.text === 'string' ? row.text : '', sections: db.sectionsOf(id) }) };
    }
    for (const l of layout.links) {
      if (!l.linkNote) continue;
      const r = db.rowsWhere(l.name, 'link_note', id)[0];
      if (r) return { fm: this.linkNoteProps(l, r), edges: [this.edgeOfRow(l, r)], body: '' };
    }
    return null;
  }
  databaseText(id: string): string | null {
    // a note's text written from the database (a working copy's content), or null when the database does not hold it
    const d = this.fromDatabase(id); return d ? `---\n${stringifyYaml(d.fm)}---\n${d.body}` : null;
  }
  objectProps(t: ObjectTable, row: Row, pointers: { l: LinkTable; row: Row }[]): FrontMatter {
    // an object's properties from its row and the pointers it holds, in the shape of a note's properties
    const fm: FrontMatter = { type: t.type };
    const cols: Column[] = t.singleton ? t.columns : [t.columns[0]!, t.columns[1]!, { name: 'created', type: 'datetime' }, ...t.columns.slice(2)];
    for (const c of cols) { const v = valueOf(c.type, row[c.name]); if (v !== undefined) fm[c.name] = v; }
    for (const p of pointers) {
      fm[p.l.relationship.storage.property!] = `[[${String(p.row.to_id)}]]`;
      for (const a of p.l.attributes) { const v = valueOf(a.type, p.row[a.name]); if (v !== undefined) fm[a.name] = v; }
    }
    return Object.assign(fm, extraOf(row));
  }
  linkNoteProps(l: LinkTable, row: Row): FrontMatter {
    const fm: FrontMatter = { type: this.schema.linkNotes.note_type, rel: l.name, from: `[[${String(row.from_id)}]]`, to: `[[${String(row.to_id)}]]` };
    const created = valueOf('datetime', row.created); if (created !== undefined) fm.created = created;
    for (const a of l.attributes) { const v = valueOf(a.type, row[a.name]); if (v !== undefined) fm[a.name] = v; }
    return Object.assign(fm, extraOf(row));
  }
  edgeOfRow(l: LinkTable, row: Row): Edge {
    const attributes: FrontMatter = {};
    for (const a of l.attributes) { const v = valueOf(a.type, row[a.name]); if (v !== undefined) attributes[a.name] = v; }
    const to = String(row.to_id);
    return { relationship: l.name, from: String(row.from_id), to, text: to, via: l.linkNote ? String(row.link_note) : null, attributes, ...(l.linkNote ? {} : { bad: false }) };
  }
  retract(id: string) {
    const old = this.contrib.get(id); if (!old) return;
    for (const e of old) {
      const o = this.outgoing.get(e.relationship)?.get(e.from); if (o) { const k = o.indexOf(e); if (k >= 0) o.splice(k, 1); if (!o.length) this.outgoing.get(e.relationship)?.delete(e.from); }
      if (e.to) { const i = this.incoming.get(e.relationship)?.get(e.to); if (i) { const k = i.indexOf(e); if (k >= 0) i.splice(k, 1); if (!i.length) this.incoming.get(e.relationship)?.delete(e.to); } }
    }
    this.contrib.delete(id);
  }
  // ==== END GROUP: The database's rows ====
  // ==== GROUP: File events ====
  // What: a note file changed, created, deleted, renamed
  // Kind: Event handlers (store)
  // Why grouped: the store's side of Obsidian's vault events
  onChanged(f: TAbstractFile) { if (!isNoteFile(f)) return; if (!this.files.has(f.basename)) this.addFile(f); this.ingest(f); this.version++; }
  onCreate(f: TAbstractFile) { if (!isNoteFile(f)) return; this.addFile(f); this.ingest(f); this.version++; }
  onDelete(f: TAbstractFile) {
    if (!isNoteFile(f)) return;
    this.pnoteProps.delete(f.path);
    const id = f.basename;
    if (this.files.get(id) === f) {
      if (!this.held.has(id)) this.retract(id); // the database's objects stay: the note is a copy of them
      this.files.delete(id); this.broken.delete(id);
      // a duplicate waiting behind it takes its place
      const d = this.duplicateIds.get(id); if (d) { const rest = d.filter(p => p !== f.path); this.duplicateIds.delete(id); for (const p of rest) { const g = this.app.vault.getAbstractFileByPath(p); if (g instanceof TFile) { this.addFile(g); this.ingest(g); } } }
    } else { const d = this.duplicateIds.get(id); if (d) { const rest = d.filter(p => p !== f.path); if (rest.length > 1) this.duplicateIds.set(id, rest); else this.duplicateIds.delete(id); } }
    this.version++;
  }
  onRename(f: TAbstractFile, oldPath: string) {
    const oldId = idOfPath(oldPath); this.pnoteProps.delete(oldPath);
    if (f instanceof TFile && (this.files.get(oldId)?.path === f.path || this.files.get(oldId) === f)) { if (oldId !== f.basename) { if (!this.held.has(oldId)) this.retract(oldId); this.files.delete(oldId); this.broken.delete(oldId); this.addFile(f); this.ingest(f); } }
    else this.onCreate(f);
    this.version++;
  }
  // ==== END GROUP: File events ====
  // ==== GROUP: Reading links ====
  // What: out and in edges, target(s), sources, navigate an end, every edge of a relationship
  // Kind: Queries (relationship engine)
  // Why grouped: readers ignore link notes whose main note (the From end) is missing
  outEdges(rel: RelName, id: string): Edge[] { const r = this.schema.relationships[rel], list = (this.outgoing.get(rel)?.get(id) || []).filter(e => !this.outsideName(e.to)); return r.storage.form === 'LinkNote' ? (this.exists(id) ? list : []) : list; }
  inEdges(rel: RelName, id: string): Edge[] { const r = this.schema.relationships[rel], list = (this.incoming.get(rel)?.get(id) || []).filter(e => !this.outsideName(e.from)); return r.storage.form === 'LinkNote' ? list.filter(e => this.exists(e.from) && this.exists(e.via)) : list.filter(e => this.exists(e.from)); }
  target(rel: RelName, id: string) { const e = this.outEdges(rel, id)[0]; return e && this.exists(e.to) ? e.to : null; }
  targets(rel: RelName, id: string) { return this.outEdges(rel, id).map(e => e.to).filter(t => this.exists(t)); }
  sources(rel: RelName, id: string) { return [...new Set(this.inEdges(rel, id).map(e => e.from))]; }
  navigate(rel: RelName, side: 'from' | 'to', id: string, many: string) {
    let ids: string[] = side === 'from' ? this.targets(rel, id) : this.sources(rel, id);
    // an ordered relationship (SubtaskOf: `order` on the part; TaskIn: `order` on the link note, one per parent)
    if (side === 'to' && this.schema.relationships[rel].ordering === 'on') {
      const onLink = this.schema.relationships[rel].storage.form === 'LinkNote', ord = new Map<string, number>();
      if (onLink) for (const e of this.inEdges(rel, id)) ord.set(e.from, typeof e.attributes?.order === 'number' ? e.attributes.order : NaN);
      const o = (x: string) => { const v = this.frontMatter(x)?.order, n = onLink ? ord.get(x) : typeof v === 'number' ? v : NaN; return n !== undefined && Number.isFinite(n) && n > 0 ? n : 1e9; }, c = (x: string) => textKey(this.frontMatter(x)?.created) || LAST;
      ids = [...ids].sort((a, b) => o(a) - o(b) || c(a).localeCompare(c(b)));
    }
    const objs = ids.map(x => this.obj(x)).filter(o => o !== null);
    return many === '0..n' ? objs : objs[0] || null;
  }
  allEdges(rel: RelName) { const out: Edge[] = []; for (const l of this.outgoing.get(rel)?.values() || []) out.push(...l); return out; }
  // ==== END GROUP: Reading links ====
}
// ==== GROUP: Row values ====
// What: a column's value in a note's properties; a row's extra properties
// Kind: Helpers (database)
// Why grouped: two converters used by the row readers
function valueOf(type: string, v: Row[string] | undefined): unknown {
  // checkbox true / false, lists from JSON, nothing for null (the reverse of NoteImport's `stored`)
  if (v === null || v === undefined) return undefined;
  if (type === 'checkbox') return Number(v) === 1;
  if (type === 'list' || type === 'aliases') return JSON.parse(String(v)) as unknown;
  if (type === 'number') return Number(v);
  return typeof v === 'string' ? v : String(v as number);
}
const extraOf = (row: Row): FrontMatter => { const v: unknown = JSON.parse(typeof row.extra === 'string' ? row.extra : '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v as FrontMatter : {}; };
// ==== END GROUP: Row values ====
