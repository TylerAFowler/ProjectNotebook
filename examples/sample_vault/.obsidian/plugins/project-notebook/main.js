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
var import_obsidian32 = require("obsidian");
var import_state2 = require("@codemirror/state");
var import_view2 = require("@codemirror/view");

// src/components/NavPanel.ts
var import_obsidian3 = require("obsidian");

// src/shared/constants.ts
var VIEW = "project-notebook-note";
var PANEL = "project-notebook-panel";
var PREVIEW_CLOSE_MS = 100;
var STATE_DIR = ".project-notebook";
var HANGING = { "E-task-has-home": "Task", "E-project-in-area": "Project", "E-knowledge-has-home": "Note", "E-meeting-has-home": "Meeting", "E-series-has-home": "RecurringMeeting", "E-issue-has-home": "Issue", "E-requirement-has-home": "Requirement" };
var HANGING_LABEL = { "E-task-has-home": "Tasks", "E-project-in-area": "Projects", "E-knowledge-has-home": "Knowledge", "E-meeting-has-home": "Meetings", "E-series-has-home": "Series", "E-issue-has-home": "Issues", "E-requirement-has-home": "Requirements" };
var LOG_TYPES = ["work", "issue", "discussion", "decision", "next", "delay"];
var PRIORITIES = ["", "high", "medium", "low"];
var PAGES = [
  { key: "home", file: "Home.md", title: "Home", type: "page" },
  { key: "warnings", file: "Warnings.md", title: "Warnings", type: "page" },
  { key: "projects", file: "Projects.md", title: "Projects", type: "page" },
  { key: "meetings", file: "Meetings.md", title: "Meetings", type: "page" },
  { key: "people", file: "People.md", title: "People", type: "page" },
  { key: "knowledge", file: "Knowledge.md", title: "Knowledge", type: "page" },
  { key: "archive", file: "Archive.md", title: "Archive", type: "archive" }
];
var BUILT = ["Task", "Project", "Area", "Meeting", "Person", "Note", "Runbook", "WriteUp", "FilePath", "WebLink"];
var KNOWLEDGE = ["Note", "Runbook", "WriteUp", "FilePath", "WebLink"];
var KNOWLEDGE_LABEL = { Note: "Note", Runbook: "Runbook", WriteUp: "Write-up", FilePath: "File path", WebLink: "Web link" };
var TYPE_LABEL = { Task: "task", Project: "project", Area: "area", Meeting: "meeting", Person: "person", ...Object.fromEntries(KNOWLEDGE.map((k) => [k, KNOWLEDGE_LABEL[k].toLowerCase()])) };
var REL_LABEL = { Attendance: "attendance at", KnowledgeFor: "knowledge related to", KnowledgeIn: "knowledge of", ProjectRelatedTo: "related area of", MeetingIn: "meeting of", NextAction: "next action of", NotifyWhenDone: "tell them about", ProjectInArea: "area of", ProjectPerson: "involved in", RelatedTo: "related to", SubtaskOf: "subtask of", TaskFromMeeting: "action item from", TaskIn: "task in", TaskOwner: "owner of" };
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
  if (s === "today" || s === "t") return { d: now };
  if (s === "tomorrow" || s === "tm") return { d: now.clone().add(1, "day") };
  if (s === "next week") return { d: now.clone().add(1, "week").startOf("isoWeek") };
  if (m = s.match(/^(?:in\s+)?(\d+)\s*(d|days?|w|weeks?)$/)) return { d: now.clone().add(Number(m[1]), m[2][0] === "w" ? "weeks" : "days") };
  const wd = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  if ((m = s.match(/^(next\s+)?([a-z]{3})[a-z]*$/)) && wd.includes(m[2])) {
    const d2 = now.clone().add(1, "day");
    while (d2.day() !== wd.indexOf(m[2])) d2.add(1, "day");
    if (m[1]) d2.add(1, "week");
    return { d: d2 };
  }
  let d = moment(s, ["YYYY-MM-DD", "M/D/YYYY", "D MMM YYYY", "MMM D YYYY"], true);
  if (!d.isValid()) {
    d = moment(s, ["M/D", "D MMM", "MMM D"], true);
    if (d.isValid() && d.isBefore(now)) d.add(1, "year");
  }
  return d.isValid() ? { d } : { bad: true };
}
function parseWhen(s) {
  const t = (s || "").trim().toLowerCase();
  if (!t) return { d: moment().startOf("day") };
  if (t === "yesterday" || /\bago$/.test(t)) {
    const d = parsePast(t);
    return d ? { d } : { bad: true };
  }
  return parseDue(t);
}

// src/shared/util.ts
var import_obsidian2 = require("obsidian");
var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
var esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
var arr = (v) => Array.isArray(v) ? v : v === void 0 || v === null || v === "" ? [] : [v];
var plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
var cap = (s) => s ? s[0].toUpperCase() + s.slice(1) : s;
var norm = (s) => (s ?? "").toLowerCase().replace(/\s+/g, " ").trim();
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
function linkTo(P, parent, id, text, cls = "") {
  if (!id || !P.exists(id)) {
    const inT = id && P.trash.has(id), s = parent.createSpan({ cls: "pn-plain " + cls, text: `${text || P.trashTitle(id) || id || "?"}${inT ? " (deleted)" : ""}` });
    if (inT) {
      const b = s.createEl("a", { cls: "pn-restore", text: " Restore" });
      b.onclick = (e) => {
        e.preventDefault();
        P.restoreId(id);
      };
    }
    return s;
  }
  const err = P.hasError(id);
  const a = parent.createEl("a", { cls: "internal-link " + cls + (err ? " pn-bad" : ""), text: text ?? P.label(id), attr: { "data-href": id } });
  a.onclick = (e) => {
    e.preventDefault();
    P.openId(id, e.ctrlKey || e.metaKey);
  };
  if (err) parent.createSpan({ cls: "pn-badval", text: " \u26A0 (property error)" });
  if (DRAW.arch === false && P.nameOf(id) && P.archived(id)) parent.createSpan({ cls: "pn-sub pn-archlabel", text: " (archived)" });
  return a;
}
var DRAW = { arch: null };
function linksTo(P, parent, ids, empty = "\u2014") {
  if (!ids.length) {
    parent.appendText(empty);
    return;
  }
  ids.forEach((id, i) => {
    if (i) parent.appendText(", ");
    linkTo(P, parent, id);
  });
}
var fmtDate = (d) => d ? moment(d).format("ddd D MMM YYYY") : "";
var shortDate = (d) => d ? moment(d).format("D MMM") : "";
function badVal(parent, shown) {
  return parent.createSpan({ cls: "pn-badval", text: `\u26A0 ${shown}` });
}
var valOf = (P, id, k, fmt = (s) => s) => P.bad(id, k) ? [P.shown(id, k), true] : fmt(P.str(id, k) || "");
function drawVal(parent, v) {
  if (Array.isArray(v)) badVal(parent, v[0]);
  else parent.appendText(v);
}
function btn(parent, text, fn, cls = "") {
  const b = parent.createEl("button", { text, cls });
  b.onclick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    fn(e);
  };
  return b;
}
function drawTable(P, el, cols, rows, part) {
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
      if (Array.isArray(c)) badVal(td, c[0]);
      else if (c && typeof c === "object" && "btn" in c && c.btn) btn(td, c.btn, c.fn, "pn-tbtn");
      else if (c && typeof c === "object") linkTo(P, td, c.id, c.text);
      else td.setText(c ?? "");
    }
  }
  return tb;
}
function archSplit(B, key, ids) {
  const P = B.P, arch = B.pageArch(), show = !!B.showOther.get(key), same = ids.filter((x) => !P.nameOf(x) || P.archived(x) === arch);
  return { ids: show ? ids : same, hidden: ids.length - same.length, show };
}
function archSwitch(B, key, el, a) {
  if (!a.hidden) return;
  const lab = el.createDiv().createEl("label", { cls: "pn-donesw pn-archsw" }), cb = lab.createEl("input", { type: "checkbox" });
  cb.checked = a.show;
  lab.appendText(` ${B.pageArch() ? "Show active" : "Show archived"} (${a.hidden})`);
  cb.onchange = () => {
    B.showOther.set(key, cb.checked);
    B.update(true);
  };
}
function emptyHint(P, el, text, label, fn) {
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
function meetingGroups(P, ms, now) {
  const k = (m) => P.dateKey(m);
  return { up: ms.filter((m) => k(m) !== LAST && k(m) >= now).reverse(), past: ms.filter((m) => k(m) < now), bad: ms.filter((m) => k(m) === LAST) };
}
function projectRow(P, p, area, related) {
  const open = P.tasks().filter((t) => P.containersOf(t).includes(p) && !P.isDone(t)), due = open.map((t) => P.str(t, "due") || "").filter(Boolean).sort()[0], na = P.nextAction(p);
  const cells = [{ id: p }, P.areasOf(p).filter((a) => a !== area).map((a) => P.titleOf(a)).join(", "), na ? { id: na.id } : "", String(open.length || ""), due ? shortDate(due) + (due < today() ? " (overdue)" : "") : ""];
  if (area) cells.splice(1, 0, related ? "related" : "in this area");
  return { id: p, cells, cls: P.archived(p) ? "is-archived" : "" };
}
function drawPropErrors(P, id, es, el) {
  for (const e of es) {
    const d = el.createDiv({ cls: "pn-properr" });
    d.createEl("strong", { text: "Property error: " });
    d.appendText(e.text);
    propErrorButtons(P, id, e, d.createDiv({ cls: "pn-btnrow" }));
  }
}
function propErrorButtons(P, id, e, el) {
  btn(el, "Open at line", () => P.openAtLine(id, e.prop), "pn-tbtn");
  btn(el, "Copy for help", () => P.copyForHelp(id), "pn-tbtn");
  if (e.conv && e.prop) {
    const c = e.conv, k = e.prop;
    btn(el, c.label, () => P.convertProp(id, k, c.value), "pn-tbtn mod-cta");
  }
}

// src/components/NavPanel.ts
var TOPS = [["projects", "Projects", ["briefcase", "folder"]], ["meetings", "Meetings", ["calendar"]], ["people", "People", ["users", "user"]], ["knowledge", "Knowledge", ["library", "book"]], ["warnings", "Warnings", ["alert-circle", "inbox"]], ["archive", "Archive", ["archive", "box"]]];
var MEETINGS_IN_PANEL = 10;
var CUR_GROUPS = { Area: [["projects", "Projects"], ["routine", "Routine work"], ["meetings", "Meetings"], ["knowledge", "Knowledge"]], Project: [["tasks", "Tasks"], ["meetings", "Meetings"], ["knowledge", "Knowledge"], ["people", "People"]] };
var NavPanel = class extends import_obsidian3.ItemView {
  constructor(leaf, P) {
    super(leaf);
    this.P = P;
    this.lastActive = void 0;
    this.ctx = {};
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
    this.P.panels.add(this);
    this.contentEl.addClass("pn-panel");
    this.render();
  }
  async onClose() {
    this.P.panels.delete(this);
  }
  node(id) {
    const P = this.P, n = P.nameOf(id);
    return { key: id, id, label: P.isYou(id) ? `${P.titleOf(id)} (You)` : P.titleOf(id), done: n === "Task" && P.isDone(id), err: P.hasError(id), sub: n === "Meeting" && P.str(id, "date") ? shortDate(P.str(id, "date")) : KNOWLEDGE.includes(n) ? KNOWLEDGE_LABEL[n] : "" };
  }
  group(kind, host, label, n) {
    return { key: `g:${kind}:${host}`, group: kind, host, label, count: n };
  }
  // things in the same state as `arch` (archived or not): the tree never mixes the two
  same(ids, arch = false) {
    return ids.filter((x) => this.P.archived(x) === arch);
  }
  topTasks(list, host, force, arch = false) {
    const P = this.P;
    if (list === "home") return this.same(P.topTasksOf(host), arch).filter((t) => !P.isDone(t) || force?.has(t));
    const inl = P.tasks().filter((t) => P.inList(t, list, host) && !P.archived(t) && (!P.isDone(t) || force?.has(t))), set = new Set(inl);
    return P.sortList(inl.filter((t) => {
      const p = P.parentOf(t);
      return !(p && set.has(p));
    }), false);
  }
  kids(node, force) {
    const P = this.P, fn = (id2) => this.node(id2);
    if (node.top) return this.topKids(node.top, force);
    if (node.current) return this.currentKids(node.id, force);
    if (node.group === "cur") return node.ids.map(fn);
    if (node.group === "routine") return this.topTasks("home", node.host, force).map(fn);
    if (node.group === "meetings") return this.same(P.meetingsOf(node.host)).map(fn);
    if (node.group === "knowledge") return this.same(P.knowledgeOf(node.host).items).map(fn);
    if (node.group === "archType") return node.ids.map(fn);
    if (node.group === "warnings") return node.ids.map(fn);
    const id = node.id;
    if (!id || node.noKids) return [];
    const n = P.nameOf(id), arch = P.archived(id);
    const kn = () => {
      const c = this.same(P.knowledgeOf(id).items, arch).length;
      return c || force?.has(`g:knowledge:${id}`) ? [this.group("knowledge", id, "Knowledge", c)] : [];
    };
    if (n === "Area") {
      const out = this.same(P.projectsIn(id, true), arch).map(fn);
      const r = this.topTasks("home", id, force, arch).length;
      if (r || force?.has(`g:routine:${id}`)) out.push(this.group("routine", id, "Routine work", r));
      const m = this.same(P.meetingsOf(id), arch).length;
      if (m) out.push(this.group("meetings", id, "Meetings", m));
      return [...out, ...kn()];
    }
    if (n === "Project") {
      const out = this.topTasks("home", id, force, arch).map(fn);
      const m = this.same(P.meetingsOf(id), arch).length;
      if (m) out.push(this.group("meetings", id, "Meetings", m));
      return [...out, ...kn()];
    }
    if (n === "Task") return P.children(id).filter((k) => !P.isDone(k) || force?.has(k)).map(fn);
    if (n === "Meeting") return this.topTasks("meeting", id, force).map(fn);
    if (n === "Person") return this.topTasks("personOwns", id, force).map(fn);
    return [];
  }
  // Current's content: an area's or a project's four groups (empty ones greyed with 0); a task's subtasks; anything
  // else, its own children. Related items are not shown
  currentKids(id, force) {
    const P = this.P, n = P.nameOf(id), arch = P.archived(id), groups = CUR_GROUPS[n];
    if (!groups) return this.kids({ id }, force);
    const ids = (kind) => {
      if (kind === "projects") return this.same(P.projectsIn(id, true), arch);
      if (kind === "routine" || kind === "tasks") return this.topTasks("home", id, force, arch);
      if (kind === "meetings") return this.same(P.meetingsOf(id), arch);
      if (kind === "knowledge") return this.same(P.knowledgeOf(id).items, arch);
      if (kind === "people") return P.store.targets("ProjectPerson", id).filter((p) => P.exists(p));
      return [];
    };
    return groups.map(([kind, label]) => {
      const l = ids(kind);
      return { key: `g:cur:${kind}`, group: "cur", kind, ids: l, label, count: l.length, empty: !l.length };
    });
  }
  topKids(top, force) {
    const P = this.P, fn = (id) => this.node(id);
    if (top === "recent") return this.recentNodes();
    if (top === "projects") return P.containers(["Project"]).map(fn);
    if (top === "people") return P.people().map(fn);
    if (top === "warnings") {
      const out = [], seen = /* @__PURE__ */ new Set();
      for (const s of P.rules.warnings()) {
        const ids = s.ids.filter((x) => !seen.has(x));
        ids.forEach((x) => seen.add(x));
        if (ids.length) out.push({ key: `g:att:${s.rule}`, group: "warnings", ids: P.byTitle(ids), label: s.label, count: ids.length });
      }
      return out;
    }
    if (top === "archive") {
      const by = {};
      for (const x of P.store.sources("ArchivedIn", "Archive")) {
        const n = P.nameOf(x);
        (by[n] = by[n] || []).push(x);
      }
      return Object.entries(by).map(([n, ids]) => ({ key: `g:arch:${n}`, group: "archType", ids: P.byTitle(ids), label: n === "Person" ? "People" : cap(TYPE_LABEL[n]) + "s", count: ids.length }));
    }
    if (top === "meetings") {
      const d = (m) => P.dateKey(m), now = today(), all = P.ofName("Meeting");
      const list = [...all.filter((m) => d(m) >= now && d(m) !== LAST).sort((a, b) => d(a).localeCompare(d(b))), ...all.filter((m) => d(m) < now).sort((a, b) => d(b).localeCompare(d(a))), ...all.filter((m) => d(m) === LAST)];
      const shown = list.slice(0, MEETINGS_IN_PANEL).map(fn);
      if (list.length > MEETINGS_IN_PANEL) shown.push({ key: "g:more", label: `All ${list.length} meetings\u2026`, id: P.page("meetings"), noKids: true, more: true });
      return shown;
    }
    return [];
  }
  // Recent: newest first, title and type; nothing shown in Current, nothing from the hierarchy you are in. The
  // archive box: by default things in the open page's state (tools follow the open page)
  recentNodes() {
    const P = this.P, ctx = this.ctx, arch = !!ctx.active && !!P.nameOf(ctx.active) && P.archived(ctx.active), here = ctx.active && P.nameOf(ctx.active) ? P.hierOf(ctx.active) : null;
    return P.nav.recent.filter((r) => P.exists(r.id) && P.nameOf(r.id) && r.id !== ctx.active && r.h !== here && !ctx.inCurrent.has(r.id) && (P.nav.recentArch || P.archived(r.id) === arch)).slice(0, 8).map((r) => ({ ...this.node(r.id), sub: P.typeLabelOf(r.id) + (P.archived(r.id) && !arch ? " \xB7 archived" : "") }));
  }
  render() {
    const P = this.P, c = this.contentEl, sc = c.scrollTop;
    const activeFile = P.mainFile(), active = activeFile?.basename || null;
    const changed = active !== this.lastActive;
    this.lastActive = active;
    const cur = P.nav.current && P.exists(P.nav.current) && P.nameOf(P.nav.current) ? P.nav.current : null;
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
    const chain = active && P.nameOf(active) && P.isTask(active) ? [...P.ancestors(active).reverse(), active] : active ? [active] : [];
    this.ctx = { sec: "cur", active, cur, inCurrent, autoGroups, force: new Set(chain), onPath: new Set(chain) };
    if (changed) {
      for (const k of P.autoOpen) P.expanded.delete(k);
      P.autoOpen = /* @__PURE__ */ new Set();
      if (cur) {
        const i0 = chain.indexOf(cur), below = i0 >= 0 ? chain.slice(i0 + 1) : chain, prefix = i0 >= 0 ? [cur] : [cur, this.groupKeyFor(cur, below[0])];
        for (let i = 1; i < below.length; i++) {
          const k = `cur|${[...prefix, ...below.slice(0, i)].join(">")}`;
          if (!P.expanded.get(k)) {
            P.expanded.set(k, true);
            P.autoOpen.add(k);
          }
        }
      }
    }
    c.empty();
    const bar = c.createDiv({ cls: "pn-nav-bar" });
    btn(bar, "+ New", (e) => P.newMenu(e), "pn-nav-new");
    if (!P.settings.setupDone) btn(bar, "Set up", () => P.openSetup(), "pn-nav-new mod-cta");
    const tree = c.createDiv({ cls: "pn-nav" }), sep = () => tree.createDiv({ cls: "pn-nav-sep" });
    const home = P.page("home");
    if (home) this.row(tree, { key: home, id: home, label: "Home", icon: iconOr("home", "house"), noKids: true }, "home", [], 0);
    for (const p of P.pins) if (P.exists(p)) this.row(tree, { ...this.node(p), pinned: true }, `pin:${p}`, [], 0);
    if (cur) {
      sep();
      this.row(tree, { ...this.node(cur), label: `Current: ${this.node(cur).label}`, sub: P.typeLabelOf(cur), alwaysOpen: true, current: true }, "cur", [], 0);
    }
    sep();
    this.row(tree, { key: "recent", top: "recent", label: "Recent", icon: iconOr("clock"), recentBox: true }, "recent", [], 0);
    const areas = P.containers(["Area"]);
    if (areas.length) sep();
    for (const a of areas) this.row(tree, { ...this.node(a), icon: iconOr("layers", "folder") }, `area:${a}`, [], 0);
    sep();
    const pageOf = { projects: "projects", meetings: "meetings", people: "people", knowledge: "knowledge", warnings: "warnings", archive: "archive" };
    for (const [k, l, ic] of TOPS) {
      const node = { key: k, top: k, label: l, icon: iconOr(...ic), id: P.page(pageOf[k]) || null };
      if (k === "knowledge") node.noKids = true;
      if (k === "warnings") node.count = P.rules.warningsCount();
      if (k === "archive") node.count = P.store.sources("ArchivedIn", "Archive").length || null;
      this.row(tree, node, k, [], 0);
    }
    c.scrollTop = sc;
    if (changed) c.querySelector(".pn-nav-row.is-active")?.scrollIntoView({ block: "nearest" });
    P.stats.panelRenders = (P.stats.panelRenders || 0) + 1;
  }
  // the key of Current's group a top-level item is shown in
  groupKeyFor(cur, id) {
    const P = this.P, n = P.nameOf(cur), k = P.nameOf(id);
    if (n === "Area") return `g:cur:${k === "Project" ? "projects" : k === "Task" ? "routine" : k === "Meeting" ? "meetings" : "knowledge"}`;
    if (n === "Project") return `g:cur:${k === "Task" ? "tasks" : k === "Meeting" ? "meetings" : k === "Person" ? "people" : "knowledge"}`;
    return "";
  }
  row(parentEl, node, sec, chain, depth) {
    const P = this.P, ctx = this.ctx, inSec = sec === ctx.sec;
    const keyChain = [...chain, node.key], key = `${sec}|${keyChain.join(">")}`;
    const kids = node.top && node.noKids ? [] : this.kids(node, inSec ? ctx.force : null);
    const curGroup = node.group === "cur";
    const open = curGroup ? !!kids.length && (P.nav.groups[node.kind] === true || P.nav.groups[node.kind] !== false && ctx.autoGroups.has(node.kind)) : !!kids.length && (node.alwaysOpen || P.expanded.get(key) === true);
    const item = parentEl.createDiv({ cls: "pn-nav-item" });
    const r = item.createDiv({ cls: "pn-nav-row" + (depth === 0 ? " is-top" : "") + (node.done ? " is-done" : "") + (node.err ? " pn-bad" : "") + (node.current ? " is-current" : "") + (node.more ? " is-more" : "") + (node.empty ? " is-empty-group" : "") + (curGroup ? " is-group" : "") });
    r.style.setProperty("--pn-depth", String(depth));
    r.dataset.key = key;
    const target = node.id && P.exists(node.id) ? node.id : null;
    if (target && target === ctx.active) r.addClass("is-active");
    else if (inSec && ctx.onPath.has(node.key)) r.addClass("is-path");
    const setOpen = (on) => {
      if (curGroup) {
        P.nav.groups[node.kind] = on;
        P.saveNav();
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
    if (node.sub) r.createSpan({ cls: "pn-nav-sub", text: node.sub });
    if (node.count != null) r.createSpan({ cls: "pn-nav-count", text: String(node.count) });
    if (node.recentBox) {
      const lab = r.createEl("label", { cls: "pn-nav-arch", attr: { "aria-label": "Include archived" } }), cb = lab.createEl("input", { type: "checkbox" });
      cb.checked = !!P.nav.recentArch;
      lab.appendText("archive");
      lab.onclick = (e) => e.stopPropagation();
      cb.onchange = () => {
        P.nav.recentArch = cb.checked;
        P.saveNav();
        this.render();
      };
    }
    if (node.pinned) (0, import_obsidian3.setIcon)(r.createSpan({ cls: "pn-nav-pin", attr: { "aria-label": "Pinned" } }), "pin");
    r.onclick = (e) => {
      if (node.group && !target) {
        if (kids.length) setOpen(!open);
        return;
      }
      if (target) P.openId(target, e.ctrlKey || e.metaKey);
      else if (kids.length) setOpen(!open);
    };
    r.oncontextmenu = (e) => {
      e.preventDefault();
      const m = new import_obsidian3.Menu();
      if (target) m.addItem((i) => i.setTitle("Open in new tab").onClick(() => P.openId(target, true)));
      if (target && P.nameOf(target)) {
        const on = P.pins.includes(target);
        m.addItem((i) => i.setTitle(on ? "Unpin from the panel" : "Pin to the panel").setIcon("pin").onClick(() => P.togglePin(target)));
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
    this.P.autoOpen.delete(key);
    if (on) this.P.expanded.set(key, true);
    else this.P.expanded.delete(key);
    this.P.saveExpanded();
    this.P.note("panel-toggle", { key, on });
    this.render();
  }
};

// src/components/TitledView.ts
var import_obsidian4 = require("obsidian");

// src/model/properties.ts
var textKey = (v) => typeof v === "string" ? v : isBlank(v) ? "" : LAST;
var fmPart = (s) => s.match(/^---\n[\s\S]*?\n---\n?/)?.[0] || "";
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
var LINK_RE = /^\s*\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]*))?\]\]\s*$/;
function linkParts(value) {
  if (value === void 0 || value === null || value === "") return null;
  if (typeof value !== "string") return { bad: true, text: JSON.stringify(value) };
  const m = value.match(LINK_RE);
  const target = (m ? m[1] : value).trim();
  return { target, text: m && m[2] ? m[2] : target, raw: value, isLink: !!m };
}

