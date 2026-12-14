// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Task: UI actions (pickers) on a task. Mixed into the plugin (ProjectNotebook).
export const TaskActions = {
  // ==== GROUP: Move under… picker ====
  // What: the picker for a new parent task
  // Kind: Views (UI action)
  // Why grouped: opens a palette, then calls moveUnder
  pickParent(id: string, showDone?: boolean): void {
    // the picker leaves out the task and its descendants. (The default is set here: TypeScript cannot type `this` in a
    // mixed-in method's default parameter)
    if (showDone === undefined) showDone = this.isDone(id);
    const banned = new Set([id, ...this.descendants(id)]);
    const items: PickItem[] = [{ label: '(top level: no parent)', id: null }, ...this.tasks().filter(t => !banned.has(t) && !this.archived(t) && (showDone || !this.isDone(t))).map(t => ({ label: this.titleOf(t) + (this.isDone(t) ? ' ✓' : ''), sub: this.containersOf(t).map(h => this.titleOf(h)).join(', ') || 'no project or area', id: t }))];
    if (!showDone) items.push({ label: 'Show finished tasks too', subtitle: 'Finished tasks are hidden here', showDone: true });
    new PickPalette(this, items, 'Move under which task?', it => { if (it.showDone) setTimeout(() => this.pickParent(id, true), 50); else this.moveUnder(id, it.id); }).open();
  },
  // ==== END GROUP: Move under… picker ====
} satisfies ThisType<ProjectNotebook>;
