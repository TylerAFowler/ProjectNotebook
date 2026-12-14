// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// =====================================================================================================
// Sections (SQLite prototype round 4, decisions 5-7): a note's text is the note's own text (an attribute of the note)
// and its sections. A section is an object (`Section`: name, level, order, text; its parent the note or a section),
// composition, ordered; level = nesting (a level n section sits under the nearest section of level n - 1 above it).
// Its name is NOT in the note's file: the file holds only text (the note's own text, then each section's text, in order),
// and the plugin draws a read-only marker where each section starts (editor/sectionMarkers.ts), at positions it keeps
// for that file's text (WorkingCopies). Nothing is guessed from the text: a section is known by its ID.
// Inside the plugin a note's whole text is one string (the database's text, a commit's text, a history step's text):
// the file's text with one marker line in front of each section's text, `MARK id SEP level SEP name \n`. MARK and SEP are
// Unicode noncharacters (never typed; the editor refuses them in typed or pasted text), so a marker line can never be
// typed. An empty ID is a section no row has yet (a new note's template, a new Log): the rows give it one.
// `scanLines` (round 3: which lines Obsidian's own index calls headings and code) stays for two things that read typed
// text as Obsidian does: the `#` shortcut (a heading typed in the text becomes a section, not inside code) and the
// links in a note's text (round 4, phase 3: read from the text into the link index, database/LinkIndex.ts). Plain code:
// no Obsidian calls.
// Round 5, phase 3 (decision 3; #322): a task's log entries are edited in place on its page, after its sections. The
// task's working copy (its file while a tab shows it) holds each entry's text after the task's own text, newest first,
// each one after a line break of its own (the separator: not part of any text, so the texts are kept exactly). Inside
// the plugin such a text carries an entry marker `ENTRY id \n` where the file has that separator; the marks of the file
// say where each entry's text starts (`entry: true`). Entries have no sections (#327). Only the working copies' code
// (concepts/WorkingCopies.ts, concepts/Pieces.ts) ever sees a text with entries: the task's own rows never do.
// =====================================================================================================

export const MARK = '\uFDD0', SEP = '\uFDD1', ENTRY = '\uFDD2';
// a section as a note's text holds it (id null: new, no row yet)
export interface Section { id: string | null; level: number; name: string; text: string }
// a note's text below its properties: its own text and its sections, in order
export interface NoteBody { text: string; sections: Section[] }
// a section as the `sections` table holds it (parent null: the note itself)
export interface SectionRow { id: string; note: string; parent: string | null; ord: number; level: number; name: string; text: string }
// where a section starts in a file's text (the plain text, no marker lines): its marker's position. Round 5, phase 3: a
// log entry's text in its task's working copy (`entry`: level 0, no name; `pos` right after its separator line break)
export interface Mark { id: string; level: number; name: string; pos: number; entry?: true }

