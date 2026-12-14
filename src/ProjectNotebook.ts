import { Plugin, Notice } from 'obsidian';
import { moment } from '#obsidian';



export default class HelloTest extends Plugin {
  onload() {
    const today = moment();
    new Notice(today.format("YYYY-MM-DD"));
  }
  onunload() {
    new Notice('hello-test unloaded');
  }
}