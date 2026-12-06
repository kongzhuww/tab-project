import { a as j, w as ee, t as B } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { t as l, a as te, c as re, i as ve, p as Te, b as je } from "./todoist.service-Fa3TJ5CW.js";
import { r as ae } from "./vendor-vue-DOKIb4WN.js";
import { w as U } from "./api-client-BN2purJU.js";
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
  const t = e.completedAt || e.completed_at || e.completed_date, a = new Date(t || "");
  return Number.isFinite(a.getTime()) ? M(a) : "";
}
function se(e, t = re()) {
  const a = e._taskRaw || e.raw || e, o = String(e.task_id || e.id), s = e.description || a.description || "", i = e.startDate || t(o, s), n = a.due?.datetime || a.due?.date || e.dueDate || "";
  let d = Te(i || n);
  if (!i && /T.*(?:Z|[+-]\d{2}:?\d{2})$/i.test(n)) {
    const r = new Date(n);
    Number.isFinite(r.getTime()) && (d = {
      date: M(r),
      time: `${String(r.getHours()).padStart(2, "0")}:${String(r.getMinutes()).padStart(2, "0")}`
    });
  }
  return {
    id: o,
    content: e.content || "未命名任务",
    completed: typeof e.completed == "boolean" ? e.completed : ve(e),
    priority: e.priority || 1,
    labels: e.labels || [],
    raw: a,
    scheduledDate: d.date,
    time: d.time,
    dueText: a.due?.string || a.due?.date || "",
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
        for (const a of t.history)
          Array.isArray(a) && typeof a[0] == "string" && a[1] && Array.isArray(a[1].items) && C.set(a[0], a[1]);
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
const S = ae({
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
  ie++, R?.abort(), R = void 0, S.todoLoading = !1;
}
function F() {
  const e = S, t = re(), a = O.filter((r) => !ve(r)).map((r) => se(r, t)), o = e.selectedDate, s = new Map(e.todoItems.map((r, f) => [r.id, f])), i = Object.values(we()).filter((r) => !H.has(r.id)), n = /* @__PURE__ */ new Map();
  for (const r of [...C.get(o)?.items || [], ...i])
    !H.has(r.id) && (r.scheduledDate || oe(r)) === o && n.set(r.id, r);
  for (const r of a) r.scheduledDate === o && n.set(r.id, r);
  e.todoItems = [...n.values()].sort((r, f) => {
    const k = s.get(r.id), p = s.get(f.id);
    return k !== void 0 && p !== void 0 ? k - p : k !== void 0 ? -1 : p !== void 0 ? 1 : (r.time || "").localeCompare(f.time || "");
  }), e.agendaTitle = o === M() ? B("todoist.calendar.todayTasks") : B("todoist.calendar.dateTasks", { date: o });
  const d = /* @__PURE__ */ new Map();
  for (const r of [...Array.from(C.values()).flatMap((f) => f.items), ...i, ...a]) {
    const f = r.scheduledDate || oe(r);
    f && (d.has(f) || d.set(f, /* @__PURE__ */ new Set()), d.get(f).add(r.id));
  }
  for (const r of e.cells)
    r.itemCount = d.get(r.date)?.size || 0, r.hasDot = r.itemCount > 0, r.title = r.itemCount ? B("todoist.calendar.cellTaskCount", { date: r.date, count: r.itemCount }) : r.date;
}
const ge = {
  state: S,
  cancelReads: $,
  invalidateReads() {
    if ($(), N = !0, P = 0, W = "", C.clear(), H.clear(), typeof localStorage < "u")
      try {
        localStorage.removeItem(ce);
      } catch {
      }
  },
  setCollapsed(e) {
    S.collapsed = e;
  },
  toggleCollapsed() {
    this.setCollapsed(!S.collapsed), this.dispatch("toggle-collapsed", S.collapsed);
  },
  recordTaskCompletion(e, t) {
    $(), P = 0;
    const a = String(e.task_id || e.id), o = we();
    if (t) {
      H.delete(a);
      const s = se(e);
      o[a] = { ...s, scheduledDate: e.scheduledDate || s.scheduledDate, completed: !0, completedAt: (/* @__PURE__ */ new Date()).toISOString() }, O = O.filter((i) => String(i.id) !== a);
    } else
      H.add(a), delete o[a], O.some((s) => String(s.id) === a) || O.push({ ...e.raw || e._taskRaw || e, id: a, checked: !1, is_completed: !1, completed: !1 });
    try {
      De(o);
    } catch {
      S.writeError = "完成状态的本机记录未保存，请核对。";
    }
    C.clear(), F();
  },
  async loadTodosForDate(e, t = !1) {
    if (!j.active || j.pendingWrites) return;
    ye(), $();
    const a = new AbortController();
    R = a;
    const o = ie, s = j.session;
    e ||= M();
    const i = M(), n = () => !a.signal.aborted && o === ie && s === j.session && j.active && S.selectedDate === e && !j.pendingWrites;
    S.selectedDate = e, S.emptyText = "", F();
    const d = t || N || !P || W !== i, r = C.get(e), f = t || N || !r || W !== i;
    if (!d && !f) {
      S.todoLoading = !1, R === a && (R = void 0);
      return;
    }
    S.todoLoading = !0;
    try {
      if (d) {
        const k = await l.listCalendarTasks(a.signal);
        if (!n()) return;
        O = k, P = Date.now(), W = i, N = !1, pe(), F();
      }
      if (f) {
        const k = /* @__PURE__ */ new Date(`${e}T00:00:00`);
        k.setDate(k.getDate() + 1);
        try {
          const p = await l.getCompletedTasks({ since: (/* @__PURE__ */ new Date(`${e}T00:00:00`)).toISOString(), until: k.toISOString(), limit: 200 }, a.signal);
          if (!n()) return;
          const I = p.items.filter((g) => oe(g) === e).map((g) => ({
            ...se(g),
            completed: !0,
            completedAt: g.completed_at
          }));
          C.set(e, { items: I, savedAt: Date.now() }), C.size > 42 && C.delete(C.keys().next().value), W = i, N = !1, pe();
        } catch (p) {
          n() && (S.emptyText = "完成历史：" + te(p) + " 现有任务保留。");
        }
      }
      n() && F();
    } catch (k) {
      n() && (S.emptyText = te(k) + " 当前日期的已有数据保留。");
    } finally {
      n() && (S.todoLoading = !1), R === a && (R = void 0);
    }
  },
  async toggleTodoItem(e) {
    if (j.pendingWrites) return;
    const t = !e.completed;
    S.writeError = "", await ee(async () => {
      $();
      try {
        if (await l.toggleTaskCompletion(e.id, t), this.recordTaskCompletion(e, t), l.invalidateWorkspaceSnapshots(), t)
          for (const a of c.columns) a.tasks = a.tasks.filter((o) => String(o.id) !== e.id);
        else j.active && await Se.loadWorkspace(void 0, void 0, !0);
      } catch {
        S.writeError = "完成状态保存未确认，请刷新核对；未自动重试。";
      }
    });
  },
  updateTaskTitle(e, t) {
    const a = O.find((s) => String(s.id) === String(e));
    a && (a.content = t);
    const o = S.todoItems.find((s) => s.id === String(e));
    o && (o.content = t);
  },
  updateState(e) {
    const t = S.selectedDate;
    Object.assign(S, e), F(), e.selectedDate && e.selectedDate !== t && this.loadTodosForDate(e.selectedDate);
  },
  onAction(e) {
    return Z.add(e), () => {
      Z.delete(e);
    };
  },
  dispatch(e, t) {
    for (const a of Z)
      try {
        a(e, t);
      } catch {
        S.emptyText = "日历操作未完成，请重新打开。";
      }
  }
}, c = ae({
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
  ne++, V?.abort(), V = void 0, c.loading = !1;
}
const Se = {
  updateState(e) {
    Object.assign(c, e);
  },
  setLoading(e) {
    c.loading = e, e && (c.emptyText = "");
  },
  setColumns(e) {
    c.columns = [...e], e.length > 0 && (c.emptyText = "");
  },
  onAction(e) {
    return G.add(e), () => {
      G.delete(e);
    };
  },
  async loadWorkspace(e, t, a = !1, o = !1) {
    if (!j.active && !o) return;
    if (c.movingTaskId) {
      c.moveMessage = "位置已在本页移动，正在后台保存；完成后可刷新看板。";
      return;
    }
    Q();
    const s = new AbortController();
    V = s;
    const i = j.session, n = ne, d = () => !s.signal.aborted && (j.active || o) && i === j.session && n === ne, r = e || c.view || typeof localStorage < "u" && localStorage.getItem("todoist_last_active_view") || "inbox", f = t || (r === "projects" ? c.activeProjectId || l.getActiveProjectId() : void 0), k = r !== c.view || r === "projects" && f !== c.activeProjectId;
    if (c.view = r, typeof localStorage < "u")
      try {
        localStorage.setItem("todoist_last_active_view", r);
      } catch {
      }
    if (typeof chrome < "u" && chrome.storage?.local)
      try {
        chrome.storage.local.set({ todoist_last_active_view: r });
      } catch {
      }
    const p = (g) => {
      if (!d()) return;
      const T = re(), v = {
        ...g,
        projects: g.projects.map((D) => ({ ...D })),
        availableLabels: [...g.availableLabels || []],
        columns: g.columns.map((D) => ({
          ...D,
          _groupRaw: D._groupRaw ? { ...D._groupRaw } : void 0,
          tasks: D.tasks.map((u) => ({
            ...u,
            startDate: T(u.id, u.description),
            labels: u.labels ? [...u.labels] : void 0,
            _taskRaw: u._taskRaw ? {
              ...u._taskRaw,
              labels: [...u._taskRaw.labels || []],
              due: u._taskRaw.due ? { ...u._taskRaw.due } : null
            } : void 0
          }))
        }))
      };
      c.moveNeedsRefresh = !1, !c.movingTaskId && c.moveError && (c.moveMessage = "", c.moveError = !1), this.updateState({
        ...v,
        view: r,
        loading: !1,
        emptyText: v.readWarning || (v.columns.length ? "" : "暂无待办任务")
      }), window.LogicWeaverTodoistMainWorkspace?.updateState?.({
        title: r === "projects" ? "项目" : r === "today" ? "今天" : "收件箱"
      });
    }, I = a ? null : l.getFastSnapshot(r, f);
    I && I.columns && I.columns.length > 0 ? p(I) : k && !c.columns.length ? (this.updateState({ columns: [], emptyText: "", activeProjectId: f || "" }), this.setLoading(!0)) : c.columns.length || this.setLoading(!0);
    try {
      if (await l.initToken(), !d()) return;
      if (c.accountConfigured = !!l.getToken().trim(), !c.accountConfigured) {
        this.updateState({ loading: !1, columns: [], projects: [], availableLabels: [], emptyText: "" });
        return;
      }
      let g = null;
      if (!I && !a) {
        const v = await l.getCachedWorkspaceData(r, f);
        if (!d()) return;
        v && Array.isArray(v.columns) && v.columns.length > 0 && (g = v, p(v), this.setLoading(!1));
      }
      const T = await l.loadWorkspaceData(r, f, a, s.signal);
      T !== I && T !== g && p(T);
    } catch (g) {
      d() && (this.setLoading(!1), this.updateState({ emptyText: te(g) }));
    } finally {
      V === s && (V = void 0);
    }
  },
  async moveTask(e, t, a) {
    const o = c, s = (m) => (o.moveMessage = m, o.moveError = !0, !1);
    if (!j.active || o.movingTaskId) return !1;
    if (o.moveNeedsRefresh) return s("上次保存结果未确认，请先刷新看板核对；未重复提交。");
    const i = o.columns.find((m) => m.tasks.some((w) => w.id === e)), n = i?.tasks.find((m) => m.id === e);
    if (!i || !n || n.completed || e.startsWith("optimistic-")) return s("任务尚未保存或已完成，不能移动。");
    if (a === e) return !0;
    const d = o.view, r = o.activeProjectId, f = o.columns, k = i.tasks.indexOf(n), p = i.tasks[k + 1]?.id, I = i.tasks[k - 1]?.id, g = {
      dueDate: n.dueDate,
      dueText: n.dueText,
      dueString: n.dueString,
      isDueToday: n.isDueToday,
      isOverdue: n.isOverdue
    }, T = d === "today", v = T && !t.projectId;
    if (t.dueDate && (!T || t.dueDate !== (/* @__PURE__ */ new Date()).toLocaleDateString("en-CA")))
      return s("这里只支持将逾期任务拖到今天；其他日期请使用日期设置。");
    if (!t.dueDate && t.sectionId === void 0) return s("目标板块未就绪，未提交移动。");
    if (!t.dueDate && !t.projectId && !v) return s("目标项目未就绪，未提交移动。");
    const D = t.dueDate ? o.columns.find((m) => m.sectionId === "today") : v ? o.columns.find((m) => m.sectionId === t.sectionId) : o.columns.find((m) => m.projectId === t.projectId && m.sectionId === t.sectionId), u = t.dueDate ? i.sectionId !== "today" : !v && (String(n._taskRaw?.project_id || i.projectId || "") !== t.projectId || String(n._taskRaw?.section_id || i.sectionId || "") !== t.sectionId);
    if (!u && i === D && a === void 0 && i.tasks[i.tasks.length - 1]?.id === e) return !0;
    if (v && t.sectionId === "overdue" && i.sectionId !== "overdue")
      return s("逾期是日期汇总，不是板块，不能把未逾期任务拖成逾期。");
    const b = a ? D?.tasks.find((m) => m.id === a) : void 0;
    if (v && !D || a && !b)
      return s("目标板块或任务已改变，请重新拖动。");
    const E = u && !v ? "" : String(n._taskRaw?.parent_id || ""), de = t.projectId || String(n._taskRaw?.project_id || i.projectId || ""), ke = t.projectId ? t.sectionId : String(n._taskRaw?.section_id || "");
    if (b && !T && String(b._taskRaw?.parent_id || "") !== E)
      return s("不能通过平面看板改变任务的父子关系，请在 Todoist 中调整。");
    const le = (D?.tasks || []).filter((m) => m.id !== e && (T || String(m._taskRaw?.parent_id || "") === E)), fe = b ? le.findIndex((m) => m.id === b.id) + 1 : le.length + 1;
    if (D && fe < 1) return s("目标任务位置已改变，请重试拖动。");
    o.movingTaskId = e, o.moveMessage = "位置已在本页移动，正在后台保存…", o.moveError = !1, Q(), l.invalidateWorkspaceSnapshots();
    let K = !1, x, q = !1, z = !1;
    const ue = () => f === o.columns && d === o.view && r === o.activeProjectId, Y = (m) => {
      if (!ue()) return !1;
      const w = o.columns.find((h) => h.tasks.some((A) => A.id === e)), y = w?.tasks.find((h) => h.id === e) || (q && z ? n : void 0);
      if (!y) return !1;
      let _ = t.dueDate ? o.columns.find((h) => h.sectionId === "today") : v ? o.columns.find((h) => h.sectionId === t.sectionId) : o.columns.find((h) => h.projectId === t.projectId && h.sectionId === t.sectionId);
      const J = !_ && T && !v;
      if (J && (_ = i), !_ && v) return !1;
      if (w && w.tasks.splice(w.tasks.indexOf(y), 1), x) {
        const h = { ...y._taskRaw };
        for (const A of ["project_id", "section_id", "parent_id", "child_order", "day_order", "due"])
          Object.prototype.hasOwnProperty.call(x, A) && (h[A] = x[A]);
        y._taskRaw = h;
      }
      if (t.dueDate && (y.dueDate = x?.due?.date || t.dueDate, y.dueText = "今天", y.dueString = x?.due?.string || t.dueDate, y.isDueToday = !0, y.isOverdue = !1), _) {
        const h = J ? Math.min(k, _.tasks.length) : m && a ? _.tasks.findIndex((A) => A.id === a) : -1;
        _.tasks.splice(h < 0 ? _.tasks.length : h, 0, y);
      }
      return z = !_, !0;
    }, Ie = () => {
      if (!q || !ue() || !o.columns.includes(i)) return !1;
      const m = o.columns.find((h) => h.tasks.some((A) => A.id === e)), w = m?.tasks.find((h) => h.id === e) || (z ? n : void 0);
      if (!w) return !1;
      m && m.tasks.splice(m.tasks.indexOf(w), 1);
      const y = p ? i.tasks.findIndex((h) => h.id === p) : -1, _ = I ? i.tasks.findIndex((h) => h.id === I) : -1, J = y >= 0 ? y : _ >= 0 ? _ + 1 : Math.min(k, i.tasks.length);
      return i.tasks.splice(J, 0, w), t.dueDate && w.dueDate === t.dueDate && w.dueText === "今天" && w.dueString === t.dueDate && w.isDueToday && !w.isOverdue && Object.assign(w, g), z = !1, !0;
    };
    try {
      return await ee(async () => {
        try {
          if (q = Y(!0), !q) throw new Error("看板已改变");
          if (u) {
            if (x = t.dueDate ? await l.setTaskDueDate(e, t.dueDate) : await l.moveTask(e, { projectId: t.projectId, sectionId: t.sectionId }), t.dueDate && String(x?.due?.date || "").slice(0, 10) !== t.dueDate)
              throw new Error("截止日期回复未确认");
            K = !0;
          }
          if (D && (!u || a)) {
            const w = await l.reorderTask(e, fe, T);
            if (de && String(w.project_id) !== de || String(w.section_id || "") !== ke || String(w.parent_id || "") !== E)
              throw K = !1, new Error("任务位置在保存期间发生变化，请刷新核对");
            x = { ...x, ...w };
          }
          const m = Y(!0);
          return o.moveMessage = m ? "" : "任务位置已保存；看板已切换，请手动刷新核对。", !0;
        } catch {
          if (o.moveNeedsRefresh = !0, K)
            return Y(!1), s("板块移动已确认，但排序未确认；保留已确认板块，请刷新核对，未自动重试。");
          const m = Ie();
          return s(m ? "本页显示已恢复到拖动前；云端保存结果未确认，请刷新核对，未自动重试。" : "云端保存结果未确认；看板已改变，请刷新核对，未自动重试。");
        }
      });
    } finally {
      l.invalidateWorkspaceSnapshots(), o.movingTaskId = null;
    }
  },
  dispatch(e, t) {
    const a = String(t?.taskId || t?.task?.id || t?.id || (typeof t == "string" ? t : ""));
    if (c.movingTaskId === a && (e.startsWith("update-task-") || e === "toggle-task" || e === "delete-task-submit"))
      return !1;
    if (e === "move-task-to-project")
      return this.moveTask(String(t?.taskId || ""), {
        projectId: String(t?.targetProjectId || ""),
        sectionId: ""
      });
    if (e === "create-task")
      c.activeComposerSectionId = c.columns[0]?.sectionId ?? "";
    else if (e === "refresh")
      this.loadWorkspace(c.view, c.activeProjectId, !0);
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
        (typeof t == "object" && t?.projectId ? t.projectId : "") || c.activeProjectId || c.columns.find((i) => i.projectId)?.projectId || l.getActiveProjectId() || ""
      );
      o && s && l.createSection(o, s).then(() => {
        this.loadWorkspace(c.view, s, !0);
      }).catch((i) => console.error("[Todoist] Create section error:", i));
    } else if (e === "rename-section") {
      const o = String(t?.sectionId || ""), s = String(t?.newName || "").trim();
      if (s)
        if (o)
          l.renameSection(o, s).then(() => {
            this.loadWorkspace(c.view, c.activeProjectId, !0);
          }).catch((i) => console.error("[Todoist] Rename section error:", i));
        else {
          l.setDefaultSectionName(s);
          const i = c.columns.find((n) => !n.sectionId);
          i && (i.title = s), this.loadWorkspace(c.view, c.activeProjectId, !0);
        }
    } else if (e === "delete-section") {
      const o = String(t?.sectionId || t || "");
      if (o) {
        const s = c.columns.findIndex((n) => String(n.sectionId) === o);
        let i;
        s !== -1 && (i = c.columns[s], c.columns.splice(s, 1)), l.deleteSection(o).then(() => {
          this.loadWorkspace(c.view, c.activeProjectId, !0);
        }).catch((n) => {
          console.error("[Todoist] Delete section error:", n), i && s !== -1 && c.columns.splice(s, 0, i), c.moveError = !0, c.moveMessage = `删除板块失败: ${n?.message || "网络请求异常"}`, typeof window < "u" && window.LogicWeaverNotifications?.error?.("Todoist", `删除板块失败: ${n?.message || "网络或权限错误"}`);
        });
      }
    } else if (e === "add-task-submit") {
      let o = String(t?.content || "").trim();
      const s = t?.view || c.view || "inbox";
      let i = t?.projectId || t?.group?.projectId || void 0, n = t?.sectionId !== void 0 ? t.sectionId : t?.group?.sectionId, d = t?.dueDate, r = t?.dueText, f = t?.dueString;
      if (!d && !f && o) {
        const p = je(o);
        p && (d = p.date, r = p.label + (p.time ? ` ${p.time}` : ""), f = p.time ? `${p.date} ${p.time}` : p.date, o = p.cleanTitle || o);
      }
      s === "projects" ? i || (i = c.activeProjectId || void 0) : s === "today" && !d && !f && (f = "today", d = (/* @__PURE__ */ new Date()).toLocaleDateString("en-CA"), r = "今天");
      const k = n || void 0;
      if (o) {
        const p = `optimistic-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`, I = {
          id: p,
          content: o,
          completed: !1,
          priority: 1,
          labels: [],
          dueDate: d || "",
          dueText: r || (d ? d.slice(5) : f === "today" ? "今天" : ""),
          dueString: f || d || "",
          isOverdue: !1
        };
        let g = c.columns.find((u) => !!(t?.group && u === t.group || n !== void 0 && u.sectionId === n));
        !g && c.columns.length > 0 && (g = c.columns[0]), g && g.tasks.push(I);
        const T = Array.isArray(t?.attachments) ? t.attachments : [];
        T.length > 0 && (I.description = T.map((u) => `![${u.file_name}](${u.file_url})`).join(`

`));
        const v = {
          content: o,
          project_id: i,
          section_id: k
        };
        return d ? v.due_date = d : f && (v.due_string = f), (T.length > 0 ? l.createTaskWithAttachments({
          ...v,
          attachments: T
        }) : l.createTask(v)).then((u) => {
          if (u && u.id) {
            I.id = String(u.id), I._taskRaw = u, u.url && (I.url = u.url);
            try {
              l.updateLocalCacheOnTaskCreated(u, s, i, g?.sectionId);
            } catch {
            }
          }
          return !0;
        }).catch((u) => {
          if (console.error("[Todoist] Create task error:", u), g) {
            const b = g.tasks.findIndex((E) => E.id === p);
            b >= 0 && g.tasks.splice(b, 1);
          }
          return typeof window < "u" && window.LogicWeaverNotifications?.fetch?.("Todoist", "任务创建未确认，请核对；没有自动重试。"), !1;
        });
      }
    } else if (e === "toggle-task") {
      const o = String(t?.taskId || t?.task?.id || t?.id || t || "");
      for (const s of c.columns) {
        const i = s.tasks.findIndex((n) => String(n.id) === o);
        if (i >= 0) {
          const n = s.tasks[i], d = !n.completed;
          Q(), l.invalidateWorkspaceSnapshots(), n.completed = d, d && s.tasks.splice(i, 1), ee(async () => {
            ge.recordTaskCompletion(n, d), l.getToken() && await l.toggleTaskCompletion(o, d);
          }).catch(async () => {
            n.completed = !d, d && c.columns.includes(s) && !s.tasks.some((r) => r.id === o) && s.tasks.splice(Math.min(i, s.tasks.length), 0, n), ge.recordTaskCompletion(n, !d), c.emptyText = "任务完成状态保存失败，请重试。";
          });
          break;
        }
      }
    } else if (e === "update-task-title") {
      const o = String(t?.taskId || t?.task?.id || t?.id || ""), s = String(t?.content !== void 0 ? t.content : t?.newContent || "");
      for (const i of c.columns) {
        const n = i.tasks.find((d) => String(d.id) === o);
        if (n && s) {
          n.content = s, l.getToken() && l.updateTask(o, { content: s });
          break;
        }
      }
    } else if (e === "update-task-desc") {
      const o = String(t?.taskId || ""), s = String(t?.description || "");
      for (const i of c.columns) {
        const n = i.tasks.find((d) => String(d.id) === o);
        if (n) {
          n.description = s, l.getToken() && l.updateTask(o, { description: s });
          break;
        }
      }
    } else if (e === "delete-task-submit") {
      const o = String(t?.taskId || t || "");
      for (const s of c.columns) {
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
    return j.visible;
  },
  set isOpen(e) {
    j.visible = e;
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
    for (const a of X) a(e, t);
  }
};
export {
  Ae as a,
  L as b,
  ge as c,
  Q as d,
  c as e,
  S as f,
  $ as g,
  Se as t
};
