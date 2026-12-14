import { Notice, Plugin } from 'obsidian';

export default class HelloTest extends Plugin {
  onload() {
    new Notice('Hello from hello-test');
  }
  onunload() {
    new Notice('hello-test unloaded');
  }
}