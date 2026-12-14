// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { SuggestModal } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import { normalizeText } from '../shared/util';

// ==== GROUP: Pick palette ====
// What: pick one item, "+ New …", or a switch row
// Kind: Views (palette)
// Why grouped: one SuggestModal with its item type
// a row of a picker: an item (id), "+ New …" (isNew, value), or a switch row (showDone)
export interface PickItem { label: string; title?: string; id?: string | null; subtitle?: string; showDone?: boolean; isNew?: boolean; value?: string }
export class PickPalette extends SuggestModal<PickItem> {
  // newLabel: offer "+ New person: X" for what was typed, as the forms' person boxes do
  items: PickItem[]; onPick: (it: PickItem) => unknown; newLabel: string | undefined;
  constructor(plugin: ProjectNotebook, items: PickItem[], placeholder: string, onPick: (it: PickItem) => unknown, newLabel?: string) { super(plugin.app); this.items = items; this.onPick = onPick; this.newLabel = newLabel; this.setPlaceholder(placeholder); }
  getSuggestions(q: string) {
    const t = q.trim(); q = q.toLowerCase(); const list = this.items.filter(i => i.showDone || i.label.toLowerCase().includes(q));
    if (!this.newLabel || !t) return list;
    const exact = this.items.find(i => normalizeText(i.title || i.label) === normalizeText(t));
    return [...(exact ? [exact, ...list.filter(i => i !== exact)] : list), { label: exact ? `+ Create another ${t}` : `${this.newLabel}: ${t}`, isNew: true, value: t }];
  }
  renderSuggestion(i: PickItem, el: HTMLElement) { el.createDiv({ text: i.label, cls: i.showDone ? 'pn-sub' : '' }); if (i.subtitle) el.createDiv({ cls: 'pn-sub', text: i.subtitle }); }
  onChooseSuggestion(i: PickItem) { this.onPick(i); }
}
// ==== END GROUP: Pick palette ====
