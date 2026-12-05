// =====================================================================================================
// Steps 6 to 9 for everything but tasks: titles, projects, areas, meetings, people, containers and the archive,
// knowledge, related work. Each action is one transaction; questions are asked before it runs and gathered (merged by
// count) when one action touches many objects. Methods are mixed into the plugin.
// =====================================================================================================
const PERSON_BODY = '```pn-view\n```\n\n## Notes\n';
// what a new note's body holds below `# Title`: typed sections as headings, the drawn part as one pn-view block
function bodyFor(name, about) {
  const intro = about ? about.trim() + '\n' : '';
  switch (name) {
    case 'Project': return `## What it is\n${intro}\n\`\`\`pn-view\n\`\`\`\n`;
    case 'Area': return `## What it covers\n${intro}\n\`\`\`pn-view\n\`\`\`\n`;
    case 'Meeting': return '```pn-view\n```\n\n## Prep / questions to ask\n\n## Agenda\n\n## Notes\n\n## Decisions\n';
    case 'Person': return PERSON_BODY;
    case 'KnowledgeBase': return `## What it holds\n${intro}\n\`\`\`pn-view\n\`\`\`\n`;
    case 'Note': return `\`\`\`pn-view\n\`\`\`\n\n${intro}`;
    case 'Runbook': return '```pn-view\n```\n\n' + ['What it produces / why', 'Inputs and prerequisites', 'Steps', 'Commands / queries', 'Output', 'How to check it worked', 'Gotchas', 'Run log'].map((h, i) => `## ${h}\n${i === 0 ? intro : ''}\n`).join('');
    case 'WriteUp': return `\`\`\`pn-view\n\`\`\`\n\n## Background / context\n\n${intro}\n## Gotchas\n\n## Change log\n`;
    case 'FilePath': case 'WebLink': return `\`\`\`pn-view\n\`\`\`\n\n## Notes\n${intro}`;
  }
  return intro;
}

