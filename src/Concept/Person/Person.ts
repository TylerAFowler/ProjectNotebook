// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// People: the people list (You first), people picked in forms, delete (archive instead by default).
// Its methods are mixed into the plugin (ProjectNotebook).
import { templateBody } from './Section';
import { Notice } from 'obsidian';
import { Transaction } from '../old_concepts/transactions/Transaction';
import { ask } from '../dialogs/AskDialog';
import type { PersonRef } from '../forms/types';
import type ProjectNotebook from '../ProjectNotebook';
import { escapeRegExp } from '../shared/util';

// round 4, phase 2: a section, not a `## Notes` line
export const PERSON_BODY = templateBody('', [['Notes', '']]); // round 5, phase 1: no pn-view block (decision 2)

export const PersonModel = {
  // ---------- create (one create function for every way in) ----------
  // people picked in a form: ids, or { name } for "+ New person" (made on save, in the same transaction)
  peopleIn(transaction: Transaction, list: (string | PersonRef | null | undefined)[] | null | undefined) { return (list || []).map(r => typeof r === 'string' ? r : r?.id ? r.id : r?.name ? (r.madeId || (r.madeId = transaction.create('Person', r.name, {}, PERSON_BODY))) : null).filter(Boolean) as string[]; },
  // ---------- lists of objects ----------
  // You first; archived people (archived replaces inactive) only when asked
  people(includeArchived = false): string[] { const y = this.you(); return [...(y ? [y] : []), ...this.byTitle(this.ofName('Person', includeArchived).filter(p => p !== y))]; },
  // ---------- people ----------
  // Archive instead (default) · Delete anyway · Back. Delete anyway: links to them become their plain name
  // (the plugin writes the name, not `<deleted>`: a bare <word> breaks Live Preview), their link notes go with them.
  async deletePerson(id: string) {
    if (this.isYou(id)) { new Notice('Not done: You cannot be deleted.'); return; }
    const name = this.titleOf(id);
    const a = await ask(this, `Delete ${name}?`, 'Their tasks, meetings and projects keep their other links.', [['archive', 'Archive instead', { cta: true }], ['delete', 'Delete anyway', { warning: true }], ['back', 'Back', { cancel: true }]]);
    if (!a || a === 'back') return;
    if (a === 'archive') return this.archive(id);
    const transaction = new Transaction(this, `Delete person: ${name}`);
    const fp = this.store.pathOf(id), re = new RegExp(`\\[\\[${escapeRegExp(id)}(?:#[^|\\]]*)?(?:\\|[^\\]]*)?\\]\\]`, 'g');
    transaction.detachAllLinkNotes(id, true);
    // the notes that link to them: files (Obsidian's index: resolved while the person has a file, unresolved while not),
    // and notes with no file (phase 5: closed working copies), whose text is in the database
    const holders = new Set<string>(), base = (p: string) => p.split('/').pop()!.replace(/\.(md|pnote)$/, '');
    for (const [src, targets] of Object.entries(this.app.metadataCache.resolvedLinks)) if (targets[fp] && src !== fp) holders.add(base(src));
    for (const [src, targets] of Object.entries(this.app.metadataCache.unresolvedLinks)) if (targets[id]) holders.add(base(src));
    // round 3, phase 5: open notes too (a .pnote is in neither of Obsidian's link lists, so an open note that linked the
    // person was missed): the database's text, and the open file's for a link typed and not committed yet
    for (const x of this.store.held.keys()) {
      if (x === id) continue;
      const f = this.fileOf(x), typed = f ? this.transactions.readText(f.path) ?? '' : '';
      if ((this.store.databaseText(x) ?? '').includes(`[[${id}`) || typed.includes(`[[${id}`)) holders.add(x);
    }
    for (const x of holders) {
      if (x === id || !this.store.exists(x) || transaction.changes.get(x)?.kind === 'trash') continue;
      transaction.maintain(x).editFrontMatter(x, m => { for (const k of Object.keys(m)) { const v = m[k]; if (typeof v === 'string') m[k] = v.replace(re, name); else if (Array.isArray(v)) m[k] = (v as unknown[]).map(y => typeof y === 'string' ? y.replace(re, name) : y); } });
      transaction.maintain(x).body(x, b => b.replace(re, name));
    }
    transaction.trash(id);
    const r = await this.runOrShow(transaction); if (!r?.ok) return;
    await this.refreshTrash(); this.choiceNotice(`Deleted ${name}.`, [['Undo', () => this.undoLast()]], 10000);
  },
} satisfies ThisType<ProjectNotebook>;
