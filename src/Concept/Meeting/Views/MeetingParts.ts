// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Meeting: parts drawn on other pages (moved from views/Dashboard.ts).
// ==== GROUP: Meetings part ====
// What: the Meetings part on a project's or area's page
// Kind: Views (page part)
// Why grouped: a Meeting list drawn on its host's page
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
// ==== END GROUP: Meetings part ====
