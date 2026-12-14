// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// The Navigator panel: Home, pins, Current, Recent, areas, then the views.
import { ItemView, setIcon, Menu } from 'obsidian';
import type { WorkspaceLeaf } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import { PANEL, KNOWLEDGE, KNOWLEDGE_LABEL, TYPE_LABEL, LAST } from '../shared/constants';
import { today } from '../shared/dates';
import { iconOr, capitalize } from '../shared/util';
import { shortDate, addButton } from '../views/draw';

// ==== GROUP: Types and constants ====
// What: a tree row, what one render knows, the fixed sections and groups
// Kind: Definition (types, constants)
// Why grouped: what the panel draws from
// a row of the tree: a note (id), a fixed top entry (top), or a group of rows (group)
interface NavigatorNode {
  key: string; id?: string | null; label: string; done?: boolean; hasError?: boolean; subtitle?: string; group?: string; host?: string; count?: number | null; ids?: string[];
  kind?: string; empty?: boolean; top?: string; noKids?: boolean; more?: boolean; icon?: string; pinned?: boolean; alwaysOpen?: boolean; current?: boolean; recentBox?: boolean;
}
// what one render knows: the open note, Current, and what opens by itself
interface NavigatorContext { section: string; active: string | null; current: string | null; inCurrent: Set<string | null>; autoGroups: Set<string>; force: Set<string | null>; onPath: Set<string | null> }
type Force = ReadonlySet<string | null> | null | undefined;

