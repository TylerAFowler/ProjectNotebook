// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Meeting: its definition (the schema.json entry as an object; not wired up).
import { Transaction } from '../old_concepts/transactions/Transaction';
import { ask } from '../dialogs/AskDialog';
import type { PersonRef } from '../forms/types';
import type ProjectNotebook from '../ProjectNotebook';
import { LAST } from '../shared/constants';
import { today } from '../shared/dates';
import { plural } from '../shared/util';
import { textKey, isBlank, shownValue } from './propertyValues';

// ==== GROUP: Definition ====
// What: Meeting's schema.json entry (objects.Meeting), copied as a TypeScript object
// Kind: Definition
// Why grouped: the concept's data shape in one place; not wired up (the plugin still reads schema.json)
export const Meeting = {
  type: 'meeting',
  prefix: 'M-',
  folder: 'Meetings',
  implements: ['IWorkItem'],
  attributes: [
    {
      name: 'date',
      type: 'date',
    },
    {
      name: 'time',
      type: 'text',
    },
    {
      name: 'cancelled',
      type: 'checkbox',
    },
    {
      name: 'cancel_reason',
      type: 'text',
    },
  ],
  sections: ['Prep / questions to ask', 'Agenda', 'Notes', 'Decisions', 'Action items', 'Requirements discussed', 'Open from earlier meetings'],
  states: ['Planned', 'Held', 'Cancelled'],
};
// ==== END GROUP: Definition ====
