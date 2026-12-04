ProjectNotebook prototype: build D with test data (3-4 Dec 2026).
Throwaway prototype, not product code. The same plugin as ../empty_vault/ (the empty copy for your own notes); this copy
has setup done and test data made through the plugin's own functions, to look around and for the checks.

WHAT IT IS
An Obsidian vault (Obsidian 1.13.0 or later; checked in 1.15.1 on Linux, not on Windows) with one plugin,
"Project Notebook (build D)" (.obsidian/plugins/pn-buildd/). What build D is: ../empty_vault/README.txt, "WHAT IT IS".

WHAT A NEW USER SEES
This copy skips the welcome dialog (setup was done when the test data was made, with You = Alex Morgan and the areas
App Dev & Support and Crash Database). To see the setup itself, open ../empty_vault/; its README goes through it step by
step. Here: open the folder as a vault, trust the plugin when Obsidian asks, and Home opens with the Navigator in the
left sidebar.

TEST DATA
- Areas: App Dev & Support, Crash Database, HR, Traffic Engineering.
- Projects: Crash Dashboard Refresh (in two areas, Tom Becker involved, "where I left off" written), Crash Records API
  (next action picked), HR onboarding portal, Garden shed (personal, no area: it is in the Inbox).
- People: Alex Morgan (You), Tom Becker, Dana Ruiz, Priya Shah (inactive).
- About 30 tasks: subtasks two levels deep, steps, tasks waiting on someone, routine work in an area, a task related
  to a project, tasks with no home or no owner (Inbox).
- Meetings: Dashboard sync and Weekly AI meeting (past, with action items), Section staff meeting, HR portal kickoff
  (9 Dec: its record is locked until that day).
- Knowledge: General Knowledge (a note, a write-up), "Crash Dashboard Refresh knowledge" with a web link and a nested
  knowledge base, "Crash Database runbooks" (a runbook and a file path), one note not sorted yet (Inbox).
Dates were set on 3 Dec 2026, so "overdue" and "coming up" depend on the day you open it.

WHAT TO TRY
1. Home: Next action and "Where I left off" per work project; Mine with "blocked by" and "waiting on" worked out.
2. Crash Dashboard Refresh: tasks in order, the chevron to drill into a task, Meetings, Knowledge, People.
3. Tick "Write the API changelog" (the picked next action of Crash Records API): the pick is cleared and the next
   one is worked out. Ctrl+Alt+Z puts both back.
4. Delete "Move the dashboard to the new map tiles" (it has subtasks: Trash them too / Move them up a level), then
   Undo. Change Tom Becker's title: every link follows; Undo.
5. Delete the area App Dev & Support from its "..." button and choose "Delete everything": its routine work and
   meeting go, Crash Dashboard Refresh stays in Traffic Engineering. Undo.
6. Archive HR: it asks about HR onboarding portal. Archive page, then Unarchive.
7. Add an action item to HR portal kickoff: refused until its day.
8. Inbox: every "usually wrong" thing, by kind.
9. Edit a note by hand (for example type a parent: that is the task's own subtask) and run "Check references".

NOT BUILT
As in ../empty_vault/README.txt: recurring meetings, external projects, "- [ ] text" conversion, issues and
requirements, daily and weekly views, email, sync features; Windows not checked. The Undo history lives outside the
vault (on Windows in %LOCALAPPDATA%\ProjectNotebook\), so it starts empty on your machine.

Nothing here is decided: many choices in this prototype are defaults nobody has decided yet, and open questions
in the design notes (not in this repository).
