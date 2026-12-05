// @ts-nocheck (not typed yet: TypeScript conversion steps 2-3 remove this line as each part is typed)
// =====================================================================================================
// Step 3: transactions. Every write the app makes goes through one: the action collects a change set (create, set a
// property, edit the body, attach, detach, trash); the change set is checked against the constraints on an overlay
// view of the vault BEFORE any write; expectations that are about to break are asked about (forms only); then a
// journal is written to the local state folder and the steps are carried out in the commit order (link notes first,
// the main note last for creates; the main note first for deletes). Each step's state before is journaled before it
// runs and its state after right after it. A failure rolls the done steps back; a journal left open by a crash is
// rolled back at the next start. Finished journals are the Undo history (step 4).
// =====================================================================================================
import { Notice, moment, stringifyYaml, normalizePath, TFile, FileSystemAdapter } from 'obsidian';
import * as nodeCrypto from 'crypto';
import * as nodePath from 'path';
import * as nodeOs from 'os';
import * as nodeFs from 'fs';
import { nowStamp, sleep, plural, fmPart } from './00-head';

export class Refused extends Error { constructor(problems) { super(problems.map(p => p.message).join(' ')); this.problems = problems; } }

export class Tx {
  constructor(P, title, opts = {}) {
    this.P = P; this.S = P.store; this.title = title; this.opts = opts;
    this.changes = new Map(); // id -> { id, path, kind: create|modify|trash, link: bool, fm (create), fmOps: [], bodyOps: [], body (create) }
    this.handled = new Map(); // ruleId -> Set(ids) the action already asked about (no generic dialog for them)
    this.exceptions = [];     // [ruleId, id] to record as exceptions when committed
    this.notes = [];          // what happened, for the notice / log
  }
  // ---------- building the change set ----------
  newId(name) {
    const pre = name === 'Link' ? this.S.schema.linkNotes.id_prefix : this.S.schema.objects[name].prefix, stamp = moment().format('YYYYMMDD-HHmmss');
    for (;;) { const id = `${pre}${stamp}-${Math.random().toString(36).slice(2, 5).padEnd(3, '0')}`; if (!this.S.exists(id) && !this.P.trash.has(id) && !this.changes.has(id)) return id; }
  }
  change(id) {
    let c = this.changes.get(id); if (c) return c;
    const f = this.S.file(id); if (!f) throw new Error(`No note with the ID ${id}`);
    c = { id, path: f.path, kind: 'modify', link: this.S.isLinkNote(id), fmOps: [], bodyOps: [] }; this.changes.set(id, c); return c;
  }
  // a note made by this transaction. `name` is a schema object name; fm holds its attributes; body the text below `# Title`
  create(name, title, props = {}, body = '') {
    const o = this.S.schema.objects[name], id = this.newId(name);
    const fm = { type: o.type, title, aliases: [title], created: nowStamp(), ...props };
    for (const k of Object.keys(fm)) if (fm[k] === undefined || fm[k] === null || fm[k] === '' || (Array.isArray(fm[k]) && !fm[k].length && k !== 'aliases')) delete fm[k];
    this.changes.set(id, { id, path: normalizePath(`${o.folder}/${id}.md`), kind: 'create', link: false, name, fm, body: `# ${title}\n\n${body}`, fmOps: [], bodyOps: [] });
    return id;
  }
  // a note at a fixed path (the fixed pages): its basename is its ID
  createAt(path, fm, body) {
    const id = path.split('/').pop().replace(/\.md$/, '');
    this.changes.set(id, { id, path: normalizePath(path), kind: 'create', link: false, fm, body, fmOps: [], bodyOps: [] });
    return id;
  }
  // a property edit as a function (relinking: every value of the note)
  fmFn(id, fn) { const c = this.changes.get(id) || this.change(id); if (c.kind === 'create') fn(c.fm); else if (c.kind === 'modify') { c.fmOps.push(fn); c.maintenance = false; } }
  // edits that only keep links right (link words after a title change, a deleted person's name): allowed on archived
  // notes (C-archived-read-only). Any other edit to the same note in the transaction makes it a content change.
  maintain(id) {
    const c = this.changes.get(id) || this.change(id); if (c.kind !== 'modify') return this;
    if (c.maintenance !== false && !c.fmOps.length && !c.bodyOps.length) c.maintenance = true;
    return { fmFn: (i, fn) => { c.fmOps.push(fn); }, body: (i, fn) => { c.bodyOps.push(fn); } };
  }
  // any file by path (a page, a note the user made): only property and body edits
  touchPath(path) { const f = this.P.app.vault.getAbstractFileByPath(path); if (!(f instanceof TFile)) throw new Error('No file ' + path); return this.change(f.basename); }
  set(id, key, value) {
    const c = this.changes.get(id) || this.change(id);
    if (c.kind === 'trash') return;
    if (c.kind === 'create') { if (value === undefined || value === null || value === '' || (Array.isArray(value) && !value.length)) delete c.fm[key]; else c.fm[key] = value; return; }
    c.fmOps.push(m => { if (value === undefined || value === null || value === '' || (Array.isArray(value) && !value.length)) delete m[key]; else m[key] = value; }); c.maintenance = false;
  }
  setMany(id, obj) { for (const [k, v] of Object.entries(obj)) this.set(id, k, v); }
  body(id, fn) { const c = this.changes.get(id) || this.change(id); if (c.kind === 'create') c.body = fn(c.body); else if (c.kind === 'modify') { c.bodyOps.push(fn); c.maintenance = false; } }
  trash(id) {
    const c = this.changes.get(id);
    if (c?.kind === 'create') { this.changes.delete(id); return; }
    const f = this.S.file(id); if (!f) return;
    this.changes.set(id, { id, path: f.path, kind: 'trash', link: this.S.isLinkNote(id), fmOps: [], bodyOps: [] });
  }
  // the title as this transaction leaves it
  titleOf(id) { const c = this.changes.get(id); if (c?.kind === 'create') return c.fm.title != null ? String(c.fm.title) : id; const t = c?.newTitle ?? this.S.fm(id)?.title; return t != null && String(t).trim() ? String(t) : id; }
  link(id) { if (this.S.schema.singletons[id] || this.P.pageKeyOf(id)) return `[[${id}]]`; const t = this.titleOf(id); return t.includes(']]') || t === id ? `[[${id}]]` : `[[${id}|${t}]]`; }
  // ---------- relationships ----------
  attach(rel, from, to, attrs = {}) {
    const r = this.S.schema.relationships[rel];
    if (r.storage.form === 'Pointer') { this.set(from, r.storage.property, this.link(to)); for (const [k, v] of Object.entries(attrs)) this.set(from, k, v); return; }
    if (r.storage.form !== 'LinkNote') throw new Error(`${rel} is read-only`);
    if (this.linkNotes(rel, from, to).length) { for (const [k, v] of Object.entries(attrs)) this.setLinkAttr(rel, from, to, k, v); return; } // already linked: never a second link note
    const id = this.newId('Link');
    const fm = { type: this.S.schema.linkNotes.note_type, rel, from: this.link(from), to: this.link(to), created: nowStamp(), ...attrs };
    this.changes.set(id, { id, path: normalizePath(`${this.S.schema.linkNotes.folder}/${id}.md`), kind: 'create', link: true, fm, body: '', fmOps: [], bodyOps: [] });
  }
  detach(rel, from, to) {
    const r = this.S.schema.relationships[rel];
    if (r.storage.form === 'Pointer') { if (to && this.S.outEdges(rel, from)[0]?.to !== to && this.post(from)?.[r.storage.property] && this.S.resolve(this.post(from)[r.storage.property])?.to !== to) return; this.set(from, r.storage.property, undefined); for (const la of r.link_attributes) this.set(from, la.name, undefined); return; }
    for (const lid of this.linkNotes(rel, from, to)) this.trash(lid);
  }
  // link notes (existing and made in this transaction) for rel from -> to (to null = any)
  linkNotes(rel, from, to) {
    const out = [];
    for (const e of this.S.out.get(rel)?.get(from) || []) if (e.via && (to == null || e.to === to) && this.changes.get(e.via)?.kind !== 'trash') out.push(e.via);
    for (const c of this.changes.values()) if (c.kind === 'create' && c.link && c.fm.rel === rel) { const a = this.S.resolve(c.fm.from)?.to, b = this.S.resolve(c.fm.to)?.to; if (a === from && (to == null || b === to)) out.push(c.id); }
    return out;
  }
  setLinkAttr(rel, from, to, key, value) {
    const r = this.S.schema.relationships[rel];
    if (r.storage.form === 'Pointer') { this.set(from, key, value); return; }
    for (const lid of this.linkNotes(rel, from, to)) this.set(lid, key, value);
  }
  // every link note that has this object at either end (Delete = Detach everything + remove)
  // Its own link notes (it is the From end) always go. Link notes pointing AT it go for Aggregation (a project loses a
  // deleted area); for an Association they stay, so the other side shows "(deleted)" with Restore, unless `all`
  // (a person deleted with "Delete anyway": the link notes about them go too).
  detachAllLinkNotes(id, all = false) {
    for (const [rel, r] of this.S.schema.linkRels) {
      for (const e of this.S.out.get(rel)?.get(id) || []) if (e.via) this.trash(e.via);
      if (all || r.kind !== 'Association') for (const e of this.S.inn.get(rel)?.get(id) || []) if (e.via) this.trash(e.via);
    }
  }
  // ---------- the state this transaction leaves (overlay) ----------
  post(id) {
    const c = this.changes.get(id);
    if (!c) return this.S.fm(id);
    if (c.kind === 'trash') return null;
    if (c.kind === 'create') return c.fm;
    if (!c._post || c._postN !== c.fmOps.length) { const m = JSON.parse(JSON.stringify(this.S.fm(id) || {})); for (const fn of c.fmOps) fn(m); c._post = m; c._postN = c.fmOps.length; }
    return c._post;
  }
  exists(id) { const c = this.changes.get(id); if (c) return c.kind !== 'trash'; return this.S.exists(id); }
  view() { return new TxView(this); }
  isEmpty() { return ![...this.changes.values()].some(c => c.kind !== 'modify' || c.fmOps.length || c.bodyOps.length); }
}

