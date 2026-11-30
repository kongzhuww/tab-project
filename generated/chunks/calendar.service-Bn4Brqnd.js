import { t as C, w as se } from "./module-state-BLQnoWPq.js";
import { t as f, a as fe, c as ye, i as Me, p as qe, b as Ue } from "./todoist.service-BaOAilfB.js";
import { r as M, a as Be } from "./vendor-vue-DVLQ1yru.js";
import { w as z } from "./window-manager.store-6wO0iUxg.js";
import { t as te } from "./_plugin-vue_export-helper-DKoq6ovA.js";
import { openTodoistTask as Je } from "./task-navigation-CfVH5-Ze.js";
const G = M({
  monthTitle: "",
  summary: "Todoist 截止日期",
  selectedDate: "",
  detailDate: "",
  detailCount: "",
  cells: [],
  detailTasks: [],
  detailEvents: [],
  dropDate: ""
});
let A = {}, Oe = !1;
function Ze(t) {
  Object.assign(G, t, {
    cells: t.cells ? [...t.cells] : G.cells,
    detailTasks: t.detailTasks ? [...t.detailTasks] : G.detailTasks,
    detailEvents: t.detailEvents ? [...t.detailEvents] : G.detailEvents
  });
}
function Qe(t) {
  A = Object.freeze({ ...t });
}
function Xe(t) {
  const e = Object.freeze({ ...t });
  return A = e, () => {
    A === e && (A = {});
  };
}
function et(t) {
  Oe = t;
}
function $e(t) {
  G.dropDate = String(t || "");
}
function tt(t) {
  A.selectDate?.(t);
}
function st() {
  A.previousMonth?.();
}
function ot() {
  A.nextMonth?.();
}
function it() {
  A.goToday?.();
}
function nt() {
  A.closeDetail?.();
}
async function at(t, e) {
  await A.dropTask?.(t, e);
}
function rt(t, e = !1) {
  A.openTask?.(t, e);
}
function ct(t) {
  $e(t), A.highlightDrop?.(t);
}
const je = Object.freeze({
  update: Ze,
  setActions: Qe,
  attachActions: Xe,
  setMounted: et,
  setDropDate: $e,
  selectDate: tt,
  previousMonth: st,
  nextMonth: ot,
  goToday: it,
  closeDetail: nt,
  dropTask: at,
  openTask: rt,
  highlightDrop: ct,
  get snapshot() {
    return G;
  },
  get active() {
    return Oe;
  }
}), dt = M({ labels: [] });
let Pe = {}, We = !1, ge = 0, U;
function lt() {
  ge++, U?.abort(), U = void 0;
}
const Ae = "todoist_labels_cache_v1";
function me(t) {
  dt.labels = t.map((e) => ({ ...e }));
}
async function ut(t = !1) {
  if (!C.active) return;
  if (!t && typeof localStorage < "u")
    try {
      const i = localStorage.getItem(Ae);
      if (i) {
        const n = JSON.parse(i);
        if (Array.isArray(n) && n.length > 0) {
          me(n);
          return;
        }
      }
    } catch {
    }
  lt();
  const e = new AbortController();
  U = e;
  const o = ge, s = C.session;
  try {
    const i = await f.getLabels(e.signal);
    if (!e.signal.aborted && o === ge && s === C.session && C.active && Array.isArray(i)) {
      const n = i.map((a) => ({ id: a.id, name: a.name }));
      if (me(n), typeof localStorage < "u")
        try {
          localStorage.setItem(Ae, JSON.stringify(n));
        } catch {
        }
    }
  } catch {
    e.signal.aborted || console.warn("[Todoist Labels] Cloud refresh failed.");
  } finally {
    U === e && (U = void 0);
  }
}
function ht(t) {
  Pe = Object.freeze({ ...t });
}
function ft(t) {
  We = t;
}
function gt(t, e) {
  Pe.startDrag?.(t, e);
}
const Lt = Object.freeze({
  update: me,
  refresh: ut,
  setActions: ht,
  setMounted: ft,
  startDrag: gt,
  get active() {
    return We;
  }
});
function K(t = /* @__PURE__ */ new Date()) {
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}
const Ne = "todoist_local_completed_tasks_v1";
function Ge() {
  try {
    const t = JSON.parse(localStorage.getItem(Ne) || "{}");
    return !t || typeof t != "object" || Array.isArray(t) ? {} : Object.fromEntries(Object.entries(t).filter(([, e]) => e && typeof e == "object" && typeof e.id == "string" && typeof e.content == "string"));
  } catch {
    return {};
  }
}
function mt(t) {
  localStorage.setItem(Ne, JSON.stringify(t));
}
function pe(t) {
  const e = t.completedAt || t.completed_at || t.completed_date, o = new Date(e || "");
  return Number.isFinite(o.getTime()) ? K(o) : "";
}
function we(t, e = ye()) {
  const o = t._taskRaw || t.raw || t, s = String(t.task_id || t.id), i = t.description || o.description || "", n = t.startDate || e(s, i), a = o.due?.datetime || o.due?.date || t.dueDate || "";
  let c = qe(n || a);
  if (!n && /T.*(?:Z|[+-]\d{2}:?\d{2})$/i.test(a)) {
    const r = new Date(a);
    Number.isFinite(r.getTime()) && (c = {
      date: K(r),
      time: `${String(r.getHours()).padStart(2, "0")}:${String(r.getMinutes()).padStart(2, "0")}`
    });
  }
  return {
    id: s,
    content: t.content || "未命名任务",
    completed: typeof t.completed == "boolean" ? t.completed : Me(t),
    priority: t.priority || 1,
    labels: t.labels || [],
    raw: o,
    scheduledDate: c.date,
    time: c.time,
    dueText: o.due?.string || o.due?.date || "",
    thumbUrl: i.match(/!\[.*?\]\(((?:https?:\/\/|data:image\/)[^\s\)]+)\)/)?.[1]
  };
}
let R = [], F = 0, P = "", Le = !1, Y = !1;
const L = /* @__PURE__ */ new Map(), B = /* @__PURE__ */ new Set(), Te = "todoist_calendar_cache_v1";
function pt() {
  if (!Le && (Le = !0, !(typeof localStorage > "u")))
    try {
      const t = localStorage.getItem(Te);
      if (!t) return;
      const e = JSON.parse(t);
      if (!e || typeof e != "object") return;
      if (Array.isArray(e.activeTasks) && Number.isFinite(e.savedAt) && e.savedAt > 0 && (R = e.activeTasks, F = e.savedAt, P = typeof e.savedDay == "string" ? e.savedDay : ""), Array.isArray(e.history))
        for (const o of e.history)
          Array.isArray(o) && typeof o[0] == "string" && o[1] && Array.isArray(o[1].items) && L.set(o[0], o[1]);
    } catch {
    }
}
function xe() {
  if (!(typeof localStorage > "u"))
    try {
      const t = [...L.entries()].slice(-14);
      localStorage.setItem(Te, JSON.stringify({
        savedAt: F,
        savedDay: P,
        activeTasks: R,
        history: t
      }));
    } catch {
    }
}
const k = M({
  collapsed: !1,
  selectedDate: K(),
  badgeText: "Todoist",
  monthLabel: "",
  yearLabel: "",
  cells: [],
  agendaTitle: "",
  todoItems: [],
  todoLoading: !1,
  emptyText: "",
  writeError: ""
}), ne = /* @__PURE__ */ new Set();
let ve = 0, W;
function H() {
  ve++, W?.abort(), W = void 0, k.todoLoading = !1;
}
function q() {
  const t = k, e = ye(), o = R.filter((r) => !Me(r)).map((r) => we(r, e)), s = t.selectedDate, i = new Map(t.todoItems.map((r, u) => [r.id, u])), n = Object.values(Ge()).filter((r) => !B.has(r.id)), a = /* @__PURE__ */ new Map();
  for (const r of [...L.get(s)?.items || [], ...n])
    !B.has(r.id) && (r.scheduledDate || pe(r)) === s && a.set(r.id, r);
  for (const r of o) r.scheduledDate === s && a.set(r.id, r);
  t.todoItems = [...a.values()].sort((r, u) => {
    const m = i.get(r.id), h = i.get(u.id);
    return m !== void 0 && h !== void 0 ? m - h : m !== void 0 ? -1 : h !== void 0 ? 1 : (r.time || "").localeCompare(u.time || "");
  }), t.agendaTitle = s === K() ? te("todoist.calendar.todayTasks") : te("todoist.calendar.dateTasks", { date: s });
  const c = /* @__PURE__ */ new Map();
  for (const r of [...Array.from(L.values()).flatMap((u) => u.items), ...n, ...o]) {
    const u = r.scheduledDate || pe(r);
    u && (c.has(u) || c.set(u, /* @__PURE__ */ new Set()), c.get(u).add(r.id));
  }
  for (const r of t.cells)
    r.itemCount = c.get(r.date)?.size || 0, r.hasDot = r.itemCount > 0, r.title = r.itemCount ? te("todoist.calendar.cellTaskCount", { date: r.date, count: r.itemCount }) : r.date;
}
const V = {
  state: k,
  cancelReads: H,
  invalidateReads() {
    if (H(), Y = !0, F = 0, P = "", L.clear(), B.clear(), typeof localStorage < "u")
      try {
        localStorage.removeItem(Te);
      } catch {
      }
  },
  setCollapsed(t) {
    k.collapsed = t;
  },
  toggleCollapsed() {
    this.setCollapsed(!k.collapsed), this.dispatch("toggle-collapsed", k.collapsed);
  },
  recordTaskCompletion(t, e) {
    H(), F = 0;
    const o = String(t.task_id || t.id), s = Ge();
    if (e) {
      B.delete(o);
      const i = we(t);
      s[o] = { ...i, scheduledDate: t.scheduledDate || i.scheduledDate, completed: !0, completedAt: (/* @__PURE__ */ new Date()).toISOString() }, R = R.filter((n) => String(n.id) !== o);
    } else
      B.add(o), delete s[o], R.some((i) => String(i.id) === o) || R.push({ ...t.raw || t._taskRaw || t, id: o, checked: !1, is_completed: !1, completed: !1 });
    try {
      mt(s);
    } catch {
      k.writeError = "完成状态的本机记录未保存，请核对。";
    }
    L.clear(), q();
  },
  async loadTodosForDate(t, e = !1) {
    if (!C.active || C.pendingWrites) return;
    pt(), H();
    const o = new AbortController();
    W = o;
    const s = ve, i = C.session;
    t ||= K();
    const n = K(), a = () => !o.signal.aborted && s === ve && i === C.session && C.active && k.selectedDate === t && !C.pendingWrites;
    k.selectedDate = t, k.emptyText = "", q();
    const c = e || Y || !F || P !== n, r = L.get(t), u = e || Y || !r || P !== n;
    if (!c && !u) {
      k.todoLoading = !1, W === o && (W = void 0);
      return;
    }
    k.todoLoading = !0;
    try {
      if (c) {
        const m = await f.listCalendarTasks(o.signal);
        if (!a()) return;
        R = m, F = Date.now(), P = n, Y = !1, xe(), q();
      }
      if (u) {
        const m = /* @__PURE__ */ new Date(`${t}T00:00:00`);
        m.setDate(m.getDate() + 1);
        try {
          const h = await f.getCompletedTasks({ since: (/* @__PURE__ */ new Date(`${t}T00:00:00`)).toISOString(), until: m.toISOString(), limit: 200 }, o.signal);
          if (!a()) return;
          const v = h.items.filter((l) => pe(l) === t).map((l) => ({
            ...we(l),
            completed: !0,
            completedAt: l.completed_at
          }));
          L.set(t, { items: v, savedAt: Date.now() }), L.size > 42 && L.delete(L.keys().next().value), P = n, Y = !1, xe();
        } catch (h) {
          a() && (k.emptyText = "完成历史：" + fe(h) + " 现有任务保留。");
        }
      }
      a() && q();
    } catch (m) {
      a() && (k.emptyText = fe(m) + " 当前日期的已有数据保留。");
    } finally {
      a() && (k.todoLoading = !1), W === o && (W = void 0);
    }
  },
  async toggleTodoItem(t) {
    if (C.pendingWrites) return;
    const e = !t.completed;
    k.writeError = "", await se(async () => {
      H();
      try {
        if (await f.toggleTaskCompletion(t.id, e), this.recordTaskCompletion(t, e), f.invalidateWorkspaceSnapshots(), e)
          for (const o of d.columns) o.tasks = o.tasks.filter((s) => String(s.id) !== t.id);
        else C.active && await ke.loadWorkspace(void 0, void 0, !0);
      } catch {
        k.writeError = "完成状态保存未确认，请刷新核对；未自动重试。";
      }
    });
  },
  updateTaskTitle(t, e) {
    const o = R.find((i) => String(i.id) === String(t));
    o && (o.content = e);
    const s = k.todoItems.find((i) => i.id === String(t));
    s && (s.content = e);
  },
  updateState(t) {
    const e = k.selectedDate;
    Object.assign(k, t), q(), t.selectedDate && t.selectedDate !== e && this.loadTodosForDate(t.selectedDate);
  },
  onAction(t) {
    return ne.add(t), () => {
      ne.delete(t);
    };
  },
  dispatch(t, e) {
    for (const o of ne)
      try {
        o(t, e);
      } catch {
        k.emptyText = "日历操作未完成，请重新打开。";
      }
  }
}, d = M({
  accountConfigured: null,
  loading: !1,
  movingTaskId: null,
  moveMessage: "",
  moveError: !1,
  moveNeedsRefresh: !1,
  emptyText: "",
  view: typeof localStorage < "u" && localStorage.getItem("todoist_last_active_view") || "inbox",
  activeProjectId: "",
  activeProjectName: "",
  projects: [],
  columns: [],
  addingSection: !1,
  activeComposerSectionId: null,
  availableLabels: []
}), ae = /* @__PURE__ */ new Set();
let Se = 0, J;
function re() {
  Se++, J?.abort(), J = void 0, d.loading = !1;
}
const ke = {
  updateState(t) {
    Object.assign(d, t);
  },
  setLoading(t) {
    d.loading = t, t && (d.emptyText = "");
  },
  setColumns(t) {
    d.columns = [...t], t.length > 0 && (d.emptyText = "");
  },
  onAction(t) {
    return ae.add(t), () => {
      ae.delete(t);
    };
  },
  async loadWorkspace(t, e, o = !1) {
    if (!C.active) return;
    if (d.movingTaskId) {
      d.moveMessage = "位置已在本页移动，正在后台保存；完成后可刷新看板。";
      return;
    }
    re();
    const s = new AbortController();
    J = s;
    const i = C.session, n = Se, a = () => !s.signal.aborted && C.active && i === C.session && n === Se, c = t || d.view || typeof localStorage < "u" && localStorage.getItem("todoist_last_active_view") || "inbox", r = e || (c === "projects" ? d.activeProjectId || f.getActiveProjectId() : void 0), u = c !== d.view || c === "projects" && r !== d.activeProjectId;
    if (d.view = c, typeof localStorage < "u")
      try {
        localStorage.setItem("todoist_last_active_view", c);
      } catch {
      }
    if (typeof chrome < "u" && chrome.storage?.local)
      try {
        chrome.storage.local.set({ todoist_last_active_view: c });
      } catch {
      }
    const m = (v) => {
      if (!a()) return;
      const l = ye(), w = {
        ...v,
        projects: v.projects.map((g) => ({ ...g })),
        availableLabels: [...v.availableLabels || []],
        columns: v.columns.map((g) => ({
          ...g,
          _groupRaw: g._groupRaw ? { ...g._groupRaw } : void 0,
          tasks: g.tasks.map((S) => ({
            ...S,
            startDate: l(S.id, S.description),
            labels: S.labels ? [...S.labels] : void 0,
            _taskRaw: S._taskRaw ? {
              ...S._taskRaw,
              labels: [...S._taskRaw.labels || []],
              due: S._taskRaw.due ? { ...S._taskRaw.due } : null
            } : void 0
          }))
        }))
      };
      d.moveNeedsRefresh = !1, !d.movingTaskId && d.moveError && (d.moveMessage = "", d.moveError = !1), this.updateState({
        ...w,
        view: c,
        loading: !1,
        emptyText: w.readWarning || (w.columns.length ? "" : "暂无待办任务")
      }), window.LogicWeaverTodoistMainWorkspace?.updateState?.({
        title: c === "projects" ? "项目" : c === "today" ? "今天" : "收件箱"
      });
    }, h = o ? null : f.getFastSnapshot(c, r);
    h && h.columns && h.columns.length > 0 ? m(h) : u && !d.columns.length ? (this.updateState({ columns: [], emptyText: "", activeProjectId: r || "" }), this.setLoading(!0)) : d.columns.length || this.setLoading(!0);
    try {
      if (await f.initToken(), !a()) return;
      if (d.accountConfigured = !!f.getToken().trim(), !d.accountConfigured) {
        this.updateState({ loading: !1, columns: [], projects: [], availableLabels: [], emptyText: "" });
        return;
      }
      let v = null;
      if (!h && !o) {
        const w = await f.getCachedWorkspaceData(c, r);
        if (!a()) return;
        w && Array.isArray(w.columns) && w.columns.length > 0 && (v = w, m(w), this.setLoading(!1));
      }
      const l = await f.loadWorkspaceData(c, r, o, s.signal);
      l !== h && l !== v && m(l);
    } catch (v) {
      a() && (this.setLoading(!1), this.updateState({ emptyText: fe(v) }));
    } finally {
      J === s && (J = void 0);
    }
  },
  async moveTask(t, e, o) {
    const s = d, i = (p) => (s.moveMessage = p, s.moveError = !0, !1);
    if (!C.active || s.movingTaskId) return !1;
    if (s.moveNeedsRefresh) return i("上次保存结果未确认，请先刷新看板核对；未重复提交。");
    const n = s.columns.find((p) => p.tasks.some((T) => T.id === t)), a = n?.tasks.find((p) => p.id === t);
    if (!n || !a || a.completed || t.startsWith("optimistic-")) return i("任务尚未保存或已完成，不能移动。");
    if (o === t) return !0;
    const c = s.view, r = s.activeProjectId, u = s.columns, m = n.tasks.indexOf(a), h = n.tasks[m + 1]?.id, v = n.tasks[m - 1]?.id, l = {
      dueDate: a.dueDate,
      dueText: a.dueText,
      dueString: a.dueString,
      isDueToday: a.isDueToday,
      isOverdue: a.isOverdue
    }, w = c === "today", g = w && !e.projectId;
    if (e.dueDate && (!w || e.dueDate !== (/* @__PURE__ */ new Date()).toLocaleDateString("en-CA")))
      return i("这里只支持将逾期任务拖到今天；其他日期请使用日期设置。");
    if (!e.dueDate && e.sectionId === void 0) return i("目标板块未就绪，未提交移动。");
    if (!e.dueDate && !e.projectId && !g) return i("目标项目未就绪，未提交移动。");
    const S = e.dueDate ? s.columns.find((p) => p.sectionId === "today") : g ? s.columns.find((p) => p.sectionId === e.sectionId) : s.columns.find((p) => p.projectId === e.projectId && p.sectionId === e.sectionId), y = e.dueDate ? n.sectionId !== "today" : !g && (String(a._taskRaw?.project_id || n.projectId || "") !== e.projectId || String(a._taskRaw?.section_id || n.sectionId || "") !== e.sectionId);
    if (!y && n === S && o === void 0 && n.tasks[n.tasks.length - 1]?.id === t) return !0;
    if (g && e.sectionId === "overdue" && n.sectionId !== "overdue")
      return i("逾期是日期汇总，不是板块，不能把未逾期任务拖成逾期。");
    const I = o ? S?.tasks.find((p) => p.id === o) : void 0;
    if (g && !S || o && !I)
      return i("目标板块或任务已改变，请重新拖动。");
    const O = y && !g ? "" : String(a._taskRaw?.parent_id || ""), Ce = e.projectId || String(a._taskRaw?.project_id || n.projectId || ""), Ye = e.projectId ? e.sectionId : String(a._taskRaw?.section_id || "");
    if (I && !w && String(I._taskRaw?.parent_id || "") !== O)
      return i("不能通过平面看板改变任务的父子关系，请在 Todoist 中调整。");
    const Ie = (S?.tasks || []).filter((p) => p.id !== t && (w || String(p._taskRaw?.parent_id || "") === O)), be = I ? Ie.findIndex((p) => p.id === I.id) + 1 : Ie.length + 1;
    if (S && be < 1) return i("目标任务位置已改变，请重试拖动。");
    s.movingTaskId = t, s.moveMessage = "位置已在本页移动，正在后台保存…", s.moveError = !1, re(), f.invalidateWorkspaceSnapshots();
    let oe = !1, x, Z = !1, Q = !1;
    const _e = () => u === s.columns && c === s.view && r === s.activeProjectId, ie = (p) => {
      if (!_e()) return !1;
      const T = s.columns.find((D) => D.tasks.some((E) => E.id === t)), b = T?.tasks.find((D) => D.id === t) || (Z && Q ? a : void 0);
      if (!b) return !1;
      let j = e.dueDate ? s.columns.find((D) => D.sectionId === "today") : g ? s.columns.find((D) => D.sectionId === e.sectionId) : s.columns.find((D) => D.projectId === e.projectId && D.sectionId === e.sectionId);
      const X = !j && w && !g;
      if (X && (j = n), !j && g) return !1;
      if (T && T.tasks.splice(T.tasks.indexOf(b), 1), x) {
        const D = { ...b._taskRaw };
        for (const E of ["project_id", "section_id", "parent_id", "child_order", "day_order", "due"])
          Object.prototype.hasOwnProperty.call(x, E) && (D[E] = x[E]);
        b._taskRaw = D;
      }
      if (e.dueDate && (b.dueDate = x?.due?.date || e.dueDate, b.dueText = "今天", b.dueString = x?.due?.string || e.dueDate, b.isDueToday = !0, b.isOverdue = !1), j) {
        const D = X ? Math.min(m, j.tasks.length) : p && o ? j.tasks.findIndex((E) => E.id === o) : -1;
        j.tasks.splice(D < 0 ? j.tasks.length : D, 0, b);
      }
      return Q = !j, !0;
    }, He = () => {
      if (!Z || !_e() || !s.columns.includes(n)) return !1;
      const p = s.columns.find((D) => D.tasks.some((E) => E.id === t)), T = p?.tasks.find((D) => D.id === t) || (Q ? a : void 0);
      if (!T) return !1;
      p && p.tasks.splice(p.tasks.indexOf(T), 1);
      const b = h ? n.tasks.findIndex((D) => D.id === h) : -1, j = v ? n.tasks.findIndex((D) => D.id === v) : -1, X = b >= 0 ? b : j >= 0 ? j + 1 : Math.min(m, n.tasks.length);
      return n.tasks.splice(X, 0, T), e.dueDate && T.dueDate === e.dueDate && T.dueText === "今天" && T.dueString === e.dueDate && T.isDueToday && !T.isOverdue && Object.assign(T, l), Q = !1, !0;
    };
    try {
      return await se(async () => {
        try {
          if (Z = ie(!0), !Z) throw new Error("看板已改变");
          if (y) {
            if (x = e.dueDate ? await f.setTaskDueDate(t, e.dueDate) : await f.moveTask(t, { projectId: e.projectId, sectionId: e.sectionId }), e.dueDate && String(x?.due?.date || "").slice(0, 10) !== e.dueDate)
              throw new Error("截止日期回复未确认");
            oe = !0;
          }
          if (S && (!y || o)) {
            const T = await f.reorderTask(t, be, w);
            if (Ce && String(T.project_id) !== Ce || String(T.section_id || "") !== Ye || String(T.parent_id || "") !== O)
              throw oe = !1, new Error("任务位置在保存期间发生变化，请刷新核对");
            x = { ...x, ...T };
          }
          const p = ie(!0);
          return s.moveMessage = p ? "" : "任务位置已保存；看板已切换，请手动刷新核对。", !0;
        } catch {
          if (s.moveNeedsRefresh = !0, oe)
            return ie(!1), i("板块移动已确认，但排序未确认；保留已确认板块，请刷新核对，未自动重试。");
          const p = He();
          return i(p ? "本页显示已恢复到拖动前；云端保存结果未确认，请刷新核对，未自动重试。" : "云端保存结果未确认；看板已改变，请刷新核对，未自动重试。");
        }
      });
    } finally {
      f.invalidateWorkspaceSnapshots(), s.movingTaskId = null;
    }
  },
  dispatch(t, e) {
    const o = String(e?.taskId || e?.task?.id || e?.id || (typeof e == "string" ? e : ""));
    if (d.movingTaskId === o && (t.startsWith("update-task-") || t === "toggle-task" || t === "delete-task-submit"))
      return !1;
    if (t === "move-task-to-project")
      return this.moveTask(String(e?.taskId || ""), {
        projectId: String(e?.targetProjectId || ""),
        sectionId: ""
      });
    if (t === "create-task")
      d.activeComposerSectionId = d.columns[0]?.sectionId ?? "";
    else if (t === "refresh")
      this.loadWorkspace(d.view, d.activeProjectId, !0);
    else if (t === "switch-project") {
      const s = String(e?.id || e || "");
      this.loadWorkspace("projects", s);
    } else if (t === "create-project-submit") {
      const s = String(e || "").trim();
      s && f.createProject(s).then((i) => {
        this.loadWorkspace("projects", i?.id ? String(i.id) : void 0);
      }).catch((i) => console.error("[Todoist] Create project error:", i));
    } else if (t === "rename-project-submit") {
      const s = String(e?.projectId || ""), i = String(e?.newName || "").trim();
      s && i && f.renameProject(s, i).then(() => {
        this.loadWorkspace("projects", s);
      }).catch((n) => console.error("[Todoist] Rename project error:", n));
    } else if (t === "delete-project-submit") {
      const s = String(e?.projectId || e || "");
      s && f.deleteProject(s).then(() => {
        this.loadWorkspace("projects");
      }).catch((i) => console.error("[Todoist] Delete project error:", i));
    } else if (t === "add-section-submit") {
      const s = String(typeof e == "string" ? e : e?.name || "").trim(), i = String(
        (typeof e == "object" && e?.projectId ? e.projectId : "") || d.activeProjectId || d.columns.find((n) => n.projectId)?.projectId || f.getActiveProjectId() || ""
      );
      s && i && f.createSection(s, i).then(() => {
        this.loadWorkspace(d.view, i, !0);
      }).catch((n) => console.error("[Todoist] Create section error:", n));
    } else if (t === "rename-section") {
      const s = String(e?.sectionId || ""), i = String(e?.newName || "").trim();
      if (i)
        if (s)
          f.renameSection(s, i).then(() => {
            this.loadWorkspace(d.view, d.activeProjectId, !0);
          }).catch((n) => console.error("[Todoist] Rename section error:", n));
        else {
          f.setDefaultSectionName(i);
          const n = d.columns.find((a) => !a.sectionId);
          n && (n.title = i), this.loadWorkspace(d.view, d.activeProjectId, !0);
        }
    } else if (t === "delete-section") {
      const s = String(e?.sectionId || e || "");
      if (s) {
        const i = d.columns.findIndex((a) => String(a.sectionId) === s);
        let n;
        i !== -1 && (n = d.columns[i], d.columns.splice(i, 1)), f.deleteSection(s).then(() => {
          this.loadWorkspace(d.view, d.activeProjectId, !0);
        }).catch((a) => {
          console.error("[Todoist] Delete section error:", a), n && i !== -1 && d.columns.splice(i, 0, n), d.moveError = !0, d.moveMessage = `删除板块失败: ${a?.message || "网络请求异常"}`, typeof window < "u" && window.LogicWeaverNotifications?.error?.("Todoist", `删除板块失败: ${a?.message || "网络或权限错误"}`);
        });
      }
    } else if (t === "add-task-submit") {
      let s = String(e?.content || "").trim();
      const i = e?.view || d.view || "inbox";
      let n = e?.projectId || e?.group?.projectId || void 0, a = e?.sectionId !== void 0 ? e.sectionId : e?.group?.sectionId, c = e?.dueDate, r = e?.dueText, u = e?.dueString;
      if (!c && !u && s) {
        const h = Ue(s);
        h && (c = h.date, r = h.label + (h.time ? ` ${h.time}` : ""), u = h.time ? `${h.date} ${h.time}` : h.date, s = h.cleanTitle || s);
      }
      i === "projects" ? n || (n = d.activeProjectId || void 0) : i === "today" && !c && !u && (u = "today", c = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10), r = "今天");
      const m = a || void 0;
      if (s) {
        const h = `optimistic-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`, v = {
          id: h,
          content: s,
          completed: !1,
          priority: 1,
          labels: [],
          dueDate: c || "",
          dueText: r || (c ? c.slice(5) : u === "today" ? "今天" : ""),
          dueString: u || c || "",
          isOverdue: !1
        };
        let l = d.columns.find((y) => !!(e?.group && y === e.group || a !== void 0 && y.sectionId === a));
        !l && d.columns.length > 0 && (l = d.columns[0]), l && l.tasks.push(v);
        const w = Array.isArray(e?.attachments) ? e.attachments : [];
        w.length > 0 && (v.description = w.map((y) => `![${y.file_name}](${y.file_url})`).join(`

`));
        const g = {
          content: s,
          project_id: n,
          section_id: m
        };
        return c ? g.due_date = c : u && (g.due_string = u), (w.length > 0 ? f.createTaskWithAttachments({
          ...g,
          attachments: w
        }) : f.createTask(g)).then((y) => {
          if (y && y.id) {
            v.id = String(y.id), v._taskRaw = y, y.url && (v.url = y.url);
            try {
              f.updateLocalCacheOnTaskCreated(y, i, n, l?.sectionId);
            } catch {
            }
          }
          return !0;
        }).catch((y) => {
          if (console.error("[Todoist] Create task error:", y), l) {
            const I = l.tasks.findIndex((O) => O.id === h);
            I >= 0 && l.tasks.splice(I, 1);
          }
          return typeof window < "u" && window.LogicWeaverNotifications?.fetch?.("Todoist", "任务创建未确认，请核对；没有自动重试。"), !1;
        });
      }
    } else if (t === "toggle-task") {
      const s = String(e?.taskId || e?.task?.id || e?.id || e || "");
      for (const i of d.columns) {
        const n = i.tasks.findIndex((a) => String(a.id) === s);
        if (n >= 0) {
          const a = i.tasks[n], c = !a.completed;
          re(), f.invalidateWorkspaceSnapshots(), a.completed = c, c && i.tasks.splice(n, 1), se(async () => {
            V.recordTaskCompletion(a, c), f.getToken() && await f.toggleTaskCompletion(s, c);
          }).catch(async () => {
            a.completed = !c, c && d.columns.includes(i) && !i.tasks.some((r) => r.id === s) && i.tasks.splice(Math.min(n, i.tasks.length), 0, a), V.recordTaskCompletion(a, !c), d.emptyText = "任务完成状态保存失败，请重试。";
          });
          break;
        }
      }
    } else if (t === "update-task-title") {
      const s = String(e?.taskId || e?.task?.id || e?.id || ""), i = String(e?.content !== void 0 ? e.content : e?.newContent || "");
      for (const n of d.columns) {
        const a = n.tasks.find((c) => String(c.id) === s);
        if (a && i) {
          a.content = i, f.getToken() && f.updateTask(s, { content: i });
          break;
        }
      }
    } else if (t === "update-task-desc") {
      const s = String(e?.taskId || ""), i = String(e?.description || "");
      for (const n of d.columns) {
        const a = n.tasks.find((c) => String(c.id) === s);
        if (a) {
          a.description = i, f.getToken() && f.updateTask(s, { description: i });
          break;
        }
      }
    } else if (t === "delete-task-submit") {
      const s = String(e?.taskId || e || "");
      for (const i of d.columns) {
        const n = i.tasks.findIndex((a) => String(a.id) === s);
        if (n !== -1) {
          i.tasks.splice(n, 1), f.getToken() && f.deleteTask(s);
          break;
        }
      }
    }
    for (const s of ae)
      try {
        s(t, e);
      } catch (i) {
        console.error(`[TodoistTaskList] Handler error for action ${t}:`, i);
      }
  }
}, wt = typeof localStorage < "u" && localStorage.getItem("todoist_last_active_view") || "inbox", Fe = M({ view: wt });
let De = {}, Ve = !1;
function ze(t) {
  if (Fe.view = t, typeof localStorage < "u")
    try {
      localStorage.setItem("todoist_last_active_view", t);
    } catch {
    }
}
function vt(t) {
  De = Object.freeze({ ...t });
}
function St(t) {
  Ve = t;
}
async function Dt(t) {
  ze(t), await ke.loadWorkspace(t), De.switchView && await De.switchView(t);
}
const xt = Be(Fe), Et = Object.freeze({
  update: ze,
  setActions: vt,
  setMounted: St,
  switchView: Dt,
  get active() {
    return Ve;
  }
}), $ = M({
  get isOpen() {
    return C.visible;
  },
  set isOpen(t) {
    C.visible = t;
  },
  title: "收件箱",
  isSaving: !1,
  timerMinutes: 30,
  labelCount: 0,
  isCalendarOpen: !0,
  isLabelPopoverOpen: !1
}), ce = /* @__PURE__ */ new Set(), Rt = {
  get state() {
    return $;
  },
  updateState(t) {
    Object.assign($, t);
  },
  open() {
    z.open("todoist");
  },
  close() {
    return z.close("todoist");
  },
  minimize() {
    z.minimize("todoist");
  },
  refresh() {
    ke.loadWorkspace(void 0, void 0, !0);
  },
  // Compatibility bridge only; there is no remote order-save implementation.
  save() {
    this.dispatch("save");
  },
  toggleCalendar() {
    $.isCalendarOpen = !$.isCalendarOpen, this.dispatch("toggle-calendar", { isOpen: $.isCalendarOpen });
  },
  toggleLabelPopover() {
    $.isLabelPopoverOpen = !$.isLabelPopoverOpen;
  },
  onAction(t) {
    return ce.add(t), () => {
      ce.delete(t);
    };
  },
  dispatch(t, e) {
    for (const o of ce) o(t, e);
  }
}, Ke = M({ visible: !1, active: !1 }), de = M({
  get isOpen() {
    return Ke.visible;
  },
  title: "任务日历",
  summary: "Todoist 截止日期",
  statusText: "",
  isLoading: !1
});
let N;
const _ = {
  get state() {
    return de;
  },
  get ready() {
    return !!N && Ke.active;
  },
  attach(t) {
    return N = t, () => {
      N === t && (N = void 0);
    };
  },
  updateState(t) {
    Object.assign(de, t);
  },
  open() {
    z.open("calendar");
  },
  close() {
    z.close("calendar");
  },
  refresh() {
    return this.ready ? N.refresh() : (this.setStatusText("请先打开日历并等待窗口就绪。"), Promise.resolve(!1));
  },
  goToday() {
    if (!this.ready) {
      this.setStatusText("请先打开日历并等待窗口就绪。");
      return;
    }
    N.goToday();
  },
  openTodoist() {
    z.open("todoist");
  },
  setStatusText(t) {
    de.statusText = t;
  }
}, Ee = "todoistCalendarCacheV1", le = "googleCalendarDayLineCacheV1", ee = "googleCalendarSessionTokenV1", ue = "https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.calendarlist.readonly", yt = [
  "calendar.month.1",
  "calendar.month.2",
  "calendar.month.3",
  "calendar.month.4",
  "calendar.month.5",
  "calendar.month.6",
  "calendar.month.7",
  "calendar.month.8",
  "calendar.month.9",
  "calendar.month.10",
  "calendar.month.11",
  "calendar.month.12"
];
function Tt(t) {
  const e = yt[t];
  return e ? te(e) : "";
}
function Re(t) {
  return typeof window.storageGet == "function" ? window.storageGet(t) : new Promise((e) => {
    typeof chrome < "u" && chrome?.storage?.local?.get ? chrome.storage.local.get(t, e) : e({});
  });
}
async function he(t) {
  if (typeof chrome > "u" || !chrome.storage?.local) throw new Error("日历缓存存储不可用");
  await chrome.storage.local.set(t);
}
class kt {
  constructor() {
    this.todoistTasks = [], this.currentMonth = new Date((/* @__PURE__ */ new Date()).getFullYear(), (/* @__PURE__ */ new Date()).getMonth(), 1), this.selectedDate = "", this.dropDate = "", this.todoistSavedAt = 0, this.isTodoistLoading = !1, this.googleCalendars = [], this.googleEvents = [], this.googleLinks = {}, this.googleSavedAt = 0, this.googleRangeStart = "", this.googleRangeEnd = "", this.isGoogleConnected = !1, this.isGoogleLoading = !1, this.isGoogleSyncing = !1, this.googleLastError = null, this.googleWaiters = [], this.initialized = !1, this.initialization = null, this.todoistLoad = null, this.taskRevision = 0, this.taskReadSequence = 0, this.taskWrites = /* @__PURE__ */ new Set(), this.initControllers();
  }
  init() {
    return this.initialization ? this.initialization : this.initialized ? Promise.resolve() : (this.initialization = this.initializeData().then(() => {
      this.initialized = !0;
    }).finally(() => {
      this.initialization = null;
    }), this.initialization);
  }
  async initializeData() {
    try {
      const o = (await Re([le]))?.[le];
      o && Array.isArray(o.events) && (this.googleCalendars = o.calendars || [], this.googleEvents = o.events || [], this.googleSavedAt = Number(o.savedAt || 0), this.googleRangeStart = String(o.rangeStart || ""), this.googleRangeEnd = String(o.rangeEnd || ""), this.googleEvents.length > 0 && (this.isGoogleConnected = !0));
    } catch (e) {
      console.warn("[CalendarService] Failed to load Google Calendar cache", e);
    }
    this.publishCalendarViews(), this.loadGoogleCalendarRange(!1, !1).catch(() => {
    });
  }
  initControllers() {
    V.onAction(async (e, o) => {
      if (e === "init")
        try {
          this.syncSidebarToVue();
        } catch {
          _.setStatusText("日历初始化未完成，请稍后重新打开。");
        }
      else if (e === "toggle-collapsed") {
        const s = V.state.collapsed;
        V.setCollapsed(s);
        try {
          localStorage.setItem("lw_todoist_cal_collapsed", s ? "1" : "0");
        } catch {
        }
      } else if (e === "today")
        this.goToday();
      else if (e === "prev-month")
        this.changeMonth(-1, !1);
      else if (e === "next-month")
        this.changeMonth(1, !1);
      else if (e === "prev-year")
        this.currentMonth = new Date(this.currentMonth.getFullYear() - 1, this.currentMonth.getMonth(), 1), this.publishCalendarViews();
      else if (e === "next-year")
        this.currentMonth = new Date(this.currentMonth.getFullYear() + 1, this.currentMonth.getMonth(), 1), this.publishCalendarViews();
      else if (e === "select-date")
        this.selectedDate = o, this.publishCalendarViews();
      else if (e === "drop-task") {
        const { taskId: s, date: i } = o;
        this.highlightDrop(""), await this.assignTaskToDate(s, i);
      }
    });
  }
  dateKey(e) {
    const o = e.getFullYear(), s = String(e.getMonth() + 1).padStart(2, "0"), i = String(e.getDate()).padStart(2, "0");
    return `${o}-${s}-${i}`;
  }
  friendlyDate(e) {
    const o = /* @__PURE__ */ new Date(`${e}T00:00:00`);
    return Number.isFinite(o.getTime()) ? o.toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric", weekday: "long" }) : e;
  }
  async loadGoogleCalendarClientId() {
    const e = await Re(["gmailOAuthClientId"]);
    let o = String(e.gmailOAuthClientId || "").trim();
    if (!o && typeof chrome < "u" && chrome.runtime?.getURL)
      try {
        const s = await fetch(chrome.runtime.getURL("gmail-oauth-client.local.json"), { cache: "no-store" });
        if (s.ok) {
          const i = await s.json();
          o = String(i.clientId || "").trim();
        }
      } catch {
      }
    return o;
  }
  async googleCalendarToken(e = !1) {
    if (typeof chrome > "u" || !chrome.storage?.local) return "";
    const s = (await chrome.storage.local.get(ee))[ee];
    if (s?.token && s.scope === ue && Number(s.expiresAt || 0) > Date.now() + 3e4)
      return s.token;
    const i = await this.loadGoogleCalendarClientId();
    if (!/^\d+-[\w-]+\.apps\.googleusercontent\.com$/i.test(i))
      throw new Error("请先在设置中填写 Google OAuth Client ID");
    const n = new URL("https://accounts.google.com/o/oauth2/v2/auth"), a = crypto.randomUUID();
    n.searchParams.set("client_id", i), n.searchParams.set("redirect_uri", chrome.identity.getRedirectURL("google")), n.searchParams.set("response_type", "token"), n.searchParams.set("scope", ue), n.searchParams.set("include_granted_scopes", "true"), n.searchParams.set("prompt", e ? "consent" : "none"), n.searchParams.set("state", a);
    const c = await chrome.identity.launchWebAuthFlow({ url: n.href, interactive: e });
    if (!c) throw new Error(e ? "Google 授权已取消" : "Google 日历尚未连接");
    const r = new URLSearchParams(new URL(c).hash.replace(/^#/, ""));
    if (r.get("state") !== a) throw new Error("Google 授权状态校验失败");
    if (r.get("error")) throw new Error(r.get("error_description") || r.get("error") || "");
    const u = r.get("access_token");
    if (!u) throw new Error("Google 没有返回日历访问令牌");
    return await chrome.storage.local.set({
      [ee]: {
        token: u,
        scope: ue,
        expiresAt: Date.now() + Math.max(300, Number(r.get("expires_in") || 3600)) * 1e3
      }
    }), u;
  }
  async googleCalendarApi(e, o = {}, s = !1) {
    const i = await this.googleCalendarToken(s);
    if (!i) return null;
    const n = await fetch(`https://www.googleapis.com/calendar/v3${e}`, {
      ...o,
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${i}`,
        Accept: "application/json",
        ...o.body ? { "Content-Type": "application/json" } : {},
        ...o.headers || {}
      }
    });
    if (n.status === 401 && typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.remove(ee), !n.ok) {
      const a = await n.json().catch(() => ({}));
      throw new Error(a?.error?.message || `Google Calendar API ${n.status}`);
    }
    return n.status === 204 ? null : n.json();
  }
  visibleMonthRange() {
    const e = new Date(this.currentMonth.getFullYear(), this.currentMonth.getMonth(), 1), o = (e.getDay() + 6) % 7, s = new Date(e);
    s.setDate(e.getDate() - o), s.setHours(0, 0, 0, 0);
    const i = new Date(s);
    return i.setDate(s.getDate() + 42), { start: s, end: i, startKey: this.dateKey(s), endKey: this.dateKey(i) };
  }
  async loadGoogleCalendarRange(e = !1, o = !1) {
    if (this.isGoogleLoading)
      return await new Promise((n) => this.googleWaiters.push(n)), o && !this.isGoogleConnected ? this.loadGoogleCalendarRange(e, !0) : this.isGoogleConnected;
    const s = this.visibleMonthRange();
    if (!e && this.isGoogleConnected && Date.now() - this.googleSavedAt < 15 * 6e4)
      return !0;
    this.isGoogleLoading = !0, this.googleLastError = null;
    let i = !1;
    try {
      if (!await this.googleCalendarToken(o)) throw new Error("Google 日历未授权");
      const c = ((await this.googleCalendarApi(
        "/users/me/calendarList?showDeleted=false&showHidden=false&maxResults=250"
      ))?.items || []).filter(
        (u) => u.selected !== !1 && u.accessRole !== "freeBusyReader"
      ), r = [];
      for (const u of c)
        try {
          const m = new URLSearchParams({
            singleEvents: "true",
            orderBy: "startTime",
            showDeleted: "false",
            maxResults: "250",
            timeMin: s.start.toISOString(),
            timeMax: s.end.toISOString()
          });
          ((await this.googleCalendarApi(`/calendars/${encodeURIComponent(u.id)}/events?${m}`))?.items || []).forEach((v) => {
            r.push({
              ...v,
              _calendarId: u.id,
              _calendarName: u.summary || "Google 日历",
              _calendarColor: u.backgroundColor || "#2563eb",
              _calendarAccessRole: u.accessRole || "reader"
            });
          });
        } catch {
        }
      this.googleCalendars = c, this.googleEvents = r, this.googleSavedAt = Date.now(), this.googleRangeStart = s.startKey, this.googleRangeEnd = s.endKey, this.isGoogleConnected = !0, await he({
        [le]: {
          calendars: this.googleCalendars,
          events: this.googleEvents,
          savedAt: this.googleSavedAt,
          rangeStart: this.googleRangeStart,
          rangeEnd: this.googleRangeEnd
        }
      }), this.publishCalendarViews(), i = !0;
    } catch (n) {
      this.googleLastError = n, this.googleEvents.length || (this.isGoogleConnected = !1), this.publishCalendarViews();
    } finally {
      this.isGoogleLoading = !1, this.googleWaiters.splice(0).forEach((n) => n());
    }
    return i;
  }
  googleEventsForDate(e) {
    return this.googleEvents.filter((o) => {
      if (!o || o.status === "cancelled") return !1;
      if (o.start?.date)
        return e >= o.start.date && e < String(o.end?.date || o.start.date);
      const s = new Date(o.start?.dateTime || ""), i = new Date(o.end?.dateTime || o.start?.dateTime || "");
      if (!Number.isFinite(s.getTime())) return !1;
      const n = /* @__PURE__ */ new Date(`${e}T00:00:00`), a = new Date(n);
      return a.setDate(n.getDate() + 1), s < a && (Number.isFinite(i.getTime()) ? i : s) > n;
    }).sort((o, s) => {
      const i = o.start?.dateTime ? new Date(o.start.dateTime).getTime() : 0, n = s.start?.dateTime ? new Date(s.start.dateTime).getTime() : 0;
      return i - n;
    });
  }
  tasksForDate(e) {
    return this.todoistTasks.filter((o) => !o || o.is_completed || !!(o.due?.is_recurring || o.due?.recurring || /every|daily|weekly|monthly|yearly|weekday|weekends|每|工作日|周期/i.test(String(o.due?.string || ""))) ? !1 : String(o.due?.date || o.due?.datetime || "").slice(0, 10) === e);
  }
  loadTodoistCalendar(e = !1, o) {
    return o?.aborted ? Promise.resolve(!1) : this.taskWrites.size ? (_.setStatusText("截止日期正在提交，未开始刷新。"), Promise.resolve(!1)) : !o && this.todoistLoad ? this.todoistLoad : !e && this.todoistTasks.length && Date.now() - this.todoistSavedAt < 2 * 6e4 ? (this.publishCalendarViews(), Promise.resolve(!0)) : o ? this.readTodoistCalendar(o) : (this.todoistLoad = this.readTodoistCalendar().finally(() => {
      this.todoistLoad = null;
    }), this.todoistLoad);
  }
  async readTodoistCalendar(e) {
    const o = this.taskRevision, s = ++this.taskReadSequence, i = () => !e?.aborted && s === this.taskReadSequence && o === this.taskRevision;
    this.isTodoistLoading = !0, _.updateState({ isLoading: !0, statusText: "正在读取 Todoist 任务…" });
    try {
      const { todoistService: n } = await import("./todoist.service-BaOAilfB.js").then((c) => c.e);
      if (!i()) return !1;
      const a = await n.listCalendarTasks(e);
      if (!i()) return !1;
      if (!Array.isArray(a)) throw new Error("任务返回格式无效");
      this.todoistTasks = a, this.todoistSavedAt = Date.now();
      try {
        await he({
          [Ee]: { tasks: this.todoistTasks, savedAt: this.todoistSavedAt }
        });
      } catch {
        return i() && _.setStatusText("任务已读取，但本地缓存保存失败。"), !1;
      }
      return i() && _.setStatusText("任务已刷新。"), i();
    } catch {
      return i() && _.setStatusText("任务读取失败，请检查 Todoist 连接；原列表已保留。"), !1;
    } finally {
      s === this.taskReadSequence && (this.isTodoistLoading = !1, _.updateState({ isLoading: !1 })), i() && this.publishCalendarViews();
    }
  }
  async assignTaskToDate(e, o) {
    const s = String(e || "").trim(), i = /* @__PURE__ */ new Date(o + "T00:00:00Z");
    return !s || !/^\d{4}-\d{2}-\d{2}$/.test(o) || !Number.isFinite(i.getTime()) || i.toISOString().slice(0, 10) !== o ? (_.setStatusText("任务或截止日期无效，未提交。"), null) : this.taskWrites.has(s) ? (_.setStatusText("此任务正在提交，请等待结果；未重复发送。"), null) : (this.taskWrites.add(s), ++this.taskRevision, se(async () => {
      try {
        const { todoistService: n } = await import("./todoist.service-BaOAilfB.js").then((r) => r.e), a = await n.setTaskDueDate(s, o);
        if (!a || String(a.id) !== s) throw new Error("任务更新结果未确认");
        const c = this.todoistTasks.findIndex((r) => String(r.id) === s);
        c >= 0 ? this.todoistTasks[c] = a : this.todoistTasks.push(a), this.todoistSavedAt = Date.now(), this.publishCalendarViews();
        try {
          await he({
            [Ee]: { tasks: this.todoistTasks, savedAt: this.todoistSavedAt }
          }), _.setStatusText("Todoist 截止日期已更新。");
        } catch {
          _.setStatusText("Todoist 已更新，但本地缓存保存失败；不要重复提交。");
        }
        return a;
      } catch {
        return _.setStatusText("截止日期更新未确认；请核对 Todoist，未自动重试。"), null;
      } finally {
        ++this.taskRevision, this.taskWrites.delete(s);
      }
    }));
  }
  selectDate(e) {
    this.selectedDate === e ? this.selectedDate = "" : this.selectedDate = e, this.publishCalendarViews();
  }
  changeMonth(e, o = !0) {
    this.currentMonth = new Date(this.currentMonth.getFullYear(), this.currentMonth.getMonth() + e, 1), this.selectedDate = "", this.publishCalendarViews(), o && this.loadGoogleCalendarRange(!1, !1).catch(() => {
    });
  }
  goToday() {
    const e = /* @__PURE__ */ new Date();
    this.currentMonth = new Date(e.getFullYear(), e.getMonth(), 1), this.selectedDate = this.dateKey(e), this.publishCalendarViews();
  }
  closeDetail() {
    this.selectedDate = "", this.publishCalendarViews();
  }
  highlightDrop(e) {
    this.dropDate = String(e || ""), je.setDropDate(this.dropDate);
  }
  openTask(e, o = !1) {
    const s = this.todoistTasks.find((i) => String(i.id) === String(e));
    s && (o ? window.open(s.url || `https://app.todoist.com/app/task/${s.id}`, "_blank", "noopener,noreferrer") : Je(String(s.id)));
  }
  publishCalendarViews() {
    const e = this.currentMonth.getFullYear(), o = this.currentMonth.getMonth(), i = (new Date(e, o, 1).getDay() + 6) % 7, n = new Date(e, o, 1 - i), a = this.dateKey(/* @__PURE__ */ new Date()), c = [];
    for (let l = 0; l < 42; l++) {
      const w = new Date(n);
      w.setDate(n.getDate() + l);
      const g = this.dateKey(w), S = this.tasksForDate(g), I = (this.isGoogleConnected ? this.googleEventsForDate(g) : []).length, O = S.length > 0 || I > 0;
      c.push({
        date: g,
        day: w.getDate(),
        taskCount: S.length,
        outside: w.getMonth() !== o,
        today: g === a,
        selected: g === this.selectedDate,
        hasDot: O,
        title: I || S.length ? `${this.friendlyDate(g)} · ${I} 项日程${S.length ? ` · ${S.length} 个任务` : ""}` : `${this.friendlyDate(g)} · 拖入任务设置截止日期`
      });
    }
    const r = this.selectedDate ? this.tasksForDate(this.selectedDate) : [], u = `${this.todoistTasks.filter((l) => l.due?.date && !l.due?.is_recurring).length} 个特定截止日任务 · 拖放可同步 Todoist`, m = this.selectedDate || a, v = (this.isGoogleConnected ? this.googleEventsForDate(m) : []).map((l) => ({
      id: l.id || String(Math.random()),
      time: l.start?.date ? "全天" : new Date(l.start?.dateTime || "").toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: !1 }),
      summary: l.summary || "（无标题）",
      subtitle: l.location || l._calendarName || "Google 日历",
      htmlLink: l.htmlLink || "",
      color: l._calendarColor || "var(--accent)"
    }));
    v.sort((l, w) => {
      const g = (l.time || "").replace(/[^\d:]/g, ""), S = (w.time || "").replace(/[^\d:]/g, "");
      return g.localeCompare(S);
    }), je.update({
      monthTitle: this.currentMonth.toLocaleDateString("zh-CN", { year: "numeric", month: "long" }),
      summary: u,
      selectedDate: this.selectedDate,
      detailDate: this.selectedDate ? this.friendlyDate(this.selectedDate) : "",
      detailCount: this.selectedDate ? `${v.length ? `${v.length} 项日程 · ` : ""}${r.length} 个任务` : "",
      dropDate: this.dropDate,
      cells: c,
      detailTasks: r.map((l) => ({
        id: String(l.id),
        content: String(l.content || "未命名任务"),
        description: String(l.description || ""),
        labels: Array.isArray(l.labels) ? l.labels.map(String) : [],
        priority: Number(l.priority || 1),
        url: String(l.url || `https://app.todoist.com/app/task/${l.id}`)
      })),
      detailEvents: v
    }), _.updateState({ summary: u }), this.syncSidebarToVue();
  }
  syncSidebarToVue() {
    const e = this.currentMonth.getFullYear(), o = this.currentMonth.getMonth(), i = (new Date(e, o, 1).getDay() + 6) % 7, n = this.dateKey(/* @__PURE__ */ new Date()), a = this.selectedDate || n, c = Array.from({ length: 42 }, (r, u) => {
      const m = new Date(e, o, 1 - i + u), h = this.dateKey(m);
      return {
        date: h,
        dayNumber: m.getDate(),
        isOutside: m.getMonth() !== o,
        isToday: h === n,
        isSelected: h === a,
        itemCount: 0,
        title: h,
        hasDot: !1
      };
    });
    V.updateState({
      badgeText: "Todoist",
      monthLabel: Tt(o),
      yearLabel: String(e),
      cells: c,
      selectedDate: a
    });
  }
}
const Mt = new kt();
export {
  je as a,
  Et as b,
  Mt as c,
  V as d,
  ke as e,
  _ as f,
  Rt as g,
  $ as h,
  xt as i,
  re as j,
  d as k,
  k as l,
  H as m,
  lt as n,
  Lt as t
};
