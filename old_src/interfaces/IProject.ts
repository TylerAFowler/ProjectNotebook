// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// IProject (Project, External project): listed in areas, work or personal.
// Its methods are mixed into the plugin (ProjectNotebook).
import type ProjectNotebook from '../ProjectNotebook';

export const IProjectModel = {
  // ==== GROUP: Project scope and areas ====
  // What: work or personal; its areas and related areas
  // Kind: Queries (interface)
  // Why grouped: what IProject answers
  isWorkProject(id: string) {
    // a scope that cannot be read is neither work nor personal: left out of the work views
    return !this.store.broken.has(id) && !this.bad(id, 'scope') && this.text(id, 'scope') !== 'personal';
  },
  areasOf(project: string) { return this.store.targets('ProjectInArea', project); },
  relatedAreasOf(project: string) { return this.store.targets('ProjectRelatedTo', project); },
  // ==== END GROUP: Project scope and areas ====
} satisfies ThisType<ProjectNotebook>;