// The vault as the transaction will leave it: what constraints and expectations are checked against
class TxView {
  constructor(tx) {
    this.tx = tx; this.S = tx.S; this.schema = tx.S.schema;
    this.added = new Map(); // rel -> edges contributed by changed notes
    for (const c of tx.changes.values()) {
      if (c.kind === 'trash') continue;
      for (const e of this.S.edgesOfFm(c.id, tx.post(c.id), c.path)) { if (!this.added.has(e.rel)) this.added.set(e.rel, []); this.added.get(e.rel).push(e); }
    }
  }
  exists(id) { return this.tx.exists(id); }
  fm(id) { return this.tx.post(id); }
  nameOf(id) { const t = this.fm(id)?.type; return t ? this.schema.nameOfType(t) : null; }
  title(id) { return this.tx.titleOf(id); }
  live(e) { return !this.tx.changes.has(e.via || e.from); }
  ok(rel, e) { return this.schema.relationships[rel].storage.form === 'LinkNote' ? this.exists(e.from) && this.exists(e.via) : this.exists(e.from); }
  out(rel, id) { return [...(this.S.out.get(rel)?.get(id) || []).filter(e => this.live(e)), ...(this.added.get(rel) || []).filter(e => e.from === id)].filter(e => this.ok(rel, e)); }
  inn(rel, id) { return [...(this.S.inn.get(rel)?.get(id) || []).filter(e => this.live(e)), ...(this.added.get(rel) || []).filter(e => e.to === id)].filter(e => this.ok(rel, e)); }
  target(rel, id) { const e = this.out(rel, id)[0]; return e && this.exists(e.to) ? e.to : null; }
}

