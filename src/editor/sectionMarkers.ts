// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// =====================================================================================================
// Section markers in our note view (SQLite prototype round 4, phase 2; decisions 6-8; the model of section probe 2,
// research/section-probe.md). A notebook note's file holds only text; where each section starts is a mark the editor
// keeps (`{ id, level, name, pos }`), mapped through every change, and drawn as a read-only zero-width block widget (the
// section's name), in Live Preview and Source mode. Public CodeMirror APIs only, through the plugin's own editor
// extension (registerEditorExtension):
//   - a state field holds the marks; text typed exactly where a section starts goes into that section (#235);
//   - a transaction filter keeps the line break before each marker (two sections' texts are never joined: the part of
//     an edit that would delete it is trimmed, the rest goes through), refuses "move line" across a marker (#236), and
//     refuses typed or pasted text holding the marker characters (they never reach a file). Only for edits a user makes
//     (transactions with an editing user event: typing, deleting, pasting, moving, undo / redo, Obsidian's editing commands);
//     a change made by code (Obsidian loading or reloading the file, the plugin's own) is not trimmed, so the editor
//     always says what the file says;
//   - the `#` shortcut (decision 7): a heading typed in the text, once the cursor has left its line, becomes a section
//     there (the typed line removed); a heading with no section above at the level before it stays text and is flagged;
//     the change is kept out of the editor's undo history, so Ctrl+Z right after it leaves the section (#234);
//   - a click on a marker puts the cursor at the start of its section's text;
//   - our UI (decision 8): add a section (or subsection) at the cursor's line, rename, delete (its text joins the
//     section above; not while it has subsections). Promote / demote / move are not in this round.
// The plugin (MarkersHost) says which editors show a notebook note and which marks belong to a text it knows (the text
// it wrote, or a save of this editor); a text it does not know (changed outside the plugin) gets no marks (decision 10).
// =====================================================================================================
import { editorInfoField } from 'obsidian';
import { StateField, StateEffect, EditorState, Transaction, Annotation, ChangeSet, EditorSelection } from '@codemirror/state';
import type { Text, SelectionRange } from '@codemirror/state';
import { EditorView, Decoration, WidgetType, ViewPlugin } from '@codemirror/view';
import type { DecorationSet, ViewUpdate } from '@codemirror/view';
import { frontMatterText } from '../objects/propertyValues';
import { scanLines, linesOf, levelFits, cleanName, hasMarkChars } from '../objects/Section';
import type { Mark } from '../objects/Section';

export interface MarkersHost {
  sectioned(path: string): boolean;                    // a notebook note with sections (a .pnote the database holds)
  known(path: string, text: string): Mark[] | null;    // the marks the plugin knows for this text of the file, or null
  changed(view: EditorView): void;                     // the marks changed with no change to the text (our UI)
}
// `ready`: the marks belong to the editor's text (false: none known for it, e.g. changed outside the plugin)
export interface MarkState { marks: Mark[]; ready: boolean }
export const setMarks = StateEffect.define<MarkState>();
// a change made by the plugin (the shortcut, our UI, a patch from the database): not trimmed, not converted
export const ownChange = Annotation.define<boolean>();
const USER = ['input', 'delete', 'move', 'undo', 'redo', 'select'];
const isUser = (tr: Transaction) => USER.some(u => tr.isUserEvent(u));
// the user events that edit text (CodeMirror's names: typing, pasting, dropping, deleting, cutting, moving lines, undo /
// redo); other user events (Obsidian's own `set` when it loads a file, for one) are not edits a user typed
const EDITS = ['input', 'delete', 'move', 'undo', 'redo'];

