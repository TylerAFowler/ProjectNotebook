// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { SuggestModal, Notice } from 'obsidian';
import { TaskForm } from '../forms/TaskForm';
import type ProjectNotebook from '../ProjectNotebook';
import { norm } from '../shared/util';
import { pageIsArchived, homesOfAny, recentItems, rank, renderRow } from './rank';
import type { JumpRow } from './rank';

type PN = ProjectNotebook;
export class NavigationPalette extends SuggestModal<JumpRow> {
  P: PN; cur: string | null; arch: boolean; curProject: string | null; declare newTab: boolean;
  constructor(P: PN) {
    super(P.app); this.P = P;
    const cur = P.mainFile()?.basename || null; this.cur = cur; this.arch = pageIsArchived(P, cur);
    this.curProject = cur && P.nameOf(cur) ? (P.nameOf(cur) === 'Project' || P.nameOf(cur) === 'Area' ? cur : P.nav.current && homesOfAny(P, cur).includes(P.nav.current) ? P.nav.current : homesOfAny(P, cur)[0] || null) : null;
    this.hint();
    this.setInstructions([{ command: '↵', purpose: 'open' }, { command: 'ctrl ↵', purpose: 'new tab' }, { command: 'shift ↵', purpose: 'new task' }, { command: 'alt A', purpose: 'include archive' }, { command: 'esc', purpose: 'close' }]);
    this.scope.register(['Mod'], 'Enter', e => { this.newTab = true; this.selectActiveSuggestion?.(e); return false; });
    this.scope.register(['Shift'], 'Enter', () => { this.createNow(); return false; });
    this.scope.register(['Alt'], 'a', () => { this.arch = !this.arch; this.hint(); this.inputEl.dispatchEvent(new Event('input')); return false; });
  }
  hint() { this.setPlaceholder(`Find a note…${this.curProject ? ` (favouring ${this.P.titleOf(this.curProject)})` : ''}${this.arch ? ' (archive included)' : ''}`); }
  exactTask(q: string) { const k = norm(q); return this.P.tasks().find(t => norm(this.P.titleOf(t)) === k) || null; }
  getSuggestions(q: string) {
    const P = this.P;
    if (!q.trim()) { const rec: JumpRow[] = recentItems(P, this.cur, this.arch), seen = new Set(rec.map(r => r.id)); const open = this.curProject ? P.topTasksOf(this.curProject).filter(t => !P.isDone(t) && !seen.has(t)).slice(0, 5).map(id => ({ id, proj: this.curProject })) : []; return [...rec, ...open]; }
    const r: JumpRow[] = rank(P, q, this.curProject, this.arch).slice(0, 15);
    if (!this.exactTask(q)) r.push({ create: q.trim(), proj: this.curProject });
    return r;
  }
  renderSuggestion(it: JumpRow, el: HTMLElement) { el.addClass('pn-jb-row'); renderRow(this.P, it, el); }
  createNow() { const q = this.inputEl.value.trim(); if (!q) return; const ex = this.exactTask(q); if (ex) { new Notice(`A task called “${this.P.titleOf(ex)}” already exists, so no new one was started.`); return; } this.close(); new TaskForm(this.P, { homes: this.curProject ? [this.curProject] : [], title: q }).open(); }
  async onChooseSuggestion(it: JumpRow, evt: MouseEvent | KeyboardEvent) { if (it.create) { new TaskForm(this.P, { homes: it.proj ? [it.proj] : [], title: it.create }).open(); return; } await this.P.openId(it.id!, this.newTab || evt?.ctrlKey || evt?.metaKey); }
}
