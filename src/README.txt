Project Notebook: the plugin's source.
The plugin in the example vaults (examples/*/.obsidian/plugins/project-notebook/) is built from these files. The vaults do
not need this folder to run: their main.js is the whole plugin.

FILES (paths from the repository root)
src/00-head.ts ... src/80-plugin.ts   the plugin in ten TypeScript modules; src/80-plugin.ts is the entry point that
  esbuild bundles into main.js. 00 shared helpers and the schema reader, 10 the store (relationships, accessors),
  20 actions (change sets, journal, Undo / Redo), 30 rules (constraints, expectations, Warnings), 40 and 41 what each
  type does, 50 pages and lists, 60 the Navigator, 70 forms and dialogs, 80 the plugin itself (start-up, commands,
  events)
src/schema-types.ts                   types only: the object, relationship and rule names and each type's properties,
                                      generated together with schema.json from the design notes (do not edit; the
                                      generator is not in this repository)
src/obsidian-1.15.1.d.ts              types only: the parts of Obsidian 1.15.1's API that the official types package
                                      (obsidian 1.14.4) lacks; delete it when moving to the 1.16 types
manifest.json, styles.css             the plugin's manifest and stylesheet, used as they are
schema.json                           the object definitions as data (generated from the design notes, which are not
                                      in this repository); the plugin reads it at start-up
versions.json                         plugin version -> lowest Obsidian version it needs
build.mjs                             bundles src/ into main.js (not committed) with esbuild
package.json, package-lock.json       the build tools (TypeScript, esbuild, Obsidian's types, ESLint with Obsidian's lint
                                      rules); npm install puts them in node_modules/ (not committed)
tsconfig.json                         the type check settings (npm run typecheck)
eslint.config.mjs                     the lint settings: Obsidian's recommended rules (npm run lint)

tools/demo.js                         makes the demo vault (examples/demo_vault/) through the plugin's own functions: run it
                                      in Obsidian's developer console on a vault just set up with __pn.runSetup('Sam
                                      Carter', ['Crash Data Systems', 'Permits Portal'])
tools/mkdemo.mjs                      the same, driven from outside; needs a test driver that is not in this repository

TO CHANGE THE PLUGIN
Once, from the repository root (Node.js 20.19, 22.13 or 24 and later): npm install
Then edit src/, and from the repository root: node build.mjs examples/empty_vault examples/demo_vault examples/sample_vault
That builds main.js and installs main.js, manifest.json, styles.css and schema.json into each vault named. esbuild only
removes the types; npm run typecheck checks them, in strict mode, every part. npm run lint checks the code
against Obsidian's recommended lint rules (run it from the repository root, so manifest.json and package.json are
checked too). Values read from notes are typed unknown
until checked: a property typed by hand can hold anything. Import moment from 00-head, not from obsidian (see the
comment there). Obsidian functions that are not in its public API are called only through undocumented('<row>', obj)
from 00-head: each one is listed there, was approved on its own, and must be guarded (?.) so the plugin carries on if a
later Obsidian removes it. The test scripts that checked it are not in this repository.
