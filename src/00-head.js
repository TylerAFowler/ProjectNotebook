// Project Notebook, built from the object definitions (schema.json, generated from the design notes): the schema in
// code, one relationship engine (pointers and link notes, in-memory indexes), transactions with a journal outside the
// vault, Undo / Redo from the journal history, rules (constraints and expectations), containers and archive,
// knowledge, a first-run setup and pages drawn by the plugin. Undocumented Obsidian calls and page-structure reads are
// only the approved ones, each guarded so the plugin carries on without it.
const { Plugin, ItemView, setIcon, getIconIds, Modal, ConfirmationModal, Notice, Menu, SuggestModal, EditorSuggest, PluginSettingTab, Setting, moment, parseYaml, stringifyYaml, normalizePath, AbstractInputSuggest, TFile, TFolder, MarkdownRenderChild, MarkdownView, Component, prepareFuzzySearch, renderMatches, editorLivePreviewField, editorInfoField, FileSystemAdapter } = require('obsidian');
const { StateField, RangeSetBuilder, Transaction } = require('@codemirror/state');
const { Decoration, EditorView, ViewPlugin, WidgetType } = require('@codemirror/view');
const nodeFs = require('fs'), nodePath = require('path'), nodeOs = require('os'), nodeCrypto = require('crypto');

const SCHEMA_VERSION = 1;
const DEFAULTS = {
  you: '', setupDone: false, undoHistory: 100, muted: [], hangingOff: false,
  restoreOnBack: true, restoreMode: 'back', statuses: ['in progress', 'waiting', 'blocked', 'cancelled'],
  ownView: true, brokenLinkCreates: false, aliasPickObsidian: false, homeAtStart: true,
};
const VIEW = 'project-notebook-note';       // our note view's type
const PANEL = 'project-notebook-panel';     // the Navigator (NavigatorView)
const PREVIEW_CLOSE_MS = 100;               // a link preview closes this long after the mouse leaves it
const STATE_DIR = '.project-notebook';      // plugin state in the vault (pins, Navigator, panel, exceptions)
// the "…-has-home" expectations behind the Hanging switch, and the type each one is about
const HANGING = { 'E-task-has-home': 'Task', 'E-project-in-area': 'Project', 'E-knowledge-has-home': 'Note', 'E-meeting-has-home': 'Meeting', 'E-series-has-home': 'RecurringMeeting', 'E-issue-has-home': 'Issue', 'E-requirement-has-home': 'Requirement' };
const HANGING_LABEL = { 'E-task-has-home': 'Tasks', 'E-project-in-area': 'Projects', 'E-knowledge-has-home': 'Knowledge', 'E-meeting-has-home': 'Meetings', 'E-series-has-home': 'Series', 'E-issue-has-home': 'Issues', 'E-requirement-has-home': 'Requirements' };
const LOG_TYPES = ['work', 'issue', 'discussion', 'decision', 'next', 'delay'];
const PRIORITIES = ['', 'high', 'medium', 'low'];
// Fixed pages (singletons with fixed names, made at setup). type: page + page: <key>; Archive.md is the schema's
// singleton (type: archive). Each holds one ```pn-page``` block; the plugin draws everything.
const PAGES = [
  { key: 'home', file: 'Home.md', title: 'Home', type: 'page' },
  { key: 'warnings', file: 'Warnings.md', title: 'Warnings', type: 'page' },
  { key: 'projects', file: 'Projects.md', title: 'Projects', type: 'page' },
  { key: 'meetings', file: 'Meetings.md', title: 'Meetings', type: 'page' },
  { key: 'people', file: 'People.md', title: 'People', type: 'page' },
  { key: 'knowledge', file: 'Knowledge.md', title: 'Knowledge', type: 'page' },
  { key: 'archive', file: 'Archive.md', title: 'Archive', type: 'archive' },
];
// The types the plugin creates and draws (the rest of the schema is defined but not built yet)
const BUILT = ['Task', 'Project', 'Area', 'Meeting', 'Person', 'Note', 'Runbook', 'WriteUp', 'FilePath', 'WebLink'];
const KNOWLEDGE = ['Note', 'Runbook', 'WriteUp', 'FilePath', 'WebLink'];
const KNOWLEDGE_LABEL = { Note: 'Note', Runbook: 'Runbook', WriteUp: 'Write-up', FilePath: 'File path', WebLink: 'Web link' };
const TYPE_LABEL = { Task: 'task', Project: 'project', Area: 'area', Meeting: 'meeting', Person: 'person', ...Object.fromEntries(KNOWLEDGE.map(k => [k, KNOWLEDGE_LABEL[k].toLowerCase()])) };
const REL_LABEL = { Attendance: 'attendance at', KnowledgeFor: 'knowledge related to', KnowledgeIn: 'knowledge of', ProjectRelatedTo: 'related area of', MeetingIn: 'meeting of', NextAction: 'next action of', NotifyWhenDone: 'tell them about', ProjectInArea: 'area of', ProjectPerson: 'involved in', RelatedTo: 'related to', SubtaskOf: 'subtask of', TaskFromMeeting: 'action item from', TaskIn: 'task in', TaskOwner: 'owner of' };

