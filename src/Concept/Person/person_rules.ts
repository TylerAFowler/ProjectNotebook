// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { ConceptChange, ConceptRule } from '../concept_definition.ts';

export const personRules: readonly ConceptRule[] = [refuseBlankTitle];

function refuseBlankTitle(change: ConceptChange): string | undefined {
  if (change.kind === 'delete') {
    return undefined;
  }
  const title = change.after.title;
  if (typeof title !== 'string' || title.trim() === '') {
    return 'A person needs a title.';
  }
  return undefined;
}
