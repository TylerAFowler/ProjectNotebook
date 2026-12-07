// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Modal, Notice } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import { plural } from '../shared/util';
import { btn } from '../views/draw';

type PN = ProjectNotebook;
// a row of the Check references report
export interface ReportRow { id: string; label?: string; rule: string; what: string; act?: [string, () => unknown] | null }
export class ReportModal extends Modal {
  P: PN; rows: ReportRow[]; ms: number; n: number;
  constructor(P: PN, rows: ReportRow[], ms: number, n: number) { super(P.app); this.P = P; this.rows = rows; this.ms = ms; this.n = n; }
  onOpen() {
    const P = this.P, c = this.contentEl; this.setTitle(`Check references: ${plural(this.rows.length, 'problem')}`); c.addClass('pn-report');
    c.createDiv({ cls: 'pn-sub', text: `${this.n} notes checked in ${this.ms} ms. Nothing is changed unless you click a button on a row.` });
    if (!this.rows.length) c.createDiv({ cls: 'pn-empty', text: 'No problems found.' });
    const by = new Map<string, ReportRow[]>(); for (const r of this.rows) { if (!by.has(r.id)) by.set(r.id, []); by.get(r.id)!.push(r); }
    for (const [id, rs] of by) {
      const d = c.createDiv({ cls: 'pn-reprow' });
      if (P.exists(id)) { const a = d.createEl('a', { cls: 'internal-link', text: P.titleOf(id) }); a.onclick = e => { e.preventDefault(); this.close(); P.openId(id); }; } else d.createSpan({ text: rs[0]!.label || id });
      for (const r of rs) { const line = d.createDiv({ cls: 'pn-sub', text: `${r.rule}: ${r.what} ` }); if (r.act) { const b = line.createEl('button', { cls: 'pn-repbtn', text: r.act[0] }); b.onclick = async () => { b.disabled = true; await r.act![1](); b.setText('Done'); }; } }
    }
    const row = c.createDiv({ cls: 'pn-ask-btns' });
    btn(row, 'Copy the report', async () => { await navigator.clipboard.writeText(this.rows.map(r => `${r.id}\t${r.rule}\t${r.what}`).join('\n')); new Notice('Report copied'); });
  }
}
