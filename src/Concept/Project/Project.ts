// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Project: its definition (the schema.json entry as an object; not wired up).
import { Transaction } from '../old_concepts/transactions/Transaction';
import type { FormValues } from '../forms/types';
import { PickPalette } from '../palettes/PickPalette';
import type ProjectNotebook from '../ProjectNotebook';
import { today } from '../shared/dates';

// ==== GROUP: Definition ====
// What: Project's schema.json entry (objects.Project), copied as a TypeScript object
// Kind: Definition
// Why grouped: the concept's data shape in one place; not wired up (the plugin still reads schema.json)
export const Project = {
  type: 'project',
  prefix: 'P-',
  folder: 'Projects',
  implements: ['IArchivable', 'IContainer', 'IProject', 'IWorkContainer'],
  attributes: [
    {
      name: 'repo',
      type: 'list',
    },
    {
      name: 'started',
      type: 'date',
    },
    {
      name: 'scope',
      type: 'text',
    },
    {
      name: 'left_off',
      type: 'text',
    },
    {
      name: 'left_off_on',
      type: 'date',
    },
    {
      name: 'ordered',
      type: 'checkbox',
    },
  ],
  sections: ['What it is', 'Tasks', 'Meetings', 'Knowledge', 'Integrates with / depends on'],
  states: ['Active', 'Archived', 'Finished'],
};
// ==== END GROUP: Definition ====
