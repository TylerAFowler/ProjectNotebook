// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { EditorSuggest } from 'obsidian';
import type { TFile, EditorPosition, Editor, EditorSuggestTriggerInfo, EditorSuggestContext } from 'obsidian';
import { pageIsArchived, recentItems, rank, renderRow } from '../palettes/rank';
import type { FoundRow } from '../palettes/rank';
import type ProjectNotebook from '../ProjectNotebook';

// ==== GROUP: @@ link suggest ====
// What: the @@ list of notes by title
// Kind: Editor extension (suggest)
// Why grouped: one EditorSuggest
export class TitleLinkSuggest extends EditorSuggest<FoundRow> {
  plugin: ProjectNotebook; includeArchive: boolean | null; declare file: TFile | null;
  constructor(plugin: ProjectNotebook) {
    super(plugin.app); this.plugin = plugin; this.includeArchive = null;
    this.setInstructions([{ command: '↵', purpose: 'insert link' }, { command: 'alt A', purpose: 'include archive' }]);
    this.scope.register(['Alt'], 'a', () => { this.includeArchive = !this.archOn(); const ed = this.context?.editor; if (ed) ed.setCursor(ed.getCursor()); return false; });
  }
  archOn() { return this.includeArchive ?? pageIsArchived(this.plugin, this.file?.basename); }
  onTrigger(cursor: EditorPosition, editor: Editor, file: TFile | null): EditorSuggestTriggerInfo | null {
    if (file !== this.file) this.includeArchive = null;
    if (pageIsArchived(this.plugin, file?.basename)) return null; // archived pages are read-only: no @@ there
    const before = editor.getLine(cursor.line).slice(0, cursor.ch);
    const mm = before.match(/^(.*[^\w@])?@@([^\][|#]*)$/); if (!mm) return null;
    const q = mm[2]!; this.file = file;
    return { start: { line: cursor.line, ch: cursor.ch - q.length - 2 }, end: cursor, query: q };
  }
  getSuggestions(ctx: EditorSuggestContext) { const plugin = this.plugin, arch = this.archOn(); if (!ctx.query.trim()) return recentItems(plugin, ctx.file?.basename, arch); return rank(plugin, ctx.query, null, arch).filter(it => it.id !== ctx.file?.basename).slice(0, 12); }
  renderSuggestion(it: FoundRow, el: HTMLElement) { renderRow(this.plugin, it, el); }
  selectSuggestion(it: FoundRow) {
    const { editor, start, end } = this.context!;
    const line = editor.getLine(end.line); const close = line.slice(end.ch, end.ch + 2) === ']]' ? 2 : 0;
    editor.replaceRange(this.plugin.linkText(it.id), start, { line: end.line, ch: end.ch + close });
  }
}
// ==== END GROUP: @@ link suggest ====
