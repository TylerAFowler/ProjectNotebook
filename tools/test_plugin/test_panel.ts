// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler

// Temporary: tries the database by hand in Obsidian. Delete it once there is a real page.
import { Modal, Notice, Setting, type App, type Plugin } from 'obsidian';
import type { NotebookDatabase, NotebookTransaction } from '#Core';
import { Area } from '#Concept';
import { describeError } from '#Utils';
import { randomUUIDv7 } from 'node:crypto';

export function addTestPanel(plugin: Plugin, database: NotebookDatabase): void {
  plugin.addRibbonIcon('flask-conical', 'Test the database', () => new TestPanel(plugin.app, database).open());
}

class TestPanel extends Modal {
  private readonly database: NotebookDatabase;
  private newTitle = '';

  constructor(app: App, database: NotebookDatabase) {
    super(app);
    this.database = database;
  }

  onOpen(): void {
    this.setTitle('Areas');
    this.draw();
  }

  private draw(): void {
    this.contentEl.empty();
    new Setting(this.contentEl)
      .setName('New area')
      .addText((text) => text.setPlaceholder('Title').onChange((value) => { this.newTitle = value; }))
      .addButton((button) => button.setButtonText('Create').onClick(() => this.createArea()));

    for (const area of this.database.select().from(Area.table).all()) {
      let title = String(area.title);
      new Setting(this.contentEl)
        .setName(title)
        .setDesc(`${String(area.uuid)}, created ${String(area.created)}`)
        .addText((text) => text.setValue(title).onChange((value) => { title = value; }))
        .addButton((button) => button.setButtonText('Rename').onClick(() => this.renameArea(String(area.uuid), title)))
        .addButton((button) => button.setButtonText('Delete').onClick(() => this.deleteArea(String(area.uuid))));
    }
  }

  private createArea(): void {
    this.write((tx) => { tx.create(Area, randomUUIDv7(), { title: this.newTitle }); });
    this.newTitle = '';
  }

  private renameArea(uuid: string, title: string): void {
    this.write((tx) => { tx.update(Area, uuid, { title }); });
  }

  private deleteArea(uuid: string): void {
    this.write((tx) => { tx.delete(Area, uuid); });
  }

  private write(work: (tx: NotebookTransaction) => void): void {
    try {
      this.database.write(work);
    } catch (error) {
      new Notice(describeError(error));
    }
    this.draw();
  }
}
