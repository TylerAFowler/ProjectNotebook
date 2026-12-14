// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// LogEntry: UI actions on a task's Log in the editor (moved from the plugin class). Mixed into the plugin (ProjectNotebook).
export const LogEntryActions = {
  // ==== GROUP: Entry menu, add, focus, refresh ====
  // What: an entry header's ⋯ menu; "+ Add progress note"; the cursor into a new entry; the Logs redrawn after typing
  // Kind: Views (UI action)
  // Why grouped: what the user does to entries on a task's page
  entryMenu(_cm: EditorView, id: string, e: MouseEvent) {
    // an entry header's ⋯ in the editor: Open, Edit details, Delete
    const menu = new Menu();
    menu.addItem(i => i.setTitle('Open').setIcon('external-link').onClick(() => { void this.openId(id); }));
    if (!this.archived(id)) menu.addItem(i => i.setTitle('Edit details').setIcon('pencil').onClick(() => this.openEdit(id)));
    menu.addItem(i => i.setTitle('Delete').setIcon('trash-2').onClick(() => { void this.deleteAny(id); }));
    this.note('entry-menu', { id });
    menu.showAtMouseEvent(e);
  },
  addEntryFromPage(cm: EditorView) {
    // "+ Add progress note" under the Log header: the form; the new entry's region (drawn at the top of the Log once
    // the transaction has written it into this editor) gets the cursor at the end of its text
    const path = this.sectionMarkers.pathOf(cm), task = path ? idOfPath(path) : null; if (!task || !this.exists(task)) return;
    this.note('entry-add-open', { task });
    new LogForm(this, task, null, id => this.focusEntry(cm, id)).open();
  },
  focusEntry(cm: EditorView, id: string) {
    const go = (n: number) => {
      const st = this.sectionMarkers.state(cm), r = st?.ready ? SectionMarkers.regionOf(st.marks, id, cm.state.doc.length) : null;
      if (!r) { if (n < 20) window.setTimeout(() => go(n + 1), 50); else this.note('entry-focus', { id, found: false }); return; }
      const text = cm.state.doc.sliceString(r.from, r.to), at = r.from + text.replace(/\n+$/, '').length;
      cm.dispatch({ selection: { anchor: at }, scrollIntoView: true, effects: [foldSection.of({ id, fold: false }), foldSection.of({ id: LOG_ID, fold: false })] }); cm.focus();
      this.note('entry-focus', { id, found: true, at });
    };
    go(0);
  },
  scheduleLogRefresh() {
    // typing in a notebook editor: an entry's read-only state in its other place follows, once per burst
    if (this.logRefreshT !== null) return; this.logRefreshT = window.setTimeout(() => { this.logRefreshT = null; this.refreshLogs(); }, 0);
  },
  refreshLogs() { this.sectionMarkers?.refreshLogs(); this.readingSections?.redrawLogs(); },
  // ==== END GROUP: Entry menu, add, focus, refresh ====
} satisfies ThisType<ProjectNotebook>;
