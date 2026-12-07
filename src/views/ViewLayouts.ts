// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Notice } from 'obsidian';
import { TextPrompt } from '../dialogs/TextPrompt';
import { LogModal } from '../forms/LogModal';
import { TaskForm } from '../forms/TaskForm';
import type ProjectNotebook from '../ProjectNotebook';
import type { ObjectName } from '../schema-types';
import { KNOWLEDGE_LABEL, KNOWLEDGE, TYPE_LABEL } from '../shared/constants';
import { today } from '../shared/dates';
import { cap } from '../shared/util';
import type { Block } from './Block';
import { drawPropErrors, linksTo, btn, archSplit, projectRow, emptyHint, drawTable, archSwitch, linkTo, fmtDate, valOf, meetingGroups, shortDate, drawVal } from './draw';
import type { Row, Val } from './draw';

type PN = ProjectNotebook;

// ---------- the object pages ----------
export function ViewLayouts(B: Block) {
  const P = B.P, id = B.id, name = P.nameOf(id);
  if (!name) { B.root.createDiv({ cls: 'pn-err', text: 'This block belongs on a Project Notebook note.' }); return; }
  // property errors first (never dismissed)
  B.part(null, () => { const es = P.propErrors(id); return es.length ? es : null; }, (es, el) => drawPropErrors(P, id, es, el), { cls: 'pn-errbar', always: true });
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
    // its projects, and the projects that name it as a related area, marked "related"
    B.part('Projects', () => { const own = P.projectsIn(id, true), rel = P.relatedProjectsIn(id).filter(p => !own.includes(p)), a = archSplit(B, 'projects', [...own, ...rel]); return { a, rows: a.ids.map(p => projectRow(P, p, id, rel.includes(p))) }; }, (s, el, part) => { if (!s.rows.length) emptyHint(P, el, 'No projects in this area yet.', '+ New project', () => P.openNewForm('Project', { areas: [id] })); else drawTable(P, el, ['Project', 'How', 'Also in', 'Next action', 'Open tasks', 'Next due'], s.rows, part); archSwitch(B, 'projects', el, s.a); btn(el, '+ New project', () => P.openNewForm('Project', { areas: [id] }), 'pn-add'); });
    B.list('Routine work', { list: 'home' });
    meetingsPart(B, id); knowledgePart(B, id);
    B.list('Related work', { list: 'related', show: 'open' }, { hideEmpty: true });
    return;
  }
  if (name === 'Meeting') {
    B.part('Attendance', () => ({ rows: P.attendance(id).map((a): [string, string, string] => [a.person, P.label(a.person), a.status]), locked: P.isMeetingLocked(id) }), (s, el) => {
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
      if (s.locked && P.str(id, 'date')) row.createSpan({ cls: 'pn-sub', text: ` The record opens on ${fmtDate(P.str(id, 'date'))}.` });
    });
    B.list('Action items', { list: 'meeting', show: 'all' });
    return;
  }
  if (name === 'Person') {
    B.list('Open tasks they own', { list: 'personOwns', show: 'open' });
    B.list('Tasks to tell them about', { list: 'personNotify', show: 'open' }, { hideEmpty: true });
    B.part('Meetings', () => { const all = P.byDateDesc(P.store.sources('Attendance', id).filter(m => P.attended(m).includes(id))), a = archSplit(B, 'meetings', all), ms = a.ids.slice(0, 20); return all.length ? { a, rows: ms.map(m => ({ id: m, cells: [valOf(P, m, 'date', fmtDate), { id: m }] })) } : null; }, (s, el, part) => { if (s.rows.length) drawTable(P, el, ['Date', 'Meeting'], s.rows, part); archSwitch(B, 'meetings', el, s.a); });
    B.part('Projects', () => { const inv = P.store.sources('ProjectPerson', id), seen = new Set<string>(); for (const t of P.tasks()) if (!P.isDone(t) && (P.ownersOf(t).includes(id) || P.notifyOf(t).includes(id))) for (const h of P.containersOf(t)) seen.add(h); const all = P.byTitle([...new Set([...inv, ...seen])].filter(h => P.nameOf(h) === 'Project')), a = archSplit(B, 'projects', all); return all.length ? { a, rows: a.ids.map((p): Row => ({ id: p, cells: [{ id: p }, inv.includes(p) ? 'involved' : 'seen through tasks'] })) } : null; }, (s, el, part) => { if (s.rows.length) drawTable(P, el, ['Project', 'How'], s.rows, part); archSwitch(B, 'projects', el, s.a); });
    return;
  }
  // knowledge items: the facts line is all
}
function meetingsPart(B: Block, host: string) {
  const P = B.P;
  B.part('Meetings', () => { const a = archSplit(B, 'meetings', P.meetingsOf(host)), ms = a.ids, now = today(), g = meetingGroups(P, ms, now); return { a, up: g.up, past: g.past.slice(0, 10), more: Math.max(0, g.past.length - 10), bad: g.bad }; }, (s, el, part) => {
    const row = (m: string): Row => ({ id: m, cells: [valOf(P, m, 'date', fmtDate), { id: m }, String(P.store.sources('TaskFromMeeting', m).filter(t => !P.isDone(t)).length || '')] });
    if (!s.up.length && !s.past.length && !s.bad.length) emptyHint(P, el, 'No meetings yet.', '+ New meeting', () => P.openNewForm('Meeting', { homes: [host] }));
    if (s.up.length) { el.createDiv({ cls: 'pn-ngroup', text: 'Coming up' }); drawTable(P, el, ['Date', 'Meeting', 'Open action items'], s.up.map(row), part); }
    if (s.past.length) { el.createDiv({ cls: 'pn-ngroup', text: 'Past' }); drawTable(P, el, ['Date', 'Meeting', 'Open action items'], s.past.map(row), part); if (s.more) el.createDiv({ cls: 'pn-sub', text: `and ${s.more} older (Meetings page)` }); }
    if (s.bad.length) { el.createDiv({ cls: 'pn-ngroup', text: "Date can't be read" }); drawTable(P, el, ['Date', 'Meeting', 'Open action items'], s.bad.map(row), part); }
    archSwitch(B, 'meetings', el, s.a);
    if (s.up.length || s.past.length || s.bad.length) btn(el, '+ New meeting', () => P.openNewForm('Meeting', { homes: [host] }), 'pn-add');
  });
}
function knowledgePart(B: Block, host: string) {
  const P = B.P;
  B.part('Knowledge', () => { const k = P.knowledgeOf(host), a = archSplit(B, 'knowledge', k.items), r = archSplit(B, 'knowledge', k.related); return { a: { hidden: a.hidden + r.hidden, show: a.show }, items: a.ids, rel: r.ids }; }, (s, el, part) => {
    if (!s.items.length && !s.rel.length) emptyHint(P, el, 'No knowledge yet.');
    if (s.items.length) { const ul = el.createEl('ul'); for (const i of s.items) { const li = ul.createEl('li'); linkTo(P, li, i); li.createSpan({ cls: 'pn-sub', text: ' ' + KNOWLEDGE_LABEL[P.nameOf(i)!] }); part.shown.add(i); } }
    if (s.rel.length) { el.createDiv({ cls: 'pn-ngroup', text: 'Related knowledge' }); const ul = el.createEl('ul'); for (const i of s.rel) { const li = ul.createEl('li'); linkTo(P, li, i); li.createSpan({ cls: 'pn-sub', text: ' ' + KNOWLEDGE_LABEL[P.nameOf(i)!] + ' · related' }); part.shown.add(i); } }
    archSwitch(B, 'knowledge', el, s.a);
    btn(el, '+ Add knowledge', e => P.knowledgeMenu(e, { homes: [host] }), 'pn-add');
  });
}
function projectTop(P: PN, id: string) { const na = P.nextAction(id); return { na: na ? [na.id, P.titleOf(na.id), na.picked] as [string, string, boolean] : null, left: valOf(P, id, 'left_off'), leftOn: valOf(P, id, 'left_off_on', shortDate), arch: P.archived(id) }; }
function drawProjectTop(P: PN, id: string, s: ReturnType<typeof projectTop>, el: HTMLElement) {
  const a = el.createDiv(); a.createSpan({ cls: 'pn-k', text: 'Next action: ' });
  if (s.na) { linkTo(P, a, s.na[0], s.na[1]); a.createSpan({ cls: 'pn-sub', text: s.na[2] ? '  (picked)' : '  (worked out from the order)' }); } else a.appendText('nothing open');
  btn(a, s.na?.[2] ? 'Change or clear' : 'Pick', () => P.pickNextAction(id), 'pn-tbtn');
  const b = el.createDiv(); b.createSpan({ cls: 'pn-k', text: 'Where I left off: ' });
  if (s.left) drawVal(b, s.left); else b.appendText('—'); if (s.leftOn) { const sp = b.createSpan({ cls: 'pn-sub', text: '  (' }); drawVal(sp, s.leftOn); sp.appendText(')'); }
  if (!s.arch && !Array.isArray(s.left)) btn(b, 'Write', () => new TextPrompt(P, `Where I left off: ${P.titleOf(id)}`, s.left as string, v => P.writeLeftOff(id, v)).open(), 'pn-tbtn');
}
// the facts line for every type, plus the actions
interface Facts {
  n: ObjectName | null; arch: boolean; own: boolean; holders?: string[]; homes?: string[]; derived?: boolean; anc?: string[]; gone?: [string, string];
  owners?: string[]; notify?: string[]; related?: string[]; meeting?: string | null; count?: string; pos?: string; sb?: string | null; status?: string;
  due?: Val; wait?: [string, string] | null; rel?: [string | null, string][]; areas?: string[]; relAreas?: string[]; scope?: Val; started?: Val;
  startedSet?: boolean; date?: Val; time?: Val; locked?: boolean; you?: boolean; bits?: Val[]; for?: string[]; url?: Val; path?: Val; rev?: Val;
}
function factsSpec(P: PN, id: string) {
  const n = P.nameOf(id), s: Facts = { n, arch: P.archived(id), own: P.ownMark(id) };
  if (s.arch && !s.own) s.holders = P.parentsOf(id);
  if (n === 'Task') {
    const homes = P.containersOf(id), pe = P.store.outEdges('SubtaskOf', id)[0];
    s.homes = homes; s.derived = !P.parentOf(id) && !P.store.targets('TaskIn', id).length && homes.length > 0; s.anc = P.ancestors(id).reverse();
    if (pe && !P.exists(pe.to)) s.gone = [pe.to!, P.titleOf(pe.to!, pe.text)];
    s.owners = P.ownersOf(id); s.notify = P.notifyOf(id); s.related = P.store.targets('RelatedTo', id);
    s.meeting = P.store.target('TaskFromMeeting', id); const c = P.counts(id); s.count = c.total ? `${c.done}/${c.total} subtasks done` : '';
    const pos = P.positions(id); s.pos = pos.map(x => `step ${x.n} of ${x.of}${pos.length > 1 ? ' in ' + P.titleOf(x.owner) : ''}`).join(' · ');
    s.sb = P.splitOrBlock(id); s.status = !P.doneKnown(id) ? `⚠ done: ${P.shown(id, 'done')}` : P.bad(id, 'status') ? `⚠ ${P.shown(id, 'status')}` : P.isDone(id) ? (P.str(id, 'status') === 'cancelled' ? 'cancelled' : 'done') : P.str(id, 'status') || 'open';
    s.due = valOf(P, id, 'due', fmtDate); s.wait = P.waitLabel(id); s.rel = P.store.outEdges('RelatedTo', id).filter(e => !P.exists(e.to)).map(e => [e.to, e.text]);
  } else if (n === 'Project') { s.areas = P.areasOf(id); s.relAreas = P.relatedAreasOf(id); s.scope = P.bad(id, 'scope') ? [P.shown(id, 'scope'), true] : P.str(id, 'scope') || 'work'; s.startedSet = !!P.str(id, 'started') || P.bad(id, 'started'); s.started = s.startedSet ? valOf(P, id, 'started', fmtDate) : P.bad(id, 'created') ? '' : fmtDate((P.str(id, 'created') || '').slice(0, 10)); }
  else if (n === 'Meeting') { s.date = valOf(P, id, 'date', fmtDate); s.time = valOf(P, id, 'time'); s.homes = P.ownParentsOf(id); s.related = P.store.targets('RelatedTo', id); s.locked = P.isMeetingLocked(id) && !P.bad(id, 'date'); }
  else if (n === 'Person') { s.you = P.isYou(id); s.bits = ['role', 'org', 'email', 'phone'].map(k => valOf(P, id, k)).filter(v => v !== ''); }
  else if ((KNOWLEDGE as readonly unknown[]).includes(n)) { s.homes = P.ownParentsOf(id); s.for = P.store.targets('KnowledgeFor', id); s.url = valOf(P, id, 'url'); s.path = valOf(P, id, 'path'); s.rev = valOf(P, id, 'last_reviewed', fmtDate); }
  return s;
}
function drawFacts(P: PN, id: string, s: Facts, box: HTMLElement) {
  const n = s.n, line = box.createDiv({ cls: 'pn-crumbs' }), meta = box.createDiv({ cls: 'pn-pagemeta' });
  const bit = (label: string | null, fn: (sp: HTMLSpanElement) => void) => { const sp = meta.createSpan({ cls: 'pn-bit' }); if (label) sp.createSpan({ cls: 'pn-k', text: label + ' ' }); fn(sp); };
  line.createSpan({ cls: 'pn-type', text: cap(TYPE_LABEL[n!]!) });
  if (s.arch) { const t = line.createSpan({ cls: 'pn-tag is-archived', text: 'archived' }); if (s.holders) t.setAttr('title', `Archived because ${s.holders.map(h => P.titleOf(h)).join(', ')} ${s.holders.length === 1 ? 'is' : 'are'} archived`); }
  if (n === 'Task') {
    if (s.homes!.length) { line.appendText(' in '); s.homes!.forEach((h, i) => { if (i) line.appendText(', '); linkTo(P, line, h); }); if (s.derived) line.createSpan({ cls: 'pn-sub', text: ' (from the meeting)' }); }
    for (const a of s.anc!) { line.appendText(' › '); linkTo(P, line, a); }
    if (s.gone) { line.appendText(' › '); linkTo(P, line, s.gone[0], s.gone[1]); }
    if (!s.homes!.length && !s.gone) line.createSpan({ cls: 'pn-sub', text: ' · no project or area (Warnings)' });
    bit('Status:', sp => sp.appendText(s.status!)); bit('Owners:', sp => linksTo(P, sp, s.owners!, 'nobody'));
    if (s.notify!.length) bit('Notify when done:', sp => linksTo(P, sp, s.notify!));
    if (s.meeting) bit('From:', sp => linkTo(P, sp, s.meeting));
    if (s.related!.length || s.rel!.length) bit('Related to:', sp => { linksTo(P, sp, s.related!, ''); for (const [x, t] of s.rel!) { sp.appendText(' '); linkTo(P, sp, x, t); } });
    if (s.due) bit('Due:', sp => drawVal(sp, s.due!));
    if (s.sb) bit(null, sp => sp.appendText(s.sb === 'block' ? 'blocks the parent' : 'split of the work'));
    if (s.wait) bit(null, sp => sp.createSpan({ cls: 'pn-tag ' + (s.wait![0] === 'blocked by' ? 'is-blocked' : 'is-wait'), text: s.wait!.join(' ') }));
    if (s.count) bit(null, sp => sp.appendText(s.count!)); if (s.pos) bit(null, sp => sp.appendText(s.pos!));
  }
  if (n === 'Project') { bit('Areas:', sp => linksTo(P, sp, s.areas!, 'none')); if (s.relAreas!.length) bit('Related areas:', sp => linksTo(P, sp, s.relAreas!)); bit('Scope:', sp => drawVal(sp, s.scope!)); bit('Started:', sp => { drawVal(sp, s.started!); if (!s.startedSet) sp.appendText(' (created)'); }); }
  if (n === 'Meeting') { bit(null, sp => { drawVal(sp, s.date!); if (s.time) { sp.appendText(' '); drawVal(sp, s.time); } }); bit('In:', sp => linksTo(P, sp, s.homes!, 'no project or area')); if (s.related!.length) bit('Related to:', sp => linksTo(P, sp, s.related!)); bit(null, sp => sp.appendText(s.locked ? 'planned (record opens on the day)' : 'held')); }
  if (n === 'Person') { if (s.you) bit(null, sp => sp.createSpan({ cls: 'pn-tag', text: 'You' })); if (s.bits!.length) bit(null, sp => s.bits!.forEach((b, i) => { if (i) sp.appendText(' · '); drawVal(sp, b); })); }
  if ((KNOWLEDGE as readonly unknown[]).includes(n)) {
    bit('In:', sp => linksTo(P, sp, s.homes!, 'no project or area'));
    if (s.for!.length) bit('Related to:', sp => linksTo(P, sp, s.for!));
    const url = s.url, path = s.path;
    if (Array.isArray(url)) bit(null, sp => drawVal(sp, url)); else if (url) bit(null, sp => { const a = sp.createEl('a', { cls: 'external-link', text: url, href: url }); a.target = '_blank'; });
    if (Array.isArray(path)) bit('Path:', sp => drawVal(sp, path)); else if (path) bit('Path:', sp => { sp.createEl('code', { text: path }); btn(sp, 'Copy', async () => { await navigator.clipboard.writeText(path); new Notice('Path copied'); }, 'pn-tbtn'); });
    if (s.rev) bit('Last reviewed:', sp => drawVal(sp, s.rev!));
  }
  // archived: read-only for our actions, so no Edit or progress note; Restore instead. Making new things inside it and
  // links stay (links to archived things are free; a new part is archived at once)
  const act = box.createDiv({ cls: 'pn-pageacts' });
  if (s.arch) btn(act, 'Restore…', () => P.restore(id), 'mod-cta'); else btn(act, '✎ Edit', () => P.openEdit(id));
  if (n === 'Task') { btn(act, '+ Subtask', () => new TaskForm(P, { parent: id }).open()); if (!s.arch) btn(act, 'Progress note', () => new LogModal(P, id).open()); btn(act, 'Move under…', () => P.pickParent(id)); btn(act, 'Related to…', () => P.pickRelated(id)); }
  if (n === 'Project' || n === 'Area') { btn(act, '+ Task', () => new TaskForm(P, { homes: [id] }).open()); btn(act, '+ Meeting', () => P.openNewForm('Meeting', { homes: [id] })); if (n === 'Area') btn(act, '+ Project', () => P.openNewForm('Project', { areas: [id] })); btn(act, '+ Knowledge', e => P.knowledgeMenu(e, { homes: [id] })); }
  if (n === 'Meeting') btn(act, '+ Action item', () => new TaskForm(P, { meeting: id }).open());
  if (n === 'Person' && !s.you) btn(act, '+ Task for them', () => new TaskForm(P, { owners: [id] }).open());
  if ((KNOWLEDGE as readonly unknown[]).includes(n)) btn(act, 'Related to…', () => P.pickKnowledgeFor(id));
  btn(act, '⋯', e => P.objectMenu(id, e));
}
