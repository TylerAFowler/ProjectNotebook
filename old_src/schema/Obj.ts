// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import type { ObjectName } from './schema-types';
import { keysOf } from '../shared/util';
import { titleText } from '../Concept/propertyValues';
import type { Store } from '../relationships/Store';
import type { Schema } from './Schema';

// ==== GROUP: Object classes ====
// What: thin classes over Obsidian's metadata with getters made from the schema
// Kind: Schema (runtime accessors; not used yet)
// Why grouped: the class and its builder
export class Obj {
  // thin object classes over Obsidian's live metadata (no copies). Accessors are made from the schema: each
  // relationship end gives its type a getter named after the end (`task.parent`, `task.owners`, `area.projects`), and
  // each attribute a getter in camelCase (`task.doneDate`). Added at run time per type and not typed (nothing uses them
  // yet)
  store: Store; id: string;
  constructor(store: Store, id: string) { this.store = store; this.id = id; }
  get file() { return this.store.file(this.id); }
  get fm() { return this.store.frontMatter(this.id) || {}; }
  get name() { return this.store.nameOf(this.id); }
  get title() { return titleText(this.fm.title, this.id); }
  toString() { return `${this.name}(${this.id})`; }
}
export function buildAccessors(schema: Schema) {
  const classes: Partial<Record<ObjectName, typeof Obj>> = {};
  const camel = (s: string) => s.replace(/_([a-z])/g, (a, c: string) => c.toUpperCase());
  for (const name of keysOf(schema.objects)) {
    const o = schema.objects[name];
    const cls = class extends Obj {}; Object.defineProperty(cls, 'name', { value: name });
    const def = (prop: string, get: (this: Obj) => unknown) => { if (!Object.getOwnPropertyDescriptor(cls.prototype, prop)) Object.defineProperty(cls.prototype, prop, { get, configurable: true }); };
    for (const rn of keysOf(schema.relationships)) {
      const r = schema.relationships[rn];
      if (r.storage.form === 'ObsidianIndex') continue;
      if (r.from.types.includes(name)) def(r.from.name, function () { return this.store.navigate(rn, 'from', this.id, r.from.many); });
      if (r.to.types.includes(name)) def(r.to.name, function () { return this.store.navigate(rn, 'to', this.id, r.to.many); });
    }
    for (const a of o.attributes) def(camel(a.name), function () { return this.fm[a.name]; });
    classes[name] = cls;
  }
  return classes;
}
// ==== END GROUP: Object classes ====
