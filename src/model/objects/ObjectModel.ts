// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// =====================================================================================================
// Steps 6 to 9 for everything but tasks: titles, projects, areas, meetings, people, containers and the archive,
// knowledge, related work. Each action is one transaction; questions are asked before it runs and gathered (merged by
// count) when one action touches many objects. Methods are mixed into the plugin.
// =====================================================================================================
import { Notice, TFile, MarkdownView } from 'obsidian';
import { ArchiveDialog } from '../../dialogs/ArchiveDialog';
import { ask } from '../../dialogs/Ask';
import { MultiPickModal } from '../../dialogs/MultiPickModal';
import type { FormV, PersonRef } from '../../forms/types';
import { PickModal } from '../../palettes/PickModal';
import type ProjectNotebook from '../../ProjectNotebook';
import type { ObjectName, Props, RelName } from '../../schema-types';
import { LAST, KNOWLEDGE, TYPE_LABEL, HANGING } from '../../shared/constants';
import { today } from '../../shared/dates';
import { arr, norm, plural, esc } from '../../shared/util';
import { textKey, isBlank, shownValue, propErrorText, conversionFor, fmPart } from '../properties';
import type { Rules } from '../rules/Rules';
import type { RelDef } from '../schema/SchemaJson';
import { Tx } from '../transactions/Tx';
import { TxRunner } from '../transactions/TxRunner';

// the form fields that hold links, per relationship (linkFields)
type Expectation = Rules['expectationsList'][number]; // the HANGING rules are expectations
type LinkKey = 'areas' | 'relatedAreas' | 'people' | 'homes' | 'related' | 'attendees';

export const PERSON_BODY = '```pn-view\n```\n\n## Notes\n';
// what a new note's body holds below `# Title`: typed sections as headings, the drawn part as one pn-view block
export function bodyFor(name: string, about: string | undefined) {
  const intro = about ? about.trim() + '\n' : '';
  switch (name) {
    case 'Project': return `## What it is\n${intro}\n\`\`\`pn-view\n\`\`\`\n`;
    case 'Area': return `## What it covers\n${intro}\n\`\`\`pn-view\n\`\`\`\n`;
    case 'Meeting': return '```pn-view\n```\n\n## Prep / questions to ask\n\n## Agenda\n\n## Notes\n\n## Decisions\n';
    case 'Person': return PERSON_BODY;
    case 'Note': return `\`\`\`pn-view\n\`\`\`\n\n${intro}`;
    case 'Runbook': return '```pn-view\n```\n\n' + ['What it produces / why', 'Inputs and prerequisites', 'Steps', 'Commands / queries', 'Output', 'How to check it worked', 'Gotchas', 'Run log'].map((h, i) => `## ${h}\n${i === 0 ? intro : ''}\n`).join('');
    case 'WriteUp': return `\`\`\`pn-view\n\`\`\`\n\n## Background / context\n\n${intro}\n## Gotchas\n\n## Change log\n`;
    case 'FilePath': case 'WebLink': return `\`\`\`pn-view\n\`\`\`\n\n## Notes\n${intro}`;
  }
  return intro;
}

