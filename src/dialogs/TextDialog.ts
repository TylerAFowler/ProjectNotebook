// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Modal } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';

// ==== GROUP: Text dialog ====
// What: one text box with OK
// Kind: Views (dialog)
// Why grouped: one class
export class TextDialog extends Modal {
  title: string; value: string; onOk: (value: string) => unknown;
  constructor(plugin: ProjectNotebook, title: string, value: string, onOk: (value: string) => unknown) { super(plugin.app); this.title = title; this.value = value; this.onOk = onOk; }
  onOpen() { this.setTitle(this.title); const i = this.contentEl.createEl('input', { type: 'text', value: this.value || '' }); i.style.width = '100%'; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); this.close(); this.onOk(i.value); } }; setTimeout(() => { i.focus(); i.select(); }, 0); }
}
// ==== END GROUP: Text dialog ====
