// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Modal } from 'obsidian';
import { ask } from '../dialogs/Ask';
import { Refused } from '../model/transactions/errors';
import type { TxError } from '../model/transactions/errors';
import type { PickItem } from '../palettes/PickModal';
import type ProjectNotebook from '../ProjectNotebook';
import { TYPE_LABEL } from '../shared/constants';
import { norm } from '../shared/util';
import { btn } from '../views/draw';
import { ListSuggest } from './ListSuggest';
import type { FormV, PersonRef } from './types';

type PN = ProjectNotebook;
export type TextKey = 'title' | 'target' | 'branch' | 'role' | 'org' | 'email' | 'phone' | 'time' | 'frequency' | 'url' | 'path' | 'started';
type ChipKey = 'homes' | 'related' | 'areas' | 'relatedAreas' | 'owners' | 'notify' | 'people' | 'attendees';
// the shared form frame: fields, chips, single pickers, Enter / Ctrl+Enter, Discard question
export abstract class FormBase extends Modal {
  P: PN; sugs: ListSuggest[]; added: string[]; confirmed: boolean; draws: Record<string, () => void>;
  declare v: FormV; declare start: FormV; declare asking: boolean; declare titleInput: HTMLInputElement;
  declare err: HTMLElement; declare addedEl: HTMLElement; declare arch: boolean; declare busy: boolean; declare reset: () => void;
  // form fields whose property cannot be read (step 4c): shown as typed and read-only, never written (TODO 69)
  badKeys = new Set<string>();
  constructor(P: PN) { super(P.app); this.P = P; this.sugs = []; this.added = []; this.confirmed = false; this.draws = {}; }
  // the value of a text-like property for a form, as typed when it cannot be read (and the field marked read-only)
  propText(id: string, prop: string, key: string = prop): string { if (this.P.bad(id, prop)) { this.badKeys.add(key); return this.P.shown(id, prop); } return this.P.str(id, prop) || ''; }
  markBad(el: HTMLInputElement | HTMLSelectElement, key: string) {
    if (!this.badKeys.has(key)) return;
    el.disabled = true; el.addClass('pn-badinput');
    el.insertAdjacentElement('afterend', createDiv({ cls: 'pn-badval pn-badnote', text: "This value can't be read. Fix it from the note's bar or in the YAML." }));
  }
  abstract submit(another: boolean): Promise<void>;
  key(o: FormV) { return JSON.stringify(o, (k, x: unknown) => (x && typeof x === 'object' && !Array.isArray(x) && ((x as PersonRef).id || (x as PersonRef).name)) ? ((x as PersonRef).id ? 'i:' + (x as PersonRef).id : 'n:' + (x as PersonRef).name) : x); }
  dirty() { return this.key(this.v) !== this.key(this.start); }
  anyOpen() { return this.sugs.some(s => s.isOpen); }
  close() {
    if (this.anyOpen()) { this.sugs.forEach(s => s.isOpen && s.close()); return; }
    if (this.confirmed || !this.dirty() || this.asking) return super.close();
    this.asking = true;
    ask(this.P, 'Discard what you typed?', null, [['discard', 'Discard', { warning: true }], ['keep', 'Keep editing', { cancel: true }]]).then(a => { this.asking = false; if (a === 'discard') { this.confirmed = true; super.close(); } else setTimeout(() => this.titleInput?.focus(), 0); });
  }
  field(label: string, parentEl = this.contentEl) { const w = parentEl.createDiv({ cls: 'pn-field' }); w.createEl('label', { text: label }); return w; }
  text(wrap: HTMLElement, key: TextKey, placeholder: string) { const i = wrap.createEl('input', { type: 'text', attr: { placeholder: placeholder || '' } }); i.value = this.v[key] ?? ''; i.oninput = () => { this.v[key] = i.value; this.err?.setText(''); }; this.draws[key] = () => { i.value = this.v[key] ?? ''; }; this.markBad(i, key); return i; }
  label(r: PersonRef) { const P = this.P; return r.id ? (P.isYou(r.id) ? 'You' : P.titleOf(r.id)) : r.name ? `${r.name} (new)` : '?'; }
  // one-link field; `inherited` = what an empty field takes from elsewhere, shown as "X (from …)"
  single(wrap: HTMLElement, key: 'meeting', itemsFn: () => PickItem[], placeholder: string, inherited: (() => string) | null, onSet?: () => void) {
    const P = this.P, v = this.v, inp = wrap.createEl('input', { type: 'text' });
    const draw = () => { const inh = !v[key] && inherited ? inherited() : null; inp.value = v[key] ? (v[key] === '+first' ? '(a new knowledge base)' : P.titleOf(v[key])) + (v[key] !== '+first' && P.archived(v[key]) ? ' (archived)' : '') : inh || ''; inp.toggleClass('pn-inherited', !!inh); inp.placeholder = placeholder; };
    draw(); this.draws[key] = draw;
    this.sugs.push(new ListSuggest(this.app, inp, itemsFn, i => { v[key] = i.id; draw(); onSet?.(); }));
    inp.addEventListener('focus', () => { if (inp.hasClass('pn-inherited')) inp.select(); });
    inp.addEventListener('change', () => { const t = inp.value.trim(); if (!t || (inp.hasClass('pn-inherited') && t === inherited?.())) { v[key] = null; draw(); onSet?.(); return; } const hit = itemsFn().find(i => norm(i.title || i.label) === norm(t)); if (hit) v[key] = hit.id; draw(); onSet?.(); });
    return inp;
  }
  // chips: people ({id} or {name}) when `people`, else ids
  chips(label: string, key: ChipKey, itemsFn: () => PickItem[], opts: { people?: boolean; one?: boolean; placeholder?: string; archBox?: boolean; onChange?: () => void } = {}) {
    // the list holds people ({id} or {name}) when opts.people, else IDs
    const P = this.P, v = this.v as Record<ChipKey, (string | PersonRef)[]>, w = this.field(label), box = w.createDiv({ cls: 'pn-chips' }), inp = createEl('input', { type: 'text', attr: { placeholder: opts.placeholder || 'Type a name' } });
    const lab = (x: string | PersonRef) => opts.people ? this.label(x as PersonRef) : P.titleOf(x as string) + (P.archived(x as string) && !this.arch ? ' (archived)' : '');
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
  // the archive check box of a form (tools follow the open page): ticked, its project and area boxes offer
  // archived ones too. It starts ticked when the form is opened from an archived page
  archBox(labelEl: HTMLElement) {
    const lab = createEl('label', { cls: 'pn-formarch' }), cb = lab.createEl('input', { type: 'checkbox' }); labelEl.insertAdjacentElement('beforebegin', lab);
    cb.checked = !!this.arch; lab.appendText(' archive'); lab.setAttr('aria-label', 'Offer archived projects and areas too');
    cb.onchange = () => { this.arch = cb.checked; for (const d of Object.values(this.draws)) d(); };
  }
  personItems() { const P = this.P; return () => P.people().map(id => ({ label: P.isYou(id) ? `You (${P.titleOf(id)})` : P.titleOf(id), title: P.titleOf(id), id })); }
  containerItems(names: string[], exclude?: string) { const P = this.P; return () => P.containers(names, !!this.arch).filter(id => id !== exclude).map(id => ({ label: P.titleOf(id) + (P.archived(id) ? ' (archived)' : ''), title: P.titleOf(id), id, sub: names.length > 1 ? TYPE_LABEL[P.nameOf(id)!] : '' })); }
  // forms follow the open page: opened from an archived page, the archive box starts ticked
  pageArch() { const cur = this.P.mainFile()?.basename; return !!cur && !!this.P.nameOf(cur) && this.P.archived(cur); }
  footer(another: boolean) {
    const c = this.contentEl; this.err = c.createDiv({ cls: 'pn-err' });
    const foot = c.createDiv({ cls: 'pn-foot' }); this.addedEl = foot.createDiv({ cls: 'pn-added' });
    const btns = foot.createDiv({ cls: 'pn-ask-btns' });
    if (another) btn(btns, 'Save and add another  (Ctrl+Enter)', () => this.submit(true));
    btn(btns, 'Save  (Enter)', () => this.submit(false), 'mod-cta');
    this.modalEl.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.isComposing || this.anyOpen()) return;
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); this.submit(another); return; }
      if (['TEXTAREA', 'BUTTON', 'SELECT'].includes((e.target as HTMLElement).tagName)) return;
      e.preventDefault(); this.submit(false);
    });
  }
  showError(e: unknown) { if (e instanceof Refused) this.err.setText(e.problems.map(p => p.message).join(' ')); else if (!(e as TxError).rolledBack) { console.error(e); this.err.setText('Could not save: ' + (e as TxError).message); } else this.err.setText('Could not save; nothing was changed. ' + (e as TxError).message); }
  onClose() { this.contentEl.empty(); }
}
