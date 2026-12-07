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
import { Notice, stringifyYaml, normalizePath, TFile, FileSystemAdapter } from 'obsidian';
import * as nodeCrypto from 'crypto';
import * as nodePath from 'path';
import * as nodeOs from 'os';
import * as nodeFs from 'fs';
import { moment, nowStamp, sleep, plural, fmPart, entriesOf, titleText, STATE_DIR } from './00-head';
import type { Host, Fm, Schema } from './00-head';
import type { Store, Edge, View } from './10-store';
import type { ObjectName, RelName, RuleId, PropName, Props, PropsOf } from './schema-types';

export interface Problem { rule?: RuleId; id: string; message: string; missing?: string }
export class Refused extends Error { problems: Problem[]; constructor(problems: Problem[]) { super(problems.map(p => p.message).join(' ')); this.problems = problems; } }
// what TxRunner.run throws after a failure it rolled back (marked rolledBack); anything else was not rolled back
export type TxError = Error & { rolledBack?: boolean };
// the system trash refused a file (Obsidian has left it where it was and shown its own notice)
export class TrashFailed extends Error { path: string; constructor(path: string, what: string) { super(`${what} could not be moved to the system trash`); this.path = path; } }
export const NOT_REMOVED = `${STATE_DIR}/not-removed`;

type FmOp = (m: Fm) => void;
type BodyOp = (b: string) => string;
interface ChangeBase {
  id: string; path: string; link: boolean; fmOps: FmOp[]; bodyOps: BodyOp[];
  maintenance?: boolean; newTitle?: string; _post?: Fm; _postN?: number;
}
export interface CreateChange extends ChangeBase { kind: 'create'; fm: Fm; body: string; name?: ObjectName }
export type Change = CreateChange | (ChangeBase & { kind: 'modify' | 'trash' });
// convert: a conversion button on a property error (the one write allowed over a value that cannot be read)
export interface TxOpts { raw?: boolean; ask?: boolean; kind?: string; undoOf?: string | null; convert?: boolean }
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

// The vault as the transaction will leave it: what constraints and expectations are checked against
export class TxView implements View {
  tx: Tx; S: Store; schema: Schema;
  added = new Map<RelName, Edge[]>(); // rel -> edges contributed by changed notes
  constructor(tx: Tx) {
    this.tx = tx; this.S = tx.S; this.schema = tx.S.schema;
    for (const c of tx.changes.values()) {
      if (c.kind === 'trash') continue;
      for (const e of this.S.edgesOfFm(c.id, tx.post(c.id), c.path)) { const l = this.added.get(e.rel) || []; l.push(e); this.added.set(e.rel, l); }
    }
  }
  exists(id: string | null | undefined) { return this.tx.exists(id); }
  fm(id: string | null | undefined) { return this.tx.post(id); }
  nameOf(id: string | null | undefined) { const fm = this.fm(id); if (fm && typeof fm.type === 'string') return this.schema.nameOfType(fm.type); return id && this.exists(id) && !this.tx.changes.has(id) ? this.S.nameOf(id) : null; }
  title(id: string) { return this.tx.titleOf(id); }
  hasError(id: string | null | undefined) { return this.S.hasError(id); }
  live(e: Edge) { return !this.tx.changes.has(e.via || e.from); }
  ok(rel: RelName, e: Edge) { return this.schema.relationships[rel].storage.form === 'LinkNote' ? this.exists(e.from) && this.exists(e.via) : this.exists(e.from); }
  out(rel: RelName, id: string) { return [...(this.S.out.get(rel)?.get(id) || []).filter(e => this.live(e)), ...(this.added.get(rel) || []).filter(e => e.from === id)].filter(e => this.ok(rel, e)); }
  inn(rel: RelName, id: string) { return [...(this.S.inn.get(rel)?.get(id) || []).filter(e => this.live(e)), ...(this.added.get(rel) || []).filter(e => e.to === id)].filter(e => this.ok(rel, e)); }
  target(rel: RelName, id: string) { const e = this.out(rel, id)[0]; return e && this.exists(e.to) ? e.to : null; }
}

