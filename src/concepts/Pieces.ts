// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// =====================================================================================================
// A note's pieces (SQLite prototype round 3, decisions 5 and 6): its properties (one piece per key; the title is the
// `title` property, drawn in the body as `# Title`) and its sections (objects/Section.ts), each section known by the
// stored section's ID it was matched to. Change tracking works on pieces, never on whole texts:
//   - which pieces of an open note's file are modified: each piece against its base (what the database held when the
//     file was written or last brought in step), `diff`;
//   - a text made of chosen pieces of one note and the rest of another (a commit of some or all modified pieces over
//     the database's note), `compose`;
//   - where each piece is in a text, so a piece can be replaced in an open file without touching the others (`mapOf`,
//     `edits`: the changes that bring chosen pieces of a file to the database's values).
// Plain code: no Obsidian calls apart from Obsidian's YAML reader / writer (parseYaml, stringifyYaml).
// =====================================================================================================
import { parseYaml, stringifyYaml, getFrontMatterInfo } from 'obsidian';
import type { FrontMatter } from '../objects/propertyValues';
import { frontMatterText } from '../objects/propertyValues';
import { parseSections, generateBody, matchSections, sectionOfRow } from '../objects/Section';
import type { Section, SectionRow } from '../objects/Section';

// a section with the ID of the stored section it is (null: a new section)
export interface Piece extends Section { id: string | null }
// a note as pieces: its properties (null: they cannot be read) and its sections in order. The title is props.title
export interface Pieces { props: FrontMatter | null; sections: Piece[] }
// the pieces that differ between two versions of a note: property keys, sections of the first (by ID) changed or gone
// in the second, sections of the second that are new (their index), and whether the sections that are in both are in
// another order. `broken`: the second's properties cannot be read
export interface PieceDiff { props: string[]; sections: string[]; added: number[]; order: boolean; broken: boolean }
// which pieces to take (compose): property keys, sections by ID (changed or deleted), new sections (index in the
// source), and the source's order of sections
export interface Take { props: string[]; sections: string[]; added: number[]; order: boolean }
export interface Edit { from: number; to: number; insert: string }

