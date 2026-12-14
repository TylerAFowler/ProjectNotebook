// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Running a transaction from the plugin (the frontend side of the transaction manager): the manager returns a result;
// here a failure becomes a notice, and a refusal goes to the caller (a form shows it in its own error line) or becomes
// a notice. Its methods are mixed into the plugin (ProjectNotebook).
import { Notice } from 'obsidian';
import type ProjectNotebook from '../../ProjectNotebook';
import { NOT_REMOVED } from '../../shared/constants';
import { plural } from '../../shared/util';
import { Refused } from './errors';
import type { TransactionError } from './errors';
import type { Transaction } from './Transaction';
import type { Rollback } from './TransactionManager';

// ==== GROUP: Notice texts ====
// What: notes moved to not-removed, notes put back
// Kind: Helpers (notice text)
// Why grouped: parts of failure notices
const nameOfPath = (path: string) => path.split('/').pop()!.replace(/\.(md|pnote)$/, '');
// "2 notes … and are" / "N-… … and is": the part of a notice about notes moved to NOT_REMOVED
export const movedText = (moved: string[]) => moved.length ? `${moved.length === 1 ? nameOfPath(moved[0]!) : plural(moved.length, 'note')} could not be moved to the system trash and ${moved.length === 1 ? 'is' : 'are'} now in ${NOT_REMOVED}/.` : '';
export const putBackText = (rb: Rollback) => { const moved = movedText(rb.moved); return `${rb.conflicts.length ? `Could not put back: ${rb.conflicts.join(', ')}.` : moved ? '' : 'Nothing was changed.'}${moved ? (rb.conflicts.length ? ' ' : '') + moved : ''}`; };
// ==== END GROUP: Notice texts ====

export const TransactionsModel = {
  // ==== GROUP: Running transactions ====
  // What: run (refusal thrown), runOrShow (refusal as a notice), the progress notice
  // Kind: Operations (frontend of the transaction manager)
  // Why grouped: how the plugin starts a transaction
  async run(transaction: Transaction) {
    // the result when it is done (or the user chose Back); a refusal is thrown as Refused, a failure shown and thrown
    // (marked rolledBack), as the callers expect
    const r = await this.transactions.run(transaction);
    if (r.ok || r.why === 'back') return r;
    if (r.why === 'refused') throw new Refused(r.problems);
    const error = r.why === 'failed' ? r.error : r.why;
    if (r.why === 'failed') new Notice(`Not done: ${transaction.title}. ${error}. ${putBackText(r.rollback)}`, 10000);
    throw Object.assign(new Error(error), { rolledBack: true });
  },
  async runOrShow(transaction: Transaction) {
    // run, and show a refusal as a notice (actions not started from a form)
    try { return await this.run(transaction); }
    catch (e) { if (e instanceof Refused) { new Notice(`Not done: ${e.problems.map(p => p.message).join(' ')}`, 10000); this.note('refused', e.problems); return null; } if (!(e as TransactionError).rolledBack) { console.error(e); new Notice(`Not done: ${(e as TransactionError).message}`); } return null; }
  },
  showProgress(title: string, done: number | null, total: number) {
    // the progress notice of a big action ("n of N notes"); done null closes it
    if (done === null) { this._progress?.hide(); this._progress = null; return; }
    const text = `${title}: ${done.toLocaleString()} of ${total.toLocaleString()} notes`;
    if (!this._progress) this._progress = new Notice(text, 0); else this._progress.setMessage(text);
  },
  // ==== END GROUP: Running transactions ====
} satisfies ThisType<ProjectNotebook>;
