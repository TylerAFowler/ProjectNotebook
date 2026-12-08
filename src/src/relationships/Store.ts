// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// =====================================================================================================
// Step 2: the relationship engine. One Relationship description per schema entry (how many, kind, storage), two
// storage forms (Pointer: a property on the From side; LinkNote: one small note per link in Links/), and an in-memory
// index per relationship, built from Obsidian's metadata cache at start and kept up to date on change events.
// Everything is keyed by ID (= the file's basename), so a folder never matters.
// =====================================================================================================
import { parseYaml, TFile } from 'obsidian';
import type { App, TAbstractFile } from 'obsidian';
import type { RelName, ObjectName } from '../schema/schema-types';
import { LAST } from '../shared/constants';
import { keysOf } from '../shared/util';
import type { Host } from '../Host';
import { typeFits, linkParts, textKey } from '../objects/propertyValues';
import type { FrontMatter } from '../objects/propertyValues';
import { Obj, buildAccessors } from '../schema/Obj';
import type { Schema } from '../schema/Schema';
import type { Edge, Resolved } from './types';

// a note named by an ID whose properties cannot be read (broken YAML, or no property block): known by its ID, read
// from and written to by nothing (step 4c). `line` is the line in the file (the opening --- is line 1)
export interface Broken { line: number | null; message: string }
// a property holding a value of the wrong type for the schema
export interface BadProperty { prop: string; type: string; value: unknown }
// why a note's text gives no properties, or null when they can be read (Obsidian's own parser, public parseYaml)
export function brokenReason(text: string): Broken | null {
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

export class Store {
  plugin: Host; app: App; schema: Schema;
  files = new Map<string, TFile>();       // id -> TFile (every Markdown file by basename)
  duplicateIds = new Map<string, string[]>();   // id -> [paths] when two files share a basename (C-unique-id)
  outgoing = new Map<RelName, Map<string, Edge[]>>(); incoming = new Map<RelName, Map<string, Edge[]>>(); // rel -> Map(id -> Edge[])
  contrib = new Map<string, Edge[]>();    // contributor id (the note holding the pointer, or the link note) -> Edge[]
  version = 0;                                  // bumped on every change; derived values are memoised per version
  memoMap = new Map<string, unknown>(); memoV = -1;
  classes: Partial<Record<ObjectName, typeof Obj>>;
  stats = { builds: 0, buildMs: 0, ingests: 0 };
  broken = new Map<string, Broken>();     // id -> why its properties cannot be read
  checking = new Set<string>();           // ids whose text is being read to tell why they have no properties
  byPrefix = new Map<string, ObjectName | 'Link'>(); // ID prefix (without the dash) -> object name
  constructor(plugin: Host, schema: Schema) {
    this.plugin = plugin; this.app = plugin.app; this.schema = schema;
    for (const rn of keysOf(schema.relationships)) { this.outgoing.set(rn, new Map()); this.incoming.set(rn, new Map()); }
    for (const n of keysOf(schema.objects)) this.byPrefix.set(schema.objects[n].prefix.replace(/-$/, ''), n);
    this.byPrefix.set(schema.linkNotes.id_prefix.replace(/-$/, ''), 'Link');
    this.classes = buildAccessors(schema);
  }
  // ---------- basics ----------
  file(id: string | null | undefined) { return id ? this.files.get(id) || null : null; }
  exists(id: string | null | undefined): id is string { return !!id && this.files.has(id); }
  frontMatter(id: string | null | undefined): FrontMatter | undefined { const f = this.file(id); return f ? this.app.metadataCache.getFileCache(f)?.frontmatter : undefined; }
  // a note's type: its `type`; when that cannot be read (broken YAML, `type` not text), the one its ID gives
  nameOf(id: string | null | undefined): ObjectName | null {
    if (!id) return null; const fm = this.frontMatter(id);
    if (fm && typeof fm.type === 'string') return this.schema.nameOfType(fm.type);
    return (fm || this.broken.has(id)) && this.exists(id) ? this.prefixName(id) : null;
  }
  prefixName(id: string): ObjectName | null { if (!this.schema.idRe.test(id)) return null; const n = this.byPrefix.get(id.split('-')[0]!); return n && n !== 'Link' ? n : null; }
  isLinkNote(id: string) { const t = this.frontMatter(id)?.type; return t === this.schema.linkNotes.note_type || (t === undefined && this.broken.has(id) && this.byPrefix.get(id.split('-')[0]!) === 'Link'); }
  // ---------- property errors (C-property-type) ----------
  // the properties the schema defines for a note, with their types: its attributes, title, aliases, created and
  // type, its pointers and their link attributes; a link note's rel, from, to and its relationship's link attributes
  propTypes(id: string): Map<string, string> { return this.propTypesFor(this.frontMatter(id), this.nameOf(id)); }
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
    return this.memo('badProps', id, () => { const fm = this.frontMatter(id); if (!fm) return []; const out: BadProperty[] = []; for (const [k, t] of this.propTypes(id)) if (!typeFits(t, fm[k])) out.push({ prop: k, type: t, value: fm[k] }); return out; });
  }
  isBad(id: string | null | undefined, prop: string) { return this.badProps(id).some(b => b.prop === prop); }
  hasError(id: string | null | undefined) { return !!id && (this.broken.has(id) || this.badProps(id).length > 0); }
  // a note named by an ID with no properties in Obsidian's index: read its text to tell why (async; redraws when known)
  checkBroken(f: TFile) {
    const id = f.basename; if (this.checking.has(id)) return; this.checking.add(id);
    void this.app.vault.cachedRead(f).then(text => {
      this.checking.delete(id);
      if (this.files.get(id) !== f || this.app.metadataCache.getFileCache(f)?.frontmatter) { if (this.broken.delete(id)) { this.version++; this.plugin.bump(); } return; }
      const b = brokenReason(text), cur = this.broken.get(id);
      if (JSON.stringify(b) === JSON.stringify(cur ?? null)) return;
      if (b) this.broken.set(id, b); else this.broken.delete(id);
      this.version++; this.plugin.bump();
    }, () => { this.checking.delete(id); });
  }
  ofName(name: string) { const out: string[] = []; for (const [id] of this.files) if (this.nameOf(id) === name) out.push(id); return out; }
  obj(id: string) { const n = this.nameOf(id); if (!n || !this.exists(id)) return null; return new (this.classes[n] || Obj)(this, id); }
  memo<T>(name: string, key: string, fn: () => T): T {
    if (this.memoV !== this.version) { this.memoMap = new Map(); this.memoV = this.version; }
    const k = name + '|' + key; if (this.memoMap.has(k)) return this.memoMap.get(k) as T;
    const val = fn(); this.memoMap.set(k, val); return val;
  }
  // a link value -> { to: id | null, text } (an ID-shaped target is taken as is; a typed title is resolved by Obsidian)
  resolve(value: unknown, sourcePath?: string): Resolved | null {
    const p = linkParts(value); if (!p) return null; if (p.bad) return { to: null, text: p.text, bad: true };
    const base = p.target.split('/').pop()!.replace(/\.md$/, '');
    if (this.schema.idRe.test(base)) return { to: base, text: p.text };
    const f = this.app.metadataCache.getFirstLinkpathDest(p.target, sourcePath || '');
    return { to: f ? f.basename : null, text: p.text, typed: true };
  }
  // ---------- what a note contributes, worked out from its properties (used by the index AND by the overlay view of a
  // transaction, so both read the same way) ----------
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
  // ---------- building and keeping up to date ----------
  build() {
    const t0 = performance.now();
    this.files.clear(); this.duplicateIds.clear(); this.contrib.clear(); this.broken.clear();
    for (const m of this.outgoing.values()) m.clear(); for (const m of this.incoming.values()) m.clear();
    for (const f of this.app.vault.getMarkdownFiles()) this.addFile(f);
    for (const f of this.app.vault.getMarkdownFiles()) this.ingest(f);
    this.version++; this.stats.builds++; this.stats.buildMs = Math.round(performance.now() - t0);
  }
  addFile(f: TFile) {
    const id = f.basename, cur = this.files.get(id);
    if (cur && cur.path !== f.path) { const d = this.duplicateIds.get(id) || [cur.path]; if (!d.includes(f.path)) d.push(f.path); this.duplicateIds.set(id, d); return; }
    this.files.set(id, f);
  }
  ingest(f: TAbstractFile) {
    if (!(f instanceof TFile) || f.extension !== 'md') return;
    const id = f.basename; if (this.files.get(id) !== f) return;
    this.retract(id);
    const fm = this.app.metadataCache.getFileCache(f)?.frontmatter;
    if (fm) this.broken.delete(id); else if (this.schema.idRe.test(id)) this.checkBroken(f);
    const edges = this.edgesOfFrontMatter(id, fm, f.path);
    if (!edges.length) return;
    this.contrib.set(id, edges);
    for (const e of edges) {
      const o = this.outgoing.get(e.relationship), i = this.incoming.get(e.relationship); if (!o) continue;
      const ol = o.get(e.from) || []; ol.push(e); o.set(e.from, ol);
      if (e.to && i) { const il = i.get(e.to) || []; il.push(e); i.set(e.to, il); }
    }
    this.stats.ingests++;
  }
  retract(id: string) {
    const old = this.contrib.get(id); if (!old) return;
    for (const e of old) {
      const o = this.outgoing.get(e.relationship)?.get(e.from); if (o) { const k = o.indexOf(e); if (k >= 0) o.splice(k, 1); if (!o.length) this.outgoing.get(e.relationship)?.delete(e.from); }
      if (e.to) { const i = this.incoming.get(e.relationship)?.get(e.to); if (i) { const k = i.indexOf(e); if (k >= 0) i.splice(k, 1); if (!i.length) this.incoming.get(e.relationship)?.delete(e.to); } }
    }
    this.contrib.delete(id);
  }
  onChanged(f: TAbstractFile) { if (!(f instanceof TFile) || f.extension !== 'md') return; if (!this.files.has(f.basename)) this.addFile(f); this.ingest(f); this.version++; }
  onCreate(f: TAbstractFile) { if (!(f instanceof TFile) || f.extension !== 'md') return; this.addFile(f); this.ingest(f); this.version++; }
  onDelete(f: TAbstractFile) {
    if (!(f instanceof TFile) || f.extension !== 'md') return;
    const id = f.basename;
    if (this.files.get(id) === f) {
      this.retract(id); this.files.delete(id); this.broken.delete(id);
      // a duplicate waiting behind it takes its place
      const d = this.duplicateIds.get(id); if (d) { const rest = d.filter(p => p !== f.path); this.duplicateIds.delete(id); for (const p of rest) { const g = this.app.vault.getAbstractFileByPath(p); if (g instanceof TFile) { this.addFile(g); this.ingest(g); } } }
    } else { const d = this.duplicateIds.get(id); if (d) { const rest = d.filter(p => p !== f.path); if (rest.length > 1) this.duplicateIds.set(id, rest); else this.duplicateIds.delete(id); } }
    this.version++;
  }
  onRename(f: TAbstractFile, oldPath: string) {
    const oldId = oldPath.split('/').pop()!.replace(/\.md$/, '');
    if (f instanceof TFile && (this.files.get(oldId)?.path === f.path || this.files.get(oldId) === f)) { if (oldId !== f.basename) { this.retract(oldId); this.files.delete(oldId); this.broken.delete(oldId); this.addFile(f); this.ingest(f); } }
    else this.onCreate(f);
    this.version++;
  }
  // ---------- reading (readers ignore link notes whose main note, the From end, is missing) ----------
  outEdges(rel: RelName, id: string): Edge[] { const r = this.schema.relationships[rel], list = this.outgoing.get(rel)?.get(id) || []; return r.storage.form === 'LinkNote' ? (this.exists(id) ? list : []) : list; }
  inEdges(rel: RelName, id: string): Edge[] { const r = this.schema.relationships[rel], list = this.incoming.get(rel)?.get(id) || []; return r.storage.form === 'LinkNote' ? list.filter(e => this.exists(e.from) && this.exists(e.via)) : list.filter(e => this.exists(e.from)); }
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
}
