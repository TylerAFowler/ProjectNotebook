// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Titles: one function for every way a title changes, and the repeated-titles groups.
// Its methods are mixed into the plugin (ProjectNotebook).
import { Notice } from 'obsidian';
import { Transaction } from '../concepts/transactions/Transaction';
import type ProjectNotebook from '../ProjectNotebook';
import { toArray, normalizeText } from '../shared/util';

export const TitlesModel = {
  // ---------- titles (one function for every way a title changes) ----------
  aliasesAfter(al: unknown, old: string, t: string) { const a = toArray(al).map(String); const i = a.indexOf(old); if (i >= 0) a[i] = t; else if (!a.includes(t)) a.push(t); return a.filter((x, j) => a.indexOf(x) === j); },
  // inside a transaction: the title, aliases and the `# heading` while it still matches. Links elsewhere are a bare
  // [[ID]] and draw the title, so nothing else is written.
  // (the default for `old` is set in the body: TypeScript cannot type `this` in a mixed-in method's default parameter)
  retitleIn(transaction: Transaction, id: string, t: string, old?: string, titleDone = false) {
    if (old === undefined) old = this.titleOf(id);
    t = String(t ?? '').replace(/\s+/g, ' ').trim(); if (!t || t === old) return false;
    if (!titleDone) transaction.set(id, 'title', t);
    transaction.editFrontMatter(id, m => { m.aliases = this.aliasesAfter(m.aliases, old, t); });
    transaction.body(id, b => b.replace(/^# (.*)$/m, (all: string, h: string) => h.trim() === old ? `# ${t}` : all));
    const c = transaction.changes.get(id); if (c) c.newTitle = t;
    return true;
  },
  async changeTitle(id: string, t: string): Promise<boolean> {
    if (this.isViewPage(id)) { new Notice(`Not changed: ${this.titleOf(id)} is a view, its title is fixed.`); return false; }
    const old = this.titleOf(id); t = String(t ?? '').replace(/\s+/g, ' ').trim();
    if (!t || t === old) return false;
    const transaction = new Transaction(this, `Title: ${old} → ${t}`);
    this.retitleIn(transaction, id, t, old);
    this.titles.set(id, t);
    const r = await this.runOrShow(transaction); if (!r?.ok) { this.titles.set(id, old); return false; }
    await this.refreshViews(id, t);
    return true;
  },
  // a title changed outside our forms (Obsidian's File properties pane, another device): the rest follows
  async afterOutsideTitle(id: string, old: string, t: string) {
    const transaction = new Transaction(this, `Title: ${old} → ${t}`, { raw: true, pending: true });
    this.retitleIn(transaction, id, t, old, true);
    await this.runOrShow(transaction);
    await this.refreshViews(id, t);
  },
  titleGroups(): Map<string, string[]> {
    return this.store.memo('titleGroups', '', () => {
      const r = this.rules.byId('E-unique-title'), names = new Set(r?.definition.objects || []), m = new Map<string, string[]>();
      for (const id of this.store.ids()) { const n = this.store.nameOf(id), t = this.text(id, 'title'); if (!names.has(n as string) || this.archived(id) || this.bad(id, 'title') || this.store.broken.has(id)) continue; const k = `${n}|${normalizeText(t)}`; if (!m.has(k)) m.set(k, []); m.get(k)!.push(id); }
      return m;
    });
  },
} satisfies ThisType<ProjectNotebook>;
