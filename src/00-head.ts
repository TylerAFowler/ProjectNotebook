// Project Notebook, built from the object definitions (schema.json, generated from the design notes): the schema in
// code, one relationship engine (pointers and link notes, in-memory indexes), transactions with a journal outside the
// vault, Undo / Redo from the journal history, rules (constraints and expectations), containers and archive,
// knowledge, a first-run setup and pages drawn by the plugin. Undocumented Obsidian calls and page-structure reads are
// only the approved ones, each guarded so the plugin carries on without it.
import { getIconIds, moment as obsidianMoment } from 'obsidian';
import type { App } from 'obsidian';
import type Moment from 'moment';
import type { Store } from './10-store';
import type { Journal } from './20-tx';
import type { Rules } from './30-rules';
import type {
  ObjectName, InterfaceName, SingletonName, RelName, LinkNoteRelName, RuleId, ExpectationId, PropName,
} from './schema-types';

// Obsidian's types declare `moment` as `import * as Moment`, which TypeScript 6 (interop always on) cannot call; at run
// time it is the moment function. Typed here with moment's own types; every part imports moment from this file.
// Delete the cast when Obsidian's types are fixed.
export const moment = obsidianMoment as unknown as typeof Moment;
export type MomentT = Moment.Moment;

// Undocumented Obsidian members, each approved one by one and checked after every Obsidian update (U1, U16: the rows
// of that checklist).
// Only these may be used, only through undocumented('<row>', obj), and each is optional: Obsidian may remove it, so
// every use must be guarded (`?.`) and the plugin carries on without it.
interface Undocumented {
  U1: { updateTitle?(): void };   // Workspace: refresh the window title
  U16: { hide?(): void };         // HoverPopover: close a link preview
}
export const undocumented = <R extends keyof Undocumented>(row: R, o: object) => o as Undocumented[R];

// A note's properties as read from Obsidian: anything a person may have typed, so every value is checked before use
export type Fm = Record<string, unknown>;

export interface Settings {
  you: string; setupDone: boolean; undoHistory: number; muted: string[]; hangingOff: boolean;
  restoreOnBack: boolean; restoreMode: string; statuses: string[];
  ownView: boolean; brokenLinkCreates: boolean; aliasPickObsidian: boolean; homeAtStart: boolean;
}

// What the core (store, transactions, rules) uses of the plugin. The plugin class implements it (step 3).
export interface Host {
  app: App;
  store: Store;
  journal: Journal;
  rules: Rules;
  settings: Settings;
  busy: number;
  debug: { failAtStep: number; pauseAtStep: number; pauseMs: number };
  ownWrites: Map<string, number>;
  trash: Map<string, string>;          // .trash: ID -> path of its newest copy
  note(ev: string, extra?: unknown): void;
  bump(): void;
  save(): Promise<void>;
  writeState(name: string, data: unknown): Promise<void>;
  awaitIndexed(path: string): Promise<unknown>;
  resolveWaiters(path: string): void;
  refreshTrash(): Promise<void>;
  titleOf(id: string): string;
  titleGroups(): Map<string, string[]>;
  pageKeyOf(id: string): string | null;
}

