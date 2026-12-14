// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 Tyler Fowler
// Project Notebook, built from the object definitions (schema.json, generated from the design notes): the schema in
// code, one relationship engine (pointers and link notes, in-memory indexes), a transaction manager on SQLite (the
// database is the truth; a note's file is a working copy that exists while a tab shows it), Undo / Redo from its history table, rules (constraints and expectations), containers and archive,
// knowledge, a first-run setup and pages drawn by the plugin. Undocumented Obsidian calls and page-structure reads are
// only the approved ones, each guarded so the plugin carries on without it.
// =====================================================================================================
// The plugin: wiring, events, commands, setup, the integrity check, panel state, our note view, drill-down memory
// =====================================================================================================
import { Plugin, normalizePath, Notice, TFile, TFolder, parseYaml, Menu, stringifyYaml, MarkdownView, FileSystemAdapter, editorInfoField, Keymap } from 'obsidian';
import * as nodePath from 'path';
import type { WorkspaceLeaf, OpenViewState, MarkdownPostProcessorContext, Hotkey, HoverPopover, HoverParent, PaneType } from 'obsidian';
import { Transaction as EditorTransaction } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { NavigatorPanel } from './components/NavigatorPanel';
import { TitledView } from './components/TitledView';
import { PageView } from './components/PageView';
import type { MaybeFileView } from './components/TitledView';
import { HistoryDialog } from './dialogs/HistoryDialog';
import { MultiPickDialog } from './dialogs/MultiPickDialog';
import { ReportDialog } from './dialogs/ReportDialog';
import type { ReportRow } from './dialogs/ReportDialog';
import { TextDialog } from './dialogs/TextDialog';
import { livePreviewTitles, redrawLivePreviewTitles } from './editor/livePreview';
import { TitleLinkSuggest } from './editor/TitleLinkSuggest';
import { linkCatcher } from './editor/LinkPicker';
import { SectionMarkers, foldSection } from './editor/sectionMarkers';
import { LOG_ID } from './views/logLook';
import type { EntryInfo } from './views/logLook';
import { PageLayout } from './editor/pageLayout';
import { ReadingSections } from './views/ReadingSections';
import { LogForm } from './forms/LogForm';
import { NoteForm } from './forms/NoteForm';
import type { FormName } from './forms/NoteForm';
import { SetupForm } from './forms/SetupForm';
import { TaskForm } from './forms/TaskForm';
import type { NewContext, PersonRef } from './forms/types';
import type { Host } from './Host';
import { SharedModel, bodyFor } from './Concept/Shared';
import { TitlesModel } from './Concept/Titles';
import { PropertiesModel } from './Concept/Properties';
import { TaskModel } from './Concept/Task/Task';
import { ProjectModel } from './Concept/Project';
import { AreaModel } from './Concept/Area/Area';
import { MeetingModel } from './Concept/Meeting';
import { PersonModel, PERSON_BODY } from './Concept/Person';
import { MentionsModel } from './relationships/Mentions';
import { IWorkItemModel } from './interfaces/IWorkItem';
import { IProjectModel } from './interfaces/IProject';
import { IContainerModel } from './interfaces/IContainer';
import { IKnowledgeModel } from './interfaces/IKnowledge';
import { IArchivableModel } from './interfaces/IArchivable';
import { ArchiveModel } from './old_concepts/Archive';
import { OrderingModel } from './old_concepts/Ordering';
import { YouModel } from './old_concepts/You';
import { TransactionsModel } from './old_concepts/transactions/Transactions';
import { UndoModel } from './old_concepts/Undo';
import { frontMatterText } from './Concept/propertyValues';
import { Rules } from './rules/Rules';
import { StoreView } from './rules/StoreView';
import { Schema } from './schema/Schema';
import type { SchemaJson } from './schema/SchemaJson';
import { Store } from './relationships/Store';
import type { Edge } from './relationships/types';
import { Database } from './database/Database';
import { Layout } from './database/Layout';
import { DatabaseBuild } from './database/DatabaseBuild';
import { Transaction } from './old_concepts/transactions/Transaction';
import { TransactionManager } from './old_concepts/transactions/TransactionManager';
import { WorkingCopies } from './old_concepts/WorkingCopies';
import type { HistoryEntry } from './old_concepts/transactions/TransactionManager';
import type { Problem, CreateChange } from './old_concepts/transactions/types';
import { undocumented } from './obsidian/undocumented';
import { checkVersion, testedLine } from './obsidian/version';
import type { VersionCheck } from './obsidian/version';
import { exportToFiles } from './database/Export';
import { ask } from './dialogs/AskDialog';
import { ActionPalette } from './palettes/ActionPalette';
import { NavigationPalette } from './palettes/NavigationPalette';
import { PickPalette } from './palettes/PickPalette';
import { DEFAULTS } from './settings/Settings';
import type { Settings as PnSettings } from './settings/Settings';
import { SettingsTab } from './settings/SettingsTab';
import { VIEW, PANEL, PNOTE, PNVIEW, PAGE_VIEW, MANAGED, EXCLUDED_ENTRY, STATE_DIR, IN_DATABASE, NOT_IN_PROTOTYPE, BUILT, TYPE_LABEL, KNOWLEDGE, KNOWLEDGE_LABEL, PAGES, RELATIONSHIP_LABEL, PREVIEW_CLOSE_MS } from './shared/constants';
import { hasMarkChars } from './Concept/Section';
import type { Mark } from './Concept/Section';
import { iconOr, capitalize, normalizeText, plural, escapeRegExp, sleep, toArray, idOfPath } from './shared/util';
import { Block } from './views/Block';
import type { LiveChild } from './views/Block';

declare global { interface Window { __pn?: ProjectNotebook } }
// the Navigator's per-device state (nav-<device>.json)
export interface NavigatorState { current: string | null; last: string | null; came: Record<string, string>; recent: { id: string; h: string }[]; groups: Record<string, boolean>; recentArch: boolean }
// one entry of the ⋯ menu and the Action palette; `group` 2 = after the separator
export interface PageAction { title: string; action: () => unknown; group: number }
export interface GlobalCommand { id: string; title: string; action: () => unknown }
// a page left in a leaf, with the drill-down levels of its lists (Back and Forward put them back)
interface Leaving { path: string; states: Record<string, string[]> }
// a notebook link found under a click: the note, the link text (without display words), its heading or block, the note it
// is in, and whether Obsidian's own opening reaches it rightly; round 3, phase 4: the tab it was clicked in, and whether
// that was a Source-mode editor (Obsidian follows a link there only with a modifier, and Ctrl alone keeps the tab)
export interface LinkHit { id: string; raw: string; sub: string | null; source: string; obsidian: boolean; leaf?: WorkspaceLeaf | null; sourceMode?: boolean }
type Timer = ReturnType<typeof setTimeout>;

