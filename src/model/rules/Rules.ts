// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// =====================================================================================================
// Step 5: rules. A Rule has an id (the schema's), a type and a check. Constraints are checked in every transaction
// before any write and block it (never muted). Expectations never block: an action started from a form that would
// newly break one asks first ("about to break": Continue = this object becomes an exception · Don't ask again = mute
// the expectation · Back); objects failing one are listed in Warnings. Exceptions live in
// .project-notebook/exceptions.json (one list for the vault) and clear by themselves when the check passes again.
// Generic code never names a type except through the schema's relationship ends and interfaces.
// =====================================================================================================
import { ask } from '../../dialogs/Ask';
import type { RuleId } from '../../schema-types';
import { HANGING, STATE_DIR } from '../../shared/constants';
import { entriesOf, keysOf } from '../../shared/util';
import type { Host } from '../Host';
import type { Schema } from '../schema/Schema';
import type { Edge } from '../store/types';
import type { Tx } from '../transactions/Tx';
import type { TxView } from '../transactions/TxView';
import type { Problem } from '../transactions/types';
import { CONSTRAINTS } from './constraints';
import { D } from './D';
import { EXPECTATIONS } from './expectations';
import { Expectation } from './Rule';
import type { Constraint, Ctx } from './Rule';
import { StoreView } from './StoreView';

type AnyRule = Constraint | Expectation;

