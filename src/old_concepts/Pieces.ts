// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// =====================================================================================================
// A note's pieces (SQLite prototype round 3, decisions 5 and 6): its properties (one piece per key; the title is the
// `title` property, round 4: only there, no `# Title` line) and its text. Round 4, phase 2 (decisions 5, 6): the text is
// the note's own text (one piece, known by the note's ID, level 0) and its sections (objects/Section.ts), each known by
// its ID, which the note's text carries in its marker lines: nothing is matched or guessed. Change tracking works on
// pieces, never on whole texts:
//   - which pieces of an open note's file are modified: each piece against its base (what the database held when the
//     file was written or last brought in step), `diff`;
//   - a text made of chosen pieces of one note and the rest of another (a commit of some or all modified pieces over
//     the database's note), `compose`;
//   - the changes that bring chosen pieces of an open file to the database's values without touching the others
//     (`edits`: text edits in the file's own text, and where the section markers are afterwards).
// Round 5, phase 3 (decision 3): a task's working copy also holds its log entries' texts after its sections; each entry
// is a piece too (`entry`, level 0, known by the entry's ID), after the task's own pieces. The database's task with its
// entries is the base and the target of a commit like any other pieces; a commit writes an entry's text into the entry's
// own row (WorkingCopies). An entry's text starts after a line break of its own (the separator, objects/Section.ts),
// which the edits here keep.
// Plain code: no Obsidian calls apart from Obsidian's YAML reader / writer (parseYaml, stringifyYaml).
// =====================================================================================================
import { parseYaml, stringifyYaml, getFrontMatterInfo } from 'obsidian';
import type { FrontMatter } from '../Concept/propertyValues';
import { frontMatterText } from '../Concept/propertyValues';
import { parseBody, bodyOf, splitLog, joinLog } from '../Concept/Section';
import type { Section, SectionRow, Mark, LogText } from '../Concept/Section';

// one piece of a note's text: level 0 = the note's own text (id = the note's ID, name ''), else a section (id null: new);
// round 5, phase 3: or a log entry's text in its task's working copy (`entry`, level 0, id = the entry's ID)
export type Piece = Section & { entry?: true };
// a note as pieces: its properties (null: they cannot be read) and its text, the note's own text first. The title is props.title
export interface Pieces { props: FrontMatter | null; sections: Piece[] }
// the pieces that differ between two versions of a note: property keys, sections of the first (by ID) changed or gone
// in the second, sections of the second that are new (their index), and whether the sections that are in both are in
// another order. `broken`: the second's properties cannot be read
export interface PieceDiff { props: string[]; sections: string[]; added: number[]; order: boolean; broken: boolean }
// which pieces to take (compose): property keys, sections by ID (changed or deleted), new sections (index in the
// source), and the source's order of sections
export interface Take { props: string[]; sections: string[]; added: number[]; order: boolean }
export interface Edit { from: number; to: number; insert: string }

