// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type * as Sqlite from 'node:sqlite';
import type { DatabaseSync, StatementSync, SQLInputValue } from 'node:sqlite';
import * as nodeFs from 'fs';
import * as nodePath from 'path';
import { LAYOUT_VERSION, SEARCH_LAYOUT, SECTIONS } from './Layout';
import type { SectionRow, Mark } from '../objects/Section';
import type { Layout, ObjectTable, LinkTable } from './Layout';
import { q } from './sql';

// =====================================================================================================
// The database layer (SQLite prototype): the plugin's one SQLite database, <vault>/.project-notebook/notebook.db,
// through Node's built-in node:sqlite (Obsidian desktop's Electron includes it; nothing is shipped). The only code
// that talks to SQLite. One connection, opened at start-up and closed on unload; plain SQLite only (no functions of
// our own, no extensions).
// =====================================================================================================
export type SqliteModule = typeof Sqlite;
export type Row = Record<string, SQLInputValue>;
export const DATABASE_FILE = 'notebook.db';
const BUSY_TIMEOUT_MS = 5000;              // waiting for a lock (another process holding the file) before "database is locked"
const WAL_KEEP_BYTES = 4 * 1024 * 1024;    // journal_size_limit: the -wal file is cut back to this after a checkpoint

export interface Settings { journal_mode: string; synchronous: number; busy_timeout: number; foreign_keys: number; journal_size_limit: number; sqlite_version: string }

