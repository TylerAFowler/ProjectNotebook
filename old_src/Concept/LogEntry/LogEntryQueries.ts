// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// LogEntry: answers about log entries (no changes). The bundle is mixed into the plugin (ProjectNotebook).
// ==== GROUP: Entries in a task's text ====
// What: split a task's working-copy text into its own text and its entries' texts, and join them
// Kind: Queries (pure)
// Why grouped: the entry marker format in one place (moved from Concept/Section.ts)
export interface LogText { id: string; text: string }
export function splitLog(text: string): { note: string; entries: LogText[] } {
  // a task's text with its log entries (a working copy's) split into the task's own text and the entries' texts, in
  // order; joinLog puts it back together
  const k = text.indexOf(ENTRY); if (k < 0) return { note: text, entries: [] };
  const entries: LogText[] = [];
  for (const part of text.slice(k + 1).split(ENTRY)) { const nl = part.indexOf('\n'); entries.push(nl < 0 ? { id: part, text: '' } : { id: part.slice(0, nl), text: part.slice(nl + 1) }); }
  return { note: text.slice(0, k), entries };
}
export const joinLog = (note: string, entries: readonly LogText[]) => note + entries.map(e => `${ENTRY}${e.id}\n${e.text}`).join('');
export const isEntry = (m: { entry?: boolean } | undefined): boolean => !!m?.entry;

// ==== END GROUP: Entries in a task's text ====

export const LogEntryQueries = {
  // ==== GROUP: A task's entries ====
  // What: its entries newest first; an entry's text as shown
  // Kind: Queries
  // Why grouped: what a task's Log lists
  logEntriesOf(task: string): string[] {
    // a task's entries, newest first (date, then created, then ID)
    const key = (x: string) => `${this.text(x, 'date') || ''}|${this.text(x, 'created') || ''}|${x}`;
    return this.store.sources('LogEntryOf', task).filter(x => this.exists(x)).sort((a, b) => key(b).localeCompare(key(a)));
  },
  logEntryText(id: string): string {
    // an entry's text as shown in its task's list: the last save of its open file while its text is modified there,
    // else the database's; section markers left out
    const s = this.store; let body: string | null = null;
    if (s.textPending.has(id) || s.fileTruth.has(id)) { const t = this.transactions.readText(s.pathOf(id)); if (t !== null) body = t.slice(frontMatterText(t).length); }
    if (body === null) body = plainOf(s.fromDatabase(id)?.body ?? '').text;
    return body.trim();
  },
  // ==== END GROUP: A task's entries ====
  // ==== GROUP: Log on a page ====
  // What: whether a page has a Log, whether an editor change concerns one, whether entries can be added, an entry's header, which task locks an entry
  // Kind: Queries
  // Why grouped: what the editor and Reading view ask before drawing the Log (moved from the plugin class)
  pageHasLog(path: string): boolean {
    // a task's page: its Log is drawn after its sections (in the editor and in Reading view)
    if (!path.endsWith('.' + PNOTE) || !this.workingCopies) return false;
    if (this.logPages.has(path)) return true;
    const yes = this.workingCopies.hasLog(idOfPath(path)); if (yes) this.logPages.add(path); return yes;
  },
  logRelated(path: string) { return this.pageHasLog(path) || (path.endsWith('.' + PNOTE) && this.nameOf(idOfPath(path)) === 'LogEntry'); },
  canAddEntry(path: string) { const id = idOfPath(path); return this.exists(id) && !this.archived(id); },
  entryInfo(id: string): EntryInfo {
    // an entry's header: its date, type and title (never in the text), and whether its region on its task's page is
    // read-only (its text has changes not saved yet in its own tab)
    return { date: this.text(id, 'date') || '', kind: this.text(id, 'kind') || '', title: this.titleOf(id), locked: this.workingCopies.ownTextModified(id) };
  },
  entryLockedBy(path: string): string | null {
    // an entry's own page while its text has changes on its task's page: read-only there; the task's title
    if (!path.endsWith('.' + PNOTE) || !this.workingCopies) return null;
    const id = idOfPath(path); if (this.nameOf(id) !== 'LogEntry') return null;
    const task = this.workingCopies.taskOfEntry(id);
    return task && this.workingCopies.regionModified(task, id) ? this.titleOf(task) : null;
  },
  // ==== END GROUP: Log on a page ====
} satisfies ThisType<ProjectNotebook>;
