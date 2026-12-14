// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// What every object has (the shared rules): reading notes by ID, the fixed pages, parents and parts, lists of objects, create and save from the forms, progress notes, one Delete for every type.
// Its methods are mixed into the plugin (ProjectNotebook).
import { TFile, Notice } from 'obsidian';
import { Transaction } from '../old_concepts/transactions/Transaction';
import type { FormValues, PersonRef } from '../forms/types';
import type ProjectNotebook from '../ProjectNotebook';
import type { Edge } from '../relationships/types';
import { Derived } from '../rules/Derived';
import type { Rules } from '../rules/Rules';
import { StoreView } from '../rules/StoreView';
import type { ObjectName, Props, RelName } from '../schema/schema-types';
import { PAGES, TYPE_LABEL, HANGING, KNOWLEDGE, PNOTE, PNVIEW, UNLISTED } from '../shared/constants';
import { capitalize } from '../shared/util';
import { PERSON_BODY } from './Person';
import { titleText } from './propertyValues';
import { plainOf, templateBody } from './Section';
import { frontMatterText } from './propertyValues';
import type { LogValues } from '../forms/LogForm';
import type { FrontMatter } from './propertyValues';

// the form fields that hold links, per relationship (linkFields)
type Expectation = Rules['expectationsList'][number];

 // the HANGING rules are expectations
type LinkKey = 'areas' | 'relatedAreas' | 'people' | 'homes' | 'related' | 'attendees';

// what a new note's body holds (round 4, phase 1: there is no `# Title` line above it): typed sections as headings, the
// drawn part as one pn-view block. Round 4, phase 2 (decision 9): the notebook's types (in the database) get sections,
// not `##` lines; types outside the prototype keep their Markdown. Round 5, phase 1 (decision 2): the notebook's types
// get no pn-view block (the plugin draws their parts at the top of the page); the note's own text first, then its sections
export function bodyFor(name: string, about: string | undefined) {
  const intro = about ? about.trim() + '\n' : '';
  switch (name) {
    case 'Project': return templateBody('', [['What it is', intro]]);
    case 'Area': return templateBody('', [['What it covers', intro]]);
    case 'Meeting': return '```pn-view\n```\n\n## Prep / questions to ask\n\n## Agenda\n\n## Notes\n\n## Decisions\n';
    case 'Person': return PERSON_BODY;
    case 'Note': return `\`\`\`pn-view\n\`\`\`\n\n${intro}`;
    case 'Runbook': return '```pn-view\n```\n\n' + ['What it produces / why', 'Inputs and prerequisites', 'Steps', 'Commands / queries', 'Output', 'How to check it worked', 'Gotchas', 'Run log'].map((h, i) => `## ${h}\n${i === 0 ? intro : ''}\n`).join('');
    case 'WriteUp': return `\`\`\`pn-view\n\`\`\`\n\n## Background / context\n\n${intro}\n## Gotchas\n\n## Change log\n`;
    case 'FilePath': case 'WebLink': return `\`\`\`pn-view\n\`\`\`\n\n## Notes\n${intro}`;
    // round 4, phase 4 (decision 13): a log entry's text is its own text (no sections), under the drawn part
    case 'LogEntry': return intro;
  }
  return intro;
}

