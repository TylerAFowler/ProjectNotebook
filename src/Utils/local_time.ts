// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler

// Dates as the plugin stores them, in local time, from plain `Date`: moment comes through Obsidian, so code using it
// cannot run in plain Node tests.

interface LocalDateTimeParts {
  year: string;
  month: string;
  day: string;
  hours: string;
  minutes: string;
  seconds: string;
}

// `2026-12-14T15:30:45`
export function formatLocalTimestamp(date: Date): string {
  const parts = readLocalDateTimeParts(date);
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hours}:${parts.minutes}:${parts.seconds}`;
}

// `20261214-153045`
export function formatCompactLocalTimestamp(date: Date): string {
  const parts = readLocalDateTimeParts(date);
  return `${parts.year}${parts.month}${parts.day}-${parts.hours}${parts.minutes}${parts.seconds}`;
}

function readLocalDateTimeParts(date: Date): LocalDateTimeParts {
  return {
    year: padNumber(date.getFullYear(), 4),
    month: padNumber(date.getMonth() + 1, 2),
    day: padNumber(date.getDate(), 2),
    hours: padNumber(date.getHours(), 2),
    minutes: padNumber(date.getMinutes(), 2),
    seconds: padNumber(date.getSeconds(), 2),
  };
}

function padNumber(value: number, width: number): string {
  return String(value).padStart(width, '0');
}
