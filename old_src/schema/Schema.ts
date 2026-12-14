// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { ObjectName, RelName, RuleId, LinkNoteRelName, SingletonName } from './schema-types';
import { BUILT } from '../shared/constants';
import { entriesOf } from '../shared/util';
import type { SchemaJson, ObjectDefinition, RelationshipDefinition, RuleDefinition, LinkNotesDefinition } from './SchemaJson';

// ==== GROUP: Constants and helpers ====
// What: the schema version this plugin reads; a record check
// Kind: Helpers
// Why grouped: used by Schema.check
const SCHEMA_VERSION = 1;
const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
// ==== END GROUP: Constants and helpers ====

// ==== GROUP: Schema ====
// What: schema.json read and checked; lookups by type, interface, relationship, singleton, a property's values
// Kind: Schema (definition reader)
// Why grouped: one class over the schema
export class Schema {
  raw: SchemaJson;
  objects: Record<ObjectName, ObjectDefinition>;
  relationships: Record<RelName, RelationshipDefinition>;
  rules: Record<RuleId, RuleDefinition>;
  byType = new Map<string, ObjectName>(); // `type:` value -> object name
  prefixes: string[];
  idRe: RegExp;
  pointersOf = new Map<string, RelationshipDefinition[]>(); // object name -> its pointer relationships
  linkRels = new Map<LinkNoteRelName, RelationshipDefinition>();
  linkNotes: LinkNotesDefinition;
  singletons: Record<SingletonName, { note: string; type: string }>;
  constructor(raw: SchemaJson) {
    this.raw = raw;
    this.objects = raw.objects; this.relationships = raw.relationships; this.rules = raw.rules;
    for (const [n, o] of entriesOf(this.objects)) this.byType.set(o.type, n);
    this.prefixes = Object.values(this.objects).map(o => o.prefix).concat([raw.link_notes.id_prefix]);
    const alt = [...new Set(this.prefixes.map(p => p.replace(/-$/, '')))].sort((a, b) => b.length - a.length).join('|');
    this.idRe = new RegExp(`^(${alt})-\\d{8}-\\d{6}-[a-z0-9]{3}$`);
    // pointer relationships per object name; link-note relationships by name
    for (const [rn, r] of entriesOf(this.relationships)) {
      r.name = rn;
      if (r.storage.form === 'Pointer') for (const t of r.from.types) { const l = this.pointersOf.get(t) || []; l.push(r); this.pointersOf.set(t, l); }
      if (r.storage.form === 'LinkNote') this.linkRels.set(rn as LinkNoteRelName, r);
    }
    this.linkNotes = raw.link_notes;
    this.singletons = raw.singletons;
  }
  static check(raw: unknown): string[] {
    const bad: string[] = [];
    if (!isRecord(raw)) return ['not a JSON object'];
    if (raw.schema_version !== SCHEMA_VERSION) bad.push(`schema_version is ${String(raw.schema_version)}, this plugin reads ${SCHEMA_VERSION}`);
    for (const k of ['objects', 'relationships', 'rules', 'link_notes', 'singletons', 'properties']) if (!isRecord(raw[k])) bad.push(`"${k}" is missing`);
    if (bad.length) return bad;
    const objects = raw.objects as Record<string, unknown>, rels = raw.relationships as Record<string, unknown>, rules = raw.rules as Record<string, unknown>;
    const names = new Set([...Object.keys(objects), ...Object.keys(raw.singletons as Record<string, unknown>)]);
    for (const [n, o] of Object.entries(objects)) {
      if (!isRecord(o) || !o.type || !o.prefix || !o.folder) bad.push(`object ${n} lacks type, prefix or folder`);
      if (!isRecord(o) || !Array.isArray(o.attributes)) bad.push(`object ${n} has no attribute list`);
    }
    for (const b of BUILT) if (!objects[b]) bad.push(`object ${b} (built here) is missing`);
    for (const [n, r] of Object.entries(rels)) {
      if (!isRecord(r)) { bad.push(`relationship ${n} is not an object`); continue; }
      for (const side of ['from', 'to']) {
        const e = r[side];
        if (!isRecord(e) || !e.name || !Array.isArray(e.types)) { bad.push(`relationship ${n}: "${side}" end is incomplete`); continue; }
        for (const t of e.types) if (!names.has(t)) bad.push(`relationship ${n}: unknown type ${String(t)}`);
      }
      if (!['OneToOne', 'OneToMany', 'ManyToMany'].includes(String(r.how_many))) bad.push(`relationship ${n}: how_many "${String(r.how_many)}"`);
      if (!['Composition', 'Aggregation', 'Association'].includes(String(r.kind))) bad.push(`relationship ${n}: kind "${String(r.kind)}"`);
      if (!isRecord(r.storage) || !['Pointer', 'LinkNote', 'ObsidianIndex'].includes(String(r.storage.form))) bad.push(`relationship ${n}: storage`);
      else if (r.storage.form === 'Pointer' && !r.storage.property) bad.push(`relationship ${n}: a pointer needs a property`);
      if (!Array.isArray(r.link_attributes)) bad.push(`relationship ${n}: no link attribute list`);
    }
    for (const need of ['TaskOwner', 'SubtaskOf', 'TaskIn', 'ProjectInArea', 'ProjectRelatedTo', 'KnowledgeIn', 'ArchivedIn', 'Attendance', 'NotifyWhenDone', 'RelatedTo', 'KnowledgeFor', 'ProjectPerson', 'MeetingIn', 'TaskFromMeeting', 'NextAction'] satisfies RelName[])
      if (!rels[need]) bad.push(`relationship ${need} (built here) is missing`);
    for (const [n, r] of Object.entries(rules)) if (!isRecord(r) || !['Constraint', 'Expectation'].includes(String(r.type))) bad.push(`rule ${n}: type "${isRecord(r) ? String(r.type) : ''}"`);
    return bad;
  }
  nameOfType(type: unknown): ObjectName | null {
    // the object name of a `type:` value (read from a note, so anything)
    return typeof type === 'string' ? this.byType.get(type) || null : null;
  }
  implements(name: string | null, iface: string) { return !!name && (name === iface || !!this.objects[name as ObjectName]?.implements.includes(iface)); }
  isRelationship(n: unknown): n is RelName { return typeof n === 'string' && Object.prototype.hasOwnProperty.call(this.relationships, n); }
  relationship(n: RelName) { return this.relationships[n]; }
  isSingleton(id: string): id is SingletonName { return Object.prototype.hasOwnProperty.call(this.singletons, id); }
  valuesOf(name: ObjectName, attribute: string): string[] {
    // a property's values as the schema lists them (its drop-down), [] when it lists none
    return [...(this.objects[name]?.attributes.find(a => a.name === attribute)?.values ?? [])];
  }
}
// ==== END GROUP: Schema ====
