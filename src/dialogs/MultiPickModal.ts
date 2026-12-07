// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Modal } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import { TYPE_LABEL } from '../shared/constants';
import { norm } from '../shared/util';
import { btn } from '../views/draw';

type PN = ProjectNotebook;
// tick several (Related to…, Involved people); with `newLabel`, a name nobody has can be added as new
export class MultiPickModal extends Modal {
  P: PN; t: string; ids: string[]; sel: Set<string>; onSave: (picked: Set<string>, news: string[]) => unknown; newLabel: string | undefined; news: string[];
  constructor(P: PN, title: string, ids: string[], current: Iterable<string>, onSave: (picked: Set<string>, news: string[]) => unknown, newLabel?: string) { super(P.app); this.P = P; this.t = title; this.ids = ids; this.sel = new Set(current); this.onSave = onSave; this.newLabel = newLabel; this.news = []; }
  onOpen() {
    const P = this.P, c = this.contentEl; this.setTitle(this.t); c.addClass('pn-form');
    const fi = c.createEl('input', { type: 'text', attr: { placeholder: this.newLabel ? 'Filter, or type a new name' : 'Filter' } }); fi.style.width = '100%';
    const box = c.createDiv({ cls: 'pn-multi' });
    const typed = () => fi.value.trim();
    const canAdd = () => !!this.newLabel && !!typed() && !this.news.some(n => norm(n) === norm(typed()));
    const exact = () => this.ids.some(id => norm(P.titleOf(id)) === norm(typed()));
    const addNew = () => { if (!canAdd()) return; this.news.push(typed()); fi.value = ''; draw(); fi.focus(); };
    const draw = () => {
      box.empty(); const q = norm(fi.value);
      if (canAdd()) btn(box, exact() ? `+ Create another ${typed()}` : `${this.newLabel}: ${typed()}`, addNew, 'pn-multinew');
      for (const n of this.news) { const l = box.createEl('label', { cls: 'pn-multirow' }); const cb = l.createEl('input', { type: 'checkbox' }); cb.checked = true; cb.onchange = () => { this.news = this.news.filter(x => x !== n); draw(); }; l.appendText(` ${n} `); l.createSpan({ cls: 'pn-sub', text: 'new' }); }
      for (const id of this.ids) { if (q && !norm(P.titleOf(id)).includes(q)) continue; const l = box.createEl('label', { cls: 'pn-multirow' }); const cb = l.createEl('input', { type: 'checkbox' }); cb.checked = this.sel.has(id); cb.onchange = () => { if (cb.checked) this.sel.add(id); else this.sel.delete(id); }; l.appendText(` ${P.label(id)} `); l.createSpan({ cls: 'pn-sub', text: TYPE_LABEL[P.nameOf(id)!] }); }
      if (!this.ids.length && !this.news.length && !canAdd()) box.createDiv({ cls: 'pn-empty', text: this.newLabel ? 'Nobody yet: type a name to add someone new.' : 'Nothing to pick yet.' });
    };
    fi.oninput = draw; draw();
    // Enter in the box adds the typed name as new, unless someone listed has exactly that name
    fi.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing && canAdd() && !exact()) { e.preventDefault(); addNew(); } };
    const row = c.createDiv({ cls: 'pn-ask-btns' }); btn(row, 'Save', () => { this.close(); this.onSave(this.sel, this.news); }, 'mod-cta');
    setTimeout(() => fi.focus(), 0);
  }
  onClose() { this.contentEl.empty(); }
}
