// =====================================================================================================
// Route B: Obsidian's own note view with only the tab text changed (HANDOFF §4a U3 to U7), as in build C
// =====================================================================================================
class TitledView extends MarkdownView {
  constructor(leaf, P) {
    super(leaf); this.P = P;
    // U5: the header's title box and the inline title change the TITLE, not the file name (capture phase on our own
    // view's container). Only for notes with a `title`.
    const isTitleBox = e => e.target instanceof HTMLElement && (e.target.classList.contains('view-header-title') || e.target.classList.contains('inline-title'));
    const wants = () => this.file && P.fm(this.file.basename)?.title != null && !P.isViewPage(this.file.basename) && this.getMode() !== 'preview';
    const commit = async el => { const t = el.innerText.replace(/\s+/g, ' ').trim(); const cur = this.getDisplayText(); if (t && t !== cur) { P.note('title-box', { id: this.file.basename, t }); await P.changeTitle(this.file.basename, t); } else el.innerText = cur; };
    this.containerEl.addEventListener('keydown', e => {
      if (!isTitleBox(e) || !wants()) return;
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); this._done = true; commit(e.target).then(() => { e.target.blur(); this._done = false; }); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); e.target.innerText = this.getDisplayText(); this._done = true; e.target.blur(); this._done = false; }
    }, true);
    this.containerEl.addEventListener('blur', e => { if (!isTitleBox(e) || !wants()) return; e.stopPropagation(); if (!this._done) commit(e.target); }, true);
    // BD5, BD6: a view's title is fixed, and Reading view is for reading: there the title boxes take no typing (also
    // from F2), and leaving one puts the title back before Obsidian's own handler could rename the file. Titles change
    // from the Edit form, the Change title command, or the title boxes in Editing view
    const fixed = () => this.file && (P.isViewPage(this.file.basename) || this.getMode() === 'preview');
    const MOVE = ['Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Shift', 'Control', 'Alt', 'Meta'];
    this.containerEl.addEventListener('keydown', e => {
      if (!isTitleBox(e) || !fixed() || MOVE.includes(e.key) || ((e.ctrlKey || e.metaKey) && ['c', 'a'].includes(e.key.toLowerCase()))) return;
      e.preventDefault(); e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') e.target.blur();
    }, true);
    for (const ev of ['beforeinput', 'paste', 'drop', 'cut']) this.containerEl.addEventListener(ev, e => { if (isTitleBox(e) && fixed()) { e.preventDefault(); e.stopPropagation(); } }, true);
    this.containerEl.addEventListener('blur', e => { if (!isTitleBox(e) || !fixed()) return; e.stopPropagation(); e.target.innerText = this.getDisplayText(); }, true);
  }
  async onLoadFile(file) { await super.onLoadFile(file); this.containerEl.toggleClass('pn-fixed-title', this.P.isViewPage(file.basename)); }
  getViewType() { return VIEW; }
  getDisplayText() { const t = this.file && this.P.fm(this.file.basename)?.title; return t != null && String(t).trim() ? String(t) : super.getDisplayText(); }
  async setState(state, result) { const swap = !!state?.pnSwap; await super.setState(state, result); if (swap && result) result.history = false; }
}

// ---------- small drawing helpers ----------
function linkTo(P, parent, id, text, cls = '') {
  if (!id || !P.exists(id)) {
    const inT = id && P.trash.has(id), s = parent.createSpan({ cls: 'pn-plain ' + cls, text: `${text || P.trashTitle(id) || id || '?'}${inT ? ' (deleted)' : ''}` });
    if (inT) { const b = s.createEl('a', { cls: 'pn-restore', text: ' Restore' }); b.onclick = e => { e.preventDefault(); P.restoreId(id); }; }
    return s;
  }
  const a = parent.createEl('a', { cls: 'internal-link ' + cls, text: text ?? P.label(id), attr: { 'data-href': id } });
  a.onclick = e => { e.preventDefault(); P.openId(id, e.ctrlKey || e.metaKey); };
  return a;
}
function linksTo(P, parent, ids, empty = '—') { if (!ids.length) { parent.appendText(empty); return; } ids.forEach((id, i) => { if (i) parent.appendText(', '); linkTo(P, parent, id); }); }
const fmtDate = d => d ? moment(String(d)).format('ddd D MMM YYYY') : '';
const shortDate = d => d ? moment(String(d)).format('D MMM') : '';
function btn(parent, text, fn, cls = '') { const b = parent.createEl('button', { text, cls }); b.onclick = e => { e.preventDefault(); e.stopPropagation(); fn(e); }; return b; }

// =====================================================================================================
// Step 11: what the plugin draws. An object's note holds one ```pn-view``` block and a fixed page one ```pn-page```
// block; the plugin draws everything into it from the type (a plugin update changes a page without rewriting it).
// A Block is a list of parts; each part works out a small spec and is redrawn only when the spec changes. Task lists
// are TaskList children with their own drill-down.
// =====================================================================================================
class Block extends MarkdownRenderChild {
  constructor(P, el, sourcePath, mode, cfg) { super(el); this.P = P; this.app = P.app; this.mode = mode; this.cfg = cfg || {}; this.id = sourcePath.split('/').pop().replace(/\.md$/, ''); this.parts = []; this.lists = []; }
  onload() {
    const P = this.P; P.live.add(this);
    this.root = this.containerEl.createDiv({ cls: 'pn-block' }); this.root.dataset.id = this.id;
    try { (this.mode === 'page' ? PageLayouts : ViewLayouts)(this); } catch (e) { console.error(e); this.root.createDiv({ cls: 'pn-err', text: 'This page could not be drawn: ' + e.message }); }
    this.io = new IntersectionObserver(es => { if (this.dirty && es.some(e => e.isIntersecting)) this.update(); }, { rootMargin: '400px' });
    this.io.observe(this.root); this.register(() => this.io.disconnect());
    this.update(true);
  }
  onunload() { this.P.live.delete(this); }
  stateKey() { return null; }
  // a part: a heading (optional) and a body redrawn from its spec
  part(heading, spec, draw, opts = {}) {
    const wrap = this.root.createDiv({ cls: 'pn-part' + (opts.cls ? ' ' + opts.cls : '') });
    const h = heading ? wrap.createEl(opts.h3 ? 'h3' : 'h2', { cls: 'pn-h', text: heading }) : null;
    const body = wrap.createDiv(); const p = { wrap, h, body, spec, draw, sig: null, shown: new Set(), opts }; this.parts.push(p); return p;
  }
  list(heading, cfg, opts = {}) {
    const wrap = this.root.createDiv({ cls: 'pn-part' });
    if (heading) wrap.createEl('h2', { cls: 'pn-h', text: heading });
    const tl = new TaskList(this.P, wrap.createDiv(), cfg, this.id);
    if (opts.hideEmpty) tl.parentBlock = () => wrap.toggle(!!tl.rowCount || !!tl.stack.length);
    this.addChild(tl); this.lists.push({ tl, wrap, opts }); return tl;
  }
  update(force) {
    if (!force && !nearView(this.root)) { this.dirty = true; return; }
    this.dirty = false;
    if (this.mode === 'view' && !this.P.exists(this.id)) return;
    for (const p of this.parts) {
      let s; try { s = p.spec(); } catch (e) { console.error(e); s = { err: e.message }; }
      if (s === null || s === undefined) { p.wrap.hide(); p.sig = null; continue; }
      p.wrap.show();
      const sig = JSON.stringify(s); if (sig === p.sig) continue; p.sig = sig;
      p.body.empty(); p.shown = new Set();
      if (s.err) { p.body.createDiv({ cls: 'pn-err', text: s.err }); continue; }
      try { p.draw(s, p.body, p); } catch (e) { console.error(e); p.body.createDiv({ cls: 'pn-err', text: e.message }); }
    }
  }
  wouldShow(id) { return this.parts.some(p => p.shown.has(id)) || this.lists.some(l => l.tl.wouldShow(id)); }
}

