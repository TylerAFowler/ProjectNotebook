// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { PluginSettingTab, Setting } from 'obsidian';
import type { Rules } from '../model/rules/Rules';
import type ProjectNotebook from '../ProjectNotebook';
import { HANGING, HANGING_LABEL } from '../shared/constants';

type PN = ProjectNotebook;
type Rule = NonNullable<ReturnType<Rules['byId']>>;

export class SettingsTab extends PluginSettingTab {
  P: PN;
  constructor(P: PN) { super(P.app, P); this.P = P; }
  display() {
    const c = this.containerEl, P = this.P; c.empty();
    new Setting(c).setName('You').setDesc(`Your Person note: ${P.you() ? P.titleOf(P.you()!) : '(not set: run "Set up Project Notebook")'}`).addButton(b => b.setButtonText('Set up / repair').onClick(() => P.openSetup()));
    new Setting(c).setName('Undo history').setDesc('How many actions Undo and the History list keep (kept after closing Obsidian, on this computer only).').addText(t => t.setValue(String(P.settings.undoHistory)).onChange(async v => { const n = Math.max(1, Math.min(1000, parseInt(v, 10) || 100)); P.settings.undoHistory = n; await P.save(); }));
    c.createEl('h3', { text: 'Checks (what Warnings shows)' });
    c.createDiv({ cls: 'setting-item-description', text: 'Switched off, a check asks nothing and its Warnings section disappears. Things you chose to leave as they are (exceptions) are listed under each.' });
    const exRow = (s: Setting, r: Rule) => { const ex = P.rules.exceptions[r.id] || []; s.setDesc(ex.length ? `Left as they are: ${ex.filter(id => P.exists(id)).map(id => P.titleOf(id)).join(', ') || '(none still there)'}` : 'No exceptions.'); if (ex.length) s.addButton(b => b.setButtonText('Clear exceptions').onClick(async () => { delete P.rules.exceptions[r.id]; await P.rules.saveExceptions(); P.store.v++; P.bump(); this.display(); })); };
    const muteToggle = (s: Setting, r: Rule) => s.addToggle(t => { t.setValue(!(P.settings.muted || []).includes(r.id)).onChange(async on => { const m = new Set(P.settings.muted || []); if (on) m.delete(r.id); else m.add(r.id); P.settings.muted = [...m]; await P.save(); P.store.v++; P.bump(); }); if (P.settings.hangingOff && HANGING[r.id]) t.setDisabled(true); });
    // the Hanging switch tree: all hanging items, then each type; an item's own state is an exception
    new Setting(c).setName('Hanging items').setDesc('Things with no project, area or other parent. Off: none of the types below is listed.').addToggle(t => t.setValue(!P.settings.hangingOff).onChange(async on => { P.settings.hangingOff = !on; await P.save(); P.store.v++; P.bump(); this.display(); }));
    for (const r of Object.keys(HANGING).map(id => P.rules.byId(id)).filter((r): r is Rule => !!r)) { const s = new Setting(c).setName(HANGING_LABEL[r.id]!).setClass('pn-setting-sub'); exRow(s, r); muteToggle(s, r); }
    for (const r of P.rules.expectationsList.filter(r => !HANGING[r.id])) { const s = new Setting(c).setName(r.label); exRow(s, r); muteToggle(s, r); }
    c.createEl('h3', { text: 'View' });
    new Setting(c).setName('Open notes in the Project Notebook view').setDesc('Shows each note\'s title in its tab, header and window title. Off: notes open in Obsidian\'s own view (the tab shows the file\'s ID).').addToggle(t => t.setValue(P.settings.ownView).onChange(v => P.setOwnView(v)));
    new Setting(c).setName('Open Home at start').addToggle(t => t.setValue(P.settings.homeAtStart).onChange(async v => { P.settings.homeAtStart = v; await P.save(); }));
    new Setting(c).setName('Clicking a broken link creates a note').setDesc('Obsidian\'s own behaviour. Off: a link that cannot be found reads as plain text.').addToggle(t => t.setValue(P.settings.brokenLinkCreates).onChange(async v => { P.settings.brokenLinkCreates = v; P.applyBodyClasses(); await P.save(); }));
    new Setting(c).setName('Restore drill-down on Back').addToggle(t => t.setValue(P.settings.restoreOnBack).onChange(async v => { P.settings.restoreOnBack = v; await P.save(); }));
    c.createEl('h3', { text: 'Where Undo is kept' });
    c.createDiv({ cls: 'setting-item-description', text: P.journal?.dir || '' });
  }
}
