// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// =====================================================================================================
// Our note view: Obsidian's own note view with only the tab text changed, and (phase 5) a bar above the note while its
// file is a blocked working copy (its changes can't be saved to the notebook), with Discard changes. Round 2: the view
// of .pnote files (registerExtensions), so notebook notes open straight in it; it writes a missing or empty notebook
// note's file from the database before loading it (setState). Round 2, phase 3: the bar shows while the file can't be
// committed (a save is checked; the commit comes when the last tab closes). Round 2, phase 4: heading and block links
// into a notebook note scroll to it here (Obsidian finds them through its metadata cache, which keeps nothing for a
// .pnote); a Markdown file that is not one of the plugin's notes (a .md link clicked in a notebook note keeps the tab in
// this view) is shown as Obsidian's own view shows it: file name as title, the title boxes rename the file. Round 3,
// phase 4 (decision 7): Ctrl+S checks the note and commits it at once (a key on the view's own public scope, which
// Obsidian consults before its own "Save current file" hotkey: measured in 1.15.1, p4/probe/ctrls.mjs)
// =====================================================================================================
import { MarkdownView, Scope } from 'obsidian';
import type { View, TFile, WorkspaceLeaf, ViewStateResult } from 'obsidian';
import { titleText } from '../Concept/propertyValues';
import type ProjectNotebook from '../ProjectNotebook';
import { VIEW, PNOTE } from '../shared/constants';
import { outline } from '../editor/LinkPicker';
import { sectionOfSubpath } from '../Concept/Section';
import type { Mark } from '../Concept/Section';

// a view that may show a file (FileView and its kind; other views have none)
export type MaybeFileView = View & { file?: TFile | null };
type TitleBoxEvent = Event & { target: HTMLElement };

