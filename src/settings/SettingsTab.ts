// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { PluginSettingTab, Setting } from 'obsidian';
import type { Rules } from '../rules/Rules';
import type ProjectNotebook from '../ProjectNotebook';
import { HANGING, HANGING_LABEL } from '../shared/constants';

type Rule = NonNullable<ReturnType<Rules['byId']>>;

export class SettingsTab extends PluginSettingTab {
  plugin: ProjectNotebook;
  constructor(plugin: ProjectNotebook) { super(plugin.app, plugin); this.plugin = plugin; }
  display() {
    const c = this.containerEl, plugin = this.plugin; c.empty();
    new Setting(c).setName('You').setDesc(`Your Person note: ${plugin.you() ? plugin.titleOf(plugin.you()!) : '(not set: run "Set up Project Notebook")'}`).addButton(b => b.setButtonText('Set up / repair').onClick(() => plugin.openSetup()));
    new Setting(c).setName('Undo history').setDesc('How many actions Undo and the History list keep (kept after closing Obsidian, on this computer only).').addText(t => t.setValue(String(plugin.settings.undoHistory)).onChange(async v => { const n = Math.max(1, Math.min(1000, parseInt(v, 10) || 100)); plugin.settings.undoHistory = n; await plugin.save(); }));
    c.createEl('h3', { text: 'Checks (what Warnings shows)' });
    c.createDiv({ cls: 'setting-item-description', text: 'Switched off, a check asks nothing and its Warnings section disappears. Things you chose to leave as they are (exceptions) are listed under each.' });
    const exRow = (s: Setting, r: Rule) => { const ex = plugin.rules.exceptions[r.id] || []; s.setDesc(ex.length ? `Left as they are: ${ex.filter(id => plugin.exists(id)).map(id => plugin.titleOf(id)).join(', ') || '(none still there)'}` : 'No exceptions.'); if (ex.length) s.addButton(b => b.setButtonText('Clear exceptions').onClick(async () => { delete plugin.rules.exceptions[r.id]; await plugin.rules.saveExceptions(); plugin.store.version++; plugin.bump(); this.display(); })); };
    const muteToggle = (s: Setting, r: Rule) => s.addToggle(t => { t.setValue(!(plugin.settings.muted || []).includes(r.id)).onChange(async on => { const m = new Set(plugin.settings.muted || []); if (on) m.delete(r.id); else m.add(r.id); plugin.settings.muted = [...m]; await plugin.save(); plugin.store.version++; plugin.bump(); }); if (plugin.settings.hangingOff && HANGING[r.id]) t.setDisabled(true); });
    // the Hanging switch tree: all hanging items, then each type; an item's own state is an exception
    new Setting(c).setName('Hanging items').setDesc('Things with no project, area or other parent. Off: none of the types below is listed.').addToggle(t => t.setValue(!plugin.settings.hangingOff).onChange(async on => { plugin.settings.hangingOff = !on; await plugin.save(); plugin.store.version++; plugin.bump(); this.display(); }));
    for (const r of Object.keys(HANGING).map(id => plugin.rules.byId(id)).filter((r): r is Rule => !!r)) { const s = new Setting(c).setName(HANGING_LABEL[r.id]!).setClass('pn-setting-sub'); exRow(s, r); muteToggle(s, r); }
    for (const r of plugin.rules.expectationsList.filter(r => !HANGING[r.id])) { const s = new Setting(c).setName(r.label); exRow(s, r); muteToggle(s, r); }
    c.createEl('h3', { text: 'View' });
    new Setting(c).setName('Open notes in the Project Notebook view').setDesc('Shows each note\'s title in its tab, header and window title. Notebook notes always open in it. Off: pages and other Markdown notes the plugin opens use Obsidian\'s own view (the tab shows the file\'s name).').addToggle(t => t.setValue(plugin.settings.ownView).onChange(v => plugin.setOwnView(v)));
    new Setting(c).setName('Open Home at start').addToggle(t => t.setValue(plugin.settings.homeAtStart).onChange(async v => { plugin.settings.homeAtStart = v; await plugin.save(); }));
    new Setting(c).setName('Clicking a broken link creates a note').setDesc('Obsidian\'s own behaviour. Off: a link that cannot be found reads as plain text.').addToggle(t => t.setValue(plugin.settings.brokenLinkCreates).onChange(async v => { plugin.settings.brokenLinkCreates = v; plugin.applyBodyClasses(); await plugin.save(); }));
    new Setting(c).setName('Restore drill-down on Back').addToggle(t => t.setValue(plugin.settings.restoreOnBack).onChange(async v => { plugin.settings.restoreOnBack = v; await plugin.save(); }));
    c.createEl('h3', { text: 'Where Undo is kept' });
    c.createDiv({ cls: 'setting-item-description', text: plugin.database ? `The history table of ${plugin.database.path}` : '' });
  }
}
