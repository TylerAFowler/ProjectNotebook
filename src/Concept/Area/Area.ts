// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Areas: the projects in an area and the projects related to it.
// Its methods are mixed into the plugin (ProjectNotebook).
import type ProjectNotebook from '../../ProjectNotebook';

export const AreaModel = {
  // ---------- lists of objects ----------
  projectsIn(area: string, includeArchived = false) { return this.byTitle(this.store.sources('ProjectInArea', area).filter(p => includeArchived || !this.archived(p))); },
  relatedProjectsIn(area: string) { return this.byTitle(this.store.sources('ProjectRelatedTo', area)); },
} satisfies ThisType<ProjectNotebook>;
