import fs from 'node:fs'; import { connect } from './drv/lib.mjs';
const t = await connect();
for (let i = 0; i < 100 && !(await t.ev(`!!(window.__pn?.startMs !== undefined && app.workspace.layoutReady)`).catch(() => false)); i++) await t.sleep(200);
await t.ev(`__pn.runSetup('Sam Carter', ['Crash Data Systems', 'Permits Portal'])`); await t.sleep(1500);
await t.ev(`window.__demo = ${fs.readFileSync(new URL('./demo.js', import.meta.url), 'utf8')}; window.__demo.then(x => window.__demoR = x, e => window.__demoR = { error: String(e && (e.stack || e.message || e)) }); 1`);
let r = null; for (let i = 0; i < 600 && !r; i++) { await t.sleep(500); r = await t.ev(`window.__demoR || null`); }
if (r.error) { console.log('ERROR', r.error); process.exit(1); }
fs.writeFileSync(new URL('./ids.demo.json', import.meta.url), JSON.stringify(r, null, 1));
await t.sleep(2500);
console.log('named objects', Object.keys(r).length, '| files', await t.ev(`app.vault.getMarkdownFiles().length`), '| warnings', await t.ev(`__pn.rules.warningsCount()`), '| check references', JSON.stringify(await t.ev(`__pn.checkReferences()`)));
await t.key('Escape');
const d = await t.drain(); console.log('errors', d.errs.length, d.errs.slice(0, 3).map(e => e.slice(0, 300))); console.log('notices', d.notices.filter(n => !/^(Set up|Archived)/.test(n)).slice(0, 8));
t.close();
