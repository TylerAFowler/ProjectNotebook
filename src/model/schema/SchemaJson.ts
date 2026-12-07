// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { RelName, ObjectName, InterfaceName, RuleId, SingletonName, PropName } from '../../schema-types';

// =====================================================================================================
// The schema in code (step 1): research/objects/schema.json, written by generate.py and copied into the plugin
// folder. The plugin refuses to start on a schema it cannot read.
// =====================================================================================================
// The shape of schema.json (generate.py writes it; Schema.check refuses one that does not fit)
export interface AttrDef { name: string; type: string }
export interface ObjectDef {
  type: string; prefix: string; folder: string; implements: string[]; attributes: AttrDef[]; sections: string[]; states: string[];
}
export interface RelEnd { type: string; name: string; many: string; types: string[] }
export interface RelDef {
  name: RelName; // added when the schema is read
  from: RelEnd; to: RelEnd;
  how_many: 'OneToOne' | 'OneToMany' | 'ManyToMany';
  kind: 'Composition' | 'Aggregation' | 'Association';
  storage: { form: 'Pointer' | 'LinkNote' | 'ObsidianIndex'; property?: string };
  link_attributes: AttrDef[]; ordering: string; hooks: string[];
}
export interface RuleDef { type: 'Constraint' | 'Expectation'; objects: string[]; relationships: string[]; exclusive: string[] }
export interface LinkNotesDef { folder: string; id_prefix: string; note_type: string; properties: Record<string, string> }
export interface SchemaJson {
  schema_version: number; generated: string; shared: Record<string, unknown>;
  objects: Record<ObjectName, ObjectDef>;
  interfaces: Record<InterfaceName, { extends: string[]; members: string[] }>;
  relationships: Record<RelName, RelDef>;
  rules: Record<RuleId, RuleDef>;
  singletons: Record<SingletonName, { note: string; type: string }>;
  link_notes: LinkNotesDef;
  properties: Record<PropName, string>;
}