const today = () => moment().format('YYYY-MM-DD');
const nowStamp = () => moment().format('YYYY-MM-DDTHH:mm:ss');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const arr = v => Array.isArray(v) ? v : v === undefined || v === null || v === '' ? [] : [v];
const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const norm = s => String(s ?? '').toLowerCase().replace(/\s+/g, ' ').trim();
const fmPart = s => s.match(/^---\n[\s\S]*?\n---\n?/)?.[0] || '';
// on screen or within 400px of it (a hidden copy measures 0 high)
function nearView(el) {
  if (!el.isConnected) return false;
  const r = el.getBoundingClientRect(), h = el.ownerDocument.defaultView?.innerHeight || 0;
  return r.height > 0 && r.bottom > -400 && r.top < h + 400;
}
function iconOr(...names) { try { const ids = new Set(getIconIds()); return names.find(n => ids.has(n) || ids.has('lucide-' + n)) || names[names.length - 1]; } catch { return names[0]; } }

// ---------- dates in words (conversations 1 and 2): past dates for progress notes, coming dates for Due ----------
function parsePast(s) {
  s = (s || '').trim().toLowerCase(); const now = moment().startOf('day'); let m;
  if (!s || s === 'today') return now;
  if (s === 'yesterday') return now.clone().subtract(1, 'day');
  if (s === 'tomorrow') return now.clone().add(1, 'day');
  if ((m = s.match(/^(\d+)\s*days?\s*ago$/))) return now.clone().subtract(Number(m[1]), 'days');
  const wd = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  if ((m = s.match(/^(?:last\s+)?([a-z]{3})[a-z]*$/)) && wd.includes(m[1])) { const d = now.clone(); while (d.day() !== wd.indexOf(m[1])) d.subtract(1, 'day'); return d; }
  const d = moment(s, ['YYYY-MM-DD', 'M/D/YYYY', 'M/D', 'D MMM', 'D MMM YYYY', 'MMM D', 'MMM D YYYY'], true);
  return d.isValid() ? d : null;
}
function parseDue(s) {
  s = (s || '').trim().toLowerCase();
  if (!s) return { empty: true };
  const now = moment().startOf('day'); let m;
  if (s === 'today' || s === 't') return { d: now };
  if (s === 'tomorrow' || s === 'tm') return { d: now.clone().add(1, 'day') };
  if (s === 'next week') return { d: now.clone().add(1, 'week').startOf('isoWeek') };
  if ((m = s.match(/^(?:in\s+)?(\d+)\s*(d|days?|w|weeks?)$/))) return { d: now.clone().add(Number(m[1]), m[2][0] === 'w' ? 'weeks' : 'days') };
  const wd = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  if ((m = s.match(/^(next\s+)?([a-z]{3})[a-z]*$/)) && wd.includes(m[2])) { const d = now.clone().add(1, 'day'); while (d.day() !== wd.indexOf(m[2])) d.add(1, 'day'); if (m[1]) d.add(1, 'week'); return { d }; }
  let d = moment(s, ['YYYY-MM-DD', 'M/D/YYYY', 'D MMM YYYY', 'MMM D YYYY'], true);
  if (!d.isValid()) { d = moment(s, ['M/D', 'D MMM', 'MMM D'], true); if (d.isValid() && d.isBefore(now)) d.add(1, 'year'); }
  return d.isValid() ? { d } : { bad: true };
}
// meeting dates: words in both directions
function parseWhen(s) { const t = (s || '').trim().toLowerCase(); if (!t) return { d: moment().startOf('day') }; if (t === 'yesterday' || /\bago$/.test(t)) { const d = parsePast(t); return d ? { d } : { bad: true }; } return parseDue(t); }

