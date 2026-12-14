// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { AbstractInputSuggest } from 'obsidian';
import type { App } from 'obsidian';
import type { PickItem } from '../palettes/PickPalette';
import { normalizeText } from '../shared/util';

// ==== GROUP: List suggest ====
// What: the pickers inside forms
// Kind: Views (form part)
// Why grouped: one class
export class ListSuggest extends AbstractInputSuggest<PickItem> {
  items: () => PickItem[]; onPick: (it: PickItem) => void; options: { allowNew?: boolean }; isOpen: boolean;
  constructor(app: App, input: HTMLInputElement, items: () => PickItem[], onPick: (it: PickItem) => void, opts: { allowNew?: boolean } = {}) { super(app, input); this.items = items; this.onPick = onPick; this.options = opts; this.isOpen = false; }
  getSuggestions(q: string) {
    q = q.trim().toLowerCase();
    const all = this.items(); let list = all.filter(i => !q || i.label.toLowerCase().includes(q));
    const exact = all.find(i => normalizeText(i.title || i.label) === normalizeText(q));
    if (exact) list = [exact, ...list.filter(i => i !== exact)];
    list = list.slice(0, 12);
    if (this.options.allowNew && q) list.push({ label: exact ? `+ Create another ${this.getValue().trim()}` : `+ New person: ${this.getValue().trim()}`, isNew: true, value: this.getValue().trim() });
    return list;
  }
  renderSuggestion(i: PickItem, el: HTMLElement) { el.createDiv({ text: i.label }); if (i.subtitle) el.createDiv({ cls: 'pn-sub', text: i.subtitle }); }
  selectSuggestion(i: PickItem) { this.onPick(i); this.close(); }
  open() { super.open(); this.isOpen = true; }
  close() { super.close(); this.isOpen = false; }
}
// ==== END GROUP: List suggest ====
