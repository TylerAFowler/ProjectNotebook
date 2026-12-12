// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// =====================================================================================================
// Sections (SQLite prototype round 3, decisions 3 and 4): a note is built from its properties, its title and its
// sections. A section is one heading (any level) and the text after it up to the next heading, stored as typed; the text
// before the first heading is a section with no heading. `# Title` is the `title` property drawn in the body: when the
// body's first heading is the line `# <title>` exactly, that line is not stored (it is drawn from the property) and
// its section is the "title section". Everything else is stored as typed, so a body parsed into sections and generated
// again is the same text byte for byte.
// Which lines are headings follows what Obsidian 1.15.1's own Markdown index calls a heading (measured, round 3 phase
// 2): ATX headings indented at most 3 spaces; setext headings under a one-line paragraph; nothing inside fenced or
// indented code, math ($$), comment (%%) or HTML blocks, block quotes / callouts or list items. Front matter is not
// part of the body. Plain code: no Obsidian calls, so the round-trip check can run this same file outside Obsidian.
// =====================================================================================================

// a parsed section. `level` 0 = the text before the first heading (no heading); `title` = the section under `# Title`
// (its heading line is drawn from the title property, `heading` null); otherwise `heading` is the heading's text as
// Obsidian shows it and `text` holds the heading line(s) and everything up to the next heading, as typed
export interface Section { level: number; heading: string | null; text: string; title: boolean }
// a section as the `sections` table holds it
export interface SectionRow { id: string; note: string; ord: number; level: number; heading: string | null; text: string }

interface HeadingAt { line: number; level: number; text: string; atx: boolean }
// the lines of a text, each with its line ending
const linesOf = (s: string) => s.match(/[^\n]*\n|[^\n]+$/g) ?? [];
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

// a body as sections, in order. `title`: the note's title property (null: none, so no title section)
export function parseSections(body: string, title: string | null): Section[] {
  const lines = linesOf(body), { headings } = scanLines(lines), out: Section[] = [];
  const slice = (a: number, b: number) => lines.slice(a, b).join('');
  const first = headings[0]?.line ?? lines.length;
  if (first > 0) out.push({ level: 0, heading: null, text: slice(0, first), title: false });
  headings.forEach((h, k) => {
    const end = headings[k + 1]?.line ?? lines.length;
    if (k === 0 && title !== null && h.atx && lines[h.line] === `# ${title}\n`) out.push({ level: 1, heading: null, text: slice(h.line + 1, end), title: true });
    else out.push({ level: h.level, heading: h.text, text: slice(h.line, end), title: false });
  });
  return out;
}
// a body from its sections: the title section's heading line drawn from the title property, the rest as stored
export function generateBody(sections: readonly Pick<Section, 'text' | 'title'>[], title: string | null): string {
  return sections.map(s => s.title ? `# ${title ?? ''}\n${s.text}` : s.text).join('');
}
// a stored row as a parsed section (the title section is the row with level 1 and no heading)
export const sectionOfRow = (r: Pick<SectionRow, 'level' | 'heading' | 'text'>): Section => ({ level: r.level, heading: r.heading, text: r.text, title: r.level === 1 && r.heading === null });

// decision 4: which stored section each parsed one is (its ID), or null for a new section. Matched by heading text first
// (the k-th parsed section with a heading ↔ the k-th stored one with that heading; the title section by the title, the
// text before the first heading with the stored one), then by place: a parsed section left over takes the stored one left
// over at the same place among the sections with a heading (a heading renamed where it was, or its level changed)
export function matchSections(parsed: readonly Section[], stored: readonly SectionRow[], titleNow: string | null, titleStored: string | null): (string | null)[] {
  const key = (s: Section, t: string | null) => s.level === 0 ? '\u0000' : `h:${s.title ? t ?? '' : s.heading ?? ''}`;
  const st = stored.map(r => ({ r, s: sectionOfRow(r), used: false }));
  const out: (string | null)[] = parsed.map(() => null);
  parsed.forEach((p, i) => {
    const k = key(p, titleNow), m = st.find(x => !x.used && key(x.s, titleStored) === k);
    if (m) { m.used = true; out[i] = m.r.id; }
  });
  const headed = (xs: readonly Section[]) => { const pos: number[] = []; let n = 0; for (const x of xs) pos.push(x.level === 0 ? -1 : n++); return pos; };
  const pp = headed(parsed), sp = headed(st.map(x => x.s));
  parsed.forEach((p, i) => {
    if (out[i] !== null || p.level === 0) return;
    const j = sp.indexOf(pp[i]!); const m = j >= 0 ? st[j] : undefined;
    if (m && !m.used) { m.used = true; out[i] = m.r.id; }
  });
  return out;
}

// the IDs a section's text links to: wikilinks and embeds ([[…]], ![[…]]) and Markdown links ([…](…)) outside code
// (fenced, indented, inline), math and HTML blocks, whose file name (the subpath after #, the alias after | and the
// folder taken off) is an ID, alone or with the .pnote extension (a link with another extension is to another file).
// As Obsidian counts links: also in headings, lists, quotes, tables and %% comments. Not checked against what exists
export function linksOf(text: string, isId: (s: string) => boolean): string[] {
  const lines = linesOf(text), { code } = scanLines(lines), out = new Set<string>();
  const add = (target: string) => {
    let t = target.trim(); const h = t.indexOf('#'); if (h >= 0) t = t.slice(0, h);
    t = t.trim().split('/').pop() ?? '';
    if (t.endsWith('.pnote')) t = t.slice(0, -'.pnote'.length); else if (/\.[A-Za-z0-9]+$/.test(t) && !isId(t)) return;
    if (isId(t)) out.add(t);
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
  return [...out];
}

// a new section ID: the note's ID and a short random part, not used by the note's other sections
export function newSectionId(note: string, taken: Set<string>): string {
  for (;;) { const id = `${note}:${Math.random().toString(36).slice(2, 8)}`; if (!taken.has(id)) { taken.add(id); return id; } }
}
