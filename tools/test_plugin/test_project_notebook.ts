// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler

// The plugin as `npm run dev` builds it: the real one plus things to test with. `npm run build` never includes this.
import ProjectNotebook from '../../src/Plugin/project_notebook.ts';
import { addTestPanel } from './test_panel.ts';

export default class TestProjectNotebook extends ProjectNotebook {
  async onload(): Promise<void> {
    await super.onload();
    // Empty when the plugin could not start.
    if (this.database) addTestPanel(this, this.database);
  }
}