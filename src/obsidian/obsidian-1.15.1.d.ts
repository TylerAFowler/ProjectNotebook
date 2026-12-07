// What Obsidian 1.15.1 has that the official types package 1.14.4 lacks (Obsidian publishes no 1.15.x package).
// Copied from the 1.16.0 package. Type information only. Delete this file when switching to the 1.16 types.
import 'obsidian';

declare module 'obsidian' {
  interface FileManager {
    /** 1.15.1: resolves to false when the file could not be removed (e.g. the move to the system trash failed). */
    trashFile(file: TAbstractFile): Promise<boolean>;
  }
  /** Load PixiJS and return a promise to the global PIXI object. @since 1.15.0 */
  export function loadPixi(): Promise<any>;
  /** @since 1.14.0 */
  interface SettingDefinitionBase { id?: string }
  /** @since 1.14.0 */
  interface SettingDefinitionGroup<K extends string = string> { id?: string }
  /** @since 1.14.0 */
  interface SettingDefinitionPage<K extends string = string> { id?: string }
}
