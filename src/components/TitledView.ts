// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// =====================================================================================================
// Our note view: Obsidian's own note view with only the tab text changed, and (phase 5) a bar above the note while its
// file is a blocked working copy (its changes can't be saved to the notebook), with Discard changes
// =====================================================================================================
import { MarkdownView } from 'obsidian';
import type { View, TFile, WorkspaceLeaf, ViewStateResult } from 'obsidian';
import { titleText } from '../objects/propertyValues';
import type ProjectNotebook from '../ProjectNotebook';
import { VIEW } from '../shared/constants';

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
    const wants = () => this.file && plugin.frontMatter(this.file.basename)?.title != null && !plugin.isViewPage(this.file.basename) && this.getMode() !== 'preview';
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
    const fixed = () => this.file && (plugin.isViewPage(this.file.basename) || this.getMode() === 'preview');
    const MOVE = ['Tab', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End', 'Shift', 'Control', 'Alt', 'Meta'];
    this.containerEl.addEventListener('keydown', e => {
      if (!isTitleBox(e) || !fixed() || MOVE.includes(e.key) || ((e.ctrlKey || e.metaKey) && ['c', 'a'].includes(e.key.toLowerCase()))) return;
      e.preventDefault(); e.stopPropagation();
      if (e.key === 'Enter' || e.key === 'Escape') e.target.blur();
    }, true);
    for (const ev of ['beforeinput', 'paste', 'drop', 'cut']) this.containerEl.addEventListener(ev, e => { if (isTitleBox(e) && fixed()) { e.preventDefault(); e.stopPropagation(); } }, true);
    this.containerEl.addEventListener('blur', e => { if (!isTitleBox(e) || !fixed()) return; e.stopPropagation(); e.target.innerText = this.getDisplayText(); }, true);
  }
  async onLoadFile(file: TFile) { await super.onLoadFile(file); this.containerEl.toggleClass('pn-fixed-title', this.plugin.isViewPage(file.basename)); this.updateWorkingCopyBar(); }
  // Obsidian saves typing as the view lets go of the file, after the tab is already gone: the working copy is held until
  // that save is done, so its final import reads it
  async onUnloadFile(file: TFile) {
    this.wcBar?.remove(); this.wcBar = null;
    const wc = this.plugin.workingCopies; wc?.hold(file.path);
    try { await super.onUnloadFile(file); } finally { wc?.release(file.path); wc?.reconcile(); }
  }
  // the working copy's state: a bar while it is blocked (the database stays as it was; the app reads the note from the file)
  updateWorkingCopyBar() {
    const f = this.file, e = f ? this.plugin.workingCopies?.entries.get(f.path) : null;
    if (!f || !e || e.state !== 'blocked') { this.wcBar?.remove(); this.wcBar = null; return; }
    if (!this.wcBar) { this.wcBar = createDiv({ cls: 'pn-wc-bar' }); this.containerEl.insertBefore(this.wcBar, this.contentEl); }
    const bar = this.wcBar, inDb = this.plugin.workingCopies.inDatabase(f.basename);
    bar.empty();
    const d = bar.createDiv({ cls: 'pn-properr' });
    d.createEl('strong', { text: inDb ? 'Not saved to the notebook: ' : 'Not in the notebook yet: ' });
    d.appendText(e.problems.map(p => p.message.replace(/\.$/, '')).join('; ') + '.');
    d.createDiv({ cls: 'pn-sub', text: inDb ? 'The notebook keeps the last saved version. Until this note is fixed or its changes are discarded, Project Notebook shows what this file says.' : 'Fix it and it is added to the notebook; discarding moves this file to the trash.' });
    const row = d.createDiv({ cls: 'pn-btnrow' }), b = row.createEl('button', { text: 'Discard changes', cls: 'pn-tbtn pn-wc-discard' });
    b.onclick = () => { void this.plugin.workingCopies.discard(f.path); };
  }
  getViewType() { return VIEW; }
  getDisplayText() { const id = this.file?.basename; return id && this.plugin.frontMatter(id)?.title != null ? titleText(this.plugin.frontMatter(id).title, id) : super.getDisplayText(); }
  async setState(state: unknown, result: ViewStateResult) { const swap = !!(state as { pnSwap?: boolean } | null)?.pnSwap; await super.setState(state, result); if (swap && result) result.history = false; }
}
