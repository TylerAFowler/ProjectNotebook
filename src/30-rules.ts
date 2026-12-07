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
import { moment, norm, STATE_DIR, HANGING, BUILT, TYPE_LABEL, today, keysOf, entriesOf, titleText, typeFits, shownValue, EXPECTED, readAs } from './00-head';
import { isBlank } from './00-head';
import type { PropType } from './00-head';
import type { Host, Schema, RuleDef } from './00-head';
import type { Store, Edge, View } from './10-store';
import type { Tx, TxView, Problem } from './20-tx';
import type { RuleId, ConstraintId, ExpectationId } from './schema-types';
import { ask } from './70-forms';


// The vault as it is now, with the same reading interface as a transaction's overlay view
export class StoreView implements View {
  S: Store; schema: Schema;
  constructor(S: Store) { this.S = S; this.schema = S.schema; }
  exists(id: string | null | undefined) { return this.S.exists(id); }
  fm(id: string | null | undefined) { return this.S.fm(id); }
  nameOf(id: string | null | undefined) { return this.S.nameOf(id); }
  title(id: string) { return titleText(this.S.fm(id)?.title, id); }
  hasError(id: string | null | undefined) { return this.S.hasError(id); }
  out(rel: Edge['rel'], id: string) { return this.S.outEdges(rel, id); }
  inn(rel: Edge['rel'], id: string) { return this.S.inEdges(rel, id); }
  target(rel: Edge['rel'], id: string) { return this.S.target(rel, id); }
}

// derived values every rule and view uses, on any view (store or transaction)
export const D = {
  isTask: (v: View, id: string) => v.nameOf(id) === 'Task',
  done: (v: View, id: string) => v.fm(id)?.done === true,
  parent: (v: View, id: string) => v.target('SubtaskOf', id),
  // its stored parents: every Composition relationship it is the part of (a subtask's parent task; a top-level task's
  // projects and areas; a project's areas; a meeting's or a knowledge item's projects and areas). Several, none primary
  ownParents(v: View, id: string): string[] {
    const n = v.nameOf(id), out: string[] = []; if (!n) return out;
    for (const [rn, r] of entriesOf(v.schema.relationships)) {
      if (r.kind !== 'Composition' || r.storage.form === 'ObsidianIndex' || !r.from.types.includes(n)) continue;
      for (const e of v.out(rn, id)) if (e.to && v.exists(e.to) && !out.includes(e.to)) out.push(e.to);
    }
    return out;
  },
  // its parents as the archive and hanging rules read them: the stored ones; an action item with none uses its
  // meeting's (Derive, TaskIn: "a task created from a meeting stores nothing unless its parents are changed")
  parents(v: View, id: string): string[] {
    const own = D.ownParents(v, id); if (own.length) return own;
    if (v.nameOf(id) === 'Task') { const m = v.target('TaskFromMeeting', id); if (m && v.exists(m)) return D.ownParents(v, m); }
    return [];
  },
  // the work containers (projects, areas) it belongs to; a subtask: its top task's
  containers(v: View, id: string | null, seen = new Set<string>()): string[] {
    if (!id || seen.has(id)) return []; seen.add(id);
    if (v.nameOf(id) === 'Task') { const p = v.target('SubtaskOf', id); if (p) return D.containers(v, p, seen); }
    return D.parents(v, id);
  },
  ownMark: (v: View, id: string) => v.out('ArchivedIn', id).some(e => e.to),
  // archived = its own mark, or all of its parents archived
  archived(v: View, id: string | null, seen = new Set<string>()): boolean {
    if (!id || seen.has(id)) return false; seen.add(id);
    if (D.ownMark(v, id)) return true;
    const ps = D.parents(v, id);
    return ps.length > 0 && ps.every(p => D.archived(v, p, new Set(seen)));
  },
  owners: (v: View, id: string) => v.out('TaskOwner', id).map(e => e.to).filter(t => !!t),
};

