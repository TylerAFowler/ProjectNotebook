// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
import { FileSystemAdapter, normalizePath } from 'obsidian';
import * as nodeFs from 'fs';
import * as nodePath from 'path';
import type { Host } from '../Host';
import type { Schema } from '../schema/Schema';
import { Store } from '../relationships/Store';
import { Database, DATABASE_FILE } from './Database';
import { Layout } from './Layout';
import { IN_DATABASE, MANAGED, PNOTE, STATE_DIR } from '../shared/constants';
import { moment } from '../shared/dates';
import { frontMatterText } from '../Concept/propertyValues';
import { parseBody, markdownOf } from '../Concept/Section';

// ==== GROUP: Export to files ====
// What: every note the database holds written as a Markdown file into a new folder
// Kind: Database (export)
// Why grouped: one report type and one function
export interface ExportReport { folder: string; written: number; fromFiles: number; ms: number }
export async function exportToFiles(host: Host, schema: Schema): Promise<ExportReport> {
  // readable without the plugin: `<ID>.md` files in a new folder at the vault root. The database is opened read only
  // and closed again. A note with its file in the managed folder (open, or left over) is exported from that file (the
  // file wins while open). Links written for the plugin (`[[ID.pnote]]`, `[[ID.pnote#…]]`) become `[[ID]]` /
  // `[[ID#…]]`, so they resolve to the exported files. Singletons (Archive) are left out: they are the vault's own
  // Markdown pages already
  const t0 = performance.now(), app = host.app, ad = app.vault.adapter;
  if (!(ad instanceof FileSystemAdapter)) throw new Error('the vault is not a folder on this computer');
  const engine = Database.loadEngine(); if (!engine) throw new Error('this Obsidian has no SQLite (node:sqlite)');
  const file = nodePath.join(ad.getBasePath(), STATE_DIR, DATABASE_FILE);
  if (!nodeFs.existsSync(file)) throw new Error('there is no database in this vault yet');
  const database = new Database(new engine.DatabaseSync(file, { readOnly: true }), file);
  try {
    const layout = new Layout(schema, IN_DATABASE), store = new Store(host, schema, database, layout);
    const ids: string[] = [];
    for (const t of layout.objects) if (!t.singleton) for (const r of database.rows(t.name)) ids.push(r.id as string);
    for (const l of layout.links) if (l.linkNote) for (const r of database.rows(l.name)) ids.push(r.link_note as string);
    const stamp = moment().format('YYYY-MM-DD HH.mm');
    let folder = `Project Notebook export ${stamp}`;
    for (let n = 2; await ad.exists(folder); n++) folder = `Project Notebook export ${stamp} (${n})`;
    await app.vault.createFolder(folder);
    let written = 0, fromFiles = 0;
    for (const id of ids) {
      const own = normalizePath(`${MANAGED}/${id}.${PNOTE}`);
      // an open note's file with its sections' marks (a file changed outside the plugin as it is);
      // the sections written as headings of their level
      const fileText = await ad.exists(own) ? (fromFiles++, host.workingCopies?.markedText(own) ?? await ad.read(own)) : null;
      let text = fileText ?? store.databaseText(id);
      if (text === null) continue;
      // parseBody leaves out a task's log entries held in its open file; each entry is written as its own note
      const fm = frontMatterText(text); text = fm + markdownOf(parseBody(text.slice(fm.length)));
      text = text.replace(/\[\[([^\]|#^\n]+?)\.pnote(?=[\]|#^])/g, '[[$1');
      await app.vault.create(`${folder}/${id}.md`, text); written++;
    }
    return { folder, written, fromFiles, ms: Math.round(performance.now() - t0) };
  } finally { database.close(); }
}
// ==== END GROUP: Export to files ====
