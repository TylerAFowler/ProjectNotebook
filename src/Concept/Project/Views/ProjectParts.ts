// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Project: parts of a project's page (moved from views/Dashboard.ts).
// ==== GROUP: Next action and left off box ====
// What: the box at the top of a project page: next action, where I left off
// Kind: Views (page part)
// Why grouped: its specification and its drawing go together
function projectTop(plugin: ProjectNotebook, id: string) { const na = plugin.nextAction(id); return { na: na ? [na.id, plugin.titleOf(na.id), na.picked] as [string, string, boolean] : null, left: readValue(plugin, id, 'left_off'), leftOn: readValue(plugin, id, 'left_off_on', shortDate), arch: plugin.archived(id) }; }
function drawProjectTop(plugin: ProjectNotebook, id: string, s: ReturnType<typeof projectTop>, el: HTMLElement) {
  const a = el.createDiv(); a.createSpan({ cls: 'pn-k', text: 'Next action: ' });
  if (s.na) { linkTo(plugin, a, s.na[0], s.na[1]); a.createSpan({ cls: 'pn-sub', text: s.na[2] ? '  (picked)' : '  (worked out from the order)' }); } else a.appendText('nothing open');
  addButton(a, s.na?.[2] ? 'Change or clear' : 'Pick', () => plugin.pickNextAction(id), 'pn-tbtn');
  const b = el.createDiv(); b.createSpan({ cls: 'pn-k', text: 'Where I left off: ' });
  if (s.left) drawValue(b, s.left); else b.appendText('—'); if (s.leftOn) { const sp = b.createSpan({ cls: 'pn-sub', text: '  (' }); drawValue(sp, s.leftOn); sp.appendText(')'); }
  if (!s.arch && !Array.isArray(s.left)) addButton(b, 'Write', () => new TextDialog(plugin, `Where I left off: ${plugin.titleOf(id)}`, s.left as string, v => plugin.writeLeftOff(id, v)).open(), 'pn-tbtn');
}
// ==== END GROUP: Next action and left off box ====
