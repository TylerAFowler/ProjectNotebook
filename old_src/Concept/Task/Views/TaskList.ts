// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Task: the task list drawn in pages (moved from views/TaskList.ts).
// ==== GROUP: List types ====
// What: a list's config, a wanted piece, a built piece, row options and spec
// Kind: Definition (types)
// Why grouped: what the list below is built from
export interface ListConfig { list: string; name?: string; show?: string; empty?: string }
// a piece the list shows: [key, signature, build]; it is built again only when the signature changes
type Wanted = [key: string, sig: string, build: () => HTMLElement];
interface Built { signature: string; element: HTMLElement }
interface RowOptions { list: string; host: string | null; drilled: boolean; full: string[] | null }
interface RowSpecification {
  id: string; title: string; done: boolean; kids: number; step: boolean; arrows: boolean; status: string; stepNumber?: number; count?: string; next?: string;
  context?: [string, boolean, boolean?]; restore?: string; proj?: string; archived?: boolean; owners?: [string, boolean]; block?: boolean; notify?: string;
  wait?: string; blocked?: boolean; due?: [string, boolean, true?]; isNextAction?: boolean; hasError?: boolean;
}
// ==== END GROUP: List types ====
// ==== GROUP: Task list: life cycle and state ====
// What: fields, load / unload, the leaf it is in, drill-down stack, show-done, update and placing pieces
// Kind: Views (live list)
// Why grouped: how the list stays in step with its tab
export class TaskList extends MarkdownRenderChild {
  // one list of tasks, chosen by `list`: home (a project's or area's top-level tasks), subtasks, meeting, personOwns,
  // personNotify, related, open, neededByOthers, heldUp, noHome, noOwner
  declare plugin: ProjectNotebook; declare app: App; declare config: ListConfig; declare host: string | null; declare list: string; declare name: string; declare show: string;
  declare root: HTMLDivElement; declare rowElements: Map<string, Built>; declare rowsBox: HTMLDivElement | null; declare stack: string[]; declare rowCount: number;
  declare local: { stack: string[]; showDone: Map<string, boolean> }; declare leaf: WorkspaceLeaf | null; declare leafPath: string | null; declare showOther: boolean;
  declare stats: { updates: number; built: number; reused: number; removed: number; elapsedMs: number }; declare observer: IntersectionObserver; declare dirty: boolean;
  declare unloaded: boolean; declare parentBlock?: () => void; declare rowIds?: Set<string>; declare headStore?: Map<string, Built>; declare tailStore?: Map<string, Built>;
  constructor(plugin: ProjectNotebook, el: HTMLElement, cfg: ListConfig, hostId: string | null) {
    super(el); this.plugin = plugin; this.app = plugin.app; this.config = cfg; this.host = hostId || null;
    this.list = cfg.list; this.name = cfg.name || cfg.list;
    this.show = cfg.show || (['home', 'subtasks', 'meeting'].includes(cfg.list) ? 'all' : 'open');
    this.root = el.createDiv({ cls: 'pn-tasklist' }); this.root.dataset.list = this.list;
    this.rowElements = new Map(); this.rowsBox = null; this.stack = []; this.rowCount = 0;
    this.local = { stack: [], showDone: new Map() }; this.leaf = null; this.leafPath = null; this.showOther = false;
    this.stats = { updates: 0, built: 0, reused: 0, removed: 0, elapsedMs: 0 };
  }
  onload() {
    this.plugin.live.add(this);
    this.registerDomEvent(this.root, 'pointerdown', () => { if (this.findLeaf()) this.update(); }, { capture: true });
    this.observer = new IntersectionObserver(es => { if (this.dirty && es.some(e => e.isIntersecting)) this.update(); }, { rootMargin: '400px' });
    this.observer.observe(this.root); this.register(() => this.observer.disconnect());
    this.update(true);
    let n = 0; const wait = () => { if (this.unloaded) return; if (this.root.isConnected) { if (this.findLeaf()) this.update(); return; } if (++n < 120) window.requestAnimationFrame(wait); };
    window.requestAnimationFrame(wait);
  }
  onunload() { this.unloaded = true; this.plugin.live.delete(this); }
  findLeaf() {
    if (!this.root.isConnected) return false;
    let found = null as WorkspaceLeaf | null; this.app.workspace.iterateAllLeaves(l => { if (!found && l.view?.containerEl?.contains(this.root)) found = l; });
    const path = (found?.view as MaybeFileView | undefined)?.file?.path || null;
    if (found === this.leaf && path === this.leafPath) return false;
    this.leaf = found; this.leafPath = path; return true;
  }
  wouldShow(id: string): boolean { const lv = this.levelId(); return lv ? this.plugin.parentOf(id) === lv : this.rowIds?.has(id) || (this.plugin.inList(id, this.list, this.host) && !this.plugin.archived(id)); }
  stateKey(): string | null { return this.leaf && this.leafPath ? `${this.plugin.leafId(this.leaf)}|${this.leafPath}|${this.host || ''}#${this.name}` : null; }
  getStack() { const k = this.stateKey(); return (k ? this.plugin.drill.get(k) : this.local.stack) || []; }
  setStack(s: string[]) { const k = this.stateKey(); if (k) { if (s.length) this.plugin.drill.set(k, s); else this.plugin.drill.delete(k); } else this.local.stack = s; this.refreshSame(); this.root.firstElementChild?.scrollIntoView({ block: 'nearest' }); }
  levelId() { return this.stack.length ? this.stack[this.stack.length - 1]! : ''; }
  getShowDone(level: string) { const k = this.stateKey(), v = k ? this.plugin.showDone.get(k + '|' + level) : this.local.showDone.get(level); return v === undefined ? this.show !== 'open' : v; }
  setShowDone(level: string, on: boolean) { const k = this.stateKey(); if (k) this.plugin.showDone.set(k + '|' + level, on); else this.local.showDone.set(level, on); this.refreshSame(); }
  refreshSame() { const k = this.stateKey(); this.update(true); if (k) this.plugin.updateLive(c => c !== this && c.stateKey?.() === k); }
  update(force?: boolean) {
    // a list hidden while empty has no height, so it never counts as near the view: it is computed anyway
    const hiddenEmpty = !!this.parentBlock && !this.rowCount && !this.stack.length;
    if (!force && !hiddenEmpty && !nearView(this.root)) { this.dirty = true; this.plugin.stats.skipped = (this.plugin.stats.skipped || 0) + 1; return; }
    this.dirty = false;
    const t0 = performance.now(); let m: { head: Wanted[]; rows: Wanted[]; tail: Wanted[] };
    try { m = this.compute(); } catch (e) { console.error(e); m = { head: [['err', 'err:' + (e as Error).message, () => createDiv({ cls: 'pn-err', text: 'Task list failed: ' + (e as Error).message })]], rows: [], tail: [] }; }
    this.patch(m);
    this.stats.updates++; this.stats.elapsedMs = performance.now() - t0; this.plugin.stats.updates++; this.plugin.stats.computeMs += this.stats.elapsedMs;
    this.parentBlock?.();
  }
  place(parent: HTMLElement, wanted: Wanted[], store: Map<string, Built>, firstAnchor: HTMLElement | null) {
    const stats = this.stats, G = this.plugin.stats; let prev: HTMLElement | null = firstAnchor; const keep = new Set<string>();
    for (const [key, sig, build] of wanted) {
      keep.add(key); let cur = store.get(key);
      if (!cur || cur.signature !== sig) { const el = build(); if (cur) cur.element.replaceWith(el); cur = { signature: sig, element: el }; store.set(key, cur); stats.built++; G.built++; } else { stats.reused++; G.reused++; }
      const at = prev ? prev.nextSibling : parent.firstChild; if (at !== cur.element) parent.insertBefore(cur.element, at); prev = cur.element;
    }
    for (const [key, cur] of [...store]) if (!keep.has(key)) { cur.element.remove(); store.delete(key); stats.removed++; G.removed++; }
    return prev;
  }
// ==== END GROUP: Task list: life cycle and state ====
  // ==== GROUP: Task list: computing rows ====
  // What: patch the DOM; compute the head, rows and tail from the list rule
  // Kind: Views (live list)
  // Why grouped: what the list shows
  patch(m: { head: Wanted[]; rows: Wanted[]; tail: Wanted[] }) {
    if (!this.rowsBox) this.rowsBox = this.root.createDiv({ cls: 'pn-rows' });
    const headStore = this.headStore || (this.headStore = new Map()), tailStore = this.tailStore || (this.tailStore = new Map());
    const lastHead = this.place(this.root, m.head, headStore, null);
    const at = lastHead ? lastHead.nextSibling : this.root.firstChild; if (at !== this.rowsBox) this.root.insertBefore(this.rowsBox, at);
    this.place(this.rowsBox, m.rows, this.rowElements, null);
    this.place(this.root, m.tail, tailStore, this.rowsBox);
  }
  compute() {
    const plugin = this.plugin, list = this.list, host = this.host && plugin.exists(this.host) ? this.host : null;
    const stack = this.stack = this.getStack().filter(s => plugin.exists(s));
    const level = stack.length ? stack[stack.length - 1]! : null;
    const isHomeList = list === 'home' && host, barFor = level || (list === 'subtasks' && host) || (isHomeList ? host : null);
    const finished = barFor ? this.getShowDone(level || '') : null;
    // a task whose done cannot be read is left out where the list filters on done, and shown where it shows everything
    const showOk = (t: string) => !plugin.doneKnown(t) ? (barFor ? !!finished : this.show === 'all') : barFor ? (finished || !plugin.isDone(t)) : (this.show === 'all' || (this.show === 'open' ? !plugin.isDone(t) : plugin.isDone(t)));
    const head: Wanted[] = [], tail: Wanted[] = [];
    let rows: string[] | undefined;
    if (stack.length) {
      const rootText = host ? plugin.titleOf(host) : `All: ${this.name}`, items = stack.map(s => plugin.titleOf(s));
      head.push(['crumb', JSON.stringify([rootText, items, stack]), () => {
        const bc = createDiv({ cls: 'pn-breadcrumb' }); const r = bc.createEl('a', { text: rootText }); r.onclick = () => this.setStack([]);
        items.forEach((t, i) => { bc.appendText(' › '); const a = bc.createEl(i === items.length - 1 ? 'span' : 'a', { text: t }); if (i < items.length - 1) a.onclick = () => this.setStack(stack.slice(0, i + 1)); });
        return bc;
      }]);
    }
    if (level) rows = plugin.children(level).filter(showOk);
    else if (list === 'subtasks' && host) rows = plugin.children(host).filter(showOk);
    else if (isHomeList) rows = plugin.topTasksOf(host!).filter(showOk);
    // a list shows things in the page's own state; "Show archived" (or "Show active") brings the rest
    const pageArch = !!host && !!plugin.nameOf(host) && plugin.archived(host);
    let hidden = 0;
    if (rows) { const same = rows.filter(t => plugin.archived(t) === pageArch); hidden = rows.length - same.length; if (!this.showOther) rows = same; }
    else {
      // one rule in every list; a task whose parent is in the list shows under it, not again
      const inl = plugin.tasks().filter(t => plugin.inList(t, list, host) && showOk(t) && !plugin.archived(t));
      const inSet = new Set(inl); const top = inl.filter(t => { const p = plugin.parentOf(t); return !(p && inSet.has(p)); }); rows = ['open', 'neededByOthers', 'heldUp'].includes(list) ? plugin.sortHome(top, list === 'heldUp') : plugin.sortList(top, false);
    }
    const ordered = barFor ? plugin.isOrdered(barFor) : false;
    if (barFor) {
      const lv = level || '', c = plugin.isTask(barFor) ? plugin.counts(barFor) : (() => { const l = plugin.topTasksOf(barFor); return { done: l.filter(x => plugin.isDone(x)).length, total: l.length }; })();
      head.push(['bar', JSON.stringify([barFor, c.done, c.total, ordered, finished]), () => {
        const hdr = createDiv({ cls: 'pn-levelbar' }); hdr.createSpan({ text: `${c.done}/${c.total} done` });
        const sw = hdr.createEl('label', { cls: 'pn-ordsw' }); const cb = sw.createEl('input', { type: 'checkbox' }); cb.checked = ordered; sw.appendText(' In order'); cb.onchange = () => plugin.setOrdered(barFor, cb.checked);
        const dw = hdr.createEl('label', { cls: 'pn-donesw' }); const dc = dw.createEl('input', { type: 'checkbox' }); dc.checked = finished!; dw.appendText(' Show finished'); dc.onchange = () => this.setShowDone(lv, dc.checked);
        return hdr;
      }]);
    }
    const addText = level ? `+ Add subtask to ${plugin.titleOf(level)}` : list === 'subtasks' ? '+ Add subtask' : list === 'meeting' ? '+ Add action item' : ['home', 'open', 'noHome'].includes(list) ? '+ Add task' : null;
    const stepParent = level || (list === 'subtasks' ? host : null);
    head.push(['top', JSON.stringify([addText, level, host, stepParent]), () => {
      const top = createDiv({ cls: 'pn-topbar' });
      if (addText) addButton(top, addText, () => new TaskForm(plugin, level ? { parent: level } : plugin.contextOf(host!)).open(), 'pn-add');
      if (stepParent) {
        // a one-line shortcut on the same create code as the form
        const si = top.createEl('input', { type: 'text', cls: 'pn-stepbox', attr: { placeholder: 'Add a step: type and press Enter' } });
        si.onkeydown = async e => { if (e.key === 'Enter' && si.value.trim()) { e.preventDefault(); const t = si.value.trim(); si.value = ''; try { const id = await plugin.createTask({ title: t, parent: stepParent, kind: 'step', owners: plugin.stepOwner(stepParent) }); if (id) plugin.afterCreate(id); else si.value = t; } catch (err) { si.value = t; new Notice('Not done: ' + (err as Error).message); } } };
      }
      return top;
    }]);
    const out: Wanted[] = [], full = ordered ? (plugin.isTask(barFor as string) ? plugin.children(barFor as string) : plugin.topTasksOf(barFor as string)) : null, o: RowOptions = { list, host, drilled: !!level, full };
    for (const t of rows) { const s = this.rowSpec(t, o); out.push([t, JSON.stringify(s), () => this.buildRow(s)]); }
    this.rowCount = rows.length; this.rowIds = new Set(rows);
    if (!rows.length) { const t = level ? 'No subtasks here.' : this.config.empty || 'No tasks.'; tail.push(['empty', t, () => createDiv({ cls: 'pn-empty', text: t })]); }
    if (hidden) tail.push(['arch', JSON.stringify([hidden, this.showOther, pageArch]), () => {
      const lab = createEl('label', { cls: 'pn-donesw pn-archsw' }), cb = lab.createEl('input', { type: 'checkbox' }); cb.checked = this.showOther;
      lab.appendText(` ${pageArch ? 'Show active' : 'Show archived'} (${hidden})`); cb.onchange = () => { this.showOther = cb.checked; this.update(true); };
      return lab;
    }]);
    return { head, rows: out, tail };
  }
  // ==== END GROUP: Task list: computing rows ====
  // ==== GROUP: Task list: one row ====
  // What: a row's spec, its drawing, Move up / down
  // Kind: Views (row)
  // Why grouped: everything about one task row
  rowSpec(t: string, o: RowOptions) {
    const plugin = this.plugin, fm = plugin.frontMatter(t), kids = plugin.children(t), done = kids.filter(k => plugin.isDone(k)).length;
    const s: RowSpecification = { id: t, title: plugin.titleOf(t), done: plugin.isDone(t), kids: kids.length, step: fm.kind === 'step', arrows: !!o.full, status: plugin.text(t, 'status') || '' };
    if (plugin.hasError(t)) s.hasError = true;
    if (o.full) s.stepNumber = o.full.indexOf(t) + 1;
    if (kids.length) s.count = `${done}/${kids.length}`;
    const nx = plugin.nextStep(t); if (nx && !s.done) s.next = plugin.titleOf(nx);
    const pe = plugin.store.outEdges('SubtaskOf', t)[0];
    if (pe && !plugin.exists(pe.to)) { const inT = plugin.trash.has(pe.to!); s.context = [`↑ ${plugin.titleOf(pe.to!, pe.text)}${inT ? ' (deleted)' : ''}`, false, true]; if (inT) s.restore = pe.to!; }
    else if (!o.drilled && o.list !== 'subtasks') { const p = plugin.parentOf(t); if (p) s.context = [`↑ ${plugin.titleOf(p)}${plugin.isDone(p) ? ' (done)' : ''}`, false]; }
    const homes = plugin.containersOf(t).filter(h => !(o.list === 'home' && o.host === h));
    if (homes.length && !o.drilled && o.list !== 'subtasks') s.proj = homes.map(h => plugin.titleOf(h)).join(', ');
    if (plugin.archived(t) && !(o.host && plugin.nameOf(o.host) && plugin.archived(o.host))) s.archived = true; // no "(active)" label
    const ow = plugin.ownersOf(t), you = plugin.you();
    if (ow.length && !(ow.length === 1 && ow[0] === you)) s.owners = [ow.map(x => plugin.label(x)).join(', '), false];
    else if (!ow.length) s.owners = ['no owner', true];
    if (plugin.splitOrBlock(t) === 'block') s.block = true;
    const nt = plugin.notifyOf(t); if (nt.length) s.notify = '👤 ' + nt.map(x => plugin.label(x)).join(', ');
    const wl = plugin.waitLabel(t); if (wl) { s.wait = `${wl[0]} ${wl[1]}`; s.blocked = wl[0] === 'blocked by'; }
    const due = plugin.text(t, 'due'); if (plugin.bad(t, 'due')) s.due = [`⚠ ${plugin.shown(t, 'due')}`, false, true]; else if (due) s.due = [shortDate(due), due < today() && !s.done];
    if (o.host && plugin.nameOf(o.host) === 'Project' && plugin.nextAction(o.host)?.id === t) s.isNextAction = true;
    return s;
  }
  buildRow(s: RowSpecification) {
    const plugin = this.plugin, id = s.id;
    const r = createDiv({ cls: 'pn-row' + (s.done ? ' is-done' : '') + (s.kids ? ' has-kids' : '') + (s.step ? ' is-step' : '') }); r.dataset.id = id;
    const ch = r.createSpan({ cls: 'pn-chev' + (s.kids ? '' : ' is-empty'), text: s.kids ? '›' : '' });
    if (s.kids) { ch.setAttr('aria-label', 'Show its subtasks'); ch.onclick = () => this.setStack([...this.stack, id]); }
    if (s.stepNumber) r.createSpan({ cls: 'pn-ordnum', text: String(s.stepNumber) });
    const cb = r.createEl('input', { type: 'checkbox', cls: 'task-list-item-checkbox' }); cb.checked = s.done;
    cb.onclick = ev => { ev.preventDefault(); if (plugin.exists(id)) plugin.requestDone(id, !plugin.isDone(id)); };
    const a = r.createEl('a', { cls: 'internal-link pn-title pn-held' + (s.hasError ? ' pn-bad' : ''), text: s.title, attr: { 'data-href': id } }); a.onclick = ev => { ev.preventDefault(); plugin.openId(id, ev.ctrlKey || ev.metaKey); };
    if (s.hasError) r.createSpan({ cls: 'pn-badval', text: '⚠ (property error)' });
    if (s.isNextAction) r.createSpan({ cls: 'pn-tag is-next', text: 'next action' });
    if (s.count) r.createSpan({ cls: 'pn-count', text: s.count });
    if (s.next) r.createSpan({ cls: 'pn-next', text: `next: ${s.next}` });
    if (s.context) { const c = r.createSpan({ cls: 'pn-ctx' + (s.context[1] ? ' is-bad' : '') + (s.context[2] ? ' pn-plain' : ''), text: s.context[0] }); if (s.restore) { const b = c.createEl('a', { cls: 'pn-restore', text: ' Restore' }); b.onclick = e => { e.preventDefault(); plugin.restoreId(s.restore!); }; } }
    if (s.proj) r.createSpan({ cls: 'pn-proj', text: s.proj });
    if (s.archived) r.createSpan({ cls: 'pn-sub pn-archlabel', text: '(archived)' });
    if (s.owners) r.createSpan({ cls: 'pn-owners' + (s.owners[1] ? ' is-none' : ''), text: s.owners[0] });
    if (s.block) r.createSpan({ cls: 'pn-tag is-block', text: 'blocks' });
    if (s.notify) r.createSpan({ cls: 'pn-people', text: s.notify });
    if (s.wait) r.createSpan({ cls: 'pn-tag ' + (s.blocked ? 'is-blocked' : 'is-wait'), text: s.wait });
    if (s.due) r.createSpan({ cls: 'pn-due' + (s.due[1] ? ' is-overdue' : '') + (s.due[2] ? ' pn-badval' : ''), text: s.due[0] });
    const sel = r.createEl('select', { cls: 'dropdown pn-status', attr: { 'aria-label': 'Status' } });
    for (const x of ['—', ...plugin.settings.statuses]) sel.createEl('option', { text: x, value: x });
    sel.value = s.status && plugin.settings.statuses.includes(s.status) ? s.status : '—';
    sel.onchange = async () => { if (!plugin.exists(id)) return; await plugin.setStatus(id, sel.value); const st = plugin.frontMatter(id)?.status; sel.value = st && plugin.settings.statuses.includes(st as string) ? st as string : '—'; };
    if (s.arrows) { const up = r.createEl('a', { cls: 'pn-mv', text: '↑' }); up.onclick = () => this.move(id, -1); const dn = r.createEl('a', { cls: 'pn-mv', text: '↓' }); dn.onclick = () => this.move(id, 1); }
    const ed = r.createEl('a', { cls: 'pn-edit', text: '✎', attr: { 'aria-label': 'Edit task' } }); ed.onclick = () => { if (plugin.exists(id)) plugin.openEdit(id); };
    const more = r.createEl('a', { cls: 'pn-more', text: '⋯', attr: { 'aria-label': 'More' } }); more.onclick = ev => { if (plugin.exists(id)) plugin.objectMenu(id, ev); };
    return r;
  }
  async move(id: string, delta: number) {
    const plugin = this.plugin, via = this.list === 'home' ? this.host : null, { owner, list } = plugin.siblingsOf(id, via); if (!owner) return;
    const i = list.indexOf(id), j = i + delta; if (i < 0 || j < 0 || j >= list.length) return;
    const lv = this.levelId(); if (plugin.isDone(list[j]!) && !this.getShowDone(lv)) this.setShowDone(lv, true);
    await plugin.moveInOrder(id, delta, via);
  }
  // ==== END GROUP: Task list: one row ====
}