// The plugin. The model bundles in objects/, interfaces/ and concepts/ are mixed into its prototype (end of file); the interface below
// gives the class their members.
interface ProjectNotebook extends ModelMembers {}
type ModelMembers = typeof SharedModel & typeof TitlesModel & typeof PropertiesModel & typeof TaskModel & typeof ProjectModel & typeof AreaModel & typeof MeetingModel & typeof PersonModel & typeof MentionsModel & typeof IWorkItemModel & typeof IProjectModel & typeof IContainerModel & typeof IKnowledgeModel & typeof IArchivableModel & typeof ArchiveModel & typeof OrderingModel & typeof YouModel & typeof TransactionsModel & typeof UndoModel;
class ProjectNotebook extends Plugin implements Host {
  // set in onload (the plugin does nothing before it); `declare` so nothing is emitted for them
  declare settings: PnSettings; declare schema: Schema; declare store: Store; declare rules: Rules;
  declare transactions: TransactionManager; declare _progress: Notice | null;
  // the history in the old journal's shape (HistoryDialog, the check scripts)
  declare journal: { readonly history: HistoryEntry[]; leftovers(): string[] };
  declare schemaProblems: string[];
  declare database: Database | null; declare layout: Layout;
  declare workingCopies: WorkingCopies; declare closing: boolean; declare viewChanges: number; // phase 5
  declare sectionMarkers: SectionMarkers; // round 4, phase 2: the section markers in our note view (decisions 6-8)
  declare pageLayout: PageLayout; // round 5, phase 1: the page's standard layout in the editor (decisions 1, 2)
  declare readingTops: Map<string, Block>; // round 5, phase 1: the drawn block of each rendering of a Reading view (by docId)
  declare readingSections: ReadingSections; // round 5, phase 2: the sections in Reading view (headers redrawn from the marks, frames, folding)
  declare Transaction: typeof Transaction; declare StoreView: typeof StoreView; // for the check scripts
  declare TransactionRunner: { lastUndoable(p: ProjectNotebook): number | null; lastRedoable(p: ProjectNotebook): number | null }; // for the check scripts
  declare log: { time: number; event: string; extra: unknown }[]; declare lastInput: number;
  declare titles: Map<string, string>; declare waiters: Map<string, ((indexed: boolean) => void)[]>;
  declare drill: Map<string, string[]>; declare history: Map<number, Leaving[]>; declare forward: Map<number, Leaving[]>;
  declare leafFile: Map<number, string | null>; declare leafIds: WeakMap<WorkspaceLeaf, number>; declare nextLeafId: number;
  declare backAt: number; declare forwardAt: number; declare navWhy: string;
  declare live: Set<LiveChild>; declare showDone: Map<string, boolean>;
  declare stats: { updates: number; built: number; reused: number; removed: number; computeMs: number; skipped?: number; panelRenders?: number };
  declare panels: Set<NavigatorPanel>; declare pins: string[]; declare expanded: Map<string, boolean>; declare autoOpen: Set<string>;
  declare trash: Map<string, string>; declare trashTitles: Map<string, string | null>; declare nav: NavigatorState;
  declare debug: { failAtStep: number; pauseAtStep: number; pauseMs: number; spinInDbMs: number; skipFlush: boolean; skipPatch: boolean };
  declare device: string; declare busy: number; declare startMs: number;
  // start-up marks for the timing checks (performance.now() at each step)
  declare timing: Record<string, number>;
  declare refreshing: boolean; declare globalCommands: GlobalCommand[];
  declare lastAsk: { title: string; text: string | DocumentFragment | null; buttons: string[] };
  declare _busyT: ReturnType<typeof setInterval> | null; declare _raf: number | null; declare _lastEnd: number; declare _gap: number;
  declare _sweepT: Timer; declare _panelRaf: number | null; declare _expT: Timer; declare _navT: Timer;
  declare pnoteCreator: boolean; // UP1 registered: Obsidian makes an empty .pnote for a link to a closed note (round 2)
  declare linkDocs: Set<Document>; // round 3, phase 4: the documents (main window, popouts) the click catcher listens in
  // round 2, decision 10: the version check, whether it stopped the features, its notice; Obsidian quitting (decision 5)
  declare versionCheck: VersionCheck; declare stopped: boolean; declare versionNotice: Notice | null; declare quitting: boolean;
  async onload() {
    // first, so it runs before any other clean-up when the plugin unloads (Obsidian closing, or the plugin switched off):
    // working copies are never closed (deleted) because the app is going away
    this.timing = { onload: performance.now() };
    this.closing = false; this.viewChanges = 0; this.register(() => { this.closing = true; });
    this.settings = Object.assign({}, DEFAULTS, await this.loadData() as Partial<PnSettings> | null);
    window.__pn = this;
    this.Transaction = Transaction; this.StoreView = StoreView; // for the check scripts
    this.TransactionRunner = { lastUndoable: p => p.transactions.lastUndoable(), lastRedoable: p => p.transactions.lastRedoable() };
    this.log = []; this.lastInput = 0; this.titles = new Map(); this.waiters = new Map();
    this.drill = new Map(); this.history = new Map(); this.forward = new Map(); this.leafFile = new Map(); this.leafIds = new WeakMap(); this.nextLeafId = 1; this.backAt = 0; this.forwardAt = 0;
    this.live = new Set(); this.showDone = new Map(); this.stats = { updates: 0, built: 0, reused: 0, removed: 0, computeMs: 0 };
    this.panels = new Set(); this.pins = []; this.expanded = new Map(); this.autoOpen = new Set();
    this.trash = new Map(); this.trashTitles = new Map(); this.nav = { current: null, last: null, came: {}, recent: [], groups: {}, recentArch: false };
    this.debug = { failAtStep: 0, pauseAtStep: 0, pauseMs: 0, spinInDbMs: 0, skipFlush: false, skipPatch: false }; this._progress = null;
    this.device = this.app.loadLocalStorage('pn-device') as string | null || (() => { const d = 'dev-' + Math.random().toString(36).slice(2, 8); this.app.saveLocalStorage('pn-device', d); return d; })();
    // Obsidian quitting (not the plugin switched off): onunload then leaves Obsidian's settings as they are
    this.quitting = false; this.registerDomEvent(window, 'beforeunload', () => { this.quitting = true; });
    // round 2, decision 10: an Obsidian newer than tested. A newer minor version stops the features here, unless the user
    // chose "Continue anyway" for this version; a newer patch warns once per version
    const v = this.versionCheck = checkVersion(); this.stopped = false; this.versionNotice = null;
    this.note('version', v);
    if (v.result === 'minor' && this.settings.continuedOn !== v.running) { this.stopFeatures(); return; }
    if (v.result === 'minor') {
      new Notice(`Project Notebook is running on Obsidian ${v.running}, which is newer than the versions it was tested with (up to ${testedLine(v.tested)}): you chose "Continue anyway" for this version.`, 10000);
      this.note('version-continued-warning', v);
    }
    if (v.result === 'patch' && this.settings.versionWarned !== v.running) {
      new Notice(`Project Notebook was tested with Obsidian up to ${v.tested}; this is ${v.running}. Updates like this one usually change nothing it relies on, so it runs as usual. If something looks wrong, tell the plugin's author. (Shown once for this version.)`, 0);
      this.settings.versionWarned = v.running; await this.saveData(this.settings); this.note('version-warned', v);
    }
    await this.loadFeatures();
  }
  // everything the plugin does, from its schema on (onload; or "Continue anyway" on a version that stopped it)
  async loadFeatures() {
    // step 1: the schema. A schema the plugin cannot read stops it here (nothing registered, nothing written)
    const schema = await this.readSchema();
    if (Array.isArray(schema)) { const problems = schema; this.schemaProblems = problems; console.error('PN schema', problems); new Notice(`Project Notebook did not start: its schema.json is not usable.\n${problems.slice(0, 5).join('\n')}`, 0); return; }
    this.schema = schema;
    // the database (SQLite prototype): node:sqlite must exist; without it, or without a database, the plugin stops here
    const engine = Database.loadEngine();
    this.timing.engine = performance.now();
    if (!engine) { new Notice('Project Notebook did not start: it needs SQLite (node:sqlite), which this Obsidian does not include. Installing the latest Obsidian from obsidian.md (the installer, not only the in-app update) brings it.', 0); return; }
    try {
      const ad = this.app.vault.adapter;
      if (!(ad instanceof FileSystemAdapter)) throw new Error('the vault is not a folder on this computer');
      this.layout = new Layout(this.schema, IN_DATABASE);
      this.database = Database.open(engine, nodePath.join(ad.getBasePath(), STATE_DIR));
      this.timing.dbOpen = performance.now();
      this.database.prepareLayout(this.layout, this.schema.raw.generated);
      this.database.prepareWorkingCopies();
      this.database.prepareSearch(this.layout);
      this.database.setMeta('you', this.settings.you);
      this.timing.dbPrepared = performance.now();
    } catch (e) { this.database?.close(); this.database = null; new Notice(`Project Notebook did not start: its database could not be opened (${(e as Error).message}).`, 0); return; }
    this.store = new Store(this, this.schema, this.database, this.layout);
    this.rules = new Rules(this, this.schema);
    const transactions = this.transactions = new TransactionManager(this, this.database, this.layout);
    transactions.onProgress = (t, done, total) => this.showProgress(t, done, total);
    this.journal = { get history() { return transactions.historyEntries(); }, leftovers: () => transactions.pending() };
    this.workingCopies = new WorkingCopies(this, this.database, this.layout);
    // round 4, phase 2: which editors show a notebook note with sections, and the marks the plugin knows for a file's text
    this.sectionMarkers = new SectionMarkers({
      sectioned: p => this.workingCopies.sectioned(p), known: (p, t) => this.workingCopies.marksFor(p, t), changed: v => { void this.workingCopies.marksChanged(v); this.redrawSectionLinks(); }, menu: (v, m, e) => this.sectionMenu(v, m, e),
      // round 5, phase 3 (decision 3): a task's Log in its editor
      hasLog: p => this.pageHasLog(p), entry: id => this.entryInfo(id), lockedBy: p => this.entryLockedBy(p), entryMenu: (v, id, e) => this.entryMenu(v, id, e),
      openEntry: (id, e) => { void this.openId(id, Keymap.isModEvent(e)); }, addEntry: v => this.addEntryFromPage(v), canAdd: p => this.canAddEntry(p), docChanged: v => { const p = this.sectionMarkers.pathOf(v); if (p && this.logRelated(p)) this.scheduleLogRefresh(); },
      logRelated: p => this.logRelated(p),
    });
    this.readingSections = new ReadingSections({
      marksOf: (p, t) => this.workingCopies.marksFor(p, t) ?? this.sectionMarkers.marksOfText(p, t) ?? [], note: (e, x) => this.note(e, x),
      hasLog: p => this.pageHasLog(p), entry: id => this.entryInfo(id), canAdd: p => this.canAddEntry(p), openEntry: (id, e) => { void this.openId(id, Keymap.isModEvent(e)); },
      addEntry: p => { const t = idOfPath(p); if (this.exists(t)) new LogForm(this, t).open(); },
    });
    // round 5, phase 1 (decisions 1, 2): the drawn block at the top of a notebook note's page, outside its text
    this.pageLayout = new PageLayout({ pageOf: p => this.pageOf(p), drawTop: (id, p, doc) => this.drawTop(id, p, doc) });
    this.readingTops = new Map();
    this.registerDomEvent(window, 'beforeunload', () => { this.closing = true; });
    this.applyBodyClasses();
    for (const t of ['pointerdown', 'keydown'] as const) this.registerDomEvent(document, t, () => { this.lastInput = Date.now(); }, { capture: true });
    this.registerView(VIEW, leaf => new TitledView(leaf, this));
    // round 2: the database's notes are .pnote files, opened in our view (Markdown files still open in Obsidian's view)
    this.registerExtensions([PNOTE], VIEW);
    // round 3, decision 2: the views' pages are .pnview files, opened in their own view
    this.registerView(PAGE_VIEW, leaf => new PageView(leaf, this));
    this.registerExtensions([PNVIEW], PAGE_VIEW);
    this.registerPnoteCreator();
    this.registerView(PANEL, leaf => new NavigatorPanel(leaf, this));
    this.app.workspace.onLayoutReady(() => this.start());
    this.registerEvent(this.app.workspace.on('file-menu', (menu, file) => {
      if (!(file instanceof TFile) || !this.nameOf(file.basename)) return;
      const on = this.pins.includes(file.basename);
      menu.addItem(i => i.setTitle(on ? 'Unpin from the panel' : 'Pin to the panel').setIcon('pin').onClick(() => this.togglePin(file.basename)));
    }));
    this.installNavTriggers();
    this.installPreviewCloser();
    this.installLinkOpener();
    const block = (mode: 'view' | 'page') => (src: string, el: HTMLElement, ctx: MarkdownPostProcessorContext) => { let cfg: Record<string, unknown> = {}; try { cfg = parseYaml(src) || {}; } catch { } ctx.addChild(new Block(this, el, ctx.sourcePath, mode, cfg)); };
    // round 5, phase 1 (#321): in a notebook note a `pn-view` block is ordinary text (the plugin draws the page's parts
    // itself, outside the text); a Markdown note of a type outside the prototype keeps round 4's drawing
    this.registerMarkdownCodeBlockProcessor('pn-view', (src, el, ctx) => { if (ctx.sourcePath.endsWith('.' + PNOTE)) el.createEl('pre').createEl('code', { cls: 'language-pn-view', text: src }); else block('view')(src, el, ctx); });
    this.registerMarkdownCodeBlockProcessor('pn-page', block('page'));
    this.registerMarkdownPostProcessor((el, ctx) => this.postProcess(el, ctx));
    this.registerEditorExtension([livePreviewTitles(this), this.aliasPickListener(), this.transactions.locks.extension(), linkCatcher(this), this.pageLayout.extension(), this.sectionMarkers.extension()]);
    this.registerEditorSuggest(new TitleLinkSuggest(this));
    this.commands();
    this.addRibbonIcon(iconOr('book-open', 'folder'), 'Project Notebook: Navigator', () => this.ensurePanel(true));
    this.addSettingTab(new SettingsTab(this));
    this.timing.loaded = performance.now();
  }
  // the schema from schema.json, or the problems that make it unusable
  async readSchema(): Promise<Schema | string[]> {
    let raw: unknown = null, problems: string[] = [];
    try { raw = JSON.parse(await this.app.vault.adapter.read(normalizePath(`${this.manifest.dir}/schema.json`))); } catch (e) { problems = [`schema.json could not be read: ${(e as Error).message}`]; }
    if (!problems.length) problems = Schema.check(raw);
    return problems.length ? problems : new Schema(raw as SchemaJson); // checked just above
  }
  // Round 2, decision 10: the features stopped on an Obsidian newer than tested (a newer minor version). Stopped = as if
  // the plugin were switched off, apart from a notice and two commands: no database opened (only read, by an export the
  // user asks for), no view or file type registered, nothing written to the vault or Obsidian's settings, no undocumented
  // calls. Notes left open stay as files and are committed when the plugin runs again
  stopFeatures() {
    const v = this.versionCheck; this.stopped = true; this.note('version-stopped', v);
    this.addCommand({ id: 'export-files', name: 'Export notes to Markdown files', callback: () => this.exportFiles() });
    this.addCommand({ id: 'continue-anyway', name: `Continue anyway on Obsidian ${v.running}`, callback: () => this.continueAnyway() });
    const n = this.versionNotice = new Notice(createFragment(d => {
      d.createDiv({ text: `Project Notebook is stopped: this Obsidian (${v.running}) is newer than the versions it was tested with (up to ${testedLine(v.tested)}).` });
      d.createDiv({ text: 'So that nothing is changed by mistake, it does not open its database and writes nothing. Your notes stay as they are; notes left open stay as files and are saved to the notebook when it runs again.' });
      d.createDiv({ text: 'Export to files writes every note as a Markdown file into a new folder in this vault. To go back, install Obsidian ' + testedLine(v.tested) + ' (its installer) and turn off Settings → General → Automatic updates, or wait for a Project Notebook update tested with this version.' });
      const row = d.createDiv({ cls: 'pn-notice-btns' });
      const btn = (label: string, fn: () => unknown) => { const b = row.createEl('button', { text: label }); b.onclick = e => { e.stopPropagation(); void fn(); }; };
      btn('Export to files', () => this.exportFiles()); btn('Continue anyway', () => this.continueAnyway()); btn('Close', () => n.hide());
    }), 0);
  }
  async exportFiles() {
    const schema = await this.readSchema();
    if (Array.isArray(schema)) { new Notice(`Project Notebook could not export: its schema.json is not usable.\n${schema.slice(0, 5).join('\n')}`, 0); return null; }
    try {
      const r = await exportToFiles(this, schema); this.note('export', r);
      new Notice(`Project Notebook exported ${plural(r.written, 'note')} to the folder "${r.folder}"${r.fromFiles ? ` (${r.fromFiles} from their open files)` : ''}.`, 0);
      return r;
    } catch (e) { console.error('PN export', e); new Notice(`Project Notebook could not export: ${(e as Error).message}`, 0); return null; }
  }
  async continueAnyway() {
    const v = this.versionCheck; if (!this.stopped) return false;
    const a = await ask(this, `Continue on Obsidian ${v.running}?`, `Project Notebook has not been tested with this version of Obsidian. It may misbehave: its database, its notes and the parts of Obsidian it relies on could be affected. Exporting to files first keeps a copy you can read without the plugin. Your choice is remembered for Obsidian ${v.running}; a later version asks again.`, [['cancel', 'Cancel', { cancel: true }], ['go', 'Continue anyway', { warning: true }]]);
    if (a !== 'go' || !this.stopped) return false;
    this.settings.continuedOn = v.running; await this.saveData(this.settings);
    this.stopped = false; this.versionNotice?.hide(); this.versionNotice = null; this.removeCommand('continue-anyway');
    this.note('version-continued', v);
    await this.loadFeatures();
    return true;
  }
  async start() {
    const t0 = this.timing.layoutReady = performance.now();
    this.store.build();
    this.timing.storeBuilt = performance.now();
    for (const id of this.store.ids()) { const t = this.store.frontMatter(id)?.title; if (typeof t === 'string') this.titles.set(id, t); }
    // round 3, phase 4 (decision 8): the restored tabs' missing note files written now (deferred background tabs and
    // popout windows too), first in the queue; the tabs Obsidian already showed were written by our view's setState
    void this.workingCopies.writeRestored().then(r => { if (r) this.timing.restoredTabs = performance.now(); });
    // listen before the first await: Obsidian may still be re-reading notes changed while it was closed, and the
    // store was just built from its saved index
    this.registerEvent(this.app.metadataCache.on('changed', f => this.onChanged(f)));
    // Obsidian's index does not read .pnote files, so 'changed' never fires for them: their saves come as 'modify'
    this.registerEvent(this.app.vault.on('modify', f => { if (f instanceof TFile && f.extension === PNOTE) { void this.onChanged(f); this.readingSections.redraw(f.path); } }));
    this.registerEvent(this.app.vault.on('create', f => { this.store.onCreate(f); this.bump(); }));
    this.registerEvent(this.app.vault.on('delete', f => { this.store.onDelete(f); this.workingCopies.onDelete(f.path); this.bump(); setTimeout(() => this.refreshTrash(), 300); this.pageGone(f.path); }));
    this.registerEvent(this.app.vault.on('rename', (f, old) => { this.store.onRename(f, old); this.workingCopies.onDelete(old); this.bump(); this.pageGone(old); }));
    await this.rules.loadExceptions();
    // notes a crash left unwritten after a committed transaction: written from the database (rolled forward)
    const rec = await this.transactions.recover();
    if (rec && (rec.written.length || rec.conflicts.length)) new Notice(`Project Notebook: "${rec.title}" was interrupted last time; its notes have been brought in line with the database (${plural(rec.written.length, 'note')} written${rec.conflicts.length ? `; could not write ${rec.conflicts.join(', ')}` : ''}).`, 0);
    try { Object.assign(this.nav, JSON.parse(await this.app.vault.adapter.read(`${STATE_DIR}/nav-${this.device}.json`))); } catch { }
    this.registerEvent(this.app.metadataCache.on('resolved', () => this.bump()));
    this.registerEvent(this.app.workspace.on('layout-change', () => { this.trackLeaves(); this.updateLive(c => c.dirty); this.workingCopies.reconcile(); }));
    // pressing the mouse on the panel makes it the active leaf; redrawing it then would replace the row under the mouse
    // before the button is released, and the click would be lost. Redraw only when the highlighted note changed.
    this.registerEvent(this.app.workspace.on('active-leaf-change', () => { this.updateLive(c => c.dirty); const a = this.mainFile()?.basename || null; if ([...this.panels].some(p => p.lastActive !== a)) this.renderPanels(); }));
    this.registerEvent(this.app.workspace.on('file-open', f => { this.workingCopies.reconcile(); this.pageLayout.recheckAll(); if (this.refreshing) return; this.trackLeaves(); this.onOpenNav(f); this.renderPanels(); }));
    await this.refreshTrash();
    this.startMs = Math.round(performance.now() - t0);
    this.timing.started = performance.now();
    this.trackLeaves(); this.bump();
    // the managed folder exists, so Obsidian's new .pnote files for links to closed notes go there (registerPnoteCreator)
    if (!this.app.vault.getAbstractFileByPath(MANAGED)) { try { await this.app.vault.createFolder(MANAGED); } catch (e) { console.error('PN managed folder', e); } }
    this.excludeManaged();
    await this.loadPanelState();
    if (this.settings.setupDone) await this.ensurePages();
    await this.ensurePanel();
    if (!this.settings.setupDone) setTimeout(() => this.openSetup(), 400);
    else if (this.settings.homeAtStart) await this.openHomeAtStart();
    this.note('started', { ms: this.startMs, build: this.store.stats.buildMs, files: this.store.files.size, held: this.store.held.size });
    // working copies at start (phase 5): after the database is built (round 3: from the .pnote files, when there was
    // none), so no note's file is removed before it is in the database
    void this.buildIfNeeded().then(() => { this.timing.built = performance.now(); return this.database?.meta('built') ? this.workingCopies.startup() : null; }).then(() => { this.timing.ready = performance.now(); });
  }
  onunload() {
    document.body.removeClass('pn-broken-plain'); clearInterval(this._busyT!); this.database?.close(); this.database = null;
    // switched off (or uninstalled, which switches it off first): the Excluded files entry the plugin added goes again
    if (!this.quitting && !this.stopped) this.excludeManaged(false);
  }
  // Round 2, decision 5: the managed folder in Obsidian's Excluded files (UP3: undocumented getConfig / setConfig), the
  // user's own entries kept as they are. Added at every start unless an entry already covers it (so never twice); removed
  // only when the plugin itself added it. Without the calls, or with a setting of a shape not known, nothing is changed
  // (the folder is then only hidden in the file explorer, by styles.css)
  excludeManaged(on = true) {
    const vault = undocumented('UP3', this.app.vault), key = 'userIgnoreFilters';
    if (typeof vault.getConfig !== 'function' || typeof vault.setConfig !== 'function') { this.note('excluded-files', { on, done: false, why: 'getConfig / setConfig missing' }); return; }
    try {
      const raw = vault.getConfig(key) ?? [];
      if (!Array.isArray(raw)) { this.note('excluded-files', { on, done: false, why: 'not a list', raw }); return; }
      const cur = raw as unknown[], covers = (x: unknown) => x === EXCLUDED_ENTRY || x === MANAGED;
      if (on) {
        if (cur.some(covers)) { this.note('excluded-files', { on, done: false, why: 'already there', added: this.settings.excludedAdded }); return; }
        vault.setConfig(key, [...cur, EXCLUDED_ENTRY]);
        this.settings.excludedAdded = true; void this.saveData(this.settings);
      } else {
        if (!this.settings.excludedAdded) return;
        if (cur.includes(EXCLUDED_ENTRY)) vault.setConfig(key, cur.filter(x => x !== EXCLUDED_ENTRY));
        this.settings.excludedAdded = false; void this.saveData(this.settings);
      }
      this.note('excluded-files', { on, done: true, now: vault.getConfig(key) });
    } catch (e) { console.error('PN excluded files', e); this.note('excluded-files', { on, done: false, why: (e as Error).message }); }
  }
  // Round 3, decision 1: a database never filled is built from the vault's .pnote files (DatabaseBuild; Markdown files
  // are user files, never read for it). No history rows: the build is not an action. The .pnote files are then removed
  // by the working copies' start-up (as files left over: nothing to commit, they equal the rows), unless a tab shows them
  async buildIfNeeded() {
    const database = this.database; if (!database || database.meta('built')) return;
    try {
      // the store reads the database from here on: loaded inside the queue, before any transaction after the build
      const r = await this.transactions.queue('build', async () => { const rep = await new DatabaseBuild(this.app, this.store, this.layout, database, this.transactions.rows, this.transactions.links).run(); this.store.loadDatabase(); return rep; });
      // round 4, phase 4: a built .pnote with no marker lines (a note with no sections, as a converted log entry) was the
      // build's own input (#264): its marks (none) are known, so the start-up pass reads it as the database's note and
      // removes it, instead of taking it for a file changed outside the plugin
      for (const [id, f] of this.store.files) if (f.extension === PNOTE && database.exists(id) && this.workingCopies.sectioned(f.path)) { const t = await this.app.vault.cachedRead(f); if (!hasMarkChars(t)) this.workingCopies.remember(f.path, t, []); }
      this.bump();
      const failed = [...Object.values(r.objects), ...Object.values(r.links)].reduce((n, x) => n + x.failed.length, 0);
      this.note('database-build', { ms: r.ms, failed });
      if (failed) new Notice(`Project Notebook: ${failed} notes or links could not be put into the database (the reasons are in the database's build report).`);
    } catch (e) { console.error('PN database build', e); new Notice(`Project Notebook could not build its database from the notes (${(e as Error).message}). It tries again at the next start.`, 0); }
  }
  commands() {
    // the global commands are also listed in the Action palette, after the open page's actions
    this.globalCommands = [];
    const cmd = (id: string, name: string, fn: () => unknown, hotkeys?: Hotkey[]) => { this.addCommand({ id, name, callback: fn, ...(hotkeys ? { hotkeys } : {}) }); if (id !== 'do') this.globalCommands.push({ id, title: name, action: fn }); };
    const onActive = (id: string, name: string, test: (id: string) => boolean, fn: (id: string) => unknown) => this.addCommand({ id, name, checkCallback: chk => { const a = this.mainFile()?.basename; if (!a || !test(a)) return false; if (!chk) fn(a); return true; } });
    cmd('setup', 'Set up Project Notebook', () => this.openSetup());
    cmd('new-task', 'New task', () => new TaskForm(this, this.newContext('Task', this.mainFile()?.basename)).open());
    for (const n of BUILT.filter(n => n !== 'Task')) cmd('new-' + n.toLowerCase(), `New ${TYPE_LABEL[n]}`, () => this.openNewForm(n, this.newContext(n, this.mainFile()?.basename)));
    onActive('edit', 'Edit this note', id => !!this.nameOf(id), id => this.openEdit(id));
    onActive('add-subtask', 'Add subtask to this task', id => this.isTask(id), id => new TaskForm(this, { parent: id }).open());
    onActive('move-under', 'Move this task under…', id => this.isTask(id), id => this.pickParent(id));
    onActive('related-to', 'Mark related to…', id => this.isTask(id) || (KNOWLEDGE as readonly unknown[]).includes(this.nameOf(id)), id => this.isTask(id) ? this.pickRelated(id) : this.pickKnowledgeFor(id));
    onActive('delete', 'Delete this note…', id => !!this.nameOf(id), id => this.deleteAny(id));
    onActive('archive', 'Archive or restore this note', id => this.listed(id) && (this.archived(id) || this.canOwnMark(id)), id => this.archived(id) ? this.restore(id) : this.archive(id));
    onActive('add-progress-note', 'Add progress note', id => this.isTask(id), id => new LogForm(this, id).open());
    // round 4, phase 2 (decision 8): our UI for sections, in the note's editor (Live Preview or Source mode)
    const inEditor = (chk: boolean, fn: (cm: EditorView) => void) => { const cm = this.activeSectionEditor(); if (!cm) return false; if (!chk) fn(cm); return true; };
    this.addCommand({ id: 'add-section', name: 'Add section at the cursor', checkCallback: chk => inEditor(chk, cm => new TextDialog(this, 'Add section', '', v => this.addSection(cm, v, false)).open()) });
    this.addCommand({ id: 'add-subsection', name: 'Add subsection at the cursor', checkCallback: chk => inEditor(chk, cm => new TextDialog(this, 'Add subsection', '', v => this.addSection(cm, v, true)).open()) });
    this.addCommand({ id: 'rename-section', name: 'Rename this section', checkCallback: chk => { const cm = this.activeSectionEditor(), m = cm ? this.sectionMarkers.current(cm) : null; if (!cm || !m) return false; if (!chk) new TextDialog(this, 'Rename section', m.name, v => { if (!this.sectionMarkers.rename(cm, m.id, v)) new Notice('Not renamed: a section needs a name.'); }).open(); return true; } });
    this.addCommand({ id: 'delete-section', name: 'Delete this section (its text joins the section above)', checkCallback: chk => { const cm = this.activeSectionEditor(), m = cm ? this.sectionMarkers.current(cm) : null; if (!cm || !m) return false; if (!chk) this.deleteSection(cm, m); return true; } });
    onActive('change-title', 'Change title', id => this.frontMatter(id)?.title != null && !!this.nameOf(id), id => new TextDialog(this, 'Change title', this.titleOf(id), v => this.changeTitle(id, v)).open());
    cmd('do', 'Action palette', () => new ActionPalette(this).open(), [{ modifiers: ['Mod', 'Shift'], key: 'P' }]);
    cmd('jump', 'Navigation palette', () => new NavigationPalette(this).open(), [{ modifiers: ['Mod'], key: 'J' }]);
    cmd('check-references', 'Check references', () => this.checkReferences());
    cmd('undo', 'Undo last action', () => this.undoLast(), [{ modifiers: ['Mod', 'Alt'], key: 'Z' }]);
    cmd('redo', 'Redo', () => this.redoLast(), [{ modifiers: ['Mod', 'Alt', 'Shift'], key: 'Z' }]);
    cmd('history', 'History (undo an earlier action)', () => new HistoryDialog(this).open());
    cmd('go-home', 'Go to Home', () => this.openId(this.page('home')));
    cmd('open-panel', 'Open the Navigator', () => this.ensurePanel(true));
    onActive('toggle-pin', 'Pin or unpin this note in the Navigator', id => this.listed(id), id => this.togglePin(id));
  }

