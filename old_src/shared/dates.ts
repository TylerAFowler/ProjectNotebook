// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { moment as obsidianMoment } from 'obsidian';
import type Moment from 'moment';

// ==== GROUP: moment and today ====
// What: moment typed; today and now as text
// Kind: Helpers (dates)
// Why grouped: every part imports moment from here
// Obsidian's types declare `moment` as `import * as Moment`, which TypeScript 6 (interop always on) cannot call; at run
// time it is the moment function. Typed here with moment's own types; every part imports moment from this file.
// Delete the cast when Obsidian's types are fixed.
export const moment = obsidianMoment as unknown as typeof Moment;
export type MomentInstance = Moment.Moment;

export const today = () => moment().format('YYYY-MM-DD');
export const nowStamp = () => moment().format('YYYY-MM-DDTHH:mm:ss');
// ==== END GROUP: moment and today ====

// ==== GROUP: Dates in words ====
// What: past dates for progress notes, coming dates for Due, both ways for meetings
// Kind: Helpers (dates)
// Why grouped: the three word parsers
export function parsePast(s: string | null | undefined): MomentInstance | null {
  // past dates for progress notes
  s = (s || '').trim().toLowerCase(); const now = moment().startOf('day'); let m: RegExpMatchArray | null;
  if (!s || s === 'today') return now;
  if (s === 'yesterday') return now.clone().subtract(1, 'day');
  if (s === 'tomorrow') return now.clone().add(1, 'day');
  if ((m = s.match(/^(\d+)\s*days?\s*ago$/))) return now.clone().subtract(Number(m[1]), 'days');
  const wd = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  if ((m = s.match(/^(?:last\s+)?([a-z]{3})[a-z]*$/)) && wd.includes(m[1]!)) { const d = now.clone(); while (d.day() !== wd.indexOf(m[1]!)) d.subtract(1, 'day'); return d; }
  const d = moment(s, ['YYYY-MM-DD', 'M/D/YYYY', 'M/D', 'D MMM', 'D MMM YYYY', 'MMM D', 'MMM D YYYY'], true);
  return d.isValid() ? d : null;
}
export type DueParse = { empty: true; date?: undefined; bad?: undefined } | { date: MomentInstance; empty?: undefined; bad?: undefined } | { bad: true; date?: undefined; empty?: undefined };
export function parseDue(s: string | null | undefined): DueParse {
  // coming dates for Due
  s = (s || '').trim().toLowerCase();
  if (!s) return { empty: true };
  const now = moment().startOf('day'); let m: RegExpMatchArray | null;
  if (s === 'today' || s === 't') return { date: now };
  if (s === 'tomorrow' || s === 'tm') return { date: now.clone().add(1, 'day') };
  if (s === 'next week') return { date: now.clone().add(1, 'week').startOf('isoWeek') };
  if ((m = s.match(/^(?:in\s+)?(\d+)\s*(d|days?|w|weeks?)$/))) return { date: now.clone().add(Number(m[1]), m[2]![0] === 'w' ? 'weeks' : 'days') };
  const wd = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  if ((m = s.match(/^(next\s+)?([a-z]{3})[a-z]*$/)) && wd.includes(m[2]!)) { const d = now.clone().add(1, 'day'); while (d.day() !== wd.indexOf(m[2]!)) d.add(1, 'day'); if (m[1]) d.add(1, 'week'); return { date: d }; }
  let d = moment(s, ['YYYY-MM-DD', 'M/D/YYYY', 'D MMM YYYY', 'MMM D YYYY'], true);
  if (!d.isValid()) { d = moment(s, ['M/D', 'D MMM', 'MMM D'], true); if (d.isValid() && d.isBefore(now)) d.add(1, 'year'); }
  return d.isValid() ? { date: d } : { bad: true };
}
export function parseWhen(s: string | null | undefined): DueParse {
  // meeting dates: words in both directions
  const t = (s || '').trim().toLowerCase(); if (!t) return { date: moment().startOf('day') }; if (t === 'yesterday' || /\bago$/.test(t)) { const d = parsePast(t); return d ? { date: d } : { bad: true }; } return parseDue(t);
}
// ==== END GROUP: Dates in words ====
