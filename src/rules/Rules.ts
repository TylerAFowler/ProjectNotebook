// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { ask } from '../dialogs/AskDialog';
import type { RuleId } from '../schema/schema-types';
import { HANGING, STATE_DIR } from '../shared/constants';
import { entriesOf, keysOf } from '../shared/util';
import type { Host } from '../Host';
import type { Schema } from '../schema/Schema';
import type { Edge } from '../relationships/types';
import type { Transaction } from '../old_concepts/transactions/Transaction';
import type { TransactionView } from '../old_concepts/transactions/TransactionView';
import type { Problem } from '../old_concepts/transactions/types';
import { CONSTRAINTS } from './constraints';
import { Derived } from './Derived';
import { EXPECTATIONS } from './expectations';
import { Expectation } from './Rule';
import type { Constraint, RuleContext } from './Rule';
import { StoreView } from './StoreView';

// ==== GROUP: Types ====
// What: any rule
// Kind: Definition (type)
// Why grouped: one local type
type AnyRule = Constraint | Expectation;
// ==== END GROUP: Types ====

export class Rules {
  // a Rule has an ID (the schema's), a type and a check. Constraints are checked in every transaction before any write
  // and block it (never muted). Expectations never block: an action from a form that would newly break one asks first
  // (Continue = this object becomes an exception · Don't ask again = mute the expectation · Back); objects failing one
  // are listed in Warnings. Exceptions live in .project-notebook/exceptions.json (one list for the vault) and clear by
  // themselves when the check passes again. Generic code never names a type except through the schema's relationship
  // ends and interfaces
  // ==== GROUP: Rule list ====
  // What: the rules made from the schema, by kind and by ID; muting
  // Kind: Rules engine
  // Why grouped: how rules are found
  plugin: Host; list: AnyRule[] = [];
  exceptions: Record<string, string[]> = {}; // rule ID -> object IDs
  constructor(plugin: Host, schema: Schema) {
    this.plugin = plugin;
    for (const [id, def] of entriesOf(schema.rules)) {
      const C = (def.type === 'Constraint' ? CONSTRAINTS : EXPECTATIONS)[id];
      if (!C) { console.warn('PN: no code for rule', id); continue; }
      const r = new C(id, def); r.plugin = plugin; this.list.push(r);
    }
  }
  get constraintsList() { return this.list.filter((r): r is Constraint => r.type === 'Constraint'); }
  get expectationsList() { return this.list.filter((r): r is Expectation => r.type === 'Expectation'); }
  byId(id: string) { return this.list.find(r => r.id === id); }
  muted(id: string) { if (HANGING[id] && this.plugin.settings.hangingOff) return true; return (this.plugin.settings.muted || []).includes(id); }
  // ==== END GROUP: Rule list ====
  // ==== GROUP: Exceptions ====
  // What: exceptions.json loaded and saved; exceptions added, cleared and swept
  // Kind: Rules engine (state)
  // Why grouped: everything about exceptions
  async loadExceptions() { try { this.exceptions = JSON.parse(await this.plugin.app.vault.adapter.read(`${STATE_DIR}/exceptions.json`)) as Record<string, string[]>; } catch { this.exceptions = {}; } }
  saveExceptions() { return this.plugin.writeState('exceptions.json', this.exceptions); }
  isException(rule: string, id: string) { return (this.exceptions[rule] || []).includes(id); }
  addException(rule: string, id: string) { const l = this.exceptions[rule] || (this.exceptions[rule] = []); if (!l.includes(id)) { l.push(id); this.saveExceptions(); } }
  clearException(rule: string, id: string) { const l = this.exceptions[rule]; if (!l) return; const i = l.indexOf(id); if (i >= 0) { l.splice(i, 1); if (!l.length) delete this.exceptions[rule]; this.saveExceptions(); } }
  sweep() {
    // satisfied again: the exception clears by itself when the check passes (run after changes, debounced)
    const v = new StoreView(this.plugin.store); let changed = false;
    for (const [rule, ids] of Object.entries(this.exceptions)) {
      const r = this.byId(rule); if (!r || !(r instanceof Expectation)) continue;
      // a note with a property error keeps its exception: whether the check passes cannot be told
      const keep = ids.filter(id => !v.exists(id) || v.hasError(id) || (r.applies(v, id) && r.fails(v, id)));
      if (keep.length !== ids.length) { changed = true; if (keep.length) this.exceptions[rule] = keep; else delete this.exceptions[rule]; this.plugin.note('exception-cleared', { rule, n: ids.length - keep.length }); }
    }
    if (changed) this.saveExceptions();
  }
  // ==== END GROUP: Exceptions ====
  // ==== GROUP: Inside a transaction ====
  // What: relationship hooks, the rule context, constraints, expectations about to break
  // Kind: Rules engine (transaction step)
  // Why grouped: what a transaction asks the rules before it commits
  beforeCommit(transaction: Transaction): Promise<void> {
    // relationship hooks that add steps to the same transaction (NextAction: cleared when its task is finished, moved
    // out or deleted; no prompt and no change to the order)
    this.relationshipHooks(transaction); return Promise.resolve();
  }
  relationshipHooks(transaction: Transaction) {
    // the same hooks, synchronous: a commit of an open note's pieces runs them too, so every note the commit affects is
    // written in its one SQLite transaction
    const v = transaction.view();
    for (const e of transaction.store.allEdges('NextAction')) {
      if (!v.exists(e.from) || !e.to || v.target('NextAction', e.from) !== e.to) continue;
      if (!v.exists(e.to) || Derived.done(v, e.to) || !Derived.containers(v, e.to).includes(e.from)) { transaction.set(e.from, 'next_action', undefined); transaction.notes.push(`next action of ${v.title(e.from)} cleared`); }
    }
  }
  context(v: TransactionView, transaction: Transaction): RuleContext {
    const objects = new Set<string>(), newEdges: Edge[] = [];
    for (const c of transaction.changes.values()) {
      if (c.link) { const fm = c.kind === 'trash' ? transaction.store.frontMatter(c.id) : v.frontMatter(c.id); for (const k of ['from', 'to']) { const t = transaction.store.resolve(fm?.[k])?.to; if (t) objects.add(t); } }
      else objects.add(c.id);
      if (c.kind === 'trash' && !c.link) for (const rn of keysOf(transaction.store.schema.relationships)) for (const e of transaction.store.incoming.get(rn)?.get(c.id) || []) objects.add(e.from);
    }
    for (const [rel, edges] of v.added) for (const e of edges) {
      const base = transaction.store.contrib.get(e.via || e.from) || [];
      if (!base.some(b => b.relationship === e.relationship && b.from === e.from && b.to === e.to && JSON.stringify(b.attributes) === JSON.stringify(e.attributes))) newEdges.push(e);
    }
    return { objects: [...objects], newEdges };
  }
  constraints(v: TransactionView, transaction: Transaction): Problem[] {
    const ctx = this.context(v, transaction), out: Problem[] = [];
    for (const r of this.constraintsList) { try { for (const p of r.check(v, transaction, ctx)) out.push({ rule: r.id, ...p }); } catch (e) { console.error('PN rule', r.id, e); } }
    const seen = new Set(); return out.filter(p => { const k = p.rule + p.message; if (seen.has(k)) return false; seen.add(k); return true; });
  }
  async expectations(v: TransactionView, transaction: Transaction) {
    // expectations about to break: asked only when the transaction says so (forms); merged by count per expectation
    if (!transaction.options.ask) return true;
    const ctx = this.context(v, transaction), base = new StoreView(transaction.store);
    for (const r of this.expectationsList) {
      if (this.muted(r.id) || r.askInForms) continue;
      const handled = transaction.handled.get(r.id) || new Set<string>();
      const hits = ctx.objects.filter(id => {
        if (!v.exists(id) || v.hasError(id) || handled.has(id) || this.isException(r.id, id) || !r.applies(v, id) || !r.fails(v, id)) return false;
        const created = transaction.changes.get(id)?.kind === 'create';
        if (created && r.askOnCreate === false) return false;
        return created || !(base.exists(id) && r.applies(base, id) && r.fails(base, id));
      });
      if (!hits.length) continue;
      const a = await ask(this.plugin, 'Are you sure?', r.aboutToBreak(v, hits), [['go', 'Continue', { cta: true }], ['mute', "Continue, and don't ask again"], ['back', 'Back', { cancel: true }]]);
      if (!a || a === 'back') return false;
      if (a === 'mute') { this.plugin.settings.muted = [...new Set([...(this.plugin.settings.muted || []), r.id])]; await this.plugin.save(); }
      else for (const id of hits) transaction.exceptions.push([r.id, id]);
    }
    return true;
  }
  // ==== END GROUP: Inside a transaction ====
  // ==== GROUP: Warnings and property errors ====
  // What: rows failing each expectation (not exceptions, not muted, never archived); property errors shown live, never dismissed
  // Kind: Rules engine (queries for Warnings)
  // Why grouped: what the Warnings page lists
  warnings() {
    // rows failing each expectation: not exceptions, not muted, never archived
    return this.plugin.store.memo('warnings', '', () => {
      const v = new StoreView(this.plugin.store), out: { rule: RuleId; label: string; ids: string[] }[] = [];
      for (const r of this.expectationsList) {
        if (this.muted(r.id)) continue;
        const ids: string[] = [];
        // a note with a property error is listed under Property errors instead: logic never acts on a value it cannot read
        for (const id of this.plugin.store.ids()) if (!v.hasError(id) && r.applies(v, id) && r.fails(v, id) && !this.isException(r.id, id) && !Derived.archived(v, id)) ids.push(id);
        out.push({ rule: r.id, label: r.label, ids });
      }
      return out;
    });
  }
  warningsCount() { return this.warnings().reduce((a, s) => a + s.ids.length, 0) + this.propertyErrors().length + this.plugin.workingCopies.blocked().filter(e => !this.plugin.store.hasError(e.id)).length; } // a blocked working copy with a property error is counted once
  propertyErrors(): string[] {
    // constraints found broken in the vault (property errors), shown live, never dismissed
    return this.plugin.store.memo('propertyErrors', '', () => { const out: string[] = []; for (const id of this.plugin.store.ids()) if (this.plugin.store.hasError(id)) out.push(id); return out; });
  }
  // ==== END GROUP: Warnings and property errors ====
}
