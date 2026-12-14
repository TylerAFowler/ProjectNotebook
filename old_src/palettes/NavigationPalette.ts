// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { SuggestModal, Notice } from 'obsidian';
import { TaskForm } from '../forms/TaskForm';
import type ProjectNotebook from '../ProjectNotebook';
import { normalizeText } from '../shared/util';
import { pageIsArchived, homesOfAny, recentItems, findNotes, renderRow } from './rank';
import type { JumpRow } from './rank';

// ==== GROUP: Navigation palette ====
// What: find a note; Enter on no match makes a task
// Kind: Views (palette)
// Why grouped: one SuggestModal
export class NavigationPalette extends SuggestModal<JumpRow> {
  plugin: ProjectNotebook; current: string | null; includeArchive: boolean; curProject: string | null; declare newTab: boolean;
  constructor(plugin: ProjectNotebook) {
    super(plugin.app); this.plugin = plugin;
    const cur = plugin.mainFile()?.basename || null; this.current = cur; this.includeArchive = pageIsArchived(plugin, cur);
    this.curProject = cur && plugin.nameOf(cur) ? (plugin.nameOf(cur) === 'Project' || plugin.nameOf(cur) === 'Area' ? cur : plugin.nav.current && homesOfAny(plugin, cur).includes(plugin.nav.current) ? plugin.nav.current : homesOfAny(plugin, cur)[0] || null) : null;
    this.hint();
    this.setInstructions([{ command: '↵', purpose: 'open' }, { command: 'ctrl ↵', purpose: 'new tab' }, { command: 'shift ↵', purpose: 'new task' }, { command: 'alt A', purpose: 'include archive' }, { command: 'esc', purpose: 'close' }]);
    this.scope.register(['Mod'], 'Enter', e => { this.newTab = true; this.selectActiveSuggestion?.(e); return false; });
    this.scope.register(['Shift'], 'Enter', () => { this.createNow(); return false; });
    this.scope.register(['Alt'], 'a', () => { this.includeArchive = !this.includeArchive; this.hint(); this.inputEl.dispatchEvent(new Event('input')); return false; });
  }
  hint() { this.setPlaceholder(`Find a note…${this.curProject ? ` (favouring ${this.plugin.titleOf(this.curProject)})` : ''}${this.includeArchive ? ' (archive included)' : ''}`); }
  exactTask(q: string) { const k = normalizeText(q); return this.plugin.tasks().find(t => normalizeText(this.plugin.titleOf(t)) === k) || null; }
  getSuggestions(q: string) {
    const plugin = this.plugin;
    if (!q.trim()) { const rec: JumpRow[] = recentItems(plugin, this.current, this.includeArchive), seen = new Set(rec.map(r => r.id)); const open = this.curProject ? plugin.topTasksOf(this.curProject).filter(t => !plugin.isDone(t) && !seen.has(t)).slice(0, 5).map(id => ({ id, proj: this.curProject })) : []; return [...rec, ...open]; }
    const r: JumpRow[] = findNotes(plugin, q, this.curProject, this.includeArchive, 15);
    if (!this.exactTask(q)) r.push({ create: q.trim(), proj: this.curProject });
    return r;
  }
  renderSuggestion(it: JumpRow, el: HTMLElement) { el.addClass('pn-jb-row'); renderRow(this.plugin, it, el); }
  createNow() { const q = this.inputEl.value.trim(); if (!q) return; const ex = this.exactTask(q); if (ex) { new Notice(`A task called “${this.plugin.titleOf(ex)}” already exists, so no new one was started.`); return; } this.close(); new TaskForm(this.plugin, { homes: this.curProject ? [this.curProject] : [], title: q }).open(); }
  async onChooseSuggestion(it: JumpRow, evt: MouseEvent | KeyboardEvent) { if (it.create) { new TaskForm(this.plugin, { homes: it.proj ? [it.proj] : [], title: it.create }).open(); return; } await this.plugin.openId(it.id!, this.newTab || evt?.ctrlKey || evt?.metaKey); }
}
// ==== END GROUP: Navigation palette ====
