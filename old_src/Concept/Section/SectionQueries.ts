// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Section: pure functions over a note's text and its sections (no plugin state).
// ==== GROUP: Marker lines ====
// What: a section's marker line: its name cleaned, the line, the pattern, a check for marker characters
// Kind: Queries (pure)
// Why grouped: the marker line format in one place

// a name as a marker holds it: one line, no MARK / SEP, spaces trimmed
export const cleanName = (n: string) => n.replace(/[\uFDD0\uFDD1\uFDD2\r\n]+/g, ' ').replace(/\s+/g, ' ').trim();
export const markLine = (s: Pick<Section, 'id' | 'level' | 'name'>) => `${MARK}${s.id ?? ''}${SEP}${s.level}${SEP}${cleanName(s.name)}\n`;
const MARK_RE = /\uFDD0([^\uFDD0\uFDD1\n]*)\uFDD1([1-6])\uFDD1([^\uFDD0\uFDD1\n]*)\n/g;
export const hasMarkChars = (t: string) => /[\uFDD0\uFDD1\uFDD2]/.test(t);
// ==== END GROUP: Marker lines ====
// ==== GROUP: Body and marks ====
// What: a body as own text + sections and back, as Markdown, section parents and levels, templates, the file text with its marks and back
// Kind: Queries (pure)
// Why grouped: every conversion between a note's text forms
export function parseBody(full: string): NoteBody {
  // a note's body (the text below its properties, with marker lines) as its own text and sections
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
export const bodyOf = (b: NoteBody) => b.text + b.sections.map(s => markLine(s) + s.text).join('');
// the body as Markdown (export, the search cache): each section as a heading of its level, then its text
export const markdownOf = (b: NoteBody) => b.text + b.sections.map(s => `${'#'.repeat(s.level)} ${s.name}\n${s.text}`).join('');
export function parentsOf(sections: readonly Pick<Section, 'id' | 'level'>[]): (string | null)[] {
  // each section's parent: the nearest section above it one level up; null = the note (level 1, or no such section)
  return sections.map((s, i) => { for (let j = i - 1; j >= 0; j--) { const p = sections[j]!; if (p.level < s.level) return p.level === s.level - 1 ? p.id : null; } return null; });
}
export function levelFits(above: readonly Pick<Section, 'level'>[], level: number): boolean {
  // a level is allowed where it is: 1, or a section of the level before it is the nearest one above with a lower level
  if (level === 1) return true;
  for (let j = above.length - 1; j >= 0; j--) if (above[j]!.level < level) return above[j]!.level === level - 1;
  return false;
}
export function templateBody(own: string, sections: readonly (readonly [string, string])[]): string {
  // a new note's body (a template): its own text, then level-1 sections with no IDs yet (the rows give them one). Every
  // section but the last keeps a line of its own, so each can be typed into
  const b: NoteBody = { text: own, sections: sections.map(([name, text]) => ({ id: null, level: 1, name, text })) };
  return bodyOf(spaced(b));
}
export function spaced(b: NoteBody): NoteBody {
  // every piece but the last ends with a line break, and no section but the last is empty (each keeps a line of its
  // own)
  const all = [b.text, ...b.sections.map(s => s.text)], n = all.length;
  const fix = all.map((t, i) => i === n - 1 ? t : i === 0 ? (t && !t.endsWith('\n') ? t + '\n' : t) : (t === '' ? '\n' : t.endsWith('\n') ? t : t + '\n'));
  return { text: fix[0]!, sections: b.sections.map((s, i) => ({ ...s, text: fix[i + 1]! })) };
}
export function plainOf(text: string): { text: string; marks: Mark[] } {
  // a text with marker lines (from the properties on) as the file's text and the marks (each section's start in it); an
  // entry marker becomes its separator line break, the entry's mark right after it
  const marks: Mark[] = [], { note, entries } = splitLog(text); let out = '', at = 0;
  for (const m of note.matchAll(MARK_RE)) { out += note.slice(at, m.index); marks.push({ id: m[1]!, level: Number(m[2]), name: m[3]!, pos: out.length }); at = m.index + m[0].length; }
  out += note.slice(at);
  for (const e of entries) { out += '\n'; marks.push({ id: e.id, level: 0, name: '', pos: out.length, entry: true }); out += e.text; }
  return { text: out, marks };
}
export function markedOf(text: string, marks: readonly Mark[], bodyStart: number): string | null {
  // a file's text and its marks as the text with marker lines; null when the marks cannot be the file's (out of order,
  // past its end, inside its properties, or the text holds MARK / SEP)
  if (hasMarkChars(text)) return null;
  let out = '', at = 0, inLog = false;
  for (const m of marks) {
    if (m.pos < at || m.pos < bodyStart || m.pos > text.length || !m.id) return null;
    // an entry's separator (the line break right before it) becomes its marker; no section after an entry
    if (m.entry) { if (m.pos - 1 < at || text[m.pos - 1] !== '\n') return null; out += text.slice(at, m.pos - 1) + `${ENTRY}${m.id}\n`; inLog = true; }
    else { if (inLog) return null; out += text.slice(at, m.pos) + markLine(m); }
    at = m.pos;
  }
  return out + text.slice(at);
}

// ==== END GROUP: Body and marks ====
// ==== GROUP: New section ID ====
// What: a new, unused section ID
// Kind: Queries (pure)
// Why grouped: one helper

export function newSectionId(note: string, taken: Set<string>): string {
  // a new section ID: the note's ID and a short random part, not used by the note's other sections
  for (;;) { const id = `${note}:${Math.random().toString(36).slice(2, 8)}`; if (!taken.has(id)) { taken.add(id); return id; } }
}
// ==== END GROUP: New section ID ====
