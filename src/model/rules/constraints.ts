// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { RuleId, ConstraintId } from '../../schema-types';
import { TYPE_LABEL, BUILT } from '../../shared/constants';
import { today, moment } from '../../shared/dates';
import { entriesOf } from '../../shared/util';
import { isBlank, typeFits, readAs, EXPECTED, shownValue } from '../properties';
import type { PropType } from '../properties';
import type { RuleDef } from '../schema/SchemaJson';
import type { Edge } from '../store/types';
import type { Tx } from '../transactions/Tx';
import type { TxView } from '../transactions/TxView';
import { D } from './D';
import { Constraint } from './Rule';
import type { Ctx, Found } from './Rule';
import { StoreView } from './StoreView';

export const CONSTRAINTS: Partial<Record<RuleId, new (id: RuleId, def: RuleDef) => Constraint>> = {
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