export class SectionMarkers {
  views = new Set<EditorView>();
  log: { at: number; event: string; extra?: unknown }[] = []; // for the checks: the shortcut's conversions and skips
  host: MarkersHost;
  field: StateField<MarkState>;
  constructor(host: MarkersHost) {
    this.host = host;
    this.field = StateField.define<MarkState>({
      create: state => {
        const path = state.field(editorInfoField, false)?.file?.path;
        if (!path || !host.sectioned(path)) return { marks: [], ready: false };
        const m = host.known(path, state.doc.toString());
        return m ? { marks: m.map(x => ({ ...x })), ready: true } : { marks: [], ready: false };
      },
      update: (v, tr) => {
        for (const e of tr.effects) if (e.is(setMarks)) return { marks: e.value.marks.map(x => ({ ...x })), ready: e.value.ready };
        if (!tr.docChanged) return v;
        // an editor with no marks yet (made before its file was known to it): the marks the plugin knows for the text this
        // change started from, moved by the change
        if (!v.ready && !tr.annotation(ownChange)) {
          const path = tr.state.field(editorInfoField, false)?.file?.path, k = path && host.sectioned(path) ? host.known(path, tr.startState.doc.toString()) : null;
          if (k) return { marks: k.map(m => ({ ...m, pos: tr.changes.mapPos(m.pos, -1) })), ready: true };
        }
        if (isUser(tr) || tr.annotation(ownChange)) return { marks: v.marks.map(m => ({ ...m, pos: tr.changes.mapPos(m.pos, -1) })), ready: v.ready };
        // a change not typed here (Obsidian reloading the file, another tab of the note kept in step, code setting the
        // editor's text): the marks the plugin knows for the new text, else another editor's of this note with the same
        // text, else the marks moved by what actually changed between the two texts (code often replaces the whole
        // text to change a little of it: mapped through that replacement, every mark would fall to its start)
        const path = tr.state.field(editorInfoField, false)?.file?.path, now = tr.state.doc.toString();
        if (path && host.sectioned(path)) {
          const known = host.known(path, now);
          if (known) return { marks: known.map(x => ({ ...x })), ready: true };
          const twin = this.twinOf(path, tr.state.doc);
          if (twin) return twin;
        }
        // (only a change that replaces the whole text: a change set of its own, e.g. Obsidian's replace-all, maps exactly)
        let whole = false; tr.changes.iterChanges((fA, tA) => { if (fA === 0 && tA === tr.startState.doc.length) whole = true; });
        if (!whole) return { marks: v.marks.map(m => ({ ...m, pos: tr.changes.mapPos(m.pos, -1) })), ready: v.ready };
        const was = tr.startState.doc.toString(), max = Math.min(was.length, now.length);
        let a = 0; while (a < max && was.charCodeAt(a) === now.charCodeAt(a)) a++;
        let b = 0; while (b < max - a && was.charCodeAt(was.length - 1 - b) === now.charCodeAt(now.length - 1 - b)) b++;
        const d = now.length - was.length;
        return { marks: v.marks.map(m => ({ ...m, pos: m.pos <= a ? m.pos : m.pos >= was.length - b ? m.pos + d : a })), ready: v.ready };
      },
    });
  }
  pathOf(v: EditorView) { return v.state.field(editorInfoField, false)?.file?.path ?? null; }
  state(v: EditorView): MarkState | null { return v.state.field(this.field, false) ?? null; }
  // another editor of this note showing exactly this text, with marks
  twinOf(path: string, doc: Text): MarkState | null {
    for (const o of this.views) { const s = o.state.field(this.field, false); if (s?.ready && this.pathOf(o) === path && o.state.doc.eq(doc)) return { marks: s.marks.map(x => ({ ...x })), ready: true }; }
    return null;
  }
  // an editor with no marks: the marks the plugin knows for its text, if any
  adopt(view: EditorView) {
    const st = view.state.field(this.field, false), path = this.pathOf(view);
    if (!st || st.ready || !path || !this.host.sectioned(path)) return;
    const k = this.host.known(path, view.state.doc.toString());
    if (k) view.dispatch({ effects: setMarks.of({ marks: k, ready: true }), annotations: ownChange.of(true) });
  }
  // the marks of an editor of this note whose text is exactly this one
  marksOfText(path: string, text: string): Mark[] | null {
    for (const v of this.viewsOf(path)) { const st = v.state.field(this.field, false); if (st?.ready && v.state.doc.length === text.length && v.state.doc.toString() === text) return st.marks.map(m => ({ ...m })); }
    return null;
  }
  viewsOf(path: string) { return [...this.views].filter(v => this.pathOf(v) === path); }
  // the marks set from outside (a patch, the outside-edit response), in every editor of the note
  put(path: string, st: MarkState) { for (const v of this.viewsOf(path)) v.dispatch({ effects: setMarks.of(st), annotations: ownChange.of(true) }); }
  // after the plugin changed the marks in one editor: the note's other editors (other tabs, which Obsidian keeps in step
  // with this one's text, not with our marks) get the same marks once they have the same text
  syncTwins(from: EditorView) {
    const path = this.pathOf(from); if (!path) return;
    const go = () => {
      const st = from.state.field(this.field, false); if (!st?.ready) return;
      for (const v of this.viewsOf(path)) {
        if (v === from || !v.state.doc.eq(from.state.doc)) continue;
        const o = v.state.field(this.field, false);
        if (!o || !o.ready || JSON.stringify(o.marks) !== JSON.stringify(st.marks)) v.dispatch({ effects: setMarks.of({ marks: st.marks, ready: true }), annotations: ownChange.of(true) });
      }
    };
    go(); window.setTimeout(go, 0); window.setTimeout(go, 120);
  }

