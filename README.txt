ProjectNotebook prototype: build D, the plugin's source (4 Dec 2026).
The plugin in ../build-d/ and ../build-d-sample/ (.obsidian/plugins/pn-buildd/) is built from these files. The vaults
do not need this folder to run: their main.js is the whole plugin.

FILES
src/00-head.js ... src/80-plugin.js   the plugin in ten parts, joined in that order into main.js:
  00 shared helpers and the schema reader, 10 the store (relationships, accessors), 20 actions (change sets, journal,
  Undo / Redo), 30 rules (constraints, expectations, Inbox), 40 and 41 what each type does, 50 pages and lists,
  60 the Navigator, 70 forms and dialogs, 80 the plugin itself (start-up, commands, events)
src/styles.css, src/manifest.json     copied as they are
schema.json                           the object definitions as data (generated from the design notes, which are not
                                      in this repository); the plugin reads it at start-up
build.sh                              joins the parts into plugin/main.js, copies the three files above, checks the
                                      result with node --check

demo.js                               makes the demo vault (../build-d-demo/) through the plugin's own functions: run it
                                      in Obsidian's developer console on a vault just set up with __pn.runSetup('Sam
                                      Carter', ['Crash Data Systems', 'Permits Portal'])
mkdemo.mjs                            the same, driven from outside; needs a test driver that is not in this repository

TO CHANGE THE PLUGIN
Edit src/, run build.sh (bash and Node.js), copy plugin/* into a vault's .obsidian/plugins/pn-buildd/, and remove
plugin/ afterwards (build output). The test scripts that checked it are not in this repository.
