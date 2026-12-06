import { r as Gt, a as Yo, d as Ht, e as d, f as m, F as it, i as t, u as o, h as Z, t as g, w as pt, o as At, b as se, q as Wt, k as ut, m as X, l as $, s as W, C as yo, L as We, g as bt, x as et, n as Rt, p as Ot, v as qt, j as Bt, z as ne, A as Ve, y as Et, I as Ne, E as qo } from "./vendor-vue-DOKIb4WN.js";
import { a as Y, t as b, w as ko, b as Xo, _ as ie, i as ze, d as Jo, o as Jt, f as Qo, p as Zo } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { t as tt, c as dt, d as oe, e as wt, f as ts, a as io, b as es, g as os } from "./main-workspace-store-BrCJTas0.js";
import { t as rt, d as ss, s as ns, p as ve, g as ao, f as Pe, b as is } from "./todoist.service-Fa3TJ5CW.js";
import { u as wo } from "./useWindowDraggable-BzliLLTK.js";
import { o as as, w as ge, c as rs } from "./api-client-BN2purJU.js";
import { A as ls } from "./AccountSetupGuide-9eXUs8c5.js";
import { openTodoistTask as ds, pendingTodoistTask as ro } from "./task-navigation-BNVDDE3p.js";
import { a as Ye } from "./image-viewer-store-BZBXDEuJ.js";
import { m as cs, T as us } from "./task-resource-Cs4kzJPJ.js";
import { g as To, T as ps } from "./TaskRepositoryLinks-DbvTS1e1.js";
import { g as ms } from "./bili-video-links-DXpyplJq.js";
import { g as fs } from "./web-site-links-BSIympLj.js";
import { a as Do } from "./repo-detail-store-BlaQ8Wlm.js";
import { biliMiniPlayerController as vs } from "./mini-player-store-9Yqz3ewp.js";
import { A as gs } from "./AppIcon-CffZG8Sg.js";
import { g as hs } from "./glass-surface-BAxKpsVS.js";
import { u as bs } from "./useMachine-DnbPGETq.js";
import { I as Ue, T as Be } from "./TodoistDatePickerPopover-DVGxIe2Z.js";
import { m as ys } from "./core-utils-9NI7MY7O.js";
import { n as ks } from "./store-BB1cxibH.js";
import { u as ws } from "./workspace-wallpaper-Du8jvldo.js";
import { W as Ts } from "./WorkspaceWallpaperLayer-zijPA7T1.js";
const Ds = Gt({ labels: [] });
let Co = {}, So = !1, Ge = 0, ce;
function _o() {
  Ge++, ce?.abort(), ce = void 0;
}
const lo = "todoist_labels_cache_v1";
function He(a) {
  Ds.labels = a.map((e) => ({ ...e }));
}
async function Cs(a = !1) {
  if (!Y.active) return;
  if (!a && typeof localStorage < "u")
    try {
      const p = localStorage.getItem(lo);
      if (p) {
        const h = JSON.parse(p);
        if (Array.isArray(h) && h.length > 0) {
          He(h);
          return;
        }
      }
    } catch {
    }
  _o();
  const e = new AbortController();
  ce = e;
  const s = Ge, r = Y.session;
  try {
    const p = await rt.getLabels(e.signal);
    if (!e.signal.aborted && s === Ge && r === Y.session && Y.active && Array.isArray(p)) {
      const h = p.map((_) => ({ id: _.id, name: _.name }));
      if (He(h), typeof localStorage < "u")
        try {
          localStorage.setItem(lo, JSON.stringify(h));
        } catch {
        }
    }
  } catch {
    e.signal.aborted || console.warn("[Todoist Labels] Cloud refresh failed.");
  } finally {
    ce === e && (ce = void 0);
  }
}
function Ss(a) {
  Co = Object.freeze({ ...a });
}
function _s(a) {
  So = a;
}
function xs(a, e) {
  Co.startDrag?.(a, e);
}
const Oe = Object.freeze({
  update: He,
  refresh: Cs,
  setActions: Ss,
  setMounted: _s,
  startDrag: xs,
  get active() {
    return So;
  }
}), $s = typeof localStorage < "u" && localStorage.getItem("todoist_last_active_view") || "inbox", xo = Gt({ view: $s });
let Fe = {}, $o = !1;
function Io(a) {
  if (xo.view = a, typeof localStorage < "u")
    try {
      localStorage.setItem("todoist_last_active_view", a);
    } catch {
    }
}
function Is(a) {
  Fe = Object.freeze({ ...a });
}
function Rs(a) {
  $o = a;
}
async function Ls(a) {
  Io(a), await tt.loadWorkspace(a), Fe.switchView && await Fe.switchView(a);
}
const co = Yo(xo), uo = Object.freeze({
  update: Io,
  setActions: Is,
  setMounted: Rs,
  switchView: Ls,
  get active() {
    return $o;
  }
}), Ps = ["title"], Os = { class: "todoist-tab-text" }, Es = ["title"], As = { class: "todoist-tab-text" }, Ms = /* @__PURE__ */ Ht({
  __name: "TodoistWorkspaceTabs",
  setup(a) {
    return (e, s) => (d(), m(it, null, [
      t("button", {
        type: "button",
        "data-view": "inbox",
        class: Z({ on: o(co).view === "inbox" }),
        title: o(b)("todoist.inbox"),
        onClick: s[0] || (s[0] = (r) => o(uo).switchView("inbox"))
      }, [
        s[2] || (s[2] = t("span", { class: "todoist-tab-icon" }, "📥", -1)),
        t("span", Os, g(o(b)("todoist.inbox")), 1)
      ], 10, Ps),
      t("button", {
        type: "button",
        "data-view": "projects",
        class: Z({ on: o(co).view === "projects" }),
        title: o(b)("todoist.projects"),
        onClick: s[1] || (s[1] = (r) => o(uo).switchView("projects"))
      }, [
        s[3] || (s[3] = t("span", { class: "todoist-tab-icon" }, "📁", -1)),
        t("span", As, g(o(b)("todoist.projects")), 1)
      ], 10, Es)
    ], 64));
  }
}), po = "todoistCalendarCacheV1", Ee = "googleCalendarDayLineCacheV1", he = "googleCalendarSessionTokenV1", Ae = "https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar.calendarlist.readonly", js = [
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
function Ws(a) {
  const e = js[a];
  return e ? b(e) : "";
}
function mo(a) {
  return typeof window.storageGet == "function" ? window.storageGet(a) : new Promise((e) => {
    typeof chrome < "u" && chrome?.storage?.local?.get ? chrome.storage.local.get(a, e) : e({});
  });
}
async function Me(a) {
  if (typeof chrome > "u" || !chrome.storage?.local) throw new Error("日历缓存存储不可用");
  await chrome.storage.local.set(a);
}
class Vs {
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
      const s = (await mo([Ee]))?.[Ee];
      s && Array.isArray(s.events) && (this.googleCalendars = s.calendars || [], this.googleEvents = s.events || [], this.googleSavedAt = Number(s.savedAt || 0), this.googleRangeStart = String(s.rangeStart || ""), this.googleRangeEnd = String(s.rangeEnd || ""), this.googleEvents.length > 0 && (this.isGoogleConnected = !0));
    } catch (e) {
      console.warn("[CalendarService] Failed to load Google Calendar cache", e);
    }
    this.publishCalendarViews(), this.loadGoogleCalendarRange(!1, !1).catch(() => {
    });
  }
  initControllers() {
    dt.onAction(async (e, s) => {
      if (e === "init")
        try {
          this.syncSidebarToVue();
        } catch {
        }
      else if (e === "toggle-collapsed") {
        const r = dt.state.collapsed;
        dt.setCollapsed(r);
        try {
          localStorage.setItem("lw_todoist_cal_collapsed", r ? "1" : "0");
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
        this.selectedDate = s, this.publishCalendarViews();
      else if (e === "drop-task") {
        const { taskId: r, date: p } = s;
        this.highlightDrop(""), await this.assignTaskToDate(r, p);
      }
    });
  }
  dateKey(e) {
    const s = e.getFullYear(), r = String(e.getMonth() + 1).padStart(2, "0"), p = String(e.getDate()).padStart(2, "0");
    return `${s}-${r}-${p}`;
  }
  friendlyDate(e) {
    const s = /* @__PURE__ */ new Date(`${e}T00:00:00`);
    return Number.isFinite(s.getTime()) ? s.toLocaleDateString("zh-CN", { year: "numeric", month: "long", day: "numeric", weekday: "long" }) : e;
  }
  async loadGoogleCalendarClientId() {
    const e = await mo(["gmailOAuthClientId"]);
    let s = String(e.gmailOAuthClientId || "").trim();
    if (!s && typeof chrome < "u" && chrome.runtime?.getURL)
      try {
        const r = await fetch(chrome.runtime.getURL("gmail-oauth-client.local.json"), { cache: "no-store" });
        if (r.ok) {
          const p = await r.json();
          s = String(p.clientId || "").trim();
        }
      } catch {
      }
    return s;
  }
  async googleCalendarToken(e = !1) {
    if (typeof chrome > "u" || !chrome.storage?.local) return "";
    const r = (await chrome.storage.local.get(he))[he];
    if (r?.token && r.scope === Ae && Number(r.expiresAt || 0) > Date.now() + 3e4)
      return r.token;
    const p = await this.loadGoogleCalendarClientId();
    if (!/^\d+-[\w-]+\.apps\.googleusercontent\.com$/i.test(p))
      throw new Error("请先在设置中填写 Google OAuth Client ID");
    const h = chrome.identity;
    if (!h?.getRedirectURL || !h?.launchWebAuthFlow) {
      if (!e) return "";
      throw new Error("当前版本已移除 Chrome identity 权限，Google 日历 OAuth 在此构建中不可用（本地日程不受影响）。");
    }
    const _ = new URL("https://accounts.google.com/o/oauth2/v2/auth"), I = crypto.randomUUID();
    _.searchParams.set("client_id", p), _.searchParams.set("redirect_uri", h.getRedirectURL("google")), _.searchParams.set("response_type", "token"), _.searchParams.set("scope", Ae), _.searchParams.set("include_granted_scopes", "true"), _.searchParams.set("prompt", e ? "consent" : "none"), _.searchParams.set("state", I);
    const A = await h.launchWebAuthFlow({ url: _.href, interactive: e });
    if (!A) throw new Error(e ? "Google 授权已取消" : "Google 日历尚未连接");
    const z = new URLSearchParams(new URL(A).hash.replace(/^#/, ""));
    if (z.get("state") !== I) throw new Error("Google 授权状态校验失败");
    if (z.get("error")) throw new Error(z.get("error_description") || z.get("error") || "");
    const T = z.get("access_token");
    if (!T) throw new Error("Google 没有返回日历访问令牌");
    return await chrome.storage.local.set({
      [he]: {
        token: T,
        scope: Ae,
        expiresAt: Date.now() + Math.max(300, Number(z.get("expires_in") || 3600)) * 1e3
      }
    }), T;
  }
  async googleCalendarApi(e, s = {}, r = !1) {
    const p = await this.googleCalendarToken(r);
    if (!p) return null;
    const h = await fetch(`https://www.googleapis.com/calendar/v3${e}`, {
      ...s,
      cache: "no-store",
      headers: {
        Authorization: `Bearer ${p}`,
        Accept: "application/json",
        ...s.body ? { "Content-Type": "application/json" } : {},
        ...s.headers || {}
      }
    });
    if (h.status === 401 && typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.remove(he), !h.ok) {
      const _ = await h.json().catch(() => ({}));
      throw new Error(_?.error?.message || `Google Calendar API ${h.status}`);
    }
    return h.status === 204 ? null : h.json();
  }
  visibleMonthRange() {
    const e = new Date(this.currentMonth.getFullYear(), this.currentMonth.getMonth(), 1), s = (e.getDay() + 6) % 7, r = new Date(e);
    r.setDate(e.getDate() - s), r.setHours(0, 0, 0, 0);
    const p = new Date(r);
    return p.setDate(r.getDate() + 42), { start: r, end: p, startKey: this.dateKey(r), endKey: this.dateKey(p) };
  }
  async loadGoogleCalendarRange(e = !1, s = !1) {
    if (this.isGoogleLoading)
      return await new Promise((h) => this.googleWaiters.push(h)), s && !this.isGoogleConnected ? this.loadGoogleCalendarRange(e, !0) : this.isGoogleConnected;
    const r = this.visibleMonthRange();
    if (!e && this.isGoogleConnected && Date.now() - this.googleSavedAt < 15 * 6e4)
      return !0;
    this.isGoogleLoading = !0, this.googleLastError = null;
    let p = !1;
    try {
      if (!await this.googleCalendarToken(s)) throw new Error("Google 日历未授权");
      const I = ((await this.googleCalendarApi(
        "/users/me/calendarList?showDeleted=false&showHidden=false&maxResults=250"
      ))?.items || []).filter(
        (z) => z.selected !== !1 && z.accessRole !== "freeBusyReader"
      ), A = [];
      for (const z of I)
        try {
          const T = new URLSearchParams({
            singleEvents: "true",
            orderBy: "startTime",
            showDeleted: "false",
            maxResults: "250",
            timeMin: r.start.toISOString(),
            timeMax: r.end.toISOString()
          });
          ((await this.googleCalendarApi(`/calendars/${encodeURIComponent(z.id)}/events?${T}`))?.items || []).forEach((F) => {
            A.push({
              ...F,
              _calendarId: z.id,
              _calendarName: z.summary || "Google 日历",
              _calendarColor: z.backgroundColor || "#2563eb",
              _calendarAccessRole: z.accessRole || "reader"
            });
          });
        } catch {
        }
      this.googleCalendars = I, this.googleEvents = A, this.googleSavedAt = Date.now(), this.googleRangeStart = r.startKey, this.googleRangeEnd = r.endKey, this.isGoogleConnected = !0, await Me({
        [Ee]: {
          calendars: this.googleCalendars,
          events: this.googleEvents,
          savedAt: this.googleSavedAt,
          rangeStart: this.googleRangeStart,
          rangeEnd: this.googleRangeEnd
        }
      }), this.publishCalendarViews(), p = !0;
    } catch (h) {
      this.googleLastError = h, this.googleEvents.length || (this.isGoogleConnected = !1), this.publishCalendarViews();
    } finally {
      this.isGoogleLoading = !1, this.googleWaiters.splice(0).forEach((h) => h());
    }
    return p;
  }
  googleEventsForDate(e) {
    return this.googleEvents.filter((s) => {
      if (!s || s.status === "cancelled") return !1;
      if (s.start?.date)
        return e >= s.start.date && e < String(s.end?.date || s.start.date);
      const r = new Date(s.start?.dateTime || ""), p = new Date(s.end?.dateTime || s.start?.dateTime || "");
      if (!Number.isFinite(r.getTime())) return !1;
      const h = /* @__PURE__ */ new Date(`${e}T00:00:00`), _ = new Date(h);
      return _.setDate(h.getDate() + 1), r < _ && (Number.isFinite(p.getTime()) ? p : r) > h;
    }).sort((s, r) => {
      const p = s.start?.dateTime ? new Date(s.start.dateTime).getTime() : 0, h = r.start?.dateTime ? new Date(r.start.dateTime).getTime() : 0;
      return p - h;
    });
  }
  tasksForDate(e) {
    return this.todoistTasks.filter((s) => !s || s.is_completed || !!(s.due?.is_recurring || s.due?.recurring || /every|daily|weekly|monthly|yearly|weekday|weekends|每|工作日|周期/i.test(String(s.due?.string || ""))) ? !1 : String(s.due?.date || s.due?.datetime || "").slice(0, 10) === e);
  }
  loadTodoistCalendar(e = !1, s) {
    return s?.aborted || this.taskWrites.size ? Promise.resolve(!1) : !s && this.todoistLoad ? this.todoistLoad : !e && this.todoistTasks.length && Date.now() - this.todoistSavedAt < 2 * 6e4 ? (this.publishCalendarViews(), Promise.resolve(!0)) : s ? this.readTodoistCalendar(s) : (this.todoistLoad = this.readTodoistCalendar().finally(() => {
      this.todoistLoad = null;
    }), this.todoistLoad);
  }
  async readTodoistCalendar(e) {
    const s = this.taskRevision, r = ++this.taskReadSequence, p = () => !e?.aborted && r === this.taskReadSequence && s === this.taskRevision;
    this.isTodoistLoading = !0;
    try {
      const { todoistService: h } = await import("./todoist.service-Fa3TJ5CW.js").then((I) => I.e);
      if (!p()) return !1;
      const _ = await h.listCalendarTasks(e);
      if (!p()) return !1;
      if (!Array.isArray(_)) throw new Error("任务返回格式无效");
      this.todoistTasks = _, this.todoistSavedAt = Date.now();
      try {
        await Me({
          [po]: { tasks: this.todoistTasks, savedAt: this.todoistSavedAt }
        });
      } catch {
        return !1;
      }
      return p();
    } catch {
      return !1;
    } finally {
      r === this.taskReadSequence && (this.isTodoistLoading = !1), p() && this.publishCalendarViews();
    }
  }
  async assignTaskToDate(e, s) {
    const r = String(e || "").trim(), p = /* @__PURE__ */ new Date(s + "T00:00:00Z");
    return !r || !/^\d{4}-\d{2}-\d{2}$/.test(s) || !Number.isFinite(p.getTime()) || p.toISOString().slice(0, 10) !== s || this.taskWrites.has(r) ? null : (this.taskWrites.add(r), ++this.taskRevision, ko(async () => {
      try {
        const { todoistService: h } = await import("./todoist.service-Fa3TJ5CW.js").then((A) => A.e), _ = await h.setTaskDueDate(r, s);
        if (!_ || String(_.id) !== r) throw new Error("任务更新结果未确认");
        const I = this.todoistTasks.findIndex((A) => String(A.id) === r);
        I >= 0 ? this.todoistTasks[I] = _ : this.todoistTasks.push(_), this.todoistSavedAt = Date.now(), this.publishCalendarViews();
        try {
          await Me({
            [po]: { tasks: this.todoistTasks, savedAt: this.todoistSavedAt }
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
  selectDate(e) {
    this.selectedDate === e ? this.selectedDate = "" : this.selectedDate = e, this.publishCalendarViews();
  }
  changeMonth(e, s = !0) {
    this.currentMonth = new Date(this.currentMonth.getFullYear(), this.currentMonth.getMonth() + e, 1), this.selectedDate = "", this.publishCalendarViews(), s && this.loadGoogleCalendarRange(!1, !1).catch(() => {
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
  openTask(e, s = !1) {
    const r = this.todoistTasks.find((p) => String(p.id) === String(e));
    r && (s ? window.open(r.url || `https://app.todoist.com/app/task/${r.id}`, "_blank", "noopener,noreferrer") : ds(String(r.id)));
  }
  publishCalendarViews() {
    this.syncSidebarToVue();
  }
  syncSidebarToVue() {
    const e = this.currentMonth.getFullYear(), s = this.currentMonth.getMonth(), p = (new Date(e, s, 1).getDay() + 6) % 7, h = this.dateKey(/* @__PURE__ */ new Date()), _ = this.selectedDate || h, I = Array.from({ length: 42 }, (A, z) => {
      const T = new Date(e, s, 1 - p + z), j = this.dateKey(T);
      return {
        date: j,
        dayNumber: T.getDate(),
        isOutside: T.getMonth() !== s,
        isToday: j === h,
        isSelected: j === _,
        itemCount: 0,
        title: j,
        hasDot: !1
      };
    });
    dt.updateState({
      badgeText: "Todoist",
      monthLabel: Ws(s),
      yearLabel: String(e),
      cells: I,
      selectedDate: _
    });
  }
}
const Ns = new Vs(), Ro = "todoist_reminder_v2:", zs = "todoist_remind_";
async function Us(a) {
  if (typeof chrome > "u" || !chrome.storage?.local) return;
  const e = Ro + a, s = await chrome.storage.local.get([e, "todoist_reminders_map_v1"]);
  return Object.prototype.hasOwnProperty.call(s, e) ? s[e] || void 0 : s.todoist_reminders_map_v1?.[a];
}
async function Bs(a, e, s) {
  if (!chrome?.alarms || !chrome?.notifications) throw new Error("当前环境不支持浏览器提醒。");
  const r = new Date(e).getTime();
  if (e && (!Number.isFinite(r) || r <= Date.now())) throw new Error("请选择未来的提醒时间。");
  if (e && await chrome.notifications.getPermissionLevel() !== "granted") throw new Error("请先在浏览器和系统设置中允许通知。");
  const p = Ro + a, h = zs + a;
  await chrome.alarms.clear(h), await chrome.storage.local.set({ [p]: e ? { time: e, title: s } : null }), e && await chrome.alarms.create(h, { when: r });
}
const Pt = Gt(/* @__PURE__ */ new Map());
let Gs = 0;
function fo(a, e, s, r = "editing") {
  const p = ++Gs;
  return Pt.set(a, { revision: p, title: e, description: s, status: r, error: "" }), p;
}
const w = Gt({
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
let je = Promise.resolve(), be = 0, vo = Promise.resolve();
const ye = /* @__PURE__ */ new Map();
let ue = 0;
const Xt = /* @__PURE__ */ new Map();
function de(a = !0) {
  a && ue++;
  for (const e of Xt.values()) e.abort();
  Xt.clear(), w.loading = !1;
}
function go(a) {
  Xt.get(a)?.abort();
  const e = new AbortController();
  Xt.set(a, e);
  const s = ue, r = w.taskId;
  return {
    signal: e.signal,
    current: () => !e.signal.aborted && s === ue && w.isOpen && r === w.taskId && Xt.get(a) === e,
    finish: () => {
      Xt.get(a) === e && Xt.delete(a);
    }
  };
}
function jt() {
  de(!1);
  const a = w.taskId, e = ue;
  return { taskId: a, current: () => w.isOpen && e === ue && a === w.taskId };
}
function Hs(a) {
  return new Promise((e) => {
    const s = new FileReader();
    s.onload = () => e(s.result || ""), s.onerror = () => e(""), s.readAsDataURL(a);
  });
}
function ho(a, e, s) {
  for (const r of wt.columns)
    for (const p of r.tasks)
      String(p.id) === a && (p.content = e, s !== void 0 && (p.description = s), p._taskRaw && (p._taskRaw.content = e, s !== void 0 && (p._taskRaw.description = s)));
  dt.updateTaskTitle(a, e);
}
const Fs = {
  state: w,
  cancelReads: de,
  stageTitleDraft(a, e, s) {
    a && (fo(a, e, s), de(!1), w.taskId === a && (w.title = e), ho(a, e, s));
  },
  async openTask(a, e) {
    if (!a) return;
    if (de(), w.taskId = a, w.isOpen = !0, w.error = "", Object.assign(w, {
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
    }), e) {
      w.title = e.content || e.title || "", w.description = e.description || e.raw?.description || "", w.priority = e.priority || 1;
      const h = ve(e.due?.datetime || e.due?.date || e.dueDate || "");
      w.dueDate = h.date, w.dueTime = h.time;
      const _ = e.startDate || ao(a, w.description), I = ve(_);
      w.startDate = I.date, w.startTime = I.time, w.labels = [...e.labels || []], w.url = e.url || "";
    }
    const s = Pt.get(a);
    s && (w.title = s.title, w.description = s.description);
    const r = go("reminder");
    Us(a).then((h) => {
      r.current() && (w.reminderTime = h?.time || "");
    }).catch(() => {
      r.current() && (w.error = "本机提醒读取失败。");
    }).finally(r.finish);
    const p = go("detail");
    w.loading = !0;
    try {
      const h = await rt.api(`/tasks/${encodeURIComponent(a)}`, { signal: p.signal });
      if (h && p.current()) {
        const _ = Pt.get(a);
        w.title = _?.title ?? h.content ?? "", w.description = _?.description ?? h.description ?? "", w.priority = h.priority || 1;
        const I = ve(h.due?.datetime || h.due?.date || "");
        w.dueDate = I.date, w.dueTime = I.time;
        const A = ao(a, h.description || w.description), z = ve(A);
        w.startDate = z.date, w.startTime = z.time, w.labels = [...h.labels || []], w.url = h.url || "";
        try {
          const T = await rt.getComments(a, p.signal);
          if (T && p.current()) {
            const j = [], F = [];
            for (const O of T) {
              let D;
              if (O?.attachment?.file_url) {
                const R = O.attachment.file_name || "附件图片";
                j.push({ name: R, url: O.attachment.file_url }), D = { name: R, url: O.attachment.file_url };
              }
              F.push({
                id: O.id,
                content: O.content || "",
                postedAt: O.posted_at || "",
                attachment: D
              });
            }
            if (w.commentAttachments = j, w.comments = F, j.length > 0 && w.description) {
              let O = w.description, D = !1, R = 0;
              if (O = O.replace(
                /(!\[([^\]]*)\]\()https?:\/\/[^\s)]*cloudfront\.net[^\s)]*(\))/g,
                (C, x, G, J) => {
                  const mt = (G ? j.find((at) => at.name === G) : void 0) || j[R++];
                  return mt ? (D = !0, `${x}${mt.url}${J}`) : C;
                }
              ), D && !Pt.has(a)) {
                w.description = O;
                for (const C of wt.columns) {
                  const x = C.tasks.find((G) => String(G.id) === a);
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
      p.current() && (w.error = "任务详情读取失败，请重新打开重试。");
    } finally {
      p.current() && (w.loading = !1), p.finish();
    }
  },
  close() {
    de(), w.isOpen = !1, w.taskId = "";
  },
  async setStartDateAndTime(a, e) {
    if (!w.taskId) return;
    const s = jt(), r = a.trim(), p = r ? e.trim() : "";
    w.startDate = r, w.startTime = p, oe();
    const h = ss(r, p);
    ns(s.taskId, h), rt.invalidateWorkspaceSnapshots();
    for (const _ of wt.columns) {
      const I = _.tasks.find((A) => A.id === s.taskId);
      I && (I.startDate = h);
    }
  },
  async setDueDateAndTime(a, e) {
    if (!w.taskId) return;
    const s = jt(), r = a.trim(), p = r ? e.trim() : "";
    w.dueDate = r, w.dueTime = p, oe(), rt.invalidateWorkspaceSnapshots();
    const h = (ye.get(s.taskId) || 0) + 1;
    ye.set(s.taskId, h);
    const _ = vo.then(async () => {
      try {
        const I = await rt.updateTask(s.taskId, {
          due_string: r ? p ? `${r} ${p}` : r : "no date"
        });
        if (ye.get(s.taskId) !== h) return;
        const A = rt.mapTasks([I], (/* @__PURE__ */ new Date()).toLocaleDateString("en-CA"))[0];
        for (const z of wt.columns) {
          const T = z.tasks.findIndex((F) => F.id === s.taskId);
          if (T < 0) continue;
          const j = z.tasks[T];
          if (Object.assign(j, {
            dueDate: A.dueDate,
            dueText: A.dueText,
            dueString: A.dueString,
            isDueToday: A.isDueToday,
            isOverdue: A.isOverdue,
            isRecurring: A.isRecurring
          }), j._taskRaw && (j._taskRaw.due = I.due), wt.view === "today") {
            const F = A.isOverdue ? "overdue" : A.isDueToday ? "today" : "";
            F !== z.sectionId && (z.tasks.splice(T, 1), wt.columns.find((O) => O.sectionId === F)?.tasks.push(j));
          }
        }
        s.current() && (w.error = "");
      } catch {
        s.current() && ye.get(s.taskId) === h && (w.error = "时间保存未确认，请刷新核对；未自动重试。");
      }
    });
    vo = _.catch(() => {
    }), await _;
  },
  async saveTitleAndDesc(a, e, s = w.taskId) {
    const r = s === w.taskId ? jt() : { taskId: s, current: () => !1 };
    if (!r.taskId || !a.trim()) return;
    const p = a.trim(), h = e.trim(), _ = fo(s, p, h, "saving");
    r.current() && (w.title = p, w.description = h), ho(r.taskId, p, h), be++, w.saving = !0;
    const I = je.then(async () => {
      try {
        await rt.updateTask(r.taskId, {
          content: p,
          description: h
        }), Pt.get(s)?.revision === _ && Pt.delete(s), be === 1 && Pt.size === 0 && tt.dispatch("refresh");
      } catch (A) {
        const z = Pt.get(s);
        z?.revision === _ && (z.status = "failed", z.error = A instanceof Error ? A.message : "保存未确认");
      } finally {
        be--, w.saving = be > 0;
      }
    });
    je = I.catch(() => {
    }), await I;
  },
  async attachImageToTask(a) {
    const e = jt();
    if (await je, !e.current()) return;
    if (Pt.has(e.taskId)) throw new Error("请先保存标题和描述草稿，再添加图片。");
    const s = w.description || "";
    if (!e.taskId || w.saving) throw new Error("任务未选中或正在保存，请稍后重试。");
    w.saving = !0;
    try {
      const r = a.name || `截图_${Date.now()}.png`;
      let p = "";
      try {
        const h = await rt.uploadFile(a, r);
        h && h.file_url && (p = h.file_url);
      } catch (h) {
        if (console.warn("[Todoist Inspector] Cloud upload failed, falling back to local base64:", h), a.size <= 2.5 * 1024 * 1024)
          p = await Hs(a);
        else
          throw new Error(h?.message || "云端上传失败且文件超过2.5MB");
      }
      if (p) {
        const h = s ? `${s}

![${r}](${p})` : `![${r}](${p})`;
        await rt.updateTask(e.taskId, {
          description: h
        }), e.current() && (w.description = h);
        for (const _ of wt.columns) {
          const I = _.tasks.find((A) => String(A.id) === e.taskId);
          if (I) {
            I.description = h, I._taskRaw && (I._taskRaw.description = h);
            break;
          }
        }
        tt.dispatch("refresh");
      }
    } catch (r) {
      e.current() && (w.error = r.message || "上传图片失败"), typeof window < "u" && window.LogicWeaverNotifications?.fetch?.("Todoist", `添加图片失败: ${r.message}`);
    } finally {
      w.saving = !1;
    }
  },
  async setPriority(a) {
    if (!w.taskId) return;
    const e = jt();
    if (![1, 2, 3, 4].includes(a)) return;
    const s = w.priority;
    w.priority = a, oe(), rt.invalidateWorkspaceSnapshots();
    try {
      await rt.updateTask(e.taskId, { priority: a });
      for (const r of wt.columns) {
        const p = r.tasks.find((h) => h.id === e.taskId);
        p && (p.priority = a, p._taskRaw && (p._taskRaw.priority = a));
      }
    } catch {
      e.current() && (w.priority = s, w.error = "优先级保存未确认，请刷新核对；未自动重试。");
    }
  },
  async toggleLabel(a) {
    if (!w.taskId) return;
    const e = jt(), s = [...w.labels], p = s.includes(a) ? s.filter((h) => h !== a) : [...s, a];
    w.labels = p, oe(), rt.invalidateWorkspaceSnapshots();
    try {
      await rt.updateTask(e.taskId, { labels: p });
      for (const h of wt.columns) {
        const _ = h.tasks.find((I) => I.id === e.taskId);
        _ && (_.labels = p, _._taskRaw && (_._taskRaw.labels = p));
      }
    } catch {
      e.current() && (w.labels = s, w.error = "标签保存未确认，请刷新核对；未自动重试。");
    }
  },
  async createAndAttachLabel(a) {
    const e = jt();
    if (a = a.trim(), !(!e.taskId || !a))
      try {
        const s = await rt.getLabels();
        if (!e.current()) return;
        s.some((r) => r.name === a) || await rt.createLabel(a), e.current() && !w.labels.includes(a) && await this.toggleLabel(a);
      } catch {
        e.current() && (w.error = "标签创建未确认，请刷新标签库核对。");
      }
  },
  async addComment(a) {
    if (!w.taskId || !a.trim()) return;
    const e = jt();
    try {
      const s = await rt.addComment({
        task_id: e.taskId,
        content: a.trim()
      });
      s && e.current() && w.comments.push({
        id: s.id || `c_${Date.now()}`,
        content: s.content || a.trim(),
        postedAt: s.posted_at || (/* @__PURE__ */ new Date()).toISOString()
      });
    } catch (s) {
      e.current() && (w.error = "发送评论失败：" + (s?.message || ""));
    }
  },
  async setReminder(a) {
    const e = jt();
    if (e.taskId)
      try {
        await Bs(e.taskId, a, w.title), e.current() && (w.reminderTime = a, w.error = "");
      } catch (s) {
        e.current() && (w.error = s instanceof Error ? s.message : "提醒未保存，请重试。");
      }
  }
}, ct = Xo(Fs, [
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
function Lo(a, e, s) {
  let r = !1, p;
  const h = pt(
    () => [Y.dataRevision, a(), Y.pendingWrites],
    ([_, I, A], z) => {
      z && _ !== z[0] && (r = !0, e()), p && clearTimeout(p), !(!r || !I || A) && (p = setTimeout(() => {
        p = void 0, !(!a() || Y.pendingWrites) && (r = !1, s());
      }, 150));
    }
  );
  At(() => {
    h(), p && clearTimeout(p);
  });
}
const Ks = ["aria-label"], Ys = { class: "todoist-cal-head" }, qs = { class: "todoist-cal-title-row" }, Xs = { class: "todoist-cal-logo" }, Js = {
  id: "todoist-cal-month-badge",
  class: "todoist-cal-badge"
}, Qs = { class: "todoist-cal-head-actions" }, Zs = { class: "todoist-cal-nav" }, tn = { class: "todoist-cal-nav-group" }, en = ["title"], on = {
  id: "todoist-cal-month-label",
  class: "cal-nav-label"
}, sn = ["title"], nn = { class: "todoist-cal-nav-group" }, an = ["title"], rn = {
  id: "todoist-cal-year-label",
  class: "cal-nav-label"
}, ln = ["title"], dn = { class: "todoist-cal-weekdays" }, cn = {
  id: "todoist-cal-grid",
  class: "todoist-cal-grid",
  role: "grid"
}, un = ["data-date", "title", "onClick", "onContextmenu", "onDragover", "onDragleave", "onDrop"], pn = {
  key: 0,
  class: "todoist-cal-dot event",
  "aria-hidden": "true"
}, mn = { class: "todoist-cal-agenda" }, fn = { class: "todoist-cal-agenda-head" }, vn = { class: "todoist-cal-agenda-title" }, gn = {
  id: "todoist-cal-agenda-count",
  class: "agenda-count"
}, hn = {
  key: 0,
  class: "todoist-cal-empty",
  role: "alert"
}, bn = {
  key: 1,
  class: "todoist-cal-empty",
  role: "status"
}, yn = ["disabled"], kn = {
  id: "todoist-cal-todo-list",
  class: "todoist-cal-agenda-list todoist-cal-todos"
}, wn = {
  key: 0,
  class: "todoist-cal-empty"
}, Tn = {
  key: 1,
  class: "todoist-cal-empty"
}, Dn = ["onClick"], Cn = { class: "todoist-cal-todo-main" }, Sn = ["disabled", "title", "onClick"], _n = {
  key: 0,
  class: "check-icon"
}, xn = {
  key: 0,
  class: "todoist-cal-task-time"
}, $n = {
  key: 1,
  class: "todoist-cal-completed-tag"
}, In = ["title", "onClick"], Rn = ["src", "alt"], Ln = { class: "todoist-cal-thumb-tag" }, Pn = /* @__PURE__ */ Ht({
  __name: "TodoistCalendarSidebar",
  setup(a) {
    const e = ts;
    Lo(
      () => Y.active,
      () => dt.invalidateReads(),
      () => dt.loadTodosForDate(e.selectedDate, !0)
    ), At(() => dt.cancelReads()), pt(() => [Y.active, Y.pendingWrites], ([D, R], C) => {
      if (!D || R) {
        dt.cancelReads();
        return;
      }
      dt.loadTodosForDate(e.selectedDate, !!C?.[1]);
    }, { immediate: !0, flush: "sync" });
    function s(D) {
      dt.toggleTodoItem(D);
    }
    function r(D) {
      ct.openTask(D.id, D);
    }
    se(() => {
      Ns.syncSidebarToVue();
    });
    function p() {
      dt.dispatch("today");
    }
    function h() {
      dt.dispatch("prev-month");
    }
    function _() {
      dt.dispatch("next-month");
    }
    function I() {
      dt.dispatch("prev-year");
    }
    function A() {
      dt.dispatch("next-year");
    }
    function z(D) {
      dt.dispatch("select-date", D);
    }
    function T(D, R) {
      dt.dispatch("context-date", {
        date: D,
        clientX: R.clientX,
        clientY: R.clientY
      });
    }
    function j(D, R) {
      const C = Array.from(R.dataTransfer?.types || []);
      (C.includes("application/x-todoist-task-id") || C.includes("text/plain")) && (R.preventDefault(), R.dataTransfer && (R.dataTransfer.dropEffect = "copy"));
    }
    function F(D) {
    }
    function O(D, R) {
      const C = R.dataTransfer?.getData("application/x-todoist-task-id") || R.dataTransfer?.getData("text/plain");
      C && (R.preventDefault(), R.stopPropagation(), dt.dispatch("drop-task", { taskId: C, date: D }));
    }
    return (D, R) => (d(), m("aside", {
      id: "todoist-calendar-sidebar",
      class: Z(["todoist-calendar-sidebar", { collapsed: o(e).collapsed }]),
      "aria-label": o(b)("todoist.calendar.sidebarLabel")
    }, [
      t("div", Ys, [
        t("div", qs, [
          t("span", Xs, [
            R[1] || (R[1] = Wt("📅 ", -1)),
            t("strong", null, g(o(b)("todoist.calendar.title")), 1)
          ]),
          t("span", Js, g(o(e).badgeText), 1)
        ]),
        t("div", Qs, [
          t("button", {
            id: "todoist-cal-today-btn",
            class: "todoist-cal-today-btn",
            type: "button",
            onClick: p
          }, g(o(b)("todoist.calendar.today")), 1)
        ])
      ]),
      t("div", Zs, [
        t("div", tn, [
          t("button", {
            id: "todoist-cal-prev-month",
            type: "button",
            class: "cal-nav-btn",
            title: o(b)("todoist.calendar.prevMonth"),
            onClick: h
          }, "‹", 8, en),
          t("span", on, g(o(e).monthLabel), 1),
          t("button", {
            id: "todoist-cal-next-month",
            type: "button",
            class: "cal-nav-btn",
            title: o(b)("todoist.calendar.nextMonth"),
            onClick: _
          }, "›", 8, sn)
        ]),
        t("div", nn, [
          t("button", {
            id: "todoist-cal-prev-year",
            type: "button",
            class: "cal-nav-btn",
            title: o(b)("todoist.calendar.prevYear"),
            onClick: I
          }, "‹", 8, an),
          t("span", rn, g(o(e).yearLabel), 1),
          t("button", {
            id: "todoist-cal-next-year",
            type: "button",
            class: "cal-nav-btn",
            title: o(b)("todoist.calendar.nextYear"),
            onClick: A
          }, "›", 8, ln)
        ])
      ]),
      t("div", dn, [
        t("span", null, g(o(b)("todoist.calendar.weekdays.mon")), 1),
        t("span", null, g(o(b)("todoist.calendar.weekdays.tue")), 1),
        t("span", null, g(o(b)("todoist.calendar.weekdays.wed")), 1),
        t("span", null, g(o(b)("todoist.calendar.weekdays.thu")), 1),
        t("span", null, g(o(b)("todoist.calendar.weekdays.fri")), 1),
        t("span", null, g(o(b)("todoist.calendar.weekdays.sat")), 1),
        t("span", null, g(o(b)("todoist.calendar.weekdays.sun")), 1)
      ]),
      t("div", cn, [
        (d(!0), m(it, null, ut(o(e).cells, (C) => (d(), m("button", {
          key: C.date,
          type: "button",
          class: Z(["todoist-cal-cell", {
            outside: C.isOutside,
            today: C.isToday,
            selected: C.isSelected
          }]),
          "data-date": C.date,
          role: "gridcell",
          title: C.title,
          onClick: (x) => z(C.date),
          onContextmenu: X((x) => T(C.date, x), ["prevent"]),
          onDragover: (x) => j(C.date, x),
          onDragleave: (x) => (C.date, void 0),
          onDrop: (x) => O(C.date, x)
        }, [
          t("span", null, g(C.dayNumber), 1),
          C.hasDot ? (d(), m("span", pn)) : $("", !0)
        ], 42, un))), 128))
      ]),
      t("div", mn, [
        t("div", fn, [
          t("strong", vn, g(o(e).agendaTitle), 1),
          t("span", gn, g(o(b)("todoist.calendar.itemCount", { count: o(e).todoItems.length })), 1)
        ]),
        o(e).writeError ? (d(), m("p", hn, g(o(e).writeError), 1)) : $("", !0),
        o(e).emptyText ? (d(), m("div", bn, [
          Wt(g(o(e).emptyText) + " ", 1),
          t("button", {
            type: "button",
            class: "todoist-cal-retry",
            disabled: o(e).todoLoading || o(Y).pendingWrites > 0,
            onClick: R[0] || (R[0] = (C) => o(dt).loadTodosForDate(o(e).selectedDate, !0))
          }, g(o(b)("todoist.calendar.retryLoad")), 9, yn)
        ])) : $("", !0),
        t("div", kn, [
          o(e).todoLoading && !o(e).todoItems.length ? (d(), m("div", wn, g(o(b)("todoist.calendar.loading")), 1)) : o(e).todoItems.length === 0 && !o(e).emptyText ? (d(), m("div", Tn, g(o(b)("todoist.calendar.emptyDay")), 1)) : (d(!0), m(it, { key: 2 }, ut(o(e).todoItems, (C) => (d(), m("div", {
            key: C.id,
            class: Z(["todoist-cal-todo-card", { completed: C.completed }]),
            onClick: (x) => r(C)
          }, [
            t("div", Cn, [
              t("button", {
                type: "button",
                class: Z(["todoist-cal-check", { checked: C.completed }]),
                disabled: o(Y).pendingWrites > 0,
                title: C.completed ? o(b)("todoist.calendar.clickToReopen") : o(b)("todoist.calendar.clickToComplete"),
                onClick: X((x) => s(C), ["stop"])
              }, [
                C.completed ? (d(), m("span", _n, "✓")) : $("", !0)
              ], 10, Sn),
              t("span", {
                class: Z(["todoist-cal-todo-title", { strike: C.completed }])
              }, g(C.content), 3),
              C.time ? (d(), m("small", xn, g(C.time), 1)) : $("", !0),
              C.completed ? (d(), m("span", $n, g(o(b)("todoist.calendar.completedTag")), 1)) : $("", !0)
            ]),
            C.thumbUrl ? (d(), m("div", {
              key: 0,
              class: "todoist-cal-thumb-box",
              title: o(b)("todoist.calendar.viewPhoto"),
              onClick: X((x) => o(Ye).open(C.thumbUrl, C.content), ["stop"])
            }, [
              t("img", {
                src: C.thumbUrl,
                class: "todoist-cal-thumb-img",
                alt: o(b)("todoist.calendar.taskPhoto"),
                loading: "lazy"
              }, null, 8, Rn),
              t("span", Ln, g(o(b)("todoist.calendar.photoTag")), 1)
            ], 8, In)) : $("", !0)
          ], 10, Dn))), 128))
        ])
      ])
    ], 10, Ks));
  }
}), On = /* @__PURE__ */ ie(Pn, [["__scopeId", "data-v-6c1a5887"]]);
function En(a) {
  const e = a.state, s = W(null), r = W(null), p = W(null), h = W(!1), _ = yo(null), I = W(), A = /* @__PURE__ */ new Map();
  function z(v) {
    A.clear();
    const V = v.closest(".todoist-board");
    if (V)
      for (const c of V.querySelectorAll(".todoist-board-list")) {
        const ot = e.columns[Number(c.dataset.groupIndex)];
        if (!ot) continue;
        const K = c.__todoistSlots;
        if (!K) continue;
        const N = K(), q = N.filter((ft) => ft.id !== x?.id);
        A.set(ot, { list: c, rows: q, read: K, snapshot: N });
      }
  }
  let T = 0, j;
  function F(v, V) {
    j = { clientY: v.clientY, col: V }, !T && (T = requestAnimationFrame(() => {
      T = 0;
      const c = j;
      j = void 0, c && O(c, c.col);
    }));
  }
  function O(v, V) {
    if (!x || e.movingTaskId) return;
    const c = A.get(V);
    if (!c) return;
    const ot = c.read();
    ot !== c.snapshot && (c.snapshot = ot, c.rows = ot.filter((nt) => nt.id !== x?.id));
    const K = v.clientY - c.list.getBoundingClientRect().top + c.list.scrollTop;
    let N = 0, q = c.rows.length;
    for (; N < q; ) {
      const nt = N + q >>> 1;
      K < c.rows[nt].middle ? q = nt : N = nt + 1;
    }
    let ft = N;
    if (r.value === e.columns.indexOf(V)) {
      const nt = I.value ? c.rows.findIndex((vt) => vt.id === I.value) : c.rows.length;
      nt >= 0 && ft > nt && K < c.rows[nt].middle + 10 && (ft = nt), nt > 0 && ft < nt && K > c.rows[nt - 1].middle - 10 && (ft = nt);
    }
    const Ct = c.rows[ft]?.id;
    C(V, Ct), r.value === e.columns.indexOf(V) && (p.value = Ct || c.rows[c.rows.length - 1]?.id || null, h.value = !Ct);
  }
  function D(v) {
    return v === _.value;
  }
  function R(v, V) {
    if (V !== r.value || !_.value) return v.tasks;
    const c = [...v.tasks], ot = I.value ? c.findIndex((K) => K.id === I.value) : -1;
    return c.splice(ot < 0 ? c.length : ot, 0, _.value), c;
  }
  function C(v, V) {
    if (!x || !G) return;
    if (e.view === "today" && v.sectionId === "overdue" && G.sectionId !== "overdue") {
      r.value = null;
      return;
    }
    const c = V ? v.tasks.find((N) => N.id === V) : void 0, ot = v === G ? String(x._taskRaw?.parent_id || "") : "";
    if (c && e.view !== "today" && String(c._taskRaw?.parent_id || "") !== ot) {
      r.value = null;
      return;
    }
    const K = e.columns.indexOf(v);
    K < 0 || (I.value = V, r.value = K);
  }
  let x = null, G = null;
  function J(v, V, c, ot) {
    if (!a.isActive() || e.loading || e.movingTaskId || e.moveNeedsRefresh || V.completed || V.id.startsWith("optimistic-") || a.editingTaskId() === V.id) {
      v.preventDefault();
      return;
    }
    if (v.stopPropagation(), a.closePopovers(), s.value = V.id, x = V, G = c, _.value = { ...V }, z(v.currentTarget), v.dataTransfer) {
      const K = a.allowResourceDrag?.() ? cs(V) : null;
      v.dataTransfer.effectAllowed = K ? "copyMove" : "move";
      const N = v.currentTarget, q = N.getBoundingClientRect();
      v.dataTransfer.setDragImage(
        N,
        Math.max(0, Math.min(q.width, v.clientX - q.left)),
        Math.max(0, Math.min(q.height, v.clientY - q.top))
      ), v.dataTransfer.clearData(), v.dataTransfer.setData("application/x-todoist-task-id", V.id), v.dataTransfer.setData("application/x-logicweaver-todoist-task", V.id), v.dataTransfer.setData("application/x-todoist-task", JSON.stringify({ taskId: V.id, sectionId: c.sectionId })), K && v.dataTransfer.setData(us, JSON.stringify(K));
    }
  }
  function H() {
    cancelAnimationFrame(T), T = 0, j = void 0, s.value = null, r.value = null, p.value = null, h.value = !1, x = null, G = null, _.value = null, I.value = void 0, A.clear();
  }
  function mt(v, V) {
    !x || e.movingTaskId || (v.preventDefault(), v.stopPropagation(), v.dataTransfer && (v.dataTransfer.dropEffect = "move"), F(v, e.columns[V]));
  }
  function at(v, V) {
    v.currentTarget?.contains(v.relatedTarget);
  }
  function B(v, V, c, ot) {
    v.dataTransfer && (v.dataTransfer.dropEffect = "move"), F(v, c);
  }
  async function P(v, V) {
    j && j.col === v && (O(j, j.col), V = I.value);
    const c = x, ot = G;
    H(), !(!c || !ot || !a.isActive() || e.movingTaskId) && (e.view === "today" ? v.sectionId === "today" && ot.sectionId !== "today" ? await a.moveTask(c.id, { dueDate: (/* @__PURE__ */ new Date()).toLocaleDateString("en-CA") }, V) : await a.moveTask(c.id, { sectionId: v.sectionId }, V) : await a.moveTask(c.id, {
      projectId: v.projectId,
      sectionId: v.sectionId
    }, V));
  }
  async function lt(v, V, c, ot) {
    v.preventDefault();
    const K = v.dataTransfer?.getData("application/x-todoist-label") || (v.dataTransfer?.getData("text/plain")?.startsWith("label:") ? v.dataTransfer.getData("text/plain").slice(6) : "");
    if (K) {
      a.dropLabel(V, K);
      return;
    }
    if (r.value === e.columns.indexOf(c)) {
      await P(c, I.value);
      return;
    }
    const N = v.currentTarget.getBoundingClientRect(), q = v.clientY >= N.top + N.height / 2, ft = c.tasks.filter((vt) => vt.id !== x?.id), Ct = ft.findIndex((vt) => vt.id === V.id), nt = V.id === x?.id ? V.id : q ? ft[Ct + 1]?.id : V.id;
    await P(c, nt);
  }
  async function Tt(v, V) {
    v.preventDefault(), v.stopPropagation(), await P(V, r.value === e.columns.indexOf(V) ? I.value : void 0);
  }
  return pt(() => [e.view, e.activeProjectId], () => H()), pt(() => e.columns, (v) => {
    G && !v.includes(G) && H();
  }), pt(a.isActive, (v) => {
    v || H();
  }, { immediate: !0, flush: "sync" }), At(H), {
    draggingTaskId: s,
    dragOverColIndex: r,
    dragOverTaskId: p,
    dragAfterTask: h,
    isDragPreview: D,
    previewTasks: R,
    onTaskDragStart: J,
    onTaskDragEnd: H,
    onColDragOver: mt,
    onColDragLeave: at,
    onTaskDragOver: B,
    onTaskDrop: lt,
    onColDrop: Tt
  };
}
function Po(a) {
  return Jo(a, { allowCtrlOrMeta: !0 });
}
function Ke(a) {
  return ze(a);
}
const An = ["data-row-key"], Mn = /* @__PURE__ */ Ht({
  __name: "TodoistVirtualList",
  props: {
    tasks: {},
    pinnedId: {},
    hiddenId: {},
    isPreview: { type: Function }
  },
  setup(a) {
    const e = a, s = W(null), r = /* @__PURE__ */ new Map(), p = W(0), h = yo({ top: 0, height: 600 }), _ = (C) => e.isPreview(C) ? `preview:${C.id}` : C.id, I = et(() => {
      p.value;
      const C = [0];
      for (const x of e.tasks) {
        const G = x.id === e.hiddenId && !e.isPreview(x) ? 0 : r.get(_(x)) || r.get(x.id) || 110;
        C.push(C[C.length - 1] + G);
      }
      return C;
    }), A = et(() => {
      p.value;
      let C = 0;
      return e.tasks.filter((x) => !e.isPreview(x)).map((x) => {
        const G = r.get(x.id) || 110, J = { id: x.id, middle: C + G / 2 };
        return C += G, J;
      });
    });
    function z(C) {
      const x = I.value;
      let G = 0, J = e.tasks.length;
      for (; G < J; ) {
        const H = G + J >>> 1;
        x[H + 1] < C ? G = H + 1 : J = H;
      }
      return G;
    }
    const T = et(() => {
      const C = Math.max(0, z(h.value.top) - 5), x = Math.min(e.tasks.length, z(h.value.top + h.value.height) + 6), G = /* @__PURE__ */ new Set();
      for (let J = C; J < x; J++) G.add(J);
      if (e.pinnedId) {
        const J = e.tasks.findIndex((H) => H.id === e.pinnedId && !e.isPreview(H));
        J >= 0 && G.add(J);
      }
      return [...G].sort((J, H) => J - H).map((J) => ({ task: e.tasks[J], index: J, top: I.value[J] }));
    });
    let j = 0;
    function F() {
      j || (j = requestAnimationFrame(() => {
        j = 0, s.value && (h.value = { top: s.value.scrollTop, height: s.value.clientHeight });
      }));
    }
    let O;
    const D = /* @__PURE__ */ new Map();
    function R(C, x) {
      const G = D.get(x);
      G !== C && (G && O?.unobserve(G), C instanceof HTMLElement ? (D.set(x, C), O?.observe(C)) : D.delete(x));
    }
    return pt(() => e.tasks, () => {
      const C = new Set(e.tasks.map(_));
      for (const x of r.keys()) C.has(x) || r.delete(x);
      Rt(F);
    }), se(() => {
      O = new ResizeObserver((C) => {
        let x = !1;
        const G = z(s.value?.scrollTop || 0), J = I.value[G] || 0;
        for (const H of C) {
          const mt = H.target;
          if (mt === s.value) {
            F();
            continue;
          }
          const at = mt.dataset.rowKey, B = H.borderBoxSize?.[0]?.blockSize || H.contentRect.height;
          at && B > 0 && Math.abs((r.get(at) || 0) - B) > 0.5 && (r.set(at, B), x = !0);
        }
        if (x) {
          p.value++;
          const H = (I.value[G] || 0) - J;
          s.value && H && !e.pinnedId && (s.value.scrollTop += H), F();
        }
      }), s.value && (O.observe(s.value), s.value.__todoistSlots = () => A.value);
      for (const C of D.values()) O.observe(C);
      F();
    }), At(() => {
      O?.disconnect(), cancelAnimationFrame(j), s.value && delete s.value.__todoistSlots, D.clear(), r.clear();
    }), (C, x) => (d(), m("div", {
      ref_key: "root",
      ref: s,
      onScrollPassive: F
    }, [
      a.tasks.length ? (d(), m("div", {
        key: 1,
        class: "virtual-task-canvas",
        style: bt({ height: `${I.value[I.value.length - 1]}px` })
      }, [
        (d(!0), m(it, null, ut(T.value, (G) => (d(), m("div", {
          key: _(G.task),
          ref_for: !0,
          ref: (J) => R(J, _(G.task)),
          "data-row-key": _(G.task),
          class: "virtual-task-row",
          style: bt({ transform: `translateY(${G.top}px)` })
        }, [
          We(C.$slots, "default", {
            task: G.task,
            index: G.index
          }, void 0, !0)
        ], 12, An))), 128))
      ], 4)) : We(C.$slots, "empty", {}, void 0, !0, 0)
    ], 544));
  }
}), jn = /* @__PURE__ */ ie(Mn, [["__scopeId", "data-v-b7076778"]]), Wn = {
  key: 0,
  class: "todoist-move-status error",
  role: "alert"
}, Vn = {
  key: 1,
  class: "todoist-move-status error",
  role: "status"
}, Nn = {
  key: 2,
  class: "todoist-empty"
}, zn = {
  key: 3,
  class: "todoist-empty"
}, Un = {
  key: 4,
  class: "todoist-projects-empty-state"
}, Bn = {
  key: 0,
  class: "todoist-projects-toolbar"
}, Gn = { class: "todoist-projects-toolbar-inner" }, Hn = { class: "todoist-project-tabs-scroll" }, Fn = ["onClick"], Kn = { class: "todoist-project-tab-name" }, Yn = {
  key: 0,
  class: "todoist-project-actions-group"
}, qn = ["title"], Xn = { class: "action-text" }, Jn = ["title"], Qn = { class: "action-text" }, Zn = { class: "todoist-board" }, ti = ["data-section-id", "data-title", "data-column-index"], ei = { class: "todoist-board-column-head" }, oi = ["title", "onClick"], si = ["onClick"], ni = ["onSubmit"], ii = ["onKeydown"], ai = { class: "date-hint-left" }, ri = { class: "date-hint-badge" }, li = { class: "date-hint-sub" }, di = {
  key: 0,
  class: "date-hint-preview"
}, ci = {
  key: 1,
  class: "date-hint-preview ignored-text"
}, ui = {
  key: 1,
  class: "todoist-composer-images"
}, pi = ["src"], mi = { class: "todoist-composer-img-name" }, fi = {
  key: 0,
  class: "todoist-composer-img-status"
}, vi = ["onClick"], gi = { class: "todoist-inline-actions" }, hi = ["disabled"], bi = ["disabled"], yi = {
  key: 0,
  class: "todoist-column-empty"
}, ki = ["data-task-id", "aria-hidden", "tabindex", "title", "draggable", "onDragstart", "onDragover", "onDrop", "onDblclick", "onClick", "onContextmenu"], wi = ["disabled", "title", "aria-label", "onClick"], Ti = { class: "todoist-board-task-main" }, Di = {
  key: 0,
  class: "todoist-position-pending",
  role: "status"
}, Ci = {
  key: 1,
  class: "todoist-card-repo-strip"
}, Si = ["title", "onClick"], _i = { class: "repo-badge-name" }, xi = {
  key: 2,
  class: "todoist-card-repo-strip bili-strip"
}, $i = ["title", "onClick"], Ii = { class: "repo-badge-name" }, Ri = {
  key: 3,
  class: "todoist-card-repo-strip web-strip"
}, Li = ["title", "onClick"], Pi = { class: "repo-badge-name" }, Oi = ["onKeydown", "onBlur"], Ei = {
  key: 5,
  class: "todoist-board-task-title todoist-task-content"
}, Ai = {
  key: 6,
  class: "todoist-board-task-description"
}, Mi = {
  key: 7,
  class: "todoist-board-task-meta"
}, ji = ["title"], Wi = ["title"], Vi = ["title"], Ni = ["title"], zi = {
  key: 4,
  class: "todoist-board-extra"
}, Ui = ["onClick"], Bi = ["src"], Gi = {
  key: 0,
  class: "todoist-board-add-column"
}, Hi = {
  key: 1,
  class: "todoist-add-section-form"
}, Fi = { class: "todoist-add-section-actions" }, Ki = { class: "section-menu-text" }, Yi = {
  key: 0,
  class: "todoist-section-menu-move-row"
}, qi = ["disabled"], Xi = ["disabled"], Ji = {
  key: 1,
  class: "todoist-section-menu-divider"
}, Qi = { class: "section-menu-text" }, Zi = { class: "todoist-task-menu-header" }, ta = { class: "todoist-task-menu-title" }, ea = { class: "todoist-menu-text" }, oa = { class: "todoist-menu-badge" }, sa = {
  key: 0,
  class: "todoist-labels-panel"
}, na = { class: "todoist-labels-quick-input" }, ia = ["placeholder"], aa = { class: "todoist-labels-chip-grid" }, ra = ["onClick"], la = {
  key: 0,
  class: "chip-check"
}, da = { class: "todoist-menu-text" }, ca = {
  key: 1,
  class: "todoist-recur-panel"
}, ua = { class: "todoist-recur-grid" }, pa = ["onClick"], ma = { class: "todoist-recur-custom-row" }, fa = { class: "todoist-menu-text" }, va = {
  class: "todoist-menu-badge",
  style: { display: "inline-flex", "align-items": "center", gap: "5px" }
}, ga = {
  key: 0,
  class: "todoist-color-dot none",
  style: { width: "10px", height: "10px", display: "inline-flex", "align-items": "center", "justify-content": "center", "line-height": "1", "font-size": "8px" }
}, ha = {
  key: 2,
  class: "todoist-color-panel"
}, ba = { class: "todoist-color-grid" }, ya = ["title", "onClick"], ka = { class: "todoist-color-name" }, wa = { class: "todoist-menu-text" }, Ta = ["disabled", "onClick"], Da = { class: "todoist-project-flyout-name" }, Ca = {
  key: 0,
  class: "todoist-menu-badge"
}, Sa = { class: "todoist-menu-text" }, _a = { class: "todoist-dialog-title" }, xa = ["title"], $a = { class: "todoist-dialog-body" }, Ia = {
  key: 0,
  class: "todoist-dialog-desc"
}, Ra = ["placeholder", "onKeydown"], La = { class: "todoist-dialog-foot" }, Pa = { class: "todoist-dialog-icon" }, Oa = { class: "todoist-dialog-title" }, Ea = ["title"], Aa = { class: "todoist-dialog-body" }, Ma = {
  key: 0,
  class: "todoist-dialog-danger-banner"
}, ja = { class: "todoist-dialog-danger-text" }, Wa = { class: "todoist-dialog-msg" }, Va = { class: "todoist-dialog-foot" }, Na = /* @__PURE__ */ Ht({
  __name: "TodoistTaskList",
  props: {
    embedded: { type: Boolean, default: !1 }
  },
  setup(a) {
    const e = W(0);
    function s() {
      e.value++;
    }
    se(() => {
      window.addEventListener("storage", s), window.addEventListener("todoist-repository-links-changed", s), window.addEventListener("todoist-bili-links-changed", s), window.addEventListener("todoist-web-links-changed", s);
    }), At(() => {
      window.removeEventListener("storage", s), window.removeEventListener("todoist-repository-links-changed", s), window.removeEventListener("todoist-bili-links-changed", s), window.removeEventListener("todoist-web-links-changed", s);
    });
    function r(i, n) {
      return e.value, To(i, n);
    }
    function p(i, n, l) {
      return e.value, ms(i, n, l);
    }
    function h(i, n, l) {
      return e.value, fs(i, n, l);
    }
    function _(i) {
      i && window.open(i, "_blank", "noopener,noreferrer");
    }
    function I(i) {
      vs.openVideo({
        bvid: i.bvid,
        aid: i.aid ? String(i.aid) : void 0,
        title: i.title,
        author: i.author,
        cover: i.cover,
        url: i.url
      });
    }
    function A(i) {
      Do.open(i);
    }
    const z = a, T = wt, j = W(""), F = W(null), O = W(""), D = W(!1), R = et(() => O.value ? is(O.value) : null), C = et(() => {
      const i = Array.from((R.value?.cleanTitle || "").replace(/\s+/g, " ").trim());
      return i.length > 40 ? `${i.slice(0, 40).join("")}…` : i.join("");
    }), x = W([]);
    function G(i) {
      const n = i.clipboardData?.items;
      if (n)
        for (let l = 0; l < n.length; l++) {
          const M = n[l];
          if (M.type.indexOf("image") !== -1) {
            i.preventDefault();
            const u = M.getAsFile();
            if (!u) continue;
            const st = URL.createObjectURL(u), U = (/* @__PURE__ */ new Date()).toLocaleTimeString("zh-CN", { hour12: !1 }).replace(/:/g, ""), Dt = {
              file: u,
              previewUrl: st,
              name: `截图_${U}.png`,
              uploading: !1
            };
            x.value.push(Dt);
          }
        }
    }
    function J(i) {
      const n = x.value.splice(i, 1)[0];
      if (n && n.previewUrl)
        try {
          URL.revokeObjectURL(n.previewUrl);
        } catch {
        }
    }
    const H = W(null), mt = W(""), at = W(null), B = Gt({
      isOpen: !1,
      x: 0,
      y: 0,
      col: null,
      canMoveLeft: !1,
      canMoveRight: !1
    }), P = Gt({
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
    }), lt = W(null), Tt = W(null), v = Gt({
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
    }), V = W(null), c = Gt({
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
    }), ot = W(null), K = W(null), N = [
      { id: "none", name: "无颜色", hex: "" },
      { id: "purple", name: "紫罗兰", hex: "#8b5cf6" },
      { id: "blue", name: "天青蓝", hex: "#3b82f6" },
      { id: "emerald", name: "翡翠绿", hex: "#10b981" },
      { id: "amber", name: "琥珀橙", hex: "#f59e0b" },
      { id: "rose", name: "珊瑚红", hex: "#f43f5e" },
      { id: "cyan", name: "薄荷青", hex: "#06b6d4" },
      { id: "pink", name: "蔷薇粉", hex: "#ec4899" },
      { id: "slate", name: "石墨灰", hex: "#64748b" }
    ], q = [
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
    ], ft = et(() => String(c.task?._taskRaw?.project_id || c.col?.projectId || "")), Ct = et(() => T.view !== "projects" ? null : T.projects.find((i) => String(i.id) === String(T.activeProjectId)) || T.projects[0] || null), nt = et(() => {
      const i = new Set(T.availableLabels || []);
      return c.task?.labels && c.task.labels.forEach((n) => i.add(n)), Array.from(i);
    }), vt = et(() => {
      const i = c.task?.customColorHex;
      return i && N.find((l) => l.hex.toLowerCase() === i.toLowerCase()) || N[0];
    });
    function Vt(i, n) {
      return i.sectionId || i.title || String(n);
    }
    function Nt() {
      return `${T.view === "inbox" ? "拖动卡片实时调整顺序，或移动到其他版块" : "拖动卡片实时调整当前分组内顺序"}；按住Alt可使用原生外部拖动；双击改标题，右键打开详情`;
    }
    function Qt(i) {
      return i.startDate || i.dueText || i.labels && i.labels.length > 0 || i.timedDeadlineText || i.extraCountText;
    }
    function yt() {
      B.isOpen = !1, c.isOpen = !1, c.activeSubpanel = null;
    }
    const {
      draggingTaskId: $t,
      dragOverColIndex: zt,
      dragOverTaskId: Ft,
      dragAfterTask: Zt,
      isDragPreview: kt,
      previewTasks: E,
      onTaskDragStart: f,
      onTaskDragEnd: y,
      onColDragOver: Q,
      onColDragLeave: It,
      onTaskDragOver: Mt,
      onTaskDrop: ke,
      onColDrop: we
    } = En({
      state: T,
      allowResourceDrag: () => z.embedded,
      isActive: () => Y.active,
      editingTaskId: () => H.value,
      closePopovers: yt,
      moveTask: (i, n, l) => tt.moveTask(i, n, l),
      dropLabel: (i, n) => {
        i.labels || (i.labels = []), i.labels.includes(n) || (i.labels.push(n), rt.getToken() && rt.updateTask(i.id, { labels: i.labels }));
      }
    });
    function Te(i, n) {
      tt.dispatch("toggle-task", { task: i, group: n });
    }
    function De(i, n) {
      if (i.completed) return;
      const l = n.target;
      l && l.closest("button,input,textarea,select,a") || Ce(i);
    }
    function Ce(i) {
      T.movingTaskId !== i.id && (H.value = i.id, mt.value = i.content, Rt(() => {
        at.value && (at.value.focus(), at.value.select());
      }));
    }
    function Kt(i, n) {
      if (H.value !== i.id) return;
      const l = mt.value.trim();
      H.value = null, n && l && l !== i.content && (i.content = l, tt.dispatch("update-task-title", {
        taskId: i.id,
        content: l,
        task: i,
        newContent: l
      }));
    }
    function Yt(i, n) {
      Ke(i) || (i.key === "Enter" ? i.shiftKey || (i.preventDefault(), Kt(n, !0)) : i.key === "Escape" && (i.preventDefault(), i.stopPropagation(), Kt(n, !1)));
    }
    function Se(i, n) {
      n.target?.closest(".todoist-board-check, .todoist-task-actions, textarea, input, button") || ct.openTask(i.id, i);
    }
    function ae(i, n, l) {
      const M = l.currentTarget;
      F.value = Vt(i, n), O.value = "", D.value = !1, Rt(() => {
        M.nextElementSibling?.querySelector("textarea")?.focus();
      });
    }
    function pe() {
      k.value || S();
    }
    function S() {
      F.value = null, O.value = "", D.value = !1;
      for (const i of x.value)
        try {
          URL.revokeObjectURL(i.previewUrl);
        } catch {
        }
      x.value = [];
    }
    const k = W(!1), L = /* @__PURE__ */ new WeakMap();
    function gt(i) {
      const n = i.description || i._taskRaw?.description || "", l = L.get(i);
      if (l && l.source === n) return l;
      const M = n.match(/!\[.*?\]\(((?:https?:\/\/|data:image\/)[^\s\)]+)\)/)?.[1] || null, u = {
        source: n,
        thumb: M,
        text: n.replace(/!\[.*?\]\((?:https?:\/\/|data:image\/)[^\s\)]+\)/g, "").trim()
      };
      return L.set(i, u), u;
    }
    function St(i) {
      return gt(i).text;
    }
    function ht(i) {
      return gt(i).thumb;
    }
    function te(i, n) {
      i && Ye.open(i, n?.content || "任务照片");
    }
    async function qe(i) {
      if (!Y.active || k.value) return;
      const n = [...x.value];
      let M = O.value.trim() || n[0]?.name || "";
      if (!M) return;
      let u, st, U;
      if (R.value && !D.value) {
        const Lt = R.value;
        M = Lt.cleanTitle || M, u = Lt.date, st = Lt.label + (Lt.time ? ` ${Lt.time}` : ""), U = Lt.time ? `${Lt.date} ${Lt.time}` : Lt.date;
      }
      const Dt = F.value, Ut = O.value, _t = T.view, Ie = i.projectId || _t === "projects" && T.activeProjectId || void 0, Re = i.sectionId !== void 0 ? i.sectionId : void 0;
      k.value = !0;
      try {
        await ko(async () => {
          for (const xt of n)
            if (!xt.uploadedUrl) {
              xt.uploading = !0;
              try {
                const Le = await rt.uploadFile(xt.file, xt.name);
                xt.uploadedUrl = Le.file_url;
              } finally {
                xt.uploading = !1;
              }
            }
          await tt.dispatch("add-task-submit", {
            content: M,
            view: _t,
            group: i,
            projectId: Ie,
            sectionId: Re,
            dueDate: u,
            dueText: st,
            dueString: U,
            attachments: n.map((xt) => ({ file_url: xt.uploadedUrl, file_name: xt.name, file_type: xt.file.type || "image/png" }))
          }) && Dt === F.value && Ut === O.value && n.length === x.value.length && n.every((xt, Le) => xt === x.value[Le]) && S();
        });
      } catch {
        T.emptyText = "提交未确认；保留草稿，没有自动重试。请核对后再操作。";
      } finally {
        k.value = !1;
      }
    }
    function Oo(i, n) {
      Ke(i) || (Po(i) ? (i.preventDefault(), qe(n)) : i.key === "Escape" && (i.preventDefault(), pe()));
    }
    function Xe() {
      const i = j.value.trim();
      if (!i) return;
      const l = T.columns.find((M) => M.projectId)?.projectId || T.activeProjectId || void 0;
      tt.dispatch("add-section-submit", { name: i, projectId: l }), _e();
    }
    function _e() {
      T.addingSection = !1, j.value = "";
    }
    function Eo(i, n, l) {
      if (B.isOpen && B.col === i) {
        B.isOpen = !1;
        return;
      }
      c.isOpen = !1;
      const u = l.currentTarget.getBoundingClientRect(), U = Math.max(8, Math.min(window.innerWidth - 175 - 8, u.left)), Dt = Math.max(8, Math.min(window.innerHeight - 220, u.bottom + 4));
      B.col = i, B.x = U, B.y = Dt, B.canMoveLeft = n > 0 && !!T.columns[n - 1]?.sectionId, B.canMoveRight = n < T.columns.length - 1 && !!T.columns[n + 1]?.sectionId, B.isOpen = !0;
    }
    function Je(i, n) {
      B.isOpen = !1, tt.dispatch("move-section", { sectionId: i.sectionId, direction: n });
    }
    function Qe(i, n, l) {
      if (T.movingTaskId === i.id || i.completed) return;
      B.isOpen = !1;
      const M = 236, u = 340, st = Math.max(8, Math.min(window.innerWidth - M - 8, l.clientX)), U = Math.max(8, Math.min(window.innerHeight - u - 8, l.clientY));
      if (c.task = i, c.col = n, c.x = st, c.y = U, c.activeSubpanel = null, c.descText = i.description || "", c.isSavingDesc = !1, c.newLabelText = "", c.customRecurText = "", i.dueDate) {
        const _t = /* @__PURE__ */ new Date(`${i.dueDate.slice(0, 10)}T00:00:00`);
        Number.isFinite(_t.getTime()) && (c.calYear = _t.getFullYear(), c.calMonth = _t.getMonth());
      } else {
        const _t = /* @__PURE__ */ new Date();
        c.calYear = _t.getFullYear(), c.calMonth = _t.getMonth();
      }
      const Dt = 252, Ut = st + M + Dt > window.innerWidth - 8;
      c.flyoutOpenLeft = Ut, c.flyoutStyle = {
        left: Ut ? `${-Dt - 6}px` : `${M + 6}px`,
        top: "0px"
      }, c.isOpen = !0;
    }
    function me(i) {
      c.activeSubpanel === i ? c.activeSubpanel = null : (c.activeSubpanel = i, i === "desc" ? Rt(() => {
        ot.value?.focus(), ot.value?.select();
      }) : i === "labels" && Rt(() => {
        K.value?.focus();
      }));
    }
    function Ze(i) {
      return !!c.task?.labels?.includes(i);
    }
    function Ao(i) {
      if (!c.task) return;
      const n = c.task.id, l = [...c.task.labels || []], M = l.includes(i) ? l.filter((u) => u !== i) : [...l, i];
      c.task.labels = M, tt.dispatch("update-task-labels", { taskId: n, labels: M });
    }
    function to() {
      if (!c.task) return;
      const i = c.newLabelText.trim();
      if (!i) return;
      c.newLabelText = "";
      const n = c.task.id, l = [...c.task.labels || []];
      l.includes(i) || (l.push(i), c.task.labels = l, tt.dispatch("update-task-labels", { taskId: n, labels: l })), yt();
    }
    function Mo(i) {
      return String(c.task?.dueString || "").toLowerCase().includes(i.toLowerCase());
    }
    function jo(i, n) {
      if (!c.task) return;
      const l = c.task.id;
      tt.dispatch("update-task-recurring", { taskId: l, rule: i, label: n }), yt();
    }
    function eo() {
      if (!c.task) return;
      const i = c.customRecurText.trim();
      if (!i) return;
      const n = c.task.id;
      tt.dispatch("update-task-recurring", { taskId: n, rule: i, label: i }), yt();
    }
    function Wo() {
      if (!c.task) return;
      const i = c.task.id;
      tt.dispatch("clear-task-recurring", { taskId: i }), yt();
    }
    function Vo(i) {
      if (!c.task) return;
      const n = c.task.id, l = N.find((M) => M.id === i);
      c.task.customColorHex = l?.hex || "", tt.dispatch("update-task-color", { taskId: n, colorId: i }), yt();
    }
    function No(i) {
      if (!c.task) return;
      const n = c.task.id;
      tt.dispatch("move-task-to-project", {
        taskId: n,
        targetProjectId: i.id,
        targetProjectName: i.name
      }), yt();
    }
    function zo() {
      if (!c.task) return;
      const i = c.task, n = { x: c.x, y: c.y };
      yt();
      const l = ee(n, 380, 220);
      v.x = l.x, v.y = l.y, i.isRecurring ? (v.title = "删除重复任务确认", v.icon = "⚠️", v.danger = !0, v.alertText = "此任务使用 Todoist 原生重复规则。删除后将移除此任务，之后不再按该规则重复，无法撤销。", v.message = `任务内容：${i.content}
循环规则：${i.dueString || "循环任务"}`, v.confirmText = "删除重复任务", v.actionType = "delete-task", v.payload = { taskId: i.id, isRecurring: !0 }, v.isOpen = !0) : (v.title = "删除任务确认", v.icon = "🗑️", v.danger = !0, v.alertText = `确定要删除任务「${i.content}」吗？`, v.message = "此操作不可撤销。", v.confirmText = "确认删除", v.actionType = "delete-task", v.payload = { taskId: i.id, isRecurring: !1 }, v.isOpen = !0);
    }
    window.LogicWeaverTodoistTaskList && (window.LogicWeaverTodoistTaskList.openTaskMenu = function(i, n, l) {
      Qe(i, n, l);
    });
    function ee(i, n = 380, l = 220) {
      let M = null;
      if (i instanceof HTMLElement)
        M = i.getBoundingClientRect();
      else if (i && "currentTarget" in i && i.currentTarget instanceof HTMLElement)
        M = i.currentTarget.getBoundingClientRect();
      else if (i && "target" in i && i.target instanceof HTMLElement)
        M = (i.target.closest("button") || i.target).getBoundingClientRect();
      else if (i && "x" in i && "y" in i && typeof i.x == "number" && typeof i.y == "number") {
        const u = Math.max(16, Math.min(window.innerWidth - n - 16, i.x)), st = Math.max(16, Math.min(window.innerHeight - l - 16, i.y + 10));
        return { x: u, y: st };
      }
      if (M) {
        let u = M.right - n;
        u < 16 && (u = Math.max(16, M.left)), u = Math.max(16, Math.min(window.innerWidth - n - 16, u));
        let st = M.bottom + 8;
        return st + l > window.innerHeight - 16 && M.top > l + 16 && (st = M.top - l - 8), st = Math.max(16, Math.min(window.innerHeight - l - 16, st)), { x: u, y: st };
      }
      return {
        x: Math.max(16, Math.round((window.innerWidth - n) / 2)),
        y: Math.max(40, Math.round((window.innerHeight - l) / 3))
      };
    }
    let re = null;
    function oo(i, n) {
      if (n.button !== 0 || n.target?.closest("button, input, textarea")) return;
      n.preventDefault();
      const l = n.clientX, M = n.clientY, u = i === "prompt" ? P : v, st = u.x, U = u.y, Dt = (_t) => {
        const Ie = _t.clientX - l, Re = _t.clientY - M;
        u.x = Math.max(10, Math.min(window.innerWidth - 320, st + Ie)), u.y = Math.max(10, Math.min(window.innerHeight - 120, U + Re));
      }, Ut = () => {
        window.removeEventListener("pointermove", Dt), window.removeEventListener("pointerup", Ut), re = null;
      };
      re?.(), re = Ut, window.addEventListener("pointermove", Dt), window.addEventListener("pointerup", Ut);
    }
    function so(i) {
      const n = ee(i, 380, 220);
      P.x = n.x, P.y = n.y, P.title = b("todoist.newProject"), P.message = b("todoist.inputProjectPlaceholder"), P.value = "", P.placeholder = b("todoist.inputProjectPlaceholder"), P.confirmText = b("common.confirm"), P.actionType = "create-project", P.payload = null, P.isOpen = !0, Rt(() => lt.value?.focus());
    }
    function Uo(i, n) {
      const l = ee(n, 380, 220);
      P.x = l.x, P.y = l.y, P.title = b("todoist.renameProject"), P.message = i.name, P.value = i.name, P.placeholder = b("todoist.inputProjectPlaceholder"), P.confirmText = b("common.save"), P.actionType = "rename-project", P.payload = { projectId: i.id }, P.isOpen = !0, Rt(() => {
        lt.value?.focus(), lt.value?.select();
      });
    }
    function Bo(i, n) {
      const l = n || { x: B.x, y: B.y };
      B.isOpen = !1;
      const M = ee(l, 380, 220);
      P.x = M.x, P.y = M.y, P.title = b("todoist.renameSection"), P.message = i.title, P.value = i.title, P.placeholder = b("todoist.inputSectionPlaceholder"), P.confirmText = b("common.save"), P.actionType = "rename-section", P.payload = { sectionId: i.sectionId }, P.isOpen = !0, Rt(() => {
        lt.value?.focus(), lt.value?.select();
      });
    }
    function le() {
      P.isOpen = !1;
    }
    function no() {
      const i = P.value.trim();
      if (!i) return;
      const { actionType: n, payload: l } = P;
      le(), n === "create-project" ? tt.dispatch("create-project-submit", i) : n === "rename-project" && l && "projectId" in l ? tt.dispatch("rename-project-submit", { projectId: l.projectId, newName: i }) : n === "rename-section" && l && "sectionId" in l && tt.dispatch("rename-section", { sectionId: l.sectionId, newName: i });
    }
    function Go(i, n) {
      const l = ee(n, 380, 240);
      v.x = l.x, v.y = l.y, v.title = b("todoist.deleteProjectConfirm"), v.icon = "🗑️", v.danger = !0, v.alertText = b("todoist.deleteProjectAlert", { name: i.name }), v.message = b("todoist.deleteProjectWarning"), v.confirmText = b("common.deletePermanently"), v.actionType = "delete-project", v.payload = { projectId: i.id }, v.isOpen = !0;
    }
    function Ho(i, n) {
      const l = n || { x: B.x, y: B.y };
      B.isOpen = !1;
      const M = ee(l, 380, 240);
      v.x = M.x, v.y = M.y, v.title = b("todoist.deleteSectionConfirm"), v.icon = "🗑️", v.danger = !0, v.alertText = b("todoist.deleteSectionAlert", { name: i.title }), v.message = b("todoist.deleteSectionWarning"), v.confirmText = b("todoist.deleteSection"), v.actionType = "delete-section", v.payload = { sectionId: i.sectionId }, v.isOpen = !0;
    }
    function fe() {
      v.isOpen = !1;
    }
    function Fo() {
      const { actionType: i, payload: n } = v;
      fe(), i === "delete-project" && n && "projectId" in n ? tt.dispatch("delete-project-submit", n.projectId) : i === "delete-section" && n && "sectionId" in n ? tt.dispatch("delete-section", { sectionId: n.sectionId }) : i === "delete-task" && n && "taskId" in n && tt.dispatch("delete-task-submit", n);
    }
    function Ko(i) {
      tt.dispatch("switch-project", i);
    }
    function xe(i) {
      i.key === "Escape" && (P.isOpen && le(), v.isOpen && fe(), c.isOpen && (c.isOpen = !1, c.activeSubpanel = null), B.isOpen && (B.isOpen = !1));
    }
    function $e(i) {
      const n = i.target;
      n && (P.isOpen && Tt.value && !Tt.value.contains(n) && !n.closest(".todoist-project-action-btn, .todoist-project-new-btn, .todoist-section-menu-item") && le(), v.isOpen && V.value && !V.value.contains(n) && !n.closest(".todoist-project-action-btn, .todoist-section-menu-item, .todoist-task-menu-item") && fe());
    }
    return pt(() => Y.active, (i) => {
      document.removeEventListener("keydown", xe), window.removeEventListener("pointerdown", $e), i && (document.addEventListener("keydown", xe), window.addEventListener("pointerdown", $e));
    }, { immediate: !0, flush: "sync" }), At(() => {
      re?.(), re = null, document.removeEventListener("keydown", xe), window.removeEventListener("pointerdown", $e), S();
    }), (i, n) => (d(), m("div", {
      id: "todoist-workspace-body",
      class: "todoist-workspace-body",
      onClick: yt
    }, [
      We(i.$slots, "wallpaper", {}, void 0, !0),
      o(T).moveError && o(T).moveMessage ? (d(), m("p", Wn, g(o(T).moveMessage), 1)) : $("", !0),
      o(T).emptyText && o(T).columns.length > 0 && !o(T).loading ? (d(), m("p", Vn, g(o(b)("todoist.tasksRetained", { text: o(T).emptyText })), 1)) : $("", !0),
      o(T).loading && o(T).columns.length === 0 ? (d(), m("p", Nn, g(o(b)("common.loading")), 1)) : o(T).emptyText && o(T).columns.length === 0 ? (d(), m("p", zn, g(o(T).emptyText), 1)) : o(T).view === "projects" && o(T).projects.length === 0 ? (d(), m("div", Un, [
        n[33] || (n[33] = t("div", { class: "empty-icon" }, "📁", -1)),
        t("h3", null, g(o(b)("todoist.emptyProjects")), 1),
        t("p", null, g(o(b)("todoist.emptyProjectsDesc")), 1),
        t("button", {
          type: "button",
          class: "todoist-add-section-submit",
          style: { padding: "8px 18px", "font-size": "13px", cursor: "pointer" },
          onClick: n[0] || (n[0] = (l) => so(l))
        }, g(o(b)("todoist.createFirstProject")), 1)
      ])) : (d(), m(it, { key: 5 }, [
        o(T).view === "projects" && o(T).projects.length ? (d(), m("div", Bn, [
          t("div", Gn, [
            t("div", Hn, [
              (d(!0), m(it, null, ut(o(T).projects, (l) => (d(), m("button", {
                key: l.id,
                type: "button",
                class: Z(["todoist-project-tab", { active: String(l.id) === String(o(T).activeProjectId) }]),
                onClick: (M) => Ko(l.id)
              }, [
                t("span", {
                  class: "todoist-project-dot",
                  style: bt({ background: l.colorHex || "#0ea5e9" })
                }, null, 4),
                t("span", Kn, g(l.name), 1)
              ], 10, Fn))), 128)),
              t("button", {
                type: "button",
                class: "todoist-project-new-btn",
                title: "创建新项目",
                onClick: n[1] || (n[1] = (l) => so(l))
              }, "＋ 新建项目")
            ]),
            Ct.value ? (d(), m("div", Yn, [
              t("button", {
                type: "button",
                class: "todoist-project-action-btn",
                title: o(b)("todoist.renameProject"),
                onClick: n[2] || (n[2] = (l) => Uo(Ct.value, l))
              }, [
                n[34] || (n[34] = t("span", { class: "action-icon" }, "✏️", -1)),
                t("span", Xn, g(o(b)("common.rename")), 1)
              ], 8, qn),
              t("button", {
                type: "button",
                class: "todoist-project-action-btn danger",
                title: o(b)("todoist.deleteProject"),
                onClick: n[3] || (n[3] = (l) => Go(Ct.value, l))
              }, [
                n[35] || (n[35] = t("span", { class: "action-icon" }, "🗑️", -1)),
                t("span", Qn, g(o(b)("todoist.deleteProject")), 1)
              ], 8, Jn)
            ])) : $("", !0)
          ])
        ])) : $("", !0),
        t("div", Zn, [
          (d(!0), m(it, null, ut(o(T).columns, (l, M) => (d(), m("section", {
            key: l.sectionId || l.title || M,
            class: "todoist-board-column",
            "data-section-id": l.sectionId,
            "data-title": l.title,
            "data-column-index": M
          }, [
            t("header", ei, [
              t("h3", null, [
                Wt(g(l.title) + " ", 1),
                t("span", null, g(l.tasks.length), 1)
              ]),
              t("button", {
                type: "button",
                class: "todoist-column-more",
                title: l.sectionId ? "板块操作（重命名／删除／移动）" : "默认板块信息",
                onClick: X((u) => Eo(l, M, u), ["stop"])
              }, "•••", 8, oi)
            ]),
            t("button", {
              type: "button",
              class: "todoist-column-add",
              onClick: (u) => ae(l, M, u)
            }, "＋ 添加任务", 8, si),
            F.value === Vt(l, M) ? (d(), m("form", {
              key: 0,
              class: "todoist-inline-add",
              onSubmit: X((u) => qe(l), ["prevent"])
            }, [
              Ot(t("textarea", {
                "onUpdate:modelValue": n[4] || (n[4] = (u) => O.value = u),
                rows: "2",
                placeholder: "任务名称（Enter 创建，Shift+Enter 换行，支持粘贴图片）",
                onKeydown: (u) => Oo(u, l),
                onPaste: n[5] || (n[5] = (u) => G(u))
              }, null, 40, ii), [
                [qt, O.value]
              ]),
              R.value ? (d(), m("div", {
                key: 0,
                class: Z(["todoist-composer-date-hint", { "is-ignored": D.value }])
              }, [
                t("div", ai, [
                  n[37] || (n[37] = t("span", { class: "date-hint-icon" }, "📅", -1)),
                  t("span", ri, [
                    Wt(g(R.value.label) + g(R.value.time ? " " + R.value.time : "") + " ", 1),
                    t("span", li, "(" + g(R.value.formattedDate) + ")", 1)
                  ]),
                  D.value ? (d(), m("span", ci, " (已忽略日期，按纯文本创建) ")) : (d(), m("span", di, [
                    n[36] || (n[36] = Wt(" 精简任务名: ", -1)),
                    t("strong", null, g(C.value), 1)
                  ]))
                ]),
                t("button", {
                  type: "button",
                  class: "date-hint-toggle-btn",
                  onClick: n[6] || (n[6] = (u) => D.value = !D.value)
                }, g(D.value ? "↺ 恢复识别" : "× 忽略"), 1)
              ], 2)) : $("", !0),
              x.value.length > 0 ? (d(), m("div", ui, [
                (d(!0), m(it, null, ut(x.value, (u, st) => (d(), m("div", {
                  key: st,
                  class: "todoist-composer-img-pill"
                }, [
                  t("img", {
                    src: u.previewUrl,
                    class: "todoist-composer-img-thumb",
                    alt: "预览"
                  }, null, 8, pi),
                  t("span", mi, g(u.name), 1),
                  u.uploading ? (d(), m("span", fi, "上传中…")) : $("", !0),
                  t("button", {
                    type: "button",
                    class: "todoist-composer-img-remove",
                    title: "移除此图片",
                    onClick: (U) => J(st)
                  }, "×", 8, vi)
                ]))), 128))
              ])) : $("", !0),
              t("div", gi, [
                t("button", {
                  type: "button",
                  disabled: k.value,
                  onClick: pe
                }, g(o(b)("common.cancel")), 9, hi),
                t("button", {
                  type: "submit",
                  class: "primary",
                  disabled: k.value
                }, g(k.value ? x.value.length ? "图片上传中…" : "添加中…" : "添加任务"), 9, bi)
              ])
            ], 40, ni)) : $("", !0),
            Bt(jn, {
              tasks: o(E)(l, M),
              "pinned-id": o($t) || H.value,
              "hidden-id": o(zt) !== null ? o($t) : null,
              "is-preview": o(kt),
              class: Z(["todoist-board-list", { "drag-over": o(zt) === M }]),
              "data-group-index": M,
              onDragover: X((u) => o(Q)(u, M), ["prevent"]),
              onDragleave: (u) => o(It)(u, M),
              onDrop: X((u) => o(we)(u, l), ["prevent"])
            }, {
              empty: ne(() => [
                l.tasks.length === 0 && o(zt) !== M ? (d(), m("p", yi, " 暂无任务 · 可拖到这里 ")) : $("", !0)
              ]),
              default: ne(({ task: u, index: st }) => [
                t("article", {
                  class: Z(["todoist-board-task", [
                    {
                      completed: u.completed,
                      "has-custom-color": !!u.customColorHex,
                      editing: H.value === u.id,
                      "dragging-task": !o(kt)(u) && o($t) === u.id,
                      "drop-before": o(Ft) === u.id && !o(Zt),
                      "drop-after": o(Ft) === u.id && o(Zt),
                      "saving-position": o(T).movingTaskId === u.id,
                      "todoist-task-preview": o(kt)(u),
                      "drag-origin-hidden": o($t) === u.id && !o(kt)(u) && o(zt) !== null
                    }
                  ]]),
                  style: bt(u.customColorHex ? { "--task-custom-color": u.customColorHex } : {}),
                  "data-task-id": o(kt)(u) ? void 0 : u.id,
                  "aria-hidden": o(kt)(u) || void 0,
                  tabindex: o(kt)(u) ? -1 : 0,
                  title: Nt(),
                  draggable: !o(kt)(u) && !u.completed && !o(T).loading && !o(T).movingTaskId && !o(T).moveNeedsRefresh && H.value !== u.id && !u.id.startsWith("optimistic-"),
                  onDragstart: (U) => o(f)(U, u, l, st),
                  onDragend: n[9] || (n[9] = //@ts-ignore
                  (...U) => o(y) && o(y)(...U)),
                  onDragover: X((U) => o(Mt)(U, u, l, st), ["stop", "prevent"]),
                  onDrop: X((U) => o(ke)(U, u, l, st), ["stop", "prevent"]),
                  onDblclick: (U) => De(u, U),
                  onClick: (U) => Se(u, U),
                  onContextmenu: X((U) => Qe(u, l, U), ["prevent", "stop"])
                }, [
                  t("button", {
                    type: "button",
                    class: Z(["todoist-board-check", { checked: u.completed }]),
                    disabled: o(kt)(u) || o(T).movingTaskId === u.id,
                    title: u.completed ? "撤销完成" : "完成任务",
                    "aria-label": (u.completed ? "撤销完成：" : "完成：") + u.content,
                    onClick: X((U) => Te(u, l), ["stop"])
                  }, null, 10, wi),
                  t("div", Ti, [
                    o(T).movingTaskId === u.id ? (d(), m("span", Di, "保存中")) : $("", !0),
                    r(u.id, u.description).length ? (d(), m("div", Ci, [
                      (d(!0), m(it, null, ut(r(u.id, u.description), (U) => (d(), m("button", {
                        key: U.fullName,
                        type: "button",
                        class: "todoist-card-repo-btn",
                        title: "关联 GitHub 仓库：" + U.fullName + " · 点击在插件内查看详情",
                        onClick: X((Dt) => A(U.fullName), ["stop"])
                      }, [
                        n[38] || (n[38] = t("span", { class: "repo-badge-icon" }, "🐙", -1)),
                        t("span", _i, g(U.fullName), 1)
                      ], 8, Si))), 128))
                    ])) : $("", !0),
                    p(u.id, u.description, u.content).length ? (d(), m("div", xi, [
                      (d(!0), m(it, null, ut(p(u.id, u.description, u.content), (U) => (d(), m("button", {
                        key: U.bvid,
                        type: "button",
                        class: "todoist-card-repo-btn bili-btn",
                        title: "关联 B站 视频：" + U.title + " · 点击立即播放",
                        onClick: X((Dt) => I(U), ["stop"])
                      }, [
                        n[39] || (n[39] = t("span", { class: "repo-badge-icon" }, "📺", -1)),
                        t("span", Ii, g(U.title), 1)
                      ], 8, $i))), 128))
                    ])) : $("", !0),
                    h(u.id, u.description, u.content).length ? (d(), m("div", Ri, [
                      (d(!0), m(it, null, ut(h(u.id, u.description, u.content), (U) => (d(), m("button", {
                        key: U.url,
                        type: "button",
                        class: "todoist-card-repo-btn web-btn",
                        title: "关联网页：" + (U.title || U.url) + " · 点击直接打开",
                        onClick: X((Dt) => _(U.url), ["stop"])
                      }, [
                        n[40] || (n[40] = t("span", { class: "repo-badge-icon" }, "🌐", -1)),
                        t("span", Pi, g(U.title || U.url), 1)
                      ], 8, Li))), 128))
                    ])) : $("", !0),
                    H.value === u.id ? Ot((d(), m("textarea", {
                      key: 4,
                      ref_for: !0,
                      ref_key: "editingInputRef",
                      ref: at,
                      "onUpdate:modelValue": n[7] || (n[7] = (U) => mt.value = U),
                      class: "todoist-task-editor",
                      rows: "2",
                      "aria-label": "编辑任务名称",
                      onKeydown: (U) => Yt(U, u),
                      onBlur: (U) => Kt(u, !0),
                      onClick: n[8] || (n[8] = X(() => {
                      }, ["stop"]))
                    }, null, 40, Oi)), [
                      [qt, mt.value]
                    ]) : (d(), m("p", Ei, g(u.content || "未命名任务"), 1)),
                    St(u) ? (d(), m("p", Ai, g(St(u)), 1)) : $("", !0),
                    Qt(u) ? (d(), m("div", Mi, [
                      u.startDate && !u.dueDate ? (d(), m("span", {
                        key: 0,
                        class: "todoist-board-due start-only",
                        title: `开始时间：${u.startDate}`
                      }, " 🛫 自 " + g(o(Pe)(u.startDate)) + " 起 ", 9, ji)) : u.startDate && u.dueDate ? (d(), m("span", {
                        key: 1,
                        class: "todoist-board-due date-range",
                        title: `时间区间：${u.startDate} 至 ${u.dueDate}`
                      }, " ⏱ " + g(o(Pe)(u.startDate)) + " ~ " + g(o(Pe)(u.dueDate)), 9, Wi)) : u.dueText ? (d(), m("span", {
                        key: 2,
                        class: Z(["todoist-board-due", { recurring: u.isRecurring }]),
                        title: u.isRecurring ? `循环任务：${u.dueString || u.dueText}` : void 0
                      }, g(u.isRecurring ? "↻ " : "▣ ") + g(u.dueText), 11, Vi)) : $("", !0),
                      (d(!0), m(it, null, ut((u.labels || []).slice(0, 3), (U) => (d(), m("span", {
                        key: U,
                        class: "todoist-board-label"
                      }, "◇ " + g(U), 1))), 128)),
                      u.timedDeadlineText ? (d(), m("span", {
                        key: 3,
                        class: "todoist-board-timer",
                        title: (u.timedDurationMinutes || 0) + "分钟时间限制"
                      }, "⏱ " + g(u.timedDeadlineText), 9, Ni)) : $("", !0),
                      u.extraCountText ? (d(), m("span", zi, g(u.extraCountText), 1)) : $("", !0)
                    ])) : $("", !0),
                    ht(u) ? (d(), m("div", {
                      key: 8,
                      class: "todoist-card-thumb-wrap",
                      title: "点击在小窗查看大图",
                      onClick: X((U) => te(ht(u), u), ["stop"])
                    }, [
                      t("img", {
                        src: ht(u),
                        class: "todoist-card-thumb",
                        alt: "任务照片",
                        loading: "lazy"
                      }, null, 8, Bi),
                      n[41] || (n[41] = t("span", { class: "todoist-card-img-badge" }, "🖼️ 附件照片", -1))
                    ], 8, Ui)) : $("", !0)
                  ])
                ], 46, ki)
              ]),
              _: 2
            }, 1032, ["tasks", "pinned-id", "hidden-id", "is-preview", "data-group-index", "class", "onDragover", "onDragleave", "onDrop"])
          ], 8, ti))), 128)),
          o(T).view === "inbox" || o(T).view === "projects" ? (d(), m("div", Gi, [
            o(T).addingSection ? (d(), m("div", Hi, [
              Ot(t("input", {
                "onUpdate:modelValue": n[11] || (n[11] = (l) => j.value = l),
                type: "text",
                class: "todoist-add-section-input",
                placeholder: "板块名称…",
                autofocus: "",
                onKeydown: [
                  n[12] || (n[12] = (l) => o(Jt)(l, Xe)),
                  Ve(_e, ["esc"])
                ]
              }, null, 544), [
                [qt, j.value]
              ]),
              t("div", Fi, [
                t("button", {
                  type: "button",
                  class: "todoist-add-section-submit",
                  onClick: Xe
                }, "添加板块"),
                t("button", {
                  type: "button",
                  class: "todoist-add-section-cancel",
                  onClick: _e
                }, g(o(b)("common.cancel")), 1)
              ])
            ])) : (d(), m("button", {
              key: 0,
              type: "button",
              class: "todoist-board-add-column-btn",
              onClick: n[10] || (n[10] = (l) => o(T).addingSection = !0)
            }, [...n[42] || (n[42] = [
              t("span", { "aria-hidden": "true" }, "＋", -1),
              t("span", null, "添加板块", -1)
            ])]))
          ])) : $("", !0)
        ])
      ], 64)),
      B.isOpen && B.col ? (d(), m("div", {
        key: 6,
        class: "todoist-section-menu",
        style: bt({ left: B.x + "px", top: B.y + "px" }),
        onClick: n[17] || (n[17] = X(() => {
        }, ["stop"]))
      }, [
        t("button", {
          type: "button",
          class: "todoist-section-menu-item",
          onClick: n[13] || (n[13] = (l) => Bo(B.col, l))
        }, [
          n[43] || (n[43] = t("span", { class: "section-menu-icon" }, "✏️", -1)),
          t("span", Ki, g(o(b)("todoist.menu.renameSection")), 1)
        ]),
        B.col.sectionId ? (d(), m("div", Yi, [
          t("button", {
            type: "button",
            class: "todoist-section-menu-move-btn",
            disabled: !B.canMoveLeft,
            title: "向左移动板块",
            onClick: n[14] || (n[14] = (l) => Je(B.col, -1))
          }, g(o(b)("todoist.menu.moveLeft")), 9, qi),
          n[44] || (n[44] = t("span", { class: "move-btn-divider" }, null, -1)),
          t("button", {
            type: "button",
            class: "todoist-section-menu-move-btn",
            disabled: !B.canMoveRight,
            title: "向右移动板块",
            onClick: n[15] || (n[15] = (l) => Je(B.col, 1))
          }, g(o(b)("todoist.menu.moveRight")), 9, Xi)
        ])) : $("", !0),
        B.col.sectionId ? (d(), m("div", Ji)) : $("", !0),
        B.col.sectionId ? (d(), m("button", {
          key: 2,
          type: "button",
          class: "todoist-section-menu-item danger",
          onClick: n[16] || (n[16] = (l) => Ho(B.col, l))
        }, [
          n[45] || (n[45] = t("span", { class: "section-menu-icon" }, "🗑️", -1)),
          t("span", Qi, g(o(b)("todoist.menu.deleteSection")), 1)
        ])) : $("", !0)
      ], 4)) : $("", !0),
      c.isOpen && c.task ? (d(), m("div", {
        key: 7,
        class: "todoist-task-context-menu",
        style: bt({ left: c.x + "px", top: c.y + "px" }),
        role: "menu",
        onClick: n[26] || (n[26] = X(() => {
        }, ["stop"]))
      }, [
        t("div", Zi, [
          t("span", ta, g(c.task.content || o(b)("todoist.menu.taskOps")), 1)
        ]),
        t("button", {
          type: "button",
          class: Z(["todoist-task-menu-item", { active: c.activeSubpanel === "labels" }]),
          onClick: n[18] || (n[18] = (l) => me("labels"))
        }, [
          n[46] || (n[46] = t("span", { class: "todoist-menu-icon" }, "🏷️", -1)),
          t("span", ea, g(o(b)("todoist.menu.cloudLabels")), 1),
          t("span", oa, g(c.task.labels && c.task.labels.length ? o(b)("todoist.menu.labelsSelected", { count: c.task.labels.length }) : o(b)("todoist.menu.labelsNone")), 1)
        ], 2),
        c.activeSubpanel === "labels" ? (d(), m("div", sa, [
          t("div", na, [
            Ot(t("input", {
              "onUpdate:modelValue": n[19] || (n[19] = (l) => c.newLabelText = l),
              type: "text",
              placeholder: o(b)("todoist.menu.newLabelPlaceholder"),
              class: "todoist-label-input",
              onKeydown: n[20] || (n[20] = (l) => o(Jt)(l, to))
            }, null, 40, ia), [
              [qt, c.newLabelText]
            ]),
            t("button", {
              type: "button",
              class: "todoist-label-add-btn",
              onClick: to
            }, "＋")
          ]),
          t("div", aa, [
            (d(!0), m(it, null, ut(nt.value, (l) => (d(), m("button", {
              key: l,
              type: "button",
              class: Z(["todoist-label-chip", { selected: Ze(l) }]),
              onClick: (M) => Ao(l)
            }, [
              t("span", null, "◇ " + g(l), 1),
              Ze(l) ? (d(), m("span", la, "✓")) : $("", !0)
            ], 10, ra))), 128))
          ])
        ])) : $("", !0),
        t("button", {
          type: "button",
          class: Z(["todoist-task-menu-item", { active: c.activeSubpanel === "recur" }]),
          onClick: n[21] || (n[21] = (l) => me("recur"))
        }, [
          n[47] || (n[47] = t("span", { class: "todoist-menu-icon" }, "🔄", -1)),
          t("span", da, g(o(b)("todoist.menu.setRecur")), 1),
          t("span", {
            class: "todoist-menu-badge",
            style: bt(c.task.isRecurring ? "color:#7c3aed;font-weight:700;" : "")
          }, g(c.task.isRecurring ? c.task.dueString || o(b)("todoist.recur.recurring") : o(b)("todoist.menu.labelsNone")), 5)
        ], 2),
        c.activeSubpanel === "recur" ? (d(), m("div", ca, [
          t("div", ua, [
            (d(), m(it, null, ut(q, (l) => t("button", {
              key: l.rule,
              type: "button",
              class: Z(["todoist-recur-chip", { selected: Mo(l.rule) }]),
              onClick: (M) => jo(l.rule, l.label)
            }, [
              t("span", null, g(l.icon), 1),
              t("span", null, g(l.label), 1)
            ], 10, pa)), 64))
          ]),
          t("div", ma, [
            Ot(t("input", {
              "onUpdate:modelValue": n[22] || (n[22] = (l) => c.customRecurText = l),
              type: "text",
              class: "todoist-recur-custom-input",
              placeholder: "自定义循环 (如: every 2 weeks)…",
              onKeydown: n[23] || (n[23] = (l) => o(Jt)(l, eo))
            }, null, 544), [
              [qt, c.customRecurText]
            ]),
            t("button", {
              type: "button",
              class: "todoist-recur-custom-submit",
              onClick: eo
            }, "确定")
          ]),
          c.task.isRecurring ? (d(), m("button", {
            key: 0,
            type: "button",
            class: "todoist-recur-clear-btn",
            onClick: Wo
          }, g(o(b)("todoist.menu.clearRecur")), 1)) : $("", !0)
        ])) : $("", !0),
        t("button", {
          type: "button",
          class: Z(["todoist-task-menu-item", { active: c.activeSubpanel === "color" }]),
          onClick: n[24] || (n[24] = (l) => me("color"))
        }, [
          n[48] || (n[48] = t("span", { class: "todoist-menu-icon" }, "🎨", -1)),
          t("span", fa, g(o(b)("todoist.menu.pickColor")), 1),
          t("span", va, [
            vt.value.id === "none" ? (d(), m("span", ga, "⊘")) : (d(), m("span", {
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
            Wt(" " + g(vt.value.name), 1)
          ])
        ], 2),
        c.activeSubpanel === "color" ? (d(), m("div", ha, [
          t("div", ba, [
            (d(), m(it, null, ut(N, (l) => t("button", {
              key: l.id,
              type: "button",
              class: Z(["todoist-color-swatch", { selected: vt.value.id === l.id }]),
              title: l.name,
              onClick: (M) => Vo(l.id)
            }, [
              t("span", {
                class: Z(["todoist-color-dot", { none: l.id === "none" }]),
                style: bt(l.id !== "none" ? { background: l.hex } : {})
              }, g(l.id === "none" ? vt.value.id === "none" ? "✓" : "⊘" : vt.value.id === l.id ? "✓" : ""), 7),
              t("span", ka, g(l.name), 1)
            ], 10, ya)), 64))
          ])
        ])) : $("", !0),
        t("button", {
          type: "button",
          class: Z(["todoist-task-menu-item", { active: c.activeSubpanel === "project" }]),
          onClick: n[25] || (n[25] = (l) => me("project"))
        }, [
          n[49] || (n[49] = t("span", { class: "todoist-menu-icon" }, "📁", -1)),
          t("span", wa, g(o(b)("todoist.menu.moveToProject")), 1),
          n[50] || (n[50] = t("span", { class: "todoist-menu-arrow" }, "›", -1))
        ], 2),
        c.activeSubpanel === "project" ? (d(), m("div", {
          key: 3,
          class: Z(["todoist-project-flyout", { "open-left": c.flyoutOpenLeft }]),
          style: bt(c.flyoutStyle)
        }, [
          (d(!0), m(it, null, ut(o(T).projects, (l) => (d(), m("button", {
            key: l.id,
            type: "button",
            class: Z(["todoist-project-flyout-item", { active: String(l.id) === ft.value }]),
            disabled: !!o(T).movingTaskId || String(l.id) === ft.value,
            onClick: (M) => No(l)
          }, [
            n[51] || (n[51] = t("span", { class: "todoist-menu-icon" }, "📁", -1)),
            t("span", Da, g(l.name), 1),
            String(l.id) === ft.value ? (d(), m("span", Ca, g(o(b)("todoist.menu.currentBadge")), 1)) : $("", !0)
          ], 10, Ta))), 128))
        ], 6)) : $("", !0),
        n[53] || (n[53] = t("div", { class: "todoist-task-menu-divider" }, null, -1)),
        t("button", {
          type: "button",
          class: "todoist-task-menu-item danger",
          onClick: zo
        }, [
          n[52] || (n[52] = t("span", { class: "todoist-menu-icon" }, "🗑️", -1)),
          t("span", Sa, g(c.task.isRecurring ? o(b)("todoist.menu.deleteRecurringTask") : o(b)("todoist.menu.deleteTask")), 1)
        ])
      ], 4)) : $("", !0),
      P.isOpen && o(Y).active ? (d(), m("div", {
        key: 8,
        ref_key: "promptDialogCardRef",
        ref: Tt,
        class: "todoist-dialog-card is-modeless is-draggable",
        style: bt({
          position: "fixed",
          left: `${P.x}px`,
          top: `${P.y}px`,
          width: "min(380px, calc(100vw - 32px))",
          margin: 0
        }),
        onClick: n[30] || (n[30] = X(() => {
        }, ["stop"]))
      }, [
        t("div", {
          class: "todoist-dialog-head",
          onPointerdown: n[27] || (n[27] = (l) => oo("prompt", l))
        }, [
          n[54] || (n[54] = t("span", { class: "todoist-dialog-icon" }, "✏️", -1)),
          t("h3", _a, g(P.title), 1),
          t("span", {
            class: "todoist-dialog-drag-hint",
            title: o(b)("todoist.dragDialogHint")
          }, "⋮⋮", 8, xa)
        ], 32),
        t("div", $a, [
          P.message ? (d(), m("p", Ia, g(P.message), 1)) : $("", !0),
          Ot(t("input", {
            ref_key: "promptInputRef",
            ref: lt,
            "onUpdate:modelValue": n[28] || (n[28] = (l) => P.value = l),
            type: "text",
            class: "todoist-dialog-input",
            placeholder: P.placeholder,
            onKeydown: [
              n[29] || (n[29] = (l) => o(Jt)(l, no)),
              Ve(X(le, ["stop", "prevent"]), ["esc"])
            ]
          }, null, 40, Ra), [
            [qt, P.value]
          ])
        ]),
        t("div", La, [
          t("button", {
            type: "button",
            class: "todoist-dialog-btn",
            onClick: le
          }, g(o(b)("common.cancel")), 1),
          t("button", {
            type: "button",
            class: "todoist-dialog-btn primary",
            onClick: no
          }, g(P.confirmText || o(b)("common.confirm")), 1)
        ])
      ], 4)) : $("", !0),
      v.isOpen && o(Y).active ? (d(), m("div", {
        key: 9,
        ref_key: "confirmDialogCardRef",
        ref: V,
        class: "todoist-dialog-card is-modeless is-draggable",
        style: bt({
          position: "fixed",
          left: `${v.x}px`,
          top: `${v.y}px`,
          width: "min(380px, calc(100vw - 32px))",
          margin: 0
        }),
        onClick: n[32] || (n[32] = X(() => {
        }, ["stop"]))
      }, [
        t("div", {
          class: "todoist-dialog-head",
          onPointerdown: n[31] || (n[31] = (l) => oo("confirm", l))
        }, [
          t("span", Pa, g(v.icon || "⚠️"), 1),
          t("h3", Oa, g(v.title), 1),
          t("span", {
            class: "todoist-dialog-drag-hint",
            title: o(b)("todoist.dragDialogHint")
          }, "⋮⋮", 8, Ea)
        ], 32),
        t("div", Aa, [
          v.danger ? (d(), m("div", Ma, [
            t("div", ja, g(v.alertText), 1)
          ])) : $("", !0),
          t("p", Wa, g(v.message), 1)
        ]),
        t("div", Va, [
          t("button", {
            type: "button",
            class: "todoist-dialog-btn",
            onClick: fe
          }, g(o(b)("common.cancel")), 1),
          t("button", {
            type: "button",
            class: Z(["todoist-dialog-btn", v.danger ? "danger" : "primary"]),
            onClick: Fo
          }, g(v.confirmText || o(b)("common.confirm")), 3)
        ])
      ], 4)) : $("", !0)
    ]));
  }
}), za = /* @__PURE__ */ ie(Na, [["__scopeId", "data-v-ae98cd4d"]]), bo = {
  activePopover: "none",
  isDescEditing: !1
};
class Ua {
  constructor() {
    this._state = { ...bo }, this._listeners = /* @__PURE__ */ new Set(), typeof window < "u" && (window.__TAB_MACHINES__ = window.__TAB_MACHINES__ || {}, window.__TAB_MACHINES__.todoistInspector = this);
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
  isPopoverOpen(e) {
    return this._state.activePopover === e;
  }
  subscribe(e) {
    return this._listeners.add(e), () => {
      this._listeners.delete(e);
    };
  }
  _setState(e) {
    this._state = e;
    for (const s of this._listeners)
      s(e);
  }
  send(e) {
    const s = this._state;
    switch (e.type) {
      case "OPEN_POPOVER":
        return this._setState({
          ...s,
          activePopover: e.popover
        }), !0;
      case "TOGGLE_POPOVER": {
        const r = s.activePopover === e.popover ? "none" : e.popover;
        return this._setState({
          ...s,
          activePopover: r
        }), !0;
      }
      case "CLOSE_POPOVER":
        return s.activePopover !== "none" ? (this._setState({
          ...s,
          activePopover: "none"
        }), !0) : !1;
      case "START_DESC_EDIT":
        return this._setState({
          ...s,
          isDescEditing: !0,
          activePopover: "none"
        }), !0;
      case "FINISH_DESC_EDIT":
        return s.isDescEditing ? (this._setState({
          ...s,
          isDescEditing: !1
        }), !0) : !1;
      case "RESET_ALL":
        return this._setState({ ...bo }), !0;
      default:
        return !1;
    }
  }
}
const Ba = {
  class: "reminder-picker",
  "aria-label": "设置本机提醒"
}, Ga = { class: "reminder-shortcuts" }, Ha = ["disabled"], Fa = { class: "reminder-preview" }, Ka = {
  key: 0,
  class: "reminder-error",
  role: "alert"
}, Ya = ["disabled"], qa = ["disabled"], Xa = ["disabled"], Ja = /* @__PURE__ */ Ht({
  __name: "ReminderPicker",
  props: {
    anchor: {},
    taskId: {},
    value: {},
    taskDate: {},
    taskTime: {}
  },
  emits: ["close"],
  setup(a, { emit: e }) {
    const s = a, r = e, p = s.value || (s.taskDate ? s.taskDate + "T" + (s.taskTime || "09:00") : ""), h = W(p.slice(0, 10)), _ = W(p.slice(11, 16)), I = W(!1), A = W(""), z = W(!0), T = et(() => h.value && _.value ? (/* @__PURE__ */ new Date(h.value + "T" + _.value)).toLocaleString("zh-CN", { month: "long", day: "numeric", weekday: "short", hour: "numeric", minute: "2-digit", hour12: !0 }) : "");
    function j(O) {
      if (I.value) return;
      const D = /* @__PURE__ */ new Date();
      O === "tomorrow" ? (D.setDate(D.getDate() + 1), D.setHours(9, 0, 0, 0)) : D.setTime(D.getTime() + O * 6e4), h.value = `${D.getFullYear()}-${String(D.getMonth() + 1).padStart(2, "0")}-${String(D.getDate()).padStart(2, "0")}`, _.value = `${String(D.getHours()).padStart(2, "0")}:${String(D.getMinutes()).padStart(2, "0")}`, A.value = "", z.value = !0;
    }
    async function F(O) {
      if (!(I.value || Y.pendingWrites)) {
        if (O && (!Number.isFinite(Date.parse(O)) || Date.parse(O) <= Date.now())) {
          A.value = "请选择未来的提醒时间。";
          return;
        }
        if (w.taskId === s.taskId) {
          I.value = !0, A.value = "";
          try {
            if (await ct.setReminder(O), w.taskId !== s.taskId) return;
            w.error ? A.value = w.error : w.reminderTime === O && r("close");
          } finally {
            I.value = !1;
          }
        }
      }
    }
    return (O, D) => (d(), Et(Ue, {
      anchor: a.anchor,
      onClose: D[9] || (D[9] = (R) => r("close"))
    }, {
      default: ne(() => [
        t("section", Ba, [
          D[11] || (D[11] = t("header", null, [
            t("span", { class: "reminder-symbol" }, "♧"),
            t("div", null, [
              t("strong", null, "添加提醒"),
              t("small", null, "本机浏览器通知")
            ])
          ], -1)),
          t("div", Ga, [
            t("button", {
              type: "button",
              onClick: D[0] || (D[0] = (R) => j(10))
            }, "10分钟后"),
            t("button", {
              type: "button",
              onClick: D[1] || (D[1] = (R) => j(60))
            }, "1小时后"),
            t("button", {
              type: "button",
              onClick: D[2] || (D[2] = (R) => j("tomorrow"))
            }, "明早9点")
          ]),
          t("fieldset", { disabled: I.value }, [
            D[10] || (D[10] = t("legend", { class: "sr-only" }, "提醒日期和时间", -1)),
            Bt(Be, {
              modelValue: h.value,
              "onUpdate:modelValue": D[3] || (D[3] = (R) => h.value = R),
              "time-value": _.value,
              "onUpdate:timeValue": D[4] || (D[4] = (R) => _.value = R),
              embedded: "",
              onTimeValidity: D[5] || (D[5] = (R) => z.value = R)
            }, null, 8, ["modelValue", "time-value"])
          ], 8, Ha),
          t("div", Fa, g(T.value || "选择提醒的日期和时间"), 1),
          D[12] || (D[12] = t("p", { class: "reminder-note" }, "仅本机提醒，不同步至 Todoist。浏览器关闭、休眠或系统禁用通知可能导致延迟或无法显示。", -1)),
          A.value ? (d(), m("p", Ka, g(A.value), 1)) : $("", !0),
          t("footer", null, [
            a.value ? (d(), m("button", {
              key: 0,
              type: "button",
              class: "remove",
              disabled: I.value || !!o(Y).pendingWrites,
              onClick: D[6] || (D[6] = (R) => F(""))
            }, "移除提醒", 8, Ya)) : $("", !0),
            t("button", {
              type: "button",
              disabled: I.value,
              onClick: D[7] || (D[7] = (R) => r("close"))
            }, "取消", 8, qa),
            t("button", {
              type: "button",
              class: "save",
              disabled: I.value || !!o(Y).pendingWrites || !h.value || !_.value || !z.value,
              onClick: D[8] || (D[8] = (R) => F(h.value + "T" + _.value))
            }, g(I.value ? "保存中…" : "设置提醒"), 9, Xa)
          ])
        ])
      ]),
      _: 1
    }, 8, ["anchor"]));
  }
}), Qa = /* @__PURE__ */ ie(Ja, [["__scopeId", "data-v-da9e3ddd"]]), Za = {
  key: 0,
  class: "inspector-body inspector-split-layout"
}, tr = { class: "inspector-main-col" }, er = {
  key: 0,
  class: "draft-status",
  role: "alert"
}, or = {
  key: 1,
  class: "inspector-repo-badges"
}, sr = ["title", "onClick"], nr = { class: "repo-badge-name" }, ir = { class: "inspector-section inspector-title-section" }, ar = { class: "task-title-row" }, rr = ["title"], lr = {
  key: 0,
  class: "check-mark"
}, dr = ["value", "aria-label", "disabled", "placeholder"], cr = ["value", "placeholder", "disabled"], ur = ["onKeydown"], pr = {
  key: 0,
  class: "desc-placeholder-btn"
}, mr = ["innerHTML"], fr = {
  key: 2,
  role: "status"
}, vr = {
  key: 3,
  class: "attached-img-grid"
}, gr = ["onClick"], hr = ["src", "alt"], br = { class: "attached-img-info" }, yr = ["onClick"], kr = { class: "inspector-section inspector-subtasks-section" }, wr = {
  key: 0,
  class: "subtasks-list"
}, Tr = ["onClick"], Dr = {
  key: 0,
  class: "check-tick"
}, Cr = { class: "subtask-content-text" }, Sr = ["title", "onClick"], _r = {
  key: 1,
  class: "subtask-inline-input-wrap"
}, xr = ["value", "placeholder"], $r = { class: "subtask-actions" }, Ir = { class: "inspector-section inspector-comments-section" }, Rr = { class: "comment-input-bar" }, Lr = { class: "comment-input-wrap" }, Pr = ["value", "placeholder", "disabled"], Or = ["title"], Er = ["disabled"], Ar = {
  key: 0,
  class: "comments-list"
}, Mr = { class: "comment-item-content" }, jr = { class: "comment-item-header" }, Wr = { class: "comment-time" }, Vr = { class: "comment-text" }, Nr = {
  key: 0,
  class: "comment-attached-thumb"
}, zr = ["src", "onClick"], Ur = { class: "inspector-side-col" }, Br = { class: "side-prop-group date-picker-anchor" }, Gr = { class: "row-text" }, Hr = { class: "side-prop-group date-picker-anchor" }, Fr = { class: "row-text" }, Kr = ["title"], Yr = { class: "side-prop-group" }, qr = { class: "side-prop-label" }, Xr = { class: "row-text" }, Jr = { class: "inspector-menu" }, Qr = ["disabled", "onClick"], Zr = { key: 0 }, tl = { class: "side-prop-group" }, el = { class: "side-prop-label" }, ol = { class: "row-text" }, sl = { class: "inspector-menu" }, nl = ["placeholder", "aria-label"], il = { key: 0 }, al = {
  key: 1,
  role: "alert"
}, rl = { class: "label-options-list" }, ll = ["checked", "disabled", "onChange"], dl = ["disabled"], cl = { key: 3 }, ul = { class: "side-prop-group" }, pl = { class: "side-prop-label" }, ml = { class: "row-text" }, fl = /* @__PURE__ */ Ht({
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
  setup(a, { emit: e }) {
    const s = a, r = e, p = new Ua(), h = bs(p), _ = et(() => h.value.isDescEditing), I = et(() => h.value.activePopover === "start_date"), A = et(() => h.value.activePopover === "due_date"), z = et(() => h.value.activePopover === "priority"), T = et(() => h.value.activePopover === "labels"), j = et(() => h.value.activePopover === "reminder"), F = W(null), O = W(null);
    let D;
    se(() => {
      as();
      let E = -1;
      D = new ResizeObserver((f) => {
        const y = f[0]?.contentRect.width;
        y !== E && (E = y, x(O.value), x(F.value));
      }), O.value?.parentElement && D.observe(O.value.parentElement);
    }), At(() => {
      D?.disconnect(), p.send({ type: "RESET_ALL" });
    });
    const R = et(() => {
      if (!s.editDescription) return "";
      const E = s.editDescription.replace(/!\[.*?\]\((?:https?:\/\/|data:image\/)[^\s\)]+\)/g, "").trim(), f = document.createElement("template");
      f.innerHTML = ys.renderMarkdown(E);
      const y = /* @__PURE__ */ new Set(["P", "BR", "UL", "OL", "LI", "STRONG", "B", "EM", "I", "DEL", "S", "CODE", "PRE", "BLOCKQUOTE", "A", "SPAN", "DIV", "H1", "H2", "H3", "H4", "HR"]);
      for (const Q of Array.from(f.content.querySelectorAll("*"))) {
        if (!y.has(Q.tagName)) {
          Q.replaceWith(document.createTextNode(Q.textContent || ""));
          continue;
        }
        const It = Q.tagName === "A" ? Q.getAttribute("href") : null;
        for (const Mt of Array.from(Q.attributes)) Q.removeAttribute(Mt.name);
        It && /^(https?:\/\/|mailto:)/i.test(It) && (Q.setAttribute("href", It), Q.setAttribute("target", "_blank"), Q.setAttribute("rel", "noopener noreferrer"));
      }
      return f.innerHTML;
    });
    function C() {
      p.send({ type: "START_DESC_EDIT" }), Rt(() => {
        x(F.value), F.value?.focus();
      });
    }
    function x(E) {
      E && (E.style.height = "auto", E.style.height = E.scrollHeight + "px");
    }
    function G(E) {
      x(E.el);
    }
    function J(E) {
      const f = E.target;
      x(f), r("update:editDescription", f.value), r("scheduleDraftSave", E);
    }
    function H(E) {
      Ke(E) || (Po(E) ? (E.preventDefault(), r("confirmAddSubtask")) : E.key === "Escape" && (E.preventDefault(), r("update:isAddingSubtask", !1)));
    }
    function mt() {
      r("saveTitleAndDesc"), p.send({ type: "FINISH_DESC_EDIT" });
    }
    const at = W(null), B = W(null), P = W(""), lt = W(null), Tt = W(null), v = W(null), V = W([]), c = W(!1), ot = W("");
    let K;
    pt(() => [s.state.taskId, T.value], async (E, f, y) => {
      if (K?.abort(), !T.value) return;
      const Q = new AbortController();
      K = Q, y(() => Q.abort()), V.value = [], c.value = !0, ot.value = "";
      try {
        const It = await rt.getLabels(Q.signal);
        Q.signal.aborted || (V.value = It.map((Mt) => Mt.name));
      } catch {
        Q.signal.aborted || (ot.value = "标签库读取失败，仍可查看本页标签。");
      } finally {
        Q.signal.aborted || (c.value = !1);
      }
    });
    function N() {
      p.send({ type: "OPEN_POPOVER", popover: "reminder" });
    }
    const q = [
      { level: 4, name: "优先级 1", color: "#d1453b" },
      { level: 3, name: "优先级 2", color: "#eb8909" },
      { level: 2, name: "优先级 3", color: "#246fe0" },
      { level: 1, name: "优先级 4", color: "#808080" }
    ];
    function ft(E) {
      switch (E) {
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
    function Ct(E) {
      p.send({ type: "CLOSE_POPOVER" }), r("selectPriority", E);
    }
    const nt = et(() => {
      const E = /* @__PURE__ */ new Set([...V.value, ...s.availableLabels || []]);
      for (const f of s.state.labels || []) E.add(f);
      return Array.from(E);
    }), vt = et(() => {
      const E = P.value.trim().toLowerCase();
      return E ? nt.value.filter((f) => f.toLowerCase().includes(E)) : nt.value;
    });
    function Vt() {
      const E = P.value.trim();
      E && (r("createLabel", E), P.value = "");
    }
    function Nt(E, f) {
      Ye.open(E, f);
    }
    const Qt = W(0);
    function yt() {
      Qt.value++;
    }
    se(() => {
      window.addEventListener("storage", yt), window.addEventListener("todoist-repository-links-changed", yt);
    }), At(() => {
      window.removeEventListener("storage", yt), window.removeEventListener("todoist-repository-links-changed", yt);
    });
    const $t = et(() => (Qt.value, To(s.state.taskId, s.editDescription)));
    function zt(E) {
      Do.open(E);
    }
    function Ft(E, f) {
      if (!E) return "";
      try {
        const y = E.split("-"), Q = parseInt(y[1], 10), It = parseInt(y[2], 10), Mt = f ? ` ${f}` : "";
        return `${Q}月${It}日${Mt}`;
      } catch {
        return E;
      }
    }
    function Zt(E) {
      if (!E) return "";
      try {
        const f = new Date(E);
        return `${f.getMonth() + 1}月${f.getDate()}日 ${String(f.getHours()).padStart(2, "0")}:${String(f.getMinutes()).padStart(2, "0")}`;
      } catch {
        return E;
      }
    }
    function kt(E) {
      if (!E) return "刚刚";
      try {
        const f = new Date(E);
        return `${f.getMonth() + 1}月${f.getDate()}日 ${String(f.getHours()).padStart(2, "0")}:${String(f.getMinutes()).padStart(2, "0")}`;
      } catch {
        return E;
      }
    }
    return (E, f) => a.state.isOpen ? (d(), m("div", Za, [
      t("main", tr, [
        a.state.error ? (d(), m("p", er, g(a.state.error), 1)) : $("", !0),
        $t.value.length ? (d(), m("div", or, [
          (d(!0), m(it, null, ut($t.value, (y) => (d(), m("button", {
            key: y.fullName,
            type: "button",
            class: "inspector-repo-btn",
            title: o(b)("todoist.linkRepoTitle", { name: y.fullName }),
            onClick: (Q) => zt(y.fullName)
          }, [
            f[37] || (f[37] = t("span", { class: "repo-badge-icon" }, "🐙", -1)),
            t("span", nr, g(y.fullName), 1),
            f[38] || (f[38] = t("span", { class: "repo-badge-jump" }, "↗", -1))
          ], 8, sr))), 128))
        ])) : $("", !0),
        t("section", ir, [
          t("div", ar, [
            t("button", {
              type: "button",
              class: Z(["task-complete-circle-btn", { completed: a.isTaskCompleted }]),
              title: o(b)("todoist.toggleComplete"),
              onClick: f[0] || (f[0] = (y) => r("toggleComplete"))
            }, [
              a.isTaskCompleted ? (d(), m("span", lr, "✓")) : $("", !0)
            ], 10, rr),
            t("textarea", {
              value: a.editTitle,
              rows: "1",
              "aria-label": o(b)("todoist.taskTitle"),
              onVnodeMounted: G,
              onVnodeUpdated: G,
              disabled: a.isUploadingImg,
              ref_key: "titleTextareaRef",
              ref: O,
              class: Z(["inspector-input-title", { "title-done": a.isTaskCompleted }]),
              placeholder: o(b)("todoist.taskTitle"),
              onInput: f[1] || (f[1] = (y) => {
                x(y.target), r("update:editTitle", y.target.value), r("scheduleDraftSave", y);
              }),
              onCompositionend: f[2] || (f[2] = (y) => r("scheduleDraftSave", y)),
              onBlur: f[3] || (f[3] = (y) => r("saveTitleAndDesc", y)),
              onKeydown: f[4] || (f[4] = (y) => o(Jt)(y, (Q) => r("saveTitleAndDesc", Q)))
            }, null, 42, dr)
          ])
        ]),
        t("section", {
          class: "inspector-section inspector-desc-section",
          onDragover: f[7] || (f[7] = X((y) => r("dragover"), ["prevent"])),
          onDragleave: f[8] || (f[8] = X((y) => r("dragleave"), ["prevent"])),
          onDrop: f[9] || (f[9] = X((y) => r("dropImage", y), ["prevent"]))
        }, [
          _.value ? (d(), m("textarea", {
            key: 0,
            ref_key: "descTextareaRef",
            ref: F,
            value: a.editDescription,
            class: "desc-inline-editor",
            rows: "1",
            placeholder: o(b)("todoist.taskDesc"),
            disabled: a.isUploadingImg,
            onInput: J,
            onCompositionend: f[5] || (f[5] = (y) => r("scheduleDraftSave", y)),
            onBlur: mt,
            onPaste: f[6] || (f[6] = (y) => r("descPaste", y))
          }, null, 40, cr)) : (d(), m("div", {
            key: 1,
            class: "desc-display-mode",
            role: "button",
            tabindex: "0",
            "aria-label": "编辑描述",
            onClick: C,
            onKeydown: Ve(X(C, ["prevent"]), ["enter"])
          }, [
            a.editDescription ? (d(), m("div", {
              key: 1,
              class: "rendered-markdown",
              innerHTML: R.value
            }, null, 8, mr)) : (d(), m("span", pr, "≡ 描述"))
          ], 40, ur)),
          a.isUploadingImg ? (d(), m("small", fr, "图片上传中…")) : $("", !0),
          a.attachedImages.length ? (d(), m("div", vr, [
            (d(!0), m(it, null, ut(a.attachedImages, (y) => (d(), m("div", {
              key: y.url,
              class: "attached-img-card"
            }, [
              t("button", {
                type: "button",
                class: "attached-img-link",
                onClick: (Q) => Nt(y.url, y.name)
              }, [
                t("img", {
                  src: y.url,
                  alt: y.name,
                  loading: "lazy"
                }, null, 8, hr)
              ], 8, gr),
              t("div", br, [
                t("span", null, g(y.name), 1),
                t("button", {
                  type: "button",
                  title: "移除图片",
                  onClick: (Q) => r("removeAttachedImage", y.url)
                }, "×", 8, yr)
              ])
            ]))), 128))
          ])) : $("", !0)
        ], 32),
        t("section", kr, [
          a.subtasks.length > 0 ? (d(), m("div", wr, [
            (d(!0), m(it, null, ut(a.subtasks, (y) => (d(), m("div", {
              key: y.id,
              class: Z(["subtask-row-item", { done: y.completed }])
            }, [
              t("button", {
                type: "button",
                class: Z(["subtask-check-circle", { checked: y.completed }]),
                onClick: (Q) => r("toggleSubtask", y.id)
              }, [
                y.completed ? (d(), m("span", Dr, "✓")) : $("", !0)
              ], 10, Tr),
              t("span", Cr, g(y.text), 1),
              t("button", {
                type: "button",
                class: "subtask-del-btn",
                title: o(b)("todoist.subtask.delete"),
                onClick: (Q) => r("removeSubtask", y.id)
              }, "×", 8, Sr)
            ], 2))), 128))
          ])) : $("", !0),
          a.isAddingSubtask ? (d(), m("div", _r, [
            t("input", {
              value: a.newSubtaskText,
              type: "text",
              class: "subtask-input-field",
              placeholder: o(b)("todoist.subtask.inputPlaceholder"),
              onInput: f[10] || (f[10] = (y) => r("update:newSubtaskText", y.target.value)),
              onKeydown: H
            }, null, 40, xr),
            t("div", $r, [
              t("button", {
                type: "button",
                class: "btn-subtask-ok",
                onClick: f[11] || (f[11] = (y) => r("confirmAddSubtask"))
              }, g(o(b)("common.add")), 1),
              t("button", {
                type: "button",
                class: "btn-subtask-cancel",
                onClick: f[12] || (f[12] = (y) => r("update:isAddingSubtask", !1))
              }, g(o(b)("common.cancel")), 1)
            ])
          ])) : (d(), m("button", {
            key: 2,
            type: "button",
            class: "inspector-add-subtask-btn",
            onClick: f[13] || (f[13] = (y) => r("update:isAddingSubtask", !0))
          }, [
            f[39] || (f[39] = t("span", { class: "subtask-plus-icon" }, "＋", -1)),
            Wt(" " + g(o(b)("todoist.subtask.add")), 1)
          ]))
        ]),
        (d(), Et(ps, {
          key: a.state.taskId,
          "task-id": a.state.taskId,
          description: a.editDescription,
          title: a.editTitle
        }, null, 8, ["task-id", "description", "title"])),
        t("section", Ir, [
          t("div", Rr, [
            f[40] || (f[40] = t("div", { class: "comment-avatar" }, "💬", -1)),
            t("div", Lr, [
              t("input", {
                value: a.newCommentText,
                type: "text",
                class: "comment-input-field",
                placeholder: o(b)("todoist.comment.placeholder"),
                disabled: a.isSubmittingComment,
                onInput: f[14] || (f[14] = (y) => r("update:newCommentText", y.target.value)),
                onKeydown: f[15] || (f[15] = (y) => o(Jt)(y, () => r("submitComment")))
              }, null, 40, Pr),
              t("button", {
                type: "button",
                class: "comment-clip-btn",
                title: o(b)("todoist.comment.attachPhoto"),
                onClick: f[16] || (f[16] = X((y) => r("triggerFileInput"), ["stop"]))
              }, "📎", 8, Or)
            ]),
            a.newCommentText.trim() ? (d(), m("button", {
              key: 0,
              type: "button",
              class: "comment-submit-btn",
              disabled: a.isSubmittingComment,
              onClick: f[17] || (f[17] = (y) => r("submitComment"))
            }, g(o(b)("todoist.comment.send")), 9, Er)) : $("", !0)
          ]),
          a.state.comments.length > 0 ? (d(), m("div", Ar, [
            (d(!0), m(it, null, ut(a.state.comments, (y) => (d(), m("div", {
              key: y.id,
              class: "comment-item"
            }, [
              f[42] || (f[42] = t("div", { class: "comment-item-avatar" }, "👤", -1)),
              t("div", Mr, [
                t("div", jr, [
                  f[41] || (f[41] = t("span", { class: "comment-author" }, "我", -1)),
                  t("span", Wr, g(kt(y.postedAt)), 1)
                ]),
                t("div", Vr, g(y.content), 1),
                y.attachment?.url ? (d(), m("div", Nr, [
                  t("img", {
                    src: y.attachment.url,
                    alt: "评论图片",
                    class: "comment-thumb-img",
                    onClick: (Q) => Nt(y.attachment.url, y.attachment.name)
                  }, null, 8, zr)
                ])) : $("", !0)
              ])
            ]))), 128))
          ])) : $("", !0)
        ])
      ]),
      t("aside", Ur, [
        t("div", Br, [
          f[44] || (f[44] = t("div", { class: "side-prop-header" }, [
            t("span", { class: "side-prop-label" }, "日期")
          ], -1)),
          t("button", {
            ref_key: "startDateBtnRef",
            ref: at,
            type: "button",
            class: Z(["side-item-row click-row", { active: I.value, filled: !!a.editStartDate }]),
            onClick: f[19] || (f[19] = (y) => o(p).send({ type: "TOGGLE_POPOVER", popover: "start_date" }))
          }, [
            f[43] || (f[43] = t("span", { class: "row-icon" }, "📅", -1)),
            t("span", Gr, g(Ft(a.editStartDate, a.editStartTime) || "安排日期"), 1),
            a.editStartDate ? (d(), m("span", {
              key: 0,
              class: "row-clear-btn",
              title: "清除日期",
              onClick: f[18] || (f[18] = X((y) => r("clearStartDate"), ["stop"]))
            }, "×")) : $("", !0)
          ], 2),
          I.value ? (d(), Et(Be, {
            key: 0,
            "model-value": a.editStartDate,
            "time-value": a.editStartTime,
            "anchor-el": at.value,
            "onUpdate:modelValue": f[20] || (f[20] = (y) => r("update:editStartDate", y)),
            "onUpdate:timeValue": f[21] || (f[21] = (y) => r("update:editStartTime", y)),
            onChange: f[22] || (f[22] = (y) => r("startChange")),
            onClose: f[23] || (f[23] = (y) => o(p).send({ type: "CLOSE_POPOVER" }))
          }, null, 8, ["model-value", "time-value", "anchor-el"])) : $("", !0)
        ]),
        t("div", Hr, [
          f[46] || (f[46] = t("div", { class: "side-prop-header" }, [
            t("span", { class: "side-prop-label" }, "截止期限")
          ], -1)),
          t("button", {
            ref_key: "dueDateBtnRef",
            ref: B,
            type: "button",
            class: Z(["side-item-row click-row", { active: A.value, filled: !!a.editDueDate }]),
            onClick: f[25] || (f[25] = (y) => o(p).send({ type: "TOGGLE_POPOVER", popover: "due_date" }))
          }, [
            f[45] || (f[45] = t("span", { class: "row-icon" }, "▣", -1)),
            t("span", Fr, g(Ft(a.editDueDate, a.editDueTime) || o(b)("todoist.prop.setDueDate")), 1),
            a.editDueDate ? (d(), m("span", {
              key: 0,
              class: "row-clear-btn",
              title: o(b)("todoist.prop.clearDueDate"),
              onClick: f[24] || (f[24] = X((y) => r("clearDueDate"), ["stop"]))
            }, "×", 8, Kr)) : $("", !0)
          ], 2),
          A.value ? (d(), Et(Be, {
            key: 0,
            "model-value": a.editDueDate,
            "time-value": a.editDueTime,
            "anchor-el": B.value,
            "onUpdate:modelValue": f[26] || (f[26] = (y) => r("update:editDueDate", y)),
            "onUpdate:timeValue": f[27] || (f[27] = (y) => r("update:editDueTime", y)),
            onChange: f[28] || (f[28] = (y) => r("dueChange")),
            onClose: f[29] || (f[29] = (y) => o(p).send({ type: "CLOSE_POPOVER" }))
          }, null, 8, ["model-value", "time-value", "anchor-el"])) : $("", !0)
        ]),
        t("div", Yr, [
          t("span", qr, g(o(b)("todoist.prop.priority")), 1),
          t("button", {
            ref_key: "priorityBtnRef",
            ref: v,
            type: "button",
            class: "side-item-row",
            onClick: f[30] || (f[30] = (y) => o(p).send({ type: "TOGGLE_POPOVER", popover: "priority" }))
          }, [
            t("span", {
              style: bt({ color: ft(a.state.priority) })
            }, "⚑", 4),
            t("span", Xr, "P" + g(5 - a.state.priority), 1),
            f[47] || (f[47] = t("span", null, "⌄", -1))
          ], 512),
          z.value ? (d(), Et(Ue, {
            key: 0,
            anchor: v.value,
            onClose: f[31] || (f[31] = (y) => o(p).send({ type: "CLOSE_POPOVER" }))
          }, {
            default: ne(() => [
              t("div", Jr, [
                (d(), m(it, null, ut(q, (y) => t("button", {
                  key: y.level,
                  type: "button",
                  disabled: !!o(Y).pendingWrites,
                  onClick: (Q) => Ct(y.level)
                }, [
                  t("span", {
                    style: bt({ color: y.color })
                  }, "⚑", 4),
                  Wt(" " + g(y.name) + " ", 1),
                  a.state.priority === y.level ? (d(), m("span", Zr, "✓")) : $("", !0)
                ], 8, Qr)), 64))
              ])
            ]),
            _: 1
          }, 8, ["anchor"])) : $("", !0)
        ]),
        t("div", tl, [
          t("span", el, g(o(b)("todoist.prop.labels")), 1),
          t("button", {
            ref_key: "labelsBtnRef",
            ref: lt,
            type: "button",
            class: "side-item-row",
            onClick: f[32] || (f[32] = (y) => o(p).send({ type: "TOGGLE_POPOVER", popover: "labels" }))
          }, [
            t("span", ol, g(a.state.labels.join("、") || o(b)("todoist.prop.addLabels")), 1),
            f[48] || (f[48] = t("span", null, "＋", -1))
          ], 512),
          T.value ? (d(), Et(Ue, {
            key: 0,
            anchor: lt.value,
            onClose: f[35] || (f[35] = (y) => o(p).send({ type: "CLOSE_POPOVER" }))
          }, {
            default: ne(() => [
              t("div", sl, [
                Ot(t("input", {
                  "onUpdate:modelValue": f[33] || (f[33] = (y) => P.value = y),
                  placeholder: o(b)("todoist.prop.searchOrCreateLabel"),
                  "aria-label": o(b)("todoist.prop.searchLabelAria"),
                  onKeydown: f[34] || (f[34] = (y) => o(Jt)(y, Vt))
                }, null, 40, nl), [
                  [qt, P.value]
                ]),
                c.value ? (d(), m("small", il, g(o(b)("todoist.prop.readingLabels")), 1)) : $("", !0),
                ot.value ? (d(), m("p", al, g(ot.value), 1)) : $("", !0),
                t("div", rl, [
                  (d(!0), m(it, null, ut(vt.value, (y) => (d(), m("label", {
                    key: y,
                    class: "label-option-row"
                  }, [
                    t("span", null, "◇ " + g(y), 1),
                    t("input", {
                      type: "checkbox",
                      checked: a.state.labels.includes(y),
                      disabled: !!o(Y).pendingWrites,
                      onChange: (Q) => r("toggleLabelSelect", y)
                    }, null, 40, ll)
                  ]))), 128))
                ]),
                P.value.trim() && !nt.value.includes(P.value.trim()) ? (d(), m("button", {
                  key: 2,
                  type: "button",
                  disabled: !!o(Y).pendingWrites,
                  onClick: Vt
                }, g(o(b)("todoist.prop.createLabelBtn", { name: P.value.trim() })), 9, dl)) : $("", !0),
                !c.value && !vt.value.length && !P.value ? (d(), m("small", cl, g(o(b)("todoist.prop.noLabels")), 1)) : $("", !0)
              ])
            ]),
            _: 1
          }, 8, ["anchor"])) : $("", !0)
        ]),
        t("div", ul, [
          t("span", pl, [
            Wt(g(o(b)("todoist.prop.reminder")) + " ", 1),
            t("small", null, g(o(b)("todoist.prop.localOnly")), 1)
          ]),
          t("button", {
            ref_key: "reminderBtnRef",
            ref: Tt,
            type: "button",
            class: "side-item-row",
            onClick: N
          }, [
            t("span", ml, g(Zt(a.state.reminderTime) || o(b)("todoist.prop.addReminder")), 1),
            f[49] || (f[49] = t("span", null, "＋", -1))
          ], 512),
          j.value ? (d(), Et(Qa, {
            key: 0,
            anchor: Tt.value,
            "task-id": a.state.taskId,
            value: a.state.reminderTime,
            "task-date": a.editStartDate || a.editDueDate,
            "task-time": a.editStartTime || a.editDueTime,
            onClose: f[36] || (f[36] = (y) => o(p).send({ type: "CLOSE_POPOVER" }))
          }, null, 8, ["anchor", "task-id", "value", "task-date", "task-time"])) : $("", !0)
        ])
      ])
    ])) : $("", !0);
  }
}), vl = /* @__PURE__ */ ie(fl, [["__scopeId", "data-v-b5062f07"]]), gl = { class: "inspector-title-row" }, hl = ["title", "aria-label"], bl = ["disabled"], yl = ["href"], kl = "todoistInspectorPositionV2", wl = /* @__PURE__ */ Ht({
  __name: "TodoistInspectorDrawer",
  setup(a) {
    const e = hs({ role: "modal", active: !0, radius: 10 }), s = w, r = et(() => Pt.get(s.taskId)), p = et(() => r.value?.status === "failed" ? "保存未确认" : r.value?.status === "saving" ? "正在保存…" : j.value.trim() ? "有未保存的修改" : "标题不能为空，尚未保存"), h = et(() => [
      p.value,
      r.value?.status === "failed" ? r.value.error : "",
      "刷新或关闭浏览器标签页会丢失未保存草稿。"
    ].filter(Boolean).join("；")), {
      panelRef: _,
      headerRef: I,
      initialStyle: A,
      onHeaderPointerDown: z,
      onResizePointerDown: T
    } = wo({
      windowId: "todoist-inspector",
      storageKey: kl,
      defaultWidth: 720,
      defaultHeight: 480,
      defaultLeft: typeof window < "u" ? Math.max(16, window.innerWidth - 760) : 700,
      defaultTop: 76,
      minWidth: 340,
      minHeight: 300,
      active: () => s.isOpen && Y.active
    }), j = W(""), F = W(""), O = W(""), D = W(""), R = W(""), C = W(""), x = W("idle"), G = et(() => x.value === "uploading_img"), J = et(() => x.value === "submitting_comment"), H = W(!1), mt = W(null), at = W(!1), B = W(""), P = W(""), lt = et(() => {
      const S = s.description || "", k = [], L = S.split(`
`);
      let gt = 0;
      for (const St of L) {
        const ht = St.match(/^\s*-\s*\[([ xX])\]\s+(.+)$/);
        ht && k.push({
          id: `st_${gt++}`,
          completed: ht[1].toLowerCase() === "x",
          text: ht[2].trim()
        });
      }
      return k;
    }), Tt = et(() => lt.value.filter((S) => S.completed).length);
    function v(S) {
      const gt = (s.description || "").split(`
`).filter((te) => !te.match(/^\s*-\s*\[([ xX])\]/)), St = S.map((te) => `- [${te.completed ? "x" : " "}] ${te.text}`), ht = [...gt, ...St].join(`
`).trim();
      F.value = ht.replace(/!\[.*?\]\((?:https?:\/\/|data:image\/)[^\s\)]+\)/g, "").trim(), ct.saveTitleAndDesc(j.value, ht);
    }
    function V() {
      if (!B.value.trim()) return;
      const S = [...lt.value, {
        id: `st_${Date.now()}`,
        text: B.value.trim(),
        completed: !1
      }];
      B.value = "", at.value = !1, v(S);
    }
    function c(S) {
      const k = lt.value.map((L) => L.id === S ? { ...L, completed: !L.completed } : L);
      v(k);
    }
    function ot(S) {
      const k = lt.value.filter((L) => L.id !== S);
      v(k);
    }
    const K = et(() => {
      for (const S of wt.columns || []) {
        const k = S.tasks.find((L) => L.id === s.taskId);
        if (k) return !!k.completed;
      }
      return !1;
    });
    async function N() {
      for (const S of wt.columns || []) {
        const k = S.tasks.find((L) => L.id === s.taskId);
        if (k) {
          const L = !k.completed;
          k.completed = L, k._taskRaw && (k._taskRaw.checked = L);
          try {
            await rt.toggleTaskCompletion(k.id, L);
          } catch {
            k.completed = !L, k._taskRaw && (k._taskRaw.checked = !L), s.error = "完成状态保存未确认，请刷新核对。";
          }
          break;
        }
      }
    }
    function q(S) {
      ct.setPriority(S);
    }
    function ft(S) {
      ct.toggleLabel(S);
    }
    function Ct(S) {
      ct.toggleLabel(S);
    }
    async function nt(S) {
      S.trim() && (s.labels.includes(S.trim()) || await ct.createAndAttachLabel(S.trim()));
    }
    async function vt() {
      if (!P.value.trim() || x.value !== "idle") return;
      const S = P.value.trim();
      x.value = "submitting_comment";
      try {
        await ct.addComment(S), P.value = "";
      } finally {
        x.value = "idle";
      }
    }
    pt(() => s.title, (S) => {
      j.value = S || "";
    }, { immediate: !0 }), pt(() => s.description, (S) => {
      F.value = (S || "").replace(/!\[.*?\]\((?:https?:\/\/|data:image\/)[^\s\)]+\)/g, "").trim();
    }, { immediate: !0 }), pt(() => s.startDate, (S) => {
      O.value = S || "";
    }, { immediate: !0 }), pt(() => s.startTime, (S) => {
      D.value = S || "";
    }, { immediate: !0 }), pt(() => s.dueDate, (S) => {
      R.value = S || "";
    }, { immediate: !0 }), pt(() => s.dueTime, (S) => {
      C.value = S || "";
    }, { immediate: !0 });
    function Vt() {
      const S = /* @__PURE__ */ new Date();
      return `${S.getFullYear()}-${String(S.getMonth() + 1).padStart(2, "0")}-${String(S.getDate()).padStart(2, "0")}`;
    }
    function Nt() {
      D.value && !O.value && (O.value = Vt()), ct.setStartDateAndTime(O.value, D.value);
    }
    function Qt() {
      D.value = "", Nt();
    }
    function yt() {
      O.value = "", D.value = "", Nt();
    }
    function $t() {
      C.value && !R.value && (R.value = Vt()), ct.setDueDateAndTime(R.value, C.value);
    }
    function zt() {
      C.value = "", $t();
    }
    function Ft() {
      R.value = "", C.value = "", $t();
    }
    const Zt = et(() => {
      const S = [], k = /* @__PURE__ */ new Set(), L = s.description || "", gt = /!\[([^\]]*)\]\(((?:https?:\/\/|data:image\/)[^\s\)]+)\)/g;
      let St;
      for (; (St = gt.exec(L)) !== null; ) {
        const ht = St[2];
        k.add(ht), S.push({
          name: St[1] || "任务照片",
          url: ht
        });
      }
      for (const ht of s.commentAttachments || [])
        k.has(ht.url) || (k.add(ht.url), S.push(ht));
      return S;
    });
    let kt, E;
    function f() {
      const S = (s.description.match(/!\[.*?\]\((?:https?:\/\/|data:image\/)[^\s\)]+\)/g) || []).join(`

`), k = [F.value.trim(), S].filter(Boolean);
      return {
        taskId: s.taskId,
        title: j.value,
        description: k.join(`

`)
      };
    }
    function y() {
      clearTimeout(kt), kt = void 0;
      const S = E;
      if (E = void 0, S?.taskId && S.title.trim())
        return ct.saveTitleAndDesc(S.title, S.description, S.taskId);
    }
    function Q(S) {
      S && ze(S) || (E = f(), ct.stageTitleDraft(E.taskId, E.title, E.description), clearTimeout(kt), kt = setTimeout(y, 800));
    }
    pt(() => s.taskId, () => y(), { flush: "sync" });
    function It() {
      y(), ct.close();
    }
    function Mt(S) {
      S && ze(S) || y();
    }
    function ke() {
      E = f(), y();
    }
    function we(S) {
      const k = Kt(S);
      k && (S.preventDefault(), S.stopPropagation(), Yt(k));
    }
    function Te() {
      Y.active && mt.value?.click();
    }
    async function De(S) {
      const k = S.target;
      if (!Y.active) {
        k.value = "";
        return;
      }
      const L = k.files?.[0];
      L && await Yt(L), k.value = "";
    }
    async function Ce(S) {
      H.value = !1;
      const k = S.dataTransfer?.files?.[0];
      k && (k.type.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp)$/i.test(k.name)) && await Yt(k);
    }
    function Kt(S) {
      const k = S.clipboardData;
      if (!k) return null;
      if (k.files && k.files.length > 0)
        for (let L = 0; L < k.files.length; L++) {
          const gt = k.files[L];
          if (gt.type.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(gt.name))
            return gt;
        }
      if (k.items && k.items.length > 0)
        for (let L = 0; L < k.items.length; L++) {
          const gt = k.items[L];
          if (gt.type.includes("image")) {
            const St = gt.getAsFile();
            if (St) return St;
          }
        }
      return null;
    }
    async function Yt(S) {
      if (x.value !== "idle" || !Y.active || !s.taskId) return;
      const k = s.taskId;
      x.value = "uploading_img";
      try {
        if (await y(), s.taskId !== k || !s.isOpen || !Y.active) return;
        await ct.attachImageToTask(S);
      } catch (L) {
        s.taskId === k && (s.error = L instanceof Error ? L.message : "上传失败");
      } finally {
        x.value = "idle";
      }
    }
    function Se(S) {
      const k = Kt(S);
      k && (S.preventDefault(), Yt(k));
    }
    function ae(S) {
      if (!s.isOpen || !Y.active) return;
      const k = Kt(S);
      k && (S.preventDefault(), S.stopPropagation(), Yt(k));
    }
    pt(() => Y.active, (S) => {
      window.removeEventListener("paste", ae, { capture: !0 }), S && window.addEventListener("paste", ae, { capture: !0 });
    }, { immediate: !0, flush: "sync" }), At(() => {
      y(), window.removeEventListener("paste", ae, { capture: !0 });
    });
    async function pe(S) {
      const k = s.description || "", L = S.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), gt = k.replace(new RegExp(`!\\[[^\\]]*\\]\\(${L}\\)`, "g"), "").trim();
      await ct.saveTitleAndDesc(s.title, gt);
    }
    return (S, k) => Ot((d(), m("aside", {
      ref_key: "panelRef",
      ref: _,
      class: Z(["todoist-inspector-window", o(e).class]),
      style: bt([o(e).style, o(A)]),
      "aria-label": "Todoist 任务属性独立窗口",
      onPaste: Se
    }, [
      t("header", {
        ref_key: "headerRef",
        ref: I,
        class: "inspector-header",
        onPointerdown: k[2] || (k[2] = (L) => o(z)(L))
      }, [
        t("div", gl, [
          k[18] || (k[18] = t("span", { class: "inspector-badge" }, "任务属性", -1)),
          r.value ? (d(), m("div", {
            key: 0,
            class: "inspector-save-status no-drag",
            onPointerdown: k[0] || (k[0] = X(() => {
            }, ["stop"]))
          }, [
            t("span", {
              class: "inspector-save-text",
              role: "status",
              "aria-live": "polite",
              title: h.value,
              "aria-label": h.value
            }, g(p.value), 9, hl),
            r.value.status !== "saving" ? (d(), m("button", {
              key: 0,
              type: "button",
              disabled: o(s).saving || !j.value.trim(),
              onClick: X(ke, ["stop"])
            }, g(r.value.status === "failed" ? "重试保存" : "保存草稿"), 9, bl)) : $("", !0)
          ], 32)) : $("", !0),
          o(s).url ? (d(), m("a", {
            key: 1,
            href: o(s).url,
            target: "_blank",
            rel: "noreferrer",
            class: "inspector-external-link",
            title: "在 Todoist 官方网页中打开"
          }, "在 Todoist 中打开 ↗", 8, yl)) : $("", !0)
        ]),
        t("button", {
          type: "button",
          class: "inspector-close-btn no-drag",
          "aria-label": "收起拓展栏",
          title: "关闭浮窗 (Esc)",
          onPointerdown: k[1] || (k[1] = X(() => {
          }, ["stop"])),
          onClick: X(It, ["stop"])
        }, [
          Bt(gs, {
            name: "close",
            size: 15
          })
        ], 32)
      ], 544),
      o(s).isOpen ? (d(), Et(vl, {
        key: o(s).taskId,
        state: o(s),
        "edit-title": j.value,
        "onUpdate:editTitle": k[3] || (k[3] = (L) => j.value = L),
        "edit-description": F.value,
        "onUpdate:editDescription": k[4] || (k[4] = (L) => F.value = L),
        "edit-start-date": O.value,
        "onUpdate:editStartDate": k[5] || (k[5] = (L) => O.value = L),
        "edit-start-time": D.value,
        "onUpdate:editStartTime": k[6] || (k[6] = (L) => D.value = L),
        "edit-due-date": R.value,
        "onUpdate:editDueDate": k[7] || (k[7] = (L) => R.value = L),
        "edit-due-time": C.value,
        "onUpdate:editDueTime": k[8] || (k[8] = (L) => C.value = L),
        "is-uploading-img": G.value,
        "is-drag-over": H.value,
        "is-task-completed": K.value,
        subtasks: lt.value,
        "completed-subtasks-count": Tt.value,
        "is-adding-subtask": at.value,
        "onUpdate:isAddingSubtask": k[9] || (k[9] = (L) => at.value = L),
        "new-subtask-text": B.value,
        "onUpdate:newSubtaskText": k[10] || (k[10] = (L) => B.value = L),
        "new-comment-text": P.value,
        "onUpdate:newCommentText": k[11] || (k[11] = (L) => P.value = L),
        "is-submitting-comment": J.value,
        "attached-images": Zt.value,
        "available-labels": o(wt).availableLabels || [],
        onScheduleDraftSave: Q,
        onSaveTitleAndDesc: Mt,
        onToggleComplete: N,
        onTriggerFileInput: Te,
        onDragover: k[12] || (k[12] = (L) => H.value = !0),
        onDragleave: k[13] || (k[13] = (L) => H.value = !1),
        onDropImage: Ce,
        onDescPaste: we,
        onRemoveAttachedImage: pe,
        onToggleSubtask: c,
        onRemoveSubtask: ot,
        onConfirmAddSubtask: V,
        onSubmitComment: vt,
        onStartChange: Nt,
        onClearStartDate: yt,
        onClearStartTime: Qt,
        onDueChange: $t,
        onClearDueDate: Ft,
        onClearDueTime: zt,
        onSelectPriority: q,
        onToggleLabelSelect: ft,
        onRemoveLabel: Ct,
        onCreateLabel: nt
      }, null, 8, ["state", "edit-title", "edit-description", "edit-start-date", "edit-start-time", "edit-due-date", "edit-due-time", "is-uploading-img", "is-drag-over", "is-task-completed", "subtasks", "completed-subtasks-count", "is-adding-subtask", "new-subtask-text", "new-comment-text", "is-submitting-comment", "attached-images", "available-labels"])) : $("", !0),
      t("input", {
        ref_key: "fileInputRef",
        ref: mt,
        type: "file",
        accept: "image/*",
        style: { display: "none" },
        onChange: De
      }, null, 544),
      t("i", {
        class: "todoist-resize-handle todoist-resize-n",
        "data-resize-edge": "n",
        "aria-hidden": "true",
        onPointerdown: k[14] || (k[14] = (L) => o(T)(L, "n"))
      }, null, 32),
      t("i", {
        class: "todoist-resize-handle todoist-resize-e",
        "data-resize-edge": "e",
        "aria-hidden": "true",
        onPointerdown: k[15] || (k[15] = (L) => o(T)(L, "e"))
      }, null, 32),
      t("i", {
        class: "todoist-resize-handle todoist-resize-s",
        "data-resize-edge": "s",
        "aria-hidden": "true",
        onPointerdown: k[16] || (k[16] = (L) => o(T)(L, "s"))
      }, null, 32),
      t("i", {
        class: "todoist-resize-handle todoist-resize-w",
        "data-resize-edge": "w",
        "aria-hidden": "true",
        onPointerdown: k[17] || (k[17] = (L) => o(T)(L, "w"))
      }, null, 32)
    ], 38)), [
      [Ne, o(s).isOpen]
    ]);
  }
}), Tl = /* @__PURE__ */ ie(wl, [["__scopeId", "data-v-3f5ce6da"]]), Dl = { class: "vue-todoist-workspace-wrapper" }, Cl = ["aria-label"], Sl = { class: "todoist-head-title-wrap" }, _l = { id: "todoist-workspace-title" }, xl = ["aria-label"], $l = ["title"], Il = {
  class: "muted small",
  role: "status"
}, Rl = ["title", "aria-expanded"], Ll = ["title"], Pl = ["title"], Ol = {
  key: 1,
  class: "todoist-workspace-main-wrap"
}, El = { class: "todoist-workspace-cal-area" }, Al = { class: "todoist-workspace-task-area" }, Ml = "todoistWorkspacePosition", ad = /* @__PURE__ */ Ht({
  __name: "TodoistWorkspace",
  props: {
    embedded: { type: Boolean, default: !1 }
  },
  setup(a) {
    const { style: e, media: s } = ws("todoist"), r = a, p = W(!1), h = qo(() => import("./TodoistAccountSettings-CDXGhS_b.js")), _ = W(!1), I = W(!1), A = W(!document.hidden), z = W(!1), T = et(() => Y.visible && A.value);
    Y.session++, Y.active = T.value, Lo(
      () => T.value && !wt.movingTaskId,
      oe,
      () => tt.loadWorkspace(void 0, void 0, !0)
    );
    let j = !1;
    const F = W(null), O = es;
    function D() {
      R.value && (R.value.style.removeProperty("width"), R.value.style.removeProperty("height"), R.value.style.removeProperty("left"), R.value.style.removeProperty("top"), R.value.style.removeProperty("right"), R.value.style.removeProperty("bottom"), R.value.style.removeProperty("margin"), R.value.style.removeProperty("transform"));
    }
    pt(() => Y.visible, (K) => {
      K && (O.isOpen = !0, Y.active = A.value, A.value && (j = !0, tt.loadWorkspace()));
    }, { immediate: !0 });
    const {
      panelRef: R,
      headerRef: C,
      initialStyle: x,
      stopInteractions: G,
      onHeaderPointerDown: J,
      onResizePointerDown: H,
      bringToFront: mt
    } = wo({
      windowId: "todoist",
      storageKey: Ml,
      defaultWidth: 980,
      defaultHeight: 640,
      defaultLeft: Math.max(340, typeof window < "u" ? Math.floor(window.innerWidth - 1e3) : 480),
      defaultTop: 68,
      minWidth: 520,
      minHeight: 380,
      active: () => T.value
    }), at = () => R.value;
    function B() {
      oe(), os(), _o(), ct.cancelReads(), G(), window.removeEventListener("keydown", Tt);
    }
    const P = Qo(B);
    function lt() {
      A.value = !document.hidden;
    }
    function Tt(K) {
      K.key === "Escape" && w.isOpen && (K.preventDefault(), K.stopPropagation(), ct.close());
    }
    pt(T, (K) => {
      Y.active = K, K ? (window.addEventListener("keydown", Tt), j || (j = !0, tt.loadWorkspace()), Rt(() => {
        T.value && mt();
      })) : B();
    }, { flush: "sync" }), pt(_, (K) => {
      K && (I.value = !0);
    }), pt([T, p, ro], ([K, N, q]) => {
      if (!(!K || !N || !q) && (ro.value = null, rs("todoist") === q.transition)) {
        if (Y.pendingWrites || w.isOpen && w.taskId !== q.id) {
          ks.show({ appName: "Todoist", title: b("todoist.retainDetailTitle"), message: b("todoist.retainDetailMsg"), showActions: !1 });
          return;
        }
        w.isOpen && w.taskId === q.id || ct.openTask(q.id);
      }
    }, { flush: "post" }), se(() => {
      p.value = !0, z.value && Rt(D), ge.register({ id: "todoist", title: "Todoist", icon: "✅", getElement: at }), document.addEventListener("visibilitychange", lt), T.value && (window.addEventListener("keydown", Tt), j || (j = !0, tt.loadWorkspace()), Oe.refresh());
    }), At(() => {
      Zo(), P(), document.removeEventListener("visibilitychange", lt), ge.unregister("todoist", at), ct.close(), Object.assign(w, { title: "", description: "", taskId: "", comments: [], availableLabels: [], labels: [], error: "" }), tt.updateState({ loading: !1, addingSection: !1, activeComposerSectionId: null }), io.updateState({ title: b("todoist.inbox"), isSaving: !1, isCalendarOpen: !0, isLabelPopoverOpen: !1 }), Oe.update([]);
    });
    function v() {
      io.toggleCalendar();
    }
    function V() {
      tt.updateState({ accountConfigured: !0 }), T.value && (tt.loadWorkspace(void 0, void 0, !0), Oe.refresh(!0));
    }
    function c() {
      ge.minimize("todoist");
    }
    function ot() {
      Y.visible = !1, O.isOpen = !1, ge.close("todoist");
    }
    return (K, N) => (d(), m("div", Dl, [
      Ot(t("section", {
        id: "todoist-workspace",
        ref_key: "panelRef",
        ref: R,
        class: "card wide todoist-workspace",
        style: bt(r.embedded ? void 0 : o(x)),
        "aria-label": o(b)("todoist.workspaceAria")
      }, [
        t("header", {
          ref_key: "headerRef",
          ref: C,
          class: "todoist-workspace-head",
          onPointerdown: N[4] || (N[4] = (q) => !r.embedded && o(J)(q))
        }, [
          t("div", Sl, [
            N[10] || (N[10] = t("span", {
              class: "todoist-mark",
              "aria-hidden": "true"
            }, "✓", -1)),
            t("h2", _l, g(o(O).title), 1)
          ]),
          t("nav", {
            id: "todoist-view-tabs",
            class: "todoist-view-tabs",
            "aria-label": o(b)("todoist.viewAria")
          }, [
            Bt(Ms)
          ], 8, xl),
          t("button", {
            id: "todoist-calendar-toggle-btn",
            class: Z(["todoist-shelf-tool todoist-calendar-toggle-btn", { on: o(O).isCalendarOpen }]),
            type: "button",
            title: o(b)("todoist.calendarToggleTitle"),
            onClick: v
          }, " 📅 " + g(o(b)("todoist.calendar")), 11, $l),
          N[11] || (N[11] = t("span", { class: "grow" }, null, -1)),
          t("span", Il, g(o(Y).pendingWrites ? o(b)("todoist.pendingWrites") : o(b)("todoist.idleStatus")), 1),
          t("button", {
            id: "todoist-settings-open",
            ref_key: "accountSettingsButton",
            ref: F,
            type: "button",
            class: "no-drag",
            title: o(b)("todoist.settingsTitle"),
            "aria-expanded": _.value,
            onClick: N[0] || (N[0] = X((q) => _.value = !_.value, ["stop"]))
          }, " ⚙️ ", 8, Rl),
          I.value ? (d(), Et(o(h), {
            key: 0,
            visible: T.value && _.value,
            anchor: F.value,
            onClose: N[1] || (N[1] = (q) => _.value = !1),
            onAccountSaved: V
          }, null, 8, ["visible", "anchor"])) : $("", !0),
          r.embedded ? $("", !0) : (d(), m("button", {
            key: 1,
            id: "todoist-workspace-minimize",
            class: "no-drag",
            type: "button",
            title: o(b)("todoist.minimizeHint"),
            onPointerdown: N[2] || (N[2] = X(() => {
            }, ["stop"])),
            onClick: X(c, ["stop"])
          }, " − ", 40, Ll)),
          r.embedded ? $("", !0) : (d(), m("button", {
            key: 2,
            id: "todoist-workspace-close",
            class: "no-drag",
            type: "button",
            title: o(b)("todoist.closeHint"),
            onPointerdown: N[3] || (N[3] = X(() => {
            }, ["stop"])),
            onClick: X(ot, ["stop"])
          }, " ✕ ", 40, Pl))
        ], 544),
        o(wt).accountConfigured === !1 ? (d(), Et(ls, {
          key: 0,
          icon: "✅",
          title: o(b)("todoist.tokenMissingTitle"),
          description: o(b)("todoist.tokenMissingDesc"),
          "secondary-url": "https://app.todoist.com/app/settings/integrations/developer",
          "secondary-label": o(b)("todoist.getToken"),
          onConfigure: N[5] || (N[5] = (q) => _.value = !0)
        }, null, 8, ["title", "description", "secondary-label"])) : (d(), m("div", Ol, [
          Ot(t("div", El, [
            Bt(On)
          ], 512), [
            [Ne, o(O).isCalendarOpen]
          ]),
          t("div", Al, [
            Bt(za, {
              embedded: r.embedded,
              style: bt(o(e)),
              class: Z({ "has-workspace-wallpaper": !!o(e) })
            }, {
              wallpaper: ne(() => [
                Bt(Ts, { media: o(s) }, null, 8, ["media"])
              ]),
              _: 1
            }, 8, ["embedded", "style", "class"])
          ])
        ])),
        Bt(Tl),
        N[12] || (N[12] = t("div", {
          id: "todoist-toast-container",
          class: "todoist-toast-container",
          "aria-live": "polite"
        }, null, -1)),
        !z.value && !r.embedded ? (d(), m(it, { key: 2 }, [
          t("i", {
            class: "todoist-resize-handle todoist-resize-n",
            "data-resize-edge": "n",
            "aria-hidden": "true",
            onPointerdown: N[6] || (N[6] = (q) => o(H)(q, "n"))
          }, null, 32),
          t("i", {
            class: "todoist-resize-handle todoist-resize-e",
            "data-resize-edge": "e",
            "aria-hidden": "true",
            onPointerdown: N[7] || (N[7] = (q) => o(H)(q, "e"))
          }, null, 32),
          t("i", {
            class: "todoist-resize-handle todoist-resize-s",
            "data-resize-edge": "s",
            "aria-hidden": "true",
            onPointerdown: N[8] || (N[8] = (q) => o(H)(q, "s"))
          }, null, 32),
          t("i", {
            class: "todoist-resize-handle todoist-resize-w",
            "data-resize-edge": "w",
            "aria-hidden": "true",
            onPointerdown: N[9] || (N[9] = (q) => o(H)(q, "w"))
          }, null, 32)
        ], 64)) : $("", !0)
      ], 12, Cl), [
        [Ne, o(Y).visible]
      ])
    ]));
  }
});
export {
  ad as _
};
