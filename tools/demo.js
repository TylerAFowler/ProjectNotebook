// The build D demo vault: realistic, small, nothing broken (empty Inbox). Run on a vault after
// __pn.runSetup('Sam Carter', ['Crash Data Systems', 'Permits Portal']). Everything through the plugin's functions.
(async () => {
  const P = window.__pn, ids = {}, you = P.settings.you;
  const area = t => P.ofName('Area').find(a => P.titleOf(a) === t);
  const CDS = area('Crash Data Systems'), PP = area('Permits Portal');
  const run = async (title, fn, raw) => { const tx = new P.Tx(P, title, raw ? { raw: true } : {}); fn(tx); await P.run(tx); };
  const props = (id, o) => run('props', tx => { for (const [k, v] of Object.entries(o)) tx.set(id, k, v); }, true);
  const fill = (id, heading, text) => run('text', tx => tx.body(id, b => b.replace(new RegExp(`(## ${heading.replace(/[/?]/g, m => '\\' + m)}\\n)`), `$1${text.trim()}\n`)));
  const intro = (id, text) => run('text', tx => tx.body(id, b => b.replace(/(```pn-view\n```\n\n)/, `$1${text.trim()}\n`)));
  const obj = async (n, v) => { const id = await P.createObject(n, v); ids[v.title] = id; return id; };
  const task = async v => { const id = await P.createTask(v); ids[v.title] = id; return id; };
  const done = async (id, date) => { await run('done', tx => P.stampDone(tx, id, true, false), true); await props(id, { done_date: date }); };
  const log = (id, lines) => run('log', tx => tx.body(id, b => b.replace(/(## Log\n)/, `$1${lines.map(([d, t, s]) => `- ${d} · ${t}: ${s}`).join('\n')}\n`)));

  await run('areas', tx => {
    tx.body(CDS, b => b.replace(/(## What it covers\n)/, '$1The crash records database, the reports and dashboards that read it, and the nightly load that fills it.\n'));
    tx.body(PP, b => b.replace(/(## What it covers\n)/, '$1The public oversize and overweight permit portal: applications, fees, and the back-office screens permit staff use.\n'));
  });
  // people
  const person = async (title, role, org) => { const id = await obj('Person', { title }); await props(id, { role, org }); return id; };
  const PRIYA = await person('Priya Nair', 'Business analyst', 'Traffic Safety');
  const MARCUS = await person('Marcus Webb', 'Database administrator', 'IT Infrastructure');
  const ELENA = await person('Elena Ruiz', 'Section manager', 'Application Development');
  const TOM = await person('Tom Okafor', 'Account manager', 'Payment vendor');
  const GRACE = await person('Grace Kim', 'Accessibility tester', 'Web Services');
  await props(you, { role: 'Developer', org: 'Application Development' });

  // projects
  const DASH = await obj('Project', { title: 'Crash dashboard rebuild', areas: [CDS], people: [PRIYA], about: 'Replace the old public crash dashboard with one that reads straight from the crash database: county and road filters, a map, and counts that update every night.' });
  const LOAD = await obj('Project', { title: 'Move the nightly crash load to the new server', areas: [CDS], people: [MARCUS], about: 'The nightly load still runs on a server that is being retired in January. Rebuild it as a scheduled job on the new database server, prove it gives the same results, then switch the old one off.' });
  const PAY = await obj('Project', { title: 'Online card payments for permits', areas: [PP], people: [TOM], about: 'Let applicants pay permit fees by card in the portal instead of mailing a check. Card payments only at launch.' });
  const A11Y = await obj('Project', { title: 'Accessibility fixes (WCAG 2.1 AA)', areas: [PP], people: [GRACE], about: 'Fix what the November accessibility scan found so the portal meets WCAG 2.1 AA.' });
  const PDF = await obj('Project', { title: 'Crash report PDF export', areas: [CDS], about: 'Let county engineers download a crash report as a PDF. Finished in October.' });
  for (const [p, d] of [[DASH, '2026-10-14'], [LOAD, '2026-11-02'], [PAY, '2026-09-21'], [A11Y, '2026-11-16'], [PDF, '2026-08-03']]) await props(p, { started: d });

  // meetings (made before their action items)
  const M1 = await obj('Meeting', { title: 'Dashboard check-in', date: '2026-11-19', time: '10:00', home: DASH, attendees: [you, PRIYA, ELENA] });
  const M2 = await obj('Meeting', { title: 'Payments kickoff with the vendor', date: '2026-10-01', time: '13:30', home: PAY, attendees: [you, TOM, ELENA] });
  const M3 = await obj('Meeting', { title: 'Permits team meeting', date: '2026-12-02', time: '09:00', home: PP, attendees: [you, ELENA, GRACE] });
  const M4 = await obj('Meeting', { title: 'Nightly load cut-over plan', date: '2026-12-10', time: '14:00', home: LOAD, attendees: [you, MARCUS, ELENA] });
  const M5 = await obj('Meeting', { title: 'Dashboard demo to Traffic Safety', date: '2026-12-16', time: '10:30', home: DASH, attendees: [you, PRIYA, ELENA] });
  await P.setAttendance(M1, ELENA, 'absent');

  // Crash dashboard rebuild
  const d1 = await task({ title: 'Agree the dashboard filters with Traffic Safety', home: DASH, owners: [you] });
  await done(d1, '2026-10-28'); await log(d1, [['2026-10-28', 'decision', 'County, road, year and severity. No city filter for now: city boundaries are not in the crash data.']]);
  const d2 = await task({ title: 'Build the county and road filters', home: DASH, owners: [you], needed: 'Both filters drive the counts and the map. Road list comes from the route table, not typed in.' });
  const d21 = await task({ title: 'County filter', parent: d2, owners: [you] }); await done(d21, '2026-11-24');
  await task({ title: 'Road (route) filter', parent: d2, owners: [you] });
  await task({ title: 'Remember the last filters used', parent: d2, owners: [you], kind: 'step' });
  const d3 = await task({ title: 'Add the crash map', home: DASH, owners: [you], due: '2027-01-15' });
  await task({ title: 'Get the map tile service approved', parent: d3, owners: [ELENA], notify: [you] });
  await task({ title: 'Draw crash points on the map', parent: d3, owners: [you] });
  await task({ title: 'Cluster points when zoomed out', parent: d3, owners: [you], kind: 'step' });
  await task({ title: 'Review crash definitions with Priya', home: DASH, meeting: M1, owners: [PRIYA], notify: [you], due: '2026-12-08', needed: 'Which crashes count as "serious injury" on the public site, so our numbers match the annual report.' });
  const d5 = await task({ title: 'Send Priya the filter mock-ups', home: DASH, meeting: M1, owners: [you] }); await done(d5, '2026-11-20');
  await task({ title: 'Write the user guide', home: DASH, owners: [you], due: '2026-12-18' });
  await P.writeLeftOff(DASH, 'Road filter half done: the route list loads, picking one does not filter the counts yet.');
  await log(d2, [['2026-12-01', 'work', 'Route list loads from the route table (2,914 routes); needs a search box.'], ['2026-11-24', 'work', 'County filter finished and tested against last year\'s report.']]);

  // Move the nightly crash load
  const l1 = await task({ title: 'Size the new database server', home: LOAD, owners: [MARCUS], notify: [you] }); await done(l1, '2026-11-10');
  const l2 = await task({ title: 'Rewrite the load as a scheduled job', home: LOAD, owners: [you] });
  const l21 = await task({ title: 'Port the extract step', parent: l2, owners: [you] }); await done(l21, '2026-11-26');
  await task({ title: 'Port the clean-up rules', parent: l2, owners: [you] });
  await task({ title: 'Email someone when the load fails', parent: l2, owners: [you], kind: 'step' });
  const RUN2 = await task({ title: 'Run the old and new loads side by side for a week', home: LOAD, owners: [you], due: '2026-12-11', needed: 'Compare row counts and the severity totals every morning. Any difference goes in the log.' });
  await task({ title: 'Switch off the old load', home: LOAD, owners: [MARCUS], notify: [you], due: '2026-12-18' });
  await P.setNextAction(LOAD, RUN2);

  // Online card payments
  const p1 = await task({ title: 'Choose the payment provider', home: PAY, owners: [you] }); await done(p1, '2026-09-30');
  const p2 = await task({ title: 'Get a sandbox account from the vendor', home: PAY, meeting: M2, owners: [TOM], notify: [you] }); await done(p2, '2026-10-09');
  const p3 = await task({ title: 'Build the checkout page', home: PAY, owners: [you] });
  const p31 = await task({ title: 'Show the fee summary before paying', parent: p3, owners: [you] }); await done(p31, '2026-11-12');
  const p32 = await task({ title: 'Send the applicant to the payment page and back', parent: p3, owners: [you] }); await done(p32, '2026-12-01');
  await task({ title: 'Handle a declined card', parent: p3, owners: [you] });
  await task({ title: 'Security review of the checkout', home: PAY, owners: [ELENA], notify: [you], status: 'waiting', needed: 'Elena books the review with the security office once the declined-card path is in.' });
  await task({ title: 'Match payments to permits every night', home: PAY, owners: [you], due: '2027-01-15', priority: 'high' });
  await P.writeLeftOff(PAY, 'Redirect to the payment page and back works in the sandbox. Declined cards next.');
  await log(p3, [['2026-12-01', 'work', 'Round trip to the sandbox payment page works, receipt number saved on the application.'], ['2026-11-18', 'issue', 'Sandbox returns amounts in cents; our fee table is in dollars. Converted on our side.']]);

  // Accessibility fixes
  const a1 = await task({ title: 'Run an accessibility scan of the portal', home: A11Y, owners: [GRACE], notify: [you] }); await done(a1, '2026-11-20');
  await task({ title: 'Fix the form labels on the application page', home: A11Y, owners: [you], due: '2026-12-09', priority: 'high', needed: '14 fields have no label the screen reader can read (scan report, page 3).' });
  await task({ title: 'Make the route picker work with the keyboard', home: A11Y, owners: [you] });
  await task({ title: 'Retest with a screen reader', home: A11Y, meeting: M3, owners: [GRACE], notify: [you] });

  // archived project
  const x1 = await task({ title: 'Build the PDF layout', home: PDF, owners: [you] }); await done(x1, '2026-09-18');
  const x2 = await task({ title: 'Add the PDF button to the report page', home: PDF, owners: [you] }); await done(x2, '2026-10-02');
  await P.archive(PDF);

  // routine work in the areas
  await task({ title: 'Monthly crash data quality check', home: CDS, owners: [you], due: '2026-12-07', related: [DASH], needed: 'Run the checks in the runbook, send the summary to Priya.' });
  await task({ title: 'Answer the county engineers\' data requests', home: CDS, owners: [you] });
  await task({ title: 'Renew the portal\'s SSL certificate', home: PP, owners: [you], due: '2027-01-08', related: [PAY] });
  await task({ title: 'Prepare the cut-over checklist', home: LOAD, owners: [you], due: '2026-12-09' });

  // meeting notes
  await fill(M1, 'Agenda', '- Filter choices\n- Crash definitions on the public site\n- Map: tile service approval');
  await fill(M1, 'Notes', 'Priya liked the county filter. The annual report counts "serious injury" differently from the old dashboard; Priya to check the definitions with the safety office. Elena sent apologies.');
  await fill(M1, 'Decisions', '- Severity uses the five KABCO levels, same as the annual report.\n- The map waits for the tile service approval; filters ship first.');
  await fill(M2, 'Agenda', '- What the vendor needs from us\n- Sandbox access\n- Timeline');
  await fill(M2, 'Notes', 'Tom walked through the hosted payment page. We never see card numbers, which keeps the portal out of most of the card-security rules.');
  await fill(M2, 'Decisions', '- Card payments only at launch; no bank transfers.\n- Use the vendor\'s hosted payment page.');
  await fill(M3, 'Notes', 'Grace shared the scan results: 31 issues, mostly missing labels and keyboard traps. Elena wants the label fixes before the January release.');
  await fill(M3, 'Decisions', '- Label fixes first, keyboard second.');
  await fill(M4, 'Prep / questions to ask', '- Can we keep the old server for a week after the switch, just in case?\n- Who gets the failure email?');
  await fill(M4, 'Agenda', '- Side-by-side results so far\n- Cut-over date\n- Rollback plan');
  await fill(M5, 'Agenda', '- Filters (county, road, year, severity)\n- Numbers checked against the annual report\n- What comes next: the map');

  // knowledge
  const GK = P.settings.generalKnowledge;
  const ACCESS = await obj('Note', { title: 'Requesting access to the crash database', kb: GK });
  await intro(ACCESS, 'Ask the service desk for the "Crash DB read" role. Your manager approves it; it usually takes two days. Write access needs a second form signed by the data owner (Traffic Safety).');
  await obj('WebLink', { title: 'IT service desk', url: 'https://servicedesk.example.org', kb: GK });
  const RBK = await obj('KnowledgeBase', { title: 'Crash Data Systems runbooks', parent: CDS, about: 'How the crash systems are kept running.' });
  const NIGHT = await obj('Runbook', { title: 'Nightly crash load', kb: RBK }); await props(NIGHT, { frequency: 'daily' });
  await fill(NIGHT, 'What it produces / why', 'Loads the day\'s crash reports from the police reporting system into the crash database, so the dashboard and reports show yesterday\'s crashes.');
  await fill(NIGHT, 'Inputs and prerequisites', '- The extract file in the crash extract drop folder (arrives about 1:15 am)\n- The route table up to date');
  await fill(NIGHT, 'Steps', '1. Check the extract file arrived and is not empty.\n2. Run the load job.\n3. Run the clean-up rules.\n4. Check the row counts (below).');
  await fill(NIGHT, 'Commands / queries', '```sql\nSELECT load_date, COUNT(*) FROM crash_staging GROUP BY load_date ORDER BY load_date DESC;\n```');
  await fill(NIGHT, 'How to check it worked', 'Yesterday\'s count on the dashboard matches the staging count. A normal weekday is 250 to 400 crashes.');
  await fill(NIGHT, 'Gotchas', 'If the extract is late, the job waits until 4 am and then fails. Re-run it by hand once the file arrives.');
  await fill(NIGHT, 'Run log', '- 2026-11-23 · Re-run by hand: extract arrived at 4:40 am.');
  await obj('FilePath', { title: 'Crash extract drop folder', path: '\\\\fileserver\\crash\\extracts', kb: RBK });
  const KABCO = await obj('Note', { title: 'Crash severity codes (KABCO)', kb: RBK, for: [DASH] });
  await intro(KABCO, 'K fatal · A suspected serious injury · B suspected minor injury · C possible injury · O property damage only. The public dashboard groups A with K as "fatal and serious".');
  await obj('WebLink', { title: 'Dashboard test site', url: 'https://crash-dashboard-test.example.org', kb: '+first', forHost: DASH, for: [DASH] });
  const DKB = P.kbsIn(DASH)[0]; ids['Crash dashboard rebuild knowledge'] = DKB;
  const WHY = await obj('WriteUp', { title: 'Why the dashboard reads the database directly', kb: DKB, for: [DASH] });
  await fill(WHY, 'Background / context', 'The old dashboard read a spreadsheet exported by hand every month, so it was always weeks behind and sometimes wrong. Reading the crash database directly means the numbers are yesterday\'s and match the reports.');
  await fill(WHY, 'Gotchas', 'Counts are cached for an hour; a correction in the database shows up after that.');
  const MAPKB = await obj('KnowledgeBase', { title: 'Map and chart choices', parent: DKB });
  const COLS = await obj('Note', { title: 'Colors for crash severity', kb: MAPKB }); await intro(COLS, 'Dark red K, red A, orange B, yellow C, grey O. Checked for color blindness with the simulator.');
  await obj('WebLink', { title: 'Payment vendor sandbox', url: 'https://sandbox.payments.example.com', kb: '+first', forHost: PAY, for: [PAY] });
  const PKB = P.kbsIn(PAY)[0];
  const FEES = await obj('Note', { title: 'Permit fee rules', kb: PKB, for: [PAY] });
  await intro(FEES, 'Base fee $20 per trip permit, plus $10 per 1,000 lb over the legal limit. Annual permits are a flat $400. Fees are not refunded once the permit is issued.');
  const REF = await obj('KnowledgeBase', { title: 'Permits Portal reference', parent: PP, about: 'How the portal is set up and released.' });
  await obj('FilePath', { title: 'Portal configuration files', path: '\\\\appserver\\permits\\config', kb: REF });
  const REL = await obj('Note', { title: 'Portal release checklist', kb: REF });
  await intro(REL, '1. Tell permit staff the day before.\n2. Release after 6 pm.\n3. Make a test application end to end.\n4. Check the payment page still opens.');
  return ids;
})()
