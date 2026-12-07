// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { MarkdownRenderChild } from 'obsidian';
import type { App } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import { nearView, DRAW } from './draw';
import { PageLayouts } from './PageLayouts';
import { TaskList } from './TaskList';
import type { ListCfg } from './TaskList';
import { ViewLayouts } from './ViewLayouts';

type PN = ProjectNotebook;
// what the plugin keeps redrawing: the blocks and the task lists in them
export type LiveChild = Block | TaskList;

// =====================================================================================================
// Step 11: what the plugin draws. An object's note holds one ```pn-view``` block and a fixed page one ```pn-page```
// block; the plugin draws everything into it from the type (a plugin update changes a page without rewriting it).
// A Block is a list of parts; each part works out a small spec and is redrawn only when the spec changes. Task lists
// are TaskList children with their own drill-down.
// =====================================================================================================
interface PartOpts { cls?: string; h3?: boolean; always?: boolean }
// a part's spec is any JSON-able value; it is drawn again only when it changes
interface Part<S = unknown> { wrap: HTMLDivElement; h: HTMLElement | null; body: HTMLDivElement; spec: () => S | null | undefined; draw(s: S, el: HTMLDivElement, part: Part<S>): void; sig: string | null; shown: Set<string>; opts: PartOpts }
// the filters of a fixed page (each page uses some)
interface PageState { q?: string; area?: string; scope?: string; kind?: string; home?: string; arch: boolean }
export class Block extends MarkdownRenderChild {
  declare P: PN; declare app: App; declare mode: 'view' | 'page'; declare cfg: Record<string, unknown>; declare id: string; declare parts: Part[];
  declare lists: { tl: TaskList; wrap: HTMLDivElement; opts: { hideEmpty?: boolean } }[]; declare showOther: Map<string, boolean>;
  declare root: HTMLDivElement; declare io: IntersectionObserver; declare dirty: boolean; declare state: PageState;
  constructor(P: PN, el: HTMLElement, sourcePath: string, mode: 'view' | 'page', cfg?: Record<string, unknown> | null) { super(el); this.P = P; this.app = P.app; this.mode = mode; this.cfg = cfg || {}; this.id = sourcePath.split('/').pop()!.replace(/\.md$/, ''); this.parts = []; this.lists = []; this.showOther = new Map(); }
  // the page's state: an object's own; a view is active, apart from the Archive page
  pageArch() { return this.mode === 'view' ? this.P.archived(this.id) : this.P.pageKeyOf(this.id) === 'archive'; }
  onload() {
    const P = this.P; P.live.add(this);
    this.root = this.containerEl.createDiv({ cls: 'pn-block' }); this.root.dataset.id = this.id;
    try { (this.mode === 'page' ? PageLayouts : ViewLayouts)(this); } catch (e) { console.error(e); this.root.createDiv({ cls: 'pn-err', text: 'This page could not be drawn: ' + (e as Error).message }); }
    this.io = new IntersectionObserver(es => { if (this.dirty && es.some(e => e.isIntersecting)) this.update(); }, { rootMargin: '400px' });
    this.io.observe(this.root); this.register(() => this.io.disconnect());
    this.update(true);
  }
  onunload() { this.P.live.delete(this); }
  stateKey(): string | null { return null; }
  // a part: a heading (optional) and a body redrawn from its spec
  part<S>(heading: string | null, spec: () => S | null | undefined, draw: (s: S, el: HTMLDivElement, part: Part<S>) => void, opts: PartOpts = {}) {
    const wrap = this.root.createDiv({ cls: 'pn-part' + (opts.cls ? ' ' + opts.cls : '') });
    const h = heading ? wrap.createEl(opts.h3 ? 'h3' : 'h2', { cls: 'pn-h', text: heading }) : null;
    const body = wrap.createDiv(); const p: Part<S> = { wrap, h, body, spec, draw, sig: null, shown: new Set(), opts }; this.parts.push(p as Part); return p;
  }
  list(heading: string | null, cfg: ListCfg, opts: { hideEmpty?: boolean } = {}) {
    const wrap = this.root.createDiv({ cls: 'pn-part' });
    if (heading) wrap.createEl('h2', { cls: 'pn-h', text: heading });
    const tl = new TaskList(this.P, wrap.createDiv(), cfg, this.id);
    if (opts.hideEmpty) tl.parentBlock = () => wrap.toggle(!!tl.rowCount || !!tl.stack.length);
    this.addChild(tl); this.lists.push({ tl, wrap, opts }); return tl;
  }
  update(force?: boolean) {
    if (!force && !nearView(this.root)) { this.dirty = true; return; }
    this.dirty = false;
    if (this.mode === 'view' && !this.P.exists(this.id)) return;
    DRAW.arch = this.pageArch() ? null : false;
    // a note whose properties cannot be read shows only its property error bar (nothing is read from it)
    const broken = this.mode === 'view' && this.P.store.broken.has(this.id);
    for (const l of this.lists) l.wrap.toggle(!broken && (!l.opts.hideEmpty || !!l.tl.rowCount || !!l.tl.stack.length));
    for (const p of this.parts) {
      if (broken && !p.opts.always) { p.wrap.hide(); p.sig = null; continue; }
      let s: unknown; try { s = p.spec(); } catch (e) { console.error(e); s = { err: (e as Error).message }; }
      if (s === null || s === undefined) { p.wrap.hide(); p.sig = null; continue; }
      p.wrap.show();
      const sig = JSON.stringify(s); if (sig === p.sig) continue; p.sig = sig;
      p.body.empty(); p.shown = new Set();
      if ((s as { err?: string }).err) { p.body.createDiv({ cls: 'pn-err', text: (s as { err: string }).err }); continue; }
      try { p.draw(s, p.body, p); } catch (e) { console.error(e); p.body.createDiv({ cls: 'pn-err', text: (e as Error).message }); }
    }
    DRAW.arch = null;
  }
  wouldShow(id: string): boolean { return this.parts.some(p => p.shown.has(id)) || this.lists.some(l => l.tl.wouldShow(id)); }
}
