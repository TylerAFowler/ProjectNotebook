// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { editorInfoField } from 'obsidian';
import { StateField, StateEffect, EditorState, Prec } from '@codemirror/state';
import { EditorView, ViewPlugin } from '@codemirror/view';

// Locking a note's editors while a transaction changes the note.
// ==== GROUP: Lock state ====
// What: the lock effect and field; the user events dropped while locked
// Kind: Editor extension (state)
// Why grouped: what a locked editor is
const setLock = StateEffect.define<boolean>();
const lockField = StateField.define<boolean>({
  create: () => false,
  update: (v, tr) => { for (const e of tr.effects) if (e.is(setLock)) v = e.value; return v; },
  // highest precedence: these facets take the first value given, and Obsidian gives its own
  provide: f => [
    Prec.highest(EditorView.editable.from(f, l => !l)),
    Prec.highest(EditorState.readOnly.from(f)),
    Prec.highest(EditorView.contentAttributes.from(f, (l): Record<string, string> => l ? { contenteditable: 'false' } : {})),
    EditorView.editorAttributes.from(f, (l): Record<string, string> => l ? { class: 'pn-locked' } : {}),
  ],
});
const USER_EVENTS = ['input', 'delete', 'move', 'undo', 'redo'];
// ==== END GROUP: Lock state ====

// ==== GROUP: Editor locks ====
// What: every editor tracked; locked and unlocked by path
// Kind: Editor extension
// Why grouped: one class used by the transaction manager
export class EditorLocks {
  // a locked editor takes no typing (not editable, read-only, and typing that still arrives is dropped) and gets the
  // class pn-locked. Writes to the file still reach it (Obsidian reloads the editor from the file). Every editor is
  // tracked, so the transaction manager can find the ones showing a note by its path
  views = new Set<EditorView>();
  locked = new Map<string, number>(); // path -> how many running transactions hold it
  pathOf(v: EditorView) { return v.state.field(editorInfoField, false)?.file?.path ?? null; }
  extension() {
    const locks = this;
    return [
      lockField,
      EditorState.transactionFilter.of(tr => tr.docChanged && tr.startState.field(lockField, false) && USER_EVENTS.some(u => tr.isUserEvent(u)) ? [] : tr),
      ViewPlugin.define(view => {
        locks.views.add(view);
        // an editor opened on a locked note while the transaction runs (a dispatch is not allowed while it is made)
        setTimeout(() => { const p = locks.pathOf(view); if (p && locks.locked.has(p) && locks.views.has(view)) view.dispatch({ effects: setLock.of(true) }); }, 0);
        return { destroy() { locks.views.delete(view); } };
      }),
    ];
  }
  lock(paths: readonly string[]) {
    const added: string[] = [];
    for (const p of paths) { const n = this.locked.get(p) || 0; this.locked.set(p, n + 1); if (!n) added.push(p); }
    this.apply(added, true);
  }
  unlock(paths: readonly string[]) {
    const freed: string[] = [];
    for (const p of paths) { const n = (this.locked.get(p) || 1) - 1; if (n > 0) this.locked.set(p, n); else { this.locked.delete(p); freed.push(p); } }
    this.apply(freed, false);
  }
  private apply(paths: string[], on: boolean) {
    if (!paths.length) return;
    const set = new Set(paths);
    for (const v of this.views) { const p = this.pathOf(v); if (p && set.has(p) && v.state.field(lockField, false) !== on) v.dispatch({ effects: setLock.of(on) }); }
  }
  isLocked(path: string) { return this.locked.has(path); }
}
// ==== END GROUP: Editor locks ====