  // round 3, phase 4 (decision 7): Ctrl+S in our note view (its scope, TitledView): the editor saved as Obsidian's own
  // Ctrl+S would, then a notebook note checked and committed at once (refused: the bar). A file that is not a notebook
  // note (a Markdown file shown in our view) is only saved
  async saveKey(view: TitledView) {
    const f = view.file; if (!f) return;
    try { await view.save(); } catch (e) { console.error('PN save', f.path, e); }
    if (f.extension !== PNOTE) { this.note('ctrl-s', { path: f.path, saved: true }); return; }
    const r = await this.workingCopies.commitNow(f.path); if (!r) return;
    const title = this.titleOf(f.basename);
    this.note('ctrl-s', { path: f.path, ok: r.ok, steps: r.steps, others: r.others ?? [] });
    if (!r.ok) new Notice(`${title}: can't be saved to the notebook (${r.problems.map(p => p.message).join('; ')}). Nothing was saved; see the bar above the note.`, 6000);
    else if (r.steps) new Notice(`Saved to the notebook: ${title}`, 2000);
    else new Notice(`${title}: nothing new to save to the notebook`, 2000);
  }

  // ---------- basics ----------
  note(ev: string, extra?: unknown) { this.log.push({ time: Date.now(), event: ev, extra }); if (this.log.length > 800) this.log.shift(); }
  async save() { await this.saveData(this.settings); this.database?.setMeta('you', this.settings.you); }
  applyBodyClasses() { document.body.toggleClass('pn-broken-plain', !this.settings.brokenLinkCreates); }
  // the user typed or clicked in the last 3 s (a change Obsidian reports was made here, not by another app writing the file)
  recentInput() { return Date.now() - this.lastInput < 3000 && document.hasFocus(); }
  mainFile() { return (this.app.workspace.getMostRecentLeaf()?.view as MaybeFileView | undefined)?.file || null; }
  // every note the plugin opens goes through its working copy: the file written from the database first (phase 5)
  async openId(id: string | null | undefined, newTab: PaneType | boolean = false) { if (id) await this.workingCopies.open(id, newTab); }
  // a note whose properties cannot be read is not edited (step 4c, rule a): nothing could be shown or saved
  openEdit(id: string) {
    const b = this.store.broken.get(id); if (b) { this.choiceNotice(`Can't edit ${this.titleOf(id)}: its properties can't be read${b.line ? ` (line ${b.line})` : ''}. ${b.message}`, [['Open at line', () => this.openAtLine(id)]]); return; }
    const n = this.nameOf(id); if (n === 'Task') new TaskForm(this, {}, id).open(); else if (n === 'LogEntry') new LogForm(this, this.store.target('LogEntryOf', id) ?? id, id).open(); else if (n) new NoteForm(this, n as FormName, {}, id).open();
  }
  openNewForm(name: string, ctx: NewContext = {}) { if (!IN_DATABASE.includes(name)) { new Notice(`${capitalize(TYPE_LABEL[name] || name)}: ${NOT_IN_PROTOTYPE}`); return; } if (name === 'Task') new TaskForm(this, ctx).open(); else new NoteForm(this, name as FormName, ctx).open(); }
  openSetup() { new SetupForm(this).open(); }
  awaitIndexed(path: string) { return new Promise<boolean>(res => { const l = this.waiters.get(path) || []; l.push(res); this.waiters.set(path, l); }); }
  resolveWaiters(path: string) { const w = this.waiters.get(path); if (w) { this.waiters.delete(path); for (const r of w) r(false); } }
  choiceNotice(text: string, buttons: [string, (() => unknown) | null][], ms = 12000) {
    const n = new Notice(createFragment(d => { d.createDiv({ text }); const row = d.createDiv({ cls: 'pn-notice-btns' }); for (const [label, fn] of buttons) { const b = row.createEl('button', { text: label }); b.onclick = async e => { e.stopPropagation(); n.hide(); if (fn) await fn(); }; } }), ms);
    this.note('notice', text); return n;
  }
  // what a new task takes from the note it is made from
  contextOf(id: string | null | undefined): NewContext {
    const n = id && this.nameOf(id);
    if (n === 'Project' || n === 'Area') return { homes: [id!] };
    if (n === 'Meeting') return { meeting: id! };
    if (n === 'Person' && !this.isYou(id)) return { notify: [id!] };
    if (n === 'Task') return { parent: id! };
    return {};
  }
  // what a new note takes from the page it is made from. From its type's "All" view (Projects, Meetings, General
  // Knowledge) it starts as an exception to its "…-has-home" expectation
  newContext(name: string, id: string | null | undefined): NewContext {
    const n = id && this.nameOf(id), key = id && !n ? this.pageKeyOf(id) : null;
    if (key) return (name === 'Project' && key === 'projects') || (name === 'Meeting' && key === 'meetings') || ((KNOWLEDGE as readonly string[]).includes(name) && key === 'knowledge') ? { fromAll: true } : {};
    if (!n) return {};
    if (name === 'Task') return this.contextOf(id);
    const it = id!; // n is set, so id is
    const homes = n === 'Project' || n === 'Area' ? [it] : n === 'Task' || n === 'Meeting' ? this.upsOf(n === 'Task' ? (this.ancestors(it).slice(-1)[0] || it) : it).filter(h => !this.isTask(h)) : [];
    if (name === 'Project') return { areas: homes.filter(h => this.nameOf(h) === 'Area') };
    if (name === 'Meeting' || (KNOWLEDGE as readonly string[]).includes(name)) return { homes };
    return {};
  }
  // the step box: the parent's one owner; with several, You if you are one of them; else none
  stepOwner(parent: string): string[] { const o = this.ownersOf(parent); if (o.length === 1) return [o[0]!]; const y = this.you(); return y && o.includes(y) ? [y] : []; }
  newMenu(e: MouseEvent) {
    const m = new Menu(), cur = this.mainFile()?.basename;
    for (const n of ['Task', 'Project', 'Area', 'Meeting', 'Person']) m.addItem(i => i.setTitle(capitalize(TYPE_LABEL[n]!)).onClick(() => this.openNewForm(n, this.newContext(n, cur))));
    m.addSeparator(); for (const n of KNOWLEDGE) m.addItem(i => i.setTitle(KNOWLEDGE_LABEL[n]!).onClick(() => this.openNewForm(n, this.newContext(n, cur))));
    m.showAtMouseEvent(e);
  }
  knowledgeMenu(e: MouseEvent | null | undefined, ctx: NewContext) { if (!e) { this.openNewForm('Note', ctx); return; } const m = new Menu(); for (const n of KNOWLEDGE) m.addItem(i => i.setTitle(KNOWLEDGE_LABEL[n]!).onClick(() => this.openNewForm(n, ctx))); m.showAtMouseEvent(e); }
  pickPerson(title: string, fn: (p: string | PersonRef) => unknown) { new PickPalette(this, this.people().map(id => ({ label: this.label(id), title: this.titleOf(id), id })), title, it => fn(it.isNew ? { name: it.value } : it.id!), '+ New person').open(); }
  pickPeople(project: string) {
    const cur = new Set(this.store.targets('ProjectPerson', project));
    new MultiPickDialog(this, `People involved in ${this.titleOf(project)}`, this.people(), cur, async (picked, news) => { const transaction = new Transaction(this, `Involved people: ${this.titleOf(project)}`); for (const p of cur) if (!picked.has(p)) transaction.detach('ProjectPerson', project, p); for (const p of picked) if (!cur.has(p)) transaction.attach('ProjectPerson', project, p); for (const p of this.peopleIn(transaction, news.map(name => ({ name })))) transaction.attach('ProjectPerson', project, p); await this.runOrShow(transaction); }, '+ New person').open();
  }
  // One list of a note's actions: the ⋯ menu and the Action palette both read it. `group` 2 = after the separator.
  pageActions(id: string): PageAction[] {
    const n = this.nameOf(id), out: PageAction[] = [], add = (title: string, fn: () => unknown, group = 1) => out.push({ title, action: fn, group });
    if (!n) return out;
    // archived: read-only for our actions; what only changes links stays (Move under…, Mark related to…, + Subtask)
    const arch = this.archived(id);
    if (!arch) add('Edit', () => this.openEdit(id));
    // round 4, phase 4: a log entry is edited and deleted; it is archived, pinned and moved only with its task
    if (n === 'LogEntry') { add('Delete…', () => this.deleteAny(id), 2); return out; }
    if (n === 'Task') { add('Add subtask', () => new TaskForm(this, { parent: id }).open()); if (!arch) { add('Add progress note', () => new LogForm(this, id).open()); add('Cancel it', () => this.requestDone(id, true, true)); } add('Move under…', () => this.pickParent(id)); if (this.parentOf(id)) add('Move to top level', () => this.moveUnder(id, null)); add('Mark related to…', () => this.pickRelated(id)); }
    if (n === 'Project') { add('Set next action…', () => this.pickNextAction(id)); if (!arch) add('Write where I left off', () => new TextDialog(this, `Where I left off: ${this.titleOf(id)}`, (this.frontMatter(id).left_off || '') as string, v => this.writeLeftOff(id, v)).open()); add('Involved people…', () => this.pickPeople(id)); }
    if ((KNOWLEDGE as readonly unknown[]).includes(n)) add('Mark related to…', () => this.pickKnowledgeFor(id));
    if (this.schema.implements(n, 'IContainer')) add('Move contents to…', () => this.pickContainerFor(id, `Move the contents of ${this.titleOf(id)} to…`, t => this.moveContentsTo(id, t)));
    if (arch) add('Restore…', () => this.restore(id)); else if (this.canOwnMark(id)) add('Archive…', () => this.archive(id));
    const on = this.pins.includes(id); add(on ? 'Unpin from the Navigator' : 'Pin to the Navigator', () => this.togglePin(id), 2);
    if (!this.isYou(id)) add('Delete…', () => this.deleteAny(id), 2);
    return out;
  }
  objectMenu(id: string, e: MouseEvent) {
    const m = new Menu(); let g = 1;
    for (const a of this.pageActions(id)) { if (a.group !== g) { m.addSeparator(); g = a.group; } m.addItem(i => i.setTitle(a.title).onClick(a.action)); }
    m.showAtMouseEvent(e);
  }

