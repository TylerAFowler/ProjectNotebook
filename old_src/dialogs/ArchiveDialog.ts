// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type ProjectNotebook from '../ProjectNotebook';
import { plural } from '../shared/util';
import { ask } from './AskDialog';
import type { AskButton } from './AskDialog';

// ==== GROUP: Archive dialog ====
// What: Archive and Restore: one question with the tree of parts, each a tick box
// Kind: Views (dialog)
// Why grouped: one class
export class ArchiveDialog {
  // the boxes follow the rule: a part whose every parent is being archived goes along (ticked, fixed); a part with
  // another active parent stays active, and can be ticked only if it can carry its own mark. Archive never changes
  // links
  plugin: ProjectNotebook; root: string; kind: 'archive' | 'restore'; extra: Set<string>;
  constructor(plugin: ProjectNotebook, root: string, kind: 'archive' | 'restore') { this.plugin = plugin; this.root = root; this.kind = kind; this.extra = new Set(); }
  going() {
    // archive: everything archived once the root and the ticked parts are
    const plugin = this.plugin, set = new Set([this.root, ...this.extra]); let grew = true;
    while (grew) { grew = false; for (const x of [...set]) for (const y of plugin.partsOf(x)) if (!set.has(y) && !plugin.archived(y) && plugin.parentsOf(y).every(p => set.has(p) || plugin.archived(p))) { set.add(y); grew = true; } }
    return set;
  }
  holders(id: string, seen = new Set<string>()): string[] {
    // restore: the archived things holding it, nearest with an own mark (its parents, theirs…)
    const plugin = this.plugin, out: string[] = [];
    for (const p of plugin.parentsOf(id)) { if (seen.has(p)) continue; seen.add(p); if (plugin.ownMark(p)) out.push(p); else if (plugin.archived(p)) out.push(...this.holders(p, seen)); }
    return [...new Set(out)];
  }
  markedParts() {
    // the parts under the root with their own mark (they stay archived on Restore unless ticked)
    const plugin = this.plugin, out: string[] = [], seen = new Set([this.root]); const walk = (x: string) => { for (const y of plugin.partsOf(x)) { if (seen.has(y)) continue; seen.add(y); if (plugin.ownMark(y)) out.push(y); walk(y); } }; walk(this.root); return out;
  }
  async open() { return this.kind === 'archive' ? this.openArchive() : this.openRestore(); }
  rowFor(box: HTMLElement, id: string, depth: number, state: { ticked: boolean; fixed?: boolean; note?: string }, onTick: (on: boolean) => void) {
    const plugin = this.plugin, l = box.createEl('label', { cls: 'pn-archrow' + (state.fixed ? ' is-fixed' : '') }); l.style.paddingLeft = `${depth * 1.2}em`;
    const cb = l.createEl('input', { type: 'checkbox' }); cb.checked = state.ticked; cb.disabled = !!state.fixed; cb.onchange = () => onTick(cb.checked);
    l.appendText(` ${plugin.titleOf(id)} `); l.createSpan({ cls: 'pn-sub', text: plugin.typeLabelOf(id) + (state.note ? ' · ' + state.note : '') });
    return cb;
  }
  async openArchive() {
    const plugin = this.plugin, root = this.root, frag = createFragment(), intro = frag.createDiv({ cls: 'pn-sub' }), box = frag.createDiv({ cls: 'pn-archtree' });
    let allCb: HTMLInputElement | null = null;
    const draw = () => {
      box.empty(); const go = this.going(), optional: string[] = [];
      this.rowFor(box, root, 0, { ticked: true, fixed: true }, () => { });
      const seen = new Set([root]);
      const walk = (x: string, depth: number) => {
        for (const y of plugin.byTitle(plugin.partsOf(x))) {
          // log entries go with their task and are not listed (UNLISTED)
          if (seen.has(y) || !plugin.listed(y) || (plugin.archived(y) && !go.has(y))) continue; seen.add(y);
          if (go.has(y) && !this.extra.has(y)) { this.rowFor(box, y, depth, { ticked: true, fixed: true, note: 'goes with it' }, () => { }); walk(y, depth + 1); continue; }
          const can = plugin.canOwnMark(y), others = plugin.parentsOf(y).filter(p => !go.has(p) && !plugin.archived(p));
          if (can) optional.push(y);
          this.rowFor(box, y, depth, { ticked: this.extra.has(y), fixed: !can, note: `stays active: also in ${others.map(p => plugin.titleOf(p)).join(', ')}` }, on => { if (on) this.extra.add(y); else this.extra.delete(y); draw(); });
          if (this.extra.has(y)) walk(y, depth + 1);
        }
      };
      walk(root, 1);
      const n = go.size - 1; intro.setText(n ? `${plural(n, 'thing')} under it go${n === 1 ? 'es' : ''} to the archive with it. Links are kept; Restore brings them back.` : 'Links are kept; Restore brings it back.');
      if (optional.length) { const al = box.createEl('label', { cls: 'pn-archrow pn-archall' }); allCb = al.createEl('input', { type: 'checkbox' }); allCb.checked = optional.every(x => this.extra.has(x)); al.appendText(' All (archive the ones in other places too)'); allCb.onchange = () => { for (const x of optional) { if (allCb!.checked) this.extra.add(x); else this.extra.delete(x); } draw(); }; }
    };
    draw();
    const a = await ask(plugin, `Archive ${plugin.titleOf(root)}?`, frag, [['go', 'Archive', { cta: true }], ['back', 'Back', { cancel: true }]]);
    if (a !== 'go') return false;
    return plugin.applyArchive('archive', root, [root, ...this.extra]);
  }
  async openRestore() {
    const plugin = this.plugin, root = this.root, name = plugin.titleOf(root);
    if (!plugin.ownMark(root)) {
      // archived only through its parents: it cannot be restored alone
      const hs = this.holders(root), names = hs.map(h => plugin.titleOf(h)).join(', ');
      const a = await ask(plugin, `Restore ${name}?`, `${name} is archived because ${hs.length === 1 ? names + ' is' : names + ' are'} archived. It cannot be restored on its own.`, [['also', `Restore ${names} too`, { cta: true }], ['back', 'Back', { cancel: true }]]);
      if (a !== 'also') return false;
      return plugin.applyArchive('restore', hs[0]!, hs);
    }
    const frag = createFragment(), parts = this.markedParts(), picked = new Set<string>();
    const stays = () => { const ps = plugin.parentsOf(root); return ps.length && ps.every(p => plugin.archived(p)) ? this.holders(root) : []; };
    const st = stays();
    frag.createDiv({ cls: 'pn-sub', text: 'What is archived only through it comes back with it.' + (st.length ? ` It stays archived because ${st.map(h => plugin.titleOf(h)).join(', ')} ${st.length === 1 ? 'is' : 'are'} archived.` : '') });
    if (parts.length) {
      frag.createDiv({ cls: 'pn-ngroup', text: 'Archived on their own (they stay archived unless ticked)' });
      const box = frag.createDiv({ cls: 'pn-archtree' });
      for (const x of parts) this.rowFor(box, x, 0, { ticked: false }, on => { if (on) picked.add(x); else picked.delete(x); });
    }
    const a = await ask(plugin, `Restore ${name}?`, frag, [['go', 'Restore', { cta: true }], ...(st.length ? [['also', `Restore ${st.map(h => plugin.titleOf(h)).join(', ')} too`] as AskButton] : []), ['back', 'Back', { cancel: true }]]);
    if (a !== 'go' && a !== 'also') return false;
    return plugin.applyArchive('restore', root, [root, ...picked, ...(a === 'also' ? st : [])]);
  }
}
// ==== END GROUP: Archive dialog ====
