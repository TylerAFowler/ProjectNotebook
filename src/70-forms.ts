// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// =====================================================================================================
// Questions, pickers and forms. Every question is Obsidian's public ConfirmationModal (decided 3 Dec 2026).
// =====================================================================================================
import { Modal, ConfirmationModal, Notice, SuggestModal, EditorSuggest, PluginSettingTab, Setting, AbstractInputSuggest, prepareFuzzySearch, renderMatches } from 'obsidian';
import type { App, Editor, EditorPosition, EditorSuggestContext, EditorSuggestTriggerInfo, SearchMatches, SearchResult, TFile } from 'obsidian';
import { moment, arr, norm, HANGING, HANGING_LABEL, LOG_TYPES, PRIORITIES, KNOWLEDGE, TYPE_LABEL, today, plural, cap, parsePast, parseDue, parseWhen } from './00-head';
import type { MomentT, Host } from './00-head';
import { Refused } from './20-tx';
import type { TxError } from './20-tx';
import type { Rules } from './30-rules';
import { fmtDate, btn } from './50-views';
import type ProjectNotebook from './80-plugin';
import type { PageAction, GlobalCommand } from './80-plugin';
type PN = ProjectNotebook;

// a person picked in a form: an existing one by ID, or { name } for "+ New person" (made on save; madeId then)
export interface PersonRef { id?: string; name?: string; madeId?: string }
// what a new note takes from where it is made (a page, a list, a form)
export interface NewContext { homes?: string[]; parent?: string | null; meeting?: string | null; owners?: string[]; notify?: string[]; title?: string; areas?: string[]; fromAll?: boolean }
// a row of a picker: an item (id), "+ New …" (isNew, value), or a switch row (showDone)
export interface PickItem { label: string; title?: string; id?: string | null; sub?: string; showDone?: boolean; isNew?: boolean; value?: string }
// a question's buttons: [answer, label, options]
export type AskButton = [key: string, label: string, opts?: { cancel?: boolean; warning?: boolean; cta?: boolean }];
// a row of the Check references report
export interface ReportRow { id: string; label?: string; rule: string; what: string; act?: [string, () => unknown] | null }
// what the forms edit; each form uses its own fields
export interface FormV {
  title: string; about?: string; due?: string; status?: string; target?: string; priority?: string; branch?: string; needed?: string;
  role?: string; org?: string; email?: string; phone?: string; time?: string; frequency?: string; url?: string; path?: string;
  scope?: string; started?: string; when?: string; date?: string;
  homes?: string[]; related?: string[]; areas?: string[]; relatedAreas?: string[];
  owners?: PersonRef[]; notify?: PersonRef[]; people?: PersonRef[]; attendees?: PersonRef[];
  meeting?: string | null;
}
type TextKey = 'title' | 'target' | 'branch' | 'role' | 'org' | 'email' | 'phone' | 'time' | 'frequency' | 'url' | 'path' | 'started';
type ChipKey = 'homes' | 'related' | 'areas' | 'relatedAreas' | 'owners' | 'notify' | 'people' | 'attendees';
type Rule = NonNullable<ReturnType<Rules['byId']>>;

