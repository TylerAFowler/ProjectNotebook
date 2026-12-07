// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { SuggestModal, prepareFuzzySearch, renderMatches } from 'obsidian';
import type { SearchMatches, SearchResult } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import type { PageAction, GlobalCommand } from '../ProjectNotebook';

type PN = ProjectNotebook;

// The Action palette: the open page's actions (the same list as its ⋯ menu) first, then the global commands.
// Obsidian's own palette stays separate; our commands are registered there too, for hotkeys.
type ActionRow = (PageAction | GlobalCommand) & { where?: string; matches?: SearchMatches | null };
export class ActionPalette extends SuggestModal<ActionRow> {
  P: PN; page: ActionRow[]; cmds: ActionRow[];
  constructor(P: PN) {
    super(P.app); this.P = P;
    const cur = P.mainFile()?.basename || null;
    this.page = cur && P.nameOf(cur) ? P.pageActions(cur).map(a => ({ ...a, where: P.titleOf(cur) })) : [];
    this.cmds = P.globalCommands.map(c => ({ ...c }));
    this.setPlaceholder(this.page.length ? `Select an action… (${P.titleOf(cur!)} first)` : 'Select an action…');
    this.setInstructions([{ command: '↑↓', purpose: 'choose' }, { command: '↵', purpose: 'do it' }, { command: 'esc', purpose: 'close' }]);
  }
  getSuggestions(q: string) {
    if (!q.trim()) return [...this.page, ...this.cmds];
    const fz = prepareFuzzySearch(q.trim()), hit = (list: ActionRow[]) => list.map(a => ({ a, r: fz(a.title) })).filter((x): x is { a: ActionRow; r: SearchResult } => !!x.r).sort((x, y) => y.r.score - x.r.score).map(x => ({ ...x.a, matches: x.r.matches }));
    return [...hit(this.page), ...hit(this.cmds)];
  }
  renderSuggestion(a: ActionRow, el: HTMLElement) { el.addClass('pn-jb-row'); renderMatches(el.createDiv({ cls: 'pn-jb-title' }), a.title, a.matches || null); el.createDiv({ cls: 'pn-jb-sub', text: a.where ? `This page: ${a.where}` : 'Command' }); }
  onChooseSuggestion(a: ActionRow) { this.P.note('do', { title: a.title, page: !!a.where }); setTimeout(() => a.fn(), 0); }
}