// a table of notes: cols = header labels; rows = [{ id, cells: [ {id,text} | string ] }]
function drawTable(P, el, cols, rows, part) {
  const tb = el.createEl('table', { cls: 'pn-ntable' });
  const hr = tb.createEl('thead').createEl('tr'); for (const c of cols) hr.createEl('th', { text: c });
  const bd = tb.createEl('tbody');
  for (const r of rows) {
    const tr = bd.createEl('tr'); if (r.id) { tr.dataset.id = r.id; part?.shown.add(r.id); }
    if (r.cls) tr.addClass(r.cls);
    for (const c of r.cells) {
      const td = tr.createEl('td');
      if (c && typeof c === 'object' && c.btn) btn(td, c.btn, c.fn, 'pn-tbtn');
      else if (c && typeof c === 'object') linkTo(P, td, c.id, c.text);
      else td.setText(c ?? '');
    }
  }
  return tb;
}
function emptyHint(P, el, text, label, fn) { const d = el.createDiv({ cls: 'pn-empty' }); d.appendText(text + ' '); if (label) { const a = d.createEl('a', { text: label }); a.onclick = e => { e.preventDefault(); fn(); }; } return d; }

// ---------- the object pages ----------
function ViewLayouts(B) {
  const P = B.P, id = B.id, name = P.nameOf(id);
  if (!name) { B.root.createDiv({ cls: 'pn-err', text: 'This block belongs on a Project Notebook note.' }); return; }
  // the line under the title: where it is, the facts, the actions (every type)
  B.part(null, () => factsSpec(P, id), (s, el) => drawFacts(P, id, s, el), { cls: 'pn-facts' });
  if (name === 'Task') { B.list('Subtasks', { list: 'subtasks' }); return; }
  if (name === 'Project') {
    B.part(null, () => projectTop(P, id), (s, el) => drawProjectTop(P, id, s, el), { cls: 'pn-nextbox' });
    B.list('Tasks', { list: 'home' });
    meetingsPart(B, id); knowledgePart(B, id);
    B.part('People', () => ({ inv: P.store.targets('ProjectPerson', id), rel: P.relatedPeople(id) }), (s, el) => { const a = el.createDiv(); a.createSpan({ cls: 'pn-k', text: 'Involved: ' }); linksTo(P, a, s.inv, 'nobody yet'); btn(a, '+ Add person', () => P.pickPeople(id)); const b = el.createDiv(); b.createSpan({ cls: 'pn-k', text: 'Related: ' }); linksTo(P, b, s.rel, 'nobody'); });
    B.list('Related work', { list: 'related', show: 'open' }, { hideEmpty: true });
    return;
  }
  if (name === 'Area') {
    B.part('Projects', () => ({ rows: P.projectsIn(id).map(p => projectRow(P, p, id)) }), (s, el, part) => { if (!s.rows.length) emptyHint(P, el, 'No projects in this area yet.', '+ New project', () => P.openNewForm('Project', { area: id })); else drawTable(P, el, ['Project', 'Also in', 'Next action', 'Open tasks', 'Next due'], s.rows, part); btn(el, '+ New project', () => P.openNewForm('Project', { area: id }), 'pn-add'); });
    B.list('Routine work', { list: 'home' });
    meetingsPart(B, id); knowledgePart(B, id);
    B.list('Related work', { list: 'related', show: 'open' }, { hideEmpty: true });
    return;
  }
  if (name === 'Meeting') {
    B.part('Attendance', () => ({ rows: P.attendance(id).map(a => [a.person, P.label(a.person), a.status]), locked: P.isMeetingLocked(id) }), (s, el) => {
      const tb = el.createEl('table', { cls: 'pn-ntable' });
      for (const [pid, , st] of s.rows) {
        const tr = tb.createEl('tr'); linkTo(P, tr.createEl('td'), pid); tr.createEl('td', { text: st });
        const td = tr.createEl('td');
        if (st !== 'absent') btn(td, 'Mark absent', () => P.setAttendance(id, pid, 'absent'), 'pn-tbtn'); else btn(td, 'Was there', () => P.setAttendance(id, pid, 'invited'), 'pn-tbtn');
        btn(td, 'Remove', () => P.setAttendance(id, pid, 'remove'), 'pn-tbtn');
      }
      if (!s.rows.length) el.createDiv({ cls: 'pn-empty', text: 'Nobody invited yet.' });
      const row = el.createDiv({ cls: 'pn-btnrow' });
      btn(row, '+ Invite', () => P.pickPerson(`Invite to ${P.titleOf(id)}`, pid => P.setAttendance(id, pid, 'invited')));
      btn(row, '+ Add someone who came (extra)', () => P.pickPerson(`Who came to ${P.titleOf(id)} without an invitation?`, pid => P.setAttendance(id, pid, 'extra')));
      if (s.locked) row.createSpan({ cls: 'pn-sub', text: ` The record opens on ${fmtDate(P.fm(id).date)}.` });
    });
    B.list('Action items', { list: 'meeting', show: 'all' });
    return;
  }
  if (name === 'Person') {
    B.list('Open tasks they own', { list: 'personOwns', show: 'open' });
    B.list('Tasks to tell them about', { list: 'personNotify', show: 'open' }, { hideEmpty: true });
    B.part('Meetings', () => { const ms = P.store.sources('Attendance', id).filter(m => P.attended(m).includes(id)).sort((a, b) => String(P.fm(b).date || '').localeCompare(String(P.fm(a).date || ''))).slice(0, 20); return ms.length ? { rows: ms.map(m => ({ id: m, cells: [fmtDate(P.fm(m).date), { id: m }] })) } : null; }, (s, el, part) => drawTable(P, el, ['Date', 'Meeting'], s.rows, part));
    B.part('Projects', () => { const inv = P.store.sources('ProjectPerson', id), seen = new Set(); for (const t of P.tasks()) if (!P.isDone(t) && (P.ownersOf(t).includes(id) || P.notifyOf(t).includes(id))) { const h = P.homeOf(t); if (h) seen.add(h); } const all = P.byTitle([...new Set([...inv, ...seen])].filter(h => P.nameOf(h) === 'Project')); return all.length ? { rows: all.map(p => ({ id: p, cells: [{ id: p }, inv.includes(p) ? 'involved' : 'seen through tasks'] })) } : null; }, (s, el, part) => drawTable(P, el, ['Project', 'How'], s.rows, part));
    return;
  }
  if (name === 'KnowledgeBase') {
    B.part('Contents', () => ({ kbs: P.kbsIn(id).filter(k => !P.archived(k)), items: P.itemsIn(id).filter(k => !P.archived(k)) }), (s, el, part) => {
      if (!s.kbs.length && !s.items.length) emptyHint(P, el, 'Nothing here yet.');
      if (s.kbs.length) drawTable(P, el, ['Knowledge base', 'Holds'], s.kbs.map(k => ({ id: k, cells: [{ id: k }, plural(P.itemsIn(k).length, 'item')] })), part);
      if (s.items.length) drawTable(P, el, ['Item', 'Kind', 'Related to'], s.items.map(k => ({ id: k, cells: [{ id: k }, KNOWLEDGE_LABEL[P.nameOf(k)], P.store.targets('KnowledgeFor', k).map(h => P.titleOf(h)).join(', ')] })), part);
      const row = el.createDiv({ cls: 'pn-btnrow' });
      btn(row, '+ Add knowledge', e => P.knowledgeMenu(e, { kb: id }), 'pn-add'); btn(row, '+ New knowledge base here', () => P.openNewForm('KnowledgeBase', { parent: id }));
    });
    return;
  }
  // knowledge items: the facts line is all
}
function meetingsPart(B, host) {
  const P = B.P;
  B.part('Meetings', () => { const ms = P.meetingsOf(host), now = today(); return { up: ms.filter(m => String(P.fm(m).date || '') >= now).reverse(), past: ms.filter(m => String(P.fm(m).date || '') < now).slice(0, 10), more: Math.max(0, ms.filter(m => String(P.fm(m).date || '') < now).length - 10) }; }, (s, el, part) => {
    const row = m => ({ id: m, cells: [fmtDate(P.fm(m).date), { id: m }, String(P.store.sources('TaskFromMeeting', m).filter(t => !P.isDone(t)).length || '')] });
    if (!s.up.length && !s.past.length) emptyHint(P, el, 'No meetings yet.', '+ New meeting', () => P.openNewForm('Meeting', { home: host }));
    if (s.up.length) { el.createDiv({ cls: 'pn-ngroup', text: 'Coming up' }); drawTable(P, el, ['Date', 'Meeting', 'Open action items'], s.up.map(row), part); }
    if (s.past.length) { el.createDiv({ cls: 'pn-ngroup', text: 'Past' }); drawTable(P, el, ['Date', 'Meeting', 'Open action items'], s.past.map(row), part); if (s.more) el.createDiv({ cls: 'pn-sub', text: `and ${s.more} older (Meetings page)` }); }
    if (s.up.length || s.past.length) btn(el, '+ New meeting', () => P.openNewForm('Meeting', { home: host }), 'pn-add');
  });
}
function knowledgePart(B, host) {
  const P = B.P;
  B.part('Knowledge', () => { const k = P.knowledgeOf(host); return { kbs: k.kbs.map(kb => [kb, P.itemsIn(kb).filter(i => !P.archived(i))]), rel: k.related }; }, (s, el, part) => {
    if (!s.kbs.length && !s.rel.length) emptyHint(P, el, 'No knowledge yet.');
    for (const [kb, items] of s.kbs) {
      const d = el.createDiv({ cls: 'pn-kb' }); linkTo(P, d, kb, null, 'pn-kbname'); part.shown.add(kb);
      if (items.length) { const ul = d.createEl('ul'); for (const i of items) { const li = ul.createEl('li'); linkTo(P, li, i); li.createSpan({ cls: 'pn-sub', text: ' ' + KNOWLEDGE_LABEL[P.nameOf(i)] }); part.shown.add(i); } }
      else d.createSpan({ cls: 'pn-sub', text: '  empty' });
    }
    if (s.rel.length) { el.createDiv({ cls: 'pn-ngroup', text: 'Related knowledge' }); const ul = el.createEl('ul'); for (const i of s.rel) { const li = ul.createEl('li'); linkTo(P, li, i); part.shown.add(i); } }
    btn(el, '+ Add knowledge', e => P.knowledgeMenu(e, { forHost: host }), 'pn-add');
  });
}
function projectRow(P, p, area) {
  const open = P.tasks().filter(t => P.homeOf(t) === p && !P.isDone(t)), due = open.map(t => String(P.fm(t).due || '')).filter(Boolean).sort()[0], na = P.nextAction(p);
  return { id: p, cells: [{ id: p }, P.areasOf(p).filter(a => a !== area).map(a => P.titleOf(a)).join(', '), na ? { id: na.id } : '', String(open.length || ''), due ? shortDate(due) + (due < today() ? ' (overdue)' : '') : ''], cls: P.archived(p) ? 'is-archived' : '' };
}
function projectTop(P, id) { const na = P.nextAction(id), fm = P.fm(id); return { na: na ? [na.id, P.titleOf(na.id), na.picked] : null, left: fm.left_off ? String(fm.left_off) : '', leftOn: fm.left_off_on ? String(fm.left_off_on) : '' }; }
function drawProjectTop(P, id, s, el) {
  const a = el.createDiv(); a.createSpan({ cls: 'pn-k', text: 'Next action: ' });
  if (s.na) { linkTo(P, a, s.na[0], s.na[1]); a.createSpan({ cls: 'pn-sub', text: s.na[2] ? '  (picked)' : '  (worked out from the order)' }); } else a.appendText('nothing open');
  btn(a, s.na?.[2] ? 'Change or clear' : 'Pick', () => P.pickNextAction(id), 'pn-tbtn');
  const b = el.createDiv(); b.createSpan({ cls: 'pn-k', text: 'Where I left off: ' });
  b.appendText(s.left || '—'); if (s.leftOn) b.createSpan({ cls: 'pn-sub', text: `  (${shortDate(s.leftOn)})` });
  btn(b, 'Write', () => new TextPrompt(P, `Where I left off: ${P.titleOf(id)}`, s.left, v => P.writeLeftOff(id, v)).open(), 'pn-tbtn');
}
// the facts line (B4) for every type, plus the actions
function factsSpec(P, id) {
  const n = P.nameOf(id), fm = P.fm(id), s = { n, arch: P.archived(id), own: P.store.out.get('ArchivedIn')?.has(id) || false };
  if (n === 'Task') {
    const home = P.homeOf(id), pe = P.store.outEdges('SubtaskOf', id)[0];
    s.where = [home ? [home, P.titleOf(home)] : null, ...P.ancestors(id).reverse().map(a => [a, P.titleOf(a)])];
    if (pe && !P.exists(pe.to)) s.gone = [pe.to, P.titleOf(pe.to, pe.text)];
    s.owners = P.ownersOf(id); s.notify = P.notifyOf(id); s.related = P.store.targets('RelatedTo', id);
    s.meeting = P.store.target('TaskFromMeeting', id); const c = P.counts(id); s.count = c.total ? `${c.done}/${c.total} subtasks done` : '';
    const pos = P.position(id); s.pos = pos ? `step ${pos.n} of ${pos.of}` : ''; s.sb = P.splitOrBlock(id); s.status = fm.done ? (fm.status === 'cancelled' ? 'cancelled' : 'done') : (fm.status || 'open');
    s.due = fm.due ? String(fm.due) : ''; s.wait = P.waitLabel(id); s.rel = P.store.outEdges('RelatedTo', id).filter(e => !P.exists(e.to)).map(e => [e.to, e.text]);
  } else if (n === 'Project') { s.areas = P.areasOf(id); s.scope = fm.scope || 'work'; s.started = String(fm.started || String(fm.created || '').slice(0, 10)); s.startedSet = !!fm.started; }
  else if (n === 'Meeting') { s.date = String(fm.date || ''); s.time = fm.time ? String(fm.time) : ''; s.home = P.store.target('MeetingIn', id); s.locked = P.isMeetingLocked(id); }
  else if (n === 'Person') { s.you = P.isYou(id); s.inactive = fm.inactive === true; s.bits = ['role', 'org', 'email', 'phone'].map(k => fm[k] ? String(fm[k]) : '').filter(Boolean); }
  else if (n === 'KnowledgeBase') { s.parent = P.store.target('KnowledgeBaseIn', id); s.gk = id === P.settings.generalKnowledge; const h = P.homeOf(id); s.for = h && h !== s.parent ? h : null; }
  else if (KNOWLEDGE.includes(n)) { s.kb = P.store.target('KnowledgeIn', id); s.for = P.store.targets('KnowledgeFor', id); s.url = fm.url ? String(fm.url) : ''; s.path = fm.path ? String(fm.path) : ''; s.rev = fm.last_reviewed ? String(fm.last_reviewed) : ''; }
  return s;
}
function drawFacts(P, id, s, box) {
  const n = s.n, line = box.createDiv({ cls: 'pn-crumbs' }), meta = box.createDiv({ cls: 'pn-pagemeta' });
  const bit = (label, fn) => { const sp = meta.createSpan({ cls: 'pn-bit' }); if (label) sp.createSpan({ cls: 'pn-k', text: label + ' ' }); fn(sp); };
  line.createSpan({ cls: 'pn-type', text: cap(TYPE_LABEL[n]) });
  if (s.arch) line.createSpan({ cls: 'pn-tag is-archived', text: 'archived' });
  if (n === 'Task') {
    const w = s.where.filter(Boolean); if (w.length) line.appendText(' in ');
    w.forEach(([x, t], i) => { if (i) line.appendText(' › '); linkTo(P, line, x, t); });
    if (s.gone) { line.appendText(' › '); linkTo(P, line, s.gone[0], s.gone[1]); }
    if (!s.where[0] && !s.gone) line.createSpan({ cls: 'pn-sub', text: ' · no project or area (Inbox)' });
    bit('Status:', sp => sp.appendText(s.status)); bit('Owners:', sp => linksTo(P, sp, s.owners, 'nobody'));
    if (s.notify.length) bit('Notify when done:', sp => linksTo(P, sp, s.notify));
    if (s.meeting) bit('From:', sp => linkTo(P, sp, s.meeting));
    if (s.related.length || s.rel.length) bit('Related to:', sp => { linksTo(P, sp, s.related, ''); for (const [x, t] of s.rel) { sp.appendText(' '); linkTo(P, sp, x, t); } });
    if (s.due) bit('Due:', sp => sp.appendText(fmtDate(s.due)));
    if (s.sb) bit(null, sp => sp.appendText(s.sb === 'block' ? 'blocks the parent' : 'split of the work'));
    if (s.wait) bit(null, sp => sp.createSpan({ cls: 'pn-tag ' + (s.wait[0] === 'blocked by' ? 'is-blocked' : 'is-wait'), text: s.wait.join(' ') }));
    if (s.count) bit(null, sp => sp.appendText(s.count)); if (s.pos) bit(null, sp => sp.appendText(s.pos));
  }
  if (n === 'Project') { bit('Areas:', sp => linksTo(P, sp, s.areas, 'none')); bit('Scope:', sp => sp.appendText(s.scope)); bit('Started:', sp => sp.appendText(fmtDate(s.started) + (s.startedSet ? '' : ' (created)'))); }
  if (n === 'Meeting') { bit(null, sp => sp.appendText(`${fmtDate(s.date)}${s.time ? ' ' + s.time : ''}`)); bit('In:', sp => s.home ? linkTo(P, sp, s.home) : sp.appendText('no project or area')); bit(null, sp => sp.appendText(s.locked ? 'planned (record opens on the day)' : 'held')); }
  if (n === 'Person') { if (s.you) bit(null, sp => sp.createSpan({ cls: 'pn-tag', text: 'You' })); if (s.inactive) bit(null, sp => sp.createSpan({ cls: 'pn-tag is-archived', text: 'inactive' })); if (s.bits.length) bit(null, sp => sp.appendText(s.bits.join(' · '))); }
  if (n === 'KnowledgeBase') { if (s.gk) bit(null, sp => sp.appendText('General Knowledge: the knowledge base that is always there')); else bit('In:', sp => s.parent ? linkTo(P, sp, s.parent) : sp.appendText('no home (Inbox)')); if (s.for) bit('For:', sp => linkTo(P, sp, s.for)); }
  if (KNOWLEDGE.includes(n)) {
    bit('In:', sp => s.kb ? linkTo(P, sp, s.kb) : sp.appendText('not sorted yet (Inbox)'));
    if (s.for.length) bit('Related to:', sp => linksTo(P, sp, s.for));
    if (s.url) bit(null, sp => { const a = sp.createEl('a', { cls: 'external-link', text: s.url, href: s.url }); a.target = '_blank'; });
    if (s.path) bit('Path:', sp => { sp.createEl('code', { text: s.path }); btn(sp, 'Copy', async () => { await navigator.clipboard.writeText(s.path); new Notice('Path copied'); }, 'pn-tbtn'); });
    if (s.rev) bit('Last reviewed:', sp => sp.appendText(fmtDate(s.rev)));
  }
  const act = box.createDiv({ cls: 'pn-pageacts' });
  btn(act, '✎ Edit', () => P.openEdit(id));
  if (n === 'Task') { btn(act, '+ Subtask', () => new TaskForm(P, { parent: id }).open()); btn(act, 'Progress note', () => new LogModal(P, id).open()); btn(act, 'Move under…', () => P.pickParent(id)); btn(act, 'Related to…', () => P.pickRelated(id)); }
  if (n === 'Project' || n === 'Area') { btn(act, '+ Task', () => new TaskForm(P, { home: id }).open()); btn(act, '+ Meeting', () => P.openNewForm('Meeting', { home: id })); if (n === 'Area') btn(act, '+ Project', () => P.openNewForm('Project', { area: id })); btn(act, '+ Knowledge', e => P.knowledgeMenu(e, { forHost: id })); }
  if (n === 'Meeting') btn(act, '+ Action item', () => new TaskForm(P, { meeting: id }).open());
  if (n === 'Person' && !s.you) btn(act, '+ Task for them', () => new TaskForm(P, { owners: [id] }).open());
  if (KNOWLEDGE.includes(n)) btn(act, 'Related to…', () => P.pickKnowledgeFor(id));
  btn(act, '⋯', e => P.objectMenu(id, e));
}

