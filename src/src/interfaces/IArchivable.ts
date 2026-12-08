// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// IArchivable: whether an object can carry its own archive mark.
// Its methods are mixed into the plugin (ProjectNotebook).
import type ProjectNotebook from '../ProjectNotebook';

export const IArchivableModel = {
  // ---------- containers and the archive (IContainer) ----------
  canOwnMark(id: string) { return this.store.schema.relationships.ArchivedIn.from.types.includes(this.nameOf(id)!) && !this.isYou(id); },
} satisfies ThisType<ProjectNotebook>;