export const emptyDiff = (d: PieceDiff) => !d.props.length && !d.sections.length && !d.added.length && !d.order && !d.broken;
export const takeAll = (d: PieceDiff): Take => ({ props: d.props, sections: d.sections, added: d.added, order: d.order });
export const takeNothing = (): Take => ({ props: [], sections: [], added: [], order: false });
export const emptyTake = (t: Take) => !t.props.length && !t.sections.length && !t.added.length && !t.order;
// a piece's name for logs and messages: the section's name, or "(note text)" for the note's own text
export const pieceLabel = (s: Piece | undefined) => s ? (s.entry ? `(log entry ${s.id})` : s.level === 0 ? '(note text)' : s.name) : '?';
// the pieces a diff names, for logs and messages: `title`, `status`, `§Log`, `§+Risks` (new), `§order`
export function pieceNames(d: Take, sectionsById: (id: string) => Piece | undefined, source?: Pieces): string[] {
  return [...d.props, ...d.sections.map(id => `§${pieceLabel(sectionsById(id))}`), ...d.added.map(i => `§+${pieceLabel(source?.sections[i])}`), ...(d.order ? ['§order'] : [])];
}
// a value as stable text (object keys sorted), to compare property values
export function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${stable((v as Record<string, unknown>)[k])}`).join(',')}}`;
  return JSON.stringify(v ?? null);
}
export const sameSection = (a: Piece, b: Piece) => a.level === b.level && a.name === b.name && a.text === b.text && !!a.entry === !!b.entry;
export const propsOfText = (text: string): FrontMatter | null => {
  const info = getFrontMatterInfo(text); if (!info.exists) return null;
  try { const v: unknown = parseYaml(info.frontmatter); return v && typeof v === 'object' && !Array.isArray(v) ? v as FrontMatter : null; } catch { return null; }
};
export const bodyOfText = (text: string) => text.slice(frontMatterText(text).length);
// a note's own text and sections as pieces (the own text first, known by the note's ID)
const asPieces = (note: string, own: string, sections: readonly Section[]): Piece[] => [{ id: note, level: 0, name: '', text: own }, ...sections.map(s => ({ ...s }))];
// a stored note as pieces
export const piecesOfRows = (note: string, props: FrontMatter | null, own: string, rows: readonly SectionRow[]): Pieces => ({ props, sections: asPieces(note, own, rows.map(r => ({ id: r.id, level: r.level, name: r.name, text: r.text }))) });
// round 5, phase 3: log entries as pieces (after the note's own pieces)
const entryPieces = (entries: readonly LogText[]): Piece[] => entries.map(e => ({ id: e.id, level: 0, name: '', text: e.text, entry: true }));
export const withLog = (p: Pieces, entries: readonly LogText[]): Pieces => entries.length ? { props: p.props, sections: [...p.sections, ...entryPieces(entries)] } : p;
export const logOfPieces = (p: Pieces): LogText[] => p.sections.filter(s => s.entry && s.id !== null).map(s => ({ id: s.id!, text: s.text }));
// a note's text (with marker lines; a task's working copy also with its entry markers) as pieces
export function piecesOf(text: string, note: string): Pieces {
  const { entries } = splitLog(text), b = parseBody(bodyOfText(text));
  return { props: propsOfText(text), sections: [...asPieces(note, b.text, b.sections), ...entryPieces(entries)] };
}
// the text a note's pieces stand for (as the database writes a note: properties as YAML, then the body with marker lines;
// a task's log entries after it, with their markers)
export function textOf(p: Pieces): string {
  const own = p.sections[0]?.level === 0 && !p.sections[0].entry ? p.sections[0].text : '', rest = p.sections.filter(s => s.level > 0 && !s.entry);
  return joinLog(`---\n${stringifyYaml(p.props ?? {})}---\n${bodyOf({ text: own, sections: rest })}`, logOfPieces(p));
}

// ---------- which pieces differ ----------
export function diff(a: Pieces, b: Pieces): PieceDiff {
  const out: PieceDiff = { props: [], sections: [], added: [], order: false, broken: b.props === null };
  if (a.props && b.props) for (const k of new Set([...Object.keys(a.props), ...Object.keys(b.props)])) if (stable(a.props[k]) !== stable(b.props[k])) out.props.push(k);
  const inB = new Map<string, Piece>(); b.sections.forEach(s => { if (s.id !== null) inB.set(s.id, s); });
  const aIds = new Set<string>();
  for (const s of a.sections) { if (s.id === null) continue; aIds.add(s.id); const t = inB.get(s.id); if (!t || !sameSection(s, t)) out.sections.push(s.id); }
  b.sections.forEach((s, i) => { if (s.id === null || !aIds.has(s.id)) out.added.push(i); });
  const seqA = a.sections.map(s => s.id).filter((x): x is string => x !== null && inB.has(x)), seqB = b.sections.map(s => s.id).filter((x): x is string => x !== null && aIds.has(x));
  out.order = seqA.join('\u0000') !== seqB.join('\u0000');
  return out;
}

