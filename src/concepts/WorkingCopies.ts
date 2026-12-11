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
// file and is not filled (no repair after Obsidian; the click catcher takes the clicks it can, Store.strayEmpty); shown
// in our view, the view gets the note's .pnote instead.
// =====================================================================================================
import { Notice, TFile, getFrontMatterInfo, parseYaml } from 'obsidian';
import type { OpenViewState, WorkspaceLeaf } from 'obsidian';
import { VIEW, PNOTE } from '../shared/constants';
import { plural, idOfPath } from '../shared/util';
import { brokenReason, isNoteFile } from '../relationships/Store';
import { problemOf } from './transactions/TransactionManager';
import type { RowStep } from './transactions/TransactionManager';
import type { FrontMatter } from '../objects/propertyValues';
import type { Database, WorkingCopyRow, WorkingCopyProblem } from '../database/Database';
import type { Layout } from '../database/Layout';
import type { TypeOf, TableRow } from '../database/NoteRows';
import type ProjectNotebook from '../ProjectNotebook';

export interface ImportResult { ok: boolean; problems: WorkingCopyProblem[]; steps: number; n?: number | null }
// a reason string from NoteRows ("C-rule: what") as a problem
const problemOfText = (s: string): WorkingCopyProblem => { const m = s.match(/^(C-[\w-]+):\s*(.*)$/); return m ? { rule: m[1]!, message: m[2]! } : { rule: 'C-property-type', message: s }; };

