// @ts-nocheck (not typed yet: TypeScript conversion steps 2-3 remove this line as each part is typed)
// =====================================================================================================
// Step 2: the relationship engine. One Relationship description per schema entry (how many, kind, storage), two
// storage forms (Pointer: a property on the From side; LinkNote: one small note per link in Links/), and an in-memory
// index per relationship, built from Obsidian's metadata cache at start and kept up to date on change events.
// Everything is keyed by ID (= the file's basename), so a folder never matters.
// =====================================================================================================
import { TFile } from 'obsidian';
import { linkParts } from './00-head';

export class Store {
  constructor(P, schema) {
    this.P = P; this.app = P.app; this.schema = schema;
    this.files = new Map();     // id -> TFile (every Markdown file by basename)
    this.dupIds = new Map();    // id -> [paths] when two files share a basename (C-unique-id)
    this.out = new Map(); this.inn = new Map(); // rel -> Map(id -> Edge[])
    for (const rn of Object.keys(schema.relationships)) { this.out.set(rn, new Map()); this.inn.set(rn, new Map()); }
    this.contrib = new Map();   // contributor id (the note holding the pointer, or the link note) -> Edge[]
    this.v = 0;                 // bumped on every change; derived values are memoised per version
    this.memoMap = new Map(); this.memoV = -1;
    this.classes = buildAccessors(this, schema);
    this.stats = { builds: 0, buildMs: 0, ingests: 0 };
  }
  // ---------- basics ----------
  file(id) { return id ? this.files.get(id) || null : null; }
  exists(id) { return !!id && this.files.has(id); }
  fm(id) { const f = this.file(id); return f ? this.app.metadataCache.getFileCache(f)?.frontmatter : undefined; }
  nameOf(id) { const t = this.fm(id)?.type; return t ? this.schema.nameOfType(t) : null; }
  isLinkNote(id) { return this.fm(id)?.type === this.schema.linkNotes.note_type; }
  ofName(name) { const out = []; for (const [id] of this.files) if (this.nameOf(id) === name) out.push(id); return out; }
  obj(id) { const n = this.nameOf(id); if (!n || !this.exists(id)) return null; return new (this.classes[n] || Obj)(this, id); }
  memo(name, key, fn) {
    if (this.memoV !== this.v) { this.memoMap = new Map(); this.memoV = this.v; }
    const k = name + '|' + key; if (this.memoMap.has(k)) return this.memoMap.get(k);
    const val = fn(); this.memoMap.set(k, val); return val;
  }
  // a link value -> { to: id | null, text } (an ID-shaped target is taken as is; a typed title is resolved by Obsidian)
  resolve(value, sourcePath) {
    const p = linkParts(value); if (!p) return null; if (p.bad) return { to: null, text: p.text, bad: true };
    const base = p.target.split('/').pop().replace(/\.md$/, '');
    if (this.schema.idRe.test(base)) return { to: base, text: p.text };
    const f = this.app.metadataCache.getFirstLinkpathDest(p.target, sourcePath || '');
    return { to: f ? f.basename : null, text: p.text, typed: true };
  }
  // ---------- what a note contributes, worked out from its properties (used by the index AND by the overlay view of a
  // transaction, so both read the same way) ----------
  edgesOfFm(id, fm, sourcePath) {
    if (!fm) return [];
    const S = this.schema, out = [];
    if (fm.type === S.linkNotes.note_type) {
      const r = S.relationships[fm.rel]; if (!r || r.storage.form !== 'LinkNote') return [];
      const a = this.resolve(fm.from, sourcePath), b = this.resolve(fm.to, sourcePath);
      if (!a || !a.to) return [];
      const attrs = {}; for (const la of r.link_attributes) if (fm[la.name] !== undefined) attrs[la.name] = fm[la.name];
      out.push({ rel: fm.rel, from: a.to, to: b?.to || null, text: b?.text || '', via: id, attrs });
      return out;
    }
    const name = S.nameOfType(fm.type); if (!name) return [];
    for (const r of S.pointersOf.get(name) || []) {
      const v = fm[r.storage.property]; if (v === undefined || v === null || v === '') continue;
      const t = this.resolve(v, sourcePath); if (!t) continue;
      const attrs = {}; for (const la of r.link_attributes) if (fm[la.name] !== undefined) attrs[la.name] = fm[la.name];
      out.push({ rel: r.name, from: id, to: t.to, text: t.text, via: null, attrs, bad: !!t.bad });
    }
    return out;
  }
  // ---------- building and keeping up to date ----------
  build() {
    const t0 = performance.now();
    this.files.clear(); this.dupIds.clear(); this.contrib.clear();
    for (const m of this.out.values()) m.clear(); for (const m of this.inn.values()) m.clear();
    for (const f of this.app.vault.getMarkdownFiles()) this.addFile(f);
    for (const f of this.app.vault.getMarkdownFiles()) this.ingest(f);
    this.v++; this.stats.builds++; this.stats.buildMs = Math.round(performance.now() - t0);
  }
  addFile(f) {
    const id = f.basename, cur = this.files.get(id);
    if (cur && cur.path !== f.path) { const d = this.dupIds.get(id) || [cur.path]; if (!d.includes(f.path)) d.push(f.path); this.dupIds.set(id, d); return; }
    this.files.set(id, f);
  }
  ingest(f) {
    if (!(f instanceof TFile) || f.extension !== 'md') return;
    const id = f.basename; if (this.files.get(id) !== f) return;
    this.retract(id);
    const edges = this.edgesOfFm(id, this.app.metadataCache.getFileCache(f)?.frontmatter, f.path);
    if (!edges.length) return;
    this.contrib.set(id, edges);
    for (const e of edges) {
      const o = this.out.get(e.rel), i = this.inn.get(e.rel); if (!o) continue;
      if (!o.has(e.from)) o.set(e.from, []); o.get(e.from).push(e);
      if (e.to) { if (!i.has(e.to)) i.set(e.to, []); i.get(e.to).push(e); }
    }
    this.stats.ingests++;
  }
  retract(id) {
    const old = this.contrib.get(id); if (!old) return;
    for (const e of old) {
      const o = this.out.get(e.rel)?.get(e.from); if (o) { const k = o.indexOf(e); if (k >= 0) o.splice(k, 1); if (!o.length) this.out.get(e.rel).delete(e.from); }
      if (e.to) { const i = this.inn.get(e.rel)?.get(e.to); if (i) { const k = i.indexOf(e); if (k >= 0) i.splice(k, 1); if (!i.length) this.inn.get(e.rel).delete(e.to); } }
    }
    this.contrib.delete(id);
  }
  onChanged(f) { if (!(f instanceof TFile) || f.extension !== 'md') return; if (!this.files.has(f.basename)) this.addFile(f); this.ingest(f); this.v++; }
  onCreate(f) { if (!(f instanceof TFile) || f.extension !== 'md') return; this.addFile(f); this.ingest(f); this.v++; }
  onDelete(f) {
    if (!(f instanceof TFile) || f.extension !== 'md') return;
    const id = f.basename;
    if (this.files.get(id) === f) {
      this.retract(id); this.files.delete(id);
      // a duplicate waiting behind it takes its place
      const d = this.dupIds.get(id); if (d) { const rest = d.filter(p => p !== f.path); this.dupIds.delete(id); for (const p of rest) { const g = this.app.vault.getAbstractFileByPath(p); if (g instanceof TFile) { this.addFile(g); this.ingest(g); } } }
    } else { const d = this.dupIds.get(id); if (d) { const rest = d.filter(p => p !== f.path); if (rest.length > 1) this.dupIds.set(id, rest); else this.dupIds.delete(id); } }
    this.v++;
  }
  onRename(f, oldPath) {
    const oldId = oldPath.split('/').pop().replace(/\.md$/, '');
    if (this.files.get(oldId)?.path === f.path || this.files.get(oldId) === f) { if (oldId !== f.basename) { this.retract(oldId); this.files.delete(oldId); this.addFile(f); this.ingest(f); } }
    else this.onCreate(f);
    this.v++;
  }
  // ---------- reading (readers ignore link notes whose main note, the From end, is missing) ----------
  outEdges(rel, id) { const r = this.schema.relationships[rel], list = this.out.get(rel)?.get(id) || []; return r.storage.form === 'LinkNote' ? (this.exists(id) ? list : []) : list; }
  inEdges(rel, id) { const r = this.schema.relationships[rel], list = this.inn.get(rel)?.get(id) || []; return r.storage.form === 'LinkNote' ? list.filter(e => this.exists(e.from) && this.exists(e.via)) : list.filter(e => this.exists(e.from)); }
  target(rel, id) { const e = this.outEdges(rel, id)[0]; return e && this.exists(e.to) ? e.to : null; }
  targets(rel, id) { return this.outEdges(rel, id).map(e => e.to).filter(t => this.exists(t)); }
  sources(rel, id) { return [...new Set(this.inEdges(rel, id).map(e => e.from))]; }
  nav(rel, side, id, many) {
    let ids = side === 'from' ? this.targets(rel, id) : this.sources(rel, id);
    // an ordered relationship (SubtaskOf: `order` on the part; TaskIn: `order` on the link note, one per parent)
    if (side === 'to' && this.schema.relationships[rel].ordering === 'on') {
      const onLink = this.schema.relationships[rel].storage.form === 'LinkNote', ord = new Map();
      if (onLink) for (const e of this.inEdges(rel, id)) ord.set(e.from, Number(e.attrs?.order));
      const o = x => { const n = onLink ? ord.get(x) : Number(this.fm(x)?.order); return Number.isFinite(n) && n > 0 ? n : 1e9; }, c = x => String(this.fm(x)?.created || '');
      ids = [...ids].sort((a, b) => o(a) - o(b) || c(a).localeCompare(c(b)));
    }
    const objs = ids.map(x => this.obj(x)).filter(Boolean);
    return many === '0..n' ? objs : objs[0] || null;
  }
  allEdges(rel) { const out = []; for (const l of this.out.get(rel)?.values() || []) out.push(...l); return out; }
}

