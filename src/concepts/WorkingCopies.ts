// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// =====================================================================================================
// Working copies (SQLite prototype, phase 5). The database is the truth; a note's file exists only while a tab shows it
// (Git's working tree: the database is the repository, a file is a row checked out to work on in Obsidian).
//   - Opening a note writes its file from the database first (through the transaction queue), then opens it.
//   - Every save Obsidian makes of a working copy is imported (through the queue): valid text becomes rows; text the
//     database refuses (broken YAML, no title, a wrong-type value, a refused link) makes the copy "blocked": the
//     database stays as it was, the file waits, and the app reads the note from the file until it is fixed or its
//     changes are discarded (Claude default: the file is the truth while blocked).
//   - When the last tab showing it closes, a changed file is imported once more and then deleted; a blocked one is kept.
//   - At start-up (layout ready, after the one-time import): files of notes shown in restored tabs are kept; every
//     other note file is imported and removed, or kept when blocked. A note file made by hand with no row is imported
//     when valid, else kept as "not in the notebook yet".
// Which files are working copies, the text each was last in step with, and blocked problems: the working_copy table.
// Pages, the Archive singleton and types outside the prototype are not working copies: their files stay.
// Round 2, phase 1: a working copy is a `.pnote` file in the managed folder (Store.pathOf), opened in our view. A note of
// the notebook still in a Markdown file (the one-time import's source, or one made by hand) is imported and removed as
// before; one a restored tab shows is replaced by its `.pnote` and the tab moved to it.
// Round 2, phase 2: our view's setState writes a missing or empty notebook note's file before the view loads it (forView:
// Back / Forward, restored tabs, Obsidian's own empty .pnote for a link to a closed note); our own opens go straight
// into our view (setViewState with its type).
// Round 2, phase 3: a working copy is a long-running transaction (EF's change tracker). While a note's file exists the
// file wins: the store reads that note from it (fileTruth, every working copy). A save is checked against the database
// (nothing written; blocked with its problems when it would be refused). The file is committed (its rows, one history
// entry = one Undo step) when no tab shows it any more (then the file is removed), before an action that changes it
// (the transaction manager), and at start-up for files no restored tab shows. Files of restored tabs are kept as they
// are (not committed). A commit the database refuses leaves the file blocked; it stays. `base` = the text last
// committed or written from the database; a file that differs from it has pending changes.
// Round 2, phase 4: links. An empty Markdown file Obsidian makes for an `[[ID]]` link it opened itself is not the note's
// file and is not filled (no repair after Obsidian; the click catcher takes the clicks it can, Store.notTheNotesFile);
// shown in our view, the view gets the note's .pnote instead.
// Round 3, phase 1 (decision 1): `.md` files are user files. Only a `.pnote` is ever a working copy: a Markdown file is
// never checked, committed, moved or removed, whatever its properties say (round 2's start-up import of Markdown notes
// and its moving of their tabs to the .pnote are gone). A start with no database builds it from the .pnote files first
// (ProjectNotebook.buildIfNeeded, DatabaseBuild); this start-up then removes the files no tab shows, as for leftovers.
// Round 3, phase 3 (decisions 5, 6): tracking is per piece (each property, the title, each section; concepts/Pieces.ts),
// not per note. A working copy's `base` (with `baseIds`, the stored section each of its sections is) is what the
// database held when the file was written or last brought in step; a piece of the file that differs from its base is
// modified. Reads of an open note: modified pieces from the file, the rest from the database (Store.pieceProps). A save
// checks the database's note with every modified piece put in (nothing written). A commit writes the modified pieces
// only (one history entry "Edits to <title>"); before an action, only the pending pieces the action changes are
// committed (`commitTouched`). After the database changes a note that has a file (an action, Undo / Redo), the pieces it
// changed are written into the file in place (`patch`: through the editor when a tab edits it, so typing elsewhere,
// the cursor and the editor's own undo history stay; else into the file), and the base follows.
// Round 3, phase 4 (decisions 7, 8): a save runs the dry run (the rolled-back check) only when its structural pieces (the
// properties; the title is one) differ from the last checked version (`lastChecked`, or the base's when the copy is not
// blocked); a save that changed sections only is not checked (no rule reads a note's text, so it cannot be refused).
// Ctrl+S in our view commits the note at once (`commitNow`; refused: blocked, the bar). Every commit (Ctrl+S, the last
// tab closed, before an action, start-up leftovers) runs the relationship hooks an action runs and writes every note
// they change in the same SQLite transaction and history entry (`affected`); the dry run checks those notes too. Restored
// tabs get their missing files written at start-up (`writeRestored`), deferred background tabs and popout windows too;
// Back / Forward keep the setState path (`forView`).
// =====================================================================================================
import { Notice, TFile, MarkdownView, getFrontMatterInfo, parseYaml } from 'obsidian';
import type { OpenViewState, WorkspaceLeaf, PaneType } from 'obsidian';
import { VIEW, PNOTE } from '../shared/constants';
import { plural, idOfPath } from '../shared/util';
import { brokenReason } from '../relationships/Store';
import { Transaction as EditorTransaction } from '@codemirror/state';
import type { EditorView } from '@codemirror/view';
import { problemOf } from './transactions/TransactionManager';
import type { RowStep, OtherNote } from './transactions/TransactionManager';
import { Transaction } from './transactions/Transaction';
import type { Change } from './transactions/types';
import { piecesOf, piecesOfRows, diff, compose, textWithIds, edits, applyEdits, emptyDiff, takeAll, takeNothing, emptyTake, pieceNames, stable, propsOfText } from './Pieces';
import type { Pieces, PieceDiff, Take } from './Pieces';
import type { FrontMatter } from '../objects/propertyValues';
import type { Database, WorkingCopyRow, WorkingCopyProblem } from '../database/Database';
import type { Layout } from '../database/Layout';
import type { TypeOf, TableRow } from '../database/NoteRows';
import type ProjectNotebook from '../ProjectNotebook';