// ---------- the fixed pages ----------
function PageLayouts(B) {
  const P = B.P, key = P.pageKeyOf(B.id);
  if (key === 'home') {
    B.part(null, () => (P.settings.setupDone ? null : { setup: true }), (s, el) => emptyHint(P, el, 'Project Notebook is not set up yet.', 'Set it up', () => P.openSetup()));
    B.part('Work projects', () => { const ps = P.containers(['Project']).filter(p => P.isWorkProject(p)); return { rows: ps.map(p => { const na = P.nextAction(p), fm = P.fm(p); return { id: p, cells: [{ id: p }, na ? { id: na.id } : '—', fm.left_off ? `${fm.left_off}${fm.left_off_on ? ' (' + shortDate(fm.left_off_on) + ')' : ''}` : ''] }; }) }; }, (s, el, part) => { if (!s.rows.length) emptyHint(P, el, 'No projects yet.', '+ New project', () => P.openNewForm('Project', {})); else drawTable(P, el, ['Project', 'Next action', 'Where I left off'], s.rows, part); });
    B.list('Mine', { list: 'mine', show: 'open', empty: 'Nothing here yet.' });
    B.list('Waiting on others', { list: 'waiting', show: 'open' }, { hideEmpty: true });
    B.list('Others waiting on me', { list: 'waitingOnMe', show: 'open' }, { hideEmpty: true });
    B.part('Upcoming meetings', () => { const now = today(), ms = P.ofName('Meeting').filter(m => String(P.fm(m).date || '') >= now && (!P.store.target('MeetingIn', m) || P.isWorkProject(P.store.target('MeetingIn', m)))).sort((a, b) => String(P.fm(a).date).localeCompare(String(P.fm(b).date))).slice(0, 10); return { rows: ms.map(m => ({ id: m, cells: [fmtDate(P.fm(m).date) + (P.fm(m).time ? ' ' + P.fm(m).time : ''), { id: m }, P.store.target('MeetingIn', m) ? { id: P.store.target('MeetingIn', m) } : ''] })) }; }, (s, el, part) => { if (!s.rows.length) emptyHint(P, el, 'No meetings coming up.', '+ New meeting', () => P.openNewForm('Meeting', {})); else drawTable(P, el, ['When', 'Meeting', 'Project or area'], s.rows, part); });
    B.part(null, () => ({ n: P.rules.inboxCount() }), (s, el) => { const d = el.createDiv({ cls: 'pn-inboxlink' }); const inbox = P.page('inbox'); d.appendText('Inbox: '); if (inbox) linkTo(P, d, inbox, plural(s.n, 'thing') + ' to sort'); else d.appendText(String(s.n)); });
    return;
  }
  if (key === 'inbox') {
    B.part(null, () => ({ n: P.rules.inboxCount(), muted: (P.settings.muted || []).length }), (s, el) => { if (!s.n) el.createDiv({ cls: 'pn-empty', text: 'Nothing to sort. Everything has a home and an owner.' }); if (s.muted) el.createDiv({ cls: 'pn-sub', text: `${plural(s.muted, 'check')} switched off in the settings.` }); });
    B.list('Tasks with no project or area', { list: 'noHome', show: 'open' }, { hideEmpty: true });
    B.list('Tasks with no owner', { list: 'noOwner', show: 'open' }, { hideEmpty: true });
    for (const rule of ['E-project-in-area', 'E-knowledgebase-has-home', 'E-knowledge-has-home', 'E-unique-title']) {
      const r = P.rules.byId(rule); if (!r) continue;
      B.part(r.label, () => { const sec = P.rules.inbox().find(x => x.rule === rule); if (!sec || !sec.ids.length) return null; return { rows: P.byTitle(sec.ids).map(x => ({ id: x, cells: [{ id: x }, cap(TYPE_LABEL[P.nameOf(x)]), { btn: 'Leave it as it is', fn: () => { P.rules.addException(rule, x); P.store.v++; P.bump(); } }] })) }; }, (s, el, part) => drawTable(P, el, ['Item', 'Type', 'Action'], s.rows, part));
    }
    return;
  }
  if (key === 'projects') {
    B.state = { q: '', area: '', scope: '', arch: false };
    const bar = B.root.createDiv({ cls: 'pn-topbar' });
    btn(bar, '+ New project', () => P.openNewForm('Project', {}), 'pn-add');
    const fi = bar.createEl('input', { type: 'text', cls: 'pn-filter', attr: { placeholder: 'Filter projects' } }); fi.oninput = () => { B.state.q = fi.value; B.update(true); };
    const ar = bar.createEl('select', { cls: 'dropdown' }); const fillAreas = () => { const cur = ar.value; ar.empty(); ar.createEl('option', { text: 'Every area', value: '' }); ar.createEl('option', { text: 'No area', value: '-' }); for (const a of P.containers(['Area'])) ar.createEl('option', { text: P.titleOf(a), value: a }); ar.value = cur; }; fillAreas(); ar.onfocus = fillAreas; ar.onchange = () => { B.state.area = ar.value; B.update(true); };
    const sc = bar.createEl('select', { cls: 'dropdown' }); for (const [v, t] of [['', 'Work and personal'], ['work', 'Work'], ['personal', 'Personal']]) sc.createEl('option', { text: t, value: v }); sc.onchange = () => { B.state.scope = sc.value; B.update(true); };
    const lab = bar.createEl('label', { cls: 'pn-donesw' }); const cb = lab.createEl('input', { type: 'checkbox' }); lab.appendText(' Include archive'); cb.onchange = () => { B.state.arch = cb.checked; B.update(true); };
    B.part(null, () => { const st = B.state, q = norm(st.q); const ps = P.containers(['Project'], st.arch).filter(p => (!q || norm(P.titleOf(p)).includes(q)) && (!st.scope || (P.fm(p).scope || 'work') === st.scope) && (!st.area || (st.area === '-' ? !P.areasOf(p).length : P.areasOf(p).includes(st.area)))); return { rows: ps.map(p => { const r = projectRow(P, p, null); r.cells.splice(2, 0, P.fm(p).scope || 'work'); if (P.archived(p)) r.cells[0] = { id: p, text: P.titleOf(p) + ' (archived)' }; return r; }), any: P.ofName('Project', true).length }; }, (s, el, part) => { if (!s.rows.length) emptyHint(P, el, s.any ? 'Nothing matches.' : 'No projects yet.'); else drawTable(P, el, ['Project', 'Areas', 'Scope', 'Next action', 'Open tasks', 'Next due'], s.rows, part); });
    return;
  }
  if (key === 'meetings') {
    B.state = { q: '' };
    const bar = B.root.createDiv({ cls: 'pn-topbar' }); btn(bar, '+ New meeting', () => P.openNewForm('Meeting', {}), 'pn-add');
    const fi = bar.createEl('input', { type: 'text', cls: 'pn-filter', attr: { placeholder: 'Filter meetings' } }); fi.oninput = () => { B.state.q = fi.value; B.update(true); };
    B.part(null, () => { const q = norm(B.state.q), now = today(); const ms = P.ofName('Meeting').filter(m => !q || norm(P.titleOf(m) + ' ' + (P.store.target('MeetingIn', m) ? P.titleOf(P.store.target('MeetingIn', m)) : '') + ' ' + (P.fm(m).date || '')).includes(q)).sort((a, b) => String(P.fm(b).date || '').localeCompare(String(P.fm(a).date || ''))); const row = m => ({ id: m, cells: [fmtDate(P.fm(m).date), { id: m }, P.store.target('MeetingIn', m) ? { id: P.store.target('MeetingIn', m) } : '', String(P.store.sources('TaskFromMeeting', m).filter(t => !P.isDone(t)).length || '')] }); return { up: ms.filter(m => String(P.fm(m).date || '') >= now).reverse().map(row), past: ms.filter(m => String(P.fm(m).date || '') < now).map(row), any: P.ofName('Meeting').length }; }, (s, el, part) => { const cols = ['Date', 'Meeting', 'Project or area', 'Open action items']; if (!s.up.length && !s.past.length) emptyHint(P, el, s.any ? 'Nothing matches.' : 'No meetings yet.'); if (s.up.length) { el.createDiv({ cls: 'pn-ngroup', text: 'Coming up' }); drawTable(P, el, cols, s.up, part); } if (s.past.length) { el.createDiv({ cls: 'pn-ngroup', text: 'Past' }); drawTable(P, el, cols, s.past, part); } });
    return;
  }
  if (key === 'people') {
    const bar = B.root.createDiv({ cls: 'pn-topbar' }); btn(bar, '+ New person', () => P.openNewForm('Person', {}), 'pn-add');
    B.part(null, () => { const owns = new Map(), notif = new Map(), inc = (m, k) => m.set(k, (m.get(k) || 0) + 1); for (const t of P.tasks()) { if (P.isDone(t) || P.archived(t)) continue; for (const p of P.ownersOf(t)) inc(owns, p); for (const p of P.notifyOf(t)) inc(notif, p); } const all = P.people(true); const act = all.filter(p => P.fm(p).inactive !== true), ina = all.filter(p => P.fm(p).inactive === true); return { rows: [...act, ...ina].map(p => ({ id: p, cells: [{ id: p, text: P.isYou(p) ? `${P.titleOf(p)} (You)` : P.titleOf(p) + (P.fm(p).inactive ? ' (inactive)' : '') }, [P.fm(p).role, P.fm(p).org].filter(Boolean).join(', '), String(owns.get(p) || ''), String(notif.get(p) || '')], cls: P.fm(p).inactive ? 'is-archived' : '' })) }; }, (s, el, part) => { if (!s.rows.length) emptyHint(P, el, 'No people yet.', '+ New person', () => P.openNewForm('Person', {})); else drawTable(P, el, ['Person', 'Role', 'Open tasks they own', 'Open tasks to tell them about'], s.rows, part); });
    return;
  }
  if (key === 'archive') {
    B.part(null, () => { const ids = P.store.sources('ArchivedIn', 'Archive'); const by = {}; for (const x of ids) { const n = P.nameOf(x); (by[n] = by[n] || []).push(x); } return { groups: Object.entries(by).map(([n, xs]) => [n, P.byTitle(xs)]) }; }, (s, el, part) => { if (!s.groups.length) { el.createDiv({ cls: 'pn-empty', text: 'Nothing is archived. Archive a project, area, knowledge base or knowledge item from its ⋯ menu.' }); return; } for (const [n, xs] of s.groups) { el.createDiv({ cls: 'pn-ngroup', text: cap(TYPE_LABEL[n]) + (n === 'KnowledgeBase' ? 's' : n === 'Person' ? '' : 's') }); drawTable(P, el, ['Item', 'Action'], xs.map(x => ({ id: x, cells: [{ id: x }, { btn: 'Unarchive', fn: () => P.unarchive(x) }] })), part); } });
    return;
  }
  B.root.createDiv({ cls: 'pn-err', text: `Unknown page "${key}".` });
}

