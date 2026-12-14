// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Person: UI actions (pickers). Mixed into the plugin (ProjectNotebook).
export const PersonActions = {
  // ==== GROUP: Person picker ====
  // What: pick one person, or "+ New person" (moved from the plugin class)
  // Kind: Views (UI action)
  // Why grouped: opens a palette
  pickPerson(title: string, fn: (p: string | PersonRef) => unknown) { new PickPalette(this, this.people().map(id => ({ label: this.label(id), title: this.titleOf(id), id })), title, it => fn(it.isNew ? { name: it.value } : it.id!), '+ New person').open(); },
  // ==== END GROUP: Person picker ====
} satisfies ThisType<ProjectNotebook>;
