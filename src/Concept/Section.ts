// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Markdown scanning shared by the `#` shortcut and the link index. The Section concept's own code is in Concept/Section/.
// ==== GROUP: Markdown scanning ====
// What: reads typed text as Obsidian does: which lines are headings and which are code
// Kind: Helpers (text, no plugin state)
// Why grouped: CommonMark block rules in one place; used by the `#` shortcut (sections) and the link index (Mentions)
export interface HeadingAt { line: number; level: number; text: string; atx: boolean }
// the lines of a text, each with its line ending
export const linesOf = (s: string) => s.match(/[^\n]*\n|[^\n]+$/g) ?? [];
const bare = (l: string) => l.replace(/\r?\n$/, '');
function indentOf(l: string): number {
  // leading indentation in columns (a tab counts to the next multiple of 4)
  let n = 0; for (const ch of l) { if (ch === ' ') n++; else if (ch === '\t') n += 4 - (n % 4); else break; } return n;
}
const blank = (l: string) => /^[ \t]*$/.test(l);
const ATX = /^ {0,3}(#{1,6})(?=[ \t]|$)(.*)$/;
const SETEXT = /^ {0,3}(=+|-+)[ \t]*$/;
const THEMATIC = /^ {0,3}((?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/;
const LIST = /^( {0,3})([-*+]|\d{1,9}[.)])([ \t]+|$)/;
const QUOTE = /^ {0,3}>/;
const FENCE = /^([ \t]*)(`{3,}|~{3,})(.*)$/;
const HTML_BLOCK = new Set('address article aside base basefont blockquote body caption center col colgroup dd details dialog dir div dl dt fieldset figcaption figure footer form frame frameset h1 h2 h3 h4 h5 h6 head header hr html iframe legend li link main menu menuitem nav noframes ol optgroup option p param search section summary table tbody td tfoot th thead title tr track ul'.split(' '));

function atxText(rest: string): string {
  // an ATX heading's text: the marks, the spaces after them and a closing run of # (after a space) taken off
  let t = rest.replace(/^[ \t]+/, '').replace(/[ \t]+$/, '');
  if (/^#+$/.test(t)) return '';
  t = t.replace(/[ \t]+#+$/, '');
  return t.trim();
}
function htmlStart(l: string, paragraph: boolean): { end: RegExp | null } | null {
  // how an HTML block starts on this line (CommonMark's kinds 1-7), or null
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

export interface LineKinds { headings: HeadingAt[]; code: boolean[] }
export function scanLines(lines: string[]): LineKinds {
  // what each line of a body is to the heading and link rules: a heading start, code (no headings, no links), or text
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
// ==== END GROUP: Markdown scanning ====

// ==== GROUP: Links in text ====
// What: the notebook links in a piece of a note's text, section links included
// Kind: Helpers (text, no plugin state)
// Why grouped: the link index's reader; builds on the scanner above
export interface LinkRef { object: string; section: string | null }
export function sectionOfSubpath(object: string, sub: string): string | null {
  const m = sub.match(/^#?\^(.+)$/); return m && m[1]!.startsWith(`${object}:`) ? m[1]!.trim() : null;
}
export function linkRefsOf(text: string, isId: (s: string) => boolean): LinkRef[] {
  // the links in a piece of a note's text (its own text or a section's): wikilinks, embeds and Markdown links outside
  // code, math and HTML blocks, whose file name (subpath, alias and folder taken off) is an ID, alone or with .pnote.
  // As Obsidian counts links: also in headings, lists, quotes, tables and %% comments. Not checked against what exists.
  // A section link names the section by ID, `[[<note>.pnote#^<section ID>]]` (a section ID is `<note ID>:<6
  // characters>`): `section` is that ID, null for a link to the note itself. Each object and section once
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
// ==== END GROUP: Links in text ====
