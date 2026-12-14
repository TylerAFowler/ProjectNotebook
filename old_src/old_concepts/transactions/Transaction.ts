// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// A transaction: the change set an action collects, checked against the rules before anything is written.
import { normalizePath, TFile } from 'obsidian';
import type { ObjectName, PropsOf, PropName, Props, RelName } from '../../schema/schema-types';
import { moment, nowStamp } from '../../shared/dates';
import { entriesOf } from '../../shared/util';
import type { Host } from '../../Host';
import { titleText } from '../../Concept/propertyValues';
import type { FrontMatter } from '../../Concept/propertyValues';
import type { Store } from '../../relationships/Store';
import { TransactionView } from './TransactionView';
import type { TransactionOptions, Change, FrontMatterOperation, BodyOperation } from './types';

// ==== GROUP: Helper ====
// What: an empty value
// Kind: Helpers
// Why grouped: one helper
const blank = (v: unknown) => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length);
// ==== END GROUP: Helper ====

export class Transaction {
  // every write the app makes goes through one: the action collects a change set (create, set a property, edit the
  // body, attach, detach, trash); it is checked against the constraints on an overlay view of the vault before any
  // write; expectations about to break are asked about (forms only); then the TransactionManager writes the rows and
  // the Undo history in one SQLite transaction, then the notes (link notes first and the main note last for creates;
  // the main note first for deletes). A note the system trash refuses fails the action; a rollback that cannot trash a
  // note the action made moves it to .project-notebook/not-removed/
  // ==== GROUP: State and constructor ====
  // What: the change set, exceptions, notes
  // Kind: State
  // Why grouped: what a transaction carries
  plugin: Host; store: Store; title: string; options: TransactionOptions;
  changes = new Map<string, Change>();
  handled = new Map<string, Set<string>>(); // ruleId -> ids the action already asked about (no generic dialog for them)
  exceptions: [string, string][] = [];      // [ruleId, id] to record as exceptions when committed
  notes: string[] = [];                      // what happened, for the notice / log
  constructor(plugin: Host, title: string, opts: TransactionOptions = {}) {
    this.plugin = plugin; this.store = plugin.store; this.title = title; this.options = opts;
  }
  // ==== END GROUP: State and constructor ====
  // ==== GROUP: Building the change set ====
  // What: new IDs, a note's change, create, a fixed page, property and body edits, trash, the title it leaves
  // Kind: Operations (change set)
  // Why grouped: everything an action adds to a transaction for its notes
  newId(name: ObjectName | 'Link') {
    const pre = name === 'Link' ? this.store.schema.linkNotes.id_prefix : this.store.schema.objects[name].prefix, stamp = moment().format('YYYYMMDD-HHmmss');
    for (;;) { const id = `${pre}${stamp}-${Math.random().toString(36).slice(2, 5).padEnd(3, '0')}`; if (!this.store.exists(id) && !this.plugin.trash.has(id) && !this.changes.has(id)) return id; }
  }
  change(id: string): Change {
    let c = this.changes.get(id); if (c) return c;
    // a note with no file (a closed working copy) is changed in the database; its file path is where it would be
    if (!this.store.file(id) && !this.store.held.has(id)) throw new Error(`No note with the ID ${id}`);
    c = { id, path: this.store.pathOf(id), kind: 'modify', link: this.store.isLinkNote(id), frontMatterOperations: [], bodyOps: [] }; this.changes.set(id, c); return c;
  }
  create<N extends ObjectName>(name: N, title: string, props: Partial<PropsOf[N]> = {}, body = '') {
    // a note made by this transaction. `name` is a schema object name; frontMatter holds its attributes; body its text
    // (no `# Title` line: the title is only the property)
    const o = this.store.schema.objects[name], id = this.newId(name);
    const fm: FrontMatter = { type: o.type, title, aliases: [title], created: nowStamp(), ...props };
    for (const k of Object.keys(fm)) if (fm[k] === undefined || fm[k] === null || fm[k] === '' || (Array.isArray(fm[k]) && !fm[k].length && k !== 'aliases')) delete fm[k];
    this.changes.set(id, { id, path: this.store.pathOf(id), kind: 'create', link: false, name, frontMatter: fm, body, frontMatterOperations: [], bodyOps: [] });
    return id;
  }
  createAt(path: string, fm: FrontMatter, body: string) {
    // a note at a fixed path (the fixed pages): its basename is its ID
    const id = path.split('/').pop()!.replace(/\.(md|pnote)$/, '');
    this.changes.set(id, { id, path: normalizePath(path), kind: 'create', link: false, frontMatter: fm, body, frontMatterOperations: [], bodyOps: [] });
    return id;
  }
  editFrontMatter(id: string, fn: FrontMatterOperation) {
    // a property edit as a function (relinking: every value of the note)
    const c = this.changes.get(id) || this.change(id); if (c.kind === 'create') fn(c.frontMatter); else if (c.kind === 'modify') { c.frontMatterOperations.push(fn); c.maintenance = false; }
  }
  maintain(id: string): { editFrontMatter(i: string, fn: FrontMatterOperation): void; body(i: string, fn: BodyOperation): void } {
    // edits that only keep links right (a deleted person's name): allowed on archived notes (C-archived-read-only). Any
    // other edit to the same note in the transaction makes it a content change
    const c = this.changes.get(id) || this.change(id); if (c.kind !== 'modify') return this;
    if (c.maintenance !== false && !c.frontMatterOperations.length && !c.bodyOps.length) c.maintenance = true;
    return { editFrontMatter: (i, fn) => { c.frontMatterOperations.push(fn); }, body: (i, fn) => { c.bodyOps.push(fn); } };
  }
  touchPath(path: string) {
    // any file by path (a page, a note the user made): only property and body edits
    const f = this.plugin.app.vault.getAbstractFileByPath(path); if (!(f instanceof TFile)) throw new Error('No file ' + path); return this.change(f.basename);
  }
  set<K extends PropName>(id: string, key: K, value: Props[K] | null | undefined) {
    // a property; an empty value (undefined, null, '', []) removes it
    this.setProp(id, key, value);
  }
  setProp(id: string, key: string, value: unknown) {
    // the same for a property named by the schema at run time (a pointer, a link attribute)
    const c = this.changes.get(id) || this.change(id);
    if (c.kind === 'trash') return;
    if (c.kind === 'create') { if (blank(value)) delete c.frontMatter[key]; else c.frontMatter[key] = value; return; }
    c.frontMatterOperations.push(m => { if (blank(value)) delete m[key]; else m[key] = value; }); c.maintenance = false;
  }
  setMany(id: string, obj: Partial<Props>) { for (const [k, v] of entriesOf(obj)) this.setProp(id, k, v); }
  body(id: string, fn: BodyOperation) { const c = this.changes.get(id) || this.change(id); if (c.kind === 'create') c.body = fn(c.body); else if (c.kind === 'modify') { c.bodyOps.push(fn); c.maintenance = false; } }
  trash(id: string) {
    const c = this.changes.get(id);
    if (c?.kind === 'create') { this.changes.delete(id); return; }
    if (!this.store.file(id) && !this.store.held.has(id)) return;
    this.changes.set(id, { id, path: this.store.pathOf(id), kind: 'trash', link: this.store.isLinkNote(id), frontMatterOperations: [], bodyOps: [] });
  }
  titleOf(id: string): string {
    // the title as this transaction leaves it
    const c = this.changes.get(id); if (c?.kind === 'create') return titleText(c.frontMatter.title, id); return titleText(c?.newTitle ?? this.store.frontMatter(id)?.title, id);
  }
  link(id: string) { return `[[${id}]]`; }
  // ==== END GROUP: Building the change set ====
  // ==== GROUP: Relationships ====
  // What: attach, detach, link notes, link attributes, every link note of an object
  // Kind: Operations (change set: links)
  // Why grouped: everything an action adds for its links
  attach(rel: RelName, from: string, to: string, attrs: Partial<Props> = {}) {
    const r = this.store.schema.relationships[rel];
    if (r.storage.form === 'Pointer') { this.setProp(from, r.storage.property!, this.link(to)); for (const [k, v] of entriesOf(attrs)) this.setProp(from, k, v); return; }
    if (r.storage.form !== 'LinkNote') throw new Error(`${rel} is read-only`);
    if (this.linkNotes(rel, from, to).length) { for (const [k, v] of entriesOf(attrs)) this.setLinkAttributeProperty(rel, from, to, k, v); return; } // already linked: never a second link note
    const id = this.newId('Link');
    const fm: FrontMatter = { type: this.store.schema.linkNotes.note_type, rel, from: this.link(from), to: this.link(to), created: nowStamp(), ...attrs };
    this.changes.set(id, { id, path: this.store.pathOf(id), kind: 'create', link: true, frontMatter: fm, body: '', frontMatterOperations: [], bodyOps: [] });
  }
  detach(rel: RelName, from: string, to?: string | null) {
    const r = this.store.schema.relationships[rel];
    if (r.storage.form === 'Pointer') { const prop = r.storage.property!, cur = this.post(from)?.[prop]; if (to && this.store.outEdges(rel, from)[0]?.to !== to && cur && this.store.resolve(cur)?.to !== to) return; this.setProp(from, prop, undefined); for (const la of r.link_attributes) this.setProp(from, la.name, undefined); return; }
    for (const lid of this.linkNotes(rel, from, to)) this.trash(lid);
  }
  linkNotes(rel: RelName, from: string, to?: string | null) {
    // link notes (existing and made in this transaction) for rel from -> to (to null = any)
    const out: string[] = [];
    for (const e of this.store.outgoing.get(rel)?.get(from) || []) if (e.via && (to == null || e.to === to) && this.changes.get(e.via)?.kind !== 'trash') out.push(e.via);
    for (const c of this.changes.values()) if (c.kind === 'create' && c.link && c.frontMatter.rel === rel) { const a = this.store.resolve(c.frontMatter.from)?.to, b = this.store.resolve(c.frontMatter.to)?.to; if (a === from && (to == null || b === to)) out.push(c.id); }
    return out;
  }
  setLinkAttribute<K extends PropName>(rel: RelName, from: string, to: string | null | undefined, key: K, value: Props[K] | null | undefined) { this.setLinkAttributeProperty(rel, from, to, key, value); }
  setLinkAttributeProperty(rel: RelName, from: string, to: string | null | undefined, key: string, value: unknown) {
    const r = this.store.schema.relationships[rel];
    if (r.storage.form === 'Pointer') { this.setProp(from, key, value); return; }
    for (const lid of this.linkNotes(rel, from, to)) this.setProp(lid, key, value);
  }
  detachAllLinkNotes(id: string, all = false) {
    // Delete = Detach everything + remove. Its own link notes (it is the From end) always go. Link notes pointing at it
    // go for Aggregation (a project loses a deleted area); for an Association they stay, so the other side shows
    // "(deleted)" with Restore, unless `all` (a person deleted with "Delete anyway": the link notes about them go too)
    for (const [rel, r] of this.store.schema.linkRels) {
      for (const e of this.store.outgoing.get(rel)?.get(id) || []) if (e.via) this.trash(e.via);
      if (all || r.kind !== 'Association') for (const e of this.store.incoming.get(rel)?.get(id) || []) if (e.via) this.trash(e.via);
    }
  }
  // ==== END GROUP: Relationships ====
  // ==== GROUP: The state it leaves (overlay) ====
  // What: a note's properties after it, whether a note exists after it, its view, empty or not
  // Kind: Queries (overlay)
  // Why grouped: what rules read about the transaction's result
  post(id: string | null | undefined): FrontMatter | null | undefined {
    if (!id) return undefined;
    const c = this.changes.get(id);
    if (!c) return this.store.frontMatter(id);
    if (c.kind === 'trash') return null;
    if (c.kind === 'create') return c.frontMatter;
    if (!c._post || c._postN !== c.frontMatterOperations.length) { const m = JSON.parse(JSON.stringify(this.store.writeBase(id) || {})); for (const fn of c.frontMatterOperations) fn(m); c._post = m; c._postN = c.frontMatterOperations.length; }
    return c._post;
  }
  exists(id: string | null | undefined): boolean { if (!id) return false; const c = this.changes.get(id); if (c) return c.kind !== 'trash'; return this.store.exists(id); }
  view() { return new TransactionView(this); }
  isEmpty() { return ![...this.changes.values()].some(c => c.kind !== 'modify' || c.frontMatterOperations.length || c.bodyOps.length); }
  // ==== END GROUP: The state it leaves (overlay) ====
}