const SCHEMA_VERSION = 1;
export const DEFAULTS: Settings = {
  you: '', setupDone: false, undoHistory: 100, muted: [], hangingOff: false,
  restoreOnBack: true, restoreMode: 'back', statuses: ['in progress', 'waiting', 'blocked', 'cancelled'],
  ownView: true, brokenLinkCreates: false, aliasPickObsidian: false, homeAtStart: true,
};
export const VIEW = 'project-notebook-note';       // our note view's type
export const PANEL = 'project-notebook-panel';     // the Navigator (NavigatorView)
export const PREVIEW_CLOSE_MS = 100;               // a link preview closes this long after the mouse leaves it
export const STATE_DIR = '.project-notebook';      // plugin state in the vault (pins, Navigator, panel, exceptions)
// the "…-has-home" expectations behind the Hanging switch, and the type each one is about
export const HANGING: Record<string, ObjectName> = { 'E-task-has-home': 'Task', 'E-project-in-area': 'Project', 'E-knowledge-has-home': 'Note', 'E-meeting-has-home': 'Meeting', 'E-series-has-home': 'RecurringMeeting', 'E-issue-has-home': 'Issue', 'E-requirement-has-home': 'Requirement' } satisfies Partial<Record<ExpectationId, ObjectName>>;
export const HANGING_LABEL: Record<string, string> = { 'E-task-has-home': 'Tasks', 'E-project-in-area': 'Projects', 'E-knowledge-has-home': 'Knowledge', 'E-meeting-has-home': 'Meetings', 'E-series-has-home': 'Series', 'E-issue-has-home': 'Issues', 'E-requirement-has-home': 'Requirements' } satisfies Partial<Record<ExpectationId, string>>;
export const LOG_TYPES = ['work', 'issue', 'discussion', 'decision', 'next', 'delay'];
export const PRIORITIES = ['', 'high', 'medium', 'low'];
// Fixed pages (singletons with fixed names, made at setup). type: page + page: <key>; Archive.md is the schema's
// singleton (type: archive). Each holds one ```pn-page``` block; the plugin draws everything.
export const PAGES = [
  { key: 'home', file: 'Home.md', title: 'Home', type: 'page' },
  { key: 'warnings', file: 'Warnings.md', title: 'Warnings', type: 'page' },
  { key: 'projects', file: 'Projects.md', title: 'Projects', type: 'page' },
  { key: 'meetings', file: 'Meetings.md', title: 'Meetings', type: 'page' },
  { key: 'people', file: 'People.md', title: 'People', type: 'page' },
  { key: 'knowledge', file: 'Knowledge.md', title: 'Knowledge', type: 'page' },
  { key: 'archive', file: 'Archive.md', title: 'Archive', type: 'archive' },
];
// The types the plugin creates and draws (the rest of the schema is defined but not built yet)
export const BUILT: readonly string[] = ['Task', 'Project', 'Area', 'Meeting', 'Person', 'Note', 'Runbook', 'WriteUp', 'FilePath', 'WebLink'] satisfies ObjectName[];
export const KNOWLEDGE = ['Note', 'Runbook', 'WriteUp', 'FilePath', 'WebLink'] as const satisfies readonly ObjectName[];
export const KNOWLEDGE_LABEL: Record<string, string> = { Note: 'Note', Runbook: 'Runbook', WriteUp: 'Write-up', FilePath: 'File path', WebLink: 'Web link' } satisfies Record<typeof KNOWLEDGE[number], string>;
export const TYPE_LABEL: Record<string, string> = { Task: 'task', Project: 'project', Area: 'area', Meeting: 'meeting', Person: 'person', ...Object.fromEntries(KNOWLEDGE.map(k => [k, KNOWLEDGE_LABEL[k]!.toLowerCase()])) } satisfies Partial<Record<ObjectName, string>>;
export const REL_LABEL: Record<string, string> = { Attendance: 'attendance at', KnowledgeFor: 'knowledge related to', KnowledgeIn: 'knowledge of', ProjectRelatedTo: 'related area of', MeetingIn: 'meeting of', NextAction: 'next action of', NotifyWhenDone: 'tell them about', ProjectInArea: 'area of', ProjectPerson: 'involved in', RelatedTo: 'related to', SubtaskOf: 'subtask of', TaskFromMeeting: 'action item from', TaskIn: 'task in', TaskOwner: 'owner of' } satisfies Partial<Record<RelName, string>>;