// =====================================================================================================
// The schema in code (step 1): research/objects/schema.json, written by generate.py and copied into the plugin
// folder. The plugin refuses to start on a schema it cannot read.
// =====================================================================================================
class Schema {
  constructor(raw) {
    this.raw = raw;
    this.objects = raw.objects; this.relationships = raw.relationships; this.rules = raw.rules;
    this.byType = new Map(); // `type:` value -> object name
    for (const [n, o] of Object.entries(this.objects)) this.byType.set(o.type, n);
    this.prefixes = Object.values(this.objects).map(o => o.prefix).concat([raw.link_notes.id_prefix]);
    const alt = [...new Set(this.prefixes.map(p => p.replace(/-$/, '')))].sort((a, b) => b.length - a.length).join('|');
    this.idRe = new RegExp(`^(${alt})-\\d{8}-\\d{6}-[a-z0-9]{3}$`);
    // pointer relationships per object name; link-note relationships by name
    this.pointersOf = new Map(); this.linkRels = new Map();
    for (const [rn, r] of Object.entries(this.relationships)) {
      r.name = rn;
      if (r.storage.form === 'Pointer') for (const t of r.from.types) { if (!this.pointersOf.has(t)) this.pointersOf.set(t, []); this.pointersOf.get(t).push(r); }
      if (r.storage.form === 'LinkNote') this.linkRels.set(rn, r);
    }
    this.linkNotes = raw.link_notes;
    this.singletons = raw.singletons;
  }
  static check(raw) {
    const bad = [];
    if (!raw || typeof raw !== 'object') return ['not a JSON object'];
    if (raw.schema_version !== SCHEMA_VERSION) bad.push(`schema_version is ${raw.schema_version}, this plugin reads ${SCHEMA_VERSION}`);
    for (const k of ['objects', 'relationships', 'rules', 'link_notes', 'singletons', 'properties']) if (!raw[k] || typeof raw[k] !== 'object') bad.push(`"${k}" is missing`);
    if (bad.length) return bad;
    const names = new Set([...Object.keys(raw.objects), ...Object.keys(raw.singletons)]);
    for (const [n, o] of Object.entries(raw.objects)) {
      if (!o.type || !o.prefix || !o.folder) bad.push(`object ${n} lacks type, prefix or folder`);
      if (!Array.isArray(o.attributes)) bad.push(`object ${n} has no attribute list`);
    }
    for (const b of BUILT) if (!raw.objects[b]) bad.push(`object ${b} (built here) is missing`);
    for (const [n, r] of Object.entries(raw.relationships)) {
      for (const side of ['from', 'to']) {
        const e = r[side];
        if (!e || !e.name || !Array.isArray(e.types)) { bad.push(`relationship ${n}: "${side}" end is incomplete`); continue; }
        for (const t of e.types) if (!names.has(t)) bad.push(`relationship ${n}: unknown type ${t}`);
      }
      if (!['OneToOne', 'OneToMany', 'ManyToMany'].includes(r.how_many)) bad.push(`relationship ${n}: how_many "${r.how_many}"`);
      if (!['Composition', 'Aggregation', 'Association'].includes(r.kind)) bad.push(`relationship ${n}: kind "${r.kind}"`);
      if (!r.storage || !['Pointer', 'LinkNote', 'ObsidianIndex'].includes(r.storage.form)) bad.push(`relationship ${n}: storage`);
      else if (r.storage.form === 'Pointer' && !r.storage.property) bad.push(`relationship ${n}: a pointer needs a property`);
    }
    for (const need of ['TaskOwner', 'SubtaskOf', 'TaskIn', 'ProjectInArea', 'ProjectRelatedTo', 'KnowledgeIn', 'ArchivedIn', 'Attendance', 'NotifyWhenDone', 'RelatedTo', 'KnowledgeFor', 'ProjectPerson', 'MeetingIn', 'TaskFromMeeting', 'NextAction'])
      if (!raw.relationships[need]) bad.push(`relationship ${need} (built here) is missing`);
    for (const [n, r] of Object.entries(raw.rules)) if (!['Constraint', 'Expectation'].includes(r.type)) bad.push(`rule ${n}: type "${r.type}"`);
    return bad;
  }
  nameOfType(type) { return this.byType.get(type) || null; }
  implements(name, iface) { return name === iface || !!this.objects[name]?.implements.includes(iface); }
  rel(n) { return this.relationships[n]; }
}

// =====================================================================================================
// Links. Plugin-written links are [[ID|Title]]; a title holding ]] gets a bare [[ID]].
// =====================================================================================================
const LINK_RE = /^\s*\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]*))?\]\]\s*$/;
function linkParts(value) {
  if (value === undefined || value === null || value === '') return null;
  if (typeof value !== 'string') return { bad: true, text: JSON.stringify(value) };
  const m = value.match(LINK_RE);
  const target = (m ? m[1] : value).trim();
  return { target, text: m && m[2] ? m[2] : target, raw: value, isLink: !!m };
}
