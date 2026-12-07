// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { RelName, ObjectName } from '../../schema-types';
import type { Fm } from '../properties';
import type { Schema } from '../schema/Schema';

// one link between two objects, as stored: a pointer property on the From note (via null) or a link note (via its ID)
export interface Edge { rel: RelName; from: string; to: string | null; text: string; via: string | null; attrs: Fm; bad?: boolean }
export interface Resolved { to: string | null; text: string; bad?: boolean; typed?: boolean }
// the vault read the same way now (StoreView) or as a transaction will leave it (TxView): what rules are checked on
export interface View {
  schema: Schema;
  exists(id: string | null | undefined): boolean;
  fm(id: string | null | undefined): Fm | null | undefined;
  nameOf(id: string | null | undefined): ObjectName | null;
  title(id: string): string;
  hasError(id: string | null | undefined): boolean; // a property error: broken YAML or a value of the wrong type
  out(rel: RelName, id: string): Edge[];
  inn(rel: RelName, id: string): Edge[];
  target(rel: RelName, id: string): string | null;
}