// =====================================================================================================
// The journal: %LOCALAPPDATA%\ProjectNotebook\<vault> on Windows (Local, not Roaming), $XDG_STATE_HOME (default
// ~/.local/state) elsewhere. Per device, never synced. <vault> = the vault's folder name + a hash of its full path.
// =====================================================================================================
export class Journal {
  constructor(P) {
    this.P = P;
    const base = P.app.vault.adapter instanceof FileSystemAdapter ? P.app.vault.adapter.getBasePath() : P.app.vault.getName();
    const key = `${P.app.vault.getName().replace(/[^\w.-]+/g, '_')}-${nodeCrypto.createHash('sha1').update(base).digest('hex').slice(0, 8)}`;
    const root = process.platform === 'win32' ? (process.env.LOCALAPPDATA || nodePath.join(nodeOs.homedir(), 'AppData', 'Local')) : (process.env.XDG_STATE_HOME || nodePath.join(nodeOs.homedir(), '.local', 'state'));
    this.dir = nodePath.join(root, 'ProjectNotebook', key);
    nodeFs.mkdirSync(this.dir, { recursive: true });
    this.histFile = nodePath.join(this.dir, 'history.json');
    try { this.history = JSON.parse(nodeFs.readFileSync(this.histFile, 'utf8')); } catch { this.history = []; }
  }
  // an open journal is append-only lines: the action, then each step's "before" before it runs and its "after" right
  // after (rewriting the whole file per step made a 3,000-note change take minutes)
  openPath(id) { return nodePath.join(this.dir, `journal-${id}.jsonl`); }
  open(j) { const { steps, ...head } = j; nodeFs.writeFileSync(this.openPath(j.id), JSON.stringify(head) + '\n'); }
  before(j, step) { nodeFs.appendFileSync(this.openPath(j.id), JSON.stringify({ i: j.steps.length - 1, path: step.path, kind: step.kind, before: step.before }) + '\n'); }
  after(j, step) { nodeFs.appendFileSync(this.openPath(j.id), JSON.stringify({ i: j.steps.indexOf(step), after: step.after }) + '\n'); }
  read(file) {
    const lines = nodeFs.readFileSync(nodePath.join(this.dir, file), 'utf8').split('\n').filter(Boolean);
    const j = { ...JSON.parse(lines[0]), steps: [], file };
    for (const [n, l] of lines.slice(1).entries()) {
      let r; try { r = JSON.parse(l); } catch (e) { if (n === lines.length - 2) break; throw e; } // a last line cut off by the crash
      if ('before' in r) j.steps[r.i] = { path: r.path, kind: r.kind, before: r.before }; else if (j.steps[r.i]) j.steps[r.i].after = r.after;
    }
    j.steps = j.steps.filter(Boolean);
    return j;
  }
  close(j) {
    try { nodeFs.unlinkSync(this.openPath(j.id)); } catch { }
    if (j.state !== 'done' || j.quietHistory) return;
    this.history.push({ id: j.id, title: j.title, at: j.at, kind: j.kind || 'action', undoOf: j.undoOf || null, steps: j.steps.map(s => ({ path: s.path, before: s.before, after: s.after })) });
    const max = Math.max(1, Number(this.P.settings.undoHistory) || 100);
    if (this.history.length > max) this.history.splice(0, this.history.length - max);
    this.saveHistory();
  }
  saveHistory() { nodeFs.writeFileSync(this.histFile, JSON.stringify(this.history)); }
  leftovers() { return nodeFs.readdirSync(this.dir).filter(n => /^journal-.*\.jsonl$/.test(n)).map(n => { try { return this.read(n); } catch { return { id: n, bad: true, file: n }; } }); }
  removeLeftover(j) { try { nodeFs.unlinkSync(j.file ? nodePath.join(this.dir, j.file) : this.openPath(j.id)); } catch { } }
}

