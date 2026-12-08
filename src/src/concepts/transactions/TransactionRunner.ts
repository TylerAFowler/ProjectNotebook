// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Notice, FileSystemAdapter, stringifyYaml, TFile } from 'obsidian';
import * as nodeFs from 'fs';
import { NOT_REMOVED } from '../../shared/constants';
import { moment, nowStamp } from '../../shared/dates';
import { plural, sleep } from '../../shared/util';
import type { Host } from '../../Host';
import { frontMatterText } from '../../objects/propertyValues';
import type { FrontMatter } from '../../objects/propertyValues';
import { Refused, TrashFailed } from './errors';
import type { JournalEntry, Step, Rollback, HistoryEntry } from './Journal';
import type { Transaction } from './Transaction';
import type { Change } from './types';

const errorText = (e: unknown) => e instanceof Error ? e.message : String(e);
const nameOfPath = (path: string) => path.split('/').pop()!.replace(/\.md$/, '');
const newJournalId = () => moment().format('YYYYMMDDHHmmss') + '-' + Math.random().toString(36).slice(2, 6);
// "2 notes … and are" / "N-… … and is": the part of a notice about notes moved to NOT_REMOVED
const movedText = (moved: string[]) => moved.length ? `${moved.length === 1 ? nameOfPath(moved[0]!) : plural(moved.length, 'note')} could not be moved to the system trash and ${moved.length === 1 ? 'is' : 'are'} now in ${NOT_REMOVED}/.` : '';