export const today = () => moment().format('YYYY-MM-DD');
export const nowStamp = () => moment().format('YYYY-MM-DDTHH:mm:ss');
export const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms));
export const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const arr = (v: unknown): unknown[] => Array.isArray(v) ? v : v === undefined || v === null || v === '' ? [] : [v];
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export const cap = (s: string) => s ? s[0]!.toUpperCase() + s.slice(1) : s;
export const norm = (s: unknown) => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
export const fmPart = (s: string) => s.match(/^---\n[\s\S]*?\n---\n?/)?.[0] || '';
// Object.keys / Object.entries keeping the key type of a record whose keys are a fixed list
export const keysOf = <K extends string>(o: Partial<Record<K, unknown>>) => Object.keys(o) as K[];
export const entriesOf = <K extends string, V>(o: Partial<Record<K, V>>) => Object.entries(o) as [K, V][];
// on screen or within 400px of it (a hidden copy measures 0 high)
export function nearView(el: HTMLElement) {
  if (!el.isConnected) return false;
  const r = el.getBoundingClientRect(), h = el.ownerDocument.defaultView?.innerHeight || 0;
  return r.height > 0 && r.bottom > -400 && r.top < h + 400;
}
export function iconOr(...names: [string, ...string[]]): string { try { const ids = new Set(getIconIds()); return names.find(n => ids.has(n) || ids.has('lucide-' + n)) || names[names.length - 1]!; } catch { return names[0]; } }

// ---------- dates in words (conversations 1 and 2): past dates for progress notes, coming dates for Due ----------
export function parsePast(s: string | null | undefined): MomentT | null {
  s = (s || '').trim().toLowerCase(); const now = moment().startOf('day'); let m: RegExpMatchArray | null;
  if (!s || s === 'today') return now;
  if (s === 'yesterday') return now.clone().subtract(1, 'day');
  if (s === 'tomorrow') return now.clone().add(1, 'day');
  if ((m = s.match(/^(\d+)\s*days?\s*ago$/))) return now.clone().subtract(Number(m[1]), 'days');
  const wd = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  if ((m = s.match(/^(?:last\s+)?([a-z]{3})[a-z]*$/)) && wd.includes(m[1]!)) { const d = now.clone(); while (d.day() !== wd.indexOf(m[1]!)) d.subtract(1, 'day'); return d; }
  const d = moment(s, ['YYYY-MM-DD', 'M/D/YYYY', 'M/D', 'D MMM', 'D MMM YYYY', 'MMM D', 'MMM D YYYY'], true);
  return d.isValid() ? d : null;
}
export type DueParse = { empty: true; d?: undefined; bad?: undefined } | { d: MomentT; empty?: undefined; bad?: undefined } | { bad: true; d?: undefined; empty?: undefined };
export function parseDue(s: string | null | undefined): DueParse {
  s = (s || '').trim().toLowerCase();
  if (!s) return { empty: true };
  const now = moment().startOf('day'); let m: RegExpMatchArray | null;
  if (s === 'today' || s === 't') return { d: now };
  if (s === 'tomorrow' || s === 'tm') return { d: now.clone().add(1, 'day') };
  if (s === 'next week') return { d: now.clone().add(1, 'week').startOf('isoWeek') };
  if ((m = s.match(/^(?:in\s+)?(\d+)\s*(d|days?|w|weeks?)$/))) return { d: now.clone().add(Number(m[1]), m[2]![0] === 'w' ? 'weeks' : 'days') };
  const wd = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  if ((m = s.match(/^(next\s+)?([a-z]{3})[a-z]*$/)) && wd.includes(m[2]!)) { const d = now.clone().add(1, 'day'); while (d.day() !== wd.indexOf(m[2]!)) d.add(1, 'day'); if (m[1]) d.add(1, 'week'); return { d }; }
  let d = moment(s, ['YYYY-MM-DD', 'M/D/YYYY', 'D MMM YYYY', 'MMM D YYYY'], true);
  if (!d.isValid()) { d = moment(s, ['M/D', 'D MMM', 'MMM D'], true); if (d.isValid() && d.isBefore(now)) d.add(1, 'year'); }
  return d.isValid() ? { d } : { bad: true };
}
// meeting dates: words in both directions
export function parseWhen(s: string | null | undefined): DueParse { const t = (s || '').trim().toLowerCase(); if (!t) return { d: moment().startOf('day') }; if (t === 'yesterday' || /\bago$/.test(t)) { const d = parsePast(t); return d ? { d } : { bad: true }; } return parseDue(t); }