export class TitledView extends MarkdownView {
  declare plugin: ProjectNotebook; declare _done: boolean; declare wcBar: HTMLDivElement | null;
  constructor(leaf: WorkspaceLeaf, plugin: ProjectNotebook) {
    super(leaf); this.plugin = plugin;
    // the header's title box and the inline title change the TITLE, not the file name (capture phase on our own
    // view's container). Only for notes with a `title`.
    // a cast, not `targetNode`: paste and cut are not UIEvents. Listened for on our container, so the target is a node
    const isTitleBox = (e: Event): e is TitleBoxEvent => { const n = e.target as Node | null; return n !== null && n.instanceOf(HTMLElement) && (n.classList.contains('view-header-title') || n.classList.contains('inline-title')); };
    const wants = () => this.file && !this.plain() && plugin.frontMatter(this.file.basename)?.title != null && !plugin.isViewPage(this.file.basename) && this.getMode() !== 'preview';
    const commit = async (el: HTMLElement) => { const t = el.innerText.replace(/\s+/g, ' ').trim(); const cur = this.getDisplayText(); if (t && t !== cur) { plugin.note('title-box', { id: this.file!.basename, t }); await plugin.changeTitle(this.file!.basename, t); } else el.innerText = cur; };
    this.containerEl.addEventListener('keydown', e => {
      if (!isTitleBox(e) || !wants()) return;
      if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); this._done = true; commit(e.target).then(() => { e.target.blur(); this._done = false; }); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); e.target.innerText = this.getDisplayText(); this._done = true; e.target.blur(); this._done = false; }
    }, true);
    this.containerEl.addEventListener('blur', e => { if (!isTitleBox(e) || !wants()) return; e.stopPropagation(); if (!this._done) commit(e.target); }, true);
    // a view's title is fixed, and Reading view is for reading: there the title boxes take no typing (also
    // from F2 to rename), and leaving one puts the title back before Obsidian's own handler could rename the file. Titles change
    // from the Edit form, the Change title command, or the title boxes in Editing view
    const fixed = () => this.file && !this.plain() && (plugin.isViewPage(this.file.basename) || this.getMode() === 'preview');
    const MOVE = ['Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Shift', 'Control', 'Alt', 'Meta'];
    this.containerEl.addEventListener('keydown', e => {
      if (!isTitleBox(e) || !fixed() || MOVE.includes(e.key) || ((e.ctrlKey || e.metaKey) && ['c', 'a'].includes(e.key.toLowerCase()))) return;
      e.preventDefault(); e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') e.target.blur();
    }, true);
    for (const ev of ['beforeinput', 'paste', 'drop', 'cut']) this.containerEl.addEventListener(ev, e => { if (isTitleBox(e) && fixed()) { e.preventDefault(); e.stopPropagation(); } }, true);
    this.containerEl.addEventListener('blur', e => { if (!isTitleBox(e) || !fixed()) return; e.stopPropagation(); e.target.innerText = this.getDisplayText(); }, true);
    // Ctrl+S (Mod+S): registered on the scope Obsidian gives the view (a new one only if it has none). Any return value
    // keeps Obsidian's own save from running (measured), so saveKey saves the editor itself first
    (this.scope ?? (this.scope = new Scope(plugin.app.scope))).register(['Mod'], 'S', () => { void plugin.saveKey(this); return false; });
  }
  async onLoadFile(file: TFile) { await super.onLoadFile(file); this.containerEl.toggleClass('pn-fixed-title', this.plugin.isViewPage(file.basename)); this.updateWorkingCopyBar(); }
  // Obsidian saves typing as the view lets go of the file, after the tab is already gone: the working copy is held until
  // that save is done, so its final import reads it
  async onUnloadFile(file: TFile) {
    this.wcBar?.remove(); this.wcBar = null;
    const wc = this.plugin.workingCopies; wc?.hold(file.path);
    try { await super.onUnloadFile(file); } finally { wc?.release(file.path); wc?.reconcile(); }
  }
  // round 4, phase 2: a save of the editor is what the file will say; the plugin keeps where the sections start in it
  // (the markers are not in the text), so the save can be read back with its sections
  // (typing the shortcut has not looked at yet, decision 7, is looked at first, so a heading line just left is saved as a
  // section: an action started right after the typing saves the editor before the shortcut's timer runs)
  getViewData(): string {
    const f = this.file, cm = f?.extension === PNOTE && this.plugin.workingCopies ? this.plugin.editorOfView(this) : null;
    if (cm) this.plugin.sectionMarkers.convertPending(cm);
    const t = super.getViewData();
    if (f?.extension === PNOTE && this.plugin.workingCopies) this.plugin.workingCopies.rememberEditor(f.path, t, cm);
    return t;
  }
  // the working copy's state: a bar while it is blocked (the database stays as it was; the app reads the note from the file)
  // (round 4, phase 2, decision 10: a red bar while the file no longer matches what the plugin last saved)
  updateWorkingCopyBar() {
    const f = this.file, e = f ? this.plugin.workingCopies?.entries.get(f.path) : null;
    if (!f || !e || e.state === 'clean') { this.wcBar?.remove(); this.wcBar = null; return; }
    if (!this.wcBar) { this.wcBar = createDiv({ cls: 'pn-wc-bar' }); this.containerEl.insertBefore(this.wcBar, this.contentEl); }
    const bar = this.wcBar, inDb = this.plugin.workingCopies.inDatabase(f.basename);
    bar.empty();
    if (e.state === 'outside') {
      const d = bar.createDiv({ cls: 'pn-properr pn-wc-outside' });
      d.createEl('strong', { text: 'Changed outside Project Notebook: ' });
      d.appendText('this file no longer matches what the plugin last saved, so its sections can\'t be shown and nothing in it is saved to the notebook.');
      d.createDiv({ cls: 'pn-sub', text: 'Discard changes writes the note again from the notebook. Keep as the note\'s text saves this whole text as the note\'s own text; its sections are dropped from the note.' });
      const row = d.createDiv({ cls: 'pn-btnrow' });
      row.createEl('button', { text: 'Discard changes', cls: 'pn-tbtn pn-wc-discard' }).onclick = () => { void this.plugin.workingCopies.discard(f.path); };
      row.createEl('button', { text: 'Keep as the note\'s text', cls: 'pn-tbtn pn-wc-keep' }).onclick = () => { void this.plugin.workingCopies.keepAsText(f.path); };
      return;
    }
    const d = bar.createDiv({ cls: 'pn-properr' });
    d.createEl('strong', { text: inDb ? 'Can\'t be saved to the notebook: ' : 'Not in the notebook yet: ' });
    d.appendText(e.problems.map(p => p.message.replace(/\.$/, '')).join('; ') + '.');
    d.createDiv({ cls: 'pn-sub', text: inDb ? 'The notebook keeps the last saved version. This file is kept, and Project Notebook shows what it says, until it is fixed or its changes are discarded.' : 'Fix it and it is added to the notebook; discarding moves this file to the trash.' });
    const row = d.createDiv({ cls: 'pn-btnrow' }), b = row.createEl('button', { text: 'Discard changes', cls: 'pn-tbtn pn-wc-discard' });
    b.onclick = () => { void this.plugin.workingCopies.discard(f.path); };
  }
  getViewType() { return VIEW; }
  getDisplayText() { const id = this.file?.basename; return id && !this.plain() && this.plugin.frontMatter(id)?.title != null ? titleText(this.plugin.frontMatter(id).title, id) : super.getDisplayText(); }
  // a Markdown file that is none of the plugin's notes (decision 9): shown as a plain Markdown note
  // (round 3, decision 1: whatever type its properties name, unless it is Archive or a note of a type outside the prototype)
  plain() { const f = this.file; return !!f && f.extension === 'md' && !this.plugin.isOurs(f.basename) && !this.plugin.store.outsideName(f.basename); }
  // a heading or block link into a notebook note: Obsidian looks the subpath up in its metadata cache (nothing for a
  // .pnote), so the line is found in the note's text here and handed on as the line to scroll to and highlight.
  // Round 4, phase 3 (decision 12): a section link (`#^<section ID>`) goes to the line its marker is drawn above, found by
  // the section's ID in the marks of this view's editor (else the marks the plugin keeps for the file's text)
  setEphemeralState(state: unknown) {
    const s = state as Record<string, unknown> | null, sub = typeof s?.subpath === 'string' ? s.subpath : null, f = this.file;
    if (s && sub && f?.extension === PNOTE && s.line === undefined) {
      const sid = sectionOfSubpath(f.basename, sub);
      const at = sid ? this.sectionAt(f.path, sid) : subpathLines(this.data, sub);
      this.plugin.note('subpath', { path: f.path, sub, line: at?.start ?? null });
      if (at) { const { subpath: _drop, ...rest } = s; void _drop; super.setEphemeralState({ ...rest, line: at.start, startLoc: at.startLoc, endLoc: at.endLoc }); return; }
    }
    super.setEphemeralState(state);
  }
  // the lines of a section of this note: its first line (where its marker is drawn) to its last
  sectionAt(path: string, sid: string) {
    const cm = this.plugin.editorOfView(this), st = cm ? this.plugin.sectionMarkers.state(cm) : null;
    const text = st?.ready ? cm!.state.doc.toString() : this.data, marks = st?.ready ? st.marks : this.plugin.workingCopies.marksFor(path, this.data);
    return marks ? sectionLines(text, marks, sid) : null;
  }
  // Every way a note reaches this view comes here before the view reads its file: our own opens, Back / Forward, restored
  // tabs (also deferred ones when first shown), and Obsidian's own opening of a link to a closed note (it makes an empty
  // .pnote first). A notebook note's missing or empty file is written from the database before Obsidian's view loads it;
  // without that, a missing file makes Obsidian close the tab
  async setState(state: unknown, result: ViewStateResult) {
    const s = state as { file?: unknown; pnRefresh?: boolean } | null, file = typeof s?.file === 'string' ? s.file : null;
    const wc = this.plugin.workingCopies, ready = file && wc ? await wc.forView(file) : null;
    try { await super.setState(ready && ready !== file ? { ...s, file: ready } : state, result); }
    finally { if (ready) { wc.release(ready); wc.reconcile(); } }
    if (s?.pnRefresh && result) result.history = false;
    // round 4, phase 2: Reading view draws the sections' headers from the marks; Obsidian re-renders only the blocks whose
    // text changed, so a section made or renamed since (its block's text the same) is drawn only by a full render
    const f = this.file;
    if (f?.extension === PNOTE && this.getMode() === 'preview') { this.plugin.readingSections?.forget(f.path); this.previewMode.rerender(true); }
  }
}

