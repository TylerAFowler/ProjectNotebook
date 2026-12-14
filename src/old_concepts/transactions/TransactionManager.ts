// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// The transaction manager on SQLite: one transaction at a time; rows, history and notes; Undo / Redo; crash recovery.
import { MarkdownView, FileSystemAdapter, TFile, stringifyYaml, parseYaml, getFrontMatterInfo } from 'obsidian';
import * as nodeFs from 'fs';
import { NOT_REMOVED } from '../../shared/constants';
import { nowStamp } from '../../shared/dates';
import { sleep } from '../../shared/util';
import type { Host } from '../../Host';
import { frontMatterText } from '../../Concept/propertyValues';
import type { FrontMatter } from '../../Concept/propertyValues';
import type { Database, Row } from '../../database/Database';
import type { Layout } from '../../database/Layout';
import { SECTIONS } from '../../database/Layout';
import { LinkIndex } from '../../database/LinkIndex';
import { NoteRows } from '../../database/NoteRows';
import type { TableRow, TypeOf } from '../../database/NoteRows';
import { EditorLocks } from '../../editor/editorLock';
import { diff as diffPieces, pieceLabel } from '../Pieces';
import { TrashFailed } from './errors';
import type { Transaction } from './Transaction';
import type { Change, Problem } from './types';

// ==== GROUP: Steps, results and helpers ====
// What: note and row steps and their write order, other notes, history changes, results, history entries; row comparison; SQLite refusals as problems
// Kind: Definition (types) and helpers
// Why grouped: the shapes and small functions the manager uses
// a note's text before and after (null = no file); a row's before and after (null = no row), by table and key
export interface NoteStep { id: string; path: string; before: string | null; after: string | null }
export interface RowStep { t: string; k: Row; b: Row | null; a: Row | null }
// row steps in the order they are written: link rows removed first (Associations before Compositions), then object rows
// removed, objects written, links written (an action's plan, a commit's steps too). Stable otherwise
function sortSteps<S extends { a: Row | null; rank: number }>(steps: S[]): S[] {
  const group = (s: S) => s.a === null ? (s.rank >= 0 ? 0 : 1) : (s.rank >= 0 ? 3 : 2);
  return steps.sort((x, y) => group(x) - group(y) || (group(x) === 0 ? y.rank - x.rank : x.rank - y.rank));
}
// another note a commit changes: its text before and after (the database's) and the rows it stands for
export interface OtherNote { id: string; path: string; before: string; after: string; rows: TableRow[] }
// what the history table's `changes` holds (as JSON text)
export interface Changes { rows: RowStep[]; notes: NoteStep[] }
export interface Rollback { conflicts: string[]; moved: string[] }
interface Entry { n: number; title: string; kind: string }
export type Result =
  | { ok: true; empty?: true; n?: number; title: string; notes: string[]; notStored: { id: string; problem: string }[]; entry?: Entry }
  | { ok: false; why: 'back'; back: true }                                  // Back in an expectation's question
  | { ok: false; why: 'refused'; problems: Problem[] }                      // a constraint (the rules engine or SQLite)
  | { ok: false; why: 'failed'; title: string; error: string; trashFailed: boolean; rollback: Rollback; entry?: Entry } // nothing kept
  | { ok: false; why: 'changed'; title: string; what: string; entry: Entry } // Undo / Redo: changed since
  | { ok: false; why: 'typed'; title: string; what: string; pieces: string[]; entry: Entry } // Undo / Redo: a piece it changes has typing not committed
  | { ok: false; why: 'nothing' };                                          // nothing to undo / redo
// the old journal's history entry shape (HistoryDialog, the check scripts)
export interface HistoryEntry { id: string; title: string; at: string; kind: string; undoOf: string | null; steps: { path: string; before: string | null; after: string | null }[]; undoneBy?: string }

const PENDING = 'pending_notes';           // meta: the history entry whose notes are being written
const errorText = (e: unknown) => e instanceof Error ? e.message : String(e);
const keyText = (t: string, k: Row) => `${t}|${JSON.stringify(k)}`;
// the row `a` describes is the row `b` holds (every column `a` names has the same value)
const sameRow = (b: Row | null, a: Row | null) => b === null || a === null ? b === a : Object.keys(a).every(c => b[c] === a[c]);
// a refusal from SQLite as a problem: rule triggers start with the rule's ID; the rest are mapped to the rule they enforce
export function problemOf(e: unknown): Problem | null {
  const m = errorText(e);
  const rule = m.match(/^(C-[\w-]+):/)?.[1];
  if (rule) return { rule: rule as Problem['rule'], id: '', message: `Not allowed (${m}).` };
  const generic: [RegExp, string][] = [[/CHECK constraint failed: trim\(title\)|NOT NULL constraint failed: \w+\.title$/, 'C-has-title'], [/FOREIGN KEY constraint failed/, 'C-link-ends-exist'], [/UNIQUE constraint failed: \w+\.(from_id|to_id)$/, 'C-how-many'], [/UNIQUE constraint failed|PRIMARY KEY/, 'C-unique-id'], [/CHECK constraint failed|NOT NULL constraint failed|cannot store/, 'C-property-type']];
  for (const [re, r] of generic) if (re.test(m)) return { rule: r as Problem['rule'], id: '', message: `Not allowed (${r}: ${m}).` };
  return null;
}
// ==== END GROUP: Steps, results and helpers ====

