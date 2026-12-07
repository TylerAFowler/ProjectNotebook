// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { RuleId, ObjectName } from '../../schema-types';
import type { Fm } from '../properties';

export interface Problem { rule?: RuleId; id: string; message: string; missing?: string }

export type FmOp = (m: Fm) => void;
export type BodyOp = (b: string) => string;
interface ChangeBase {
  id: string; path: string; link: boolean; fmOps: FmOp[]; bodyOps: BodyOp[];
  maintenance?: boolean; newTitle?: string; _post?: Fm; _postN?: number;
}
export interface CreateChange extends ChangeBase { kind: 'create'; fm: Fm; body: string; name?: ObjectName }
export type Change = CreateChange | (ChangeBase & { kind: 'modify' | 'trash' });
// convert: a conversion button on a property error (the one write allowed over a value that cannot be read)
export interface TxOpts { raw?: boolean; ask?: boolean; kind?: string; undoOf?: string | null; convert?: boolean }