class Ask extends ConfirmationModal {
  done: (a: string | null) => void; answer: string | null;
  constructor(app: App, done: (a: string | null) => void) { super(app); this.done = done; this.answer = null; }
  onClose() { super.onClose(); this.done(this.answer); }
}
// the core (rules) asks too, so ask() needs only this much of the plugin
export function ask(P: Pick<Host, 'app' | 'note'> & { lastAsk?: PN['lastAsk'] }, title: string, text: string | DocumentFragment | null, buttons: AskButton[]) {
  return new Promise<string | null>(res => {
    const m = new Ask(P.app, a => { P.note('ask-answer', { title, a }); res(a); });
    m.setTitle(title); if (text) m.setContent(text);
    for (const [k, label, o = {}] of buttons) {
      if (o.cancel) { m.addCancelButton(label); continue; }
      m.addButton(b => { b.setButtonText(label); if (o.warning) b.setWarning(); else if (o.cta) b.setCta(); b.onClick(() => { m.answer = k; }); });
    }
    P.lastAsk = { title, text, buttons: buttons.map(b => b[1]) };
    m.open();
  });
}
// Archive and Restore: one question with the tree of parts, each a tick box. The boxes follow
// the rule for now: a part whose every parent is being archived goes along (ticked, fixed); a part with another
// active parent stays active, and can be ticked only if it can carry its own mark. Archive never changes links.
export class ArchiveDialog {
  P: PN; root: string; kind: 'archive' | 'restore'; extra: Set<string>;
  constructor(P: PN, root: string, kind: 'archive' | 'restore') { this.P = P; this.root = root; this.kind = kind; this.extra = new Set(); }
  // archive: everything archived once the root and the ticked parts are
  going() {
    const P = this.P, set = new Set([this.root, ...this.extra]); let grew = true;
    while (grew) { grew = false; for (const x of [...set]) for (const y of P.partsOf(x)) if (!set.has(y) && !P.archived(y) && P.parentsOf(y).every(p => set.has(p) || P.archived(p))) { set.add(y); grew = true; } }
    return set;
  }
  // restore: the archived things holding it, nearest with an own mark (its parents, theirs…)
  holders(id: string, seen = new Set<string>()): string[] {
    const P = this.P, out: string[] = [];
    for (const p of P.parentsOf(id)) { if (seen.has(p)) continue; seen.add(p); if (P.ownMark(p)) out.push(p); else if (P.archived(p)) out.push(...this.holders(p, seen)); }
    return [...new Set(out)];
  }
  // the parts under the root with their own mark (they stay archived on Restore unless ticked)
  markedParts() { const P = this.P, out: string[] = [], seen = new Set([this.root]); const walk = (x: string) => { for (const y of P.partsOf(x)) { if (seen.has(y)) continue; seen.add(y); if (P.ownMark(y)) out.push(y); walk(y); } }; walk(this.root); return out; }
  async open() { return this.kind === 'archive' ? this.openArchive() : this.openRestore(); }
  rowFor(box: HTMLElement, id: string, depth: number, state: { ticked: boolean; fixed?: boolean; note?: string }, onTick: (on: boolean) => void) {
    const P = this.P, l = box.createEl('label', { cls: 'pn-archrow' + (state.fixed ? ' is-fixed' : '') }); l.style.paddingLeft = `${depth * 1.2}em`;
    const cb = l.createEl('input', { type: 'checkbox' }); cb.checked = state.ticked; cb.disabled = !!state.fixed; cb.onchange = () => onTick(cb.checked);
    l.appendText(` ${P.titleOf(id)} `); l.createSpan({ cls: 'pn-sub', text: P.typeLabelOf(id) + (state.note ? ' · ' + state.note : '') });
    return cb;
  }
  async openArchive() {
    const P = this.P, root = this.root, frag = createFragment(), intro = frag.createDiv({ cls: 'pn-sub' }), box = frag.createDiv({ cls: 'pn-archtree' });
    let allCb: HTMLInputElement | null = null;
    const draw = () => {
      box.empty(); const go = this.going(), optional: string[] = [];
      this.rowFor(box, root, 0, { ticked: true, fixed: true }, () => { });
      const seen = new Set([root]);
      const walk = (x: string, depth: number) => {
        for (const y of P.byTitle(P.partsOf(x))) {
          if (seen.has(y) || (P.archived(y) && !go.has(y))) continue; seen.add(y);
          if (go.has(y) && !this.extra.has(y)) { this.rowFor(box, y, depth, { ticked: true, fixed: true, note: 'goes with it' }, () => { }); walk(y, depth + 1); continue; }
          const can = P.canOwnMark(y), others = P.parentsOf(y).filter(p => !go.has(p) && !P.archived(p));
          if (can) optional.push(y);
          this.rowFor(box, y, depth, { ticked: this.extra.has(y), fixed: !can, note: `stays active: also in ${others.map(p => P.titleOf(p)).join(', ')}` }, on => { if (on) this.extra.add(y); else this.extra.delete(y); draw(); });
          if (this.extra.has(y)) walk(y, depth + 1);
        }
      };
      walk(root, 1);
      const n = go.size - 1; intro.setText(n ? `${plural(n, 'thing')} under it go${n === 1 ? 'es' : ''} to the archive with it. Links are kept; Restore brings them back.` : 'Links are kept; Restore brings it back.');
      if (optional.length) { const al = box.createEl('label', { cls: 'pn-archrow pn-archall' }); allCb = al.createEl('input', { type: 'checkbox' }); allCb.checked = optional.every(x => this.extra.has(x)); al.appendText(' All (archive the ones in other places too)'); allCb.onchange = () => { for (const x of optional) { if (allCb!.checked) this.extra.add(x); else this.extra.delete(x); } draw(); }; }
    };
    draw();
    const a = await ask(P, `Archive ${P.titleOf(root)}?`, frag, [['go', 'Archive', { cta: true }], ['back', 'Back', { cancel: true }]]);
    if (a !== 'go') return false;
    return P.applyArchive('archive', root, [root, ...this.extra]);
  }
  async openRestore() {
    const P = this.P, root = this.root, name = P.titleOf(root);
    if (!P.ownMark(root)) {
      // archived only through its parents: it cannot be restored alone
      const hs = this.holders(root), names = hs.map(h => P.titleOf(h)).join(', ');
      const a = await ask(P, `Restore ${name}?`, `${name} is archived because ${hs.length === 1 ? names + ' is' : names + ' are'} archived. It cannot be restored on its own.`, [['also', `Restore ${names} too`, { cta: true }], ['back', 'Back', { cancel: true }]]);
      if (a !== 'also') return false;
      return P.applyArchive('restore', hs[0]!, hs);
    }
    const frag = createFragment(), parts = this.markedParts(), picked = new Set<string>();
    const stays = () => { const ps = P.parentsOf(root); return ps.length && ps.every(p => P.archived(p)) ? this.holders(root) : []; };
    const st = stays();
    frag.createDiv({ cls: 'pn-sub', text: 'What is archived only through it comes back with it.' + (st.length ? ` It stays archived because ${st.map(h => P.titleOf(h)).join(', ')} ${st.length === 1 ? 'is' : 'are'} archived.` : '') });
    if (parts.length) {
      frag.createDiv({ cls: 'pn-ngroup', text: 'Archived on their own (they stay archived unless ticked)' });
      const box = frag.createDiv({ cls: 'pn-archtree' });
      for (const x of parts) this.rowFor(box, x, 0, { ticked: false }, on => { if (on) picked.add(x); else picked.delete(x); });
    }
    const a = await ask(P, `Restore ${name}?`, frag, [['go', 'Restore', { cta: true }], ...(st.length ? [['also', `Restore ${st.map(h => P.titleOf(h)).join(', ')} too`] as AskButton] : []), ['back', 'Back', { cancel: true }]]);
    if (a !== 'go' && a !== 'also') return false;
    return P.applyArchive('restore', root, [root, ...picked, ...(a === 'also' ? st : [])]);
  }
}
export class TextPrompt extends Modal {
  t: string; v: string; ok: (value: string) => unknown;
  constructor(P: PN, title: string, value: string, onOk: (value: string) => unknown) { super(P.app); this.t = title; this.v = value; this.ok = onOk; }
  onOpen() { this.setTitle(this.t); const i = this.contentEl.createEl('input', { type: 'text', value: this.v || '' }); i.style.width = '100%'; i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); this.close(); this.ok(i.value); } }; setTimeout(() => { i.focus(); i.select(); }, 0); }
}
// newLabel: offer "+ New person: X" for what was typed as the forms' person boxes do
export class PickModal extends SuggestModal<PickItem> {
  items: PickItem[]; onPick: (it: PickItem) => unknown; newLabel: string | undefined;
  constructor(P: PN, items: PickItem[], placeholder: string, onPick: (it: PickItem) => unknown, newLabel?: string) { super(P.app); this.items = items; this.onPick = onPick; this.newLabel = newLabel; this.setPlaceholder(placeholder); }
  getSuggestions(q: string) {
    const t = q.trim(); q = q.toLowerCase(); const list = this.items.filter(i => i.showDone || i.label.toLowerCase().includes(q));
    if (!this.newLabel || !t) return list;
    const exact = this.items.find(i => norm(i.title || i.label) === norm(t));
    return [...(exact ? [exact, ...list.filter(i => i !== exact)] : list), { label: exact ? `+ Create another ${t}` : `${this.newLabel}: ${t}`, isNew: true, value: t }];
  }
  renderSuggestion(i: PickItem, el: HTMLElement) { el.createDiv({ text: i.label, cls: i.showDone ? 'pn-sub' : '' }); if (i.sub) el.createDiv({ cls: 'pn-sub', text: i.sub }); }
  onChooseSuggestion(i: PickItem) { this.onPick(i); }
}
// tick several (Related to…, Involved people); with `newLabel`, a name nobody has can be added as new
export class MultiPickModal extends Modal {
  P: PN; t: string; ids: string[]; sel: Set<string>; onSave: (picked: Set<string>, news: string[]) => unknown; newLabel: string | undefined; news: string[];
  constructor(P: PN, title: string, ids: string[], current: Iterable<string>, onSave: (picked: Set<string>, news: string[]) => unknown, newLabel?: string) { super(P.app); this.P = P; this.t = title; this.ids = ids; this.sel = new Set(current); this.onSave = onSave; this.newLabel = newLabel; this.news = []; }
  onOpen() {
    const P = this.P, c = this.contentEl; this.setTitle(this.t); c.addClass('pn-form');
    const fi = c.createEl('input', { type: 'text', attr: { placeholder: this.newLabel ? 'Filter, or type a new name' : 'Filter' } }); fi.style.width = '100%';
    const box = c.createDiv({ cls: 'pn-multi' });
    const typed = () => fi.value.trim();
    const canAdd = () => !!this.newLabel && !!typed() && !this.news.some(n => norm(n) === norm(typed()));
    const exact = () => this.ids.some(id => norm(P.titleOf(id)) === norm(typed()));
    const addNew = () => { if (!canAdd()) return; this.news.push(typed()); fi.value = ''; draw(); fi.focus(); };
    const draw = () => {
      box.empty(); const q = norm(fi.value);
      if (canAdd()) btn(box, exact() ? `+ Create another ${typed()}` : `${this.newLabel}: ${typed()}`, addNew, 'pn-multinew');
      for (const n of this.news) { const l = box.createEl('label', { cls: 'pn-multirow' }); const cb = l.createEl('input', { type: 'checkbox' }); cb.checked = true; cb.onchange = () => { this.news = this.news.filter(x => x !== n); draw(); }; l.appendText(` ${n} `); l.createSpan({ cls: 'pn-sub', text: 'new' }); }
      for (const id of this.ids) { if (q && !norm(P.titleOf(id)).includes(q)) continue; const l = box.createEl('label', { cls: 'pn-multirow' }); const cb = l.createEl('input', { type: 'checkbox' }); cb.checked = this.sel.has(id); cb.onchange = () => { if (cb.checked) this.sel.add(id); else this.sel.delete(id); }; l.appendText(` ${P.label(id)} `); l.createSpan({ cls: 'pn-sub', text: TYPE_LABEL[P.nameOf(id)!] }); }
      if (!this.ids.length && !this.news.length && !canAdd()) box.createDiv({ cls: 'pn-empty', text: this.newLabel ? 'Nobody yet: type a name to add someone new.' : 'Nothing to pick yet.' });
    };
    fi.oninput = draw; draw();
    // Enter in the box adds the typed name as new, unless someone listed has exactly that name
    fi.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing && canAdd() && !exact()) { e.preventDefault(); addNew(); } };
    const row = c.createDiv({ cls: 'pn-ask-btns' }); btn(row, 'Save', () => { this.close(); this.onSave(this.sel, this.news); }, 'mod-cta');
    setTimeout(() => fi.focus(), 0);
  }
  onClose() { this.contentEl.empty(); }
}
export class ReportModal extends Modal {
  P: PN; rows: ReportRow[]; ms: number; n: number;
  constructor(P: PN, rows: ReportRow[], ms: number, n: number) { super(P.app); this.P = P; this.rows = rows; this.ms = ms; this.n = n; }
  onOpen() {
    const P = this.P, c = this.contentEl; this.setTitle(`Check references: ${plural(this.rows.length, 'problem')}`); c.addClass('pn-report');
    c.createDiv({ cls: 'pn-sub', text: `${this.n} notes checked in ${this.ms} ms. Nothing is changed unless you click a button on a row.` });
    if (!this.rows.length) c.createDiv({ cls: 'pn-empty', text: 'No problems found.' });
    const by = new Map<string, ReportRow[]>(); for (const r of this.rows) { if (!by.has(r.id)) by.set(r.id, []); by.get(r.id)!.push(r); }
    for (const [id, rs] of by) {
      const d = c.createDiv({ cls: 'pn-reprow' });
      if (P.exists(id)) { const a = d.createEl('a', { cls: 'internal-link', text: P.titleOf(id) }); a.onclick = e => { e.preventDefault(); this.close(); P.openId(id); }; } else d.createSpan({ text: rs[0]!.label || id });
      for (const r of rs) { const line = d.createDiv({ cls: 'pn-sub', text: `${r.rule}: ${r.what} ` }); if (r.act) { const b = line.createEl('button', { cls: 'pn-repbtn', text: r.act[0] }); b.onclick = async () => { b.disabled = true; await r.act![1](); b.setText('Done'); }; } }
    }
    const row = c.createDiv({ cls: 'pn-ask-btns' });
    btn(row, 'Copy the report', async () => { await navigator.clipboard.writeText(this.rows.map(r => `${r.id}\t${r.rule}\t${r.what}`).join('\n')); new Notice('Report copied'); });
  }
}
// the Undo history: newest first; Undo on an action, Redo on an undo. Stays open after each one.
export class HistoryModal extends Modal {
  P: PN; busy: boolean;
  constructor(P: PN) { super(P.app); this.P = P; this.busy = false; }
  onOpen() { this.setTitle('History'); this.contentEl.addClass('pn-report'); this.draw(); }
  draw() {
    const P = this.P, c = this.contentEl; c.empty();
    const h = [...P.journal.history].reverse();
    c.createDiv({ cls: 'pn-sub', text: `The last ${plural(h.length, 'action')} (kept: ${P.settings.undoHistory}). An action is undone only if the notes it changed are still as it left them.` });
    if (!h.length) c.createDiv({ cls: 'pn-empty', text: 'Nothing yet.' });
    for (const e of h) {
      const d = c.createDiv({ cls: 'pn-reprow pn-hist' + (e.undoneBy ? ' is-undone' : '') });
      d.createSpan({ text: e.title }); d.createSpan({ cls: 'pn-sub', text: `  ${moment(e.at).format('D MMM HH:mm')} · ${plural(e.steps.length, 'note')}${e.undoneBy ? ' · undone' : ''}` });
      if (!e.undoneBy) btn(d, e.kind === 'undo' ? 'Redo' : 'Undo', async () => { if (this.busy) return; this.busy = true; try { await P.undoEntryById(e.id); } finally { this.busy = false; this.draw(); } }, 'pn-repbtn');
    }
  }
  onClose() { this.contentEl.empty(); }
}
// one text box, Enter saves, date in words with backfill, no future dates, entry types
export class LogModal extends Modal {
  P: PN; id: string;
  constructor(P: PN, id: string) { super(P.app); this.P = P; this.id = id; }
  onOpen() {
    const { contentEl } = this; this.setTitle(`Progress note: ${this.P.titleOf(this.id)}`); contentEl.addClass('pn-logmodal');
    const ta = contentEl.createEl('textarea', { attr: { rows: 3, placeholder: 'What happened? (Enter saves, Shift+Enter for a new line)' } });
    const row = contentEl.createDiv({ cls: 'pn-logrow' }); row.createSpan({ text: 'Date ' });
    const di = row.createEl('input', { type: 'text', value: 'today' });
    const cal = row.createEl('input', { type: 'date', attr: { max: today(), tabindex: '-1' } });
    const shown = row.createSpan({ cls: 'pn-date-shown' }); row.createSpan({ text: '  Type ' });
    const sel = row.createEl('select', { cls: 'dropdown' }); for (const t of LOG_TYPES) sel.createEl('option', { text: t, value: t });
    const err = contentEl.createDiv({ cls: 'pn-err' });
    const b = contentEl.createDiv({ cls: 'pn-ask-btns' }).createEl('button', { text: 'Save  (Enter)', cls: 'mod-cta' });
    const check = () => { const d = parsePast(di.value); if (!d) { shown.setText(''); err.setText(`"${di.value}" is not a date I know. Try today, yesterday, fri, 3 days ago or 2026-11-25.`); return null; } if (d.isAfter(moment(), 'day')) { shown.setText(''); err.setText('No future dates: plans go in the due date, What\'s needed, or a "next" entry dated today.'); return null; } err.setText(''); shown.setText('→ ' + d.format('ddd D MMM YYYY')); return d; };
    di.oninput = check; cal.onchange = () => { di.value = cal.value; check(); }; check();
    const save = async () => { const d = check(); if (!d) { di.focus(); return; } if (!ta.value.trim()) { err.setText('Write something first.'); ta.focus(); return; } await this.P.addEntry(this.id, d.format('YYYY-MM-DD'), sel.value, ta.value); this.close(); };
    const onEnter = (e: KeyboardEvent) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); save(); } };
    ta.addEventListener('keydown', onEnter); di.addEventListener('keydown', onEnter); b.onclick = save;
    setTimeout(() => ta.focus(), 0);
  }
  onClose() { this.contentEl.empty(); }
}