export interface ImportResult { ok: boolean; problems: WorkingCopyProblem[]; steps: number; n?: number | null; others?: string[] }
// The structural pieces of a note's text (round 3, phase 4, decision 7), as one comparable text: its properties (the title
// is the `title` property), keys in any order; properties that cannot be read as their raw lines. Sections and their order
// are not structural: no constraint reads a note's text (C-archived-read-only refuses actions only), so a commit can only
// be refused for its properties, and a save that changed sections alone needs no check
export function structuralOf(text: string): string {
  const p = propsOfText(text); if (p) return stable(p);
  const info = getFrontMatterInfo(text); return `unreadable:${info.exists ? info.frontmatter : ''}`;
}
// the pieces of `a` also in `b` (property keys, sections by ID); new sections: those of `a` whose heading a new section
// of `b` also has (the same heading added on both sides)
function intersect(a: PieceDiff | Take, b: PieceDiff | Take, aSrc: Pieces | null, bSrc: Pieces | null): Take {
  const hs = new Set(b.added.map(i => bSrc?.sections[i]?.heading ?? '\u0000'));
  return { props: a.props.filter(k => b.props.includes(k)), sections: a.sections.filter(x => b.sections.includes(x)), added: a.added.filter(i => hs.has(aSrc?.sections[i]?.heading ?? '\u0001')), order: false };
}
const minus = (a: Take, b: Take): Take => ({ props: a.props.filter(k => !b.props.includes(k)), sections: a.sections.filter(x => !b.sections.includes(x)), added: [], order: a.order && !b.order });
// a reason string from NoteRows ("C-rule: what") as a problem
const problemOfText = (s: string): WorkingCopyProblem => { const m = s.match(/^(C-[\w-]+):\s*(.*)$/); return m ? { rule: m[1]!, message: m[2]! } : { rule: 'C-property-type', message: s }; };

