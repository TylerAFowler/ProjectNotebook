// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Modal } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';

type PN = ProjectNotebook;
export class TextPrompt extends Modal {
  t: string; v: string; ok: (value: string) => unknown;
  constructor(P: PN, title: string, value: string, onOk: (value: string) => unknown) { super(P.app); this.t = title; this.v = value; this.ok = onOk; }
  onOpen() { this.setTitle(this.t); const i = this.contentEl.createEl('input', { type: 'text', value: this.v || '' }); i.style.width = '100%'; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); this.close(); this.ok(i.value); } }; setTimeout(() => { i.focus(); i.select(); }, 0); }
}
