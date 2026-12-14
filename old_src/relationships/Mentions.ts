// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Mentions: the links in notebook notes' text, and links to sections. Its methods are mixed into the plugin (ProjectNotebook).
import { MarkdownView } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import { mentionsOfText } from '../database/LinkIndex';
import type { Mention } from '../database/LinkIndex';
import { parseBody, plainOf, sectionOfSubpath } from '../Concept/Section';
import { frontMatterText } from '../Concept/propertyValues';
import { redrawLivePreviewTitles } from '../editor/livePreview';

// ==== GROUP: Types ====
// What: a section as the plugin has it now
// Kind: Definition (type)
// Why grouped: one local type
export interface SectionNow { id: string; level: number; name: string }
// ==== END GROUP: Types ====

export const MentionsModel = {
  // the design's Mentions relationship (a note's text mentioning another note, read-only): Obsidian's index keeps it
  // for Markdown notes, the link index (database/LinkIndex.ts) for notebook notes. A note whose text is modified in its
  // open file (typing not committed yet), or whose copy is blocked, is read from that file; every other note from the
  // link index. A section link names its section by ID only (`[[<note>.pnote#^<section ID>]]`); its words are drawn
  // from the note's title and the section's name now, so a rename changes what is drawn and no file. A section that is
  // not there draws as broken
  // ==== GROUP: Reading links ====
  // What: a note's links from its open file or the index; the links in a note, to an object, everywhere
  // Kind: Queries (relationship: Mentions)
  // Why grouped: every read of Mentions
  mentionsInFile(id: string): Mention[] | null {
    // a note whose links are read from its open file now (its text modified there, or its copy blocked); null: from the
    // index
    const wc = this.workingCopies, store = this.store;
    if (!(store.textPending.has(id) || store.fileTruth.has(id)) || !wc.inDatabase(id)) return null;
    const e = wc.entryOf(id); if (!e || e.state === 'outside') return null;
    const t = wc.markedText(e.path); if (t === null) return null;
    // a task's open file also holds its log entries' texts: those are the entries' links, not the task's
    const b = parseBody(t.slice(frontMatterText(t).length));
    return mentionsOfText(id, b.text, b.sections, x => this.schema.idRe.test(x));
  },
  mentionsFrom(id: string): Mention[] {
    // the links in a note's text
    return this.mentionsInFile(id) ?? this.transactions.links.from(id);
  },
  mentionsOf(object: string, section?: string | null): Mention[] {
    // the links to an object (and, given, to one of its sections: a section ID, or null for links to the note itself)
    const fromFile = new Map<string, Mention[]>();
    for (const id of new Set([...this.store.textPending, ...this.store.fileTruth])) { const m = this.mentionsInFile(id); if (m) fromFile.set(id, m); }
    const hit = (m: Mention) => m.object === object && (section === undefined || m.objectSection === section);
    return [...this.transactions.links.to(object, section).filter(m => !fromFile.has(m.note)), ...[...fromFile.values()].flat().filter(hit)];
  },
  allMentions(): Mention[] {
    // every link in notebook notes' text, as read now
    const fromFile = new Map<string, Mention[]>();
    for (const id of new Set([...this.store.textPending, ...this.store.fileTruth])) { const m = this.mentionsInFile(id); if (m) fromFile.set(id, m); }
    return [...this.transactions.links.all().filter(m => !fromFile.has(m.note)), ...[...fromFile.values()].flat()];
  },
  // ==== END GROUP: Reading links ====
  // ==== GROUP: Section names and link words ====
  // What: a note's sections now, a section's name, the words drawn for a link, redrawing section links
  // Kind: Queries and Views (links to sections)
  // Why grouped: how links to sections are drawn
  sectionsNow(note: string): SectionNow[] {
    // a note's sections as the plugin has them now: an open editor's marks (typing and our UI not saved yet), else its
    // open file's (a working copy the plugin knows the marks of), else the database's
    const f = this.store.file(note), wc = this.workingCopies;
    if (f) {
      for (const v of this.sectionMarkers.viewsOf(f.path)) { const st = this.sectionMarkers.state(v); if (st?.ready) return st.marks.filter(m => !m.entry).map(m => ({ id: m.id, level: m.level, name: m.name })); }
      const e = wc.entries.get(f.path);
      if (e && e.state !== 'outside') { const t = wc.markedText(f.path); if (t !== null) return plainOf(t).marks.filter(m => !m.entry).map(m => ({ id: m.id, level: m.level, name: m.name })); }
    }
    return this.database?.sectionsOf(note).map(r => ({ id: r.id, level: r.level, name: r.name })) ?? [];
  },
  sectionName(note: string, section: string): string | null { return this.sectionsNow(note).find(s => s.id === section)?.name ?? null; },
  linkWords(id: string, sub: string): { text: string; broken: boolean } {
    // the words drawn for a link to a notebook note with this subpath ('' or '#…'): the title, and for a section link
    // the section's name now (broken: the note has no such section)
    const t = this.titleOf(id); if (!sub || sub === '#') return { text: t, broken: false };
    const sid = sectionOfSubpath(id, sub);
    if (!sid) return { text: `${t} › ${sub.replace(/^#/, '')}`, broken: false };
    const n = this.sectionName(id, sid);
    return n === null ? { text: `${t} › section not found`, broken: true } : { text: `${t} › ${n}`, broken: false };
  },
  redrawSectionLinks() {
    // a section renamed, removed or back: what draws links to sections is drawn again (Live Preview and Source mode
    // widgets; Reading views that show a section link)
    redrawLivePreviewTitles();
    this.app.workspace.iterateAllLeaves(l => { const v = l.view; if (v instanceof MarkdownView && v.getMode() === 'preview' && v.previewMode.containerEl.querySelector('a.internal-link[data-href*="#^"]')) v.previewMode.rerender(true); });
    this.note('section-links-redrawn');
  },
  // ==== END GROUP: Section names and link words ====
} satisfies ThisType<ProjectNotebook>;