// Thin object classes over Obsidian's live metadata (no copies). Accessors are generated from the schema: each
// relationship end gives its type a getter named after the end (`task.parent`, `task.owners`, `area.projects`), and
// each attribute a getter in camelCase (`task.doneDate`).
class Obj {
  constructor(S, id) { this.S = S; this.id = id; }
  get file() { return this.S.file(this.id); }
  get fm() { return this.S.fm(this.id) || {}; }
  get name() { return this.S.nameOf(this.id); }
  get title() { const t = this.fm.title; return t != null && String(t).trim() ? String(t) : this.id; }
  toString() { return `${this.name}(${this.id})`; }
}
function buildAccessors(S, schema) {
  const classes = {};
  const camel = s => s.replace(/_([a-z])/g, (a, c) => c.toUpperCase());
  for (const [name, o] of Object.entries(schema.objects)) {
    const cls = class extends Obj {}; Object.defineProperty(cls, 'name', { value: name });
    const def = (prop, get) => { if (!Object.getOwnPropertyDescriptor(cls.prototype, prop)) Object.defineProperty(cls.prototype, prop, { get, configurable: true }); };
    for (const [rn, r] of Object.entries(schema.relationships)) {
      if (r.storage.form === 'ObsidianIndex') continue;
      if (r.from.types.includes(name)) def(r.from.name, function () { return this.S.nav(rn, 'from', this.id, r.from.many); });
      if (r.to.types.includes(name)) def(r.to.name, function () { return this.S.nav(rn, 'to', this.id, r.to.many); });
    }
    for (const a of o.attributes) def(camel(a.name), function () { return this.fm[a.name]; });
    classes[name] = cls;
  }
  return classes;
}
