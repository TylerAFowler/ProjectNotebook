// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler

// Temporary: tries the database by hand in Obsidian. Delete it once there is a real page.
import { Modal, Notice, Setting, type App, type Plugin } from 'obsidian';
import type { NotebookDatabase } from '#Core';
import { Area } from '#Concept';
import { describeError } from '#Utils';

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
      new Setting(this.contentEl).setName(String(area.title)).setDesc(`${String(area.uuid)}, created ${String(area.created)}`);
    }
  }

  private createArea(): void {
    try {
      this.database.write((tx) => tx.create(Area, { title: this.newTitle }));
    } catch (error) {
      new Notice(describeError(error));
    }
    this.newTitle = '';
    this.draw();
  }
}