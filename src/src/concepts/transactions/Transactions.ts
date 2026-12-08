// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Running a transaction from the plugin, and showing a refusal as a notice.
// Its methods are mixed into the plugin (ProjectNotebook).
import { Notice } from 'obsidian';
import type ProjectNotebook from '../../ProjectNotebook';
import { Refused } from './errors';
import type { TransactionError } from './errors';
import type { Transaction } from './Transaction';
import { TransactionRunner } from './TransactionRunner';

export const TransactionsModel = {
  // ---------- running transactions ----------
  async run(transaction: Transaction) { return TransactionRunner.run(this, transaction); },
  // run, and show a refusal as a notice (actions not started from a form)
  async runOrShow(transaction: Transaction) {
    try { return await this.run(transaction); }
    catch (e) { if (e instanceof Refused) { new Notice(`Not done: ${e.problems.map(p => p.message).join(' ')}`, 10000); this.note('refused', e.problems); return null; } if (!(e as TransactionError).rolledBack) { console.error(e); new Notice(`Not done: ${(e as TransactionError).message}`); } return null; }
  },
} satisfies ThisType<ProjectNotebook>;