// ---------- running a transaction ----------
export const TxRunner = {
  // read straight from disk: the adapter's async read waits behind Obsidian's indexing of the notes just written, which
  // made each step of a 3,000-note change cost ~40 ms in reads alone
  // a progress notice for a big action ("n of N notes"); prog(null) closes it
  progress(P, title, total) {
    if (total < 200) return () => { };
    let n = null;
    return i => { if (i === null) { n?.hide(); n = null; return; } if (i % 50) return; const text = `${title}: ${i.toLocaleString()} of ${total.toLocaleString()} notes`; if (!n) n = new Notice(text, 0); else n.setMessage(text); };
  },
  async readText(P, path) {
    const ad = P.app.vault.adapter;
    if (ad instanceof FileSystemAdapter) { try { return nodeFs.readFileSync(ad.getFullPath(path), 'utf8'); } catch (e) { if (e.code === 'ENOENT') return null; throw e; } }
    try { return (await ad.exists(path)) ? await ad.read(path) : null; } catch { return null; }
  },
  // the commit order: link-note creates, edits, main-note creates, main-note trashes, link-note trashes
  plan(tx) {
    const rank = c => c.kind === 'create' ? (c.link ? 0 : 2) : c.kind === 'modify' ? 1 : (c.link ? 4 : 3);
    return [...tx.changes.values()].filter(c => c.kind !== 'modify' || c.fmOps.length || c.bodyOps.length).sort((a, b) => rank(a) - rank(b));
  },
  async run(P, tx) {
    if (tx.isEmpty()) return { ok: true, empty: true };
    await P.rules.beforeCommit(tx);                       // relationship hooks (e.g. NextAction cleared)
    if (!tx.opts.raw) {
      const bad = P.rules.constraints(tx.view(), tx);
      if (bad.length) throw new Refused(bad);
      const go = await P.rules.expectations(tx.view(), tx);
      if (!go) return { ok: false, back: true };
    }
    const j = { id: moment().format('YYYYMMDDHHmmss') + '-' + Math.random().toString(36).slice(2, 6), title: tx.title, at: nowStamp(), kind: tx.opts.kind || 'action', undoOf: tx.opts.undoOf || null, state: 'open', steps: [] };
    P.journal.open(j);
    const waits = [], plan = this.plan(tx), prog = this.progress(P, tx.title, plan.length);
    P.busy = (P.busy || 0) + 1;
    try {
      for (const c of plan) {
        prog(j.steps.length);
        const step = { path: c.path, kind: c.kind, before: await this.readText(P, c.path) };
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
      new Notice(`Not done: ${tx.title}. ${e.message || e}. ${rb.conflicts.length ? `Could not put back: ${rb.conflicts.join(', ')}.` : 'Nothing was changed.'}`, 10000);
      P.note('tx-rolledback', { title: tx.title, error: String(e.message || e), rb });
      throw Object.assign(e, { rolledBack: true });
    }
    P.busy--;
    await Promise.race([Promise.all(waits), sleep(4000)]);
    for (const [rule, id] of tx.exceptions) P.rules.addException(rule, id);
    P.store.v++; P.bump();
    P.note('tx', { title: tx.title, steps: j.steps.length });
    return { ok: true, journal: j };
  },
  async exec(P, c) {
    const vault = P.app.vault;
    if (c.kind === 'create') {
      const folder = c.path.split('/').slice(0, -1).join('/');
      if (folder && !vault.getAbstractFileByPath(folder)) { try { await vault.createFolder(folder); } catch { } }
      await vault.create(c.path, `---\n${stringifyYaml(c.fm)}---\n${c.body}`);
      return true;
    }
    const f = vault.getAbstractFileByPath(c.path); if (!(f instanceof TFile)) throw new Error(`${c.path} is gone`);
    if (c.kind === 'trash') { await P.app.fileManager.trashFile(f); return true; }
    let wrote = false;
    // a step that changes nothing writes nothing (no file event to wait for)
    if (c.fmOps.length) { const cur = P.app.metadataCache.getFileCache(f)?.frontmatter || {}, m = JSON.parse(JSON.stringify(cur)); for (const fn of c.fmOps) fn(m); if (JSON.stringify(m) !== JSON.stringify(cur)) { await P.app.fileManager.processFrontMatter(f, mm => { for (const fn of c.fmOps) fn(mm); }); wrote = true; } }
    if (c.bodyOps.length) await vault.process(f, s => { const p = fmPart(s); let b = s.slice(p.length); for (const fn of c.bodyOps) b = fn(b); if (p + b !== s) wrote = true; return p + b; });
    return wrote;
  },
  // put each done step back, newest first, only where the file is as the step left it
  async rollback(P, j) {
    const conflicts = [];
    for (const s of [...j.steps].reverse()) {
      const cur = await this.readText(P, s.path);
      if (cur === s.before) continue;
      if (s.after !== undefined && cur !== s.after) { conflicts.push(s.path); continue; }
      await this.putText(P, s.path, s.before);
    }
    return { conflicts };
  },
  async putText(P, path, text) {
    const vault = P.app.vault, f = vault.getAbstractFileByPath(path);
    P.ownWrites.set(path, Date.now());
    if (text === null) { if (f instanceof TFile) await P.app.fileManager.trashFile(f); else if (await vault.adapter.exists(path)) await vault.adapter.remove(path); return; }
    if (f instanceof TFile) { await vault.modify(f, text); return; }
    const folder = path.split('/').slice(0, -1).join('/'); if (folder && !vault.getAbstractFileByPath(folder)) { try { await vault.createFolder(folder); } catch { } }
    if (await vault.adapter.exists(path)) await vault.adapter.write(path, text); else await vault.create(path, text);
  },
  // a journal left open (Obsidian closed or crashed during a transaction): roll it back
  async recover(P) {
    const out = [];
    for (const j of P.journal.leftovers()) {
      if (j.bad) { P.journal.removeLeftover(j); out.push(`${j.file}: unreadable, removed`); continue; }
      const rb = await this.rollback(P, j);
      P.journal.removeLeftover(j);
      out.push(`${j.title}: ${rb.conflicts.length ? 'could not put back ' + rb.conflicts.join(', ') : 'rolled back (' + plural(j.steps.length, 'step') + ')'}`);
    }
    if (out.length) { new Notice(`Project Notebook: an action was interrupted last time and has been undone.\n${out.join('\n')}`, 0); P.note('recovered', out); }
    return out;
  },
  // ---------- step 4: Undo / Redo from the history. An action is undone only if every file it touched is still as
  // it left it; otherwise it says which file changed. Redo = undo of the undo. ----------
  async check(P, entry) {
    for (const s of entry.steps) { const cur = await this.readText(P, s.path); if (cur !== s.after) return { ok: false, path: s.path }; }
    return { ok: true };
  },
  async undoEntry(P, entry, kind) {
    const c = await this.check(P, entry);
    if (!c.ok) {
      const f = P.app.vault.getAbstractFileByPath(c.path), name = f instanceof TFile ? P.titleOf(f.basename) : c.path.split('/').pop();
      new Notice(`Can't ${kind === 'redo' ? 'redo' : 'undo'} "${entry.title}": ${name} has changed since.`, 8000);
      return false;
    }
    const j = { id: moment().format('YYYYMMDDHHmmss') + '-' + Math.random().toString(36).slice(2, 6), title: kind === 'redo' ? entry.title.replace(/^Undo: /, '') : `Undo: ${entry.title}`, at: nowStamp(), kind, undoOf: entry.id, state: 'open', steps: [] };
    P.journal.open(j);
    const waits = [], prog = this.progress(P, j.title, entry.steps.length);
    P.busy = (P.busy || 0) + 1;
    try {
      for (const s of [...entry.steps].reverse()) {
        prog(j.steps.length);
        const step = { path: s.path, kind: 'put', before: await this.readText(P, s.path) }; j.steps.push(step); P.journal.before(j, step);
        if (s.before !== null && step.before !== s.before) waits.push(P.awaitIndexed(s.path));
        await this.putText(P, s.path, s.before);
        step.after = await this.readText(P, s.path); P.journal.after(j, step);
      }
      j.state = 'done'; P.journal.close(j); prog(null); P.busy--;
      await Promise.race([Promise.all(waits), sleep(4000)]);
    } catch (e) { prog(null); P.busy--; const rb = await this.rollback(P, j); j.state = 'rolledback'; P.journal.close(j); new Notice(`Undo failed: ${e.message}${rb.conflicts.length ? '' : ' Nothing was changed.'}`); return false; }
    const h = P.journal.history.find(x => x.id === entry.id); if (h) { h.undoneBy = j.id; P.journal.saveHistory(); }
    await P.refreshTrash(); P.store.v++; P.bump();
    P.note(kind, { title: entry.title });
    return true;
  },
  lastUndoable(P) { const h = P.journal.history; for (let i = h.length - 1; i >= 0; i--) if (h[i].kind !== 'undo' && !h[i].undoneBy) return h[i]; return null; },
  // newest first: redos are skipped, an undo not yet redone is the answer, an action not undone ends the search (a
  // new action after an undo means there is nothing to redo)
  lastRedoable(P) { const h = P.journal.history; for (let i = h.length - 1; i >= 0; i--) { const e = h[i]; if (e.kind === 'redo') continue; if (e.kind === 'undo') { if (!e.undoneBy) return e; continue; } if (!e.undoneBy) return null; } return null; },
};
