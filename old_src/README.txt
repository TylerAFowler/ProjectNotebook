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
  concepts/      the design's concepts: transactions (change sets; the transaction manager: one at a time, the rows in
                 one SQLite transaction with the Undo history, then the notes written from it), Undo, Archive,
                 Ordering, You; working copies (SQLite prototype: a note's file exists only while a tab shows it,
                 written from the database when it opens, imported on every save, deleted when its last tab closes;
                 a file the database refuses waits as "blocked" and the app reads that note from it)
                 (the bundles in objects/, interfaces/ and concepts/ are mixed into the plugin class)
  relationships/ the relationship engine: the store and its indexes, loaded from the database (SQLite prototype: the
                 database's objects and links in memory, reloaded after each transaction; notes the database does not
                 hold read from Obsidian's index; types outside the prototype not read)
  database/      the database layer (SQLite prototype), the only code that talks to SQLite: the connection
                 (Database: <vault>/.project-notebook/notebook.db through Node's built-in node:sqlite, one connection,
                 WAL, closed on unload), the tables generated from schema.json (Layout, with the constraints as SQLite
                 constraints and triggers; ruleTriggers for the rules that name their own relationships; sql for
                 quoting), the search table (FTS5 over title, aliases, type word and body, kept in step by triggers;
                 Database.search), and the one-time import of a vault's notes into an empty database (NoteImport)
  rules/         the rules engine, and one file per rule in constraints/ and expectations/
  schema/        the object definitions in code: the schema.json reader and its generated types
  views/         the dashboards and index pages the plugin draws (round 5: an object's drawn block at the top of its
                 page, outside its text; the views' pages; the Archive's pn-page block), task lists, drawing helpers;
                 how sections look (sectionLook: nested frames, header rows with a fold arrow and a menu) and a note's
                 sections in Reading view (ReadingSections: headers redrawn from the marks, folding; a task's Log too);
                 how a task's Log looks (logLook: the Log header and each log entry's header, after the sections)
  components/    our replacements for Obsidian's views (the Navigator; the note view every note opens in)
  palettes/      search-and-pick lists (find a note, actions, pick one); the Navigation palette finds notes through
                 the database's search table (words and starts of words in title, aliases, type word and body; the
                 earlier fuzzy title match when that finds nothing); @@ keeps the fuzzy title match
  dialogs/       pop-ups: questions, choices, reports, the Undo history
  forms/         create and edit forms, progress notes, the first-run setup
  editor/        additions inside Obsidian's editor (link titles in Live Preview, the @@ link list, section markers with
                 their headers, folding and the place for a note's own text; a task's log entries edited in place after
                 its sections; the page's layout: the drawn block at the top of a notebook note's page)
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
The plugin needs node:sqlite at run time (Obsidian desktop 1.15.1's Electron has it; without it the plugin says so and
does not start). Its database is <vault>/.project-notebook/notebook.db (with -wal and -shm files next to it while open);
it is made and filled from the notes at the first start, and can be opened with any SQLite browser. After that the
notes of tasks, projects, areas, people and their link notes are working copies: their files are removed at start-up
unless a tab shows them, and come back when opened (the table working_copy lists the ones that exist). Pages, Archive and
the types outside the prototype keep their files.
Then edit src/, and from the repository root: node build.mjs examples/empty_vault examples/demo_vault examples/sample_vault
That builds main.js and installs main.js, manifest.json, styles.css and schema.json into each vault named. esbuild only
removes the types; npm run typecheck checks them, in strict mode, every part. npm run lint checks the code
against Obsidian's recommended lint rules (run it from the repository root, so manifest.json and package.json are
checked too). Values read from notes are typed unknown
until checked: a property typed by hand can hold anything. Import moment from shared/dates, not from obsidian (see
the comment there). Obsidian functions that are not in its public API are called only through undocumented('<row>',
obj) from obsidian/undocumented: each one is listed there, was approved on its own, and must be guarded (?.) so the
plugin carries on if a later Obsidian removes it. The test scripts that checked it are not in this repository.