// =====================================================================================================
// The task list (build A to C), now by ID. Lists: home (a project's or area's top-level tasks), subtasks, meeting,
// personOwns, personNotify, related, mine, waiting, waitingOnMe, noHome, noOwner.
// =====================================================================================================
class TaskList extends MarkdownRenderChild {
  constructor(P, el, cfg, hostId) {
    super(el); this.P = P; this.app = P.app; this.cfg = cfg; this.host = hostId || null;
    this.list = cfg.list; this.name = cfg.name || cfg.list;
    this.show = cfg.show || (['home', 'subtasks', 'meeting'].includes(cfg.list) ? 'all' : 'open');
    this.root = el.createDiv({ cls: 'pn-tasklist' }); this.root.dataset.list = this.list;
    this.rowEls = new Map(); this.rowsBox = null; this.stack = []; this.rowCount = 0;
    this.local = { stack: [], showDone: new Map() }; this.leaf = null; this.leafPath = null;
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
    let found = null; this.app.workspace.iterateAllLeaves(l => { if (!found && l.view?.containerEl?.contains(this.root)) found = l; });
    const path = found?.view?.file?.path || null;
    if (found === this.leaf && path === this.leafPath) return false;
    this.leaf = found; this.leafPath = path; return true;
  }
  wouldShow(id) { const lv = this.levelId(); return lv ? this.P.parentOf(id) === lv : this.rowIds?.has(id) || (this.P.inList(id, this.list, this.host) && !this.P.archived(id)); }
  stateKey() { return this.leaf && this.leafPath ? `${this.P.leafId(this.leaf)}|${this.leafPath}|${this.host || ''}#${this.name}` : null; }
  getStack() { const k = this.stateKey(); return (k ? this.P.drill.get(k) : this.local.stack) || []; }
  setStack(s) { const k = this.stateKey(); if (k) { if (s.length) this.P.drill.set(k, s); else this.P.drill.delete(k); } else this.local.stack = s; this.refreshSame(); this.root.firstElementChild?.scrollIntoView({ block: 'nearest' }); }
  levelId() { return this.stack.length ? this.stack[this.stack.length - 1] : ''; }
  getShowDone(level) { const k = this.stateKey(), v = k ? this.P.showDone.get(k + '|' + level) : this.local.showDone.get(level); return v === undefined ? this.show !== 'open' : v; }
  setShowDone(level, on) { const k = this.stateKey(); if (k) this.P.showDone.set(k + '|' + level, on); else this.local.showDone.set(level, on); this.refreshSame(); }
  refreshSame() { const k = this.stateKey(); this.update(true); if (k) this.P.updateLive(c => c !== this && c.stateKey?.() === k); }
  update(force) {
    if (!force && !nearView(this.root)) { this.dirty = true; this.P.stats.skipped = (this.P.stats.skipped || 0) + 1; return; }
    this.dirty = false;
    const t0 = performance.now(); let m;
    try { m = this.compute(); } catch (e) { console.error(e); m = { head: [['err', 'err:' + e.message, () => createDiv({ cls: 'pn-err', text: 'Task list failed: ' + e.message })]], rows: [], tail: [] }; }
    this.patch(m);
    this.stats.updates++; this.stats.ms = performance.now() - t0; this.P.stats.updates++; this.P.stats.computeMs += this.stats.ms;
    this.parentBlock?.();
  }
  place(parent, wanted, store, firstAnchor) {
    const S = this.stats, G = this.P.stats; let prev = firstAnchor; const keep = new Set();
    for (const [key, sig, build] of wanted) {
      keep.add(key); let cur = store.get(key);
      if (!cur || cur.sig !== sig) { const el = build(); if (cur) cur.el.replaceWith(el); cur = { sig, el }; store.set(key, cur); S.built++; G.built++; } else { S.reused++; G.reused++; }
      const at = prev ? prev.nextSibling : parent.firstChild; if (at !== cur.el) parent.insertBefore(cur.el, at); prev = cur.el;
    }
    for (const [key, cur] of [...store]) if (!keep.has(key)) { cur.el.remove(); store.delete(key); S.removed++; G.removed++; }
    return prev;
  }
  patch(m) {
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
    const level = stack.length ? stack[stack.length - 1] : null;
    const isHomeList = list === 'home' && host, barFor = level || (list === 'subtasks' && host) || (isHomeList ? host : null);
    const finished = barFor ? this.getShowDone(level || '') : null;
    const showOk = t => barFor ? (finished || !P.isDone(t)) : (this.show === 'all' || (this.show === 'open' ? !P.isDone(t) : P.isDone(t)));
    const head = [], tail = [];
    let rows;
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
    else if (isHomeList) rows = P.topTasksOf(host).filter(showOk);
    else {
      // G1: one rule in every list; a task whose parent is in the list shows under it, not again
      const inl = P.tasks().filter(t => P.inList(t, list, host) && showOk(t) && !P.archived(t));
      const inSet = new Set(inl); rows = P.sortList(inl.filter(t => { const p = P.parentOf(t); return !(p && inSet.has(p)); }), false);
    }
    const ordered = barFor ? P.isOrdered(barFor) : false;
    if (barFor) {
      const lv = level || '', c = P.isTask(barFor) ? P.counts(barFor) : (() => { const l = P.topTasksOf(barFor); return { done: l.filter(x => P.isDone(x)).length, total: l.length }; })();
      head.push(['bar', JSON.stringify([barFor, c.done, c.total, ordered, finished]), () => {
        const hdr = createDiv({ cls: 'pn-levelbar' }); hdr.createSpan({ text: `${c.done}/${c.total} done` });
        const sw = hdr.createEl('label', { cls: 'pn-ordsw' }); const cb = sw.createEl('input', { type: 'checkbox' }); cb.checked = ordered; sw.appendText(' In order'); cb.onchange = () => P.setOrdered(barFor, cb.checked);
        const dw = hdr.createEl('label', { cls: 'pn-donesw' }); const dc = dw.createEl('input', { type: 'checkbox' }); dc.checked = finished; dw.appendText(' Show finished'); dc.onchange = () => this.setShowDone(lv, dc.checked);
        return hdr;
      }]);
    }
    const addText = level ? `+ Add subtask to ${P.titleOf(level)}` : list === 'subtasks' ? '+ Add subtask' : list === 'meeting' ? '+ Add action item' : ['home', 'mine', 'noHome'].includes(list) ? '+ Add task' : null;
    const stepParent = level || (list === 'subtasks' ? host : null);
    head.push(['top', JSON.stringify([addText, level, host, stepParent]), () => {
      const top = createDiv({ cls: 'pn-topbar' });
      if (addText) btn(top, addText, () => new TaskForm(P, level ? { parent: level } : P.contextOf(host)).open(), 'pn-add');
      if (stepParent) {
        // C3 (prototype default): a one-line shortcut on the same create code as the form
        const si = top.createEl('input', { type: 'text', cls: 'pn-stepbox', attr: { placeholder: 'Add a step: type and press Enter' } });
        si.onkeydown = async e => { if (e.key === 'Enter' && si.value.trim()) { e.preventDefault(); const t = si.value.trim(); si.value = ''; try { const id = await P.createTask({ title: t, parent: stepParent, kind: 'step', owners: P.stepOwner(stepParent) }); if (id) P.afterCreate(id); else si.value = t; } catch (err) { si.value = t; new Notice('Not done: ' + err.message); } } };
      }
      return top;
    }]);
    const out = [], full = ordered ? (P.isTask(barFor) ? P.children(barFor) : P.topTasksOf(barFor)) : null, o = { list, host, drilled: !!level, full };
    for (const t of rows) { const s = this.rowSpec(t, o); out.push([t, JSON.stringify(s), () => this.buildRow(s)]); }
    this.rowCount = rows.length; this.rowIds = new Set(rows);
    if (!rows.length) { const t = level ? 'No subtasks here.' : this.cfg.empty || 'No tasks.'; tail.push(['empty', t, () => createDiv({ cls: 'pn-empty', text: t })]); }
    return { head, rows: out, tail };
  }
  rowSpec(t, o) {
    const P = this.P, fm = P.fm(t), kids = P.children(t), done = kids.filter(k => P.isDone(k)).length;
    const s = { id: t, title: P.titleOf(t), done: P.isDone(t), kids: kids.length, step: fm.kind === 'step', arrows: !!o.full, status: fm.status || '' };
    if (o.full) s.num = o.full.indexOf(t) + 1;
    if (kids.length) s.count = `${done}/${kids.length}`;
    const nx = P.nextStep(t); if (nx && !s.done) s.next = P.titleOf(nx);
    const pe = P.store.outEdges('SubtaskOf', t)[0];
    if (pe && !P.exists(pe.to)) { const inT = P.trash.has(pe.to); s.ctx = [`↑ ${P.titleOf(pe.to, pe.text)}${inT ? ' (deleted)' : ''}`, false, true]; if (inT) s.restore = pe.to; }
    else if (!o.drilled && o.list !== 'subtasks') { const p = P.parentOf(t); if (p) s.ctx = [`↑ ${P.titleOf(p)}${P.isDone(p) ? ' (done)' : ''}`, false]; }
    const home = P.homeOf(t);
    if (home && !(o.list === 'home' && o.host === home) && !o.drilled && o.list !== 'subtasks') s.proj = P.titleOf(home);
    const ow = P.ownersOf(t), you = P.you();
    if (ow.length && !(ow.length === 1 && ow[0] === you)) s.owners = [ow.map(x => P.label(x)).join(', '), false];
    else if (!ow.length) s.owners = ['no owner', true];
    if (P.splitOrBlock(t) === 'block') s.block = true;
    const nt = P.notifyOf(t); if (nt.length) s.notify = '👤 ' + nt.map(x => P.label(x)).join(', ');
    const wl = P.waitLabel(t); if (wl) { s.wait = `${wl[0]} ${wl[1]}`; s.blocked = wl[0] === 'blocked by'; }
    if (fm.due) s.due = [shortDate(fm.due), String(fm.due) < today() && !s.done];
    if (o.host && P.nameOf(o.host) === 'Project' && P.nextAction(o.host)?.id === t) s.na = true;
    return s;
  }
  buildRow(s) {
    const P = this.P, id = s.id;
    const r = createDiv({ cls: 'pn-row' + (s.done ? ' is-done' : '') + (s.kids ? ' has-kids' : '') + (s.step ? ' is-step' : '') }); r.dataset.id = id;
    const ch = r.createSpan({ cls: 'pn-chev' + (s.kids ? '' : ' is-empty'), text: s.kids ? '›' : '' });
    if (s.kids) { ch.setAttr('aria-label', 'Show its subtasks'); ch.onclick = () => this.setStack([...this.stack, id]); }
    if (s.num) r.createSpan({ cls: 'pn-ordnum', text: String(s.num) });
    const cb = r.createEl('input', { type: 'checkbox', cls: 'task-list-item-checkbox' }); cb.checked = s.done;
    cb.onclick = ev => { ev.preventDefault(); if (P.exists(id)) P.requestDone(id, !P.isDone(id)); };
    const a = r.createEl('a', { cls: 'internal-link pn-title', text: s.title, attr: { 'data-href': id } }); a.onclick = ev => { ev.preventDefault(); P.openId(id, ev.ctrlKey || ev.metaKey); };
    if (s.na) r.createSpan({ cls: 'pn-tag is-next', text: 'next action' });
    if (s.count) r.createSpan({ cls: 'pn-count', text: s.count });
    if (s.next) r.createSpan({ cls: 'pn-next', text: `next: ${s.next}` });
    if (s.ctx) { const c = r.createSpan({ cls: 'pn-ctx' + (s.ctx[1] ? ' is-bad' : '') + (s.ctx[2] ? ' pn-plain' : ''), text: s.ctx[0] }); if (s.restore) { const b = c.createEl('a', { cls: 'pn-restore', text: ' Restore' }); b.onclick = e => { e.preventDefault(); P.restoreId(s.restore); }; } }
    if (s.proj) r.createSpan({ cls: 'pn-proj', text: s.proj });
    if (s.owners) r.createSpan({ cls: 'pn-owners' + (s.owners[1] ? ' is-none' : ''), text: s.owners[0] });
    if (s.block) r.createSpan({ cls: 'pn-tag is-block', text: 'blocks' });
    if (s.notify) r.createSpan({ cls: 'pn-people', text: s.notify });
    if (s.wait) r.createSpan({ cls: 'pn-tag ' + (s.blocked ? 'is-blocked' : 'is-wait'), text: s.wait });
    if (s.due) r.createSpan({ cls: 'pn-due' + (s.due[1] ? ' is-overdue' : ''), text: s.due[0] });
    const sel = r.createEl('select', { cls: 'dropdown pn-status', attr: { 'aria-label': 'Status' } });
    for (const x of ['—', ...P.settings.statuses]) sel.createEl('option', { text: x, value: x });
    sel.value = s.status && P.settings.statuses.includes(s.status) ? s.status : '—';
    sel.onchange = async () => { if (!P.exists(id)) return; await P.setStatus(id, sel.value); const st = P.fm(id)?.status; sel.value = st && P.settings.statuses.includes(st) ? st : '—'; };
    if (s.arrows) { const up = r.createEl('a', { cls: 'pn-mv', text: '↑' }); up.onclick = () => this.move(id, -1); const dn = r.createEl('a', { cls: 'pn-mv', text: '↓' }); dn.onclick = () => this.move(id, 1); }
    const ed = r.createEl('a', { cls: 'pn-edit', text: '✎', attr: { 'aria-label': 'Edit task' } }); ed.onclick = () => { if (P.exists(id)) new TaskForm(P, {}, id).open(); };
    const more = r.createEl('a', { cls: 'pn-more', text: '⋯', attr: { 'aria-label': 'More' } }); more.onclick = ev => { if (P.exists(id)) P.objectMenu(id, ev); };
    return r;
  }
  async move(id, delta) {
    const P = this.P, { owner, list } = P.siblingsOf(id); if (!owner) return;
    const i = list.indexOf(id), j = i + delta; if (i < 0 || j < 0 || j >= list.length) return;
    const lv = this.levelId(); if (P.isDone(list[j]) && !this.getShowDone(lv)) this.setShowDone(lv, true);
    await P.moveInOrder(id, delta);
  }
}

