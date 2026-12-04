// =====================================================================================================
// Step 5: rules. A Rule has an id (the schema's), a type and a check. Constraints are checked in every transaction
// before any write and block it (never muted). Expectations never block: an action started from a form that would
// newly break one asks first ("about to break": Continue = this object becomes an exception · Don't ask again = mute
// the expectation · Back); objects failing one are listed in the Inbox. Exceptions live in
// .project-notebook/exceptions.json (one list for the vault) and clear by themselves when the check passes again.
// Generic code never names a type except through the schema's relationship ends and interfaces.
// =====================================================================================================

// The vault as it is now, with the same reading interface as a transaction's overlay view
class StoreView {
  constructor(S) { this.S = S; this.schema = S.schema; }
  exists(id) { return this.S.exists(id); }
  fm(id) { return this.S.fm(id); }
  nameOf(id) { return this.S.nameOf(id); }
  title(id) { const t = this.S.fm(id)?.title; return t != null && String(t).trim() ? String(t) : id; }
  out(rel, id) { return this.S.outEdges(rel, id); }
  inn(rel, id) { return this.S.inEdges(rel, id); }
  target(rel, id) { return this.S.target(rel, id); }
}

// derived values every rule and view uses, on any view (store or transaction)
const D = {
  isTask: (v, id) => v.nameOf(id) === 'Task',
  done: (v, id) => v.fm(id)?.done === true,
  parent: (v, id) => v.target('SubtaskOf', id),
  // the effective home (Task.md): top-level: its own `in`, else the meeting's home, else none. Subtask: its parent's
  // home, always. Meeting: its own `in`. KnowledgeBase / knowledge item: walk up to the first work container.
  home(v, id, seen = new Set()) {
    if (!id || seen.has(id)) return null; seen.add(id);
    const n = v.nameOf(id);
    if (n === 'Task') {
      const p = v.target('SubtaskOf', id); if (p) return D.home(v, p, seen);
      const own = v.target('TaskIn', id); if (own) return own;
      const m = v.target('TaskFromMeeting', id); return m ? v.target('MeetingIn', m) : null;
    }
    if (n === 'Meeting') return v.target('MeetingIn', id);
    if (n === 'KnowledgeBase') { const p = v.target('KnowledgeBaseIn', id); if (!p) return null; return v.schema.implements(v.nameOf(p), 'IWorkContainer') ? p : D.home(v, p, seen); }
    if (v.schema.implements(n, 'IKnowledge')) { const kb = v.target('KnowledgeIn', id); return kb ? D.home(v, kb, seen) : null; }
    return null;
  },
  // archived = it, or a Composition ancestor, has ArchivedIn (a task: its effective home)
  archived(v, id, seen = new Set()) {
    if (!id || seen.has(id)) return false; seen.add(id);
    if (v.out('ArchivedIn', id).some(e => e.to)) return true;
    const n = v.nameOf(id);
    if (n === 'Task') { const h = D.home(v, id); return !!h && D.archived(v, h, seen); }
    for (const [rn, r] of Object.entries(v.schema.relationships)) if (r.kind === 'Composition' && r.storage.form === 'Pointer' && r.from.types.includes(n)) { const t = v.target(rn, id); if (t && D.archived(v, t, seen)) return true; }
    return false;
  },
  owners: (v, id) => v.out('TaskOwner', id).map(e => e.to).filter(Boolean),
};

class Rule {
  constructor(id, def) { this.id = id; this.type = def.type; this.def = def; }
}