  // ---------- change events ----------
  async onChanged(f: TFile) {
    this.store.onChanged(f);
    const w = this.waiters.get(f.path); if (w) { this.waiters.delete(f.path); for (const r of w) r(true); }
    // a working copy's save is checked, not committed (round 2, phase 3): blocked when the database would refuse it; the store
    // reads an open note from its file
    const imp = this.workingCopies.onChanged(f.path); if (imp) await imp;
    this.bump();
    const id = f.basename, fm = this.store.frontMatter(id);
    if (!fm || !this.nameOf(id)) return;
    // the plugin's own write (round 2, phase 6; was a 4 s window after any write of the path): the file says what the plugin
    // last wrote there (TransactionManager.written), the whole text, or for the title the title in that text
    const wrote = this.transactions.written.get(f.path), ownText = wrote !== undefined && this.transactions.readText(f.path) === wrote;
    // a title changed: by us (the tab follows) or typed in the file. Round 4, phase 1 (decision 3): a typed title is never
    // followed by a write into the file or a reload of its tabs (TODO.md 123: that moved the cursor in the line being
    // typed); its aliases follow in the database at the commit (WorkingCopies.composed). Only what draws the title
    // elsewhere is redrawn. A title or aliases that cannot be read are not acted on: the last readable title is kept
    if (typeof fm.title === 'string' && !this.bad(id, 'aliases')) {
      const t = fm.title, old = this.titles.get(id); this.titles.set(id, t);
      if (old !== undefined && old !== t && t.trim()) { if (wrote !== undefined && this.workingCopies.propertiesOf(wrote)?.title === t) this.refreshViews(id, t); else this.redrawTitles(f); }
    }
    // done ticked outside our controls (the properties pane): the date follows, unless a value it needs cannot be read
    if (fm.type === 'task' && !ownText && this.recentInput() && this.doneKnown(id) && !this.bad(id, 'done_date') && !this.bad(id, 'status')) {
      const done = fm.done === true, needs = done ? !fm.done_date : !!fm.done_date || fm.status === 'cancelled';
      if (needs) { const transaction = new Transaction(this, `Done: ${this.titleOf(id)}`, { raw: true, pending: true }); this.stampDone(transaction, id, done, false); await this.runOrShow(transaction); }
    }
  }
  get cacheVersion() { return this.store.version; }
  bump() { this.store.version++; this.scheduleUpdate(); }
  scheduleUpdate() {
    if (this._raf) return;
    // while an action writes, pages wait: redrawing them between its steps slowed a 3,000-note change by a quarter
    if (this.busy) { if (!this._busyT) this._busyT = setInterval(() => { if (!this.busy) { clearInterval(this._busyT!); this._busyT = null; this.scheduleUpdate(); } }, 200); return; }
    // a redraw that took X ms waits 4X (at most 3 s) before the next: during a bulk arrival (sync, a copy) Obsidian
    // indexes twice as fast with fewer redraws of a big page; one change still redraws at once
    const run = () => { const t0 = performance.now(); this.updateLive(); this.renderPanels(); this.pageLayout.recheckAll(); this.refreshLogs(); this._lastEnd = performance.now(); this._gap = Math.min(3000, 4 * (this._lastEnd - t0)); this._raf = null; clearTimeout(this._sweepT); this._sweepT = setTimeout(() => this.rules.sweep(), 1500); };
    const wait = Math.max(0, (this._lastEnd || 0) + (this._gap || 0) - performance.now());
    const go = () => { this._raf = window.requestIdleCallback ? window.requestIdleCallback(run, { timeout: 500 }) : window.requestAnimationFrame(run); };
    if (wait > 0) { this._raf = -1; setTimeout(go, wait); } else go();
  }
  updateLive(filter?: (c: LiveChild) => unknown) { for (const c of [...this.live]) { if (filter && !filter(c)) continue; try { c.update(); } catch (e) { console.error(e); } } }
  async writeState(name: string, data: unknown) { const ad = this.app.vault.adapter; try { if (!(await ad.exists(STATE_DIR))) await ad.mkdir(STATE_DIR); await ad.write(`${STATE_DIR}/${name}`, JSON.stringify(data, null, 1)); } catch (e) { console.error(e); } }

