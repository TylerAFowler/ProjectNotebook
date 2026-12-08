// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { FileSystemAdapter } from 'obsidian';
import * as nodeCrypto from 'crypto';
import * as nodePath from 'path';
import * as nodeOs from 'os';
import * as nodeFs from 'fs';
import type { Host } from '../../Host';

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
  plugin: Host; directory: string; histFile: string; history: HistoryEntry[];
  constructor(plugin: Host) {
    this.plugin = plugin;
    const ad = plugin.app.vault.adapter, base = ad instanceof FileSystemAdapter ? ad.getBasePath() : plugin.app.vault.getName();
    const key = `${plugin.app.vault.getName().replace(/[^\w.-]+/g, '_')}-${nodeCrypto.createHash('sha1').update(base).digest('hex').slice(0, 8)}`;
    const root = process.platform === 'win32' ? (process.env.LOCALAPPDATA || nodePath.join(nodeOs.homedir(), 'AppData', 'Local')) : (process.env.XDG_STATE_HOME || nodePath.join(nodeOs.homedir(), '.local', 'state'));
    this.directory = nodePath.join(root, 'ProjectNotebook', key);
    nodeFs.mkdirSync(this.directory, { recursive: true });
    this.histFile = nodePath.join(this.directory, 'history.json');
    try { this.history = JSON.parse(nodeFs.readFileSync(this.histFile, 'utf8')) as HistoryEntry[]; } catch { this.history = []; }
  }
  // an open journal is append-only lines: the action, then each step's "before" before it runs and its "after" right
  // after (rewriting the whole file per step made a 3,000-note change take minutes)
  openPath(id: string) { return nodePath.join(this.directory, `journal-${id}.jsonl`); }
  open(j: JournalEntry) { const { steps, ...head } = j; nodeFs.writeFileSync(this.openPath(j.id), JSON.stringify(head) + '\n'); }
  before(j: JournalEntry, step: Step) { nodeFs.appendFileSync(this.openPath(j.id), JSON.stringify({ i: j.steps.length - 1, path: step.path, kind: step.kind, before: step.before }) + '\n'); }
  after(j: JournalEntry, step: Step) { nodeFs.appendFileSync(this.openPath(j.id), JSON.stringify({ i: j.steps.indexOf(step), after: step.after }) + '\n'); }
  read(file: string): JournalEntry {
    const lines = nodeFs.readFileSync(nodePath.join(this.directory, file), 'utf8').split('\n').filter(Boolean);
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
    const max = Math.max(1, Number(this.plugin.settings.undoHistory) || 100);
    if (this.history.length > max) this.history.splice(0, this.history.length - max);
    this.saveHistory();
  }
  saveHistory() { nodeFs.writeFileSync(this.histFile, JSON.stringify(this.history)); }
  leftovers(): Leftover[] { return nodeFs.readdirSync(this.directory).filter(n => /^journal-.*\.jsonl$/.test(n)).map(n => { try { return this.read(n); } catch { return { id: n, bad: true as const, file: n }; } }); }
  removeLeftover(j: Leftover) { try { nodeFs.unlinkSync(j.file ? nodePath.join(this.directory, j.file) : this.openPath(j.id)); } catch { } }
}
