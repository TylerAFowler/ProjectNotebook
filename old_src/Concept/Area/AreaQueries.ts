// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Area: answers about areas (no changes). Mixed into the plugin (ProjectNotebook).
export const AreaQueries = {
  // ==== GROUP: Projects of an area ====
  // What: its own projects and the projects related to it
  // Kind: Queries
  // Why grouped: both list projects by area
  projectsIn(area: string, includeArchived = false) { return this.byTitle(this.store.sources('ProjectInArea', area).filter(p => includeArchived || !this.archived(p))); },
  relatedProjectsIn(area: string) { return this.byTitle(this.store.sources('ProjectRelatedTo', area)); },
  // ==== END GROUP: Projects of an area ====
} satisfies ThisType<ProjectNotebook>;
