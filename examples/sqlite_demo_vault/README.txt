Project Notebook: the SQLite prototype vault, round 5 (13 Dec 2026).

!! WARNING: NEVER COPY THIS PLUGIN INTO A REAL VAULT !!
This plugin keeps your notes in a database and REMOVES THEIR FILES. At the first start every task, project, area,
person and log entry note (the .pnote files in the project-notebook folder) is read into the database and its file
deleted, for good (not to the trash): the notes then live only in the database file .project-notebook/notebook.db. A
note's file exists again only while its tab is open, and is deleted when the tab closes. Use it only in a copy of this
folder.

WHAT THIS IS
The fifth try-out of a different design for Project Notebook, built on a side branch. A database (SQLite, inside the
vault) is the record. As in round 4, a note's file holds only what you may edit as text (its properties, its own text,
its sections' texts); everything else is drawn by the plugin from the database. Round 5 takes that to the whole page:
the plugin builds every notebook page in one standard layout, as if onto a blank page each time. The code was written
to answer questions about this design, not to be kept. Round 4's vault is ../sqlite-r4/, round 3's ../sqlite-r3/,
round 2's ../sqlite-r2/, round 1's ../sqlite/.

It is the demo vault (You = Sam Carter, a developer; two areas, four projects, five people, all invented), converted
once to round 5's form (no "# Title" lines, headings turned into sections, each task's Log lines turned into log
entries, and no pn-view block in any note), with the round 5 plugin installed and turned on, before its first start.
Dates were set on 5 Dec 2026, so due dates move into the past as time goes on.