export class Database {
  db: DatabaseSync; path: string;
  statements = new Map<string, StatementSync>();
  // node:sqlite, or null when this Obsidian's Electron has none (the plugin then does not start)
  static loadEngine(): SqliteModule | null {
    // require, not import: the plugin is CommonJS run by Obsidian, and a missing module must be caught here, not fail the load
    try { const m = require('node:sqlite') as SqliteModule; return typeof m.DatabaseSync === 'function' ? m : null; } catch { return null; }
  }
  // opens (or makes) the database file in `folder`. WAL with synchronous=FULL: a commit is on disk when it returns, also
  // after a power cut (phase 1: 1.3 ms per commit). A -wal file left large by a crash is folded in and cut to 0 here
  static open(engine: SqliteModule, folder: string): Database {
    nodeFs.mkdirSync(folder, { recursive: true });
    const path = nodePath.join(folder, DATABASE_FILE);
    const db = new engine.DatabaseSync(path, { timeout: BUSY_TIMEOUT_MS, enableForeignKeyConstraints: true });
    try {
      const mode = (db.prepare('PRAGMA journal_mode = WAL').get() as { journal_mode: string } | undefined)?.journal_mode;
      if (mode !== 'wal') throw new Error(`the database could not use WAL (journal mode ${String(mode)})`);
      db.exec(`PRAGMA synchronous = FULL; PRAGMA journal_size_limit = ${WAL_KEEP_BYTES}; PRAGMA foreign_keys = ON;`);
      db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
    } catch (e) { db.close(); throw e; }
    return new Database(db, path);
  }
  constructor(db: DatabaseSync, path: string) { this.db = db; this.path = path; }
  close() { if (this.db.isOpen) this.db.close(); this.statements.clear(); }
  private statement(sql: string) { let s = this.statements.get(sql); if (!s) { s = this.db.prepare(sql); this.statements.set(sql, s); } return s; }
  settings(): Settings {
    const one = (p: string) => Object.values(this.db.prepare(`PRAGMA ${p}`).get() || {})[0];
    return {
      journal_mode: String(one('journal_mode')), synchronous: Number(one('synchronous')), busy_timeout: Number(one('busy_timeout')),
      foreign_keys: Number(one('foreign_keys')), journal_size_limit: Number(one('journal_size_limit')),
      sqlite_version: String(Object.values(this.db.prepare('SELECT sqlite_version()').get() || {})[0]),
    };
  }
  // ---------- the layout ----------
  isNew() { return !this.db.prepare(`SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'meta'`).get(); }
  // makes the tables of an empty database; an existing one must have been made by the same layout version
  prepareLayout(layout: Layout, schemaGenerated: string) {
    if (!this.isNew()) {
      const v = this.meta('layout_version');
      if (v !== String(LAYOUT_VERSION)) throw new Error(`the database was made by layout version ${String(v)}; this plugin uses ${LAYOUT_VERSION}`);
      return false;
    }
    this.transaction(() => {
      for (const s of layout.sql()) this.db.exec(s);
      this.setMeta('layout_version', String(LAYOUT_VERSION));
      this.setMeta('schema_generated', schemaGenerated);
      this.setMeta('made', new Date().toISOString());
      this.setMeta('sqlite_version', this.settings().sqlite_version);
    });
    return true;
  }
  // the search table: made (or made again from the rows) when the database has no search layout or another one
  prepareSearch(layout: Layout) {
    if (this.meta('search_layout') === SEARCH_LAYOUT) return false;
    this.transaction(() => { for (const s of layout.searchSql()) this.db.exec(s); this.setMeta('search_layout', SEARCH_LAYOUT); });
    return true;
  }
  // ---------- meta ----------
  meta(key: string): string | null { const r = this.statement('SELECT value FROM meta WHERE key = ?').get(key) as { value: string } | undefined; return r ? r.value : null; }
  setMeta(key: string, value: string) { this.statement('INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value').run(key, value); }
  deleteMeta(key: string) { this.statement('DELETE FROM meta WHERE key = ?').run(key); }
  // ---------- transactions ----------
  // all of fn or nothing (BEGIN IMMEDIATE: takes the write lock at the start). deferForeignKeys: references are checked
  // at COMMIT, so the writes inside need no order for them (rule triggers still check each row as it is written)
  transaction<T>(fn: () => T, opts: { deferForeignKeys?: boolean } = {}): T {
    this.db.exec('BEGIN IMMEDIATE');
    try { if (opts.deferForeignKeys) this.db.exec('PRAGMA defer_foreign_keys = ON'); const r = fn(); this.db.exec('COMMIT'); return r; } catch (e) { if (this.db.isTransaction) this.db.exec('ROLLBACK'); throw e; }
  }
  // fn's writes checked by SQLite (constraints, rule triggers, references at the end) and then undone: nothing is kept.
  // Throws what SQLite refused (round 2, phase 3: a save is checked, not committed)
  check(fn: () => void) {
    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.db.exec('PRAGMA defer_foreign_keys = ON'); fn();
      if (this.statement('PRAGMA foreign_key_check').all().length) throw new Error('FOREIGN KEY constraint failed');
    } finally { if (this.db.isTransaction) this.db.exec('ROLLBACK'); }
  }
  // round 3, phase 3: what fn reads after its writes, with nothing kept (a dry run: Undo works out which pieces it would
  // change). SQLite's refusals are thrown
  peek<T>(fn: () => T): T {
    this.db.exec('BEGIN IMMEDIATE');
    try { this.db.exec('PRAGMA defer_foreign_keys = ON'); return fn(); } finally { if (this.db.isTransaction) this.db.exec('ROLLBACK'); }
  }
  // inside a transaction: fn's changes kept, or undone alone when it throws (the error is returned, not thrown)
  attempt(fn: () => void): string | null {
    this.db.exec('SAVEPOINT attempt');
    try { fn(); this.db.exec('RELEASE attempt'); return null; } catch (e) { this.db.exec('ROLLBACK TO attempt'); this.db.exec('RELEASE attempt'); return e instanceof Error ? e.message : String(e); }
  }
  // ---------- objects and links ----------
  insertObject(table: ObjectTable, row: Row) { this.insert(table.name, row); }
  insertLink(table: LinkTable, row: Row) { this.insert(table.name, row); }
  private insert(table: string, row: Row) {
    const keys = Object.keys(row);
    this.statement(`INSERT INTO ${q(table)} (${keys.map(q).join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`).run(...keys.map(k => row[k]!));
  }
  count(table: string) { return Number((this.statement(`SELECT count(*) AS n FROM ${q(table)}`).get() as { n: number }).n); }
  // ---------- rows by key (the transaction manager) ----------
  // `key` names the row: { id } for an object table, { from_id, to_id } for a relationship table
  exists(id: string) { return !!this.statement('SELECT 1 FROM object WHERE id = ?').get(id); }
  typeOf(id: string): string | null { const r = this.statement('SELECT type FROM object WHERE id = ?').get(id) as { type: string } | undefined; return r ? r.type : null; }
  row(table: string, key: Row): Row | null {
    const ks = Object.keys(key);
    return (this.statement(`SELECT * FROM ${q(table)} WHERE ${ks.map(k => `${q(k)} = ?`).join(' AND ')}`).get(...ks.map(k => key[k]!)) as Row | undefined) ?? null;
  }
  rows(table: string): Row[] { return this.statement(`SELECT * FROM ${q(table)}`).all() as Row[]; }
  rowsWhere(table: string, column: string, value: SQLInputValue): Row[] { return this.statement(`SELECT * FROM ${q(table)} WHERE ${q(column)} = ?`).all(value) as Row[]; }
  // a note's sections in order (round 3, phase 2; round 4, phase 2: name, parent)
  sectionsOf(note: string): SectionRow[] {
    // STRICT columns: id, note, parent (may be null), name, text are text; ord and level integers
    return (this.statement(`SELECT id, note, parent, ord, level, name, text FROM ${SECTIONS} WHERE note = ? ORDER BY ord`).all(note) as unknown as SectionRow[]).map(r => ({ ...r }));
  }
  // a note's own text (round 4, phase 2: the object row's `text`); null when the database does not hold it as an object
  ownText(table: string, note: string): string | null { const r = this.statement(`SELECT text FROM ${q(table)} WHERE id = ?`).get(note) as { text: string } | undefined; return r ? r.text : null; }
  // round 4, phase 3: plain statements for the link index (database/LinkIndex.ts), which keeps its own table
  run(sql: string, ...args: SQLInputValue[]) { this.statement(sql).run(...args); }
  select(sql: string, ...args: SQLInputValue[]): Row[] { return this.statement(sql).all(...args); }
  // the row as given: updated in place when its key exists (so the ID registry and search follow through their
  // triggers), inserted otherwise
  put(table: string, key: Row, row: Row) {
    if (!this.row(table, key)) { this.insert(table, row); return; }
    const ks = Object.keys(key), cols = Object.keys(row).filter(c => !ks.includes(c));
    if (!cols.length) return;
    this.statement(`UPDATE ${q(table)} SET ${cols.map(c => `${q(c)} = ?`).join(', ')} WHERE ${ks.map(k => `${q(k)} = ?`).join(' AND ')}`).run(...cols.map(c => row[c]!), ...ks.map(k => key[k]!));
  }
  remove(table: string, key: Row) { const ks = Object.keys(key); this.statement(`DELETE FROM ${q(table)} WHERE ${ks.map(k => `${q(k)} = ?`).join(' AND ')}`).run(...ks.map(k => key[k]!)); }
  // ---------- search (phase 6) ----------
  // the objects whose title, aliases, type word or body hold every piece of the typed text (as a word or the start of
  // one), best first (bm25: a title word counts 10 times a body word, aliases and the type word 5 times). `named`: every
  // piece is in the title, aliases or type word. Each piece goes to FTS5 as a quoted string, so FTS5's own syntax in what
  // is typed (" * ^ : ( ) - AND OR NOT NEAR) is only text; a piece with no word in it (punctuation) matches nothing and
  // is left out by FTS5 when other pieces are there. Control characters count as spaces (FTS5 ends a string at a NUL:
  // "unterminated string")
  search(typed: string): SearchHit[] {
    const pieces = typed.replace(/[\u0000-\u001f\u007f]/g, ' ').split(/\s+/).filter(Boolean); if (!pieces.length) return [];
    const match = pieces.map(p => `"${p.replace(/"/g, '""')}"*`).join(' ');
    return (this.statement(`SELECT o.id, o.type, bm25(search, 10.0, 5.0, 5.0, 1.0) AS score, s.rowid IN (SELECT rowid FROM search WHERE search MATCH ?) AS named
      FROM search s JOIN object o ON o.n = s.rowid WHERE search MATCH ? ORDER BY named DESC, score`).all(`{title aliases type} : (${match})`, match) as Row[])
      .map(r => ({ id: String(r.id), type: String(r.type), score: Number(r.score), named: Number(r.named) === 1 }));
  }
  // ---------- working copies (phase 5): the notes that have a file, and the state of each ----------
  // made at every open (IF NOT EXISTS), so a database from phases 2-4 gets it without a new layout version
  prepareWorkingCopies() {
    // (round 4, phase 2: state `outside`, the file no longer matches what the plugin last saved; `marks`: where the
    // sections start in the file's text the plugin last saved or read, with that text's hash, #243)
    this.db.exec(`CREATE TABLE IF NOT EXISTS working_copy (
      path TEXT PRIMARY KEY, id TEXT NOT NULL, base TEXT NOT NULL,
      state TEXT NOT NULL CHECK (state IN ('clean', 'blocked', 'outside')), problems TEXT NOT NULL DEFAULT '[]', opened TEXT NOT NULL
    ) STRICT`);
    // round 3, phase 3: the section IDs of the base's sections, in order (per-piece tracking)
    if (!(this.db.prepare(`SELECT 1 FROM pragma_table_info('working_copy') WHERE name = 'base_ids'`).get())) this.db.exec(`ALTER TABLE working_copy ADD COLUMN base_ids TEXT NOT NULL DEFAULT '[]'`);
    if (!(this.db.prepare(`SELECT 1 FROM pragma_table_info('working_copy') WHERE name = 'marks'`).get())) this.db.exec(`ALTER TABLE working_copy ADD COLUMN marks TEXT NOT NULL DEFAULT '{}'`);
  }
  workingCopies(): WorkingCopyRow[] { return (this.statement('SELECT * FROM working_copy ORDER BY path').all() as Row[]).map(r => ({ path: String(r.path), id: String(r.id), base: String(r.base), state: r.state === 'blocked' || r.state === 'outside' ? r.state : 'clean', problems: JSON.parse(String(r.problems)) as WorkingCopyProblem[], opened: String(r.opened), marks: marksOfRow(r.marks) })); }
  putWorkingCopy(w: WorkingCopyRow) { this.statement('INSERT INTO working_copy (path, id, base, state, problems, opened, marks) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (path) DO UPDATE SET id = excluded.id, base = excluded.base, state = excluded.state, problems = excluded.problems, marks = excluded.marks').run(w.path, w.id, w.base, w.state, JSON.stringify(w.problems), w.opened, JSON.stringify(w.marks ?? {})); }
  removeWorkingCopy(path: string) { this.statement('DELETE FROM working_copy WHERE path = ?').run(path); }
  // ---------- history (Undo) ----------
  addHistory(h: Omit<HistoryRow, 'n' | 'undone_by'>): number {
    const r = this.statement('INSERT INTO history (at, title, kind, undo_of, changes) VALUES (?, ?, ?, ?, ?) RETURNING n').get(h.at, h.title, h.kind, h.undo_of, new TextEncoder().encode(h.changes)) as { n: number };
    return Number(r.n);
  }
  historyRows(): HistoryRow[] { return (this.statement('SELECT * FROM history ORDER BY n').all() as Row[]).map(rowOfHistory); }
  historyRow(n: number): HistoryRow | null { const r = this.statement('SELECT * FROM history WHERE n = ?').get(n) as Row | undefined; return r ? rowOfHistory(r) : null; }
  setUndoneBy(n: number, by: number | null) { this.statement('UPDATE history SET undone_by = ? WHERE n = ?').run(by, n); }
  deleteHistory(n: number) { this.statement('UPDATE history SET undo_of = NULL WHERE undo_of = ?').run(n); this.statement('UPDATE history SET undone_by = NULL WHERE undone_by = ?').run(n); this.statement('DELETE FROM history WHERE n = ?').run(n); }
  // keeps the newest `keep` rows
  trimHistory(keep: number) {
    const cut = (this.statement('SELECT n FROM history ORDER BY n DESC LIMIT 1 OFFSET ?').get(keep) as { n: number } | undefined)?.n;
    if (cut === undefined) return;
    this.statement('UPDATE history SET undo_of = NULL WHERE undo_of <= ?').run(cut);
    this.statement('UPDATE history SET undone_by = NULL WHERE undone_by <= ?').run(cut);
    this.statement('DELETE FROM history WHERE n <= ?').run(cut);
  }
}

