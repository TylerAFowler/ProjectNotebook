// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Task: automatic behaviour after task changes. Mixed into the plugin (ProjectNotebook).
export const TaskHooks = {
  // ==== GROUP: After a subtask finished ====
  // What: the "all subtasks done, mark it done?" notice
  // Kind: Hooks
  // Why grouped: runs on its own after requestDone
  afterFinished(id: string) {
    // the last open subtask finished or cancelled: an ignorable notice offering to mark the parent done
    const p = this.parentOf(id); if (!p || this.isDone(p)) return;
    const k = this.children(p); if (k.length && k.every(x => this.isDone(x))) this.choiceNotice(`All ${plural(k.length, 'subtask')} of ${this.titleOf(p)} done. Mark it done?`, [['Mark done', () => this.requestDone(p, true)]], 10000);
  },
  // ==== END GROUP: After a subtask finished ====
} satisfies ThisType<ProjectNotebook>;
