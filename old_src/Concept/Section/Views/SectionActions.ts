// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Section: UI actions in a note's editor (moved from the plugin class). Mixed into the plugin (ProjectNotebook).
export const SectionActions = {
  // ==== GROUP: Section commands and menu ====
  // What: the editor that can take section commands; add, delete, the header's ⋯ menu; Reading views redrawn after a change
  // Kind: Views (UI action)
  // Why grouped: everything the user does to sections from the editor
  activeSectionEditor(): EditorView | null {
    // the active tab's editor when it edits a notebook note with sections (Live Preview or Source mode)
    const v = this.app.workspace.getActiveViewOfType(TitledView); if (!v?.file || v.getMode() !== 'source' || !this.workingCopies.sectioned(v.file.path)) return null;
    const cm = this.editorOfView(v); return cm && this.sectionMarkers.state(cm)?.ready ? cm : null;
  },
  addSection(cm: EditorView, name: string, sub: boolean) {
    const id = this.sectionMarkers.addSection(cm, name, sub);
    this.note('section-add', { id, name, sub });
    if (!id) new Notice(name.trim() ? 'Not added: no section above at the level before it.' : 'Not added: a section needs a name.');
    return id;
  },
  deleteSection(cm: EditorView, m: Mark) {
    const r = this.sectionMarkers.remove(cm, m.id); this.note('section-delete', { id: m.id, r });
    if (r === 'has-subsections') new Notice(`Not deleted: "${m.name}" has subsections. Delete them first.`);
    return r;
  },
  sectionMenu(cm: EditorView, m: Mark, e: MouseEvent) {
    // a section header's ⋯ menu in the editor: Rename, Add subsection, Delete
    const menu = new Menu();
    menu.addItem(i => i.setTitle('Rename').setIcon('pencil').onClick(() => new TextDialog(this, 'Rename section', m.name, v => { if (!this.sectionMarkers.rename(cm, m.id, v)) new Notice('Not renamed: a section needs a name.'); }).open()));
    menu.addItem(i => i.setTitle('Add subsection').setIcon('list-plus').onClick(() => new TextDialog(this, 'Add subsection', '', v => {
      const id = this.sectionMarkers.addSubsectionOf(cm, m.id, v); this.note('section-add', { id, name: v, sub: true, of: m.id });
      if (!id) new Notice(v.trim() ? 'Not added: sections nest six levels deep at most.' : 'Not added: a section needs a name.');
    }).open()));
    menu.addItem(i => i.setTitle('Delete').setIcon('trash-2').onClick(() => this.deleteSection(cm, m)));
    this.note('section-menu', { id: m.id });
    menu.showAtMouseEvent(e);
  },
  rerenderReading(path: string) {
    // Reading views of this file drawn again (a section renamed or removed changes no text): their headers redrawn from
    // the marks
    this.readingSections.redraw(path);
  },
  // ==== END GROUP: Section commands and menu ====
} satisfies ThisType<ProjectNotebook>;
