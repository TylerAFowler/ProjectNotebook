// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { MarkdownRenderChild, Notice } from 'obsidian';
import type { App, WorkspaceLeaf } from 'obsidian';
import type { MaybeFileView } from '../components/TitledView';
import { TaskForm } from '../forms/TaskForm';
import type ProjectNotebook from '../ProjectNotebook';
import { today } from '../shared/dates';
import { nearView, btn, shortDate } from './draw';

type PN = ProjectNotebook;

// =====================================================================================================
// The task list, by ID. Lists: home (a project's or area's top-level tasks), subtasks, meeting,
// personOwns, personNotify, related, mine, waiting, waitingOnMe, noHome, noOwner.
// =====================================================================================================
export interface ListCfg { list: string; name?: string; show?: string; empty?: string }
// a piece the list shows: [key, signature, build]; it is built again only when the signature changes
type Wanted = [key: string, sig: string, build: () => HTMLElement];
interface Built { sig: string; el: HTMLElement }
interface RowOpts { list: string; host: string | null; drilled: boolean; full: string[] | null }
interface RowSpec {
  id: string; title: string; done: boolean; kids: number; step: boolean; arrows: boolean; status: string; num?: number; count?: string; next?: string;
  ctx?: [string, boolean, boolean?]; restore?: string; proj?: string; arch?: boolean; owners?: [string, boolean]; block?: boolean; notify?: string;
  wait?: string; blocked?: boolean; due?: [string, boolean, true?]; na?: boolean; err?: boolean;
}
export class TaskList extends MarkdownRenderChild {
  declare P: PN; declare app: App; declare cfg: ListCfg; declare host: string | null; declare list: string; declare name: string; declare show: string;
  declare root: HTMLDivElement; declare rowEls: Map<string, Built>; declare rowsBox: HTMLDivElement | null; declare stack: string[]; declare rowCount: number;
  declare local: { stack: string[]; showDone: Map<string, boolean> }; declare leaf: WorkspaceLeaf | null; declare leafPath: string | null; declare showOther: boolean;
  declare stats: { updates: number; built: number; reused: number; removed: number; ms: number }; declare io: IntersectionObserver; declare dirty: boolean;
  declare unloaded: boolean; declare parentBlock?: () => void; declare rowIds?: Set<string>; declare headStore?: Map<string, Built>; declare tailStore?: Map<string, Built>;
  constructor(P: PN, el: HTMLElement, cfg: ListCfg, hostId: string | null) {
    super(el); this.P = P; this.app = P.app; this.cfg = cfg; this.host = hostId || null;
    this.list = cfg.list; this.name = cfg.name || cfg.list;
    this.show = cfg.show || (['home', 'subtasks', 'meeting'].includes(cfg.list) ? 'all' : 'open');
    this.root = el.createDiv({ cls: 'pn-tasklist' }); this.root.dataset.list = this.list;
    this.rowEls = new Map(); this.rowsBox = null; this.stack = []; this.rowCount = 0;
    this.local = { stack: [], showDone: new Map() }; this.leaf = null; this.leafPath = null; this.showOther = false;
    this.stats = { updates: 0, built: 0, reused: 0, removed: 0, ms: 0 };
  }
  onload() {
    this.P.live.add(this);
    this.registerDomEvent(this.root, 'pointerdown', () => { if (this.findLeaf()) this.update(); }, { capture: true });
    this.io = new IntersectionObserver(es => { if (this.dirty && es.some(e => e.isIntersecting)) this.update(); }, { rootMargin: '400px' });
    this.io.observe(this.root); this.register(() => this.io.disconnect());
    this.update(true);
    let n = 0; const wait = () => { if (this.unloaded) return; if (this.root.isConnected) { if (this.findLeaf()) this.update(); return; } if (++n < 120) window.requestAnimationFrame(wait); };
    window.requestAnimationFrame(wait);
  }
  onunload() { this.unloaded = true; this.P.live.delete(this); }
  findLeaf() {
    if (!this.root.isConnected) return false;
    let found = null as WorkspaceLeaf | null; this.app.workspace.iterateAllLeaves(l => { if (!found && l.view?.containerEl?.contains(this.root)) found = l; });
    const path = (found?.view as MaybeFileView | undefined)?.file?.path || null;
    if (found === this.leaf && path === this.leafPath) return false;
    this.leaf = found; this.leafPath = path; return true;
  }
  wouldShow(id: string): boolean { const lv = this.levelId(); return lv ? this.P.parentOf(id) === lv : this.rowIds?.has(id) || (this.P.inList(id, this.list, this.host) && !this.P.archived(id)); }
  stateKey(): string | null { return this.leaf && this.leafPath ? `${this.P.leafId(this.leaf)}|${this.leafPath}|${this.host || ''}#${this.name}` : null; }
  getStack() { const k = this.stateKey(); return (k ? this.P.drill.get(k) : this.local.stack) || []; }
  setStack(s: string[]) { const k = this.stateKey(); if (k) { if (s.length) this.P.drill.set(k, s); else this.P.drill.delete(k); } else this.local.stack = s; this.refreshSame(); this.root.firstElementChild?.scrollIntoView({ block: 'nearest' }); }
  levelId() { return this.stack.length ? this.stack[this.stack.length - 1]! : ''; }
  getShowDone(level: string) { const k = this.stateKey(), v = k ? this.P.showDone.get(k + '|' + level) : this.local.showDone.get(level); return v === undefined ? this.show !== 'open' : v; }
  setShowDone(level: string, on: boolean) { const k = this.stateKey(); if (k) this.P.showDone.set(k + '|' + level, on); else this.local.showDone.set(level, on); this.refreshSame(); }
  refreshSame() { const k = this.stateKey(); this.update(true); if (k) this.P.updateLive(c => c !== this && c.stateKey?.() === k); }
  update(force?: boolean) {
    if (!force && !nearView(this.root)) { this.dirty = true; this.P.stats.skipped = (this.P.stats.skipped || 0) + 1; return; }
    this.dirty = false;
    const t0 = performance.now(); let m: { head: Wanted[]; rows: Wanted[]; tail: Wanted[] };
    try { m = this.compute(); } catch (e) { console.error(e); m = { head: [['err', 'err:' + (e as Error).message, () => createDiv({ cls: 'pn-err', text: 'Task list failed: ' + (e as Error).message })]], rows: [], tail: [] }; }
    this.patch(m);
    this.stats.updates++; this.stats.ms = performance.now() - t0; this.P.stats.updates++; this.P.stats.computeMs += this.stats.ms;
    this.parentBlock?.();
  }
  place(parent: HTMLElement, wanted: Wanted[], store: Map<string, Built>, firstAnchor: HTMLElement | null) {
    const S = this.stats, G = this.P.stats; let prev: HTMLElement | null = firstAnchor; const keep = new Set<string>();
    for (const [key, sig, build] of wanted) {
      keep.add(key); let cur = store.get(key);
      if (!cur || cur.sig !== sig) { const el = build(); if (cur) cur.el.replaceWith(el); cur = { sig, el }; store.set(key, cur); S.built++; G.built++; } else { S.reused++; G.reused++; }
      const at = prev ? prev.nextSibling : parent.firstChild; if (at !== cur.el) parent.insertBefore(cur.el, at); prev = cur.el;
    }
    for (const [key, cur] of [...store]) if (!keep.has(key)) { cur.el.remove(); store.delete(key); S.removed++; G.removed++; }
    return prev;
  }
  patch(m: { head: Wanted[]; rows: Wanted[]; tail: Wanted[] }) {
    if (!this.rowsBox) this.rowsBox = this.root.createDiv({ cls: 'pn-rows' });
    const headStore = this.headStore || (this.headStore = new Map()), tailStore = this.tailStore || (this.tailStore = new Map());
    const lastHead = this.place(this.root, m.head, headStore, null);
    const at = lastHead ? lastHead.nextSibling : this.root.firstChild; if (at !== this.rowsBox) this.root.insertBefore(this.rowsBox, at);
    this.place(this.rowsBox, m.rows, this.rowEls, null);
    this.place(this.root, m.tail, tailStore, this.rowsBox);
  }
  compute() {
    const P = this.P, list = this.list, host = this.host && P.exists(this.host) ? this.host : null;
    const stack = this.stack = this.getStack().filter(s => P.exists(s));
    const level = stack.length ? stack[stack.length - 1]! : null;
    const isHomeList = list === 'home' && host, barFor = level || (list === 'subtasks' && host) || (isHomeList ? host : null);
    const finished = barFor ? this.getShowDone(level || '') : null;
    // a task whose done cannot be read is left out where the list filters on done, and shown where it shows everything
    const showOk = (t: string) => !P.doneKnown(t) ? (barFor ? !!finished : this.show === 'all') : barFor ? (finished || !P.isDone(t)) : (this.show === 'all' || (this.show === 'open' ? !P.isDone(t) : P.isDone(t)));
    const head: Wanted[] = [], tail: Wanted[] = [];
    let rows: string[] | undefined;
    if (stack.length) {
      const rootText = host ? P.titleOf(host) : `All: ${this.name}`, items = stack.map(s => P.titleOf(s));
      head.push(['crumb', JSON.stringify([rootText, items, stack]), () => {
        const bc = createDiv({ cls: 'pn-breadcrumb' }); const r = bc.createEl('a', { text: rootText }); r.onclick = () => this.setStack([]);
        items.forEach((t, i) => { bc.appendText(' › '); const a = bc.createEl(i === items.length - 1 ? 'span' : 'a', { text: t }); if (i < items.length - 1) a.onclick = () => this.setStack(stack.slice(0, i + 1)); });
        return bc;
      }]);
    }
    if (level) rows = P.children(level).filter(showOk);
    else if (list === 'subtasks' && host) rows = P.children(host).filter(showOk);
    else if (isHomeList) rows = P.topTasksOf(host!).filter(showOk);
    // a list shows things in the page's own state; "Show archived" (or "Show active") brings the rest
    const pageArch = !!host && !!P.nameOf(host) && P.archived(host);
    let hidden = 0;
    if (rows) { const same = rows.filter(t => P.archived(t) === pageArch); hidden = rows.length - same.length; if (!this.showOther) rows = same; }
    else {
      // one rule in every list; a task whose parent is in the list shows under it, not again
      const inl = P.tasks().filter(t => P.inList(t, list, host) && showOk(t) && !P.archived(t));
      const inSet = new Set(inl); rows = P.sortList(inl.filter(t => { const p = P.parentOf(t); return !(p && inSet.has(p)); }), false);
    }
    const ordered = barFor ? P.isOrdered(barFor) : false;
    if (barFor) {
      const lv = level || '', c = P.isTask(barFor) ? P.counts(barFor) : (() => { const l = P.topTasksOf(barFor); return { done: l.filter(x => P.isDone(x)).length, total: l.length }; })();
      head.push(['bar', JSON.stringify([barFor, c.done, c.total, ordered, finished]), () => {
        const hdr = createDiv({ cls: 'pn-levelbar' }); hdr.createSpan({ text: `${c.done}/${c.total} done` });
        const sw = hdr.createEl('label', { cls: 'pn-ordsw' }); const cb = sw.createEl('input', { type: 'checkbox' }); cb.checked = ordered; sw.appendText(' In order'); cb.onchange = () => P.setOrdered(barFor, cb.checked);
        const dw = hdr.createEl('label', { cls: 'pn-donesw' }); const dc = dw.createEl('input', { type: 'checkbox' }); dc.checked = finished!; dw.appendText(' Show finished'); dc.onchange = () => this.setShowDone(lv, dc.checked);
        return hdr;
      }]);
    }
    const addText = level ? `+ Add subtask to ${P.titleOf(level)}` : list === 'subtasks' ? '+ Add subtask' : list === 'meeting' ? '+ Add action item' : ['home', 'mine', 'noHome'].includes(list) ? '+ Add task' : null;
    const stepParent = level || (list === 'subtasks' ? host : null);
    head.push(['top', JSON.stringify([addText, level, host, stepParent]), () => {
      const top = createDiv({ cls: 'pn-topbar' });
      if (addText) btn(top, addText, () => new TaskForm(P, level ? { parent: level } : P.contextOf(host!)).open(), 'pn-add');
      if (stepParent) {
        // a one-line shortcut on the same create code as the form
        const si = top.createEl('input', { type: 'text', cls: 'pn-stepbox', attr: { placeholder: 'Add a step: type and press Enter' } });
        si.onkeydown = async e => { if (e.key === 'Enter' && si.value.trim()) { e.preventDefault(); const t = si.value.trim(); si.value = ''; try { const id = await P.createTask({ title: t, parent: stepParent, kind: 'step', owners: P.stepOwner(stepParent) }); if (id) P.afterCreate(id); else si.value = t; } catch (err) { si.value = t; new Notice('Not done: ' + (err as Error).message); } } };
      }
      return top;
    }]);
    const out: Wanted[] = [], full = ordered ? (P.isTask(barFor as string) ? P.children(barFor as string) : P.topTasksOf(barFor as string)) : null, o: RowOpts = { list, host, drilled: !!level, full };
    for (const t of rows) { const s = this.rowSpec(t, o); out.push([t, JSON.stringify(s), () => this.buildRow(s)]); }
    this.rowCount = rows.length; this.rowIds = new Set(rows);
    if (!rows.length) { const t = level ? 'No subtasks here.' : this.cfg.empty || 'No tasks.'; tail.push(['empty', t, () => createDiv({ cls: 'pn-empty', text: t })]); }
    if (hidden) tail.push(['arch', JSON.stringify([hidden, this.showOther, pageArch]), () => {
      const lab = createEl('label', { cls: 'pn-donesw pn-archsw' }), cb = lab.createEl('input', { type: 'checkbox' }); cb.checked = this.showOther;
      lab.appendText(` ${pageArch ? 'Show active' : 'Show archived'} (${hidden})`); cb.onchange = () => { this.showOther = cb.checked; this.update(true); };
      return lab;
    }]);
    return { head, rows: out, tail };
  }
  rowSpec(t: string, o: RowOpts) {
    const P = this.P, fm = P.fm(t), kids = P.children(t), done = kids.filter(k => P.isDone(k)).length;
    const s: RowSpec = { id: t, title: P.titleOf(t), done: P.isDone(t), kids: kids.length, step: fm.kind === 'step', arrows: !!o.full, status: P.str(t, 'status') || '' };
    if (P.hasError(t)) s.err = true;
    if (o.full) s.num = o.full.indexOf(t) + 1;
    if (kids.length) s.count = `${done}/${kids.length}`;
    const nx = P.nextStep(t); if (nx && !s.done) s.next = P.titleOf(nx);
    const pe = P.store.outEdges('SubtaskOf', t)[0];
    if (pe && !P.exists(pe.to)) { const inT = P.trash.has(pe.to!); s.ctx = [`↑ ${P.titleOf(pe.to!, pe.text)}${inT ? ' (deleted)' : ''}`, false, true]; if (inT) s.restore = pe.to!; }
    else if (!o.drilled && o.list !== 'subtasks') { const p = P.parentOf(t); if (p) s.ctx = [`↑ ${P.titleOf(p)}${P.isDone(p) ? ' (done)' : ''}`, false]; }
    const homes = P.containersOf(t).filter(h => !(o.list === 'home' && o.host === h));
    if (homes.length && !o.drilled && o.list !== 'subtasks') s.proj = homes.map(h => P.titleOf(h)).join(', ');
    if (P.archived(t) && !(o.host && P.nameOf(o.host) && P.archived(o.host))) s.arch = true; // no "(active)" label
    const ow = P.ownersOf(t), you = P.you();
    if (ow.length && !(ow.length === 1 && ow[0] === you)) s.owners = [ow.map(x => P.label(x)).join(', '), false];
    else if (!ow.length) s.owners = ['no owner', true];
    if (P.splitOrBlock(t) === 'block') s.block = true;
    const nt = P.notifyOf(t); if (nt.length) s.notify = '👤 ' + nt.map(x => P.label(x)).join(', ');
    const wl = P.waitLabel(t); if (wl) { s.wait = `${wl[0]} ${wl[1]}`; s.blocked = wl[0] === 'blocked by'; }
    const due = P.str(t, 'due'); if (P.bad(t, 'due')) s.due = [`⚠ ${P.shown(t, 'due')}`, false, true]; else if (due) s.due = [shortDate(due), due < today() && !s.done];
    if (o.host && P.nameOf(o.host) === 'Project' && P.nextAction(o.host)?.id === t) s.na = true;
    return s;
  }
  buildRow(s: RowSpec) {
    const P = this.P, id = s.id;
    const r = createDiv({ cls: 'pn-row' + (s.done ? ' is-done' : '') + (s.kids ? ' has-kids' : '') + (s.step ? ' is-step' : '') }); r.dataset.id = id;
    const ch = r.createSpan({ cls: 'pn-chev' + (s.kids ? '' : ' is-empty'), text: s.kids ? '›' : '' });
    if (s.kids) { ch.setAttr('aria-label', 'Show its subtasks'); ch.onclick = () => this.setStack([...this.stack, id]); }
    if (s.num) r.createSpan({ cls: 'pn-ordnum', text: String(s.num) });
    const cb = r.createEl('input', { type: 'checkbox', cls: 'task-list-item-checkbox' }); cb.checked = s.done;
    cb.onclick = ev => { ev.preventDefault(); if (P.exists(id)) P.requestDone(id, !P.isDone(id)); };
    const a = r.createEl('a', { cls: 'internal-link pn-title' + (s.err ? ' pn-bad' : ''), text: s.title, attr: { 'data-href': id } }); a.onclick = ev => { ev.preventDefault(); P.openId(id, ev.ctrlKey || ev.metaKey); };
    if (s.err) r.createSpan({ cls: 'pn-badval', text: '⚠ (property error)' });
    if (s.na) r.createSpan({ cls: 'pn-tag is-next', text: 'next action' });
    if (s.count) r.createSpan({ cls: 'pn-count', text: s.count });
    if (s.next) r.createSpan({ cls: 'pn-next', text: `next: ${s.next}` });
    if (s.ctx) { const c = r.createSpan({ cls: 'pn-ctx' + (s.ctx[1] ? ' is-bad' : '') + (s.ctx[2] ? ' pn-plain' : ''), text: s.ctx[0] }); if (s.restore) { const b = c.createEl('a', { cls: 'pn-restore', text: ' Restore' }); b.onclick = e => { e.preventDefault(); P.restoreId(s.restore!); }; } }
    if (s.proj) r.createSpan({ cls: 'pn-proj', text: s.proj });
    if (s.arch) r.createSpan({ cls: 'pn-sub pn-archlabel', text: '(archived)' });
    if (s.owners) r.createSpan({ cls: 'pn-owners' + (s.owners[1] ? ' is-none' : ''), text: s.owners[0] });
    if (s.block) r.createSpan({ cls: 'pn-tag is-block', text: 'blocks' });
    if (s.notify) r.createSpan({ cls: 'pn-people', text: s.notify });
    if (s.wait) r.createSpan({ cls: 'pn-tag ' + (s.blocked ? 'is-blocked' : 'is-wait'), text: s.wait });
    if (s.due) r.createSpan({ cls: 'pn-due' + (s.due[1] ? ' is-overdue' : '') + (s.due[2] ? ' pn-badval' : ''), text: s.due[0] });
    const sel = r.createEl('select', { cls: 'dropdown pn-status', attr: { 'aria-label': 'Status' } });
    for (const x of ['—', ...P.settings.statuses]) sel.createEl('option', { text: x, value: x });
    sel.value = s.status && P.settings.statuses.includes(s.status) ? s.status : '—';
    sel.onchange = async () => { if (!P.exists(id)) return; await P.setStatus(id, sel.value); const st = P.fm(id)?.status; sel.value = st && P.settings.statuses.includes(st as string) ? st as string : '—'; };
    if (s.arrows) { const up = r.createEl('a', { cls: 'pn-mv', text: '↑' }); up.onclick = () => this.move(id, -1); const dn = r.createEl('a', { cls: 'pn-mv', text: '↓' }); dn.onclick = () => this.move(id, 1); }
    const ed = r.createEl('a', { cls: 'pn-edit', text: '✎', attr: { 'aria-label': 'Edit task' } }); ed.onclick = () => { if (P.exists(id)) P.openEdit(id); };
    const more = r.createEl('a', { cls: 'pn-more', text: '⋯', attr: { 'aria-label': 'More' } }); more.onclick = ev => { if (P.exists(id)) P.objectMenu(id, ev); };
    return r;
  }
  async move(id: string, delta: number) {
    const P = this.P, via = this.list === 'home' ? this.host : null, { owner, list } = P.siblingsOf(id, via); if (!owner) return;
    const i = list.indexOf(id), j = i + delta; if (i < 0 || j < 0 || j >= list.length) return;
    const lv = this.levelId(); if (P.isDone(list[j]!) && !this.getShowDone(lv)) this.setShowDone(lv, true);
    await P.moveInOrder(id, delta, via);
  }
}