// ---------- pickers inside forms ----------
class ListSuggest extends AbstractInputSuggest<PickItem> {
  items: () => PickItem[]; onPick: (it: PickItem) => void; opts: { allowNew?: boolean }; isOpen: boolean;
  constructor(app: App, input: HTMLInputElement, items: () => PickItem[], onPick: (it: PickItem) => void, opts: { allowNew?: boolean } = {}) { super(app, input); this.items = items; this.onPick = onPick; this.opts = opts; this.isOpen = false; }
  getSuggestions(q: string) {
    q = q.trim().toLowerCase();
    const all = this.items(); let list = all.filter(i => !q || i.label.toLowerCase().includes(q));
    const exact = all.find(i => norm(i.title || i.label) === norm(q));
    if (exact) list = [exact, ...list.filter(i => i !== exact)];
    list = list.slice(0, 12);
    if (this.opts.allowNew && q) list.push({ label: exact ? `+ Create another ${this.getValue().trim()}` : `+ New person: ${this.getValue().trim()}`, isNew: true, value: this.getValue().trim() });
    return list;
  }
  renderSuggestion(i: PickItem, el: HTMLElement) { el.createDiv({ text: i.label }); if (i.sub) el.createDiv({ cls: 'pn-sub', text: i.sub }); }
  selectSuggestion(i: PickItem) { this.onPick(i); this.close(); }
  open() { super.open(); this.isOpen = true; }
  close() { super.close(); this.isOpen = false; }
}
// the shared form frame: fields, chips, single pickers, Enter / Ctrl+Enter, Discard question
abstract class FormBase extends Modal {
  P: PN; sugs: ListSuggest[]; added: string[]; confirmed: boolean; draws: Record<string, () => void>;
  declare v: FormV; declare start: FormV; declare asking: boolean; declare titleInput: HTMLInputElement;
  declare err: HTMLElement; declare addedEl: HTMLElement; declare arch: boolean; declare busy: boolean; declare reset: () => void;
  // form fields whose property cannot be read (step 4c): shown as typed and read-only, never written (TODO 69)
  badKeys = new Set<string>();
  constructor(P: PN) { super(P.app); this.P = P; this.sugs = []; this.added = []; this.confirmed = false; this.draws = {}; }
  // the value of a text-like property for a form, as typed when it cannot be read (and the field marked read-only)
  propText(id: string, prop: string, key: string = prop): string { if (this.P.bad(id, prop)) { this.badKeys.add(key); return this.P.shown(id, prop); } return this.P.str(id, prop) || ''; }
  markBad(el: HTMLInputElement | HTMLSelectElement, key: string) {
    if (!this.badKeys.has(key)) return;
    el.disabled = true; el.addClass('pn-badinput');
    el.insertAdjacentElement('afterend', createDiv({ cls: 'pn-badval pn-badnote', text: "This value can't be read. Fix it from the note's bar or in the YAML." }));
  }
  abstract submit(another: boolean): Promise<void>;
  key(o: FormV) { return JSON.stringify(o, (k, x: unknown) => (x && typeof x === 'object' && !Array.isArray(x) && ((x as PersonRef).id || (x as PersonRef).name)) ? ((x as PersonRef).id ? 'i:' + (x as PersonRef).id : 'n:' + (x as PersonRef).name) : x); }
  dirty() { return this.key(this.v) !== this.key(this.start); }
  anyOpen() { return this.sugs.some(s => s.isOpen); }
  close() {
    if (this.anyOpen()) { this.sugs.forEach(s => s.isOpen && s.close()); return; }
    if (this.confirmed || !this.dirty() || this.asking) return super.close();
    this.asking = true;
    ask(this.P, 'Discard what you typed?', null, [['discard', 'Discard', { warning: true }], ['keep', 'Keep editing', { cancel: true }]]).then(a => { this.asking = false; if (a === 'discard') { this.confirmed = true; super.close(); } else setTimeout(() => this.titleInput?.focus(), 0); });
  }
  field(label: string, parentEl = this.contentEl) { const w = parentEl.createDiv({ cls: 'pn-field' }); w.createEl('label', { text: label }); return w; }
  text(wrap: HTMLElement, key: TextKey, placeholder: string) { const i = wrap.createEl('input', { type: 'text', attr: { placeholder: placeholder || '' } }); i.value = this.v[key] ?? ''; i.oninput = () => { this.v[key] = i.value; this.err?.setText(''); }; this.draws[key] = () => { i.value = this.v[key] ?? ''; }; this.markBad(i, key); return i; }
  label(r: PersonRef) { const P = this.P; return r.id ? (P.isYou(r.id) ? 'You' : P.titleOf(r.id)) : r.name ? `${r.name} (new)` : '?'; }
  // one-link field; `inherited` = what an empty field takes from elsewhere, shown as "X (from …)"
  single(wrap: HTMLElement, key: 'meeting', itemsFn: () => PickItem[], placeholder: string, inherited: (() => string) | null, onSet?: () => void) {
    const P = this.P, v = this.v, inp = wrap.createEl('input', { type: 'text' });
    const draw = () => { const inh = !v[key] && inherited ? inherited() : null; inp.value = v[key] ? (v[key] === '+first' ? '(a new knowledge base)' : P.titleOf(v[key])) + (v[key] !== '+first' && P.archived(v[key]) ? ' (archived)' : '') : inh || ''; inp.toggleClass('pn-inherited', !!inh); inp.placeholder = placeholder; };
    draw(); this.draws[key] = draw;
    this.sugs.push(new ListSuggest(this.app, inp, itemsFn, i => { v[key] = i.id; draw(); onSet?.(); }));
    inp.addEventListener('focus', () => { if (inp.hasClass('pn-inherited')) inp.select(); });
    inp.addEventListener('change', () => { const t = inp.value.trim(); if (!t || (inp.hasClass('pn-inherited') && t === inherited?.())) { v[key] = null; draw(); onSet?.(); return; } const hit = itemsFn().find(i => norm(i.title || i.label) === norm(t)); if (hit) v[key] = hit.id; draw(); onSet?.(); });
    return inp;
  }
  // chips: people ({id} or {name}) when `people`, else ids
  chips(label: string, key: ChipKey, itemsFn: () => PickItem[], opts: { people?: boolean; one?: boolean; placeholder?: string; archBox?: boolean; onChange?: () => void } = {}) {
    // the list holds people ({id} or {name}) when opts.people, else IDs
    const P = this.P, v = this.v as Record<ChipKey, (string | PersonRef)[]>, w = this.field(label), box = w.createDiv({ cls: 'pn-chips' }), inp = createEl('input', { type: 'text', attr: { placeholder: opts.placeholder || 'Type a name' } });
    const lab = (x: string | PersonRef) => opts.people ? this.label(x as PersonRef) : P.titleOf(x as string) + (P.archived(x as string) && !this.arch ? ' (archived)' : '');
    if (opts.archBox) this.archBox(w.querySelector('label')!);
    const draw = () => {
      box.querySelectorAll('.pn-chip').forEach(e => e.remove());
      for (const r of v[key]) { const ch = createSpan({ cls: 'pn-chip', text: lab(r) }); const x = ch.createSpan({ cls: 'pn-x', text: ' ×' }); x.onclick = () => { v[key] = v[key].filter(p => p !== r); draw(); opts.onChange?.(); }; box.insertBefore(ch, inp); }
    };
    box.appendChild(inp); draw(); this.draws[key] = draw;
    const has = (id: string | null | undefined) => v[key].some(r => (opts.people ? (r as PersonRef).id : r) === id);
    this.sugs.push(new ListSuggest(this.app, inp, () => itemsFn().filter(i => !has(i.id)), i => {
      const r = opts.people ? (i.isNew ? { name: i.value } : { id: i.id! }) : i.id!;
      if (opts.one) v[key] = [r]; else v[key].push(r);
      inp.value = ''; draw(); opts.onChange?.();
    }, { allowNew: !!opts.people }));
    inp.addEventListener('keydown', e => { if (e.key === 'Backspace' && !inp.value && v[key].length) { v[key].pop(); draw(); opts.onChange?.(); } });
    return w;
  }
  // the archive check box of a form (tools follow the open page): ticked, its project and area boxes offer
  // archived ones too. It starts ticked when the form is opened from an archived page
  archBox(labelEl: HTMLElement) {
    const lab = createEl('label', { cls: 'pn-formarch' }), cb = lab.createEl('input', { type: 'checkbox' }); labelEl.insertAdjacentElement('beforebegin', lab);
    cb.checked = !!this.arch; lab.appendText(' archive'); lab.setAttr('aria-label', 'Offer archived projects and areas too');
    cb.onchange = () => { this.arch = cb.checked; for (const d of Object.values(this.draws)) d(); };
  }
  personItems() { const P = this.P; return () => P.people().map(id => ({ label: P.isYou(id) ? `You (${P.titleOf(id)})` : P.titleOf(id), title: P.titleOf(id), id })); }
  containerItems(names: string[], exclude?: string) { const P = this.P; return () => P.containers(names, !!this.arch).filter(id => id !== exclude).map(id => ({ label: P.titleOf(id) + (P.archived(id) ? ' (archived)' : ''), title: P.titleOf(id), id, sub: names.length > 1 ? TYPE_LABEL[P.nameOf(id)!] : '' })); }
  // forms follow the open page: opened from an archived page, the archive box starts ticked
  pageArch() { const cur = this.P.mainFile()?.basename; return !!cur && !!this.P.nameOf(cur) && this.P.archived(cur); }
  footer(another: boolean) {
    const c = this.contentEl; this.err = c.createDiv({ cls: 'pn-err' });
    const foot = c.createDiv({ cls: 'pn-foot' }); this.addedEl = foot.createDiv({ cls: 'pn-added' });
    const btns = foot.createDiv({ cls: 'pn-ask-btns' });
    if (another) btn(btns, 'Save and add another  (Ctrl+Enter)', () => this.submit(true));
    btn(btns, 'Save  (Enter)', () => this.submit(false), 'mod-cta');
    this.modalEl.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.isComposing || this.anyOpen()) return;
      if (e.ctrlKey || e.metaKey) { e.preventDefault(); this.submit(another); return; }
      if (['TEXTAREA', 'BUTTON', 'SELECT'].includes((e.target as HTMLElement).tagName)) return;
      e.preventDefault(); this.submit(false);
    });
  }
  showError(e: unknown) { if (e instanceof Refused) this.err.setText(e.problems.map(p => p.message).join(' ')); else if (!(e as TxError).rolledBack) { console.error(e); this.err.setText('Could not save: ' + (e as TxError).message); } else this.err.setText('Could not save; nothing was changed. ' + (e as TxError).message); }
  onClose() { this.contentEl.empty(); }
}