  // ---------- reading a note's text ----------
  static bodyStart(doc: Text) { return frontMatterText(doc.sliceString(0, Math.min(doc.length, 20000))).length; }
  // the index of the section a position is in (-1: the note's own text)
  static sectionAt(marks: readonly Mark[], pos: number) { let k = -1; marks.forEach((m, i) => { if (m.pos <= pos) k = i; }); return k; }
  // ATX headings typed in the text (outside code, as Obsidian reads them), each with whether its level fits where it is
  static typedHeadings(state: EditorState, marks: readonly Mark[]): { line: number; from: number; to: number; level: number; name: string; fits: boolean }[] {
    const doc = state.doc, all = doc.toString(); if (!all.includes('#')) return [];
    const start = frontMatterText(all).length, body = all.slice(start), lines = linesOf(body), out = [];
    const firstLine = doc.lineAt(start).number + (start > 0 && doc.lineAt(start).from !== start ? 1 : 0);
    for (const h of scanLines(lines).headings) {
      if (!h.atx) continue;
      const l = doc.line(firstLine + h.line);
      out.push({ line: l.number, from: l.from, to: l.to, level: h.level, name: cleanName(h.text), fits: levelFits(marks.filter(m => m.pos <= l.from), h.level) });
    }
    return out;
  }