export const titleOfProps = (p: FrontMatter | null): string | null => typeof p?.title === 'string' ? p.title : null;
export const emptyDiff = (d: PieceDiff) => !d.props.length && !d.sections.length && !d.added.length && !d.order && !d.broken;
export const takeAll = (d: PieceDiff): Take => ({ props: d.props, sections: d.sections, added: d.added, order: d.order });
export const takeNothing = (): Take => ({ props: [], sections: [], added: [], order: false });
export const emptyTake = (t: Take) => !t.props.length && !t.sections.length && !t.added.length && !t.order;
// the pieces a diff names, for logs and messages: `title`, `status`, `§Log`, `§+Risks` (new), `§order`
export function pieceNames(d: Take, sectionsById: (id: string) => Piece | undefined, source?: Pieces): string[] {
  const label = (s: Piece | undefined) => s ? (s.title ? '# Title' : s.level === 0 ? '(text before the first heading)' : s.heading ?? '') : '?';
  return [...d.props, ...d.sections.map(id => `§${label(sectionsById(id))}`), ...d.added.map(i => `§+${label(source?.sections[i])}`), ...(d.order ? ['§order'] : [])];
}
// a value as stable text (object keys sorted), to compare property values
export function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(',')}]`;
  if (v && typeof v === 'object') return `{${Object.keys(v).sort().map(k => `${JSON.stringify(k)}:${stable((v as Record<string, unknown>)[k])}`).join(',')}}`;
  return JSON.stringify(v ?? null);
}
const sameSection = (a: Section, b: Section) => a.level === b.level && a.heading === b.heading && a.text === b.text && a.title === b.title;
export const propsOfText = (text: string): FrontMatter | null => {
  const info = getFrontMatterInfo(text); if (!info.exists) return null;
  try { const v: unknown = parseYaml(info.frontmatter); return v && typeof v === 'object' && !Array.isArray(v) ? v as FrontMatter : null; } catch { return null; }
};
export const bodyOfText = (text: string) => text.slice(frontMatterText(text).length);
// a stored note's sections as pieces
export const piecesOfRows = (props: FrontMatter | null, rows: readonly SectionRow[]): Pieces => ({ props, sections: rows.map(r => ({ ...sectionOfRow(r), id: r.id })) });
// pieces as section rows (for matching against them)
export const rowsOfPieces = (note: string, p: Pieces): SectionRow[] => p.sections.filter(s => s.id !== null).map((s, ord) => ({ id: s.id!, note, ord, level: s.level, heading: s.heading, text: s.text }));
// a text as pieces; its sections given IDs by matching them (decision 4) to `ref`'s, or by `ids` when they line up
export function piecesOf(text: string, ref?: Pieces | null, ids?: readonly (string | null)[]): Pieces {
  const props = propsOfText(text), title = titleOfProps(props), parsed = parseSections(bodyOfText(text), title);
  let got: (string | null)[];
  if (ids && ids.length === parsed.length) got = [...ids];
  else if (ref) got = matchSections(parsed, rowsOfPieces('', ref), title, titleOfProps(ref.props));
  else got = parsed.map(() => null);
  return { props, sections: parsed.map((s, i) => ({ ...s, id: got[i] ?? null })) };
}
// the text a note's pieces stand for (as the database writes a note: properties as YAML, then the body)
export function textOf(p: Pieces): string { return `---\n${stringifyYaml(p.props ?? {})}---\n${generateBody(p.sections, titleOfProps(p.props))}`; }
// the text of these pieces and the section IDs in the order the text parses into; null when the text does not parse back
// into the same sections (a section's text that changes where its neighbour starts, e.g. no final newline, an unclosed
// fence)
export function textWithIds(p: Pieces): { text: string; ids: (string | null)[] } | null {
  const text = textOf(p), back = parseSections(bodyOfText(text), titleOfProps(p.props));
  if (back.length !== p.sections.length || back.some((s, i) => !sameSection(s, p.sections[i]!))) return null;
  return { text, ids: p.sections.map(s => s.id) };
}

// ---------- which pieces differ ----------
// `b`'s sections must carry the IDs of `a`'s they were matched to (piecesOf(text, a))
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
// `target` (the database's note) with the pieces `take` names taken from `source` (the file, its sections matched to
// the base the take was worked out against). Properties: target's, with the taken keys set (or removed) as source has
// them. Sections: target's in their order with taken ones replaced, deleted or inserted (after the nearest section
// before them in the source that the result has); with `take.order` the source's order instead, target's sections the
// source does not name kept after their neighbour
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
      else if ((s.id === null || !byIdT.has(s.id)) && added.has(i)) out.push({ ...s, id: s.id !== null && !byIdT.has(s.id) ? null : s.id });
    });
    // the target's sections the source does not have and the take does not delete: kept after their neighbour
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
      if (src) out[k] = { ...src }; else out.splice(k, 1);
    }
    const placed = new Map<number, Piece>();
    for (const i of [...take.added].sort((x, y) => x - y)) {
      const s = source.sections[i]; if (!s) continue;
      const piece: Piece = { ...s, id: s.id !== null && byIdT.has(s.id) ? s.id : null };
      let at = 0;
      for (let j = i - 1; j >= 0; j--) {
        const p = placed.get(j) ?? (source.sections[j]!.id !== null ? out.find(o => o.id === source.sections[j]!.id) : undefined);
        if (p) { at = out.indexOf(p) + 1; break; }
      }
      out.splice(at, 0, piece); placed.set(i, piece);
    }
  }
  return { props, sections: out };
}

// ---------- where pieces are in a text ----------
export interface Place { from: number; to: number }
// `keys`: each top-level property's lines (null: the properties cannot be split into keys: then no property can be
// replaced in place); `yamlEnd`: where a new key goes (the start of the closing ---); each section's range, and for the
// title section where its text starts (after the `# Title` line)
export interface TextMap { keys: Map<string, Place> | null; yamlEnd: number | null; bodyStart: number; title: string | null; sections: (Place & { textFrom: number })[] }
export function mapOf(text: string): TextMap {
  const fm = frontMatterText(text), bodyStart = fm.length, props = propsOfText(text), title = titleOfProps(props);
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
  const sections: (Place & { textFrom: number })[] = [];
  let pos = bodyStart;
  for (const s of parseSections(text.slice(bodyStart), title)) {
    const line = s.title ? `# ${title ?? ''}\n`.length : 0;
    sections.push({ from: pos, textFrom: pos + line, to: pos + line + s.text.length });
    pos += line + s.text.length;
  }
  return { keys, yamlEnd, bodyStart, title, sections };
}
// one property as its YAML lines
const yamlOf = (k: string, v: unknown) => stringifyYaml({ [k]: v });