// ---------- constraints ----------
class Constraint extends Rule {
  // checked on what the transaction changes; returns problems [{ rule, id, message }]
  check(v, tx, ctx) { return []; }
}
const CONSTRAINTS = {
  'C-has-title': class extends Constraint { check(v, tx, ctx) { return ctx.objects.filter(id => v.exists(id) && v.nameOf(id) && !String(v.fm(id)?.title ?? '').trim()).map(id => ({ id, message: `A title is needed (${TYPE_LABEL[v.nameOf(id)] || 'note'} ${id}).` })); } },
  'C-unique-id': class extends Constraint { check(v, tx) { return [...tx.changes.values()].filter(c => c.kind === 'create' && (tx.S.exists(c.id) || tx.S.dupIds.has(c.id))).map(c => ({ id: c.id, message: `Two notes have the ID ${c.id}.` })); } },
  'C-target-type': class extends Constraint {
    check(v, tx, ctx) {
      const out = [];
      for (const e of ctx.newEdges) {
        const r = v.schema.relationships[e.rel];
        if (!e.to) { out.push({ id: e.from, missing: 'text:' + e.text, message: `${v.title(e.from)}: “${e.text}” cannot be found.` }); continue; }
        const n = v.nameOf(e.to) || (v.schema.singletons[e.to] && e.to);
        if (!v.exists(e.to) && !v.schema.singletons[e.to]) out.push({ id: e.from, missing: e.to, message: `${v.title(e.from)}: ${v.title(e.to)} cannot be found.` });
        else if (!r.to.types.includes(n)) { const ok = r.to.types.filter(t => BUILT.includes(t) || v.schema.singletons[t]).map(t => TYPE_LABEL[t] || t), an = w => (/^[aeiou]/.test(w) ? 'an ' : 'a ') + w; out.push({ id: e.from, message: `${v.title(e.to)} is not ${ok.map(an).join(' or ')}.` }); }
      }
      return out;
    }
  },
  'C-link-ends-exist': class extends Constraint { check(v, tx, ctx) { return ctx.newEdges.filter(e => e.via && (!v.exists(e.from) || !e.to || !v.exists(e.to))).map(e => ({ id: e.via, missing: !v.exists(e.from) ? e.from : e.to || 'text:' + e.text, message: `A ${e.rel} link points at ${!v.exists(e.from) ? v.title(e.from) : e.to ? v.title(e.to) : e.text}, which cannot be found.` })); } },
  'C-how-many': class extends Constraint {
    check(v, tx, ctx) {
      const out = [];
      for (const e of ctx.newEdges) { const r = v.schema.relationships[e.rel]; if (r.how_many === 'OneToOne' && e.to && v.inn(e.rel, e.to).length > 1) out.push({ id: e.from, message: `${v.title(e.to)} is already ${e.rel === 'NextAction' ? 'the next action of another project' : 'linked once'}.` }); }
      for (const id of ctx.objects) { const n = v.nameOf(id); for (const [rn, r] of Object.entries(v.schema.relationships)) if (r.storage.form === 'LinkNote' && r.from.many !== '0..n' && r.from.types.includes(n) && v.out(rn, id).length > 1) out.push({ id, message: `${v.title(id)} has more than one ${r.from.name}.` }); }
      return out;
    }
  },
  'C-composition-one-whole': class extends Constraint {
    check(v, tx, ctx) {
      const out = [];
      for (const id of ctx.objects) {
        if (!v.exists(id)) continue; const n = v.nameOf(id);
        const wholes = Object.entries(v.schema.relationships).filter(([rn, r]) => r.kind === 'Composition' && r.storage.form === 'Pointer' && r.from.types.includes(n) && v.out(rn, id).length);
        if (wholes.length > 1) out.push({ id, message: wholes.some(([rn]) => rn === 'SubtaskOf') ? `${v.title(id)} is a subtask and also has its own project or area.` : `${v.title(id)} is part of two wholes.` });
      }
      return out;
    }
  },
  'C-subtask-no-home': class extends Constraint { check() { return []; } }, // the exclusive pair is enforced by C-composition-one-whole (same message)
  'C-no-cycles': class extends Constraint {
    check(v, tx, ctx) {
      const out = [];
      const rels = Object.entries(v.schema.relationships).filter(([, r]) => (r.kind === 'Composition' || r.kind === 'Aggregation') && r.from.types.some(t => r.to.types.includes(t)));
      for (const id of ctx.objects) for (const [rn] of rels) {
        const chain = [id], seen = new Set([id]); let cur = id;
        for (;;) { const t = v.target(rn, cur); if (!t) break; if (t === id) { out.push({ id, message: `Circular relationships are not allowed (${[...chain, id].map(x => v.title(x)).join(' → ')}).` }); break; } if (seen.has(t)) break; seen.add(t); chain.push(t); cur = t; }
      }
      return out;
    }
  },
  'C-subtask-one-owner': class extends Constraint { check(v, tx, ctx) { return ctx.objects.filter(id => v.exists(id) && v.nameOf(id) === 'Task' && v.target('SubtaskOf', id) && v.out('TaskOwner', id).length > 1).map(id => ({ id, message: `A subtask can have one owner (${v.title(id)}).` })); } },
  'C-you-not-deleted': class extends Constraint { check(v, tx) { const y = tx.P.settings.you; return y && tx.changes.get(y)?.kind === 'trash' ? [{ id: y, message: 'You cannot be deleted.' }] : []; } },
  'C-general-knowledge-kept': class extends Constraint { check(v, tx) { const g = tx.P.settings.generalKnowledge; return g && tx.changes.get(g)?.kind === 'trash' ? [{ id: g, message: 'General Knowledge cannot be deleted.' }] : []; } },
  'C-next-action-in-project': class extends Constraint {
    check(v, tx) {
      const out = [];
      for (const e of tx.S.allEdges('NextAction').concat(tx.view().added.get('NextAction') || [])) {
        if (!v.exists(e.from) || !e.to) continue; const t = v.target('NextAction', e.from); if (t !== e.to) continue;
        if (!v.exists(t) || D.done(v, t) || D.home(v, t) !== e.from) out.push({ id: e.from, message: `${v.title(t)} is not an open task in ${v.title(e.from)}, so it cannot be its next action.` });
      }
      return out;
    }
  },
  'C-meeting-record-locked': class extends Constraint {
    check(v, tx, ctx) {
      const out = [], locked = m => { const d = v.fm(m)?.date; return !!d && String(d) > today(); };
      const msg = m => `${v.title(m)} is on ${moment(String(v.fm(m).date)).format('ddd D MMM YYYY')}: its record opens on the day. Held early? Change its date.`;
      for (const e of ctx.newEdges) {
        if (e.rel === 'TaskFromMeeting' && e.to && locked(e.to)) out.push({ id: e.to, message: msg(e.to) });
        if (e.rel === 'Attendance' && locked(e.from) && ['absent', 'extra'].includes(String(e.attrs?.status))) out.push({ id: e.from, message: msg(e.from) });
      }
      for (const c of tx.changes.values()) if (c.link && c.kind === 'modify') { const fm = v.fm(c.id); if (fm?.rel === 'Attendance' && ['absent', 'extra'].includes(String(fm.status))) { const m = tx.S.resolve(fm.from)?.to; if (m && locked(m)) out.push({ id: m, message: msg(m) }); } }
      return out;
    }
  },
  // schema checks: the generator refuses a schema that breaks them, so nothing is left to check at run time
  'C-area-top-level': class extends Constraint { },
  'C-project-not-in-project': class extends Constraint { },
  'C-one-type-per-property': class extends Constraint { },
};

