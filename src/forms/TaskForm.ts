// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Notice } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import { PRIORITIES } from '../shared/constants';
import { parseDue, moment } from '../shared/dates';
import { formatDate, addButton } from '../views/draw';
import { FormBase } from './FormBase';
import { ListSuggest } from './ListSuggest';
import type { NewContext, FormValues } from './types';


// ==== GROUP: Task form ====
// What: the task form (create and edit)
// Kind: Views (form; Task)
// Why grouped: one class; candidate for Concept/Task/Views/
export class TaskForm extends FormBase {
  context: NewContext; existing: string | null; declare parent: string | null; declare checkDue: () => boolean;
  constructor(plugin: ProjectNotebook, ctx: NewContext = {}, existing: string | null = null) { super(plugin); this.context = ctx; this.existing = existing; }
  initial(): FormValues {
    const plugin = this.plugin, ex = this.existing;
    if (ex) {
      const status = !plugin.doneKnown(ex) || plugin.bad(ex, 'status') ? (this.badKeys.add('status'), plugin.bad(ex, 'status') ? plugin.shown(ex, 'status') : `done: ${plugin.shown(ex, 'done')}`) : plugin.isDone(ex) ? (plugin.text(ex, 'status') === 'cancelled' ? 'cancelled' : 'done') : plugin.text(ex, 'status') || 'open';
      return { title: this.propText(ex, 'title'), homes: plugin.store.targets('TaskIn', ex), meeting: plugin.store.target('TaskFromMeeting', ex), owners: plugin.ownersOf(ex).map(id => ({ id })), notify: plugin.notifyOf(ex).map(id => ({ id })), related: plugin.store.targets('RelatedTo', ex), due: this.propText(ex, 'due'), status, target: this.propText(ex, 'target'), priority: this.propText(ex, 'priority'), branch: this.propText(ex, 'branch'), needed: '' };
    }
    const c = this.context, y = plugin.you();
    // a subtask starts with no owner (its parent's owners are offered as chips); a top-level task with You
    const owners = c.owners ? c.owners.map(id => ({ id })) : (!c.parent && y ? [{ id: y }] : []);
    return { title: c.title || '', homes: [...(c.homes || [])], meeting: c.meeting || null, owners, notify: (c.notify || []).map(id => ({ id })), related: [], due: '', status: 'open', target: '', priority: '', branch: '', needed: '' };
  }
  onOpen() {
    const plugin = this.plugin, c = this.contentEl, ex = this.existing; c.addClass('pn-form');
    this.values = this.initial(); this.start = this.initial(); const v = this.values;
    const parent = ex ? plugin.parentOf(ex) : this.context.parent || null; this.parent = parent; this.includeArchive = this.pageArchived();
    this.setTitle(ex ? 'Edit task' : parent ? `New subtask of ${plugin.titleOf(parent)}` : this.context.meeting ? `Action item: ${plugin.titleOf(this.context.meeting)}` : 'New task');
    plugin.note('form-open', { kind: 'task', parent, edit: ex });
    const ti = this.titleInput = this.text(this.field('Title'), 'title', 'What needs doing?');
    if (parent) c.createDiv({ cls: 'pn-sub', text: `Part of: ${[...plugin.ancestors(parent).reverse(), parent].map(a => plugin.titleOf(a)).join(' › ')}` });
    // projects and areas: several, none primary. A subtask is where its parent is; an action item with none of
    // its own uses its meeting's
    if (parent) { const hs = plugin.containersOf(parent); c.createDiv({ cls: 'pn-sub', text: `Projects and areas: ${hs.length ? hs.map(h => plugin.titleOf(h)).join(', ') : 'none'} (from the parent)` }); }
    else {
      const hw = this.chips('Projects and areas', 'homes', this.containerItems(['Project', 'Area']), { placeholder: 'Type a project or area', archBox: true, onChange: () => this.draws.inh?.() });
      const inh = hw.createDiv({ cls: 'pn-sub' }); this.draws.inh = () => { const mh = !v.homes!.length && v.meeting ? plugin.ownParentsOf(v.meeting) : []; inh.setText(mh.length ? `Uses the meeting's: ${mh.map(h => plugin.titleOf(h)).join(', ')}` : !v.homes!.length ? 'None: listed in Warnings' : ''); }; this.draws.inh();
    }
    const r1 = c.createDiv({ cls: 'pn-pair' });
    this.single(this.field('Meeting', r1), 'meeting', () => plugin.byDateDesc(plugin.ofName('Meeting', !!this.includeArchive)).map(id => ({ label: `${plugin.titleOf(id)}`, title: plugin.titleOf(id), id, sub: plugin.bad(id, 'date') ? `⚠ ${plugin.shown(id, 'date')}` : formatDate(plugin.text(id, 'date')) })), 'None', null, () => this.draws.inh?.());
    const r2 = c.createDiv({ cls: 'pn-pair' });
    const dw = this.field('Due', r2), drow = dw.createDiv({ cls: 'pn-daterow' });
    const di = drow.createEl('input', { type: 'text', attr: { placeholder: 'fri, next week, 12/4, in 3 days' } }); di.value = v.due!;
    const cal = drow.createEl('input', { type: 'date', attr: { tabindex: '-1' } }); const dshown = dw.createDiv({ cls: 'pn-date-shown' });
    this.markBad(di, 'due'); if (this.badKeys.has('due')) cal.disabled = true;
    const checkDue = () => { if (this.badKeys.has('due')) return true; const r = parseDue(di.value); if (r.empty) { v.due = ''; dshown.setText(''); return true; } if (r.bad) { dshown.setText(`"${di.value}" is not a date I know`); dshown.addClass('is-bad'); return false; } dshown.removeClass('is-bad'); v.due = r.date.format('YYYY-MM-DD'); dshown.setText('→ ' + r.date.format('ddd D MMM YYYY') + (r.date.isBefore(moment(), 'day') ? ' (in the past)' : '')); return true; };
    di.oninput = checkDue; cal.onchange = () => { di.value = cal.value; checkDue(); }; checkDue(); this.start.due = v.due; this.checkDue = checkDue;
    const sel = this.field('Status', r2).createEl('select', { cls: 'dropdown' });
    for (const s of ['open', ...plugin.settings.statuses.filter(x => x !== 'cancelled'), 'done', 'cancelled']) sel.createEl('option', { text: s, value: s });
    if (this.badKeys.has('status')) sel.createEl('option', { text: `⚠ ${v.status!}`, value: v.status! });
    sel.value = v.status!; sel.onchange = () => { v.status = sel.value; }; this.markBad(sel, 'status');
    // a subtask has at most one owner; its parent's owners are offered as chips to pick from
    const ow = this.chips(parent ? 'Owner' : 'Owners', 'owners', this.personItems(), { people: true, one: !!parent });
    if (parent && !ex) {
      const po = plugin.ownersOf(parent);
      if (po.length) { const hint = ow.createDiv({ cls: 'pn-pick-from' }); hint.appendText("Parent's owners: "); for (const p of po) addButton(hint, plugin.label(p), () => { v.owners = [{ id: p }]; this.draws.owners!(); }, 'pn-chipbtn'); }
    }
    // the "Waiting on" shortcut
    const wi = this.field('Waiting on (shortcut)').createEl('input', { type: 'text', attr: { placeholder: 'Who you are waiting on: sets the owner and adds You to Notify when done' } });
    this.sugs.push(new ListSuggest(this.app, wi, () => plugin.people().filter(x => !plugin.isYou(x)).map(id => ({ label: plugin.titleOf(id), title: plugin.titleOf(id), id })), i => { v.owners = [i.isNew ? { name: i.value } : { id: i.id! }]; const y = plugin.you(); if (y && !v.notify!.some(r => r.id === y)) v.notify!.push({ id: y }); wi.value = ''; this.draws.owners!(); this.draws.notify!(); }, { allowNew: true }));
    this.chips('Notify when done', 'notify', this.personItems(), { people: true });
    if (!parent) this.chips('Related to (other projects and areas)', 'related', this.containerItems(['Project', 'Area']), { placeholder: 'Type a project or area' });
    const r3 = c.createDiv({ cls: 'pn-pair' });
    this.text(this.field('Estimated completion', r3), 'target', 'FY2027 Q3 or a date');
    const prs = this.field('Priority', r3).createEl('select', { cls: 'dropdown' }); for (const x of PRIORITIES) prs.createEl('option', { text: x || '—', value: x }); if (this.badKeys.has('priority')) prs.createEl('option', { text: `⚠ ${v.priority!}`, value: v.priority! }); prs.value = v.priority!; prs.onchange = () => { v.priority = prs.value; }; this.markBad(prs, 'priority');
    this.text(this.field('Git branch', r3), 'branch', '');
    let nta: HTMLTextAreaElement | null = null; if (!ex) { nta = this.field("What's needed").createEl('textarea', { attr: { rows: 2, placeholder: 'Optional. Enter for a new line.' } }); nta.oninput = () => { v.needed = nta!.value; }; }
    this.footer(!ex);
    // keeps projects and areas and meeting, clears the rest
    this.reset = () => { const keep = { homes: [...v.homes!], meeting: v.meeting }; Object.assign(v, this.initial(), keep); this.start = { ...this.initial(), ...keep }; di.value = ''; checkDue(); if (nta) nta.value = ''; prs.value = ''; sel.value = 'open'; for (const d of Object.values(this.draws)) d(); ti.focus(); };
    setTimeout(() => { ti.focus(); if (ti.value) ti.setSelectionRange(ti.value.length, ti.value.length); }, 0);
  }
  async submit(another: boolean) {
    if (this.busy) return;
    const plugin = this.plugin, v = this.values;
    if (!v.title.trim()) { this.errorElement.setText('A title is needed.'); this.titleInput.focus(); return; }
    if (!this.checkDue()) { this.errorElement.setText('The due date is not a date I know.'); return; }
    this.busy = true;
    try {
      if (this.existing) { const ok = await plugin.saveTaskEdit(this.existing, { ...v, title: v.title.trim() }, this.start); if (!ok) return; new Notice('Task saved'); this.confirmed = true; this.close(); return; }
      const id = await plugin.createTask({ ...v, title: v.title.trim(), parent: this.context.parent || null, homes: this.parent ? [] : v.homes }, { ask: true });
      if (!id) return;
      plugin.afterCreate(id);
      if (another) { this.added.push(v.title.trim()); this.addedElement.setText(`Added ${this.added.length}: ${this.added.join(' · ')}`); this.reset(); }
      else { this.confirmed = true; this.close(); }
    } catch (e) { this.showError(e); }
    finally { this.busy = false; }
  }
}
// ==== END GROUP: Task form ====
