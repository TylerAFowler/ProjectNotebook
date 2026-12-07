// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// =====================================================================================================
// The Navigator (NavigatorView): Home, pins, Current (one up from where you are), Recent
// (one entry per hierarchy), areas, then the views. Containment only; arrow = expand, name = open; titles, never
// IDs. Current, Recent and the parent you came through are kept per device (P.nav, nav-<device>.json).
// =====================================================================================================
import { ItemView, setIcon, Menu } from 'obsidian';
import type { WorkspaceLeaf } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import { PANEL, KNOWLEDGE, KNOWLEDGE_LABEL, TYPE_LABEL, LAST } from '../shared/constants';
import { today } from '../shared/dates';
import { iconOr, cap } from '../shared/util';
import { shortDate, btn } from '../views/draw';

// a row of the tree: a note (id), a fixed top entry (top), or a group of rows (group)
interface NavNode {
  key: string; id?: string | null; label: string; done?: boolean; err?: boolean; sub?: string; group?: string; host?: string; count?: number | null; ids?: string[];
  kind?: string; empty?: boolean; top?: string; noKids?: boolean; more?: boolean; icon?: string; pinned?: boolean; alwaysOpen?: boolean; current?: boolean; recentBox?: boolean;
}
// what one render knows: the open note, Current, and what opens by itself
interface NavCtx { sec: string; active: string | null; cur: string | null; inCurrent: Set<string | null>; autoGroups: Set<string>; force: Set<string | null>; onPath: Set<string | null> }
type Force = ReadonlySet<string | null> | null | undefined;

