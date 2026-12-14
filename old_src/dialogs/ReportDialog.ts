// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Modal, Notice } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import { plural } from '../shared/util';
import { addButton } from '../views/draw';

// ==== GROUP: Report dialog ====
// What: the Check references report and its row type
// Kind: Views (dialog)
// Why grouped: one class with its row type
// a row of the Check references report
export interface ReportRow { id: string; label?: string; rule: string; what: string; action?: [string, () => unknown] | null }
export class ReportDialog extends Modal {
  plugin: ProjectNotebook; rows: ReportRow[]; elapsedMs: number; notesChecked: number;
  constructor(plugin: ProjectNotebook, rows: ReportRow[], ms: number, n: number) { super(plugin.app); this.plugin = plugin; this.rows = rows; this.elapsedMs = ms; this.notesChecked = n; }
  onOpen() {
    const plugin = this.plugin, c = this.contentEl; this.setTitle(`Check references: ${plural(this.rows.length, 'problem')}`); c.addClass('pn-report');
    c.createDiv({ cls: 'pn-sub', text: `${this.notesChecked} notes checked in ${this.elapsedMs} ms. Nothing is changed unless you click a button on a row.` });
    if (!this.rows.length) c.createDiv({ cls: 'pn-empty', text: 'No problems found.' });
    const by = new Map<string, ReportRow[]>(); for (const r of this.rows) { if (!by.has(r.id)) by.set(r.id, []); by.get(r.id)!.push(r); }
    for (const [id, rs] of by) {
      const d = c.createDiv({ cls: 'pn-reprow' });
      if (plugin.exists(id)) { const a = d.createEl('a', { cls: 'internal-link', text: plugin.titleOf(id) }); a.onclick = e => { e.preventDefault(); this.close(); plugin.openId(id); }; } else d.createSpan({ text: rs[0]!.label || id });
      for (const r of rs) { const line = d.createDiv({ cls: 'pn-sub', text: `${r.rule}: ${r.what} ` }); if (r.action) { const b = line.createEl('button', { cls: 'pn-repbtn', text: r.action[0] }); b.onclick = async () => { b.disabled = true; await r.action![1](); b.setText('Done'); }; } }
    }
    const row = c.createDiv({ cls: 'pn-ask-btns' });
    addButton(row, 'Copy the report', async () => { await navigator.clipboard.writeText(this.rows.map(r => `${r.id}\t${r.rule}\t${r.what}`).join('\n')); new Notice('Report copied'); });
  }
}
// ==== END GROUP: Report dialog ====
