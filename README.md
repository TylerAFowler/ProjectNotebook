(AI Draft, will update later)
# Project Notebook

An Obsidian plugin for keeping track of many projects at once: areas of work, projects, tasks with subtasks and
owners, meetings with action items, people, and knowledge (notes, runbooks, write-ups, file paths, web links). Every
page is drawn by the plugin from your notes; changes go through forms, can be undone, and are checked against a set of
rules so the notes stay consistent.

**Status: working prototype ("build D").** It works, but it is not finished: later versions may
change how notes are stored, and notes made with this version may not carry over. It is not in Obsidian's community
plugin directory yet. Desktop only; checked in Obsidian 1.15.1 on Linux.

| Path | What |
| ---- | ---- |
| `examples/empty_vault/` | **An empty vault with the plugin installed.** Copy it to start; the setup runs the first time you open it. |
| `examples/demo_vault/` | A small vault with invented, realistic-looking data, for showing what it does. |
| `examples/sample_vault/` | The same plugin with test data. |
| `src/` | The plugin's source, in ten parts (`src/README.txt` says what each does). |
| `manifest.json`, `styles.css`, `versions.json` | The plugin's manifest, stylesheet and version table, as in any Obsidian plugin. |
| `schema.json` | The object definitions the plugin reads at start-up. |
| `build.mjs` | Builds `main.js` from `src/`. |
| `tools/` | Scripts that made the demo vault. |

Each example vault has a `README.txt` with details.

## Try it
1. Copy `examples/empty_vault` out of the clone to where your vault should live.
2. Obsidian → **Open folder as vault** → pick that folder, and choose **Trust author and enable plugins**.
3. "Welcome to Project Notebook" opens: enter your name (and, optionally, your areas of work).

The Navigator in the left sidebar has everything: + New, Home, your areas, All projects, Meetings, People, Inbox and
Archive. To look around first, open a copy of `examples/demo_vault` the same way (its setup is already done).

Keep your vault outside the clone, so your notes never mix with the repo. To get a newer plugin after a pull, copy
the four files in `examples/empty_vault/.obsidian/plugins/pn-buildd/` over the same folder in your vault and restart
Obsidian.

## Build the plugin
```bash
node build.mjs                                              # joins src/ into main.js and checks it
node build.mjs examples/empty_vault examples/demo_vault examples/sample_vault # ... and installs it into those vaults
```
Needs Node.js 18 or later. `main.js` in the root is build output and is not committed; the example vaults carry their
own copy.
