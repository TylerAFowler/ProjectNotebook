// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Modal } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import { moment } from '../shared/dates';
import { plural } from '../shared/util';
import { addButton } from '../views/draw';

// ==== GROUP: History dialog ====
// What: the Undo history: newest first; Undo on an action, Redo on an undo; stays open after each one
// Kind: Views (dialog)
// Why grouped: one class
export class HistoryDialog extends Modal {
  plugin: ProjectNotebook; busy: boolean;
  constructor(plugin: ProjectNotebook) { super(plugin.app); this.plugin = plugin; this.busy = false; }
  onOpen() { this.setTitle('History'); this.contentEl.addClass('pn-report'); this.draw(); }
  draw() {
    const plugin = this.plugin, c = this.contentEl; c.empty();
    const h = [...plugin.journal.history].reverse();
    c.createDiv({ cls: 'pn-sub', text: `The last ${plural(h.length, 'action')} (kept: ${plugin.settings.undoHistory}). An action is undone only if the notes it changed are still as it left them.` });
    if (!h.length) c.createDiv({ cls: 'pn-empty', text: 'Nothing yet.' });
    for (const e of h) {
      const d = c.createDiv({ cls: 'pn-reprow pn-hist' + (e.undoneBy ? ' is-undone' : '') });
      d.createSpan({ text: e.title }); d.createSpan({ cls: 'pn-sub', text: `  ${moment(e.at).format('D MMM HH:mm')} · ${plural(e.steps.length, 'note')}${e.undoneBy ? ' · undone' : ''}` });
      if (!e.undoneBy) addButton(d, e.kind === 'undo' ? 'Redo' : 'Undo', async () => { if (this.busy) return; this.busy = true; try { await plugin.undoEntryById(e.id); } finally { this.busy = false; this.draw(); } }, 'pn-repbtn');
    }
  }
  onClose() { this.contentEl.empty(); }
}
// ==== END GROUP: History dialog ====
