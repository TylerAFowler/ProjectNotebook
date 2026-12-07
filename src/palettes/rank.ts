// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { prepareFuzzySearch, renderMatches } from 'obsidian';
import type { SearchMatches, SearchResult } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import { KNOWLEDGE, TYPE_LABEL } from '../shared/constants';
import { arr } from '../shared/util';

type PN = ProjectNotebook;

// ---------- search: title, aliases and the type word; never the ID; archived only when asked ----------
// a found note (rank, recent and open-task rows); `create` rows offer a new task
export interface FoundRow { id: string; proj: string | null; matches?: SearchMatches | null; arch?: boolean; recent?: boolean; score?: number; create?: undefined }
export type JumpRow = FoundRow | { create: string; proj: string | null; id?: undefined; matches?: undefined; arch?: undefined; recent?: undefined };
// the projects and areas a note belongs to (itself for a project or area), for search
export function homesOfAny(P: PN, id: string) { const n = P.nameOf(id); if (n === 'Project' || n === 'Area') return [id]; if (n === 'Task' || n === 'Meeting' || KNOWLEDGE.includes(n as typeof KNOWLEDGE[number])) return P.containersOf(id); return []; }
export function rank(P: PN, q: string, curProject: string | null, includeArchived: boolean) {
  q = q.trim(); if (!q) return [];
  const fz = prepareFuzzySearch(q), out: FoundRow[] = [];
  for (const [id] of P.store.files) {
    const n = P.nameOf(id); if (!n) continue;
    const arch = P.archived(id); if (arch && !includeArchived) continue;
    const fm = P.fm(id), t = P.titleOf(id), al = arr(fm.aliases).map(String);
    let best: SearchResult | null = null, on: string | null = null;
    for (const s of [t, ...al, `${TYPE_LABEL[n]} ${t}`]) { const r = fz(s); if (r && (!best || r.score > best.score)) { best = r; on = s; } }
    if (!best) continue;
    const homes = homesOfAny(P, id), proj = curProject && homes.includes(curProject) ? curProject : homes[0] || null; let score = best.score;
    if (curProject && proj === curProject) score += 2;
    if (fm.done === true) score -= 1; if (arch) score -= 1;
    out.push({ id, score, matches: on === t ? best.matches : null, proj, arch });
  }
  return out.sort((a, b) => b.score! - a.score!);
}
export function renderRow(P: PN, it: JumpRow, el: HTMLElement) {
  if (it.create) { el.createDiv({ cls: 'pn-jb-title', text: `＋ New task “${it.create}”` }); el.createDiv({ cls: 'pn-jb-sub', text: (it.proj ? `in ${P.titleOf(it.proj)}` : 'no project or area (Warnings)') + ' · opens the form' }); return; }
  const fm = P.fm(it.id!);
  const tl = el.createDiv({ cls: 'pn-jb-title' }); renderMatches(tl, P.titleOf(it.id!), it.matches ?? null);
  if (fm.done === true) tl.createSpan({ cls: 'pn-jb-done', text: ' ✓ done' });
  if (it.arch) tl.createSpan({ cls: 'pn-jb-done', text: ' (archived)' });
  el.createDiv({ cls: 'pn-jb-sub', text: [TYPE_LABEL[P.nameOf(it.id!)!], it.proj && it.proj !== it.id ? P.titleOf(it.proj) : null, it.recent ? 'recent' : null].filter(Boolean).join(' · ') });
}
export function recentItems(P: PN, exclude: string | null | undefined, arch: boolean): FoundRow[] { return P.nav.recent.map(r => r.id).filter(id => id !== exclude && P.exists(id) && P.nameOf(id) && (arch || !P.archived(id))).slice(0, 7).map(id => ({ id, proj: homesOfAny(P, id)[0] || null, recent: true, arch: P.archived(id) })); }
// the archive check box of the Navigation palette and @@ (tools follow the open page; Alt+A switches it)
export const pageIsArchived = (P: PN, id: string | null | undefined) => !!id && !!P.nameOf(id) && P.archived(id);