const TOPS: [string, string, [string, ...string[]]][] = [['projects', 'Projects', ['briefcase', 'folder']], ['meetings', 'Meetings', ['calendar']], ['people', 'People', ['users', 'user']], ['knowledge', 'Knowledge', ['library', 'book']], ['warnings', 'Warnings', ['alert-circle', 'inbox']], ['archive', 'Archive', ['archive', 'box']]];
const MEETINGS_IN_PANEL = 10;
// Current's fixed groups: an area's and a project's, in order
const CUR_GROUPS: Record<string, [string, string][]> = { Area: [['projects', 'Projects'], ['routine', 'Routine work'], ['meetings', 'Meetings'], ['knowledge', 'Knowledge']], Project: [['tasks', 'Tasks'], ['meetings', 'Meetings'], ['knowledge', 'Knowledge'], ['people', 'People']] };
export class NavPanel extends ItemView {
  declare P: ProjectNotebook; declare lastActive: string | null | undefined; declare ctx: NavCtx;
  constructor(leaf: WorkspaceLeaf, P: ProjectNotebook) { super(leaf); this.P = P; this.lastActive = undefined; this.ctx = {} as NavCtx; }
  getViewType() { return PANEL; }
  getDisplayText() { return 'Project Notebook'; }
  getIcon() { return iconOr('book-open', 'folder'); }
  async onOpen() { this.P.panels.add(this); this.contentEl.addClass('pn-panel'); this.render(); }
  async onClose() { this.P.panels.delete(this); }
  node(id: string): NavNode { const P = this.P, n = P.nameOf(id); return { key: id, id, label: P.isYou(id) ? `${P.titleOf(id)} (You)` : P.titleOf(id), done: n === 'Task' && P.isDone(id), err: P.hasError(id), sub: n === 'Meeting' && P.str(id, 'date') ? shortDate(P.str(id, 'date')) : (KNOWLEDGE as readonly unknown[]).includes(n) ? KNOWLEDGE_LABEL[n!] : '' }; }
  group(kind: string, host: string, label: string, n: number): NavNode { return { key: `g:${kind}:${host}`, group: kind, host, label, count: n }; }
  // things in the same state as `arch` (archived or not): the tree never mixes the two
  same(ids: string[], arch = false) { return ids.filter(x => this.P.archived(x) === arch); }
  topTasks(list: string, host: string, force: Force, arch = false) {
    const P = this.P;
    if (list === 'home') return this.same(P.topTasksOf(host), arch).filter(t => !P.isDone(t) || force?.has(t));
    const inl = P.tasks().filter(t => P.inList(t, list, host) && !P.archived(t) && (!P.isDone(t) || force?.has(t))), set = new Set(inl);
    return P.sortList(inl.filter(t => { const p = P.parentOf(t); return !(p && set.has(p)); }), false);
  }
  kids(node: Partial<NavNode>, force: Force): NavNode[] {
    const P = this.P, fn = (id: string) => this.node(id);
    if (node.top) return this.topKids(node.top, force);
    if (node.current) return this.currentKids(node.id!, force);
    if (node.group === 'cur') return node.ids!.map(fn);
    if (node.group === 'routine') return this.topTasks('home', node.host!, force).map(fn);
    if (node.group === 'meetings') return this.same(P.meetingsOf(node.host!)).map(fn);
    if (node.group === 'knowledge') return this.same(P.knowledgeOf(node.host!).items).map(fn);
    if (node.group === 'archType') return node.ids!.map(fn);
    if (node.group === 'warnings') return node.ids!.map(fn);
    const id = node.id; if (!id || node.noKids) return [];
    const n = P.nameOf(id), arch = P.archived(id);
    const kn = () => { const c = this.same(P.knowledgeOf(id).items, arch).length; return c || force?.has(`g:knowledge:${id}`) ? [this.group('knowledge', id, 'Knowledge', c)] : []; };
    if (n === 'Area') {
      const out = this.same(P.projectsIn(id, true), arch).map(fn);
      const r = this.topTasks('home', id, force, arch).length; if (r || force?.has(`g:routine:${id}`)) out.push(this.group('routine', id, 'Routine work', r));
      const m = this.same(P.meetingsOf(id), arch).length; if (m) out.push(this.group('meetings', id, 'Meetings', m));
      return [...out, ...kn()];
    }
    if (n === 'Project') { const out = this.topTasks('home', id, force, arch).map(fn); const m = this.same(P.meetingsOf(id), arch).length; if (m) out.push(this.group('meetings', id, 'Meetings', m)); return [...out, ...kn()]; }
    if (n === 'Task') return P.children(id).filter(k => !P.isDone(k) || force?.has(k)).map(fn);
    if (n === 'Meeting') return this.topTasks('meeting', id, force).map(fn);
    if (n === 'Person') return this.topTasks('personOwns', id, force).map(fn);
    return [];
  }
  // Current's content: an area's or a project's four groups (empty ones greyed with 0); a task's subtasks; anything
  // else, its own children. Related items are not shown
  currentKids(id: string, force: Force): NavNode[] {
    const P = this.P, n = P.nameOf(id), arch = P.archived(id), groups = CUR_GROUPS[n as string];
    if (!groups) return this.kids({ id }, force);
    const ids = (kind: string) => {
      if (kind === 'projects') return this.same(P.projectsIn(id, true), arch);
      if (kind === 'routine' || kind === 'tasks') return this.topTasks('home', id, force, arch);
      if (kind === 'meetings') return this.same(P.meetingsOf(id), arch);
      if (kind === 'knowledge') return this.same(P.knowledgeOf(id).items, arch);
      if (kind === 'people') return P.store.targets('ProjectPerson', id).filter(p => P.exists(p));
      return [];
    };
    return groups.map(([kind, label]) => { const l = ids(kind); return { key: `g:cur:${kind}`, group: 'cur', kind, ids: l, label, count: l.length, empty: !l.length }; });
  }
  topKids(top: string, force: Force): NavNode[] {
    const P = this.P, fn = (id: string) => this.node(id);
    if (top === 'recent') return this.recentNodes();
    if (top === 'projects') return P.containers(['Project']).map(fn);
    if (top === 'people') return P.people().map(fn);
    if (top === 'warnings') { const out: NavNode[] = [], seen = new Set<string>(); for (const s of P.rules.warnings()) { const ids = s.ids.filter(x => !seen.has(x)); ids.forEach(x => seen.add(x)); if (ids.length) out.push({ key: `g:att:${s.rule}`, group: 'warnings', ids: P.byTitle(ids), label: s.label, count: ids.length }); } return out; }
    if (top === 'archive') { const by: Record<string, string[]> = {}; for (const x of P.store.sources('ArchivedIn', 'Archive')) { const n = P.nameOf(x)!; (by[n] = by[n] || []).push(x); } return Object.entries(by).map(([n, ids]) => ({ key: `g:arch:${n}`, group: 'archType', ids: P.byTitle(ids), label: n === 'Person' ? 'People' : cap(TYPE_LABEL[n]!) + 's', count: ids.length })); }
    if (top === 'meetings') {
      // coming up (soonest first), then past (newest first), then dates that cannot be read
      const d = (m: string) => P.dateKey(m), now = today(), all = P.ofName('Meeting');
      const list = [...all.filter(m => d(m) >= now && d(m) !== LAST).sort((a, b) => d(a).localeCompare(d(b))), ...all.filter(m => d(m) < now).sort((a, b) => d(b).localeCompare(d(a))), ...all.filter(m => d(m) === LAST)];
      const shown = list.slice(0, MEETINGS_IN_PANEL).map(fn);
      if (list.length > MEETINGS_IN_PANEL) shown.push({ key: 'g:more', label: `All ${list.length} meetings…`, id: P.page('meetings'), noKids: true, more: true });
      return shown;
    }
    return [];
  }
  // Recent: newest first, title and type; nothing shown in Current, nothing from the hierarchy you are in. The
  // archive box: by default things in the open page's state (tools follow the open page)
  recentNodes(): NavNode[] {
    const P = this.P, ctx = this.ctx, arch = !!ctx.active && !!P.nameOf(ctx.active) && P.archived(ctx.active), here = ctx.active && P.nameOf(ctx.active) ? P.hierOf(ctx.active) : null;
    return P.nav.recent.filter(r => P.exists(r.id) && P.nameOf(r.id) && r.id !== ctx.active && r.h !== here && !ctx.inCurrent.has(r.id) && (P.nav.recentArch || P.archived(r.id) === arch))
      .slice(0, 8).map(r => ({ ...this.node(r.id), sub: P.typeLabelOf(r.id) + (P.archived(r.id) && !arch ? ' · archived' : '') }));
  }
  render() {
    const P = this.P, c = this.contentEl, sc = c.scrollTop;
    const activeFile = P.mainFile(), active = activeFile?.basename || null;
    const changed = active !== this.lastActive; this.lastActive = active;
    const cur = P.nav.current && P.exists(P.nav.current) && P.nameOf(P.nav.current) ? P.nav.current : null;
    // Current's own rows, so Recent can leave them out; the group the open note is in opens by itself
    const inCurrent = new Set<string | null>(), autoGroups = new Set<string>();
    if (cur) { inCurrent.add(cur); for (const k of this.currentKids(cur, new Set([active]))) { if (k.group === 'cur') { for (const x of k.ids!) inCurrent.add(x); if (k.ids!.includes(active!)) autoGroups.add(k.kind!); } else inCurrent.add(k.id!); } }
    const chain: string[] = active && P.nameOf(active) && P.isTask(active) ? [...P.ancestors(active).reverse(), active] : active ? [active] : [];
    this.ctx = { sec: 'cur', active, cur, inCurrent, autoGroups, force: new Set(chain), onPath: new Set(chain) };
    if (changed) {
      // inside Current, the tasks above the open one open by themselves (not saved)
      for (const k of P.autoOpen) P.expanded.delete(k); P.autoOpen = new Set();
      if (cur) {
        const i0 = chain.indexOf(cur), below = i0 >= 0 ? chain.slice(i0 + 1) : chain, prefix = i0 >= 0 ? [cur] : [cur, this.groupKeyFor(cur, below[0]!)];
        for (let i = 1; i < below.length; i++) { const k = `cur|${[...prefix, ...below.slice(0, i)].join('>')}`; if (!P.expanded.get(k)) { P.expanded.set(k, true); P.autoOpen.add(k); } }
      }
    }
    c.empty();
    const bar = c.createDiv({ cls: 'pn-nav-bar' });
    btn(bar, '+ New', e => P.newMenu(e), 'pn-nav-new');
    if (!P.settings.setupDone) btn(bar, 'Set up', () => P.openSetup(), 'pn-nav-new mod-cta');
    const tree = c.createDiv({ cls: 'pn-nav' }), sep = () => tree.createDiv({ cls: 'pn-nav-sep' });
    const home = P.page('home');
    if (home) this.row(tree, { key: home, id: home, label: 'Home', icon: iconOr('home', 'house'), noKids: true }, 'home', [], 0);
    for (const p of P.pins) if (P.exists(p)) this.row(tree, { ...this.node(p), pinned: true }, `pin:${p}`, [], 0);
    if (cur) { sep(); this.row(tree, { ...this.node(cur), label: `Current: ${this.node(cur).label}`, sub: P.typeLabelOf(cur), alwaysOpen: true, current: true }, 'cur', [], 0); }
    sep();
    this.row(tree, { key: 'recent', top: 'recent', label: 'Recent', icon: iconOr('clock'), recentBox: true }, 'recent', [], 0);
    const areas = P.containers(['Area']);
    if (areas.length) sep();
    for (const a of areas) this.row(tree, { ...this.node(a), icon: iconOr('layers', 'folder') }, `area:${a}`, [], 0);
    sep();
    const pageOf: Record<string, string> = { projects: 'projects', meetings: 'meetings', people: 'people', knowledge: 'knowledge', warnings: 'warnings', archive: 'archive' };
    for (const [k, l, ic] of TOPS) {
      const node: NavNode = { key: k, top: k, label: l, icon: iconOr(...ic), id: P.page(pageOf[k]!) || null };
      if (k === 'knowledge') node.noKids = true;
      if (k === 'warnings') node.count = P.rules.warningsCount();
      if (k === 'archive') node.count = P.store.sources('ArchivedIn', 'Archive').length || null;
      this.row(tree, node, k, [], 0);
    }
    c.scrollTop = sc;
    if (changed) c.querySelector('.pn-nav-row.is-active')?.scrollIntoView({ block: 'nearest' });
    P.stats.panelRenders = (P.stats.panelRenders || 0) + 1;
  }
  // the key of Current's group a top-level item is shown in
  groupKeyFor(cur: string, id: string) { const P = this.P, n = P.nameOf(cur), k = P.nameOf(id); if (n === 'Area') return `g:cur:${k === 'Project' ? 'projects' : k === 'Task' ? 'routine' : k === 'Meeting' ? 'meetings' : 'knowledge'}`; if (n === 'Project') return `g:cur:${k === 'Task' ? 'tasks' : k === 'Meeting' ? 'meetings' : k === 'Person' ? 'people' : 'knowledge'}`; return ''; }
  row(parentEl: HTMLElement, node: NavNode, sec: string, chain: string[], depth: number) {
    const P = this.P, ctx = this.ctx, inSec = sec === ctx.sec;
    const keyChain = [...chain, node.key], key = `${sec}|${keyChain.join('>')}`;
    const kids = node.top && node.noKids ? [] : this.kids(node, inSec ? ctx.force : null);
    // Current's groups: open or closed by kind of group, kept while Current stays the same kind
    const curGroup = node.group === 'cur';
    const open = curGroup ? (!!kids.length && (P.nav.groups[node.kind!] === true || (P.nav.groups[node.kind!] !== false && ctx.autoGroups.has(node.kind!)))) : !!kids.length && (node.alwaysOpen || P.expanded.get(key) === true);
    const item = parentEl.createDiv({ cls: 'pn-nav-item' });
    const r = item.createDiv({ cls: 'pn-nav-row' + (depth === 0 ? ' is-top' : '') + (node.done ? ' is-done' : '') + (node.err ? ' pn-bad' : '') + (node.current ? ' is-current' : '') + (node.more ? ' is-more' : '') + (node.empty ? ' is-empty-group' : '') + (curGroup ? ' is-group' : '') });
    r.style.setProperty('--pn-depth', String(depth)); r.dataset.key = key;
    const target = node.id && P.exists(node.id) ? node.id : null;
    // the page you are on is highlighted wherever it shows: Current, pins and area rows
    if (target && target === ctx.active) r.addClass('is-active'); else if (inSec && ctx.onPath.has(node.key)) r.addClass('is-path');
    const setOpen = (on: boolean) => { if (curGroup) { P.nav.groups[node.kind!] = on; P.saveNav(); this.render(); } else this.toggle(key, on); };
    const ch = r.createSpan({ cls: 'pn-nav-chev' });
    if (kids.length && !node.alwaysOpen) { setIcon(ch, 'chevron-right'); ch.toggleClass('is-open', open); ch.setAttr('aria-label', open ? 'Collapse' : 'Expand'); ch.onclick = e => { e.stopPropagation(); setOpen(!open); }; }
    else ch.addClass('is-empty');
    if (node.icon) setIcon(r.createSpan({ cls: 'pn-nav-icon' }), node.icon);
    r.createSpan({ cls: 'pn-nav-name', text: node.label });
    if (node.sub) r.createSpan({ cls: 'pn-nav-sub', text: node.sub });
    if (node.count != null) r.createSpan({ cls: 'pn-nav-count', text: String(node.count) });
    if (node.recentBox) {
      // the archive check box of Recent (tools follow the open page; ticked = show both)
      const lab = r.createEl('label', { cls: 'pn-nav-arch', attr: { 'aria-label': 'Include archived' } }), cb = lab.createEl('input', { type: 'checkbox' }); cb.checked = !!P.nav.recentArch; lab.appendText('archive');
      lab.onclick = e => e.stopPropagation(); cb.onchange = () => { P.nav.recentArch = cb.checked; P.saveNav(); this.render(); };
    }
    if (node.pinned) setIcon(r.createSpan({ cls: 'pn-nav-pin', attr: { 'aria-label': 'Pinned' } }), 'pin');
    r.onclick = e => { if (node.group && !target) { if (kids.length) setOpen(!open); return; } if (target) P.openId(target, e.ctrlKey || e.metaKey); else if (kids.length) setOpen(!open); };
    r.oncontextmenu = e => {
      e.preventDefault(); const m = new Menu();
      if (target) m.addItem(i => i.setTitle('Open in new tab').onClick(() => P.openId(target, true)));
      if (target && P.nameOf(target)) { const on = P.pins.includes(target); m.addItem(i => i.setTitle(on ? 'Unpin from the panel' : 'Pin to the panel').setIcon('pin').onClick(() => P.togglePin(target))); }
      if (kids.length && !node.alwaysOpen) m.addItem(i => i.setTitle(open ? 'Collapse' : 'Expand').onClick(() => setOpen(!open)));
      m.showAtMouseEvent(e);
    };
    if (open) { const kd = item.createDiv({ cls: 'pn-nav-kids' }); for (const k of kids) this.row(kd, k, sec, keyChain, depth + 1); }
  }
  toggle(key: string, on: boolean) { this.P.autoOpen.delete(key); if (on) this.P.expanded.set(key, true); else this.P.expanded.delete(key); this.P.saveExpanded(); this.P.note('panel-toggle', { key, on }); this.render(); }
}