  // ---------- step 10: setup, and the fixed pages kept ----------
  // Round 3, decision 2: the views' .pnview files are written empty (the file is only the view's address, PageView draws
  // it); Archive.md is still a Markdown page written through a transaction, as in round 2
  pageText(p: typeof PAGES[number]) { return `---\n${stringifyYaml({ type: p.type, ...(p.type === 'page' ? { page: p.key } : {}), title: p.title })}---\n\`\`\`pn-page\n\`\`\`\n`; }
  missingPages() { return PAGES.filter(p => !(this.app.vault.getAbstractFileByPath(p.file) instanceof TFile)); }
  // the missing views' files written (a file in the way, such as a folder of that name, is left alone and reported)
  async writeViewFiles(pages: typeof PAGES[number][]) {
    const made: string[] = [];
    for (const p of pages) if (p.file.endsWith(`.${PNVIEW}`)) { try { await this.app.vault.create(p.file, ''); made.push(p.file); } catch (e) { console.error('PN view file', p.file, e); } }
    return made;
  }
  async ensurePages() {
    const miss = this.missingPages();
    if (!miss.length) return;
    const views = await this.writeViewFiles(miss), md = miss.filter(p => !p.file.endsWith(`.${PNVIEW}`));
    if (md.length) {
      const transaction = new Transaction(this, 'Put back missing pages', { raw: true });
      for (const p of md) transaction.createAt(p.file, { type: p.type, ...(p.type === 'page' ? { page: p.key } : {}), title: p.title }, '```pn-page\n```\n');
      const r = await this.runOrShow(transaction); if (!r?.ok && !views.length) return;
    }
    const back = miss.filter(p => this.app.vault.getAbstractFileByPath(p.file) instanceof TFile);
    if (!back.length) return;
    new Notice(`Project Notebook put back: ${back.map(p => p.title).join(', ')}.`, 8000);
    this.note('pages-repaired', back.map(p => p.file));
  }
  // a view's file deleted or renamed away: put back at once (decision 2: permanent, so links to it keep working)
  pageGone(path: string) {
    if (!this.settings.setupDone || this.closing || !PAGES.some(p => p.file === path && p.file.endsWith(`.${PNVIEW}`))) return;
    window.setTimeout(() => { if (!this.closing && this.database) void this.ensurePages(); }, 0);
  }
  async runSetup(name: string, areas: string[]): Promise<boolean> {
    const transaction = new Transaction(this, this.settings.setupDone ? 'Set up again (repair)' : 'Set up Project Notebook', { raw: true });
    const views = await this.writeViewFiles(this.missingPages());
    for (const p of this.missingPages()) transaction.createAt(p.file, { type: p.type, ...(p.type === 'page' ? { page: p.key } : {}), title: p.title }, '```pn-page\n```\n');
    let you = this.you() ? null : transaction.create('Person', name, {}, PERSON_BODY);
    const have = new Set(this.ofName('Area', true).map(a => normalizeText(this.titleOf(a))));
    const made: string[] = [];
    for (const a of areas) { if (have.has(normalizeText(a))) continue; have.add(normalizeText(a)); made.push(transaction.create('Area', a, { ordered: true }, bodyFor('Area', ''))); }
    if (!transaction.isEmpty()) { const r = await this.run(transaction); if (!r?.ok) return false; }
    if (you) this.settings.you = you;
    const first = !this.settings.setupDone; this.settings.setupDone = true; await this.save();
    if (!(await this.app.vault.adapter.exists(STATE_DIR))) await this.app.vault.adapter.mkdir(STATE_DIR);
    if (!(await this.app.vault.adapter.exists(`${STATE_DIR}/exceptions.json`))) await this.rules.saveExceptions();
    this.store.version++; this.bump();
    this.note('setup', { first, pages: transaction.changes.size + views.length, areas: made.length });
    await this.ensurePanel(true);
    await this.openId(this.page('home'));
    const what = [...transaction.changes.values()].map(c => c.kind === 'create' ? (typeof c.frontMatter.title === 'string' ? c.frontMatter.title : c.id) : null).filter(Boolean);
    new Notice(first ? `Set up. You = ${name}. Start with “+ New” in the Navigator.` : (what.length ? `Made: ${what.join(', ')}.` : 'Everything was already there.'), 8000);
    return true;
  }

  // ---------- the integrity check: every constraint over the whole vault ----------
  checkReferences() {
    const t0 = performance.now(), rows: ReportRow[] = [], add = (id: string, rule: string, what: string, act?: ReportRow['action']) => rows.push({ id, rule, what, action: act });
    const transaction = new Transaction(this, 'check'), v = transaction.view(), objects = [...this.store.ids()].filter(id => this.nameOf(id) || this.isLinkNote(id));
    const edges: Edge[] = []; for (const l of this.store.contrib.values()) edges.push(...l);
    const ctx = { objects: objects.filter(id => this.nameOf(id)), newEdges: edges };
    // a missing note is reported once, with everything that points at it; the rules' own per-link rows are folded into it
    for (const r of this.rules.constraintsList) { let ps: Omit<Problem, 'rule'>[] = []; try { ps = r.check(v, transaction, ctx); } catch (e) { console.error(e); } for (const p of ps) if (!p.missing) add(p.id, r.id, p.message); }
    for (const [id, paths] of this.store.duplicateIds) add(id, 'C-unique-id', `${paths.length} files share the ID ${id}: ${paths.join(', ')}`);
    const missing = new Map<string, { end: string | null; text: string; uses: string[] }>();
    for (const e of edges) {
      const end = e.via && !this.exists(e.from) ? e.from : e.to === null ? null : (!this.exists(e.to) && !(this.schema.singletons as Record<string, unknown>)[e.to] ? e.to : undefined);
      if (end === undefined) continue;
      const key = end || 'text:' + e.text, other = end === e.from ? e.to : (e.via ? this.store.resolve(this.frontMatter(e.via)?.from)?.to || e.from : e.from);
      if (!missing.has(key)) missing.set(key, { end, text: e.text, uses: [] });
      missing.get(key)!.uses.push(`${RELATIONSHIP_LABEL[e.relationship] || e.relationship}: ${this.titleOf(other as string)}`);
    }
    for (const [key, m] of missing) {
      const inT = m.end && this.trash.has(m.end), name = m.end ? this.titleOf(m.end, m.text) : `“${m.text}”`, uses = [...new Set(m.uses)];
      rows.push({ id: key, label: `${name}${inT ? ' (deleted)' : ''}`, rule: 'C-link-ends-exist', what: `${inT ? 'In .trash' : 'Cannot be found'}; ${plural(uses.length, 'link')} still point${uses.length === 1 ? 's' : ''} at it: ${uses.slice(0, 8).join('; ')}${uses.length > 8 ? '; …' : ''}`, action: inT ? ['Restore', () => this.restoreId(m.end!)] : null });
    }
    // a link Obsidian cannot resolve because its note has no file (a closed working copy, phase 5) is not broken
    for (const [src, m] of Object.entries(this.app.metadataCache.unresolvedLinks)) for (const target of Object.keys(m)) { const id = src.split('/').pop()!.replace(/\.(md|pnote)$/, ''); if (this.workingCopies.inDatabase(target.split('/').pop()!.split('#')[0]!.replace(/\.(md|pnote)$/, '')) || missing.has(target) || edges.some(e => (e.via || e.from) === id && (e.text === target || e.to === target))) continue; add(id, 'link', `[[${target}]] cannot be found`, this.trash.has(target) ? ['Restore', () => this.restoreId(target)] : null); }
    // round 4, phase 3 (decision 11; round 3 item 35): links in notebook notes' text are not in Obsidian's lists; the link
    // index (or the open file, while its text is modified) says where they point: an ID nothing has, or a section the note
    // does not have (decision 12: a link to a deleted section)
    for (const m of this.allMentions()) {
      const found = this.store.held.has(m.object) || this.store.files.has(m.object) || !!(this.schema.singletons as Record<string, unknown>)[m.object];
      if (!found) { add(m.note, 'link', `[[${m.object}]] cannot be found`, this.trash.has(m.object) ? ['Restore', () => this.restoreId(m.object)] : null); continue; }
      if (m.objectSection && this.workingCopies.inDatabase(m.object) && this.sectionName(m.object, m.objectSection) === null) add(m.note, 'link', `a link to a section of ${this.titleOf(m.object)} that it does not have (deleted?)`);
    }
    // a note of ours whose file name is not an ID (a copy made in Explorer, a renamed file): ignored by the plugin
    for (const f of this.app.vault.getMarkdownFiles()) { const ty = this.app.metadataCache.getFileCache(f)?.frontmatter?.type; if ((this.schema.nameOfType(ty) || ty === 'link') && !this.schema.idRe.test(f.basename)) { const orig = f.basename.match(/^(.+?) \d+$/)?.[1]; rows.push({ id: f.path, label: f.path, rule: 'C-unique-id', what: `Has type: ${ty} but its file name is not an ID${orig && this.exists(orig) ? ` (a copy of ${this.titleOf(orig)}?)` : ''}. Project Notebook ignores it; delete it, or keep it as a plain note.` }); } }
    const seen = new Set<string>(), out = rows.filter(r => { const k = r.id + r.rule + r.what; if (seen.has(k)) return false; seen.add(k); return true; });
    const ms = Math.round(performance.now() - t0);
    this.note('check-references', { rows: out.length, ms });
    new ReportDialog(this, out, ms, objects.length).open();
    return out.map(r => ({ id: r.id, rule: r.rule, what: r.what, act: r.action?.[0] || null }));
  }
  isLinkNote(id: string) { return this.store.isLinkNote(id); }

  // ---------- .trash (rule 8): display and Restore only ----------
  async refreshTrash() {
    const ad = this.app.vault.adapter, out = new Map<string, string>();
    try {
      if (await ad.exists('.trash')) for (const p of (await ad.list('.trash')).files) {
        const m = p.split('/').pop()!.match(/^(.+?)( \d+)?\.md$/); if (!m) continue;
        if (!this.trashTitles.has(p)) { try { const fmTxt = (await ad.read(p)).match(/^---\n([\s\S]*?)\n---/); const y = fmTxt ? parseYaml(fmTxt[1]!) : null; this.trashTitles.set(p, y?.title != null ? String(y.title) : null); } catch { this.trashTitles.set(p, null); } }
        const prev = out.get(m[1]!); if (!prev || ((await ad.stat(p))?.mtime as number) > ((await ad.stat(prev))?.mtime as number)) out.set(m[1]!, p);
      }
    } catch (e) { console.error(e); }
    this.trash = out; this.bump();
  }
  trashTitle(id: string) { const p = this.trash.get(id); return p ? this.trashTitles.get(p) : null; }
  pathForId(id: string) { const pre = String(id).match(/^([A-Z]+)-\d{8}/)?.[1]; if (pre === 'L') return `${this.schema.linkNotes.folder}/${id}.md`; const o = Object.values(this.schema.objects).find(x => x.prefix === pre + '-'); return o ? `${o.folder}/${id}.md` : `${id}.md`; }
  async restoreId(id: string): Promise<{ ok: boolean }> {
    const ad = this.app.vault.adapter, origPath = this.pathForId(id), re = new RegExp(`^${escapeRegExp(id)}( \\d+)?\\.md$`);
    const list = (await ad.exists('.trash')) ? (await ad.list('.trash')).files : [];
    const cands = list.filter(p => re.test(p.split('/').pop()!));
    if (!cands.length) { new Notice(`Could not restore ${id}: not in .trash`); return { ok: false }; }
    let best = cands[0]!, bm = -1; for (const c of cands) { const st = await ad.stat(c); if (st && st.mtime > bm) { bm = st.mtime; best = c; } }
    if (await ad.exists(origPath)) { new Notice('Could not restore: a file with that name exists again'); return { ok: false }; }
    const transaction = new Transaction(this, `Restore ${this.trashTitle(id) || id}`, { raw: true });
    transaction.createAt(origPath, {}, ''); const c = transaction.changes.get(id) as CreateChange; const text = await ad.read(best); const fp = frontMatterText(text);
    c.frontMatter = fp ? parseYaml(fp.replace(/^---\n/, '').replace(/\n---\n?$/, '')) || {} : {}; c.body = text.slice(fp.length);
    const r = await this.runOrShow(transaction); if (!r?.ok) return { ok: false };
    try { await ad.remove(best); } catch { }
    await this.refreshTrash(); new Notice(`Restored ${this.titleOf(id)}`);
    return { ok: true };
  }

