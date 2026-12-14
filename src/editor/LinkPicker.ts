// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Our own link list: a typed `[[` opens it instead of Obsidian's, in every editor.
import { SuggestModal, TFile, editorInfoField, prepareFuzzySearch, renderMatches } from 'obsidian';
import type { SearchMatches } from 'obsidian';
import { Prec } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import type ProjectNotebook from '../ProjectNotebook';
import { rank, recentItems, renderRow } from '../palettes/rank';
import type { FoundRow } from '../palettes/rank';
import { PNOTE } from '../shared/constants';
import { toArray } from '../shared/util';

// ==== GROUP: Pick type ====
// What: what the list offers: a note, a file, a section, a heading, a block
// Kind: Definition (type)
// Why grouped: one union
type Pick =
  | { kind: 'note'; id: string; row: FoundRow; score: number }
  | { kind: 'file'; file: TFile; label: string; alias: string | null; matches: SearchMatches | null; score: number }
  | { kind: 'section'; id: string; section: string; name: string; level: number; matches: SearchMatches | null }
  | { kind: 'heading'; id: string; heading: string; level: number; matches: SearchMatches | null }
  | { kind: 'block'; id: string; block: string; text: string; matches: SearchMatches | null };
// ==== END GROUP: Pick type ====

// ==== GROUP: Outline of a text ====
// What: the headings and blocks with an ID of a note's text
// Kind: Helpers (pure)
// Why grouped: used by the list for `Name#` / `Name^`
export function outline(text: string) {
  // the headings and the blocks with an ID of a note's text (properties left out)
  const lines = text.split('\n'), headings: { heading: string; level: number; line: number }[] = [], blocks: { block: string; text: string; line: number }[] = [];
  let i = 0, fence = false;
  if (lines[0] === '---') { for (i = 1; i < lines.length && lines[i] !== '---'; i++); i++; }
  for (; i < lines.length; i++) {
    const l = lines[i]!;
    if (/^\s*(```|~~~)/.test(l)) { fence = !fence; continue; }
    if (fence) continue;
    const h = l.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/); if (h) { headings.push({ heading: h[2]!, level: h[1]!.length, line: i }); continue; }
    const b = l.match(/^(.*?)\s+\^([A-Za-z0-9-]+)\s*$/); if (b) blocks.push({ block: b[2]!, text: b[1]!.replace(/^\s*([-*+]|\d+\.)\s+(\[.\]\s+)?/, ''), line: i });
  }
  return { headings, blocks, lines };
}
// ==== END GROUP: Outline of a text ====

// ==== GROUP: The `[[` catcher ====
// What: the CodeMirror input handler that opens our list
// Kind: Editor extension
// Why grouped: one handler
export function linkCatcher(plugin: ProjectNotebook) {
  // a CodeMirror input handler (public: registerEditorExtension) sees the second `[` before Obsidian does, takes the
  // first `[` (and the `]` bracket pairing added) out and opens the list; `![[` (embeds) is left to Obsidian
  return Prec.high(EditorView.inputHandler.of((view, from, to, text) => {
    if (text !== '[' || from !== to || from < 1) return false;
    const doc = view.state.doc;
    if (doc.sliceString(from - 1, from) !== '[') return false;
    const before = from >= 2 ? doc.sliceString(from - 2, from - 1) : '';
    if (before === '!' || before === '[') return false; // an embed, or a third bracket: Obsidian's
    const autoClose = doc.sliceString(from, from + 1) === ']';
    const source = view.state.field(editorInfoField, false)?.file?.path ?? '';
    view.dispatch({ changes: { from: from - 1, to: autoClose ? from + 1 : from, insert: '' }, selection: { anchor: from - 1 } });
    plugin.note('link-list', { source });
    new LinkPicker(plugin, view, from - 1, autoClose, source).open();
    return true;
  }));
}
// ==== END GROUP: The `[[` catcher ====

// ==== GROUP: Link list ====
// What: the list: notes from the database then other files; `Name#` / `Name^` sections, headings and blocks; the link written; Escape puts the typing back
// Kind: Views (palette)
// Why grouped: one SuggestModal
export class LinkPicker extends SuggestModal<Pick> {
  // the notebook's notes from the database (closed ones too; titles and aliases), then every other file of the vault. A
  // notebook note is linked by ID only, `[[ID.pnote]]` (its title is drawn); any other file as Obsidian's own list
  // would write it (generateMarkdownLink). `Name#` / `Name^` (no name: the note typed in): for a notebook note its
  // sections first (as the plugin has them now), then heading lines and blocks with an ID read from its text; a section
  // chosen is linked by ID only, `[[ID.pnote#^<section ID>]]`. For any other file the text goes back into the note and
  // Obsidian's own list takes over. Escape (or a click outside): `[[` and what was typed go back, as typed
  plugin: ProjectNotebook; view: EditorView; at: number; autoClose: boolean; source: string; done = false;
  constructor(plugin: ProjectNotebook, view: EditorView, at: number, autoClose: boolean, source: string) {
    super(plugin.app); this.plugin = plugin; this.view = view; this.at = at; this.autoClose = autoClose; this.source = source;
    this.setPlaceholder('Link to a note or file (# sections and headings, ^ blocks)');
    this.setInstructions([{ command: '↵', purpose: 'insert link' }, { command: '#', purpose: 'sections' }, { command: '^', purpose: 'blocks' }, { command: 'esc', purpose: "type [[ for Obsidian's list" }]);
    this.inputEl.addEventListener('input', () => this.handBackIfFile());
    this.modalEl.addClass('pn-link-list');
  }
  target(name: string): Pick | null {
    // the note or file the text before # or ^ names: the first match, as Obsidian's list takes the typed name; no name
    // (`#…` right after [[): the note the link is typed in
    if (!name.trim()) { const f = this.app.vault.getAbstractFileByPath(this.source); if (!(f instanceof TFile)) return null; return this.isNotebookFile(f) ? { kind: 'note', id: f.basename, row: { id: f.basename, proj: null }, score: 0 } : { kind: 'file', file: f, label: f.basename, alias: null, matches: null, score: 0 }; }
    return this.items(name).find(p => p.kind === 'note' || p.kind === 'file') ?? null;
  }
  split(q: string) { const m = q.match(/^([^#^]*)(#\^?|\^)(.*)$/); return m ? { name: m[1]!, mark: m[2]!, rest: m[3]! } : null; }
  noteText(id: string) { const f = this.plugin.store.file(id); return (f ? this.plugin.transactions.readText(f.path) : null) ?? this.plugin.store.databaseText(id) ?? ''; }
  items(q: string): Pick[] {
    const plugin = this.plugin, wc = plugin.workingCopies, t = q.trim(), out: Pick[] = [];
    if (!t) {
      for (const r of recentItems(plugin, null, true)) if (wc.inDatabase(r.id)) out.push({ kind: 'note', id: r.id, row: r, score: 0 });
      for (const p of this.app.workspace.getLastOpenFiles()) { const f = this.app.vault.getAbstractFileByPath(p); if (f instanceof TFile && !this.isNotebookFile(f)) out.push({ kind: 'file', file: f, label: this.labelOf(f), alias: null, matches: null, score: 0 }); }
      return out.slice(0, 30);
    }
    for (const r of rank(plugin, t, null, true)) if (wc.inDatabase(r.id)) out.push({ kind: 'note', id: r.id, row: r, score: r.score ?? 0 });
    const fz = prepareFuzzySearch(t);
    for (const f of this.app.vault.getFiles()) {
      if (this.isNotebookFile(f)) continue;
      const label = this.labelOf(f), aliases = f.extension === 'md' ? toArray(this.app.metadataCache.getFileCache(f)?.frontmatter?.aliases).map(String) : [];
      let best: { score: number; matches: SearchMatches } | null = null, on: string | null = null;
      for (const s of [label, f.basename, f.path, ...aliases]) { const r = fz(s); if (r && (!best || r.score > best.score)) { best = r; on = s; } }
      if (!best || on === null) continue;
      out.push({ kind: 'file', file: f, label, alias: aliases.includes(on) && on !== label && on !== f.basename ? on : null, matches: on === label ? best.matches : null, score: best.score });
    }
    // the notebook's notes first (in the Navigation palette's order), then files by how well they match
    const files = out.filter(p => p.kind === 'file').sort((a, b) => (b as { score: number }).score - (a as { score: number }).score);
    return [...out.filter(p => p.kind === 'note'), ...files].slice(0, 50);
  }
  isNotebookFile(f: TFile) {
    // a .pnote of a note the database holds is listed once, as that note
    return f.extension === PNOTE && this.plugin.workingCopies.inDatabase(f.basename);
  }
  labelOf(f: TFile) {
    // a Markdown note named by an ID (the plugin's pages, types outside the prototype) by its title, other files by
    // name
    if (f.extension !== 'md') return f.name; const t: unknown = this.app.metadataCache.getFileCache(f)?.frontmatter?.title; return typeof t === 'string' && t.trim() && (this.plugin.isOurs(f.basename) || this.plugin.store.schema.idRe.test(f.basename)) ? t : f.basename;
  }
  getSuggestions(q: string): Pick[] {
    const sp = this.split(q); if (!sp) return this.items(q);
    const tg = this.target(sp.name);
    if (!tg || tg.kind !== 'note') return [];
    const o = outline(this.noteText(tg.id)), fz = sp.rest.trim() ? prepareFuzzySearch(sp.rest.trim()) : null;
    if (sp.mark === '#') {
      const secs = this.plugin.sectionsNow(tg.id).map(x => ({ x, r: fz ? fz(x.name) : null })).filter(y => !fz || y.r).map(y => ({ kind: 'section' as const, id: tg.id, section: y.x.id, name: y.x.name, level: y.x.level, matches: y.r?.matches ?? null }));
      return [...secs, ...o.headings.map(h => ({ h, r: fz ? fz(h.heading) : null })).filter(x => !fz || x.r).map(x => ({ kind: 'heading' as const, id: tg.id, heading: x.h.heading, level: x.h.level, matches: x.r?.matches ?? null }))];
    }
    return o.blocks.map(b => ({ b, r: fz ? fz(b.text + ' ' + b.block) : null })).filter(x => !fz || x.r).map(x => ({ kind: 'block' as const, id: tg.id, block: x.b.block, text: x.b.text, matches: null }));
  }
  renderSuggestion(p: Pick, el: HTMLElement) {
    if (p.kind === 'note') { renderRow(this.plugin, p.row, el); return; }
    if (p.kind === 'file') {
      renderMatches(el.createDiv({ cls: 'pn-jb-title' }), p.label, p.matches);
      el.createDiv({ cls: 'pn-jb-sub', text: [p.alias ? `alias of ${p.file.basename}` : null, p.file.parent && !p.file.parent.isRoot() ? p.file.parent.path : null, p.file.extension !== 'md' ? p.file.extension.toUpperCase() : null].filter(Boolean).join(' · ') || 'file' });
      return;
    }
    if (p.kind === 'section') { const d = el.createDiv({ cls: 'pn-jb-title' }); renderMatches(d, p.name, p.matches); el.createDiv({ cls: 'pn-jb-sub', text: `Section${p.level > 1 ? `, level ${p.level}` : ''} · ${this.plugin.titleOf(p.id)}` }); return; }
    if (p.kind === 'heading') { const d = el.createDiv({ cls: 'pn-jb-title' }); renderMatches(d, p.heading, p.matches); el.createDiv({ cls: 'pn-jb-sub', text: `H${p.level} · ${this.plugin.titleOf(p.id)}` }); return; }
    el.createDiv({ cls: 'pn-jb-title', text: p.text || p.block }); el.createDiv({ cls: 'pn-jb-sub', text: `^${p.block} · ${this.plugin.titleOf(p.id)}` });
  }
  linkFor(p: Pick): string {
    if (p.kind === 'note') return `[[${p.id}.${PNOTE}]]`;
    if (p.kind === 'section') return `[[${p.id}.${PNOTE}#^${p.section}]]`;
    if (p.kind === 'heading') return `[[${p.id}.${PNOTE}#${p.heading}]]`;
    if (p.kind === 'block') return `[[${p.id}.${PNOTE}#^${p.block}]]`;
    return this.app.fileManager.generateMarkdownLink(p.file, this.source, '', p.alias ?? (p.file.extension === 'md' ? p.file.basename : undefined));
  }
  put(text: string, cursor = text.length) {
    // the text goes in where the [[ was; the editor gets the focus back
    const v = this.view, at = Math.min(this.at, v.state.doc.length);
    // not marked as typing: Obsidian's list opens only on typing, so nothing opens until the next key
    v.dispatch({ changes: { from: at, to: at, insert: text }, selection: { anchor: at + cursor } });
    v.focus();
  }
  selectSuggestion(p: Pick, evt: MouseEvent | KeyboardEvent) { this.done = true; super.selectSuggestion(p, evt); }
  onChooseSuggestion(p: Pick) { const l = this.linkFor(p); this.plugin.note('link-inserted', { link: l }); this.put(l); }
  handBackIfFile() {
    // Name# or Name^ on a file that is not a notebook note: Obsidian's own list answers headings and blocks
    if (this.done) return;
    const sp = this.split(this.inputEl.value); if (!sp) return;
    const tg = this.target(sp.name); if (!tg || tg.kind !== 'file') return;
    const mark = sp.mark === '^' ? '#^' : sp.mark, path = sp.name.trim() ? this.app.metadataCache.fileToLinktext(tg.file, this.source, true) : '';
    const head = `[[${path}`, typed = mark + sp.rest;
    this.done = true; this.close();
    this.put(head + (this.autoClose ? ']]' : ''), head.length);
    // what was typed after the name goes in as typing, so Obsidian's list opens at once (it opens on typing only; if it
    // does not, the next key opens it)
    const v = this.view, at = v.state.selection.main.head;
    v.dispatch({ changes: { from: at, to: at, insert: typed }, selection: { anchor: at + typed.length }, userEvent: 'input.type' });
    this.plugin.note('link-handed-back', { text: head + typed });
  }
  onClose() {
    super.onClose();
    if (this.done) return;
    // Escape or a click outside: what was typed goes back
    const head = '[[' + this.inputEl.value; this.done = true;
    this.put(head + (this.autoClose ? ']]' : ''), head.length);
    this.plugin.note('link-list-escaped', { text: head });
  }
}
// ==== END GROUP: Link list ====
