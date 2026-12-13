// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// =====================================================================================================
// A notebook note's sections in Reading view (SQLite prototype round 5, phase 2; decisions 5-7; #329-331). A note's
// section headers are not in its text, so Obsidian does not draw them: the plugin draws them through its Markdown
// post-processor, the only public way into Reading view. Obsidian calls it for each block it renders and re-renders
// only the blocks whose text changed, so round 4 drew a block's headers once, when it was rendered, and an unchanged
// block kept headers that no longer belonged to it (item 53: headers twice, or missing; TODO.md 139 (a), (g)).
// Now every rendering of a note (ctx.docId) keeps the blocks Obsidian handed the post-processor, and after each call
// (and after the marks change) the plugin draws the headers of every one of them again from the marks of the text shown
// now: each block's place in the text comes from ctx.getSectionInfo(el), which Obsidian keeps up to date for blocks it
// did not re-render (measured in 1.15.1: p2/probe/explore2). A text change can also just drop blocks, with no block
// post-processed (Discard changes back to a shorter text: r5p2 H6b): each kept block carries a MarkdownRenderChild
// (ctx.addChild), which Obsidian unloads when the block leaves the page, and that redraws the rest. Only the elements
// Obsidian handed the plugin are changed
// (our headers inside them, our classes on them); Obsidian's page structure is not read.
// The same look as the editor (views/sectionLook.ts: nested frames, header rows shaded per level). Folding (#329): a
// header's fold arrow hides the blocks of its section (their content; its subsections' headers too) in this rendering
// only; not kept when the view is closed.
// Round 5, phase 3 (decision 3; #322): a task's log entries are part of its text in its working copy, after its sections;
// their headers (the Log's, with "+ Add progress note", and each entry's) are drawn the same way, from the page's outline
// (sections, then the Log at level 1 and its entries at level 2, as in the editor); an entry's header opens the entry.
// =====================================================================================================
import { MarkdownRenderChild } from 'obsidian';
import type { MarkdownPostProcessorContext } from 'obsidian';
import type { Mark } from '../objects/Section';
import { sectionHeader, sectionEnd, framedClasses, shown } from './sectionLook';
import { logHeader, entryHeader, LOG_ID } from './logLook';
import type { EntryInfo } from './logLook';

export interface ReadingHost {
  marksOf(path: string, text: string): Mark[];  // the marks of this text of the note ([]: none known, e.g. changed outside)
  note(event: string, extra: unknown): void;     // the plugin's log
  // round 5, phase 3: a task's Log
  hasLog(path: string): boolean;
  entry(id: string): EntryInfo;
  canAdd(path: string): boolean;
  addEntry(path: string): void;
  openEntry(id: string, e: MouseEvent): void;
}
interface Rendering { path: string; blocks: Map<HTMLElement, MarkdownPostProcessorContext>; folded: Set<string>; timer: number | null; tries: number }
// one item of the page's outline (a section, the Log, an entry) and the line it starts on
interface Line { id: string; level: number; name: string; kind: 'section' | 'log' | 'entry'; line: number }
interface TextInfo { text: string; lines: string[]; marks: Line[]; count: number }
const OURS = ':scope > .pn-sec-rv, :scope > .pn-sec-end-rv, :scope > .pn-logh-rv, :scope > .pn-entry-rv';

export class ReadingSections {
  host: ReadingHost;
  docs = new Map<string, Rendering>();
  texts = new Map<string, TextInfo>();     // per note: the last text shown and its marks with their lines
  drawn = new WeakMap<HTMLElement, string>(); // what a block holds now (skipped when the same)
  constructor(host: ReadingHost) { this.host = host; }

