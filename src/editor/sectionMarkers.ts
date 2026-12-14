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
// Round 5, phase 2 (decisions 4-6; #328-330): each marker is drawn as a section header (views/sectionLook.ts) with a fold
// arrow and a ⋯ menu (Rename, Add subsection, Delete: the plugin's, through MarkersHost.menu); the sections look like
// nested frames (the text lines get the frames' rails in their margins: line decorations; the frames' bottoms are drawn
// by the next header or by a widget at the end); a section folds (its text and subsections hidden by a block replace
// decoration and skipped by the cursor: CodeMirror's public Decoration.replace and EditorView.atomicRanges; the fold
// state lives in this editor only: never in the file, the database or Obsidian's fold memory); and a note whose own text
// is empty gets a drawn place above its first section that opens a line there (#349).
// The plugin (MarkersHost) says which editors show a notebook note and which marks belong to a text it knows (the text
// it wrote, or a save of this editor); a text it does not know (changed outside the plugin) gets no marks (decision 10).
// Round 5, phase 3 (decision 3; #322-327): a task's log entries are regions of the same editor, after its sections: their
// marks are in the same list (`entry`), each entry's text after a separator line break, which is kept like the line
// break before a section. The page's outline (`items`) is the sections, then the drawn "Log" header (level 1) and each
// entry (level 2), so the frames, folding and the headers' order work as for sections (views/logLook.ts draws the Log's
// headers). A heading typed in an entry stays text and is not flagged (#327: entries have no sections; the `#` shortcut
// and our section UI stop where the Log starts). While an entry's text has changes not saved in its own tab, its region
// here is read-only (#326); an entry's own editor is read-only while its region on its task's page has such changes.
// =====================================================================================================
import { editorInfoField } from 'obsidian';
import { StateField, StateEffect, EditorState, Transaction, Annotation, ChangeSet, EditorSelection } from '@codemirror/state';
import type { Text, SelectionRange } from '@codemirror/state';
import { EditorView, Decoration, WidgetType, ViewPlugin } from '@codemirror/view';
import { sectionHeader, sectionEnd, framedClasses, shown, endOf } from '../views/sectionLook';
import { logHeader, entryHeader, lockNote, LOG_ID } from '../views/logLook';
import type { EntryInfo } from '../views/logLook';
import type { DecorationSet, ViewUpdate } from '@codemirror/view';
import { frontMatterText } from '../Concept/propertyValues';
import { scanLines, linesOf, levelFits, cleanName, hasMarkChars } from '../Concept/Section';
import type { Mark } from '../Concept/Section';

export interface MarkersHost {
  sectioned(path: string): boolean;                    // a notebook note with sections (a .pnote the database holds)
  known(path: string, text: string): Mark[] | null;    // the marks the plugin knows for this text of the file, or null
  changed(view: EditorView): void;                     // the marks changed with no change to the text (our UI)
  menu(view: EditorView, mark: Mark, e: MouseEvent): void; // a header's ⋯ button: the plugin's menu (Rename, Add subsection, Delete)
  // round 5, phase 3: a task's Log
  hasLog(path: string): boolean;                       // the note is a task: its page has a Log after its sections
  entry(id: string): EntryInfo;                        // an entry's header (date, type, title) and whether its region is read-only here (#326)
  lockedBy(path: string): string | null;               // an entry's own editor that is read-only (its text edited on its task's page): the task's title
  entryMenu(view: EditorView, id: string, e: MouseEvent): void; // an entry header's ⋯ (Open, Edit details, Delete)
  openEntry(id: string, e: MouseEvent): void;          // an entry header's open button
  addEntry(view: EditorView): void;                    // "+ Add progress note" under the Log header
  canAdd(path: string): boolean;                       // the task takes new entries (not archived)
  docChanged(view: EditorView): void;                  // typing in any notebook editor (the other tab's read-only state may follow)
  logRelated(path: string): boolean;                   // a task's page or an entry's own page (their Log headers and read-only state)
}
// one item of a page's outline: a section, the Log's header, or an entry (with its level in the outline)
export interface Item { id: string; level: number; pos: number; kind: 'section' | 'log' | 'entry'; mark: Mark | null }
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
// round 5, phase 2: fold or unfold a section in one editor (#329)
export const foldSection = StateEffect.define<{ id: string; fold: boolean }>();
// round 5, phase 3: the Log's headers drawn again (an entry's date, type, title or read-only state changed)
export const refreshLog = StateEffect.define<null>();

