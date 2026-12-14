// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Person: its definition (the schema.json entry as an object; not wired up) and the body of a new person's note.
import { templateBody } from './Section';
import { Notice } from 'obsidian';
import { Transaction } from '../old_concepts/transactions/Transaction';
import { ask } from '../dialogs/AskDialog';
import type { PersonRef } from '../forms/types';
import type ProjectNotebook from '../ProjectNotebook';
import { escapeRegExp } from '../shared/util';

// ==== GROUP: New person's body ====
// What: the template body of a new person's note
// Kind: Definition (template)
// Why grouped: used by every way a person is made
export const PERSON_BODY = templateBody('', [['Notes', '']]);
// ==== END GROUP: New person's body ====

// ==== GROUP: Definition ====
// What: Person's schema.json entry (objects.Person), copied as a TypeScript object
// Kind: Definition
// Why grouped: the concept's data shape in one place; not wired up (the plugin still reads schema.json)
export const Person = {
  type: 'person',
  prefix: 'PE-',
  folder: 'People',
  implements: ['IArchivable'],
  attributes: [
    {
      name: 'role',
      type: 'text',
    },
    {
      name: 'org',
      type: 'text',
    },
    {
      name: 'email',
      type: 'text',
    },
    {
      name: 'phone',
      type: 'text',
    },
  ],
  sections: ['Notes', 'Open tasks', 'Tasks to tell them about', 'Waiting on them', 'Meetings', 'Projects seen'],
  states: ['Active', 'Archived'],
};
// ==== END GROUP: Definition ====
