// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Modal } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import { LOG_TYPES } from '../shared/constants';
import { today, parsePast, moment } from '../shared/dates';

type PN = ProjectNotebook;
// one text box, Enter saves, date in words with backfill, no future dates, entry types
export class LogModal extends Modal {
  P: PN; id: string;
  constructor(P: PN, id: string) { super(P.app); this.P = P; this.id = id; }
  onOpen() {
    const { contentEl } = this; this.setTitle(`Progress note: ${this.P.titleOf(this.id)}`); contentEl.addClass('pn-logmodal');
    const ta = contentEl.createEl('textarea', { attr: { rows: 3, placeholder: 'What happened? (Enter saves, Shift+Enter for a new line)' } });
    const row = contentEl.createDiv({ cls: 'pn-logrow' }); row.createSpan({ text: 'Date ' });
    const di = row.createEl('input', { type: 'text', value: 'today' });
    const cal = row.createEl('input', { type: 'date', attr: { max: today(), tabindex: '-1' } });
    const shown = row.createSpan({ cls: 'pn-date-shown' }); row.createSpan({ text: '  Type ' });
    const sel = row.createEl('select', { cls: 'dropdown' }); for (const t of LOG_TYPES) sel.createEl('option', { text: t, value: t });
    const err = contentEl.createDiv({ cls: 'pn-err' });
    const b = contentEl.createDiv({ cls: 'pn-ask-btns' }).createEl('button', { text: 'Save  (Enter)', cls: 'mod-cta' });
    const check = () => { const d = parsePast(di.value); if (!d) { shown.setText(''); err.setText(`"${di.value}" is not a date I know. Try today, yesterday, fri, 3 days ago or 2026-11-25.`); return null; } if (d.isAfter(moment(), 'day')) { shown.setText(''); err.setText('No future dates: plans go in the due date, What\'s needed, or a "next" entry dated today.'); return null; } err.setText(''); shown.setText('→ ' + d.format('ddd D MMM YYYY')); return d; };
    di.oninput = check; cal.onchange = () => { di.value = cal.value; check(); }; check();
    const save = async () => { const d = check(); if (!d) { di.focus(); return; } if (!ta.value.trim()) { err.setText('Write something first.'); ta.focus(); return; } await this.P.addEntry(this.id, d.format('YYYY-MM-DD'), sel.value, ta.value); this.close(); };
    const onEnter = (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); save(); } };
    ta.addEventListener('keydown', onEnter); di.addEventListener('keydown', onEnter); b.onclick = save;
    setTimeout(() => ta.focus(), 0);
  }
  onClose() { this.contentEl.empty(); }
}
