ProjectNotebook prototype: build D, built from the object definitions (3-4 Dec 2026).
Throwaway prototype, not product code. This copy is EMPTY: setup has not been run. It is the one to keep your own
notes in. The same plugin with test data: ../sample_vault/.

WHAT IT IS
An Obsidian vault (Obsidian 1.13.0 or later; checked in 1.15.1 on Linux, not on Windows) with one plugin,
"Project Notebook (build D)" (.obsidian/plugins/pn-buildd/). main.js is the whole plugin, readable; schema.json next
to it is generated from the design notes (not in this repository) and the plugin refuses to start if it cannot
read it. Its source, to change it: src/ and build.mjs in the repository root.
New in build D (compared with build C):
- Every type comes from the definitions: tasks, projects, areas, meetings, people, knowledge bases, notes, runbooks,
  write-ups, file paths and web links.
- Links with more than one end (owners, Notify when done, attendance, a project's areas and people, related work,
  knowledge "for") are small notes in Links/. Everything else is a property of the note.
- Every change is one action: it is checked against the rules first, written step by step with a journal outside the
  vault, and rolled back if anything fails (also after a crash, at the next start).
- Undo / Redo: Ctrl+Alt+Z / Ctrl+Alt+Shift+Z, the command "History (undo an earlier action)", and the Undo button on notices. An action is
  undone only if the notes it changed are still as it left them.
- Rules: things that are never allowed are refused with a message; things that are usually wrong ("no owner",
  "a project with no area") ask first, and you can say "Continue, and don't ask again". Those you continue past
  are listed in the Inbox until fixed.
- The pages (Home, Inbox, All projects, Meetings, People, Archive and every note's page) are drawn by the plugin.

WHAT A NEW USER SEES
1. Open this folder as a vault in Obsidian. Obsidian asks whether you trust the author of the vault: trust it (the
   plugin is switched on in the vault's settings).
2. "Welcome to Project Notebook" opens by itself:
   - Your name (needed): makes your person note; it is shown as "You" in lists and forms.
   - Your areas (optional, one per line): the parts of your work that never end, e.g. your section or a system you
     look after. Projects and routine work sit in areas. You can add areas later.
   - "Hide link notes from search": do this once yourself. Settings > Files and links > Excluded files > Manage,
     add the folder Links/ (the "Copy" button copies it). The plugin does not change this setting for you.
   - Set up, or Later (it asks again at the next start; the "Set up" button stays at the top of the Navigator).
3. Set up makes: Home, Inbox, All projects, Meetings, People, Archive, the knowledge base General Knowledge, your
   person note and your areas, as one action. Folders (Tasks/, Projects/...) appear when their first note is made.
4. Home opens, with short hints ("No projects yet. + New project"). The Navigator is in the left sidebar
   (ribbon icon "Project Notebook: Navigator", or the command "Open the Navigator", if you close it). "+ New" at its top is the way in.
5. The command "Set up Project Notebook" can be run again at any time: it puts back anything missing (a page you
   deleted, General Knowledge) and adds new areas; it never makes a second copy. A missing page is also put back at
   the next start.

WHAT TO TRY AFTER SETUP
1. + New > Project, with an area. Then on its page: + Task, a subtask (+ Subtask on the task: click a chip under
   "Parent's owners" to give it one owner), "Move under...", tick tasks, Ctrl+J to jump to any note, the order arrows.
2. Next action on a project page: worked out from the order, or "Pick" one. "Where I left off": Write.
3. A task with no owner: the form asks first. Look at the Inbox afterwards.
4. Undo the last thing (Ctrl+Alt+Z), Redo it, and open "History (undo an earlier action)" from the command palette.
5. + New > Meeting (attendees), + New > Person, "+ Knowledge" on a project (its first knowledge base is made for it).
6. Delete or Archive an area or project from its "..." button: the dialog says what is inside and asks about each
   kind of thing.
7. Change a title (command "Change title", or Edit): every link follows. Command "Check references" lists anything
   broken, for example after editing a note by hand.
8. Settings > Project Notebook: Undo history length, each "ask first" rule on or off with its exceptions.

NOT BUILT
Recurring meetings, external projects, turning "- [ ] text" lines into tasks, issues and requirements, daily and
weekly views and snapshots, email, sync features. Only checked on Linux (Windows: not checked). Obsidian's own
features (search, graph, backlinks) also see the link notes until you exclude Links/ (step 2 above).

Nothing here is decided: many choices in this prototype are defaults nobody has decided yet, and open questions
in the design notes (not in this repository).
