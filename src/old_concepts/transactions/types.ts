// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { RuleId, ObjectName } from '../../schema/schema-types';
import type { FrontMatter } from '../../Concept/propertyValues';

// ==== GROUP: Change set types ====
// What: a problem, property and body operations, a change, the options
// Kind: Definition (types)
// Why grouped: the transaction's shapes
export interface Problem { rule?: RuleId; id: string; message: string; missing?: string }

export type FrontMatterOperation = (m: FrontMatter) => void;
export type BodyOperation = (b: string) => string;
interface ChangeBase {
  id: string; path: string; link: boolean; frontMatterOperations: FrontMatterOperation[]; bodyOps: BodyOperation[];
  maintenance?: boolean; newTitle?: string; _post?: FrontMatter; _postN?: number;
}
export interface CreateChange extends ChangeBase { kind: 'create'; frontMatter: FrontMatter; body: string; name?: ObjectName }
export type Change = CreateChange | (ChangeBase & { kind: 'modify' | 'trash' });
// convert: a conversion button on a property error (the one write allowed over a value that cannot be read)
// pending: a follow-up to typing in open notes: their files edited, nothing committed
export interface TransactionOptions { raw?: boolean; ask?: boolean; kind?: string; undoOf?: string | null; convert?: boolean; pending?: boolean }
// ==== END GROUP: Change set types ====
