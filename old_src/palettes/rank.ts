// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { prepareFuzzySearch, renderMatches, getFrontMatterInfo } from 'obsidian';
import type { SearchMatches, SearchResult } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import { KNOWLEDGE, TYPE_LABEL } from '../shared/constants';
import { toArray } from '../shared/util';


// ==== GROUP: Rows and fuzzy rank ====
// What: found rows, snippets, the homes of a note, the fuzzy rank over titles, aliases and type words
// Kind: Queries (search)
// Why grouped: the older fuzzy search, kept for @@ and as the fallback
// a found note (rank, recent and open-task rows); `create` rows offer a new task
export interface FoundRow { id: string; proj: string | null; matches?: SearchMatches | null; archived?: boolean; recent?: boolean; score?: number; snippet?: Snippet; create?: undefined }
// a few words of a note's body around what was found (body-text hits), with the found words to highlight
export interface Snippet { text: string; matches: SearchMatches }
export type JumpRow = FoundRow | { create: string; proj: string | null; id?: undefined; matches?: undefined; archived?: undefined; recent?: undefined; snippet?: undefined };
// the projects and areas a note belongs to (itself for a project or area), for search
export function homesOfAny(plugin: ProjectNotebook, id: string) { const n = plugin.nameOf(id); if (n === 'Project' || n === 'Area') return [id]; if (n === 'Task' || n === 'Meeting' || KNOWLEDGE.includes(n as typeof KNOWLEDGE[number])) return plugin.containersOf(id); return []; }
export function rank(plugin: ProjectNotebook, q: string, curProject: string | null, includeArchived: boolean) {
  // fuzzy over titles, aliases and the type word, never the ID; archived only when asked. Kept for @@; the Navigation
  // palette uses `findNotes` below
  q = q.trim(); if (!q) return [];
  const fz = prepareFuzzySearch(q), out: FoundRow[] = [];
  for (const id of plugin.store.ids()) {
    const n = plugin.nameOf(id); if (!n || !plugin.listed(id)) continue;
    const arch = plugin.archived(id); if (arch && !includeArchived) continue;
    const fm = plugin.frontMatter(id), t = plugin.titleOf(id), al = toArray(fm.aliases).map(String);
    let best: SearchResult | null = null, on: string | null = null;
    for (const s of [t, ...al, `${TYPE_LABEL[n]} ${t}`]) { const r = fz(s); if (r && (!best || r.score > best.score)) { best = r; on = s; } }
    if (!best) continue;
    const homes = homesOfAny(plugin, id), proj = curProject && homes.includes(curProject) ? curProject : homes[0] || null; let score = best.score;
    if (curProject && proj === curProject) score += 2;
    if (fm.done === true) score -= 1; if (arch) score -= 1;
    out.push({ id, score, matches: on === t ? best.matches : null, proj, archived: arch });
  }
  return out.sort((a, b) => b.score! - a.score!);
}
// ==== END GROUP: Rows and fuzzy rank ====
// ==== GROUP: Database search ====
// What: the Navigation palette's search over the database's search table, with word helpers and snippets
// Kind: Queries (search)
// Why grouped: findNotes and its helpers
export function findNotes(plugin: ProjectNotebook, q: string, curProject: string | null, includeArchived: boolean, limit = 15): FoundRow[] {
  // every piece of the typed text (split at spaces) must be in the note's title, aliases, type word or body, as a word
  // or the start of one. A blocked working copy, or a note of ours with no row yet, is matched against its file
  // instead, by the same rule in code. Order: found in the title, aliases or type word before found only in the body;
  // then the current project's or area's; then not done and not archived; then bm25. Archived ones only when asked.
  // When nothing is found that way, the fuzzy `rank` answers instead
  q = q.trim(); const db = plugin.database; if (!q || !db) return [];
  const store = plugin.store, pieces = q.split(/\s+/).map(wordsOf).filter(p => p.length);
  const hits: { id: string; named: boolean; score: number; body?: string }[] = [];
  // an open note whose file has modified sections is matched against its file too (the search table
  // has its committed text)
  const fromFile = (id: string) => store.fileTruth.has(id) || store.textPending.has(id);
  // log entries are not in search (UNLISTED)
  for (const h of db.search(q)) if (!fromFile(h.id) && plugin.listed(h.id)) hits.push(h);
  if (pieces.length) for (const id of store.ids()) {
    if (store.held.has(id) && !fromFile(id)) continue;
    const n = plugin.nameOf(id); if (!n || !plugin.listed(id)) continue;
    const text = plugin.transactions.readText(store.pathOf(id)); if (text === null) continue;
    const info = getFrontMatterInfo(text), body = text.slice(info.contentStart);
    const names = [wordsOf(plugin.titleOf(id)), ...toArray(store.frontMatter(id)?.aliases).map(a => wordsOf(String(a))), [TYPE_LABEL[n] ?? '']];
    const inNames = (p: string[]) => names.some(w => pieceIn(p, w)), bodyWords = wordsOf(body);
    if (!pieces.every(p => inNames(p) || pieceIn(p, bodyWords))) continue;
    hits.push({ id, named: pieces.every(inNames), score: 0, body });
  }
  if (!hits.length) return rank(plugin, q, curProject, includeArchived).slice(0, limit);
  const ranked: { h: typeof hits[number]; proj: string | null; arch: boolean; order: number[] }[] = [];
  for (const h of hits) {
    const arch = plugin.archived(h.id); if (arch && !includeArchived) continue;
    const homes = homesOfAny(plugin, h.id), proj = curProject && homes.includes(curProject) ? curProject : homes[0] || null;
    const done = plugin.frontMatter(h.id).done === true;
    ranked.push({ h, proj, arch, order: [h.named ? 0 : 1, curProject && proj === curProject ? 0 : 1, (done ? 1 : 0) + (arch ? 1 : 0), h.score] });
  }
  ranked.sort((a, b) => { for (let i = 0; i < a.order.length; i++) if (a.order[i] !== b.order[i]) return a.order[i]! - b.order[i]!; return 0; });
  const tokens = pieces.flat();
  return ranked.slice(0, limit).map(({ h, proj, arch }) => {
    const r: FoundRow = { id: h.id, proj, archived: arch, score: h.score, matches: h.named ? wordMatches(plugin.titleOf(h.id), tokens) : null };
    if (!h.named) { const body = h.body ?? bodyOf(plugin, h.id), s = body ? snippetOf(body, tokens) : null; if (s) r.snippet = s; }
    return r;
  });
}
// words as FTS5's default tokenizer (unicode61) makes them: letters and numbers, lower case, accents removed
function wordsOf(s: string): string[] { return s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().match(/[\p{L}\p{N}\p{Co}]+/gu) ?? []; }
// a typed piece (its words) found in a list of words: in a row, the last one as the start of a word (FTS5's "piece"*)
function pieceIn(p: string[], ws: string[]) { for (let i = 0; i + p.length <= ws.length; i++) if (p.every((t, j) => j === p.length - 1 ? ws[i + j]!.startsWith(t) : ws[i + j] === t)) return true; return false; }
// the parts of a text to highlight: each word that starts with a typed word (that start only)
function wordMatches(text: string, tokens: string[]): SearchMatches {
  const out: SearchMatches = [];
  for (const m of text.matchAll(/[\p{L}\p{N}\p{M}\p{Co}]+/gu)) { const w = wordsOf(m[0])[0] ?? '', t = tokens.filter(x => w.startsWith(x)).sort((a, b) => b.length - a.length)[0]; if (t) out.push([m.index, m.index + Math.min(t.length, m[0].length)]); }
  return out;
}
// an object's body from the database
function bodyOf(plugin: ProjectNotebook, id: string): string | null {
  const db = plugin.database, type = db?.typeOf(id), t = type ? plugin.layout.objectOfType(type) : null; if (!db || !t) return null;
  const b = db.row(t.name, { id })?.body; return typeof b === 'string' ? b : null;
}
// about 80 characters of the body around the first word found (code blocks left out, heading marks dropped)
function snippetOf(body: string, tokens: string[]): Snippet | null {
  const plain = body.replace(/^(```|~~~)[\s\S]*?^\1[^\n]*$/gm, ' ').replace(/^#{1,6}\s+/gm, '').replace(/\s+/g, ' ').trim();
  const first = wordMatches(plain, tokens)[0]; if (!first) return null;
  let a = Math.max(0, first[0] - 30), b = Math.min(plain.length, first[0] + 50);
  if (a > 0) a = plain.indexOf(' ', a) + 1 || a; if (b < plain.length) b = plain.lastIndexOf(' ', b) > first[1] ? plain.lastIndexOf(' ', b) : b;
  const pre = a > 0 ? '…' : '', text = pre + plain.slice(a, b) + (b < plain.length ? '…' : '');
  return { text, matches: wordMatches(plain.slice(a, b), tokens).map(([x, y]) => [x + pre.length, y + pre.length]) };
}
// ==== END GROUP: Database search ====
// ==== GROUP: Rows drawn and recent items ====
// What: a found row drawn, recent items, the archive check box state
// Kind: Views (palette rows)
// Why grouped: shared by both palettes and @@
export function renderRow(plugin: ProjectNotebook, it: JumpRow, el: HTMLElement) {
  if (it.create) { el.createDiv({ cls: 'pn-jb-title', text: `＋ New task “${it.create}”` }); el.createDiv({ cls: 'pn-jb-sub', text: (it.proj ? `in ${plugin.titleOf(it.proj)}` : 'no project or area (Warnings)') + ' · opens the form' }); return; }
  const fm = plugin.frontMatter(it.id!);
  const tl = el.createDiv({ cls: 'pn-jb-title' }); renderMatches(tl, plugin.titleOf(it.id!), it.matches ?? null);
  if (fm.done === true) tl.createSpan({ cls: 'pn-jb-done', text: ' ✓ done' });
  if (it.archived) tl.createSpan({ cls: 'pn-jb-done', text: ' (archived)' });
  el.createDiv({ cls: 'pn-jb-sub', text: [TYPE_LABEL[plugin.nameOf(it.id!)!], it.proj && it.proj !== it.id ? plugin.titleOf(it.proj) : null, it.recent ? 'recent' : null].filter(Boolean).join(' · ') });
  if (it.snippet) renderMatches(el.createDiv({ cls: 'pn-jb-sub pn-jb-snippet' }), it.snippet.text, it.snippet.matches);
}
export function recentItems(plugin: ProjectNotebook, exclude: string | null | undefined, arch: boolean): FoundRow[] { return plugin.nav.recent.map(r => r.id).filter(id => id !== exclude && plugin.exists(id) && plugin.listed(id) && (arch || !plugin.archived(id))).slice(0, 7).map(id => ({ id, proj: homesOfAny(plugin, id)[0] || null, recent: true, arch: plugin.archived(id) })); }
// the archive check box of the Navigation palette and @@ (tools follow the open page; Alt+A switches it)
export const pageIsArchived = (plugin: ProjectNotebook, id: string | null | undefined) => !!id && !!plugin.nameOf(id) && plugin.archived(id);
// ==== END GROUP: Rows drawn and recent items ====
