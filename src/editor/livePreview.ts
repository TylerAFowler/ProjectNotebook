// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { editorLivePreviewField, editorInfoField } from 'obsidian';
import { StateField, StateEffect, RangeSetBuilder } from '@codemirror/state';
import type { EditorState } from '@codemirror/state';
import { Decoration, EditorView, WidgetType, ViewPlugin } from '@codemirror/view';
import type { DecorationSet, ViewUpdate } from '@codemirror/view';
import { TitledView } from '../components/TitledView';
import type ProjectNotebook from '../ProjectNotebook';


// ---------- Live Preview: the heading that repeats the title is left out on the note's own page ----------
export function headingHideField(plugin: ProjectNotebook) {
  const build = (state: EditorState) => {
    if (!state.field(editorLivePreviewField, false)) return Decoration.none;
    const info = state.field(editorInfoField, false); if (!(info instanceof TitledView)) return Decoration.none;
    const t = info.file && plugin.text(info.file.basename, 'title'); if (t == null) return Decoration.none;
    let inFm = false;
    for (let n = 1; n <= Math.min(state.doc.lines, 120); n++) {
      const l = state.doc.line(n);
      if (n === 1 && l.text === '---') { inFm = true; continue; }
      if (inFm) { if (l.text === '---') inFm = false; continue; }
      if (l.text.trim() === '# ' + t.trim()) return Decoration.set([Decoration.replace({ block: true }).range(l.from, l.to)]);
      if (/^#{1,6}\s/.test(l.text)) break;
    }
    return Decoration.none;
  };
  return StateField.define<DecorationSet>({ create: build, update: (v, tr) => build(tr.state), provide: f => EditorView.decorations.from(f) });
}
// ---------- Live Preview: bare [[ID]] shown as the title while the cursor is elsewhere ----------
// A rename writes only the renamed note, so open editors are told to redraw (redrawLivePreviewTitles).
const TITLES_CHANGED = StateEffect.define<null>();
const LIVE_PREVIEW_VIEWS = new Set<EditorView>();
export function redrawLivePreviewTitles() { for (const v of LIVE_PREVIEW_VIEWS) v.dispatch({ effects: TITLES_CHANGED.of(null) }); }
export function livePreviewTitles(plugin: ProjectNotebook) {
  class TitleWidget extends WidgetType {
    declare text: string; declare target: string;
    constructor(text: string, target: string) { super(); this.text = text; this.target = target; }
    eq(o: TitleWidget) { return o.text === this.text && o.target === this.target; }
    toDOM() { const s = createSpan({ cls: 'cm-hmd-internal-link pn-lp-title' }); s.dataset.pnTarget = this.target; const a = s.createEl('a', { cls: 'internal-link', text: this.text, href: '#' }); a.onclick = e => { e.preventDefault(); void plugin.openId(this.target.split('#')[0]!.split('/').pop()!, e.ctrlKey || e.metaKey); }; return s; }
    ignoreEvent() { return false; }
  }
  const build = (view: EditorView) => {
    const b = new RangeSetBuilder<Decoration>();
    if (!view.state.field(editorLivePreviewField)) return b.finish();
    const sel = view.state.selection.main;
    for (const { from, to } of view.visibleRanges) {
      const text = view.state.doc.sliceString(from, to);
      for (const m of text.matchAll(/\[\[([^\]|#\n]+)(#[^\]|\n]+)?\]\]/g)) {
        const s = from + m.index, e = s + m[0].length; if (sel.from <= e && sel.to >= s) continue;
        const id = m[1]!.split('/').pop()!; if (!plugin.exists(id) || plugin.frontMatter(id)?.title == null) continue;
        // only the text inside the brackets: Obsidian hides the [[ ]] itself, and a widget overlapping its hidden brackets
        // is dropped when the editor redraws it with a new title (seen in 1.15.1 after a rename)
        b.add(s + 2, e - 2, Decoration.replace({ widget: new TitleWidget(plugin.titleOf(id) + (m[2] ? ' › ' + m[2].slice(1) : ''), m[1]! + (m[2] || '')) }));
      }
    }
    return b.finish();
  };
  return ViewPlugin.fromClass(class {
    declare decorations: DecorationSet; declare view: EditorView;
    constructor(v: EditorView) { this.view = v; LIVE_PREVIEW_VIEWS.add(v); this.decorations = build(v); }
    update(u: ViewUpdate) { if (u.docChanged || u.viewportChanged || u.selectionSet || u.transactions.some(tr => tr.effects.some(e => e.is(TITLES_CHANGED)))) this.decorations = build(u.view); }
    destroy() { LIVE_PREVIEW_VIEWS.delete(this.view); }
  }, { decorations: v => v.decorations });
}