export const ObjectModel = {
  // ---------- titles (one function for every way a title changes) ----------
  aliasesAfter(al: unknown, old: string, t: string) { const a = arr(al).map(String); const i = a.indexOf(old); if (i >= 0) a[i] = t; else if (!a.includes(t)) a.push(t); return a.filter((x, j) => a.indexOf(x) === j); },
  // inside a transaction: the title, aliases and the `# heading` while it still matches. Links elsewhere are a bare
  // [[ID]] and draw the title, so nothing else is written.
  // (the default for `old` is set in the body: TypeScript cannot type `this` in a mixed-in method's default parameter)
  retitleIn(tx: Tx, id: string, t: string, old?: string, titleDone = false) {
    if (old === undefined) old = this.titleOf(id);
    t = String(t ?? '').replace(/\s+/g, ' ').trim(); if (!t || t === old) return false;
    if (!titleDone) tx.set(id, 'title', t);
    tx.fmFn(id, m => { m.aliases = this.aliasesAfter(m.aliases, old, t); });
    tx.body(id, b => b.replace(/^# (.*)$/m, (all: string, h: string) => h.trim() === old ? `# ${t}` : all));
    const c = tx.changes.get(id); if (c) c.newTitle = t;
    return true;
  },
  async changeTitle(id: string, t: string): Promise<boolean> {
    if (this.isViewPage(id)) { new Notice(`Not changed: ${this.titleOf(id)} is a view, its title is fixed.`); return false; }
    const old = this.titleOf(id); t = String(t ?? '').replace(/\s+/g, ' ').trim();
    if (!t || t === old) return false;
    const tx = new Tx(this, `Title: ${old} → ${t}`);
    this.retitleIn(tx, id, t, old);
    this.titles.set(id, t);
    const r = await this.runOrShow(tx); if (!r?.ok) { this.titles.set(id, old); return false; }
    await this.refreshViews(id, t);
    return true;
  },
  // a title changed outside our forms (Obsidian's File properties pane, another device): the rest follows
  async afterOutsideTitle(id: string, old: string, t: string) {
    const tx = new Tx(this, `Title: ${old} → ${t}`, { raw: true });
    this.retitleIn(tx, id, t, old, true);
    await this.runOrShow(tx);
    await this.refreshViews(id, t);
  },
  titleGroups(): Map<string, string[]> {
    return this.store.memo('titleGroups', '', () => {
      const r = this.rules.byId('E-unique-title'), names = new Set(r?.def.objects || []), m = new Map<string, string[]>();
      for (const [id] of this.store.files) { const n = this.store.nameOf(id), t = this.str(id, 'title'); if (!names.has(n as string) || this.archived(id) || this.bad(id, 'title') || this.store.broken.has(id)) continue; const k = `${n}|${norm(t)}`; if (!m.has(k)) m.set(k, []); m.get(k)!.push(id); }
      return m;
    });
  },
  // ---------- lists of objects ----------
  ofName(name: string, includeArchived = false): string[] { return this.store.memo('of', name + '|' + includeArchived, () => this.store.ofName(name).filter(id => includeArchived || !this.archived(id))).slice(); },
  // by title; a title that cannot be read (a property error) last
  byTitle(ids: Iterable<string>) { const bad = (x: string) => this.store.broken.has(x) || this.bad(x, 'title') ? 1 : 0; return [...ids].sort((a, b) => bad(a) - bad(b) || this.titleOf(a).localeCompare(this.titleOf(b), undefined, { sensitivity: 'base' })); },
  containers(names: string[], includeArchived = false) { return this.byTitle(names.flatMap(n => this.ofName(n, includeArchived))); },
  // You first; archived people (archived replaces inactive) only when asked
  people(includeArchived = false): string[] { const y = this.you(); return [...(y ? [y] : []), ...this.byTitle(this.ofName('Person', includeArchived).filter(p => p !== y))]; },
  // a scope that cannot be read is neither work nor personal: left out of the work views (a filter)
  isWorkProject(id: string) { return !this.store.broken.has(id) && !this.bad(id, 'scope') && this.str(id, 'scope') !== 'personal'; },
  areasOf(project: string) { return this.store.targets('ProjectInArea', project); },
  relatedAreasOf(project: string) { return this.store.targets('ProjectRelatedTo', project); },
  projectsIn(area: string, includeArchived = false) { return this.byTitle(this.store.sources('ProjectInArea', area).filter(p => includeArchived || !this.archived(p))); },
  relatedProjectsIn(area: string) { return this.byTitle(this.store.sources('ProjectRelatedTo', area)); },
  // newest first; a date that cannot be read last
  meetingsOf(host: string): string[] { return this.store.memo('meetingsOf', host, () => this.byDateDesc(this.store.sources('MeetingIn', host))).slice(); },
  byDateDesc(ids: string[]) { const d = (x: string) => this.dateKey(x); return [...ids].sort((a, b) => (d(a) === LAST ? 1 : 0) - (d(b) === LAST ? 1 : 0) || d(b).localeCompare(d(a))); },
  // a meeting's date as a sort key: '' when not set, LAST when it cannot be read
  dateKey(m: string) { return this.store.broken.has(m) ? LAST : textKey(this.store.fm(m)?.date); },
  // knowledge of a project or area: the items it is a parent of, and the items related to it (KnowledgeFor)
  knowledgeOf(host: string) { return { items: this.byTitle(this.store.sources('KnowledgeIn', host)), related: this.byTitle(this.store.sources('KnowledgeFor', host)) }; },
  knowledgeAll(includeArchived = false) { return this.byTitle(KNOWLEDGE.flatMap(n => this.ofName(n, includeArchived))); },
  attendance(meeting: string) { return this.store.outEdges('Attendance', meeting).filter(e => this.store.exists(e.to)).map(e => { const s = e.attrs?.status; return { person: e.to!, status: typeof s === 'string' && s ? s : isBlank(s) ? 'invited' : shownValue(s), via: e.via }; }); },
  attended(meeting: string) { return this.attendance(meeting).filter(a => a.status !== 'absent').map(a => a.person); },
  // Related People: owners and Notify-when-done people of its tasks and attendees of its meetings, not Involved
  relatedPeople(project: string) {
    const inv = new Set(this.store.targets('ProjectPerson', project)), out = new Set<string>();
    for (const t of this.tasks()) if (this.containersOf(t).includes(project)) { for (const p of this.ownersOf(t)) out.add(p); for (const p of this.notifyOf(t)) out.add(p); }
    for (const m of this.meetingsOf(project)) for (const p of this.attended(m)) out.add(p);
    return this.people(true).filter(p => out.has(p) && !inv.has(p));
  },
  isMeetingLocked(m: string) { const d = this.dateKey(m); return !!d && d > today(); },
  // ---------- create (forms) ----------
  // v: { title, about, areas[], relatedAreas[], scope, date, time, homes[], related[], attendees[], people[], url, path }
  // opts.fromAll: made from the view listing every item of its type, so it starts as an exception to its "…-has-home"
  // expectation
  async createObject(name: ObjectName, v: FormV, opts: { ask?: boolean; fromAll?: boolean } = {}) {
    const tx = new Tx(this, `New ${TYPE_LABEL[name]}: ${v.title}`, { ask: !!opts.ask });
    const props: Partial<Props> = {};
    if (name === 'Project') { props.scope = v.scope || 'work'; props.ordered = true; }
    if (name === 'Area') props.ordered = true;
    if (name === 'Meeting') { props.date = v.date; props.time = v.time; }
    if (name === 'WebLink') props.url = v.url;
    if (name === 'FilePath') props.path = v.path;
    if (name === 'Runbook' && v.frequency) props.frequency = v.frequency;
    const id = tx.create(name, v.title, props, bodyFor(name, v.about));
    for (const [rel, list] of this.linkFields(name)) for (const x of (rel === 'ProjectPerson' || rel === 'Attendance' ? this.peopleIn(tx, v[list]) : v[list] || [])) tx.attach(rel, id, x as string, rel === 'Attendance' ? { status: 'invited' } : {});
    const rule = opts.fromAll && Object.keys(HANGING).find(r => (this.rules.byId(r) as Expectation | undefined)?.applies(tx.view(), id));
    if (rule) tx.exceptions.push([rule, id]);
    const r = await this.run(tx); if (!r?.ok) return null;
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
  diffLinks(tx: Tx, rel: RelName, id: string, was: string[], now: string[], attrs: Partial<Props> = {}) { for (const x of was.filter(x => !now.includes(x))) tx.detach(rel, id, x); for (const x of now.filter(x => !was.includes(x))) tx.attach(rel, id, x, attrs); },
  // ---------- projects ----------
  async setNextAction(project: string, task: string | null | undefined) {
    const tx = new Tx(this, task ? `Next action of ${this.titleOf(project)}: ${this.titleOf(task)}` : `Next action of ${this.titleOf(project)}: worked out`);
    if (task) tx.attach('NextAction', project, task); else tx.detach('NextAction', project);
    await this.runOrShow(tx);
  },
  pickNextAction(project: string) {
    const open = this.tasks().filter(t => this.containersOf(t).includes(project) && !this.isDone(t));
    const items = [{ label: '(none: worked out from the order)', id: null }, ...this.sortList(open, true).map(t => ({ label: this.titleOf(t), sub: [this.parentOf(t) ? '↑ ' + this.titleOf(this.parentOf(t)!) : '', this.str(t, 'status') || ''].filter(Boolean).join(' · '), id: t }))];
    new PickModal(this, items, `Next action of ${this.titleOf(project)}`, it => this.setNextAction(project, it.id)).open();
  },
  async writeLeftOff(project: string, text: string) {
    const tx = new Tx(this, `Where I left off: ${this.titleOf(project)}`);
    tx.set(project, 'left_off', text.trim() || undefined); tx.set(project, 'left_off_on', text.trim() ? today() : undefined);
    await this.runOrShow(tx);
  },
  async saveProjectEdit(id: string, v: FormV, start: FormV) {
    const tx = new Tx(this, `Edit project: ${this.titleOf(id)}`, { ask: true });
    if (v.title !== start.title) this.retitleIn(tx, id, v.title);
    if (v.scope !== start.scope) tx.set(id, 'scope', v.scope);
    if (v.started !== start.started) tx.set(id, 'started', v.started || undefined);
    this.diffLinks(tx, 'ProjectInArea', id, start.areas!, v.areas!);
    this.diffLinks(tx, 'ProjectRelatedTo', id, start.relatedAreas!, v.relatedAreas!);
    this.diffLinks(tx, 'ProjectPerson', id, start.people!.map(r => r.id) as string[], this.peopleIn(tx, v.people));
    const r = await this.run(tx); return !!r?.ok;
  },
  async saveSimpleEdit(id: string, v: FormV, start: FormV) {
    const name = this.nameOf(id), tx = new Tx(this, `Edit ${TYPE_LABEL[name!]}: ${this.titleOf(id)}`, { ask: true });
    if (v.title !== start.title) this.retitleIn(tx, id, v.title);
    const lists = this.linkFields(name);
    // the form's own fields are the properties of the same names
    for (const k of Object.keys(v)) if (k !== 'title' && !lists.some(([, l]) => l === k) && v[k as keyof FormV] !== start[k as keyof FormV]) tx.setProp(id, k, v[k as keyof FormV] === '' ? undefined : v[k as keyof FormV]);
    for (const [rel, l] of lists) {
      if (!(l in v)) continue;
      if (rel === 'Attendance') this.diffLinks(tx, rel, id, (start[l] as PersonRef[]).map(r => r.id) as string[], this.peopleIn(tx, v[l]), { status: 'invited' });
      else this.diffLinks(tx, rel, id, start[l] as string[], v[l] as string[]);
    }
    const r = await this.run(tx); return !!r?.ok;
  },
  // ---------- meetings ----------
  // person: an ID, or { name } for "+ New person" (made in the same action)
  async setAttendance(meeting: string, person: string | PersonRef, status: string) {
    const tx = new Tx(this, `${this.titleOf(meeting)}: ${typeof person === 'string' ? this.label(person) : person.name} ${status}`);
    person = this.peopleIn(tx, [person])[0]!;
    if (status === 'remove') tx.detach('Attendance', meeting, person);
    else if (tx.linkNotes('Attendance', meeting, person).length) tx.setLinkAttr('Attendance', meeting, person, 'status', status);
    else tx.attach('Attendance', meeting, person, { status });
    await this.runOrShow(tx);
  },
  async deleteMeeting(id: string) {
    const items = this.store.sources('TaskFromMeeting', id), name = this.titleOf(id);
    let choice: string | null = 'keep';
    if (items.length) { choice = await ask(this, `Delete ${name}?`, `It has ${plural(items.length, 'action item')}.`, [['keep', 'Keep them as tasks', { cta: true }], ['delete', 'Delete them too', { warning: true }], ['back', 'Back', { cancel: true }]]); if (!choice || choice === 'back') return; }
    const tx = new Tx(this, `Delete meeting: ${name}`);
    // kept action items with no projects of their own get the meeting's (they used them through the meeting)
    for (const t of items) { if (choice === 'delete') { for (const d of [...this.descendants(t), t]) { tx.detachAllLinkNotes(d); tx.trash(d); } } else { tx.detach('TaskFromMeeting', t, id); if (!this.parentOf(t) && !this.store.targets('TaskIn', t).length) for (const h of this.ownParentsOf(id)) this.attachHome(tx, t, h); } }
    tx.detachAllLinkNotes(id); tx.trash(id);
    const r = await this.runOrShow(tx); if (!r?.ok) return;
    await this.refreshTrash(); this.choiceNotice(`Deleted ${name}.`, [['Undo', () => this.undoLast()]], 10000);
  },
  // ---------- people ----------
  // Archive instead (default) · Delete anyway · Back. Delete anyway: links to them become their plain name
  // (the plugin writes the name, not `<deleted>`: a bare <word> breaks Live Preview), their link notes go with them.
  async deletePerson(id: string) {
    if (this.isYou(id)) { new Notice('Not done: You cannot be deleted.'); return; }
    const name = this.titleOf(id);
    const a = await ask(this, `Delete ${name}?`, 'Their tasks, meetings and projects keep their other links.', [['archive', 'Archive instead', { cta: true }], ['delete', 'Delete anyway', { warning: true }], ['back', 'Back', { cancel: true }]]);
    if (!a || a === 'back') return;
    if (a === 'archive') return this.archive(id);
    const tx = new Tx(this, `Delete person: ${name}`);
    const f = this.fileOf(id), re = new RegExp(`\\[\\[${esc(id)}(?:#[^|\\]]*)?(?:\\|[^\\]]*)?\\]\\]`, 'g');
    tx.detachAllLinkNotes(id, true);
    for (const [src, targets] of Object.entries(this.app.metadataCache.resolvedLinks)) {
      if (!targets[f!.path] || src === f!.path) continue;
      const sf = this.app.vault.getAbstractFileByPath(src); if (!(sf instanceof TFile)) continue;
      if (tx.changes.get(sf.basename)?.kind === 'trash') continue;
      tx.maintain(sf.basename).fmFn(sf.basename, m => { for (const k of Object.keys(m)) { const v = m[k]; if (typeof v === 'string') m[k] = v.replace(re, name); else if (Array.isArray(v)) m[k] = (v as unknown[]).map(x => typeof x === 'string' ? x.replace(re, name) : x); } });
      tx.maintain(sf.basename).body(sf.basename, b => b.replace(re, name));
    }
    tx.trash(id);
    const r = await this.runOrShow(tx); if (!r?.ok) return;
    await this.refreshTrash(); this.choiceNotice(`Deleted ${name}.`, [['Undo', () => this.undoLast()]], 10000);
  },
  // ---------- containers and the archive (IContainer) ----------
  canOwnMark(id: string) { return this.store.schema.relationships.ArchivedIn.from.types.includes(this.nameOf(id)!) && !this.isYou(id); },
  // Archive and Restore: one tree dialog with tick boxes (ArchiveDialog); the boxes follow the rule
  archive(id: string) { if (this.archived(id)) { new Notice(`${this.titleOf(id)} is already archived.`); return; } new ArchiveDialog(this, id, 'archive').open(); },
  restore(id: string) { if (!this.archived(id)) { new Notice(`${this.titleOf(id)} is not archived.`); return; } new ArchiveDialog(this, id, 'restore').open(); },
  // marks: ids to mark (archive) or unmark (restore), one action, one Undo
  async applyArchive(kind: 'archive' | 'restore', root: string, marks: string[]) {
    const tx = new Tx(this, `${kind === 'archive' ? 'Archive' : 'Restore'}: ${this.titleOf(root)}${marks.length > 1 ? ` (+${marks.length - 1})` : ''}`);
    for (const x of marks) { if (kind === 'archive') tx.attach('ArchivedIn', x, 'Archive'); else tx.detach('ArchivedIn', x); }
    const r = await this.runOrShow(tx);
    if (r?.ok) this.choiceNotice(kind === 'archive' ? `Archived ${this.titleOf(root)}.` : `${this.titleOf(root)} is active again.`, [['Undo', () => this.undoLast()]], 8000);
    return !!r?.ok;
  },
  // Move contents to… (IContainer): each part's link to this container is replaced by a link to the target when the
  // relationship takes it; its other parents stay; a part already in the target just loses this link. Related links
  // are not moved. Action items that use the meeting's projects follow their meeting.
  moveContentsIn(tx: Tx, id: string, target: string) {
    const tn = this.nameOf(target), moved: { rel: RelName; id: string }[] = [];
    for (const [rn, r] of Object.entries(this.store.schema.relationships) as [RelName, RelDef][]) {
      if (r.kind !== 'Composition' || r.storage.form !== 'LinkNote' || !r.to.types.includes(this.nameOf(id)!)) continue;
      for (const x of this.store.sources(rn, id)) {
        if (!r.to.types.includes(tn!)) continue;
        tx.detach(rn, x, id);
        if (this.store.targets(rn, x).includes(target)) continue;
        if (rn === 'TaskIn') { this.attachHome(tx, x, target, moved.filter(m => m.rel === 'TaskIn').length); } else tx.attach(rn, x, target);
        moved.push({ rel: rn, id: x });
      }
    }
    return moved;
  },
  async moveContentsTo(id: string, target: string) {
    const tx = new Tx(this, `Move contents of ${this.titleOf(id)} to ${this.titleOf(target)}`);
    this.moveContentsIn(tx, id, target);
    const r = await this.runOrShow(tx); if (r?.ok) this.choiceNotice(`Moved the contents of ${this.titleOf(id)} to ${this.titleOf(target)}.`, [['Undo', () => this.undoLast()]], 8000);
    return !!r?.ok;
  },
  pickContainerFor(id: string, title: string, then: (target: string) => unknown) {
    new PickModal(this, this.containers(['Project', 'Area']).filter(c => c !== id).map(c => ({ label: this.titleOf(c), sub: TYPE_LABEL[this.nameOf(c)!], id: c })), title, it => then(it.id!)).open();
  },
  // what "Delete everything" deletes: the container, and every part whose parents are all being deleted (repeated
  // down the tree); parts with another parent only lose the link ("Same only home rule for everything")
  deleteSet(id: string) {
    const set = new Set([id]); let grew = true;
    while (grew) { grew = false; for (const x of [...set]) for (const y of this.partsOf(x)) if (!set.has(y) && this.parentsOf(y).every(p => set.has(p))) { set.add(y); grew = true; } }
    return set;
  },
  // the IContainer delete dialog: Move its contents to… · Archive · Delete everything · Back
  async deleteContainer(id: string) {
    const name = this.titleOf(id), set = this.deleteSet(id), gone = [...set].filter(x => x !== id), keep = this.partsOf(id).filter(x => !set.has(x));
    const count = (ids: string[]) => { const by: Record<string, number> = {}; for (const x of ids) { const n = TYPE_LABEL[this.nameOf(x)!] || 'note'; by[n] = (by[n] || 0) + 1; } return Object.entries(by).map(([n, k]) => plural(k, n)).join(', '); };
    const what = [gone.length && `It holds ${count(gone)} only here.`, keep.length && `${count(keep)} also in other places keep those.`].filter(Boolean).join(' ') || 'It is empty.';
    const a = await ask(this, `Delete ${name}?`, what, [['move', 'Move its contents to…'], ['archive', 'Archive', { cta: true }], ['delete', 'Delete everything', { warning: true }], ['back', 'Back', { cancel: true }]]);
    if (!a || a === 'back') return;
    if (a === 'archive') return this.archive(id);
    if (a === 'move') {
      return this.pickContainerFor(id, `Move the contents of ${name} to…`, async target => {
        const tx = new Tx(this, `Delete ${name} (contents moved to ${this.titleOf(target)})`);
        this.moveContentsIn(tx, id, target);
        await this.finishContainerDelete(tx, id, true);
      });
    }
    const tx = new Tx(this, `Delete ${name} and everything only in it`);
    for (const x of gone) { tx.detachAllLinkNotes(x); tx.trash(x); if (this.nameOf(x) === 'Meeting') for (const t of this.store.sources('TaskFromMeeting', x)) if (!set.has(t)) tx.detach('TaskFromMeeting', t, x); }
    await this.finishContainerDelete(tx, id, false);
  },
  async finishContainerDelete(tx: Tx, id: string, moved: boolean) {
    const name = this.titleOf(id);
    tx.detachAllLinkNotes(id); tx.trash(id);
    const r = await this.runOrShow(tx); if (!r?.ok) return;
    await this.refreshTrash();
    this.choiceNotice(`Deleted ${name}${moved ? '; its contents were moved' : ''}.`, [['Undo', () => this.undoLast()]], 10000);
  },
  // a knowledge item: the note only, never a file or page it points at
  async deleteSimple(id: string) {
    const name = this.titleOf(id), tx = new Tx(this, `Delete ${TYPE_LABEL[this.nameOf(id)!] || 'note'}: ${name}`);
    tx.detachAllLinkNotes(id); tx.trash(id);
    const r = await this.runOrShow(tx); if (!r?.ok) return;
    await this.refreshTrash(); this.choiceNotice(`Deleted ${name}.`, [['Undo', () => this.undoLast()]], 10000);
  },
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
  // ---------- knowledge (step 8) ----------
  // RelatedTo (step 9): pickRelated is in TaskModel; knowledge "Related to…" (KnowledgeFor)
  pickKnowledgeFor(id: string) {
    const cur = new Set(this.store.targets('KnowledgeFor', id)), homes = this.ownParentsOf(id);
    new MultiPickModal(this, `${this.titleOf(id)} is related to…`, this.containers(['Project', 'Area']).filter(h => !homes.includes(h)), cur, async picked => {
      const tx = new Tx(this, `Knowledge related to: ${this.titleOf(id)}`);
      for (const h of cur) if (!picked.has(h)) tx.detach('KnowledgeFor', id, h);
      for (const h of picked) if (!cur.has(h)) tx.attach('KnowledgeFor', id, h);
      await this.runOrShow(tx);
    }).open();
  },
  // ---------- property errors (step 4c): what is wrong, and the fixes (Open at line, Copy for help, conversions) ----------
  // one entry per error: the text after "Property error:", the property (none for broken YAML), its conversion
  propErrors(id: string): { text: string; prop: string | null; line: number | null; conv: { label: string; value: unknown } | null }[] {
    const b = this.store.broken.get(id);
    if (b) return [{ text: `the properties can't be read.${b.line ? ` Line ${b.line}:` : ''} ${b.message}`, prop: null, line: b.line, conv: null }];
    return this.store.badProps(id).map(x => ({ text: propErrorText(x.prop, x.type, x.value), prop: x.prop, line: null, conv: conversionFor(x.type, x.value) }));
  },
  // the line a property is on (the opening --- is line 1), from the note's text
  async propLine(id: string, prop: string | null): Promise<number> {
    const b = this.store.broken.get(id); if (b?.line) return b.line;
    const f = this.fileOf(id); if (!f || !prop) return 1;
    const lines = fmPart(await this.app.vault.cachedRead(f)).split('\n'), i = lines.findIndex((l, n) => n > 0 && new RegExp(`^${esc(prop)}\\s*:`).test(l));
    return i >= 0 ? i + 1 : 1;
  },
  // the note in Editing view with the cursor on the line (public: the view's mode in its state, the editor's cursor)
  async openAtLine(id: string, prop: string | null = null) {
    const f = this.fileOf(id); if (!f) return;
    const line = await this.propLine(id, prop), leaf = this.app.workspace.getLeaf(false);
    await leaf.openFile(f, { state: { mode: 'source' }, active: true });
    const v = leaf.view; if (!(v instanceof MarkdownView)) return;
    const pos = { line: Math.max(0, line - 1), ch: 0 }; v.editor.setCursor(pos); v.editor.scrollIntoView({ from: pos, to: pos }, true); v.editor.focus();
    this.note('open-at-line', { id, prop, line });
  },
  // the property block and the errors, for asking someone for help
  async copyForHelp(id: string) {
    const f = this.fileOf(id); if (!f) return;
    const text = await this.app.vault.cachedRead(f), errs = this.propErrors(id).map(e => `- Property error: ${e.text}`).join('\n');
    const block = fmPart(text) || text.split('\n').slice(0, 15).join('\n');
    await navigator.clipboard.writeText(`Project Notebook: property error in ${f.path}\n${errs}\n\nThe properties as written:\n${block}`);
    new Notice('Copied the properties and the error.');
  },
  // a conversion button: the one write allowed over a value that cannot be read, because the person clicked it
  async convertProp(id: string, prop: string, value: unknown) {
    const tx = new Tx(this, `Convert ${prop}: ${this.titleOf(id)}`, { convert: true });
    tx.setProp(id, prop, value);
    const r = await this.runOrShow(tx); if (!r?.ok) return false;
    if (prop === 'title') await this.refreshViews(id, typeof value === 'string' ? value : null);
    return true;
  },
  // ---------- Undo / Redo (step 4) ----------
  async undoLast(): Promise<boolean> { const e = TxRunner.lastUndoable(this); if (!e) { new Notice('Nothing to undo.'); return false; } const ok = await TxRunner.undoEntry(this, e, 'undo'); if (ok) new Notice(`Undone: ${e.title}`); return ok; },
  async redoLast(): Promise<boolean> { const e = TxRunner.lastRedoable(this); if (!e) { new Notice('Nothing to redo.'); return false; } const ok = await TxRunner.undoEntry(this, e, 'redo'); if (ok) new Notice(`Redone: ${e.title.replace(/^Undo: /, '')}`); return ok; },
  async undoEntryById(hid: string): Promise<boolean> { const e = this.journal.history.find(x => x.id === hid); if (!e) return false; const ok = await TxRunner.undoEntry(this, e, e.kind === 'undo' ? 'redo' : 'undo'); if (ok) new Notice(`${e.kind === 'undo' ? 'Redone' : 'Undone'}: ${e.title.replace(/^Undo: /, '')}`); return ok; },
} satisfies ThisType<ProjectNotebook>;