// ---------- Live Preview: the heading that repeats the title is left out on the note's own page (U13) ----------
function headingHideField(P) {
  const build = state => {
    if (!state.field(editorLivePreviewField, false)) return Decoration.none;
    const info = state.field(editorInfoField, false); if (!(info instanceof TitledView)) return Decoration.none;
    const t = info.file && P.fm(info.file.basename)?.title; if (t == null) return Decoration.none;
    let inFm = false;
    for (let n = 1; n <= Math.min(state.doc.lines, 120); n++) {
      const l = state.doc.line(n);
      if (n === 1 && l.text === '---') { inFm = true; continue; }
      if (inFm) { if (l.text === '---') inFm = false; continue; }
      if (l.text.trim() === '# ' + String(t).trim()) return Decoration.set([Decoration.replace({ block: true }).range(l.from, l.to)]);
      if (/^#{1,6}\s/.test(l.text)) break;
    }
    return Decoration.none;
  };
  return StateField.define({ create: build, update: (v, tr) => build(tr.state), provide: f => EditorView.decorations.from(f) });
}
// ---------- Live Preview: bare [[ID]] shown as the title while the cursor is elsewhere ----------
function livePreviewTitles(P) {
  class TitleWidget extends WidgetType {
    constructor(text, target) { super(); this.text = text; this.target = target; }
    eq(o) { return o.text === this.text && o.target === this.target; }
    toDOM() { const s = createSpan({ cls: 'cm-hmd-internal-link pn-lp-title' }); const a = s.createEl('a', { cls: 'internal-link', text: this.text, href: '#' }); a.onclick = e => { e.preventDefault(); P.app.workspace.openLinkText(this.target, '', e.ctrlKey || e.metaKey); }; return s; }
    ignoreEvent() { return false; }
  }
  const build = view => {
    const b = new RangeSetBuilder();
    if (!view.state.field(editorLivePreviewField)) return b.finish();
    const sel = view.state.selection.main;
    for (const { from, to } of view.visibleRanges) {
      const text = view.state.doc.sliceString(from, to);
      for (const m of text.matchAll(/\[\[([^\]|#\n]+)(#[^\]|\n]+)?\]\]/g)) {
        const s = from + m.index, e = s + m[0].length; if (sel.from <= e && sel.to >= s) continue;
        const id = m[1].split('/').pop(); if (!P.exists(id) || P.fm(id)?.title == null) continue;
        b.add(s, e, Decoration.replace({ widget: new TitleWidget(P.titleOf(id) + (m[2] ? ' › ' + m[2].slice(1) : ''), m[1] + (m[2] || '')) }));
      }
    }
    return b.finish();
  };
  return ViewPlugin.fromClass(class { constructor(v) { this.decorations = build(v); } update(u) { if (u.docChanged || u.viewportChanged || u.selectionSet) this.decorations = build(u.view); } }, { decorations: v => v.decorations });
}