// ---------- the task form ----------
export class TaskForm extends FormBase {
  ctx: NewContext; existing: string | null; declare parent: string | null; declare checkDue: () => boolean;
  constructor(P: PN, ctx: NewContext = {}, existing: string | null = null) { super(P); this.ctx = ctx; this.existing = existing; }
  initial(): FormV {
    const P = this.P, ex = this.existing;
    if (ex) {
      const status = !P.doneKnown(ex) || P.bad(ex, 'status') ? (this.badKeys.add('status'), P.bad(ex, 'status') ? P.shown(ex, 'status') : `done: ${P.shown(ex, 'done')}`) : P.isDone(ex) ? (P.str(ex, 'status') === 'cancelled' ? 'cancelled' : 'done') : P.str(ex, 'status') || 'open';
      return { title: this.propText(ex, 'title'), homes: P.store.targets('TaskIn', ex), meeting: P.store.target('TaskFromMeeting', ex), owners: P.ownersOf(ex).map(id => ({ id })), notify: P.notifyOf(ex).map(id => ({ id })), related: P.store.targets('RelatedTo', ex), due: this.propText(ex, 'due'), status, target: this.propText(ex, 'target'), priority: this.propText(ex, 'priority'), branch: this.propText(ex, 'branch'), needed: '' };
    }
    const c = this.ctx, y = P.you();
    // a subtask starts with no owner (its parent's owners are offered as chips); a top-level task with You
    const owners = c.owners ? c.owners.map(id => ({ id })) : (!c.parent && y ? [{ id: y }] : []);
    return { title: c.title || '', homes: [...(c.homes || [])], meeting: c.meeting || null, owners, notify: (c.notify || []).map(id => ({ id })), related: [], due: '', status: 'open', target: '', priority: '', branch: '', needed: '' };
  }
  onOpen() {
    const P = this.P, c = this.contentEl, ex = this.existing; c.addClass('pn-form');
    this.v = this.initial(); this.start = this.initial(); const v = this.v;
    const parent = ex ? P.parentOf(ex) : this.ctx.parent || null; this.parent = parent; this.arch = this.pageArch();
    this.setTitle(ex ? 'Edit task' : parent ? `New subtask of ${P.titleOf(parent)}` : this.ctx.meeting ? `Action item: ${P.titleOf(this.ctx.meeting)}` : 'New task');
    P.note('form-open', { kind: 'task', parent, edit: ex });
    const ti = this.titleInput = this.text(this.field('Title'), 'title', 'What needs doing?');
    if (parent) c.createDiv({ cls: 'pn-sub', text: `Part of: ${[...P.ancestors(parent).reverse(), parent].map(a => P.titleOf(a)).join(' › ')}` });
    // projects and areas: several, none primary. A subtask is where its parent is; an action item with none of
    // its own uses its meeting's
    if (parent) { const hs = P.containersOf(parent); c.createDiv({ cls: 'pn-sub', text: `Projects and areas: ${hs.length ? hs.map(h => P.titleOf(h)).join(', ') : 'none'} (from the parent)` }); }
    else {
      const hw = this.chips('Projects and areas', 'homes', this.containerItems(['Project', 'Area']), { placeholder: 'Type a project or area', archBox: true, onChange: () => this.draws.inh?.() });
      const inh = hw.createDiv({ cls: 'pn-sub' }); this.draws.inh = () => { const mh = !v.homes!.length && v.meeting ? P.ownParentsOf(v.meeting) : []; inh.setText(mh.length ? `Uses the meeting's: ${mh.map(h => P.titleOf(h)).join(', ')}` : !v.homes!.length ? 'None: listed in Warnings' : ''); }; this.draws.inh();
    }
    const r1 = c.createDiv({ cls: 'pn-pair' });
    this.single(this.field('Meeting', r1), 'meeting', () => P.byDateDesc(P.ofName('Meeting', !!this.arch)).map(id => ({ label: `${P.titleOf(id)}`, title: P.titleOf(id), id, sub: P.bad(id, 'date') ? `⚠ ${P.shown(id, 'date')}` : fmtDate(P.str(id, 'date')) })), 'None', null, () => this.draws.inh?.());
    const r2 = c.createDiv({ cls: 'pn-pair' });
    const dw = this.field('Due', r2), drow = dw.createDiv({ cls: 'pn-daterow' });
    const di = drow.createEl('input', { type: 'text', attr: { placeholder: 'fri, next week, 12/4, in 3 days' } }); di.value = v.due!;
    const cal = drow.createEl('input', { type: 'date', attr: { tabindex: '-1' } }); const dshown = dw.createDiv({ cls: 'pn-date-shown' });
    this.markBad(di, 'due'); if (this.badKeys.has('due')) cal.disabled = true;
    const checkDue = () => { if (this.badKeys.has('due')) return true; const r = parseDue(di.value); if (r.empty) { v.due = ''; dshown.setText(''); return true; } if (r.bad) { dshown.setText(`"${di.value}" is not a date I know`); dshown.addClass('is-bad'); return false; } dshown.removeClass('is-bad'); v.due = r.d.format('YYYY-MM-DD'); dshown.setText('→ ' + r.d.format('ddd D MMM YYYY') + (r.d.isBefore(moment(), 'day') ? ' (in the past)' : '')); return true; };
    di.oninput = checkDue; cal.onchange = () => { di.value = cal.value; checkDue(); }; checkDue(); this.start.due = v.due; this.checkDue = checkDue;
    const sel = this.field('Status', r2).createEl('select', { cls: 'dropdown' });
    for (const s of ['open', ...P.settings.statuses.filter(x => x !== 'cancelled'), 'done', 'cancelled']) sel.createEl('option', { text: s, value: s });
    if (this.badKeys.has('status')) sel.createEl('option', { text: `⚠ ${v.status!}`, value: v.status! });
    sel.value = v.status!; sel.onchange = () => { v.status = sel.value; }; this.markBad(sel, 'status');
    // a subtask has at most one owner; its parent's owners are offered as chips to pick from
    const ow = this.chips(parent ? 'Owner' : 'Owners', 'owners', this.personItems(), { people: true, one: !!parent });
    if (parent && !ex) {
      const po = P.ownersOf(parent);
      if (po.length) { const hint = ow.createDiv({ cls: 'pn-pick-from' }); hint.appendText("Parent's owners: "); for (const p of po) btn(hint, P.label(p), () => { v.owners = [{ id: p }]; this.draws.owners!(); }, 'pn-chipbtn'); }
    }
    // the "Waiting on" shortcut
    const wi = this.field('Waiting on (shortcut)').createEl('input', { type: 'text', attr: { placeholder: 'Who you are waiting on: sets the owner and adds You to Notify when done' } });
    this.sugs.push(new ListSuggest(this.app, wi, () => P.people().filter(x => !P.isYou(x)).map(id => ({ label: P.titleOf(id), title: P.titleOf(id), id })), i => { v.owners = [i.isNew ? { name: i.value } : { id: i.id! }]; const y = P.you(); if (y && !v.notify!.some(r => r.id === y)) v.notify!.push({ id: y }); wi.value = ''; this.draws.owners!(); this.draws.notify!(); }, { allowNew: true }));
    this.chips('Notify when done', 'notify', this.personItems(), { people: true });
    if (!parent) this.chips('Related to (other projects and areas)', 'related', this.containerItems(['Project', 'Area']), { placeholder: 'Type a project or area' });
    const r3 = c.createDiv({ cls: 'pn-pair' });
    this.text(this.field('Estimated completion', r3), 'target', 'FY2027 Q3 or a date');
    const prs = this.field('Priority', r3).createEl('select', { cls: 'dropdown' }); for (const x of PRIORITIES) prs.createEl('option', { text: x || '—', value: x }); if (this.badKeys.has('priority')) prs.createEl('option', { text: `⚠ ${v.priority!}`, value: v.priority! }); prs.value = v.priority!; prs.onchange = () => { v.priority = prs.value; }; this.markBad(prs, 'priority');
    this.text(this.field('Git branch', r3), 'branch', '');
    let nta: HTMLTextAreaElement | null = null; if (!ex) { nta = this.field("What's needed").createEl('textarea', { attr: { rows: 2, placeholder: 'Optional. Enter for a new line.' } }); nta.oninput = () => { v.needed = nta!.value; }; }
    this.footer(!ex);
    // keeps projects and areas and meeting, clears the rest
    this.reset = () => { const keep = { homes: [...v.homes!], meeting: v.meeting }; Object.assign(v, this.initial(), keep); this.start = { ...this.initial(), ...keep }; di.value = ''; checkDue(); if (nta) nta.value = ''; prs.value = ''; sel.value = 'open'; for (const d of Object.values(this.draws)) d(); ti.focus(); };
    setTimeout(() => { ti.focus(); if (ti.value) ti.setSelectionRange(ti.value.length, ti.value.length); }, 0);
  }
  async submit(another: boolean) {
    if (this.busy) return;
    const P = this.P, v = this.v;
    if (!v.title.trim()) { this.err.setText('A title is needed.'); this.titleInput.focus(); return; }
    if (!this.checkDue()) { this.err.setText('The due date is not a date I know.'); return; }
    this.busy = true;
    try {
      if (this.existing) { const ok = await P.saveTaskEdit(this.existing, { ...v, title: v.title.trim() }, this.start); if (!ok) return; new Notice('Task saved'); this.confirmed = true; this.close(); return; }
      const id = await P.createTask({ ...v, title: v.title.trim(), parent: this.ctx.parent || null, homes: this.parent ? [] : v.homes }, { ask: true });
      if (!id) return;
      P.afterCreate(id);
      if (another) { this.added.push(v.title.trim()); this.addedEl.setText(`Added ${this.added.length}: ${this.added.join(' · ')}`); this.reset(); }
      else { this.confirmed = true; this.close(); }
    } catch (e) { this.showError(e); }
    finally { this.busy = false; }
  }
}

