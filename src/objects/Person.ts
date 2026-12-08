// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// People: the people list (You first), people picked in forms, delete (archive instead by default).
// Its methods are mixed into the plugin (ProjectNotebook).
import { Notice, TFile } from 'obsidian';
import { Transaction } from '../concepts/transactions/Transaction';
import { ask } from '../dialogs/AskDialog';
import type { PersonRef } from '../forms/types';
import type ProjectNotebook from '../ProjectNotebook';
import { escapeRegExp } from '../shared/util';

export const PERSON_BODY = '```pn-view\n```\n\n## Notes\n';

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
    const f = this.fileOf(id), re = new RegExp(`\\[\\[${escapeRegExp(id)}(?:#[^|\\]]*)?(?:\\|[^\\]]*)?\\]\\]`, 'g');
    transaction.detachAllLinkNotes(id, true);
    for (const [src, targets] of Object.entries(this.app.metadataCache.resolvedLinks)) {
      if (!targets[f!.path] || src === f!.path) continue;
      const sf = this.app.vault.getAbstractFileByPath(src); if (!(sf instanceof TFile)) continue;
      if (transaction.changes.get(sf.basename)?.kind === 'trash') continue;
      transaction.maintain(sf.basename).editFrontMatter(sf.basename, m => { for (const k of Object.keys(m)) { const v = m[k]; if (typeof v === 'string') m[k] = v.replace(re, name); else if (Array.isArray(v)) m[k] = (v as unknown[]).map(x => typeof x === 'string' ? x.replace(re, name) : x); } });
      transaction.maintain(sf.basename).body(sf.basename, b => b.replace(re, name));
    }
    transaction.trash(id);
    const r = await this.runOrShow(transaction); if (!r?.ok) return;
    await this.refreshTrash(); this.choiceNotice(`Deleted ${name}.`, [['Undo', () => this.undoLast()]], 10000);
  },
} satisfies ThisType<ProjectNotebook>;
