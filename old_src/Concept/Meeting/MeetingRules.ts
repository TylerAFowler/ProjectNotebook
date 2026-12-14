// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Meeting: its constraints and expectations (moved from rules/constraints and rules/expectations).
// ==== GROUP: Constraints ====
// What: a future meeting's record is locked
// Kind: Rules (constraints)
// Why grouped: the constraints that only concern meetings
export class MeetingRecordLocked extends Constraint {
  check(v: TransactionView, transaction: Transaction, ctx: RuleContext) {
    // a date that cannot be read: whether the record is open cannot be told, so it is refused like a locked one
    const out: Found[] = [], bad = (m: string) => transaction.store.broken.has(m) || !typeFits('date', v.frontMatter(m)?.date), locked = (m: string) => { if (bad(m)) return true; const d = v.frontMatter(m)?.date; return typeof d === 'string' && d > today(); };
    const msg = (m: string) => bad(m) ? `${v.title(m)} has a property error in its date, so whether its record is open cannot be told. Fix the date first (Warnings, Property errors).` : `${v.title(m)} is on ${moment(String(v.frontMatter(m)?.date)).format('ddd D MMM YYYY')}: its record opens on the day. Held early? Change its date.`;
    for (const e of ctx.newEdges) {
      if (e.relationship === 'TaskFromMeeting' && e.to && locked(e.to)) out.push({ id: e.to, message: msg(e.to) });
      if (e.relationship === 'Attendance' && locked(e.from) && ['absent', 'extra'].includes(String(e.attributes?.status))) out.push({ id: e.from, message: msg(e.from) });
    }
    for (const c of transaction.changes.values()) if (c.link && c.kind === 'modify') { const fm = v.frontMatter(c.id); if (fm?.rel === 'Attendance' && ['absent', 'extra'].includes(String(fm.status))) { const m = transaction.store.resolve(fm.from)?.to; if (m && locked(m)) out.push({ id: m, message: msg(m) }); } }
    return out;
  }
}
// ==== END GROUP: Constraints ====
// ==== GROUP: Expectations ====
// What: a meeting has a project or area
// Kind: Rules (expectations)
// Why grouped: the expectations that only concern meetings

export const MeetingHasHome = hangingRule('Meetings with no project or area', isType('Meeting'), 'project or area');
// ==== END GROUP: Expectations ====