export const SharedModel = {
  // ---------- basics ----------
  storeView(): StoreView { return this.store.memo('sv', '', () => new StoreView(this.store)); },
  exists(id: string | null | undefined): id is string { return this.store.exists(id); },
  frontMatter(id: string | null | undefined): FrontMatter { return this.store.frontMatter(id) || {}; },
  nameOf(id: string | null | undefined) { return this.store.nameOf(id); },
  idOf(f: TFile | string | null | undefined) { return f instanceof TFile ? f.basename : f || null; },
  fileOf(id: string | null | undefined) { return this.store.file(id); },
  // the title shown everywhere; a note that cannot be found: its title from .trash, else the words of the link
  titleOf(id: string, text?: string | null): string { if (this.store.exists(id)) return titleText(this.store.frontMatter(id)?.title, id); return this.trashTitle(id) || text || id; },
  label(id: string) { return this.isYou(id) ? 'You' : this.titleOf(id); },
  // ---------- property values (step 4c): typed readers. A value of the wrong type cannot be read: null, like not set ----------
  isOurs(id: string) { const n = this.store.nameOf(id); return !!n || !!this.pageKeyOf(id); },
  // round 3: a view is known by its `.pnview` file's path (PAGES); Archive by its singleton type, as in round 2
  pageKeyOf(id: string): string | null { const f = this.store.file(id); if (f?.extension === PNVIEW) return PAGES.find(p => p.file === f.path)?.key ?? null; return this.store.frontMatter(id)?.type === 'archive' ? 'archive' : null; },
  // the plugin's own pages are views, not objects: their titles are fixed; Knowledge is one
  isViewPage(id: string | null | undefined) { return !!id && PAGES.some(p => this.page(p.key) === id); },
  page(key: string): string | null { const p = PAGES.find(x => x.key === key); const f = p && this.app.vault.getAbstractFileByPath(p.file); return f instanceof TFile ? f.basename : null; },
  // round 2: a notebook note (a .pnote) is linked by its file name, so Obsidian can open it (and make its file when closed)
  linkText(id: string) { return this.workingCopies.inDatabase(id) ? `[[${id}.${PNOTE}]]` : `[[${id}]]`; },
  // a reference as the views draw it: { id, text, state: ok | deleted | missing }
  reference(e: Edge | null | undefined) { if (!e) return null; if (e.to && this.store.exists(e.to)) return { id: e.to, text: this.label(e.to), state: 'ok' }; if (e.to && this.trash.has(e.to)) return { id: e.to, text: `${this.trashTitle(e.to) || e.text}`, state: 'deleted' }; return { id: e.to, text: e.text || e.to || '?', state: 'missing' }; },
  // ---------- tasks ----------
  parentsOf(id: string): string[] { return [...this.store.memo('parents', id, () => Derived.parents(this.storeView(), id))]; },
  ownParentsOf(id: string): string[] { return [...this.store.memo('ownParents', id, () => Derived.ownParents(this.storeView(), id))]; },
  // parts: every object whose parents include this one (the archive and delete trees)
  partsOf(id: string): string[] {
    return [...(this.store.memo('partsIndex', '', () => {
      const m = new Map<string, string[]>();
      for (const x of this.store.ids()) { if (!this.nameOf(x)) continue; for (const p of this.parentsOf(x)) { if (!m.has(p)) m.set(p, []); m.get(p)!.push(x); } }
      return m;
    }).get(id) || [])];
  },
  // ---------- create (one create function for every way in) ----------
  // no notice when a list on the page you are on shows the new note; otherwise "<Type> created: X · Open"
  afterCreate(id: string | null) {
    if (!id) return;
    this.bump();
    setTimeout(() => {
      const leaf = this.app.workspace.getMostRecentLeaf();
      const shown = [...this.live].some(c => c.wouldShow && c.root?.isConnected && leaf?.view?.containerEl?.contains(c.root) && c.wouldShow(id));
      this.note('after-create', { id, shown });
      if (!shown) this.choiceNotice(`${capitalize(TYPE_LABEL[this.nameOf(id)!] || 'note')} created: ${this.titleOf(id)}`, [['Open', () => this.openId(id)]], 8000);
    }, 150);
  },
  // ---------- progress notes (round 4, phase 4, decision 13): a log entry is an object of its own (LogEntry), the part
  // of one task (LogEntryOf, Composition); "+ Add progress note" creates one like any other object (one transaction,
  // one Undo step). Nothing is written into the task's text ----------
  async addLogEntry(task: string, v: LogValues): Promise<string | null> {
    const transaction = new Transaction(this, `Progress note: ${this.titleOf(task)}`);
    const id = transaction.create('LogEntry', v.title, { date: v.date, kind: v.kind }, bodyFor('LogEntry', v.text));
    transaction.attach('LogEntryOf', id, task);
    const r = await this.runOrShow(transaction); if (!r?.ok) return null;
    this.note('log-entry-added', { id, task, date: v.date, kind: v.kind });
    // (round 5, phase 3: no notice when the task's page is open: its Log shows the new entry)
    if (this.workingCopies.entryOf(task)) this.bump(); else this.afterCreate(id);
    return id;
  },
  async saveLogEntryEdit(id: string, v: LogValues, start: LogValues): Promise<boolean> {
    const transaction = new Transaction(this, `Edit log entry: ${this.titleOf(id)}`);
    if (v.title !== start.title) this.retitleIn(transaction, id, v.title);
    if (v.date !== start.date) transaction.set(id, 'date', v.date);
    if (v.kind !== start.kind) transaction.set(id, 'kind', v.kind);
    if (transaction.isEmpty()) return true;
    const r = await this.runOrShow(transaction); return !!r?.ok;
  },
  // a task's entries, newest first (date, then created, then ID)
  logEntriesOf(task: string): string[] {
    const key = (x: string) => `${this.text(x, 'date') || ''}|${this.text(x, 'created') || ''}|${x}`;
    return this.store.sources('LogEntryOf', task).filter(x => this.exists(x)).sort((a, b) => key(b).localeCompare(key(a)));
  },
  // an entry's text as shown in its task's list: the last save of its open file while its text is modified there, else
  // the database's; section markers left out (round 5, phase 1: no drawn block in the text; a typed pn-view block is
  // the entry's text, #321)
  logEntryText(id: string): string {
    const s = this.store; let body: string | null = null;
    if (s.textPending.has(id) || s.fileTruth.has(id)) { const t = this.transactions.readText(s.pathOf(id)); if (t !== null) body = t.slice(frontMatterText(t).length); }
    if (body === null) body = plainOf(s.fromDatabase(id)?.body ?? '').text;
    return body.trim();
  },
  // round 4, phase 4: a type shown only under its whole (UNLISTED: log entries) is left out of the Navigator, search and lists
  listed(id: string | null | undefined): boolean { const n = this.nameOf(id); return !!n && !UNLISTED.includes(n); },
  // ---------- lists of objects ----------
  ofName(name: string, includeArchived = false): string[] { return this.store.memo('of', name + '|' + includeArchived, () => this.store.ofName(name).filter(id => includeArchived || !this.archived(id))).slice(); },
  // by title; a title that cannot be read (a property error) last
  byTitle(ids: Iterable<string>) { const bad = (x: string) => this.store.broken.has(x) || this.bad(x, 'title') ? 1 : 0; return [...ids].sort((a, b) => bad(a) - bad(b) || this.titleOf(a).localeCompare(this.titleOf(b), undefined, { sensitivity: 'base' })); },
  containers(names: string[], includeArchived = false) { return this.byTitle(names.flatMap(n => this.ofName(n, includeArchived))); },
  // ---------- create (forms) ----------
  // v: { title, about, areas[], relatedAreas[], scope, date, time, homes[], related[], attendees[], people[], url, path }
  // opts.fromAll: made from the view listing every item of its type, so it starts as an exception to its "…-has-home"
  // expectation
  async createObject(name: ObjectName, v: FormValues, opts: { ask?: boolean; fromAll?: boolean } = {}) {
    const transaction = new Transaction(this, `New ${TYPE_LABEL[name]}: ${v.title}`, { ask: !!opts.ask });
    const props: Partial<Props> = {};
    if (name === 'Project') { props.scope = v.scope || 'work'; props.ordered = true; }
    if (name === 'Area') props.ordered = true;
    if (name === 'Meeting') { props.date = v.date; props.time = v.time; }
    if (name === 'WebLink') props.url = v.url;
    if (name === 'FilePath') props.path = v.path;
    if (name === 'Runbook' && v.frequency) props.frequency = v.frequency;
    const id = transaction.create(name, v.title, props, bodyFor(name, v.about));
    for (const [rel, list] of this.linkFields(name)) for (const x of (rel === 'ProjectPerson' || rel === 'Attendance' ? this.peopleIn(transaction, v[list]) : v[list] || [])) transaction.attach(rel, id, x as string, rel === 'Attendance' ? { status: 'invited' } : {});
    const rule = opts.fromAll && Object.keys(HANGING).find(r => (this.rules.byId(r) as Expectation | undefined)?.applies(transaction.view(), id));
    if (rule) transaction.exceptions.push([rule, id]);
    const r = await this.run(transaction); if (!r?.ok) return null;
    this.note('created', { id, name, title: v.title, fromAll: !!opts.fromAll });
    return id;
  },
  // which form list holds which relationship, per type
  linkFields(name: string | null): [RelName, LinkKey][] {
    if (name === 'Project') return [['ProjectInArea', 'areas'], ['ProjectRelatedTo', 'relatedAreas'], ['ProjectPerson', 'people']];
    if (name === 'Meeting') return [['MeetingIn', 'homes'], ['RelatedTo', 'related'], ['Attendance', 'attendees']];
    if (KNOWLEDGE.includes(name as typeof KNOWLEDGE[number])) return [['KnowledgeIn', 'homes'], ['KnowledgeFor', 'related']];
    return [];
  },
  // links from a form: detach what went, attach what came
  diffLinks(transaction: Transaction, rel: RelName, id: string, was: string[], now: string[], attrs: Partial<Props> = {}) { for (const x of was.filter(x => !now.includes(x))) transaction.detach(rel, id, x); for (const x of now.filter(x => !was.includes(x))) transaction.attach(rel, id, x, attrs); },
  // ---------- projects ----------
  async saveSimpleEdit(id: string, v: FormValues, start: FormValues) {
    const name = this.nameOf(id), transaction = new Transaction(this, `Edit ${TYPE_LABEL[name!]}: ${this.titleOf(id)}`, { ask: true });
    if (v.title !== start.title) this.retitleIn(transaction, id, v.title);
    const lists = this.linkFields(name);
    // the form's own fields are the properties of the same names
    for (const k of Object.keys(v)) if (k !== 'title' && !lists.some(([, l]) => l === k) && v[k as keyof FormValues] !== start[k as keyof FormValues]) transaction.setProp(id, k, v[k as keyof FormValues] === '' ? undefined : v[k as keyof FormValues]);
    for (const [rel, l] of lists) {
      if (!(l in v)) continue;
      if (rel === 'Attendance') this.diffLinks(transaction, rel, id, (start[l] as PersonRef[]).map(r => r.id) as string[], this.peopleIn(transaction, v[l]), { status: 'invited' });
      else this.diffLinks(transaction, rel, id, start[l] as string[], v[l] as string[]);
    }
    const r = await this.run(transaction); return !!r?.ok;
  },
  // ---------- containers and the archive (IContainer) ----------
  // one Delete for every type
  async deleteAny(id: string) {
    const n = this.nameOf(id);
    if (n === 'Task') return this.deleteTask(id);
    if (n === 'Meeting') return this.deleteMeeting(id);
    if (n === 'Person') return this.deletePerson(id);
    if (this.store.schema.implements(n, 'IContainer')) return this.deleteContainer(id);
    if (n) return this.deleteSimple(id);
    if (this.pageKeyOf(id)) new Notice('Not done: the fixed pages cannot be deleted.');
  },
} satisfies ThisType<ProjectNotebook>;
