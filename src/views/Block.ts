// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { MarkdownRenderChild } from 'obsidian';
import type { App } from 'obsidian';
import type ProjectNotebook from '../ProjectNotebook';
import { nearView, DRAW } from './draw';
import { Index } from './Index';
import { TaskList } from './TaskList';
import type { ListConfig } from './TaskList';
import { Dashboard } from './Dashboard';
import { idOfPath } from '../shared/util';

// what the plugin keeps redrawing: the blocks and the task lists in them
export type LiveChild = Block | TaskList;

// =====================================================================================================
// Step 11: what the plugin draws. An object's note holds one ```pn-view``` block and a fixed page one ```pn-page```
// block; the plugin draws everything into it from the type (a plugin update changes a page without rewriting it).
// Round 5, phase 1 (decisions 1, 2): an object's note holds no block any more; the plugin draws its Block at the top of
// the note's page, outside the text (editor/pageLayout.ts in the editor, ProjectNotebook.drawPageTop in Reading view).
// A note whose properties cannot be read keeps every part of its page, its property error bar first.
// Round 3: the views' pages (`.pnview`) are drawn by PageView with a page Block of their own (no Markdown).
// A Block is a list of parts; each part works out a small spec and is redrawn only when the spec changes. Task lists
// are TaskList children with their own drill-down.
// =====================================================================================================
interface PartOptions { className?: string; h3?: boolean }
// a part's spec is any JSON-able value; it is drawn again only when it changes
interface Part<S = unknown> { wrapper: HTMLDivElement; heading: HTMLElement | null; body: HTMLDivElement; specification: () => S | null | undefined; draw(s: S, el: HTMLDivElement, part: Part<S>): void; signature: string | null; shown: Set<string>; options: PartOptions }
// the filters of a fixed page (each page uses some)
interface PageState { query?: string; area?: string; scope?: string; kind?: string; home?: string; includeArchive: boolean }
export class Block extends MarkdownRenderChild {
  declare plugin: ProjectNotebook; declare app: App; declare mode: 'view' | 'page'; declare config: Record<string, unknown>; declare id: string; declare parts: Part[];
  declare lists: { taskList: TaskList; wrapper: HTMLDivElement; options: { hideEmpty?: boolean } }[]; declare showOther: Map<string, boolean>;
  declare root: HTMLDivElement; declare observer: IntersectionObserver; declare dirty: boolean; declare state: PageState;
  constructor(plugin: ProjectNotebook, el: HTMLElement, sourcePath: string, mode: 'view' | 'page', cfg?: Record<string, unknown> | null) { super(el); this.plugin = plugin; this.app = plugin.app; this.mode = mode; this.config = cfg || {}; this.id = idOfPath(sourcePath); this.parts = []; this.lists = []; this.showOther = new Map(); }
  // the page's state: an object's own; a view is active, apart from the Archive page
  pageArchived() { return this.mode === 'view' ? this.plugin.archived(this.id) : this.plugin.pageKeyOf(this.id) === 'archive'; }
  onload() {
    const plugin = this.plugin; plugin.live.add(this);
    this.root = this.containerEl.createDiv({ cls: 'pn-block' }); this.root.dataset.id = this.id;
    try { (this.mode === 'page' ? Index : Dashboard)(this); } catch (e) { console.error(e); this.root.createDiv({ cls: 'pn-err', text: 'This page could not be drawn: ' + (e as Error).message }); }
    this.observer = new IntersectionObserver(es => { if (this.dirty && es.some(e => e.isIntersecting)) this.update(); }, { rootMargin: '400px' });
    this.observer.observe(this.root); this.register(() => this.observer.disconnect());
    this.update(true);
  }
  onunload() { this.plugin.live.delete(this); }
  stateKey(): string | null { return null; }
  // a part: a heading (optional) and a body redrawn from its spec
  part<S>(heading: string | null, spec: () => S | null | undefined, draw: (s: S, el: HTMLDivElement, part: Part<S>) => void, opts: PartOptions = {}) {
    const wrap = this.root.createDiv({ cls: 'pn-part' + (opts.className ? ' ' + opts.className : '') });
    const h = heading ? wrap.createEl(opts.h3 ? 'h3' : 'h2', { cls: 'pn-h', text: heading }) : null;
    const body = wrap.createDiv(); const p: Part<S> = { wrapper: wrap, heading: h, body, specification: spec, draw, signature: null, shown: new Set(), options: opts }; this.parts.push(p as Part); return p;
  }
  list(heading: string | null, cfg: ListConfig, opts: { hideEmpty?: boolean } = {}) {
    const wrap = this.root.createDiv({ cls: 'pn-part' });
    if (heading) wrap.createEl('h2', { cls: 'pn-h', text: heading });
    const tl = new TaskList(this.plugin, wrap.createDiv(), cfg, this.id);
    if (opts.hideEmpty) tl.parentBlock = () => wrap.toggle(!!tl.rowCount || !!tl.stack.length);
    this.addChild(tl); this.lists.push({ taskList: tl, wrapper: wrap, options: opts }); return tl;
  }
  update(force?: boolean) {
    if (!force && !nearView(this.root)) { this.dirty = true; return; }
    this.dirty = false;
    if (this.mode === 'view' && !this.plugin.exists(this.id)) return;
    DRAW.arch = this.pageArchived() ? null : false;
    // round 5, phase 1: a note whose properties cannot be read keeps every part (the page's standard layout, #340): round
    // 4 showed only its property error bar, so an edit of the text (select all + Delete in Source mode takes the property
    // block too) hid every drawn part
    for (const l of this.lists) l.wrapper.toggle(!l.options.hideEmpty || !!l.taskList.rowCount || !!l.taskList.stack.length);
    for (const p of this.parts) {
      let s: unknown; try { s = p.specification(); } catch (e) { console.error(e); s = { err: (e as Error).message }; }
      if (s === null || s === undefined) { p.wrapper.hide(); p.signature = null; continue; }
      p.wrapper.show();
      const sig = JSON.stringify(s); if (sig === p.signature) continue; p.signature = sig;
      p.body.empty(); p.shown = new Set();
      if ((s as { err?: string }).err) { p.body.createDiv({ cls: 'pn-err', text: (s as { err: string }).err }); continue; }
      try { p.draw(s, p.body, p); } catch (e) { console.error(e); p.body.createDiv({ cls: 'pn-err', text: (e as Error).message }); }
    }
    DRAW.arch = null;
  }
  wouldShow(id: string): boolean { return this.parts.some(p => p.shown.has(id)) || this.lists.some(l => l.taskList.wouldShow(id)); }
}
