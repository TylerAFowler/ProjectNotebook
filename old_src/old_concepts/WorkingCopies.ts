// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Working copies: a note's file exists only while a tab shows it, and is committed to the database from there.
import { Notice, TFile, MarkdownView, getFrontMatterInfo, parseYaml, stringifyYaml } from 'obsidian';
import type { OpenViewState, WorkspaceLeaf, PaneType } from 'obsidian';
import { createHash } from 'crypto';
import { VIEW, PNOTE } from '../shared/constants';
import { plural, idOfPath } from '../shared/util';
import { brokenReason } from '../relationships/Store';
import { Transaction as EditorTransaction } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';
import { problemOf } from './transactions/TransactionManager';
import type { RowStep, OtherNote } from './transactions/TransactionManager';
import { Transaction } from './transactions/Transaction';
import type { Change } from './transactions/types';
import { piecesOf, piecesOfRows, diff, compose, textOf, edits, applyEdits, emptyDiff, takeAll, takeNothing, emptyTake, pieceNames, stable, propsOfText, bodyOfText, sameSection } from './Pieces';
import type { Pieces, PieceDiff, Take } from './Pieces';
import { plainOf, markedOf, hasMarkChars, splitLog, joinLog } from '../Concept/Section';
import type { Mark, LogText } from '../Concept/Section';
import { withLog } from './Pieces';
import { setMarks, ownChange } from '../editor/sectionMarkers';
import { frontMatterText } from '../Concept/propertyValues';
import type { FrontMatter } from '../Concept/propertyValues';
import type { Database, Row, WorkingCopyRow, WorkingCopyProblem } from '../database/Database';
import type { Layout } from '../database/Layout';
import type { TypeOf, TableRow } from '../database/NoteRows';
import type ProjectNotebook from '../ProjectNotebook';

// ==== GROUP: Results and helpers ====
// What: an import result; the structural pieces of a text; piece set helpers; problems, hashes, text columns; a file's text with and without marks
// Kind: Definition (types) and helpers
// Why grouped: what the class below is built on
export interface ImportResult { ok: boolean; problems: WorkingCopyProblem[]; steps: number; n?: number | null; others?: string[] }
export function structuralOf(text: string): string {
  // the structural pieces of a note's text as one comparable text: its properties (the title is one), keys in any
  // order; properties that cannot be read as their raw lines. Sections are not structural: no constraint reads a note's
  // text, so a commit can only be refused for its properties, and a save that changed sections alone needs no check
  const p = propsOfText(text); if (p) return stable(p);
  const info = getFrontMatterInfo(text); return `unreadable:${info.exists ? info.frontmatter : ''}`;
}
function intersect(a: PieceDiff | Take, b: PieceDiff | Take, aSrc: Pieces | null, bSrc: Pieces | null): Take {
  // the pieces of `a` also in `b` (property keys, sections by ID); new sections: those of `a` whose name a new section
  // of `b` also has (the same section added on both sides)
  const hs = new Set(b.added.map(i => bSrc?.sections[i]?.name ?? '\u0000'));
  return { props: a.props.filter(k => b.props.includes(k)), sections: a.sections.filter(x => b.sections.includes(x)), added: a.added.filter(i => hs.has(aSrc?.sections[i]?.name ?? '\u0001')), order: false };
}
const minus = (a: Take, b: Take): Take => ({ props: a.props.filter(k => !b.props.includes(k)), sections: a.sections.filter(x => !b.sections.includes(x)), added: [], order: a.order && !b.order });
// a reason string from NoteRows ("C-rule: what") as a problem
const problemOfText = (s: string): WorkingCopyProblem => { const m = s.match(/^(C-[\w-]+):\s*(.*)$/); return m ? { rule: m[1]!, message: m[2]! } : { rule: 'C-property-type', message: s }; };
// a text's hash, to know a file's text again (the marks kept for it)
export const hashOf = (text: string) => createHash('sha1').update(text, 'utf8').digest('hex');
// a text column's value ('' when it is not text)
const str = (v: unknown) => typeof v === 'string' ? v : '';
export const OUTSIDE: WorkingCopyProblem = { rule: 'C-outside', message: 'this file no longer matches what Project Notebook last saved (changed outside the plugin)' };
// a file's text: as the file has it (`plain`), and with its sections' marker lines (`marked`, null: the plugin does not
// know this text: changed outside the plugin)
export interface NoteFile { plain: string; marked: string | null }
// ==== END GROUP: Results and helpers ====

