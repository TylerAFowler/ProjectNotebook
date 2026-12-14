// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// What every object has (the shared rules): reading notes by ID, the fixed pages, parents and parts, lists of objects, create and save from the forms, one Delete for every type.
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

// ==== GROUP: Types ====
// What: the expectation type; the form fields that hold links
// Kind: Definition (types)
// Why grouped: two local types
// the HANGING rules are expectations
type Expectation = Rules['expectationsList'][number];

// the form fields that hold links, per relationship (linkFields)
type LinkKey = 'areas' | 'relatedAreas' | 'people' | 'homes' | 'related' | 'attendees';
// ==== END GROUP: Types ====

// ==== GROUP: New note bodies ====
// What: what a new note's body holds, per type
// Kind: Definition (templates; per-concept branches)
// Why grouped: each case is a candidate for that concept's definition
export function bodyFor(name: string, about: string | undefined) {
  // the notebook's types get sections, not `##` lines, and no pn-view block (the plugin draws their parts at the top of
  // the page): the note's own text first, then its sections. Types outside the prototype keep their Markdown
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
    // a log entry's text is its own text (no sections)
    case 'LogEntry': return intro;
  }
  return intro;
}
// ==== END GROUP: New note bodies ====

export const SharedModel = {
  // ==== GROUP: Reading notes by ID ====
  // What: the store view, exists, properties, type name, ID, file, title, label
  // Kind: Queries
  // Why grouped: the basic reads every other bundle uses
  storeView(): StoreView { return this.store.memo('sv', '', () => new StoreView(this.store)); },
  exists(id: string | null | undefined): id is string { return this.store.exists(id); },
  frontMatter(id: string | null | undefined): FrontMatter { return this.store.frontMatter(id) || {}; },
  nameOf(id: string | null | undefined) { return this.store.nameOf(id); },
  idOf(f: TFile | string | null | undefined) { return f instanceof TFile ? f.basename : f || null; },
  fileOf(id: string | null | undefined) { return this.store.file(id); },
  titleOf(id: string, text?: string | null): string {
    // the title shown everywhere; a note that cannot be found: its title from .trash, else the words of the link
    if (this.store.exists(id)) return titleText(this.store.frontMatter(id)?.title, id); return this.trashTitle(id) || text || id;
  },
  label(id: string) { return this.isYou(id) ? 'You' : this.titleOf(id); },
  // ==== END GROUP: Reading notes by ID ====
  // ==== GROUP: Pages and links ====
  // What: whether a note is ours, a view page's key, the fixed pages, a link's text, a reference as drawn
  // Kind: Queries
  // Why grouped: how notes and pages are named and linked
  isOurs(id: string) { const n = this.store.nameOf(id); return !!n || !!this.pageKeyOf(id); },
  pageKeyOf(id: string): string | null {
    // a view is known by its `.pnview` file's path (PAGES); Archive by its singleton type
    const f = this.store.file(id); if (f?.extension === PNVIEW) return PAGES.find(p => p.file === f.path)?.key ?? null; return this.store.frontMatter(id)?.type === 'archive' ? 'archive' : null;
  },
  isViewPage(id: string | null | undefined) {
    // the plugin's own pages are views, not objects: their titles are fixed
    return !!id && PAGES.some(p => this.page(p.key) === id);
  },
  page(key: string): string | null { const p = PAGES.find(x => x.key === key); const f = p && this.app.vault.getAbstractFileByPath(p.file); return f instanceof TFile ? f.basename : null; },
  linkText(id: string) {
    // a notebook note (a .pnote) is linked by its file name, so Obsidian can open it (and make its file when closed)
    return this.workingCopies.inDatabase(id) ? `[[${id}.${PNOTE}]]` : `[[${id}]]`;
  },
  reference(e: Edge | null | undefined) {
    // a reference as the views draw it: { id, text, state: ok | deleted | missing }
    if (!e) return null; if (e.to && this.store.exists(e.to)) return { id: e.to, text: this.label(e.to), state: 'ok' }; if (e.to && this.trash.has(e.to)) return { id: e.to, text: `${this.trashTitle(e.to) || e.text}`, state: 'deleted' }; return { id: e.to, text: e.text || e.to || '?', state: 'missing' };
  },
  // ==== END GROUP: Pages and links ====
  // ==== GROUP: Parents and parts ====
  // What: a note's parents (all and own) and its parts
  // Kind: Queries
  // Why grouped: the archive and delete trees walk them
  parentsOf(id: string): string[] { return [...this.store.memo('parents', id, () => Derived.parents(this.storeView(), id))]; },
  ownParentsOf(id: string): string[] { return [...this.store.memo('ownParents', id, () => Derived.ownParents(this.storeView(), id))]; },
  partsOf(id: string): string[] {
    // parts: every object whose parents include this one (the archive and delete trees)
    return [...(this.store.memo('partsIndex', '', () => {
      const m = new Map<string, string[]>();
      for (const x of this.store.ids()) { if (!this.nameOf(x)) continue; for (const p of this.parentsOf(x)) { if (!m.has(p)) m.set(p, []); m.get(p)!.push(x); } }
      return m;
    }).get(id) || [])];
  },
  // ==== END GROUP: Parents and parts ====
  // ==== GROUP: After create ====
  // What: the "created" notice unless the page shows the new note
  // Kind: Views (notice)
  // Why grouped: one follow-up step every create uses
  afterCreate(id: string | null) {
    // no notice when a list on the page you are on shows the new note; otherwise "<Type> created: X · Open"
    if (!id) return;
    this.bump();
    setTimeout(() => {
      const leaf = this.app.workspace.getMostRecentLeaf();
      const shown = [...this.live].some(c => c.wouldShow && c.root?.isConnected && leaf?.view?.containerEl?.contains(c.root) && c.wouldShow(id));
      this.note('after-create', { id, shown });
      if (!shown) this.choiceNotice(`${capitalize(TYPE_LABEL[this.nameOf(id)!] || 'note')} created: ${this.titleOf(id)}`, [['Open', () => this.openId(id)]], 8000);
    }, 150);
  },
  // ==== END GROUP: After create ====
  // ==== GROUP: Lists of objects ====
  // What: listed or not, objects of a type, sorted by title, containers
  // Kind: Queries
  // Why grouped: the lists every page draws
  listed(id: string | null | undefined): boolean {
    // a type shown only under its whole (UNLISTED: log entries) is left out of the Navigator, search and lists
    const n = this.nameOf(id); return !!n && !UNLISTED.includes(n);
  },
  ofName(name: string, includeArchived = false): string[] { return this.store.memo('of', name + '|' + includeArchived, () => this.store.ofName(name).filter(id => includeArchived || !this.archived(id))).slice(); },
  byTitle(ids: Iterable<string>) {
    // by title; a title that cannot be read (a property error) last
    const bad = (x: string) => this.store.broken.has(x) || this.bad(x, 'title') ? 1 : 0; return [...ids].sort((a, b) => bad(a) - bad(b) || this.titleOf(a).localeCompare(this.titleOf(b), undefined, { sensitivity: 'base' }));
  },
  containers(names: string[], includeArchived = false) { return this.byTitle(names.flatMap(n => this.ofName(n, includeArchived))); },
  // ==== END GROUP: Lists of objects ====
  // ==== GROUP: Create and save from forms ====
  // What: create any object from its form, the form fields that hold links, link diffs, save a simple edit
  // Kind: Operations (per-concept branches)
  // Why grouped: the generic form paths; createObject and linkFields branch per type
  async createObject(name: ObjectName, v: FormValues, opts: { ask?: boolean; fromAll?: boolean } = {}) {
    // v: the form's values. opts.fromAll: made from the view listing every item of its type, so it starts as an
    // exception to its "…-has-home" expectation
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
  linkFields(name: string | null): [RelName, LinkKey][] {
    // which form list holds which relationship, per type
    if (name === 'Project') return [['ProjectInArea', 'areas'], ['ProjectRelatedTo', 'relatedAreas'], ['ProjectPerson', 'people']];
    if (name === 'Meeting') return [['MeetingIn', 'homes'], ['RelatedTo', 'related'], ['Attendance', 'attendees']];
    if (KNOWLEDGE.includes(name as typeof KNOWLEDGE[number])) return [['KnowledgeIn', 'homes'], ['KnowledgeFor', 'related']];
    return [];
  },
  diffLinks(transaction: Transaction, rel: RelName, id: string, was: string[], now: string[], attrs: Partial<Props> = {}) {
    // links from a form: detach what went, attach what came
    for (const x of was.filter(x => !now.includes(x))) transaction.detach(rel, id, x); for (const x of now.filter(x => !was.includes(x))) transaction.attach(rel, id, x, attrs);
  },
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
  // ==== END GROUP: Create and save from forms ====
  // ==== GROUP: Delete ====
  // What: one Delete for every type
  // Kind: Operations (per-concept branches)
  // Why grouped: dispatches to each concept's delete
  async deleteAny(id: string) {
    const n = this.nameOf(id);
    if (n === 'Task') return this.deleteTask(id);
    if (n === 'Meeting') return this.deleteMeeting(id);
    if (n === 'Person') return this.deletePerson(id);
    if (this.store.schema.implements(n, 'IContainer')) return this.deleteContainer(id);
    if (n) return this.deleteSimple(id);
    if (this.pageKeyOf(id)) new Notice('Not done: the fixed pages cannot be deleted.');
  },
  // ==== END GROUP: Delete ====
} satisfies ThisType<ProjectNotebook>;
