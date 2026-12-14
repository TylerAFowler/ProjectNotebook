// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Meetings: meetings of a project or area, by date; attendance; the locked record; delete.
// Its methods are mixed into the plugin (ProjectNotebook).
import { Transaction } from '../old_concepts/transactions/Transaction';
import { ask } from '../dialogs/AskDialog';
import type { PersonRef } from '../forms/types';
import type ProjectNotebook from '../ProjectNotebook';
import { LAST } from '../shared/constants';
import { today } from '../shared/dates';
import { plural } from '../shared/util';
import { textKey, isBlank, shownValue } from './propertyValues';

export const MeetingModel = {
  // ---------- lists of objects ----------
  // newest first; a date that cannot be read last
  meetingsOf(host: string): string[] { return this.store.memo('meetingsOf', host, () => this.byDateDesc(this.store.sources('MeetingIn', host))).slice(); },
  byDateDesc(ids: string[]) { const d = (x: string) => this.dateKey(x); return [...ids].sort((a, b) => (d(a) === LAST ? 1 : 0) - (d(b) === LAST ? 1 : 0) || d(b).localeCompare(d(a))); },
  // a meeting's date as a sort key: '' when not set, LAST when it cannot be read
  dateKey(m: string) { return this.store.broken.has(m) ? LAST : textKey(this.store.frontMatter(m)?.date); },
  attendance(meeting: string) { return this.store.outEdges('Attendance', meeting).filter(e => this.store.exists(e.to)).map(e => { const s = e.attributes?.status; return { person: e.to!, status: typeof s === 'string' && s ? s : isBlank(s) ? 'invited' : shownValue(s), via: e.via }; }); },
  attended(meeting: string) { return this.attendance(meeting).filter(a => a.status !== 'absent').map(a => a.person); },
  isMeetingLocked(m: string) { const d = this.dateKey(m); return !!d && d > today(); },
  // ---------- meetings ----------
  // person: an ID, or { name } for "+ New person" (made in the same action)
  async setAttendance(meeting: string, person: string | PersonRef, status: string) {
    const transaction = new Transaction(this, `${this.titleOf(meeting)}: ${typeof person === 'string' ? this.label(person) : person.name} ${status}`);
    person = this.peopleIn(transaction, [person])[0]!;
    if (status === 'remove') transaction.detach('Attendance', meeting, person);
    else if (transaction.linkNotes('Attendance', meeting, person).length) transaction.setLinkAttribute('Attendance', meeting, person, 'status', status);
    else transaction.attach('Attendance', meeting, person, { status });
    await this.runOrShow(transaction);
  },
  async deleteMeeting(id: string) {
    const items = this.store.sources('TaskFromMeeting', id), name = this.titleOf(id);
    let choice: string | null = 'keep';
    if (items.length) { choice = await ask(this, `Delete ${name}?`, `It has ${plural(items.length, 'action item')}.`, [['keep', 'Keep them as tasks', { cta: true }], ['delete', 'Delete them too', { warning: true }], ['back', 'Back', { cancel: true }]]); if (!choice || choice === 'back') return; }
    const transaction = new Transaction(this, `Delete meeting: ${name}`);
    // kept action items with no projects of their own get the meeting's (they used them through the meeting)
    for (const t of items) { if (choice === 'delete') { for (const d of [...this.descendants(t), t]) { transaction.detachAllLinkNotes(d); transaction.trash(d); } } else { transaction.detach('TaskFromMeeting', t, id); if (!this.parentOf(t) && !this.store.targets('TaskIn', t).length) for (const h of this.ownParentsOf(id)) this.attachHome(transaction, t, h); } }
    transaction.detachAllLinkNotes(id); transaction.trash(id);
    const r = await this.runOrShow(transaction); if (!r?.ok) return;
    await this.refreshTrash(); this.choiceNotice(`Deleted ${name}.`, [['Undo', () => this.undoLast()]], 10000);
  },
} satisfies ThisType<ProjectNotebook>;
