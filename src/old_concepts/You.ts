// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// You: the Person note that is you.
// Its methods are mixed into the plugin (ProjectNotebook).
import type ProjectNotebook from '../ProjectNotebook';

export const YouModel = {
  // ---------- property values (step 4c): typed readers. A value of the wrong type cannot be read: null, like not set ----------
  you(): string | null { const y = this.settings.you; return y && this.store.exists(y) ? y : null; },
  isYou(id: string | null | undefined) { return !!id && id === this.settings.you; },
} satisfies ThisType<ProjectNotebook>;
