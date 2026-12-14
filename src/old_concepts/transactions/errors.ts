// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { Problem } from './types';

export class Refused extends Error { problems: Problem[]; constructor(problems: Problem[]) { super(problems.map(p => p.message).join(' ')); this.problems = problems; } }
// what TransactionRunner.run throws after a failure it rolled back (marked rolledBack); anything else was not rolled back
export type TransactionError = Error & { rolledBack?: boolean };
// the system trash refused a file (Obsidian has left it where it was and shown its own notice)
export class TrashFailed extends Error { path: string; constructor(path: string, what: string) { super(`${what} could not be moved to the system trash`); this.path = path; } }
