// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Property values: typed readers (a value of the wrong type cannot be read) and property errors with their fixes (Open at line, Copy for help, conversions).
// Its methods are mixed into the plugin (ProjectNotebook).
import { MarkdownView, Notice } from 'obsidian';
import { Transaction } from '../old_concepts/transactions/Transaction';
import type ProjectNotebook from '../ProjectNotebook';
import { escapeRegExp } from '../shared/util';
import { shownValue, propErrorText, conversionFor, frontMatterText } from './propertyValues';

export const PropertiesModel = {
  // ==== GROUP: Typed readers ====
  // What: text, number, bad, shown, hasError
  // Kind: Queries
  // Why grouped: a value of the wrong type cannot be read: null, like not set
  text(id: string | null | undefined, k: string): string | null {
    // text-like properties (text, date, datetime, link): a string fits, anything else is not set or cannot be read. A
    // property in error in the note's file cannot be read either (the database keeps its last good value)
    if (this.store.isBad(id, k)) return null; const v = this.store.frontMatter(id)?.[k]; return typeof v === 'string' && v !== '' ? v : null;
  },
  number(id: string | null | undefined, k: string): number | null { if (this.store.isBad(id, k)) return null; const v = this.store.frontMatter(id)?.[k]; return typeof v === 'number' && Number.isFinite(v) ? v : null; },
  bad(id: string | null | undefined, k: string) { return this.store.isBad(id, k); },
  shown(id: string | null | undefined, k: string) {
    // a value as typed, for showing next to its error
    return shownValue(this.store.fileFrontMatter(id)?.[k]);
  },
  hasError(id: string | null | undefined) { return this.store.hasError(id); },
  // ==== END GROUP: Typed readers ====
  // ==== GROUP: Property errors and fixes ====
  // What: what is wrong, and the fixes: Open at line, Copy for help, conversions
  // Kind: Queries and Operations (UI fixes)
  // Why grouped: everything the red property-error bar offers
  propErrors(id: string): { text: string; prop: string | null; line: number | null; conv: { label: string; value: unknown } | null }[] {
    // one entry per error: the text after "Property error:", the property (none for broken YAML), its conversion
    const b = this.store.broken.get(id);
    if (b) return [{ text: `the properties can't be read.${b.line ? ` Line ${b.line}:` : ''} ${b.message}`, prop: null, line: b.line, conv: null }];
    return this.store.badProps(id).map(x => ({ text: propErrorText(x.prop, x.type, x.value), prop: x.prop, line: null, conv: conversionFor(x.type, x.value) }));
  },
  async propLine(id: string, prop: string | null): Promise<number> {
    // the line a property is on (the opening --- is line 1), from the note's text
    const b = this.store.broken.get(id); if (b?.line) return b.line;
    const f = this.fileOf(id); if (!f || !prop) return 1;
    const lines = frontMatterText(await this.app.vault.cachedRead(f)).split('\n'), i = lines.findIndex((l, n) => n > 0 && new RegExp(`^${escapeRegExp(prop)}\\s*:`).test(l));
    return i >= 0 ? i + 1 : 1;
  },
  async openAtLine(id: string, prop: string | null = null) {
    // the note in Editing view with the cursor on the line (public: the view's mode in its state, the editor's cursor)
    if (!this.fileOf(id) && !this.workingCopies.inDatabase(id)) return;
    const line = await this.propLine(id, prop), leaf = await this.workingCopies.open(id, false, { state: { mode: 'source' }, active: true });
    const v = leaf?.view; if (!(v instanceof MarkdownView)) return;
    const pos = { line: Math.max(0, line - 1), ch: 0 }; v.editor.setCursor(pos); v.editor.scrollIntoView({ from: pos, to: pos }, true); v.editor.focus();
    this.note('open-at-line', { id, prop, line });
  },
  async copyForHelp(id: string) {
    // the property block and the errors, for asking someone for help
    const f = this.fileOf(id); if (!f) return;
    const text = await this.app.vault.cachedRead(f), errs = this.propErrors(id).map(e => `- Property error: ${e.text}`).join('\n');
    const block = frontMatterText(text) || text.split('\n').slice(0, 15).join('\n');
    await navigator.clipboard.writeText(`Project Notebook: property error in ${f.path}\n${errs}\n\nThe properties as written:\n${block}`);
    new Notice('Copied the properties and the error.');
  },
  async convertProp(id: string, prop: string, value: unknown) {
    // a conversion button: the one write allowed over a value that cannot be read, because the person clicked it
    const transaction = new Transaction(this, `Convert ${prop}: ${this.titleOf(id)}`, { convert: true });
    transaction.setProp(id, prop, value);
    const r = await this.runOrShow(transaction); if (!r?.ok) return false;
    if (prop === 'title') await this.refreshViews(id, typeof value === 'string' ? value : null);
    return true;
  },
  // ==== END GROUP: Property errors and fixes ====
} satisfies ThisType<ProjectNotebook>;
