Project Notebook: the sample vault, with test data (5 Dec 2026).
A working prototype, in development. The same plugin as ../empty_vault/ (the empty copy for your own notes); this copy
has setup done and test data made through the plugin's own functions, to look around and for the checks.

WHAT IT IS
An Obsidian vault (Obsidian 1.13.0 or later; checked in 1.15.1 on Linux, not on Windows) with one plugin,
"Project Notebook" (.obsidian/plugins/project-notebook/). What it does: ../empty_vault/README.txt, "WHAT IT IS".

WHAT A NEW USER SEES
This copy skips the welcome dialog (setup was done when the test data was made, with You = Alex Morgan and the areas
App Dev & Support and Crash Database). To see the setup itself, open ../empty_vault/; its README goes through it step by
step. Here: open the folder as a vault, trust the plugin when Obsidian asks, and Home opens with the Navigator in the
left sidebar.

TEST DATA
- Areas: App Dev & Support, Crash Database, HR, Traffic Engineering.
- Projects: Crash Dashboard Refresh (in two areas, Tom Becker involved, "where I left off" written), Crash Records API
  (next action picked, App Dev & Support as a related area), HR onboarding portal, Garden shed (personal, no area,
  made from the Projects view so it is left as it is), Old crash map (2024) (archived, with its task and a note).
- People: Alex Morgan (You), Tom Becker, Dana Ruiz, Priya Shah (archived).
- About 30 tasks: subtasks two levels deep, steps, tasks waiting on someone, routine work in an area, a task related
  to a project, a task in two projects, tasks with no home or no owner (Warnings).
- Meetings: Dashboard sync and Weekly AI meeting (past, with action items), Section staff meeting, HR portal kickoff
  (in a project and an area; 9 Dec: its record is locked until that day). Weekly AI meeting has no project or area.
- Knowledge: in projects and areas (a file path in two), one write-up related to a project, one note not sorted yet
  (Warnings), one made from the Knowledge view (left as it is).
Dates were set on 5 Dec 2026, so "overdue" and "coming up" depend on the day you open it.

WHAT TO TRY
1. Home: Next action and "Where I left off" per work project; Mine with "blocked by" and "waiting on" worked out.
2. Crash Dashboard Refresh: tasks in order, the chevron to drill into a task, Meetings, Knowledge, People.
3. Tick "Write the API changelog" (the picked next action of Crash Records API): the pick is cleared and the next
   one is worked out. Ctrl+Alt+Z puts both back.
4. Delete "Move the dashboard to the new map tiles" (it has subtasks: Trash them too / Move them up a level), then
   Undo. Change Tom Becker's title: every link follows; Undo.
5. Delete Crash Records API from its "..." button and choose "Delete everything": its own tasks go; "Agree the
   crash-count field names" stays in Crash Dashboard Refresh, the file path stays in Crash Database. Undo.
6. Archive Traffic Engineering: the tree shows the write-up going with it and Crash Dashboard Refresh staying active
   (it is also in App Dev & Support). Then open the write-up and Restore it: it offers to restore the area too.
7. Old crash map (2024): archived, read-only (Restore… instead of Edit). Traffic Engineering's page hides it behind
   "Show archived".
8. Navigator: open App Dev & Support, then Crash Dashboard Refresh, then a task, then a subtask; watch Current move
   one up each time and Recent keep the spot you left.
9. Add an action item to HR portal kickoff: refused until its day.
10. Warnings: everything with no project or area, or no owner, by kind.
11. Edit a note by hand (for example type a parent: that is the task's own subtask) and run "Check references".


Nothing here is decided: many choices in this prototype are defaults nobody has decided yet, and open questions
in the design notes (not in this repository).
