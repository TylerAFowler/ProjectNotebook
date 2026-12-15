// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { formatCompactLocalTimestamp } from '../../Shared/local_time.ts';

const RANDOM_CHARACTERS = 'abcdefghijklmnopqrstuvwxyz0123456789';
const RANDOM_LENGTH = 3;

// An object ID is its concept's prefix, the local date and time it was made, and three random characters:
// `PE-20261214-153045-k3x`.
export function objectIdGlob(prefix: string): string {
  const date = '[0-9]'.repeat(8);
  const time = '[0-9]'.repeat(6);
  const random = '[a-z0-9]'.repeat(RANDOM_LENGTH);
  return `${prefix}${date}-${time}-${random}`;
}

// Not checked against existing IDs: the caller picks again on a clash.
export function makeObjectId(prefix: string): string {
  return `${prefix}${formatCompactLocalTimestamp(new Date())}-${pickRandomCharacters(RANDOM_LENGTH)}`;
}

function pickRandomCharacters(count: number): string {
  let picked = '';
  for (let i = 0; i < count; i++) {
    picked += RANDOM_CHARACTERS.charAt(Math.floor(Math.random() * RANDOM_CHARACTERS.length));
  }
  return picked;
}