export class Rules {
  P: Host; list: AnyRule[] = [];
  exceptions: Record<string, string[]> = {}; // rule ID -> object IDs
  constructor(P: Host, schema: Schema) {
    this.P = P;
    for (const [id, def] of entriesOf(schema.rules)) {
      const C = (def.type === 'Constraint' ? CONSTRAINTS : EXPECTATIONS)[id];
      if (!C) { console.warn('PN: no code for rule', id); continue; }
      const r = new C(id, def); r.P = P; this.list.push(r);
    }
  }
  get constraintsList() { return this.list.filter((r): r is Constraint => r.type === 'Constraint'); }
  get expectationsList() { return this.list.filter((r): r is Expectation => r.type === 'Expectation'); }
  byId(id: string) { return this.list.find(r => r.id === id); }
  muted(id: string) { if (HANGING[id] && this.P.settings.hangingOff) return true; return (this.P.settings.muted || []).includes(id); }
  // ---------- exceptions (.project-notebook/exceptions.json) ----------
  async loadExceptions() { try { this.exceptions = JSON.parse(await this.P.app.vault.adapter.read(`${STATE_DIR}/exceptions.json`)) as Record<string, string[]>; } catch { this.exceptions = {}; } }
  saveExceptions() { return this.P.writeState('exceptions.json', this.exceptions); }
  isException(rule: string, id: string) { return (this.exceptions[rule] || []).includes(id); }
  addException(rule: string, id: string) { const l = this.exceptions[rule] || (this.exceptions[rule] = []); if (!l.includes(id)) { l.push(id); this.saveExceptions(); } }
  clearException(rule: string, id: string) { const l = this.exceptions[rule]; if (!l) return; const i = l.indexOf(id); if (i >= 0) { l.splice(i, 1); if (!l.length) delete this.exceptions[rule]; this.saveExceptions(); } }
  // satisfied again: the exception clears by itself when the check passes (run after changes, debounced)
  sweep() {
    const v = new StoreView(this.P.store); let changed = false;
    for (const [rule, ids] of Object.entries(this.exceptions)) {
      const r = this.byId(rule); if (!r || !(r instanceof Expectation)) continue;
      // a note with a property error keeps its exception: whether the check passes cannot be told
      const keep = ids.filter(id => !v.exists(id) || v.hasError(id) || (r.applies(v, id) && r.fails(v, id)));
      if (keep.length !== ids.length) { changed = true; if (keep.length) this.exceptions[rule] = keep; else delete this.exceptions[rule]; this.P.note('exception-cleared', { rule, n: ids.length - keep.length }); }
    }
    if (changed) this.saveExceptions();
  }
  // ---------- inside a transaction ----------
  // relationship hooks that add steps to the same transaction (NextAction: cleared when its task is finished, moved
  // out or deleted; "no prompt and no change to the order")
  async beforeCommit(tx: Tx) {
    const v = tx.view();
    for (const e of tx.S.allEdges('NextAction')) {
      if (!v.exists(e.from) || !e.to || v.target('NextAction', e.from) !== e.to) continue;
      if (!v.exists(e.to) || D.done(v, e.to) || !D.containers(v, e.to).includes(e.from)) { tx.set(e.from, 'next_action', undefined); tx.notes.push(`next action of ${v.title(e.from)} cleared`); }
    }
  }
  context(v: TxView, tx: Tx): Ctx {
    const objects = new Set<string>(), newEdges: Edge[] = [];
    for (const c of tx.changes.values()) {
      if (c.link) { const fm = c.kind === 'trash' ? tx.S.fm(c.id) : v.fm(c.id); for (const k of ['from', 'to']) { const t = tx.S.resolve(fm?.[k])?.to; if (t) objects.add(t); } }
      else objects.add(c.id);
      if (c.kind === 'trash' && !c.link) for (const rn of keysOf(tx.S.schema.relationships)) for (const e of tx.S.inn.get(rn)?.get(c.id) || []) objects.add(e.from);
    }
    for (const [rel, edges] of v.added) for (const e of edges) {
      const base = tx.S.contrib.get(e.via || e.from) || [];
      if (!base.some(b => b.rel === e.rel && b.from === e.from && b.to === e.to && JSON.stringify(b.attrs) === JSON.stringify(e.attrs))) newEdges.push(e);
    }
    return { objects: [...objects], newEdges };
  }
  constraints(v: TxView, tx: Tx): Problem[] {
    const ctx = this.context(v, tx), out: Problem[] = [];
    for (const r of this.constraintsList) { try { for (const p of r.check(v, tx, ctx)) out.push({ rule: r.id, ...p }); } catch (e) { console.error('PN rule', r.id, e); } }
    const seen = new Set(); return out.filter(p => { const k = p.rule + p.message; if (seen.has(k)) return false; seen.add(k); return true; });
  }
  // expectations about to break: asked only when the transaction says so (forms); merged by count per expectation
  async expectations(v: TxView, tx: Tx) {
    if (!tx.opts.ask) return true;
    const ctx = this.context(v, tx), base = new StoreView(tx.S);
    for (const r of this.expectationsList) {
      if (this.muted(r.id) || r.askInForms) continue;
      const handled = tx.handled.get(r.id) || new Set<string>();
      const hits = ctx.objects.filter(id => {
        if (!v.exists(id) || v.hasError(id) || handled.has(id) || this.isException(r.id, id) || !r.applies(v, id) || !r.fails(v, id)) return false;
        const created = tx.changes.get(id)?.kind === 'create';
        if (created && r.askOnCreate === false) return false;
        return created || !(base.exists(id) && r.applies(base, id) && r.fails(base, id));
      });
      if (!hits.length) continue;
      const a = await ask(this.P, 'Are you sure?', r.aboutToBreak(v, hits), [['go', 'Continue', { cta: true }], ['mute', "Continue, and don't ask again"], ['back', 'Back', { cancel: true }]]);
      if (!a || a === 'back') return false;
      if (a === 'mute') { this.P.settings.muted = [...new Set([...(this.P.settings.muted || []), r.id])]; await this.P.save(); }
      else for (const id of hits) tx.exceptions.push([r.id, id]);
    }
    return true;
  }
  // ---------- Warnings: rows failing each expectation, not exceptions, not muted, never archived ----------
  warnings() {
    return this.P.store.memo('warnings', '', () => {
      const v = new StoreView(this.P.store), out: { rule: RuleId; label: string; ids: string[] }[] = [];
      for (const r of this.expectationsList) {
        if (this.muted(r.id)) continue;
        const ids: string[] = [];
        // a note with a property error is listed under Property errors instead: logic never acts on a value it cannot read
        for (const [id] of this.P.store.files) if (!v.hasError(id) && r.applies(v, id) && r.fails(v, id) && !this.isException(r.id, id) && !D.archived(v, id)) ids.push(id);
        out.push({ rule: r.id, label: r.label, ids });
      }
      return out;
    });
  }
  warningsCount() { return this.warnings().reduce((a, s) => a + s.ids.length, 0) + this.propertyErrors().length; }
  // ---------- Errors: Constraints found broken in the vault, shown live, never dismissed (step 4c: property errors) ----------
  propertyErrors(): string[] {
    return this.P.store.memo('propertyErrors', '', () => { const out: string[] = []; for (const [id] of this.P.store.files) if (this.P.store.hasError(id)) out.push(id); return out; });
  }
}
