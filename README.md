# Project Notebook

An Obsidian plugin for keeping track of many projects at once. Every page is drawn by the plugin from your notes; changes go through forms, can be undone, and are checked against a set of rules so the notes stay consistent.

**Status: working prototype, in development.** Later versions may change how notes are stored, and notes made with this version may not carry over. Not in Obsidian's community plugin directory yet. Desktop only; checked in Obsidian 1.15.1 on Linux, not yet on Windows.

## Overview

### Objects
Each object is one note, named by an ID (`P-20261205-…`) with its title inside, so titles can change freely.

| Object | What it's for |
| --- | --- |
| **Area** | A part of your work that never ends: your section, a system you look after. Holds projects, routine work, meetings and knowledge. |
| **Project** | A piece of work with an end. Holds tasks (in order, with a **next action**), meetings and knowledge; keeps a **where I left off** note and the people involved. Can be in several areas. |
| **Task** | Something to do, with owners, status, due date and people to tell when it's done. Can be in several projects and areas, and can hold subtasks and small steps. "Waiting on" and "blocked by" are worked out from who owns the subtasks. |
| **Meeting** | One meeting: date, attendees (invited, absent, extra) and its action items (tasks). |
| **Person** | Someone you work with. You are a person too ("You"), made at setup. |
| **Knowledge** | Reference material, in five kinds: **note**, **runbook** (how to do a recurring job), **write-up**, **file path** (with a Copy button) and **web link**. Can be in several projects and areas, or in none. |

### Our own components (what they replace)

| Component                      | Replaces                                          | What it does                                                                                                                                                                                                                            |
| ------------------------------ | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Project Notebook view**      | Obsidian's editor and reading view, for our notes | Draws each note as a page: its facts, buttons for what you can do, and lists of what's in it. A setting switches it off.                                                                                                                |
| **Navigator** (left sidebar)   | The file explorer                                 | + New, Home, **Current** (where you are, one level up, with its tasks, meetings, knowledge and people), **Recent** (the spot you left in each project or area), your areas, the views below, and pins.                                  |
| **Forms** (+ New, Edit)        | Typing properties by hand                         | Every field in one dialog, with pickers that search by title and can make a new person on the spot.                                                                                                                                     |
| **Action palette**             | The command palette                               | The open page's actions first, then every Project Notebook command.                                                                                                                                                                     |
| **Navigation palette**         | The quick switcher                                | Finds any note by its **title** (the file names are IDs).                                                                                                                                                                               |
| **`@@` links**                 | Typing `[[…]]`                                    | Type `@@` and part of a title in a note's text to link to it by title.                                                                                                                                                                  |
| **Undo, Redo and History**     | Ctrl+Z, for our actions                           | Each change (a form, a delete, a move) is one action you can undo or redo, even across notes; History undoes an earlier one.                                                                                                            |
| **Archive and Delete dialogs** | Deleting or moving files                          | Show what is inside, with tick boxes. Archived things are hidden behind "Show archived" and read-only for the plugin until restored; something also in an active place stays active. Delete keeps anything that is also somewhere else. |
| **Checks** (Settings)          | —                                                 | Rules: some things are refused (a project inside a project, a loop of subtasks); things that are usually wrong are listed in **Warnings**. Each check can be switched off.                                                              |

### Views

| View                                           | What it does                                                                                                                                                 |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Home**                                       | Your work projects with their next action and where you left off; your tasks (**Mine**), **Waiting on others**, **Others waiting on me**, upcoming meetings. |
| **Warnings**                                   | Things with no project or area, tasks with no owner, repeated titles, one section per kind. Fix each one, or "Leave it as it is".                            |
| **Projects**                                   | Every project, with filters (text, area, work or personal) and an "Include archive" box.                                                                     |
| **Meetings**                                   | Every meeting, with filters.                                                                                                                                 |
| **People**                                     | Everyone, with the open tasks they own and the ones to tell them about.                                                                                      |
| **Knowledge**                                  | All knowledge in one table, with filters (text, kind, project or area).                                                                                      |
| **Archive**                                    | Everything archived on its own, by type, each with Restore….                                                                                                 |
| **Area, project, task, meeting, person pages** | Each object's own page: what it holds, in order, with archived things behind "Show archived".                                                                |

## Recommended keybinds

| Command                              | Default          | Recommended                                                                              |
| ------------------------------------ | ---------------- | ---------------------------------------------------------------------------------------- |
| Project Notebook: Action palette     | Ctrl+Shift+P     | **Ctrl+P**, and Obsidian's "Command palette: Open command palette" to Ctrl+Shift+P       |
| Project Notebook: Navigation palette | Ctrl+J           | Keep, or Ctrl+O and move Obsidian's "Quick switcher: Open quick switcher" to another key |
| Project Notebook: Undo last action   | Ctrl+Alt+Z       | Keep                                                                                     |
| Project Notebook: Redo               | Ctrl+Alt+Shift+Z | Keep                                                                                     |

Set them in Settings › Hotkeys. Inside the Navigation palette and `@@`, Alt+A includes archived notes.

## The example vaults

| Vault                    | What it is                                                                                                                          | Use it for                             |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `examples/empty_vault/`  | The plugin with no notes; setup runs the first time you open it.                                                                    | Starting your own vault.               |
| `examples/demo_vault/`   | Invented, realistic-looking work (two areas, projects, meetings, people, knowledge); setup already done, nothing broken on purpose. | Showing someone what the plugin does.  |
| `examples/sample_vault/` | Test data that covers the edge cases: a task in two projects, an archived project and person, things in Warnings.                   | Trying features and checking a change. |

Each one has a `README.txt` with what's in it and what to try.

## Getting started
You need Obsidian 1.13.0 or later (desktop) and, to build, Node.js 18 or later.

1. **Clone the repo:**
   ```bash
   git clone https://github.com/TylerAFowler/ProjectNotebook.git
   cd ProjectNotebook
   ```
2. **Build the plugin** (optional: the example vaults already carry a built copy; needed after changing `src/`):
   ```bash
   node build.mjs                                                                # joins src/ into main.js and checks it
   node build.mjs examples/empty_vault examples/demo_vault examples/sample_vault  # ... and installs it into the vaults
   ```
   `main.js` in the root is build output and is not committed.
3. **Make your vault:** copy `examples/empty_vault` out of the clone to where your vault should live (so your notes never mix with the repo).
4. **Open it:** Obsidian › Open folder as vault › pick that folder › **Trust author and enable plugins**.
5. **Set up:** "Welcome to Project Notebook" opens: enter your name and, optionally, your areas. It also shows two
   things to do yourself once: hide `Links/` from search (Settings › Files and links › Excluded files) and the keybinds above.
6. Start from **+ New** at the top of the Navigator.

## License

Copyright 2026 Tyler Fowler

Apache License 2.0: see [`LICENSE`](LICENSE). Using the plugin in your own vault asks nothing of you. If you share the code, changed or not, including commercially, keep the license, the copyright notices and the credit lines in [`NOTICE`](NOTICE), and mark the files you changed. It also gives you a license to any patents contributors hold on what they contributed.