// ---------- the form for every other type (create and edit) ----------
const FORM_FIELDS = {
  Project: ['title', 'areas', 'relatedAreas', 'scope', 'started', 'people', 'about'], Area: ['title', 'about'], Meeting: ['title', 'date', 'time', 'homes', 'related', 'attendees'],
  Person: ['title', 'role', 'org', 'email', 'phone'],
  Note: ['title', 'homes', 'related', 'about'], Runbook: ['title', 'homes', 'related', 'frequency', 'about'], WriteUp: ['title', 'homes', 'related', 'about'], FilePath: ['title', 'path', 'homes', 'related', 'about'], WebLink: ['title', 'url', 'homes', 'related', 'about'],
};
export type FormName = keyof typeof FORM_FIELDS;
export class NoteForm extends FormBase {
  name: FormName; ctx: NewContext; existing: string | null; declare drawWhen: () => MomentT | null;
  constructor(P: PN, name: FormName, ctx: NewContext = {}, existing: string | null = null) { super(P); this.name = name; this.ctx = ctx; this.existing = existing; }
  initial() {
    const P = this.P, ex = this.existing, c = this.ctx, n = this.name, y = P.you();
    if (ex) {
      const v: FormV = { title: this.propText(ex, 'title') };
      for (const f of FORM_FIELDS[n]) {
        if (['role', 'org', 'email', 'phone', 'time', 'frequency', 'url', 'path', 'scope', 'started'].includes(f)) v[f as TextKey | 'scope'] = this.propText(ex, f);
        if (f === 'date') v.when = this.propText(ex, 'date', 'when');
        if (f === 'areas') v.areas = P.areasOf(ex); if (f === 'relatedAreas') v.relatedAreas = P.relatedAreasOf(ex); if (f === 'people') v.people = P.store.targets('ProjectPerson', ex).map(id => ({ id }));
        if (f === 'homes') v.homes = P.ownParentsOf(ex); if (f === 'attendees') v.attendees = P.attendance(ex).map(a => ({ id: a.person }));
        if (f === 'related') v.related = P.store.targets(n === 'Meeting' ? 'RelatedTo' : 'KnowledgeFor', ex);
      }
      if (n === 'Project') v.scope = v.scope || 'work';
      return v;
    }
    const v: FormV = { title: c.title || '', about: '' };
    for (const f of FORM_FIELDS[n]) {
      if (['role', 'org', 'email', 'phone', 'time', 'frequency', 'url', 'path', 'started'].includes(f)) v[f as TextKey] = '';
      if (f === 'scope') v.scope = 'work'; if (f === 'areas') v.areas = [...(c.areas || [])]; if (f === 'relatedAreas') v.relatedAreas = []; if (f === 'people') v.people = [];
      if (f === 'date') v.when = 'today'; if (f === 'homes') v.homes = [...(c.homes || [])]; if (f === 'related') v.related = []; if (f === 'attendees') v.attendees = y ? [{ id: y }] : [];
    }
    return v;
  }
  onOpen() {
    const P = this.P, c = this.contentEl, n = this.name, ex = this.existing, F: readonly string[] = FORM_FIELDS[n]; c.addClass('pn-form'); c.dataset.type = n;
    this.v = this.initial(); this.start = this.initial(); const v = this.v; this.arch = this.pageArch();
    this.setTitle(ex ? `Edit ${TYPE_LABEL[n]}` : `New ${TYPE_LABEL[n]}`); P.note('form-open', { kind: n, edit: ex });
    const tw = this.field(n === 'Person' || n === 'Area' ? 'Name' : 'Title');
    const ti = this.titleInput = this.text(tw, 'title', ({ Project: 'What is the project?', Area: 'e.g. your section, a division you work for, a system you maintain', Meeting: 'What is the meeting?', Person: 'Their name', WebLink: 'What the page is', FilePath: 'What the file or folder is' } as Partial<Record<FormName, string>>)[n] || 'Title');
    const uniq = P.rules.byId('E-unique-title')?.def.objects.includes(n);
    const dup = tw.createDiv({ cls: 'pn-sub pn-dup' });
    if (uniq) ti.addEventListener('input', () => { const k = norm(ti.value); const same = k && P.ofName(n).find(x => x !== ex && norm(P.titleOf(x)) === k); dup.setText(same ? `There is already a ${TYPE_LABEL[n]} called “${P.titleOf(same)}”. Saving makes a second one (listed under Repeated titles in Warnings).` : ''); });
    if (F.includes('url')) this.text(this.field('Web address'), 'url', 'https://…');
    if (F.includes('path')) this.text(this.field('File or folder path'), 'path', 'C:\\… or \\\\server\\share\\…');
    if (F.includes('areas')) this.chips('Areas', 'areas', this.containerItems(['Area']), { placeholder: 'Type an area', archBox: true });
    if (F.includes('relatedAreas')) this.chips('Related areas', 'relatedAreas', this.containerItems(['Area']), { placeholder: 'Type an area' });
    if (F.includes('scope')) { const r = c.createDiv({ cls: 'pn-pair' }); const s = this.field('Scope', r).createEl('select', { cls: 'dropdown' }); for (const x of ['work', 'personal']) s.createEl('option', { text: x, value: x }); if (this.badKeys.has('scope')) s.createEl('option', { text: `⚠ ${v.scope!}`, value: v.scope! }); s.value = v.scope!; s.onchange = () => { v.scope = s.value; }; this.markBad(s, 'scope'); if (ex) this.text(this.field('Started (date)', r), 'started', 'YYYY-MM-DD; empty = when it was made'); }
    if (F.includes('people')) this.chips('Involved people', 'people', this.personItems(), { people: true });
    if (F.includes('date')) {
      const r1 = c.createDiv({ cls: 'pn-pair' });
      const ww = this.field('Date', r1), row = ww.createDiv({ cls: 'pn-daterow' });
      const wi = row.createEl('input', { type: 'text', attr: { placeholder: 'today, fri, next week, 12/4, yesterday' } }); wi.value = v.when!;
      const cal = row.createEl('input', { type: 'date', attr: { tabindex: '-1' } }); const shown = ww.createDiv({ cls: 'pn-date-shown' });
      this.markBad(wi, 'when'); if (this.badKeys.has('when')) cal.disabled = true;
      this.drawWhen = () => { if (this.badKeys.has('when')) { shown.setText(''); return null; } const r = parseWhen(wi.value); if (r.bad) { shown.setText(`"${wi.value}" is not a date I know`); shown.addClass('is-bad'); return null; } shown.removeClass('is-bad'); shown.setText('→ ' + r.d!.format('ddd D MMM YYYY')); return r.d!; };
      wi.oninput = () => { v.when = wi.value; this.drawWhen(); }; cal.onchange = () => { wi.value = cal.value; v.when = cal.value; this.drawWhen(); }; this.drawWhen();
      this.text(this.field('Time', r1), 'time', '10:00 (optional)');
    }
    if (F.includes('homes')) this.chips('Projects and areas', 'homes', this.containerItems(['Project', 'Area']), { placeholder: 'Type a project or area', archBox: true });
    if (F.includes('related')) this.chips('Related to (other projects and areas)', 'related', this.containerItems(['Project', 'Area']), { placeholder: 'Type a project or area' });
    if (F.includes('attendees')) this.chips(ex ? 'Invited' : 'Attendees', 'attendees', this.personItems(), { people: true });
    for (const [f, label] of [['role', 'Role'], ['org', 'Organisation'], ['email', 'Email'], ['phone', 'Phone'], ['frequency', 'How often it is run']] as [TextKey, string][]) if (F.includes(f)) this.text(this.field(label), f, '');
    let ta: HTMLTextAreaElement | null = null;
    if (F.includes('about') && !ex) { ta = this.field(({ Project: 'What it is', Area: 'What it covers', Runbook: 'What it produces / why', WriteUp: 'Background / context' } as Partial<Record<FormName, string>>)[n] || 'Text').createEl('textarea', { attr: { rows: 3, placeholder: 'Optional. Enter for a new line.' } }); ta.oninput = () => { v.about = ta!.value; }; }
    this.footer(!ex);
    this.reset = () => { const keep = { areas: v.areas, when: v.when, homes: v.homes, related: v.related }; Object.assign(v, this.initial(), Object.fromEntries(Object.entries(keep).filter(([k]) => k in v))); this.start = JSON.parse(JSON.stringify(v)) as FormV; this.start.title = ''; v.title = ''; dup.setText(''); if (ta) ta.value = ''; for (const d of Object.values(this.draws)) d(); ti.focus(); };
    setTimeout(() => { ti.focus(); if (ti.value) ti.setSelectionRange(ti.value.length, ti.value.length); }, 0);
  }
  async submit(another: boolean) {
    if (this.busy) return;
    const P = this.P, v = this.v, n = this.name;
    if (!v.title.trim()) { this.err.setText(n === 'Person' || n === 'Area' ? 'A name is needed.' : 'A title is needed.'); this.titleInput.focus(); return; }
    let date = null; if ((FORM_FIELDS[n] as readonly string[]).includes('date') && !this.badKeys.has('when')) { date = this.drawWhen(); if (!date) { this.err.setText('The date is not a date I know.'); return; } }
    if (v.started && !this.badKeys.has('started') && !moment(v.started, 'YYYY-MM-DD', true).isValid()) { this.err.setText('Started: write the date as YYYY-MM-DD.'); return; }
    this.busy = true;
    try {
      // a date that cannot be read stays as it is (read-only field): compared unchanged, never written
      const vals = { ...v, title: v.title.trim() }; if (date) { vals.date = date.format('YYYY-MM-DD'); delete vals.when; } else if ('when' in vals) { vals.date = vals.when; delete vals.when; }
      if (this.existing) {
        const start = { ...this.start }; if ('when' in start) { start.date = start.when; delete start.when; }
        const ok = n === 'Project' ? await P.saveProjectEdit(this.existing, vals, start) : await P.saveSimpleEdit(this.existing, vals, start);
        if (!ok) return; new Notice(`${cap(TYPE_LABEL[n]!)} saved`); this.confirmed = true; this.close(); return;
      }
      const id = await P.createObject(n, vals, { ask: true, fromAll: !!this.ctx.fromAll });
      if (!id) return;
      P.afterCreate(id);
      if (another) { this.added.push(vals.title); this.addedEl.setText(`Added ${this.added.length}: ${this.added.join(' · ')}`); this.reset(); }
      else { this.confirmed = true; this.close(); }
    } catch (e) { this.showError(e); }
    finally { this.busy = false; }
  }
}

