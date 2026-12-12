// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// =====================================================================================================
// A view's page (round 3, decision 2): the view of `.pnview` files (registerExtensions), one file per view at the vault
// root (`Home.pnview` …, PAGES). The file is only the view's address: its text is never read, and the view is drawn by
// code from its key (the file's path), the same drawing as round 2's ```pn-page``` block (Block, Index). A public
// FileView: the tab shows the view's name, the file can be linked (`[[Home.pnview]]`) and opened by Obsidian itself.
// =====================================================================================================
import { FileView } from 'obsidian';
import type { TFile, WorkspaceLeaf } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import { PAGE_VIEW, PAGES, PNVIEW } from '../shared/constants';
import { Block } from '../views/Block';

export class PageView extends FileView {
  declare plugin: ProjectNotebook; declare block: Block | null;
  constructor(leaf: WorkspaceLeaf, plugin: ProjectNotebook) { super(leaf); this.plugin = plugin; this.block = null; }
  getViewType() { return PAGE_VIEW; }
  canAcceptExtension(extension: string) { return extension === PNVIEW; }
  // the view this file is the address of (null: a .pnview that is not one of the plugin's views)
  page() { const f = this.file; return f ? PAGES.find(p => p.file === f.path) ?? null : null; }
  getDisplayText() { return this.page()?.title ?? this.file?.basename ?? 'Project Notebook'; }
  getIcon() { return this.page()?.key === 'home' ? 'home' : 'layout-list'; }
  async onLoadFile(file: TFile) {
    await super.onLoadFile(file);
    this.draw();
  }
  async onUnloadFile(file: TFile) {
    this.clear();
    await super.onUnloadFile(file);
  }
  async onRename(file: TFile) { await super.onRename(file); this.draw(); }
  clear() { if (this.block) { this.removeChild(this.block); this.block = null; } this.contentEl.empty(); }
  // drawn as Obsidian draws a note in Reading view (its classes give the same fonts, tables and links as round 2's pages)
  draw() {
    this.clear();
    const f = this.file; if (!f) return;
    const host = this.contentEl.createDiv({ cls: 'markdown-reading-view pn-page-view' }).createDiv({ cls: 'markdown-preview-view markdown-rendered' });
    const sizer = host.createDiv({ cls: 'markdown-preview-sizer markdown-preview-section' });
    const p = this.page();
    sizer.createDiv({ cls: 'inline-title pn-page-title', text: this.getDisplayText() });
    if (!p) { sizer.createDiv({ cls: 'pn-sub', text: `${f.name} is not one of Project Notebook's views.` }); return; }
    this.block = this.addChild(new Block(this.plugin, sizer.createDiv(), f.path, 'page', {}));
  }
}
