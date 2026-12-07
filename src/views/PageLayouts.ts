// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { Rules } from '../model/rules/Rules';
import { TYPE_LABEL, KNOWLEDGE, KNOWLEDGE_LABEL } from '../shared/constants';
import { today } from '../shared/dates';
import { plural, cap, norm } from '../shared/util';
import type { Block } from './Block';
import { emptyHint, valOf, shortDate, drawTable, fmtDate, linkTo, propErrorButtons, btn, projectRow, meetingGroups } from './draw';
import type { Row } from './draw';

type Expectation = Rules['expectationsList'][number];

// ---------- the fixed pages (views: never archived) ----------
// a filter bar with "Include archive" (the archive check box of a view)
function includeArchive(B: Block, bar: HTMLElement) { const lab = bar.createEl('label', { cls: 'pn-donesw' }), cb = lab.createEl('input', { type: 'checkbox' }); lab.appendText(' Include archive'); cb.onchange = () => { B.state.arch = cb.checked; B.update(true); }; }
export function PageLayouts(B: Block) {
  const P = B.P, key = P.pageKeyOf(B.id);
  if (key === 'home') {
    B.part(null, () => (P.settings.setupDone ? null : { setup: true }), (s, el) => emptyHint(P, el, 'Project Notebook is not set up yet.', 'Set it up', () => P.openSetup()));
    B.part('Work projects', () => { const ps = P.containers(['Project']).filter(p => P.isWorkProject(p)); return { rows: ps.map((p): Row => { const na = P.nextAction(p), lo = valOf(P, p, 'left_off'), on = P.str(p, 'left_off_on'); return { id: p, cells: [{ id: p }, na ? { id: na.id } : '—', Array.isArray(lo) ? lo : lo ? `${lo}${on ? ' (' + shortDate(on) + ')' : ''}` : ''] }; }) }; }, (s, el, part) => { if (!s.rows.length) emptyHint(P, el, 'No projects yet.', '+ New project', () => P.openNewForm('Project', {})); else drawTable(P, el, ['Project', 'Next action', 'Where I left off'], s.rows, part); });
    B.list('Mine', { list: 'mine', show: 'open', empty: 'Nothing here yet.' });
    B.list('Waiting on others', { list: 'waiting', show: 'open' }, { hideEmpty: true });
    B.list('Others waiting on me', { list: 'waitingOnMe', show: 'open' }, { hideEmpty: true });
    B.part('Upcoming meetings', () => { const now = today(), work = (m: string) => { const hs = P.ownParentsOf(m); return !hs.length || hs.some(h => P.isWorkProject(h)); }, ms = P.ofName('Meeting').filter(m => (P.str(m, 'date') || '') >= now && work(m)).sort((a, b) => P.str(a, 'date')!.localeCompare(P.str(b, 'date')!)).slice(0, 10); return { rows: ms.map((m): Row => ({ id: m, cells: [fmtDate(P.str(m, 'date')) + (P.str(m, 'time') ? ' ' + P.str(m, 'time') : ''), { id: m }, P.ownParentsOf(m).map(h => P.titleOf(h)).join(', ')] })) }; }, (s, el, part) => { if (!s.rows.length) emptyHint(P, el, 'No meetings coming up.', '+ New meeting', () => P.openNewForm('Meeting', {})); else drawTable(P, el, ['When', 'Meeting', 'Projects and areas'], s.rows, part); });
    B.part(null, () => ({ n: P.rules.warningsCount() }), (s, el) => { const d = el.createDiv({ cls: 'pn-warnlink' }); const pg = P.page('warnings'); d.appendText('Warnings: '); if (pg) linkTo(P, d, pg, plural(s.n, 'thing') + ' to sort'); else d.appendText(String(s.n)); });
    return;
  }
  if (key === 'warnings') {
    B.part(null, () => ({ n: P.rules.warningsCount(), muted: (P.settings.muted || []).length, hanging: !!P.settings.hangingOff }), (s, el) => { if (!s.n) el.createDiv({ cls: 'pn-empty', text: 'No warnings.' }); if (s.hanging) el.createDiv({ cls: 'pn-sub', text: 'Hanging items are switched off in the settings.' }); if (s.muted) el.createDiv({ cls: 'pn-sub', text: `${plural(s.muted, 'check')} switched off in the settings.` }); });
    // Errors first: Constraints found broken in the vault, never dismissed (step 4c: property errors)
    B.part('Property errors', () => { const ids = P.rules.propertyErrors(); return ids.length ? { rows: P.byTitle(ids).map(x => ({ id: x, type: P.isLinkNote(x) ? 'link' : cap(TYPE_LABEL[P.nameOf(x)!] || 'note'), errs: P.propErrors(x) })) } : null; }, (s, el, part) => {
      el.createDiv({ cls: 'pn-sub', text: 'A value typed in the properties (YAML) was read as a different type than the notebook needs, or the properties could not be read at all. Editing a value in the Properties box saves it correctly. These stay listed until fixed.' });
      const tb = el.createEl('table', { cls: 'pn-ntable' }), hr = tb.createEl('thead').createEl('tr'); for (const c of ['Item', 'Type', 'Problem', 'Action']) hr.createEl('th', { text: c });
      const bd = tb.createEl('tbody');
      for (const r of s.rows) for (const [i, e] of r.errs.entries()) {
        const tr = bd.createEl('tr'); tr.dataset.id = r.id; part.shown.add(r.id);
        const td = tr.createEl('td'); if (!i) linkTo(P, td, r.id, P.store.broken.has(r.id) ? r.id : null);
        tr.createEl('td', { text: i ? '' : r.type });
        const pd = tr.createEl('td'); pd.createEl('strong', { text: 'Property error: ' }); pd.appendText(e.text);
        propErrorButtons(P, r.id, e, tr.createEl('td'));
      }
    });
    B.list('Tasks with no project or area', { list: 'noHome', show: 'open' }, { hideEmpty: true });
    B.list('Tasks with no owner', { list: 'noOwner', show: 'open' }, { hideEmpty: true });
    for (const rule of ['E-project-in-area', 'E-knowledge-has-home', 'E-meeting-has-home', 'E-series-has-home', 'E-issue-has-home', 'E-requirement-has-home', 'E-unique-title']) {
      const r = P.rules.byId(rule) as Expectation | undefined; if (!r) continue; // the Warnings sections are expectations
      B.part(r.label, () => { const sec = P.rules.warnings().find(x => x.rule === rule); if (!sec || !sec.ids.length) return null; return { rows: P.byTitle(sec.ids).map((x): Row => ({ id: x, cells: [{ id: x }, cap(TYPE_LABEL[P.nameOf(x)!]!), { btn: 'Leave it as it is', fn: () => { P.rules.addException(rule, x); P.store.v++; P.bump(); } }] })) }; }, (s, el, part) => drawTable(P, el, ['Item', 'Type', 'Action'], s.rows, part));
    }
    return;
  }
  if (key === 'projects') {
    B.state = { q: '', area: '', scope: '', arch: false };
    const bar = B.root.createDiv({ cls: 'pn-topbar' });
    btn(bar, '+ New project', () => P.openNewForm('Project', { fromAll: true }), 'pn-add');
    const fi = bar.createEl('input', { type: 'text', cls: 'pn-filter', attr: { placeholder: 'Filter projects' } }); fi.oninput = () => { B.state.q = fi.value; B.update(true); };
    const ar = bar.createEl('select', { cls: 'dropdown' }); const fillAreas = () => { const cur = ar.value; ar.empty(); ar.createEl('option', { text: 'Every area', value: '' }); ar.createEl('option', { text: 'No area', value: '-' }); for (const a of P.containers(['Area'])) ar.createEl('option', { text: P.titleOf(a), value: a }); ar.value = cur; }; fillAreas(); ar.onfocus = fillAreas; ar.onchange = () => { B.state.area = ar.value; B.update(true); };
    const sc = bar.createEl('select', { cls: 'dropdown' }); for (const [v, t] of [['', 'Work and personal'], ['work', 'Work'], ['personal', 'Personal']]) sc.createEl('option', { text: t, value: v }); sc.onchange = () => { B.state.scope = sc.value; B.update(true); };
    includeArchive(B, bar);
    B.part(null, () => { const st = B.state, q = norm(st.q); const ps = P.containers(['Project'], st.arch).filter(p => (!q || (!P.bad(p, 'title') && norm(P.titleOf(p)).includes(q))) && (!st.scope || (!P.bad(p, 'scope') && (P.str(p, 'scope') || 'work') === st.scope)) && (!st.area || (st.area === '-' ? !P.areasOf(p).length : P.areasOf(p).includes(st.area)))); return { rows: ps.map(p => { const r = projectRow(P, p, null); r.cells.splice(2, 0, P.bad(p, 'scope') ? [P.shown(p, 'scope'), true] : P.str(p, 'scope') || 'work'); return r; }), any: P.ofName('Project', true).length }; }, (s, el, part) => { if (!s.rows.length) emptyHint(P, el, s.any ? 'Nothing matches.' : 'No projects yet.'); else drawTable(P, el, ['Project', 'Areas', 'Scope', 'Next action', 'Open tasks', 'Next due'], s.rows, part); });
    return;
  }
  if (key === 'meetings') {
    B.state = { q: '', arch: false };
    const bar = B.root.createDiv({ cls: 'pn-topbar' }); btn(bar, '+ New meeting', () => P.openNewForm('Meeting', { fromAll: true }), 'pn-add');
    const fi = bar.createEl('input', { type: 'text', cls: 'pn-filter', attr: { placeholder: 'Filter meetings' } }); fi.oninput = () => { B.state.q = fi.value; B.update(true); };
    includeArchive(B, bar);
    B.part(null, () => { const q = norm(B.state.q), now = today(), where = (m: string) => P.ownParentsOf(m).map(h => P.titleOf(h)).join(', '); const ms = P.byDateDesc(P.ofName('Meeting', B.state.arch).filter(m => !q || norm(P.titleOf(m) + ' ' + where(m) + ' ' + (P.str(m, 'date') || '')).includes(q))); const row = (m: string): Row => ({ id: m, cells: [valOf(P, m, 'date', fmtDate), { id: m }, where(m), String(P.store.sources('TaskFromMeeting', m).filter(t => !P.isDone(t)).length || '')] }); const g = meetingGroups(P, ms, now); return { up: g.up.map(row), past: g.past.map(row), bad: g.bad.map(row), any: P.ofName('Meeting', true).length }; }, (s, el, part) => { const cols = ['Date', 'Meeting', 'Projects and areas', 'Open action items']; if (!s.up.length && !s.past.length && !s.bad.length) emptyHint(P, el, s.any ? 'Nothing matches.' : 'No meetings yet.'); if (s.up.length) { el.createDiv({ cls: 'pn-ngroup', text: 'Coming up' }); drawTable(P, el, cols, s.up, part); } if (s.past.length) { el.createDiv({ cls: 'pn-ngroup', text: 'Past' }); drawTable(P, el, cols, s.past, part); } if (s.bad.length) { el.createDiv({ cls: 'pn-ngroup', text: "Date can't be read" }); drawTable(P, el, cols, s.bad, part); } });
    return;
  }
  if (key === 'people') {
    B.state = { arch: false };
    const bar = B.root.createDiv({ cls: 'pn-topbar' }); btn(bar, '+ New person', () => P.openNewForm('Person', {}), 'pn-add'); includeArchive(B, bar);
    B.part(null, () => { const owns = new Map<string, number>(), notif = new Map<string, number>(), inc = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) || 0) + 1); for (const t of P.tasks()) { if (P.isDone(t) || P.archived(t)) continue; for (const p of P.ownersOf(t)) inc(owns, p); for (const p of P.notifyOf(t)) inc(notif, p); } return { rows: P.people(B.state.arch).map((p): Row => ({ id: p, cells: [{ id: p, text: P.isYou(p) ? `${P.titleOf(p)} (You)` : P.titleOf(p) }, [P.str(p, 'role'), P.str(p, 'org')].filter(Boolean).join(', '), String(owns.get(p) || ''), String(notif.get(p) || '')], cls: P.archived(p) ? 'is-archived' : '' })) }; }, (s, el, part) => { if (!s.rows.length) emptyHint(P, el, 'No people yet.', '+ New person', () => P.openNewForm('Person', {})); else drawTable(P, el, ['Person', 'Role', 'Open tasks they own', 'Open tasks to tell them about'], s.rows, part); });
    return;
  }
  if (key === 'knowledge') {
    // Knowledge: a view of all knowledge, a table with filters
    B.state = { q: '', kind: '', home: '', arch: false };
    const bar = B.root.createDiv({ cls: 'pn-topbar' });
    btn(bar, '+ Add knowledge', e => P.knowledgeMenu(e, { fromAll: true }), 'pn-add');
    const fi = bar.createEl('input', { type: 'text', cls: 'pn-filter', attr: { placeholder: 'Filter knowledge' } }); fi.oninput = () => { B.state.q = fi.value; B.update(true); };
    const kd = bar.createEl('select', { cls: 'dropdown' }); kd.createEl('option', { text: 'Every kind', value: '' }); for (const k of KNOWLEDGE) kd.createEl('option', { text: KNOWLEDGE_LABEL[k], value: k }); kd.onchange = () => { B.state.kind = kd.value; B.update(true); };
    const hd = bar.createEl('select', { cls: 'dropdown' }); const fill = () => { const cur = hd.value; hd.empty(); hd.createEl('option', { text: 'Every project and area', value: '' }); hd.createEl('option', { text: 'No project or area', value: '-' }); for (const h of P.containers(['Project', 'Area'])) hd.createEl('option', { text: P.titleOf(h), value: h }); hd.value = cur; }; fill(); hd.onfocus = fill; hd.onchange = () => { B.state.home = hd.value; B.update(true); };
    includeArchive(B, bar);
    B.part(null, () => { const st = B.state, q = norm(st.q); const ks = P.knowledgeAll(st.arch).filter(k => (!q || norm(P.titleOf(k)).includes(q)) && (!st.kind || P.nameOf(k) === st.kind) && (!st.home || (st.home === '-' ? !P.ownParentsOf(k).length : [...P.ownParentsOf(k), ...P.store.targets('KnowledgeFor', k)].includes(st.home)))); return { rows: ks.map((k): Row => ({ id: k, cells: [{ id: k }, KNOWLEDGE_LABEL[P.nameOf(k)!], P.ownParentsOf(k).map(h => P.titleOf(h)).join(', '), P.store.targets('KnowledgeFor', k).map(h => P.titleOf(h)).join(', ')], cls: P.archived(k) ? 'is-archived' : '' })), any: P.knowledgeAll(true).length }; }, (s, el, part) => { if (!s.rows.length) emptyHint(P, el, s.any ? 'Nothing matches.' : 'No knowledge yet.'); else drawTable(P, el, ['Item', 'Kind', 'Projects and areas', 'Related to'], s.rows, part); });
    return;
  }
  if (key === 'archive') {
    B.part(null, () => { const ids = P.store.sources('ArchivedIn', 'Archive'); const by: Record<string, string[]> = {}; for (const x of ids) { const n = P.nameOf(x)!; (by[n] = by[n] || []).push(x); } return { groups: Object.entries(by).map(([n, xs]): [string, string[]] => [n, P.byTitle(xs)]) }; }, (s, el, part) => { if (!s.groups.length) { el.createDiv({ cls: 'pn-empty', text: 'Nothing is archived. Archive a project, area, person or knowledge item from its ⋯ menu.' }); return; } el.createDiv({ cls: 'pn-sub', text: 'What was archived on its own. Things archived because all their parents are archived are shown under those parents.' }); for (const [n, xs] of s.groups) { el.createDiv({ cls: 'pn-ngroup', text: n === 'Person' ? 'People' : cap(TYPE_LABEL[n]!) + 's' }); drawTable(P, el, ['Item', 'Action'], xs.map((x): Row => ({ id: x, cells: [{ id: x }, { btn: 'Restore…', fn: () => P.restore(x) }] })), part); } });
    return;
  }
  B.root.createDiv({ cls: 'pn-err', text: `Unknown page "${key}".` });
}
