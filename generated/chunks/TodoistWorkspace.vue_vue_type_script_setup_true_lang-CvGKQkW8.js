import { r as Ht, a as Yo, d as Ft, b as d, e as f, F as at, f as e, u as o, n as Z, t as g, w as pt, h as Et, o as oe, s as zt, l as ut, p as J, m as $, x as M, C as bo, L as je, j as bt, g as et, i as It, q as Pt, v as Yt, k as qt, z as se, A as We, y as Ot, J as Ve, E as qo } from "./vendor-vue-F3c1IavX.js";
import { a as Y, t as h, w as yo, b as Xo, _ as ne, i as Ne, d as Jo, o as Jt, f as Qo, p as Zo } from "./_plugin-vue_export-helper-BHnenOGm.js";
import { t as tt, c as dt, d as ee, e as Tt, f as ts, a as no, b as es, g as os } from "./main-workspace-store-D_vm5FbA.js";
import { t as rt, d as ss, s as ns, p as fe, g as io, f as Le, b as is } from "./todoist.service-B0IjUgQn.js";
import { u as ko } from "./useWindowDraggable-CBFYSnOU.js";
import { o as as, w as ve, c as rs } from "./api-client-CwOtWpkb.js";
import { A as ls } from "./AccountSetupGuide-CGUU7ZpS.js";
import { openTodoistTask as ds, pendingTodoistTask as ao } from "./task-navigation-BdVRJpbx.js";
import { a as Ke } from "./image-viewer-store-Dd55WcSo.js";
import { m as cs, T as us } from "./task-resource-Cs4kzJPJ.js";
import { g as wo, T as ps } from "./TaskRepositoryLinks-f8WteaxT.js";
import { g as ms } from "./bili-video-links-DXpyplJq.js";
import { g as fs } from "./web-site-links-BSIympLj.js";
import { a as To } from "./repo-detail-store-Co8GZGZ2.js";
import { biliMiniPlayerController as vs } from "./mini-player-store-BtXQAXvN.js";
import { u as gs } from "./useMachine-BxlMKBwd.js";
import { I as ze, T as Ue } from "./TodoistDatePickerPopover-DqlbP_r0.js";
import { m as hs } from "./core-utils-9NI7MY7O.js";
import { n as bs } from "./store-BVpMc6vJ.js";
import { u as ys } from "./workspace-wallpaper-g8NbwzFR.js";
import { W as ks } from "./WorkspaceWallpaperLayer-C4f_-uOV.js";
const ws = Ht({ labels: [] });
let Do = {}, Co = !1, Be = 0, ce;
function So() {
  Be++, ce?.abort(), ce = void 0;
}
const ro = "todoist_labels_cache_v1";
function Ge(a) {
  ws.labels = a.map((t) => ({ ...t }));
}
async function Ts(a = !1) {
  if (!Y.active) return;
  if (!a && typeof localStorage < "u")
    try {
      const m = localStorage.getItem(ro);
      if (m) {
        const b = JSON.parse(m);
        if (Array.isArray(b) && b.length > 0) {
          Ge(b);
          return;
        }
      }
    } catch {
    }
  So();
  const t = new AbortController();
  ce = t;
  const i = Be, r = Y.session;
  try {
    const m = await rt.getLabels(t.signal);
    if (!t.signal.aborted && i === Be && r === Y.session && Y.active && Array.isArray(m)) {
      const b = m.map((_) => ({ id: _.id, name: _.name }));
      if (Ge(b), typeof localStorage < "u")
        try {
          localStorage.setItem(ro, JSON.stringify(b));
        } catch {
        }
    }
  } catch {
    t.signal.aborted || console.warn("[Todoist Labels] Cloud refresh failed.");
  } finally {
    ce === t && (ce = void 0);
  }
}
function Ds(a) {
  Do = Object.freeze({ ...a });
}
function Cs(a) {
  Co = a;
}
function Ss(a, t) {
  Do.startDrag?.(a, t);
}
const Pe = Object.freeze({
  update: Ge,
  refresh: Ts,
  setActions: Ds,
  setMounted: Cs,
  startDrag: Ss,
  get active() {
    return Co;
  }
}), _s = typeof localStorage < "u" && localStorage.getItem("todoist_last_active_view") || "inbox", _o = Ht({ view: _s });
let He = {}, xo = !1;
function $o(a) {
  if (_o.view = a, typeof localStorage < "u")
    try {
      localStorage.setItem("todoist_last_active_view", a);
    } catch {
    }
}
function xs(a) {
  He = Object.freeze({ ...a });
}
function $s(a) {
  xo = a;
}
async function Is(a) {
  $o(a), await tt.loadWorkspace(a), He.switchView && await He.switchView(a);
}
const lo = Yo(_o), co = Object.freeze({
  update: $o,
  setActions: xs,
  setMounted: $s,
  switchView: Is,
  get active() {
    return xo;
  }
}), Rs = ["title"], Ls = { class: "todoist-tab-text" }, Ps = ["title"], Os = { class: "todoist-tab-text" }, Es = /* @__PURE__ */ Ft({
  __name: "TodoistWorkspaceTabs",
  setup(a) {
    return (t, i) => (d(), f(at, null, [
      e("button", {
        type: "button",
        "data-view": "inbox",
        class: Z({ on: o(lo).view === "inbox" }),
        title: o(h)("todoist.inbox"),
        onClick: i[0] || (i[0] = (r) => o(co).switchView("inbox"))
      }, [
        i[2] || (i[2] = e("span", { class: "todoist-tab-icon" }, "📥", -1)),
        e("span", Ls, g(o(h)("todoist.inbox")), 1)
      ], 10, Rs),
      e("button", {
        type: "button",
        "data-view": "projects",
        class: Z({ on: o(lo).view === "projects" }),
        title: o(h)("todoist.projects"),
        onClick: i[1] || (i[1] = (r) => o(co).switchView("projects"))
      }, [
        i[3] || (i[3] = e("span", { class: "todoist-tab-icon" }, "📁", -1)),
        e("span", Os, g(o(h)("todoist.projects")), 1)
      ], 10, Ps)
    ], 64));
  }
}), uo = "todoistCalendarCacheV1", Oe = "googleCalendarDayLineCacheV1", ge = "googleCalendarSessionTokenV1", Ee = "https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.calendarlist.readonly", As = [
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
function Ms(a) {
  const t = As[a];
  return t ? h(t) : "";
}
function po(a) {
  return typeof window.storageGet == "function" ? window.storageGet(a) : new Promise((t) => {
    typeof chrome < "u" && chrome?.storage?.local?.get ? chrome.storage.local.get(a, t) : t({});
  });
}
async function Ae(a) {
  if (typeof chrome > "u" || !chrome.storage?.local) throw new Error("日历缓存存储不可用");
  await chrome.storage.local.set(a);
}
class js {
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
      const i = (await po([Oe]))?.[Oe];
      i && Array.isArray(i.events) && (this.googleCalendars = i.calendars || [], this.googleEvents = i.events || [], this.googleSavedAt = Number(i.savedAt || 0), this.googleRangeStart = String(i.rangeStart || ""), this.googleRangeEnd = String(i.rangeEnd || ""), this.googleEvents.length > 0 && (this.isGoogleConnected = !0));
    } catch (t) {
      console.warn("[CalendarService] Failed to load Google Calendar cache", t);
    }
    this.publishCalendarViews(), this.loadGoogleCalendarRange(!1, !1).catch(() => {
    });
  }
  initControllers() {
    dt.onAction(async (t, i) => {
      if (t === "init")
        try {
          this.syncSidebarToVue();
        } catch {
        }
      else if (t === "toggle-collapsed") {
        const r = dt.state.collapsed;
        dt.setCollapsed(r);
        try {
          localStorage.setItem("lw_todoist_cal_collapsed", r ? "1" : "0");
        } catch {
        }
      } else if (t === "today")
        this.goToday();
      else if (t === "prev-month")
        this.changeMonth(-1, !1);
      else if (t === "next-month")
        this.changeMonth(1, !1);
      else if (t === "prev-year")
        this.currentMonth = new Date(this.currentMonth.getFullYear() - 1, this.currentMonth.getMonth(), 1), this.publishCalendarViews();
      else if (t === "next-year")
        this.currentMonth = new Date(this.currentMonth.getFullYear() + 1, this.currentMonth.getMonth(), 1), this.publishCalendarViews();
      else if (t === "select-date")
        this.selectedDate = i, this.publishCalendarViews();
      else if (t === "drop-task") {
        const { taskId: r, date: m } = i;
        this.highlightDrop(""), await this.assignTaskToDate(r, m);
      }
    });
  }
  dateKey(t) {
    const i = t.getFullYear(), r = String(t.getMonth() + 1).padStart(2, "0"), m = String(t.getDate()).padStart(2, "0");
    return `${i}-${r}-${m}`;
  }
  friendlyDate(t) {
    const i = /* @__PURE__ */ new Date(`${t}T00:00:00`);
    return Number.isFinite(i.getTime()) ? i.toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric", weekday: "long" }) : t;
  }
  async loadGoogleCalendarClientId() {
    const t = await po(["gmailOAuthClientId"]);
    let i = String(t.gmailOAuthClientId || "").trim();
    if (!i && typeof chrome < "u" && chrome.runtime?.getURL)
      try {
        const r = await fetch(chrome.runtime.getURL("gmail-oauth-client.local.json"), { cache: "no-store" });
        if (r.ok) {
          const m = await r.json();
          i = String(m.clientId || "").trim();
        }
      } catch {
      }
    return i;
  }
  async googleCalendarToken(t = !1) {
    if (typeof chrome > "u" || !chrome.storage?.local) return "";
    const r = (await chrome.storage.local.get(ge))[ge];
    if (r?.token && r.scope === Ee && Number(r.expiresAt || 0) > Date.now() + 3e4)
      return r.token;
    const m = await this.loadGoogleCalendarClientId();
    if (!/^\d+-[\w-]+\.apps\.googleusercontent\.com$/i.test(m))
      throw new Error("请先在设置中填写 Google OAuth Client ID");
    const b = chrome.identity;
    if (!b?.getRedirectURL || !b?.launchWebAuthFlow) {
      if (!t) return "";
      throw new Error("当前版本已移除 Chrome identity 权限，Google 日历 OAuth 在此构建中不可用（本地日程不受影响）。");
    }
    const _ = new URL("https://accounts.google.com/o/oauth2/v2/auth"), I = crypto.randomUUID();
    _.searchParams.set("client_id", m), _.searchParams.set("redirect_uri", b.getRedirectURL("google")), _.searchParams.set("response_type", "token"), _.searchParams.set("scope", Ee), _.searchParams.set("include_granted_scopes", "true"), _.searchParams.set("prompt", t ? "consent" : "none"), _.searchParams.set("state", I);
    const E = await b.launchWebAuthFlow({ url: _.href, interactive: t });
    if (!E) throw new Error(t ? "Google 授权已取消" : "Google 日历尚未连接");
    const j = new URLSearchParams(new URL(E).hash.replace(/^#/, ""));
    if (j.get("state") !== I) throw new Error("Google 授权状态校验失败");
    if (j.get("error")) throw new Error(j.get("error_description") || j.get("error") || "");
    const w = j.get("access_token");
    if (!w) throw new Error("Google 没有返回日历访问令牌");
    return await chrome.storage.local.set({
      [ge]: {
        token: w,
        scope: Ee,
        expiresAt: Date.now() + Math.max(300, Number(j.get("expires_in") || 3600)) * 1e3
      }
    }), w;
  }
  async googleCalendarApi(t, i = {}, r = !1) {
    const m = await this.googleCalendarToken(r);
    if (!m) return null;
    const b = await fetch(`https://www.googleapis.com/calendar/v3${t}`, {
      ...i,
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${m}`,
        Accept: "application/json",
        ...i.body ? { "Content-Type": "application/json" } : {},
        ...i.headers || {}
      }
    });
    if (b.status === 401 && typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.remove(ge), !b.ok) {
      const _ = await b.json().catch(() => ({}));
      throw new Error(_?.error?.message || `Google Calendar API ${b.status}`);
    }
    return b.status === 204 ? null : b.json();
  }
  visibleMonthRange() {
    const t = new Date(this.currentMonth.getFullYear(), this.currentMonth.getMonth(), 1), i = (t.getDay() + 6) % 7, r = new Date(t);
    r.setDate(t.getDate() - i), r.setHours(0, 0, 0, 0);
    const m = new Date(r);
    return m.setDate(r.getDate() + 42), { start: r, end: m, startKey: this.dateKey(r), endKey: this.dateKey(m) };
  }
  async loadGoogleCalendarRange(t = !1, i = !1) {
    if (this.isGoogleLoading)
      return await new Promise((b) => this.googleWaiters.push(b)), i && !this.isGoogleConnected ? this.loadGoogleCalendarRange(t, !0) : this.isGoogleConnected;
    const r = this.visibleMonthRange();
    if (!t && this.isGoogleConnected && Date.now() - this.googleSavedAt < 15 * 6e4)
      return !0;
    this.isGoogleLoading = !0, this.googleLastError = null;
    let m = !1;
    try {
      if (!await this.googleCalendarToken(i)) throw new Error("Google 日历未授权");
      const I = ((await this.googleCalendarApi(
        "/users/me/calendarList?showDeleted=false&showHidden=false&maxResults=250"
      ))?.items || []).filter(
        (j) => j.selected !== !1 && j.accessRole !== "freeBusyReader"
      ), E = [];
      for (const j of I)
        try {
          const w = new URLSearchParams({
            singleEvents: "true",
            orderBy: "startTime",
            showDeleted: "false",
            maxResults: "250",
            timeMin: r.start.toISOString(),
            timeMax: r.end.toISOString()
          });
          ((await this.googleCalendarApi(`/calendars/${encodeURIComponent(j.id)}/events?${w}`))?.items || []).forEach((H) => {
            E.push({
              ...H,
              _calendarId: j.id,
              _calendarName: j.summary || "Google 日历",
              _calendarColor: j.backgroundColor || "#2563eb",
              _calendarAccessRole: j.accessRole || "reader"
            });
          });
        } catch {
        }
      this.googleCalendars = I, this.googleEvents = E, this.googleSavedAt = Date.now(), this.googleRangeStart = r.startKey, this.googleRangeEnd = r.endKey, this.isGoogleConnected = !0, await Ae({
        [Oe]: {
          calendars: this.googleCalendars,
          events: this.googleEvents,
          savedAt: this.googleSavedAt,
          rangeStart: this.googleRangeStart,
          rangeEnd: this.googleRangeEnd
        }
      }), this.publishCalendarViews(), m = !0;
    } catch (b) {
      this.googleLastError = b, this.googleEvents.length || (this.isGoogleConnected = !1), this.publishCalendarViews();
    } finally {
      this.isGoogleLoading = !1, this.googleWaiters.splice(0).forEach((b) => b());
    }
    return m;
  }
  googleEventsForDate(t) {
    return this.googleEvents.filter((i) => {
      if (!i || i.status === "cancelled") return !1;
      if (i.start?.date)
        return t >= i.start.date && t < String(i.end?.date || i.start.date);
      const r = new Date(i.start?.dateTime || ""), m = new Date(i.end?.dateTime || i.start?.dateTime || "");
      if (!Number.isFinite(r.getTime())) return !1;
      const b = /* @__PURE__ */ new Date(`${t}T00:00:00`), _ = new Date(b);
      return _.setDate(b.getDate() + 1), r < _ && (Number.isFinite(m.getTime()) ? m : r) > b;
    }).sort((i, r) => {
      const m = i.start?.dateTime ? new Date(i.start.dateTime).getTime() : 0, b = r.start?.dateTime ? new Date(r.start.dateTime).getTime() : 0;
      return m - b;
    });
  }
  tasksForDate(t) {
    return this.todoistTasks.filter((i) => !i || i.is_completed || !!(i.due?.is_recurring || i.due?.recurring || /every|daily|weekly|monthly|yearly|weekday|weekends|每|工作日|周期/i.test(String(i.due?.string || ""))) ? !1 : String(i.due?.date || i.due?.datetime || "").slice(0, 10) === t);
  }
  loadTodoistCalendar(t = !1, i) {
    return i?.aborted || this.taskWrites.size ? Promise.resolve(!1) : !i && this.todoistLoad ? this.todoistLoad : !t && this.todoistTasks.length && Date.now() - this.todoistSavedAt < 2 * 6e4 ? (this.publishCalendarViews(), Promise.resolve(!0)) : i ? this.readTodoistCalendar(i) : (this.todoistLoad = this.readTodoistCalendar().finally(() => {
      this.todoistLoad = null;
    }), this.todoistLoad);
  }
  async readTodoistCalendar(t) {
    const i = this.taskRevision, r = ++this.taskReadSequence, m = () => !t?.aborted && r === this.taskReadSequence && i === this.taskRevision;
    this.isTodoistLoading = !0;
    try {
      const { todoistService: b } = await import("./todoist.service-B0IjUgQn.js").then((I) => I.e);
      if (!m()) return !1;
      const _ = await b.listCalendarTasks(t);
      if (!m()) return !1;
      if (!Array.isArray(_)) throw new Error("任务返回格式无效");
      this.todoistTasks = _, this.todoistSavedAt = Date.now();
      try {
        await Ae({
          [uo]: { tasks: this.todoistTasks, savedAt: this.todoistSavedAt }
        });
      } catch {
        return !1;
      }
      return m();
    } catch {
      return !1;
    } finally {
      r === this.taskReadSequence && (this.isTodoistLoading = !1), m() && this.publishCalendarViews();
    }
  }
  async assignTaskToDate(t, i) {
    const r = String(t || "").trim(), m = /* @__PURE__ */ new Date(i + "T00:00:00Z");
    return !r || !/^\d{4}-\d{2}-\d{2}$/.test(i) || !Number.isFinite(m.getTime()) || m.toISOString().slice(0, 10) !== i || this.taskWrites.has(r) ? null : (this.taskWrites.add(r), ++this.taskRevision, yo(async () => {
      try {
        const { todoistService: b } = await import("./todoist.service-B0IjUgQn.js").then((E) => E.e), _ = await b.setTaskDueDate(r, i);
        if (!_ || String(_.id) !== r) throw new Error("任务更新结果未确认");
        const I = this.todoistTasks.findIndex((E) => String(E.id) === r);
        I >= 0 ? this.todoistTasks[I] = _ : this.todoistTasks.push(_), this.todoistSavedAt = Date.now(), this.publishCalendarViews();
        try {
          await Ae({
            [uo]: { tasks: this.todoistTasks, savedAt: this.todoistSavedAt }
          });
        } catch {
        }
        return _;
      } catch {
        return null;
      } finally {
        ++this.taskRevision, this.taskWrites.delete(r);
      }
    }));
  }
  selectDate(t) {
    this.selectedDate === t ? this.selectedDate = "" : this.selectedDate = t, this.publishCalendarViews();
  }
  changeMonth(t, i = !0) {
    this.currentMonth = new Date(this.currentMonth.getFullYear(), this.currentMonth.getMonth() + t, 1), this.selectedDate = "", this.publishCalendarViews(), i && this.loadGoogleCalendarRange(!1, !1).catch(() => {
    });
  }
  goToday() {
    const t = /* @__PURE__ */ new Date();
    this.currentMonth = new Date(t.getFullYear(), t.getMonth(), 1), this.selectedDate = this.dateKey(t), this.publishCalendarViews();
  }
  closeDetail() {
    this.selectedDate = "", this.publishCalendarViews();
  }
  highlightDrop(t) {
    this.dropDate = String(t || "");
  }
  openTask(t, i = !1) {
    const r = this.todoistTasks.find((m) => String(m.id) === String(t));
    r && (i ? window.open(r.url || `https://app.todoist.com/app/task/${r.id}`, "_blank", "noopener,noreferrer") : ds(String(r.id)));
  }
  publishCalendarViews() {
    this.syncSidebarToVue();
  }
  syncSidebarToVue() {
    const t = this.currentMonth.getFullYear(), i = this.currentMonth.getMonth(), m = (new Date(t, i, 1).getDay() + 6) % 7, b = this.dateKey(/* @__PURE__ */ new Date()), _ = this.selectedDate || b, I = Array.from({ length: 42 }, (E, j) => {
      const w = new Date(t, i, 1 - m + j), N = this.dateKey(w);
      return {
        date: N,
        dayNumber: w.getDate(),
        isOutside: w.getMonth() !== i,
        isToday: N === b,
        isSelected: N === _,
        itemCount: 0,
        title: N,
        hasDot: !1
      };
    });
    dt.updateState({
      badgeText: "Todoist",
      monthLabel: Ms(i),
      yearLabel: String(t),
      cells: I,
      selectedDate: _
    });
  }
}
const Ws = new js(), Io = "todoist_reminder_v2:", Vs = "todoist_remind_";
async function Ns(a) {
  if (typeof chrome > "u" || !chrome.storage?.local) return;
  const t = Io + a, i = await chrome.storage.local.get([t, "todoist_reminders_map_v1"]);
  return Object.prototype.hasOwnProperty.call(i, t) ? i[t] || void 0 : i.todoist_reminders_map_v1?.[a];
}
async function zs(a, t, i) {
  if (!chrome?.alarms || !chrome?.notifications) throw new Error("当前环境不支持浏览器提醒。");
  const r = new Date(t).getTime();
  if (t && (!Number.isFinite(r) || r <= Date.now())) throw new Error("请选择未来的提醒时间。");
  if (t && await chrome.notifications.getPermissionLevel() !== "granted") throw new Error("请先在浏览器和系统设置中允许通知。");
  const m = Io + a, b = Vs + a;
  await chrome.alarms.clear(b), await chrome.storage.local.set({ [m]: t ? { time: t, title: i } : null }), t && await chrome.alarms.create(b, { when: r });
}
const Lt = Ht(/* @__PURE__ */ new Map());
let Us = 0;
function mo(a, t, i, r = "editing") {
  const m = ++Us;
  return Lt.set(a, { revision: m, title: t, description: i, status: r, error: "" }), m;
}
const T = Ht({
  isOpen: !1,
  taskId: "",
  title: "",
  description: "",
  priority: 1,
  startDate: "",
  startTime: "",
  dueDate: "",
  dueTime: "",
  labels: [],
  reminderTime: "",
  comments: [],
  commentAttachments: [],
  loading: !1,
  saving: !1,
  error: "",
  url: ""
});
let Me = Promise.resolve(), he = 0, fo = Promise.resolve();
const be = /* @__PURE__ */ new Map();
let ue = 0;
const Xt = /* @__PURE__ */ new Map();
function de(a = !0) {
  a && ue++;
  for (const t of Xt.values()) t.abort();
  Xt.clear(), T.loading = !1;
}
function vo(a) {
  Xt.get(a)?.abort();
  const t = new AbortController();
  Xt.set(a, t);
  const i = ue, r = T.taskId;
  return {
    signal: t.signal,
    current: () => !t.signal.aborted && i === ue && T.isOpen && r === T.taskId && Xt.get(a) === t,
    finish: () => {
      Xt.get(a) === t && Xt.delete(a);
    }
  };
}
function Nt() {
  de(!1);
  const a = T.taskId, t = ue;
  return { taskId: a, current: () => T.isOpen && t === ue && a === T.taskId };
}
function Bs(a) {
  return new Promise((t) => {
    const i = new FileReader();
    i.onload = () => t(i.result || ""), i.onerror = () => t(""), i.readAsDataURL(a);
  });
}
function go(a, t, i) {
  for (const r of Tt.columns)
    for (const m of r.tasks)
      String(m.id) === a && (m.content = t, i !== void 0 && (m.description = i), m._taskRaw && (m._taskRaw.content = t, i !== void 0 && (m._taskRaw.description = i)));
  dt.updateTaskTitle(a, t);
}
const Gs = {
  state: T,
  cancelReads: de,
  stageTitleDraft(a, t, i) {
    a && (mo(a, t, i), de(!1), T.taskId === a && (T.title = t), go(a, t, i));
  },
  async openTask(a, t) {
    if (!a) return;
    if (de(), T.taskId = a, T.isOpen = !0, T.error = "", Object.assign(T, {
      title: "",
      description: "",
      priority: 1,
      startDate: "",
      startTime: "",
      dueDate: "",
      dueTime: "",
      labels: [],
      reminderTime: "",
      comments: [],
      commentAttachments: [],
      url: ""
    }), t) {
      T.title = t.content || t.title || "", T.description = t.description || t.raw?.description || "", T.priority = t.priority || 1;
      const b = fe(t.due?.datetime || t.due?.date || t.dueDate || "");
      T.dueDate = b.date, T.dueTime = b.time;
      const _ = t.startDate || io(a, T.description), I = fe(_);
      T.startDate = I.date, T.startTime = I.time, T.labels = [...t.labels || []], T.url = t.url || "";
    }
    const i = Lt.get(a);
    i && (T.title = i.title, T.description = i.description);
    const r = vo("reminder");
    Ns(a).then((b) => {
      r.current() && (T.reminderTime = b?.time || "");
    }).catch(() => {
      r.current() && (T.error = "本机提醒读取失败。");
    }).finally(r.finish);
    const m = vo("detail");
    T.loading = !0;
    try {
      const b = await rt.api(`/tasks/${encodeURIComponent(a)}`, { signal: m.signal });
      if (b && m.current()) {
        const _ = Lt.get(a);
        T.title = _?.title ?? b.content ?? "", T.description = _?.description ?? b.description ?? "", T.priority = b.priority || 1;
        const I = fe(b.due?.datetime || b.due?.date || "");
        T.dueDate = I.date, T.dueTime = I.time;
        const E = io(a, b.description || T.description), j = fe(E);
        T.startDate = j.date, T.startTime = j.time, T.labels = [...b.labels || []], T.url = b.url || "";
        try {
          const w = await rt.getComments(a, m.signal);
          if (w && m.current()) {
            const N = [], H = [];
            for (const O of w) {
              let C;
              if (O?.attachment?.file_url) {
                const L = O.attachment.file_name || "附件图片";
                N.push({ name: L, url: O.attachment.file_url }), C = { name: L, url: O.attachment.file_url };
              }
              H.push({
                id: O.id,
                content: O.content || "",
                postedAt: O.posted_at || "",
                attachment: C
              });
            }
            if (T.commentAttachments = N, T.comments = H, N.length > 0 && T.description) {
              let O = T.description, C = !1, L = 0;
              if (O = O.replace(
                /(!\[([^\]]*)\]\()https?:\/\/[^\s)]*cloudfront\.net[^\s)]*(\))/g,
                (D, x, G, q) => {
                  const lt = (G ? N.find((nt) => nt.name === G) : void 0) || N[L++];
                  return lt ? (C = !0, `${x}${lt.url}${q}`) : D;
                }
              ), C && !Lt.has(a)) {
                T.description = O;
                for (const D of Tt.columns) {
                  const x = D.tasks.find((G) => String(G.id) === a);
                  if (x) {
                    x.description = O, x._taskRaw && (x._taskRaw.description = O);
                    break;
                  }
                }
              }
            }
          }
        } catch {
        }
      }
    } catch {
      m.current() && (T.error = "任务详情读取失败，请重新打开重试。");
    } finally {
      m.current() && (T.loading = !1), m.finish();
    }
  },
  close() {
    de(), T.isOpen = !1, T.taskId = "";
  },
  async setStartDateAndTime(a, t) {
    if (!T.taskId) return;
    const i = Nt(), r = a.trim(), m = r ? t.trim() : "";
    T.startDate = r, T.startTime = m, ee();
    const b = ss(r, m);
    ns(i.taskId, b), rt.invalidateWorkspaceSnapshots();
    for (const _ of Tt.columns) {
      const I = _.tasks.find((E) => E.id === i.taskId);
      I && (I.startDate = b);
    }
  },
  async setDueDateAndTime(a, t) {
    if (!T.taskId) return;
    const i = Nt(), r = a.trim(), m = r ? t.trim() : "";
    T.dueDate = r, T.dueTime = m, ee(), rt.invalidateWorkspaceSnapshots();
    const b = (be.get(i.taskId) || 0) + 1;
    be.set(i.taskId, b);
    const _ = fo.then(async () => {
      try {
        const I = await rt.updateTask(i.taskId, {
          due_string: r ? m ? `${r} ${m}` : r : "no date"
        });
        if (be.get(i.taskId) !== b) return;
        const E = rt.mapTasks([I], (/* @__PURE__ */ new Date()).toLocaleDateString("en-CA"))[0];
        for (const j of Tt.columns) {
          const w = j.tasks.findIndex((H) => H.id === i.taskId);
          if (w < 0) continue;
          const N = j.tasks[w];
          if (Object.assign(N, {
            dueDate: E.dueDate,
            dueText: E.dueText,
            dueString: E.dueString,
            isDueToday: E.isDueToday,
            isOverdue: E.isOverdue,
            isRecurring: E.isRecurring
          }), N._taskRaw && (N._taskRaw.due = I.due), Tt.view === "today") {
            const H = E.isOverdue ? "overdue" : E.isDueToday ? "today" : "";
            H !== j.sectionId && (j.tasks.splice(w, 1), Tt.columns.find((O) => O.sectionId === H)?.tasks.push(N));
          }
        }
        i.current() && (T.error = "");
      } catch {
        i.current() && be.get(i.taskId) === b && (T.error = "时间保存未确认，请刷新核对；未自动重试。");
      }
    });
    fo = _.catch(() => {
    }), await _;
  },
  async saveTitleAndDesc(a, t, i = T.taskId) {
    const r = i === T.taskId ? Nt() : { taskId: i, current: () => !1 };
    if (!r.taskId || !a.trim()) return;
    const m = a.trim(), b = t.trim(), _ = mo(i, m, b, "saving");
    r.current() && (T.title = m, T.description = b), go(r.taskId, m, b), he++, T.saving = !0;
    const I = Me.then(async () => {
      try {
        await rt.updateTask(r.taskId, {
          content: m,
          description: b
        }), Lt.get(i)?.revision === _ && Lt.delete(i), he === 1 && Lt.size === 0 && tt.dispatch("refresh");
      } catch (E) {
        const j = Lt.get(i);
        j?.revision === _ && (j.status = "failed", j.error = E instanceof Error ? E.message : "保存未确认");
      } finally {
        he--, T.saving = he > 0;
      }
    });
    Me = I.catch(() => {
    }), await I;
  },
  async attachImageToTask(a) {
    const t = Nt();
    if (await Me, !t.current()) return;
    if (Lt.has(t.taskId)) throw new Error("请先保存标题和描述草稿，再添加图片。");
    const i = T.description || "";
    if (!t.taskId || T.saving) throw new Error("任务未选中或正在保存，请稍后重试。");
    T.saving = !0;
    try {
      const r = a.name || `截图_${Date.now()}.png`;
      let m = "";
      try {
        const b = await rt.uploadFile(a, r);
        b && b.file_url && (m = b.file_url);
      } catch (b) {
        if (console.warn("[Todoist Inspector] Cloud upload failed, falling back to local base64:", b), a.size <= 2.5 * 1024 * 1024)
          m = await Bs(a);
        else
          throw new Error(b?.message || "云端上传失败且文件超过2.5MB");
      }
      if (m) {
        const b = i ? `${i}

![${r}](${m})` : `![${r}](${m})`;
        await rt.updateTask(t.taskId, {
          description: b
        }), t.current() && (T.description = b);
        for (const _ of Tt.columns) {
          const I = _.tasks.find((E) => String(E.id) === t.taskId);
          if (I) {
            I.description = b, I._taskRaw && (I._taskRaw.description = b);
            break;
          }
        }
        tt.dispatch("refresh");
      }
    } catch (r) {
      t.current() && (T.error = r.message || "上传图片失败"), typeof window < "u" && window.LogicWeaverNotifications?.fetch?.("Todoist", `添加图片失败: ${r.message}`);
    } finally {
      T.saving = !1;
    }
  },
  async setPriority(a) {
    if (!T.taskId) return;
    const t = Nt();
    if (![1, 2, 3, 4].includes(a)) return;
    const i = T.priority;
    T.priority = a, ee(), rt.invalidateWorkspaceSnapshots();
    try {
      await rt.updateTask(t.taskId, { priority: a });
      for (const r of Tt.columns) {
        const m = r.tasks.find((b) => b.id === t.taskId);
        m && (m.priority = a, m._taskRaw && (m._taskRaw.priority = a));
      }
    } catch {
      t.current() && (T.priority = i, T.error = "优先级保存未确认，请刷新核对；未自动重试。");
    }
  },
  async toggleLabel(a) {
    if (!T.taskId) return;
    const t = Nt(), i = [...T.labels], m = i.includes(a) ? i.filter((b) => b !== a) : [...i, a];
    T.labels = m, ee(), rt.invalidateWorkspaceSnapshots();
    try {
      await rt.updateTask(t.taskId, { labels: m });
      for (const b of Tt.columns) {
        const _ = b.tasks.find((I) => I.id === t.taskId);
        _ && (_.labels = m, _._taskRaw && (_._taskRaw.labels = m));
      }
    } catch {
      t.current() && (T.labels = i, T.error = "标签保存未确认，请刷新核对；未自动重试。");
    }
  },
  async createAndAttachLabel(a) {
    const t = Nt();
    if (a = a.trim(), !(!t.taskId || !a))
      try {
        const i = await rt.getLabels();
        if (!t.current()) return;
        i.some((r) => r.name === a) || await rt.createLabel(a), t.current() && !T.labels.includes(a) && await this.toggleLabel(a);
      } catch {
        t.current() && (T.error = "标签创建未确认，请刷新标签库核对。");
      }
  },
  async addComment(a) {
    if (!T.taskId || !a.trim()) return;
    const t = Nt();
    try {
      const i = await rt.addComment({
        task_id: t.taskId,
        content: a.trim()
      });
      i && t.current() && T.comments.push({
        id: i.id || `c_${Date.now()}`,
        content: i.content || a.trim(),
        postedAt: i.posted_at || (/* @__PURE__ */ new Date()).toISOString()
      });
    } catch (i) {
      t.current() && (T.error = "发送评论失败：" + (i?.message || ""));
    }
  },
  async setReminder(a) {
    const t = Nt();
    if (t.taskId)
      try {
        await zs(t.taskId, a, T.title), t.current() && (T.reminderTime = a, T.error = "");
      } catch (i) {
        t.current() && (T.error = i instanceof Error ? i.message : "提醒未保存，请重试。");
      }
  }
}, ct = Xo(Gs, [
  "saveTitleAndDesc",
  "attachImageToTask",
  "setStartDateAndTime",
  "setDueDateAndTime",
  "setPriority",
  "toggleLabel",
  "setReminder",
  "addComment",
  "createAndAttachLabel"
]);
function Ro(a, t, i) {
  let r = !1, m;
  const b = pt(
    () => [Y.dataRevision, a(), Y.pendingWrites],
    ([_, I, E], j) => {
      j && _ !== j[0] && (r = !0, t()), m && clearTimeout(m), !(!r || !I || E) && (m = setTimeout(() => {
        m = void 0, !(!a() || Y.pendingWrites) && (r = !1, i());
      }, 150));
    }
  );
  Et(() => {
    b(), m && clearTimeout(m);
  });
}
const Hs = ["aria-label"], Fs = { class: "todoist-cal-head" }, Ks = { class: "todoist-cal-title-row" }, Ys = { class: "todoist-cal-logo" }, qs = {
  id: "todoist-cal-month-badge",
  class: "todoist-cal-badge"
}, Xs = { class: "todoist-cal-head-actions" }, Js = { class: "todoist-cal-nav" }, Qs = { class: "todoist-cal-nav-group" }, Zs = ["title"], tn = {
  id: "todoist-cal-month-label",
  class: "cal-nav-label"
}, en = ["title"], on = { class: "todoist-cal-nav-group" }, sn = ["title"], nn = {
  id: "todoist-cal-year-label",
  class: "cal-nav-label"
}, an = ["title"], rn = { class: "todoist-cal-weekdays" }, ln = {
  id: "todoist-cal-grid",
  class: "todoist-cal-grid",
  role: "grid"
}, dn = ["data-date", "title", "onClick", "onContextmenu", "onDragover", "onDragleave", "onDrop"], cn = {
  key: 0,
  class: "todoist-cal-dot event",
  "aria-hidden": "true"
}, un = { class: "todoist-cal-agenda" }, pn = { class: "todoist-cal-agenda-head" }, mn = { class: "todoist-cal-agenda-title" }, fn = {
  id: "todoist-cal-agenda-count",
  class: "agenda-count"
}, vn = {
  key: 0,
  class: "todoist-cal-empty",
  role: "alert"
}, gn = {
  key: 1,
  class: "todoist-cal-empty",
  role: "status"
}, hn = ["disabled"], bn = {
  id: "todoist-cal-todo-list",
  class: "todoist-cal-agenda-list todoist-cal-todos"
}, yn = {
  key: 0,
  class: "todoist-cal-empty"
}, kn = {
  key: 1,
  class: "todoist-cal-empty"
}, wn = ["onClick"], Tn = { class: "todoist-cal-todo-main" }, Dn = ["disabled", "title", "onClick"], Cn = {
  key: 0,
  class: "check-icon"
}, Sn = {
  key: 0,
  class: "todoist-cal-task-time"
}, _n = {
  key: 1,
  class: "todoist-cal-completed-tag"
}, xn = ["title", "onClick"], $n = ["src", "alt"], In = { class: "todoist-cal-thumb-tag" }, Rn = /* @__PURE__ */ Ft({
  __name: "TodoistCalendarSidebar",
  setup(a) {
    const t = ts;
    Ro(
      () => Y.active,
      () => dt.invalidateReads(),
      () => dt.loadTodosForDate(t.selectedDate, !0)
    ), Et(() => dt.cancelReads()), pt(() => [Y.active, Y.pendingWrites], ([C, L], D) => {
      if (!C || L) {
        dt.cancelReads();
        return;
      }
      dt.loadTodosForDate(t.selectedDate, !!D?.[1]);
    }, { immediate: !0, flush: "sync" });
    function i(C) {
      dt.toggleTodoItem(C);
    }
    function r(C) {
      ct.openTask(C.id, C);
    }
    oe(() => {
      Ws.syncSidebarToVue();
    });
    function m() {
      dt.dispatch("today");
    }
    function b() {
      dt.dispatch("prev-month");
    }
    function _() {
      dt.dispatch("next-month");
    }
    function I() {
      dt.dispatch("prev-year");
    }
    function E() {
      dt.dispatch("next-year");
    }
    function j(C) {
      dt.dispatch("select-date", C);
    }
    function w(C, L) {
      dt.dispatch("context-date", {
        date: C,
        clientX: L.clientX,
        clientY: L.clientY
      });
    }
    function N(C, L) {
      const D = Array.from(L.dataTransfer?.types || []);
      (D.includes("application/x-todoist-task-id") || D.includes("text/plain")) && (L.preventDefault(), L.dataTransfer && (L.dataTransfer.dropEffect = "copy"));
    }
    function H(C) {
    }
    function O(C, L) {
      const D = L.dataTransfer?.getData("application/x-todoist-task-id") || L.dataTransfer?.getData("text/plain");
      D && (L.preventDefault(), L.stopPropagation(), dt.dispatch("drop-task", { taskId: D, date: C }));
    }
    return (C, L) => (d(), f("aside", {
      id: "todoist-calendar-sidebar",
      class: Z(["todoist-calendar-sidebar", { collapsed: o(t).collapsed }]),
      "aria-label": o(h)("todoist.calendar.sidebarLabel")
    }, [
      e("div", Fs, [
        e("div", Ks, [
          e("span", Ys, [
            L[1] || (L[1] = zt("📅 ", -1)),
            e("strong", null, g(o(h)("todoist.calendar.title")), 1)
          ]),
          e("span", qs, g(o(t).badgeText), 1)
        ]),
        e("div", Xs, [
          e("button", {
            id: "todoist-cal-today-btn",
            class: "todoist-cal-today-btn",
            type: "button",
            onClick: m
          }, g(o(h)("todoist.calendar.today")), 1)
        ])
      ]),
      e("div", Js, [
        e("div", Qs, [
          e("button", {
            id: "todoist-cal-prev-month",
            type: "button",
            class: "cal-nav-btn",
            title: o(h)("todoist.calendar.prevMonth"),
            onClick: b
          }, "‹", 8, Zs),
          e("span", tn, g(o(t).monthLabel), 1),
          e("button", {
            id: "todoist-cal-next-month",
            type: "button",
            class: "cal-nav-btn",
            title: o(h)("todoist.calendar.nextMonth"),
            onClick: _
          }, "›", 8, en)
        ]),
        e("div", on, [
          e("button", {
            id: "todoist-cal-prev-year",
            type: "button",
            class: "cal-nav-btn",
            title: o(h)("todoist.calendar.prevYear"),
            onClick: I
          }, "‹", 8, sn),
          e("span", nn, g(o(t).yearLabel), 1),
          e("button", {
            id: "todoist-cal-next-year",
            type: "button",
            class: "cal-nav-btn",
            title: o(h)("todoist.calendar.nextYear"),
            onClick: E
          }, "›", 8, an)
        ])
      ]),
      e("div", rn, [
        e("span", null, g(o(h)("todoist.calendar.weekdays.mon")), 1),
        e("span", null, g(o(h)("todoist.calendar.weekdays.tue")), 1),
        e("span", null, g(o(h)("todoist.calendar.weekdays.wed")), 1),
        e("span", null, g(o(h)("todoist.calendar.weekdays.thu")), 1),
        e("span", null, g(o(h)("todoist.calendar.weekdays.fri")), 1),
        e("span", null, g(o(h)("todoist.calendar.weekdays.sat")), 1),
        e("span", null, g(o(h)("todoist.calendar.weekdays.sun")), 1)
      ]),
      e("div", ln, [
        (d(!0), f(at, null, ut(o(t).cells, (D) => (d(), f("button", {
          key: D.date,
          type: "button",
          class: Z(["todoist-cal-cell", {
            outside: D.isOutside,
            today: D.isToday,
            selected: D.isSelected
          }]),
          "data-date": D.date,
          role: "gridcell",
          title: D.title,
          onClick: (x) => j(D.date),
          onContextmenu: J((x) => w(D.date, x), ["prevent"]),
          onDragover: (x) => N(D.date, x),
          onDragleave: (x) => (D.date, void 0),
          onDrop: (x) => O(D.date, x)
        }, [
          e("span", null, g(D.dayNumber), 1),
          D.hasDot ? (d(), f("span", cn)) : $("", !0)
        ], 42, dn))), 128))
      ]),
      e("div", un, [
        e("div", pn, [
          e("strong", mn, g(o(t).agendaTitle), 1),
          e("span", fn, g(o(h)("todoist.calendar.itemCount", { count: o(t).todoItems.length })), 1)
        ]),
        o(t).writeError ? (d(), f("p", vn, g(o(t).writeError), 1)) : $("", !0),
        o(t).emptyText ? (d(), f("div", gn, [
          zt(g(o(t).emptyText) + " ", 1),
          e("button", {
            type: "button",
            class: "todoist-cal-retry",
            disabled: o(t).todoLoading || o(Y).pendingWrites > 0,
            onClick: L[0] || (L[0] = (D) => o(dt).loadTodosForDate(o(t).selectedDate, !0))
          }, g(o(h)("todoist.calendar.retryLoad")), 9, hn)
        ])) : $("", !0),
        e("div", bn, [
          o(t).todoLoading && !o(t).todoItems.length ? (d(), f("div", yn, g(o(h)("todoist.calendar.loading")), 1)) : o(t).todoItems.length === 0 && !o(t).emptyText ? (d(), f("div", kn, g(o(h)("todoist.calendar.emptyDay")), 1)) : (d(!0), f(at, { key: 2 }, ut(o(t).todoItems, (D) => (d(), f("div", {
            key: D.id,
            class: Z(["todoist-cal-todo-card", { completed: D.completed }]),
            onClick: (x) => r(D)
          }, [
            e("div", Tn, [
              e("button", {
                type: "button",
                class: Z(["todoist-cal-check", { checked: D.completed }]),
                disabled: o(Y).pendingWrites > 0,
                title: D.completed ? o(h)("todoist.calendar.clickToReopen") : o(h)("todoist.calendar.clickToComplete"),
                onClick: J((x) => i(D), ["stop"])
              }, [
                D.completed ? (d(), f("span", Cn, "✓")) : $("", !0)
              ], 10, Dn),
              e("span", {
                class: Z(["todoist-cal-todo-title", { strike: D.completed }])
              }, g(D.content), 3),
              D.time ? (d(), f("small", Sn, g(D.time), 1)) : $("", !0),
              D.completed ? (d(), f("span", _n, g(o(h)("todoist.calendar.completedTag")), 1)) : $("", !0)
            ]),
            D.thumbUrl ? (d(), f("div", {
              key: 0,
              class: "todoist-cal-thumb-box",
              title: o(h)("todoist.calendar.viewPhoto"),
              onClick: J((x) => o(Ke).open(D.thumbUrl, D.content), ["stop"])
            }, [
              e("img", {
                src: D.thumbUrl,
                class: "todoist-cal-thumb-img",
                alt: o(h)("todoist.calendar.taskPhoto"),
                loading: "lazy"
              }, null, 8, $n),
              e("span", In, g(o(h)("todoist.calendar.photoTag")), 1)
            ], 8, xn)) : $("", !0)
          ], 10, wn))), 128))
        ])
      ])
    ], 10, Hs));
  }
}), Ln = /* @__PURE__ */ ne(Rn, [["__scopeId", "data-v-6114d4da"]]);
function Pn(a) {
  const t = a.state, i = M(null), r = M(null), m = M(null), b = M(!1), _ = bo(null), I = M(), E = /* @__PURE__ */ new Map();
  function j(v) {
    E.clear();
    const W = v.closest(".todoist-board");
    if (W)
      for (const c of W.querySelectorAll(".todoist-board-list")) {
        const ot = t.columns[Number(c.dataset.groupIndex)];
        if (!ot) continue;
        const K = c.__todoistSlots;
        if (!K) continue;
        const z = K(), X = z.filter((ft) => ft.id !== x?.id);
        E.set(ot, { list: c, rows: X, read: K, snapshot: z });
      }
  }
  let w = 0, N;
  function H(v, W) {
    N = { clientY: v.clientY, col: W }, !w && (w = requestAnimationFrame(() => {
      w = 0;
      const c = N;
      N = void 0, c && O(c, c.col);
    }));
  }
  function O(v, W) {
    if (!x || t.movingTaskId) return;
    const c = E.get(W);
    if (!c) return;
    const ot = c.read();
    ot !== c.snapshot && (c.snapshot = ot, c.rows = ot.filter((it) => it.id !== x?.id));
    const K = v.clientY - c.list.getBoundingClientRect().top + c.list.scrollTop;
    let z = 0, X = c.rows.length;
    for (; z < X; ) {
      const it = z + X >>> 1;
      K < c.rows[it].middle ? X = it : z = it + 1;
    }
    let ft = z;
    if (r.value === t.columns.indexOf(W)) {
      const it = I.value ? c.rows.findIndex((vt) => vt.id === I.value) : c.rows.length;
      it >= 0 && ft > it && K < c.rows[it].middle + 10 && (ft = it), it > 0 && ft < it && K > c.rows[it - 1].middle - 10 && (ft = it);
    }
    const Ct = c.rows[ft]?.id;
    D(W, Ct), r.value === t.columns.indexOf(W) && (m.value = Ct || c.rows[c.rows.length - 1]?.id || null, b.value = !Ct);
  }
  function C(v) {
    return v === _.value;
  }
  function L(v, W) {
    if (W !== r.value || !_.value) return v.tasks;
    const c = [...v.tasks], ot = I.value ? c.findIndex((K) => K.id === I.value) : -1;
    return c.splice(ot < 0 ? c.length : ot, 0, _.value), c;
  }
  function D(v, W) {
    if (!x || !G) return;
    if (t.view === "today" && v.sectionId === "overdue" && G.sectionId !== "overdue") {
      r.value = null;
      return;
    }
    const c = W ? v.tasks.find((z) => z.id === W) : void 0, ot = v === G ? String(x._taskRaw?.parent_id || "") : "";
    if (c && t.view !== "today" && String(c._taskRaw?.parent_id || "") !== ot) {
      r.value = null;
      return;
    }
    const K = t.columns.indexOf(v);
    K < 0 || (I.value = W, r.value = K);
  }
  let x = null, G = null;
  function q(v, W, c, ot) {
    if (!a.isActive() || t.loading || t.movingTaskId || t.moveNeedsRefresh || W.completed || W.id.startsWith("optimistic-") || a.editingTaskId() === W.id) {
      v.preventDefault();
      return;
    }
    if (v.stopPropagation(), a.closePopovers(), i.value = W.id, x = W, G = c, _.value = { ...W }, j(v.currentTarget), v.dataTransfer) {
      const K = a.allowResourceDrag?.() ? cs(W) : null;
      v.dataTransfer.effectAllowed = K ? "copyMove" : "move";
      const z = v.currentTarget, X = z.getBoundingClientRect();
      v.dataTransfer.setDragImage(
        z,
        Math.max(0, Math.min(X.width, v.clientX - X.left)),
        Math.max(0, Math.min(X.height, v.clientY - X.top))
      ), v.dataTransfer.clearData(), v.dataTransfer.setData("application/x-todoist-task-id", W.id), v.dataTransfer.setData("application/x-logicweaver-todoist-task", W.id), v.dataTransfer.setData("application/x-todoist-task", JSON.stringify({ taskId: W.id, sectionId: c.sectionId })), K && v.dataTransfer.setData(us, JSON.stringify(K));
    }
  }
  function F() {
    cancelAnimationFrame(w), w = 0, N = void 0, i.value = null, r.value = null, m.value = null, b.value = !1, x = null, G = null, _.value = null, I.value = void 0, E.clear();
  }
  function lt(v, W) {
    !x || t.movingTaskId || (v.preventDefault(), v.stopPropagation(), v.dataTransfer && (v.dataTransfer.dropEffect = "move"), H(v, t.columns[W]));
  }
  function nt(v, W) {
    v.currentTarget?.contains(v.relatedTarget);
  }
  function B(v, W, c, ot) {
    v.dataTransfer && (v.dataTransfer.dropEffect = "move"), H(v, c);
  }
  async function P(v, W) {
    N && N.col === v && (O(N, N.col), W = I.value);
    const c = x, ot = G;
    F(), !(!c || !ot || !a.isActive() || t.movingTaskId) && (t.view === "today" ? v.sectionId === "today" && ot.sectionId !== "today" ? await a.moveTask(c.id, { dueDate: (/* @__PURE__ */ new Date()).toLocaleDateString("en-CA") }, W) : await a.moveTask(c.id, { sectionId: v.sectionId }, W) : await a.moveTask(c.id, {
      projectId: v.projectId,
      sectionId: v.sectionId
    }, W));
  }
  async function yt(v, W, c, ot) {
    v.preventDefault();
    const K = v.dataTransfer?.getData("application/x-todoist-label") || (v.dataTransfer?.getData("text/plain")?.startsWith("label:") ? v.dataTransfer.getData("text/plain").slice(6) : "");
    if (K) {
      a.dropLabel(W, K);
      return;
    }
    if (r.value === t.columns.indexOf(c)) {
      await P(c, I.value);
      return;
    }
    const z = v.currentTarget.getBoundingClientRect(), X = v.clientY >= z.top + z.height / 2, ft = c.tasks.filter((vt) => vt.id !== x?.id), Ct = ft.findIndex((vt) => vt.id === W.id), it = W.id === x?.id ? W.id : X ? ft[Ct + 1]?.id : W.id;
    await P(c, it);
  }
  async function kt(v, W) {
    v.preventDefault(), v.stopPropagation(), await P(W, r.value === t.columns.indexOf(W) ? I.value : void 0);
  }
  return pt(() => [t.view, t.activeProjectId], () => F()), pt(() => t.columns, (v) => {
    G && !v.includes(G) && F();
  }), pt(a.isActive, (v) => {
    v || F();
  }, { immediate: !0, flush: "sync" }), Et(F), {
    draggingTaskId: i,
    dragOverColIndex: r,
    dragOverTaskId: m,
    dragAfterTask: b,
    isDragPreview: C,
    previewTasks: L,
    onTaskDragStart: q,
    onTaskDragEnd: F,
    onColDragOver: lt,
    onColDragLeave: nt,
    onTaskDragOver: B,
    onTaskDrop: yt,
    onColDrop: kt
  };
}
function Lo(a) {
  return Jo(a, { allowCtrlOrMeta: !0 });
}
function Fe(a) {
  return Ne(a);
}
const On = ["data-row-key"], En = /* @__PURE__ */ Ft({
  __name: "TodoistVirtualList",
  props: {
    tasks: {},
    pinnedId: {},
    hiddenId: {},
    isPreview: { type: Function }
  },
  setup(a) {
    const t = a, i = M(null), r = /* @__PURE__ */ new Map(), m = M(0), b = bo({ top: 0, height: 600 }), _ = (D) => t.isPreview(D) ? `preview:${D.id}` : D.id, I = et(() => {
      m.value;
      const D = [0];
      for (const x of t.tasks) {
        const G = x.id === t.hiddenId && !t.isPreview(x) ? 0 : r.get(_(x)) || r.get(x.id) || 110;
        D.push(D[D.length - 1] + G);
      }
      return D;
    }), E = et(() => {
      m.value;
      let D = 0;
      return t.tasks.filter((x) => !t.isPreview(x)).map((x) => {
        const G = r.get(x.id) || 110, q = { id: x.id, middle: D + G / 2 };
        return D += G, q;
      });
    });
    function j(D) {
      const x = I.value;
      let G = 0, q = t.tasks.length;
      for (; G < q; ) {
        const F = G + q >>> 1;
        x[F + 1] < D ? G = F + 1 : q = F;
      }
      return G;
    }
    const w = et(() => {
      const D = Math.max(0, j(b.value.top) - 5), x = Math.min(t.tasks.length, j(b.value.top + b.value.height) + 6), G = /* @__PURE__ */ new Set();
      for (let q = D; q < x; q++) G.add(q);
      if (t.pinnedId) {
        const q = t.tasks.findIndex((F) => F.id === t.pinnedId && !t.isPreview(F));
        q >= 0 && G.add(q);
      }
      return [...G].sort((q, F) => q - F).map((q) => ({ task: t.tasks[q], index: q, top: I.value[q] }));
    });
    let N = 0;
    function H() {
      N || (N = requestAnimationFrame(() => {
        N = 0, i.value && (b.value = { top: i.value.scrollTop, height: i.value.clientHeight });
      }));
    }
    let O;
    const C = /* @__PURE__ */ new Map();
    function L(D, x) {
      const G = C.get(x);
      G !== D && (G && O?.unobserve(G), D instanceof HTMLElement ? (C.set(x, D), O?.observe(D)) : C.delete(x));
    }
    return pt(() => t.tasks, () => {
      const D = new Set(t.tasks.map(_));
      for (const x of r.keys()) D.has(x) || r.delete(x);
      It(H);
    }), oe(() => {
      O = new ResizeObserver((D) => {
        let x = !1;
        const G = j(i.value?.scrollTop || 0), q = I.value[G] || 0;
        for (const F of D) {
          const lt = F.target;
          if (lt === i.value) {
            H();
            continue;
          }
          const nt = lt.dataset.rowKey, B = F.borderBoxSize?.[0]?.blockSize || F.contentRect.height;
          nt && B > 0 && Math.abs((r.get(nt) || 0) - B) > 0.5 && (r.set(nt, B), x = !0);
        }
        if (x) {
          m.value++;
          const F = (I.value[G] || 0) - q;
          i.value && F && !t.pinnedId && (i.value.scrollTop += F), H();
        }
      }), i.value && (O.observe(i.value), i.value.__todoistSlots = () => E.value);
      for (const D of C.values()) O.observe(D);
      H();
    }), Et(() => {
      O?.disconnect(), cancelAnimationFrame(N), i.value && delete i.value.__todoistSlots, C.clear(), r.clear();
    }), (D, x) => (d(), f("div", {
      ref_key: "root",
      ref: i,
      onScrollPassive: H
    }, [
      a.tasks.length ? (d(), f("div", {
        key: 1,
        class: "virtual-task-canvas",
        style: bt({ height: `${I.value[I.value.length - 1]}px` })
      }, [
        (d(!0), f(at, null, ut(w.value, (G) => (d(), f("div", {
          key: _(G.task),
          ref_for: !0,
          ref: (q) => L(q, _(G.task)),
          "data-row-key": _(G.task),
          class: "virtual-task-row",
          style: bt({ transform: `translateY(${G.top}px)` })
        }, [
          je(D.$slots, "default", {
            task: G.task,
            index: G.index
          }, void 0, !0)
        ], 12, On))), 128))
      ], 4)) : je(D.$slots, "empty", {}, void 0, !0, 0)
    ], 544));
  }
}), An = /* @__PURE__ */ ne(En, [["__scopeId", "data-v-e0ed77d8"]]), Mn = {
  key: 0,
  class: "todoist-move-status error",
  role: "alert"
}, jn = {
  key: 1,
  class: "todoist-move-status error",
  role: "status"
}, Wn = {
  key: 2,
  class: "todoist-empty"
}, Vn = {
  key: 3,
  class: "todoist-empty"
}, Nn = {
  key: 4,
  class: "todoist-projects-empty-state"
}, zn = {
  key: 0,
  class: "todoist-projects-toolbar"
}, Un = { class: "todoist-projects-toolbar-inner" }, Bn = { class: "todoist-project-tabs-scroll" }, Gn = ["onClick"], Hn = { class: "todoist-project-tab-name" }, Fn = {
  key: 0,
  class: "todoist-project-actions-group"
}, Kn = ["title"], Yn = { class: "action-text" }, qn = ["title"], Xn = { class: "action-text" }, Jn = { class: "todoist-board" }, Qn = ["data-section-id", "data-title", "data-column-index"], Zn = { class: "todoist-board-column-head" }, ti = ["title", "onClick"], ei = ["onClick"], oi = ["onSubmit"], si = ["onKeydown"], ni = { class: "date-hint-left" }, ii = { class: "date-hint-badge" }, ai = { class: "date-hint-sub" }, ri = {
  key: 0,
  class: "date-hint-preview"
}, li = {
  key: 1,
  class: "date-hint-preview ignored-text"
}, di = {
  key: 1,
  class: "todoist-composer-images"
}, ci = ["src"], ui = { class: "todoist-composer-img-name" }, pi = {
  key: 0,
  class: "todoist-composer-img-status"
}, mi = ["onClick"], fi = { class: "todoist-inline-actions" }, vi = ["disabled"], gi = ["disabled"], hi = {
  key: 0,
  class: "todoist-column-empty"
}, bi = ["data-task-id", "aria-hidden", "tabindex", "title", "draggable", "onDragstart", "onDragover", "onDrop", "onDblclick", "onClick", "onContextmenu"], yi = ["disabled", "title", "aria-label", "onClick"], ki = { class: "todoist-board-task-main" }, wi = {
  key: 0,
  class: "todoist-position-pending",
  role: "status"
}, Ti = {
  key: 1,
  class: "todoist-card-repo-strip"
}, Di = ["title", "onClick"], Ci = { class: "repo-badge-name" }, Si = {
  key: 2,
  class: "todoist-card-repo-strip bili-strip"
}, _i = ["title", "onClick"], xi = { class: "repo-badge-name" }, $i = {
  key: 3,
  class: "todoist-card-repo-strip web-strip"
}, Ii = ["title", "onClick"], Ri = { class: "repo-badge-name" }, Li = ["onKeydown", "onBlur"], Pi = {
  key: 5,
  class: "todoist-board-task-title todoist-task-content"
}, Oi = {
  key: 6,
  class: "todoist-board-task-description"
}, Ei = {
  key: 7,
  class: "todoist-board-task-meta"
}, Ai = ["title"], Mi = ["title"], ji = ["title"], Wi = ["title"], Vi = {
  key: 4,
  class: "todoist-board-extra"
}, Ni = ["onClick"], zi = ["src"], Ui = {
  key: 0,
  class: "todoist-board-add-column"
}, Bi = {
  key: 1,
  class: "todoist-add-section-form"
}, Gi = { class: "todoist-add-section-actions" }, Hi = { class: "section-menu-text" }, Fi = {
  key: 0,
  class: "todoist-section-menu-move-row"
}, Ki = ["disabled"], Yi = ["disabled"], qi = {
  key: 1,
  class: "todoist-section-menu-divider"
}, Xi = { class: "section-menu-text" }, Ji = { class: "todoist-task-menu-header" }, Qi = { class: "todoist-task-menu-title" }, Zi = { class: "todoist-menu-text" }, ta = { class: "todoist-menu-badge" }, ea = {
  key: 0,
  class: "todoist-labels-panel"
}, oa = { class: "todoist-labels-quick-input" }, sa = ["placeholder"], na = { class: "todoist-labels-chip-grid" }, ia = ["onClick"], aa = {
  key: 0,
  class: "chip-check"
}, ra = { class: "todoist-menu-text" }, la = {
  key: 1,
  class: "todoist-recur-panel"
}, da = { class: "todoist-recur-grid" }, ca = ["onClick"], ua = { class: "todoist-recur-custom-row" }, pa = { class: "todoist-menu-text" }, ma = {
  class: "todoist-menu-badge",
  style: { display: "inline-flex", "align-items": "center", gap: "5px" }
}, fa = {
  key: 0,
  class: "todoist-color-dot none",
  style: { width: "10px", height: "10px", display: "inline-flex", "align-items": "center", "justify-content": "center", "line-height": "1", "font-size": "8px" }
}, va = {
  key: 2,
  class: "todoist-color-panel"
}, ga = { class: "todoist-color-grid" }, ha = ["title", "onClick"], ba = { class: "todoist-color-name" }, ya = { class: "todoist-menu-text" }, ka = ["disabled", "onClick"], wa = { class: "todoist-project-flyout-name" }, Ta = {
  key: 0,
  class: "todoist-menu-badge"
}, Da = { class: "todoist-menu-text" }, Ca = { class: "todoist-dialog-title" }, Sa = ["title"], _a = { class: "todoist-dialog-body" }, xa = {
  key: 0,
  class: "todoist-dialog-desc"
}, $a = ["placeholder", "onKeydown"], Ia = { class: "todoist-dialog-foot" }, Ra = { class: "todoist-dialog-icon" }, La = { class: "todoist-dialog-title" }, Pa = ["title"], Oa = { class: "todoist-dialog-body" }, Ea = {
  key: 0,
  class: "todoist-dialog-danger-banner"
}, Aa = { class: "todoist-dialog-danger-text" }, Ma = { class: "todoist-dialog-msg" }, ja = { class: "todoist-dialog-foot" }, Wa = /* @__PURE__ */ Ft({
  __name: "TodoistTaskList",
  props: {
    embedded: { type: Boolean, default: !1 }
  },
  setup(a) {
    const t = M(0);
    function i() {
      t.value++;
    }
    oe(() => {
      window.addEventListener("storage", i), window.addEventListener("todoist-repository-links-changed", i), window.addEventListener("todoist-bili-links-changed", i), window.addEventListener("todoist-web-links-changed", i);
    }), Et(() => {
      window.removeEventListener("storage", i), window.removeEventListener("todoist-repository-links-changed", i), window.removeEventListener("todoist-bili-links-changed", i), window.removeEventListener("todoist-web-links-changed", i);
    });
    function r(n, s) {
      return t.value, wo(n, s);
    }
    function m(n, s, l) {
      return t.value, ms(n, s, l);
    }
    function b(n, s, l) {
      return t.value, fs(n, s, l);
    }
    function _(n) {
      n && window.open(n, "_blank", "noopener,noreferrer");
    }
    function I(n) {
      vs.openVideo({
        bvid: n.bvid,
        aid: n.aid ? String(n.aid) : void 0,
        title: n.title,
        author: n.author,
        cover: n.cover,
        url: n.url
      });
    }
    function E(n) {
      To.open(n);
    }
    const j = a, w = Tt, N = M(""), H = M(null), O = M(""), C = M(!1), L = et(() => O.value ? is(O.value) : null), D = et(() => {
      const n = Array.from((L.value?.cleanTitle || "").replace(/\s+/g, " ").trim());
      return n.length > 40 ? `${n.slice(0, 40).join("")}…` : n.join("");
    }), x = M([]);
    function G(n) {
      const s = n.clipboardData?.items;
      if (s)
        for (let l = 0; l < s.length; l++) {
          const A = s[l];
          if (A.type.indexOf("image") !== -1) {
            n.preventDefault();
            const p = A.getAsFile();
            if (!p) continue;
            const st = URL.createObjectURL(p), U = (/* @__PURE__ */ new Date()).toLocaleTimeString("zh-CN", { hour12: !1 }).replace(/:/g, ""), Dt = {
              file: p,
              previewUrl: st,
              name: `截图_${U}.png`,
              uploading: !1
            };
            x.value.push(Dt);
          }
        }
    }
    function q(n) {
      const s = x.value.splice(n, 1)[0];
      if (s && s.previewUrl)
        try {
          URL.revokeObjectURL(s.previewUrl);
        } catch {
        }
    }
    const F = M(null), lt = M(""), nt = M(null), B = Ht({
      isOpen: !1,
      x: 0,
      y: 0,
      col: null,
      canMoveLeft: !1,
      canMoveRight: !1
    }), P = Ht({
      isOpen: !1,
      x: 0,
      y: 0,
      title: "",
      message: "",
      value: "",
      placeholder: "",
      confirmText: "确定",
      actionType: "",
      payload: null
    }), yt = M(null), kt = M(null), v = Ht({
      isOpen: !1,
      x: 0,
      y: 0,
      title: "确认操作",
      icon: "⚠️",
      alertText: "",
      message: "",
      confirmText: "确定",
      danger: !1,
      actionType: "",
      payload: null
    }), W = M(null), c = Ht({
      isOpen: !1,
      x: 0,
      y: 0,
      task: null,
      col: null,
      activeSubpanel: null,
      descText: "",
      isSavingDesc: !1,
      calYear: (/* @__PURE__ */ new Date()).getFullYear(),
      calMonth: (/* @__PURE__ */ new Date()).getMonth(),
      newLabelText: "",
      customRecurText: "",
      flyoutOpenLeft: !1,
      flyoutStyle: {}
    }), ot = M(null), K = M(null), z = [
      { id: "none", name: "无颜色", hex: "" },
      { id: "purple", name: "紫罗兰", hex: "#8b5cf6" },
      { id: "blue", name: "天青蓝", hex: "#3b82f6" },
      { id: "emerald", name: "翡翠绿", hex: "#10b981" },
      { id: "amber", name: "琥珀橙", hex: "#f59e0b" },
      { id: "rose", name: "珊瑚红", hex: "#f43f5e" },
      { id: "cyan", name: "薄荷青", hex: "#06b6d4" },
      { id: "pink", name: "蔷薇粉", hex: "#ec4899" },
      { id: "slate", name: "石墨灰", hex: "#64748b" }
    ], X = [
      { label: "每天", rule: "every day", icon: "☀️" },
      { label: "每个工作日", rule: "every weekday", icon: "💼" },
      { label: "每周", rule: "every week", icon: "📅" },
      { label: "每周一", rule: "every mon", icon: "1️⃣" },
      { label: "每周二", rule: "every tue", icon: "2️⃣" },
      { label: "每周三", rule: "every wed", icon: "3️⃣" },
      { label: "每周四", rule: "every thu", icon: "4️⃣" },
      { label: "每周五", rule: "every fri", icon: "5️⃣" },
      { label: "周末 (六与日)", rule: "every weekend", icon: "🏖️" },
      { label: "每月", rule: "every month", icon: "📆" }
    ], ft = et(() => String(c.task?._taskRaw?.project_id || c.col?.projectId || "")), Ct = et(() => w.view !== "projects" ? null : w.projects.find((n) => String(n.id) === String(w.activeProjectId)) || w.projects[0] || null), it = et(() => {
      const n = new Set(w.availableLabels || []);
      return c.task?.labels && c.task.labels.forEach((s) => n.add(s)), Array.from(n);
    }), vt = et(() => {
      const n = c.task?.customColorHex;
      return n && z.find((l) => l.hex.toLowerCase() === n.toLowerCase()) || z[0];
    });
    function At(n, s) {
      return n.sectionId || n.title || String(s);
    }
    function Qt() {
      return `${w.view === "inbox" ? "拖动卡片实时调整顺序，或移动到其他版块" : "拖动卡片实时调整当前分组内顺序"}；按住Alt可使用原生外部拖动；双击改标题，右键打开详情`;
    }
    function Zt(n) {
      return n.startDate || n.dueText || n.labels && n.labels.length > 0 || n.timedDeadlineText || n.extraCountText;
    }
    function gt() {
      B.isOpen = !1, c.isOpen = !1, c.activeSubpanel = null;
    }
    const {
      draggingTaskId: Mt,
      dragOverColIndex: Ut,
      dragOverTaskId: Kt,
      dragAfterTask: jt,
      isDragPreview: mt,
      previewTasks: V,
      onTaskDragStart: u,
      onTaskDragEnd: y,
      onColDragOver: Q,
      onColDragLeave: $t,
      onTaskDragOver: Wt,
      onTaskDrop: ye,
      onColDrop: ke
    } = Pn({
      state: w,
      allowResourceDrag: () => j.embedded,
      isActive: () => Y.active,
      editingTaskId: () => F.value,
      closePopovers: gt,
      moveTask: (n, s, l) => tt.moveTask(n, s, l),
      dropLabel: (n, s) => {
        n.labels || (n.labels = []), n.labels.includes(s) || (n.labels.push(s), rt.getToken() && rt.updateTask(n.id, { labels: n.labels }));
      }
    });
    function we(n, s) {
      tt.dispatch("toggle-task", { task: n, group: s });
    }
    function Te(n, s) {
      if (n.completed) return;
      const l = s.target;
      l && l.closest("button,input,textarea,select,a") || ie(n);
    }
    function ie(n) {
      w.movingTaskId !== n.id && (F.value = n.id, lt.value = n.content, It(() => {
        nt.value && (nt.value.focus(), nt.value.select());
      }));
    }
    function Vt(n, s) {
      if (F.value !== n.id) return;
      const l = lt.value.trim();
      F.value = null, s && l && l !== n.content && (n.content = l, tt.dispatch("update-task-title", {
        taskId: n.id,
        content: l,
        task: n,
        newContent: l
      }));
    }
    function De(n, s) {
      Fe(n) || (n.key === "Enter" ? n.shiftKey || (n.preventDefault(), Vt(s, !0)) : n.key === "Escape" && (n.preventDefault(), n.stopPropagation(), Vt(s, !1)));
    }
    function ae(n, s) {
      s.target?.closest(".todoist-board-check, .todoist-task-actions, textarea, input, button") || ct.openTask(n.id, n);
    }
    function Ce(n, s, l) {
      const A = l.currentTarget;
      H.value = At(n, s), O.value = "", C.value = !1, It(() => {
        A.nextElementSibling?.querySelector("textarea")?.focus();
      });
    }
    function S() {
      R.value || k();
    }
    function k() {
      H.value = null, O.value = "", C.value = !1;
      for (const n of x.value)
        try {
          URL.revokeObjectURL(n.previewUrl);
        } catch {
        }
      x.value = [];
    }
    const R = M(!1), ht = /* @__PURE__ */ new WeakMap();
    function St(n) {
      const s = n.description || n._taskRaw?.description || "", l = ht.get(n);
      if (l && l.source === s) return l;
      const A = s.match(/!\[.*?\]\(((?:https?:\/\/|data:image\/)[^\s\)]+)\)/)?.[1] || null, p = {
        source: s,
        thumb: A,
        text: s.replace(/!\[.*?\]\((?:https?:\/\/|data:image\/)[^\s\)]+\)/g, "").trim()
      };
      return ht.set(n, p), p;
    }
    function wt(n) {
      return St(n).text;
    }
    function Bt(n) {
      return St(n).thumb;
    }
    function Po(n, s) {
      n && Ke.open(n, s?.content || "任务照片");
    }
    async function Ye(n) {
      if (!Y.active || R.value) return;
      const s = [...x.value];
      let A = O.value.trim() || s[0]?.name || "";
      if (!A) return;
      let p, st, U;
      if (L.value && !C.value) {
        const Rt = L.value;
        A = Rt.cleanTitle || A, p = Rt.date, st = Rt.label + (Rt.time ? ` ${Rt.time}` : ""), U = Rt.time ? `${Rt.date} ${Rt.time}` : Rt.date;
      }
      const Dt = H.value, Gt = O.value, _t = w.view, $e = n.projectId || _t === "projects" && w.activeProjectId || void 0, Ie = n.sectionId !== void 0 ? n.sectionId : void 0;
      R.value = !0;
      try {
        await yo(async () => {
          for (const xt of s)
            if (!xt.uploadedUrl) {
              xt.uploading = !0;
              try {
                const Re = await rt.uploadFile(xt.file, xt.name);
                xt.uploadedUrl = Re.file_url;
              } finally {
                xt.uploading = !1;
              }
            }
          await tt.dispatch("add-task-submit", {
            content: A,
            view: _t,
            group: n,
            projectId: $e,
            sectionId: Ie,
            dueDate: p,
            dueText: st,
            dueString: U,
            attachments: s.map((xt) => ({ file_url: xt.uploadedUrl, file_name: xt.name, file_type: xt.file.type || "image/png" }))
          }) && Dt === H.value && Gt === O.value && s.length === x.value.length && s.every((xt, Re) => xt === x.value[Re]) && k();
        });
      } catch {
        w.emptyText = "提交未确认；保留草稿，没有自动重试。请核对后再操作。";
      } finally {
        R.value = !1;
      }
    }
    function Oo(n, s) {
      Fe(n) || (Lo(n) ? (n.preventDefault(), Ye(s)) : n.key === "Escape" && (n.preventDefault(), S()));
    }
    function qe() {
      const n = N.value.trim();
      if (!n) return;
      const l = w.columns.find((A) => A.projectId)?.projectId || w.activeProjectId || void 0;
      tt.dispatch("add-section-submit", { name: n, projectId: l }), Se();
    }
    function Se() {
      w.addingSection = !1, N.value = "";
    }
    function Eo(n, s, l) {
      if (B.isOpen && B.col === n) {
        B.isOpen = !1;
        return;
      }
      c.isOpen = !1;
      const p = l.currentTarget.getBoundingClientRect(), U = Math.max(8, Math.min(window.innerWidth - 175 - 8, p.left)), Dt = Math.max(8, Math.min(window.innerHeight - 220, p.bottom + 4));
      B.col = n, B.x = U, B.y = Dt, B.canMoveLeft = s > 0 && !!w.columns[s - 1]?.sectionId, B.canMoveRight = s < w.columns.length - 1 && !!w.columns[s + 1]?.sectionId, B.isOpen = !0;
    }
    function Xe(n, s) {
      B.isOpen = !1, tt.dispatch("move-section", { sectionId: n.sectionId, direction: s });
    }
    function Je(n, s, l) {
      if (w.movingTaskId === n.id || n.completed) return;
      B.isOpen = !1;
      const A = 236, p = 340, st = Math.max(8, Math.min(window.innerWidth - A - 8, l.clientX)), U = Math.max(8, Math.min(window.innerHeight - p - 8, l.clientY));
      if (c.task = n, c.col = s, c.x = st, c.y = U, c.activeSubpanel = null, c.descText = n.description || "", c.isSavingDesc = !1, c.newLabelText = "", c.customRecurText = "", n.dueDate) {
        const _t = /* @__PURE__ */ new Date(`${n.dueDate.slice(0, 10)}T00:00:00`);
        Number.isFinite(_t.getTime()) && (c.calYear = _t.getFullYear(), c.calMonth = _t.getMonth());
      } else {
        const _t = /* @__PURE__ */ new Date();
        c.calYear = _t.getFullYear(), c.calMonth = _t.getMonth();
      }
      const Dt = 252, Gt = st + A + Dt > window.innerWidth - 8;
      c.flyoutOpenLeft = Gt, c.flyoutStyle = {
        left: Gt ? `${-Dt - 6}px` : `${A + 6}px`,
        top: "0px"
      }, c.isOpen = !0;
    }
    function pe(n) {
      c.activeSubpanel === n ? c.activeSubpanel = null : (c.activeSubpanel = n, n === "desc" ? It(() => {
        ot.value?.focus(), ot.value?.select();
      }) : n === "labels" && It(() => {
        K.value?.focus();
      }));
    }
    function Qe(n) {
      return !!c.task?.labels?.includes(n);
    }
    function Ao(n) {
      if (!c.task) return;
      const s = c.task.id, l = [...c.task.labels || []], A = l.includes(n) ? l.filter((p) => p !== n) : [...l, n];
      c.task.labels = A, tt.dispatch("update-task-labels", { taskId: s, labels: A });
    }
    function Ze() {
      if (!c.task) return;
      const n = c.newLabelText.trim();
      if (!n) return;
      c.newLabelText = "";
      const s = c.task.id, l = [...c.task.labels || []];
      l.includes(n) || (l.push(n), c.task.labels = l, tt.dispatch("update-task-labels", { taskId: s, labels: l })), gt();
    }
    function Mo(n) {
      return String(c.task?.dueString || "").toLowerCase().includes(n.toLowerCase());
    }
    function jo(n, s) {
      if (!c.task) return;
      const l = c.task.id;
      tt.dispatch("update-task-recurring", { taskId: l, rule: n, label: s }), gt();
    }
    function to() {
      if (!c.task) return;
      const n = c.customRecurText.trim();
      if (!n) return;
      const s = c.task.id;
      tt.dispatch("update-task-recurring", { taskId: s, rule: n, label: n }), gt();
    }
    function Wo() {
      if (!c.task) return;
      const n = c.task.id;
      tt.dispatch("clear-task-recurring", { taskId: n }), gt();
    }
    function Vo(n) {
      if (!c.task) return;
      const s = c.task.id, l = z.find((A) => A.id === n);
      c.task.customColorHex = l?.hex || "", tt.dispatch("update-task-color", { taskId: s, colorId: n }), gt();
    }
    function No(n) {
      if (!c.task) return;
      const s = c.task.id;
      tt.dispatch("move-task-to-project", {
        taskId: s,
        targetProjectId: n.id,
        targetProjectName: n.name
      }), gt();
    }
    function zo() {
      if (!c.task) return;
      const n = c.task, s = { x: c.x, y: c.y };
      gt();
      const l = te(s, 380, 220);
      v.x = l.x, v.y = l.y, n.isRecurring ? (v.title = "删除重复任务确认", v.icon = "⚠️", v.danger = !0, v.alertText = "此任务使用 Todoist 原生重复规则。删除后将移除此任务，之后不再按该规则重复，无法撤销。", v.message = `任务内容：${n.content}
循环规则：${n.dueString || "循环任务"}`, v.confirmText = "删除重复任务", v.actionType = "delete-task", v.payload = { taskId: n.id, isRecurring: !0 }, v.isOpen = !0) : (v.title = "删除任务确认", v.icon = "🗑️", v.danger = !0, v.alertText = `确定要删除任务「${n.content}」吗？`, v.message = "此操作不可撤销。", v.confirmText = "确认删除", v.actionType = "delete-task", v.payload = { taskId: n.id, isRecurring: !1 }, v.isOpen = !0);
    }
    window.LogicWeaverTodoistTaskList && (window.LogicWeaverTodoistTaskList.openTaskMenu = function(n, s, l) {
      Je(n, s, l);
    });
    function te(n, s = 380, l = 220) {
      let A = null;
      if (n instanceof HTMLElement)
        A = n.getBoundingClientRect();
      else if (n && "currentTarget" in n && n.currentTarget instanceof HTMLElement)
        A = n.currentTarget.getBoundingClientRect();
      else if (n && "target" in n && n.target instanceof HTMLElement)
        A = (n.target.closest("button") || n.target).getBoundingClientRect();
      else if (n && "x" in n && "y" in n && typeof n.x == "number" && typeof n.y == "number") {
        const p = Math.max(16, Math.min(window.innerWidth - s - 16, n.x)), st = Math.max(16, Math.min(window.innerHeight - l - 16, n.y + 10));
        return { x: p, y: st };
      }
      if (A) {
        let p = A.right - s;
        p < 16 && (p = Math.max(16, A.left)), p = Math.max(16, Math.min(window.innerWidth - s - 16, p));
        let st = A.bottom + 8;
        return st + l > window.innerHeight - 16 && A.top > l + 16 && (st = A.top - l - 8), st = Math.max(16, Math.min(window.innerHeight - l - 16, st)), { x: p, y: st };
      }
      return {
        x: Math.max(16, Math.round((window.innerWidth - s) / 2)),
        y: Math.max(40, Math.round((window.innerHeight - l) / 3))
      };
    }
    let re = null;
    function eo(n, s) {
      if (s.button !== 0 || s.target?.closest("button, input, textarea")) return;
      s.preventDefault();
      const l = s.clientX, A = s.clientY, p = n === "prompt" ? P : v, st = p.x, U = p.y, Dt = (_t) => {
        const $e = _t.clientX - l, Ie = _t.clientY - A;
        p.x = Math.max(10, Math.min(window.innerWidth - 320, st + $e)), p.y = Math.max(10, Math.min(window.innerHeight - 120, U + Ie));
      }, Gt = () => {
        window.removeEventListener("pointermove", Dt), window.removeEventListener("pointerup", Gt), re = null;
      };
      re?.(), re = Gt, window.addEventListener("pointermove", Dt), window.addEventListener("pointerup", Gt);
    }
    function oo(n) {
      const s = te(n, 380, 220);
      P.x = s.x, P.y = s.y, P.title = h("todoist.newProject"), P.message = h("todoist.inputProjectPlaceholder"), P.value = "", P.placeholder = h("todoist.inputProjectPlaceholder"), P.confirmText = h("common.confirm"), P.actionType = "create-project", P.payload = null, P.isOpen = !0, It(() => yt.value?.focus());
    }
    function Uo(n, s) {
      const l = te(s, 380, 220);
      P.x = l.x, P.y = l.y, P.title = h("todoist.renameProject"), P.message = n.name, P.value = n.name, P.placeholder = h("todoist.inputProjectPlaceholder"), P.confirmText = h("common.save"), P.actionType = "rename-project", P.payload = { projectId: n.id }, P.isOpen = !0, It(() => {
        yt.value?.focus(), yt.value?.select();
      });
    }
    function Bo(n, s) {
      const l = s || { x: B.x, y: B.y };
      B.isOpen = !1;
      const A = te(l, 380, 220);
      P.x = A.x, P.y = A.y, P.title = h("todoist.renameSection"), P.message = n.title, P.value = n.title, P.placeholder = h("todoist.inputSectionPlaceholder"), P.confirmText = h("common.save"), P.actionType = "rename-section", P.payload = { sectionId: n.sectionId }, P.isOpen = !0, It(() => {
        yt.value?.focus(), yt.value?.select();
      });
    }
    function le() {
      P.isOpen = !1;
    }
    function so() {
      const n = P.value.trim();
      if (!n) return;
      const { actionType: s, payload: l } = P;
      le(), s === "create-project" ? tt.dispatch("create-project-submit", n) : s === "rename-project" && l && "projectId" in l ? tt.dispatch("rename-project-submit", { projectId: l.projectId, newName: n }) : s === "rename-section" && l && "sectionId" in l && tt.dispatch("rename-section", { sectionId: l.sectionId, newName: n });
    }
    function Go(n, s) {
      const l = te(s, 380, 240);
      v.x = l.x, v.y = l.y, v.title = h("todoist.deleteProjectConfirm"), v.icon = "🗑️", v.danger = !0, v.alertText = h("todoist.deleteProjectAlert", { name: n.name }), v.message = h("todoist.deleteProjectWarning"), v.confirmText = h("common.deletePermanently"), v.actionType = "delete-project", v.payload = { projectId: n.id }, v.isOpen = !0;
    }
    function Ho(n, s) {
      const l = s || { x: B.x, y: B.y };
      B.isOpen = !1;
      const A = te(l, 380, 240);
      v.x = A.x, v.y = A.y, v.title = h("todoist.deleteSectionConfirm"), v.icon = "🗑️", v.danger = !0, v.alertText = h("todoist.deleteSectionAlert", { name: n.title }), v.message = h("todoist.deleteSectionWarning"), v.confirmText = h("todoist.deleteSection"), v.actionType = "delete-section", v.payload = { sectionId: n.sectionId }, v.isOpen = !0;
    }
    function me() {
      v.isOpen = !1;
    }
    function Fo() {
      const { actionType: n, payload: s } = v;
      me(), n === "delete-project" && s && "projectId" in s ? tt.dispatch("delete-project-submit", s.projectId) : n === "delete-section" && s && "sectionId" in s ? tt.dispatch("delete-section", { sectionId: s.sectionId }) : n === "delete-task" && s && "taskId" in s && tt.dispatch("delete-task-submit", s);
    }
    function Ko(n) {
      tt.dispatch("switch-project", n);
    }
    function _e(n) {
      n.key === "Escape" && (P.isOpen && le(), v.isOpen && me(), c.isOpen && (c.isOpen = !1, c.activeSubpanel = null), B.isOpen && (B.isOpen = !1));
    }
    function xe(n) {
      const s = n.target;
      s && (P.isOpen && kt.value && !kt.value.contains(s) && !s.closest(".todoist-project-action-btn, .todoist-project-new-btn, .todoist-section-menu-item") && le(), v.isOpen && W.value && !W.value.contains(s) && !s.closest(".todoist-project-action-btn, .todoist-section-menu-item, .todoist-task-menu-item") && me());
    }
    return pt(() => Y.active, (n) => {
      document.removeEventListener("keydown", _e), window.removeEventListener("pointerdown", xe), n && (document.addEventListener("keydown", _e), window.addEventListener("pointerdown", xe));
    }, { immediate: !0, flush: "sync" }), Et(() => {
      re?.(), re = null, document.removeEventListener("keydown", _e), window.removeEventListener("pointerdown", xe), k();
    }), (n, s) => (d(), f("div", {
      id: "todoist-workspace-body",
      class: "todoist-workspace-body",
      onClick: gt
    }, [
      je(n.$slots, "wallpaper", {}, void 0, !0),
      o(w).moveError && o(w).moveMessage ? (d(), f("p", Mn, g(o(w).moveMessage), 1)) : $("", !0),
      o(w).emptyText && o(w).columns.length > 0 && !o(w).loading ? (d(), f("p", jn, g(o(h)("todoist.tasksRetained", { text: o(w).emptyText })), 1)) : $("", !0),
      o(w).loading && o(w).columns.length === 0 ? (d(), f("p", Wn, g(o(h)("common.loading")), 1)) : o(w).emptyText && o(w).columns.length === 0 ? (d(), f("p", Vn, g(o(w).emptyText), 1)) : o(w).view === "projects" && o(w).projects.length === 0 ? (d(), f("div", Nn, [
        s[33] || (s[33] = e("div", { class: "empty-icon" }, "📁", -1)),
        e("h3", null, g(o(h)("todoist.emptyProjects")), 1),
        e("p", null, g(o(h)("todoist.emptyProjectsDesc")), 1),
        e("button", {
          type: "button",
          class: "todoist-add-section-submit",
          style: { padding: "8px 18px", "font-size": "13px", cursor: "pointer" },
          onClick: s[0] || (s[0] = (l) => oo(l))
        }, g(o(h)("todoist.createFirstProject")), 1)
      ])) : (d(), f(at, { key: 5 }, [
        o(w).view === "projects" && o(w).projects.length ? (d(), f("div", zn, [
          e("div", Un, [
            e("div", Bn, [
              (d(!0), f(at, null, ut(o(w).projects, (l) => (d(), f("button", {
                key: l.id,
                type: "button",
                class: Z(["todoist-project-tab", { active: String(l.id) === String(o(w).activeProjectId) }]),
                onClick: (A) => Ko(l.id)
              }, [
                e("span", {
                  class: "todoist-project-dot",
                  style: bt({ background: l.colorHex || "#0ea5e9" })
                }, null, 4),
                e("span", Hn, g(l.name), 1)
              ], 10, Gn))), 128)),
              e("button", {
                type: "button",
                class: "todoist-project-new-btn",
                title: "创建新项目",
                onClick: s[1] || (s[1] = (l) => oo(l))
              }, "＋ 新建项目")
            ]),
            Ct.value ? (d(), f("div", Fn, [
              e("button", {
                type: "button",
                class: "todoist-project-action-btn",
                title: o(h)("todoist.renameProject"),
                onClick: s[2] || (s[2] = (l) => Uo(Ct.value, l))
              }, [
                s[34] || (s[34] = e("span", { class: "action-icon" }, "✏️", -1)),
                e("span", Yn, g(o(h)("common.rename")), 1)
              ], 8, Kn),
              e("button", {
                type: "button",
                class: "todoist-project-action-btn danger",
                title: o(h)("todoist.deleteProject"),
                onClick: s[3] || (s[3] = (l) => Go(Ct.value, l))
              }, [
                s[35] || (s[35] = e("span", { class: "action-icon" }, "🗑️", -1)),
                e("span", Xn, g(o(h)("todoist.deleteProject")), 1)
              ], 8, qn)
            ])) : $("", !0)
          ])
        ])) : $("", !0),
        e("div", Jn, [
          (d(!0), f(at, null, ut(o(w).columns, (l, A) => (d(), f("section", {
            key: l.sectionId || l.title || A,
            class: "todoist-board-column",
            "data-section-id": l.sectionId,
            "data-title": l.title,
            "data-column-index": A
          }, [
            e("header", Zn, [
              e("h3", null, [
                zt(g(l.title) + " ", 1),
                e("span", null, g(l.tasks.length), 1)
              ]),
              e("button", {
                type: "button",
                class: "todoist-column-more",
                title: l.sectionId ? "板块操作（重命名／删除／移动）" : "默认板块信息",
                onClick: J((p) => Eo(l, A, p), ["stop"])
              }, "•••", 8, ti)
            ]),
            e("button", {
              type: "button",
              class: "todoist-column-add",
              onClick: (p) => Ce(l, A, p)
            }, "＋ 添加任务", 8, ei),
            H.value === At(l, A) ? (d(), f("form", {
              key: 0,
              class: "todoist-inline-add",
              onSubmit: J((p) => Ye(l), ["prevent"])
            }, [
              Pt(e("textarea", {
                "onUpdate:modelValue": s[4] || (s[4] = (p) => O.value = p),
                rows: "2",
                placeholder: "任务名称（Enter 创建，Shift+Enter 换行，支持粘贴图片）",
                onKeydown: (p) => Oo(p, l),
                onPaste: s[5] || (s[5] = (p) => G(p))
              }, null, 40, si), [
                [Yt, O.value]
              ]),
              L.value ? (d(), f("div", {
                key: 0,
                class: Z(["todoist-composer-date-hint", { "is-ignored": C.value }])
              }, [
                e("div", ni, [
                  s[37] || (s[37] = e("span", { class: "date-hint-icon" }, "📅", -1)),
                  e("span", ii, [
                    zt(g(L.value.label) + g(L.value.time ? " " + L.value.time : "") + " ", 1),
                    e("span", ai, "(" + g(L.value.formattedDate) + ")", 1)
                  ]),
                  C.value ? (d(), f("span", li, " (已忽略日期，按纯文本创建) ")) : (d(), f("span", ri, [
                    s[36] || (s[36] = zt(" 精简任务名: ", -1)),
                    e("strong", null, g(D.value), 1)
                  ]))
                ]),
                e("button", {
                  type: "button",
                  class: "date-hint-toggle-btn",
                  onClick: s[6] || (s[6] = (p) => C.value = !C.value)
                }, g(C.value ? "↺ 恢复识别" : "× 忽略"), 1)
              ], 2)) : $("", !0),
              x.value.length > 0 ? (d(), f("div", di, [
                (d(!0), f(at, null, ut(x.value, (p, st) => (d(), f("div", {
                  key: st,
                  class: "todoist-composer-img-pill"
                }, [
                  e("img", {
                    src: p.previewUrl,
                    class: "todoist-composer-img-thumb",
                    alt: "预览"
                  }, null, 8, ci),
                  e("span", ui, g(p.name), 1),
                  p.uploading ? (d(), f("span", pi, "上传中…")) : $("", !0),
                  e("button", {
                    type: "button",
                    class: "todoist-composer-img-remove",
                    title: "移除此图片",
                    onClick: (U) => q(st)
                  }, "×", 8, mi)
                ]))), 128))
              ])) : $("", !0),
              e("div", fi, [
                e("button", {
                  type: "button",
                  disabled: R.value,
                  onClick: S
                }, g(o(h)("common.cancel")), 9, vi),
                e("button", {
                  type: "submit",
                  class: "primary",
                  disabled: R.value
                }, g(R.value ? x.value.length ? "图片上传中…" : "添加中…" : "添加任务"), 9, gi)
              ])
            ], 40, oi)) : $("", !0),
            qt(An, {
              tasks: o(V)(l, A),
              "pinned-id": o(Mt) || F.value,
              "hidden-id": o(Ut) !== null ? o(Mt) : null,
              "is-preview": o(mt),
              class: Z(["todoist-board-list", { "drag-over": o(Ut) === A }]),
              "data-group-index": A,
              onDragover: J((p) => o(Q)(p, A), ["prevent"]),
              onDragleave: (p) => o($t)(p, A),
              onDrop: J((p) => o(ke)(p, l), ["prevent"])
            }, {
              empty: se(() => [
                l.tasks.length === 0 && o(Ut) !== A ? (d(), f("p", hi, " 暂无任务 · 可拖到这里 ")) : $("", !0)
              ]),
              default: se(({ task: p, index: st }) => [
                e("article", {
                  class: Z(["todoist-board-task", [
                    {
                      completed: p.completed,
                      "has-custom-color": !!p.customColorHex,
                      editing: F.value === p.id,
                      "dragging-task": !o(mt)(p) && o(Mt) === p.id,
                      "drop-before": o(Kt) === p.id && !o(jt),
                      "drop-after": o(Kt) === p.id && o(jt),
                      "saving-position": o(w).movingTaskId === p.id,
                      "todoist-task-preview": o(mt)(p),
                      "drag-origin-hidden": o(Mt) === p.id && !o(mt)(p) && o(Ut) !== null
                    }
                  ]]),
                  style: bt(p.customColorHex ? { "--task-custom-color": p.customColorHex } : {}),
                  "data-task-id": o(mt)(p) ? void 0 : p.id,
                  "aria-hidden": o(mt)(p) || void 0,
                  tabindex: o(mt)(p) ? -1 : 0,
                  title: Qt(),
                  draggable: !o(mt)(p) && !p.completed && !o(w).loading && !o(w).movingTaskId && !o(w).moveNeedsRefresh && F.value !== p.id && !p.id.startsWith("optimistic-"),
                  onDragstart: (U) => o(u)(U, p, l, st),
                  onDragend: s[9] || (s[9] = //@ts-ignore
                  (...U) => o(y) && o(y)(...U)),
                  onDragover: J((U) => o(Wt)(U, p, l, st), ["stop", "prevent"]),
                  onDrop: J((U) => o(ye)(U, p, l, st), ["stop", "prevent"]),
                  onDblclick: (U) => Te(p, U),
                  onClick: (U) => ae(p, U),
                  onContextmenu: J((U) => Je(p, l, U), ["prevent", "stop"])
                }, [
                  e("button", {
                    type: "button",
                    class: Z(["todoist-board-check", { checked: p.completed }]),
                    disabled: o(mt)(p) || o(w).movingTaskId === p.id,
                    title: p.completed ? "撤销完成" : "完成任务",
                    "aria-label": (p.completed ? "撤销完成：" : "完成：") + p.content,
                    onClick: J((U) => we(p, l), ["stop"])
                  }, null, 10, yi),
                  e("div", ki, [
                    o(w).movingTaskId === p.id ? (d(), f("span", wi, "保存中")) : $("", !0),
                    r(p.id, p.description).length ? (d(), f("div", Ti, [
                      (d(!0), f(at, null, ut(r(p.id, p.description), (U) => (d(), f("button", {
                        key: U.fullName,
                        type: "button",
                        class: "todoist-card-repo-btn",
                        title: "关联 GitHub 仓库：" + U.fullName + " · 点击在插件内查看详情",
                        onClick: J((Dt) => E(U.fullName), ["stop"])
                      }, [
                        s[38] || (s[38] = e("span", { class: "repo-badge-icon" }, "🐙", -1)),
                        e("span", Ci, g(U.fullName), 1)
                      ], 8, Di))), 128))
                    ])) : $("", !0),
                    m(p.id, p.description, p.content).length ? (d(), f("div", Si, [
                      (d(!0), f(at, null, ut(m(p.id, p.description, p.content), (U) => (d(), f("button", {
                        key: U.bvid,
                        type: "button",
                        class: "todoist-card-repo-btn bili-btn",
                        title: "关联 B站 视频：" + U.title + " · 点击立即播放",
                        onClick: J((Dt) => I(U), ["stop"])
                      }, [
                        s[39] || (s[39] = e("span", { class: "repo-badge-icon" }, "📺", -1)),
                        e("span", xi, g(U.title), 1)
                      ], 8, _i))), 128))
                    ])) : $("", !0),
                    b(p.id, p.description, p.content).length ? (d(), f("div", $i, [
                      (d(!0), f(at, null, ut(b(p.id, p.description, p.content), (U) => (d(), f("button", {
                        key: U.url,
                        type: "button",
                        class: "todoist-card-repo-btn web-btn",
                        title: "关联网页：" + (U.title || U.url) + " · 点击直接打开",
                        onClick: J((Dt) => _(U.url), ["stop"])
                      }, [
                        s[40] || (s[40] = e("span", { class: "repo-badge-icon" }, "🌐", -1)),
                        e("span", Ri, g(U.title || U.url), 1)
                      ], 8, Ii))), 128))
                    ])) : $("", !0),
                    F.value === p.id ? Pt((d(), f("textarea", {
                      key: 4,
                      ref_for: !0,
                      ref_key: "editingInputRef",
                      ref: nt,
                      "onUpdate:modelValue": s[7] || (s[7] = (U) => lt.value = U),
                      class: "todoist-task-editor",
                      rows: "2",
                      "aria-label": "编辑任务名称",
                      onKeydown: (U) => De(U, p),
                      onBlur: (U) => Vt(p, !0),
                      onClick: s[8] || (s[8] = J(() => {
                      }, ["stop"]))
                    }, null, 40, Li)), [
                      [Yt, lt.value]
                    ]) : (d(), f("p", Pi, g(p.content || "未命名任务"), 1)),
                    wt(p) ? (d(), f("p", Oi, g(wt(p)), 1)) : $("", !0),
                    Zt(p) ? (d(), f("div", Ei, [
                      p.startDate && !p.dueDate ? (d(), f("span", {
                        key: 0,
                        class: "todoist-board-due start-only",
                        title: `开始时间：${p.startDate}`
                      }, " 🛫 自 " + g(o(Le)(p.startDate)) + " 起 ", 9, Ai)) : p.startDate && p.dueDate ? (d(), f("span", {
                        key: 1,
                        class: "todoist-board-due date-range",
                        title: `时间区间：${p.startDate} 至 ${p.dueDate}`
                      }, " ⏱ " + g(o(Le)(p.startDate)) + " ~ " + g(o(Le)(p.dueDate)), 9, Mi)) : p.dueText ? (d(), f("span", {
                        key: 2,
                        class: Z(["todoist-board-due", { recurring: p.isRecurring }]),
                        title: p.isRecurring ? `循环任务：${p.dueString || p.dueText}` : void 0
                      }, g(p.isRecurring ? "↻ " : "▣ ") + g(p.dueText), 11, ji)) : $("", !0),
                      (d(!0), f(at, null, ut((p.labels || []).slice(0, 3), (U) => (d(), f("span", {
                        key: U,
                        class: "todoist-board-label"
                      }, "◇ " + g(U), 1))), 128)),
                      p.timedDeadlineText ? (d(), f("span", {
                        key: 3,
                        class: "todoist-board-timer",
                        title: (p.timedDurationMinutes || 0) + "分钟时间限制"
                      }, "⏱ " + g(p.timedDeadlineText), 9, Wi)) : $("", !0),
                      p.extraCountText ? (d(), f("span", Vi, g(p.extraCountText), 1)) : $("", !0)
                    ])) : $("", !0),
                    Bt(p) ? (d(), f("div", {
                      key: 8,
                      class: "todoist-card-thumb-wrap",
                      title: "点击在小窗查看大图",
                      onClick: J((U) => Po(Bt(p), p), ["stop"])
                    }, [
                      e("img", {
                        src: Bt(p),
                        class: "todoist-card-thumb",
                        alt: "任务照片",
                        loading: "lazy"
                      }, null, 8, zi),
                      s[41] || (s[41] = e("span", { class: "todoist-card-img-badge" }, "🖼️ 附件照片", -1))
                    ], 8, Ni)) : $("", !0)
                  ])
                ], 46, bi)
              ]),
              _: 2
            }, 1032, ["tasks", "pinned-id", "hidden-id", "is-preview", "data-group-index", "class", "onDragover", "onDragleave", "onDrop"])
          ], 8, Qn))), 128)),
          o(w).view === "inbox" || o(w).view === "projects" ? (d(), f("div", Ui, [
            o(w).addingSection ? (d(), f("div", Bi, [
              Pt(e("input", {
                "onUpdate:modelValue": s[11] || (s[11] = (l) => N.value = l),
                type: "text",
                class: "todoist-add-section-input",
                placeholder: "板块名称…",
                autofocus: "",
                onKeydown: [
                  s[12] || (s[12] = (l) => o(Jt)(l, qe)),
                  We(Se, ["esc"])
                ]
              }, null, 544), [
                [Yt, N.value]
              ]),
              e("div", Gi, [
                e("button", {
                  type: "button",
                  class: "todoist-add-section-submit",
                  onClick: qe
                }, "添加板块"),
                e("button", {
                  type: "button",
                  class: "todoist-add-section-cancel",
                  onClick: Se
                }, g(o(h)("common.cancel")), 1)
              ])
            ])) : (d(), f("button", {
              key: 0,
              type: "button",
              class: "todoist-board-add-column-btn",
              onClick: s[10] || (s[10] = (l) => o(w).addingSection = !0)
            }, [...s[42] || (s[42] = [
              e("span", { "aria-hidden": "true" }, "＋", -1),
              e("span", null, "添加板块", -1)
            ])]))
          ])) : $("", !0)
        ])
      ], 64)),
      B.isOpen && B.col ? (d(), f("div", {
        key: 6,
        class: "todoist-section-menu",
        style: bt({ left: B.x + "px", top: B.y + "px" }),
        onClick: s[17] || (s[17] = J(() => {
        }, ["stop"]))
      }, [
        e("button", {
          type: "button",
          class: "todoist-section-menu-item",
          onClick: s[13] || (s[13] = (l) => Bo(B.col, l))
        }, [
          s[43] || (s[43] = e("span", { class: "section-menu-icon" }, "✏️", -1)),
          e("span", Hi, g(o(h)("todoist.menu.renameSection")), 1)
        ]),
        B.col.sectionId ? (d(), f("div", Fi, [
          e("button", {
            type: "button",
            class: "todoist-section-menu-move-btn",
            disabled: !B.canMoveLeft,
            title: "向左移动板块",
            onClick: s[14] || (s[14] = (l) => Xe(B.col, -1))
          }, g(o(h)("todoist.menu.moveLeft")), 9, Ki),
          s[44] || (s[44] = e("span", { class: "move-btn-divider" }, null, -1)),
          e("button", {
            type: "button",
            class: "todoist-section-menu-move-btn",
            disabled: !B.canMoveRight,
            title: "向右移动板块",
            onClick: s[15] || (s[15] = (l) => Xe(B.col, 1))
          }, g(o(h)("todoist.menu.moveRight")), 9, Yi)
        ])) : $("", !0),
        B.col.sectionId ? (d(), f("div", qi)) : $("", !0),
        B.col.sectionId ? (d(), f("button", {
          key: 2,
          type: "button",
          class: "todoist-section-menu-item danger",
          onClick: s[16] || (s[16] = (l) => Ho(B.col, l))
        }, [
          s[45] || (s[45] = e("span", { class: "section-menu-icon" }, "🗑️", -1)),
          e("span", Xi, g(o(h)("todoist.menu.deleteSection")), 1)
        ])) : $("", !0)
      ], 4)) : $("", !0),
      c.isOpen && c.task ? (d(), f("div", {
        key: 7,
        class: "todoist-task-context-menu",
        style: bt({ left: c.x + "px", top: c.y + "px" }),
        role: "menu",
        onClick: s[26] || (s[26] = J(() => {
        }, ["stop"]))
      }, [
        e("div", Ji, [
          e("span", Qi, g(c.task.content || o(h)("todoist.menu.taskOps")), 1)
        ]),
        e("button", {
          type: "button",
          class: Z(["todoist-task-menu-item", { active: c.activeSubpanel === "labels" }]),
          onClick: s[18] || (s[18] = (l) => pe("labels"))
        }, [
          s[46] || (s[46] = e("span", { class: "todoist-menu-icon" }, "🏷️", -1)),
          e("span", Zi, g(o(h)("todoist.menu.cloudLabels")), 1),
          e("span", ta, g(c.task.labels && c.task.labels.length ? o(h)("todoist.menu.labelsSelected", { count: c.task.labels.length }) : o(h)("todoist.menu.labelsNone")), 1)
        ], 2),
        c.activeSubpanel === "labels" ? (d(), f("div", ea, [
          e("div", oa, [
            Pt(e("input", {
              "onUpdate:modelValue": s[19] || (s[19] = (l) => c.newLabelText = l),
              type: "text",
              placeholder: o(h)("todoist.menu.newLabelPlaceholder"),
              class: "todoist-label-input",
              onKeydown: s[20] || (s[20] = (l) => o(Jt)(l, Ze))
            }, null, 40, sa), [
              [Yt, c.newLabelText]
            ]),
            e("button", {
              type: "button",
              class: "todoist-label-add-btn",
              onClick: Ze
            }, "＋")
          ]),
          e("div", na, [
            (d(!0), f(at, null, ut(it.value, (l) => (d(), f("button", {
              key: l,
              type: "button",
              class: Z(["todoist-label-chip", { selected: Qe(l) }]),
              onClick: (A) => Ao(l)
            }, [
              e("span", null, "◇ " + g(l), 1),
              Qe(l) ? (d(), f("span", aa, "✓")) : $("", !0)
            ], 10, ia))), 128))
          ])
        ])) : $("", !0),
        e("button", {
          type: "button",
          class: Z(["todoist-task-menu-item", { active: c.activeSubpanel === "recur" }]),
          onClick: s[21] || (s[21] = (l) => pe("recur"))
        }, [
          s[47] || (s[47] = e("span", { class: "todoist-menu-icon" }, "🔄", -1)),
          e("span", ra, g(o(h)("todoist.menu.setRecur")), 1),
          e("span", {
            class: "todoist-menu-badge",
            style: bt(c.task.isRecurring ? "color:#7c3aed;font-weight:700;" : "")
          }, g(c.task.isRecurring ? c.task.dueString || o(h)("todoist.recur.recurring") : o(h)("todoist.menu.labelsNone")), 5)
        ], 2),
        c.activeSubpanel === "recur" ? (d(), f("div", la, [
          e("div", da, [
            (d(), f(at, null, ut(X, (l) => e("button", {
              key: l.rule,
              type: "button",
              class: Z(["todoist-recur-chip", { selected: Mo(l.rule) }]),
              onClick: (A) => jo(l.rule, l.label)
            }, [
              e("span", null, g(l.icon), 1),
              e("span", null, g(l.label), 1)
            ], 10, ca)), 64))
          ]),
          e("div", ua, [
            Pt(e("input", {
              "onUpdate:modelValue": s[22] || (s[22] = (l) => c.customRecurText = l),
              type: "text",
              class: "todoist-recur-custom-input",
              placeholder: "自定义循环 (如: every 2 weeks)…",
              onKeydown: s[23] || (s[23] = (l) => o(Jt)(l, to))
            }, null, 544), [
              [Yt, c.customRecurText]
            ]),
            e("button", {
              type: "button",
              class: "todoist-recur-custom-submit",
              onClick: to
            }, "确定")
          ]),
          c.task.isRecurring ? (d(), f("button", {
            key: 0,
            type: "button",
            class: "todoist-recur-clear-btn",
            onClick: Wo
          }, g(o(h)("todoist.menu.clearRecur")), 1)) : $("", !0)
        ])) : $("", !0),
        e("button", {
          type: "button",
          class: Z(["todoist-task-menu-item", { active: c.activeSubpanel === "color" }]),
          onClick: s[24] || (s[24] = (l) => pe("color"))
        }, [
          s[48] || (s[48] = e("span", { class: "todoist-menu-icon" }, "🎨", -1)),
          e("span", pa, g(o(h)("todoist.menu.pickColor")), 1),
          e("span", ma, [
            vt.value.id === "none" ? (d(), f("span", fa, "⊘")) : (d(), f("span", {
              key: 1,
              class: "todoist-color-dot",
              style: bt({
                display: "inline-block",
                width: "9px",
                height: "9px",
                borderRadius: "50%",
                background: vt.value.hex
              })
            }, null, 4)),
            zt(" " + g(vt.value.name), 1)
          ])
        ], 2),
        c.activeSubpanel === "color" ? (d(), f("div", va, [
          e("div", ga, [
            (d(), f(at, null, ut(z, (l) => e("button", {
              key: l.id,
              type: "button",
              class: Z(["todoist-color-swatch", { selected: vt.value.id === l.id }]),
              title: l.name,
              onClick: (A) => Vo(l.id)
            }, [
              e("span", {
                class: Z(["todoist-color-dot", { none: l.id === "none" }]),
                style: bt(l.id !== "none" ? { background: l.hex } : {})
              }, g(l.id === "none" ? vt.value.id === "none" ? "✓" : "⊘" : vt.value.id === l.id ? "✓" : ""), 7),
              e("span", ba, g(l.name), 1)
            ], 10, ha)), 64))
          ])
        ])) : $("", !0),
        e("button", {
          type: "button",
          class: Z(["todoist-task-menu-item", { active: c.activeSubpanel === "project" }]),
          onClick: s[25] || (s[25] = (l) => pe("project"))
        }, [
          s[49] || (s[49] = e("span", { class: "todoist-menu-icon" }, "📁", -1)),
          e("span", ya, g(o(h)("todoist.menu.moveToProject")), 1),
          s[50] || (s[50] = e("span", { class: "todoist-menu-arrow" }, "›", -1))
        ], 2),
        c.activeSubpanel === "project" ? (d(), f("div", {
          key: 3,
          class: Z(["todoist-project-flyout", { "open-left": c.flyoutOpenLeft }]),
          style: bt(c.flyoutStyle)
        }, [
          (d(!0), f(at, null, ut(o(w).projects, (l) => (d(), f("button", {
            key: l.id,
            type: "button",
            class: Z(["todoist-project-flyout-item", { active: String(l.id) === ft.value }]),
            disabled: !!o(w).movingTaskId || String(l.id) === ft.value,
            onClick: (A) => No(l)
          }, [
            s[51] || (s[51] = e("span", { class: "todoist-menu-icon" }, "📁", -1)),
            e("span", wa, g(l.name), 1),
            String(l.id) === ft.value ? (d(), f("span", Ta, g(o(h)("todoist.menu.currentBadge")), 1)) : $("", !0)
          ], 10, ka))), 128))
        ], 6)) : $("", !0),
        s[53] || (s[53] = e("div", { class: "todoist-task-menu-divider" }, null, -1)),
        e("button", {
          type: "button",
          class: "todoist-task-menu-item danger",
          onClick: zo
        }, [
          s[52] || (s[52] = e("span", { class: "todoist-menu-icon" }, "🗑️", -1)),
          e("span", Da, g(c.task.isRecurring ? o(h)("todoist.menu.deleteRecurringTask") : o(h)("todoist.menu.deleteTask")), 1)
        ])
      ], 4)) : $("", !0),
      P.isOpen && o(Y).active ? (d(), f("div", {
        key: 8,
        ref_key: "promptDialogCardRef",
        ref: kt,
        class: "todoist-dialog-card is-modeless is-draggable",
        style: bt({
          position: "fixed",
          left: `${P.x}px`,
          top: `${P.y}px`,
          width: "min(380px, calc(100vw - 32px))",
          margin: 0
        }),
        onClick: s[30] || (s[30] = J(() => {
        }, ["stop"]))
      }, [
        e("div", {
          class: "todoist-dialog-head",
          onPointerdown: s[27] || (s[27] = (l) => eo("prompt", l))
        }, [
          s[54] || (s[54] = e("span", { class: "todoist-dialog-icon" }, "✏️", -1)),
          e("h3", Ca, g(P.title), 1),
          e("span", {
            class: "todoist-dialog-drag-hint",
            title: o(h)("todoist.dragDialogHint")
          }, "⋮⋮", 8, Sa)
        ], 32),
        e("div", _a, [
          P.message ? (d(), f("p", xa, g(P.message), 1)) : $("", !0),
          Pt(e("input", {
            ref_key: "promptInputRef",
            ref: yt,
            "onUpdate:modelValue": s[28] || (s[28] = (l) => P.value = l),
            type: "text",
            class: "todoist-dialog-input",
            placeholder: P.placeholder,
            onKeydown: [
              s[29] || (s[29] = (l) => o(Jt)(l, so)),
              We(J(le, ["stop", "prevent"]), ["esc"])
            ]
          }, null, 40, $a), [
            [Yt, P.value]
          ])
        ]),
        e("div", Ia, [
          e("button", {
            type: "button",
            class: "todoist-dialog-btn",
            onClick: le
          }, g(o(h)("common.cancel")), 1),
          e("button", {
            type: "button",
            class: "todoist-dialog-btn primary",
            onClick: so
          }, g(P.confirmText || o(h)("common.confirm")), 1)
        ])
      ], 4)) : $("", !0),
      v.isOpen && o(Y).active ? (d(), f("div", {
        key: 9,
        ref_key: "confirmDialogCardRef",
        ref: W,
        class: "todoist-dialog-card is-modeless is-draggable",
        style: bt({
          position: "fixed",
          left: `${v.x}px`,
          top: `${v.y}px`,
          width: "min(380px, calc(100vw - 32px))",
          margin: 0
        }),
        onClick: s[32] || (s[32] = J(() => {
        }, ["stop"]))
      }, [
        e("div", {
          class: "todoist-dialog-head",
          onPointerdown: s[31] || (s[31] = (l) => eo("confirm", l))
        }, [
          e("span", Ra, g(v.icon || "⚠️"), 1),
          e("h3", La, g(v.title), 1),
          e("span", {
            class: "todoist-dialog-drag-hint",
            title: o(h)("todoist.dragDialogHint")
          }, "⋮⋮", 8, Pa)
        ], 32),
        e("div", Oa, [
          v.danger ? (d(), f("div", Ea, [
            e("div", Aa, g(v.alertText), 1)
          ])) : $("", !0),
          e("p", Ma, g(v.message), 1)
        ]),
        e("div", ja, [
          e("button", {
            type: "button",
            class: "todoist-dialog-btn",
            onClick: me
          }, g(o(h)("common.cancel")), 1),
          e("button", {
            type: "button",
            class: Z(["todoist-dialog-btn", v.danger ? "danger" : "primary"]),
            onClick: Fo
          }, g(v.confirmText || o(h)("common.confirm")), 3)
        ])
      ], 4)) : $("", !0)
    ]));
  }
}), Va = /* @__PURE__ */ ne(Wa, [["__scopeId", "data-v-f0b71a56"]]), ho = {
  activePopover: "none",
  isDescEditing: !1
};
class Na {
  constructor() {
    this._state = { ...ho }, this._listeners = /* @__PURE__ */ new Set(), typeof window < "u" && (window.__TAB_MACHINES__ = window.__TAB_MACHINES__ || {}, window.__TAB_MACHINES__.todoistInspector = this);
  }
  get state() {
    return this._state;
  }
  get activePopover() {
    return this._state.activePopover;
  }
  get isDescEditing() {
    return this._state.isDescEditing;
  }
  isPopoverOpen(t) {
    return this._state.activePopover === t;
  }
  subscribe(t) {
    return this._listeners.add(t), () => {
      this._listeners.delete(t);
    };
  }
  _setState(t) {
    this._state = t;
    for (const i of this._listeners)
      i(t);
  }
  send(t) {
    const i = this._state;
    switch (t.type) {
      case "OPEN_POPOVER":
        return this._setState({
          ...i,
          activePopover: t.popover
        }), !0;
      case "TOGGLE_POPOVER": {
        const r = i.activePopover === t.popover ? "none" : t.popover;
        return this._setState({
          ...i,
          activePopover: r
        }), !0;
      }
      case "CLOSE_POPOVER":
        return i.activePopover !== "none" ? (this._setState({
          ...i,
          activePopover: "none"
        }), !0) : !1;
      case "START_DESC_EDIT":
        return this._setState({
          ...i,
          isDescEditing: !0,
          activePopover: "none"
        }), !0;
      case "FINISH_DESC_EDIT":
        return i.isDescEditing ? (this._setState({
          ...i,
          isDescEditing: !1
        }), !0) : !1;
      case "RESET_ALL":
        return this._setState({ ...ho }), !0;
      default:
        return !1;
    }
  }
}
const za = {
  class: "reminder-picker",
  "aria-label": "设置本机提醒"
}, Ua = { class: "reminder-shortcuts" }, Ba = ["disabled"], Ga = { class: "reminder-preview" }, Ha = {
  key: 0,
  class: "reminder-error",
  role: "alert"
}, Fa = ["disabled"], Ka = ["disabled"], Ya = ["disabled"], qa = /* @__PURE__ */ Ft({
  __name: "ReminderPicker",
  props: {
    anchor: {},
    taskId: {},
    value: {},
    taskDate: {},
    taskTime: {}
  },
  emits: ["close"],
  setup(a, { emit: t }) {
    const i = a, r = t, m = i.value || (i.taskDate ? i.taskDate + "T" + (i.taskTime || "09:00") : ""), b = M(m.slice(0, 10)), _ = M(m.slice(11, 16)), I = M(!1), E = M(""), j = M(!0), w = et(() => b.value && _.value ? (/* @__PURE__ */ new Date(b.value + "T" + _.value)).toLocaleString("zh-CN", { month: "long", day: "numeric", weekday: "short", hour: "numeric", minute: "2-digit", hour12: !0 }) : "");
    function N(O) {
      if (I.value) return;
      const C = /* @__PURE__ */ new Date();
      O === "tomorrow" ? (C.setDate(C.getDate() + 1), C.setHours(9, 0, 0, 0)) : C.setTime(C.getTime() + O * 6e4), b.value = `${C.getFullYear()}-${String(C.getMonth() + 1).padStart(2, "0")}-${String(C.getDate()).padStart(2, "0")}`, _.value = `${String(C.getHours()).padStart(2, "0")}:${String(C.getMinutes()).padStart(2, "0")}`, E.value = "", j.value = !0;
    }
    async function H(O) {
      if (!(I.value || Y.pendingWrites)) {
        if (O && (!Number.isFinite(Date.parse(O)) || Date.parse(O) <= Date.now())) {
          E.value = "请选择未来的提醒时间。";
          return;
        }
        if (T.taskId === i.taskId) {
          I.value = !0, E.value = "";
          try {
            if (await ct.setReminder(O), T.taskId !== i.taskId) return;
            T.error ? E.value = T.error : T.reminderTime === O && r("close");
          } finally {
            I.value = !1;
          }
        }
      }
    }
    return (O, C) => (d(), Ot(ze, {
      anchor: a.anchor,
      onClose: C[9] || (C[9] = (L) => r("close"))
    }, {
      default: se(() => [
        e("section", za, [
          C[11] || (C[11] = e("header", null, [
            e("span", { class: "reminder-symbol" }, "♧"),
            e("div", null, [
              e("strong", null, "添加提醒"),
              e("small", null, "本机浏览器通知")
            ])
          ], -1)),
          e("div", Ua, [
            e("button", {
              type: "button",
              onClick: C[0] || (C[0] = (L) => N(10))
            }, "10分钟后"),
            e("button", {
              type: "button",
              onClick: C[1] || (C[1] = (L) => N(60))
            }, "1小时后"),
            e("button", {
              type: "button",
              onClick: C[2] || (C[2] = (L) => N("tomorrow"))
            }, "明早9点")
          ]),
          e("fieldset", { disabled: I.value }, [
            C[10] || (C[10] = e("legend", { class: "sr-only" }, "提醒日期和时间", -1)),
            qt(Ue, {
              modelValue: b.value,
              "onUpdate:modelValue": C[3] || (C[3] = (L) => b.value = L),
              "time-value": _.value,
              "onUpdate:timeValue": C[4] || (C[4] = (L) => _.value = L),
              embedded: "",
              onTimeValidity: C[5] || (C[5] = (L) => j.value = L)
            }, null, 8, ["modelValue", "time-value"])
          ], 8, Ba),
          e("div", Ga, g(w.value || "选择提醒的日期和时间"), 1),
          C[12] || (C[12] = e("p", { class: "reminder-note" }, "仅本机提醒，不同步至 Todoist。浏览器关闭、休眠或系统禁用通知可能导致延迟或无法显示。", -1)),
          E.value ? (d(), f("p", Ha, g(E.value), 1)) : $("", !0),
          e("footer", null, [
            a.value ? (d(), f("button", {
              key: 0,
              type: "button",
              class: "remove",
              disabled: I.value || !!o(Y).pendingWrites,
              onClick: C[6] || (C[6] = (L) => H(""))
            }, "移除提醒", 8, Fa)) : $("", !0),
            e("button", {
              type: "button",
              disabled: I.value,
              onClick: C[7] || (C[7] = (L) => r("close"))
            }, "取消", 8, Ka),
            e("button", {
              type: "button",
              class: "save",
              disabled: I.value || !!o(Y).pendingWrites || !b.value || !_.value || !j.value,
              onClick: C[8] || (C[8] = (L) => H(b.value + "T" + _.value))
            }, g(I.value ? "保存中…" : "设置提醒"), 9, Ya)
          ])
        ])
      ]),
      _: 1
    }, 8, ["anchor"]));
  }
}), Xa = /* @__PURE__ */ ne(qa, [["__scopeId", "data-v-24c3bc36"]]), Ja = {
  key: 0,
  class: "inspector-body inspector-split-layout"
}, Qa = { class: "inspector-main-col" }, Za = {
  key: 0,
  class: "draft-status",
  role: "alert"
}, tr = {
  key: 1,
  class: "inspector-repo-badges"
}, er = ["title", "onClick"], or = { class: "repo-badge-name" }, sr = { class: "inspector-section inspector-title-section" }, nr = { class: "task-title-row" }, ir = ["title"], ar = {
  key: 0,
  class: "check-mark"
}, rr = ["value", "aria-label", "disabled", "placeholder"], lr = ["value", "placeholder", "disabled"], dr = ["onKeydown"], cr = {
  key: 0,
  class: "desc-placeholder-btn"
}, ur = ["innerHTML"], pr = {
  key: 2,
  role: "status"
}, mr = {
  key: 3,
  class: "attached-img-grid"
}, fr = ["onClick"], vr = ["src", "alt"], gr = { class: "attached-img-info" }, hr = ["onClick"], br = { class: "inspector-section inspector-subtasks-section" }, yr = {
  key: 0,
  class: "subtasks-list"
}, kr = ["onClick"], wr = {
  key: 0,
  class: "check-tick"
}, Tr = { class: "subtask-content-text" }, Dr = ["title", "onClick"], Cr = {
  key: 1,
  class: "subtask-inline-input-wrap"
}, Sr = ["value", "placeholder"], _r = { class: "subtask-actions" }, xr = { class: "inspector-section inspector-comments-section" }, $r = { class: "comment-input-bar" }, Ir = { class: "comment-input-wrap" }, Rr = ["value", "placeholder", "disabled"], Lr = ["title"], Pr = ["disabled"], Or = {
  key: 0,
  class: "comments-list"
}, Er = { class: "comment-item-content" }, Ar = { class: "comment-item-header" }, Mr = { class: "comment-time" }, jr = { class: "comment-text" }, Wr = {
  key: 0,
  class: "comment-attached-thumb"
}, Vr = ["src", "onClick"], Nr = { class: "inspector-side-col" }, zr = { class: "side-prop-group date-picker-anchor" }, Ur = { class: "row-text" }, Br = { class: "side-prop-group date-picker-anchor" }, Gr = { class: "row-text" }, Hr = ["title"], Fr = { class: "side-prop-group" }, Kr = { class: "side-prop-label" }, Yr = { class: "row-text" }, qr = { class: "inspector-menu" }, Xr = ["disabled", "onClick"], Jr = { key: 0 }, Qr = { class: "side-prop-group" }, Zr = { class: "side-prop-label" }, tl = { class: "row-text" }, el = { class: "inspector-menu" }, ol = ["placeholder", "aria-label"], sl = { key: 0 }, nl = {
  key: 1,
  role: "alert"
}, il = { class: "label-options-list" }, al = ["checked", "disabled", "onChange"], rl = ["disabled"], ll = { key: 3 }, dl = { class: "side-prop-group" }, cl = { class: "side-prop-label" }, ul = { class: "row-text" }, pl = /* @__PURE__ */ Ft({
  __name: "TodoistInspectorBody",
  props: {
    state: {},
    editTitle: {},
    editDescription: {},
    editStartDate: {},
    editStartTime: {},
    editDueDate: {},
    editDueTime: {},
    isUploadingImg: { type: Boolean },
    isDragOver: { type: Boolean },
    isTaskCompleted: { type: Boolean },
    subtasks: {},
    completedSubtasksCount: {},
    isAddingSubtask: { type: Boolean },
    newSubtaskText: {},
    newCommentText: {},
    isSubmittingComment: { type: Boolean },
    attachedImages: {},
    availableLabels: {}
  },
  emits: ["update:editTitle", "update:editDescription", "update:editStartDate", "update:editStartTime", "update:editDueDate", "update:editDueTime", "update:isAddingSubtask", "update:newSubtaskText", "update:newCommentText", "scheduleDraftSave", "saveTitleAndDesc", "toggleComplete", "triggerFileInput", "dragover", "dragleave", "dropImage", "descPaste", "removeAttachedImage", "toggleSubtask", "removeSubtask", "confirmAddSubtask", "submitComment", "startChange", "clearStartDate", "clearStartTime", "dueChange", "clearDueDate", "clearDueTime", "selectPriority", "toggleLabelSelect", "removeLabel", "createLabel"],
  setup(a, { emit: t }) {
    const i = a, r = t, m = new Na(), b = gs(m), _ = et(() => b.value.isDescEditing), I = et(() => b.value.activePopover === "start_date"), E = et(() => b.value.activePopover === "due_date"), j = et(() => b.value.activePopover === "priority"), w = et(() => b.value.activePopover === "labels"), N = et(() => b.value.activePopover === "reminder"), H = M(null), O = M(null);
    let C;
    oe(() => {
      as();
      let V = -1;
      C = new ResizeObserver((u) => {
        const y = u[0]?.contentRect.width;
        y !== V && (V = y, x(O.value), x(H.value));
      }), O.value?.parentElement && C.observe(O.value.parentElement);
    }), Et(() => {
      C?.disconnect(), m.send({ type: "RESET_ALL" });
    });
    const L = et(() => {
      if (!i.editDescription) return "";
      const V = i.editDescription.replace(/!\[.*?\]\((?:https?:\/\/|data:image\/)[^\s\)]+\)/g, "").trim(), u = document.createElement("template");
      u.innerHTML = hs.renderMarkdown(V);
      const y = /* @__PURE__ */ new Set(["P", "BR", "UL", "OL", "LI", "STRONG", "B", "EM", "I", "DEL", "S", "CODE", "PRE", "BLOCKQUOTE", "A", "SPAN", "DIV", "H1", "H2", "H3", "H4", "HR"]);
      for (const Q of Array.from(u.content.querySelectorAll("*"))) {
        if (!y.has(Q.tagName)) {
          Q.replaceWith(document.createTextNode(Q.textContent || ""));
          continue;
        }
        const $t = Q.tagName === "A" ? Q.getAttribute("href") : null;
        for (const Wt of Array.from(Q.attributes)) Q.removeAttribute(Wt.name);
        $t && /^(https?:\/\/|mailto:)/i.test($t) && (Q.setAttribute("href", $t), Q.setAttribute("target", "_blank"), Q.setAttribute("rel", "noopener noreferrer"));
      }
      return u.innerHTML;
    });
    function D() {
      m.send({ type: "START_DESC_EDIT" }), It(() => {
        x(H.value), H.value?.focus();
      });
    }
    function x(V) {
      V && (V.style.height = "auto", V.style.height = V.scrollHeight + "px");
    }
    function G(V) {
      x(V.el);
    }
    function q(V) {
      const u = V.target;
      x(u), r("update:editDescription", u.value), r("scheduleDraftSave", V);
    }
    function F(V) {
      Fe(V) || (Lo(V) ? (V.preventDefault(), r("confirmAddSubtask")) : V.key === "Escape" && (V.preventDefault(), r("update:isAddingSubtask", !1)));
    }
    function lt() {
      r("saveTitleAndDesc"), m.send({ type: "FINISH_DESC_EDIT" });
    }
    const nt = M(null), B = M(null), P = M(""), yt = M(null), kt = M(null), v = M(null), W = M([]), c = M(!1), ot = M("");
    let K;
    pt(() => [i.state.taskId, w.value], async (V, u, y) => {
      if (K?.abort(), !w.value) return;
      const Q = new AbortController();
      K = Q, y(() => Q.abort()), W.value = [], c.value = !0, ot.value = "";
      try {
        const $t = await rt.getLabels(Q.signal);
        Q.signal.aborted || (W.value = $t.map((Wt) => Wt.name));
      } catch {
        Q.signal.aborted || (ot.value = "标签库读取失败，仍可查看本页标签。");
      } finally {
        Q.signal.aborted || (c.value = !1);
      }
    });
    function z() {
      m.send({ type: "OPEN_POPOVER", popover: "reminder" });
    }
    const X = [
      { level: 4, name: "优先级 1", color: "#d1453b" },
      { level: 3, name: "优先级 2", color: "#eb8909" },
      { level: 2, name: "优先级 3", color: "#246fe0" },
      { level: 1, name: "优先级 4", color: "#808080" }
    ];
    function ft(V) {
      switch (V) {
        case 4:
          return "#d1453b";
        case 3:
          return "#eb8909";
        case 2:
          return "#246fe0";
        default:
          return "#808080";
      }
    }
    function Ct(V) {
      m.send({ type: "CLOSE_POPOVER" }), r("selectPriority", V);
    }
    const it = et(() => {
      const V = /* @__PURE__ */ new Set([...W.value, ...i.availableLabels || []]);
      for (const u of i.state.labels || []) V.add(u);
      return Array.from(V);
    }), vt = et(() => {
      const V = P.value.trim().toLowerCase();
      return V ? it.value.filter((u) => u.toLowerCase().includes(V)) : it.value;
    });
    function At() {
      const V = P.value.trim();
      V && (r("createLabel", V), P.value = "");
    }
    function Qt(V, u) {
      Ke.open(V, u);
    }
    const Zt = M(0);
    function gt() {
      Zt.value++;
    }
    oe(() => {
      window.addEventListener("storage", gt), window.addEventListener("todoist-repository-links-changed", gt);
    }), Et(() => {
      window.removeEventListener("storage", gt), window.removeEventListener("todoist-repository-links-changed", gt);
    });
    const Mt = et(() => (Zt.value, wo(i.state.taskId, i.editDescription)));
    function Ut(V) {
      To.open(V);
    }
    function Kt(V, u) {
      if (!V) return "";
      try {
        const y = V.split("-"), Q = parseInt(y[1], 10), $t = parseInt(y[2], 10), Wt = u ? ` ${u}` : "";
        return `${Q}月${$t}日${Wt}`;
      } catch {
        return V;
      }
    }
    function jt(V) {
      if (!V) return "";
      try {
        const u = new Date(V);
        return `${u.getMonth() + 1}月${u.getDate()}日 ${String(u.getHours()).padStart(2, "0")}:${String(u.getMinutes()).padStart(2, "0")}`;
      } catch {
        return V;
      }
    }
    function mt(V) {
      if (!V) return "刚刚";
      try {
        const u = new Date(V);
        return `${u.getMonth() + 1}月${u.getDate()}日 ${String(u.getHours()).padStart(2, "0")}:${String(u.getMinutes()).padStart(2, "0")}`;
      } catch {
        return V;
      }
    }
    return (V, u) => a.state.isOpen ? (d(), f("div", Ja, [
      e("main", Qa, [
        a.state.error ? (d(), f("p", Za, g(a.state.error), 1)) : $("", !0),
        Mt.value.length ? (d(), f("div", tr, [
          (d(!0), f(at, null, ut(Mt.value, (y) => (d(), f("button", {
            key: y.fullName,
            type: "button",
            class: "inspector-repo-btn",
            title: o(h)("todoist.linkRepoTitle", { name: y.fullName }),
            onClick: (Q) => Ut(y.fullName)
          }, [
            u[37] || (u[37] = e("span", { class: "repo-badge-icon" }, "🐙", -1)),
            e("span", or, g(y.fullName), 1),
            u[38] || (u[38] = e("span", { class: "repo-badge-jump" }, "↗", -1))
          ], 8, er))), 128))
        ])) : $("", !0),
        e("section", sr, [
          e("div", nr, [
            e("button", {
              type: "button",
              class: Z(["task-complete-circle-btn", { completed: a.isTaskCompleted }]),
              title: o(h)("todoist.toggleComplete"),
              onClick: u[0] || (u[0] = (y) => r("toggleComplete"))
            }, [
              a.isTaskCompleted ? (d(), f("span", ar, "✓")) : $("", !0)
            ], 10, ir),
            e("textarea", {
              value: a.editTitle,
              rows: "1",
              "aria-label": o(h)("todoist.taskTitle"),
              onVnodeMounted: G,
              onVnodeUpdated: G,
              disabled: a.isUploadingImg,
              ref_key: "titleTextareaRef",
              ref: O,
              class: Z(["inspector-input-title", { "title-done": a.isTaskCompleted }]),
              placeholder: o(h)("todoist.taskTitle"),
              onInput: u[1] || (u[1] = (y) => {
                x(y.target), r("update:editTitle", y.target.value), r("scheduleDraftSave", y);
              }),
              onCompositionend: u[2] || (u[2] = (y) => r("scheduleDraftSave", y)),
              onBlur: u[3] || (u[3] = (y) => r("saveTitleAndDesc", y)),
              onKeydown: u[4] || (u[4] = (y) => o(Jt)(y, (Q) => r("saveTitleAndDesc", Q)))
            }, null, 42, rr)
          ])
        ]),
        e("section", {
          class: "inspector-section inspector-desc-section",
          onDragover: u[7] || (u[7] = J((y) => r("dragover"), ["prevent"])),
          onDragleave: u[8] || (u[8] = J((y) => r("dragleave"), ["prevent"])),
          onDrop: u[9] || (u[9] = J((y) => r("dropImage", y), ["prevent"]))
        }, [
          _.value ? (d(), f("textarea", {
            key: 0,
            ref_key: "descTextareaRef",
            ref: H,
            value: a.editDescription,
            class: "desc-inline-editor",
            rows: "1",
            placeholder: o(h)("todoist.taskDesc"),
            disabled: a.isUploadingImg,
            onInput: q,
            onCompositionend: u[5] || (u[5] = (y) => r("scheduleDraftSave", y)),
            onBlur: lt,
            onPaste: u[6] || (u[6] = (y) => r("descPaste", y))
          }, null, 40, lr)) : (d(), f("div", {
            key: 1,
            class: "desc-display-mode",
            role: "button",
            tabindex: "0",
            "aria-label": "编辑描述",
            onClick: D,
            onKeydown: We(J(D, ["prevent"]), ["enter"])
          }, [
            a.editDescription ? (d(), f("div", {
              key: 1,
              class: "rendered-markdown",
              innerHTML: L.value
            }, null, 8, ur)) : (d(), f("span", cr, "≡ 描述"))
          ], 40, dr)),
          a.isUploadingImg ? (d(), f("small", pr, "图片上传中…")) : $("", !0),
          a.attachedImages.length ? (d(), f("div", mr, [
            (d(!0), f(at, null, ut(a.attachedImages, (y) => (d(), f("div", {
              key: y.url,
              class: "attached-img-card"
            }, [
              e("button", {
                type: "button",
                class: "attached-img-link",
                onClick: (Q) => Qt(y.url, y.name)
              }, [
                e("img", {
                  src: y.url,
                  alt: y.name,
                  loading: "lazy"
                }, null, 8, vr)
              ], 8, fr),
              e("div", gr, [
                e("span", null, g(y.name), 1),
                e("button", {
                  type: "button",
                  title: "移除图片",
                  onClick: (Q) => r("removeAttachedImage", y.url)
                }, "×", 8, hr)
              ])
            ]))), 128))
          ])) : $("", !0)
        ], 32),
        e("section", br, [
          a.subtasks.length > 0 ? (d(), f("div", yr, [
            (d(!0), f(at, null, ut(a.subtasks, (y) => (d(), f("div", {
              key: y.id,
              class: Z(["subtask-row-item", { done: y.completed }])
            }, [
              e("button", {
                type: "button",
                class: Z(["subtask-check-circle", { checked: y.completed }]),
                onClick: (Q) => r("toggleSubtask", y.id)
              }, [
                y.completed ? (d(), f("span", wr, "✓")) : $("", !0)
              ], 10, kr),
              e("span", Tr, g(y.text), 1),
              e("button", {
                type: "button",
                class: "subtask-del-btn",
                title: o(h)("todoist.subtask.delete"),
                onClick: (Q) => r("removeSubtask", y.id)
              }, "×", 8, Dr)
            ], 2))), 128))
          ])) : $("", !0),
          a.isAddingSubtask ? (d(), f("div", Cr, [
            e("input", {
              value: a.newSubtaskText,
              type: "text",
              class: "subtask-input-field",
              placeholder: o(h)("todoist.subtask.inputPlaceholder"),
              onInput: u[10] || (u[10] = (y) => r("update:newSubtaskText", y.target.value)),
              onKeydown: F
            }, null, 40, Sr),
            e("div", _r, [
              e("button", {
                type: "button",
                class: "btn-subtask-ok",
                onClick: u[11] || (u[11] = (y) => r("confirmAddSubtask"))
              }, g(o(h)("common.add")), 1),
              e("button", {
                type: "button",
                class: "btn-subtask-cancel",
                onClick: u[12] || (u[12] = (y) => r("update:isAddingSubtask", !1))
              }, g(o(h)("common.cancel")), 1)
            ])
          ])) : (d(), f("button", {
            key: 2,
            type: "button",
            class: "inspector-add-subtask-btn",
            onClick: u[13] || (u[13] = (y) => r("update:isAddingSubtask", !0))
          }, [
            u[39] || (u[39] = e("span", { class: "subtask-plus-icon" }, "＋", -1)),
            zt(" " + g(o(h)("todoist.subtask.add")), 1)
          ]))
        ]),
        (d(), Ot(ps, {
          key: a.state.taskId,
          "task-id": a.state.taskId,
          description: a.editDescription,
          title: a.editTitle
        }, null, 8, ["task-id", "description", "title"])),
        e("section", xr, [
          e("div", $r, [
            u[40] || (u[40] = e("div", { class: "comment-avatar" }, "💬", -1)),
            e("div", Ir, [
              e("input", {
                value: a.newCommentText,
                type: "text",
                class: "comment-input-field",
                placeholder: o(h)("todoist.comment.placeholder"),
                disabled: a.isSubmittingComment,
                onInput: u[14] || (u[14] = (y) => r("update:newCommentText", y.target.value)),
                onKeydown: u[15] || (u[15] = (y) => o(Jt)(y, () => r("submitComment")))
              }, null, 40, Rr),
              e("button", {
                type: "button",
                class: "comment-clip-btn",
                title: o(h)("todoist.comment.attachPhoto"),
                onClick: u[16] || (u[16] = J((y) => r("triggerFileInput"), ["stop"]))
              }, "📎", 8, Lr)
            ]),
            a.newCommentText.trim() ? (d(), f("button", {
              key: 0,
              type: "button",
              class: "comment-submit-btn",
              disabled: a.isSubmittingComment,
              onClick: u[17] || (u[17] = (y) => r("submitComment"))
            }, g(o(h)("todoist.comment.send")), 9, Pr)) : $("", !0)
          ]),
          a.state.comments.length > 0 ? (d(), f("div", Or, [
            (d(!0), f(at, null, ut(a.state.comments, (y) => (d(), f("div", {
              key: y.id,
              class: "comment-item"
            }, [
              u[42] || (u[42] = e("div", { class: "comment-item-avatar" }, "👤", -1)),
              e("div", Er, [
                e("div", Ar, [
                  u[41] || (u[41] = e("span", { class: "comment-author" }, "我", -1)),
                  e("span", Mr, g(mt(y.postedAt)), 1)
                ]),
                e("div", jr, g(y.content), 1),
                y.attachment?.url ? (d(), f("div", Wr, [
                  e("img", {
                    src: y.attachment.url,
                    alt: "评论图片",
                    class: "comment-thumb-img",
                    onClick: (Q) => Qt(y.attachment.url, y.attachment.name)
                  }, null, 8, Vr)
                ])) : $("", !0)
              ])
            ]))), 128))
          ])) : $("", !0)
        ])
      ]),
      e("aside", Nr, [
        e("div", zr, [
          u[44] || (u[44] = e("div", { class: "side-prop-header" }, [
            e("span", { class: "side-prop-label" }, "日期")
          ], -1)),
          e("button", {
            ref_key: "startDateBtnRef",
            ref: nt,
            type: "button",
            class: Z(["side-item-row click-row", { active: I.value, filled: !!a.editStartDate }]),
            onClick: u[19] || (u[19] = (y) => o(m).send({ type: "TOGGLE_POPOVER", popover: "start_date" }))
          }, [
            u[43] || (u[43] = e("span", { class: "row-icon" }, "📅", -1)),
            e("span", Ur, g(Kt(a.editStartDate, a.editStartTime) || "安排日期"), 1),
            a.editStartDate ? (d(), f("span", {
              key: 0,
              class: "row-clear-btn",
              title: "清除日期",
              onClick: u[18] || (u[18] = J((y) => r("clearStartDate"), ["stop"]))
            }, "×")) : $("", !0)
          ], 2),
          I.value ? (d(), Ot(Ue, {
            key: 0,
            "model-value": a.editStartDate,
            "time-value": a.editStartTime,
            "anchor-el": nt.value,
            "onUpdate:modelValue": u[20] || (u[20] = (y) => r("update:editStartDate", y)),
            "onUpdate:timeValue": u[21] || (u[21] = (y) => r("update:editStartTime", y)),
            onChange: u[22] || (u[22] = (y) => r("startChange")),
            onClose: u[23] || (u[23] = (y) => o(m).send({ type: "CLOSE_POPOVER" }))
          }, null, 8, ["model-value", "time-value", "anchor-el"])) : $("", !0)
        ]),
        e("div", Br, [
          u[46] || (u[46] = e("div", { class: "side-prop-header" }, [
            e("span", { class: "side-prop-label" }, "截止期限")
          ], -1)),
          e("button", {
            ref_key: "dueDateBtnRef",
            ref: B,
            type: "button",
            class: Z(["side-item-row click-row", { active: E.value, filled: !!a.editDueDate }]),
            onClick: u[25] || (u[25] = (y) => o(m).send({ type: "TOGGLE_POPOVER", popover: "due_date" }))
          }, [
            u[45] || (u[45] = e("span", { class: "row-icon" }, "▣", -1)),
            e("span", Gr, g(Kt(a.editDueDate, a.editDueTime) || o(h)("todoist.prop.setDueDate")), 1),
            a.editDueDate ? (d(), f("span", {
              key: 0,
              class: "row-clear-btn",
              title: o(h)("todoist.prop.clearDueDate"),
              onClick: u[24] || (u[24] = J((y) => r("clearDueDate"), ["stop"]))
            }, "×", 8, Hr)) : $("", !0)
          ], 2),
          E.value ? (d(), Ot(Ue, {
            key: 0,
            "model-value": a.editDueDate,
            "time-value": a.editDueTime,
            "anchor-el": B.value,
            "onUpdate:modelValue": u[26] || (u[26] = (y) => r("update:editDueDate", y)),
            "onUpdate:timeValue": u[27] || (u[27] = (y) => r("update:editDueTime", y)),
            onChange: u[28] || (u[28] = (y) => r("dueChange")),
            onClose: u[29] || (u[29] = (y) => o(m).send({ type: "CLOSE_POPOVER" }))
          }, null, 8, ["model-value", "time-value", "anchor-el"])) : $("", !0)
        ]),
        e("div", Fr, [
          e("span", Kr, g(o(h)("todoist.prop.priority")), 1),
          e("button", {
            ref_key: "priorityBtnRef",
            ref: v,
            type: "button",
            class: "side-item-row",
            onClick: u[30] || (u[30] = (y) => o(m).send({ type: "TOGGLE_POPOVER", popover: "priority" }))
          }, [
            e("span", {
              style: bt({ color: ft(a.state.priority) })
            }, "⚑", 4),
            e("span", Yr, "P" + g(5 - a.state.priority), 1),
            u[47] || (u[47] = e("span", null, "⌄", -1))
          ], 512),
          j.value ? (d(), Ot(ze, {
            key: 0,
            anchor: v.value,
            onClose: u[31] || (u[31] = (y) => o(m).send({ type: "CLOSE_POPOVER" }))
          }, {
            default: se(() => [
              e("div", qr, [
                (d(), f(at, null, ut(X, (y) => e("button", {
                  key: y.level,
                  type: "button",
                  disabled: !!o(Y).pendingWrites,
                  onClick: (Q) => Ct(y.level)
                }, [
                  e("span", {
                    style: bt({ color: y.color })
                  }, "⚑", 4),
                  zt(" " + g(y.name) + " ", 1),
                  a.state.priority === y.level ? (d(), f("span", Jr, "✓")) : $("", !0)
                ], 8, Xr)), 64))
              ])
            ]),
            _: 1
          }, 8, ["anchor"])) : $("", !0)
        ]),
        e("div", Qr, [
          e("span", Zr, g(o(h)("todoist.prop.labels")), 1),
          e("button", {
            ref_key: "labelsBtnRef",
            ref: yt,
            type: "button",
            class: "side-item-row",
            onClick: u[32] || (u[32] = (y) => o(m).send({ type: "TOGGLE_POPOVER", popover: "labels" }))
          }, [
            e("span", tl, g(a.state.labels.join("、") || o(h)("todoist.prop.addLabels")), 1),
            u[48] || (u[48] = e("span", null, "＋", -1))
          ], 512),
          w.value ? (d(), Ot(ze, {
            key: 0,
            anchor: yt.value,
            onClose: u[35] || (u[35] = (y) => o(m).send({ type: "CLOSE_POPOVER" }))
          }, {
            default: se(() => [
              e("div", el, [
                Pt(e("input", {
                  "onUpdate:modelValue": u[33] || (u[33] = (y) => P.value = y),
                  placeholder: o(h)("todoist.prop.searchOrCreateLabel"),
                  "aria-label": o(h)("todoist.prop.searchLabelAria"),
                  onKeydown: u[34] || (u[34] = (y) => o(Jt)(y, At))
                }, null, 40, ol), [
                  [Yt, P.value]
                ]),
                c.value ? (d(), f("small", sl, g(o(h)("todoist.prop.readingLabels")), 1)) : $("", !0),
                ot.value ? (d(), f("p", nl, g(ot.value), 1)) : $("", !0),
                e("div", il, [
                  (d(!0), f(at, null, ut(vt.value, (y) => (d(), f("label", {
                    key: y,
                    class: "label-option-row"
                  }, [
                    e("span", null, "◇ " + g(y), 1),
                    e("input", {
                      type: "checkbox",
                      checked: a.state.labels.includes(y),
                      disabled: !!o(Y).pendingWrites,
                      onChange: (Q) => r("toggleLabelSelect", y)
                    }, null, 40, al)
                  ]))), 128))
                ]),
                P.value.trim() && !it.value.includes(P.value.trim()) ? (d(), f("button", {
                  key: 2,
                  type: "button",
                  disabled: !!o(Y).pendingWrites,
                  onClick: At
                }, g(o(h)("todoist.prop.createLabelBtn", { name: P.value.trim() })), 9, rl)) : $("", !0),
                !c.value && !vt.value.length && !P.value ? (d(), f("small", ll, g(o(h)("todoist.prop.noLabels")), 1)) : $("", !0)
              ])
            ]),
            _: 1
          }, 8, ["anchor"])) : $("", !0)
        ]),
        e("div", dl, [
          e("span", cl, [
            zt(g(o(h)("todoist.prop.reminder")) + " ", 1),
            e("small", null, g(o(h)("todoist.prop.localOnly")), 1)
          ]),
          e("button", {
            ref_key: "reminderBtnRef",
            ref: kt,
            type: "button",
            class: "side-item-row",
            onClick: z
          }, [
            e("span", ul, g(jt(a.state.reminderTime) || o(h)("todoist.prop.addReminder")), 1),
            u[49] || (u[49] = e("span", null, "＋", -1))
          ], 512),
          N.value ? (d(), Ot(Xa, {
            key: 0,
            anchor: kt.value,
            "task-id": a.state.taskId,
            value: a.state.reminderTime,
            "task-date": a.editStartDate || a.editDueDate,
            "task-time": a.editStartTime || a.editDueTime,
            onClose: u[36] || (u[36] = (y) => o(m).send({ type: "CLOSE_POPOVER" }))
          }, null, 8, ["anchor", "task-id", "value", "task-date", "task-time"])) : $("", !0)
        ])
      ])
    ])) : $("", !0);
  }
}), ml = /* @__PURE__ */ ne(pl, [["__scopeId", "data-v-5e9db6f6"]]), fl = { class: "inspector-title-row" }, vl = ["title", "aria-label"], gl = ["disabled"], hl = ["href"], bl = "todoistInspectorPositionV2", yl = /* @__PURE__ */ Ft({
  __name: "TodoistInspectorDrawer",
  setup(a) {
    const t = T, i = et(() => Lt.get(t.taskId)), r = et(() => i.value?.status === "failed" ? "保存未确认" : i.value?.status === "saving" ? "正在保存…" : w.value.trim() ? "有未保存的修改" : "标题不能为空，尚未保存"), m = et(() => [
      r.value,
      i.value?.status === "failed" ? i.value.error : "",
      "刷新或关闭浏览器标签页会丢失未保存草稿。"
    ].filter(Boolean).join("；")), {
      panelRef: b,
      headerRef: _,
      initialStyle: I,
      onHeaderPointerDown: E,
      onResizePointerDown: j
    } = ko({
      windowId: "todoist-inspector",
      storageKey: bl,
      defaultWidth: 720,
      defaultHeight: 480,
      defaultLeft: typeof window < "u" ? Math.max(16, window.innerWidth - 760) : 700,
      defaultTop: 76,
      minWidth: 340,
      minHeight: 300,
      active: () => t.isOpen && Y.active
    }), w = M(""), N = M(""), H = M(""), O = M(""), C = M(""), L = M(""), D = M("idle"), x = et(() => D.value === "uploading_img"), G = et(() => D.value === "submitting_comment"), q = M(!1), F = M(null), lt = M(!1), nt = M(""), B = M(""), P = et(() => {
      const S = t.description || "", k = [], R = S.split(`
`);
      let ht = 0;
      for (const St of R) {
        const wt = St.match(/^\s*-\s*\[([ xX])\]\s+(.+)$/);
        wt && k.push({
          id: `st_${ht++}`,
          completed: wt[1].toLowerCase() === "x",
          text: wt[2].trim()
        });
      }
      return k;
    }), yt = et(() => P.value.filter((S) => S.completed).length);
    function kt(S) {
      const ht = (t.description || "").split(`
`).filter((Bt) => !Bt.match(/^\s*-\s*\[([ xX])\]/)), St = S.map((Bt) => `- [${Bt.completed ? "x" : " "}] ${Bt.text}`), wt = [...ht, ...St].join(`
`).trim();
      N.value = wt.replace(/!\[.*?\]\((?:https?:\/\/|data:image\/)[^\s\)]+\)/g, "").trim(), ct.saveTitleAndDesc(w.value, wt);
    }
    function v() {
      if (!nt.value.trim()) return;
      const S = [...P.value, {
        id: `st_${Date.now()}`,
        text: nt.value.trim(),
        completed: !1
      }];
      nt.value = "", lt.value = !1, kt(S);
    }
    function W(S) {
      const k = P.value.map((R) => R.id === S ? { ...R, completed: !R.completed } : R);
      kt(k);
    }
    function c(S) {
      const k = P.value.filter((R) => R.id !== S);
      kt(k);
    }
    const ot = et(() => {
      for (const S of Tt.columns || []) {
        const k = S.tasks.find((R) => R.id === t.taskId);
        if (k) return !!k.completed;
      }
      return !1;
    });
    async function K() {
      for (const S of Tt.columns || []) {
        const k = S.tasks.find((R) => R.id === t.taskId);
        if (k) {
          const R = !k.completed;
          k.completed = R, k._taskRaw && (k._taskRaw.checked = R);
          try {
            await rt.toggleTaskCompletion(k.id, R);
          } catch {
            k.completed = !R, k._taskRaw && (k._taskRaw.checked = !R), t.error = "完成状态保存未确认，请刷新核对。";
          }
          break;
        }
      }
    }
    function z(S) {
      ct.setPriority(S);
    }
    function X(S) {
      ct.toggleLabel(S);
    }
    function ft(S) {
      ct.toggleLabel(S);
    }
    async function Ct(S) {
      S.trim() && (t.labels.includes(S.trim()) || await ct.createAndAttachLabel(S.trim()));
    }
    async function it() {
      if (!B.value.trim() || D.value !== "idle") return;
      const S = B.value.trim();
      D.value = "submitting_comment";
      try {
        await ct.addComment(S), B.value = "";
      } finally {
        D.value = "idle";
      }
    }
    pt(() => t.title, (S) => {
      w.value = S || "";
    }, { immediate: !0 }), pt(() => t.description, (S) => {
      N.value = (S || "").replace(/!\[.*?\]\((?:https?:\/\/|data:image\/)[^\s\)]+\)/g, "").trim();
    }, { immediate: !0 }), pt(() => t.startDate, (S) => {
      H.value = S || "";
    }, { immediate: !0 }), pt(() => t.startTime, (S) => {
      O.value = S || "";
    }, { immediate: !0 }), pt(() => t.dueDate, (S) => {
      C.value = S || "";
    }, { immediate: !0 }), pt(() => t.dueTime, (S) => {
      L.value = S || "";
    }, { immediate: !0 });
    function vt() {
      const S = /* @__PURE__ */ new Date();
      return `${S.getFullYear()}-${String(S.getMonth() + 1).padStart(2, "0")}-${String(S.getDate()).padStart(2, "0")}`;
    }
    function At() {
      O.value && !H.value && (H.value = vt()), ct.setStartDateAndTime(H.value, O.value);
    }
    function Qt() {
      O.value = "", At();
    }
    function Zt() {
      H.value = "", O.value = "", At();
    }
    function gt() {
      L.value && !C.value && (C.value = vt()), ct.setDueDateAndTime(C.value, L.value);
    }
    function Mt() {
      L.value = "", gt();
    }
    function Ut() {
      C.value = "", L.value = "", gt();
    }
    const Kt = et(() => {
      const S = [], k = /* @__PURE__ */ new Set(), R = t.description || "", ht = /!\[([^\]]*)\]\(((?:https?:\/\/|data:image\/)[^\s\)]+)\)/g;
      let St;
      for (; (St = ht.exec(R)) !== null; ) {
        const wt = St[2];
        k.add(wt), S.push({
          name: St[1] || "任务照片",
          url: wt
        });
      }
      for (const wt of t.commentAttachments || [])
        k.has(wt.url) || (k.add(wt.url), S.push(wt));
      return S;
    });
    let jt, mt;
    function V() {
      const S = (t.description.match(/!\[.*?\]\((?:https?:\/\/|data:image\/)[^\s\)]+\)/g) || []).join(`

`), k = [N.value.trim(), S].filter(Boolean);
      return {
        taskId: t.taskId,
        title: w.value,
        description: k.join(`

`)
      };
    }
    function u() {
      clearTimeout(jt), jt = void 0;
      const S = mt;
      if (mt = void 0, S?.taskId && S.title.trim())
        return ct.saveTitleAndDesc(S.title, S.description, S.taskId);
    }
    function y(S) {
      S && Ne(S) || (mt = V(), ct.stageTitleDraft(mt.taskId, mt.title, mt.description), clearTimeout(jt), jt = setTimeout(u, 800));
    }
    pt(() => t.taskId, () => u(), { flush: "sync" });
    function Q() {
      u(), ct.close();
    }
    function $t(S) {
      S && Ne(S) || u();
    }
    function Wt() {
      mt = V(), u();
    }
    function ye(S) {
      const k = ie(S);
      k && (S.preventDefault(), S.stopPropagation(), Vt(k));
    }
    function ke() {
      Y.active && F.value?.click();
    }
    async function we(S) {
      const k = S.target;
      if (!Y.active) {
        k.value = "";
        return;
      }
      const R = k.files?.[0];
      R && await Vt(R), k.value = "";
    }
    async function Te(S) {
      q.value = !1;
      const k = S.dataTransfer?.files?.[0];
      k && (k.type.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp)$/i.test(k.name)) && await Vt(k);
    }
    function ie(S) {
      const k = S.clipboardData;
      if (!k) return null;
      if (k.files && k.files.length > 0)
        for (let R = 0; R < k.files.length; R++) {
          const ht = k.files[R];
          if (ht.type.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(ht.name))
            return ht;
        }
      if (k.items && k.items.length > 0)
        for (let R = 0; R < k.items.length; R++) {
          const ht = k.items[R];
          if (ht.type.includes("image")) {
            const St = ht.getAsFile();
            if (St) return St;
          }
        }
      return null;
    }
    async function Vt(S) {
      if (D.value !== "idle" || !Y.active || !t.taskId) return;
      const k = t.taskId;
      D.value = "uploading_img";
      try {
        if (await u(), t.taskId !== k || !t.isOpen || !Y.active) return;
        await ct.attachImageToTask(S);
      } catch (R) {
        t.taskId === k && (t.error = R instanceof Error ? R.message : "上传失败");
      } finally {
        D.value = "idle";
      }
    }
    function De(S) {
      const k = ie(S);
      k && (S.preventDefault(), Vt(k));
    }
    function ae(S) {
      if (!t.isOpen || !Y.active) return;
      const k = ie(S);
      k && (S.preventDefault(), S.stopPropagation(), Vt(k));
    }
    pt(() => Y.active, (S) => {
      window.removeEventListener("paste", ae, { capture: !0 }), S && window.addEventListener("paste", ae, { capture: !0 });
    }, { immediate: !0, flush: "sync" }), Et(() => {
      u(), window.removeEventListener("paste", ae, { capture: !0 });
    });
    async function Ce(S) {
      const k = t.description || "", R = S.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), ht = k.replace(new RegExp(`!\\[[^\\]]*\\]\\(${R}\\)`, "g"), "").trim();
      await ct.saveTitleAndDesc(t.title, ht);
    }
    return (S, k) => Pt((d(), f("aside", {
      ref_key: "panelRef",
      ref: b,
      class: "todoist-inspector-window",
      style: bt(o(I)),
      "aria-label": "Todoist 任务属性独立窗口",
      onPaste: De
    }, [
      e("header", {
        ref_key: "headerRef",
        ref: _,
        class: "inspector-header",
        onPointerdown: k[2] || (k[2] = (R) => o(E)(R))
      }, [
        e("div", fl, [
          k[18] || (k[18] = e("span", { class: "inspector-badge" }, "📋 任务属性", -1)),
          i.value ? (d(), f("div", {
            key: 0,
            class: "inspector-save-status no-drag",
            onPointerdown: k[0] || (k[0] = J(() => {
            }, ["stop"]))
          }, [
            e("span", {
              class: "inspector-save-text",
              role: "status",
              "aria-live": "polite",
              title: m.value,
              "aria-label": m.value
            }, g(r.value), 9, vl),
            i.value.status !== "saving" ? (d(), f("button", {
              key: 0,
              type: "button",
              disabled: o(t).saving || !w.value.trim(),
              onClick: J(Wt, ["stop"])
            }, g(i.value.status === "failed" ? "重试保存" : "保存草稿"), 9, gl)) : $("", !0)
          ], 32)) : $("", !0),
          o(t).url ? (d(), f("a", {
            key: 1,
            href: o(t).url,
            target: "_blank",
            rel: "noreferrer",
            class: "inspector-external-link",
            title: "在 Todoist 官方网页中打开"
          }, "在 Todoist 中打开 ↗", 8, hl)) : $("", !0)
        ]),
        e("button", {
          type: "button",
          class: "inspector-close-btn no-drag",
          "aria-label": "收起拓展栏",
          title: "关闭浮窗 (Esc)",
          onPointerdown: k[1] || (k[1] = J(() => {
          }, ["stop"])),
          onClick: J(Q, ["stop"])
        }, "×", 32)
      ], 544),
      o(t).isOpen ? (d(), Ot(ml, {
        key: o(t).taskId,
        state: o(t),
        "edit-title": w.value,
        "onUpdate:editTitle": k[3] || (k[3] = (R) => w.value = R),
        "edit-description": N.value,
        "onUpdate:editDescription": k[4] || (k[4] = (R) => N.value = R),
        "edit-start-date": H.value,
        "onUpdate:editStartDate": k[5] || (k[5] = (R) => H.value = R),
        "edit-start-time": O.value,
        "onUpdate:editStartTime": k[6] || (k[6] = (R) => O.value = R),
        "edit-due-date": C.value,
        "onUpdate:editDueDate": k[7] || (k[7] = (R) => C.value = R),
        "edit-due-time": L.value,
        "onUpdate:editDueTime": k[8] || (k[8] = (R) => L.value = R),
        "is-uploading-img": x.value,
        "is-drag-over": q.value,
        "is-task-completed": ot.value,
        subtasks: P.value,
        "completed-subtasks-count": yt.value,
        "is-adding-subtask": lt.value,
        "onUpdate:isAddingSubtask": k[9] || (k[9] = (R) => lt.value = R),
        "new-subtask-text": nt.value,
        "onUpdate:newSubtaskText": k[10] || (k[10] = (R) => nt.value = R),
        "new-comment-text": B.value,
        "onUpdate:newCommentText": k[11] || (k[11] = (R) => B.value = R),
        "is-submitting-comment": G.value,
        "attached-images": Kt.value,
        "available-labels": o(Tt).availableLabels || [],
        onScheduleDraftSave: y,
        onSaveTitleAndDesc: $t,
        onToggleComplete: K,
        onTriggerFileInput: ke,
        onDragover: k[12] || (k[12] = (R) => q.value = !0),
        onDragleave: k[13] || (k[13] = (R) => q.value = !1),
        onDropImage: Te,
        onDescPaste: ye,
        onRemoveAttachedImage: Ce,
        onToggleSubtask: W,
        onRemoveSubtask: c,
        onConfirmAddSubtask: v,
        onSubmitComment: it,
        onStartChange: At,
        onClearStartDate: Zt,
        onClearStartTime: Qt,
        onDueChange: gt,
        onClearDueDate: Ut,
        onClearDueTime: Mt,
        onSelectPriority: z,
        onToggleLabelSelect: X,
        onRemoveLabel: ft,
        onCreateLabel: Ct
      }, null, 8, ["state", "edit-title", "edit-description", "edit-start-date", "edit-start-time", "edit-due-date", "edit-due-time", "is-uploading-img", "is-drag-over", "is-task-completed", "subtasks", "completed-subtasks-count", "is-adding-subtask", "new-subtask-text", "new-comment-text", "is-submitting-comment", "attached-images", "available-labels"])) : $("", !0),
      e("input", {
        ref_key: "fileInputRef",
        ref: F,
        type: "file",
        accept: "image/*",
        style: { display: "none" },
        onChange: we
      }, null, 544),
      e("i", {
        class: "todoist-resize-handle todoist-resize-n",
        "data-resize-edge": "n",
        "aria-hidden": "true",
        onPointerdown: k[14] || (k[14] = (R) => o(j)(R, "n"))
      }, null, 32),
      e("i", {
        class: "todoist-resize-handle todoist-resize-e",
        "data-resize-edge": "e",
        "aria-hidden": "true",
        onPointerdown: k[15] || (k[15] = (R) => o(j)(R, "e"))
      }, null, 32),
      e("i", {
        class: "todoist-resize-handle todoist-resize-s",
        "data-resize-edge": "s",
        "aria-hidden": "true",
        onPointerdown: k[16] || (k[16] = (R) => o(j)(R, "s"))
      }, null, 32),
      e("i", {
        class: "todoist-resize-handle todoist-resize-w",
        "data-resize-edge": "w",
        "aria-hidden": "true",
        onPointerdown: k[17] || (k[17] = (R) => o(j)(R, "w"))
      }, null, 32)
    ], 36)), [
      [Ve, o(t).isOpen]
    ]);
  }
}), kl = /* @__PURE__ */ ne(yl, [["__scopeId", "data-v-4d671696"]]), wl = { class: "vue-todoist-workspace-wrapper" }, Tl = ["aria-label"], Dl = { class: "todoist-head-title-wrap" }, Cl = { id: "todoist-workspace-title" }, Sl = ["aria-label"], _l = ["title"], xl = {
  class: "muted small",
  role: "status"
}, $l = ["title", "aria-expanded"], Il = ["title"], Rl = ["title"], Ll = {
  key: 1,
  class: "todoist-workspace-main-wrap"
}, Pl = { class: "todoist-workspace-cal-area" }, Ol = { class: "todoist-workspace-task-area" }, El = "todoistWorkspacePosition", od = /* @__PURE__ */ Ft({
  __name: "TodoistWorkspace",
  props: {
    embedded: { type: Boolean, default: !1 }
  },
  setup(a) {
    const { style: t, media: i } = ys("todoist"), r = a, m = M(!1), b = qo(() => import("./TodoistAccountSettings-CNkk1R7Z.js")), _ = M(!1), I = M(!1), E = M(!document.hidden), j = M(!1), w = et(() => Y.visible && E.value);
    Y.session++, Y.active = w.value, Ro(
      () => w.value && !Tt.movingTaskId,
      ee,
      () => tt.loadWorkspace(void 0, void 0, !0)
    );
    let N = !1;
    const H = M(null), O = es;
    function C() {
      L.value && (L.value.style.removeProperty("width"), L.value.style.removeProperty("height"), L.value.style.removeProperty("left"), L.value.style.removeProperty("top"), L.value.style.removeProperty("right"), L.value.style.removeProperty("bottom"), L.value.style.removeProperty("margin"), L.value.style.removeProperty("transform"));
    }
    pt(() => Y.visible, (K) => {
      K && (O.isOpen = !0, Y.active = E.value, E.value && (N = !0, tt.loadWorkspace()));
    }, { immediate: !0 });
    const {
      panelRef: L,
      headerRef: D,
      initialStyle: x,
      stopInteractions: G,
      onHeaderPointerDown: q,
      onResizePointerDown: F,
      bringToFront: lt
    } = ko({
      windowId: "todoist",
      storageKey: El,
      defaultWidth: 980,
      defaultHeight: 640,
      defaultLeft: Math.max(340, typeof window < "u" ? Math.floor(window.innerWidth - 1e3) : 480),
      defaultTop: 68,
      minWidth: 520,
      minHeight: 380,
      active: () => w.value
    }), nt = () => L.value;
    function B() {
      ee(), os(), So(), ct.cancelReads(), G(), window.removeEventListener("keydown", kt);
    }
    const P = Qo(B);
    function yt() {
      E.value = !document.hidden;
    }
    function kt(K) {
      K.key === "Escape" && T.isOpen && (K.preventDefault(), K.stopPropagation(), ct.close());
    }
    pt(w, (K) => {
      Y.active = K, K ? (window.addEventListener("keydown", kt), N || (N = !0, tt.loadWorkspace()), It(() => {
        w.value && lt();
      })) : B();
    }, { flush: "sync" }), pt(_, (K) => {
      K && (I.value = !0);
    }), pt([w, m, ao], ([K, z, X]) => {
      if (!(!K || !z || !X) && (ao.value = null, rs("todoist") === X.transition)) {
        if (Y.pendingWrites || T.isOpen && T.taskId !== X.id) {
          bs.show({ appName: "Todoist", title: h("todoist.retainDetailTitle"), message: h("todoist.retainDetailMsg"), showActions: !1 });
          return;
        }
        T.isOpen && T.taskId === X.id || ct.openTask(X.id);
      }
    }, { flush: "post" }), oe(() => {
      m.value = !0, j.value && It(C), ve.register({ id: "todoist", title: "Todoist", icon: "✅", getElement: nt }), document.addEventListener("visibilitychange", yt), w.value && (window.addEventListener("keydown", kt), N || (N = !0, tt.loadWorkspace()), Pe.refresh());
    }), Et(() => {
      Zo(), P(), document.removeEventListener("visibilitychange", yt), ve.unregister("todoist", nt), ct.close(), Object.assign(T, { title: "", description: "", taskId: "", comments: [], availableLabels: [], labels: [], error: "" }), tt.updateState({ loading: !1, addingSection: !1, activeComposerSectionId: null }), no.updateState({ title: h("todoist.inbox"), isSaving: !1, isCalendarOpen: !0, isLabelPopoverOpen: !1 }), Pe.update([]);
    });
    function v() {
      no.toggleCalendar();
    }
    function W() {
      tt.updateState({ accountConfigured: !0 }), w.value && (tt.loadWorkspace(void 0, void 0, !0), Pe.refresh(!0));
    }
    function c() {
      ve.minimize("todoist");
    }
    function ot() {
      Y.visible = !1, O.isOpen = !1, ve.close("todoist");
    }
    return (K, z) => (d(), f("div", wl, [
      Pt(e("section", {
        id: "todoist-workspace",
        ref_key: "panelRef",
        ref: L,
        class: "card wide todoist-workspace",
        style: bt(r.embedded ? void 0 : o(x)),
        "aria-label": o(h)("todoist.workspaceAria")
      }, [
        e("header", {
          ref_key: "headerRef",
          ref: D,
          class: "todoist-workspace-head",
          onPointerdown: z[4] || (z[4] = (X) => !r.embedded && o(q)(X))
        }, [
          e("div", Dl, [
            z[10] || (z[10] = e("span", {
              class: "todoist-mark",
              "aria-hidden": "true"
            }, "✓", -1)),
            e("h2", Cl, g(o(O).title), 1)
          ]),
          e("nav", {
            id: "todoist-view-tabs",
            class: "todoist-view-tabs",
            "aria-label": o(h)("todoist.viewAria")
          }, [
            qt(Es)
          ], 8, Sl),
          e("button", {
            id: "todoist-calendar-toggle-btn",
            class: Z(["todoist-shelf-tool todoist-calendar-toggle-btn", { on: o(O).isCalendarOpen }]),
            type: "button",
            title: o(h)("todoist.calendarToggleTitle"),
            onClick: v
          }, " 📅 " + g(o(h)("todoist.calendar")), 11, _l),
          z[11] || (z[11] = e("span", { class: "grow" }, null, -1)),
          e("span", xl, g(o(Y).pendingWrites ? o(h)("todoist.pendingWrites") : o(h)("todoist.idleStatus")), 1),
          e("button", {
            id: "todoist-settings-open",
            ref_key: "accountSettingsButton",
            ref: H,
            type: "button",
            class: "no-drag",
            title: o(h)("todoist.settingsTitle"),
            "aria-expanded": _.value,
            onClick: z[0] || (z[0] = J((X) => _.value = !_.value, ["stop"]))
          }, " ⚙️ ", 8, $l),
          I.value ? (d(), Ot(o(b), {
            key: 0,
            visible: w.value && _.value,
            anchor: H.value,
            onClose: z[1] || (z[1] = (X) => _.value = !1),
            onAccountSaved: W
          }, null, 8, ["visible", "anchor"])) : $("", !0),
          r.embedded ? $("", !0) : (d(), f("button", {
            key: 1,
            id: "todoist-workspace-minimize",
            class: "no-drag",
            type: "button",
            title: o(h)("todoist.minimizeHint"),
            onPointerdown: z[2] || (z[2] = J(() => {
            }, ["stop"])),
            onClick: J(c, ["stop"])
          }, " − ", 40, Il)),
          r.embedded ? $("", !0) : (d(), f("button", {
            key: 2,
            id: "todoist-workspace-close",
            class: "no-drag",
            type: "button",
            title: o(h)("todoist.closeHint"),
            onPointerdown: z[3] || (z[3] = J(() => {
            }, ["stop"])),
            onClick: J(ot, ["stop"])
          }, " ✕ ", 40, Rl))
        ], 544),
        o(Tt).accountConfigured === !1 ? (d(), Ot(ls, {
          key: 0,
          icon: "✅",
          title: o(h)("todoist.tokenMissingTitle"),
          description: o(h)("todoist.tokenMissingDesc"),
          "secondary-url": "https://app.todoist.com/app/settings/integrations/developer",
          "secondary-label": o(h)("todoist.getToken"),
          onConfigure: z[5] || (z[5] = (X) => _.value = !0)
        }, null, 8, ["title", "description", "secondary-label"])) : (d(), f("div", Ll, [
          Pt(e("div", Pl, [
            qt(Ln)
          ], 512), [
            [Ve, o(O).isCalendarOpen]
          ]),
          e("div", Ol, [
            qt(Va, {
              embedded: r.embedded,
              style: bt(o(t)),
              class: Z({ "has-workspace-wallpaper": !!o(t) })
            }, {
              wallpaper: se(() => [
                qt(ks, { media: o(i) }, null, 8, ["media"])
              ]),
              _: 1
            }, 8, ["embedded", "style", "class"])
          ])
        ])),
        qt(kl),
        z[12] || (z[12] = e("div", {
          id: "todoist-toast-container",
          class: "todoist-toast-container",
          "aria-live": "polite"
        }, null, -1)),
        !j.value && !r.embedded ? (d(), f(at, { key: 2 }, [
          e("i", {
            class: "todoist-resize-handle todoist-resize-n",
            "data-resize-edge": "n",
            "aria-hidden": "true",
            onPointerdown: z[6] || (z[6] = (X) => o(F)(X, "n"))
          }, null, 32),
          e("i", {
            class: "todoist-resize-handle todoist-resize-e",
            "data-resize-edge": "e",
            "aria-hidden": "true",
            onPointerdown: z[7] || (z[7] = (X) => o(F)(X, "e"))
          }, null, 32),
          e("i", {
            class: "todoist-resize-handle todoist-resize-s",
            "data-resize-edge": "s",
            "aria-hidden": "true",
            onPointerdown: z[8] || (z[8] = (X) => o(F)(X, "s"))
          }, null, 32),
          e("i", {
            class: "todoist-resize-handle todoist-resize-w",
            "data-resize-edge": "w",
            "aria-hidden": "true",
            onPointerdown: z[9] || (z[9] = (X) => o(F)(X, "w"))
          }, null, 32)
        ], 64)) : $("", !0)
      ], 12, Tl), [
        [Ve, o(Y).visible]
      ])
    ]));
  }
});
export {
  od as _
};