// =====================================================================================================
// The schema in code (step 1): research/objects/schema.json, written by generate.py and copied into the plugin
// folder. The plugin refuses to start on a schema it cannot read.
// =====================================================================================================
// The shape of schema.json (generate.py writes it; Schema.check refuses one that does not fit)
export interface AttrDef { name: string; type: string }
export interface ObjectDef {
  type: string; prefix: string; folder: string; implements: string[]; attributes: AttrDef[]; sections: string[]; states: string[];
}
export interface RelEnd { type: string; name: string; many: string; types: string[] }
export interface RelDef {
  name: RelName; // added when the schema is read
  from: RelEnd; to: RelEnd;
  how_many: 'OneToOne' | 'OneToMany' | 'ManyToMany';
  kind: 'Composition' | 'Aggregation' | 'Association';
  storage: { form: 'Pointer' | 'LinkNote' | 'ObsidianIndex'; property?: string };
  link_attributes: AttrDef[]; ordering: string; hooks: string[];
}
export interface RuleDef { type: 'Constraint' | 'Expectation'; objects: string[]; relationships: string[]; exclusive: string[] }
export interface LinkNotesDef { folder: string; id_prefix: string; note_type: string; properties: Record<string, string> }
export interface SchemaJson {
  schema_version: number; generated: string; shared: Record<string, unknown>;
  objects: Record<ObjectName, ObjectDef>;
  interfaces: Record<InterfaceName, { extends: string[]; members: string[] }>;
  relationships: Record<RelName, RelDef>;
  rules: Record<RuleId, RuleDef>;
  singletons: Record<SingletonName, { note: string; type: string }>;
  link_notes: LinkNotesDef;
  properties: Record<PropName, string>;
}
const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