// a name as a marker holds it: one line, no MARK / SEP, spaces trimmed
export const cleanName = (n: string) => n.replace(/[\uFDD0\uFDD1\uFDD2\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
export const markLine = (s: Pick<Section, 'id' | 'level' | 'name'>) => `${MARK}${s.id ?? ''}${SEP}${s.level}${SEP}${cleanName(s.name)}\n`;
const MARK_RE = /\uFDD0([^\uFDD0\uFDD1\n]*)\uFDD1([1-6])\uFDD1([^\uFDD0\uFDD1\n]*)\n/g;
export const hasMarkChars = (t: string) => /[\uFDD0\uFDD1\uFDD2]/.test(t);
// round 5, phase 3: a task's text with its log entries (a working copy's) split into the task's own text and the
// entries' texts (in order), and joined again
export interface LogText { id: string; text: string }
export function splitLog(text: string): { note: string; entries: LogText[] } {
  const k = text.indexOf(ENTRY); if (k < 0) return { note: text, entries: [] };
  const entries: LogText[] = [];
  for (const part of text.slice(k + 1).split(ENTRY)) { const nl = part.indexOf('\n'); entries.push(nl < 0 ? { id: part, text: '' } : { id: part.slice(0, nl), text: part.slice(nl + 1) }); }
  return { note: text.slice(0, k), entries };
}
export const joinLog = (note: string, entries: readonly LogText[]) => note + entries.map(e => `${ENTRY}${e.id}\n${e.text}`).join('');
export const isEntry = (m: { entry?: boolean } | undefined): boolean => !!m?.entry;

// a note's body (the text below its properties, with marker lines) as its own text and sections
export function parseBody(full: string): NoteBody {
  // (a working copy's log entries are never a note's sections: a text that still holds them is read without them)
  const body = splitLog(full).note;
  const out: NoteBody = { text: '', sections: [] }; let at = 0, cur: Section | null = null;
  for (const m of body.matchAll(MARK_RE)) {
    const piece = body.slice(at, m.index); if (cur) cur.text = piece; else out.text = piece;
    cur = { id: m[1] || null, level: Number(m[2]), name: m[3]!, text: '' }; out.sections.push(cur);
    at = m.index + m[0].length;
  }
  if (cur) cur.text = body.slice(at); else out.text = body.slice(at);
  return out;
}
// a body from its own text and sections
export const bodyOf = (b: NoteBody) => b.text + b.sections.map(s => markLine(s) + s.text).join('');
// the body as Markdown (export, the search cache): each section as a heading of its level, then its text
export const markdownOf = (b: NoteBody) => b.text + b.sections.map(s => `${'#'.repeat(s.level)} ${s.name}\n${s.text}`).join('');
// each section's parent: the nearest section above it one level up; null = the note (level 1, or no such section)
export function parentsOf(sections: readonly Pick<Section, 'id' | 'level'>[]): (string | null)[] {
  return sections.map((s, i) => { for (let j = i - 1; j >= 0; j--) { const p = sections[j]!; if (p.level < s.level) return p.level === s.level - 1 ? p.id : null; } return null; });
}
// a level is allowed where it is: 1, or a section of the level before it is the nearest one above with a lower level
export function levelFits(above: readonly Pick<Section, 'level'>[], level: number): boolean {
  if (level === 1) return true;
  for (let j = above.length - 1; j >= 0; j--) if (above[j]!.level < level) return above[j]!.level === level - 1;
  return false;
}
// a new note's body (a template): its own text, then sections at level 1 with no IDs yet (the rows give them one). Every
// section but the last keeps a line of its own, so each can be typed into (#235)
export function templateBody(own: string, sections: readonly (readonly [string, string])[]): string {
  const b: NoteBody = { text: own, sections: sections.map(([name, text]) => ({ id: null, level: 1, name, text })) };
  return bodyOf(spaced(b));
}
// every piece but the last ends with a line break, and no section but the last is empty (each keeps a line of its own)
export function spaced(b: NoteBody): NoteBody {
  const all = [b.text, ...b.sections.map(s => s.text)], n = all.length;
  const fix = all.map((t, i) => i === n - 1 ? t : i === 0 ? (t && !t.endsWith('\n') ? t + '\n' : t) : (t === '' ? '\n' : t.endsWith('\n') ? t : t + '\n'));
  return { text: fix[0]!, sections: b.sections.map((s, i) => ({ ...s, text: fix[i + 1]! })) };
}
// a text with marker lines (from the properties on) as the file's text and the marks: each section's start in it
// (round 5, phase 3: an entry marker becomes its separator line break; the entry's mark right after it)
export function plainOf(text: string): { text: string; marks: Mark[] } {
  const marks: Mark[] = [], { note, entries } = splitLog(text); let out = '', at = 0;
  for (const m of note.matchAll(MARK_RE)) { out += note.slice(at, m.index); marks.push({ id: m[1]!, level: Number(m[2]), name: m[3]!, pos: out.length }); at = m.index + m[0].length; }
  out += note.slice(at);
  for (const e of entries) { out += '\n'; marks.push({ id: e.id, level: 0, name: '', pos: out.length, entry: true }); out += e.text; }
  return { text: out, marks };
}
// a file's text and its marks as the text with marker lines; null when the marks cannot be the file's (out of order, past
// its end, inside its properties, or the text holds MARK / SEP)
export function markedOf(text: string, marks: readonly Mark[], bodyStart: number): string | null {
  if (hasMarkChars(text)) return null;
  let out = '', at = 0, inLog = false;
  for (const m of marks) {
    if (m.pos < at || m.pos < bodyStart || m.pos > text.length || !m.id) return null;
    // (round 5, phase 3: an entry's separator, the line break right before it, becomes its marker; no section after an entry)
    if (m.entry) { if (m.pos - 1 < at || text[m.pos - 1] !== '\n') return null; out += text.slice(at, m.pos - 1) + `${ENTRY}${m.id}\n`; inLog = true; }
    else { if (inLog) return null; out += text.slice(at, m.pos) + markLine(m); }
    at = m.pos;
  }
  return out + text.slice(at);
}

export interface HeadingAt { line: number; level: number; text: string; atx: boolean }
// the lines of a text, each with its line ending
export const linesOf = (s: string) => s.match(/[^\n]*\n|[^\n]+$/g) ?? [];
const bare = (l: string) => l.replace(/\r?\n$/, '');
// leading indentation in columns (a tab counts to the next multiple of 4)
function indentOf(l: string): number { let n = 0; for (const ch of l) { if (ch === ' ') n++; else if (ch === '\t') n += 4 - (n % 4); else break; } return n; }
const blank = (l: string) => /^[ \t]*$/.test(l);
const ATX = /^ {0,3}(#{1,6})(?=[ \t]|$)(.*)$/;
const SETEXT = /^ {0,3}(=+|-+)[ \t]*$/;
const THEMATIC = /^ {0,3}((?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/;
const LIST = /^( {0,3})([-*+]|\d{1,9}[.)])([ \t]+|$)/;
const QUOTE = /^ {0,3}>/;
const FENCE = /^([ \t]*)(`{3,}|~{3,})(.*)$/;
const HTML_BLOCK = new Set('address article aside base basefont blockquote body caption center col colgroup dd details dialog dir div dl dt fieldset figcaption figure footer form frame frameset h1 h2 h3 h4 h5 h6 head header hr html iframe legend li link main menu menuitem nav noframes ol optgroup option p param search section summary table tbody td tfoot th thead title tr track ul'.split(' '));

// an ATX heading's text: the marks, the spaces after them and a closing run of # (after a space) taken off
function atxText(rest: string): string {
  let t = rest.replace(/^[ \t]+/, '').replace(/[ \t]+$/, '');
  if (/^#+$/.test(t)) return '';
  t = t.replace(/[ \t]+#+$/, '');
  return t.trim();
}
// how an HTML block starts on this line (CommonMark's kinds 1-7), or null
function htmlStart(l: string, paragraph: boolean): { end: RegExp | null } | null {
  const m = l.match(/^ {0,3}<(.*)$/); if (!m) return null;
  const r = m[1]!;
  if (/^(script|pre|style|textarea)(\s|>|$)/i.test(r)) return { end: /<\/(script|pre|style|textarea)>/i };
  if (r.startsWith('!--')) return { end: /-->/ };
  if (r.startsWith('?')) return { end: /\?>/ };
  if (/^![A-Za-z]/.test(r)) return { end: />/ };
  if (r.startsWith('![CDATA[')) return { end: /\]\]>/ };
  const tag = r.match(/^\/?([A-Za-z][A-Za-z0-9-]*)(\s|\/?>|$)/);
  if (tag && HTML_BLOCK.has(tag[1]!.toLowerCase())) return { end: null };
  // kind 7: a complete open or closing tag alone on its line; it cannot interrupt a paragraph
  if (!paragraph && /^(\/[A-Za-z][A-Za-z0-9-]*\s*|[A-Za-z][A-Za-z0-9-]*(\s+[A-Za-z_:][\w.:-]*(\s*=\s*("[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*\s*\/?)>\s*$/.test(r)) return { end: null };
  return null;
}

// what each line of a body is to the heading and link rules: a heading start, code (no headings, no links), or text
export interface LineKinds { headings: HeadingAt[]; code: boolean[] }
export function scanLines(lines: string[]): LineKinds {
  const headings: HeadingAt[] = [], code: boolean[] = lines.map(() => false);
  let fence: { ch: string; len: number } | null = null, html: { end: RegExp | null } | null = null, math = false, comment = false;
  let paragraph = -1;               // the line a one-line top-level paragraph started on (-1: none, -2: longer than one line)
  let list = 0;                     // inside a list: the content indent of its first item (0: not in a list)
  let quote = false, prevBlank = true;
  for (let i = 0; i < lines.length; i++) {
    const l = bare(lines[i]!), ind = indentOf(l), isBlank = blank(l);
    if (fence) { code[i] = true; const c = l.match(/^[ \t]*(`{3,}|~{3,})[ \t]*$/); if (c && c[1]![0] === fence.ch && c[1]!.length >= fence.len) fence = null; prevBlank = false; continue; }
    if (html) { code[i] = true; if (html.end ? html.end.test(l) : isBlank) html = null; prevBlank = isBlank; continue; }
    if (math) { code[i] = true; if (l.includes('$$')) math = false; prevBlank = false; continue; }
    if (comment) { if (l.includes('%%')) comment = false; prevBlank = false; continue; }
    if (isBlank) { paragraph = -1; quote = false; prevBlank = true; continue; }
    // a list ends at a line that is not indented to its content after a blank line
    if (list && prevBlank && ind < list && !LIST.test(l)) list = 0;
    const inItem = list > 0 && ind >= list;
    const f = l.match(FENCE);
    if (f && f[1]!.length <= 3 + (inItem ? list : 0) && !(f[2]![0] === '`' && f[3]!.includes('`'))) { fence = { ch: f[2]![0]!, len: f[2]!.length }; code[i] = true; paragraph = -1; prevBlank = false; continue; }
    if (!inItem && ind >= 4 && paragraph === -1 && !quote && !(list && !prevBlank)) { code[i] = true; prevBlank = false; continue; } // indented code
    if (!inItem) {
      const h = ind <= 3 ? l.match(ATX) : null;
      if (h) { headings.push({ line: i, level: h[1]!.length, text: atxText(h[2]!), atx: true }); paragraph = -1; list = 0; quote = false; prevBlank = false; continue; }
      const s = l.match(SETEXT);
      if (s && paragraph >= 0 && !list && !quote) { headings.push({ line: paragraph, level: s[1]![0] === '=' ? 1 : 2, text: bare(lines[paragraph]!).trim(), atx: false }); paragraph = -1; prevBlank = false; continue; }
    }
    if (THEMATIC.test(l)) { paragraph = -1; list = 0; quote = false; prevBlank = false; continue; }
    const t = l.trim();
    if (t.startsWith('$$') && !t.slice(2).includes('$$')) { math = true; code[i] = true; paragraph = -1; prevBlank = false; continue; }
    if (t.startsWith('%%') && !t.slice(2).includes('%%')) { comment = true; paragraph = -1; prevBlank = false; continue; }
    const hb = inItem ? null : htmlStart(l, paragraph !== -1);
    if (hb) { code[i] = true; html = hb.end && hb.end.test(l.slice(l.indexOf('<') + 1)) ? null : hb; paragraph = -1; prevBlank = false; continue; }
    const li = l.match(LIST);
    if (li && !inItem) { list = li[1]!.length + li[2]!.length + Math.max(1, Math.min(4, li[3]!.length)); paragraph = -1; quote = false; prevBlank = false; continue; }
    if (QUOTE.test(l) && !inItem) { quote = true; paragraph = -1; prevBlank = false; continue; }
    // a paragraph line (or a lazy continuation of a list item, quote or paragraph)
    if (!list && !quote) paragraph = paragraph === -1 ? i : -2;
    prevBlank = false;
  }
  return { headings, code };
}

