// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
export function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function isVersionAtLeast(currentVersion: string, targetVersion: string): boolean {
    const currentParts = parseVersion(currentVersion);
    const targetParts = parseVersion(targetVersion);
    if (currentParts === null || targetParts === null) return false;

    const minLength = Math.min(currentParts.length, targetParts.length);
    for (let i=0; i < minLength; i++) {
        if (currentParts[i] !== targetParts[i]) {
            return currentParts[i]! > targetParts[i]!;
        }
    }
    return true
}

function parseVersion(version: string): number [] | null {
    const match = /^(\d+)\.(\d+)\.(\d+)/.exec(version);
    if(match === null) return null;
    return match.slice(1).map(Number);
}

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