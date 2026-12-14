// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Modal } from 'obsidian';
import { ask } from '../dialogs/AskDialog';
import { Refused } from '../old_concepts/transactions/errors';
import type { TransactionError } from '../old_concepts/transactions/errors';
import type { PickItem } from '../palettes/PickPalette';
import type ProjectNotebook from '../ProjectNotebook';
import { TYPE_LABEL } from '../shared/constants';
import { normalizeText } from '../shared/util';
import { addButton } from '../views/draw';
import { ListSuggest } from './ListSuggest';
import type { FormValues, PersonRef } from './types';

// ==== GROUP: Field keys ====
// What: text and chip field keys
// Kind: Definition (types)
// Why grouped: two local types
export type TextKey = 'title' | 'target' | 'branch' | 'role' | 'org' | 'email' | 'phone' | 'time' | 'frequency' | 'url' | 'path' | 'started';
type ChipKey = 'homes' | 'related' | 'areas' | 'relatedAreas' | 'owners' | 'notify' | 'people' | 'attendees';
// ==== END GROUP: Field keys ====
// ==== GROUP: Form base ====
// What: the shared form frame: fields, chips, single pickers, Enter / Ctrl+Enter, the Discard question, read-only fields for values that cannot be read
// Kind: Views (form base)
// Why grouped: one abstract class every form extends
export abstract class FormBase extends Modal {
  plugin: ProjectNotebook; sugs: ListSuggest[]; added: string[]; confirmed: boolean; draws: Record<string, () => void>;
  declare values: FormValues; declare start: FormValues; declare asking: boolean; declare titleInput: HTMLInputElement;
  declare errorElement: HTMLElement; declare addedElement: HTMLElement; declare includeArchive: boolean; declare busy: boolean; declare reset: () => void;
  // form fields whose property cannot be read: shown as typed and read-only, never written
  badKeys = new Set<string>();
  constructor(plugin: ProjectNotebook) { super(plugin.app); this.plugin = plugin; this.sugs = []; this.added = []; this.confirmed = false; this.draws = {}; }
  propText(id: string, prop: string, key: string = prop): string {
    // the value of a text-like property for a form, as typed when it cannot be read (and the field marked read-only)
    if (this.plugin.bad(id, prop)) { this.badKeys.add(key); return this.plugin.shown(id, prop); } return this.plugin.text(id, prop) || '';
  }
  markBad(el: HTMLInputElement | HTMLSelectElement, key: string) {
    if (!this.badKeys.has(key)) return;
    el.disabled = true; el.addClass('pn-badinput');
    el.insertAdjacentElement('afterend', createDiv({ cls: 'pn-badval pn-badnote', text: "This value can't be read. Fix it from the note's bar or in the YAML." }));
  }
  abstract submit(another: boolean): Promise<void>;
  key(o: FormValues) { return JSON.stringify(o, (k, x: unknown) => (x && typeof x === 'object' && !Array.isArray(x) && ((x as PersonRef).id || (x as PersonRef).name)) ? ((x as PersonRef).id ? 'i:' + (x as PersonRef).id : 'n:' + (x as PersonRef).name) : x); }
  dirty() { return this.key(this.values) !== this.key(this.start); }
  anyOpen() { return this.sugs.some(s => s.isOpen); }
  close() {
    if (this.anyOpen()) { this.sugs.forEach(s => s.isOpen && s.close()); return; }
    if (this.confirmed || !this.dirty() || this.asking) return super.close();
    this.asking = true;
    ask(this.plugin, 'Discard what you typed?', null, [['discard', 'Discard', { warning: true }], ['keep', 'Keep editing', { cancel: true }]]).then(a => { this.asking = false; if (a === 'discard') { this.confirmed = true; super.close(); } else setTimeout(() => this.titleInput?.focus(), 0); });
  }
  field(label: string, parentEl = this.contentEl) { const w = parentEl.createDiv({ cls: 'pn-field' }); w.createEl('label', { text: label }); return w; }
  text(wrap: HTMLElement, key: TextKey, placeholder: string) { const i = wrap.createEl('input', { type: 'text', attr: { placeholder: placeholder || '' } }); i.value = this.values[key] ?? ''; i.oninput = () => { this.values[key] = i.value; this.errorElement?.setText(''); }; this.draws[key] = () => { i.value = this.values[key] ?? ''; }; this.markBad(i, key); return i; }
  label(r: PersonRef) { const plugin = this.plugin; return r.id ? (plugin.isYou(r.id) ? 'You' : plugin.titleOf(r.id)) : r.name ? `${r.name} (new)` : '?'; }
  single(wrap: HTMLElement, key: 'meeting', itemsFn: () => PickItem[], placeholder: string, inherited: (() => string) | null, onSet?: () => void) {
    // one-link field; `inherited` = what an empty field takes from elsewhere, shown as "X (from …)"
    const plugin = this.plugin, v = this.values, inp = wrap.createEl('input', { type: 'text' });
    const draw = () => { const inh = !v[key] && inherited ? inherited() : null; inp.value = v[key] ? (v[key] === '+first' ? '(a new knowledge base)' : plugin.titleOf(v[key])) + (v[key] !== '+first' && plugin.archived(v[key]) ? ' (archived)' : '') : inh || ''; inp.toggleClass('pn-inherited', !!inh); inp.placeholder = placeholder; };
    draw(); this.draws[key] = draw;
    this.sugs.push(new ListSuggest(this.app, inp, itemsFn, i => { v[key] = i.id; draw(); onSet?.(); }));
    inp.addEventListener('focus', () => { if (inp.hasClass('pn-inherited')) inp.select(); });
    inp.addEventListener('change', () => { const t = inp.value.trim(); if (!t || (inp.hasClass('pn-inherited') && t === inherited?.())) { v[key] = null; draw(); onSet?.(); return; } const hit = itemsFn().find(i => normalizeText(i.title || i.label) === normalizeText(t)); if (hit) v[key] = hit.id; draw(); onSet?.(); });
    return inp;
  }
  chips(label: string, key: ChipKey, itemsFn: () => PickItem[], opts: { people?: boolean; one?: boolean; placeholder?: string; archBox?: boolean; onChange?: () => void } = {}) {
    // chips: people ({id} or {name}) when `people`, else IDs
    // the list holds people ({id} or {name}) when opts.people, else IDs
    const plugin = this.plugin, v = this.values as Record<ChipKey, (string | PersonRef)[]>, w = this.field(label), box = w.createDiv({ cls: 'pn-chips' }), inp = createEl('input', { type: 'text', attr: { placeholder: opts.placeholder || 'Type a name' } });
    const lab = (x: string | PersonRef) => opts.people ? this.label(x as PersonRef) : plugin.titleOf(x as string) + (plugin.archived(x as string) && !this.includeArchive ? ' (archived)' : '');
    if (opts.archBox) this.archBox(w.querySelector('label')!);
    const draw = () => {
      box.querySelectorAll('.pn-chip').forEach(e => e.remove());
      for (const r of v[key]) { const ch = createSpan({ cls: 'pn-chip', text: lab(r) }); const x = ch.createSpan({ cls: 'pn-x', text: ' ×' }); x.onclick = () => { v[key] = v[key].filter(p => p !== r); draw(); opts.onChange?.(); }; box.insertBefore(ch, inp); }
    };
    box.appendChild(inp); draw(); this.draws[key] = draw;
    const has = (id: string | null | undefined) => v[key].some(r => (opts.people ? (r as PersonRef).id : r) === id);
    this.sugs.push(new ListSuggest(this.app, inp, () => itemsFn().filter(i => !has(i.id)), i => {
      const r = opts.people ? (i.isNew ? { name: i.value } : { id: i.id! }) : i.id!;
      if (opts.one) v[key] = [r]; else v[key].push(r);
      inp.value = ''; draw(); opts.onChange?.();
    }, { allowNew: !!opts.people }));
    inp.addEventListener('keydown', e => { if (e.key === 'Backspace' && !inp.value && v[key].length) { v[key].pop(); draw(); opts.onChange?.(); } });
    return w;
  }
  archBox(labelEl: HTMLElement) {
    // the archive check box of a form: ticked, its project and area boxes offer archived ones too. It starts ticked
    // when the form is opened from an archived page
    const lab = createEl('label', { cls: 'pn-formarch' }), cb = lab.createEl('input', { type: 'checkbox' }); labelEl.insertAdjacentElement('beforebegin', lab);
    cb.checked = !!this.includeArchive; lab.appendText(' archive'); lab.setAttr('aria-label', 'Offer archived projects and areas too');
    cb.onchange = () => { this.includeArchive = cb.checked; for (const d of Object.values(this.draws)) d(); };
  }
  personItems() { const plugin = this.plugin; return () => plugin.people().map(id => ({ label: plugin.isYou(id) ? `You (${plugin.titleOf(id)})` : plugin.titleOf(id), title: plugin.titleOf(id), id })); }
  containerItems(names: string[], exclude?: string) { const plugin = this.plugin; return () => plugin.containers(names, !!this.includeArchive).filter(id => id !== exclude).map(id => ({ label: plugin.titleOf(id) + (plugin.archived(id) ? ' (archived)' : ''), title: plugin.titleOf(id), id, sub: names.length > 1 ? TYPE_LABEL[plugin.nameOf(id)!] : '' })); }
  pageArchived() {
    // forms follow the open page: opened from an archived page, the archive box starts ticked
    const cur = this.plugin.mainFile()?.basename; return !!cur && !!this.plugin.nameOf(cur) && this.plugin.archived(cur);
  }
  footer(another: boolean) {
    const c = this.contentEl; this.errorElement = c.createDiv({ cls: 'pn-err' });
    const foot = c.createDiv({ cls: 'pn-foot' }); this.addedElement = foot.createDiv({ cls: 'pn-added' });
    const btns = foot.createDiv({ cls: 'pn-ask-btns' });
    if (another) addButton(btns, 'Save and add another  (Ctrl+Enter)', () => this.submit(true));
    addButton(btns, 'Save  (Enter)', () => this.submit(false), 'mod-cta');
    this.modalEl.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.isComposing || this.anyOpen()) return;
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); this.submit(another); return; }
      if (['TEXTAREA', 'BUTTON', 'SELECT'].includes((e.target as HTMLElement).tagName)) return;
      e.preventDefault(); this.submit(false);
    });
  }
  showError(e: unknown) { if (e instanceof Refused) this.errorElement.setText(e.problems.map(p => p.message).join(' ')); else if (!(e as TransactionError).rolledBack) { console.error(e); this.errorElement.setText('Could not save: ' + (e as TransactionError).message); } else this.errorElement.setText('Could not save; nothing was changed. ' + (e as TransactionError).message); }
  onClose() { this.contentEl.empty(); }
}
// ==== END GROUP: Form base ====