export class SectionMarkers {
  views = new Set<EditorView>();
  log: { at: number; event: string; extra?: unknown }[] = []; // for the checks: the shortcut's conversions and skips
  host: MarkersHost;
  field: StateField<MarkState>;
  folds: StateField<ReadonlySet<string>>;
  logVer: StateField<number>;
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
    // the sections folded in this editor (by ID). A section whose hidden text gets the cursor (a click, a jump, Undo,
    // typing there) is unfolded; a section that is gone is forgotten
    this.folds = StateField.define<ReadonlySet<string>>({
      create: () => new Set<string>(),
      update: (v, tr) => {
        const effs = tr.effects.filter(e => e.is(foldSection));
        let cur: Set<string> | ReadonlySet<string> = v;
        if (effs.length) { const n = new Set(v); for (const e of effs) { if (e.value.fold) n.add(e.value.id); else n.delete(e.value.id); } cur = n; }
        if (!cur.size) return cur;
        const st = tr.state.field(this.field, false);
        if (!st?.ready) return new Set<string>();
        const items = this.itemsOf(tr.state, st.marks);
        if ([...cur].some(id => !items.some(m => m.id === id))) cur = new Set([...cur].filter(id => items.some(m => m.id === id)));
        if (effs.length || (!tr.docChanged && !tr.selection)) return cur;
        const heads = tr.state.selection.ranges.map(r => r.head);
        for (const id of [...cur]) {
          const r = SectionMarkers.foldRange(items, id, tr.state.doc);
          if (r && heads.some(h => h >= r.from && h <= r.to)) { const n = new Set(cur); n.delete(id); cur = n; }
        }
        return cur;
      },
    });
    this.logVer = StateField.define<number>({ create: () => 0, update: (v, tr) => tr.effects.some(e => e.is(refreshLog)) ? v + 1 : v });
  }
  pathOf(v: EditorView) { return v.state.field(editorInfoField, false)?.file?.path ?? null; }
  // ---------- round 5, phase 3: the page's outline (sections, then the Log and its entries) ----------
  static items(marks: readonly Mark[], log: boolean, len: number): Item[] {
    const out: Item[] = marks.filter(m => !m.entry).map(m => ({ id: m.id, level: m.level, pos: m.pos, kind: 'section' as const, mark: m }));
    if (!log) return out;
    const ents = marks.filter(m => m.entry);
    out.push({ id: LOG_ID, level: 1, pos: ents[0]?.pos ?? len, kind: 'log', mark: null });
    for (const m of ents) out.push({ id: m.id, level: 2, pos: m.pos, kind: 'entry', mark: m });
    return out;
  }
  itemsOf(state: EditorState, marks: readonly Mark[]): Item[] { const p = state.field(editorInfoField, false)?.file?.path; return SectionMarkers.items(marks, !!p && this.host.hasLog(p), state.doc.length); }
  // where the Log starts in the text (the first entry's separator; the end when it has none): sections and their UI stop there
  static logStart(marks: readonly Mark[], len: number) { const e = marks.find(m => m.entry); return e ? e.pos - 1 : len; }
  // an entry's region: from its mark to the separator of the next entry (or the end)
  static regionOf(marks: readonly Mark[], id: string, len: number): { from: number; to: number } | null {
    const k = marks.findIndex(m => m.entry && m.id === id); if (k < 0) return null;
    const next = marks[k + 1]; return { from: marks[k]!.pos, to: next ? next.pos - 1 : len };
  }
  // an entry's text in this editor (null: it has no such region)
  regionText(v: EditorView, id: string): string | null {
    const st = v.state.field(this.field, false); if (!st?.ready) return null;
    const r = SectionMarkers.regionOf(st.marks, id, v.state.doc.length); return r ? v.state.doc.sliceString(r.from, r.to) : null;
  }
  // the Log's headers drawn again in every editor whose page has a Log or is an entry's (after the database or another tab changed)
  // (the editors of tasks' pages and of entries' own pages; the effect only counts, and the headers are drawn again only
  // where they differ)
  refreshLogs() { for (const v of this.views) { const p = this.pathOf(v); if (p && this.host.logRelated(p)) v.dispatch({ effects: refreshLog.of(null) }); } }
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
  // the text a folded section hides: from its text's start to the end of its last line (its subsections included)
  // (round 5, phase 3: over the page's outline; the Log with no entries, at the end, ends nothing)
  static foldRange(items: readonly { id: string; level: number; pos: number; kind?: string }[], id: string, doc: Text): { from: number; to: number } | null {
    const k = items.findIndex(m => m.id === id); if (k < 0) return null;
    const e = endOf(items, k), endItem = e < 0 ? null : items[e]!;
    const from = Math.min(items[k]!.pos, doc.length), to = Math.min(doc.length, !endItem || (endItem.kind === 'log' && endItem.pos >= doc.length) ? doc.length : endItem.pos - 1);
    return { from, to: Math.max(from, to) };
  }
  // ATX headings typed in the text (outside code, as Obsidian reads them), each with whether its level fits where it is
  static typedHeadings(state: EditorState, marks: readonly Mark[]): { line: number; from: number; to: number; level: number; name: string; fits: boolean }[] {
    const doc = state.doc, all = doc.toString(); if (!all.includes('#')) return [];
    const start = frontMatterText(all).length, body = all.slice(start), lines = linesOf(body), out = [];
    const firstLine = doc.lineAt(start).number + (start > 0 && doc.lineAt(start).from !== start ? 1 : 0), logAt = SectionMarkers.logStart(marks, doc.length);
    for (const h of scanLines(lines).headings) {
      if (!h.atx) continue;
      const l = doc.line(firstLine + h.line);
      // (round 5, phase 3, #327: a heading in a log entry is text: not a section, not flagged)
      if (l.from >= logAt && marks.some(m => m.entry)) continue;
      out.push({ line: l.number, from: l.from, to: l.to, level: h.level, name: cleanName(h.text), fits: levelFits(marks.filter(m => m.pos <= l.from), h.level) });
    }
    return out;
  }

  // ---------- the extension ----------
  extension() {
    const field = this.field, folds = this.folds, logVer = this.logVer, host = this.host;
    const toggle = (v: EditorView, id: string) => this.toggleFold(v, id), menu = (v: EditorView, m: Mark, e: MouseEvent) => this.host.menu(v, m, e), openOwn = (v: EditorView) => this.openOwnText(v);
    // a section's header (round 5: the frame's first row, with the fold arrow and the ⋯ button; #328, #330). `prev`: the
    // depth drawn right above it (the frames that end there are drawn on its top)
    class Marker extends WidgetType {
      constructor(readonly m: Mark, readonly prev: number, readonly folded: boolean) { super(); }
      eq(o: Marker) { return o.m.id === this.m.id && o.m.name === this.m.name && o.m.level === this.m.level && o.prev === this.prev && o.folded === this.folded; }
      toDOM(view: EditorView) {
        return sectionHeader(view.dom.ownerDocument, {
          id: this.m.id, level: this.m.level, name: this.m.name, prev: this.prev, folded: this.folded, reading: false,
          onFold: () => toggle(view, this.m.id),
          onMenu: e => { const s = view.state.field(field, false)?.marks.find(x => x.id === this.m.id); if (s) menu(view, s, e); },
          // a click on a header: the cursor at the start of its section's text (a folded section unfolds)
          onClick: () => {
            const s = view.state.field(field, false)?.marks.find(x => x.id === this.m.id); if (!s) return;
            view.dispatch({ selection: { anchor: s.pos }, scrollIntoView: true, effects: foldSection.of({ id: s.id, fold: false }) }); view.focus();
          },
        });
      }
      ignoreEvent() { return true; }
    }
    // round 5, phase 3: the Log's header (with "+ Add progress note") and each entry's header (#322-324)
    class LogHead extends WidgetType {
      constructor(readonly prev: number, readonly folded: boolean, readonly count: number, readonly canAdd: boolean) { super(); }
      eq(o: LogHead) { return o.prev === this.prev && o.folded === this.folded && o.count === this.count && o.canAdd === this.canAdd; }
      toDOM(view: EditorView) {
        return logHeader(view.dom.ownerDocument, { prev: this.prev, folded: this.folded, reading: false, count: this.count, canAdd: this.canAdd, onFold: () => toggle(view, LOG_ID), onAdd: () => host.addEntry(view) });
      }
      ignoreEvent() { return true; }
    }
    class EntryHead extends WidgetType {
      constructor(readonly id: string, readonly info: EntryInfo, readonly prev: number, readonly folded: boolean) { super(); }
      eq(o: EntryHead) { return o.id === this.id && o.prev === this.prev && o.folded === this.folded && JSON.stringify(o.info) === JSON.stringify(this.info); }
      toDOM(view: EditorView) {
        return entryHeader(view.dom.ownerDocument, {
          id: this.id, info: this.info, prev: this.prev, folded: this.folded, reading: false,
          onFold: () => toggle(view, this.id),
          onOpen: e => host.openEntry(this.id, e),
          onMenu: e => host.entryMenu(view, this.id, e),
          // a click on the header: the cursor at the start of the entry's text (a folded entry unfolds)
          onClick: () => {
            const s = view.state.field(field, false)?.marks.find(x => x.entry && x.id === this.id); if (!s) return;
            view.dispatch({ selection: { anchor: s.pos }, scrollIntoView: true, effects: [foldSection.of({ id: s.id, fold: false }), foldSection.of({ id: LOG_ID, fold: false })] }); view.focus();
          },
        });
      }
      ignoreEvent() { return true; }
    }
    // an entry's own page while its text is being edited on its task's page (#326)
    class LockNote extends WidgetType {
      constructor(readonly task: string) { super(); }
      eq(o: LockNote) { return o.task === this.task; }
      toDOM(view: EditorView) { return lockNote(view.dom.ownerDocument, this.task); }
      ignoreEvent() { return true; }
    }
    // the bottoms of the frames still open after the last text
    class End extends WidgetType {
      constructor(readonly depth: number) { super(); }
      eq(o: End) { return o.depth === this.depth; }
      toDOM(view: EditorView) { return sectionEnd(view.dom.ownerDocument, this.depth, false); }
      ignoreEvent() { return true; }
    }
    // a note whose own text is empty (its first section starts where its text starts): a drawn place above the first
    // section; a click opens a line there for the note's own text (#349)
    class OwnText extends WidgetType {
      eq() { return true; }
      toDOM(view: EditorView) {
        const d = view.dom.ownerDocument.createElement('div'); d.className = 'pn-own-text';
        d.createSpan({ cls: 'pn-own-text-hint', text: 'Text above the sections: click to write' });
        d.addEventListener('mousedown', e => { e.preventDefault(); openOwn(view); });
        return d;
      }
      ignoreEvent() { return true; }
    }
    const itemsOf = (state: EditorState, marks: readonly Mark[]) => this.itemsOf(state, marks);
    const replaced = (state: EditorState) => {
      const st = state.field(field), f = state.field(folds); if (!st.ready || !f.size) return Decoration.none;
      const items = itemsOf(state, st.marks), vis = shown(items, f).visible, out = [];
      for (let k = 0; k < items.length; k++) {
        if (!vis[k] || !f.has(items[k]!.id)) continue;
        const r = SectionMarkers.foldRange(items, items[k]!.id, state.doc);
        if (r && r.to > r.from) out.push(Decoration.replace({ block: true }).range(r.from, r.to));
      }
      return Decoration.set(out, true);
    };
    const markers = EditorView.decorations.compute([field, folds, logVer], state => {
      const st = state.field(field), path = state.field(editorInfoField, false)?.file?.path ?? null;
      const out = [], len = state.doc.length;
      // round 5, phase 3: an entry's own editor, read-only while its region on its task's page has changes (#326)
      const by = path ? host.lockedBy(path) : null;
      if (by !== null) out.push(Decoration.widget({ widget: new LockNote(by), block: true, side: -4000 }).range(SectionMarkers.bodyStart(state.doc)));
      const log = !!path && st.ready && host.hasLog(path);
      if (!st.ready || (!st.marks.length && !log)) return Decoration.set(out, true);
      const f = state.field(folds), items = SectionMarkers.items(st.marks, log, len), sh = shown(items, f);
      const ents = st.marks.filter(m => m.entry).length;
      items.forEach((m, k) => {
        if (!sh.visible[k] || m.pos > len) return;
        if (m.kind === 'section') out.push(Decoration.widget({ widget: new Marker(m.mark!, sh.prev[k]!, f.has(m.id)), block: true, side: -1 }).range(m.pos));
        else if (m.kind === 'log') out.push(Decoration.widget({ widget: new LogHead(sh.prev[k]!, f.has(m.id), ents, host.canAdd(path!)), block: true, side: ents ? -3 : 2 }).range(m.pos));
        else out.push(Decoration.widget({ widget: new EntryHead(m.id, host.entry(m.id), sh.prev[k]!, f.has(m.id)), block: true, side: -2 }).range(m.pos));
      });
      if (sh.endDepth > 0) out.push(Decoration.widget({ widget: new End(sh.endDepth), block: true, side: log && !ents ? 3 : 1 }).range(len));
      const top = SectionMarkers.bodyStart(state.doc), first = st.marks.find(m => !m.entry);
      if (first && first.pos === top && top <= len) out.push(Decoration.widget({ widget: new OwnText(), block: true, side: -5000 }).range(top));
      return Decoration.set(out, true);
    });
    const hidden = EditorView.decorations.compute([field, folds], replaced);
    const atomic = EditorView.atomicRanges.of(view => replaced(view.state));
    // the text lines of a section at depth d: the rails of its d frames in their margins (only the lines in view); an
    // entry's lines are at depth 2 (in the Log's frame), and marked when the region is read-only here
    const frames = ViewPlugin.fromClass(class {
      decorations: DecorationSet;
      constructor(v: EditorView) { this.decorations = this.build(v); }
      update(u: ViewUpdate) { if (u.docChanged || u.viewportChanged || u.startState.field(field, false) !== u.state.field(field, false) || u.startState.field(logVer, false) !== u.state.field(logVer, false)) this.decorations = this.build(u.view); }
      build(v: EditorView) {
        const st = v.state.field(field, false); if (!st?.ready || !st.marks.length) return Decoration.none;
        const out = [], doc = v.state.doc, lockedIds = new Set(st.marks.filter(m => m.entry && host.entry(m.id).locked).map(m => m.id));
        for (const { from, to } of v.visibleRanges) {
          for (let pos = from; pos <= to;) {
            const l = doc.lineAt(pos), k = SectionMarkers.sectionAt(st.marks, l.from), m = k >= 0 ? st.marks[k]! : null;
            if (m?.entry) out.push(Decoration.line({ class: [...framedClasses(2), 'pn-entry-line', lockedIds.has(m.id) ? 'pn-entry-locked' : ''].filter(Boolean).join(' ') }).range(l.from));
            else if (m) out.push(Decoration.line({ class: framedClasses(m.level).join(' ') }).range(l.from));
            pos = l.to + 1;
          }
        }
        return Decoration.set(out, true);
      }
    }, { decorations: p => p.decorations });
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
    // across a marker is refused; text holding the marker characters is refused. Round 5, phase 3 (#326): an edit in an
    // entry's region that is read-only here (its text being edited in its own tab), or any edit in an entry's own editor
    // while its region on its task's page has changes, is refused
    const protect = EditorState.transactionFilter.of(tr => {
      if (!tr.docChanged || tr.annotation(ownChange) || !EDITS.some(u => tr.isUserEvent(u))) return tr;
      const path = tr.startState.field(editorInfoField, false)?.file?.path ?? null;
      if (path && host.lockedBy(path) !== null) { this.log.push({ at: Date.now(), event: 'locked-refused', extra: { path } }); return []; }
      const st = tr.startState.field(field, false); if (!st?.ready) return tr;
      let marked = false; tr.changes.iterChanges((_a, _b, _c, _d, ins) => { if (hasMarkChars(ins.toString())) marked = true; });
      if (marked) return [];
      const doc = tr.startState.doc;
      for (const m of st.marks) {
        if (!m.entry || !host.entry(m.id).locked) continue;
        const r = SectionMarkers.regionOf(st.marks, m.id, doc.length)!; let hit = false;
        tr.changes.iterChanges((fA, tA) => { if (tA >= r.from && fA <= r.to) hit = true; });
        if (hit) { this.log.push({ at: Date.now(), event: 'locked-refused', extra: { path, entry: m.id } }); return []; }
      }
      const zones = st.marks.filter(m => m.pos > 0 && m.pos <= doc.length && doc.sliceString(m.pos - 1, m.pos) === '\n').map(m => [m.pos - 1, m.pos] as const);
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
      if (u.docChanged) host.docChanged(u.view);
      if (!u.docChanged || u.transactions.some(t => t.annotation(ownChange)) || !u.transactions.some(isUser)) return;
      const st = u.state.field(field, false);
      if (!st?.ready) { this.log.push({ at: Date.now(), event: 'shortcut-not-ready' }); return; }
      this.pending.add(u.view);
      window.setTimeout(() => this.convertPending(u.view), 0);
    });
    // every editor is tracked; one made with no marks (its file not yet known to it when its state was made) takes the
    // marks the plugin knows for its text as soon as it can
    const views = this.views, adopt = (v: EditorView) => this.adopt(v), track = ViewPlugin.define(view => { views.add(view); window.setTimeout(() => adopt(view), 0); return { update(u: ViewUpdate) { if (u.docChanged && !u.state.field(field, false)?.ready) window.setTimeout(() => adopt(u.view), 0); }, destroy() { views.delete(view); } }; });
    return [field, folds, logVer, markers, hidden, atomic, frames, errors, protect, shortcut, track];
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
    if (k >= 0 && st.marks[k]!.entry) return null; // (round 5, phase 3: entries have no sections, #327)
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
  // ---------- round 5, phase 2: folding, a subsection from a header's menu, the note's own text ----------
  folded(view: EditorView): ReadonlySet<string> { return view.state.field(this.folds, false) ?? new Set<string>(); }
  // fold or unfold a section in this editor; a cursor in the text being hidden moves to just above the section (the end
  // of the text before it), so the fold is not undone at once
  toggleFold(view: EditorView, id: string, fold?: boolean) {
    const st = view.state.field(this.field, false), items = st?.ready ? this.itemsOf(view.state, st.marks) : []; if (!st?.ready || !items.some(m => m.id === id)) return false;
    const on = fold ?? !this.folded(view).has(id), r = SectionMarkers.foldRange(items, id, view.state.doc);
    const spec: { effects: StateEffect<unknown>; selection?: { anchor: number } } = { effects: foldSection.of({ id, fold: on }) };
    if (on && r) {
      const head = view.state.selection.main.head;
      if (head >= r.from && head <= r.to) { const top = SectionMarkers.bodyStart(view.state.doc); if (r.from - 1 >= top && r.from > 0) spec.selection = { anchor: r.from - 1 }; else if (r.to < view.state.doc.length) spec.selection = { anchor: r.to + 1 }; }
    }
    view.dispatch(spec);
    this.log.push({ at: Date.now(), event: on ? 'fold' : 'unfold', extra: { id } }); if (this.log.length > 100) this.log.shift();
    return true;
  }
  // a header's menu, "Add subsection": a new last subsection of that section (one level deeper, after its existing
  // subsections), with an empty line of its own and the cursor in it; the section unfolded. Our UI, as addSection
  addSubsectionOf(view: EditorView, id: string, name: string): string | null {
    const st = view.state.field(this.field, false); if (!st?.ready || !cleanName(name)) return null;
    const k = st.marks.findIndex(m => m.id === id); if (k < 0) return null;
    const level = st.marks[k]!.level + 1; if (level > 6) return null;
    const e = endOf(st.marks, k), doc = view.state.doc, nid = this.newId(view, st.marks);
    // before the next section at its level or above: a line break there, the new section on the line it opens; at the end
    // of the note: a new last line
    const at = e < 0 ? doc.length : st.marks[e]!.pos, pos = e < 0 ? doc.length + 1 : at;
    const marks = [...st.marks.map(m => ({ ...m, pos: e >= 0 && m.pos >= at ? m.pos + 1 : m.pos })), { id: nid, level, name: cleanName(name), pos }].sort((a, b) => a.pos - b.pos || (a.id === nid ? -1 : b.id === nid ? 1 : 0));
    view.dispatch({ changes: { from: at, insert: '\n' }, selection: { anchor: pos }, scrollIntoView: true, effects: [setMarks.of({ marks, ready: true }), foldSection.of({ id, fold: false })], annotations: [ownChange.of(true), Transaction.addToHistory.of(false)] });
    this.syncTwins(view); this.host.changed(view); view.focus();
    return nid;
  }
  // the drawn place above the first section: a line opened there for the note's own text (the first section moves down),
  // the cursor on it; a blank line after it when the first section's text starts with text (else Markdown would join the
  // two into one paragraph, and Reading view would draw the section's header above both). Kept out of the undo history,
  // like the shortcut (#234): the line break before a section cannot be deleted, so Undo could not take it back
  openOwnText(view: EditorView) {
    const st = view.state.field(this.field, false); if (!st?.ready || !st.marks.length) return false;
    const doc = view.state.doc, top = SectionMarkers.bodyStart(doc); if (st.marks[0]!.pos !== top || st.marks[0]!.entry) return false;
    const insert = top < doc.length && doc.lineAt(top).text.trim() ? '\n\n' : '\n';
    const marks = st.marks.map(m => ({ ...m, pos: m.pos + insert.length }));
    view.dispatch({ changes: { from: top, insert }, selection: { anchor: top }, scrollIntoView: true, effects: setMarks.of({ marks, ready: true }), annotations: [ownChange.of(true), Transaction.addToHistory.of(false)] });
    this.syncTwins(view); view.focus();
    this.log.push({ at: Date.now(), event: 'own-text', extra: { top } }); if (this.log.length > 100) this.log.shift();
    return true;
  }
  // the section the cursor is in (for the commands), or null in the note's own text
  current(view: EditorView): Mark | null { const st = view.state.field(this.field, false); if (!st?.ready) return null; const k = SectionMarkers.sectionAt(st.marks, view.state.selection.main.head); return k >= 0 && !st.marks[k]!.entry ? st.marks[k]! : null; }
}
