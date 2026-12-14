// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// You: the Person who is you (a subtype of Person). Moved from old_concepts/You.ts. Mixed into the plugin (ProjectNotebook).
export const YouModel = {
  // ==== GROUP: Who You is ====
  // What: the Person note that is you; whether an ID is You
  // Kind: Queries
  // Why grouped: You's two reads, from settings.you today
  you(): string | null {
    // the Person note that is you, while it exists
    const y = this.settings.you; return y && this.store.exists(y) ? y : null;
  },
  isYou(id: string | null | undefined) { return !!id && id === this.settings.you; },
  // ==== END GROUP: Who You is ====
} satisfies ThisType<ProjectNotebook>;
