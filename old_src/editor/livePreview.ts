// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { editorLivePreviewField } from 'obsidian';
import { StateEffect, RangeSetBuilder } from '@codemirror/state';
import { Decoration, EditorView, WidgetType, ViewPlugin } from '@codemirror/view';
import type { DecorationSet, ViewUpdate } from '@codemirror/view';
import type ProjectNotebook from '../ProjectNotebook';
import { sectionOfSubpath } from '../Concept/Section';

// ==== GROUP: Live Preview titles ====
// What: bare links shown as the title (section links as the section's name) while the cursor is elsewhere; redrawn after a rename
// Kind: Editor extension (Live Preview)
// Why grouped: one view plugin with its widgets
const TITLES_CHANGED = StateEffect.define<null>();
const LIVE_PREVIEW_VIEWS = new Set<EditorView>();
export function redrawLivePreviewTitles() { for (const v of LIVE_PREVIEW_VIEWS) v.dispatch({ effects: TITLES_CHANGED.of(null) }); }
export function livePreviewTitles(plugin: ProjectNotebook) {
  // Live Preview: a bare [[ID]] or [[ID.pnote]] shown as the title while the cursor is elsewhere; a rename writes only
  // the renamed note, so open editors are told to redraw (redrawLivePreviewTitles). A section link
  // ([[ID.pnote#^<section ID>]]) shows the section's name now (not there: "section not found", drawn as a broken link);
  // in Source mode, where the link's text stays as typed, the same words are drawn after it (muted, not clickable)
  class TitleWidget extends WidgetType {
    declare text: string; declare target: string; declare broken: boolean;
    constructor(text: string, target: string, broken = false) { super(); this.text = text; this.target = target; this.broken = broken; }
    eq(o: TitleWidget) { return o.text === this.text && o.target === this.target && o.broken === this.broken; }
    toDOM() { const s = createSpan({ cls: 'cm-hmd-internal-link pn-lp-title' }); s.dataset.pnTarget = this.target; const a = s.createEl('a', { cls: 'internal-link' + (this.broken ? ' pn-link-broken' : ''), text: this.text, href: '#' }); a.onclick = e => { e.preventDefault(); void plugin.openId(this.target.split('#')[0]!.split('/').pop()!.replace(/\.pnote$/, ''), e.ctrlKey || e.metaKey); }; return s; }
    ignoreEvent() { return false; }
  }
  // Obsidian's own text of a link with words to a notebook note ([[ID.pnote|words]]) is marked pn-held:
  // drawn and clickable as a link although Obsidian finds no file (as the Reading view's links, titleLink)
  const held = Decoration.mark({ class: 'pn-held' });
  class SourceWords extends WidgetType {
    declare text: string; declare broken: boolean;
    constructor(text: string, broken: boolean) { super(); this.text = text; this.broken = broken; }
    eq(o: SourceWords) { return o.text === this.text && o.broken === this.broken; }
    toDOM() { return createSpan({ cls: 'pn-src-words' + (this.broken ? ' pn-link-broken' : ''), text: this.text }); }
  }
  const sourceWords = (view: EditorView) => {
    const b = new RangeSetBuilder<Decoration>();
    for (const { from, to } of view.visibleRanges) {
      const text = view.state.doc.sliceString(from, to);
      for (const m of text.matchAll(/\[\[([^\]|#\n]+)(#\^[^\]|\n]+)(?:\|[^\]\n]*)?\]\]/g)) {
        const id = m[1]!.split('/').pop()!.replace(/\.pnote$/, ''); if (!plugin.workingCopies?.inDatabase(id)) continue;
        if (!sectionOfSubpath(id, m[2]!)) continue; // a block of the text, not a section
        const w = plugin.linkWords(id, m[2]!);
        b.add(from + m.index + m[0].length, from + m.index + m[0].length, Decoration.widget({ widget: new SourceWords(w.text, w.broken), side: 1 }));
      }
    }
    return b.finish();
  };
  const build = (view: EditorView) => {
    const b = new RangeSetBuilder<Decoration>();
    if (!view.state.field(editorLivePreviewField)) return sourceWords(view);
    const sel = view.state.selection.main;
    for (const { from, to } of view.visibleRanges) {
      const text = view.state.doc.sliceString(from, to);
      const marks: [number, number][] = [];
      for (const m of text.matchAll(/\[\[([^\]|#\n]+)(#[^\]|\n]*)?\|[^\]\n]+\]\]/g)) { const id = m[1]!.split('/').pop()!.replace(/\.(pnote|md)$/, ''); if (plugin.workingCopies?.inDatabase(id)) marks.push([from + m.index, from + m.index + m[0].length]); }
      for (const m of text.matchAll(/\[\[([^\]|#\n]+)(#[^\]|\n]+)?\]\]/g)) {
        const s = from + m.index, e = s + m[0].length; if (sel.from <= e && sel.to >= s) continue;
        const id = m[1]!.split('/').pop()!.replace(/\.pnote$/, ''); if (!plugin.exists(id) || plugin.frontMatter(id)?.title == null) continue;
        // only the text inside the brackets: Obsidian hides the [[ ]] itself, and a widget overlapping its hidden brackets
        // is dropped when the editor redraws it with a new title (seen in 1.15.1 after a rename)
        while (marks.length && marks[0]![0] < s) { const [ms, me] = marks.shift()!; b.add(ms, me, held); }
        const w = plugin.linkWords(id, m[2] ?? '');
        b.add(s + 2, e - 2, Decoration.replace({ widget: new TitleWidget(w.text, m[1]! + (m[2] || ''), w.broken) }));
      }
      for (const [ms, me] of marks) b.add(ms, me, held);
    }
    return b.finish();
  };
  return ViewPlugin.fromClass(class {
    declare decorations: DecorationSet; declare view: EditorView;
    constructor(v: EditorView) { this.view = v; LIVE_PREVIEW_VIEWS.add(v); this.decorations = build(v); }
    update(u: ViewUpdate) { if (u.docChanged || u.viewportChanged || u.selectionSet || u.startState.field(editorLivePreviewField, false) !== u.state.field(editorLivePreviewField, false) || u.transactions.some(tr => tr.effects.some(e => e.is(TITLES_CHANGED)))) this.decorations = build(u.view); }
    destroy() { LIVE_PREVIEW_VIEWS.delete(this.view); }
  }, { decorations: v => v.decorations });
}
// ==== END GROUP: Live Preview titles ====