// =====================================================================================================
// The journal: %LOCALAPPDATA%\ProjectNotebook\<vault> on Windows (Local, not Roaming), $XDG_STATE_HOME (default
// ~/.local/state) elsewhere. Per device, never synced. <vault> = the vault's folder name + a hash of its full path.
// =====================================================================================================
export interface Step { path: string; kind: string; before: string | null; after?: string | null }
export interface JournalEntry {
  id: string; title: string; at: string; kind: string; undoOf: string | null; state: 'open' | 'done' | 'rolledback';
  steps: Step[]; quietHistory?: boolean; file?: string;
}
export interface HistoryEntry { id: string; title: string; at: string; kind: string; undoOf: string | null; steps: Omit<Step, 'kind'>[]; undoneBy?: string }
type Leftover = (JournalEntry & { bad?: undefined }) | { id: string; bad: true; file: string };
export interface Rollback { conflicts: string[]; moved: string[] }

export class Journal {
  P: Host; dir: string; histFile: string; history: HistoryEntry[];
  constructor(P: Host) {
    this.P = P;
    const ad = P.app.vault.adapter, base = ad instanceof FileSystemAdapter ? ad.getBasePath() : P.app.vault.getName();
    const key = `${P.app.vault.getName().replace(/[^\w.-]+/g, '_')}-${nodeCrypto.createHash('sha1').update(base).digest('hex').slice(0, 8)}`;
    const root = process.platform === 'win32' ? (process.env.LOCALAPPDATA || nodePath.join(nodeOs.homedir(), 'AppData', 'Local')) : (process.env.XDG_STATE_HOME || nodePath.join(nodeOs.homedir(), '.local', 'state'));
    this.dir = nodePath.join(root, 'ProjectNotebook', key);
    nodeFs.mkdirSync(this.dir, { recursive: true });
    this.histFile = nodePath.join(this.dir, 'history.json');
    try { this.history = JSON.parse(nodeFs.readFileSync(this.histFile, 'utf8')) as HistoryEntry[]; } catch { this.history = []; }
  }
  // an open journal is append-only lines: the action, then each step's "before" before it runs and its "after" right
  // after (rewriting the whole file per step made a 3,000-note change take minutes)
  openPath(id: string) { return nodePath.join(this.dir, `journal-${id}.jsonl`); }
  open(j: JournalEntry) { const { steps, ...head } = j; nodeFs.writeFileSync(this.openPath(j.id), JSON.stringify(head) + '\n'); }
  before(j: JournalEntry, step: Step) { nodeFs.appendFileSync(this.openPath(j.id), JSON.stringify({ i: j.steps.length - 1, path: step.path, kind: step.kind, before: step.before }) + '\n'); }
  after(j: JournalEntry, step: Step) { nodeFs.appendFileSync(this.openPath(j.id), JSON.stringify({ i: j.steps.indexOf(step), after: step.after }) + '\n'); }
  read(file: string): JournalEntry {
    const lines = nodeFs.readFileSync(nodePath.join(this.dir, file), 'utf8').split('\n').filter(Boolean);
    const j = { ...(JSON.parse(lines[0] ?? '') as Omit<JournalEntry, 'steps' | 'file'>), steps: [] as (Step | undefined)[], file };
    for (const [n, l] of lines.slice(1).entries()) {
      let r: { i: number; path?: string; kind?: string; before?: string | null; after?: string | null };
      try { r = JSON.parse(l); } catch (e) { if (n === lines.length - 2) break; throw e; } // a last line cut off by the crash
      if ('before' in r) j.steps[r.i] = { path: String(r.path), kind: String(r.kind), before: r.before ?? null }; else { const s = j.steps[r.i]; if (s) s.after = r.after; }
    }
    return { ...j, steps: j.steps.filter(s => s !== undefined) };
  }
  close(j: JournalEntry) {
    try { nodeFs.unlinkSync(this.openPath(j.id)); } catch { }
    if (j.state !== 'done' || j.quietHistory) return;
    this.history.push({ id: j.id, title: j.title, at: j.at, kind: j.kind || 'action', undoOf: j.undoOf || null, steps: j.steps.map(s => ({ path: s.path, before: s.before, after: s.after })) });
    const max = Math.max(1, Number(this.P.settings.undoHistory) || 100);
    if (this.history.length > max) this.history.splice(0, this.history.length - max);
    this.saveHistory();
  }
  saveHistory() { nodeFs.writeFileSync(this.histFile, JSON.stringify(this.history)); }
  leftovers(): Leftover[] { return nodeFs.readdirSync(this.dir).filter(n => /^journal-.*\.jsonl$/.test(n)).map(n => { try { return this.read(n); } catch { return { id: n, bad: true as const, file: n }; } }); }
  removeLeftover(j: Leftover) { try { nodeFs.unlinkSync(j.file ? nodePath.join(this.dir, j.file) : this.openPath(j.id)); } catch { } }
}