  // ---------- our note view ----------
  // A link to a note with no file, opened by Obsidian itself (not caught by our link opener), makes Obsidian create the
  // file first. Undocumented (UP1, Claude's judgement for the prototype): with a file parent creator for .pnote it makes
  // an empty .pnote (in the managed folder for ID-only links) and opens it in our view, whose setState fills it from the
  // database before anything reads it. Missing: Obsidian makes "ID.pnote.md" instead; the link opener stays the way in
  registerPnoteCreator() {
    const fm = undocumented('UP1', this.app.fileManager);
    this.pnoteCreator = false;
    if (typeof fm.registerFileParentCreator !== 'function') { console.warn('PN: no file parent creator in this Obsidian; links to closed notes open through the plugin only'); return; }
    fm.registerFileParentCreator(PNOTE, () => { const f = this.app.vault.getAbstractFileByPath(MANAGED); return f instanceof TFolder ? f : this.app.vault.getRoot(); });
    this.pnoteCreator = true;
    this.register(() => fm.unregisterFileCreator?.(PNOTE));
  }
  // open a file in a tab through the plugin, as Obsidian's openFile does with the view type of its choice: a view's
  // .pnview in its page view (round 3), every other file (notebook notes, Archive) straight in our note view
  async openIn(leaf: WorkspaceLeaf, file: TFile, state?: OpenViewState) {
    const type = file.extension === PNVIEW ? PAGE_VIEW : VIEW;
    await leaf.setViewState({ type, state: { ...state?.state, file: file.path }, active: state?.active ?? true, group: state?.group }, state?.eState);
  }
  // a view change of ours finished (a tab refreshed): working copies no tab shows
  // are closed only once none is in progress, so a note between two views is never taken for closed
  viewDone() { this.viewChanges = Math.max(0, this.viewChanges - 1); if (!this.viewChanges) this.workingCopies.reconcile(); }
  refreshWorkingCopyBars() { this.app.workspace.iterateAllLeaves(l => { if (l.view instanceof TitledView) l.view.updateWorkingCopyBar(); }); }
  // ---------- sections (round 4, phase 2) ----------
  // the note view an editor belongs to (the plugin's own registered extension tracks the editors)
  viewOfEditor(cm: EditorView): MarkdownView | null { let v: MarkdownView | null = null; this.app.workspace.iterateAllLeaves(l => { if (!v && l.view instanceof MarkdownView && l.view.contentEl.contains(cm.dom)) v = l.view; }); return v; }
  editorOfView(view: MarkdownView): EditorView | null { return [...this.sectionMarkers.views].find(v => view.contentEl.contains(v.dom)) ?? null; }
  // the active tab's editor when it edits a notebook note with sections (Live Preview or Source mode)
  activeSectionEditor(): EditorView | null {
    const v = this.app.workspace.getActiveViewOfType(TitledView); if (!v?.file || v.getMode() !== 'source' || !this.workingCopies.sectioned(v.file.path)) return null;
    const cm = this.editorOfView(v); return cm && this.sectionMarkers.state(cm)?.ready ? cm : null;
  }
  addSection(cm: EditorView, name: string, sub: boolean) {
    const id = this.sectionMarkers.addSection(cm, name, sub);
    this.note('section-add', { id, name, sub });
    if (!id) new Notice(name.trim() ? 'Not added: no section above at the level before it.' : 'Not added: a section needs a name.');
    return id;
  }
  deleteSection(cm: EditorView, m: Mark) {
    const r = this.sectionMarkers.remove(cm, m.id); this.note('section-delete', { id: m.id, r });
    if (r === 'has-subsections') new Notice(`Not deleted: "${m.name}" has subsections. Delete them first.`);
    return r;
  }
  // round 5, phase 2 (#328): a section header's ⋯ menu in the editor: round 4's UI for that section
  sectionMenu(cm: EditorView, m: Mark, e: MouseEvent) {
    const menu = new Menu();
    menu.addItem(i => i.setTitle('Rename').setIcon('pencil').onClick(() => new TextDialog(this, 'Rename section', m.name, v => { if (!this.sectionMarkers.rename(cm, m.id, v)) new Notice('Not renamed: a section needs a name.'); }).open()));
    menu.addItem(i => i.setTitle('Add subsection').setIcon('list-plus').onClick(() => new TextDialog(this, 'Add subsection', '', v => {
      const id = this.sectionMarkers.addSubsectionOf(cm, m.id, v); this.note('section-add', { id, name: v, sub: true, of: m.id });
      if (!id) new Notice(v.trim() ? 'Not added: sections nest six levels deep at most.' : 'Not added: a section needs a name.');
    }).open()));
    menu.addItem(i => i.setTitle('Delete').setIcon('trash-2').onClick(() => this.deleteSection(cm, m)));
    this.note('section-menu', { id: m.id });
    menu.showAtMouseEvent(e);
  }
  // Reading views of this file drawn again (a section renamed or removed changes no text): their headers redrawn from the
  // marks (round 5, phase 2; round 4 rendered them in full)
  rerenderReading(path: string) { this.readingSections.redraw(path); }
  // ---------- log entries in place (round 5, phase 3; decision 3; #322-327) ----------
  // a task's page: its Log is drawn after its sections (in the editor and in Reading view)
  private logPages = new Set<string>();
  pageHasLog(path: string): boolean {
    if (!path.endsWith('.' + PNOTE) || !this.workingCopies) return false;
    if (this.logPages.has(path)) return true;
    const yes = this.workingCopies.hasLog(idOfPath(path)); if (yes) this.logPages.add(path); return yes;
  }
  logRelated(path: string) { return this.pageHasLog(path) || (path.endsWith('.' + PNOTE) && this.nameOf(idOfPath(path)) === 'LogEntry'); }
  canAddEntry(path: string) { const id = idOfPath(path); return this.exists(id) && !this.archived(id); }
  // an entry's header: its date, type and title (never in the text), and whether its region on its task's page is
  // read-only (its text has changes not saved yet in its own tab, #326)
  entryInfo(id: string): EntryInfo { return { date: this.text(id, 'date') || '', kind: this.text(id, 'kind') || '', title: this.titleOf(id), locked: this.workingCopies.ownTextModified(id) }; }
  // an entry's own page while its text has changes on its task's page: read-only there (#326); the task's title
  entryLockedBy(path: string): string | null {
    if (!path.endsWith('.' + PNOTE) || !this.workingCopies) return null;
    const id = idOfPath(path); if (this.nameOf(id) !== 'LogEntry') return null;
    const task = this.workingCopies.taskOfEntry(id);
    return task && this.workingCopies.regionModified(task, id) ? this.titleOf(task) : null;
  }
  // an entry header's ⋯ in the editor (#324): Open, Edit details (round 4's form), Delete
  entryMenu(_cm: EditorView, id: string, e: MouseEvent) {
    const menu = new Menu();
    menu.addItem(i => i.setTitle('Open').setIcon('external-link').onClick(() => { void this.openId(id); }));
    if (!this.archived(id)) menu.addItem(i => i.setTitle('Edit details').setIcon('pencil').onClick(() => this.openEdit(id)));
    menu.addItem(i => i.setTitle('Delete').setIcon('trash-2').onClick(() => { void this.deleteAny(id); }));
    this.note('entry-menu', { id });
    menu.showAtMouseEvent(e);
  }
  // "+ Add progress note" under the Log header (#323): round 4's form; the new entry's region (drawn at the top of the Log
  // once the transaction has written it into this editor) gets the cursor at the end of its text
  addEntryFromPage(cm: EditorView) {
    const path = this.sectionMarkers.pathOf(cm), task = path ? idOfPath(path) : null; if (!task || !this.exists(task)) return;
    this.note('entry-add-open', { task });
    new LogForm(this, task, null, id => this.focusEntry(cm, id)).open();
  }
  focusEntry(cm: EditorView, id: string) {
    const go = (n: number) => {
      const st = this.sectionMarkers.state(cm), r = st?.ready ? SectionMarkers.regionOf(st.marks, id, cm.state.doc.length) : null;
      if (!r) { if (n < 20) window.setTimeout(() => go(n + 1), 50); else this.note('entry-focus', { id, found: false }); return; }
      const text = cm.state.doc.sliceString(r.from, r.to), at = r.from + text.replace(/\n+$/, '').length;
      cm.dispatch({ selection: { anchor: at }, scrollIntoView: true, effects: [foldSection.of({ id, fold: false }), foldSection.of({ id: LOG_ID, fold: false })] }); cm.focus();
      this.note('entry-focus', { id, found: true, at });
    };
    go(0);
  }
  // typing in a notebook editor: the read-only state of an entry in its other place follows (#326), once per burst
  private logRefreshT: number | null = null;
  scheduleLogRefresh() { if (this.logRefreshT !== null) return; this.logRefreshT = window.setTimeout(() => { this.logRefreshT = null; this.refreshLogs(); }, 0); }
  refreshLogs() { this.sectionMarkers?.refreshLogs(); this.readingSections?.redrawLogs(); }
  async refreshViews(id: string, t: string | null) {
    const f = this.fileOf(id); if (!f) return;
    for (let i = 0; i < 40 && t != null && this.titleOf(id) !== t; i++) await sleep(50);
    const leaves: WorkspaceLeaf[] = []; this.app.workspace.iterateAllLeaves(l => { if (l.view instanceof TitledView && l.view.file === f) leaves.push(l); });
    this.viewChanges++;
    try { for (const leaf of leaves) {
      try {
        const st = leaf.getViewState(), es = leaf.getEphemeralState(), active = this.app.workspace.getActiveViewOfType(TitledView)?.leaf === leaf;
        this.refreshing = true;
        try { await leaf.setViewState({ type: 'empty', state: {} }); } finally { setTimeout(() => { this.refreshing = false; }, 0); }
        await leaf.setViewState({ ...st, state: { ...st.state, pnRefresh: true } }, es);
        if (active) this.app.workspace.setActiveLeaf(leaf, { focus: false });
      } catch (e) { console.error(e); }
    } } finally { this.viewDone(); }
    this.redrawTitles(f);
  }
  // what draws a note's title outside its own tabs: the window title, other notes' Reading views and Live Preview links
  redrawTitles(f: TFile) {
    undocumented('U1', this.app.workspace).updateTitle?.();
    this.app.workspace.iterateAllLeaves(l => { const v = l.view; if (v instanceof MarkdownView && v.getMode() === 'preview' && v.file !== f) v.previewMode.rerender(true); });
    redrawLivePreviewTitles();
  }

