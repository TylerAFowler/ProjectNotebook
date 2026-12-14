import { Notice, Plugin } from 'obsidian';

export default class HelloTest extends Plugin {
  onload() {
    const today = window.moment();
    new Notice(today.format("YYYY-MM-DD"));
  }
  onunload() {
    new Notice('hello-test unloaded');
  }
}