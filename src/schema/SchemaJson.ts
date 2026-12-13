// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { RelName, ObjectName, InterfaceName, RuleId, SingletonName, PropName } from './schema-types';

// =====================================================================================================
// The schema in code (step 1): research/objects/schema.json, written by generate.py and copied into the plugin
// folder. The plugin refuses to start on a schema it cannot read.
// =====================================================================================================
// The shape of schema.json (generate.py writes it; Schema.check refuses one that does not fit)
// round 4, phase 4 (#239): `values` = the property's drop-down list (LogEntry.kind, Task.status…), when the design gives one
export interface AttributeDefinition { name: string; type: string; values?: string[] }
export interface ObjectDefinition {
  type: string; prefix: string; folder: string; implements: string[]; attributes: AttributeDefinition[]; sections: string[]; states: string[];
}
export interface RelationshipEnd { type: string; name: string; many: string; types: string[] }
export interface RelationshipDefinition {
  name: RelName; // added when the schema is read
  from: RelationshipEnd; to: RelationshipEnd;
  how_many: 'OneToOne' | 'OneToMany' | 'ManyToMany';
  kind: 'Composition' | 'Aggregation' | 'Association';
  storage: { form: 'Pointer' | 'LinkNote' | 'ObsidianIndex'; property?: string };
  link_attributes: AttributeDefinition[]; ordering: string; hooks: string[];
}
export interface RuleDefinition { type: 'Constraint' | 'Expectation'; objects: string[]; relationships: string[]; exclusive: string[] }
export interface LinkNotesDefinition { folder: string; id_prefix: string; note_type: string; properties: Record<string, string> }
export interface SchemaJson {
  schema_version: number; generated: string; shared: Record<string, unknown>;
  objects: Record<ObjectName, ObjectDefinition>;
  interfaces: Record<InterfaceName, { extends: string[]; members: string[] }>;
  relationships: Record<RelName, RelationshipDefinition>;
  rules: Record<RuleId, RuleDefinition>;
  singletons: Record<SingletonName, { note: string; type: string }>;
  link_notes: LinkNotesDefinition;
  properties: Record<PropName, string>;
}
