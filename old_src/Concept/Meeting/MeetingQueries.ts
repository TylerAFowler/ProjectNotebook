// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Meeting: answers about meetings (no changes). Mixed into the plugin (ProjectNotebook).
export const MeetingQueries = {
  // ==== GROUP: Meetings by date, attendance, locked record ====
  // What: a host's meetings newest first, the date key, who was invited / there, whether the record is locked
  // Kind: Queries
  // Why grouped: everything read about a meeting
  meetingsOf(host: string): string[] {
    // newest first; a date that cannot be read last
    return this.store.memo('meetingsOf', host, () => this.byDateDesc(this.store.sources('MeetingIn', host))).slice();
  },
  byDateDesc(ids: string[]) { const d = (x: string) => this.dateKey(x); return [...ids].sort((a, b) => (d(a) === LAST ? 1 : 0) - (d(b) === LAST ? 1 : 0) || d(b).localeCompare(d(a))); },
  dateKey(m: string) {
    // a meeting's date as a sort key: '' when not set, LAST when it cannot be read
    return this.store.broken.has(m) ? LAST : textKey(this.store.frontMatter(m)?.date);
  },
  attendance(meeting: string) { return this.store.outEdges('Attendance', meeting).filter(e => this.store.exists(e.to)).map(e => { const s = e.attributes?.status; return { person: e.to!, status: typeof s === 'string' && s ? s : isBlank(s) ? 'invited' : shownValue(s), via: e.via }; }); },
  attended(meeting: string) { return this.attendance(meeting).filter(a => a.status !== 'absent').map(a => a.person); },
  isMeetingLocked(m: string) {
    // a meeting dated after today is locked: its record opens on the day
    const d = this.dateKey(m); return !!d && d > today();
  },
  // ==== END GROUP: Meetings by date, attendance, locked record ====
} satisfies ThisType<ProjectNotebook>;