class Rule {
  id: RuleId; type: RuleDef['type']; def: RuleDef; P!: Host;
  constructor(id: RuleId, def: RuleDef) { this.id = id; this.type = def.type; this.def = def; }
}

// what a transaction changes, for the constraints: the objects it touches and the links it adds
interface Ctx { objects: string[]; newEdges: Edge[] }
type Found = Omit<Problem, 'rule'>;

// ---------- constraints ----------
class Constraint extends Rule {
  // checked on what the transaction changes; returns problems [{ id, message }]
  check(v: TxView, tx: Tx, ctx: Ctx): Found[] { return []; }
}
const CONSTRAINTS: Partial<Record<RuleId, new (id: RuleId, def: RuleDef) => Constraint>> = {
  'C-has-title': class extends Constraint { check(v: TxView, tx: Tx, ctx: Ctx) { return ctx.objects.filter(id => v.exists(id) && v.nameOf(id) && !tx.S.broken.has(id) && !(typeof v.fm(id)?.title === 'string' ? (v.fm(id)!.title as string).trim() : !isBlank(v.fm(id)?.title))).map(id => ({ id, message: `A title is needed (${TYPE_LABEL[v.nameOf(id) ?? ''] || 'note'} ${id}).` })); } },
  'C-unique-id': class extends Constraint { check(v: TxView, tx: Tx) { return [...tx.changes.values()].filter(c => c.kind === 'create' && (tx.S.exists(c.id) || tx.S.dupIds.has(c.id))).map(c => ({ id: c.id, message: `Two notes have the ID ${c.id}.` })); } },
  'C-target-type': class extends Constraint {
    check(v: TxView, tx: Tx, ctx: Ctx) {
      const out: Found[] = [];
      for (const e of ctx.newEdges) {
        const r = v.schema.relationships[e.rel];
        if (!e.to) { out.push({ id: e.from, missing: 'text:' + e.text, message: `${v.title(e.from)}: “${e.text}” cannot be found.` }); continue; }
        const n = v.nameOf(e.to) || (v.schema.isSingleton(e.to) ? e.to : null);
        if (!v.exists(e.to) && !v.schema.isSingleton(e.to)) out.push({ id: e.from, missing: e.to, message: `${v.title(e.from)}: ${v.title(e.to)} cannot be found.` });
        else if (!n || !r.to.types.includes(n)) { const ok = r.to.types.filter(t => BUILT.includes(t) || v.schema.isSingleton(t)).map(t => TYPE_LABEL[t] || t), an = (w: string) => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w; out.push({ id: e.from, message: `${v.title(e.to)} is not ${ok.map(an).join(' or ')}.` }); }
      }
      return out;
    }
  },
  'C-link-ends-exist': class extends Constraint { check(v: TxView, tx: Tx, ctx: Ctx) { return ctx.newEdges.filter((e): e is Edge & { via: string } => !!e.via && (!v.exists(e.from) || !e.to || !v.exists(e.to))).map(e => ({ id: e.via, missing: !v.exists(e.from) ? e.from : e.to || 'text:' + e.text, message: `A ${e.rel} link points at ${!v.exists(e.from) ? v.title(e.from) : e.to ? v.title(e.to) : e.text}, which cannot be found.` })); } },
  'C-how-many': class extends Constraint {
    check(v: TxView, tx: Tx, ctx: Ctx) {
      const out: Found[] = [];
      for (const e of ctx.newEdges) { const r = v.schema.relationships[e.rel]; if (r.how_many === 'OneToOne' && e.to && v.inn(e.rel, e.to).length > 1) out.push({ id: e.from, message: `${v.title(e.to)} is already ${e.rel === 'NextAction' ? 'the next action of another project' : 'linked once'}.` }); }
      for (const id of ctx.objects) { const n = v.nameOf(id); for (const [rn, r] of entriesOf(v.schema.relationships)) if (r.storage.form === 'LinkNote' && r.from.many !== '0..n' && !!n && r.from.types.includes(n) && v.out(rn, id).length > 1) out.push({ id, message: `${v.title(id)} has more than one ${r.from.name}.` }); }
      return out;
    }
  },
  'C-composition-one-whole': class extends Constraint {
    // a part's parents come from one Composition relationship at a time (several parents through it are fine)
    check(v: TxView, tx: Tx, ctx: Ctx) {
      const out: Found[] = [];
      for (const id of ctx.objects) {
        if (!v.exists(id)) continue; const n = v.nameOf(id);
        const wholes = entriesOf(v.schema.relationships).filter(([rn, r]) => r.kind === 'Composition' && r.storage.form !== 'ObsidianIndex' && !!n && r.from.types.includes(n) && v.out(rn, id).length);
        if (wholes.length > 1) out.push({ id, message: wholes.some(([rn]) => rn === 'SubtaskOf') ? `${v.title(id)} is a subtask and also has its own project or area.` : `${v.title(id)} is part of two kinds of whole.` });
      }
      return out;
    }
  },
  'C-subtask-no-home': class extends Constraint { check() { return []; } }, // the exclusive pair is enforced by C-composition-one-whole (same message)
  'C-no-cycles': class extends Constraint {
    check(v: TxView, tx: Tx, ctx: Ctx) {
      const out: Found[] = [];
      const rels = entriesOf(v.schema.relationships).filter(([, r]) => (r.kind === 'Composition' || r.kind === 'Aggregation') && r.from.types.some(t => r.to.types.includes(t)));
      for (const id of ctx.objects) for (const [rn] of rels) {
        const chain = [id], seen = new Set([id]); let cur = id;
        for (;;) { const t = v.target(rn, cur); if (!t) break; if (t === id) { out.push({ id, message: `Circular relationships are not allowed (${[...chain, id].map(x => v.title(x)).join(' → ')}).` }); break; } if (seen.has(t)) break; seen.add(t); chain.push(t); cur = t; }
      }
      return out;
    }
  },
  'C-subtask-one-owner': class extends Constraint { check(v: TxView, tx: Tx, ctx: Ctx) { return ctx.objects.filter(id => v.exists(id) && v.nameOf(id) === 'Task' && v.target('SubtaskOf', id) && v.out('TaskOwner', id).length > 1).map(id => ({ id, message: `A subtask can have one owner (${v.title(id)}).` })); } },
  'C-you-not-deleted': class extends Constraint { check(v: TxView, tx: Tx) { const y = tx.P.settings.you; return y && tx.changes.get(y)?.kind === 'trash' ? [{ id: y, message: 'You cannot be deleted.' }] : []; } },
  // Archived things are read-only for our actions: their own content (title, properties, body) cannot change. Links
  // are free, whichever side they are stored on: link notes, relationship pointers and their link attributes, the
  // archive mark itself, and link words rewritten after a title change (maintenance). Obsidian's own editor is not
  // blocked (the user, 5 Dec 2026). Deleting is not a content change.
  'C-archived-read-only': class extends Constraint {
    check(v: TxView, tx: Tx) {
      const out: Found[] = [], S = tx.S, base = new StoreView(S);
      for (const c of tx.changes.values()) {
        if (c.link || c.kind !== 'modify' || c.maintenance) continue;
        const n = S.nameOf(c.id); if (!n || !D.archived(base, c.id)) continue;
        const free = new Set<string>();
        for (const r of S.schema.pointersOf.get(n) || []) { free.add(r.storage.property!); for (const la of r.link_attributes) free.add(la.name); }
        const before = S.fm(c.id) || {}, after = tx.post(c.id) || {};
        const content = [...new Set([...Object.keys(before), ...Object.keys(after)])].some(k => !free.has(k) && JSON.stringify(before[k]) !== JSON.stringify(after[k]));
        if (content || c.bodyOps.length) out.push({ id: c.id, message: `${v.title(c.id)} is archived. Restore it to change it.` });
      }
      return out;
    }
  },
  'C-next-action-in-project': class extends Constraint {
    check(v: TxView, tx: Tx) {
      const out: Found[] = [];
      for (const e of tx.S.allEdges('NextAction').concat(tx.view().added.get('NextAction') || [])) {
        if (!v.exists(e.from) || !e.to) continue; const t = v.target('NextAction', e.from); if (t !== e.to) continue;
        if (!v.exists(t) || D.done(v, t) || !D.containers(v, t).includes(e.from)) out.push({ id: e.from, message: `${v.title(t)} is not an open task in ${v.title(e.from)}, so it cannot be its next action.` });
      }
      return out;
    }
  },
  'C-meeting-record-locked': class extends Constraint {
    check(v: TxView, tx: Tx, ctx: Ctx) {
      // a date that cannot be read: whether the record is open cannot be told, so it is refused like a locked one
      const out: Found[] = [], bad = (m: string) => tx.S.broken.has(m) || !typeFits('date', v.fm(m)?.date), locked = (m: string) => { if (bad(m)) return true; const d = v.fm(m)?.date; return typeof d === 'string' && d > today(); };
      const msg = (m: string) => bad(m) ? `${v.title(m)} has a property error in its date, so whether its record is open cannot be told. Fix the date first (Warnings, Property errors).` : `${v.title(m)} is on ${moment(String(v.fm(m)?.date)).format('ddd D MMM YYYY')}: its record opens on the day. Held early? Change its date.`;
      for (const e of ctx.newEdges) {
        if (e.rel === 'TaskFromMeeting' && e.to && locked(e.to)) out.push({ id: e.to, message: msg(e.to) });
        if (e.rel === 'Attendance' && locked(e.from) && ['absent', 'extra'].includes(String(e.attrs?.status))) out.push({ id: e.from, message: msg(e.from) });
      }
      for (const c of tx.changes.values()) if (c.link && c.kind === 'modify') { const fm = v.fm(c.id); if (fm?.rel === 'Attendance' && ['absent', 'extra'].includes(String(fm.status))) { const m = tx.S.resolve(fm.from)?.to; if (m && locked(m)) out.push({ id: m, message: msg(m) }); } }
      return out;
    }
  },
  // a property holds its schema type (step 4c). Our own actions are checked on what they write; a note whose
  // properties cannot be read is never changed, and a value that cannot be read is never written over, except by a
  // conversion button (opts.convert). Notes edited outside the plugin are shown live (Rules.propertyErrors)
  'C-property-type': class extends Constraint {
    check(v: TxView, tx: Tx) {
      const out: Found[] = [], S = tx.S, said = (k: string, val: unknown, t: string) => `\`${k}\` would be written as ${readAs(val)}, but it must be ${EXPECTED[t as PropType] || t}.`;
      for (const c of tx.changes.values()) {
        if (c.kind === 'create') { for (const [k, t] of S.propTypesFor(c.fm, S.schema.nameOfType(c.fm.type))) if (!typeFits(t, c.fm[k])) out.push({ id: c.id, message: `${v.title(c.id)}: ${said(k, c.fm[k], t)}` }); continue; }
        if (S.broken.has(c.id)) { const b = S.broken.get(c.id)!; out.push({ id: c.id, message: `${v.title(c.id)} has a property error: its properties can't be read${b.line ? ` (line ${b.line})` : ''}, so it can't be changed. Fix it first (Warnings, Property errors).` }); continue; }
        if (c.kind !== 'modify') continue;
        const pre = S.fm(c.id) || {}, post = tx.post(c.id) || {};
        for (const [k, t] of S.propTypes(c.id)) {
          if (JSON.stringify(pre[k]) === JSON.stringify(post[k])) continue;
          if (!typeFits(t, pre[k]) && !tx.opts.convert) out.push({ id: c.id, message: `${v.title(c.id)} has a property error: \`${k}\` was read as ${readAs(pre[k])} (${shownValue(pre[k])}), so it is not changed. Fix it first (Warnings, Property errors).` });
          else if (!typeFits(t, post[k])) out.push({ id: c.id, message: `${v.title(c.id)}: ${said(k, post[k], t)}` });
        }
      }
      return out;
    }
  },
  // schema checks: the generator refuses a schema that breaks them, so nothing is left to check at run time
  'C-area-top-level': class extends Constraint { },
  'C-project-not-in-project': class extends Constraint { },
  'C-one-type-per-property': class extends Constraint { },
} satisfies Partial<Record<ConstraintId, unknown>>;