// src/components/TitledView.ts
var TitledView = class extends import_obsidian4.MarkdownView {
  constructor(leaf, P) {
    super(leaf);
    this.P = P;
    const isTitleBox = (e) => {
      const n = e.target;
      return n !== null && n.instanceOf(HTMLElement) && (n.classList.contains("view-header-title") || n.classList.contains("inline-title"));
    };
    const wants = () => this.file && P.fm(this.file.basename)?.title != null && !P.isViewPage(this.file.basename) && this.getMode() !== "preview";
    const commit = async (el) => {
      const t = el.innerText.replace(/\s+/g, " ").trim();
      const cur = this.getDisplayText();
      if (t && t !== cur) {
        P.note("title-box", { id: this.file.basename, t });
        await P.changeTitle(this.file.basename, t);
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
    const fixed = () => this.file && (P.isViewPage(this.file.basename) || this.getMode() === "preview");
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
  }
  async onLoadFile(file) {
    await super.onLoadFile(file);
    this.containerEl.toggleClass("pn-fixed-title", this.P.isViewPage(file.basename));
  }
  getViewType() {
    return VIEW;
  }
  getDisplayText() {
    const id = this.file?.basename;
    return id && this.P.fm(id)?.title != null ? titleText(this.P.fm(id).title, id) : super.getDisplayText();
  }
  async setState(state, result) {
    const swap = !!state?.pnSwap;
    await super.setState(state, result);
    if (swap && result) result.history = false;
  }
};

// src/dialogs/HistoryModal.ts
var import_obsidian5 = require("obsidian");
var HistoryModal = class extends import_obsidian5.Modal {
  constructor(P) {
    super(P.app);
    this.P = P;
    this.busy = false;
  }
  onOpen() {
    this.setTitle("History");
    this.contentEl.addClass("pn-report");
    this.draw();
  }
  draw() {
    const P = this.P, c = this.contentEl;
    c.empty();
    const h = [...P.journal.history].reverse();
    c.createDiv({ cls: "pn-sub", text: `The last ${plural(h.length, "action")} (kept: ${P.settings.undoHistory}). An action is undone only if the notes it changed are still as it left them.` });
    if (!h.length) c.createDiv({ cls: "pn-empty", text: "Nothing yet." });
    for (const e of h) {
      const d = c.createDiv({ cls: "pn-reprow pn-hist" + (e.undoneBy ? " is-undone" : "") });
      d.createSpan({ text: e.title });
      d.createSpan({ cls: "pn-sub", text: `  ${moment(e.at).format("D MMM HH:mm")} \xB7 ${plural(e.steps.length, "note")}${e.undoneBy ? " \xB7 undone" : ""}` });
      if (!e.undoneBy) btn(d, e.kind === "undo" ? "Redo" : "Undo", async () => {
        if (this.busy) return;
        this.busy = true;
        try {
          await P.undoEntryById(e.id);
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

// src/dialogs/MultiPickModal.ts
var import_obsidian6 = require("obsidian");
var MultiPickModal = class extends import_obsidian6.Modal {
  constructor(P, title, ids, current, onSave, newLabel) {
    super(P.app);
    this.P = P;
    this.t = title;
    this.ids = ids;
    this.sel = new Set(current);
    this.onSave = onSave;
    this.newLabel = newLabel;
    this.news = [];
  }
  onOpen() {
    const P = this.P, c = this.contentEl;
    this.setTitle(this.t);
    c.addClass("pn-form");
    const fi = c.createEl("input", { type: "text", attr: { placeholder: this.newLabel ? "Filter, or type a new name" : "Filter" } });
    fi.style.width = "100%";
    const box = c.createDiv({ cls: "pn-multi" });
    const typed = () => fi.value.trim();
    const canAdd = () => !!this.newLabel && !!typed() && !this.news.some((n) => norm(n) === norm(typed()));
    const exact = () => this.ids.some((id) => norm(P.titleOf(id)) === norm(typed()));
    const addNew = () => {
      if (!canAdd()) return;
      this.news.push(typed());
      fi.value = "";
      draw();
      fi.focus();
    };
    const draw = () => {
      box.empty();
      const q = norm(fi.value);
      if (canAdd()) btn(box, exact() ? `+ Create another ${typed()}` : `${this.newLabel}: ${typed()}`, addNew, "pn-multinew");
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
        if (q && !norm(P.titleOf(id)).includes(q)) continue;
        const l = box.createEl("label", { cls: "pn-multirow" });
        const cb = l.createEl("input", { type: "checkbox" });
        cb.checked = this.sel.has(id);
        cb.onchange = () => {
          if (cb.checked) this.sel.add(id);
          else this.sel.delete(id);
        };
        l.appendText(` ${P.label(id)} `);
        l.createSpan({ cls: "pn-sub", text: TYPE_LABEL[P.nameOf(id)] });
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
    btn(row, "Save", () => {
      this.close();
      this.onSave(this.sel, this.news);
    }, "mod-cta");
    setTimeout(() => fi.focus(), 0);
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/dialogs/ReportModal.ts
var import_obsidian7 = require("obsidian");
var ReportModal = class extends import_obsidian7.Modal {
  constructor(P, rows, ms, n) {
    super(P.app);
    this.P = P;
    this.rows = rows;
    this.ms = ms;
    this.n = n;
  }
  onOpen() {
    const P = this.P, c = this.contentEl;
    this.setTitle(`Check references: ${plural(this.rows.length, "problem")}`);
    c.addClass("pn-report");
    c.createDiv({ cls: "pn-sub", text: `${this.n} notes checked in ${this.ms} ms. Nothing is changed unless you click a button on a row.` });
    if (!this.rows.length) c.createDiv({ cls: "pn-empty", text: "No problems found." });
    const by = /* @__PURE__ */ new Map();
    for (const r of this.rows) {
      if (!by.has(r.id)) by.set(r.id, []);
      by.get(r.id).push(r);
    }
    for (const [id, rs] of by) {
      const d = c.createDiv({ cls: "pn-reprow" });
      if (P.exists(id)) {
        const a = d.createEl("a", { cls: "internal-link", text: P.titleOf(id) });
        a.onclick = (e) => {
          e.preventDefault();
          this.close();
          P.openId(id);
        };
      } else d.createSpan({ text: rs[0].label || id });
      for (const r of rs) {
        const line = d.createDiv({ cls: "pn-sub", text: `${r.rule}: ${r.what} ` });
        if (r.act) {
          const b = line.createEl("button", { cls: "pn-repbtn", text: r.act[0] });
          b.onclick = async () => {
            b.disabled = true;
            await r.act[1]();
            b.setText("Done");
          };
        }
      }
    }
    const row = c.createDiv({ cls: "pn-ask-btns" });
    btn(row, "Copy the report", async () => {
      await navigator.clipboard.writeText(this.rows.map((r) => `${r.id}	${r.rule}	${r.what}`).join("\n"));
      new import_obsidian7.Notice("Report copied");
    });
  }
};

// src/dialogs/TextPrompt.ts
var import_obsidian8 = require("obsidian");
var TextPrompt = class extends import_obsidian8.Modal {
  constructor(P, title, value, onOk) {
    super(P.app);
    this.t = title;
    this.v = value;
    this.ok = onOk;
  }
  onOpen() {
    this.setTitle(this.t);
    const i = this.contentEl.createEl("input", { type: "text", value: this.v || "" });
    i.style.width = "100%";
    i.onkeydown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        this.close();
        this.ok(i.value);
      }
    };
    setTimeout(() => {
      i.focus();
      i.select();
    }, 0);
  }
};

// src/editor/livePreview.ts
var import_obsidian9 = require("obsidian");
var import_state = require("@codemirror/state");
var import_view = require("@codemirror/view");
function headingHideField(P) {
  const build = (state) => {
    if (!state.field(import_obsidian9.editorLivePreviewField, false)) return import_view.Decoration.none;
    const info = state.field(import_obsidian9.editorInfoField, false);
    if (!(info instanceof TitledView)) return import_view.Decoration.none;
    const t = info.file && P.str(info.file.basename, "title");
    if (t == null) return import_view.Decoration.none;
    let inFm = false;
    for (let n = 1; n <= Math.min(state.doc.lines, 120); n++) {
      const l = state.doc.line(n);
      if (n === 1 && l.text === "---") {
        inFm = true;
        continue;
      }
      if (inFm) {
        if (l.text === "---") inFm = false;
        continue;
      }
      if (l.text.trim() === "# " + t.trim()) return import_view.Decoration.set([import_view.Decoration.replace({ block: true }).range(l.from, l.to)]);
      if (/^#{1,6}\s/.test(l.text)) break;
    }
    return import_view.Decoration.none;
  };
  return import_state.StateField.define({ create: build, update: (v, tr) => build(tr.state), provide: (f) => import_view.EditorView.decorations.from(f) });
}
var titlesChanged = import_state.StateEffect.define();
var lpViews = /* @__PURE__ */ new Set();
function redrawLivePreviewTitles() {
  for (const v of lpViews) v.dispatch({ effects: titlesChanged.of(null) });
}
function livePreviewTitles(P) {
  class TitleWidget extends import_view.WidgetType {
    constructor(text, target) {
      super();
      this.text = text;
      this.target = target;
    }
    eq(o) {
      return o.text === this.text && o.target === this.target;
    }
    toDOM() {
      const s = createSpan({ cls: "cm-hmd-internal-link pn-lp-title" });
      const a = s.createEl("a", { cls: "internal-link", text: this.text, href: "#" });
      a.onclick = (e) => {
        e.preventDefault();
        P.app.workspace.openLinkText(this.target, "", e.ctrlKey || e.metaKey);
      };
      return s;
    }
    ignoreEvent() {
      return false;
    }
  }
  const build = (view) => {
    const b = new import_state.RangeSetBuilder();
    if (!view.state.field(import_obsidian9.editorLivePreviewField)) return b.finish();
    const sel = view.state.selection.main;
    for (const { from, to } of view.visibleRanges) {
      const text = view.state.doc.sliceString(from, to);
      for (const m of text.matchAll(/\[\[([^\]|#\n]+)(#[^\]|\n]+)?\]\]/g)) {
        const s = from + m.index, e = s + m[0].length;
        if (sel.from <= e && sel.to >= s) continue;
        const id = m[1].split("/").pop();
        if (!P.exists(id) || P.fm(id)?.title == null) continue;
        b.add(s + 2, e - 2, import_view.Decoration.replace({ widget: new TitleWidget(P.titleOf(id) + (m[2] ? " \u203A " + m[2].slice(1) : ""), m[1] + (m[2] || "")) }));
      }
    }
    return b.finish();
  };
  return import_view.ViewPlugin.fromClass(class {
    constructor(v) {
      this.view = v;
      lpViews.add(v);
      this.decorations = build(v);
    }
    update(u) {
      if (u.docChanged || u.viewportChanged || u.selectionSet || u.transactions.some((tr) => tr.effects.some((e) => e.is(titlesChanged)))) this.decorations = build(u.view);
    }
    destroy() {
      lpViews.delete(this.view);
    }
  }, { decorations: (v) => v.decorations });
}

// src/editor/TitleLinkSuggest.ts
var import_obsidian11 = require("obsidian");

// src/palettes/rank.ts
var import_obsidian10 = require("obsidian");
function homesOfAny(P, id) {
  const n = P.nameOf(id);
  if (n === "Project" || n === "Area") return [id];
  if (n === "Task" || n === "Meeting" || KNOWLEDGE.includes(n)) return P.containersOf(id);
  return [];
}
function rank(P, q, curProject, includeArchived) {
  q = q.trim();
  if (!q) return [];
  const fz = (0, import_obsidian10.prepareFuzzySearch)(q), out = [];
  for (const [id] of P.store.files) {
    const n = P.nameOf(id);
    if (!n) continue;
    const arch = P.archived(id);
    if (arch && !includeArchived) continue;
    const fm = P.fm(id), t = P.titleOf(id), al = arr(fm.aliases).map(String);
    let best = null, on = null;
    for (const s of [t, ...al, `${TYPE_LABEL[n]} ${t}`]) {
      const r = fz(s);
      if (r && (!best || r.score > best.score)) {
        best = r;
        on = s;
      }
    }
    if (!best) continue;
    const homes = homesOfAny(P, id), proj = curProject && homes.includes(curProject) ? curProject : homes[0] || null;
    let score = best.score;
    if (curProject && proj === curProject) score += 2;
    if (fm.done === true) score -= 1;
    if (arch) score -= 1;
    out.push({ id, score, matches: on === t ? best.matches : null, proj, arch });
  }
  return out.sort((a, b) => b.score - a.score);
}
function renderRow(P, it, el) {
  if (it.create) {
    el.createDiv({ cls: "pn-jb-title", text: `\uFF0B New task \u201C${it.create}\u201D` });
    el.createDiv({ cls: "pn-jb-sub", text: (it.proj ? `in ${P.titleOf(it.proj)}` : "no project or area (Warnings)") + " \xB7 opens the form" });
    return;
  }
  const fm = P.fm(it.id);
  const tl = el.createDiv({ cls: "pn-jb-title" });
  (0, import_obsidian10.renderMatches)(tl, P.titleOf(it.id), it.matches ?? null);
  if (fm.done === true) tl.createSpan({ cls: "pn-jb-done", text: " \u2713 done" });
  if (it.arch) tl.createSpan({ cls: "pn-jb-done", text: " (archived)" });
  el.createDiv({ cls: "pn-jb-sub", text: [TYPE_LABEL[P.nameOf(it.id)], it.proj && it.proj !== it.id ? P.titleOf(it.proj) : null, it.recent ? "recent" : null].filter(Boolean).join(" \xB7 ") });
}
function recentItems(P, exclude, arch) {
  return P.nav.recent.map((r) => r.id).filter((id) => id !== exclude && P.exists(id) && P.nameOf(id) && (arch || !P.archived(id))).slice(0, 7).map((id) => ({ id, proj: homesOfAny(P, id)[0] || null, recent: true, arch: P.archived(id) }));
}
var pageIsArchived = (P, id) => !!id && !!P.nameOf(id) && P.archived(id);

// src/editor/TitleLinkSuggest.ts
var TitleLinkSuggest = class extends import_obsidian11.EditorSuggest {
  constructor(P) {
    super(P.app);
    this.P = P;
    this.arch = null;
    this.setInstructions([{ command: "\u21B5", purpose: "insert link" }, { command: "alt A", purpose: "include archive" }]);
    this.scope.register(["Alt"], "a", () => {
      this.arch = !this.archOn();
      const ed = this.context?.editor;
      if (ed) ed.setCursor(ed.getCursor());
      return false;
    });
  }
  archOn() {
    return this.arch ?? pageIsArchived(this.P, this.file?.basename);
  }
  onTrigger(cursor, editor, file) {
    if (file !== this.file) this.arch = null;
    if (pageIsArchived(this.P, file?.basename)) return null;
    const before = editor.getLine(cursor.line).slice(0, cursor.ch);
    const mm = before.match(/^(.*[^\w@])?@@([^\][|#]*)$/);
    if (!mm) return null;
    const q = mm[2];
    this.file = file;
    return { start: { line: cursor.line, ch: cursor.ch - q.length - 2 }, end: cursor, query: q };
  }
  getSuggestions(ctx) {
    const P = this.P, arch = this.archOn();
    if (!ctx.query.trim()) return recentItems(P, ctx.file?.basename, arch);
    return rank(P, ctx.query, null, arch).filter((it) => it.id !== ctx.file?.basename).slice(0, 12);
  }
  renderSuggestion(it, el) {
    renderRow(this.P, it, el);
  }
  selectSuggestion(it) {
    const { editor, start, end } = this.context;
    const line = editor.getLine(end.line);
    const close = line.slice(end.ch, end.ch + 2) === "]]" ? 2 : 0;
    editor.replaceRange(this.P.linkText(it.id), start, { line: end.line, ch: end.ch + close });
  }
};

// src/forms/LogModal.ts
var import_obsidian12 = require("obsidian");
var LogModal = class extends import_obsidian12.Modal {
  constructor(P, id) {
    super(P.app);
    this.P = P;
    this.id = id;
  }
  onOpen() {
    const { contentEl } = this;
    this.setTitle(`Progress note: ${this.P.titleOf(this.id)}`);
    contentEl.addClass("pn-logmodal");
    const ta = contentEl.createEl("textarea", { attr: { rows: 3, placeholder: "What happened? (Enter saves, Shift+Enter for a new line)" } });
    const row = contentEl.createDiv({ cls: "pn-logrow" });
    row.createSpan({ text: "Date " });
    const di = row.createEl("input", { type: "text", value: "today" });
    const cal = row.createEl("input", { type: "date", attr: { max: today(), tabindex: "-1" } });
    const shown = row.createSpan({ cls: "pn-date-shown" });
    row.createSpan({ text: "  Type " });
    const sel = row.createEl("select", { cls: "dropdown" });
    for (const t of LOG_TYPES) sel.createEl("option", { text: t, value: t });
    const err = contentEl.createDiv({ cls: "pn-err" });
    const b = contentEl.createDiv({ cls: "pn-ask-btns" }).createEl("button", { text: "Save  (Enter)", cls: "mod-cta" });
    const check = () => {
      const d = parsePast(di.value);
      if (!d) {
        shown.setText("");
        err.setText(`"${di.value}" is not a date I know. Try today, yesterday, fri, 3 days ago or 2026-11-25.`);
        return null;
      }
      if (d.isAfter(moment(), "day")) {
        shown.setText("");
        err.setText(`No future dates: plans go in the due date, What's needed, or a "next" entry dated today.`);
        return null;
      }
      err.setText("");
      shown.setText("\u2192 " + d.format("ddd D MMM YYYY"));
      return d;
    };
    di.oninput = check;
    cal.onchange = () => {
      di.value = cal.value;
      check();
    };
    check();
    const save = async () => {
      const d = check();
      if (!d) {
        di.focus();
        return;
      }
      if (!ta.value.trim()) {
        err.setText("Write something first.");
        ta.focus();
        return;
      }
      await this.P.addEntry(this.id, d.format("YYYY-MM-DD"), sel.value, ta.value);
      this.close();
    };
    const onEnter = (e) => {
      if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        save();
      }
    };
    ta.addEventListener("keydown", onEnter);
    di.addEventListener("keydown", onEnter);
    b.onclick = save;
    setTimeout(() => ta.focus(), 0);
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/forms/NoteForm.ts
var import_obsidian16 = require("obsidian");

// src/forms/FormBase.ts
var import_obsidian15 = require("obsidian");

// src/dialogs/Ask.ts
var import_obsidian13 = require("obsidian");
var Ask = class extends import_obsidian13.ConfirmationModal {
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
function ask(P, title, text, buttons) {
  return new Promise((res) => {
    const m = new Ask(P.app, (a) => {
      P.note("ask-answer", { title, a });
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
    P.lastAsk = { title, text, buttons: buttons.map((b) => b[1]) };
    m.open();
  });
}

// src/model/transactions/errors.ts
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
var import_obsidian14 = require("obsidian");
var ListSuggest = class extends import_obsidian14.AbstractInputSuggest {
  constructor(app, input, items, onPick, opts = {}) {
    super(app, input);
    this.items = items;
    this.onPick = onPick;
    this.opts = opts;
    this.isOpen = false;
  }
  getSuggestions(q) {
    q = q.trim().toLowerCase();
    const all = this.items();
    let list = all.filter((i) => !q || i.label.toLowerCase().includes(q));
    const exact = all.find((i) => norm(i.title || i.label) === norm(q));
    if (exact) list = [exact, ...list.filter((i) => i !== exact)];
    list = list.slice(0, 12);
    if (this.opts.allowNew && q) list.push({ label: exact ? `+ Create another ${this.getValue().trim()}` : `+ New person: ${this.getValue().trim()}`, isNew: true, value: this.getValue().trim() });
    return list;
  }
  renderSuggestion(i, el) {
    el.createDiv({ text: i.label });
    if (i.sub) el.createDiv({ cls: "pn-sub", text: i.sub });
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
var FormBase = class extends import_obsidian15.Modal {
  constructor(P) {
    super(P.app);
    // form fields whose property cannot be read (step 4c): shown as typed and read-only, never written (TODO 69)
    this.badKeys = /* @__PURE__ */ new Set();
    this.P = P;
    this.sugs = [];
    this.added = [];
    this.confirmed = false;
    this.draws = {};
  }
  // the value of a text-like property for a form, as typed when it cannot be read (and the field marked read-only)
  propText(id, prop, key = prop) {
    if (this.P.bad(id, prop)) {
      this.badKeys.add(key);
      return this.P.shown(id, prop);
    }
    return this.P.str(id, prop) || "";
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
    return this.key(this.v) !== this.key(this.start);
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
    ask(this.P, "Discard what you typed?", null, [["discard", "Discard", { warning: true }], ["keep", "Keep editing", { cancel: true }]]).then((a) => {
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
    i.value = this.v[key] ?? "";
    i.oninput = () => {
      this.v[key] = i.value;
      this.err?.setText("");
    };
    this.draws[key] = () => {
      i.value = this.v[key] ?? "";
    };
    this.markBad(i, key);
    return i;
  }
  label(r) {
    const P = this.P;
    return r.id ? P.isYou(r.id) ? "You" : P.titleOf(r.id) : r.name ? `${r.name} (new)` : "?";
  }
  // one-link field; `inherited` = what an empty field takes from elsewhere, shown as "X (from …)"
  single(wrap, key, itemsFn, placeholder, inherited, onSet) {
    const P = this.P, v = this.v, inp = wrap.createEl("input", { type: "text" });
    const draw = () => {
      const inh = !v[key] && inherited ? inherited() : null;
      inp.value = v[key] ? (v[key] === "+first" ? "(a new knowledge base)" : P.titleOf(v[key])) + (v[key] !== "+first" && P.archived(v[key]) ? " (archived)" : "") : inh || "";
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
      const hit = itemsFn().find((i) => norm(i.title || i.label) === norm(t));
      if (hit) v[key] = hit.id;
      draw();
      onSet?.();
    });
    return inp;
  }
  // chips: people ({id} or {name}) when `people`, else ids
  chips(label, key, itemsFn, opts = {}) {
    const P = this.P, v = this.v, w = this.field(label), box = w.createDiv({ cls: "pn-chips" }), inp = createEl("input", { type: "text", attr: { placeholder: opts.placeholder || "Type a name" } });
    const lab = (x) => opts.people ? this.label(x) : P.titleOf(x) + (P.archived(x) && !this.arch ? " (archived)" : "");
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
    cb.checked = !!this.arch;
    lab.appendText(" archive");
    lab.setAttr("aria-label", "Offer archived projects and areas too");
    cb.onchange = () => {
      this.arch = cb.checked;
      for (const d of Object.values(this.draws)) d();
    };
  }
  personItems() {
    const P = this.P;
    return () => P.people().map((id) => ({ label: P.isYou(id) ? `You (${P.titleOf(id)})` : P.titleOf(id), title: P.titleOf(id), id }));
  }
  containerItems(names, exclude) {
    const P = this.P;
    return () => P.containers(names, !!this.arch).filter((id) => id !== exclude).map((id) => ({ label: P.titleOf(id) + (P.archived(id) ? " (archived)" : ""), title: P.titleOf(id), id, sub: names.length > 1 ? TYPE_LABEL[P.nameOf(id)] : "" }));
  }
  // forms follow the open page: opened from an archived page, the archive box starts ticked
  pageArch() {
    const cur = this.P.mainFile()?.basename;
    return !!cur && !!this.P.nameOf(cur) && this.P.archived(cur);
  }
  footer(another) {
    const c = this.contentEl;
    this.err = c.createDiv({ cls: "pn-err" });
    const foot = c.createDiv({ cls: "pn-foot" });
    this.addedEl = foot.createDiv({ cls: "pn-added" });
    const btns = foot.createDiv({ cls: "pn-ask-btns" });
    if (another) btn(btns, "Save and add another  (Ctrl+Enter)", () => this.submit(true));
    btn(btns, "Save  (Enter)", () => this.submit(false), "mod-cta");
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
    if (e instanceof Refused) this.err.setText(e.problems.map((p) => p.message).join(" "));
    else if (!e.rolledBack) {
      console.error(e);
      this.err.setText("Could not save: " + e.message);
    } else this.err.setText("Could not save; nothing was changed. " + e.message);
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/forms/NoteForm.ts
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
  constructor(P, name, ctx = {}, existing = null) {
    super(P);
    this.name = name;
    this.ctx = ctx;
    this.existing = existing;
  }
  initial() {
    const P = this.P, ex = this.existing, c = this.ctx, n = this.name, y = P.you();
    if (ex) {
      const v2 = { title: this.propText(ex, "title") };
      for (const f of FORM_FIELDS[n]) {
        if (["role", "org", "email", "phone", "time", "frequency", "url", "path", "scope", "started"].includes(f)) v2[f] = this.propText(ex, f);
        if (f === "date") v2.when = this.propText(ex, "date", "when");
        if (f === "areas") v2.areas = P.areasOf(ex);
        if (f === "relatedAreas") v2.relatedAreas = P.relatedAreasOf(ex);
        if (f === "people") v2.people = P.store.targets("ProjectPerson", ex).map((id) => ({ id }));
        if (f === "homes") v2.homes = P.ownParentsOf(ex);
        if (f === "attendees") v2.attendees = P.attendance(ex).map((a) => ({ id: a.person }));
        if (f === "related") v2.related = P.store.targets(n === "Meeting" ? "RelatedTo" : "KnowledgeFor", ex);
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
    const P = this.P, c = this.contentEl, n = this.name, ex = this.existing, F = FORM_FIELDS[n];
    c.addClass("pn-form");
    c.dataset.type = n;
    this.v = this.initial();
    this.start = this.initial();
    const v = this.v;
    this.arch = this.pageArch();
    this.setTitle(ex ? `Edit ${TYPE_LABEL[n]}` : `New ${TYPE_LABEL[n]}`);
    P.note("form-open", { kind: n, edit: ex });
    const tw = this.field(n === "Person" || n === "Area" ? "Name" : "Title");
    const ti = this.titleInput = this.text(tw, "title", { Project: "What is the project?", Area: "e.g. your section, a division you work for, a system you maintain", Meeting: "What is the meeting?", Person: "Their name", WebLink: "What the page is", FilePath: "What the file or folder is" }[n] || "Title");
    const uniq = P.rules.byId("E-unique-title")?.def.objects.includes(n);
    const dup = tw.createDiv({ cls: "pn-sub pn-dup" });
    if (uniq) ti.addEventListener("input", () => {
      const k = norm(ti.value);
      const same = k && P.ofName(n).find((x) => x !== ex && norm(P.titleOf(x)) === k);
      dup.setText(same ? `There is already a ${TYPE_LABEL[n]} called \u201C${P.titleOf(same)}\u201D. Saving makes a second one (listed under Repeated titles in Warnings).` : "");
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
      const shown = ww.createDiv({ cls: "pn-date-shown" });
      this.markBad(wi, "when");
      if (this.badKeys.has("when")) cal.disabled = true;
      this.drawWhen = () => {
        if (this.badKeys.has("when")) {
          shown.setText("");
          return null;
        }
        const r = parseWhen(wi.value);
        if (r.bad) {
          shown.setText(`"${wi.value}" is not a date I know`);
          shown.addClass("is-bad");
          return null;
        }
        shown.removeClass("is-bad");
        shown.setText("\u2192 " + r.d.format("ddd D MMM YYYY"));
        return r.d;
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
    const P = this.P, v = this.v, n = this.name;
    if (!v.title.trim()) {
      this.err.setText(n === "Person" || n === "Area" ? "A name is needed." : "A title is needed.");
      this.titleInput.focus();
      return;
    }
    let date = null;
    if (FORM_FIELDS[n].includes("date") && !this.badKeys.has("when")) {
      date = this.drawWhen();
      if (!date) {
        this.err.setText("The date is not a date I know.");
        return;
      }
    }
    if (v.started && !this.badKeys.has("started") && !moment(v.started, "YYYY-MM-DD", true).isValid()) {
      this.err.setText("Started: write the date as YYYY-MM-DD.");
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
        const ok = n === "Project" ? await P.saveProjectEdit(this.existing, vals, start) : await P.saveSimpleEdit(this.existing, vals, start);
        if (!ok) return;
        new import_obsidian16.Notice(`${cap(TYPE_LABEL[n])} saved`);
        this.confirmed = true;
        this.close();
        return;
      }
      const id = await P.createObject(n, vals, { ask: true, fromAll: !!this.ctx.fromAll });
      if (!id) return;
      P.afterCreate(id);
      if (another) {
        this.added.push(vals.title);
        this.addedEl.setText(`Added ${this.added.length}: ${this.added.join(" \xB7 ")}`);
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

// src/forms/SetupModal.ts
var import_obsidian17 = require("obsidian");
var SetupModal = class extends import_obsidian17.Modal {
  constructor(P) {
    super(P.app);
    this.P = P;
  }
  onOpen() {
    const P = this.P, c = this.contentEl, again = P.settings.setupDone;
    c.addClass("pn-form");
    c.addClass("pn-setup");
    this.setTitle(again ? "Set up Project Notebook (check and repair)" : "Welcome to Project Notebook");
    c.createDiv({ cls: "pn-sub", text: again ? "Setup was done before. Running it again puts back anything missing (its pages) and never makes a second copy." : "A few things to start with. You can change all of them later." });
    const nw = c.createDiv({ cls: "pn-field" });
    nw.createEl("label", { text: "Your name" });
    const y = P.you();
    const ni = nw.createEl("input", { type: "text", attr: { placeholder: "e.g. Sam Taylor" } });
    ni.value = y ? P.titleOf(y) : "";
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
    btn(row, "Copy \u201CLinks/\u201D", async () => {
      await navigator.clipboard.writeText("Links/");
      new import_obsidian17.Notice("Copied: Links/");
    });
    const hw = c.createDiv({ cls: "pn-field pn-checklist" });
    hw.createEl("label", { text: "Optional: Ctrl+P for the Action palette (do this yourself, once)" });
    hw.createDiv({ cls: "setting-item-description", text: `Everything Project Notebook does is in its Action palette (Ctrl+Shift+P); most of Obsidian's own commands are not needed here. To give the Action palette Obsidian's usual Ctrl+P: Settings \u203A Hotkeys, set "Project Notebook: Action palette" to Ctrl+P and "Command palette: Open command palette" to Ctrl+Shift+P.` });
    this.err = c.createDiv({ cls: "pn-err" });
    const b = c.createDiv({ cls: "pn-ask-btns" });
    btn(b, "Later", () => this.close());
    btn(b, again ? "Check and repair" : "Set up", async () => {
      const name = ni.value.trim();
      if (!y && !name) {
        this.err.setText("Your name is needed.");
        ni.focus();
        return;
      }
      const areas = ai.value.split("\n").map((s) => s.trim()).filter(Boolean);
      try {
        const r = await P.runSetup(name, areas);
        if (r) {
          this.close();
        }
      } catch (e) {
        this.err.setText(e instanceof Refused ? e.problems.map((p) => p.message).join(" ") : "Setup failed; nothing was made. " + e.message);
      }
    }, "mod-cta");
    setTimeout(() => (y ? ai : ni).focus(), 0);
  }
  onClose() {
    this.contentEl.empty();
  }
};

// src/forms/TaskForm.ts
var import_obsidian18 = require("obsidian");
var TaskForm = class extends FormBase {
  constructor(P, ctx = {}, existing = null) {
    super(P);
    this.ctx = ctx;
    this.existing = existing;
  }
  initial() {
    const P = this.P, ex = this.existing;
    if (ex) {
      const status = !P.doneKnown(ex) || P.bad(ex, "status") ? (this.badKeys.add("status"), P.bad(ex, "status") ? P.shown(ex, "status") : `done: ${P.shown(ex, "done")}`) : P.isDone(ex) ? P.str(ex, "status") === "cancelled" ? "cancelled" : "done" : P.str(ex, "status") || "open";
      return { title: this.propText(ex, "title"), homes: P.store.targets("TaskIn", ex), meeting: P.store.target("TaskFromMeeting", ex), owners: P.ownersOf(ex).map((id) => ({ id })), notify: P.notifyOf(ex).map((id) => ({ id })), related: P.store.targets("RelatedTo", ex), due: this.propText(ex, "due"), status, target: this.propText(ex, "target"), priority: this.propText(ex, "priority"), branch: this.propText(ex, "branch"), needed: "" };
    }
    const c = this.ctx, y = P.you();
    const owners = c.owners ? c.owners.map((id) => ({ id })) : !c.parent && y ? [{ id: y }] : [];
    return { title: c.title || "", homes: [...c.homes || []], meeting: c.meeting || null, owners, notify: (c.notify || []).map((id) => ({ id })), related: [], due: "", status: "open", target: "", priority: "", branch: "", needed: "" };
  }
  onOpen() {
    const P = this.P, c = this.contentEl, ex = this.existing;
    c.addClass("pn-form");
    this.v = this.initial();
    this.start = this.initial();
    const v = this.v;
    const parent = ex ? P.parentOf(ex) : this.ctx.parent || null;
    this.parent = parent;
    this.arch = this.pageArch();
    this.setTitle(ex ? "Edit task" : parent ? `New subtask of ${P.titleOf(parent)}` : this.ctx.meeting ? `Action item: ${P.titleOf(this.ctx.meeting)}` : "New task");
    P.note("form-open", { kind: "task", parent, edit: ex });
    const ti = this.titleInput = this.text(this.field("Title"), "title", "What needs doing?");
    if (parent) c.createDiv({ cls: "pn-sub", text: `Part of: ${[...P.ancestors(parent).reverse(), parent].map((a) => P.titleOf(a)).join(" \u203A ")}` });
    if (parent) {
      const hs = P.containersOf(parent);
      c.createDiv({ cls: "pn-sub", text: `Projects and areas: ${hs.length ? hs.map((h) => P.titleOf(h)).join(", ") : "none"} (from the parent)` });
    } else {
      const hw = this.chips("Projects and areas", "homes", this.containerItems(["Project", "Area"]), { placeholder: "Type a project or area", archBox: true, onChange: () => this.draws.inh?.() });
      const inh = hw.createDiv({ cls: "pn-sub" });
      this.draws.inh = () => {
        const mh = !v.homes.length && v.meeting ? P.ownParentsOf(v.meeting) : [];
        inh.setText(mh.length ? `Uses the meeting's: ${mh.map((h) => P.titleOf(h)).join(", ")}` : !v.homes.length ? "None: listed in Warnings" : "");
      };
      this.draws.inh();
    }
    const r1 = c.createDiv({ cls: "pn-pair" });
    this.single(this.field("Meeting", r1), "meeting", () => P.byDateDesc(P.ofName("Meeting", !!this.arch)).map((id) => ({ label: `${P.titleOf(id)}`, title: P.titleOf(id), id, sub: P.bad(id, "date") ? `\u26A0 ${P.shown(id, "date")}` : fmtDate(P.str(id, "date")) })), "None", null, () => this.draws.inh?.());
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
      v.due = r.d.format("YYYY-MM-DD");
      dshown.setText("\u2192 " + r.d.format("ddd D MMM YYYY") + (r.d.isBefore(moment(), "day") ? " (in the past)" : ""));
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
    for (const s of ["open", ...P.settings.statuses.filter((x) => x !== "cancelled"), "done", "cancelled"]) sel.createEl("option", { text: s, value: s });
    if (this.badKeys.has("status")) sel.createEl("option", { text: `\u26A0 ${v.status}`, value: v.status });
    sel.value = v.status;
    sel.onchange = () => {
      v.status = sel.value;
    };
    this.markBad(sel, "status");
    const ow = this.chips(parent ? "Owner" : "Owners", "owners", this.personItems(), { people: true, one: !!parent });
    if (parent && !ex) {
      const po = P.ownersOf(parent);
      if (po.length) {
        const hint = ow.createDiv({ cls: "pn-pick-from" });
        hint.appendText("Parent's owners: ");
        for (const p of po) btn(hint, P.label(p), () => {
          v.owners = [{ id: p }];
          this.draws.owners();
        }, "pn-chipbtn");
      }
    }
    const wi = this.field("Waiting on (shortcut)").createEl("input", { type: "text", attr: { placeholder: "Who you are waiting on: sets the owner and adds You to Notify when done" } });
    this.sugs.push(new ListSuggest(this.app, wi, () => P.people().filter((x) => !P.isYou(x)).map((id) => ({ label: P.titleOf(id), title: P.titleOf(id), id })), (i) => {
      v.owners = [i.isNew ? { name: i.value } : { id: i.id }];
      const y = P.you();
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
    const P = this.P, v = this.v;
    if (!v.title.trim()) {
      this.err.setText("A title is needed.");
      this.titleInput.focus();
      return;
    }
    if (!this.checkDue()) {
      this.err.setText("The due date is not a date I know.");
      return;
    }
    this.busy = true;
    try {
      if (this.existing) {
        const ok = await P.saveTaskEdit(this.existing, { ...v, title: v.title.trim() }, this.start);
        if (!ok) return;
        new import_obsidian18.Notice("Task saved");
        this.confirmed = true;
        this.close();
        return;
      }
      const id = await P.createTask({ ...v, title: v.title.trim(), parent: this.ctx.parent || null, homes: this.parent ? [] : v.homes }, { ask: true });
      if (!id) return;
      P.afterCreate(id);
      if (another) {
        this.added.push(v.title.trim());
        this.addedEl.setText(`Added ${this.added.length}: ${this.added.join(" \xB7 ")}`);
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

// src/model/objects/ObjectModel.ts
var import_obsidian22 = require("obsidian");

// src/dialogs/ArchiveDialog.ts
var ArchiveDialog = class {
  constructor(P, root, kind) {
    this.P = P;
    this.root = root;
    this.kind = kind;
    this.extra = /* @__PURE__ */ new Set();
  }
  // archive: everything archived once the root and the ticked parts are
  going() {
    const P = this.P, set = /* @__PURE__ */ new Set([this.root, ...this.extra]);
    let grew = true;
    while (grew) {
      grew = false;
      for (const x of [...set]) for (const y of P.partsOf(x)) if (!set.has(y) && !P.archived(y) && P.parentsOf(y).every((p) => set.has(p) || P.archived(p))) {
        set.add(y);
        grew = true;
      }
    }
    return set;
  }
  // restore: the archived things holding it, nearest with an own mark (its parents, theirs…)
  holders(id, seen = /* @__PURE__ */ new Set()) {
    const P = this.P, out = [];
    for (const p of P.parentsOf(id)) {
      if (seen.has(p)) continue;
      seen.add(p);
      if (P.ownMark(p)) out.push(p);
      else if (P.archived(p)) out.push(...this.holders(p, seen));
    }
    return [...new Set(out)];
  }
  // the parts under the root with their own mark (they stay archived on Restore unless ticked)
  markedParts() {
    const P = this.P, out = [], seen = /* @__PURE__ */ new Set([this.root]);
    const walk = (x) => {
      for (const y of P.partsOf(x)) {
        if (seen.has(y)) continue;
        seen.add(y);
        if (P.ownMark(y)) out.push(y);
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
    const P = this.P, l = box.createEl("label", { cls: "pn-archrow" + (state.fixed ? " is-fixed" : "") });
    l.style.paddingLeft = `${depth * 1.2}em`;
    const cb = l.createEl("input", { type: "checkbox" });
    cb.checked = state.ticked;
    cb.disabled = !!state.fixed;
    cb.onchange = () => onTick(cb.checked);
    l.appendText(` ${P.titleOf(id)} `);
    l.createSpan({ cls: "pn-sub", text: P.typeLabelOf(id) + (state.note ? " \xB7 " + state.note : "") });
    return cb;
  }
  async openArchive() {
    const P = this.P, root = this.root, frag = createFragment(), intro = frag.createDiv({ cls: "pn-sub" }), box = frag.createDiv({ cls: "pn-archtree" });
    let allCb = null;
    const draw = () => {
      box.empty();
      const go = this.going(), optional = [];
      this.rowFor(box, root, 0, { ticked: true, fixed: true }, () => {
      });
      const seen = /* @__PURE__ */ new Set([root]);
      const walk = (x, depth) => {
        for (const y of P.byTitle(P.partsOf(x))) {
          if (seen.has(y) || P.archived(y) && !go.has(y)) continue;
          seen.add(y);
          if (go.has(y) && !this.extra.has(y)) {
            this.rowFor(box, y, depth, { ticked: true, fixed: true, note: "goes with it" }, () => {
            });
            walk(y, depth + 1);
            continue;
          }
          const can = P.canOwnMark(y), others = P.parentsOf(y).filter((p) => !go.has(p) && !P.archived(p));
          if (can) optional.push(y);
          this.rowFor(box, y, depth, { ticked: this.extra.has(y), fixed: !can, note: `stays active: also in ${others.map((p) => P.titleOf(p)).join(", ")}` }, (on) => {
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
    const a = await ask(P, `Archive ${P.titleOf(root)}?`, frag, [["go", "Archive", { cta: true }], ["back", "Back", { cancel: true }]]);
    if (a !== "go") return false;
    return P.applyArchive("archive", root, [root, ...this.extra]);
  }
  async openRestore() {
    const P = this.P, root = this.root, name = P.titleOf(root);
    if (!P.ownMark(root)) {
      const hs = this.holders(root), names = hs.map((h) => P.titleOf(h)).join(", ");
      const a2 = await ask(P, `Restore ${name}?`, `${name} is archived because ${hs.length === 1 ? names + " is" : names + " are"} archived. It cannot be restored on its own.`, [["also", `Restore ${names} too`, { cta: true }], ["back", "Back", { cancel: true }]]);
      if (a2 !== "also") return false;
      return P.applyArchive("restore", hs[0], hs);
    }
    const frag = createFragment(), parts = this.markedParts(), picked = /* @__PURE__ */ new Set();
    const stays = () => {
      const ps = P.parentsOf(root);
      return ps.length && ps.every((p) => P.archived(p)) ? this.holders(root) : [];
    };
    const st = stays();
    frag.createDiv({ cls: "pn-sub", text: "What is archived only through it comes back with it." + (st.length ? ` It stays archived because ${st.map((h) => P.titleOf(h)).join(", ")} ${st.length === 1 ? "is" : "are"} archived.` : "") });
    if (parts.length) {
      frag.createDiv({ cls: "pn-ngroup", text: "Archived on their own (they stay archived unless ticked)" });
      const box = frag.createDiv({ cls: "pn-archtree" });
      for (const x of parts) this.rowFor(box, x, 0, { ticked: false }, (on) => {
        if (on) picked.add(x);
        else picked.delete(x);
      });
    }
    const a = await ask(P, `Restore ${name}?`, frag, [["go", "Restore", { cta: true }], ...st.length ? [["also", `Restore ${st.map((h) => P.titleOf(h)).join(", ")} too`]] : [], ["back", "Back", { cancel: true }]]);
    if (a !== "go" && a !== "also") return false;
    return P.applyArchive("restore", root, [root, ...picked, ...a === "also" ? st : []]);
  }
};

// src/palettes/PickModal.ts
var import_obsidian19 = require("obsidian");
var PickModal = class extends import_obsidian19.SuggestModal {
  constructor(P, items, placeholder, onPick, newLabel) {
    super(P.app);
    this.items = items;
    this.onPick = onPick;
    this.newLabel = newLabel;
    this.setPlaceholder(placeholder);
  }
  getSuggestions(q) {
    const t = q.trim();
    q = q.toLowerCase();
    const list = this.items.filter((i) => i.showDone || i.label.toLowerCase().includes(q));
    if (!this.newLabel || !t) return list;
    const exact = this.items.find((i) => norm(i.title || i.label) === norm(t));
    return [...exact ? [exact, ...list.filter((i) => i !== exact)] : list, { label: exact ? `+ Create another ${t}` : `${this.newLabel}: ${t}`, isNew: true, value: t }];
  }
  renderSuggestion(i, el) {
    el.createDiv({ text: i.label, cls: i.showDone ? "pn-sub" : "" });
    if (i.sub) el.createDiv({ cls: "pn-sub", text: i.sub });
  }
  onChooseSuggestion(i) {
    this.onPick(i);
  }
};

// src/model/transactions/Tx.ts
var import_obsidian20 = require("obsidian");

// src/model/transactions/TxView.ts
var TxView = class {
  // rel -> edges contributed by changed notes
  constructor(tx) {
    this.added = /* @__PURE__ */ new Map();
    this.tx = tx;
    this.S = tx.S;
    this.schema = tx.S.schema;
    for (const c of tx.changes.values()) {
      if (c.kind === "trash") continue;
      for (const e of this.S.edgesOfFm(c.id, tx.post(c.id), c.path)) {
        const l = this.added.get(e.rel) || [];
        l.push(e);
        this.added.set(e.rel, l);
      }
    }
  }
  exists(id) {
    return this.tx.exists(id);
  }
  fm(id) {
    return this.tx.post(id);
  }
  nameOf(id) {
    const fm = this.fm(id);
    if (fm && typeof fm.type === "string") return this.schema.nameOfType(fm.type);
    return id && this.exists(id) && !this.tx.changes.has(id) ? this.S.nameOf(id) : null;
  }
  title(id) {
    return this.tx.titleOf(id);
  }
  hasError(id) {
    return this.S.hasError(id);
  }
  live(e) {
    return !this.tx.changes.has(e.via || e.from);
  }
  ok(rel, e) {
    return this.schema.relationships[rel].storage.form === "LinkNote" ? this.exists(e.from) && this.exists(e.via) : this.exists(e.from);
  }
  out(rel, id) {
    return [...(this.S.out.get(rel)?.get(id) || []).filter((e) => this.live(e)), ...(this.added.get(rel) || []).filter((e) => e.from === id)].filter((e) => this.ok(rel, e));
  }
  inn(rel, id) {
    return [...(this.S.inn.get(rel)?.get(id) || []).filter((e) => this.live(e)), ...(this.added.get(rel) || []).filter((e) => e.to === id)].filter((e) => this.ok(rel, e));
  }
  target(rel, id) {
    const e = this.out(rel, id)[0];
    return e && this.exists(e.to) ? e.to : null;
  }
};

// src/model/transactions/Tx.ts
var blank = (v) => v === void 0 || v === null || v === "" || Array.isArray(v) && !v.length;
var Tx = class {
  // what happened, for the notice / log
  constructor(P, title, opts = {}) {
    this.changes = /* @__PURE__ */ new Map();
    this.handled = /* @__PURE__ */ new Map();
    // ruleId -> ids the action already asked about (no generic dialog for them)
    this.exceptions = [];
    // [ruleId, id] to record as exceptions when committed
    this.notes = [];
    this.P = P;
    this.S = P.store;
    this.title = title;
    this.opts = opts;
  }
  // ---------- building the change set ----------
  newId(name) {
    const pre = name === "Link" ? this.S.schema.linkNotes.id_prefix : this.S.schema.objects[name].prefix, stamp = moment().format("YYYYMMDD-HHmmss");
    for (; ; ) {
      const id = `${pre}${stamp}-${Math.random().toString(36).slice(2, 5).padEnd(3, "0")}`;
      if (!this.S.exists(id) && !this.P.trash.has(id) && !this.changes.has(id)) return id;
    }
  }
  change(id) {
    let c = this.changes.get(id);
    if (c) return c;
    const f = this.S.file(id);
    if (!f) throw new Error(`No note with the ID ${id}`);
    c = { id, path: f.path, kind: "modify", link: this.S.isLinkNote(id), fmOps: [], bodyOps: [] };
    this.changes.set(id, c);
    return c;
  }
  // a note made by this transaction. `name` is a schema object name; fm holds its attributes; body the text below `# Title`
  create(name, title, props = {}, body = "") {
    const o = this.S.schema.objects[name], id = this.newId(name);
    const fm = { type: o.type, title, aliases: [title], created: nowStamp(), ...props };
    for (const k of Object.keys(fm)) if (fm[k] === void 0 || fm[k] === null || fm[k] === "" || Array.isArray(fm[k]) && !fm[k].length && k !== "aliases") delete fm[k];
    this.changes.set(id, { id, path: (0, import_obsidian20.normalizePath)(`${o.folder}/${id}.md`), kind: "create", link: false, name, fm, body: `# ${title}

${body}`, fmOps: [], bodyOps: [] });
    return id;
  }
  // a note at a fixed path (the fixed pages): its basename is its ID
  createAt(path, fm, body) {
    const id = path.split("/").pop().replace(/\.md$/, "");
    this.changes.set(id, { id, path: (0, import_obsidian20.normalizePath)(path), kind: "create", link: false, fm, body, fmOps: [], bodyOps: [] });
    return id;
  }
  // a property edit as a function (relinking: every value of the note)
  fmFn(id, fn) {
    const c = this.changes.get(id) || this.change(id);
    if (c.kind === "create") fn(c.fm);
    else if (c.kind === "modify") {
      c.fmOps.push(fn);
      c.maintenance = false;
    }
  }
  // edits that only keep links right (a deleted person's name): allowed on archived
  // notes (C-archived-read-only). Any other edit to the same note in the transaction makes it a content change.
  maintain(id) {
    const c = this.changes.get(id) || this.change(id);
    if (c.kind !== "modify") return this;
    if (c.maintenance !== false && !c.fmOps.length && !c.bodyOps.length) c.maintenance = true;
    return { fmFn: (i, fn) => {
      c.fmOps.push(fn);
    }, body: (i, fn) => {
      c.bodyOps.push(fn);
    } };
  }
  // any file by path (a page, a note the user made): only property and body edits
  touchPath(path) {
    const f = this.P.app.vault.getAbstractFileByPath(path);
    if (!(f instanceof import_obsidian20.TFile)) throw new Error("No file " + path);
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
      if (blank(value)) delete c.fm[key];
      else c.fm[key] = value;
      return;
    }
    c.fmOps.push((m) => {
      if (blank(value)) delete m[key];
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
    const f = this.S.file(id);
    if (!f) return;
    this.changes.set(id, { id, path: f.path, kind: "trash", link: this.S.isLinkNote(id), fmOps: [], bodyOps: [] });
  }
  // the title as this transaction leaves it
  titleOf(id) {
    const c = this.changes.get(id);
    if (c?.kind === "create") return titleText(c.fm.title, id);
    return titleText(c?.newTitle ?? this.S.fm(id)?.title, id);
  }
  link(id) {
    return `[[${id}]]`;
  }
  // ---------- relationships ----------
  attach(rel, from, to, attrs = {}) {
    const r = this.S.schema.relationships[rel];
    if (r.storage.form === "Pointer") {
      this.setProp(from, r.storage.property, this.link(to));
      for (const [k, v] of entriesOf(attrs)) this.setProp(from, k, v);
      return;
    }
    if (r.storage.form !== "LinkNote") throw new Error(`${rel} is read-only`);
    if (this.linkNotes(rel, from, to).length) {
      for (const [k, v] of entriesOf(attrs)) this.setLinkAttrProp(rel, from, to, k, v);
      return;
    }
    const id = this.newId("Link");
    const fm = { type: this.S.schema.linkNotes.note_type, rel, from: this.link(from), to: this.link(to), created: nowStamp(), ...attrs };
    this.changes.set(id, { id, path: (0, import_obsidian20.normalizePath)(`${this.S.schema.linkNotes.folder}/${id}.md`), kind: "create", link: true, fm, body: "", fmOps: [], bodyOps: [] });
  }
  detach(rel, from, to) {
    const r = this.S.schema.relationships[rel];
    if (r.storage.form === "Pointer") {
      const prop = r.storage.property, cur = this.post(from)?.[prop];
      if (to && this.S.outEdges(rel, from)[0]?.to !== to && cur && this.S.resolve(cur)?.to !== to) return;
      this.setProp(from, prop, void 0);
      for (const la of r.link_attributes) this.setProp(from, la.name, void 0);
      return;
    }
    for (const lid of this.linkNotes(rel, from, to)) this.trash(lid);
  }
  // link notes (existing and made in this transaction) for rel from -> to (to null = any)
  linkNotes(rel, from, to) {
    const out = [];
    for (const e of this.S.out.get(rel)?.get(from) || []) if (e.via && (to == null || e.to === to) && this.changes.get(e.via)?.kind !== "trash") out.push(e.via);
    for (const c of this.changes.values()) if (c.kind === "create" && c.link && c.fm.rel === rel) {
      const a = this.S.resolve(c.fm.from)?.to, b = this.S.resolve(c.fm.to)?.to;
      if (a === from && (to == null || b === to)) out.push(c.id);
    }
    return out;
  }
  setLinkAttr(rel, from, to, key, value) {
    this.setLinkAttrProp(rel, from, to, key, value);
  }
  setLinkAttrProp(rel, from, to, key, value) {
    const r = this.S.schema.relationships[rel];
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
    for (const [rel, r] of this.S.schema.linkRels) {
      for (const e of this.S.out.get(rel)?.get(id) || []) if (e.via) this.trash(e.via);
      if (all || r.kind !== "Association") {
        for (const e of this.S.inn.get(rel)?.get(id) || []) if (e.via) this.trash(e.via);
      }
    }
  }
  // ---------- the state this transaction leaves (overlay) ----------
  post(id) {
    if (!id) return void 0;
    const c = this.changes.get(id);
    if (!c) return this.S.fm(id);
    if (c.kind === "trash") return null;
    if (c.kind === "create") return c.fm;
    if (!c._post || c._postN !== c.fmOps.length) {
      const m = JSON.parse(JSON.stringify(this.S.fm(id) || {}));
      for (const fn of c.fmOps) fn(m);
      c._post = m;
      c._postN = c.fmOps.length;
    }
    return c._post;
  }
  exists(id) {
    if (!id) return false;
    const c = this.changes.get(id);
    if (c) return c.kind !== "trash";
    return this.S.exists(id);
  }
  view() {
    return new TxView(this);
  }
  isEmpty() {
    return ![...this.changes.values()].some((c) => c.kind !== "modify" || c.fmOps.length || c.bodyOps.length);
  }
};

// src/model/transactions/TxRunner.ts
var import_obsidian21 = require("obsidian");
var nodeFs = __toESM(require("fs"));
var errText = (e) => e instanceof Error ? e.message : String(e);
var nameOfPath = (path) => path.split("/").pop().replace(/\.md$/, "");
var newJournalId = () => moment().format("YYYYMMDDHHmmss") + "-" + Math.random().toString(36).slice(2, 6);
var movedText = (moved) => moved.length ? `${moved.length === 1 ? nameOfPath(moved[0]) : plural(moved.length, "note")} could not be moved to the system trash and ${moved.length === 1 ? "is" : "are"} now in ${NOT_REMOVED}/.` : "";
var TxRunner = {
  // read straight from disk: the adapter's async read waits behind Obsidian's indexing of the notes just written, which
  // made each step of a 3,000-note change cost ~40 ms in reads alone
  // a progress notice for a big action ("n of N notes"); prog(null) closes it
  progress(P, title, total) {
    if (total < 200) return () => {
    };
    let n = null;
    return (i) => {
      if (i === null) {
        n?.hide();
        n = null;
        return;
      }
      if (i % 50) return;
      const text = `${title}: ${i.toLocaleString()} of ${total.toLocaleString()} notes`;
      if (!n) n = new import_obsidian21.Notice(text, 0);
      else n.setMessage(text);
    };
  },
  async readText(P, path) {
    const ad = P.app.vault.adapter;
    if (ad instanceof import_obsidian21.FileSystemAdapter) {
      try {
        return nodeFs.readFileSync(ad.getFullPath(path), "utf8");
      } catch (e) {
        if (e.code === "ENOENT") return null;
        throw e;
      }
    }
    try {
      return await ad.exists(path) ? await ad.read(path) : null;
    } catch {
      return null;
    }
  },
  // the commit order: link-note creates, edits, main-note creates, main-note trashes, link-note trashes
  plan(tx) {
    const rank2 = (c) => c.kind === "create" ? c.link ? 0 : 2 : c.kind === "modify" ? 1 : c.link ? 4 : 3;
    return [...tx.changes.values()].filter((c) => c.kind !== "modify" || c.fmOps.length || c.bodyOps.length).sort((a, b) => rank2(a) - rank2(b));
  },
  async run(P, tx) {
    if (tx.isEmpty()) return { ok: true, empty: true };
    await P.rules.beforeCommit(tx);
    if (!tx.opts.raw) {
      const bad = P.rules.constraints(tx.view(), tx);
      if (bad.length) throw new Refused(bad);
      const go = await P.rules.expectations(tx.view(), tx);
      if (!go) return { ok: false, back: true };
    }
    const j = { id: newJournalId(), title: tx.title, at: nowStamp(), kind: tx.opts.kind || "action", undoOf: tx.opts.undoOf || null, state: "open", steps: [] };
    P.journal.open(j);
    const waits = [], plan = this.plan(tx), prog = this.progress(P, tx.title, plan.length);
    P.busy = (P.busy || 0) + 1;
    try {
      for (const c of plan) {
        prog(j.steps.length);
        const step = { path: c.path, kind: c.kind, before: await this.readText(P, c.path) };
        j.steps.push(step);
        P.journal.before(j, step);
        if (P.debug.failAtStep === j.steps.length) {
          P.debug.failAtStep = 0;
          throw new Error(`Injected failure at step ${j.steps.length}`);
        }
        if (P.debug.pauseAtStep === j.steps.length) {
          P.debug.pauseAtStep = 0;
          P.note("tx-paused", { tx: j.id, step: j.steps.length });
          await sleep(P.debug.pauseMs || 6e4);
        }
        P.ownWrites.set(c.path, Date.now());
        if (c.kind !== "trash") waits.push(P.awaitIndexed(c.path));
        const wrote = await this.exec(P, c);
        if (!wrote) P.resolveWaiters(c.path);
        step.after = await this.readText(P, c.path);
        P.journal.after(j, step);
      }
      j.state = "done";
      P.journal.close(j);
      prog(null);
    } catch (e) {
      prog(null);
      P.busy--;
      console.error("PN transaction failed", e);
      const rb = await this.rollback(P, j);
      j.state = "rolledback";
      P.journal.close(j);
      const moved = movedText(rb.moved);
      new import_obsidian21.Notice(`Not done: ${tx.title}. ${errText(e)}. ${rb.conflicts.length ? `Could not put back: ${rb.conflicts.join(", ")}.` : moved ? "" : "Nothing was changed."}${moved ? (rb.conflicts.length ? " " : "") + moved : ""}`, 1e4);
      P.note("tx-rolledback", { title: tx.title, error: errText(e), rb });
      throw Object.assign(e instanceof Error ? e : new Error(String(e)), { rolledBack: true });
    }
    P.busy--;
    await Promise.race([Promise.all(waits), sleep(4e3)]);
    for (const [rule, id] of tx.exceptions) P.rules.addException(rule, id);
    P.store.v++;
    P.bump();
    P.note("tx", { title: tx.title, steps: j.steps.length });
    return { ok: true, journal: j };
  },
  async exec(P, c) {
    const vault = P.app.vault;
    if (c.kind === "create") {
      const folder = c.path.split("/").slice(0, -1).join("/");
      if (folder && !vault.getAbstractFileByPath(folder)) {
        try {
          await vault.createFolder(folder);
        } catch {
        }
      }
      await vault.create(c.path, `---
${(0, import_obsidian21.stringifyYaml)(c.fm)}---
${c.body}`);
      return true;
    }
    const f = vault.getAbstractFileByPath(c.path);
    if (!(f instanceof import_obsidian21.TFile)) throw new Error(`${c.path} is gone`);
    if (c.kind === "trash") {
      if (!await P.app.fileManager.trashFile(f)) throw new TrashFailed(c.path, P.titleOf(c.id));
      return true;
    }
    let wrote = false;
    if (c.fmOps.length) {
      const cur = P.app.metadataCache.getFileCache(f)?.frontmatter || {}, m = JSON.parse(JSON.stringify(cur));
      for (const fn of c.fmOps) fn(m);
      if (JSON.stringify(m) !== JSON.stringify(cur)) {
        await P.app.fileManager.processFrontMatter(f, (mm) => {
          for (const fn of c.fmOps) fn(mm);
        });
        wrote = true;
      }
    }
    if (c.bodyOps.length) await vault.process(f, (s) => {
      const p = fmPart(s);
      let b = s.slice(p.length);
      for (const fn of c.bodyOps) b = fn(b);
      if (p + b !== s) wrote = true;
      return p + b;
    });
    return wrote;
  },
  // put each done step back, newest first, only where the file is as the step left it. A file the step made that the
  // system trash refuses goes to NOT_REMOVED, out of Obsidian's sight; if even that fails it is reported like a conflict
  async rollback(P, j) {
    const conflicts = [], moved = [];
    for (const s of [...j.steps].reverse()) {
      const cur = await this.readText(P, s.path);
      if (cur === s.before) continue;
      if (s.after !== void 0 && cur !== s.after) {
        conflicts.push(s.path);
        continue;
      }
      try {
        await this.putText(P, s.path, s.before);
      } catch (e) {
        if (!(e instanceof TrashFailed)) throw e;
        if (await this.moveAside(P, s.path)) moved.push(s.path);
        else conflicts.push(s.path);
      }
    }
    return { conflicts, moved };
  },
  // text null = the file should not exist (throws TrashFailed when the system trash refuses it)
  async putText(P, path, text) {
    const vault = P.app.vault, f = vault.getAbstractFileByPath(path);
    P.ownWrites.set(path, Date.now());
    if (text === null) {
      if (f instanceof import_obsidian21.TFile) {
        if (!await P.app.fileManager.trashFile(f)) throw new TrashFailed(path, P.titleOf(f.basename));
      } else if (await vault.adapter.exists(path)) await vault.adapter.remove(path);
      return;
    }
    if (f instanceof import_obsidian21.TFile) {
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
  },
  // move a file into NOT_REMOVED (a hidden folder: Obsidian stops seeing it, so it stops being a note); its new path,
  // or null if that failed too
  async moveAside(P, path) {
    const ad = P.app.vault.adapter, name = path.split("/").pop(), dot = name.lastIndexOf(".");
    const base = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : "";
    try {
      if (!await ad.exists(NOT_REMOVED)) await ad.mkdir(NOT_REMOVED);
      let to = `${NOT_REMOVED}/${name}`;
      for (let n = 2; await ad.exists(to); n++) to = `${NOT_REMOVED}/${base} ${n}${ext}`;
      P.ownWrites.set(path, Date.now());
      await ad.rename(path, to);
      P.note("not-removed", { path, to });
      return to;
    } catch (e) {
      console.error("PN: could not move aside", path, e);
      return null;
    }
  },
  // a journal left open (Obsidian closed or crashed during a transaction): roll it back
  async recover(P) {
    const out = [];
    for (const j of P.journal.leftovers()) {
      if (j.bad) {
        P.journal.removeLeftover(j);
        out.push(`${j.file}: unreadable, removed`);
        continue;
      }
      const rb = await this.rollback(P, j);
      P.journal.removeLeftover(j);
      out.push(`${j.title}: ${rb.conflicts.length ? "could not put back " + rb.conflicts.join(", ") : "rolled back (" + plural(j.steps.length, "step") + ")"}${rb.moved.length ? ". " + movedText(rb.moved) : ""}`);
    }
    if (out.length) {
      new import_obsidian21.Notice(`Project Notebook: an action was interrupted last time and has been undone.
${out.join("\n")}`, 0);
      P.note("recovered", out);
    }
    return out;
  },
  // ---------- step 4: Undo / Redo from the history. An action is undone only if every file it touched is still as
  // it left it; otherwise it says which file changed. Redo = undo of the undo. ----------
  async check(P, entry) {
    for (const s of entry.steps) {
      const cur = await this.readText(P, s.path);
      if (cur !== s.after) return { ok: false, path: s.path };
    }
    return { ok: true };
  },
  async undoEntry(P, entry, kind) {
    const c = await this.check(P, entry);
    if (!c.ok) {
      const f = P.app.vault.getAbstractFileByPath(c.path), name = f instanceof import_obsidian21.TFile ? P.titleOf(f.basename) : c.path.split("/").pop();
      new import_obsidian21.Notice(`Can't ${kind === "redo" ? "redo" : "undo"} "${entry.title}": ${name} has changed since.`, 8e3);
      return false;
    }
    const j = { id: newJournalId(), title: kind === "redo" ? entry.title.replace(/^Undo: /, "") : `Undo: ${entry.title}`, at: nowStamp(), kind, undoOf: entry.id, state: "open", steps: [] };
    P.journal.open(j);
    const waits = [], prog = this.progress(P, j.title, entry.steps.length);
    P.busy = (P.busy || 0) + 1;
    try {
      for (const s of [...entry.steps].reverse()) {
        prog(j.steps.length);
        const step = { path: s.path, kind: "put", before: await this.readText(P, s.path) };
        j.steps.push(step);
        P.journal.before(j, step);
        if (s.before !== null && step.before !== s.before) waits.push(P.awaitIndexed(s.path));
        await this.putText(P, s.path, s.before);
        step.after = await this.readText(P, s.path);
        P.journal.after(j, step);
      }
      j.state = "done";
      P.journal.close(j);
      prog(null);
      P.busy--;
      await Promise.race([Promise.all(waits), sleep(4e3)]);
    } catch (e) {
      prog(null);
      P.busy--;
      const rb = await this.rollback(P, j);
      j.state = "rolledback";
      P.journal.close(j);
      const back = rb.conflicts.length ? ` Could not put back: ${rb.conflicts.join(", ")}.` : " Nothing was changed.";
      if (e instanceof TrashFailed) new import_obsidian21.Notice(`Can't ${kind === "redo" ? "redo" : "undo"} "${entry.title}": ${e.message}.${back}`, 8e3);
      else new import_obsidian21.Notice(`Undo failed: ${errText(e)}${rb.conflicts.length ? "" : " Nothing was changed."}`);
      return false;
    }
    const h = P.journal.history.find((x) => x.id === entry.id);
    if (h) {
      h.undoneBy = j.id;
      P.journal.saveHistory();
    }
    await P.refreshTrash();
    P.store.v++;
    P.bump();
    P.note(kind, { title: entry.title });
    return true;
  },
  lastUndoable(P) {
    const h = P.journal.history;
    for (let i = h.length - 1; i >= 0; i--) {
      const e = h[i];
      if (e.kind !== "undo" && !e.undoneBy) return e;
    }
    return null;
  },
  // newest first: redos are skipped, an undo not yet redone is the answer, an action not undone ends the search (a
  // new action after an undo means there is nothing to redo)
  lastRedoable(P) {
    const h = P.journal.history;
    for (let i = h.length - 1; i >= 0; i--) {
      const e = h[i];
      if (e.kind === "redo") continue;
      if (e.kind === "undo") {
        if (!e.undoneBy) return e;
        continue;
      }
      if (!e.undoneBy) return null;
    }
    return null;
  }
};

// src/model/objects/ObjectModel.ts
var PERSON_BODY = "```pn-view\n```\n\n## Notes\n";
function bodyFor(name, about) {
  const intro = about ? about.trim() + "\n" : "";
  switch (name) {
    case "Project":
      return `## What it is
${intro}
\`\`\`pn-view
\`\`\`
`;
    case "Area":
      return `## What it covers
${intro}
\`\`\`pn-view
\`\`\`
`;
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
  }
  return intro;
}
var ObjectModel = {
  // ---------- titles (one function for every way a title changes) ----------
  aliasesAfter(al, old, t) {
    const a = arr(al).map(String);
    const i = a.indexOf(old);
    if (i >= 0) a[i] = t;
    else if (!a.includes(t)) a.push(t);
    return a.filter((x, j) => a.indexOf(x) === j);
  },
  // inside a transaction: the title, aliases and the `# heading` while it still matches. Links elsewhere are a bare
  // [[ID]] and draw the title, so nothing else is written.
  // (the default for `old` is set in the body: TypeScript cannot type `this` in a mixed-in method's default parameter)
  retitleIn(tx, id, t, old, titleDone = false) {
    if (old === void 0) old = this.titleOf(id);
    t = String(t ?? "").replace(/\s+/g, " ").trim();
    if (!t || t === old) return false;
    if (!titleDone) tx.set(id, "title", t);
    tx.fmFn(id, (m) => {
      m.aliases = this.aliasesAfter(m.aliases, old, t);
    });
    tx.body(id, (b) => b.replace(/^# (.*)$/m, (all, h) => h.trim() === old ? `# ${t}` : all));
    const c = tx.changes.get(id);
    if (c) c.newTitle = t;
    return true;
  },
  async changeTitle(id, t) {
    if (this.isViewPage(id)) {
      new import_obsidian22.Notice(`Not changed: ${this.titleOf(id)} is a view, its title is fixed.`);
      return false;
    }
    const old = this.titleOf(id);
    t = String(t ?? "").replace(/\s+/g, " ").trim();
    if (!t || t === old) return false;
    const tx = new Tx(this, `Title: ${old} \u2192 ${t}`);
    this.retitleIn(tx, id, t, old);
    this.titles.set(id, t);
    const r = await this.runOrShow(tx);
    if (!r?.ok) {
      this.titles.set(id, old);
      return false;
    }
    await this.refreshViews(id, t);
    return true;
  },
  // a title changed outside our forms (Obsidian's File properties pane, another device): the rest follows
  async afterOutsideTitle(id, old, t) {
    const tx = new Tx(this, `Title: ${old} \u2192 ${t}`, { raw: true });
    this.retitleIn(tx, id, t, old, true);
    await this.runOrShow(tx);
    await this.refreshViews(id, t);
  },
  titleGroups() {
    return this.store.memo("titleGroups", "", () => {
      const r = this.rules.byId("E-unique-title"), names = new Set(r?.def.objects || []), m = /* @__PURE__ */ new Map();
      for (const [id] of this.store.files) {
        const n = this.store.nameOf(id), t = this.str(id, "title");
        if (!names.has(n) || this.archived(id) || this.bad(id, "title") || this.store.broken.has(id)) continue;
        const k = `${n}|${norm(t)}`;
        if (!m.has(k)) m.set(k, []);
        m.get(k).push(id);
      }
      return m;
    });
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
  // You first; archived people (archived replaces inactive) only when asked
  people(includeArchived = false) {
    const y = this.you();
    return [...y ? [y] : [], ...this.byTitle(this.ofName("Person", includeArchived).filter((p) => p !== y))];
  },
  // a scope that cannot be read is neither work nor personal: left out of the work views (a filter)
  isWorkProject(id) {
    return !this.store.broken.has(id) && !this.bad(id, "scope") && this.str(id, "scope") !== "personal";
  },
  areasOf(project) {
    return this.store.targets("ProjectInArea", project);
  },
  relatedAreasOf(project) {
    return this.store.targets("ProjectRelatedTo", project);
  },
  projectsIn(area, includeArchived = false) {
    return this.byTitle(this.store.sources("ProjectInArea", area).filter((p) => includeArchived || !this.archived(p)));
  },
  relatedProjectsIn(area) {
    return this.byTitle(this.store.sources("ProjectRelatedTo", area));
  },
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
    return this.store.broken.has(m) ? LAST : textKey(this.store.fm(m)?.date);
  },
  // knowledge of a project or area: the items it is a parent of, and the items related to it (KnowledgeFor)
  knowledgeOf(host) {
    return { items: this.byTitle(this.store.sources("KnowledgeIn", host)), related: this.byTitle(this.store.sources("KnowledgeFor", host)) };
  },
  knowledgeAll(includeArchived = false) {
    return this.byTitle(KNOWLEDGE.flatMap((n) => this.ofName(n, includeArchived)));
  },
  attendance(meeting) {
    return this.store.outEdges("Attendance", meeting).filter((e) => this.store.exists(e.to)).map((e) => {
      const s = e.attrs?.status;
      return { person: e.to, status: typeof s === "string" && s ? s : isBlank(s) ? "invited" : shownValue(s), via: e.via };
    });
  },
  attended(meeting) {
    return this.attendance(meeting).filter((a) => a.status !== "absent").map((a) => a.person);
  },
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
  isMeetingLocked(m) {
    const d = this.dateKey(m);
    return !!d && d > today();
  },
  // ---------- create (forms) ----------
  // v: { title, about, areas[], relatedAreas[], scope, date, time, homes[], related[], attendees[], people[], url, path }
  // opts.fromAll: made from the view listing every item of its type, so it starts as an exception to its "…-has-home"
  // expectation
  async createObject(name, v, opts = {}) {
    const tx = new Tx(this, `New ${TYPE_LABEL[name]}: ${v.title}`, { ask: !!opts.ask });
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
    const id = tx.create(name, v.title, props, bodyFor(name, v.about));
    for (const [rel, list] of this.linkFields(name)) for (const x of rel === "ProjectPerson" || rel === "Attendance" ? this.peopleIn(tx, v[list]) : v[list] || []) tx.attach(rel, id, x, rel === "Attendance" ? { status: "invited" } : {});
    const rule = opts.fromAll && Object.keys(HANGING).find((r2) => this.rules.byId(r2)?.applies(tx.view(), id));
    if (rule) tx.exceptions.push([rule, id]);
    const r = await this.run(tx);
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
  diffLinks(tx, rel, id, was, now, attrs = {}) {
    for (const x of was.filter((x2) => !now.includes(x2))) tx.detach(rel, id, x);
    for (const x of now.filter((x2) => !was.includes(x2))) tx.attach(rel, id, x, attrs);
  },
  // ---------- projects ----------
  async setNextAction(project, task) {
    const tx = new Tx(this, task ? `Next action of ${this.titleOf(project)}: ${this.titleOf(task)}` : `Next action of ${this.titleOf(project)}: worked out`);
    if (task) tx.attach("NextAction", project, task);
    else tx.detach("NextAction", project);
    await this.runOrShow(tx);
  },
  pickNextAction(project) {
    const open = this.tasks().filter((t) => this.containersOf(t).includes(project) && !this.isDone(t));
    const items = [{ label: "(none: worked out from the order)", id: null }, ...this.sortList(open, true).map((t) => ({ label: this.titleOf(t), sub: [this.parentOf(t) ? "\u2191 " + this.titleOf(this.parentOf(t)) : "", this.str(t, "status") || ""].filter(Boolean).join(" \xB7 "), id: t }))];
    new PickModal(this, items, `Next action of ${this.titleOf(project)}`, (it) => this.setNextAction(project, it.id)).open();
  },
  async writeLeftOff(project, text) {
    const tx = new Tx(this, `Where I left off: ${this.titleOf(project)}`);
    tx.set(project, "left_off", text.trim() || void 0);
    tx.set(project, "left_off_on", text.trim() ? today() : void 0);
    await this.runOrShow(tx);
  },
  async saveProjectEdit(id, v, start) {
    const tx = new Tx(this, `Edit project: ${this.titleOf(id)}`, { ask: true });
    if (v.title !== start.title) this.retitleIn(tx, id, v.title);
    if (v.scope !== start.scope) tx.set(id, "scope", v.scope);
    if (v.started !== start.started) tx.set(id, "started", v.started || void 0);
    this.diffLinks(tx, "ProjectInArea", id, start.areas, v.areas);
    this.diffLinks(tx, "ProjectRelatedTo", id, start.relatedAreas, v.relatedAreas);
    this.diffLinks(tx, "ProjectPerson", id, start.people.map((r2) => r2.id), this.peopleIn(tx, v.people));
    const r = await this.run(tx);
    return !!r?.ok;
  },
  async saveSimpleEdit(id, v, start) {
    const name = this.nameOf(id), tx = new Tx(this, `Edit ${TYPE_LABEL[name]}: ${this.titleOf(id)}`, { ask: true });
    if (v.title !== start.title) this.retitleIn(tx, id, v.title);
    const lists = this.linkFields(name);
    for (const k of Object.keys(v)) if (k !== "title" && !lists.some(([, l]) => l === k) && v[k] !== start[k]) tx.setProp(id, k, v[k] === "" ? void 0 : v[k]);
    for (const [rel, l] of lists) {
      if (!(l in v)) continue;
      if (rel === "Attendance") this.diffLinks(tx, rel, id, start[l].map((r2) => r2.id), this.peopleIn(tx, v[l]), { status: "invited" });
      else this.diffLinks(tx, rel, id, start[l], v[l]);
    }
    const r = await this.run(tx);
    return !!r?.ok;
  },
  // ---------- meetings ----------
  // person: an ID, or { name } for "+ New person" (made in the same action)
  async setAttendance(meeting, person, status) {
    const tx = new Tx(this, `${this.titleOf(meeting)}: ${typeof person === "string" ? this.label(person) : person.name} ${status}`);
    person = this.peopleIn(tx, [person])[0];
    if (status === "remove") tx.detach("Attendance", meeting, person);
    else if (tx.linkNotes("Attendance", meeting, person).length) tx.setLinkAttr("Attendance", meeting, person, "status", status);
    else tx.attach("Attendance", meeting, person, { status });
    await this.runOrShow(tx);
  },
  async deleteMeeting(id) {
    const items = this.store.sources("TaskFromMeeting", id), name = this.titleOf(id);
    let choice = "keep";
    if (items.length) {
      choice = await ask(this, `Delete ${name}?`, `It has ${plural(items.length, "action item")}.`, [["keep", "Keep them as tasks", { cta: true }], ["delete", "Delete them too", { warning: true }], ["back", "Back", { cancel: true }]]);
      if (!choice || choice === "back") return;
    }
    const tx = new Tx(this, `Delete meeting: ${name}`);
    for (const t of items) {
      if (choice === "delete") {
        for (const d of [...this.descendants(t), t]) {
          tx.detachAllLinkNotes(d);
          tx.trash(d);
        }
      } else {
        tx.detach("TaskFromMeeting", t, id);
        if (!this.parentOf(t) && !this.store.targets("TaskIn", t).length) for (const h of this.ownParentsOf(id)) this.attachHome(tx, t, h);
      }
    }
    tx.detachAllLinkNotes(id);
    tx.trash(id);
    const r = await this.runOrShow(tx);
    if (!r?.ok) return;
    await this.refreshTrash();
    this.choiceNotice(`Deleted ${name}.`, [["Undo", () => this.undoLast()]], 1e4);
  },
  // ---------- people ----------
  // Archive instead (default) · Delete anyway · Back. Delete anyway: links to them become their plain name
  // (the plugin writes the name, not `<deleted>`: a bare <word> breaks Live Preview), their link notes go with them.
  async deletePerson(id) {
    if (this.isYou(id)) {
      new import_obsidian22.Notice("Not done: You cannot be deleted.");
      return;
    }
    const name = this.titleOf(id);
    const a = await ask(this, `Delete ${name}?`, "Their tasks, meetings and projects keep their other links.", [["archive", "Archive instead", { cta: true }], ["delete", "Delete anyway", { warning: true }], ["back", "Back", { cancel: true }]]);
    if (!a || a === "back") return;
    if (a === "archive") return this.archive(id);
    const tx = new Tx(this, `Delete person: ${name}`);
    const f = this.fileOf(id), re = new RegExp(`\\[\\[${esc(id)}(?:#[^|\\]]*)?(?:\\|[^\\]]*)?\\]\\]`, "g");
    tx.detachAllLinkNotes(id, true);
    for (const [src, targets] of Object.entries(this.app.metadataCache.resolvedLinks)) {
      if (!targets[f.path] || src === f.path) continue;
      const sf = this.app.vault.getAbstractFileByPath(src);
      if (!(sf instanceof import_obsidian22.TFile)) continue;
      if (tx.changes.get(sf.basename)?.kind === "trash") continue;
      tx.maintain(sf.basename).fmFn(sf.basename, (m) => {
        for (const k of Object.keys(m)) {
          const v = m[k];
          if (typeof v === "string") m[k] = v.replace(re, name);
          else if (Array.isArray(v)) m[k] = v.map((x) => typeof x === "string" ? x.replace(re, name) : x);
        }
      });
      tx.maintain(sf.basename).body(sf.basename, (b) => b.replace(re, name));
    }
    tx.trash(id);
    const r = await this.runOrShow(tx);
    if (!r?.ok) return;
    await this.refreshTrash();
    this.choiceNotice(`Deleted ${name}.`, [["Undo", () => this.undoLast()]], 1e4);
  },
  // ---------- containers and the archive (IContainer) ----------
  canOwnMark(id) {
    return this.store.schema.relationships.ArchivedIn.from.types.includes(this.nameOf(id)) && !this.isYou(id);
  },
  // Archive and Restore: one tree dialog with tick boxes (ArchiveDialog); the boxes follow the rule
  archive(id) {
    if (this.archived(id)) {
      new import_obsidian22.Notice(`${this.titleOf(id)} is already archived.`);
      return;
    }
    new ArchiveDialog(this, id, "archive").open();
  },
  restore(id) {
    if (!this.archived(id)) {
      new import_obsidian22.Notice(`${this.titleOf(id)} is not archived.`);
      return;
    }
    new ArchiveDialog(this, id, "restore").open();
  },
  // marks: ids to mark (archive) or unmark (restore), one action, one Undo
  async applyArchive(kind, root, marks) {
    const tx = new Tx(this, `${kind === "archive" ? "Archive" : "Restore"}: ${this.titleOf(root)}${marks.length > 1 ? ` (+${marks.length - 1})` : ""}`);
    for (const x of marks) {
      if (kind === "archive") tx.attach("ArchivedIn", x, "Archive");
      else tx.detach("ArchivedIn", x);
    }
    const r = await this.runOrShow(tx);
    if (r?.ok) this.choiceNotice(kind === "archive" ? `Archived ${this.titleOf(root)}.` : `${this.titleOf(root)} is active again.`, [["Undo", () => this.undoLast()]], 8e3);
    return !!r?.ok;
  },
  // Move contents to… (IContainer): each part's link to this container is replaced by a link to the target when the
  // relationship takes it; its other parents stay; a part already in the target just loses this link. Related links
  // are not moved. Action items that use the meeting's projects follow their meeting.
  moveContentsIn(tx, id, target) {
    const tn = this.nameOf(target), moved = [];
    for (const [rn, r] of Object.entries(this.store.schema.relationships)) {
      if (r.kind !== "Composition" || r.storage.form !== "LinkNote" || !r.to.types.includes(this.nameOf(id))) continue;
      for (const x of this.store.sources(rn, id)) {
        if (!r.to.types.includes(tn)) continue;
        tx.detach(rn, x, id);
        if (this.store.targets(rn, x).includes(target)) continue;
        if (rn === "TaskIn") {
          this.attachHome(tx, x, target, moved.filter((m) => m.rel === "TaskIn").length);
        } else tx.attach(rn, x, target);
        moved.push({ rel: rn, id: x });
      }
    }
    return moved;
  },
  async moveContentsTo(id, target) {
    const tx = new Tx(this, `Move contents of ${this.titleOf(id)} to ${this.titleOf(target)}`);
    this.moveContentsIn(tx, id, target);
    const r = await this.runOrShow(tx);
    if (r?.ok) this.choiceNotice(`Moved the contents of ${this.titleOf(id)} to ${this.titleOf(target)}.`, [["Undo", () => this.undoLast()]], 8e3);
    return !!r?.ok;
  },
  pickContainerFor(id, title, then) {
    new PickModal(this, this.containers(["Project", "Area"]).filter((c) => c !== id).map((c) => ({ label: this.titleOf(c), sub: TYPE_LABEL[this.nameOf(c)], id: c })), title, (it) => then(it.id)).open();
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
      return Object.entries(by).map(([n, k]) => plural(k, n)).join(", ");
    };
    const what = [gone.length && `It holds ${count(gone)} only here.`, keep.length && `${count(keep)} also in other places keep those.`].filter(Boolean).join(" ") || "It is empty.";
    const a = await ask(this, `Delete ${name}?`, what, [["move", "Move its contents to\u2026"], ["archive", "Archive", { cta: true }], ["delete", "Delete everything", { warning: true }], ["back", "Back", { cancel: true }]]);
    if (!a || a === "back") return;
    if (a === "archive") return this.archive(id);
    if (a === "move") {
      return this.pickContainerFor(id, `Move the contents of ${name} to\u2026`, async (target) => {
        const tx2 = new Tx(this, `Delete ${name} (contents moved to ${this.titleOf(target)})`);
        this.moveContentsIn(tx2, id, target);
        await this.finishContainerDelete(tx2, id, true);
      });
    }
    const tx = new Tx(this, `Delete ${name} and everything only in it`);
    for (const x of gone) {
      tx.detachAllLinkNotes(x);
      tx.trash(x);
      if (this.nameOf(x) === "Meeting") {
        for (const t of this.store.sources("TaskFromMeeting", x)) if (!set.has(t)) tx.detach("TaskFromMeeting", t, x);
      }
    }
    await this.finishContainerDelete(tx, id, false);
  },
  async finishContainerDelete(tx, id, moved) {
    const name = this.titleOf(id);
    tx.detachAllLinkNotes(id);
    tx.trash(id);
    const r = await this.runOrShow(tx);
    if (!r?.ok) return;
    await this.refreshTrash();
    this.choiceNotice(`Deleted ${name}${moved ? "; its contents were moved" : ""}.`, [["Undo", () => this.undoLast()]], 1e4);
  },
  // a knowledge item: the note only, never a file or page it points at
  async deleteSimple(id) {
    const name = this.titleOf(id), tx = new Tx(this, `Delete ${TYPE_LABEL[this.nameOf(id)] || "note"}: ${name}`);
    tx.detachAllLinkNotes(id);
    tx.trash(id);
    const r = await this.runOrShow(tx);
    if (!r?.ok) return;
    await this.refreshTrash();
    this.choiceNotice(`Deleted ${name}.`, [["Undo", () => this.undoLast()]], 1e4);
  },
  // one Delete for every type
  async deleteAny(id) {
    const n = this.nameOf(id);
    if (n === "Task") return this.deleteTask(id);
    if (n === "Meeting") return this.deleteMeeting(id);
    if (n === "Person") return this.deletePerson(id);
    if (this.store.schema.implements(n, "IContainer")) return this.deleteContainer(id);
    if (n) return this.deleteSimple(id);
    if (this.pageKeyOf(id)) new import_obsidian22.Notice("Not done: the fixed pages cannot be deleted.");
  },
  // ---------- knowledge (step 8) ----------
  // RelatedTo (step 9): pickRelated is in TaskModel; knowledge "Related to…" (KnowledgeFor)
  pickKnowledgeFor(id) {
    const cur = new Set(this.store.targets("KnowledgeFor", id)), homes = this.ownParentsOf(id);
    new MultiPickModal(this, `${this.titleOf(id)} is related to\u2026`, this.containers(["Project", "Area"]).filter((h) => !homes.includes(h)), cur, async (picked) => {
      const tx = new Tx(this, `Knowledge related to: ${this.titleOf(id)}`);
      for (const h of cur) if (!picked.has(h)) tx.detach("KnowledgeFor", id, h);
      for (const h of picked) if (!cur.has(h)) tx.attach("KnowledgeFor", id, h);
      await this.runOrShow(tx);
    }).open();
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
    const lines = fmPart(await this.app.vault.cachedRead(f)).split("\n"), i = lines.findIndex((l, n) => n > 0 && new RegExp(`^${esc(prop)}\\s*:`).test(l));
    return i >= 0 ? i + 1 : 1;
  },
  // the note in Editing view with the cursor on the line (public: the view's mode in its state, the editor's cursor)
  async openAtLine(id, prop = null) {
    const f = this.fileOf(id);
    if (!f) return;
    const line = await this.propLine(id, prop), leaf = this.app.workspace.getLeaf(false);
    await leaf.openFile(f, { state: { mode: "source" }, active: true });
    const v = leaf.view;
    if (!(v instanceof import_obsidian22.MarkdownView)) return;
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
    const block = fmPart(text) || text.split("\n").slice(0, 15).join("\n");
    await navigator.clipboard.writeText(`Project Notebook: property error in ${f.path}
${errs}

The properties as written:
${block}`);
    new import_obsidian22.Notice("Copied the properties and the error.");
  },
  // a conversion button: the one write allowed over a value that cannot be read, because the person clicked it
  async convertProp(id, prop, value) {
    const tx = new Tx(this, `Convert ${prop}: ${this.titleOf(id)}`, { convert: true });
    tx.setProp(id, prop, value);
    const r = await this.runOrShow(tx);
    if (!r?.ok) return false;
    if (prop === "title") await this.refreshViews(id, typeof value === "string" ? value : null);
    return true;
  },
  // ---------- Undo / Redo (step 4) ----------
  async undoLast() {
    const e = TxRunner.lastUndoable(this);
    if (!e) {
      new import_obsidian22.Notice("Nothing to undo.");
      return false;
    }
    const ok = await TxRunner.undoEntry(this, e, "undo");
    if (ok) new import_obsidian22.Notice(`Undone: ${e.title}`);
    return ok;
  },
  async redoLast() {
    const e = TxRunner.lastRedoable(this);
    if (!e) {
      new import_obsidian22.Notice("Nothing to redo.");
      return false;
    }
    const ok = await TxRunner.undoEntry(this, e, "redo");
    if (ok) new import_obsidian22.Notice(`Redone: ${e.title.replace(/^Undo: /, "")}`);
    return ok;
  },
  async undoEntryById(hid) {
    const e = this.journal.history.find((x) => x.id === hid);
    if (!e) return false;
    const ok = await TxRunner.undoEntry(this, e, e.kind === "undo" ? "redo" : "undo");
    if (ok) new import_obsidian22.Notice(`${e.kind === "undo" ? "Redone" : "Undone"}: ${e.title.replace(/^Undo: /, "")}`);
    return ok;
  }
};

// src/model/objects/TaskModel.ts
var import_obsidian23 = require("obsidian");

// src/model/rules/D.ts
var D = {
  isTask: (v, id) => v.nameOf(id) === "Task",
  done: (v, id) => v.fm(id)?.done === true,
  parent: (v, id) => v.target("SubtaskOf", id),
  // its stored parents: every Composition relationship it is the part of (a subtask's parent task; a top-level task's
  // projects and areas; a project's areas; a meeting's or a knowledge item's projects and areas). Several, none primary
  ownParents(v, id) {
    const n = v.nameOf(id), out = [];
    if (!n) return out;
    for (const [rn, r] of entriesOf(v.schema.relationships)) {
      if (r.kind !== "Composition" || r.storage.form === "ObsidianIndex" || !r.from.types.includes(n)) continue;
      for (const e of v.out(rn, id)) if (e.to && v.exists(e.to) && !out.includes(e.to)) out.push(e.to);
    }
    return out;
  },
  // its parents as the archive and hanging rules read them: the stored ones; an action item with none uses its
  // meeting's (Derive, TaskIn: "a task created from a meeting stores nothing unless its parents are changed")
  parents(v, id) {
    const own = D.ownParents(v, id);
    if (own.length) return own;
    if (v.nameOf(id) === "Task") {
      const m = v.target("TaskFromMeeting", id);
      if (m && v.exists(m)) return D.ownParents(v, m);
    }
    return [];
  },
  // the work containers (projects, areas) it belongs to; a subtask: its top task's
  containers(v, id, seen = /* @__PURE__ */ new Set()) {
    if (!id || seen.has(id)) return [];
    seen.add(id);
    if (v.nameOf(id) === "Task") {
      const p = v.target("SubtaskOf", id);
      if (p) return D.containers(v, p, seen);
    }
    return D.parents(v, id);
  },
  ownMark: (v, id) => v.out("ArchivedIn", id).some((e) => e.to),
  // archived = its own mark, or all of its parents archived
  archived(v, id, seen = /* @__PURE__ */ new Set()) {
    if (!id || seen.has(id)) return false;
    seen.add(id);
    if (D.ownMark(v, id)) return true;
    const ps = D.parents(v, id);
    return ps.length > 0 && ps.every((p) => D.archived(v, p, new Set(seen)));
  },
  owners: (v, id) => v.out("TaskOwner", id).map((e) => e.to).filter((t) => !!t)
};

// src/model/rules/StoreView.ts
var StoreView = class {
  constructor(S) {
    this.S = S;
    this.schema = S.schema;
  }
  exists(id) {
    return this.S.exists(id);
  }
  fm(id) {
    return this.S.fm(id);
  }
  nameOf(id) {
    return this.S.nameOf(id);
  }
  title(id) {
    return titleText(this.S.fm(id)?.title, id);
  }
  hasError(id) {
    return this.S.hasError(id);
  }
  out(rel, id) {
    return this.S.outEdges(rel, id);
  }
  inn(rel, id) {
    return this.S.inEdges(rel, id);
  }
  target(rel, id) {
    return this.S.target(rel, id);
  }
};

// src/model/objects/TaskModel.ts
var TaskModel = {
  // ---------- basics ----------
  sv() {
    return this.store.memo("sv", "", () => new StoreView(this.store));
  },
  exists(id) {
    return this.store.exists(id);
  },
  fm(id) {
    return this.store.fm(id) || {};
  },
  nameOf(id) {
    return this.store.nameOf(id);
  },
  idOf(f) {
    return f instanceof import_obsidian23.TFile ? f.basename : f || null;
  },
  fileOf(id) {
    return this.store.file(id);
  },
  // the title shown everywhere; a note that cannot be found: its title from .trash, else the words of the link
  titleOf(id, text) {
    if (this.store.exists(id)) return titleText(this.store.fm(id)?.title, id);
    return this.trashTitle(id) || text || id;
  },
  label(id) {
    return this.isYou(id) ? "You" : this.titleOf(id);
  },
  // ---------- property values (step 4c): typed readers. A value of the wrong type cannot be read: null, like not set ----------
  // text-like properties (text, date, datetime, link): a string fits, anything else is not set or cannot be read
  str(id, k) {
    const v = this.store.fm(id)?.[k];
    return typeof v === "string" && v !== "" ? v : null;
  },
  num(id, k) {
    const v = this.store.fm(id)?.[k];
    return typeof v === "number" && Number.isFinite(v) ? v : null;
  },
  bad(id, k) {
    return this.store.isBad(id, k);
  },
  // a value as typed, for showing next to its error
  shown(id, k) {
    return shownValue(this.store.fm(id)?.[k]);
  },
  hasError(id) {
    return this.store.hasError(id);
  },
  // whether a task is done can be told (its properties can be read and `done` is true or false)
  doneKnown(id) {
    return !this.store.broken.has(id) && !this.store.isBad(id, "done");
  },
  you() {
    const y = this.settings.you;
    return y && this.store.exists(y) ? y : null;
  },
  isYou(id) {
    return !!id && id === this.settings.you;
  },
  isOurs(id) {
    const n = this.store.nameOf(id);
    return !!n || !!this.pageKeyOf(id);
  },
  pageKeyOf(id) {
    const fm = this.store.fm(id);
    if (!fm) return null;
    if (fm.type === "page" && typeof fm.page === "string" && fm.page) return fm.page;
    if (fm.type === "archive") return "archive";
    return null;
  },
  // the plugin's own pages are views, not objects: their titles are fixed; Knowledge is one
  isViewPage(id) {
    return !!id && PAGES.some((p) => this.page(p.key) === id);
  },
  page(key) {
    const p = PAGES.find((x) => x.key === key);
    const f = p && this.app.vault.getAbstractFileByPath(p.file);
    return f instanceof import_obsidian23.TFile ? f.basename : null;
  },
  linkText(id) {
    return `[[${id}]]`;
  },
  // a reference as the views draw it: { id, text, state: ok | deleted | missing }
  ref(e) {
    if (!e) return null;
    if (e.to && this.store.exists(e.to)) return { id: e.to, text: this.label(e.to), state: "ok" };
    if (e.to && this.trash.has(e.to)) return { id: e.to, text: `${this.trashTitle(e.to) || e.text}`, state: "deleted" };
    return { id: e.to, text: e.text || e.to || "?", state: "missing" };
  },
  // ---------- tasks ----------
  tasks() {
    return this.store.memo("tasks", "", () => this.store.ofName("Task"));
  },
  isTask(id) {
    return this.store.nameOf(id) === "Task";
  },
  isDone(id) {
    return this.store.fm(id)?.done === true;
  },
  // the projects and areas it belongs to (several, none primary; a subtask: its top task's; an action item with none
  // of its own: its meeting's)
  containersOf(id) {
    return [...this.store.memo("cont", id, () => D.containers(this.sv(), id))];
  },
  parentsOf(id) {
    return [...this.store.memo("parents", id, () => D.parents(this.sv(), id))];
  },
  ownParentsOf(id) {
    return [...this.store.memo("ownParents", id, () => D.ownParents(this.sv(), id))];
  },
  archived(id) {
    return this.store.memo("arch", id, () => D.archived(this.sv(), id));
  },
  ownMark(id) {
    return D.ownMark(this.sv(), id);
  },
  // what a list shows from where you are: things in the page's own state
  sameState(id, pageArch) {
    return this.archived(id) === !!pageArch;
  },
  // parts: every object whose parents include this one (the archive and delete trees)
  partsOf(id) {
    return [...this.store.memo("partsIndex", "", () => {
      const m = /* @__PURE__ */ new Map();
      for (const [x] of this.store.files) {
        if (!this.nameOf(x)) continue;
        for (const p of this.parentsOf(x)) {
          if (!m.has(p)) m.set(p, []);
          m.get(p).push(x);
        }
      }
      return m;
    }).get(id) || []];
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
  // a task's place in a list: a subtask's `order` is on the task; a top-level task's is on its link to that project
  // or area (one per parent, TaskIn). An action item with no link of its own has no place (it sorts last)
  orderIn(t, owner) {
    if (!owner || this.isTask(owner)) return this.num(t, "order") ?? NaN;
    const e = this.store.outEdges("TaskIn", t).find((x) => x.to === owner);
    return e && typeof e.attrs?.order === "number" ? e.attrs.order : NaN;
  },
  hasOwnLink(t, owner) {
    return !owner || this.isTask(owner) || this.store.outEdges("TaskIn", t).some((x) => x.to === owner);
  },
  setOrderIn(tx, t, owner, n) {
    if (this.isTask(owner)) tx.set(t, "order", n);
    else if (tx.linkNotes("TaskIn", t, owner).length) tx.setLinkAttr("TaskIn", t, owner, "order", n);
  },
  sortList(ids, ordered, owner) {
    const c = (id) => textKey(this.store.fm(id)?.created) || LAST, o = (id) => {
      const n = this.orderIn(id, owner);
      return Number.isFinite(n) && n > 0 ? n : 1e9;
    };
    return [...ids].sort((a, b) => ordered ? o(a) - o(b) || c(a).localeCompare(c(b)) : c(a).localeCompare(c(b)));
  },
  isOrdered(id) {
    return this.store.fm(id)?.ordered === true;
  },
  children(id) {
    return [...this.store.memo("kids", id, () => this.sortList(this.store.sources("SubtaskOf", id).filter((k) => this.isTask(k)), this.isOrdered(id), id))];
  },
  descendants(id) {
    return [...this.store.memo("desc", id, () => {
      const out = [], seen = /* @__PURE__ */ new Set([id]), q = [id];
      while (q.length) {
        const x = q.shift();
        for (const k of this.store.sources("SubtaskOf", x)) {
          if (seen.has(k)) continue;
          seen.add(k);
          out.push(k);
          q.push(k);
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
      out.push({ n: l.indexOf(id) + 1, of: l.length, owner: o });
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
      const st = this.store.fm(id)?.status;
      if (blocked && st && st !== "cancelled") blocked = false;
      return [blocked ? "blocked by" : "waiting on", names.join(", ")];
    });
  },
  // work views count work projects only: a task whose home is a personal project stays on that project's page
  isWork(id) {
    const hs = this.containersOf(id);
    return !hs.length || hs.some((h) => this.isWorkProject(h));
  },
  inList(id, list, host) {
    const y = this.you();
    switch (list) {
      case "mine":
        return this.ownedByYou(id) && this.isWork(id);
      case "waiting":
        return !this.ownedByYou(id) && !!y && this.notifyOf(id).includes(y) && this.isWork(id);
      case "waitingOnMe":
        return this.ownedByYou(id) && this.notifyOf(id).some((p) => p !== y) && this.isWork(id);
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
  // Next action: the picked task if there is one; else the rule over the top-level tasks in
  // order: done, cancelled, waiting and blocked tasks are skipped with everything under them; the first remaining task
  // gives its first remaining subtask found the same way, at any depth, else itself.
  nextAction(project) {
    return this.store.memo("nextAction", project, () => {
      const picked = this.store.target("NextAction", project);
      if (picked && !this.isDone(picked)) return { id: picked, picked: true };
      const skip = (t) => this.isDone(t) || !this.doneKnown(t) || this.bad(t, "status") || ["waiting", "blocked"].includes(this.str(t, "status") || "") || !!this.waitLabel(t);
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
  // ---------- running transactions ----------
  async run(tx) {
    return TxRunner.run(this, tx);
  },
  // run, and show a refusal as a notice (actions not started from a form)
  async runOrShow(tx) {
    try {
      return await this.run(tx);
    } catch (e) {
      if (e instanceof Refused) {
        new import_obsidian23.Notice(`Not done: ${e.problems.map((p) => p.message).join(" ")}`, 1e4);
        this.note("refused", e.problems);
        return null;
      }
      if (!e.rolledBack) {
        console.error(e);
        new import_obsidian23.Notice(`Not done: ${e.message}`);
      }
      return null;
    }
  },
  // ---------- done, status, order ----------
  stampDone(tx, id, done, cancel) {
    tx.set(id, "done", done);
    if (done) {
      if (!this.store.fm(id)?.done_date) tx.set(id, "done_date", today());
      if (cancel) tx.set(id, "status", "cancelled");
      else if (this.store.fm(id)?.status) tx.set(id, "status", void 0);
    } else {
      tx.set(id, "done_date", void 0);
      if (this.store.fm(id)?.status === "cancelled") tx.set(id, "status", void 0);
    }
  },
  // tick or cancel with open subtasks asks first; reopening under a finished parent asks first
  async requestDone(id, done, cancel = false, tx = null) {
    const own = !tx;
    tx = tx || new Tx(this, `${done ? cancel ? "Cancel" : "Done" : "Reopen"}: ${this.titleOf(id)}`);
    const p = this.parentOf(id);
    if (done) {
      const open = this.descendants(id).filter((d) => !this.isDone(d));
      if (open.length) {
        const nested = open.filter((d) => this.parentOf(d) !== id).length;
        const choice = await ask(this, `${cancel ? "Cancel" : "Close"} ${this.titleOf(id)}?`, `It has ${plural(open.length, "open subtask")}${nested ? ` (${nested} nested)` : ""}.`, cancel ? [["cancel", "Cancel them too", { cta: true }], ["done", "Mark them done"], ["leave", "Leave them open"], ["back", "Back", { cancel: true }]] : [["done", "Done too", { cta: true }], ["cancel", "Cancel them"], ["leave", "Leave them open"], ["back", "Back", { cancel: true }]]);
        if (!choice || choice === "back") return false;
        if (choice === "done") for (const d of open) this.stampDone(tx, d, true, false);
        if (choice === "cancel") for (const d of open) this.stampDone(tx, d, true, true);
      }
    } else if (p && this.isDone(p)) {
      const choice = await ask(this, `Reopen ${this.titleOf(id)}?`, `It is part of ${this.titleOf(p)}, which is done.`, [["reopen", `Reopen ${this.titleOf(p)}`, { cta: true }], ["keep", `Keep ${this.titleOf(p)} done`], ["back", "Back", { cancel: true }]]);
      if (!choice || choice === "back") return false;
      if (choice === "reopen") this.stampDone(tx, p, false, false);
    }
    this.stampDone(tx, id, done, cancel);
    if (!own) return true;
    const r = await this.runOrShow(tx);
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
    const tx = new Tx(this, `Status: ${this.titleOf(id)} \u2192 ${s && s !== "\u2014" ? s : "none"}`);
    if (this.isDone(id)) {
      const ok = await this.requestDone(id, false, false, tx);
      if (!ok) return false;
    }
    tx.set(id, "status", !s || s === "\u2014" ? void 0 : s);
    return !!(await this.runOrShow(tx))?.ok;
  },
  // In order on / off, on a task (its subtasks) or a project or area (its top-level tasks)
  async setOrdered(owner, on) {
    const list = this.isTask(owner) ? this.children(owner) : this.topTasksOf(owner);
    const tx = new Tx(this, `In order ${on ? "on" : "off"}: ${this.titleOf(owner)}`);
    tx.set(owner, "ordered", on ? true : void 0);
    list.forEach((k, i) => this.setOrderIn(tx, k, owner, on ? i + 1 : void 0));
    const r = await this.runOrShow(tx);
    if (r?.ok && !on) this.choiceNotice(`In order is off: ${plural(list.length, "number")} removed.`, [["Undo", () => this.undoLast()]], 8e3);
  },
  // numbers a list 1…n in the owner (tasks with no link of their own to it are skipped)
  renumberIn(tx, list, owner) {
    let n = 0;
    for (const k of list) {
      if (!this.hasOwnLink(k, owner) && !tx.linkNotes("TaskIn", k, owner).length) continue;
      n++;
      if (this.orderIn(k, owner) !== n || tx.changes.get(k)) this.setOrderIn(tx, k, owner, n);
    }
  },
  nextOrderIn(owner) {
    if (!owner || !this.isOrdered(owner)) return null;
    const list = this.isTask(owner) ? this.children(owner) : this.topTasksOf(owner);
    return Math.max(list.length, ...list.map((x) => this.orderIn(x, owner) || 0)) + 1;
  },
  // a new link to a project or area, numbered last when it is in order
  attachHome(tx, t, h, extra = 0) {
    const o = this.nextOrderIn(h);
    tx.attach("TaskIn", t, h, o ? { order: o + extra } : {});
  },
  async moveInOrder(id, delta, via) {
    const { owner, list } = this.siblingsOf(id, via);
    if (!owner || !this.isOrdered(owner)) return;
    const i = list.indexOf(id), j = i + delta;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    const tx = new Tx(this, `Reorder: ${this.titleOf(id)}`);
    this.renumberIn(tx, list, owner);
    await this.runOrShow(tx);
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
    const tx = new Tx(this, `New ${parent ? "subtask" : "task"}: ${v.title}`, { ask: !!opts.ask });
    const st = v.status || "open", done = st === "done" || st === "cancelled";
    const id = tx.create(
      "Task",
      v.title,
      { kind: v.kind || "task", done, done_date: done ? today() : void 0, status: st !== "open" && st !== "done" ? st : void 0, due: v.due, target: v.target, priority: v.priority, branch: v.branch, ordered: true },
      `\`\`\`pn-view
\`\`\`

## What's needed
${v.needed ? v.needed.trim() + "\n" : ""}
## Log

## Notes
`
    );
    if (v.reopenParent) this.stampDone(tx, parent, false, false);
    if (parent) {
      tx.attach("SubtaskOf", id, parent);
      const o = this.nextOrderIn(parent);
      if (o) tx.set(id, "order", o);
    } else for (const h of v.homes || []) this.attachHome(tx, id, h);
    if (v.meeting) tx.attach("TaskFromMeeting", id, v.meeting);
    for (const p of this.peopleIn(tx, v.owners)) tx.attach("TaskOwner", id, p);
    for (const p of this.peopleIn(tx, v.notify)) tx.attach("NotifyWhenDone", id, p);
    for (const h of v.related || []) tx.attach("RelatedTo", id, h);
    const r = await this.run(tx);
    if (!r?.ok) return null;
    this.note("created", { id, title: v.title, kind: v.kind || "task" });
    return id;
  },
  // people picked in a form: ids, or { name } for "+ New person" (made on save, in the same transaction)
  peopleIn(tx, list) {
    return (list || []).map((r) => typeof r === "string" ? r : r?.id ? r.id : r?.name ? r.madeId || (r.madeId = tx.create("Person", r.name, {}, PERSON_BODY)) : null).filter(Boolean);
  },
  // no notice when a list on the page you are on shows the new note; otherwise "<Type> created: X · Open"
  afterCreate(id) {
    if (!id) return;
    this.bump();
    setTimeout(() => {
      const leaf = this.app.workspace.getMostRecentLeaf();
      const shown = [...this.live].some((c) => c.wouldShow && c.root?.isConnected && leaf?.view?.containerEl?.contains(c.root) && c.wouldShow(id));
      this.note("after-create", { id, shown });
      if (!shown) this.choiceNotice(`${cap(TYPE_LABEL[this.nameOf(id)] || "note")} created: ${this.titleOf(id)}`, [["Open", () => this.openId(id)]], 8e3);
    }, 150);
  },
  // ---------- edit (rule 7: the form writes only the fields that were changed) ----------
  async saveTaskEdit(id, v, start) {
    const changed = (k) => JSON.stringify(v[k]) !== JSON.stringify(start[k]);
    const tx = new Tx(this, `Edit task: ${this.titleOf(id)}`, { ask: true });
    if (changed("title")) this.retitleIn(tx, id, v.title);
    if (changed("status")) {
      const fm = this.store.fm(id) || {}, wasDone = fm.done === true, nowDone = v.status === "done" || v.status === "cancelled";
      if (nowDone !== wasDone || v.status === "cancelled" !== (fm.status === "cancelled")) {
        const ok = await this.requestDone(id, nowDone, v.status === "cancelled", tx);
        if (!ok) return false;
      }
      if (!nowDone) tx.set(id, "status", v.status === "open" ? void 0 : v.status);
    }
    for (const k of ["due", "target", "priority", "branch"]) if (changed(k)) tx.set(id, k, v[k] || void 0);
    if (changed("homes") && !this.parentOf(id)) {
      const was = start.homes, now = v.homes;
      for (const h of was.filter((x) => !now.includes(x))) {
        tx.detach("TaskIn", id, h);
        if (this.isOrdered(h)) this.renumberIn(tx, this.topTasksOf(h).filter((x) => x !== id), h);
      }
      for (const h of now.filter((x) => !was.includes(x))) this.attachHome(tx, id, h);
    }
    if (changed("meeting")) {
      const old = this.store.target("TaskFromMeeting", id);
      if (old) tx.detach("TaskFromMeeting", id, old);
      if (v.meeting) tx.attach("TaskFromMeeting", id, v.meeting);
    }
    const diff = (key, rel) => {
      if (!changed(key)) return { added: [], removed: [] };
      const now = this.peopleIn(tx, v[key]), was = start[key].map((r2) => r2.id).filter(Boolean);
      const removed = was.filter((x) => !now.includes(x)), added = now.filter((x) => !was.includes(x));
      for (const x of removed) tx.detach(rel, id, x);
      for (const x of added) tx.attach(rel, id, x);
      return { added, removed };
    };
    const od = diff("owners", "TaskOwner");
    diff("notify", "NotifyWhenDone");
    if (changed("related")) {
      const now = v.related, was = start.related;
      for (const x of was.filter((x2) => !now.includes(x2))) tx.detach("RelatedTo", id, x);
      for (const x of now.filter((x2) => !was.includes(x2))) tx.attach("RelatedTo", id, x);
    }
    for (const gone of od.removed) {
      const subs = this.descendants(id).filter((d) => this.ownersOf(d).includes(gone));
      if (!subs.length) continue;
      const to = od.added.length === 1 ? od.added[0] : null;
      const name = this.label(gone), toName = to ? tx.changes.get(to)?.kind === "create" ? tx.titleOf(to) : this.label(to) : null;
      const a = await ask(this, `Also change the owner on its ${plural(subs.length, "subtask")} that had ${name}?`, subs.map((s) => this.titleOf(s)).join(" \xB7 "), [...to ? [["change", `Change them to ${toName}`, { cta: true }]] : [], ["leave", "Leave them"], ["back", "Back", { cancel: true }]]);
      if (!a || a === "back") return false;
      if (a === "change") for (const s of subs) {
        tx.detach("TaskOwner", s, gone);
        tx.attach("TaskOwner", s, to);
      }
    }
    const r = await this.run(tx);
    return !!r?.ok;
  },
  // ---------- move ----------
  // Move under… (the picker leaves out the task and its descendants); null = top level in the projects and areas it
  // was in (the old parent's parents are written)
  async moveUnder(id, newParent) {
    if (newParent && (newParent === id || this.descendants(id).includes(newParent))) {
      new import_obsidian23.Notice("Not done: that would make a loop. Circular relationships are not allowed.");
      return;
    }
    const tx = new Tx(this, newParent ? `Move ${this.titleOf(id)} under ${this.titleOf(newParent)}` : `Move ${this.titleOf(id)} to the top level`);
    const oldHomes = this.containersOf(id), oldParent = this.parentOf(id), own = this.store.targets("TaskIn", id);
    if (oldParent) {
      tx.detach("SubtaskOf", id, oldParent);
      if (this.isOrdered(oldParent)) this.renumberIn(tx, this.children(oldParent).filter((x) => x !== id), oldParent);
    }
    for (const h of own) {
      tx.detach("TaskIn", id, h);
      if (this.isOrdered(h)) this.renumberIn(tx, this.topTasksOf(h).filter((x) => x !== id), h);
    }
    if (newParent) {
      tx.attach("SubtaskOf", id, newParent);
      const o = this.nextOrderIn(newParent);
      tx.set(id, "order", o || void 0);
    } else {
      tx.set(id, "order", void 0);
      for (const h of oldHomes) this.attachHome(tx, id, h);
    }
    const r = await this.runOrShow(tx);
    if (r?.ok) new import_obsidian23.Notice(newParent ? `Moved under ${this.titleOf(newParent)}` : `${this.titleOf(id)} is now a top-level task${oldHomes.length ? ` in ${oldHomes.map((h) => this.titleOf(h)).join(", ")}` : ""}`);
  },
  // (the default is set in the body: TypeScript cannot type `this` in a mixed-in method's default parameter)
  pickParent(id, showDone) {
    if (showDone === void 0) showDone = this.isDone(id);
    const banned = /* @__PURE__ */ new Set([id, ...this.descendants(id)]);
    const items = [{ label: "(top level: no parent)", id: null }, ...this.tasks().filter((t) => !banned.has(t) && !this.archived(t) && (showDone || !this.isDone(t))).map((t) => ({ label: this.titleOf(t) + (this.isDone(t) ? " \u2713" : ""), sub: this.containersOf(t).map((h) => this.titleOf(h)).join(", ") || "no project or area", id: t }))];
    if (!showDone) items.push({ label: "Show finished tasks too", sub: "Finished tasks are hidden here", showDone: true });
    new PickModal(this, items, "Move under which task?", (it) => {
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
    const tx = new Tx(this, `Delete task: ${name}${choice === "trash" ? ` and ${plural(desc.length, "subtask")}` : ""}`);
    const up = this.parentOf(id), homes = this.containersOf(id);
    const owners = up ? [up] : homes.filter((h) => this.hasOwnLink(id, h));
    const victims = choice === "trash" ? [...desc, id] : [id];
    if (choice === "up") for (const k of kids) {
      tx.detach("SubtaskOf", k, id);
      if (up) tx.attach("SubtaskOf", k, up);
      else {
        tx.set(k, "order", void 0);
        for (const h of homes) tx.attach("TaskIn", k, h);
      }
    }
    for (const v of victims) {
      tx.detachAllLinkNotes(v);
      tx.trash(v);
    }
    for (const o of owners) {
      if (!this.isOrdered(o)) continue;
      const l = up ? this.children(up) : this.topTasksOf(o), i = l.indexOf(id);
      this.renumberIn(tx, [...l.slice(0, i), ...choice === "up" ? kids : [], ...l.slice(i + 1)].filter((x) => !victims.includes(x)), o);
    }
    if (choice === "up" && up && !this.isOrdered(up)) for (const k of kids) tx.set(k, "order", void 0);
    const r = await this.runOrShow(tx);
    if (!r?.ok) return;
    await this.refreshTrash();
    this.choiceNotice(`Deleted ${name}${choice === "trash" ? ` and ${plural(desc.length, "subtask")}` : choice === "up" ? `; ${plural(kids.length, "subtask")} moved up` : ""}.`, [["Undo", () => this.undoLast()]], 1e4);
  },
  // ---------- progress notes: a list item under ## Log, newest first ----------
  async addEntry(id, dateStr, type, text) {
    const added = today(), lines = text.trim().split("\n").map((s) => s.trim()).filter(Boolean);
    const entry = [`- ${dateStr} \xB7 ${type}: ${lines[0]}${dateStr !== added ? ` (added ${added})` : ""}`, ...lines.slice(1).map((s) => "  " + s)];
    const tx = new Tx(this, `Progress note: ${this.titleOf(id)}`);
    tx.body(id, (b) => insertUnder(b, "Log", entry, dateStr));
    await this.runOrShow(tx);
  },
  // Related to… (RelatedTo, link notes): work related to projects and areas other than its parents
  pickRelated(id) {
    const homes = this.containersOf(id), cur = new Set(this.store.targets("RelatedTo", id));
    new MultiPickModal(this, `${this.titleOf(id)} is related to\u2026`, this.containers(["Project", "Area"]).filter((h) => !homes.includes(h)), cur, async (picked) => {
      const tx = new Tx(this, `Related to: ${this.titleOf(id)}`);
      for (const h of cur) if (!picked.has(h)) tx.detach("RelatedTo", id, h);
      for (const h of picked) if (!cur.has(h)) tx.attach("RelatedTo", id, h);
      await this.runOrShow(tx);
    }).open();
  }
};
function insertUnder(body, heading, entry, dateStr) {
  const ls = body.split("\n");
  let s = ls.findIndex((l) => new RegExp(`^##\\s+${esc(heading)}\\s*$`).test(l));
  if (s < 0) {
    while (ls.length && ls[ls.length - 1].trim() === "") ls.pop();
    ls.push("", `## ${heading}`, "");
    s = ls.length - 2;
  }
  let e = ls.findIndex((l, i) => i > s && /^##?\s/.test(l));
  if (e < 0) e = ls.length;
  let at = -1, last = -1;
  for (let i = s + 1; i < e; i++) {
    const m = ls[i].match(/^- (\d{4}-\d{2}-\d{2})\b/);
    if (!m) continue;
    last = i;
    if (at < 0 && dateStr && m[1] <= dateStr) at = i;
  }
  if (at < 0) {
    if (last >= 0) {
      at = last + 1;
      while (at < e && /^\s{2,}\S/.test(ls[at])) at++;
    } else {
      at = s + 1;
      if (ls[at] === "") at++;
      else ls.splice(at++, 0, "");
    }
  }
  ls.splice(at, 0, ...entry);
  return ls.join("\n");
}

// src/model/rules/Rule.ts
var Rule = class {
  constructor(id, def) {
    this.id = id;
    this.type = def.type;
    this.def = def;
  }
};
var Constraint = class extends Rule {
  // checked on what the transaction changes; returns problems [{ id, message }]
  check(v, tx, ctx) {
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

// src/model/rules/constraints.ts
var CONSTRAINTS = {
  "C-has-title": class extends Constraint {
    check(v, tx, ctx) {
      return ctx.objects.filter((id) => v.exists(id) && v.nameOf(id) && !tx.S.broken.has(id) && !(typeof v.fm(id)?.title === "string" ? v.fm(id).title.trim() : !isBlank(v.fm(id)?.title))).map((id) => ({ id, message: `A title is needed (${TYPE_LABEL[v.nameOf(id) ?? ""] || "note"} ${id}).` }));
    }
  },
  "C-unique-id": class extends Constraint {
    check(v, tx) {
      return [...tx.changes.values()].filter((c) => c.kind === "create" && (tx.S.exists(c.id) || tx.S.dupIds.has(c.id))).map((c) => ({ id: c.id, message: `Two notes have the ID ${c.id}.` }));
    }
  },
  "C-target-type": class extends Constraint {
    check(v, tx, ctx) {
      const out = [];
      for (const e of ctx.newEdges) {
        const r = v.schema.relationships[e.rel];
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
  },
  "C-link-ends-exist": class extends Constraint {
    check(v, tx, ctx) {
      return ctx.newEdges.filter((e) => !!e.via && (!v.exists(e.from) || !e.to || !v.exists(e.to))).map((e) => ({ id: e.via, missing: !v.exists(e.from) ? e.from : e.to || "text:" + e.text, message: `A ${e.rel} link points at ${!v.exists(e.from) ? v.title(e.from) : e.to ? v.title(e.to) : e.text}, which cannot be found.` }));
    }
  },
  "C-how-many": class extends Constraint {
    check(v, tx, ctx) {
      const out = [];
      for (const e of ctx.newEdges) {
        const r = v.schema.relationships[e.rel];
        if (r.how_many === "OneToOne" && e.to && v.inn(e.rel, e.to).length > 1) out.push({ id: e.from, message: `${v.title(e.to)} is already ${e.rel === "NextAction" ? "the next action of another project" : "linked once"}.` });
      }
      for (const id of ctx.objects) {
        const n = v.nameOf(id);
        for (const [rn, r] of entriesOf(v.schema.relationships)) if (r.storage.form === "LinkNote" && r.from.many !== "0..n" && !!n && r.from.types.includes(n) && v.out(rn, id).length > 1) out.push({ id, message: `${v.title(id)} has more than one ${r.from.name}.` });
      }
      return out;
    }
  },
  "C-composition-one-whole": class extends Constraint {
    // a part's parents come from one Composition relationship at a time (several parents through it are fine)
    check(v, tx, ctx) {
      const out = [];
      for (const id of ctx.objects) {
        if (!v.exists(id)) continue;
        const n = v.nameOf(id);
        const wholes = entriesOf(v.schema.relationships).filter(([rn, r]) => r.kind === "Composition" && r.storage.form !== "ObsidianIndex" && !!n && r.from.types.includes(n) && v.out(rn, id).length);
        if (wholes.length > 1) out.push({ id, message: wholes.some(([rn]) => rn === "SubtaskOf") ? `${v.title(id)} is a subtask and also has its own project or area.` : `${v.title(id)} is part of two kinds of whole.` });
      }
      return out;
    }
  },
  "C-subtask-no-home": class extends Constraint {
    check() {
      return [];
    }
  },
  // the exclusive pair is enforced by C-composition-one-whole (same message)
  "C-no-cycles": class extends Constraint {
    check(v, tx, ctx) {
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
  },
  "C-subtask-one-owner": class extends Constraint {
    check(v, tx, ctx) {
      return ctx.objects.filter((id) => v.exists(id) && v.nameOf(id) === "Task" && v.target("SubtaskOf", id) && v.out("TaskOwner", id).length > 1).map((id) => ({ id, message: `A subtask can have one owner (${v.title(id)}).` }));
    }
  },
  "C-you-not-deleted": class extends Constraint {
    check(v, tx) {
      const y = tx.P.settings.you;
      return y && tx.changes.get(y)?.kind === "trash" ? [{ id: y, message: "You cannot be deleted." }] : [];
    }
  },
  // Archived things are read-only for our actions: their own content (title, properties, body) cannot change. Links
  // are free, whichever side they are stored on: link notes, relationship pointers and their link attributes, the
  // archive mark itself, and link words rewritten after a title change (maintenance). Obsidian's own editor is not
  // blocked (the user, 5 Dec 2026). Deleting is not a content change.
  "C-archived-read-only": class extends Constraint {
    check(v, tx) {
      const out = [], S = tx.S, base = new StoreView(S);
      for (const c of tx.changes.values()) {
        if (c.link || c.kind !== "modify" || c.maintenance) continue;
        const n = S.nameOf(c.id);
        if (!n || !D.archived(base, c.id)) continue;
        const free = /* @__PURE__ */ new Set();
        for (const r of S.schema.pointersOf.get(n) || []) {
          free.add(r.storage.property);
          for (const la of r.link_attributes) free.add(la.name);
        }
        const before = S.fm(c.id) || {}, after = tx.post(c.id) || {};
        const content = [.../* @__PURE__ */ new Set([...Object.keys(before), ...Object.keys(after)])].some((k) => !free.has(k) && JSON.stringify(before[k]) !== JSON.stringify(after[k]));
        if (content || c.bodyOps.length) out.push({ id: c.id, message: `${v.title(c.id)} is archived. Restore it to change it.` });
      }
      return out;
    }
  },
  "C-next-action-in-project": class extends Constraint {
    check(v, tx) {
      const out = [];
      for (const e of tx.S.allEdges("NextAction").concat(tx.view().added.get("NextAction") || [])) {
        if (!v.exists(e.from) || !e.to) continue;
        const t = v.target("NextAction", e.from);
        if (t !== e.to) continue;
        if (!v.exists(t) || D.done(v, t) || !D.containers(v, t).includes(e.from)) out.push({ id: e.from, message: `${v.title(t)} is not an open task in ${v.title(e.from)}, so it cannot be its next action.` });
      }
      return out;
    }
  },
  "C-meeting-record-locked": class extends Constraint {
    check(v, tx, ctx) {
      const out = [], bad = (m) => tx.S.broken.has(m) || !typeFits("date", v.fm(m)?.date), locked = (m) => {
        if (bad(m)) return true;
        const d = v.fm(m)?.date;
        return typeof d === "string" && d > today();
      };
      const msg = (m) => bad(m) ? `${v.title(m)} has a property error in its date, so whether its record is open cannot be told. Fix the date first (Warnings, Property errors).` : `${v.title(m)} is on ${moment(String(v.fm(m)?.date)).format("ddd D MMM YYYY")}: its record opens on the day. Held early? Change its date.`;
      for (const e of ctx.newEdges) {
        if (e.rel === "TaskFromMeeting" && e.to && locked(e.to)) out.push({ id: e.to, message: msg(e.to) });
        if (e.rel === "Attendance" && locked(e.from) && ["absent", "extra"].includes(String(e.attrs?.status))) out.push({ id: e.from, message: msg(e.from) });
      }
      for (const c of tx.changes.values()) if (c.link && c.kind === "modify") {
        const fm = v.fm(c.id);
        if (fm?.rel === "Attendance" && ["absent", "extra"].includes(String(fm.status))) {
          const m = tx.S.resolve(fm.from)?.to;
          if (m && locked(m)) out.push({ id: m, message: msg(m) });
        }
      }
      return out;
    }
  },
  // a property holds its schema type (step 4c). Our own actions are checked on what they write; a note whose
  // properties cannot be read is never changed, and a value that cannot be read is never written over, except by a
  // conversion button (opts.convert). Notes edited outside the plugin are shown live (Rules.propertyErrors)
  "C-property-type": class extends Constraint {
    check(v, tx) {
      const out = [], S = tx.S, said = (k, val, t) => `\`${k}\` would be written as ${readAs(val)}, but it must be ${EXPECTED[t] || t}.`;
      for (const c of tx.changes.values()) {
        if (c.kind === "create") {
          for (const [k, t] of S.propTypesFor(c.fm, S.schema.nameOfType(c.fm.type))) if (!typeFits(t, c.fm[k])) out.push({ id: c.id, message: `${v.title(c.id)}: ${said(k, c.fm[k], t)}` });
          continue;
        }
        if (S.broken.has(c.id)) {
          const b = S.broken.get(c.id);
          out.push({ id: c.id, message: `${v.title(c.id)} has a property error: its properties can't be read${b.line ? ` (line ${b.line})` : ""}, so it can't be changed. Fix it first (Warnings, Property errors).` });
          continue;
        }
        if (c.kind !== "modify") continue;
        const pre = S.fm(c.id) || {}, post = tx.post(c.id) || {};
        for (const [k, t] of S.propTypes(c.id)) {
          if (JSON.stringify(pre[k]) === JSON.stringify(post[k])) continue;
          if (!typeFits(t, pre[k]) && !tx.opts.convert) out.push({ id: c.id, message: `${v.title(c.id)} has a property error: \`${k}\` was read as ${readAs(pre[k])} (${shownValue(pre[k])}), so it is not changed. Fix it first (Warnings, Property errors).` });
          else if (!typeFits(t, post[k])) out.push({ id: c.id, message: `${v.title(c.id)}: ${said(k, post[k], t)}` });
        }
      }
      return out;
    }
  },
  // schema checks: the generator refuses a schema that breaks them, so nothing is left to check at run time
  "C-area-top-level": class extends Constraint {
  },
  "C-project-not-in-project": class extends Constraint {
  },
  "C-one-type-per-property": class extends Constraint {
  }
};

// src/model/rules/expectations.ts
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
    return !D.parents(v, id).length;
  }
  aboutToBreak(v, ids) {
    return ids.length === 1 ? `${v.title(ids[0])} will have no ${what}. It will be listed in Warnings.` : `${ids.length} items will have no ${what}. They will be listed in Warnings.`;
  }
};
var isType = (n) => (v, id) => v.nameOf(id) === n;
var EXPECTATIONS = {
  "E-task-has-home": hangingRule("Tasks with no project or area", (v, id) => v.nameOf(id) === "Task" && !v.target("SubtaskOf", id), "project or area"),
  "E-project-in-area": hangingRule("Projects with no area", (v, id) => v.schema.implements(v.nameOf(id), "IProject"), "area"),
  "E-knowledge-has-home": hangingRule("Knowledge with no project or area", (v, id) => v.schema.implements(v.nameOf(id), "IKnowledge"), "project or area"),
  "E-meeting-has-home": hangingRule("Meetings with no project or area", isType("Meeting"), "project or area"),
  "E-series-has-home": hangingRule("Series with no project or area", isType("RecurringMeeting"), "project or area"),
  "E-issue-has-home": hangingRule("Issues with no project or area", isType("Issue"), "project or area"),
  "E-requirement-has-home": hangingRule("Requirements with no project or area", isType("Requirement"), "project or area"),
  "E-task-has-owner": class extends Expectation {
    constructor() {
      super(...arguments);
      this.label = "Tasks with no owner";
    }
    applies(v, id) {
      return v.nameOf(id) === "Task" && !D.done(v, id);
    }
    fails(v, id) {
      return !D.owners(v, id).length;
    }
    aboutToBreak(v, ids) {
      return ids.length === 1 ? `${v.title(ids[0])} has no owner. It will be listed under "Tasks with no owner".` : `${ids.length} tasks will have no owner. They will be listed under "Tasks with no owner".`;
    }
  },
  "E-unique-title": class extends Expectation {
    constructor() {
      super(...arguments);
      this.label = "Repeated titles";
      // the forms' "same title" warning is this event; saving = Continue
      this.askInForms = true;
    }
    applies(v, id) {
      const n = v.nameOf(id);
      return !!n && (this.def.objects || []).includes(n);
    }
    fails(v, id) {
      const t = v.fm(id)?.title;
      return typeof t === "string" && (this.P.titleGroups().get(`${v.nameOf(id)}|${norm(t)}`) || []).length > 1;
    }
    aboutToBreak() {
      return "";
    }
  }
};

// src/model/rules/Rules.ts
var Rules = class {
  // rule ID -> object IDs
  constructor(P, schema) {
    this.list = [];
    this.exceptions = {};
    this.P = P;
    for (const [id, def] of entriesOf(schema.rules)) {
      const C = (def.type === "Constraint" ? CONSTRAINTS : EXPECTATIONS)[id];
      if (!C) {
        console.warn("PN: no code for rule", id);
        continue;
      }
      const r = new C(id, def);
      r.P = P;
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
    if (HANGING[id] && this.P.settings.hangingOff) return true;
    return (this.P.settings.muted || []).includes(id);
  }
  // ---------- exceptions (.project-notebook/exceptions.json) ----------
  async loadExceptions() {
    try {
      this.exceptions = JSON.parse(await this.P.app.vault.adapter.read(`${STATE_DIR}/exceptions.json`));
    } catch {
      this.exceptions = {};
    }
  }
  saveExceptions() {
    return this.P.writeState("exceptions.json", this.exceptions);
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
    const v = new StoreView(this.P.store);
    let changed = false;
    for (const [rule, ids] of Object.entries(this.exceptions)) {
      const r = this.byId(rule);
      if (!r || !(r instanceof Expectation)) continue;
      const keep = ids.filter((id) => !v.exists(id) || v.hasError(id) || r.applies(v, id) && r.fails(v, id));
      if (keep.length !== ids.length) {
        changed = true;
        if (keep.length) this.exceptions[rule] = keep;
        else delete this.exceptions[rule];
        this.P.note("exception-cleared", { rule, n: ids.length - keep.length });
      }
    }
    if (changed) this.saveExceptions();
  }
  // ---------- inside a transaction ----------
  // relationship hooks that add steps to the same transaction (NextAction: cleared when its task is finished, moved
  // out or deleted; "no prompt and no change to the order")
  async beforeCommit(tx) {
    const v = tx.view();
    for (const e of tx.S.allEdges("NextAction")) {
      if (!v.exists(e.from) || !e.to || v.target("NextAction", e.from) !== e.to) continue;
      if (!v.exists(e.to) || D.done(v, e.to) || !D.containers(v, e.to).includes(e.from)) {
        tx.set(e.from, "next_action", void 0);
        tx.notes.push(`next action of ${v.title(e.from)} cleared`);
      }
    }
  }
  context(v, tx) {
    const objects = /* @__PURE__ */ new Set(), newEdges = [];
    for (const c of tx.changes.values()) {
      if (c.link) {
        const fm = c.kind === "trash" ? tx.S.fm(c.id) : v.fm(c.id);
        for (const k of ["from", "to"]) {
          const t = tx.S.resolve(fm?.[k])?.to;
          if (t) objects.add(t);
        }
      } else objects.add(c.id);
      if (c.kind === "trash" && !c.link) for (const rn of keysOf(tx.S.schema.relationships)) for (const e of tx.S.inn.get(rn)?.get(c.id) || []) objects.add(e.from);
    }
    for (const [rel, edges] of v.added) for (const e of edges) {
      const base = tx.S.contrib.get(e.via || e.from) || [];
      if (!base.some((b) => b.rel === e.rel && b.from === e.from && b.to === e.to && JSON.stringify(b.attrs) === JSON.stringify(e.attrs))) newEdges.push(e);
    }
    return { objects: [...objects], newEdges };
  }
  constraints(v, tx) {
    const ctx = this.context(v, tx), out = [];
    for (const r of this.constraintsList) {
      try {
        for (const p of r.check(v, tx, ctx)) out.push({ rule: r.id, ...p });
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
  async expectations(v, tx) {
    if (!tx.opts.ask) return true;
    const ctx = this.context(v, tx), base = new StoreView(tx.S);
    for (const r of this.expectationsList) {
      if (this.muted(r.id) || r.askInForms) continue;
      const handled = tx.handled.get(r.id) || /* @__PURE__ */ new Set();
      const hits = ctx.objects.filter((id) => {
        if (!v.exists(id) || v.hasError(id) || handled.has(id) || this.isException(r.id, id) || !r.applies(v, id) || !r.fails(v, id)) return false;
        const created = tx.changes.get(id)?.kind === "create";
        if (created && r.askOnCreate === false) return false;
        return created || !(base.exists(id) && r.applies(base, id) && r.fails(base, id));
      });
      if (!hits.length) continue;
      const a = await ask(this.P, "Are you sure?", r.aboutToBreak(v, hits), [["go", "Continue", { cta: true }], ["mute", "Continue, and don't ask again"], ["back", "Back", { cancel: true }]]);
      if (!a || a === "back") return false;
      if (a === "mute") {
        this.P.settings.muted = [.../* @__PURE__ */ new Set([...this.P.settings.muted || [], r.id])];
        await this.P.save();
      } else for (const id of hits) tx.exceptions.push([r.id, id]);
    }
    return true;
  }
  // ---------- Warnings: rows failing each expectation, not exceptions, not muted, never archived ----------
  warnings() {
    return this.P.store.memo("warnings", "", () => {
      const v = new StoreView(this.P.store), out = [];
      for (const r of this.expectationsList) {
        if (this.muted(r.id)) continue;
        const ids = [];
        for (const [id] of this.P.store.files) if (!v.hasError(id) && r.applies(v, id) && r.fails(v, id) && !this.isException(r.id, id) && !D.archived(v, id)) ids.push(id);
        out.push({ rule: r.id, label: r.label, ids });
      }
      return out;
    });
  }
  warningsCount() {
    return this.warnings().reduce((a, s) => a + s.ids.length, 0) + this.propertyErrors().length;
  }
  // ---------- Errors: Constraints found broken in the vault, shown live, never dismissed (step 4c: property errors) ----------
  propertyErrors() {
    return this.P.store.memo("propertyErrors", "", () => {
      const out = [];
      for (const [id] of this.P.store.files) if (this.P.store.hasError(id)) out.push(id);
      return out;
    });
  }
};

// src/model/schema/Schema.ts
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
  isRel(n) {
    return typeof n === "string" && Object.prototype.hasOwnProperty.call(this.relationships, n);
  }
  rel(n) {
    return this.relationships[n];
  }
  isSingleton(id) {
    return Object.prototype.hasOwnProperty.call(this.singletons, id);
  }
};

// src/model/store/Store.ts
var import_obsidian24 = require("obsidian");

// src/model/schema/Obj.ts
var Obj = class {
  constructor(S, id) {
    this.S = S;
    this.id = id;
  }
  get file() {
    return this.S.file(this.id);
  }
  get fm() {
    return this.S.fm(this.id) || {};
  }
  get name() {
    return this.S.nameOf(this.id);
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
        return this.S.nav(rn, "from", this.id, r.from.many);
      });
      if (r.to.types.includes(name)) def(r.to.name, function() {
        return this.S.nav(rn, "to", this.id, r.to.many);
      });
    }
    for (const a of o.attributes) def(camel(a.name), function() {
      return this.fm[a.name];
    });
    classes[name] = cls;
  }
  return classes;
}

// src/model/store/Store.ts
function brokenReason(text) {
  const t = text.replace(/^\uFEFF/, "");
  if (!/^---\r?\n/.test(t)) return { line: 1, message: "The note has no properties: its first line should be ---, then the properties, then another --- line." };
  const m = t.match(/^---\r?\n(?:([\s\S]*?)\r?\n)?---[ \t]*(?:\r?\n|$)/);
  if (!m) return { line: 1, message: "The properties are not closed: they should end with a --- line." };
  try {
    const v = (0, import_obsidian24.parseYaml)(m[1] ?? "");
    if (v === null || v === void 0) return { line: 1, message: "The properties are empty." };
    if (typeof v !== "object" || Array.isArray(v)) return { line: 2, message: "The properties are not written as name: value lines." };
    return null;
  } catch (e) {
    const lp = e.linePos?.[0]?.line;
    const msg = (e instanceof Error ? e.message : String(e)).split("\n")[0].replace(/ at line \d+, column \d+:?$/, "");
    return { line: typeof lp === "number" ? lp + 1 : null, message: msg };
  }
}
var Store = class {
  // ID prefix (without the dash) -> object name
  constructor(P, schema) {
    this.files = /* @__PURE__ */ new Map();
    // id -> TFile (every Markdown file by basename)
    this.dupIds = /* @__PURE__ */ new Map();
    // id -> [paths] when two files share a basename (C-unique-id)
    this.out = /* @__PURE__ */ new Map();
    this.inn = /* @__PURE__ */ new Map();
    // rel -> Map(id -> Edge[])
    this.contrib = /* @__PURE__ */ new Map();
    // contributor id (the note holding the pointer, or the link note) -> Edge[]
    this.v = 0;
    // bumped on every change; derived values are memoised per version
    this.memoMap = /* @__PURE__ */ new Map();
    this.memoV = -1;
    this.stats = { builds: 0, buildMs: 0, ingests: 0 };
    this.broken = /* @__PURE__ */ new Map();
    // id -> why its properties cannot be read
    this.checking = /* @__PURE__ */ new Set();
    // ids whose text is being read to tell why they have no properties
    this.byPrefix = /* @__PURE__ */ new Map();
    this.P = P;
    this.app = P.app;
    this.schema = schema;
    for (const rn of keysOf(schema.relationships)) {
      this.out.set(rn, /* @__PURE__ */ new Map());
      this.inn.set(rn, /* @__PURE__ */ new Map());
    }
    for (const n of keysOf(schema.objects)) this.byPrefix.set(schema.objects[n].prefix.replace(/-$/, ""), n);
    this.byPrefix.set(schema.linkNotes.id_prefix.replace(/-$/, ""), "Link");
    this.classes = buildAccessors(schema);
  }
  // ---------- basics ----------
  file(id) {
    return id ? this.files.get(id) || null : null;
  }
  exists(id) {
    return !!id && this.files.has(id);
  }
  fm(id) {
    const f = this.file(id);
    return f ? this.app.metadataCache.getFileCache(f)?.frontmatter : void 0;
  }
  // a note's type: its `type`; when that cannot be read (broken YAML, `type` not text), the one its ID gives
  nameOf(id) {
    if (!id) return null;
    const fm = this.fm(id);
    if (fm && typeof fm.type === "string") return this.schema.nameOfType(fm.type);
    return (fm || this.broken.has(id)) && this.exists(id) ? this.prefixName(id) : null;
  }
  prefixName(id) {
    if (!this.schema.idRe.test(id)) return null;
    const n = this.byPrefix.get(id.split("-")[0]);
    return n && n !== "Link" ? n : null;
  }
  isLinkNote(id) {
    const t = this.fm(id)?.type;
    return t === this.schema.linkNotes.note_type || t === void 0 && this.broken.has(id) && this.byPrefix.get(id.split("-")[0]) === "Link";
  }
  // ---------- property errors (C-property-type) ----------
  // the properties the schema defines for a note, with their types: its attributes, title, aliases, created and
  // type, its pointers and their link attributes; a link note's rel, from, to and its relationship's link attributes
  propTypes(id) {
    return this.propTypesFor(this.fm(id), this.nameOf(id));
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
      if (this.schema.isRel(fm.rel)) for (const la of this.schema.relationships[fm.rel].link_attributes) add(la.name, la.type);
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
      const fm = this.fm(id);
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
      if (this.files.get(id) !== f || this.app.metadataCache.getFileCache(f)?.frontmatter) {
        if (this.broken.delete(id)) {
          this.v++;
          this.P.bump();
        }
        return;
      }
      const b = brokenReason(text), cur = this.broken.get(id);
      if (JSON.stringify(b) === JSON.stringify(cur ?? null)) return;
      if (b) this.broken.set(id, b);
      else this.broken.delete(id);
      this.v++;
      this.P.bump();
    }, () => {
      this.checking.delete(id);
    });
  }
  ofName(name) {
    const out = [];
    for (const [id] of this.files) if (this.nameOf(id) === name) out.push(id);
    return out;
  }
  obj(id) {
    const n = this.nameOf(id);
    if (!n || !this.exists(id)) return null;
    return new (this.classes[n] || Obj)(this, id);
  }
  memo(name, key, fn) {
    if (this.memoV !== this.v) {
      this.memoMap = /* @__PURE__ */ new Map();
      this.memoV = this.v;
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
    const base = p.target.split("/").pop().replace(/\.md$/, "");
    if (this.schema.idRe.test(base)) return { to: base, text: p.text };
    const f = this.app.metadataCache.getFirstLinkpathDest(p.target, sourcePath || "");
    return { to: f ? f.basename : null, text: p.text, typed: true };
  }
  // ---------- what a note contributes, worked out from its properties (used by the index AND by the overlay view of a
  // transaction, so both read the same way) ----------
  edgesOfFm(id, fm, sourcePath) {
    if (!fm) return [];
    const S = this.schema, out = [];
    if (fm.type === S.linkNotes.note_type) {
      if (!S.isRel(fm.rel)) return [];
      const r = S.relationships[fm.rel];
      if (r.storage.form !== "LinkNote") return [];
      const a = this.resolve(fm.from, sourcePath), b = this.resolve(fm.to, sourcePath);
      if (!a || !a.to) return [];
      const attrs = {};
      for (const la of r.link_attributes) if (fm[la.name] !== void 0) attrs[la.name] = fm[la.name];
      out.push({ rel: fm.rel, from: a.to, to: b?.to || null, text: b?.text || "", via: id, attrs });
      return out;
    }
    const name = S.nameOfType(fm.type);
    if (!name) return [];
    for (const r of S.pointersOf.get(name) || []) {
      const v = fm[r.storage.property];
      if (v === void 0 || v === null || v === "") continue;
      const t = this.resolve(v, sourcePath);
      if (!t) continue;
      const attrs = {};
      for (const la of r.link_attributes) if (fm[la.name] !== void 0) attrs[la.name] = fm[la.name];
      out.push({ rel: r.name, from: id, to: t.to, text: t.text, via: null, attrs, bad: !!t.bad });
    }
    return out;
  }
  // ---------- building and keeping up to date ----------
  build() {
    const t0 = performance.now();
    this.files.clear();
    this.dupIds.clear();
    this.contrib.clear();
    this.broken.clear();
    for (const m of this.out.values()) m.clear();
    for (const m of this.inn.values()) m.clear();
    for (const f of this.app.vault.getMarkdownFiles()) this.addFile(f);
    for (const f of this.app.vault.getMarkdownFiles()) this.ingest(f);
    this.v++;
    this.stats.builds++;
    this.stats.buildMs = Math.round(performance.now() - t0);
  }
  addFile(f) {
    const id = f.basename, cur = this.files.get(id);
    if (cur && cur.path !== f.path) {
      const d = this.dupIds.get(id) || [cur.path];
      if (!d.includes(f.path)) d.push(f.path);
      this.dupIds.set(id, d);
      return;
    }
    this.files.set(id, f);
  }
  ingest(f) {
    if (!(f instanceof import_obsidian24.TFile) || f.extension !== "md") return;
    const id = f.basename;
    if (this.files.get(id) !== f) return;
    this.retract(id);
    const fm = this.app.metadataCache.getFileCache(f)?.frontmatter;
    if (fm) this.broken.delete(id);
    else if (this.schema.idRe.test(id)) this.checkBroken(f);
    const edges = this.edgesOfFm(id, fm, f.path);
    if (!edges.length) return;
    this.contrib.set(id, edges);
    for (const e of edges) {
      const o = this.out.get(e.rel), i = this.inn.get(e.rel);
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
    this.stats.ingests++;
  }
  retract(id) {
    const old = this.contrib.get(id);
    if (!old) return;
    for (const e of old) {
      const o = this.out.get(e.rel)?.get(e.from);
      if (o) {
        const k = o.indexOf(e);
        if (k >= 0) o.splice(k, 1);
        if (!o.length) this.out.get(e.rel)?.delete(e.from);
      }
      if (e.to) {
        const i = this.inn.get(e.rel)?.get(e.to);
        if (i) {
          const k = i.indexOf(e);
          if (k >= 0) i.splice(k, 1);
          if (!i.length) this.inn.get(e.rel)?.delete(e.to);
        }
      }
    }
    this.contrib.delete(id);
  }
  onChanged(f) {
    if (!(f instanceof import_obsidian24.TFile) || f.extension !== "md") return;
    if (!this.files.has(f.basename)) this.addFile(f);
    this.ingest(f);
    this.v++;
  }
  onCreate(f) {
    if (!(f instanceof import_obsidian24.TFile) || f.extension !== "md") return;
    this.addFile(f);
    this.ingest(f);
    this.v++;
  }
  onDelete(f) {
    if (!(f instanceof import_obsidian24.TFile) || f.extension !== "md") return;
    const id = f.basename;
    if (this.files.get(id) === f) {
      this.retract(id);
      this.files.delete(id);
      this.broken.delete(id);
      const d = this.dupIds.get(id);
      if (d) {
        const rest = d.filter((p) => p !== f.path);
        this.dupIds.delete(id);
        for (const p of rest) {
          const g = this.app.vault.getAbstractFileByPath(p);
          if (g instanceof import_obsidian24.TFile) {
            this.addFile(g);
            this.ingest(g);
          }
        }
      }
    } else {
      const d = this.dupIds.get(id);
      if (d) {
        const rest = d.filter((p) => p !== f.path);
        if (rest.length > 1) this.dupIds.set(id, rest);
        else this.dupIds.delete(id);
      }
    }
    this.v++;
  }
  onRename(f, oldPath) {
    const oldId = oldPath.split("/").pop().replace(/\.md$/, "");
    if (f instanceof import_obsidian24.TFile && (this.files.get(oldId)?.path === f.path || this.files.get(oldId) === f)) {
      if (oldId !== f.basename) {
        this.retract(oldId);
        this.files.delete(oldId);
        this.broken.delete(oldId);
        this.addFile(f);
        this.ingest(f);
      }
    } else this.onCreate(f);
    this.v++;
  }
  // ---------- reading (readers ignore link notes whose main note, the From end, is missing) ----------
  outEdges(rel, id) {
    const r = this.schema.relationships[rel], list = this.out.get(rel)?.get(id) || [];
    return r.storage.form === "LinkNote" ? this.exists(id) ? list : [] : list;
  }
  inEdges(rel, id) {
    const r = this.schema.relationships[rel], list = this.inn.get(rel)?.get(id) || [];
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
  nav(rel, side, id, many) {
    let ids = side === "from" ? this.targets(rel, id) : this.sources(rel, id);
    if (side === "to" && this.schema.relationships[rel].ordering === "on") {
      const onLink = this.schema.relationships[rel].storage.form === "LinkNote", ord = /* @__PURE__ */ new Map();
      if (onLink) for (const e of this.inEdges(rel, id)) ord.set(e.from, typeof e.attrs?.order === "number" ? e.attrs.order : NaN);
      const o = (x) => {
        const v = this.fm(x)?.order, n = onLink ? ord.get(x) : typeof v === "number" ? v : NaN;
        return n !== void 0 && Number.isFinite(n) && n > 0 ? n : 1e9;
      }, c = (x) => textKey(this.fm(x)?.created) || LAST;
      ids = [...ids].sort((a, b) => o(a) - o(b) || c(a).localeCompare(c(b)));
    }
    const objs = ids.map((x) => this.obj(x)).filter((o) => o !== null);
    return many === "0..n" ? objs : objs[0] || null;
  }
  allEdges(rel) {
    const out = [];
    for (const l of this.out.get(rel)?.values() || []) out.push(...l);
    return out;
  }
};

// src/model/transactions/Journal.ts
var import_obsidian25 = require("obsidian");
var nodeCrypto = __toESM(require("crypto"));
var nodePath = __toESM(require("path"));
var nodeOs = __toESM(require("os"));
var nodeFs2 = __toESM(require("fs"));
var Journal = class {
  constructor(P) {
    this.P = P;
    const ad = P.app.vault.adapter, base = ad instanceof import_obsidian25.FileSystemAdapter ? ad.getBasePath() : P.app.vault.getName();
    const key = `${P.app.vault.getName().replace(/[^\w.-]+/g, "_")}-${nodeCrypto.createHash("sha1").update(base).digest("hex").slice(0, 8)}`;
    const root = process.platform === "win32" ? process.env.LOCALAPPDATA || nodePath.join(nodeOs.homedir(), "AppData", "Local") : process.env.XDG_STATE_HOME || nodePath.join(nodeOs.homedir(), ".local", "state");
    this.dir = nodePath.join(root, "ProjectNotebook", key);
    nodeFs2.mkdirSync(this.dir, { recursive: true });
    this.histFile = nodePath.join(this.dir, "history.json");
    try {
      this.history = JSON.parse(nodeFs2.readFileSync(this.histFile, "utf8"));
    } catch {
      this.history = [];
    }
  }
  // an open journal is append-only lines: the action, then each step's "before" before it runs and its "after" right
  // after (rewriting the whole file per step made a 3,000-note change take minutes)
  openPath(id) {
    return nodePath.join(this.dir, `journal-${id}.jsonl`);
  }
  open(j) {
    const { steps, ...head } = j;
    nodeFs2.writeFileSync(this.openPath(j.id), JSON.stringify(head) + "\n");
  }
  before(j, step) {
    nodeFs2.appendFileSync(this.openPath(j.id), JSON.stringify({ i: j.steps.length - 1, path: step.path, kind: step.kind, before: step.before }) + "\n");
  }
  after(j, step) {
    nodeFs2.appendFileSync(this.openPath(j.id), JSON.stringify({ i: j.steps.indexOf(step), after: step.after }) + "\n");
  }
  read(file) {
    const lines = nodeFs2.readFileSync(nodePath.join(this.dir, file), "utf8").split("\n").filter(Boolean);
    const j = { ...JSON.parse(lines[0] ?? ""), steps: [], file };
    for (const [n, l] of lines.slice(1).entries()) {
      let r;
      try {
        r = JSON.parse(l);
      } catch (e) {
        if (n === lines.length - 2) break;
        throw e;
      }
      if ("before" in r) j.steps[r.i] = { path: String(r.path), kind: String(r.kind), before: r.before ?? null };
      else {
        const s = j.steps[r.i];
        if (s) s.after = r.after;
      }
    }
    return { ...j, steps: j.steps.filter((s) => s !== void 0) };
  }
  close(j) {
    try {
      nodeFs2.unlinkSync(this.openPath(j.id));
    } catch {
    }
    if (j.state !== "done" || j.quietHistory) return;
    this.history.push({ id: j.id, title: j.title, at: j.at, kind: j.kind || "action", undoOf: j.undoOf || null, steps: j.steps.map((s) => ({ path: s.path, before: s.before, after: s.after })) });
    const max = Math.max(1, Number(this.P.settings.undoHistory) || 100);
    if (this.history.length > max) this.history.splice(0, this.history.length - max);
    this.saveHistory();
  }
  saveHistory() {
    nodeFs2.writeFileSync(this.histFile, JSON.stringify(this.history));
  }
  leftovers() {
    return nodeFs2.readdirSync(this.dir).filter((n) => /^journal-.*\.jsonl$/.test(n)).map((n) => {
      try {
        return this.read(n);
      } catch {
        return { id: n, bad: true, file: n };
      }
    });
  }
  removeLeftover(j) {
    try {
      nodeFs2.unlinkSync(j.file ? nodePath.join(this.dir, j.file) : this.openPath(j.id));
    } catch {
    }
  }
};

// src/obsidian/undocumented.ts
var undocumented = (row, o) => o;

// src/palettes/ActionPalette.ts
var import_obsidian26 = require("obsidian");
var ActionPalette = class extends import_obsidian26.SuggestModal {
  constructor(P) {
    super(P.app);
    this.P = P;
    const cur = P.mainFile()?.basename || null;
    this.page = cur && P.nameOf(cur) ? P.pageActions(cur).map((a) => ({ ...a, where: P.titleOf(cur) })) : [];
    this.cmds = P.globalCommands.map((c) => ({ ...c }));
    this.setPlaceholder(this.page.length ? `Select an action\u2026 (${P.titleOf(cur)} first)` : "Select an action\u2026");
    this.setInstructions([{ command: "\u2191\u2193", purpose: "choose" }, { command: "\u21B5", purpose: "do it" }, { command: "esc", purpose: "close" }]);
  }
  getSuggestions(q) {
    if (!q.trim()) return [...this.page, ...this.cmds];
    const fz = (0, import_obsidian26.prepareFuzzySearch)(q.trim()), hit = (list) => list.map((a) => ({ a, r: fz(a.title) })).filter((x) => !!x.r).sort((x, y) => y.r.score - x.r.score).map((x) => ({ ...x.a, matches: x.r.matches }));
    return [...hit(this.page), ...hit(this.cmds)];
  }
  renderSuggestion(a, el) {
    el.addClass("pn-jb-row");
    (0, import_obsidian26.renderMatches)(el.createDiv({ cls: "pn-jb-title" }), a.title, a.matches || null);
    el.createDiv({ cls: "pn-jb-sub", text: a.where ? `This page: ${a.where}` : "Command" });
  }
  onChooseSuggestion(a) {
    this.P.note("do", { title: a.title, page: !!a.where });
    setTimeout(() => a.fn(), 0);
  }
};

// src/palettes/NavigationPalette.ts
var import_obsidian27 = require("obsidian");
var NavigationPalette = class extends import_obsidian27.SuggestModal {
  constructor(P) {
    super(P.app);
    this.P = P;
    const cur = P.mainFile()?.basename || null;
    this.cur = cur;
    this.arch = pageIsArchived(P, cur);
    this.curProject = cur && P.nameOf(cur) ? P.nameOf(cur) === "Project" || P.nameOf(cur) === "Area" ? cur : P.nav.current && homesOfAny(P, cur).includes(P.nav.current) ? P.nav.current : homesOfAny(P, cur)[0] || null : null;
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
      this.arch = !this.arch;
      this.hint();
      this.inputEl.dispatchEvent(new Event("input"));
      return false;
    });
  }
  hint() {
    this.setPlaceholder(`Find a note\u2026${this.curProject ? ` (favouring ${this.P.titleOf(this.curProject)})` : ""}${this.arch ? " (archive included)" : ""}`);
  }
  exactTask(q) {
    const k = norm(q);
    return this.P.tasks().find((t) => norm(this.P.titleOf(t)) === k) || null;
  }
  getSuggestions(q) {
    const P = this.P;
    if (!q.trim()) {
      const rec = recentItems(P, this.cur, this.arch), seen = new Set(rec.map((r2) => r2.id));
      const open = this.curProject ? P.topTasksOf(this.curProject).filter((t) => !P.isDone(t) && !seen.has(t)).slice(0, 5).map((id) => ({ id, proj: this.curProject })) : [];
      return [...rec, ...open];
    }
    const r = rank(P, q, this.curProject, this.arch).slice(0, 15);
    if (!this.exactTask(q)) r.push({ create: q.trim(), proj: this.curProject });
    return r;
  }
  renderSuggestion(it, el) {
    el.addClass("pn-jb-row");
    renderRow(this.P, it, el);
  }
  createNow() {
    const q = this.inputEl.value.trim();
    if (!q) return;
    const ex = this.exactTask(q);
    if (ex) {
      new import_obsidian27.Notice(`A task called \u201C${this.P.titleOf(ex)}\u201D already exists, so no new one was started.`);
      return;
    }
    this.close();
    new TaskForm(this.P, { homes: this.curProject ? [this.curProject] : [], title: q }).open();
  }
  async onChooseSuggestion(it, evt) {
    if (it.create) {
      new TaskForm(this.P, { homes: it.proj ? [it.proj] : [], title: it.create }).open();
      return;
    }
    await this.P.openId(it.id, this.newTab || evt?.ctrlKey || evt?.metaKey);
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
  ownView: true,
  brokenLinkCreates: false,
  aliasPickObsidian: false,
  homeAtStart: true
};

// src/settings/SettingsTab.ts
var import_obsidian28 = require("obsidian");
var SettingsTab = class extends import_obsidian28.PluginSettingTab {
  constructor(P) {
    super(P.app, P);
    this.P = P;
  }
  display() {
    const c = this.containerEl, P = this.P;
    c.empty();
    new import_obsidian28.Setting(c).setName("You").setDesc(`Your Person note: ${P.you() ? P.titleOf(P.you()) : '(not set: run "Set up Project Notebook")'}`).addButton((b) => b.setButtonText("Set up / repair").onClick(() => P.openSetup()));
    new import_obsidian28.Setting(c).setName("Undo history").setDesc("How many actions Undo and the History list keep (kept after closing Obsidian, on this computer only).").addText((t) => t.setValue(String(P.settings.undoHistory)).onChange(async (v) => {
      const n = Math.max(1, Math.min(1e3, parseInt(v, 10) || 100));
      P.settings.undoHistory = n;
      await P.save();
    }));
    c.createEl("h3", { text: "Checks (what Warnings shows)" });
    c.createDiv({ cls: "setting-item-description", text: "Switched off, a check asks nothing and its Warnings section disappears. Things you chose to leave as they are (exceptions) are listed under each." });
    const exRow = (s, r) => {
      const ex = P.rules.exceptions[r.id] || [];
      s.setDesc(ex.length ? `Left as they are: ${ex.filter((id) => P.exists(id)).map((id) => P.titleOf(id)).join(", ") || "(none still there)"}` : "No exceptions.");
      if (ex.length) s.addButton((b) => b.setButtonText("Clear exceptions").onClick(async () => {
        delete P.rules.exceptions[r.id];
        await P.rules.saveExceptions();
        P.store.v++;
        P.bump();
        this.display();
      }));
    };
    const muteToggle = (s, r) => s.addToggle((t) => {
      t.setValue(!(P.settings.muted || []).includes(r.id)).onChange(async (on) => {
        const m = new Set(P.settings.muted || []);
        if (on) m.delete(r.id);
        else m.add(r.id);
        P.settings.muted = [...m];
        await P.save();
        P.store.v++;
        P.bump();
      });
      if (P.settings.hangingOff && HANGING[r.id]) t.setDisabled(true);
    });
    new import_obsidian28.Setting(c).setName("Hanging items").setDesc("Things with no project, area or other parent. Off: none of the types below is listed.").addToggle((t) => t.setValue(!P.settings.hangingOff).onChange(async (on) => {
      P.settings.hangingOff = !on;
      await P.save();
      P.store.v++;
      P.bump();
      this.display();
    }));
    for (const r of Object.keys(HANGING).map((id) => P.rules.byId(id)).filter((r2) => !!r2)) {
      const s = new import_obsidian28.Setting(c).setName(HANGING_LABEL[r.id]).setClass("pn-setting-sub");
      exRow(s, r);
      muteToggle(s, r);
    }
    for (const r of P.rules.expectationsList.filter((r2) => !HANGING[r2.id])) {
      const s = new import_obsidian28.Setting(c).setName(r.label);
      exRow(s, r);
      muteToggle(s, r);
    }
    c.createEl("h3", { text: "View" });
    new import_obsidian28.Setting(c).setName("Open notes in the Project Notebook view").setDesc("Shows each note's title in its tab, header and window title. Off: notes open in Obsidian's own view (the tab shows the file's ID).").addToggle((t) => t.setValue(P.settings.ownView).onChange((v) => P.setOwnView(v)));
    new import_obsidian28.Setting(c).setName("Open Home at start").addToggle((t) => t.setValue(P.settings.homeAtStart).onChange(async (v) => {
      P.settings.homeAtStart = v;
      await P.save();
    }));
    new import_obsidian28.Setting(c).setName("Clicking a broken link creates a note").setDesc("Obsidian's own behaviour. Off: a link that cannot be found reads as plain text.").addToggle((t) => t.setValue(P.settings.brokenLinkCreates).onChange(async (v) => {
      P.settings.brokenLinkCreates = v;
      P.applyBodyClasses();
      await P.save();
    }));
    new import_obsidian28.Setting(c).setName("Restore drill-down on Back").addToggle((t) => t.setValue(P.settings.restoreOnBack).onChange(async (v) => {
      P.settings.restoreOnBack = v;
      await P.save();
    }));
    c.createEl("h3", { text: "Where Undo is kept" });
    c.createDiv({ cls: "setting-item-description", text: P.journal?.dir || "" });
  }
};

// src/views/Block.ts
var import_obsidian31 = require("obsidian");

// src/views/PageLayouts.ts
function includeArchive(B, bar) {
  const lab = bar.createEl("label", { cls: "pn-donesw" }), cb = lab.createEl("input", { type: "checkbox" });
  lab.appendText(" Include archive");
  cb.onchange = () => {
    B.state.arch = cb.checked;
    B.update(true);
  };
}
function PageLayouts(B) {
  const P = B.P, key = P.pageKeyOf(B.id);
  if (key === "home") {
    B.part(null, () => P.settings.setupDone ? null : { setup: true }, (s, el) => emptyHint(P, el, "Project Notebook is not set up yet.", "Set it up", () => P.openSetup()));
    B.part("Work projects", () => {
      const ps = P.containers(["Project"]).filter((p) => P.isWorkProject(p));
      return { rows: ps.map((p) => {
        const na = P.nextAction(p), lo = valOf(P, p, "left_off"), on = P.str(p, "left_off_on");
        return { id: p, cells: [{ id: p }, na ? { id: na.id } : "\u2014", Array.isArray(lo) ? lo : lo ? `${lo}${on ? " (" + shortDate(on) + ")" : ""}` : ""] };
      }) };
    }, (s, el, part) => {
      if (!s.rows.length) emptyHint(P, el, "No projects yet.", "+ New project", () => P.openNewForm("Project", {}));
      else drawTable(P, el, ["Project", "Next action", "Where I left off"], s.rows, part);
    });
    B.list("Mine", { list: "mine", show: "open", empty: "Nothing here yet." });
    B.list("Waiting on others", { list: "waiting", show: "open" }, { hideEmpty: true });
    B.list("Others waiting on me", { list: "waitingOnMe", show: "open" }, { hideEmpty: true });
    B.part("Upcoming meetings", () => {
      const now = today(), work = (m) => {
        const hs = P.ownParentsOf(m);
        return !hs.length || hs.some((h) => P.isWorkProject(h));
      }, ms = P.ofName("Meeting").filter((m) => (P.str(m, "date") || "") >= now && work(m)).sort((a, b) => P.str(a, "date").localeCompare(P.str(b, "date"))).slice(0, 10);
      return { rows: ms.map((m) => ({ id: m, cells: [fmtDate(P.str(m, "date")) + (P.str(m, "time") ? " " + P.str(m, "time") : ""), { id: m }, P.ownParentsOf(m).map((h) => P.titleOf(h)).join(", ")] })) };
    }, (s, el, part) => {
      if (!s.rows.length) emptyHint(P, el, "No meetings coming up.", "+ New meeting", () => P.openNewForm("Meeting", {}));
      else drawTable(P, el, ["When", "Meeting", "Projects and areas"], s.rows, part);
    });
    B.part(null, () => ({ n: P.rules.warningsCount() }), (s, el) => {
      const d = el.createDiv({ cls: "pn-warnlink" });
      const pg = P.page("warnings");
      d.appendText("Warnings: ");
      if (pg) linkTo(P, d, pg, plural(s.n, "thing") + " to sort");
      else d.appendText(String(s.n));
    });
    return;
  }
  if (key === "warnings") {
    B.part(null, () => ({ n: P.rules.warningsCount(), muted: (P.settings.muted || []).length, hanging: !!P.settings.hangingOff }), (s, el) => {
      if (!s.n) el.createDiv({ cls: "pn-empty", text: "No warnings." });
      if (s.hanging) el.createDiv({ cls: "pn-sub", text: "Hanging items are switched off in the settings." });
      if (s.muted) el.createDiv({ cls: "pn-sub", text: `${plural(s.muted, "check")} switched off in the settings.` });
    });
    B.part("Property errors", () => {
      const ids = P.rules.propertyErrors();
      return ids.length ? { rows: P.byTitle(ids).map((x) => ({ id: x, type: P.isLinkNote(x) ? "link" : cap(TYPE_LABEL[P.nameOf(x)] || "note"), errs: P.propErrors(x) })) } : null;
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
        if (!i) linkTo(P, td, r.id, P.store.broken.has(r.id) ? r.id : null);
        tr.createEl("td", { text: i ? "" : r.type });
        const pd = tr.createEl("td");
        pd.createEl("strong", { text: "Property error: " });
        pd.appendText(e.text);
        propErrorButtons(P, r.id, e, tr.createEl("td"));
      }
    });
    B.list("Tasks with no project or area", { list: "noHome", show: "open" }, { hideEmpty: true });
    B.list("Tasks with no owner", { list: "noOwner", show: "open" }, { hideEmpty: true });
    for (const rule of ["E-project-in-area", "E-knowledge-has-home", "E-meeting-has-home", "E-series-has-home", "E-issue-has-home", "E-requirement-has-home", "E-unique-title"]) {
      const r = P.rules.byId(rule);
      if (!r) continue;
      B.part(r.label, () => {
        const sec = P.rules.warnings().find((x) => x.rule === rule);
        if (!sec || !sec.ids.length) return null;
        return { rows: P.byTitle(sec.ids).map((x) => ({ id: x, cells: [{ id: x }, cap(TYPE_LABEL[P.nameOf(x)]), { btn: "Leave it as it is", fn: () => {
          P.rules.addException(rule, x);
          P.store.v++;
          P.bump();
        } }] })) };
      }, (s, el, part) => drawTable(P, el, ["Item", "Type", "Action"], s.rows, part));
    }
    return;
  }
  if (key === "projects") {
    B.state = { q: "", area: "", scope: "", arch: false };
    const bar = B.root.createDiv({ cls: "pn-topbar" });
    btn(bar, "+ New project", () => P.openNewForm("Project", { fromAll: true }), "pn-add");
    const fi = bar.createEl("input", { type: "text", cls: "pn-filter", attr: { placeholder: "Filter projects" } });
    fi.oninput = () => {
      B.state.q = fi.value;
      B.update(true);
    };
    const ar = bar.createEl("select", { cls: "dropdown" });
    const fillAreas = () => {
      const cur = ar.value;
      ar.empty();
      ar.createEl("option", { text: "Every area", value: "" });
      ar.createEl("option", { text: "No area", value: "-" });
      for (const a of P.containers(["Area"])) ar.createEl("option", { text: P.titleOf(a), value: a });
      ar.value = cur;
    };
    fillAreas();
    ar.onfocus = fillAreas;
    ar.onchange = () => {
      B.state.area = ar.value;
      B.update(true);
    };
    const sc = bar.createEl("select", { cls: "dropdown" });
    for (const [v, t] of [["", "Work and personal"], ["work", "Work"], ["personal", "Personal"]]) sc.createEl("option", { text: t, value: v });
    sc.onchange = () => {
      B.state.scope = sc.value;
      B.update(true);
    };
    includeArchive(B, bar);
    B.part(null, () => {
      const st = B.state, q = norm(st.q);
      const ps = P.containers(["Project"], st.arch).filter((p) => (!q || !P.bad(p, "title") && norm(P.titleOf(p)).includes(q)) && (!st.scope || !P.bad(p, "scope") && (P.str(p, "scope") || "work") === st.scope) && (!st.area || (st.area === "-" ? !P.areasOf(p).length : P.areasOf(p).includes(st.area))));
      return { rows: ps.map((p) => {
        const r = projectRow(P, p, null);
        r.cells.splice(2, 0, P.bad(p, "scope") ? [P.shown(p, "scope"), true] : P.str(p, "scope") || "work");
        return r;
      }), any: P.ofName("Project", true).length };
    }, (s, el, part) => {
      if (!s.rows.length) emptyHint(P, el, s.any ? "Nothing matches." : "No projects yet.");
      else drawTable(P, el, ["Project", "Areas", "Scope", "Next action", "Open tasks", "Next due"], s.rows, part);
    });
    return;
  }
  if (key === "meetings") {
    B.state = { q: "", arch: false };
    const bar = B.root.createDiv({ cls: "pn-topbar" });
    btn(bar, "+ New meeting", () => P.openNewForm("Meeting", { fromAll: true }), "pn-add");
    const fi = bar.createEl("input", { type: "text", cls: "pn-filter", attr: { placeholder: "Filter meetings" } });
    fi.oninput = () => {
      B.state.q = fi.value;
      B.update(true);
    };
    includeArchive(B, bar);
    B.part(null, () => {
      const q = norm(B.state.q), now = today(), where = (m) => P.ownParentsOf(m).map((h) => P.titleOf(h)).join(", ");
      const ms = P.byDateDesc(P.ofName("Meeting", B.state.arch).filter((m) => !q || norm(P.titleOf(m) + " " + where(m) + " " + (P.str(m, "date") || "")).includes(q)));
      const row = (m) => ({ id: m, cells: [valOf(P, m, "date", fmtDate), { id: m }, where(m), String(P.store.sources("TaskFromMeeting", m).filter((t) => !P.isDone(t)).length || "")] });
      const g = meetingGroups(P, ms, now);
      return { up: g.up.map(row), past: g.past.map(row), bad: g.bad.map(row), any: P.ofName("Meeting", true).length };
    }, (s, el, part) => {
      const cols = ["Date", "Meeting", "Projects and areas", "Open action items"];
      if (!s.up.length && !s.past.length && !s.bad.length) emptyHint(P, el, s.any ? "Nothing matches." : "No meetings yet.");
      if (s.up.length) {
        el.createDiv({ cls: "pn-ngroup", text: "Coming up" });
        drawTable(P, el, cols, s.up, part);
      }
      if (s.past.length) {
        el.createDiv({ cls: "pn-ngroup", text: "Past" });
        drawTable(P, el, cols, s.past, part);
      }
      if (s.bad.length) {
        el.createDiv({ cls: "pn-ngroup", text: "Date can't be read" });
        drawTable(P, el, cols, s.bad, part);
      }
    });
    return;
  }
  if (key === "people") {
    B.state = { arch: false };
    const bar = B.root.createDiv({ cls: "pn-topbar" });
    btn(bar, "+ New person", () => P.openNewForm("Person", {}), "pn-add");
    includeArchive(B, bar);
    B.part(null, () => {
      const owns = /* @__PURE__ */ new Map(), notif = /* @__PURE__ */ new Map(), inc = (m, k) => m.set(k, (m.get(k) || 0) + 1);
      for (const t of P.tasks()) {
        if (P.isDone(t) || P.archived(t)) continue;
        for (const p of P.ownersOf(t)) inc(owns, p);
        for (const p of P.notifyOf(t)) inc(notif, p);
      }
      return { rows: P.people(B.state.arch).map((p) => ({ id: p, cells: [{ id: p, text: P.isYou(p) ? `${P.titleOf(p)} (You)` : P.titleOf(p) }, [P.str(p, "role"), P.str(p, "org")].filter(Boolean).join(", "), String(owns.get(p) || ""), String(notif.get(p) || "")], cls: P.archived(p) ? "is-archived" : "" })) };
    }, (s, el, part) => {
      if (!s.rows.length) emptyHint(P, el, "No people yet.", "+ New person", () => P.openNewForm("Person", {}));
      else drawTable(P, el, ["Person", "Role", "Open tasks they own", "Open tasks to tell them about"], s.rows, part);
    });
    return;
  }
  if (key === "knowledge") {
    B.state = { q: "", kind: "", home: "", arch: false };
    const bar = B.root.createDiv({ cls: "pn-topbar" });
    btn(bar, "+ Add knowledge", (e) => P.knowledgeMenu(e, { fromAll: true }), "pn-add");
    const fi = bar.createEl("input", { type: "text", cls: "pn-filter", attr: { placeholder: "Filter knowledge" } });
    fi.oninput = () => {
      B.state.q = fi.value;
      B.update(true);
    };
    const kd = bar.createEl("select", { cls: "dropdown" });
    kd.createEl("option", { text: "Every kind", value: "" });
    for (const k of KNOWLEDGE) kd.createEl("option", { text: KNOWLEDGE_LABEL[k], value: k });
    kd.onchange = () => {
      B.state.kind = kd.value;
      B.update(true);
    };
    const hd = bar.createEl("select", { cls: "dropdown" });
    const fill = () => {
      const cur = hd.value;
      hd.empty();
      hd.createEl("option", { text: "Every project and area", value: "" });
      hd.createEl("option", { text: "No project or area", value: "-" });
      for (const h of P.containers(["Project", "Area"])) hd.createEl("option", { text: P.titleOf(h), value: h });
      hd.value = cur;
    };
    fill();
    hd.onfocus = fill;
    hd.onchange = () => {
      B.state.home = hd.value;
      B.update(true);
    };
    includeArchive(B, bar);
    B.part(null, () => {
      const st = B.state, q = norm(st.q);
      const ks = P.knowledgeAll(st.arch).filter((k) => (!q || norm(P.titleOf(k)).includes(q)) && (!st.kind || P.nameOf(k) === st.kind) && (!st.home || (st.home === "-" ? !P.ownParentsOf(k).length : [...P.ownParentsOf(k), ...P.store.targets("KnowledgeFor", k)].includes(st.home))));
      return { rows: ks.map((k) => ({ id: k, cells: [{ id: k }, KNOWLEDGE_LABEL[P.nameOf(k)], P.ownParentsOf(k).map((h) => P.titleOf(h)).join(", "), P.store.targets("KnowledgeFor", k).map((h) => P.titleOf(h)).join(", ")], cls: P.archived(k) ? "is-archived" : "" })), any: P.knowledgeAll(true).length };
    }, (s, el, part) => {
      if (!s.rows.length) emptyHint(P, el, s.any ? "Nothing matches." : "No knowledge yet.");
      else drawTable(P, el, ["Item", "Kind", "Projects and areas", "Related to"], s.rows, part);
    });
    return;
  }
  if (key === "archive") {
    B.part(null, () => {
      const ids = P.store.sources("ArchivedIn", "Archive");
      const by = {};
      for (const x of ids) {
        const n = P.nameOf(x);
        (by[n] = by[n] || []).push(x);
      }
      return { groups: Object.entries(by).map(([n, xs]) => [n, P.byTitle(xs)]) };
    }, (s, el, part) => {
      if (!s.groups.length) {
        el.createDiv({ cls: "pn-empty", text: "Nothing is archived. Archive a project, area, person or knowledge item from its \u22EF menu." });
        return;
      }
      el.createDiv({ cls: "pn-sub", text: "What was archived on its own. Things archived because all their parents are archived are shown under those parents." });
      for (const [n, xs] of s.groups) {
        el.createDiv({ cls: "pn-ngroup", text: n === "Person" ? "People" : cap(TYPE_LABEL[n]) + "s" });
        drawTable(P, el, ["Item", "Action"], xs.map((x) => ({ id: x, cells: [{ id: x }, { btn: "Restore\u2026", fn: () => P.restore(x) }] })), part);
      }
    });
    return;
  }
  B.root.createDiv({ cls: "pn-err", text: `Unknown page "${key}".` });
}

// src/views/TaskList.ts
var import_obsidian29 = require("obsidian");
var TaskList = class extends import_obsidian29.MarkdownRenderChild {
  constructor(P, el, cfg, hostId) {
    super(el);
    this.P = P;
    this.app = P.app;
    this.cfg = cfg;
    this.host = hostId || null;
    this.list = cfg.list;
    this.name = cfg.name || cfg.list;
    this.show = cfg.show || (["home", "subtasks", "meeting"].includes(cfg.list) ? "all" : "open");
    this.root = el.createDiv({ cls: "pn-tasklist" });
    this.root.dataset.list = this.list;
    this.rowEls = /* @__PURE__ */ new Map();
    this.rowsBox = null;
    this.stack = [];
    this.rowCount = 0;
    this.local = { stack: [], showDone: /* @__PURE__ */ new Map() };
    this.leaf = null;
    this.leafPath = null;
    this.showOther = false;
    this.stats = { updates: 0, built: 0, reused: 0, removed: 0, ms: 0 };
  }
  onload() {
    this.P.live.add(this);
    this.registerDomEvent(this.root, "pointerdown", () => {
      if (this.findLeaf()) this.update();
    }, { capture: true });
    this.io = new IntersectionObserver((es) => {
      if (this.dirty && es.some((e) => e.isIntersecting)) this.update();
    }, { rootMargin: "400px" });
    this.io.observe(this.root);
    this.register(() => this.io.disconnect());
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
    this.P.live.delete(this);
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
    return lv ? this.P.parentOf(id) === lv : this.rowIds?.has(id) || this.P.inList(id, this.list, this.host) && !this.P.archived(id);
  }
  stateKey() {
    return this.leaf && this.leafPath ? `${this.P.leafId(this.leaf)}|${this.leafPath}|${this.host || ""}#${this.name}` : null;
  }
  getStack() {
    const k = this.stateKey();
    return (k ? this.P.drill.get(k) : this.local.stack) || [];
  }
  setStack(s) {
    const k = this.stateKey();
    if (k) {
      if (s.length) this.P.drill.set(k, s);
      else this.P.drill.delete(k);
    } else this.local.stack = s;
    this.refreshSame();
    this.root.firstElementChild?.scrollIntoView({ block: "nearest" });
  }
  levelId() {
    return this.stack.length ? this.stack[this.stack.length - 1] : "";
  }
  getShowDone(level) {
    const k = this.stateKey(), v = k ? this.P.showDone.get(k + "|" + level) : this.local.showDone.get(level);
    return v === void 0 ? this.show !== "open" : v;
  }
  setShowDone(level, on) {
    const k = this.stateKey();
    if (k) this.P.showDone.set(k + "|" + level, on);
    else this.local.showDone.set(level, on);
    this.refreshSame();
  }
  refreshSame() {
    const k = this.stateKey();
    this.update(true);
    if (k) this.P.updateLive((c) => c !== this && c.stateKey?.() === k);
  }
  update(force) {
    if (!force && !nearView(this.root)) {
      this.dirty = true;
      this.P.stats.skipped = (this.P.stats.skipped || 0) + 1;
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
    this.stats.ms = performance.now() - t0;
    this.P.stats.updates++;
    this.P.stats.computeMs += this.stats.ms;
    this.parentBlock?.();
  }
  place(parent, wanted, store, firstAnchor) {
    const S = this.stats, G = this.P.stats;
    let prev = firstAnchor;
    const keep = /* @__PURE__ */ new Set();
    for (const [key, sig, build] of wanted) {
      keep.add(key);
      let cur = store.get(key);
      if (!cur || cur.sig !== sig) {
        const el = build();
        if (cur) cur.el.replaceWith(el);
        cur = { sig, el };
        store.set(key, cur);
        S.built++;
        G.built++;
      } else {
        S.reused++;
        G.reused++;
      }
      const at = prev ? prev.nextSibling : parent.firstChild;
      if (at !== cur.el) parent.insertBefore(cur.el, at);
      prev = cur.el;
    }
    for (const [key, cur] of [...store]) if (!keep.has(key)) {
      cur.el.remove();
      store.delete(key);
      S.removed++;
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
    this.place(this.rowsBox, m.rows, this.rowEls, null);
    this.place(this.root, m.tail, tailStore, this.rowsBox);
  }
  compute() {
    const P = this.P, list = this.list, host = this.host && P.exists(this.host) ? this.host : null;
    const stack = this.stack = this.getStack().filter((s) => P.exists(s));
    const level = stack.length ? stack[stack.length - 1] : null;
    const isHomeList = list === "home" && host, barFor = level || list === "subtasks" && host || (isHomeList ? host : null);
    const finished = barFor ? this.getShowDone(level || "") : null;
    const showOk = (t) => !P.doneKnown(t) ? barFor ? !!finished : this.show === "all" : barFor ? finished || !P.isDone(t) : this.show === "all" || (this.show === "open" ? !P.isDone(t) : P.isDone(t));
    const head = [], tail = [];
    let rows;
    if (stack.length) {
      const rootText = host ? P.titleOf(host) : `All: ${this.name}`, items = stack.map((s) => P.titleOf(s));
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
    if (level) rows = P.children(level).filter(showOk);
    else if (list === "subtasks" && host) rows = P.children(host).filter(showOk);
    else if (isHomeList) rows = P.topTasksOf(host).filter(showOk);
    const pageArch = !!host && !!P.nameOf(host) && P.archived(host);
    let hidden = 0;
    if (rows) {
      const same = rows.filter((t) => P.archived(t) === pageArch);
      hidden = rows.length - same.length;
      if (!this.showOther) rows = same;
    } else {
      const inl = P.tasks().filter((t) => P.inList(t, list, host) && showOk(t) && !P.archived(t));
      const inSet = new Set(inl);
      rows = P.sortList(inl.filter((t) => {
        const p = P.parentOf(t);
        return !(p && inSet.has(p));
      }), false);
    }
    const ordered = barFor ? P.isOrdered(barFor) : false;
    if (barFor) {
      const lv = level || "", c = P.isTask(barFor) ? P.counts(barFor) : (() => {
        const l = P.topTasksOf(barFor);
        return { done: l.filter((x) => P.isDone(x)).length, total: l.length };
      })();
      head.push(["bar", JSON.stringify([barFor, c.done, c.total, ordered, finished]), () => {
        const hdr = createDiv({ cls: "pn-levelbar" });
        hdr.createSpan({ text: `${c.done}/${c.total} done` });
        const sw = hdr.createEl("label", { cls: "pn-ordsw" });
        const cb = sw.createEl("input", { type: "checkbox" });
        cb.checked = ordered;
        sw.appendText(" In order");
        cb.onchange = () => P.setOrdered(barFor, cb.checked);
        const dw = hdr.createEl("label", { cls: "pn-donesw" });
        const dc = dw.createEl("input", { type: "checkbox" });
        dc.checked = finished;
        dw.appendText(" Show finished");
        dc.onchange = () => this.setShowDone(lv, dc.checked);
        return hdr;
      }]);
    }
    const addText = level ? `+ Add subtask to ${P.titleOf(level)}` : list === "subtasks" ? "+ Add subtask" : list === "meeting" ? "+ Add action item" : ["home", "mine", "noHome"].includes(list) ? "+ Add task" : null;
    const stepParent = level || (list === "subtasks" ? host : null);
    head.push(["top", JSON.stringify([addText, level, host, stepParent]), () => {
      const top = createDiv({ cls: "pn-topbar" });
      if (addText) btn(top, addText, () => new TaskForm(P, level ? { parent: level } : P.contextOf(host)).open(), "pn-add");
      if (stepParent) {
        const si = top.createEl("input", { type: "text", cls: "pn-stepbox", attr: { placeholder: "Add a step: type and press Enter" } });
        si.onkeydown = async (e) => {
          if (e.key === "Enter" && si.value.trim()) {
            e.preventDefault();
            const t = si.value.trim();
            si.value = "";
            try {
              const id = await P.createTask({ title: t, parent: stepParent, kind: "step", owners: P.stepOwner(stepParent) });
              if (id) P.afterCreate(id);
              else si.value = t;
            } catch (err) {
              si.value = t;
              new import_obsidian29.Notice("Not done: " + err.message);
            }
          }
        };
      }
      return top;
    }]);
    const out = [], full = ordered ? P.isTask(barFor) ? P.children(barFor) : P.topTasksOf(barFor) : null, o = { list, host, drilled: !!level, full };
    for (const t of rows) {
      const s = this.rowSpec(t, o);
      out.push([t, JSON.stringify(s), () => this.buildRow(s)]);
    }
    this.rowCount = rows.length;
    this.rowIds = new Set(rows);
    if (!rows.length) {
      const t = level ? "No subtasks here." : this.cfg.empty || "No tasks.";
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
    const P = this.P, fm = P.fm(t), kids = P.children(t), done = kids.filter((k) => P.isDone(k)).length;
    const s = { id: t, title: P.titleOf(t), done: P.isDone(t), kids: kids.length, step: fm.kind === "step", arrows: !!o.full, status: P.str(t, "status") || "" };
    if (P.hasError(t)) s.err = true;
    if (o.full) s.num = o.full.indexOf(t) + 1;
    if (kids.length) s.count = `${done}/${kids.length}`;
    const nx = P.nextStep(t);
    if (nx && !s.done) s.next = P.titleOf(nx);
    const pe = P.store.outEdges("SubtaskOf", t)[0];
    if (pe && !P.exists(pe.to)) {
      const inT = P.trash.has(pe.to);
      s.ctx = [`\u2191 ${P.titleOf(pe.to, pe.text)}${inT ? " (deleted)" : ""}`, false, true];
      if (inT) s.restore = pe.to;
    } else if (!o.drilled && o.list !== "subtasks") {
      const p = P.parentOf(t);
      if (p) s.ctx = [`\u2191 ${P.titleOf(p)}${P.isDone(p) ? " (done)" : ""}`, false];
    }
    const homes = P.containersOf(t).filter((h) => !(o.list === "home" && o.host === h));
    if (homes.length && !o.drilled && o.list !== "subtasks") s.proj = homes.map((h) => P.titleOf(h)).join(", ");
    if (P.archived(t) && !(o.host && P.nameOf(o.host) && P.archived(o.host))) s.arch = true;
    const ow = P.ownersOf(t), you = P.you();
    if (ow.length && !(ow.length === 1 && ow[0] === you)) s.owners = [ow.map((x) => P.label(x)).join(", "), false];
    else if (!ow.length) s.owners = ["no owner", true];
    if (P.splitOrBlock(t) === "block") s.block = true;
    const nt = P.notifyOf(t);
    if (nt.length) s.notify = "\u{1F464} " + nt.map((x) => P.label(x)).join(", ");
    const wl = P.waitLabel(t);
    if (wl) {
      s.wait = `${wl[0]} ${wl[1]}`;
      s.blocked = wl[0] === "blocked by";
    }
    const due = P.str(t, "due");
    if (P.bad(t, "due")) s.due = [`\u26A0 ${P.shown(t, "due")}`, false, true];
    else if (due) s.due = [shortDate(due), due < today() && !s.done];
    if (o.host && P.nameOf(o.host) === "Project" && P.nextAction(o.host)?.id === t) s.na = true;
    return s;
  }
  buildRow(s) {
    const P = this.P, id = s.id;
    const r = createDiv({ cls: "pn-row" + (s.done ? " is-done" : "") + (s.kids ? " has-kids" : "") + (s.step ? " is-step" : "") });
    r.dataset.id = id;
    const ch = r.createSpan({ cls: "pn-chev" + (s.kids ? "" : " is-empty"), text: s.kids ? "\u203A" : "" });
    if (s.kids) {
      ch.setAttr("aria-label", "Show its subtasks");
      ch.onclick = () => this.setStack([...this.stack, id]);
    }
    if (s.num) r.createSpan({ cls: "pn-ordnum", text: String(s.num) });
    const cb = r.createEl("input", { type: "checkbox", cls: "task-list-item-checkbox" });
    cb.checked = s.done;
    cb.onclick = (ev) => {
      ev.preventDefault();
      if (P.exists(id)) P.requestDone(id, !P.isDone(id));
    };
    const a = r.createEl("a", { cls: "internal-link pn-title" + (s.err ? " pn-bad" : ""), text: s.title, attr: { "data-href": id } });
    a.onclick = (ev) => {
      ev.preventDefault();
      P.openId(id, ev.ctrlKey || ev.metaKey);
    };
    if (s.err) r.createSpan({ cls: "pn-badval", text: "\u26A0 (property error)" });
    if (s.na) r.createSpan({ cls: "pn-tag is-next", text: "next action" });
    if (s.count) r.createSpan({ cls: "pn-count", text: s.count });
    if (s.next) r.createSpan({ cls: "pn-next", text: `next: ${s.next}` });
    if (s.ctx) {
      const c = r.createSpan({ cls: "pn-ctx" + (s.ctx[1] ? " is-bad" : "") + (s.ctx[2] ? " pn-plain" : ""), text: s.ctx[0] });
      if (s.restore) {
        const b = c.createEl("a", { cls: "pn-restore", text: " Restore" });
        b.onclick = (e) => {
          e.preventDefault();
          P.restoreId(s.restore);
        };
      }
    }
    if (s.proj) r.createSpan({ cls: "pn-proj", text: s.proj });
    if (s.arch) r.createSpan({ cls: "pn-sub pn-archlabel", text: "(archived)" });
    if (s.owners) r.createSpan({ cls: "pn-owners" + (s.owners[1] ? " is-none" : ""), text: s.owners[0] });
    if (s.block) r.createSpan({ cls: "pn-tag is-block", text: "blocks" });
    if (s.notify) r.createSpan({ cls: "pn-people", text: s.notify });
    if (s.wait) r.createSpan({ cls: "pn-tag " + (s.blocked ? "is-blocked" : "is-wait"), text: s.wait });
    if (s.due) r.createSpan({ cls: "pn-due" + (s.due[1] ? " is-overdue" : "") + (s.due[2] ? " pn-badval" : ""), text: s.due[0] });
    const sel = r.createEl("select", { cls: "dropdown pn-status", attr: { "aria-label": "Status" } });
    for (const x of ["\u2014", ...P.settings.statuses]) sel.createEl("option", { text: x, value: x });
    sel.value = s.status && P.settings.statuses.includes(s.status) ? s.status : "\u2014";
    sel.onchange = async () => {
      if (!P.exists(id)) return;
      await P.setStatus(id, sel.value);
      const st = P.fm(id)?.status;
      sel.value = st && P.settings.statuses.includes(st) ? st : "\u2014";
    };
    if (s.arrows) {
      const up = r.createEl("a", { cls: "pn-mv", text: "\u2191" });
      up.onclick = () => this.move(id, -1);
      const dn = r.createEl("a", { cls: "pn-mv", text: "\u2193" });
      dn.onclick = () => this.move(id, 1);
    }
    const ed = r.createEl("a", { cls: "pn-edit", text: "\u270E", attr: { "aria-label": "Edit task" } });
    ed.onclick = () => {
      if (P.exists(id)) P.openEdit(id);
    };
    const more = r.createEl("a", { cls: "pn-more", text: "\u22EF", attr: { "aria-label": "More" } });
    more.onclick = (ev) => {
      if (P.exists(id)) P.objectMenu(id, ev);
    };
    return r;
  }
  async move(id, delta) {
    const P = this.P, via = this.list === "home" ? this.host : null, { owner, list } = P.siblingsOf(id, via);
    if (!owner) return;
    const i = list.indexOf(id), j = i + delta;
    if (i < 0 || j < 0 || j >= list.length) return;
    const lv = this.levelId();
    if (P.isDone(list[j]) && !this.getShowDone(lv)) this.setShowDone(lv, true);
    await P.moveInOrder(id, delta, via);
  }
};

// src/views/ViewLayouts.ts
var import_obsidian30 = require("obsidian");
function ViewLayouts(B) {
  const P = B.P, id = B.id, name = P.nameOf(id);
  if (!name) {
    B.root.createDiv({ cls: "pn-err", text: "This block belongs on a Project Notebook note." });
    return;
  }
  B.part(null, () => {
    const es = P.propErrors(id);
    return es.length ? es : null;
  }, (es, el) => drawPropErrors(P, id, es, el), { cls: "pn-errbar", always: true });
  B.part(null, () => factsSpec(P, id), (s, el) => drawFacts(P, id, s, el), { cls: "pn-facts" });
  if (name === "Task") {
    B.list("Subtasks", { list: "subtasks" });
    return;
  }
  if (name === "Project") {
    B.part(null, () => projectTop(P, id), (s, el) => drawProjectTop(P, id, s, el), { cls: "pn-nextbox" });
    B.list("Tasks", { list: "home" });
    meetingsPart(B, id);
    knowledgePart(B, id);
    B.part("People", () => ({ inv: P.store.targets("ProjectPerson", id), rel: P.relatedPeople(id) }), (s, el) => {
      const a = el.createDiv();
      a.createSpan({ cls: "pn-k", text: "Involved: " });
      linksTo(P, a, s.inv, "nobody yet");
      btn(a, "+ Add person", () => P.pickPeople(id));
      const b = el.createDiv();
      b.createSpan({ cls: "pn-k", text: "Related: " });
      linksTo(P, b, s.rel, "nobody");
    });
    B.list("Related work", { list: "related", show: "open" }, { hideEmpty: true });
    return;
  }
  if (name === "Area") {
    B.part("Projects", () => {
      const own = P.projectsIn(id, true), rel = P.relatedProjectsIn(id).filter((p) => !own.includes(p)), a = archSplit(B, "projects", [...own, ...rel]);
      return { a, rows: a.ids.map((p) => projectRow(P, p, id, rel.includes(p))) };
    }, (s, el, part) => {
      if (!s.rows.length) emptyHint(P, el, "No projects in this area yet.", "+ New project", () => P.openNewForm("Project", { areas: [id] }));
      else drawTable(P, el, ["Project", "How", "Also in", "Next action", "Open tasks", "Next due"], s.rows, part);
      archSwitch(B, "projects", el, s.a);
      btn(el, "+ New project", () => P.openNewForm("Project", { areas: [id] }), "pn-add");
    });
    B.list("Routine work", { list: "home" });
    meetingsPart(B, id);
    knowledgePart(B, id);
    B.list("Related work", { list: "related", show: "open" }, { hideEmpty: true });
    return;
  }
  if (name === "Meeting") {
    B.part("Attendance", () => ({ rows: P.attendance(id).map((a) => [a.person, P.label(a.person), a.status]), locked: P.isMeetingLocked(id) }), (s, el) => {
      const tb = el.createEl("table", { cls: "pn-ntable" });
      for (const [pid, , st] of s.rows) {
        const tr = tb.createEl("tr");
        linkTo(P, tr.createEl("td"), pid);
        tr.createEl("td", { text: st });
        const td = tr.createEl("td");
        if (st !== "absent") btn(td, "Mark absent", () => P.setAttendance(id, pid, "absent"), "pn-tbtn");
        else btn(td, "Was there", () => P.setAttendance(id, pid, "invited"), "pn-tbtn");
        btn(td, "Remove", () => P.setAttendance(id, pid, "remove"), "pn-tbtn");
      }
      if (!s.rows.length) el.createDiv({ cls: "pn-empty", text: "Nobody invited yet." });
      const row = el.createDiv({ cls: "pn-btnrow" });
      btn(row, "+ Invite", () => P.pickPerson(`Invite to ${P.titleOf(id)}`, (pid) => P.setAttendance(id, pid, "invited")));
      btn(row, "+ Add someone who came (extra)", () => P.pickPerson(`Who came to ${P.titleOf(id)} without an invitation?`, (pid) => P.setAttendance(id, pid, "extra")));
      if (s.locked && P.str(id, "date")) row.createSpan({ cls: "pn-sub", text: ` The record opens on ${fmtDate(P.str(id, "date"))}.` });
    });
    B.list("Action items", { list: "meeting", show: "all" });
    return;
  }
  if (name === "Person") {
    B.list("Open tasks they own", { list: "personOwns", show: "open" });
    B.list("Tasks to tell them about", { list: "personNotify", show: "open" }, { hideEmpty: true });
    B.part("Meetings", () => {
      const all = P.byDateDesc(P.store.sources("Attendance", id).filter((m) => P.attended(m).includes(id))), a = archSplit(B, "meetings", all), ms = a.ids.slice(0, 20);
      return all.length ? { a, rows: ms.map((m) => ({ id: m, cells: [valOf(P, m, "date", fmtDate), { id: m }] })) } : null;
    }, (s, el, part) => {
      if (s.rows.length) drawTable(P, el, ["Date", "Meeting"], s.rows, part);
      archSwitch(B, "meetings", el, s.a);
    });
    B.part("Projects", () => {
      const inv = P.store.sources("ProjectPerson", id), seen = /* @__PURE__ */ new Set();
      for (const t of P.tasks()) if (!P.isDone(t) && (P.ownersOf(t).includes(id) || P.notifyOf(t).includes(id))) for (const h of P.containersOf(t)) seen.add(h);
      const all = P.byTitle([.../* @__PURE__ */ new Set([...inv, ...seen])].filter((h) => P.nameOf(h) === "Project")), a = archSplit(B, "projects", all);
      return all.length ? { a, rows: a.ids.map((p) => ({ id: p, cells: [{ id: p }, inv.includes(p) ? "involved" : "seen through tasks"] })) } : null;
    }, (s, el, part) => {
      if (s.rows.length) drawTable(P, el, ["Project", "How"], s.rows, part);
      archSwitch(B, "projects", el, s.a);
    });
    return;
  }
}
function meetingsPart(B, host) {
  const P = B.P;
  B.part("Meetings", () => {
    const a = archSplit(B, "meetings", P.meetingsOf(host)), ms = a.ids, now = today(), g = meetingGroups(P, ms, now);
    return { a, up: g.up, past: g.past.slice(0, 10), more: Math.max(0, g.past.length - 10), bad: g.bad };
  }, (s, el, part) => {
    const row = (m) => ({ id: m, cells: [valOf(P, m, "date", fmtDate), { id: m }, String(P.store.sources("TaskFromMeeting", m).filter((t) => !P.isDone(t)).length || "")] });
    if (!s.up.length && !s.past.length && !s.bad.length) emptyHint(P, el, "No meetings yet.", "+ New meeting", () => P.openNewForm("Meeting", { homes: [host] }));
    if (s.up.length) {
      el.createDiv({ cls: "pn-ngroup", text: "Coming up" });
      drawTable(P, el, ["Date", "Meeting", "Open action items"], s.up.map(row), part);
    }
    if (s.past.length) {
      el.createDiv({ cls: "pn-ngroup", text: "Past" });
      drawTable(P, el, ["Date", "Meeting", "Open action items"], s.past.map(row), part);
      if (s.more) el.createDiv({ cls: "pn-sub", text: `and ${s.more} older (Meetings page)` });
    }
    if (s.bad.length) {
      el.createDiv({ cls: "pn-ngroup", text: "Date can't be read" });
      drawTable(P, el, ["Date", "Meeting", "Open action items"], s.bad.map(row), part);
    }
    archSwitch(B, "meetings", el, s.a);
    if (s.up.length || s.past.length || s.bad.length) btn(el, "+ New meeting", () => P.openNewForm("Meeting", { homes: [host] }), "pn-add");
  });
}
function knowledgePart(B, host) {
  const P = B.P;
  B.part("Knowledge", () => {
    const k = P.knowledgeOf(host), a = archSplit(B, "knowledge", k.items), r = archSplit(B, "knowledge", k.related);
    return { a: { hidden: a.hidden + r.hidden, show: a.show }, items: a.ids, rel: r.ids };
  }, (s, el, part) => {
    if (!s.items.length && !s.rel.length) emptyHint(P, el, "No knowledge yet.");
    if (s.items.length) {
      const ul = el.createEl("ul");
      for (const i of s.items) {
        const li = ul.createEl("li");
        linkTo(P, li, i);
        li.createSpan({ cls: "pn-sub", text: " " + KNOWLEDGE_LABEL[P.nameOf(i)] });
        part.shown.add(i);
      }
    }
    if (s.rel.length) {
      el.createDiv({ cls: "pn-ngroup", text: "Related knowledge" });
      const ul = el.createEl("ul");
      for (const i of s.rel) {
        const li = ul.createEl("li");
        linkTo(P, li, i);
        li.createSpan({ cls: "pn-sub", text: " " + KNOWLEDGE_LABEL[P.nameOf(i)] + " \xB7 related" });
        part.shown.add(i);
      }
    }
    archSwitch(B, "knowledge", el, s.a);
    btn(el, "+ Add knowledge", (e) => P.knowledgeMenu(e, { homes: [host] }), "pn-add");
  });
}
function projectTop(P, id) {
  const na = P.nextAction(id);
  return { na: na ? [na.id, P.titleOf(na.id), na.picked] : null, left: valOf(P, id, "left_off"), leftOn: valOf(P, id, "left_off_on", shortDate), arch: P.archived(id) };
}
function drawProjectTop(P, id, s, el) {
  const a = el.createDiv();
  a.createSpan({ cls: "pn-k", text: "Next action: " });
  if (s.na) {
    linkTo(P, a, s.na[0], s.na[1]);
    a.createSpan({ cls: "pn-sub", text: s.na[2] ? "  (picked)" : "  (worked out from the order)" });
  } else a.appendText("nothing open");
  btn(a, s.na?.[2] ? "Change or clear" : "Pick", () => P.pickNextAction(id), "pn-tbtn");
  const b = el.createDiv();
  b.createSpan({ cls: "pn-k", text: "Where I left off: " });
  if (s.left) drawVal(b, s.left);
  else b.appendText("\u2014");
  if (s.leftOn) {
    const sp = b.createSpan({ cls: "pn-sub", text: "  (" });
    drawVal(sp, s.leftOn);
    sp.appendText(")");
  }
  if (!s.arch && !Array.isArray(s.left)) btn(b, "Write", () => new TextPrompt(P, `Where I left off: ${P.titleOf(id)}`, s.left, (v) => P.writeLeftOff(id, v)).open(), "pn-tbtn");
}
function factsSpec(P, id) {
  const n = P.nameOf(id), s = { n, arch: P.archived(id), own: P.ownMark(id) };
  if (s.arch && !s.own) s.holders = P.parentsOf(id);
  if (n === "Task") {
    const homes = P.containersOf(id), pe = P.store.outEdges("SubtaskOf", id)[0];
    s.homes = homes;
    s.derived = !P.parentOf(id) && !P.store.targets("TaskIn", id).length && homes.length > 0;
    s.anc = P.ancestors(id).reverse();
    if (pe && !P.exists(pe.to)) s.gone = [pe.to, P.titleOf(pe.to, pe.text)];
    s.owners = P.ownersOf(id);
    s.notify = P.notifyOf(id);
    s.related = P.store.targets("RelatedTo", id);
    s.meeting = P.store.target("TaskFromMeeting", id);
    const c = P.counts(id);
    s.count = c.total ? `${c.done}/${c.total} subtasks done` : "";
    const pos = P.positions(id);
    s.pos = pos.map((x) => `step ${x.n} of ${x.of}${pos.length > 1 ? " in " + P.titleOf(x.owner) : ""}`).join(" \xB7 ");
    s.sb = P.splitOrBlock(id);
    s.status = !P.doneKnown(id) ? `\u26A0 done: ${P.shown(id, "done")}` : P.bad(id, "status") ? `\u26A0 ${P.shown(id, "status")}` : P.isDone(id) ? P.str(id, "status") === "cancelled" ? "cancelled" : "done" : P.str(id, "status") || "open";
    s.due = valOf(P, id, "due", fmtDate);
    s.wait = P.waitLabel(id);
    s.rel = P.store.outEdges("RelatedTo", id).filter((e) => !P.exists(e.to)).map((e) => [e.to, e.text]);
  } else if (n === "Project") {
    s.areas = P.areasOf(id);
    s.relAreas = P.relatedAreasOf(id);
    s.scope = P.bad(id, "scope") ? [P.shown(id, "scope"), true] : P.str(id, "scope") || "work";
    s.startedSet = !!P.str(id, "started") || P.bad(id, "started");
    s.started = s.startedSet ? valOf(P, id, "started", fmtDate) : P.bad(id, "created") ? "" : fmtDate((P.str(id, "created") || "").slice(0, 10));
  } else if (n === "Meeting") {
    s.date = valOf(P, id, "date", fmtDate);
    s.time = valOf(P, id, "time");
    s.homes = P.ownParentsOf(id);
    s.related = P.store.targets("RelatedTo", id);
    s.locked = P.isMeetingLocked(id) && !P.bad(id, "date");
  } else if (n === "Person") {
    s.you = P.isYou(id);
    s.bits = ["role", "org", "email", "phone"].map((k) => valOf(P, id, k)).filter((v) => v !== "");
  } else if (KNOWLEDGE.includes(n)) {
    s.homes = P.ownParentsOf(id);
    s.for = P.store.targets("KnowledgeFor", id);
    s.url = valOf(P, id, "url");
    s.path = valOf(P, id, "path");
    s.rev = valOf(P, id, "last_reviewed", fmtDate);
  }
  return s;
}
function drawFacts(P, id, s, box) {
  const n = s.n, line = box.createDiv({ cls: "pn-crumbs" }), meta = box.createDiv({ cls: "pn-pagemeta" });
  const bit = (label, fn) => {
    const sp = meta.createSpan({ cls: "pn-bit" });
    if (label) sp.createSpan({ cls: "pn-k", text: label + " " });
    fn(sp);
  };
  line.createSpan({ cls: "pn-type", text: cap(TYPE_LABEL[n]) });
  if (s.arch) {
    const t = line.createSpan({ cls: "pn-tag is-archived", text: "archived" });
    if (s.holders) t.setAttr("title", `Archived because ${s.holders.map((h) => P.titleOf(h)).join(", ")} ${s.holders.length === 1 ? "is" : "are"} archived`);
  }
  if (n === "Task") {
    if (s.homes.length) {
      line.appendText(" in ");
      s.homes.forEach((h, i) => {
        if (i) line.appendText(", ");
        linkTo(P, line, h);
      });
      if (s.derived) line.createSpan({ cls: "pn-sub", text: " (from the meeting)" });
    }
    for (const a of s.anc) {
      line.appendText(" \u203A ");
      linkTo(P, line, a);
    }
    if (s.gone) {
      line.appendText(" \u203A ");
      linkTo(P, line, s.gone[0], s.gone[1]);
    }
    if (!s.homes.length && !s.gone) line.createSpan({ cls: "pn-sub", text: " \xB7 no project or area (Warnings)" });
    bit("Status:", (sp) => sp.appendText(s.status));
    bit("Owners:", (sp) => linksTo(P, sp, s.owners, "nobody"));
    if (s.notify.length) bit("Notify when done:", (sp) => linksTo(P, sp, s.notify));
    if (s.meeting) bit("From:", (sp) => linkTo(P, sp, s.meeting));
    if (s.related.length || s.rel.length) bit("Related to:", (sp) => {
      linksTo(P, sp, s.related, "");
      for (const [x, t] of s.rel) {
        sp.appendText(" ");
        linkTo(P, sp, x, t);
      }
    });
    if (s.due) bit("Due:", (sp) => drawVal(sp, s.due));
    if (s.sb) bit(null, (sp) => sp.appendText(s.sb === "block" ? "blocks the parent" : "split of the work"));
    if (s.wait) bit(null, (sp) => sp.createSpan({ cls: "pn-tag " + (s.wait[0] === "blocked by" ? "is-blocked" : "is-wait"), text: s.wait.join(" ") }));
    if (s.count) bit(null, (sp) => sp.appendText(s.count));
    if (s.pos) bit(null, (sp) => sp.appendText(s.pos));
  }
  if (n === "Project") {
    bit("Areas:", (sp) => linksTo(P, sp, s.areas, "none"));
    if (s.relAreas.length) bit("Related areas:", (sp) => linksTo(P, sp, s.relAreas));
    bit("Scope:", (sp) => drawVal(sp, s.scope));
    bit("Started:", (sp) => {
      drawVal(sp, s.started);
      if (!s.startedSet) sp.appendText(" (created)");
    });
  }
  if (n === "Meeting") {
    bit(null, (sp) => {
      drawVal(sp, s.date);
      if (s.time) {
        sp.appendText(" ");
        drawVal(sp, s.time);
      }
    });
    bit("In:", (sp) => linksTo(P, sp, s.homes, "no project or area"));
    if (s.related.length) bit("Related to:", (sp) => linksTo(P, sp, s.related));
    bit(null, (sp) => sp.appendText(s.locked ? "planned (record opens on the day)" : "held"));
  }
  if (n === "Person") {
    if (s.you) bit(null, (sp) => sp.createSpan({ cls: "pn-tag", text: "You" }));
    if (s.bits.length) bit(null, (sp) => s.bits.forEach((b, i) => {
      if (i) sp.appendText(" \xB7 ");
      drawVal(sp, b);
    }));
  }
  if (KNOWLEDGE.includes(n)) {
    bit("In:", (sp) => linksTo(P, sp, s.homes, "no project or area"));
    if (s.for.length) bit("Related to:", (sp) => linksTo(P, sp, s.for));
    const url = s.url, path = s.path;
    if (Array.isArray(url)) bit(null, (sp) => drawVal(sp, url));
    else if (url) bit(null, (sp) => {
      const a = sp.createEl("a", { cls: "external-link", text: url, href: url });
      a.target = "_blank";
    });
    if (Array.isArray(path)) bit("Path:", (sp) => drawVal(sp, path));
    else if (path) bit("Path:", (sp) => {
      sp.createEl("code", { text: path });
      btn(sp, "Copy", async () => {
        await navigator.clipboard.writeText(path);
        new import_obsidian30.Notice("Path copied");
      }, "pn-tbtn");
    });
    if (s.rev) bit("Last reviewed:", (sp) => drawVal(sp, s.rev));
  }
  const act = box.createDiv({ cls: "pn-pageacts" });
  if (s.arch) btn(act, "Restore\u2026", () => P.restore(id), "mod-cta");
  else btn(act, "\u270E Edit", () => P.openEdit(id));
  if (n === "Task") {
    btn(act, "+ Subtask", () => new TaskForm(P, { parent: id }).open());
    if (!s.arch) btn(act, "Progress note", () => new LogModal(P, id).open());
    btn(act, "Move under\u2026", () => P.pickParent(id));
    btn(act, "Related to\u2026", () => P.pickRelated(id));
  }
  if (n === "Project" || n === "Area") {
    btn(act, "+ Task", () => new TaskForm(P, { homes: [id] }).open());
    btn(act, "+ Meeting", () => P.openNewForm("Meeting", { homes: [id] }));
    if (n === "Area") btn(act, "+ Project", () => P.openNewForm("Project", { areas: [id] }));
    btn(act, "+ Knowledge", (e) => P.knowledgeMenu(e, { homes: [id] }));
  }
  if (n === "Meeting") btn(act, "+ Action item", () => new TaskForm(P, { meeting: id }).open());
  if (n === "Person" && !s.you) btn(act, "+ Task for them", () => new TaskForm(P, { owners: [id] }).open());
  if (KNOWLEDGE.includes(n)) btn(act, "Related to\u2026", () => P.pickKnowledgeFor(id));
  btn(act, "\u22EF", (e) => P.objectMenu(id, e));
}

// src/views/Block.ts
var Block = class extends import_obsidian31.MarkdownRenderChild {
  constructor(P, el, sourcePath, mode, cfg) {
    super(el);
    this.P = P;
    this.app = P.app;
    this.mode = mode;
    this.cfg = cfg || {};
    this.id = sourcePath.split("/").pop().replace(/\.md$/, "");
    this.parts = [];
    this.lists = [];
    this.showOther = /* @__PURE__ */ new Map();
  }
  // the page's state: an object's own; a view is active, apart from the Archive page
  pageArch() {
    return this.mode === "view" ? this.P.archived(this.id) : this.P.pageKeyOf(this.id) === "archive";
  }
  onload() {
    const P = this.P;
    P.live.add(this);
    this.root = this.containerEl.createDiv({ cls: "pn-block" });
    this.root.dataset.id = this.id;
    try {
      (this.mode === "page" ? PageLayouts : ViewLayouts)(this);
    } catch (e) {
      console.error(e);
      this.root.createDiv({ cls: "pn-err", text: "This page could not be drawn: " + e.message });
    }
    this.io = new IntersectionObserver((es) => {
      if (this.dirty && es.some((e) => e.isIntersecting)) this.update();
    }, { rootMargin: "400px" });
    this.io.observe(this.root);
    this.register(() => this.io.disconnect());
    this.update(true);
  }
  onunload() {
    this.P.live.delete(this);
  }
  stateKey() {
    return null;
  }
  // a part: a heading (optional) and a body redrawn from its spec
  part(heading, spec, draw, opts = {}) {
    const wrap = this.root.createDiv({ cls: "pn-part" + (opts.cls ? " " + opts.cls : "") });
    const h = heading ? wrap.createEl(opts.h3 ? "h3" : "h2", { cls: "pn-h", text: heading }) : null;
    const body = wrap.createDiv();
    const p = { wrap, h, body, spec, draw, sig: null, shown: /* @__PURE__ */ new Set(), opts };
    this.parts.push(p);
    return p;
  }
  list(heading, cfg, opts = {}) {
    const wrap = this.root.createDiv({ cls: "pn-part" });
    if (heading) wrap.createEl("h2", { cls: "pn-h", text: heading });
    const tl = new TaskList(this.P, wrap.createDiv(), cfg, this.id);
    if (opts.hideEmpty) tl.parentBlock = () => wrap.toggle(!!tl.rowCount || !!tl.stack.length);
    this.addChild(tl);
    this.lists.push({ tl, wrap, opts });
    return tl;
  }
  update(force) {
    if (!force && !nearView(this.root)) {
      this.dirty = true;
      return;
    }
    this.dirty = false;
    if (this.mode === "view" && !this.P.exists(this.id)) return;
    DRAW.arch = this.pageArch() ? null : false;
    const broken = this.mode === "view" && this.P.store.broken.has(this.id);
    for (const l of this.lists) l.wrap.toggle(!broken && (!l.opts.hideEmpty || !!l.tl.rowCount || !!l.tl.stack.length));
    for (const p of this.parts) {
      if (broken && !p.opts.always) {
        p.wrap.hide();
        p.sig = null;
        continue;
      }
      let s;
      try {
        s = p.spec();
      } catch (e) {
        console.error(e);
        s = { err: e.message };
      }
      if (s === null || s === void 0) {
        p.wrap.hide();
        p.sig = null;
        continue;
      }
      p.wrap.show();
      const sig = JSON.stringify(s);
      if (sig === p.sig) continue;
      p.sig = sig;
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
    return this.parts.some((p) => p.shown.has(id)) || this.lists.some((l) => l.tl.wouldShow(id));
  }
};

// src/ProjectNotebook.ts
var ProjectNotebook = class extends import_obsidian32.Plugin {
  async onload() {
    this.settings = Object.assign({}, DEFAULTS, await this.loadData());
    window.__pn = this;
    this.Tx = Tx;
    this.TxRunner = TxRunner;
    this.StoreView = StoreView;
    this.log = [];
    this.lastInput = 0;
    this.ownWrites = /* @__PURE__ */ new Map();
    this.titles = /* @__PURE__ */ new Map();
    this.waiters = /* @__PURE__ */ new Map();
    this.drill = /* @__PURE__ */ new Map();
    this.history = /* @__PURE__ */ new Map();
    this.fwd = /* @__PURE__ */ new Map();
    this.leafFile = /* @__PURE__ */ new Map();
    this.leafIds = /* @__PURE__ */ new WeakMap();
    this.nextLeafId = 1;
    this.backAt = 0;
    this.fwdAt = 0;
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
    this.swapping = /* @__PURE__ */ new WeakSet();
    this.swapTries = /* @__PURE__ */ new WeakMap();
    this.debug = { failAtStep: 0, pauseAtStep: 0, pauseMs: 0 };
    this.device = this.app.loadLocalStorage("pn-device") || (() => {
      const d = "dev-" + Math.random().toString(36).slice(2, 8);
      this.app.saveLocalStorage("pn-device", d);
      return d;
    })();
    let raw = null, problems = [];
    try {
      raw = JSON.parse(await this.app.vault.adapter.read((0, import_obsidian32.normalizePath)(`${this.manifest.dir}/schema.json`)));
    } catch (e) {
      problems = [`schema.json could not be read: ${e.message}`];
    }
    if (!problems.length) problems = Schema.check(raw);
    if (problems.length) {
      this.schemaProblems = problems;
      console.error("PN schema", problems);
      new import_obsidian32.Notice(`Project Notebook did not start: its schema.json is not usable.
${problems.slice(0, 5).join("\n")}`, 0);
      return;
    }
    this.schema = new Schema(raw);
    this.store = new Store(this, this.schema);
    this.rules = new Rules(this, this.schema);
    try {
      this.journal = new Journal(this);
    } catch (e) {
      new import_obsidian32.Notice(`Project Notebook did not start: its Undo folder could not be made (${e.message}).`, 0);
      return;
    }
    this.applyBodyClasses();
    for (const t of ["pointerdown", "keydown"]) this.registerDomEvent(document, t, () => {
      this.lastInput = Date.now();
    }, { capture: true });
    this.registerView(VIEW, (leaf) => new TitledView(leaf, this));
    this.registerView(PANEL, (leaf) => new NavPanel(leaf, this));
    this.app.workspace.onLayoutReady(() => this.start());
    this.registerEvent(this.app.workspace.on("file-menu", (menu, file) => {
      if (!(file instanceof import_obsidian32.TFile) || !this.nameOf(file.basename)) return;
      const on = this.pins.includes(file.basename);
      menu.addItem((i) => i.setTitle(on ? "Unpin from the panel" : "Pin to the panel").setIcon("pin").onClick(() => this.togglePin(file.basename)));
    }));
    this.installNavTriggers();
    this.installPreviewCloser();
    const block = (mode) => (src, el, ctx) => {
      let cfg = {};
      try {
        cfg = (0, import_obsidian32.parseYaml)(src) || {};
      } catch {
      }
      ctx.addChild(new Block(this, el, ctx.sourcePath, mode, cfg));
    };
    this.registerMarkdownCodeBlockProcessor("pn-view", block("view"));
    this.registerMarkdownCodeBlockProcessor("pn-page", block("page"));
    this.registerMarkdownPostProcessor((el, ctx) => this.postProcess(el, ctx));
    this.registerEditorExtension([headingHideField(this), livePreviewTitles(this), this.aliasPickListener()]);
    this.registerEditorSuggest(new TitleLinkSuggest(this));
    this.commands();
    this.addRibbonIcon(iconOr("book-open", "folder"), "Project Notebook: Navigator", () => this.ensurePanel(true));
    this.addSettingTab(new SettingsTab(this));
  }
  async start() {
    const t0 = performance.now();
    this.store.build();
    for (const [id] of this.store.files) {
      const t = this.store.fm(id)?.title;
      if (typeof t === "string") this.titles.set(id, t);
    }
    this.registerEvent(this.app.metadataCache.on("changed", (f) => this.onChanged(f)));
    this.registerEvent(this.app.vault.on("create", (f) => {
      this.store.onCreate(f);
      this.bump();
    }));
    this.registerEvent(this.app.vault.on("delete", (f) => {
      this.store.onDelete(f);
      this.bump();
      setTimeout(() => this.refreshTrash(), 300);
    }));
    this.registerEvent(this.app.vault.on("rename", (f, old) => {
      this.store.onRename(f, old);
      this.bump();
    }));
    await this.rules.loadExceptions();
    await TxRunner.recover(this);
    try {
      Object.assign(this.nav, JSON.parse(await this.app.vault.adapter.read(`${STATE_DIR}/nav-${this.device}.json`)));
    } catch {
    }
    this.registerEvent(this.app.metadataCache.on("resolved", () => this.bump()));
    this.registerEvent(this.app.workspace.on("layout-change", () => {
      this.swapLeaves("layout-change");
      this.trackLeaves();
      this.updateLive((c) => c.dirty);
    }));
    this.registerEvent(this.app.workspace.on("active-leaf-change", () => {
      this.updateLive((c) => c.dirty);
      const a = this.mainFile()?.basename || null;
      if ([...this.panels].some((p) => p.lastActive !== a)) this.renderPanels();
    }));
    this.registerEvent(this.app.workspace.on("file-open", (f) => {
      if (this.refreshing) return;
      this.swapLeaves("file-open");
      this.trackLeaves();
      this.onOpenNav(f);
      this.renderPanels();
    }));
    await this.refreshTrash();
    this.startMs = Math.round(performance.now() - t0);
    this.swapLeaves("start");
    this.trackLeaves();
    this.bump();
    await this.loadPanelState();
    if (this.settings.setupDone) await this.ensurePages();
    await this.ensurePanel();
    if (!this.settings.setupDone) setTimeout(() => this.openSetup(), 400);
    else if (this.settings.homeAtStart) await this.openHomeAtStart();
    this.note("started", { ms: this.startMs, build: this.store.stats.buildMs, files: this.store.files.size });
  }
  onunload() {
    document.body.removeClass("pn-broken-plain");
    clearInterval(this._busyT);
  }
  commands() {
    this.globalCommands = [];
    const cmd = (id, name, fn, hotkeys) => {
      this.addCommand({ id, name, callback: fn, ...hotkeys ? { hotkeys } : {} });
      if (id !== "do") this.globalCommands.push({ id, title: name, fn });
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
    onActive("archive", "Archive or restore this note", (id) => !!this.nameOf(id) && (this.archived(id) || this.canOwnMark(id)), (id) => this.archived(id) ? this.restore(id) : this.archive(id));
    onActive("add-progress-note", "Add progress note", (id) => this.isTask(id), (id) => new LogModal(this, id).open());
    onActive("change-title", "Change title", (id) => this.fm(id)?.title != null && !!this.nameOf(id), (id) => new TextPrompt(this, "Change title", this.titleOf(id), (v) => this.changeTitle(id, v)).open());
    cmd("do", "Action palette", () => new ActionPalette(this).open(), [{ modifiers: ["Mod", "Shift"], key: "P" }]);
    cmd("jump", "Navigation palette", () => new NavigationPalette(this).open(), [{ modifiers: ["Mod"], key: "J" }]);
    cmd("check-references", "Check references", () => this.checkReferences());
    cmd("undo", "Undo last action", () => this.undoLast(), [{ modifiers: ["Mod", "Alt"], key: "Z" }]);
    cmd("redo", "Redo", () => this.redoLast(), [{ modifiers: ["Mod", "Alt", "Shift"], key: "Z" }]);
    cmd("history", "History (undo an earlier action)", () => new HistoryModal(this).open());
    cmd("go-home", "Go to Home", () => this.openId(this.page("home")));
    cmd("open-panel", "Open the Navigator", () => this.ensurePanel(true));
    onActive("toggle-pin", "Pin or unpin this note in the Navigator", (id) => !!this.nameOf(id), (id) => this.togglePin(id));
  }
  // ---------- basics ----------
  note(ev, extra) {
    this.log.push({ t: Date.now(), ev, extra });
    if (this.log.length > 800) this.log.shift();
  }
  async save() {
    await this.saveData(this.settings);
  }
  applyBodyClasses() {
    document.body.toggleClass("pn-broken-plain", !this.settings.brokenLinkCreates);
  }
  isLocal(path) {
    const own = this.ownWrites.get(path);
    return own && Date.now() - own < 3e3 || Date.now() - this.lastInput < 3e3 && document.hasFocus();
  }
  ownWrite(path) {
    const own = this.ownWrites.get(path);
    return !!own && Date.now() - own < 4e3;
  }
  mainFile() {
    return this.app.workspace.getMostRecentLeaf()?.view?.file || null;
  }
  openId(id, newTab = false) {
    const f = this.fileOf(id);
    if (f) return this.app.workspace.getLeaf(newTab ? "tab" : false).openFile(f);
    return void 0;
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
    else if (n) new NoteForm(this, n, {}, id).open();
  }
  openNewForm(name, ctx = {}) {
    if (name === "Task") new TaskForm(this, ctx).open();
    else new NoteForm(this, name, ctx).open();
  }
  openSetup() {
    new SetupModal(this).open();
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
    const n = new import_obsidian32.Notice(createFragment((d) => {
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
    const m = new import_obsidian32.Menu(), cur = this.mainFile()?.basename;
    for (const n of ["Task", "Project", "Area", "Meeting", "Person"]) m.addItem((i) => i.setTitle(cap(TYPE_LABEL[n])).onClick(() => this.openNewForm(n, this.newContext(n, cur))));
    m.addSeparator();
    for (const n of KNOWLEDGE) m.addItem((i) => i.setTitle(KNOWLEDGE_LABEL[n]).onClick(() => this.openNewForm(n, this.newContext(n, cur))));
    m.showAtMouseEvent(e);
  }
  knowledgeMenu(e, ctx) {
    if (!e) {
      this.openNewForm("Note", ctx);
      return;
    }
    const m = new import_obsidian32.Menu();
    for (const n of KNOWLEDGE) m.addItem((i) => i.setTitle(KNOWLEDGE_LABEL[n]).onClick(() => this.openNewForm(n, ctx)));
    m.showAtMouseEvent(e);
  }
  pickPerson(title, fn) {
    new PickModal(this, this.people().map((id) => ({ label: this.label(id), title: this.titleOf(id), id })), title, (it) => fn(it.isNew ? { name: it.value } : it.id), "+ New person").open();
  }
  pickPeople(project) {
    const cur = new Set(this.store.targets("ProjectPerson", project));
    new MultiPickModal(this, `People involved in ${this.titleOf(project)}`, this.people(), cur, async (picked, news) => {
      const tx = new Tx(this, `Involved people: ${this.titleOf(project)}`);
      for (const p of cur) if (!picked.has(p)) tx.detach("ProjectPerson", project, p);
      for (const p of picked) if (!cur.has(p)) tx.attach("ProjectPerson", project, p);
      for (const p of this.peopleIn(tx, news.map((name) => ({ name })))) tx.attach("ProjectPerson", project, p);
      await this.runOrShow(tx);
    }, "+ New person").open();
  }
  // One list of a note's actions: the ⋯ menu and the Action palette both read it. `group` 2 = after the separator.
  pageActions(id) {
    const n = this.nameOf(id), out = [], add = (title, fn, group = 1) => out.push({ title, fn, group });
    if (!n) return out;
    const arch = this.archived(id);
    if (!arch) add("Edit", () => this.openEdit(id));
    if (n === "Task") {
      add("Add subtask", () => new TaskForm(this, { parent: id }).open());
      if (!arch) {
        add("Add progress note", () => new LogModal(this, id).open());
        add("Cancel it", () => this.requestDone(id, true, true));
      }
      add("Move under\u2026", () => this.pickParent(id));
      if (this.parentOf(id)) add("Move to top level", () => this.moveUnder(id, null));
      add("Mark related to\u2026", () => this.pickRelated(id));
    }
    if (n === "Project") {
      add("Set next action\u2026", () => this.pickNextAction(id));
      if (!arch) add("Write where I left off", () => new TextPrompt(this, `Where I left off: ${this.titleOf(id)}`, this.fm(id).left_off || "", (v) => this.writeLeftOff(id, v)).open());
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
    const m = new import_obsidian32.Menu();
    let g = 1;
    for (const a of this.pageActions(id)) {
      if (a.group !== g) {
        m.addSeparator();
        g = a.group;
      }
      m.addItem((i) => i.setTitle(a.title).onClick(a.fn));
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
    this.bump();
    const id = f.basename, fm = this.store.fm(id);
    if (!fm || !this.nameOf(id)) return;
    if (typeof fm.title === "string" && !this.bad(id, "aliases")) {
      const t = fm.title, old = this.titles.get(id);
      this.titles.set(id, t);
      if (old !== void 0 && old !== t && t.trim()) {
        if (this.ownWrite(f.path)) this.refreshViews(id, t);
        else await this.afterOutsideTitle(id, old, t);
      }
    } else if (this.bad(id, "title")) void this.refreshViews(id, null);
    if (fm.type === "task" && !this.ownWrite(f.path) && this.isLocal(f.path) && this.doneKnown(id) && !this.bad(id, "done_date") && !this.bad(id, "status")) {
      const done = fm.done === true, needs = done ? !fm.done_date : !!fm.done_date || fm.status === "cancelled";
      if (needs) {
        const tx = new Tx(this, `Done: ${this.titleOf(id)}`, { raw: true });
        this.stampDone(tx, id, done, false);
        await this.runOrShow(tx);
      }
    }
  }
  get cacheVersion() {
    return this.store.v;
  }
  bump() {
    this.store.v++;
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
  pageText(p) {
    return `---
${(0, import_obsidian32.stringifyYaml)({ type: p.type, ...p.type === "page" ? { page: p.key } : {}, title: p.title })}---
\`\`\`pn-page
\`\`\`
`;
  }
  missingPages() {
    return PAGES.filter((p) => !(this.app.vault.getAbstractFileByPath(p.file) instanceof import_obsidian32.TFile));
  }
  async ensurePages() {
    const miss = this.missingPages();
    if (!miss.length) return;
    const tx = new Tx(this, "Put back missing pages", { raw: true });
    for (const p of miss) tx.createAt(p.file, { type: p.type, ...p.type === "page" ? { page: p.key } : {}, title: p.title }, "```pn-page\n```\n");
    const r = await this.runOrShow(tx);
    if (!r?.ok) return;
    new import_obsidian32.Notice(`Project Notebook put back: ${miss.map((p) => p.title).join(", ")}.`, 8e3);
    this.note("pages-repaired", miss.map((p) => p.file));
  }
  async runSetup(name, areas) {
    const tx = new Tx(this, this.settings.setupDone ? "Set up again (repair)" : "Set up Project Notebook", { raw: true });
    for (const p of this.missingPages()) {
      const id = tx.createAt(p.file, { type: p.type, ...p.type === "page" ? { page: p.key } : {}, title: p.title }, "```pn-page\n```\n");
    }
    let you = this.you() ? null : tx.create("Person", name, {}, PERSON_BODY);
    const have = new Set(this.ofName("Area", true).map((a) => norm(this.titleOf(a))));
    const made = [];
    for (const a of areas) {
      if (have.has(norm(a))) continue;
      have.add(norm(a));
      made.push(tx.create("Area", a, { ordered: true }, bodyFor("Area", "")));
    }
    if (!tx.isEmpty()) {
      const r = await this.run(tx);
      if (!r?.ok) return false;
    }
    if (you) this.settings.you = you;
    const first = !this.settings.setupDone;
    this.settings.setupDone = true;
    await this.save();
    if (!await this.app.vault.adapter.exists(STATE_DIR)) await this.app.vault.adapter.mkdir(STATE_DIR);
    if (!await this.app.vault.adapter.exists(`${STATE_DIR}/exceptions.json`)) await this.rules.saveExceptions();
    this.store.v++;
    this.bump();
    this.note("setup", { first, pages: tx.changes.size, areas: made.length });
    await this.ensurePanel(true);
    await this.openId(this.page("home"));
    const what = [...tx.changes.values()].map((c) => c.kind === "create" ? typeof c.fm.title === "string" ? c.fm.title : c.id : null).filter(Boolean);
    new import_obsidian32.Notice(first ? `Set up. You = ${name}. Start with \u201C+ New\u201D in the Navigator.` : what.length ? `Made: ${what.join(", ")}.` : "Everything was already there.", 8e3);
    return true;
  }
  // ---------- the integrity check: every constraint over the whole vault ----------
  checkReferences() {
    const t0 = performance.now(), rows = [], add = (id, rule, what, act) => rows.push({ id, rule, what, act });
    const tx = new Tx(this, "check"), v = tx.view(), objects = [...this.store.files.keys()].filter((id) => this.nameOf(id) || this.isLinkNote(id));
    const edges = [];
    for (const l of this.store.contrib.values()) edges.push(...l);
    const ctx = { objects: objects.filter((id) => this.nameOf(id)), newEdges: edges };
    for (const r of this.rules.constraintsList) {
      let ps = [];
      try {
        ps = r.check(v, tx, ctx);
      } catch (e) {
        console.error(e);
      }
      for (const p of ps) if (!p.missing) add(p.id, r.id, p.message);
    }
    for (const [id, paths] of this.store.dupIds) add(id, "C-unique-id", `${paths.length} files share the ID ${id}: ${paths.join(", ")}`);
    const missing = /* @__PURE__ */ new Map();
    for (const e of edges) {
      const end = e.via && !this.exists(e.from) ? e.from : e.to === null ? null : !this.exists(e.to) && !this.schema.singletons[e.to] ? e.to : void 0;
      if (end === void 0) continue;
      const key = end || "text:" + e.text, other = end === e.from ? e.to : e.via ? this.store.resolve(this.fm(e.via)?.from)?.to || e.from : e.from;
      if (!missing.has(key)) missing.set(key, { end, text: e.text, uses: [] });
      missing.get(key).uses.push(`${REL_LABEL[e.rel] || e.rel}: ${this.titleOf(other)}`);
    }
    for (const [key, m] of missing) {
      const inT = m.end && this.trash.has(m.end), name = m.end ? this.titleOf(m.end, m.text) : `\u201C${m.text}\u201D`, uses = [...new Set(m.uses)];
      rows.push({ id: key, label: `${name}${inT ? " (deleted)" : ""}`, rule: "C-link-ends-exist", what: `${inT ? "In .trash" : "Cannot be found"}; ${plural(uses.length, "link")} still point${uses.length === 1 ? "s" : ""} at it: ${uses.slice(0, 8).join("; ")}${uses.length > 8 ? "; \u2026" : ""}`, act: inT ? ["Restore", () => this.restoreId(m.end)] : null });
    }
    for (const [src, m] of Object.entries(this.app.metadataCache.unresolvedLinks)) for (const target of Object.keys(m)) {
      const id = src.split("/").pop().replace(/\.md$/, "");
      if (missing.has(target) || edges.some((e) => (e.via || e.from) === id && (e.text === target || e.to === target))) continue;
      add(id, "link", `[[${target}]] cannot be found`, this.trash.has(target) ? ["Restore", () => this.restoreId(target)] : null);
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
    new ReportModal(this, out, ms, objects.length).open();
    return out.map((r) => ({ id: r.id, rule: r.rule, what: r.what, act: r.act?.[0] || null }));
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
            const y = fmTxt ? (0, import_obsidian32.parseYaml)(fmTxt[1]) : null;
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
    const ad = this.app.vault.adapter, origPath = this.pathForId(id), re = new RegExp(`^${esc(id)}( \\d+)?\\.md$`);
    const list = await ad.exists(".trash") ? (await ad.list(".trash")).files : [];
    const cands = list.filter((p) => re.test(p.split("/").pop()));
    if (!cands.length) {
      new import_obsidian32.Notice(`Could not restore ${id}: not in .trash`);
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
      new import_obsidian32.Notice("Could not restore: a file with that name exists again");
      return { ok: false };
    }
    const tx = new Tx(this, `Restore ${this.trashTitle(id) || id}`, { raw: true });
    tx.createAt(origPath, {}, "");
    const c = tx.changes.get(id);
    const text = await ad.read(best);
    const fp = fmPart(text);
    c.fm = fp ? (0, import_obsidian32.parseYaml)(fp.replace(/^---\n/, "").replace(/\n---\n?$/, "")) || {} : {};
    c.body = text.slice(fp.length);
    const r = await this.runOrShow(tx);
    if (!r?.ok) return { ok: false };
    try {
      await ad.remove(best);
    } catch {
    }
    await this.refreshTrash();
    new import_obsidian32.Notice(`Restored ${this.titleOf(id)}`);
    return { ok: true };
  }
  // ---------- our note view ----------
  swapLeaves(why) {
    if (!this.settings.ownView || this.viewBroken) return;
    const ws = this.app.workspace;
    ws.iterateAllLeaves((leaf) => {
      const root = leaf.getRoot();
      if (root === ws.leftSplit || root === ws.rightSplit) return;
      const v = leaf.view;
      if (!v || v.getViewType() !== "markdown" || !v.file || this.swapping.has(leaf)) return;
      this.swapping.add(leaf);
      const st = leaf.getViewState();
      leaf.setViewState({ ...st, type: VIEW, state: { ...st.state, pnSwap: true } }, leaf.getEphemeralState()).then(() => {
        if (leaf.view?.getViewType() === VIEW) {
          this.swapTries.delete(leaf);
          return;
        }
        const n = (this.swapTries.get(leaf) || 0) + 1;
        this.swapTries.set(leaf, n);
        if (n > 3) {
          this.swapTries.delete(leaf);
          this.viewFailed("the view did not take");
          return;
        }
        setTimeout(() => this.swapLeaves("retry"), 250 * n);
      }).catch((e) => this.viewFailed(e)).finally(() => this.swapping.delete(leaf));
    });
  }
  viewFailed(e) {
    console.error("PN view", e);
    if (this.viewBroken) return;
    this.viewBroken = true;
    new import_obsidian32.Notice("Project Notebook: its note view did not open, so notes stay in Obsidian's own view until a restart.", 0);
  }
  async setOwnView(on) {
    this.settings.ownView = on;
    await this.save();
    if (on) {
      this.viewBroken = false;
      this.swapLeaves("setting");
      return;
    }
    const leaves = [];
    this.app.workspace.iterateAllLeaves((l) => {
      if (l.view?.getViewType() === VIEW) leaves.push(l);
    });
    for (const l of leaves) {
      const st = l.getViewState();
      await l.setViewState({ ...st, type: "markdown", state: { ...st.state, pnSwap: void 0 } }, l.getEphemeralState());
    }
  }
  async refreshViews(id, t) {
    const f = this.fileOf(id);
    if (!f) return;
    for (let i = 0; i < 40 && t != null && this.titleOf(id) !== t; i++) await sleep(50);
    const leaves = [];
    this.app.workspace.iterateAllLeaves((l) => {
      if (l.view instanceof TitledView && l.view.file === f) leaves.push(l);
    });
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
        await leaf.setViewState({ ...st, state: { ...st.state, pnSwap: true } }, es);
        if (active) this.app.workspace.setActiveLeaf(leaf, { focus: false });
      } catch (e) {
        console.error(e);
      }
    }
    undocumented("U1", this.app.workspace).updateTitle?.();
    this.app.workspace.iterateAllLeaves((l) => {
      const v = l.view;
      if (v instanceof import_obsidian32.MarkdownView && v.getMode() === "preview" && v.file !== f) v.previewMode.rerender(true);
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
      else this.fwdAt = Date.now();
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
    const fwd = this.settings.restoreOnBack && Date.now() - this.fwdAt < 1500;
    this.app.workspace.iterateRootLeaves((leaf) => {
      const id = this.leafId(leaf), file = leaf.view?.file?.path || null, prev = this.leafFile.get(id);
      if (file === prev) return;
      changed = true;
      this.leafFile.set(id, file);
      const hist = this.history.get(id) || [];
      this.history.set(id, hist);
      const fw = this.fwd.get(id) || [];
      this.fwd.set(id, fw);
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
      this.fwdAt = 0;
    }
    if (restored.length) this.updateLive((c) => restored.some((p) => c.stateKey?.()?.startsWith(p)));
  }
  // ---------- Reading view: bare links show the title; the heading that repeats the title hidden; "+ Add progress note" under Log ----------
  postProcess(el, ctx) {
    for (const a of el.querySelectorAll("a.internal-link[data-href]")) this.titleLink(a);
    const id = ctx.sourcePath.split("/").pop().replace(/\.md$/, ""), t = this.str(id, "title");
    if (t != null) {
      for (const h of el.querySelectorAll("h1")) if (h.textContent.trim() === t.trim()) h.addClass("pn-title-h1");
    }
    if (!this.isTask(id)) return;
    const lh = [...el.querySelectorAll("h2")].find((h) => h.textContent.trim() === "Log");
    if (lh && !el.querySelector(".pn-addlog")) {
      const b = createEl("button", { cls: "pn-addlog", text: "+ Add progress note" });
      b.onclick = (e) => {
        e.preventDefault();
        new LogModal(this, id).open();
      };
      lh.insertAdjacentElement("afterend", b);
    }
  }
  // §4a U14: Obsidian draws a bare [[ID]] as the ID (and [[ID#Heading]] as "ID > Heading"); those words become the
  // title. Words typed by hand ([[ID|this task]]) are left as written.
  titleLink(a) {
    const href = a.getAttribute("data-href") || "", i = href.indexOf("#"), path = i < 0 ? href : href.slice(0, i), sub = i < 0 ? "" : href.slice(i + 1);
    const words = (a.textContent || "").trim(), target = path.split("/").pop();
    if (words !== href && words !== path && !(sub && words === `${path} > ${sub}`)) return;
    const t = this.titleOf(target);
    if (t === target) return;
    a.setText(sub ? `${t} \u203A ${sub}` : t);
  }
  // a link picked in Obsidian's own [[ list by an ALIAS gets the title as its words (setting)
  aliasPickListener() {
    return import_view2.EditorView.updateListener.of((u) => {
      if (!u.docChanged || this.settings.aliasPickObsidian) return;
      const fixes = [];
      for (const tr of u.transactions) {
        if (!(tr.annotation(import_state2.Transaction.userEvent) || "").startsWith("input.autocomplete")) continue;
        tr.changes.iterChanges((fa, ta, fb, tb, ins) => {
          if (!ins.length) return;
          const line = u.state.doc.lineAt(Math.min(fb, u.state.doc.length));
          for (const m of line.text.matchAll(/\[\[([^\]|#\n]+)(#[^\]|\n]*)?\|([^\]\n]+)\]\]/g)) {
            const s0 = line.from + m.index, e0 = s0 + m[0].length;
            if (e0 < fb || s0 > tb) continue;
            const id = m[1].split("/").pop(), fm = this.fm(id), title = this.str(id, "title");
            if (title == null || this.bad(id, "aliases")) continue;
            const words = m[3], al = arr(fm.aliases).map(String);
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
    let shown = null;
    this.app.workspace.iterateRootLeaves((l) => {
      if (!shown && l.view?.file === h) shown = l;
    });
    if (shown) {
      this.app.workspace.setActiveLeaf(shown, { focus: true });
      return;
    }
    const cur = this.app.workspace.getMostRecentLeaf();
    await (cur && !cur.view?.file ? cur : this.app.workspace.getLeaf("tab")).openFile(h);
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
    if (!id || !this.nameOf(id)) return;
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
Object.assign(ProjectNotebook.prototype, TaskModel, ObjectModel);
var ProjectNotebook_default = ProjectNotebook;