const TOP_SECTIONS: [string, string, [string, ...string[]]][] = [['projects', 'Projects', ['briefcase', 'folder']], ['meetings', 'Meetings', ['calendar']], ['people', 'People', ['users', 'user']], ['knowledge', 'Knowledge', ['library', 'book']], ['warnings', 'Warnings', ['alert-circle', 'inbox']], ['archive', 'Archive', ['archive', 'box']]];
const MEETINGS_IN_PANEL = 10;
// Current's fixed groups: an area's and a project's, in order
const CURRENT_GROUPS: Record<string, [string, string][]> = { Area: [['projects', 'Projects'], ['routine', 'Routine work'], ['meetings', 'Meetings'], ['knowledge', 'Knowledge']], Project: [['tasks', 'Tasks'], ['meetings', 'Meetings'], ['knowledge', 'Knowledge'], ['people', 'People']] };
// ==== END GROUP: Types and constants ====
// ==== GROUP: Navigator panel ====
// What: the panel view: rows of the tree, Current's groups, Recent, rendering, expanding
// Kind: Views (combined: per-concept rows)
// Why grouped: one ItemView
export class NavigatorPanel extends ItemView {
  // containment only; arrow = expand, name = open; titles, never IDs. Current (one up from where you are), Recent (one
  // entry per hierarchy) and the parent you came through are kept per device (plugin.nav, nav-<device>.json)
  declare plugin: ProjectNotebook; declare lastActive: string | null | undefined; declare context: NavigatorContext;
  constructor(leaf: WorkspaceLeaf, plugin: ProjectNotebook) { super(leaf); this.plugin = plugin; this.lastActive = undefined; this.context = {} as NavigatorContext; }
  getViewType() { return PANEL; }
  getDisplayText() { return 'Project Notebook'; }
  getIcon() { return iconOr('book-open', 'folder'); }
  async onOpen() { this.plugin.panels.add(this); this.contentEl.addClass('pn-panel'); this.render(); }
  async onClose() { this.plugin.panels.delete(this); }
  node(id: string): NavigatorNode { const plugin = this.plugin, n = plugin.nameOf(id); return { key: id, id, label: plugin.isYou(id) ? `${plugin.titleOf(id)} (You)` : plugin.titleOf(id), done: n === 'Task' && plugin.isDone(id), hasError: plugin.hasError(id), subtitle: n === 'Meeting' && plugin.text(id, 'date') ? shortDate(plugin.text(id, 'date')) : (KNOWLEDGE as readonly unknown[]).includes(n) ? KNOWLEDGE_LABEL[n!] : '' }; }
  group(kind: string, host: string, label: string, n: number): NavigatorNode { return { key: `g:${kind}:${host}`, group: kind, host, label, count: n }; }
  same(ids: string[], arch = false) {
    // things in the same state as `arch` (archived or not): the tree never mixes the two
    return ids.filter(x => this.plugin.archived(x) === arch);
  }
  topTasks(list: string, host: string, force: Force, arch = false) {
    const plugin = this.plugin;
    if (list === 'home') return this.same(plugin.topTasksOf(host), arch).filter(t => !plugin.isDone(t) || force?.has(t));
    const inl = plugin.tasks().filter(t => plugin.inList(t, list, host) && !plugin.archived(t) && (!plugin.isDone(t) || force?.has(t))), set = new Set(inl);
    return plugin.sortList(inl.filter(t => { const p = plugin.parentOf(t); return !(p && set.has(p)); }), false);
  }
  kids(node: Partial<NavigatorNode>, force: Force): NavigatorNode[] {
    const plugin = this.plugin, fn = (id: string) => this.node(id);
    if (node.top) return this.topKids(node.top, force);
    if (node.current) return this.currentKids(node.id!, force);
    if (node.group === 'cur') return node.ids!.map(fn);
    if (node.group === 'routine') return this.topTasks('home', node.host!, force).map(fn);
    if (node.group === 'meetings') return this.same(plugin.meetingsOf(node.host!)).map(fn);
    if (node.group === 'knowledge') return this.same(plugin.knowledgeOf(node.host!).items).map(fn);
    if (node.group === 'archType') return node.ids!.map(fn);
    if (node.group === 'warnings') return node.ids!.map(fn);
    const id = node.id; if (!id || node.noKids) return [];
    const n = plugin.nameOf(id), arch = plugin.archived(id);
    const kn = () => { const c = this.same(plugin.knowledgeOf(id).items, arch).length; return c || force?.has(`g:knowledge:${id}`) ? [this.group('knowledge', id, 'Knowledge', c)] : []; };
    if (n === 'Area') {
      const out = this.same(plugin.projectsIn(id, true), arch).map(fn);
      const r = this.topTasks('home', id, force, arch).length; if (r || force?.has(`g:routine:${id}`)) out.push(this.group('routine', id, 'Routine work', r));
      const m = this.same(plugin.meetingsOf(id), arch).length; if (m) out.push(this.group('meetings', id, 'Meetings', m));
      return [...out, ...kn()];
    }
    if (n === 'Project') { const out = this.topTasks('home', id, force, arch).map(fn); const m = this.same(plugin.meetingsOf(id), arch).length; if (m) out.push(this.group('meetings', id, 'Meetings', m)); return [...out, ...kn()]; }
    if (n === 'Task') return plugin.children(id).filter(k => !plugin.isDone(k) || force?.has(k)).map(fn);
    if (n === 'Meeting') return this.topTasks('meeting', id, force).map(fn);
    if (n === 'Person') return this.topTasks('personOwns', id, force).map(fn);
    return [];
  }
  currentKids(id: string, force: Force): NavigatorNode[] {
    // Current's content: an area's or a project's four groups (empty ones greyed with 0); a task's subtasks; anything
    // else, its own children. Related items are not shown
    const plugin = this.plugin, n = plugin.nameOf(id), arch = plugin.archived(id), groups = CURRENT_GROUPS[n as string];
    if (!groups) return this.kids({ id }, force);
    const ids = (kind: string) => {
      if (kind === 'projects') return this.same(plugin.projectsIn(id, true), arch);
      if (kind === 'routine' || kind === 'tasks') return this.topTasks('home', id, force, arch);
      if (kind === 'meetings') return this.same(plugin.meetingsOf(id), arch);
      if (kind === 'knowledge') return this.same(plugin.knowledgeOf(id).items, arch);
      if (kind === 'people') return plugin.store.targets('ProjectPerson', id).filter(p => plugin.exists(p));
      return [];
    };
    return groups.map(([kind, label]) => { const l = ids(kind); return { key: `g:cur:${kind}`, group: 'cur', kind, ids: l, label, count: l.length, empty: !l.length }; });
  }
  topKids(top: string, force: Force): NavigatorNode[] {
    const plugin = this.plugin, fn = (id: string) => this.node(id);
    if (top === 'recent') return this.recentNodes();
    if (top === 'projects') return plugin.containers(['Project']).map(fn);
    if (top === 'people') return plugin.people().map(fn);
    if (top === 'warnings') { const out: NavigatorNode[] = [], seen = new Set<string>(); for (const s of plugin.rules.warnings()) { const ids = s.ids.filter(x => !seen.has(x)); ids.forEach(x => seen.add(x)); if (ids.length) out.push({ key: `g:att:${s.rule}`, group: 'warnings', ids: plugin.byTitle(ids), label: s.label, count: ids.length }); } return out; }
    if (top === 'archive') { const by: Record<string, string[]> = {}; for (const x of plugin.store.sources('ArchivedIn', 'Archive')) { const n = plugin.nameOf(x)!; (by[n] = by[n] || []).push(x); } return Object.entries(by).map(([n, ids]) => ({ key: `g:arch:${n}`, group: 'archType', ids: plugin.byTitle(ids), label: n === 'Person' ? 'People' : capitalize(TYPE_LABEL[n]!) + 's', count: ids.length })); }
    if (top === 'meetings') {
      // coming up (soonest first), then past (newest first), then dates that cannot be read
      const d = (m: string) => plugin.dateKey(m), now = today(), all = plugin.ofName('Meeting');
      const list = [...all.filter(m => d(m) >= now && d(m) !== LAST).sort((a, b) => d(a).localeCompare(d(b))), ...all.filter(m => d(m) < now).sort((a, b) => d(b).localeCompare(d(a))), ...all.filter(m => d(m) === LAST)];
      const shown = list.slice(0, MEETINGS_IN_PANEL).map(fn);
      if (list.length > MEETINGS_IN_PANEL) shown.push({ key: 'g:more', label: `All ${list.length} meetings…`, id: plugin.page('meetings'), noKids: true, more: true });
      return shown;
    }
    return [];
  }
  recentNodes(): NavigatorNode[] {
    // Recent: newest first, title and type; nothing shown in Current, nothing from the hierarchy you are in. The
    // archive box: by default things in the open page's state
    const plugin = this.plugin, ctx = this.context, arch = !!ctx.active && !!plugin.nameOf(ctx.active) && plugin.archived(ctx.active), here = ctx.active && plugin.nameOf(ctx.active) ? plugin.hierOf(ctx.active) : null;
    return plugin.nav.recent.filter(r => plugin.exists(r.id) && plugin.nameOf(r.id) && r.id !== ctx.active && r.h !== here && !ctx.inCurrent.has(r.id) && (plugin.nav.recentArch || plugin.archived(r.id) === arch))
      .slice(0, 8).map(r => ({ ...this.node(r.id), subtitle: plugin.typeLabelOf(r.id) + (plugin.archived(r.id) && !arch ? ' · archived' : '') }));
  }
  render() {
    const plugin = this.plugin, c = this.contentEl, sc = c.scrollTop;
    const activeFile = plugin.mainFile(), active = activeFile?.basename || null;
    const changed = active !== this.lastActive; this.lastActive = active;
    const cur = plugin.nav.current && plugin.exists(plugin.nav.current) && plugin.nameOf(plugin.nav.current) ? plugin.nav.current : null;
    // Current's own rows, so Recent can leave them out; the group the open note is in opens by itself
    const inCurrent = new Set<string | null>(), autoGroups = new Set<string>();
    if (cur) { inCurrent.add(cur); for (const k of this.currentKids(cur, new Set([active]))) { if (k.group === 'cur') { for (const x of k.ids!) inCurrent.add(x); if (k.ids!.includes(active!)) autoGroups.add(k.kind!); } else inCurrent.add(k.id!); } }
    const chain: string[] = active && plugin.nameOf(active) && plugin.isTask(active) ? [...plugin.ancestors(active).reverse(), active] : active ? [active] : [];
    this.context = { section: 'cur', active, current: cur, inCurrent, autoGroups, force: new Set(chain), onPath: new Set(chain) };
    if (changed) {
      // inside Current, the tasks above the open one open by themselves (not saved)
      for (const k of plugin.autoOpen) plugin.expanded.delete(k); plugin.autoOpen = new Set();
      if (cur) {
        const i0 = chain.indexOf(cur), below = i0 >= 0 ? chain.slice(i0 + 1) : chain, prefix = i0 >= 0 ? [cur] : [cur, this.groupKeyFor(cur, below[0]!)];
        for (let i = 1; i < below.length; i++) { const k = `cur|${[...prefix, ...below.slice(0, i)].join('>')}`; if (!plugin.expanded.get(k)) { plugin.expanded.set(k, true); plugin.autoOpen.add(k); } }
      }
    }
    c.empty();
    const bar = c.createDiv({ cls: 'pn-nav-bar' });
    addButton(bar, '+ New', e => plugin.newMenu(e), 'pn-nav-new');
    if (!plugin.settings.setupDone) addButton(bar, 'Set up', () => plugin.openSetup(), 'pn-nav-new mod-cta');
    const tree = c.createDiv({ cls: 'pn-nav' }), sep = () => tree.createDiv({ cls: 'pn-nav-sep' });
    const home = plugin.page('home');
    if (home) this.row(tree, { key: home, id: home, label: 'Home', icon: iconOr('home', 'house'), noKids: true }, 'home', [], 0);
    for (const p of plugin.pins) if (plugin.exists(p)) this.row(tree, { ...this.node(p), pinned: true }, `pin:${p}`, [], 0);
    if (cur) { sep(); this.row(tree, { ...this.node(cur), label: `Current: ${this.node(cur).label}`, subtitle: plugin.typeLabelOf(cur), alwaysOpen: true, current: true }, 'cur', [], 0); }
    sep();
    this.row(tree, { key: 'recent', top: 'recent', label: 'Recent', icon: iconOr('clock'), recentBox: true }, 'recent', [], 0);
    const areas = plugin.containers(['Area']);
    if (areas.length) sep();
    for (const a of areas) this.row(tree, { ...this.node(a), icon: iconOr('layers', 'folder') }, `area:${a}`, [], 0);
    sep();
    const pageOf: Record<string, string> = { projects: 'projects', meetings: 'meetings', people: 'people', knowledge: 'knowledge', warnings: 'warnings', archive: 'archive' };
    for (const [k, l, ic] of TOP_SECTIONS) {
      const node: NavigatorNode = { key: k, top: k, label: l, icon: iconOr(...ic), id: plugin.page(pageOf[k]!) || null };
      if (k === 'knowledge') node.noKids = true;
      if (k === 'warnings') node.count = plugin.rules.warningsCount();
      if (k === 'archive') node.count = plugin.store.sources('ArchivedIn', 'Archive').length || null;
      this.row(tree, node, k, [], 0);
    }
    c.scrollTop = sc;
    if (changed) c.querySelector('.pn-nav-row.is-active')?.scrollIntoView({ block: 'nearest' });
    plugin.stats.panelRenders = (plugin.stats.panelRenders || 0) + 1;
  }
  groupKeyFor(cur: string, id: string) {
    // the key of Current's group a top-level item is shown in
    const plugin = this.plugin, n = plugin.nameOf(cur), k = plugin.nameOf(id); if (n === 'Area') return `g:cur:${k === 'Project' ? 'projects' : k === 'Task' ? 'routine' : k === 'Meeting' ? 'meetings' : 'knowledge'}`; if (n === 'Project') return `g:cur:${k === 'Task' ? 'tasks' : k === 'Meeting' ? 'meetings' : k === 'Person' ? 'people' : 'knowledge'}`; return '';
  }
  row(parentEl: HTMLElement, node: NavigatorNode, sec: string, chain: string[], depth: number) {
    const plugin = this.plugin, ctx = this.context, inSec = sec === ctx.section;
    const keyChain = [...chain, node.key], key = `${sec}|${keyChain.join('>')}`;
    const kids = node.top && node.noKids ? [] : this.kids(node, inSec ? ctx.force : null);
    // Current's groups: open or closed by kind of group, kept while Current stays the same kind
    const curGroup = node.group === 'cur';
    const open = curGroup ? (!!kids.length && (plugin.nav.groups[node.kind!] === true || (plugin.nav.groups[node.kind!] !== false && ctx.autoGroups.has(node.kind!)))) : !!kids.length && (node.alwaysOpen || plugin.expanded.get(key) === true);
    const item = parentEl.createDiv({ cls: 'pn-nav-item' });
    const r = item.createDiv({ cls: 'pn-nav-row' + (depth === 0 ? ' is-top' : '') + (node.done ? ' is-done' : '') + (node.hasError ? ' pn-bad' : '') + (node.current ? ' is-current' : '') + (node.more ? ' is-more' : '') + (node.empty ? ' is-empty-group' : '') + (curGroup ? ' is-group' : '') });
    r.style.setProperty('--pn-depth', String(depth)); r.dataset.key = key;
    const target = node.id && plugin.exists(node.id) ? node.id : null;
    // the page you are on is highlighted wherever it shows: Current, pins and area rows
    if (target && target === ctx.active) r.addClass('is-active'); else if (inSec && ctx.onPath.has(node.key)) r.addClass('is-path');
    const setOpen = (on: boolean) => { if (curGroup) { plugin.nav.groups[node.kind!] = on; plugin.saveNav(); this.render(); } else this.toggle(key, on); };
    const ch = r.createSpan({ cls: 'pn-nav-chev' });
    if (kids.length && !node.alwaysOpen) { setIcon(ch, 'chevron-right'); ch.toggleClass('is-open', open); ch.setAttr('aria-label', open ? 'Collapse' : 'Expand'); ch.onclick = e => { e.stopPropagation(); setOpen(!open); }; }
    else ch.addClass('is-empty');
    if (node.icon) setIcon(r.createSpan({ cls: 'pn-nav-icon' }), node.icon);
    r.createSpan({ cls: 'pn-nav-name', text: node.label });
    if (node.subtitle) r.createSpan({ cls: 'pn-nav-sub', text: node.subtitle });
    if (node.count != null) r.createSpan({ cls: 'pn-nav-count', text: String(node.count) });
    if (node.recentBox) {
      // the archive check box of Recent (tools follow the open page; ticked = show both)
      const lab = r.createEl('label', { cls: 'pn-nav-arch', attr: { 'aria-label': 'Include archived' } }), cb = lab.createEl('input', { type: 'checkbox' }); cb.checked = !!plugin.nav.recentArch; lab.appendText('archive');
      lab.onclick = e => e.stopPropagation(); cb.onchange = () => { plugin.nav.recentArch = cb.checked; plugin.saveNav(); this.render(); };
    }
    if (node.pinned) setIcon(r.createSpan({ cls: 'pn-nav-pin', attr: { 'aria-label': 'Pinned' } }), 'pin');
    r.onclick = e => { if (node.group && !target) { if (kids.length) setOpen(!open); return; } if (target) plugin.openId(target, e.ctrlKey || e.metaKey); else if (kids.length) setOpen(!open); };
    r.oncontextmenu = e => {
      e.preventDefault(); const m = new Menu();
      if (target) m.addItem(i => i.setTitle('Open in new tab').onClick(() => plugin.openId(target, true)));
      if (target && plugin.nameOf(target)) { const on = plugin.pins.includes(target); m.addItem(i => i.setTitle(on ? 'Unpin from the panel' : 'Pin to the panel').setIcon('pin').onClick(() => plugin.togglePin(target))); }
      if (kids.length && !node.alwaysOpen) m.addItem(i => i.setTitle(open ? 'Collapse' : 'Expand').onClick(() => setOpen(!open)));
      m.showAtMouseEvent(e);
    };
    if (open) { const kd = item.createDiv({ cls: 'pn-nav-kids' }); for (const k of kids) this.row(kd, k, sec, keyChain, depth + 1); }
  }
  toggle(key: string, on: boolean) { this.plugin.autoOpen.delete(key); if (on) this.plugin.expanded.set(key, true); else this.plugin.expanded.delete(key); this.plugin.saveExpanded(); this.plugin.note('panel-toggle', { key, on }); this.render(); }
}
// ==== END GROUP: Navigator panel ====