// the links in a piece of a note's text (its own text or a section's): wikilinks and embeds ([[…]], ![[…]]) and Markdown
// links ([…](…)) outside code (fenced, indented, inline), math and HTML blocks, whose file name (the subpath after #, the
// alias after | and the folder taken off) is an ID, alone or with the .pnote extension (a link with another extension is
// to another file). As Obsidian counts links: also in headings, lists, quotes, tables and %% comments. Not checked against
// what exists. Round 4, phase 3 (decision 12): a link to a section names it by ID only, `[[<note>.pnote#^<section ID>]]`
// (a section ID is `<note ID>:<6 characters>`): `section` is that ID, null for a link to the note itself (a heading or
// a block of Obsidian's in the subpath is not a section). Each object and section once
export interface LinkRef { object: string; section: string | null }
export function sectionOfSubpath(object: string, sub: string): string | null {
  const m = sub.match(/^#?\^(.+)$/); return m && m[1]!.startsWith(`${object}:`) ? m[1]!.trim() : null;
}
export function linkRefsOf(text: string, isId: (s: string) => boolean): LinkRef[] {
  const lines = linesOf(text), { code } = scanLines(lines), out = new Map<string, LinkRef>();
  const add = (target: string) => {
    let t = target.trim(), sub = ''; const h = t.indexOf('#'); if (h >= 0) { sub = t.slice(h); t = t.slice(0, h); }
    t = t.trim().split('/').pop() ?? '';
    if (t.endsWith('.pnote')) t = t.slice(0, -'.pnote'.length); else if (/\.[A-Za-z0-9]+$/.test(t) && !isId(t)) return;
    if (!isId(t)) return;
    const section = sectionOfSubpath(t, sub.trim()); out.set(`${t}\n${section ?? ''}`, { object: t, section });
  };
  lines.forEach((raw, i) => {
    if (code[i]) return;
    const l = bare(raw).replace(/(`+)[\s\S]*?\1/g, ' ');
    for (const m of l.matchAll(/!?\[\[([^[\]]+?)\]\]/g)) add(m[1]!.replace(/\\\|/g, '|').split('|')[0]!);
    for (const m of l.matchAll(/!?\[[^\]]*\]\(\s*(<[^>]*>|[^)\s]+)[^)]*\)/g)) {
      let t = m[1]!.replace(/^<|>$/g, ''); if (/^[a-z][a-z0-9+.-]*:/i.test(t)) continue;
      try { t = decodeURIComponent(t); } catch { /* left as written */ }
      add(t);
    }
  });
  return [...out.values()];
}

// a new section ID: the note's ID and a short random part, not used by the note's other sections
export function newSectionId(note: string, taken: Set<string>): string {
  for (;;) { const id = `${note}:${Math.random().toString(36).slice(2, 8)}`; if (!taken.has(id)) { taken.add(id); return id; } }
}