// ---------- a note made of chosen pieces ----------
// `target` (the database's note) with the pieces `take` names taken from `source` (the file). Properties: target's,
// with the taken keys set (or removed) as source has them. Sections: target's in their order with taken ones replaced,
// deleted or inserted (after the nearest section before them in the source that the result has); with `take.order` the
// source's order instead, target's sections the source does not name kept after their neighbour. The note's own text
// (level 0) is always first
export function compose(target: Pieces, source: Pieces, take: Take): Pieces {
  const props: FrontMatter = JSON.parse(JSON.stringify(target.props ?? {})) as FrontMatter;
  if (source.props) for (const k of take.props) { if (k in source.props) props[k] = JSON.parse(JSON.stringify(source.props[k] ?? null)) as unknown; else delete props[k]; }
  const taken = new Set(take.sections), added = new Set(take.added);
  const byIdT = new Map<string, Piece>(); for (const s of target.sections) if (s.id !== null) byIdT.set(s.id, s);
  const inSource = new Set(source.sections.map(s => s.id).filter((x): x is string => x !== null));
  let out: Piece[];
  if (take.order) {
    out = [];
    source.sections.forEach((s, i) => {
      if (s.id !== null && taken.has(s.id)) out.push({ ...s });
      else if (s.id !== null && byIdT.has(s.id)) out.push({ ...byIdT.get(s.id)! });
      else if (added.has(i)) out.push({ ...s });
    });
    target.sections.forEach((s, j) => {
      if (s.id === null || inSource.has(s.id) || taken.has(s.id)) return;
      const prev = target.sections.slice(0, j).reverse().find(p => p.id !== null && out.some(o => o.id === p.id));
      const at = prev ? out.findIndex(o => o.id === prev.id) + 1 : 0;
      out.splice(at, 0, { ...s });
    });
  } else {
    out = target.sections.map(s => ({ ...s }));
    for (const id of take.sections) {
      const k = out.findIndex(o => o.id === id); if (k < 0) continue;
      const src = source.sections.find(s => s.id === id);
      if (src) out[k] = { ...src }; else if (out[k]!.level > 0) out.splice(k, 1);
    }
    const placed = new Map<number, Piece>();
    for (const i of [...take.added].sort((x, y) => x - y)) {
      const s = source.sections[i]; if (!s) continue;
      const piece: Piece = { ...s };
      let at = out[0]?.level === 0 ? 1 : 0;
      for (let j = i - 1; j >= 0; j--) {
        const p = placed.get(j) ?? (source.sections[j]!.id !== null ? out.find(o => o.id === source.sections[j]!.id) : undefined);
        if (p) { at = out.indexOf(p) + 1; break; }
      }
      out.splice(at, 0, piece); placed.set(i, piece);
    }
  }
  // the note's own text stays first (round 5, phase 3: log entries last, in their order)
  const own = out.findIndex(s => s.level === 0 && !s.entry); if (own > 0) out.unshift(...out.splice(own, 1));
  return { props, sections: [...out.filter(s => !s.entry), ...out.filter(s => s.entry)] };
}