export class WorkingCopies {
  // the database is the truth; a note's file exists only while a tab shows it (Git's working tree: the database is the
  // repository, a file is a note checked out to work on). Opening a note writes its file from the database first
  // (through the transaction queue). Only a `.pnote` is ever a working copy (`.md` files are user files); pages,
  // Archive and types outside the prototype keep their files. The working_copy table holds which files are working
  // copies, the text each was last in step with (`base`) and blocked problems.
  // A working copy is a long-running transaction (EF's change tracker): while its file exists the file wins. A save is
  // checked against the database (nothing written; blocked with its problems when it would be refused), only when its
  // structural pieces changed. The file is committed when no tab shows it any more (then removed), before an action
  // that changes it, on Ctrl+S, and at start-up for files no restored tab shows; a refused commit leaves it blocked.
  // Tracking is per piece (each property, the title, each section; Pieces.ts): reads of an open note take modified
  // pieces from the file and the rest from the database; a commit writes only the modified pieces as one history entry,
  // with every note the relationship hooks change. After the database changes a note that has a file, the changed
  // pieces are written into it in place (`patch`), never over typing.
  // A file holds only text: the plugin keeps where each section starts in it (`marks`, by the text's hash). A file
  // whose text the plugin does not know is `outside`: nothing committed; its tabs show a red bar with "Discard changes"
  // or "Keep as the note's text". A task's working copy also holds its log entries' texts after its sections; a commit
  // writes changed entries into their own rows in the same transaction and history entry (`entryOthers`).
  // ==== GROUP: State and constructor ====
  // What: the records, open holds, last imports and checks, known marks, the log; store and manager shortcuts
  // Kind: State
  // Why grouped: what the class keeps
  plugin: ProjectNotebook; database: Database; layout: Layout;
  entries = new Map<string, WorkingCopyRow>();
  opening = new Map<string, number>();   // paths not to close now: written for an open that has not reached its tab yet, or a view still saving them as it closes
  tried = new Map<string, string>();     // path -> the text last imported or refused (the same save is not imported twice)
  noticed = new Map<string, string>();   // path -> the blocked text a "kept" notice was shown for
  lastChecked = new Map<string, string>(); // path -> the structural pieces (structuralOf) of the text last checked (a dry run or a commit)
  known = new Map<string, { hash: string; marks: Mark[] }[]>(); // path -> the marks of the file's texts the plugin knows, newest first
  private checkQueued = false;
  log: { at: number; event: string; path: string; extra?: unknown }[] = []; // for the checks
  constructor(plugin: ProjectNotebook, database: Database, layout: Layout) {
    this.plugin = plugin; this.database = database; this.layout = layout;
    for (const e of database.workingCopies()) {
      this.entries.set(e.path, e); plugin.store.fileTruth.add(e.id);
      if (e.marks?.hash && Array.isArray(e.marks.marks)) this.known.set(e.path, [{ hash: e.marks.hash, marks: e.marks.marks }]);
    }
  }
  private note(event: string, path: string, extra?: unknown) { this.log.push({ at: Date.now(), event, path, extra }); if (this.log.length > 400) this.log.shift(); this.plugin.note('wc-' + event, { path, extra }); }
  private get store() { return this.plugin.store; }
  private get tm() { return this.plugin.transactions; }
  // ==== END GROUP: State and constructor ====
  // ==== GROUP: Which notes are working copies ====
  // What: properties of a text; notes the database holds; working-copy files; sectioned notes; blocked copies; a note's record
  // Kind: Queries (working copies)
  // Why grouped: what decides whether a file is a working copy
  propertiesOf(text: string): FrontMatter | null {
    const info = getFrontMatterInfo(text); if (!info.exists) return null;
    try { const v: unknown = parseYaml(info.frontmatter); return v && typeof v === 'object' && !Array.isArray(v) ? v as FrontMatter : null; } catch { return null; }
  }
  managedProps(id: string, fm: FrontMatter | null | undefined): boolean {
    // properties that make a note one the database holds: an object of a (non-singleton) table, or a link note of its
    // relationships
    const schema = this.store.schema;
    if (!fm || schema.isSingleton(id)) return false;
    if (fm.type === schema.linkNotes.note_type) return typeof fm.rel === 'string' && !!this.layout.link(fm.rel)?.linkNote;
    const t = typeof fm.type === 'string' ? this.layout.objectOfType(fm.type) : null;
    return !!t && !t.singleton;
  }
  managedText(id: string, text: string) { return this.managedProps(id, this.propertiesOf(text)); }
  inDatabase(id: string) {
    // the database holds this ID as an object (not a singleton) or a link note
    return !this.store.schema.isSingleton(id) && (this.store.held.has(id) || this.store.fromDatabase(id) !== null);
  }
  managedFile(path: string, text: string) {
    // a `.pnote` whose text, entry or ID makes it a working copy (never a Markdown file)
    if (!path.endsWith(`.${PNOTE}`)) return false; const id = idOfPath(path); return this.entries.has(path) || this.managedText(id, text) || this.inDatabase(id);
  }
  sectioned(path: string) {
    // a note whose text has sections (an object the database holds; link notes have none)
    if (!path.endsWith(`.${PNOTE}`)) return false; const id = idOfPath(path); return !this.store.isLinkNote(id) && this.inDatabase(id);
  }
  blocked() { return [...this.entries.values()].filter(e => e.state !== 'clean'); }
  isBlocked(id: string) { for (const e of this.entries.values()) if (e.id === id && e.state !== 'clean') return e; return null; }
  entryOf(id: string) { for (const e of this.entries.values()) if (e.id === id) return e; return null; }
  // ==== END GROUP: Which notes are working copies ====
  // ==== GROUP: Marks of a file's texts ====
  // What: where sections start in each text of a file the plugin knows; reading and writing a file with its marks; marks changed in an editor; a file marked outside
  // Kind: Files (marks)
  // Why grouped: everything about section marks in files
  marksFor(path: string, plain: string): Mark[] | null {
    // the marks of this text of the file, as the plugin last knew them (null: not known). Never for a file outside
    if (this.entries.get(path)?.state === 'outside') return null;
    if (!this.sectioned(path)) return [];
    const h = hashOf(plain), k = this.known.get(path)?.find(x => x.hash === h);
    return k ? k.marks.map(m => ({ ...m })) : null;
  }
  remember(path: string, plain: string, marks: readonly Mark[]) {
    // a text of this file and its marks: kept (the newest four texts per file), and saved with the working copy
    if (this.entries.get(path)?.state === 'outside') return;
    const hash = hashOf(plain), list = (this.known.get(path) ?? []).filter(x => x.hash !== hash);
    list.unshift({ hash, marks: marks.map(m => ({ ...m })) }); this.known.set(path, list.slice(0, 4));
    const e = this.entries.get(path); if (e) { e.marks = { hash, marks: marks.map(m => ({ ...m })) }; this.database.putWorkingCopy(e); }
  }
  readNote(path: string): NoteFile | null {
    // the file's text, with its marker lines when the plugin knows its marks (null: no file). A file that holds marker
    // lines itself is in the plugin's own text of a note (what the conversion writes for the database build): read as
    // it is
    const plain = this.tm.readText(path); if (plain === null) return null;
    if (!this.sectioned(path) || hasMarkChars(plain)) return { plain, marked: plain };
    const marks = this.marksFor(path, plain);
    return { plain, marked: marks ? markedOf(plain, marks, frontMatterText(plain).length) : null };
  }
  markedText(path: string): string | null {
    // the file's text with its marker lines (null: no file, or a text the plugin does not know)
    return this.readNote(path)?.marked ?? null;
  }
  async writeMarked(path: string, marked: string, id: string) {
    // a note's text (with marker lines) written as its file: the text without them, its marks remembered first (so an
    // editor reloading the file finds them)
    const p = plainOf(marked); this.remember(path, p.text, p.marks);
    await this.tm.putText(path, p.text, id);
    const e = this.entries.get(path); if (e) this.remember(path, p.text, p.marks);
    return p;
  }
  rememberEditor(path: string, plain: string, cm: EditorView | null) {
    // a save of our editor (TitledView.getViewData): the text it saves and the marks it has for it
    const st = cm ? this.plugin.sectionMarkers.state(cm) : null;
    if (!st?.ready || !this.sectioned(path) || cm!.state.doc.length !== plain.length) return;
    this.remember(path, plain, st.marks);
  }
  async marksChanged(cm: EditorView) {
    // the marks changed in an editor with no change to the text (our UI: rename, delete, add): saved, then checked
    const path = this.plugin.sectionMarkers.pathOf(cm); if (!path) return;
    const view = this.plugin.viewOfEditor(cm);
    if (view) { try { await view.save(); } catch (e) { console.error('PN save', path, e); } }
    const st = this.plugin.sectionMarkers.state(cm), disk = this.tm.readText(path);
    if (st?.ready && disk !== null && disk === cm.state.doc.toString()) this.remember(path, disk, st.marks);
    this.tried.delete(path);
    this.plugin.rerenderReading(path);
    await this.onChanged(path);
  }
  private markOutside(path: string, id: string) {
    // the file no longer matches what the plugin last saved. Nothing committed; its editors show no markers
    const e = this.entries.get(path), was = e?.state;
    const n: WorkingCopyRow = { path, id, base: e?.base ?? this.freshBase(id)?.base ?? '', state: 'outside', problems: [OUTSIDE], opened: e?.opened ?? new Date().toISOString(), marks: e?.marks };
    this.entries.set(path, n); this.database.putWorkingCopy(n); this.refreshReads(n);
    this.plugin.sectionMarkers.put(path, { marks: [], ready: false });
    this.changed([id]);
    if (was !== 'outside') { const t = this.tm.readText(path); this.note('outside', path, { hash: t === null ? null : hashOf(t).slice(0, 10), known: (this.known.get(path) ?? []).map(k => k.hash.slice(0, 10)), editors: this.plugin.sectionMarkers.viewsOf(path).map(v => ({ ready: this.plugin.sectionMarkers.state(v)?.ready ?? null, same: t !== null && v.state.doc.toString() === t })) }); }
  }
  // ==== END GROUP: Marks of a file's texts ====
  // ==== GROUP: Records ====
  // What: a working copy's record put and removed
  // Kind: State (working copies)
  // Why grouped: the two record writers
  private put(e: WorkingCopyRow) {
    // a working copy's note is read from its file while it has one (the file wins)
    const old = this.entries.get(e.path); if (!e.marks && old?.marks) e.marks = old.marks; this.entries.set(e.path, e); this.database.putWorkingCopy(e); this.refreshReads(e);
  }
  private remove(path: string) {
    const e = this.entries.get(path); if (!e) return;
    this.entries.delete(path); this.database.removeWorkingCopy(path); this.tried.delete(path); this.noticed.delete(path); this.lastChecked.delete(path); this.known.delete(path);
    if (![...this.entries.values()].some(x => x.id === e.id)) {
      const had = this.store.fileTruth.delete(e.id) || this.store.pieceProps.delete(e.id); this.store.textPending.delete(e.id);
      if (had) this.store.reload([e.id]);
    }
  }
  // ==== END GROUP: Records ====
  // ==== GROUP: Database pieces ====
  // What: the database's note as pieces
  // Kind: Queries (pieces)
  // Why grouped: one read
  dbPieces(id: string): Pieces | null {
    // the database's note as pieces (null: it does not hold it); a task with its log entries
    const d = this.store.fromDatabase(id), type = d ? this.database.typeOf(id) : null, t = type ? this.layout.objectOfType(type) : null;
    return d ? withLog(piecesOfRows(id, d.fm, t ? this.database.ownText(t.name, id) ?? '' : '', this.database.sectionsOf(id)), this.logOf(id)) : null;
  }
  // ==== END GROUP: Database pieces ====
  // ==== GROUP: Log entries in a task's working copy ====
  // What: whether a note has a Log, its entries, an entry's task, the text with entries, entries as other notes of a commit, copies that follow, which place edits an entry
  // Kind: LogEntry (working copies)
  // Why grouped: everything about a task's Log in its file; candidate for Concept/LogEntry/
  hasLog(id: string) {
    // the database holds this note as a task (its working copy holds its log entries after its text)
    const t = this.database.typeOf(id); return !!t && this.layout.objectOfType(t)?.name === 'Task';
  }
  logOf(id: string): LogText[] {
    // a task's log entries as the database holds them, newest first (date, then created, then ID: as logEntriesOf),
    // each with its text. Read from the database itself, so also inside a dry run
    if (!this.hasLog(id)) return [];
    const rows = this.database.rowsWhere('LogEntryOf', 'to_id', id).map(r => this.database.row('LogEntry', { id: str(r.from_id) })).filter((r): r is Row => !!r);
    const key = (r: Row) => `${str(r.date)}|${str(r.created)}|${str(r.id)}`;
    return rows.sort((a, b) => key(b).localeCompare(key(a))).map(r => ({ id: str(r.id), text: str(r.text) }));
  }
  taskOfEntry(id: string): string | null {
    // the task an entry belongs to (the database's)
    const r = this.database.rowsWhere('LogEntryOf', 'from_id', id)[0]; return r ? str(r.to_id) || null : null;
  }
  dbText(id: string): string | null {
    // the database's text of a note as its working copy holds it: a task's with its log entries
    const t = this.store.databaseText(id); return t === null ? null : joinLog(t, this.logOf(id));
  }
  private entryOthers(entries: readonly LogText[]): OtherNote[] {
    // the log entries whose text a commit of their task's working copy changes, as other notes of that commit (each its
    // own row with the new text), so they go in the same SQLite transaction and history entry
    const out: OtherNote[] = [];
    for (const x of entries) {
      const before = this.store.databaseText(x.id); if (before === null || this.database.ownText('LogEntry', x.id) === x.text) continue;
      const after = frontMatterText(before) + x.text, path = this.store.pathOf(x.id), r = this.rowsFor(path, after);
      if (r.rows) out.push({ id: x.id, path, before, after, rows: r.rows });
    }
    return out;
  }
  private linkedCopies(id: string, steps: readonly RowStep[]): string[] {
    // the other open copies a commit of this note changes besides the notes it names: a log entry's text is also a
    // piece of its task's open copy, which then follows (the callers patch every open copy when this is not empty)
    if (!steps.length || this.plugin.nameOf(id) !== 'LogEntry') return [];
    const task = this.taskOfEntry(id); return task && this.entryOf(task) ? [task] : [];
  }
  regionModified(task: string, entry: string): boolean {
    // a log entry's text in its task's open copy differs from that copy's base (typed there and not committed: in an
    // editor, saved or not, or in the file); false when the task's copy does not hold it. For the rule of one place
    // editing an entry at a time
    const e = this.entryOf(task); if (!e || e.state === 'outside') return false;
    const base = this.baseLog(e).get(entry); if (base === undefined) return false;
    for (const cm of this.plugin.sectionMarkers.viewsOf(e.path)) { const t = this.plugin.sectionMarkers.regionText(cm, entry); if (t !== null) return t !== base; }
    const f = this.markedText(e.path); if (f === null) return false;
    const now = splitLog(f).entries.find(x => x.id === entry); return !!now && now.text !== base;
  }
  ownTextModified(entry: string): boolean {
    // an entry's own working copy (its own tab) has its text modified (in an editor not saved yet, or in its file)
    const e = this.entryOf(entry); if (!e || e.state === 'outside') return false;
    const base = bodyOfText(e.base);
    for (const cm of this.plugin.sectionMarkers.viewsOf(e.path)) return bodyOfText(cm.state.doc.toString()) !== base;
    const f = this.tm.readText(e.path); return f !== null && bodyOfText(f) !== base;
  }
  private baseLogs = new WeakMap<WorkingCopyRow, { base: string; log: Map<string, string> }>();
  private baseLog(e: WorkingCopyRow): Map<string, string> {
    const c = this.baseLogs.get(e); if (c && c.base === e.base) return c.log;
    const log = new Map(splitLog(e.base).entries.map(x => [x.id, x.text])); this.baseLogs.set(e, { base: e.base, log }); return log;
  }
  // ==== END GROUP: Log entries in a task's working copy ====
  // ==== GROUP: Base, file and modified pieces ====
  // What: pieces of the base and the file, what is modified, a fresh base, the base after a change, what follows a typed title, the composed note, what the store reads
  // Kind: Queries (pieces)
  // Why grouped: how a working copy's pieces are compared
  basePieces(e: WorkingCopyRow): Pieces {
    // a working copy's base as pieces
    return piecesOf(e.base, e.id);
  }
  filePieces(e: WorkingCopyRow, text: string): Pieces {
    // a text of this note (with marker lines) as pieces
    return piecesOf(text, e.id);
  }
  modifiedOf(e: WorkingCopyRow, text: string): PieceDiff {
    // the pieces of this text that differ from the working copy's base. A file that does not hold a log entry at all
    // says nothing about it: entries are only removed through the database, never by editing a file
    const base = this.basePieces(e), file = this.filePieces(e, text), d = diff(base, file);
    if (base.sections.some(s => s.entry)) { const inFile = new Set(file.sections.filter(s => s.entry).map(s => s.id)); d.sections = d.sections.filter(id => inFile.has(id) || !base.sections.some(s => s.entry && s.id === id)); }
    return d;
  }
  freshBase(id: string): { base: string } | null {
    // the database's text of a note: a base in step with the database
    const t = this.dbText(id); return t === null ? null : { base: t };
  }
  private rebase(e: WorkingCopyRow, keep: Take, derived?: { file: Pieces; props: string[] }): { base: string } {
    // the base after the database changed: the database's pieces, apart from `keep` (pieces not brought in step with
    // the file: they keep the old base, so the file's text of them is not taken for typing) and the properties a commit
    // derived (`derived`: the file's value, left in the file, so it is not taken for typing either)
    const db = this.dbPieces(e.id); if (!db) return { base: e.base };
    let p = emptyTake(keep) ? db : compose(db, this.basePieces(e), keep);
    if (derived?.props.length) p = compose(p, derived.file, { ...takeNothing(), props: derived.props });
    return { base: textOf(p) };
  }
  private derive(db: Pieces, p: Pieces): string[] {
    // what follows a title typed in the file, worked out when the note is checked or committed and kept in the database
    // only (never written into the open file while the title is typed): its aliases, as an action's retitle sets them.
    // `p`'s properties are changed in place; returns the keys it changed
    const was = db.props?.title, now = p.props?.title;
    if (!p.props || typeof was !== 'string' || typeof now !== 'string' || was === now || !now.trim()) return [];
    const al = this.plugin.aliasesAfter(p.props.aliases, was, now);
    if (stable(al) === stable(p.props.aliases)) return [];
    p.props.aliases = al; return ['aliases'];
  }
  private staleOf(e: WorkingCopyRow): Take {
    // pieces the database changed that the file was not brought in step with (normally none)
    const db = this.dbPieces(e.id); return db ? { ...takeAll(diff(this.basePieces(e), db)), added: [] } : takeNothing();
  }
  composed(e: WorkingCopyRow, text: string, take: Take): { text: string; derived: string[] } | null {
    // the database's note with the `take` pieces of the file put in (and what follows a typed title, `derived`): its
    // text
    const db = this.dbPieces(e.id); if (!db) return null;
    const p = compose(db, this.filePieces(e, text), take), derived = this.derive(db, p);
    return { text: textOf(p), derived };
  }
  refreshReads(e: WorkingCopyRow) {
    // what the store reads for this note: a blocked copy wholly from its file (its problems are the file's); a copy
    // changed outside the plugin from the database (its file's sections cannot be known); otherwise its modified
    // properties from the file over the database's, and whether its text is modified (search)
    const id = e.id, store = this.store;
    if (e.state === 'blocked' || !this.inDatabase(id)) {
      store.pieceProps.delete(id); store.textPending.delete(id);
      store.fileTruth.add(id); store.reload([id]); return;
    }
    store.fileTruth.delete(id);
    const text = e.state === 'outside' ? null : this.markedText(e.path), db = this.dbPieces(id);
    const d = text !== null && db ? this.modifiedOf(e, text) : null;
    if (d && d.props.length && db) {
      const file = this.filePieces(e, text!), fm: FrontMatter = { ...db.props };
      for (const k of d.props) { if (file.props && k in file.props) fm[k] = file.props[k]; else delete fm[k]; }
      store.pieceProps.set(id, fm);
    } else store.pieceProps.delete(id);
    if (d && (d.sections.length || d.added.length || d.order)) store.textPending.add(id); else store.textPending.delete(id);
    store.reload([id]);
  }
  modifiedNames(e: WorkingCopyRow, text: string): string[] {
    // the names of the modified pieces of a working copy's file (for logs and the checks)
    const b = this.basePieces(e), f = this.filePieces(e, text), d = diff(b, f); return pieceNames(takeAll(d), id => b.sections.find(s => s.id === id), f);
  }
  private committedBase(id: string, e: WorkingCopyRow | undefined) {
    // the text the database had for a note before a commit (null: it holds no such note)
    const t = this.store.databaseText(id); return t === null ? null : e?.base ? splitLog(e.base).note : t;
  }
  private changed(ids: string[]) { this.store.reload(ids); this.plugin.bump(); this.plugin.refreshWorkingCopyBars(); }
  // ==== END GROUP: Base, file and modified pieces ====
  // ==== GROUP: Checking and committing (inside the queue) ====
  // What: rows for a text, refusals, the save check, other notes a commit changes, commits of pieces or a whole text, commits before an action
  // Kind: Transactions (working-copy commits)
  // Why grouped: every path from a file's text into the database
  private rowsFor(path: string, full: string): { id: string; rows: TableRow[] | null; problems: WorkingCopyProblem[] } {
    // the rows a note's text stands for, or the problems that keep it out of the database (before SQLite's own checks);
    // a task's own rows (its log entries are not part of them)
    const text = splitLog(full).note, id = idOfPath(path), problems: WorkingCopyProblem[] = [], store = this.store, schema = store.schema;
    const broken = brokenReason(text);
    if (broken) { problems.push({ rule: 'C-property-type', message: `the properties can't be read${broken.line ? ` (line ${broken.line})` : ''}: ${broken.message}` }); return { id, rows: null, problems }; }
    const fm = this.propertiesOf(text)!;
    const typeOfProps = (x: string, p: FrontMatter | null | undefined) => schema.isSingleton(x) ? (p?.type === schema.singletons[x].type ? schema.singletons[x].type : null) : (typeof p?.type === 'string' ? p.type : null);
    const typeOf: TypeOf = x => x === id ? typeOfProps(id, fm) : this.database.typeOf(x) ?? (store.exists(x) ? typeOfProps(x, store.frontMatter(x)) : null);
    const rows = this.tm.rows.rowsOf(id, path, fm, text, typeOf);
    if (!rows.table) problems.push({ rule: 'C-target-type', message: `its type (${typeof fm.type === 'string' ? fm.type : 'none'}) is not one the notebook holds` });
    else if (rows.problem) problems.push(problemOfText(rows.problem));
    else for (const d of rows.dropped) problems.push(problemOfText(d.replace(/^\w+: /, '')));
    return { id, rows: problems.length ? null : rows.rows, problems };
  }
  private refusal(e: unknown): WorkingCopyProblem { const p = problemOf(e); return p?.rule === 'C-has-title' ? { rule: p.rule, message: 'it has no title' } : p ? { rule: p.rule ?? 'error', message: p.message } : { rule: 'error', message: e instanceof Error ? e.message : String(e) }; }
  validate(path: string, text: string): WorkingCopyProblem[] {
    // a save (or a file found): checked against the database, nothing written: the database's note with the file's
    // modified pieces put in, with the other notes the commit would change; the structural pieces recorded as last
    // checked. Recorded as blocked with its problems, or not; the base and the database stay as they are. The store
    // reads the note from the file either way. `text` is the file's text with its marker lines
    const t0 = performance.now();
    this.tried.set(path, text); this.lastChecked.set(path, structuralOf(text));
    const id = idOfPath(path), e = this.entries.get(path) ?? this.entryFromDatabase(path, id);
    const c = e && !brokenReason(text) ? this.composed(e, text, takeAll(this.modifiedOf(e, text))) : null;
    const r = c ? this.rowsFor(path, c.text) : this.rowsFor(path, text), problems = [...r.problems];
    if (!problems.length && r.rows) { try { this.tm.checkRows(r.id, r.rows, this.affected(r.id, c?.text ?? text).others); } catch (err) { problems.push(this.refusal(err)); } }
    const fresh = e ? null : this.freshBase(r.id);
    this.put({ path, id: r.id, base: e?.base ?? fresh?.base ?? '', state: problems.length ? 'blocked' : 'clean', problems, opened: e?.opened ?? new Date().toISOString(), marks: e?.marks });
    this.changed([r.id]);
    this.note(problems.length ? 'blocked' : 'valid', path, { problems: problems.length ? problems : undefined, ms: Math.round((performance.now() - t0) * 100) / 100 });
    return problems;
  }
  affected(id: string, text: string): { others: OtherNote[]; notes: string[] } {
    // the other notes a commit of this note's text changes, worked out as an action's are (the relationship hooks: a
    // project's next action cleared when its task is finished or moved out), each as its database text before and after
    // and the rows it stands for
    const props = propsOfText(text); if (!props || !this.inDatabase(id)) return { others: [], notes: [] };
    const t = new Transaction(this.plugin, 'commit', { raw: true }), others: OtherNote[] = [];
    try {
      t.editFrontMatter(id, m => { for (const k of Object.keys(m)) delete m[k]; Object.assign(m, JSON.parse(JSON.stringify(props)) as FrontMatter); });
      this.plugin.rules.relationshipHooks(t);
    } catch (err) { console.error('PN commit: relationship hooks', id, err); return { others: [], notes: [] }; }
    for (const c of t.changes.values()) {
      if (c.id === id || c.kind !== 'modify' || !this.inDatabase(c.id)) continue;
      const before = this.store.databaseText(c.id); if (before === null) continue;
      const after = this.tm.textAfter(c, before); if (after === null || after === before) continue;
      const path = this.store.pathOf(c.id), r = this.rowsFor(path, after);
      if (r.rows) others.push({ id: c.id, path, before, after, rows: r.rows });
    }
    return { others, notes: others.length ? t.notes : [] };
  }
  private entryFromDatabase(path: string, id: string): WorkingCopyRow | null {
    // a working copy the database holds, with no record yet (a file found): its base is the database's note
    const f = this.inDatabase(id) ? this.freshBase(id) : null;
    return f ? { path, id, base: f.base, state: 'clean', problems: [], opened: new Date().toISOString() } : null;
  }
  commit(path: string, text: string, opts: { register?: boolean } = {}): ImportResult {
    // a commit: the file's modified pieces into the database as one Undo step ("Edits to <title>"): the database's note
    // with those pieces put in, so only their rows are written. register false: the record goes (the file is about to
    // be removed). Refused: nothing written, the file stays, blocked with its problems. A note the database does not
    // hold (made by hand) is committed from its whole text
    const id = idOfPath(path), e = this.entries.get(path) ?? (brokenReason(text) ? null : this.entryFromDatabase(path, id));
    if (e && this.inDatabase(id) && !brokenReason(text)) {
      const d = this.modifiedOf(e, text);
      if (emptyDiff(d)) { // nothing typed: nothing to commit
        this.tried.set(path, text);
        if (opts.register ?? true) this.put({ ...e, state: 'clean', problems: [] }); else this.remove(path);
        return { ok: true, problems: [], steps: 0, n: null };
      }
      return this.commitPieces(path, text, takeAll(d), opts);
    }
    return this.commitWhole(path, text, opts);
  }
  commitPieces(path: string, text: string, take: Take, opts: { register?: boolean } = {}): ImportResult & { pieces?: string[] } {
    // the `take` pieces of a working copy's file committed over the database's note: one history entry ("Edits to
    // <title>"), only their rows written. register false: the record goes (the file is about to be removed)
    const register = opts.register ?? true, id = idOfPath(path), e = this.entries.get(path) ?? this.entryFromDatabase(path, id);
    if (!e) return this.commitWhole(path, text, opts);
    const c = this.composed(e, text, take);
    if (!c) return this.commitWhole(path, text, opts);
    const base = this.basePieces(e), names = pieceNames(take, x => base.sections.find(s => s.id === x), this.filePieces(e, text));
    const stale = minus(this.staleOf(e), take), derived = c.derived.length ? { file: this.filePieces(e, text), props: c.derived } : undefined;
    const r = this.rowsFor(path, c.text), problems = [...r.problems];
    this.tried.set(path, text); if (register) this.lastChecked.set(path, structuralOf(text));
    const opened = e.opened;
    if (!problems.length && r.rows) {
      let res: { n: number | null; steps: RowStep[] } | null = null;
      // the task's own text, and its log entries' changed texts as other notes of the same commit
      const split = splitLog(c.text), aff = this.affected(id, c.text), logOthers = this.entryOthers(split.entries);
      aff.others.push(...logOthers);
      try {
        res = this.tm.commitText({ id, path, before: this.store.databaseText(id), after: split.note, rows: r.rows, title: `Edits to ${this.plugin.titleOf(id)}`, others: aff.others },
          register ? () => { const b = this.rebase(e, stale, derived); this.database.putWorkingCopy({ path, id, base: b.base, state: 'clean', problems: [], opened, marks: this.entries.get(path)?.marks }); } : () => this.database.removeWorkingCopy(path));
      } catch (err) { problems.push(this.refusal(err)); }
      if (res) {
        if (register) { const b = this.rebase(e, stale, derived); this.put({ path, id, base: b.base, state: 'clean', problems: [], opened }); } else this.remove(path);
        this.changed([id, ...this.tm.touchedIds(res.steps)]);
        const others = [...aff.others.map(o => o.id).filter(x => res.steps.some(s => this.tm.touchedIds([s]).includes(x))), ...this.linkedCopies(id, res.steps)];
        this.note('committed', path, { n: res.n, steps: res.steps.length, pieces: names, others, notes: others.length ? aff.notes : undefined });
        return { ok: true, problems: [], steps: res.steps.length, n: res.n, pieces: names, others };
      }
    }
    this.put({ ...e, state: 'blocked', problems });
    this.changed([id]);
    this.note('blocked', path, problems);
    return { ok: false, problems, steps: 0 };
  }
  private commitWhole(path: string, file: string, opts: { register?: boolean } = {}): ImportResult {
    // a commit of a whole text (a note the database does not hold yet, or properties that cannot be read)
    const fd = this.derivedWhole(idOfPath(path), file), text = fd?.text ?? file;
    const register = opts.register ?? true, r = this.rowsFor(path, text), id = r.id, problems = [...r.problems], e = this.entries.get(path);
    this.tried.set(path, text); if (register) this.lastChecked.set(path, structuralOf(text));
    if (!problems.length && r.rows) {
      const opened = e?.opened ?? new Date().toISOString(); let res: { n: number | null; steps: RowStep[] } | null = null;
      const aff = this.affected(id, text);
      try {
        res = this.tm.commitText({ id, path, before: this.committedBase(id, e), after: splitLog(text).note, rows: r.rows, title: `Edits to ${this.plugin.titleOf(id)}`, others: aff.others },
          register ? () => { const b = this.wholeBase(id, fd); this.database.putWorkingCopy({ path, id, base: b?.base ?? text, state: 'clean', problems: [], opened, marks: e?.marks }); } : () => this.database.removeWorkingCopy(path));
      } catch (err) { problems.push(this.refusal(err)); }
      if (res) {
        if (register) { const b = this.wholeBase(id, fd); this.put({ path, id, base: b?.base ?? text, state: 'clean', problems: [], opened }); } else this.remove(path);
        this.changed([id, ...this.tm.touchedIds(res.steps)]);
        const others = [...aff.others.map(o => o.id).filter(x => res.steps.some(s => this.tm.touchedIds([s]).includes(x))), ...this.linkedCopies(id, res.steps)];
        this.note('committed', path, { n: res.n, steps: res.steps.length, whole: true, others, notes: others.length ? aff.notes : undefined });
        return { ok: true, problems: [], steps: res.steps.length, n: res.n, others };
      }
    }
    const fresh = e ? null : this.freshBase(id);
    this.put({ path, id, base: e?.base ?? fresh?.base ?? '', state: 'blocked', problems, opened: e?.opened ?? new Date().toISOString() });
    this.changed([id]);
    this.note('blocked', path, problems);
    return { ok: false, problems, steps: 0 };
  }
  private derivedWhole(id: string, text: string): { text: string; file: Pieces; props: string[] } | null {
    // a held note's whole file with what follows a typed title derived (null: nothing derived)
    const db = this.inDatabase(id) ? this.dbPieces(id) : null; if (!db || brokenReason(text)) return null;
    const file = piecesOf(text, id), p: Pieces = { props: file.props ? { ...file.props } : null, sections: file.sections }, props = this.derive(db, p);
    return props.length && p.props ? { text: `---\n${stringifyYaml(p.props)}---\n${bodyOfText(text)}`, file, props } : null;
  }
  private wholeBase(id: string, fd: { file: Pieces; props: string[] } | null): { base: string } | null {
    // the base after a whole-text commit: the database's note, with the derived properties as the file has them
    const db = this.dbPieces(id); if (!db || !fd) return this.freshBase(id);
    return { base: textOf(compose(db, fd.file, { ...takeNothing(), props: fd.props })) };
  }
  commitTouched(changes: Change[], after: (c: Change, cur: string) => string | null): boolean {
    // before an action (inside the queue, after the flush): for each open note the action changes, the pending pieces
    // the action also changes are committed first (their own Undo step); pending pieces it does not change stay
    // pending. A delete changes every piece: all its pending pieces go in first. Returns whether such a commit changed
    // other notes too (their open files then need patching). A file changed outside the plugin is never committed
    let others = false;
    for (const c of changes) {
      if (c.kind === 'create') continue;
      // an action on a log entry (edited, deleted) changes its text in its task's open copy too: typing
      // there goes in first, as for any piece the action changes
      const task = this.plugin.nameOf(c.id) === 'LogEntry' ? this.taskOfEntry(c.id) : null, te = task ? this.entryOf(task) : null;
      if (te && te.state !== 'outside' && this.inDatabase(te.id)) {
        const text = this.markedText(te.path), m = text === null || brokenReason(text) ? null : this.modifiedOf(te, text);
        if (m && m.sections.includes(c.id)) { const r = this.commitPieces(te.path, text!, { props: [], sections: [c.id], added: [], order: false }); if (r.others?.length) others = true; this.note('committed-before-action', te.path, { ok: r.ok, n: r.n ?? null, pieces: r.pieces ?? null, entry: c.id }); }
      }
      const e = this.entries.get(c.path); if (!e || !this.inDatabase(e.id) || e.state === 'outside') continue;
      const text = this.markedText(c.path); if (text === null || brokenReason(text)) { this.note('commit-before-action-skipped', c.path, { unknown: text === null }); continue; }
      const m = this.modifiedOf(e, text); if (emptyDiff(m)) continue;
      let take: Take;
      if (c.kind === 'trash') take = takeAll(m);
      else {
        const db = this.dbPieces(e.id), dbText = this.store.databaseText(e.id); if (!db || dbText === null) continue;
        let t1: string | null; try { t1 = after(c, dbText); } catch { continue; }
        if (t1 === null) continue;
        // an action on the task leaves its log entries as they are
        const a = piecesOf(joinLog(t1, this.logOf(e.id)), e.id), p = diff(db, a);
        take = intersect(m, p, this.filePieces(e, text), a);
      }
      if (emptyTake(take)) { this.note('kept-pending', c.path, { pending: this.modifiedNames(e, text) }); continue; }
      const r = this.commitPieces(c.path, text, take);
      if (r.others?.length) others = true;
      this.note('committed-before-action', c.path, { ok: r.ok, n: r.n ?? null, pieces: r.pieces ?? null });
    }
    return others;
  }
  // ==== END GROUP: Checking and committing (inside the queue) ====
  // ==== GROUP: Patching open files ====
  // What: the editor of a file; the database's changed pieces written into an open file in place; every open note patched
  // Kind: Files (patch)
  // Why grouped: the database's changes reaching open files
  private editorOf(path: string): { view: MarkdownView; cm: EditorView } | null {
    // the view that edits this file (a tab in Live Preview or Source mode; Obsidian keeps its other tabs of the file in
    // step) and its CodeMirror editor (found through the editors the plugin's own editor extension tracks)
    let found: { view: MarkdownView; cm: EditorView } | null = null;
    this.plugin.app.workspace.iterateAllLeaves(l => {
      if (found || !(l.view instanceof MarkdownView) || l.view.file?.path !== path || l.view.getMode() !== 'source') return;
      const view = l.view, cm = [...this.tm.locks.views].find(v => view.contentEl.contains(v.dom));
      if (cm) found = { view, cm };
    });
    return found;
  }
  async patch(path: string): Promise<boolean> {
    // inside the queue: the pieces the database changed since this working copy's base, written into its file where the
    // file has them unmodified (typing in a piece is never written over); the base follows for every piece written.
    // Through the editor when a tab edits the file (one CodeMirror transaction, kept out of the editor's undo history,
    // then saved), else into the file (vault.process). The section markers follow; a file changed outside the plugin is
    // not written
    const e = this.entries.get(path); if (!e || !this.inDatabase(e.id) || e.state === 'outside') return false;
    const db = this.dbPieces(e.id); if (!db) return false;
    const base = this.basePieces(e);
    if (emptyDiff({ ...diff(base, db), broken: false })) return false;
    if (this.plugin.debug.skipPatch) { this.note('patch-skipped', path); this.refreshReads(e); return false; } // test-only: a file the database's change did not reach
    const ed = this.editorOf(path), f = this.plugin.app.vault.getAbstractFileByPath(path);
    const edSt = ed ? this.plugin.sectionMarkers.state(ed.cm) : null;
    const cur = ed && edSt?.ready ? { plain: ed.cm.state.doc.toString(), marks: edSt.marks } : (() => { const t = this.tm.readText(path), m = t === null ? null : this.marksFor(path, t); return t !== null && m ? { plain: t, marks: m } : null; })();
    if (cur === null || !(f instanceof TFile)) return false;
    // the file's modified pieces are left alone, apart from those that already say what the database says
    const plan = (plain: string, marks: Mark[]) => {
      const marked = markedOf(plain, marks, frontMatterText(plain).length); if (marked === null) return null;
      const file = piecesOf(marked, e.id), skip = diff(base, file), dbSec = new Map(db.sections.map(x => [x.id, x]));
      skip.props = skip.props.filter(k => stable(file.props?.[k]) !== stable(db.props?.[k]));
      skip.sections = skip.sections.filter(id => { const fs = file.sections.find(x => x.id === id), d = dbSec.get(id); return !(fs && d && sameSection(fs, d)); });
      return { file, ...edits(plain, marks, file, base, db, skip) };
    };
    const p = plan(cur.plain, cur.marks); if (!p) return false;
    const out = applyEdits(cur.plain, p.edits), b = this.rebase(e, p.kept);
    const names = { written: pieceNames(minus({ ...takeAll(p.changed), added: [] }, p.kept), id => db.sections.find(s => s.id === id) ?? base.sections.find(s => s.id === id)).concat(p.changed.added.map(i => `§+${db.sections[i]?.name ?? ''}`)), kept: pieceNames(p.kept, id => db.sections.find(s => s.id === id) ?? base.sections.find(s => s.id === id)) };
    const put = () => { const n = { ...this.entries.get(path) ?? e, base: b.base }; this.entries.set(path, n); this.database.putWorkingCopy(n); return n; };
    const sameMarks = (a: readonly Mark[], c: readonly Mark[]) => JSON.stringify(a) === JSON.stringify(c);
    try {
      if (!p.edits.length && sameMarks(p.marks, cur.marks)) { this.refreshReads(put()); this.note('patched', path, { ...names, how: 'base only' }); return false; }
      let how = ed ? 'editor' : 'file';
      if (ed && edSt?.ready) {
        this.remember(path, out, p.marks);
        ed.cm.dispatch({ changes: p.edits.map(x => ({ from: x.from, to: x.to, insert: x.insert })), effects: setMarks.of({ marks: p.marks, ready: true }), annotations: [EditorTransaction.addToHistory.of(false), EditorTransaction.userEvent.of('pn.patch'), ownChange.of(true)] });
        if (ed.cm.state.doc.toString() === out) {
          this.plugin.sectionMarkers.syncTwins(ed.cm);
          const n = put(); this.tm.written.set(path, out);
          await ed.view.save();
          this.remember(path, out, p.marks);
          this.refreshReads(n);
        } else {
          // refused (wholly or in part) by one of the editor's transaction filters (Obsidian's own: Live Preview takes no
          // edit of the title line): the editor's text saved as it is, then the pieces written into the file
          how = 'file (the editor refused the change)';
          await ed.view.save();
        }
      } else if (ed) how = 'file';
      if (how !== 'editor') {
        let n: WorkingCopyRow | null = null;
        await this.plugin.app.vault.process(f, text => {
          const m = text === cur.plain ? cur.marks : this.marksFor(path, text);
          const q = text === cur.plain ? p : m ? plan(text, m) : null; if (!q) return text;
          const o = applyEdits(text, q.edits); n = put(); this.tm.written.set(path, o); this.remember(path, o, q.marks); return o;
        });
        if (n) this.refreshReads(n);
      }
      this.note('patched', path, { ...names, how });
      if (!sameMarks(p.marks, cur.marks)) this.plugin.rerenderReading(path);
      return true;
    } catch (err) { console.error('PN patch', path, err); this.note('patch-failed', path, String(err)); return false; }
  }
  async patchAll(): Promise<string[]> {
    // every open note the database changed (after a transaction): its file brought in step, piece by piece; the paths
    // written
    const out: string[] = []; for (const path of [...this.entries.keys()]) if (await this.patch(path)) out.push(path); return out;
  }
  // ==== END GROUP: Patching open files ====
  // ==== GROUP: File events ====
  // What: a save checked through the queue; a file deleted outside
  // Kind: Event handlers (working copies)
  // Why grouped: Obsidian's file events for working copies
  onChanged(path: string): Promise<void> | null {
    // Obsidian reports a note changed (a save): a working copy (or a note the database should hold) is checked through
    // the queue, not committed. A file of ours no tab shows (made or changed outside the plugin) is then committed by
    // the close check. A file whose text the plugin does not know (no marks for it) is `outside`
    if (!path.endsWith(`.${PNOTE}`) || this.plugin.closing || !this.database.meta('built')) return null;
    const f0 = this.readNote(path); if (f0 === null) return null;
    const e0 = this.entries.get(path);
    if (e0?.state === 'outside') return null;
    if (f0.marked !== null) {
      if (this.tried.get(path) === f0.marked) return null;
      if (e0 ? e0.state === 'clean' && e0.base === f0.marked : f0.plain === this.tm.written.get(path)) return null;
    }
    if (!e0 && !this.managedFile(path, f0.plain)) return null;
    return this.tm.queue('check', () => {
      const nf = this.readNote(path), cur = this.entries.get(path);
      if (nf === null || cur?.state === 'outside') return Promise.resolve();
      if (nf.marked === null) { if (nf.plain === '' && cur?.base) { this.note('empty-read', path); return Promise.resolve(); } this.markOutside(path, idOfPath(path)); return Promise.resolve(); }
      const now = nf.marked;
      if (this.tried.get(path) === now || (cur?.state === 'clean' && cur.base === now) || (!cur && !this.managedFile(path, now))) return Promise.resolve();
      // the dry run only when the structural pieces differ from the last checked version
      // (or, for a copy that is not blocked, from its base: the database's own, which needs no check)
      if (cur && this.inDatabase(cur.id)) {
        const k = structuralOf(now);
        if (this.lastChecked.get(path) === k || (cur.state === 'clean' && k === structuralOf(cur.base))) {
          this.tried.set(path, now); this.refreshReads(cur); this.plugin.bump();
          this.note('check-skipped', path, { state: cur.state, pieces: this.modifiedNames(cur, now) });
          return Promise.resolve();
        }
      }
      this.validate(path, now);
      if (!cur) this.reconcile();
      return Promise.resolve();
    });
  }
  onDelete(path: string) { if (this.entries.has(path)) { this.remove(path); this.note('deleted-outside', path); } }
  // ==== END GROUP: File events ====
  // ==== GROUP: Opening ====
  // What: a note's file ensured, a view about to load a path, holds, opening a note in a tab
  // Kind: Files (open)
  // Why grouped: every way a note's file comes to exist
  ensure(id: string): Promise<TFile | null> {
    // the note's file, written from the database first when it has none (through the queue, so it holds the last
    // commit)
    return this.tm.queue('open', async () => {
      const f = this.store.file(id);
      if (f) {
        this.hold(f.path);
        if (!this.entries.has(f.path)) { const nf = this.readNote(f.path); if (nf && this.managedFile(f.path, nf.plain)) { if (nf.marked === null) this.markOutside(f.path, id); else this.validate(f.path, nf.marked); } }
        return f;
      }
      if (!this.inDatabase(id)) return null;
      const path = this.store.pathOf(id), text = this.dbText(id);
      if (text === null) return null;
      this.hold(path);
      this.put({ path, id, base: text, state: 'clean', problems: [], opened: new Date().toISOString() });
      await this.writeMarked(path, text, id);
      this.tried.set(path, text);
      this.note('written', path);
      const g = this.plugin.app.vault.getAbstractFileByPath(path);
      return g instanceof TFile ? g : null;
    });
  }
  async forView(path: string): Promise<string | null> {
    // a view is about to load this path (our view's setState). A notebook note's file that is missing (Back / Forward
    // to a note closed meanwhile, a restored tab) or empty (Obsidian made it for a click on a link to a closed note) is
    // written from the database first, through the queue, where the note's file is or would be. Returns the path to
    // load, held until the view has it (the caller releases it); null when there is nothing to do
    if (this.plugin.closing || !this.database.meta('built')) return null;
    const id = idOfPath(path); if (!this.inDatabase(id) || this.tm.readText(path)) return null;
    const asked = performance.now();
    try {
      return await this.tm.queue('fill for view', async () => {
        const t0 = performance.now(), cur = this.tm.readText(path), text = this.dbText(id);
        // written meanwhile (an open, an action); an empty file that is already a working copy is the user's (blocked)
        if (cur || text === null || (cur === '' && this.entries.has(path))) return null;
        // an empty .pnote is filled in place; an empty .md (Obsidian's for an [[ID]] link) is left alone and the view
        // shown the note's .pnote instead
        const target = cur === '' && path.endsWith(`.${PNOTE}`) ? path : this.store.file(id)?.path ?? this.store.managedPath(id);
        this.hold(target);
        try {
          if (target !== path && this.tm.readText(target)) { this.note('view-redirected', target, { from: path }); return target; }
          this.put({ path: target, id, base: text, state: 'clean', problems: [], opened: new Date().toISOString() });
          await this.writeMarked(target, text, id);
        } catch (e) { this.release(target); throw e; }
        this.tried.set(target, text);
        // the write step's time, and the wait for the queue before it
        this.note(cur === '' && target === path ? 'filled-for-view' : 'written-for-view', target, { ...(target !== path ? { from: path } : {}), ms: Math.round((performance.now() - t0) * 100) / 100, waited: Math.round((t0 - asked) * 100) / 100 });
        return target;
      });
    } catch (e) { console.error('PN fill for view', path, e); return null; }
  }
  hold(path: string) { this.opening.set(path, (this.opening.get(path) || 0) + 1); }
  release(path: string) { const n = (this.opening.get(path) || 1) - 1; if (n > 0) this.opening.set(path, n); else this.opening.delete(path); }
  async open(id: string, newLeaf: PaneType | boolean = false, state?: OpenViewState, leaf?: WorkspaceLeaf): Promise<WorkspaceLeaf | null> {
    // open a note in a tab through the plugin: its file written first, then opened straight in our view. `newLeaf` as
    // Obsidian's getLeaf takes it ('tab' / 'split' / 'window' from Keymap.isModEvent for clicked links)
    const f = await this.ensure(id); if (!f) return null;
    const l = leaf ?? this.plugin.app.workspace.getLeaf(newLeaf);
    try { await this.plugin.openIn(l, f, state); } finally { this.release(f.path); this.reconcile(); }
    return l;
  }
  // ==== END GROUP: Opening ====
  // ==== GROUP: Closing ====
  // What: paths shown in tabs; working copies no tab shows closed: committed, then deleted, or kept blocked
  // Kind: Files (close)
  // Why grouped: what happens when the last tab goes
  shown(): Set<string> {
    // the file paths shown in tabs (main area, other windows; notes open in a sidebar; deferred tabs by their state)
    const ws = this.plugin.app.workspace, out = new Set<string>();
    ws.iterateAllLeaves(l => {
      const st = l.getViewState(), side = l.getRoot() === ws.leftSplit || l.getRoot() === ws.rightSplit;
      if (side && st.type !== 'markdown' && st.type !== VIEW) return;
      const p = (st.state as { file?: unknown } | undefined)?.file; if (typeof p === 'string') out.add(p);
      const f = (l.view as { file?: TFile | null } | undefined)?.file; if (f) out.add(f.path);
    });
    return out;
  }
  reconcile() {
    // after a tab closed or moved to another note: working copies no tab shows are closed (through the queue)
    if (this.plugin.closing || this.checkQueued) return;
    this.checkQueued = true;
    void this.tm.queue('close-check', async () => {
      this.checkQueued = false;
      if (this.plugin.closing || this.plugin.viewChanges > 0) return;
      const shown = this.shown(), closed: string[] = [];
      for (const path of [...this.entries.keys()]) if (!shown.has(path) && !this.opening.has(path)) closed.push(`${path}: ${await this.closeNow(path)}`);
      this.note('checked', '', { open: this.entries.size, closed });
    });
  }
  private async closeNow(path: string, opts: { quiet?: boolean } = {}): Promise<'removed' | 'blocked' | 'gone'> {
    // a working copy no tab shows: committed when it has pending changes, then deleted; kept (blocked) when the commit
    // is refused. A file changed outside the plugin is kept as it is (nothing committed)
    const vault = this.plugin.app.vault, f = vault.getAbstractFileByPath(path), nf = this.readNote(path), e = this.entries.get(path);
    if (!(f instanceof TFile) || nf === null) { this.remove(path); return 'gone'; }
    if (e?.state === 'outside' || nf.marked === null) {
      if (e?.state !== 'outside') this.markOutside(path, idOfPath(path));
      if (!opts.quiet && this.noticed.get(path) !== nf.plain) { this.noticed.set(path, nf.plain); this.plugin.choiceNotice(`${this.plugin.titleOf(idOfPath(path))}: its file was changed outside Project Notebook, so nothing in it is saved to the notebook. Its file is kept until you discard the changes or keep them as the note's text.`, [['Open', () => this.open(idOfPath(path))]], 15000); }
      return 'blocked';
    }
    const text = nf.marked;
    if (!e || e.state === 'blocked' || !emptyDiff(this.modifiedOf(e, text))) {
      const r = this.commit(path, text, { register: false });
      if (r.others?.length) await this.patchAll(); // other notes the commit changed: their open files brought in step
      if (!r.ok) {
        if (!opts.quiet && this.noticed.get(path) !== text) { this.noticed.set(path, text); this.plugin.choiceNotice(`${this.plugin.titleOf(idOfPath(path))}: its changes can't be saved to the notebook (${r.problems.map(p => p.message).join('; ')}). Its file is kept until it is fixed or the changes are discarded.`, [['Open', () => this.open(idOfPath(path))]], 15000); }
        return 'blocked';
      }
    }
    this.remove(path); // first: the delete event that follows is ours, not a file deleted outside the plugin
    this.tm.written.delete(path);
    await vault.delete(f, true);
    this.note('removed', path);
    return 'removed';
  }
  // ==== END GROUP: Closing ====
  // ==== GROUP: Ctrl+S ====
  // What: the note's file checked and committed at once, the file kept
  // Kind: Transactions (working-copy commit)
  // Why grouped: one entry point
  commitNow(path: string): Promise<ImportResult | null> {
    // the note's file (just saved by the caller) checked and committed at once, the file kept: its modified pieces into
    // the database as one Undo step ("Edits to <title>") with every note the commit changes; refused: nothing written,
    // the copy blocked (the bar). Nothing modified: nothing written. null: not a notebook note's file
    return this.tm.queue('commit (Ctrl+S)', async () => {
      const nf = this.readNote(path); if (nf === null) return null;
      if (!this.entries.has(path) && !this.managedFile(path, nf.plain)) return null;
      const t0 = performance.now();
      if (this.entries.get(path)?.state === 'outside' || nf.marked === null) {
        if (this.entries.get(path)?.state !== 'outside') this.markOutside(path, idOfPath(path));
        const r: ImportResult = { ok: false, problems: [OUTSIDE], steps: 0 };
        this.note('commit-now', path, { ok: false, steps: 0, n: null, others: [], problems: r.problems, ms: Math.round((performance.now() - t0) * 100) / 100 });
        return r;
      }
      const r = this.commit(path, nf.marked, { register: true });
      if (r.others?.length) await this.patchAll();
      this.note('commit-now', path, { ok: r.ok, steps: r.steps, n: r.n ?? null, others: r.others ?? [], problems: r.problems.length ? r.problems : undefined, ms: Math.round((performance.now() - t0) * 100) / 100 });
      return r;
    });
  }
  // ==== END GROUP: Ctrl+S ====
  // ==== GROUP: Restored tabs ====
  // What: every restored tab's missing file written at start-up
  // Kind: Files (start-up)
  // Why grouped: one start-up step
  writeRestored(): Promise<{ tabs: number; written: string[]; ms: number } | null> {
    // at start-up every tab of the restored workspace that shows a notebook note (main area, splits, popout windows,
    // sidebars, deferred background tabs by their state's file) gets its missing file written from the database now. A
    // file with text is kept as it is; an empty file the plugin already knows is the user's (blocked). A tab whose path
    // is not where the note's file goes is left to our view's setState. Back / Forward keep the setState path
    return this.tm.queue('restored tabs', async () => {
      if (this.plugin.closing || !this.database.meta('built')) return null;
      const t0 = performance.now(), paths = new Set<string>(), written: string[] = [], each: number[] = [];
      this.plugin.app.workspace.iterateAllLeaves(l => {
        const st = l.getViewState(), p = (st.state as { file?: unknown } | undefined)?.file;
        if (st.type === VIEW && typeof p === 'string' && p.endsWith(`.${PNOTE}`)) paths.add(p);
      });
      for (const path of paths) {
        const id = idOfPath(path), cur = this.tm.readText(path);
        if (cur || (cur === '' && this.entries.has(path)) || !this.inDatabase(id)) continue;
        if (path !== (this.store.file(id)?.path ?? this.store.managedPath(id))) continue;
        const text = this.dbText(id); if (text === null) continue;
        const w0 = performance.now();
        this.put({ path, id, base: text, state: 'clean', problems: [], opened: new Date().toISOString() });
        try { await this.writeMarked(path, text, id); } catch (err) { console.error('PN restored tab', path, err); continue; }
        this.tried.set(path, text);
        written.push(path); each.push(performance.now() - w0);
        this.note('written-for-restored-tab', path, { ms: Math.round((performance.now() - w0) * 100) / 100 });
      }
      const r = { tabs: paths.size, written, ms: Math.round((performance.now() - t0) * 100) / 100 };
      this.note('restored-tabs', '', { tabs: r.tabs, written: written.length, ms: r.ms, eachMs: each.length ? Math.round(each.reduce((a, b) => a + b, 0) / each.length * 100) / 100 : null });
      return r;
    });
  }
  // ==== END GROUP: Restored tabs ====
  // ==== GROUP: Discard and keep as text ====
  // What: a blocked or outside file written again from the database; or its whole text kept as the note's own text
  // Kind: Operations (working-copy fixes)
  // Why grouped: the two buttons of the red bar
  discard(path: string) {
    // the file written again from the database (its marks with it); a note not in the notebook: the file to the trash
    return this.tm.queue('discard', async () => {
      const id = idOfPath(path), text = this.dbText(id), f = this.plugin.app.vault.getAbstractFileByPath(path);
      if (text === null) { // not in the notebook: the file goes to the trash
        if (f instanceof TFile) await this.plugin.app.fileManager.trashFile(f);
        this.remove(path); this.note('discarded-new', path); this.changed([id]); return;
      }
      const opened = this.entries.get(path)?.opened ?? new Date().toISOString();
      this.put({ path, id, base: text, state: 'clean', problems: [], opened });
      const p = await this.writeMarked(path, text, id);
      // an editor that already had this text (nothing for Obsidian to reload) gets its markers back here
      for (const cm of this.plugin.sectionMarkers.viewsOf(path)) if (cm.state.doc.toString() === p.text) cm.dispatch({ effects: setMarks.of({ marks: p.marks, ready: true }), annotations: ownChange.of(true) });
      this.tried.set(path, text);
      this.changed([id]);
      // a Reading view of the note may have drawn this text before its marks were known again
      this.plugin.rerenderReading(path);
      this.note('discarded', path);
      this.reconcile(); // a kept file no tab shows is now in step: removed
    });
  }
  keepAsText(path: string) {
    // "Keep as the note's text": the file's whole text below its properties becomes the note's own text (its sections
    // dropped from the note), committed as one history entry with its properties; refused: blocked as any commit
    return this.tm.queue('keep as text', async () => {
      const id = idOfPath(path), e = this.entries.get(path), plain = this.tm.readText(path);
      if (!e || plain === null) return null;
      const text = plain.replace(/[\uFDD0\uFDD1]/g, '');
      const n: WorkingCopyRow = { ...e, state: 'clean', problems: [] }; this.entries.set(path, n);
      this.remember(path, plain, []);
      this.plugin.sectionMarkers.put(path, { marks: [], ready: true });
      const r = this.commit(path, text, { register: true });
      if (r.others?.length) await this.patchAll();
      // a task's log entries stay objects, but the kept file holds no entry marks, so its page
      // would draw none of them (nor after an Undo): the file is written again from the database, entries included
      const full = r.ok && this.logOf(id).length ? this.dbText(id) : null;
      if (full !== null) {
        this.put({ path, id, base: full, state: 'clean', problems: [], opened: n.opened });
        const p = await this.writeMarked(path, full, id);
        for (const cm of this.plugin.sectionMarkers.viewsOf(path)) if (cm.state.doc.toString() === p.text) cm.dispatch({ effects: setMarks.of({ marks: p.marks, ready: true }), annotations: ownChange.of(true) });
        this.tried.set(path, full);
      }
      this.plugin.rerenderReading(path);
      this.note('kept-as-text', path, { ok: r.ok, steps: r.steps, n: r.n ?? null });
      this.changed([id]);
      return r;
    });
  }
  // ==== END GROUP: Discard and keep as text ====
  // ==== GROUP: After a transaction wrote notes ====
  // What: records and bases follow the notes a transaction wrote
  // Kind: Files (after write)
  // Why grouped: one follow-up step
  afterWrite(written: { id: string; path: string; after: string | null }[], notStored: { id: string; problem: string }[]) {
    const ids: string[] = [];
    for (const s of written) {
      if (s.after === null) { this.remove(s.path); continue; }
      const e = this.entries.get(s.path);
      if (!e && !this.managedText(s.id, s.after)) continue; // a page or another file that is not a working copy
      const np = notStored.find(n => n.id === s.id);
      this.tried.set(s.path, s.after);
      if (np) this.put({ path: s.path, id: s.id, base: e?.base ?? '', state: 'blocked', problems: [problemOfText(np.problem)], opened: e?.opened ?? new Date().toISOString() });
      else this.put({ path: s.path, id: s.id, base: s.after, state: 'clean', problems: [], opened: e?.opened ?? new Date().toISOString() });
      ids.push(s.id);
    }
    if (ids.length) this.changed(ids);
  }
  // ==== END GROUP: After a transaction wrote notes ====
  // ==== GROUP: Start-up ====
  // What: every leftover file committed and removed, restored tabs' files kept and checked
  // Kind: Files (start-up)
  // Why grouped: one start-up pass
  startup() {
    return this.tm.queue('working copies at start', async () => {
      const t0 = performance.now(), shown = this.shown(), report = { kept: 0, committed: 0, removed: 0, blocked: [] as string[], pending: 0, outside: 0, ms: 0 };
      for (const path of [...this.entries.keys()]) if (this.tm.readText(path) === null) this.remove(path);
      for (const f of this.plugin.app.vault.getFiles()) {
        if (f.extension !== PNOTE) continue;
        const nf = this.readNote(f.path); if (nf === null) continue;
        if (!this.managedFile(f.path, nf.plain)) continue;
        const e = this.entries.get(f.path);
        // a file whose text the plugin does not know (changed outside it): kept, nothing committed. An empty read
        // of a restored tab's file is Obsidian writing it at that moment (its save truncates first): left to its save event
        if (nf.marked === null && nf.plain === '' && shown.has(f.path) && e?.state !== 'outside') { report.kept++; this.note('empty-read', f.path); continue; }
        if (e?.state === 'outside' || (nf.marked === null && (e || this.inDatabase(idOfPath(f.path))))) {
          if (e?.state !== 'outside') this.markOutside(f.path, idOfPath(f.path));
          report.outside++; if (!shown.has(f.path)) report.blocked.push(f.path); else report.kept++;
          continue;
        }
        const text = nf.marked ?? nf.plain;
        // a restored tab's file: kept as it is, its pending changes not committed (the file wins); only checked
        if (shown.has(f.path)) {
          if (!e || e.state === 'blocked' || !emptyDiff(this.modifiedOf(e, text))) { this.validate(f.path, text); report.pending++; } else this.refreshReads(e);
          report.kept++; continue;
        }
        // a file left over (no restored tab shows it): committed, then removed
        if (e && e.state === 'clean' && emptyDiff(this.modifiedOf(e, text))) { const r = await this.closeNow(f.path, { quiet: true }); if (r === 'removed') report.removed++; continue; }
        const r = this.commit(f.path, text, { register: false });
        if (r.others?.length) await this.patchAll();
        if (!r.ok) { report.blocked.push(f.path); this.noticed.set(f.path, text); continue; } // the start-up notice names it
        if (r.steps) report.committed++;
        this.tm.written.delete(f.path);
        await this.plugin.app.vault.delete(f, true); report.removed++;
      }
      report.ms = Math.round(performance.now() - t0);
      this.note('startup', '', report);
      if (report.blocked.length) this.plugin.note('notice', `kept as files: ${report.blocked.join(', ')}`);
      if (report.blocked.length) new Notice(`Project Notebook: ${plural(report.blocked.length, 'note')} with changes that can't be saved to the notebook ${report.blocked.length === 1 ? 'was' : 'were'} kept as files: ${report.blocked.map(p => this.plugin.titleOf(idOfPath(p))).slice(0, 5).join(', ')}. See Warnings.`, 15000);
      return report;
    });
  }
  // ==== END GROUP: Start-up ====
  // ==== GROUP: For the checks ====
  // What: every working copy with its state
  // Kind: Test support
  // Why grouped: read by the check scripts
  list() {
    // every working copy with its state, and whether its file differs from its base (dirty = the file has modified
    // pieces; `pieces` names them)
    return [...this.entries.values()].map(e => { const t = e.state === 'outside' ? null : this.markedText(e.path), m = t === null ? null : this.modifiedNames(e, t); return { path: e.path, id: e.id, state: e.state, problems: e.problems, dirty: t === null ? true : !!m?.length, pieces: m, opening: this.opening.has(e.path) }; });
  }
  // ==== END GROUP: For the checks ====
}
