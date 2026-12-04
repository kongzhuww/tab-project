import { t as T, w as Z } from "./module-state-B3YxSGkG.js";
import { t as f, a as ce, c as pe, i as je, p as $e, b as Ne } from "./todoist.service-DQ2VwTCP.js";
import { r as H, a as Ge } from "./vendor-vue-CDQTI_pw.js";
import { w as ee } from "./window-manager.store-DYh1bOf9.js";
import { t as J } from "./_plugin-vue_export-helper-DUfK8-rK.js";
import { openTodoistTask as Ve } from "./task-navigation-ea-3eXwS.js";
const Fe = H({ labels: [] });
let Ae = {}, Le = !1, de = 0, F;
function ze() {
  de++, F?.abort(), F = void 0;
}
const Te = "todoist_labels_cache_v1";
function le(t) {
  Fe.labels = t.map((e) => ({ ...e }));
}
async function Ye(t = !1) {
  if (!T.active) return;
  if (!t && typeof localStorage < "u")
    try {
      const i = localStorage.getItem(Te);
      if (i) {
        const n = JSON.parse(i);
        if (Array.isArray(n) && n.length > 0) {
          le(n);
          return;
        }
      }
    } catch {
    }
  ze();
  const e = new AbortController();
  F = e;
  const o = de, s = T.session;
  try {
    const i = await f.getLabels(e.signal);
    if (!e.signal.aborted && o === de && s === T.session && T.active && Array.isArray(i)) {
      const n = i.map((a) => ({ id: a.id, name: a.name }));
      if (le(n), typeof localStorage < "u")
        try {
          localStorage.setItem(Te, JSON.stringify(n));
        } catch {
        }
    }
  } catch {
    e.signal.aborted || console.warn("[Todoist Labels] Cloud refresh failed.");
  } finally {
    F === e && (F = void 0);
  }
}
function He(t) {
  Ae = Object.freeze({ ...t });
}
function Ke(t) {
  Le = t;
}
function Ue(t, e) {
  Ae.startDrag?.(t, e);
}
const dt = Object.freeze({
  update: le,
  refresh: Ye,
  setActions: He,
  setMounted: Ke,
  startDrag: Ue,
  get active() {
    return Le;
  }
});
function W(t = /* @__PURE__ */ new Date()) {
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
}
const Re = "todoist_local_completed_tasks_v1";
function Ee() {
  try {
    const t = JSON.parse(localStorage.getItem(Re) || "{}");
    return !t || typeof t != "object" || Array.isArray(t) ? {} : Object.fromEntries(Object.entries(t).filter(([, e]) => e && typeof e == "object" && typeof e.id == "string" && typeof e.content == "string"));
  } catch {
    return {};
  }
}
function qe(t) {
  localStorage.setItem(Re, JSON.stringify(t));
}
function ue(t) {
  const e = t.completedAt || t.completed_at || t.completed_date, o = new Date(e || "");
  return Number.isFinite(o.getTime()) ? W(o) : "";
}
function fe(t, e = pe()) {
  const o = t._taskRaw || t.raw || t, s = String(t.task_id || t.id), i = t.description || o.description || "", n = t.startDate || e(s, i), a = o.due?.datetime || o.due?.date || t.dueDate || "";
  let c = $e(n || a);
  if (!n && /T.*(?:Z|[+-]\d{2}:?\d{2})$/i.test(a)) {
    const r = new Date(a);
    Number.isFinite(r.getTime()) && (c = {
      date: W(r),
      time: `${String(r.getHours()).padStart(2, "0")}:${String(r.getMinutes()).padStart(2, "0")}`
    });
  }
  return {
    id: s,
    content: t.content || "未命名任务",
    completed: typeof t.completed == "boolean" ? t.completed : je(t),
    priority: t.priority || 1,
    labels: t.labels || [],
    raw: o,
    scheduledDate: c.date,
    time: c.time,
    dueText: o.due?.string || o.due?.date || "",
    thumbUrl: i.match(/!\[.*?\]\(((?:https?:\/\/|data:image\/)[^\s\)]+)\)/)?.[1]
  };
}
let R = [], O = 0, x = "", Ce = !1, N = !1;
const _ = /* @__PURE__ */ new Map(), z = /* @__PURE__ */ new Set(), we = "todoist_calendar_cache_v1";
function Be() {
  if (!Ce && (Ce = !0, !(typeof localStorage > "u")))
    try {
      const t = localStorage.getItem(we);
      if (!t) return;
      const e = JSON.parse(t);
      if (!e || typeof e != "object") return;
      if (Array.isArray(e.activeTasks) && Number.isFinite(e.savedAt) && e.savedAt > 0 && (R = e.activeTasks, O = e.savedAt, x = typeof e.savedDay == "string" ? e.savedDay : ""), Array.isArray(e.history))
        for (const o of e.history)
          Array.isArray(o) && typeof o[0] == "string" && o[1] && Array.isArray(o[1].items) && _.set(o[0], o[1]);
    } catch {
    }
}
function Ie() {
  if (!(typeof localStorage > "u"))
    try {
      const t = [..._.entries()].slice(-14);
      localStorage.setItem(we, JSON.stringify({
        savedAt: O,
        savedDay: x,
        activeTasks: R,
        history: t
      }));
    } catch {
    }
}
const k = H({
  collapsed: !1,
  selectedDate: W(),
  badgeText: "Todoist",
  monthLabel: "",
  yearLabel: "",
  cells: [],
  agendaTitle: "",
  todoItems: [],
  todoLoading: !1,
  emptyText: "",
  writeError: ""
}), te = /* @__PURE__ */ new Set();
let he = 0, M;
function G() {
  he++, M?.abort(), M = void 0, k.todoLoading = !1;
}
function V() {
  const t = k, e = pe(), o = R.filter((r) => !je(r)).map((r) => fe(r, e)), s = t.selectedDate, i = new Map(t.todoItems.map((r, l) => [r.id, l])), n = Object.values(Ee()).filter((r) => !z.has(r.id)), a = /* @__PURE__ */ new Map();
  for (const r of [..._.get(s)?.items || [], ...n])
    !z.has(r.id) && (r.scheduledDate || ue(r)) === s && a.set(r.id, r);
  for (const r of o) r.scheduledDate === s && a.set(r.id, r);
  t.todoItems = [...a.values()].sort((r, l) => {
    const h = i.get(r.id), u = i.get(l.id);
    return h !== void 0 && u !== void 0 ? h - u : h !== void 0 ? -1 : u !== void 0 ? 1 : (r.time || "").localeCompare(l.time || "");
  }), t.agendaTitle = s === W() ? J("todoist.calendar.todayTasks") : J("todoist.calendar.dateTasks", { date: s });
  const c = /* @__PURE__ */ new Map();
  for (const r of [...Array.from(_.values()).flatMap((l) => l.items), ...n, ...o]) {
    const l = r.scheduledDate || ue(r);
    l && (c.has(l) || c.set(l, /* @__PURE__ */ new Set()), c.get(l).add(r.id));
  }
  for (const r of t.cells)
    r.itemCount = c.get(r.date)?.size || 0, r.hasDot = r.itemCount > 0, r.title = r.itemCount ? J("todoist.calendar.cellTaskCount", { date: r.date, count: r.itemCount }) : r.date;
}
const P = {
  state: k,
  cancelReads: G,
  invalidateReads() {
    if (G(), N = !0, O = 0, x = "", _.clear(), z.clear(), typeof localStorage < "u")
      try {
        localStorage.removeItem(we);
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
    G(), O = 0;
    const o = String(t.task_id || t.id), s = Ee();
    if (e) {
      z.delete(o);
      const i = fe(t);
      s[o] = { ...i, scheduledDate: t.scheduledDate || i.scheduledDate, completed: !0, completedAt: (/* @__PURE__ */ new Date()).toISOString() }, R = R.filter((n) => String(n.id) !== o);
    } else
      z.add(o), delete s[o], R.some((i) => String(i.id) === o) || R.push({ ...t.raw || t._taskRaw || t, id: o, checked: !1, is_completed: !1, completed: !1 });
    try {
      qe(s);
    } catch {
      k.writeError = "完成状态的本机记录未保存，请核对。";
    }
    _.clear(), V();
  },
  async loadTodosForDate(t, e = !1) {
    if (!T.active || T.pendingWrites) return;
    Be(), G();
    const o = new AbortController();
    M = o;
    const s = he, i = T.session;
    t ||= W();
    const n = W(), a = () => !o.signal.aborted && s === he && i === T.session && T.active && k.selectedDate === t && !T.pendingWrites;
    k.selectedDate = t, k.emptyText = "", V();
    const c = e || N || !O || x !== n, r = _.get(t), l = e || N || !r || x !== n;
    if (!c && !l) {
      k.todoLoading = !1, M === o && (M = void 0);
      return;
    }
    k.todoLoading = !0;
    try {
      if (c) {
        const h = await f.listCalendarTasks(o.signal);
        if (!a()) return;
        R = h, O = Date.now(), x = n, N = !1, Ie(), V();
      }
      if (l) {
        const h = /* @__PURE__ */ new Date(`${t}T00:00:00`);
        h.setDate(h.getDate() + 1);
        try {
          const u = await f.getCompletedTasks({ since: (/* @__PURE__ */ new Date(`${t}T00:00:00`)).toISOString(), until: h.toISOString(), limit: 200 }, o.signal);
          if (!a()) return;
          const p = u.items.filter((w) => ue(w) === t).map((w) => ({
            ...fe(w),
            completed: !0,
            completedAt: w.completed_at
          }));
          _.set(t, { items: p, savedAt: Date.now() }), _.size > 42 && _.delete(_.keys().next().value), x = n, N = !1, Ie();
        } catch (u) {
          a() && (k.emptyText = "完成历史：" + ce(u) + " 现有任务保留。");
        }
      }
      a() && V();
    } catch (h) {
      a() && (k.emptyText = ce(h) + " 当前日期的已有数据保留。");
    } finally {
      a() && (k.todoLoading = !1), M === o && (M = void 0);
    }
  },
  async toggleTodoItem(t) {
    if (T.pendingWrites) return;
    const e = !t.completed;
    k.writeError = "", await Z(async () => {
      G();
      try {
        if (await f.toggleTaskCompletion(t.id, e), this.recordTaskCompletion(t, e), f.invalidateWorkspaceSnapshots(), e)
          for (const o of d.columns) o.tasks = o.tasks.filter((s) => String(s.id) !== t.id);
        else T.active && await ve.loadWorkspace(void 0, void 0, !0);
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
    Object.assign(k, t), V(), t.selectedDate && t.selectedDate !== e && this.loadTodosForDate(t.selectedDate);
  },
  onAction(t) {
    return te.add(t), () => {
      te.delete(t);
    };
  },
  dispatch(t, e) {
    for (const o of te)
      try {
        o(t, e);
      } catch {
        k.emptyText = "日历操作未完成，请重新打开。";
      }
  }
}, d = H({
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
}), se = /* @__PURE__ */ new Set();
let ge = 0, Y;
function oe() {
  ge++, Y?.abort(), Y = void 0, d.loading = !1;
}
const ve = {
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
    return se.add(t), () => {
      se.delete(t);
    };
  },
  async loadWorkspace(t, e, o = !1) {
    if (!T.active) return;
    if (d.movingTaskId) {
      d.moveMessage = "位置已在本页移动，正在后台保存；完成后可刷新看板。";
      return;
    }
    oe();
    const s = new AbortController();
    Y = s;
    const i = T.session, n = ge, a = () => !s.signal.aborted && T.active && i === T.session && n === ge, c = t || d.view || typeof localStorage < "u" && localStorage.getItem("todoist_last_active_view") || "inbox", r = e || (c === "projects" ? d.activeProjectId || f.getActiveProjectId() : void 0), l = c !== d.view || c === "projects" && r !== d.activeProjectId;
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
    const h = (p) => {
      if (!a()) return;
      const w = pe(), v = {
        ...p,
        projects: p.projects.map((S) => ({ ...S })),
        availableLabels: [...p.availableLabels || []],
        columns: p.columns.map((S) => ({
          ...S,
          _groupRaw: S._groupRaw ? { ...S._groupRaw } : void 0,
          tasks: S.tasks.map((C) => ({
            ...C,
            startDate: w(C.id, C.description),
            labels: C.labels ? [...C.labels] : void 0,
            _taskRaw: C._taskRaw ? {
              ...C._taskRaw,
              labels: [...C._taskRaw.labels || []],
              due: C._taskRaw.due ? { ...C._taskRaw.due } : null
            } : void 0
          }))
        }))
      };
      d.moveNeedsRefresh = !1, !d.movingTaskId && d.moveError && (d.moveMessage = "", d.moveError = !1), this.updateState({
        ...v,
        view: c,
        loading: !1,
        emptyText: v.readWarning || (v.columns.length ? "" : "暂无待办任务")
      }), window.LogicWeaverTodoistMainWorkspace?.updateState?.({
        title: c === "projects" ? "项目" : c === "today" ? "今天" : "收件箱"
      });
    }, u = o ? null : f.getFastSnapshot(c, r);
    u && u.columns && u.columns.length > 0 ? h(u) : l && !d.columns.length ? (this.updateState({ columns: [], emptyText: "", activeProjectId: r || "" }), this.setLoading(!0)) : d.columns.length || this.setLoading(!0);
    try {
      if (await f.initToken(), !a()) return;
      if (d.accountConfigured = !!f.getToken().trim(), !d.accountConfigured) {
        this.updateState({ loading: !1, columns: [], projects: [], availableLabels: [], emptyText: "" });
        return;
      }
      let p = null;
      if (!u && !o) {
        const v = await f.getCachedWorkspaceData(c, r);
        if (!a()) return;
        v && Array.isArray(v.columns) && v.columns.length > 0 && (p = v, h(v), this.setLoading(!1));
      }
      const w = await f.loadWorkspaceData(c, r, o, s.signal);
      w !== u && w !== p && h(w);
    } catch (p) {
      a() && (this.setLoading(!1), this.updateState({ emptyText: ce(p) }));
    } finally {
      Y === s && (Y = void 0);
    }
  },
  async moveTask(t, e, o) {
    const s = d, i = (g) => (s.moveMessage = g, s.moveError = !0, !1);
    if (!T.active || s.movingTaskId) return !1;
    if (s.moveNeedsRefresh) return i("上次保存结果未确认，请先刷新看板核对；未重复提交。");
    const n = s.columns.find((g) => g.tasks.some((y) => y.id === t)), a = n?.tasks.find((g) => g.id === t);
    if (!n || !a || a.completed || t.startsWith("optimistic-")) return i("任务尚未保存或已完成，不能移动。");
    if (o === t) return !0;
    const c = s.view, r = s.activeProjectId, l = s.columns, h = n.tasks.indexOf(a), u = n.tasks[h + 1]?.id, p = n.tasks[h - 1]?.id, w = {
      dueDate: a.dueDate,
      dueText: a.dueText,
      dueString: a.dueString,
      isDueToday: a.isDueToday,
      isOverdue: a.isOverdue
    }, v = c === "today", S = v && !e.projectId;
    if (e.dueDate && (!v || e.dueDate !== (/* @__PURE__ */ new Date()).toLocaleDateString("en-CA")))
      return i("这里只支持将逾期任务拖到今天；其他日期请使用日期设置。");
    if (!e.dueDate && e.sectionId === void 0) return i("目标板块未就绪，未提交移动。");
    if (!e.dueDate && !e.projectId && !S) return i("目标项目未就绪，未提交移动。");
    const C = e.dueDate ? s.columns.find((g) => g.sectionId === "today") : S ? s.columns.find((g) => g.sectionId === e.sectionId) : s.columns.find((g) => g.projectId === e.projectId && g.sectionId === e.sectionId), D = e.dueDate ? n.sectionId !== "today" : !S && (String(a._taskRaw?.project_id || n.projectId || "") !== e.projectId || String(a._taskRaw?.section_id || n.sectionId || "") !== e.sectionId);
    if (!D && n === C && o === void 0 && n.tasks[n.tasks.length - 1]?.id === t) return !0;
    if (S && e.sectionId === "overdue" && n.sectionId !== "overdue")
      return i("逾期是日期汇总，不是板块，不能把未逾期任务拖成逾期。");
    const j = o ? C?.tasks.find((g) => g.id === o) : void 0;
    if (S && !C || o && !j)
      return i("目标板块或任务已改变，请重新拖动。");
    const $ = D && !S ? "" : String(a._taskRaw?.parent_id || ""), Se = e.projectId || String(a._taskRaw?.project_id || n.projectId || ""), Pe = e.projectId ? e.sectionId : String(a._taskRaw?.section_id || "");
    if (j && !v && String(j._taskRaw?.parent_id || "") !== $)
      return i("不能通过平面看板改变任务的父子关系，请在 Todoist 中调整。");
    const ye = (C?.tasks || []).filter((g) => g.id !== t && (v || String(g._taskRaw?.parent_id || "") === $)), ke = j ? ye.findIndex((g) => g.id === j.id) + 1 : ye.length + 1;
    if (C && ke < 1) return i("目标任务位置已改变，请重试拖动。");
    s.movingTaskId = t, s.moveMessage = "位置已在本页移动，正在后台保存…", s.moveError = !1, oe(), f.invalidateWorkspaceSnapshots();
    let Q = !1, A, K = !1, U = !1;
    const De = () => l === s.columns && c === s.view && r === s.activeProjectId, X = (g) => {
      if (!De()) return !1;
      const y = s.columns.find((m) => m.tasks.some((L) => L.id === t)), I = y?.tasks.find((m) => m.id === t) || (K && U ? a : void 0);
      if (!I) return !1;
      let b = e.dueDate ? s.columns.find((m) => m.sectionId === "today") : S ? s.columns.find((m) => m.sectionId === e.sectionId) : s.columns.find((m) => m.projectId === e.projectId && m.sectionId === e.sectionId);
      const q = !b && v && !S;
      if (q && (b = n), !b && S) return !1;
      if (y && y.tasks.splice(y.tasks.indexOf(I), 1), A) {
        const m = { ...I._taskRaw };
        for (const L of ["project_id", "section_id", "parent_id", "child_order", "day_order", "due"])
          Object.prototype.hasOwnProperty.call(A, L) && (m[L] = A[L]);
        I._taskRaw = m;
      }
      if (e.dueDate && (I.dueDate = A?.due?.date || e.dueDate, I.dueText = "今天", I.dueString = A?.due?.string || e.dueDate, I.isDueToday = !0, I.isOverdue = !1), b) {
        const m = q ? Math.min(h, b.tasks.length) : g && o ? b.tasks.findIndex((L) => L.id === o) : -1;
        b.tasks.splice(m < 0 ? b.tasks.length : m, 0, I);
      }
      return U = !b, !0;
    }, We = () => {
      if (!K || !De() || !s.columns.includes(n)) return !1;
      const g = s.columns.find((m) => m.tasks.some((L) => L.id === t)), y = g?.tasks.find((m) => m.id === t) || (U ? a : void 0);
      if (!y) return !1;
      g && g.tasks.splice(g.tasks.indexOf(y), 1);
      const I = u ? n.tasks.findIndex((m) => m.id === u) : -1, b = p ? n.tasks.findIndex((m) => m.id === p) : -1, q = I >= 0 ? I : b >= 0 ? b + 1 : Math.min(h, n.tasks.length);
      return n.tasks.splice(q, 0, y), e.dueDate && y.dueDate === e.dueDate && y.dueText === "今天" && y.dueString === e.dueDate && y.isDueToday && !y.isOverdue && Object.assign(y, w), U = !1, !0;
    };
    try {
      return await Z(async () => {
        try {
          if (K = X(!0), !K) throw new Error("看板已改变");
          if (D) {
            if (A = e.dueDate ? await f.setTaskDueDate(t, e.dueDate) : await f.moveTask(t, { projectId: e.projectId, sectionId: e.sectionId }), e.dueDate && String(A?.due?.date || "").slice(0, 10) !== e.dueDate)
              throw new Error("截止日期回复未确认");
            Q = !0;
          }
          if (C && (!D || o)) {
            const y = await f.reorderTask(t, ke, v);
            if (Se && String(y.project_id) !== Se || String(y.section_id || "") !== Pe || String(y.parent_id || "") !== $)
              throw Q = !1, new Error("任务位置在保存期间发生变化，请刷新核对");
            A = { ...A, ...y };
          }
          const g = X(!0);
          return s.moveMessage = g ? "" : "任务位置已保存；看板已切换，请手动刷新核对。", !0;
        } catch {
          if (s.moveNeedsRefresh = !0, Q)
            return X(!1), i("板块移动已确认，但排序未确认；保留已确认板块，请刷新核对，未自动重试。");
          const g = We();
          return i(g ? "本页显示已恢复到拖动前；云端保存结果未确认，请刷新核对，未自动重试。" : "云端保存结果未确认；看板已改变，请刷新核对，未自动重试。");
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
      let n = e?.projectId || e?.group?.projectId || void 0, a = e?.sectionId !== void 0 ? e.sectionId : e?.group?.sectionId, c = e?.dueDate, r = e?.dueText, l = e?.dueString;
      if (!c && !l && s) {
        const u = Ne(s);
        u && (c = u.date, r = u.label + (u.time ? ` ${u.time}` : ""), l = u.time ? `${u.date} ${u.time}` : u.date, s = u.cleanTitle || s);
      }
      i === "projects" ? n || (n = d.activeProjectId || void 0) : i === "today" && !c && !l && (l = "today", c = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10), r = "今天");
      const h = a || void 0;
      if (s) {
        const u = `optimistic-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`, p = {
          id: u,
          content: s,
          completed: !1,
          priority: 1,
          labels: [],
          dueDate: c || "",
          dueText: r || (c ? c.slice(5) : l === "today" ? "今天" : ""),
          dueString: l || c || "",
          isOverdue: !1
        };
        let w = d.columns.find((D) => !!(e?.group && D === e.group || a !== void 0 && D.sectionId === a));
        !w && d.columns.length > 0 && (w = d.columns[0]), w && w.tasks.push(p);
        const v = Array.isArray(e?.attachments) ? e.attachments : [];
        v.length > 0 && (p.description = v.map((D) => `![${D.file_name}](${D.file_url})`).join(`

`));
        const S = {
          content: s,
          project_id: n,
          section_id: h
        };
        return c ? S.due_date = c : l && (S.due_string = l), (v.length > 0 ? f.createTaskWithAttachments({
          ...S,
          attachments: v
        }) : f.createTask(S)).then((D) => {
          if (D && D.id) {
            p.id = String(D.id), p._taskRaw = D, D.url && (p.url = D.url);
            try {
              f.updateLocalCacheOnTaskCreated(D, i, n, w?.sectionId);
            } catch {
            }
          }
          return !0;
        }).catch((D) => {
          if (console.error("[Todoist] Create task error:", D), w) {
            const j = w.tasks.findIndex(($) => $.id === u);
            j >= 0 && w.tasks.splice(j, 1);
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
          oe(), f.invalidateWorkspaceSnapshots(), a.completed = c, c && i.tasks.splice(n, 1), Z(async () => {
            P.recordTaskCompletion(a, c), f.getToken() && await f.toggleTaskCompletion(s, c);
          }).catch(async () => {
            a.completed = !c, c && d.columns.includes(i) && !i.tasks.some((r) => r.id === s) && i.tasks.splice(Math.min(n, i.tasks.length), 0, a), P.recordTaskCompletion(a, !c), d.emptyText = "任务完成状态保存失败，请重试。";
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
    for (const s of se)
      try {
        s(t, e);
      } catch (i) {
        console.error(`[TodoistTaskList] Handler error for action ${t}:`, i);
      }
  }
}, Je = typeof localStorage < "u" && localStorage.getItem("todoist_last_active_view") || "inbox", xe = H({ view: Je });
let me = {}, Me = !1;
function Oe(t) {
  if (xe.view = t, typeof localStorage < "u")
    try {
      localStorage.setItem("todoist_last_active_view", t);
    } catch {
    }
}
function Ze(t) {
  me = Object.freeze({ ...t });
}
function Qe(t) {
  Me = t;
}
async function Xe(t) {
  Oe(t), await ve.loadWorkspace(t), me.switchView && await me.switchView(t);
}
const lt = Ge(xe), ut = Object.freeze({
  update: Oe,
  setActions: Ze,
  setMounted: Qe,
  switchView: Xe,
  get active() {
    return Me;
  }
}), E = H({
  get isOpen() {
    return T.visible;
  },
  set isOpen(t) {
    T.visible = t;
  },
  title: "收件箱",
  isSaving: !1,
  timerMinutes: 30,
  labelCount: 0,
  isCalendarOpen: !0,
  isLabelPopoverOpen: !1
}), ie = /* @__PURE__ */ new Set(), ft = {
  get state() {
    return E;
  },
  updateState(t) {
    Object.assign(E, t);
  },
  open() {
    ee.open("todoist");
  },
  close() {
    return ee.close("todoist");
  },
  minimize() {
    ee.minimize("todoist");
  },
  refresh() {
    ve.loadWorkspace(void 0, void 0, !0);
  },
  // Compatibility bridge only; there is no remote order-save implementation.
  save() {
    this.dispatch("save");
  },
  toggleCalendar() {
    E.isCalendarOpen = !E.isCalendarOpen, this.dispatch("toggle-calendar", { isOpen: E.isCalendarOpen });
  },
  toggleLabelPopover() {
    E.isLabelPopoverOpen = !E.isLabelPopoverOpen;
  },
  onAction(t) {
    return ie.add(t), () => {
      ie.delete(t);
    };
  },
  dispatch(t, e) {
    for (const o of ie) o(t, e);
  }
}, be = "todoistCalendarCacheV1", ne = "googleCalendarDayLineCacheV1", B = "googleCalendarSessionTokenV1", ae = "https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.calendarlist.readonly", et = [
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
function tt(t) {
  const e = et[t];
  return e ? J(e) : "";
}
function _e(t) {
  return typeof window.storageGet == "function" ? window.storageGet(t) : new Promise((e) => {
    typeof chrome < "u" && chrome?.storage?.local?.get ? chrome.storage.local.get(t, e) : e({});
  });
}
async function re(t) {
  if (typeof chrome > "u" || !chrome.storage?.local) throw new Error("日历缓存存储不可用");
  await chrome.storage.local.set(t);
}
class st {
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
      const o = (await _e([ne]))?.[ne];
      o && Array.isArray(o.events) && (this.googleCalendars = o.calendars || [], this.googleEvents = o.events || [], this.googleSavedAt = Number(o.savedAt || 0), this.googleRangeStart = String(o.rangeStart || ""), this.googleRangeEnd = String(o.rangeEnd || ""), this.googleEvents.length > 0 && (this.isGoogleConnected = !0));
    } catch (e) {
      console.warn("[CalendarService] Failed to load Google Calendar cache", e);
    }
    this.publishCalendarViews(), this.loadGoogleCalendarRange(!1, !1).catch(() => {
    });
  }
  initControllers() {
    P.onAction(async (e, o) => {
      if (e === "init")
        try {
          this.syncSidebarToVue();
        } catch {
        }
      else if (e === "toggle-collapsed") {
        const s = P.state.collapsed;
        P.setCollapsed(s);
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
    const e = await _e(["gmailOAuthClientId"]);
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
    const s = (await chrome.storage.local.get(B))[B];
    if (s?.token && s.scope === ae && Number(s.expiresAt || 0) > Date.now() + 3e4)
      return s.token;
    const i = await this.loadGoogleCalendarClientId();
    if (!/^\d+-[\w-]+\.apps\.googleusercontent\.com$/i.test(i))
      throw new Error("请先在设置中填写 Google OAuth Client ID");
    const n = chrome.identity;
    if (!n?.getRedirectURL || !n?.launchWebAuthFlow) {
      if (!e) return "";
      throw new Error("当前版本已移除 Chrome identity 权限，Google 日历 OAuth 在此构建中不可用（本地日程不受影响）。");
    }
    const a = new URL("https://accounts.google.com/o/oauth2/v2/auth"), c = crypto.randomUUID();
    a.searchParams.set("client_id", i), a.searchParams.set("redirect_uri", n.getRedirectURL("google")), a.searchParams.set("response_type", "token"), a.searchParams.set("scope", ae), a.searchParams.set("include_granted_scopes", "true"), a.searchParams.set("prompt", e ? "consent" : "none"), a.searchParams.set("state", c);
    const r = await n.launchWebAuthFlow({ url: a.href, interactive: e });
    if (!r) throw new Error(e ? "Google 授权已取消" : "Google 日历尚未连接");
    const l = new URLSearchParams(new URL(r).hash.replace(/^#/, ""));
    if (l.get("state") !== c) throw new Error("Google 授权状态校验失败");
    if (l.get("error")) throw new Error(l.get("error_description") || l.get("error") || "");
    const h = l.get("access_token");
    if (!h) throw new Error("Google 没有返回日历访问令牌");
    return await chrome.storage.local.set({
      [B]: {
        token: h,
        scope: ae,
        expiresAt: Date.now() + Math.max(300, Number(l.get("expires_in") || 3600)) * 1e3
      }
    }), h;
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
    if (n.status === 401 && typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.remove(B), !n.ok) {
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
        (l) => l.selected !== !1 && l.accessRole !== "freeBusyReader"
      ), r = [];
      for (const l of c)
        try {
          const h = new URLSearchParams({
            singleEvents: "true",
            orderBy: "startTime",
            showDeleted: "false",
            maxResults: "250",
            timeMin: s.start.toISOString(),
            timeMax: s.end.toISOString()
          });
          ((await this.googleCalendarApi(`/calendars/${encodeURIComponent(l.id)}/events?${h}`))?.items || []).forEach((p) => {
            r.push({
              ...p,
              _calendarId: l.id,
              _calendarName: l.summary || "Google 日历",
              _calendarColor: l.backgroundColor || "#2563eb",
              _calendarAccessRole: l.accessRole || "reader"
            });
          });
        } catch {
        }
      this.googleCalendars = c, this.googleEvents = r, this.googleSavedAt = Date.now(), this.googleRangeStart = s.startKey, this.googleRangeEnd = s.endKey, this.isGoogleConnected = !0, await re({
        [ne]: {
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
    return o?.aborted || this.taskWrites.size ? Promise.resolve(!1) : !o && this.todoistLoad ? this.todoistLoad : !e && this.todoistTasks.length && Date.now() - this.todoistSavedAt < 2 * 6e4 ? (this.publishCalendarViews(), Promise.resolve(!0)) : o ? this.readTodoistCalendar(o) : (this.todoistLoad = this.readTodoistCalendar().finally(() => {
      this.todoistLoad = null;
    }), this.todoistLoad);
  }
  async readTodoistCalendar(e) {
    const o = this.taskRevision, s = ++this.taskReadSequence, i = () => !e?.aborted && s === this.taskReadSequence && o === this.taskRevision;
    this.isTodoistLoading = !0;
    try {
      const { todoistService: n } = await import("./todoist.service-DQ2VwTCP.js").then((c) => c.e);
      if (!i()) return !1;
      const a = await n.listCalendarTasks(e);
      if (!i()) return !1;
      if (!Array.isArray(a)) throw new Error("任务返回格式无效");
      this.todoistTasks = a, this.todoistSavedAt = Date.now();
      try {
        await re({
          [be]: { tasks: this.todoistTasks, savedAt: this.todoistSavedAt }
        });
      } catch {
        return !1;
      }
      return i();
    } catch {
      return !1;
    } finally {
      s === this.taskReadSequence && (this.isTodoistLoading = !1), i() && this.publishCalendarViews();
    }
  }
  async assignTaskToDate(e, o) {
    const s = String(e || "").trim(), i = /* @__PURE__ */ new Date(o + "T00:00:00Z");
    return !s || !/^\d{4}-\d{2}-\d{2}$/.test(o) || !Number.isFinite(i.getTime()) || i.toISOString().slice(0, 10) !== o || this.taskWrites.has(s) ? null : (this.taskWrites.add(s), ++this.taskRevision, Z(async () => {
      try {
        const { todoistService: n } = await import("./todoist.service-DQ2VwTCP.js").then((r) => r.e), a = await n.setTaskDueDate(s, o);
        if (!a || String(a.id) !== s) throw new Error("任务更新结果未确认");
        const c = this.todoistTasks.findIndex((r) => String(r.id) === s);
        c >= 0 ? this.todoistTasks[c] = a : this.todoistTasks.push(a), this.todoistSavedAt = Date.now(), this.publishCalendarViews();
        try {
          await re({
            [be]: { tasks: this.todoistTasks, savedAt: this.todoistSavedAt }
          });
        } catch {
        }
        return a;
      } catch {
        return null;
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
    this.dropDate = String(e || "");
  }
  openTask(e, o = !1) {
    const s = this.todoistTasks.find((i) => String(i.id) === String(e));
    s && (o ? window.open(s.url || `https://app.todoist.com/app/task/${s.id}`, "_blank", "noopener,noreferrer") : Ve(String(s.id)));
  }
  publishCalendarViews() {
    this.syncSidebarToVue();
  }
  syncSidebarToVue() {
    const e = this.currentMonth.getFullYear(), o = this.currentMonth.getMonth(), i = (new Date(e, o, 1).getDay() + 6) % 7, n = this.dateKey(/* @__PURE__ */ new Date()), a = this.selectedDate || n, c = Array.from({ length: 42 }, (r, l) => {
      const h = new Date(e, o, 1 - i + l), u = this.dateKey(h);
      return {
        date: u,
        dayNumber: h.getDate(),
        isOutside: h.getMonth() !== o,
        isToday: u === n,
        isSelected: u === a,
        itemCount: 0,
        title: u,
        hasDot: !1
      };
    });
    P.updateState({
      badgeText: "Todoist",
      monthLabel: tt(o),
      yearLabel: String(e),
      cells: c,
      selectedDate: a
    });
  }
}
const ht = new st();
export {
  ut as a,
  P as b,
  ht as c,
  ve as d,
  ft as e,
  E as f,
  lt as g,
  oe as h,
  d as i,
  k as j,
  G as k,
  ze as l,
  dt as t
};