// ---------- expectations ----------
class Expectation extends Rule {
  applies(v: View, id: string) { return false; }      // is this object one the expectation is about?
  fails(v: View, id: string) { return false; }        // does it fail now?
  label = '';                                         // the Warnings section
  aboutToBreak(v: View, ids: string[]) { return ''; } // the dialog text
  askOnCreate?: boolean;                              // false: never asked about an object the action creates
  askInForms?: boolean;                               // asked by the forms themselves, not by the generic dialog
}
// "…-has-home": hanging = expected to have a parent and has none. Nothing asks on
// create (the user, 5 Dec 2026); removing the last parent in a form still asks.
const hangingRule = (label: string, applies: (v: View, id: string) => boolean, what: string) => class extends Expectation {
  label = label;
  askOnCreate = false;
  applies(v: View, id: string) { return applies(v, id); }
  fails(v: View, id: string) { return !D.parents(v, id).length; }
  aboutToBreak(v: View, ids: string[]) { return ids.length === 1 ? `${v.title(ids[0]!)} will have no ${what}. It will be listed in Warnings.` : `${ids.length} items will have no ${what}. They will be listed in Warnings.`; }
};
const isType = (n: string) => (v: View, id: string) => v.nameOf(id) === n;
const EXPECTATIONS: Partial<Record<RuleId, new (id: RuleId, def: RuleDef) => Expectation>> = {
  'E-task-has-home': hangingRule('Tasks with no project or area', (v, id) => v.nameOf(id) === 'Task' && !v.target('SubtaskOf', id), 'project or area'),
  'E-project-in-area': hangingRule('Projects with no area', (v, id) => v.schema.implements(v.nameOf(id), 'IProject'), 'area'),
  'E-knowledge-has-home': hangingRule('Knowledge with no project or area', (v, id) => v.schema.implements(v.nameOf(id), 'IKnowledge'), 'project or area'),
  'E-meeting-has-home': hangingRule('Meetings with no project or area', isType('Meeting'), 'project or area'),
  'E-series-has-home': hangingRule('Series with no project or area', isType('RecurringMeeting'), 'project or area'),
  'E-issue-has-home': hangingRule('Issues with no project or area', isType('Issue'), 'project or area'),
  'E-requirement-has-home': hangingRule('Requirements with no project or area', isType('Requirement'), 'project or area'),
  'E-task-has-owner': class extends Expectation {
    label = 'Tasks with no owner';
    applies(v: View, id: string) { return v.nameOf(id) === 'Task' && !D.done(v, id); }
    fails(v: View, id: string) { return !D.owners(v, id).length; }
    aboutToBreak(v: View, ids: string[]) { return ids.length === 1 ? `${v.title(ids[0]!)} has no owner. It will be listed under "Tasks with no owner".` : `${ids.length} tasks will have no owner. They will be listed under "Tasks with no owner".`; }
  },
  'E-unique-title': class extends Expectation {
    label = 'Repeated titles';
    applies(v: View, id: string) { const n = v.nameOf(id); return !!n && (this.def.objects || []).includes(n); }
    fails(v: View, id: string) { const t = v.fm(id)?.title; return typeof t === 'string' && (this.P.titleGroups().get(`${v.nameOf(id)}|${norm(t)}`) || []).length > 1; }
    aboutToBreak() { return ''; } // the forms' "same title" warning is this event; saving = Continue
    askInForms = true;
  },
} satisfies Partial<Record<ExpectationId, unknown>>;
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