// ---------- expectations ----------
class Expectation extends Rule {
  applies(v, id) { return false; }      // is this object one the expectation is about?
  fails(v, id) { return false; }        // does it fail now?
  label = '';                           // the Inbox section
  aboutToBreak(v, ids) { return ''; }   // the dialog text
}
const EXPECTATIONS = {
  'E-task-has-home': class extends Expectation {
    label = 'Tasks with no project or area';
    applies(v, id) { return v.nameOf(id) === 'Task' && !v.target('SubtaskOf', id); }
    fails(v, id) { return !D.home(v, id); }
    askOnCreate = false; // the Inbox is a normal place to capture into (Claude default)
    aboutToBreak(v, ids) { return ids.length === 1 ? `${v.title(ids[0])} will have no project or area. It will be listed in the Inbox.` : `${ids.length} tasks will have no project or area. They will be listed in the Inbox.`; }
  },
  'E-task-has-owner': class extends Expectation {
    label = 'Tasks with no owner';
    applies(v, id) { return v.nameOf(id) === 'Task' && !D.done(v, id); }
    fails(v, id) { return !D.owners(v, id).length; }
    aboutToBreak(v, ids) { return ids.length === 1 ? `${v.title(ids[0])} has no owner. It will be listed under "Tasks with no owner".` : `${ids.length} tasks will have no owner. They will be listed under "Tasks with no owner".`; }
  },
  'E-project-in-area': class extends Expectation {
    label = 'Projects with no area';
    applies(v, id) { return v.schema.implements(v.nameOf(id), 'IProject'); }
    fails(v, id) { return !v.out('ProjectInArea', id).some(e => e.to && v.exists(e.to)); }
    aboutToBreak(v, ids) { return ids.length === 1 ? `${v.title(ids[0])} will be in no area. It will be listed under "Projects with no area".` : `${ids.length} projects will be in no area.`; }
  },
  'E-knowledgebase-has-home': class extends Expectation {
    label = 'Knowledge bases with no home';
    applies(v, id) { return v.nameOf(id) === 'KnowledgeBase' && id !== this.P.settings.generalKnowledge; } // General Knowledge: a permanent exception
    fails(v, id) { const t = v.target('KnowledgeBaseIn', id); return !t || !v.exists(t); }
    aboutToBreak(v, ids) { return ids.length === 1 ? `This knowledge base will have no home: ${v.title(ids[0])}.` : `${ids.length} knowledge bases will have no home.`; }
  },
  'E-knowledge-has-home': class extends Expectation {
    label = 'Knowledge not sorted yet';
    applies(v, id) { return v.schema.implements(v.nameOf(id), 'IKnowledge'); }
    fails(v, id) { const t = v.target('KnowledgeIn', id); return !t || !v.exists(t); }
    aboutToBreak(v, ids) { return ids.length === 1 ? `${v.title(ids[0])} is in no knowledge base. It will be listed under "Knowledge not sorted yet".` : `${ids.length} knowledge items will be in no knowledge base.`; }
  },
  'E-unique-title': class extends Expectation {
    label = 'Repeated titles';
    applies(v, id) { return (this.def.objects || []).includes(v.nameOf(id)); }
    fails(v, id) { return (this.P.titleGroups().get(`${v.nameOf(id)}|${norm(v.fm(id)?.title)}`) || []).length > 1; }
    aboutToBreak() { return ''; } // the forms' "same title" warning is this event; saving = Continue
    askInForms = true;
  },
};

