// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { ObjectName, ExpectationId, RelName } from '../schema/schema-types';

// ==== GROUP: View types and state folder ====
// What: view type names, the preview close delay, the state folder
// Kind: Definition (constants)
// Why grouped: names Obsidian knows the plugin by
export const VIEW = 'project-notebook-note';       // our note view's type
export const PANEL = 'project-notebook-panel';     // the Navigator (NavigatorPanel)
export const PREVIEW_CLOSE_MS = 100;               // a link preview closes this long after the mouse leaves it
export const STATE_DIR = '.project-notebook';      // plugin state in the vault (pins, Navigator, panel, exceptions)
// ==== END GROUP: View types and state folder ====
// ==== GROUP: Files the plugin owns ====
// What: the .pnote and .pnview types, the managed folder and its Excluded files entry, the tested Obsidian version
// Kind: Definition (constants)
// Why grouped: what decides where the plugin's files go
// notes the database holds are files of their own type, opened in our view, in one managed
// folder Obsidian indexes (a dot folder is ignored by Obsidian, so it cannot be STATE_DIR)
export const PNOTE = 'pnote';
export const MANAGED = 'project-notebook';
// the plugin's views are `<View name>.pnview` files at the vault root, opened in their own view
// (PageView) and drawn by code: the file is only the view's address (it stays empty). Linkable, permanent: recreated
// when missing (at start-up, and as soon as the vault reports one deleted or renamed away)
export const PNVIEW = 'pnview';
export const PAGE_VIEW = 'project-notebook-page';
// the managed folder's entry in Obsidian's Excluded files (a path prefix: the slash keeps a folder such
// as `project-notebook2/` out of it)
export const EXCLUDED_ENTRY = `${MANAGED}/`;
// the last Obsidian version the plugin was tested with. A newer patch (1.15.2) warns once; a newer
// minor or major (1.16.0) stops the plugin's features until the user chooses "Continue anyway" for that version
export const TESTED_UP_TO = '1.15.1';
// ==== END GROUP: Files the plugin owns ====
// ==== GROUP: Rules and fixed pages ====
// What: the Hanging expectations, priorities, the fixed pages
// Kind: Definition (constants)
// Why grouped: lists the screens use
// the "…-has-home" expectations behind the Hanging switch, and the type each one is about
export const HANGING: Record<string, ObjectName> = { 'E-task-has-home': 'Task', 'E-project-in-area': 'Project', 'E-knowledge-has-home': 'Note', 'E-meeting-has-home': 'Meeting', 'E-series-has-home': 'RecurringMeeting', 'E-issue-has-home': 'Issue', 'E-requirement-has-home': 'Requirement' } satisfies Partial<Record<ExpectationId, ObjectName>>;
export const HANGING_LABEL: Record<string, string> = { 'E-task-has-home': 'Tasks', 'E-project-in-area': 'Projects', 'E-knowledge-has-home': 'Knowledge', 'E-meeting-has-home': 'Meetings', 'E-series-has-home': 'Series', 'E-issue-has-home': 'Issues', 'E-requirement-has-home': 'Requirements' } satisfies Partial<Record<ExpectationId, string>>;
export const PRIORITIES = ['', 'high', 'medium', 'low'];
// the fixed pages (made at setup): the six views are `<View name>.pnview` files, known by their path; Archive.md is the
// schema's singleton, a Markdown page holding one pn-page block. The plugin draws everything
export const PAGES = [
  { key: 'home', file: 'Home.pnview', title: 'Home', type: 'page' },
  { key: 'warnings', file: 'Warnings.pnview', title: 'Warnings', type: 'page' },
  { key: 'projects', file: 'Projects.pnview', title: 'Projects', type: 'page' },
  { key: 'meetings', file: 'Meetings.pnview', title: 'Meetings', type: 'page' },
  { key: 'people', file: 'People.pnview', title: 'People', type: 'page' },
  { key: 'knowledge', file: 'Knowledge.pnview', title: 'Knowledge', type: 'page' },
  { key: 'archive', file: 'Archive.md', title: 'Archive', type: 'archive' },
];
// ==== END GROUP: Rules and fixed pages ====
// ==== GROUP: Types and labels ====
// What: built types, types in the database, unlisted types, knowledge types, labels, sort and folder constants
// Kind: Definition (constants; per-concept lists)
// Why grouped: which concepts the plugin knows and what they are called
// The types the plugin creates and draws (the rest of the schema is defined but not built yet)
export const BUILT: readonly string[] = ['Task', 'Project', 'Area', 'Meeting', 'Person', 'Note', 'Runbook', 'WriteUp', 'FilePath', 'WebLink'] satisfies ObjectName[];
// the types the SQLite prototype keeps in its database; the rest are not imported
export const IN_DATABASE: readonly string[] = ['Task', 'Project', 'Area', 'Person', 'LogEntry'] satisfies ObjectName[];
// types shown only under their whole for now (a task's Log): not in the Navigator, search,
// the `[[` / `@@` lists or other lists
export const UNLISTED: readonly string[] = ['LogEntry'] satisfies ObjectName[];
// shown wherever the screens would list or open a type outside the prototype
export const NOT_IN_PROTOTYPE = 'not in this prototype.';
export const KNOWLEDGE = ['Note', 'Runbook', 'WriteUp', 'FilePath', 'WebLink'] as const satisfies readonly ObjectName[];
export const KNOWLEDGE_LABEL: Record<string, string> = { Note: 'Note', Runbook: 'Runbook', WriteUp: 'Write-up', FilePath: 'File path', WebLink: 'Web link' } satisfies Record<typeof KNOWLEDGE[number], string>;
export const TYPE_LABEL: Record<string, string> = { Task: 'task', Project: 'project', Area: 'area', Meeting: 'meeting', Person: 'person', LogEntry: 'log entry', ...Object.fromEntries(KNOWLEDGE.map(k => [k, KNOWLEDGE_LABEL[k]!.toLowerCase()])) } satisfies Partial<Record<ObjectName, string>>;
export const RELATIONSHIP_LABEL: Record<string, string> = { Attendance: 'attendance at', KnowledgeFor: 'knowledge related to', KnowledgeIn: 'knowledge of', ProjectRelatedTo: 'related area of', MeetingIn: 'meeting of', NextAction: 'next action of', NotifyWhenDone: 'tell them about', ProjectInArea: 'area of', ProjectPerson: 'involved in', RelatedTo: 'related to', SubtaskOf: 'subtask of', TaskFromMeeting: 'action item from', TaskIn: 'task in', TaskOwner: 'owner of' } satisfies Partial<Record<RelName, string>>;
// sort keys for values that may be unreadable: text that cannot be read sorts last (nulls last)
export const LAST = '\uffff';
export const NOT_REMOVED = `${STATE_DIR}/not-removed`;
// ==== END GROUP: Types and labels ====
