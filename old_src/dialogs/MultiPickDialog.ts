// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Modal } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import { TYPE_LABEL } from '../shared/constants';
import { normalizeText } from '../shared/util';
import { addButton } from '../views/draw';

// ==== GROUP: Multi-pick dialog ====
// What: tick several (Related to…, Involved people); with `newLabel`, a new name can be added
// Kind: Views (dialog)
// Why grouped: one class
export class MultiPickDialog extends Modal {
  plugin: ProjectNotebook; title: string; ids: string[]; selected: Set<string>; onSave: (picked: Set<string>, news: string[]) => unknown; newLabel: string | undefined; news: string[];
  constructor(plugin: ProjectNotebook, title: string, ids: string[], current: Iterable<string>, onSave: (picked: Set<string>, news: string[]) => unknown, newLabel?: string) { super(plugin.app); this.plugin = plugin; this.title = title; this.ids = ids; this.selected = new Set(current); this.onSave = onSave; this.newLabel = newLabel; this.news = []; }
  onOpen() {
    const plugin = this.plugin, c = this.contentEl; this.setTitle(this.title); c.addClass('pn-form');
    const fi = c.createEl('input', { type: 'text', attr: { placeholder: this.newLabel ? 'Filter, or type a new name' : 'Filter' } }); fi.style.width = '100%';
    const box = c.createDiv({ cls: 'pn-multi' });
    const typed = () => fi.value.trim();
    const canAdd = () => !!this.newLabel && !!typed() && !this.news.some(n => normalizeText(n) === normalizeText(typed()));
    const exact = () => this.ids.some(id => normalizeText(plugin.titleOf(id)) === normalizeText(typed()));
    const addNew = () => { if (!canAdd()) return; this.news.push(typed()); fi.value = ''; draw(); fi.focus(); };
    const draw = () => {
      box.empty(); const q = normalizeText(fi.value);
      if (canAdd()) addButton(box, exact() ? `+ Create another ${typed()}` : `${this.newLabel}: ${typed()}`, addNew, 'pn-multinew');
      for (const n of this.news) { const l = box.createEl('label', { cls: 'pn-multirow' }); const cb = l.createEl('input', { type: 'checkbox' }); cb.checked = true; cb.onchange = () => { this.news = this.news.filter(x => x !== n); draw(); }; l.appendText(` ${n} `); l.createSpan({ cls: 'pn-sub', text: 'new' }); }
      for (const id of this.ids) { if (q && !normalizeText(plugin.titleOf(id)).includes(q)) continue; const l = box.createEl('label', { cls: 'pn-multirow' }); const cb = l.createEl('input', { type: 'checkbox' }); cb.checked = this.selected.has(id); cb.onchange = () => { if (cb.checked) this.selected.add(id); else this.selected.delete(id); }; l.appendText(` ${plugin.label(id)} `); l.createSpan({ cls: 'pn-sub', text: TYPE_LABEL[plugin.nameOf(id)!] }); }
      if (!this.ids.length && !this.news.length && !canAdd()) box.createDiv({ cls: 'pn-empty', text: this.newLabel ? 'Nobody yet: type a name to add someone new.' : 'Nothing to pick yet.' });
    };
    fi.oninput = draw; draw();
    // Enter in the box adds the typed name as new, unless someone listed has exactly that name
    fi.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing && canAdd() && !exact()) { e.preventDefault(); addNew(); } };
    const row = c.createDiv({ cls: 'pn-ask-btns' }); addButton(row, 'Save', () => { this.close(); this.onSave(this.selected, this.news); }, 'mod-cta');
    setTimeout(() => fi.focus(), 0);
  }
  onClose() { this.contentEl.empty(); }
}
// ==== END GROUP: Multi-pick dialog ====