export class WorkingCopies {
  plugin: ProjectNotebook; database: Database; layout: Layout;
  entries = new Map<string, WorkingCopyRow>();
  opening = new Map<string, number>();   // paths not to close now: written for an open that has not reached its tab yet, or a view still saving them as it closes
  tried = new Map<string, string>();     // path -> the text last imported or refused (the same save is not imported twice)
  noticed = new Map<string, string>();   // path -> the blocked text a "kept" notice was shown for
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
  // a file whose text, entry or ID makes it a working copy
  managedFile(path: string, text: string) { const id = idOfPath(path); if (!this.entries.has(path) && text === '' && path.endsWith('.md') && this.inDatabase(id)) return false; return this.entries.has(path) || this.managedText(id, text) || this.inDatabase(id); }
  blocked() { return [...this.entries.values()].filter(e => e.state === 'blocked'); }
  isBlocked(id: string) { for (const e of this.entries.values()) if (e.id === id && e.state === 'blocked') return e; return null; }
  entryOf(id: string) { for (const e of this.entries.values()) if (e.id === id) return e; return null; }
  // ---------- metadata ----------
  // a working copy's note is read from its file while it has one (the file wins)
  private put(e: WorkingCopyRow) { this.entries.set(e.path, e); this.database.putWorkingCopy(e); this.readFromFile(e.id); }
  private readFromFile(id: string) { if (!this.store.fileTruth.has(id)) { this.store.fileTruth.add(id); this.store.reload([id]); } }
  private remove(path: string) {
    const e = this.entries.get(path); if (!e) return;
    this.entries.delete(path); this.database.removeWorkingCopy(path); this.tried.delete(path); this.noticed.delete(path);
    if (![...this.entries.values()].some(x => x.id === e.id) && this.store.fileTruth.delete(e.id)) this.store.reload([e.id]);
  }
  // the text the database had for a note before a commit (null: it holds no such note)
  private committedBase(id: string, e: WorkingCopyRow | undefined) { const t = this.store.databaseText(id); return t === null ? null : e?.base || t; }
  private changed(ids: string[]) { this.store.reload(ids); this.plugin.bump(); this.plugin.refreshWorkingCopyBars(); }
  // ---------- checking and committing a working copy's text (inside the queue) ----------
  // the rows a note's text stands for, or the problems that keep it out of the database (before SQLite's own checks)
  private rowsFor(path: string, text: string): { id: string; rows: TableRow[] | null; problems: WorkingCopyProblem[] } {
    const id = idOfPath(path), problems: WorkingCopyProblem[] = [], store = this.store, schema = store.schema;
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
  // a save (or a file found): checked against the database, nothing written. Recorded as blocked with its problems, or
  // not; the base and the database stay as they are. The store reads the note from the file either way
  validate(path: string, text: string): WorkingCopyProblem[] {
    this.tried.set(path, text);
    const r = this.rowsFor(path, text), problems = [...r.problems], e = this.entries.get(path);
    if (!problems.length && r.rows) { try { this.tm.checkRows(r.id, r.rows); } catch (err) { problems.push(this.refusal(err)); } }
    this.put({ path, id: r.id, base: e?.base ?? this.store.databaseText(r.id) ?? '', state: problems.length ? 'blocked' : 'clean', problems, opened: e?.opened ?? new Date().toISOString() });
    this.changed([r.id]);
    this.note(problems.length ? 'blocked' : 'valid', path, problems.length ? problems : undefined);
    return problems;
  }
  // a commit: the file's text into the database as one Undo step. register false: the working copy's record goes (the
  // file is about to be removed). Refused: nothing written, the file stays, blocked with its problems
  commit(path: string, text: string, opts: { register?: boolean } = {}): ImportResult {
    const register = opts.register ?? true, r = this.rowsFor(path, text), id = r.id, problems = [...r.problems], e = this.entries.get(path);
    this.tried.set(path, text);
    if (!problems.length && r.rows) {
      const opened = e?.opened ?? new Date().toISOString(); let res: { n: number | null; steps: RowStep[] } | null = null;
      try {
        res = this.tm.commitText({ id, path, before: this.committedBase(id, e), after: text, rows: r.rows, title: `Edits to ${this.plugin.titleOf(id)}` },
          register ? () => this.database.putWorkingCopy({ path, id, base: text, state: 'clean', problems: [], opened }) : () => this.database.removeWorkingCopy(path));
      } catch (err) { problems.push(this.refusal(err)); }
      if (res) {
        if (register) { this.entries.set(path, { path, id, base: text, state: 'clean', problems: [], opened }); this.readFromFile(id); } else this.remove(path);
        this.changed([id, ...this.tm.touchedIds(res.steps)]);
        this.note('committed', path, { n: res.n, steps: res.steps.length });
        return { ok: true, problems: [], steps: res.steps.length, n: res.n };
      }
    }
    this.put({ path, id, base: e?.base ?? this.store.databaseText(id) ?? '', state: 'blocked', problems, opened: e?.opened ?? new Date().toISOString() });
    this.changed([id]);
    this.note('blocked', path, problems);
    return { ok: false, problems, steps: 0 };
  }
  // before an action (inside the queue, after the flush): the pending changes of these working copies committed
  commitBefore(paths: string[]) {
    for (const path of new Set(paths)) {
      const e = this.entries.get(path); if (!e) continue;
      const text = this.tm.readText(path); if (text === null || (e.state === 'clean' && text === e.base)) continue;
      const r = this.commit(path, text);
      this.note('committed-before-action', path, { ok: r.ok, n: r.n ?? null });
    }
  }
  // Obsidian reports a note changed (a save): a working copy (or a note the database should hold) is checked through the
  // queue, not committed. A file of ours no tab shows (made or changed outside the plugin) is then committed by the close check
  onChanged(path: string): Promise<void> | null {
    if (!/\.(md|pnote)$/.test(path) || this.plugin.closing || !this.database.meta('imported')) return null;
    const text = this.tm.readText(path); if (text === null) return null;
    if (this.tried.get(path) === text) return null;
    const e = this.entries.get(path);
    if (e ? e.state === 'clean' && e.base === text : text === this.tm.written.get(path)) return null;
    if (!e && !this.managedFile(path, text)) return null;
    return this.tm.queue('check', () => {
      const now = this.tm.readText(path), cur = this.entries.get(path);
      if (now === null || this.tried.get(path) === now || (cur?.state === 'clean' && cur.base === now) || (!cur && !this.managedFile(path, now))) return Promise.resolve();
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
      this.put({ path, id, base: text, state: 'clean', problems: [], opened: new Date().toISOString() });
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
  // null when there is nothing to do (not a notebook note, the file has text, before the one-time import)
  async forView(path: string): Promise<string | null> {
    if (this.plugin.closing || !this.database.meta('imported')) return null;
    const id = idOfPath(path); if (!this.inDatabase(id) || this.tm.readText(path)) return null;
    try {
      return await this.tm.queue('fill for view', async () => {
        const cur = this.tm.readText(path), text = this.store.databaseText(id);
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
        this.put({ path: target, id, base: text, state: 'clean', problems: [], opened: new Date().toISOString() });
        this.tried.set(target, text);
        this.note(cur === '' && target === path ? 'filled-for-view' : 'written-for-view', target, target !== path ? { from: path } : undefined);
        return target;
      });
    } catch (e) { console.error('PN fill for view', path, e); return null; }
  }
  hold(path: string) { this.opening.set(path, (this.opening.get(path) || 0) + 1); }
  release(path: string) { const n = (this.opening.get(path) || 1) - 1; if (n > 0) this.opening.set(path, n); else this.opening.delete(path); }
  // open a note in a tab through the plugin: its file written first, then opened straight in our view
  async open(id: string, newTab = false, state?: OpenViewState, leaf?: WorkspaceLeaf): Promise<WorkspaceLeaf | null> {
    const f = await this.ensure(id); if (!f) return null;
    const l = leaf ?? this.plugin.app.workspace.getLeaf(newTab ? 'tab' : false);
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
    if (!e || e.state === 'blocked' || text !== e.base) {
      const r = this.commit(path, text, { register: false });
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
  // ---------- discarding a blocked file's changes ----------
  discard(path: string) {
    return this.tm.queue('discard', async () => {
      const id = idOfPath(path), text = this.store.databaseText(id), f = this.plugin.app.vault.getAbstractFileByPath(path);
      if (text === null) { // not in the notebook: the file goes to the trash
        if (f instanceof TFile) await this.plugin.app.fileManager.trashFile(f);
        this.remove(path); this.note('discarded-new', path); this.changed([id]); return;
      }
      await this.tm.putText(path, text, id);
      this.put({ path, id, base: text, state: 'clean', problems: [], opened: this.entries.get(path)?.opened ?? new Date().toISOString() });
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
      if (np) this.put({ path: s.path, id: s.id, base: e?.base ?? '', state: 'blocked', problems: [problemOfText(np.problem)], opened: e?.opened ?? new Date().toISOString() });
      else this.put({ path: s.path, id: s.id, base: s.after, state: 'clean', problems: [], opened: e?.opened ?? new Date().toISOString() });
      ids.push(s.id);
    }
    if (ids.length) this.changed(ids);
  }
  // ---------- start-up (layout ready, after the one-time import) ----------
  startup() {
    return this.tm.queue('working copies at start', async () => {
      const t0 = performance.now(), shown = this.shown(), report = { kept: 0, imported: 0, removed: 0, blocked: [] as string[], restored: 0, pending: 0, ms: 0 };
      for (const path of [...this.entries.keys()]) if (this.tm.readText(path) === null) this.remove(path);
      const moved: TFile[] = [];
      for (const f of this.plugin.app.vault.getFiles().filter(isNoteFile)) {
        const text = this.tm.readText(f.path); if (text === null) continue;
        if (!this.managedFile(f.path, text)) continue;
        const e = this.entries.get(f.path);
        // a note of the notebook in a Markdown file that a tab shows: imported, then replaced by its .pnote (below)
        if (shown.has(f.path) && f.extension !== PNOTE && !e) {
          const r = this.commit(f.path, text, { register: false });
          if (!r.ok) { report.blocked.push(f.path); continue; }
          if (r.steps) report.imported++;
          moved.push(f); continue;
        }
        // a restored tab's file: kept as it is, its pending changes not committed (the file wins); only checked
        if (shown.has(f.path)) {
          if (!e || e.state === 'blocked' || text !== e.base) { this.validate(f.path, text); report.pending++; }
          report.kept++; continue;
        }
        // a file left over (no restored tab shows it): committed, then removed
        if (e && e.state === 'clean' && text === e.base) { const r = await this.closeNow(f.path, { quiet: true }); if (r === 'removed') report.removed++; continue; }
        const r = this.commit(f.path, text, { register: false });
        if (!r.ok) { report.blocked.push(f.path); this.noticed.set(f.path, text); continue; } // the start-up notice names it
        if (r.steps) report.imported++;
        this.tm.written.delete(f.path);
        await this.plugin.app.vault.delete(f, true); report.removed++;
      }
      // Markdown notes shown in tabs, now in the database: the .pnote written, the tabs moved to it, the Markdown file removed
      for (const f of moved) {
        const id = f.basename, p = this.store.managedPath(id), text = this.store.databaseText(id); if (text === null) continue;
        await this.tm.putText(p, text, id);
        this.put({ path: p, id, base: text, state: 'clean', problems: [], opened: new Date().toISOString() });
        this.tried.set(p, text);
        const leaves: WorkspaceLeaf[] = [];
        this.plugin.app.workspace.iterateAllLeaves(l => { const st = l.getViewState(); if ((st.state as { file?: unknown } | undefined)?.file === f.path || (l.view as { file?: TFile | null } | undefined)?.file === f) leaves.push(l); });
        for (const l of leaves) { const st = l.getViewState(); await l.setViewState({ ...st, type: VIEW, state: { ...st.state, file: p } }); }
        this.tm.written.delete(f.path);
        await this.plugin.app.vault.delete(f, true); report.removed++; report.kept++;
        this.note('moved-to-pnote', p, { from: f.path, tabs: leaves.length });
      }
      // a restored tab in Obsidian's Markdown view on a note whose file is gone (deleted while Obsidian was closed): written
      // from the database, the tab reloaded. Tabs in our view get theirs from its setState when they load (forView)
      const missing: WorkspaceLeaf[] = [];
      this.plugin.app.workspace.iterateAllLeaves(l => { const st = l.getViewState(), p = (st.state as { file?: unknown } | undefined)?.file; if (st.type === 'markdown' && typeof p === 'string' && !this.plugin.app.vault.getAbstractFileByPath(p) && this.inDatabase(idOfPath(p))) missing.push(l); });
      for (const l of missing) {
        const st = l.getViewState(), p = (st.state as { file: string }).file, id = idOfPath(p), text = this.store.databaseText(id); if (text === null) continue;
        await this.tm.putText(p, text, id);
        this.put({ path: p, id, base: text, state: 'clean', problems: [], opened: new Date().toISOString() });
        await l.setViewState(st); report.restored++;
      }
      report.ms = Math.round(performance.now() - t0);
      this.note('startup', '', report);
      if (report.blocked.length) this.plugin.note('notice', `kept as files: ${report.blocked.join(', ')}`);
      if (report.blocked.length) new Notice(`Project Notebook: ${plural(report.blocked.length, 'note')} with changes that can't be saved to the notebook ${report.blocked.length === 1 ? 'was' : 'were'} kept as files: ${report.blocked.map(p => this.plugin.titleOf(idOfPath(p))).slice(0, 5).join(', ')}. See Warnings.`, 15000);
      return report;
    });
  }
  // for the checks: every working copy with its state, and whether its file differs from its base
  list() { return [...this.entries.values()].map(e => ({ path: e.path, id: e.id, state: e.state, problems: e.problems, dirty: this.tm.readText(e.path) !== e.base, opening: this.opening.has(e.path) })); }
}
