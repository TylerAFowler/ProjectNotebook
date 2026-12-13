// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { ObjectName, ExpectationId, RelName } from '../schema/schema-types';

export const VIEW = 'project-notebook-note';       // our note view's type
export const PANEL = 'project-notebook-panel';     // the Navigator (NavigatorPanel)
export const PREVIEW_CLOSE_MS = 100;               // a link preview closes this long after the mouse leaves it
export const STATE_DIR = '.project-notebook';      // plugin state in the vault (pins, Navigator, panel, exceptions)
// SQLite prototype round 2: notes the database holds are files of their own type, opened in our view, in one managed
// folder Obsidian indexes (a dot folder is ignored by Obsidian, so it cannot be STATE_DIR)
export const PNOTE = 'pnote';
export const MANAGED = 'project-notebook';
// round 3, decision 2: the plugin's views are `<View name>.pnview` files at the vault root, opened in their own view
// (PageView) and drawn by code: the file is only the view's address (it stays empty). Linkable, permanent: recreated
// when missing (at start-up, and as soon as the vault reports one deleted or renamed away)
export const PNVIEW = 'pnview';
export const PAGE_VIEW = 'project-notebook-page';
// round 2, decision 5: the managed folder's entry in Obsidian's Excluded files (a path prefix: the slash keeps a folder such
// as `project-notebook2/` out of it)
export const EXCLUDED_ENTRY = `${MANAGED}/`;
// round 2, decision 10: the last Obsidian version the plugin was tested with. A newer patch (1.15.2) warns once; a newer
// minor or major (1.16.0) stops the plugin's features until the user chooses "Continue anyway" for that version
export const TESTED_UP_TO = '1.15.1';
// the "…-has-home" expectations behind the Hanging switch, and the type each one is about
export const HANGING: Record<string, ObjectName> = { 'E-task-has-home': 'Task', 'E-project-in-area': 'Project', 'E-knowledge-has-home': 'Note', 'E-meeting-has-home': 'Meeting', 'E-series-has-home': 'RecurringMeeting', 'E-issue-has-home': 'Issue', 'E-requirement-has-home': 'Requirement' } satisfies Partial<Record<ExpectationId, ObjectName>>;
export const HANGING_LABEL: Record<string, string> = { 'E-task-has-home': 'Tasks', 'E-project-in-area': 'Projects', 'E-knowledge-has-home': 'Knowledge', 'E-meeting-has-home': 'Meetings', 'E-series-has-home': 'Series', 'E-issue-has-home': 'Issues', 'E-requirement-has-home': 'Requirements' } satisfies Partial<Record<ExpectationId, string>>;
export const PRIORITIES = ['', 'high', 'medium', 'low'];
// Fixed pages (made at setup). Round 3: the six views are `<View name>.pnview` files (PNVIEW), known by their path;
// Archive.md is still the schema's singleton (type: archive) as in round 2, a Markdown page holding one ```pn-page```
// block. The plugin draws everything.
export const PAGES = [
  { key: 'home', file: 'Home.pnview', title: 'Home', type: 'page' },
  { key: 'warnings', file: 'Warnings.pnview', title: 'Warnings', type: 'page' },
  { key: 'projects', file: 'Projects.pnview', title: 'Projects', type: 'page' },
  { key: 'meetings', file: 'Meetings.pnview', title: 'Meetings', type: 'page' },
  { key: 'people', file: 'People.pnview', title: 'People', type: 'page' },
  { key: 'knowledge', file: 'Knowledge.pnview', title: 'Knowledge', type: 'page' },
  { key: 'archive', file: 'Archive.md', title: 'Archive', type: 'archive' },
];
// The types the plugin creates and draws (the rest of the schema is defined but not built yet)
export const BUILT: readonly string[] = ['Task', 'Project', 'Area', 'Meeting', 'Person', 'Note', 'Runbook', 'WriteUp', 'FilePath', 'WebLink'] satisfies ObjectName[];
// The types the SQLite prototype keeps in its database (PLAN, SQLite prototype, decision 3: the core); the rest are not imported
// round 4, phase 4 (decision 13): log entries are objects of their own (LogEntry), on tasks only
export const IN_DATABASE: readonly string[] = ['Task', 'Project', 'Area', 'Person', 'LogEntry'] satisfies ObjectName[];
// round 4, phase 4 (decision 13): types shown only under their whole for now (a task's Log list): not in the Navigator, search,
// the `[[` / `@@` lists or other lists
export const UNLISTED: readonly string[] = ['LogEntry'] satisfies ObjectName[];
// shown wherever the screens would list or open a type outside the prototype
export const NOT_IN_PROTOTYPE = 'not in this prototype.';
export const KNOWLEDGE = ['Note', 'Runbook', 'WriteUp', 'FilePath', 'WebLink'] as const satisfies readonly ObjectName[];
export const KNOWLEDGE_LABEL: Record<string, string> = { Note: 'Note', Runbook: 'Runbook', WriteUp: 'Write-up', FilePath: 'File path', WebLink: 'Web link' } satisfies Record<typeof KNOWLEDGE[number], string>;
export const TYPE_LABEL: Record<string, string> = { Task: 'task', Project: 'project', Area: 'area', Meeting: 'meeting', Person: 'person', LogEntry: 'log entry', ...Object.fromEntries(KNOWLEDGE.map(k => [k, KNOWLEDGE_LABEL[k]!.toLowerCase()])) } satisfies Partial<Record<ObjectName, string>>;
export const RELATIONSHIP_LABEL: Record<string, string> = { Attendance: 'attendance at', KnowledgeFor: 'knowledge related to', KnowledgeIn: 'knowledge of', ProjectRelatedTo: 'related area of', MeetingIn: 'meeting of', NextAction: 'next action of', NotifyWhenDone: 'tell them about', ProjectInArea: 'area of', ProjectPerson: 'involved in', RelatedTo: 'related to', SubtaskOf: 'subtask of', TaskFromMeeting: 'action item from', TaskIn: 'task in', TaskOwner: 'owner of' } satisfies Partial<Record<RelName, string>>;
// sort keys for values that may be unreadable: text that cannot be read sorts last (nulls last, the user, 5 Dec 2026)
export const LAST = '\uffff';
export const NOT_REMOVED = `${STATE_DIR}/not-removed`;
