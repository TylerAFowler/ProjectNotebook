// Builds the plugin: joins src/*.js (in name order: 00-head.js ... 80-plugin.js) into main.js and checks it.
// The parts are plain scripts sharing one scope, not modules, so they are joined rather than bundled.
//   node build.mjs                      build main.js (ignored by Git)
//   node build.mjs examples/demo_vault ...    build, then install the plugin into each vault given
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const at = (...p) => path.join(root, ...p);

const parts = fs.readdirSync(at('src')).filter(f => /^\d+-.*\.js$/.test(f)).sort();
fs.writeFileSync(at('main.js'), parts.map(f => fs.readFileSync(at('src', f), 'utf8')).join(''));
execFileSync(process.execPath, ['--check', at('main.js')], { stdio: 'inherit' });
console.log(`built main.js from ${parts.length} parts: ${fs.readFileSync(at('main.js'), 'utf8').split('\n').length - 1} lines`);

const { id } = JSON.parse(fs.readFileSync(at('manifest.json'), 'utf8'));
for (const vault of process.argv.slice(2)) {
  const dir = path.join(path.resolve(vault), '.obsidian', 'plugins', id);
  fs.mkdirSync(dir, { recursive: true });
  for (const f of ['main.js', 'manifest.json', 'styles.css', 'schema.json']) fs.copyFileSync(at(f), path.join(dir, f));
  console.log(`installed into ${dir}`);
}