const ObjectModel = {
  // ---------- titles (one function for every way a title changes: B2, G10, N5, B14) ----------
  aliasesAfter(al, old, t) { const a = arr(al).map(String); const i = a.indexOf(old); if (i >= 0) a[i] = t; else if (!a.includes(t)) a.push(t); return a.filter((x, j) => a.indexOf(x) === j); },
  // inside a transaction: the title, aliases, the `# heading` while it still matches, and link words everywhere
  retitleIn(tx, id, t, old = this.titleOf(id), titleDone = false) {
    t = String(t ?? '').replace(/\s+/g, ' ').trim(); if (!t || t === old) return false;
    if (!titleDone) tx.set(id, 'title', t);
    tx.fmFn(id, m => { m.aliases = this.aliasesAfter(m.aliases, old, t); });
    tx.body(id, b => b.replace(/^# (.*)$/m, (all, h) => h.trim() === old ? `# ${t}` : all));
    const c = tx.changes.get(id); if (c) c.newTitle = t;
    const f = this.fileOf(id); if (!f) return true;
    const re = new RegExp(`\\[\\[${esc(id)}(#[^|\\]]*)?${old.includes(']]') ? '(?:\\|' + esc(old) + ')?' : '\\|' + esc(old)}\\]\\]`, 'g');
    const rep = (all, sub) => t.includes(']]') ? `[[${id}${sub || ''}]]` : `[[${id}${sub || ''}|${t}]]`;
    for (const [src, targets] of Object.entries(this.app.metadataCache.resolvedLinks)) {
      if (!targets[f.path] || src === f.path) continue;
      const sf = this.app.vault.getAbstractFileByPath(src); if (!(sf instanceof TFile)) continue;
      const fm = this.app.metadataCache.getFileCache(sf)?.frontmatter || {}, hit = v => typeof v === 'string' && v.search(re) >= 0;
      if (Object.values(fm).some(v => hit(v) || (Array.isArray(v) && v.some(hit)))) tx.fmFn(sf.basename, m => { for (const k of Object.keys(m)) { const v = m[k]; if (typeof v === 'string') m[k] = v.replace(re, rep); else if (Array.isArray(v)) m[k] = v.map(x => typeof x === 'string' ? x.replace(re, rep) : x); } });
      const links = this.app.metadataCache.getFileCache(sf)?.links || [];
      if (links.some(l => l.original.search(re) >= 0 || (l.original.includes(id) && re.test(l.original)))) tx.body(sf.basename, b => b.replace(re, rep));
      re.lastIndex = 0;
    }
    return true;
  },
  async changeTitle(id, t) {
    if (this.isViewPage(id)) { new Notice(`Not changed: ${this.titleOf(id)} is a view, its title is fixed.`); return false; }
    const old = this.titleOf(id); t = String(t ?? '').replace(/\s+/g, ' ').trim();
    if (!t || t === old) return false;
    const tx = new Tx(this, `Title: ${old} → ${t}`);
    this.retitleIn(tx, id, t, old);
    this.titles.set(id, t);
    const r = await this.runOrShow(tx); if (!r?.ok) { this.titles.set(id, old); return false; }
    await this.refreshViews(id, t);
    return true;
  },
  // a title changed outside our forms (Obsidian's File properties pane, another device): the rest follows
  async afterOutsideTitle(id, old, t) {
    const tx = new Tx(this, `Title: ${old} → ${t}`, { raw: true });
    this.retitleIn(tx, id, t, old, true);
    await this.runOrShow(tx);
    await this.refreshViews(id, t);
  },
  titleGroups() {
    return this.store.memo('titleGroups', '', () => {
      const r = this.rules.byId('E-unique-title'), names = new Set(r?.def.objects || []), m = new Map();
      for (const [id] of this.store.files) { const n = this.store.nameOf(id); if (!names.has(n) || this.archived(id)) continue; const k = `${n}|${norm(this.store.fm(id)?.title)}`; if (!m.has(k)) m.set(k, []); m.get(k).push(id); }
      return m;
    });
  },
  // ---------- lists of objects ----------
  ofName(name, includeArchived = false) { return this.store.memo('of', name + '|' + includeArchived, () => this.store.ofName(name).filter(id => includeArchived || !this.archived(id))).slice(); },
  byTitle(ids) { return [...ids].sort((a, b) => this.titleOf(a).localeCompare(this.titleOf(b), undefined, { sensitivity: 'base' })); },
  containers(names, includeArchived = false) { return this.byTitle(names.flatMap(n => this.ofName(n, includeArchived))); },
  people(includeInactive = false) { const y = this.you(); return [...(y ? [y] : []), ...this.byTitle(this.ofName('Person').filter(p => p !== y && (includeInactive || this.store.fm(p)?.inactive !== true)))]; },
  isWorkProject(id) { return this.store.fm(id)?.scope !== 'personal'; },
  areasOf(project) { return this.store.targets('ProjectInArea', project); },
  projectsIn(area, includeArchived = false) { return this.byTitle(this.store.sources('ProjectInArea', area).filter(p => includeArchived || !this.archived(p))); },
  meetingsOf(host) { return this.store.memo('meetingsOf', host, () => this.store.sources('MeetingIn', host).sort((a, b) => String(this.store.fm(b)?.date || '').localeCompare(String(this.store.fm(a)?.date || '')))).slice(); },
  kbsIn(container) { return this.byTitle(this.store.sources('KnowledgeBaseIn', container)); },
  itemsIn(kb) { return this.byTitle(this.store.sources('KnowledgeIn', kb)); },
  // knowledge for a work container: its KnowledgeBases (nested ones included) and items related to it (KnowledgeFor)
  knowledgeOf(host) {
    const kbs = [], seen = new Set(), walk = c => { for (const k of this.kbsIn(c)) { if (seen.has(k)) continue; seen.add(k); kbs.push(k); walk(k); } };
    walk(host);
    return { kbs: kbs.filter(k => !this.archived(k)), related: this.byTitle(this.store.sources('KnowledgeFor', host).filter(k => !this.archived(k))) };
  },
  knowledgeCount(host) { const k = this.knowledgeOf(host); return k.kbs.reduce((a, kb) => a + this.itemsIn(kb).length, 0) + k.related.length; },
  attendance(meeting) { return this.store.outEdges('Attendance', meeting).filter(e => this.store.exists(e.to)).map(e => ({ person: e.to, status: String(e.attrs?.status || 'invited'), via: e.via })); },
  attended(meeting) { return this.attendance(meeting).filter(a => a.status !== 'absent').map(a => a.person); },
  // Related People (Q13): owners and Notify-when-done people of its tasks and attendees of its meetings, not Involved
  relatedPeople(project) {
    const inv = new Set(this.store.targets('ProjectPerson', project)), out = new Set();
    for (const t of this.tasks()) if (this.homeOf(t) === project) { for (const p of this.ownersOf(t)) out.add(p); for (const p of this.notifyOf(t)) out.add(p); }
    for (const m of this.meetingsOf(project)) for (const p of this.attended(m)) out.add(p);
    return this.people(true).filter(p => out.has(p) && !inv.has(p));
  },
  isMeetingLocked(m) { const d = this.store.fm(m)?.date; return !!d && String(d) > today(); },
  // ---------- create (forms) ----------
  // v: { title, about, areas[], scope, date, time, home, attendees[], parent (KB), kb, url, path, for[] }
  async createObject(name, v, opts = {}) {
    const tx = new Tx(this, `New ${TYPE_LABEL[name]}: ${v.title}`, { ask: !!opts.ask });
    const props = {};
    if (name === 'Project') { props.scope = v.scope || 'work'; props.ordered = true; }
    if (name === 'Area') props.ordered = true;
    if (name === 'Meeting') { props.date = v.date; props.time = v.time; }
    if (name === 'WebLink') props.url = v.url;
    if (name === 'FilePath') props.path = v.path;
    const id = tx.create(name, v.title, props, bodyFor(name, v.about));
    if (name === 'Project') { for (const a of v.areas || []) tx.attach('ProjectInArea', id, a); for (const p of this.peopleIn(tx, v.people)) tx.attach('ProjectPerson', id, p); }
    if (name === 'Meeting') { if (v.home) tx.attach('MeetingIn', id, v.home); for (const p of this.peopleIn(tx, v.attendees)) tx.attach('Attendance', id, p, { status: 'invited' }); }
    if (name === 'KnowledgeBase' && v.parent) tx.attach('KnowledgeBaseIn', id, v.parent);
    if (KNOWLEDGE.includes(name)) { const kb = v.kb === '+first' ? this.firstKbIn(tx, v.forHost) : v.kb; if (kb) tx.attach('KnowledgeIn', id, kb); for (const h of v.for || []) tx.attach('KnowledgeFor', id, h); }
    const r = await this.run(tx); if (!r?.ok) return null;
    this.note('created', { id, name, title: v.title });
    return id;
  },
  // "Add knowledge" on a project or area with no KnowledgeBase: "<Project> knowledge" is made first (Q18)
  firstKbIn(tx, host) {
    const have = this.kbsIn(host).filter(k => !this.archived(k)); if (have.length) return have[0];
    const kb = tx.create('KnowledgeBase', `${this.titleOf(host)} knowledge`, {}, bodyFor('KnowledgeBase', ''));
    tx.attach('KnowledgeBaseIn', kb, host);
    return kb;
  },
  // ---------- projects ----------
  async setNextAction(project, task) {
    const tx = new Tx(this, task ? `Next action of ${this.titleOf(project)}: ${this.titleOf(task)}` : `Next action of ${this.titleOf(project)}: worked out`);
    if (task) tx.attach('NextAction', project, task); else tx.detach('NextAction', project);
    await this.runOrShow(tx);
  },
  pickNextAction(project) {
    const open = this.tasks().filter(t => this.homeOf(t) === project && !this.isDone(t));
    const items = [{ label: '(none: worked out from the order)', id: null }, ...this.sortList(open, true).map(t => ({ label: this.titleOf(t), sub: [this.parentOf(t) ? '↑ ' + this.titleOf(this.parentOf(t)) : '', this.store.fm(t)?.status || ''].filter(Boolean).join(' · '), id: t }))];
    new PickModal(this, items, `Next action of ${this.titleOf(project)}`, it => this.setNextAction(project, it.id)).open();
  },
  async writeLeftOff(project, text) {
    const tx = new Tx(this, `Where I left off: ${this.titleOf(project)}`);
    tx.set(project, 'left_off', text.trim() || undefined); tx.set(project, 'left_off_on', text.trim() ? today() : undefined);
    await this.runOrShow(tx);
  },
  async saveProjectEdit(id, v, start) {
    const tx = new Tx(this, `Edit project: ${this.titleOf(id)}`, { ask: true });
    if (v.title !== start.title) this.retitleIn(tx, id, v.title);
    if (v.scope !== start.scope) tx.set(id, 'scope', v.scope);
    if (v.started !== start.started) tx.set(id, 'started', v.started || undefined);
    for (const a of start.areas.filter(x => !v.areas.includes(x))) tx.detach('ProjectInArea', id, a);
    for (const a of v.areas.filter(x => !start.areas.includes(x))) tx.attach('ProjectInArea', id, a);
    const now = this.peopleIn(tx, v.people), was = start.people.map(r => r.id);
    for (const p of was.filter(x => !now.includes(x))) tx.detach('ProjectPerson', id, p);
    for (const p of now.filter(x => !was.includes(x))) tx.attach('ProjectPerson', id, p);
    const r = await this.run(tx); return !!r?.ok;
  },
  async saveSimpleEdit(id, v, start) {
    const name = this.nameOf(id), tx = new Tx(this, `Edit ${TYPE_LABEL[name]}: ${this.titleOf(id)}`, { ask: true });
    if (v.title !== start.title) this.retitleIn(tx, id, v.title);
    for (const k of Object.keys(v)) if (k !== 'title' && !['home', 'attendees', 'parent', 'kb', 'for'].includes(k) && v[k] !== start[k]) tx.set(id, k, v[k] === '' ? undefined : v[k]);
    if ('home' in v && v.home !== start.home) { const old = this.store.target('MeetingIn', id); if (old) tx.detach('MeetingIn', id, old); if (v.home) tx.attach('MeetingIn', id, v.home); }
    if ('parent' in v && v.parent !== start.parent) { if (start.parent) tx.detach('KnowledgeBaseIn', id, start.parent); if (v.parent) tx.attach('KnowledgeBaseIn', id, v.parent); }
    if ('kb' in v && v.kb !== start.kb) { if (start.kb) tx.detach('KnowledgeIn', id, start.kb); if (v.kb) tx.attach('KnowledgeIn', id, v.kb); }
    if ('for' in v) { for (const h of start.for.filter(x => !v.for.includes(x))) tx.detach('KnowledgeFor', id, h); for (const h of v.for.filter(x => !start.for.includes(x))) tx.attach('KnowledgeFor', id, h); }
    if ('attendees' in v) { const now = this.peopleIn(tx, v.attendees), was = start.attendees.map(r => r.id); for (const p of was.filter(x => !now.includes(x))) tx.detach('Attendance', id, p); for (const p of now.filter(x => !was.includes(x))) tx.attach('Attendance', id, p, { status: 'invited' }); }
    const r = await this.run(tx); return !!r?.ok;
  },
  // ---------- meetings ----------
  // person: an ID, or { name } for "+ New person" (made in the same action, BD8)
  async setAttendance(meeting, person, status) {
    const tx = new Tx(this, `${this.titleOf(meeting)}: ${typeof person === 'string' ? this.label(person) : person.name} ${status}`);
    person = this.peopleIn(tx, [person])[0];
    if (status === 'remove') tx.detach('Attendance', meeting, person);
    else if (tx.linkNotes('Attendance', meeting, person).length) tx.setLinkAttr('Attendance', meeting, person, 'status', status);
    else tx.attach('Attendance', meeting, person, { status });
    await this.runOrShow(tx);
  },
  async deleteMeeting(id) {
    const items = this.store.sources('TaskFromMeeting', id), name = this.titleOf(id);
    let choice = 'keep';
    if (items.length) { choice = await ask(this, `Delete ${name}?`, `It has ${plural(items.length, 'action item')}.`, [['keep', 'Keep them as tasks', { cta: true }], ['delete', 'Delete them too', { warning: true }], ['back', 'Back', { cancel: true }]]); if (!choice || choice === 'back') return; }
    const tx = new Tx(this, `Delete meeting: ${name}`);
    for (const t of items) { if (choice === 'delete') { for (const d of [...this.descendants(t), t]) { tx.detachAllLinkNotes(d); tx.trash(d); } } else { tx.detach('TaskFromMeeting', t, id); const h = this.store.target('MeetingIn', id); if (h && !this.parentOf(t) && !this.store.target('TaskIn', t)) tx.attach('TaskIn', t, h); } }
    tx.detachAllLinkNotes(id); tx.trash(id);
    const r = await this.runOrShow(tx); if (!r?.ok) return;
    await this.refreshTrash(); this.choiceNotice(`Deleted ${name}.`, [['Undo', () => this.undoLast()]], 10000);
  },
  // ---------- people ----------
  async setInactive(id, on) { const tx = new Tx(this, `${this.titleOf(id)}: ${on ? 'inactive' : 'active'}`); tx.set(id, 'inactive', on ? true : undefined); await this.runOrShow(tx); },
  // Mark inactive instead (default) · Delete anyway · Back. Delete anyway: links to them become their plain name
  // (build D writes the name, not `<deleted>`: a bare <word> breaks Live Preview), their link notes go with them.
  async deletePerson(id) {
    if (this.isYou(id)) { new Notice('Not done: You cannot be deleted.'); return; }
    const name = this.titleOf(id);
    const a = await ask(this, `Delete ${name}?`, 'Their tasks, meetings and projects keep their other links.', [['inactive', 'Mark inactive instead', { cta: true }], ['delete', 'Delete anyway', { warning: true }], ['back', 'Back', { cancel: true }]]);
    if (!a || a === 'back') return;
    if (a === 'inactive') return this.setInactive(id, true);
    const tx = new Tx(this, `Delete person: ${name}`);
    const f = this.fileOf(id), re = new RegExp(`\\[\\[${esc(id)}(?:#[^|\\]]*)?(?:\\|[^\\]]*)?\\]\\]`, 'g');
    tx.detachAllLinkNotes(id, true);
    for (const [src, targets] of Object.entries(this.app.metadataCache.resolvedLinks)) {
      if (!targets[f.path] || src === f.path) continue;
      const sf = this.app.vault.getAbstractFileByPath(src); if (!(sf instanceof TFile)) continue;
      if (tx.changes.get(sf.basename)?.kind === 'trash') continue;
      tx.fmFn(sf.basename, m => { for (const k of Object.keys(m)) { const v = m[k]; if (typeof v === 'string') m[k] = v.replace(re, name); else if (Array.isArray(v)) m[k] = v.map(x => typeof x === 'string' ? x.replace(re, name) : x); } });
      tx.body(sf.basename, b => b.replace(re, name));
    }
    tx.trash(id);
    const r = await this.runOrShow(tx); if (!r?.ok) return;
    await this.refreshTrash(); this.choiceNotice(`Deleted ${name}.`, [['Undo', () => this.undoLast()]], 10000);
  },
  // ---------- containers and the archive (IContainer, concepts/Archive.md) ----------
  // what a container holds through Composition (deleted / moved / archived with it) and what it aggregates
  heldBy(id) {
    const n = this.nameOf(id), comp = [], agg = [];
    for (const [rn, r] of Object.entries(this.store.schema.relationships)) {
      if (!r.to.types.includes(n) || r.storage.form === 'ObsidianIndex' || !['Composition', 'Aggregation'].includes(r.kind)) continue;
      for (const s of this.store.sources(rn, id)) (r.kind === 'Composition' ? comp : agg).push({ rel: rn, id: s });
    }
    // a meeting's action items with no home of their own follow the meeting (derived)
    return { comp, agg };
  },
  async archive(id) {
    const name = this.titleOf(id), tx = new Tx(this, `Archive: ${name}`);
    tx.attach('ArchivedIn', id, 'Archive');
    const { agg } = this.heldBy(id);
    // projects whose only (active) area this is: one merged question
    const lone = agg.filter(x => x.rel === 'ProjectInArea' && !this.archived(x.id) && this.areasOf(x.id).filter(a => a !== id && !this.archived(a)).length === 0).map(x => x.id);
    if (lone.length) { const a = await ask(this, `Archive ${plural(lone.length, 'project')} too?`, `${lone.map(p => this.titleOf(p)).join(' · ')}: ${name} is their only area.`, [['yes', `Archive ${lone.length === 1 ? 'it' : 'them'} too`, { cta: true }], ['no', 'Keep them active'], ['back', 'Back', { cancel: true }]]); if (!a || a === 'back') return; if (a === 'yes') for (const p of lone) tx.attach('ArchivedIn', p, 'Archive'); }
    const kbs = agg.filter(x => x.rel === 'KnowledgeBaseIn' && !this.archived(x.id)).map(x => x.id);
    if (kbs.length) { const a = await ask(this, `${plural(kbs.length, 'knowledge base')} in ${name}`, kbs.map(k => this.titleOf(k)).join(' · '), [['gk', 'Move them to General Knowledge', { cta: true }], ['arch', 'Archive them too'], ['back', 'Back', { cancel: true }]]); if (!a || a === 'back') return; for (const k of kbs) { if (a === 'gk') { tx.detach('KnowledgeBaseIn', k, id); tx.attach('KnowledgeBaseIn', k, this.settings.generalKnowledge); } else tx.attach('ArchivedIn', k, 'Archive'); } }
    const r = await this.runOrShow(tx); if (r?.ok) this.choiceNotice(`Archived ${name}.`, [['Undo', () => this.undoLast()]], 8000);
  },
  async unarchive(id) { const tx = new Tx(this, `Unarchive: ${this.titleOf(id)}`); tx.detach('ArchivedIn', id); const r = await this.runOrShow(tx); if (r?.ok) new Notice(`${this.titleOf(id)} is active again.`); },
  // Move contents to…: Composition contents move (Detach + Attach); aggregated things get their own question
  async moveContentsTo(id, target, tx = null) {
    const own = !tx; tx = tx || new Tx(this, `Move contents of ${this.titleOf(id)} to ${this.titleOf(target)}`);
    const { comp, agg } = this.heldBy(id);
    for (const x of comp) { tx.detach(x.rel, x.id, id); tx.attach(x.rel, x.id, target); }
    const aggByRel = new Map(); for (const x of agg) { if (!this.store.schema.relationships[x.rel].to.types.includes(this.nameOf(target))) continue; if (!aggByRel.has(x.rel)) aggByRel.set(x.rel, []); aggByRel.get(x.rel).push(x.id); }
    for (const [rel, ids] of aggByRel) {
      const what = rel === 'ProjectInArea' ? 'project' : 'knowledge base';
      const a = await ask(this, `Move ${plural(ids.length, what)} too?`, ids.map(x => this.titleOf(x)).join(' · '), [['move', `Move them to ${this.titleOf(target)}`, { cta: true }], ['leave', 'Leave them'], ['back', 'Back', { cancel: true }]]);
      if (!a || a === 'back') return false;
      if (a === 'move') for (const x of ids) { tx.detach(rel, x, id); tx.attach(rel, x, target); }
    }
    if (this.isOrdered(target)) { const list = [...this.topTasksOf(target), ...comp.filter(x => x.rel === 'TaskIn').map(x => x.id)]; this.renumberIn(tx, list); }
    if (!own) return true;
    const r = await this.runOrShow(tx); if (r?.ok) this.choiceNotice(`Moved the contents of ${this.titleOf(id)} to ${this.titleOf(target)}.`, [['Undo', () => this.undoLast()]], 8000);
    return !!r?.ok;
  },
  pickContainerFor(id, title, then) {
    const n = this.nameOf(id), kinds = n === 'KnowledgeBase' ? ['KnowledgeBase'] : ['Project', 'Area'];
    const banned = new Set([id]); if (n === 'KnowledgeBase') { const walk = c => { for (const k of this.kbsIn(c)) if (!banned.has(k)) { banned.add(k); walk(k); } }; walk(id); }
    new PickModal(this, this.containers(kinds).filter(c => !banned.has(c)).map(c => ({ label: this.titleOf(c), sub: TYPE_LABEL[this.nameOf(c)], id: c })), title, it => then(it.id)).open();
  },
  // the IContainer delete dialog: Move its contents to… · Archive · Delete everything · Back
  async deleteContainer(id) {
    if (id === this.settings.generalKnowledge) { new Notice('Not done: General Knowledge cannot be deleted.'); return; }
    const name = this.titleOf(id), { comp, agg } = this.heldBy(id);
    const nTasks = comp.filter(x => x.rel === 'TaskIn').length, nMeet = comp.filter(x => x.rel === 'MeetingIn').length, nItems = comp.filter(x => x.rel === 'KnowledgeIn').length;
    const what = [nTasks && plural(nTasks, 'task'), nMeet && plural(nMeet, 'meeting'), nItems && plural(nItems, 'knowledge item'), agg.length && plural(agg.length, 'linked project or knowledge base', 'linked projects or knowledge bases')].filter(Boolean).join(', ');
    const a = await ask(this, `Delete ${name}?`, what ? `It holds ${what}.` : 'It is empty.', [['move', 'Move its contents to…'], ['archive', 'Archive', { cta: true }], ['delete', 'Delete everything', { warning: true }], ['back', 'Back', { cancel: true }]]);
    if (!a || a === 'back') return;
    if (a === 'archive') return this.archive(id);
    if (a === 'move') {
      return this.pickContainerFor(id, `Move the contents of ${name} to…`, async target => {
        const tx = new Tx(this, `Delete ${name} (contents moved to ${this.titleOf(target)})`);
        if (!(await this.moveContentsTo(id, target, tx))) return;
        await this.finishContainerDelete(tx, id, true);
      });
    }
    const tx = new Tx(this, `Delete ${name} and everything in it`);
    for (const x of comp) { const ids = x.rel === 'TaskIn' ? [...this.descendants(x.id), x.id] : [x.id]; for (const d of ids) { tx.detachAllLinkNotes(d); tx.trash(d); } if (x.rel === 'MeetingIn') for (const t of this.store.sources('TaskFromMeeting', x.id)) tx.detach('TaskFromMeeting', t, x.id); }
    await this.finishContainerDelete(tx, id, false);
  },
  async finishContainerDelete(tx, id, moved) {
    const name = this.titleOf(id);
    // KnowledgeBases left with no home: the "about to break" question, merged by count
    const kbs = this.store.sources('KnowledgeBaseIn', id).filter(k => { const p = tx.post(k); return !!p && this.store.resolve(p.in)?.to === id; });
    if (kbs.length) {
      const a = await ask(this, `${plural(kbs.length, 'knowledge base')} will have no home`, kbs.map(k => this.titleOf(k)).join(' · '), [['gk', 'Move to General Knowledge', { cta: true }], ['keep', 'Keep without a home'], ['back', 'Back', { cancel: true }]]);
      if (!a || a === 'back') return;
      for (const k of kbs) { tx.detach('KnowledgeBaseIn', k, id); if (a === 'gk') tx.attach('KnowledgeBaseIn', k, this.settings.generalKnowledge); else tx.exceptions.push(['E-knowledgebase-has-home', k]); }
    }
    tx.detachAllLinkNotes(id); tx.trash(id);
    const r = await this.runOrShow(tx); if (!r?.ok) return;
    await this.refreshTrash();
    this.choiceNotice(`Deleted ${name}${moved ? '; its contents were moved' : ''}.`, [['Undo', () => this.undoLast()]], 10000);
  },
  // a knowledge item: the note only, never a file or page it points at
  async deleteSimple(id) {
    const name = this.titleOf(id), tx = new Tx(this, `Delete ${TYPE_LABEL[this.nameOf(id)] || 'note'}: ${name}`);
    tx.detachAllLinkNotes(id); tx.trash(id);
    const r = await this.runOrShow(tx); if (!r?.ok) return;
    await this.refreshTrash(); this.choiceNotice(`Deleted ${name}.`, [['Undo', () => this.undoLast()]], 10000);
  },
  // one Delete for every type
  async deleteAny(id) {
    const n = this.nameOf(id);
    if (n === 'Task') return this.deleteTask(id);
    if (n === 'Meeting') return this.deleteMeeting(id);
    if (n === 'Person') return this.deletePerson(id);
    if (this.store.schema.implements(n, 'IContainer')) return this.deleteContainer(id);
    if (n) return this.deleteSimple(id);
    if (this.pageKeyOf(id)) new Notice('Not done: the fixed pages cannot be deleted.');
  },
  // ---------- knowledge (step 8) ----------
  // RelatedTo (step 9): pickRelated is in TaskModel; knowledge "Related to…" (KnowledgeFor)
  pickKnowledgeFor(id) {
    const cur = new Set(this.store.targets('KnowledgeFor', id));
    new MultiPickModal(this, `${this.titleOf(id)} is related to…`, this.containers(['Project', 'Area']), cur, async picked => {
      const tx = new Tx(this, `Knowledge related to: ${this.titleOf(id)}`);
      for (const h of cur) if (!picked.has(h)) tx.detach('KnowledgeFor', id, h);
      for (const h of picked) if (!cur.has(h)) tx.attach('KnowledgeFor', id, h);
      await this.runOrShow(tx);
    }).open();
  },
  // ---------- Undo / Redo (step 4) ----------
  async undoLast() { const e = TxRunner.lastUndoable(this); if (!e) { new Notice('Nothing to undo.'); return false; } const ok = await TxRunner.undoEntry(this, e, 'undo'); if (ok) new Notice(`Undone: ${e.title}`); return ok; },
  async redoLast() { const e = TxRunner.lastRedoable(this); if (!e) { new Notice('Nothing to redo.'); return false; } const ok = await TxRunner.undoEntry(this, e, 'redo'); if (ok) new Notice(`Redone: ${e.title.replace(/^Undo: /, '')}`); return ok; },
  async undoEntryById(hid) { const e = this.journal.history.find(x => x.id === hid); if (!e) return false; const ok = await TxRunner.undoEntry(this, e, e.kind === 'undo' ? 'redo' : 'undo'); if (ok) new Notice(`${e.kind === 'undo' ? 'Redone' : 'Undone'}: ${e.title.replace(/^Undo: /, '')}`); return ok; },
};
