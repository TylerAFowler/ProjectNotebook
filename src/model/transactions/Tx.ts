// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// =====================================================================================================
// Step 3: transactions. Every write the app makes goes through one: the action collects a change set (create, set a
// property, edit the body, attach, detach, trash); the change set is checked against the constraints on an overlay
// view of the vault BEFORE any write; expectations that are about to break are asked about (forms only); then a
// journal is written to the local state folder and the steps are carried out in the commit order (link notes first,
// the main note last for creates; the main note first for deletes). Each step's state before is journaled before it
// runs and its state after right after it. A failure rolls the done steps back; a journal left open by a crash is
// rolled back at the next start. Finished journals are the Undo history (step 4). A note the system trash refuses
// (Obsidian 1.15.1: trashFile resolves to false and leaves it) fails the action; a rollback that cannot trash a note
// the action made moves it to .project-notebook/not-removed/ instead (the user, 5 Dec 2026).
// =====================================================================================================
import { normalizePath, TFile } from 'obsidian';
import type { ObjectName, PropsOf, PropName, Props, RelName } from '../../schema-types';
import { moment, nowStamp } from '../../shared/dates';
import { entriesOf } from '../../shared/util';
import type { Host } from '../Host';
import { titleText } from '../properties';
import type { Fm } from '../properties';
import type { Store } from '../store/Store';
import { TxView } from './TxView';
import type { TxOpts, Change, FmOp, BodyOp } from './types';

const blank = (v: unknown) => v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length);

