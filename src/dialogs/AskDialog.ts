// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Every question is Obsidian's public ConfirmationModal.
import { ConfirmationModal } from 'obsidian';
import type { App } from 'obsidian';
import type { Host } from '../Host';
import type ProjectNotebook from '../ProjectNotebook';

// ==== GROUP: Ask ====
// What: a question with buttons, answered through a promise
// Kind: Views (dialog)
// Why grouped: the button type, the modal and ask() go together
// a question's buttons: [answer, label, options]
export type AskButton = [key: string, label: string, opts?: { cancel?: boolean; warning?: boolean; cta?: boolean }];

class AskDialog extends ConfirmationModal {
  done: (a: string | null) => void; answer: string | null;
  constructor(app: App, done: (a: string | null) => void) { super(app); this.done = done; this.answer = null; }
  onClose() { super.onClose(); this.done(this.answer); }
}
export function ask(plugin: Pick<Host, 'app' | 'note'> & { lastAsk?: ProjectNotebook['lastAsk'] }, title: string, text: string | DocumentFragment | null, buttons: AskButton[]) {
  // the core (rules) asks too, so ask() needs only this much of the plugin
  return new Promise<string | null>(res => {
    const m = new AskDialog(plugin.app, a => { plugin.note('ask-answer', { title, a }); res(a); });
    m.setTitle(title); if (text) m.setContent(text);
    for (const [k, label, o = {}] of buttons) {
      if (o.cancel) { m.addCancelButton(label); continue; }
      m.addButton(b => { b.setButtonText(label); if (o.warning) b.setWarning(); else if (o.cta) b.setCta(); b.onClick(() => { m.answer = k; }); });
    }
    plugin.lastAsk = { title, text, buttons: buttons.map(b => b[1]) };
    m.open();
  });
}
// ==== END GROUP: Ask ====