  // ---------- the extension ----------
  extension() {
    const field = this.field;
    class Marker extends WidgetType {
      constructor(readonly m: Mark) { super(); }
      eq(o: Marker) { return o.m.id === this.m.id && o.m.name === this.m.name && o.m.level === this.m.level; }
      toDOM(view: EditorView) {
        const d = createDiv({ cls: 'pn-sec' }); d.dataset.level = String(this.m.level); d.dataset.id = this.m.id;
        d.createSpan({ cls: 'pn-sec-name', text: this.m.name || '(no name)' });
        // a click on a marker: the cursor at the start of its section's text
        d.addEventListener('mousedown', e => {
          e.preventDefault();
          const s = view.state.field(field, false)?.marks.find(x => x.id === this.m.id);
          if (s) { view.dispatch({ selection: { anchor: s.pos }, scrollIntoView: true }); view.focus(); }
        });
        return d;
      }
      ignoreEvent() { return true; }
    }
    const markers = EditorView.decorations.compute([field], state => {
      const st = state.field(field);
      return Decoration.set(st.ready ? st.marks.filter(m => m.pos <= state.doc.length).map(m => Decoration.widget({ widget: new Marker(m), block: true, side: -1 }).range(m.pos)) : [], true);
    });
    // headings typed with a level that does not fit (no section above at the level before it): flagged, stay text
    const errors = ViewPlugin.fromClass(class {
      decorations: DecorationSet;
      constructor(v: EditorView) { this.decorations = this.build(v); }
      update(u: ViewUpdate) { if (u.docChanged || u.transactions.some(t => t.effects.some(e => e.is(setMarks)))) this.decorations = this.build(u.view); }
      build(v: EditorView) {
        const st = v.state.field(field, false); if (!st?.ready) return Decoration.none;
        return Decoration.set(SectionMarkers.typedHeadings(v.state, st.marks).filter(h => !h.fits).map(h => Decoration.line({ class: 'pn-sec-error', attributes: { title: `No section above at level ${h.level - 1}: this heading stays text (add one above, or use fewer #)` } }).range(h.from)), true);
      }
    }, { decorations: p => p.decorations });
    // the line break just before each marker can never be deleted (two sections' texts are never joined); "move line"
    // across a marker is refused; text holding the marker characters is refused
    const protect = EditorState.transactionFilter.of(tr => {
      if (!tr.docChanged || tr.annotation(ownChange) || !EDITS.some(u => tr.isUserEvent(u))) return tr;
      const st = tr.startState.field(field, false); if (!st?.ready) return tr;
      let marked = false; tr.changes.iterChanges((_a, _b, _c, _d, ins) => { if (hasMarkChars(ins.toString())) marked = true; });
      if (marked) return [];
      const doc = tr.startState.doc, zones = st.marks.filter(m => m.pos > 0 && m.pos <= doc.length && doc.sliceString(m.pos - 1, m.pos) === '\n').map(m => [m.pos - 1, m.pos] as const);
      if (!zones.length) return tr;
      const ue = tr.annotation(Transaction.userEvent) ?? null;
      let touched = false, cursorAt: number | null = null; const out: { from: number; to?: number; insert?: string }[] = [];
      tr.changes.iterChanges((fA, tA, _fB, _tB, ins) => {
        let pieces: [number, number][] = [[fA, tA]];
        for (const [a0, b0] of zones) { const next: [number, number][] = []; for (const [a, b] of pieces) { if (b <= a0 || a >= b0) { next.push([a, b]); continue; } touched = true; if (a < a0) next.push([a, a0]); if (b > b0) next.push([b0, b]); } pieces = next; }
        for (const [a, b] of pieces) if (b > a) out.push({ from: a, to: b });
        if (ins.length) { out.push({ from: fA, insert: ins.toString() }); cursorAt = fA; }
      });
      if (!touched) return tr;
      if (ue?.startsWith('move.line')) return [];
      const cs = ChangeSet.of(out, doc.length);
      const spec: { changes: ChangeSet; scrollIntoView: boolean; annotations?: Annotation<string>; selection?: EditorSelection | SelectionRange } = { changes: cs, scrollIntoView: tr.scrollIntoView };
      if (ue) spec.annotations = Transaction.userEvent.of(ue);
      if (cursorAt !== null) spec.selection = EditorSelection.cursor(cs.mapPos(cursorAt, 1));
      return spec;
    });
    // the `#` shortcut: a heading typed in the text, whose line the cursor has left, becomes a section where it was
    const shortcut = EditorView.updateListener.of(u => {
      if (!u.docChanged || u.transactions.some(t => t.annotation(ownChange)) || !u.transactions.some(isUser)) return;
      const st = u.state.field(field, false);
      if (!st?.ready) { this.log.push({ at: Date.now(), event: 'shortcut-not-ready' }); return; }
      this.pending.add(u.view);
      window.setTimeout(() => this.convertPending(u.view), 0);
    });
    // every editor is tracked; one made with no marks (its file not yet known to it when its state was made) takes the
    // marks the plugin knows for its text as soon as it can
    const views = this.views, adopt = (v: EditorView) => this.adopt(v), track = ViewPlugin.define(view => { views.add(view); window.setTimeout(() => adopt(view), 0); return { update(u: ViewUpdate) { if (u.docChanged && !u.state.field(field, false)?.ready) window.setTimeout(() => adopt(u.view), 0); }, destroy() { views.delete(view); } }; });
    return [field, markers, errors, protect, shortcut, track];
  }

