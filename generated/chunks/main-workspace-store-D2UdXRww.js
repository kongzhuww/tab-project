import { a as D, w as ee, t as B } from "./_plugin-vue_export-helper-5cqEDKY9.js";
import { t as l, a as te, c as re, i as ve, p as Te, b as je } from "./todoist.service-BjNzJkCH.js";
import { r as ae } from "./vendor-vue-B7rxKSVJ.js";
import { w as U } from "./api-client-DteWo2O4.js";
function M(e = /* @__PURE__ */ new Date()) {
  return `${e.getFullYear()}-${String(e.getMonth() + 1).padStart(2, "0")}-${String(e.getDate()).padStart(2, "0")}`;
}
const he = "todoist_local_completed_tasks_v1";
function we() {
  try {
    const e = JSON.parse(localStorage.getItem(he) || "{}");
    return !e || typeof e != "object" || Array.isArray(e) ? {} : Object.fromEntries(Object.entries(e).filter(([, t]) => t && typeof t == "object" && typeof t.id == "string" && typeof t.content == "string"));
  } catch {
    return {};
  }
}
function De(e) {
  localStorage.setItem(he, JSON.stringify(e));
}
function oe(e) {
  const t = e.completedAt || e.completed_at || e.completed_date, r = new Date(t || "");
  return Number.isFinite(r.getTime()) ? M(r) : "";
}
function se(e, t = re()) {
  const r = e._taskRaw || e.raw || e, o = String(e.task_id || e.id), s = e.description || r.description || "", i = e.startDate || t(o, s), n = r.due?.datetime || r.due?.date || e.dueDate || "";
  let d = Te(i || n);
  if (!i && /T.*(?:Z|[+-]\d{2}:?\d{2})$/i.test(n)) {
    const c = new Date(n);
    Number.isFinite(c.getTime()) && (d = {
      date: M(c),
      time: `${String(c.getHours()).padStart(2, "0")}:${String(c.getMinutes()).padStart(2, "0")}`
    });
  }
  return {
    id: o,
    content: e.content || "未命名任务",
    completed: typeof e.completed == "boolean" ? e.completed : ve(e),
    priority: e.priority || 1,
    labels: e.labels || [],
    raw: r,
    scheduledDate: d.date,
    time: d.time,
    dueText: r.due?.string || r.due?.date || "",
    thumbUrl: s.match(/!\[.*?\]\(((?:https?:\/\/|data:image\/)[^\s\)]+)\)/)?.[1]
  };
}
let O = [], P = 0, W = "", me = !1, N = !1;
const C = /* @__PURE__ */ new Map(), H = /* @__PURE__ */ new Set(), ce = "todoist_calendar_cache_v1";
function ye() {
  if (!me && (me = !0, !(typeof localStorage > "u")))
    try {
      const e = localStorage.getItem(ce);
      if (!e) return;
      const t = JSON.parse(e);
      if (!t || typeof t != "object") return;
      if (Array.isArray(t.activeTasks) && Number.isFinite(t.savedAt) && t.savedAt > 0 && (O = t.activeTasks, P = t.savedAt, W = typeof t.savedDay == "string" ? t.savedDay : ""), Array.isArray(t.history))
        for (const r of t.history)
          Array.isArray(r) && typeof r[0] == "string" && r[1] && Array.isArray(r[1].items) && C.set(r[0], r[1]);
    } catch {
    }
}
function pe() {
  if (!(typeof localStorage > "u"))
    try {
      const e = [...C.entries()].slice(-14);
      localStorage.setItem(ce, JSON.stringify({
        savedAt: P,
        savedDay: W,
        activeTasks: O,
        history: e
      }));
    } catch {
    }
}
const k = ae({
  collapsed: !1,
  selectedDate: M(),
  badgeText: "Todoist",
  monthLabel: "",
  yearLabel: "",
  cells: [],
  agendaTitle: "",
  todoItems: [],
  todoLoading: !1,
  emptyText: "",
  writeError: ""
}), Z = /* @__PURE__ */ new Set();
let ie = 0, R;
function $() {
  ie++, R?.abort(), R = void 0, k.todoLoading = !1;
}
function F() {
  const e = k, t = re(), r = O.filter((c) => !ve(c)).map((c) => se(c, t)), o = e.selectedDate, s = new Map(e.todoItems.map((c, m) => [c.id, m])), i = Object.values(we()).filter((c) => !H.has(c.id)), n = /* @__PURE__ */ new Map();
  for (const c of [...C.get(o)?.items || [], ...i])
    !H.has(c.id) && (c.scheduledDate || oe(c)) === o && n.set(c.id, c);
  for (const c of r) c.scheduledDate === o && n.set(c.id, c);
  e.todoItems = [...n.values()].sort((c, m) => {
    const g = s.get(c.id), f = s.get(m.id);
    return g !== void 0 && f !== void 0 ? g - f : g !== void 0 ? -1 : f !== void 0 ? 1 : (c.time || "").localeCompare(m.time || "");
  }), e.agendaTitle = o === M() ? B("todoist.calendar.todayTasks") : B("todoist.calendar.dateTasks", { date: o });
  const d = /* @__PURE__ */ new Map();
  for (const c of [...Array.from(C.values()).flatMap((m) => m.items), ...i, ...r]) {
    const m = c.scheduledDate || oe(c);
    m && (d.has(m) || d.set(m, /* @__PURE__ */ new Set()), d.get(m).add(c.id));
  }
  for (const c of e.cells)
    c.itemCount = d.get(c.date)?.size || 0, c.hasDot = c.itemCount > 0, c.title = c.itemCount ? B("todoist.calendar.cellTaskCount", { date: c.date, count: c.itemCount }) : c.date;
}
const ge = {
  state: k,
  cancelReads: $,
  invalidateReads() {
    if ($(), N = !0, P = 0, W = "", C.clear(), H.clear(), typeof localStorage < "u")
      try {
        localStorage.removeItem(ce);
      } catch {
      }
  },
  setCollapsed(e) {
    k.collapsed = e;
  },
  toggleCollapsed() {
    this.setCollapsed(!k.collapsed), this.dispatch("toggle-collapsed", k.collapsed);
  },
  recordTaskCompletion(e, t) {
    $(), P = 0;
    const r = String(e.task_id || e.id), o = we();
    if (t) {
      H.delete(r);
      const s = se(e);
      o[r] = { ...s, scheduledDate: e.scheduledDate || s.scheduledDate, completed: !0, completedAt: (/* @__PURE__ */ new Date()).toISOString() }, O = O.filter((i) => String(i.id) !== r);
    } else
      H.add(r), delete o[r], O.some((s) => String(s.id) === r) || O.push({ ...e.raw || e._taskRaw || e, id: r, checked: !1, is_completed: !1, completed: !1 });
    try {
      De(o);
    } catch {
      k.writeError = "完成状态的本机记录未保存，请核对。";
    }
    C.clear(), F();
  },
  async loadTodosForDate(e, t = !1) {
    if (!D.active || D.pendingWrites) return;
    ye(), $();
    const r = new AbortController();
    R = r;
    const o = ie, s = D.session;
    e ||= M();
    const i = M(), n = () => !r.signal.aborted && o === ie && s === D.session && D.active && k.selectedDate === e && !D.pendingWrites;
    k.selectedDate = e, k.emptyText = "", F();
    const d = t || N || !P || W !== i, c = C.get(e), m = t || N || !c || W !== i;
    if (!d && !m) {
      k.todoLoading = !1, R === r && (R = void 0);
      return;
    }
    k.todoLoading = !0;
    try {
      if (d) {
        const g = await l.listCalendarTasks(r.signal);
        if (!n()) return;
        O = g, P = Date.now(), W = i, N = !1, pe(), F();
      }
      if (m) {
        const g = /* @__PURE__ */ new Date(`${e}T00:00:00`);
        g.setDate(g.getDate() + 1);
        try {
          const f = await l.getCompletedTasks({ since: (/* @__PURE__ */ new Date(`${e}T00:00:00`)).toISOString(), until: g.toISOString(), limit: 200 }, r.signal);
          if (!n()) return;
          const I = f.items.filter((v) => oe(v) === e).map((v) => ({
            ...se(v),
            completed: !0,
            completedAt: v.completed_at
          }));
          C.set(e, { items: I, savedAt: Date.now() }), C.size > 42 && C.delete(C.keys().next().value), W = i, N = !1, pe();
        } catch (f) {
          n() && (k.emptyText = "完成历史：" + te(f) + " 现有任务保留。");
        }
      }
      n() && F();
    } catch (g) {
      n() && (k.emptyText = te(g) + " 当前日期的已有数据保留。");
    } finally {
      n() && (k.todoLoading = !1), R === r && (R = void 0);
    }
  },
  async toggleTodoItem(e) {
    if (D.pendingWrites) return;
    const t = !e.completed;
    k.writeError = "", await ee(async () => {
      $();
      try {
        if (await l.toggleTaskCompletion(e.id, t), this.recordTaskCompletion(e, t), l.invalidateWorkspaceSnapshots(), t)
          for (const r of a.columns) r.tasks = r.tasks.filter((o) => String(o.id) !== e.id);
        else D.active && await Se.loadWorkspace(void 0, void 0, !0);
      } catch {
        k.writeError = "完成状态保存未确认，请刷新核对；未自动重试。";
      }
    });
  },
  updateTaskTitle(e, t) {
    const r = O.find((s) => String(s.id) === String(e));
    r && (r.content = t);
    const o = k.todoItems.find((s) => s.id === String(e));
    o && (o.content = t);
  },
  updateState(e) {
    const t = k.selectedDate;
    Object.assign(k, e), F(), e.selectedDate && e.selectedDate !== t && this.loadTodosForDate(e.selectedDate);
  },
  onAction(e) {
    return Z.add(e), () => {
      Z.delete(e);
    };
  },
  dispatch(e, t) {
    for (const r of Z)
      try {
        r(e, t);
      } catch {
        k.emptyText = "日历操作未完成，请重新打开。";
      }
  }
}, a = ae({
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
}), G = /* @__PURE__ */ new Set();
let ne = 0, V;
function Q() {
  ne++, V?.abort(), V = void 0, a.loading = !1;
}
const Se = {
  updateState(e) {
    Object.assign(a, e);
  },
  setLoading(e) {
    a.loading = e, e && (a.emptyText = "");
  },
  setColumns(e) {
    a.columns = [...e], e.length > 0 && (a.emptyText = "");
  },
  onAction(e) {
    return G.add(e), () => {
      G.delete(e);
    };
  },
  async loadWorkspace(e, t, r = !1) {
    if (!D.active) return;
    if (a.movingTaskId) {
      a.moveMessage = "位置已在本页移动，正在后台保存；完成后可刷新看板。";
      return;
    }
    Q();
    const o = new AbortController();
    V = o;
    const s = D.session, i = ne, n = () => !o.signal.aborted && D.active && s === D.session && i === ne, d = e || a.view || typeof localStorage < "u" && localStorage.getItem("todoist_last_active_view") || "inbox", c = t || (d === "projects" ? a.activeProjectId || l.getActiveProjectId() : void 0), m = d !== a.view || d === "projects" && c !== a.activeProjectId;
    if (a.view = d, typeof localStorage < "u")
      try {
        localStorage.setItem("todoist_last_active_view", d);
      } catch {
      }
    if (typeof chrome < "u" && chrome.storage?.local)
      try {
        chrome.storage.local.set({ todoist_last_active_view: d });
      } catch {
      }
    const g = (I) => {
      if (!n()) return;
      const v = re(), h = {
        ...I,
        projects: I.projects.map((w) => ({ ...w })),
        availableLabels: [...I.availableLabels || []],
        columns: I.columns.map((w) => ({
          ...w,
          _groupRaw: w._groupRaw ? { ...w._groupRaw } : void 0,
          tasks: w.tasks.map((j) => ({
            ...j,
            startDate: v(j.id, j.description),
            labels: j.labels ? [...j.labels] : void 0,
            _taskRaw: j._taskRaw ? {
              ...j._taskRaw,
              labels: [...j._taskRaw.labels || []],
              due: j._taskRaw.due ? { ...j._taskRaw.due } : null
            } : void 0
          }))
        }))
      };
      a.moveNeedsRefresh = !1, !a.movingTaskId && a.moveError && (a.moveMessage = "", a.moveError = !1), this.updateState({
        ...h,
        view: d,
        loading: !1,
        emptyText: h.readWarning || (h.columns.length ? "" : "暂无待办任务")
      }), window.LogicWeaverTodoistMainWorkspace?.updateState?.({
        title: d === "projects" ? "项目" : d === "today" ? "今天" : "收件箱"
      });
    }, f = r ? null : l.getFastSnapshot(d, c);
    f && f.columns && f.columns.length > 0 ? g(f) : m && !a.columns.length ? (this.updateState({ columns: [], emptyText: "", activeProjectId: c || "" }), this.setLoading(!0)) : a.columns.length || this.setLoading(!0);
    try {
      if (await l.initToken(), !n()) return;
      if (a.accountConfigured = !!l.getToken().trim(), !a.accountConfigured) {
        this.updateState({ loading: !1, columns: [], projects: [], availableLabels: [], emptyText: "" });
        return;
      }
      let I = null;
      if (!f && !r) {
        const h = await l.getCachedWorkspaceData(d, c);
        if (!n()) return;
        h && Array.isArray(h.columns) && h.columns.length > 0 && (I = h, g(h), this.setLoading(!1));
      }
      const v = await l.loadWorkspaceData(d, c, r, o.signal);
      v !== f && v !== I && g(v);
    } catch (I) {
      n() && (this.setLoading(!1), this.updateState({ emptyText: te(I) }));
    } finally {
      V === o && (V = void 0);
    }
  },
  async moveTask(e, t, r) {
    const o = a, s = (u) => (o.moveMessage = u, o.moveError = !0, !1);
    if (!D.active || o.movingTaskId) return !1;
    if (o.moveNeedsRefresh) return s("上次保存结果未确认，请先刷新看板核对；未重复提交。");
    const i = o.columns.find((u) => u.tasks.some((S) => S.id === e)), n = i?.tasks.find((u) => u.id === e);
    if (!i || !n || n.completed || e.startsWith("optimistic-")) return s("任务尚未保存或已完成，不能移动。");
    if (r === e) return !0;
    const d = o.view, c = o.activeProjectId, m = o.columns, g = i.tasks.indexOf(n), f = i.tasks[g + 1]?.id, I = i.tasks[g - 1]?.id, v = {
      dueDate: n.dueDate,
      dueText: n.dueText,
      dueString: n.dueString,
      isDueToday: n.isDueToday,
      isOverdue: n.isOverdue
    }, h = d === "today", w = h && !t.projectId;
    if (t.dueDate && (!h || t.dueDate !== (/* @__PURE__ */ new Date()).toLocaleDateString("en-CA")))
      return s("这里只支持将逾期任务拖到今天；其他日期请使用日期设置。");
    if (!t.dueDate && t.sectionId === void 0) return s("目标板块未就绪，未提交移动。");
    if (!t.dueDate && !t.projectId && !w) return s("目标项目未就绪，未提交移动。");
    const j = t.dueDate ? o.columns.find((u) => u.sectionId === "today") : w ? o.columns.find((u) => u.sectionId === t.sectionId) : o.columns.find((u) => u.projectId === t.projectId && u.sectionId === t.sectionId), T = t.dueDate ? i.sectionId !== "today" : !w && (String(n._taskRaw?.project_id || i.projectId || "") !== t.projectId || String(n._taskRaw?.section_id || i.sectionId || "") !== t.sectionId);
    if (!T && i === j && r === void 0 && i.tasks[i.tasks.length - 1]?.id === e) return !0;
    if (w && t.sectionId === "overdue" && i.sectionId !== "overdue")
      return s("逾期是日期汇总，不是板块，不能把未逾期任务拖成逾期。");
    const b = r ? j?.tasks.find((u) => u.id === r) : void 0;
    if (w && !j || r && !b)
      return s("目标板块或任务已改变，请重新拖动。");
    const E = T && !w ? "" : String(n._taskRaw?.parent_id || ""), de = t.projectId || String(n._taskRaw?.project_id || i.projectId || ""), ke = t.projectId ? t.sectionId : String(n._taskRaw?.section_id || "");
    if (b && !h && String(b._taskRaw?.parent_id || "") !== E)
      return s("不能通过平面看板改变任务的父子关系，请在 Todoist 中调整。");
    const le = (j?.tasks || []).filter((u) => u.id !== e && (h || String(u._taskRaw?.parent_id || "") === E)), fe = b ? le.findIndex((u) => u.id === b.id) + 1 : le.length + 1;
    if (j && fe < 1) return s("目标任务位置已改变，请重试拖动。");
    o.movingTaskId = e, o.moveMessage = "位置已在本页移动，正在后台保存…", o.moveError = !1, Q(), l.invalidateWorkspaceSnapshots();
    let K = !1, x, q = !1, z = !1;
    const ue = () => m === o.columns && d === o.view && c === o.activeProjectId, Y = (u) => {
      if (!ue()) return !1;
      const S = o.columns.find((p) => p.tasks.some((A) => A.id === e)), y = S?.tasks.find((p) => p.id === e) || (q && z ? n : void 0);
      if (!y) return !1;
      let _ = t.dueDate ? o.columns.find((p) => p.sectionId === "today") : w ? o.columns.find((p) => p.sectionId === t.sectionId) : o.columns.find((p) => p.projectId === t.projectId && p.sectionId === t.sectionId);
      const J = !_ && h && !w;
      if (J && (_ = i), !_ && w) return !1;
      if (S && S.tasks.splice(S.tasks.indexOf(y), 1), x) {
        const p = { ...y._taskRaw };
        for (const A of ["project_id", "section_id", "parent_id", "child_order", "day_order", "due"])
          Object.prototype.hasOwnProperty.call(x, A) && (p[A] = x[A]);
        y._taskRaw = p;
      }
      if (t.dueDate && (y.dueDate = x?.due?.date || t.dueDate, y.dueText = "今天", y.dueString = x?.due?.string || t.dueDate, y.isDueToday = !0, y.isOverdue = !1), _) {
        const p = J ? Math.min(g, _.tasks.length) : u && r ? _.tasks.findIndex((A) => A.id === r) : -1;
        _.tasks.splice(p < 0 ? _.tasks.length : p, 0, y);
      }
      return z = !_, !0;
    }, Ie = () => {
      if (!q || !ue() || !o.columns.includes(i)) return !1;
      const u = o.columns.find((p) => p.tasks.some((A) => A.id === e)), S = u?.tasks.find((p) => p.id === e) || (z ? n : void 0);
      if (!S) return !1;
      u && u.tasks.splice(u.tasks.indexOf(S), 1);
      const y = f ? i.tasks.findIndex((p) => p.id === f) : -1, _ = I ? i.tasks.findIndex((p) => p.id === I) : -1, J = y >= 0 ? y : _ >= 0 ? _ + 1 : Math.min(g, i.tasks.length);
      return i.tasks.splice(J, 0, S), t.dueDate && S.dueDate === t.dueDate && S.dueText === "今天" && S.dueString === t.dueDate && S.isDueToday && !S.isOverdue && Object.assign(S, v), z = !1, !0;
    };
    try {
      return await ee(async () => {
        try {
          if (q = Y(!0), !q) throw new Error("看板已改变");
          if (T) {
            if (x = t.dueDate ? await l.setTaskDueDate(e, t.dueDate) : await l.moveTask(e, { projectId: t.projectId, sectionId: t.sectionId }), t.dueDate && String(x?.due?.date || "").slice(0, 10) !== t.dueDate)
              throw new Error("截止日期回复未确认");
            K = !0;
          }
          if (j && (!T || r)) {
            const S = await l.reorderTask(e, fe, h);
            if (de && String(S.project_id) !== de || String(S.section_id || "") !== ke || String(S.parent_id || "") !== E)
              throw K = !1, new Error("任务位置在保存期间发生变化，请刷新核对");
            x = { ...x, ...S };
          }
          const u = Y(!0);
          return o.moveMessage = u ? "" : "任务位置已保存；看板已切换，请手动刷新核对。", !0;
        } catch {
          if (o.moveNeedsRefresh = !0, K)
            return Y(!1), s("板块移动已确认，但排序未确认；保留已确认板块，请刷新核对，未自动重试。");
          const u = Ie();
          return s(u ? "本页显示已恢复到拖动前；云端保存结果未确认，请刷新核对，未自动重试。" : "云端保存结果未确认；看板已改变，请刷新核对，未自动重试。");
        }
      });
    } finally {
      l.invalidateWorkspaceSnapshots(), o.movingTaskId = null;
    }
  },
  dispatch(e, t) {
    const r = String(t?.taskId || t?.task?.id || t?.id || (typeof t == "string" ? t : ""));
    if (a.movingTaskId === r && (e.startsWith("update-task-") || e === "toggle-task" || e === "delete-task-submit"))
      return !1;
    if (e === "move-task-to-project")
      return this.moveTask(String(t?.taskId || ""), {
        projectId: String(t?.targetProjectId || ""),
        sectionId: ""
      });
    if (e === "create-task")
      a.activeComposerSectionId = a.columns[0]?.sectionId ?? "";
    else if (e === "refresh")
      this.loadWorkspace(a.view, a.activeProjectId, !0);
    else if (e === "switch-project") {
      const o = String(t?.id || t || "");
      this.loadWorkspace("projects", o);
    } else if (e === "create-project-submit") {
      const o = String(t || "").trim();
      o && l.createProject(o).then((s) => {
        this.loadWorkspace("projects", s?.id ? String(s.id) : void 0);
      }).catch((s) => console.error("[Todoist] Create project error:", s));
    } else if (e === "rename-project-submit") {
      const o = String(t?.projectId || ""), s = String(t?.newName || "").trim();
      o && s && l.renameProject(o, s).then(() => {
        this.loadWorkspace("projects", o);
      }).catch((i) => console.error("[Todoist] Rename project error:", i));
    } else if (e === "delete-project-submit") {
      const o = String(t?.projectId || t || "");
      o && l.deleteProject(o).then(() => {
        this.loadWorkspace("projects");
      }).catch((s) => console.error("[Todoist] Delete project error:", s));
    } else if (e === "add-section-submit") {
      const o = String(typeof t == "string" ? t : t?.name || "").trim(), s = String(
        (typeof t == "object" && t?.projectId ? t.projectId : "") || a.activeProjectId || a.columns.find((i) => i.projectId)?.projectId || l.getActiveProjectId() || ""
      );
      o && s && l.createSection(o, s).then(() => {
        this.loadWorkspace(a.view, s, !0);
      }).catch((i) => console.error("[Todoist] Create section error:", i));
    } else if (e === "rename-section") {
      const o = String(t?.sectionId || ""), s = String(t?.newName || "").trim();
      if (s)
        if (o)
          l.renameSection(o, s).then(() => {
            this.loadWorkspace(a.view, a.activeProjectId, !0);
          }).catch((i) => console.error("[Todoist] Rename section error:", i));
        else {
          l.setDefaultSectionName(s);
          const i = a.columns.find((n) => !n.sectionId);
          i && (i.title = s), this.loadWorkspace(a.view, a.activeProjectId, !0);
        }
    } else if (e === "delete-section") {
      const o = String(t?.sectionId || t || "");
      if (o) {
        const s = a.columns.findIndex((n) => String(n.sectionId) === o);
        let i;
        s !== -1 && (i = a.columns[s], a.columns.splice(s, 1)), l.deleteSection(o).then(() => {
          this.loadWorkspace(a.view, a.activeProjectId, !0);
        }).catch((n) => {
          console.error("[Todoist] Delete section error:", n), i && s !== -1 && a.columns.splice(s, 0, i), a.moveError = !0, a.moveMessage = `删除板块失败: ${n?.message || "网络请求异常"}`, typeof window < "u" && window.LogicWeaverNotifications?.error?.("Todoist", `删除板块失败: ${n?.message || "网络或权限错误"}`);
        });
      }
    } else if (e === "add-task-submit") {
      let o = String(t?.content || "").trim();
      const s = t?.view || a.view || "inbox";
      let i = t?.projectId || t?.group?.projectId || void 0, n = t?.sectionId !== void 0 ? t.sectionId : t?.group?.sectionId, d = t?.dueDate, c = t?.dueText, m = t?.dueString;
      if (!d && !m && o) {
        const f = je(o);
        f && (d = f.date, c = f.label + (f.time ? ` ${f.time}` : ""), m = f.time ? `${f.date} ${f.time}` : f.date, o = f.cleanTitle || o);
      }
      s === "projects" ? i || (i = a.activeProjectId || void 0) : s === "today" && !d && !m && (m = "today", d = (/* @__PURE__ */ new Date()).toLocaleDateString("en-CA"), c = "今天");
      const g = n || void 0;
      if (o) {
        const f = `optimistic-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`, I = {
          id: f,
          content: o,
          completed: !1,
          priority: 1,
          labels: [],
          dueDate: d || "",
          dueText: c || (d ? d.slice(5) : m === "today" ? "今天" : ""),
          dueString: m || d || "",
          isOverdue: !1
        };
        let v = a.columns.find((T) => !!(t?.group && T === t.group || n !== void 0 && T.sectionId === n));
        !v && a.columns.length > 0 && (v = a.columns[0]), v && v.tasks.push(I);
        const h = Array.isArray(t?.attachments) ? t.attachments : [];
        h.length > 0 && (I.description = h.map((T) => `![${T.file_name}](${T.file_url})`).join(`

`));
        const w = {
          content: o,
          project_id: i,
          section_id: g
        };
        return d ? w.due_date = d : m && (w.due_string = m), (h.length > 0 ? l.createTaskWithAttachments({
          ...w,
          attachments: h
        }) : l.createTask(w)).then((T) => {
          if (T && T.id) {
            I.id = String(T.id), I._taskRaw = T, T.url && (I.url = T.url);
            try {
              l.updateLocalCacheOnTaskCreated(T, s, i, v?.sectionId);
            } catch {
            }
          }
          return !0;
        }).catch((T) => {
          if (console.error("[Todoist] Create task error:", T), v) {
            const b = v.tasks.findIndex((E) => E.id === f);
            b >= 0 && v.tasks.splice(b, 1);
          }
          return typeof window < "u" && window.LogicWeaverNotifications?.fetch?.("Todoist", "任务创建未确认，请核对；没有自动重试。"), !1;
        });
      }
    } else if (e === "toggle-task") {
      const o = String(t?.taskId || t?.task?.id || t?.id || t || "");
      for (const s of a.columns) {
        const i = s.tasks.findIndex((n) => String(n.id) === o);
        if (i >= 0) {
          const n = s.tasks[i], d = !n.completed;
          Q(), l.invalidateWorkspaceSnapshots(), n.completed = d, d && s.tasks.splice(i, 1), ee(async () => {
            ge.recordTaskCompletion(n, d), l.getToken() && await l.toggleTaskCompletion(o, d);
          }).catch(async () => {
            n.completed = !d, d && a.columns.includes(s) && !s.tasks.some((c) => c.id === o) && s.tasks.splice(Math.min(i, s.tasks.length), 0, n), ge.recordTaskCompletion(n, !d), a.emptyText = "任务完成状态保存失败，请重试。";
          });
          break;
        }
      }
    } else if (e === "update-task-title") {
      const o = String(t?.taskId || t?.task?.id || t?.id || ""), s = String(t?.content !== void 0 ? t.content : t?.newContent || "");
      for (const i of a.columns) {
        const n = i.tasks.find((d) => String(d.id) === o);
        if (n && s) {
          n.content = s, l.getToken() && l.updateTask(o, { content: s });
          break;
        }
      }
    } else if (e === "update-task-desc") {
      const o = String(t?.taskId || ""), s = String(t?.description || "");
      for (const i of a.columns) {
        const n = i.tasks.find((d) => String(d.id) === o);
        if (n) {
          n.description = s, l.getToken() && l.updateTask(o, { description: s });
          break;
        }
      }
    } else if (e === "delete-task-submit") {
      const o = String(t?.taskId || t || "");
      for (const s of a.columns) {
        const i = s.tasks.findIndex((n) => String(n.id) === o);
        if (i !== -1) {
          s.tasks.splice(i, 1), l.getToken() && l.deleteTask(o);
          break;
        }
      }
    }
    for (const o of G)
      try {
        o(e, t);
      } catch (s) {
        console.error(`[TodoistTaskList] Handler error for action ${e}:`, s);
      }
  }
}, L = ae({
  get isOpen() {
    return D.visible;
  },
  set isOpen(e) {
    D.visible = e;
  },
  title: "收件箱",
  isSaving: !1,
  timerMinutes: 30,
  labelCount: 0,
  isCalendarOpen: !0,
  isLabelPopoverOpen: !1
}), X = /* @__PURE__ */ new Set(), Ae = {
  get state() {
    return L;
  },
  updateState(e) {
    Object.assign(L, e);
  },
  open() {
    U.open("todoist");
  },
  close() {
    return U.close("todoist");
  },
  minimize() {
    U.minimize("todoist");
  },
  refresh() {
    Se.loadWorkspace(void 0, void 0, !0);
  },
  // Compatibility bridge only; there is no remote order-save implementation.
  save() {
    this.dispatch("save");
  },
  toggleCalendar() {
    L.isCalendarOpen = !L.isCalendarOpen, this.dispatch("toggle-calendar", { isOpen: L.isCalendarOpen });
  },
  toggleLabelPopover() {
    L.isLabelPopoverOpen = !L.isLabelPopoverOpen;
  },
  onAction(e) {
    return X.add(e), () => {
      X.delete(e);
    };
  },
  dispatch(e, t) {
    for (const r of X) r(e, t);
  }
};
export {
  Ae as a,
  L as b,
  ge as c,
  Q as d,
  a as e,
  k as f,
  $ as g,
  Se as t
};
