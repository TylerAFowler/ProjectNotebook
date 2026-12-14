// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// The whole page: the plugin builds a notebook note's page in one standard layout, outside the note's text.
import { editorInfoField } from 'obsidian';
import { StateField, StateEffect } from '@codemirror/state';
import type { EditorState, Transaction } from '@codemirror/state';
import { EditorView, Decoration, WidgetType, ViewPlugin } from '@codemirror/view';
import { frontMatterText } from '../Concept/propertyValues';

// ==== GROUP: Host and page state ====
// What: what the layout asks the plugin; the page an editor shows; the recheck effect
// Kind: Definition (types)
// Why grouped: the shapes PageLayout uses
// what the plugin draws a page for, and the drawn block itself (loaded; unloaded by the layout when its editor goes)
export interface PageHost {
  pageOf(path: string): string | null;                                     // the note's ID when the plugin draws its page
  drawTop(id: string, path: string, doc: Document): { el: HTMLElement; unload(): void }; // the drawn block for the top of the page (made in the editor's window)
}
// the page an editor shows: the note, and where its top region sits in the editor's text (where the text starts, after
// the properties)
export interface PageState { id: string | null; path: string | null; top: number }
// the page looked at again (the note became known to the plugin, or another file was loaded into the editor)
export const recheckPage = StateEffect.define<null>();
const NONE: PageState = { id: null, path: null, top: 0 };
// ==== END GROUP: Host and page state ====

// ==== GROUP: Page layout ====
// What: the drawn block at the top of a notebook note's editor, kept per editor
// Kind: Editor extension (page layout)
// Why grouped: one class
export class PageLayout {
  // the note's file holds only its editable text; what the plugin draws has a fixed place outside it, so no edit to the
  // text can remove it: at the top the drawn block (views/Dashboard: facts line, property error bar, Subtasks, …) where
  // the text starts, right below the properties; then the note's own text and its sections with their markers
  // (sectionMarkers.ts); a task's Log after them. In the editor the drawn block is a block widget of our own extension
  // (CodeMirror's public Decoration.widget); in Reading view the same block is drawn by the post-processor
  // (ProjectNotebook.drawPageTop). A `pn-view` block typed by the user is ordinary text
  host: PageHost;
  field: StateField<PageState>;
  views = new Set<EditorView>();
  // the drawn block of each editor, kept while the editor lives: CodeMirror drops a widget's DOM when it scrolls out of
  // view and asks for it again later; the same block comes back (its lists keep their state)
  drawn = new Map<EditorView, { id: string; el: HTMLElement; unload(): void }>();
  constructor(host: PageHost) {
    this.host = host;
    this.field = StateField.define<PageState>({
      create: state => this.pageOfState(state),
      update: (v, tr) => {
        if (tr.effects.some(e => e.is(recheckPage))) return this.pageOfState(tr.state);
        if (!tr.docChanged) return v;
        const path = PageLayout.pathOf(tr.state);
        if (path !== v.path) return this.pageOfState(tr.state);
        if (!v.id) return v;
        return { ...v, top: PageLayout.topMoved(v.top, tr) };
      },
    });
  }
  static pathOf(state: EditorState) { return state.field(editorInfoField, false)?.file?.path ?? null; }
  static topOf(state: EditorState) {
    // where the note's text starts: after its properties (the start of the file when it has none)
    const d = state.doc; return frontMatterText(d.sliceString(0, Math.min(d.length, 20000))).length;
  }
  static topMoved(top: number, tr: Transaction) {
    // a change after the properties leaves the top where it is; one in or next to them reads it again
    let near = false; tr.changes.iterChangedRanges(fromA => { if (fromA <= top) near = true; });
    return near ? PageLayout.topOf(tr.state) : top;
  }
  pageOfState(state: EditorState): PageState {
    const path = PageLayout.pathOf(state), id = path ? this.host.pageOf(path) : null;
    return id ? { id, path, top: PageLayout.topOf(state) } : { ...NONE, path };
  }
  recheck(view: EditorView) {
    // an editor whose page is not what it shows now (the note became known after the editor was made): looked at again
    const st = view.state.field(this.field, false); if (!st) return;
    const path = PageLayout.pathOf(view.state), id = path ? this.host.pageOf(path) : null;
    if (st.path !== path || st.id !== id) view.dispatch({ effects: recheckPage.of(null) });
  }
  recheckAll() { for (const v of this.views) this.recheck(v); }
  topFor(view: EditorView, id: string, path: string): HTMLElement {
    // the drawn block for this editor and note (the one kept, or a new one)
    const d = this.drawn.get(view);
    if (d && d.id === id) return d.el;
    d?.unload();
    const n = { id, ...this.host.drawTop(id, path, view.dom.ownerDocument) }; this.drawn.set(view, n);
    return n.el;
  }
  forget(view: EditorView) { this.drawn.get(view)?.unload(); this.drawn.delete(view); this.views.delete(view); }

  extension() {
    const field = this.field, topFor = (view: EditorView, id: string, path: string) => this.topFor(view, id, path);
    class TopWidget extends WidgetType {
      constructor(readonly id: string, readonly path: string) { super(); }
      eq(o: TopWidget) { return o.id === this.id && o.path === this.path; }
      toDOM(view: EditorView) { return topFor(view, this.id, this.path); }
      // the block is kept for its editor (drawn again when scrolled back), so nothing is undone here
      destroy() { /* kept */ }
      ignoreEvent() { return true; }
    }
    // the top region: a block widget before the line the text starts on (after the property block's line when the file
    // ends there), drawn before any section marker at the same place
    const regions = EditorView.decorations.compute([field], state => {
      const s = state.field(field); if (!s.id || !s.path) return Decoration.none;
      const at = Math.min(s.top, state.doc.length), lineStart = at === 0 || state.doc.sliceString(at - 1, at) === '\n';
      return Decoration.set([Decoration.widget({ widget: new TopWidget(s.id, s.path), block: true, side: lineStart ? -10000 : 10000 }).range(at)]);
    });
    const track = ViewPlugin.define(view => {
      this.views.add(view); window.setTimeout(() => this.recheck(view), 0);
      return { destroy: () => this.forget(view) };
    });
    return [field, regions, track];
  }
}
// ==== END GROUP: Page layout ====