// ---------- step 10: the first-run setup (Welcome) ----------
export class SetupModal extends Modal {
  P: PN; declare err: HTMLElement;
  constructor(P: PN) { super(P.app); this.P = P; }
  onOpen() {
    const P = this.P, c = this.contentEl, again = P.settings.setupDone; c.addClass('pn-form'); c.addClass('pn-setup');
    this.setTitle(again ? 'Set up Project Notebook (check and repair)' : 'Welcome to Project Notebook');
    c.createDiv({ cls: 'pn-sub', text: again ? 'Setup was done before. Running it again puts back anything missing (its pages) and never makes a second copy.' : 'A few things to start with. You can change all of them later.' });
    const nw = c.createDiv({ cls: 'pn-field' }); nw.createEl('label', { text: 'Your name' });
    const y = P.you(); const ni = nw.createEl('input', { type: 'text', attr: { placeholder: 'e.g. Sam Taylor' } }); ni.value = y ? P.titleOf(y) : ''; if (y) { ni.disabled = true; nw.createDiv({ cls: 'pn-sub', text: 'This is You. Change the name on your own page.' }); } else nw.createDiv({ cls: 'pn-sub', text: 'Makes your Person note; you show as “You” in lists and forms.' });
    const aw = c.createDiv({ cls: 'pn-field' }); aw.createEl('label', { text: 'Your areas (optional, one per line)' });
    const ai = aw.createEl('textarea', { attr: { rows: 3, placeholder: 'e.g. App Dev & Support\nInfrastructure' } });
    aw.createDiv({ cls: 'pn-sub', text: 'An area is a part of your work that never ends: your section, a system you look after. Projects and routine work sit in areas.' });
    const lw = c.createDiv({ cls: 'pn-field pn-checklist' }); lw.createEl('label', { text: 'Hide link notes from search (do this yourself, once)' });
    lw.createDiv({ cls: 'setting-item-description', text: 'Project Notebook keeps each link between two notes (an owner, an area of a project) as a small note in the Links folder. To keep them out of Obsidian\'s search and graph: Settings › Files and links › Excluded files › Manage, add the folder below.' });
    const row = lw.createDiv({ cls: 'pn-btnrow' }); row.createEl('code', { text: 'Links/' }); btn(row, 'Copy “Links/”', async () => { await navigator.clipboard.writeText('Links/'); new Notice('Copied: Links/'); });
    const hw = c.createDiv({ cls: 'pn-field pn-checklist' }); hw.createEl('label', { text: 'Optional: Ctrl+P for the Action palette (do this yourself, once)' });
    hw.createDiv({ cls: 'setting-item-description', text: 'Everything Project Notebook does is in its Action palette (Ctrl+Shift+P); most of Obsidian\'s own commands are not needed here. To give the Action palette Obsidian\'s usual Ctrl+P: Settings › Hotkeys, set "Project Notebook: Action palette" to Ctrl+P and "Command palette: Open command palette" to Ctrl+Shift+P.' });
    this.err = c.createDiv({ cls: 'pn-err' });
    const b = c.createDiv({ cls: 'pn-ask-btns' });
    btn(b, 'Later', () => this.close());
    btn(b, again ? 'Check and repair' : 'Set up', async () => {
      const name = ni.value.trim(); if (!y && !name) { this.err.setText('Your name is needed.'); ni.focus(); return; }
      const areas = ai.value.split('\n').map(s => s.trim()).filter(Boolean);
      try { const r = await P.runSetup(name, areas); if (r) { this.close(); } } catch (e) { this.err.setText(e instanceof Refused ? e.problems.map(p => p.message).join(' ') : 'Setup failed; nothing was made. ' + (e as TxError).message); }
    }, 'mod-cta');
    setTimeout(() => (y ? ai : ni).focus(), 0);
  }
  onClose() { this.contentEl.empty(); }
}

