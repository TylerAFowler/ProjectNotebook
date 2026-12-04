// =====================================================================================================
// The Navigator (NavigatorView, concepts/Navigator.md): build C's panel by ID, plus General Knowledge, Archive and
// "Knowledge (n)" under areas and projects. Containment only (Composition and Aggregation); archived things hidden
// except under Archive. Arrow = expand, name = open; titles, never IDs.
// =====================================================================================================
const TOPS = [['recent', 'Recent', ['clock']], ['projects', 'All projects', ['briefcase', 'folder']], ['meetings', 'Meetings', ['calendar']], ['people', 'People', ['users', 'user']], ['gk', 'General Knowledge', ['library', 'book']], ['inbox', 'Inbox', ['inbox']], ['archive', 'Archive', ['archive', 'box']]];
const MEETINGS_IN_PANEL = 10;
class NavPanel extends ItemView {
  constructor(leaf, P) { super(leaf); this.P = P; this.lastActive = undefined; this.ctx = {}; }
  getViewType() { return PANEL; }
  getDisplayText() { return 'Project Notebook'; }
  getIcon() { return iconOr('book-open', 'folder'); }
  async onOpen() { this.P.panels.add(this); this.contentEl.addClass('pn-panel'); this.render(); }
  async onClose() { this.P.panels.delete(this); }
  node(id) { const P = this.P, n = P.nameOf(id), fm = P.fm(id) || {}; return { key: id, id, label: P.isYou(id) ? `${P.titleOf(id)} (You)` : P.titleOf(id), done: n === 'Task' && P.isDone(id), sub: n === 'Meeting' && fm.date ? shortDate(fm.date) : KNOWLEDGE.includes(n) ? KNOWLEDGE_LABEL[n] : '' }; }
  group(kind, host, label, n) { return { key: `g:${kind}:${host}`, group: kind, host, label, count: n }; }
  topTasks(list, host, force) {
    const P = this.P;
    if (list === 'home') return P.topTasksOf(host).filter(t => !P.isDone(t) || force?.has(t));
    const inl = P.tasks().filter(t => P.inList(t, list, host) && !P.archived(t) && (!P.isDone(t) || force?.has(t))), set = new Set(inl);
    return P.sortList(inl.filter(t => { const p = P.parentOf(t); return !(p && set.has(p)); }), false);
  }
  kids(node, force) {
    const P = this.P, fn = id => this.node(id);
    if (node.top) return this.topKids(node.top, force);
    if (node.group === 'routine') return this.topTasks('home', node.host, force).map(fn);
    if (node.group === 'meetings') return P.meetingsOf(node.host).map(fn);
    if (node.group === 'knowledge') { const k = P.knowledgeOf(node.host); return [...P.kbsIn(node.host).filter(x => !P.archived(x)).map(fn), ...k.related.map(fn)]; }
    if (node.group === 'archType') return node.ids.map(fn);
    const id = node.id; if (!id || node.noKids) return [];
    const n = P.nameOf(id);
    const kn = () => { const c = P.knowledgeCount(id) + P.kbsIn(id).filter(x => !P.archived(x)).length; return c || force?.has(`g:knowledge:${id}`) ? [this.group('knowledge', id, 'Knowledge', P.knowledgeCount(id))] : []; };
    if (n === 'Area') {
      const out = P.projectsIn(id).map(fn);
      const r = this.topTasks('home', id, force).length; if (r || force?.has(`g:routine:${id}`)) out.push(this.group('routine', id, 'Routine work', r));
      const m = P.meetingsOf(id).length; if (m) out.push(this.group('meetings', id, 'Meetings', m));
      return [...out, ...kn()];
    }
    if (n === 'Project') { const out = this.topTasks('home', id, force).map(fn); const m = P.meetingsOf(id).length; if (m) out.push(this.group('meetings', id, 'Meetings', m)); return [...out, ...kn()]; }
    if (n === 'Task') return P.children(id).filter(k => !P.isDone(k) || force?.has(k)).map(fn);
    if (n === 'Meeting') return this.topTasks('meeting', id, force).map(fn);
    if (n === 'Person') return this.topTasks('personOwns', id, force).map(fn);
    if (n === 'KnowledgeBase') return [...P.kbsIn(id).filter(x => !P.archived(x)), ...P.itemsIn(id).filter(x => !P.archived(x))].map(fn);
    return [];
  }
  topKids(top, force) {
    const P = this.P, fn = id => this.node(id);
    if (top === 'recent') return P.recents.filter(id => P.exists(id) && P.nameOf(id) && id !== this.ctx.active && !P.archived(id)).slice(0, 8).map(fn);
    if (top === 'projects') return P.containers(['Project']).map(fn);
    if (top === 'people') return P.people().map(fn);
    if (top === 'inbox') return this.topTasks('noHome', null, force).map(fn);
    if (top === 'gk') return this.kids({ id: P.settings.generalKnowledge }, force);
    if (top === 'archive') { const by = {}; for (const x of P.store.sources('ArchivedIn', 'Archive')) { const n = P.nameOf(x); (by[n] = by[n] || []).push(x); } return Object.entries(by).map(([n, ids]) => ({ key: `g:arch:${n}`, group: 'archType', ids: P.byTitle(ids), label: cap(TYPE_LABEL[n]), count: ids.length })); }
    if (top === 'meetings') {
      const d = m => String(P.fm(m)?.date || ''), now = today(), all = P.ofName('Meeting');
      const list = [...all.filter(m => d(m) >= now).sort((a, b) => d(a).localeCompare(d(b))), ...all.filter(m => d(m) < now).sort((a, b) => d(b).localeCompare(d(a)))];
      const shown = list.slice(0, MEETINGS_IN_PANEL).map(fn);
      if (list.length > MEETINGS_IN_PANEL) shown.push({ key: 'g:more', label: `All ${list.length} meetings…`, id: P.page('meetings'), noKids: true, more: true });
      return shown;
    }
    return [];
  }
  render() {
    const P = this.P, c = this.contentEl, sc = c.scrollTop;
    const activeFile = P.mainFile(), active = activeFile?.basename || null;
    const changed = active !== this.lastActive; this.lastActive = active;
    const cur = active && P.nameOf(active) ? P.coreOf(active) : null;
    const sec = !cur ? null : P.pins.includes(cur.core) ? `pin:${cur.core}` : P.nameOf(cur.core) === 'Area' ? `area:${cur.core}` : 'cur';
    const chain = cur ? [cur.core, ...cur.path] : [];
    if (changed) {
      for (const k of P.autoOpen) P.expanded.delete(k); P.autoOpen = new Set();
      for (let i = 1; i < chain.length; i++) { const k = `${sec}|${chain.slice(0, i).join('>')}`; if (!P.expanded.get(k)) { P.expanded.set(k, true); P.autoOpen.add(k); } }
      P.saveExpanded();
    }
    this.ctx = { sec, active, force: new Set(chain), onPath: new Set(chain) };
    c.empty();
    const bar = c.createDiv({ cls: 'pn-nav-bar' });
    btn(bar, '+ New', e => P.newMenu(e), 'pn-nav-new');
    if (!P.settings.setupDone) btn(bar, 'Set up', () => P.openSetup(), 'pn-nav-new mod-cta');
    const tree = c.createDiv({ cls: 'pn-nav' }), sep = () => tree.createDiv({ cls: 'pn-nav-sep' });
    const home = P.page('home');
    if (home) this.row(tree, { key: home, id: home, label: 'Home', icon: iconOr('home', 'house'), noKids: true }, 'home', [], 0);
    for (const p of P.pins) if (P.exists(p)) this.row(tree, { ...this.node(p), pinned: true }, `pin:${p}`, [], 0);
    if (sec === 'cur') { sep(); this.row(tree, { ...this.node(cur.core), label: `Current: ${this.node(cur.core).label}`, sub: TYPE_LABEL[P.nameOf(cur.core)], alwaysOpen: true, current: true }, 'cur', [], 0); }
    sep();
    const [rk, rl, ri] = TOPS[0]; this.row(tree, { key: rk, top: rk, label: rl, icon: iconOr(...ri) }, rk, [], 0);
    const areas = P.containers(['Area']);
    if (areas.length) sep();
    for (const a of areas) this.row(tree, { ...this.node(a), icon: iconOr('layers', 'folder') }, `area:${a}`, [], 0);
    sep();
    const pageOf = { projects: 'projects', meetings: 'meetings', people: 'people', inbox: 'inbox', archive: 'archive' };
    for (const [k, l, ic] of TOPS.slice(1)) {
      const node = { key: k, top: k, label: l, icon: iconOr(...ic), id: k === 'gk' ? P.settings.generalKnowledge || null : pageOf[k] ? P.page(pageOf[k]) : null };
      if (k === 'gk' && !P.exists(node.id)) continue;
      if (k === 'inbox') node.count = P.rules.inboxCount();
      if (k === 'archive') node.count = P.store.sources('ArchivedIn', 'Archive').length || null;
      this.row(tree, node, k, [], 0);
    }
    c.scrollTop = sc;
    if (changed) c.querySelector('.pn-nav-row.is-active')?.scrollIntoView({ block: 'nearest' });
    P.stats.panelRenders = (P.stats.panelRenders || 0) + 1;
  }
  row(parentEl, node, sec, chain, depth) {
    const P = this.P, ctx = this.ctx, inSec = sec === ctx.sec;
    const keyChain = [...chain, node.key], key = `${sec}|${keyChain.join('>')}`;
    const kids = this.kids(node, inSec ? ctx.force : null);
    const open = !!kids.length && (node.alwaysOpen || P.expanded.get(key) === true);
    const item = parentEl.createDiv({ cls: 'pn-nav-item' });
    const r = item.createDiv({ cls: 'pn-nav-row' + (depth === 0 ? ' is-top' : '') + (node.done ? ' is-done' : '') + (node.current ? ' is-current' : '') + (node.more ? ' is-more' : '') });
    r.style.setProperty('--pn-depth', String(depth)); r.dataset.key = key;
    const target = node.id && P.exists(node.id) ? node.id : null;
    const isActive = !!target && target === ctx.active && (inSec || !ctx.sec);
    if (isActive) r.addClass('is-active'); else if (inSec && ctx.onPath.has(node.key)) r.addClass('is-path');
    const ch = r.createSpan({ cls: 'pn-nav-chev' });
    if (kids.length && !node.alwaysOpen) { setIcon(ch, 'chevron-right'); ch.toggleClass('is-open', open); ch.setAttr('aria-label', open ? 'Collapse' : 'Expand'); ch.onclick = e => { e.stopPropagation(); this.toggle(key, !open); }; }
    else ch.addClass('is-empty');
    if (node.icon) setIcon(r.createSpan({ cls: 'pn-nav-icon' }), node.icon);
    r.createSpan({ cls: 'pn-nav-name', text: node.label });
    if (node.sub) r.createSpan({ cls: 'pn-nav-sub', text: node.sub });
    if (node.count != null) r.createSpan({ cls: 'pn-nav-count', text: String(node.count) });
    if (node.pinned) setIcon(r.createSpan({ cls: 'pn-nav-pin', attr: { 'aria-label': 'Pinned' } }), 'pin');
    r.onclick = e => { if (node.group === 'knowledge' && !target) { this.toggle(key, !open); return; } if (target) P.openId(target, e.ctrlKey || e.metaKey); else if (kids.length) this.toggle(key, !open); };
    r.oncontextmenu = e => {
      e.preventDefault(); const m = new Menu();
      if (target) m.addItem(i => i.setTitle('Open in new tab').onClick(() => P.openId(target, true)));
      if (target && P.nameOf(target)) { const on = P.pins.includes(target); m.addItem(i => i.setTitle(on ? 'Unpin from the panel' : 'Pin to the panel').setIcon('pin').onClick(() => P.togglePin(target))); }
      if (kids.length && !node.alwaysOpen) m.addItem(i => i.setTitle(open ? 'Collapse' : 'Expand').onClick(() => this.toggle(key, !open)));
      m.showAtMouseEvent(e);
    };
    if (open) { const kd = item.createDiv({ cls: 'pn-nav-kids' }); for (const k of kids) this.row(kd, k, sec, keyChain, depth + 1); }
  }
  toggle(key, on) { this.P.autoOpen.delete(key); if (on) this.P.expanded.set(key, true); else this.P.expanded.delete(key); this.P.saveExpanded(); this.P.note('panel-toggle', { key, on }); this.render(); }
}
