// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// IArchivable: whether an object can carry its own archive mark.
// Its methods are mixed into the plugin (ProjectNotebook).
import type ProjectNotebook from '../ProjectNotebook';

export const IArchivableModel = {
  // ==== GROUP: Own archive mark ====
  // What: whether an object can carry its own archive mark
  // Kind: Queries (interface)
  // Why grouped: one answer
  canOwnMark(id: string) { return this.store.schema.relationships.ArchivedIn.from.types.includes(this.nameOf(id)!) && !this.isYou(id); },
  // ==== END GROUP: Own archive mark ====
} satisfies ThisType<ProjectNotebook>;
