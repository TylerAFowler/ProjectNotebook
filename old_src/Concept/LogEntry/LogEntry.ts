// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// LogEntry: its definition (the schema.json entry as an object; not wired up).
// ==== GROUP: Definition ====
// What: LogEntry's schema.json entry (objects.LogEntry), copied as a TypeScript object
// Kind: Definition
// Why grouped: the concept's data shape in one place; not wired up (the plugin still reads schema.json)
export const LogEntry = {
  type: 'logentry',
  prefix: 'LE-',
  folder: 'Log',
  implements: [],
  attributes: [
    {
      name: 'date',
      type: 'date',
    },
    {
      name: 'kind',
      type: 'text',
      values: ['work', 'issue', 'discussion', 'decision', 'next', 'delay'],
    },
  ],
  sections: [],
  states: [],
};
// ==== END GROUP: Definition ====
