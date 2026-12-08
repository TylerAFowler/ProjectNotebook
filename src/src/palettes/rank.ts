// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { prepareFuzzySearch, renderMatches } from 'obsidian';
import type { SearchMatches, SearchResult } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import { KNOWLEDGE, TYPE_LABEL } from '../shared/constants';
import { toArray } from '../shared/util';


// ---------- search: title, aliases and the type word; never the ID; archived only when asked ----------
// a found note (rank, recent and open-task rows); `create` rows offer a new task
export interface FoundRow { id: string; proj: string | null; matches?: SearchMatches | null; archived?: boolean; recent?: boolean; score?: number; create?: undefined }
export type JumpRow = FoundRow | { create: string; proj: string | null; id?: undefined; matches?: undefined; archived?: undefined; recent?: undefined };
// the projects and areas a note belongs to (itself for a project or area), for search
export function homesOfAny(plugin: ProjectNotebook, id: string) { const n = plugin.nameOf(id); if (n === 'Project' || n === 'Area') return [id]; if (n === 'Task' || n === 'Meeting' || KNOWLEDGE.includes(n as typeof KNOWLEDGE[number])) return plugin.containersOf(id); return []; }
export function rank(plugin: ProjectNotebook, q: string, curProject: string | null, includeArchived: boolean) {
  q = q.trim(); if (!q) return [];
  const fz = prepareFuzzySearch(q), out: FoundRow[] = [];
  for (const [id] of plugin.store.files) {
    const n = plugin.nameOf(id); if (!n) continue;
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
export function renderRow(plugin: ProjectNotebook, it: JumpRow, el: HTMLElement) {
  if (it.create) { el.createDiv({ cls: 'pn-jb-title', text: `＋ New task “${it.create}”` }); el.createDiv({ cls: 'pn-jb-sub', text: (it.proj ? `in ${plugin.titleOf(it.proj)}` : 'no project or area (Warnings)') + ' · opens the form' }); return; }
  const fm = plugin.frontMatter(it.id!);
  const tl = el.createDiv({ cls: 'pn-jb-title' }); renderMatches(tl, plugin.titleOf(it.id!), it.matches ?? null);
  if (fm.done === true) tl.createSpan({ cls: 'pn-jb-done', text: ' ✓ done' });
  if (it.archived) tl.createSpan({ cls: 'pn-jb-done', text: ' (archived)' });
  el.createDiv({ cls: 'pn-jb-sub', text: [TYPE_LABEL[plugin.nameOf(it.id!)!], it.proj && it.proj !== it.id ? plugin.titleOf(it.proj) : null, it.recent ? 'recent' : null].filter(Boolean).join(' · ') });
}
export function recentItems(plugin: ProjectNotebook, exclude: string | null | undefined, arch: boolean): FoundRow[] { return plugin.nav.recent.map(r => r.id).filter(id => id !== exclude && plugin.exists(id) && plugin.nameOf(id) && (arch || !plugin.archived(id))).slice(0, 7).map(id => ({ id, proj: homesOfAny(plugin, id)[0] || null, recent: true, arch: plugin.archived(id) })); }
// the archive check box of the Navigation palette and @@ (tools follow the open page; Alt+A switches it)
export const pageIsArchived = (plugin: ProjectNotebook, id: string | null | undefined) => !!id && !!plugin.nameOf(id) && plugin.archived(id);
