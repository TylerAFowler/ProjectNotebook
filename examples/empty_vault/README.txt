Project Notebook: the empty vault (5 Dec 2026).
A working prototype, in development. This copy is EMPTY: setup has not been run. It is the one to keep your own
notes in. The same plugin with test data: ../sample_vault/.

WHAT IT IS
An Obsidian vault (Obsidian 1.13.0 or later; checked in 1.15.1 on Linux, not on Windows) with one plugin,
"Project Notebook" (.obsidian/plugins/project-notebook/). main.js is the whole plugin, readable; schema.json next
to it is generated from the design notes (not in this repository) and the plugin refuses to start if it cannot
read it. Its source, to change it: src/ and build.mjs in the repository root.
What it does:
- Every type comes from the definitions: tasks, projects, areas, meetings, people, notes, runbooks, write-ups, file
  paths and web links.
- Several parents: a task, meeting or knowledge item can be in several projects and areas, a project in
  several areas, none of them the main one. A project can also name related areas. Each project or area keeps its own
  task order.
- Links with more than one end (owners, Notify when done, attendance, projects and areas, related work) are small
  notes in Links/. Everything else is a property of the note.
- Every change is one action: it is checked against the rules first, written step by step with a journal outside the
  vault, and rolled back if anything fails (also after a crash, at the next start).
- Undo / Redo: Ctrl+Alt+Z / Ctrl+Alt+Shift+Z, the command "History (undo an earlier action)", and the Undo button on notices. An action is
  undone only if the notes it changed are still as it left them.
- Rules: things that are never allowed are refused with a message; things that are usually wrong ("no owner") ask
  first, and you can say "Continue, and don't ask again". Things with no project or area ("hanging") do not ask when
  made; they and anything you continued past are listed in Warnings until fixed. Made from the Projects,
  Meetings or Knowledge views, they are left as they are on purpose.
- Archive: a thing is archived when it is archived itself, or when all of its parents are. Archive and
  Restore ask in one dialog with tick boxes and never change links. Archived things are read-only for the plugin's
  buttons and forms (Restore to change them); lists hide them behind "Show archived"; links to them read "(archived)".
- The Action palette (Ctrl+Shift+P): the open page's actions first, then every Project Notebook command.
- The pages (Home, Warnings, Projects, Meetings, People, Knowledge, Archive and every note's page)
  are drawn by the plugin. Knowledge is a table of all knowledge, with filters.
- The Navigator: Current (one up from the open note: a project's area, a task's project, a subtask's parent task,
  with its groups) and Recent (one entry per project or area you left, where you left it).

WHAT A NEW USER SEES
1. Open this folder as a vault in Obsidian. Obsidian asks whether you trust the author of the vault: trust it (the
   plugin is switched on in the vault's settings).
2. "Welcome to Project Notebook" opens by itself:
   - Your name (needed): makes your person note; it is shown as "You" in lists and forms.
   - Your areas (optional, one per line): the parts of your work that never end, e.g. your section or a system you
     look after. Projects and routine work sit in areas. You can add areas later.
   - "Hide link notes from search": do this once yourself. Settings > Files and links > Excluded files > Manage,
     add the folder Links/ (the "Copy" button copies it). The plugin does not change this setting for you.
   - Optional: Ctrl+P for the Action palette (Settings > Hotkeys; also do this yourself).
   - Set up, or Later (it asks again at the next start; the "Set up" button stays at the top of the Navigator).
3. Set up makes: Home, Warnings, Projects, Meetings, People, Knowledge, Archive, your person note
   and your areas, as one action. Folders (Tasks/, Projects/...) appear when their first note is made.
4. Home opens, with short hints ("No projects yet. + New project"). The Navigator is in the left sidebar
   (ribbon icon "Project Notebook: Navigator", or the command "Open the Navigator", if you close it). "+ New" at its top is the way in.
5. The command "Set up Project Notebook" can be run again at any time: it puts back anything missing (a page you
   deleted) and adds new areas; it never makes a second copy. A missing page is also put back at
   the next start.

WHAT TO TRY AFTER SETUP
1. + New > Project, with an area. Then on its page: + Task, a subtask (+ Subtask on the task: click a chip under
   "Parent's owners" to give it one owner), "Move under...", tick tasks, Ctrl+J (the Navigation palette) to jump to
   any note, the order arrows.
2. Next action on a project page: worked out from the order, or "Pick" one. "Where I left off": Write.
3. A task with no owner: the form asks first. Look at Warnings afterwards.
4. Undo the last thing (Ctrl+Alt+Z), Redo it, and open "History (undo an earlier action)" from the command palette.
5. + New > Meeting (attendees), + New > Person, "+ Knowledge" on a project. A task in two projects: type both in
   "Projects and areas".
6. Delete or Archive an area or project from its "..." button (or the Action palette): Delete says what is only inside
   it ("Delete everything" deletes only that) and what is also elsewhere; Archive shows the tree with tick boxes.
7. Change a title (command "Change title", or Edit): every link follows. Command "Check references" lists anything
   broken, for example after editing a note by hand.
8. Settings > Project Notebook: Undo history length; the Warnings checks: Hanging items on or off, then each
   type, with the things left as they are.

Nothing here is decided: many choices in this prototype are defaults nobody has decided yet, and open questions
in the design notes (not in this repository).