export class Schema {
  raw: SchemaJson;
  objects: Record<ObjectName, ObjectDef>;
  relationships: Record<RelName, RelDef>;
  rules: Record<RuleId, RuleDef>;
  byType = new Map<string, ObjectName>(); // `type:` value -> object name
  prefixes: string[];
  idRe: RegExp;
  pointersOf = new Map<string, RelDef[]>(); // object name -> its pointer relationships
  linkRels = new Map<LinkNoteRelName, RelDef>();
  linkNotes: LinkNotesDef;
  singletons: Record<SingletonName, { note: string; type: string }>;
  constructor(raw: SchemaJson) {
    this.raw = raw;
    this.objects = raw.objects; this.relationships = raw.relationships; this.rules = raw.rules;
    for (const [n, o] of entriesOf(this.objects)) this.byType.set(o.type, n);
    this.prefixes = Object.values(this.objects).map(o => o.prefix).concat([raw.link_notes.id_prefix]);
    const alt = [...new Set(this.prefixes.map(p => p.replace(/-$/, '')))].sort((a, b) => b.length - a.length).join('|');
    this.idRe = new RegExp(`^(${alt})-\\d{8}-\\d{6}-[a-z0-9]{3}$`);
    // pointer relationships per object name; link-note relationships by name
    for (const [rn, r] of entriesOf(this.relationships)) {
      r.name = rn;
      if (r.storage.form === 'Pointer') for (const t of r.from.types) { const l = this.pointersOf.get(t) || []; l.push(r); this.pointersOf.set(t, l); }
      if (r.storage.form === 'LinkNote') this.linkRels.set(rn as LinkNoteRelName, r);
    }
    this.linkNotes = raw.link_notes;
    this.singletons = raw.singletons;
  }
  static check(raw: unknown): string[] {
    const bad: string[] = [];
    if (!isRecord(raw)) return ['not a JSON object'];
    if (raw.schema_version !== SCHEMA_VERSION) bad.push(`schema_version is ${String(raw.schema_version)}, this plugin reads ${SCHEMA_VERSION}`);
    for (const k of ['objects', 'relationships', 'rules', 'link_notes', 'singletons', 'properties']) if (!isRecord(raw[k])) bad.push(`"${k}" is missing`);
    if (bad.length) return bad;
    const objects = raw.objects as Record<string, unknown>, rels = raw.relationships as Record<string, unknown>, rules = raw.rules as Record<string, unknown>;
    const names = new Set([...Object.keys(objects), ...Object.keys(raw.singletons as Record<string, unknown>)]);
    for (const [n, o] of Object.entries(objects)) {
      if (!isRecord(o) || !o.type || !o.prefix || !o.folder) bad.push(`object ${n} lacks type, prefix or folder`);
      if (!isRecord(o) || !Array.isArray(o.attributes)) bad.push(`object ${n} has no attribute list`);
    }
    for (const b of BUILT) if (!objects[b]) bad.push(`object ${b} (built here) is missing`);
    for (const [n, r] of Object.entries(rels)) {
      if (!isRecord(r)) { bad.push(`relationship ${n} is not an object`); continue; }
      for (const side of ['from', 'to']) {
        const e = r[side];
        if (!isRecord(e) || !e.name || !Array.isArray(e.types)) { bad.push(`relationship ${n}: "${side}" end is incomplete`); continue; }
        for (const t of e.types) if (!names.has(t)) bad.push(`relationship ${n}: unknown type ${String(t)}`);
      }
      if (!['OneToOne', 'OneToMany', 'ManyToMany'].includes(String(r.how_many))) bad.push(`relationship ${n}: how_many "${String(r.how_many)}"`);
      if (!['Composition', 'Aggregation', 'Association'].includes(String(r.kind))) bad.push(`relationship ${n}: kind "${String(r.kind)}"`);
      if (!isRecord(r.storage) || !['Pointer', 'LinkNote', 'ObsidianIndex'].includes(String(r.storage.form))) bad.push(`relationship ${n}: storage`);
      else if (r.storage.form === 'Pointer' && !r.storage.property) bad.push(`relationship ${n}: a pointer needs a property`);
      if (!Array.isArray(r.link_attributes)) bad.push(`relationship ${n}: no link attribute list`);
    }
    for (const need of ['TaskOwner', 'SubtaskOf', 'TaskIn', 'ProjectInArea', 'ProjectRelatedTo', 'KnowledgeIn', 'ArchivedIn', 'Attendance', 'NotifyWhenDone', 'RelatedTo', 'KnowledgeFor', 'ProjectPerson', 'MeetingIn', 'TaskFromMeeting', 'NextAction'] satisfies RelName[])
      if (!rels[need]) bad.push(`relationship ${need} (built here) is missing`);
    for (const [n, r] of Object.entries(rules)) if (!isRecord(r) || !['Constraint', 'Expectation'].includes(String(r.type))) bad.push(`rule ${n}: type "${isRecord(r) ? String(r.type) : ''}"`);
    return bad;
  }
  // the object name of a `type:` value (read from a note, so anything)
  nameOfType(type: unknown): ObjectName | null { return typeof type === 'string' ? this.byType.get(type) || null : null; }
  implements(name: string | null, iface: string) { return !!name && (name === iface || !!this.objects[name as ObjectName]?.implements.includes(iface)); }
  isRel(n: unknown): n is RelName { return typeof n === 'string' && Object.prototype.hasOwnProperty.call(this.relationships, n); }
  rel(n: RelName) { return this.relationships[n]; }
  isSingleton(id: string): id is SingletonName { return Object.prototype.hasOwnProperty.call(this.singletons, id); }
}

// =====================================================================================================
// Links. Plugin-written links are a bare [[ID]]: titles are drawn from the ID, so a rename writes only the renamed note.
// =====================================================================================================
const LINK_RE = /^\s*\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]*))?\]\]\s*$/;
export type LinkParts = { bad: true; text: string } | { bad?: undefined; target: string; text: string; raw: string; isLink: boolean };
export function linkParts(value: unknown): LinkParts | null {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') return { bad: true, text: JSON.stringify(value) };
  const m = value.match(LINK_RE);
  const target = (m ? m[1]! : value).trim();
  return { target, text: m && m[2] ? m[2] : target, raw: value, isLink: !!m };
}
