// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Notice } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import { TYPE_LABEL } from '../shared/constants';
import { parseWhen, moment } from '../shared/dates';
import type { MomentInstance } from '../shared/dates';
import { normalizeText, capitalize } from '../shared/util';
import { FormBase } from './FormBase';
import type { TextKey } from './FormBase';
import type { NewContext, FormValues } from './types';


// ==== GROUP: Fields per type ====
// What: which fields each type's form shows
// Kind: Definition (per-concept table)
// Why grouped: one row per type: candidates for each concept
const FORM_FIELDS = {
  Project: ['title', 'areas', 'relatedAreas', 'scope', 'started', 'people', 'about'], Area: ['title', 'about'], Meeting: ['title', 'date', 'time', 'homes', 'related', 'attendees'],
  Person: ['title', 'role', 'org', 'email', 'phone'],
  Note: ['title', 'homes', 'related', 'about'], Runbook: ['title', 'homes', 'related', 'frequency', 'about'], WriteUp: ['title', 'homes', 'related', 'about'], FilePath: ['title', 'path', 'homes', 'related', 'about'], WebLink: ['title', 'url', 'homes', 'related', 'about'],
};
export type FormName = keyof typeof FORM_FIELDS;
// ==== END GROUP: Fields per type ====
// ==== GROUP: Note form ====
// What: the form for every type but Task and LogEntry (create and edit)
// Kind: Views (form; per-concept fields)
// Why grouped: one class
export class NoteForm extends FormBase {
  name: FormName; context: NewContext; existing: string | null; declare drawWhen: () => MomentInstance | null;
  constructor(plugin: ProjectNotebook, name: FormName, ctx: NewContext = {}, existing: string | null = null) { super(plugin); this.name = name; this.context = ctx; this.existing = existing; }
  initial() {
    const plugin = this.plugin, ex = this.existing, c = this.context, n = this.name, y = plugin.you();
    if (ex) {
      const v: FormValues = { title: this.propText(ex, 'title') };
      for (const f of FORM_FIELDS[n]) {
        if (['role', 'org', 'email', 'phone', 'time', 'frequency', 'url', 'path', 'scope', 'started'].includes(f)) v[f as TextKey | 'scope'] = this.propText(ex, f);
        if (f === 'date') v.when = this.propText(ex, 'date', 'when');
        if (f === 'areas') v.areas = plugin.areasOf(ex); if (f === 'relatedAreas') v.relatedAreas = plugin.relatedAreasOf(ex); if (f === 'people') v.people = plugin.store.targets('ProjectPerson', ex).map(id => ({ id }));
        if (f === 'homes') v.homes = plugin.ownParentsOf(ex); if (f === 'attendees') v.attendees = plugin.attendance(ex).map(a => ({ id: a.person }));
        if (f === 'related') v.related = plugin.store.targets(n === 'Meeting' ? 'RelatedTo' : 'KnowledgeFor', ex);
      }
      if (n === 'Project') v.scope = v.scope || 'work';
      return v;
    }
    const v: FormValues = { title: c.title || '', about: '' };
    for (const f of FORM_FIELDS[n]) {
      if (['role', 'org', 'email', 'phone', 'time', 'frequency', 'url', 'path', 'started'].includes(f)) v[f as TextKey] = '';
      if (f === 'scope') v.scope = 'work'; if (f === 'areas') v.areas = [...(c.areas || [])]; if (f === 'relatedAreas') v.relatedAreas = []; if (f === 'people') v.people = [];
      if (f === 'date') v.when = 'today'; if (f === 'homes') v.homes = [...(c.homes || [])]; if (f === 'related') v.related = []; if (f === 'attendees') v.attendees = y ? [{ id: y }] : [];
    }
    return v;
  }
  onOpen() {
    const plugin = this.plugin, c = this.contentEl, n = this.name, ex = this.existing, F: readonly string[] = FORM_FIELDS[n]; c.addClass('pn-form'); c.dataset.type = n;
    this.values = this.initial(); this.start = this.initial(); const v = this.values; this.includeArchive = this.pageArchived();
    this.setTitle(ex ? `Edit ${TYPE_LABEL[n]}` : `New ${TYPE_LABEL[n]}`); plugin.note('form-open', { kind: n, edit: ex });
    const tw = this.field(n === 'Person' || n === 'Area' ? 'Name' : 'Title');
    const ti = this.titleInput = this.text(tw, 'title', ({ Project: 'What is the project?', Area: 'e.g. your section, a division you work for, a system you maintain', Meeting: 'What is the meeting?', Person: 'Their name', WebLink: 'What the page is', FilePath: 'What the file or folder is' } as Partial<Record<FormName, string>>)[n] || 'Title');
    const uniq = plugin.rules.byId('E-unique-title')?.definition.objects.includes(n);
    const dup = tw.createDiv({ cls: 'pn-sub pn-dup' });
    if (uniq) ti.addEventListener('input', () => { const k = normalizeText(ti.value); const same = k && plugin.ofName(n).find(x => x !== ex && normalizeText(plugin.titleOf(x)) === k); dup.setText(same ? `There is already a ${TYPE_LABEL[n]} called “${plugin.titleOf(same)}”. Saving makes a second one (listed under Repeated titles in Warnings).` : ''); });
    if (F.includes('url')) this.text(this.field('Web address'), 'url', 'https://…');
    if (F.includes('path')) this.text(this.field('File or folder path'), 'path', 'C:\\… or \\\\server\\share\\…');
    if (F.includes('areas')) this.chips('Areas', 'areas', this.containerItems(['Area']), { placeholder: 'Type an area', archBox: true });
    if (F.includes('relatedAreas')) this.chips('Related areas', 'relatedAreas', this.containerItems(['Area']), { placeholder: 'Type an area' });
    if (F.includes('scope')) { const r = c.createDiv({ cls: 'pn-pair' }); const s = this.field('Scope', r).createEl('select', { cls: 'dropdown' }); for (const x of ['work', 'personal']) s.createEl('option', { text: x, value: x }); if (this.badKeys.has('scope')) s.createEl('option', { text: `⚠ ${v.scope!}`, value: v.scope! }); s.value = v.scope!; s.onchange = () => { v.scope = s.value; }; this.markBad(s, 'scope'); if (ex) this.text(this.field('Started (date)', r), 'started', 'YYYY-MM-DD; empty = when it was made'); }
    if (F.includes('people')) this.chips('Involved people', 'people', this.personItems(), { people: true });
    if (F.includes('date')) {
      const r1 = c.createDiv({ cls: 'pn-pair' });
      const ww = this.field('Date', r1), row = ww.createDiv({ cls: 'pn-daterow' });
      const wi = row.createEl('input', { type: 'text', attr: { placeholder: 'today, fri, next week, 12/4, yesterday' } }); wi.value = v.when!;
      const cal = row.createEl('input', { type: 'date', attr: { tabindex: '-1' } }); const shown = ww.createDiv({ cls: 'pn-date-shown' });
      this.markBad(wi, 'when'); if (this.badKeys.has('when')) cal.disabled = true;
      this.drawWhen = () => { if (this.badKeys.has('when')) { shown.setText(''); return null; } const r = parseWhen(wi.value); if (r.bad) { shown.setText(`"${wi.value}" is not a date I know`); shown.addClass('is-bad'); return null; } shown.removeClass('is-bad'); shown.setText('→ ' + r.date!.format('ddd D MMM YYYY')); return r.date!; };
      wi.oninput = () => { v.when = wi.value; this.drawWhen(); }; cal.onchange = () => { wi.value = cal.value; v.when = cal.value; this.drawWhen(); }; this.drawWhen();
      this.text(this.field('Time', r1), 'time', '10:00 (optional)');
    }
    if (F.includes('homes')) this.chips('Projects and areas', 'homes', this.containerItems(['Project', 'Area']), { placeholder: 'Type a project or area', archBox: true });
    if (F.includes('related')) this.chips('Related to (other projects and areas)', 'related', this.containerItems(['Project', 'Area']), { placeholder: 'Type a project or area' });
    if (F.includes('attendees')) this.chips(ex ? 'Invited' : 'Attendees', 'attendees', this.personItems(), { people: true });
    for (const [f, label] of [['role', 'Role'], ['org', 'Organisation'], ['email', 'Email'], ['phone', 'Phone'], ['frequency', 'How often it is run']] as [TextKey, string][]) if (F.includes(f)) this.text(this.field(label), f, '');
    let ta: HTMLTextAreaElement | null = null;
    if (F.includes('about') && !ex) { ta = this.field(({ Project: 'What it is', Area: 'What it covers', Runbook: 'What it produces / why', WriteUp: 'Background / context' } as Partial<Record<FormName, string>>)[n] || 'Text').createEl('textarea', { attr: { rows: 3, placeholder: 'Optional. Enter for a new line.' } }); ta.oninput = () => { v.about = ta!.value; }; }
    this.footer(!ex);
    this.reset = () => { const keep = { areas: v.areas, when: v.when, homes: v.homes, related: v.related }; Object.assign(v, this.initial(), Object.fromEntries(Object.entries(keep).filter(([k]) => k in v))); this.start = JSON.parse(JSON.stringify(v)) as FormValues; this.start.title = ''; v.title = ''; dup.setText(''); if (ta) ta.value = ''; for (const d of Object.values(this.draws)) d(); ti.focus(); };
    setTimeout(() => { ti.focus(); if (ti.value) ti.setSelectionRange(ti.value.length, ti.value.length); }, 0);
  }
  async submit(another: boolean) {
    if (this.busy) return;
    const plugin = this.plugin, v = this.values, n = this.name;
    if (!v.title.trim()) { this.errorElement.setText(n === 'Person' || n === 'Area' ? 'A name is needed.' : 'A title is needed.'); this.titleInput.focus(); return; }
    let date = null; if ((FORM_FIELDS[n] as readonly string[]).includes('date') && !this.badKeys.has('when')) { date = this.drawWhen(); if (!date) { this.errorElement.setText('The date is not a date I know.'); return; } }
    if (v.started && !this.badKeys.has('started') && !moment(v.started, 'YYYY-MM-DD', true).isValid()) { this.errorElement.setText('Started: write the date as YYYY-MM-DD.'); return; }
    this.busy = true;
    try {
      // a date that cannot be read stays as it is (read-only field): compared unchanged, never written
      const vals = { ...v, title: v.title.trim() }; if (date) { vals.date = date.format('YYYY-MM-DD'); delete vals.when; } else if ('when' in vals) { vals.date = vals.when; delete vals.when; }
      if (this.existing) {
        const start = { ...this.start }; if ('when' in start) { start.date = start.when; delete start.when; }
        const ok = n === 'Project' ? await plugin.saveProjectEdit(this.existing, vals, start) : await plugin.saveSimpleEdit(this.existing, vals, start);
        if (!ok) return; new Notice(`${capitalize(TYPE_LABEL[n]!)} saved`); this.confirmed = true; this.close(); return;
      }
      const id = await plugin.createObject(n, vals, { ask: true, fromAll: !!this.context.fromAll });
      if (!id) return;
      plugin.afterCreate(id);
      if (another) { this.added.push(vals.title); this.addedElement.setText(`Added ${this.added.length}: ${this.added.join(' · ')}`); this.reset(); }
      else { this.confirmed = true; this.close(); }
    } catch (e) { this.showError(e); }
    finally { this.busy = false; }
  }
}
// ==== END GROUP: Note form ====
