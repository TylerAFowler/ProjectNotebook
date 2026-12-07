// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Modal, Notice } from 'obsidian';
import { Refused } from '../model/transactions/errors';
import type { TxError } from '../model/transactions/errors';
import type ProjectNotebook from '../ProjectNotebook';
import { btn } from '../views/draw';

type PN = ProjectNotebook;

// ---------- step 10: the first-run setup (Welcome) ----------
export class SetupModal extends Modal {
  P: PN; declare err: HTMLElement;
  constructor(P: PN) { super(P.app); this.P = P; }
  onOpen() {
    const P = this.P, c = this.contentEl, again = P.settings.setupDone; c.addClass('pn-form'); c.addClass('pn-setup');
    this.setTitle(again ? 'Set up Project Notebook (check and repair)' : 'Welcome to Project Notebook');
    c.createDiv({ cls: 'pn-sub', text: again ? 'Setup was done before. Running it again puts back anything missing (its pages) and never makes a second copy.' : 'A few things to start with. You can change all of them later.' });
    const nw = c.createDiv({ cls: 'pn-field' }); nw.createEl('label', { text: 'Your name' });
    const y = P.you(); const ni = nw.createEl('input', { type: 'text', attr: { placeholder: 'e.g. Sam Taylor' } }); ni.value = y ? P.titleOf(y) : ''; if (y) { ni.disabled = true; nw.createDiv({ cls: 'pn-sub', text: 'This is You. Change the name on your own page.' }); } else nw.createDiv({ cls: 'pn-sub', text: 'Makes your Person note; you show as “You” in lists and forms.' });
    const aw = c.createDiv({ cls: 'pn-field' }); aw.createEl('label', { text: 'Your areas (optional, one per line)' });
    const ai = aw.createEl('textarea', { attr: { rows: 3, placeholder: 'e.g. App Dev & Support\nInfrastructure' } });
    aw.createDiv({ cls: 'pn-sub', text: 'An area is a part of your work that never ends: your section, a system you look after. Projects and routine work sit in areas.' });
    const lw = c.createDiv({ cls: 'pn-field pn-checklist' }); lw.createEl('label', { text: 'Hide link notes from search (do this yourself, once)' });
    lw.createDiv({ cls: 'setting-item-description', text: 'Project Notebook keeps each link between two notes (an owner, an area of a project) as a small note in the Links folder. To keep them out of Obsidian\'s search and graph: Settings › Files and links › Excluded files › Manage, add the folder below.' });
    const row = lw.createDiv({ cls: 'pn-btnrow' }); row.createEl('code', { text: 'Links/' }); btn(row, 'Copy “Links/”', async () => { await navigator.clipboard.writeText('Links/'); new Notice('Copied: Links/'); });
    const hw = c.createDiv({ cls: 'pn-field pn-checklist' }); hw.createEl('label', { text: 'Optional: Ctrl+P for the Action palette (do this yourself, once)' });
    hw.createDiv({ cls: 'setting-item-description', text: 'Everything Project Notebook does is in its Action palette (Ctrl+Shift+P); most of Obsidian\'s own commands are not needed here. To give the Action palette Obsidian\'s usual Ctrl+P: Settings › Hotkeys, set "Project Notebook: Action palette" to Ctrl+P and "Command palette: Open command palette" to Ctrl+Shift+P.' });
    this.err = c.createDiv({ cls: 'pn-err' });
    const b = c.createDiv({ cls: 'pn-ask-btns' });
    btn(b, 'Later', () => this.close());
    btn(b, again ? 'Check and repair' : 'Set up', async () => {
      const name = ni.value.trim(); if (!y && !name) { this.err.setText('Your name is needed.'); ni.focus(); return; }
      const areas = ai.value.split('\n').map(s => s.trim()).filter(Boolean);
      try { const r = await P.runSetup(name, areas); if (r) { this.close(); } } catch (e) { this.err.setText(e instanceof Refused ? e.problems.map(p => p.message).join(' ') : 'Setup failed; nothing was made. ' + (e as TxError).message); }
    }, 'mod-cta');
    setTimeout(() => (y ? ai : ni).focus(), 0);
  }
  onClose() { this.contentEl.empty(); }
}