// ---------- search: title, aliases and the type word; never the ID; archived only when asked ----------
// a found note (rank, recent and open-task rows); `create` rows offer a new task
interface FoundRow { id: string; proj: string | null; matches?: SearchMatches | null; arch?: boolean; recent?: boolean; score?: number; create?: undefined }
type JumpRow = FoundRow | { create: string; proj: string | null; id?: undefined; matches?: undefined; arch?: undefined; recent?: undefined };
// the projects and areas a note belongs to (itself for a project or area), for search
function homesOfAny(P: PN, id: string) { const n = P.nameOf(id); if (n === 'Project' || n === 'Area') return [id]; if (n === 'Task' || n === 'Meeting' || KNOWLEDGE.includes(n as typeof KNOWLEDGE[number])) return P.containersOf(id); return []; }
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
function renderRow(P: PN, it: JumpRow, el: HTMLElement) {
  if (it.create) { el.createDiv({ cls: 'pn-jb-title', text: `＋ New task “${it.create}”` }); el.createDiv({ cls: 'pn-jb-sub', text: (it.proj ? `in ${P.titleOf(it.proj)}` : 'no project or area (Warnings)') + ' · opens the form' }); return; }
  const fm = P.fm(it.id!);
  const tl = el.createDiv({ cls: 'pn-jb-title' }); renderMatches(tl, P.titleOf(it.id!), it.matches ?? null);
  if (fm.done === true) tl.createSpan({ cls: 'pn-jb-done', text: ' ✓ done' });
  if (it.arch) tl.createSpan({ cls: 'pn-jb-done', text: ' (archived)' });
  el.createDiv({ cls: 'pn-jb-sub', text: [TYPE_LABEL[P.nameOf(it.id!)!], it.proj && it.proj !== it.id ? P.titleOf(it.proj) : null, it.recent ? 'recent' : null].filter(Boolean).join(' · ') });
}
function recentItems(P: PN, exclude: string | null | undefined, arch: boolean): FoundRow[] { return P.nav.recent.map(r => r.id).filter(id => id !== exclude && P.exists(id) && P.nameOf(id) && (arch || !P.archived(id))).slice(0, 7).map(id => ({ id, proj: homesOfAny(P, id)[0] || null, recent: true, arch: P.archived(id) })); }
// the archive check box of the Navigation palette and @@ (tools follow the open page; Alt+A switches it)
const pageIsArchived = (P: PN, id: string | null | undefined) => !!id && !!P.nameOf(id) && P.archived(id);
export class TitleLinkSuggest extends EditorSuggest<FoundRow> {
  P: PN; arch: boolean | null; declare file: TFile | null;
  constructor(P: PN) {
    super(P.app); this.P = P; this.arch = null;
    this.setInstructions([{ command: '↵', purpose: 'insert link' }, { command: 'alt A', purpose: 'include archive' }]);
    this.scope.register(['Alt'], 'a', () => { this.arch = !this.archOn(); const ed = this.context?.editor; if (ed) ed.setCursor(ed.getCursor()); return false; });
  }
  archOn() { return this.arch ?? pageIsArchived(this.P, this.file?.basename); }
  onTrigger(cursor: EditorPosition, editor: Editor, file: TFile | null): EditorSuggestTriggerInfo | null {
    if (file !== this.file) this.arch = null;
    if (pageIsArchived(this.P, file?.basename)) return null; // archived pages are read-only: no @@ there
    const before = editor.getLine(cursor.line).slice(0, cursor.ch);
    const mm = before.match(/^(.*[^\w@])?@@([^\][|#]*)$/); if (!mm) return null;
    const q = mm[2]!; this.file = file;
    return { start: { line: cursor.line, ch: cursor.ch - q.length - 2 }, end: cursor, query: q };
  }
  getSuggestions(ctx: EditorSuggestContext) { const P = this.P, arch = this.archOn(); if (!ctx.query.trim()) return recentItems(P, ctx.file?.basename, arch); return rank(P, ctx.query, null, arch).filter(it => it.id !== ctx.file?.basename).slice(0, 12); }
  renderSuggestion(it: FoundRow, el: HTMLElement) { renderRow(this.P, it, el); }
  selectSuggestion(it: FoundRow) {
    const { editor, start, end } = this.context!;
    const line = editor.getLine(end.line); const close = line.slice(end.ch, end.ch + 2) === ']]' ? 2 : 0;
    editor.replaceRange(this.P.linkText(it.id), start, { line: end.line, ch: end.ch + close });
  }
}
export class NavigationPalette extends SuggestModal<JumpRow> {
  P: PN; cur: string | null; arch: boolean; curProject: string | null; declare newTab: boolean;
  constructor(P: PN) {
    super(P.app); this.P = P;
    const cur = P.mainFile()?.basename || null; this.cur = cur; this.arch = pageIsArchived(P, cur);
    this.curProject = cur && P.nameOf(cur) ? (P.nameOf(cur) === 'Project' || P.nameOf(cur) === 'Area' ? cur : P.nav.current && homesOfAny(P, cur).includes(P.nav.current) ? P.nav.current : homesOfAny(P, cur)[0] || null) : null;
    this.hint();
    this.setInstructions([{ command: '↵', purpose: 'open' }, { command: 'ctrl ↵', purpose: 'new tab' }, { command: 'shift ↵', purpose: 'new task' }, { command: 'alt A', purpose: 'include archive' }, { command: 'esc', purpose: 'close' }]);
    this.scope.register(['Mod'], 'Enter', e => { this.newTab = true; this.selectActiveSuggestion?.(e); return false; });
    this.scope.register(['Shift'], 'Enter', () => { this.createNow(); return false; });
    this.scope.register(['Alt'], 'a', () => { this.arch = !this.arch; this.hint(); this.inputEl.dispatchEvent(new Event('input')); return false; });
  }
  hint() { this.setPlaceholder(`Find a note…${this.curProject ? ` (favouring ${this.P.titleOf(this.curProject)})` : ''}${this.arch ? ' (archive included)' : ''}`); }
  exactTask(q: string) { const k = norm(q); return this.P.tasks().find(t => norm(this.P.titleOf(t)) === k) || null; }
  getSuggestions(q: string) {
    const P = this.P;
    if (!q.trim()) { const rec: JumpRow[] = recentItems(P, this.cur, this.arch), seen = new Set(rec.map(r => r.id)); const open = this.curProject ? P.topTasksOf(this.curProject).filter(t => !P.isDone(t) && !seen.has(t)).slice(0, 5).map(id => ({ id, proj: this.curProject })) : []; return [...rec, ...open]; }
    const r: JumpRow[] = rank(P, q, this.curProject, this.arch).slice(0, 15);
    if (!this.exactTask(q)) r.push({ create: q.trim(), proj: this.curProject });
    return r;
  }
  renderSuggestion(it: JumpRow, el: HTMLElement) { el.addClass('pn-jb-row'); renderRow(this.P, it, el); }
  createNow() { const q = this.inputEl.value.trim(); if (!q) return; const ex = this.exactTask(q); if (ex) { new Notice(`A task called “${this.P.titleOf(ex)}” already exists, so no new one was started.`); return; } this.close(); new TaskForm(this.P, { homes: this.curProject ? [this.curProject] : [], title: q }).open(); }
  async onChooseSuggestion(it: JumpRow, evt: MouseEvent | KeyboardEvent) { if (it.create) { new TaskForm(this.P, { homes: it.proj ? [it.proj] : [], title: it.create }).open(); return; } await this.P.openId(it.id!, this.newTab || evt?.ctrlKey || evt?.metaKey); }
}

// The Action palette: the open page's actions (the same list as its ⋯ menu) first, then the global commands.
// Obsidian's own palette stays separate; our commands are registered there too, for hotkeys.
type ActionRow = (PageAction | GlobalCommand) & { where?: string; matches?: SearchMatches | null };
export class ActionPalette extends SuggestModal<ActionRow> {
  P: PN; page: ActionRow[]; cmds: ActionRow[];
  constructor(P: PN) {
    super(P.app); this.P = P;
    const cur = P.mainFile()?.basename || null;
    this.page = cur && P.nameOf(cur) ? P.pageActions(cur).map(a => ({ ...a, where: P.titleOf(cur) })) : [];
    this.cmds = P.globalCommands.map(c => ({ ...c }));
    this.setPlaceholder(this.page.length ? `Select an action… (${P.titleOf(cur!)} first)` : 'Select an action…');
    this.setInstructions([{ command: '↑↓', purpose: 'choose' }, { command: '↵', purpose: 'do it' }, { command: 'esc', purpose: 'close' }]);
  }
  getSuggestions(q: string) {
    if (!q.trim()) return [...this.page, ...this.cmds];
    const fz = prepareFuzzySearch(q.trim()), hit = (list: ActionRow[]) => list.map(a => ({ a, r: fz(a.title) })).filter((x): x is { a: ActionRow; r: SearchResult } => !!x.r).sort((x, y) => y.r.score - x.r.score).map(x => ({ ...x.a, matches: x.r.matches }));
    return [...hit(this.page), ...hit(this.cmds)];
  }
  renderSuggestion(a: ActionRow, el: HTMLElement) { el.addClass('pn-jb-row'); renderMatches(el.createDiv({ cls: 'pn-jb-title' }), a.title, a.matches || null); el.createDiv({ cls: 'pn-jb-sub', text: a.where ? `This page: ${a.where}` : 'Command' }); }
  onChooseSuggestion(a: ActionRow) { this.P.note('do', { title: a.title, page: !!a.where }); setTimeout(() => a.fn(), 0); }
}

export class Settings extends PluginSettingTab {
  P: PN;
  constructor(P: PN) { super(P.app, P); this.P = P; }
  display() {
    const c = this.containerEl, P = this.P; c.empty();
    new Setting(c).setName('You').setDesc(`Your Person note: ${P.you() ? P.titleOf(P.you()!) : '(not set: run "Set up Project Notebook")'}`).addButton(b => b.setButtonText('Set up / repair').onClick(() => P.openSetup()));
    new Setting(c).setName('Undo history').setDesc('How many actions Undo and the History list keep (kept after closing Obsidian, on this computer only).').addText(t => t.setValue(String(P.settings.undoHistory)).onChange(async v => { const n = Math.max(1, Math.min(1000, parseInt(v, 10) || 100)); P.settings.undoHistory = n; await P.save(); }));
    c.createEl('h3', { text: 'Checks (what Warnings shows)' });
    c.createDiv({ cls: 'setting-item-description', text: 'Switched off, a check asks nothing and its Warnings section disappears. Things you chose to leave as they are (exceptions) are listed under each.' });
    const exRow = (s: Setting, r: Rule) => { const ex = P.rules.exceptions[r.id] || []; s.setDesc(ex.length ? `Left as they are: ${ex.filter(id => P.exists(id)).map(id => P.titleOf(id)).join(', ') || '(none still there)'}` : 'No exceptions.'); if (ex.length) s.addButton(b => b.setButtonText('Clear exceptions').onClick(async () => { delete P.rules.exceptions[r.id]; await P.rules.saveExceptions(); P.store.v++; P.bump(); this.display(); })); };
    const muteToggle = (s: Setting, r: Rule) => s.addToggle(t => { t.setValue(!(P.settings.muted || []).includes(r.id)).onChange(async on => { const m = new Set(P.settings.muted || []); if (on) m.delete(r.id); else m.add(r.id); P.settings.muted = [...m]; await P.save(); P.store.v++; P.bump(); }); if (P.settings.hangingOff && HANGING[r.id]) t.setDisabled(true); });
    // the Hanging switch tree: all hanging items, then each type; an item's own state is an exception
    new Setting(c).setName('Hanging items').setDesc('Things with no project, area or other parent. Off: none of the types below is listed.').addToggle(t => t.setValue(!P.settings.hangingOff).onChange(async on => { P.settings.hangingOff = !on; await P.save(); P.store.v++; P.bump(); this.display(); }));
    for (const r of Object.keys(HANGING).map(id => P.rules.byId(id)).filter((r): r is Rule => !!r)) { const s = new Setting(c).setName(HANGING_LABEL[r.id]!).setClass('pn-setting-sub'); exRow(s, r); muteToggle(s, r); }
    for (const r of P.rules.expectationsList.filter(r => !HANGING[r.id])) { const s = new Setting(c).setName(r.label); exRow(s, r); muteToggle(s, r); }
    c.createEl('h3', { text: 'View' });
    new Setting(c).setName('Open notes in the Project Notebook view').setDesc('Shows each note\'s title in its tab, header and window title. Off: notes open in Obsidian\'s own view (the tab shows the file\'s ID).').addToggle(t => t.setValue(P.settings.ownView).onChange(v => P.setOwnView(v)));
    new Setting(c).setName('Open Home at start').addToggle(t => t.setValue(P.settings.homeAtStart).onChange(async v => { P.settings.homeAtStart = v; await P.save(); }));
    new Setting(c).setName('Clicking a broken link creates a note').setDesc('Obsidian\'s own behaviour. Off: a link that cannot be found reads as plain text.').addToggle(t => t.setValue(P.settings.brokenLinkCreates).onChange(async v => { P.settings.brokenLinkCreates = v; P.applyBodyClasses(); await P.save(); }));
    new Setting(c).setName('Restore drill-down on Back').addToggle(t => t.setValue(P.settings.restoreOnBack).onChange(async v => { P.settings.restoreOnBack = v; await P.save(); }));
    c.createEl('h3', { text: 'Where Undo is kept' });
    c.createDiv({ cls: 'setting-item-description', text: P.journal?.dir || '' });
  }
}