// The edits that bring the pieces of `file` (its text, its pieces matched to `base`) that `db` changed since `base` to
// the database's values, leaving every piece `skip` names (modified in the file) as it is. Returns the edits (against
// the file's text, in order, not overlapping) and the changed pieces that were not written (`kept`: modified in the
// file, or not placeable: properties that cannot be split into keys, a new order of sections)
export function edits(fileText: string, file: Pieces, base: Pieces, db: Pieces, skip: PieceDiff): { edits: Edit[]; kept: Take; changed: PieceDiff } {
  const changed = diff(base, db), map = mapOf(fileText), out: Edit[] = [], kept: Take = takeNothing();
  // properties: each key's lines replaced, removed or added (at the end of the properties)
  const skipProps = new Set(skip.props), dbProps = db.props ?? {}, doneProps: string[] = [];
  for (const k of changed.props) {
    if (skipProps.has(k) || skip.broken || !map.keys || map.yamlEnd === null) { kept.props.push(k); continue; }
    const at = map.keys.get(k), has = k in dbProps;
    if (at) out.push({ from: at.from, to: at.to, insert: has ? yamlOf(k, dbProps[k]) : '' });
    else if (has) out.push({ from: map.yamlEnd, to: map.yamlEnd, insert: yamlOf(k, dbProps[k]) });
    doneProps.push(k);
  }
  // sections: by ID where the file has them unmodified
  const skipSecs = new Set(skip.sections), fileIdx = new Map<string, number>();
  file.sections.forEach((s, i) => { if (s.id !== null) fileIdx.set(s.id, i); });
  const dbById = new Map<string, Piece>(); for (const s of db.sections) if (s.id !== null) dbById.set(s.id, s);
  const dbTitle = titleOfProps(db.props), replaced = new Set<number>();
  for (const id of changed.sections) {
    const i = fileIdx.get(id);
    if (i === undefined || skipSecs.has(id)) { kept.sections.push(id); continue; }
    const at = map.sections[i]!, now = dbById.get(id);
    out.push({ from: at.from, to: at.to, insert: now ? (now.title ? `# ${dbTitle ?? ''}\n${now.text}` : now.text) : '' });
    replaced.add(i);
  }
  // the `# Title` line follows the title property (when the file's title section is left as it is)
  if (doneProps.includes('title')) {
    const i = file.sections.findIndex(s => s.title);
    if (i >= 0 && !replaced.has(i)) { const at = map.sections[i]!; out.push({ from: at.from, to: at.textFrom, insert: `# ${dbTitle ?? ''}\n` }); }
  }
  // sections the database has that the base did not: inserted after the nearest section before them that the file has
  const baseIds = new Set(base.sections.map(s => s.id).filter((x): x is string => x !== null));
  const ins = new Map<number, string[]>();
  db.sections.forEach((s, j) => {
    if (s.id !== null && baseIds.has(s.id)) return;
    let pos = map.bodyStart;
    for (let k = j - 1; k >= 0; k--) { const p = db.sections[k]!; const fi = p.id !== null ? fileIdx.get(p.id) : undefined; if (fi !== undefined) { pos = map.sections[fi]!.to; break; } }
    const list = ins.get(pos) ?? []; list.push(s.title ? `# ${dbTitle ?? ''}\n${s.text}` : s.text); ins.set(pos, list);
  });
  for (const [pos, list] of ins) out.push({ from: pos, to: pos, insert: list.join('') });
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
  for (let i = out.length - 1; i >= 0; i--) if (out[i]!.from === out[i]!.to && !out[i]!.insert) out.splice(i, 1);
  out.sort((x, y) => x.from - y.from || x.to - y.to);
  // overlapping edits (should not happen: pieces do not overlap) are not applied at all
  for (let i = 1; i < out.length; i++) if (out[i]!.from < out[i - 1]!.to) return { edits: [], kept: takeAll(changed), changed };
  return { edits: out, kept, changed };
}
export function applyEdits(text: string, es: readonly Edit[]): string {
  let out = text;
  for (const e of [...es].sort((x, y) => y.from - x.from || y.to - x.to)) out = out.slice(0, e.from) + e.insert + out.slice(e.to);
  return out;
}