const errText = (e: unknown) => e instanceof Error ? e.message : String(e);
const nameOfPath = (path: string) => path.split('/').pop()!.replace(/\.md$/, '');
const newJournalId = () => moment().format('YYYYMMDDHHmmss') + '-' + Math.random().toString(36).slice(2, 6);
// "2 notes … and are" / "N-… … and is": the part of a notice about notes moved to NOT_REMOVED
const movedText = (moved: string[]) => moved.length ? `${moved.length === 1 ? nameOfPath(moved[0]!) : plural(moved.length, 'note')} could not be moved to the system trash and ${moved.length === 1 ? 'is' : 'are'} now in ${NOT_REMOVED}/.` : '';

// ---------- running a transaction ----------
export const TxRunner = {
  // read straight from disk: the adapter's async read waits behind Obsidian's indexing of the notes just written, which
  // made each step of a 3,000-note change cost ~40 ms in reads alone
  // a progress notice for a big action ("n of N notes"); prog(null) closes it
  progress(P: Host, title: string, total: number): (i: number | null) => void {
    if (total < 200) return () => { };
    let n: Notice | null = null;
    return i => { if (i === null) { n?.hide(); n = null; return; } if (i % 50) return; const text = `${title}: ${i.toLocaleString()} of ${total.toLocaleString()} notes`; if (!n) n = new Notice(text, 0); else n.setMessage(text); };
  },
  async readText(P: Host, path: string): Promise<string | null> {
    const ad = P.app.vault.adapter;
    if (ad instanceof FileSystemAdapter) { try { return nodeFs.readFileSync(ad.getFullPath(path), 'utf8'); } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null; throw e; } }
    try { return (await ad.exists(path)) ? await ad.read(path) : null; } catch { return null; }
  },
  // the commit order: link-note creates, edits, main-note creates, main-note trashes, link-note trashes
  plan(tx: Tx) {
    const rank = (c: Change) => c.kind === 'create' ? (c.link ? 0 : 2) : c.kind === 'modify' ? 1 : (c.link ? 4 : 3);
    return [...tx.changes.values()].filter(c => c.kind !== 'modify' || c.fmOps.length || c.bodyOps.length).sort((a, b) => rank(a) - rank(b));
  },
  async run(P: Host, tx: Tx): Promise<{ ok: true; empty?: true; journal?: JournalEntry } | { ok: false; back: true }> {
    if (tx.isEmpty()) return { ok: true, empty: true };
    await P.rules.beforeCommit(tx);                       // relationship hooks (e.g. NextAction cleared)
    if (!tx.opts.raw) {
      const bad = P.rules.constraints(tx.view(), tx);
      if (bad.length) throw new Refused(bad);
      const go = await P.rules.expectations(tx.view(), tx);
      if (!go) return { ok: false, back: true };
    }
    const j: JournalEntry = { id: newJournalId(), title: tx.title, at: nowStamp(), kind: tx.opts.kind || 'action', undoOf: tx.opts.undoOf || null, state: 'open', steps: [] };
    P.journal.open(j);
    const waits: Promise<unknown>[] = [], plan = this.plan(tx), prog = this.progress(P, tx.title, plan.length);
    P.busy = (P.busy || 0) + 1;
    try {
      for (const c of plan) {
        prog(j.steps.length);
        const step: Step = { path: c.path, kind: c.kind, before: await this.readText(P, c.path) };
        j.steps.push(step); P.journal.before(j, step);
        if (P.debug.failAtStep === j.steps.length) { P.debug.failAtStep = 0; throw new Error(`Injected failure at step ${j.steps.length}`); }
        if (P.debug.pauseAtStep === j.steps.length) { P.debug.pauseAtStep = 0; P.note('tx-paused', { tx: j.id, step: j.steps.length }); await sleep(P.debug.pauseMs || 60000); }
        P.ownWrites.set(c.path, Date.now());
        if (c.kind !== 'trash') waits.push(P.awaitIndexed(c.path));
        const wrote = await this.exec(P, c);
        if (!wrote) P.resolveWaiters(c.path);
        step.after = await this.readText(P, c.path); P.journal.after(j, step);
      }
      j.state = 'done'; P.journal.close(j); prog(null);
    } catch (e) {
      prog(null); P.busy--;
      console.error('PN transaction failed', e);
      const rb = await this.rollback(P, j);
      j.state = 'rolledback'; P.journal.close(j);
      const moved = movedText(rb.moved);
      new Notice(`Not done: ${tx.title}. ${errText(e)}. ${rb.conflicts.length ? `Could not put back: ${rb.conflicts.join(', ')}.` : moved ? '' : 'Nothing was changed.'}${moved ? (rb.conflicts.length ? ' ' : '') + moved : ''}`, 10000);
      P.note('tx-rolledback', { title: tx.title, error: errText(e), rb });
      throw Object.assign(e instanceof Error ? e : new Error(String(e)), { rolledBack: true });
    }
    P.busy--;
    await Promise.race([Promise.all(waits), sleep(4000)]);
    for (const [rule, id] of tx.exceptions) P.rules.addException(rule, id);
    P.store.v++; P.bump();
    P.note('tx', { title: tx.title, steps: j.steps.length });
    return { ok: true, journal: j };
  },
  async exec(P: Host, c: Change) {
    const vault = P.app.vault;
    if (c.kind === 'create') {
      const folder = c.path.split('/').slice(0, -1).join('/');
      if (folder && !vault.getAbstractFileByPath(folder)) { try { await vault.createFolder(folder); } catch { } }
      await vault.create(c.path, `---\n${stringifyYaml(c.fm)}---\n${c.body}`);
      return true;
    }
    const f = vault.getAbstractFileByPath(c.path); if (!(f instanceof TFile)) throw new Error(`${c.path} is gone`);
    if (c.kind === 'trash') { if (!(await P.app.fileManager.trashFile(f))) throw new TrashFailed(c.path, P.titleOf(c.id)); return true; }
    let wrote = false;
    // a step that changes nothing writes nothing (no file event to wait for)
    if (c.fmOps.length) { const cur: Fm = P.app.metadataCache.getFileCache(f)?.frontmatter || {}, m = JSON.parse(JSON.stringify(cur)) as Fm; for (const fn of c.fmOps) fn(m); if (JSON.stringify(m) !== JSON.stringify(cur)) { await P.app.fileManager.processFrontMatter(f, (mm: Fm) => { for (const fn of c.fmOps) fn(mm); }); wrote = true; } }
    if (c.bodyOps.length) await vault.process(f, s => { const p = fmPart(s); let b = s.slice(p.length); for (const fn of c.bodyOps) b = fn(b); if (p + b !== s) wrote = true; return p + b; });
    return wrote;
  },
  // put each done step back, newest first, only where the file is as the step left it. A file the step made that the
  // system trash refuses goes to NOT_REMOVED, out of Obsidian's sight; if even that fails it is reported like a conflict
  async rollback(P: Host, j: JournalEntry): Promise<Rollback> {
    const conflicts: string[] = [], moved: string[] = [];
    for (const s of [...j.steps].reverse()) {
      const cur = await this.readText(P, s.path);
      if (cur === s.before) continue;
      if (s.after !== undefined && cur !== s.after) { conflicts.push(s.path); continue; }
      try { await this.putText(P, s.path, s.before); } catch (e) {
        if (!(e instanceof TrashFailed)) throw e;
        if (await this.moveAside(P, s.path)) moved.push(s.path); else conflicts.push(s.path);
      }
    }
    return { conflicts, moved };
  },
  // text null = the file should not exist (throws TrashFailed when the system trash refuses it)
  async putText(P: Host, path: string, text: string | null) {
    const vault = P.app.vault, f = vault.getAbstractFileByPath(path);
    P.ownWrites.set(path, Date.now());
    if (text === null) { if (f instanceof TFile) { if (!(await P.app.fileManager.trashFile(f))) throw new TrashFailed(path, P.titleOf(f.basename)); } else if (await vault.adapter.exists(path)) await vault.adapter.remove(path); return; }
    if (f instanceof TFile) { await vault.modify(f, text); return; }
    const folder = path.split('/').slice(0, -1).join('/'); if (folder && !vault.getAbstractFileByPath(folder)) { try { await vault.createFolder(folder); } catch { } }
    if (await vault.adapter.exists(path)) await vault.adapter.write(path, text); else await vault.create(path, text);
  },
  // move a file into NOT_REMOVED (a hidden folder: Obsidian stops seeing it, so it stops being a note); its new path,
  // or null if that failed too
  async moveAside(P: Host, path: string): Promise<string | null> {
    const ad = P.app.vault.adapter, name = path.split('/').pop()!, dot = name.lastIndexOf('.');
    const base = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : '';
    try {
      if (!(await ad.exists(NOT_REMOVED))) await ad.mkdir(NOT_REMOVED);
      let to = `${NOT_REMOVED}/${name}`;
      for (let n = 2; await ad.exists(to); n++) to = `${NOT_REMOVED}/${base} ${n}${ext}`;
      P.ownWrites.set(path, Date.now());
      await ad.rename(path, to);
      P.note('not-removed', { path, to });
      return to;
    } catch (e) { console.error('PN: could not move aside', path, e); return null; }
  },
  // a journal left open (Obsidian closed or crashed during a transaction): roll it back
  async recover(P: Host) {
    const out: string[] = [];
    for (const j of P.journal.leftovers()) {
      if (j.bad) { P.journal.removeLeftover(j); out.push(`${j.file}: unreadable, removed`); continue; }
      const rb = await this.rollback(P, j);
      P.journal.removeLeftover(j);
      out.push(`${j.title}: ${rb.conflicts.length ? 'could not put back ' + rb.conflicts.join(', ') : 'rolled back (' + plural(j.steps.length, 'step') + ')'}${rb.moved.length ? '. ' + movedText(rb.moved) : ''}`);
    }
    if (out.length) { new Notice(`Project Notebook: an action was interrupted last time and has been undone.\n${out.join('\n')}`, 0); P.note('recovered', out); }
    return out;
  },
  // ---------- step 4: Undo / Redo from the history. An action is undone only if every file it touched is still as
  // it left it; otherwise it says which file changed. Redo = undo of the undo. ----------
  async check(P: Host, entry: HistoryEntry): Promise<{ ok: true } | { ok: false; path: string }> {
    for (const s of entry.steps) { const cur = await this.readText(P, s.path); if (cur !== s.after) return { ok: false, path: s.path }; }
    return { ok: true };
  },
  async undoEntry(P: Host, entry: HistoryEntry, kind: 'undo' | 'redo') {
    const c = await this.check(P, entry);
    if (!c.ok) {
      const f = P.app.vault.getAbstractFileByPath(c.path), name = f instanceof TFile ? P.titleOf(f.basename) : c.path.split('/').pop();
      new Notice(`Can't ${kind === 'redo' ? 'redo' : 'undo'} "${entry.title}": ${name} has changed since.`, 8000);
      return false;
    }
    const j: JournalEntry = { id: newJournalId(), title: kind === 'redo' ? entry.title.replace(/^Undo: /, '') : `Undo: ${entry.title}`, at: nowStamp(), kind, undoOf: entry.id, state: 'open', steps: [] };
    P.journal.open(j);
    const waits: Promise<unknown>[] = [], prog = this.progress(P, j.title, entry.steps.length);
    P.busy = (P.busy || 0) + 1;
    try {
      for (const s of [...entry.steps].reverse()) {
        prog(j.steps.length);
        const step: Step = { path: s.path, kind: 'put', before: await this.readText(P, s.path) }; j.steps.push(step); P.journal.before(j, step);
        if (s.before !== null && step.before !== s.before) waits.push(P.awaitIndexed(s.path));
        await this.putText(P, s.path, s.before);
        step.after = await this.readText(P, s.path); P.journal.after(j, step);
      }
      j.state = 'done'; P.journal.close(j); prog(null); P.busy--;
      await Promise.race([Promise.all(waits), sleep(4000)]);
    } catch (e) {
      prog(null); P.busy--; const rb = await this.rollback(P, j); j.state = 'rolledback'; P.journal.close(j);
      const back = rb.conflicts.length ? ` Could not put back: ${rb.conflicts.join(', ')}.` : ' Nothing was changed.';
      if (e instanceof TrashFailed) new Notice(`Can't ${kind === 'redo' ? 'redo' : 'undo'} "${entry.title}": ${e.message}.${back}`, 8000);
      else new Notice(`Undo failed: ${errText(e)}${rb.conflicts.length ? '' : ' Nothing was changed.'}`);
      return false;
    }
    const h = P.journal.history.find(x => x.id === entry.id); if (h) { h.undoneBy = j.id; P.journal.saveHistory(); }
    await P.refreshTrash(); P.store.v++; P.bump();
    P.note(kind, { title: entry.title });
    return true;
  },
  lastUndoable(P: Host) { const h = P.journal.history; for (let i = h.length - 1; i >= 0; i--) { const e = h[i]!; if (e.kind !== 'undo' && !e.undoneBy) return e; } return null; },
  // newest first: redos are skipped, an undo not yet redone is the answer, an action not undone ends the search (a
  // new action after an undo means there is nothing to redo)
  lastRedoable(P: Host) { const h = P.journal.history; for (let i = h.length - 1; i >= 0; i--) { const e = h[i]!; if (e.kind === 'redo') continue; if (e.kind === 'undo') { if (!e.undoneBy) return e; continue; } if (!e.undoneBy) return null; } return null; },
};
