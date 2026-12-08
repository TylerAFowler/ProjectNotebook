// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { hangingRule } from './hanging';

export const ProjectInArea = hangingRule('Projects with no area', (v, id) => v.schema.implements(v.nameOf(id), 'IProject'), 'area');
