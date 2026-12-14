// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Area: its definition (the schema.json entry as an object; not wired up).
import type ProjectNotebook from '../../ProjectNotebook';

// ==== GROUP: Definition ====
// What: Area's schema.json entry (objects.Area), copied as a TypeScript object
// Kind: Definition
// Why grouped: the concept's data shape in one place; not wired up (the plugin still reads schema.json)
export const Area = {
  type: 'area',
  prefix: 'A-',
  folder: 'Areas',
  implements: ['IArchivable', 'IContainer', 'IWorkContainer'],
  attributes: [
    {
      name: 'ordered',
      type: 'checkbox',
    },
  ],
  sections: ['What it covers', 'Projects', 'Routine work', 'Meetings', 'Knowledge'],
  states: ['Active', 'Archived'],
};
// ==== END GROUP: Definition ====
