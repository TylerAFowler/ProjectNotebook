// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { hangingRule } from './hanging';

export const TaskHasHome = hangingRule('Tasks with no project or area', (v, id) => v.nameOf(id) === 'Task' && !v.target('SubtaskOf', id), 'project or area');
