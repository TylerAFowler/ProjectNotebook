// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Person: answers about people (no changes). Mixed into the plugin (ProjectNotebook).
export const PersonQueries = {
  // ==== GROUP: People list ====
  // What: every person, You first
  // Kind: Queries
  // Why grouped: the list every people picker uses
  people(includeArchived = false): string[] {
    // You first; archived people only when asked
    const y = this.you(); return [...(y ? [y] : []), ...this.byTitle(this.ofName('Person', includeArchived).filter(p => p !== y))];
  },
  // ==== END GROUP: People list ====
} satisfies ThisType<ProjectNotebook>;
