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
// =====================================================================================================
import { Notice, TFile, getFrontMatterInfo, parseYaml } from 'obsidian';
import type { OpenViewState, WorkspaceLeaf } from 'obsidian';
import { VIEW } from '../shared/constants';
import { plural } from '../shared/util';
import { brokenReason } from '../relationships/Store';
import { problemOf } from './transactions/TransactionManager';
import type { RowStep } from './transactions/TransactionManager';
import type { FrontMatter } from '../objects/propertyValues';
import type { Database, WorkingCopyRow, WorkingCopyProblem } from '../database/Database';
import type { Layout } from '../database/Layout';
import type { TypeOf } from '../database/NoteRows';
import type ProjectNotebook from '../ProjectNotebook';

export interface ImportResult { ok: boolean; problems: WorkingCopyProblem[]; steps: number }
const idOfPath = (path: string) => path.split('/').pop()!.replace(/\.md$/, '');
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
    for (const e of database.workingCopies()) { this.entries.set(e.path, e); if (e.state === 'blocked') plugin.store.fileTruth.add(e.id); }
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
  managedFile(path: string, text: string) { const id = idOfPath(path); return this.entries.has(path) || this.managedText(id, text) || this.inDatabase(id); }
  blocked() { return [...this.entries.values()].filter(e => e.state === 'blocked'); }
  isBlocked(id: string) { for (const e of this.entries.values()) if (e.id === id && e.state === 'blocked') return e; return null; }
  entryOf(id: string) { for (const e of this.entries.values()) if (e.id === id) return e; return null; }
  // ---------- metadata ----------
  private put(e: WorkingCopyRow) { this.entries.set(e.path, e); this.database.putWorkingCopy(e); }
  private remove(path: string) {
    const e = this.entries.get(path); if (!e) return;
    this.entries.delete(path); this.database.removeWorkingCopy(path); this.tried.delete(path); this.noticed.delete(path);
    if (e.state === 'blocked' && this.store.fileTruth.delete(e.id)) this.store.reload([e.id]);
  }
  private changed(ids: string[]) { this.store.reload(ids); this.plugin.bump(); this.plugin.refreshWorkingCopyBars(); }
  // ---------- importing a working copy's text (inside the queue) ----------
  importText(path: string, text: string, opts: { register?: boolean } = {}): ImportResult {
    const id = idOfPath(path), register = opts.register ?? true, problems: WorkingCopyProblem[] = [];
    const store = this.store, schema = store.schema;
    this.tried.set(path, text);
    const broken = brokenReason(text);
    let rows: ReturnType<typeof this.tm.rows.rowsOf> | null = null;
    if (broken) problems.push({ rule: 'C-property-type', message: `the properties can't be read${broken.line ? ` (line ${broken.line})` : ''}: ${broken.message}` });
    else {
      const fm = this.propertiesOf(text)!;
      const typeOfProps = (x: string, p: FrontMatter | null | undefined) => schema.isSingleton(x) ? (p?.type === schema.singletons[x].type ? schema.singletons[x].type : null) : (typeof p?.type === 'string' ? p.type : null);
      const typeOf: TypeOf = x => x === id ? typeOfProps(id, fm) : this.database.typeOf(x) ?? (store.exists(x) ? typeOfProps(x, store.frontMatter(x)) : null);
      rows = this.tm.rows.rowsOf(id, path, fm, text, typeOf);
      if (!rows.table) problems.push({ rule: 'C-target-type', message: `its type (${typeof fm.type === 'string' ? fm.type : 'none'}) is not one the notebook holds` });
      else if (rows.problem) problems.push(problemOfText(rows.problem));
      else for (const d of rows.dropped) problems.push(problemOfText(d.replace(/^\w+: /, '')));
    }
    let steps: RowStep[] = [];
    if (!problems.length && rows) {
      const opened = this.entries.get(path)?.opened ?? new Date().toISOString();
      try { steps = this.tm.importRows(id, rows.rows, register ? () => this.database.putWorkingCopy({ path, id, base: text, state: 'clean', problems: [], opened }) : undefined); }
      catch (e) { const p = problemOf(e); problems.push(p?.rule === 'C-has-title' ? { rule: p.rule, message: 'it has no title' } : p ? { rule: p.rule ?? 'error', message: p.message } : { rule: 'error', message: e instanceof Error ? e.message : String(e) }); }
      if (!problems.length) {
        if (register) this.entries.set(path, { path, id, base: text, state: 'clean', problems: [], opened }); else this.remove(path);
        store.fileTruth.delete(id);
        this.changed([id, ...this.tm.touchedIds(steps)]);
        this.note('imported', path, { steps: steps.length });
        return { ok: true, problems: [], steps: steps.length };
      }
    }
    // blocked: the database stays as it was; the file waits and the app reads the note from it
    const e = this.entries.get(path);
    this.put({ path, id, base: e?.base ?? '', state: 'blocked', problems, opened: e?.opened ?? new Date().toISOString() });
    store.fileTruth.add(id);
    this.changed([id]);
    this.note('blocked', path, problems);
    return { ok: false, problems, steps: 0 };
  }
  // a file the flush saved (inside the queue): imported now, before the action reads it
  importSaved(path: string) { const text = this.tm.readText(path); if (text === null || this.tried.get(path) === text) return; if (this.managedFile(path, text)) this.importText(path, text); }
  // Obsidian reports a note changed: a working copy (or a note the database should hold) is imported through the queue
  onChanged(path: string): Promise<void> | null {
    if (!path.endsWith('.md') || this.plugin.closing || !this.database.meta('imported')) return null;
    const text = this.tm.readText(path); if (text === null) return null;
    if (this.tried.get(path) === text) return null;
    const e = this.entries.get(path);
    if (e ? e.state === 'clean' && e.base === text : text === this.tm.written.get(path)) return null;
    if (!e && !this.managedFile(path, text)) return null;
    return this.tm.queue('import', () => {
      const now = this.tm.readText(path), cur = this.entries.get(path);
      if (now === null || this.tried.get(path) === now || (cur?.state === 'clean' && cur.base === now)) return Promise.resolve();
      this.importText(path, now);
      return Promise.resolve();
    });
  }
  // Obsidian made an empty file named by a note's ID (its own handling of a link to a note with no file, outside our
  // link drawing): the file is that note's working copy, so it gets the note's text from the database
  onCreate(f: TFile) {
    if (f.extension !== 'md' || f.stat.size !== 0 || this.entries.has(f.path) || !this.database.meta('imported')) return;
    const id = f.basename; if (!this.inDatabase(id) || this.store.files.get(id) !== f) return;
    void this.tm.queue('fill', async () => {
      if (this.tm.readText(f.path) !== '' || this.entries.has(f.path)) return;
      const text = this.store.databaseText(id); if (text === null) return;
      await this.tm.putText(f.path, text, id);
      this.put({ path: f.path, id, base: text, state: 'clean', problems: [], opened: new Date().toISOString() });
      this.note('filled-empty', f.path);
      this.reconcile();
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
        if (!this.entries.has(f.path)) { const text = this.tm.readText(f.path); if (text !== null && this.managedFile(f.path, text)) this.importText(f.path, text); }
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
  hold(path: string) { this.opening.set(path, (this.opening.get(path) || 0) + 1); }
  release(path: string) { const n = (this.opening.get(path) || 1) - 1; if (n > 0) this.opening.set(path, n); else this.opening.delete(path); }
  // open a note in a tab through the plugin: its file written first
  async open(id: string, newTab = false, state?: OpenViewState, leaf?: WorkspaceLeaf): Promise<WorkspaceLeaf | null> {
    const f = await this.ensure(id); if (!f) return null;
    const l = leaf ?? this.plugin.app.workspace.getLeaf(newTab ? 'tab' : false);
    try { await l.openFile(f, state); } finally { this.release(f.path); this.reconcile(); }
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
  // a working copy no tab shows: imported once more when changed, then deleted; kept when it cannot be imported
  private async closeNow(path: string, opts: { quiet?: boolean } = {}): Promise<'removed' | 'blocked' | 'gone'> {
    const vault = this.plugin.app.vault, f = vault.getAbstractFileByPath(path), text = this.tm.readText(path), e = this.entries.get(path);
    if (!(f instanceof TFile) || text === null) { this.remove(path); return 'gone'; }
    if (!e || e.state === 'blocked' || text !== e.base) {
      const r = this.importText(path, text, { register: false });
      if (!r.ok) {
        if (!opts.quiet && this.noticed.get(path) !== text) { this.noticed.set(path, text); this.plugin.choiceNotice(`${this.plugin.titleOf(idOfPath(path))}: its changes can't be saved to the notebook (${r.problems.map(p => p.message).join('; ')}). Its file is kept until it is fixed or the changes are discarded.`, [['Open', () => this.open(idOfPath(path))]], 15000); }
        return 'blocked';
      }
    }
    this.remove(path); // first: the delete event that follows is ours, not a file deleted outside the plugin
    this.plugin.ownWrites.set(path, Date.now()); this.tm.written.delete(path);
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
      this.store.fileTruth.delete(id);
      this.changed([id]);
      this.note('discarded', path);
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
      if (np) { this.put({ path: s.path, id: s.id, base: e?.base ?? '', state: 'blocked', problems: [problemOfText(np.problem)], opened: e?.opened ?? new Date().toISOString() }); this.store.fileTruth.add(s.id); }
      else { this.put({ path: s.path, id: s.id, base: s.after, state: 'clean', problems: [], opened: e?.opened ?? new Date().toISOString() }); this.store.fileTruth.delete(s.id); }
      ids.push(s.id);
    }
    if (ids.length) this.changed(ids);
  }
  // ---------- start-up (layout ready, after the one-time import) ----------
  startup() {
    return this.tm.queue('working copies at start', async () => {
      const t0 = performance.now(), shown = this.shown(), report = { kept: 0, imported: 0, removed: 0, blocked: [] as string[], restored: 0, ms: 0 };
      for (const path of [...this.entries.keys()]) if (this.tm.readText(path) === null) this.remove(path);
      for (const f of this.plugin.app.vault.getMarkdownFiles()) {
        const text = this.tm.readText(f.path); if (text === null) continue;
        if (!this.managedFile(f.path, text)) continue;
        const e = this.entries.get(f.path);
        if (shown.has(f.path)) {
          if (!e || e.state === 'blocked' || text !== e.base) { const r = this.importText(f.path, text); if (r.steps) report.imported++; }
          report.kept++; continue;
        }
        if (e && e.state === 'clean' && text === e.base) { const r = await this.closeNow(f.path, { quiet: true }); if (r === 'removed') report.removed++; continue; }
        const r = this.importText(f.path, text, { register: false });
        if (!r.ok) { report.blocked.push(f.path); continue; }
        if (r.steps) report.imported++;
        this.plugin.ownWrites.set(f.path, Date.now()); this.tm.written.delete(f.path);
        await this.plugin.app.vault.delete(f, true); report.removed++;
      }
      // a restored tab on a note whose file is gone (deleted while Obsidian was closed): written from the database, the tab reloaded
      const missing: WorkspaceLeaf[] = [];
      this.plugin.app.workspace.iterateAllLeaves(l => { const st = l.getViewState(), p = (st.state as { file?: unknown } | undefined)?.file; if ((st.type === 'markdown' || st.type === VIEW) && typeof p === 'string' && !this.plugin.app.vault.getAbstractFileByPath(p) && this.inDatabase(idOfPath(p))) missing.push(l); });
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
