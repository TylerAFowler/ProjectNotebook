// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Modal, Notice } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import { today, parsePast, moment } from '../shared/dates';

// ==== GROUP: Log entry form ====
// What: the LogEntry form: new (from a task) and edit
// Kind: Views (form; LogEntry)
// Why grouped: its values type and the form; candidate for Concept/LogEntry/Views/
export interface LogValues { title: string; date: string; kind: string; text: string }
export class LogForm extends Modal {
  // new (from a task): title (required), date in words with backfill and no future dates, type (the schema's values for
  // LogEntry.kind) and its text; Enter saves, Shift+Enter for a new line. Edit: title, date and type (its text is typed
  // in its own note)
  plugin: ProjectNotebook; task: string; existing: string | null;
  // what follows a new entry made from its task's page (its region gets the cursor)
  onAdded: ((id: string) => void) | null;
  constructor(plugin: ProjectNotebook, task: string, existing: string | null = null, onAdded: ((id: string) => void) | null = null) { super(plugin.app); this.plugin = plugin; this.task = task; this.existing = existing; this.onAdded = onAdded; }
  onOpen() {
    const plugin = this.plugin, ex = this.existing, { contentEl } = this;
    this.setTitle(ex ? `Edit log entry: ${plugin.titleOf(ex)}` : `Progress note: ${plugin.titleOf(this.task)}`); contentEl.addClass('pn-logmodal'); contentEl.addClass('pn-form');
    plugin.note('form-open', { kind: 'LogEntry', edit: ex, task: this.task });
    const kinds = plugin.schema.valuesOf('LogEntry', 'kind');
    const start = { title: ex ? plugin.text(ex, 'title') || '' : '', date: ex ? plugin.text(ex, 'date') || '' : 'today', kind: ex ? plugin.text(ex, 'kind') || '' : kinds[0] ?? '' };
    const tw = contentEl.createDiv({ cls: 'pn-field' }); tw.createEl('label', { text: 'Title' });
    const ti = tw.createEl('input', { type: 'text', cls: 'pn-log-title', attr: { placeholder: 'What is it about? (required)' } }); ti.value = start.title;
    const ta = ex ? null : contentEl.createEl('textarea', { attr: { rows: 3, placeholder: 'What happened? (Enter saves, Shift+Enter for a new line)' } });
    const row = contentEl.createDiv({ cls: 'pn-logrow' }); row.createSpan({ text: 'Date ' });
    const di = row.createEl('input', { type: 'text', value: start.date });
    const cal = row.createEl('input', { type: 'date', attr: { max: today(), tabindex: '-1' } });
    const shown = row.createSpan({ cls: 'pn-date-shown' }); row.createSpan({ text: '  Type ' });
    const sel = row.createEl('select', { cls: 'dropdown' }); for (const t of kinds) sel.createEl('option', { text: t, value: t });
    if (start.kind && !kinds.includes(start.kind)) sel.createEl('option', { text: `⚠ ${start.kind}`, value: start.kind });
    sel.value = start.kind;
    const err = contentEl.createDiv({ cls: 'pn-err' });
    const b = contentEl.createDiv({ cls: 'pn-ask-btns' }).createEl('button', { text: 'Save  (Enter)', cls: 'mod-cta' });
    const check = () => { const d = parsePast(di.value); if (!d) { shown.setText(''); err.setText(`"${di.value}" is not a date I know. Try today, yesterday, fri, 3 days ago or 2026-11-25.`); return null; } if (d.isAfter(moment(), 'day')) { shown.setText(''); err.setText('No future dates: plans go in the due date, What\'s needed, or a "next" entry dated today.'); return null; } err.setText(''); shown.setText('→ ' + d.format('ddd D MMM YYYY')); return d; };
    di.oninput = check; cal.onchange = () => { di.value = cal.value; check(); }; check();
    let busy = false;
    const save = async () => {
      if (busy) return;
      const d = check(); if (!d) { di.focus(); return; }
      if (!ti.value.trim()) { err.setText('A title is needed.'); ti.focus(); return; }
      if (ta && !ta.value.trim()) { err.setText('Write something first.'); ta.focus(); return; }
      const v: LogValues = { title: ti.value.trim(), date: d.format('YYYY-MM-DD'), kind: sel.value, text: ta?.value ?? '' };
      busy = true;
      try {
        if (ex) { if (await plugin.saveLogEntryEdit(ex, v, { ...start, text: '' })) { new Notice('Log entry saved'); this.close(); } }
        else { const id = await plugin.addLogEntry(this.task, v); if (id) { this.close(); this.onAdded?.(id); } }
      } finally { busy = false; }
    };
    const onEnter = (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); void save(); } };
    ti.addEventListener('keydown', onEnter); ta?.addEventListener('keydown', onEnter); di.addEventListener('keydown', onEnter); b.onclick = () => { void save(); };
    setTimeout(() => ti.focus(), 0);
  }
  onClose() { this.contentEl.empty(); }
}
// ==== END GROUP: Log entry form ====