class Rules {
  constructor(P, schema) {
    this.P = P; this.list = [];
    for (const [id, def] of Object.entries(schema.rules)) {
      const C = (def.type === 'Constraint' ? CONSTRAINTS : EXPECTATIONS)[id];
      if (!C) { console.warn('PN: no code for rule', id); continue; }
      const r = new C(id, def); r.P = P; this.list.push(r);
    }
    this.exceptions = {};
  }
  get constraintsList() { return this.list.filter(r => r.type === 'Constraint'); }
  get expectationsList() { return this.list.filter(r => r.type === 'Expectation'); }
  byId(id) { return this.list.find(r => r.id === id); }
  muted(id) { return (this.P.settings.muted || []).includes(id); }
  // ---------- exceptions (Q37: .project-notebook/exceptions.json) ----------
  async loadExceptions() { try { this.exceptions = JSON.parse(await this.P.app.vault.adapter.read(`${STATE_DIR}/exceptions.json`)); } catch { this.exceptions = {}; } }
  saveExceptions() { return this.P.writeState('exceptions.json', this.exceptions); }
  isException(rule, id) { return (this.exceptions[rule] || []).includes(id); }
  addException(rule, id) { const l = this.exceptions[rule] || (this.exceptions[rule] = []); if (!l.includes(id)) { l.push(id); this.saveExceptions(); } }
  clearException(rule, id) { const l = this.exceptions[rule]; if (!l) return; const i = l.indexOf(id); if (i >= 0) { l.splice(i, 1); if (!l.length) delete this.exceptions[rule]; this.saveExceptions(); } }
  // satisfied again: the exception clears by itself when the check passes (run after changes, debounced)
  sweep() {
    const v = new StoreView(this.P.store); let changed = false;
    for (const [rule, ids] of Object.entries(this.exceptions)) {
      const r = this.byId(rule); if (!r) continue;
      const keep = ids.filter(id => !v.exists(id) || (r.applies(v, id) && r.fails(v, id)));
      if (keep.length !== ids.length) { changed = true; if (keep.length) this.exceptions[rule] = keep; else delete this.exceptions[rule]; this.P.note('exception-cleared', { rule, n: ids.length - keep.length }); }
    }
    if (changed) this.saveExceptions();
  }
  // ---------- inside a transaction ----------
  // relationship hooks that add steps to the same transaction (NextAction: cleared when its task is finished, moved
  // out or deleted; "no prompt and no change to the order")
  async beforeCommit(tx) {
    const v = tx.view();
    for (const e of tx.S.allEdges('NextAction')) {
      if (!v.exists(e.from) || !e.to || v.target('NextAction', e.from) !== e.to) continue;
      if (!v.exists(e.to) || D.done(v, e.to) || D.home(v, e.to) !== e.from) { tx.set(e.from, 'next_action', undefined); tx.notes.push(`next action of ${v.title(e.from)} cleared`); }
    }
  }
  context(v, tx) {
    const objects = new Set(), newEdges = [];
    for (const c of tx.changes.values()) {
      if (c.link) { const fm = c.kind === 'trash' ? tx.S.fm(c.id) : v.fm(c.id); for (const k of ['from', 'to']) { const t = tx.S.resolve(fm?.[k])?.to; if (t) objects.add(t); } }
      else objects.add(c.id);
      if (c.kind === 'trash' && !c.link) for (const [rn] of Object.entries(tx.S.schema.relationships)) for (const e of tx.S.inn.get(rn)?.get(c.id) || []) objects.add(e.from);
    }
    for (const [rel, edges] of v.added) for (const e of edges) {
      const base = tx.S.contrib.get(e.via || e.from) || [];
      if (!base.some(b => b.rel === e.rel && b.from === e.from && b.to === e.to && JSON.stringify(b.attrs) === JSON.stringify(e.attrs))) newEdges.push(e);
    }
    return { objects: [...objects], newEdges };
  }
  constraints(v, tx) {
    const ctx = this.context(v, tx), out = [];
    for (const r of this.constraintsList) { try { for (const p of r.check(v, tx, ctx)) out.push({ rule: r.id, ...p }); } catch (e) { console.error('PN rule', r.id, e); } }
    const seen = new Set(); return out.filter(p => { const k = p.rule + p.message; if (seen.has(k)) return false; seen.add(k); return true; });
  }
  // expectations about to break: asked only when the transaction says so (forms); merged by count per expectation
  async expectations(v, tx) {
    if (!tx.opts.ask) return true;
    const ctx = this.context(v, tx), base = new StoreView(tx.S);
    for (const r of this.expectationsList) {
      if (this.muted(r.id) || r.askInForms) continue;
      const handled = tx.handled.get(r.id) || new Set();
      const hits = ctx.objects.filter(id => {
        if (!v.exists(id) || handled.has(id) || this.isException(r.id, id) || !r.applies(v, id) || !r.fails(v, id)) return false;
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
  // ---------- the Inbox: rows failing each expectation, not exceptions, not muted, never archived ----------
  inbox() {
    return this.P.store.memo('inbox', '', () => {
      const v = new StoreView(this.P.store), out = [];
      for (const r of this.expectationsList) {
        if (this.muted(r.id)) continue;
        const ids = [];
        for (const [id] of this.P.store.files) if (r.applies(v, id) && r.fails(v, id) && !this.isException(r.id, id) && !D.archived(v, id)) ids.push(id);
        out.push({ rule: r.id, label: r.label, ids });
      }
      return out;
    });
  }
  inboxCount() { return this.inbox().reduce((a, s) => a + s.ids.length, 0); }
}