  // ---------- drill-down memory with Back and Forward ----------
  leafId(leaf: WorkspaceLeaf) { if (!this.leafIds.has(leaf)) this.leafIds.set(leaf, this.nextLeafId++); return this.leafIds.get(leaf)!; }
  installNavTriggers() {
    const mark = (dir: 'back' | 'fwd', why: string) => { if (dir === 'back') this.backAt = Date.now(); else this.forwardAt = Date.now(); this.navWhy = why; };
    this.registerDomEvent(document, 'click', e => { const b = (e.target as Element).closest?.('.view-header-nav-buttons button, .view-header-nav-buttons .clickable-icon'); if (!b) return; const i = [...b.parentElement!.children].indexOf(b); if (i === 0) mark('back', 'header back arrow'); if (i === 1) mark('fwd', 'header forward arrow'); }, { capture: true });
    const keyNav = (where: string) => (e: KeyboardEvent) => { if (!e.altKey || e.shiftKey) return; if (e.key === 'ArrowLeft') mark('back', 'Alt+Left on ' + where); if (e.key === 'ArrowRight') mark('fwd', 'Alt+Right on ' + where); };
    this.registerDomEvent(window, 'keydown', keyNav('window'), { capture: true });
    this.registerDomEvent(document, 'keydown', keyNav('document'), { capture: true });
    this.registerDomEvent(document, 'mouseup', e => { if (e.button === 3) mark('back', 'mouse back button'); if (e.button === 4) mark('fwd', 'mouse forward button'); }, { capture: true });
  }
  // ---------- link previews close soon after the mouse leaves ----------
  // Obsidian waits about 300 ms, and keeps a preview that was clicked into open until a click elsewhere. Its preview
  // has no public way to close it: we call its own hide() (undocumented) and leave everything else to Obsidian. A
  // preview typed in is left to Obsidian (open until a click elsewhere). If hide() is missing, Obsidian's timing applies.
  installPreviewCloser() {
    let timer = 0, link: Element | null = null;
    const over = (el: EventTarget | null) => !!(el as Element | null)?.closest?.('.hover-popover, .internal-link');
    // the box spanning the link and its preview: crossing the gap between them, even diagonally, is not leaving
    const between = (e: MouseEvent) => { const ps = document.querySelectorAll('.hover-popover'); const p = ps[ps.length - 1]; if (!p || !link?.isConnected) return false; const a = link.getBoundingClientRect(), b = p.getBoundingClientRect(); return e.clientX >= Math.min(a.left, b.left) && e.clientX <= Math.max(a.right, b.right) && e.clientY >= Math.min(a.top, b.top) && e.clientY <= Math.max(a.bottom, b.bottom); };
    // a click inside turns a preview into an editor; only a preview a key was pressed in counts as being typed in
    const typed = new WeakSet<Element>();
    this.registerDomEvent(document, 'keydown', e => { const p = (e.target as Element | null)?.closest?.('.hover-popover'); if (p) typed.add(p); }, { capture: true });
    const typing = (pop: HoverPopover) => !!pop.hoverEl && typed.has(pop.hoverEl);
    // where an open preview is held (all public): the leaf, the view, Reading view, and the view's current mode
    const roots = () => { const out: HoverPopover[] = []; this.app.workspace.iterateAllLeaves(l => { const v = l.view as Partial<Pick<MarkdownView, 'previewMode' | 'currentMode'>> | undefined; for (const o of [l, l.view, v?.previewMode, v?.currentMode] as (Partial<HoverParent> | null | undefined)[]) { const h = o?.hoverPopover; if (h && !out.includes(h)) out.push(h); } }); return out; };
    const close = () => { timer = 0; for (const h of roots()) if (h.hoverEl?.isConnected && !typing(h)) undocumented('U16', h).hide?.(); };
    const onMove = (e: MouseEvent) => {
      const l = (e.target as Element | null)?.closest?.('.internal-link'); if (l && !l.closest('.hover-popover')) link = l;
      if (over(e.target) || between(e)) { if (timer) { window.clearTimeout(timer); timer = 0; } return; }
      if (!timer && document.querySelector('.hover-popover')) timer = window.setTimeout(close, PREVIEW_CLOSE_MS);
    };
    this.registerDomEvent(document, 'mousemove', onMove, { passive: true });
    this.registerDomEvent(document, 'mouseleave', () => { if (!timer && document.querySelector('.hover-popover')) timer = window.setTimeout(close, PREVIEW_CLOSE_MS); });
    this.register(() => window.clearTimeout(timer));
  }
  trackLeaves() {
    if (this.refreshing) return;
    let changed = false; const restored: string[] = [];
    const back = this.settings.restoreOnBack && (this.settings.restoreMode === 'pageJustLeft' || Date.now() - this.backAt < 1500);
    const fwd = this.settings.restoreOnBack && Date.now() - this.forwardAt < 1500;
    this.app.workspace.iterateRootLeaves(leaf => {
      const id = this.leafId(leaf), file = (leaf.view as MaybeFileView | undefined)?.file?.path || null, prev = this.leafFile.get(id);
      if (file === prev) return;
      changed = true; this.leafFile.set(id, file);
      const hist = this.history.get(id) || []; this.history.set(id, hist);
      const fw = this.forward.get(id) || []; this.forward.set(id, fw);
      let leaving: Leaving | null = null;
      if (prev) { const states: Record<string, string[]> = {}; for (const [k, v] of this.drill) if (k.startsWith(`${id}|${prev}|`)) { states[k] = v; this.drill.delete(k); } leaving = { path: prev, states }; for (const k of [...this.showDone.keys()]) if (k.startsWith(`${id}|${prev}|`)) this.showDone.delete(k); }
      let done = false;
      if (fwd && file) for (let i = fw.length - 1; i >= 0; i--) if (fw[i]!.path === file) { for (const [k, v] of Object.entries(fw[i]!.states)) this.drill.set(k, v); fw.splice(i); if (leaving) { hist.push(leaving); if (hist.length > 30) hist.shift(); } restored.push(`${id}|${file}|`); done = true; break; }
      if (!done && back && file) { const from = this.settings.restoreMode === 'pageJustLeft' ? Math.max(0, hist.length - 1) : 0; for (let i = hist.length - 1; i >= from; i--) if (hist[i]!.path === file) { for (const [k, v] of Object.entries(hist[i]!.states)) this.drill.set(k, v); const later = hist.splice(i).slice(1); fw.push(...(leaving ? [leaving] : []), ...later.reverse()); if (fw.length > 30) fw.splice(0, fw.length - 30); restored.push(`${id}|${file}|`); done = true; break; } }
      if (!done) { if (leaving) { hist.push(leaving); if (hist.length > 30) hist.shift(); } if (!fwd) fw.length = 0; }
    });
    if (changed) { this.backAt = 0; this.forwardAt = 0; }
    if (restored.length) this.updateLive(c => restored.some(p => c.stateKey?.()?.startsWith(p)));
  }

