// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { Rules } from '../rules/Rules';
import { TYPE_LABEL, KNOWLEDGE, KNOWLEDGE_LABEL } from '../shared/constants';
import { today } from '../shared/dates';
import { plural, capitalize, normalizeText } from '../shared/util';
import type { Block } from './Block';
import { inPrototype, notInPrototype } from './Dashboard';
import { emptyHint, readValue, shortDate, drawTable, formatDate, linkTo, propErrorButtons, addButton, projectRow, meetingGroups } from './draw';
import type { Row } from './draw';

// ==== GROUP: Types ====
// What: the expectation type
// Kind: Definition (type)
// Why grouped: one local type
type Expectation = Rules['expectationsList'][number];
// ==== END GROUP: Types ====

// ==== GROUP: Fixed pages ====
// What: the views: Home, Warnings, Projects, Meetings, People, Knowledge, Archive
// Kind: Views (combined pages)
// Why grouped: one function dispatching on the page key; each branch is a page
function includeArchive(block: Block, bar: HTMLElement) {
  // a filter bar with "Include archive" (the archive check box of a view)
  const lab = bar.createEl('label', { cls: 'pn-donesw' }), cb = lab.createEl('input', { type: 'checkbox' }); lab.appendText(' Include archive'); cb.onchange = () => { block.state.includeArchive = cb.checked; block.update(true); };
}
export function Index(block: Block) {
  const plugin = block.plugin, key = plugin.pageKeyOf(block.id);
  if (key === 'home') {
    block.part(null, () => (plugin.settings.setupDone ? null : { setup: true }), (s, el) => emptyHint(plugin, el, 'Project Notebook is not set up yet.', 'Set it up', () => plugin.openSetup()));
    block.part('Work projects', () => { const ps = plugin.containers(['Project']).filter(p => plugin.isWorkProject(p)); return { rows: ps.map((p): Row => { const na = plugin.nextAction(p), lo = readValue(plugin, p, 'left_off'), on = plugin.text(p, 'left_off_on'); return { id: p, cells: [{ id: p }, na ? { id: na.id } : '—', Array.isArray(lo) ? lo : lo ? `${lo}${on ? ' (' + shortDate(on) + ')' : ''}` : ''] }; }) }; }, (s, el, part) => { if (!s.rows.length) emptyHint(plugin, el, 'No projects yet.', '+ New project', () => plugin.openNewForm('Project', {})); else drawTable(plugin, el, ['Project', 'Next action', 'Where I left off'], s.rows, part); });
    block.list('Open', { list: 'open', show: 'open', empty: 'Nothing here yet.' });
    block.list('Needed by others', { list: 'neededByOthers', show: 'open' }, { hideEmpty: true });
    block.list('Held up', { list: 'heldUp', show: 'open' }, { hideEmpty: true });
    if (!inPrototype('Meeting')) notInPrototype(block, 'Upcoming meetings'); else block.part('Upcoming meetings', () => { const now = today(), work = (m: string) => { const hs = plugin.ownParentsOf(m); return !hs.length || hs.some(h => plugin.isWorkProject(h)); }, ms = plugin.ofName('Meeting').filter(m => (plugin.text(m, 'date') || '') >= now && work(m)).sort((a, b) => plugin.text(a, 'date')!.localeCompare(plugin.text(b, 'date')!)).slice(0, 10); return { rows: ms.map((m): Row => ({ id: m, cells: [formatDate(plugin.text(m, 'date')) + (plugin.text(m, 'time') ? ' ' + plugin.text(m, 'time') : ''), { id: m }, plugin.ownParentsOf(m).map(h => plugin.titleOf(h)).join(', ')] })) }; }, (s, el, part) => { if (!s.rows.length) emptyHint(plugin, el, 'No meetings coming up.', '+ New meeting', () => plugin.openNewForm('Meeting', {})); else drawTable(plugin, el, ['When', 'Meeting', 'Projects and areas'], s.rows, part); });
    block.part(null, () => ({ n: plugin.rules.warningsCount() }), (s, el) => { const d = el.createDiv({ cls: 'pn-warnlink' }); const pg = plugin.page('warnings'); d.appendText('Warnings: '); if (pg) linkTo(plugin, d, pg, plural(s.n, 'thing') + ' to sort'); else d.appendText(String(s.n)); });
    return;
  }
  if (key === 'warnings') {
    block.part(null, () => ({ n: plugin.rules.warningsCount(), muted: (plugin.settings.muted || []).length, hanging: !!plugin.settings.hangingOff }), (s, el) => { if (!s.n) el.createDiv({ cls: 'pn-empty', text: 'No warnings.' }); if (s.hanging) el.createDiv({ cls: 'pn-sub', text: 'Hanging items are switched off in the settings.' }); if (s.muted) el.createDiv({ cls: 'pn-sub', text: `${plural(s.muted, 'check')} switched off in the settings.` }); });
    // Errors first: Constraints found broken in the vault, never dismissed (property errors)
    block.part('Property errors', () => { const ids = plugin.rules.propertyErrors(); return ids.length ? { rows: plugin.byTitle(ids).map(x => ({ id: x, type: plugin.isLinkNote(x) ? 'link' : capitalize(TYPE_LABEL[plugin.nameOf(x)!] || 'note'), errs: plugin.propErrors(x) })) } : null; }, (s, el, part) => {
      el.createDiv({ cls: 'pn-sub', text: 'A value typed in the properties (YAML) was read as a different type than the notebook needs, or the properties could not be read at all. Editing a value in the Properties box saves it correctly. These stay listed until fixed.' });
      const tb = el.createEl('table', { cls: 'pn-ntable' }), hr = tb.createEl('thead').createEl('tr'); for (const c of ['Item', 'Type', 'Problem', 'Action']) hr.createEl('th', { text: c });
      const bd = tb.createEl('tbody');
      for (const r of s.rows) for (const [i, e] of r.errs.entries()) {
        const tr = bd.createEl('tr'); tr.dataset.id = r.id; part.shown.add(r.id);
        const td = tr.createEl('td'); if (!i) linkTo(plugin, td, r.id, plugin.store.broken.has(r.id) ? r.id : null);
        tr.createEl('td', { text: i ? '' : r.type });
        const pd = tr.createEl('td'); pd.createEl('strong', { text: 'Property error: ' }); pd.appendText(e.text);
        propErrorButtons(plugin, r.id, e, tr.createEl('td'));
      }
    });
    // working copies whose changes the database refused (the file waits; the app reads the note from it)
    block.part('Not saved to the notebook', () => { const ws = plugin.workingCopies.blocked(); return ws.length ? { rows: ws.map(w => ({ id: w.id, path: w.path, problems: w.problems.map(p => p.message).join('; '), inDb: plugin.workingCopies.inDatabase(w.id) })) } : null; }, (s, el, part) => {
      el.createDiv({ cls: 'pn-sub', text: 'These notes have changes the notebook could not take. The notebook keeps the last saved version; until a note is fixed or its changes are discarded, its file is kept and Project Notebook shows what the file says.' });
      const tb = el.createEl('table', { cls: 'pn-ntable pn-wc-table' }), hr = tb.createEl('thead').createEl('tr'); for (const c of ['Item', 'Problem', 'Action']) hr.createEl('th', { text: c });
      const bd = tb.createEl('tbody');
      for (const r of s.rows) {
        const tr = bd.createEl('tr'); tr.dataset.id = r.id; part.shown.add(r.id);
        const td = tr.createEl('td'); if (r.inDb || plugin.exists(r.id)) linkTo(plugin, td, r.id); else td.setText(r.path);
        tr.createEl('td', { text: (r.inDb ? '' : 'Not in the notebook yet: ') + r.problems });
        addButton(tr.createEl('td'), 'Discard changes', () => plugin.workingCopies.discard(r.path), 'pn-tbtn');
      }
    });
    block.list('Tasks with no project or area', { list: 'noHome', show: 'open' }, { hideEmpty: true });
    block.list('Tasks with no owner', { list: 'noOwner', show: 'open' }, { hideEmpty: true });
    for (const rule of ['E-project-in-area', 'E-knowledge-has-home', 'E-meeting-has-home', 'E-series-has-home', 'E-issue-has-home', 'E-requirement-has-home', 'E-unique-title']) {
      const r = plugin.rules.byId(rule) as Expectation | undefined; if (!r) continue; // the Warnings sections are expectations
      block.part(r.label, () => { const sec = plugin.rules.warnings().find(x => x.rule === rule); if (!sec || !sec.ids.length) return null; return { rows: plugin.byTitle(sec.ids).map((x): Row => ({ id: x, cells: [{ id: x }, capitalize(TYPE_LABEL[plugin.nameOf(x)!]!), { button: 'Leave it as it is', action: () => { plugin.rules.addException(rule, x); plugin.store.version++; plugin.bump(); } }] })) }; }, (s, el, part) => drawTable(plugin, el, ['Item', 'Type', 'Action'], s.rows, part));
    }
    return;
  }
  if (key === 'projects') {
    block.state = { query: '', area: '', scope: '', includeArchive: false };
    const bar = block.root.createDiv({ cls: 'pn-topbar' });
    addButton(bar, '+ New project', () => plugin.openNewForm('Project', { fromAll: true }), 'pn-add');
    const fi = bar.createEl('input', { type: 'text', cls: 'pn-filter', attr: { placeholder: 'Filter projects' } }); fi.oninput = () => { block.state.query = fi.value; block.update(true); };
    const ar = bar.createEl('select', { cls: 'dropdown' }); const fillAreas = () => { const cur = ar.value; ar.empty(); ar.createEl('option', { text: 'Every area', value: '' }); ar.createEl('option', { text: 'No area', value: '-' }); for (const a of plugin.containers(['Area'])) ar.createEl('option', { text: plugin.titleOf(a), value: a }); ar.value = cur; }; fillAreas(); ar.onfocus = fillAreas; ar.onchange = () => { block.state.area = ar.value; block.update(true); };
    const sc = bar.createEl('select', { cls: 'dropdown' }); for (const [v, t] of [['', 'Work and personal'], ['work', 'Work'], ['personal', 'Personal']]) sc.createEl('option', { text: t, value: v }); sc.onchange = () => { block.state.scope = sc.value; block.update(true); };
    includeArchive(block, bar);
    block.part(null, () => { const st = block.state, q = normalizeText(st.query); const ps = plugin.containers(['Project'], st.includeArchive).filter(p => (!q || (!plugin.bad(p, 'title') && normalizeText(plugin.titleOf(p)).includes(q))) && (!st.scope || (!plugin.bad(p, 'scope') && (plugin.text(p, 'scope') || 'work') === st.scope)) && (!st.area || (st.area === '-' ? !plugin.areasOf(p).length : plugin.areasOf(p).includes(st.area)))); return { rows: ps.map(p => { const r = projectRow(plugin, p, null); r.cells.splice(2, 0, plugin.bad(p, 'scope') ? [plugin.shown(p, 'scope'), true] : plugin.text(p, 'scope') || 'work'); return r; }), any: plugin.ofName('Project', true).length }; }, (s, el, part) => { if (!s.rows.length) emptyHint(plugin, el, s.any ? 'Nothing matches.' : 'No projects yet.'); else drawTable(plugin, el, ['Project', 'Areas', 'Scope', 'Next action', 'Open tasks', 'Next due'], s.rows, part); });
    return;
  }
  if ((key === 'meetings' && !inPrototype('Meeting')) || (key === 'knowledge' && !KNOWLEDGE.some(inPrototype))) { notInPrototype(block, key === 'meetings' ? 'Meetings' : 'Knowledge'); return; }
  if (key === 'meetings') {
    block.state = { query: '', includeArchive: false };
    const bar = block.root.createDiv({ cls: 'pn-topbar' }); addButton(bar, '+ New meeting', () => plugin.openNewForm('Meeting', { fromAll: true }), 'pn-add');
    const fi = bar.createEl('input', { type: 'text', cls: 'pn-filter', attr: { placeholder: 'Filter meetings' } }); fi.oninput = () => { block.state.query = fi.value; block.update(true); };
    includeArchive(block, bar);
    block.part(null, () => { const q = normalizeText(block.state.query), now = today(), where = (m: string) => plugin.ownParentsOf(m).map(h => plugin.titleOf(h)).join(', '); const ms = plugin.byDateDesc(plugin.ofName('Meeting', block.state.includeArchive).filter(m => !q || normalizeText(plugin.titleOf(m) + ' ' + where(m) + ' ' + (plugin.text(m, 'date') || '')).includes(q))); const row = (m: string): Row => ({ id: m, cells: [readValue(plugin, m, 'date', formatDate), { id: m }, where(m), String(plugin.store.sources('TaskFromMeeting', m).filter(t => !plugin.isDone(t)).length || '')] }); const g = meetingGroups(plugin, ms, now); return { up: g.up.map(row), past: g.past.map(row), bad: g.bad.map(row), any: plugin.ofName('Meeting', true).length }; }, (s, el, part) => { const cols = ['Date', 'Meeting', 'Projects and areas', 'Open action items']; if (!s.up.length && !s.past.length && !s.bad.length) emptyHint(plugin, el, s.any ? 'Nothing matches.' : 'No meetings yet.'); if (s.up.length) { el.createDiv({ cls: 'pn-ngroup', text: 'Coming up' }); drawTable(plugin, el, cols, s.up, part); } if (s.past.length) { el.createDiv({ cls: 'pn-ngroup', text: 'Past' }); drawTable(plugin, el, cols, s.past, part); } if (s.bad.length) { el.createDiv({ cls: 'pn-ngroup', text: "Date can't be read" }); drawTable(plugin, el, cols, s.bad, part); } });
    return;
  }
  if (key === 'people') {
    block.state = { includeArchive: false };
    const bar = block.root.createDiv({ cls: 'pn-topbar' }); addButton(bar, '+ New person', () => plugin.openNewForm('Person', {}), 'pn-add'); includeArchive(block, bar);
    block.part(null, () => { const owns = new Map<string, number>(), notif = new Map<string, number>(), inc = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) || 0) + 1); for (const t of plugin.tasks()) { if (plugin.isDone(t) || plugin.archived(t)) continue; for (const p of plugin.ownersOf(t)) inc(owns, p); for (const p of plugin.notifyOf(t)) inc(notif, p); } return { rows: plugin.people(block.state.includeArchive).map((p): Row => ({ id: p, cells: [{ id: p, text: plugin.isYou(p) ? `${plugin.titleOf(p)} (You)` : plugin.titleOf(p) }, [plugin.text(p, 'role'), plugin.text(p, 'org')].filter(Boolean).join(', '), String(owns.get(p) || ''), String(notif.get(p) || '')], cls: plugin.archived(p) ? 'is-archived' : '' })) }; }, (s, el, part) => { if (!s.rows.length) emptyHint(plugin, el, 'No people yet.', '+ New person', () => plugin.openNewForm('Person', {})); else drawTable(plugin, el, ['Person', 'Role', 'Open tasks they own', 'Open tasks to tell them about'], s.rows, part); });
    return;
  }
  if (key === 'knowledge') {
    // Knowledge: a view of all knowledge, a table with filters
    block.state = { query: '', kind: '', home: '', includeArchive: false };
    const bar = block.root.createDiv({ cls: 'pn-topbar' });
    addButton(bar, '+ Add knowledge', e => plugin.knowledgeMenu(e, { fromAll: true }), 'pn-add');
    const fi = bar.createEl('input', { type: 'text', cls: 'pn-filter', attr: { placeholder: 'Filter knowledge' } }); fi.oninput = () => { block.state.query = fi.value; block.update(true); };
    const kd = bar.createEl('select', { cls: 'dropdown' }); kd.createEl('option', { text: 'Every kind', value: '' }); for (const k of KNOWLEDGE) kd.createEl('option', { text: KNOWLEDGE_LABEL[k], value: k }); kd.onchange = () => { block.state.kind = kd.value; block.update(true); };
    const hd = bar.createEl('select', { cls: 'dropdown' }); const fill = () => { const cur = hd.value; hd.empty(); hd.createEl('option', { text: 'Every project and area', value: '' }); hd.createEl('option', { text: 'No project or area', value: '-' }); for (const h of plugin.containers(['Project', 'Area'])) hd.createEl('option', { text: plugin.titleOf(h), value: h }); hd.value = cur; }; fill(); hd.onfocus = fill; hd.onchange = () => { block.state.home = hd.value; block.update(true); };
    includeArchive(block, bar);
    block.part(null, () => { const st = block.state, q = normalizeText(st.query); const ks = plugin.knowledgeAll(st.includeArchive).filter(k => (!q || normalizeText(plugin.titleOf(k)).includes(q)) && (!st.kind || plugin.nameOf(k) === st.kind) && (!st.home || (st.home === '-' ? !plugin.ownParentsOf(k).length : [...plugin.ownParentsOf(k), ...plugin.store.targets('KnowledgeFor', k)].includes(st.home)))); return { rows: ks.map((k): Row => ({ id: k, cells: [{ id: k }, KNOWLEDGE_LABEL[plugin.nameOf(k)!], plugin.ownParentsOf(k).map(h => plugin.titleOf(h)).join(', '), plugin.store.targets('KnowledgeFor', k).map(h => plugin.titleOf(h)).join(', ')], cls: plugin.archived(k) ? 'is-archived' : '' })), any: plugin.knowledgeAll(true).length }; }, (s, el, part) => { if (!s.rows.length) emptyHint(plugin, el, s.any ? 'Nothing matches.' : 'No knowledge yet.'); else drawTable(plugin, el, ['Item', 'Kind', 'Projects and areas', 'Related to'], s.rows, part); });
    return;
  }
  if (key === 'archive') {
    block.part(null, () => { const ids = plugin.store.sources('ArchivedIn', 'Archive'); const by: Record<string, string[]> = {}; for (const x of ids) { const n = plugin.nameOf(x)!; (by[n] = by[n] || []).push(x); } return { groups: Object.entries(by).map(([n, xs]): [string, string[]] => [n, plugin.byTitle(xs)]) }; }, (s, el, part) => { if (!s.groups.length) { el.createDiv({ cls: 'pn-empty', text: 'Nothing is archived. Archive a project, area, person or knowledge item from its ⋯ menu.' }); return; } el.createDiv({ cls: 'pn-sub', text: 'What was archived on its own. Things archived because all their parents are archived are shown under those parents.' }); for (const [n, xs] of s.groups) { el.createDiv({ cls: 'pn-ngroup', text: n === 'Person' ? 'People' : capitalize(TYPE_LABEL[n]!) + 's' }); drawTable(plugin, el, ['Item', 'Action'], xs.map((x): Row => ({ id: x, cells: [{ id: x }, { button: 'Restore…', action: () => plugin.restore(x) }] })), part); } });
    return;
  }
  block.root.createDiv({ cls: 'pn-err', text: `Unknown page "${key}".` });
}
// ==== END GROUP: Fixed pages ====