  // the post-processor: this block is kept for its rendering; its headers drawn now, every block's again right after
  add(el: HTMLElement, ctx: MarkdownPostProcessorContext) {
    let d = this.docs.get(ctx.docId);
    if (!d || d.path !== ctx.sourcePath) { d = { path: ctx.sourcePath, blocks: new Map(), folded: new Set(), timer: null, tries: 0 }; this.docs.set(ctx.docId, d); }
    if (!d.blocks.has(el)) {
      const docId = ctx.docId, c = new MarkdownRenderChild(el);
      c.register(() => { const x = this.docs.get(docId); if (x?.blocks.get(el) === ctx) { x.blocks.delete(el); this.schedule(docId); } });
      ctx.addChild(c);
    }
    d.blocks.set(el, ctx);
    this.redrawDoc(ctx.docId, el);
    this.schedule(ctx.docId);
  }
  // the marks of a note changed with no change to its text (our UI), or its file changed: every rendering of it drawn
  // again, now and (Obsidian may not have the new text in its renderings yet) until they settle
  redraw(path: string) { this.texts.delete(path); for (const [id, d] of this.docs) if (d.path === path) { this.redrawDoc(id); this.schedule(id); } }
  forget(path: string) { this.texts.delete(path); }
  // round 5, phase 3: every rendering of a note with a Log drawn again (an entry's date, type or title changed; blocks
  // whose headers are the same are skipped)
  redrawLogs() { for (const [id, d] of this.docs) if (this.host.hasLog(d.path)) this.redrawDoc(id); }
  toggle(docId: string, sid: string) {
    const d = this.docs.get(docId); if (!d) return;
    if (d.folded.has(sid)) d.folded.delete(sid); else d.folded.add(sid);
    this.host.note('reading-fold', { path: d.path, id: sid, folded: d.folded.has(sid) });
    this.redrawDoc(docId);
  }
  // a pass over the whole rendering right after; while a block still has no place in the text shown (Obsidian not done
  // rendering or loading the text), again every 100 ms, for at most a second
  private schedule(docId: string, retry = false) {
    const d = this.docs.get(docId); if (!d) return;
    if (!retry) d.tries = 0;
    if (d.timer !== null) return;
    d.timer = window.setTimeout(() => { d.timer = null; if (this.redrawDoc(docId) && d.tries++ < 10) window.setTimeout(() => this.schedule(docId, true), 100); }, 0);
  }
  private textInfo(path: string, text: string): TextInfo {
    const c = this.texts.get(path); if (c && c.text === text) return c;
    const marks = this.host.marksOf(path, text), starts: number[] = [0];
    for (let i = text.indexOf('\n'); i >= 0; i = text.indexOf('\n', i + 1)) starts.push(i + 1);
    const lineOf = (pos: number) => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid]! <= pos) lo = mid; else hi = mid - 1; } return lo; };
    const lines = text.split('\n'), out: Line[] = marks.filter(m => !m.entry).map(m => ({ id: m.id, level: m.level, name: m.name, kind: 'section', line: lineOf(m.pos) }));
    const ents = marks.filter(m => m.entry);
    // (the Log with no entries goes after the last block, whatever its last line)
    if (marks.length && this.host.hasLog(path)) out.push({ id: LOG_ID, level: 1, name: 'Log', kind: 'log', line: ents.length ? lineOf(ents[0]!.pos) : lines.length });
    for (const m of ents) out.push({ id: m.id, level: 2, name: '', kind: 'entry', line: lineOf(m.pos) });
    const n: TextInfo = { text, lines, marks: out, count: ents.length };
    // (a text whose marks are not known yet is looked up again next time: they may be known by then)
    if (marks.length) this.texts.set(path, n); else this.texts.delete(path);
    return n;
  }
  // every kept block of a rendering (or only `only`) drawn from the marks of the text shown now. Returns true when a block
  // still in the page had no place in the text yet (Obsidian not done rendering): tried again shortly
  private redrawDoc(docId: string, only?: HTMLElement): boolean {
    const d = this.docs.get(docId); if (!d) return false;
    const live: { el: HTMLElement; s: { lineStart: number; lineEnd: number; text: string } }[] = []; let pending = false;
    for (const [el, ctx] of d.blocks) {
      const s = ctx.getSectionInfo(el);
      if (!s) { if (el.isConnected) pending = true; else d.blocks.delete(el); continue; }
      live.push({ el, s });
    }
    if (!d.blocks.size) { this.docs.delete(docId); return false; }
    if (!live.length) return pending;
    // (each block read against the text it was placed in: while Obsidian renders a changed text, the blocks it has not
    // reached yet may still say the old one; the pass right after the render sees one text)
    const shownOf = new Map<string, ReturnType<typeof shown>>();
    // a block's content belongs to the last section starting at or before its last line; it is hidden when that section
    // is not shown or is folded
    for (const { el, s } of live) {
      if (only && el !== only) continue;
      const t = this.textInfo(d.path, s.text), lines = t.lines, marks = t.marks, path = d.path;
      if (!s.text || s.lineStart >= lines.length) { pending = true; continue; }
      let sh = shownOf.get(s.text); if (!sh) { sh = shown(marks, d.folded); shownOf.set(s.text, sh); }
      let prev = Math.min(s.lineStart, lines.length) - 1; while (prev >= 0 && !(lines[prev] ?? '').trim()) prev--;
      let next = s.lineEnd + 1; while (next < lines.length && !(lines[next] ?? '').trim()) next++;
      const last = next >= lines.length;
      const before: number[] = [], after: number[] = [];
      marks.forEach((m, k) => { if (m.line > prev && m.line <= s.lineEnd) before.push(k); else if (last && m.line > s.lineEnd) after.push(k); });
      let own = -1; marks.forEach((m, k) => { if (m.line <= s.lineEnd) own = k; });
      const hideContent = own >= 0 && (!sh.visible[own] || d.folded.has(marks[own]!.id));
      const depth = own >= 0 ? marks[own]!.level : 0;
      const infoOf = (k: number) => marks[k]!.kind === 'entry' ? this.host.entry(marks[k]!.id) : marks[k]!.kind === 'log' ? [t.count, this.host.canAdd(path)] : null;
      const keyOf = (k: number) => [marks[k]!.id, marks[k]!.name, marks[k]!.level, sh.visible[k], sh.prev[k], d.folded.has(marks[k]!.id), infoOf(k)];
      const key = JSON.stringify([before.map(keyOf), after.map(keyOf), depth, hideContent, last ? sh.endDepth : -1]);
      if (this.drawn.get(el) === key && el.querySelectorAll(OURS).length === before.length + after.length + (last && sh.endDepth > 0 ? 1 : 0)) continue;
      this.drawn.set(el, key);
      el.querySelectorAll(OURS).forEach(x => x.remove());
      el.removeClass('pn-rvb', 'pn-framed', 'pn-rv-hide', 'pn-d0', 'pn-d1', 'pn-d2', 'pn-d3', 'pn-d4', 'pn-d5', 'pn-d6');
      el.addClass('pn-rvb', ...framedClasses(depth)); if (hideContent) el.addClass('pn-rv-hide');
      const header = (k: number) => {
        const m = marks[k]!, folded = d.folded.has(m.id), onFold = () => this.toggle(docId, m.id);
        const h = m.kind === 'log' ? logHeader(el.ownerDocument, { prev: sh.prev[k]!, folded, reading: true, count: t.count, canAdd: this.host.canAdd(path), onFold, onAdd: () => this.host.addEntry(path) })
          : m.kind === 'entry' ? entryHeader(el.ownerDocument, { id: m.id, info: this.host.entry(m.id), prev: sh.prev[k]!, folded, reading: true, onFold, onOpen: e => this.host.openEntry(m.id, e) })
          : sectionHeader(el.ownerDocument, { id: m.id, level: m.level, name: m.name, prev: sh.prev[k]!, folded, reading: true, onFold });
        if (!sh.visible[k]) h.addClass('pn-hidden');
        return h;
      };
      // headers before the block's content (after the drawn block at the top, when it is here), the rest after it
      const firstContent = [...Array.from(el.children)].find(c => !c.classList.contains('pn-page-top')) ?? null;
      for (const k of before) el.insertBefore(header(k), firstContent);
      for (const k of after) el.append(header(k));
      if (last && sh.endDepth > 0) el.append(sectionEnd(el.ownerDocument, sh.endDepth, true));
      if (before.length || after.length) this.host.note('section-headers', { lines: [s.lineStart, s.lineEnd], before: before.map(k => marks[k]!.name || marks[k]!.id), after: after.map(k => marks[k]!.name || marks[k]!.id) });
    }
    return pending;
  }
}
