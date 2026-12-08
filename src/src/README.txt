Project Notebook: the plugin's source.
The plugin in the example vaults (examples/*/.obsidian/plugins/project-notebook/) is built from these files. The vaults do
not need this folder to run: their main.js is the whole plugin.

FILES (paths from the repository root)
src/ProjectNotebook.ts                the plugin class, the entry point that esbuild bundles into main.js (start-up,
                                      commands, events)
src/<folder>/                         the rest, one class per file, named after it; the folders follow the design
                                      (objects, interfaces, relationships, rules, concepts) and then the screens:
  objects/       behaviour per object (Task, Project, Area, Meeting, Person) and what every object shares (Shared,
                 Titles, Properties); reading property values (propertyValues)
  interfaces/    behaviour of the design's interfaces (IWorkItem, IProject, IContainer, IKnowledge, IArchivable)
  concepts/      the design's concepts: transactions (change sets, journal), Undo, Archive, Ordering, You
                 (the bundles in objects/, interfaces/ and concepts/ are mixed into the plugin class)
  relationships/ the relationship engine: the store and its indexes
  rules/         the rules engine, and one file per rule in constraints/ and expectations/
  schema/        the object definitions in code: the schema.json reader and its generated types
  views/         the dashboards and index pages drawn in notes (pn-view blocks), task lists, drawing helpers
  components/    our replacements for Obsidian's views (the Navigator; the note view every note opens in)
  palettes/      search-and-pick lists (find a note, actions, pick one)
  dialogs/       pop-ups: questions, choices, reports, the Undo history
  forms/         create and edit forms, progress notes, the first-run setup
  editor/        additions inside Obsidian's editor (link titles in Live Preview, the @@ link list)
  settings/      the settings and their tab
  shared/        constants, dates, small helpers
  obsidian/      what the plugin relies on from Obsidian beyond its public types (see below)
src/schema/schema-types.ts            types only: the object, relationship and rule names and each type's properties,
                                      generated together with schema.json from the design notes (do not edit; the
                                      generator is not in this repository)
src/obsidian/obsidian-1.15.1.d.ts     types only: the parts of Obsidian 1.15.1's API that the official types package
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
until checked: a property typed by hand can hold anything. Import moment from shared/dates, not from obsidian (see
the comment there). Obsidian functions that are not in its public API are called only through undocumented('<row>',
obj) from obsidian/undocumented: each one is listed there, was approved on its own, and must be guarded (?.) so the
plugin carries on if a later Obsidian removes it. The test scripts that checked it are not in this repository.