// where a link's subpath (#Heading, #Parent#Child, #^block) is in a note's text: Obsidian's way of naming them (heading
// text compared without the characters a link cannot hold, case and spaces ignored)
const norm = (h: string) => h.replace(/[#|^\\[\]:%]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
export function subpathLines(text: string, sub: string) {
  const o = outline(text), loc = (line: number, col = 0) => ({ line, col, offset: o.lines.slice(0, line).reduce((n, l) => n + l.length + 1, 0) + col });
  const parts = sub.split('#').filter(Boolean); if (!parts.length) return null;
  const last = parts[parts.length - 1]!;
  if (last.startsWith('^')) { const b = o.blocks.find(x => x.block === last.slice(1)); return b ? { start: b.line, startLoc: loc(b.line), endLoc: loc(b.line, o.lines[b.line]!.length) } : null; }
  let from = 0;
  for (const p of parts) {
    const i = o.headings.findIndex((h, k) => k >= from && norm(h.heading) === norm(p)); if (i < 0) return null;
    from = i;
  }
  const h = o.headings[from]!, next = o.headings.find((x, k) => k > from && x.level <= h.level), end = next ? next.line - 1 : o.lines.length - 1;
  return { start: h.line, startLoc: loc(h.line), endLoc: loc(end, o.lines[end]!.length) };
}

// round 4, phase 3 (decision 12): where a section is in a note's text (its marks): from the line its marker is drawn above
// to the line before the next section at its level or above (or the end); null when the note has no such section
export function sectionLines(text: string, marks: readonly Mark[], sid: string) {
  const k = marks.findIndex(m => m.id === sid); if (k < 0) return null;
  const m = marks[k]!, next = marks.slice(k + 1).find(x => x.level <= m.level), endPos = Math.max(m.pos, (next ? next.pos : text.length) - 1);
  const loc = (pos: number) => { const before = text.slice(0, pos), line = (before.match(/\n/g) ?? []).length; return { line, col: pos - (before.lastIndexOf('\n') + 1), offset: pos }; };
  const start = loc(m.pos), end = loc(Math.min(endPos, text.length));
  return { start: start.line, startLoc: start, endLoc: end };
}
