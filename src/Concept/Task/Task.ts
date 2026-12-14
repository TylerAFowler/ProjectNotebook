// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Task: its definition (the schema.json entry as an object; not wired up).
import { templateBody } from '../Section';
import { Notice } from 'obsidian';
import { Transaction } from '../../old_concepts/transactions/Transaction';
import { ask } from '../../dialogs/AskDialog';
import type { AskButton } from '../../dialogs/AskDialog';
import type { PersonRef, FormValues } from '../../forms/types';
import { PickPalette } from '../../palettes/PickPalette';
import type { PickItem } from '../../palettes/PickPalette';
import type ProjectNotebook from '../../ProjectNotebook';
import type { RelName } from '../../schema/schema-types';
import { today } from '../../shared/dates';
import { plural } from '../../shared/util';
import type { FrontMatter } from '../propertyValues';

// ==== GROUP: Definition ====
// What: Task's schema.json entry (objects.Task), copied as a TypeScript object
// Kind: Definition
// Why grouped: the concept's data shape in one place; not wired up (the plugin still reads schema.json)
export const Task = {
  type: 'task',
  prefix: 'T-',
  folder: 'Tasks',
  implements: ['IWorkItem'],
  attributes: [
    {
      name: 'kind',
      type: 'text',
      values: ['task', 'step'],
    },
    {
      name: 'done',
      type: 'checkbox',
    },
    {
      name: 'done_date',
      type: 'date',
    },
    {
      name: 'status',
      type: 'text',
      values: ['in progress', 'waiting', 'blocked', 'cancelled'],
    },
    {
      name: 'due',
      type: 'date',
    },
    {
      name: 'target',
      type: 'text',
    },
    {
      name: 'priority',
      type: 'text',
    },
    {
      name: 'branch',
      type: 'text',
    },
    {
      name: 'ordered',
      type: 'checkbox',
    },
  ],
  sections: ['Subtasks', 'What\'s needed', 'Notes'],
  states: ['Open', 'In progress', 'Waiting', 'Blocked', 'Done', 'Cancelled'],
};
// ==== END GROUP: Definition ====