// ---------- running a transaction ----------
export const TransactionRunner = {
  // read straight from disk: the adapter's async read waits behind Obsidian's indexing of the notes just written, which
  // made each step of a 3,000-note change cost ~40 ms in reads alone
  // a progress notice for a big action ("n of N notes"); prog(null) closes it
  progress(plugin: Host, title: string, total: number): (i: number | null) => void {
    if (total < 200) return () => { };
    let n: Notice | null = null;
    return i => { if (i === null) { n?.hide(); n = null; return; } if (i % 50) return; const text = `${title}: ${i.toLocaleString()} of ${total.toLocaleString()} notes`; if (!n) n = new Notice(text, 0); else n.setMessage(text); };
  },
  async readText(plugin: Host, path: string): Promise<string | null> {
    const ad = plugin.app.vault.adapter;
    if (ad instanceof FileSystemAdapter) { try { return nodeFs.readFileSync(ad.getFullPath(path), 'utf8'); } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null; throw e; } }
    try { return (await ad.exists(path)) ? await ad.read(path) : null; } catch { return null; }
  },
  // the commit order: link-note creates, edits, main-note creates, main-note trashes, link-note trashes
  plan(transaction: Transaction) {
    const rank = (c: Change) => c.kind === 'create' ? (c.link ? 0 : 2) : c.kind === 'modify' ? 1 : (c.link ? 4 : 3);
    return [...transaction.changes.values()].filter(c => c.kind !== 'modify' || c.frontMatterOperations.length || c.bodyOps.length).sort((a, b) => rank(a) - rank(b));
  },
  async run(plugin: Host, transaction: Transaction): Promise<{ ok: true; empty?: true; journal?: JournalEntry } | { ok: false; back: true }> {
    if (transaction.isEmpty()) return { ok: true, empty: true };
    await plugin.rules.beforeCommit(transaction);                       // relationship hooks (e.g. NextAction cleared)
    if (!transaction.options.raw) {
      const bad = plugin.rules.constraints(transaction.view(), transaction);
      if (bad.length) throw new Refused(bad);
      const go = await plugin.rules.expectations(transaction.view(), transaction);
      if (!go) return { ok: false, back: true };
    }
    const j: JournalEntry = { id: newJournalId(), title: transaction.title, at: nowStamp(), kind: transaction.options.kind || 'action', undoOf: transaction.options.undoOf || null, state: 'open', steps: [] };
    plugin.journal.open(j);
    const waits: Promise<unknown>[] = [], plan = this.plan(transaction), prog = this.progress(plugin, transaction.title, plan.length);
    plugin.busy = (plugin.busy || 0) + 1;
    try {
      for (const c of plan) {
        prog(j.steps.length);
        const step: Step = { path: c.path, kind: c.kind, before: await this.readText(plugin, c.path) };
        j.steps.push(step); plugin.journal.before(j, step);
        if (plugin.debug.failAtStep === j.steps.length) { plugin.debug.failAtStep = 0; throw new Error(`Injected failure at step ${j.steps.length}`); }
        if (plugin.debug.pauseAtStep === j.steps.length) { plugin.debug.pauseAtStep = 0; plugin.note('tx-paused', { transaction: j.id, step: j.steps.length }); await sleep(plugin.debug.pauseMs || 60000); }
        plugin.ownWrites.set(c.path, Date.now());
        if (c.kind !== 'trash') waits.push(plugin.awaitIndexed(c.path));
        const wrote = await this.exec(plugin, c);
        if (!wrote) plugin.resolveWaiters(c.path);
        step.after = await this.readText(plugin, c.path); plugin.journal.after(j, step);
      }
      j.state = 'done'; plugin.journal.close(j); prog(null);
    } catch (e) {
      prog(null); plugin.busy--;
      console.error('PN transaction failed', e);
      const rb = await this.rollback(plugin, j);
      j.state = 'rolledback'; plugin.journal.close(j);
      const moved = movedText(rb.moved);
      new Notice(`Not done: ${transaction.title}. ${errorText(e)}. ${rb.conflicts.length ? `Could not put back: ${rb.conflicts.join(', ')}.` : moved ? '' : 'Nothing was changed.'}${moved ? (rb.conflicts.length ? ' ' : '') + moved : ''}`, 10000);
      plugin.note('tx-rolledback', { title: transaction.title, error: errorText(e), rb });
      throw Object.assign(e instanceof Error ? e : new Error(String(e)), { rolledBack: true });
    }
    plugin.busy--;
    await Promise.race([Promise.all(waits), sleep(4000)]);
    for (const [rule, id] of transaction.exceptions) plugin.rules.addException(rule, id);
    plugin.store.version++; plugin.bump();
    plugin.note('tx', { title: transaction.title, steps: j.steps.length });
    return { ok: true, journal: j };
  },
  async exec(plugin: Host, c: Change) {
    const vault = plugin.app.vault;
    if (c.kind === 'create') {
      const folder = c.path.split('/').slice(0, -1).join('/');
      if (folder && !vault.getAbstractFileByPath(folder)) { try { await vault.createFolder(folder); } catch { } }
      await vault.create(c.path, `---\n${stringifyYaml(c.frontMatter)}---\n${c.body}`);
      return true;
    }
    const f = vault.getAbstractFileByPath(c.path); if (!(f instanceof TFile)) throw new Error(`${c.path} is gone`);
    if (c.kind === 'trash') { if (!(await plugin.app.fileManager.trashFile(f))) throw new TrashFailed(c.path, plugin.titleOf(c.id)); return true; }
    let wrote = false;
    // a step that changes nothing writes nothing (no file event to wait for)
    if (c.frontMatterOperations.length) { const cur: FrontMatter = plugin.app.metadataCache.getFileCache(f)?.frontmatter || {}, m = JSON.parse(JSON.stringify(cur)) as FrontMatter; for (const fn of c.frontMatterOperations) fn(m); if (JSON.stringify(m) !== JSON.stringify(cur)) { await plugin.app.fileManager.processFrontMatter(f, (mm: FrontMatter) => { for (const fn of c.frontMatterOperations) fn(mm); }); wrote = true; } }
    if (c.bodyOps.length) await vault.process(f, s => { const p = frontMatterText(s); let b = s.slice(p.length); for (const fn of c.bodyOps) b = fn(b); if (p + b !== s) wrote = true; return p + b; });
    return wrote;
  },
  // put each done step back, newest first, only where the file is as the step left it. A file the step made that the
  // system trash refuses goes to NOT_REMOVED, out of Obsidian's sight; if even that fails it is reported like a conflict
  async rollback(plugin: Host, j: JournalEntry): Promise<Rollback> {
    const conflicts: string[] = [], moved: string[] = [];
    for (const s of [...j.steps].reverse()) {
      const cur = await this.readText(plugin, s.path);
      if (cur === s.before) continue;
      if (s.after !== undefined && cur !== s.after) { conflicts.push(s.path); continue; }
      try { await this.putText(plugin, s.path, s.before); } catch (e) {
        if (!(e instanceof TrashFailed)) throw e;
        if (await this.moveAside(plugin, s.path)) moved.push(s.path); else conflicts.push(s.path);
      }
    }
    return { conflicts, moved };
  },
  // text null = the file should not exist (throws TrashFailed when the system trash refuses it)
  async putText(plugin: Host, path: string, text: string | null) {
    const vault = plugin.app.vault, f = vault.getAbstractFileByPath(path);
    plugin.ownWrites.set(path, Date.now());
    if (text === null) { if (f instanceof TFile) { if (!(await plugin.app.fileManager.trashFile(f))) throw new TrashFailed(path, plugin.titleOf(f.basename)); } else if (await vault.adapter.exists(path)) await vault.adapter.remove(path); return; }
    if (f instanceof TFile) { await vault.modify(f, text); return; }
    const folder = path.split('/').slice(0, -1).join('/'); if (folder && !vault.getAbstractFileByPath(folder)) { try { await vault.createFolder(folder); } catch { } }
    if (await vault.adapter.exists(path)) await vault.adapter.write(path, text); else await vault.create(path, text);
  },
  // move a file into NOT_REMOVED (a hidden folder: Obsidian stops seeing it, so it stops being a note); its new path,
  // or null if that failed too
  async moveAside(plugin: Host, path: string): Promise<string | null> {
    const ad = plugin.app.vault.adapter, name = path.split('/').pop()!, dot = name.lastIndexOf('.');
    const base = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : '';
    try {
      if (!(await ad.exists(NOT_REMOVED))) await ad.mkdir(NOT_REMOVED);
      let to = `${NOT_REMOVED}/${name}`;
      for (let n = 2; await ad.exists(to); n++) to = `${NOT_REMOVED}/${base} ${n}${ext}`;
      plugin.ownWrites.set(path, Date.now());
      await ad.rename(path, to);
      plugin.note('not-removed', { path, to });
      return to;
    } catch (e) { console.error('PN: could not move aside', path, e); return null; }
  },
  // a journal left open (Obsidian closed or crashed during a transaction): roll it back
  async recover(plugin: Host) {
    const out: string[] = [];
    for (const j of plugin.journal.leftovers()) {
      if (j.bad) { plugin.journal.removeLeftover(j); out.push(`${j.file}: unreadable, removed`); continue; }
      const rb = await this.rollback(plugin, j);
      plugin.journal.removeLeftover(j);
      out.push(`${j.title}: ${rb.conflicts.length ? 'could not put back ' + rb.conflicts.join(', ') : 'rolled back (' + plural(j.steps.length, 'step') + ')'}${rb.moved.length ? '. ' + movedText(rb.moved) : ''}`);
    }
    if (out.length) { new Notice(`Project Notebook: an action was interrupted last time and has been undone.\n${out.join('\n')}`, 0); plugin.note('recovered', out); }
    return out;
  },
  // ---------- step 4: Undo / Redo from the history. An action is undone only if every file it touched is still as
  // it left it; otherwise it says which file changed. Redo = undo of the undo. ----------
  async check(plugin: Host, entry: HistoryEntry): Promise<{ ok: true } | { ok: false; path: string }> {
    for (const s of entry.steps) { const cur = await this.readText(plugin, s.path); if (cur !== s.after) return { ok: false, path: s.path }; }
    return { ok: true };
  },
  async undoEntry(plugin: Host, entry: HistoryEntry, kind: 'undo' | 'redo') {
    const c = await this.check(plugin, entry);
    if (!c.ok) {
      const f = plugin.app.vault.getAbstractFileByPath(c.path), name = f instanceof TFile ? plugin.titleOf(f.basename) : c.path.split('/').pop();
      new Notice(`Can't ${kind === 'redo' ? 'redo' : 'undo'} "${entry.title}": ${name} has changed since.`, 8000);
      return false;
    }
    const j: JournalEntry = { id: newJournalId(), title: kind === 'redo' ? entry.title.replace(/^Undo: /, '') : `Undo: ${entry.title}`, at: nowStamp(), kind, undoOf: entry.id, state: 'open', steps: [] };
    plugin.journal.open(j);
    const waits: Promise<unknown>[] = [], prog = this.progress(plugin, j.title, entry.steps.length);
    plugin.busy = (plugin.busy || 0) + 1;
    try {
      for (const s of [...entry.steps].reverse()) {
        prog(j.steps.length);
        const step: Step = { path: s.path, kind: 'put', before: await this.readText(plugin, s.path) }; j.steps.push(step); plugin.journal.before(j, step);
        if (s.before !== null && step.before !== s.before) waits.push(plugin.awaitIndexed(s.path));
        await this.putText(plugin, s.path, s.before);
        step.after = await this.readText(plugin, s.path); plugin.journal.after(j, step);
      }
      j.state = 'done'; plugin.journal.close(j); prog(null); plugin.busy--;
      await Promise.race([Promise.all(waits), sleep(4000)]);
    } catch (e) {
      prog(null); plugin.busy--; const rb = await this.rollback(plugin, j); j.state = 'rolledback'; plugin.journal.close(j);
      const back = rb.conflicts.length ? ` Could not put back: ${rb.conflicts.join(', ')}.` : ' Nothing was changed.';
      if (e instanceof TrashFailed) new Notice(`Can't ${kind === 'redo' ? 'redo' : 'undo'} "${entry.title}": ${e.message}.${back}`, 8000);
      else new Notice(`Undo failed: ${errorText(e)}${rb.conflicts.length ? '' : ' Nothing was changed.'}`);
      return false;
    }
    const h = plugin.journal.history.find(x => x.id === entry.id); if (h) { h.undoneBy = j.id; plugin.journal.saveHistory(); }
    await plugin.refreshTrash(); plugin.store.version++; plugin.bump();
    plugin.note(kind, { title: entry.title });
    return true;
  },
  lastUndoable(plugin: Host) { const h = plugin.journal.history; for (let i = h.length - 1; i >= 0; i--) { const e = h[i]!; if (e.kind !== 'undo' && !e.undoneBy) return e; } return null; },
  // newest first: redos are skipped, an undo not yet redone is the answer, an action not undone ends the search (a
  // new action after an undo means there is nothing to redo)
  lastRedoable(plugin: Host) { const h = plugin.journal.history; for (let i = h.length - 1; i >= 0; i--) { const e = h[i]!; if (e.kind === 'redo') continue; if (e.kind === 'undo') { if (!e.undoneBy) return e; continue; } if (!e.undoneBy) return null; } return null; },
};