WHAT ROUND 5 CHANGES (against round 4)
- The whole page is the plugin's. A notebook page is always, from the top: the properties, the drawn block (the facts
  line with its buttons, then the type's lists: a task's Subtasks, a project's Tasks, Meetings, Knowledge, People and
  Related work, an area's Projects and Routine work, and so on), the note's own text, its sections, and on a task its
  Log. The drawn block is no longer a ```pn-view block in the note's text: nothing in the file stands for it, so no
  edit of the text can remove it. It is drawn in Live Preview, Source mode and Reading view alike.
- Sections have visible controls on their headers: a fold arrow at the left and a ⋯ button at the right with Rename,
  Add subsection and Delete (Delete is refused while the section has subsections). Reading view has the fold arrow
  only. Round 4's commands (Ctrl+P: "Add section at the cursor", "Add subsection at the cursor", "Rename this section",
  "Delete this section") are still there.
- Sections fold: the arrow hides a section's text and its subsections, in the editor and in Reading view. Folds are
  not kept when the note is closed.
- Nested sections look nested without being indented: each section is a frame with a shaded header row, and a
  subsection's frame sits inside its parent's (a few pixels in), a little darker per level, like nested rows of a
  table.
- Reading view draws section headers correctly now (round 4 drew some twice, or none after a full redraw of a long
  note, or old ones while the file was "changed outside").
- A note whose own text is empty shows "Text above the sections: click to write" above its first section: a click
  opens a line there for text that belongs to the note itself, not to a section.
- Log entries are edited in place on their task's page. After the task's sections comes a drawn Log header ("+ Add
  progress note") and then each entry, newest first: a drawn header (fold arrow, date, type, title, an open button,
  ⋯ with Open, Edit details, Delete) with the entry's text right below it, typed in the task's own editor. Saving the
  task (Ctrl+S, or closing its tab) saves the changed entry texts too, in the same single step. Title, date and type
  are never text: change them with Edit details.
- An entry open in its own tab and on its task's page at the same time: only one place edits it at a time. While one
  place has unsaved typing in the entry, the other shows it read-only ("being edited in another tab"); after Ctrl+S
  there, the other place shows the new text at once and can be edited again.

HOW TO OPEN
Work on a copy of this folder, so you can start again: the first start changes the folder. Open the copy as a vault in
Obsidian 1.15.1 (desktop) and trust the plugin when asked. The first start reads the 136 .pnote files (50 tasks,
projects, areas and people, 5 log entries, 81 link notes) into the database and removes them (well under a second);
Home opens with the Navigator on the left. Meetings, knowledge, their link notes in Links/ and Archive.md stay Markdown
files. Notes open in Reading view (this vault's setting); switch to editing with the pencil at the top right.
Checked on Linux only (13 Dec 2026, Obsidian 1.15.1). Windows was not tested.

The plugin was tested up to Obsidian 1.15.1. On a newer patch (1.15.2 and so on) it warns once and works. On a newer
minor version (1.16 or later) it stops: a notice says so, nothing is opened or written, and it offers "Export to
files" (every note as a Markdown file in a new folder) and "Continue anyway" (asks first; remembered for that
version). To try it as tested, turn off Settings > General > Automatic updates and use 1.15.1.

WHAT TO TRY
1. The whole page. Open "Crash Data Systems" from the Navigator, then a task (Ctrl+J, type "crash map", Enter). The
   drawn block sits right below the properties in Reading view, Live Preview and Source mode. In Live Preview press
   Ctrl+A (it selects the text below the properties) and Delete, or paste over it: the drawn block and the section
   headers stay; Ctrl+Z brings the text back (closing the tab would save the empty text). Open the note's file in
   another editor while its tab is open (project-notebook/<ID>.pnote): it holds the properties and the texts only. In
   Source mode Ctrl+A selects the properties too: delete them and the page shows an error bar above the drawn parts,
   nothing is saved, and Ctrl+Z puts them back.
2. Section controls. On "Add the crash map" in Live Preview, click ⋯ on "Notes": Add subsection, give it a name; type
   in it. Click ⋯ again: Rename, or Delete (its text joins the section above). Type "## Next steps" on a line of its own
   and press Enter: the line becomes a section (round 4's shortcut, still there).
3. Folding and the nested look. Click the arrow left of a section's name: its text and subsections fold away; click
   again to unfold. Do the same in Reading view. Make a subsection of a subsection and look at the frames, in the dark
   and in the light theme.
4. Log entries in place. Open "Build the county and road filters" (it came with two entries from its old Log lines;
   "Agree the dashboard filters with Traffic Safety" and "Build the checkout page" have entries too). Scroll to Log:
   each entry's text is right there; type into one, press Ctrl+S: the entry is saved with the task ("Saved to the
   notebook"; Ctrl+Alt+Z undoes it as one step). Press "+ Add progress note" on the Log header: a title (needed), Tab,
   a text, Enter: the new entry appears at the top of the Log with the cursor in its text; keep typing. Use an entry's
   ⋯ for Edit details (title, date, type) or Delete (Ctrl+Alt+Z brings it back).
5. The two-tab rule. Ctrl+click the open button at the right of an entry's header: the entry opens as its own note in
   a new tab (a plain click opens it in the same tab, as a link does). Type there without saving and go back to the
   task's tab: that entry is marked "being edited in another tab" and refuses typing. Press Ctrl+S in the entry's tab:
   the task's page shows the new text at once. Then the other way round: type in the entry on the task's page, and the
   entry's own tab is read-only until you save the task. (Drag one tab to the side to see both at once.)
6. Saving: Obsidian saves the open file as usual; the database does not change yet. Ctrl+S checks the note and saves it
   into the database; closing the tab does the same and removes its file. Ctrl+Alt+Z (Undo last action) undoes a save
   as one step ("Edits to <title>"); Ctrl+Alt+Shift+Z redoes it.
7. Section links (as round 4): type [[, then "Crash dashboard rebuild", then #, and pick "What it is": the link is
   drawn as "Crash dashboard rebuild › What it is" and follows renames.
8. A file changed outside the plugin: with a note open, change its .pnote file in another editor and save. The tab
   gets the red bar "Changed outside Project Notebook", its section headers go, nothing is saved. Press Discard changes
   (the note comes back from the database) or Keep as the note's text (that text becomes the note's own text; its
   sections are dropped; Undo brings them back).
9. Actions: Ctrl+Shift+P (Action palette): new task, move, archive, delete, change title. "History (undo an earlier
   action)" lists every step; Undo works after a restart too.
10. Home's task sections (the follow-up after your test). Home lists only your own work tasks: "Open" (no status or in
   progress), "Needed by others" (someone else is on "Notify when done"; these also show in Open or Held up) and "Held
   up" (status blocked or waiting, or a worked-out "blocked by" / "waiting on" when no status is set; blocked first).
   A set status decides the section. Each is sorted: overdue, due today, in progress before no status, due date (none
   last), the task's In order number in its projects (none last), title. Change a task's status in its row: it moves
   to its new section and place at once.

WHAT ROUND 5 GETS WRONG, AND OTHER LIMITS (details: the write-up's "What round 5 caused")
- Two undo histories (as round 4): Ctrl+Z (the editor's undo) never takes back what the plugin wrote into an open note
  (a status set by an action, a new entry added from the page, the aliases after a retitle), and the plugin's Undo of
  a save (Ctrl+Alt+Z) can take typed text out of an open editor.
- No keyboard way to the fold arrows or the ⋯ buttons, and no fold command. Obsidian's own "Fold all" / "Unfold all"
  and the Outline pane know nothing of the plugin's sections (the Outline says "No headings found").
- In Live Preview a table, a callout or an embed inside a section sits outside the frame lines (a gap beside it);
  Reading view frames them.
- Once the place for the note's own text is opened, the line cannot be removed by editing: an empty own text is saved
  as an empty line.
- A line typed right before an entry (at the very end of the text above it) is drawn in Reading view as one paragraph
  with the entry's first line, under the entry's header. The editor and the saved texts are right.
- "Keep as the note's text" on a task with entries puts the entries' texts into the task's own text as well (they stay
  entries too).
- A note whose file holds neither properties nor any text (Source mode: select all, Delete) shows nothing in Reading
  view; the editor still draws every part, nothing is saved, Discard changes brings it back. While the red bar shows,
  no section or entry headers are drawn.
- While a task's page is open, the [[ list's "#" for that task also offers headings typed inside its entries.
- The Archive (a Markdown page) shows its ```pn-page block as raw text in Live Preview until the cursor leaves it.
- From round 4, unchanged: a retitle by an action reloads every tab of the note (the cursor is lost); Ctrl+S stops
  saving to the notebook in a tab after Obsidian's find / replace was used in it (close and reopen the tab); while you
  type a title, the tab and inline title keep the old one until the note is reopened; section links are long and
  unreadable in Source mode, and Export keeps them as #^<section ID>; log entries are reachable only from their task
  (search, the [[ list and the Navigator do not list them); two entries made within the same second may be listed in
  either order; an entry whose task: line is deleted by hand belongs to no task and nothing reports it; deleting a
  person leaves [[<ID>.pnote]] links pointing at nothing; deleting or adding a section renumbers every section after
  it; properties may come back in a different order, and the properties (YAML) are plain editable text in Source mode.
- Meetings, recurring meetings, knowledge, email, issues and requirements: their pages and lists say "not in this
  prototype". Their notes stay Markdown files and are not in the database.
- Obsidian's own features see none of the notebook's notes: a .pnote is not Markdown to Obsidian, so its search, graph,
  backlinks, tags, embeds and hover previews have nothing of them. The plugin's Navigation palette, its [[ list, the
  pages and the Navigator are the way in. Deleting or renaming a .pnote by hand is not handled.
- Known from earlier rounds: a person who attends a meeting cannot be deleted. (A task list hidden while empty now
  appears when it gains tasks: fixed in the follow-up.)

WHERE THE DETAILS ARE
The write-up (decisions, checks, measurements, what round 5 caused, answers): research/sqlite-prototype.md in the
project folder, section "Round 5". Choices Claude made on its own: research/sqlite-prototype-questions.md (round 5:
#319-333 planned, #334 on made during the build). The plugin's source, how to rebuild it and the conversion script:
../sqlite-r5-source/.
