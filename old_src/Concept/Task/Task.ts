// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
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


interface Task {
  type: 'task'
}


export const Task = {
  type: 'task',
  prefix: 'T-',
  folder: 'Task',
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