export class TransactionManager {
  // one instance (plugin.transactions) and a queue: one transaction at a time, in the order asked for. Each one: (1)
  // locks the editors of the notes it changes and saves every open editor with unsaved typing; (2) checks the
  // constraints before any write (the rules engine; then SQLite's own at the write); (3) works out each note's text as
  // the action leaves it and the rows it stands for; (4) writes the rows, the history entry (Undo) and a "notes to
  // write" mark in one SQLite transaction: from here the database is the truth; (5) writes the notes. A note that
  // cannot be written (the system trash refuses it) undoes the whole action; a crash while the notes are written leaves
  // the mark, and the next start writes them again from the history entry. It returns a result and shows nothing: the
  // callers turn results into notices.
  // A note's file is a working copy (a long-running transaction, like EF's change tracker): saves are checked, not
  // committed; a copy is committed (commitText: one history entry = one Undo step, no note written) when its last tab
  // closes, at start-up for files left over, and before an action that changes it. An action works on the database's
  // note; only the pending pieces of an open note that it also changes are committed first (a delete commits them all).
  // After the rows are written, the pieces the database changed are patched into each open note's file, never its whole
  // text. Undo / Redo come from the history table: refused when a piece they would change has typing not committed yet,
  // or when a note is not as the action left it; Redo is the undo of the undo. Undo of a create removes the note with
  // its file. The object rows' `body` (search cache) is never part of a step
  // ==== GROUP: State and constructor ====
  // What: the database, layout, rows, link index, editor locks, last writes, the queue's tail, the log
  // Kind: State
  // Why grouped: what the manager keeps
  plugin: Host; database: Database; layout: Layout; rows: NoteRows; links: LinkIndex; locks = new EditorLocks();
  // a write changed a section's name or removed / brought back a section: links to sections are drawn again
  private sectionsRenamed = false;
  written = new Map<string, string>(); // path -> the text this manager last wrote there (its own change events are not read back)
  private tail: Promise<unknown> = Promise.resolve();
  running: string | null = null; queued = 0;  // for the checks
  log: { title: string; start: number; end: number }[] = [];
  onProgress: ((title: string, done: number | null, total: number) => void) | null = null; // the frontend's progress notice
  constructor(plugin: Host, database: Database, layout: Layout) {
    this.plugin = plugin; this.database = database; this.layout = layout; this.rows = new NoteRows(layout, plugin.store);
    this.links = new LinkIndex(database, layout, id => plugin.store.schema.idRe.test(id));
  }
  // ==== END GROUP: State and constructor ====
  // ==== GROUP: The queue ====
  // What: one transaction at a time
  // Kind: Transactions engine (queue)
  // Why grouped: the entry point
  queue<T>(title: string, fn: () => Promise<T>): Promise<T> {
    this.queued++;
    const p = this.tail.then(async () => {
      this.queued--; this.running = title; const start = performance.now();
      try { return await fn(); } finally { this.running = null; this.log.push({ title, start, end: performance.now() }); if (this.log.length > 200) this.log.shift(); }
    });
    this.tail = p.catch(() => undefined);
    return p;
  }
  run(transaction: Transaction): Promise<Result> { return this.queue(transaction.title, () => this.runNow(transaction)); }
  // ==== END GROUP: The queue ====
  // ==== GROUP: Reading and writing notes ====
  // What: a note's text, the flush of open editors, writing or trashing a note, moving one aside
  // Kind: Files (note writes)
  // Why grouped: everything the manager does to files
  readText(path: string): string | null {
    const ad = this.plugin.app.vault.adapter;
    if (!(ad instanceof FileSystemAdapter)) throw new Error('the vault is not a folder on this computer');
    try { return nodeFs.readFileSync(ad.getFullPath(path), 'utf8'); } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null; throw e; }
  }
  async flush(): Promise<string[]> {
    // every open editor with typing not yet saved is saved, and Obsidian's index of it awaited (at most 2 s)
    const views: MarkdownView[] = [];
    this.plugin.app.workspace.iterateAllLeaves(l => { if (l.view instanceof MarkdownView && l.view.file) views.push(l.view); });
    const saved: string[] = [], waits: Promise<unknown>[] = [];
    for (const v of views) {
      const f = v.file; if (!f) continue;
      const disk = this.readText(f.path);
      if (disk === null || v.getViewData() === disk) continue;
      const w = this.plugin.awaitIndexed(f.path);
      await v.save();
      if (this.readText(f.path) === disk) { this.plugin.resolveWaiters(f.path); continue; }
      saved.push(f.path); waits.push(w);
    }
    if (waits.length) await Promise.race([Promise.all(waits), sleep(2000)]);
    if (saved.length) this.plugin.note('tx-flushed', saved);
    return saved;
  }
  async putText(path: string, text: string | null, id: string) {
    // text null = the note should not exist (throws TrashFailed when the system trash refuses it)
    const vault = this.plugin.app.vault, f = vault.getAbstractFileByPath(path);
    if (text === null) this.written.delete(path); else this.written.set(path, text);
    if (text === null) { if (f instanceof TFile) { if (!(await this.plugin.app.fileManager.trashFile(f))) throw new TrashFailed(path, this.plugin.titleOf(id)); } else if (await vault.adapter.exists(path)) await vault.adapter.remove(path); return; }
    if (f instanceof TFile) { await vault.modify(f, text); return; }
    const folder = path.split('/').slice(0, -1).join('/'); if (folder && !vault.getAbstractFileByPath(folder)) { try { await vault.createFolder(folder); } catch { } }
    if (await vault.adapter.exists(path)) await vault.adapter.write(path, text); else await vault.create(path, text);
  }
  async moveAside(path: string): Promise<string | null> {
    // a note the system trash refuses goes into NOT_REMOVED (a hidden folder, out of Obsidian's sight)
    const ad = this.plugin.app.vault.adapter, name = path.split('/').pop()!, dot = name.lastIndexOf('.');
    const base = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : '';
    try {
      if (!(await ad.exists(NOT_REMOVED))) await ad.mkdir(NOT_REMOVED);
      let to = `${NOT_REMOVED}/${name}`;
      for (let n = 2; await ad.exists(to); n++) to = `${NOT_REMOVED}/${base} ${n}${ext}`;
      await ad.rename(path, to);
      this.plugin.note('not-removed', { path, to });
      return to;
    } catch (e) { console.error('PN: could not move aside', path, e); return null; }
  }
  // ==== END GROUP: Reading and writing notes ====
  // ==== GROUP: Working-copy imports and commits ====
  // What: rows imported, applied, checked and committed for working copies; base text; which IDs and notes steps touch
  // Kind: Transactions engine (working copies)
  // Why grouped: what WorkingCopies calls through the queue
  importRows(id: string, rows: TableRow[], inside?: () => void): RowStep[] {
    // a working copy's rows imported (inside the queue): its database rows made equal to `rows` in one SQLite
    // transaction, outside the Undo history; `inside` runs in the same transaction (the working copy's metadata).
    // Throws the database's refusal (nothing written)
    return this.database.transaction(() => { const out = this.applyImport(id, rows); inside?.(); return out; }, { deferForeignKeys: true });
  }
  private applyImport(id: string, rows: TableRow[]): RowStep[] {
    // inside a SQLite transaction: a note's rows made equal to `rows`; the steps taken
    return this.applyNotes([{ id, rows }]);
  }
  private applyNotes(notes: readonly { id: string; rows: TableRow[] }[]): RowStep[] {
    // the same for several notes at once (a commit with the other notes it changes): every step worked out first, then
    // written in the order an action's are (links removed, objects removed, objects written, links written), so the
    // steps' reverse (Undo) can be written too: e.g. a next action is put back only after its task is open again
    const steps: (RowStep & { rank: number })[] = [];
    for (const { id, rows } of notes) {
      const want = new Set(rows.map(r => keyText(r.table, r.key)));
      for (const r of this.databaseRowsOf(id)) if (!want.has(keyText(r.table, r.key))) steps.push({ t: r.table, k: r.key, b: r.row, a: null, rank: this.rankOf(r.table) });
      for (const r of rows) { const b = this.dbRow(r.table, r.key); if (!sameRow(b, r.row)) steps.push({ t: r.table, k: r.key, b, a: r.row, rank: this.rankOf(r.table) }); }
    }
    const out = sortSteps(steps).map(({ t, k, b, a }) => ({ t, k, b, a }));
    this.applyRows(out);
    return out;
  }
  private dbRow(t: string, k: Row): Row | null {
    // a row as the history keeps it: an object row without `body` (SQLite's search cache, never part of a step)
    const r = this.database.row(t, k); return r ? this.withoutCache(t, r) : null;
  }
  private withoutCache(t: string, r: Row): Row { if (!this.layout.object(t) || !('body' in r)) return r; const { body: _cache, ...rest } = r; void _cache; return rest; }
  checkRows(id: string, rows: TableRow[], others: readonly OtherNote[] = []) {
    // a working copy's rows checked by the database and nothing kept (a save), with the other notes the commit would
    // change (`others`). Throws the database's refusal
    this.database.check(() => { this.applyNotes([{ id, rows }, ...others]); });
  }
  commitText(c: { id: string; path: string; before: string | null; after: string; rows: TableRow[]; title: string; others?: readonly OtherNote[] }, inside?: () => void): { n: number | null; steps: RowStep[] } {
    // a working copy committed (inside the queue): its rows made equal to its text's, a history entry (one Undo step;
    // its note step is the file's text before and after, written back by Undo / Redo only while the file exists) and
    // the working copy's metadata (`inside`), in one SQLite transaction. No note is written: the file already says it.
    // Rows unchanged: no history entry. `others`: the other notes the commit changes (a next action cleared), in the
    // same transaction and history entry. Throws the database's refusal (nothing written)
    const r = this.database.transaction(() => {
      const steps = this.applyNotes([{ id: c.id, rows: c.rows }, ...c.others ?? []]), notes: NoteStep[] = [{ id: c.id, path: c.path, before: c.before, after: c.after }]; let n: number | null = null;
      const touched = this.touched(steps);
      for (const o of c.others ?? []) if (touched.has(o.id)) notes.push({ id: o.id, path: o.path, before: o.before, after: o.after });
      if (steps.length) {
        const changes: Changes = { rows: steps, notes };
        n = this.database.addHistory({ at: nowStamp(), title: c.title, kind: 'commit', undo_of: null, changes: JSON.stringify(changes) });
      }
      inside?.();
      return { n, steps };
    }, { deferForeignKeys: true });
    this.plugin.store.reload(this.touched(r.steps));
    if (r.n !== null) this.database.trimHistory(Math.max(1, Number(this.plugin.settings.undoHistory) || 100));
    this.plugin.store.version++; this.redrawSectionLinks();
    this.plugin.note('committed', { title: c.title, n: r.n, rows: r.steps.length });
    return r;
  }
  touchedIds(steps: RowStep[]) { return [...this.touched(steps)]; }
  baseText(id: string, path: string): string | null {
    // the text a change starts from: a note the database holds as the database has it (never its file, whose modified
    // pieces are not committed), else its file (a page), else none
    if (this.plugin.workingCopies.inDatabase(id)) return this.plugin.store.databaseText(id);
    return this.readText(path);
  }
  private writesFile(s: NoteStep): boolean {
    // a note step touches a file when the note has one, or when it is a note the database does not hold (a page)
    const exists = this.plugin.app.vault.getAbstractFileByPath(s.path) instanceof TFile || this.readText(s.path) !== null;
    if (s.after === null) return exists;
    return exists || !this.plugin.workingCopies.managedText(s.id, s.after);
  }
  private touched(steps: { t: string; k: Row; b?: Row | null; a?: Row | null }[]): Set<string> {
    // the IDs whose rows these steps change: objects, the notes holding pointers, link notes
    const ids = new Set<string>();
    for (const s of steps) {
      const note = this.noteOfStep(s); if (note !== null) { ids.add(note); continue; }
      if (s.k.id !== undefined) { ids.add(String(s.k.id)); continue; }
      if (this.layout.link(s.t)?.linkNote) { for (const r of [s.b, s.a]) if (r?.link_note) ids.add(String(r.link_note)); } else ids.add(String(s.k.from_id));
    }
    return ids;
  }
  private noteOfStep(s: { t: string; b?: Row | null; a?: Row | null }): string | null {
    // the note a section row belongs to (null: not a section row)
    if (s.t !== SECTIONS) return null;
    const r = s.a ?? s.b; return typeof r?.note === 'string' ? r.note : null;
  }
  // ==== END GROUP: Working-copy imports and commits ====
  // ==== GROUP: One transaction: plan ====
  // What: run one transaction, pending edits to open files, the commit order, texts after the change, the rows, the plan, link index rows
  // Kind: Transactions engine (steps 1-3)
  // Why grouped: everything worked out before the write
  private async runNow(transaction: Transaction): Promise<Result> {
    const base = { title: transaction.title, notes: transaction.notes, notStored: [] };
    if (transaction.isEmpty()) return { ok: true, empty: true, ...base };
    const locked: string[] = [];
    const lock = () => { const add = [...transaction.changes.values()].map(c => c.path).filter(p => !locked.includes(p)); this.locks.lock(add); locked.push(...add); };
    try {
      lock();
      if (!this.plugin.debug.skipFlush) await this.flush(); // skipFlush: for the check that shows what the flush prevents
      const changes = [...transaction.changes.values()], wc = this.plugin.workingCopies;
      // the plugin's own follow-up to typing in open notes: their files edited, nothing committed
      if (transaction.options.pending && changes.every(c => c.kind === 'modify' && wc.entries.has(c.path))) return await this.editFiles(transaction);
      await this.plugin.rules.beforeCommit(transaction);                 // relationship hooks (e.g. NextAction cleared)
      lock();
      // the action works on the database's note; of the open notes it changes, only the pending pieces it
      // also changes go in first (each note's its own Undo step), the rest stay pending in the file
      // such a commit can change other notes too: their open files are brought in step at once
      if (wc.commitTouched([...transaction.changes.values()], (c, cur) => this.textAfter(c, cur))) await wc.patchAll();
      if (!transaction.options.raw) {
        const bad = this.plugin.rules.constraints(transaction.view(), transaction);
        if (bad.length) { this.plugin.note('refused', bad); return { ok: false, why: 'refused', problems: bad }; }
        if (!(await this.plugin.rules.expectations(transaction.view(), transaction))) return { ok: false, why: 'back', back: true };
      }
      let plan: Plan;
      try { plan = await this.plan(transaction); } catch (e) { return { ok: false, why: 'failed', title: transaction.title, error: errorText(e), trashFailed: false, rollback: { conflicts: [], moved: [] } }; }
      const r = await this.commit(plan, { title: transaction.title, kind: transaction.options.kind || 'action', undoOf: transaction.options.undoOf ? Number(transaction.options.undoOf) : null });
      if (!r.ok) return r;
      for (const [rule, id] of transaction.exceptions) this.plugin.rules.addException(rule, id);
      return { ...r, notes: transaction.notes, notStored: plan.notStored };
    } finally { this.locks.unlock(locked); }
  }
  private async editFiles(transaction: Transaction): Promise<Result> {
    // a `pending` transaction: each open note's file edited as the change leaves it, then checked (no commit, no
    // history); on the file's text with its marker lines, written back with its marks; a file whose text the plugin
    // does not know is left alone
    const paths: string[] = [], wc = this.plugin.workingCopies;
    for (const c of this.order(transaction)) {
      const cur = wc.markedText(c.path); if (cur === null) continue;
      const after = this.textAfter(c, cur);
      if (after === null || after === cur) continue;
      await wc.writeMarked(c.path, after, c.id); paths.push(c.path);
    }
    for (const p of paths) { const t = wc.markedText(p); if (t !== null) wc.validate(p, t); }
    this.plugin.note('tx-pending', { title: transaction.title, files: paths });
    return { ok: true, title: transaction.title, notes: transaction.notes, notStored: [] };
  }
  private order(transaction: Transaction) {
    // the commit order of the notes: link-note creates, edits, main-note creates, main-note trashes, link-note trashes
    const rank = (c: Change) => c.kind === 'create' ? (c.link ? 0 : 2) : c.kind === 'modify' ? 1 : (c.link ? 4 : 3);
    return [...transaction.changes.values()].filter(c => c.kind !== 'modify' || c.frontMatterOperations.length || c.bodyOps.length).sort((a, b) => rank(a) - rank(b));
  }
  private propertiesOf(text: string | null): FrontMatter | null {
    // the properties of a note's text (null when it has none, or they cannot be read)
    if (text === null) return null;
    const info = getFrontMatterInfo(text); if (!info.exists) return null;
    try { const v: unknown = parseYaml(info.frontmatter); return v && typeof v === 'object' && !Array.isArray(v) ? v as FrontMatter : null; } catch { return null; }
  }
  textAfter(c: Change, cur: string | null): string | null {
    // a note's text as the change leaves it: properties rewritten as Obsidian's processFrontMatter does (only when they
    // change), then the body edits
    if (c.kind === 'trash') return null;
    if (c.kind === 'create') return `---\n${stringifyYaml(c.frontMatter)}---\n${c.body}`;
    if (cur === null) throw new Error(`${c.path} is gone`);
    let text = cur;
    if (c.frontMatterOperations.length) {
      const info = getFrontMatterInfo(cur), m = (info.exists ? parseYaml(info.frontmatter) ?? {} : {}) as FrontMatter, was = JSON.stringify(m);
      for (const fn of c.frontMatterOperations) fn(m);
      if (JSON.stringify(m) !== was) text = info.exists ? cur.slice(0, info.from) + stringifyYaml(m) + cur.slice(info.to) : `---\n${stringifyYaml(m)}---\n${cur}`;
    }
    if (c.bodyOps.length) { const p = frontMatterText(text); let b = text.slice(p.length); for (const fn of c.bodyOps) b = fn(b); text = p + b; }
    return text;
  }
  private typeOfProperties(id: string, fm: FrontMatter | null | undefined): string | null {
    const s = this.plugin.store.schema;
    if (s.isSingleton(id)) return fm?.type === s.singletons[id].type ? s.singletons[id].type : null;
    return typeof fm?.type === 'string' ? fm.type : null;
  }
  private databaseRowsOf(id: string): TableRow[] {
    // the rows the database holds for a note: its object row, the pointers it holds, or a link note's link
    const out: TableRow[] = [], t = this.database.typeOf(id), ot = t ? this.layout.objectOfType(t) : null;
    if (ot) { const r = this.dbRow(ot.name, { id }); if (r) out.push({ table: ot.name, key: { id }, row: r, rank: -1 }); }
    for (const [i, l] of this.layout.links.entries()) for (const r of this.database.rowsWhere(l.name, l.linkNote ? 'link_note' : 'from_id', id)) out.push({ table: l.name, key: { from_id: r.from_id!, to_id: r.to_id! }, row: r, rank: i });
    const rank = this.layout.rankOf(SECTIONS);
    for (const s of this.database.sectionsOf(id)) out.push({ table: SECTIONS, key: { id: s.id }, row: { ...s }, rank });
    return out;
  }
  private rankOf(table: string) { return this.layout.rankOf(table); }
  private async plan(transaction: Transaction): Promise<Plan> {
    // the notes' texts and the row steps of a transaction, worked out before anything is written
    const store = this.plugin.store, notes: NoteStep[] = [], post = new Map<string, { fm: FrontMatter | null; text: string | null; pre: FrontMatter | null; preText: string | null; path: string; kind: Change['kind'] }>();
    for (const c of this.order(transaction)) {
      const cur = c.kind === 'create' ? this.readText(c.path) : this.baseText(c.id, c.path);
      if (c.kind === 'create' && cur !== null) throw new Error(`${c.path} already exists`);
      if (c.kind === 'trash' && cur === null) throw new Error(`${c.path} is gone`);
      const after = this.textAfter(c, cur);
      post.set(c.id, { fm: c.kind === 'create' ? c.frontMatter : this.propertiesOf(after), text: after, pre: this.propertiesOf(cur), preText: cur, path: c.path, kind: c.kind });
      if (after !== cur) notes.push({ id: c.id, path: c.path, before: cur, after });
    }
    // an object's type as the transaction leaves it (the notes it changes; the others as Obsidian has them, else the database)
    const typeOf: TypeOf = id => {
      const p = post.get(id); if (p) return this.typeOfProperties(id, p.fm);
      if (!store.exists(id)) return null;
      return this.typeOfProperties(id, store.frontMatter(id)) ?? this.database.typeOf(id);
    };
    const consider = new Map<string, { t: string; k: Row }>(), after = new Map<string, Row>(), notStored: { id: string; problem: string }[] = [], dropped: string[] = [];
    const add = (r: TableRow) => { const ks = keyText(r.table, r.key); consider.set(ks, { t: r.table, k: r.key }); after.set(ks, r.row); };
    const own = (r: TableRow) => consider.set(keyText(r.table, r.key), { t: r.table, k: r.key });
    // the bridge: objects the database does not have yet (notes made or changed outside the plugin) are
    // imported as they are now, outside the history, so the steps start from what the notes said before,
    // with their sections, worked out first, so the notes this transaction changes match their sections to these
    const bridge = new Map<string, Row>(), bridgeRows: TableRow[] = [], bridgedOf = new Map<string, TableRow[]>();
    const importNow = async (id: string, fm: FrontMatter | null | undefined, text: string | null, path: string) => {
      if (this.database.exists(id) || bridge.has(keyText('?', { id })) || text === null) return;
      const rows = this.rows.rowsOf(id, path, fm, text, typeOf).rows, obj = rows.find(r => r.rank === -1);
      if (!obj) return;
      const own = [obj, ...rows.filter(r => r.table === SECTIONS)];
      for (const r of own) { bridge.set(keyText(r.table, r.key), r.row); bridgeRows.push(r); }
      bridge.set(keyText('?', { id }), obj.row); bridgedOf.set(id, own);
    };
    for (const [id, p] of post) if (p.kind !== 'create' && p.pre) await importNow(id, p.pre, p.preText, p.path);
    for (const [id, p] of post) {
      const br = bridgedOf.get(id);
      const nr = this.rows.rowsOf(id, p.path, p.fm, p.text ?? '', typeOf);
      // a note whose properties cannot be rows (a value of the wrong type) is written, and its rows are left as they are
      if (nr.problem) { notStored.push({ id, problem: nr.problem }); continue; }
      dropped.push(...nr.dropped.map(d => `${id} ${d}`));
      for (const r of [...this.databaseRowsOf(id), ...br ?? []]) own(r);
      for (const r of nr.rows) add(r);
      // a deleted object: the links still pointing at it go from the database
      if (p.fm === null && p.kind === 'trash') for (const [i, l] of this.layout.links.entries()) for (const col of ['from_id', 'to_id']) for (const r of this.database.rowsWhere(l.name, col, id)) own({ table: l.name, key: { from_id: r.from_id!, to_id: r.to_id! }, row: r, rank: i });
      // a created (or restored) object: links in notes the transaction does not change that now have both ends
      if (p.kind === 'create' && nr.table && 'columns' in nr.table) for (const l of this.layout.links) {
        for (const e of [...store.incoming.get(l.name)?.get(id) || [], ...store.outgoing.get(l.name)?.get(id) || []]) {
          const holder = e.via || e.from; if (transaction.changes.has(holder)) continue;
          const r = this.rows.linkRow(l, e, typeOf, e.via ? store.frontMatter(e.via) ?? null : null);
          if (r && typeof r !== 'string') add(r);
        }
      }
    }
    const present = new Set([...post].filter(([, p]) => p.kind !== 'trash' && p.fm).map(([id]) => id));
    for (const [ks, row] of after) {
      if (!ks.includes('"from_id"')) continue;
      for (const end of [String(row.from_id), String(row.to_id)]) {
        if (present.has(end) || this.database.exists(end)) continue;
        const f = store.file(end); if (f) await importNow(end, store.frontMatter(end), await this.plugin.app.vault.cachedRead(f), f.path);
      }
    }
    // the steps: every row a changed note held or now stands for, where before and after differ
    const steps: (RowStep & { rank: number })[] = [];
    for (const [ks, { t, k }] of consider) {
      const b = bridge.get(ks) ?? this.dbRow(t, k), a = after.get(ks) ?? null;
      if (!sameRow(b, a)) steps.push({ t, k, b, a, rank: this.rankOf(t) });
    }
    return { notes, rows: sortSteps(steps).map(({ t, k, b, a }) => ({ t, k, b, a })), bridge: bridgeRows, notStored, dropped };
  }
  private applyRows(steps: RowStep[]) {
    // the notes whose text the steps change get their link index rows made again from the text the steps leave (inside
    // the same SQLite transaction, also for a dry run or a rolled-back read)
    for (const s of steps) { if (s.a === null) this.database.remove(s.t, s.k); else this.database.put(s.t, s.k, s.a); }
    this.links.rebuild(this.links.notesOf(steps));
    if (steps.some(s => s.t === SECTIONS && (s.a === null || s.b === null || s.a.name !== s.b.name))) this.sectionsRenamed = true;
  }
  // ==== END GROUP: One transaction: plan ====
  // ==== GROUP: One transaction: write ====
  // What: section links redrawn, steps inverted, the commit (rows then notes), the notes put back after a failure
  // Kind: Transactions engine (steps 4-5)
  // Why grouped: the write and its rollback
  private redrawSectionLinks() {
    // after a write that is kept: links to sections drawn again when a section's name changed or a section went or came
    // back
    if (!this.sectionsRenamed) return; this.sectionsRenamed = false; this.plugin.redrawSectionLinks();
  }
  private inverse(c: Changes): Changes { return { rows: [...c.rows].reverse().map(s => ({ t: s.t, k: s.k, b: s.a, a: s.b })), notes: [...c.notes].reverse().map(s => ({ ...s, before: s.after, after: s.before })) }; }
  private async commit(plan: Plan, h: { title: string; kind: string; undoOf: number | null }): Promise<Result> {
    // steps 4 and 5: the rows in one SQLite transaction, then the notes from it
    const debug = this.plugin.debug, changes: Changes = { rows: plan.rows, notes: plan.notes };
    let n: number;
    try {
      n = this.database.transaction(() => {
        for (const r of plan.bridge) this.database.put(r.table, r.key, r.row);
        this.links.rebuild(this.links.notesOf(plan.bridge.map(r => ({ t: r.table, k: r.key, a: r.row }))));
        this.applyRows(plan.rows);
        const id = this.database.addHistory({ at: nowStamp(), title: h.title, kind: h.kind, undo_of: h.undoOf, changes: JSON.stringify(changes) });
        if (h.undoOf !== null) this.database.setUndoneBy(h.undoOf, id);
        this.database.setMeta(PENDING, String(id));
        // for the crash check: hold the SQLite transaction open (nothing committed) with the main thread busy
        if (debug.spinInDbMs) { const ms = debug.spinInDbMs; debug.spinInDbMs = 0; nodeFs.writeFileSync(`${this.database.path}.spinning`, String(Date.now())); const until = Date.now() + ms; while (Date.now() < until) { /* busy */ } }
        return id;
      }, { deferForeignKeys: true });
      this.plugin.store.reload(this.touched([...plan.bridge.map(r => ({ t: r.table, k: r.key, a: r.row })), ...plan.rows]));
    } catch (e) {
      const p = problemOf(e);
      if (p) { this.plugin.note('refused', [p]); return { ok: false, why: 'refused', problems: [p] }; }
      console.error('PN transaction: database write failed', e);
      return { ok: false, why: 'failed', title: h.title, error: errorText(e), trashFailed: false, rollback: { conflicts: [], moved: [] } };
    }
    const written: NoteStep[] = [], waits: Promise<unknown>[] = [], total = plan.notes.length;
    this.plugin.busy = (this.plugin.busy || 0) + 1;
    try {
      for (const [i, s] of plan.notes.entries()) {
        if (total >= 200 && i % 50 === 0) this.onProgress?.(h.title, i, total);
        if (debug.failAtStep === i + 1) { debug.failAtStep = 0; throw new Error(`Injected failure at step ${i + 1}`); }
        if (debug.pauseAtStep === i + 1) { debug.pauseAtStep = 0; this.plugin.note('tx-paused', { n, step: i + 1 }); await sleep(debug.pauseMs || 60000); }
        if (!this.writesFile(s)) continue; // a closed working copy: the database holds it, no file
        // an open note the database holds gets the pieces that changed, not its whole text
        if (s.after !== null && this.plugin.workingCopies.entries.has(s.path) && this.plugin.workingCopies.inDatabase(s.id)) { await this.plugin.workingCopies.patch(s.path); continue; }
        if (s.after !== null) waits.push(this.plugin.awaitIndexed(s.path));
        await this.putText(s.path, s.after, s.id);
        written.push(s);
      }
    } catch (e) {
      if (total >= 200) this.onProgress?.(h.title, null, total);
      this.plugin.busy--;
      for (const s of plan.notes.slice(written.length)) this.plugin.resolveWaiters(s.path);
      const rollback = await this.putBack(written);
      try {
        this.database.transaction(() => {
          this.applyRows(this.inverse(changes).rows);
          if (h.undoOf !== null) this.database.setUndoneBy(h.undoOf, null);
          this.database.deleteHistory(n); this.database.deleteMeta(PENDING);
        }, { deferForeignKeys: true });
        this.plugin.store.reload(this.touched(plan.rows));
        await this.plugin.workingCopies.patchAll(); // open notes patched before the failure: back in step with the rows
      } catch (e2) { console.error('PN transaction: could not take the rows back; the notes are written again at the next start', e2); }
      this.plugin.note('tx-rolledback', { title: h.title, error: errorText(e), rollback });
      return { ok: false, why: 'failed', title: h.title, error: errorText(e), trashFailed: e instanceof TrashFailed, rollback };
    }
    if (total >= 200) this.onProgress?.(h.title, null, total);
    this.plugin.busy--;
    this.plugin.workingCopies.afterWrite(written, plan.notStored);
    // every other open note whose pieces the database changed (rows held for it by other notes): written in place
    await this.plugin.workingCopies.patchAll();
    this.database.deleteMeta(PENDING);
    this.database.trimHistory(Math.max(1, Number(this.plugin.settings.undoHistory) || 100));
    await Promise.race([Promise.all(waits), sleep(4000)]);
    this.plugin.store.version++; this.plugin.bump(); this.redrawSectionLinks();
    this.plugin.note('tx', { title: h.title, n, notes: plan.notes.length, files: written.length, rows: plan.rows.length, bridge: plan.bridge.length });
    return { ok: true, n, title: h.title, notes: [], notStored: [] };
  }
  private async putBack(written: NoteStep[]): Promise<Rollback> {
    // the notes written so far put back, newest first, only where a note is as the step left it
    const conflicts: string[] = [], moved: string[] = [];
    for (const s of [...written].reverse()) {
      const cur = this.readText(s.path);
      if (cur === s.before) continue;
      if (cur !== s.after) { conflicts.push(s.path); continue; }
      try { await this.putText(s.path, s.before, s.id); } catch (e) {
        if (!(e instanceof TrashFailed)) throw e;
        if (await this.moveAside(s.path)) moved.push(s.path); else conflicts.push(s.path);
      }
    }
    return { conflicts, moved };
  }
  // ==== END GROUP: One transaction: write ====
  // ==== GROUP: Crash recovery ====
  // What: notes left unwritten by a crash written from the history entry
  // Kind: Transactions engine (start-up)
  // Why grouped: one start-up step
  recover(): Promise<{ title: string; written: string[]; conflicts: string[] } | null> {
    return this.queue('recover', async () => {
      const p = this.database.meta(PENDING); if (!p) return null;
      const h = this.database.historyRow(Number(p));
      if (!h) { this.database.deleteMeta(PENDING); return null; }
      const c = JSON.parse(h.changes) as Changes, written: string[] = [], conflicts: string[] = [];
      for (const s of c.notes) {
        if (s.after !== null && this.plugin.workingCopies.entries.has(s.path) && this.plugin.workingCopies.inDatabase(s.id)) continue; // patched below
        if (!this.writesFile(s) || this.readText(s.path) === s.after) continue;
        try { await this.putText(s.path, s.after, s.id); written.push(s.path); } catch (e) { console.error('PN recover', s.path, e); conflicts.push(s.path); }
      }
      written.push(...await this.plugin.workingCopies.patchAll());
      this.database.deleteMeta(PENDING);
      this.plugin.note('recovered', { n: h.n, written, conflicts });
      return { title: h.title, written, conflicts };
    });
  }
  // ==== END GROUP: Crash recovery ====
  // ==== GROUP: Undo and Redo ====
  // What: undo an entry, typing in its way, changed since, the last undoable / redoable, the history list
  // Kind: Transactions engine (Undo)
  // Why grouped: everything read from or done with the history table
  undo(n: number): Promise<Result> {
    return this.queue('undo', async () => {
      const h = this.database.historyRow(n); if (!h) return { ok: false, why: 'nothing' };
      const kind = h.kind === 'undo' ? 'redo' : 'undo', entry = { n, title: h.title, kind: h.kind };
      const c = JSON.parse(h.changes) as Changes, paths = c.notes.map(s => s.path);
      this.locks.lock(paths);
      try {
        await this.flush();
        for (const s of c.rows) if (!sameRow(this.database.row(s.t, s.k), s.a)) { const id = this.noteOfStep(s) ?? String(s.k.id ?? s.k.from_id ?? s.k.section); return { ok: false, why: 'changed', title: h.title, what: this.plugin.titleOf(id), entry }; }
        const inv = this.inverse(c);
        // an open note's typing blocks it only in the pieces it changes
        const typed = this.typedOver(inv);
        if (typed) return { ok: false, why: 'typed', title: h.title, what: typed.what, pieces: typed.pieces, entry };
        for (const s of c.notes) if (!(this.plugin.workingCopies.entries.has(s.path) && this.plugin.workingCopies.inDatabase(s.id)) && this.changedSince(s)) return { ok: false, why: 'changed', title: h.title, what: this.plugin.titleOf(s.id), entry };
        const r = await this.commit({ ...inv, bridge: [], notStored: [], dropped: [] }, { title: kind === 'redo' ? h.title.replace(/^Undo: /, '') : `Undo: ${h.title}`, kind, undoOf: n });
        return r.ok ? { ...r, entry } : r.why === 'failed' ? { ...r, title: h.title, entry } : r;
      } finally { this.locks.unlock(paths); }
    });
  }
  private typedOver(c: Changes): { what: string; pieces: string[] } | null {
    // the first open note whose file has typing (modified pieces) in a piece these row steps would change, with those
    // pieces; null when there is none. Worked out on the database as the steps would leave it (a dry run). A note the
    // steps remove (Undo of a create) is not asked: it goes with its file and the typing in it
    const wc = this.plugin.workingCopies, ids = this.touched(c.rows);
    // a log entry's text is also a piece of its task's open copy (typing in its region blocks too)
    for (const id of [...ids]) { const t = wc.taskOfEntry(id); if (t) ids.add(t); }
    for (const id of ids) {
      const e = wc.entryOf(id); if (!e || !wc.inDatabase(id)) continue;
      const removed = c.rows.some(s => s.a === null && s.k.id === id && !!this.layout.object(s.t));
      if (removed) continue;
      const text = wc.markedText(e.path); if (text === null) continue;
      const m = wc.modifiedOf(e, text); if (!m.props.length && !m.sections.length && !m.added.length && !m.order && !m.broken) continue;
      const now = wc.dbPieces(id); let after: ReturnType<typeof wc.dbPieces> = null;
      try { after = this.database.peek(() => { this.applyRows(c.rows); return wc.dbPieces(id); }); } catch { continue; }
      if (!now || !after) continue;
      const p = diffPieces(now, after), file = wc.filePieces(e, text);
      const props = p.props.filter(k => m.broken || m.props.includes(k)), secs = p.sections.filter(x => m.sections.includes(x));
      const added = p.added.length && m.added.some(i => after.sections.some((s, j) => p.added.includes(j) && s.name === file.sections[i]?.name));
      if (props.length || secs.length || added) return { what: this.plugin.titleOf(id), pieces: [...props, ...secs.map(x => `§${pieceLabel(now.sections.find(s => s.id === x))}`), ...(added ? ['§(new)'] : [])] };
    }
    return null;
  }
  private changedSince(s: NoteStep): boolean {
    // a note an Undo would write is not as the action left it. A working copy is judged by its rows (checked before)
    // and by being in step with them (not blocked); a closed one has no file to judge; other notes by their text
    const wc = this.plugin.workingCopies, e = wc.entries.get(s.path), cur = e ? wc.markedText(s.path) : this.readText(s.path);
    if (e) return e.state !== 'clean' || cur !== e.base;
    if (cur === null) return s.after !== null && !wc.managedText(s.id, s.after);
    if (s.after !== null && wc.managedText(s.id, s.after)) return false;
    return cur !== s.after;
  }
  lastUndoable(): number | null { const h = this.database.historyRows(); for (let i = h.length - 1; i >= 0; i--) { const e = h[i]!; if (e.kind !== 'undo' && e.undone_by === null) return e.n; } return null; }
  lastRedoable(): number | null {
    // newest first: redos are skipped, an undo not yet redone is the answer, an action not undone ends the search (a
    // new action after an undo means there is nothing to redo)
    const h = this.database.historyRows(); for (let i = h.length - 1; i >= 0; i--) { const e = h[i]!; if (e.kind === 'redo') continue; if (e.kind === 'undo') { if (e.undone_by === null) return e.n; continue; } if (e.undone_by === null) return null; } return null;
  }
  historyEntries(): HistoryEntry[] {
    return this.database.historyRows().map(h => {
      const c = JSON.parse(h.changes) as Changes;
      return { id: String(h.n), title: h.title, at: h.at, kind: h.kind, undoOf: h.undo_of === null ? null : String(h.undo_of), steps: c.notes.map(s => ({ path: s.path, before: s.before, after: s.after })), ...(h.undone_by === null ? {} : { undoneBy: String(h.undone_by) }) };
    });
  }
  pending(): string[] { const p = this.database.meta(PENDING); return p ? [p] : []; }
  // ==== END GROUP: Undo and Redo ====
}
// ==== GROUP: Plan type ====
// What: what plan() returns
// Kind: Definition (type)
// Why grouped: one local type
interface Plan { notes: NoteStep[]; rows: RowStep[]; bridge: TableRow[]; notStored: { id: string; problem: string }[]; dropped: string[] }
// ==== END GROUP: Plan type ====