  // ---------- links to notes the database holds (phase 5; round 2, phase 4) ----------
  // Links Obsidian can open itself are left to it: `[[ID.pnote]]` (and `[[ID.pnote#…]]` to a note that has its file).
  // A closed note's file is then made empty by Obsidian in the managed folder (UP1) and filled by our view's setState
  // before anything reads it. Clicks on the links Obsidian would open wrongly are taken first (capture phase on the
  // document) and open the note through the plugin: `[[ID]]` (no extension: Obsidian would make an empty `ID.md`),
  // `[[ID.pnote#…]]` to a closed note (Obsidian drops the heading or block when it makes the file), a `.pnote` link with
  // another folder (Obsidian would make the file there), and every notebook link when UP1 is missing (#93). Our Live
  // Preview title widget is ours either way. A link with the cursor in it (Live Preview editing) is left to Obsidian
  // for a plain click.
  // Round 3, phase 4 (decision 9): where the note opens comes from Obsidian's public Keymap.isModEvent, as for its own
  // links (measured in 1.15.1, p4/probe/gestures.mjs: plain = this tab, Ctrl / middle = new tab, Ctrl+Alt = split,
  // Ctrl+Alt+Shift = window); in Source mode Obsidian follows a link only with a modifier and Ctrl alone keeps the tab,
  // so the catcher does the same there. It listens in every window: the main one and each popout (the public
  // 'window-open' event; popouts already open when the plugin starts are found through their tabs)
  installLinkOpener() {
    const handler = (e: MouseEvent) => {
      if (e.button !== 0 && e.button !== 1) return;
      const el = e.target as Element | null; if (!el?.closest) return;
      const pane = Keymap.isModEvent(e), hit = this.linkTargetAt(el, !!pane); if (!hit) return;
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      if (e.type === 'click' || e.type === 'auxclick') {
        const where: PaneType | boolean = hit.sourceMode && e.button === 0 && pane === 'tab' ? false : pane;
        this.note('link-open', { id: hit.id, how: e.type, sub: hit.sub, obsidian: hit.obsidian, pane, where, sourceMode: !!hit.sourceMode, popout: el.win !== window });
        void this.openLink(hit, where);
      }
    };
    const listened = this.linkDocs = new Set<Document>();
    const listen = (doc: Document) => { if (listened.has(doc)) return; listened.add(doc); for (const t of ['mousedown', 'click', 'auxclick'] as const) this.registerDomEvent(doc, t, handler, { capture: true }); };
    listen(document);
    this.registerEvent(this.app.workspace.on('window-open', (_w, win) => listen(win.document)));
    this.app.workspace.onLayoutReady(() => this.app.workspace.iterateAllLeaves(l => { listen(l.view.containerEl.doc); }));
  }
  // a notebook link: through Obsidian's own path when it opens it rightly, else through the plugin (the file written
  // first). Round 3, phase 4: the tab clicked in is made the active one first (the catcher stopped the click before
  // Obsidian's own handling could), so "this tab" and a new tab next to it are where Obsidian would put them
  async openLink(hit: LinkHit, where: PaneType | boolean) {
    if (hit.leaf && this.app.workspace.getMostRecentLeaf() !== hit.leaf) this.app.workspace.setActiveLeaf(hit.leaf, { focus: false });
    if (hit.obsidian) { await this.app.workspace.openLinkText(hit.raw, hit.source, where); return; }
    await this.workingCopies.open(hit.id, where, hit.sub ? { eState: { subpath: hit.sub } } : undefined);
  }
  // whether Obsidian's own opening of this link text reaches the note rightly (see installLinkOpener)
  obsidianOpens(raw: string, id: string) {
    const i = raw.indexOf('#'), path = i < 0 ? raw : raw.slice(0, i);
    if (!this.pnoteCreator || !new RegExp(`\\.${PNOTE}$`, 'i').test(path)) return false;
    if (path.includes('/') && path !== this.store.managedPath(id)) return false;
    return i < 0 || !!this.store.file(id);
  }
  // the notebook link a click on this element would open, when the plugin takes it; null: not a notebook link, or
  // one Obsidian opens itself. `mod`: the click has a modifier (Keymap.isModEvent; round 3, phase 4)
  linkTargetAt(el: Element, mod = false): LinkHit | null {
    let source = '', leaf: WorkspaceLeaf | null = null; this.app.workspace.iterateAllLeaves(l => { if (!leaf && l.view.containerEl.contains(el)) { leaf = l; source = (l.view as MaybeFileView).file?.path ?? ''; } });
    let sourceMode = false;
    const parse = (raw: string | null | undefined, src: string, always = false): LinkHit | null => {
      if (!raw) return null;
      const link = raw.split('|')[0]!, i = link.indexOf('#'), id = (i < 0 ? link : link.slice(0, i)).split('/').pop()!.replace(/\.(md|pnote)$/, '');
      if (!id || !this.workingCopies.inDatabase(id)) return null;
      const obsidian = this.obsidianOpens(link, id);
      return obsidian && !always ? null : { id, raw: link, sub: i < 0 ? null : link.slice(i), source: src, obsidian, leaf, sourceMode };
    };
    const w = el.closest<HTMLElement>('.pn-lp-title');
    if (w) { const ed = w.closest<HTMLElement>('.cm-editor'), v = ed ? EditorView.findFromDOM(ed) : null; return parse(w.dataset.pnTarget, v?.state.field(editorInfoField, false)?.file?.path ?? source, true); }
    // (also the plugin's own lists drawn in a note: their onclick would run, but so would Obsidian's link handling after
    // it; and the properties' links, in Live Preview too)
    const a = el.closest('a.internal-link, .metadata-container .internal-link'); if (a) return a.closest('.markdown-preview-view, .markdown-rendered, .metadata-container') ? parse(a.getAttribute('data-href'), source) : null;
    const lp = el.closest('.cm-hmd-internal-link'), ed = lp?.closest<HTMLElement>('.cm-editor');
    if (!lp || !ed) return null;
    // Source mode (round 3, phase 4): a plain click there places the cursor; only a click with a modifier follows a link
    sourceMode = !ed.closest('.is-live-preview'); if (sourceMode && !mod) return null;
    const view = EditorView.findFromDOM(ed); if (!view) return null;
    const pos = view.posAtDOM(lp), line = view.state.doc.lineAt(pos), sel = view.state.selection.main;
    for (const m of line.text.matchAll(/\[\[([^\]|\n]+)(?:\|[^\]\n]*)?\]\]/g)) {
      const s0 = line.from + m.index, e0 = s0 + m[0].length; if (pos < s0 || pos > e0) continue;
      if (!mod && !sourceMode && sel.from <= e0 && sel.to >= s0) return null; // the cursor is in it: a plain click edits, left to Obsidian
      return parse(m[1], view.state.field(editorInfoField, false)?.file?.path ?? source);
    }
    return null;
  }

  // ---------- Reading view: bare links show the title ----------
  // Round 4, phase 2: a notebook note's section headers (not in its text) drawn before the block each section starts in,
  // from the marks the plugin keeps for that text (the working copy's: the database's names, or ones changed through our
  // UI and not committed yet). Round 4, phase 4: no "+ Add progress note" under a Log header any more (a task's log
  // entries are objects, drawn in its drawn block with that button). Round 5, phase 1: the drawn block at the top.
  // Round 5, phase 2: the headers, frames and folding by views/ReadingSections (every block of the rendering redrawn)
  postProcess(el: HTMLElement, ctx: MarkdownPostProcessorContext) {
    for (const a of el.querySelectorAll<HTMLElement>('a.internal-link[data-href]')) this.titleLink(a);
    const id = ctx.sourcePath.split('/').pop()!.replace(/\.(md|pnote)$/, '');
    if (ctx.sourcePath.endsWith('.pnote') && this.workingCopies?.sectioned(ctx.sourcePath)) this.readingSections.add(el, ctx);
    this.drawPageTop(el, ctx, id);
  }
  // ---------- the whole page (round 5, phase 1; decisions 1, 2; #319-321) ----------
  // the note whose page the plugin draws for a file: a notebook note (a .pnote of a type the plugin draws), else null
  pageOf(path: string): string | null {
    if (!path.endsWith('.' + PNOTE) || !this.store) return null;
    const id = path.split('/').pop()!.slice(0, -(PNOTE.length + 1)); return this.nameOf(id) ? id : null;
  }
  // the drawn block (views/Dashboard's parts, the same as round 4's pn-view block drew), loaded into an element of its own
  drawTop(id: string, path: string, doc: Document = activeDocument) {
    const el = doc.createElement('div'); el.className = 'pn-page-top markdown-rendered'; el.dataset.id = id;
    const b = new Block(this, el, path, 'view'); b.load();
    return { el, unload: () => b.unload() };
  }
  // Reading view: the drawn block in the property block's own element, after it (Obsidian renders the note's properties
  // as the first block of the text; its element is re-rendered only when the properties change), so the block sits
  // where the editor draws it, below the properties, whatever the text below does; a note with no property block gets
  // it before its first block. One per rendering of the note (ctx.docId): a block drawn again replaces the one before.
  // Drawn after the section headers, before any of them in the same element
  drawPageTop(el: HTMLElement, ctx: MarkdownPostProcessorContext, id: string) {
    const path = ctx.sourcePath; if (this.pageOf(path) !== id) return;
    const info = ctx.getSectionInfo(el); if (!info) return;
    const fm = frontMatterText(info.text), fmLines = fm ? fm.split('\n').length - (fm.endsWith('\n') ? 1 : 0) : 0;
    let first: boolean;
    if (fmLines) first = info.lineStart === 0;
    else { const lines = info.text.split('\n'); let k = 0; while (k < lines.length && !lines[k]!.trim()) k++; first = info.lineStart <= k; }
    if (!first) return;
    const top = createDiv({ cls: 'pn-page-top' }); top.dataset.id = id;
    if (fmLines) el.insertBefore(top, el.querySelector(':scope > .pn-sec-rv, :scope > .pn-sec-end-rv')); else el.prepend(top);
    const b = new Block(this, top, path, 'view'); ctx.addChild(b);
    const old = this.readingTops.get(ctx.docId); if (old && old !== b) { old.unload(); old.containerEl.remove(); }
    this.readingTops.set(ctx.docId, b); b.register(() => { if (this.readingTops.get(ctx.docId) === b) this.readingTops.delete(ctx.docId); });
    this.note('page-top', { id, mode: 'reading', at: fmLines ? 'properties' : 'first-block', lines: [info.lineStart, info.lineEnd] });
  }
  // §4a U14: Obsidian draws a bare [[ID]] as the ID (and [[ID#Heading]] as "ID > Heading"); those words become the
  // title. Words typed by hand ([[ID|this task]]) are left as written.
  // Round 4, phase 3 (decision 12): a section link (`#^<section ID>`) draws the section's name now; a section that is not
  // there draws as a broken link (pn-link-broken: Obsidian's unresolved-link colours; not pn-held), with the words
  // "section not found"
  titleLink(a: HTMLElement) {
    const href = a.getAttribute('data-href') || '', i = href.indexOf('#'), path = i < 0 ? href : href.slice(0, i), sub = i < 0 ? '' : href.slice(i + 1);
    const words = (a.textContent || '').trim(), target = path.split('/').pop()!.replace(new RegExp(`\\.${PNOTE}$`), '');
    // a note with no file (phase 5) is still a note: Obsidian marks the link unresolved; pn-held draws it as a link and keeps
    // it clickable (the broken-link setting's plain style leaves it alone)
    const held = this.workingCopies.inDatabase(target), w = held && sub ? this.linkWords(target, '#' + sub) : null;
    a.toggleClass('pn-held', held && !w?.broken); a.toggleClass('pn-link-broken', !!w?.broken);
    if (words !== href && words !== path && !(sub && words === `${path} > ${sub}`)) return;
    const t = this.titleOf(target); if (t === target) return;
    a.setText(w ? w.text : sub ? `${t} › ${sub}` : t);
  }
  // a link picked in Obsidian's own [[ list by an ALIAS gets the title as its words (setting)
  aliasPickListener() {
    return EditorView.updateListener.of(u => {
      if (!u.docChanged || this.settings.aliasPickObsidian) return;
      const fixes: { from: number; to: number; insert: string }[] = [];
      for (const tr of u.transactions) {
        if (!(tr.annotation(EditorTransaction.userEvent) || '').startsWith('input.autocomplete')) continue;
        tr.changes.iterChanges((fa, ta, fb, tb, ins) => {
          if (!ins.length) return;
          const line = u.state.doc.lineAt(Math.min(fb, u.state.doc.length));
          for (const m of line.text.matchAll(/\[\[([^\]|#\n]+)(#[^\]|\n]*)?\|([^\]\n]+)\]\]/g)) {
            const s0 = line.from + m.index, e0 = s0 + m[0].length; if (e0 < fb || s0 > tb) continue;
            const id = m[1]!.split('/').pop()!, fm = this.frontMatter(id), title = this.text(id, 'title'); if (title == null || this.bad(id, 'aliases')) continue;
            const words = m[3]!, al = toArray(fm.aliases).map(String);
            if (words === title || !al.includes(words) || title.includes(']]')) continue;
            const ws = s0 + m[0].lastIndexOf('|' + words + ']]') + 1; fixes.push({ from: ws, to: ws + words.length, insert: title });
          }
        });
      }
      if (fixes.length) setTimeout(() => u.view.dispatch({ changes: fixes }), 0);
    });
  }

  // ---------- the Navigator's state, Home at start ----------
  async openHomeAtStart() {
    const h = this.fileOf(this.page('home')); if (!h) return;
    // a tab not shown yet since the start (deferred) has no view file: found by its state's file (round 2, phase 6)
    // round 3, phase 5: popout windows too (iterateRootLeaves is the main area only: a popout's Home was not found and
    // each start opened one more Home there); sidebars are not where Home is shown
    const ws = this.app.workspace, side = (l: WorkspaceLeaf) => { const r = l.getRoot(); return r === ws.leftSplit || r === ws.rightSplit; };
    let shown = null as WorkspaceLeaf | null; ws.iterateAllLeaves(l => { if (!shown && !side(l) && ((l.view as MaybeFileView | undefined)?.file === h || (l.getViewState().state as { file?: unknown } | undefined)?.file === h.path)) shown = l; });
    if (shown) { this.app.workspace.setActiveLeaf(shown, { focus: true }); return; }
    const cur = this.app.workspace.getMostRecentLeaf();
    await this.openIn(cur && !(cur.view as MaybeFileView | undefined)?.file ? cur : this.app.workspace.getLeaf('tab'), h);
  }
  async ensurePanel(reveal = false) {
    let leaf = this.app.workspace.getLeavesOfType(PANEL)[0];
    if (!leaf) { leaf = this.app.workspace.getLeftLeaf(false)!; await leaf.setViewState({ type: PANEL, active: false }); reveal = true; }
    if (reveal) await this.app.workspace.revealLeaf(leaf);
    return leaf;
  }
  renderPanels() { if (this._panelRaf || !this.panels.size) return; this._panelRaf = window.requestAnimationFrame(() => { this._panelRaf = null; for (const p of this.panels) { try { p.render(); } catch (e) { console.error(e); } } }); }
  async loadPanelState() {
    const ad = this.app.vault.adapter;
    try { this.pins = JSON.parse(await ad.read(`${STATE_DIR}/pins.json`)); } catch { this.pins = []; }
    try { this.expanded = new Map(JSON.parse(await ad.read(`${STATE_DIR}/panel-${this.device}.json`)).open.map((k: string) => [k, true])); } catch { this.expanded = new Map(); }
    this.renderPanels();
  }
  savePins() { return this.writeState('pins.json', this.pins); }
  saveExpanded() { clearTimeout(this._expT); this._expT = setTimeout(() => this.writeState(`panel-${this.device}.json`, { open: [...this.expanded].filter(([k, v]) => v && !this.autoOpen.has(k)).map(([k]) => k) }), 400); }
  async togglePin(id: string) { const on = this.pins.includes(id); this.pins = on ? this.pins.filter(p => p !== id) : [...this.pins, id]; await this.savePins(); this.renderPanels(); }
  saveNav() { clearTimeout(this._navT); this._navT = setTimeout(() => this.writeState(`nav-${this.device}.json`, this.nav), 500); }
  typeLabelOf(id: string) { const n = this.nameOf(id); return n === 'Task' && this.parentOf(id) ? 'subtask' : TYPE_LABEL[n as string] || ''; }
  // what is one up from a note: a subtask's parent task; a task's projects and areas; a project's areas; a
  // meeting's or a knowledge item's projects and areas. Areas and people are at the top
  upsOf(id: string): string[] {
    const n = this.nameOf(id);
    if (n === 'Task') { const p = this.parentOf(id); return p ? [p] : this.containersOf(id); }
    if (n === 'Project') return this.areasOf(id).filter(a => this.exists(a));
    if (n === 'Meeting' || (KNOWLEDGE as readonly unknown[]).includes(n)) return this.ownParentsOf(id);
    return [];
  }
  // several parents: the one you came through; else the one you last came through (per item, per device); else none
  pickUp(id: string, via?: string | null): string | null {
    const ups = this.upsOf(id); if (ups.length === 1) return ups[0]!;
    if (via && ups.includes(via)) return via;
    const c = this.nav.came[id]; return c && ups.includes(c) ? c : null;
  }
  // Current: one up from the note, itself when it is at the top or its parent is not known
  upOf(id: string, via?: string | null) { return this.pickUp(id, via) || id; }
  // the hierarchy a note is in, for Recent: its smallest container (the project; the area for routine work)
  hierOf(id: string): string {
    const n = this.nameOf(id);
    if (n === 'Task') { const a = this.ancestors(id), top = a.length ? a[a.length - 1]! : id; return this.pickUp(top) || top; }
    if (n === 'Meeting' || (KNOWLEDGE as readonly unknown[]).includes(n)) return this.pickUp(id) || id;
    return id;
  }
  // a note of ours was opened: Current moves one up from it, the note left goes to Recent when it was in another
  // hierarchy. Opening a view (or any other note) changes nothing
  onOpenNav(f: TFile | null) {
    // round 4, phase 4: a log entry is not in the Navigator (UNLISTED): opening one changes nothing, as a view
    const id = f?.basename; if (!id || !this.listed(id)) return;
    const nav = this.nav, prev = nav.last && this.exists(nav.last) && this.nameOf(nav.last) ? nav.last : null;
    if (prev === id) return;
    const ups = this.upsOf(id);
    // came through: the note you were on, or the Current you picked it from (moving between siblings)
    const via = prev && ups.includes(prev) ? prev : nav.current && ups.includes(nav.current) ? nav.current : null;
    if (via && ups.length > 1) nav.came[id] = via;
    if (prev) { const h = this.hierOf(prev); if (h !== this.hierOf(id)) nav.recent = [{ id: prev, h }, ...nav.recent.filter(r => r.h !== h && r.id !== prev)].slice(0, 30); }
    const was = nav.current && this.exists(nav.current) ? this.nameOf(nav.current) : null;
    nav.current = this.upOf(id, via); nav.last = id;
    // groups stay open moving between the same kind of Current; a change of kind closes them
    if (was !== this.nameOf(nav.current)) nav.groups = {};
    this.note('nav', { id, current: nav.current, via });
    this.saveNav();
  }
}
Object.assign(ProjectNotebook.prototype, SharedModel, TitlesModel, PropertiesModel, TaskModel, ProjectModel, AreaModel, MeetingModel, PersonModel, MentionsModel, IWorkItemModel, IProjectModel, IContainerModel, IKnowledgeModel, IArchivableModel, ArchiveModel, OrderingModel, YouModel, TransactionsModel, UndoModel);
export default ProjectNotebook;
