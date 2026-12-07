// Builds the plugin: bundles src/ (entry src/ProjectNotebook.ts) into main.js with esbuild, as Obsidian's sample plugin
// does. esbuild only strips the types; the type check is separate: npm run typecheck.
//   node build.mjs                      build main.js (ignored by Git)
//   node build.mjs examples/demo_vault ...    build, then install the plugin into each vault given
import fs from 'node:fs';
import path from 'node:path';
import { builtinModules } from 'node:module';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const root = path.dirname(fileURLToPath(import.meta.url));
const at = (...p) => path.join(root, ...p);

await esbuild.build({
  absWorkingDir: root, // main.js names each module by its path from here, so the output is the same wherever it is built
  banner: {
    js: '/* Project Notebook: bundled by esbuild from the TypeScript source in src/.\n'
      + ' * Copyright 2026 Tyler Fowler. Licensed under the Apache License, Version 2.0.\n'
      + ' * https://github.com/TylerAFowler/ProjectNotebook */',
  },
  entryPoints: [at('src', 'ProjectNotebook.ts')],
  bundle: true,
  // provided by Obsidian at run time, never bundled
  external: [
    'obsidian', 'electron',
    '@codemirror/autocomplete', '@codemirror/collab', '@codemirror/commands', '@codemirror/language', '@codemirror/lint',
    '@codemirror/search', '@codemirror/state', '@codemirror/view',
    '@lezer/common', '@lezer/highlight', '@lezer/lr',
    ...builtinModules,
  ],
  format: 'cjs',
  target: 'es2021',
  logLevel: 'warning',
  outfile: at('main.js'),
});
console.log(`built main.js: ${fs.readFileSync(at('main.js'), 'utf8').split('\n').length - 1} lines`);

const { id } = JSON.parse(fs.readFileSync(at('manifest.json'), 'utf8'));
for (const vault of process.argv.slice(2)) {
  const dir = path.join(path.resolve(vault), '.obsidian', 'plugins', id);
  fs.mkdirSync(dir, { recursive: true });
  for (const f of ['main.js', 'manifest.json', 'styles.css', 'schema.json']) fs.copyFileSync(at(f), path.join(dir, f));
  console.log(`installed into ${dir}`);
}