export class Tx {
  P: Host; S: Store; title: string; opts: TxOpts;
  changes = new Map<string, Change>();
  handled = new Map<string, Set<string>>(); // ruleId -> ids the action already asked about (no generic dialog for them)
  exceptions: [string, string][] = [];      // [ruleId, id] to record as exceptions when committed
  notes: string[] = [];                      // what happened, for the notice / log
  constructor(P: Host, title: string, opts: TxOpts = {}) {
    this.P = P; this.S = P.store; this.title = title; this.opts = opts;
  }
  // ---------- building the change set ----------
  newId(name: ObjectName | 'Link') {
    const pre = name === 'Link' ? this.S.schema.linkNotes.id_prefix : this.S.schema.objects[name].prefix, stamp = moment().format('YYYYMMDD-HHmmss');
    for (;;) { const id = `${pre}${stamp}-${Math.random().toString(36).slice(2, 5).padEnd(3, '0')}`; if (!this.S.exists(id) && !this.P.trash.has(id) && !this.changes.has(id)) return id; }
  }
  change(id: string): Change {
    let c = this.changes.get(id); if (c) return c;
    const f = this.S.file(id); if (!f) throw new Error(`No note with the ID ${id}`);
    c = { id, path: f.path, kind: 'modify', link: this.S.isLinkNote(id), fmOps: [], bodyOps: [] }; this.changes.set(id, c); return c;
  }
  // a note made by this transaction. `name` is a schema object name; fm holds its attributes; body the text below `# Title`
  create<N extends ObjectName>(name: N, title: string, props: Partial<PropsOf[N]> = {}, body = '') {
    const o = this.S.schema.objects[name], id = this.newId(name);
    const fm: Fm = { type: o.type, title, aliases: [title], created: nowStamp(), ...props };
    for (const k of Object.keys(fm)) if (fm[k] === undefined || fm[k] === null || fm[k] === '' || (Array.isArray(fm[k]) && !fm[k].length && k !== 'aliases')) delete fm[k];
    this.changes.set(id, { id, path: normalizePath(`${o.folder}/${id}.md`), kind: 'create', link: false, name, fm, body: `# ${title}\n\n${body}`, fmOps: [], bodyOps: [] });
    return id;
  }
  // a note at a fixed path (the fixed pages): its basename is its ID
  createAt(path: string, fm: Fm, body: string) {
    const id = path.split('/').pop()!.replace(/\.md$/, '');
    this.changes.set(id, { id, path: normalizePath(path), kind: 'create', link: false, fm, body, fmOps: [], bodyOps: [] });
    return id;
  }
  // a property edit as a function (relinking: every value of the note)
  fmFn(id: string, fn: FmOp) { const c = this.changes.get(id) || this.change(id); if (c.kind === 'create') fn(c.fm); else if (c.kind === 'modify') { c.fmOps.push(fn); c.maintenance = false; } }
  // edits that only keep links right (a deleted person's name): allowed on archived
  // notes (C-archived-read-only). Any other edit to the same note in the transaction makes it a content change.
  maintain(id: string): { fmFn(i: string, fn: FmOp): void; body(i: string, fn: BodyOp): void } {
    const c = this.changes.get(id) || this.change(id); if (c.kind !== 'modify') return this;
    if (c.maintenance !== false && !c.fmOps.length && !c.bodyOps.length) c.maintenance = true;
    return { fmFn: (i, fn) => { c.fmOps.push(fn); }, body: (i, fn) => { c.bodyOps.push(fn); } };
  }
  // any file by path (a page, a note the user made): only property and body edits
  touchPath(path: string) { const f = this.P.app.vault.getAbstractFileByPath(path); if (!(f instanceof TFile)) throw new Error('No file ' + path); return this.change(f.basename); }
  // a property; an empty value (undefined, null, '', []) removes it
  set<K extends PropName>(id: string, key: K, value: Props[K] | null | undefined) { this.setProp(id, key, value); }
  // the same for a property named by the schema at run time (a pointer, a link attribute)
  setProp(id: string, key: string, value: unknown) {
    const c = this.changes.get(id) || this.change(id);
    if (c.kind === 'trash') return;
    if (c.kind === 'create') { if (blank(value)) delete c.fm[key]; else c.fm[key] = value; return; }
    c.fmOps.push(m => { if (blank(value)) delete m[key]; else m[key] = value; }); c.maintenance = false;
  }
  setMany(id: string, obj: Partial<Props>) { for (const [k, v] of entriesOf(obj)) this.setProp(id, k, v); }
  body(id: string, fn: BodyOp) { const c = this.changes.get(id) || this.change(id); if (c.kind === 'create') c.body = fn(c.body); else if (c.kind === 'modify') { c.bodyOps.push(fn); c.maintenance = false; } }
  trash(id: string) {
    const c = this.changes.get(id);
    if (c?.kind === 'create') { this.changes.delete(id); return; }
    const f = this.S.file(id); if (!f) return;
    this.changes.set(id, { id, path: f.path, kind: 'trash', link: this.S.isLinkNote(id), fmOps: [], bodyOps: [] });
  }
  // the title as this transaction leaves it
  titleOf(id: string): string { const c = this.changes.get(id); if (c?.kind === 'create') return titleText(c.fm.title, id); return titleText(c?.newTitle ?? this.S.fm(id)?.title, id); }
  link(id: string) { return `[[${id}]]`; }
  // ---------- relationships ----------
  attach(rel: RelName, from: string, to: string, attrs: Partial<Props> = {}) {
    const r = this.S.schema.relationships[rel];
    if (r.storage.form === 'Pointer') { this.setProp(from, r.storage.property!, this.link(to)); for (const [k, v] of entriesOf(attrs)) this.setProp(from, k, v); return; }
    if (r.storage.form !== 'LinkNote') throw new Error(`${rel} is read-only`);
    if (this.linkNotes(rel, from, to).length) { for (const [k, v] of entriesOf(attrs)) this.setLinkAttrProp(rel, from, to, k, v); return; } // already linked: never a second link note
    const id = this.newId('Link');
    const fm: Fm = { type: this.S.schema.linkNotes.note_type, rel, from: this.link(from), to: this.link(to), created: nowStamp(), ...attrs };
    this.changes.set(id, { id, path: normalizePath(`${this.S.schema.linkNotes.folder}/${id}.md`), kind: 'create', link: true, fm, body: '', fmOps: [], bodyOps: [] });
  }
  detach(rel: RelName, from: string, to?: string | null) {
    const r = this.S.schema.relationships[rel];
    if (r.storage.form === 'Pointer') { const prop = r.storage.property!, cur = this.post(from)?.[prop]; if (to && this.S.outEdges(rel, from)[0]?.to !== to && cur && this.S.resolve(cur)?.to !== to) return; this.setProp(from, prop, undefined); for (const la of r.link_attributes) this.setProp(from, la.name, undefined); return; }
    for (const lid of this.linkNotes(rel, from, to)) this.trash(lid);
  }
  // link notes (existing and made in this transaction) for rel from -> to (to null = any)
  linkNotes(rel: RelName, from: string, to?: string | null) {
    const out: string[] = [];
    for (const e of this.S.out.get(rel)?.get(from) || []) if (e.via && (to == null || e.to === to) && this.changes.get(e.via)?.kind !== 'trash') out.push(e.via);
    for (const c of this.changes.values()) if (c.kind === 'create' && c.link && c.fm.rel === rel) { const a = this.S.resolve(c.fm.from)?.to, b = this.S.resolve(c.fm.to)?.to; if (a === from && (to == null || b === to)) out.push(c.id); }
    return out;
  }
  setLinkAttr<K extends PropName>(rel: RelName, from: string, to: string | null | undefined, key: K, value: Props[K] | null | undefined) { this.setLinkAttrProp(rel, from, to, key, value); }
  setLinkAttrProp(rel: RelName, from: string, to: string | null | undefined, key: string, value: unknown) {
    const r = this.S.schema.relationships[rel];
    if (r.storage.form === 'Pointer') { this.setProp(from, key, value); return; }
    for (const lid of this.linkNotes(rel, from, to)) this.setProp(lid, key, value);
  }
  // every link note that has this object at either end (Delete = Detach everything + remove)
  // Its own link notes (it is the From end) always go. Link notes pointing AT it go for Aggregation (a project loses a
  // deleted area); for an Association they stay, so the other side shows "(deleted)" with Restore, unless `all`
  // (a person deleted with "Delete anyway": the link notes about them go too).
  detachAllLinkNotes(id: string, all = false) {
    for (const [rel, r] of this.S.schema.linkRels) {
      for (const e of this.S.out.get(rel)?.get(id) || []) if (e.via) this.trash(e.via);
      if (all || r.kind !== 'Association') for (const e of this.S.inn.get(rel)?.get(id) || []) if (e.via) this.trash(e.via);
    }
  }
  // ---------- the state this transaction leaves (overlay) ----------
  post(id: string | null | undefined): Fm | null | undefined {
    if (!id) return undefined;
    const c = this.changes.get(id);
    if (!c) return this.S.fm(id);
    if (c.kind === 'trash') return null;
    if (c.kind === 'create') return c.fm;
    if (!c._post || c._postN !== c.fmOps.length) { const m = JSON.parse(JSON.stringify(this.S.fm(id) || {})); for (const fn of c.fmOps) fn(m); c._post = m; c._postN = c.fmOps.length; }
    return c._post;
  }
  exists(id: string | null | undefined): boolean { if (!id) return false; const c = this.changes.get(id); if (c) return c.kind !== 'trash'; return this.S.exists(id); }
  view() { return new TxView(this); }
  isEmpty() { return ![...this.changes.values()].some(c => c.kind !== 'modify' || c.fmOps.length || c.bodyOps.length); }
}