  // ---------- changes made by the plugin (the shortcut, our UI) ----------
  private newId(view: EditorView, marks: readonly Mark[]) {
    const note = (this.pathOf(view) ?? 'note').split('/').pop()!.replace(/\.pnote$/, ''), taken = new Set(marks.map(m => m.id));
    for (;;) { const id = `${note}:${Math.random().toString(36).slice(2, 8)}`; if (id.length > note.length + 3 && !taken.has(id)) return id; }
  }
  // a section put where line `l` starts (its text from there to the next marker), with the line's own text removed
  // first when `removeLine` (the shortcut). Keeps every section but the last with a line of its own
  private insertAt(view: EditorView, lineNo: number, level: number, name: string, removeLine: boolean): string | null {
    const st = view.state.field(this.field, false); if (!st?.ready) return null;
    const doc = view.state.doc, l = doc.line(lineNo), marks = st.marks;
    const atStart = marks.some(m => m.pos === l.from), hasBreak = l.to < doc.length;
    let change: { from: number; to: number; insert?: string }, pos: number;
    if (removeLine) {
      const nextAt = marks.some(m => m.pos === l.to + 1);
      if (!atStart && !nextAt && hasBreak) { change = { from: l.from, to: l.to + 1 }; pos = l.from; }
      else if (!atStart) { change = { from: l.from, to: l.to }; pos = l.from; }
      else if (hasBreak && !nextAt) { change = { from: l.from, to: l.to }; pos = l.from + 1; }
      else { change = { from: l.from, to: l.to, insert: '\n' }; pos = l.from + 1; }
    } else if (atStart) { change = { from: l.from, to: l.from, insert: '\n' }; pos = l.from + 1; }
    else { change = { from: l.from, to: l.from }; pos = l.from; }
    const cs = ChangeSet.of([change], doc.length), id = this.newId(view, marks);
    const next = [...marks.map(m => ({ ...m, pos: cs.mapPos(m.pos, -1) })), { id, level, name: cleanName(name), pos }].sort((a, b) => a.pos - b.pos);
    view.dispatch({ changes: change, effects: setMarks.of({ marks: next, ready: true }), annotations: [ownChange.of(true), Transaction.addToHistory.of(false)] });
    this.syncTwins(view);
    return id;
  }
  // the shortcut, for the first finished heading (not on a line with a cursor) whose level fits; false when none
  convertOne(view: EditorView): boolean {
    const st = view.state.field(this.field, false); if (!st?.ready) return false;
    const heads = view.state.selection.ranges.map(r => view.state.doc.lineAt(r.head).number);
    const h = SectionMarkers.typedHeadings(view.state, st.marks).find(x => x.fits && !heads.includes(x.line)); if (!h) return false;
    const id = this.insertAt(view, h.line, h.level, h.name, true);
    this.log.push({ at: Date.now(), event: 'shortcut', extra: { id, name: h.name, level: h.level } }); if (this.log.length > 100) this.log.shift();
    return id !== null;
  }
  // the shortcut after typing: every finished heading line (not under a cursor) whose level fits, top down. Also run
  // before a save of the editor when typing is waiting for it (an action's flush can save before the timer runs)
  pending = new WeakSet<EditorView>();
  convertPending(view: EditorView) { if (!this.pending.has(view)) return; this.pending.delete(view); for (let pass = 0; pass < 20 && this.convertOne(view); pass++) { /* top down */ } }
  // our UI: a section (or a subsection of the section the cursor is in) starting at the cursor's line
  addSection(view: EditorView, name: string, sub: boolean): string | null {
    const st = view.state.field(this.field, false); if (!st?.ready) return null;
    const head = view.state.selection.main.head, k = SectionMarkers.sectionAt(st.marks, head), cur = k >= 0 ? st.marks[k]!.level : 0;
    const level = Math.min(6, Math.max(1, sub ? cur + 1 : cur || 1));
    const line = view.state.doc.lineAt(Math.max(head, SectionMarkers.bodyStart(view.state.doc)));
    if (!levelFits(st.marks.filter(m => m.pos <= line.from), level)) return null;
    const id = this.insertAt(view, line.number, level, name, false);
    if (id) this.host.changed(view);
    return id;
  }
  rename(view: EditorView, id: string, name: string): boolean {
    const st = view.state.field(this.field, false); if (!st?.ready || !st.marks.some(m => m.id === id) || !cleanName(name)) return false;
    view.dispatch({ effects: setMarks.of({ marks: st.marks.map(m => m.id === id ? { ...m, name: cleanName(name) } : m), ready: true }), annotations: ownChange.of(true) });
    this.syncTwins(view); this.host.changed(view); return true;
  }
  // its text joins the section above (or the note's own text); refused while it has subsections
  remove(view: EditorView, id: string): 'removed' | 'has-subsections' | 'none' {
    const st = view.state.field(this.field, false); if (!st?.ready) return 'none';
    const k = st.marks.findIndex(m => m.id === id); if (k < 0) return 'none';
    const next = st.marks[k + 1]; if (next && next.level > st.marks[k]!.level) return 'has-subsections';
    view.dispatch({ effects: setMarks.of({ marks: st.marks.filter(m => m.id !== id), ready: true }), annotations: ownChange.of(true) });
    this.syncTwins(view); this.host.changed(view); return 'removed';
  }
  // the section the cursor is in (for the commands), or null in the note's own text
  current(view: EditorView): Mark | null { const st = view.state.field(this.field, false); if (!st?.ready) return null; const k = SectionMarkers.sectionAt(st.marks, view.state.selection.main.head); return k >= 0 ? st.marks[k]! : null; }
}
