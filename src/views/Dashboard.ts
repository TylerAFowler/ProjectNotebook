// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Notice } from 'obsidian';
import { TextDialog } from '../dialogs/TextDialog';
import { LogForm } from '../forms/LogForm';
import { TaskForm } from '../forms/TaskForm';
import type ProjectNotebook from '../ProjectNotebook';
import type { ObjectName } from '../schema/schema-types';
import { KNOWLEDGE_LABEL, KNOWLEDGE, TYPE_LABEL, IN_DATABASE, NOT_IN_PROTOTYPE } from '../shared/constants';
import { today } from '../shared/dates';
import { capitalize } from '../shared/util';
import type { Block } from './Block';
import { drawPropErrors, linksTo, addButton, archiveSplit, projectRow, emptyHint, drawTable, archiveSwitch, linkTo, formatDate, readValue, meetingGroups, shortDate, drawValue } from './draw';
import type { Row, DrawnValue } from './draw';


// ---------- the object pages ----------
export function Dashboard(block: Block) {
  const plugin = block.plugin, id = block.id, name = plugin.nameOf(id);
  if (!name) {
    const out = plugin.store.outsideName(id); // a type outside the SQLite prototype: not read, not drawn
    if (out) block.root.createDiv({ cls: 'pn-empty pn-not-in-prototype', text: `${capitalize(TYPE_LABEL[out] || out)}: ${NOT_IN_PROTOTYPE}` });
    else block.root.createDiv({ cls: 'pn-err', text: 'This block belongs on a Project Notebook note.' });
    return;
  }
  // property errors first (never dismissed)
  block.part(null, () => { const es = plugin.propErrors(id); return es.length ? es : null; }, (es, el) => drawPropErrors(plugin, id, es, el), { className: 'pn-errbar', always: true });
  // the line under the title: where it is, the facts, the actions (every type)
  block.part(null, () => factsSpecification(plugin, id), (s, el) => drawFacts(plugin, id, s, el), { className: 'pn-facts' });
  if (name === 'Task') { block.list('Subtasks', { list: 'subtasks' }); logPart(block, id); return; }
  // round 4, phase 4: a log entry's page is its facts line (its task, date, type) above its text
  if (name === 'LogEntry') return;
  if (name === 'Project') {
    block.part(null, () => projectTop(plugin, id), (s, el) => drawProjectTop(plugin, id, s, el), { className: 'pn-nextbox' });
    block.list('Tasks', { list: 'home' });
    meetingsPart(block, id); knowledgePart(block, id);
    block.part('People', () => ({ inv: plugin.store.targets('ProjectPerson', id), rel: plugin.relatedPeople(id) }), (s, el) => { const a = el.createDiv(); a.createSpan({ cls: 'pn-k', text: 'Involved: ' }); linksTo(plugin, a, s.inv, 'nobody yet'); addButton(a, '+ Add person', () => plugin.pickPeople(id)); const b = el.createDiv(); b.createSpan({ cls: 'pn-k', text: 'Related: ' }); linksTo(plugin, b, s.rel, 'nobody'); });
    block.list('Related work', { list: 'related', show: 'open' }, { hideEmpty: true });
    return;
  }
  if (name === 'Area') {
    // its projects, and the projects that name it as a related area, marked "related"
    block.part('Projects', () => { const own = plugin.projectsIn(id, true), rel = plugin.relatedProjectsIn(id).filter(p => !own.includes(p)), a = archiveSplit(block, 'projects', [...own, ...rel]); return { a, rows: a.ids.map(p => projectRow(plugin, p, id, rel.includes(p))) }; }, (s, el, part) => { if (!s.rows.length) emptyHint(plugin, el, 'No projects in this area yet.', '+ New project', () => plugin.openNewForm('Project', { areas: [id] })); else drawTable(plugin, el, ['Project', 'How', 'Also in', 'Next action', 'Open tasks', 'Next due'], s.rows, part); archiveSwitch(block, 'projects', el, s.a); addButton(el, '+ New project', () => plugin.openNewForm('Project', { areas: [id] }), 'pn-add'); });
    block.list('Routine work', { list: 'home' });
    meetingsPart(block, id); knowledgePart(block, id);
    block.list('Related work', { list: 'related', show: 'open' }, { hideEmpty: true });
    return;
  }
  if (name === 'Meeting') {
    block.part('Attendance', () => ({ rows: plugin.attendance(id).map((a): [string, string, string] => [a.person, plugin.label(a.person), a.status]), locked: plugin.isMeetingLocked(id) }), (s, el) => {
      const tb = el.createEl('table', { cls: 'pn-ntable' });
      for (const [pid, , st] of s.rows) {
        const tr = tb.createEl('tr'); linkTo(plugin, tr.createEl('td'), pid); tr.createEl('td', { text: st });
        const td = tr.createEl('td');
        if (st !== 'absent') addButton(td, 'Mark absent', () => plugin.setAttendance(id, pid, 'absent'), 'pn-tbtn'); else addButton(td, 'Was there', () => plugin.setAttendance(id, pid, 'invited'), 'pn-tbtn');
        addButton(td, 'Remove', () => plugin.setAttendance(id, pid, 'remove'), 'pn-tbtn');
      }
      if (!s.rows.length) el.createDiv({ cls: 'pn-empty', text: 'Nobody invited yet.' });
      const row = el.createDiv({ cls: 'pn-btnrow' });
      addButton(row, '+ Invite', () => plugin.pickPerson(`Invite to ${plugin.titleOf(id)}`, pid => plugin.setAttendance(id, pid, 'invited')));
      addButton(row, '+ Add someone who came (extra)', () => plugin.pickPerson(`Who came to ${plugin.titleOf(id)} without an invitation?`, pid => plugin.setAttendance(id, pid, 'extra')));
      if (s.locked && plugin.text(id, 'date')) row.createSpan({ cls: 'pn-sub', text: ` The record opens on ${formatDate(plugin.text(id, 'date'))}.` });
    });
    block.list('Action items', { list: 'meeting', show: 'all' });
    return;
  }
  if (name === 'Person') {
    block.list('Open tasks they own', { list: 'personOwns', show: 'open' });
    block.list('Tasks to tell them about', { list: 'personNotify', show: 'open' }, { hideEmpty: true });
    if (!inPrototype('Meeting')) notInPrototype(block, 'Meetings'); else block.part('Meetings', () => { const all = plugin.byDateDesc(plugin.store.sources('Attendance', id).filter(m => plugin.attended(m).includes(id))), a = archiveSplit(block, 'meetings', all), ms = a.ids.slice(0, 20); return all.length ? { a, rows: ms.map(m => ({ id: m, cells: [readValue(plugin, m, 'date', formatDate), { id: m }] })) } : null; }, (s, el, part) => { if (s.rows.length) drawTable(plugin, el, ['Date', 'Meeting'], s.rows, part); archiveSwitch(block, 'meetings', el, s.a); });
    block.part('Projects', () => { const inv = plugin.store.sources('ProjectPerson', id), seen = new Set<string>(); for (const t of plugin.tasks()) if (!plugin.isDone(t) && (plugin.ownersOf(t).includes(id) || plugin.notifyOf(t).includes(id))) for (const h of plugin.containersOf(t)) seen.add(h); const all = plugin.byTitle([...new Set([...inv, ...seen])].filter(h => plugin.nameOf(h) === 'Project')), a = archiveSplit(block, 'projects', all); return all.length ? { a, rows: a.ids.map((p): Row => ({ id: p, cells: [{ id: p }, inv.includes(p) ? 'involved' : 'seen through tasks'] })) } : null; }, (s, el, part) => { if (s.rows.length) drawTable(plugin, el, ['Project', 'How'], s.rows, part); archiveSwitch(block, 'projects', el, s.a); });
    return;
  }
  // knowledge items: the facts line is all
}
// round 4, phase 4 (decision 13, #238): a task's log entries, drawn by the plugin (nothing in the task's text): newest
// first, each with its date, type, title and the first lines of its text (option A: shown, not edited here); a click
// opens the entry in its own note
const LOG_LINES = 3;
function logPart(block: Block, task: string) {
  const plugin = block.plugin;
  block.part('Log', () => ({ arch: plugin.archived(task), rows: plugin.logEntriesOf(task).map(e => { const t = plugin.logEntryText(e).split('\n'), lines = t.slice(0, LOG_LINES); return { id: e, date: plugin.text(e, 'date') || '', kind: plugin.text(e, 'kind') || '', title: plugin.titleOf(e), lines, more: t.length > LOG_LINES }; }) }), (s, el, part) => {
    if (!s.rows.length) el.createDiv({ cls: 'pn-empty', text: 'No progress notes yet.' });
    const list = el.createDiv({ cls: 'pn-log' });
    for (const r of s.rows) {
      const row = list.createDiv({ cls: 'pn-log-entry', attr: { 'data-id': r.id } }); part.shown.add(r.id);
      const head = row.createDiv({ cls: 'pn-log-head' });
      head.createSpan({ cls: 'pn-log-date', text: r.date ? shortDate(r.date) + ' ' + r.date.slice(0, 4) : '—' });
      head.createSpan({ cls: 'pn-tag pn-log-kind', text: r.kind || '—' });
      linkTo(plugin, head, r.id, r.title, 'pn-log-title');
      if (r.lines.some(l => l.trim())) { const tx = row.createDiv({ cls: 'pn-log-text' }); tx.setText(r.lines.join('\n') + (r.more ? '\n…' : '')); }
      row.onclick = e => { if ((e.target as HTMLElement).closest('a')) return; void plugin.openId(r.id, e.ctrlKey || e.metaKey); };
    }
    if (!s.arch) addButton(el, '+ Add progress note', () => new LogForm(plugin, task).open(), 'pn-add pn-log-add');
  }, { className: 'pn-logpart' });
}
// a part for a type outside the SQLite prototype (PLAN, SQLite prototype, decision 3)
export const inPrototype = (name: string) => IN_DATABASE.includes(name);
export function notInPrototype(block: Block, heading: string | null) { block.part(heading, () => ({ out: true }), (s, el) => { el.createDiv({ cls: 'pn-empty pn-not-in-prototype', text: `${heading ?? 'This page'}: ${NOT_IN_PROTOTYPE}` }); }); }
function meetingsPart(block: Block, host: string) {
  const plugin = block.plugin;
  if (!inPrototype('Meeting')) { notInPrototype(block, 'Meetings'); return; }
  block.part('Meetings', () => { const a = archiveSplit(block, 'meetings', plugin.meetingsOf(host)), ms = a.ids, now = today(), g = meetingGroups(plugin, ms, now); return { a, up: g.up, past: g.past.slice(0, 10), more: Math.max(0, g.past.length - 10), bad: g.bad }; }, (s, el, part) => {
    const row = (m: string): Row => ({ id: m, cells: [readValue(plugin, m, 'date', formatDate), { id: m }, String(plugin.store.sources('TaskFromMeeting', m).filter(t => !plugin.isDone(t)).length || '')] });
    if (!s.up.length && !s.past.length && !s.bad.length) emptyHint(plugin, el, 'No meetings yet.', '+ New meeting', () => plugin.openNewForm('Meeting', { homes: [host] }));
    if (s.up.length) { el.createDiv({ cls: 'pn-ngroup', text: 'Coming up' }); drawTable(plugin, el, ['Date', 'Meeting', 'Open action items'], s.up.map(row), part); }
    if (s.past.length) { el.createDiv({ cls: 'pn-ngroup', text: 'Past' }); drawTable(plugin, el, ['Date', 'Meeting', 'Open action items'], s.past.map(row), part); if (s.more) el.createDiv({ cls: 'pn-sub', text: `and ${s.more} older (Meetings page)` }); }
    if (s.bad.length) { el.createDiv({ cls: 'pn-ngroup', text: "Date can't be read" }); drawTable(plugin, el, ['Date', 'Meeting', 'Open action items'], s.bad.map(row), part); }
    archiveSwitch(block, 'meetings', el, s.a);
    if (s.up.length || s.past.length || s.bad.length) addButton(el, '+ New meeting', () => plugin.openNewForm('Meeting', { homes: [host] }), 'pn-add');
  });
}
function knowledgePart(block: Block, host: string) {
  const plugin = block.plugin;
  if (!KNOWLEDGE.some(inPrototype)) { notInPrototype(block, 'Knowledge'); return; }
  block.part('Knowledge', () => { const k = plugin.knowledgeOf(host), a = archiveSplit(block, 'knowledge', k.items), r = archiveSplit(block, 'knowledge', k.related); return { a: { hidden: a.hidden + r.hidden, show: a.show }, items: a.ids, rel: r.ids }; }, (s, el, part) => {
    if (!s.items.length && !s.rel.length) emptyHint(plugin, el, 'No knowledge yet.');
    if (s.items.length) { const ul = el.createEl('ul'); for (const i of s.items) { const li = ul.createEl('li'); linkTo(plugin, li, i); li.createSpan({ cls: 'pn-sub', text: ' ' + KNOWLEDGE_LABEL[plugin.nameOf(i)!] }); part.shown.add(i); } }
    if (s.rel.length) { el.createDiv({ cls: 'pn-ngroup', text: 'Related knowledge' }); const ul = el.createEl('ul'); for (const i of s.rel) { const li = ul.createEl('li'); linkTo(plugin, li, i); li.createSpan({ cls: 'pn-sub', text: ' ' + KNOWLEDGE_LABEL[plugin.nameOf(i)!] + ' · related' }); part.shown.add(i); } }
    archiveSwitch(block, 'knowledge', el, s.a);
    addButton(el, '+ Add knowledge', e => plugin.knowledgeMenu(e, { homes: [host] }), 'pn-add');
  });
}
function projectTop(plugin: ProjectNotebook, id: string) { const na = plugin.nextAction(id); return { na: na ? [na.id, plugin.titleOf(na.id), na.picked] as [string, string, boolean] : null, left: readValue(plugin, id, 'left_off'), leftOn: readValue(plugin, id, 'left_off_on', shortDate), arch: plugin.archived(id) }; }
function drawProjectTop(plugin: ProjectNotebook, id: string, s: ReturnType<typeof projectTop>, el: HTMLElement) {
  const a = el.createDiv(); a.createSpan({ cls: 'pn-k', text: 'Next action: ' });
  if (s.na) { linkTo(plugin, a, s.na[0], s.na[1]); a.createSpan({ cls: 'pn-sub', text: s.na[2] ? '  (picked)' : '  (worked out from the order)' }); } else a.appendText('nothing open');
  addButton(a, s.na?.[2] ? 'Change or clear' : 'Pick', () => plugin.pickNextAction(id), 'pn-tbtn');
  const b = el.createDiv(); b.createSpan({ cls: 'pn-k', text: 'Where I left off: ' });
  if (s.left) drawValue(b, s.left); else b.appendText('—'); if (s.leftOn) { const sp = b.createSpan({ cls: 'pn-sub', text: '  (' }); drawValue(sp, s.leftOn); sp.appendText(')'); }
  if (!s.arch && !Array.isArray(s.left)) addButton(b, 'Write', () => new TextDialog(plugin, `Where I left off: ${plugin.titleOf(id)}`, s.left as string, v => plugin.writeLeftOff(id, v)).open(), 'pn-tbtn');
}
// the facts line for every type, plus the actions
interface Facts {
  objectName: ObjectName | null; archived: boolean; ownMark: boolean; holders?: string[]; homes?: string[]; derived?: boolean; ancestors?: string[]; gone?: [string, string];
  owners?: string[]; notify?: string[]; related?: string[]; meeting?: string | null; count?: string; positions?: string; splitOrBlock?: string | null; status?: string;
  due?: DrawnValue; wait?: [string, string] | null; relatedTo?: [string | null, string][]; areas?: string[]; relAreas?: string[]; scope?: DrawnValue; started?: DrawnValue;
  startedSet?: boolean; date?: DrawnValue; time?: DrawnValue; locked?: boolean; you?: boolean; task?: string | null; kind?: DrawnValue; bits?: DrawnValue[]; knowledgeFor?: string[]; url?: DrawnValue; path?: DrawnValue; lastReviewed?: DrawnValue;
}
function factsSpecification(plugin: ProjectNotebook, id: string) {
  const n = plugin.nameOf(id), s: Facts = { objectName: n, archived: plugin.archived(id), ownMark: plugin.ownMark(id) };
  if (s.archived && !s.ownMark) s.holders = plugin.parentsOf(id);
  if (n === 'Task') {
    const homes = plugin.containersOf(id), pe = plugin.store.outEdges('SubtaskOf', id)[0];
    s.homes = homes; s.derived = !plugin.parentOf(id) && !plugin.store.targets('TaskIn', id).length && homes.length > 0; s.ancestors = plugin.ancestors(id).reverse();
    if (pe && !plugin.exists(pe.to)) s.gone = [pe.to!, plugin.titleOf(pe.to!, pe.text)];
    s.owners = plugin.ownersOf(id); s.notify = plugin.notifyOf(id); s.related = plugin.store.targets('RelatedTo', id);
    s.meeting = plugin.store.target('TaskFromMeeting', id); const c = plugin.counts(id); s.count = c.total ? `${c.done}/${c.total} subtasks done` : '';
    const pos = plugin.positions(id); s.positions = pos.map(x => `step ${x.step} of ${x.total}${pos.length > 1 ? ' in ' + plugin.titleOf(x.owner) : ''}`).join(' · ');
    s.splitOrBlock = plugin.splitOrBlock(id); s.status = !plugin.doneKnown(id) ? `⚠ done: ${plugin.shown(id, 'done')}` : plugin.bad(id, 'status') ? `⚠ ${plugin.shown(id, 'status')}` : plugin.isDone(id) ? (plugin.text(id, 'status') === 'cancelled' ? 'cancelled' : 'done') : plugin.text(id, 'status') || 'open';
    s.due = readValue(plugin, id, 'due', formatDate); s.wait = plugin.waitLabel(id); s.relatedTo = plugin.store.outEdges('RelatedTo', id).filter(e => !plugin.exists(e.to)).map(e => [e.to, e.text]);
  } else if (n === 'Project') { s.areas = plugin.areasOf(id); s.relAreas = plugin.relatedAreasOf(id); s.scope = plugin.bad(id, 'scope') ? [plugin.shown(id, 'scope'), true] : plugin.text(id, 'scope') || 'work'; s.startedSet = !!plugin.text(id, 'started') || plugin.bad(id, 'started'); s.started = s.startedSet ? readValue(plugin, id, 'started', formatDate) : plugin.bad(id, 'created') ? '' : formatDate((plugin.text(id, 'created') || '').slice(0, 10)); }
  else if (n === 'Meeting') { s.date = readValue(plugin, id, 'date', formatDate); s.time = readValue(plugin, id, 'time'); s.homes = plugin.ownParentsOf(id); s.related = plugin.store.targets('RelatedTo', id); s.locked = plugin.isMeetingLocked(id) && !plugin.bad(id, 'date'); }
  else if (n === 'LogEntry') { s.task = plugin.store.target('LogEntryOf', id); s.date = readValue(plugin, id, 'date', formatDate); s.kind = readValue(plugin, id, 'kind'); }
  else if (n === 'Person') { s.you = plugin.isYou(id); s.bits = ['role', 'org', 'email', 'phone'].map(k => readValue(plugin, id, k)).filter(v => v !== ''); }
  else if ((KNOWLEDGE as readonly unknown[]).includes(n)) { s.homes = plugin.ownParentsOf(id); s.knowledgeFor = plugin.store.targets('KnowledgeFor', id); s.url = readValue(plugin, id, 'url'); s.path = readValue(plugin, id, 'path'); s.lastReviewed = readValue(plugin, id, 'last_reviewed', formatDate); }
  return s;
}
function drawFacts(plugin: ProjectNotebook, id: string, s: Facts, box: HTMLElement) {
  const n = s.objectName, line = box.createDiv({ cls: 'pn-crumbs' }), meta = box.createDiv({ cls: 'pn-pagemeta' });
  const bit = (label: string | null, fn: (sp: HTMLSpanElement) => void) => { const sp = meta.createSpan({ cls: 'pn-bit' }); if (label) sp.createSpan({ cls: 'pn-k', text: label + ' ' }); fn(sp); };
  line.createSpan({ cls: 'pn-type', text: capitalize(TYPE_LABEL[n!]!) });
  if (s.archived) { const t = line.createSpan({ cls: 'pn-tag is-archived', text: 'archived' }); if (s.holders) t.setAttr('title', `Archived because ${s.holders.map(h => plugin.titleOf(h)).join(', ')} ${s.holders.length === 1 ? 'is' : 'are'} archived`); }
  if (n === 'Task') {
    if (s.homes!.length) { line.appendText(' in '); s.homes!.forEach((h, i) => { if (i) line.appendText(', '); linkTo(plugin, line, h); }); if (s.derived) line.createSpan({ cls: 'pn-sub', text: ' (from the meeting)' }); }
    for (const a of s.ancestors!) { line.appendText(' › '); linkTo(plugin, line, a); }
    if (s.gone) { line.appendText(' › '); linkTo(plugin, line, s.gone[0], s.gone[1]); }
    if (!s.homes!.length && !s.gone) line.createSpan({ cls: 'pn-sub', text: ' · no project or area (Warnings)' });
    bit('Status:', sp => sp.appendText(s.status!)); bit('Owners:', sp => linksTo(plugin, sp, s.owners!, 'nobody'));
    if (s.notify!.length) bit('Notify when done:', sp => linksTo(plugin, sp, s.notify!));
    if (s.meeting) bit('From:', sp => linkTo(plugin, sp, s.meeting));
    if (s.related!.length || s.relatedTo!.length) bit('Related to:', sp => { linksTo(plugin, sp, s.related!, ''); for (const [x, t] of s.relatedTo!) { sp.appendText(' '); linkTo(plugin, sp, x, t); } });
    if (s.due) bit('Due:', sp => drawValue(sp, s.due!));
    if (s.splitOrBlock) bit(null, sp => sp.appendText(s.splitOrBlock === 'block' ? 'blocks the parent' : 'split of the work'));
    if (s.wait) bit(null, sp => sp.createSpan({ cls: 'pn-tag ' + (s.wait![0] === 'blocked by' ? 'is-blocked' : 'is-wait'), text: s.wait!.join(' ') }));
    if (s.count) bit(null, sp => sp.appendText(s.count!)); if (s.positions) bit(null, sp => sp.appendText(s.positions!));
  }
  if (n === 'Project') { bit('Areas:', sp => linksTo(plugin, sp, s.areas!, 'none')); if (s.relAreas!.length) bit('Related areas:', sp => linksTo(plugin, sp, s.relAreas!)); bit('Scope:', sp => drawValue(sp, s.scope!)); bit('Started:', sp => { drawValue(sp, s.started!); if (!s.startedSet) sp.appendText(' (created)'); }); }
  if (n === 'Meeting') { bit(null, sp => { drawValue(sp, s.date!); if (s.time) { sp.appendText(' '); drawValue(sp, s.time); } }); bit('In:', sp => linksTo(plugin, sp, s.homes!, 'no project or area')); if (s.related!.length) bit('Related to:', sp => linksTo(plugin, sp, s.related!)); bit(null, sp => sp.appendText(s.locked ? 'planned (record opens on the day)' : 'held')); }
  if (n === 'LogEntry') { line.appendText(' of '); if (s.task) linkTo(plugin, line, s.task); else line.createSpan({ cls: 'pn-sub', text: 'no task' }); bit('Date:', sp => drawValue(sp, s.date!)); bit('Type:', sp => drawValue(sp, s.kind!)); }
  if (n === 'Person') { if (s.you) bit(null, sp => sp.createSpan({ cls: 'pn-tag', text: 'You' })); if (s.bits!.length) bit(null, sp => s.bits!.forEach((b, i) => { if (i) sp.appendText(' · '); drawValue(sp, b); })); }
  if ((KNOWLEDGE as readonly unknown[]).includes(n)) {
    bit('In:', sp => linksTo(plugin, sp, s.homes!, 'no project or area'));
    if (s.knowledgeFor!.length) bit('Related to:', sp => linksTo(plugin, sp, s.knowledgeFor!));
    const url = s.url, path = s.path;
    if (Array.isArray(url)) bit(null, sp => drawValue(sp, url)); else if (url) bit(null, sp => { const a = sp.createEl('a', { cls: 'external-link', text: url, href: url }); a.target = '_blank'; });
    if (Array.isArray(path)) bit('Path:', sp => drawValue(sp, path)); else if (path) bit('Path:', sp => { sp.createEl('code', { text: path }); addButton(sp, 'Copy', async () => { await navigator.clipboard.writeText(path); new Notice('Path copied'); }, 'pn-tbtn'); });
    if (s.lastReviewed) bit('Last reviewed:', sp => drawValue(sp, s.lastReviewed!));
  }
  // archived: read-only for our actions, so no Edit or progress note; Restore instead. Making new things inside it and
  // links stay (links to archived things are free; a new part is archived at once)
  const act = box.createDiv({ cls: 'pn-pageacts' });
  if (s.archived) addButton(act, 'Restore…', () => plugin.restore(id), 'mod-cta'); else addButton(act, '✎ Edit', () => plugin.openEdit(id));
  if (n === 'Task') { addButton(act, '+ Subtask', () => new TaskForm(plugin, { parent: id }).open()); if (!s.archived) addButton(act, 'Progress note', () => new LogForm(plugin, id).open()); addButton(act, 'Move under…', () => plugin.pickParent(id)); addButton(act, 'Related to…', () => plugin.pickRelated(id)); }
  if (n === 'Project' || n === 'Area') { addButton(act, '+ Task', () => new TaskForm(plugin, { homes: [id] }).open()); addButton(act, '+ Meeting', () => plugin.openNewForm('Meeting', { homes: [id] })); if (n === 'Area') addButton(act, '+ Project', () => plugin.openNewForm('Project', { areas: [id] })); addButton(act, '+ Knowledge', e => plugin.knowledgeMenu(e, { homes: [id] })); }
  if (n === 'Meeting') addButton(act, '+ Action item', () => new TaskForm(plugin, { meeting: id }).open());
  if (n === 'Person' && !s.you) addButton(act, '+ Task for them', () => new TaskForm(plugin, { owners: [id] }).open());
  if ((KNOWLEDGE as readonly unknown[]).includes(n)) addButton(act, 'Related to…', () => plugin.pickKnowledgeFor(id));
  addButton(act, '⋯', e => plugin.objectMenu(id, e));
}
