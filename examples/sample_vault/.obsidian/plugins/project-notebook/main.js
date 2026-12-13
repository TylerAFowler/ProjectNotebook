/* Project Notebook: bundled by esbuild from the TypeScript source in src/.
 * Copyright 2026 Tyler Fowler. Licensed under the Apache License, Version 2.0.
 * https://github.com/TylerAFowler/ProjectNotebook */
"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/ProjectNotebook.ts
var ProjectNotebook_exports = {};
__export(ProjectNotebook_exports, {
  default: () => ProjectNotebook_default
});
module.exports = __toCommonJS(ProjectNotebook_exports);
var import_obsidian50 = require("obsidian");
var nodePath3 = __toESM(require("path"));
var import_state7 = require("@codemirror/state");
var import_view6 = require("@codemirror/view");

// src/components/NavigatorPanel.ts
var import_obsidian3 = require("obsidian");

// src/shared/constants.ts
var VIEW = "project-notebook-note";
var PANEL = "project-notebook-panel";
var PREVIEW_CLOSE_MS = 100;
var STATE_DIR = ".project-notebook";
var PNOTE = "pnote";
var MANAGED = "project-notebook";
var PNVIEW = "pnview";
var PAGE_VIEW = "project-notebook-page";
var EXCLUDED_ENTRY = `${MANAGED}/`;
var TESTED_UP_TO = "1.15.1";
var HANGING = { "E-task-has-home": "Task", "E-project-in-area": "Project", "E-knowledge-has-home": "Note", "E-meeting-has-home": "Meeting", "E-series-has-home": "RecurringMeeting", "E-issue-has-home": "Issue", "E-requirement-has-home": "Requirement" };
var HANGING_LABEL = { "E-task-has-home": "Tasks", "E-project-in-area": "Projects", "E-knowledge-has-home": "Knowledge", "E-meeting-has-home": "Meetings", "E-series-has-home": "Series", "E-issue-has-home": "Issues", "E-requirement-has-home": "Requirements" };
var PRIORITIES = ["", "high", "medium", "low"];
var PAGES = [
  { key: "home", file: "Home.pnview", title: "Home", type: "page" },
  { key: "warnings", file: "Warnings.pnview", title: "Warnings", type: "page" },
  { key: "projects", file: "Projects.pnview", title: "Projects", type: "page" },
  { key: "meetings", file: "Meetings.pnview", title: "Meetings", type: "page" },
  { key: "people", file: "People.pnview", title: "People", type: "page" },
  { key: "knowledge", file: "Knowledge.pnview", title: "Knowledge", type: "page" },
  { key: "archive", file: "Archive.md", title: "Archive", type: "archive" }
];
var BUILT = ["Task", "Project", "Area", "Meeting", "Person", "Note", "Runbook", "WriteUp", "FilePath", "WebLink"];
var IN_DATABASE = ["Task", "Project", "Area", "Person", "LogEntry"];
var UNLISTED = ["LogEntry"];
var NOT_IN_PROTOTYPE = "not in this prototype.";
var KNOWLEDGE = ["Note", "Runbook", "WriteUp", "FilePath", "WebLink"];
var KNOWLEDGE_LABEL = { Note: "Note", Runbook: "Runbook", WriteUp: "Write-up", FilePath: "File path", WebLink: "Web link" };
var TYPE_LABEL = { Task: "task", Project: "project", Area: "area", Meeting: "meeting", Person: "person", LogEntry: "log entry", ...Object.fromEntries(KNOWLEDGE.map((k) => [k, KNOWLEDGE_LABEL[k].toLowerCase()])) };
var RELATIONSHIP_LABEL = { Attendance: "attendance at", KnowledgeFor: "knowledge related to", KnowledgeIn: "knowledge of", ProjectRelatedTo: "related area of", MeetingIn: "meeting of", NextAction: "next action of", NotifyWhenDone: "tell them about", ProjectInArea: "area of", ProjectPerson: "involved in", RelatedTo: "related to", SubtaskOf: "subtask of", TaskFromMeeting: "action item from", TaskIn: "task in", TaskOwner: "owner of" };
var LAST = "\uFFFF";
var NOT_REMOVED = `${STATE_DIR}/not-removed`;

// src/shared/dates.ts
var import_obsidian = require("obsidian");
var moment = import_obsidian.moment;
var today = () => moment().format("YYYY-MM-DD");
var nowStamp = () => moment().format("YYYY-MM-DDTHH:mm:ss");
function parsePast(s) {
  s = (s || "").trim().toLowerCase();
  const now = moment().startOf("day");
  let m;
  if (!s || s === "today") return now;
  if (s === "yesterday") return now.clone().subtract(1, "day");
  if (s === "tomorrow") return now.clone().add(1, "day");
  if (m = s.match(/^(\d+)\s*days?\s*ago$/)) return now.clone().subtract(Number(m[1]), "days");
  const wd = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  if ((m = s.match(/^(?:last\s+)?([a-z]{3})[a-z]*$/)) && wd.includes(m[1])) {
    const d2 = now.clone();
    while (d2.day() !== wd.indexOf(m[1])) d2.subtract(1, "day");
    return d2;
  }
  const d = moment(s, ["YYYY-MM-DD", "M/D/YYYY", "M/D", "D MMM", "D MMM YYYY", "MMM D", "MMM D YYYY"], true);
  return d.isValid() ? d : null;
}
function parseDue(s) {
  s = (s || "").trim().toLowerCase();
  if (!s) return { empty: true };
  const now = moment().startOf("day");
  let m;
  if (s === "today" || s === "t") return { date: now };
  if (s === "tomorrow" || s === "tm") return { date: now.clone().add(1, "day") };
  if (s === "next week") return { date: now.clone().add(1, "week").startOf("isoWeek") };
  if (m = s.match(/^(?:in\s+)?(\d+)\s*(d|days?|w|weeks?)$/)) return { date: now.clone().add(Number(m[1]), m[2][0] === "w" ? "weeks" : "days") };
  const wd = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  if ((m = s.match(/^(next\s+)?([a-z]{3})[a-z]*$/)) && wd.includes(m[2])) {
    const d2 = now.clone().add(1, "day");
    while (d2.day() !== wd.indexOf(m[2])) d2.add(1, "day");
    if (m[1]) d2.add(1, "week");
    return { date: d2 };
  }
  let d = moment(s, ["YYYY-MM-DD", "M/D/YYYY", "D MMM YYYY", "MMM D YYYY"], true);
  if (!d.isValid()) {
    d = moment(s, ["M/D", "D MMM", "MMM D"], true);
    if (d.isValid() && d.isBefore(now)) d.add(1, "year");
  }
  return d.isValid() ? { date: d } : { bad: true };
}
function parseWhen(s) {
  const t = (s || "").trim().toLowerCase();
  if (!t) return { date: moment().startOf("day") };
  if (t === "yesterday" || /\bago$/.test(t)) {
    const d = parsePast(t);
    return d ? { date: d } : { bad: true };
  }
  return parseDue(t);
}

// src/shared/util.ts
var import_obsidian2 = require("obsidian");
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
var escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
var toArray = (v) => Array.isArray(v) ? v : v === void 0 || v === null || v === "" ? [] : [v];
var idOfPath = (path) => path.split("/").pop().replace(/\.(md|pnote|pnview)$/, "");
var plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
var capitalize = (s) => s ? s[0].toUpperCase() + s.slice(1) : s;
var normalizeText = (s) => (s ?? "").toLowerCase().replace(/\s+/g, " ").trim();
var keysOf = (o) => Object.keys(o);
var entriesOf = (o) => Object.entries(o);
function iconOr(...names) {
  try {
    const ids = new Set((0, import_obsidian2.getIconIds)());
    return names.find((n) => ids.has(n) || ids.has("lucide-" + n)) || names[names.length - 1];
  } catch {
    return names[0];
  }
}

// src/views/draw.ts
function nearView(el) {
  if (!el.isConnected) return false;
  const r = el.getBoundingClientRect(), h = el.ownerDocument.defaultView?.innerHeight || 0;
  return r.height > 0 && r.bottom > -400 && r.top < h + 400;
}
function linkTo(plugin, parent, id, text, cls = "") {
  if (!id || !plugin.exists(id)) {
    const inT = id && plugin.trash.has(id), s = parent.createSpan({ cls: "pn-plain " + cls, text: `${text || plugin.trashTitle(id) || id || "?"}${inT ? " (deleted)" : ""}` });
    if (inT) {
      const b = s.createEl("a", { cls: "pn-restore", text: " Restore" });
      b.onclick = (e) => {
        e.preventDefault();
        plugin.restoreId(id);
      };
    }
    return s;
  }
  const err = plugin.hasError(id);
  const a = parent.createEl("a", { cls: "internal-link " + cls + (err ? " pn-bad" : "") + (plugin.workingCopies.inDatabase(id) ? " pn-held" : ""), text: text ?? plugin.label(id), attr: { "data-href": id } });
  a.onclick = (e) => {
    e.preventDefault();
    plugin.openId(id, e.ctrlKey || e.metaKey);
  };
  if (err) parent.createSpan({ cls: "pn-badval", text: " \u26A0 (property error)" });
  else if (plugin.workingCopies.isBlocked(id)) parent.createSpan({ cls: "pn-badval pn-wc-mark", text: " \u26A0 (not saved)" });
  if (DRAW.arch === false && plugin.nameOf(id) && plugin.archived(id)) parent.createSpan({ cls: "pn-sub pn-archlabel", text: " (archived)" });
  return a;
}
var DRAW = { arch: null };
function linksTo(plugin, parent, ids, empty = "\u2014") {
  if (!ids.length) {
    parent.appendText(empty);
    return;
  }
  ids.forEach((id, i) => {
    if (i) parent.appendText(", ");
    linkTo(plugin, parent, id);
  });
}
var formatDate = (d) => d ? moment(d).format("ddd D MMM YYYY") : "";
var shortDate = (d) => d ? moment(d).format("D MMM") : "";
function drawBadValue(parent, shown2) {
  return parent.createSpan({ cls: "pn-badval", text: `\u26A0 ${shown2}` });
}
var readValue = (plugin, id, k, fmt = (s) => s) => plugin.bad(id, k) ? [plugin.shown(id, k), true] : fmt(plugin.text(id, k) || "");
function drawValue(parent, v) {
  if (Array.isArray(v)) drawBadValue(parent, v[0]);
  else parent.appendText(v);
}
function addButton(parent, text, fn, cls = "") {
  const b = parent.createEl("button", { text, cls });
  b.onclick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    fn(e);
  };
  return b;
}
function drawTable(plugin, el, cols, rows, part) {
  const tb = el.createEl("table", { cls: "pn-ntable" });
  const hr = tb.createEl("thead").createEl("tr");
  for (const c of cols) hr.createEl("th", { text: c });
  const bd = tb.createEl("tbody");
  for (const r of rows) {
    const tr = bd.createEl("tr");
    if (r.id) {
      tr.dataset.id = r.id;
      part?.shown.add(r.id);
    }
    if (r.cls) tr.addClass(r.cls);
    for (const c of r.cells) {
      const td = tr.createEl("td");
      if (Array.isArray(c)) drawBadValue(td, c[0]);
      else if (c && typeof c === "object" && "button" in c && c.button) addButton(td, c.button, c.action, "pn-tbtn");
      else if (c && typeof c === "object") linkTo(plugin, td, c.id, c.text);
      else td.setText(c ?? "");
    }
  }
  return tb;
}
function archiveSplit(block, key, ids) {
  const plugin = block.plugin, arch = block.pageArchived(), show = !!block.showOther.get(key), same = ids.filter((x) => !plugin.nameOf(x) || plugin.archived(x) === arch);
  return { ids: show ? ids : same, hidden: ids.length - same.length, show };
}
function archiveSwitch(block, key, el, a) {
  if (!a.hidden) return;
  const lab = el.createDiv().createEl("label", { cls: "pn-donesw pn-archsw" }), cb = lab.createEl("input", { type: "checkbox" });
  cb.checked = a.show;
  lab.appendText(` ${block.pageArchived() ? "Show active" : "Show archived"} (${a.hidden})`);
  cb.onchange = () => {
    block.showOther.set(key, cb.checked);
    block.update(true);
  };
}
function emptyHint(plugin, el, text, label, fn) {
  const d = el.createDiv({ cls: "pn-empty" });
  d.appendText(text + " ");
  if (label) {
    const a = d.createEl("a", { text: label });
    a.onclick = (e) => {
      e.preventDefault();
      fn();
    };
  }
  return d;
}
function meetingGroups(plugin, ms, now) {
  const k = (m) => plugin.dateKey(m);
  return { up: ms.filter((m) => k(m) !== LAST && k(m) >= now).reverse(), past: ms.filter((m) => k(m) < now), bad: ms.filter((m) => k(m) === LAST) };
}
function projectRow(plugin, p, area, related) {
  const open = plugin.tasks().filter((t) => plugin.containersOf(t).includes(p) && !plugin.isDone(t)), due = open.map((t) => plugin.text(t, "due") || "").filter(Boolean).sort()[0], na = plugin.nextAction(p);
  const cells = [{ id: p }, plugin.areasOf(p).filter((a) => a !== area).map((a) => plugin.titleOf(a)).join(", "), na ? { id: na.id } : "", String(open.length || ""), due ? shortDate(due) + (due < today() ? " (overdue)" : "") : ""];
  if (area) cells.splice(1, 0, related ? "related" : "in this area");
  return { id: p, cells, cls: plugin.archived(p) ? "is-archived" : "" };
}
function drawPropErrors(plugin, id, es, el) {
  for (const e of es) {
    const d = el.createDiv({ cls: "pn-properr" });
    d.createEl("strong", { text: "Property error: " });
    d.appendText(e.text);
    propErrorButtons(plugin, id, e, d.createDiv({ cls: "pn-btnrow" }));
  }
}
function propErrorButtons(plugin, id, e, el) {
  addButton(el, "Open at line", () => plugin.openAtLine(id, e.prop), "pn-tbtn");
  addButton(el, "Copy for help", () => plugin.copyForHelp(id), "pn-tbtn");
  if (e.conv && e.prop) {
    const c = e.conv, k = e.prop;
    addButton(el, c.label, () => plugin.convertProp(id, k, c.value), "pn-tbtn mod-cta");
  }
}

// src/components/NavigatorPanel.ts
var TOP_SECTIONS = [["projects", "Projects", ["briefcase", "folder"]], ["meetings", "Meetings", ["calendar"]], ["people", "People", ["users", "user"]], ["knowledge", "Knowledge", ["library", "book"]], ["warnings", "Warnings", ["alert-circle", "inbox"]], ["archive", "Archive", ["archive", "box"]]];
var MEETINGS_IN_PANEL = 10;
var CURRENT_GROUPS = { Area: [["projects", "Projects"], ["routine", "Routine work"], ["meetings", "Meetings"], ["knowledge", "Knowledge"]], Project: [["tasks", "Tasks"], ["meetings", "Meetings"], ["knowledge", "Knowledge"], ["people", "People"]] };
var NavigatorPanel = class extends import_obsidian3.ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.lastActive = void 0;
    this.context = {};
  }
  getViewType() {
    return PANEL;
  }
  getDisplayText() {
    return "Project Notebook";
  }
  getIcon() {
    return iconOr("book-open", "folder");
  }
  async onOpen() {
    this.plugin.panels.add(this);
    this.contentEl.addClass("pn-panel");
    this.render();
  }
  async onClose() {
    this.plugin.panels.delete(this);
  }
  node(id) {
    const plugin = this.plugin, n = plugin.nameOf(id);
    return { key: id, id, label: plugin.isYou(id) ? `${plugin.titleOf(id)} (You)` : plugin.titleOf(id), done: n === "Task" && plugin.isDone(id), hasError: plugin.hasError(id), subtitle: n === "Meeting" && plugin.text(id, "date") ? shortDate(plugin.text(id, "date")) : KNOWLEDGE.includes(n) ? KNOWLEDGE_LABEL[n] : "" };
  }
  group(kind, host, label, n) {
    return { key: `g:${kind}:${host}`, group: kind, host, label, count: n };
  }
  // things in the same state as `arch` (archived or not): the tree never mixes the two
  same(ids, arch = false) {
    return ids.filter((x) => this.plugin.archived(x) === arch);
  }
  topTasks(list, host, force, arch = false) {
    const plugin = this.plugin;
    if (list === "home") return this.same(plugin.topTasksOf(host), arch).filter((t) => !plugin.isDone(t) || force?.has(t));
    const inl = plugin.tasks().filter((t) => plugin.inList(t, list, host) && !plugin.archived(t) && (!plugin.isDone(t) || force?.has(t))), set = new Set(inl);
    return plugin.sortList(inl.filter((t) => {
      const p = plugin.parentOf(t);
      return !(p && set.has(p));
    }), false);
  }
  kids(node, force) {
    const plugin = this.plugin, fn = (id2) => this.node(id2);
    if (node.top) return this.topKids(node.top, force);
    if (node.current) return this.currentKids(node.id, force);
    if (node.group === "cur") return node.ids.map(fn);
    if (node.group === "routine") return this.topTasks("home", node.host, force).map(fn);
    if (node.group === "meetings") return this.same(plugin.meetingsOf(node.host)).map(fn);
    if (node.group === "knowledge") return this.same(plugin.knowledgeOf(node.host).items).map(fn);
    if (node.group === "archType") return node.ids.map(fn);
    if (node.group === "warnings") return node.ids.map(fn);
    const id = node.id;
    if (!id || node.noKids) return [];
    const n = plugin.nameOf(id), arch = plugin.archived(id);
    const kn = () => {
      const c = this.same(plugin.knowledgeOf(id).items, arch).length;
      return c || force?.has(`g:knowledge:${id}`) ? [this.group("knowledge", id, "Knowledge", c)] : [];
    };
    if (n === "Area") {
      const out = this.same(plugin.projectsIn(id, true), arch).map(fn);
      const r = this.topTasks("home", id, force, arch).length;
      if (r || force?.has(`g:routine:${id}`)) out.push(this.group("routine", id, "Routine work", r));
      const m = this.same(plugin.meetingsOf(id), arch).length;
      if (m) out.push(this.group("meetings", id, "Meetings", m));
      return [...out, ...kn()];
    }
    if (n === "Project") {
      const out = this.topTasks("home", id, force, arch).map(fn);
      const m = this.same(plugin.meetingsOf(id), arch).length;
      if (m) out.push(this.group("meetings", id, "Meetings", m));
      return [...out, ...kn()];
    }
    if (n === "Task") return plugin.children(id).filter((k) => !plugin.isDone(k) || force?.has(k)).map(fn);
    if (n === "Meeting") return this.topTasks("meeting", id, force).map(fn);
    if (n === "Person") return this.topTasks("personOwns", id, force).map(fn);
    return [];
  }
  // Current's content: an area's or a project's four groups (empty ones greyed with 0); a task's subtasks; anything
  // else, its own children. Related items are not shown
  currentKids(id, force) {
    const plugin = this.plugin, n = plugin.nameOf(id), arch = plugin.archived(id), groups = CURRENT_GROUPS[n];
    if (!groups) return this.kids({ id }, force);
    const ids = (kind) => {
      if (kind === "projects") return this.same(plugin.projectsIn(id, true), arch);
      if (kind === "routine" || kind === "tasks") return this.topTasks("home", id, force, arch);
      if (kind === "meetings") return this.same(plugin.meetingsOf(id), arch);
      if (kind === "knowledge") return this.same(plugin.knowledgeOf(id).items, arch);
      if (kind === "people") return plugin.store.targets("ProjectPerson", id).filter((p) => plugin.exists(p));
      return [];
    };
    return groups.map(([kind, label]) => {
      const l = ids(kind);
      return { key: `g:cur:${kind}`, group: "cur", kind, ids: l, label, count: l.length, empty: !l.length };
    });
  }
  topKids(top, force) {
    const plugin = this.plugin, fn = (id) => this.node(id);
    if (top === "recent") return this.recentNodes();
    if (top === "projects") return plugin.containers(["Project"]).map(fn);
    if (top === "people") return plugin.people().map(fn);
    if (top === "warnings") {
      const out = [], seen = /* @__PURE__ */ new Set();
      for (const s of plugin.rules.warnings()) {
        const ids = s.ids.filter((x) => !seen.has(x));
        ids.forEach((x) => seen.add(x));
        if (ids.length) out.push({ key: `g:att:${s.rule}`, group: "warnings", ids: plugin.byTitle(ids), label: s.label, count: ids.length });
      }
      return out;
    }
    if (top === "archive") {
      const by = {};
      for (const x of plugin.store.sources("ArchivedIn", "Archive")) {
        const n = plugin.nameOf(x);
        (by[n] = by[n] || []).push(x);
      }
      return Object.entries(by).map(([n, ids]) => ({ key: `g:arch:${n}`, group: "archType", ids: plugin.byTitle(ids), label: n === "Person" ? "People" : capitalize(TYPE_LABEL[n]) + "s", count: ids.length }));
    }
    if (top === "meetings") {
      const d = (m) => plugin.dateKey(m), now = today(), all = plugin.ofName("Meeting");
      const list = [...all.filter((m) => d(m) >= now && d(m) !== LAST).sort((a, b) => d(a).localeCompare(d(b))), ...all.filter((m) => d(m) < now).sort((a, b) => d(b).localeCompare(d(a))), ...all.filter((m) => d(m) === LAST)];
      const shown2 = list.slice(0, MEETINGS_IN_PANEL).map(fn);
      if (list.length > MEETINGS_IN_PANEL) shown2.push({ key: "g:more", label: `All ${list.length} meetings\u2026`, id: plugin.page("meetings"), noKids: true, more: true });
      return shown2;
    }
    return [];
  }
  // Recent: newest first, title and type; nothing shown in Current, nothing from the hierarchy you are in. The
  // archive box: by default things in the open page's state (tools follow the open page)
  recentNodes() {
    const plugin = this.plugin, ctx = this.context, arch = !!ctx.active && !!plugin.nameOf(ctx.active) && plugin.archived(ctx.active), here = ctx.active && plugin.nameOf(ctx.active) ? plugin.hierOf(ctx.active) : null;
    return plugin.nav.recent.filter((r) => plugin.exists(r.id) && plugin.nameOf(r.id) && r.id !== ctx.active && r.h !== here && !ctx.inCurrent.has(r.id) && (plugin.nav.recentArch || plugin.archived(r.id) === arch)).slice(0, 8).map((r) => ({ ...this.node(r.id), subtitle: plugin.typeLabelOf(r.id) + (plugin.archived(r.id) && !arch ? " \xB7 archived" : "") }));
  }
  render() {
    const plugin = this.plugin, c = this.contentEl, sc = c.scrollTop;
    const activeFile = plugin.mainFile(), active = activeFile?.basename || null;
    const changed = active !== this.lastActive;
    this.lastActive = active;
    const cur = plugin.nav.current && plugin.exists(plugin.nav.current) && plugin.nameOf(plugin.nav.current) ? plugin.nav.current : null;
    const inCurrent = /* @__PURE__ */ new Set(), autoGroups = /* @__PURE__ */ new Set();
    if (cur) {
      inCurrent.add(cur);
      for (const k of this.currentKids(cur, /* @__PURE__ */ new Set([active]))) {
        if (k.group === "cur") {
          for (const x of k.ids) inCurrent.add(x);
          if (k.ids.includes(active)) autoGroups.add(k.kind);
        } else inCurrent.add(k.id);
      }
    }
    const chain = active && plugin.nameOf(active) && plugin.isTask(active) ? [...plugin.ancestors(active).reverse(), active] : active ? [active] : [];
    this.context = { section: "cur", active, current: cur, inCurrent, autoGroups, force: new Set(chain), onPath: new Set(chain) };
    if (changed) {
      for (const k of plugin.autoOpen) plugin.expanded.delete(k);
      plugin.autoOpen = /* @__PURE__ */ new Set();
      if (cur) {
        const i0 = chain.indexOf(cur), below = i0 >= 0 ? chain.slice(i0 + 1) : chain, prefix = i0 >= 0 ? [cur] : [cur, this.groupKeyFor(cur, below[0])];
        for (let i = 1; i < below.length; i++) {
          const k = `cur|${[...prefix, ...below.slice(0, i)].join(">")}`;
          if (!plugin.expanded.get(k)) {
            plugin.expanded.set(k, true);
            plugin.autoOpen.add(k);
          }
        }
      }
    }
    c.empty();
    const bar = c.createDiv({ cls: "pn-nav-bar" });
    addButton(bar, "+ New", (e) => plugin.newMenu(e), "pn-nav-new");
    if (!plugin.settings.setupDone) addButton(bar, "Set up", () => plugin.openSetup(), "pn-nav-new mod-cta");
    const tree = c.createDiv({ cls: "pn-nav" }), sep = () => tree.createDiv({ cls: "pn-nav-sep" });
    const home = plugin.page("home");
    if (home) this.row(tree, { key: home, id: home, label: "Home", icon: iconOr("home", "house"), noKids: true }, "home", [], 0);
    for (const p of plugin.pins) if (plugin.exists(p)) this.row(tree, { ...this.node(p), pinned: true }, `pin:${p}`, [], 0);
    if (cur) {
      sep();
      this.row(tree, { ...this.node(cur), label: `Current: ${this.node(cur).label}`, subtitle: plugin.typeLabelOf(cur), alwaysOpen: true, current: true }, "cur", [], 0);
    }
    sep();
    this.row(tree, { key: "recent", top: "recent", label: "Recent", icon: iconOr("clock"), recentBox: true }, "recent", [], 0);
    const areas = plugin.containers(["Area"]);
    if (areas.length) sep();
    for (const a of areas) this.row(tree, { ...this.node(a), icon: iconOr("layers", "folder") }, `area:${a}`, [], 0);
    sep();
    const pageOf = { projects: "projects", meetings: "meetings", people: "people", knowledge: "knowledge", warnings: "warnings", archive: "archive" };
    for (const [k, l, ic] of TOP_SECTIONS) {
      const node = { key: k, top: k, label: l, icon: iconOr(...ic), id: plugin.page(pageOf[k]) || null };
      if (k === "knowledge") node.noKids = true;
      if (k === "warnings") node.count = plugin.rules.warningsCount();
      if (k === "archive") node.count = plugin.store.sources("ArchivedIn", "Archive").length || null;
      this.row(tree, node, k, [], 0);
    }
    c.scrollTop = sc;
    if (changed) c.querySelector(".pn-nav-row.is-active")?.scrollIntoView({ block: "nearest" });
    plugin.stats.panelRenders = (plugin.stats.panelRenders || 0) + 1;
  }
  // the key of Current's group a top-level item is shown in
  groupKeyFor(cur, id) {
    const plugin = this.plugin, n = plugin.nameOf(cur), k = plugin.nameOf(id);
    if (n === "Area") return `g:cur:${k === "Project" ? "projects" : k === "Task" ? "routine" : k === "Meeting" ? "meetings" : "knowledge"}`;
    if (n === "Project") return `g:cur:${k === "Task" ? "tasks" : k === "Meeting" ? "meetings" : k === "Person" ? "people" : "knowledge"}`;
    return "";
  }
  row(parentEl, node, sec, chain, depth) {
    const plugin = this.plugin, ctx = this.context, inSec = sec === ctx.section;
    const keyChain = [...chain, node.key], key = `${sec}|${keyChain.join(">")}`;
    const kids = node.top && node.noKids ? [] : this.kids(node, inSec ? ctx.force : null);
    const curGroup = node.group === "cur";
    const open = curGroup ? !!kids.length && (plugin.nav.groups[node.kind] === true || plugin.nav.groups[node.kind] !== false && ctx.autoGroups.has(node.kind)) : !!kids.length && (node.alwaysOpen || plugin.expanded.get(key) === true);
    const item = parentEl.createDiv({ cls: "pn-nav-item" });
    const r = item.createDiv({ cls: "pn-nav-row" + (depth === 0 ? " is-top" : "") + (node.done ? " is-done" : "") + (node.hasError ? " pn-bad" : "") + (node.current ? " is-current" : "") + (node.more ? " is-more" : "") + (node.empty ? " is-empty-group" : "") + (curGroup ? " is-group" : "") });
    r.style.setProperty("--pn-depth", String(depth));
    r.dataset.key = key;
    const target = node.id && plugin.exists(node.id) ? node.id : null;
    if (target && target === ctx.active) r.addClass("is-active");
    else if (inSec && ctx.onPath.has(node.key)) r.addClass("is-path");
    const setOpen = (on) => {
      if (curGroup) {
        plugin.nav.groups[node.kind] = on;
        plugin.saveNav();
        this.render();
      } else this.toggle(key, on);
    };
    const ch = r.createSpan({ cls: "pn-nav-chev" });
    if (kids.length && !node.alwaysOpen) {
      (0, import_obsidian3.setIcon)(ch, "chevron-right");
      ch.toggleClass("is-open", open);
      ch.setAttr("aria-label", open ? "Collapse" : "Expand");
      ch.onclick = (e) => {
        e.stopPropagation();
        setOpen(!open);
      };
    } else ch.addClass("is-empty");
    if (node.icon) (0, import_obsidian3.setIcon)(r.createSpan({ cls: "pn-nav-icon" }), node.icon);
    r.createSpan({ cls: "pn-nav-name", text: node.label });
    if (node.subtitle) r.createSpan({ cls: "pn-nav-sub", text: node.subtitle });
    if (node.count != null) r.createSpan({ cls: "pn-nav-count", text: String(node.count) });
    if (node.recentBox) {
      const lab = r.createEl("label", { cls: "pn-nav-arch", attr: { "aria-label": "Include archived" } }), cb = lab.createEl("input", { type: "checkbox" });
      cb.checked = !!plugin.nav.recentArch;
      lab.appendText("archive");
      lab.onclick = (e) => e.stopPropagation();
      cb.onchange = () => {
        plugin.nav.recentArch = cb.checked;
        plugin.saveNav();
        this.render();
      };
    }
    if (node.pinned) (0, import_obsidian3.setIcon)(r.createSpan({ cls: "pn-nav-pin", attr: { "aria-label": "Pinned" } }), "pin");
    r.onclick = (e) => {
      if (node.group && !target) {
        if (kids.length) setOpen(!open);
        return;
      }
      if (target) plugin.openId(target, e.ctrlKey || e.metaKey);
      else if (kids.length) setOpen(!open);
    };
    r.oncontextmenu = (e) => {
      e.preventDefault();
      const m = new import_obsidian3.Menu();
      if (target) m.addItem((i) => i.setTitle("Open in new tab").onClick(() => plugin.openId(target, true)));
      if (target && plugin.nameOf(target)) {
        const on = plugin.pins.includes(target);
        m.addItem((i) => i.setTitle(on ? "Unpin from the panel" : "Pin to the panel").setIcon("pin").onClick(() => plugin.togglePin(target)));
      }
      if (kids.length && !node.alwaysOpen) m.addItem((i) => i.setTitle(open ? "Collapse" : "Expand").onClick(() => setOpen(!open)));
      m.showAtMouseEvent(e);
    };
    if (open) {
      const kd = item.createDiv({ cls: "pn-nav-kids" });
      for (const k of kids) this.row(kd, k, sec, keyChain, depth + 1);
    }
  }
  toggle(key, on) {
    this.plugin.autoOpen.delete(key);
    if (on) this.plugin.expanded.set(key, true);
    else this.plugin.expanded.delete(key);
    this.plugin.saveExpanded();
    this.plugin.note("panel-toggle", { key, on });
    this.render();
  }
};

// src/components/TitledView.ts
var import_obsidian6 = require("obsidian");

// src/objects/propertyValues.ts
var textKey = (v) => typeof v === "string" ? v : isBlank(v) ? "" : LAST;
var frontMatterText = (s) => s.match(/^---\n[\s\S]*?\n---\n?/)?.[0] || "";
var isBlank = (v) => v === void 0 || v === null || v === "";
var isUnquotedLink = (v) => Array.isArray(v) && v.length === 1 && Array.isArray(v[0]) && v[0].length === 1 && typeof v[0][0] === "string";
function shownValue(v) {
  if (v === void 0 || v === null) return "";
  if (Array.isArray(v)) return `[${v.map(shownValue).join(", ")}]`;
  if (typeof v === "object") return `{${Object.entries(v).map(([k, x]) => `${k}: ${shownValue(x)}`).join(", ")}}`;
  if (typeof v === "string") return v;
  return typeof v === "number" || typeof v === "boolean" ? String(v) : "";
}
function readAs(v) {
  if (typeof v === "string") return "text";
  if (typeof v === "number") return "a number";
  if (typeof v === "boolean") return "true or false";
  if (isUnquotedLink(v)) return "a list (a link written without quotes)";
  if (Array.isArray(v)) return "a list";
  return "a group of names and values";
}
var EXPECTED = { text: "text", checkbox: "true or false", number: "a number", date: "a date written as text", datetime: "a date and time written as text", list: "a list of text", link: "a link written as text", aliases: "a list of text" };
function typeFits(t, v) {
  if (isBlank(v)) return true;
  switch (t) {
    case "text":
    case "date":
    case "datetime":
    case "link":
      return typeof v === "string";
    case "checkbox":
      return typeof v === "boolean";
    case "number":
      return typeof v === "number" && Number.isFinite(v);
    case "list":
    case "aliases":
      return Array.isArray(v) && v.every((x) => typeof x === "string");
    default:
      return true;
  }
}
function conversionFor(t, v) {
  if (typeFits(t, v)) return null;
  switch (t) {
    case "link":
      return isUnquotedLink(v) ? { label: "Convert to link", value: `[[${v[0][0]}]]` } : null;
    case "text":
      return { label: "Convert to text", value: shownValue(v) };
    case "number":
      return typeof v === "string" && /^\s*-?\d+(\.\d+)?\s*$/.test(v) ? { label: "Convert to a number", value: Number(v) } : null;
    case "checkbox":
      return typeof v === "string" && /^(true|false)$/i.test(v.trim()) ? { label: "Convert to true or false", value: v.trim().toLowerCase() === "true" } : null;
    case "list":
    case "aliases":
      return typeof v === "string" || typeof v === "number" || typeof v === "boolean" ? { label: "Convert to a list", value: [String(v)] } : null;
    default:
      return null;
  }
}
var titleText = (v, id) => typeof v === "string" ? v.trim() ? v : id : isBlank(v) ? id : shownValue(v) || id;
function propErrorText(prop, t, v) {
  const textLike = ["text", "date", "datetime", "link"].includes(t);
  return `\`${prop}\` was read as ${readAs(v)}, but it must be ${EXPECTED[t] || t}. ${textLike ? `In the YAML, put it in quotes (\`${prop}: "${shownValue(v)}"\`), or edit it in the Properties box, which saves it correctly.` : "Edit it in the Properties box, which saves it correctly, or correct it in the YAML."}`;
}
var LINK_PATTERN = /^\s*\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]*))?\]\]\s*$/;
function linkParts(value) {
  if (value === void 0 || value === null || value === "") return null;
  if (typeof value !== "string") return { bad: true, text: JSON.stringify(value) };
  const m = value.match(LINK_PATTERN);
  const target = (m ? m[1] : value).trim();
  return { target, text: m && m[2] ? m[2] : target, raw: value, isLink: !!m };
}

// src/editor/LinkPicker.ts
var import_obsidian5 = require("obsidian");
var import_state = require("@codemirror/state");
var import_view = require("@codemirror/view");

// src/palettes/rank.ts
var import_obsidian4 = require("obsidian");
function homesOfAny(plugin, id) {
  const n = plugin.nameOf(id);
  if (n === "Project" || n === "Area") return [id];
  if (n === "Task" || n === "Meeting" || KNOWLEDGE.includes(n)) return plugin.containersOf(id);
  return [];
}
function rank(plugin, q2, curProject, includeArchived) {
  q2 = q2.trim();
  if (!q2) return [];
  const fz = (0, import_obsidian4.prepareFuzzySearch)(q2), out = [];
  for (const id of plugin.store.ids()) {
    const n = plugin.nameOf(id);
    if (!n || !plugin.listed(id)) continue;
    const arch = plugin.archived(id);
    if (arch && !includeArchived) continue;
    const fm = plugin.frontMatter(id), t = plugin.titleOf(id), al = toArray(fm.aliases).map(String);
    let best = null, on = null;
    for (const s of [t, ...al, `${TYPE_LABEL[n]} ${t}`]) {
      const r = fz(s);
      if (r && (!best || r.score > best.score)) {
        best = r;
        on = s;
      }
    }
    if (!best) continue;
    const homes = homesOfAny(plugin, id), proj = curProject && homes.includes(curProject) ? curProject : homes[0] || null;
    let score = best.score;
    if (curProject && proj === curProject) score += 2;
    if (fm.done === true) score -= 1;
    if (arch) score -= 1;
    out.push({ id, score, matches: on === t ? best.matches : null, proj, archived: arch });
  }
  return out.sort((a, b) => b.score - a.score);
}
function findNotes(plugin, q2, curProject, includeArchived, limit = 15) {
  q2 = q2.trim();
  const db = plugin.database;
  if (!q2 || !db) return [];
  const store = plugin.store, pieces = q2.split(/\s+/).map(wordsOf).filter((p) => p.length);
  const hits = [];
  const fromFile = (id) => store.fileTruth.has(id) || store.textPending.has(id);
  for (const h of db.search(q2)) if (!fromFile(h.id) && plugin.listed(h.id)) hits.push(h);
  if (pieces.length) for (const id of store.ids()) {
    if (store.held.has(id) && !fromFile(id)) continue;
    const n = plugin.nameOf(id);
    if (!n || !plugin.listed(id)) continue;
    const text = plugin.transactions.readText(store.pathOf(id));
    if (text === null) continue;
    const info = (0, import_obsidian4.getFrontMatterInfo)(text), body = text.slice(info.contentStart);
    const names = [wordsOf(plugin.titleOf(id)), ...toArray(store.frontMatter(id)?.aliases).map((a) => wordsOf(String(a))), [TYPE_LABEL[n] ?? ""]];
    const inNames = (p) => names.some((w) => pieceIn(p, w)), bodyWords = wordsOf(body);
    if (!pieces.every((p) => inNames(p) || pieceIn(p, bodyWords))) continue;
    hits.push({ id, named: pieces.every(inNames), score: 0, body });
  }
  if (!hits.length) return rank(plugin, q2, curProject, includeArchived).slice(0, limit);
  const ranked = [];
  for (const h of hits) {
    const arch = plugin.archived(h.id);
    if (arch && !includeArchived) continue;
    const homes = homesOfAny(plugin, h.id), proj = curProject && homes.includes(curProject) ? curProject : homes[0] || null;
    const done = plugin.frontMatter(h.id).done === true;
    ranked.push({ h, proj, arch, order: [h.named ? 0 : 1, curProject && proj === curProject ? 0 : 1, (done ? 1 : 0) + (arch ? 1 : 0), h.score] });
  }
  ranked.sort((a, b) => {
    for (let i = 0; i < a.order.length; i++) if (a.order[i] !== b.order[i]) return a.order[i] - b.order[i];
    return 0;
  });
  const tokens = pieces.flat();
  return ranked.slice(0, limit).map(({ h, proj, arch }) => {
    const r = { id: h.id, proj, archived: arch, score: h.score, matches: h.named ? wordMatches(plugin.titleOf(h.id), tokens) : null };
    if (!h.named) {
      const body = h.body ?? bodyOf(plugin, h.id), s = body ? snippetOf(body, tokens) : null;
      if (s) r.snippet = s;
    }
    return r;
  });
}
function wordsOf(s) {
  return s.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().match(/[\p{L}\p{N}\p{Co}]+/gu) ?? [];
}
function pieceIn(p, ws) {
  for (let i = 0; i + p.length <= ws.length; i++) if (p.every((t, j) => j === p.length - 1 ? ws[i + j].startsWith(t) : ws[i + j] === t)) return true;
  return false;
}
function wordMatches(text, tokens) {
  const out = [];
  for (const m of text.matchAll(/[\p{L}\p{N}\p{M}\p{Co}]+/gu)) {
    const w = wordsOf(m[0])[0] ?? "", t = tokens.filter((x) => w.startsWith(x)).sort((a, b) => b.length - a.length)[0];
    if (t) out.push([m.index, m.index + Math.min(t.length, m[0].length)]);
  }
  return out;
}
function bodyOf(plugin, id) {
  const db = plugin.database, type = db?.typeOf(id), t = type ? plugin.layout.objectOfType(type) : null;
  if (!db || !t) return null;
  const b = db.row(t.name, { id })?.body;
  return typeof b === "string" ? b : null;
}
function snippetOf(body, tokens) {
  const plain = body.replace(/^(```|~~~)[\s\S]*?^\1[^\n]*$/gm, " ").replace(/^#{1,6}\s+/gm, "").replace(/\s+/g, " ").trim();
  const first = wordMatches(plain, tokens)[0];
  if (!first) return null;
  let a = Math.max(0, first[0] - 30), b = Math.min(plain.length, first[0] + 50);
  if (a > 0) a = plain.indexOf(" ", a) + 1 || a;
  if (b < plain.length) b = plain.lastIndexOf(" ", b) > first[1] ? plain.lastIndexOf(" ", b) : b;
  const pre = a > 0 ? "\u2026" : "", text = pre + plain.slice(a, b) + (b < plain.length ? "\u2026" : "");
  return { text, matches: wordMatches(plain.slice(a, b), tokens).map(([x, y]) => [x + pre.length, y + pre.length]) };
}
function renderRow(plugin, it, el) {
  if (it.create) {
    el.createDiv({ cls: "pn-jb-title", text: `\uFF0B New task \u201C${it.create}\u201D` });
    el.createDiv({ cls: "pn-jb-sub", text: (it.proj ? `in ${plugin.titleOf(it.proj)}` : "no project or area (Warnings)") + " \xB7 opens the form" });
    return;
  }
  const fm = plugin.frontMatter(it.id);
  const tl = el.createDiv({ cls: "pn-jb-title" });
  (0, import_obsidian4.renderMatches)(tl, plugin.titleOf(it.id), it.matches ?? null);
  if (fm.done === true) tl.createSpan({ cls: "pn-jb-done", text: " \u2713 done" });
  if (it.archived) tl.createSpan({ cls: "pn-jb-done", text: " (archived)" });
  el.createDiv({ cls: "pn-jb-sub", text: [TYPE_LABEL[plugin.nameOf(it.id)], it.proj && it.proj !== it.id ? plugin.titleOf(it.proj) : null, it.recent ? "recent" : null].filter(Boolean).join(" \xB7 ") });
  if (it.snippet) (0, import_obsidian4.renderMatches)(el.createDiv({ cls: "pn-jb-sub pn-jb-snippet" }), it.snippet.text, it.snippet.matches);
}
function recentItems(plugin, exclude, arch) {
  return plugin.nav.recent.map((r) => r.id).filter((id) => id !== exclude && plugin.exists(id) && plugin.listed(id) && (arch || !plugin.archived(id))).slice(0, 7).map((id) => ({ id, proj: homesOfAny(plugin, id)[0] || null, recent: true, arch: plugin.archived(id) }));
}
var pageIsArchived = (plugin, id) => !!id && !!plugin.nameOf(id) && plugin.archived(id);

// src/editor/LinkPicker.ts
function outline(text) {
  const lines = text.split("\n"), headings = [], blocks = [];
  let i = 0, fence = false;
  if (lines[0] === "---") {
    for (i = 1; i < lines.length && lines[i] !== "---"; i++) ;
    i++;
  }
  for (; i < lines.length; i++) {
    const l = lines[i];
    if (/^\s*(```|~~~)/.test(l)) {
      fence = !fence;
      continue;
    }
    if (fence) continue;
    const h = l.match(/^(#{1,6})\s+(.*?)\s*#*\s*$/);
    if (h) {
      headings.push({ heading: h[2], level: h[1].length, line: i });
      continue;
    }
    const b = l.match(/^(.*?)\s+\^([A-Za-z0-9-]+)\s*$/);
    if (b) blocks.push({ block: b[2], text: b[1].replace(/^\s*([-*+]|\d+\.)\s+(\[.\]\s+)?/, ""), line: i });
  }
  return { headings, blocks, lines };
}
function linkCatcher(plugin) {
  return import_state.Prec.high(import_view.EditorView.inputHandler.of((view, from, to, text) => {
    if (text !== "[" || from !== to || from < 1) return false;
    const doc = view.state.doc;
    if (doc.sliceString(from - 1, from) !== "[") return false;
    const before = from >= 2 ? doc.sliceString(from - 2, from - 1) : "";
    if (before === "!" || before === "[") return false;
    const autoClose = doc.sliceString(from, from + 1) === "]";
    const source = view.state.field(import_obsidian5.editorInfoField, false)?.file?.path ?? "";
    view.dispatch({ changes: { from: from - 1, to: autoClose ? from + 1 : from, insert: "" }, selection: { anchor: from - 1 } });
    plugin.note("link-list", { source });
    new LinkPicker(plugin, view, from - 1, autoClose, source).open();
    return true;
  }));
}
var LinkPicker = class extends import_obsidian5.SuggestModal {
  constructor(plugin, view, at, autoClose, source) {
    super(plugin.app);
    this.done = false;
    this.plugin = plugin;
    this.view = view;
    this.at = at;
    this.autoClose = autoClose;
    this.source = source;
    this.setPlaceholder("Link to a note or file (# sections and headings, ^ blocks)");
    this.setInstructions([{ command: "\u21B5", purpose: "insert link" }, { command: "#", purpose: "sections" }, { command: "^", purpose: "blocks" }, { command: "esc", purpose: "type [[ for Obsidian's list" }]);
    this.inputEl.addEventListener("input", () => this.handBackIfFile());
    this.modalEl.addClass("pn-link-list");
  }
  // the note or file the text before # or ^ names: the first match, as Obsidian's list takes the typed name
  // no name (`#…` right after [[): the note the link is typed in
  target(name) {
    if (!name.trim()) {
      const f = this.app.vault.getAbstractFileByPath(this.source);
      if (!(f instanceof import_obsidian5.TFile)) return null;
      return this.isNotebookFile(f) ? { kind: "note", id: f.basename, row: { id: f.basename, proj: null }, score: 0 } : { kind: "file", file: f, label: f.basename, alias: null, matches: null, score: 0 };
    }
    return this.items(name).find((p) => p.kind === "note" || p.kind === "file") ?? null;
  }
  split(q2) {
    const m = q2.match(/^([^#^]*)(#\^?|\^)(.*)$/);
    return m ? { name: m[1], mark: m[2], rest: m[3] } : null;
  }
  noteText(id) {
    const f = this.plugin.store.file(id);
    return (f ? this.plugin.transactions.readText(f.path) : null) ?? this.plugin.store.databaseText(id) ?? "";
  }
  items(q2) {
    const plugin = this.plugin, wc = plugin.workingCopies, t = q2.trim(), out = [];
    if (!t) {
      for (const r of recentItems(plugin, null, true)) if (wc.inDatabase(r.id)) out.push({ kind: "note", id: r.id, row: r, score: 0 });
      for (const p of this.app.workspace.getLastOpenFiles()) {
        const f = this.app.vault.getAbstractFileByPath(p);
        if (f instanceof import_obsidian5.TFile && !this.isNotebookFile(f)) out.push({ kind: "file", file: f, label: this.labelOf(f), alias: null, matches: null, score: 0 });
      }
      return out.slice(0, 30);
    }
    for (const r of rank(plugin, t, null, true)) if (wc.inDatabase(r.id)) out.push({ kind: "note", id: r.id, row: r, score: r.score ?? 0 });
    const fz = (0, import_obsidian5.prepareFuzzySearch)(t);
    for (const f of this.app.vault.getFiles()) {
      if (this.isNotebookFile(f)) continue;
      const label = this.labelOf(f), aliases = f.extension === "md" ? toArray(this.app.metadataCache.getFileCache(f)?.frontmatter?.aliases).map(String) : [];
      let best = null, on = null;
      for (const s of [label, f.basename, f.path, ...aliases]) {
        const r = fz(s);
        if (r && (!best || r.score > best.score)) {
          best = r;
          on = s;
        }
      }
      if (!best || on === null) continue;
      out.push({ kind: "file", file: f, label, alias: aliases.includes(on) && on !== label && on !== f.basename ? on : null, matches: on === label ? best.matches : null, score: best.score });
    }
    const files = out.filter((p) => p.kind === "file").sort((a, b) => b.score - a.score);
    return [...out.filter((p) => p.kind === "note"), ...files].slice(0, 50);
  }
  // a .pnote of a note the database holds is listed once, as that note
  isNotebookFile(f) {
    return f.extension === PNOTE && this.plugin.workingCopies.inDatabase(f.basename);
  }
  // a Markdown note named by an ID (the plugin's pages, types outside the prototype) by its title, other files by name
  labelOf(f) {
    if (f.extension !== "md") return f.name;
    const t = this.app.metadataCache.getFileCache(f)?.frontmatter?.title;
    return typeof t === "string" && t.trim() && (this.plugin.isOurs(f.basename) || this.plugin.store.schema.idRe.test(f.basename)) ? t : f.basename;
  }
  getSuggestions(q2) {
    const sp = this.split(q2);
    if (!sp) return this.items(q2);
    const tg = this.target(sp.name);
    if (!tg || tg.kind !== "note") return [];
    const o = outline(this.noteText(tg.id)), fz = sp.rest.trim() ? (0, import_obsidian5.prepareFuzzySearch)(sp.rest.trim()) : null;
    if (sp.mark === "#") {
      const secs = this.plugin.sectionsNow(tg.id).map((x) => ({ x, r: fz ? fz(x.name) : null })).filter((y) => !fz || y.r).map((y) => ({ kind: "section", id: tg.id, section: y.x.id, name: y.x.name, level: y.x.level, matches: y.r?.matches ?? null }));
      return [...secs, ...o.headings.map((h) => ({ h, r: fz ? fz(h.heading) : null })).filter((x) => !fz || x.r).map((x) => ({ kind: "heading", id: tg.id, heading: x.h.heading, level: x.h.level, matches: x.r?.matches ?? null }))];
    }
    return o.blocks.map((b) => ({ b, r: fz ? fz(b.text + " " + b.block) : null })).filter((x) => !fz || x.r).map((x) => ({ kind: "block", id: tg.id, block: x.b.block, text: x.b.text, matches: null }));
  }
  renderSuggestion(p, el) {
    if (p.kind === "note") {
      renderRow(this.plugin, p.row, el);
      return;
    }
    if (p.kind === "file") {
      (0, import_obsidian5.renderMatches)(el.createDiv({ cls: "pn-jb-title" }), p.label, p.matches);
      el.createDiv({ cls: "pn-jb-sub", text: [p.alias ? `alias of ${p.file.basename}` : null, p.file.parent && !p.file.parent.isRoot() ? p.file.parent.path : null, p.file.extension !== "md" ? p.file.extension.toUpperCase() : null].filter(Boolean).join(" \xB7 ") || "file" });
      return;
    }
    if (p.kind === "section") {
      const d = el.createDiv({ cls: "pn-jb-title" });
      (0, import_obsidian5.renderMatches)(d, p.name, p.matches);
      el.createDiv({ cls: "pn-jb-sub", text: `Section${p.level > 1 ? `, level ${p.level}` : ""} \xB7 ${this.plugin.titleOf(p.id)}` });
      return;
    }
    if (p.kind === "heading") {
      const d = el.createDiv({ cls: "pn-jb-title" });
      (0, import_obsidian5.renderMatches)(d, p.heading, p.matches);
      el.createDiv({ cls: "pn-jb-sub", text: `H${p.level} \xB7 ${this.plugin.titleOf(p.id)}` });
      return;
    }
    el.createDiv({ cls: "pn-jb-title", text: p.text || p.block });
    el.createDiv({ cls: "pn-jb-sub", text: `^${p.block} \xB7 ${this.plugin.titleOf(p.id)}` });
  }
  linkFor(p) {
    if (p.kind === "note") return `[[${p.id}.${PNOTE}]]`;
    if (p.kind === "section") return `[[${p.id}.${PNOTE}#^${p.section}]]`;
    if (p.kind === "heading") return `[[${p.id}.${PNOTE}#${p.heading}]]`;
    if (p.kind === "block") return `[[${p.id}.${PNOTE}#^${p.block}]]`;
    return this.app.fileManager.generateMarkdownLink(p.file, this.source, "", p.alias ?? (p.file.extension === "md" ? p.file.basename : void 0));
  }
  // the text goes in where the [[ was; the editor gets the focus back
  put(text, cursor = text.length) {
    const v = this.view, at = Math.min(this.at, v.state.doc.length);
    v.dispatch({ changes: { from: at, to: at, insert: text }, selection: { anchor: at + cursor } });
    v.focus();
  }
  selectSuggestion(p, evt) {
    this.done = true;
    super.selectSuggestion(p, evt);
  }
  onChooseSuggestion(p) {
    const l = this.linkFor(p);
    this.plugin.note("link-inserted", { link: l });
    this.put(l);
  }
  // Name# or Name^ on a file that is not a notebook note: Obsidian's own list answers headings and blocks
  handBackIfFile() {
    if (this.done) return;
    const sp = this.split(this.inputEl.value);
    if (!sp) return;
    const tg = this.target(sp.name);
    if (!tg || tg.kind !== "file") return;
    const mark = sp.mark === "^" ? "#^" : sp.mark, path = sp.name.trim() ? this.app.metadataCache.fileToLinktext(tg.file, this.source, true) : "";
    const head = `[[${path}`, typed = mark + sp.rest;
    this.done = true;
    this.close();
    this.put(head + (this.autoClose ? "]]" : ""), head.length);
    const v = this.view, at = v.state.selection.main.head;
    v.dispatch({ changes: { from: at, to: at, insert: typed }, selection: { anchor: at + typed.length }, userEvent: "input.type" });
    this.plugin.note("link-handed-back", { text: head + typed });
  }
  onClose() {
    super.onClose();
    if (this.done) return;
    const head = "[[" + this.inputEl.value;
    this.done = true;
    this.put(head + (this.autoClose ? "]]" : ""), head.length);
    this.plugin.note("link-list-escaped", { text: head });
  }
};

// src/objects/Section.ts
var MARK = "\uFDD0";
var SEP = "\uFDD1";
var ENTRY = "\uFDD2";
var cleanName = (n) => n.replace(/[\uFDD0\uFDD1\uFDD2\r\n]+/g, " ").replace(/\s+/g, " ").trim();
var markLine = (s) => `${MARK}${s.id ?? ""}${SEP}${s.level}${SEP}${cleanName(s.name)}
`;
var MARK_RE = /\uFDD0([^\uFDD0\uFDD1\n]*)\uFDD1([1-6])\uFDD1([^\uFDD0\uFDD1\n]*)\n/g;
var hasMarkChars = (t) => /[\uFDD0\uFDD1\uFDD2]/.test(t);
function splitLog(text) {
  const k = text.indexOf(ENTRY);
  if (k < 0) return { note: text, entries: [] };
  const entries = [];
  for (const part of text.slice(k + 1).split(ENTRY)) {
    const nl = part.indexOf("\n");
    entries.push(nl < 0 ? { id: part, text: "" } : { id: part.slice(0, nl), text: part.slice(nl + 1) });
  }
  return { note: text.slice(0, k), entries };
}
var joinLog = (note, entries) => note + entries.map((e) => `${ENTRY}${e.id}
${e.text}`).join("");
function parseBody(full) {
  const body = splitLog(full).note;
  const out = { text: "", sections: [] };
  let at = 0, cur = null;
  for (const m of body.matchAll(MARK_RE)) {
    const piece = body.slice(at, m.index);
    if (cur) cur.text = piece;
    else out.text = piece;
    cur = { id: m[1] || null, level: Number(m[2]), name: m[3], text: "" };
    out.sections.push(cur);
    at = m.index + m[0].length;
  }
  if (cur) cur.text = body.slice(at);
  else out.text = body.slice(at);
  return out;
}
var bodyOf2 = (b) => b.text + b.sections.map((s) => markLine(s) + s.text).join("");
var markdownOf = (b) => b.text + b.sections.map((s) => `${"#".repeat(s.level)} ${s.name}
${s.text}`).join("");
function parentsOf(sections) {
  return sections.map((s, i) => {
    for (let j = i - 1; j >= 0; j--) {
      const p = sections[j];
      if (p.level < s.level) return p.level === s.level - 1 ? p.id : null;
    }
    return null;
  });
}
function levelFits(above, level) {
  if (level === 1) return true;
  for (let j = above.length - 1; j >= 0; j--) if (above[j].level < level) return above[j].level === level - 1;
  return false;
}
function templateBody(own, sections) {
  const b = { text: own, sections: sections.map(([name, text]) => ({ id: null, level: 1, name, text })) };
  return bodyOf2(spaced(b));
}
function spaced(b) {
  const all = [b.text, ...b.sections.map((s) => s.text)], n = all.length;
  const fix = all.map((t, i) => i === n - 1 ? t : i === 0 ? t && !t.endsWith("\n") ? t + "\n" : t : t === "" ? "\n" : t.endsWith("\n") ? t : t + "\n");
  return { text: fix[0], sections: b.sections.map((s, i) => ({ ...s, text: fix[i + 1] })) };
}
function plainOf(text) {
  const marks = [], { note, entries } = splitLog(text);
  let out = "", at = 0;
  for (const m of note.matchAll(MARK_RE)) {
    out += note.slice(at, m.index);
    marks.push({ id: m[1], level: Number(m[2]), name: m[3], pos: out.length });
    at = m.index + m[0].length;
  }
  out += note.slice(at);
  for (const e of entries) {
    out += "\n";
    marks.push({ id: e.id, level: 0, name: "", pos: out.length, entry: true });
    out += e.text;
  }
  return { text: out, marks };
}
function markedOf(text, marks, bodyStart) {
  if (hasMarkChars(text)) return null;
  let out = "", at = 0, inLog = false;
  for (const m of marks) {
    if (m.pos < at || m.pos < bodyStart || m.pos > text.length || !m.id) return null;
    if (m.entry) {
      if (m.pos - 1 < at || text[m.pos - 1] !== "\n") return null;
      out += text.slice(at, m.pos - 1) + `${ENTRY}${m.id}
`;
      inLog = true;
    } else {
      if (inLog) return null;
      out += text.slice(at, m.pos) + markLine(m);
    }
    at = m.pos;
  }
  return out + text.slice(at);
}
var linesOf = (s) => s.match(/[^\n]*\n|[^\n]+$/g) ?? [];
var bare = (l) => l.replace(/\r?\n$/, "");
function indentOf(l) {
  let n = 0;
  for (const ch of l) {
    if (ch === " ") n++;
    else if (ch === "	") n += 4 - n % 4;
    else break;
  }
  return n;
}
var blank = (l) => /^[ \t]*$/.test(l);
var ATX = /^ {0,3}(#{1,6})(?=[ \t]|$)(.*)$/;
var SETEXT = /^ {0,3}(=+|-+)[ \t]*$/;
var THEMATIC = /^ {0,3}((?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/;
var LIST = /^( {0,3})([-*+]|\d{1,9}[.)])([ \t]+|$)/;
var QUOTE = /^ {0,3}>/;
var FENCE = /^([ \t]*)(`{3,}|~{3,})(.*)$/;
var HTML_BLOCK = new Set("address article aside base basefont blockquote body caption center col colgroup dd details dialog dir div dl dt fieldset figcaption figure footer form frame frameset h1 h2 h3 h4 h5 h6 head header hr html iframe legend li link main menu menuitem nav noframes ol optgroup option p param search section summary table tbody td tfoot th thead title tr track ul".split(" "));
function atxText(rest) {
  let t = rest.replace(/^[ \t]+/, "").replace(/[ \t]+$/, "");
  if (/^#+$/.test(t)) return "";
  t = t.replace(/[ \t]+#+$/, "");
  return t.trim();
}
function htmlStart(l, paragraph) {
  const m = l.match(/^ {0,3}<(.*)$/);
  if (!m) return null;
  const r = m[1];
  if (/^(script|pre|style|textarea)(\s|>|$)/i.test(r)) return { end: /<\/(script|pre|style|textarea)>/i };
  if (r.startsWith("!--")) return { end: /-->/ };
  if (r.startsWith("?")) return { end: /\?>/ };
  if (/^![A-Za-z]/.test(r)) return { end: />/ };
  if (r.startsWith("![CDATA[")) return { end: /\]\]>/ };
  const tag = r.match(/^\/?([A-Za-z][A-Za-z0-9-]*)(\s|\/?>|$)/);
  if (tag && HTML_BLOCK.has(tag[1].toLowerCase())) return { end: null };
  if (!paragraph && /^(\/[A-Za-z][A-Za-z0-9-]*\s*|[A-Za-z][A-Za-z0-9-]*(\s+[A-Za-z_:][\w.:-]*(\s*=\s*("[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*\s*\/?)>\s*$/.test(r)) return { end: null };
  return null;
}
function scanLines(lines) {
  const headings = [], code = lines.map(() => false);
  let fence = null, html = null, math = false, comment = false;
  let paragraph = -1;
  let list = 0;
  let quote = false, prevBlank = true;
  for (let i = 0; i < lines.length; i++) {
    const l = bare(lines[i]), ind = indentOf(l), isBlank2 = blank(l);
    if (fence) {
      code[i] = true;
      const c = l.match(/^[ \t]*(`{3,}|~{3,})[ \t]*$/);
      if (c && c[1][0] === fence.ch && c[1].length >= fence.len) fence = null;
      prevBlank = false;
      continue;
    }
    if (html) {
      code[i] = true;
      if (html.end ? html.end.test(l) : isBlank2) html = null;
      prevBlank = isBlank2;
      continue;
    }
    if (math) {
      code[i] = true;
      if (l.includes("$$")) math = false;
      prevBlank = false;
      continue;
    }
    if (comment) {
      if (l.includes("%%")) comment = false;
      prevBlank = false;
      continue;
    }
    if (isBlank2) {
      paragraph = -1;
      quote = false;
      prevBlank = true;
      continue;
    }
    if (list && prevBlank && ind < list && !LIST.test(l)) list = 0;
    const inItem = list > 0 && ind >= list;
    const f = l.match(FENCE);
    if (f && f[1].length <= 3 + (inItem ? list : 0) && !(f[2][0] === "`" && f[3].includes("`"))) {
      fence = { ch: f[2][0], len: f[2].length };
      code[i] = true;
      paragraph = -1;
      prevBlank = false;
      continue;
    }
    if (!inItem && ind >= 4 && paragraph === -1 && !quote && !(list && !prevBlank)) {
      code[i] = true;
      prevBlank = false;
      continue;
    }
    if (!inItem) {
      const h = ind <= 3 ? l.match(ATX) : null;
      if (h) {
        headings.push({ line: i, level: h[1].length, text: atxText(h[2]), atx: true });
        paragraph = -1;
        list = 0;
        quote = false;
        prevBlank = false;
        continue;
      }
      const s = l.match(SETEXT);
      if (s && paragraph >= 0 && !list && !quote) {
        headings.push({ line: paragraph, level: s[1][0] === "=" ? 1 : 2, text: bare(lines[paragraph]).trim(), atx: false });
        paragraph = -1;
        prevBlank = false;
        continue;
      }
    }
    if (THEMATIC.test(l)) {
      paragraph = -1;
      list = 0;
      quote = false;
      prevBlank = false;
      continue;
    }
    const t = l.trim();
    if (t.startsWith("$$") && !t.slice(2).includes("$$")) {
      math = true;
      code[i] = true;
      paragraph = -1;
      prevBlank = false;
      continue;
    }
    if (t.startsWith("%%") && !t.slice(2).includes("%%")) {
      comment = true;
      paragraph = -1;
      prevBlank = false;
      continue;
    }
    const hb = inItem ? null : htmlStart(l, paragraph !== -1);
    if (hb) {
      code[i] = true;
      html = hb.end && hb.end.test(l.slice(l.indexOf("<") + 1)) ? null : hb;
      paragraph = -1;
      prevBlank = false;
      continue;
    }
    const li = l.match(LIST);
    if (li && !inItem) {
      list = li[1].length + li[2].length + Math.max(1, Math.min(4, li[3].length));
      paragraph = -1;
      quote = false;
      prevBlank = false;
      continue;
    }
    if (QUOTE.test(l) && !inItem) {
      quote = true;
      paragraph = -1;
      prevBlank = false;
      continue;
    }
    if (!list && !quote) paragraph = paragraph === -1 ? i : -2;
    prevBlank = false;
  }
  return { headings, code };
}
function sectionOfSubpath(object, sub) {
  const m = sub.match(/^#?\^(.+)$/);
  return m && m[1].startsWith(`${object}:`) ? m[1].trim() : null;
}
function linkRefsOf(text, isId) {
  const lines = linesOf(text), { code } = scanLines(lines), out = /* @__PURE__ */ new Map();
  const add = (target) => {
    let t = target.trim(), sub = "";
    const h = t.indexOf("#");
    if (h >= 0) {
      sub = t.slice(h);
      t = t.slice(0, h);
    }
    t = t.trim().split("/").pop() ?? "";
    if (t.endsWith(".pnote")) t = t.slice(0, -".pnote".length);
    else if (/\.[A-Za-z0-9]+$/.test(t) && !isId(t)) return;
    if (!isId(t)) return;
    const section = sectionOfSubpath(t, sub.trim());
    out.set(`${t}
${section ?? ""}`, { object: t, section });
  };
  lines.forEach((raw, i) => {
    if (code[i]) return;
    const l = bare(raw).replace(/(`+)[\s\S]*?\1/g, " ");
    for (const m of l.matchAll(/!?\[\[([^[\]]+?)\]\]/g)) add(m[1].replace(/\\\|/g, "|").split("|")[0]);
    for (const m of l.matchAll(/!?\[[^\]]*\]\(\s*(<[^>]*>|[^)\s]+)[^)]*\)/g)) {
      let t = m[1].replace(/^<|>$/g, "");
      if (/^[a-z][a-z0-9+.-]*:/i.test(t)) continue;
      try {
        t = decodeURIComponent(t);
      } catch {
      }
      add(t);
    }
  });
  return [...out.values()];
}
function newSectionId(note, taken) {
  for (; ; ) {
    const id = `${note}:${Math.random().toString(36).slice(2, 8)}`;
    if (!taken.has(id)) {
      taken.add(id);
      return id;
    }
  }
}

// src/components/TitledView.ts
var TitledView = class extends import_obsidian6.MarkdownView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    const isTitleBox = (e) => {
      const n = e.target;
      return n !== null && n.instanceOf(HTMLElement) && (n.classList.contains("view-header-title") || n.classList.contains("inline-title"));
    };
    const wants = () => this.file && !this.plain() && plugin.frontMatter(this.file.basename)?.title != null && !plugin.isViewPage(this.file.basename) && this.getMode() !== "preview";
    const commit = async (el) => {
      const t = el.innerText.replace(/\s+/g, " ").trim();
      const cur = this.getDisplayText();
      if (t && t !== cur) {
        plugin.note("title-box", { id: this.file.basename, t });
        await plugin.changeTitle(this.file.basename, t);
      } else el.innerText = cur;
    };
    this.containerEl.addEventListener("keydown", (e) => {
      if (!isTitleBox(e) || !wants()) return;
      if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        this._done = true;
        commit(e.target).then(() => {
          e.target.blur();
          this._done = false;
        });
      } else if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        e.target.innerText = this.getDisplayText();
        this._done = true;
        e.target.blur();
        this._done = false;
      }
    }, true);
    this.containerEl.addEventListener("blur", (e) => {
      if (!isTitleBox(e) || !wants()) return;
      e.stopPropagation();
      if (!this._done) commit(e.target);
    }, true);
    const fixed = () => this.file && !this.plain() && (plugin.isViewPage(this.file.basename) || this.getMode() === "preview");
    const MOVE = ["Tab", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End", "Shift", "Control", "Alt", "Meta"];
    this.containerEl.addEventListener("keydown", (e) => {
      if (!isTitleBox(e) || !fixed() || MOVE.includes(e.key) || (e.ctrlKey || e.metaKey) && ["c", "a"].includes(e.key.toLowerCase())) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Enter" || e.key === "Escape") e.target.blur();
    }, true);
    for (const ev of ["beforeinput", "paste", "drop", "cut"]) this.containerEl.addEventListener(ev, (e) => {
      if (isTitleBox(e) && fixed()) {
        e.preventDefault();
        e.stopPropagation();
      }
    }, true);
    this.containerEl.addEventListener("blur", (e) => {
      if (!isTitleBox(e) || !fixed()) return;
      e.stopPropagation();
      e.target.innerText = this.getDisplayText();
    }, true);
    (this.scope ?? (this.scope = new import_obsidian6.Scope(plugin.app.scope))).register(["Mod"], "S", () => {
      void plugin.saveKey(this);
      return false;
    });
  }
  async onLoadFile(file) {
    await super.onLoadFile(file);
    this.containerEl.toggleClass("pn-fixed-title", this.plugin.isViewPage(file.basename));
    this.updateWorkingCopyBar();
  }
  // Obsidian saves typing as the view lets go of the file, after the tab is already gone: the working copy is held until
  // that save is done, so its final import reads it
  async onUnloadFile(file) {
    this.wcBar?.remove();
    this.wcBar = null;
    const wc = this.plugin.workingCopies;
    wc?.hold(file.path);
    try {
      await super.onUnloadFile(file);
    } finally {
      wc?.release(file.path);
      wc?.reconcile();
    }
  }
  // round 4, phase 2: a save of the editor is what the file will say; the plugin keeps where the sections start in it
  // (the markers are not in the text), so the save can be read back with its sections
  // (typing the shortcut has not looked at yet, decision 7, is looked at first, so a heading line just left is saved as a
  // section: an action started right after the typing saves the editor before the shortcut's timer runs)
  getViewData() {
    const f = this.file, cm = f?.extension === PNOTE && this.plugin.workingCopies ? this.plugin.editorOfView(this) : null;
    if (cm) this.plugin.sectionMarkers.convertPending(cm);
    const t = super.getViewData();
    if (f?.extension === PNOTE && this.plugin.workingCopies) this.plugin.workingCopies.rememberEditor(f.path, t, cm);
    return t;
  }
  // the working copy's state: a bar while it is blocked (the database stays as it was; the app reads the note from the file)
  // (round 4, phase 2, decision 10: a red bar while the file no longer matches what the plugin last saved)
  updateWorkingCopyBar() {
    const f = this.file, e = f ? this.plugin.workingCopies?.entries.get(f.path) : null;
    if (!f || !e || e.state === "clean") {
      this.wcBar?.remove();
      this.wcBar = null;
      return;
    }
    if (!this.wcBar) {
      this.wcBar = createDiv({ cls: "pn-wc-bar" });
      this.containerEl.insertBefore(this.wcBar, this.contentEl);
    }
    const bar = this.wcBar, inDb = this.plugin.workingCopies.inDatabase(f.basename);
    bar.empty();
    if (e.state === "outside") {
      const d2 = bar.createDiv({ cls: "pn-properr pn-wc-outside" });
      d2.createEl("strong", { text: "Changed outside Project Notebook: " });
      d2.appendText("this file no longer matches what the plugin last saved, so its sections can't be shown and nothing in it is saved to the notebook.");
      d2.createDiv({ cls: "pn-sub", text: "Discard changes writes the note again from the notebook. Keep as the note's text saves this whole text as the note's own text; its sections are dropped from the note." });
      const row2 = d2.createDiv({ cls: "pn-btnrow" });
      row2.createEl("button", { text: "Discard changes", cls: "pn-tbtn pn-wc-discard" }).onclick = () => {
        void this.plugin.workingCopies.discard(f.path);
      };
      row2.createEl("button", { text: "Keep as the note's text", cls: "pn-tbtn pn-wc-keep" }).onclick = () => {
        void this.plugin.workingCopies.keepAsText(f.path);
      };
      return;
    }
    const d = bar.createDiv({ cls: "pn-properr" });
    d.createEl("strong", { text: inDb ? "Can't be saved to the notebook: " : "Not in the notebook yet: " });
    d.appendText(e.problems.map((p) => p.message.replace(/\.$/, "")).join("; ") + ".");
    d.createDiv({ cls: "pn-sub", text: inDb ? "The notebook keeps the last saved version. This file is kept, and Project Notebook shows what it says, until it is fixed or its changes are discarded." : "Fix it and it is added to the notebook; discarding moves this file to the trash." });
    const row = d.createDiv({ cls: "pn-btnrow" }), b = row.createEl("button", { text: "Discard changes", cls: "pn-tbtn pn-wc-discard" });
    b.onclick = () => {
      void this.plugin.workingCopies.discard(f.path);
    };
  }
  getViewType() {
    return VIEW;
  }
  getDisplayText() {
    const id = this.file?.basename;
    return id && !this.plain() && this.plugin.frontMatter(id)?.title != null ? titleText(this.plugin.frontMatter(id).title, id) : super.getDisplayText();
  }
  // a Markdown file that is none of the plugin's notes (decision 9): shown as a plain Markdown note
  // (round 3, decision 1: whatever type its properties name, unless it is Archive or a note of a type outside the prototype)
  plain() {
    const f = this.file;
    return !!f && f.extension === "md" && !this.plugin.isOurs(f.basename) && !this.plugin.store.outsideName(f.basename);
  }
  // a heading or block link into a notebook note: Obsidian looks the subpath up in its metadata cache (nothing for a
  // .pnote), so the line is found in the note's text here and handed on as the line to scroll to and highlight.
  // Round 4, phase 3 (decision 12): a section link (`#^<section ID>`) goes to the line its marker is drawn above, found by
  // the section's ID in the marks of this view's editor (else the marks the plugin keeps for the file's text)
  setEphemeralState(state) {
    const s = state, sub = typeof s?.subpath === "string" ? s.subpath : null, f = this.file;
    if (s && sub && f?.extension === PNOTE && s.line === void 0) {
      const sid = sectionOfSubpath(f.basename, sub);
      const at = sid ? this.sectionAt(f.path, sid) : subpathLines(this.data, sub);
      this.plugin.note("subpath", { path: f.path, sub, line: at?.start ?? null });
      if (at) {
        const { subpath: _drop, ...rest } = s;
        void _drop;
        super.setEphemeralState({ ...rest, line: at.start, startLoc: at.startLoc, endLoc: at.endLoc });
        return;
      }
    }
    super.setEphemeralState(state);
  }
  // the lines of a section of this note: its first line (where its marker is drawn) to its last
  sectionAt(path, sid) {
    const cm = this.plugin.editorOfView(this), st = cm ? this.plugin.sectionMarkers.state(cm) : null;
    const text = st?.ready ? cm.state.doc.toString() : this.data, marks = st?.ready ? st.marks : this.plugin.workingCopies.marksFor(path, this.data);
    return marks ? sectionLines(text, marks, sid) : null;
  }
  // Every way a note reaches this view comes here before the view reads its file: our own opens, Back / Forward, restored
  // tabs (also deferred ones when first shown), and Obsidian's own opening of a link to a closed note (it makes an empty
  // .pnote first). A notebook note's missing or empty file is written from the database before Obsidian's view loads it;
  // without that, a missing file makes Obsidian close the tab
  async setState(state, result) {
    const s = state, file = typeof s?.file === "string" ? s.file : null;
    const wc = this.plugin.workingCopies, ready = file && wc ? await wc.forView(file) : null;
    try {
      await super.setState(ready && ready !== file ? { ...s, file: ready } : state, result);
    } finally {
      if (ready) {
        wc.release(ready);
        wc.reconcile();
      }
    }
    if (s?.pnRefresh && result) result.history = false;
    const f = this.file;
    if (f?.extension === PNOTE && this.getMode() === "preview") {
      this.plugin.readingSections?.forget(f.path);
      this.previewMode.rerender(true);
    }
  }
};
var norm = (h) => h.replace(/[#|^\\[\]:%]/g, " ").replace(/\s+/g, " ").trim().toLowerCase();
function subpathLines(text, sub) {
  const o = outline(text), loc = (line, col = 0) => ({ line, col, offset: o.lines.slice(0, line).reduce((n, l) => n + l.length + 1, 0) + col });
  const parts = sub.split("#").filter(Boolean);
  if (!parts.length) return null;
  const last = parts[parts.length - 1];
  if (last.startsWith("^")) {
    const b = o.blocks.find((x) => x.block === last.slice(1));
    return b ? { start: b.line, startLoc: loc(b.line), endLoc: loc(b.line, o.lines[b.line].length) } : null;
  }
  let from = 0;
  for (const p of parts) {
    const i = o.headings.findIndex((h2, k) => k >= from && norm(h2.heading) === norm(p));
    if (i < 0) return null;
    from = i;
  }
  const h = o.headings[from], next = o.headings.find((x, k) => k > from && x.level <= h.level), end = next ? next.line - 1 : o.lines.length - 1;
  return { start: h.line, startLoc: loc(h.line), endLoc: loc(end, o.lines[end].length) };
}
function sectionLines(text, marks, sid) {
  const k = marks.findIndex((m2) => m2.id === sid);
  if (k < 0) return null;
  const m = marks[k], next = marks.slice(k + 1).find((x) => x.level <= m.level), endPos = Math.max(m.pos, (next ? next.pos : text.length) - 1);
  const loc = (pos) => {
    const before = text.slice(0, pos), line = (before.match(/\n/g) ?? []).length;
    return { line, col: pos - (before.lastIndexOf("\n") + 1), offset: pos };
  };
  const start = loc(m.pos), end = loc(Math.min(endPos, text.length));
  return { start: start.line, startLoc: start, endLoc: end };
}

// src/components/PageView.ts
var import_obsidian16 = require("obsidian");

// src/views/Block.ts
var import_obsidian15 = require("obsidian");

// src/views/Dashboard.ts
var import_obsidian13 = require("obsidian");

// src/dialogs/TextDialog.ts
var import_obsidian7 = require("obsidian");
var TextDialog = class extends import_obsidian7.Modal {
  constructor(plugin, title, value, onOk) {
    super(plugin.app);
    this.title = title;
    this.value = value;
    this.onOk = onOk;
  }
  onOpen() {
    this.setTitle(this.title);
    const i = this.contentEl.createEl("input", { type: "text", value: this.value || "" });
    i.style.width = "100%";
    i.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        this.close();
        this.onOk(i.value);
      }
    };
    setTimeout(() => {
      i.focus();
      i.select();
    }, 0);
  }
};

// src/forms/LogForm.ts
var import_obsidian8 = require("obsidian");
var LogForm = class extends import_obsidian8.Modal {
  constructor(plugin, task, existing = null, onAdded = null) {
    super(plugin.app);
    this.plugin = plugin;
    this.task = task;
    this.existing = existing;
    this.onAdded = onAdded;
  }
  onOpen() {
    const plugin = this.plugin, ex = this.existing, { contentEl } = this;
    this.setTitle(ex ? `Edit log entry: ${plugin.titleOf(ex)}` : `Progress note: ${plugin.titleOf(this.task)}`);
    contentEl.addClass("pn-logmodal");
    contentEl.addClass("pn-form");
    plugin.note("form-open", { kind: "LogEntry", edit: ex, task: this.task });
    const kinds = plugin.schema.valuesOf("LogEntry", "kind");
    const start = { title: ex ? plugin.text(ex, "title") || "" : "", date: ex ? plugin.text(ex, "date") || "" : "today", kind: ex ? plugin.text(ex, "kind") || "" : kinds[0] ?? "" };
    const tw = contentEl.createDiv({ cls: "pn-field" });
    tw.createEl("label", { text: "Title" });
    const ti = tw.createEl("input", { type: "text", cls: "pn-log-title", attr: { placeholder: "What is it about? (required)" } });
    ti.value = start.title;
    const ta = ex ? null : contentEl.createEl("textarea", { attr: { rows: 3, placeholder: "What happened? (Enter saves, Shift+Enter for a new line)" } });
    const row = contentEl.createDiv({ cls: "pn-logrow" });
    row.createSpan({ text: "Date " });
    const di = row.createEl("input", { type: "text", value: start.date });
    const cal = row.createEl("input", { type: "date", attr: { max: today(), tabindex: "-1" } });
    const shown2 = row.createSpan({ cls: "pn-date-shown" });
    row.createSpan({ text: "  Type " });
    const sel = row.createEl("select", { cls: "dropdown" });
    for (const t of kinds) sel.createEl("option", { text: t, value: t });
    if (start.kind && !kinds.includes(start.kind)) sel.createEl("option", { text: `\u26A0 ${start.kind}`, value: start.kind });
    sel.value = start.kind;
    const err = contentEl.createDiv({ cls: "pn-err" });
    const b = contentEl.createDiv({ cls: "pn-ask-btns" }).createEl("button", { text: "Save  (Enter)", cls: "mod-cta" });
    const check = () => {
      const d = parsePast(di.value);
      if (!d) {
        shown2.setText("");
        err.setText(`"${di.value}" is not a date I know. Try today, yesterday, fri, 3 days ago or 2026-11-25.`);
        return null;
      }
      if (d.isAfter(moment(), "day")) {
        shown2.setText("");
        err.setText(`No future dates: plans go in the due date, What's needed, or a "next" entry dated today.`);
        return null;
      }
      err.setText("");
      shown2.setText("\u2192 " + d.format("ddd D MMM YYYY"));
      return d;
    };
    di.oninput = check;
    cal.onchange = () => {
      di.value = cal.value;
      check();
    };
    check();
    let busy = false;
    const save = async () => {
      if (busy) return;
      const d = check();
      if (!d) {
        di.focus();
        return;
      }
      if (!ti.value.trim()) {
        err.setText("A title is needed.");
        ti.focus();
        return;
      }
      if (ta && !ta.value.trim()) {
        err.setText("Write something first.");
        ta.focus();
        return;
      }
      const v = { title: ti.value.trim(), date: d.format("YYYY-MM-DD"), kind: sel.value, text: ta?.value ?? "" };
      busy = true;
      try {
        if (ex) {
          if (await plugin.saveLogEntryEdit(ex, v, { ...start, text: "" })) {
            new import_obsidian8.Notice("Log entry saved");
            this.close();
          }
        } else {
          const id = await plugin.addLogEntry(this.task, v);
          if (id) {
            this.close();
            this.onAdded?.(id);
          }
        }
      } finally {
        busy = false;
      }
    };
    const onEnter = (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        void save();
      }
    };
    ti.addEventListener("keydown", onEnter);
    ta?.addEventListener("keydown", onEnter);
    di.addEventListener("keydown", onEnter);
    b.onclick = () => {
      void save();
    };
    setTimeout(() => ti.focus(), 0);
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/forms/TaskForm.ts
var import_obsidian12 = require("obsidian");

// src/forms/FormBase.ts
var import_obsidian11 = require("obsidian");

// src/dialogs/AskDialog.ts
var import_obsidian9 = require("obsidian");
var AskDialog = class extends import_obsidian9.ConfirmationModal {
  constructor(app, done) {
    super(app);
    this.done = done;
    this.answer = null;
  }
  onClose() {
    super.onClose();
    this.done(this.answer);
  }
};
function ask(plugin, title, text, buttons) {
  return new Promise((res) => {
    const m = new AskDialog(plugin.app, (a) => {
      plugin.note("ask-answer", { title, a });
      res(a);
    });
    m.setTitle(title);
    if (text) m.setContent(text);
    for (const [k, label, o = {}] of buttons) {
      if (o.cancel) {
        m.addCancelButton(label);
        continue;
      }
      m.addButton((b) => {
        b.setButtonText(label);
        if (o.warning) b.setWarning();
        else if (o.cta) b.setCta();
        b.onClick(() => {
          m.answer = k;
        });
      });
    }
    plugin.lastAsk = { title, text, buttons: buttons.map((b) => b[1]) };
    m.open();
  });
}

// src/concepts/transactions/errors.ts
var Refused = class extends Error {
  constructor(problems) {
    super(problems.map((p) => p.message).join(" "));
    this.problems = problems;
  }
};
var TrashFailed = class extends Error {
  constructor(path, what) {
    super(`${what} could not be moved to the system trash`);
    this.path = path;
  }
};

// src/forms/ListSuggest.ts
var import_obsidian10 = require("obsidian");
var ListSuggest = class extends import_obsidian10.AbstractInputSuggest {
  constructor(app, input, items, onPick, opts = {}) {
    super(app, input);
    this.items = items;
    this.onPick = onPick;
    this.options = opts;
    this.isOpen = false;
  }
  getSuggestions(q2) {
    q2 = q2.trim().toLowerCase();
    const all = this.items();
    let list = all.filter((i) => !q2 || i.label.toLowerCase().includes(q2));
    const exact = all.find((i) => normalizeText(i.title || i.label) === normalizeText(q2));
    if (exact) list = [exact, ...list.filter((i) => i !== exact)];
    list = list.slice(0, 12);
    if (this.options.allowNew && q2) list.push({ label: exact ? `+ Create another ${this.getValue().trim()}` : `+ New person: ${this.getValue().trim()}`, isNew: true, value: this.getValue().trim() });
    return list;
  }
  renderSuggestion(i, el) {
    el.createDiv({ text: i.label });
    if (i.subtitle) el.createDiv({ cls: "pn-sub", text: i.subtitle });
  }
  selectSuggestion(i) {
    this.onPick(i);
    this.close();
  }
  open() {
    super.open();
    this.isOpen = true;
  }
  close() {
    super.close();
    this.isOpen = false;
  }
};

// src/forms/FormBase.ts
var FormBase = class extends import_obsidian11.Modal {
  constructor(plugin) {
    super(plugin.app);
    // form fields whose property cannot be read (step 4c): shown as typed and read-only, never written (TODO 69)
    this.badKeys = /* @__PURE__ */ new Set();
    this.plugin = plugin;
    this.sugs = [];
    this.added = [];
    this.confirmed = false;
    this.draws = {};
  }
  // the value of a text-like property for a form, as typed when it cannot be read (and the field marked read-only)
  propText(id, prop, key = prop) {
    if (this.plugin.bad(id, prop)) {
      this.badKeys.add(key);
      return this.plugin.shown(id, prop);
    }
    return this.plugin.text(id, prop) || "";
  }
  markBad(el, key) {
    if (!this.badKeys.has(key)) return;
    el.disabled = true;
    el.addClass("pn-badinput");
    el.insertAdjacentElement("afterend", createDiv({ cls: "pn-badval pn-badnote", text: "This value can't be read. Fix it from the note's bar or in the YAML." }));
  }
  key(o) {
    return JSON.stringify(o, (k, x) => x && typeof x === "object" && !Array.isArray(x) && (x.id || x.name) ? x.id ? "i:" + x.id : "n:" + x.name : x);
  }
  dirty() {
    return this.key(this.values) !== this.key(this.start);
  }
  anyOpen() {
    return this.sugs.some((s) => s.isOpen);
  }
  close() {
    if (this.anyOpen()) {
      this.sugs.forEach((s) => s.isOpen && s.close());
      return;
    }
    if (this.confirmed || !this.dirty() || this.asking) return super.close();
    this.asking = true;
    ask(this.plugin, "Discard what you typed?", null, [["discard", "Discard", { warning: true }], ["keep", "Keep editing", { cancel: true }]]).then((a) => {
      this.asking = false;
      if (a === "discard") {
        this.confirmed = true;
        super.close();
      } else setTimeout(() => this.titleInput?.focus(), 0);
    });
  }
  field(label, parentEl = this.contentEl) {
    const w = parentEl.createDiv({ cls: "pn-field" });
    w.createEl("label", { text: label });
    return w;
  }
  text(wrap, key, placeholder) {
    const i = wrap.createEl("input", { type: "text", attr: { placeholder: placeholder || "" } });
    i.value = this.values[key] ?? "";
    i.oninput = () => {
      this.values[key] = i.value;
      this.errorElement?.setText("");
    };
    this.draws[key] = () => {
      i.value = this.values[key] ?? "";
    };
    this.markBad(i, key);
    return i;
  }
  label(r) {
    const plugin = this.plugin;
    return r.id ? plugin.isYou(r.id) ? "You" : plugin.titleOf(r.id) : r.name ? `${r.name} (new)` : "?";
  }
  // one-link field; `inherited` = what an empty field takes from elsewhere, shown as "X (from …)"
  single(wrap, key, itemsFn, placeholder, inherited, onSet) {
    const plugin = this.plugin, v = this.values, inp = wrap.createEl("input", { type: "text" });
    const draw = () => {
      const inh = !v[key] && inherited ? inherited() : null;
      inp.value = v[key] ? (v[key] === "+first" ? "(a new knowledge base)" : plugin.titleOf(v[key])) + (v[key] !== "+first" && plugin.archived(v[key]) ? " (archived)" : "") : inh || "";
      inp.toggleClass("pn-inherited", !!inh);
      inp.placeholder = placeholder;
    };
    draw();
    this.draws[key] = draw;
    this.sugs.push(new ListSuggest(this.app, inp, itemsFn, (i) => {
      v[key] = i.id;
      draw();
      onSet?.();
    }));
    inp.addEventListener("focus", () => {
      if (inp.hasClass("pn-inherited")) inp.select();
    });
    inp.addEventListener("change", () => {
      const t = inp.value.trim();
      if (!t || inp.hasClass("pn-inherited") && t === inherited?.()) {
        v[key] = null;
        draw();
        onSet?.();
        return;
      }
      const hit = itemsFn().find((i) => normalizeText(i.title || i.label) === normalizeText(t));
      if (hit) v[key] = hit.id;
      draw();
      onSet?.();
    });
    return inp;
  }
  // chips: people ({id} or {name}) when `people`, else ids
  chips(label, key, itemsFn, opts = {}) {
    const plugin = this.plugin, v = this.values, w = this.field(label), box = w.createDiv({ cls: "pn-chips" }), inp = createEl("input", { type: "text", attr: { placeholder: opts.placeholder || "Type a name" } });
    const lab = (x) => opts.people ? this.label(x) : plugin.titleOf(x) + (plugin.archived(x) && !this.includeArchive ? " (archived)" : "");
    if (opts.archBox) this.archBox(w.querySelector("label"));
    const draw = () => {
      box.querySelectorAll(".pn-chip").forEach((e) => e.remove());
      for (const r of v[key]) {
        const ch = createSpan({ cls: "pn-chip", text: lab(r) });
        const x = ch.createSpan({ cls: "pn-x", text: " \xD7" });
        x.onclick = () => {
          v[key] = v[key].filter((p) => p !== r);
          draw();
          opts.onChange?.();
        };
        box.insertBefore(ch, inp);
      }
    };
    box.appendChild(inp);
    draw();
    this.draws[key] = draw;
    const has = (id) => v[key].some((r) => (opts.people ? r.id : r) === id);
    this.sugs.push(new ListSuggest(this.app, inp, () => itemsFn().filter((i) => !has(i.id)), (i) => {
      const r = opts.people ? i.isNew ? { name: i.value } : { id: i.id } : i.id;
      if (opts.one) v[key] = [r];
      else v[key].push(r);
      inp.value = "";
      draw();
      opts.onChange?.();
    }, { allowNew: !!opts.people }));
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !inp.value && v[key].length) {
        v[key].pop();
        draw();
        opts.onChange?.();
      }
    });
    return w;
  }
  // the archive check box of a form (tools follow the open page): ticked, its project and area boxes offer
  // archived ones too. It starts ticked when the form is opened from an archived page
  archBox(labelEl) {
    const lab = createEl("label", { cls: "pn-formarch" }), cb = lab.createEl("input", { type: "checkbox" });
    labelEl.insertAdjacentElement("beforebegin", lab);
    cb.checked = !!this.includeArchive;
    lab.appendText(" archive");
    lab.setAttr("aria-label", "Offer archived projects and areas too");
    cb.onchange = () => {
      this.includeArchive = cb.checked;
      for (const d of Object.values(this.draws)) d();
    };
  }
  personItems() {
    const plugin = this.plugin;
    return () => plugin.people().map((id) => ({ label: plugin.isYou(id) ? `You (${plugin.titleOf(id)})` : plugin.titleOf(id), title: plugin.titleOf(id), id }));
  }
  containerItems(names, exclude) {
    const plugin = this.plugin;
    return () => plugin.containers(names, !!this.includeArchive).filter((id) => id !== exclude).map((id) => ({ label: plugin.titleOf(id) + (plugin.archived(id) ? " (archived)" : ""), title: plugin.titleOf(id), id, sub: names.length > 1 ? TYPE_LABEL[plugin.nameOf(id)] : "" }));
  }
  // forms follow the open page: opened from an archived page, the archive box starts ticked
  pageArchived() {
    const cur = this.plugin.mainFile()?.basename;
    return !!cur && !!this.plugin.nameOf(cur) && this.plugin.archived(cur);
  }
  footer(another) {
    const c = this.contentEl;
    this.errorElement = c.createDiv({ cls: "pn-err" });
    const foot = c.createDiv({ cls: "pn-foot" });
    this.addedElement = foot.createDiv({ cls: "pn-added" });
    const btns = foot.createDiv({ cls: "pn-ask-btns" });
    if (another) addButton(btns, "Save and add another  (Ctrl+Enter)", () => this.submit(true));
    addButton(btns, "Save  (Enter)", () => this.submit(false), "mod-cta");
    this.modalEl.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" || e.isComposing || this.anyOpen()) return;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        this.submit(another);
        return;
      }
      if (["TEXTAREA", "BUTTON", "SELECT"].includes(e.target.tagName)) return;
      e.preventDefault();
      this.submit(false);
    });
  }
  showError(e) {
    if (e instanceof Refused) this.errorElement.setText(e.problems.map((p) => p.message).join(" "));
    else if (!e.rolledBack) {
      console.error(e);
      this.errorElement.setText("Could not save: " + e.message);
    } else this.errorElement.setText("Could not save; nothing was changed. " + e.message);
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/forms/TaskForm.ts
var TaskForm = class extends FormBase {
  constructor(plugin, ctx = {}, existing = null) {
    super(plugin);
    this.context = ctx;
    this.existing = existing;
  }
  initial() {
    const plugin = this.plugin, ex = this.existing;
    if (ex) {
      const status = !plugin.doneKnown(ex) || plugin.bad(ex, "status") ? (this.badKeys.add("status"), plugin.bad(ex, "status") ? plugin.shown(ex, "status") : `done: ${plugin.shown(ex, "done")}`) : plugin.isDone(ex) ? plugin.text(ex, "status") === "cancelled" ? "cancelled" : "done" : plugin.text(ex, "status") || "open";
      return { title: this.propText(ex, "title"), homes: plugin.store.targets("TaskIn", ex), meeting: plugin.store.target("TaskFromMeeting", ex), owners: plugin.ownersOf(ex).map((id) => ({ id })), notify: plugin.notifyOf(ex).map((id) => ({ id })), related: plugin.store.targets("RelatedTo", ex), due: this.propText(ex, "due"), status, target: this.propText(ex, "target"), priority: this.propText(ex, "priority"), branch: this.propText(ex, "branch"), needed: "" };
    }
    const c = this.context, y = plugin.you();
    const owners = c.owners ? c.owners.map((id) => ({ id })) : !c.parent && y ? [{ id: y }] : [];
    return { title: c.title || "", homes: [...c.homes || []], meeting: c.meeting || null, owners, notify: (c.notify || []).map((id) => ({ id })), related: [], due: "", status: "open", target: "", priority: "", branch: "", needed: "" };
  }
  onOpen() {
    const plugin = this.plugin, c = this.contentEl, ex = this.existing;
    c.addClass("pn-form");
    this.values = this.initial();
    this.start = this.initial();
    const v = this.values;
    const parent = ex ? plugin.parentOf(ex) : this.context.parent || null;
    this.parent = parent;
    this.includeArchive = this.pageArchived();
    this.setTitle(ex ? "Edit task" : parent ? `New subtask of ${plugin.titleOf(parent)}` : this.context.meeting ? `Action item: ${plugin.titleOf(this.context.meeting)}` : "New task");
    plugin.note("form-open", { kind: "task", parent, edit: ex });
    const ti = this.titleInput = this.text(this.field("Title"), "title", "What needs doing?");
    if (parent) c.createDiv({ cls: "pn-sub", text: `Part of: ${[...plugin.ancestors(parent).reverse(), parent].map((a) => plugin.titleOf(a)).join(" \u203A ")}` });
    if (parent) {
      const hs = plugin.containersOf(parent);
      c.createDiv({ cls: "pn-sub", text: `Projects and areas: ${hs.length ? hs.map((h) => plugin.titleOf(h)).join(", ") : "none"} (from the parent)` });
    } else {
      const hw = this.chips("Projects and areas", "homes", this.containerItems(["Project", "Area"]), { placeholder: "Type a project or area", archBox: true, onChange: () => this.draws.inh?.() });
      const inh = hw.createDiv({ cls: "pn-sub" });
      this.draws.inh = () => {
        const mh = !v.homes.length && v.meeting ? plugin.ownParentsOf(v.meeting) : [];
        inh.setText(mh.length ? `Uses the meeting's: ${mh.map((h) => plugin.titleOf(h)).join(", ")}` : !v.homes.length ? "None: listed in Warnings" : "");
      };
      this.draws.inh();
    }
    const r1 = c.createDiv({ cls: "pn-pair" });
    this.single(this.field("Meeting", r1), "meeting", () => plugin.byDateDesc(plugin.ofName("Meeting", !!this.includeArchive)).map((id) => ({ label: `${plugin.titleOf(id)}`, title: plugin.titleOf(id), id, sub: plugin.bad(id, "date") ? `\u26A0 ${plugin.shown(id, "date")}` : formatDate(plugin.text(id, "date")) })), "None", null, () => this.draws.inh?.());
    const r2 = c.createDiv({ cls: "pn-pair" });
    const dw = this.field("Due", r2), drow = dw.createDiv({ cls: "pn-daterow" });
    const di = drow.createEl("input", { type: "text", attr: { placeholder: "fri, next week, 12/4, in 3 days" } });
    di.value = v.due;
    const cal = drow.createEl("input", { type: "date", attr: { tabindex: "-1" } });
    const dshown = dw.createDiv({ cls: "pn-date-shown" });
    this.markBad(di, "due");
    if (this.badKeys.has("due")) cal.disabled = true;
    const checkDue = () => {
      if (this.badKeys.has("due")) return true;
      const r = parseDue(di.value);
      if (r.empty) {
        v.due = "";
        dshown.setText("");
        return true;
      }
      if (r.bad) {
        dshown.setText(`"${di.value}" is not a date I know`);
        dshown.addClass("is-bad");
        return false;
      }
      dshown.removeClass("is-bad");
      v.due = r.date.format("YYYY-MM-DD");
      dshown.setText("\u2192 " + r.date.format("ddd D MMM YYYY") + (r.date.isBefore(moment(), "day") ? " (in the past)" : ""));
      return true;
    };
    di.oninput = checkDue;
    cal.onchange = () => {
      di.value = cal.value;
      checkDue();
    };
    checkDue();
    this.start.due = v.due;
    this.checkDue = checkDue;
    const sel = this.field("Status", r2).createEl("select", { cls: "dropdown" });
    for (const s of ["open", ...plugin.settings.statuses.filter((x) => x !== "cancelled"), "done", "cancelled"]) sel.createEl("option", { text: s, value: s });
    if (this.badKeys.has("status")) sel.createEl("option", { text: `\u26A0 ${v.status}`, value: v.status });
    sel.value = v.status;
    sel.onchange = () => {
      v.status = sel.value;
    };
    this.markBad(sel, "status");
    const ow = this.chips(parent ? "Owner" : "Owners", "owners", this.personItems(), { people: true, one: !!parent });
    if (parent && !ex) {
      const po = plugin.ownersOf(parent);
      if (po.length) {
        const hint = ow.createDiv({ cls: "pn-pick-from" });
        hint.appendText("Parent's owners: ");
        for (const p of po) addButton(hint, plugin.label(p), () => {
          v.owners = [{ id: p }];
          this.draws.owners();
        }, "pn-chipbtn");
      }
    }
    const wi = this.field("Waiting on (shortcut)").createEl("input", { type: "text", attr: { placeholder: "Who you are waiting on: sets the owner and adds You to Notify when done" } });
    this.sugs.push(new ListSuggest(this.app, wi, () => plugin.people().filter((x) => !plugin.isYou(x)).map((id) => ({ label: plugin.titleOf(id), title: plugin.titleOf(id), id })), (i) => {
      v.owners = [i.isNew ? { name: i.value } : { id: i.id }];
      const y = plugin.you();
      if (y && !v.notify.some((r) => r.id === y)) v.notify.push({ id: y });
      wi.value = "";
      this.draws.owners();
      this.draws.notify();
    }, { allowNew: true }));
    this.chips("Notify when done", "notify", this.personItems(), { people: true });
    if (!parent) this.chips("Related to (other projects and areas)", "related", this.containerItems(["Project", "Area"]), { placeholder: "Type a project or area" });
    const r3 = c.createDiv({ cls: "pn-pair" });
    this.text(this.field("Estimated completion", r3), "target", "FY2027 Q3 or a date");
    const prs = this.field("Priority", r3).createEl("select", { cls: "dropdown" });
    for (const x of PRIORITIES) prs.createEl("option", { text: x || "\u2014", value: x });
    if (this.badKeys.has("priority")) prs.createEl("option", { text: `\u26A0 ${v.priority}`, value: v.priority });
    prs.value = v.priority;
    prs.onchange = () => {
      v.priority = prs.value;
    };
    this.markBad(prs, "priority");
    this.text(this.field("Git branch", r3), "branch", "");
    let nta = null;
    if (!ex) {
      nta = this.field("What's needed").createEl("textarea", { attr: { rows: 2, placeholder: "Optional. Enter for a new line." } });
      nta.oninput = () => {
        v.needed = nta.value;
      };
    }
    this.footer(!ex);
    this.reset = () => {
      const keep = { homes: [...v.homes], meeting: v.meeting };
      Object.assign(v, this.initial(), keep);
      this.start = { ...this.initial(), ...keep };
      di.value = "";
      checkDue();
      if (nta) nta.value = "";
      prs.value = "";
      sel.value = "open";
      for (const d of Object.values(this.draws)) d();
      ti.focus();
    };
    setTimeout(() => {
      ti.focus();
      if (ti.value) ti.setSelectionRange(ti.value.length, ti.value.length);
    }, 0);
  }
  async submit(another) {
    if (this.busy) return;
    const plugin = this.plugin, v = this.values;
    if (!v.title.trim()) {
      this.errorElement.setText("A title is needed.");
      this.titleInput.focus();
      return;
    }
    if (!this.checkDue()) {
      this.errorElement.setText("The due date is not a date I know.");
      return;
    }
    this.busy = true;
    try {
      if (this.existing) {
        const ok = await plugin.saveTaskEdit(this.existing, { ...v, title: v.title.trim() }, this.start);
        if (!ok) return;
        new import_obsidian12.Notice("Task saved");
        this.confirmed = true;
        this.close();
        return;
      }
      const id = await plugin.createTask({ ...v, title: v.title.trim(), parent: this.context.parent || null, homes: this.parent ? [] : v.homes }, { ask: true });
      if (!id) return;
      plugin.afterCreate(id);
      if (another) {
        this.added.push(v.title.trim());
        this.addedElement.setText(`Added ${this.added.length}: ${this.added.join(" \xB7 ")}`);
        this.reset();
      } else {
        this.confirmed = true;
        this.close();
      }
    } catch (e) {
      this.showError(e);
    } finally {
      this.busy = false;
    }
  }
};

// src/views/Dashboard.ts
function Dashboard(block) {
  const plugin = block.plugin, id = block.id, name = plugin.nameOf(id);
  if (!name) {
    const out = plugin.store.outsideName(id);
    if (out) block.root.createDiv({ cls: "pn-empty pn-not-in-prototype", text: `${capitalize(TYPE_LABEL[out] || out)}: ${NOT_IN_PROTOTYPE}` });
    else block.root.createDiv({ cls: "pn-err", text: "This block belongs on a Project Notebook note." });
    return;
  }
  block.part(null, () => {
    const es = plugin.propErrors(id);
    return es.length ? es : null;
  }, (es, el) => drawPropErrors(plugin, id, es, el), { className: "pn-errbar" });
  block.part(null, () => factsSpecification(plugin, id), (s, el) => drawFacts(plugin, id, s, el), { className: "pn-facts" });
  if (name === "Task") {
    block.list("Subtasks", { list: "subtasks" });
    return;
  }
  if (name === "LogEntry") return;
  if (name === "Project") {
    block.part(null, () => projectTop(plugin, id), (s, el) => drawProjectTop(plugin, id, s, el), { className: "pn-nextbox" });
    block.list("Tasks", { list: "home" });
    meetingsPart(block, id);
    knowledgePart(block, id);
    block.part("People", () => ({ inv: plugin.store.targets("ProjectPerson", id), rel: plugin.relatedPeople(id) }), (s, el) => {
      const a = el.createDiv();
      a.createSpan({ cls: "pn-k", text: "Involved: " });
      linksTo(plugin, a, s.inv, "nobody yet");
      addButton(a, "+ Add person", () => plugin.pickPeople(id));
      const b = el.createDiv();
      b.createSpan({ cls: "pn-k", text: "Related: " });
      linksTo(plugin, b, s.rel, "nobody");
    });
    block.list("Related work", { list: "related", show: "open" }, { hideEmpty: true });
    return;
  }
  if (name === "Area") {
    block.part("Projects", () => {
      const own = plugin.projectsIn(id, true), rel = plugin.relatedProjectsIn(id).filter((p) => !own.includes(p)), a = archiveSplit(block, "projects", [...own, ...rel]);
      return { a, rows: a.ids.map((p) => projectRow(plugin, p, id, rel.includes(p))) };
    }, (s, el, part) => {
      if (!s.rows.length) emptyHint(plugin, el, "No projects in this area yet.", "+ New project", () => plugin.openNewForm("Project", { areas: [id] }));
      else drawTable(plugin, el, ["Project", "How", "Also in", "Next action", "Open tasks", "Next due"], s.rows, part);
      archiveSwitch(block, "projects", el, s.a);
      addButton(el, "+ New project", () => plugin.openNewForm("Project", { areas: [id] }), "pn-add");
    });
    block.list("Routine work", { list: "home" });
    meetingsPart(block, id);
    knowledgePart(block, id);
    block.list("Related work", { list: "related", show: "open" }, { hideEmpty: true });
    return;
  }
  if (name === "Meeting") {
    block.part("Attendance", () => ({ rows: plugin.attendance(id).map((a) => [a.person, plugin.label(a.person), a.status]), locked: plugin.isMeetingLocked(id) }), (s, el) => {
      const tb = el.createEl("table", { cls: "pn-ntable" });
      for (const [pid, , st] of s.rows) {
        const tr = tb.createEl("tr");
        linkTo(plugin, tr.createEl("td"), pid);
        tr.createEl("td", { text: st });
        const td = tr.createEl("td");
        if (st !== "absent") addButton(td, "Mark absent", () => plugin.setAttendance(id, pid, "absent"), "pn-tbtn");
        else addButton(td, "Was there", () => plugin.setAttendance(id, pid, "invited"), "pn-tbtn");
        addButton(td, "Remove", () => plugin.setAttendance(id, pid, "remove"), "pn-tbtn");
      }
      if (!s.rows.length) el.createDiv({ cls: "pn-empty", text: "Nobody invited yet." });
      const row = el.createDiv({ cls: "pn-btnrow" });
      addButton(row, "+ Invite", () => plugin.pickPerson(`Invite to ${plugin.titleOf(id)}`, (pid) => plugin.setAttendance(id, pid, "invited")));
      addButton(row, "+ Add someone who came (extra)", () => plugin.pickPerson(`Who came to ${plugin.titleOf(id)} without an invitation?`, (pid) => plugin.setAttendance(id, pid, "extra")));
      if (s.locked && plugin.text(id, "date")) row.createSpan({ cls: "pn-sub", text: ` The record opens on ${formatDate(plugin.text(id, "date"))}.` });
    });
    block.list("Action items", { list: "meeting", show: "all" });
    return;
  }
  if (name === "Person") {
    block.list("Open tasks they own", { list: "personOwns", show: "open" });
    block.list("Tasks to tell them about", { list: "personNotify", show: "open" }, { hideEmpty: true });
    if (!inPrototype("Meeting")) notInPrototype(block, "Meetings");
    else block.part("Meetings", () => {
      const all = plugin.byDateDesc(plugin.store.sources("Attendance", id).filter((m) => plugin.attended(m).includes(id))), a = archiveSplit(block, "meetings", all), ms = a.ids.slice(0, 20);
      return all.length ? { a, rows: ms.map((m) => ({ id: m, cells: [readValue(plugin, m, "date", formatDate), { id: m }] })) } : null;
    }, (s, el, part) => {
      if (s.rows.length) drawTable(plugin, el, ["Date", "Meeting"], s.rows, part);
      archiveSwitch(block, "meetings", el, s.a);
    });
    block.part("Projects", () => {
      const inv = plugin.store.sources("ProjectPerson", id), seen = /* @__PURE__ */ new Set();
      for (const t of plugin.tasks()) if (!plugin.isDone(t) && (plugin.ownersOf(t).includes(id) || plugin.notifyOf(t).includes(id))) for (const h of plugin.containersOf(t)) seen.add(h);
      const all = plugin.byTitle([.../* @__PURE__ */ new Set([...inv, ...seen])].filter((h) => plugin.nameOf(h) === "Project")), a = archiveSplit(block, "projects", all);
      return all.length ? { a, rows: a.ids.map((p) => ({ id: p, cells: [{ id: p }, inv.includes(p) ? "involved" : "seen through tasks"] })) } : null;
    }, (s, el, part) => {
      if (s.rows.length) drawTable(plugin, el, ["Project", "How"], s.rows, part);
      archiveSwitch(block, "projects", el, s.a);
    });
    return;
  }
}
var inPrototype = (name) => IN_DATABASE.includes(name);
function notInPrototype(block, heading) {
  block.part(heading, () => ({ out: true }), (s, el) => {
    el.createDiv({ cls: "pn-empty pn-not-in-prototype", text: `${heading ?? "This page"}: ${NOT_IN_PROTOTYPE}` });
  });
}
function meetingsPart(block, host) {
  const plugin = block.plugin;
  if (!inPrototype("Meeting")) {
    notInPrototype(block, "Meetings");
    return;
  }
  block.part("Meetings", () => {
    const a = archiveSplit(block, "meetings", plugin.meetingsOf(host)), ms = a.ids, now = today(), g = meetingGroups(plugin, ms, now);
    return { a, up: g.up, past: g.past.slice(0, 10), more: Math.max(0, g.past.length - 10), bad: g.bad };
  }, (s, el, part) => {
    const row = (m) => ({ id: m, cells: [readValue(plugin, m, "date", formatDate), { id: m }, String(plugin.store.sources("TaskFromMeeting", m).filter((t) => !plugin.isDone(t)).length || "")] });
    if (!s.up.length && !s.past.length && !s.bad.length) emptyHint(plugin, el, "No meetings yet.", "+ New meeting", () => plugin.openNewForm("Meeting", { homes: [host] }));
    if (s.up.length) {
      el.createDiv({ cls: "pn-ngroup", text: "Coming up" });
      drawTable(plugin, el, ["Date", "Meeting", "Open action items"], s.up.map(row), part);
    }
    if (s.past.length) {
      el.createDiv({ cls: "pn-ngroup", text: "Past" });
      drawTable(plugin, el, ["Date", "Meeting", "Open action items"], s.past.map(row), part);
      if (s.more) el.createDiv({ cls: "pn-sub", text: `and ${s.more} older (Meetings page)` });
    }
    if (s.bad.length) {
      el.createDiv({ cls: "pn-ngroup", text: "Date can't be read" });
      drawTable(plugin, el, ["Date", "Meeting", "Open action items"], s.bad.map(row), part);
    }
    archiveSwitch(block, "meetings", el, s.a);
    if (s.up.length || s.past.length || s.bad.length) addButton(el, "+ New meeting", () => plugin.openNewForm("Meeting", { homes: [host] }), "pn-add");
  });
}
function knowledgePart(block, host) {
  const plugin = block.plugin;
  if (!KNOWLEDGE.some(inPrototype)) {
    notInPrototype(block, "Knowledge");
    return;
  }
  block.part("Knowledge", () => {
    const k = plugin.knowledgeOf(host), a = archiveSplit(block, "knowledge", k.items), r = archiveSplit(block, "knowledge", k.related);
    return { a: { hidden: a.hidden + r.hidden, show: a.show }, items: a.ids, rel: r.ids };
  }, (s, el, part) => {
    if (!s.items.length && !s.rel.length) emptyHint(plugin, el, "No knowledge yet.");
    if (s.items.length) {
      const ul = el.createEl("ul");
      for (const i of s.items) {
        const li = ul.createEl("li");
        linkTo(plugin, li, i);
        li.createSpan({ cls: "pn-sub", text: " " + KNOWLEDGE_LABEL[plugin.nameOf(i)] });
        part.shown.add(i);
      }
    }
    if (s.rel.length) {
      el.createDiv({ cls: "pn-ngroup", text: "Related knowledge" });
      const ul = el.createEl("ul");
      for (const i of s.rel) {
        const li = ul.createEl("li");
        linkTo(plugin, li, i);
        li.createSpan({ cls: "pn-sub", text: " " + KNOWLEDGE_LABEL[plugin.nameOf(i)] + " \xB7 related" });
        part.shown.add(i);
      }
    }
    archiveSwitch(block, "knowledge", el, s.a);
    addButton(el, "+ Add knowledge", (e) => plugin.knowledgeMenu(e, { homes: [host] }), "pn-add");
  });
}
function projectTop(plugin, id) {
  const na = plugin.nextAction(id);
  return { na: na ? [na.id, plugin.titleOf(na.id), na.picked] : null, left: readValue(plugin, id, "left_off"), leftOn: readValue(plugin, id, "left_off_on", shortDate), arch: plugin.archived(id) };
}
function drawProjectTop(plugin, id, s, el) {
  const a = el.createDiv();
  a.createSpan({ cls: "pn-k", text: "Next action: " });
  if (s.na) {
    linkTo(plugin, a, s.na[0], s.na[1]);
    a.createSpan({ cls: "pn-sub", text: s.na[2] ? "  (picked)" : "  (worked out from the order)" });
  } else a.appendText("nothing open");
  addButton(a, s.na?.[2] ? "Change or clear" : "Pick", () => plugin.pickNextAction(id), "pn-tbtn");
  const b = el.createDiv();
  b.createSpan({ cls: "pn-k", text: "Where I left off: " });
  if (s.left) drawValue(b, s.left);
  else b.appendText("\u2014");
  if (s.leftOn) {
    const sp = b.createSpan({ cls: "pn-sub", text: "  (" });
    drawValue(sp, s.leftOn);
    sp.appendText(")");
  }
  if (!s.arch && !Array.isArray(s.left)) addButton(b, "Write", () => new TextDialog(plugin, `Where I left off: ${plugin.titleOf(id)}`, s.left, (v) => plugin.writeLeftOff(id, v)).open(), "pn-tbtn");
}
function factsSpecification(plugin, id) {
  const n = plugin.nameOf(id), s = { objectName: n, archived: plugin.archived(id), ownMark: plugin.ownMark(id) };
  if (s.archived && !s.ownMark) s.holders = plugin.parentsOf(id);
  if (n === "Task") {
    const homes = plugin.containersOf(id), pe = plugin.store.outEdges("SubtaskOf", id)[0];
    s.homes = homes;
    s.derived = !plugin.parentOf(id) && !plugin.store.targets("TaskIn", id).length && homes.length > 0;
    s.ancestors = plugin.ancestors(id).reverse();
    if (pe && !plugin.exists(pe.to)) s.gone = [pe.to, plugin.titleOf(pe.to, pe.text)];
    s.owners = plugin.ownersOf(id);
    s.notify = plugin.notifyOf(id);
    s.related = plugin.store.targets("RelatedTo", id);
    s.meeting = plugin.store.target("TaskFromMeeting", id);
    const c = plugin.counts(id);
    s.count = c.total ? `${c.done}/${c.total} subtasks done` : "";
    const pos = plugin.positions(id);
    s.positions = pos.map((x) => `step ${x.step} of ${x.total}${pos.length > 1 ? " in " + plugin.titleOf(x.owner) : ""}`).join(" \xB7 ");
    s.splitOrBlock = plugin.splitOrBlock(id);
    s.status = !plugin.doneKnown(id) ? `\u26A0 done: ${plugin.shown(id, "done")}` : plugin.bad(id, "status") ? `\u26A0 ${plugin.shown(id, "status")}` : plugin.isDone(id) ? plugin.text(id, "status") === "cancelled" ? "cancelled" : "done" : plugin.text(id, "status") || "open";
    s.due = readValue(plugin, id, "due", formatDate);
    s.wait = plugin.waitLabel(id);
    s.relatedTo = plugin.store.outEdges("RelatedTo", id).filter((e) => !plugin.exists(e.to)).map((e) => [e.to, e.text]);
  } else if (n === "Project") {
    s.areas = plugin.areasOf(id);
    s.relAreas = plugin.relatedAreasOf(id);
    s.scope = plugin.bad(id, "scope") ? [plugin.shown(id, "scope"), true] : plugin.text(id, "scope") || "work";
    s.startedSet = !!plugin.text(id, "started") || plugin.bad(id, "started");
    s.started = s.startedSet ? readValue(plugin, id, "started", formatDate) : plugin.bad(id, "created") ? "" : formatDate((plugin.text(id, "created") || "").slice(0, 10));
  } else if (n === "Meeting") {
    s.date = readValue(plugin, id, "date", formatDate);
    s.time = readValue(plugin, id, "time");
    s.homes = plugin.ownParentsOf(id);
    s.related = plugin.store.targets("RelatedTo", id);
    s.locked = plugin.isMeetingLocked(id) && !plugin.bad(id, "date");
  } else if (n === "LogEntry") {
    s.task = plugin.store.target("LogEntryOf", id);
    s.date = readValue(plugin, id, "date", formatDate);
    s.kind = readValue(plugin, id, "kind");
  } else if (n === "Person") {
    s.you = plugin.isYou(id);
    s.bits = ["role", "org", "email", "phone"].map((k) => readValue(plugin, id, k)).filter((v) => v !== "");
  } else if (KNOWLEDGE.includes(n)) {
    s.homes = plugin.ownParentsOf(id);
    s.knowledgeFor = plugin.store.targets("KnowledgeFor", id);
    s.url = readValue(plugin, id, "url");
    s.path = readValue(plugin, id, "path");
    s.lastReviewed = readValue(plugin, id, "last_reviewed", formatDate);
  }
  return s;
}
function drawFacts(plugin, id, s, box) {
  const n = s.objectName, line = box.createDiv({ cls: "pn-crumbs" }), meta = box.createDiv({ cls: "pn-pagemeta" });
  const bit = (label, fn) => {
    const sp = meta.createSpan({ cls: "pn-bit" });
    if (label) sp.createSpan({ cls: "pn-k", text: label + " " });
    fn(sp);
  };
  line.createSpan({ cls: "pn-type", text: capitalize(TYPE_LABEL[n]) });
  if (s.archived) {
    const t = line.createSpan({ cls: "pn-tag is-archived", text: "archived" });
    if (s.holders) t.setAttr("title", `Archived because ${s.holders.map((h) => plugin.titleOf(h)).join(", ")} ${s.holders.length === 1 ? "is" : "are"} archived`);
  }
  if (n === "Task") {
    if (s.homes.length) {
      line.appendText(" in ");
      s.homes.forEach((h, i) => {
        if (i) line.appendText(", ");
        linkTo(plugin, line, h);
      });
      if (s.derived) line.createSpan({ cls: "pn-sub", text: " (from the meeting)" });
    }
    for (const a of s.ancestors) {
      line.appendText(" \u203A ");
      linkTo(plugin, line, a);
    }
    if (s.gone) {
      line.appendText(" \u203A ");
      linkTo(plugin, line, s.gone[0], s.gone[1]);
    }
    if (!s.homes.length && !s.gone) line.createSpan({ cls: "pn-sub", text: " \xB7 no project or area (Warnings)" });
    bit("Status:", (sp) => sp.appendText(s.status));
    bit("Owners:", (sp) => linksTo(plugin, sp, s.owners, "nobody"));
    if (s.notify.length) bit("Notify when done:", (sp) => linksTo(plugin, sp, s.notify));
    if (s.meeting) bit("From:", (sp) => linkTo(plugin, sp, s.meeting));
    if (s.related.length || s.relatedTo.length) bit("Related to:", (sp) => {
      linksTo(plugin, sp, s.related, "");
      for (const [x, t] of s.relatedTo) {
        sp.appendText(" ");
        linkTo(plugin, sp, x, t);
      }
    });
    if (s.due) bit("Due:", (sp) => drawValue(sp, s.due));
    if (s.splitOrBlock) bit(null, (sp) => sp.appendText(s.splitOrBlock === "block" ? "blocks the parent" : "split of the work"));
    if (s.wait) bit(null, (sp) => sp.createSpan({ cls: "pn-tag " + (s.wait[0] === "blocked by" ? "is-blocked" : "is-wait"), text: s.wait.join(" ") }));
    if (s.count) bit(null, (sp) => sp.appendText(s.count));
    if (s.positions) bit(null, (sp) => sp.appendText(s.positions));
  }
  if (n === "Project") {
    bit("Areas:", (sp) => linksTo(plugin, sp, s.areas, "none"));
    if (s.relAreas.length) bit("Related areas:", (sp) => linksTo(plugin, sp, s.relAreas));
    bit("Scope:", (sp) => drawValue(sp, s.scope));
    bit("Started:", (sp) => {
      drawValue(sp, s.started);
      if (!s.startedSet) sp.appendText(" (created)");
    });
  }
  if (n === "Meeting") {
    bit(null, (sp) => {
      drawValue(sp, s.date);
      if (s.time) {
        sp.appendText(" ");
        drawValue(sp, s.time);
      }
    });
    bit("In:", (sp) => linksTo(plugin, sp, s.homes, "no project or area"));
    if (s.related.length) bit("Related to:", (sp) => linksTo(plugin, sp, s.related));
    bit(null, (sp) => sp.appendText(s.locked ? "planned (record opens on the day)" : "held"));
  }
  if (n === "LogEntry") {
    line.appendText(" of ");
    if (s.task) linkTo(plugin, line, s.task);
    else line.createSpan({ cls: "pn-sub", text: "no task" });
    bit("Date:", (sp) => drawValue(sp, s.date));
    bit("Type:", (sp) => drawValue(sp, s.kind));
  }
  if (n === "Person") {
    if (s.you) bit(null, (sp) => sp.createSpan({ cls: "pn-tag", text: "You" }));
    if (s.bits.length) bit(null, (sp) => s.bits.forEach((b, i) => {
      if (i) sp.appendText(" \xB7 ");
      drawValue(sp, b);
    }));
  }
  if (KNOWLEDGE.includes(n)) {
    bit("In:", (sp) => linksTo(plugin, sp, s.homes, "no project or area"));
    if (s.knowledgeFor.length) bit("Related to:", (sp) => linksTo(plugin, sp, s.knowledgeFor));
    const url = s.url, path = s.path;
    if (Array.isArray(url)) bit(null, (sp) => drawValue(sp, url));
    else if (url) bit(null, (sp) => {
      const a = sp.createEl("a", { cls: "external-link", text: url, href: url });
      a.target = "_blank";
    });
    if (Array.isArray(path)) bit("Path:", (sp) => drawValue(sp, path));
    else if (path) bit("Path:", (sp) => {
      sp.createEl("code", { text: path });
      addButton(sp, "Copy", async () => {
        await navigator.clipboard.writeText(path);
        new import_obsidian13.Notice("Path copied");
      }, "pn-tbtn");
    });
    if (s.lastReviewed) bit("Last reviewed:", (sp) => drawValue(sp, s.lastReviewed));
  }
  const act = box.createDiv({ cls: "pn-pageacts" });
  if (s.archived) addButton(act, "Restore\u2026", () => plugin.restore(id), "mod-cta");
  else addButton(act, "\u270E Edit", () => plugin.openEdit(id));
  if (n === "Task") {
    addButton(act, "+ Subtask", () => new TaskForm(plugin, { parent: id }).open());
    if (!s.archived) addButton(act, "Progress note", () => new LogForm(plugin, id).open());
    addButton(act, "Move under\u2026", () => plugin.pickParent(id));
    addButton(act, "Related to\u2026", () => plugin.pickRelated(id));
  }
  if (n === "Project" || n === "Area") {
    addButton(act, "+ Task", () => new TaskForm(plugin, { homes: [id] }).open());
    addButton(act, "+ Meeting", () => plugin.openNewForm("Meeting", { homes: [id] }));
    if (n === "Area") addButton(act, "+ Project", () => plugin.openNewForm("Project", { areas: [id] }));
    addButton(act, "+ Knowledge", (e) => plugin.knowledgeMenu(e, { homes: [id] }));
  }
  if (n === "Meeting") addButton(act, "+ Action item", () => new TaskForm(plugin, { meeting: id }).open());
  if (n === "Person" && !s.you) addButton(act, "+ Task for them", () => new TaskForm(plugin, { owners: [id] }).open());
  if (KNOWLEDGE.includes(n)) addButton(act, "Related to\u2026", () => plugin.pickKnowledgeFor(id));
  addButton(act, "\u22EF", (e) => plugin.objectMenu(id, e));
}

// src/views/Index.ts
function includeArchive(block, bar) {
  const lab = bar.createEl("label", { cls: "pn-donesw" }), cb = lab.createEl("input", { type: "checkbox" });
  lab.appendText(" Include archive");
  cb.onchange = () => {
    block.state.includeArchive = cb.checked;
    block.update(true);
  };
}
function Index(block) {
  const plugin = block.plugin, key = plugin.pageKeyOf(block.id);
  if (key === "home") {
    block.part(null, () => plugin.settings.setupDone ? null : { setup: true }, (s, el) => emptyHint(plugin, el, "Project Notebook is not set up yet.", "Set it up", () => plugin.openSetup()));
    block.part("Work projects", () => {
      const ps = plugin.containers(["Project"]).filter((p) => plugin.isWorkProject(p));
      return { rows: ps.map((p) => {
        const na = plugin.nextAction(p), lo = readValue(plugin, p, "left_off"), on = plugin.text(p, "left_off_on");
        return { id: p, cells: [{ id: p }, na ? { id: na.id } : "\u2014", Array.isArray(lo) ? lo : lo ? `${lo}${on ? " (" + shortDate(on) + ")" : ""}` : ""] };
      }) };
    }, (s, el, part) => {
      if (!s.rows.length) emptyHint(plugin, el, "No projects yet.", "+ New project", () => plugin.openNewForm("Project", {}));
      else drawTable(plugin, el, ["Project", "Next action", "Where I left off"], s.rows, part);
    });
    block.list("Open", { list: "open", show: "open", empty: "Nothing here yet." });
    block.list("Needed by others", { list: "neededByOthers", show: "open" }, { hideEmpty: true });
    block.list("Held up", { list: "heldUp", show: "open" }, { hideEmpty: true });
    if (!inPrototype("Meeting")) notInPrototype(block, "Upcoming meetings");
    else block.part("Upcoming meetings", () => {
      const now = today(), work = (m) => {
        const hs = plugin.ownParentsOf(m);
        return !hs.length || hs.some((h) => plugin.isWorkProject(h));
      }, ms = plugin.ofName("Meeting").filter((m) => (plugin.text(m, "date") || "") >= now && work(m)).sort((a, b) => plugin.text(a, "date").localeCompare(plugin.text(b, "date"))).slice(0, 10);
      return { rows: ms.map((m) => ({ id: m, cells: [formatDate(plugin.text(m, "date")) + (plugin.text(m, "time") ? " " + plugin.text(m, "time") : ""), { id: m }, plugin.ownParentsOf(m).map((h) => plugin.titleOf(h)).join(", ")] })) };
    }, (s, el, part) => {
      if (!s.rows.length) emptyHint(plugin, el, "No meetings coming up.", "+ New meeting", () => plugin.openNewForm("Meeting", {}));
      else drawTable(plugin, el, ["When", "Meeting", "Projects and areas"], s.rows, part);
    });
    block.part(null, () => ({ n: plugin.rules.warningsCount() }), (s, el) => {
      const d = el.createDiv({ cls: "pn-warnlink" });
      const pg = plugin.page("warnings");
      d.appendText("Warnings: ");
      if (pg) linkTo(plugin, d, pg, plural(s.n, "thing") + " to sort");
      else d.appendText(String(s.n));
    });
    return;
  }
  if (key === "warnings") {
    block.part(null, () => ({ n: plugin.rules.warningsCount(), muted: (plugin.settings.muted || []).length, hanging: !!plugin.settings.hangingOff }), (s, el) => {
      if (!s.n) el.createDiv({ cls: "pn-empty", text: "No warnings." });
      if (s.hanging) el.createDiv({ cls: "pn-sub", text: "Hanging items are switched off in the settings." });
      if (s.muted) el.createDiv({ cls: "pn-sub", text: `${plural(s.muted, "check")} switched off in the settings.` });
    });
    block.part("Property errors", () => {
      const ids = plugin.rules.propertyErrors();
      return ids.length ? { rows: plugin.byTitle(ids).map((x) => ({ id: x, type: plugin.isLinkNote(x) ? "link" : capitalize(TYPE_LABEL[plugin.nameOf(x)] || "note"), errs: plugin.propErrors(x) })) } : null;
    }, (s, el, part) => {
      el.createDiv({ cls: "pn-sub", text: "A value typed in the properties (YAML) was read as a different type than the notebook needs, or the properties could not be read at all. Editing a value in the Properties box saves it correctly. These stay listed until fixed." });
      const tb = el.createEl("table", { cls: "pn-ntable" }), hr = tb.createEl("thead").createEl("tr");
      for (const c of ["Item", "Type", "Problem", "Action"]) hr.createEl("th", { text: c });
      const bd = tb.createEl("tbody");
      for (const r of s.rows) for (const [i, e] of r.errs.entries()) {
        const tr = bd.createEl("tr");
        tr.dataset.id = r.id;
        part.shown.add(r.id);
        const td = tr.createEl("td");
        if (!i) linkTo(plugin, td, r.id, plugin.store.broken.has(r.id) ? r.id : null);
        tr.createEl("td", { text: i ? "" : r.type });
        const pd = tr.createEl("td");
        pd.createEl("strong", { text: "Property error: " });
        pd.appendText(e.text);
        propErrorButtons(plugin, r.id, e, tr.createEl("td"));
      }
    });
    block.part("Not saved to the notebook", () => {
      const ws = plugin.workingCopies.blocked();
      return ws.length ? { rows: ws.map((w) => ({ id: w.id, path: w.path, problems: w.problems.map((p) => p.message).join("; "), inDb: plugin.workingCopies.inDatabase(w.id) })) } : null;
    }, (s, el, part) => {
      el.createDiv({ cls: "pn-sub", text: "These notes have changes the notebook could not take. The notebook keeps the last saved version; until a note is fixed or its changes are discarded, its file is kept and Project Notebook shows what the file says." });
      const tb = el.createEl("table", { cls: "pn-ntable pn-wc-table" }), hr = tb.createEl("thead").createEl("tr");
      for (const c of ["Item", "Problem", "Action"]) hr.createEl("th", { text: c });
      const bd = tb.createEl("tbody");
      for (const r of s.rows) {
        const tr = bd.createEl("tr");
        tr.dataset.id = r.id;
        part.shown.add(r.id);
        const td = tr.createEl("td");
        if (r.inDb || plugin.exists(r.id)) linkTo(plugin, td, r.id);
        else td.setText(r.path);
        tr.createEl("td", { text: (r.inDb ? "" : "Not in the notebook yet: ") + r.problems });
        addButton(tr.createEl("td"), "Discard changes", () => plugin.workingCopies.discard(r.path), "pn-tbtn");
      }
    });
    block.list("Tasks with no project or area", { list: "noHome", show: "open" }, { hideEmpty: true });
    block.list("Tasks with no owner", { list: "noOwner", show: "open" }, { hideEmpty: true });
    for (const rule of ["E-project-in-area", "E-knowledge-has-home", "E-meeting-has-home", "E-series-has-home", "E-issue-has-home", "E-requirement-has-home", "E-unique-title"]) {
      const r = plugin.rules.byId(rule);
      if (!r) continue;
      block.part(r.label, () => {
        const sec = plugin.rules.warnings().find((x) => x.rule === rule);
        if (!sec || !sec.ids.length) return null;
        return { rows: plugin.byTitle(sec.ids).map((x) => ({ id: x, cells: [{ id: x }, capitalize(TYPE_LABEL[plugin.nameOf(x)]), { button: "Leave it as it is", action: () => {
          plugin.rules.addException(rule, x);
          plugin.store.version++;
          plugin.bump();
        } }] })) };
      }, (s, el, part) => drawTable(plugin, el, ["Item", "Type", "Action"], s.rows, part));
    }
    return;
  }
  if (key === "projects") {
    block.state = { query: "", area: "", scope: "", includeArchive: false };
    const bar = block.root.createDiv({ cls: "pn-topbar" });
    addButton(bar, "+ New project", () => plugin.openNewForm("Project", { fromAll: true }), "pn-add");
    const fi = bar.createEl("input", { type: "text", cls: "pn-filter", attr: { placeholder: "Filter projects" } });
    fi.oninput = () => {
      block.state.query = fi.value;
      block.update(true);
    };
    const ar = bar.createEl("select", { cls: "dropdown" });
    const fillAreas = () => {
      const cur = ar.value;
      ar.empty();
      ar.createEl("option", { text: "Every area", value: "" });
      ar.createEl("option", { text: "No area", value: "-" });
      for (const a of plugin.containers(["Area"])) ar.createEl("option", { text: plugin.titleOf(a), value: a });
      ar.value = cur;
    };
    fillAreas();
    ar.onfocus = fillAreas;
    ar.onchange = () => {
      block.state.area = ar.value;
      block.update(true);
    };
    const sc = bar.createEl("select", { cls: "dropdown" });
    for (const [v, t] of [["", "Work and personal"], ["work", "Work"], ["personal", "Personal"]]) sc.createEl("option", { text: t, value: v });
    sc.onchange = () => {
      block.state.scope = sc.value;
      block.update(true);
    };
    includeArchive(block, bar);
    block.part(null, () => {
      const st = block.state, q2 = normalizeText(st.query);
      const ps = plugin.containers(["Project"], st.includeArchive).filter((p) => (!q2 || !plugin.bad(p, "title") && normalizeText(plugin.titleOf(p)).includes(q2)) && (!st.scope || !plugin.bad(p, "scope") && (plugin.text(p, "scope") || "work") === st.scope) && (!st.area || (st.area === "-" ? !plugin.areasOf(p).length : plugin.areasOf(p).includes(st.area))));
      return { rows: ps.map((p) => {
        const r = projectRow(plugin, p, null);
        r.cells.splice(2, 0, plugin.bad(p, "scope") ? [plugin.shown(p, "scope"), true] : plugin.text(p, "scope") || "work");
        return r;
      }), any: plugin.ofName("Project", true).length };
    }, (s, el, part) => {
      if (!s.rows.length) emptyHint(plugin, el, s.any ? "Nothing matches." : "No projects yet.");
      else drawTable(plugin, el, ["Project", "Areas", "Scope", "Next action", "Open tasks", "Next due"], s.rows, part);
    });
    return;
  }
  if (key === "meetings" && !inPrototype("Meeting") || key === "knowledge" && !KNOWLEDGE.some(inPrototype)) {
    notInPrototype(block, key === "meetings" ? "Meetings" : "Knowledge");
    return;
  }
  if (key === "meetings") {
    block.state = { query: "", includeArchive: false };
    const bar = block.root.createDiv({ cls: "pn-topbar" });
    addButton(bar, "+ New meeting", () => plugin.openNewForm("Meeting", { fromAll: true }), "pn-add");
    const fi = bar.createEl("input", { type: "text", cls: "pn-filter", attr: { placeholder: "Filter meetings" } });
    fi.oninput = () => {
      block.state.query = fi.value;
      block.update(true);
    };
    includeArchive(block, bar);
    block.part(null, () => {
      const q2 = normalizeText(block.state.query), now = today(), where = (m) => plugin.ownParentsOf(m).map((h) => plugin.titleOf(h)).join(", ");
      const ms = plugin.byDateDesc(plugin.ofName("Meeting", block.state.includeArchive).filter((m) => !q2 || normalizeText(plugin.titleOf(m) + " " + where(m) + " " + (plugin.text(m, "date") || "")).includes(q2)));
      const row = (m) => ({ id: m, cells: [readValue(plugin, m, "date", formatDate), { id: m }, where(m), String(plugin.store.sources("TaskFromMeeting", m).filter((t) => !plugin.isDone(t)).length || "")] });
      const g = meetingGroups(plugin, ms, now);
      return { up: g.up.map(row), past: g.past.map(row), bad: g.bad.map(row), any: plugin.ofName("Meeting", true).length };
    }, (s, el, part) => {
      const cols = ["Date", "Meeting", "Projects and areas", "Open action items"];
      if (!s.up.length && !s.past.length && !s.bad.length) emptyHint(plugin, el, s.any ? "Nothing matches." : "No meetings yet.");
      if (s.up.length) {
        el.createDiv({ cls: "pn-ngroup", text: "Coming up" });
        drawTable(plugin, el, cols, s.up, part);
      }
      if (s.past.length) {
        el.createDiv({ cls: "pn-ngroup", text: "Past" });
        drawTable(plugin, el, cols, s.past, part);
      }
      if (s.bad.length) {
        el.createDiv({ cls: "pn-ngroup", text: "Date can't be read" });
        drawTable(plugin, el, cols, s.bad, part);
      }
    });
    return;
  }
  if (key === "people") {
    block.state = { includeArchive: false };
    const bar = block.root.createDiv({ cls: "pn-topbar" });
    addButton(bar, "+ New person", () => plugin.openNewForm("Person", {}), "pn-add");
    includeArchive(block, bar);
    block.part(null, () => {
      const owns = /* @__PURE__ */ new Map(), notif = /* @__PURE__ */ new Map(), inc = (m, k) => m.set(k, (m.get(k) || 0) + 1);
      for (const t of plugin.tasks()) {
        if (plugin.isDone(t) || plugin.archived(t)) continue;
        for (const p of plugin.ownersOf(t)) inc(owns, p);
        for (const p of plugin.notifyOf(t)) inc(notif, p);
      }
      return { rows: plugin.people(block.state.includeArchive).map((p) => ({ id: p, cells: [{ id: p, text: plugin.isYou(p) ? `${plugin.titleOf(p)} (You)` : plugin.titleOf(p) }, [plugin.text(p, "role"), plugin.text(p, "org")].filter(Boolean).join(", "), String(owns.get(p) || ""), String(notif.get(p) || "")], cls: plugin.archived(p) ? "is-archived" : "" })) };
    }, (s, el, part) => {
      if (!s.rows.length) emptyHint(plugin, el, "No people yet.", "+ New person", () => plugin.openNewForm("Person", {}));
      else drawTable(plugin, el, ["Person", "Role", "Open tasks they own", "Open tasks to tell them about"], s.rows, part);
    });
    return;
  }
  if (key === "knowledge") {
    block.state = { query: "", kind: "", home: "", includeArchive: false };
    const bar = block.root.createDiv({ cls: "pn-topbar" });
    addButton(bar, "+ Add knowledge", (e) => plugin.knowledgeMenu(e, { fromAll: true }), "pn-add");
    const fi = bar.createEl("input", { type: "text", cls: "pn-filter", attr: { placeholder: "Filter knowledge" } });
    fi.oninput = () => {
      block.state.query = fi.value;
      block.update(true);
    };
    const kd = bar.createEl("select", { cls: "dropdown" });
    kd.createEl("option", { text: "Every kind", value: "" });
    for (const k of KNOWLEDGE) kd.createEl("option", { text: KNOWLEDGE_LABEL[k], value: k });
    kd.onchange = () => {
      block.state.kind = kd.value;
      block.update(true);
    };
    const hd = bar.createEl("select", { cls: "dropdown" });
    const fill = () => {
      const cur = hd.value;
      hd.empty();
      hd.createEl("option", { text: "Every project and area", value: "" });
      hd.createEl("option", { text: "No project or area", value: "-" });
      for (const h of plugin.containers(["Project", "Area"])) hd.createEl("option", { text: plugin.titleOf(h), value: h });
      hd.value = cur;
    };
    fill();
    hd.onfocus = fill;
    hd.onchange = () => {
      block.state.home = hd.value;
      block.update(true);
    };
    includeArchive(block, bar);
    block.part(null, () => {
      const st = block.state, q2 = normalizeText(st.query);
      const ks = plugin.knowledgeAll(st.includeArchive).filter((k) => (!q2 || normalizeText(plugin.titleOf(k)).includes(q2)) && (!st.kind || plugin.nameOf(k) === st.kind) && (!st.home || (st.home === "-" ? !plugin.ownParentsOf(k).length : [...plugin.ownParentsOf(k), ...plugin.store.targets("KnowledgeFor", k)].includes(st.home))));
      return { rows: ks.map((k) => ({ id: k, cells: [{ id: k }, KNOWLEDGE_LABEL[plugin.nameOf(k)], plugin.ownParentsOf(k).map((h) => plugin.titleOf(h)).join(", "), plugin.store.targets("KnowledgeFor", k).map((h) => plugin.titleOf(h)).join(", ")], cls: plugin.archived(k) ? "is-archived" : "" })), any: plugin.knowledgeAll(true).length };
    }, (s, el, part) => {
      if (!s.rows.length) emptyHint(plugin, el, s.any ? "Nothing matches." : "No knowledge yet.");
      else drawTable(plugin, el, ["Item", "Kind", "Projects and areas", "Related to"], s.rows, part);
    });
    return;
  }
  if (key === "archive") {
    block.part(null, () => {
      const ids = plugin.store.sources("ArchivedIn", "Archive");
      const by = {};
      for (const x of ids) {
        const n = plugin.nameOf(x);
        (by[n] = by[n] || []).push(x);
      }
      return { groups: Object.entries(by).map(([n, xs]) => [n, plugin.byTitle(xs)]) };
    }, (s, el, part) => {
      if (!s.groups.length) {
        el.createDiv({ cls: "pn-empty", text: "Nothing is archived. Archive a project, area, person or knowledge item from its \u22EF menu." });
        return;
      }
      el.createDiv({ cls: "pn-sub", text: "What was archived on its own. Things archived because all their parents are archived are shown under those parents." });
      for (const [n, xs] of s.groups) {
        el.createDiv({ cls: "pn-ngroup", text: n === "Person" ? "People" : capitalize(TYPE_LABEL[n]) + "s" });
        drawTable(plugin, el, ["Item", "Action"], xs.map((x) => ({ id: x, cells: [{ id: x }, { button: "Restore\u2026", action: () => plugin.restore(x) }] })), part);
      }
    });
    return;
  }
  block.root.createDiv({ cls: "pn-err", text: `Unknown page "${key}".` });
}

// src/views/TaskList.ts
var import_obsidian14 = require("obsidian");
var TaskList = class extends import_obsidian14.MarkdownRenderChild {
  constructor(plugin, el, cfg, hostId) {
    super(el);
    this.plugin = plugin;
    this.app = plugin.app;
    this.config = cfg;
    this.host = hostId || null;
    this.list = cfg.list;
    this.name = cfg.name || cfg.list;
    this.show = cfg.show || (["home", "subtasks", "meeting"].includes(cfg.list) ? "all" : "open");
    this.root = el.createDiv({ cls: "pn-tasklist" });
    this.root.dataset.list = this.list;
    this.rowElements = /* @__PURE__ */ new Map();
    this.rowsBox = null;
    this.stack = [];
    this.rowCount = 0;
    this.local = { stack: [], showDone: /* @__PURE__ */ new Map() };
    this.leaf = null;
    this.leafPath = null;
    this.showOther = false;
    this.stats = { updates: 0, built: 0, reused: 0, removed: 0, elapsedMs: 0 };
  }
  onload() {
    this.plugin.live.add(this);
    this.registerDomEvent(this.root, "pointerdown", () => {
      if (this.findLeaf()) this.update();
    }, { capture: true });
    this.observer = new IntersectionObserver((es) => {
      if (this.dirty && es.some((e) => e.isIntersecting)) this.update();
    }, { rootMargin: "400px" });
    this.observer.observe(this.root);
    this.register(() => this.observer.disconnect());
    this.update(true);
    let n = 0;
    const wait = () => {
      if (this.unloaded) return;
      if (this.root.isConnected) {
        if (this.findLeaf()) this.update();
        return;
      }
      if (++n < 120) window.requestAnimationFrame(wait);
    };
    window.requestAnimationFrame(wait);
  }
  onunload() {
    this.unloaded = true;
    this.plugin.live.delete(this);
  }
  findLeaf() {
    if (!this.root.isConnected) return false;
    let found = null;
    this.app.workspace.iterateAllLeaves((l) => {
      if (!found && l.view?.containerEl?.contains(this.root)) found = l;
    });
    const path = found?.view?.file?.path || null;
    if (found === this.leaf && path === this.leafPath) return false;
    this.leaf = found;
    this.leafPath = path;
    return true;
  }
  wouldShow(id) {
    const lv = this.levelId();
    return lv ? this.plugin.parentOf(id) === lv : this.rowIds?.has(id) || this.plugin.inList(id, this.list, this.host) && !this.plugin.archived(id);
  }
  stateKey() {
    return this.leaf && this.leafPath ? `${this.plugin.leafId(this.leaf)}|${this.leafPath}|${this.host || ""}#${this.name}` : null;
  }
  getStack() {
    const k = this.stateKey();
    return (k ? this.plugin.drill.get(k) : this.local.stack) || [];
  }
  setStack(s) {
    const k = this.stateKey();
    if (k) {
      if (s.length) this.plugin.drill.set(k, s);
      else this.plugin.drill.delete(k);
    } else this.local.stack = s;
    this.refreshSame();
    this.root.firstElementChild?.scrollIntoView({ block: "nearest" });
  }
  levelId() {
    return this.stack.length ? this.stack[this.stack.length - 1] : "";
  }
  getShowDone(level) {
    const k = this.stateKey(), v = k ? this.plugin.showDone.get(k + "|" + level) : this.local.showDone.get(level);
    return v === void 0 ? this.show !== "open" : v;
  }
  setShowDone(level, on) {
    const k = this.stateKey();
    if (k) this.plugin.showDone.set(k + "|" + level, on);
    else this.local.showDone.set(level, on);
    this.refreshSame();
  }
  refreshSame() {
    const k = this.stateKey();
    this.update(true);
    if (k) this.plugin.updateLive((c) => c !== this && c.stateKey?.() === k);
  }
  update(force) {
    const hiddenEmpty = !!this.parentBlock && !this.rowCount && !this.stack.length;
    if (!force && !hiddenEmpty && !nearView(this.root)) {
      this.dirty = true;
      this.plugin.stats.skipped = (this.plugin.stats.skipped || 0) + 1;
      return;
    }
    this.dirty = false;
    const t0 = performance.now();
    let m;
    try {
      m = this.compute();
    } catch (e) {
      console.error(e);
      m = { head: [["err", "err:" + e.message, () => createDiv({ cls: "pn-err", text: "Task list failed: " + e.message })]], rows: [], tail: [] };
    }
    this.patch(m);
    this.stats.updates++;
    this.stats.elapsedMs = performance.now() - t0;
    this.plugin.stats.updates++;
    this.plugin.stats.computeMs += this.stats.elapsedMs;
    this.parentBlock?.();
  }
  place(parent, wanted, store, firstAnchor) {
    const stats = this.stats, G = this.plugin.stats;
    let prev = firstAnchor;
    const keep = /* @__PURE__ */ new Set();
    for (const [key, sig, build] of wanted) {
      keep.add(key);
      let cur = store.get(key);
      if (!cur || cur.signature !== sig) {
        const el = build();
        if (cur) cur.element.replaceWith(el);
        cur = { signature: sig, element: el };
        store.set(key, cur);
        stats.built++;
        G.built++;
      } else {
        stats.reused++;
        G.reused++;
      }
      const at = prev ? prev.nextSibling : parent.firstChild;
      if (at !== cur.element) parent.insertBefore(cur.element, at);
      prev = cur.element;
    }
    for (const [key, cur] of [...store]) if (!keep.has(key)) {
      cur.element.remove();
      store.delete(key);
      stats.removed++;
      G.removed++;
    }
    return prev;
  }
  patch(m) {
    if (!this.rowsBox) this.rowsBox = this.root.createDiv({ cls: "pn-rows" });
    const headStore = this.headStore || (this.headStore = /* @__PURE__ */ new Map()), tailStore = this.tailStore || (this.tailStore = /* @__PURE__ */ new Map());
    const lastHead = this.place(this.root, m.head, headStore, null);
    const at = lastHead ? lastHead.nextSibling : this.root.firstChild;
    if (at !== this.rowsBox) this.root.insertBefore(this.rowsBox, at);
    this.place(this.rowsBox, m.rows, this.rowElements, null);
    this.place(this.root, m.tail, tailStore, this.rowsBox);
  }
  compute() {
    const plugin = this.plugin, list = this.list, host = this.host && plugin.exists(this.host) ? this.host : null;
    const stack = this.stack = this.getStack().filter((s) => plugin.exists(s));
    const level = stack.length ? stack[stack.length - 1] : null;
    const isHomeList = list === "home" && host, barFor = level || list === "subtasks" && host || (isHomeList ? host : null);
    const finished = barFor ? this.getShowDone(level || "") : null;
    const showOk = (t) => !plugin.doneKnown(t) ? barFor ? !!finished : this.show === "all" : barFor ? finished || !plugin.isDone(t) : this.show === "all" || (this.show === "open" ? !plugin.isDone(t) : plugin.isDone(t));
    const head = [], tail = [];
    let rows;
    if (stack.length) {
      const rootText = host ? plugin.titleOf(host) : `All: ${this.name}`, items = stack.map((s) => plugin.titleOf(s));
      head.push(["crumb", JSON.stringify([rootText, items, stack]), () => {
        const bc = createDiv({ cls: "pn-breadcrumb" });
        const r = bc.createEl("a", { text: rootText });
        r.onclick = () => this.setStack([]);
        items.forEach((t, i) => {
          bc.appendText(" \u203A ");
          const a = bc.createEl(i === items.length - 1 ? "span" : "a", { text: t });
          if (i < items.length - 1) a.onclick = () => this.setStack(stack.slice(0, i + 1));
        });
        return bc;
      }]);
    }
    if (level) rows = plugin.children(level).filter(showOk);
    else if (list === "subtasks" && host) rows = plugin.children(host).filter(showOk);
    else if (isHomeList) rows = plugin.topTasksOf(host).filter(showOk);
    const pageArch = !!host && !!plugin.nameOf(host) && plugin.archived(host);
    let hidden = 0;
    if (rows) {
      const same = rows.filter((t) => plugin.archived(t) === pageArch);
      hidden = rows.length - same.length;
      if (!this.showOther) rows = same;
    } else {
      const inl = plugin.tasks().filter((t) => plugin.inList(t, list, host) && showOk(t) && !plugin.archived(t));
      const inSet = new Set(inl);
      const top = inl.filter((t) => {
        const p = plugin.parentOf(t);
        return !(p && inSet.has(p));
      });
      rows = ["open", "neededByOthers", "heldUp"].includes(list) ? plugin.sortHome(top, list === "heldUp") : plugin.sortList(top, false);
    }
    const ordered = barFor ? plugin.isOrdered(barFor) : false;
    if (barFor) {
      const lv = level || "", c = plugin.isTask(barFor) ? plugin.counts(barFor) : (() => {
        const l = plugin.topTasksOf(barFor);
        return { done: l.filter((x) => plugin.isDone(x)).length, total: l.length };
      })();
      head.push(["bar", JSON.stringify([barFor, c.done, c.total, ordered, finished]), () => {
        const hdr = createDiv({ cls: "pn-levelbar" });
        hdr.createSpan({ text: `${c.done}/${c.total} done` });
        const sw = hdr.createEl("label", { cls: "pn-ordsw" });
        const cb = sw.createEl("input", { type: "checkbox" });
        cb.checked = ordered;
        sw.appendText(" In order");
        cb.onchange = () => plugin.setOrdered(barFor, cb.checked);
        const dw = hdr.createEl("label", { cls: "pn-donesw" });
        const dc = dw.createEl("input", { type: "checkbox" });
        dc.checked = finished;
        dw.appendText(" Show finished");
        dc.onchange = () => this.setShowDone(lv, dc.checked);
        return hdr;
      }]);
    }
    const addText = level ? `+ Add subtask to ${plugin.titleOf(level)}` : list === "subtasks" ? "+ Add subtask" : list === "meeting" ? "+ Add action item" : ["home", "open", "noHome"].includes(list) ? "+ Add task" : null;
    const stepParent = level || (list === "subtasks" ? host : null);
    head.push(["top", JSON.stringify([addText, level, host, stepParent]), () => {
      const top = createDiv({ cls: "pn-topbar" });
      if (addText) addButton(top, addText, () => new TaskForm(plugin, level ? { parent: level } : plugin.contextOf(host)).open(), "pn-add");
      if (stepParent) {
        const si = top.createEl("input", { type: "text", cls: "pn-stepbox", attr: { placeholder: "Add a step: type and press Enter" } });
        si.onkeydown = async (e) => {
          if (e.key === "Enter" && si.value.trim()) {
            e.preventDefault();
            const t = si.value.trim();
            si.value = "";
            try {
              const id = await plugin.createTask({ title: t, parent: stepParent, kind: "step", owners: plugin.stepOwner(stepParent) });
              if (id) plugin.afterCreate(id);
              else si.value = t;
            } catch (err) {
              si.value = t;
              new import_obsidian14.Notice("Not done: " + err.message);
            }
          }
        };
      }
      return top;
    }]);
    const out = [], full = ordered ? plugin.isTask(barFor) ? plugin.children(barFor) : plugin.topTasksOf(barFor) : null, o = { list, host, drilled: !!level, full };
    for (const t of rows) {
      const s = this.rowSpec(t, o);
      out.push([t, JSON.stringify(s), () => this.buildRow(s)]);
    }
    this.rowCount = rows.length;
    this.rowIds = new Set(rows);
    if (!rows.length) {
      const t = level ? "No subtasks here." : this.config.empty || "No tasks.";
      tail.push(["empty", t, () => createDiv({ cls: "pn-empty", text: t })]);
    }
    if (hidden) tail.push(["arch", JSON.stringify([hidden, this.showOther, pageArch]), () => {
      const lab = createEl("label", { cls: "pn-donesw pn-archsw" }), cb = lab.createEl("input", { type: "checkbox" });
      cb.checked = this.showOther;
      lab.appendText(` ${pageArch ? "Show active" : "Show archived"} (${hidden})`);
      cb.onchange = () => {
        this.showOther = cb.checked;
        this.update(true);
      };
      return lab;
    }]);
    return { head, rows: out, tail };
  }
  rowSpec(t, o) {
    const plugin = this.plugin, fm = plugin.frontMatter(t), kids = plugin.children(t), done = kids.filter((k) => plugin.isDone(k)).length;
    const s = { id: t, title: plugin.titleOf(t), done: plugin.isDone(t), kids: kids.length, step: fm.kind === "step", arrows: !!o.full, status: plugin.text(t, "status") || "" };
    if (plugin.hasError(t)) s.hasError = true;
    if (o.full) s.stepNumber = o.full.indexOf(t) + 1;
    if (kids.length) s.count = `${done}/${kids.length}`;
    const nx = plugin.nextStep(t);
    if (nx && !s.done) s.next = plugin.titleOf(nx);
    const pe = plugin.store.outEdges("SubtaskOf", t)[0];
    if (pe && !plugin.exists(pe.to)) {
      const inT = plugin.trash.has(pe.to);
      s.context = [`\u2191 ${plugin.titleOf(pe.to, pe.text)}${inT ? " (deleted)" : ""}`, false, true];
      if (inT) s.restore = pe.to;
    } else if (!o.drilled && o.list !== "subtasks") {
      const p = plugin.parentOf(t);
      if (p) s.context = [`\u2191 ${plugin.titleOf(p)}${plugin.isDone(p) ? " (done)" : ""}`, false];
    }
    const homes = plugin.containersOf(t).filter((h) => !(o.list === "home" && o.host === h));
    if (homes.length && !o.drilled && o.list !== "subtasks") s.proj = homes.map((h) => plugin.titleOf(h)).join(", ");
    if (plugin.archived(t) && !(o.host && plugin.nameOf(o.host) && plugin.archived(o.host))) s.archived = true;
    const ow = plugin.ownersOf(t), you = plugin.you();
    if (ow.length && !(ow.length === 1 && ow[0] === you)) s.owners = [ow.map((x) => plugin.label(x)).join(", "), false];
    else if (!ow.length) s.owners = ["no owner", true];
    if (plugin.splitOrBlock(t) === "block") s.block = true;
    const nt = plugin.notifyOf(t);
    if (nt.length) s.notify = "\u{1F464} " + nt.map((x) => plugin.label(x)).join(", ");
    const wl = plugin.waitLabel(t);
    if (wl) {
      s.wait = `${wl[0]} ${wl[1]}`;
      s.blocked = wl[0] === "blocked by";
    }
    const due = plugin.text(t, "due");
    if (plugin.bad(t, "due")) s.due = [`\u26A0 ${plugin.shown(t, "due")}`, false, true];
    else if (due) s.due = [shortDate(due), due < today() && !s.done];
    if (o.host && plugin.nameOf(o.host) === "Project" && plugin.nextAction(o.host)?.id === t) s.isNextAction = true;
    return s;
  }
  buildRow(s) {
    const plugin = this.plugin, id = s.id;
    const r = createDiv({ cls: "pn-row" + (s.done ? " is-done" : "") + (s.kids ? " has-kids" : "") + (s.step ? " is-step" : "") });
    r.dataset.id = id;
    const ch = r.createSpan({ cls: "pn-chev" + (s.kids ? "" : " is-empty"), text: s.kids ? "\u203A" : "" });
    if (s.kids) {
      ch.setAttr("aria-label", "Show its subtasks");
      ch.onclick = () => this.setStack([...this.stack, id]);
    }
    if (s.stepNumber) r.createSpan({ cls: "pn-ordnum", text: String(s.stepNumber) });
    const cb = r.createEl("input", { type: "checkbox", cls: "task-list-item-checkbox" });
    cb.checked = s.done;
    cb.onclick = (ev) => {
      ev.preventDefault();
      if (plugin.exists(id)) plugin.requestDone(id, !plugin.isDone(id));
    };
    const a = r.createEl("a", { cls: "internal-link pn-title pn-held" + (s.hasError ? " pn-bad" : ""), text: s.title, attr: { "data-href": id } });
    a.onclick = (ev) => {
      ev.preventDefault();
      plugin.openId(id, ev.ctrlKey || ev.metaKey);
    };
    if (s.hasError) r.createSpan({ cls: "pn-badval", text: "\u26A0 (property error)" });
    if (s.isNextAction) r.createSpan({ cls: "pn-tag is-next", text: "next action" });
    if (s.count) r.createSpan({ cls: "pn-count", text: s.count });
    if (s.next) r.createSpan({ cls: "pn-next", text: `next: ${s.next}` });
    if (s.context) {
      const c = r.createSpan({ cls: "pn-ctx" + (s.context[1] ? " is-bad" : "") + (s.context[2] ? " pn-plain" : ""), text: s.context[0] });
      if (s.restore) {
        const b = c.createEl("a", { cls: "pn-restore", text: " Restore" });
        b.onclick = (e) => {
          e.preventDefault();
          plugin.restoreId(s.restore);
        };
      }
    }
    if (s.proj) r.createSpan({ cls: "pn-proj", text: s.proj });
    if (s.archived) r.createSpan({ cls: "pn-sub pn-archlabel", text: "(archived)" });
    if (s.owners) r.createSpan({ cls: "pn-owners" + (s.owners[1] ? " is-none" : ""), text: s.owners[0] });
    if (s.block) r.createSpan({ cls: "pn-tag is-block", text: "blocks" });
    if (s.notify) r.createSpan({ cls: "pn-people", text: s.notify });
    if (s.wait) r.createSpan({ cls: "pn-tag " + (s.blocked ? "is-blocked" : "is-wait"), text: s.wait });
    if (s.due) r.createSpan({ cls: "pn-due" + (s.due[1] ? " is-overdue" : "") + (s.due[2] ? " pn-badval" : ""), text: s.due[0] });
    const sel = r.createEl("select", { cls: "dropdown pn-status", attr: { "aria-label": "Status" } });
    for (const x of ["\u2014", ...plugin.settings.statuses]) sel.createEl("option", { text: x, value: x });
    sel.value = s.status && plugin.settings.statuses.includes(s.status) ? s.status : "\u2014";
    sel.onchange = async () => {
      if (!plugin.exists(id)) return;
      await plugin.setStatus(id, sel.value);
      const st = plugin.frontMatter(id)?.status;
      sel.value = st && plugin.settings.statuses.includes(st) ? st : "\u2014";
    };
    if (s.arrows) {
      const up = r.createEl("a", { cls: "pn-mv", text: "\u2191" });
      up.onclick = () => this.move(id, -1);
      const dn = r.createEl("a", { cls: "pn-mv", text: "\u2193" });
      dn.onclick = () => this.move(id, 1);
    }
    const ed = r.createEl("a", { cls: "pn-edit", text: "\u270E", attr: { "aria-label": "Edit task" } });
    ed.onclick = () => {
      if (plugin.exists(id)) plugin.openEdit(id);
    };
    const more = r.createEl("a", { cls: "pn-more", text: "\u22EF", attr: { "aria-label": "More" } });
    more.onclick = (ev) => {
      if (plugin.exists(id)) plugin.objectMenu(id, ev);
    };
    return r;
  }
  async move(id, delta) {
    const plugin = this.plugin, via = this.list === "home" ? this.host : null, { owner, list } = plugin.siblingsOf(id, via);
    if (!owner) return;
    const i = list.indexOf(id), j = i + delta;
    if (i < 0 || j < 0 || j >= list.length) return;
    const lv = this.levelId();
    if (plugin.isDone(list[j]) && !this.getShowDone(lv)) this.setShowDone(lv, true);
    await plugin.moveInOrder(id, delta, via);
  }
};

// src/views/Block.ts
var Block = class extends import_obsidian15.MarkdownRenderChild {
  constructor(plugin, el, sourcePath, mode, cfg) {
    super(el);
    this.plugin = plugin;
    this.app = plugin.app;
    this.mode = mode;
    this.config = cfg || {};
    this.id = idOfPath(sourcePath);
    this.parts = [];
    this.lists = [];
    this.showOther = /* @__PURE__ */ new Map();
  }
  // the page's state: an object's own; a view is active, apart from the Archive page
  pageArchived() {
    return this.mode === "view" ? this.plugin.archived(this.id) : this.plugin.pageKeyOf(this.id) === "archive";
  }
  onload() {
    const plugin = this.plugin;
    plugin.live.add(this);
    this.root = this.containerEl.createDiv({ cls: "pn-block" });
    this.root.dataset.id = this.id;
    try {
      (this.mode === "page" ? Index : Dashboard)(this);
    } catch (e) {
      console.error(e);
      this.root.createDiv({ cls: "pn-err", text: "This page could not be drawn: " + e.message });
    }
    this.observer = new IntersectionObserver((es) => {
      if (this.dirty && es.some((e) => e.isIntersecting)) this.update();
    }, { rootMargin: "400px" });
    this.observer.observe(this.root);
    this.register(() => this.observer.disconnect());
    this.update(true);
  }
  onunload() {
    this.plugin.live.delete(this);
  }
  stateKey() {
    return null;
  }
  // a part: a heading (optional) and a body redrawn from its spec
  part(heading, spec, draw, opts = {}) {
    const wrap = this.root.createDiv({ cls: "pn-part" + (opts.className ? " " + opts.className : "") });
    const h = heading ? wrap.createEl(opts.h3 ? "h3" : "h2", { cls: "pn-h", text: heading }) : null;
    const body = wrap.createDiv();
    const p = { wrapper: wrap, heading: h, body, specification: spec, draw, signature: null, shown: /* @__PURE__ */ new Set(), options: opts };
    this.parts.push(p);
    return p;
  }
  list(heading, cfg, opts = {}) {
    const wrap = this.root.createDiv({ cls: "pn-part" });
    if (heading) wrap.createEl("h2", { cls: "pn-h", text: heading });
    const tl = new TaskList(this.plugin, wrap.createDiv(), cfg, this.id);
    if (opts.hideEmpty) tl.parentBlock = () => wrap.toggle(!!tl.rowCount || !!tl.stack.length);
    this.addChild(tl);
    this.lists.push({ taskList: tl, wrapper: wrap, options: opts });
    return tl;
  }
  update(force) {
    if (!force && !nearView(this.root)) {
      this.dirty = true;
      return;
    }
    this.dirty = false;
    if (this.mode === "view" && !this.plugin.exists(this.id)) return;
    DRAW.arch = this.pageArchived() ? null : false;
    for (const l of this.lists) l.wrapper.toggle(!l.options.hideEmpty || !!l.taskList.rowCount || !!l.taskList.stack.length);
    for (const p of this.parts) {
      let s;
      try {
        s = p.specification();
      } catch (e) {
        console.error(e);
        s = { err: e.message };
      }
      if (s === null || s === void 0) {
        p.wrapper.hide();
        p.signature = null;
        continue;
      }
      p.wrapper.show();
      const sig = JSON.stringify(s);
      if (sig === p.signature) continue;
      p.signature = sig;
      p.body.empty();
      p.shown = /* @__PURE__ */ new Set();
      if (s.err) {
        p.body.createDiv({ cls: "pn-err", text: s.err });
        continue;
      }
      try {
        p.draw(s, p.body, p);
      } catch (e) {
        console.error(e);
        p.body.createDiv({ cls: "pn-err", text: e.message });
      }
    }
    DRAW.arch = null;
  }
  wouldShow(id) {
    return this.parts.some((p) => p.shown.has(id)) || this.lists.some((l) => l.taskList.wouldShow(id));
  }
};

// src/components/PageView.ts
var PageView = class extends import_obsidian16.FileView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.block = null;
  }
  getViewType() {
    return PAGE_VIEW;
  }
  canAcceptExtension(extension) {
    return extension === PNVIEW;
  }
  // the view this file is the address of (null: a .pnview that is not one of the plugin's views)
  page() {
    const f = this.file;
    return f ? PAGES.find((p) => p.file === f.path) ?? null : null;
  }
  getDisplayText() {
    return this.page()?.title ?? this.file?.basename ?? "Project Notebook";
  }
  getIcon() {
    return this.page()?.key === "home" ? "home" : "layout-list";
  }
  async onLoadFile(file) {
    await super.onLoadFile(file);
    this.draw();
  }
  async onUnloadFile(file) {
    this.clear();
    await super.onUnloadFile(file);
  }
  async onRename(file) {
    await super.onRename(file);
    this.draw();
  }
  clear() {
    if (this.block) {
      this.removeChild(this.block);
      this.block = null;
    }
    this.contentEl.empty();
  }
  // drawn as Obsidian draws a note in Reading view (its classes give the same fonts, tables and links as round 2's pages)
  draw() {
    this.clear();
    const f = this.file;
    if (!f) return;
    const host = this.contentEl.createDiv({ cls: "markdown-reading-view pn-page-view" }).createDiv({ cls: "markdown-preview-view markdown-rendered" });
    const sizer = host.createDiv({ cls: "markdown-preview-sizer markdown-preview-section" });
    const p = this.page();
    sizer.createDiv({ cls: "inline-title pn-page-title", text: this.getDisplayText() });
    if (!p) {
      sizer.createDiv({ cls: "pn-sub", text: `${f.name} is not one of Project Notebook's views.` });
      return;
    }
    this.block = this.addChild(new Block(this.plugin, sizer.createDiv(), f.path, "page", {}));
  }
};

// src/dialogs/HistoryDialog.ts
var import_obsidian17 = require("obsidian");
var HistoryDialog = class extends import_obsidian17.Modal {
  constructor(plugin) {
    super(plugin.app);
    this.plugin = plugin;
    this.busy = false;
  }
  onOpen() {
    this.setTitle("History");
    this.contentEl.addClass("pn-report");
    this.draw();
  }
  draw() {
    const plugin = this.plugin, c = this.contentEl;
    c.empty();
    const h = [...plugin.journal.history].reverse();
    c.createDiv({ cls: "pn-sub", text: `The last ${plural(h.length, "action")} (kept: ${plugin.settings.undoHistory}). An action is undone only if the notes it changed are still as it left them.` });
    if (!h.length) c.createDiv({ cls: "pn-empty", text: "Nothing yet." });
    for (const e of h) {
      const d = c.createDiv({ cls: "pn-reprow pn-hist" + (e.undoneBy ? " is-undone" : "") });
      d.createSpan({ text: e.title });
      d.createSpan({ cls: "pn-sub", text: `  ${moment(e.at).format("D MMM HH:mm")} \xB7 ${plural(e.steps.length, "note")}${e.undoneBy ? " \xB7 undone" : ""}` });
      if (!e.undoneBy) addButton(d, e.kind === "undo" ? "Redo" : "Undo", async () => {
        if (this.busy) return;
        this.busy = true;
        try {
          await plugin.undoEntryById(e.id);
        } finally {
          this.busy = false;
          this.draw();
        }
      }, "pn-repbtn");
    }
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/dialogs/MultiPickDialog.ts
var import_obsidian18 = require("obsidian");
var MultiPickDialog = class extends import_obsidian18.Modal {
  constructor(plugin, title, ids, current, onSave, newLabel) {
    super(plugin.app);
    this.plugin = plugin;
    this.title = title;
    this.ids = ids;
    this.selected = new Set(current);
    this.onSave = onSave;
    this.newLabel = newLabel;
    this.news = [];
  }
  onOpen() {
    const plugin = this.plugin, c = this.contentEl;
    this.setTitle(this.title);
    c.addClass("pn-form");
    const fi = c.createEl("input", { type: "text", attr: { placeholder: this.newLabel ? "Filter, or type a new name" : "Filter" } });
    fi.style.width = "100%";
    const box = c.createDiv({ cls: "pn-multi" });
    const typed = () => fi.value.trim();
    const canAdd = () => !!this.newLabel && !!typed() && !this.news.some((n) => normalizeText(n) === normalizeText(typed()));
    const exact = () => this.ids.some((id) => normalizeText(plugin.titleOf(id)) === normalizeText(typed()));
    const addNew = () => {
      if (!canAdd()) return;
      this.news.push(typed());
      fi.value = "";
      draw();
      fi.focus();
    };
    const draw = () => {
      box.empty();
      const q2 = normalizeText(fi.value);
      if (canAdd()) addButton(box, exact() ? `+ Create another ${typed()}` : `${this.newLabel}: ${typed()}`, addNew, "pn-multinew");
      for (const n of this.news) {
        const l = box.createEl("label", { cls: "pn-multirow" });
        const cb = l.createEl("input", { type: "checkbox" });
        cb.checked = true;
        cb.onchange = () => {
          this.news = this.news.filter((x) => x !== n);
          draw();
        };
        l.appendText(` ${n} `);
        l.createSpan({ cls: "pn-sub", text: "new" });
      }
      for (const id of this.ids) {
        if (q2 && !normalizeText(plugin.titleOf(id)).includes(q2)) continue;
        const l = box.createEl("label", { cls: "pn-multirow" });
        const cb = l.createEl("input", { type: "checkbox" });
        cb.checked = this.selected.has(id);
        cb.onchange = () => {
          if (cb.checked) this.selected.add(id);
          else this.selected.delete(id);
        };
        l.appendText(` ${plugin.label(id)} `);
        l.createSpan({ cls: "pn-sub", text: TYPE_LABEL[plugin.nameOf(id)] });
      }
      if (!this.ids.length && !this.news.length && !canAdd()) box.createDiv({ cls: "pn-empty", text: this.newLabel ? "Nobody yet: type a name to add someone new." : "Nothing to pick yet." });
    };
    fi.oninput = draw;
    draw();
    fi.onkeydown = (e) => {
      if (e.key === "Enter" && !e.isComposing && canAdd() && !exact()) {
        e.preventDefault();
        addNew();
      }
    };
    const row = c.createDiv({ cls: "pn-ask-btns" });
    addButton(row, "Save", () => {
      this.close();
      this.onSave(this.selected, this.news);
    }, "mod-cta");
    setTimeout(() => fi.focus(), 0);
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/dialogs/ReportDialog.ts
var import_obsidian19 = require("obsidian");
var ReportDialog = class extends import_obsidian19.Modal {
  constructor(plugin, rows, ms, n) {
    super(plugin.app);
    this.plugin = plugin;
    this.rows = rows;
    this.elapsedMs = ms;
    this.notesChecked = n;
  }
  onOpen() {
    const plugin = this.plugin, c = this.contentEl;
    this.setTitle(`Check references: ${plural(this.rows.length, "problem")}`);
    c.addClass("pn-report");
    c.createDiv({ cls: "pn-sub", text: `${this.notesChecked} notes checked in ${this.elapsedMs} ms. Nothing is changed unless you click a button on a row.` });
    if (!this.rows.length) c.createDiv({ cls: "pn-empty", text: "No problems found." });
    const by = /* @__PURE__ */ new Map();
    for (const r of this.rows) {
      if (!by.has(r.id)) by.set(r.id, []);
      by.get(r.id).push(r);
    }
    for (const [id, rs] of by) {
      const d = c.createDiv({ cls: "pn-reprow" });
      if (plugin.exists(id)) {
        const a = d.createEl("a", { cls: "internal-link", text: plugin.titleOf(id) });
        a.onclick = (e) => {
          e.preventDefault();
          this.close();
          plugin.openId(id);
        };
      } else d.createSpan({ text: rs[0].label || id });
      for (const r of rs) {
        const line = d.createDiv({ cls: "pn-sub", text: `${r.rule}: ${r.what} ` });
        if (r.action) {
          const b = line.createEl("button", { cls: "pn-repbtn", text: r.action[0] });
          b.onclick = async () => {
            b.disabled = true;
            await r.action[1]();
            b.setText("Done");
          };
        }
      }
    }
    const row = c.createDiv({ cls: "pn-ask-btns" });
    addButton(row, "Copy the report", async () => {
      await navigator.clipboard.writeText(this.rows.map((r) => `${r.id}	${r.rule}	${r.what}`).join("\n"));
      new import_obsidian19.Notice("Report copied");
    });
  }
};

// src/editor/livePreview.ts
var import_obsidian20 = require("obsidian");
var import_state2 = require("@codemirror/state");
var import_view2 = require("@codemirror/view");
var TITLES_CHANGED = import_state2.StateEffect.define();
var LIVE_PREVIEW_VIEWS = /* @__PURE__ */ new Set();
function redrawLivePreviewTitles() {
  for (const v of LIVE_PREVIEW_VIEWS) v.dispatch({ effects: TITLES_CHANGED.of(null) });
}
function livePreviewTitles(plugin) {
  class TitleWidget extends import_view2.WidgetType {
    constructor(text, target, broken = false) {
      super();
      this.text = text;
      this.target = target;
      this.broken = broken;
    }
    eq(o) {
      return o.text === this.text && o.target === this.target && o.broken === this.broken;
    }
    toDOM() {
      const s = createSpan({ cls: "cm-hmd-internal-link pn-lp-title" });
      s.dataset.pnTarget = this.target;
      const a = s.createEl("a", { cls: "internal-link" + (this.broken ? " pn-link-broken" : ""), text: this.text, href: "#" });
      a.onclick = (e) => {
        e.preventDefault();
        void plugin.openId(this.target.split("#")[0].split("/").pop().replace(/\.pnote$/, ""), e.ctrlKey || e.metaKey);
      };
      return s;
    }
    ignoreEvent() {
      return false;
    }
  }
  const held = import_view2.Decoration.mark({ class: "pn-held" });
  class SourceWords extends import_view2.WidgetType {
    constructor(text, broken) {
      super();
      this.text = text;
      this.broken = broken;
    }
    eq(o) {
      return o.text === this.text && o.broken === this.broken;
    }
    toDOM() {
      return createSpan({ cls: "pn-src-words" + (this.broken ? " pn-link-broken" : ""), text: this.text });
    }
  }
  const sourceWords = (view) => {
    const b = new import_state2.RangeSetBuilder();
    for (const { from, to } of view.visibleRanges) {
      const text = view.state.doc.sliceString(from, to);
      for (const m of text.matchAll(/\[\[([^\]|#\n]+)(#\^[^\]|\n]+)(?:\|[^\]\n]*)?\]\]/g)) {
        const id = m[1].split("/").pop().replace(/\.pnote$/, "");
        if (!plugin.workingCopies?.inDatabase(id)) continue;
        if (!sectionOfSubpath(id, m[2])) continue;
        const w = plugin.linkWords(id, m[2]);
        b.add(from + m.index + m[0].length, from + m.index + m[0].length, import_view2.Decoration.widget({ widget: new SourceWords(w.text, w.broken), side: 1 }));
      }
    }
    return b.finish();
  };
  const build = (view) => {
    const b = new import_state2.RangeSetBuilder();
    if (!view.state.field(import_obsidian20.editorLivePreviewField)) return sourceWords(view);
    const sel = view.state.selection.main;
    for (const { from, to } of view.visibleRanges) {
      const text = view.state.doc.sliceString(from, to);
      const marks = [];
      for (const m of text.matchAll(/\[\[([^\]|#\n]+)(#[^\]|\n]*)?\|[^\]\n]+\]\]/g)) {
        const id = m[1].split("/").pop().replace(/\.(pnote|md)$/, "");
        if (plugin.workingCopies?.inDatabase(id)) marks.push([from + m.index, from + m.index + m[0].length]);
      }
      for (const m of text.matchAll(/\[\[([^\]|#\n]+)(#[^\]|\n]+)?\]\]/g)) {
        const s = from + m.index, e = s + m[0].length;
        if (sel.from <= e && sel.to >= s) continue;
        const id = m[1].split("/").pop().replace(/\.pnote$/, "");
        if (!plugin.exists(id) || plugin.frontMatter(id)?.title == null) continue;
        while (marks.length && marks[0][0] < s) {
          const [ms, me] = marks.shift();
          b.add(ms, me, held);
        }
        const w = plugin.linkWords(id, m[2] ?? "");
        b.add(s + 2, e - 2, import_view2.Decoration.replace({ widget: new TitleWidget(w.text, m[1] + (m[2] || ""), w.broken) }));
      }
      for (const [ms, me] of marks) b.add(ms, me, held);
    }
    return b.finish();
  };
  return import_view2.ViewPlugin.fromClass(class {
    constructor(v) {
      this.view = v;
      LIVE_PREVIEW_VIEWS.add(v);
      this.decorations = build(v);
    }
    update(u) {
      if (u.docChanged || u.viewportChanged || u.selectionSet || u.startState.field(import_obsidian20.editorLivePreviewField, false) !== u.state.field(import_obsidian20.editorLivePreviewField, false) || u.transactions.some((tr) => tr.effects.some((e) => e.is(TITLES_CHANGED)))) this.decorations = build(u.view);
    }
    destroy() {
      LIVE_PREVIEW_VIEWS.delete(this.view);
    }
  }, { decorations: (v) => v.decorations });
}

// src/editor/TitleLinkSuggest.ts
var import_obsidian21 = require("obsidian");
var TitleLinkSuggest = class extends import_obsidian21.EditorSuggest {
  constructor(plugin) {
    super(plugin.app);
    this.plugin = plugin;
    this.includeArchive = null;
    this.setInstructions([{ command: "\u21B5", purpose: "insert link" }, { command: "alt A", purpose: "include archive" }]);
    this.scope.register(["Alt"], "a", () => {
      this.includeArchive = !this.archOn();
      const ed = this.context?.editor;
      if (ed) ed.setCursor(ed.getCursor());
      return false;
    });
  }
  archOn() {
    return this.includeArchive ?? pageIsArchived(this.plugin, this.file?.basename);
  }
  onTrigger(cursor, editor, file) {
    if (file !== this.file) this.includeArchive = null;
    if (pageIsArchived(this.plugin, file?.basename)) return null;
    const before = editor.getLine(cursor.line).slice(0, cursor.ch);
    const mm = before.match(/^(.*[^\w@])?@@([^\][|#]*)$/);
    if (!mm) return null;
    const q2 = mm[2];
    this.file = file;
    return { start: { line: cursor.line, ch: cursor.ch - q2.length - 2 }, end: cursor, query: q2 };
  }
  getSuggestions(ctx) {
    const plugin = this.plugin, arch = this.archOn();
    if (!ctx.query.trim()) return recentItems(plugin, ctx.file?.basename, arch);
    return rank(plugin, ctx.query, null, arch).filter((it) => it.id !== ctx.file?.basename).slice(0, 12);
  }
  renderSuggestion(it, el) {
    renderRow(this.plugin, it, el);
  }
  selectSuggestion(it) {
    const { editor, start, end } = this.context;
    const line = editor.getLine(end.line);
    const close = line.slice(end.ch, end.ch + 2) === "]]" ? 2 : 0;
    editor.replaceRange(this.plugin.linkText(it.id), start, { line: end.line, ch: end.ch + close });
  }
};

// src/editor/sectionMarkers.ts
var import_obsidian24 = require("obsidian");
var import_state3 = require("@codemirror/state");
var import_view3 = require("@codemirror/view");

// src/views/sectionLook.ts
var import_obsidian22 = require("obsidian");
var MAX_LEVEL = 6;
var depthClass = (d) => `pn-d${Math.max(0, Math.min(MAX_LEVEL, d))}`;
function framedClasses(depth) {
  return depth > 0 ? ["pn-framed", depthClass(depth)] : [];
}
function bottoms(parent, n) {
  let c = parent;
  for (let i = 0; i < n; i++) {
    c = c.createDiv({ cls: "pn-sec-close" });
    if (i === n - 1) c.addClass("is-inner");
  }
}
function sectionHeader(doc, s) {
  const d = doc.createElement("div");
  d.className = ["pn-sec", s.reading ? "pn-sec-rv" : "", "pn-framed", depthClass(s.level - 1), s.folded ? "is-folded" : ""].filter(Boolean).join(" ");
  d.dataset.level = String(s.level);
  d.dataset.id = s.id;
  d.dataset.prev = String(s.prev);
  if (s.reading) d.dataset.name = s.name;
  const closing = s.prev >= s.level ? s.prev - s.level + 1 : 0;
  if (closing) bottoms(d.createDiv({ cls: "pn-sec-closes" }), closing);
  else d.addClass("is-open-above");
  const row = d.createDiv({ cls: `pn-sec-row pn-lv${Math.min(MAX_LEVEL, s.level)}` });
  const fold = row.createSpan({ cls: "pn-sec-btn pn-sec-fold clickable-icon", attr: { "aria-label": s.folded ? "Unfold" : "Fold" } });
  (0, import_obsidian22.setIcon)(fold, s.folded ? "chevron-right" : "chevron-down");
  row.createSpan({ cls: "pn-sec-name", text: s.name || "(no name)" });
  const button2 = (el, fn) => {
    el.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
    });
    el.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      fn(e);
    });
  };
  button2(fold, s.onFold);
  if (!s.reading && s.onMenu) {
    const more = row.createSpan({ cls: "pn-sec-btn pn-sec-more clickable-icon", attr: { "aria-label": "Section menu" } });
    (0, import_obsidian22.setIcon)(more, "more-horizontal");
    button2(more, s.onMenu);
  }
  if (s.onClick) {
    const fn = s.onClick;
    d.addEventListener("mousedown", (e) => {
      e.preventDefault();
      fn(e);
    });
  }
  return d;
}
function sectionEnd(doc, depth, reading) {
  const d = doc.createElement("div");
  d.className = `pn-sec-end${reading ? " pn-sec-end-rv" : ""}`;
  d.dataset.depth = String(depth);
  if (depth > 0) bottoms(d, depth);
  return d;
}
function endOf(marks, k) {
  const lv = marks[k].level;
  for (let j = k + 1; j < marks.length; j++) if (marks[j].level <= lv) return j;
  return -1;
}
function shown(marks, folded) {
  const visible = [], prev = [];
  let hideTo = -1, last = 0;
  marks.forEach((m, k) => {
    const vis = hideTo < 0 || k >= hideTo;
    if (vis) hideTo = -1;
    visible.push(vis);
    prev.push(vis ? last : 0);
    if (vis) {
      last = m.level;
      if (folded.has(m.id)) {
        const e = endOf(marks, k);
        hideTo = e < 0 ? marks.length : e;
      }
    }
  });
  return { visible, prev, endDepth: last };
}

// src/views/logLook.ts
var import_obsidian23 = require("obsidian");
var LOG_ID = "pn-log";
function bottoms2(parent, n) {
  let c = parent;
  for (let i = 0; i < n; i++) {
    c = c.createDiv({ cls: "pn-sec-close" });
    if (i === n - 1) c.addClass("is-inner");
  }
}
var button = (el, fn) => {
  el.addEventListener("mousedown", (e) => {
    e.preventDefault();
    e.stopPropagation();
  });
  el.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    fn(e);
  });
};
function frameTop(d, level, prev) {
  const closing = prev >= level ? prev - level + 1 : 0;
  if (closing) bottoms2(d.createDiv({ cls: "pn-sec-closes" }), closing);
  else d.addClass("is-open-above");
}
function logHeader(doc, s) {
  const d = doc.createElement("div");
  d.className = ["pn-logh", s.reading ? "pn-logh-rv" : "", s.folded ? "is-folded" : ""].filter(Boolean).join(" ");
  d.dataset.prev = String(s.prev);
  d.dataset.count = String(s.count);
  frameTop(d, 1, s.prev);
  const row = d.createDiv({ cls: "pn-ent-row pn-lv1" });
  const fold = row.createSpan({ cls: "pn-sec-btn pn-logh-fold clickable-icon", attr: { "aria-label": s.folded ? "Unfold" : "Fold" } });
  (0, import_obsidian23.setIcon)(fold, s.folded ? "chevron-right" : "chevron-down");
  button(fold, s.onFold);
  row.createSpan({ cls: "pn-logh-name", text: "Log" });
  if (s.canAdd) {
    const add = row.createEl("button", { cls: "pn-tbtn pn-logh-add", text: "+ Add progress note" });
    button(add, s.onAdd);
  }
  if (!s.count) d.createDiv({ cls: "pn-logh-empty pn-framed pn-d1", text: "No progress notes yet." });
  return d;
}
function entryHeader(doc, s) {
  const d = doc.createElement("div");
  d.className = ["pn-entry", s.reading ? "pn-entry-rv" : "", "pn-framed", "pn-d1", s.folded ? "is-folded" : "", s.info.locked ? "is-locked" : ""].filter(Boolean).join(" ");
  d.dataset.id = s.id;
  d.dataset.prev = String(s.prev);
  frameTop(d, 2, s.prev);
  const row = d.createDiv({ cls: "pn-ent-row pn-lv2" });
  const fold = row.createSpan({ cls: "pn-sec-btn pn-entry-fold clickable-icon", attr: { "aria-label": s.folded ? "Unfold" : "Fold" } });
  (0, import_obsidian23.setIcon)(fold, s.folded ? "chevron-right" : "chevron-down");
  button(fold, s.onFold);
  row.createSpan({ cls: "pn-entry-date", text: s.info.date ? `${shortDate(s.info.date)} ${s.info.date.slice(0, 4)}` : "\u2014" });
  row.createSpan({ cls: "pn-tag pn-entry-kind", text: s.info.kind || "\u2014" });
  row.createSpan({ cls: "pn-entry-title", text: s.info.title });
  if (s.info.locked) row.createSpan({ cls: "pn-entry-lock", text: "being edited in another tab" });
  const open = row.createSpan({ cls: "pn-sec-btn pn-entry-open clickable-icon", attr: { "aria-label": "Open as its own note" } });
  (0, import_obsidian23.setIcon)(open, "external-link");
  button(open, s.onOpen);
  if (!s.reading && s.onMenu) {
    const more = row.createSpan({ cls: "pn-sec-btn pn-entry-more clickable-icon", attr: { "aria-label": "Log entry menu" } });
    (0, import_obsidian23.setIcon)(more, "more-horizontal");
    button(more, s.onMenu);
  }
  if (s.onClick) {
    const fn = s.onClick;
    d.addEventListener("mousedown", (e) => {
      e.preventDefault();
      fn(e);
    });
  }
  return d;
}
function lockNote(doc, task) {
  const d = doc.createElement("div");
  d.className = "pn-entry-locknote";
  d.createEl("strong", { text: "Being edited in another tab: " });
  d.appendText(`this entry's text has changes not saved yet on the page of ${task}, so it is read-only here until they are saved there (Ctrl+S, or closing that tab) or undone.`);
  return d;
}

// src/editor/sectionMarkers.ts
var setMarks = import_state3.StateEffect.define();
var ownChange = import_state3.Annotation.define();
var USER = ["input", "delete", "move", "undo", "redo", "select"];
var isUser = (tr) => USER.some((u) => tr.isUserEvent(u));
var EDITS = ["input", "delete", "move", "undo", "redo"];
var foldSection = import_state3.StateEffect.define();
var refreshLog = import_state3.StateEffect.define();
var SectionMarkers = class _SectionMarkers {
  constructor(host) {
    this.views = /* @__PURE__ */ new Set();
    this.log = [];
    // the shortcut after typing: every finished heading line (not under a cursor) whose level fits, top down. Also run
    // before a save of the editor when typing is waiting for it (an action's flush can save before the timer runs)
    this.pending = /* @__PURE__ */ new WeakSet();
    this.host = host;
    this.field = import_state3.StateField.define({
      create: (state) => {
        const path = state.field(import_obsidian24.editorInfoField, false)?.file?.path;
        if (!path || !host.sectioned(path)) return { marks: [], ready: false };
        const m = host.known(path, state.doc.toString());
        return m ? { marks: m.map((x) => ({ ...x })), ready: true } : { marks: [], ready: false };
      },
      update: (v, tr) => {
        for (const e of tr.effects) if (e.is(setMarks)) return { marks: e.value.marks.map((x) => ({ ...x })), ready: e.value.ready };
        if (!tr.docChanged) return v;
        if (!v.ready && !tr.annotation(ownChange)) {
          const path2 = tr.state.field(import_obsidian24.editorInfoField, false)?.file?.path, k = path2 && host.sectioned(path2) ? host.known(path2, tr.startState.doc.toString()) : null;
          if (k) return { marks: k.map((m) => ({ ...m, pos: tr.changes.mapPos(m.pos, -1) })), ready: true };
        }
        if (isUser(tr) || tr.annotation(ownChange)) return { marks: v.marks.map((m) => ({ ...m, pos: tr.changes.mapPos(m.pos, -1) })), ready: v.ready };
        const path = tr.state.field(import_obsidian24.editorInfoField, false)?.file?.path, now = tr.state.doc.toString();
        if (path && host.sectioned(path)) {
          const known = host.known(path, now);
          if (known) return { marks: known.map((x) => ({ ...x })), ready: true };
          const twin = this.twinOf(path, tr.state.doc);
          if (twin) return twin;
        }
        let whole = false;
        tr.changes.iterChanges((fA, tA) => {
          if (fA === 0 && tA === tr.startState.doc.length) whole = true;
        });
        if (!whole) return { marks: v.marks.map((m) => ({ ...m, pos: tr.changes.mapPos(m.pos, -1) })), ready: v.ready };
        const was = tr.startState.doc.toString(), max = Math.min(was.length, now.length);
        let a = 0;
        while (a < max && was.charCodeAt(a) === now.charCodeAt(a)) a++;
        let b = 0;
        while (b < max - a && was.charCodeAt(was.length - 1 - b) === now.charCodeAt(now.length - 1 - b)) b++;
        const d = now.length - was.length;
        return { marks: v.marks.map((m) => ({ ...m, pos: m.pos <= a ? m.pos : m.pos >= was.length - b ? m.pos + d : a })), ready: v.ready };
      }
    });
    this.folds = import_state3.StateField.define({
      create: () => /* @__PURE__ */ new Set(),
      update: (v, tr) => {
        const effs = tr.effects.filter((e) => e.is(foldSection));
        let cur = v;
        if (effs.length) {
          const n = new Set(v);
          for (const e of effs) {
            if (e.value.fold) n.add(e.value.id);
            else n.delete(e.value.id);
          }
          cur = n;
        }
        if (!cur.size) return cur;
        const st = tr.state.field(this.field, false);
        if (!st?.ready) return /* @__PURE__ */ new Set();
        const items = this.itemsOf(tr.state, st.marks);
        if ([...cur].some((id) => !items.some((m) => m.id === id))) cur = new Set([...cur].filter((id) => items.some((m) => m.id === id)));
        if (effs.length || !tr.docChanged && !tr.selection) return cur;
        const heads = tr.state.selection.ranges.map((r) => r.head);
        for (const id of [...cur]) {
          const r = _SectionMarkers.foldRange(items, id, tr.state.doc);
          if (r && heads.some((h) => h >= r.from && h <= r.to)) {
            const n = new Set(cur);
            n.delete(id);
            cur = n;
          }
        }
        return cur;
      }
    });
    this.logVer = import_state3.StateField.define({ create: () => 0, update: (v, tr) => tr.effects.some((e) => e.is(refreshLog)) ? v + 1 : v });
  }
  pathOf(v) {
    return v.state.field(import_obsidian24.editorInfoField, false)?.file?.path ?? null;
  }
  // ---------- round 5, phase 3: the page's outline (sections, then the Log and its entries) ----------
  static items(marks, log, len) {
    const out = marks.filter((m) => !m.entry).map((m) => ({ id: m.id, level: m.level, pos: m.pos, kind: "section", mark: m }));
    if (!log) return out;
    const ents = marks.filter((m) => m.entry);
    out.push({ id: LOG_ID, level: 1, pos: ents[0]?.pos ?? len, kind: "log", mark: null });
    for (const m of ents) out.push({ id: m.id, level: 2, pos: m.pos, kind: "entry", mark: m });
    return out;
  }
  itemsOf(state, marks) {
    const p = state.field(import_obsidian24.editorInfoField, false)?.file?.path;
    return _SectionMarkers.items(marks, !!p && this.host.hasLog(p), state.doc.length);
  }
  // where the Log starts in the text (the first entry's separator; the end when it has none): sections and their UI stop there
  static logStart(marks, len) {
    const e = marks.find((m) => m.entry);
    return e ? e.pos - 1 : len;
  }
  // an entry's region: from its mark to the separator of the next entry (or the end)
  static regionOf(marks, id, len) {
    const k = marks.findIndex((m) => m.entry && m.id === id);
    if (k < 0) return null;
    const next = marks[k + 1];
    return { from: marks[k].pos, to: next ? next.pos - 1 : len };
  }
  // an entry's text in this editor (null: it has no such region)
  regionText(v, id) {
    const st = v.state.field(this.field, false);
    if (!st?.ready) return null;
    const r = _SectionMarkers.regionOf(st.marks, id, v.state.doc.length);
    return r ? v.state.doc.sliceString(r.from, r.to) : null;
  }
  // the Log's headers drawn again in every editor whose page has a Log or is an entry's (after the database or another tab changed)
  // (the editors of tasks' pages and of entries' own pages; the effect only counts, and the headers are drawn again only
  // where they differ)
  refreshLogs() {
    for (const v of this.views) {
      const p = this.pathOf(v);
      if (p && this.host.logRelated(p)) v.dispatch({ effects: refreshLog.of(null) });
    }
  }
  state(v) {
    return v.state.field(this.field, false) ?? null;
  }
  // another editor of this note showing exactly this text, with marks
  twinOf(path, doc) {
    for (const o of this.views) {
      const s = o.state.field(this.field, false);
      if (s?.ready && this.pathOf(o) === path && o.state.doc.eq(doc)) return { marks: s.marks.map((x) => ({ ...x })), ready: true };
    }
    return null;
  }
  // an editor with no marks: the marks the plugin knows for its text, if any
  adopt(view) {
    const st = view.state.field(this.field, false), path = this.pathOf(view);
    if (!st || st.ready || !path || !this.host.sectioned(path)) return;
    const k = this.host.known(path, view.state.doc.toString());
    if (k) view.dispatch({ effects: setMarks.of({ marks: k, ready: true }), annotations: ownChange.of(true) });
  }
  // the marks of an editor of this note whose text is exactly this one
  marksOfText(path, text) {
    for (const v of this.viewsOf(path)) {
      const st = v.state.field(this.field, false);
      if (st?.ready && v.state.doc.length === text.length && v.state.doc.toString() === text) return st.marks.map((m) => ({ ...m }));
    }
    return null;
  }
  viewsOf(path) {
    return [...this.views].filter((v) => this.pathOf(v) === path);
  }
  // the marks set from outside (a patch, the outside-edit response), in every editor of the note
  put(path, st) {
    for (const v of this.viewsOf(path)) v.dispatch({ effects: setMarks.of(st), annotations: ownChange.of(true) });
  }
  // after the plugin changed the marks in one editor: the note's other editors (other tabs, which Obsidian keeps in step
  // with this one's text, not with our marks) get the same marks once they have the same text
  syncTwins(from) {
    const path = this.pathOf(from);
    if (!path) return;
    const go = () => {
      const st = from.state.field(this.field, false);
      if (!st?.ready) return;
      for (const v of this.viewsOf(path)) {
        if (v === from || !v.state.doc.eq(from.state.doc)) continue;
        const o = v.state.field(this.field, false);
        if (!o || !o.ready || JSON.stringify(o.marks) !== JSON.stringify(st.marks)) v.dispatch({ effects: setMarks.of({ marks: st.marks, ready: true }), annotations: ownChange.of(true) });
      }
    };
    go();
    window.setTimeout(go, 0);
    window.setTimeout(go, 120);
  }
  // ---------- reading a note's text ----------
  static bodyStart(doc) {
    return frontMatterText(doc.sliceString(0, Math.min(doc.length, 2e4))).length;
  }
  // the index of the section a position is in (-1: the note's own text)
  static sectionAt(marks, pos) {
    let k = -1;
    marks.forEach((m, i) => {
      if (m.pos <= pos) k = i;
    });
    return k;
  }
  // the text a folded section hides: from its text's start to the end of its last line (its subsections included)
  // (round 5, phase 3: over the page's outline; the Log with no entries, at the end, ends nothing)
  static foldRange(items, id, doc) {
    const k = items.findIndex((m) => m.id === id);
    if (k < 0) return null;
    const e = endOf(items, k), endItem = e < 0 ? null : items[e];
    const from = Math.min(items[k].pos, doc.length), to = Math.min(doc.length, !endItem || endItem.kind === "log" && endItem.pos >= doc.length ? doc.length : endItem.pos - 1);
    return { from, to: Math.max(from, to) };
  }
  // ATX headings typed in the text (outside code, as Obsidian reads them), each with whether its level fits where it is
  static typedHeadings(state, marks) {
    const doc = state.doc, all = doc.toString();
    if (!all.includes("#")) return [];
    const start = frontMatterText(all).length, body = all.slice(start), lines = linesOf(body), out = [];
    const firstLine = doc.lineAt(start).number + (start > 0 && doc.lineAt(start).from !== start ? 1 : 0), logAt = _SectionMarkers.logStart(marks, doc.length);
    for (const h of scanLines(lines).headings) {
      if (!h.atx) continue;
      const l = doc.line(firstLine + h.line);
      if (l.from >= logAt && marks.some((m) => m.entry)) continue;
      out.push({ line: l.number, from: l.from, to: l.to, level: h.level, name: cleanName(h.text), fits: levelFits(marks.filter((m) => m.pos <= l.from), h.level) });
    }
    return out;
  }
  // ---------- the extension ----------
  extension() {
    const field = this.field, folds = this.folds, logVer = this.logVer, host = this.host;
    const toggle = (v, id) => this.toggleFold(v, id), menu = (v, m, e) => this.host.menu(v, m, e), openOwn = (v) => this.openOwnText(v);
    class Marker extends import_view3.WidgetType {
      constructor(m, prev, folded) {
        super();
        this.m = m;
        this.prev = prev;
        this.folded = folded;
      }
      eq(o) {
        return o.m.id === this.m.id && o.m.name === this.m.name && o.m.level === this.m.level && o.prev === this.prev && o.folded === this.folded;
      }
      toDOM(view) {
        return sectionHeader(view.dom.ownerDocument, {
          id: this.m.id,
          level: this.m.level,
          name: this.m.name,
          prev: this.prev,
          folded: this.folded,
          reading: false,
          onFold: () => toggle(view, this.m.id),
          onMenu: (e) => {
            const s = view.state.field(field, false)?.marks.find((x) => x.id === this.m.id);
            if (s) menu(view, s, e);
          },
          // a click on a header: the cursor at the start of its section's text (a folded section unfolds)
          onClick: () => {
            const s = view.state.field(field, false)?.marks.find((x) => x.id === this.m.id);
            if (!s) return;
            view.dispatch({ selection: { anchor: s.pos }, scrollIntoView: true, effects: foldSection.of({ id: s.id, fold: false }) });
            view.focus();
          }
        });
      }
      ignoreEvent() {
        return true;
      }
    }
    class LogHead extends import_view3.WidgetType {
      constructor(prev, folded, count, canAdd) {
        super();
        this.prev = prev;
        this.folded = folded;
        this.count = count;
        this.canAdd = canAdd;
      }
      eq(o) {
        return o.prev === this.prev && o.folded === this.folded && o.count === this.count && o.canAdd === this.canAdd;
      }
      toDOM(view) {
        return logHeader(view.dom.ownerDocument, { prev: this.prev, folded: this.folded, reading: false, count: this.count, canAdd: this.canAdd, onFold: () => toggle(view, LOG_ID), onAdd: () => host.addEntry(view) });
      }
      ignoreEvent() {
        return true;
      }
    }
    class EntryHead extends import_view3.WidgetType {
      constructor(id, info, prev, folded) {
        super();
        this.id = id;
        this.info = info;
        this.prev = prev;
        this.folded = folded;
      }
      eq(o) {
        return o.id === this.id && o.prev === this.prev && o.folded === this.folded && JSON.stringify(o.info) === JSON.stringify(this.info);
      }
      toDOM(view) {
        return entryHeader(view.dom.ownerDocument, {
          id: this.id,
          info: this.info,
          prev: this.prev,
          folded: this.folded,
          reading: false,
          onFold: () => toggle(view, this.id),
          onOpen: (e) => host.openEntry(this.id, e),
          onMenu: (e) => host.entryMenu(view, this.id, e),
          // a click on the header: the cursor at the start of the entry's text (a folded entry unfolds)
          onClick: () => {
            const s = view.state.field(field, false)?.marks.find((x) => x.entry && x.id === this.id);
            if (!s) return;
            view.dispatch({ selection: { anchor: s.pos }, scrollIntoView: true, effects: [foldSection.of({ id: s.id, fold: false }), foldSection.of({ id: LOG_ID, fold: false })] });
            view.focus();
          }
        });
      }
      ignoreEvent() {
        return true;
      }
    }
    class LockNote extends import_view3.WidgetType {
      constructor(task) {
        super();
        this.task = task;
      }
      eq(o) {
        return o.task === this.task;
      }
      toDOM(view) {
        return lockNote(view.dom.ownerDocument, this.task);
      }
      ignoreEvent() {
        return true;
      }
    }
    class End extends import_view3.WidgetType {
      constructor(depth) {
        super();
        this.depth = depth;
      }
      eq(o) {
        return o.depth === this.depth;
      }
      toDOM(view) {
        return sectionEnd(view.dom.ownerDocument, this.depth, false);
      }
      ignoreEvent() {
        return true;
      }
    }
    class OwnText extends import_view3.WidgetType {
      eq() {
        return true;
      }
      toDOM(view) {
        const d = view.dom.ownerDocument.createElement("div");
        d.className = "pn-own-text";
        d.createSpan({ cls: "pn-own-text-hint", text: "Text above the sections: click to write" });
        d.addEventListener("mousedown", (e) => {
          e.preventDefault();
          openOwn(view);
        });
        return d;
      }
      ignoreEvent() {
        return true;
      }
    }
    const itemsOf = (state, marks) => this.itemsOf(state, marks);
    const replaced = (state) => {
      const st = state.field(field), f = state.field(folds);
      if (!st.ready || !f.size) return import_view3.Decoration.none;
      const items = itemsOf(state, st.marks), vis = shown(items, f).visible, out = [];
      for (let k = 0; k < items.length; k++) {
        if (!vis[k] || !f.has(items[k].id)) continue;
        const r = _SectionMarkers.foldRange(items, items[k].id, state.doc);
        if (r && r.to > r.from) out.push(import_view3.Decoration.replace({ block: true }).range(r.from, r.to));
      }
      return import_view3.Decoration.set(out, true);
    };
    const markers = import_view3.EditorView.decorations.compute([field, folds, logVer], (state) => {
      const st = state.field(field), path = state.field(import_obsidian24.editorInfoField, false)?.file?.path ?? null;
      const out = [], len = state.doc.length;
      const by = path ? host.lockedBy(path) : null;
      if (by !== null) out.push(import_view3.Decoration.widget({ widget: new LockNote(by), block: true, side: -4e3 }).range(_SectionMarkers.bodyStart(state.doc)));
      const log = !!path && st.ready && host.hasLog(path);
      if (!st.ready || !st.marks.length && !log) return import_view3.Decoration.set(out, true);
      const f = state.field(folds), items = _SectionMarkers.items(st.marks, log, len), sh = shown(items, f);
      const ents = st.marks.filter((m) => m.entry).length;
      items.forEach((m, k) => {
        if (!sh.visible[k] || m.pos > len) return;
        if (m.kind === "section") out.push(import_view3.Decoration.widget({ widget: new Marker(m.mark, sh.prev[k], f.has(m.id)), block: true, side: -1 }).range(m.pos));
        else if (m.kind === "log") out.push(import_view3.Decoration.widget({ widget: new LogHead(sh.prev[k], f.has(m.id), ents, host.canAdd(path)), block: true, side: ents ? -3 : 2 }).range(m.pos));
        else out.push(import_view3.Decoration.widget({ widget: new EntryHead(m.id, host.entry(m.id), sh.prev[k], f.has(m.id)), block: true, side: -2 }).range(m.pos));
      });
      if (sh.endDepth > 0) out.push(import_view3.Decoration.widget({ widget: new End(sh.endDepth), block: true, side: log && !ents ? 3 : 1 }).range(len));
      const top = _SectionMarkers.bodyStart(state.doc), first = st.marks.find((m) => !m.entry);
      if (first && first.pos === top && top <= len) out.push(import_view3.Decoration.widget({ widget: new OwnText(), block: true, side: -5e3 }).range(top));
      return import_view3.Decoration.set(out, true);
    });
    const hidden = import_view3.EditorView.decorations.compute([field, folds], replaced);
    const atomic = import_view3.EditorView.atomicRanges.of((view) => replaced(view.state));
    const frames = import_view3.ViewPlugin.fromClass(class {
      constructor(v) {
        this.decorations = this.build(v);
      }
      update(u) {
        if (u.docChanged || u.viewportChanged || u.startState.field(field, false) !== u.state.field(field, false) || u.startState.field(logVer, false) !== u.state.field(logVer, false)) this.decorations = this.build(u.view);
      }
      build(v) {
        const st = v.state.field(field, false);
        if (!st?.ready || !st.marks.length) return import_view3.Decoration.none;
        const out = [], doc = v.state.doc, lockedIds = new Set(st.marks.filter((m) => m.entry && host.entry(m.id).locked).map((m) => m.id));
        for (const { from, to } of v.visibleRanges) {
          for (let pos = from; pos <= to; ) {
            const l = doc.lineAt(pos), k = _SectionMarkers.sectionAt(st.marks, l.from), m = k >= 0 ? st.marks[k] : null;
            if (m?.entry) out.push(import_view3.Decoration.line({ class: [...framedClasses(2), "pn-entry-line", lockedIds.has(m.id) ? "pn-entry-locked" : ""].filter(Boolean).join(" ") }).range(l.from));
            else if (m) out.push(import_view3.Decoration.line({ class: framedClasses(m.level).join(" ") }).range(l.from));
            pos = l.to + 1;
          }
        }
        return import_view3.Decoration.set(out, true);
      }
    }, { decorations: (p) => p.decorations });
    const errors = import_view3.ViewPlugin.fromClass(class {
      constructor(v) {
        this.decorations = this.build(v);
      }
      update(u) {
        if (u.docChanged || u.transactions.some((t) => t.effects.some((e) => e.is(setMarks)))) this.decorations = this.build(u.view);
      }
      build(v) {
        const st = v.state.field(field, false);
        if (!st?.ready) return import_view3.Decoration.none;
        return import_view3.Decoration.set(_SectionMarkers.typedHeadings(v.state, st.marks).filter((h) => !h.fits).map((h) => import_view3.Decoration.line({ class: "pn-sec-error", attributes: { title: `No section above at level ${h.level - 1}: this heading stays text (add one above, or use fewer #)` } }).range(h.from)), true);
      }
    }, { decorations: (p) => p.decorations });
    const protect = import_state3.EditorState.transactionFilter.of((tr) => {
      if (!tr.docChanged || tr.annotation(ownChange) || !EDITS.some((u) => tr.isUserEvent(u))) return tr;
      const path = tr.startState.field(import_obsidian24.editorInfoField, false)?.file?.path ?? null;
      if (path && host.lockedBy(path) !== null) {
        this.log.push({ at: Date.now(), event: "locked-refused", extra: { path } });
        return [];
      }
      const st = tr.startState.field(field, false);
      if (!st?.ready) return tr;
      let marked = false;
      tr.changes.iterChanges((_a, _b, _c, _d, ins) => {
        if (hasMarkChars(ins.toString())) marked = true;
      });
      if (marked) return [];
      const doc = tr.startState.doc;
      for (const m of st.marks) {
        if (!m.entry || !host.entry(m.id).locked) continue;
        const r = _SectionMarkers.regionOf(st.marks, m.id, doc.length);
        let hit = false;
        tr.changes.iterChanges((fA, tA) => {
          if (tA >= r.from && fA <= r.to) hit = true;
        });
        if (hit) {
          this.log.push({ at: Date.now(), event: "locked-refused", extra: { path, entry: m.id } });
          return [];
        }
      }
      const zones = st.marks.filter((m) => m.pos > 0 && m.pos <= doc.length && doc.sliceString(m.pos - 1, m.pos) === "\n").map((m) => [m.pos - 1, m.pos]);
      if (!zones.length) return tr;
      const ue = tr.annotation(import_state3.Transaction.userEvent) ?? null;
      let touched = false, cursorAt = null;
      const out = [];
      tr.changes.iterChanges((fA, tA, _fB, _tB, ins) => {
        let pieces = [[fA, tA]];
        for (const [a0, b0] of zones) {
          const next = [];
          for (const [a, b] of pieces) {
            if (b <= a0 || a >= b0) {
              next.push([a, b]);
              continue;
            }
            touched = true;
            if (a < a0) next.push([a, a0]);
            if (b > b0) next.push([b0, b]);
          }
          pieces = next;
        }
        for (const [a, b] of pieces) if (b > a) out.push({ from: a, to: b });
        if (ins.length) {
          out.push({ from: fA, insert: ins.toString() });
          cursorAt = fA;
        }
      });
      if (!touched) return tr;
      if (ue?.startsWith("move.line")) return [];
      const cs = import_state3.ChangeSet.of(out, doc.length);
      const spec = { changes: cs, scrollIntoView: tr.scrollIntoView };
      if (ue) spec.annotations = import_state3.Transaction.userEvent.of(ue);
      if (cursorAt !== null) spec.selection = import_state3.EditorSelection.cursor(cs.mapPos(cursorAt, 1));
      return spec;
    });
    const shortcut = import_view3.EditorView.updateListener.of((u) => {
      if (u.docChanged) host.docChanged(u.view);
      if (!u.docChanged || u.transactions.some((t) => t.annotation(ownChange)) || !u.transactions.some(isUser)) return;
      const st = u.state.field(field, false);
      if (!st?.ready) {
        this.log.push({ at: Date.now(), event: "shortcut-not-ready" });
        return;
      }
      this.pending.add(u.view);
      window.setTimeout(() => this.convertPending(u.view), 0);
    });
    const views = this.views, adopt = (v) => this.adopt(v), track = import_view3.ViewPlugin.define((view) => {
      views.add(view);
      window.setTimeout(() => adopt(view), 0);
      return { update(u) {
        if (u.docChanged && !u.state.field(field, false)?.ready) window.setTimeout(() => adopt(u.view), 0);
      }, destroy() {
        views.delete(view);
      } };
    });
    return [field, folds, logVer, markers, hidden, atomic, frames, errors, protect, shortcut, track];
  }
  // ---------- changes made by the plugin (the shortcut, our UI) ----------
  newId(view, marks) {
    const note = (this.pathOf(view) ?? "note").split("/").pop().replace(/\.pnote$/, ""), taken = new Set(marks.map((m) => m.id));
    for (; ; ) {
      const id = `${note}:${Math.random().toString(36).slice(2, 8)}`;
      if (id.length > note.length + 3 && !taken.has(id)) return id;
    }
  }
  // a section put where line `l` starts (its text from there to the next marker), with the line's own text removed
  // first when `removeLine` (the shortcut). Keeps every section but the last with a line of its own
  insertAt(view, lineNo, level, name, removeLine) {
    const st = view.state.field(this.field, false);
    if (!st?.ready) return null;
    const doc = view.state.doc, l = doc.line(lineNo), marks = st.marks;
    const atStart = marks.some((m) => m.pos === l.from), hasBreak = l.to < doc.length;
    let change, pos;
    if (removeLine) {
      const nextAt = marks.some((m) => m.pos === l.to + 1);
      if (!atStart && !nextAt && hasBreak) {
        change = { from: l.from, to: l.to + 1 };
        pos = l.from;
      } else if (!atStart) {
        change = { from: l.from, to: l.to };
        pos = l.from;
      } else if (hasBreak && !nextAt) {
        change = { from: l.from, to: l.to };
        pos = l.from + 1;
      } else {
        change = { from: l.from, to: l.to, insert: "\n" };
        pos = l.from + 1;
      }
    } else if (atStart) {
      change = { from: l.from, to: l.from, insert: "\n" };
      pos = l.from + 1;
    } else {
      change = { from: l.from, to: l.from };
      pos = l.from;
    }
    const cs = import_state3.ChangeSet.of([change], doc.length), id = this.newId(view, marks);
    const next = [...marks.map((m) => ({ ...m, pos: cs.mapPos(m.pos, -1) })), { id, level, name: cleanName(name), pos }].sort((a, b) => a.pos - b.pos);
    view.dispatch({ changes: change, effects: setMarks.of({ marks: next, ready: true }), annotations: [ownChange.of(true), import_state3.Transaction.addToHistory.of(false)] });
    this.syncTwins(view);
    return id;
  }
  // the shortcut, for the first finished heading (not on a line with a cursor) whose level fits; false when none
  convertOne(view) {
    const st = view.state.field(this.field, false);
    if (!st?.ready) return false;
    const heads = view.state.selection.ranges.map((r) => view.state.doc.lineAt(r.head).number);
    const h = _SectionMarkers.typedHeadings(view.state, st.marks).find((x) => x.fits && !heads.includes(x.line));
    if (!h) return false;
    const id = this.insertAt(view, h.line, h.level, h.name, true);
    this.log.push({ at: Date.now(), event: "shortcut", extra: { id, name: h.name, level: h.level } });
    if (this.log.length > 100) this.log.shift();
    return id !== null;
  }
  convertPending(view) {
    if (!this.pending.has(view)) return;
    this.pending.delete(view);
    for (let pass = 0; pass < 20 && this.convertOne(view); pass++) {
    }
  }
  // our UI: a section (or a subsection of the section the cursor is in) starting at the cursor's line
  addSection(view, name, sub) {
    const st = view.state.field(this.field, false);
    if (!st?.ready) return null;
    const head = view.state.selection.main.head, k = _SectionMarkers.sectionAt(st.marks, head), cur = k >= 0 ? st.marks[k].level : 0;
    if (k >= 0 && st.marks[k].entry) return null;
    const level = Math.min(6, Math.max(1, sub ? cur + 1 : cur || 1));
    const line = view.state.doc.lineAt(Math.max(head, _SectionMarkers.bodyStart(view.state.doc)));
    if (!levelFits(st.marks.filter((m) => m.pos <= line.from), level)) return null;
    const id = this.insertAt(view, line.number, level, name, false);
    if (id) this.host.changed(view);
    return id;
  }
  rename(view, id, name) {
    const st = view.state.field(this.field, false);
    if (!st?.ready || !st.marks.some((m) => m.id === id) || !cleanName(name)) return false;
    view.dispatch({ effects: setMarks.of({ marks: st.marks.map((m) => m.id === id ? { ...m, name: cleanName(name) } : m), ready: true }), annotations: ownChange.of(true) });
    this.syncTwins(view);
    this.host.changed(view);
    return true;
  }
  // its text joins the section above (or the note's own text); refused while it has subsections
  remove(view, id) {
    const st = view.state.field(this.field, false);
    if (!st?.ready) return "none";
    const k = st.marks.findIndex((m) => m.id === id);
    if (k < 0) return "none";
    const next = st.marks[k + 1];
    if (next && next.level > st.marks[k].level) return "has-subsections";
    view.dispatch({ effects: setMarks.of({ marks: st.marks.filter((m) => m.id !== id), ready: true }), annotations: ownChange.of(true) });
    this.syncTwins(view);
    this.host.changed(view);
    return "removed";
  }
  // ---------- round 5, phase 2: folding, a subsection from a header's menu, the note's own text ----------
  folded(view) {
    return view.state.field(this.folds, false) ?? /* @__PURE__ */ new Set();
  }
  // fold or unfold a section in this editor; a cursor in the text being hidden moves to just above the section (the end
  // of the text before it), so the fold is not undone at once
  toggleFold(view, id, fold) {
    const st = view.state.field(this.field, false), items = st?.ready ? this.itemsOf(view.state, st.marks) : [];
    if (!st?.ready || !items.some((m) => m.id === id)) return false;
    const on = fold ?? !this.folded(view).has(id), r = _SectionMarkers.foldRange(items, id, view.state.doc);
    const spec = { effects: foldSection.of({ id, fold: on }) };
    if (on && r) {
      const head = view.state.selection.main.head;
      if (head >= r.from && head <= r.to) {
        const top = _SectionMarkers.bodyStart(view.state.doc);
        if (r.from - 1 >= top && r.from > 0) spec.selection = { anchor: r.from - 1 };
        else if (r.to < view.state.doc.length) spec.selection = { anchor: r.to + 1 };
      }
    }
    view.dispatch(spec);
    this.log.push({ at: Date.now(), event: on ? "fold" : "unfold", extra: { id } });
    if (this.log.length > 100) this.log.shift();
    return true;
  }
  // a header's menu, "Add subsection": a new last subsection of that section (one level deeper, after its existing
  // subsections), with an empty line of its own and the cursor in it; the section unfolded. Our UI, as addSection
  addSubsectionOf(view, id, name) {
    const st = view.state.field(this.field, false);
    if (!st?.ready || !cleanName(name)) return null;
    const k = st.marks.findIndex((m) => m.id === id);
    if (k < 0) return null;
    const level = st.marks[k].level + 1;
    if (level > 6) return null;
    const e = endOf(st.marks, k), doc = view.state.doc, nid = this.newId(view, st.marks);
    const at = e < 0 ? doc.length : st.marks[e].pos, pos = e < 0 ? doc.length + 1 : at;
    const marks = [...st.marks.map((m) => ({ ...m, pos: e >= 0 && m.pos >= at ? m.pos + 1 : m.pos })), { id: nid, level, name: cleanName(name), pos }].sort((a, b) => a.pos - b.pos || (a.id === nid ? -1 : b.id === nid ? 1 : 0));
    view.dispatch({ changes: { from: at, insert: "\n" }, selection: { anchor: pos }, scrollIntoView: true, effects: [setMarks.of({ marks, ready: true }), foldSection.of({ id, fold: false })], annotations: [ownChange.of(true), import_state3.Transaction.addToHistory.of(false)] });
    this.syncTwins(view);
    this.host.changed(view);
    view.focus();
    return nid;
  }
  // the drawn place above the first section: a line opened there for the note's own text (the first section moves down),
  // the cursor on it; a blank line after it when the first section's text starts with text (else Markdown would join the
  // two into one paragraph, and Reading view would draw the section's header above both). Kept out of the undo history,
  // like the shortcut (#234): the line break before a section cannot be deleted, so Undo could not take it back
  openOwnText(view) {
    const st = view.state.field(this.field, false);
    if (!st?.ready || !st.marks.length) return false;
    const doc = view.state.doc, top = _SectionMarkers.bodyStart(doc);
    if (st.marks[0].pos !== top || st.marks[0].entry) return false;
    const insert = top < doc.length && doc.lineAt(top).text.trim() ? "\n\n" : "\n";
    const marks = st.marks.map((m) => ({ ...m, pos: m.pos + insert.length }));
    view.dispatch({ changes: { from: top, insert }, selection: { anchor: top }, scrollIntoView: true, effects: setMarks.of({ marks, ready: true }), annotations: [ownChange.of(true), import_state3.Transaction.addToHistory.of(false)] });
    this.syncTwins(view);
    view.focus();
    this.log.push({ at: Date.now(), event: "own-text", extra: { top } });
    if (this.log.length > 100) this.log.shift();
    return true;
  }
  // the section the cursor is in (for the commands), or null in the note's own text
  current(view) {
    const st = view.state.field(this.field, false);
    if (!st?.ready) return null;
    const k = _SectionMarkers.sectionAt(st.marks, view.state.selection.main.head);
    return k >= 0 && !st.marks[k].entry ? st.marks[k] : null;
  }
};

// src/editor/pageLayout.ts
var import_obsidian25 = require("obsidian");
var import_state4 = require("@codemirror/state");
var import_view4 = require("@codemirror/view");
var recheckPage = import_state4.StateEffect.define();
var NONE = { id: null, path: null, top: 0 };
var PageLayout = class _PageLayout {
  constructor(host) {
    this.views = /* @__PURE__ */ new Set();
    // the drawn block of each editor, kept while the editor lives: CodeMirror drops a widget's DOM when it scrolls out of
    // view and asks for it again later; the same block comes back (its lists keep their state)
    this.drawn = /* @__PURE__ */ new Map();
    this.host = host;
    this.field = import_state4.StateField.define({
      create: (state) => this.pageOfState(state),
      update: (v, tr) => {
        if (tr.effects.some((e) => e.is(recheckPage))) return this.pageOfState(tr.state);
        if (!tr.docChanged) return v;
        const path = _PageLayout.pathOf(tr.state);
        if (path !== v.path) return this.pageOfState(tr.state);
        if (!v.id) return v;
        return { ...v, top: _PageLayout.topMoved(v.top, tr) };
      }
    });
  }
  static pathOf(state) {
    return state.field(import_obsidian25.editorInfoField, false)?.file?.path ?? null;
  }
  // where the note's text starts: after its properties (the start of the file when it has none)
  static topOf(state) {
    const d = state.doc;
    return frontMatterText(d.sliceString(0, Math.min(d.length, 2e4))).length;
  }
  // a change after the properties leaves the top where it is; one in or next to them reads it again
  static topMoved(top, tr) {
    let near = false;
    tr.changes.iterChangedRanges((fromA) => {
      if (fromA <= top) near = true;
    });
    return near ? _PageLayout.topOf(tr.state) : top;
  }
  pageOfState(state) {
    const path = _PageLayout.pathOf(state), id = path ? this.host.pageOf(path) : null;
    return id ? { id, path, top: _PageLayout.topOf(state) } : { ...NONE, path };
  }
  // an editor whose page is not what it shows now (the note became known after the editor was made): looked at again
  recheck(view) {
    const st = view.state.field(this.field, false);
    if (!st) return;
    const path = _PageLayout.pathOf(view.state), id = path ? this.host.pageOf(path) : null;
    if (st.path !== path || st.id !== id) view.dispatch({ effects: recheckPage.of(null) });
  }
  recheckAll() {
    for (const v of this.views) this.recheck(v);
  }
  // the drawn block for this editor and note (the one kept, or a new one)
  topFor(view, id, path) {
    const d = this.drawn.get(view);
    if (d && d.id === id) return d.el;
    d?.unload();
    const n = { id, ...this.host.drawTop(id, path, view.dom.ownerDocument) };
    this.drawn.set(view, n);
    return n.el;
  }
  forget(view) {
    this.drawn.get(view)?.unload();
    this.drawn.delete(view);
    this.views.delete(view);
  }
  extension() {
    const field = this.field, topFor = (view, id, path) => this.topFor(view, id, path);
    class TopWidget extends import_view4.WidgetType {
      constructor(id, path) {
        super();
        this.id = id;
        this.path = path;
      }
      eq(o) {
        return o.id === this.id && o.path === this.path;
      }
      toDOM(view) {
        return topFor(view, this.id, this.path);
      }
      // the block is kept for its editor (drawn again when scrolled back), so nothing is undone here
      destroy() {
      }
      ignoreEvent() {
        return true;
      }
    }
    const regions = import_view4.EditorView.decorations.compute([field], (state) => {
      const s = state.field(field);
      if (!s.id || !s.path) return import_view4.Decoration.none;
      const at = Math.min(s.top, state.doc.length), lineStart = at === 0 || state.doc.sliceString(at - 1, at) === "\n";
      return import_view4.Decoration.set([import_view4.Decoration.widget({ widget: new TopWidget(s.id, s.path), block: true, side: lineStart ? -1e4 : 1e4 }).range(at)]);
    });
    const track = import_view4.ViewPlugin.define((view) => {
      this.views.add(view);
      window.setTimeout(() => this.recheck(view), 0);
      return { destroy: () => this.forget(view) };
    });
    return [field, regions, track];
  }
};

// src/views/ReadingSections.ts
var import_obsidian26 = require("obsidian");
var OURS = ":scope > .pn-sec-rv, :scope > .pn-sec-end-rv, :scope > .pn-logh-rv, :scope > .pn-entry-rv";
var ReadingSections = class {
  // what a block holds now (skipped when the same)
  constructor(host) {
    this.docs = /* @__PURE__ */ new Map();
    this.texts = /* @__PURE__ */ new Map();
    // per note: the last text shown and its marks with their lines
    this.drawn = /* @__PURE__ */ new WeakMap();
    this.host = host;
  }
  // the post-processor: this block is kept for its rendering; its headers drawn now, every block's again right after
  add(el, ctx) {
    let d = this.docs.get(ctx.docId);
    if (!d || d.path !== ctx.sourcePath) {
      d = { path: ctx.sourcePath, blocks: /* @__PURE__ */ new Map(), folded: /* @__PURE__ */ new Set(), timer: null, tries: 0 };
      this.docs.set(ctx.docId, d);
    }
    if (!d.blocks.has(el)) {
      const docId = ctx.docId, c = new import_obsidian26.MarkdownRenderChild(el);
      c.register(() => {
        const x = this.docs.get(docId);
        if (x?.blocks.get(el) === ctx) {
          x.blocks.delete(el);
          this.schedule(docId);
        }
      });
      ctx.addChild(c);
    }
    d.blocks.set(el, ctx);
    this.redrawDoc(ctx.docId, el);
    this.schedule(ctx.docId);
  }
  // the marks of a note changed with no change to its text (our UI), or its file changed: every rendering of it drawn
  // again, now and (Obsidian may not have the new text in its renderings yet) until they settle
  redraw(path) {
    this.texts.delete(path);
    for (const [id, d] of this.docs) if (d.path === path) {
      this.redrawDoc(id);
      this.schedule(id);
    }
  }
  forget(path) {
    this.texts.delete(path);
  }
  // round 5, phase 3: every rendering of a note with a Log drawn again (an entry's date, type or title changed; blocks
  // whose headers are the same are skipped)
  redrawLogs() {
    for (const [id, d] of this.docs) if (this.host.hasLog(d.path)) this.redrawDoc(id);
  }
  toggle(docId, sid) {
    const d = this.docs.get(docId);
    if (!d) return;
    if (d.folded.has(sid)) d.folded.delete(sid);
    else d.folded.add(sid);
    this.host.note("reading-fold", { path: d.path, id: sid, folded: d.folded.has(sid) });
    this.redrawDoc(docId);
  }
  // a pass over the whole rendering right after; while a block still has no place in the text shown (Obsidian not done
  // rendering or loading the text), again every 100 ms, for at most a second
  schedule(docId, retry = false) {
    const d = this.docs.get(docId);
    if (!d) return;
    if (!retry) d.tries = 0;
    if (d.timer !== null) return;
    d.timer = window.setTimeout(() => {
      d.timer = null;
      if (this.redrawDoc(docId) && d.tries++ < 10) window.setTimeout(() => this.schedule(docId, true), 100);
    }, 0);
  }
  textInfo(path, text) {
    const c = this.texts.get(path);
    if (c && c.text === text) return c;
    const marks = this.host.marksOf(path, text), starts = [0];
    for (let i = text.indexOf("\n"); i >= 0; i = text.indexOf("\n", i + 1)) starts.push(i + 1);
    const lineOf = (pos) => {
      let lo = 0, hi = starts.length - 1;
      while (lo < hi) {
        const mid = lo + hi + 1 >> 1;
        if (starts[mid] <= pos) lo = mid;
        else hi = mid - 1;
      }
      return lo;
    };
    const lines = text.split("\n"), out = marks.filter((m) => !m.entry).map((m) => ({ id: m.id, level: m.level, name: m.name, kind: "section", line: lineOf(m.pos) }));
    const ents = marks.filter((m) => m.entry);
    if (marks.length && this.host.hasLog(path)) out.push({ id: LOG_ID, level: 1, name: "Log", kind: "log", line: ents.length ? lineOf(ents[0].pos) : lines.length });
    for (const m of ents) out.push({ id: m.id, level: 2, name: "", kind: "entry", line: lineOf(m.pos) });
    const n = { text, lines, marks: out, count: ents.length };
    if (marks.length) this.texts.set(path, n);
    else this.texts.delete(path);
    return n;
  }
  // every kept block of a rendering (or only `only`) drawn from the marks of the text shown now. Returns true when a block
  // still in the page had no place in the text yet (Obsidian not done rendering): tried again shortly
  redrawDoc(docId, only) {
    const d = this.docs.get(docId);
    if (!d) return false;
    const live = [];
    let pending = false;
    for (const [el, ctx] of d.blocks) {
      const s = ctx.getSectionInfo(el);
      if (!s) {
        if (el.isConnected) pending = true;
        else d.blocks.delete(el);
        continue;
      }
      live.push({ el, s });
    }
    if (!d.blocks.size) {
      this.docs.delete(docId);
      return false;
    }
    if (!live.length) return pending;
    const shownOf = /* @__PURE__ */ new Map();
    for (const { el, s } of live) {
      if (only && el !== only) continue;
      const t = this.textInfo(d.path, s.text), lines = t.lines, marks = t.marks, path = d.path;
      if (!s.text || s.lineStart >= lines.length) {
        pending = true;
        continue;
      }
      let sh = shownOf.get(s.text);
      if (!sh) {
        sh = shown(marks, d.folded);
        shownOf.set(s.text, sh);
      }
      let prev = Math.min(s.lineStart, lines.length) - 1;
      while (prev >= 0 && !(lines[prev] ?? "").trim()) prev--;
      let next = s.lineEnd + 1;
      while (next < lines.length && !(lines[next] ?? "").trim()) next++;
      const last = next >= lines.length;
      const before = [], after = [];
      marks.forEach((m, k) => {
        if (m.line > prev && m.line <= s.lineEnd) before.push(k);
        else if (last && m.line > s.lineEnd) after.push(k);
      });
      let own = -1;
      marks.forEach((m, k) => {
        if (m.line <= s.lineEnd) own = k;
      });
      const hideContent = own >= 0 && (!sh.visible[own] || d.folded.has(marks[own].id));
      const depth = own >= 0 ? marks[own].level : 0;
      const infoOf = (k) => marks[k].kind === "entry" ? this.host.entry(marks[k].id) : marks[k].kind === "log" ? [t.count, this.host.canAdd(path)] : null;
      const keyOf = (k) => [marks[k].id, marks[k].name, marks[k].level, sh.visible[k], sh.prev[k], d.folded.has(marks[k].id), infoOf(k)];
      const key = JSON.stringify([before.map(keyOf), after.map(keyOf), depth, hideContent, last ? sh.endDepth : -1]);
      if (this.drawn.get(el) === key && el.querySelectorAll(OURS).length === before.length + after.length + (last && sh.endDepth > 0 ? 1 : 0)) continue;
      this.drawn.set(el, key);
      el.querySelectorAll(OURS).forEach((x) => x.remove());
      el.removeClass("pn-rvb", "pn-framed", "pn-rv-hide", "pn-d0", "pn-d1", "pn-d2", "pn-d3", "pn-d4", "pn-d5", "pn-d6");
      el.addClass("pn-rvb", ...framedClasses(depth));
      if (hideContent) el.addClass("pn-rv-hide");
      const header = (k) => {
        const m = marks[k], folded = d.folded.has(m.id), onFold = () => this.toggle(docId, m.id);
        const h = m.kind === "log" ? logHeader(el.ownerDocument, { prev: sh.prev[k], folded, reading: true, count: t.count, canAdd: this.host.canAdd(path), onFold, onAdd: () => this.host.addEntry(path) }) : m.kind === "entry" ? entryHeader(el.ownerDocument, { id: m.id, info: this.host.entry(m.id), prev: sh.prev[k], folded, reading: true, onFold, onOpen: (e) => this.host.openEntry(m.id, e) }) : sectionHeader(el.ownerDocument, { id: m.id, level: m.level, name: m.name, prev: sh.prev[k], folded, reading: true, onFold });
        if (!sh.visible[k]) h.addClass("pn-hidden");
        return h;
      };
      const firstContent = [...Array.from(el.children)].find((c) => !c.classList.contains("pn-page-top")) ?? null;
      for (const k of before) el.insertBefore(header(k), firstContent);
      for (const k of after) el.append(header(k));
      if (last && sh.endDepth > 0) el.append(sectionEnd(el.ownerDocument, sh.endDepth, true));
      if (before.length || after.length) this.host.note("section-headers", { lines: [s.lineStart, s.lineEnd], before: before.map((k) => marks[k].name || marks[k].id), after: after.map((k) => marks[k].name || marks[k].id) });
    }
    return pending;
  }
};

// src/forms/NoteForm.ts
var import_obsidian27 = require("obsidian");
var FORM_FIELDS = {
  Project: ["title", "areas", "relatedAreas", "scope", "started", "people", "about"],
  Area: ["title", "about"],
  Meeting: ["title", "date", "time", "homes", "related", "attendees"],
  Person: ["title", "role", "org", "email", "phone"],
  Note: ["title", "homes", "related", "about"],
  Runbook: ["title", "homes", "related", "frequency", "about"],
  WriteUp: ["title", "homes", "related", "about"],
  FilePath: ["title", "path", "homes", "related", "about"],
  WebLink: ["title", "url", "homes", "related", "about"]
};
var NoteForm = class extends FormBase {
  constructor(plugin, name, ctx = {}, existing = null) {
    super(plugin);
    this.name = name;
    this.context = ctx;
    this.existing = existing;
  }
  initial() {
    const plugin = this.plugin, ex = this.existing, c = this.context, n = this.name, y = plugin.you();
    if (ex) {
      const v2 = { title: this.propText(ex, "title") };
      for (const f of FORM_FIELDS[n]) {
        if (["role", "org", "email", "phone", "time", "frequency", "url", "path", "scope", "started"].includes(f)) v2[f] = this.propText(ex, f);
        if (f === "date") v2.when = this.propText(ex, "date", "when");
        if (f === "areas") v2.areas = plugin.areasOf(ex);
        if (f === "relatedAreas") v2.relatedAreas = plugin.relatedAreasOf(ex);
        if (f === "people") v2.people = plugin.store.targets("ProjectPerson", ex).map((id) => ({ id }));
        if (f === "homes") v2.homes = plugin.ownParentsOf(ex);
        if (f === "attendees") v2.attendees = plugin.attendance(ex).map((a) => ({ id: a.person }));
        if (f === "related") v2.related = plugin.store.targets(n === "Meeting" ? "RelatedTo" : "KnowledgeFor", ex);
      }
      if (n === "Project") v2.scope = v2.scope || "work";
      return v2;
    }
    const v = { title: c.title || "", about: "" };
    for (const f of FORM_FIELDS[n]) {
      if (["role", "org", "email", "phone", "time", "frequency", "url", "path", "started"].includes(f)) v[f] = "";
      if (f === "scope") v.scope = "work";
      if (f === "areas") v.areas = [...c.areas || []];
      if (f === "relatedAreas") v.relatedAreas = [];
      if (f === "people") v.people = [];
      if (f === "date") v.when = "today";
      if (f === "homes") v.homes = [...c.homes || []];
      if (f === "related") v.related = [];
      if (f === "attendees") v.attendees = y ? [{ id: y }] : [];
    }
    return v;
  }
  onOpen() {
    const plugin = this.plugin, c = this.contentEl, n = this.name, ex = this.existing, F = FORM_FIELDS[n];
    c.addClass("pn-form");
    c.dataset.type = n;
    this.values = this.initial();
    this.start = this.initial();
    const v = this.values;
    this.includeArchive = this.pageArchived();
    this.setTitle(ex ? `Edit ${TYPE_LABEL[n]}` : `New ${TYPE_LABEL[n]}`);
    plugin.note("form-open", { kind: n, edit: ex });
    const tw = this.field(n === "Person" || n === "Area" ? "Name" : "Title");
    const ti = this.titleInput = this.text(tw, "title", { Project: "What is the project?", Area: "e.g. your section, a division you work for, a system you maintain", Meeting: "What is the meeting?", Person: "Their name", WebLink: "What the page is", FilePath: "What the file or folder is" }[n] || "Title");
    const uniq = plugin.rules.byId("E-unique-title")?.definition.objects.includes(n);
    const dup = tw.createDiv({ cls: "pn-sub pn-dup" });
    if (uniq) ti.addEventListener("input", () => {
      const k = normalizeText(ti.value);
      const same = k && plugin.ofName(n).find((x) => x !== ex && normalizeText(plugin.titleOf(x)) === k);
      dup.setText(same ? `There is already a ${TYPE_LABEL[n]} called \u201C${plugin.titleOf(same)}\u201D. Saving makes a second one (listed under Repeated titles in Warnings).` : "");
    });
    if (F.includes("url")) this.text(this.field("Web address"), "url", "https://\u2026");
    if (F.includes("path")) this.text(this.field("File or folder path"), "path", "C:\\\u2026 or \\\\server\\share\\\u2026");
    if (F.includes("areas")) this.chips("Areas", "areas", this.containerItems(["Area"]), { placeholder: "Type an area", archBox: true });
    if (F.includes("relatedAreas")) this.chips("Related areas", "relatedAreas", this.containerItems(["Area"]), { placeholder: "Type an area" });
    if (F.includes("scope")) {
      const r = c.createDiv({ cls: "pn-pair" });
      const s = this.field("Scope", r).createEl("select", { cls: "dropdown" });
      for (const x of ["work", "personal"]) s.createEl("option", { text: x, value: x });
      if (this.badKeys.has("scope")) s.createEl("option", { text: `\u26A0 ${v.scope}`, value: v.scope });
      s.value = v.scope;
      s.onchange = () => {
        v.scope = s.value;
      };
      this.markBad(s, "scope");
      if (ex) this.text(this.field("Started (date)", r), "started", "YYYY-MM-DD; empty = when it was made");
    }
    if (F.includes("people")) this.chips("Involved people", "people", this.personItems(), { people: true });
    if (F.includes("date")) {
      const r1 = c.createDiv({ cls: "pn-pair" });
      const ww = this.field("Date", r1), row = ww.createDiv({ cls: "pn-daterow" });
      const wi = row.createEl("input", { type: "text", attr: { placeholder: "today, fri, next week, 12/4, yesterday" } });
      wi.value = v.when;
      const cal = row.createEl("input", { type: "date", attr: { tabindex: "-1" } });
      const shown2 = ww.createDiv({ cls: "pn-date-shown" });
      this.markBad(wi, "when");
      if (this.badKeys.has("when")) cal.disabled = true;
      this.drawWhen = () => {
        if (this.badKeys.has("when")) {
          shown2.setText("");
          return null;
        }
        const r = parseWhen(wi.value);
        if (r.bad) {
          shown2.setText(`"${wi.value}" is not a date I know`);
          shown2.addClass("is-bad");
          return null;
        }
        shown2.removeClass("is-bad");
        shown2.setText("\u2192 " + r.date.format("ddd D MMM YYYY"));
        return r.date;
      };
      wi.oninput = () => {
        v.when = wi.value;
        this.drawWhen();
      };
      cal.onchange = () => {
        wi.value = cal.value;
        v.when = cal.value;
        this.drawWhen();
      };
      this.drawWhen();
      this.text(this.field("Time", r1), "time", "10:00 (optional)");
    }
    if (F.includes("homes")) this.chips("Projects and areas", "homes", this.containerItems(["Project", "Area"]), { placeholder: "Type a project or area", archBox: true });
    if (F.includes("related")) this.chips("Related to (other projects and areas)", "related", this.containerItems(["Project", "Area"]), { placeholder: "Type a project or area" });
    if (F.includes("attendees")) this.chips(ex ? "Invited" : "Attendees", "attendees", this.personItems(), { people: true });
    for (const [f, label] of [["role", "Role"], ["org", "Organisation"], ["email", "Email"], ["phone", "Phone"], ["frequency", "How often it is run"]]) if (F.includes(f)) this.text(this.field(label), f, "");
    let ta = null;
    if (F.includes("about") && !ex) {
      ta = this.field({ Project: "What it is", Area: "What it covers", Runbook: "What it produces / why", WriteUp: "Background / context" }[n] || "Text").createEl("textarea", { attr: { rows: 3, placeholder: "Optional. Enter for a new line." } });
      ta.oninput = () => {
        v.about = ta.value;
      };
    }
    this.footer(!ex);
    this.reset = () => {
      const keep = { areas: v.areas, when: v.when, homes: v.homes, related: v.related };
      Object.assign(v, this.initial(), Object.fromEntries(Object.entries(keep).filter(([k]) => k in v)));
      this.start = JSON.parse(JSON.stringify(v));
      this.start.title = "";
      v.title = "";
      dup.setText("");
      if (ta) ta.value = "";
      for (const d of Object.values(this.draws)) d();
      ti.focus();
    };
    setTimeout(() => {
      ti.focus();
      if (ti.value) ti.setSelectionRange(ti.value.length, ti.value.length);
    }, 0);
  }
  async submit(another) {
    if (this.busy) return;
    const plugin = this.plugin, v = this.values, n = this.name;
    if (!v.title.trim()) {
      this.errorElement.setText(n === "Person" || n === "Area" ? "A name is needed." : "A title is needed.");
      this.titleInput.focus();
      return;
    }
    let date = null;
    if (FORM_FIELDS[n].includes("date") && !this.badKeys.has("when")) {
      date = this.drawWhen();
      if (!date) {
        this.errorElement.setText("The date is not a date I know.");
        return;
      }
    }
    if (v.started && !this.badKeys.has("started") && !moment(v.started, "YYYY-MM-DD", true).isValid()) {
      this.errorElement.setText("Started: write the date as YYYY-MM-DD.");
      return;
    }
    this.busy = true;
    try {
      const vals = { ...v, title: v.title.trim() };
      if (date) {
        vals.date = date.format("YYYY-MM-DD");
        delete vals.when;
      } else if ("when" in vals) {
        vals.date = vals.when;
        delete vals.when;
      }
      if (this.existing) {
        const start = { ...this.start };
        if ("when" in start) {
          start.date = start.when;
          delete start.when;
        }
        const ok = n === "Project" ? await plugin.saveProjectEdit(this.existing, vals, start) : await plugin.saveSimpleEdit(this.existing, vals, start);
        if (!ok) return;
        new import_obsidian27.Notice(`${capitalize(TYPE_LABEL[n])} saved`);
        this.confirmed = true;
        this.close();
        return;
      }
      const id = await plugin.createObject(n, vals, { ask: true, fromAll: !!this.context.fromAll });
      if (!id) return;
      plugin.afterCreate(id);
      if (another) {
        this.added.push(vals.title);
        this.addedElement.setText(`Added ${this.added.length}: ${this.added.join(" \xB7 ")}`);
        this.reset();
      } else {
        this.confirmed = true;
        this.close();
      }
    } catch (e) {
      this.showError(e);
    } finally {
      this.busy = false;
    }
  }
};

// src/forms/SetupForm.ts
var import_obsidian28 = require("obsidian");
var SetupForm = class extends import_obsidian28.Modal {
  constructor(plugin) {
    super(plugin.app);
    this.plugin = plugin;
  }
  onOpen() {
    const plugin = this.plugin, c = this.contentEl, again = plugin.settings.setupDone;
    c.addClass("pn-form");
    c.addClass("pn-setup");
    this.setTitle(again ? "Set up Project Notebook (check and repair)" : "Welcome to Project Notebook");
    c.createDiv({ cls: "pn-sub", text: again ? "Setup was done before. Running it again puts back anything missing (its pages) and never makes a second copy." : "A few things to start with. You can change all of them later." });
    const nw = c.createDiv({ cls: "pn-field" });
    nw.createEl("label", { text: "Your name" });
    const y = plugin.you();
    const ni = nw.createEl("input", { type: "text", attr: { placeholder: "e.g. Sam Taylor" } });
    ni.value = y ? plugin.titleOf(y) : "";
    if (y) {
      ni.disabled = true;
      nw.createDiv({ cls: "pn-sub", text: "This is You. Change the name on your own page." });
    } else nw.createDiv({ cls: "pn-sub", text: "Makes your Person note; you show as \u201CYou\u201D in lists and forms." });
    const aw = c.createDiv({ cls: "pn-field" });
    aw.createEl("label", { text: "Your areas (optional, one per line)" });
    const ai = aw.createEl("textarea", { attr: { rows: 3, placeholder: "e.g. App Dev & Support\nInfrastructure" } });
    aw.createDiv({ cls: "pn-sub", text: "An area is a part of your work that never ends: your section, a system you look after. Projects and routine work sit in areas." });
    const lw = c.createDiv({ cls: "pn-field pn-checklist" });
    lw.createEl("label", { text: "Hide link notes from search (do this yourself, once)" });
    lw.createDiv({ cls: "setting-item-description", text: "Project Notebook keeps each link between two notes (an owner, an area of a project) as a small note in the Links folder. To keep them out of Obsidian's search and graph: Settings \u203A Files and links \u203A Excluded files \u203A Manage, add the folder below." });
    const row = lw.createDiv({ cls: "pn-btnrow" });
    row.createEl("code", { text: "Links/" });
    addButton(row, "Copy \u201CLinks/\u201D", async () => {
      await navigator.clipboard.writeText("Links/");
      new import_obsidian28.Notice("Copied: Links/");
    });
    const hw = c.createDiv({ cls: "pn-field pn-checklist" });
    hw.createEl("label", { text: "Optional: Ctrl+P for the Action palette (do this yourself, once)" });
    hw.createDiv({ cls: "setting-item-description", text: `Everything Project Notebook does is in its Action palette (Ctrl+Shift+P); most of Obsidian's own commands are not needed here. To give the Action palette Obsidian's usual Ctrl+P: Settings \u203A Hotkeys, set "Project Notebook: Action palette" to Ctrl+P and "Command palette: Open command palette" to Ctrl+Shift+P.` });
    this.errorElement = c.createDiv({ cls: "pn-err" });
    const b = c.createDiv({ cls: "pn-ask-btns" });
    addButton(b, "Later", () => this.close());
    addButton(b, again ? "Check and repair" : "Set up", async () => {
      const name = ni.value.trim();
      if (!y && !name) {
        this.errorElement.setText("Your name is needed.");
        ni.focus();
        return;
      }
      const areas = ai.value.split("\n").map((s) => s.trim()).filter(Boolean);
      try {
        const r = await plugin.runSetup(name, areas);
        if (r) {
          this.close();
        }
      } catch (e) {
        this.errorElement.setText(e instanceof Refused ? e.problems.map((p) => p.message).join(" ") : "Setup failed; nothing was made. " + e.message);
      }
    }, "mod-cta");
    setTimeout(() => (y ? ai : ni).focus(), 0);
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/objects/Shared.ts
var import_obsidian31 = require("obsidian");

// src/concepts/transactions/Transaction.ts
var import_obsidian29 = require("obsidian");

// src/concepts/transactions/TransactionView.ts
var TransactionView = class {
  // rel -> edges contributed by changed notes
  constructor(transaction) {
    this.added = /* @__PURE__ */ new Map();
    this.transaction = transaction;
    this.store = transaction.store;
    this.schema = transaction.store.schema;
    for (const c of transaction.changes.values()) {
      if (c.kind === "trash") continue;
      for (const e of this.store.edgesOfFrontMatter(c.id, transaction.post(c.id), c.path)) {
        const l = this.added.get(e.relationship) || [];
        l.push(e);
        this.added.set(e.relationship, l);
      }
    }
  }
  exists(id) {
    return this.transaction.exists(id);
  }
  frontMatter(id) {
    return this.transaction.post(id);
  }
  nameOf(id) {
    const fm = this.frontMatter(id);
    if (fm && typeof fm.type === "string") return this.schema.nameOfType(fm.type);
    return id && this.exists(id) && !this.transaction.changes.has(id) ? this.store.nameOf(id) : null;
  }
  title(id) {
    return this.transaction.titleOf(id);
  }
  hasError(id) {
    return this.store.hasError(id);
  }
  live(e) {
    return !this.transaction.changes.has(e.via || e.from);
  }
  edgeExists(rel, e) {
    return this.schema.relationships[rel].storage.form === "LinkNote" ? this.exists(e.from) && this.exists(e.via) : this.exists(e.from);
  }
  outgoing(rel, id) {
    return [...(this.store.outgoing.get(rel)?.get(id) || []).filter((e) => this.live(e)), ...(this.added.get(rel) || []).filter((e) => e.from === id)].filter((e) => this.edgeExists(rel, e));
  }
  incoming(rel, id) {
    return [...(this.store.incoming.get(rel)?.get(id) || []).filter((e) => this.live(e)), ...(this.added.get(rel) || []).filter((e) => e.to === id)].filter((e) => this.edgeExists(rel, e));
  }
  target(rel, id) {
    const e = this.outgoing(rel, id)[0];
    return e && this.exists(e.to) ? e.to : null;
  }
};

// src/concepts/transactions/Transaction.ts
var blank2 = (v) => v === void 0 || v === null || v === "" || Array.isArray(v) && !v.length;
var Transaction2 = class {
  // what happened, for the notice / log
  constructor(plugin, title, opts = {}) {
    this.changes = /* @__PURE__ */ new Map();
    this.handled = /* @__PURE__ */ new Map();
    // ruleId -> ids the action already asked about (no generic dialog for them)
    this.exceptions = [];
    // [ruleId, id] to record as exceptions when committed
    this.notes = [];
    this.plugin = plugin;
    this.store = plugin.store;
    this.title = title;
    this.options = opts;
  }
  // ---------- building the change set ----------
  newId(name) {
    const pre = name === "Link" ? this.store.schema.linkNotes.id_prefix : this.store.schema.objects[name].prefix, stamp = moment().format("YYYYMMDD-HHmmss");
    for (; ; ) {
      const id = `${pre}${stamp}-${Math.random().toString(36).slice(2, 5).padEnd(3, "0")}`;
      if (!this.store.exists(id) && !this.plugin.trash.has(id) && !this.changes.has(id)) return id;
    }
  }
  change(id) {
    let c = this.changes.get(id);
    if (c) return c;
    if (!this.store.file(id) && !this.store.held.has(id)) throw new Error(`No note with the ID ${id}`);
    c = { id, path: this.store.pathOf(id), kind: "modify", link: this.store.isLinkNote(id), frontMatterOperations: [], bodyOps: [] };
    this.changes.set(id, c);
    return c;
  }
  // a note made by this transaction. `name` is a schema object name; frontMatter holds its attributes; body its text
  // (round 4, phase 1: no `# Title` line, the title is only the property)
  create(name, title, props = {}, body = "") {
    const o = this.store.schema.objects[name], id = this.newId(name);
    const fm = { type: o.type, title, aliases: [title], created: nowStamp(), ...props };
    for (const k of Object.keys(fm)) if (fm[k] === void 0 || fm[k] === null || fm[k] === "" || Array.isArray(fm[k]) && !fm[k].length && k !== "aliases") delete fm[k];
    this.changes.set(id, { id, path: this.store.pathOf(id), kind: "create", link: false, name, frontMatter: fm, body, frontMatterOperations: [], bodyOps: [] });
    return id;
  }
  // a note at a fixed path (the fixed pages): its basename is its ID
  createAt(path, fm, body) {
    const id = path.split("/").pop().replace(/\.(md|pnote)$/, "");
    this.changes.set(id, { id, path: (0, import_obsidian29.normalizePath)(path), kind: "create", link: false, frontMatter: fm, body, frontMatterOperations: [], bodyOps: [] });
    return id;
  }
  // a property edit as a function (relinking: every value of the note)
  editFrontMatter(id, fn) {
    const c = this.changes.get(id) || this.change(id);
    if (c.kind === "create") fn(c.frontMatter);
    else if (c.kind === "modify") {
      c.frontMatterOperations.push(fn);
      c.maintenance = false;
    }
  }
  // edits that only keep links right (a deleted person's name): allowed on archived
  // notes (C-archived-read-only). Any other edit to the same note in the transaction makes it a content change.
  maintain(id) {
    const c = this.changes.get(id) || this.change(id);
    if (c.kind !== "modify") return this;
    if (c.maintenance !== false && !c.frontMatterOperations.length && !c.bodyOps.length) c.maintenance = true;
    return { editFrontMatter: (i, fn) => {
      c.frontMatterOperations.push(fn);
    }, body: (i, fn) => {
      c.bodyOps.push(fn);
    } };
  }
  // any file by path (a page, a note the user made): only property and body edits
  touchPath(path) {
    const f = this.plugin.app.vault.getAbstractFileByPath(path);
    if (!(f instanceof import_obsidian29.TFile)) throw new Error("No file " + path);
    return this.change(f.basename);
  }
  // a property; an empty value (undefined, null, '', []) removes it
  set(id, key, value) {
    this.setProp(id, key, value);
  }
  // the same for a property named by the schema at run time (a pointer, a link attribute)
  setProp(id, key, value) {
    const c = this.changes.get(id) || this.change(id);
    if (c.kind === "trash") return;
    if (c.kind === "create") {
      if (blank2(value)) delete c.frontMatter[key];
      else c.frontMatter[key] = value;
      return;
    }
    c.frontMatterOperations.push((m) => {
      if (blank2(value)) delete m[key];
      else m[key] = value;
    });
    c.maintenance = false;
  }
  setMany(id, obj) {
    for (const [k, v] of entriesOf(obj)) this.setProp(id, k, v);
  }
  body(id, fn) {
    const c = this.changes.get(id) || this.change(id);
    if (c.kind === "create") c.body = fn(c.body);
    else if (c.kind === "modify") {
      c.bodyOps.push(fn);
      c.maintenance = false;
    }
  }
  trash(id) {
    const c = this.changes.get(id);
    if (c?.kind === "create") {
      this.changes.delete(id);
      return;
    }
    if (!this.store.file(id) && !this.store.held.has(id)) return;
    this.changes.set(id, { id, path: this.store.pathOf(id), kind: "trash", link: this.store.isLinkNote(id), frontMatterOperations: [], bodyOps: [] });
  }
  // the title as this transaction leaves it
  titleOf(id) {
    const c = this.changes.get(id);
    if (c?.kind === "create") return titleText(c.frontMatter.title, id);
    return titleText(c?.newTitle ?? this.store.frontMatter(id)?.title, id);
  }
  link(id) {
    return `[[${id}]]`;
  }
  // ---------- relationships ----------
  attach(rel, from, to, attrs = {}) {
    const r = this.store.schema.relationships[rel];
    if (r.storage.form === "Pointer") {
      this.setProp(from, r.storage.property, this.link(to));
      for (const [k, v] of entriesOf(attrs)) this.setProp(from, k, v);
      return;
    }
    if (r.storage.form !== "LinkNote") throw new Error(`${rel} is read-only`);
    if (this.linkNotes(rel, from, to).length) {
      for (const [k, v] of entriesOf(attrs)) this.setLinkAttributeProperty(rel, from, to, k, v);
      return;
    }
    const id = this.newId("Link");
    const fm = { type: this.store.schema.linkNotes.note_type, rel, from: this.link(from), to: this.link(to), created: nowStamp(), ...attrs };
    this.changes.set(id, { id, path: this.store.pathOf(id), kind: "create", link: true, frontMatter: fm, body: "", frontMatterOperations: [], bodyOps: [] });
  }
  detach(rel, from, to) {
    const r = this.store.schema.relationships[rel];
    if (r.storage.form === "Pointer") {
      const prop = r.storage.property, cur = this.post(from)?.[prop];
      if (to && this.store.outEdges(rel, from)[0]?.to !== to && cur && this.store.resolve(cur)?.to !== to) return;
      this.setProp(from, prop, void 0);
      for (const la of r.link_attributes) this.setProp(from, la.name, void 0);
      return;
    }
    for (const lid of this.linkNotes(rel, from, to)) this.trash(lid);
  }
  // link notes (existing and made in this transaction) for rel from -> to (to null = any)
  linkNotes(rel, from, to) {
    const out = [];
    for (const e of this.store.outgoing.get(rel)?.get(from) || []) if (e.via && (to == null || e.to === to) && this.changes.get(e.via)?.kind !== "trash") out.push(e.via);
    for (const c of this.changes.values()) if (c.kind === "create" && c.link && c.frontMatter.rel === rel) {
      const a = this.store.resolve(c.frontMatter.from)?.to, b = this.store.resolve(c.frontMatter.to)?.to;
      if (a === from && (to == null || b === to)) out.push(c.id);
    }
    return out;
  }
  setLinkAttribute(rel, from, to, key, value) {
    this.setLinkAttributeProperty(rel, from, to, key, value);
  }
  setLinkAttributeProperty(rel, from, to, key, value) {
    const r = this.store.schema.relationships[rel];
    if (r.storage.form === "Pointer") {
      this.setProp(from, key, value);
      return;
    }
    for (const lid of this.linkNotes(rel, from, to)) this.setProp(lid, key, value);
  }
  // every link note that has this object at either end (Delete = Detach everything + remove)
  // Its own link notes (it is the From end) always go. Link notes pointing AT it go for Aggregation (a project loses a
  // deleted area); for an Association they stay, so the other side shows "(deleted)" with Restore, unless `all`
  // (a person deleted with "Delete anyway": the link notes about them go too).
  detachAllLinkNotes(id, all = false) {
    for (const [rel, r] of this.store.schema.linkRels) {
      for (const e of this.store.outgoing.get(rel)?.get(id) || []) if (e.via) this.trash(e.via);
      if (all || r.kind !== "Association") {
        for (const e of this.store.incoming.get(rel)?.get(id) || []) if (e.via) this.trash(e.via);
      }
    }
  }
  // ---------- the state this transaction leaves (overlay) ----------
  post(id) {
    if (!id) return void 0;
    const c = this.changes.get(id);
    if (!c) return this.store.frontMatter(id);
    if (c.kind === "trash") return null;
    if (c.kind === "create") return c.frontMatter;
    if (!c._post || c._postN !== c.frontMatterOperations.length) {
      const m = JSON.parse(JSON.stringify(this.store.writeBase(id) || {}));
      for (const fn of c.frontMatterOperations) fn(m);
      c._post = m;
      c._postN = c.frontMatterOperations.length;
    }
    return c._post;
  }
  exists(id) {
    if (!id) return false;
    const c = this.changes.get(id);
    if (c) return c.kind !== "trash";
    return this.store.exists(id);
  }
  view() {
    return new TransactionView(this);
  }
  isEmpty() {
    return ![...this.changes.values()].some((c) => c.kind !== "modify" || c.frontMatterOperations.length || c.bodyOps.length);
  }
};

// src/rules/Derived.ts
var Derived = {
  isTask: (v, id) => v.nameOf(id) === "Task",
  done: (v, id) => v.frontMatter(id)?.done === true,
  parent: (v, id) => v.target("SubtaskOf", id),
  // its stored parents: every Composition relationship it is the part of (a subtask's parent task; a top-level task's
  // projects and areas; a project's areas; a meeting's or a knowledge item's projects and areas). Several, none primary
  ownParents(v, id) {
    const n = v.nameOf(id), out = [];
    if (!n) return out;
    for (const [rn, r] of entriesOf(v.schema.relationships)) {
      if (r.kind !== "Composition" || r.storage.form === "ObsidianIndex" || !r.from.types.includes(n)) continue;
      for (const e of v.outgoing(rn, id)) if (e.to && v.exists(e.to) && !out.includes(e.to)) out.push(e.to);
    }
    return out;
  },
  // its parents as the archive and hanging rules read them: the stored ones; an action item with none uses its
  // meeting's (Derive, TaskIn: "a task created from a meeting stores nothing unless its parents are changed")
  parents(v, id) {
    const own = Derived.ownParents(v, id);
    if (own.length) return own;
    if (v.nameOf(id) === "Task") {
      const m = v.target("TaskFromMeeting", id);
      if (m && v.exists(m)) return Derived.ownParents(v, m);
    }
    return [];
  },
  // the work containers (projects, areas) it belongs to; a subtask: its top task's
  containers(v, id, seen = /* @__PURE__ */ new Set()) {
    if (!id || seen.has(id)) return [];
    seen.add(id);
    if (v.nameOf(id) === "Task") {
      const p = v.target("SubtaskOf", id);
      if (p) return Derived.containers(v, p, seen);
    }
    return Derived.parents(v, id);
  },
  ownMark: (v, id) => v.outgoing("ArchivedIn", id).some((e) => e.to),
  // archived = its own mark, or all of its parents archived
  archived(v, id, seen = /* @__PURE__ */ new Set()) {
    if (!id || seen.has(id)) return false;
    seen.add(id);
    if (Derived.ownMark(v, id)) return true;
    const ps = Derived.parents(v, id);
    return ps.length > 0 && ps.every((p) => Derived.archived(v, p, new Set(seen)));
  },
  owners: (v, id) => v.outgoing("TaskOwner", id).map((e) => e.to).filter((t) => !!t)
};

// src/rules/StoreView.ts
var StoreView = class {
  constructor(store) {
    this.store = store;
    this.schema = store.schema;
  }
  exists(id) {
    return this.store.exists(id);
  }
  frontMatter(id) {
    return this.store.frontMatter(id);
  }
  nameOf(id) {
    return this.store.nameOf(id);
  }
  title(id) {
    return titleText(this.store.frontMatter(id)?.title, id);
  }
  hasError(id) {
    return this.store.hasError(id);
  }
  outgoing(rel, id) {
    return this.store.outEdges(rel, id);
  }
  incoming(rel, id) {
    return this.store.inEdges(rel, id);
  }
  target(rel, id) {
    return this.store.target(rel, id);
  }
};

// src/objects/Person.ts
var import_obsidian30 = require("obsidian");
var PERSON_BODY = templateBody("", [["Notes", ""]]);
var PersonModel = {
  // ---------- create (one create function for every way in) ----------
  // people picked in a form: ids, or { name } for "+ New person" (made on save, in the same transaction)
  peopleIn(transaction, list) {
    return (list || []).map((r) => typeof r === "string" ? r : r?.id ? r.id : r?.name ? r.madeId || (r.madeId = transaction.create("Person", r.name, {}, PERSON_BODY)) : null).filter(Boolean);
  },
  // ---------- lists of objects ----------
  // You first; archived people (archived replaces inactive) only when asked
  people(includeArchived = false) {
    const y = this.you();
    return [...y ? [y] : [], ...this.byTitle(this.ofName("Person", includeArchived).filter((p) => p !== y))];
  },
  // ---------- people ----------
  // Archive instead (default) · Delete anyway · Back. Delete anyway: links to them become their plain name
  // (the plugin writes the name, not `<deleted>`: a bare <word> breaks Live Preview), their link notes go with them.
  async deletePerson(id) {
    if (this.isYou(id)) {
      new import_obsidian30.Notice("Not done: You cannot be deleted.");
      return;
    }
    const name = this.titleOf(id);
    const a = await ask(this, `Delete ${name}?`, "Their tasks, meetings and projects keep their other links.", [["archive", "Archive instead", { cta: true }], ["delete", "Delete anyway", { warning: true }], ["back", "Back", { cancel: true }]]);
    if (!a || a === "back") return;
    if (a === "archive") return this.archive(id);
    const transaction = new Transaction2(this, `Delete person: ${name}`);
    const fp = this.store.pathOf(id), re = new RegExp(`\\[\\[${escapeRegExp(id)}(?:#[^|\\]]*)?(?:\\|[^\\]]*)?\\]\\]`, "g");
    transaction.detachAllLinkNotes(id, true);
    const holders = /* @__PURE__ */ new Set(), base = (p) => p.split("/").pop().replace(/\.(md|pnote)$/, "");
    for (const [src, targets] of Object.entries(this.app.metadataCache.resolvedLinks)) if (targets[fp] && src !== fp) holders.add(base(src));
    for (const [src, targets] of Object.entries(this.app.metadataCache.unresolvedLinks)) if (targets[id]) holders.add(base(src));
    for (const x of this.store.held.keys()) {
      if (x === id) continue;
      const f = this.fileOf(x), typed = f ? this.transactions.readText(f.path) ?? "" : "";
      if ((this.store.databaseText(x) ?? "").includes(`[[${id}`) || typed.includes(`[[${id}`)) holders.add(x);
    }
    for (const x of holders) {
      if (x === id || !this.store.exists(x) || transaction.changes.get(x)?.kind === "trash") continue;
      transaction.maintain(x).editFrontMatter(x, (m) => {
        for (const k of Object.keys(m)) {
          const v = m[k];
          if (typeof v === "string") m[k] = v.replace(re, name);
          else if (Array.isArray(v)) m[k] = v.map((y) => typeof y === "string" ? y.replace(re, name) : y);
        }
      });
      transaction.maintain(x).body(x, (b) => b.replace(re, name));
    }
    transaction.trash(id);
    const r = await this.runOrShow(transaction);
    if (!r?.ok) return;
    await this.refreshTrash();
    this.choiceNotice(`Deleted ${name}.`, [["Undo", () => this.undoLast()]], 1e4);
  }
};

// src/objects/Shared.ts
function bodyFor(name, about) {
  const intro = about ? about.trim() + "\n" : "";
  switch (name) {
    case "Project":
      return templateBody("", [["What it is", intro]]);
    case "Area":
      return templateBody("", [["What it covers", intro]]);
    case "Meeting":
      return "```pn-view\n```\n\n## Prep / questions to ask\n\n## Agenda\n\n## Notes\n\n## Decisions\n";
    case "Person":
      return PERSON_BODY;
    case "Note":
      return `\`\`\`pn-view
\`\`\`

${intro}`;
    case "Runbook":
      return "```pn-view\n```\n\n" + ["What it produces / why", "Inputs and prerequisites", "Steps", "Commands / queries", "Output", "How to check it worked", "Gotchas", "Run log"].map((h, i) => `## ${h}
${i === 0 ? intro : ""}
`).join("");
    case "WriteUp":
      return `\`\`\`pn-view
\`\`\`

## Background / context

${intro}
## Gotchas

## Change log
`;
    case "FilePath":
    case "WebLink":
      return `\`\`\`pn-view
\`\`\`

## Notes
${intro}`;
    // round 4, phase 4 (decision 13): a log entry's text is its own text (no sections), under the drawn part
    case "LogEntry":
      return intro;
  }
  return intro;
}
var SharedModel = {
  // ---------- basics ----------
  storeView() {
    return this.store.memo("sv", "", () => new StoreView(this.store));
  },
  exists(id) {
    return this.store.exists(id);
  },
  frontMatter(id) {
    return this.store.frontMatter(id) || {};
  },
  nameOf(id) {
    return this.store.nameOf(id);
  },
  idOf(f) {
    return f instanceof import_obsidian31.TFile ? f.basename : f || null;
  },
  fileOf(id) {
    return this.store.file(id);
  },
  // the title shown everywhere; a note that cannot be found: its title from .trash, else the words of the link
  titleOf(id, text) {
    if (this.store.exists(id)) return titleText(this.store.frontMatter(id)?.title, id);
    return this.trashTitle(id) || text || id;
  },
  label(id) {
    return this.isYou(id) ? "You" : this.titleOf(id);
  },
  // ---------- property values (step 4c): typed readers. A value of the wrong type cannot be read: null, like not set ----------
  isOurs(id) {
    const n = this.store.nameOf(id);
    return !!n || !!this.pageKeyOf(id);
  },
  // round 3: a view is known by its `.pnview` file's path (PAGES); Archive by its singleton type, as in round 2
  pageKeyOf(id) {
    const f = this.store.file(id);
    if (f?.extension === PNVIEW) return PAGES.find((p) => p.file === f.path)?.key ?? null;
    return this.store.frontMatter(id)?.type === "archive" ? "archive" : null;
  },
  // the plugin's own pages are views, not objects: their titles are fixed; Knowledge is one
  isViewPage(id) {
    return !!id && PAGES.some((p) => this.page(p.key) === id);
  },
  page(key) {
    const p = PAGES.find((x) => x.key === key);
    const f = p && this.app.vault.getAbstractFileByPath(p.file);
    return f instanceof import_obsidian31.TFile ? f.basename : null;
  },
  // round 2: a notebook note (a .pnote) is linked by its file name, so Obsidian can open it (and make its file when closed)
  linkText(id) {
    return this.workingCopies.inDatabase(id) ? `[[${id}.${PNOTE}]]` : `[[${id}]]`;
  },
  // a reference as the views draw it: { id, text, state: ok | deleted | missing }
  reference(e) {
    if (!e) return null;
    if (e.to && this.store.exists(e.to)) return { id: e.to, text: this.label(e.to), state: "ok" };
    if (e.to && this.trash.has(e.to)) return { id: e.to, text: `${this.trashTitle(e.to) || e.text}`, state: "deleted" };
    return { id: e.to, text: e.text || e.to || "?", state: "missing" };
  },
  // ---------- tasks ----------
  parentsOf(id) {
    return [...this.store.memo("parents", id, () => Derived.parents(this.storeView(), id))];
  },
  ownParentsOf(id) {
    return [...this.store.memo("ownParents", id, () => Derived.ownParents(this.storeView(), id))];
  },
  // parts: every object whose parents include this one (the archive and delete trees)
  partsOf(id) {
    return [...this.store.memo("partsIndex", "", () => {
      const m = /* @__PURE__ */ new Map();
      for (const x of this.store.ids()) {
        if (!this.nameOf(x)) continue;
        for (const p of this.parentsOf(x)) {
          if (!m.has(p)) m.set(p, []);
          m.get(p).push(x);
        }
      }
      return m;
    }).get(id) || []];
  },
  // ---------- create (one create function for every way in) ----------
  // no notice when a list on the page you are on shows the new note; otherwise "<Type> created: X · Open"
  afterCreate(id) {
    if (!id) return;
    this.bump();
    setTimeout(() => {
      const leaf = this.app.workspace.getMostRecentLeaf();
      const shown2 = [...this.live].some((c) => c.wouldShow && c.root?.isConnected && leaf?.view?.containerEl?.contains(c.root) && c.wouldShow(id));
      this.note("after-create", { id, shown: shown2 });
      if (!shown2) this.choiceNotice(`${capitalize(TYPE_LABEL[this.nameOf(id)] || "note")} created: ${this.titleOf(id)}`, [["Open", () => this.openId(id)]], 8e3);
    }, 150);
  },
  // ---------- progress notes (round 4, phase 4, decision 13): a log entry is an object of its own (LogEntry), the part
  // of one task (LogEntryOf, Composition); "+ Add progress note" creates one like any other object (one transaction,
  // one Undo step). Nothing is written into the task's text ----------
  async addLogEntry(task, v) {
    const transaction = new Transaction2(this, `Progress note: ${this.titleOf(task)}`);
    const id = transaction.create("LogEntry", v.title, { date: v.date, kind: v.kind }, bodyFor("LogEntry", v.text));
    transaction.attach("LogEntryOf", id, task);
    const r = await this.runOrShow(transaction);
    if (!r?.ok) return null;
    this.note("log-entry-added", { id, task, date: v.date, kind: v.kind });
    if (this.workingCopies.entryOf(task)) this.bump();
    else this.afterCreate(id);
    return id;
  },
  async saveLogEntryEdit(id, v, start) {
    const transaction = new Transaction2(this, `Edit log entry: ${this.titleOf(id)}`);
    if (v.title !== start.title) this.retitleIn(transaction, id, v.title);
    if (v.date !== start.date) transaction.set(id, "date", v.date);
    if (v.kind !== start.kind) transaction.set(id, "kind", v.kind);
    if (transaction.isEmpty()) return true;
    const r = await this.runOrShow(transaction);
    return !!r?.ok;
  },
  // a task's entries, newest first (date, then created, then ID)
  logEntriesOf(task) {
    const key = (x) => `${this.text(x, "date") || ""}|${this.text(x, "created") || ""}|${x}`;
    return this.store.sources("LogEntryOf", task).filter((x) => this.exists(x)).sort((a, b) => key(b).localeCompare(key(a)));
  },
  // an entry's text as shown in its task's list: the last save of its open file while its text is modified there, else
  // the database's; section markers left out (round 5, phase 1: no drawn block in the text; a typed pn-view block is
  // the entry's text, #321)
  logEntryText(id) {
    const s = this.store;
    let body = null;
    if (s.textPending.has(id) || s.fileTruth.has(id)) {
      const t = this.transactions.readText(s.pathOf(id));
      if (t !== null) body = t.slice(frontMatterText(t).length);
    }
    if (body === null) body = plainOf(s.fromDatabase(id)?.body ?? "").text;
    return body.trim();
  },
  // round 4, phase 4: a type shown only under its whole (UNLISTED: log entries) is left out of the Navigator, search and lists
  listed(id) {
    const n = this.nameOf(id);
    return !!n && !UNLISTED.includes(n);
  },
  // ---------- lists of objects ----------
  ofName(name, includeArchived = false) {
    return this.store.memo("of", name + "|" + includeArchived, () => this.store.ofName(name).filter((id) => includeArchived || !this.archived(id))).slice();
  },
  // by title; a title that cannot be read (a property error) last
  byTitle(ids) {
    const bad = (x) => this.store.broken.has(x) || this.bad(x, "title") ? 1 : 0;
    return [...ids].sort((a, b) => bad(a) - bad(b) || this.titleOf(a).localeCompare(this.titleOf(b), void 0, { sensitivity: "base" }));
  },
  containers(names, includeArchived = false) {
    return this.byTitle(names.flatMap((n) => this.ofName(n, includeArchived)));
  },
  // ---------- create (forms) ----------
  // v: { title, about, areas[], relatedAreas[], scope, date, time, homes[], related[], attendees[], people[], url, path }
  // opts.fromAll: made from the view listing every item of its type, so it starts as an exception to its "…-has-home"
  // expectation
  async createObject(name, v, opts = {}) {
    const transaction = new Transaction2(this, `New ${TYPE_LABEL[name]}: ${v.title}`, { ask: !!opts.ask });
    const props = {};
    if (name === "Project") {
      props.scope = v.scope || "work";
      props.ordered = true;
    }
    if (name === "Area") props.ordered = true;
    if (name === "Meeting") {
      props.date = v.date;
      props.time = v.time;
    }
    if (name === "WebLink") props.url = v.url;
    if (name === "FilePath") props.path = v.path;
    if (name === "Runbook" && v.frequency) props.frequency = v.frequency;
    const id = transaction.create(name, v.title, props, bodyFor(name, v.about));
    for (const [rel, list] of this.linkFields(name)) for (const x of rel === "ProjectPerson" || rel === "Attendance" ? this.peopleIn(transaction, v[list]) : v[list] || []) transaction.attach(rel, id, x, rel === "Attendance" ? { status: "invited" } : {});
    const rule = opts.fromAll && Object.keys(HANGING).find((r2) => this.rules.byId(r2)?.applies(transaction.view(), id));
    if (rule) transaction.exceptions.push([rule, id]);
    const r = await this.run(transaction);
    if (!r?.ok) return null;
    this.note("created", { id, name, title: v.title, fromAll: !!opts.fromAll });
    return id;
  },
  // which form list holds which relationship, per type
  linkFields(name) {
    if (name === "Project") return [["ProjectInArea", "areas"], ["ProjectRelatedTo", "relatedAreas"], ["ProjectPerson", "people"]];
    if (name === "Meeting") return [["MeetingIn", "homes"], ["RelatedTo", "related"], ["Attendance", "attendees"]];
    if (KNOWLEDGE.includes(name)) return [["KnowledgeIn", "homes"], ["KnowledgeFor", "related"]];
    return [];
  },
  // links from a form: detach what went, attach what came
  diffLinks(transaction, rel, id, was, now, attrs = {}) {
    for (const x of was.filter((x2) => !now.includes(x2))) transaction.detach(rel, id, x);
    for (const x of now.filter((x2) => !was.includes(x2))) transaction.attach(rel, id, x, attrs);
  },
  // ---------- projects ----------
  async saveSimpleEdit(id, v, start) {
    const name = this.nameOf(id), transaction = new Transaction2(this, `Edit ${TYPE_LABEL[name]}: ${this.titleOf(id)}`, { ask: true });
    if (v.title !== start.title) this.retitleIn(transaction, id, v.title);
    const lists = this.linkFields(name);
    for (const k of Object.keys(v)) if (k !== "title" && !lists.some(([, l]) => l === k) && v[k] !== start[k]) transaction.setProp(id, k, v[k] === "" ? void 0 : v[k]);
    for (const [rel, l] of lists) {
      if (!(l in v)) continue;
      if (rel === "Attendance") this.diffLinks(transaction, rel, id, start[l].map((r2) => r2.id), this.peopleIn(transaction, v[l]), { status: "invited" });
      else this.diffLinks(transaction, rel, id, start[l], v[l]);
    }
    const r = await this.run(transaction);
    return !!r?.ok;
  },
  // ---------- containers and the archive (IContainer) ----------
  // one Delete for every type
  async deleteAny(id) {
    const n = this.nameOf(id);
    if (n === "Task") return this.deleteTask(id);
    if (n === "Meeting") return this.deleteMeeting(id);
    if (n === "Person") return this.deletePerson(id);
    if (this.store.schema.implements(n, "IContainer")) return this.deleteContainer(id);
    if (n) return this.deleteSimple(id);
    if (this.pageKeyOf(id)) new import_obsidian31.Notice("Not done: the fixed pages cannot be deleted.");
  }
};

// src/objects/Titles.ts
var import_obsidian32 = require("obsidian");
var TitlesModel = {
  // ---------- titles (one function for every way a title changes) ----------
  aliasesAfter(al, old, t) {
    const a = toArray(al).map(String);
    const i = a.indexOf(old);
    if (i >= 0) a[i] = t;
    else if (!a.includes(t)) a.push(t);
    return a.filter((x, j) => a.indexOf(x) === j);
  },
  // inside a transaction: the title and aliases. Links elsewhere are a bare [[ID]] and draw the title, so nothing else is
  // written (round 4, phase 1: no `# Title` line in the text, so none to follow).
  // (the default for `old` is set in the body: TypeScript cannot type `this` in a mixed-in method's default parameter)
  retitleIn(transaction, id, t, old) {
    if (old === void 0) old = this.titleOf(id);
    t = String(t ?? "").replace(/\s+/g, " ").trim();
    if (!t || t === old) return false;
    transaction.set(id, "title", t);
    transaction.editFrontMatter(id, (m) => {
      m.aliases = this.aliasesAfter(m.aliases, old, t);
    });
    const c = transaction.changes.get(id);
    if (c) c.newTitle = t;
    return true;
  },
  async changeTitle(id, t) {
    if (this.isViewPage(id)) {
      new import_obsidian32.Notice(`Not changed: ${this.titleOf(id)} is a view, its title is fixed.`);
      return false;
    }
    const old = this.titleOf(id);
    t = String(t ?? "").replace(/\s+/g, " ").trim();
    if (!t || t === old) return false;
    const transaction = new Transaction2(this, `Title: ${old} \u2192 ${t}`);
    this.retitleIn(transaction, id, t, old);
    this.titles.set(id, t);
    const r = await this.runOrShow(transaction);
    if (!r?.ok) {
      this.titles.set(id, old);
      return false;
    }
    await this.refreshViews(id, t);
    return true;
  },
  titleGroups() {
    return this.store.memo("titleGroups", "", () => {
      const r = this.rules.byId("E-unique-title"), names = new Set(r?.definition.objects || []), m = /* @__PURE__ */ new Map();
      for (const id of this.store.ids()) {
        const n = this.store.nameOf(id), t = this.text(id, "title");
        if (!names.has(n) || this.archived(id) || this.bad(id, "title") || this.store.broken.has(id)) continue;
        const k = `${n}|${normalizeText(t)}`;
        if (!m.has(k)) m.set(k, []);
        m.get(k).push(id);
      }
      return m;
    });
  }
};

// src/objects/Properties.ts
var import_obsidian33 = require("obsidian");
var PropertiesModel = {
  // ---------- property values (step 4c): typed readers. A value of the wrong type cannot be read: null, like not set ----------
  // text-like properties (text, date, datetime, link): a string fits, anything else is not set or cannot be read
  // a property in error in the note's file (phase 4: the database keeps its last good value) cannot be read either
  text(id, k) {
    if (this.store.isBad(id, k)) return null;
    const v = this.store.frontMatter(id)?.[k];
    return typeof v === "string" && v !== "" ? v : null;
  },
  number(id, k) {
    if (this.store.isBad(id, k)) return null;
    const v = this.store.frontMatter(id)?.[k];
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  },
  bad(id, k) {
    return this.store.isBad(id, k);
  },
  // a value as typed, for showing next to its error
  shown(id, k) {
    return shownValue(this.store.fileFrontMatter(id)?.[k]);
  },
  hasError(id) {
    return this.store.hasError(id);
  },
  // ---------- property errors (step 4c): what is wrong, and the fixes (Open at line, Copy for help, conversions) ----------
  // one entry per error: the text after "Property error:", the property (none for broken YAML), its conversion
  propErrors(id) {
    const b = this.store.broken.get(id);
    if (b) return [{ text: `the properties can't be read.${b.line ? ` Line ${b.line}:` : ""} ${b.message}`, prop: null, line: b.line, conv: null }];
    return this.store.badProps(id).map((x) => ({ text: propErrorText(x.prop, x.type, x.value), prop: x.prop, line: null, conv: conversionFor(x.type, x.value) }));
  },
  // the line a property is on (the opening --- is line 1), from the note's text
  async propLine(id, prop) {
    const b = this.store.broken.get(id);
    if (b?.line) return b.line;
    const f = this.fileOf(id);
    if (!f || !prop) return 1;
    const lines = frontMatterText(await this.app.vault.cachedRead(f)).split("\n"), i = lines.findIndex((l, n) => n > 0 && new RegExp(`^${escapeRegExp(prop)}\\s*:`).test(l));
    return i >= 0 ? i + 1 : 1;
  },
  // the note in Editing view with the cursor on the line (public: the view's mode in its state, the editor's cursor)
  async openAtLine(id, prop = null) {
    if (!this.fileOf(id) && !this.workingCopies.inDatabase(id)) return;
    const line = await this.propLine(id, prop), leaf = await this.workingCopies.open(id, false, { state: { mode: "source" }, active: true });
    const v = leaf?.view;
    if (!(v instanceof import_obsidian33.MarkdownView)) return;
    const pos = { line: Math.max(0, line - 1), ch: 0 };
    v.editor.setCursor(pos);
    v.editor.scrollIntoView({ from: pos, to: pos }, true);
    v.editor.focus();
    this.note("open-at-line", { id, prop, line });
  },
  // the property block and the errors, for asking someone for help
  async copyForHelp(id) {
    const f = this.fileOf(id);
    if (!f) return;
    const text = await this.app.vault.cachedRead(f), errs = this.propErrors(id).map((e) => `- Property error: ${e.text}`).join("\n");
    const block = frontMatterText(text) || text.split("\n").slice(0, 15).join("\n");
    await navigator.clipboard.writeText(`Project Notebook: property error in ${f.path}
${errs}

The properties as written:
${block}`);
    new import_obsidian33.Notice("Copied the properties and the error.");
  },
  // a conversion button: the one write allowed over a value that cannot be read, because the person clicked it
  async convertProp(id, prop, value) {
    const transaction = new Transaction2(this, `Convert ${prop}: ${this.titleOf(id)}`, { convert: true });
    transaction.setProp(id, prop, value);
    const r = await this.runOrShow(transaction);
    if (!r?.ok) return false;
    if (prop === "title") await this.refreshViews(id, typeof value === "string" ? value : null);
    return true;
  }
};

// src/objects/Task.ts
var import_obsidian35 = require("obsidian");

// src/palettes/PickPalette.ts
var import_obsidian34 = require("obsidian");
var PickPalette = class extends import_obsidian34.SuggestModal {
  constructor(plugin, items, placeholder, onPick, newLabel) {
    super(plugin.app);
    this.items = items;
    this.onPick = onPick;
    this.newLabel = newLabel;
    this.setPlaceholder(placeholder);
  }
  getSuggestions(q2) {
    const t = q2.trim();
    q2 = q2.toLowerCase();
    const list = this.items.filter((i) => i.showDone || i.label.toLowerCase().includes(q2));
    if (!this.newLabel || !t) return list;
    const exact = this.items.find((i) => normalizeText(i.title || i.label) === normalizeText(t));
    return [...exact ? [exact, ...list.filter((i) => i !== exact)] : list, { label: exact ? `+ Create another ${t}` : `${this.newLabel}: ${t}`, isNew: true, value: t }];
  }
  renderSuggestion(i, el) {
    el.createDiv({ text: i.label, cls: i.showDone ? "pn-sub" : "" });
    if (i.subtitle) el.createDiv({ cls: "pn-sub", text: i.subtitle });
  }
  onChooseSuggestion(i) {
    this.onPick(i);
  }
};

// src/objects/Task.ts
var TaskModel = {
  // ---------- property values (step 4c): typed readers. A value of the wrong type cannot be read: null, like not set ----------
  // whether a task is done can be told (its properties can be read and `done` is true or false)
  doneKnown(id) {
    return !this.store.broken.has(id) && !this.store.isBad(id, "done");
  },
  // ---------- tasks ----------
  tasks() {
    return this.store.memo("tasks", "", () => this.store.ofName("Task"));
  },
  isTask(id) {
    return this.store.nameOf(id) === "Task";
  },
  isDone(id) {
    return this.store.frontMatter(id)?.done === true;
  },
  parentOf(id) {
    return this.store.target("SubtaskOf", id);
  },
  ancestors(id) {
    const out = [], seen = /* @__PURE__ */ new Set([id]);
    let p = this.parentOf(id);
    while (p && !seen.has(p)) {
      out.push(p);
      seen.add(p);
      p = this.parentOf(p);
    }
    return out;
  },
  inLoop(id) {
    const seen = /* @__PURE__ */ new Set([id]);
    let p = this.parentOf(id);
    while (p) {
      if (p === id) return true;
      if (seen.has(p)) return false;
      seen.add(p);
      p = this.parentOf(p);
    }
    return false;
  },
  children(id) {
    return [...this.store.memo("kids", id, () => this.sortList(this.store.sources("SubtaskOf", id).filter((k) => this.isTask(k)), this.isOrdered(id), id))];
  },
  descendants(id) {
    return [...this.store.memo("desc", id, () => {
      const out = [], seen = /* @__PURE__ */ new Set([id]), q2 = [id];
      while (q2.length) {
        const x = q2.shift();
        for (const k of this.store.sources("SubtaskOf", x)) {
          if (seen.has(k)) continue;
          seen.add(k);
          out.push(k);
          q2.push(k);
        }
      }
      return out;
    })];
  },
  // top-level tasks of every project and area, one pass; a task with several parents is in each list
  topIndex() {
    return this.store.memo("topIndex", "", () => {
      const m = /* @__PURE__ */ new Map(), put = (h, t) => {
        if (!m.has(h)) m.set(h, []);
        m.get(h).push(t);
      };
      for (const t of this.tasks()) {
        if (this.parentOf(t)) continue;
        const hs = this.containersOf(t);
        if (!hs.length) put("", t);
        for (const h of hs) put(h, t);
      }
      for (const [h, l] of m) m.set(h, this.sortList(l, !!h && this.isOrdered(h), h));
      return m;
    });
  },
  topTasksOf(home) {
    return [...this.topIndex().get(home || "") || []];
  },
  // the list a task is in: its parent's subtasks, or the top-level tasks of `via` (the project or area you see it
  // from), else of its first project or area
  siblingsOf(id, via) {
    const p = this.parentOf(id);
    if (p) return { owner: p, list: this.children(p) };
    const hs = this.containersOf(id), h = via && hs.includes(via) ? via : hs[0];
    return h ? { owner: h, list: this.topTasksOf(h) } : { owner: null, list: [] };
  },
  // "step n of m" in each ordered list it is in
  positions(id) {
    const p = this.parentOf(id), owners = p ? [p] : this.containersOf(id), out = [];
    for (const o of owners) {
      if (!this.isOrdered(o) || !this.hasOwnLink(id, o)) continue;
      const l = p ? this.children(p) : this.topTasksOf(o);
      out.push({ step: l.indexOf(id) + 1, total: l.length, owner: o });
    }
    return out;
  },
  counts(id) {
    const k = this.children(id);
    return { done: k.filter((x) => this.isDone(x)).length, total: k.length };
  },
  nextStep(id) {
    if (!this.isOrdered(id)) return null;
    return this.children(id).find((x) => !this.isDone(x)) || null;
  },
  ownerEdges(id) {
    return this.store.outEdges("TaskOwner", id);
  },
  ownersOf(id) {
    return this.store.targets("TaskOwner", id);
  },
  notifyOf(id) {
    return this.store.targets("NotifyWhenDone", id);
  },
  ownedByYou(id) {
    const y = this.you();
    return !!y && this.ownersOf(id).includes(y);
  },
  splitOrBlock(id) {
    const p = this.parentOf(id), own = this.ownersOf(id);
    if (!p || !own.length) return null;
    const theirs = new Set(this.ownersOf(p));
    return own.every((x) => theirs.has(x)) ? "split" : "block";
  },
  // "waiting on Tom" / "blocked by Tom" on a task you own, worked out, never stored (3 Dec 2026)
  waitLabel(id) {
    return this.store.memo("wait", id, () => {
      if (this.isDone(id) || !this.ownedByYou(id)) return null;
      const open = this.children(id).filter((k) => !this.isDone(k)), theirs = open.filter((k) => this.splitOrBlock(k) === "block");
      if (!theirs.length) return null;
      const own = new Set(this.ownersOf(id)), names = [];
      for (const k of theirs) for (const o of this.ownersOf(k)) if (!own.has(o)) {
        const l = this.label(o);
        if (!names.includes(l)) names.push(l);
      }
      let blocked = open.length === theirs.length;
      const nx = this.nextStep(id);
      if (nx && theirs.includes(nx)) blocked = true;
      const st = this.store.frontMatter(id)?.status;
      if (blocked && st && st !== "cancelled") blocked = false;
      return [blocked ? "blocked by" : "waiting on", names.join(", ")];
    });
  },
  // Home's sections (13 Dec 2026, interim until TODO 154): a set status decides; the worked-out label counts only when no
  // status is set. Every open task you own is in Open or Held up, never both
  heldUpAs(id) {
    const st = this.text(id, "status");
    if (st === "blocked" || st === "waiting") return st;
    if (st) return null;
    const w = this.waitLabel(id);
    return w ? w[0] === "blocked by" ? "blocked" : "waiting" : null;
  },
  // work views count work projects only: a task whose home is a personal project stays on that project's page
  isWork(id) {
    const hs = this.containersOf(id);
    return !hs.length || hs.some((h) => this.isWorkProject(h));
  },
  inList(id, list, host) {
    const y = this.you();
    switch (list) {
      case "open":
        return this.ownedByYou(id) && this.isWork(id) && !this.heldUpAs(id);
      case "neededByOthers":
        return this.ownedByYou(id) && this.notifyOf(id).some((p) => p !== y) && this.isWork(id);
      case "heldUp":
        return this.ownedByYou(id) && this.isWork(id) && !!this.heldUpAs(id);
      case "noHome":
        return this.rules.warnings().find((s) => s.rule === "E-task-has-home")?.ids.includes(id) || false;
      case "noOwner":
        return this.rules.warnings().find((s) => s.rule === "E-task-has-owner")?.ids.includes(id) || false;
      case "home":
        return !!host && this.containersOf(id).includes(host);
      case "meeting":
        return !!host && this.store.target("TaskFromMeeting", id) === host;
      case "person":
        return !!host && (this.ownersOf(id).includes(host) || this.notifyOf(id).includes(host));
      case "personOwns":
        return !!host && this.ownersOf(id).includes(host);
      case "personNotify":
        return !!host && this.notifyOf(id).includes(host) && !this.ownersOf(id).includes(host);
      case "subtasks":
        return !!host && this.parentOf(id) === host;
      case "related":
        return !!host && this.store.targets("RelatedTo", id).includes(host);
      default:
        return true;
    }
  },
  // ---------- done, status, order ----------
  stampDone(transaction, id, done, cancel) {
    transaction.set(id, "done", done);
    if (done) {
      if (!this.store.frontMatter(id)?.done_date) transaction.set(id, "done_date", today());
      if (cancel) transaction.set(id, "status", "cancelled");
      else if (this.store.frontMatter(id)?.status) transaction.set(id, "status", void 0);
    } else {
      transaction.set(id, "done_date", void 0);
      if (this.store.frontMatter(id)?.status === "cancelled") transaction.set(id, "status", void 0);
    }
  },
  // tick or cancel with open subtasks asks first; reopening under a finished parent asks first
  async requestDone(id, done, cancel = false, transaction = null) {
    const own = !transaction;
    transaction = transaction || new Transaction2(this, `${done ? cancel ? "Cancel" : "Done" : "Reopen"}: ${this.titleOf(id)}`);
    const p = this.parentOf(id);
    if (done) {
      const open = this.descendants(id).filter((d) => !this.isDone(d));
      if (open.length) {
        const nested = open.filter((d) => this.parentOf(d) !== id).length;
        const choice = await ask(this, `${cancel ? "Cancel" : "Close"} ${this.titleOf(id)}?`, `It has ${plural(open.length, "open subtask")}${nested ? ` (${nested} nested)` : ""}.`, cancel ? [["cancel", "Cancel them too", { cta: true }], ["done", "Mark them done"], ["leave", "Leave them open"], ["back", "Back", { cancel: true }]] : [["done", "Done too", { cta: true }], ["cancel", "Cancel them"], ["leave", "Leave them open"], ["back", "Back", { cancel: true }]]);
        if (!choice || choice === "back") return false;
        if (choice === "done") for (const d of open) this.stampDone(transaction, d, true, false);
        if (choice === "cancel") for (const d of open) this.stampDone(transaction, d, true, true);
      }
    } else if (p && this.isDone(p)) {
      const choice = await ask(this, `Reopen ${this.titleOf(id)}?`, `It is part of ${this.titleOf(p)}, which is done.`, [["reopen", `Reopen ${this.titleOf(p)}`, { cta: true }], ["keep", `Keep ${this.titleOf(p)} done`], ["back", "Back", { cancel: true }]]);
      if (!choice || choice === "back") return false;
      if (choice === "reopen") this.stampDone(transaction, p, false, false);
    }
    this.stampDone(transaction, id, done, cancel);
    if (!own) return true;
    const r = await this.runOrShow(transaction);
    if (!r?.ok) return false;
    if (done) this.afterFinished(id);
    return true;
  },
  // the last open subtask finished: an ignorable notice (whether finished or cancelled)
  afterFinished(id) {
    const p = this.parentOf(id);
    if (!p || this.isDone(p)) return;
    const k = this.children(p);
    if (k.length && k.every((x) => this.isDone(x))) this.choiceNotice(`All ${plural(k.length, "subtask")} of ${this.titleOf(p)} done. Mark it done?`, [["Mark done", () => this.requestDone(p, true)]], 1e4);
  },
  // the row's status drop-down: cancelled goes through the close question; another status reopens a finished task
  async setStatus(id, s) {
    if (s === "cancelled") return this.requestDone(id, true, true);
    const transaction = new Transaction2(this, `Status: ${this.titleOf(id)} \u2192 ${s && s !== "\u2014" ? s : "none"}`);
    if (this.isDone(id)) {
      const ok = await this.requestDone(id, false, false, transaction);
      if (!ok) return false;
    }
    transaction.set(id, "status", !s || s === "\u2014" ? void 0 : s);
    return !!(await this.runOrShow(transaction))?.ok;
  },
  // a new link to a project or area, numbered last when it is in order
  attachHome(transaction, t, h, extra = 0) {
    const o = this.nextOrderIn(h);
    transaction.attach("TaskIn", t, h, o ? { order: o + extra } : {});
  },
  // ---------- create (one create function for every way in) ----------
  // v: { title, parent, homes[], meeting, owners[], notify[], related[], status, due, target, priority, branch, needed, kind }
  // ids for links; new people come as { name } and are made in the same transaction
  async createTask(v, opts = {}) {
    const parent = v.parent || null;
    if (parent && this.isDone(parent) && !["done", "cancelled"].includes(v.status)) {
      const t = this.titleOf(parent);
      const c = await ask(this, `${t} is done`, `Add \u201C${v.title}\u201D under it?`, [["reopen", `Reopen ${t}`, { cta: true }], ["keep", `Keep ${t} done`], ["back", "Back", { cancel: true }]]);
      if (!c || c === "back") return null;
      v.reopenParent = c === "reopen";
    }
    const transaction = new Transaction2(this, `New ${parent ? "subtask" : "task"}: ${v.title}`, { ask: !!opts.ask });
    const st = v.status || "open", done = st === "done" || st === "cancelled";
    const id = transaction.create(
      "Task",
      v.title,
      { kind: v.kind || "task", done, done_date: done ? today() : void 0, status: st !== "open" && st !== "done" ? st : void 0, due: v.due, target: v.target, priority: v.priority, branch: v.branch, ordered: true },
      // round 4, phase 2 (decision 9): sections "What's needed" and "Notes" (phase 4: no Log section; log entries are objects)
      templateBody("", [["What's needed", `${v.needed ? v.needed.trim() + "\n" : ""}
`], ["Notes", ""]])
    );
    if (v.reopenParent) this.stampDone(transaction, parent, false, false);
    if (parent) {
      transaction.attach("SubtaskOf", id, parent);
      const o = this.nextOrderIn(parent);
      if (o) transaction.set(id, "order", o);
    } else for (const h of v.homes || []) this.attachHome(transaction, id, h);
    if (v.meeting) transaction.attach("TaskFromMeeting", id, v.meeting);
    for (const p of this.peopleIn(transaction, v.owners)) transaction.attach("TaskOwner", id, p);
    for (const p of this.peopleIn(transaction, v.notify)) transaction.attach("NotifyWhenDone", id, p);
    for (const h of v.related || []) transaction.attach("RelatedTo", id, h);
    const r = await this.run(transaction);
    if (!r?.ok) return null;
    this.note("created", { id, title: v.title, kind: v.kind || "task" });
    return id;
  },
  // ---------- edit (rule 7: the form writes only the fields that were changed) ----------
  async saveTaskEdit(id, v, start) {
    const changed = (k) => JSON.stringify(v[k]) !== JSON.stringify(start[k]);
    const transaction = new Transaction2(this, `Edit task: ${this.titleOf(id)}`, { ask: true });
    if (changed("title")) this.retitleIn(transaction, id, v.title);
    if (changed("status")) {
      const fm = this.store.frontMatter(id) || {}, wasDone = fm.done === true, nowDone = v.status === "done" || v.status === "cancelled";
      if (nowDone !== wasDone || v.status === "cancelled" !== (fm.status === "cancelled")) {
        const ok = await this.requestDone(id, nowDone, v.status === "cancelled", transaction);
        if (!ok) return false;
      }
      if (!nowDone) transaction.set(id, "status", v.status === "open" ? void 0 : v.status);
    }
    for (const k of ["due", "target", "priority", "branch"]) if (changed(k)) transaction.set(id, k, v[k] || void 0);
    if (changed("homes") && !this.parentOf(id)) {
      const was = start.homes, now = v.homes;
      for (const h of was.filter((x) => !now.includes(x))) {
        transaction.detach("TaskIn", id, h);
        if (this.isOrdered(h)) this.renumberIn(transaction, this.topTasksOf(h).filter((x) => x !== id), h);
      }
      for (const h of now.filter((x) => !was.includes(x))) this.attachHome(transaction, id, h);
    }
    if (changed("meeting")) {
      const old = this.store.target("TaskFromMeeting", id);
      if (old) transaction.detach("TaskFromMeeting", id, old);
      if (v.meeting) transaction.attach("TaskFromMeeting", id, v.meeting);
    }
    const diff2 = (key, rel) => {
      if (!changed(key)) return { added: [], removed: [] };
      const now = this.peopleIn(transaction, v[key]), was = start[key].map((r2) => r2.id).filter(Boolean);
      const removed = was.filter((x) => !now.includes(x)), added = now.filter((x) => !was.includes(x));
      for (const x of removed) transaction.detach(rel, id, x);
      for (const x of added) transaction.attach(rel, id, x);
      return { added, removed };
    };
    const od = diff2("owners", "TaskOwner");
    diff2("notify", "NotifyWhenDone");
    if (changed("related")) {
      const now = v.related, was = start.related;
      for (const x of was.filter((x2) => !now.includes(x2))) transaction.detach("RelatedTo", id, x);
      for (const x of now.filter((x2) => !was.includes(x2))) transaction.attach("RelatedTo", id, x);
    }
    for (const gone of od.removed) {
      const subs = this.descendants(id).filter((d) => this.ownersOf(d).includes(gone));
      if (!subs.length) continue;
      const to = od.added.length === 1 ? od.added[0] : null;
      const name = this.label(gone), toName = to ? transaction.changes.get(to)?.kind === "create" ? transaction.titleOf(to) : this.label(to) : null;
      const a = await ask(this, `Also change the owner on its ${plural(subs.length, "subtask")} that had ${name}?`, subs.map((s) => this.titleOf(s)).join(" \xB7 "), [...to ? [["change", `Change them to ${toName}`, { cta: true }]] : [], ["leave", "Leave them"], ["back", "Back", { cancel: true }]]);
      if (!a || a === "back") return false;
      if (a === "change") for (const s of subs) {
        transaction.detach("TaskOwner", s, gone);
        transaction.attach("TaskOwner", s, to);
      }
    }
    const r = await this.run(transaction);
    return !!r?.ok;
  },
  // ---------- move ----------
  // Move under… (the picker leaves out the task and its descendants); null = top level in the projects and areas it
  // was in (the old parent's parents are written)
  async moveUnder(id, newParent) {
    if (newParent && (newParent === id || this.descendants(id).includes(newParent))) {
      new import_obsidian35.Notice("Not done: that would make a loop. Circular relationships are not allowed.");
      return;
    }
    const transaction = new Transaction2(this, newParent ? `Move ${this.titleOf(id)} under ${this.titleOf(newParent)}` : `Move ${this.titleOf(id)} to the top level`);
    const oldHomes = this.containersOf(id), oldParent = this.parentOf(id), own = this.store.targets("TaskIn", id);
    if (oldParent) {
      transaction.detach("SubtaskOf", id, oldParent);
      if (this.isOrdered(oldParent)) this.renumberIn(transaction, this.children(oldParent).filter((x) => x !== id), oldParent);
    }
    for (const h of own) {
      transaction.detach("TaskIn", id, h);
      if (this.isOrdered(h)) this.renumberIn(transaction, this.topTasksOf(h).filter((x) => x !== id), h);
    }
    if (newParent) {
      transaction.attach("SubtaskOf", id, newParent);
      const o = this.nextOrderIn(newParent);
      transaction.set(id, "order", o || void 0);
    } else {
      transaction.set(id, "order", void 0);
      for (const h of oldHomes) this.attachHome(transaction, id, h);
    }
    const r = await this.runOrShow(transaction);
    if (r?.ok) new import_obsidian35.Notice(newParent ? `Moved under ${this.titleOf(newParent)}` : `${this.titleOf(id)} is now a top-level task${oldHomes.length ? ` in ${oldHomes.map((h) => this.titleOf(h)).join(", ")}` : ""}`);
  },
  // (the default is set in the body: TypeScript cannot type `this` in a mixed-in method's default parameter)
  pickParent(id, showDone) {
    if (showDone === void 0) showDone = this.isDone(id);
    const banned = /* @__PURE__ */ new Set([id, ...this.descendants(id)]);
    const items = [{ label: "(top level: no parent)", id: null }, ...this.tasks().filter((t) => !banned.has(t) && !this.archived(t) && (showDone || !this.isDone(t))).map((t) => ({ label: this.titleOf(t) + (this.isDone(t) ? " \u2713" : ""), sub: this.containersOf(t).map((h) => this.titleOf(h)).join(", ") || "no project or area", id: t }))];
    if (!showDone) items.push({ label: "Show finished tasks too", subtitle: "Finished tasks are hidden here", showDone: true });
    new PickPalette(this, items, "Move under which task?", (it) => {
      if (it.showDone) setTimeout(() => this.pickParent(id, true), 50);
      else this.moveUnder(id, it.id);
    }).open();
  },
  // ---------- delete ----------
  // With subtasks: Trash them too · Move them up a level · Back. Without: no question. Undo from the history.
  async deleteTask(id) {
    const desc = this.descendants(id), kids = this.children(id), name = this.titleOf(id);
    let choice = "alone";
    if (desc.length) {
      choice = await ask(this, `Delete ${name}?`, `It has ${plural(desc.length, "subtask")}${desc.length > kids.length ? ` (${desc.length - kids.length} nested)` : ""}.`, [["trash", "Trash them too", { warning: true }], ["up", "Move them up a level"], ["back", "Back", { cancel: true }]]);
      if (!choice || choice === "back") return;
    }
    const transaction = new Transaction2(this, `Delete task: ${name}${choice === "trash" ? ` and ${plural(desc.length, "subtask")}` : ""}`);
    const up = this.parentOf(id), homes = this.containersOf(id);
    const owners = up ? [up] : homes.filter((h) => this.hasOwnLink(id, h));
    const victims = choice === "trash" ? [...desc, id] : [id];
    if (choice === "up") for (const k of kids) {
      transaction.detach("SubtaskOf", k, id);
      if (up) transaction.attach("SubtaskOf", k, up);
      else {
        transaction.set(k, "order", void 0);
        for (const h of homes) transaction.attach("TaskIn", k, h);
      }
    }
    for (const v of victims) {
      transaction.detachAllLinkNotes(v);
      transaction.trash(v);
    }
    const entries = victims.flatMap((v) => this.store.sources("LogEntryOf", v));
    for (const e of entries) transaction.trash(e);
    if (entries.length) transaction.title += ` (with ${plural(entries.length, "log entry", "log entries")})`;
    for (const o of owners) {
      if (!this.isOrdered(o)) continue;
      const l = up ? this.children(up) : this.topTasksOf(o), i = l.indexOf(id);
      this.renumberIn(transaction, [...l.slice(0, i), ...choice === "up" ? kids : [], ...l.slice(i + 1)].filter((x) => !victims.includes(x)), o);
    }
    if (choice === "up" && up && !this.isOrdered(up)) for (const k of kids) transaction.set(k, "order", void 0);
    const r = await this.runOrShow(transaction);
    if (!r?.ok) return;
    await this.refreshTrash();
    this.choiceNotice(`Deleted ${name}${choice === "trash" ? ` and ${plural(desc.length, "subtask")}` : choice === "up" ? `; ${plural(kids.length, "subtask")} moved up` : ""}.`, [["Undo", () => this.undoLast()]], 1e4);
  }
};

// src/objects/Project.ts
var ProjectModel = {
  // ---------- tasks ----------
  // Next action: the picked task if there is one; else the rule over the top-level tasks in
  // order: done, cancelled, waiting and blocked tasks are skipped with everything under them; the first remaining task
  // gives its first remaining subtask found the same way, at any depth, else itself.
  nextAction(project) {
    return this.store.memo("nextAction", project, () => {
      const picked = this.store.target("NextAction", project);
      if (picked && !this.isDone(picked)) return { id: picked, picked: true };
      const skip = (t) => this.isDone(t) || !this.doneKnown(t) || this.bad(t, "status") || ["waiting", "blocked"].includes(this.text(t, "status") || "") || !!this.waitLabel(t);
      const pick = (list, seen) => {
        for (const t of list) {
          if (seen.has(t) || skip(t)) continue;
          seen.add(t);
          return pick(this.children(t), seen) || t;
        }
        return null;
      };
      const id = pick(this.topTasksOf(project), /* @__PURE__ */ new Set());
      return id ? { id, picked: false } : null;
    });
  },
  // ---------- lists of objects ----------
  // Related People: owners and Notify-when-done people of its tasks and attendees of its meetings, not Involved
  relatedPeople(project) {
    const inv = new Set(this.store.targets("ProjectPerson", project)), out = /* @__PURE__ */ new Set();
    for (const t of this.tasks()) if (this.containersOf(t).includes(project)) {
      for (const p of this.ownersOf(t)) out.add(p);
      for (const p of this.notifyOf(t)) out.add(p);
    }
    for (const m of this.meetingsOf(project)) for (const p of this.attended(m)) out.add(p);
    return this.people(true).filter((p) => out.has(p) && !inv.has(p));
  },
  // ---------- projects ----------
  async setNextAction(project, task) {
    const transaction = new Transaction2(this, task ? `Next action of ${this.titleOf(project)}: ${this.titleOf(task)}` : `Next action of ${this.titleOf(project)}: worked out`);
    if (task) transaction.attach("NextAction", project, task);
    else transaction.detach("NextAction", project);
    await this.runOrShow(transaction);
  },
  pickNextAction(project) {
    const open = this.tasks().filter((t) => this.containersOf(t).includes(project) && !this.isDone(t));
    const items = [{ label: "(none: worked out from the order)", id: null }, ...this.sortList(open, true).map((t) => ({ label: this.titleOf(t), sub: [this.parentOf(t) ? "\u2191 " + this.titleOf(this.parentOf(t)) : "", this.text(t, "status") || ""].filter(Boolean).join(" \xB7 "), id: t }))];
    new PickPalette(this, items, `Next action of ${this.titleOf(project)}`, (it) => this.setNextAction(project, it.id)).open();
  },
  async writeLeftOff(project, text) {
    const transaction = new Transaction2(this, `Where I left off: ${this.titleOf(project)}`);
    transaction.set(project, "left_off", text.trim() || void 0);
    transaction.set(project, "left_off_on", text.trim() ? today() : void 0);
    await this.runOrShow(transaction);
  },
  async saveProjectEdit(id, v, start) {
    const transaction = new Transaction2(this, `Edit project: ${this.titleOf(id)}`, { ask: true });
    if (v.title !== start.title) this.retitleIn(transaction, id, v.title);
    if (v.scope !== start.scope) transaction.set(id, "scope", v.scope);
    if (v.started !== start.started) transaction.set(id, "started", v.started || void 0);
    this.diffLinks(transaction, "ProjectInArea", id, start.areas, v.areas);
    this.diffLinks(transaction, "ProjectRelatedTo", id, start.relatedAreas, v.relatedAreas);
    this.diffLinks(transaction, "ProjectPerson", id, start.people.map((r2) => r2.id), this.peopleIn(transaction, v.people));
    const r = await this.run(transaction);
    return !!r?.ok;
  }
};

// src/objects/Area.ts
var AreaModel = {
  // ---------- lists of objects ----------
  projectsIn(area, includeArchived = false) {
    return this.byTitle(this.store.sources("ProjectInArea", area).filter((p) => includeArchived || !this.archived(p)));
  },
  relatedProjectsIn(area) {
    return this.byTitle(this.store.sources("ProjectRelatedTo", area));
  }
};

// src/objects/Meeting.ts
var MeetingModel = {
  // ---------- lists of objects ----------
  // newest first; a date that cannot be read last
  meetingsOf(host) {
    return this.store.memo("meetingsOf", host, () => this.byDateDesc(this.store.sources("MeetingIn", host))).slice();
  },
  byDateDesc(ids) {
    const d = (x) => this.dateKey(x);
    return [...ids].sort((a, b) => (d(a) === LAST ? 1 : 0) - (d(b) === LAST ? 1 : 0) || d(b).localeCompare(d(a)));
  },
  // a meeting's date as a sort key: '' when not set, LAST when it cannot be read
  dateKey(m) {
    return this.store.broken.has(m) ? LAST : textKey(this.store.frontMatter(m)?.date);
  },
  attendance(meeting) {
    return this.store.outEdges("Attendance", meeting).filter((e) => this.store.exists(e.to)).map((e) => {
      const s = e.attributes?.status;
      return { person: e.to, status: typeof s === "string" && s ? s : isBlank(s) ? "invited" : shownValue(s), via: e.via };
    });
  },
  attended(meeting) {
    return this.attendance(meeting).filter((a) => a.status !== "absent").map((a) => a.person);
  },
  isMeetingLocked(m) {
    const d = this.dateKey(m);
    return !!d && d > today();
  },
  // ---------- meetings ----------
  // person: an ID, or { name } for "+ New person" (made in the same action)
  async setAttendance(meeting, person, status) {
    const transaction = new Transaction2(this, `${this.titleOf(meeting)}: ${typeof person === "string" ? this.label(person) : person.name} ${status}`);
    person = this.peopleIn(transaction, [person])[0];
    if (status === "remove") transaction.detach("Attendance", meeting, person);
    else if (transaction.linkNotes("Attendance", meeting, person).length) transaction.setLinkAttribute("Attendance", meeting, person, "status", status);
    else transaction.attach("Attendance", meeting, person, { status });
    await this.runOrShow(transaction);
  },
  async deleteMeeting(id) {
    const items = this.store.sources("TaskFromMeeting", id), name = this.titleOf(id);
    let choice = "keep";
    if (items.length) {
      choice = await ask(this, `Delete ${name}?`, `It has ${plural(items.length, "action item")}.`, [["keep", "Keep them as tasks", { cta: true }], ["delete", "Delete them too", { warning: true }], ["back", "Back", { cancel: true }]]);
      if (!choice || choice === "back") return;
    }
    const transaction = new Transaction2(this, `Delete meeting: ${name}`);
    for (const t of items) {
      if (choice === "delete") {
        for (const d of [...this.descendants(t), t]) {
          transaction.detachAllLinkNotes(d);
          transaction.trash(d);
        }
      } else {
        transaction.detach("TaskFromMeeting", t, id);
        if (!this.parentOf(t) && !this.store.targets("TaskIn", t).length) for (const h of this.ownParentsOf(id)) this.attachHome(transaction, t, h);
      }
    }
    transaction.detachAllLinkNotes(id);
    transaction.trash(id);
    const r = await this.runOrShow(transaction);
    if (!r?.ok) return;
    await this.refreshTrash();
    this.choiceNotice(`Deleted ${name}.`, [["Undo", () => this.undoLast()]], 1e4);
  }
};

// src/relationships/Mentions.ts
var import_obsidian36 = require("obsidian");

// src/database/sql.ts
var q = (name) => `"${name.replace(/"/g, '""')}"`;
var lit = (text) => `'${text.replace(/'/g, "''")}'`;

// src/database/ruleTriggers.ts
var raise = (rule, text) => `SELECT RAISE(ABORT, ${lit(`${rule}: ${text}`)})`;
function ruleTriggers(layout) {
  const out = [];
  const has = (...names) => names.every((n) => layout.object(n) || layout.link(n));
  if (has("Task", "SubtaskOf", "TaskOwner")) {
    const r = raise("C-subtask-one-owner", "a subtask has at most one owner");
    out.push(
      `CREATE TRIGGER ${q("C-subtask-one-owner_owner")} BEFORE INSERT ON ${q("TaskOwner")} WHEN EXISTS (SELECT 1 FROM ${q("SubtaskOf")} WHERE from_id = new.from_id) AND EXISTS (SELECT 1 FROM ${q("TaskOwner")} WHERE from_id = new.from_id) BEGIN ${r}; END`,
      `CREATE TRIGGER ${q("C-subtask-one-owner_parent")} BEFORE INSERT ON ${q("SubtaskOf")} WHEN (SELECT count(*) FROM ${q("TaskOwner")} WHERE from_id = new.from_id) > 1 BEGIN ${r}; END`
    );
  }
  if (has("Task", "Project", "NextAction", "SubtaskOf", "TaskIn")) {
    const inProject = `EXISTS (WITH RECURSIVE up(id) AS (SELECT new.to_id UNION SELECT s.to_id FROM ${q("SubtaskOf")} s JOIN up ON s.from_id = up.id) SELECT 1 FROM ${q("TaskIn")} t JOIN up ON t.from_id = up.id WHERE t.to_id = new.from_id)`;
    const when = `NOT ${inProject} OR coalesce((SELECT done FROM ${q("Task")} WHERE id = new.to_id), 0) = 1`;
    const r = raise("C-next-action-in-project", "the next action must be an open task in the project");
    out.push(
      `CREATE TRIGGER ${q("C-next-action-in-project")} BEFORE INSERT ON ${q("NextAction")} WHEN ${when} BEGIN ${r}; END`,
      `CREATE TRIGGER ${q("C-next-action-in-project_update")} BEFORE UPDATE ON ${q("NextAction")} WHEN ${when} BEGIN ${r}; END`
    );
  }
  if (has("Person")) out.push(`CREATE TRIGGER ${q("C-you-not-deleted")} BEFORE DELETE ON ${q("Person")} WHEN old.id = (SELECT value FROM meta WHERE key = 'you') BEGIN ${raise("C-you-not-deleted", "You cannot be deleted")}; END`);
  return out;
}

// src/database/Layout.ts
var LAYOUT_VERSION = 7;
var SECTIONS = "sections";
var MENTIONS = "mentions";
var SEARCH_LAYOUT = "fts5(title, aliases, type, body) contentless detail=full";
var RESERVED = /* @__PURE__ */ new Set(["id", "type", "body", "text", "extra", "from_id", "from_type", "to_id", "to_type", "link_note", "created"]);
var globOfId = (prefix) => `${prefix}${"[0-9]".repeat(8)}-${"[0-9]".repeat(6)}-${"[a-z0-9]".repeat(3)}`;
var jsonList = (c) => `${c} IS NULL OR (json_valid(${c}) AND json_type(${c}) = 'array')`;
function columnSql(c) {
  const n = q(c.name);
  switch (c.type) {
    case "text":
    case "date":
    case "datetime":
      return `${n} TEXT`;
    case "checkbox":
      return `${n} INTEGER CHECK (${n} IN (0, 1))`;
    case "number":
      return `${n} REAL`;
    case "list":
    case "aliases":
      return `${n} TEXT CHECK (${jsonList(n)})`;
    default:
      throw new Error(`the database has no column type for the property type "${c.type}" (${c.name})`);
  }
}
var Layout = class {
  constructor(schema, inDatabase) {
    this.objects = [];
    this.links = [];
    this.outside = { objects: [], relationships: [] };
    this.schema = schema;
    const names = Object.keys(schema.objects);
    const tables = [...names, ...Object.keys(schema.singletons), ...Object.entries(schema.relationships).filter(([, r]) => r.storage.form !== "ObsidianIndex").map(([n]) => n)];
    for (const n of tables) if ([SECTIONS, MENTIONS].includes(n.toLowerCase())) throw new Error(`${n} is a table the database keeps for itself`);
    const typeOf = /* @__PURE__ */ new Map();
    for (const n of names) {
      if (!inDatabase.includes(n)) {
        this.outside.objects.push(n);
        continue;
      }
      const o = schema.objects[n];
      for (const a of o.attributes) if (RESERVED.has(a.name)) throw new Error(`attribute ${n}.${a.name} has a name the database keeps for itself`);
      typeOf.set(n, o.type);
      this.objects.push({
        name: n,
        type: o.type,
        singleton: false,
        idCheck: `id GLOB ${lit(globOfId(o.prefix))}`,
        columns: [{ name: "title", type: "text" }, { name: "aliases", type: "aliases" }, ...o.attributes]
      });
    }
    for (const [n, s] of Object.entries(schema.singletons)) {
      const id = s.note.replace(/\.md$/, "");
      typeOf.set(n, s.type);
      this.objects.push({ name: n, type: s.type, singleton: true, idCheck: `id = ${lit(id)}`, columns: [{ name: "title", type: "text" }] });
    }
    for (const rn of Object.keys(schema.relationships)) {
      const r = schema.relationships[rn];
      const from = r.from.types.filter((t) => typeOf.has(t)), to = r.to.types.filter((t) => typeOf.has(t));
      if (r.storage.form === "ObsidianIndex" || !from.length || !to.length) {
        this.outside.relationships.push(rn);
        continue;
      }
      for (const a of r.link_attributes) if (RESERVED.has(a.name)) throw new Error(`link attribute ${rn}.${a.name} has a name the database keeps for itself`);
      this.links.push({
        name: rn,
        relationship: r,
        linkNote: r.storage.form === "LinkNote",
        attributes: r.link_attributes,
        fromTypes: from.map((t) => typeOf.get(t)),
        toTypes: to.map((t) => typeOf.get(t))
      });
    }
    const rank2 = { Composition: 0, Aggregation: 1, Association: 2 };
    this.links.sort((a, b) => rank2[a.relationship.kind] - rank2[b.relationship.kind]);
  }
  // the order rows are written in: object rows (-1), the relationship tables in the layout's order, then a note's sections
  // (written after the object they belong to, removed before it)
  rankOf(table) {
    const i = this.links.findIndex((l) => l.name === table);
    return i >= 0 ? i : table === SECTIONS ? this.links.length : -1;
  }
  object(name) {
    return this.objects.find((o) => o.name === name) || null;
  }
  link(name) {
    return this.links.find((l) => l.name === name) || null;
  }
  objectOfType(type) {
    return this.objects.find((o) => o.type === type) || null;
  }
  // every statement that makes an empty database, in order
  sql() {
    const out = [
      `CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT`,
      // every object's ID once (C-unique-id across types), with its type; `n` is its row in `search`
      `CREATE TABLE object (n INTEGER PRIMARY KEY, id TEXT NOT NULL UNIQUE, type TEXT NOT NULL CHECK (type IN (${this.objects.map((o) => lit(o.type)).join(", ")})), UNIQUE (id, type)) STRICT`,
      // Undo (phase 3 fills it): one row per finished action
      `CREATE TABLE history (n INTEGER PRIMARY KEY, at TEXT NOT NULL, title TEXT NOT NULL, kind TEXT NOT NULL, undo_of INTEGER REFERENCES history (n), undone_by INTEGER REFERENCES history (n), changes BLOB NOT NULL) STRICT`
    ];
    for (const o of this.objects) out.push(...this.objectSql(o));
    for (const l of this.links) out.push(...this.linkSql(l));
    out.push(...this.sectionSql(), ...this.compositionTriggers(), ...ruleTriggers(this));
    return out;
  }
  // a note's sections, in order (`ord`: the order in the note, from 0), for every object the database holds (link notes
  // have none: their text below the properties is not stored). Round 4, phase 2: a section is an object of its own:
  // its name and level are not in the text; `parent` is the section it sits under (one level up), NULL for the note
  // itself (level 1). The nesting rule (level n under a section of level n - 1) is kept by the plugin's editor and
  // forms; the reference is checked at the end of each transaction (deferred), so rows may be written in any order. No
  // UNIQUE (note, ord): sections swapping places are updated one row at a time. Round 4, phase 3: `mentions`, the link
  // index: one row per link in a note's text (`section` NULL: the note's own text) to an ID (`object`, whether or not the
  // database holds it: no reference to `object`), and to one of its sections (`object_section`, NULL: the note itself);
  // written only by LinkIndex, from the text
  sectionSql() {
    return [
      `CREATE TABLE ${SECTIONS} (
  id TEXT PRIMARY KEY,
  note TEXT NOT NULL REFERENCES object (id),
  parent TEXT REFERENCES ${SECTIONS} (id),
  ord INTEGER NOT NULL,
  level INTEGER NOT NULL CHECK (level BETWEEN 1 AND 6),
  name TEXT NOT NULL,
  text TEXT NOT NULL
) STRICT`,
      `CREATE INDEX ${q(SECTIONS + "_note")} ON ${SECTIONS} (note, ord)`,
      `CREATE TABLE ${MENTIONS} (
  note TEXT NOT NULL REFERENCES object (id),
  section TEXT REFERENCES ${SECTIONS} (id),
  object TEXT NOT NULL,
  object_section TEXT
) STRICT`,
      `CREATE INDEX ${q(MENTIONS + "_note")} ON ${MENTIONS} (note)`,
      `CREATE INDEX ${q(MENTIONS + "_object")} ON ${MENTIONS} (object, object_section)`,
      ...this.bodySql()
    ];
  }
  // round 3, phase 3: each object row's `body` (the search cache, never written by the plugin) kept by triggers. Round 4,
  // phase 2: the note as Markdown: its own text (`text`), then each section as a heading of its level and its text (the
  // names are found by search, as Export writes them)
  bodySql() {
    const body = (t) => `${t}.text || coalesce((SELECT group_concat(substr('######', 1, s.level) || ' ' || s.name || char(10) || s.text, '' ORDER BY s.ord) FROM ${SECTIONS} s WHERE s.note = ${t}.id), '')`;
    const set = (ids) => this.objects.map((o) => `UPDATE ${q(o.name)} SET body = ${body(q(o.name))} WHERE id IN (${ids});`).join(" ");
    return [
      `CREATE TRIGGER ${q(SECTIONS + "_body_insert")} AFTER INSERT ON ${SECTIONS} BEGIN ${set("new.note")} END`,
      `CREATE TRIGGER ${q(SECTIONS + "_body_update")} AFTER UPDATE ON ${SECTIONS} BEGIN ${set("old.note, new.note")} END`,
      `CREATE TRIGGER ${q(SECTIONS + "_body_delete")} AFTER DELETE ON ${SECTIONS} BEGIN ${set("old.note")} END`,
      ...this.objects.flatMap((o) => [
        `CREATE TRIGGER ${q(o.name + "_body_text_insert")} AFTER INSERT ON ${q(o.name)} BEGIN UPDATE ${q(o.name)} SET body = ${body(q(o.name))} WHERE id = new.id; END`,
        `CREATE TRIGGER ${q(o.name + "_body_text_update")} AFTER UPDATE OF text ON ${q(o.name)} BEGIN UPDATE ${q(o.name)} SET body = ${body(q(o.name))} WHERE id = new.id; END`
      ])
    ];
  }
  objectSql(o) {
    const t = q(o.name), type = lit(o.type);
    const cols = [
      `id TEXT PRIMARY KEY CHECK (${o.idCheck})`,
      `type TEXT NOT NULL DEFAULT ${type} CHECK (type = ${type})`,
      ...o.columns.map((c) => c.name === "title" && !o.singleton ? `title TEXT NOT NULL CHECK (trim(title) <> '')` : columnSql(c)),
      // C-has-title
      ...o.singleton ? [] : ["created TEXT"],
      // round 4, phase 2: the note's own text (above its first section); `body` is the search cache (bodySql)
      `text TEXT NOT NULL DEFAULT ''`,
      `body TEXT NOT NULL DEFAULT ''`,
      // properties the schema does not define for this type, kept as they were (a JSON object)
      `extra TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(extra) AND json_type(extra) = 'object')`,
      `FOREIGN KEY (id, type) REFERENCES object (id, type)`
    ];
    const out = [
      `CREATE TABLE ${t} (
  ${cols.join(",\n  ")}
) STRICT`,
      // the ID registry follows the table; an ID never changes (the file name is the ID)
      `CREATE TRIGGER ${q(o.name + "_insert")} BEFORE INSERT ON ${t} BEGIN INSERT INTO object (id, type) VALUES (new.id, ${type}); END`,
      `CREATE TRIGGER ${q(o.name + "_delete")} AFTER DELETE ON ${t} BEGIN DELETE FROM object WHERE id = old.id; END`,
      `CREATE TRIGGER ${q(o.name + "_id")} BEFORE UPDATE OF id ON ${t} BEGIN SELECT RAISE(ABORT, 'C-unique-id: an ID never changes'); END`
    ];
    return out;
  }
  // the search table (FTS5) and the triggers that keep it in step with the object tables, made again from the rows when
  // the database has another search layout (it holds nothing of its own: every word in it comes from a row). Contentless
  // (the text is not stored twice: phase 1's standalone table tripled the file), detail=full (bm25 counts how often a
  // word occurs; a typed piece like "cut-over" is matched as a phrase); rowid = object.n. Columns: title, aliases, the
  // type word (task, project…: typing it finds that type, as the old palette did) and body. Singletons are not indexed
  searchSql() {
    const tables = this.objects.filter((o) => !o.singleton);
    const out = [
      `DROP TRIGGER IF EXISTS object_search_delete`,
      ...tables.flatMap((o) => [`DROP TRIGGER IF EXISTS ${q(o.name + "_search_insert")}`, `DROP TRIGGER IF EXISTS ${q(o.name + "_search_update")}`]),
      `DROP TABLE IF EXISTS search`,
      `CREATE VIRTUAL TABLE search USING fts5(title, aliases, type, body, content='', contentless_delete=1, detail=full)`,
      `CREATE TRIGGER object_search_delete AFTER DELETE ON object BEGIN DELETE FROM search WHERE rowid = old.n; END`
    ];
    for (const o of tables) {
      const t = q(o.name), type = lit(o.type), row = `(SELECT n FROM object WHERE id = new.id)`;
      out.push(
        `CREATE TRIGGER ${q(o.name + "_search_insert")} AFTER INSERT ON ${t} BEGIN INSERT INTO search (rowid, title, aliases, type, body) VALUES (${row}, new.title, new.aliases, ${type}, new.body); END`,
        `CREATE TRIGGER ${q(o.name + "_search_update")} AFTER UPDATE OF title, aliases, body ON ${t} BEGIN DELETE FROM search WHERE rowid = ${row}; INSERT INTO search (rowid, title, aliases, type, body) VALUES (${row}, new.title, new.aliases, ${type}, new.body); END`,
        `INSERT INTO search (rowid, title, aliases, type, body) SELECT o.n, x.title, x.aliases, ${type}, x.body FROM ${t} x JOIN object o ON o.id = x.id`
      );
    }
    return out;
  }
  linkSql(l) {
    const r = l.relationship, t = q(l.name);
    const cols = [
      `from_id TEXT NOT NULL`,
      `from_type TEXT NOT NULL CHECK (from_type IN (${l.fromTypes.map(lit).join(", ")}))`,
      // C-target-type
      `to_id TEXT NOT NULL`,
      `to_type TEXT NOT NULL CHECK (to_type IN (${l.toTypes.map(lit).join(", ")}))`,
      ...l.linkNote ? [`link_note TEXT NOT NULL UNIQUE CHECK (link_note GLOB ${lit(globOfId(this.schema.linkNotes.id_prefix))})`, `created TEXT`] : [],
      ...l.attributes.map(columnSql),
      ...l.linkNote ? [`extra TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(extra) AND json_type(extra) = 'object')`] : [],
      `PRIMARY KEY (from_id, to_id)`,
      // C-how-many: at most one link on a "0..1" / "1" end
      ...["0..1", "1"].includes(r.from.many) ? ["UNIQUE (from_id)"] : [],
      ...["0..1", "1"].includes(r.to.many) ? ["UNIQUE (to_id)"] : [],
      // C-link-ends-exist, C-target-type: both ends are objects of an allowed type
      `FOREIGN KEY (from_id, from_type) REFERENCES object (id, type)`,
      `FOREIGN KEY (to_id, to_type) REFERENCES object (id, type)`
    ];
    const out = [`CREATE TABLE ${t} (
  ${cols.join(",\n  ")}
) STRICT`, `CREATE INDEX ${q(l.name + "_to")} ON ${t} (to_id)`];
    if (r.kind !== "Association" && l.fromTypes.some((x) => l.toTypes.includes(x))) {
      const loop = `new.from_id = new.to_id OR EXISTS (WITH RECURSIVE up(id) AS (SELECT new.to_id UNION SELECT s.to_id FROM ${t} s JOIN up ON s.from_id = up.id) SELECT 1 FROM up WHERE id = new.from_id)`;
      const raise2 = `SELECT RAISE(ABORT, ${lit(`C-no-cycles: ${l.name} would make a loop`)})`;
      out.push(
        `CREATE TRIGGER ${q(l.name + "_no_cycles")} BEFORE INSERT ON ${t} WHEN ${loop} BEGIN ${raise2}; END`,
        `CREATE TRIGGER ${q(l.name + "_no_cycles_update")} BEFORE UPDATE OF from_id, to_id ON ${t} WHEN ${loop} BEGIN ${raise2}; END`
      );
    }
    return out;
  }
  // C-composition-one-whole: an object is the part of at most one Composition relationship at a time (named by the rule
  // that lists the pair as exclusive, C-subtask-no-home, when there is one)
  compositionTriggers() {
    const out = [];
    const comps = this.links.filter((l) => l.relationship.kind === "Composition");
    for (const a of comps) for (const b of comps) {
      if (a === b || !a.fromTypes.some((x) => b.fromTypes.includes(x))) continue;
      const rule = Object.entries(this.schema.rules).find(([, d]) => d.exclusive.includes(a.name) && d.exclusive.includes(b.name))?.[0] || "C-composition-one-whole";
      const raise2 = `SELECT RAISE(ABORT, ${lit(`${rule}: already the part of ${b.name}, cannot also be in ${a.name}`)})`;
      const when = `EXISTS (SELECT 1 FROM ${q(b.name)} WHERE from_id = new.from_id)`;
      out.push(
        `CREATE TRIGGER ${q(`${a.name}_not_${b.name}`)} BEFORE INSERT ON ${q(a.name)} WHEN ${when} BEGIN ${raise2}; END`,
        `CREATE TRIGGER ${q(`${a.name}_not_${b.name}_update`)} BEFORE UPDATE OF from_id ON ${q(a.name)} WHEN ${when} BEGIN ${raise2}; END`
      );
    }
    return out;
  }
};

// src/database/LinkIndex.ts
function mentionsOfText(note, own, sections, isId) {
  const out = [];
  for (const [section, text] of [[null, own], ...sections.map((s) => [s.id, s.text])]) {
    for (const r of linkRefsOf(text, isId)) out.push({ note, section, object: r.object, objectSection: r.section });
  }
  return out;
}
var ofRows = (rs) => rs.map((r) => ({ note: r.note, section: r.section, object: r.object, objectSection: r.object_section }));
var LinkIndex = class {
  constructor(database, layout, isId) {
    this.database = database;
    this.layout = layout;
    this.isId = isId;
  }
  // a note's rows made again from the database's text of it (none when the database no longer holds it as an object)
  rebuild(notes) {
    const db = this.database;
    for (const note of new Set(notes)) {
      db.run(`DELETE FROM ${MENTIONS} WHERE note = ?`, note);
      const type = db.typeOf(note), t = type ? this.layout.objectOfType(type) : null;
      if (!t) continue;
      const own = db.ownText(t.name, note) ?? "";
      for (const m of mentionsOfText(note, own, db.sectionsOf(note), this.isId)) db.run(`INSERT INTO ${MENTIONS} (note, section, object, object_section) VALUES (?, ?, ?, ?)`, m.note, m.section, m.object, m.objectSection);
    }
  }
  // the notes a set of row steps (or rows) changes the text of: object rows (their own text) and section rows
  notesOf(steps) {
    const out = /* @__PURE__ */ new Set();
    for (const s of steps) {
      if (s.t === SECTIONS) {
        for (const r of [s.b, s.a]) if (typeof r?.note === "string") out.add(r.note);
        continue;
      }
      if (this.layout.object(s.t) && typeof s.k.id === "string") out.add(s.k.id);
    }
    return [...out];
  }
  // the committed links: from a note, or to an object (and, given, to one of its sections)
  from(note) {
    return ofRows(this.database.select(`SELECT * FROM ${MENTIONS} WHERE note = ? ORDER BY rowid`, note));
  }
  to(object, section) {
    return ofRows(section === void 0 ? this.database.select(`SELECT * FROM ${MENTIONS} WHERE object = ? ORDER BY rowid`, object) : section === null ? this.database.select(`SELECT * FROM ${MENTIONS} WHERE object = ? AND object_section IS NULL ORDER BY rowid`, object) : this.database.select(`SELECT * FROM ${MENTIONS} WHERE object = ? AND object_section = ? ORDER BY rowid`, object, section));
  }
  all() {
    return ofRows(this.database.select(`SELECT * FROM ${MENTIONS} ORDER BY rowid`));
  }
};

// src/relationships/Mentions.ts
var MentionsModel = {
  // a note whose links are read from its open file now (its text modified there, or its copy blocked); null: from the index
  mentionsInFile(id) {
    const wc = this.workingCopies, store = this.store;
    if (!(store.textPending.has(id) || store.fileTruth.has(id)) || !wc.inDatabase(id)) return null;
    const e = wc.entryOf(id);
    if (!e || e.state === "outside") return null;
    const t = wc.markedText(e.path);
    if (t === null) return null;
    const b = parseBody(t.slice(frontMatterText(t).length));
    return mentionsOfText(id, b.text, b.sections, (x) => this.schema.idRe.test(x));
  },
  // the links in a note's text
  mentionsFrom(id) {
    return this.mentionsInFile(id) ?? this.transactions.links.from(id);
  },
  // the links to an object (and, given, to one of its sections: a section ID, or null for links to the note itself)
  mentionsOf(object, section) {
    const fromFile = /* @__PURE__ */ new Map();
    for (const id of /* @__PURE__ */ new Set([...this.store.textPending, ...this.store.fileTruth])) {
      const m = this.mentionsInFile(id);
      if (m) fromFile.set(id, m);
    }
    const hit = (m) => m.object === object && (section === void 0 || m.objectSection === section);
    return [...this.transactions.links.to(object, section).filter((m) => !fromFile.has(m.note)), ...[...fromFile.values()].flat().filter(hit)];
  },
  // every link in notebook notes' text, as read now
  allMentions() {
    const fromFile = /* @__PURE__ */ new Map();
    for (const id of /* @__PURE__ */ new Set([...this.store.textPending, ...this.store.fileTruth])) {
      const m = this.mentionsInFile(id);
      if (m) fromFile.set(id, m);
    }
    return [...this.transactions.links.all().filter((m) => !fromFile.has(m.note)), ...[...fromFile.values()].flat()];
  },
  // a note's sections as the plugin has them now: an open editor's marks (typing and our UI not saved yet), else its open
  // file's (a working copy the plugin knows the marks of), else the database's
  sectionsNow(note) {
    const f = this.store.file(note), wc = this.workingCopies;
    if (f) {
      for (const v of this.sectionMarkers.viewsOf(f.path)) {
        const st = this.sectionMarkers.state(v);
        if (st?.ready) return st.marks.filter((m) => !m.entry).map((m) => ({ id: m.id, level: m.level, name: m.name }));
      }
      const e = wc.entries.get(f.path);
      if (e && e.state !== "outside") {
        const t = wc.markedText(f.path);
        if (t !== null) return plainOf(t).marks.filter((m) => !m.entry).map((m) => ({ id: m.id, level: m.level, name: m.name }));
      }
    }
    return this.database?.sectionsOf(note).map((r) => ({ id: r.id, level: r.level, name: r.name })) ?? [];
  },
  sectionName(note, section) {
    return this.sectionsNow(note).find((s) => s.id === section)?.name ?? null;
  },
  // the words drawn for a link to a notebook note with this subpath ('' or '#…'): the title, and for a section link the
  // section's name now (broken: the note has no such section)
  linkWords(id, sub) {
    const t = this.titleOf(id);
    if (!sub || sub === "#") return { text: t, broken: false };
    const sid = sectionOfSubpath(id, sub);
    if (!sid) return { text: `${t} \u203A ${sub.replace(/^#/, "")}`, broken: false };
    const n = this.sectionName(id, sid);
    return n === null ? { text: `${t} \u203A section not found`, broken: true } : { text: `${t} \u203A ${n}`, broken: false };
  },
  // a section renamed, removed or back: what draws links to sections is drawn again (Live Preview and Source mode
  // widgets; Reading views that show a section link)
  redrawSectionLinks() {
    redrawLivePreviewTitles();
    this.app.workspace.iterateAllLeaves((l) => {
      const v = l.view;
      if (v instanceof import_obsidian36.MarkdownView && v.getMode() === "preview" && v.previewMode.containerEl.querySelector('a.internal-link[data-href*="#^"]')) v.previewMode.rerender(true);
    });
    this.note("section-links-redrawn");
  }
};

// src/interfaces/IWorkItem.ts
var IWorkItemModel = {
  // ---------- tasks ----------
  // the projects and areas it belongs to (several, none primary; a subtask: its top task's; an action item with none
  // of its own: its meeting's)
  containersOf(id) {
    return [...this.store.memo("cont", id, () => Derived.containers(this.storeView(), id))];
  },
  // Related to… (RelatedTo, link notes): work related to projects and areas other than its parents
  pickRelated(id) {
    const homes = this.containersOf(id), cur = new Set(this.store.targets("RelatedTo", id));
    new MultiPickDialog(this, `${this.titleOf(id)} is related to\u2026`, this.containers(["Project", "Area"]).filter((h) => !homes.includes(h)), cur, async (picked) => {
      const transaction = new Transaction2(this, `Related to: ${this.titleOf(id)}`);
      for (const h of cur) if (!picked.has(h)) transaction.detach("RelatedTo", id, h);
      for (const h of picked) if (!cur.has(h)) transaction.attach("RelatedTo", id, h);
      await this.runOrShow(transaction);
    }).open();
  }
};

// src/interfaces/IProject.ts
var IProjectModel = {
  // ---------- lists of objects ----------
  // a scope that cannot be read is neither work nor personal: left out of the work views (a filter)
  isWorkProject(id) {
    return !this.store.broken.has(id) && !this.bad(id, "scope") && this.text(id, "scope") !== "personal";
  },
  areasOf(project) {
    return this.store.targets("ProjectInArea", project);
  },
  relatedAreasOf(project) {
    return this.store.targets("ProjectRelatedTo", project);
  }
};

// src/interfaces/IContainer.ts
var IContainerModel = {
  // ---------- containers and the archive (IContainer) ----------
  // Move contents to… (IContainer): each part's link to this container is replaced by a link to the target when the
  // relationship takes it; its other parents stay; a part already in the target just loses this link. Related links
  // are not moved. Action items that use the meeting's projects follow their meeting.
  moveContentsIn(transaction, id, target) {
    const tn = this.nameOf(target), moved = [];
    for (const [rn, r] of Object.entries(this.store.schema.relationships)) {
      if (r.kind !== "Composition" || r.storage.form !== "LinkNote" || !r.to.types.includes(this.nameOf(id))) continue;
      for (const x of this.store.sources(rn, id)) {
        if (!r.to.types.includes(tn)) continue;
        transaction.detach(rn, x, id);
        if (this.store.targets(rn, x).includes(target)) continue;
        if (rn === "TaskIn") {
          this.attachHome(transaction, x, target, moved.filter((m) => m.relationship === "TaskIn").length);
        } else transaction.attach(rn, x, target);
        moved.push({ relationship: rn, id: x });
      }
    }
    return moved;
  },
  async moveContentsTo(id, target) {
    const transaction = new Transaction2(this, `Move contents of ${this.titleOf(id)} to ${this.titleOf(target)}`);
    this.moveContentsIn(transaction, id, target);
    const r = await this.runOrShow(transaction);
    if (r?.ok) this.choiceNotice(`Moved the contents of ${this.titleOf(id)} to ${this.titleOf(target)}.`, [["Undo", () => this.undoLast()]], 8e3);
    return !!r?.ok;
  },
  pickContainerFor(id, title, then) {
    new PickPalette(this, this.containers(["Project", "Area"]).filter((c) => c !== id).map((c) => ({ label: this.titleOf(c), sub: TYPE_LABEL[this.nameOf(c)], id: c })), title, (it) => then(it.id)).open();
  },
  // what "Delete everything" deletes: the container, and every part whose parents are all being deleted (repeated
  // down the tree); parts with another parent only lose the link ("Same only home rule for everything")
  deleteSet(id) {
    const set = /* @__PURE__ */ new Set([id]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const x of [...set]) for (const y of this.partsOf(x)) if (!set.has(y) && this.parentsOf(y).every((p) => set.has(p))) {
        set.add(y);
        grew = true;
      }
    }
    return set;
  },
  // the IContainer delete dialog: Move its contents to… · Archive · Delete everything · Back
  async deleteContainer(id) {
    const name = this.titleOf(id), set = this.deleteSet(id), gone = [...set].filter((x) => x !== id), keep = this.partsOf(id).filter((x) => !set.has(x));
    const count = (ids) => {
      const by = {};
      for (const x of ids) {
        const n = TYPE_LABEL[this.nameOf(x)] || "note";
        by[n] = (by[n] || 0) + 1;
      }
      return Object.entries(by).map(([n, k]) => plural(k, n, n.endsWith("y") ? n.slice(0, -1) + "ies" : void 0)).join(", ");
    };
    const what = [gone.length && `It holds ${count(gone)} only here.`, keep.length && `${count(keep)} also in other places keep those.`].filter(Boolean).join(" ") || "It is empty.";
    const a = await ask(this, `Delete ${name}?`, what, [["move", "Move its contents to\u2026"], ["archive", "Archive", { cta: true }], ["delete", "Delete everything", { warning: true }], ["back", "Back", { cancel: true }]]);
    if (!a || a === "back") return;
    if (a === "archive") return this.archive(id);
    if (a === "move") {
      return this.pickContainerFor(id, `Move the contents of ${name} to\u2026`, async (target) => {
        const transaction2 = new Transaction2(this, `Delete ${name} (contents moved to ${this.titleOf(target)})`);
        this.moveContentsIn(transaction2, id, target);
        await this.finishContainerDelete(transaction2, id, true);
      });
    }
    const transaction = new Transaction2(this, `Delete ${name} and everything only in it`);
    for (const x of gone) {
      transaction.detachAllLinkNotes(x);
      transaction.trash(x);
      if (this.nameOf(x) === "Meeting") {
        for (const t of this.store.sources("TaskFromMeeting", x)) if (!set.has(t)) transaction.detach("TaskFromMeeting", t, x);
      }
    }
    await this.finishContainerDelete(transaction, id, false);
  },
  async finishContainerDelete(transaction, id, moved) {
    const name = this.titleOf(id);
    transaction.detachAllLinkNotes(id);
    transaction.trash(id);
    const r = await this.runOrShow(transaction);
    if (!r?.ok) return;
    await this.refreshTrash();
    this.choiceNotice(`Deleted ${name}${moved ? "; its contents were moved" : ""}.`, [["Undo", () => this.undoLast()]], 1e4);
  }
};

// src/interfaces/IKnowledge.ts
var IKnowledgeModel = {
  // ---------- lists of objects ----------
  // knowledge of a project or area: the items it is a parent of, and the items related to it (KnowledgeFor)
  knowledgeOf(host) {
    return { items: this.byTitle(this.store.sources("KnowledgeIn", host)), related: this.byTitle(this.store.sources("KnowledgeFor", host)) };
  },
  knowledgeAll(includeArchived = false) {
    return this.byTitle(KNOWLEDGE.flatMap((n) => this.ofName(n, includeArchived)));
  },
  // ---------- containers and the archive (IContainer) ----------
  // a knowledge item: the note only, never a file or page it points at
  async deleteSimple(id) {
    const name = this.titleOf(id), transaction = new Transaction2(this, `Delete ${TYPE_LABEL[this.nameOf(id)] || "note"}: ${name}`);
    transaction.detachAllLinkNotes(id);
    transaction.trash(id);
    const r = await this.runOrShow(transaction);
    if (!r?.ok) return;
    await this.refreshTrash();
    this.choiceNotice(`Deleted ${name}.`, [["Undo", () => this.undoLast()]], 1e4);
  },
  // ---------- knowledge (step 8) ----------
  // RelatedTo (step 9): pickRelated is in IWorkItemModel; knowledge "Related to…" (KnowledgeFor)
  pickKnowledgeFor(id) {
    const cur = new Set(this.store.targets("KnowledgeFor", id)), homes = this.ownParentsOf(id);
    new MultiPickDialog(this, `${this.titleOf(id)} is related to\u2026`, this.containers(["Project", "Area"]).filter((h) => !homes.includes(h)), cur, async (picked) => {
      const transaction = new Transaction2(this, `Knowledge related to: ${this.titleOf(id)}`);
      for (const h of cur) if (!picked.has(h)) transaction.detach("KnowledgeFor", id, h);
      for (const h of picked) if (!cur.has(h)) transaction.attach("KnowledgeFor", id, h);
      await this.runOrShow(transaction);
    }).open();
  }
};

// src/interfaces/IArchivable.ts
var IArchivableModel = {
  // ---------- containers and the archive (IContainer) ----------
  canOwnMark(id) {
    return this.store.schema.relationships.ArchivedIn.from.types.includes(this.nameOf(id)) && !this.isYou(id);
  }
};

// src/concepts/Archive.ts
var import_obsidian37 = require("obsidian");

// src/dialogs/ArchiveDialog.ts
var ArchiveDialog = class {
  constructor(plugin, root, kind) {
    this.plugin = plugin;
    this.root = root;
    this.kind = kind;
    this.extra = /* @__PURE__ */ new Set();
  }
  // archive: everything archived once the root and the ticked parts are
  going() {
    const plugin = this.plugin, set = /* @__PURE__ */ new Set([this.root, ...this.extra]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const x of [...set]) for (const y of plugin.partsOf(x)) if (!set.has(y) && !plugin.archived(y) && plugin.parentsOf(y).every((p) => set.has(p) || plugin.archived(p))) {
        set.add(y);
        grew = true;
      }
    }
    return set;
  }
  // restore: the archived things holding it, nearest with an own mark (its parents, theirs…)
  holders(id, seen = /* @__PURE__ */ new Set()) {
    const plugin = this.plugin, out = [];
    for (const p of plugin.parentsOf(id)) {
      if (seen.has(p)) continue;
      seen.add(p);
      if (plugin.ownMark(p)) out.push(p);
      else if (plugin.archived(p)) out.push(...this.holders(p, seen));
    }
    return [...new Set(out)];
  }
  // the parts under the root with their own mark (they stay archived on Restore unless ticked)
  markedParts() {
    const plugin = this.plugin, out = [], seen = /* @__PURE__ */ new Set([this.root]);
    const walk = (x) => {
      for (const y of plugin.partsOf(x)) {
        if (seen.has(y)) continue;
        seen.add(y);
        if (plugin.ownMark(y)) out.push(y);
        walk(y);
      }
    };
    walk(this.root);
    return out;
  }
  async open() {
    return this.kind === "archive" ? this.openArchive() : this.openRestore();
  }
  rowFor(box, id, depth, state, onTick) {
    const plugin = this.plugin, l = box.createEl("label", { cls: "pn-archrow" + (state.fixed ? " is-fixed" : "") });
    l.style.paddingLeft = `${depth * 1.2}em`;
    const cb = l.createEl("input", { type: "checkbox" });
    cb.checked = state.ticked;
    cb.disabled = !!state.fixed;
    cb.onchange = () => onTick(cb.checked);
    l.appendText(` ${plugin.titleOf(id)} `);
    l.createSpan({ cls: "pn-sub", text: plugin.typeLabelOf(id) + (state.note ? " \xB7 " + state.note : "") });
    return cb;
  }
  async openArchive() {
    const plugin = this.plugin, root = this.root, frag = createFragment(), intro = frag.createDiv({ cls: "pn-sub" }), box = frag.createDiv({ cls: "pn-archtree" });
    let allCb = null;
    const draw = () => {
      box.empty();
      const go = this.going(), optional = [];
      this.rowFor(box, root, 0, { ticked: true, fixed: true }, () => {
      });
      const seen = /* @__PURE__ */ new Set([root]);
      const walk = (x, depth) => {
        for (const y of plugin.byTitle(plugin.partsOf(x))) {
          if (seen.has(y) || !plugin.listed(y) || plugin.archived(y) && !go.has(y)) continue;
          seen.add(y);
          if (go.has(y) && !this.extra.has(y)) {
            this.rowFor(box, y, depth, { ticked: true, fixed: true, note: "goes with it" }, () => {
            });
            walk(y, depth + 1);
            continue;
          }
          const can = plugin.canOwnMark(y), others = plugin.parentsOf(y).filter((p) => !go.has(p) && !plugin.archived(p));
          if (can) optional.push(y);
          this.rowFor(box, y, depth, { ticked: this.extra.has(y), fixed: !can, note: `stays active: also in ${others.map((p) => plugin.titleOf(p)).join(", ")}` }, (on) => {
            if (on) this.extra.add(y);
            else this.extra.delete(y);
            draw();
          });
          if (this.extra.has(y)) walk(y, depth + 1);
        }
      };
      walk(root, 1);
      const n = go.size - 1;
      intro.setText(n ? `${plural(n, "thing")} under it go${n === 1 ? "es" : ""} to the archive with it. Links are kept; Restore brings them back.` : "Links are kept; Restore brings it back.");
      if (optional.length) {
        const al = box.createEl("label", { cls: "pn-archrow pn-archall" });
        allCb = al.createEl("input", { type: "checkbox" });
        allCb.checked = optional.every((x) => this.extra.has(x));
        al.appendText(" All (archive the ones in other places too)");
        allCb.onchange = () => {
          for (const x of optional) {
            if (allCb.checked) this.extra.add(x);
            else this.extra.delete(x);
          }
          draw();
        };
      }
    };
    draw();
    const a = await ask(plugin, `Archive ${plugin.titleOf(root)}?`, frag, [["go", "Archive", { cta: true }], ["back", "Back", { cancel: true }]]);
    if (a !== "go") return false;
    return plugin.applyArchive("archive", root, [root, ...this.extra]);
  }
  async openRestore() {
    const plugin = this.plugin, root = this.root, name = plugin.titleOf(root);
    if (!plugin.ownMark(root)) {
      const hs = this.holders(root), names = hs.map((h) => plugin.titleOf(h)).join(", ");
      const a2 = await ask(plugin, `Restore ${name}?`, `${name} is archived because ${hs.length === 1 ? names + " is" : names + " are"} archived. It cannot be restored on its own.`, [["also", `Restore ${names} too`, { cta: true }], ["back", "Back", { cancel: true }]]);
      if (a2 !== "also") return false;
      return plugin.applyArchive("restore", hs[0], hs);
    }
    const frag = createFragment(), parts = this.markedParts(), picked = /* @__PURE__ */ new Set();
    const stays = () => {
      const ps = plugin.parentsOf(root);
      return ps.length && ps.every((p) => plugin.archived(p)) ? this.holders(root) : [];
    };
    const st = stays();
    frag.createDiv({ cls: "pn-sub", text: "What is archived only through it comes back with it." + (st.length ? ` It stays archived because ${st.map((h) => plugin.titleOf(h)).join(", ")} ${st.length === 1 ? "is" : "are"} archived.` : "") });
    if (parts.length) {
      frag.createDiv({ cls: "pn-ngroup", text: "Archived on their own (they stay archived unless ticked)" });
      const box = frag.createDiv({ cls: "pn-archtree" });
      for (const x of parts) this.rowFor(box, x, 0, { ticked: false }, (on) => {
        if (on) picked.add(x);
        else picked.delete(x);
      });
    }
    const a = await ask(plugin, `Restore ${name}?`, frag, [["go", "Restore", { cta: true }], ...st.length ? [["also", `Restore ${st.map((h) => plugin.titleOf(h)).join(", ")} too`]] : [], ["back", "Back", { cancel: true }]]);
    if (a !== "go" && a !== "also") return false;
    return plugin.applyArchive("restore", root, [root, ...picked, ...a === "also" ? st : []]);
  }
};

// src/concepts/Archive.ts
var ArchiveModel = {
  // ---------- tasks ----------
  archived(id) {
    return this.store.memo("arch", id, () => Derived.archived(this.storeView(), id));
  },
  ownMark(id) {
    return Derived.ownMark(this.storeView(), id);
  },
  // what a list shows from where you are: things in the page's own state
  sameState(id, pageArch) {
    return this.archived(id) === !!pageArch;
  },
  // ---------- containers and the archive (IContainer) ----------
  // Archive and Restore: one tree dialog with tick boxes (ArchiveDialog); the boxes follow the rule
  archive(id) {
    if (this.archived(id)) {
      new import_obsidian37.Notice(`${this.titleOf(id)} is already archived.`);
      return;
    }
    new ArchiveDialog(this, id, "archive").open();
  },
  restore(id) {
    if (!this.archived(id)) {
      new import_obsidian37.Notice(`${this.titleOf(id)} is not archived.`);
      return;
    }
    new ArchiveDialog(this, id, "restore").open();
  },
  // marks: ids to mark (archive) or unmark (restore), one action, one Undo
  async applyArchive(kind, root, marks) {
    const transaction = new Transaction2(this, `${kind === "archive" ? "Archive" : "Restore"}: ${this.titleOf(root)}${marks.length > 1 ? ` (+${marks.length - 1})` : ""}`);
    for (const x of marks) {
      if (kind === "archive") transaction.attach("ArchivedIn", x, "Archive");
      else transaction.detach("ArchivedIn", x);
    }
    const r = await this.runOrShow(transaction);
    if (r?.ok) this.choiceNotice(kind === "archive" ? `Archived ${this.titleOf(root)}.` : `${this.titleOf(root)} is active again.`, [["Undo", () => this.undoLast()]], 8e3);
    return !!r?.ok;
  }
};

// src/concepts/Ordering.ts
var OrderingModel = {
  // ---------- tasks ----------
  // a task's place in a list: a subtask's `order` is on the task; a top-level task's is on its link to that project
  // or area (one per parent, TaskIn). An action item with no link of its own has no place (it sorts last)
  orderIn(t, owner) {
    if (!owner || this.isTask(owner)) return this.number(t, "order") ?? NaN;
    const e = this.store.outEdges("TaskIn", t).find((x) => x.to === owner);
    return e && typeof e.attributes?.order === "number" ? e.attributes.order : NaN;
  },
  hasOwnLink(t, owner) {
    return !owner || this.isTask(owner) || this.store.outEdges("TaskIn", t).some((x) => x.to === owner);
  },
  setOrderIn(transaction, t, owner, n) {
    if (this.isTask(owner)) transaction.set(t, "order", n);
    else if (transaction.linkNotes("TaskIn", t, owner).length) transaction.setLinkAttribute("TaskIn", t, owner, "order", n);
  },
  sortList(ids, ordered, owner) {
    const c = (id) => textKey(this.store.frontMatter(id)?.created) || LAST, o = (id) => {
      const n = this.orderIn(id, owner);
      return Number.isFinite(n) && n > 0 ? n : 1e9;
    };
    return [...ids].sort((a, b) => (ordered ? o(a) - o(b) : 0) || c(a).localeCompare(c(b)) || this.titleOf(a).localeCompare(this.titleOf(b)) || a.localeCompare(b));
  },
  // Home's sections (13 Dec 2026): overdue, due today, in progress before no status, due date (none last), the lowest
  // In order number among its ordered projects (none last), title, ID. Held up: blocked before waiting first
  sortHome(ids, heldUp) {
    const now = today(), key = (t) => {
      const due = this.text(t, "due"), orders = this.containersOf(t).filter((h) => this.isOrdered(h)).map((h) => this.orderIn(t, h)).filter((n) => Number.isFinite(n) && n > 0);
      return { held: heldUp && this.heldUpAs(t) === "waiting" ? 1 : 0, when: !due ? 2 : due < now ? 0 : due === now ? 1 : 2, going: this.text(t, "status") === "in progress" ? 0 : 1, due: due || LAST, order: orders.length ? Math.min(...orders) : 1e9, title: this.titleOf(t) };
    };
    const keys = new Map(ids.map((t) => [t, key(t)]));
    return [...ids].sort((a, b) => {
      const x = keys.get(a), y = keys.get(b);
      return x.held - y.held || x.when - y.when || x.going - y.going || x.due.localeCompare(y.due) || x.order - y.order || x.title.localeCompare(y.title) || a.localeCompare(b);
    });
  },
  isOrdered(id) {
    return this.store.frontMatter(id)?.ordered === true;
  },
  // ---------- done, status, order ----------
  // In order on / off, on a task (its subtasks) or a project or area (its top-level tasks)
  async setOrdered(owner, on) {
    const list = this.isTask(owner) ? this.children(owner) : this.topTasksOf(owner);
    const transaction = new Transaction2(this, `In order ${on ? "on" : "off"}: ${this.titleOf(owner)}`);
    transaction.set(owner, "ordered", on ? true : void 0);
    list.forEach((k, i) => this.setOrderIn(transaction, k, owner, on ? i + 1 : void 0));
    const r = await this.runOrShow(transaction);
    if (r?.ok && !on) this.choiceNotice(`In order is off: ${plural(list.length, "number")} removed.`, [["Undo", () => this.undoLast()]], 8e3);
  },
  // numbers a list 1…n in the owner (tasks with no link of their own to it are skipped)
  renumberIn(transaction, list, owner) {
    let n = 0;
    for (const k of list) {
      if (!this.hasOwnLink(k, owner) && !transaction.linkNotes("TaskIn", k, owner).length) continue;
      n++;
      if (this.orderIn(k, owner) !== n || transaction.changes.get(k)) this.setOrderIn(transaction, k, owner, n);
    }
  },
  nextOrderIn(owner) {
    if (!owner || !this.isOrdered(owner)) return null;
    const list = this.isTask(owner) ? this.children(owner) : this.topTasksOf(owner);
    return Math.max(list.length, ...list.map((x) => this.orderIn(x, owner) || 0)) + 1;
  },
  async moveInOrder(id, delta, via) {
    const { owner, list } = this.siblingsOf(id, via);
    if (!owner || !this.isOrdered(owner)) return;
    const i = list.indexOf(id), j = i + delta;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    const transaction = new Transaction2(this, `Reorder: ${this.titleOf(id)}`);
    this.renumberIn(transaction, list, owner);
    await this.runOrShow(transaction);
  }
};

// src/concepts/You.ts
var YouModel = {
  // ---------- property values (step 4c): typed readers. A value of the wrong type cannot be read: null, like not set ----------
  you() {
    const y = this.settings.you;
    return y && this.store.exists(y) ? y : null;
  },
  isYou(id) {
    return !!id && id === this.settings.you;
  }
};

// src/concepts/transactions/Transactions.ts
var import_obsidian38 = require("obsidian");
var nameOfPath = (path) => path.split("/").pop().replace(/\.(md|pnote)$/, "");
var movedText = (moved) => moved.length ? `${moved.length === 1 ? nameOfPath(moved[0]) : plural(moved.length, "note")} could not be moved to the system trash and ${moved.length === 1 ? "is" : "are"} now in ${NOT_REMOVED}/.` : "";
var putBackText = (rb) => {
  const moved = movedText(rb.moved);
  return `${rb.conflicts.length ? `Could not put back: ${rb.conflicts.join(", ")}.` : moved ? "" : "Nothing was changed."}${moved ? (rb.conflicts.length ? " " : "") + moved : ""}`;
};
var TransactionsModel = {
  // ---------- running transactions ----------
  // the result when it is done (or the user chose Back); a refusal is thrown as Refused, a failure shown and thrown
  // (marked rolledBack), as the callers expect
  async run(transaction) {
    const r = await this.transactions.run(transaction);
    if (r.ok || r.why === "back") return r;
    if (r.why === "refused") throw new Refused(r.problems);
    const error = r.why === "failed" ? r.error : r.why;
    if (r.why === "failed") new import_obsidian38.Notice(`Not done: ${transaction.title}. ${error}. ${putBackText(r.rollback)}`, 1e4);
    throw Object.assign(new Error(error), { rolledBack: true });
  },
  // run, and show a refusal as a notice (actions not started from a form)
  async runOrShow(transaction) {
    try {
      return await this.run(transaction);
    } catch (e) {
      if (e instanceof Refused) {
        new import_obsidian38.Notice(`Not done: ${e.problems.map((p) => p.message).join(" ")}`, 1e4);
        this.note("refused", e.problems);
        return null;
      }
      if (!e.rolledBack) {
        console.error(e);
        new import_obsidian38.Notice(`Not done: ${e.message}`);
      }
      return null;
    }
  },
  // the progress notice of a big action ("n of N notes"); done null closes it
  showProgress(title, done, total) {
    if (done === null) {
      this._progress?.hide();
      this._progress = null;
      return;
    }
    const text = `${title}: ${done.toLocaleString()} of ${total.toLocaleString()} notes`;
    if (!this._progress) this._progress = new import_obsidian38.Notice(text, 0);
    else this._progress.setMessage(text);
  }
};

// src/concepts/Undo.ts
var import_obsidian39 = require("obsidian");
var UndoModel = {
  // ---------- Undo / Redo (step 4) ----------
  async undoLast() {
    const n = this.transactions.lastUndoable();
    if (n === null) {
      new import_obsidian39.Notice("Nothing to undo.");
      return false;
    }
    return this.showUndone(await this.transactions.undo(n));
  },
  async redoLast() {
    const n = this.transactions.lastRedoable();
    if (n === null) {
      new import_obsidian39.Notice("Nothing to redo.");
      return false;
    }
    return this.showUndone(await this.transactions.undo(n));
  },
  async undoEntryById(hid) {
    return this.showUndone(await this.transactions.undo(Number(hid)));
  },
  async showUndone(r) {
    if (r.ok) {
      if (r.entry) new import_obsidian39.Notice(r.entry.kind === "undo" ? `Redone: ${r.entry.title.replace(/^Undo: /, "")}` : `Undone: ${r.entry.title}`);
      await this.refreshTrash();
      return true;
    }
    const verb = "entry" in r && r.entry?.kind === "undo" ? "redo" : "undo";
    if (r.why === "nothing") new import_obsidian39.Notice(`Nothing to ${verb}.`);
    else if (r.why === "changed") new import_obsidian39.Notice(`Can't ${verb} "${r.title}": ${r.what} has changed since.`, 8e3);
    else if (r.why === "typed") new import_obsidian39.Notice(`Can't ${verb} "${r.title}": ${r.what} has typing not saved to the notebook yet in ${r.pieces.map((p) => p.replace(/^§/, "")).join(", ")}. Close its tab to save it, then try again.`, 8e3);
    else if (r.why === "failed") new import_obsidian39.Notice(r.trashFailed ? `Can't ${verb} "${r.title}": ${r.error}. ${putBackText(r.rollback)}` : `Undo failed: ${r.error}${r.rollback.conflicts.length ? "" : " Nothing was changed."}`, 8e3);
    else if (r.why === "refused") new import_obsidian39.Notice(`Can't ${verb}: ${r.problems.map((p) => p.message).join(" ")}`, 8e3);
    return false;
  }
};

// src/rules/Rule.ts
var Rule = class {
  constructor(id, def) {
    this.id = id;
    this.type = def.type;
    this.definition = def;
  }
};
var Constraint = class extends Rule {
  // checked on what the transaction changes; returns problems [{ id, message }]
  check(v, transaction, ctx) {
    return [];
  }
};
var Expectation = class extends Rule {
  constructor() {
    super(...arguments);
    // does it fail now?
    this.label = "";
  }
  applies(v, id) {
    return false;
  }
  // is this object one the expectation is about?
  fails(v, id) {
    return false;
  }
  // the Warnings section
  aboutToBreak(v, ids) {
    return "";
  }
  // asked by the forms themselves, not by the generic dialog
};

// src/rules/constraints/C-has-title.ts
var HasTitle = class extends Constraint {
  check(v, transaction, ctx) {
    return ctx.objects.filter((id) => v.exists(id) && v.nameOf(id) && !transaction.store.broken.has(id) && !(typeof v.frontMatter(id)?.title === "string" ? v.frontMatter(id).title.trim() : !isBlank(v.frontMatter(id)?.title))).map((id) => ({ id, message: `A title is needed (${TYPE_LABEL[v.nameOf(id) ?? ""] || "note"} ${id}).` }));
  }
};

// src/rules/constraints/C-unique-id.ts
var UniqueId = class extends Constraint {
  check(v, transaction) {
    return [...transaction.changes.values()].filter((c) => c.kind === "create" && (transaction.store.exists(c.id) || transaction.store.duplicateIds.has(c.id))).map((c) => ({ id: c.id, message: `Two notes have the ID ${c.id}.` }));
  }
};

// src/rules/constraints/C-target-type.ts
var TargetType = class extends Constraint {
  check(v, transaction, ctx) {
    const out = [];
    for (const e of ctx.newEdges) {
      const r = v.schema.relationships[e.relationship];
      if (!e.to) {
        out.push({ id: e.from, missing: "text:" + e.text, message: `${v.title(e.from)}: \u201C${e.text}\u201D cannot be found.` });
        continue;
      }
      const n = v.nameOf(e.to) || (v.schema.isSingleton(e.to) ? e.to : null);
      if (!v.exists(e.to) && !v.schema.isSingleton(e.to)) out.push({ id: e.from, missing: e.to, message: `${v.title(e.from)}: ${v.title(e.to)} cannot be found.` });
      else if (!n || !r.to.types.includes(n)) {
        const ok = r.to.types.filter((t) => BUILT.includes(t) || v.schema.isSingleton(t)).map((t) => TYPE_LABEL[t] || t), an = (w) => (/^[aeiou]/.test(w) ? "an " : "a ") + w;
        out.push({ id: e.from, message: `${v.title(e.to)} is not ${ok.map(an).join(" or ")}.` });
      }
    }
    return out;
  }
};

// src/rules/constraints/C-link-ends-exist.ts
var LinkEndsExist = class extends Constraint {
  check(v, transaction, ctx) {
    return ctx.newEdges.filter((e) => !!e.via && (!v.exists(e.from) || !e.to || !v.exists(e.to))).map((e) => ({ id: e.via, missing: !v.exists(e.from) ? e.from : e.to || "text:" + e.text, message: `A ${e.relationship} link points at ${!v.exists(e.from) ? v.title(e.from) : e.to ? v.title(e.to) : e.text}, which cannot be found.` }));
  }
};

// src/rules/constraints/C-how-many.ts
var HowMany = class extends Constraint {
  check(v, transaction, ctx) {
    const out = [];
    for (const e of ctx.newEdges) {
      const r = v.schema.relationships[e.relationship];
      if (r.how_many === "OneToOne" && e.to && v.incoming(e.relationship, e.to).length > 1) out.push({ id: e.from, message: `${v.title(e.to)} is already ${e.relationship === "NextAction" ? "the next action of another project" : "linked once"}.` });
    }
    for (const id of ctx.objects) {
      const n = v.nameOf(id);
      for (const [rn, r] of entriesOf(v.schema.relationships)) if (r.storage.form === "LinkNote" && r.from.many !== "0..n" && !!n && r.from.types.includes(n) && v.outgoing(rn, id).length > 1) out.push({ id, message: `${v.title(id)} has more than one ${r.from.name}.` });
    }
    return out;
  }
};

// src/rules/constraints/C-composition-one-whole.ts
var CompositionOneWhole = class extends Constraint {
  // a part's parents come from one Composition relationship at a time (several parents through it are fine)
  check(v, transaction, ctx) {
    const out = [];
    for (const id of ctx.objects) {
      if (!v.exists(id)) continue;
      const n = v.nameOf(id);
      const wholes = entriesOf(v.schema.relationships).filter(([rn, r]) => r.kind === "Composition" && r.storage.form !== "ObsidianIndex" && !!n && r.from.types.includes(n) && v.outgoing(rn, id).length);
      if (wholes.length > 1) out.push({ id, message: wholes.some(([rn]) => rn === "SubtaskOf") ? `${v.title(id)} is a subtask and also has its own project or area.` : `${v.title(id)} is part of two kinds of whole.` });
    }
    return out;
  }
};

// src/rules/constraints/C-subtask-no-home.ts
var SubtaskNoHome = class extends Constraint {
  check() {
    return [];
  }
};

// src/rules/constraints/C-no-cycles.ts
var NoCycles = class extends Constraint {
  check(v, transaction, ctx) {
    const out = [];
    const rels = entriesOf(v.schema.relationships).filter(([, r]) => (r.kind === "Composition" || r.kind === "Aggregation") && r.from.types.some((t) => r.to.types.includes(t)));
    for (const id of ctx.objects) for (const [rn] of rels) {
      const chain = [id], seen = /* @__PURE__ */ new Set([id]);
      let cur = id;
      for (; ; ) {
        const t = v.target(rn, cur);
        if (!t) break;
        if (t === id) {
          out.push({ id, message: `Circular relationships are not allowed (${[...chain, id].map((x) => v.title(x)).join(" \u2192 ")}).` });
          break;
        }
        if (seen.has(t)) break;
        seen.add(t);
        chain.push(t);
        cur = t;
      }
    }
    return out;
  }
};

// src/rules/constraints/C-subtask-one-owner.ts
var SubtaskOneOwner = class extends Constraint {
  check(v, transaction, ctx) {
    return ctx.objects.filter((id) => v.exists(id) && v.nameOf(id) === "Task" && v.target("SubtaskOf", id) && v.outgoing("TaskOwner", id).length > 1).map((id) => ({ id, message: `A subtask can have one owner (${v.title(id)}).` }));
  }
};

// src/rules/constraints/C-you-not-deleted.ts
var YouNotDeleted = class extends Constraint {
  check(v, transaction) {
    const y = transaction.plugin.settings.you;
    return y && transaction.changes.get(y)?.kind === "trash" ? [{ id: y, message: "You cannot be deleted." }] : [];
  }
};

// src/rules/constraints/C-archived-read-only.ts
var ArchivedReadOnly = class extends Constraint {
  check(v, transaction) {
    const out = [], store = transaction.store, base = new StoreView(store);
    for (const c of transaction.changes.values()) {
      if (c.link || c.kind !== "modify" || c.maintenance) continue;
      const n = store.nameOf(c.id);
      if (!n || !Derived.archived(base, c.id)) continue;
      const free = /* @__PURE__ */ new Set();
      for (const r of store.schema.pointersOf.get(n) || []) {
        free.add(r.storage.property);
        for (const la of r.link_attributes) free.add(la.name);
      }
      const before = store.writeBase(c.id) || {}, after = transaction.post(c.id) || {};
      const content = [.../* @__PURE__ */ new Set([...Object.keys(before), ...Object.keys(after)])].some((k) => !free.has(k) && JSON.stringify(before[k]) !== JSON.stringify(after[k]));
      if (content || c.bodyOps.length) out.push({ id: c.id, message: `${v.title(c.id)} is archived. Restore it to change it.` });
    }
    return out;
  }
};

// src/rules/constraints/C-next-action-in-project.ts
var NextActionInProject = class extends Constraint {
  check(v, transaction) {
    const out = [];
    for (const e of transaction.store.allEdges("NextAction").concat(transaction.view().added.get("NextAction") || [])) {
      if (!v.exists(e.from) || !e.to) continue;
      const t = v.target("NextAction", e.from);
      if (t !== e.to) continue;
      if (!v.exists(t) || Derived.done(v, t) || !Derived.containers(v, t).includes(e.from)) out.push({ id: e.from, message: `${v.title(t)} is not an open task in ${v.title(e.from)}, so it cannot be its next action.` });
    }
    return out;
  }
};

// src/rules/constraints/C-meeting-record-locked.ts
var MeetingRecordLocked = class extends Constraint {
  check(v, transaction, ctx) {
    const out = [], bad = (m) => transaction.store.broken.has(m) || !typeFits("date", v.frontMatter(m)?.date), locked = (m) => {
      if (bad(m)) return true;
      const d = v.frontMatter(m)?.date;
      return typeof d === "string" && d > today();
    };
    const msg = (m) => bad(m) ? `${v.title(m)} has a property error in its date, so whether its record is open cannot be told. Fix the date first (Warnings, Property errors).` : `${v.title(m)} is on ${moment(String(v.frontMatter(m)?.date)).format("ddd D MMM YYYY")}: its record opens on the day. Held early? Change its date.`;
    for (const e of ctx.newEdges) {
      if (e.relationship === "TaskFromMeeting" && e.to && locked(e.to)) out.push({ id: e.to, message: msg(e.to) });
      if (e.relationship === "Attendance" && locked(e.from) && ["absent", "extra"].includes(String(e.attributes?.status))) out.push({ id: e.from, message: msg(e.from) });
    }
    for (const c of transaction.changes.values()) if (c.link && c.kind === "modify") {
      const fm = v.frontMatter(c.id);
      if (fm?.rel === "Attendance" && ["absent", "extra"].includes(String(fm.status))) {
        const m = transaction.store.resolve(fm.from)?.to;
        if (m && locked(m)) out.push({ id: m, message: msg(m) });
      }
    }
    return out;
  }
};

// src/rules/constraints/C-property-type.ts
var PropertyHoldsType = class extends Constraint {
  check(v, transaction) {
    const out = [], store = transaction.store, said = (k, val, t) => `\`${k}\` would be written as ${readAs(val)}, but it must be ${EXPECTED[t] || t}.`;
    for (const c of transaction.changes.values()) {
      if (c.kind === "create") {
        for (const [k, t] of store.propTypesFor(c.frontMatter, store.schema.nameOfType(c.frontMatter.type))) if (!typeFits(t, c.frontMatter[k])) out.push({ id: c.id, message: `${v.title(c.id)}: ${said(k, c.frontMatter[k], t)}` });
        continue;
      }
      if (store.broken.has(c.id)) {
        const b = store.broken.get(c.id);
        out.push({ id: c.id, message: `${v.title(c.id)} has a property error: its properties can't be read${b.line ? ` (line ${b.line})` : ""}, so it can't be changed. Fix it first (Warnings, Property errors).` });
        continue;
      }
      if (c.kind !== "modify") continue;
      const pre = store.writeBase(c.id) || {}, post = transaction.post(c.id) || {};
      for (const [k, t] of store.propTypes(c.id)) {
        if (JSON.stringify(pre[k]) === JSON.stringify(post[k])) continue;
        if (!typeFits(t, pre[k]) && !transaction.options.convert) out.push({ id: c.id, message: `${v.title(c.id)} has a property error: \`${k}\` was read as ${readAs(pre[k])} (${shownValue(pre[k])}), so it is not changed. Fix it first (Warnings, Property errors).` });
        else if (!typeFits(t, post[k])) out.push({ id: c.id, message: `${v.title(c.id)}: ${said(k, post[k], t)}` });
      }
    }
    return out;
  }
};

// src/rules/constraints/C-area-top-level.ts
var AreaTopLevel = class extends Constraint {
};

// src/rules/constraints/C-project-not-in-project.ts
var ProjectNotInProject = class extends Constraint {
};

// src/rules/constraints/C-one-type-per-property.ts
var OneTypePerProperty = class extends Constraint {
};

// src/rules/constraints.ts
var CONSTRAINTS = {
  "C-has-title": HasTitle,
  "C-unique-id": UniqueId,
  "C-target-type": TargetType,
  "C-link-ends-exist": LinkEndsExist,
  "C-how-many": HowMany,
  "C-composition-one-whole": CompositionOneWhole,
  "C-subtask-no-home": SubtaskNoHome,
  "C-no-cycles": NoCycles,
  "C-subtask-one-owner": SubtaskOneOwner,
  "C-you-not-deleted": YouNotDeleted,
  "C-archived-read-only": ArchivedReadOnly,
  "C-next-action-in-project": NextActionInProject,
  "C-meeting-record-locked": MeetingRecordLocked,
  "C-property-type": PropertyHoldsType,
  "C-area-top-level": AreaTopLevel,
  "C-project-not-in-project": ProjectNotInProject,
  "C-one-type-per-property": OneTypePerProperty
};

// src/rules/expectations/hanging.ts
var hangingRule = (label, applies, what) => class extends Expectation {
  constructor() {
    super(...arguments);
    this.label = label;
    this.askOnCreate = false;
  }
  applies(v, id) {
    return applies(v, id);
  }
  fails(v, id) {
    return !Derived.parents(v, id).length;
  }
  aboutToBreak(v, ids) {
    return ids.length === 1 ? `${v.title(ids[0])} will have no ${what}. It will be listed in Warnings.` : `${ids.length} items will have no ${what}. They will be listed in Warnings.`;
  }
};
var isType = (n) => (v, id) => v.nameOf(id) === n;

// src/rules/expectations/E-task-has-home.ts
var TaskHasHome = hangingRule("Tasks with no project or area", (v, id) => v.nameOf(id) === "Task" && !v.target("SubtaskOf", id), "project or area");

// src/rules/expectations/E-project-in-area.ts
var ProjectInArea = hangingRule("Projects with no area", (v, id) => v.schema.implements(v.nameOf(id), "IProject"), "area");

// src/rules/expectations/E-knowledge-has-home.ts
var KnowledgeHasHome = hangingRule("Knowledge with no project or area", (v, id) => v.schema.implements(v.nameOf(id), "IKnowledge"), "project or area");

// src/rules/expectations/E-meeting-has-home.ts
var MeetingHasHome = hangingRule("Meetings with no project or area", isType("Meeting"), "project or area");

// src/rules/expectations/E-series-has-home.ts
var SeriesHasHome = hangingRule("Series with no project or area", isType("RecurringMeeting"), "project or area");

// src/rules/expectations/E-issue-has-home.ts
var IssueHasHome = hangingRule("Issues with no project or area", isType("Issue"), "project or area");

// src/rules/expectations/E-requirement-has-home.ts
var RequirementHasHome = hangingRule("Requirements with no project or area", isType("Requirement"), "project or area");

// src/rules/expectations/E-task-has-owner.ts
var TaskHasOwner = class extends Expectation {
  constructor() {
    super(...arguments);
    this.label = "Tasks with no owner";
  }
  applies(v, id) {
    return v.nameOf(id) === "Task" && !Derived.done(v, id);
  }
  fails(v, id) {
    return !Derived.owners(v, id).length;
  }
  aboutToBreak(v, ids) {
    return ids.length === 1 ? `${v.title(ids[0])} has no owner. It will be listed under "Tasks with no owner".` : `${ids.length} tasks will have no owner. They will be listed under "Tasks with no owner".`;
  }
};

// src/rules/expectations/E-unique-title.ts
var UniqueTitle = class extends Expectation {
  constructor() {
    super(...arguments);
    this.label = "Repeated titles";
    // the forms' "same title" warning is this event; saving = Continue
    this.askInForms = true;
  }
  applies(v, id) {
    const n = v.nameOf(id);
    return !!n && (this.definition.objects || []).includes(n);
  }
  fails(v, id) {
    const t = v.frontMatter(id)?.title;
    return typeof t === "string" && (this.plugin.titleGroups().get(`${v.nameOf(id)}|${normalizeText(t)}`) || []).length > 1;
  }
  aboutToBreak() {
    return "";
  }
};

// src/rules/expectations.ts
var EXPECTATIONS = {
  "E-task-has-home": TaskHasHome,
  "E-project-in-area": ProjectInArea,
  "E-knowledge-has-home": KnowledgeHasHome,
  "E-meeting-has-home": MeetingHasHome,
  "E-series-has-home": SeriesHasHome,
  "E-issue-has-home": IssueHasHome,
  "E-requirement-has-home": RequirementHasHome,
  "E-task-has-owner": TaskHasOwner,
  "E-unique-title": UniqueTitle
};

// src/rules/Rules.ts
var Rules = class {
  // rule ID -> object IDs
  constructor(plugin, schema) {
    this.list = [];
    this.exceptions = {};
    this.plugin = plugin;
    for (const [id, def] of entriesOf(schema.rules)) {
      const C = (def.type === "Constraint" ? CONSTRAINTS : EXPECTATIONS)[id];
      if (!C) {
        console.warn("PN: no code for rule", id);
        continue;
      }
      const r = new C(id, def);
      r.plugin = plugin;
      this.list.push(r);
    }
  }
  get constraintsList() {
    return this.list.filter((r) => r.type === "Constraint");
  }
  get expectationsList() {
    return this.list.filter((r) => r.type === "Expectation");
  }
  byId(id) {
    return this.list.find((r) => r.id === id);
  }
  muted(id) {
    if (HANGING[id] && this.plugin.settings.hangingOff) return true;
    return (this.plugin.settings.muted || []).includes(id);
  }
  // ---------- exceptions (.project-notebook/exceptions.json) ----------
  async loadExceptions() {
    try {
      this.exceptions = JSON.parse(await this.plugin.app.vault.adapter.read(`${STATE_DIR}/exceptions.json`));
    } catch {
      this.exceptions = {};
    }
  }
  saveExceptions() {
    return this.plugin.writeState("exceptions.json", this.exceptions);
  }
  isException(rule, id) {
    return (this.exceptions[rule] || []).includes(id);
  }
  addException(rule, id) {
    const l = this.exceptions[rule] || (this.exceptions[rule] = []);
    if (!l.includes(id)) {
      l.push(id);
      this.saveExceptions();
    }
  }
  clearException(rule, id) {
    const l = this.exceptions[rule];
    if (!l) return;
    const i = l.indexOf(id);
    if (i >= 0) {
      l.splice(i, 1);
      if (!l.length) delete this.exceptions[rule];
      this.saveExceptions();
    }
  }
  // satisfied again: the exception clears by itself when the check passes (run after changes, debounced)
  sweep() {
    const v = new StoreView(this.plugin.store);
    let changed = false;
    for (const [rule, ids] of Object.entries(this.exceptions)) {
      const r = this.byId(rule);
      if (!r || !(r instanceof Expectation)) continue;
      const keep = ids.filter((id) => !v.exists(id) || v.hasError(id) || r.applies(v, id) && r.fails(v, id));
      if (keep.length !== ids.length) {
        changed = true;
        if (keep.length) this.exceptions[rule] = keep;
        else delete this.exceptions[rule];
        this.plugin.note("exception-cleared", { rule, n: ids.length - keep.length });
      }
    }
    if (changed) this.saveExceptions();
  }
  // ---------- inside a transaction ----------
  // relationship hooks that add steps to the same transaction (NextAction: cleared when its task is finished, moved
  // out or deleted; "no prompt and no change to the order")
  beforeCommit(transaction) {
    this.relationshipHooks(transaction);
    return Promise.resolve();
  }
  // the same hooks, synchronous (round 3, phase 4, decision 7: a commit of an open note's pieces runs them too, so
  // every note the commit affects is written in its one SQLite transaction)
  relationshipHooks(transaction) {
    const v = transaction.view();
    for (const e of transaction.store.allEdges("NextAction")) {
      if (!v.exists(e.from) || !e.to || v.target("NextAction", e.from) !== e.to) continue;
      if (!v.exists(e.to) || Derived.done(v, e.to) || !Derived.containers(v, e.to).includes(e.from)) {
        transaction.set(e.from, "next_action", void 0);
        transaction.notes.push(`next action of ${v.title(e.from)} cleared`);
      }
    }
  }
  context(v, transaction) {
    const objects = /* @__PURE__ */ new Set(), newEdges = [];
    for (const c of transaction.changes.values()) {
      if (c.link) {
        const fm = c.kind === "trash" ? transaction.store.frontMatter(c.id) : v.frontMatter(c.id);
        for (const k of ["from", "to"]) {
          const t = transaction.store.resolve(fm?.[k])?.to;
          if (t) objects.add(t);
        }
      } else objects.add(c.id);
      if (c.kind === "trash" && !c.link) for (const rn of keysOf(transaction.store.schema.relationships)) for (const e of transaction.store.incoming.get(rn)?.get(c.id) || []) objects.add(e.from);
    }
    for (const [rel, edges] of v.added) for (const e of edges) {
      const base = transaction.store.contrib.get(e.via || e.from) || [];
      if (!base.some((b) => b.relationship === e.relationship && b.from === e.from && b.to === e.to && JSON.stringify(b.attributes) === JSON.stringify(e.attributes))) newEdges.push(e);
    }
    return { objects: [...objects], newEdges };
  }
  constraints(v, transaction) {
    const ctx = this.context(v, transaction), out = [];
    for (const r of this.constraintsList) {
      try {
        for (const p of r.check(v, transaction, ctx)) out.push({ rule: r.id, ...p });
      } catch (e) {
        console.error("PN rule", r.id, e);
      }
    }
    const seen = /* @__PURE__ */ new Set();
    return out.filter((p) => {
      const k = p.rule + p.message;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }
  // expectations about to break: asked only when the transaction says so (forms); merged by count per expectation
  async expectations(v, transaction) {
    if (!transaction.options.ask) return true;
    const ctx = this.context(v, transaction), base = new StoreView(transaction.store);
    for (const r of this.expectationsList) {
      if (this.muted(r.id) || r.askInForms) continue;
      const handled = transaction.handled.get(r.id) || /* @__PURE__ */ new Set();
      const hits = ctx.objects.filter((id) => {
        if (!v.exists(id) || v.hasError(id) || handled.has(id) || this.isException(r.id, id) || !r.applies(v, id) || !r.fails(v, id)) return false;
        const created = transaction.changes.get(id)?.kind === "create";
        if (created && r.askOnCreate === false) return false;
        return created || !(base.exists(id) && r.applies(base, id) && r.fails(base, id));
      });
      if (!hits.length) continue;
      const a = await ask(this.plugin, "Are you sure?", r.aboutToBreak(v, hits), [["go", "Continue", { cta: true }], ["mute", "Continue, and don't ask again"], ["back", "Back", { cancel: true }]]);
      if (!a || a === "back") return false;
      if (a === "mute") {
        this.plugin.settings.muted = [.../* @__PURE__ */ new Set([...this.plugin.settings.muted || [], r.id])];
        await this.plugin.save();
      } else for (const id of hits) transaction.exceptions.push([r.id, id]);
    }
    return true;
  }
  // ---------- Warnings: rows failing each expectation, not exceptions, not muted, never archived ----------
  warnings() {
    return this.plugin.store.memo("warnings", "", () => {
      const v = new StoreView(this.plugin.store), out = [];
      for (const r of this.expectationsList) {
        if (this.muted(r.id)) continue;
        const ids = [];
        for (const id of this.plugin.store.ids()) if (!v.hasError(id) && r.applies(v, id) && r.fails(v, id) && !this.isException(r.id, id) && !Derived.archived(v, id)) ids.push(id);
        out.push({ rule: r.id, label: r.label, ids });
      }
      return out;
    });
  }
  warningsCount() {
    return this.warnings().reduce((a, s) => a + s.ids.length, 0) + this.propertyErrors().length + this.plugin.workingCopies.blocked().filter((e) => !this.plugin.store.hasError(e.id)).length;
  }
  // a blocked working copy with a property error is counted once
  // ---------- Errors: Constraints found broken in the vault, shown live, never dismissed (step 4c: property errors) ----------
  propertyErrors() {
    return this.plugin.store.memo("propertyErrors", "", () => {
      const out = [];
      for (const id of this.plugin.store.ids()) if (this.plugin.store.hasError(id)) out.push(id);
      return out;
    });
  }
};

// src/schema/Schema.ts
var SCHEMA_VERSION = 1;
var isRecord = (v) => !!v && typeof v === "object" && !Array.isArray(v);
var Schema = class {
  constructor(raw) {
    this.byType = /* @__PURE__ */ new Map();
    this.pointersOf = /* @__PURE__ */ new Map();
    // object name -> its pointer relationships
    this.linkRels = /* @__PURE__ */ new Map();
    this.raw = raw;
    this.objects = raw.objects;
    this.relationships = raw.relationships;
    this.rules = raw.rules;
    for (const [n, o] of entriesOf(this.objects)) this.byType.set(o.type, n);
    this.prefixes = Object.values(this.objects).map((o) => o.prefix).concat([raw.link_notes.id_prefix]);
    const alt = [...new Set(this.prefixes.map((p) => p.replace(/-$/, "")))].sort((a, b) => b.length - a.length).join("|");
    this.idRe = new RegExp(`^(${alt})-\\d{8}-\\d{6}-[a-z0-9]{3}$`);
    for (const [rn, r] of entriesOf(this.relationships)) {
      r.name = rn;
      if (r.storage.form === "Pointer") for (const t of r.from.types) {
        const l = this.pointersOf.get(t) || [];
        l.push(r);
        this.pointersOf.set(t, l);
      }
      if (r.storage.form === "LinkNote") this.linkRels.set(rn, r);
    }
    this.linkNotes = raw.link_notes;
    this.singletons = raw.singletons;
  }
  static check(raw) {
    const bad = [];
    if (!isRecord(raw)) return ["not a JSON object"];
    if (raw.schema_version !== SCHEMA_VERSION) bad.push(`schema_version is ${String(raw.schema_version)}, this plugin reads ${SCHEMA_VERSION}`);
    for (const k of ["objects", "relationships", "rules", "link_notes", "singletons", "properties"]) if (!isRecord(raw[k])) bad.push(`"${k}" is missing`);
    if (bad.length) return bad;
    const objects = raw.objects, rels = raw.relationships, rules = raw.rules;
    const names = /* @__PURE__ */ new Set([...Object.keys(objects), ...Object.keys(raw.singletons)]);
    for (const [n, o] of Object.entries(objects)) {
      if (!isRecord(o) || !o.type || !o.prefix || !o.folder) bad.push(`object ${n} lacks type, prefix or folder`);
      if (!isRecord(o) || !Array.isArray(o.attributes)) bad.push(`object ${n} has no attribute list`);
    }
    for (const b of BUILT) if (!objects[b]) bad.push(`object ${b} (built here) is missing`);
    for (const [n, r] of Object.entries(rels)) {
      if (!isRecord(r)) {
        bad.push(`relationship ${n} is not an object`);
        continue;
      }
      for (const side of ["from", "to"]) {
        const e = r[side];
        if (!isRecord(e) || !e.name || !Array.isArray(e.types)) {
          bad.push(`relationship ${n}: "${side}" end is incomplete`);
          continue;
        }
        for (const t of e.types) if (!names.has(t)) bad.push(`relationship ${n}: unknown type ${String(t)}`);
      }
      if (!["OneToOne", "OneToMany", "ManyToMany"].includes(String(r.how_many))) bad.push(`relationship ${n}: how_many "${String(r.how_many)}"`);
      if (!["Composition", "Aggregation", "Association"].includes(String(r.kind))) bad.push(`relationship ${n}: kind "${String(r.kind)}"`);
      if (!isRecord(r.storage) || !["Pointer", "LinkNote", "ObsidianIndex"].includes(String(r.storage.form))) bad.push(`relationship ${n}: storage`);
      else if (r.storage.form === "Pointer" && !r.storage.property) bad.push(`relationship ${n}: a pointer needs a property`);
      if (!Array.isArray(r.link_attributes)) bad.push(`relationship ${n}: no link attribute list`);
    }
    for (const need of ["TaskOwner", "SubtaskOf", "TaskIn", "ProjectInArea", "ProjectRelatedTo", "KnowledgeIn", "ArchivedIn", "Attendance", "NotifyWhenDone", "RelatedTo", "KnowledgeFor", "ProjectPerson", "MeetingIn", "TaskFromMeeting", "NextAction"])
      if (!rels[need]) bad.push(`relationship ${need} (built here) is missing`);
    for (const [n, r] of Object.entries(rules)) if (!isRecord(r) || !["Constraint", "Expectation"].includes(String(r.type))) bad.push(`rule ${n}: type "${isRecord(r) ? String(r.type) : ""}"`);
    return bad;
  }
  // the object name of a `type:` value (read from a note, so anything)
  nameOfType(type) {
    return typeof type === "string" ? this.byType.get(type) || null : null;
  }
  implements(name, iface) {
    return !!name && (name === iface || !!this.objects[name]?.implements.includes(iface));
  }
  isRelationship(n) {
    return typeof n === "string" && Object.prototype.hasOwnProperty.call(this.relationships, n);
  }
  relationship(n) {
    return this.relationships[n];
  }
  isSingleton(id) {
    return Object.prototype.hasOwnProperty.call(this.singletons, id);
  }
  // round 4, phase 4 (#239): a property's values as the schema lists them (its drop-down), [] when it lists none
  valuesOf(name, attribute) {
    return [...this.objects[name]?.attributes.find((a) => a.name === attribute)?.values ?? []];
  }
};

// src/relationships/Store.ts
var import_obsidian40 = require("obsidian");
var nodeFs = __toESM(require("fs"));

// src/schema/Obj.ts
var Obj = class {
  constructor(store, id) {
    this.store = store;
    this.id = id;
  }
  get file() {
    return this.store.file(this.id);
  }
  get fm() {
    return this.store.frontMatter(this.id) || {};
  }
  get name() {
    return this.store.nameOf(this.id);
  }
  get title() {
    return titleText(this.fm.title, this.id);
  }
  toString() {
    return `${this.name}(${this.id})`;
  }
};
function buildAccessors(schema) {
  const classes = {};
  const camel = (s) => s.replace(/_([a-z])/g, (a, c) => c.toUpperCase());
  for (const name of keysOf(schema.objects)) {
    const o = schema.objects[name];
    const cls = class extends Obj {
    };
    Object.defineProperty(cls, "name", { value: name });
    const def = (prop, get) => {
      if (!Object.getOwnPropertyDescriptor(cls.prototype, prop)) Object.defineProperty(cls.prototype, prop, { get, configurable: true });
    };
    for (const rn of keysOf(schema.relationships)) {
      const r = schema.relationships[rn];
      if (r.storage.form === "ObsidianIndex") continue;
      if (r.from.types.includes(name)) def(r.from.name, function() {
        return this.store.navigate(rn, "from", this.id, r.from.many);
      });
      if (r.to.types.includes(name)) def(r.to.name, function() {
        return this.store.navigate(rn, "to", this.id, r.to.many);
      });
    }
    for (const a of o.attributes) def(camel(a.name), function() {
      return this.fm[a.name];
    });
    classes[name] = cls;
  }
  return classes;
}

// src/relationships/Store.ts
function brokenReason(text) {
  const t = text.replace(/^\uFEFF/, "");
  if (!/^---\r?\n/.test(t)) return { line: 1, message: "The note has no properties: its first line should be ---, then the properties, then another --- line." };
  const m = t.match(/^---\r?\n(?:([\s\S]*?)\r?\n)?---[ \t]*(?:\r?\n|$)/);
  if (!m) return { line: 1, message: "The properties are not closed: they should end with a --- line." };
  try {
    const v = (0, import_obsidian40.parseYaml)(m[1] ?? "");
    if (v === null || v === void 0) return { line: 1, message: "The properties are empty." };
    if (typeof v !== "object" || Array.isArray(v)) return { line: 2, message: "The properties are not written as name: value lines." };
    return null;
  } catch (e) {
    const lp = e.linePos?.[0]?.line;
    const msg = (e instanceof Error ? e.message : String(e)).split("\n")[0].replace(/ at line \d+, column \d+:?$/, "");
    return { line: typeof lp === "number" ? lp + 1 : null, message: msg };
  }
}
var isNoteFile = (f) => f instanceof import_obsidian40.TFile && (f.extension === "md" || f.extension === PNOTE || f.extension === PNVIEW);
var Store = class {
  // round 3, phase 3: open notes whose file has modified sections
  constructor(plugin, schema, database = null, layout = null) {
    this.files = /* @__PURE__ */ new Map();
    // id -> TFile (every Markdown file by basename)
    this.duplicateIds = /* @__PURE__ */ new Map();
    // id -> [paths] when two files share a basename (C-unique-id)
    this.outgoing = /* @__PURE__ */ new Map();
    this.incoming = /* @__PURE__ */ new Map();
    // rel -> Map(id -> Edge[])
    this.contrib = /* @__PURE__ */ new Map();
    // contributor id (the note holding the pointer, or the link note) -> Edge[]
    this.version = 0;
    // bumped on every change; derived values are memoised per version
    this.memoMap = /* @__PURE__ */ new Map();
    this.memoV = -1;
    this.stats = { builds: 0, buildMs: 0, ingests: 0, loadMs: 0 };
    this.broken = /* @__PURE__ */ new Map();
    // id -> why its properties cannot be read
    this.checking = /* @__PURE__ */ new Set();
    // ids whose text is being read to tell why they have no properties
    this.byPrefix = /* @__PURE__ */ new Map();
    // null: no database, everything read from the notes (as before phase 4)
    this.held = /* @__PURE__ */ new Map();
    // the database's objects and link notes: id -> their properties, rebuilt from the rows
    this.fileTruth = /* @__PURE__ */ new Set();
    // working copies: read from their file, not the database (phase 5: blocked ones; round 2, phase 3: every one, the file wins while open)
    this.pnoteProps = /* @__PURE__ */ new Map();
    // path -> a .pnote's properties, read from its text
    this.pieceProps = /* @__PURE__ */ new Map();
    // round 3, phase 3: an open note's properties, modified ones from its file, the rest from the database
    this.textPending = /* @__PURE__ */ new Set();
    this.plugin = plugin;
    this.app = plugin.app;
    this.schema = schema;
    this.database = database;
    this.layout = layout;
    for (const rn of keysOf(schema.relationships)) {
      this.outgoing.set(rn, /* @__PURE__ */ new Map());
      this.incoming.set(rn, /* @__PURE__ */ new Map());
    }
    for (const n of keysOf(schema.objects)) this.byPrefix.set(schema.objects[n].prefix.replace(/-$/, ""), n);
    this.byPrefix.set(schema.linkNotes.id_prefix.replace(/-$/, ""), "Link");
    this.classes = buildAccessors(schema);
  }
  // ---------- basics ----------
  file(id) {
    return id ? this.files.get(id) || null : null;
  }
  // where a note's file is (or would be written): its file's path, else its type's folder by the ID's prefix
  pathOf(id) {
    const f = this.files.get(id);
    if (f) return f.path;
    const n = this.byPrefix.get(id.split("-")[0]);
    if (this.layout && n && (n === "Link" || this.inPrototype(n)) && this.schema.idRe.test(id)) return this.managedPath(id);
    if (n === "Link") return (0, import_obsidian40.normalizePath)(`${this.schema.linkNotes.folder}/${id}.md`);
    return n && this.schema.idRe.test(id) ? (0, import_obsidian40.normalizePath)(`${this.schema.objects[n].folder}/${id}.md`) : `${id}.md`;
  }
  // where the database's notes are written (round 2): `<MANAGED>/<ID>.pnote`, one flat folder
  managedPath(id) {
    return (0, import_obsidian40.normalizePath)(`${MANAGED}/${id}.${PNOTE}`);
  }
  exists(id) {
    return !!id && (this.held.has(id) || this.files.has(id));
  }
  // every ID the store knows: the database's, then the notes it does not hold
  *ids() {
    yield* this.held.keys();
    for (const id of this.files.keys()) if (!this.held.has(id)) yield id;
  }
  frontMatter(id) {
    return id ? this.held.get(id) ?? this.fileFrontMatter(id) : void 0;
  }
  // the properties a change starts from: the note's file's when it has a property error (what the change would write
  // over: a value that cannot be read is never written over), else the database's
  // (round 3, phase 3: an open note with modified pieces: the database's, not the file's, which are not committed)
  writeBase(id) {
    return id && this.hasError(id) ? this.fileFrontMatter(id) : (id && this.pieceProps.has(id) ? this.fromDatabase(id)?.fm : void 0) ?? this.frontMatter(id);
  }
  // the properties in the note's file as Obsidian's index has them (property errors; notes the database does not hold)
  fileFrontMatter(id) {
    const f = this.file(id);
    return f ? this.frontMatterOfFile(f) : void 0;
  }
  // a file's properties: Obsidian's index for Markdown; read from the file for a `.pnote` (Obsidian's index keeps none),
  // undefined when they cannot be read (as Obsidian's index gives none for broken YAML)
  frontMatterOfFile(f) {
    if (f.extension !== PNOTE) return this.app.metadataCache.getFileCache(f)?.frontmatter;
    const ad = this.app.vault.adapter;
    let text;
    try {
      if (!(ad instanceof import_obsidian40.FileSystemAdapter)) return void 0;
      text = nodeFs.readFileSync(ad.getFullPath(f.path), "utf8");
    } catch {
      this.pnoteProps.delete(f.path);
      return void 0;
    }
    const c = this.pnoteProps.get(f.path);
    if (c && c.text === text) return c.fm;
    let fm;
    try {
      const info = (0, import_obsidian40.getFrontMatterInfo)(text);
      const v = info.exists ? (0, import_obsidian40.parseYaml)(info.frontmatter) : null;
      fm = v && typeof v === "object" && !Array.isArray(v) ? v : void 0;
    } catch {
      fm = void 0;
    }
    this.pnoteProps.set(f.path, { text, fm });
    return fm;
  }
  // a note's type: its `type`; when that cannot be read (broken YAML, `type` not text), the one its ID gives. Types
  // outside the prototype give null (outsideName tells them)
  nameOf(id) {
    if (!id) return null;
    const h = this.held.get(id);
    if (h) return typeof h.type === "string" ? this.schema.nameOfType(h.type) : null;
    const n = this.fileName(id);
    return n && this.inPrototype(n) && !this.userFile(this.files.get(id)) ? n : null;
  }
  // round 3, decision 1: with a database, a Markdown file is the user's, never one of the database's notes
  userFile(f) {
    return !!f && !!this.layout && f.extension === "md";
  }
  fileName(id) {
    const fm = this.fileFrontMatter(id);
    if (fm && typeof fm.type === "string") return this.schema.nameOfType(fm.type);
    return (fm || this.broken.has(id)) && this.files.has(id) ? this.prefixName(id) : null;
  }
  inPrototype(n) {
    return !this.layout || !!this.layout.object(n);
  }
  // a note of an object type outside the prototype (not read): its type
  outsideName(id) {
    if (!id || this.held.has(id)) return null;
    const n = this.fileName(id);
    return n && !this.inPrototype(n) ? n : null;
  }
  prefixName(id) {
    if (!this.schema.idRe.test(id)) return null;
    const n = this.byPrefix.get(id.split("-")[0]);
    return n && n !== "Link" ? n : null;
  }
  isLinkNote(id) {
    const h = this.held.get(id);
    if (h) return h.type === this.schema.linkNotes.note_type;
    const t = this.fileFrontMatter(id)?.type;
    return t === this.schema.linkNotes.note_type || t === void 0 && this.broken.has(id) && this.byPrefix.get(id.split("-")[0]) === "Link";
  }
  // ---------- property errors (C-property-type) ----------
  // the properties the schema defines for a note, with their types: its attributes, title, aliases, created and
  // type, its pointers and their link attributes; a link note's rel, from, to and its relationship's link attributes
  propTypes(id) {
    return this.propTypesFor(this.fileFrontMatter(id), this.nameOf(id));
  }
  propTypesFor(fm, n) {
    const types = this.schema.raw.properties, out = /* @__PURE__ */ new Map();
    const add = (k, t) => {
      const tt = t || types[k];
      if (tt) out.set(k, tt);
    };
    if (fm?.type === this.schema.linkNotes.note_type) {
      for (const [k, t] of Object.entries(this.schema.linkNotes.properties)) add(k, t);
      add("created");
      add("type");
      if (this.schema.isRelationship(fm.rel)) for (const la of this.schema.relationships[fm.rel].link_attributes) add(la.name, la.type);
      return out;
    }
    if (!n) return out;
    for (const k of ["type", "title", "aliases", "created"]) add(k);
    for (const a of this.schema.objects[n].attributes) add(a.name, a.type);
    for (const r of this.schema.pointersOf.get(n) || []) {
      add(r.storage.property, "link");
      for (const la of r.link_attributes) add(la.name, la.type);
    }
    return out;
  }
  badProps(id) {
    if (!id || !this.exists(id)) return [];
    return this.memo("badProps", id, () => {
      const fm = this.fileFrontMatter(id);
      if (!fm) return [];
      const out = [];
      for (const [k, t] of this.propTypes(id)) if (!typeFits(t, fm[k])) out.push({ prop: k, type: t, value: fm[k] });
      return out;
    });
  }
  isBad(id, prop) {
    return this.badProps(id).some((b) => b.prop === prop);
  }
  hasError(id) {
    return !!id && (this.broken.has(id) || this.badProps(id).length > 0);
  }
  // a note named by an ID with no properties in Obsidian's index: read its text to tell why (async; redraws when known)
  checkBroken(f) {
    const id = f.basename;
    if (this.checking.has(id)) return;
    this.checking.add(id);
    void this.app.vault.cachedRead(f).then((text) => {
      this.checking.delete(id);
      if (this.files.get(id) !== f || this.frontMatterOfFile(f)) {
        if (this.broken.delete(id)) {
          this.version++;
          this.plugin.bump();
        }
        return;
      }
      const b = brokenReason(text), cur = this.broken.get(id);
      if (JSON.stringify(b) === JSON.stringify(cur ?? null)) return;
      if (b) this.broken.set(id, b);
      else this.broken.delete(id);
      this.version++;
      this.plugin.bump();
    }, () => {
      this.checking.delete(id);
    });
  }
  ofName(name) {
    const out = [];
    for (const id of this.ids()) if (this.nameOf(id) === name) out.push(id);
    return out;
  }
  obj(id) {
    const n = this.nameOf(id);
    if (!n || !this.exists(id)) return null;
    return new (this.classes[n] || Obj)(this, id);
  }
  memo(name, key, fn) {
    if (this.memoV !== this.version) {
      this.memoMap = /* @__PURE__ */ new Map();
      this.memoV = this.version;
    }
    const k = name + "|" + key;
    if (this.memoMap.has(k)) return this.memoMap.get(k);
    const val = fn();
    this.memoMap.set(k, val);
    return val;
  }
  // a link value -> { to: id | null, text } (an ID-shaped target is taken as is; a typed title is resolved by Obsidian)
  resolve(value, sourcePath) {
    const p = linkParts(value);
    if (!p) return null;
    if (p.bad) return { to: null, text: p.text, bad: true };
    const base = idOfPath(p.target);
    if (this.schema.idRe.test(base)) return { to: base, text: p.text };
    const f = this.app.metadataCache.getFirstLinkpathDest(p.target, sourcePath || "");
    return { to: f ? f.basename : null, text: p.text, typed: true };
  }
  // ---------- what a note contributes, worked out from its properties (used by the index AND by the overlay view of a
  // transaction, so both read the same way) ----------
  edgesOfFrontMatter(id, fm, sourcePath) {
    if (!fm) return [];
    const store = this.schema, out = [];
    if (fm.type === store.linkNotes.note_type) {
      if (!store.isRelationship(fm.rel)) return [];
      const r = store.relationships[fm.rel];
      if (r.storage.form !== "LinkNote") return [];
      const a = this.resolve(fm.from, sourcePath), b = this.resolve(fm.to, sourcePath);
      if (!a || !a.to) return [];
      const attrs = {};
      for (const la of r.link_attributes) if (fm[la.name] !== void 0) attrs[la.name] = fm[la.name];
      out.push({ relationship: fm.rel, from: a.to, to: b?.to || null, text: b?.text || "", via: id, attributes: attrs });
      return out;
    }
    const name = store.nameOfType(fm.type);
    if (!name) return [];
    for (const r of store.pointersOf.get(name) || []) {
      const v = fm[r.storage.property];
      if (v === void 0 || v === null || v === "") continue;
      const t = this.resolve(v, sourcePath);
      if (!t) continue;
      const attrs = {};
      for (const la of r.link_attributes) if (fm[la.name] !== void 0) attrs[la.name] = fm[la.name];
      out.push({ relationship: r.name, from: id, to: t.to, text: t.text, via: null, attributes: attrs, bad: !!t.bad });
    }
    return out;
  }
  // ---------- building and keeping up to date ----------
  build() {
    const t0 = performance.now();
    this.files.clear();
    this.duplicateIds.clear();
    this.contrib.clear();
    this.broken.clear();
    this.held.clear();
    for (const m of this.outgoing.values()) m.clear();
    for (const m of this.incoming.values()) m.clear();
    const notes = this.app.vault.getFiles().filter(isNoteFile);
    this.loadDatabase();
    for (const f of notes) this.addFile(f);
    for (const f of notes) this.ingest(f);
    this.version++;
    this.stats.builds++;
    this.stats.buildMs = Math.round(performance.now() - t0);
  }
  // A Markdown file named by a note the database holds is not that note's file: the note stays its .pnote (or its row),
  // and the file is left as it is. Round 2, phase 4 had this for the empty `ID.md` Obsidian makes for an `[[ID]]` link it
  // opened itself; round 3 (decision 1: `.md` files are user files) for every Markdown file
  notTheNotesFile(f) {
    return this.userFile(f) && this.schema.idRe.test(f.basename) && (this.held.has(f.basename) || this.fromDatabase(f.basename) !== null || this.app.vault.getAbstractFileByPath(this.managedPath(f.basename)) instanceof import_obsidian40.TFile);
  }
  addFile(f) {
    if (this.notTheNotesFile(f)) return;
    const id = f.basename, cur = this.files.get(id);
    if (cur && this.userFile(cur) && f.extension === PNOTE && this.schema.idRe.test(id)) {
      this.files.set(id, f);
      return;
    }
    if (cur && cur.path !== f.path) {
      const d = this.duplicateIds.get(id) || [cur.path];
      if (!d.includes(f.path)) d.push(f.path);
      this.duplicateIds.set(id, d);
      return;
    }
    this.files.set(id, f);
  }
  // a note's file read again: its property errors always; its properties and links only when the database does not hold it
  ingest(f) {
    if (!isNoteFile(f)) return;
    const id = f.basename;
    if (this.files.get(id) !== f) return;
    const fm = this.frontMatterOfFile(f);
    if (fm) this.broken.delete(id);
    else if (this.schema.idRe.test(id) && !this.userFile(f)) this.checkBroken(f);
    if (this.held.has(id)) return;
    this.retract(id);
    if (this.outsideName(id) || this.userFile(f)) return;
    const edges = this.edgesOfFrontMatter(id, fm, f.path).filter((e) => !this.layout || this.layout.link(e.relationship));
    if (!edges.length) return;
    this.contribute(id, edges);
    this.stats.ingests++;
  }
  contribute(id, edges) {
    this.contrib.set(id, edges);
    for (const e of edges) {
      const o = this.outgoing.get(e.relationship), i = this.incoming.get(e.relationship);
      if (!o) continue;
      const ol = o.get(e.from) || [];
      ol.push(e);
      o.set(e.from, ol);
      if (e.to && i) {
        const il = i.get(e.to) || [];
        il.push(e);
        i.set(e.to, il);
      }
    }
  }
  // ---------- the database's rows (phase 4) ----------
  // every object and link the database holds, into memory
  loadDatabase() {
    const db = this.database, layout = this.layout;
    if (!db || !layout) return;
    const t0 = performance.now();
    for (const id of this.held.keys()) this.retract(id);
    this.held.clear();
    const pointers = /* @__PURE__ */ new Map();
    for (const l of layout.links) for (const row of db.rows(l.name)) {
      if (l.linkNote) {
        const id = String(row.link_note);
        if (this.fileTruth.has(id)) continue;
        this.retract(id);
        if (this.byPieces(id)) continue;
        this.held.set(id, this.linkNoteProps(l, row));
        this.contribute(id, [this.edgeOfRow(l, row)]);
      } else {
        const k = String(row.from_id), list = pointers.get(k) || [];
        list.push({ l, row });
        pointers.set(k, list);
      }
    }
    for (const t of layout.objects) for (const row of db.rows(t.name)) {
      const id = String(row.id), ps = pointers.get(id) || [];
      if (this.fileTruth.has(id)) continue;
      this.retract(id);
      if (this.byPieces(id)) continue;
      this.held.set(id, this.objectProps(t, row, ps));
      if (ps.length) this.contribute(id, ps.map((p) => this.edgeOfRow(p.l, p.row)));
    }
    this.version++;
    this.stats.loadMs = performance.now() - t0;
  }
  // after a committed transaction: these IDs (objects, or link notes) read again from the database; an ID it no longer
  // holds is read from its note, if there is one
  reload(ids) {
    if (!this.database || !this.layout) return;
    for (const id of new Set(ids)) {
      this.retract(id);
      this.held.delete(id);
      const d = this.fileTruth.has(id) ? null : this.fromDatabase(id);
      if (d && this.byPieces(id)) continue;
      if (d) {
        this.held.set(id, d.fm);
        if (d.edges.length) this.contribute(id, d.edges);
      } else {
        const f = this.files.get(id);
        if (f) this.ingest(f);
      }
    }
    this.version++;
  }
  // round 3, phase 3: an open note with modified properties: held as the file's modified ones over the database's, its
  // links worked out from those properties (a pointer typed in the file counts). False when it has none
  byPieces(id) {
    const fm = this.pieceProps.get(id);
    if (!fm || !this.layout) return false;
    this.held.set(id, fm);
    const edges = this.edgesOfFrontMatter(id, fm, this.pathOf(id)).filter((e) => !!this.layout.link(e.relationship));
    if (edges.length) this.contribute(id, edges);
    return true;
  }
  // an object or link note as the database holds it: its properties (the shape of a note's), the links it holds, and
  // its body (link notes have none); null when the database does not hold it. Round 3, phase 2: the body is generated
  // from the note's sections (round 4: no `# Title` line); the row's `body` column is only the search cache. Round 4,
  // phase 2: the note's own text (the row's `text`) and its sections, each with its marker line (objects/Section.ts):
  // the plugin's text of the note, never a file's
  fromDatabase(id) {
    const db = this.database, layout = this.layout;
    if (!db || !layout) return null;
    const type = db.typeOf(id), t = type ? layout.objectOfType(type) : null, row = t ? db.row(t.name, { id }) : null;
    if (t && row) {
      const ps = [];
      for (const l of layout.links) if (!l.linkNote) for (const r of db.rowsWhere(l.name, "from_id", id)) ps.push({ l, row: r });
      return { fm: this.objectProps(t, row, ps), edges: ps.map((p) => this.edgeOfRow(p.l, p.row)), body: bodyOf2({ text: typeof row.text === "string" ? row.text : "", sections: db.sectionsOf(id) }) };
    }
    for (const l of layout.links) {
      if (!l.linkNote) continue;
      const r = db.rowsWhere(l.name, "link_note", id)[0];
      if (r) return { fm: this.linkNoteProps(l, r), edges: [this.edgeOfRow(l, r)], body: "" };
    }
    return null;
  }
  // a note's text written from the database (a working copy's content), or null when the database does not hold it
  databaseText(id) {
    const d = this.fromDatabase(id);
    return d ? `---
${(0, import_obsidian40.stringifyYaml)(d.fm)}---
${d.body}` : null;
  }
  // an object's properties from its row and the pointers it holds, in the shape of a note's properties
  objectProps(t, row, pointers) {
    const fm = { type: t.type };
    const cols = t.singleton ? t.columns : [t.columns[0], t.columns[1], { name: "created", type: "datetime" }, ...t.columns.slice(2)];
    for (const c of cols) {
      const v = valueOf(c.type, row[c.name]);
      if (v !== void 0) fm[c.name] = v;
    }
    for (const p of pointers) {
      fm[p.l.relationship.storage.property] = `[[${String(p.row.to_id)}]]`;
      for (const a of p.l.attributes) {
        const v = valueOf(a.type, p.row[a.name]);
        if (v !== void 0) fm[a.name] = v;
      }
    }
    return Object.assign(fm, extraOf(row));
  }
  linkNoteProps(l, row) {
    const fm = { type: this.schema.linkNotes.note_type, rel: l.name, from: `[[${String(row.from_id)}]]`, to: `[[${String(row.to_id)}]]` };
    const created = valueOf("datetime", row.created);
    if (created !== void 0) fm.created = created;
    for (const a of l.attributes) {
      const v = valueOf(a.type, row[a.name]);
      if (v !== void 0) fm[a.name] = v;
    }
    return Object.assign(fm, extraOf(row));
  }
  edgeOfRow(l, row) {
    const attributes = {};
    for (const a of l.attributes) {
      const v = valueOf(a.type, row[a.name]);
      if (v !== void 0) attributes[a.name] = v;
    }
    const to = String(row.to_id);
    return { relationship: l.name, from: String(row.from_id), to, text: to, via: l.linkNote ? String(row.link_note) : null, attributes, ...l.linkNote ? {} : { bad: false } };
  }
  retract(id) {
    const old = this.contrib.get(id);
    if (!old) return;
    for (const e of old) {
      const o = this.outgoing.get(e.relationship)?.get(e.from);
      if (o) {
        const k = o.indexOf(e);
        if (k >= 0) o.splice(k, 1);
        if (!o.length) this.outgoing.get(e.relationship)?.delete(e.from);
      }
      if (e.to) {
        const i = this.incoming.get(e.relationship)?.get(e.to);
        if (i) {
          const k = i.indexOf(e);
          if (k >= 0) i.splice(k, 1);
          if (!i.length) this.incoming.get(e.relationship)?.delete(e.to);
        }
      }
    }
    this.contrib.delete(id);
  }
  onChanged(f) {
    if (!isNoteFile(f)) return;
    if (!this.files.has(f.basename)) this.addFile(f);
    this.ingest(f);
    this.version++;
  }
  onCreate(f) {
    if (!isNoteFile(f)) return;
    this.addFile(f);
    this.ingest(f);
    this.version++;
  }
  onDelete(f) {
    if (!isNoteFile(f)) return;
    this.pnoteProps.delete(f.path);
    const id = f.basename;
    if (this.files.get(id) === f) {
      if (!this.held.has(id)) this.retract(id);
      this.files.delete(id);
      this.broken.delete(id);
      const d = this.duplicateIds.get(id);
      if (d) {
        const rest = d.filter((p) => p !== f.path);
        this.duplicateIds.delete(id);
        for (const p of rest) {
          const g = this.app.vault.getAbstractFileByPath(p);
          if (g instanceof import_obsidian40.TFile) {
            this.addFile(g);
            this.ingest(g);
          }
        }
      }
    } else {
      const d = this.duplicateIds.get(id);
      if (d) {
        const rest = d.filter((p) => p !== f.path);
        if (rest.length > 1) this.duplicateIds.set(id, rest);
        else this.duplicateIds.delete(id);
      }
    }
    this.version++;
  }
  onRename(f, oldPath) {
    const oldId = idOfPath(oldPath);
    this.pnoteProps.delete(oldPath);
    if (f instanceof import_obsidian40.TFile && (this.files.get(oldId)?.path === f.path || this.files.get(oldId) === f)) {
      if (oldId !== f.basename) {
        if (!this.held.has(oldId)) this.retract(oldId);
        this.files.delete(oldId);
        this.broken.delete(oldId);
        this.addFile(f);
        this.ingest(f);
      }
    } else this.onCreate(f);
    this.version++;
  }
  // ---------- reading (readers ignore link notes whose main note, the From end, is missing) ----------
  outEdges(rel, id) {
    const r = this.schema.relationships[rel], list = (this.outgoing.get(rel)?.get(id) || []).filter((e) => !this.outsideName(e.to));
    return r.storage.form === "LinkNote" ? this.exists(id) ? list : [] : list;
  }
  inEdges(rel, id) {
    const r = this.schema.relationships[rel], list = (this.incoming.get(rel)?.get(id) || []).filter((e) => !this.outsideName(e.from));
    return r.storage.form === "LinkNote" ? list.filter((e) => this.exists(e.from) && this.exists(e.via)) : list.filter((e) => this.exists(e.from));
  }
  target(rel, id) {
    const e = this.outEdges(rel, id)[0];
    return e && this.exists(e.to) ? e.to : null;
  }
  targets(rel, id) {
    return this.outEdges(rel, id).map((e) => e.to).filter((t) => this.exists(t));
  }
  sources(rel, id) {
    return [...new Set(this.inEdges(rel, id).map((e) => e.from))];
  }
  navigate(rel, side, id, many) {
    let ids = side === "from" ? this.targets(rel, id) : this.sources(rel, id);
    if (side === "to" && this.schema.relationships[rel].ordering === "on") {
      const onLink = this.schema.relationships[rel].storage.form === "LinkNote", ord = /* @__PURE__ */ new Map();
      if (onLink) for (const e of this.inEdges(rel, id)) ord.set(e.from, typeof e.attributes?.order === "number" ? e.attributes.order : NaN);
      const o = (x) => {
        const v = this.frontMatter(x)?.order, n = onLink ? ord.get(x) : typeof v === "number" ? v : NaN;
        return n !== void 0 && Number.isFinite(n) && n > 0 ? n : 1e9;
      }, c = (x) => textKey(this.frontMatter(x)?.created) || LAST;
      ids = [...ids].sort((a, b) => o(a) - o(b) || c(a).localeCompare(c(b)));
    }
    const objs = ids.map((x) => this.obj(x)).filter((o) => o !== null);
    return many === "0..n" ? objs : objs[0] || null;
  }
  allEdges(rel) {
    const out = [];
    for (const l of this.outgoing.get(rel)?.values() || []) out.push(...l);
    return out;
  }
};
function valueOf(type, v) {
  if (v === null || v === void 0) return void 0;
  if (type === "checkbox") return Number(v) === 1;
  if (type === "list" || type === "aliases") return JSON.parse(String(v));
  if (type === "number") return Number(v);
  return typeof v === "string" ? v : String(v);
}
var extraOf = (row) => {
  const v = JSON.parse(typeof row.extra === "string" ? row.extra : "{}");
  return v && typeof v === "object" && !Array.isArray(v) ? v : {};
};

// src/database/Database.ts
var nodeFs2 = __toESM(require("fs"));
var nodePath = __toESM(require("path"));
var DATABASE_FILE = "notebook.db";
var BUSY_TIMEOUT_MS = 5e3;
var WAL_KEEP_BYTES = 4 * 1024 * 1024;
var Database = class _Database {
  constructor(db, path) {
    this.statements = /* @__PURE__ */ new Map();
    this.db = db;
    this.path = path;
  }
  // node:sqlite, or null when this Obsidian's Electron has none (the plugin then does not start)
  static loadEngine() {
    try {
      const m = require("node:sqlite");
      return typeof m.DatabaseSync === "function" ? m : null;
    } catch {
      return null;
    }
  }
  // opens (or makes) the database file in `folder`. WAL with synchronous=FULL: a commit is on disk when it returns, also
  // after a power cut (phase 1: 1.3 ms per commit). A -wal file left large by a crash is folded in and cut to 0 here
  static open(engine, folder) {
    nodeFs2.mkdirSync(folder, { recursive: true });
    const path = nodePath.join(folder, DATABASE_FILE);
    const db = new engine.DatabaseSync(path, { timeout: BUSY_TIMEOUT_MS, enableForeignKeyConstraints: true });
    try {
      const mode = db.prepare("PRAGMA journal_mode = WAL").get()?.journal_mode;
      if (mode !== "wal") throw new Error(`the database could not use WAL (journal mode ${String(mode)})`);
      db.exec(`PRAGMA synchronous = FULL; PRAGMA journal_size_limit = ${WAL_KEEP_BYTES}; PRAGMA foreign_keys = ON;`);
      db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
    } catch (e) {
      db.close();
      throw e;
    }
    return new _Database(db, path);
  }
  close() {
    if (this.db.isOpen) this.db.close();
    this.statements.clear();
  }
  statement(sql) {
    let s = this.statements.get(sql);
    if (!s) {
      s = this.db.prepare(sql);
      this.statements.set(sql, s);
    }
    return s;
  }
  settings() {
    const one = (p) => Object.values(this.db.prepare(`PRAGMA ${p}`).get() || {})[0];
    return {
      journal_mode: String(one("journal_mode")),
      synchronous: Number(one("synchronous")),
      busy_timeout: Number(one("busy_timeout")),
      foreign_keys: Number(one("foreign_keys")),
      journal_size_limit: Number(one("journal_size_limit")),
      sqlite_version: String(Object.values(this.db.prepare("SELECT sqlite_version()").get() || {})[0])
    };
  }
  // ---------- the layout ----------
  isNew() {
    return !this.db.prepare(`SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'meta'`).get();
  }
  // makes the tables of an empty database; an existing one must have been made by the same layout version
  prepareLayout(layout, schemaGenerated) {
    if (!this.isNew()) {
      const v = this.meta("layout_version");
      if (v !== String(LAYOUT_VERSION)) throw new Error(`the database was made by layout version ${String(v)}; this plugin uses ${LAYOUT_VERSION}`);
      return false;
    }
    this.transaction(() => {
      for (const s of layout.sql()) this.db.exec(s);
      this.setMeta("layout_version", String(LAYOUT_VERSION));
      this.setMeta("schema_generated", schemaGenerated);
      this.setMeta("made", (/* @__PURE__ */ new Date()).toISOString());
      this.setMeta("sqlite_version", this.settings().sqlite_version);
    });
    return true;
  }
  // the search table: made (or made again from the rows) when the database has no search layout or another one
  prepareSearch(layout) {
    if (this.meta("search_layout") === SEARCH_LAYOUT) return false;
    this.transaction(() => {
      for (const s of layout.searchSql()) this.db.exec(s);
      this.setMeta("search_layout", SEARCH_LAYOUT);
    });
    return true;
  }
  // ---------- meta ----------
  meta(key) {
    const r = this.statement("SELECT value FROM meta WHERE key = ?").get(key);
    return r ? r.value : null;
  }
  setMeta(key, value) {
    this.statement("INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value").run(key, value);
  }
  deleteMeta(key) {
    this.statement("DELETE FROM meta WHERE key = ?").run(key);
  }
  // ---------- transactions ----------
  // all of fn or nothing (BEGIN IMMEDIATE: takes the write lock at the start). deferForeignKeys: references are checked
  // at COMMIT, so the writes inside need no order for them (rule triggers still check each row as it is written)
  transaction(fn, opts = {}) {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      if (opts.deferForeignKeys) this.db.exec("PRAGMA defer_foreign_keys = ON");
      const r = fn();
      this.db.exec("COMMIT");
      return r;
    } catch (e) {
      if (this.db.isTransaction) this.db.exec("ROLLBACK");
      throw e;
    }
  }
  // fn's writes checked by SQLite (constraints, rule triggers, references at the end) and then undone: nothing is kept.
  // Throws what SQLite refused (round 2, phase 3: a save is checked, not committed)
  check(fn) {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      this.db.exec("PRAGMA defer_foreign_keys = ON");
      fn();
      if (this.statement("PRAGMA foreign_key_check").all().length) throw new Error("FOREIGN KEY constraint failed");
    } finally {
      if (this.db.isTransaction) this.db.exec("ROLLBACK");
    }
  }
  // round 3, phase 3: what fn reads after its writes, with nothing kept (a dry run: Undo works out which pieces it would
  // change). SQLite's refusals are thrown
  peek(fn) {
    this.db.exec("BEGIN IMMEDIATE");
    try {
      this.db.exec("PRAGMA defer_foreign_keys = ON");
      return fn();
    } finally {
      if (this.db.isTransaction) this.db.exec("ROLLBACK");
    }
  }
  // inside a transaction: fn's changes kept, or undone alone when it throws (the error is returned, not thrown)
  attempt(fn) {
    this.db.exec("SAVEPOINT attempt");
    try {
      fn();
      this.db.exec("RELEASE attempt");
      return null;
    } catch (e) {
      this.db.exec("ROLLBACK TO attempt");
      this.db.exec("RELEASE attempt");
      return e instanceof Error ? e.message : String(e);
    }
  }
  // ---------- objects and links ----------
  insertObject(table, row) {
    this.insert(table.name, row);
  }
  insertLink(table, row) {
    this.insert(table.name, row);
  }
  insert(table, row) {
    const keys = Object.keys(row);
    this.statement(`INSERT INTO ${q(table)} (${keys.map(q).join(", ")}) VALUES (${keys.map(() => "?").join(", ")})`).run(...keys.map((k) => row[k]));
  }
  count(table) {
    return Number(this.statement(`SELECT count(*) AS n FROM ${q(table)}`).get().n);
  }
  // ---------- rows by key (the transaction manager) ----------
  // `key` names the row: { id } for an object table, { from_id, to_id } for a relationship table
  exists(id) {
    return !!this.statement("SELECT 1 FROM object WHERE id = ?").get(id);
  }
  typeOf(id) {
    const r = this.statement("SELECT type FROM object WHERE id = ?").get(id);
    return r ? r.type : null;
  }
  row(table, key) {
    const ks = Object.keys(key);
    return this.statement(`SELECT * FROM ${q(table)} WHERE ${ks.map((k) => `${q(k)} = ?`).join(" AND ")}`).get(...ks.map((k) => key[k])) ?? null;
  }
  rows(table) {
    return this.statement(`SELECT * FROM ${q(table)}`).all();
  }
  rowsWhere(table, column, value) {
    return this.statement(`SELECT * FROM ${q(table)} WHERE ${q(column)} = ?`).all(value);
  }
  // a note's sections in order (round 3, phase 2; round 4, phase 2: name, parent)
  sectionsOf(note) {
    return this.statement(`SELECT id, note, parent, ord, level, name, text FROM ${SECTIONS} WHERE note = ? ORDER BY ord`).all(note).map((r) => ({ ...r }));
  }
  // a note's own text (round 4, phase 2: the object row's `text`); null when the database does not hold it as an object
  ownText(table, note) {
    const r = this.statement(`SELECT text FROM ${q(table)} WHERE id = ?`).get(note);
    return r ? r.text : null;
  }
  // round 4, phase 3: plain statements for the link index (database/LinkIndex.ts), which keeps its own table
  run(sql, ...args) {
    this.statement(sql).run(...args);
  }
  select(sql, ...args) {
    return this.statement(sql).all(...args);
  }
  // the row as given: updated in place when its key exists (so the ID registry and search follow through their
  // triggers), inserted otherwise
  put(table, key, row) {
    if (!this.row(table, key)) {
      this.insert(table, row);
      return;
    }
    const ks = Object.keys(key), cols = Object.keys(row).filter((c) => !ks.includes(c));
    if (!cols.length) return;
    this.statement(`UPDATE ${q(table)} SET ${cols.map((c) => `${q(c)} = ?`).join(", ")} WHERE ${ks.map((k) => `${q(k)} = ?`).join(" AND ")}`).run(...cols.map((c) => row[c]), ...ks.map((k) => key[k]));
  }
  remove(table, key) {
    const ks = Object.keys(key);
    this.statement(`DELETE FROM ${q(table)} WHERE ${ks.map((k) => `${q(k)} = ?`).join(" AND ")}`).run(...ks.map((k) => key[k]));
  }
  // ---------- search (phase 6) ----------
  // the objects whose title, aliases, type word or body hold every piece of the typed text (as a word or the start of
  // one), best first (bm25: a title word counts 10 times a body word, aliases and the type word 5 times). `named`: every
  // piece is in the title, aliases or type word. Each piece goes to FTS5 as a quoted string, so FTS5's own syntax in what
  // is typed (" * ^ : ( ) - AND OR NOT NEAR) is only text; a piece with no word in it (punctuation) matches nothing and
  // is left out by FTS5 when other pieces are there. Control characters count as spaces (FTS5 ends a string at a NUL:
  // "unterminated string")
  search(typed) {
    const pieces = typed.replace(/[\u0000-\u001f\u007f]/g, " ").split(/\s+/).filter(Boolean);
    if (!pieces.length) return [];
    const match = pieces.map((p) => `"${p.replace(/"/g, '""')}"*`).join(" ");
    return this.statement(`SELECT o.id, o.type, bm25(search, 10.0, 5.0, 5.0, 1.0) AS score, s.rowid IN (SELECT rowid FROM search WHERE search MATCH ?) AS named
      FROM search s JOIN object o ON o.n = s.rowid WHERE search MATCH ? ORDER BY named DESC, score`).all(`{title aliases type} : (${match})`, match).map((r) => ({ id: String(r.id), type: String(r.type), score: Number(r.score), named: Number(r.named) === 1 }));
  }
  // ---------- working copies (phase 5): the notes that have a file, and the state of each ----------
  // made at every open (IF NOT EXISTS), so a database from phases 2-4 gets it without a new layout version
  prepareWorkingCopies() {
    this.db.exec(`CREATE TABLE IF NOT EXISTS working_copy (
      path TEXT PRIMARY KEY, id TEXT NOT NULL, base TEXT NOT NULL,
      state TEXT NOT NULL CHECK (state IN ('clean', 'blocked', 'outside')), problems TEXT NOT NULL DEFAULT '[]', opened TEXT NOT NULL
    ) STRICT`);
    if (!this.db.prepare(`SELECT 1 FROM pragma_table_info('working_copy') WHERE name = 'base_ids'`).get()) this.db.exec(`ALTER TABLE working_copy ADD COLUMN base_ids TEXT NOT NULL DEFAULT '[]'`);
    if (!this.db.prepare(`SELECT 1 FROM pragma_table_info('working_copy') WHERE name = 'marks'`).get()) this.db.exec(`ALTER TABLE working_copy ADD COLUMN marks TEXT NOT NULL DEFAULT '{}'`);
  }
  workingCopies() {
    return this.statement("SELECT * FROM working_copy ORDER BY path").all().map((r) => ({ path: String(r.path), id: String(r.id), base: String(r.base), state: r.state === "blocked" || r.state === "outside" ? r.state : "clean", problems: JSON.parse(String(r.problems)), opened: String(r.opened), marks: marksOfRow(r.marks) }));
  }
  putWorkingCopy(w) {
    this.statement("INSERT INTO working_copy (path, id, base, state, problems, opened, marks) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (path) DO UPDATE SET id = excluded.id, base = excluded.base, state = excluded.state, problems = excluded.problems, marks = excluded.marks").run(w.path, w.id, w.base, w.state, JSON.stringify(w.problems), w.opened, JSON.stringify(w.marks ?? {}));
  }
  removeWorkingCopy(path) {
    this.statement("DELETE FROM working_copy WHERE path = ?").run(path);
  }
  // ---------- history (Undo) ----------
  addHistory(h) {
    const r = this.statement("INSERT INTO history (at, title, kind, undo_of, changes) VALUES (?, ?, ?, ?, ?) RETURNING n").get(h.at, h.title, h.kind, h.undo_of, new TextEncoder().encode(h.changes));
    return Number(r.n);
  }
  historyRows() {
    return this.statement("SELECT * FROM history ORDER BY n").all().map(rowOfHistory);
  }
  historyRow(n) {
    const r = this.statement("SELECT * FROM history WHERE n = ?").get(n);
    return r ? rowOfHistory(r) : null;
  }
  setUndoneBy(n, by) {
    this.statement("UPDATE history SET undone_by = ? WHERE n = ?").run(by, n);
  }
  deleteHistory(n) {
    this.statement("UPDATE history SET undo_of = NULL WHERE undo_of = ?").run(n);
    this.statement("UPDATE history SET undone_by = NULL WHERE undone_by = ?").run(n);
    this.statement("DELETE FROM history WHERE n = ?").run(n);
  }
  // keeps the newest `keep` rows
  trimHistory(keep) {
    const cut = this.statement("SELECT n FROM history ORDER BY n DESC LIMIT 1 OFFSET ?").get(keep)?.n;
    if (cut === void 0) return;
    this.statement("UPDATE history SET undo_of = NULL WHERE undo_of <= ?").run(cut);
    this.statement("UPDATE history SET undone_by = NULL WHERE undone_by <= ?").run(cut);
    this.statement("DELETE FROM history WHERE n <= ?").run(cut);
  }
};
var marksOfRow = (v) => {
  try {
    const o = JSON.parse(typeof v === "string" ? v : "{}");
    return o && typeof o === "object" ? o : {};
  } catch {
    return {};
  }
};
var rowOfHistory = (r) => ({
  n: Number(r.n),
  at: String(r.at),
  title: String(r.title),
  kind: String(r.kind),
  undo_of: r.undo_of === null ? null : Number(r.undo_of),
  undone_by: r.undone_by === null ? null : Number(r.undone_by),
  changes: r.changes instanceof Uint8Array ? new TextDecoder().decode(r.changes) : String(r.changes)
});

// src/database/DatabaseBuild.ts
function stored(type, v) {
  if (isBlank(v)) return null;
  if (type === "checkbox") return v ? 1 : 0;
  if (type === "list" || type === "aliases") return JSON.stringify(v);
  return v;
}
var bump = (m, k) => {
  m[k] = (m[k] || 0) + 1;
};
var DatabaseBuild = class {
  constructor(app, store, layout, database, rows, links) {
    this.app = app;
    this.store = store;
    this.layout = layout;
    this.database = database;
    this.rows = rows;
    this.links = links;
  }
  async run() {
    const t0 = performance.now(), store = this.store;
    const report = { at: (/* @__PURE__ */ new Date()).toISOString(), ms: 0, objects: {}, links: {}, skipped: { types: {}, linkNotes: {}, notOurs: 0 } };
    for (const o of this.layout.objects) report.objects[o.name] = { notes: 0, built: 0, failed: [] };
    for (const l of this.layout.links) report.links[l.name] = { found: 0, built: 0, failed: [], outside: 0 };
    const objects = [], linkNotes = /* @__PURE__ */ new Map();
    for (const t of this.layout.objects) if (t.singleton) objects.push({ table: t, id: t.name, file: null });
    for (const [id, file] of store.files) {
      if (file.extension !== PNOTE) continue;
      const fm = store.frontMatter(id);
      if (store.isLinkNote(id)) {
        const l = typeof fm?.rel === "string" ? this.layout.link(fm.rel) : null;
        if (l) {
          linkNotes.set(id, l);
          report.links[l.name].found++;
        } else bump(report.skipped.linkNotes, typeof fm?.rel === "string" ? fm.rel : "(no relationship)");
        continue;
      }
      const name = store.nameOf(id) ?? store.outsideName(id), table = name ? this.layout.object(name) : null;
      if (table) objects.push({ table, id, file });
      else if (name) bump(report.skipped.types, name);
      else if (typeof fm?.type === "string") bump(report.skipped.types, `type: ${fm.type}`);
      else report.skipped.notOurs++;
    }
    for (const o of objects) report.objects[o.table.name].notes++;
    const ours = new Set(objects.map((o) => o.id));
    for (const [id, paths] of store.duplicateIds) {
      const name = store.nameOf(id) ?? store.outsideName(id), r = name ? report.objects[name] : void 0;
      if (r) {
        for (const p of paths.slice(1)) if (p.endsWith(`.${PNOTE}`)) {
          r.notes++;
          r.failed.push({ id: p, reason: `C-unique-id: another file has the ID ${id}` });
        }
      }
    }
    const texts = /* @__PURE__ */ new Map();
    for (const o of objects) if (o.file) texts.set(o.id, await this.app.vault.cachedRead(o.file));
    const built = /* @__PURE__ */ new Set();
    this.database.transaction(() => {
      for (const o of objects) {
        const r = report.objects[o.table.name];
        if (this.database.exists(o.id)) {
          r.built++;
          built.add(o.id);
          continue;
        }
        const row = o.file ? this.objectRow(o.table, o.id, texts.get(o.id) ?? "") : { id: o.id, title: o.id };
        const body = typeof row === "string" || typeof row.body !== "string" ? null : parseBody(row.body);
        const sections = body ? this.rows.sectionRows(o.id, body) : [];
        if (typeof row !== "string") {
          delete row.body;
          row.text = body?.text ?? "";
        }
        const err = typeof row === "string" ? row : this.database.attempt(() => {
          this.database.insertObject(o.table, row);
          for (const s of sections) this.database.put(s.table, s.key, s.row);
        });
        if (err) r.failed.push({ id: o.id, reason: err });
        else {
          r.built++;
          built.add(o.id);
        }
      }
      this.links.rebuild(built);
      for (const l of this.layout.links) {
        const r = report.links[l.name];
        const edges = [];
        if (l.linkNote) {
          for (const [id, lt] of linkNotes) {
            if (lt !== l) continue;
            const bad = store.badProps(id), e = store.contrib.get(id)?.[0];
            if (store.broken.has(id) || !store.frontMatter(id)) r.failed.push({ id, reason: "C-property-type: its properties cannot be read" });
            else if (bad.length) r.failed.push({ id, reason: `C-property-type: ${bad.map((b) => b.prop).join(", ")} not ${bad.map((b) => b.type).join(", ")}` });
            else if (!e) r.failed.push({ id, reason: "C-link-ends-exist: its from end is not found" });
            else edges.push(e);
          }
        } else for (const e of store.allEdges(l.name)) {
          r.found++;
          if (ours.has(e.from)) edges.push(e);
          else r.outside++;
        }
        for (const e of edges) {
          const key = e.via || e.from, row = this.linkRow(l, e, built);
          if (row === null) {
            r.outside++;
            continue;
          }
          if (typeof row !== "string" && this.database.row(l.name, { from_id: row.from_id, to_id: row.to_id })) {
            r.built++;
            continue;
          }
          const err = typeof row === "string" ? row : this.database.attempt(() => this.database.insertLink(l, row));
          if (err) r.failed.push({ id: key, reason: err });
          else r.built++;
        }
      }
      report.ms = Math.round(performance.now() - t0);
      this.database.setMeta("build_report", JSON.stringify(report));
      this.database.setMeta("built", report.at);
    });
    return report;
  }
  // a note as a row, or the reason it cannot be one
  objectRow(table, id, text) {
    const fm = this.store.frontMatter(id);
    if (!fm) return `C-property-type: its properties cannot be read (${brokenReason(text)?.message ?? "not indexed"})`;
    const bad = this.store.badProps(id);
    if (bad.length) return `C-property-type: ${bad.map((b) => `${b.prop} is not ${b.type}`).join("; ")}`;
    const row = { id }, known = /* @__PURE__ */ new Set(["type"]);
    const cols = table.singleton ? table.columns : [...table.columns, { name: "created", type: "datetime" }];
    for (const c of cols) {
      known.add(c.name);
      if (!typeFits(c.type, fm[c.name])) return `C-property-type: ${c.name} is not ${c.type}`;
      row[c.name] = stored(c.type, fm[c.name]);
    }
    for (const l of this.layout.links) {
      const p = l.relationship.storage.property;
      if (l.linkNote || !p || !l.fromTypes.includes(table.type) || isBlank(fm[p])) continue;
      known.add(p);
      for (const a of l.attributes) known.add(a.name);
    }
    row.body = text.slice(frontMatterText(text).length);
    row.extra = JSON.stringify(Object.fromEntries(Object.entries(fm).filter(([k]) => !known.has(k))));
    return row;
  }
  // an edge as a row; null when an end's type is not in the database; a reason when it cannot be built
  linkRow(l, e, built) {
    if (e.bad) return `C-property-type: the link is not text (${e.text})`;
    if (!e.to) return `C-link-ends-exist: "${e.text}" is not found`;
    const fromType = this.typeOf(e.from), toType = this.typeOf(e.to);
    if (!fromType || !toType) return `C-link-ends-exist: ${fromType ? e.to : e.from} is not found`;
    if (!this.layout.objectOfType(fromType) || !this.layout.objectOfType(toType)) return null;
    for (const end of [e.from, e.to]) if (!built.has(end)) return `${end} is not in the database`;
    const row = { from_id: e.from, from_type: fromType, to_id: e.to, to_type: toType };
    for (const a of l.attributes) row[a.name] = stored(a.type, e.attributes[a.name]);
    if (l.linkNote && e.via) {
      const fm = this.store.frontMatter(e.via) || {};
      const known = /* @__PURE__ */ new Set(["type", "rel", "from", "to", "created", ...l.attributes.map((a) => a.name)]);
      row.link_note = e.via;
      row.created = stored("datetime", fm.created);
      row.extra = JSON.stringify(Object.fromEntries(Object.entries(fm).filter(([k]) => !known.has(k))));
    }
    return row;
  }
  // a note's `type:` value (the singleton's for Archive), or null when it is not found
  typeOf(id) {
    const schema = this.store.schema;
    if (schema.isSingleton(id)) return schema.singletons[id].type;
    const n = this.store.nameOf(id) ?? this.store.outsideName(id);
    return n ? schema.objects[n].type : null;
  }
};

// src/concepts/transactions/TransactionManager.ts
var import_obsidian43 = require("obsidian");
var nodeFs3 = __toESM(require("fs"));

// src/database/NoteRows.ts
var NoteRows = class {
  constructor(layout, store) {
    this.layout = layout;
    this.store = store;
  }
  // the object table a note's properties put it in (singletons by ID), or null
  objectTable(id, fm) {
    const schema = this.store.schema;
    if (!fm) return null;
    if (schema.isSingleton(id)) return fm.type === schema.singletons[id].type ? this.layout.object(id) : null;
    if (typeof fm.type !== "string" || fm.type === schema.linkNotes.note_type) return null;
    const t = this.layout.objectOfType(fm.type);
    return t && !t.singleton ? t : null;
  }
  // an object's sections as rows, from its body (with marker lines); `taken`: section IDs a new one must not take (the
  // note's sections in the database). Round 4, phase 3: the links in the text are not rows of the note (the link index
  // is rebuilt from the text, database/LinkIndex.ts)
  sectionRows(id, body, taken = /* @__PURE__ */ new Set()) {
    const ids = body.sections.map((s) => s.id);
    for (const x of ids) if (x) taken.add(x);
    for (const r of this.store.database?.sectionsOf(id) ?? []) taken.add(r.id);
    const sids = ids.map((x) => x ?? newSectionId(id, taken)), parents = parentsOf(body.sections.map((s, i) => ({ id: sids[i], level: s.level })));
    const out = [], rank2 = this.layout.rankOf(SECTIONS);
    body.sections.forEach((p, ord) => {
      const sid = sids[ord];
      out.push({ table: SECTIONS, key: { id: sid }, row: { id: sid, note: id, parent: parents[ord] ?? null, ord, level: p.level, name: p.name, text: p.text }, rank: rank2 });
    });
    return out;
  }
  rowsOf(id, path, fm, text, typeOf) {
    const schema = this.store.schema, out = { rows: [], table: null, dropped: [] };
    if (!fm) return out;
    if (fm.type === schema.linkNotes.note_type) {
      const l = typeof fm.rel === "string" ? this.layout.link(fm.rel) : null;
      if (!l || !l.linkNote) return out;
      out.table = l;
      const bad2 = [...this.store.propTypesFor(fm, null)].filter(([k, t]) => !typeFits(t, fm[k]));
      if (bad2.length) {
        out.problem = `C-property-type: ${bad2.map(([k, t]) => `${k} is not ${t}`).join("; ")}`;
        return out;
      }
      const e = this.store.edgesOfFrontMatter(id, fm, path)[0];
      if (!e) {
        out.problem = "C-link-ends-exist: its from end is not found";
        return out;
      }
      const r = this.linkRow(l, e, typeOf, fm);
      if (typeof r === "string") out.problem = r;
      else if (r) out.rows.push(r);
      return out;
    }
    const table = this.objectTable(id, fm);
    if (!table) return out;
    out.table = table;
    const name = table.singleton ? null : schema.nameOfType(fm.type);
    const bad = [...this.store.propTypesFor(fm, name)].filter(([k, t]) => !typeFits(t, fm[k]));
    if (bad.length) {
      out.problem = `C-property-type: ${bad.map(([k, t]) => `${k} is not ${t}`).join("; ")}`;
      return out;
    }
    const row = { id }, known = /* @__PURE__ */ new Set(["type"]);
    const cols = table.singleton ? table.columns : [...table.columns, { name: "created", type: "datetime" }];
    for (const c of cols) {
      known.add(c.name);
      if (!typeFits(c.type, fm[c.name])) {
        out.problem = `C-property-type: ${c.name} is not ${c.type}`;
        return out;
      }
      row[c.name] = stored(c.type, fm[c.name]);
    }
    for (const l of this.layout.links) {
      const p = l.relationship.storage.property;
      if (l.linkNote || !p || !l.fromTypes.includes(table.type) || isBlank(fm[p])) continue;
      known.add(p);
      for (const a of l.attributes) known.add(a.name);
    }
    const body = parseBody(text.slice(frontMatterText(text).length));
    row.text = body.text;
    row.extra = JSON.stringify(Object.fromEntries(Object.entries(fm).filter(([k]) => !known.has(k))));
    out.rows.push({ table: table.name, key: { id }, row, rank: -1 });
    out.rows.push(...this.sectionRows(id, body));
    for (const e of this.store.edgesOfFrontMatter(id, fm, path)) {
      const l = this.layout.link(e.relationship);
      if (!l || l.linkNote) continue;
      const r = this.linkRow(l, e, typeOf, null);
      if (typeof r === "string") out.dropped.push(`${e.relationship}: ${r}`);
      else if (r) out.rows.push(r);
    }
    return out;
  }
  // an edge as a row; null when an end's type is outside the database; a reason when it cannot be a row
  linkRow(l, e, typeOf, linkNoteFm) {
    if (e.bad) return `C-property-type: the link is not text (${e.text})`;
    if (!e.to) return `C-link-ends-exist: "${e.text}" is not found`;
    const fromType = typeOf(e.from), toType = typeOf(e.to);
    if (!fromType || !toType) return `C-link-ends-exist: ${fromType ? e.to : e.from} is not found`;
    if (!this.layout.objectOfType(fromType) || !this.layout.objectOfType(toType)) return null;
    const row = { from_id: e.from, from_type: fromType, to_id: e.to, to_type: toType };
    for (const a of l.attributes) row[a.name] = stored(a.type, e.attributes[a.name]);
    if (l.linkNote && e.via && linkNoteFm) {
      const known = /* @__PURE__ */ new Set(["type", "rel", "from", "to", "created", ...l.attributes.map((a) => a.name)]);
      row.link_note = e.via;
      row.created = stored("datetime", linkNoteFm.created);
      row.extra = JSON.stringify(Object.fromEntries(Object.entries(linkNoteFm).filter(([k]) => !known.has(k))));
    }
    return { table: l.name, key: { from_id: e.from, to_id: e.to }, row, rank: this.layout.links.indexOf(l) };
  }
};

// src/editor/editorLock.ts
var import_obsidian41 = require("obsidian");
var import_state5 = require("@codemirror/state");
var import_view5 = require("@codemirror/view");
var setLock = import_state5.StateEffect.define();
var lockField = import_state5.StateField.define({
  create: () => false,
  update: (v, tr) => {
    for (const e of tr.effects) if (e.is(setLock)) v = e.value;
    return v;
  },
  // highest precedence: these facets take the first value given, and Obsidian gives its own
  provide: (f) => [
    import_state5.Prec.highest(import_view5.EditorView.editable.from(f, (l) => !l)),
    import_state5.Prec.highest(import_state5.EditorState.readOnly.from(f)),
    import_state5.Prec.highest(import_view5.EditorView.contentAttributes.from(f, (l) => l ? { contenteditable: "false" } : {})),
    import_view5.EditorView.editorAttributes.from(f, (l) => l ? { class: "pn-locked" } : {})
  ]
});
var USER_EVENTS = ["input", "delete", "move", "undo", "redo"];
var EditorLocks = class {
  constructor() {
    this.views = /* @__PURE__ */ new Set();
    this.locked = /* @__PURE__ */ new Map();
  }
  // path -> how many running transactions hold it
  pathOf(v) {
    return v.state.field(import_obsidian41.editorInfoField, false)?.file?.path ?? null;
  }
  extension() {
    const locks = this;
    return [
      lockField,
      import_state5.EditorState.transactionFilter.of((tr) => tr.docChanged && tr.startState.field(lockField, false) && USER_EVENTS.some((u) => tr.isUserEvent(u)) ? [] : tr),
      import_view5.ViewPlugin.define((view) => {
        locks.views.add(view);
        setTimeout(() => {
          const p = locks.pathOf(view);
          if (p && locks.locked.has(p) && locks.views.has(view)) view.dispatch({ effects: setLock.of(true) });
        }, 0);
        return { destroy() {
          locks.views.delete(view);
        } };
      })
    ];
  }
  lock(paths) {
    const added = [];
    for (const p of paths) {
      const n = this.locked.get(p) || 0;
      this.locked.set(p, n + 1);
      if (!n) added.push(p);
    }
    this.apply(added, true);
  }
  unlock(paths) {
    const freed = [];
    for (const p of paths) {
      const n = (this.locked.get(p) || 1) - 1;
      if (n > 0) this.locked.set(p, n);
      else {
        this.locked.delete(p);
        freed.push(p);
      }
    }
    this.apply(freed, false);
  }
  apply(paths, on) {
    if (!paths.length) return;
    const set = new Set(paths);
    for (const v of this.views) {
      const p = this.pathOf(v);
      if (p && set.has(p) && v.state.field(lockField, false) !== on) v.dispatch({ effects: setLock.of(on) });
    }
  }
  isLocked(path) {
    return this.locked.has(path);
  }
};

// src/concepts/Pieces.ts
var import_obsidian42 = require("obsidian");
var emptyDiff = (d) => !d.props.length && !d.sections.length && !d.added.length && !d.order && !d.broken;
var takeAll = (d) => ({ props: d.props, sections: d.sections, added: d.added, order: d.order });
var takeNothing = () => ({ props: [], sections: [], added: [], order: false });
var emptyTake = (t) => !t.props.length && !t.sections.length && !t.added.length && !t.order;
var pieceLabel = (s) => s ? s.entry ? `(log entry ${s.id})` : s.level === 0 ? "(note text)" : s.name : "?";
function pieceNames(d, sectionsById, source) {
  return [...d.props, ...d.sections.map((id) => `\xA7${pieceLabel(sectionsById(id))}`), ...d.added.map((i) => `\xA7+${pieceLabel(source?.sections[i])}`), ...d.order ? ["\xA7order"] : []];
}
function stable(v) {
  if (Array.isArray(v)) return `[${v.map(stable).join(",")}]`;
  if (v && typeof v === "object") return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stable(v[k])}`).join(",")}}`;
  return JSON.stringify(v ?? null);
}
var sameSection = (a, b) => a.level === b.level && a.name === b.name && a.text === b.text && !!a.entry === !!b.entry;
var propsOfText = (text) => {
  const info = (0, import_obsidian42.getFrontMatterInfo)(text);
  if (!info.exists) return null;
  try {
    const v = (0, import_obsidian42.parseYaml)(info.frontmatter);
    return v && typeof v === "object" && !Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
};
var bodyOfText = (text) => text.slice(frontMatterText(text).length);
var asPieces = (note, own, sections) => [{ id: note, level: 0, name: "", text: own }, ...sections.map((s) => ({ ...s }))];
var piecesOfRows = (note, props, own, rows) => ({ props, sections: asPieces(note, own, rows.map((r) => ({ id: r.id, level: r.level, name: r.name, text: r.text }))) });
var entryPieces = (entries) => entries.map((e) => ({ id: e.id, level: 0, name: "", text: e.text, entry: true }));
var withLog = (p, entries) => entries.length ? { props: p.props, sections: [...p.sections, ...entryPieces(entries)] } : p;
var logOfPieces = (p) => p.sections.filter((s) => s.entry && s.id !== null).map((s) => ({ id: s.id, text: s.text }));
function piecesOf(text, note) {
  const { entries } = splitLog(text), b = parseBody(bodyOfText(text));
  return { props: propsOfText(text), sections: [...asPieces(note, b.text, b.sections), ...entryPieces(entries)] };
}
function textOf(p) {
  const own = p.sections[0]?.level === 0 && !p.sections[0].entry ? p.sections[0].text : "", rest = p.sections.filter((s) => s.level > 0 && !s.entry);
  return joinLog(`---
${(0, import_obsidian42.stringifyYaml)(p.props ?? {})}---
${bodyOf2({ text: own, sections: rest })}`, logOfPieces(p));
}
function diff(a, b) {
  const out = { props: [], sections: [], added: [], order: false, broken: b.props === null };
  if (a.props && b.props) {
    for (const k of /* @__PURE__ */ new Set([...Object.keys(a.props), ...Object.keys(b.props)])) if (stable(a.props[k]) !== stable(b.props[k])) out.props.push(k);
  }
  const inB = /* @__PURE__ */ new Map();
  b.sections.forEach((s) => {
    if (s.id !== null) inB.set(s.id, s);
  });
  const aIds = /* @__PURE__ */ new Set();
  for (const s of a.sections) {
    if (s.id === null) continue;
    aIds.add(s.id);
    const t = inB.get(s.id);
    if (!t || !sameSection(s, t)) out.sections.push(s.id);
  }
  b.sections.forEach((s, i) => {
    if (s.id === null || !aIds.has(s.id)) out.added.push(i);
  });
  const seqA = a.sections.map((s) => s.id).filter((x) => x !== null && inB.has(x)), seqB = b.sections.map((s) => s.id).filter((x) => x !== null && aIds.has(x));
  out.order = seqA.join("\0") !== seqB.join("\0");
  return out;
}
function compose(target, source, take) {
  const props = JSON.parse(JSON.stringify(target.props ?? {}));
  if (source.props) for (const k of take.props) {
    if (k in source.props) props[k] = JSON.parse(JSON.stringify(source.props[k] ?? null));
    else delete props[k];
  }
  const taken = new Set(take.sections), added = new Set(take.added);
  const byIdT = /* @__PURE__ */ new Map();
  for (const s of target.sections) if (s.id !== null) byIdT.set(s.id, s);
  const inSource = new Set(source.sections.map((s) => s.id).filter((x) => x !== null));
  let out;
  if (take.order) {
    out = [];
    source.sections.forEach((s, i) => {
      if (s.id !== null && taken.has(s.id)) out.push({ ...s });
      else if (s.id !== null && byIdT.has(s.id)) out.push({ ...byIdT.get(s.id) });
      else if (added.has(i)) out.push({ ...s });
    });
    target.sections.forEach((s, j) => {
      if (s.id === null || inSource.has(s.id) || taken.has(s.id)) return;
      const prev = target.sections.slice(0, j).reverse().find((p) => p.id !== null && out.some((o) => o.id === p.id));
      const at = prev ? out.findIndex((o) => o.id === prev.id) + 1 : 0;
      out.splice(at, 0, { ...s });
    });
  } else {
    out = target.sections.map((s) => ({ ...s }));
    for (const id of take.sections) {
      const k = out.findIndex((o) => o.id === id);
      if (k < 0) continue;
      const src = source.sections.find((s) => s.id === id);
      if (src) out[k] = { ...src };
      else if (out[k].level > 0) out.splice(k, 1);
    }
    const placed = /* @__PURE__ */ new Map();
    for (const i of [...take.added].sort((x, y) => x - y)) {
      const s = source.sections[i];
      if (!s) continue;
      const piece = { ...s };
      let at = out[0]?.level === 0 ? 1 : 0;
      for (let j = i - 1; j >= 0; j--) {
        const p = placed.get(j) ?? (source.sections[j].id !== null ? out.find((o) => o.id === source.sections[j].id) : void 0);
        if (p) {
          at = out.indexOf(p) + 1;
          break;
        }
      }
      out.splice(at, 0, piece);
      placed.set(i, piece);
    }
  }
  const own = out.findIndex((s) => s.level === 0 && !s.entry);
  if (own > 0) out.unshift(...out.splice(own, 1));
  return { props, sections: [...out.filter((s) => !s.entry), ...out.filter((s) => s.entry)] };
}
function mapOf(text, marks) {
  const fm = frontMatterText(text), bodyStart = fm.length, props = propsOfText(text);
  let keys = null, yamlEnd = null;
  if (fm && props && fm.startsWith("---\n")) {
    yamlEnd = fm.length - (fm.endsWith("\n") ? 4 : 3);
    keys = /* @__PURE__ */ new Map();
    const region = text.slice(4, yamlEnd), lines = region.match(/[^\n]*\n|[^\n]+$/g) ?? [];
    let pos = 4, cur = null;
    const close = () => {
      if (!cur || !keys) return;
      try {
        const v = (0, import_obsidian42.parseYaml)(text.slice(cur.from, cur.to));
        const ks = v && typeof v === "object" && !Array.isArray(v) ? Object.keys(v) : [];
        if (ks.length === 1) keys.set(ks[0], { ...cur });
        else keys = null;
      } catch {
        keys = null;
      }
      cur = null;
    };
    for (const l of lines) {
      const top = /^[^\s#-]/.test(l) || /^-[^\s-]/.test(l);
      if (top) {
        close();
        cur = { from: pos, to: pos + l.length };
      } else if (cur) cur.to = pos + l.length;
      pos += l.length;
    }
    close();
    if (keys && [...keys.keys()].sort().join("\0") !== Object.keys(props).sort().join("\0")) keys = null;
  }
  const starts = [bodyStart, ...marks.map((m) => m.pos)], pieces = starts.map((s, i) => ({ from: s, to: starts[i + 1] === void 0 ? text.length : marks[i].entry ? starts[i + 1] - 1 : starts[i + 1] }));
  return { keys, yamlEnd, bodyStart, pieces };
}
var yamlOf = (k, v) => (0, import_obsidian42.stringifyYaml)({ [k]: v });
function edits(fileText, marks, file, base, db, skip) {
  const changed = diff(base, db), map = mapOf(fileText, marks), out = [], kept = takeNothing();
  const skipProps = new Set(skip.props), dbProps = db.props ?? {};
  for (const k of changed.props) {
    if (skipProps.has(k) || skip.broken || !map.keys || map.yamlEnd === null) {
      kept.props.push(k);
      continue;
    }
    const at = map.keys.get(k), has = k in dbProps;
    if (at) out.push({ from: at.from, to: at.to, insert: has ? yamlOf(k, dbProps[k]) : "" });
    else if (has) out.push({ from: map.yamlEnd, to: map.yamlEnd, insert: yamlOf(k, dbProps[k]) });
  }
  const propsDelta = out.reduce((n, e) => n + e.insert.length - (e.to - e.from), 0);
  const changedIds = new Set(changed.sections), skipSecs = new Set(skip.sections);
  const dbById = /* @__PURE__ */ new Map();
  for (const s of db.sections) if (s.id !== null) dbById.set(s.id, s);
  const baseIds = new Set(base.sections.map((s) => s.id).filter((x) => x !== null));
  const fileIds = new Set(file.sections.map((s) => s.id).filter((x) => x !== null));
  const inserts = /* @__PURE__ */ new Map();
  const lastText = file.sections.reduce((n, x, i) => x.entry ? n : i, 0);
  db.sections.forEach((s, j) => {
    if (s.id !== null && (baseIds.has(s.id) || fileIds.has(s.id))) return;
    let k = s.entry ? lastText : 0;
    for (let i = j - 1; i >= 0; i--) {
      const p = db.sections[i];
      if (s.entry && !p.entry) break;
      const fi = p.id !== null ? file.sections.findIndex((x) => x.id === p.id) : -1;
      if (fi >= 0) {
        k = fi;
        break;
      }
    }
    const l = inserts.get(k) ?? [];
    l.push(s);
    inserts.set(k, l);
  });
  let body = "";
  const newMarks = [], bodyEdits = [];
  file.sections.forEach((s, k) => {
    const at = map.pieces[k];
    let text = s.text, removed = false, mark = k > 0 && s.id !== null ? { id: s.id, level: s.level, name: s.name, pos: 0, ...s.entry ? { entry: true } : {} } : null;
    if (s.id !== null && changedIds.has(s.id)) {
      if (skipSecs.has(s.id)) kept.sections.push(s.id);
      else {
        const now = dbById.get(s.id);
        if (now) {
          text = now.text;
          if (mark) {
            mark.level = now.level;
            mark.name = now.name;
          }
        } else if (k > 0) {
          text = "";
          mark = null;
          removed = true;
        }
      }
    }
    if (s.entry && !removed) body += "\n";
    if (mark) {
      mark.pos = body.length;
      newMarks.push(mark);
    }
    body += text;
    if (removed && s.entry) bodyEdits.push({ from: at.from - 1, to: at.to, insert: "" });
    else if (text !== s.text) bodyEdits.push({ from: at.from, to: at.to, insert: text });
    for (const n of inserts.get(k) ?? []) {
      const sep = n.entry ? "\n" : "";
      body += sep;
      if (n.id) newMarks.push({ id: n.id, level: n.level, name: n.name, pos: body.length, ...n.entry ? { entry: true } : {} });
      body += n.text;
      bodyEdits.push({ from: at.to, to: at.to, insert: sep + n.text });
    }
  });
  out.push(...bodyEdits);
  const bodyStartAfter = map.bodyStart + propsDelta;
  for (const m of newMarks) m.pos += bodyStartAfter;
  if (changed.order) kept.order = true;
  for (const e of out) {
    const old = fileText.slice(e.from, e.to);
    let a = 0, b = 0;
    while (a < old.length && a < e.insert.length && old[a] === e.insert[a]) a++;
    while (b < old.length - a && b < e.insert.length - a && old[old.length - 1 - b] === e.insert[e.insert.length - 1 - b]) b++;
    e.insert = e.insert.slice(a, e.insert.length - b);
    e.from += a;
    e.to -= b;
  }
  for (let i = out.length - 1; i >= 0; i--) if (out[i].from === out[i].to && !out[i].insert) out.splice(i, 1);
  out.sort((x, y) => x.from - y.from || x.to - y.to);
  for (let i = 1; i < out.length; i++) if (out[i].from < out[i - 1].to) return { edits: [], marks: [...marks], kept: takeAll(changed), changed };
  return { edits: out, marks: newMarks, kept, changed };
}
function applyEdits(text, es) {
  let out = text;
  for (const e of [...es].sort((x, y) => y.from - x.from || y.to - x.to)) out = out.slice(0, e.from) + e.insert + out.slice(e.to);
  return out;
}

// src/concepts/transactions/TransactionManager.ts
function sortSteps(steps) {
  const group = (s) => s.a === null ? s.rank >= 0 ? 0 : 1 : s.rank >= 0 ? 3 : 2;
  return steps.sort((x, y) => group(x) - group(y) || (group(x) === 0 ? y.rank - x.rank : x.rank - y.rank));
}
var PENDING = "pending_notes";
var errorText = (e) => e instanceof Error ? e.message : String(e);
var keyText = (t, k) => `${t}|${JSON.stringify(k)}`;
var sameRow = (b, a) => b === null || a === null ? b === a : Object.keys(a).every((c) => b[c] === a[c]);
function problemOf(e) {
  const m = errorText(e);
  const rule = m.match(/^(C-[\w-]+):/)?.[1];
  if (rule) return { rule, id: "", message: `Not allowed (${m}).` };
  const generic = [[/CHECK constraint failed: trim\(title\)|NOT NULL constraint failed: \w+\.title$/, "C-has-title"], [/FOREIGN KEY constraint failed/, "C-link-ends-exist"], [/UNIQUE constraint failed: \w+\.(from_id|to_id)$/, "C-how-many"], [/UNIQUE constraint failed|PRIMARY KEY/, "C-unique-id"], [/CHECK constraint failed|NOT NULL constraint failed|cannot store/, "C-property-type"]];
  for (const [re, r] of generic) if (re.test(m)) return { rule: r, id: "", message: `Not allowed (${r}: ${m}).` };
  return null;
}
var TransactionManager = class {
  // the frontend's progress notice
  constructor(plugin, database, layout) {
    this.locks = new EditorLocks();
    // round 4, phase 3: a write changed a section's name or removed / brought back a section: links to sections are drawn again
    this.sectionsRenamed = false;
    this.written = /* @__PURE__ */ new Map();
    // path -> the text this manager last wrote there (its own change events are not read back)
    this.tail = Promise.resolve();
    this.running = null;
    this.queued = 0;
    // for the checks
    this.log = [];
    this.onProgress = null;
    this.plugin = plugin;
    this.database = database;
    this.layout = layout;
    this.rows = new NoteRows(layout, plugin.store);
    this.links = new LinkIndex(database, layout, (id) => plugin.store.schema.idRe.test(id));
  }
  // ---------- the queue ----------
  queue(title, fn) {
    this.queued++;
    const p = this.tail.then(async () => {
      this.queued--;
      this.running = title;
      const start = performance.now();
      try {
        return await fn();
      } finally {
        this.running = null;
        this.log.push({ title, start, end: performance.now() });
        if (this.log.length > 200) this.log.shift();
      }
    });
    this.tail = p.catch(() => void 0);
    return p;
  }
  run(transaction) {
    return this.queue(transaction.title, () => this.runNow(transaction));
  }
  // ---------- reading and writing notes ----------
  readText(path) {
    const ad = this.plugin.app.vault.adapter;
    if (!(ad instanceof import_obsidian43.FileSystemAdapter)) throw new Error("the vault is not a folder on this computer");
    try {
      return nodeFs3.readFileSync(ad.getFullPath(path), "utf8");
    } catch (e) {
      if (e.code === "ENOENT") return null;
      throw e;
    }
  }
  // every open editor with typing not yet saved is saved, and Obsidian's index of it awaited (at most 2 s)
  async flush() {
    const views = [];
    this.plugin.app.workspace.iterateAllLeaves((l) => {
      if (l.view instanceof import_obsidian43.MarkdownView && l.view.file) views.push(l.view);
    });
    const saved = [], waits = [];
    for (const v of views) {
      const f = v.file;
      if (!f) continue;
      const disk = this.readText(f.path);
      if (disk === null || v.getViewData() === disk) continue;
      const w = this.plugin.awaitIndexed(f.path);
      await v.save();
      if (this.readText(f.path) === disk) {
        this.plugin.resolveWaiters(f.path);
        continue;
      }
      saved.push(f.path);
      waits.push(w);
    }
    if (waits.length) await Promise.race([Promise.all(waits), sleep(2e3)]);
    if (saved.length) this.plugin.note("tx-flushed", saved);
    return saved;
  }
  // text null = the note should not exist (throws TrashFailed when the system trash refuses it)
  async putText(path, text, id) {
    const vault = this.plugin.app.vault, f = vault.getAbstractFileByPath(path);
    if (text === null) this.written.delete(path);
    else this.written.set(path, text);
    if (text === null) {
      if (f instanceof import_obsidian43.TFile) {
        if (!await this.plugin.app.fileManager.trashFile(f)) throw new TrashFailed(path, this.plugin.titleOf(id));
      } else if (await vault.adapter.exists(path)) await vault.adapter.remove(path);
      return;
    }
    if (f instanceof import_obsidian43.TFile) {
      await vault.modify(f, text);
      return;
    }
    const folder = path.split("/").slice(0, -1).join("/");
    if (folder && !vault.getAbstractFileByPath(folder)) {
      try {
        await vault.createFolder(folder);
      } catch {
      }
    }
    if (await vault.adapter.exists(path)) await vault.adapter.write(path, text);
    else await vault.create(path, text);
  }
  // a note the system trash refuses goes into NOT_REMOVED (a hidden folder, out of Obsidian's sight)
  async moveAside(path) {
    const ad = this.plugin.app.vault.adapter, name = path.split("/").pop(), dot = name.lastIndexOf(".");
    const base = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : "";
    try {
      if (!await ad.exists(NOT_REMOVED)) await ad.mkdir(NOT_REMOVED);
      let to = `${NOT_REMOVED}/${name}`;
      for (let n = 2; await ad.exists(to); n++) to = `${NOT_REMOVED}/${base} ${n}${ext}`;
      await ad.rename(path, to);
      this.plugin.note("not-removed", { path, to });
      return to;
    } catch (e) {
      console.error("PN: could not move aside", path, e);
      return null;
    }
  }
  // a working copy's rows imported (WorkingCopies, inside the queue): its database rows made equal to `rows` in one SQLite
  // transaction, outside the Undo history; `inside` runs in the same transaction (the working copy's metadata). Throws
  // the database's refusal (nothing written)
  importRows(id, rows, inside) {
    return this.database.transaction(() => {
      const out = this.applyImport(id, rows);
      inside?.();
      return out;
    }, { deferForeignKeys: true });
  }
  // inside a SQLite transaction: a note's rows made equal to `rows`; the steps taken
  applyImport(id, rows) {
    return this.applyNotes([{ id, rows }]);
  }
  // the same for several notes at once (round 3, phase 4: a commit with the other notes it changes): every step worked
  // out first, then written in the order an action's are (links removed, objects removed, objects written, links
  // written), so the steps' reverse (Undo) can be written too: e.g. a next action is put back only after its task is
  // open again (C-next-action-in-project)
  applyNotes(notes) {
    const steps = [];
    for (const { id, rows } of notes) {
      const want = new Set(rows.map((r) => keyText(r.table, r.key)));
      for (const r of this.databaseRowsOf(id)) if (!want.has(keyText(r.table, r.key))) steps.push({ t: r.table, k: r.key, b: r.row, a: null, rank: this.rankOf(r.table) });
      for (const r of rows) {
        const b = this.dbRow(r.table, r.key);
        if (!sameRow(b, r.row)) steps.push({ t: r.table, k: r.key, b, a: r.row, rank: this.rankOf(r.table) });
      }
    }
    const out = sortSteps(steps).map(({ t, k, b, a }) => ({ t, k, b, a }));
    this.applyRows(out);
    return out;
  }
  // a row as the history keeps it: an object row without `body` (round 3, phase 3: SQLite's search cache, kept from the
  // sections; never written by the plugin, never part of a step)
  dbRow(t, k) {
    const r = this.database.row(t, k);
    return r ? this.withoutCache(t, r) : null;
  }
  withoutCache(t, r) {
    if (!this.layout.object(t) || !("body" in r)) return r;
    const { body: _cache, ...rest } = r;
    void _cache;
    return rest;
  }
  // a working copy's rows checked by the database and nothing kept (a save). Throws the database's refusal. Round 3,
  // phase 4 (decision 7): with the other notes the commit would change (`others`), in the same rolled-back transaction
  checkRows(id, rows, others = []) {
    this.database.check(() => {
      this.applyNotes([{ id, rows }, ...others]);
    });
  }
  // a working copy committed (WorkingCopies, inside the queue): its rows made equal to its text's, a history entry (one
  // Undo step; its note step is the file's text before and after, written back by Undo / Redo only while the file
  // exists) and the working copy's metadata (`inside`), in one SQLite transaction. No note is written: the file already
  // says it. Rows unchanged: no history entry. Throws the database's refusal (nothing written)
  // Round 3, phase 4 (decision 7): `others` are the other notes the commit changes (the relationship hooks an action runs:
  // a next action cleared), written in the same SQLite transaction and the same history entry (one Undo step)
  commitText(c, inside) {
    const r = this.database.transaction(() => {
      const steps = this.applyNotes([{ id: c.id, rows: c.rows }, ...c.others ?? []]), notes = [{ id: c.id, path: c.path, before: c.before, after: c.after }];
      let n = null;
      const touched = this.touched(steps);
      for (const o of c.others ?? []) if (touched.has(o.id)) notes.push({ id: o.id, path: o.path, before: o.before, after: o.after });
      if (steps.length) {
        const changes = { rows: steps, notes };
        n = this.database.addHistory({ at: nowStamp(), title: c.title, kind: "commit", undo_of: null, changes: JSON.stringify(changes) });
      }
      inside?.();
      return { n, steps };
    }, { deferForeignKeys: true });
    this.plugin.store.reload(this.touched(r.steps));
    if (r.n !== null) this.database.trimHistory(Math.max(1, Number(this.plugin.settings.undoHistory) || 100));
    this.plugin.store.version++;
    this.redrawSectionLinks();
    this.plugin.note("committed", { title: c.title, n: r.n, rows: r.steps.length });
    return r;
  }
  touchedIds(steps) {
    return [...this.touched(steps)];
  }
  // the text a change starts from: a note the database holds as the database has it (round 3, phase 3: never its file,
  // whose modified pieces are not committed), else its file (a page), else none
  baseText(id, path) {
    if (this.plugin.workingCopies.inDatabase(id)) return this.plugin.store.databaseText(id);
    return this.readText(path);
  }
  // a note step touches a file when the note has one, or when it is a note the database does not hold (a page)
  writesFile(s) {
    const exists = this.plugin.app.vault.getAbstractFileByPath(s.path) instanceof import_obsidian43.TFile || this.readText(s.path) !== null;
    if (s.after === null) return exists;
    return exists || !this.plugin.workingCopies.managedText(s.id, s.after);
  }
  // the IDs whose rows these steps change: objects, the notes holding pointers, link notes
  touched(steps) {
    const ids = /* @__PURE__ */ new Set();
    for (const s of steps) {
      const note = this.noteOfStep(s);
      if (note !== null) {
        ids.add(note);
        continue;
      }
      if (s.k.id !== void 0) {
        ids.add(String(s.k.id));
        continue;
      }
      if (this.layout.link(s.t)?.linkNote) {
        for (const r of [s.b, s.a]) if (r?.link_note) ids.add(String(r.link_note));
      } else ids.add(String(s.k.from_id));
    }
    return ids;
  }
  // the note a section row belongs to (null: not a section row)
  noteOfStep(s) {
    if (s.t !== SECTIONS) return null;
    const r = s.a ?? s.b;
    return typeof r?.note === "string" ? r.note : null;
  }
  // ---------- one transaction ----------
  async runNow(transaction) {
    const base = { title: transaction.title, notes: transaction.notes, notStored: [] };
    if (transaction.isEmpty()) return { ok: true, empty: true, ...base };
    const locked = [];
    const lock = () => {
      const add = [...transaction.changes.values()].map((c) => c.path).filter((p) => !locked.includes(p));
      this.locks.lock(add);
      locked.push(...add);
    };
    try {
      lock();
      if (!this.plugin.debug.skipFlush) await this.flush();
      const changes = [...transaction.changes.values()], wc = this.plugin.workingCopies;
      if (transaction.options.pending && changes.every((c) => c.kind === "modify" && wc.entries.has(c.path))) return await this.editFiles(transaction);
      await this.plugin.rules.beforeCommit(transaction);
      lock();
      if (wc.commitTouched([...transaction.changes.values()], (c, cur) => this.textAfter(c, cur))) await wc.patchAll();
      if (!transaction.options.raw) {
        const bad = this.plugin.rules.constraints(transaction.view(), transaction);
        if (bad.length) {
          this.plugin.note("refused", bad);
          return { ok: false, why: "refused", problems: bad };
        }
        if (!await this.plugin.rules.expectations(transaction.view(), transaction)) return { ok: false, why: "back", back: true };
      }
      let plan;
      try {
        plan = await this.plan(transaction);
      } catch (e) {
        return { ok: false, why: "failed", title: transaction.title, error: errorText(e), trashFailed: false, rollback: { conflicts: [], moved: [] } };
      }
      const r = await this.commit(plan, { title: transaction.title, kind: transaction.options.kind || "action", undoOf: transaction.options.undoOf ? Number(transaction.options.undoOf) : null });
      if (!r.ok) return r;
      for (const [rule, id] of transaction.exceptions) this.plugin.rules.addException(rule, id);
      return { ...r, notes: transaction.notes, notStored: plan.notStored };
    } finally {
      this.locks.unlock(locked);
    }
  }
  // a `pending` transaction: each open note's file edited as the change leaves it, then checked (no commit, no history)
  // (round 4, phase 2: on the file's text with its marker lines, written back with its marks; a file whose text the
  // plugin does not know is left alone)
  async editFiles(transaction) {
    const paths = [], wc = this.plugin.workingCopies;
    for (const c of this.order(transaction)) {
      const cur = wc.markedText(c.path);
      if (cur === null) continue;
      const after = this.textAfter(c, cur);
      if (after === null || after === cur) continue;
      await wc.writeMarked(c.path, after, c.id);
      paths.push(c.path);
    }
    for (const p of paths) {
      const t = wc.markedText(p);
      if (t !== null) wc.validate(p, t);
    }
    this.plugin.note("tx-pending", { title: transaction.title, files: paths });
    return { ok: true, title: transaction.title, notes: transaction.notes, notStored: [] };
  }
  // the commit order of the notes: link-note creates, edits, main-note creates, main-note trashes, link-note trashes
  order(transaction) {
    const rank2 = (c) => c.kind === "create" ? c.link ? 0 : 2 : c.kind === "modify" ? 1 : c.link ? 4 : 3;
    return [...transaction.changes.values()].filter((c) => c.kind !== "modify" || c.frontMatterOperations.length || c.bodyOps.length).sort((a, b) => rank2(a) - rank2(b));
  }
  // the properties of a note's text (null when it has none, or they cannot be read)
  propertiesOf(text) {
    if (text === null) return null;
    const info = (0, import_obsidian43.getFrontMatterInfo)(text);
    if (!info.exists) return null;
    try {
      const v = (0, import_obsidian43.parseYaml)(info.frontmatter);
      return v && typeof v === "object" && !Array.isArray(v) ? v : null;
    } catch {
      return null;
    }
  }
  // a note's text as the change leaves it: properties rewritten as Obsidian's processFrontMatter does (only when they
  // change), then the body edits
  textAfter(c, cur) {
    if (c.kind === "trash") return null;
    if (c.kind === "create") return `---
${(0, import_obsidian43.stringifyYaml)(c.frontMatter)}---
${c.body}`;
    if (cur === null) throw new Error(`${c.path} is gone`);
    let text = cur;
    if (c.frontMatterOperations.length) {
      const info = (0, import_obsidian43.getFrontMatterInfo)(cur), m = info.exists ? (0, import_obsidian43.parseYaml)(info.frontmatter) ?? {} : {}, was = JSON.stringify(m);
      for (const fn of c.frontMatterOperations) fn(m);
      if (JSON.stringify(m) !== was) text = info.exists ? cur.slice(0, info.from) + (0, import_obsidian43.stringifyYaml)(m) + cur.slice(info.to) : `---
${(0, import_obsidian43.stringifyYaml)(m)}---
${cur}`;
    }
    if (c.bodyOps.length) {
      const p = frontMatterText(text);
      let b = text.slice(p.length);
      for (const fn of c.bodyOps) b = fn(b);
      text = p + b;
    }
    return text;
  }
  typeOfProperties(id, fm) {
    const s = this.plugin.store.schema;
    if (s.isSingleton(id)) return fm?.type === s.singletons[id].type ? s.singletons[id].type : null;
    return typeof fm?.type === "string" ? fm.type : null;
  }
  // the rows the database holds for a note: its object row, the pointers it holds, or a link note's link
  databaseRowsOf(id) {
    const out = [], t = this.database.typeOf(id), ot = t ? this.layout.objectOfType(t) : null;
    if (ot) {
      const r = this.dbRow(ot.name, { id });
      if (r) out.push({ table: ot.name, key: { id }, row: r, rank: -1 });
    }
    for (const [i, l] of this.layout.links.entries()) for (const r of this.database.rowsWhere(l.name, l.linkNote ? "link_note" : "from_id", id)) out.push({ table: l.name, key: { from_id: r.from_id, to_id: r.to_id }, row: r, rank: i });
    const rank2 = this.layout.rankOf(SECTIONS);
    for (const s of this.database.sectionsOf(id)) out.push({ table: SECTIONS, key: { id: s.id }, row: { ...s }, rank: rank2 });
    return out;
  }
  rankOf(table) {
    return this.layout.rankOf(table);
  }
  // the notes' texts and the row steps of a transaction, worked out before anything is written
  async plan(transaction) {
    const store = this.plugin.store, notes = [], post = /* @__PURE__ */ new Map();
    for (const c of this.order(transaction)) {
      const cur = c.kind === "create" ? this.readText(c.path) : this.baseText(c.id, c.path);
      if (c.kind === "create" && cur !== null) throw new Error(`${c.path} already exists`);
      if (c.kind === "trash" && cur === null) throw new Error(`${c.path} is gone`);
      const after2 = this.textAfter(c, cur);
      post.set(c.id, { fm: c.kind === "create" ? c.frontMatter : this.propertiesOf(after2), text: after2, pre: this.propertiesOf(cur), preText: cur, path: c.path, kind: c.kind });
      if (after2 !== cur) notes.push({ id: c.id, path: c.path, before: cur, after: after2 });
    }
    const typeOf = (id) => {
      const p = post.get(id);
      if (p) return this.typeOfProperties(id, p.fm);
      if (!store.exists(id)) return null;
      return this.typeOfProperties(id, store.frontMatter(id)) ?? this.database.typeOf(id);
    };
    const consider = /* @__PURE__ */ new Map(), after = /* @__PURE__ */ new Map(), notStored = [], dropped = [];
    const add = (r) => {
      const ks = keyText(r.table, r.key);
      consider.set(ks, { t: r.table, k: r.key });
      after.set(ks, r.row);
    };
    const own = (r) => consider.set(keyText(r.table, r.key), { t: r.table, k: r.key });
    const bridge = /* @__PURE__ */ new Map(), bridgeRows = [], bridgedOf = /* @__PURE__ */ new Map();
    const importNow = async (id, fm, text, path) => {
      if (this.database.exists(id) || bridge.has(keyText("?", { id })) || text === null) return;
      const rows = this.rows.rowsOf(id, path, fm, text, typeOf).rows, obj = rows.find((r) => r.rank === -1);
      if (!obj) return;
      const own2 = [obj, ...rows.filter((r) => r.table === SECTIONS)];
      for (const r of own2) {
        bridge.set(keyText(r.table, r.key), r.row);
        bridgeRows.push(r);
      }
      bridge.set(keyText("?", { id }), obj.row);
      bridgedOf.set(id, own2);
    };
    for (const [id, p] of post) if (p.kind !== "create" && p.pre) await importNow(id, p.pre, p.preText, p.path);
    for (const [id, p] of post) {
      const br = bridgedOf.get(id);
      const nr = this.rows.rowsOf(id, p.path, p.fm, p.text ?? "", typeOf);
      if (nr.problem) {
        notStored.push({ id, problem: nr.problem });
        continue;
      }
      dropped.push(...nr.dropped.map((d) => `${id} ${d}`));
      for (const r of [...this.databaseRowsOf(id), ...br ?? []]) own(r);
      for (const r of nr.rows) add(r);
      if (p.fm === null && p.kind === "trash") for (const [i, l] of this.layout.links.entries()) for (const col of ["from_id", "to_id"]) for (const r of this.database.rowsWhere(l.name, col, id)) own({ table: l.name, key: { from_id: r.from_id, to_id: r.to_id }, row: r, rank: i });
      if (p.kind === "create" && nr.table && "columns" in nr.table) for (const l of this.layout.links) {
        for (const e of [...store.incoming.get(l.name)?.get(id) || [], ...store.outgoing.get(l.name)?.get(id) || []]) {
          const holder = e.via || e.from;
          if (transaction.changes.has(holder)) continue;
          const r = this.rows.linkRow(l, e, typeOf, e.via ? store.frontMatter(e.via) ?? null : null);
          if (r && typeof r !== "string") add(r);
        }
      }
    }
    const present = new Set([...post].filter(([, p]) => p.kind !== "trash" && p.fm).map(([id]) => id));
    for (const [ks, row] of after) {
      if (!ks.includes('"from_id"')) continue;
      for (const end of [String(row.from_id), String(row.to_id)]) {
        if (present.has(end) || this.database.exists(end)) continue;
        const f = store.file(end);
        if (f) await importNow(end, store.frontMatter(end), await this.plugin.app.vault.cachedRead(f), f.path);
      }
    }
    const steps = [];
    for (const [ks, { t, k }] of consider) {
      const b = bridge.get(ks) ?? this.dbRow(t, k), a = after.get(ks) ?? null;
      if (!sameRow(b, a)) steps.push({ t, k, b, a, rank: this.rankOf(t) });
    }
    return { notes, rows: sortSteps(steps).map(({ t, k, b, a }) => ({ t, k, b, a })), bridge: bridgeRows, notStored, dropped };
  }
  // round 4, phase 3 (decision 11): the notes whose text the steps change get their link index rows made again from the
  // text the steps leave (inside the same SQLite transaction, also for a dry run or a rolled-back read)
  applyRows(steps) {
    for (const s of steps) {
      if (s.a === null) this.database.remove(s.t, s.k);
      else this.database.put(s.t, s.k, s.a);
    }
    this.links.rebuild(this.links.notesOf(steps));
    if (steps.some((s) => s.t === SECTIONS && (s.a === null || s.b === null || s.a.name !== s.b.name))) this.sectionsRenamed = true;
  }
  // after a write that is kept: links to sections drawn again when a section's name changed or a section went or came back
  redrawSectionLinks() {
    if (!this.sectionsRenamed) return;
    this.sectionsRenamed = false;
    this.plugin.redrawSectionLinks();
  }
  inverse(c) {
    return { rows: [...c.rows].reverse().map((s) => ({ t: s.t, k: s.k, b: s.a, a: s.b })), notes: [...c.notes].reverse().map((s) => ({ ...s, before: s.after, after: s.before })) };
  }
  // steps 4 and 5: the rows in one SQLite transaction, then the notes from it
  async commit(plan, h) {
    const debug = this.plugin.debug, changes = { rows: plan.rows, notes: plan.notes };
    let n;
    try {
      n = this.database.transaction(() => {
        for (const r of plan.bridge) this.database.put(r.table, r.key, r.row);
        this.links.rebuild(this.links.notesOf(plan.bridge.map((r) => ({ t: r.table, k: r.key, a: r.row }))));
        this.applyRows(plan.rows);
        const id = this.database.addHistory({ at: nowStamp(), title: h.title, kind: h.kind, undo_of: h.undoOf, changes: JSON.stringify(changes) });
        if (h.undoOf !== null) this.database.setUndoneBy(h.undoOf, id);
        this.database.setMeta(PENDING, String(id));
        if (debug.spinInDbMs) {
          const ms = debug.spinInDbMs;
          debug.spinInDbMs = 0;
          nodeFs3.writeFileSync(`${this.database.path}.spinning`, String(Date.now()));
          const until = Date.now() + ms;
          while (Date.now() < until) {
          }
        }
        return id;
      }, { deferForeignKeys: true });
      this.plugin.store.reload(this.touched([...plan.bridge.map((r) => ({ t: r.table, k: r.key, a: r.row })), ...plan.rows]));
    } catch (e) {
      const p = problemOf(e);
      if (p) {
        this.plugin.note("refused", [p]);
        return { ok: false, why: "refused", problems: [p] };
      }
      console.error("PN transaction: database write failed", e);
      return { ok: false, why: "failed", title: h.title, error: errorText(e), trashFailed: false, rollback: { conflicts: [], moved: [] } };
    }
    const written = [], waits = [], total = plan.notes.length;
    this.plugin.busy = (this.plugin.busy || 0) + 1;
    try {
      for (const [i, s] of plan.notes.entries()) {
        if (total >= 200 && i % 50 === 0) this.onProgress?.(h.title, i, total);
        if (debug.failAtStep === i + 1) {
          debug.failAtStep = 0;
          throw new Error(`Injected failure at step ${i + 1}`);
        }
        if (debug.pauseAtStep === i + 1) {
          debug.pauseAtStep = 0;
          this.plugin.note("tx-paused", { n, step: i + 1 });
          await sleep(debug.pauseMs || 6e4);
        }
        if (!this.writesFile(s)) continue;
        if (s.after !== null && this.plugin.workingCopies.entries.has(s.path) && this.plugin.workingCopies.inDatabase(s.id)) {
          await this.plugin.workingCopies.patch(s.path);
          continue;
        }
        if (s.after !== null) waits.push(this.plugin.awaitIndexed(s.path));
        await this.putText(s.path, s.after, s.id);
        written.push(s);
      }
    } catch (e) {
      if (total >= 200) this.onProgress?.(h.title, null, total);
      this.plugin.busy--;
      for (const s of plan.notes.slice(written.length)) this.plugin.resolveWaiters(s.path);
      const rollback = await this.putBack(written);
      try {
        this.database.transaction(() => {
          this.applyRows(this.inverse(changes).rows);
          if (h.undoOf !== null) this.database.setUndoneBy(h.undoOf, null);
          this.database.deleteHistory(n);
          this.database.deleteMeta(PENDING);
        }, { deferForeignKeys: true });
        this.plugin.store.reload(this.touched(plan.rows));
        await this.plugin.workingCopies.patchAll();
      } catch (e2) {
        console.error("PN transaction: could not take the rows back; the notes are written again at the next start", e2);
      }
      this.plugin.note("tx-rolledback", { title: h.title, error: errorText(e), rollback });
      return { ok: false, why: "failed", title: h.title, error: errorText(e), trashFailed: e instanceof TrashFailed, rollback };
    }
    if (total >= 200) this.onProgress?.(h.title, null, total);
    this.plugin.busy--;
    this.plugin.workingCopies.afterWrite(written, plan.notStored);
    await this.plugin.workingCopies.patchAll();
    this.database.deleteMeta(PENDING);
    this.database.trimHistory(Math.max(1, Number(this.plugin.settings.undoHistory) || 100));
    await Promise.race([Promise.all(waits), sleep(4e3)]);
    this.plugin.store.version++;
    this.plugin.bump();
    this.redrawSectionLinks();
    this.plugin.note("tx", { title: h.title, n, notes: plan.notes.length, files: written.length, rows: plan.rows.length, bridge: plan.bridge.length });
    return { ok: true, n, title: h.title, notes: [], notStored: [] };
  }
  // the notes written so far put back, newest first, only where a note is as the step left it
  async putBack(written) {
    const conflicts = [], moved = [];
    for (const s of [...written].reverse()) {
      const cur = this.readText(s.path);
      if (cur === s.before) continue;
      if (cur !== s.after) {
        conflicts.push(s.path);
        continue;
      }
      try {
        await this.putText(s.path, s.before, s.id);
      } catch (e) {
        if (!(e instanceof TrashFailed)) throw e;
        if (await this.moveAside(s.path)) moved.push(s.path);
        else conflicts.push(s.path);
      }
    }
    return { conflicts, moved };
  }
  // ---------- at start-up: notes left unwritten by a crash are written from the history entry ----------
  recover() {
    return this.queue("recover", async () => {
      const p = this.database.meta(PENDING);
      if (!p) return null;
      const h = this.database.historyRow(Number(p));
      if (!h) {
        this.database.deleteMeta(PENDING);
        return null;
      }
      const c = JSON.parse(h.changes), written = [], conflicts = [];
      for (const s of c.notes) {
        if (s.after !== null && this.plugin.workingCopies.entries.has(s.path) && this.plugin.workingCopies.inDatabase(s.id)) continue;
        if (!this.writesFile(s) || this.readText(s.path) === s.after) continue;
        try {
          await this.putText(s.path, s.after, s.id);
          written.push(s.path);
        } catch (e) {
          console.error("PN recover", s.path, e);
          conflicts.push(s.path);
        }
      }
      written.push(...await this.plugin.workingCopies.patchAll());
      this.database.deleteMeta(PENDING);
      this.plugin.note("recovered", { n: h.n, written, conflicts });
      return { title: h.title, written, conflicts };
    });
  }
  // ---------- Undo / Redo from the history table ----------
  undo(n) {
    return this.queue("undo", async () => {
      const h = this.database.historyRow(n);
      if (!h) return { ok: false, why: "nothing" };
      const kind = h.kind === "undo" ? "redo" : "undo", entry = { n, title: h.title, kind: h.kind };
      const c = JSON.parse(h.changes), paths = c.notes.map((s) => s.path);
      this.locks.lock(paths);
      try {
        await this.flush();
        for (const s of c.rows) if (!sameRow(this.database.row(s.t, s.k), s.a)) {
          const id = this.noteOfStep(s) ?? String(s.k.id ?? s.k.from_id ?? s.k.section);
          return { ok: false, why: "changed", title: h.title, what: this.plugin.titleOf(id), entry };
        }
        const inv = this.inverse(c);
        const typed = this.typedOver(inv);
        if (typed) return { ok: false, why: "typed", title: h.title, what: typed.what, pieces: typed.pieces, entry };
        for (const s of c.notes) if (!(this.plugin.workingCopies.entries.has(s.path) && this.plugin.workingCopies.inDatabase(s.id)) && this.changedSince(s)) return { ok: false, why: "changed", title: h.title, what: this.plugin.titleOf(s.id), entry };
        const r = await this.commit({ ...inv, bridge: [], notStored: [], dropped: [] }, { title: kind === "redo" ? h.title.replace(/^Undo: /, "") : `Undo: ${h.title}`, kind, undoOf: n });
        return r.ok ? { ...r, entry } : r.why === "failed" ? { ...r, title: h.title, entry } : r;
      } finally {
        this.locks.unlock(paths);
      }
    });
  }
  // round 3, phase 3: the first open note whose file has typing (modified pieces) in a piece these row steps would change,
  // with those pieces; null when there is none. Worked out on the database as the steps would leave it (a dry run,
  // nothing kept). A note the steps remove (Undo of a create) is not asked: it goes with its file and the typing in it
  typedOver(c) {
    const wc = this.plugin.workingCopies, ids = this.touched(c.rows);
    for (const id of [...ids]) {
      const t = wc.taskOfEntry(id);
      if (t) ids.add(t);
    }
    for (const id of ids) {
      const e = wc.entryOf(id);
      if (!e || !wc.inDatabase(id)) continue;
      const removed = c.rows.some((s) => s.a === null && s.k.id === id && !!this.layout.object(s.t));
      if (removed) continue;
      const text = wc.markedText(e.path);
      if (text === null) continue;
      const m = wc.modifiedOf(e, text);
      if (!m.props.length && !m.sections.length && !m.added.length && !m.order && !m.broken) continue;
      const now = wc.dbPieces(id);
      let after = null;
      try {
        after = this.database.peek(() => {
          this.applyRows(c.rows);
          return wc.dbPieces(id);
        });
      } catch {
        continue;
      }
      if (!now || !after) continue;
      const p = diff(now, after), file = wc.filePieces(e, text);
      const props = p.props.filter((k) => m.broken || m.props.includes(k)), secs = p.sections.filter((x) => m.sections.includes(x));
      const added = p.added.length && m.added.some((i) => after.sections.some((s, j) => p.added.includes(j) && s.name === file.sections[i]?.name));
      if (props.length || secs.length || added) return { what: this.plugin.titleOf(id), pieces: [...props, ...secs.map((x) => `\xA7${pieceLabel(now.sections.find((s) => s.id === x))}`), ...added ? ["\xA7(new)"] : []] };
    }
    return null;
  }
  // a note an Undo would write is not as the action left it. A working copy is judged by its rows (checked before) and
  // by being in step with them (not blocked); a closed one has no file to judge; other notes by their text
  changedSince(s) {
    const wc = this.plugin.workingCopies, e = wc.entries.get(s.path), cur = e ? wc.markedText(s.path) : this.readText(s.path);
    if (e) return e.state !== "clean" || cur !== e.base;
    if (cur === null) return s.after !== null && !wc.managedText(s.id, s.after);
    if (s.after !== null && wc.managedText(s.id, s.after)) return false;
    return cur !== s.after;
  }
  lastUndoable() {
    const h = this.database.historyRows();
    for (let i = h.length - 1; i >= 0; i--) {
      const e = h[i];
      if (e.kind !== "undo" && e.undone_by === null) return e.n;
    }
    return null;
  }
  // newest first: redos are skipped, an undo not yet redone is the answer, an action not undone ends the search (a new
  // action after an undo means there is nothing to redo)
  lastRedoable() {
    const h = this.database.historyRows();
    for (let i = h.length - 1; i >= 0; i--) {
      const e = h[i];
      if (e.kind === "redo") continue;
      if (e.kind === "undo") {
        if (e.undone_by === null) return e.n;
        continue;
      }
      if (e.undone_by === null) return null;
    }
    return null;
  }
  historyEntries() {
    return this.database.historyRows().map((h) => {
      const c = JSON.parse(h.changes);
      return { id: String(h.n), title: h.title, at: h.at, kind: h.kind, undoOf: h.undo_of === null ? null : String(h.undo_of), steps: c.notes.map((s) => ({ path: s.path, before: s.before, after: s.after })), ...h.undone_by === null ? {} : { undoneBy: String(h.undone_by) } };
    });
  }
  pending() {
    const p = this.database.meta(PENDING);
    return p ? [p] : [];
  }
};

// src/concepts/WorkingCopies.ts
var import_obsidian44 = require("obsidian");
var import_crypto = require("crypto");
var import_state6 = require("@codemirror/state");
function structuralOf(text) {
  const p = propsOfText(text);
  if (p) return stable(p);
  const info = (0, import_obsidian44.getFrontMatterInfo)(text);
  return `unreadable:${info.exists ? info.frontmatter : ""}`;
}
function intersect(a, b, aSrc, bSrc) {
  const hs = new Set(b.added.map((i) => bSrc?.sections[i]?.name ?? "\0"));
  return { props: a.props.filter((k) => b.props.includes(k)), sections: a.sections.filter((x) => b.sections.includes(x)), added: a.added.filter((i) => hs.has(aSrc?.sections[i]?.name ?? "")), order: false };
}
var minus = (a, b) => ({ props: a.props.filter((k) => !b.props.includes(k)), sections: a.sections.filter((x) => !b.sections.includes(x)), added: [], order: a.order && !b.order });
var problemOfText = (s) => {
  const m = s.match(/^(C-[\w-]+):\s*(.*)$/);
  return m ? { rule: m[1], message: m[2] } : { rule: "C-property-type", message: s };
};
var hashOf = (text) => (0, import_crypto.createHash)("sha1").update(text, "utf8").digest("hex");
var str = (v) => typeof v === "string" ? v : "";
var OUTSIDE = { rule: "C-outside", message: "this file no longer matches what Project Notebook last saved (changed outside the plugin)" };
var WorkingCopies = class {
  // for the checks
  constructor(plugin, database, layout) {
    this.entries = /* @__PURE__ */ new Map();
    this.opening = /* @__PURE__ */ new Map();
    // paths not to close now: written for an open that has not reached its tab yet, or a view still saving them as it closes
    this.tried = /* @__PURE__ */ new Map();
    // path -> the text last imported or refused (the same save is not imported twice)
    this.noticed = /* @__PURE__ */ new Map();
    // path -> the blocked text a "kept" notice was shown for
    this.lastChecked = /* @__PURE__ */ new Map();
    // path -> the structural pieces (structuralOf) of the text last checked (a dry run or a commit)
    this.known = /* @__PURE__ */ new Map();
    // round 4: path -> the marks of the file's texts the plugin knows, newest first
    this.checkQueued = false;
    this.log = [];
    this.baseLogs = /* @__PURE__ */ new WeakMap();
    this.plugin = plugin;
    this.database = database;
    this.layout = layout;
    for (const e of database.workingCopies()) {
      this.entries.set(e.path, e);
      plugin.store.fileTruth.add(e.id);
      if (e.marks?.hash && Array.isArray(e.marks.marks)) this.known.set(e.path, [{ hash: e.marks.hash, marks: e.marks.marks }]);
    }
  }
  note(event, path, extra) {
    this.log.push({ at: Date.now(), event, path, extra });
    if (this.log.length > 400) this.log.shift();
    this.plugin.note("wc-" + event, { path, extra });
  }
  get store() {
    return this.plugin.store;
  }
  get tm() {
    return this.plugin.transactions;
  }
  // ---------- which notes are working copies ----------
  propertiesOf(text) {
    const info = (0, import_obsidian44.getFrontMatterInfo)(text);
    if (!info.exists) return null;
    try {
      const v = (0, import_obsidian44.parseYaml)(info.frontmatter);
      return v && typeof v === "object" && !Array.isArray(v) ? v : null;
    } catch {
      return null;
    }
  }
  // properties that make a note one the database holds: an object of a (non-singleton) table, or a link note of its relationships
  managedProps(id, fm) {
    const schema = this.store.schema;
    if (!fm || schema.isSingleton(id)) return false;
    if (fm.type === schema.linkNotes.note_type) return typeof fm.rel === "string" && !!this.layout.link(fm.rel)?.linkNote;
    const t = typeof fm.type === "string" ? this.layout.objectOfType(fm.type) : null;
    return !!t && !t.singleton;
  }
  managedText(id, text) {
    return this.managedProps(id, this.propertiesOf(text));
  }
  // the database holds this ID as an object (not a singleton) or a link note
  inDatabase(id) {
    return !this.store.schema.isSingleton(id) && (this.store.held.has(id) || this.store.fromDatabase(id) !== null);
  }
  // a `.pnote` whose text, entry or ID makes it a working copy (round 3: never a Markdown file)
  managedFile(path, text) {
    if (!path.endsWith(`.${PNOTE}`)) return false;
    const id = idOfPath(path);
    return this.entries.has(path) || this.managedText(id, text) || this.inDatabase(id);
  }
  // round 4, phase 2: a note whose text has sections (an object the database holds; link notes have none)
  sectioned(path) {
    if (!path.endsWith(`.${PNOTE}`)) return false;
    const id = idOfPath(path);
    return !this.store.isLinkNote(id) && this.inDatabase(id);
  }
  blocked() {
    return [...this.entries.values()].filter((e) => e.state !== "clean");
  }
  isBlocked(id) {
    for (const e of this.entries.values()) if (e.id === id && e.state !== "clean") return e;
    return null;
  }
  entryOf(id) {
    for (const e of this.entries.values()) if (e.id === id) return e;
    return null;
  }
  // ---------- the marks of a file's texts (round 4, phase 2) ----------
  // the marks of this text of the file, as the plugin last knew them (null: not known). Never for a file outside
  marksFor(path, plain) {
    if (this.entries.get(path)?.state === "outside") return null;
    if (!this.sectioned(path)) return [];
    const h = hashOf(plain), k = this.known.get(path)?.find((x) => x.hash === h);
    return k ? k.marks.map((m) => ({ ...m })) : null;
  }
  // a text of this file and its marks: kept (the newest four texts per file), and saved with the working copy
  remember(path, plain, marks) {
    if (this.entries.get(path)?.state === "outside") return;
    const hash = hashOf(plain), list = (this.known.get(path) ?? []).filter((x) => x.hash !== hash);
    list.unshift({ hash, marks: marks.map((m) => ({ ...m })) });
    this.known.set(path, list.slice(0, 4));
    const e = this.entries.get(path);
    if (e) {
      e.marks = { hash, marks: marks.map((m) => ({ ...m })) };
      this.database.putWorkingCopy(e);
    }
  }
  // the file's text, with its marker lines when the plugin knows its marks (null: no file). A file that holds marker
  // lines itself is in the plugin's own text of a note (what the conversion writes for the database build): read as it is
  readNote(path) {
    const plain = this.tm.readText(path);
    if (plain === null) return null;
    if (!this.sectioned(path) || hasMarkChars(plain)) return { plain, marked: plain };
    const marks = this.marksFor(path, plain);
    return { plain, marked: marks ? markedOf(plain, marks, frontMatterText(plain).length) : null };
  }
  // the file's text with its marker lines (null: no file, or a text the plugin does not know)
  markedText(path) {
    return this.readNote(path)?.marked ?? null;
  }
  // a note's text (with marker lines) written as its file: the text without them, its marks remembered first (so an
  // editor reloading the file finds them)
  async writeMarked(path, marked, id) {
    const p = plainOf(marked);
    this.remember(path, p.text, p.marks);
    await this.tm.putText(path, p.text, id);
    const e = this.entries.get(path);
    if (e) this.remember(path, p.text, p.marks);
    return p;
  }
  // a save of our editor (TitledView.getViewData): the text it saves and the marks it has for it
  rememberEditor(path, plain, cm) {
    const st = cm ? this.plugin.sectionMarkers.state(cm) : null;
    if (!st?.ready || !this.sectioned(path) || cm.state.doc.length !== plain.length) return;
    this.remember(path, plain, st.marks);
  }
  // the marks changed in an editor with no change to the text (our UI: rename, delete, add): saved, then checked
  async marksChanged(cm) {
    const path = this.plugin.sectionMarkers.pathOf(cm);
    if (!path) return;
    const view = this.plugin.viewOfEditor(cm);
    if (view) {
      try {
        await view.save();
      } catch (e) {
        console.error("PN save", path, e);
      }
    }
    const st = this.plugin.sectionMarkers.state(cm), disk = this.tm.readText(path);
    if (st?.ready && disk !== null && disk === cm.state.doc.toString()) this.remember(path, disk, st.marks);
    this.tried.delete(path);
    this.plugin.rerenderReading(path);
    await this.onChanged(path);
  }
  // decision 10: the file no longer matches what the plugin last saved. Nothing committed; its editors show no markers
  markOutside(path, id) {
    const e = this.entries.get(path), was = e?.state;
    const n = { path, id, base: e?.base ?? this.freshBase(id)?.base ?? "", state: "outside", problems: [OUTSIDE], opened: e?.opened ?? (/* @__PURE__ */ new Date()).toISOString(), marks: e?.marks };
    this.entries.set(path, n);
    this.database.putWorkingCopy(n);
    this.refreshReads(n);
    this.plugin.sectionMarkers.put(path, { marks: [], ready: false });
    this.changed([id]);
    if (was !== "outside") {
      const t = this.tm.readText(path);
      this.note("outside", path, { hash: t === null ? null : hashOf(t).slice(0, 10), known: (this.known.get(path) ?? []).map((k) => k.hash.slice(0, 10)), editors: this.plugin.sectionMarkers.viewsOf(path).map((v) => ({ ready: this.plugin.sectionMarkers.state(v)?.ready ?? null, same: t !== null && v.state.doc.toString() === t })) });
    }
  }
  // ---------- metadata ----------
  // a working copy's note is read from its file while it has one (the file wins)
  put(e) {
    const old = this.entries.get(e.path);
    if (!e.marks && old?.marks) e.marks = old.marks;
    this.entries.set(e.path, e);
    this.database.putWorkingCopy(e);
    this.refreshReads(e);
  }
  remove(path) {
    const e = this.entries.get(path);
    if (!e) return;
    this.entries.delete(path);
    this.database.removeWorkingCopy(path);
    this.tried.delete(path);
    this.noticed.delete(path);
    this.lastChecked.delete(path);
    this.known.delete(path);
    if (![...this.entries.values()].some((x) => x.id === e.id)) {
      const had = this.store.fileTruth.delete(e.id) || this.store.pieceProps.delete(e.id);
      this.store.textPending.delete(e.id);
      if (had) this.store.reload([e.id]);
    }
  }
  // ---------- pieces (round 3, phase 3; round 4, phase 2: the IDs are in the texts) ----------
  // the database's note as pieces (null: it does not hold it)
  // (round 5, phase 3: a task with its log entries)
  dbPieces(id) {
    const d = this.store.fromDatabase(id), type = d ? this.database.typeOf(id) : null, t = type ? this.layout.objectOfType(type) : null;
    return d ? withLog(piecesOfRows(id, d.fm, t ? this.database.ownText(t.name, id) ?? "" : "", this.database.sectionsOf(id)), this.logOf(id)) : null;
  }
  // ---------- round 5, phase 3 (decision 3): a task's log entries in its working copy ----------
  // the database holds this note as a task (its working copy holds its log entries after its text)
  hasLog(id) {
    const t = this.database.typeOf(id);
    return !!t && this.layout.objectOfType(t)?.name === "Task";
  }
  // a task's log entries as the database holds them, newest first (date, then created, then ID: as logEntriesOf), each
  // with its text. Read from the database itself, so also inside a dry run
  logOf(id) {
    if (!this.hasLog(id)) return [];
    const rows = this.database.rowsWhere("LogEntryOf", "to_id", id).map((r) => this.database.row("LogEntry", { id: str(r.from_id) })).filter((r) => !!r);
    const key = (r) => `${str(r.date)}|${str(r.created)}|${str(r.id)}`;
    return rows.sort((a, b) => key(b).localeCompare(key(a))).map((r) => ({ id: str(r.id), text: str(r.text) }));
  }
  // the task an entry belongs to (the database's)
  taskOfEntry(id) {
    const r = this.database.rowsWhere("LogEntryOf", "from_id", id)[0];
    return r ? str(r.to_id) || null : null;
  }
  // the database's text of a note as its working copy holds it: a task's with its log entries
  dbText(id) {
    const t = this.store.databaseText(id);
    return t === null ? null : joinLog(t, this.logOf(id));
  }
  // the log entries whose text a commit of their task's working copy changes, as other notes of that commit (each its own
  // row with the new text), so they go in the same SQLite transaction and history entry
  entryOthers(entries) {
    const out = [];
    for (const x of entries) {
      const before = this.store.databaseText(x.id);
      if (before === null || this.database.ownText("LogEntry", x.id) === x.text) continue;
      const after = frontMatterText(before) + x.text, path = this.store.pathOf(x.id), r = this.rowsFor(path, after);
      if (r.rows) out.push({ id: x.id, path, before, after, rows: r.rows });
    }
    return out;
  }
  // round 5, phase 3: the other open copies a commit of this note changes besides the notes it names: a log entry's text is
  // also a piece of its task's open copy, which then follows (the callers patch every open copy when this is not empty)
  linkedCopies(id, steps) {
    if (!steps.length || this.plugin.nameOf(id) !== "LogEntry") return [];
    const task = this.taskOfEntry(id);
    return task && this.entryOf(task) ? [task] : [];
  }
  // a log entry's text in its task's open copy differs from that copy's base (typed there and not committed: in an editor,
  // saved or not, or in the file); false when the task's copy does not hold it. For the rule of one place editing an
  // entry at a time (#326)
  regionModified(task, entry) {
    const e = this.entryOf(task);
    if (!e || e.state === "outside") return false;
    const base = this.baseLog(e).get(entry);
    if (base === void 0) return false;
    for (const cm of this.plugin.sectionMarkers.viewsOf(e.path)) {
      const t = this.plugin.sectionMarkers.regionText(cm, entry);
      if (t !== null) return t !== base;
    }
    const f = this.markedText(e.path);
    if (f === null) return false;
    const now = splitLog(f).entries.find((x) => x.id === entry);
    return !!now && now.text !== base;
  }
  // an entry's own working copy (its own tab) has its text modified (in an editor not saved yet, or in its file)
  ownTextModified(entry) {
    const e = this.entryOf(entry);
    if (!e || e.state === "outside") return false;
    const base = bodyOfText(e.base);
    for (const cm of this.plugin.sectionMarkers.viewsOf(e.path)) return bodyOfText(cm.state.doc.toString()) !== base;
    const f = this.tm.readText(e.path);
    return f !== null && bodyOfText(f) !== base;
  }
  baseLog(e) {
    const c = this.baseLogs.get(e);
    if (c && c.base === e.base) return c.log;
    const log = new Map(splitLog(e.base).entries.map((x) => [x.id, x.text]));
    this.baseLogs.set(e, { base: e.base, log });
    return log;
  }
  // a working copy's base as pieces
  basePieces(e) {
    return piecesOf(e.base, e.id);
  }
  // a text of this note (with marker lines) as pieces
  filePieces(e, text) {
    return piecesOf(text, e.id);
  }
  // the pieces of this text that differ from the working copy's base
  // (round 5, phase 3: a file that does not hold a log entry at all says nothing about it: entries are only removed
  // through the database, never by editing a file; e.g. a task's file written before round 5 or kept as text)
  modifiedOf(e, text) {
    const base = this.basePieces(e), file = this.filePieces(e, text), d = diff(base, file);
    if (base.sections.some((s) => s.entry)) {
      const inFile = new Set(file.sections.filter((s) => s.entry).map((s) => s.id));
      d.sections = d.sections.filter((id) => inFile.has(id) || !base.sections.some((s) => s.entry && s.id === id));
    }
    return d;
  }
  // the database's text of a note: a base in step with the database
  freshBase(id) {
    const t = this.dbText(id);
    return t === null ? null : { base: t };
  }
  // the base after the database changed: the database's pieces, apart from `keep` (pieces not brought in step with the
  // file: they keep the old base, so the file's text of them is not taken for typing) and the properties a commit
  // derived (`derived`: the file's value, which the commit left in the file, so it is not taken for typing either)
  rebase(e, keep, derived) {
    const db = this.dbPieces(e.id);
    if (!db) return { base: e.base };
    let p = emptyTake(keep) ? db : compose(db, this.basePieces(e), keep);
    if (derived?.props.length) p = compose(p, derived.file, { ...takeNothing(), props: derived.props });
    return { base: textOf(p) };
  }
  // Round 4, phase 1 (decision 3): what follows a title typed in the file, worked out when the note is checked or
  // committed and kept in the database only (never written into the open file while the title is typed): its aliases,
  // as an action's retitle sets them (TitlesModel.aliasesAfter: the old title replaced by the new one). `p`'s properties
  // are changed in place; the keys it changed
  derive(db, p) {
    const was = db.props?.title, now = p.props?.title;
    if (!p.props || typeof was !== "string" || typeof now !== "string" || was === now || !now.trim()) return [];
    const al = this.plugin.aliasesAfter(p.props.aliases, was, now);
    if (stable(al) === stable(p.props.aliases)) return [];
    p.props.aliases = al;
    return ["aliases"];
  }
  // pieces the database changed that the file was not brought in step with (normally none)
  staleOf(e) {
    const db = this.dbPieces(e.id);
    return db ? { ...takeAll(diff(this.basePieces(e), db)), added: [] } : takeNothing();
  }
  // the database's note with the `take` pieces of the file put in (and what follows a typed title, `derived`): its text
  composed(e, text, take) {
    const db = this.dbPieces(e.id);
    if (!db) return null;
    const p = compose(db, this.filePieces(e, text), take), derived = this.derive(db, p);
    return { text: textOf(p), derived };
  }
  // what the store reads for this note: a blocked copy wholly from its file (its problems are the file's); a copy changed
  // outside the plugin from the database (its file's sections cannot be known); otherwise its modified properties from
  // the file over the database's, and whether its text is modified (search)
  refreshReads(e) {
    const id = e.id, store = this.store;
    if (e.state === "blocked" || !this.inDatabase(id)) {
      store.pieceProps.delete(id);
      store.textPending.delete(id);
      store.fileTruth.add(id);
      store.reload([id]);
      return;
    }
    store.fileTruth.delete(id);
    const text = e.state === "outside" ? null : this.markedText(e.path), db = this.dbPieces(id);
    const d = text !== null && db ? this.modifiedOf(e, text) : null;
    if (d && d.props.length && db) {
      const file = this.filePieces(e, text), fm = { ...db.props };
      for (const k of d.props) {
        if (file.props && k in file.props) fm[k] = file.props[k];
        else delete fm[k];
      }
      store.pieceProps.set(id, fm);
    } else store.pieceProps.delete(id);
    if (d && (d.sections.length || d.added.length || d.order)) store.textPending.add(id);
    else store.textPending.delete(id);
    store.reload([id]);
  }
  // the names of the modified pieces of a working copy's file (for logs and the checks)
  modifiedNames(e, text) {
    const b = this.basePieces(e), f = this.filePieces(e, text), d = diff(b, f);
    return pieceNames(takeAll(d), (id) => b.sections.find((s) => s.id === id), f);
  }
  // the text the database had for a note before a commit (null: it holds no such note)
  committedBase(id, e) {
    const t = this.store.databaseText(id);
    return t === null ? null : e?.base ? splitLog(e.base).note : t;
  }
  changed(ids) {
    this.store.reload(ids);
    this.plugin.bump();
    this.plugin.refreshWorkingCopyBars();
  }
  // ---------- checking and committing a working copy's text (inside the queue) ----------
  // the rows a note's text stands for, or the problems that keep it out of the database (before SQLite's own checks)
  // (round 5, phase 3: a task's own rows: its log entries are not part of them)
  rowsFor(path, full) {
    const text = splitLog(full).note, id = idOfPath(path), problems = [], store = this.store, schema = store.schema;
    const broken = brokenReason(text);
    if (broken) {
      problems.push({ rule: "C-property-type", message: `the properties can't be read${broken.line ? ` (line ${broken.line})` : ""}: ${broken.message}` });
      return { id, rows: null, problems };
    }
    const fm = this.propertiesOf(text);
    const typeOfProps = (x, p) => schema.isSingleton(x) ? p?.type === schema.singletons[x].type ? schema.singletons[x].type : null : typeof p?.type === "string" ? p.type : null;
    const typeOf = (x) => x === id ? typeOfProps(id, fm) : this.database.typeOf(x) ?? (store.exists(x) ? typeOfProps(x, store.frontMatter(x)) : null);
    const rows = this.tm.rows.rowsOf(id, path, fm, text, typeOf);
    if (!rows.table) problems.push({ rule: "C-target-type", message: `its type (${typeof fm.type === "string" ? fm.type : "none"}) is not one the notebook holds` });
    else if (rows.problem) problems.push(problemOfText(rows.problem));
    else for (const d of rows.dropped) problems.push(problemOfText(d.replace(/^\w+: /, "")));
    return { id, rows: problems.length ? null : rows.rows, problems };
  }
  refusal(e) {
    const p = problemOf(e);
    return p?.rule === "C-has-title" ? { rule: p.rule, message: "it has no title" } : p ? { rule: p.rule ?? "error", message: p.message } : { rule: "error", message: e instanceof Error ? e.message : String(e) };
  }
  // a save (or a file found): checked against the database, nothing written. Recorded as blocked with its problems, or
  // not; the base and the database stay as they are. The store reads the note from the file either way
  // (round 3, phase 3: what is checked is the database's note with the file's modified pieces put in)
  // (round 3, phase 4: with the other notes the commit would change; the structural pieces recorded as last checked)
  // (round 4, phase 2: `text` is the file's text with its marker lines)
  validate(path, text) {
    const t0 = performance.now();
    this.tried.set(path, text);
    this.lastChecked.set(path, structuralOf(text));
    const id = idOfPath(path), e = this.entries.get(path) ?? this.entryFromDatabase(path, id);
    const c = e && !brokenReason(text) ? this.composed(e, text, takeAll(this.modifiedOf(e, text))) : null;
    const r = c ? this.rowsFor(path, c.text) : this.rowsFor(path, text), problems = [...r.problems];
    if (!problems.length && r.rows) {
      try {
        this.tm.checkRows(r.id, r.rows, this.affected(r.id, c?.text ?? text).others);
      } catch (err) {
        problems.push(this.refusal(err));
      }
    }
    const fresh = e ? null : this.freshBase(r.id);
    this.put({ path, id: r.id, base: e?.base ?? fresh?.base ?? "", state: problems.length ? "blocked" : "clean", problems, opened: e?.opened ?? (/* @__PURE__ */ new Date()).toISOString(), marks: e?.marks });
    this.changed([r.id]);
    this.note(problems.length ? "blocked" : "valid", path, { problems: problems.length ? problems : void 0, ms: Math.round((performance.now() - t0) * 100) / 100 });
    return problems;
  }
  // Round 3, phase 4 (decision 7): the other notes a commit of this note's text changes, worked out as an action's are
  // (the relationship hooks, Rules.relationshipHooks: a project's next action cleared when its task is finished or moved
  // out), each as its database text before and after and the rows it stands for
  affected(id, text) {
    const props = propsOfText(text);
    if (!props || !this.inDatabase(id)) return { others: [], notes: [] };
    const t = new Transaction2(this.plugin, "commit", { raw: true }), others = [];
    try {
      t.editFrontMatter(id, (m) => {
        for (const k of Object.keys(m)) delete m[k];
        Object.assign(m, JSON.parse(JSON.stringify(props)));
      });
      this.plugin.rules.relationshipHooks(t);
    } catch (err) {
      console.error("PN commit: relationship hooks", id, err);
      return { others: [], notes: [] };
    }
    for (const c of t.changes.values()) {
      if (c.id === id || c.kind !== "modify" || !this.inDatabase(c.id)) continue;
      const before = this.store.databaseText(c.id);
      if (before === null) continue;
      const after = this.tm.textAfter(c, before);
      if (after === null || after === before) continue;
      const path = this.store.pathOf(c.id), r = this.rowsFor(path, after);
      if (r.rows) others.push({ id: c.id, path, before, after, rows: r.rows });
    }
    return { others, notes: others.length ? t.notes : [] };
  }
  // a working copy the database holds, with no record yet (a file found): its base is the database's note
  entryFromDatabase(path, id) {
    const f = this.inDatabase(id) ? this.freshBase(id) : null;
    return f ? { path, id, base: f.base, state: "clean", problems: [], opened: (/* @__PURE__ */ new Date()).toISOString() } : null;
  }
  // a commit: the file's modified pieces into the database as one Undo step ("Edits to <title>"; round 3, phase 3: the
  // database's note with those pieces put in, so only their rows are written). register false: the working copy's
  // record goes (the file is about to be removed). Refused: nothing written, the file stays, blocked with its problems.
  // A note the database does not hold (made by hand) is committed from its whole text, as round 2
  commit(path, text, opts = {}) {
    const id = idOfPath(path), e = this.entries.get(path) ?? (brokenReason(text) ? null : this.entryFromDatabase(path, id));
    if (e && this.inDatabase(id) && !brokenReason(text)) {
      const d = this.modifiedOf(e, text);
      if (emptyDiff(d)) {
        this.tried.set(path, text);
        if (opts.register ?? true) this.put({ ...e, state: "clean", problems: [] });
        else this.remove(path);
        return { ok: true, problems: [], steps: 0, n: null };
      }
      return this.commitPieces(path, text, takeAll(d), opts);
    }
    return this.commitWhole(path, text, opts);
  }
  // the `take` pieces of a working copy's file committed over the database's note: one history entry ("Edits to
  // <title>"), only their rows written. register false: the record goes (the file is about to be removed)
  commitPieces(path, text, take, opts = {}) {
    const register = opts.register ?? true, id = idOfPath(path), e = this.entries.get(path) ?? this.entryFromDatabase(path, id);
    if (!e) return this.commitWhole(path, text, opts);
    const c = this.composed(e, text, take);
    if (!c) return this.commitWhole(path, text, opts);
    const base = this.basePieces(e), names = pieceNames(take, (x) => base.sections.find((s) => s.id === x), this.filePieces(e, text));
    const stale = minus(this.staleOf(e), take), derived = c.derived.length ? { file: this.filePieces(e, text), props: c.derived } : void 0;
    const r = this.rowsFor(path, c.text), problems = [...r.problems];
    this.tried.set(path, text);
    if (register) this.lastChecked.set(path, structuralOf(text));
    const opened = e.opened;
    if (!problems.length && r.rows) {
      let res = null;
      const split = splitLog(c.text), aff = this.affected(id, c.text), logOthers = this.entryOthers(split.entries);
      aff.others.push(...logOthers);
      try {
        res = this.tm.commitText(
          { id, path, before: this.store.databaseText(id), after: split.note, rows: r.rows, title: `Edits to ${this.plugin.titleOf(id)}`, others: aff.others },
          register ? () => {
            const b = this.rebase(e, stale, derived);
            this.database.putWorkingCopy({ path, id, base: b.base, state: "clean", problems: [], opened, marks: this.entries.get(path)?.marks });
          } : () => this.database.removeWorkingCopy(path)
        );
      } catch (err) {
        problems.push(this.refusal(err));
      }
      if (res) {
        if (register) {
          const b = this.rebase(e, stale, derived);
          this.put({ path, id, base: b.base, state: "clean", problems: [], opened });
        } else this.remove(path);
        this.changed([id, ...this.tm.touchedIds(res.steps)]);
        const others = [...aff.others.map((o) => o.id).filter((x) => res.steps.some((s) => this.tm.touchedIds([s]).includes(x))), ...this.linkedCopies(id, res.steps)];
        this.note("committed", path, { n: res.n, steps: res.steps.length, pieces: names, others, notes: others.length ? aff.notes : void 0 });
        return { ok: true, problems: [], steps: res.steps.length, n: res.n, pieces: names, others };
      }
    }
    this.put({ ...e, state: "blocked", problems });
    this.changed([id]);
    this.note("blocked", path, problems);
    return { ok: false, problems, steps: 0 };
  }
  // round 2's commit of a whole text (a note the database does not hold yet, or properties that cannot be read)
  commitWhole(path, file, opts = {}) {
    const fd = this.derivedWhole(idOfPath(path), file), text = fd?.text ?? file;
    const register = opts.register ?? true, r = this.rowsFor(path, text), id = r.id, problems = [...r.problems], e = this.entries.get(path);
    this.tried.set(path, text);
    if (register) this.lastChecked.set(path, structuralOf(text));
    if (!problems.length && r.rows) {
      const opened = e?.opened ?? (/* @__PURE__ */ new Date()).toISOString();
      let res = null;
      const aff = this.affected(id, text);
      try {
        res = this.tm.commitText(
          { id, path, before: this.committedBase(id, e), after: splitLog(text).note, rows: r.rows, title: `Edits to ${this.plugin.titleOf(id)}`, others: aff.others },
          register ? () => {
            const b = this.wholeBase(id, fd);
            this.database.putWorkingCopy({ path, id, base: b?.base ?? text, state: "clean", problems: [], opened, marks: e?.marks });
          } : () => this.database.removeWorkingCopy(path)
        );
      } catch (err) {
        problems.push(this.refusal(err));
      }
      if (res) {
        if (register) {
          const b = this.wholeBase(id, fd);
          this.put({ path, id, base: b?.base ?? text, state: "clean", problems: [], opened });
        } else this.remove(path);
        this.changed([id, ...this.tm.touchedIds(res.steps)]);
        const others = [...aff.others.map((o) => o.id).filter((x) => res.steps.some((s) => this.tm.touchedIds([s]).includes(x))), ...this.linkedCopies(id, res.steps)];
        this.note("committed", path, { n: res.n, steps: res.steps.length, whole: true, others, notes: others.length ? aff.notes : void 0 });
        return { ok: true, problems: [], steps: res.steps.length, n: res.n, others };
      }
    }
    const fresh = e ? null : this.freshBase(id);
    this.put({ path, id, base: e?.base ?? fresh?.base ?? "", state: "blocked", problems, opened: e?.opened ?? (/* @__PURE__ */ new Date()).toISOString() });
    this.changed([id]);
    this.note("blocked", path, problems);
    return { ok: false, problems, steps: 0 };
  }
  // a held note's whole file with what follows a typed title derived (null: nothing derived)
  derivedWhole(id, text) {
    const db = this.inDatabase(id) ? this.dbPieces(id) : null;
    if (!db || brokenReason(text)) return null;
    const file = piecesOf(text, id), p = { props: file.props ? { ...file.props } : null, sections: file.sections }, props = this.derive(db, p);
    return props.length && p.props ? { text: `---
${(0, import_obsidian44.stringifyYaml)(p.props)}---
${bodyOfText(text)}`, file, props } : null;
  }
  // the base after a whole-text commit: the database's note, with the derived properties as the file has them
  wholeBase(id, fd) {
    const db = this.dbPieces(id);
    if (!db || !fd) return this.freshBase(id);
    return { base: textOf(compose(db, fd.file, { ...takeNothing(), props: fd.props })) };
  }
  // before an action (inside the queue, after the flush): for each open note the action changes, the pending pieces the
  // action also changes are committed first (their own Undo step); pending pieces it does not change stay pending. A
  // delete changes every piece: all its pending pieces go in first (so the history entry of the delete holds them)
  // (round 3, phase 4: returns whether such a commit changed other notes too, whose open files then need patching)
  // (round 4, phase 2: a file changed outside the plugin is never committed)
  commitTouched(changes, after) {
    let others = false;
    for (const c of changes) {
      if (c.kind === "create") continue;
      const task = this.plugin.nameOf(c.id) === "LogEntry" ? this.taskOfEntry(c.id) : null, te = task ? this.entryOf(task) : null;
      if (te && te.state !== "outside" && this.inDatabase(te.id)) {
        const text2 = this.markedText(te.path), m2 = text2 === null || brokenReason(text2) ? null : this.modifiedOf(te, text2);
        if (m2 && m2.sections.includes(c.id)) {
          const r2 = this.commitPieces(te.path, text2, { props: [], sections: [c.id], added: [], order: false });
          if (r2.others?.length) others = true;
          this.note("committed-before-action", te.path, { ok: r2.ok, n: r2.n ?? null, pieces: r2.pieces ?? null, entry: c.id });
        }
      }
      const e = this.entries.get(c.path);
      if (!e || !this.inDatabase(e.id) || e.state === "outside") continue;
      const text = this.markedText(c.path);
      if (text === null || brokenReason(text)) {
        this.note("commit-before-action-skipped", c.path, { unknown: text === null });
        continue;
      }
      const m = this.modifiedOf(e, text);
      if (emptyDiff(m)) continue;
      let take;
      if (c.kind === "trash") take = takeAll(m);
      else {
        const db = this.dbPieces(e.id), dbText = this.store.databaseText(e.id);
        if (!db || dbText === null) continue;
        let t1;
        try {
          t1 = after(c, dbText);
        } catch {
          continue;
        }
        if (t1 === null) continue;
        const a = piecesOf(joinLog(t1, this.logOf(e.id)), e.id), p = diff(db, a);
        take = intersect(m, p, this.filePieces(e, text), a);
      }
      if (emptyTake(take)) {
        this.note("kept-pending", c.path, { pending: this.modifiedNames(e, text) });
        continue;
      }
      const r = this.commitPieces(c.path, text, take);
      if (r.others?.length) others = true;
      this.note("committed-before-action", c.path, { ok: r.ok, n: r.n ?? null, pieces: r.pieces ?? null });
    }
    return others;
  }
  // ---------- the database changed a note that has a file: its pieces written in place ----------
  // the view that edits this file (a tab in Live Preview or Source mode; Obsidian keeps its other tabs of the file in
  // step) and its CodeMirror editor (found through the editors the plugin's own editor extension tracks)
  editorOf(path) {
    let found = null;
    this.plugin.app.workspace.iterateAllLeaves((l) => {
      if (found || !(l.view instanceof import_obsidian44.MarkdownView) || l.view.file?.path !== path || l.view.getMode() !== "source") return;
      const view = l.view, cm = [...this.tm.locks.views].find((v) => view.contentEl.contains(v.dom));
      if (cm) found = { view, cm };
    });
    return found;
  }
  // inside the queue: the pieces the database changed since this working copy's base, written into its file where the
  // file has them unmodified (typing in a piece is never written over); the base follows the database for every piece
  // written. Through the editor when a tab edits the file (one CodeMirror transaction, kept out of the editor's undo
  // history, then saved), else into the file (vault.process). Round 4, phase 2: the section markers follow (a section
  // the database renamed, added or removed); a file changed outside the plugin is not written
  async patch(path) {
    const e = this.entries.get(path);
    if (!e || !this.inDatabase(e.id) || e.state === "outside") return false;
    const db = this.dbPieces(e.id);
    if (!db) return false;
    const base = this.basePieces(e);
    if (emptyDiff({ ...diff(base, db), broken: false })) return false;
    if (this.plugin.debug.skipPatch) {
      this.note("patch-skipped", path);
      this.refreshReads(e);
      return false;
    }
    const ed = this.editorOf(path), f = this.plugin.app.vault.getAbstractFileByPath(path);
    const edSt = ed ? this.plugin.sectionMarkers.state(ed.cm) : null;
    const cur = ed && edSt?.ready ? { plain: ed.cm.state.doc.toString(), marks: edSt.marks } : (() => {
      const t = this.tm.readText(path), m = t === null ? null : this.marksFor(path, t);
      return t !== null && m ? { plain: t, marks: m } : null;
    })();
    if (cur === null || !(f instanceof import_obsidian44.TFile)) return false;
    const plan = (plain, marks) => {
      const marked = markedOf(plain, marks, frontMatterText(plain).length);
      if (marked === null) return null;
      const file = piecesOf(marked, e.id), skip = diff(base, file), dbSec = new Map(db.sections.map((x) => [x.id, x]));
      skip.props = skip.props.filter((k) => stable(file.props?.[k]) !== stable(db.props?.[k]));
      skip.sections = skip.sections.filter((id) => {
        const fs = file.sections.find((x) => x.id === id), d = dbSec.get(id);
        return !(fs && d && sameSection(fs, d));
      });
      return { file, ...edits(plain, marks, file, base, db, skip) };
    };
    const p = plan(cur.plain, cur.marks);
    if (!p) return false;
    const out = applyEdits(cur.plain, p.edits), b = this.rebase(e, p.kept);
    const names = { written: pieceNames(minus({ ...takeAll(p.changed), added: [] }, p.kept), (id) => db.sections.find((s) => s.id === id) ?? base.sections.find((s) => s.id === id)).concat(p.changed.added.map((i) => `\xA7+${db.sections[i]?.name ?? ""}`)), kept: pieceNames(p.kept, (id) => db.sections.find((s) => s.id === id) ?? base.sections.find((s) => s.id === id)) };
    const put = () => {
      const n = { ...this.entries.get(path) ?? e, base: b.base };
      this.entries.set(path, n);
      this.database.putWorkingCopy(n);
      return n;
    };
    const sameMarks = (a, c) => JSON.stringify(a) === JSON.stringify(c);
    try {
      if (!p.edits.length && sameMarks(p.marks, cur.marks)) {
        this.refreshReads(put());
        this.note("patched", path, { ...names, how: "base only" });
        return false;
      }
      let how = ed ? "editor" : "file";
      if (ed && edSt?.ready) {
        this.remember(path, out, p.marks);
        ed.cm.dispatch({ changes: p.edits.map((x) => ({ from: x.from, to: x.to, insert: x.insert })), effects: setMarks.of({ marks: p.marks, ready: true }), annotations: [import_state6.Transaction.addToHistory.of(false), import_state6.Transaction.userEvent.of("pn.patch"), ownChange.of(true)] });
        if (ed.cm.state.doc.toString() === out) {
          this.plugin.sectionMarkers.syncTwins(ed.cm);
          const n = put();
          this.tm.written.set(path, out);
          await ed.view.save();
          this.remember(path, out, p.marks);
          this.refreshReads(n);
        } else {
          how = "file (the editor refused the change)";
          await ed.view.save();
        }
      } else if (ed) how = "file";
      if (how !== "editor") {
        let n = null;
        await this.plugin.app.vault.process(f, (text) => {
          const m = text === cur.plain ? cur.marks : this.marksFor(path, text);
          const q2 = text === cur.plain ? p : m ? plan(text, m) : null;
          if (!q2) return text;
          const o = applyEdits(text, q2.edits);
          n = put();
          this.tm.written.set(path, o);
          this.remember(path, o, q2.marks);
          return o;
        });
        if (n) this.refreshReads(n);
      }
      this.note("patched", path, { ...names, how });
      if (!sameMarks(p.marks, cur.marks)) this.plugin.rerenderReading(path);
      return true;
    } catch (err) {
      console.error("PN patch", path, err);
      this.note("patch-failed", path, String(err));
      return false;
    }
  }
  // every open note the database changed (after a transaction): its file brought in step, piece by piece; the paths written
  async patchAll() {
    const out = [];
    for (const path of [...this.entries.keys()]) if (await this.patch(path)) out.push(path);
    return out;
  }
  // Obsidian reports a note changed (a save): a working copy (or a note the database should hold) is checked through the
  // queue, not committed. A file of ours no tab shows (made or changed outside the plugin) is then committed by the close
  // check. Round 4, phase 2: a file whose text the plugin does not know (no marks for it) is `outside` (decision 10)
  onChanged(path) {
    if (!path.endsWith(`.${PNOTE}`) || this.plugin.closing || !this.database.meta("built")) return null;
    const f0 = this.readNote(path);
    if (f0 === null) return null;
    const e0 = this.entries.get(path);
    if (e0?.state === "outside") return null;
    if (f0.marked !== null) {
      if (this.tried.get(path) === f0.marked) return null;
      if (e0 ? e0.state === "clean" && e0.base === f0.marked : f0.plain === this.tm.written.get(path)) return null;
    }
    if (!e0 && !this.managedFile(path, f0.plain)) return null;
    return this.tm.queue("check", () => {
      const nf = this.readNote(path), cur = this.entries.get(path);
      if (nf === null || cur?.state === "outside") return Promise.resolve();
      if (nf.marked === null) {
        if (nf.plain === "" && cur?.base) {
          this.note("empty-read", path);
          return Promise.resolve();
        }
        this.markOutside(path, idOfPath(path));
        return Promise.resolve();
      }
      const now = nf.marked;
      if (this.tried.get(path) === now || cur?.state === "clean" && cur.base === now || !cur && !this.managedFile(path, now)) return Promise.resolve();
      if (cur && this.inDatabase(cur.id)) {
        const k = structuralOf(now);
        if (this.lastChecked.get(path) === k || cur.state === "clean" && k === structuralOf(cur.base)) {
          this.tried.set(path, now);
          this.refreshReads(cur);
          this.plugin.bump();
          this.note("check-skipped", path, { state: cur.state, pieces: this.modifiedNames(cur, now) });
          return Promise.resolve();
        }
      }
      this.validate(path, now);
      if (!cur) this.reconcile();
      return Promise.resolve();
    });
  }
  onDelete(path) {
    if (this.entries.has(path)) {
      this.remove(path);
      this.note("deleted-outside", path);
    }
  }
  // ---------- opening ----------
  // the note's file, written from the database first when it has none (through the queue, so it holds the last commit)
  ensure(id) {
    return this.tm.queue("open", async () => {
      const f = this.store.file(id);
      if (f) {
        this.hold(f.path);
        if (!this.entries.has(f.path)) {
          const nf = this.readNote(f.path);
          if (nf && this.managedFile(f.path, nf.plain)) {
            if (nf.marked === null) this.markOutside(f.path, id);
            else this.validate(f.path, nf.marked);
          }
        }
        return f;
      }
      if (!this.inDatabase(id)) return null;
      const path = this.store.pathOf(id), text = this.dbText(id);
      if (text === null) return null;
      this.hold(path);
      this.put({ path, id, base: text, state: "clean", problems: [], opened: (/* @__PURE__ */ new Date()).toISOString() });
      await this.writeMarked(path, text, id);
      this.tried.set(path, text);
      this.note("written", path);
      const g = this.plugin.app.vault.getAbstractFileByPath(path);
      return g instanceof import_obsidian44.TFile ? g : null;
    });
  }
  // A view is about to load this path (our view's setState). A notebook note's file that is missing (Back / Forward to a
  // note closed meanwhile, a restored tab) or empty (Obsidian made it for a click on a link to a closed note) is written
  // from the database first, through the queue. A missing file is written where the note's file is or would be (a path
  // elsewhere is redirected there). Returns the path to load, held until the view has it (the caller releases it);
  // null when there is nothing to do (not a notebook note, the file has text, before the database is built)
  async forView(path) {
    if (this.plugin.closing || !this.database.meta("built")) return null;
    const id = idOfPath(path);
    if (!this.inDatabase(id) || this.tm.readText(path)) return null;
    const asked = performance.now();
    try {
      return await this.tm.queue("fill for view", async () => {
        const t0 = performance.now(), cur = this.tm.readText(path), text = this.dbText(id);
        if (cur || text === null || cur === "" && this.entries.has(path)) return null;
        const target = cur === "" && path.endsWith(`.${PNOTE}`) ? path : this.store.file(id)?.path ?? this.store.managedPath(id);
        this.hold(target);
        try {
          if (target !== path && this.tm.readText(target)) {
            this.note("view-redirected", target, { from: path });
            return target;
          }
          this.put({ path: target, id, base: text, state: "clean", problems: [], opened: (/* @__PURE__ */ new Date()).toISOString() });
          await this.writeMarked(target, text, id);
        } catch (e) {
          this.release(target);
          throw e;
        }
        this.tried.set(target, text);
        this.note(cur === "" && target === path ? "filled-for-view" : "written-for-view", target, { ...target !== path ? { from: path } : {}, ms: Math.round((performance.now() - t0) * 100) / 100, waited: Math.round((t0 - asked) * 100) / 100 });
        return target;
      });
    } catch (e) {
      console.error("PN fill for view", path, e);
      return null;
    }
  }
  hold(path) {
    this.opening.set(path, (this.opening.get(path) || 0) + 1);
  }
  release(path) {
    const n = (this.opening.get(path) || 1) - 1;
    if (n > 0) this.opening.set(path, n);
    else this.opening.delete(path);
  }
  // open a note in a tab through the plugin: its file written first, then opened straight in our view. `newLeaf` as
  // Obsidian's getLeaf takes it (round 3, phase 4: 'tab' / 'split' / 'window' from Keymap.isModEvent for clicked links)
  async open(id, newLeaf = false, state, leaf) {
    const f = await this.ensure(id);
    if (!f) return null;
    const l = leaf ?? this.plugin.app.workspace.getLeaf(newLeaf);
    try {
      await this.plugin.openIn(l, f, state);
    } finally {
      this.release(f.path);
      this.reconcile();
    }
    return l;
  }
  // ---------- closing ----------
  // the file paths shown in tabs (main area, other windows; notes open in a sidebar; deferred tabs by their state)
  shown() {
    const ws = this.plugin.app.workspace, out = /* @__PURE__ */ new Set();
    ws.iterateAllLeaves((l) => {
      const st = l.getViewState(), side = l.getRoot() === ws.leftSplit || l.getRoot() === ws.rightSplit;
      if (side && st.type !== "markdown" && st.type !== VIEW) return;
      const p = st.state?.file;
      if (typeof p === "string") out.add(p);
      const f = l.view?.file;
      if (f) out.add(f.path);
    });
    return out;
  }
  // after a tab closed or moved to another note: working copies no tab shows are closed (through the queue)
  reconcile() {
    if (this.plugin.closing || this.checkQueued) return;
    this.checkQueued = true;
    void this.tm.queue("close-check", async () => {
      this.checkQueued = false;
      if (this.plugin.closing || this.plugin.viewChanges > 0) return;
      const shown2 = this.shown(), closed = [];
      for (const path of [...this.entries.keys()]) if (!shown2.has(path) && !this.opening.has(path)) closed.push(`${path}: ${await this.closeNow(path)}`);
      this.note("checked", "", { open: this.entries.size, closed });
    });
  }
  // a working copy no tab shows: committed when it has pending changes, then deleted; kept (blocked) when the commit is
  // refused. Round 4: a file changed outside the plugin is kept as it is (nothing committed)
  async closeNow(path, opts = {}) {
    const vault = this.plugin.app.vault, f = vault.getAbstractFileByPath(path), nf = this.readNote(path), e = this.entries.get(path);
    if (!(f instanceof import_obsidian44.TFile) || nf === null) {
      this.remove(path);
      return "gone";
    }
    if (e?.state === "outside" || nf.marked === null) {
      if (e?.state !== "outside") this.markOutside(path, idOfPath(path));
      if (!opts.quiet && this.noticed.get(path) !== nf.plain) {
        this.noticed.set(path, nf.plain);
        this.plugin.choiceNotice(`${this.plugin.titleOf(idOfPath(path))}: its file was changed outside Project Notebook, so nothing in it is saved to the notebook. Its file is kept until you discard the changes or keep them as the note's text.`, [["Open", () => this.open(idOfPath(path))]], 15e3);
      }
      return "blocked";
    }
    const text = nf.marked;
    if (!e || e.state === "blocked" || !emptyDiff(this.modifiedOf(e, text))) {
      const r = this.commit(path, text, { register: false });
      if (r.others?.length) await this.patchAll();
      if (!r.ok) {
        if (!opts.quiet && this.noticed.get(path) !== text) {
          this.noticed.set(path, text);
          this.plugin.choiceNotice(`${this.plugin.titleOf(idOfPath(path))}: its changes can't be saved to the notebook (${r.problems.map((p) => p.message).join("; ")}). Its file is kept until it is fixed or the changes are discarded.`, [["Open", () => this.open(idOfPath(path))]], 15e3);
        }
        return "blocked";
      }
    }
    this.remove(path);
    this.tm.written.delete(path);
    await vault.delete(f, true);
    this.note("removed", path);
    return "removed";
  }
  // ---------- Ctrl+S (round 3, phase 4, decision 7) ----------
  // the note's file (just saved by the caller) checked and committed at once, the file kept: its modified pieces into the
  // database as one Undo step ("Edits to <title>") with every note the commit changes; refused: nothing written, the copy
  // blocked (the bar). Nothing modified: nothing written. null: not a notebook note's file
  commitNow(path) {
    return this.tm.queue("commit (Ctrl+S)", async () => {
      const nf = this.readNote(path);
      if (nf === null) return null;
      if (!this.entries.has(path) && !this.managedFile(path, nf.plain)) return null;
      const t0 = performance.now();
      if (this.entries.get(path)?.state === "outside" || nf.marked === null) {
        if (this.entries.get(path)?.state !== "outside") this.markOutside(path, idOfPath(path));
        const r2 = { ok: false, problems: [OUTSIDE], steps: 0 };
        this.note("commit-now", path, { ok: false, steps: 0, n: null, others: [], problems: r2.problems, ms: Math.round((performance.now() - t0) * 100) / 100 });
        return r2;
      }
      const r = this.commit(path, nf.marked, { register: true });
      if (r.others?.length) await this.patchAll();
      this.note("commit-now", path, { ok: r.ok, steps: r.steps, n: r.n ?? null, others: r.others ?? [], problems: r.problems.length ? r.problems : void 0, ms: Math.round((performance.now() - t0) * 100) / 100 });
      return r;
    });
  }
  // ---------- restored tabs (round 3, phase 4, decision 8) ----------
  // At start-up: every tab of the restored workspace that shows a notebook note (the main area, splits, popout windows,
  // sidebars, deferred background tabs by their state's file) gets its missing file written from the database now,
  // instead of when the tab is first shown. A file with text is kept as it is (a normal restart: quit keeps files); an
  // empty file the plugin already knows is the user's (blocked). A tab whose path is not where the note's file goes is
  // left to our view's setState (which writes it where it goes when shown). Back / Forward keep the setState path
  writeRestored() {
    return this.tm.queue("restored tabs", async () => {
      if (this.plugin.closing || !this.database.meta("built")) return null;
      const t0 = performance.now(), paths = /* @__PURE__ */ new Set(), written = [], each = [];
      this.plugin.app.workspace.iterateAllLeaves((l) => {
        const st = l.getViewState(), p = st.state?.file;
        if (st.type === VIEW && typeof p === "string" && p.endsWith(`.${PNOTE}`)) paths.add(p);
      });
      for (const path of paths) {
        const id = idOfPath(path), cur = this.tm.readText(path);
        if (cur || cur === "" && this.entries.has(path) || !this.inDatabase(id)) continue;
        if (path !== (this.store.file(id)?.path ?? this.store.managedPath(id))) continue;
        const text = this.dbText(id);
        if (text === null) continue;
        const w0 = performance.now();
        this.put({ path, id, base: text, state: "clean", problems: [], opened: (/* @__PURE__ */ new Date()).toISOString() });
        try {
          await this.writeMarked(path, text, id);
        } catch (err) {
          console.error("PN restored tab", path, err);
          continue;
        }
        this.tried.set(path, text);
        written.push(path);
        each.push(performance.now() - w0);
        this.note("written-for-restored-tab", path, { ms: Math.round((performance.now() - w0) * 100) / 100 });
      }
      const r = { tabs: paths.size, written, ms: Math.round((performance.now() - t0) * 100) / 100 };
      this.note("restored-tabs", "", { tabs: r.tabs, written: written.length, ms: r.ms, eachMs: each.length ? Math.round(each.reduce((a, b) => a + b, 0) / each.length * 100) / 100 : null });
      return r;
    });
  }
  // ---------- discarding a blocked file's changes; a file changed outside the plugin (decision 10) ----------
  // the file written again from the database (its marks with it); a note not in the notebook: the file to the trash
  discard(path) {
    return this.tm.queue("discard", async () => {
      const id = idOfPath(path), text = this.dbText(id), f = this.plugin.app.vault.getAbstractFileByPath(path);
      if (text === null) {
        if (f instanceof import_obsidian44.TFile) await this.plugin.app.fileManager.trashFile(f);
        this.remove(path);
        this.note("discarded-new", path);
        this.changed([id]);
        return;
      }
      const opened = this.entries.get(path)?.opened ?? (/* @__PURE__ */ new Date()).toISOString();
      this.put({ path, id, base: text, state: "clean", problems: [], opened });
      const p = await this.writeMarked(path, text, id);
      for (const cm of this.plugin.sectionMarkers.viewsOf(path)) if (cm.state.doc.toString() === p.text) cm.dispatch({ effects: setMarks.of({ marks: p.marks, ready: true }), annotations: ownChange.of(true) });
      this.tried.set(path, text);
      this.changed([id]);
      this.plugin.rerenderReading(path);
      this.note("discarded", path);
      this.reconcile();
    });
  }
  // decision 10, "Keep as the note's text": the file's whole text below its properties becomes the note's own text (its
  // sections dropped from the note), committed as one history entry with its properties; refused: blocked as any commit
  keepAsText(path) {
    return this.tm.queue("keep as text", async () => {
      const id = idOfPath(path), e = this.entries.get(path), plain = this.tm.readText(path);
      if (!e || plain === null) return null;
      const text = plain.replace(/[\uFDD0\uFDD1]/g, "");
      const n = { ...e, state: "clean", problems: [] };
      this.entries.set(path, n);
      this.remember(path, plain, []);
      this.plugin.sectionMarkers.put(path, { marks: [], ready: true });
      const r = this.commit(path, text, { register: true });
      if (r.others?.length) await this.patchAll();
      const full = r.ok && this.logOf(id).length ? this.dbText(id) : null;
      if (full !== null) {
        this.put({ path, id, base: full, state: "clean", problems: [], opened: n.opened });
        const p = await this.writeMarked(path, full, id);
        for (const cm of this.plugin.sectionMarkers.viewsOf(path)) if (cm.state.doc.toString() === p.text) cm.dispatch({ effects: setMarks.of({ marks: p.marks, ready: true }), annotations: ownChange.of(true) });
        this.tried.set(path, full);
      }
      this.plugin.rerenderReading(path);
      this.note("kept-as-text", path, { ok: r.ok, steps: r.steps, n: r.n ?? null });
      this.changed([id]);
      return r;
    });
  }
  // ---------- after a transaction wrote notes (inside the queue) ----------
  afterWrite(written, notStored) {
    const ids = [];
    for (const s of written) {
      if (s.after === null) {
        this.remove(s.path);
        continue;
      }
      const e = this.entries.get(s.path);
      if (!e && !this.managedText(s.id, s.after)) continue;
      const np = notStored.find((n) => n.id === s.id);
      this.tried.set(s.path, s.after);
      if (np) this.put({ path: s.path, id: s.id, base: e?.base ?? "", state: "blocked", problems: [problemOfText(np.problem)], opened: e?.opened ?? (/* @__PURE__ */ new Date()).toISOString() });
      else this.put({ path: s.path, id: s.id, base: s.after, state: "clean", problems: [], opened: e?.opened ?? (/* @__PURE__ */ new Date()).toISOString() });
      ids.push(s.id);
    }
    if (ids.length) this.changed(ids);
  }
  // ---------- start-up (layout ready, after the database is built when there was none) ----------
  startup() {
    return this.tm.queue("working copies at start", async () => {
      const t0 = performance.now(), shown2 = this.shown(), report = { kept: 0, committed: 0, removed: 0, blocked: [], pending: 0, outside: 0, ms: 0 };
      for (const path of [...this.entries.keys()]) if (this.tm.readText(path) === null) this.remove(path);
      for (const f of this.plugin.app.vault.getFiles()) {
        if (f.extension !== PNOTE) continue;
        const nf = this.readNote(f.path);
        if (nf === null) continue;
        if (!this.managedFile(f.path, nf.plain)) continue;
        const e = this.entries.get(f.path);
        if (nf.marked === null && nf.plain === "" && shown2.has(f.path) && e?.state !== "outside") {
          report.kept++;
          this.note("empty-read", f.path);
          continue;
        }
        if (e?.state === "outside" || nf.marked === null && (e || this.inDatabase(idOfPath(f.path)))) {
          if (e?.state !== "outside") this.markOutside(f.path, idOfPath(f.path));
          report.outside++;
          if (!shown2.has(f.path)) report.blocked.push(f.path);
          else report.kept++;
          continue;
        }
        const text = nf.marked ?? nf.plain;
        if (shown2.has(f.path)) {
          if (!e || e.state === "blocked" || !emptyDiff(this.modifiedOf(e, text))) {
            this.validate(f.path, text);
            report.pending++;
          } else this.refreshReads(e);
          report.kept++;
          continue;
        }
        if (e && e.state === "clean" && emptyDiff(this.modifiedOf(e, text))) {
          const r2 = await this.closeNow(f.path, { quiet: true });
          if (r2 === "removed") report.removed++;
          continue;
        }
        const r = this.commit(f.path, text, { register: false });
        if (r.others?.length) await this.patchAll();
        if (!r.ok) {
          report.blocked.push(f.path);
          this.noticed.set(f.path, text);
          continue;
        }
        if (r.steps) report.committed++;
        this.tm.written.delete(f.path);
        await this.plugin.app.vault.delete(f, true);
        report.removed++;
      }
      report.ms = Math.round(performance.now() - t0);
      this.note("startup", "", report);
      if (report.blocked.length) this.plugin.note("notice", `kept as files: ${report.blocked.join(", ")}`);
      if (report.blocked.length) new import_obsidian44.Notice(`Project Notebook: ${plural(report.blocked.length, "note")} with changes that can't be saved to the notebook ${report.blocked.length === 1 ? "was" : "were"} kept as files: ${report.blocked.map((p) => this.plugin.titleOf(idOfPath(p))).slice(0, 5).join(", ")}. See Warnings.`, 15e3);
      return report;
    });
  }
  // for the checks: every working copy with its state, and whether its file differs from its base
  // (round 3, phase 3: dirty = the file has modified pieces; `pieces` names them)
  list() {
    return [...this.entries.values()].map((e) => {
      const t = e.state === "outside" ? null : this.markedText(e.path), m = t === null ? null : this.modifiedNames(e, t);
      return { path: e.path, id: e.id, state: e.state, problems: e.problems, dirty: t === null ? true : !!m?.length, pieces: m, opening: this.opening.has(e.path) };
    });
  }
};

// src/obsidian/undocumented.ts
var undocumented = (row, o) => o;

// src/obsidian/version.ts
var import_obsidian45 = require("obsidian");
function checkVersion(tested = TESTED_UP_TO) {
  const [major = 0, minor = 0, patch = 0] = tested.split(".").map(Number);
  const result = (0, import_obsidian45.requireApiVersion)(`${major}.${minor + 1}.0`) ? "minor" : (0, import_obsidian45.requireApiVersion)(`${major}.${minor}.${patch + 1}`) ? "patch" : "tested";
  return { running: import_obsidian45.apiVersion, tested, result };
}
var testedLine = (tested = TESTED_UP_TO) => `${tested.split(".").slice(0, 2).join(".")}.x`;

// src/database/Export.ts
var import_obsidian46 = require("obsidian");
var nodeFs4 = __toESM(require("fs"));
var nodePath2 = __toESM(require("path"));
async function exportToFiles(host, schema) {
  const t0 = performance.now(), app = host.app, ad = app.vault.adapter;
  if (!(ad instanceof import_obsidian46.FileSystemAdapter)) throw new Error("the vault is not a folder on this computer");
  const engine = Database.loadEngine();
  if (!engine) throw new Error("this Obsidian has no SQLite (node:sqlite)");
  const file = nodePath2.join(ad.getBasePath(), STATE_DIR, DATABASE_FILE);
  if (!nodeFs4.existsSync(file)) throw new Error("there is no database in this vault yet");
  const database = new Database(new engine.DatabaseSync(file, { readOnly: true }), file);
  try {
    const layout = new Layout(schema, IN_DATABASE), store = new Store(host, schema, database, layout);
    const ids = [];
    for (const t of layout.objects) if (!t.singleton) for (const r of database.rows(t.name)) ids.push(r.id);
    for (const l of layout.links) if (l.linkNote) for (const r of database.rows(l.name)) ids.push(r.link_note);
    const stamp = moment().format("YYYY-MM-DD HH.mm");
    let folder = `Project Notebook export ${stamp}`;
    for (let n = 2; await ad.exists(folder); n++) folder = `Project Notebook export ${stamp} (${n})`;
    await app.vault.createFolder(folder);
    let written = 0, fromFiles = 0;
    for (const id of ids) {
      const own = (0, import_obsidian46.normalizePath)(`${MANAGED}/${id}.${PNOTE}`);
      const fileText = await ad.exists(own) ? (fromFiles++, host.workingCopies?.markedText(own) ?? await ad.read(own)) : null;
      let text = fileText ?? store.databaseText(id);
      if (text === null) continue;
      const fm = frontMatterText(text);
      text = fm + markdownOf(parseBody(text.slice(fm.length)));
      text = text.replace(/\[\[([^\]|#^\n]+?)\.pnote(?=[\]|#^])/g, "[[$1");
      await app.vault.create(`${folder}/${id}.md`, text);
      written++;
    }
    return { folder, written, fromFiles, ms: Math.round(performance.now() - t0) };
  } finally {
    database.close();
  }
}

// src/palettes/ActionPalette.ts
var import_obsidian47 = require("obsidian");
var ActionPalette = class extends import_obsidian47.SuggestModal {
  constructor(plugin) {
    super(plugin.app);
    this.plugin = plugin;
    const cur = plugin.mainFile()?.basename || null;
    this.page = cur && plugin.nameOf(cur) ? plugin.pageActions(cur).map((a) => ({ ...a, where: plugin.titleOf(cur) })) : [];
    this.cmds = plugin.globalCommands.map((c) => ({ ...c }));
    this.setPlaceholder(this.page.length ? `Select an action\u2026 (${plugin.titleOf(cur)} first)` : "Select an action\u2026");
    this.setInstructions([{ command: "\u2191\u2193", purpose: "choose" }, { command: "\u21B5", purpose: "do it" }, { command: "esc", purpose: "close" }]);
  }
  getSuggestions(q2) {
    if (!q2.trim()) return [...this.page, ...this.cmds];
    const fz = (0, import_obsidian47.prepareFuzzySearch)(q2.trim()), hit = (list) => list.map((a) => ({ a, r: fz(a.title) })).filter((x) => !!x.r).sort((x, y) => y.r.score - x.r.score).map((x) => ({ ...x.a, matches: x.r.matches }));
    return [...hit(this.page), ...hit(this.cmds)];
  }
  renderSuggestion(a, el) {
    el.addClass("pn-jb-row");
    (0, import_obsidian47.renderMatches)(el.createDiv({ cls: "pn-jb-title" }), a.title, a.matches || null);
    el.createDiv({ cls: "pn-jb-sub", text: a.where ? `This page: ${a.where}` : "Command" });
  }
  onChooseSuggestion(a) {
    this.plugin.note("do", { title: a.title, page: !!a.where });
    setTimeout(() => a.action(), 0);
  }
};

// src/palettes/NavigationPalette.ts
var import_obsidian48 = require("obsidian");
var NavigationPalette = class extends import_obsidian48.SuggestModal {
  constructor(plugin) {
    super(plugin.app);
    this.plugin = plugin;
    const cur = plugin.mainFile()?.basename || null;
    this.current = cur;
    this.includeArchive = pageIsArchived(plugin, cur);
    this.curProject = cur && plugin.nameOf(cur) ? plugin.nameOf(cur) === "Project" || plugin.nameOf(cur) === "Area" ? cur : plugin.nav.current && homesOfAny(plugin, cur).includes(plugin.nav.current) ? plugin.nav.current : homesOfAny(plugin, cur)[0] || null : null;
    this.hint();
    this.setInstructions([{ command: "\u21B5", purpose: "open" }, { command: "ctrl \u21B5", purpose: "new tab" }, { command: "shift \u21B5", purpose: "new task" }, { command: "alt A", purpose: "include archive" }, { command: "esc", purpose: "close" }]);
    this.scope.register(["Mod"], "Enter", (e) => {
      this.newTab = true;
      this.selectActiveSuggestion?.(e);
      return false;
    });
    this.scope.register(["Shift"], "Enter", () => {
      this.createNow();
      return false;
    });
    this.scope.register(["Alt"], "a", () => {
      this.includeArchive = !this.includeArchive;
      this.hint();
      this.inputEl.dispatchEvent(new Event("input"));
      return false;
    });
  }
  hint() {
    this.setPlaceholder(`Find a note\u2026${this.curProject ? ` (favouring ${this.plugin.titleOf(this.curProject)})` : ""}${this.includeArchive ? " (archive included)" : ""}`);
  }
  exactTask(q2) {
    const k = normalizeText(q2);
    return this.plugin.tasks().find((t) => normalizeText(this.plugin.titleOf(t)) === k) || null;
  }
  getSuggestions(q2) {
    const plugin = this.plugin;
    if (!q2.trim()) {
      const rec = recentItems(plugin, this.current, this.includeArchive), seen = new Set(rec.map((r2) => r2.id));
      const open = this.curProject ? plugin.topTasksOf(this.curProject).filter((t) => !plugin.isDone(t) && !seen.has(t)).slice(0, 5).map((id) => ({ id, proj: this.curProject })) : [];
      return [...rec, ...open];
    }
    const r = findNotes(plugin, q2, this.curProject, this.includeArchive, 15);
    if (!this.exactTask(q2)) r.push({ create: q2.trim(), proj: this.curProject });
    return r;
  }
  renderSuggestion(it, el) {
    el.addClass("pn-jb-row");
    renderRow(this.plugin, it, el);
  }
  createNow() {
    const q2 = this.inputEl.value.trim();
    if (!q2) return;
    const ex = this.exactTask(q2);
    if (ex) {
      new import_obsidian48.Notice(`A task called \u201C${this.plugin.titleOf(ex)}\u201D already exists, so no new one was started.`);
      return;
    }
    this.close();
    new TaskForm(this.plugin, { homes: this.curProject ? [this.curProject] : [], title: q2 }).open();
  }
  async onChooseSuggestion(it, evt) {
    if (it.create) {
      new TaskForm(this.plugin, { homes: it.proj ? [it.proj] : [], title: it.create }).open();
      return;
    }
    await this.plugin.openId(it.id, this.newTab || evt?.ctrlKey || evt?.metaKey);
  }
};

// src/settings/Settings.ts
var DEFAULTS = {
  you: "",
  setupDone: false,
  undoHistory: 100,
  muted: [],
  hangingOff: false,
  restoreOnBack: true,
  restoreMode: "back",
  statuses: ["in progress", "waiting", "blocked", "cancelled"],
  brokenLinkCreates: false,
  aliasPickObsidian: false,
  homeAtStart: true,
  versionWarned: "",
  continuedOn: "",
  excludedAdded: false
};

// src/settings/SettingsTab.ts
var import_obsidian49 = require("obsidian");
var SettingsTab = class extends import_obsidian49.PluginSettingTab {
  constructor(plugin) {
    super(plugin.app, plugin);
    this.plugin = plugin;
  }
  display() {
    const c = this.containerEl, plugin = this.plugin;
    c.empty();
    new import_obsidian49.Setting(c).setName("You").setDesc(`Your Person note: ${plugin.you() ? plugin.titleOf(plugin.you()) : '(not set: run "Set up Project Notebook")'}`).addButton((b) => b.setButtonText("Set up / repair").onClick(() => plugin.openSetup()));
    new import_obsidian49.Setting(c).setName("Undo history").setDesc("How many actions Undo and the History list keep (kept after closing Obsidian, on this computer only).").addText((t) => t.setValue(String(plugin.settings.undoHistory)).onChange(async (v) => {
      const n = Math.max(1, Math.min(1e3, parseInt(v, 10) || 100));
      plugin.settings.undoHistory = n;
      await plugin.save();
    }));
    c.createEl("h3", { text: "Checks (what Warnings shows)" });
    c.createDiv({ cls: "setting-item-description", text: "Switched off, a check asks nothing and its Warnings section disappears. Things you chose to leave as they are (exceptions) are listed under each." });
    const exRow = (s, r) => {
      const ex = plugin.rules.exceptions[r.id] || [];
      s.setDesc(ex.length ? `Left as they are: ${ex.filter((id) => plugin.exists(id)).map((id) => plugin.titleOf(id)).join(", ") || "(none still there)"}` : "No exceptions.");
      if (ex.length) s.addButton((b) => b.setButtonText("Clear exceptions").onClick(async () => {
        delete plugin.rules.exceptions[r.id];
        await plugin.rules.saveExceptions();
        plugin.store.version++;
        plugin.bump();
        this.display();
      }));
    };
    const muteToggle = (s, r) => s.addToggle((t) => {
      t.setValue(!(plugin.settings.muted || []).includes(r.id)).onChange(async (on) => {
        const m = new Set(plugin.settings.muted || []);
        if (on) m.delete(r.id);
        else m.add(r.id);
        plugin.settings.muted = [...m];
        await plugin.save();
        plugin.store.version++;
        plugin.bump();
      });
      if (plugin.settings.hangingOff && HANGING[r.id]) t.setDisabled(true);
    });
    new import_obsidian49.Setting(c).setName("Hanging items").setDesc("Things with no project, area or other parent. Off: none of the types below is listed.").addToggle((t) => t.setValue(!plugin.settings.hangingOff).onChange(async (on) => {
      plugin.settings.hangingOff = !on;
      await plugin.save();
      plugin.store.version++;
      plugin.bump();
      this.display();
    }));
    for (const r of Object.keys(HANGING).map((id) => plugin.rules.byId(id)).filter((r2) => !!r2)) {
      const s = new import_obsidian49.Setting(c).setName(HANGING_LABEL[r.id]).setClass("pn-setting-sub");
      exRow(s, r);
      muteToggle(s, r);
    }
    for (const r of plugin.rules.expectationsList.filter((r2) => !HANGING[r2.id])) {
      const s = new import_obsidian49.Setting(c).setName(r.label);
      exRow(s, r);
      muteToggle(s, r);
    }
    c.createEl("h3", { text: "View" });
    new import_obsidian49.Setting(c).setName("Open Home at start").addToggle((t) => t.setValue(plugin.settings.homeAtStart).onChange(async (v) => {
      plugin.settings.homeAtStart = v;
      await plugin.save();
    }));
    new import_obsidian49.Setting(c).setName("Clicking a broken link creates a note").setDesc("Obsidian's own behaviour. Off: a link that cannot be found reads as plain text.").addToggle((t) => t.setValue(plugin.settings.brokenLinkCreates).onChange(async (v) => {
      plugin.settings.brokenLinkCreates = v;
      plugin.applyBodyClasses();
      await plugin.save();
    }));
    new import_obsidian49.Setting(c).setName("Restore drill-down on Back").addToggle((t) => t.setValue(plugin.settings.restoreOnBack).onChange(async (v) => {
      plugin.settings.restoreOnBack = v;
      await plugin.save();
    }));
    c.createEl("h3", { text: "Where Undo is kept" });
    c.createDiv({ cls: "setting-item-description", text: plugin.database ? `The history table of ${plugin.database.path}` : "" });
  }
};

// src/ProjectNotebook.ts
var ProjectNotebook = class extends import_obsidian50.Plugin {
  constructor() {
    super(...arguments);
    // ---------- log entries in place (round 5, phase 3; decision 3; #322-327) ----------
    // a task's page: its Log is drawn after its sections (in the editor and in Reading view)
    this.logPages = /* @__PURE__ */ new Set();
    // typing in a notebook editor: the read-only state of an entry in its other place follows (#326), once per burst
    this.logRefreshT = null;
  }
  async onload() {
    this.timing = { onload: performance.now() };
    this.closing = false;
    this.viewChanges = 0;
    this.register(() => {
      this.closing = true;
    });
    this.settings = Object.assign({}, DEFAULTS, await this.loadData());
    window.__pn = this;
    this.Transaction = Transaction2;
    this.StoreView = StoreView;
    this.TransactionRunner = { lastUndoable: (p) => p.transactions.lastUndoable(), lastRedoable: (p) => p.transactions.lastRedoable() };
    this.log = [];
    this.lastInput = 0;
    this.titles = /* @__PURE__ */ new Map();
    this.waiters = /* @__PURE__ */ new Map();
    this.drill = /* @__PURE__ */ new Map();
    this.history = /* @__PURE__ */ new Map();
    this.forward = /* @__PURE__ */ new Map();
    this.leafFile = /* @__PURE__ */ new Map();
    this.leafIds = /* @__PURE__ */ new WeakMap();
    this.nextLeafId = 1;
    this.backAt = 0;
    this.forwardAt = 0;
    this.live = /* @__PURE__ */ new Set();
    this.showDone = /* @__PURE__ */ new Map();
    this.stats = { updates: 0, built: 0, reused: 0, removed: 0, computeMs: 0 };
    this.panels = /* @__PURE__ */ new Set();
    this.pins = [];
    this.expanded = /* @__PURE__ */ new Map();
    this.autoOpen = /* @__PURE__ */ new Set();
    this.trash = /* @__PURE__ */ new Map();
    this.trashTitles = /* @__PURE__ */ new Map();
    this.nav = { current: null, last: null, came: {}, recent: [], groups: {}, recentArch: false };
    this.debug = { failAtStep: 0, pauseAtStep: 0, pauseMs: 0, spinInDbMs: 0, skipFlush: false, skipPatch: false };
    this._progress = null;
    this.device = this.app.loadLocalStorage("pn-device") || (() => {
      const d = "dev-" + Math.random().toString(36).slice(2, 8);
      this.app.saveLocalStorage("pn-device", d);
      return d;
    })();
    this.quitting = false;
    this.registerDomEvent(window, "beforeunload", () => {
      this.quitting = true;
    });
    const v = this.versionCheck = checkVersion();
    this.stopped = false;
    this.versionNotice = null;
    this.note("version", v);
    if (v.result === "minor" && this.settings.continuedOn !== v.running) {
      this.stopFeatures();
      return;
    }
    if (v.result === "minor") {
      new import_obsidian50.Notice(`Project Notebook is running on Obsidian ${v.running}, which is newer than the versions it was tested with (up to ${testedLine(v.tested)}): you chose "Continue anyway" for this version.`, 1e4);
      this.note("version-continued-warning", v);
    }
    if (v.result === "patch" && this.settings.versionWarned !== v.running) {
      new import_obsidian50.Notice(`Project Notebook was tested with Obsidian up to ${v.tested}; this is ${v.running}. Updates like this one usually change nothing it relies on, so it runs as usual. If something looks wrong, tell the plugin's author. (Shown once for this version.)`, 0);
      this.settings.versionWarned = v.running;
      await this.saveData(this.settings);
      this.note("version-warned", v);
    }
    await this.loadFeatures();
  }
  // everything the plugin does, from its schema on (onload; or "Continue anyway" on a version that stopped it)
  async loadFeatures() {
    const schema = await this.readSchema();
    if (Array.isArray(schema)) {
      const problems = schema;
      this.schemaProblems = problems;
      console.error("PN schema", problems);
      new import_obsidian50.Notice(`Project Notebook did not start: its schema.json is not usable.
${problems.slice(0, 5).join("\n")}`, 0);
      return;
    }
    this.schema = schema;
    const engine = Database.loadEngine();
    this.timing.engine = performance.now();
    if (!engine) {
      new import_obsidian50.Notice("Project Notebook did not start: it needs SQLite (node:sqlite), which this Obsidian does not include. Installing the latest Obsidian from obsidian.md (the installer, not only the in-app update) brings it.", 0);
      return;
    }
    try {
      const ad = this.app.vault.adapter;
      if (!(ad instanceof import_obsidian50.FileSystemAdapter)) throw new Error("the vault is not a folder on this computer");
      this.layout = new Layout(this.schema, IN_DATABASE);
      this.database = Database.open(engine, nodePath3.join(ad.getBasePath(), STATE_DIR));
      this.timing.dbOpen = performance.now();
      this.database.prepareLayout(this.layout, this.schema.raw.generated);
      this.database.prepareWorkingCopies();
      this.database.prepareSearch(this.layout);
      this.database.setMeta("you", this.settings.you);
      this.timing.dbPrepared = performance.now();
    } catch (e) {
      this.database?.close();
      this.database = null;
      new import_obsidian50.Notice(`Project Notebook did not start: its database could not be opened (${e.message}).`, 0);
      return;
    }
    this.store = new Store(this, this.schema, this.database, this.layout);
    this.rules = new Rules(this, this.schema);
    const transactions = this.transactions = new TransactionManager(this, this.database, this.layout);
    transactions.onProgress = (t, done, total) => this.showProgress(t, done, total);
    this.journal = { get history() {
      return transactions.historyEntries();
    }, leftovers: () => transactions.pending() };
    this.workingCopies = new WorkingCopies(this, this.database, this.layout);
    this.sectionMarkers = new SectionMarkers({
      sectioned: (p) => this.workingCopies.sectioned(p),
      known: (p, t) => this.workingCopies.marksFor(p, t),
      changed: (v) => {
        void this.workingCopies.marksChanged(v);
        this.redrawSectionLinks();
      },
      menu: (v, m, e) => this.sectionMenu(v, m, e),
      // round 5, phase 3 (decision 3): a task's Log in its editor
      hasLog: (p) => this.pageHasLog(p),
      entry: (id) => this.entryInfo(id),
      lockedBy: (p) => this.entryLockedBy(p),
      entryMenu: (v, id, e) => this.entryMenu(v, id, e),
      openEntry: (id, e) => {
        void this.openId(id, import_obsidian50.Keymap.isModEvent(e));
      },
      addEntry: (v) => this.addEntryFromPage(v),
      canAdd: (p) => this.canAddEntry(p),
      docChanged: (v) => {
        const p = this.sectionMarkers.pathOf(v);
        if (p && this.logRelated(p)) this.scheduleLogRefresh();
      },
      logRelated: (p) => this.logRelated(p)
    });
    this.readingSections = new ReadingSections({
      marksOf: (p, t) => this.workingCopies.marksFor(p, t) ?? this.sectionMarkers.marksOfText(p, t) ?? [],
      note: (e, x) => this.note(e, x),
      hasLog: (p) => this.pageHasLog(p),
      entry: (id) => this.entryInfo(id),
      canAdd: (p) => this.canAddEntry(p),
      openEntry: (id, e) => {
        void this.openId(id, import_obsidian50.Keymap.isModEvent(e));
      },
      addEntry: (p) => {
        const t = idOfPath(p);
        if (this.exists(t)) new LogForm(this, t).open();
      }
    });
    this.pageLayout = new PageLayout({ pageOf: (p) => this.pageOf(p), drawTop: (id, p, doc) => this.drawTop(id, p, doc) });
    this.readingTops = /* @__PURE__ */ new Map();
    this.registerDomEvent(window, "beforeunload", () => {
      this.closing = true;
    });
    this.applyBodyClasses();
    for (const t of ["pointerdown", "keydown"]) this.registerDomEvent(document, t, () => {
      this.lastInput = Date.now();
    }, { capture: true });
    this.registerView(VIEW, (leaf) => new TitledView(leaf, this));
    this.registerExtensions([PNOTE], VIEW);
    this.registerView(PAGE_VIEW, (leaf) => new PageView(leaf, this));
    this.registerExtensions([PNVIEW], PAGE_VIEW);
    this.registerPnoteCreator();
    this.registerView(PANEL, (leaf) => new NavigatorPanel(leaf, this));
    this.app.workspace.onLayoutReady(() => this.start());
    this.registerEvent(this.app.workspace.on("file-menu", (menu, file) => {
      if (!(file instanceof import_obsidian50.TFile) || !this.nameOf(file.basename)) return;
      const on = this.pins.includes(file.basename);
      menu.addItem((i) => i.setTitle(on ? "Unpin from the panel" : "Pin to the panel").setIcon("pin").onClick(() => this.togglePin(file.basename)));
    }));
    this.installNavTriggers();
    this.installPreviewCloser();
    this.installLinkOpener();
    const block = (mode) => (src, el, ctx) => {
      let cfg = {};
      try {
        cfg = (0, import_obsidian50.parseYaml)(src) || {};
      } catch {
      }
      ctx.addChild(new Block(this, el, ctx.sourcePath, mode, cfg));
    };
    this.registerMarkdownCodeBlockProcessor("pn-view", (src, el, ctx) => {
      if (ctx.sourcePath.endsWith("." + PNOTE)) el.createEl("pre").createEl("code", { cls: "language-pn-view", text: src });
      else block("view")(src, el, ctx);
    });
    this.registerMarkdownCodeBlockProcessor("pn-page", block("page"));
    this.registerMarkdownPostProcessor((el, ctx) => this.postProcess(el, ctx));
    this.registerEditorExtension([livePreviewTitles(this), this.aliasPickListener(), this.transactions.locks.extension(), linkCatcher(this), this.pageLayout.extension(), this.sectionMarkers.extension()]);
    this.registerEditorSuggest(new TitleLinkSuggest(this));
    this.commands();
    this.addRibbonIcon(iconOr("book-open", "folder"), "Project Notebook: Navigator", () => this.ensurePanel(true));
    this.addSettingTab(new SettingsTab(this));
    this.timing.loaded = performance.now();
  }
  // the schema from schema.json, or the problems that make it unusable
  async readSchema() {
    let raw = null, problems = [];
    try {
      raw = JSON.parse(await this.app.vault.adapter.read((0, import_obsidian50.normalizePath)(`${this.manifest.dir}/schema.json`)));
    } catch (e) {
      problems = [`schema.json could not be read: ${e.message}`];
    }
    if (!problems.length) problems = Schema.check(raw);
    return problems.length ? problems : new Schema(raw);
  }
  // Round 2, decision 10: the features stopped on an Obsidian newer than tested (a newer minor version). Stopped = as if
  // the plugin were switched off, apart from a notice and two commands: no database opened (only read, by an export the
  // user asks for), no view or file type registered, nothing written to the vault or Obsidian's settings, no undocumented
  // calls. Notes left open stay as files and are committed when the plugin runs again
  stopFeatures() {
    const v = this.versionCheck;
    this.stopped = true;
    this.note("version-stopped", v);
    this.addCommand({ id: "export-files", name: "Export notes to Markdown files", callback: () => this.exportFiles() });
    this.addCommand({ id: "continue-anyway", name: `Continue anyway on Obsidian ${v.running}`, callback: () => this.continueAnyway() });
    const n = this.versionNotice = new import_obsidian50.Notice(createFragment((d) => {
      d.createDiv({ text: `Project Notebook is stopped: this Obsidian (${v.running}) is newer than the versions it was tested with (up to ${testedLine(v.tested)}).` });
      d.createDiv({ text: "So that nothing is changed by mistake, it does not open its database and writes nothing. Your notes stay as they are; notes left open stay as files and are saved to the notebook when it runs again." });
      d.createDiv({ text: "Export to files writes every note as a Markdown file into a new folder in this vault. To go back, install Obsidian " + testedLine(v.tested) + " (its installer) and turn off Settings \u2192 General \u2192 Automatic updates, or wait for a Project Notebook update tested with this version." });
      const row = d.createDiv({ cls: "pn-notice-btns" });
      const btn = (label, fn) => {
        const b = row.createEl("button", { text: label });
        b.onclick = (e) => {
          e.stopPropagation();
          void fn();
        };
      };
      btn("Export to files", () => this.exportFiles());
      btn("Continue anyway", () => this.continueAnyway());
      btn("Close", () => n.hide());
    }), 0);
  }
  async exportFiles() {
    const schema = await this.readSchema();
    if (Array.isArray(schema)) {
      new import_obsidian50.Notice(`Project Notebook could not export: its schema.json is not usable.
${schema.slice(0, 5).join("\n")}`, 0);
      return null;
    }
    try {
      const r = await exportToFiles(this, schema);
      this.note("export", r);
      new import_obsidian50.Notice(`Project Notebook exported ${plural(r.written, "note")} to the folder "${r.folder}"${r.fromFiles ? ` (${r.fromFiles} from their open files)` : ""}.`, 0);
      return r;
    } catch (e) {
      console.error("PN export", e);
      new import_obsidian50.Notice(`Project Notebook could not export: ${e.message}`, 0);
      return null;
    }
  }
  async continueAnyway() {
    const v = this.versionCheck;
    if (!this.stopped) return false;
    const a = await ask(this, `Continue on Obsidian ${v.running}?`, `Project Notebook has not been tested with this version of Obsidian. It may misbehave: its database, its notes and the parts of Obsidian it relies on could be affected. Exporting to files first keeps a copy you can read without the plugin. Your choice is remembered for Obsidian ${v.running}; a later version asks again.`, [["cancel", "Cancel", { cancel: true }], ["go", "Continue anyway", { warning: true }]]);
    if (a !== "go" || !this.stopped) return false;
    this.settings.continuedOn = v.running;
    await this.saveData(this.settings);
    this.stopped = false;
    this.versionNotice?.hide();
    this.versionNotice = null;
    this.removeCommand("continue-anyway");
    this.note("version-continued", v);
    await this.loadFeatures();
    return true;
  }
  async start() {
    const t0 = this.timing.layoutReady = performance.now();
    this.store.build();
    this.timing.storeBuilt = performance.now();
    for (const id of this.store.ids()) {
      const t = this.store.frontMatter(id)?.title;
      if (typeof t === "string") this.titles.set(id, t);
    }
    void this.workingCopies.writeRestored().then((r) => {
      if (r) this.timing.restoredTabs = performance.now();
    });
    this.registerEvent(this.app.metadataCache.on("changed", (f) => this.onChanged(f)));
    this.registerEvent(this.app.vault.on("modify", (f) => {
      if (f instanceof import_obsidian50.TFile && f.extension === PNOTE) {
        void this.onChanged(f);
        this.readingSections.redraw(f.path);
      }
    }));
    this.registerEvent(this.app.vault.on("create", (f) => {
      this.store.onCreate(f);
      this.bump();
    }));
    this.registerEvent(this.app.vault.on("delete", (f) => {
      this.store.onDelete(f);
      this.workingCopies.onDelete(f.path);
      this.bump();
      setTimeout(() => this.refreshTrash(), 300);
      this.pageGone(f.path);
    }));
    this.registerEvent(this.app.vault.on("rename", (f, old) => {
      this.store.onRename(f, old);
      this.workingCopies.onDelete(old);
      this.bump();
      this.pageGone(old);
    }));
    await this.rules.loadExceptions();
    const rec = await this.transactions.recover();
    if (rec && (rec.written.length || rec.conflicts.length)) new import_obsidian50.Notice(`Project Notebook: "${rec.title}" was interrupted last time; its notes have been brought in line with the database (${plural(rec.written.length, "note")} written${rec.conflicts.length ? `; could not write ${rec.conflicts.join(", ")}` : ""}).`, 0);
    try {
      Object.assign(this.nav, JSON.parse(await this.app.vault.adapter.read(`${STATE_DIR}/nav-${this.device}.json`)));
    } catch {
    }
    this.registerEvent(this.app.metadataCache.on("resolved", () => this.bump()));
    this.registerEvent(this.app.workspace.on("layout-change", () => {
      this.trackLeaves();
      this.updateLive((c) => c.dirty);
      this.workingCopies.reconcile();
    }));
    this.registerEvent(this.app.workspace.on("active-leaf-change", () => {
      this.updateLive((c) => c.dirty);
      const a = this.mainFile()?.basename || null;
      if ([...this.panels].some((p) => p.lastActive !== a)) this.renderPanels();
    }));
    this.registerEvent(this.app.workspace.on("file-open", (f) => {
      this.workingCopies.reconcile();
      this.pageLayout.recheckAll();
      if (this.refreshing) return;
      this.trackLeaves();
      this.onOpenNav(f);
      this.renderPanels();
    }));
    await this.refreshTrash();
    this.startMs = Math.round(performance.now() - t0);
    this.timing.started = performance.now();
    this.trackLeaves();
    this.bump();
    if (!this.app.vault.getAbstractFileByPath(MANAGED)) {
      try {
        await this.app.vault.createFolder(MANAGED);
      } catch (e) {
        console.error("PN managed folder", e);
      }
    }
    this.excludeManaged();
    await this.loadPanelState();
    if (this.settings.setupDone) await this.ensurePages();
    await this.ensurePanel();
    if (!this.settings.setupDone) setTimeout(() => this.openSetup(), 400);
    else if (this.settings.homeAtStart) await this.openHomeAtStart();
    this.note("started", { ms: this.startMs, build: this.store.stats.buildMs, files: this.store.files.size, held: this.store.held.size });
    void this.buildIfNeeded().then(() => {
      this.timing.built = performance.now();
      return this.database?.meta("built") ? this.workingCopies.startup() : null;
    }).then(() => {
      this.timing.ready = performance.now();
    });
  }
  onunload() {
    document.body.removeClass("pn-broken-plain");
    clearInterval(this._busyT);
    this.database?.close();
    this.database = null;
    if (!this.quitting && !this.stopped) this.excludeManaged(false);
  }
  // Round 2, decision 5: the managed folder in Obsidian's Excluded files (UP3: undocumented getConfig / setConfig), the
  // user's own entries kept as they are. Added at every start unless an entry already covers it (so never twice); removed
  // only when the plugin itself added it. Without the calls, or with a setting of a shape not known, nothing is changed
  // (the folder is then only hidden in the file explorer, by styles.css)
  excludeManaged(on = true) {
    const vault = undocumented("UP3", this.app.vault), key = "userIgnoreFilters";
    if (typeof vault.getConfig !== "function" || typeof vault.setConfig !== "function") {
      this.note("excluded-files", { on, done: false, why: "getConfig / setConfig missing" });
      return;
    }
    try {
      const raw = vault.getConfig(key) ?? [];
      if (!Array.isArray(raw)) {
        this.note("excluded-files", { on, done: false, why: "not a list", raw });
        return;
      }
      const cur = raw, covers = (x) => x === EXCLUDED_ENTRY || x === MANAGED;
      if (on) {
        if (cur.some(covers)) {
          this.note("excluded-files", { on, done: false, why: "already there", added: this.settings.excludedAdded });
          return;
        }
        vault.setConfig(key, [...cur, EXCLUDED_ENTRY]);
        this.settings.excludedAdded = true;
        void this.saveData(this.settings);
      } else {
        if (!this.settings.excludedAdded) return;
        if (cur.includes(EXCLUDED_ENTRY)) vault.setConfig(key, cur.filter((x) => x !== EXCLUDED_ENTRY));
        this.settings.excludedAdded = false;
        void this.saveData(this.settings);
      }
      this.note("excluded-files", { on, done: true, now: vault.getConfig(key) });
    } catch (e) {
      console.error("PN excluded files", e);
      this.note("excluded-files", { on, done: false, why: e.message });
    }
  }
  // Round 3, decision 1: a database never filled is built from the vault's .pnote files (DatabaseBuild; Markdown files
  // are user files, never read for it). No history rows: the build is not an action. The .pnote files are then removed
  // by the working copies' start-up (as files left over: nothing to commit, they equal the rows), unless a tab shows them
  async buildIfNeeded() {
    const database = this.database;
    if (!database || database.meta("built")) return;
    try {
      const r = await this.transactions.queue("build", async () => {
        const rep = await new DatabaseBuild(this.app, this.store, this.layout, database, this.transactions.rows, this.transactions.links).run();
        this.store.loadDatabase();
        return rep;
      });
      for (const [id, f] of this.store.files) if (f.extension === PNOTE && database.exists(id) && this.workingCopies.sectioned(f.path)) {
        const t = await this.app.vault.cachedRead(f);
        if (!hasMarkChars(t)) this.workingCopies.remember(f.path, t, []);
      }
      this.bump();
      const failed = [...Object.values(r.objects), ...Object.values(r.links)].reduce((n, x) => n + x.failed.length, 0);
      this.note("database-build", { ms: r.ms, failed });
      if (failed) new import_obsidian50.Notice(`Project Notebook: ${failed} notes or links could not be put into the database (the reasons are in the database's build report).`);
    } catch (e) {
      console.error("PN database build", e);
      new import_obsidian50.Notice(`Project Notebook could not build its database from the notes (${e.message}). It tries again at the next start.`, 0);
    }
  }
  commands() {
    this.globalCommands = [];
    const cmd = (id, name, fn, hotkeys) => {
      this.addCommand({ id, name, callback: fn, ...hotkeys ? { hotkeys } : {} });
      if (id !== "do") this.globalCommands.push({ id, title: name, action: fn });
    };
    const onActive = (id, name, test, fn) => this.addCommand({ id, name, checkCallback: (chk) => {
      const a = this.mainFile()?.basename;
      if (!a || !test(a)) return false;
      if (!chk) fn(a);
      return true;
    } });
    cmd("setup", "Set up Project Notebook", () => this.openSetup());
    cmd("new-task", "New task", () => new TaskForm(this, this.newContext("Task", this.mainFile()?.basename)).open());
    for (const n of BUILT.filter((n2) => n2 !== "Task")) cmd("new-" + n.toLowerCase(), `New ${TYPE_LABEL[n]}`, () => this.openNewForm(n, this.newContext(n, this.mainFile()?.basename)));
    onActive("edit", "Edit this note", (id) => !!this.nameOf(id), (id) => this.openEdit(id));
    onActive("add-subtask", "Add subtask to this task", (id) => this.isTask(id), (id) => new TaskForm(this, { parent: id }).open());
    onActive("move-under", "Move this task under\u2026", (id) => this.isTask(id), (id) => this.pickParent(id));
    onActive("related-to", "Mark related to\u2026", (id) => this.isTask(id) || KNOWLEDGE.includes(this.nameOf(id)), (id) => this.isTask(id) ? this.pickRelated(id) : this.pickKnowledgeFor(id));
    onActive("delete", "Delete this note\u2026", (id) => !!this.nameOf(id), (id) => this.deleteAny(id));
    onActive("archive", "Archive or restore this note", (id) => this.listed(id) && (this.archived(id) || this.canOwnMark(id)), (id) => this.archived(id) ? this.restore(id) : this.archive(id));
    onActive("add-progress-note", "Add progress note", (id) => this.isTask(id), (id) => new LogForm(this, id).open());
    const inEditor = (chk, fn) => {
      const cm = this.activeSectionEditor();
      if (!cm) return false;
      if (!chk) fn(cm);
      return true;
    };
    this.addCommand({ id: "add-section", name: "Add section at the cursor", checkCallback: (chk) => inEditor(chk, (cm) => new TextDialog(this, "Add section", "", (v) => this.addSection(cm, v, false)).open()) });
    this.addCommand({ id: "add-subsection", name: "Add subsection at the cursor", checkCallback: (chk) => inEditor(chk, (cm) => new TextDialog(this, "Add subsection", "", (v) => this.addSection(cm, v, true)).open()) });
    this.addCommand({ id: "rename-section", name: "Rename this section", checkCallback: (chk) => {
      const cm = this.activeSectionEditor(), m = cm ? this.sectionMarkers.current(cm) : null;
      if (!cm || !m) return false;
      if (!chk) new TextDialog(this, "Rename section", m.name, (v) => {
        if (!this.sectionMarkers.rename(cm, m.id, v)) new import_obsidian50.Notice("Not renamed: a section needs a name.");
      }).open();
      return true;
    } });
    this.addCommand({ id: "delete-section", name: "Delete this section (its text joins the section above)", checkCallback: (chk) => {
      const cm = this.activeSectionEditor(), m = cm ? this.sectionMarkers.current(cm) : null;
      if (!cm || !m) return false;
      if (!chk) this.deleteSection(cm, m);
      return true;
    } });
    onActive("change-title", "Change title", (id) => this.frontMatter(id)?.title != null && !!this.nameOf(id), (id) => new TextDialog(this, "Change title", this.titleOf(id), (v) => this.changeTitle(id, v)).open());
    cmd("do", "Action palette", () => new ActionPalette(this).open(), [{ modifiers: ["Mod", "Shift"], key: "P" }]);
    cmd("jump", "Navigation palette", () => new NavigationPalette(this).open(), [{ modifiers: ["Mod"], key: "J" }]);
    cmd("check-references", "Check references", () => this.checkReferences());
    cmd("undo", "Undo last action", () => this.undoLast(), [{ modifiers: ["Mod", "Alt"], key: "Z" }]);
    cmd("redo", "Redo", () => this.redoLast(), [{ modifiers: ["Mod", "Alt", "Shift"], key: "Z" }]);
    cmd("history", "History (undo an earlier action)", () => new HistoryDialog(this).open());
    cmd("go-home", "Go to Home", () => this.openId(this.page("home")));
    cmd("open-panel", "Open the Navigator", () => this.ensurePanel(true));
    onActive("toggle-pin", "Pin or unpin this note in the Navigator", (id) => this.listed(id), (id) => this.togglePin(id));
  }
  // round 3, phase 4 (decision 7): Ctrl+S in our note view (its scope, TitledView): the editor saved as Obsidian's own
  // Ctrl+S would, then a notebook note checked and committed at once (refused: the bar). A file that is not a notebook
  // note (a Markdown file shown in our view) is only saved
  async saveKey(view) {
    const f = view.file;
    if (!f) return;
    try {
      await view.save();
    } catch (e) {
      console.error("PN save", f.path, e);
    }
    if (f.extension !== PNOTE) {
      this.note("ctrl-s", { path: f.path, saved: true });
      return;
    }
    const r = await this.workingCopies.commitNow(f.path);
    if (!r) return;
    const title = this.titleOf(f.basename);
    this.note("ctrl-s", { path: f.path, ok: r.ok, steps: r.steps, others: r.others ?? [] });
    if (!r.ok) new import_obsidian50.Notice(`${title}: can't be saved to the notebook (${r.problems.map((p) => p.message).join("; ")}). Nothing was saved; see the bar above the note.`, 6e3);
    else if (r.steps) new import_obsidian50.Notice(`Saved to the notebook: ${title}`, 2e3);
    else new import_obsidian50.Notice(`${title}: nothing new to save to the notebook`, 2e3);
  }
  // ---------- basics ----------
  note(ev, extra) {
    this.log.push({ time: Date.now(), event: ev, extra });
    if (this.log.length > 800) this.log.shift();
  }
  async save() {
    await this.saveData(this.settings);
    this.database?.setMeta("you", this.settings.you);
  }
  applyBodyClasses() {
    document.body.toggleClass("pn-broken-plain", !this.settings.brokenLinkCreates);
  }
  // the user typed or clicked in the last 3 s (a change Obsidian reports was made here, not by another app writing the file)
  recentInput() {
    return Date.now() - this.lastInput < 3e3 && document.hasFocus();
  }
  mainFile() {
    return this.app.workspace.getMostRecentLeaf()?.view?.file || null;
  }
  // every note the plugin opens goes through its working copy: the file written from the database first (phase 5)
  async openId(id, newTab = false) {
    if (id) await this.workingCopies.open(id, newTab);
  }
  // a note whose properties cannot be read is not edited (step 4c, rule a): nothing could be shown or saved
  openEdit(id) {
    const b = this.store.broken.get(id);
    if (b) {
      this.choiceNotice(`Can't edit ${this.titleOf(id)}: its properties can't be read${b.line ? ` (line ${b.line})` : ""}. ${b.message}`, [["Open at line", () => this.openAtLine(id)]]);
      return;
    }
    const n = this.nameOf(id);
    if (n === "Task") new TaskForm(this, {}, id).open();
    else if (n === "LogEntry") new LogForm(this, this.store.target("LogEntryOf", id) ?? id, id).open();
    else if (n) new NoteForm(this, n, {}, id).open();
  }
  openNewForm(name, ctx = {}) {
    if (!IN_DATABASE.includes(name)) {
      new import_obsidian50.Notice(`${capitalize(TYPE_LABEL[name] || name)}: ${NOT_IN_PROTOTYPE}`);
      return;
    }
    if (name === "Task") new TaskForm(this, ctx).open();
    else new NoteForm(this, name, ctx).open();
  }
  openSetup() {
    new SetupForm(this).open();
  }
  awaitIndexed(path) {
    return new Promise((res) => {
      const l = this.waiters.get(path) || [];
      l.push(res);
      this.waiters.set(path, l);
    });
  }
  resolveWaiters(path) {
    const w = this.waiters.get(path);
    if (w) {
      this.waiters.delete(path);
      for (const r of w) r(false);
    }
  }
  choiceNotice(text, buttons, ms = 12e3) {
    const n = new import_obsidian50.Notice(createFragment((d) => {
      d.createDiv({ text });
      const row = d.createDiv({ cls: "pn-notice-btns" });
      for (const [label, fn] of buttons) {
        const b = row.createEl("button", { text: label });
        b.onclick = async (e) => {
          e.stopPropagation();
          n.hide();
          if (fn) await fn();
        };
      }
    }), ms);
    this.note("notice", text);
    return n;
  }
  // what a new task takes from the note it is made from
  contextOf(id) {
    const n = id && this.nameOf(id);
    if (n === "Project" || n === "Area") return { homes: [id] };
    if (n === "Meeting") return { meeting: id };
    if (n === "Person" && !this.isYou(id)) return { notify: [id] };
    if (n === "Task") return { parent: id };
    return {};
  }
  // what a new note takes from the page it is made from. From its type's "All" view (Projects, Meetings, General
  // Knowledge) it starts as an exception to its "…-has-home" expectation
  newContext(name, id) {
    const n = id && this.nameOf(id), key = id && !n ? this.pageKeyOf(id) : null;
    if (key) return name === "Project" && key === "projects" || name === "Meeting" && key === "meetings" || KNOWLEDGE.includes(name) && key === "knowledge" ? { fromAll: true } : {};
    if (!n) return {};
    if (name === "Task") return this.contextOf(id);
    const it = id;
    const homes = n === "Project" || n === "Area" ? [it] : n === "Task" || n === "Meeting" ? this.upsOf(n === "Task" ? this.ancestors(it).slice(-1)[0] || it : it).filter((h) => !this.isTask(h)) : [];
    if (name === "Project") return { areas: homes.filter((h) => this.nameOf(h) === "Area") };
    if (name === "Meeting" || KNOWLEDGE.includes(name)) return { homes };
    return {};
  }
  // the step box: the parent's one owner; with several, You if you are one of them; else none
  stepOwner(parent) {
    const o = this.ownersOf(parent);
    if (o.length === 1) return [o[0]];
    const y = this.you();
    return y && o.includes(y) ? [y] : [];
  }
  newMenu(e) {
    const m = new import_obsidian50.Menu(), cur = this.mainFile()?.basename;
    for (const n of ["Task", "Project", "Area", "Meeting", "Person"]) m.addItem((i) => i.setTitle(capitalize(TYPE_LABEL[n])).onClick(() => this.openNewForm(n, this.newContext(n, cur))));
    m.addSeparator();
    for (const n of KNOWLEDGE) m.addItem((i) => i.setTitle(KNOWLEDGE_LABEL[n]).onClick(() => this.openNewForm(n, this.newContext(n, cur))));
    m.showAtMouseEvent(e);
  }
  knowledgeMenu(e, ctx) {
    if (!e) {
      this.openNewForm("Note", ctx);
      return;
    }
    const m = new import_obsidian50.Menu();
    for (const n of KNOWLEDGE) m.addItem((i) => i.setTitle(KNOWLEDGE_LABEL[n]).onClick(() => this.openNewForm(n, ctx)));
    m.showAtMouseEvent(e);
  }
  pickPerson(title, fn) {
    new PickPalette(this, this.people().map((id) => ({ label: this.label(id), title: this.titleOf(id), id })), title, (it) => fn(it.isNew ? { name: it.value } : it.id), "+ New person").open();
  }
  pickPeople(project) {
    const cur = new Set(this.store.targets("ProjectPerson", project));
    new MultiPickDialog(this, `People involved in ${this.titleOf(project)}`, this.people(), cur, async (picked, news) => {
      const transaction = new Transaction2(this, `Involved people: ${this.titleOf(project)}`);
      for (const p of cur) if (!picked.has(p)) transaction.detach("ProjectPerson", project, p);
      for (const p of picked) if (!cur.has(p)) transaction.attach("ProjectPerson", project, p);
      for (const p of this.peopleIn(transaction, news.map((name) => ({ name })))) transaction.attach("ProjectPerson", project, p);
      await this.runOrShow(transaction);
    }, "+ New person").open();
  }
  // One list of a note's actions: the ⋯ menu and the Action palette both read it. `group` 2 = after the separator.
  pageActions(id) {
    const n = this.nameOf(id), out = [], add = (title, fn, group = 1) => out.push({ title, action: fn, group });
    if (!n) return out;
    const arch = this.archived(id);
    if (!arch) add("Edit", () => this.openEdit(id));
    if (n === "LogEntry") {
      add("Delete\u2026", () => this.deleteAny(id), 2);
      return out;
    }
    if (n === "Task") {
      add("Add subtask", () => new TaskForm(this, { parent: id }).open());
      if (!arch) {
        add("Add progress note", () => new LogForm(this, id).open());
        add("Cancel it", () => this.requestDone(id, true, true));
      }
      add("Move under\u2026", () => this.pickParent(id));
      if (this.parentOf(id)) add("Move to top level", () => this.moveUnder(id, null));
      add("Mark related to\u2026", () => this.pickRelated(id));
    }
    if (n === "Project") {
      add("Set next action\u2026", () => this.pickNextAction(id));
      if (!arch) add("Write where I left off", () => new TextDialog(this, `Where I left off: ${this.titleOf(id)}`, this.frontMatter(id).left_off || "", (v) => this.writeLeftOff(id, v)).open());
      add("Involved people\u2026", () => this.pickPeople(id));
    }
    if (KNOWLEDGE.includes(n)) add("Mark related to\u2026", () => this.pickKnowledgeFor(id));
    if (this.schema.implements(n, "IContainer")) add("Move contents to\u2026", () => this.pickContainerFor(id, `Move the contents of ${this.titleOf(id)} to\u2026`, (t) => this.moveContentsTo(id, t)));
    if (arch) add("Restore\u2026", () => this.restore(id));
    else if (this.canOwnMark(id)) add("Archive\u2026", () => this.archive(id));
    const on = this.pins.includes(id);
    add(on ? "Unpin from the Navigator" : "Pin to the Navigator", () => this.togglePin(id), 2);
    if (!this.isYou(id)) add("Delete\u2026", () => this.deleteAny(id), 2);
    return out;
  }
  objectMenu(id, e) {
    const m = new import_obsidian50.Menu();
    let g = 1;
    for (const a of this.pageActions(id)) {
      if (a.group !== g) {
        m.addSeparator();
        g = a.group;
      }
      m.addItem((i) => i.setTitle(a.title).onClick(a.action));
    }
    m.showAtMouseEvent(e);
  }
  // ---------- change events ----------
  async onChanged(f) {
    this.store.onChanged(f);
    const w = this.waiters.get(f.path);
    if (w) {
      this.waiters.delete(f.path);
      for (const r of w) r(true);
    }
    const imp = this.workingCopies.onChanged(f.path);
    if (imp) await imp;
    this.bump();
    const id = f.basename, fm = this.store.frontMatter(id);
    if (!fm || !this.nameOf(id)) return;
    const wrote = this.transactions.written.get(f.path), ownText = wrote !== void 0 && this.transactions.readText(f.path) === wrote;
    if (typeof fm.title === "string" && !this.bad(id, "aliases")) {
      const t = fm.title, old = this.titles.get(id);
      this.titles.set(id, t);
      if (old !== void 0 && old !== t && t.trim()) {
        if (wrote !== void 0 && this.workingCopies.propertiesOf(wrote)?.title === t) this.refreshViews(id, t);
        else this.redrawTitles(f);
      }
    }
    if (fm.type === "task" && !ownText && this.recentInput() && this.doneKnown(id) && !this.bad(id, "done_date") && !this.bad(id, "status")) {
      const done = fm.done === true, needs = done ? !fm.done_date : !!fm.done_date || fm.status === "cancelled";
      if (needs) {
        const transaction = new Transaction2(this, `Done: ${this.titleOf(id)}`, { raw: true, pending: true });
        this.stampDone(transaction, id, done, false);
        await this.runOrShow(transaction);
      }
    }
  }
  get cacheVersion() {
    return this.store.version;
  }
  bump() {
    this.store.version++;
    this.scheduleUpdate();
  }
  scheduleUpdate() {
    if (this._raf) return;
    if (this.busy) {
      if (!this._busyT) this._busyT = setInterval(() => {
        if (!this.busy) {
          clearInterval(this._busyT);
          this._busyT = null;
          this.scheduleUpdate();
        }
      }, 200);
      return;
    }
    const run = () => {
      const t0 = performance.now();
      this.updateLive();
      this.renderPanels();
      this.pageLayout.recheckAll();
      this.refreshLogs();
      this._lastEnd = performance.now();
      this._gap = Math.min(3e3, 4 * (this._lastEnd - t0));
      this._raf = null;
      clearTimeout(this._sweepT);
      this._sweepT = setTimeout(() => this.rules.sweep(), 1500);
    };
    const wait = Math.max(0, (this._lastEnd || 0) + (this._gap || 0) - performance.now());
    const go = () => {
      this._raf = window.requestIdleCallback ? window.requestIdleCallback(run, { timeout: 500 }) : window.requestAnimationFrame(run);
    };
    if (wait > 0) {
      this._raf = -1;
      setTimeout(go, wait);
    } else go();
  }
  updateLive(filter) {
    for (const c of [...this.live]) {
      if (filter && !filter(c)) continue;
      try {
        c.update();
      } catch (e) {
        console.error(e);
      }
    }
  }
  async writeState(name, data) {
    const ad = this.app.vault.adapter;
    try {
      if (!await ad.exists(STATE_DIR)) await ad.mkdir(STATE_DIR);
      await ad.write(`${STATE_DIR}/${name}`, JSON.stringify(data, null, 1));
    } catch (e) {
      console.error(e);
    }
  }
  // ---------- step 10: setup, and the fixed pages kept ----------
  // Round 3, decision 2: the views' .pnview files are written empty (the file is only the view's address, PageView draws
  // it); Archive.md is still a Markdown page written through a transaction, as in round 2
  pageText(p) {
    return `---
${(0, import_obsidian50.stringifyYaml)({ type: p.type, ...p.type === "page" ? { page: p.key } : {}, title: p.title })}---
\`\`\`pn-page
\`\`\`
`;
  }
  missingPages() {
    return PAGES.filter((p) => !(this.app.vault.getAbstractFileByPath(p.file) instanceof import_obsidian50.TFile));
  }
  // the missing views' files written (a file in the way, such as a folder of that name, is left alone and reported)
  async writeViewFiles(pages) {
    const made = [];
    for (const p of pages) if (p.file.endsWith(`.${PNVIEW}`)) {
      try {
        await this.app.vault.create(p.file, "");
        made.push(p.file);
      } catch (e) {
        console.error("PN view file", p.file, e);
      }
    }
    return made;
  }
  async ensurePages() {
    const miss = this.missingPages();
    if (!miss.length) return;
    const views = await this.writeViewFiles(miss), md = miss.filter((p) => !p.file.endsWith(`.${PNVIEW}`));
    if (md.length) {
      const transaction = new Transaction2(this, "Put back missing pages", { raw: true });
      for (const p of md) transaction.createAt(p.file, { type: p.type, ...p.type === "page" ? { page: p.key } : {}, title: p.title }, "```pn-page\n```\n");
      const r = await this.runOrShow(transaction);
      if (!r?.ok && !views.length) return;
    }
    const back = miss.filter((p) => this.app.vault.getAbstractFileByPath(p.file) instanceof import_obsidian50.TFile);
    if (!back.length) return;
    new import_obsidian50.Notice(`Project Notebook put back: ${back.map((p) => p.title).join(", ")}.`, 8e3);
    this.note("pages-repaired", back.map((p) => p.file));
  }
  // a view's file deleted or renamed away: put back at once (decision 2: permanent, so links to it keep working)
  pageGone(path) {
    if (!this.settings.setupDone || this.closing || !PAGES.some((p) => p.file === path && p.file.endsWith(`.${PNVIEW}`))) return;
    window.setTimeout(() => {
      if (!this.closing && this.database) void this.ensurePages();
    }, 0);
  }
  async runSetup(name, areas) {
    const transaction = new Transaction2(this, this.settings.setupDone ? "Set up again (repair)" : "Set up Project Notebook", { raw: true });
    const views = await this.writeViewFiles(this.missingPages());
    for (const p of this.missingPages()) transaction.createAt(p.file, { type: p.type, ...p.type === "page" ? { page: p.key } : {}, title: p.title }, "```pn-page\n```\n");
    let you = this.you() ? null : transaction.create("Person", name, {}, PERSON_BODY);
    const have = new Set(this.ofName("Area", true).map((a) => normalizeText(this.titleOf(a))));
    const made = [];
    for (const a of areas) {
      if (have.has(normalizeText(a))) continue;
      have.add(normalizeText(a));
      made.push(transaction.create("Area", a, { ordered: true }, bodyFor("Area", "")));
    }
    if (!transaction.isEmpty()) {
      const r = await this.run(transaction);
      if (!r?.ok) return false;
    }
    if (you) this.settings.you = you;
    const first = !this.settings.setupDone;
    this.settings.setupDone = true;
    await this.save();
    if (!await this.app.vault.adapter.exists(STATE_DIR)) await this.app.vault.adapter.mkdir(STATE_DIR);
    if (!await this.app.vault.adapter.exists(`${STATE_DIR}/exceptions.json`)) await this.rules.saveExceptions();
    this.store.version++;
    this.bump();
    this.note("setup", { first, pages: transaction.changes.size + views.length, areas: made.length });
    await this.ensurePanel(true);
    await this.openId(this.page("home"));
    const what = [...transaction.changes.values()].map((c) => c.kind === "create" ? typeof c.frontMatter.title === "string" ? c.frontMatter.title : c.id : null).filter(Boolean);
    new import_obsidian50.Notice(first ? `Set up. You = ${name}. Start with \u201C+ New\u201D in the Navigator.` : what.length ? `Made: ${what.join(", ")}.` : "Everything was already there.", 8e3);
    return true;
  }
  // ---------- the integrity check: every constraint over the whole vault ----------
  checkReferences() {
    const t0 = performance.now(), rows = [], add = (id, rule, what, act) => rows.push({ id, rule, what, action: act });
    const transaction = new Transaction2(this, "check"), v = transaction.view(), objects = [...this.store.ids()].filter((id) => this.nameOf(id) || this.isLinkNote(id));
    const edges = [];
    for (const l of this.store.contrib.values()) edges.push(...l);
    const ctx = { objects: objects.filter((id) => this.nameOf(id)), newEdges: edges };
    for (const r of this.rules.constraintsList) {
      let ps = [];
      try {
        ps = r.check(v, transaction, ctx);
      } catch (e) {
        console.error(e);
      }
      for (const p of ps) if (!p.missing) add(p.id, r.id, p.message);
    }
    for (const [id, paths] of this.store.duplicateIds) add(id, "C-unique-id", `${paths.length} files share the ID ${id}: ${paths.join(", ")}`);
    const missing = /* @__PURE__ */ new Map();
    for (const e of edges) {
      const end = e.via && !this.exists(e.from) ? e.from : e.to === null ? null : !this.exists(e.to) && !this.schema.singletons[e.to] ? e.to : void 0;
      if (end === void 0) continue;
      const key = end || "text:" + e.text, other = end === e.from ? e.to : e.via ? this.store.resolve(this.frontMatter(e.via)?.from)?.to || e.from : e.from;
      if (!missing.has(key)) missing.set(key, { end, text: e.text, uses: [] });
      missing.get(key).uses.push(`${RELATIONSHIP_LABEL[e.relationship] || e.relationship}: ${this.titleOf(other)}`);
    }
    for (const [key, m] of missing) {
      const inT = m.end && this.trash.has(m.end), name = m.end ? this.titleOf(m.end, m.text) : `\u201C${m.text}\u201D`, uses = [...new Set(m.uses)];
      rows.push({ id: key, label: `${name}${inT ? " (deleted)" : ""}`, rule: "C-link-ends-exist", what: `${inT ? "In .trash" : "Cannot be found"}; ${plural(uses.length, "link")} still point${uses.length === 1 ? "s" : ""} at it: ${uses.slice(0, 8).join("; ")}${uses.length > 8 ? "; \u2026" : ""}`, action: inT ? ["Restore", () => this.restoreId(m.end)] : null });
    }
    for (const [src, m] of Object.entries(this.app.metadataCache.unresolvedLinks)) for (const target of Object.keys(m)) {
      const id = src.split("/").pop().replace(/\.(md|pnote)$/, "");
      if (this.workingCopies.inDatabase(target.split("/").pop().split("#")[0].replace(/\.(md|pnote)$/, "")) || missing.has(target) || edges.some((e) => (e.via || e.from) === id && (e.text === target || e.to === target))) continue;
      add(id, "link", `[[${target}]] cannot be found`, this.trash.has(target) ? ["Restore", () => this.restoreId(target)] : null);
    }
    for (const m of this.allMentions()) {
      const found = this.store.held.has(m.object) || this.store.files.has(m.object) || !!this.schema.singletons[m.object];
      if (!found) {
        add(m.note, "link", `[[${m.object}]] cannot be found`, this.trash.has(m.object) ? ["Restore", () => this.restoreId(m.object)] : null);
        continue;
      }
      if (m.objectSection && this.workingCopies.inDatabase(m.object) && this.sectionName(m.object, m.objectSection) === null) add(m.note, "link", `a link to a section of ${this.titleOf(m.object)} that it does not have (deleted?)`);
    }
    for (const f of this.app.vault.getMarkdownFiles()) {
      const ty = this.app.metadataCache.getFileCache(f)?.frontmatter?.type;
      if ((this.schema.nameOfType(ty) || ty === "link") && !this.schema.idRe.test(f.basename)) {
        const orig = f.basename.match(/^(.+?) \d+$/)?.[1];
        rows.push({ id: f.path, label: f.path, rule: "C-unique-id", what: `Has type: ${ty} but its file name is not an ID${orig && this.exists(orig) ? ` (a copy of ${this.titleOf(orig)}?)` : ""}. Project Notebook ignores it; delete it, or keep it as a plain note.` });
      }
    }
    const seen = /* @__PURE__ */ new Set(), out = rows.filter((r) => {
      const k = r.id + r.rule + r.what;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    const ms = Math.round(performance.now() - t0);
    this.note("check-references", { rows: out.length, ms });
    new ReportDialog(this, out, ms, objects.length).open();
    return out.map((r) => ({ id: r.id, rule: r.rule, what: r.what, act: r.action?.[0] || null }));
  }
  isLinkNote(id) {
    return this.store.isLinkNote(id);
  }
  // ---------- .trash (rule 8): display and Restore only ----------
  async refreshTrash() {
    const ad = this.app.vault.adapter, out = /* @__PURE__ */ new Map();
    try {
      if (await ad.exists(".trash")) for (const p of (await ad.list(".trash")).files) {
        const m = p.split("/").pop().match(/^(.+?)( \d+)?\.md$/);
        if (!m) continue;
        if (!this.trashTitles.has(p)) {
          try {
            const fmTxt = (await ad.read(p)).match(/^---\n([\s\S]*?)\n---/);
            const y = fmTxt ? (0, import_obsidian50.parseYaml)(fmTxt[1]) : null;
            this.trashTitles.set(p, y?.title != null ? String(y.title) : null);
          } catch {
            this.trashTitles.set(p, null);
          }
        }
        const prev = out.get(m[1]);
        if (!prev || (await ad.stat(p))?.mtime > (await ad.stat(prev))?.mtime) out.set(m[1], p);
      }
    } catch (e) {
      console.error(e);
    }
    this.trash = out;
    this.bump();
  }
  trashTitle(id) {
    const p = this.trash.get(id);
    return p ? this.trashTitles.get(p) : null;
  }
  pathForId(id) {
    const pre = String(id).match(/^([A-Z]+)-\d{8}/)?.[1];
    if (pre === "L") return `${this.schema.linkNotes.folder}/${id}.md`;
    const o = Object.values(this.schema.objects).find((x) => x.prefix === pre + "-");
    return o ? `${o.folder}/${id}.md` : `${id}.md`;
  }
  async restoreId(id) {
    const ad = this.app.vault.adapter, origPath = this.pathForId(id), re = new RegExp(`^${escapeRegExp(id)}( \\d+)?\\.md$`);
    const list = await ad.exists(".trash") ? (await ad.list(".trash")).files : [];
    const cands = list.filter((p) => re.test(p.split("/").pop()));
    if (!cands.length) {
      new import_obsidian50.Notice(`Could not restore ${id}: not in .trash`);
      return { ok: false };
    }
    let best = cands[0], bm = -1;
    for (const c2 of cands) {
      const st = await ad.stat(c2);
      if (st && st.mtime > bm) {
        bm = st.mtime;
        best = c2;
      }
    }
    if (await ad.exists(origPath)) {
      new import_obsidian50.Notice("Could not restore: a file with that name exists again");
      return { ok: false };
    }
    const transaction = new Transaction2(this, `Restore ${this.trashTitle(id) || id}`, { raw: true });
    transaction.createAt(origPath, {}, "");
    const c = transaction.changes.get(id);
    const text = await ad.read(best);
    const fp = frontMatterText(text);
    c.frontMatter = fp ? (0, import_obsidian50.parseYaml)(fp.replace(/^---\n/, "").replace(/\n---\n?$/, "")) || {} : {};
    c.body = text.slice(fp.length);
    const r = await this.runOrShow(transaction);
    if (!r?.ok) return { ok: false };
    try {
      await ad.remove(best);
    } catch {
    }
    await this.refreshTrash();
    new import_obsidian50.Notice(`Restored ${this.titleOf(id)}`);
    return { ok: true };
  }
  // ---------- our note view ----------
  // A link to a note with no file, opened by Obsidian itself (not caught by our link opener), makes Obsidian create the
  // file first. Undocumented (UP1, Claude's judgement for the prototype): with a file parent creator for .pnote it makes
  // an empty .pnote (in the managed folder for ID-only links) and opens it in our view, whose setState fills it from the
  // database before anything reads it. Missing: Obsidian makes "ID.pnote.md" instead; the link opener stays the way in
  registerPnoteCreator() {
    const fm = undocumented("UP1", this.app.fileManager);
    this.pnoteCreator = false;
    if (typeof fm.registerFileParentCreator !== "function") {
      console.warn("PN: no file parent creator in this Obsidian; links to closed notes open through the plugin only");
      return;
    }
    fm.registerFileParentCreator(PNOTE, () => {
      const f = this.app.vault.getAbstractFileByPath(MANAGED);
      return f instanceof import_obsidian50.TFolder ? f : this.app.vault.getRoot();
    });
    this.pnoteCreator = true;
    this.register(() => fm.unregisterFileCreator?.(PNOTE));
  }
  // open a file in a tab through the plugin, as Obsidian's openFile does with the view type of its choice: a view's
  // .pnview in its page view (round 3), every other file (notebook notes, Archive) straight in our note view
  async openIn(leaf, file, state) {
    const type = file.extension === PNVIEW ? PAGE_VIEW : VIEW;
    await leaf.setViewState({ type, state: { ...state?.state, file: file.path }, active: state?.active ?? true, group: state?.group }, state?.eState);
  }
  // a view change of ours finished (a tab refreshed): working copies no tab shows
  // are closed only once none is in progress, so a note between two views is never taken for closed
  viewDone() {
    this.viewChanges = Math.max(0, this.viewChanges - 1);
    if (!this.viewChanges) this.workingCopies.reconcile();
  }
  refreshWorkingCopyBars() {
    this.app.workspace.iterateAllLeaves((l) => {
      if (l.view instanceof TitledView) l.view.updateWorkingCopyBar();
    });
  }
  // ---------- sections (round 4, phase 2) ----------
  // the note view an editor belongs to (the plugin's own registered extension tracks the editors)
  viewOfEditor(cm) {
    let v = null;
    this.app.workspace.iterateAllLeaves((l) => {
      if (!v && l.view instanceof import_obsidian50.MarkdownView && l.view.contentEl.contains(cm.dom)) v = l.view;
    });
    return v;
  }
  editorOfView(view) {
    return [...this.sectionMarkers.views].find((v) => view.contentEl.contains(v.dom)) ?? null;
  }
  // the active tab's editor when it edits a notebook note with sections (Live Preview or Source mode)
  activeSectionEditor() {
    const v = this.app.workspace.getActiveViewOfType(TitledView);
    if (!v?.file || v.getMode() !== "source" || !this.workingCopies.sectioned(v.file.path)) return null;
    const cm = this.editorOfView(v);
    return cm && this.sectionMarkers.state(cm)?.ready ? cm : null;
  }
  addSection(cm, name, sub) {
    const id = this.sectionMarkers.addSection(cm, name, sub);
    this.note("section-add", { id, name, sub });
    if (!id) new import_obsidian50.Notice(name.trim() ? "Not added: no section above at the level before it." : "Not added: a section needs a name.");
    return id;
  }
  deleteSection(cm, m) {
    const r = this.sectionMarkers.remove(cm, m.id);
    this.note("section-delete", { id: m.id, r });
    if (r === "has-subsections") new import_obsidian50.Notice(`Not deleted: "${m.name}" has subsections. Delete them first.`);
    return r;
  }
  // round 5, phase 2 (#328): a section header's ⋯ menu in the editor: round 4's UI for that section
  sectionMenu(cm, m, e) {
    const menu = new import_obsidian50.Menu();
    menu.addItem((i) => i.setTitle("Rename").setIcon("pencil").onClick(() => new TextDialog(this, "Rename section", m.name, (v) => {
      if (!this.sectionMarkers.rename(cm, m.id, v)) new import_obsidian50.Notice("Not renamed: a section needs a name.");
    }).open()));
    menu.addItem((i) => i.setTitle("Add subsection").setIcon("list-plus").onClick(() => new TextDialog(this, "Add subsection", "", (v) => {
      const id = this.sectionMarkers.addSubsectionOf(cm, m.id, v);
      this.note("section-add", { id, name: v, sub: true, of: m.id });
      if (!id) new import_obsidian50.Notice(v.trim() ? "Not added: sections nest six levels deep at most." : "Not added: a section needs a name.");
    }).open()));
    menu.addItem((i) => i.setTitle("Delete").setIcon("trash-2").onClick(() => this.deleteSection(cm, m)));
    this.note("section-menu", { id: m.id });
    menu.showAtMouseEvent(e);
  }
  // Reading views of this file drawn again (a section renamed or removed changes no text): their headers redrawn from the
  // marks (round 5, phase 2; round 4 rendered them in full)
  rerenderReading(path) {
    this.readingSections.redraw(path);
  }
  pageHasLog(path) {
    if (!path.endsWith("." + PNOTE) || !this.workingCopies) return false;
    if (this.logPages.has(path)) return true;
    const yes = this.workingCopies.hasLog(idOfPath(path));
    if (yes) this.logPages.add(path);
    return yes;
  }
  logRelated(path) {
    return this.pageHasLog(path) || path.endsWith("." + PNOTE) && this.nameOf(idOfPath(path)) === "LogEntry";
  }
  canAddEntry(path) {
    const id = idOfPath(path);
    return this.exists(id) && !this.archived(id);
  }
  // an entry's header: its date, type and title (never in the text), and whether its region on its task's page is
  // read-only (its text has changes not saved yet in its own tab, #326)
  entryInfo(id) {
    return { date: this.text(id, "date") || "", kind: this.text(id, "kind") || "", title: this.titleOf(id), locked: this.workingCopies.ownTextModified(id) };
  }
  // an entry's own page while its text has changes on its task's page: read-only there (#326); the task's title
  entryLockedBy(path) {
    if (!path.endsWith("." + PNOTE) || !this.workingCopies) return null;
    const id = idOfPath(path);
    if (this.nameOf(id) !== "LogEntry") return null;
    const task = this.workingCopies.taskOfEntry(id);
    return task && this.workingCopies.regionModified(task, id) ? this.titleOf(task) : null;
  }
  // an entry header's ⋯ in the editor (#324): Open, Edit details (round 4's form), Delete
  entryMenu(_cm, id, e) {
    const menu = new import_obsidian50.Menu();
    menu.addItem((i) => i.setTitle("Open").setIcon("external-link").onClick(() => {
      void this.openId(id);
    }));
    if (!this.archived(id)) menu.addItem((i) => i.setTitle("Edit details").setIcon("pencil").onClick(() => this.openEdit(id)));
    menu.addItem((i) => i.setTitle("Delete").setIcon("trash-2").onClick(() => {
      void this.deleteAny(id);
    }));
    this.note("entry-menu", { id });
    menu.showAtMouseEvent(e);
  }
  // "+ Add progress note" under the Log header (#323): round 4's form; the new entry's region (drawn at the top of the Log
  // once the transaction has written it into this editor) gets the cursor at the end of its text
  addEntryFromPage(cm) {
    const path = this.sectionMarkers.pathOf(cm), task = path ? idOfPath(path) : null;
    if (!task || !this.exists(task)) return;
    this.note("entry-add-open", { task });
    new LogForm(this, task, null, (id) => this.focusEntry(cm, id)).open();
  }
  focusEntry(cm, id) {
    const go = (n) => {
      const st = this.sectionMarkers.state(cm), r = st?.ready ? SectionMarkers.regionOf(st.marks, id, cm.state.doc.length) : null;
      if (!r) {
        if (n < 20) window.setTimeout(() => go(n + 1), 50);
        else this.note("entry-focus", { id, found: false });
        return;
      }
      const text = cm.state.doc.sliceString(r.from, r.to), at = r.from + text.replace(/\n+$/, "").length;
      cm.dispatch({ selection: { anchor: at }, scrollIntoView: true, effects: [foldSection.of({ id, fold: false }), foldSection.of({ id: LOG_ID, fold: false })] });
      cm.focus();
      this.note("entry-focus", { id, found: true, at });
    };
    go(0);
  }
  scheduleLogRefresh() {
    if (this.logRefreshT !== null) return;
    this.logRefreshT = window.setTimeout(() => {
      this.logRefreshT = null;
      this.refreshLogs();
    }, 0);
  }
  refreshLogs() {
    this.sectionMarkers?.refreshLogs();
    this.readingSections?.redrawLogs();
  }
  async refreshViews(id, t) {
    const f = this.fileOf(id);
    if (!f) return;
    for (let i = 0; i < 40 && t != null && this.titleOf(id) !== t; i++) await sleep(50);
    const leaves = [];
    this.app.workspace.iterateAllLeaves((l) => {
      if (l.view instanceof TitledView && l.view.file === f) leaves.push(l);
    });
    this.viewChanges++;
    try {
      for (const leaf of leaves) {
        try {
          const st = leaf.getViewState(), es = leaf.getEphemeralState(), active = this.app.workspace.getActiveViewOfType(TitledView)?.leaf === leaf;
          this.refreshing = true;
          try {
            await leaf.setViewState({ type: "empty", state: {} });
          } finally {
            setTimeout(() => {
              this.refreshing = false;
            }, 0);
          }
          await leaf.setViewState({ ...st, state: { ...st.state, pnRefresh: true } }, es);
          if (active) this.app.workspace.setActiveLeaf(leaf, { focus: false });
        } catch (e) {
          console.error(e);
        }
      }
    } finally {
      this.viewDone();
    }
    this.redrawTitles(f);
  }
  // what draws a note's title outside its own tabs: the window title, other notes' Reading views and Live Preview links
  redrawTitles(f) {
    undocumented("U1", this.app.workspace).updateTitle?.();
    this.app.workspace.iterateAllLeaves((l) => {
      const v = l.view;
      if (v instanceof import_obsidian50.MarkdownView && v.getMode() === "preview" && v.file !== f) v.previewMode.rerender(true);
    });
    redrawLivePreviewTitles();
  }
  // ---------- drill-down memory with Back and Forward ----------
  leafId(leaf) {
    if (!this.leafIds.has(leaf)) this.leafIds.set(leaf, this.nextLeafId++);
    return this.leafIds.get(leaf);
  }
  installNavTriggers() {
    const mark = (dir, why) => {
      if (dir === "back") this.backAt = Date.now();
      else this.forwardAt = Date.now();
      this.navWhy = why;
    };
    this.registerDomEvent(document, "click", (e) => {
      const b = e.target.closest?.(".view-header-nav-buttons button, .view-header-nav-buttons .clickable-icon");
      if (!b) return;
      const i = [...b.parentElement.children].indexOf(b);
      if (i === 0) mark("back", "header back arrow");
      if (i === 1) mark("fwd", "header forward arrow");
    }, { capture: true });
    const keyNav = (where) => (e) => {
      if (!e.altKey || e.shiftKey) return;
      if (e.key === "ArrowLeft") mark("back", "Alt+Left on " + where);
      if (e.key === "ArrowRight") mark("fwd", "Alt+Right on " + where);
    };
    this.registerDomEvent(window, "keydown", keyNav("window"), { capture: true });
    this.registerDomEvent(document, "keydown", keyNav("document"), { capture: true });
    this.registerDomEvent(document, "mouseup", (e) => {
      if (e.button === 3) mark("back", "mouse back button");
      if (e.button === 4) mark("fwd", "mouse forward button");
    }, { capture: true });
  }
  // ---------- link previews close soon after the mouse leaves ----------
  // Obsidian waits about 300 ms, and keeps a preview that was clicked into open until a click elsewhere. Its preview
  // has no public way to close it: we call its own hide() (undocumented) and leave everything else to Obsidian. A
  // preview typed in is left to Obsidian (open until a click elsewhere). If hide() is missing, Obsidian's timing applies.
  installPreviewCloser() {
    let timer = 0, link = null;
    const over = (el) => !!el?.closest?.(".hover-popover, .internal-link");
    const between = (e) => {
      const ps = document.querySelectorAll(".hover-popover");
      const p = ps[ps.length - 1];
      if (!p || !link?.isConnected) return false;
      const a = link.getBoundingClientRect(), b = p.getBoundingClientRect();
      return e.clientX >= Math.min(a.left, b.left) && e.clientX <= Math.max(a.right, b.right) && e.clientY >= Math.min(a.top, b.top) && e.clientY <= Math.max(a.bottom, b.bottom);
    };
    const typed = /* @__PURE__ */ new WeakSet();
    this.registerDomEvent(document, "keydown", (e) => {
      const p = e.target?.closest?.(".hover-popover");
      if (p) typed.add(p);
    }, { capture: true });
    const typing = (pop) => !!pop.hoverEl && typed.has(pop.hoverEl);
    const roots = () => {
      const out = [];
      this.app.workspace.iterateAllLeaves((l) => {
        const v = l.view;
        for (const o of [l, l.view, v?.previewMode, v?.currentMode]) {
          const h = o?.hoverPopover;
          if (h && !out.includes(h)) out.push(h);
        }
      });
      return out;
    };
    const close = () => {
      timer = 0;
      for (const h of roots()) if (h.hoverEl?.isConnected && !typing(h)) undocumented("U16", h).hide?.();
    };
    const onMove = (e) => {
      const l = e.target?.closest?.(".internal-link");
      if (l && !l.closest(".hover-popover")) link = l;
      if (over(e.target) || between(e)) {
        if (timer) {
          window.clearTimeout(timer);
          timer = 0;
        }
        return;
      }
      if (!timer && document.querySelector(".hover-popover")) timer = window.setTimeout(close, PREVIEW_CLOSE_MS);
    };
    this.registerDomEvent(document, "mousemove", onMove, { passive: true });
    this.registerDomEvent(document, "mouseleave", () => {
      if (!timer && document.querySelector(".hover-popover")) timer = window.setTimeout(close, PREVIEW_CLOSE_MS);
    });
    this.register(() => window.clearTimeout(timer));
  }
  trackLeaves() {
    if (this.refreshing) return;
    let changed = false;
    const restored = [];
    const back = this.settings.restoreOnBack && (this.settings.restoreMode === "pageJustLeft" || Date.now() - this.backAt < 1500);
    const fwd = this.settings.restoreOnBack && Date.now() - this.forwardAt < 1500;
    this.app.workspace.iterateRootLeaves((leaf) => {
      const id = this.leafId(leaf), file = leaf.view?.file?.path || null, prev = this.leafFile.get(id);
      if (file === prev) return;
      changed = true;
      this.leafFile.set(id, file);
      const hist = this.history.get(id) || [];
      this.history.set(id, hist);
      const fw = this.forward.get(id) || [];
      this.forward.set(id, fw);
      let leaving = null;
      if (prev) {
        const states = {};
        for (const [k, v] of this.drill) if (k.startsWith(`${id}|${prev}|`)) {
          states[k] = v;
          this.drill.delete(k);
        }
        leaving = { path: prev, states };
        for (const k of [...this.showDone.keys()]) if (k.startsWith(`${id}|${prev}|`)) this.showDone.delete(k);
      }
      let done = false;
      if (fwd && file) {
        for (let i = fw.length - 1; i >= 0; i--) if (fw[i].path === file) {
          for (const [k, v] of Object.entries(fw[i].states)) this.drill.set(k, v);
          fw.splice(i);
          if (leaving) {
            hist.push(leaving);
            if (hist.length > 30) hist.shift();
          }
          restored.push(`${id}|${file}|`);
          done = true;
          break;
        }
      }
      if (!done && back && file) {
        const from = this.settings.restoreMode === "pageJustLeft" ? Math.max(0, hist.length - 1) : 0;
        for (let i = hist.length - 1; i >= from; i--) if (hist[i].path === file) {
          for (const [k, v] of Object.entries(hist[i].states)) this.drill.set(k, v);
          const later = hist.splice(i).slice(1);
          fw.push(...leaving ? [leaving] : [], ...later.reverse());
          if (fw.length > 30) fw.splice(0, fw.length - 30);
          restored.push(`${id}|${file}|`);
          done = true;
          break;
        }
      }
      if (!done) {
        if (leaving) {
          hist.push(leaving);
          if (hist.length > 30) hist.shift();
        }
        if (!fwd) fw.length = 0;
      }
    });
    if (changed) {
      this.backAt = 0;
      this.forwardAt = 0;
    }
    if (restored.length) this.updateLive((c) => restored.some((p) => c.stateKey?.()?.startsWith(p)));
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
    const handler = (e) => {
      if (e.button !== 0 && e.button !== 1) return;
      const el = e.target;
      if (!el?.closest) return;
      const pane = import_obsidian50.Keymap.isModEvent(e), hit = this.linkTargetAt(el, !!pane);
      if (!hit) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      if (e.type === "click" || e.type === "auxclick") {
        const where = hit.sourceMode && e.button === 0 && pane === "tab" ? false : pane;
        this.note("link-open", { id: hit.id, how: e.type, sub: hit.sub, obsidian: hit.obsidian, pane, where, sourceMode: !!hit.sourceMode, popout: el.win !== window });
        void this.openLink(hit, where);
      }
    };
    const listened = this.linkDocs = /* @__PURE__ */ new Set();
    const listen = (doc) => {
      if (listened.has(doc)) return;
      listened.add(doc);
      for (const t of ["mousedown", "click", "auxclick"]) this.registerDomEvent(doc, t, handler, { capture: true });
    };
    listen(document);
    this.registerEvent(this.app.workspace.on("window-open", (_w, win) => listen(win.document)));
    this.app.workspace.onLayoutReady(() => this.app.workspace.iterateAllLeaves((l) => {
      listen(l.view.containerEl.doc);
    }));
  }
  // a notebook link: through Obsidian's own path when it opens it rightly, else through the plugin (the file written
  // first). Round 3, phase 4: the tab clicked in is made the active one first (the catcher stopped the click before
  // Obsidian's own handling could), so "this tab" and a new tab next to it are where Obsidian would put them
  async openLink(hit, where) {
    if (hit.leaf && this.app.workspace.getMostRecentLeaf() !== hit.leaf) this.app.workspace.setActiveLeaf(hit.leaf, { focus: false });
    if (hit.obsidian) {
      await this.app.workspace.openLinkText(hit.raw, hit.source, where);
      return;
    }
    await this.workingCopies.open(hit.id, where, hit.sub ? { eState: { subpath: hit.sub } } : void 0);
  }
  // whether Obsidian's own opening of this link text reaches the note rightly (see installLinkOpener)
  obsidianOpens(raw, id) {
    const i = raw.indexOf("#"), path = i < 0 ? raw : raw.slice(0, i);
    if (!this.pnoteCreator || !new RegExp(`\\.${PNOTE}$`, "i").test(path)) return false;
    if (path.includes("/") && path !== this.store.managedPath(id)) return false;
    return i < 0 || !!this.store.file(id);
  }
  // the notebook link a click on this element would open, when the plugin takes it; null: not a notebook link, or
  // one Obsidian opens itself. `mod`: the click has a modifier (Keymap.isModEvent; round 3, phase 4)
  linkTargetAt(el, mod = false) {
    let source = "", leaf = null;
    this.app.workspace.iterateAllLeaves((l) => {
      if (!leaf && l.view.containerEl.contains(el)) {
        leaf = l;
        source = l.view.file?.path ?? "";
      }
    });
    let sourceMode = false;
    const parse = (raw, src, always = false) => {
      if (!raw) return null;
      const link = raw.split("|")[0], i = link.indexOf("#"), id = (i < 0 ? link : link.slice(0, i)).split("/").pop().replace(/\.(md|pnote)$/, "");
      if (!id || !this.workingCopies.inDatabase(id)) return null;
      const obsidian = this.obsidianOpens(link, id);
      return obsidian && !always ? null : { id, raw: link, sub: i < 0 ? null : link.slice(i), source: src, obsidian, leaf, sourceMode };
    };
    const w = el.closest(".pn-lp-title");
    if (w) {
      const ed2 = w.closest(".cm-editor"), v = ed2 ? import_view6.EditorView.findFromDOM(ed2) : null;
      return parse(w.dataset.pnTarget, v?.state.field(import_obsidian50.editorInfoField, false)?.file?.path ?? source, true);
    }
    const a = el.closest("a.internal-link, .metadata-container .internal-link");
    if (a) return a.closest(".markdown-preview-view, .markdown-rendered, .metadata-container") ? parse(a.getAttribute("data-href"), source) : null;
    const lp = el.closest(".cm-hmd-internal-link"), ed = lp?.closest(".cm-editor");
    if (!lp || !ed) return null;
    sourceMode = !ed.closest(".is-live-preview");
    if (sourceMode && !mod) return null;
    const view = import_view6.EditorView.findFromDOM(ed);
    if (!view) return null;
    const pos = view.posAtDOM(lp), line = view.state.doc.lineAt(pos), sel = view.state.selection.main;
    for (const m of line.text.matchAll(/\[\[([^\]|\n]+)(?:\|[^\]\n]*)?\]\]/g)) {
      const s0 = line.from + m.index, e0 = s0 + m[0].length;
      if (pos < s0 || pos > e0) continue;
      if (!mod && !sourceMode && sel.from <= e0 && sel.to >= s0) return null;
      return parse(m[1], view.state.field(import_obsidian50.editorInfoField, false)?.file?.path ?? source);
    }
    return null;
  }
  // ---------- Reading view: bare links show the title ----------
  // Round 4, phase 2: a notebook note's section headers (not in its text) drawn before the block each section starts in,
  // from the marks the plugin keeps for that text (the working copy's: the database's names, or ones changed through our
  // UI and not committed yet). Round 4, phase 4: no "+ Add progress note" under a Log header any more (a task's log
  // entries are objects, drawn in its drawn block with that button). Round 5, phase 1: the drawn block at the top.
  // Round 5, phase 2: the headers, frames and folding by views/ReadingSections (every block of the rendering redrawn)
  postProcess(el, ctx) {
    for (const a of el.querySelectorAll("a.internal-link[data-href]")) this.titleLink(a);
    const id = ctx.sourcePath.split("/").pop().replace(/\.(md|pnote)$/, "");
    if (ctx.sourcePath.endsWith(".pnote") && this.workingCopies?.sectioned(ctx.sourcePath)) this.readingSections.add(el, ctx);
    this.drawPageTop(el, ctx, id);
  }
  // ---------- the whole page (round 5, phase 1; decisions 1, 2; #319-321) ----------
  // the note whose page the plugin draws for a file: a notebook note (a .pnote of a type the plugin draws), else null
  pageOf(path) {
    if (!path.endsWith("." + PNOTE) || !this.store) return null;
    const id = path.split("/").pop().slice(0, -(PNOTE.length + 1));
    return this.nameOf(id) ? id : null;
  }
  // the drawn block (views/Dashboard's parts, the same as round 4's pn-view block drew), loaded into an element of its own
  drawTop(id, path, doc = activeDocument) {
    const el = doc.createElement("div");
    el.className = "pn-page-top markdown-rendered";
    el.dataset.id = id;
    const b = new Block(this, el, path, "view");
    b.load();
    return { el, unload: () => b.unload() };
  }
  // Reading view: the drawn block in the property block's own element, after it (Obsidian renders the note's properties
  // as the first block of the text; its element is re-rendered only when the properties change), so the block sits
  // where the editor draws it, below the properties, whatever the text below does; a note with no property block gets
  // it before its first block. One per rendering of the note (ctx.docId): a block drawn again replaces the one before.
  // Drawn after the section headers, before any of them in the same element
  drawPageTop(el, ctx, id) {
    const path = ctx.sourcePath;
    if (this.pageOf(path) !== id) return;
    const info = ctx.getSectionInfo(el);
    if (!info) return;
    const fm = frontMatterText(info.text), fmLines = fm ? fm.split("\n").length - (fm.endsWith("\n") ? 1 : 0) : 0;
    let first;
    if (fmLines) first = info.lineStart === 0;
    else {
      const lines = info.text.split("\n");
      let k = 0;
      while (k < lines.length && !lines[k].trim()) k++;
      first = info.lineStart <= k;
    }
    if (!first) return;
    const top = createDiv({ cls: "pn-page-top" });
    top.dataset.id = id;
    if (fmLines) el.insertBefore(top, el.querySelector(":scope > .pn-sec-rv, :scope > .pn-sec-end-rv"));
    else el.prepend(top);
    const b = new Block(this, top, path, "view");
    ctx.addChild(b);
    const old = this.readingTops.get(ctx.docId);
    if (old && old !== b) {
      old.unload();
      old.containerEl.remove();
    }
    this.readingTops.set(ctx.docId, b);
    b.register(() => {
      if (this.readingTops.get(ctx.docId) === b) this.readingTops.delete(ctx.docId);
    });
    this.note("page-top", { id, mode: "reading", at: fmLines ? "properties" : "first-block", lines: [info.lineStart, info.lineEnd] });
  }
  // §4a U14: Obsidian draws a bare [[ID]] as the ID (and [[ID#Heading]] as "ID > Heading"); those words become the
  // title. Words typed by hand ([[ID|this task]]) are left as written.
  // Round 4, phase 3 (decision 12): a section link (`#^<section ID>`) draws the section's name now; a section that is not
  // there draws as a broken link (pn-link-broken: Obsidian's unresolved-link colours; not pn-held), with the words
  // "section not found"
  titleLink(a) {
    const href = a.getAttribute("data-href") || "", i = href.indexOf("#"), path = i < 0 ? href : href.slice(0, i), sub = i < 0 ? "" : href.slice(i + 1);
    const words = (a.textContent || "").trim(), target = path.split("/").pop().replace(new RegExp(`\\.${PNOTE}$`), "");
    const held = this.workingCopies.inDatabase(target), w = held && sub ? this.linkWords(target, "#" + sub) : null;
    a.toggleClass("pn-held", held && !w?.broken);
    a.toggleClass("pn-link-broken", !!w?.broken);
    if (words !== href && words !== path && !(sub && words === `${path} > ${sub}`)) return;
    const t = this.titleOf(target);
    if (t === target) return;
    a.setText(w ? w.text : sub ? `${t} \u203A ${sub}` : t);
  }
  // a link picked in Obsidian's own [[ list by an ALIAS gets the title as its words (setting)
  aliasPickListener() {
    return import_view6.EditorView.updateListener.of((u) => {
      if (!u.docChanged || this.settings.aliasPickObsidian) return;
      const fixes = [];
      for (const tr of u.transactions) {
        if (!(tr.annotation(import_state7.Transaction.userEvent) || "").startsWith("input.autocomplete")) continue;
        tr.changes.iterChanges((fa, ta, fb, tb, ins) => {
          if (!ins.length) return;
          const line = u.state.doc.lineAt(Math.min(fb, u.state.doc.length));
          for (const m of line.text.matchAll(/\[\[([^\]|#\n]+)(#[^\]|\n]*)?\|([^\]\n]+)\]\]/g)) {
            const s0 = line.from + m.index, e0 = s0 + m[0].length;
            if (e0 < fb || s0 > tb) continue;
            const id = m[1].split("/").pop(), fm = this.frontMatter(id), title = this.text(id, "title");
            if (title == null || this.bad(id, "aliases")) continue;
            const words = m[3], al = toArray(fm.aliases).map(String);
            if (words === title || !al.includes(words) || title.includes("]]")) continue;
            const ws = s0 + m[0].lastIndexOf("|" + words + "]]") + 1;
            fixes.push({ from: ws, to: ws + words.length, insert: title });
          }
        });
      }
      if (fixes.length) setTimeout(() => u.view.dispatch({ changes: fixes }), 0);
    });
  }
  // ---------- the Navigator's state, Home at start ----------
  async openHomeAtStart() {
    const h = this.fileOf(this.page("home"));
    if (!h) return;
    const ws = this.app.workspace, side = (l) => {
      const r = l.getRoot();
      return r === ws.leftSplit || r === ws.rightSplit;
    };
    let shown2 = null;
    ws.iterateAllLeaves((l) => {
      if (!shown2 && !side(l) && (l.view?.file === h || l.getViewState().state?.file === h.path)) shown2 = l;
    });
    if (shown2) {
      this.app.workspace.setActiveLeaf(shown2, { focus: true });
      return;
    }
    const cur = this.app.workspace.getMostRecentLeaf();
    await this.openIn(cur && !cur.view?.file ? cur : this.app.workspace.getLeaf("tab"), h);
  }
  async ensurePanel(reveal = false) {
    let leaf = this.app.workspace.getLeavesOfType(PANEL)[0];
    if (!leaf) {
      leaf = this.app.workspace.getLeftLeaf(false);
      await leaf.setViewState({ type: PANEL, active: false });
      reveal = true;
    }
    if (reveal) await this.app.workspace.revealLeaf(leaf);
    return leaf;
  }
  renderPanels() {
    if (this._panelRaf || !this.panels.size) return;
    this._panelRaf = window.requestAnimationFrame(() => {
      this._panelRaf = null;
      for (const p of this.panels) {
        try {
          p.render();
        } catch (e) {
          console.error(e);
        }
      }
    });
  }
  async loadPanelState() {
    const ad = this.app.vault.adapter;
    try {
      this.pins = JSON.parse(await ad.read(`${STATE_DIR}/pins.json`));
    } catch {
      this.pins = [];
    }
    try {
      this.expanded = new Map(JSON.parse(await ad.read(`${STATE_DIR}/panel-${this.device}.json`)).open.map((k) => [k, true]));
    } catch {
      this.expanded = /* @__PURE__ */ new Map();
    }
    this.renderPanels();
  }
  savePins() {
    return this.writeState("pins.json", this.pins);
  }
  saveExpanded() {
    clearTimeout(this._expT);
    this._expT = setTimeout(() => this.writeState(`panel-${this.device}.json`, { open: [...this.expanded].filter(([k, v]) => v && !this.autoOpen.has(k)).map(([k]) => k) }), 400);
  }
  async togglePin(id) {
    const on = this.pins.includes(id);
    this.pins = on ? this.pins.filter((p) => p !== id) : [...this.pins, id];
    await this.savePins();
    this.renderPanels();
  }
  saveNav() {
    clearTimeout(this._navT);
    this._navT = setTimeout(() => this.writeState(`nav-${this.device}.json`, this.nav), 500);
  }
  typeLabelOf(id) {
    const n = this.nameOf(id);
    return n === "Task" && this.parentOf(id) ? "subtask" : TYPE_LABEL[n] || "";
  }
  // what is one up from a note: a subtask's parent task; a task's projects and areas; a project's areas; a
  // meeting's or a knowledge item's projects and areas. Areas and people are at the top
  upsOf(id) {
    const n = this.nameOf(id);
    if (n === "Task") {
      const p = this.parentOf(id);
      return p ? [p] : this.containersOf(id);
    }
    if (n === "Project") return this.areasOf(id).filter((a) => this.exists(a));
    if (n === "Meeting" || KNOWLEDGE.includes(n)) return this.ownParentsOf(id);
    return [];
  }
  // several parents: the one you came through; else the one you last came through (per item, per device); else none
  pickUp(id, via) {
    const ups = this.upsOf(id);
    if (ups.length === 1) return ups[0];
    if (via && ups.includes(via)) return via;
    const c = this.nav.came[id];
    return c && ups.includes(c) ? c : null;
  }
  // Current: one up from the note, itself when it is at the top or its parent is not known
  upOf(id, via) {
    return this.pickUp(id, via) || id;
  }
  // the hierarchy a note is in, for Recent: its smallest container (the project; the area for routine work)
  hierOf(id) {
    const n = this.nameOf(id);
    if (n === "Task") {
      const a = this.ancestors(id), top = a.length ? a[a.length - 1] : id;
      return this.pickUp(top) || top;
    }
    if (n === "Meeting" || KNOWLEDGE.includes(n)) return this.pickUp(id) || id;
    return id;
  }
  // a note of ours was opened: Current moves one up from it, the note left goes to Recent when it was in another
  // hierarchy. Opening a view (or any other note) changes nothing
  onOpenNav(f) {
    const id = f?.basename;
    if (!id || !this.listed(id)) return;
    const nav = this.nav, prev = nav.last && this.exists(nav.last) && this.nameOf(nav.last) ? nav.last : null;
    if (prev === id) return;
    const ups = this.upsOf(id);
    const via = prev && ups.includes(prev) ? prev : nav.current && ups.includes(nav.current) ? nav.current : null;
    if (via && ups.length > 1) nav.came[id] = via;
    if (prev) {
      const h = this.hierOf(prev);
      if (h !== this.hierOf(id)) nav.recent = [{ id: prev, h }, ...nav.recent.filter((r) => r.h !== h && r.id !== prev)].slice(0, 30);
    }
    const was = nav.current && this.exists(nav.current) ? this.nameOf(nav.current) : null;
    nav.current = this.upOf(id, via);
    nav.last = id;
    if (was !== this.nameOf(nav.current)) nav.groups = {};
    this.note("nav", { id, current: nav.current, via });
    this.saveNav();
  }
};
Object.assign(ProjectNotebook.prototype, SharedModel, TitlesModel, PropertiesModel, TaskModel, ProjectModel, AreaModel, MeetingModel, PersonModel, MentionsModel, IWorkItemModel, IProjectModel, IContainerModel, IKnowledgeModel, IArchivableModel, ArchiveModel, OrderingModel, YouModel, TransactionsModel, UndoModel);
var ProjectNotebook_default = ProjectNotebook;
