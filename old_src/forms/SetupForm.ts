// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { Modal, Notice } from 'obsidian';
import { Refused } from '../old_concepts/transactions/errors';
import type { TransactionError } from '../old_concepts/transactions/errors';
import type ProjectNotebook from '../ProjectNotebook';
import { addButton } from '../views/draw';


// ==== GROUP: Setup form ====
// What: the first-run setup (Welcome)
// Kind: Views (form)
// Why grouped: one class
export class SetupForm extends Modal {
  plugin: ProjectNotebook; declare errorElement: HTMLElement;
  constructor(plugin: ProjectNotebook) { super(plugin.app); this.plugin = plugin; }
  onOpen() {
    const plugin = this.plugin, c = this.contentEl, again = plugin.settings.setupDone; c.addClass('pn-form'); c.addClass('pn-setup');
    this.setTitle(again ? 'Set up Project Notebook (check and repair)' : 'Welcome to Project Notebook');
    c.createDiv({ cls: 'pn-sub', text: again ? 'Setup was done before. Running it again puts back anything missing (its pages) and never makes a second copy.' : 'A few things to start with. You can change all of them later.' });
    const nw = c.createDiv({ cls: 'pn-field' }); nw.createEl('label', { text: 'Your name' });
    const y = plugin.you(); const ni = nw.createEl('input', { type: 'text', attr: { placeholder: 'e.g. Sam Taylor' } }); ni.value = y ? plugin.titleOf(y) : ''; if (y) { ni.disabled = true; nw.createDiv({ cls: 'pn-sub', text: 'This is You. Change the name on your own page.' }); } else nw.createDiv({ cls: 'pn-sub', text: 'Makes your Person note; you show as “You” in lists and forms.' });
    const aw = c.createDiv({ cls: 'pn-field' }); aw.createEl('label', { text: 'Your areas (optional, one per line)' });
    const ai = aw.createEl('textarea', { attr: { rows: 3, placeholder: 'e.g. App Dev & Support\nInfrastructure' } });
    aw.createDiv({ cls: 'pn-sub', text: 'An area is a part of your work that never ends: your section, a system you look after. Projects and routine work sit in areas.' });
    const lw = c.createDiv({ cls: 'pn-field pn-checklist' }); lw.createEl('label', { text: 'Hide link notes from search (do this yourself, once)' });
    lw.createDiv({ cls: 'setting-item-description', text: 'Project Notebook keeps each link between two notes (an owner, an area of a project) as a small note in the Links folder. To keep them out of Obsidian\'s search and graph: Settings › Files and links › Excluded files › Manage, add the folder below.' });
    const row = lw.createDiv({ cls: 'pn-btnrow' }); row.createEl('code', { text: 'Links/' }); addButton(row, 'Copy “Links/”', async () => { await navigator.clipboard.writeText('Links/'); new Notice('Copied: Links/'); });
    const hw = c.createDiv({ cls: 'pn-field pn-checklist' }); hw.createEl('label', { text: 'Optional: Ctrl+P for the Action palette (do this yourself, once)' });
    hw.createDiv({ cls: 'setting-item-description', text: 'Everything Project Notebook does is in its Action palette (Ctrl+Shift+P); most of Obsidian\'s own commands are not needed here. To give the Action palette Obsidian\'s usual Ctrl+P: Settings › Hotkeys, set "Project Notebook: Action palette" to Ctrl+P and "Command palette: Open command palette" to Ctrl+Shift+P.' });
    this.errorElement = c.createDiv({ cls: 'pn-err' });
    const b = c.createDiv({ cls: 'pn-ask-btns' });
    addButton(b, 'Later', () => this.close());
    addButton(b, again ? 'Check and repair' : 'Set up', async () => {
      const name = ni.value.trim(); if (!y && !name) { this.errorElement.setText('Your name is needed.'); ni.focus(); return; }
      const areas = ai.value.split('\n').map(s => s.trim()).filter(Boolean);
      try { const r = await plugin.runSetup(name, areas); if (r) { this.close(); } } catch (e) { this.errorElement.setText(e instanceof Refused ? e.problems.map(p => p.message).join(' ') : 'Setup failed; nothing was made. ' + (e as TransactionError).message); }
    }, 'mod-cta');
    setTimeout(() => (y ? ai : ni).focus(), 0);
  }
  onClose() { this.contentEl.empty(); }
}
// ==== END GROUP: Setup form ====