// ---------- where pieces are in a file's text ----------
export interface Place { from: number; to: number }
// `keys`: each top-level property's lines (null: the properties cannot be split into keys: then no property can be
// replaced in place); `yamlEnd`: where a new key goes (the start of the closing ---); `bodyStart`; each text piece's range
// in the file's text (the note's own text first, then each marked section)
export interface TextMap { keys: Map<string, Place> | null; yamlEnd: number | null; bodyStart: number; pieces: Place[] }
export function mapOf(text: string, marks: readonly Mark[]): TextMap {
  const fm = frontMatterText(text), bodyStart = fm.length, props = propsOfText(text);
  let keys: Map<string, Place> | null = null, yamlEnd: number | null = null;
  if (fm && props && fm.startsWith('---\n')) {
    yamlEnd = fm.length - (fm.endsWith('\n') ? 4 : 3);
    keys = new Map();
    const region = text.slice(4, yamlEnd), lines = region.match(/[^\n]*\n|[^\n]+$/g) ?? [];
    let pos = 4, cur: { from: number; to: number } | null = null;
    const close = () => {
      if (!cur || !keys) return;
      try {
        const v: unknown = parseYaml(text.slice(cur.from, cur.to)); const ks = v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v) : [];
        if (ks.length === 1) keys.set(ks[0]!, { ...cur }); else keys = null;
      } catch { keys = null; }
      cur = null;
    };
    for (const l of lines) {
      const top = /^[^\s#-]/.test(l) || /^-[^\s-]/.test(l);
      if (top) { close(); cur = { from: pos, to: pos + l.length }; }
      else if (cur) cur.to = pos + l.length;
      pos += l.length;
    }
    close();
    if (keys && [...keys.keys()].sort().join('\u0000') !== Object.keys(props).sort().join('\u0000')) keys = null;
  }
  // (round 5, phase 3: a piece followed by a log entry ends before the entry's separator line break)
  const starts = [bodyStart, ...marks.map(m => m.pos)], pieces: Place[] = starts.map((s, i) => ({ from: s, to: starts[i + 1] === undefined ? text.length : marks[i]!.entry ? starts[i + 1]! - 1 : starts[i + 1]! }));
  return { keys, yamlEnd, bodyStart, pieces };
}
// one property as its YAML lines
const yamlOf = (k: string, v: unknown) => stringifyYaml({ [k]: v });