export class WorkingCopies {
  plugin: ProjectNotebook; database: Database; layout: Layout;
  entries = new Map<string, WorkingCopyRow>();
  opening = new Map<string, number>();   // paths not to close now: written for an open that has not reached its tab yet, or a view still saving them as it closes
  tried = new Map<string, string>();     // path -> the text last imported or refused (the same save is not imported twice)
  noticed = new Map<string, string>();   // path -> the blocked text a "kept" notice was shown for
  lastChecked = new Map<string, string>(); // path -> the structural pieces (structuralOf) of the text last checked (a dry run or a commit)
  private checkQueued = false;
  log: { at: number; event: string; path: string; extra?: unknown }[] = []; // for the checks
  constructor(plugin: ProjectNotebook, database: Database, layout: Layout) {
    this.plugin = plugin; this.database = database; this.layout = layout;
    for (const e of database.workingCopies()) { this.entries.set(e.path, e); plugin.store.fileTruth.add(e.id); }
  }
  private note(event: string, path: string, extra?: unknown) { this.log.push({ at: Date.now(), event, path, extra }); if (this.log.length > 400) this.log.shift(); this.plugin.note('wc-' + event, { path, extra }); }
  private get store() { return this.plugin.store; }
  private get tm() { return this.plugin.transactions; }
  // ---------- which notes are working copies ----------
  propertiesOf(text: string): FrontMatter | null {
    const info = getFrontMatterInfo(text); if (!info.exists) return null;
    try { const v: unknown = parseYaml(info.frontmatter); return v && typeof v === 'object' && !Array.isArray(v) ? v as FrontMatter : null; } catch { return null; }
  }
  // properties that make a note one the database holds: an object of a (non-singleton) table, or a link note of its relationships
  managedProps(id: string, fm: FrontMatter | null | undefined): boolean {
    const schema = this.store.schema;
    if (!fm || schema.isSingleton(id)) return false;
    if (fm.type === schema.linkNotes.note_type) return typeof fm.rel === 'string' && !!this.layout.link(fm.rel)?.linkNote;
    const t = typeof fm.type === 'string' ? this.layout.objectOfType(fm.type) : null;
    return !!t && !t.singleton;
  }
  managedText(id: string, text: string) { return this.managedProps(id, this.propertiesOf(text)); }
  // the database holds this ID as an object (not a singleton) or a link note
  inDatabase(id: string) { return !this.store.schema.isSingleton(id) && (this.store.held.has(id) || this.store.fromDatabase(id) !== null); }
  // a `.pnote` whose text, entry or ID makes it a working copy (round 3: never a Markdown file)
  managedFile(path: string, text: string) { if (!path.endsWith(`.${PNOTE}`)) return false; const id = idOfPath(path); return this.entries.has(path) || this.managedText(id, text) || this.inDatabase(id); }
  blocked() { return [...this.entries.values()].filter(e => e.state === 'blocked'); }
  isBlocked(id: string) { for (const e of this.entries.values()) if (e.id === id && e.state === 'blocked') return e; return null; }
  entryOf(id: string) { for (const e of this.entries.values()) if (e.id === id) return e; return null; }
  // ---------- metadata ----------
  // a working copy's note is read from its file while it has one (the file wins)
  private put(e: WorkingCopyRow) { this.entries.set(e.path, e); this.database.putWorkingCopy(e); this.refreshReads(e); }
  private remove(path: string) {
    const e = this.entries.get(path); if (!e) return;
    this.entries.delete(path); this.database.removeWorkingCopy(path); this.tried.delete(path); this.noticed.delete(path); this.lastChecked.delete(path);
    if (![...this.entries.values()].some(x => x.id === e.id)) {
      const had = this.store.fileTruth.delete(e.id) || this.store.pieceProps.delete(e.id); this.store.textPending.delete(e.id);
      if (had) this.store.reload([e.id]);
    }
  }
  // ---------- pieces (round 3, phase 3) ----------
  // the database's note as pieces (null: it does not hold it)
  dbPieces(id: string): Pieces | null { const d = this.store.fromDatabase(id); return d ? piecesOfRows(d.fm, this.database.sectionsOf(id)) : null; }
  // a working copy's base as pieces (its sections with the stored sections' IDs)
  basePieces(e: WorkingCopyRow): Pieces { return piecesOf(e.base, this.dbPieces(e.id), e.baseIds); }
  // a text of this note as pieces, its sections matched to the base's
  filePieces(e: WorkingCopyRow, text: string): Pieces { return piecesOf(text, this.basePieces(e)); }
  // the pieces of this text that differ from the working copy's base
  modifiedOf(e: WorkingCopyRow, text: string): PieceDiff { return diff(this.basePieces(e), this.filePieces(e, text)); }
  // the database's text of a note and the section IDs it parses into: a base in step with the database
  freshBase(id: string): { base: string; baseIds: (string | null)[] } | null {
    const p = this.dbPieces(id); if (!p) return null;
    const t = textWithIds(p); if (t) return { base: t.text, baseIds: t.ids };
    const text = this.store.databaseText(id) ?? ''; return { base: text, baseIds: piecesOf(text, p).sections.map(s => s.id) };
  }
  // the base after the database changed: the database's pieces, apart from `keep` (pieces not brought in step with the
  // file: they keep the old base, so the file's text of them is not taken for typing)
  private rebase(e: WorkingCopyRow, keep: Take): { base: string; baseIds: (string | null)[] } {
    const db = this.dbPieces(e.id); if (!db) return { base: e.base, baseIds: e.baseIds };
    if (!emptyTake(keep)) { const t = textWithIds(compose(db, this.basePieces(e), keep)); if (t) return { base: t.text, baseIds: t.ids }; }
    return this.freshBase(e.id) ?? { base: e.base, baseIds: e.baseIds };
  }
  // pieces the database changed that the file was not brought in step with (normally none)
  private staleOf(e: WorkingCopyRow): Take { const db = this.dbPieces(e.id); return db ? { ...takeAll(diff(this.basePieces(e), db)), added: [] } : takeNothing(); }
  // the database's note with the `take` pieces of the file put in: its text and section IDs (null: the pieces do not
  // make a text that parses back into them)
  composed(e: WorkingCopyRow, text: string, take: Take): { text: string; ids: (string | null)[] } | null {
    const db = this.dbPieces(e.id); if (!db) return null;
    return textWithIds(compose(db, this.filePieces(e, text), take));
  }
  // what the store reads for this note: a blocked copy wholly from its file (its problems are the file's); otherwise its
  // modified properties from the file over the database's, and whether its sections are modified (search)
  refreshReads(e: WorkingCopyRow) {
    const id = e.id, store = this.store;
    if (e.state === 'blocked' || !this.inDatabase(id)) {
      store.pieceProps.delete(id); store.textPending.delete(id);
      store.fileTruth.add(id); store.reload([id]); return;
    }
    store.fileTruth.delete(id);
    const text = this.tm.readText(e.path), db = this.dbPieces(id);
    const d = text !== null && db ? this.modifiedOf(e, text) : null;
    if (d && d.props.length && db) {
      const file = this.filePieces(e, text!), fm: FrontMatter = { ...db.props };
      for (const k of d.props) { if (file.props && k in file.props) fm[k] = file.props[k]; else delete fm[k]; }
      store.pieceProps.set(id, fm);
    } else store.pieceProps.delete(id);
    if (d && (d.sections.length || d.added.length || d.order)) store.textPending.add(id); else store.textPending.delete(id);
    store.reload([id]);
  }
  // the names of the modified pieces of a working copy's file (for logs and the checks)
  modifiedNames(e: WorkingCopyRow, text: string): string[] { const b = this.basePieces(e), f = this.filePieces(e, text), d = diff(b, f); return pieceNames(takeAll(d), id => b.sections.find(s => s.id === id), f); }
  // the text the database had for a note before a commit (null: it holds no such note)
  private committedBase(id: string, e: WorkingCopyRow | undefined) { const t = this.store.databaseText(id); return t === null ? null : e?.base || t; }
  private changed(ids: string[]) { this.store.reload(ids); this.plugin.bump(); this.plugin.refreshWorkingCopyBars(); }
  // ---------- checking and committing a working copy's text (inside the queue) ----------
  // the rows a note's text stands for, or the problems that keep it out of the database (before SQLite's own checks)
  private rowsFor(path: string, text: string, ids?: readonly (string | null)[]): { id: string; rows: TableRow[] | null; problems: WorkingCopyProblem[] } {
    const id = idOfPath(path), problems: WorkingCopyProblem[] = [], store = this.store, schema = store.schema;
    const broken = brokenReason(text);
    if (broken) { problems.push({ rule: 'C-property-type', message: `the properties can't be read${broken.line ? ` (line ${broken.line})` : ''}: ${broken.message}` }); return { id, rows: null, problems }; }
    const fm = this.propertiesOf(text)!;
    const typeOfProps = (x: string, p: FrontMatter | null | undefined) => schema.isSingleton(x) ? (p?.type === schema.singletons[x].type ? schema.singletons[x].type : null) : (typeof p?.type === 'string' ? p.type : null);
    const typeOf: TypeOf = x => x === id ? typeOfProps(id, fm) : this.database.typeOf(x) ?? (store.exists(x) ? typeOfProps(x, store.frontMatter(x)) : null);
    const rows = this.tm.rows.rowsOf(id, path, fm, text, typeOf, undefined, ids);
    if (!rows.table) problems.push({ rule: 'C-target-type', message: `its type (${typeof fm.type === 'string' ? fm.type : 'none'}) is not one the notebook holds` });
    else if (rows.problem) problems.push(problemOfText(rows.problem));
    else for (const d of rows.dropped) problems.push(problemOfText(d.replace(/^\w+: /, '')));
    return { id, rows: problems.length ? null : rows.rows, problems };
  }
  private refusal(e: unknown): WorkingCopyProblem { const p = problemOf(e); return p?.rule === 'C-has-title' ? { rule: p.rule, message: 'it has no title' } : p ? { rule: p.rule ?? 'error', message: p.message } : { rule: 'error', message: e instanceof Error ? e.message : String(e) }; }
  // a save (or a file found): checked against the database, nothing written. Recorded as blocked with its problems, or
  // not; the base and the database stay as they are. The store reads the note from the file either way
  // (round 3, phase 3: what is checked is the database's note with the file's modified pieces put in)
  // (round 3, phase 4: with the other notes the commit would change; the structural pieces recorded as last checked)
  validate(path: string, text: string): WorkingCopyProblem[] {
    const t0 = performance.now();
    this.tried.set(path, text); this.lastChecked.set(path, structuralOf(text));
    const id = idOfPath(path), e = this.entries.get(path) ?? this.entryFromDatabase(path, id);
    const c = e && !brokenReason(text) ? this.composed(e, text, takeAll(this.modifiedOf(e, text))) : null;
    const r = c ? this.rowsFor(path, c.text, c.ids) : this.rowsFor(path, text), problems = [...r.problems];
    if (!problems.length && r.rows) { try { this.tm.checkRows(r.id, r.rows, this.affected(r.id, c?.text ?? text).others); } catch (err) { problems.push(this.refusal(err)); } }
    const fresh = e ? null : this.freshBase(r.id);
    this.put({ path, id: r.id, base: e?.base ?? fresh?.base ?? '', baseIds: e?.baseIds ?? fresh?.baseIds ?? [], state: problems.length ? 'blocked' : 'clean', problems, opened: e?.opened ?? new Date().toISOString() });
    this.changed([r.id]);
    this.note(problems.length ? 'blocked' : 'valid', path, { problems: problems.length ? problems : undefined, ms: Math.round((performance.now() - t0) * 100) / 100 });
    return problems;
  }
  // Round 3, phase 4 (decision 7): the other notes a commit of this note's text changes, worked out as an action's are
  // (the relationship hooks, Rules.relationshipHooks: a project's next action cleared when its task is finished or moved
  // out), each as its database text before and after and the rows it stands for
  affected(id: string, text: string): { others: OtherNote[]; notes: string[] } {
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
  // a working copy the database holds, with no record yet (a file found): its base is the database's note
  private entryFromDatabase(path: string, id: string): WorkingCopyRow | null {
    const f = this.inDatabase(id) ? this.freshBase(id) : null;
    return f ? { path, id, base: f.base, baseIds: f.baseIds, state: 'clean', problems: [], opened: new Date().toISOString() } : null;
  }
  // a commit: the file's modified pieces into the database as one Undo step ("Edits to <title>"; round 3, phase 3: the
  // database's note with those pieces put in, so only their rows are written). register false: the working copy's
  // record goes (the file is about to be removed). Refused: nothing written, the file stays, blocked with its problems.
  // A note the database does not hold (made by hand) is committed from its whole text, as round 2
  commit(path: string, text: string, opts: { register?: boolean } = {}): ImportResult {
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
  // the `take` pieces of a working copy's file committed over the database's note: one history entry ("Edits to
  // <title>"), only their rows written. register false: the record goes (the file is about to be removed). When the
  // pieces do not make a text that parses back into them, the whole file is committed instead (matched as round 3 phase
  // 2 does: the one general best guess)
  commitPieces(path: string, text: string, take: Take, opts: { register?: boolean } = {}): ImportResult & { pieces?: string[] } {
    const register = opts.register ?? true, id = idOfPath(path), e = this.entries.get(path) ?? this.entryFromDatabase(path, id);
    if (!e) return this.commitWhole(path, text, opts);
    const c = this.composed(e, text, take);
    if (!c) { this.note('compose-fallback', path, { take }); return this.commitWhole(path, text, opts); }
    const base = this.basePieces(e), names = pieceNames(take, x => base.sections.find(s => s.id === x), this.filePieces(e, text));
    const stale = minus(this.staleOf(e), take);
    const r = this.rowsFor(path, c.text, c.ids), problems = [...r.problems];
    this.tried.set(path, text); if (register) this.lastChecked.set(path, structuralOf(text));
    const opened = e.opened;
    if (!problems.length && r.rows) {
      let res: { n: number | null; steps: RowStep[] } | null = null;
      const aff = this.affected(id, c.text);
      try {
        res = this.tm.commitText({ id, path, before: this.store.databaseText(id), after: c.text, rows: r.rows, title: `Edits to ${this.plugin.titleOf(id)}`, others: aff.others },
          register ? () => { const b = this.rebase(e, stale); this.database.putWorkingCopy({ path, id, base: b.base, baseIds: b.baseIds, state: 'clean', problems: [], opened }); } : () => this.database.removeWorkingCopy(path));
      } catch (err) { problems.push(this.refusal(err)); }
      if (res) {
        if (register) { const b = this.rebase(e, stale); this.put({ path, id, base: b.base, baseIds: b.baseIds, state: 'clean', problems: [], opened }); } else this.remove(path);
        this.changed([id, ...this.tm.touchedIds(res.steps)]);
        const others = aff.others.map(o => o.id).filter(x => res.steps.some(s => this.tm.touchedIds([s]).includes(x)));
        this.note('committed', path, { n: res.n, steps: res.steps.length, pieces: names, others, notes: others.length ? aff.notes : undefined });
        return { ok: true, problems: [], steps: res.steps.length, n: res.n, pieces: names, others };
      }
    }
    this.put({ ...e, state: 'blocked', problems });
    this.changed([id]);
    this.note('blocked', path, problems);
    return { ok: false, problems, steps: 0 };
  }
  // round 2's commit of a whole text (a note the database does not hold yet, or properties that cannot be read)
  private commitWhole(path: string, text: string, opts: { register?: boolean } = {}): ImportResult {
    const register = opts.register ?? true, r = this.rowsFor(path, text), id = r.id, problems = [...r.problems], e = this.entries.get(path);
    this.tried.set(path, text); if (register) this.lastChecked.set(path, structuralOf(text));
    if (!problems.length && r.rows) {
      const opened = e?.opened ?? new Date().toISOString(); let res: { n: number | null; steps: RowStep[] } | null = null;
      const aff = this.affected(id, text);
      try {
        res = this.tm.commitText({ id, path, before: this.committedBase(id, e), after: text, rows: r.rows, title: `Edits to ${this.plugin.titleOf(id)}`, others: aff.others },
          register ? () => { const b = this.freshBase(id); this.database.putWorkingCopy({ path, id, base: b?.base ?? text, baseIds: b?.baseIds ?? [], state: 'clean', problems: [], opened }); } : () => this.database.removeWorkingCopy(path));
      } catch (err) { problems.push(this.refusal(err)); }
      if (res) {
        if (register) { const b = this.freshBase(id); this.put({ path, id, base: b?.base ?? text, baseIds: b?.baseIds ?? [], state: 'clean', problems: [], opened }); } else this.remove(path);
        this.changed([id, ...this.tm.touchedIds(res.steps)]);
        const others = aff.others.map(o => o.id).filter(x => res.steps.some(s => this.tm.touchedIds([s]).includes(x)));
        this.note('committed', path, { n: res.n, steps: res.steps.length, whole: true, others, notes: others.length ? aff.notes : undefined });
        return { ok: true, problems: [], steps: res.steps.length, n: res.n, others };
      }
    }
    const fresh = e ? null : this.freshBase(id);
    this.put({ path, id, base: e?.base ?? fresh?.base ?? '', baseIds: e?.baseIds ?? fresh?.baseIds ?? [], state: 'blocked', problems, opened: e?.opened ?? new Date().toISOString() });
    this.changed([id]);
    this.note('blocked', path, problems);
    return { ok: false, problems, steps: 0 };
  }
  // before an action (inside the queue, after the flush): for each open note the action changes, the pending pieces the
  // action also changes are committed first (their own Undo step); pending pieces it does not change stay pending. A
  // delete changes every piece: all its pending pieces go in first (so the history entry of the delete holds them)
  // (round 3, phase 4: returns whether such a commit changed other notes too, whose open files then need patching)
  commitTouched(changes: Change[], after: (c: Change, cur: string) => string | null): boolean {
    let others = false;
    for (const c of changes) {
      if (c.kind === 'create') continue;
      const e = this.entries.get(c.path); if (!e || !this.inDatabase(e.id)) continue;
      const text = this.tm.readText(c.path); if (text === null || brokenReason(text)) continue;
      const m = this.modifiedOf(e, text); if (emptyDiff(m)) continue;
      let take: Take;
      if (c.kind === 'trash') take = takeAll(m);
      else {
        const db = this.dbPieces(e.id), dbText = this.store.databaseText(e.id); if (!db || dbText === null) continue;
        let t1: string | null; try { t1 = after(c, dbText); } catch { continue; }
        if (t1 === null) continue;
        const a = piecesOf(t1, db), p = diff(db, a);
        take = intersect(m, p, this.filePieces(e, text), a);
        // a section heading changed by the action in the base's place: the same piece
        if (p.order && m.order) take.order = true;
      }
      if (emptyTake(take)) { this.note('kept-pending', c.path, { pending: this.modifiedNames(e, text) }); continue; }
      const r = this.commitPieces(c.path, text, take);
      if (r.others?.length) others = true;
      this.note('committed-before-action', c.path, { ok: r.ok, n: r.n ?? null, pieces: r.pieces ?? null });
    }
    return others;
  }
  // ---------- the database changed a note that has a file: its pieces written in place ----------
  // the view that edits this file (a tab in Live Preview or Source mode; Obsidian keeps its other tabs of the file in
  // step) and its CodeMirror editor (found through the editors the plugin's own editor extension tracks)
  private editorOf(path: string): { view: MarkdownView; cm: EditorView } | null {
    let found: { view: MarkdownView; cm: EditorView } | null = null;
    this.plugin.app.workspace.iterateAllLeaves(l => {
      if (found || !(l.view instanceof MarkdownView) || l.view.file?.path !== path || l.view.getMode() !== 'source') return;
      const view = l.view, cm = [...this.tm.locks.views].find(v => view.contentEl.contains(v.dom));
      if (cm) found = { view, cm };
    });
    return found;
  }
  // inside the queue: the pieces the database changed since this working copy's base, written into its file where the
  // file has them unmodified (typing in a piece is never written over); the base follows the database for every piece
  // written. Through the editor when a tab edits the file (one CodeMirror transaction, kept out of the editor's undo
  // history, then saved), else into the file (vault.process)
  async patch(path: string): Promise<boolean> {
    const e = this.entries.get(path); if (!e || !this.inDatabase(e.id)) return false;
    const db = this.dbPieces(e.id); if (!db) return false;
    const base = this.basePieces(e);
    if (emptyDiff({ ...diff(base, db), broken: false })) return false;
    if (this.plugin.debug.skipPatch) { this.note('patch-skipped', path); this.refreshReads(e); return false; } // test-only: a file the database's change did not reach
    const ed = this.editorOf(path), f = this.plugin.app.vault.getAbstractFileByPath(path);
    const cur = ed ? ed.cm.state.doc.toString() : this.tm.readText(path);
    if (cur === null || !(f instanceof TFile)) return false;
    // the file's modified pieces are left alone, apart from those that already say what the database says
    const plan = (text: string) => {
      const file = piecesOf(text, base), skip = diff(base, file), dbSec = new Map(db.sections.map(x => [x.id, x]));
      skip.props = skip.props.filter(k => stable(file.props?.[k]) !== stable(db.props?.[k]));
      skip.sections = skip.sections.filter(id => { const f = file.sections.find(x => x.id === id), d = dbSec.get(id); return !(f && d && f.text === d.text && f.level === d.level && f.heading === d.heading && f.title === d.title); });
      return { file, ...edits(text, file, base, db, skip) };
    };
    const p = plan(cur), out = applyEdits(cur, p.edits), b = this.rebase(e, p.kept);
    const names = { written: pieceNames(minus({ ...takeAll(p.changed), added: [] }, p.kept), id => db.sections.find(s => s.id === id) ?? base.sections.find(s => s.id === id)).concat(p.changed.added.map(i => `§+${db.sections[i]?.heading ?? ''}`)), kept: pieceNames(p.kept, id => db.sections.find(s => s.id === id) ?? base.sections.find(s => s.id === id)) };
    const put = () => { const n = { ...e, base: b.base, baseIds: b.baseIds }; this.entries.set(path, n); this.database.putWorkingCopy(n); return n; };
    try {
      if (!p.edits.length) { this.refreshReads(put()); this.note('patched', path, { ...names, how: 'base only' }); return false; }
      let how = ed ? 'editor' : 'file';
      if (ed) {
        ed.cm.dispatch({ changes: p.edits.map(x => ({ from: x.from, to: x.to, insert: x.insert })), annotations: [EditorTransaction.addToHistory.of(false), EditorTransaction.userEvent.of('pn.patch')] });
        if (ed.cm.state.doc.toString() === out) {
          const n = put(); this.tm.written.set(path, out);
          await ed.view.save();
          this.refreshReads(n);
        } else {
          // refused (wholly or in part) by one of the editor's transaction filters (Obsidian's own: Live Preview takes no
          // edit of the title line, #121): the editor's text saved as it is, then the pieces written into the file
          how = 'file (the editor refused the change)';
          await ed.view.save();
        }
      }
      if (how !== 'editor') {
        let n: WorkingCopyRow | null = null;
        await this.plugin.app.vault.process(f, text => { const q = text === cur ? p : plan(text), o = applyEdits(text, q.edits); n = put(); this.tm.written.set(path, o); return o; });
        if (n) this.refreshReads(n);
      }
      this.note('patched', path, { ...names, how });
      return true;
    } catch (err) { console.error('PN patch', path, err); this.note('patch-failed', path, String(err)); return false; }
  }
  // every open note the database changed (after a transaction): its file brought in step, piece by piece; the paths written
  async patchAll(): Promise<string[]> { const out: string[] = []; for (const path of [...this.entries.keys()]) if (await this.patch(path)) out.push(path); return out; }
  // Obsidian reports a note changed (a save): a working copy (or a note the database should hold) is checked through the
  // queue, not committed. A file of ours no tab shows (made or changed outside the plugin) is then committed by the close check
  onChanged(path: string): Promise<void> | null {
    if (!path.endsWith(`.${PNOTE}`) || this.plugin.closing || !this.database.meta('built')) return null;
    const text = this.tm.readText(path); if (text === null) return null;
    if (this.tried.get(path) === text) return null;
    const e = this.entries.get(path);
    if (e ? e.state === 'clean' && e.base === text : text === this.tm.written.get(path)) return null;
    // (round 3, phase 3: a save is always checked, also when only the order of the properties differs from the base)
    if (!e && !this.managedFile(path, text)) return null;
    return this.tm.queue('check', () => {
      const now = this.tm.readText(path), cur = this.entries.get(path);
      if (now === null || this.tried.get(path) === now || (cur?.state === 'clean' && cur.base === now) || (!cur && !this.managedFile(path, now))) return Promise.resolve();
      // round 3, phase 4 (decision 7): the dry run only when the structural pieces differ from the last checked version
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
  // ---------- opening ----------
  // the note's file, written from the database first when it has none (through the queue, so it holds the last commit)
  ensure(id: string): Promise<TFile | null> {
    return this.tm.queue('open', async () => {
      const f = this.store.file(id);
      if (f) {
        this.hold(f.path);
        if (!this.entries.has(f.path)) { const text = this.tm.readText(f.path); if (text !== null && this.managedFile(f.path, text)) this.validate(f.path, text); }
        return f;
      }
      if (!this.inDatabase(id)) return null;
      const path = this.store.pathOf(id), text = this.store.databaseText(id);
      if (text === null) return null;
      this.hold(path);
      await this.tm.putText(path, text, id);
      this.put({ path, id, base: text, baseIds: this.freshBase(id)?.baseIds ?? [], state: 'clean', problems: [], opened: new Date().toISOString() });
      this.tried.set(path, text);
      this.note('written', path);
      const g = this.plugin.app.vault.getAbstractFileByPath(path);
      return g instanceof TFile ? g : null;
    });
  }
  // A view is about to load this path (our view's setState). A notebook note's file that is missing (Back / Forward to a
  // note closed meanwhile, a restored tab) or empty (Obsidian made it for a click on a link to a closed note) is written
  // from the database first, through the queue. A missing file is written where the note's file is or would be (a path
  // elsewhere is redirected there). Returns the path to load, held until the view has it (the caller releases it);
  // null when there is nothing to do (not a notebook note, the file has text, before the database is built)
  async forView(path: string): Promise<string | null> {
    if (this.plugin.closing || !this.database.meta('built')) return null;
    const id = idOfPath(path); if (!this.inDatabase(id) || this.tm.readText(path)) return null;
    const asked = performance.now();
    try {
      return await this.tm.queue('fill for view', async () => {
        const t0 = performance.now(), cur = this.tm.readText(path), text = this.store.databaseText(id);
        // written meanwhile (an open, an action); an empty file that is already a working copy is the user's (blocked)
        if (cur || text === null || (cur === '' && this.entries.has(path))) return null;
        // an empty .pnote is filled in place; an empty .md (Obsidian's for an [[ID]] link) is left alone and the view
        // shown the note's .pnote instead (round 2, phase 4)
        const target = cur === '' && path.endsWith(`.${PNOTE}`) ? path : this.store.file(id)?.path ?? this.store.managedPath(id);
        this.hold(target);
        try {
          if (target !== path && this.tm.readText(target)) { this.note('view-redirected', target, { from: path }); return target; }
          await this.tm.putText(target, text, id);
        } catch (e) { this.release(target); throw e; }
        this.put({ path: target, id, base: text, baseIds: this.freshBase(id)?.baseIds ?? [], state: 'clean', problems: [], opened: new Date().toISOString() });
        this.tried.set(target, text);
        // (round 3, phase 4: the write step's time, and the wait for the queue before it)
        this.note(cur === '' && target === path ? 'filled-for-view' : 'written-for-view', target, { ...(target !== path ? { from: path } : {}), ms: Math.round((performance.now() - t0) * 100) / 100, waited: Math.round((t0 - asked) * 100) / 100 });
        return target;
      });
    } catch (e) { console.error('PN fill for view', path, e); return null; }
  }
  hold(path: string) { this.opening.set(path, (this.opening.get(path) || 0) + 1); }
  release(path: string) { const n = (this.opening.get(path) || 1) - 1; if (n > 0) this.opening.set(path, n); else this.opening.delete(path); }
  // open a note in a tab through the plugin: its file written first, then opened straight in our view. `newLeaf` as
  // Obsidian's getLeaf takes it (round 3, phase 4: 'tab' / 'split' / 'window' from Keymap.isModEvent for clicked links)
  async open(id: string, newLeaf: PaneType | boolean = false, state?: OpenViewState, leaf?: WorkspaceLeaf): Promise<WorkspaceLeaf | null> {
    const f = await this.ensure(id); if (!f) return null;
    const l = leaf ?? this.plugin.app.workspace.getLeaf(newLeaf);
    try { await this.plugin.openIn(l, f, state); } finally { this.release(f.path); this.reconcile(); }
    return l;
  }
  // ---------- closing ----------
  // the file paths shown in tabs (main area, other windows; notes open in a sidebar; deferred tabs by their state)
  shown(): Set<string> {
    const ws = this.plugin.app.workspace, out = new Set<string>();
    ws.iterateAllLeaves(l => {
      const st = l.getViewState(), side = l.getRoot() === ws.leftSplit || l.getRoot() === ws.rightSplit;
      if (side && st.type !== 'markdown' && st.type !== VIEW) return;
      const p = (st.state as { file?: unknown } | undefined)?.file; if (typeof p === 'string') out.add(p);
      const f = (l.view as { file?: TFile | null } | undefined)?.file; if (f) out.add(f.path);
    });
    return out;
  }
  // after a tab closed or moved to another note: working copies no tab shows are closed (through the queue)
  reconcile() {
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
  // a working copy no tab shows: committed when it has pending changes, then deleted; kept (blocked) when the commit is refused
  private async closeNow(path: string, opts: { quiet?: boolean } = {}): Promise<'removed' | 'blocked' | 'gone'> {
    const vault = this.plugin.app.vault, f = vault.getAbstractFileByPath(path), text = this.tm.readText(path), e = this.entries.get(path);
    if (!(f instanceof TFile) || text === null) { this.remove(path); return 'gone'; }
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
  // ---------- Ctrl+S (round 3, phase 4, decision 7) ----------
  // the note's file (just saved by the caller) checked and committed at once, the file kept: its modified pieces into the
  // database as one Undo step ("Edits to <title>") with every note the commit changes; refused: nothing written, the copy
  // blocked (the bar). Nothing modified: nothing written. null: not a notebook note's file
  commitNow(path: string): Promise<ImportResult | null> {
    return this.tm.queue('commit (Ctrl+S)', async () => {
      const text = this.tm.readText(path); if (text === null) return null;
      if (!this.entries.has(path) && !this.managedFile(path, text)) return null;
      const t0 = performance.now(), r = this.commit(path, text, { register: true });
      if (r.others?.length) await this.patchAll();
      this.note('commit-now', path, { ok: r.ok, steps: r.steps, n: r.n ?? null, others: r.others ?? [], problems: r.problems.length ? r.problems : undefined, ms: Math.round((performance.now() - t0) * 100) / 100 });
      return r;
    });
  }
  // ---------- restored tabs (round 3, phase 4, decision 8) ----------
  // At start-up: every tab of the restored workspace that shows a notebook note (the main area, splits, popout windows,
  // sidebars, deferred background tabs by their state's file) gets its missing file written from the database now,
  // instead of when the tab is first shown. A file with text is kept as it is (a normal restart: quit keeps files); an
  // empty file the plugin already knows is the user's (blocked). A tab whose path is not where the note's file goes is
  // left to our view's setState (which writes it where it goes when shown). Back / Forward keep the setState path
  writeRestored(): Promise<{ tabs: number; written: string[]; ms: number } | null> {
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
        const text = this.store.databaseText(id); if (text === null) continue;
        const w0 = performance.now();
        try { await this.tm.putText(path, text, id); } catch (err) { console.error('PN restored tab', path, err); continue; }
        this.put({ path, id, base: text, baseIds: this.freshBase(id)?.baseIds ?? [], state: 'clean', problems: [], opened: new Date().toISOString() });
        this.tried.set(path, text);
        written.push(path); each.push(performance.now() - w0);
        this.note('written-for-restored-tab', path, { ms: Math.round((performance.now() - w0) * 100) / 100 });
      }
      const r = { tabs: paths.size, written, ms: Math.round((performance.now() - t0) * 100) / 100 };
      this.note('restored-tabs', '', { tabs: r.tabs, written: written.length, ms: r.ms, eachMs: each.length ? Math.round(each.reduce((a, b) => a + b, 0) / each.length * 100) / 100 : null });
      return r;
    });
  }
  // ---------- discarding a blocked file's changes ----------
  discard(path: string) {
    return this.tm.queue('discard', async () => {
      const id = idOfPath(path), text = this.store.databaseText(id), f = this.plugin.app.vault.getAbstractFileByPath(path);
      if (text === null) { // not in the notebook: the file goes to the trash
        if (f instanceof TFile) await this.plugin.app.fileManager.trashFile(f);
        this.remove(path); this.note('discarded-new', path); this.changed([id]); return;
      }
      await this.tm.putText(path, text, id);
      this.put({ path, id, base: text, baseIds: this.freshBase(id)?.baseIds ?? [], state: 'clean', problems: [], opened: this.entries.get(path)?.opened ?? new Date().toISOString() });
      this.tried.set(path, text);
      this.changed([id]);
      this.note('discarded', path);
      this.reconcile(); // a kept file no tab shows is now in step: removed
    });
  }
  // ---------- after a transaction wrote notes (inside the queue) ----------
  afterWrite(written: { id: string; path: string; after: string | null }[], notStored: { id: string; problem: string }[]) {
    const ids: string[] = [];
    for (const s of written) {
      if (s.after === null) { this.remove(s.path); continue; }
      const e = this.entries.get(s.path);
      if (!e && !this.managedText(s.id, s.after)) continue; // a page or another file that is not a working copy
      const np = notStored.find(n => n.id === s.id);
      this.tried.set(s.path, s.after);
      const ids = piecesOf(s.after, this.dbPieces(s.id)).sections.map(x => x.id);
      if (np) this.put({ path: s.path, id: s.id, base: e?.base ?? '', baseIds: e?.baseIds ?? [], state: 'blocked', problems: [problemOfText(np.problem)], opened: e?.opened ?? new Date().toISOString() });
      else this.put({ path: s.path, id: s.id, base: s.after, baseIds: ids, state: 'clean', problems: [], opened: e?.opened ?? new Date().toISOString() });
      ids.push(s.id);
    }
    if (ids.length) this.changed(ids);
  }
  // ---------- start-up (layout ready, after the database is built when there was none) ----------
  startup() {
    return this.tm.queue('working copies at start', async () => {
      const t0 = performance.now(), shown = this.shown(), report = { kept: 0, committed: 0, removed: 0, blocked: [] as string[], pending: 0, ms: 0 };
      for (const path of [...this.entries.keys()]) if (this.tm.readText(path) === null) this.remove(path);
      for (const f of this.plugin.app.vault.getFiles()) {
        if (f.extension !== PNOTE) continue;
        const text = this.tm.readText(f.path); if (text === null) continue;
        if (!this.managedFile(f.path, text)) continue;
        const e = this.entries.get(f.path);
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
  // for the checks: every working copy with its state, and whether its file differs from its base
  // (round 3, phase 3: dirty = the file has modified pieces; `pieces` names them)
  list() { return [...this.entries.values()].map(e => { const t = this.tm.readText(e.path), m = t === null ? null : this.modifiedNames(e, t); return { path: e.path, id: e.id, state: e.state, problems: e.problems, dirty: t === null ? true : !!m?.length, pieces: m, opening: this.opening.has(e.path) }; }); }
}