// a found object: `score` is bm25's (lower is better); `named`: found in its title, aliases or type word
export interface SearchHit { id: string; type: string; score: number; named: boolean }
// a note's file that is a working copy: `base` = the text last written from or imported into the database; `blocked` =
// its text could not be imported (the problems say why), so it waits and the app reads the note from it
export interface WorkingCopyProblem { rule: string; message: string }
// round 3, phase 3: `baseIds` (the stored section each of the base's sections was matched to) is gone in round 4: the
// base's text carries its sections' IDs. Round 4, phase 2: `outside` = the file no longer matches what the plugin last
// saved (decision 10: nothing committed; discarded or kept as the note's text); `marks` = where the sections start in the
// file's text the plugin last knew (the text's hash, #243), so a reopen or a start-up finds them
export interface FileMarks { hash?: string; marks?: Mark[] }
export interface WorkingCopyRow { path: string; id: string; base: string; state: 'clean' | 'blocked' | 'outside'; problems: WorkingCopyProblem[]; opened: string; marks?: FileMarks }
const marksOfRow = (v: unknown): FileMarks => { try { const o: unknown = JSON.parse(typeof v === 'string' ? v : '{}'); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
// one finished action: `changes` is the JSON text the transaction manager wrote (its row and note steps)
export interface HistoryRow { n: number; at: string; title: string; kind: string; undo_of: number | null; undone_by: number | null; changes: string }
const rowOfHistory = (r: Row): HistoryRow => ({
  n: Number(r.n), at: String(r.at), title: String(r.title), kind: String(r.kind),
  undo_of: r.undo_of === null ? null : Number(r.undo_of), undone_by: r.undone_by === null ? null : Number(r.undone_by),
  changes: r.changes instanceof Uint8Array ? new TextDecoder().decode(r.changes) : String(r.changes),
});
