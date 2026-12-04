ProjectNotebook prototype: build D, the plugin's source (4 Dec 2026).
The plugin in the example vaults (examples/*/.obsidian/plugins/pn-buildd/) is built from these files. The vaults do
not need this folder to run: their main.js is the whole plugin.

FILES (paths from the repository root)
src/00-head.js ... src/80-plugin.js   the plugin in ten parts, joined in name order into main.js:
  00 shared helpers and the schema reader, 10 the store (relationships, accessors), 20 actions (change sets, journal,
  Undo / Redo), 30 rules (constraints, expectations, Inbox), 40 and 41 what each type does, 50 pages and lists,
  60 the Navigator, 70 forms and dialogs, 80 the plugin itself (start-up, commands, events)
manifest.json, styles.css             the plugin's manifest and stylesheet, used as they are
schema.json                           the object definitions as data (generated from the design notes, which are not
                                      in this repository); the plugin reads it at start-up
versions.json                         plugin version -> lowest Obsidian version it needs
build.mjs                             joins the parts into main.js (not committed) and checks it with node --check

tools/demo.js                         makes the demo vault (examples/demo_vault/) through the plugin's own functions: run it
                                      in Obsidian's developer console on a vault just set up with __pn.runSetup('Sam
                                      Carter', ['Crash Data Systems', 'Permits Portal'])
tools/mkdemo.mjs                      the same, driven from outside; needs a test driver that is not in this repository

TO CHANGE THE PLUGIN
Edit src/, then from the repository root: node build.mjs examples/empty_vault examples/demo_vault examples/sample_vault
(Node.js 18 or later). That builds main.js and installs main.js, manifest.json, styles.css and schema.json into each
vault named. The test scripts that checked it are not in this repository.