// The edits that bring the pieces of an open file (its text, its marks, its pieces) that `db` changed since `base` to
// the database's values, leaving every piece `skip` names (modified in the file) as it is. Returns the edits (against
// the file's text, in order, not overlapping), the file's marks afterwards (a section the database renamed, added or
// removed), and the changed pieces that were not written (`kept`: modified in the file, or not placeable: properties
// that cannot be split into keys, a new order of sections, which is never written into an open file)
export function edits(fileText: string, marks: readonly Mark[], file: Pieces, base: Pieces, db: Pieces, skip: PieceDiff): { edits: Edit[]; marks: Mark[]; kept: Take; changed: PieceDiff } {
  const changed = diff(base, db), map = mapOf(fileText, marks), out: Edit[] = [], kept: Take = takeNothing();
  // properties: each key's lines replaced, removed or added (at the end of the properties)
  const skipProps = new Set(skip.props), dbProps = db.props ?? {};
  for (const k of changed.props) {
    if (skipProps.has(k) || skip.broken || !map.keys || map.yamlEnd === null) { kept.props.push(k); continue; }
    const at = map.keys.get(k), has = k in dbProps;
    if (at) out.push({ from: at.from, to: at.to, insert: has ? yamlOf(k, dbProps[k]) : '' });
    else if (has) out.push({ from: map.yamlEnd, to: map.yamlEnd, insert: yamlOf(k, dbProps[k]) });
  }
  const propsDelta = out.reduce((n, e) => n + e.insert.length - (e.to - e.from), 0);
  // the body, piece by piece in the file's order: kept, replaced or removed; the database's new sections inserted after
  // the nearest section before them that the file has
  const changedIds = new Set(changed.sections), skipSecs = new Set(skip.sections);
  const dbById = new Map<string, Piece>(); for (const s of db.sections) if (s.id !== null) dbById.set(s.id, s);
  const baseIds = new Set(base.sections.map(s => s.id).filter((x): x is string => x !== null));
  const fileIds = new Set(file.sections.map(s => s.id).filter((x): x is string => x !== null));
  const inserts = new Map<number, Piece[]>(); // file piece index -> new sections after it
  // (round 5, phase 3: a new log entry goes after the nearest entry before it that the file has, else after the file's
  // last piece that is not an entry, so it never lands among sections the file has and the database has not yet)
  const lastText = file.sections.reduce((n, x, i) => x.entry ? n : i, 0);
  db.sections.forEach((s, j) => {
    if (s.id !== null && (baseIds.has(s.id) || fileIds.has(s.id))) return;
    let k = s.entry ? lastText : 0;
    for (let i = j - 1; i >= 0; i--) { const p = db.sections[i]!; if (s.entry && !p.entry) break; const fi = p.id !== null ? file.sections.findIndex(x => x.id === p.id) : -1; if (fi >= 0) { k = fi; break; } }
    const l = inserts.get(k) ?? []; l.push(s); inserts.set(k, l);
  });
  let body = '';
  const newMarks: Mark[] = [], bodyEdits: Edit[] = [];
  // (round 5, phase 3: a log entry's text comes after its separator line break; a removed entry takes its separator
  // with it; a new entry gets one)
  file.sections.forEach((s, k) => {
    const at = map.pieces[k]!; let text = s.text, removed = false, mark: Mark | null = k > 0 && s.id !== null ? { id: s.id, level: s.level, name: s.name, pos: 0, ...(s.entry ? { entry: true as const } : {}) } : null;
    if (s.id !== null && changedIds.has(s.id)) {
      if (skipSecs.has(s.id)) kept.sections.push(s.id);
      else {
        const now = dbById.get(s.id);
        if (now) { text = now.text; if (mark) { mark.level = now.level; mark.name = now.name; } }
        else if (k > 0) { text = ''; mark = null; removed = true; }
      }
    }
    if (s.entry && !removed) body += '\n';
    if (mark) { mark.pos = body.length; newMarks.push(mark); }
    body += text;
    if (removed && s.entry) bodyEdits.push({ from: at.from - 1, to: at.to, insert: '' });
    else if (text !== s.text) bodyEdits.push({ from: at.from, to: at.to, insert: text });
    for (const n of inserts.get(k) ?? []) {
      const sep = n.entry ? '\n' : '';
      body += sep;
      if (n.id) newMarks.push({ id: n.id, level: n.level, name: n.name, pos: body.length, ...(n.entry ? { entry: true as const } : {}) });
      body += n.text; bodyEdits.push({ from: at.to, to: at.to, insert: sep + n.text });
    }
  });
  out.push(...bodyEdits);
  const bodyStartAfter = map.bodyStart + propsDelta;
  for (const m of newMarks) m.pos += bodyStartAfter;
  // a new order of the sections is not written into the file (moving text under the cursor); the base keeps the old
  // order, so the file's order counts as unchanged and the database's order is the one read and committed
  if (changed.order) kept.order = true;
  // each replacement narrowed to the part that differs (what is the same at its start and end is left in place), so the
  // cursor and the selection in an editor stay where they were unless they are inside the changed part
  for (const e of out) {
    const old = fileText.slice(e.from, e.to); let a = 0, b = 0;
    while (a < old.length && a < e.insert.length && old[a] === e.insert[a]) a++;
    while (b < old.length - a && b < e.insert.length - a && old[old.length - 1 - b] === e.insert[e.insert.length - 1 - b]) b++;
    e.insert = e.insert.slice(a, e.insert.length - b); e.from += a; e.to -= b;
  }
  // (the marks afterwards are given whole, so narrowing never moves one)
  for (let i = out.length - 1; i >= 0; i--) if (out[i]!.from === out[i]!.to && !out[i]!.insert) out.splice(i, 1);
  out.sort((x, y) => x.from - y.from || x.to - y.to);
  // overlapping edits (should not happen: pieces do not overlap) are not applied at all
  for (let i = 1; i < out.length; i++) if (out[i]!.from < out[i - 1]!.to) return { edits: [], marks: [...marks], kept: takeAll(changed), changed };
  return { edits: out, marks: newMarks, kept, changed };
}
export function applyEdits(text: string, es: readonly Edit[]): string {
  let out = text;
  for (const e of [...es].sort((x, y) => y.from - x.from || y.to - x.to)) out = out.slice(0, e.from) + e.insert + out.slice(e.to);
  return out;
}
