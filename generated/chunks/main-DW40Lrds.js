import { b as Po, a as ln, s as rr, c as sr, d as yi, e as cn, p as io, S as dn, u as He, f as ar, g as lr, i as cr, h as dr } from "./drawer-store-CsM1Xm5U.js";
import { t as m, c as Ze, o as un, _ as We, i as pn, e as ur } from "./_plugin-vue_export-helper-C2nGjmsA.js";
/* empty css                */
import { c as bi, r as ue, a as Tt, w as et, b as j, d as se, o as Fe, e as mt, f as p, g as v, u as r, t as g, F as Q, h as n, i as Ce, j as P, k as z, n as ye, l as ie, T as ht, m as Be, p as Do, v as ki, q as ne, s as Y, x as ct, y as qt, z as Qt, A as G, B as ui, C as To, D as Ot, E as Rt, G as J, H as Me, I as hn, J as pr, K as hr } from "./vendor-vue-CDQTI_pw.js";
import { n as de, a as no } from "./store-Bxhyr6qO.js";
import { s as Go, b as Pi, a as mr } from "./history-contract-DZ4kPpbK.js";
import { h as Qe, i as fr, a as ee } from "./store-ChUTds8V.js";
import { n as Zt, m as lt, f as dt, a as gr, s as mn, b as Et, c as ro } from "./store-k69o2OC2.js";
import { g as fn, a as gn, b as wn, c as ut, d as Yt, e as je, f as Ge, h as ge, i as wr, j as $t, k as jt, l as vr } from "./github.service-CwAyYEAa.js";
import { c as yr, t as br, a as kr, b as _r, d as Cr, e as xr } from "./calendar.service-Dw6SkFtD.js";
import { W as $o, b as Sr } from "./wallpaper.service-DvbIHOBU.js";
import { w as $e, s as _i, P as Tr, i as Lo, D as qo, a as Di, g as Oe, p as $r, L as Lr, b as gt, c as Ir, d as Mr, e as kt, l as vn } from "./window-manager.store-C3q1GGxz.js";
import { s as St } from "./store-C_scyq-g.js";
import { b as Xt, a as yn, c as Er, d as Ar } from "./up-group-manager-store-BdiKMSey.js";
import { b as Bi } from "./bilibili.service-Brip_1AT.js";
import { biliMiniPlayerController as bo, biliMiniPlayerState as Wr } from "./mini-player-store-DKYv2z8A.js";
import { biliMessagePanelController as bt, biliMessagePanelState as Pr } from "./message-panel-store-DjeGKbL6.js";
import { r as Dr, a as zt } from "./radio-player-Bys2shmU.js";
import { s as Br, a as Rr } from "./stickers.service-C_zvKQDc.js";
import { a as Ci, b as Nr } from "./store-1dpGjiUr.js";
import { w as wt, h as Or, r as pi } from "./storage-repo-CeKQXDMh.js";
import { a as bn, b as Fr } from "./aihot.service-D0nXaqSw.js";
import { g as kn, T as Hr, i as jr, a as zr, b as Vr, c as Kr, G as Ur, d as Gr } from "./github-task-modal-store-BvGwWpSt.js";
import { fullscreenCardsController as _t } from "./fullscreen-cards.store-BMJAsPu0.js";
import { g as qr, L as Io } from "./LauncherTileContent-C-YjcdO_.js";
import { k as Yr, m as Xr } from "./core-utils-KTt-RZby.js";
import { s as Jr } from "./runtime-protocol-C_r09aKr.js";
import { C as _n, e as Qr } from "./view-styles-B9P0yv1L.js";
import Zr from "./LauncherBookGuideDialog-BLhwzQKJ.js";
import { u as es } from "./InlineEditStatus.vue_vue_type_style_index_0_scoped_c63d0c6d_lang-Db4hlMrS.js";
import { d as nt } from "./resilient-async-component-CDHnZVNk.js";
import { g as ts, a as os } from "./repo-detail-store-C_T1YnQV.js";
import { e as is } from "./origin-permissions-B9FToeeV.js";
import { r as ns } from "./workspace-search-DZI-xSz3.js";
import { s as rs } from "./search-rule-BdepieXP.js";
const ss = /^[a-z][a-z0-9]*(?:[.:-][a-z0-9]+)*$/;
function as() {
  const e = /* @__PURE__ */ new Map(), t = /* @__PURE__ */ new Map();
  function o(a) {
    if (!a || !ss.test(a.id)) throw new TypeError(`Invalid command id: ${a?.id || ""}`);
    if (!a.title?.trim() || !a.category?.trim() || typeof a.run != "function")
      throw new TypeError(`Command ${a.id} requires title, category and run()`);
    if (e.has(a.id)) throw new Error(`Command already registered: ${a.id}`);
    return e.set(a.id, Object.freeze({
      ...a,
      description: a.description || "",
      keywords: Object.freeze([...a.keywords || []]),
      concurrency: a.concurrency || "replace"
    })), () => {
      i(a.id), e.delete(a.id);
    };
  }
  function i(a) {
    const y = t.get(a);
    return y ? (y.abort(), t.delete(a), !0) : !1;
  }
  async function s(a, y, I = "api") {
    const S = e.get(a);
    if (!S) throw new Error(`Unknown command: ${a}`);
    if (S.enabled && !S.enabled()) return;
    const d = S.concurrency || "replace";
    if (t.has(a)) {
      if (d === "drop") return;
      d === "replace" && i(a);
    }
    const C = new AbortController();
    d !== "parallel" && t.set(a, C);
    try {
      return await S.run(y, { signal: C.signal, source: I });
    } finally {
      t.get(a) === C && t.delete(a);
    }
  }
  function l(a) {
    return Object.freeze({
      id: a.id,
      title: a.title,
      category: a.category,
      description: a.description || "",
      keywords: Object.freeze([...a.keywords || []]),
      concurrency: a.concurrency || "replace",
      enabled: a.enabled ? !!a.enabled() : !0,
      running: t.has(a.id)
    });
  }
  function c() {
    return Object.freeze([...e.values()].map(l).sort((a, y) => a.category.localeCompare(y.category, "zh") || a.title.localeCompare(y.title, "zh")));
  }
  function u(a, y = 20) {
    const I = String(a || "").trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    if (!I.length) return c().slice(0, y);
    const S = [...e.values()].map((d) => {
      const C = l(d), w = C.title.toLocaleLowerCase(), h = `${C.id} ${w} ${C.category} ${C.description} ${C.keywords.join(" ")}`.toLocaleLowerCase();
      if (!I.every((k) => h.includes(k))) return null;
      let f = 0;
      for (const k of I)
        C.id === k ? f += 200 : C.id.startsWith(k) && (f += 120), w === k ? f += 160 : w.startsWith(k) ? f += 100 : w.includes(k) && (f += 60), C.keywords.some((E) => E.toLocaleLowerCase().startsWith(k)) && (f += 40);
      return { item: C, score: f };
    }).filter((d) => !!d);
    return S.sort((d, C) => C.score - d.score || d.item.title.localeCompare(C.item.title, "zh")), Object.freeze(S.slice(0, Math.max(1, y)).map((d) => d.item));
  }
  return Object.freeze({ register: o, execute: s, cancel: i, has: (a) => e.has(a), list: c, search: u });
}
const Bo = as(), ls = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
function cs(e) {
  const t = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), s = /* @__PURE__ */ new Map();
  function l(d) {
    if (!d || !ls.test(d.id)) throw new TypeError(`Invalid feature id: ${d?.id || ""}`);
    if (!d.title?.trim() || typeof d.mount != "function") throw new TypeError(`Feature ${d.id} requires title and mount()`);
    if (t.has(d.id)) throw new Error(`Feature already registered: ${d.id}`);
    return t.set(d.id, Object.freeze({
      ...d,
      order: Number(d.order) || 100,
      eager: d.eager === !0,
      roots: Object.freeze([...d.roots || []]),
      capabilities: Object.freeze([...d.capabilities || []])
    })), () => {
      a(d.id), s.delete(d.id), t.delete(d.id);
    };
  }
  function c(d) {
    return typeof d == "function" ? d : d && typeof d.unmount == "function" ? () => d.unmount() : () => {
    };
  }
  function u(d) {
    if (o.has(d)) return Promise.resolve(o.get(d)?.cleanup);
    if (i.has(d)) return i.get(d);
    const C = t.get(d);
    if (!C) return Promise.reject(new Error(`Unknown feature: ${d}`));
    s.delete(d);
    const w = new AbortController(), h = Object.freeze({
      signal: w.signal,
      commands: e,
      getRoot: (k) => document.getElementById(k)
    }), f = Promise.resolve().then(() => C.mount(h)).then((k) => (i.delete(d), o.set(d, { cleanup: k, controller: w }), k), (k) => {
      throw i.delete(d), s.set(d, k), w.abort(), k;
    });
    return i.set(d, f), f;
  }
  async function a(d) {
    const C = i.get(d);
    if (C)
      try {
        await C;
      } catch {
        return;
      }
    const w = o.get(d);
    w && (o.delete(d), w.controller.abort(), await c(w.cleanup)());
  }
  async function y() {
    const d = typeof document < "u" && !!(document.getElementById("vue-spa-root") || document.getElementById("logicweaver-spa-root")), C = [...t.values()].filter((f) => !(!f.eager || !d && f.roots && f.roots.length > 0 && !f.roots.some((E) => !!document.getElementById(E)))).sort((f, k) => (f.order || 100) - (k.order || 100)), h = (await Promise.allSettled(C.map((f) => u(f.id)))).flatMap((f, k) => f.status === "rejected" ? [{ id: C[k].id, reason: f.reason }] : []);
    h.length && console.warn("LogicWeaver Vue features failed to mount", h);
  }
  async function I() {
    const d = [...o.keys()].reverse();
    await Promise.allSettled(d.map(a));
  }
  function S() {
    return Object.freeze([...t.values()].map((d) => Object.freeze({
      id: d.id,
      title: d.title,
      order: d.order || 100,
      eager: d.eager === !0,
      roots: Object.freeze([...d.roots || []]),
      capabilities: Object.freeze([...d.capabilities || []]),
      status: i.has(d.id) ? "mounting" : o.has(d.id) ? "mounted" : s.has(d.id) ? "failed" : "registered",
      error: s.has(d.id) ? String(s.get(d.id)?.message || s.get(d.id) || "Feature mount failed") : ""
    })).sort((d, C) => d.order - C.order));
  }
  return Object.freeze({ register: l, start: u, startEager: y, stop: a, stopAll: I, has: (d) => t.has(d), list: S });
}
const ds = localStorage.getItem("startupAnimationStyle") || localStorage.getItem("logicweaverStartupStyle") || "endfield", Ri = (() => {
  try {
    const e = localStorage.getItem("showStartupAnimation"), t = localStorage.getItem("logicweaverEndfieldLoader"), o = e ?? t;
    return o === "1" || o === "true";
  } catch {
    return !1;
  }
})(), K = ue({
  enabled: Ri,
  style: ds === "rhinelab" ? "rhinelab" : "endfield",
  renderedProgress: 4,
  targetProgress: 4,
  status: "CORE SHELL...",
  finished: !Ri,
  exiting: !1,
  forced: !1
});
let Nt = 0, Mo = 4, Cn = performance.now(), hi = 0, ko = null, mi = !1;
function xn(e) {
  const t = e - Cn, o = hi ? Math.min(1, t / hi) : 1, i = o * o * (3 - 2 * o);
  K.renderedProgress = Mo + (K.targetProgress - Mo) * i, o < 1 && !K.finished ? Nt = requestAnimationFrame(xn) : Nt = 0;
}
function _o(e, t) {
  if (!K.enabled || K.finished) return;
  const o = Math.max(K.targetProgress, Math.max(4, Math.min(100, Number(e) || 4)));
  t && (K.status = t), Mo = K.renderedProgress, K.targetProgress = o, Cn = performance.now(), hi = Math.max(280, Math.min(920, 220 + Math.abs(o - Mo) * 7.5)), cancelAnimationFrame(Nt), Nt = requestAnimationFrame(xn);
}
function Ro(e = "Ready", t = !1) {
  K.finished || (K.finished = !0, K.forced = t, K.status = e, K.targetProgress = 100, cancelAnimationFrame(Nt), Nt = 0, K.renderedProgress = 100, ko?.(t));
}
function us(e = "KEYBOARD SKIP") {
  Ro(e, !0);
}
function ps() {
  K.enabled || Ro("BOOT COMPLETE", !0);
}
function Sn() {
  !K.enabled || K.finished || mi || (mi = !0, _o(38, "INITIALIZING CORE SHELL..."), setTimeout(() => {
    K.finished || _o(76, "SYNTHESIZING RUNTIME...");
  }, 400), setTimeout(() => {
    K.finished || _o(100, K.style === "rhinelab" ? "ID CONFIRMED : JOYCE MOORE" : "TERRA LINK READY / 终端就绪");
  }, 900), setTimeout(() => {
    K.finished || Ro("BOOT COMPLETE / 首页就绪", !1);
  }, 1650));
}
async function hs() {
  if (document.getElementById("vue-spa-root")) {
    try {
      const e = await chrome.storage.local.get(["showStartupAnimation", "startupAnimationStyle"]);
      typeof e.showStartupAnimation == "boolean" && (K.enabled = e.showStartupAnimation, localStorage.setItem("showStartupAnimation", K.enabled ? "1" : "0"), localStorage.setItem("logicweaverEndfieldLoader", K.enabled ? "1" : "0")), (e.startupAnimationStyle === "endfield" || e.startupAnimationStyle === "rhinelab") && (K.style = e.startupAnimationStyle, localStorage.setItem("startupAnimationStyle", K.style));
    } catch {
      console.warn("[Intro] Startup preferences unavailable; using first-paint preference.");
    }
    K.finished = !K.enabled, document.documentElement.dataset.startupStyle = K.style, document.documentElement.classList.toggle("skip-endfield-loader", !K.enabled), document.body.classList.toggle("is-starting", K.enabled);
  }
}
const ze = Tt(K), it = Object.freeze({
  update: _o,
  finish: Ro,
  skip: us,
  notifyBootReady: ps,
  async playIntro(e) {
    if (e?.style && (K.style = e.style), typeof document < "u" && (document.documentElement.dataset.startupStyle = K.style, document.documentElement.classList.remove("skip-endfield-loader"), document.body.classList.add("is-starting")), K.enabled = !0, K.finished = !1, K.forced = !!e?.force, K.renderedProgress = 4, K.targetProgress = 4, mi = !1, typeof document < "u") {
      let t = document.getElementById("endfield-loader");
      if (!t) {
        t = document.createElement("div"), t.id = "endfield-loader", t.className = "endfield-loader notranslate", document.body.appendChild(t);
        const { default: o } = await import("./IntroAnimation-CzkmLJQ2.js"), i = bi(o), s = () => {
          window.removeEventListener("logicweaver:intro-complete", s), i.unmount(), t?.remove(), document.body.classList.remove("is-starting");
        };
        window.addEventListener("logicweaver:intro-complete", s, { once: !0 }), i.mount(t);
      }
    }
    Sn();
  },
  get enabled() {
    return K.enabled;
  },
  get finished() {
    return K.finished;
  }
});
function ms(e) {
  return ko = e, K.finished && e(K.forced), () => {
    ko === e && (ko = null);
  };
}
const Tn = [
  { date: "今天", dayName: "周四", emoji: "🌤️", condition: "多云", highTemp: 26, lowTemp: 18, rainProb: 15 },
  { date: "明天", dayName: "周五", emoji: "⛅", condition: "阴天", highTemp: 24, lowTemp: 17, rainProb: 30 },
  { date: "后天", dayName: "周六", emoji: "🌧️", condition: "小雨", highTemp: 21, lowTemp: 16, rainProb: 75 },
  { date: "周日", dayName: "周日", emoji: "🌦️", condition: "阵雨", highTemp: 23, lowTemp: 15, rainProb: 45 },
  { date: "周一", dayName: "周一", emoji: "☀️", condition: "晴天", highTemp: 27, lowTemp: 18, rainProb: 10 },
  { date: "周二", dayName: "周二", emoji: "🌤️", condition: "多云", highTemp: 28, lowTemp: 19, rainProb: 15 },
  { date: "周三", dayName: "周三", emoji: "☀️", condition: "晴天", highTemp: 29, lowTemp: 20, rainProb: 5 }
], $n = "lw_weather_snapshot_v1";
function fs() {
  if (typeof window > "u" || typeof localStorage > "u") return null;
  try {
    const e = localStorage.getItem($n);
    if (!e) return null;
    const t = JSON.parse(e);
    if (t && t.data && t.data.currentTemp !== void 0)
      return {
        state: "ready",
        city: t.city || t.data.cityName || "",
        data: t.data,
        forecastDays: Array.isArray(t.forecastDays) && t.forecastDays.length ? t.forecastDays : Tn,
        detailInfo: t.detailInfo || null,
        updatedAt: t.savedAt || Date.now()
      };
  } catch {
  }
  return null;
}
function so(e) {
  if (!(typeof window > "u" || typeof localStorage > "u"))
    try {
      e.data && localStorage.setItem(
        $n,
        JSON.stringify({
          data: e.data,
          city: e.city,
          forecastDays: e.forecastDays,
          detailInfo: e.detailInfo,
          savedAt: e.updatedAt || Date.now()
        })
      );
    } catch {
    }
}
const gs = () => {
  const e = fs();
  return {
    state: e?.state || "loading",
    city: e?.city || "",
    errorMessage: "",
    data: e?.data || null,
    updatedAt: e?.updatedAt || null,
    forecastModalOpen: !1,
    forecastDays: e?.forecastDays || Tn,
    detailInfo: e?.detailInfo || {
      humidity: "62%",
      wind: "东北风 2级",
      uvIndex: "中等 (4)",
      airQuality: "优 (32)"
    }
  };
}, O = ue(gs());
let Yo = null, Xo = null;
const Ue = {
  get snapshot() {
    return Tt(O);
  },
  update(e) {
    Object.assign(O, e), so(O);
  },
  unconfigured() {
    Object.assign(O, {
      state: "unconfigured",
      city: "",
      errorMessage: "",
      data: null,
      updatedAt: Date.now()
    });
  },
  loading(e = "") {
    if (O.data) {
      e && (O.city = e);
      return;
    }
    Object.assign(O, {
      state: "loading",
      city: e,
      errorMessage: "",
      updatedAt: Date.now()
    });
  },
  ready(e, t = "") {
    Object.assign(O, {
      state: "ready",
      city: t || e.cityName,
      errorMessage: "",
      data: e,
      updatedAt: Date.now()
    }), so(O);
  },
  notFound(e = "") {
    Object.assign(O, {
      state: "not_found",
      city: e,
      errorMessage: `找不到城市「${e}」，右键可重新选择地点。`,
      data: null,
      updatedAt: Date.now()
    });
  },
  error(e = "天气加载失败，右键此处可重新选择地点。", t = "") {
    O.data || Object.assign(O, {
      state: "error",
      city: t,
      errorMessage: e,
      data: null,
      updatedAt: Date.now()
    });
  },
  openForecastModal(e) {
    e && (O.city = e), O.forecastModalOpen = !0;
  },
  closeForecastModal() {
    O.forecastModalOpen = !1;
  },
  setForecastDays(e) {
    O.forecastDays = Array.isArray(e) ? e.map((t) => ({
      dayName: t.dayName || t.day || "",
      date: t.date || "",
      emoji: t.emoji || "🌤️",
      condition: t.condition || t.text || "",
      rainProb: t.rainProb ?? 0,
      lowTemp: t.lowTemp ?? t.tempMin ?? 0,
      highTemp: t.highTemp ?? t.tempMax ?? 0
    })) : [], so(O);
  },
  setDetailInfo(e) {
    O.detailInfo = { ...e }, so(O);
  },
  applyCity(e) {
    typeof window < "u" && window.dispatchEvent(new CustomEvent("logicweaver:weather-city-selected", { detail: { city: e } })), this.refresh();
  },
  refresh() {
    Yo ? Yo() : typeof window < "u" && window.dispatchEvent(new CustomEvent("logicweaver:weather-refresh"));
  },
  changeLocation(e) {
    Xo ? Xo(e) : typeof window < "u" && window.dispatchEvent(new CustomEvent("logicweaver:weather-change-location", { detail: { clientX: e?.clientX, clientY: e?.clientY } }));
  },
  setRefreshAction(e) {
    Yo = e;
  },
  setChangeLocationAction(e) {
    Xo = e;
  }
}, ws = () => ({
  timeText: "--:--",
  secsText: ":--",
  greetingText: "你好",
  dateText: "",
  fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
  colorHex: "#ffffff",
  greetColor: "#ffffff",
  dateColor: "#ffffff",
  isBlack: !1,
  isCustomColor: !1,
  updatedAt: null
}), re = ue(ws());
let Jo = null;
const At = {
  get snapshot() {
    return Tt(re);
  },
  update(e) {
    Object.assign(re, e);
  },
  updateTime(e, t, o, i) {
    re.timeText = e, re.secsText = t, re.greetingText = o, re.dateText = i, re.updatedAt = Date.now();
  },
  applyConfig(e) {
    e.fontFamily !== void 0 && (re.fontFamily = e.fontFamily), e.colorHex !== void 0 && (re.colorHex = e.colorHex), e.greetColor !== void 0 && (re.greetColor = e.greetColor), e.dateColor !== void 0 && (re.dateColor = e.dateColor), e.isBlack !== void 0 && (re.isBlack = e.isBlack), e.isCustomColor !== void 0 && (re.isCustomColor = e.isCustomColor), re.updatedAt = Date.now();
  },
  openSettings(e) {
    Jo ? Jo(e) : window.dispatchEvent(new CustomEvent("logicweaver:clock-open-settings", { detail: { clientX: e?.clientX, clientY: e?.clientY } }));
  },
  setOpenSettingsAction(e) {
    Jo = e;
  }
}, ao = ue({
  avatarUrl: "assets/bilibili.svg",
  userName: "哔哩哔哩用户",
  buttonTitle: "通知中心"
}), vs = () => ({
  mounted: !1,
  visible: !1,
  x: 0,
  y: 0,
  avatarUrl: "assets/bilibili.svg",
  userName: "用户"
}), ot = ue(vs());
let Ve = {};
const eo = {
  getSnapshot() {
    return Tt(ot);
  },
  update(e) {
    Object.assign(ot, e);
  },
  setMounted(e) {
    ot.mounted = e;
  },
  open(e, t) {
    ot.x = e, ot.y = t, ot.visible = !0;
    const o = document.getElementById("bili-profile-menu");
    o && (o.hidden = !1, o.style.left = `${Math.min(window.innerWidth - 205, e)}px`, o.style.top = `${Math.min(window.innerHeight - 150, t)}px`);
  },
  close() {
    ot.visible = !1;
    const e = document.getElementById("bili-profile-menu");
    e && (e.hidden = !0);
  },
  trigger(e) {
    if (eo.close(), Ve.onAction) {
      Ve.onAction(e);
      return;
    }
    e === "messages" && Ve.showInfo ? Ve.showInfo() : e === "refresh" && Ve.refresh ? Ve.refresh() : e === "switch" && Ve.switchUser ? Ve.switchUser() : e === "web" && Ve.openWeb ? Ve.openWeb() : window.dispatchEvent(new CustomEvent("logicweaver:profile-menu-action", { detail: { action: e } }));
  },
  setActions(e) {
    Ve = { ...Ve, ...e };
  }
}, ys = [
  { id: "ai", title: "AI 助手" },
  { id: "todoist", title: "Todoist" },
  { id: "stickers", title: "表情包" },
  { id: "calcom", title: "预约" },
  { id: "wallpaper", title: "壁纸库" }
], bs = () => ({
  mounted: !1,
  visible: !1,
  items: [...ys]
}), Qo = ue(bs());
let lo = {};
const xi = {
  getSnapshot() {
    return Tt(Qo);
  },
  update(e) {
    Object.assign(Qo, e);
  },
  setMounted(e) {
    Qo.mounted = e;
  },
  openWorkspace(e, t = !1) {
    if (lo.open) {
      lo.open(e);
      return;
    }
    const o = typeof window < "u" ? window : {};
    if (e === "todoist") {
      o.LogicWeaverTodoistMainWorkspace?.open(), o.LogicWeaverWindowTabs?.bringToFront("todoist");
      return;
    }
    if (e === "ai") {
      o.enterFullscreenCard?.("multica");
      return;
    }
    const i = o.LogicWeaverWindowTabs;
    if (i?.open) {
      i.open(e);
      return;
    }
    const s = document.getElementById(`${e}-top-open`);
    s && !t ? s.click() : window.dispatchEvent(new CustomEvent("logicweaver:open-workspace", { detail: { id: e } }));
  },
  setActions(e) {
    lo = { ...lo, ...e };
  }
}, Zo = ue({ visible: !1, pendingWrites: 0 });
async function ks(e) {
  if (Zo.pendingWrites) throw new Error("壁纸操作正在处理，未自动排队");
  Zo.pendingWrites++;
  try {
    return await e();
  } finally {
    Zo.pendingWrites--;
  }
}
const Ni = {
  openDialog() {
    $e.open("wallpaper");
  },
  closeDialog() {
    $e.close("wallpaper");
  },
  resetDefault() {
    return ks(() => $o.clearWallpaper());
  }
}, Oi = [
  { id: "mono", label: "极简等宽", font: "ui-monospace, 'SF Mono', 'JetBrains Mono', Menlo, Consolas, monospace", sample: "15:50:10" },
  { id: "sans", label: "现代无衬线", font: "-apple-system, BlinkMacSystemFont, 'Segoe UI Variable Display', 'Segoe UI', Roboto, 'PingFang SC', sans-serif", sample: "15:50:10" },
  { id: "din", label: "经典几何", font: "'DIN Alternate', 'DIN Pro', 'Franklin Gothic Medium', Futura, sans-serif", sample: "15:50:10" },
  { id: "digital", label: "数码管等宽", font: "'Courier New', Courier, monospace", sample: "15:50:10" },
  { id: "impact", label: "硬派力量", font: "Impact, 'Arial Black', 'Trebuchet MS', sans-serif", sample: "15:50:10" },
  { id: "serif", label: "典雅衬线", font: "'Playfair Display', Georgia, 'Times New Roman', serif", sample: "15:50:10" },
  { id: "rounded", label: "圆润亲和", font: "'Quicksand', 'Comic Sans MS', 'Segoe UI', sans-serif", sample: "15:50:10" }
], Fi = [
  { id: "white", label: "纯净皓白 (默认)", hex: "#ffffff" },
  { id: "black", label: "曜石极黑", hex: "#0f172a" },
  { id: "gold", label: "香槟金砂", hex: "#f59e0b" },
  { id: "cyan", label: "科技青蓝", hex: "#38bdf8" },
  { id: "emerald", label: "翡翠竹绿", hex: "#10b981" },
  { id: "rose", label: "淡雅樱粉", hex: "#fb7185" }
], pm = [
  { id: "local", label: "📍 本地系统时区", offset: "Local" },
  { id: "Asia/Shanghai", label: "🇨🇳 北京 / 香港", offset: "UTC+8" },
  { id: "Asia/Tokyo", label: "🇯🇵 东京 / 首尔", offset: "UTC+9" },
  { id: "Europe/London", label: "🇬🇧 伦敦 / 格林威治", offset: "UTC+0/+1" },
  { id: "Europe/Paris", label: "🇫🇷 巴黎 / 柏林", offset: "UTC+1/+2" },
  { id: "America/New_York", label: "🇺🇸 纽约 / 东部时间", offset: "UTC-5/-4" },
  { id: "America/Los_Angeles", label: "🇺🇸 洛杉矶 / 西部时间", offset: "UTC-8/-7" },
  { id: "Australia/Sydney", label: "🇦🇺 悉尼", offset: "UTC+10/+11" },
  { id: "UTC", label: "🌐 协调世界时 (UTC)", offset: "UTC" }
], we = ue({
  mounted: !1,
  isOpen: !1,
  x: 200,
  y: 200,
  font: "mono",
  color: "white",
  timezone: "local"
});
let ei = null;
const Ct = {
  state: we,
  setMounted(e) {
    we.mounted = e;
  },
  onAction(e) {
    ei = e;
  },
  dispatch(e, t) {
    if (ei)
      return ei(e, t);
  },
  open(e) {
    const i = typeof window < "u" ? window.innerWidth : 1280, s = typeof window < "u" ? window.innerHeight : 800, l = e?.clientX ?? e?.x ?? i / 2, c = e?.clientY ?? e?.y ?? s / 2, u = Math.max(12, Math.min(l - 40, i - 290 - 12)), a = Math.max(12, Math.min(c + 10, s - 420 - 12));
    we.x = u, we.y = a, we.isOpen = !0, this.dispatch("open", { x: u, y: a });
  },
  close() {
    we.isOpen = !1, this.dispatch("close");
  },
  setFont(e) {
    we.font = e;
    const t = Oi.find((o) => o.id === e);
    if (t) {
      At.applyConfig({ fontFamily: t.font });
      try {
        localStorage.setItem("lw_clock_font", e);
      } catch {
      }
    }
    this.dispatch("change", { font: e, color: we.color, timezone: we.timezone });
  },
  setColor(e) {
    we.color = e;
    const t = Fi.find((o) => o.id === e);
    if (t) {
      At.applyConfig({
        colorHex: t.hex,
        greetColor: t.hex,
        dateColor: t.hex,
        isCustomColor: !0
      });
      try {
        localStorage.setItem("lw_clock_color", e);
      } catch {
      }
    }
    this.dispatch("change", { font: we.font, color: e, timezone: we.timezone });
  },
  setTimezone(e) {
    we.timezone = e;
    try {
      localStorage.setItem("lw_clock_tz", e);
    } catch {
    }
    this.dispatch("change", { font: we.font, color: we.color, timezone: e });
  },
  initPreferences() {
    try {
      const e = localStorage.getItem("lw_clock_font");
      if (e) {
        we.font = e;
        const i = Oi.find((s) => s.id === e);
        i && At.applyConfig({ fontFamily: i.font });
      }
      const t = localStorage.getItem("lw_clock_color");
      if (t) {
        we.color = t;
        const i = Fi.find((s) => s.id === t);
        i && At.applyConfig({ colorHex: i.hex, greetColor: i.hex, dateColor: i.hex, isCustomColor: !0 });
      }
      const o = localStorage.getItem("lw_clock_tz");
      o && (we.timezone = o);
    } catch {
    }
  },
  syncConfig(e) {
    e.font && (we.font = e.font), e.color && (we.color = e.color), e.timezone && (we.timezone = e.timezone);
  }
}, ti = ue({
  open: !1,
  loading: !1,
  saving: !1,
  error: !1,
  status: "",
  taskId: "",
  context: "",
  url: "",
  title: "",
  description: "",
  dueDate: ""
}), co = /* @__PURE__ */ new Set(), _s = {
  state: ti,
  open(e) {
    Object.assign(ti, e, { open: !0 });
  },
  update(e) {
    Object.assign(ti, e);
  },
  close() {
    co.forEach((e) => e("close"));
  },
  save(e) {
    co.forEach((t) => t("save", e));
  },
  onAction(e) {
    return co.add(e), () => co.delete(e);
  }
}, Co = ue({ isOpen: !1 }), Ln = {
  state: Co,
  open() {
    Co.isOpen = !0;
  },
  close() {
    Co.isOpen = !1;
  }
}, oi = "biliProfileCacheV1", rt = "biliLocallyKnownMessageIdsV1", uo = "biliMessageUserCacheV1", Vt = "githubKnownReleaseVersionsV1", po = "customNewtabAvatar", Hi = "biliToastKnownCountsV1";
class Cs {
  constructor() {
    this.customAvatar = "", this.profile = null, this.unread = {}, this.locallyKnownIds = {}, this.userCache = {}, this.activeKind = "reply", this.messageRequestId = 0, this.isBiliRefreshing = !1, this.biliToastKnownCounts = null, this.githubUpdates = [], this.githubResults = [], this.githubLastRun = "", this.githubTracked = 0, this.githubLoading = !1, this.githubKnownVersions = {}, this.githubListeners = /* @__PURE__ */ new Set(), this.initialized = !1, this.init();
  }
  // ---------- GitHub Star Release Updates ----------
  getGitHubSnapshot() {
    const t = this.githubUpdates.filter(
      (o) => o.repository && o.version && this.githubKnownVersions[o.repository] !== o.version
    ).length;
    return {
      updates: this.githubUpdates.map((o) => ({
        ...o,
        known: this.githubKnownVersions[o.repository] === o.version
      })),
      unread: t,
      tracked: this.githubTracked,
      lastRun: this.githubLastRun,
      loading: this.githubLoading
    };
  }
  notifyGitHubListeners() {
    const t = this.getGitHubSnapshot();
    for (const o of this.githubListeners)
      try {
        o(t);
      } catch {
      }
  }
  subscribeGitHubUpdates(t) {
    return this.githubListeners.add(t), t(this.getGitHubSnapshot()), () => this.githubListeners.delete(t);
  }
  async acknowledgeGitHubUpdate(t) {
    !t?.repository || !t?.version || (this.githubKnownVersions[t.repository] = t.version, await wt({ [Vt]: this.githubKnownVersions }), this.notifyGitHubListeners());
  }
  async loadGitHubUpdates(t = !1) {
    if (!(this.githubLoading && !t)) {
      this.githubLoading = !0, this.notifyGitHubListeners();
      try {
        this.githubUpdates = [], this.githubResults = [], this.githubLastRun = "", this.githubTracked = 0;
      } finally {
        this.githubLoading = !1, this.notifyGitHubListeners();
      }
    }
  }
  // ---------- B站用户资料与消息 ----------
  getVisibleUnread() {
    const t = {};
    let o = !1;
    return ["reply", "at", "like", "system", "private"].forEach((s) => {
      const l = Math.max(0, Number(this.unread?.[s] || 0));
      let c = Array.isArray(this.locallyKnownIds?.[s]) ? this.locallyKnownIds[s] : [];
      l < c.length && (c = [], this.locallyKnownIds[s] = [], o = !0), t[s] = Math.max(0, l - c.length);
    }), o && wt({ [rt]: this.locallyKnownIds }).catch(() => {
    }), t;
  }
  markKnown(t, o, i) {
    this.locallyKnownIds[t] || (this.locallyKnownIds[t] = []);
    let s = !1;
    o && !this.locallyKnownIds[t].includes(o) && (this.locallyKnownIds[t].push(o), s = !0), i && !this.locallyKnownIds[t].includes(i) && (this.locallyKnownIds[t].push(i), s = !0), s && wt({ [rt]: this.locallyKnownIds }).catch(() => {
    }), this.applyBiliProfile(this.profile, this.unread);
  }
  markAllKnown(t, o = []) {
    this.locallyKnownIds[t] || (this.locallyKnownIds[t] = []);
    const i = new Set(this.locallyKnownIds[t]);
    for (const l of o) l && i.add(l);
    const s = Math.max(0, Number(this.unread?.[t] || 0));
    if (i.size < s) {
      const l = s - i.size;
      for (let c = 0; c < l; c++) i.add(`__pad_${Date.now()}_${c}`);
    }
    this.locallyKnownIds[t] = Array.from(i), wt({ [rt]: this.locallyKnownIds }).catch(() => {
    }), this.applyBiliProfile(this.profile, this.unread);
  }
  applyBiliProfile(t, o = {}) {
    this.profile = t || null, this.unread = o || {};
    const s = this.customAvatar || String(t?.face || "assets/bilibili.svg").replace(/^http:/, "https:"), l = this.getVisibleUnread();
    if (ao.avatarUrl = s, ao.userName = t?.uname || "哔哩哔哩用户", ao.buttonTitle = "通知中心", ot.avatarUrl = s, ot.userName = t?.uname || "用户", ot.mid = t?.mid, typeof document < "u") {
      const c = document.getElementById("bili-profile-avatar");
      c && (c.src = s);
      const u = document.getElementById("bili-profile-button");
      u && (u.title = ao.buttonTitle);
    }
    bt.updateState({
      userName: t?.uname || "哔哩哔哩用户",
      userMid: t?.mid ? String(t.mid) : "",
      userAvatar: s,
      unreadCounts: {
        reply: Number(l.reply || 0),
        at: Number(l.at || 0),
        like: Number(l.like || 0),
        system: Number(l.system || 0),
        private: Number(l.private || 0)
      }
    });
  }
  async refreshBiliProfile() {
    if (!this.isBiliRefreshing) {
      this.isBiliRefreshing = !0;
      try {
        const o = await (await fetch("https://api.bilibili.com/x/web-interface/nav", { credentials: "include" })).json();
        if (!o?.data?.isLogin) throw new Error("未登录");
        const i = {
          mid: o.data.mid,
          uname: o.data.uname,
          face: o.data.face
        }, [s, l, c] = await Promise.allSettled([
          fetch("https://api.bilibili.com/x/msgfeed/unread?build=0&mobi_app=web", { credentials: "include" }).then((C) => C.json()),
          fetch("https://api.vc.bilibili.com/x/im/web/msgfeed/unread", { credentials: "include" }).then((C) => C.json()),
          fetch("https://api.vc.bilibili.com/session_svr/v1/session_svr/single_unread", { credentials: "include" }).then((C) => C.json())
        ]), u = s.status === "fulfilled" ? s.value?.data || {} : {}, a = l.status === "fulfilled" ? l.value?.data || {} : {}, y = c.status === "fulfilled" ? c.value?.data || {} : {}, I = Number(a.at || 0), S = a.reply != null ? Number(a.reply || 0) : Math.max(0, Number(a.recv_reply || 0) - I), d = {
          reply: Math.max(Number(u.reply || 0), S),
          at: Math.max(Number(u.at || 0), I),
          like: Math.max(
            Number(u.like || u.praise || 0),
            Number(a.like || a.recv_like || 0)
          ),
          system: Math.max(Number(u.sys_msg || u.system || 0), Number(a.sys_msg || 0)),
          private: Number(
            u.chat || a.chat || Number(y.follow_unread || 0) + Number(y.unfollow_unread || 0) + Number(y.dustbin_push_msg || 0)
          )
        };
        this.applyBiliProfile(i, d), await wt({ [oi]: { profile: i, unread: d, savedAt: Date.now() } }), this.checkAndNotifyBiliInteractions(d);
      } catch {
        this.applyBiliProfile(null, {});
      } finally {
        this.isBiliRefreshing = !1;
      }
    }
  }
  checkAndNotifyBiliInteractions(t) {
    if (!t || typeof t != "object") return;
    const o = {
      like: Number(t.like || 0),
      private: Number(t.private || 0),
      reply: Number(t.reply || 0),
      at: Number(t.at || 0),
      system: Number(t.system || 0)
    };
    if (this.biliToastKnownCounts === null) {
      this.biliToastKnownCounts = { ...o }, wt({ [Hi]: this.biliToastKnownCounts }).catch(() => {
      });
      return;
    }
    const i = o.private - Number(this.biliToastKnownCounts.private || 0);
    o.like - Number(this.biliToastKnownCounts.like || 0);
    const s = o.reply - Number(this.biliToastKnownCounts.reply || 0), l = o.at - Number(this.biliToastKnownCounts.at || 0);
    o.system - Number(this.biliToastKnownCounts.system || 0), this.biliToastKnownCounts = { ...o }, wt({ [Hi]: this.biliToastKnownCounts }).catch(() => {
    }), i > 0 && de.show({
      appType: "bili",
      appName: "哔哩哔哩",
      icon: "assets/bilibili.svg",
      title: i > 1 ? `收到 ${i} 条新私信` : "收到新的私信",
      subtitle: "B站私信消息",
      message: "有人给你发送了私信，点击查看对话",
      target: { type: "bili-messages" },
      actionLabel: "查看私信",
      showActions: !0,
      onClick: () => {
        bt.openPanel();
      }
    }), s > 0 && de.show({
      appType: "bili",
      appName: "哔哩哔哩",
      icon: "assets/bilibili.svg",
      title: s > 1 ? `收到 ${s} 条新回复` : "收到新的评论回复",
      subtitle: "评论回复通知",
      message: "有人在评论区回复了你",
      target: { type: "bili-messages" },
      actionLabel: "查看回复",
      showActions: !0,
      onClick: () => {
        bt.openPanel();
      }
    }), l > 0 && de.show({
      appType: "bili",
      appName: "哔哩哔哩",
      icon: "assets/bilibili.svg",
      title: l > 1 ? `收到 ${l} 次新提及` : "有人 @了你",
      subtitle: "提到我的通知",
      message: "有人在动态或评论中 @了你",
      target: { type: "bili-messages" },
      actionLabel: "查看提及",
      showActions: !0,
      onClick: () => {
        bt.openPanel();
      }
    });
  }
  init() {
    this.initialized || (this.initialized = !0, eo.setActions({
      onAction: async (t) => {
        if (t === "messages")
          Zt.open();
        else if (t === "tabs")
          Ln.open();
        else if (t === "refresh")
          await this.refreshBiliProfile();
        else if (t === "switch")
          typeof chrome < "u" && chrome?.tabs?.create ? chrome.tabs.create({ url: "https://passport.bilibili.com/login?gourl=https%3A%2F%2Fwww.bilibili.com%2F", active: !0 }) : window.open("https://passport.bilibili.com/login?gourl=https%3A%2F%2Fwww.bilibili.com%2F", "_blank");
        else if (t === "web") {
          const o = this.profile?.mid, i = o ? `https://space.bilibili.com/${o}` : "https://www.bilibili.com/";
          typeof chrome < "u" && chrome?.tabs?.create ? chrome.tabs.create({ url: i, active: !0 }) : window.open(i, "_blank");
        }
      }
    }), Or() && (pi([
      oi,
      rt,
      uo,
      Vt,
      po
    ]).then((t) => {
      this.customAvatar = t[po] || "", this.locallyKnownIds = t[rt] && typeof t[rt] == "object" ? t[rt] : {}, this.userCache = t[uo] && typeof t[uo] == "object" ? t[uo] : {}, this.githubKnownVersions = t[Vt] && typeof t[Vt] == "object" ? t[Vt] : {};
      const o = t[oi];
      o?.profile ? this.applyBiliProfile(o.profile, o.unread || {}) : this.applyBiliProfile(null, {});
    }).catch(() => {
    }), chrome.storage.onChanged && chrome.storage.onChanged.addListener((t, o) => {
      o === "local" && (t[po] && (this.customAvatar = t[po].newValue || "", this.applyBiliProfile(this.profile, this.unread)), t[rt] && (this.locallyKnownIds = t[rt].newValue || {}, this.applyBiliProfile(this.profile, this.unread)));
    })), bt.onAction((t, o) => {
      t === "mark-known" ? this.markKnown(o.kind, o.id, o.talkerId) : t === "mark-all-known" && this.markAllKnown(o.kind, o.ids);
    }), this.refreshBiliProfile(), setTimeout(() => {
      this.loadGitHubUpdates();
    }, 3500));
  }
}
const ji = new Cs(), te = ue({ open: !1, loading: !1, error: "", mid: "", name: "", face: "", sign: "", followed: !1, submitting: !1, left: 12, top: 12, videos: [] });
let ho = null;
const xo = {
  state: te,
  open(e, t) {
    ho = t, Object.assign(te, { open: !0, loading: !0, error: "", submitting: !1, videos: [] }, e);
  },
  update(e) {
    Object.assign(te, e);
  },
  close() {
    te.submitting || (te.open = !1, ho = null);
  },
  async toggleFollow() {
    if (!(!ho || te.submitting)) {
      te.submitting = !0;
      try {
        const e = !te.followed;
        await ho(e) && (te.followed = e);
      } finally {
        te.submitting = !1;
      }
    }
  }
}, In = {}, zi = /* @__PURE__ */ new Set();
function Mn() {
  return new Proxy(In, {
    get(e, t) {
      return t === "get" ? (o) => e[o] : t === "list" ? () => {
        const o = {};
        for (const [i, s] of Object.entries(e))
          o[i] = s?.state ?? s;
        return o;
      } : t === "snapshot" ? () => {
        const o = {};
        for (const [i, s] of Object.entries(e)) {
          const l = s?.history || [];
          o[i] = {
            state: s?.state ?? s,
            historyLength: l.length,
            lastTransition: l.length ? l[l.length - 1] : void 0
          };
        }
        return o;
      } : t === "exportTrace" ? () => {
        const o = {
          version: 1,
          exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
          machinesCount: Object.keys(e).length,
          machines: {}
        };
        for (const [i, s] of Object.entries(e)) {
          const l = s?.history || [];
          o.machines[i] = {
            state: s?.state ?? s,
            historyCount: l.length,
            history: [...l]
          };
        }
        return o;
      } : t === "subscribeAll" ? (o) => (zi.add(o), () => {
        zi.delete(o);
      }) : e[t];
    }
  });
}
function Vi(e, t) {
  In[e] = t, typeof window < "u" && (window.__TAB_MACHINES__ = Mn());
}
function xs() {
  return Mn();
}
const fi = () => ({
  icon: "🧭",
  title: "快捷轮盘",
  desc: "移动鼠标选择",
  active: !1
}), Si = () => ({
  visible: !1,
  wedgePath: "",
  arcPath: "",
  line1: { x1: 0, y1: 0, x2: 0, y2: 0 },
  line2: { x1: 0, y1: 0, x2: 0, y2: 0 }
}), V = ue({
  mounted: !1,
  isOpen: !1,
  isExpanded: !1,
  mode: "main",
  ballPosition: { x: 0, y: 0 },
  hub: fi(),
  activeSectorId: null,
  sectors: [],
  beam: Si()
});
let Ki = null;
function Ss(e, t) {
  if (typeof e != "number" || !t)
    return Si();
  const o = 160, i = 160, s = 26, l = 154, c = 360 / t, u = e - c / 2, a = e + c / 2, y = u * Math.PI / 180, I = a * Math.PI / 180, S = o + s * Math.cos(y), d = i + s * Math.sin(y), C = o + l * Math.cos(y), w = i + l * Math.sin(y), h = o + s * Math.cos(I), f = i + s * Math.sin(I), k = o + l * Math.cos(I), E = i + l * Math.sin(I), _ = c > 180 ? 1 : 0, R = `M ${S.toFixed(1)} ${d.toFixed(1)} L ${C.toFixed(1)} ${w.toFixed(1)} A ${l} ${l} 0 ${_} 1 ${k.toFixed(1)} ${E.toFixed(1)} L ${h.toFixed(1)} ${f.toFixed(1)} A ${s} ${s} 0 ${_} 0 ${S.toFixed(1)} ${d.toFixed(1)} Z`, B = `M ${C.toFixed(1)} ${w.toFixed(1)} A ${l} ${l} 0 ${_} 1 ${k.toFixed(1)} ${E.toFixed(1)}`;
  return {
    visible: !0,
    wedgePath: R,
    arcPath: B,
    line1: {
      x1: parseFloat(S.toFixed(1)),
      y1: parseFloat(d.toFixed(1)),
      x2: parseFloat(C.toFixed(1)),
      y2: parseFloat(w.toFixed(1))
    },
    line2: {
      x1: parseFloat(h.toFixed(1)),
      y1: parseFloat(f.toFixed(1)),
      x2: parseFloat(k.toFixed(1)),
      y2: parseFloat(E.toFixed(1))
    }
  };
}
const ve = {
  get state() {
    return V;
  },
  getSnapshot() {
    return Tt(V);
  },
  setMounted(e) {
    V.mounted = e;
  },
  setBallPosition(e, t) {
    V.ballPosition.x = e, V.ballPosition.y = t;
  },
  setVisibility(e) {
    V.isOpen = e;
  },
  setHub(e) {
    e ? V.hub = {
      icon: e.icon || "🧭",
      title: e.title || "快捷轮盘",
      desc: e.desc || "移动鼠标选择",
      active: !!e.active
    } : V.hub = fi();
  },
  setBeam(e, t) {
    V.beam = Ss(e, t);
  },
  setActiveSector(e) {
    V.activeSectorId = e;
  },
  setSectors(e) {
    V.sectors = [...e];
  },
  expand(e, t, o = "main") {
    V.isOpen = !0, V.isExpanded = !0, V.mode = o, typeof e == "number" && typeof t == "number" && this.setBallPosition(e, t);
  },
  collapse() {
    V.isExpanded = !1, V.mode = "main", V.activeSectorId = null, V.beam = Si(), V.hub = fi();
  },
  setWheelMode(e) {
    V.mode = e;
  },
  setActionHandler(e) {
    Ki = e;
  },
  dispatch(e, t) {
    Ki?.(e, t);
  }
}, En = [
  { id: "daily-bilibili", title: "b站插件", desc: "B站收藏夹与追番视频", icon: "assets/bilibili.svg" },
  { id: "daily-aihot", title: "ai hot插件", desc: "全网 AI 与前沿科技资讯", icon: "assets/nav-aihot.svg" },
  { id: "folder", title: "快捷书签", desc: "点击展开快捷书签子轮盘", icon: "assets/nav-folder.svg", mode: "shortcuts" },
  { id: "card-github", title: "github插件", desc: "GitHub 趋势与星标项目", icon: "assets/nav-github.svg" },
  { id: "launcher", title: "首页", desc: "返回主屏常用应用台", icon: "assets/nav-home.svg" }
];
function Ts() {
  return En.filter((e) => e.mode || e.id === "launcher" || Lo(e.id));
}
function $s() {
  return Tr.filter((e) => e.kind === "module" && Lo(e.id)).map((e) => ({
    id: e.id,
    title: e.title,
    desc: e.isDev ? "已启用的实验性组件" : e.categoryLabel,
    icon: e.icon || e.emoji || "🧩",
    tool: e.id
  }));
}
function Ui() {
  V.isExpanded && Ye();
}
let gi = [], Jt = En, st = { x: 400, y: 300 }, An = !1, Kt = !1, ii = null, Ut = null, qe = !1;
const Ls = ue(/* @__PURE__ */ new Set()), Is = /* @__PURE__ */ new Map();
function pt() {
  return globalThis.chrome?.storage;
}
function Wn(e, t) {
  const o = V.isExpanded ? 160 : 24;
  ve.setBallPosition(
    Math.max(o + 8, Math.min(window.innerWidth - o - 8, e)),
    Math.max(o + 8, Math.min(window.innerHeight - o - 8, t))
  );
}
function Ye() {
  const e = V.mode;
  let t = [];
  e === "shortcuts" && (t = [...gi], t.push({
    id: "toggle-edit-shortcuts",
    title: qe ? m("navwheel.finishEdit") : m("navwheel.editSites"),
    desc: qe ? m("navwheel.finishEditDesc") : m("navwheel.editSitesDesc"),
    icon: qe ? "✅" : "✏️"
  })), Jt = e === "tools" ? $s() : e === "shortcuts" ? [
    ...t,
    { id: "back-to-main", title: m("navwheel.back"), desc: m("navwheel.backDesc"), icon: "🔙", mode: "main" }
  ] : Ts();
  const o = Jt.length, i = o > 12 ? 118 : o > 9 ? 114 : 110, s = o > 12 ? 46 : o > 9 ? 50 : 56;
  ve.setSectors(Jt.map((l, c) => {
    const u = -90 + 360 / o * c, a = u * Math.PI / 180;
    return {
      id: l.id,
      title: l.title,
      desc: l.desc,
      icon: l.icon,
      angleDeg: u,
      x: Math.round(160 + Math.cos(a) * i),
      y: Math.round(160 + Math.sin(a) * i),
      size: s,
      isShortcut: !!l.url
    };
  })), ve.setWheelMode(e), ve.setActiveSector(null), ve.setBeam(null, 0), ve.setHub(e === "shortcuts" ? qe ? { icon: "✏️", title: m("navwheel.editing") } : { icon: "🔙", title: m("navwheel.shortcuts") } : e === "tools" ? { icon: "🧰", title: m("navwheel.tools") } : null);
}
function Eo(e) {
  V.mode = e, Ye();
}
function xt() {
  ve.collapse(), Wn(V.ballPosition.x, V.ballPosition.y), ve.setVisibility(An);
}
function It(e = V.ballPosition.x, t = V.ballPosition.y, o = "main") {
  ve.expand(void 0, void 0, o), Wn(e, t), Ye(), ve.setVisibility(!0);
}
function Ms(e) {
  if (e.id === "toggle-edit-shortcuts") {
    Pn();
    return;
  }
  if (qe && e.url) {
    de.show({
      appName: m("navwheel.appName"),
      title: m("navwheel.editingNotice"),
      message: m("navwheel.editingHint"),
      duration: 2500
    });
    return;
  }
  if (!(e.tool && !Lo(e.tool) || !e.url && !e.mode && e.id !== "launcher" && !Lo(e.id))) {
    if (e.mode) {
      Eo(e.mode);
      return;
    }
    if (xt(), e.url) {
      window.open(e.url, "_blank");
      return;
    }
    if (e.tool) {
      window.triggerToolShortcut?.(e.tool);
      return;
    }
    e.id === "launcher" ? (typeof window < "u" && window.scrollTo({ top: 0, left: 0, behavior: "instant" }), _t.exit(), document.body && (document.body.dataset.page = "home")) : _t.enter(e.id);
  }
}
function Pn() {
  qe = !qe, qe ? (de.show({
    appName: m("navwheel.appName"),
    title: m("navwheel.enterEditMode"),
    message: m("navwheel.editModeDesc"),
    duration: 5e3
  }), Ye()) : (de.show({
    appName: m("navwheel.appName"),
    title: m("navwheel.editDone"),
    message: m("navwheel.editSaved"),
    duration: 2e3
  }), Ye());
}
async function Es(e) {
  if (!qe || !e || !e.url) return !1;
  try {
    const t = await pt()?.local?.get(["siteShelfLinks", "logicweaverNavWheelShortcutsV1"]), o = Array.isArray(t?.siteShelfLinks) ? t.siteShelfLinks : Array.isArray(t?.logicweaverNavWheelShortcutsV1) ? t.logicweaverNavWheelShortcutsV1 : [], i = o.findIndex((c) => c.url === e.url);
    if (i >= 0) {
      const c = o.filter((u, a) => a !== i);
      return await pt()?.local?.set({ siteShelfLinks: c, logicweaverNavWheelShortcutsV1: c }), await Ae.loadShortcuts(), Ye(), de.show({
        appName: m("navwheel.appName"),
        title: m("navwheel.removedNotice"),
        message: m("navwheel.removedSite", { name: e.title || e.url }),
        duration: 2e3
      }), !0;
    }
    if (o.length >= 12)
      return de.show({
        appName: m("navwheel.appName"),
        title: m("navwheel.limitTitle"),
        message: m("navwheel.maxLimitNotice"),
        duration: 2500
      }), !0;
    const s = {
      id: String(e.id || `wheel-${Date.now()}`),
      title: e.title || m("navwheel.site"),
      url: e.url,
      icon: e.icon || "",
      customIcon: e.customIcon || ""
    }, l = [...o, s];
    return await pt()?.local?.set({ siteShelfLinks: l, logicweaverNavWheelShortcutsV1: l }), await Ae.loadShortcuts(), Ye(), de.show({
      appName: m("navwheel.appName"),
      title: m("navwheel.addedTitle"),
      message: m("navwheel.addedNotice", { name: s.title }),
      duration: 2500
    }), !0;
  } catch (t) {
    return console.warn("[NavWheel] 即时处理快捷方式失败", t), !1;
  }
}
async function As(e) {
  try {
    const t = await pt()?.local?.get(["siteShelfLinks", "logicweaverNavWheelShortcutsV1"]), o = Array.isArray(t?.siteShelfLinks) ? t.siteShelfLinks : Array.isArray(t?.logicweaverNavWheelShortcutsV1) ? t.logicweaverNavWheelShortcutsV1 : [], i = o.find((l) => String(l.id) === String(e)), s = o.filter((l) => String(l.id) !== String(e));
    await pt()?.local?.set({ siteShelfLinks: s, logicweaverNavWheelShortcutsV1: s }), await Ae.loadShortcuts(), Ye(), i && de.show({
      appName: m("navwheel.appName"),
      title: m("navwheel.removedNotice"),
      message: m("navwheel.removedSite", { name: i.title || m("navwheel.site") }),
      duration: 2500
    });
  } catch (t) {
    console.warn("[NavWheel] 删除快捷方式失败", t);
  }
}
function Gi(e) {
  st = { x: e.clientX, y: e.clientY };
}
function qi(e) {
  e.button === 1 && (e.preventDefault(), e.stopPropagation(), st = { x: e.clientX, y: e.clientY }, V.isExpanded ? xt() : It(e.clientX, e.clientY));
}
function Yi(e) {
  e.button === 1 && e.preventDefault();
}
function Xi(e) {
  if (e.key === "Escape") {
    if (qe) {
      e.preventDefault(), e.stopPropagation(), qe = !1, Ls.clear(), Is.clear(), Ye(), de.show({
        appName: m("navwheel.appName"),
        title: m("navwheel.exitedEditing"),
        duration: 1500
      });
      return;
    }
    if (!V.isExpanded || _i.active) return;
    e.preventDefault(), e.stopPropagation(), V.mode === "shortcuts" ? Eo("main") : xt();
  }
}
function Ws(e) {
  try {
    const t = globalThis.chrome;
    if (typeof t?.runtime?.getURL == "function")
      return t.runtime.getURL("_favicon/?pageUrl=" + encodeURIComponent(e) + "&size=64");
  } catch {
  }
  return "";
}
function Ps(e) {
  const t = e.customIcon || e.icon;
  if (t && typeof t == "string" && !/google\.com\/s2\/favicons|icons\.duckduckgo/i.test(t))
    return t;
  if (e.url) {
    const o = qr(e.url);
    if (o) return o;
    const i = Ws(e.url);
    if (i) return i;
  }
  return e.icon || "🔗";
}
const Ae = {
  async start() {
    if (!Kt) {
      Kt = !0, ii = et(Ze, () => {
        V.isExpanded && Ye();
      }), st = { x: Math.round(window.innerWidth / 2), y: Math.round(window.innerHeight / 2) }, ve.setActionHandler((e, t) => {
        if (e === "hub:click")
          V.isExpanded ? V.mode === "shortcuts" ? Eo("main") : xt() : It();
        else if (e === "sector:click" || e === "container:click") {
          const o = Jt.find((i) => i.id === t?.id || e === "container:click" && i.id === V.activeSectorId);
          o && Ms(o);
        } else if (e === "sector:hover") {
          const o = V.sectors.find((i) => i.id === t?.id);
          o && (ve.setHub({ icon: o.icon, title: o.title, desc: o.desc, active: !0 }), ve.setActiveSector(o.id), ve.setBeam(o.angleDeg, Jt.length));
        } else e === "sector:leave" && (ve.setActiveSector(null), ve.setBeam(null, 0), ve.setHub(V.mode === "shortcuts" ? { icon: "🔙", title: m("navwheel.shortcuts") } : V.mode === "tools" ? { icon: "🧰", title: m("navwheel.tools") } : null));
      }), window.addEventListener("logicweaver:dock-modules-changed", Ui), window.addEventListener("pointermove", Gi, { passive: !0 }), window.addEventListener("mousedown", qi, !0), window.addEventListener("auxclick", Yi, !0), window.addEventListener("keydown", Xi, !0), Ut = (e, t) => {
        t === "local" && (e.siteShelfLinks || e.logicweaverNavWheelShortcutsV1) && this.loadShortcuts();
      }, pt()?.onChanged?.addListener(Ut);
      try {
        if (!Kt) return;
        An = !1, ve.setVisibility(!1);
      } catch {
      }
      await this.loadShortcuts(), Ye();
    }
  },
  stop() {
    Kt = !1, ii?.(), ii = null, ve.setActionHandler(null), window.removeEventListener("logicweaver:dock-modules-changed", Ui), window.removeEventListener("pointermove", Gi), window.removeEventListener("mousedown", qi, !0), window.removeEventListener("auxclick", Yi, !0), window.removeEventListener("keydown", Xi, !0), Ut && pt()?.onChanged?.removeListener(Ut), Ut = null;
  },
  async loadShortcuts() {
    try {
      const e = await pt()?.local?.get(["siteShelfLinks", "logicweaverNavWheelShortcutsV1"]);
      if (!Kt) return;
      const t = e?.siteShelfLinks?.length ? e.siteShelfLinks : e?.logicweaverNavWheelShortcutsV1;
      gi = (Array.isArray(t) ? t : []).map((o, i) => ({
        id: String(o.id || `wheel-${i}`),
        title: String(o.title || o.url || m("navwheel.site")),
        desc: String(o.url || ""),
        url: String(o.url || ""),
        icon: Ps(o)
      })), V.mode === "shortcuts" && Ye();
    } catch (e) {
      console.warn("[NavWheel] 读取快捷方式失败", e);
    }
  },
  open(e, t) {
    It(e ?? st.x, t ?? st.y);
  },
  close: xt,
  get isEditingShortcuts() {
    return qe;
  },
  isLinkInWheel(e) {
    return e ? gi.some((t) => t.url === e) : !1;
  },
  toggleEditingShortcuts: Pn,
  handleLinkSelection: Es,
  removeShortcut: As,
  toggle(e = !1) {
    V.isExpanded ? xt() : e ? It(st.x, st.y) : It();
  },
  toggleTools(e = !0) {
    V.isExpanded && V.mode === "tools" ? xt() : It(
      e ? st.x : V.ballPosition.x,
      e ? st.y : V.ballPosition.y,
      "tools"
    );
  },
  setMode(e) {
    Eo(e);
  }
};
class Wt {
  constructor() {
    this.activeShortcuts = { ...qo }, this.isListenerBound = !1, this.storageListenerBound = !1, this.shortcutReadVersion = 0, this.initShortcuts();
  }
  static getInstance() {
    return Wt.instance || (Wt.instance = new Wt()), Wt.instance;
  }
  getShortcuts() {
    return { ...this.activeShortcuts };
  }
  async setShortcut(t, o) {
    if (typeof t != "string" || !t || typeof o != "string")
      throw new Error("快捷键参数无效，未保存");
    if (typeof chrome > "u" || !chrome.storage?.local)
      throw new Error("快捷键存储不可用，未保存");
    const { optionsService: i, SHORTCUT_STORAGE_KEY: s } = await import("./options.service-CuWvKZk_.js").then((I) => I.d), c = (await pi(s))[s], u = { ...c || {}, [t]: o }, a = this.shortcutReadVersion, y = await i.saveSettings(
      { [s]: u },
      { [s]: c }
    );
    a === this.shortcutReadVersion && (++this.shortcutReadVersion, this.applyShortcutOverrides(y[s]));
  }
  applyShortcutOverrides(t) {
    const o = t && typeof t == "object" && !Array.isArray(t) ? Object.entries(t).filter((i) => Object.prototype.hasOwnProperty.call(qo, i[0]) && typeof i[1] == "string") : [];
    this.activeShortcuts = { ...qo, ...Object.fromEntries(o) };
  }
  async initShortcuts() {
    if (!(typeof chrome > "u" || !chrome.storage?.local))
      try {
        !this.storageListenerBound && chrome.storage?.onChanged?.addListener && (chrome.storage.onChanged.addListener((i, s) => {
          s === "local" && Object.prototype.hasOwnProperty.call(i, "customShortcuts") && (++this.shortcutReadVersion, this.applyShortcutOverrides(i.customShortcuts.newValue));
        }), this.storageListenerBound = !0);
        const t = ++this.shortcutReadVersion, o = await pi("customShortcuts");
        t === this.shortcutReadVersion && this.applyShortcutOverrides(o?.customShortcuts);
      } catch {
      }
  }
  /**
   * 分发触发指定工具的快捷动作
   */
  triggerToolShortcut(t) {
    if (!t || !Di(t)) return !1;
    if (Oe(t))
      return $e.handleToolClick(t), !0;
    switch (t) {
      case "bookmarks":
        return Po.toggle(), !0;
      case "settings":
        return St.open(), !0;
      case "nav-wheel":
        return Ae.toggle(!0), !0;
      case "toolbox":
        return Ae.toggleTools(!0), !0;
      case "search": {
        if (St.state.isOpen && St.close(), typeof document < "u") {
          const o = document.getElementById("search-input");
          if (o)
            return o.scrollIntoView({ block: "center", behavior: "auto" }), o.focus(), o.select(), !0;
        }
        return !1;
      }
      default: {
        const o = window.LogicWeaverWindowTabs;
        return o?.isOpen?.(t) ? (o.isActive?.(t) ? o.minimize(t) : o.activate(t), !0) : o?.open ? (o.open(t), !0) : !1;
      }
    }
  }
  /**
   * 绑定全局键盘监听器
   */
  bindGlobalListener() {
    this.isListenerBound || typeof window > "u" || (this.isListenerBound = !0, window.addEventListener(
      "keydown",
      (t) => {
        if (_i.active || t.defaultPrevented || t.isComposing || t.repeat || t.target && (t.target.matches("input, textarea, select") || t.target.isContentEditable) && !t.altKey && !t.ctrlKey && !t.metaKey)
          return;
        const i = $r(t);
        if (!i) return;
        const s = i.toLowerCase();
        for (const [l, c] of Object.entries(this.activeShortcuts))
          if (!(!c || !Di(l)) && c.toLowerCase().replace(/^cmd\+/, "meta+") === s) {
            t.preventDefault(), t.stopPropagation(), this.triggerToolShortcut(l);
            break;
          }
      },
      !0
    ));
  }
}
const wi = Wt.getInstance();
class Pt {
  constructor() {
    this._isVisible = j(typeof document < "u" ? !document.hidden : !0), this.callbacks = /* @__PURE__ */ new Set(), this.activeIntervals = /* @__PURE__ */ new Set(), typeof document < "u" && document.addEventListener("visibilitychange", () => {
      const t = !document.hidden;
      if (this._isVisible.value = t, t) {
        this.resumeIntervals();
        try {
          window.dispatchEvent(new CustomEvent("logicweaver:page-visible"));
        } catch {
        }
      } else {
        this.pauseIntervals();
        try {
          window.dispatchEvent(new CustomEvent("logicweaver:page-hidden"));
        } catch {
        }
      }
      for (const o of this.callbacks)
        try {
          o(t);
        } catch (i) {
          console.warn("[PageVisibility] callback error:", i);
        }
    });
  }
  static getInstance() {
    return Pt.instance || (Pt.instance = new Pt()), Pt.instance;
  }
  get isVisible() {
    return Tt(this._isVisible);
  }
  isVisibleNow() {
    return typeof document < "u" ? !document.hidden : !0;
  }
  onChange(t) {
    return this.callbacks.add(t), () => {
      this.callbacks.delete(t);
    };
  }
  /**
   * 创建低功耗定时任务：后台标签自动暂停定时器，切回前台时自动无感唤醒并立即执行一次
   */
  createInterval(t, o) {
    const i = {
      handler: t,
      intervalMs: o,
      timerId: null
    };
    return { start: () => {
      this.activeIntervals.add(i), this.isVisibleNow() && !i.timerId && (i.timerId = setInterval(i.handler, i.intervalMs));
    }, stop: () => {
      this.activeIntervals.delete(i), i.timerId && (clearInterval(i.timerId), i.timerId = null);
    } };
  }
  pauseIntervals() {
    for (const t of this.activeIntervals)
      t.timerId && (clearInterval(t.timerId), t.timerId = null);
  }
  resumeIntervals() {
    for (const t of this.activeIntervals)
      if (!t.timerId) {
        try {
          t.handler();
        } catch {
        }
        t.timerId = setInterval(t.handler, t.intervalMs);
      }
  }
}
const Ds = Pt.getInstance(), Ji = [
  { name: "深圳", admin: "广东", pinyin: "shenzhen" },
  { name: "武汉", admin: "湖北", pinyin: "wuhan" },
  { name: "北京", admin: "北京", pinyin: "beijing" },
  { name: "上海", admin: "上海", pinyin: "shanghai" },
  { name: "广州", admin: "广东", pinyin: "guangzhou" },
  { name: "成都", admin: "四川", pinyin: "chengdu" },
  { name: "杭州", admin: "浙江", pinyin: "hangzhou" },
  { name: "重庆", admin: "重庆", pinyin: "chongqing" },
  { name: "南京", admin: "江苏", pinyin: "nanjing" },
  { name: "西安", admin: "陕西", pinyin: "xian" },
  { name: "苏州", admin: "江苏", pinyin: "suzhou" },
  { name: "天津", admin: "天津", pinyin: "tianjin" },
  { name: "郑州", admin: "河南", pinyin: "zhengzhou" },
  { name: "长沙", admin: "湖南", pinyin: "changsha" },
  { name: "东莞", admin: "广东", pinyin: "dongguan" },
  { name: "佛山", admin: "广东", pinyin: "foshan" },
  { name: "宁波", admin: "浙江", pinyin: "ningbo" },
  { name: "青岛", admin: "山东", pinyin: "qingdao" },
  { name: "合肥", admin: "安徽", pinyin: "hefei" },
  { name: "福州", admin: "福建", pinyin: "fuzhou" },
  { name: "厦门", admin: "福建", pinyin: "xiamen" },
  { name: "济南", admin: "山东", pinyin: "jinan" },
  { name: "沈阳", admin: "辽宁", pinyin: "shenyang" },
  { name: "大连", admin: "辽宁", pinyin: "dalian" },
  { name: "哈尔滨", admin: "黑龙江", pinyin: "haerbin" },
  { name: "长春", admin: "吉林", pinyin: "changchun" },
  { name: "昆明", admin: "云南", pinyin: "kunming" },
  { name: "贵阳", admin: "贵州", pinyin: "guiyang" },
  { name: "南宁", admin: "广西", pinyin: "nanning" },
  { name: "乌鲁木齐", admin: "新疆", pinyin: "wulumuqi" },
  { name: "兰州", admin: "甘肃", pinyin: "lanzhou" },
  { name: "海口", admin: "海南", pinyin: "haikou" },
  { name: "三亚", admin: "海南", pinyin: "sanya" },
  { name: "银川", admin: "宁夏", pinyin: "yinchuan" },
  { name: "西宁", admin: "青海", pinyin: "xining" },
  { name: "呼和浩特", admin: "内蒙古", pinyin: "huhehaote" },
  { name: "拉萨", admin: "西藏", pinyin: "lasa" },
  { name: "石家庄", admin: "河北", pinyin: "shijiazhuang" },
  { name: "太原", admin: "山西", pinyin: "taiyuan" },
  { name: "南昌", admin: "江西", pinyin: "nanchang" },
  { name: "无锡", admin: "江苏", pinyin: "wuxi" },
  { name: "香港", admin: "中国香港", pinyin: "xianggang" },
  { name: "澳门", admin: "中国澳门", pinyin: "aomen" },
  { name: "台北", admin: "中国台湾", pinyin: "taibei" },
  { name: "Tokyo", admin: "日本", pinyin: "tokyo" },
  { name: "London", admin: "英国", pinyin: "london" },
  { name: "New York", admin: "美国", pinyin: "newyork" }
];
function mo(e) {
  return e === 0 ? { emoji: "☀️", label: m("weather.condition.clear") } : e <= 2 ? { emoji: "🌤️", label: m("weather.condition.mainlyClear") } : e === 3 ? { emoji: "☁️", label: m("weather.condition.cloudy") } : e === 45 || e === 48 ? { emoji: "🌫️", label: m("weather.condition.fog") } : e >= 51 && e <= 57 ? { emoji: "🌦️", label: m("weather.condition.drizzle") } : e >= 61 && e <= 67 ? { emoji: "🌧️", label: m("weather.condition.rain") } : e >= 71 && e <= 77 ? { emoji: "🌨️", label: m("weather.condition.snow") } : e >= 80 && e <= 82 ? { emoji: "🌧️", label: m("weather.condition.rainShower") } : e >= 85 && e <= 86 ? { emoji: "🌨️", label: m("weather.condition.snowShower") } : e >= 95 ? { emoji: "⛈️", label: m("weather.condition.thunderstorm") } : { emoji: "🌡️", label: m("weather.condition.unknown") };
}
class Dt {
  constructor() {
    this.currentCity = "武汉", this.isRefreshing = !1, this.activeRequestId = 0, this.lastRawForecastData = null, this.initStorage();
  }
  static getInstance() {
    return Dt.instance || (Dt.instance = new Dt()), Dt.instance;
  }
  cancel() {
    this.activeRequestId++, this.isRefreshing = !1;
  }
  async initStorage() {
    if (typeof chrome < "u" && chrome.storage?.local)
      try {
        const t = await chrome.storage.local.get(["city"]);
        t.city && (this.currentCity = t.city);
      } catch {
      }
    else if (typeof localStorage < "u") {
      const t = localStorage.getItem("weatherCity");
      t && (this.currentCity = t);
    }
  }
  getCurrentCity() {
    return this.currentCity;
  }
  async changeCity(t) {
    const o = t.trim();
    o && (this.currentCity = o, typeof chrome < "u" && chrome.storage?.local ? await chrome.storage.local.set({ city: o }).catch(() => {
    }) : typeof localStorage < "u" && localStorage.setItem("weatherCity", o), await this.loadWeather(o));
  }
  reformatCurrentWeather() {
    if (!this.lastRawForecastData) return;
    const { city: t, loc: o, d: i } = this.lastRawForecastData;
    this.applyForecastPayload(t, o, i);
  }
  applyForecastPayload(t, o, i) {
    const s = mo(i.current?.weather_code ?? 0), l = Math.round(i.current?.temperature_2m ?? 0), c = i.hourly?.time || [], u = Date.now();
    let a = c.findIndex((_) => new Date(_).getTime() >= u);
    a < 0 && (a = 0);
    const y = [];
    for (let _ = a; _ < Math.min(a + 5, c.length); _++) {
      const R = _ === a ? m("weather.now") : m("weather.hourSuffix", { hour: new Date(c[_]).getHours() }), B = mo(i.hourly.weather_code[_]), L = Math.round(i.hourly.temperature_2m[_]);
      y.push({ time: R, emoji: B.emoji, temp: L });
    }
    let I = m("weather.noRain12h");
    for (let _ = a; _ < Math.min(a + 12, c.length); _++) {
      const R = i.hourly.weather_code[_], B = i.hourly.precipitation_probability?.[_] || 0;
      if (R >= 51 || B >= 60) {
        const L = new Date(c[_]).getHours(), b = R >= 71 && R <= 77 || R === 85 || R === 86 ? m("weather.snow") : m("weather.rain"), H = B ? ` (${B}%)` : "";
        I = m("weather.expectPrecip", { time: `${L}:00`, type: b, prob: H });
        break;
      }
    }
    const S = [m("weather.today"), m("weather.tomorrow"), m("weather.afterTomorrow")], d = [], C = i.daily?.time?.length || 0;
    for (let _ = 1; _ < Math.min(3, C); _++) {
      const R = S[_] || m("weather.plusDays", { count: _ }), B = mo(i.daily.weather_code[_]), L = `${Math.round(i.daily.temperature_2m_max[_])}°/${Math.round(i.daily.temperature_2m_min[_])}°`;
      d.push({ label: R, emoji: B.emoji, tempRange: L });
    }
    const w = Math.round(i.daily?.temperature_2m_max?.[0] ?? l), h = Math.round(i.daily?.temperature_2m_min?.[0] ?? l), f = m("weather.tempRange", { cond: s.label, max: w, min: h }), k = {
      cityName: o.name || t,
      currentEmoji: s.emoji,
      currentTemp: l,
      subText: f,
      rainText: I,
      hours: y,
      days: d
    };
    if (Ue.ready(k, t), i.daily?.time) {
      const _ = [
        m("weather.weekday.sun"),
        m("weather.weekday.mon"),
        m("weather.weekday.tue"),
        m("weather.weekday.wed"),
        m("weather.weekday.thu"),
        m("weather.weekday.fri"),
        m("weather.weekday.sat")
      ], R = [];
      for (let B = 0; B < i.daily.time.length; B++) {
        const L = new Date(i.daily.time[B]), x = B === 0 ? m("weather.today") : B === 1 ? m("weather.tomorrow") : B === 2 ? m("weather.afterTomorrow") : _[L.getDay()], b = mo(i.daily.weather_code[B]);
        R.push({
          date: `${L.getMonth() + 1}/${L.getDate()}`,
          dayName: x,
          emoji: b.emoji,
          condition: b.label,
          highTemp: Math.round(i.daily.temperature_2m_max[B]),
          lowTemp: Math.round(i.daily.temperature_2m_min[B]),
          rainProb: i.daily.precipitation_probability_max?.[B] || 0
        });
      }
      Ue.setForecastDays(R);
    }
    const E = {
      humidity: i.current?.relative_humidity_2m ? `${i.current.relative_humidity_2m}%` : "60%",
      wind: i.current?.wind_speed_10m ? `${Math.round(i.current.wind_speed_10m)} km/h` : m("weather.detail.windLight"),
      uvIndex: m("weather.detail.uvNormal"),
      airQuality: m("weather.detail.airGood")
    };
    Ue.setDetailInfo(E);
  }
  filterCities(t, o = 8) {
    const i = t.trim().toLowerCase();
    if (!i) return Ji.slice(0, o);
    const s = [];
    for (const l of Ji) {
      const c = l.name.toLowerCase(), u = l.pinyin.toLowerCase(), a = l.admin.toLowerCase();
      if ((c.startsWith(i) || u.startsWith(i) || c.includes(i) || u.includes(i) || a.includes(i)) && s.push(l), s.length >= o) break;
    }
    return s;
  }
  async loadWeather(t) {
    const o = (t || this.currentCity || "").trim();
    if (!o) {
      Ue.unconfigured();
      return;
    }
    if (this.isRefreshing) return;
    this.isRefreshing = !0;
    const i = ++this.activeRequestId;
    Ue.loading(o);
    try {
      const s = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(o)}&count=1&language=zh&format=json`, l = await fetch(s);
      if (i !== this.activeRequestId || O.state === "unconfigured") {
        this.isRefreshing = !1;
        return;
      }
      const u = (await l.json()).results?.[0];
      if (!u) {
        i === this.activeRequestId && O.state !== "unconfigured" && Ue.notFound(o), this.isRefreshing = !1;
        return;
      }
      const a = `https://api.open-meteo.com/v1/forecast?latitude=${u.latitude}&longitude=${u.longitude}&current=temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m&hourly=temperature_2m,weather_code,precipitation_probability&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max&forecast_days=7&timezone=auto`, y = await fetch(a);
      if (i !== this.activeRequestId || O.state === "unconfigured") {
        this.isRefreshing = !1;
        return;
      }
      const I = await y.json();
      this.lastRawForecastData = { city: o, loc: u, d: I }, i === this.activeRequestId && O.state !== "unconfigured" && this.applyForecastPayload(o, u, I);
    } catch (s) {
      i === this.activeRequestId && O.state !== "unconfigured" && Ue.error(s?.message || "天气加载失败，右键此处可重新选择地点。", o);
    } finally {
      i === this.activeRequestId && (this.isRefreshing = !1);
    }
  }
}
const Mt = Dt.getInstance();
function Bs(e, t) {
  window.LogicWeaverIntro = it, window.LogicWeaverStartupIntro = it, window.LogicWeaverNotifications = de, window.LogicWeaverWindowManager = $e, window.LogicWeaverWindowTabs = $e, window.LogicWeaverDomFreezer = Lr, window.LogicWeaverWallpaperService = $o, window.LogicWeaverProfileService = ji;
  try {
    ji.init();
  } catch (o) {
    console.error("[ProfileService] init failed:", o);
  }
  window.LogicWeaverBookmarksService = ln, window.LogicWeaverCalendarService = yr, window.LogicWeaverWeather = Ue, window.LogicWeaverWeatherService = Mt, window.LogicWeaverClock = At, window.LogicWeaverSearch = rr, window.LogicWeaverSearchService = sr, Object.defineProperty(window, "LogicWeaverAiHotService", {
    configurable: !0,
    get: () => {
      import("./aihot.service-D0nXaqSw.js").then((o) => o.d).then(({ aiHotService: o }) => {
        window.LogicWeaverAiHotService = o;
      });
    }
  }), window.LogicWeaverHomeMusic = Qe, window.LogicWeaverProfileMenu = eo, window.LogicWeaverWorkspaceLaunchers = xi, window.LogicWeaverMacDock = lt, window.LogicWeaverFullscreen = _t, window.enterFullscreenCard = (o) => _t.enter(o), window.exitFullscreenCard = () => _t.exit(), window.cycleFullscreenCard = () => _t.cycle(), window.LogicWeaverPageVisibility = Ds, window.LogicWeaverBackgroundLibrary = Ni, window.LogicWeaverNotificationCenter = Zt, window.LogicWeaverBookmarkMenu = yi, window.LogicWeaverBookmarkPanel = Po, window.LogicWeaverBookmarkFolderStrip = cn, window.LogicWeaverSettings = St, window.LogicWeaverClockSettings = Ct, window.LogicWeaverBiliTheater = Xt, window.LogicWeaverBilibiliService = Bi, window.getBiliJct = () => Bi.getBiliJct(), window.LogicWeaverBiliMiniPlayer = bo, window.openBiliMiniPlayer = (o) => bo.openVideo(o), window.LogicWeaverAihotViewer = Ci, window.LogicWeaverNavWheel = ve, window.openNavWheel = (o, i) => Ae.open(o, i), window.closeNavWheel = () => Ae.close(), window.toggleNavWheel = (o) => Ae.toggle(o), window.toggleToolWheel = (o) => Ae.toggleTools(o), window.setNavWheelMode = (o) => Ae.setMode(o), window.LogicWeaverShortcuts = wi, window.triggerToolShortcut = (o) => wi.triggerToolShortcut(o), window.LogicWeaverCommands = e, window.LogicWeaverFeatures = t, window.LogicWeaverGitHubStatus = fn, window.LogicWeaverGitHubFolders = gn, window.LogicWeaverGitHubHero = wn, window.LogicWeaverGitHubRepositories = ut, window.LogicWeaverGitHubBatchBar = Yt, window.LogicWeaverTodoistLabels = br, window.LogicWeaverTodoistWorkspace = kr, window.LogicWeaverTodoistCalendarSidebar = _r, window.LogicWeaverTodoistTaskList = Cr, window.LogicWeaverBiliMessagePanel = bt, window.LogicWeaverStickerBoard = Br, window.LogicWeaverStickersService = Rr, window.LogicWeaverBiliFavorites = yn, window.LogicWeaverBiliRadioTape = Dr, window.LogicWeaverBiliOrganizerDialogs = Er, window.LogicWeaverBiliUpGroupManager = Ar, window.LogicWeaverBiliUpPreview = xo, window.LogicWeaverAihotFeed = bn, window.LogicWeaverGitHubTrending = kn, window.LogicWeaverTodoistMainWorkspace = xr, window.LogicWeaverTodoistTaskDetail = _s, window.openBiliTheater = (o) => Xt.openVideo(o), window.closeBiliTheater = () => Xt.close(), window.showWindowsToast = (o) => {
    if (!o) return null;
    const i = Go(o.target) || Pi(o.url) || (o.appType === "bili" ? mr([o.title, o.subtitle, o.message].filter((s) => typeof s == "string").join(" ")) : void 0);
    return de.show({
      ...o,
      target: i,
      onClick: () => {
        if (typeof o?.onClick == "function") return o.onClick();
        if (i) return Zt.openTarget(i);
        if (o?.url) {
          window.open(o.url, "_blank");
          return;
        }
      }
    });
  }, window.showToast = (o, i = !1, s = 3200) => window.showWindowsToast({
    appName: "系统提醒",
    icon: i ? "assets/error.svg" : "assets/logo.png",
    title: i ? "操作提醒" : "系统提醒",
    subtitle: o,
    duration: s
  }), window.showBiliToast = (o, i = 3200, s = {}) => {
    const l = typeof i == "object" && i ? i : s, c = typeof i == "number" ? i : 3200, u = l.isError || /失败|错误|异常|未获取|未找到/i.test(o), a = l.title || (u ? "B站操作未完成" : "哔哩哔哩"), y = l.subtitle || (o.length > 36 ? "" : o), I = l.message || (l.subtitle || o.length > 36 ? o : ""), S = {
      id: l.id || `bili_toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      appType: "bili",
      appName: "哔哩哔哩",
      icon: "assets/bilibili.svg",
      title: a,
      subtitle: y || o,
      message: I && I !== y ? I : "",
      showActions: !!(l.showActions || l.actionLabel),
      actionLabel: l.actionLabel || "",
      onClick: l.onClick || null,
      target: Go(l.target) || Pi(l.url) || Go({ type: "bili-video", bvid: l.bvid, aid: l.aid ? String(l.aid) : void 0 }),
      url: l.url,
      duration: Math.max(3e3, c)
    };
    return window.showWindowsToast(S);
  }, window.showFetchToast = (o, i, s = "", l = "assets/logo.png", c = 3200) => window.showWindowsToast({
    appName: o,
    title: i,
    subtitle: s,
    icon: l || "assets/logo.png",
    duration: c,
    showActions: !1,
    actionLabel: "",
    appType: "fetch"
  }), window.LogicWeaverKineticDrag = Yr, window.LogicWeaverMarkdownAst = Xr, window.setLauncherBackground = (o) => $o.setWallpaper(o), window.backgroundDbClear = (o) => Sr(o), window.openBackgroundHistory = () => Ni.openDialog(), Vi("biliMiniPlayer", bo.machine), Vi("neteaseAuth", Qe.authMachine), window.__TAB_MACHINES__ = xs();
}
const Te = ue({
  isOpen: !1,
  query: "",
  selectedIndex: 0
});
let fo = null;
const Dn = {
  get state() {
    return Te;
  },
  open() {
    Te.isOpen || (Te.isOpen = !0, Te.query = "", Te.selectedIndex = 0, fo = $e.pushModalCloser(() => (this.close(), !0)));
  },
  close() {
    Te.isOpen && (Te.isOpen = !1, Te.query = "", Te.selectedIndex = 0, fo && (fo(), fo = null));
  },
  toggle() {
    Te.isOpen ? this.close() : this.open();
  },
  setQuery(e) {
    Te.query = e, Te.selectedIndex = 0;
  },
  selectNext(e) {
    e <= 0 || (Te.selectedIndex = (Te.selectedIndex + 1) % e);
  },
  selectPrev(e) {
    e <= 0 || (Te.selectedIndex = (Te.selectedIndex - 1 + e) % e);
  },
  async executeCommand(e) {
    this.close();
    try {
      await Bo.execute(e.id, void 0, "command-palette");
    } catch (t) {
      console.warn(`[CommandPalette] Failed to execute ${e.id}:`, t);
    }
  }
};
typeof window < "u" && window.addEventListener("keydown", (e) => {
  if (_i.active || e.defaultPrevented || e.isComposing || e.repeat) return;
  const t = (e.key || "").toLowerCase(), o = (e.ctrlKey || e.metaKey) && t === "k", i = e.altKey && (e.code === "Space" || t === " ");
  (o || i) && (e.preventDefault(), e.stopPropagation(), Dn.toggle());
}, !0);
function Rs(e) {
  e.register({
    id: "palette.toggle",
    title: "打开全局命令中心 (Spotlight)",
    category: "界面",
    keywords: ["命令", "palette", "spotlight", "raycast", "搜索", "cmd"],
    concurrency: "drop",
    run: () => Dn.toggle()
  }), e.register({
    id: "intro.skip",
    title: "跳过开屏动画",
    category: "界面",
    keywords: ["开屏", "启动", "skip"],
    concurrency: "drop",
    enabled: () => it.enabled && !it.finished,
    run: () => it.skip("COMMAND SKIP")
  }), e.register({
    id: "notifications.clear",
    title: "关闭当前 Toast",
    category: "通知",
    keywords: ["toast", "关闭"],
    description: "只关闭浮动提示，不删除通知中心历史",
    concurrency: "drop",
    enabled: () => de.size > 0,
    run: () => de.clear()
  }), e.register({
    id: "weather.refresh",
    title: "刷新天气数据",
    category: "天气",
    description: "重新拉取当前城市的气象预报",
    keywords: ["天气", "weather", "气温", "预报"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverWeather?.refresh == "function",
    run: () => window.LogicWeaverWeather?.refresh()
  }), e.register({
    id: "weather.change-location",
    title: "切换天气城市",
    category: "天气",
    description: "弹出城市搜索选择气象城市",
    keywords: ["天气", "城市", "地点", "location"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverWeather?.changeLocation == "function",
    run: () => window.LogicWeaverWeather?.changeLocation()
  }), e.register({
    id: "clock.open-settings",
    title: "时钟个性化设置",
    category: "时钟",
    description: "弹出时钟字体、颜色与时区设置菜单",
    keywords: ["时钟", "clock", "字体", "时区", "颜色"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverClock?.openSettings == "function",
    run: () => window.LogicWeaverClock?.openSettings()
  }), e.register({
    id: "search.focus",
    title: "聚焦搜索框",
    category: "搜索",
    description: "聚焦首屏中央搜索框并全选内容",
    keywords: ["搜索", "search", "输入", "查找"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverSearch?.focus == "function",
    run: () => window.LogicWeaverSearch?.focus()
  }), e.register({
    id: "search.cycle-mode",
    title: "切换搜索模式",
    category: "搜索",
    description: "在网页、B站、GitHub、网易云等搜索模式之间切换",
    keywords: ["搜索模式", "bilibili", "github", "netease"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverSearch?.cycleMode == "function",
    run: () => window.LogicWeaverSearch?.cycleMode()
  }), e.register({
    id: "music.toggle-play",
    title: "播放 / 暂停音乐",
    category: "音乐",
    description: "切换音乐播放或暂停状态",
    keywords: ["播放", "暂停", "play", "pause", "music", "塞壬唱片"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverHomeMusic?.togglePlay == "function",
    run: () => window.LogicWeaverHomeMusic?.togglePlay()
  }), e.register({
    id: "music.next",
    title: "播放下一首音乐",
    category: "音乐",
    description: "切换到下一首曲目",
    keywords: ["下一首", "next", "切歌"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverHomeMusic?.next == "function",
    run: () => window.LogicWeaverHomeMusic?.next()
  }), e.register({
    id: "music.prev",
    title: "播放上一首音乐",
    category: "音乐",
    description: "切换到上一首曲目",
    keywords: ["上一首", "prev"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverHomeMusic?.prev == "function",
    run: () => window.LogicWeaverHomeMusic?.prev()
  }), e.register({
    id: "music.open-siren",
    title: "打开塞壬唱片模块",
    category: "音乐",
    description: "打开明日方舟塞壬唱片官方原声模块",
    keywords: ["塞壬", "唱片", "原声", "siren"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverHomeMusic?.togglePicker == "function",
    run: () => window.LogicWeaverHomeMusic?.togglePicker()
  }), e.register({
    id: "music.open-netease",
    title: "打开网易云模块",
    category: "音乐",
    description: "打开网易云音乐工作区",
    keywords: ["网易云", "音乐", "netease"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverHomeMusic?.openPanel == "function",
    run: () => window.LogicWeaverHomeMusic?.openPanel()
  }), e.register({
    id: "github.refresh",
    title: "刷新 GitHub Star",
    category: "GitHub",
    keywords: ["仓库", "收藏", "repository", "star"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverGitHub?.refresh == "function",
    run: () => window.LogicWeaverGitHub?.refresh()
  }), e.register({
    id: "todoist.open",
    title: "打开 Todoist",
    category: "Todoist",
    keywords: ["任务", "待办", "todo"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverTodoist?.open == "function",
    run: () => window.LogicWeaverTodoist?.open()
  }), e.register({
    id: "todoist.refresh",
    title: "刷新 Todoist",
    category: "Todoist",
    keywords: ["任务", "同步", "待办"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverTodoist?.refresh == "function",
    run: () => window.LogicWeaverTodoist?.refresh()
  }), e.register({
    id: "todoist.quick-add",
    title: "快速添加 Todoist 任务",
    category: "Todoist",
    keywords: ["新建", "任务", "quick add"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverTodoist?.quickAdd == "function",
    run: () => window.LogicWeaverTodoist?.quickAdd()
  }), e.register({
    id: "notifications.open-history",
    title: "打开通知中心",
    category: "通知",
    description: "查看保留的重要通知和未读记录",
    keywords: ["通知", "未读", "toast", "历史"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverProfileMenu?.trigger == "function",
    run: () => window.LogicWeaverProfileMenu?.trigger("messages")
  }), e.register({
    id: "profile.refresh",
    title: "刷新 B站账号信息",
    category: "账号",
    description: "重新读取B站用户和消息信息",
    keywords: ["刷新", "账号", "bilibili"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverProfileMenu?.trigger == "function",
    run: () => window.LogicWeaverProfileMenu?.trigger("refresh")
  }), e.register({
    id: "workspace.open-ai",
    title: "打开 AI 助手",
    category: "工作区",
    description: "展开侧边或悬浮 AI 对话助手",
    keywords: ["ai", "助手", "chat", "llm"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverWorkspaceLaunchers?.openWorkspace == "function",
    run: () => window.LogicWeaverWorkspaceLaunchers?.openWorkspace("ai")
  }), e.register({
    id: "workspace.open-todoist",
    title: "打开 Todoist 工作区",
    category: "工作区",
    description: "打开常驻 Todoist 任务工作区",
    keywords: ["todoist", "任务", "待办"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverWorkspaceLaunchers?.openWorkspace == "function",
    run: () => window.LogicWeaverWorkspaceLaunchers?.openWorkspace("todoist")
  }), e.register({
    id: "dock.go-home",
    title: "回到主页视窗",
    category: "Dock",
    description: "退出全屏卡片并平滑滚动回首屏主页",
    keywords: ["主页", "home", "dock"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverMacDock?.triggerItem == "function",
    run: () => window.LogicWeaverMacDock?.triggerItem("home", "home-launcher")
  }), e.register({
    id: "dock.open-bilibili",
    title: "打开 B站全屏收藏",
    category: "Dock",
    description: "展开 B站收藏卡片或切换全屏",
    keywords: ["bilibili", "b站", "收藏"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverMacDock?.triggerItem == "function",
    run: () => window.LogicWeaverMacDock?.triggerItem("target", "daily-bilibili")
  }), e.register({
    id: "dock.open-github",
    title: "打开 GitHub 卡片",
    category: "Dock",
    description: "展开 GitHub 仓库卡片或切换全屏",
    keywords: ["github", "仓库"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverMacDock?.triggerItem == "function",
    run: () => window.LogicWeaverMacDock?.triggerItem("target", "card-github")
  }), e.register({
    id: "wallpaper.open-dialog",
    title: "打开壁纸库",
    category: "壁纸",
    description: "打开壁纸历史与导入视窗",
    keywords: ["壁纸", "wallpaper", "背景"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverBackgroundLibrary?.openDialog == "function",
    run: () => window.LogicWeaverBackgroundLibrary?.openDialog()
  }), e.register({
    id: "wallpaper.close-dialog",
    title: "关闭壁纸库",
    category: "壁纸",
    description: "关闭壁纸历史视窗",
    keywords: ["关闭壁纸", "close wallpaper"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverBackgroundLibrary?.closeDialog == "function",
    run: () => window.LogicWeaverBackgroundLibrary?.closeDialog()
  }), e.register({
    id: "wallpaper.reset",
    title: "恢复默认壁纸",
    category: "壁纸",
    description: "重置为默认纯色主题壁纸",
    keywords: ["重置壁纸", "reset wallpaper"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverBackgroundLibrary?.resetDefault == "function",
    run: () => window.LogicWeaverBackgroundLibrary?.resetDefault()
  }), e.register({
    id: "notifications.close-history",
    title: "关闭通知中心",
    category: "通知",
    keywords: ["关闭通知"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverNotificationCenter?.close == "function",
    run: () => window.LogicWeaverNotificationCenter?.close()
  }), e.register({
    id: "browser-tabs.open",
    title: "标签页管理",
    category: "浏览器",
    keywords: ["标签页", "tabs"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverProfileMenu?.trigger == "function",
    run: () => window.LogicWeaverProfileMenu?.trigger("tabs")
  }), e.register({
    id: "bookmark.close-menu",
    title: "关闭书签操作菜单",
    category: "书签",
    description: "关闭书签右键操作与备注编辑菜单",
    keywords: ["书签菜单", "close bookmark menu"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverBookmarkMenu?.closeMenu == "function",
    run: () => window.LogicWeaverBookmarkMenu?.closeMenu()
  }), e.register({
    id: "settings.open",
    title: "打开设置中心",
    category: "设置",
    description: "打开全局新标签页偏好设置对话框",
    keywords: ["偏好设置", "options", "settings"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverSettings?.open == "function",
    run: () => window.LogicWeaverSettings?.open()
  }), e.register({
    id: "settings.close",
    title: "关闭设置中心",
    category: "设置",
    description: "关闭并释放新标签页设置对话框",
    keywords: ["关闭设置", "close settings"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverSettings?.close == "function",
    run: () => window.LogicWeaverSettings?.close()
  }), e.register({
    id: "clock.open-settings-menu",
    title: "打开时钟个性化设置",
    category: "时钟",
    description: "呼出中央时钟字体、颜色与时区偏好配置菜单",
    keywords: ["时钟字体", "时钟颜色", "时钟时区", "clock settings"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverClockSettings?.open == "function",
    run: () => window.LogicWeaverClockSettings?.open()
  }), e.register({
    id: "clock.close-settings-menu",
    title: "关闭时钟设置菜单",
    category: "时钟",
    description: "关闭中央时钟偏好配置右键菜单",
    keywords: ["关闭时钟菜单", "close clock settings"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverClockSettings?.close == "function",
    run: () => window.LogicWeaverClockSettings?.close()
  }), e.register({
    id: "bilibili.open-theater",
    title: "打开B站视频剧场",
    category: "Bilibili",
    description: "打开B站沉浸视频播放与评论区弹窗",
    keywords: ["B站播放", "bilibili theater", "视频评论"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverBiliTheater?.open == "function",
    run: () => window.LogicWeaverBiliTheater?.open()
  }), e.register({
    id: "bilibili.close-theater",
    title: "关闭B站视频剧场",
    category: "Bilibili",
    description: "关闭B站沉浸视频播放弹窗并停止播放",
    keywords: ["关闭B站", "close bilibili theater"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverBiliTheater?.close == "function",
    run: () => window.LogicWeaverBiliTheater?.close()
  });
}
const Ns = {
  key: 0,
  class: "notice"
}, Os = {
  key: 1,
  class: "muted small"
}, Fs = {
  key: 2,
  class: "notice"
}, Hs = {
  key: 3,
  class: "notice"
}, js = { class: "wx-cur" }, zs = { class: "wx-emoji" }, Vs = { class: "wx-temp" }, Ks = { class: "wx-sub" }, Us = { class: "wx-rain" }, Gs = { class: "wx-hours" }, qs = { class: "hh" }, Ys = { class: "he" }, Xs = { class: "ht" }, Js = { class: "wx-days" }, Qs = ["open"], Zs = { class: "weather-forecast-head" }, ea = { class: "weather-forecast-city-info" }, ta = { class: "weather-forecast-icon" }, oa = { id: "weather-forecast-city-title" }, ia = { class: "small muted" }, na = { class: "weather-forecast-actions" }, ra = ["title"], sa = ["title"], aa = {
  key: 0,
  class: "weather-metrics-grid"
}, la = { class: "weather-metric-item" }, ca = { class: "metric-label" }, da = {
  class: "metric-val",
  id: "weather-forecast-humidity"
}, ua = { class: "weather-metric-item" }, pa = { class: "metric-label" }, ha = {
  class: "metric-val",
  id: "weather-forecast-wind"
}, ma = { class: "weather-metric-item" }, fa = { class: "metric-label" }, ga = {
  class: "metric-val",
  id: "weather-forecast-uv"
}, wa = { class: "weather-metric-item" }, va = { class: "metric-label" }, ya = {
  class: "metric-val",
  id: "weather-forecast-aqi"
}, ba = {
  class: "weather-forecast-list",
  id: "weather-forecast-days-list"
}, ka = { class: "day-date-col" }, _a = { class: "day-name" }, Ca = { class: "day-date small muted" }, xa = { class: "day-weather-col" }, Sa = { class: "day-emoji" }, Ta = { class: "day-cond" }, $a = { class: "day-rain-col" }, La = {
  key: 0,
  class: "rain-tag"
}, Ia = {
  key: 1,
  class: "rain-tag empty"
}, Ma = { class: "day-temp-bar-col" }, Ea = { class: "low-temp" }, Aa = { class: "temp-track" }, Wa = { class: "high-temp" }, Pa = { class: "weather-location-head" }, Da = { class: "weather-location-title-row" }, Ba = { class: "weather-location-title" }, Ra = ["title"], Na = { class: "weather-input-wrapper" }, Oa = ["placeholder"], Fa = ["title"], Ha = {
  type: "submit",
  class: "weather-location-submit"
}, ja = { key: 0 }, za = { class: "weather-section-subtitle" }, Va = {
  key: 0,
  class: "weather-location-suggestions"
}, Ka = ["onClick"], Ua = { class: "weather-suggestion-name" }, Ga = { class: "weather-suggestion-sub" }, qa = {
  key: 1,
  class: "weather-suggestion-empty"
}, Ya = { key: 1 }, Xa = { class: "weather-section-subtitle" }, Ja = { class: "weather-quick-chips-grid" }, Qa = ["onClick"], Za = /* @__PURE__ */ se({
  __name: "WeatherWidget",
  setup(e) {
    const t = j(!1), o = j({ x: 0, y: 0 }), i = j(""), s = j(null), l = j(null), c = ["深圳", "武汉", "北京", "上海", "广州", "成都", "杭州", "南京", "西安", "重庆", "苏州", "天津"], u = Y(() => {
      const k = i.value.trim();
      return k ? Mt.filterCities(k, 6) : [];
    });
    function a(k) {
      const B = k?.clientX ?? window.innerWidth / 2 - 140, L = k?.clientY ?? window.innerHeight / 2 - 320 / 2, x = Math.max(12, Math.min(window.innerWidth - 280 - 12, B)), b = Math.max(12, Math.min(window.innerHeight - 320 - 12, L));
      o.value = { x, y: b }, t.value = !0, i.value = "", ct(() => {
        l.value?.focus();
      });
    }
    function y() {
      t.value = !1, i.value = "";
    }
    async function I(k) {
      const E = k.trim();
      E && (y(), await Mt.changeCity(E));
    }
    function S() {
      const k = i.value.trim();
      k && I(k);
    }
    function d(k) {
      if (!t.value) return;
      const E = k.target;
      s.value && !s.value.contains(E) && y();
    }
    function C(k) {
      t.value && k.key === "Escape" && (k.preventDefault(), y());
    }
    Fe(() => {
      Ue.setRefreshAction(() => {
        Mt.loadWeather();
      }), Ue.setChangeLocationAction((k) => {
        a(k);
      }), Mt.loadWeather(), et(Ze, () => {
        Mt.reformatCurrentWeather();
      }), window.addEventListener("pointerdown", d, !0), window.addEventListener("keydown", C, !0);
    }), mt(() => {
      window.removeEventListener("pointerdown", d, !0), window.removeEventListener("keydown", C, !0);
    });
    function w(k) {
      k.preventDefault(), a(k);
    }
    function h() {
      Ue.closeForecastModal();
    }
    function f(k) {
      k.target?.id === "weather-forecast-dialog" && h();
    }
    return (k, E) => (p(), v("div", {
      class: "weather-widget-container",
      onContextmenu: w
    }, [
      r(O).state === "unconfigured" ? (p(), v("p", Ns, g(r(m)("weather.noCitySet")), 1)) : r(O).state === "loading" ? (p(), v("p", Os, g(r(m)("common.loading")), 1)) : r(O).state === "not_found" ? (p(), v("p", Fs, g(r(m)("weather.cityNotFound", { city: r(O).city })), 1)) : r(O).state === "error" ? (p(), v("p", Hs, g(r(O).errorMessage || r(m)("weather.loadFailed")), 1)) : r(O).state === "ready" && r(O).data ? (p(), v(Q, { key: 4 }, [
        n("div", js, [
          n("span", zs, g(r(O).data.currentEmoji), 1),
          n("span", Vs, g(r(O).data.currentTemp) + "°", 1)
        ]),
        n("p", Ks, g(r(O).data.subText), 1),
        n("p", Us, g(r(O).data.rainText), 1),
        n("div", Gs, [
          (p(!0), v(Q, null, Ce(r(O).data.hours, (_, R) => (p(), v("div", {
            key: R,
            class: "wx-h"
          }, [
            n("span", qs, g(_.time), 1),
            n("span", Ys, g(_.emoji), 1),
            n("span", Xs, g(_.temp) + "°", 1)
          ]))), 128))
        ]),
        n("div", Js, [
          (p(!0), v(Q, null, Ce(r(O).data.days, (_, R) => (p(), v("span", { key: R }, g(_.label) + " " + g(_.emoji) + " " + g(_.tempRange), 1))), 128))
        ])
      ], 64)) : P("", !0),
      n("dialog", {
        id: "weather-forecast-dialog",
        class: "weather-forecast-dialog",
        open: r(O).forecastModalOpen,
        onClick: f
      }, [
        n("div", {
          class: "weather-forecast-shell",
          onClick: E[1] || (E[1] = z(() => {
          }, ["stop"]))
        }, [
          n("header", Zs, [
            n("div", ea, [
              n("span", ta, g(r(O).data?.currentEmoji || "🌤️"), 1),
              n("div", null, [
                n("h3", oa, g(r(O).city || r(O).data?.cityName || r(m)("weather.forecastTitle")), 1),
                n("p", ia, g(r(O).data?.subText || r(m)("weather.forecastSub")), 1)
              ])
            ]),
            n("div", na, [
              n("button", {
                id: "weather-forecast-refresh-btn",
                type: "button",
                class: "weather-forecast-btn",
                title: r(m)("weather.refreshTitle"),
                onClick: E[0] || (E[0] = (_) => r(Ue).refresh())
              }, g(r(m)("weather.refresh")), 9, ra),
              n("button", {
                id: "weather-forecast-close-btn",
                type: "button",
                class: "weather-forecast-close",
                title: r(m)("common.close"),
                onClick: h
              }, " ✕ ", 8, sa)
            ])
          ]),
          r(O).detailInfo ? (p(), v("div", aa, [
            n("div", la, [
              n("span", ca, g(r(m)("weather.metric.humidity")), 1),
              n("span", da, g(r(O).detailInfo.humidity || "50%"), 1)
            ]),
            n("div", ua, [
              n("span", pa, g(r(m)("weather.metric.wind")), 1),
              n("span", ha, g(r(O).detailInfo.wind || (r(Ze) === "en" ? "Breeze" : "微风")), 1)
            ]),
            n("div", ma, [
              n("span", fa, g(r(m)("weather.metric.uv")), 1),
              n("span", ga, g(r(O).detailInfo.uvIndex || (r(Ze) === "en" ? "Moderate" : "中等")), 1)
            ]),
            n("div", wa, [
              n("span", va, g(r(m)("weather.metric.aqi")), 1),
              n("span", ya, g(r(O).detailInfo.airQuality || (r(Ze) === "en" ? "Good" : "良")), 1)
            ])
          ])) : P("", !0),
          n("div", ba, [
            (p(!0), v(Q, null, Ce(r(O).forecastDays, (_, R) => (p(), v("div", {
              key: R,
              class: "weather-forecast-day-row forecast-day-item"
            }, [
              n("div", ka, [
                n("span", _a, g(_.dayName), 1),
                n("span", Ca, g(_.date), 1)
              ]),
              n("div", xa, [
                n("span", Sa, g(_.emoji), 1),
                n("span", Ta, g(_.condition), 1)
              ]),
              n("div", $a, [
                _.rainProb > 0 ? (p(), v("span", La, "☂️ " + g(_.rainProb) + "%", 1)) : (p(), v("span", Ia, g(r(m)("weather.metric.noRain")), 1))
              ]),
              n("div", Ma, [
                n("span", Ea, g(_.lowTemp) + "°", 1),
                n("div", Aa, [
                  n("div", {
                    class: "temp-range-fill",
                    style: ye({
                      left: `${Math.max(0, Math.min(100, (_.lowTemp + 10) * 2))}%`,
                      width: `${Math.max(20, Math.min(80, (_.highTemp - _.lowTemp) * 6))}%`
                    })
                  }, null, 4)
                ]),
                n("span", Wa, g(_.highTemp) + "°", 1)
              ])
            ]))), 128))
          ])
        ])
      ], 8, Qs),
      (p(), ie(ht, { to: "body" }, [
        t.value ? (p(), v("div", {
          key: 0,
          ref_key: "contextMenuRef",
          ref: s,
          class: "weather-location-context-menu",
          style: ye({ left: `${o.value.x}px`, top: `${o.value.y}px` }),
          onClick: E[5] || (E[5] = z(() => {
          }, ["stop"])),
          onContextmenu: E[6] || (E[6] = z(() => {
          }, ["prevent"]))
        }, [
          n("div", Pa, [
            n("div", Da, [
              n("span", Ba, g(r(m)("weather.menu.changeLocation")), 1),
              n("span", {
                class: "weather-location-curr-badge",
                title: r(O).city
              }, [
                E[7] || (E[7] = n("span", { class: "weather-curr-dot" }, null, -1)),
                Be(" " + g(r(O).city || r(m)("weather.menu.unset")), 1)
              ], 8, Ra)
            ])
          ]),
          n("form", {
            class: "weather-location-form",
            onSubmit: z(S, ["prevent"])
          }, [
            n("div", Na, [
              E[8] || (E[8] = n("span", { class: "weather-input-icon" }, "🔍", -1)),
              Do(n("input", {
                ref_key: "inputRef",
                ref: l,
                class: "weather-location-input",
                placeholder: r(m)("weather.menu.inputPlaceholder"),
                "onUpdate:modelValue": E[2] || (E[2] = (_) => i.value = _),
                onKeydown: E[3] || (E[3] = (_) => r(un)(_, S)),
                autocomplete: "off"
              }, null, 40, Oa), [
                [ki, i.value]
              ]),
              i.value ? (p(), v("button", {
                key: 0,
                type: "button",
                class: "weather-input-clear",
                onClick: E[4] || (E[4] = (_) => i.value = ""),
                title: r(m)("weather.menu.clearInput")
              }, "✕", 8, Fa)) : P("", !0)
            ]),
            n("button", Ha, g(r(m)("weather.menu.submit")), 1)
          ], 32),
          i.value.trim() ? (p(), v("div", ja, [
            n("div", za, g(r(m)("weather.menu.suggestions")), 1),
            u.value.length ? (p(), v("div", Va, [
              (p(!0), v(Q, null, Ce(u.value, (_) => (p(), v("button", {
                key: _.name + _.admin,
                type: "button",
                class: "weather-suggestion-item",
                onClick: (R) => I(_.name)
              }, [
                n("span", Ua, g(_.name), 1),
                n("span", Ga, g(_.admin), 1)
              ], 8, Ka))), 128))
            ])) : (p(), v("div", qa, g(r(m)("weather.menu.emptySuggestion")), 1))
          ])) : (p(), v("div", Ya, [
            n("div", Xa, g(r(m)("weather.menu.commonCities")), 1),
            n("div", Ja, [
              (p(), v(Q, null, Ce(c, (_) => n("button", {
                key: _,
                type: "button",
                class: ne(["weather-quick-chip", { active: r(O).city === _ }]),
                onClick: (R) => I(_)
              }, g(_), 11, Qa)), 64))
            ])
          ]))
        ], 36)) : P("", !0)
      ]))
    ], 32));
  }
}), Bn = /* @__PURE__ */ We(Za, [["__scopeId", "data-v-a544e8f8"]]), vi = "heroCustomMottoV1";
function el() {
  try {
    if (typeof localStorage < "u") {
      const e = localStorage.getItem(vi);
      if (e) {
        const t = JSON.parse(e);
        return {
          customText: typeof t?.customText == "string" ? t.customText : null,
          history: Array.isArray(t?.history) ? t.history : []
        };
      }
    }
  } catch {
  }
  return { customText: null, history: [] };
}
const Lt = el(), F = ue({
  loaded: !1,
  customText: Lt.customText,
  history: Lt.history,
  currentIndex: Lt.customText && Lt.history.length ? Lt.history.findIndex((e) => e.text === Lt.customText) : -1,
  menuOpen: !1,
  menuPos: { x: 0, y: 0 }
});
function tl(e) {
  return new Promise((t) => {
    typeof chrome < "u" && chrome?.storage?.local?.get ? chrome.storage.local.get([e], (o) => t(o?.[e])) : t(null);
  });
}
function ol(e, t) {
  try {
    typeof localStorage < "u" && localStorage.setItem(e, JSON.stringify(t));
  } catch {
  }
  return new Promise((o) => {
    typeof chrome < "u" && chrome?.storage?.local?.set ? chrome.storage.local.set({ [e]: t }, () => o()) : o();
  });
}
function il(e) {
  const t = (s) => String(s).padStart(2, "0"), o = `${e.getFullYear()}-${t(e.getMonth() + 1)}-${t(e.getDate())}`, i = `${t(e.getHours())}:${t(e.getMinutes())}`;
  return { date: o, time: i };
}
const Ke = {
  async init() {
    try {
      const e = await tl(vi);
      if (e && typeof e == "object") {
        const t = Array.isArray(e.history) ? e.history : [];
        t.length >= F.history.length && (F.history = t, e.customText !== void 0 && (F.customText = e.customText));
      }
    } catch (e) {
      console.warn("[HeroMotto] Sync chrome.storage failed:", e);
    } finally {
      F.loaded = !0, F.customText && F.history.length && (F.currentIndex = F.history.findIndex(
        (e) => e.text === F.customText
      ));
    }
  },
  async persist() {
    const e = {
      customText: F.customText,
      history: F.history
    };
    await ol(vi, e);
  },
  setCustomMotto(e) {
    const t = e.trim();
    if (!t) {
      this.resetToSystem();
      return;
    }
    const { date: o, time: i } = il(/* @__PURE__ */ new Date());
    F.customText = t;
    const s = F.history.findIndex((l) => l.text === t);
    if (s !== -1) {
      const l = F.history.splice(s, 1)[0];
      l.date = o, l.time = i, F.history.unshift(l);
    } else
      F.history.unshift({
        id: `motto_${Date.now()}`,
        date: o,
        time: i,
        text: t,
        createdAt: Date.now()
      });
    F.history.length > 50 && (F.history = F.history.slice(0, 50)), F.currentIndex = 0, this.persist();
  },
  selectHistory(e) {
    F.customText = e.text, F.currentIndex = F.history.findIndex((t) => t.id === e.id), this.closeMenu(), this.persist();
  },
  resetToSystem() {
    F.customText = null, F.currentIndex = -1, this.closeMenu(), this.persist();
  },
  deleteEntry(e) {
    const t = F.history.findIndex((o) => o.id === e);
    t !== -1 && (F.history.splice(t, 1), F.currentIndex === t && (F.history.length > 0 ? this.selectHistory(F.history[0]) : this.resetToSystem()), this.persist());
  },
  clearHistory() {
    F.history = [], this.resetToSystem();
  },
  stepHistory(e) {
    if (!F.history.length) return;
    let t = F.currentIndex + e;
    if (t < 0) {
      this.resetToSystem();
      return;
    }
    t >= F.history.length && (t = 0), this.selectHistory(F.history[t]);
  },
  openMenu(e, t) {
    F.menuPos = { x: e, y: t }, F.menuOpen = !0;
  },
  closeMenu() {
    F.menuOpen = !1;
  }
}, nl = ["title"], rl = ["placeholder"], sl = { class: "motto-content" }, al = ["title"], ll = { class: "motto-menu-header" }, cl = { class: "dim" }, dl = { class: "motto-history-label" }, ul = { class: "motto-history-list" }, pl = {
  key: 0,
  class: "motto-history-empty dim"
}, hl = ["onClick"], ml = { class: "motto-item-date" }, fl = ["title"], gl = ["title", "onClick"], wl = /* @__PURE__ */ se({
  __name: "HeroMotto",
  setup(e) {
    const t = j(!1), o = j(""), i = j(null), s = {
      夜深了: "clock.greeting.lateNight",
      早上好: "clock.greeting.morning",
      上午好: "clock.greeting.forenoon",
      中午好: "clock.greeting.noon",
      下午好: "clock.greeting.afternoon",
      晚上好: "clock.greeting.evening",
      你好: "clock.greeting.hello"
    };
    function l(w) {
      const h = s[w];
      return h ? m(h) : w;
    }
    const c = Y(() => F.customText ? l(F.customText) : re.greetingText);
    function u() {
      Ke.closeMenu(), o.value = F.customText || re.greetingText, t.value = !0, ct(() => {
        i.value?.focus(), i.value?.select();
      });
    }
    function a() {
      if (!t.value) return;
      t.value = !1;
      const w = o.value.trim();
      Ke.setCustomMotto(w), w && de.fetch(m("motto.appName"), m("motto.updated", { text: w }));
    }
    function y() {
      t.value = !1;
    }
    function I(w) {
      pn(w) || (w.key === "Enter" ? (w.preventDefault(), a()) : w.key === "Escape" && (w.preventDefault(), y()));
    }
    function S(w) {
      t.value || (w.preventDefault(), w.stopPropagation(), Ke.stepHistory(w.deltaY > 0 ? 1 : -1));
    }
    function d(w) {
      w.preventDefault(), w.stopPropagation(), Ke.openMenu(w.clientX, w.clientY);
    }
    function C(w) {
      F.menuOpen && (w.target.closest(".motto-context-menu") || Ke.closeMenu());
    }
    return Fe(() => {
      Ke.init(), window.addEventListener("click", C);
    }), mt(() => {
      window.removeEventListener("click", C);
    }), (w, h) => (p(), v(Q, null, [
      n("div", {
        class: "hero-motto-wrapper",
        title: r(m)("motto.hint"),
        onWheel: S,
        onContextmenu: d
      }, [
        t.value ? Do((p(), v("input", {
          key: 0,
          ref_key: "mottoInputRef",
          ref: i,
          "onUpdate:modelValue": h[0] || (h[0] = (f) => o.value = f),
          class: "hero-motto-input",
          type: "text",
          placeholder: r(m)("motto.placeholder"),
          maxlength: "60",
          onBlur: a,
          onKeydown: I
        }, null, 40, rl)), [
          [ki, o.value]
        ]) : (p(), v("p", {
          key: 1,
          id: "greeting",
          class: "hero-motto-text",
          style: ye({
            color: r(re).greetColor,
            textShadow: r(re).greetColor === "#0f172a" ? "none" : "0 1px 8px rgba(0, 0, 0, 0.35)"
          }),
          onClick: u
        }, [
          n("span", sl, g(c.value), 1),
          r(F).history.length > 1 ? (p(), v("span", {
            key: 0,
            class: "motto-scroll-hint",
            title: r(m)("motto.scrollHint")
          }, "⇕", 8, al)) : P("", !0)
        ], 4))
      ], 40, nl),
      (p(), ie(ht, { to: "body" }, [
        r(F).menuOpen ? (p(), v("div", {
          key: 0,
          class: "motto-context-menu",
          style: ye({ left: `${r(F).menuPos.x}px`, top: `${r(F).menuPos.y}px` }),
          onClick: h[3] || (h[3] = z(() => {
          }, ["stop"])),
          onContextmenu: h[4] || (h[4] = z(() => {
          }, ["prevent"]))
        }, [
          n("div", ll, [
            n("span", null, g(r(m)("motto.customTitle")), 1),
            n("small", cl, g(r(m)("motto.recordsCount", { count: r(F).history.length })), 1)
          ]),
          n("button", {
            type: "button",
            class: "motto-menu-action",
            onClick: u
          }, [
            h[5] || (h[5] = n("i", null, "✎", -1)),
            n("span", null, g(r(m)("motto.editCurrent")), 1)
          ]),
          h[8] || (h[8] = n("div", { class: "motto-menu-divider" }, null, -1)),
          n("div", dl, g(r(m)("motto.historyLabel")), 1),
          n("div", ul, [
            r(F).history.length ? (p(!0), v(Q, { key: 1 }, Ce(r(F).history, (f) => (p(), v("div", {
              key: f.id,
              class: ne(["motto-history-item", { active: r(F).customText === f.text }]),
              onClick: (k) => r(Ke).selectHistory(f)
            }, [
              n("span", ml, g(f.date), 1),
              n("span", {
                class: "motto-item-text",
                title: l(f.text)
              }, g(l(f.text)), 9, fl),
              n("button", {
                type: "button",
                class: "motto-item-del",
                title: r(m)("motto.deleteEntry"),
                onClick: z((k) => r(Ke).deleteEntry(f.id), ["stop"])
              }, "×", 8, gl)
            ], 10, hl))), 128)) : (p(), v("div", pl, g(r(m)("motto.historyEmpty")), 1))
          ]),
          h[9] || (h[9] = n("div", { class: "motto-menu-divider" }, null, -1)),
          n("button", {
            type: "button",
            class: "motto-menu-action reset-btn",
            onClick: h[1] || (h[1] = //@ts-ignore
            (...f) => r(Ke).resetToSystem && r(Ke).resetToSystem(...f))
          }, [
            h[6] || (h[6] = n("i", null, "↻", -1)),
            n("span", null, g(r(m)("motto.resetGreeting")), 1)
          ]),
          r(F).history.length ? (p(), v("button", {
            key: 0,
            type: "button",
            class: "motto-menu-action danger-btn",
            onClick: h[2] || (h[2] = //@ts-ignore
            (...f) => r(Ke).clearHistory && r(Ke).clearHistory(...f))
          }, [
            h[7] || (h[7] = n("i", null, "🗑", -1)),
            n("span", null, g(r(m)("motto.clearAll")), 1)
          ])) : P("", !0)
        ], 36)) : P("", !0)
      ]))
    ], 64));
  }
}), vl = /* @__PURE__ */ We(wl, [["__scopeId", "data-v-d112214f"]]), yl = /* @__PURE__ */ se({
  __name: "HeroClock",
  setup(e) {
    const t = [
      "clock.weekday.sun",
      "clock.weekday.mon",
      "clock.weekday.tue",
      "clock.weekday.wed",
      "clock.weekday.thu",
      "clock.weekday.fri",
      "clock.weekday.sat"
    ];
    function o(a) {
      return a < 5 ? m("clock.greeting.lateNight") : a < 9 ? m("clock.greeting.morning") : a < 12 ? m("clock.greeting.forenoon") : a < 14 ? m("clock.greeting.noon") : a < 18 ? m("clock.greeting.afternoon") : a < 23 ? m("clock.greeting.evening") : m("clock.greeting.lateNight");
    }
    function i() {
      const a = Ct.state.timezone;
      if (!a || a === "local") return /* @__PURE__ */ new Date();
      try {
        const y = (/* @__PURE__ */ new Date()).toLocaleString("en-US", { timeZone: a });
        return new Date(y);
      } catch {
        return /* @__PURE__ */ new Date();
      }
    }
    function s() {
      const a = (L) => String(L).padStart(2, "0"), y = i(), I = y.getHours(), S = y.getMinutes(), d = y.getSeconds(), C = y.getFullYear(), w = y.getMonth() + 1, h = y.getDate(), f = y.getDay(), k = `${a(I)}:${a(S)}`, E = `:${a(d)}`, _ = o(I), R = m(t[f]), B = m("clock.datePattern", {
        year: C,
        month: w,
        day: h,
        week: R
      });
      At.updateTime(k, E, _, B);
    }
    function l(a) {
      a.preventDefault(), Ct.open({ clientX: a.clientX, clientY: a.clientY });
    }
    function c() {
      document.hidden ? u && (clearInterval(u), u = null) : (s(), u || (u = setInterval(s, 1e3)));
    }
    let u = null;
    return Ct.initPreferences(), s(), Fe(() => {
      Ct.initPreferences(), et(Ze, () => {
        s();
      }), dt.activeId || (s(), u = setInterval(s, 1e3)), document.addEventListener("visibilitychange", c);
    }), et(
      () => dt.activeId,
      (a) => {
        a ? u && (clearInterval(u), u = null) : document.hidden || (s(), u || (u = setInterval(s, 1e3)));
      }
    ), mt(() => {
      u && (clearInterval(u), u = null), document.removeEventListener("visibilitychange", c);
    }), (a, y) => (p(), v("div", {
      class: "hero-clock-vue-container",
      onContextmenu: l
    }, [
      n("p", {
        id: "clock",
        class: "clock",
        style: ye({
          fontFamily: r(re).fontFamily,
          color: r(re).colorHex,
          textShadow: r(re).colorHex === "#0f172a" ? "none" : "0 2px 14px rgba(0, 0, 0, 0.45)"
        })
      }, [
        Be(g(r(re).timeText), 1),
        n("span", {
          id: "secs",
          style: ye({ color: r(re).colorHex })
        }, g(r(re).secsText), 5)
      ], 4),
      n("p", {
        id: "date",
        class: "date",
        style: ye({
          color: r(re).dateColor,
          textShadow: r(re).dateColor === "#0f172a" ? "none" : "0 1px 8px rgba(0, 0, 0, 0.35)"
        })
      }, g(r(re).dateText), 5)
    ], 32));
  }
}), Rn = /* @__PURE__ */ We(yl, [["__scopeId", "data-v-16c004bb"]]), bl = {
  key: 0,
  class: "home-music-degraded-box"
}, kl = { class: "degraded-badge-row" }, _l = { class: "degraded-status" }, Cl = { class: "degraded-host-tag" }, xl = { class: "degraded-title-row" }, Sl = ["title"], Tl = { class: "degraded-track-artist" }, $l = ["title"], Ll = { class: "degraded-progress-bar-wrap" }, Il = { class: "degraded-actions" }, Ml = { class: "degraded-time" }, El = { class: "home-vinyl-box" }, Al = ["title"], Wl = ["src", "alt"], Pl = { class: "home-music-right" }, Dl = ["title"], Bl = {
  id: "home-music-artist",
  class: "home-music-meta-artist"
}, Rl = ["title"], Nl = { class: "home-music-seek-row" }, Ol = {
  id: "home-music-cur",
  class: "home-music-time"
}, Fl = ["value"], Hl = {
  id: "home-music-dur",
  class: "home-music-time"
}, jl = { class: "home-music-actions" }, zl = ["title"], Vl = ["title"], Kl = ["title"], Ul = ["title"], Gl = /* @__PURE__ */ se({
  __name: "HomeMusicCard",
  setup(e) {
    Fe(() => {
      setTimeout(() => {
        fr();
      }, 200);
    });
    const t = Y(() => gr.visible), o = Y(() => !ee.title || ee.title === "点击播放" ? m("home.music.defaultTitle") : ee.title), i = Y(() => !ee.artist || ee.artist === "作者" ? m("home.music.defaultArtist") : ee.artist), s = Y(() => ee.mode === "shuffle" ? "🔀" : ee.mode === "one" ? "🔂" : "🔁");
    function l(u) {
      const a = u.target, y = Number(a.value);
      Qe.seek(y);
    }
    function c() {
      Qe.update({ coverUrl: "" });
    }
    return (u, a) => (p(), v("div", {
      id: "home-music-player-view",
      class: ne(["home-music-player-view", { "is-degraded": t.value }])
    }, [
      t.value ? (p(), v("div", bl, [
        n("div", kl, [
          a[6] || (a[6] = n("span", { class: "degraded-icon" }, "🎧", -1)),
          n("strong", _l, g(r(m)("home.music.backgroundListening")), 1),
          n("span", Cl, g(r(m)("home.music.workspaceReady")), 1)
        ]),
        n("div", xl, [
          n("h3", {
            class: "degraded-track-title",
            title: o.value
          }, g(o.value || r(m)("home.music.standby")), 9, Sl),
          n("p", Tl, g(i.value), 1),
          n("p", {
            class: "home-music-current-lyric",
            title: r(ee).currentLyric || ""
          }, g(r(ee).currentLyric || "暂无歌词"), 9, $l)
        ]),
        n("div", Ll, [
          n("div", {
            class: "degraded-progress-bar-fill",
            style: ye({ width: r(ee).progressPercent + "%" })
          }, null, 4)
        ]),
        n("div", Il, [
          n("button", {
            type: "button",
            class: "degraded-btn",
            onClick: a[0] || (a[0] = (y) => r(Qe).togglePlay())
          }, g(r(ee).playing ? r(m)("home.music.pause") : r(m)("home.music.play")), 1),
          n("span", Ml, g(r(ee).formattedCurrent) + " / " + g(r(ee).formattedDuration), 1)
        ])
      ])) : (p(), v(Q, { key: 1 }, [
        n("div", El, [
          n("div", {
            id: "home-vinyl-needle",
            class: ne(["home-vinyl-needle", { playing: r(ee).playing }])
          }, [...a[7] || (a[7] = [
            qt('<svg viewBox="0 0 32 52" fill="none" data-v-08356072><circle cx="26" cy="4" r="3.5" fill="#e2e8f0" stroke="#475569" stroke-width="1.5" data-v-08356072></circle><circle cx="26" cy="4" r="1.5" fill="#64748b" data-v-08356072></circle><path d="M26 4 L14 26 L11 44" stroke="#cbd5e1" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" data-v-08356072></path><rect x="7" y="42" width="8" height="9" rx="1.5" fill="#f43f5e" transform="rotate(-15 11 46)" data-v-08356072></rect></svg>', 1)
          ])], 2),
          n("div", {
            id: "home-vinyl-disc",
            class: ne(["home-vinyl-disc", { playing: r(ee).playing }]),
            title: r(m)("home.music.togglePlay"),
            onClick: a[1] || (a[1] = (y) => r(Qe).togglePlay())
          }, [
            r(ee).coverUrl ? (p(), v("img", {
              key: 0,
              id: "home-vinyl-cover",
              class: "home-vinyl-cover",
              referrerpolicy: "no-referrer",
              src: r(ee).coverUrl,
              alt: r(m)("home.music.coverAlt"),
              onError: c
            }, null, 40, Wl)) : P("", !0),
            a[8] || (a[8] = n("div", { class: "home-vinyl-hole" }, null, -1))
          ], 10, Al)
        ]),
        n("div", Pl, [
          n("h3", {
            id: "home-music-title",
            class: "home-music-meta-title",
            title: o.value
          }, g(o.value), 9, Dl),
          n("p", Bl, g(i.value), 1),
          n("p", {
            class: "home-music-current-lyric",
            title: r(ee).currentLyric || ""
          }, g(r(ee).currentLyric || "暂无歌词"), 9, Rl),
          n("div", Nl, [
            n("span", Ol, g(r(ee).formattedCurrent), 1),
            n("input", {
              id: "home-music-seek",
              class: "home-music-seek-bar",
              type: "range",
              min: "0",
              max: "100",
              value: r(ee).progressPercent,
              onInput: l
            }, null, 40, Fl),
            n("span", Hl, g(r(ee).formattedDuration), 1)
          ]),
          n("div", jl, [
            n("button", {
              id: "home-music-prev",
              class: "home-music-btn",
              type: "button",
              title: r(m)("home.music.prevTrack"),
              onClick: a[2] || (a[2] = (y) => r(Qe).prev())
            }, " ⏮ ", 8, zl),
            n("button", {
              id: "home-music-play",
              class: "home-music-btn play-btn",
              type: "button",
              title: r(m)("home.music.togglePlay"),
              onClick: a[3] || (a[3] = (y) => r(Qe).togglePlay())
            }, g(r(ee).playing ? "⏸" : "▶"), 9, Vl),
            n("button", {
              id: "home-music-next",
              class: "home-music-btn",
              type: "button",
              title: r(m)("home.music.nextTrack"),
              onClick: a[4] || (a[4] = (y) => r(Qe).next())
            }, " ⏭ ", 8, Kl),
            n("button", {
              id: "home-music-mode",
              class: "home-music-btn",
              type: "button",
              title: r(m)("home.music.playMode"),
              onClick: a[5] || (a[5] = (y) => r(Qe).cycleMode())
            }, g(s.value), 9, Ul)
          ])
        ])
      ], 64))
    ], 2));
  }
}), Nn = /* @__PURE__ */ We(Gl, [["__scopeId", "data-v-08356072"]]), ql = ["href", "title", "data-bookmark-node", "onPointerdown", "onClick", "onContextmenu"], Yl = ["data-bookmark-node", "title", "onPointerdown", "onClick", "onKeydown", "onContextmenu"], Xl = /* @__PURE__ */ se({
  __name: "BookmarkTiles",
  props: {
    items: {},
    folderId: {},
    busy: { type: Boolean },
    draggedId: {},
    overFolder: {},
    sizes: {},
    ghost: { type: Boolean, default: !1 }
  },
  emits: ["pointerDown", "activate", "menu"],
  setup(e, { emit: t }) {
    const o = t;
    function i(s) {
      try {
        const l = new URL(s);
        return ["http:", "https:", "ftp:", "file:"].includes(l.protocol) ? s : void 0;
      } catch {
        return;
      }
    }
    return (s, l) => (p(), ie(To, {
      key: e.folderId,
      tag: "div",
      class: "launcher-items launcher-site-items bookmark-tiles",
      "data-bookmark-grid": e.folderId,
      name: e.draggedId ? "launcher-grid" : "",
      css: !!e.draggedId
    }, {
      default: Qt(() => [
        (p(!0), v(Q, null, Ce(e.items, (c) => (p(), v(Q, {
          key: c.id
        }, [
          c.kind === "link" ? (p(), v("a", {
            key: 0,
            class: ne(["launcher-link", {
              "is-dragging": !e.ghost && e.draggedId === c.id,
              "is-wheel-picked": !e.ghost && r(Ae).isEditingShortcuts && r(Ae).isLinkInWheel(c.url)
            }]),
            href: i(c.url),
            title: `${c.title}
${c.url}`,
            target: "_blank",
            rel: "noopener noreferrer",
            "data-bookmark-node": c.id,
            draggable: "false",
            onDragstart: l[0] || (l[0] = z(() => {
            }, ["prevent"])),
            onPointerdown: (u) => o("pointerDown", c, u),
            onClick: (u) => o("activate", c, u),
            onContextmenu: z((u) => o("menu", c, u), ["prevent", "stop"])
          }, [
            G(Io, { link: c }, null, 8, ["link"])
          ], 42, ql)) : (p(), v("div", {
            key: 1,
            role: "button",
            tabindex: "0",
            class: ne(["launcher-folder", [`size-${e.sizes[c.id] || "small"}`, { "is-dragging": !e.ghost && e.draggedId === c.id, "drop-target": e.overFolder === c.id }]]),
            "data-bookmark-node": c.id,
            title: `${c.path}
${c.count} 个书签；拖动排序，右键管理`,
            draggable: "false",
            onDragstart: l[1] || (l[1] = z(() => {
            }, ["prevent"])),
            onPointerdown: (u) => o("pointerDown", c, u),
            onClick: (u) => o("activate", c, u),
            onKeydown: [
              ui(z((u) => o("activate", c, u), ["prevent"]), ["enter"]),
              ui(z((u) => o("activate", c, u), ["prevent"]), ["space"])
            ],
            onContextmenu: z((u) => o("menu", c, u), ["prevent", "stop"])
          }, [
            G(Io, {
              folder: c,
              size: e.sizes[c.id] || "small"
            }, null, 8, ["folder", "size"])
          ], 42, Yl))
        ], 64))), 128))
      ]),
      _: 1
    }, 8, ["data-bookmark-grid", "name", "css"]));
  }
}), Qi = /* @__PURE__ */ We(Xl, [["__scopeId", "data-v-1cc916a4"]]);
function Jl(e) {
  const t = j(""), o = j(""), i = Rt({}), s = Rt(null);
  let l = null, c = null, u = 0, a = 0, y = 0, I = 0, S = 0, d = 0, C = !1, w = 0, h = "", f = 0, k = null, E = !1, _ = null;
  function R() {
    window.removeEventListener("pointermove", H), window.removeEventListener("pointerup", ke), window.removeEventListener("pointercancel", B), window.removeEventListener("blur", B), window.removeEventListener("keydown", L, !0), window.removeEventListener("pagehide", B), document.removeEventListener("visibilitychange", x);
    try {
      _ && c !== null && _.releasePointerCapture(c);
    } catch {
    }
    _ = null;
  }
  function B() {
    C && (w = Date.now() + 600), R(), l = null, c = null, C = !1, k = null, t.value = "", o.value = "", i.value = {}, s.value = null, h = "", f = 0;
  }
  function L(A) {
    A.key === "Escape" && (A.preventDefault(), A.stopImmediatePropagation(), B());
  }
  function x() {
    document.hidden && B();
  }
  function b(A, M) {
    if (M.button !== 0 || !M.isPrimary || !e.enabled() || e.beforeStart?.() === !1) return;
    B(), l = A, c = M.pointerId, u = M.clientX, a = M.clientY, _ = M.currentTarget;
    const N = _.getBoundingClientRect();
    y = M.clientX - N.left, I = M.clientY - N.top, S = N.width, d = N.height;
    try {
      _.setPointerCapture(M.pointerId);
    } catch {
    }
    window.addEventListener("pointermove", H, { passive: !1 }), window.addEventListener("pointerup", ke), window.addEventListener("pointercancel", B), window.addEventListener("blur", B), window.addEventListener("keydown", L, !0), window.addEventListener("pagehide", B), document.addEventListener("visibilitychange", x);
  }
  function H(A) {
    if (!l || A.pointerId !== c) return;
    if (!e.enabled()) {
      B();
      return;
    }
    if (!C && Math.hypot(A.clientX - u, A.clientY - a) <= Hr) return;
    A.preventDefault(), C = !0, t.value = l.id, s.value = { item: l, x: A.clientX - y, y: A.clientY - I, width: S, height: d };
    const M = e.hit(A.clientX, A.clientY);
    if (!M) {
      k = null, o.value = "";
      return;
    }
    const N = M.element.getBoundingClientRect(), ae = jr(N, A.clientX, A.clientY), X = M.item && M.item.id !== l.id && e.isFolder(M.item) && ae && e.accepts(l, M.item.id);
    if (M.container || X) {
      const ce = X ? M.item.id : M.parentId;
      if (!e.accepts(l, ce)) {
        k = null, o.value = "";
        return;
      }
      k = ce, E = !0, o.value = ce;
      return;
    }
    if (!e.accepts(l, M.parentId)) {
      k = null, o.value = "";
      return;
    }
    o.value = "", k = M.parentId, E = !1;
    const le = e.parentOf(l), fe = [...i.value[M.parentId] || e.items(M.parentId)], De = fe.findIndex((ce) => ce.id === l.id), xe = M.item ? fe.findIndex((ce) => ce.id === M.item.id) : -1;
    if (M.item && M.item.id !== l.id) {
      if (!zr(N, A.clientX, A.clientY)) return;
      const ce = M.parentId + ":" + M.item.id, Se = Date.now();
      if (ce === h && Se - f < Vr || xe < 0 || De === xe) return;
      De >= 0 && fe.splice(De, 1), fe.splice(xe, 0, l), h = ce, f = Se;
    } else if (De < 0) fe.push(l);
    else return;
    i.value = {
      ...le === M.parentId ? {} : { [le]: e.items(le).filter((ce) => ce.id !== l.id) },
      [M.parentId]: fe
    };
  }
  async function ke(A) {
    if (A.pointerId !== c) return;
    C && H(A);
    const M = l, N = k, ae = C && !!M && !!N && e.enabled(), X = N && !E ? i.value[N] : void 0, le = M && X ? X.findIndex((Se) => Se.id === M.id) + 1 : 0, fe = X && le > 0 ? X[le]?.id : void 0, De = E ? N !== (M && e.parentOf(M)) : !!X, xe = i.value, ce = !E && !fe;
    if (B(), ae && De) {
      i.value = xe;
      try {
        await e.commit(M, N, fe, ce);
      } finally {
        i.value = {};
      }
    } else
      i.value = {};
  }
  function D() {
    return C || Date.now() < w;
  }
  return Ot(B), { start: b, cancel: B, activeId: t, overFolder: o, previews: i, ghost: s, suppressClick: D };
}
function On(e) {
  return "bookmarkBoardIcon:" + e;
}
function Ql(e) {
  try {
    return localStorage.getItem(On(e)) || "";
  } catch {
    return "";
  }
}
function Fn(e) {
  try {
    localStorage.removeItem(On(e));
  } catch {
  }
}
function Hn(e) {
  const t = (e.title || "").replace(/[\s_-]/g, "").toLowerCase();
  return /^(?:工作区|工作區|工作空间|工作空間|(?:microsoft)?edge工作区|(?:microsoft)?edgeworkspaces?|workspaces?)$/.test(t);
}
function ni(e) {
  return e.title ? e.title : e.id === "1" ? "书签栏" : e.id === "2" ? "其他书签" : e.id === "3" ? "移动设备书签" : "未命名文件夹";
}
function Zl(e) {
  const t = /* @__PURE__ */ new Map();
  function o(s, l) {
    const c = s.title || "未命名文件夹", u = [...l, c], a = {
      kind: "folder",
      id: s.id,
      parentId: s.parentId,
      title: c,
      path: u.join(" / "),
      items: [],
      preview: [],
      count: 0
    };
    t.set(s.id, a);
    for (const y of s.children || [])
      if (y.url) {
        const I = {
          kind: "link",
          id: y.id,
          parentId: s.id,
          title: y.title || y.url,
          url: y.url,
          customIcon: Ql(y.id)
        };
        a.items.push(I), a.count++, a.preview.length < 9 && a.preview.push(I);
      } else {
        const I = o(y, u);
        a.items.push(I), a.count += I.count, a.preview.push(...I.preview.slice(0, 9 - a.preview.length));
      }
    return a;
  }
  const i = [];
  for (const s of e) for (const l of s.children || []) {
    if (l.url || Hn(l)) continue;
    const c = o(l, []);
    if (!c.items.length) continue;
    const u = c.items.filter((y) => y.kind === "folder"), a = c.items.filter((y) => y.kind === "link");
    if (a.length) {
      const y = { ...c, title: u.length ? "未分组书签" : c.title, items: a };
      t.set(c.id, y), u.unshift(y);
    }
    i.push({ id: l.id, title: c.title, sections: u });
  }
  return { sources: i, folders: t };
}
function Le(e) {
  return new Promise((t, o) => {
    const i = setTimeout(() => o(new Error("书签操作结果未确认，请刷新核对，不要重复提交。")), 1e4);
    try {
      e((s) => {
        const l = !!chrome.runtime?.lastError;
        clearTimeout(i), l ? o(new Error("浏览器书签操作失败，请刷新核对。")) : t(s);
      });
    } catch {
      clearTimeout(i), o(new Error("浏览器书签接口不可用。"));
    }
  });
}
function ec() {
  return typeof chrome > "u" || !chrome.bookmarks?.getTree ? Promise.reject(new Error("当前页面无法读取浏览器书签，请在扩展新标签页打开。")) : Le((e) => chrome.bookmarks.getTree(e));
}
function tc() {
  return new Promise((e) => {
    let t = !1;
    const o = () => {
      t || (t = !0, e());
    }, i = setTimeout(o, 32);
    typeof requestAnimationFrame == "function" && requestAnimationFrame(() => {
      clearTimeout(i), o();
    });
  });
}
async function oc(e, t) {
  if (typeof chrome > "u" || !chrome.bookmarks?.getChildren && !chrome.bookmarks?.getTree)
    return Promise.reject(new Error("当前页面无法读取浏览器书签，请在扩展新标签页打开。"));
  if (e?.({ phase: "roots", currentFolder: "根目录", scannedFolders: 0, totalFolders: 0, scannedBookmarks: 0 }), typeof chrome.bookmarks?.getChildren != "function") {
    const S = await ec();
    let d = 0, C = 0;
    const w = (h) => {
      for (const f of h)
        f.url ? C++ : (f.id !== "0" && d++, f.children && w(f.children));
    };
    return w(S), e?.({
      phase: "projecting",
      currentFolder: ni(S[0]?.children?.[0] || { id: "1" }),
      scannedFolders: d,
      totalFolders: d,
      scannedBookmarks: C
    }), S;
  }
  const o = await Le((S) => chrome.bookmarks.getChildren("0", S)) || [];
  if (t?.()) return [];
  const i = [], s = [];
  for (const S of o) {
    if (t?.()) return [];
    if (S.url) {
      i.push(S);
      continue;
    }
    const d = { ...S, children: [] };
    i.push(d), Hn(d) || s.push({ node: d, path: ni(d) });
  }
  let l = 0, c = s.length, u = 0, a = Date.now();
  const y = async (S, d = "folders", C = !1) => {
    e?.({
      phase: d,
      currentFolder: S,
      scannedFolders: l,
      totalFolders: Math.max(c, l),
      scannedBookmarks: u
    }), (C || Date.now() - a >= 16) && (a = Date.now(), await tc());
  };
  await y(s[0]?.path || "书签根目录", "folders", !0);
  let I = s;
  for (; I.length > 0; ) {
    if (t?.()) return [];
    const S = [];
    let d = 0;
    const C = Math.min(6, I.length);
    async function w() {
      for (; d < I.length; ) {
        if (t?.()) return;
        const h = I[d++];
        let f = [];
        try {
          f = await Le((E) => chrome.bookmarks.getChildren(h.node.id, E)) || [];
        } catch (E) {
          const _ = E instanceof Error ? E.message : "";
          if (!/未确认|不可用/.test(_)) f = [];
          else throw E;
        }
        if (t?.()) return;
        const k = [];
        for (const E of f)
          if (E.url)
            u++, k.push(E);
          else {
            const _ = { ...E, children: [] };
            k.push(_), S.push({ node: _, path: `${h.path} / ${ni(_)}` }), c++;
          }
        h.node.children = k, l++, await y(h.path, "folders");
      }
    }
    await Promise.all(Array.from({ length: C }, () => w())), I = S;
  }
  return t?.() ? [] : (await y("正在整理书签视图…", "projecting", !0), [{ id: "0", title: "", children: i }]);
}
async function ic(e, t, o, i = !1, s) {
  const l = await Le((d) => chrome.bookmarks.get(e, d)), c = await Le((d) => chrome.bookmarks.get(t, d)), u = l[0];
  if (!u?.parentId || u.parentId === "0" || !c[0] || c[0].url || t === "0") throw new Error("书签或目标文件夹已变化，或是浏览器固定目录，请刷新后再移动。");
  if (s && u.parentId !== s) throw new Error("该节点已被其他页面移动，请刷新核对后再操作。");
  if (!u.url) {
    let d = c[0];
    const C = /* @__PURE__ */ new Set();
    for (; d; ) {
      if (d.id === e) throw new Error("不能把文件夹移入自身或子文件夹。");
      if (!d.parentId) break;
      if (C.has(d.id)) throw new Error("目录结构异常，请刷新核对。");
      C.add(d.id), d = (await Le((w) => chrome.bookmarks.get(d.parentId, w)))[0];
    }
  }
  let a;
  if (o) {
    if (o === e) return;
    const d = (await Le((C) => chrome.bookmarks.get(o, C)))[0];
    if (!d || d.parentId !== t || d.index === void 0) throw new Error("目标书签已变化，请刷新后再移动。");
    a = d.index, u.parentId === t && u.index !== void 0 && u.index < a && a--;
  } else if (u.parentId === t) {
    if (!i) return;
    const d = await Le((C) => chrome.bookmarks.getChildren(t, C));
    if (a = Math.max(0, d.length - 1), u.index === a) return;
  }
  const y = await Le((d) => chrome.bookmarks.move(e, { parentId: t, ...a === void 0 ? {} : { index: a } }, d));
  if (y?.id !== e || y.parentId !== t) throw new Error("移动结果未确认，请刷新核对，不要重复提交。");
  const I = await Le((d) => chrome.bookmarks.getChildren(t, d)), S = I.findIndex((d) => d.id === e);
  if (S < 0 || (o ? I[S + 1]?.id !== o : S !== I.length - 1))
    throw new Error("书签排列结果未确认，请刷新核对，不要重复提交。");
}
function nc(e) {
  if (typeof chrome > "u" || !chrome.bookmarks) return () => {
  };
  const t = [
    chrome.bookmarks.onCreated,
    chrome.bookmarks.onRemoved,
    chrome.bookmarks.onChanged,
    chrome.bookmarks.onMoved,
    chrome.bookmarks.onChildrenReordered,
    chrome.bookmarks.onImportEnded
  ];
  for (const o of t) o?.addListener(e);
  return () => {
    for (const o of t) o?.removeListener(e);
  };
}
function Ao(e) {
  const t = e.trim();
  if (!t || t.length > 100) throw new Error("名称不能为空，且最多100个字符。");
  return t;
}
function jn(e) {
  const t = e.trim();
  try {
    const o = new URL(t);
    if (!["http:", "https:"].includes(o.protocol) || o.username || o.password) throw new Error();
  } catch {
    throw new Error("请填写不含账号密码的 HTTP(S) 网址。");
  }
  return t;
}
async function zn(e) {
  const t = (await Le((o) => chrome.bookmarks.get(e, o)))[0];
  if (!t?.parentId || t.parentId === "0") throw new Error("浏览器固定目录不能修改。");
  return t;
}
async function rc(e, t, o) {
  const i = t === "title" ? Ao(o) : jn(o), s = await zn(e.id), l = t === "title" ? s.title || s.url || "未命名文件夹" : s.url, c = t === "title" ? e.title : e.kind === "link" ? e.url : void 0;
  if (l !== c || t === "url" && !s.url) throw new Error("该字段已在其他页面修改，请刷新核对后再编辑。");
  const u = await Le((a) => chrome.bookmarks.update(e.id, { [t]: i }, a));
  if (u?.id !== e.id || u[t] !== i) throw new Error("保存结果未确认，请刷新核对，不要重复提交。");
  return i;
}
function Vn(e) {
  return JSON.stringify(e.kind === "link" ? [e.id, e.title, e.url] : [e.id, e.title, e.items.map(Vn)]);
}
function Kn(e) {
  return JSON.stringify(e.url ? [e.id, e.title || e.url, e.url] : [e.id, e.title || "未命名文件夹", (e.children || []).map(Kn)]);
}
async function sc(e) {
  const t = await zn(e.id), o = (await Le((s) => chrome.bookmarks.getSubTree(e.id, s)))[0];
  if (!o || Vn(e) !== Kn(o)) throw new Error("书签内容已变化，已拒绝删除，请刷新核对后重新确认。");
  if (await Le((s) => e.kind === "folder" ? chrome.bookmarks.removeTree(e.id, s) : chrome.bookmarks.remove(e.id, s)), (await Le((s) => chrome.bookmarks.getChildren(t.parentId, s))).some((s) => s.id === e.id)) throw new Error("删除结果未确认，请刷新核对，不要重复提交。");
  e.kind === "link" && Fn(e.id);
}
async function ac(e, t) {
  const o = Ao(t), i = (await Le((l) => chrome.bookmarks.get(e, l)))[0];
  if (!i || i.url || e === "0") throw new Error("无法在该位置创建文件夹，请刷新核对。");
  const s = await Le((l) => chrome.bookmarks.create({ parentId: e, title: o }, l));
  if (!s?.id || s.parentId !== e || s.title !== o) throw new Error("创建结果未确认，请刷新核对，不要重复提交。");
  return s;
}
const Wo = "bookmarkBoardFolderSize:";
function lc(e, t) {
  if (!e) return null;
  try {
    const o = e.getItem(`${Wo}${t}`);
    if (o === "large" || o === "small") return o;
  } catch {
  }
  return null;
}
function Zi(e, t, o) {
  if (!e) throw new Error("Storage unavailable");
  e.setItem(`${Wo}${t}`, o);
}
function cc(e, t, o) {
  const i = {};
  for (const [s, l] of e) {
    const c = lc(t, s);
    (c === "large" || c === null && o?.[l.title] === "large") && (i[s] = "large");
  }
  return i;
}
const dc = {
  class: "launcher-page-tabs bookmark-section-tabs",
  "aria-label": "书签板块",
  role: "tablist"
}, uc = ["data-bookmark-section", "aria-selected", "disabled", "title", "onClick", "onContextmenu"], pc = {
  key: 0,
  class: "bookmark-board-tools"
}, hc = {
  key: 1,
  class: "bookmark-board-status",
  role: "status"
}, mc = ["data-bookmark-drop", "aria-busy"], fc = {
  key: 0,
  class: "bookmark-board-progress-center",
  role: "status",
  "aria-live": "polite"
}, gc = { class: "bookmark-progress-card" }, wc = { class: "bookmark-progress-head" }, vc = { class: "bookmark-progress-pct" }, yc = ["aria-valuenow", "aria-label"], bc = ["title"], kc = { class: "bookmark-progress-counts" }, _c = {
  key: 1,
  class: "bookmark-board-empty"
}, Cc = ["data-bookmark-drop"], xc = {
  key: 1,
  class: "bookmark-board-empty"
}, Sc = {
  key: 1,
  class: "launcher-link"
}, Tc = /* @__PURE__ */ se({
  __name: "BookmarkBoard",
  props: {
    headerTarget: {}
  },
  emits: ["busy"],
  setup(e, { emit: t }) {
    const o = J(() => import("./BookmarkFolderDialog-9TAdXrDE.js")), i = J(() => import("./BookmarkBoardMenu-i6kLuoHF.js")), s = e, l = t, c = j(null);
    function u() {
      if (!H || c.value || typeof document > "u") return;
      const T = s.headerTarget ? document.querySelector(s.headerTarget) : null;
      T && (c.value = T);
    }
    const a = Rt({ sources: [], folders: /* @__PURE__ */ new Map() }), y = j(""), I = j(""), S = j(""), d = j(60), C = j(60), w = j(!1), h = j(!1), f = j(!1), k = j(""), E = j(""), _ = j({
      phase: "roots",
      currentFolder: "",
      scannedFolders: 0,
      totalFolders: 0,
      scannedBookmarks: 0
    }), R = Y(() => {
      const { phase: T, scannedFolders: $, totalFolders: W } = _.value;
      return T === "projecting" ? 100 : W <= 0 ? T === "roots" ? 5 : 15 : Math.max(8, Math.min(99, Math.round($ / W * 100)));
    }), B = Rt({}), L = Rt(null), x = j(null);
    let b = 0, H = !0, ke = !1, D, A = () => {
    };
    const M = Y(() => a.value.sources.map((T) => ({
      value: T.id,
      label: T.title,
      icon: "🔖"
    }))), N = Y(() => a.value.sources.find((T) => T.id === y.value)), ae = Y(() => N.value?.sections || []), X = Y(() => ae.value.find((T) => T.id === I.value)), le = Y(() => a.value.folders.get(S.value)), fe = Y(() => k.value || (h.value && a.value.sources.length ? "正在同步最新书签…" : E.value)), De = Y(() => f.value || h.value || w.value);
    function xe(T, $) {
      if (!$ || $ === "0" || !a.value.folders.has($) || !T.parentId || T.parentId === "0") return !1;
      if (T.kind === "link") return !0;
      const W = /* @__PURE__ */ new Set();
      for (let q = a.value.folders.get($); q; q = q.parentId ? a.value.folders.get(q.parentId) : void 0) {
        if (q.id === T.id || W.has(q.id)) return !1;
        W.add(q.id);
      }
      return !0;
    }
    const ce = Y(() => {
      const T = new Map(a.value.folders);
      for (const $ of a.value.folders.values()) for (const W of $.items) T.set(W.id, W);
      return T;
    });
    function Se(T) {
      return ce.value.get(T);
    }
    function Ft(T, $) {
      const W = document.elementsFromPoint(T, $);
      if (W.some((be) => be.closest(".bookmark-board-menu"))) return null;
      const q = W.map((be) => be.closest("[data-bookmark-section]")).find(Boolean);
      if (q) return { parentId: q.dataset.bookmarkSection, element: q, container: !0 };
      const Re = W.map((be) => be.closest("[data-bookmark-node]")).find(Boolean), he = Re?.closest("[data-bookmark-grid]") || W.map((be) => be.closest("[data-bookmark-grid], [data-bookmark-drop]")).find(Boolean);
      return he ? { parentId: he.dataset.bookmarkGrid || he.dataset.bookmarkDrop, element: Re || he, item: Re ? Se(Re.dataset.bookmarkNode) : void 0 } : null;
    }
    function Ie() {
      return f.value || L.value && x.value?.canDismiss === !1 ? !1 : (L.value = null, !0);
    }
    const pe = Jl({
      enabled: () => !De.value,
      parentOf: (T) => T.parentId || "",
      items: (T) => a.value.folders.get(T)?.items || [],
      isFolder: (T) => T.kind === "folder",
      accepts: xe,
      hit: Ft,
      beforeStart: Ie,
      commit: async (T, $, W, q) => {
        try {
          await Mi(T, $, W, q);
        } catch {
        }
      }
    }), Xe = pe.activeId, Pe = pe.overFolder, tt = pe.ghost, Ti = pe.previews, to = Y(() => X.value ? Ti.value[X.value.id] || X.value.items : []), Oo = Y(() => le.value ? Ti.value[le.value.id] || le.value.items : []), Xn = Y(() => {
      const T = L.value?.item;
      return T ? ae.value.filter(($) => $.id !== T.parentId && xe(T, $.id)).map(($) => ({ id: $.id, title: $.title, disabled: !1 })) : [];
    }), Jn = Y(() => {
      const T = L.value?.item?.parentId ? a.value.folders.get(L.value.item.parentId) : void 0;
      return T?.parentId && T.parentId !== "0" ? T.parentId : void 0;
    });
    function Fo(T) {
      f.value || !Ie() || (pe.cancel(), I.value = T, S.value = "", d.value = 60);
    }
    function Qn() {
      Fo(N.value?.sections[0]?.id || ae.value[0]?.id || "");
    }
    function Ho(T) {
      f.value || !Ie() || (pe.cancel(), S.value = T.id, C.value = 60);
    }
    function jo() {
      !f.value && !L.value && (pe.cancel(), S.value = "");
    }
    function Zn() {
      const T = le.value?.parentId, $ = T ? a.value.folders.get(T) : void 0;
      !$ || $.id === I.value ? jo() : Ho($);
    }
    function $i(T, $) {
      if (pe.suppressClick() || f.value) {
        $.preventDefault();
        return;
      }
      if (T.kind === "folder") {
        Ho(T);
        return;
      }
      if (Ae.isEditingShortcuts) {
        $.preventDefault(), Ae.handleLinkSelection({ id: T.id, title: T.title, url: T.url });
        return;
      }
      try {
        if (["http:", "https:", "ftp:", "file:"].includes(new URL(T.url).protocol)) return;
      } catch {
      }
      $.preventDefault(), E.value = "该书签网址无效，请右键编辑。";
    }
    function zo(T, $, W, q = !1) {
      W.preventDefault(), W.stopPropagation(), !(f.value || !Ie()) && (pe.cancel(), !(T && (!T.parentId || T.parentId === "0")) && (L.value = { item: T, parentId: $, x: W.clientX, y: W.clientY, section: q }));
    }
    function Li(T, $) {
      $.target.closest("[data-bookmark-node], button, input, .launcher-folder-title-box") || !T || T === "0" || !a.value.folders.has(T) || zo(void 0, T, $);
    }
    function Ii(T, $) {
      zo(T, T.parentId || "", $);
    }
    function er(T) {
      const $ = B.value[T] === "large" ? "small" : "large";
      try {
        Zi(localStorage, T, $), B.value = { ...B.value, [T]: $ };
      } catch {
        E.value = "文件夹大小保存失败。";
      }
    }
    async function tr() {
      try {
        return typeof chrome > "u" || !chrome.storage?.local?.get ? void 0 : (await Promise.race([
          new Promise(($) => {
            try {
              chrome.storage.local.get("quickLinkGroupSizes", (W) => $(W));
            } catch {
              $(void 0);
            }
          }),
          new Promise(($) => setTimeout(() => $(void 0), 300))
        ]))?.quickLinkGroupSizes;
      } catch {
        return;
      }
    }
    async function Vo() {
      await Ko();
    }
    async function Ko(T = !1) {
      if (f.value) return;
      if (h.value && a.value.sources.length) {
        ke = !0;
        return;
      }
      T || pe.cancel();
      const $ = ++b;
      ke = !1, h.value = !0, k.value = "", _.value = { phase: "roots", currentFolder: "根目录", scannedFolders: 0, totalFolders: 0, scannedBookmarks: 0 };
      try {
        const [W, q] = await Promise.all([
          oc(
            (Re) => {
              H && $ === b && (_.value = Re);
            },
            () => !H || $ !== b
          ),
          tr()
        ]);
        if (H && $ === b) {
          a.value = Zl(W), a.value.sources.some((he) => he.id === y.value) || (y.value = a.value.sources.find((he) => he.id === "1")?.id || a.value.sources[0]?.id || ""), ae.value.some((he) => he.id === I.value) || (I.value = ae.value[0]?.id || "", S.value = ""), a.value.folders.has(S.value) || (S.value = "");
          const Re = new Set(a.value.folders.keys());
          B.value = cc(
            a.value.folders.entries(),
            typeof localStorage > "u" ? void 0 : localStorage,
            q
          ), w.value = !1;
          try {
            const he = new Set(Re);
            for (const be of a.value.folders.values())
              for (const oe of be.items) he.add(oe.id);
            for (let be = localStorage.length - 1; be >= 0; be--) {
              const oe = localStorage.key(be);
              if (oe?.startsWith(Wo)) {
                const Je = oe.slice(Wo.length);
                Re.has(Je) || localStorage.removeItem(oe);
              } else if (oe?.startsWith("bookmarkBoardIcon:")) {
                const Je = oe.slice(18);
                he.has(Je) || localStorage.removeItem(oe);
              }
            }
          } catch {
          }
        }
      } catch (W) {
        H && $ === b && (k.value = W instanceof Error ? W.message : "书签读取失败。", T && (w.value = !0));
      } finally {
        H && $ === b && (h.value = !1, ke && !f.value && !w.value && (ke = !1, Uo()));
      }
    }
    function Uo() {
      if (!(f.value || w.value)) {
        if (h.value) {
          ke = !0;
          return;
        }
        clearTimeout(D), D = setTimeout(() => {
          Xe.value || h.value ? Uo() : Vo();
        }, 180);
      }
    }
    async function oo(T, $ = !1) {
      if (De.value) throw new Error("正在操作或结果未确认，请刷新核对后再操作。");
      $ || pe.cancel(), clearTimeout(D), ++b, h.value = !1, f.value = !0, l("busy", !0), k.value = "", E.value = "";
      try {
        return await T();
      } catch (W) {
        throw H && (w.value = !0, E.value = "", k.value = W instanceof Error ? W.message : "保存失败，请刷新核对。"), W;
      } finally {
        f.value = !1, l("busy", !1), H && !w.value && await Ko($);
      }
    }
    function Mi(T, $, W, q) {
      return xe(T, $) ? oo(() => ic(T.id, $, W, q, T.parentId), !0) : Promise.reject(new Error("不能移入自身、子文件夹或浏览器固定根目录。"));
    }
    function or(T, $, W) {
      try {
        W = $ === "title" ? Ao(W) : jn(W);
      } catch (q) {
        return Promise.reject(q);
      }
      return oo(() => rc(T, $, W));
    }
    function Ei(T) {
      for (const $ of T.items)
        $.kind === "link" ? Fn($.id) : Ei($);
    }
    function ir(T, $, W = "small") {
      try {
        $ = Ao($);
      } catch (q) {
        return Promise.reject(q);
      }
      return oo(async () => {
        const q = await ac(T, $);
        if (W === "large")
          try {
            Zi(localStorage, q.id, "large");
          } catch {
          }
        return q.title || $;
      });
    }
    function nr(T) {
      return oo(async () => {
        await sc(T), T.kind === "folder" && Ei(T);
      });
    }
    async function Ai(T, $) {
      a.value.sources.length || await Ko();
      let W, q = "";
      for (const [oe, Je] of a.value.folders.entries()) {
        const ft = Je.items.find(
          (Ht) => T && String(Ht.id) === String(T) || $ && Ht.kind === "link" && Ht.url === $
        );
        if (ft) {
          W = ft, q = oe;
          break;
        }
      }
      if (!W && T && a.value.folders.has(T) && (W = a.value.folders.get(T), q = W?.parentId || ""), !W) return !1;
      let Re = q, he = "", be = "";
      for (const oe of a.value.sources) {
        const Je = oe.sections.find((ft) => ft.id === Re);
        if (Je) {
          he = Je.id, be = oe.id;
          break;
        }
      }
      if (!he && Re) {
        let oe = a.value.folders.get(Re);
        for (; oe && oe.parentId && oe.parentId !== "0"; ) {
          for (const Je of a.value.sources) {
            const ft = Je.sections.find((Ht) => Ht.id === oe.id);
            if (ft) {
              he = ft.id, be = Je.id;
              break;
            }
          }
          if (he) break;
          oe = a.value.folders.get(oe.parentId);
        }
      }
      return be && y.value !== be && (y.value = be), he && I.value !== he && Fo(he), q && q !== he && a.value.folders.has(q) ? Ho(a.value.folders.get(q)) : jo(), setTimeout(() => {
        let oe = null;
        W?.id && (oe = document.querySelector(`[data-bookmark-node="${W.id}"]`)), !oe && $ && (oe = document.querySelector(`.bookmark-board [href="${$}"]`)), oe && (oe.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" }), oe.classList.remove("launcher-locate-highlight"), oe.offsetWidth, oe.classList.add("launcher-locate-highlight"), setTimeout(() => {
          oe?.classList.remove("launcher-locate-highlight");
        }, 3200));
      }, 140), !0;
    }
    function Wi(T) {
      const $ = T;
      Ai($.detail?.nodeId, $.detail?.url);
    }
    return Fe(() => {
      u(), c.value || ct(u), A = nc(Uo), window.addEventListener("logicweaver:locate-bookmark", Wi), Vo().then(() => {
        if (u(), io.timestamp && Date.now() - io.timestamp < 4e3) {
          const { nodeId: T, url: $ } = io;
          io.timestamp = 0, Ai(T, $);
        }
      });
    }), mt(() => {
      H = !1, ++b, A(), window.removeEventListener("logicweaver:locate-bookmark", Wi), clearTimeout(D), pe.cancel();
    }), (T, $) => (p(), v("div", {
      class: "bookmark-board",
      onPointerdown: $[8] || ($[8] = z(() => {
      }, ["stop"])),
      onContextmenu: $[9] || ($[9] = z(() => {
      }, ["stop"])),
      onWheel: $[10] || ($[10] = z(() => {
      }, ["stop"]))
    }, [
      c.value ? (p(), ie(ht, {
        key: 0,
        to: c.value
      }, [
        n("div", {
          class: "bookmark-board-head",
          onPointerdown: $[1] || ($[1] = z(() => {
          }, ["stop"])),
          onContextmenu: $[2] || ($[2] = z(() => {
          }, ["stop"]))
        }, [
          n("nav", dc, [
            (p(!0), v(Q, null, Ce(ae.value, (W) => (p(), v("button", {
              key: W.id,
              "data-bookmark-section": W.id,
              type: "button",
              role: "tab",
              class: ne(["launcher-page-tab", { active: I.value === W.id, "drop-target": r(Pe) === W.id }]),
              "aria-selected": I.value === W.id,
              "aria-controls": "bookmark-section-panel",
              disabled: f.value,
              title: W.title,
              onClick: (q) => Fo(W.id),
              onContextmenu: z((q) => zo(W, W.parentId || "", q, !0), ["prevent"])
            }, g(W.title), 43, uc))), 128))
          ]),
          a.value.sources.length > 1 ? (p(), v("div", pc, [
            G(_n, {
              modelValue: y.value,
              "onUpdate:modelValue": $[0] || ($[0] = (W) => y.value = W),
              options: M.value,
              disabled: f.value || !!L.value,
              size: "xs",
              style: { width: "110px" },
              onChange: Qn
            }, null, 8, ["modelValue", "options", "disabled"])
          ])) : P("", !0)
        ], 32)
      ], 8, ["to"])) : P("", !0),
      fe.value ? (p(), v("span", hc, g(fe.value), 1)) : P("", !0),
      n("div", {
        id: "bookmark-section-panel",
        class: "launcher-page-panel bookmark-board-content",
        role: "tabpanel",
        "data-bookmark-drop": X.value?.id,
        "aria-busy": h.value || f.value,
        onContextmenu: $[4] || ($[4] = (W) => X.value && Li(X.value.id, W))
      }, [
        h.value && !a.value.sources.length ? (p(), v("div", fc, [
          n("div", gc, [
            n("div", wc, [
              $[11] || ($[11] = n("span", { class: "bookmark-progress-title" }, "正在读取书签…", -1)),
              n("span", vc, g(R.value) + "%", 1)
            ]),
            n("div", {
              class: "bookmark-progress-track",
              role: "progressbar",
              "aria-valuenow": R.value,
              "aria-valuemin": "0",
              "aria-valuemax": "100",
              "aria-label": `正在读取书签：${_.value.currentFolder || "根目录"}`
            }, [
              n("div", {
                class: "bookmark-progress-fill",
                style: ye({ width: `${R.value}%` })
              }, null, 4)
            ], 8, yc),
            n("p", {
              class: "bookmark-progress-folder",
              title: _.value.currentFolder
            }, [
              $[12] || ($[12] = Be(" 正在扫描：", -1)),
              n("span", null, g(_.value.currentFolder || "书签根目录"), 1)
            ], 8, bc),
            n("p", kc, [
              Be(" 已读取 " + g(_.value.scannedFolders), 1),
              _.value.totalFolders ? (p(), v(Q, { key: 0 }, [
                Be(" / " + g(_.value.totalFolders), 1)
              ], 64)) : P("", !0),
              Be(" 个文件夹 · " + g(_.value.scannedBookmarks) + " 个书签 ", 1)
            ])
          ])
        ])) : (p(), v(Q, { key: 1 }, [
          G(Qi, {
            items: to.value.slice(0, d.value),
            "folder-id": X.value?.id || "",
            busy: f.value,
            "dragged-id": r(Xe),
            "over-folder": r(Pe),
            sizes: B.value,
            onPointerDown: r(pe).start,
            onActivate: $i,
            onMenu: Ii
          }, null, 8, ["items", "folder-id", "busy", "dragged-id", "over-folder", "sizes", "onPointerDown"]),
          to.value.length > d.value ? (p(), v("button", {
            key: 0,
            class: "bookmark-board-more",
            type: "button",
            onClick: $[3] || ($[3] = (W) => d.value += 60)
          }, "显示更多（剩余 " + g(to.value.length - d.value) + "）", 1)) : P("", !0),
          !h.value && !to.value.length ? (p(), v("p", _c, g(k.value ? "书签读取失败，请刷新核对" : "暂无书签，右键创建文件夹或拖入网站"), 1)) : P("", !0)
        ], 64))
      ], 40, mc),
      le.value ? (p(), ie(r(o), {
        key: 2,
        folder: le.value,
        busy: f.value || !!L.value,
        status: fe.value,
        onClose: jo,
        onUp: Zn
      }, {
        default: Qt(() => [
          n("div", {
            class: "bookmark-folder-drop-area",
            "data-bookmark-drop": le.value.id,
            onContextmenu: $[6] || ($[6] = (W) => Li(le.value.id, W))
          }, [
            G(Qi, {
              items: Oo.value.slice(0, C.value),
              "folder-id": le.value.id,
              busy: f.value,
              "dragged-id": r(Xe),
              "over-folder": r(Pe),
              sizes: B.value,
              onPointerDown: r(pe).start,
              onActivate: $i,
              onMenu: Ii
            }, null, 8, ["items", "folder-id", "busy", "dragged-id", "over-folder", "sizes", "onPointerDown"]),
            Oo.value.length > C.value ? (p(), v("button", {
              key: 0,
              class: "bookmark-board-more",
              type: "button",
              onClick: $[5] || ($[5] = (W) => C.value += 60)
            }, "显示更多")) : P("", !0),
            Oo.value.length ? P("", !0) : (p(), v("p", xc, "暂无书签，可从首页拖入网站"))
          ], 40, Cc)
        ]),
        _: 1
      }, 8, ["folder", "busy", "status"])) : P("", !0),
      L.value ? (p(), ie(r(i), {
        key: `${L.value.item?.id || L.value.parentId}:${L.value.x}:${L.value.y}`,
        ref_key: "menuRef",
        ref: x,
        target: L.value,
        busy: f.value,
        blocked: h.value || w.value,
        size: B.value[L.value.item?.id || ""] || "small",
        "outer-parent-id": Jn.value,
        destinations: Xn.value,
        "save-text": or,
        "create-folder": ir,
        remove: nr,
        move: Mi,
        onClose: $[7] || ($[7] = (W) => L.value = null),
        onToggleSize: er,
        onRefresh: Vo
      }, null, 8, ["target", "busy", "blocked", "size", "outer-parent-id", "destinations"])) : P("", !0),
      (p(), ie(ht, { to: "body" }, [
        r(tt) ? (p(), v("div", {
          key: 0,
          class: "launcher-drag-ghost bookmark-drag-ghost",
          style: ye({ left: r(tt).x + "px", top: r(tt).y + "px", width: r(tt).width + "px", height: r(tt).height + "px" }),
          "aria-hidden": "true"
        }, [
          r(tt).item.kind === "folder" ? (p(), v("div", {
            key: 0,
            class: ne(["launcher-folder", "size-" + (B.value[r(tt).item.id] || "small")])
          }, [
            G(Io, {
              folder: r(tt).item,
              size: B.value[r(tt).item.id] || "small"
            }, null, 8, ["folder", "size"])
          ], 2)) : (p(), v("div", Sc, [
            G(Io, {
              link: r(tt).item
            }, null, 8, ["link"])
          ]))
        ], 4)) : P("", !0)
      ]))
    ], 32));
  }
}), $c = /* @__PURE__ */ We(Tc, [["__scopeId", "data-v-0a42c751"]]), Lc = {
  class: "launcher-group launcher-aihot launcher-todoist size-large",
  id: "launcher-todoist"
}, Ic = { class: "card-head aihot-home-head" }, Mc = { class: "title" }, Ec = {
  class: "aihot-home-body",
  id: "aihot-home-body"
}, Ac = {
  key: 0,
  class: "muted small"
}, Wc = {
  key: 1,
  class: "notice small"
}, Pc = {
  key: 2,
  class: "muted small aihot-home-empty"
}, Dc = {
  key: 3,
  class: "aihot-home-rich-list"
}, Bc = ["href", "title", "onClick"], Rc = { class: "aihot-home-rich-main" }, Nc = { class: "aihot-home-rich-title" }, Oc = {
  key: 0,
  class: "aihot-home-rich-summary"
}, Fc = { class: "aihot-home-rich-meta" }, Hc = { class: "aihot-home-rich-meta-left" }, jc = {
  key: 0,
  class: "aihot-home-rich-tag"
}, zc = { class: "aihot-home-rich-source" }, Vc = { class: "aihot-home-rich-time" }, Kc = 6, Uc = /* @__PURE__ */ se({
  __name: "LauncherAiHotCard",
  setup(e) {
    const t = {
      "ai-models": "aihot.card.cat.models",
      "ai-products": "aihot.card.cat.products",
      industry: "aihot.card.cat.industry",
      paper: "aihot.card.cat.paper",
      tip: "aihot.card.cat.tip",
      code: "aihot.card.cat.code",
      hardware: "aihot.card.cat.hardware",
      robot: "aihot.card.cat.robot"
    }, o = j([]), i = j(0), s = j(!0), l = j("");
    function c(h) {
      return Ze.value === "en" && h.originalTitle ? h.originalTitle : h.title;
    }
    function u(h) {
      const f = h.source?.name || h.sourceName || "AI HOT";
      return Ze.value === "en" && f.includes("：") ? f.split("：")[0].trim() : f;
    }
    function a(h) {
      if (!h.category) return "";
      const f = t[h.category];
      if (f)
        try {
          return m(f);
        } catch {
        }
      return h.category;
    }
    const y = Y(() => Ze.value !== "en" ? o.value : [...o.value].sort((h, f) => {
      const k = !!(h.originalTitle && /[a-zA-Z]{3,}/.test(h.originalTitle)), E = !!(f.originalTitle && /[a-zA-Z]{3,}/.test(f.originalTitle));
      return k && !E ? -1 : !k && E ? 1 : 0;
    }));
    function I(h) {
      const f = h.publishedAt || h.published || "";
      if (!f) return Ze.value === "en" ? "Latest" : "最新";
      const k = Number(f), E = Number.isFinite(k) && k > 0 ? new Date(k > 1e12 ? k : k * 1e3) : new Date(f);
      if (isNaN(E.getTime())) return String(f).slice(0, 16) || (Ze.value === "en" ? "Latest" : "最新");
      const _ = (H) => String(H).padStart(2, "0"), R = E.getFullYear(), B = _(E.getMonth() + 1), L = _(E.getDate()), x = _(E.getHours()), b = _(E.getMinutes());
      return `${R}-${B}-${L} ${x}:${b}`;
    }
    const S = [
      {
        id: "fb-1",
        title: "DeepSeek 发布新一代推理与开源模型架构，算力能效与推理表现获全球瞩目",
        originalTitle: "DeepSeek Unveils Next-Generation Open Reasoning Architecture",
        summary: "新一代模型在长文本理解、复杂数学推导与代码生成领域实现大幅跃升，全面革新开源生态格局与部署成本。",
        category: "ai-models",
        sourceName: "AI Research",
        publishedAt: new Date(Date.now() - 36e5).toISOString(),
        links: { original: "https://aihot.news" },
        url: "https://aihot.news"
      },
      {
        id: "fb-2",
        title: "Anthropic 正式推出 Claude 3.7 Sonnet 混合推理模型与交互演进",
        originalTitle: "Anthropic Releases Claude 3.7 Sonnet with Hybrid Reasoning",
        summary: "业界首创结合瞬时直答与长思维链展开模式，兼顾极速响应与深层次逻辑推理，编码能力刷新多项基准。",
        category: "ai-models",
        sourceName: "Anthropic Blog",
        publishedAt: new Date(Date.now() - 72e5).toISOString(),
        links: { original: "https://aihot.news" },
        url: "https://aihot.news"
      },
      {
        id: "fb-3",
        title: "OpenAI 发布 GPT-4.5 预研与多模态感知前沿技术进展报告",
        originalTitle: "OpenAI Frontier Multimodal & System Progress Technical Brief",
        summary: "更大规模的世界知识储备与常识对齐，进一步缩减幻觉率，带来更自然的上下文情感感知与工具调用精度。",
        category: "industry",
        sourceName: "OpenAI Research",
        publishedAt: new Date(Date.now() - 108e5).toISOString(),
        links: { original: "https://aihot.news" },
        url: "https://aihot.news"
      },
      {
        id: "fb-4",
        title: "具身智能开源机器人开源框架发布，多模态大模型进入物理现实交互新阶段",
        originalTitle: "End-to-End Embodied AI Framework Advances Dexterous Manipulation",
        summary: "从视觉语言感知到肢体灵巧操作的端到端神经驱动方案，大幅降低机器人动作泛化与仿真学习门槛。",
        category: "robot",
        sourceName: "Robotics Weekly",
        publishedAt: new Date(Date.now() - 144e5).toISOString(),
        links: { original: "https://aihot.news" },
        url: "https://aihot.news"
      },
      {
        id: "fb-5",
        title: "AI 编程智能体大规模落地开发团队，软件工程流水线迈向全面自动化",
        originalTitle: "Autonomous Coding Agents Reshape Modern Software Engineering Pipelines",
        summary: "代码检索、自动修复测试用例、全景架构审查及一键重构工具已无缝嵌入主流 IDE 与 Git 工作流。",
        category: "code",
        sourceName: "Hacker News",
        publishedAt: new Date(Date.now() - 18e6).toISOString(),
        links: { original: "https://aihot.news" },
        url: "https://aihot.news"
      },
      {
        id: "fb-6",
        title: "多模态大模型芯片与集群能效优化报告：端侧低功耗推理成为新焦点",
        originalTitle: "Edge LLM Acceleration & Speculative Decoding Efficiency Report",
        summary: "混合量化与投机解码技术走向成熟，在普通消费级终端与嵌入式边缘硬件上实现高质量全尺寸模型流畅运行。",
        category: "hardware",
        sourceName: "Semiconductor Insights",
        publishedAt: new Date(Date.now() - 216e5).toISOString(),
        links: { original: "https://aihot.news" },
        url: "https://aihot.news"
      }
    ];
    function d() {
      const f = (typeof window < "u" ? window : null)?.LogicWeaverAihotFeed?.getState?.()?.feedArticles;
      if (Array.isArray(f) && f.length)
        return f;
      const k = [
        "newtab_aihot_items_v2",
        "lw-aihot-cached-feed-all-24h-v1",
        "lw-aihot-cached-feed-v1"
      ];
      for (const E of k)
        try {
          const _ = localStorage.getItem(E);
          if (_) {
            const R = JSON.parse(_);
            if (Array.isArray(R) && R.length) return R;
            if (R && Array.isArray(R.items) && R.items.length) return R.items;
          }
        } catch {
        }
      return [];
    }
    async function C(h = !1) {
      if (!h && o.value.length > 0) return;
      const f = d();
      f.length ? (o.value = f, s.value = !1) : o.value.length || (o.value = [...S], s.value = !1);
      try {
        const k = await Fr.fetchQuickSelectedItems(24, AbortSignal.timeout(5e3));
        if (k.length) {
          o.value = k, i.value = 0, l.value = "";
          try {
            localStorage.setItem("newtab_aihot_items_v2", JSON.stringify(k.slice(0, 30)));
          } catch {
          }
        }
      } catch {
        o.value.length || (o.value = [...S]);
      } finally {
        s.value = !1;
      }
    }
    function w(h, f) {
      if (f.ctrlKey || f.metaKey || f.shiftKey || f.button === 1) return;
      f.preventDefault();
      const k = h.links?.original || h.links?.aihot || h.url || "#";
      Ci.openArticle(
        {
          id: h.id,
          title: c(h),
          summary: h.summary,
          sourceName: u(h),
          published: I(h),
          url: k
        },
        ""
      );
    }
    return Fe(() => {
      C();
    }), (h, f) => (p(), v("section", Lc, [
      n("header", Ic, [
        f[0] || (f[0] = n("span", { class: "bar cyan" }, null, -1)),
        n("strong", Mc, g(r(m)("aihot.card.title")), 1)
      ]),
      n("div", Ec, [
        s.value && !y.value.length ? (p(), v("p", Ac, g(r(m)("aihot.card.loading")), 1)) : l.value && !y.value.length ? (p(), v("p", Wc, g(l.value), 1)) : y.value.length ? (p(), v("div", Dc, [
          (p(!0), v(Q, null, Ce(y.value.slice(i.value, i.value + Kc), (k, E) => (p(), v("a", {
            key: k.id || k.title,
            class: "aihot-home-rich-card",
            href: k.links?.original || k.links?.aihot || k.url || "#",
            target: "_blank",
            rel: "noreferrer",
            title: `${c(k)}
${k.summary || ""}
${r(m)("aihot.card.viewInReader")}`,
            onClick: (_) => w(k, _)
          }, [
            n("span", {
              class: ne(["aihot-home-rich-rank", { top: i.value + E < 3 }])
            }, g(i.value + E + 1), 3),
            n("div", Rc, [
              n("h3", Nc, g(c(k)), 1),
              k.summary ? (p(), v("p", Oc, g(k.summary), 1)) : P("", !0),
              n("div", Fc, [
                n("div", Hc, [
                  a(k) ? (p(), v("span", jc, g(a(k)), 1)) : P("", !0),
                  n("span", zc, g(u(k)), 1)
                ]),
                n("time", Vc, g(I(k)), 1)
              ])
            ])
          ], 8, Bc))), 128))
        ])) : (p(), v("p", Pc, g(r(m)("aihot.card.empty")), 1))
      ])
    ]));
  }
}), Gc = /* @__PURE__ */ We(Uc, [["__scopeId", "data-v-81649349"]]), Ee = ue({
  showWeather: !0,
  showSites: !0,
  showHomeNews: !0,
  showHomePlayer: !0,
  showBili: !0,
  showTodo: !0,
  showBookmarkPanel: !0
}), qc = ["aria-hidden", "inert"], Yc = { class: "launcher-media-stack" }, Xc = /* @__PURE__ */ se({
  __name: "HomeBookmarksSection",
  setup(e) {
    const t = j(!1);
    function o() {
      t.value = !0;
    }
    function i() {
      t.value = !1;
    }
    return (s, l) => (p(), v(Q, null, [
      n("section", {
        class: ne(["launcher-group launcher-sites size-large", { "home-module-hidden": !r(Ee).showSites }]),
        "aria-hidden": !r(Ee).showSites,
        inert: !r(Ee).showSites
      }, [
        n("header", {
          class: "launcher-group-head launcher-sites-head",
          onPointerdown: l[0] || (l[0] = z(() => {
          }, ["stop"]))
        }, [
          l[1] || (l[1] = n("div", {
            id: "bookmark-board-header",
            class: "launcher-page-tabs"
          }, null, -1)),
          n("button", {
            class: "launcher-page-help",
            type: "button",
            title: "使用指南：如何创建文件夹与整理书签",
            "aria-label": "使用指南与技巧",
            onClick: o
          }, " ? ")
        ], 32),
        G($c, { "header-target": "#bookmark-board-header" })
      ], 10, qc),
      n("div", Yc, [
        r(Ee).showHomeNews ? (p(), ie(Gc, { key: 0 })) : P("", !0)
      ]),
      G(Zr, {
        open: t.value,
        onClose: i
      }, null, 8, ["open"])
    ], 64));
  }
}), Un = /* @__PURE__ */ We(Xc, [["__scopeId", "data-v-ae66ac38"]]), So = Object.keys(Ee);
let go = !1, ri = 0, Gt, si;
function en(e) {
  for (const t of So)
    Object.prototype.hasOwnProperty.call(e, t) && (Ee[t] = e[t] !== !1);
}
function Jc() {
  const e = Ee;
  document.body.classList.toggle("hide-weather", !e.showWeather), document.body.classList.toggle("hide-sites", !e.showSites), document.body.classList.toggle("hide-bili", !e.showBili), document.body.classList.toggle("hide-todo", !e.showTodo), document.body.classList.toggle("hide-bookmarks", !e.showBookmarkPanel), e.showBookmarkPanel || Po.close();
}
const tn = {
  start() {
    if (go) return;
    go = !0;
    const e = ++ri;
    si = et(() => So.map((o) => Ee[o]), Jc, { immediate: !0, flush: "sync" });
    const t = globalThis.chrome;
    Gt = (o, i) => {
      if (i !== "local") return;
      const s = {};
      for (const l of So) o[l] && (s[l] = o[l].newValue);
      en(s);
    }, t?.storage?.onChanged?.addListener(Gt), t?.storage?.local && t.storage.local.get(So).then((o) => {
      go && ri === e && en(o || {});
    }).catch((o) => console.warn("[HomePrefs] 读取首页设置失败", o));
  },
  stop() {
    go = !1, ri++, si?.(), si = void 0, Gt && globalThis.chrome?.storage?.onChanged?.removeListener(Gt), Gt = void 0;
  }
}, Qc = { class: "launcher-inner" }, Zc = { class: "launcher-overview" }, ed = ["aria-hidden", "inert", "title"], td = { class: "card-head" }, od = { id: "wx-title" }, id = { id: "weather-body" }, nd = { class: "launcher-center" }, rd = {
  class: "hero-clock",
  id: "hero-clock"
}, sd = ["aria-hidden", "inert"], ad = { class: "card-head" }, ld = {
  id: "task-thread-home",
  class: "task-thread-home home-music-body"
}, cd = {
  id: "launcher-groups",
  class: "launcher-groups has-sites has-media"
}, dd = /* @__PURE__ */ se({
  __name: "AppLauncher",
  setup(e) {
    const t = ue({ sitesTransparency: 6, weatherTransparency: 6, newsTransparency: 6, playerTransparency: 6 }), o = Object.keys(t);
    function i(l, c) {
      t[l] = typeof c == "number" && Number.isFinite(c) ? Math.max(0, Math.min(80, c)) : 6;
    }
    function s(l, c) {
      if (c === "local")
        for (const u of o) l[u] && i(u, l[u].newValue);
    }
    return Fe(() => {
      $o.initWallpaper(), typeof chrome < "u" && chrome.storage?.local && (chrome.storage.local.get(o).then((l) => {
        for (const c of o) i(c, l[c]);
      }), chrome.storage.onChanged.addListener(s));
    }), mt(() => {
      typeof chrome < "u" && chrome.storage?.onChanged && chrome.storage.onChanged.removeListener(s);
    }), (l, c) => (p(), v("section", {
      id: "launcher",
      class: "launcher",
      "aria-label": "快捷入口",
      style: ye({
        "--sites-opacity": (100 - t.sitesTransparency) / 100,
        "--weather-opacity": (100 - t.weatherTransparency) / 100,
        "--news-opacity": (100 - t.newsTransparency) / 100,
        "--player-opacity": (100 - t.playerTransparency) / 100
      })
    }, [
      c[3] || (c[3] = n("div", {
        id: "hero-background-media",
        class: "hero-background-media",
        "aria-hidden": "true"
      }, null, -1)),
      n("div", Qc, [
        n("div", Zc, [
          n("section", {
            class: ne(["launcher-widget launcher-weather", { "home-module-hidden": !r(Ee).showWeather }]),
            "aria-hidden": !r(Ee).showWeather,
            inert: !r(Ee).showWeather,
            "data-home-module": "weather",
            title: r(m)("weather.widgetSwitchTip")
          }, [
            n("header", td, [
              c[1] || (c[1] = n("span", {
                class: "bar",
                style: { background: "linear-gradient(180deg,#38bdf8,#818cf8)" }
              }, null, -1)),
              n("h2", od, g(r(m)("weather.widgetTitle")), 1)
            ]),
            n("div", id, [
              r(Ee).showWeather ? (p(), ie(Bn, { key: 0 })) : P("", !0)
            ])
          ], 10, ed),
          n("div", nd, [
            n("div", rd, [
              G(vl),
              G(Rn)
            ]),
            n("form", {
              id: "search",
              class: "search",
              onSubmit: c[0] || (c[0] = z(() => {
              }, ["prevent"]))
            }, [
              G(dn)
            ], 32)
          ]),
          n("section", {
            class: ne(["launcher-widget launcher-task-threads launcher-music-card", { "home-module-hidden": !r(Ee).showHomePlayer }]),
            "aria-hidden": !r(Ee).showHomePlayer,
            inert: !r(Ee).showHomePlayer,
            "data-home-module": "taskThreads"
          }, [
            n("header", ad, [
              c[2] || (c[2] = n("span", { class: "bar music-purple" }, null, -1)),
              n("h2", null, g(r(m)("home.music.player")), 1)
            ]),
            n("div", ld, [
              r(Ee).showHomePlayer ? (p(), ie(Nn, { key: 0 })) : P("", !0)
            ])
          ], 10, sd)
        ]),
        n("div", cd, [
          G(Un)
        ])
      ]),
      c[4] || (c[4] = n("input", {
        id: "background-input",
        type: "file",
        accept: "image/*,video/mp4,video/webm,.gif,.mp4,.webm",
        multiple: "",
        hidden: ""
      }, null, -1))
    ], 4));
  }
}), Bt = ue(/* @__PURE__ */ new Set()), vt = ue({}), Ne = ue({});
function ai(e) {
  const t = Oe(e);
  if (!t?.lifecycle.canUnmount || t.lifecycle.canUnmount()) return { ok: !0 };
  const o = t.lifecycle.unmountBlockedMessage || "模块操作尚未结束，不能退出或重载。";
  return de.show({ appName: t.title, title: "操作进行中", message: o, showActions: !1 }), { ok: !1, error: o };
}
const _e = {
  // 检查应用是否处于运行显示状态（驱动 Dock 上的小圆点：关闭即熄灭，不保留 macOS 风格后台悬浮绿点）
  isRunning(e) {
    return this.isVisible(e);
  },
  // 检查应用当前是否在屏幕上可见（窗口是否打开）
  isVisible(e) {
    const t = Oe(e);
    return t ? t.lifecycle.isVisible() : Mr(e);
  },
  // 标记应用启动
  markRunning(e) {
    Bt.add(e), (e in Ne || Oe(e)) && (Ne[e] = !0);
  },
  // 获取组件当前的 render key
  getRenderKey(e) {
    return vt[e] || 0;
  },
  // 打开 / 显示应用窗口
  openApp(e) {
    const t = Oe(e);
    if (t) {
      $e.open(e), t.lifecycle.isVisible() && this.markRunning(e);
      return;
    }
    this.markRunning(e), $e.open(e);
  },
  // 隐藏/关闭窗口：立即退出可见运行态并熄灭 Dock 指示绿点
  hideApp(e) {
    if (Bt.delete(e), Oe(e)) {
      $e.close(e);
      return;
    }
    $e.close(e);
  },
  // 真正的关闭（Quit / 彻底从内存与 DOM 中卸载销毁，熄灭小圆点）
  async quitApp(e) {
    if (Oe(e)) {
      const s = ai(e);
      if (!s.ok) return s;
      const l = Oe(e)?.lifecycle.beforeQuit;
      if (l) {
        const a = gt(e);
        try {
          await l();
        } catch {
          const I = "后台停止未确认，窗口保留；未自动重试，请检查后台状态。";
          return de.show({ appName: Oe(e).title, title: "未退出", message: I, showActions: !1 }), { ok: !1, error: I };
        }
        if (gt(e) !== a) return { ok: !1, error: "窗口已有后续操作，未卸载。" };
        const y = ai(e);
        if (!y.ok) return y;
      }
      const c = $e.close(e), u = gt(e);
      return Bt.delete(e), Ne[e] = !1, lt.removeActiveTool(e), await c, await ct(), gt(e) === u ? { ok: !0 } : { ok: !1, error: "模块已有后续操作，退出状态已变化。" };
    }
    this.hideApp(e), Bt.delete(e), lt.removeActiveTool(e), e in Ne && (Ne[e] = !1);
    const t = Ir;
    t.activeId === e && (t.activeId = "");
    const o = t.openOrder.indexOf(e);
    o >= 0 && t.openOrder.splice(o, 1);
    const i = t.activeTools.indexOf(e);
    i >= 0 && t.activeTools.splice(i, 1), $e.render();
  },
  // 重新加载（Reload / 单应用热重启，重新初始化组件）
  async reloadApp(e) {
    const t = Oe(e);
    if (t) {
      if (t.lifecycle.canOpen && !t.lifecycle.canOpen()) return { ok: !1, error: "模块当前不能打开，未重载窗口。" };
      const o = ai(e);
      if (!o.ok) return o;
      const i = $e.close(e), s = gt(e);
      return await i, gt(e) !== s ? { ok: !1, error: "模块已有后续操作，重载已取消。" } : (Ne[e] = !1, await ct(), gt(e) !== s ? { ok: !1, error: "模块已有后续操作，未重新打开。" } : (vt[e] = (vt[e] || 0) + 1, $e.open(e), t.lifecycle.isVisible() ? (this.markRunning(e), { ok: !0 }) : { ok: !1, error: "模块当前不能打开，未重新显示窗口。" }));
    }
    this.hideApp(e), e in Ne ? (Ne[e] = !1, await ct(), vt[e] = (vt[e] || 0) + 1, Ne[e] = !0) : vt[e] = (vt[e] || 0) + 1, await ct(), this.openApp(e);
  }
}, wo = /* @__PURE__ */ se({
  __name: "DockCardModuleHost",
  props: {
    id: {}
  },
  setup(e) {
    const o = Oe(e.id);
    if (!o || o.presentation !== "card") throw new Error("Unknown registered workspace card");
    const i = o;
    i.mountPolicy === "workspace-ready" && _e.markRunning(i.id), et(i.lifecycle.isVisible, (y) => {
      y && _e.markRunning(i.id);
    }, { immediate: !0, flush: "sync" });
    const s = Y(() => !!Ne[i.id]);
    function l() {
      try {
        i.lifecycle.hide();
      } catch {
      }
      (dt.activeId === i.id || dt.activeId === i.rootId) && (dt.activeId = null), _e.hideApp(i.id), mn(dt.activeId);
    }
    function c() {
      _e.reloadApp(i.id);
    }
    function u() {
      typeof window < "u" && window.location.reload();
    }
    const a = J({
      loader: i.loadView,
      onError(y, I, S, d) {
        d <= 2 ? I() : S();
      },
      errorComponent: se({
        setup: () => () => i.lifecycle.isVisible() ? Me("section", { class: "card wide card-fullscreen", role: "alert" }, [
          Me("h2", i.title),
          Me("p", "工作区切片加载受阻（可能因插件重载或切片更新）。可点击「重新加载模块」，或返回首页。"),
          Me("div", { style: "display: flex; gap: 10px; margin-top: 14px;" }, [
            Me("button", {
              type: "button",
              style: "padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--primary, #3b82f6); color: #fff; cursor: pointer; font-size: 12px; font-weight: 500;",
              onClick: u
            }, "⟳ 刷新标签页 (加载最新版)"),
            Me("button", {
              type: "button",
              style: "padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
              onClick: c
            }, "↻ 重新加载模块"),
            Me("button", {
              type: "button",
              style: "padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
              onClick: l
            }, "返回首页")
          ])
        ]) : null
      })
    });
    return Ot(() => {
      l(), Bt.delete(i.id), delete Ne[i.id];
    }), (y, I) => s.value ? (p(), ie(hn(r(a)), {
      key: r(_e).getRenderKey(r(i).id)
    })) : P("", !0);
  }
}), ud = { class: "logicweaver-workspaces-layer" }, pd = {
  key: 0,
  id: "daily-section",
  class: "wrap"
}, hd = { id: "vue-bili-favorites-root" }, md = { id: "vue-aihot-root" }, fd = ["hidden"], gd = /* @__PURE__ */ se({
  __name: "AppWorkspaces",
  setup(e) {
    const t = j(!!dt.activeId);
    return Fe(() => {
      t.value || (typeof window < "u" && "requestIdleCallback" in window ? window.requestIdleCallback(() => {
        t.value = !0;
      }, { timeout: 80 }) : setTimeout(() => {
        t.value = !0;
      }, 40));
    }), (o, i) => (p(), v("div", ud, [
      t.value ? (p(), v("main", pd, [
        n("div", hd, [
          G(wo, { id: "daily-bilibili" })
        ]),
        n("div", md, [
          G(wo, { id: "daily-aihot" })
        ]),
        n("div", {
          id: "vue-multica-root",
          hidden: r(dt).activeId !== "multica"
        }, [
          G(wo, { id: "multica" })
        ], 8, fd),
        G(wo, { id: "card-github" })
      ])) : P("", !0)
    ]));
  }
}), wd = /* @__PURE__ */ We(gd, [["__scopeId", "data-v-f8298092"]]), vd = ["aria-label"], yd = { class: "dock-menu-head" }, bd = { class: "dock-menu-title" }, kd = ["src", "alt"], _d = {
  key: 1,
  class: "dock-menu-emoji"
}, Cd = { class: "dock-menu-text" }, xd = { class: "dock-menu-text" }, Sd = { class: "dock-menu-text" }, Td = /* @__PURE__ */ se({
  __name: "DockContextMenu",
  props: {
    target: {}
  },
  emits: ["close", "action"],
  setup(e, { emit: t }) {
    const o = e, i = t, s = Y(() => !o.target || o.target.type !== "tool" ? !1 : _e.isRunning(o.target.id)), l = Y(() => !o.target || o.target.type !== "tool" ? !1 : _e.isVisible(o.target.id)), { menuRef: c, style: u } = es({
      visible: () => !!o.target,
      anchor: () => o.target || { x: 0, y: 0 },
      placement: Et.position === "top" ? "below" : "above",
      align: "center",
      gap: 12,
      dismiss: () => i("close")
    });
    function a() {
      o.target && (_e.openApp(o.target.id), i("close"));
    }
    function y() {
      o.target && (_e.hideApp(o.target.id), i("close"));
    }
    async function I() {
      o.target && (await _e.reloadApp(o.target.id), i("close"));
    }
    async function S() {
      if (!o.target) return;
      const w = o.target;
      if ((await _e.quitApp(w.id))?.ok === !1) {
        i("close");
        return;
      }
      de.show({
        appName: w.title,
        title: m("dock.quitDone"),
        subtitle: m("dock.quitSubtitle"),
        icon: w.icon || "assets/logo.png",
        duration: 2800
      }), i("close");
    }
    async function d() {
      if (!o.target) return;
      const w = o.target, h = kt.uninstall(w.id);
      i("close"), await h || de.show({
        appName: w.title,
        title: "入口停用未确认",
        subtitle: kt.state.errorMessage || "请打开模块管理核对当前启用状态",
        icon: w.icon || "assets/logo.png",
        duration: 4e3
      });
    }
    function C() {
      if (!o.target) return;
      const h = {
        "daily-bilibili": "https://www.bilibili.com",
        "card-github": "https://github.com",
        "daily-aihot": "https://news.ycombinator.com"
      }[o.target.id] || "https://www.bilibili.com";
      window.open(h, "_blank"), i("close");
    }
    return (w, h) => (p(), ie(ht, { to: "body" }, [
      e.target ? (p(), v("div", {
        key: 0,
        ref_key: "menuRef",
        ref: c,
        role: "group",
        "aria-label": `${e.target.title}操作`,
        class: "dock-context-menu",
        style: ye(r(u)),
        onClick: h[1] || (h[1] = z(() => {
        }, ["stop"])),
        onContextmenu: h[2] || (h[2] = z(() => {
        }, ["prevent"]))
      }, [
        n("div", yd, [
          n("div", bd, [
            e.target.icon ? (p(), v("img", {
              key: 0,
              class: "dock-menu-icon",
              src: e.target.icon,
              alt: e.target.title
            }, null, 8, kd)) : e.target.emoji ? (p(), v("span", _d, g(e.target.emoji), 1)) : P("", !0),
            n("strong", null, g(e.target.title), 1)
          ]),
          e.target.type === "tool" ? (p(), v("span", {
            key: 0,
            class: ne(["dock-status-tag", { "is-running": s.value }])
          }, [
            h[3] || (h[3] = n("span", { class: "dock-status-dot" }, null, -1)),
            Be(" " + g(s.value ? r(m)("dock.menu.running") : r(m)("dock.menu.notStarted")), 1)
          ], 2)) : P("", !0)
        ]),
        h[12] || (h[12] = n("div", { class: "dock-menu-divider" }, null, -1)),
        e.target.type === "tool" ? (p(), v(Q, { key: 0 }, [
          l.value ? (p(), v("button", {
            key: 1,
            type: "button",
            class: "dock-menu-item",
            onClick: y
          }, [
            h[5] || (h[5] = n("span", { class: "dock-menu-symbol" }, "−", -1)),
            n("span", null, g(r(m)("dock.menu.hideWindow")), 1)
          ])) : (p(), v("button", {
            key: 0,
            type: "button",
            class: "dock-menu-item",
            onClick: a
          }, [
            h[4] || (h[4] = n("span", { class: "dock-menu-symbol" }, "↗", -1)),
            n("span", null, g(r(m)("dock.menu.openWindow")), 1)
          ])),
          n("button", {
            type: "button",
            class: "dock-menu-item",
            onClick: I
          }, [
            h[6] || (h[6] = n("span", { class: "dock-menu-symbol" }, "⟲", -1)),
            n("div", Cd, [
              n("span", null, g(r(m)("dock.menu.reloadApp")), 1),
              n("small", null, g(r(m)("dock.menu.reloadSub")), 1)
            ])
          ]),
          h[9] || (h[9] = n("div", { class: "dock-menu-divider" }, null, -1)),
          n("button", {
            type: "button",
            class: "dock-menu-item",
            onClick: d
          }, [
            h[7] || (h[7] = n("span", { class: "dock-menu-symbol" }, "📌", -1)),
            n("div", xd, [
              n("span", null, g(r(m)("dock.menu.removeFromDock")), 1),
              n("small", null, g(r(m)("dock.menu.removeSub")), 1)
            ])
          ]),
          n("button", {
            type: "button",
            class: "dock-menu-item item-danger",
            onClick: S
          }, [
            h[8] || (h[8] = n("span", { class: "dock-menu-symbol" }, "✕", -1)),
            n("div", Sd, [
              n("span", null, g(r(m)("dock.menu.quitApp")), 1),
              n("small", null, g(r(m)("dock.menu.quitSub")), 1)
            ])
          ])
        ], 64)) : e.target.type === "card" ? (p(), v("button", {
          key: 1,
          type: "button",
          class: "dock-menu-item",
          onClick: C
        }, [
          h[10] || (h[10] = n("span", { class: "dock-menu-symbol" }, "↗", -1)),
          n("span", null, g(r(m)("dock.menu.openOfficial")), 1)
        ])) : (p(), v("button", {
          key: 2,
          type: "button",
          class: "dock-menu-item",
          onClick: h[0] || (h[0] = (f) => i("close"))
        }, [...h[11] || (h[11] = [
          n("span", { class: "dock-menu-symbol" }, "🏠", -1),
          n("span", null, "返回常用主页", -1)
        ])]))
      ], 44, vd)) : P("", !0)
    ]));
  }
}), $d = /* @__PURE__ */ We(Td, [["__scopeId", "data-v-1db4d5bf"]]), Ld = { class: "mac-dock-shelf" }, Id = ["data-dock-target", "title", "onPointerdown", "onClick", "onContextmenu"], Md = ["src", "alt"], Ed = {
  key: 0,
  class: "mac-dock-dot",
  "aria-hidden": "true"
}, Ad = ["title"], Wd = ["alt"], Pd = ["data-dock-tool", "title", "onPointerdown", "onClick", "onContextmenu"], Dd = ["src", "alt"], Bd = {
  key: 1,
  class: "mac-dock-emoji",
  "aria-hidden": "true"
}, Rd = {
  key: 2,
  class: "mac-dock-dot",
  "aria-hidden": "true"
}, Nd = {
  key: 3,
  class: "mac-dock-badge"
}, Od = ["title"], Fd = ["src"], Hd = {
  key: 1,
  class: "mac-dock-emoji"
}, jd = /* @__PURE__ */ se({
  __name: "MacDock",
  setup(e) {
    const t = Y(() => Et), o = j(null), i = Y(() => Object.fromEntries(Et.tools.map((D) => {
      const A = Oe(D.id)?.badgeCount?.() || 0;
      return [D.id, Number.isFinite(A) ? Math.max(0, Math.floor(A)) : 0];
    })));
    function s(D) {
      D.stopPropagation(), o.value = null, S(D.currentTarget), kt.state.isOpen ? kt.close() : kt.open();
    }
    function l(D, A) {
      A.stopPropagation(), o.value = null, S(A.currentTarget), lt.triggerItem("target", D);
    }
    function c(D, A) {
      const N = A.currentTarget.getBoundingClientRect(), ae = Et.position, X = ae === "left" || ae === "right";
      o.value = {
        type: "card",
        id: D.id,
        title: D.title,
        icon: D.icon,
        x: X ? ae === "left" ? N.right + 8 : N.left - 8 : N.left + N.width / 2,
        y: X ? N.top + N.height / 2 : ae === "top" ? N.bottom + 8 : N.top
      };
    }
    function u(D) {
      D.stopPropagation(), o.value = null, S(D.currentTarget), lt.triggerItem("home", "home-launcher");
    }
    function a(D, A) {
      A.stopPropagation(), o.value = null, S(A.currentTarget), Oe(D) || _e.markRunning(D), lt.triggerItem("tool", D);
    }
    function y(D, A) {
      const N = A.currentTarget.getBoundingClientRect(), ae = Et.position, X = ae === "left" || ae === "right";
      o.value = {
        type: "tool",
        id: D.id,
        title: D.title,
        icon: D.icon,
        emoji: D.emoji,
        x: X ? ae === "left" ? N.right + 8 : N.left - 8 : N.left + N.width / 2,
        y: X ? N.top + N.height / 2 : ae === "top" ? N.bottom + 8 : N.top
      };
    }
    const I = /* @__PURE__ */ new Map();
    function S(D) {
      if (!D || (I.get(D)?.cancel(), window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
      const A = D.animate([
        { translate: "0 0", offset: 0 },
        { translate: "0 -8px", offset: 0.35 },
        { translate: "0 0", offset: 0.65 },
        { translate: "0 -2px", offset: 0.85 },
        { translate: "0 0", offset: 1 }
      ], { duration: 350, easing: "ease" });
      I.set(D, A);
      const M = () => {
        I.get(D) === A && I.delete(D);
      };
      A.onfinish = M, A.oncancel = M;
    }
    const d = j(null), C = ue({
      visible: !1,
      x: 0,
      y: 0,
      width: 40,
      height: 40,
      item: null,
      type: "tool"
    }), w = j(null), h = j(null), f = Y(() => w.value || t.value.cards), k = Y(() => h.value || t.value.tools);
    let E = "", _ = 0, R = !1, B = 0;
    function L(D, A, M) {
      if (M.button !== 0 || M.target.closest(".mac-dock-market-btn")) return;
      const X = M.currentTarget.getBoundingClientRect();
      R = !1, d.value = {
        type: D,
        id: A.id,
        item: A,
        startX: M.clientX,
        startY: M.clientY,
        initialLeft: X.left,
        initialTop: X.top,
        width: X.width,
        height: X.height
      }, window.addEventListener("pointermove", x), window.addEventListener("pointerup", b), window.addEventListener("pointercancel", b);
    }
    function x(D) {
      if (!d.value) return;
      const A = D.clientX - d.value.startX, M = D.clientY - d.value.startY, N = Math.hypot(A, M);
      if (!R && N > 5 && (R = !0, C.visible = !0, C.item = d.value.item, C.type = d.value.type, C.width = d.value.width, C.height = d.value.height, d.value.type === "card" ? w.value = [...t.value.cards] : h.value = [...t.value.tools]), !R) return;
      C.x = D.clientX - C.width / 2, C.y = D.clientY - C.height / 2;
      const X = document.elementsFromPoint(D.clientX, D.clientY).find(
        (Se) => Se.classList.contains("mac-dock-item") && !Se.classList.contains("mac-dock-market-btn")
      );
      if (!X) return;
      const le = X.getAttribute("data-dock-target"), fe = X.getAttribute("data-dock-tool"), De = d.value.type, xe = d.value.id, ce = Date.now();
      if (De === "card" && le && le !== xe && le !== "home-launcher") {
        const Se = X.getBoundingClientRect(), Ft = Se.left + Se.width / 2;
        if (Math.abs(D.clientX - Ft) > Se.width * 0.55 || le === E && ce - _ < 180) return;
        const Ie = [...w.value || t.value.cards], pe = Ie.findIndex((Pe) => Pe.id === xe), Xe = Ie.findIndex((Pe) => Pe.id === le);
        if (pe >= 0 && Xe >= 0 && pe !== Xe) {
          const Pe = Ie.splice(pe, 1)[0];
          Ie.splice(Xe, 0, Pe), w.value = Ie, E = le, _ = ce;
        }
      } else if (De === "tool" && fe && fe !== xe) {
        const Se = X.getBoundingClientRect(), Ft = Se.left + Se.width / 2;
        if (Math.abs(D.clientX - Ft) > Se.width * 0.55 || fe === E && ce - _ < 180) return;
        const Ie = [...h.value || t.value.tools], pe = Ie.findIndex((Pe) => Pe.id === xe), Xe = Ie.findIndex((Pe) => Pe.id === fe);
        if (pe >= 0 && Xe >= 0 && pe !== Xe) {
          const Pe = Ie.splice(pe, 1)[0];
          Ie.splice(Xe, 0, Pe), h.value = Ie, E = fe, _ = ce;
        }
      }
    }
    function b() {
      window.removeEventListener("pointermove", x), window.removeEventListener("pointerup", b), window.removeEventListener("pointercancel", b), R && d.value && (B = Date.now() + 250, d.value.type === "card" && w.value ? lt.reorderCards(w.value.map((D) => D.id)) : d.value.type === "tool" && h.value && lt.reorderTools(h.value.map((D) => D.id))), C.visible = !1, C.item = null, w.value = null, h.value = null, d.value = null, R = !1, E = "";
    }
    function H(D, A) {
      Date.now() < B || l(D, A);
    }
    function ke(D, A) {
      Date.now() < B || a(D, A);
    }
    return Ot(() => {
      for (const D of I.values()) D.cancel();
      I.clear(), window.removeEventListener("pointermove", x), window.removeEventListener("pointerup", b), window.removeEventListener("pointercancel", b);
    }), (D, A) => (p(), v(Q, null, [
      n("div", Ld, [
        G(To, {
          tag: "div",
          class: "mac-dock-group mac-dock-cards-group",
          name: "dock-item-motion"
        }, {
          default: Qt(() => [
            (p(!0), v(Q, null, Ce(f.value, (M) => (p(), v("button", {
              key: M.id,
              class: ne(["mac-dock-item", {
                "is-active": t.value.activeTargetId === M.id,
                "is-drag-origin": d.value && d.value.id === M.id
              }]),
              type: "button",
              "data-dock-target": M.id,
              title: M.title,
              onPointerdown: (N) => L("card", M, N),
              onClick: z((N) => H(M.id, N), ["stop"]),
              onContextmenu: z((N) => c(M, N), ["prevent"])
            }, [
              n("img", {
                class: "mac-dock-icon",
                src: M.icon,
                alt: M.title
              }, null, 8, Md),
              t.value.activeTargetId === M.id ? (p(), v("span", Ed)) : P("", !0)
            ], 42, Id))), 128))
          ]),
          _: 1
        }),
        A[6] || (A[6] = n("div", {
          class: "mac-dock-divider",
          "aria-hidden": "true"
        }, null, -1)),
        n("button", {
          class: "mac-dock-item",
          type: "button",
          "data-dock-target": "home-launcher",
          title: r(m)("dock.home"),
          onClick: A[0] || (A[0] = z((M) => u(M), ["stop"]))
        }, [
          n("img", {
            class: "mac-dock-icon",
            src: "assets/nav-home.svg",
            alt: r(m)("dock.home")
          }, null, 8, Wd)
        ], 8, Ad),
        A[7] || (A[7] = n("div", {
          class: "mac-dock-divider mac-dock-divider-dark",
          "aria-hidden": "true"
        }, null, -1)),
        G(To, {
          tag: "div",
          class: "mac-dock-group mac-dock-tools-group",
          name: "dock-item-motion"
        }, {
          default: Qt(() => [
            (p(!0), v(Q, null, Ce(k.value, (M) => (p(), v("button", {
              key: M.id,
              class: ne(["mac-dock-item", {
                "is-active": r(_e).isRunning(M.id),
                "is-drag-origin": d.value && d.value.id === M.id
              }]),
              type: "button",
              "data-dock-tool": M.id,
              title: M.title,
              onPointerdown: (N) => L("tool", M, N),
              onClick: z((N) => ke(M.id, N), ["stop"]),
              onContextmenu: z((N) => y(M, N), ["prevent"])
            }, [
              M.icon ? (p(), v("img", {
                key: 0,
                class: "mac-dock-icon",
                src: M.icon,
                alt: M.title
              }, null, 8, Dd)) : M.emoji ? (p(), v("span", Bd, g(M.emoji), 1)) : P("", !0),
              r(_e).isRunning(M.id) ? (p(), v("span", Rd)) : P("", !0),
              i.value[M.id] > 0 ? (p(), v("span", Nd, g(i.value[M.id] > 99 ? "99+" : i.value[M.id]), 1)) : P("", !0)
            ], 42, Pd))), 128))
          ]),
          _: 1
        }),
        n("button", {
          class: "mac-dock-item",
          type: "button",
          title: "设置",
          "aria-label": "设置",
          onClick: A[1] || (A[1] = z((M) => r(St).toggle(), ["stop"]))
        }, [...A[4] || (A[4] = [
          n("span", {
            class: "mac-dock-emoji",
            "aria-hidden": "true"
          }, "⚙️", -1)
        ])]),
        n("button", {
          class: ne(["mac-dock-item mac-dock-market-btn", { "is-active": r(kt).state.isOpen }]),
          type: "button",
          title: r(m)("dock.market"),
          onClick: A[2] || (A[2] = z((M) => s(M), ["stop"]))
        }, [...A[5] || (A[5] = [
          n("span", {
            class: "mac-dock-market-icon",
            "aria-hidden": "true"
          }, "🧩", -1)
        ])], 10, Od)
      ]),
      (p(), ie(ht, { to: "body" }, [
        C.visible && C.item ? (p(), v("div", {
          key: 0,
          class: "mac-dock-drag-ghost",
          style: ye({
            width: C.width + "px",
            height: C.height + "px",
            transform: "translate3d(" + C.x + "px," + C.y + "px, 0)"
          }),
          "aria-hidden": "true"
        }, [
          C.item.icon ? (p(), v("img", {
            key: 0,
            class: "mac-dock-icon",
            src: C.item.icon,
            alt: ""
          }, null, 8, Fd)) : C.item.emoji ? (p(), v("span", Hd, g(C.item.emoji), 1)) : P("", !0)
        ], 4)) : P("", !0)
      ])),
      G($d, {
        target: o.value,
        onClose: A[3] || (A[3] = (M) => o.value = null)
      }, null, 8, ["target"])
    ], 64));
  }
}), Gn = /* @__PURE__ */ We(jd, [["__scopeId", "data-v-556caabc"]]), zd = {
  id: "win-toast-container",
  class: "win-toast-container",
  "aria-live": "polite",
  "aria-relevant": "additions"
}, Vd = ["data-toast-fingerprint", "onMouseenter", "onMouseleave"], Kd = { class: "win-toast-head" }, Ud = ["src"], Gd = { class: "win-toast-app" }, qd = { class: "win-toast-time" }, Yd = ["title", "aria-label", "onClick"], Xd = ["onClick"], Jd = { class: "win-toast-title" }, Qd = {
  key: 0,
  class: "win-toast-subtitle"
}, Zd = {
  key: 1,
  class: "win-toast-snippet"
}, eu = {
  key: 0,
  class: "win-toast-actions"
}, tu = ["onClick"], ou = ["onClick"], iu = /* @__PURE__ */ se({
  __name: "NotificationHost",
  setup(e) {
    const t = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), s = j({}), l = j({});
    let c = null;
    function u(w) {
      const h = t.get(w);
      h !== void 0 && clearTimeout(h), t.delete(w);
    }
    function a(w, h = w.duration) {
      u(w.id), i.set(w.id, h), o.set(w.id, Date.now()), l.value[w.id] = !1, s.value[w.id] = Math.max(0, Math.min(100, h / w.duration * 100)), ct(() => requestAnimationFrame(() => {
        s.value[w.id] = 0;
      })), t.set(w.id, window.setTimeout(() => {
        t.delete(w.id), de.close(w.id);
      }, h));
    }
    function y(w) {
      u(w.id);
      const h = Date.now() - (o.get(w.id) || Date.now()), f = Math.max(0, (i.get(w.id) ?? w.duration) - h);
      i.set(w.id, f), l.value[w.id] = !0, s.value[w.id] = Math.max(0, Math.min(100, f / w.duration * 100));
    }
    function I(w) {
      a(w, Math.max(1500, i.get(w.id) ?? w.duration));
    }
    function S(w) {
      u(w.id), de.close(w.id);
    }
    function d(w) {
      if (Zt.markRead(w.historyId || w.id), S(w), !w.onClick) {
        w.target && Zt.openTarget(w.target);
        return;
      }
      try {
        Promise.resolve(w.onClick()).catch((h) => console.warn("Notification action failed", h));
      } catch (h) {
        console.warn("Notification action failed", h);
      }
    }
    function C(w) {
      const h = Math.max(500, i.get(w.id) ?? w.duration);
      return {
        width: `${s.value[w.id] ?? 100}%`,
        transition: l.value[w.id] ? "none" : `width ${h}ms linear`
      };
    }
    return Fe(() => {
      c = new MutationObserver(() => {
        const h = new Set(no.map((f) => f.id));
        for (const f of no)
          !f.closing && !t.has(f.id) && !i.has(f.id) && a(f);
        for (const f of i.keys())
          h.has(f) || (u(f), i.delete(f), o.delete(f), delete s.value[f], delete l.value[f]);
      });
      const w = document.getElementById("win-toast-container");
      w && c.observe(w, { childList: !0 });
      for (const h of no) a(h);
    }), Ot(() => {
      c?.disconnect(), c = null;
      for (const w of t.values()) clearTimeout(w);
      t.clear();
    }), (w, h) => (p(), ie(ht, { to: "body" }, [
      n("div", zd, [
        G(To, { name: "win-toast" }, {
          default: Qt(() => [
            (p(!0), v(Q, null, Ce(r(no), (f) => (p(), v("article", {
              key: f.id,
              class: ne(["win-toast-card", [f.appType, { closing: f.closing }]]),
              "data-toast-fingerprint": f.fingerprint,
              onMouseenter: (k) => y(f),
              onMouseleave: (k) => I(f)
            }, [
              n("header", Kd, [
                n("img", {
                  src: f.icon,
                  class: "win-toast-icon",
                  alt: ""
                }, null, 8, Ud),
                n("span", Gd, g(f.appName), 1),
                n("span", qd, g(r(m)("notifications.justNow")), 1),
                n("button", {
                  type: "button",
                  class: "win-toast-close",
                  title: r(m)("common.close"),
                  "aria-label": r(m)("common.close"),
                  onClick: (k) => S(f)
                }, "✕", 8, Yd)
              ]),
              n("button", {
                type: "button",
                class: "win-toast-body win-toast-body-button",
                onClick: (k) => d(f)
              }, [
                n("span", Jd, g(f.title), 1),
                f.subtitle ? (p(), v("span", Qd, g(f.subtitle), 1)) : P("", !0),
                f.message ? (p(), v("span", Zd, g(f.message), 1)) : P("", !0)
              ], 8, Xd),
              f.showActions && f.actionLabel ? (p(), v("footer", eu, [
                n("button", {
                  type: "button",
                  class: "win-toast-btn primary",
                  onClick: (k) => d(f)
                }, g(f.actionLabel), 9, tu),
                n("button", {
                  type: "button",
                  class: "win-toast-btn",
                  onClick: (k) => S(f)
                }, g(r(m)("common.close")), 9, ou)
              ])) : P("", !0),
              n("div", {
                class: "win-toast-progress",
                style: ye(C(f))
              }, null, 4)
            ], 42, Vd))), 128))
          ]),
          _: 1
        })
      ])
    ]));
  }
}), qn = /* @__PURE__ */ We(iu, [["__scopeId", "data-v-d1eb92c2"]]), nu = ["id"], ru = /* @__PURE__ */ se({
  __name: "DockModuleHost",
  setup(e) {
    const t = vn().filter((o) => o.presentation !== "card").map((o) => {
      et(o.lifecycle.isVisible, (s) => {
        s && _e.markRunning(o.id);
      }, { immediate: !0, flush: "sync" });
      const i = se({
        setup: () => () => Me("section", { class: "dock-module-load-error", role: "alert" }, [
          Me("div", { style: "display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;" }, [
            Me("strong", { style: "font-size: 13px; color: var(--heading);" }, `${o.title} 加载受阻`),
            Me("span", { style: "font-size: 11px; padding: 2px 6px; border-radius: 4px; background: var(--surface); color: var(--muted); border: 1px solid var(--border);" }, "代码可能已更新")
          ]),
          Me("p", { style: "font-size: 12px; line-height: 1.5; color: var(--muted); margin: 0 0 12px 0;" }, "模块分块代码未就绪。若刚才在终端编写或重新构建了扩展，点击「刷新标签页」即可立即同步最新切片。"),
          Me("div", { style: "display: flex; gap: 8px;" }, [
            Me("button", {
              type: "button",
              style: "padding: 5px 12px; border-radius: 6px; border: 1px solid var(--border); background: var(--primary, #3b82f6); color: #fff; cursor: pointer; font-size: 12px; font-weight: 500;",
              onClick: () => {
                typeof window < "u" && window.location.reload();
              }
            }, "⟳ 刷新标签页"),
            Me("button", {
              type: "button",
              style: "padding: 5px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
              onClick: () => {
                _e.reloadApp(o.id);
              }
            }, "↻ 重试"),
            Me("button", {
              type: "button",
              style: "padding: 5px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
              onClick: () => {
                _e.hideApp(o.id);
              }
            }, "隐藏")
          ])
        ])
      });
      return {
        definition: o,
        mounted: Y(() => !!Ne[o.id]),
        view: J({
          loader: o.loadView,
          onError(s, l, c, u) {
            u <= 2 ? l() : c();
          },
          errorComponent: i
        })
      };
    });
    return Ot(() => {
      for (const { definition: o } of t)
        $e.close(o.id), Bt.delete(o.id), Ne[o.id] = !1;
    }), (o, i) => (p(!0), v(Q, null, Ce(r(t), (s) => Do((p(), v("div", {
      id: s.definition.rootId,
      key: s.definition.id
    }, [
      s.mounted.value ? (p(), ie(hn(s.view), {
        key: r(_e).getRenderKey(s.definition.id)
      })) : P("", !0)
    ], 8, nu)), [
      [pr, s.definition.lifecycle.isVisible()]
    ])), 128));
  }
}), su = /* @__PURE__ */ We(ru, [["__scopeId", "data-v-fc77be0a"]]);
function on(e) {
  const t = String(e || "").trim();
  if (!t) return "";
  const o = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(t) ? t : `https://${t}`;
  try {
    const i = new URL(o);
    return i.protocol !== "http:" && i.protocol !== "https:" ? "" : i.href;
  } catch {
    return "";
  }
}
function au(e, t) {
  const o = String(e || "").trim();
  if (o)
    try {
      const i = new URL(o, t);
      return i.protocol !== "http:" && i.protocol !== "https:" ? void 0 : i.href;
    } catch {
      return;
    }
}
function Yn(e) {
  return e.replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/&#(\d+);/g, (t, o) => {
    const i = Number(o);
    return Number.isFinite(i) ? String.fromCodePoint(i) : "";
  }).replace(/&#x([0-9a-f]+);/gi, (t, o) => {
    const i = parseInt(o, 16);
    return Number.isFinite(i) ? String.fromCodePoint(i) : "";
  }).replace(/\s+/g, " ").trim();
}
function vo(e, t) {
  const o = /<meta\b[^>]*>/gi;
  let i;
  for (; (i = o.exec(e)) !== null; ) {
    const s = i[0], l = s.match(/\b(?:property|name)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i), c = (l?.[1] ?? l?.[2] ?? l?.[3] ?? "").toLowerCase();
    if (!c || !t.includes(c)) continue;
    const u = s.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i), a = u?.[1] ?? u?.[2] ?? u?.[3];
    if (a && a.trim())
      return Yn(a);
  }
}
function lu(e, t) {
  const o = String(e || "").slice(0, 12e4), i = o.match(/<title[^>]*>([\s\S]*?)<\/title>/i), s = vo(o, ["og:title", "twitter:title"]), l = i ? Yn(i[1]) : void 0, c = vo(o, ["og:description", "twitter:description", "description"]), u = vo(o, ["og:image", "twitter:image", "twitter:image:src"]), a = vo(o, ["og:site_name", "application-name"]);
  return {
    title: s || l || void 0,
    description: c,
    imageUrl: au(u, t),
    siteName: a
  };
}
const me = ue({
  isOpen: !1,
  target: null,
  metaLoading: !1,
  meta: null
}), yo = /* @__PURE__ */ new Map();
let at, yt = 0;
async function nn(e, t = !1, o = !0) {
  if (!e) return;
  if (!t && yo.has(e)) {
    me.meta = yo.get(e), me.metaLoading = !1;
    return;
  }
  at?.abort();
  const i = new AbortController();
  at = i;
  const s = ++yt;
  me.metaLoading = !0, me.meta = null;
  const l = await is(e, { request: o, label: "站点预览" });
  if (s !== yt || i.signal.aborted) {
    at === i && (at = void 0), s === yt && (me.metaLoading = !1);
    return;
  }
  if (!l) {
    at = void 0, me.metaLoading = !1, me.meta = {
      fetchedAt: Date.now(),
      error: "未授予该站点预览/元信息读取权限；可切换“站点名片”或点击刷新重试授权。"
    };
    return;
  }
  const c = setTimeout(() => i.abort(), 8e3);
  try {
    const u = await fetch(e, {
      method: "GET",
      signal: i.signal,
      credentials: "omit",
      redirect: "follow"
    });
    if (s !== yt || i.signal.aborted) return;
    if (!u.ok)
      throw new Error(`HTTP ${u.status}`);
    const a = u.headers.get("content-type") || "";
    if (a && !/html|xml|text/i.test(a)) {
      const d = {
        siteName: new URL(e).hostname,
        fetchedAt: Date.now()
      };
      yo.set(e, d), me.meta = d;
      return;
    }
    const y = await u.text();
    if (s !== yt || i.signal.aborted) return;
    const S = { ...lu(y, u.url || e), fetchedAt: Date.now() };
    yo.set(e, S), me.meta = S;
  } catch (u) {
    if (s !== yt || i.signal.aborted) return;
    me.meta = {
      fetchedAt: Date.now(),
      error: u?.message || "未能读取站点元信息"
    };
  } finally {
    clearTimeout(c), at === i && (at = void 0), s === yt && (me.metaLoading = !1);
  }
}
const hm = {
  open(e) {
    const t = on(e.url);
    me.target = {
      ...e,
      url: t || e.url
    }, me.isOpen = !0, t ? nn(t) : (me.metaLoading = !1, me.meta = { fetchedAt: Date.now(), error: "仅支持预览 HTTP/HTTPS 网址" });
  },
  refreshMeta() {
    const e = on(me.target?.url || "");
    e && nn(e, !0, !0);
  },
  updateNote(e) {
    me.target && (me.target = { ...me.target, note: e });
  },
  close() {
    at?.abort(), at = void 0, me.isOpen = !1, me.metaLoading = !1;
  }
}, cu = ["onKeydown"], du = { class: "fo-up-preview-head" }, uu = ["src"], pu = { class: "fo-up-preview-meta" }, hu = { class: "fo-up-preview-name-row" }, mu = ["href"], fu = ["disabled"], gu = { class: "fo-up-preview-sign" }, wu = { class: "fo-up-preview-videos" }, vu = {
  key: 0,
  class: "fo-up-preview-loading"
}, yu = {
  key: 1,
  class: "fo-up-preview-empty"
}, bu = {
  key: 2,
  class: "fo-up-preview-empty"
}, ku = ["href", "title", "onClick"], _u = ["src"], Cu = {
  key: 0,
  class: "fo-bili-duration"
}, xu = { class: "fo-up-preview-video-info" }, Su = ["href", "title", "onClick"], Tu = { class: "fo-up-preview-video-meta" }, $u = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%2394a3b8'%3E%3Cpath d='M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'/%3E%3C/svg%3E", Lu = /* @__PURE__ */ se({
  __name: "BiliUpPreview",
  setup(e) {
    const t = j(!1);
    function o() {
      if (!te.submitting) {
        if (!te.followed) {
          t.value = !1, xo.toggleFollow();
          return;
        }
        if (!t.value) {
          t.value = !0;
          return;
        }
        t.value = !1, xo.toggleFollow();
      }
    }
    function i() {
      t.value = !1, xo.close();
    }
    function s(l, c) {
      l.ctrlKey || l.metaKey || (l.preventDefault(), l.stopPropagation(), c.bvid ? (bo.openVideo({
        bvid: c.bvid,
        title: c.title,
        cover: c.cover,
        author: te.name,
        authorFace: te.face,
        mid: te.mid,
        url: c.url
      }), i()) : c.url && c.url !== "#" && window.open(c.url, "_blank"));
    }
    return (l, c) => r(te).open ? (p(), v("div", {
      key: 0,
      class: "fo-up-preview-backdrop",
      onPointerdown: z(i, ["self"])
    }, [
      n("aside", {
        class: "fo-up-preview-popover",
        style: ye({ left: `${r(te).left}px`, top: `${r(te).top}px` }),
        onKeydown: ui(z(i, ["stop", "prevent"]), ["esc"])
      }, [
        n("div", du, [
          n("img", {
            class: "fo-up-preview-avatar",
            src: r(te).face || $u,
            alt: "",
            referrerpolicy: "no-referrer"
          }, null, 8, uu),
          n("div", pu, [
            n("div", hu, [
              n("a", {
                class: "fo-up-preview-name",
                href: `https://space.bilibili.com/${r(te).mid}`,
                target: "_blank",
                rel: "noreferrer"
              }, g(r(te).name), 9, mu),
              n("button", {
                type: "button",
                class: ne([
                  r(te).followed ? "fo-up-preview-unfollow" : "fo-up-preview-follow",
                  { "is-armed": t.value }
                ]),
                disabled: r(te).submitting,
                onClick: o
              }, g(r(te).submitting ? "处理中…" : t.value ? "确定取消？" : r(te).followed ? "取消关注" : "＋ 关注"), 11, fu)
            ]),
            n("p", gu, g(r(te).sign || "暂无个人简介"), 1)
          ]),
          n("button", {
            type: "button",
            class: "fo-up-preview-close",
            "aria-label": "关闭预览",
            onClick: i
          }, "✕")
        ]),
        c[1] || (c[1] = n("div", { class: "fo-up-preview-title-tag" }, "近期投稿视频（最新 2~3 个）", -1)),
        n("div", wu, [
          r(te).loading ? (p(), v("div", vu, [...c[0] || (c[0] = [
            n("i", null, null, -1),
            n("span", null, "正在读取近期投稿…", -1)
          ])])) : r(te).error ? (p(), v("p", yu, g(r(te).error), 1)) : r(te).videos.length ? (p(!0), v(Q, { key: 3 }, Ce(r(te).videos, (u) => (p(), v("article", {
            key: u.bvid,
            class: "fo-up-preview-video"
          }, [
            n("a", {
              class: "fo-up-preview-thumb",
              href: u.url,
              title: `就地播放「${u.title}」（Ctrl+点击在网页打开）`,
              onClick: (a) => s(a, u)
            }, [
              n("img", {
                src: u.cover,
                alt: "",
                loading: "lazy",
                referrerpolicy: "no-referrer"
              }, null, 8, _u),
              u.duration ? (p(), v("span", Cu, g(u.duration), 1)) : P("", !0)
            ], 8, ku),
            n("div", xu, [
              n("a", {
                class: "fo-up-preview-video-title",
                href: u.url,
                title: `就地播放「${u.title}」（Ctrl+点击在网页打开）`,
                onClick: (a) => s(a, u)
              }, g(u.title), 9, Su),
              n("div", Tu, [
                n("span", null, "▣ " + g(u.playCount), 1),
                n("span", null, g(u.published), 1)
              ])
            ])
          ]))), 128)) : (p(), v("p", bu, "该 UP 主近期暂无视频动态"))
        ])
      ], 44, cu)
    ], 32)) : P("", !0);
  }
}), Iu = /* @__PURE__ */ We(Lu, [["__scopeId", "data-v-bf6dab49"]]), Mu = { class: "logicweaver-overlays-layer" }, Eu = { id: "vue-notification-root" }, Au = {
  id: "bili-profile-menu",
  class: "bili-profile-menu",
  hidden: ""
}, Wu = { id: "vue-bili-message-panel-root" }, Pu = { id: "vue-tab-manager-root" }, Du = { id: "vue-bookmark-menu-root" }, Bu = { id: "vue-bookmark-panel-root" }, Ru = { id: "vue-settings-dialog-root" }, Nu = { id: "vue-clock-settings-root" }, Ou = { id: "vue-bili-theater-root" }, Fu = { id: "vue-bili-mini-player-root" }, Hu = { id: "vue-aihot-viewer-root" }, ju = { id: "vue-nav-wheel-root" }, zu = { id: "vue-github-detail-root" }, Vu = { id: "vue-bili-subtitle-modal-root" }, Ku = { id: "vue-bili-video-task-modal-root" }, Uu = { id: "vue-github-task-modal-root" }, Gu = { id: "vue-web-task-modal-root" }, qu = { id: "vue-web-preview-modal-root" }, Yu = { id: "vue-floating-image-viewer-root" }, Xu = { id: "vue-command-palette-root" }, Ju = /* @__PURE__ */ se({
  __name: "AppOverlays",
  setup(e) {
    const t = He(() => kt.state.isOpen), o = He(() => Co.isOpen), i = He(() => Ct.state.isOpen), s = He(() => Nr.open), l = He(() => Xt.state.isOpen), c = He(() => Wr.isOpen), u = He(() => Pr.isOpen), a = He(() => ts.isOpen), y = He(() => Te.isOpen), I = He(() => ar.isOpen);
    let S;
    Fe(() => {
      S = lr();
    }), mt(() => {
      S?.();
    });
    const d = He(() => yi.state.isOpen), C = He(() => me.isOpen), w = J(() => import("./ProfileMenu-_YbsiNqX.js")), h = J(() => import("./BookmarkNoteMenu-BQvIAxR7.js")), f = nt(() => import("./BookmarkPanel-DWPsgpCm.js")), k = J(() => import("./ClockSettingsMenu-C3jeqhmP.js")), E = nt(() => import("./TabManagerPanel-DDCPWDhm.js")), _ = nt(() => import("./SettingsDialog-DK0kZ7Fp.js")), R = J(() => import("./BiliMiniPlayer-1igGmyn6.js")), B = nt(() => import("./BiliTheaterDialog-CDlwhkML.js")), L = J(() => import("./BiliMessagePanel-DBCU9dwp.js")), x = nt(() => import("./AihotViewer-CVKcIvNK.js")), b = J(() => import("./NavWheelOverlay-mnd5TW5a.js")), H = nt(() => import("./GitHubRepoDetailDrawer-DrGf-3d5.js")), ke = nt(() => import("./InPageSideDrawer-D3GFn3VN.js")), D = J(() => import("./BiliSubtitleModal-DV6lJDMa.js")), A = J(() => import("./BiliVideoTaskModal-DGVOmVuU.js")), M = J(() => import("./GitHubTaskModal-BMBNpqCw.js")), N = J(() => import("./WebSiteTaskModal-DE1H9THR.js")), ae = J(() => import("./WebSitePreviewModal-C4LBdtKA.js")), X = J(() => import("./FloatingImageViewer-jgSZsCwS.js")), le = nt(() => import("./CommandPalette-C0A9PBVT.js")), fe = J(() => import("./AppPromptModal-BCjp6oNt.js")), De = nt(async () => {
      const [xe, ce] = await Promise.all([
        import("./PluginMarketDialog-tJpJRr1Y.js"),
        import("./plugin-market-Dbkvvkyi.js")
      ]);
      return Qr("logicweaver-market-styles", ce.default), xe.default;
    });
    return (xe, ce) => (p(), v("div", Mu, [
      n("div", Eu, [
        G(qn)
      ]),
      n("div", Au, [
        G(r(w))
      ]),
      n("div", Wu, [
        r(u) ? (p(), ie(r(L), { key: 0 })) : P("", !0)
      ]),
      n("div", Pu, [
        r(o) ? (p(), ie(r(E), { key: 0 })) : P("", !0)
      ]),
      n("div", Du, [
        r(d) ? (p(), ie(r(h), { key: 0 })) : P("", !0)
      ]),
      n("div", Bu, [
        G(r(f))
      ]),
      n("div", Ru, [
        G(r(_))
      ]),
      n("div", Nu, [
        r(i) ? (p(), ie(r(k), { key: 0 })) : P("", !0)
      ]),
      n("div", Ou, [
        r(l) ? (p(), ie(r(B), { key: 0 })) : P("", !0)
      ]),
      n("div", Fu, [
        r(c) ? (p(), ie(r(R), { key: 0 })) : P("", !0)
      ]),
      n("div", Hu, [
        r(s) ? (p(), ie(r(x), { key: 0 })) : P("", !0)
      ]),
      n("div", ju, [
        G(r(b))
      ]),
      G(su),
      n("div", zu, [
        r(a) ? (p(), ie(r(H), { key: 0 })) : P("", !0)
      ]),
      n("div", Vu, [
        G(r(D))
      ]),
      n("div", Ku, [
        G(r(A))
      ]),
      n("div", Uu, [
        G(r(M))
      ]),
      n("div", Gu, [
        G(r(N))
      ]),
      n("div", qu, [
        r(C) ? (p(), ie(r(ae), { key: 0 })) : P("", !0)
      ]),
      n("div", Yu, [
        G(r(X))
      ]),
      n("div", Xu, [
        r(y) ? (p(), ie(r(le), { key: 0 })) : P("", !0)
      ]),
      r(I) ? (p(), ie(r(ke), { key: 0 })) : P("", !0),
      G(Iu),
      G(r(fe)),
      r(t) ? (p(), ie(r(De), { key: 1 })) : P("", !0)
    ]));
  }
});
let li = !1;
function Qu(e = 1800) {
  if (li || typeof window > "u") return;
  const t = () => {
    if (li) return;
    li = !0;
    const o = vn();
    for (const i of o)
      if (typeof i.loadView == "function")
        try {
          i.loadView().catch(() => {
          });
        } catch {
        }
  };
  "requestIdleCallback" in window ? setTimeout(() => {
    window.requestIdleCallback(t, { timeout: 4e3 });
  }, e) : setTimeout(t, e);
}
const Zu = ["data-active-workspace"], ep = /* @__PURE__ */ se({
  __name: "App",
  setup(e, { expose: t }) {
    const o = typeof document > "u" ? "" : document.title, i = {
      workbench: {
        title: "工作台 · 聚焦",
        icon: "assets/nav-workbench.svg",
        iconType: "image/svg+xml"
      },
      "daily-bilibili": {
        title: "哔哩哔哩 · 收藏夹",
        icon: "assets/bilibili.svg",
        iconType: "image/svg+xml"
      },
      "card-github": {
        title: "GitHub · 工作区",
        icon: "assets/nav-github.svg",
        iconType: "image/svg+xml"
      },
      multica: {
        title: "AI 工作区",
        icon: "assets/nav-ai.svg",
        iconType: "image/svg+xml"
      },
      "daily-aihot": {
        title: "AI Hot · 今日热榜",
        icon: "assets/nav-aihot.svg",
        iconType: "image/svg+xml"
      },
      todoist: {
        title: "Todoist · 任务",
        icon: "assets/nav-todoist.svg",
        iconType: "image/svg+xml"
      },
      wallpaper: {
        title: "壁纸工坊",
        icon: "assets/icon-32.png",
        iconType: "image/png"
      },
      home: {
        title: "新标签页",
        icon: "assets/icon-32.png",
        iconType: "image/png"
      }
    };
    let s = "", l, c;
    function u(S) {
      S.target === "github" && S.githubRule && rs(S.githubRule), ns(S.target, S.keyword), S.target === "netease" ? $e.open("music") : _t.enter(S.target === "github" ? "card-github" : "daily-bilibili");
    }
    function a(S, d = "image/svg+xml") {
      if (typeof document > "u") return;
      const C = typeof chrome < "u" && chrome.runtime?.getURL ? chrome.runtime.getURL(S) : S;
      if (s === C) return;
      s = C;
      const w = document.querySelectorAll("link[rel*='icon']");
      if (w.length > 0)
        w.forEach((h) => {
          h.type = d, h.href = C;
        });
      else {
        const h = document.createElement("link");
        h.rel = "icon", h.type = d, h.href = C, document.head.appendChild(h);
      }
    }
    function y() {
      if (typeof document > "u") return;
      const S = i[ro.value] || i.home;
      if (a(S.icon, S.iconType), ee.playing && ee.title) {
        const d = ee.artist ? ` - ${ee.artist}` : "";
        document.title = `▶ ${ee.title}${d}`;
        return;
      }
      if (zt.playing && zt.title) {
        document.title = `▶ ${zt.title} · 电台`;
        return;
      }
      document.title = S.title;
    }
    et(
      [
        () => ro.value,
        () => ee.playing,
        () => ee.title,
        () => ee.artist,
        () => zt.playing,
        () => zt.title
      ],
      () => {
        y();
      },
      { immediate: !0 }
    );
    const I = Y(() => ro.value === "home" ? "" : ro.value);
    return et(() => dt.activeId, mn, { immediate: !0, flush: "sync" }), Fe(() => {
      typeof chrome < "u" && chrome.runtime?.onMessage && (c = cr(u)), typeof document < "u" && (document.body.dataset.spa = "1");
      try {
        wi.bindGlobalListener(), Ae.start(), tn.start(), Qu(), l = setTimeout(() => {
          import("./webdav-auto-sync-kaXSziDz.js").then(async (S) => {
            const d = await S.runWebDavAutoSync();
            d.status === "error" || d.status === "conflict" ? de.show({ appType: "sync", appName: "WebDAV 同步", title: "自动同步已暂停", message: d.message || "请检查同步设置。", level: "warning", history: !0, target: { type: "module", moduleId: "sync" }, actionLabel: "查看设置", showActions: !0, duration: 12e3, onClick: () => St.open("sync") }) : d.status === "downloaded" && de.show({ appType: "sync", appName: "WebDAV 同步", title: "已恢复云端更新", message: "请刷新已打开的页面以查看同步后的配置。", level: "info", showActions: !1, duration: 6e3 });
          }).catch(() => {
          });
        }, 8e3), setTimeout(() => {
          Jr({ type: "cleanupNativeTabs" });
        }, 400);
      } catch (S) {
        console.warn("[App] Runtime start error:", S);
      }
    }), mt(() => {
      c?.(), l && clearTimeout(l), Ae.stop(), tn.stop(), document.body.classList.remove("has-card-fullscreen"), typeof document < "u" && o && (document.title = o);
    }), t({
      activeWorkspaceId: I,
      windowManagerController: $e
    }), (S, d) => (p(), v("div", {
      id: "logicweaver-spa-root",
      class: "logicweaver-spa-root",
      "data-active-workspace": I.value || ""
    }, [
      G(dd),
      G(wd),
      n("nav", {
        id: "mac-dock",
        class: ne(["mac-dock", "dock-" + r(Et).position]),
        "aria-label": "快捷应用栏"
      }, [
        G(Gn)
      ], 2),
      G(Ju)
    ], 8, Zu));
  }
}), tp = /* @__PURE__ */ We(ep, [["__scopeId", "data-v-4b52d76e"]]), op = {
  class: "endfield-stage",
  "aria-hidden": "true"
}, ip = {
  class: "rhinelab-stage",
  "aria-hidden": "true"
}, np = { class: "rhine-scaler" }, rp = { class: "rhine-center-group" }, sp = { class: "rhine-auth-status" }, ap = { class: "rhine-auth-text" }, lp = ["hidden"], cp = { class: "rhine-cinema-caption" }, dp = /* @__PURE__ */ se({
  __name: "IntroAnimation",
  setup(e) {
    const t = j(window.innerHeight), o = j(window.innerWidth), i = j(!1), s = j(!1), l = j(10), c = j(1), u = j(0), a = /* @__PURE__ */ new Set();
    let y = 0, I = () => {
    };
    const S = Y(() => `${String(Math.round(ze.renderedProgress)).padStart(2, "0")}%`), d = Y(() => {
      const x = ze.renderedProgress / 100 * t.value + 10;
      return `${Math.min(x, Math.max(0, t.value - 102)).toFixed(1)}px`;
    }), C = Y(() => ze.renderedProgress >= 75 ? "START PROCESSING..." : ze.renderedProgress >= 35 ? "REQUEST RECEIVED" : "ID CONFIRMED : JOYCE MOORE"), w = Y(() => ze.finished ? "身份验证通过 · 欢迎进入终端" : ze.status ? `身份信息确认 · ${ze.status.replace(/^.*?\/\s*/, "")}` : "身份信息确认：JOYCE MOORE"), h = Y(() => String(Math.max(0.35, Math.min(o.value / 1920, t.value / 1080))));
    function f(x, b) {
      const H = window.setTimeout(() => {
        a.delete(H), x();
      }, b);
      a.add(H);
    }
    function k() {
      window.dispatchEvent(new CustomEvent("logicweaver:intro-complete"));
    }
    function E(x) {
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        k();
        return;
      }
      const b = x ? 180 : 260, H = x ? 200 : 280, ke = performance.now(), D = (A) => {
        const M = A - ke, N = Math.min(1, M / b), ae = 1 - Math.pow(1 - N, 3);
        if (l.value = 10 + ae * Math.max(0, o.value - 10), M > b && (c.value = Math.max(0, 1 - (M - b) / H)), M >= b + H) {
          k();
          return;
        }
        y = requestAnimationFrame(D);
      };
      f(() => {
        y = requestAnimationFrame(D);
      }, x ? 60 : 120);
    }
    function _(x) {
      x || (i.value = !0), f(() => {
        s.value = !0, u.value = 6, c.value = 0, f(k, 380);
      }, x ? 40 : 420);
    }
    function R(x) {
      ze.style === "rhinelab" ? _(x) : E(x);
    }
    function B() {
      o.value = window.innerWidth, t.value = window.innerHeight;
    }
    function L(x) {
      ze.finished || (x.key === "Enter" || x.key === " " || x.key === "Escape") && (x.preventDefault(), it.skip("KEYBOARD SKIP"));
    }
    return Fe(() => {
      document.documentElement.dataset.startupStyle = ze.style, document.documentElement.style.setProperty("--rhine-scale", h.value), window.addEventListener("resize", B, { passive: !0 }), window.addEventListener("keydown", L, !0), I = ms(R), Sn();
    }), Ot(() => {
      I(), window.removeEventListener("resize", B), window.removeEventListener("keydown", L, !0), cancelAnimationFrame(y);
      for (const x of a) clearTimeout(x);
      a.clear();
    }), (x, b) => (p(), v("div", {
      class: "intro-vue-content",
      style: ye({ "--rhine-scale": h.value, opacity: c.value, filter: `blur(${u.value}px)` })
    }, [
      n("div", op, [
        b[2] || (b[2] = n("div", { class: "endfield-loader-texture" }, null, -1)),
        b[3] || (b[3] = n("div", { class: "endfield-loader-rail" }, null, -1)),
        n("div", {
          class: "endfield-loader-fill",
          style: ye({ height: `${r(ze).renderedProgress}%` })
        }, null, 4),
        n("div", {
          class: "endfield-loader-meter",
          style: ye({ top: d.value })
        }, [
          b[1] || (b[1] = n("span", { class: "endfield-loader-tick" }, null, -1)),
          n("b", null, g(S.value), 1),
          n("small", null, g(r(ze).status), 1)
        ], 4),
        b[4] || (b[4] = qt('<section class="endfield-loader-brand"><span class="endfield-loader-kicker">DEEPSEEK HARNESS</span><strong>END</strong><strong>FIELD</strong><span class="endfield-loader-detail"><i class="endfield-loader-chevron"></i><span>EDGE INTELLIGENCE THEME</span><small>TERRA RESEARCH COMMISSION / BOOT SEQUENCE</small><span class="endfield-loader-squares"><i class="on"></i><i class="on"></i><i class="on"></i><i></i><i></i><i></i><i class="on"></i><i class="on"></i><i></i><i></i><i></i><i></i></span></span><em>OVER THE FRONTIER / INTO THE FRONT</em></section>', 1)),
        n("div", {
          class: "endfield-loader-wipe",
          style: ye({ width: `${l.value}px`, opacity: l.value > 10 ? 1 : 0 })
        }, null, 4)
      ]),
      n("div", ip, [
        b[12] || (b[12] = qt('<div class="rhine-background"><svg viewBox="0 0 1920 1080" preserveAspectRatio="none"><g fill="none" stroke="#ffffff" stroke-width="2.5"><path class="rhine-drift-path1" d="M-210 705C-45 705 182 704 247 567C337 377 99 306 4 435S27 680 169 631C309 584 227 314 279 111S568-113 568-113"></path><path class="rhine-drift-path2" d="M1560-80C1374 114 1671 168 1601 323S1371 367 1431 480S1692 666 1559 787S1329 886 1498 1130"></path><circle class="rhine-drift-circle" cx="1450" cy="648" r="346"></circle><circle class="rhine-drift-circle2" cx="1450" cy="648" r="348"></circle></g></svg></div>', 1)),
        n("div", np, [
          b[10] || (b[10] = qt('<header class="rhine-brand"><h1>RHINE LAB</h1><div class="rhine-brand-sub">SYNTHESIZE INFORMATION</div><p class="rhine-brand-os"><span class="rhine-brand-analysis"><span style="left:2px;">A</span><span style="left:28px;">N</span><span style="left:55px;">A</span><span style="left:81px;">L</span><span style="left:103px;">Y</span><span style="left:129px;">S</span><span style="left:154px;">I</span><span style="left:166px;">S</span></span><b>OS</b></p></header>', 1)),
          n("button", {
            class: "rhine-skip",
            type: "button",
            title: "点击进入系统 (或按 Enter)",
            onClick: b[0] || (b[0] = (H) => r(it).skip("ENTER SYSTEM"))
          }, [...b[5] || (b[5] = [
            Be("ENTER SYSTEM ", -1),
            n("span", null, "↗", -1)
          ])]),
          n("div", rp, [
            b[8] || (b[8] = n("div", { class: "rhine-logo-box" }, [
              n("svg", {
                class: "rhine-logo-svg",
                viewBox: "0 0 310 185",
                "aria-label": "Rhine Lab",
                role: "img"
              }, [
                n("path", {
                  class: "rhine-logo-contour",
                  d: "M295 73C295 41 273 15 240 15C221 15 207 23 192 38C186 43 181 47 176 52C127 96 103 128 70 128C38 128 15 101 15 70C15 39 37 15 70 15C103 15 127 48 156 75C182 99 208 128 240 128C273 128 295 105 295 73Z",
                  fill: "none",
                  stroke: "currentColor",
                  "stroke-width": "26",
                  pathLength: "1"
                }),
                n("path", {
                  class: "rhine-logo-plus",
                  d: "M44 70h50M69 45v50",
                  fill: "none",
                  stroke: "currentColor",
                  "stroke-width": "15"
                }),
                n("path", {
                  class: "rhine-logo-minus",
                  d: "M219 70h44",
                  fill: "none",
                  stroke: "currentColor",
                  "stroke-width": "15"
                }),
                n("text", {
                  class: "rhine-logo-text",
                  x: "165",
                  y: "174",
                  "text-anchor": "middle",
                  "font-size": "16",
                  "font-weight": "700",
                  "letter-spacing": "22"
                }, "RHINE·LAB")
              ])
            ], -1)),
            n("div", sp, [
              b[6] || (b[6] = n("span", { class: "rhine-auth-dot" }, "·", -1)),
              n("span", ap, g(C.value), 1),
              b[7] || (b[7] = n("i", {
                class: "rhine-cursor",
                "aria-hidden": "true"
              }, null, -1))
            ])
          ]),
          n("div", {
            class: ne(["rhine-scan", { active: i.value }]),
            hidden: !i.value
          }, [...b[9] || (b[9] = [
            qt('<svg viewBox="0 0 1920 1080" aria-hidden="true"><g fill="none" stroke="#080a08" stroke-linecap="round"><circle class="rhine-scan-circle ring-outer" cx="960" cy="540" r="280" stroke-width="2.5"></circle><circle class="rhine-scan-circle ring-white" cx="960" cy="540" r="260" stroke="#fff" stroke-width="3.5"></circle><circle class="rhine-scan-circle ring-inner" cx="960" cy="540" r="220" stroke-width="2"></circle><circle class="rhine-orbit-dot dot-1" cx="960" cy="260" r="8" fill="#ed821b" stroke="none"></circle><circle class="rhine-orbit-dot dot-2" cx="960" cy="820" r="8" fill="#ed821b" stroke="none"></circle><circle class="rhine-scan-core" cx="960" cy="540" r="6" fill="#080a08" stroke="none"></circle></g></svg><span class="rhine-scan-label">PERMISSION AUTHORIZED</span>', 2)
          ])], 10, lp),
          n("div", cp, g(w.value), 1),
          b[11] || (b[11] = n("div", { class: "rhine-powered" }, [
            Be("POWERED BY "),
            n("b", null, "RHINE LAB"),
            n("i")
          ], -1))
        ]),
        n("div", {
          class: ne(["rhine-white", { flash: s.value }]),
          "aria-hidden": "true"
        }, null, 2)
      ])
    ], 4));
  }
}), up = /* @__PURE__ */ se({
  __name: "ProfileMenu",
  setup(e) {
    function t(o) {
      eo.trigger(o);
    }
    return (o, i) => (p(), v(Q, null, [
      n("button", {
        type: "button",
        "data-action": "messages",
        onClick: i[0] || (i[0] = z((s) => t("messages"), ["stop"]))
      }, g(r(m)("profile.menu.notifications")), 1),
      n("button", {
        type: "button",
        "data-action": "tabs",
        onClick: i[1] || (i[1] = z((s) => t("tabs"), ["stop"]))
      }, g(r(m)("profile.menu.tabs")), 1),
      n("button", {
        type: "button",
        "data-action": "refresh",
        onClick: i[2] || (i[2] = z((s) => t("refresh"), ["stop"]))
      }, g(r(m)("profile.menu.refreshBili")), 1),
      n("button", {
        type: "button",
        "data-action": "switch",
        onClick: i[3] || (i[3] = z((s) => t("switch"), ["stop"]))
      }, g(r(m)("profile.menu.switchUser")), 1),
      n("button", {
        type: "button",
        "data-action": "web",
        onClick: i[4] || (i[4] = z((s) => t("web"), ["stop"]))
      }, g(r(m)("profile.menu.biliCenter")), 1)
    ], 64));
  }
}), pp = /* @__PURE__ */ se({
  __name: "WorkspaceLaunchers",
  setup(e) {
    function t(o) {
      xi.openWorkspace(o, !0);
    }
    return (o, i) => (p(), v(Q, null, [
      n("button", {
        id: "ai-top-open",
        type: "button",
        onClick: i[0] || (i[0] = (s) => t("ai"))
      }, "AI 助手"),
      n("button", {
        id: "todoist-top-open",
        type: "button",
        onClick: i[1] || (i[1] = (s) => t("todoist"))
      }, "Todoist"),
      n("button", {
        id: "stickers-top-open",
        type: "button",
        onClick: i[2] || (i[2] = (s) => t("stickers"))
      }, "表情包"),
      n("button", {
        id: "calcom-top-open",
        type: "button",
        onClick: i[3] || (i[3] = (s) => t("calcom"))
      }, "预约"),
      n("button", {
        id: "wallpaper-top-open",
        type: "button",
        onClick: i[4] || (i[4] = (s) => t("wallpaper"))
      }, "壁纸库"),
      hr(o.$slots, "default")
    ], 64));
  }
}), hp = {
  key: 0,
  "aria-label": "AI 分析任务"
}, mp = { role: "status" }, fp = ["disabled"], gp = ["disabled"], wp = /* @__PURE__ */ se({
  __name: "GitHubStatus",
  setup(e) {
    return (t, o) => r(je).message || r(je).busy ? (p(), v("section", hp, [
      n("p", mp, g(r(je).repo ? `原任务仓库：${r(je).repo}。 ` : "") + g(r(je).message), 1),
      r(je).busy ? (p(), v("button", {
        key: 0,
        type: "button",
        onClick: o[0] || (o[0] = (i) => r(Ge).stopAiAnalysis())
      }, "停止后续分析 / 中断等待")) : P("", !0),
      r(je).uncertain ? (p(), v(Q, { key: 1 }, [
        o[5] || (o[5] = n("p", null, "AI 结果未确认，已阻止本页再次提交。请到供应商核对请求和计费；本页记录在整页关闭或重载后会丢失。", -1)),
        r(je).unlockConfirmation ? (p(), v(Q, { key: 1 }, [
          o[4] || (o[4] = n("p", null, "扩展不能验证供应商任务；确认只解除本页限制，不代表成功，也不会重发请求。", -1)),
          n("button", {
            type: "button",
            disabled: r(je).busy,
            onClick: o[2] || (o[2] = (i) => r(Ge).acknowledgeAiChecked())
          }, "确认解除本页限制", 8, gp),
          n("button", {
            type: "button",
            onClick: o[3] || (o[3] = (i) => r(je).unlockConfirmation = !1)
          }, "保持限制")
        ], 64)) : (p(), v("button", {
          key: 0,
          type: "button",
          disabled: r(je).busy,
          onClick: o[1] || (o[1] = (i) => r(je).unlockConfirmation = !0)
        }, "我已核对供应商记录", 8, fp))
      ], 64)) : P("", !0)
    ])) : P("", !0);
  }
}), U = ue({ repo: "", text: "", baseline: "", busy: !1, message: "", storedValue: null });
function rn(e, t = !1) {
  if (!e || U.busy) return;
  if (U.repo && U.text !== U.baseline) {
    U.message = "请先保存或明确取消当前草稿，再编辑或清除其它备注。";
    return;
  }
  const o = Ge.remarks[e]?.userRemark, i = typeof o == "string" ? o : "";
  Object.assign(U, {
    repo: e,
    baseline: i,
    text: t ? "" : i,
    storedValue: null,
    message: t ? "清除已准备；点击保存才会清除手写备注，AI 简介不变。" : "仅点击保存或 Enter 才写入；草稿只保留在本页内存。"
  });
}
function ci() {
  U.busy || Object.assign(U, { repo: "", text: "", baseline: "", storedValue: null, message: "" });
}
async function di() {
  if (U.busy || !U.repo) return;
  const { repo: e, text: t, baseline: o } = U;
  U.busy = !0;
  try {
    await Ge.updateRepoRemark(e, { userRemark: t.trim() }, o), Object.assign(U, { repo: "", text: "", baseline: "", storedValue: null, message: `${e} 的备注已保存并回读核对。` });
  } catch (i) {
    U.message = i instanceof Error ? i.message : "保存未确认，草稿保留，请先读取已保存值核对。";
  } finally {
    U.busy = !1;
  }
}
async function sn() {
  if (U.busy || !U.repo) return;
  const e = U.repo;
  U.busy = !0;
  try {
    const o = (await Ge.reloadRepoRemarks())[e]?.userRemark;
    if (o !== void 0 && typeof o != "string") throw new Error("保存值格式异常，未变更草稿或覆盖基准。");
    U.storedValue = o ?? "", U.baseline = o ?? "", U.message = "已读取保存值，草稿没有替换。请对比下方保存值；再次点击保存将以草稿替换它。";
  } catch (t) {
    U.message = t instanceof Error ? t.message : "读取失败，草稿保留。";
  } finally {
    U.busy = !1;
  }
}
const vp = ["disabled"], yp = ["disabled"], bp = ["disabled"], kp = ["disabled"], _p = {
  key: 0,
  style: { width: "100%", "white-space": "pre-wrap", "overflow-wrap": "anywhere" }
}, an = /* @__PURE__ */ se({
  __name: "GitHubRemarkEditor",
  props: {
    active: { type: Boolean }
  },
  setup(e) {
    const t = e, o = j(null);
    function i(s) {
      if (!(pn(s) || !t.active)) {
        if (s.key === "Escape") {
          s.preventDefault(), s.stopPropagation(), ci();
          return;
        }
        un(s, di);
      }
    }
    return Fe(() => {
      ct(() => {
        t.active && !U.busy && o.value?.focus();
      });
    }), (s, l) => (p(), v("div", {
      class: "gh-inline-remark-box",
      style: { "flex-wrap": "wrap", "max-width": "100%" },
      onClick: l[4] || (l[4] = z(() => {
      }, ["stop"]))
    }, [
      Do(n("input", {
        ref_key: "input",
        ref: o,
        "onUpdate:modelValue": l[0] || (l[0] = (c) => r(U).text = c),
        class: "gh-inline-remark-input",
        type: "text",
        maxlength: "100",
        "aria-label": "手写仓库备注",
        placeholder: "备注说明…",
        disabled: r(U).busy || !e.active,
        onKeydown: i
      }, null, 40, vp), [
        [ki, r(U).text]
      ]),
      n("button", {
        type: "button",
        class: "gh-inline-remark-btn save",
        title: "保存备注",
        disabled: r(U).busy || !e.active,
        onClick: l[1] || (l[1] = //@ts-ignore
        (...c) => r(di) && r(di)(...c))
      }, "✓", 8, yp),
      n("button", {
        type: "button",
        class: "gh-inline-remark-btn cancel",
        title: "取消草稿",
        disabled: r(U).busy || !e.active,
        onClick: l[2] || (l[2] = //@ts-ignore
        (...c) => r(ci) && r(ci)(...c))
      }, "✕", 8, bp),
      n("button", {
        type: "button",
        disabled: r(U).busy || !e.active,
        onClick: l[3] || (l[3] = //@ts-ignore
        (...c) => r(sn) && r(sn)(...c))
      }, "读取已保存值", 8, kp),
      r(U).storedValue !== null ? (p(), v("p", _p, "已保存值：" + g(r(U).storedValue || "（空）"), 1)) : P("", !0)
    ]));
  }
}), Cp = {
  key: 0,
  role: "status"
}, xp = {
  key: 1,
  "aria-label": "未显示仓库的备注草稿"
}, Sp = {
  key: 2,
  class: "gh-search-options",
  style: { margin: "0 0 10px" }
}, Tp = { style: { "font-size": "12px", color: "var(--dim)" } }, $p = {
  key: 3,
  class: "gh-repos-loading"
}, Lp = {
  key: 4,
  class: "muted small",
  style: { "text-align": "center", padding: "40px 0", "font-size": "13px" }
}, Ip = ["data-repo-name", "onClick", "onContextmenu", "onDragstart"], Mp = ["onClick"], Ep = { class: "gh-card-head" }, Ap = ["checked", "onChange"], Wp = ["src"], Pp = ["href", "title"], Dp = { class: "owner" }, Bp = { class: "gh-card-body" }, Rp = { class: "gh-card-badges" }, Np = ["title", "onClick"], Op = ["onClick"], Fp = ["title", "onClick"], Hp = { class: "gh-badge-remark-text" }, jp = {
  key: 0,
  class: "desc gh-desc-analyzing",
  title: "正在使用 AI 分析仓库…"
}, zp = {
  key: 1,
  class: "desc gh-desc-ai",
  title: "AI 中文简介（点击可直接修改，右键可重新分析）"
}, Vp = ["title"], Kp = {
  key: 3,
  class: "desc dim"
}, Up = { class: "meta" }, Gp = { class: "gh-stars" }, qp = {
  key: 0,
  class: "gh-lang"
}, Yp = {
  key: 1,
  class: "gh-updated"
}, Xp = {
  key: 6,
  class: "gh-pager"
}, Jp = ["disabled"], Qp = { class: "gh-page-info" }, Zp = ["disabled"], eh = ["onClick"], th = /* @__PURE__ */ se({
  __name: "GitHubRepositories",
  props: {
    active: { type: Boolean, default: !0 }
  },
  setup(e) {
    const t = e, o = Y(() => !!U.repo && !ge.cards.some((L) => L.fullName === U.repo)), i = ue({
      visible: !1,
      x: 0,
      y: 0,
      fullName: "",
      folders: [],
      hasRemark: !1,
      url: ""
    }), s = j(null), l = j(!1);
    function c(L, x) {
      const b = L.target;
      if (b instanceof Element) {
        if (ge.batchMode) {
          if (b.closest(".fo-card-more,.gh-badge-folder,.gh-badge-remark,.gh-inline-remark-box")) return;
          L.preventDefault(), L.stopPropagation(), ut.toggleSelection(x.fullName);
          return;
        }
        b.closest("a,button,.gh-badge-folder,.gh-badge-remark,.fo-card-more,.gh-card-hole,.gh-card-checkbox,.gh-inline-remark-box") || (L.preventDefault(), L.stopPropagation(), os.open(x.fullName, void 0, x));
      }
    }
    function u(L, x) {
      if (!t.active) return;
      L.preventDefault(), L.stopPropagation();
      const b = 12, H = 160, ke = 280, D = Math.min(window.innerWidth - H - b, Math.max(b, L.clientX)), A = Math.min(window.innerHeight - ke - b, Math.max(b, L.clientY));
      i.x = D, i.y = A, i.fullName = x.fullName, i.folders = [...x.folders || (x.folder ? [x.folder] : [])], i.hasRemark = !!x.customRemark, i.url = x.url, i.visible = !0, s.value = null, l.value = D > window.innerWidth - 380;
    }
    function a(L, x) {
      u(x, L), s.value = "folder";
    }
    function y() {
      i.visible = !1, s.value = null;
    }
    function I(L) {
      i.folders.includes(L) ? i.folders = i.folders.filter((x) => x !== L) : i.folders.push(L), Ge.toggleRepoList(i.fullName, L);
    }
    function S() {
      i.folders = [], Ge.clearRepoLists(i.fullName), y();
    }
    function d(L) {
      if (!t.active) return;
      const x = typeof L == "string" ? L : L?.fullName || i.fullName;
      y(), rn(x);
    }
    function C() {
      if (!t.active) return;
      const L = i.fullName;
      y(), rn(L, !0);
    }
    async function w() {
      const L = i.url;
      if (y(), L && t.active)
        try {
          await navigator.clipboard.writeText(L);
        } catch {
        }
    }
    function h() {
      const L = Ge.findRepository(i.fullName);
      y(), L && Kr.open({
        fullName: L.full_name,
        description: L.description || "",
        stars: L.stargazers_count,
        language: L.language || void 0,
        updated: L.updated_at
      });
    }
    function f() {
      i.url && window.open(i.url, "_blank", "noreferrer"), y();
    }
    async function k() {
      const L = Ge.findRepository(i.fullName);
      if (!L) {
        y();
        return;
      }
      y(), await Ge.confirmUnstarRepository(L);
    }
    function E(L) {
      const x = L.target;
      x?.closest(".gh-repo-context-menu") || x?.closest(".gh-inline-remark-box") || y();
    }
    function _(L) {
      L.key === "Escape" && i.visible && y();
    }
    et(() => t.active, (L) => {
      window.removeEventListener("pointerdown", E), window.removeEventListener("keydown", _), y(), L && (window.addEventListener("pointerdown", E), window.addEventListener("keydown", _));
    }, { immediate: !0 }), mt(() => {
      window.removeEventListener("pointerdown", E), window.removeEventListener("keydown", _);
    });
    function R(L, x) {
      const b = L.target;
      if (b instanceof Element && b.closest("button,a,input,textarea,select,[contenteditable='true']")) {
        L.preventDefault();
        return;
      }
      ut.startDrag(x, L);
    }
    const B = Y(() => {
      if (ge.cards.length > 0) return !1;
      const L = wr.actionText || "";
      return !!(L.includes("正在读取") || L.includes("正在加载") || L.includes("正在统计") || L.includes("正在同步"));
    });
    return (L, x) => (p(), v(Q, null, [
      r(U).message ? (p(), v("p", Cp, g(r(U).repo ? `${r(U).repo}：` : "") + g(r(U).message), 1)) : P("", !0),
      o.value ? (p(), v("section", xp, [
        n("p", null, "备注草稿：" + g(r(U).repo) + "（仓库不在当前列表中，草稿仍保留）", 1),
        G(an, {
          active: t.active
        }, null, 8, ["active"])
      ])) : P("", !0),
      r(ge).searchMessage ? (p(), v("div", Sp, [
        n("span", Tp, g(r(ge).searchMessage), 1),
        n("button", {
          type: "button",
          class: "gh-tab",
          style: { padding: "2px 8px", "font-size": "11px", "margin-left": "8px" },
          onClick: x[0] || (x[0] = (b) => r(ut).resetSearch())
        }, "清空搜索")
      ])) : P("", !0),
      B.value ? (p(), v("div", $p, [...x[16] || (x[16] = [
        n("div", {
          class: "gh-spinner",
          "aria-hidden": "true"
        }, null, -1),
        n("span", { class: "gh-loading-label" }, "正在读取 GitHub 仓库列表中…", -1)
      ])])) : r(ge).emptyMessage ? (p(), v("p", Lp, g(r(ge).emptyMessage), 1)) : P("", !0),
      r(ge).cards.length ? (p(), v("div", {
        key: 5,
        class: ne(["repos gh-grid", { "gh-batch-active": r(ge).batchMode }])
      }, [
        (p(!0), v(Q, null, Ce(r(ge).cards, (b) => (p(), v("article", {
          key: b.fullName,
          class: ne(["repo gh-card", { selected: b.selected }]),
          "data-repo-name": b.fullName,
          draggable: "true",
          onClick: (H) => c(H, b),
          onContextmenu: (H) => u(H, b),
          onDragstart: (H) => R(H, b.fullName)
        }, [
          n("button", {
            class: "fo-card-more",
            type: "button",
            "aria-label": "更多操作",
            title: "更多操作",
            onClick: z((H) => u(H, b), ["stop"])
          }, "⋮", 8, Mp),
          n("div", Ep, [
            n("label", {
              class: "gh-card-hole",
              title: "点击勾选此仓库",
              onClick: x[1] || (x[1] = z(() => {
              }, ["stop"]))
            }, [
              n("input", {
                class: "gh-card-checkbox",
                type: "checkbox",
                checked: b.selected,
                onChange: (H) => r(ut).setSelection(b.fullName, H.target.checked)
              }, null, 40, Ap),
              x[17] || (x[17] = n("span", { class: "gh-hole-inner" }, null, -1))
            ]),
            n("img", {
              class: "gh-owner-avatar",
              src: b.avatarUrl || "assets/github-star.svg",
              alt: "",
              loading: "lazy",
              referrerpolicy: "no-referrer",
              onError: x[2] || (x[2] = (H) => H.target.src = "assets/github-star.svg")
            }, null, 40, Wp),
            n("a", {
              href: b.url,
              target: "_blank",
              rel: "noreferrer",
              class: "name",
              title: b.fullName
            }, [
              n("span", Dp, g(b.owner) + "/", 1),
              Be(g(b.name), 1)
            ], 8, Pp)
          ]),
          n("div", Bp, [
            n("div", Rp, [
              b.folders && b.folders.length ? (p(!0), v(Q, { key: 0 }, Ce(b.folders, (H) => (p(), v("span", {
                key: H,
                class: "gh-badge-folder",
                title: `本地分组：${H}（点击管理所属列表）`,
                onClick: z((ke) => a(b, ke), ["stop"])
              }, " 📁 " + g(H), 9, Np))), 128)) : (p(), v("span", {
                key: 1,
                class: "gh-badge-folder uncat",
                title: "未分类（点击加入 本地分组）",
                onClick: z((H) => a(b, H), ["stop"])
              }, " ＋ 未分类 ", 8, Op)),
              r(U).repo === b.fullName ? (p(), ie(an, {
                key: 2,
                active: t.active
              }, null, 8, ["active"])) : b.customRemark ? (p(), v("span", {
                key: 3,
                class: "gh-badge-remark",
                title: `备注：${b.customRemark}（点击就地修改）`,
                onClick: z((H) => d(b), ["stop"])
              }, [
                x[18] || (x[18] = n("span", { class: "gh-badge-remark-icon" }, "💬", -1)),
                n("span", Hp, g(b.customRemark), 1)
              ], 8, Fp)) : P("", !0)
            ]),
            b.descriptionKind === "analyzing" ? (p(), v("p", jp, [...x[19] || (x[19] = [
              n("span", { class: "gh-ai-sparkle" }, "✨", -1),
              Be(" 正在使用 AI 分析仓库并提炼中文介绍…", -1)
            ])])) : b.descriptionKind === "ai" ? (p(), v("p", zp, [
              x[20] || (x[20] = n("span", { class: "gh-ai-tag-flag" }, "🤖", -1)),
              Be(g(b.description), 1)
            ])) : b.descriptionKind === "plain" ? (p(), v("p", {
              key: 2,
              class: "desc",
              title: b.description
            }, g(b.description), 9, Vp)) : (p(), v("p", Kp, "暂无描述"))
          ]),
          n("div", Up, [
            n("span", Gp, "★ " + g(b.stars), 1),
            b.language ? (p(), v("span", qp, g(b.language), 1)) : P("", !0),
            b.updated ? (p(), v("span", Yp, "更新 " + g(b.updated), 1)) : P("", !0)
          ])
        ], 42, Ip))), 128))
      ], 2)) : P("", !0),
      r(ge).totalPages > 1 ? (p(), v("div", Xp, [
        n("button", {
          class: "gh-page-btn",
          type: "button",
          disabled: r(ge).page <= 1,
          onClick: x[3] || (x[3] = (b) => r(ut).changePage(r(ge).page - 1))
        }, "‹ 上一页", 8, Jp),
        n("span", Qp, g(r(ge).page) + " / " + g(r(ge).totalPages) + " · 共 " + g(r(ge).totalItems) + " 个" + g(r(ge).serverPaged ? ` · 已加载 ${r(ge).loadedItems}` : ""), 1),
        n("button", {
          class: "gh-page-btn",
          type: "button",
          disabled: r(ge).page >= r(ge).totalPages,
          onClick: x[4] || (x[4] = (b) => r(ut).changePage(r(ge).page + 1))
        }, "下一页 ›", 8, Zp)
      ])) : P("", !0),
      (p(), ie(ht, { to: "body" }, [
        t.active && i.visible ? (p(), v("div", {
          key: 0,
          class: "fo-cover-context-menu gh-repo-context-menu",
          style: ye({ left: `${i.x}px`, top: `${i.y}px` }),
          onClick: x[14] || (x[14] = z(() => {
          }, ["stop"])),
          onContextmenu: x[15] || (x[15] = z(() => {
          }, ["prevent"]))
        }, [
          n("div", {
            class: ne(["gh-menu-has-sub", { "is-active": s.value === "folder" }]),
            onMouseenter: x[6] || (x[6] = (b) => s.value = "folder")
          }, [
            x[21] || (x[21] = n("button", {
              class: "fo-cover-menu-item with-sub-arrow",
              type: "button"
            }, [
              n("span", null, "📁 所属 本地分组"),
              n("span", { class: "sub-arrow" }, "›")
            ], -1)),
            n("div", {
              class: ne(["gh-sub-flyout", { "flyout-left": l.value }]),
              onClick: x[5] || (x[5] = z(() => {
              }, ["stop"]))
            }, [
              n("button", {
                class: ne(["fo-cover-menu-item", { primary: i.folders.length === 0 }]),
                type: "button",
                onClick: S
              }, g(i.folders.length === 0 ? "✓ " : "  ") + "＋ 设为未分类（清空列表） ", 3),
              (p(!0), v(Q, null, Ce(r(Ge).cats, (b) => (p(), v("button", {
                key: b,
                class: ne(["fo-cover-menu-item", { primary: i.folders.includes(b) }]),
                type: "button",
                onClick: (H) => I(b)
              }, g(i.folders.includes(b) ? "✓ " : "  ") + "📁 " + g(b), 11, eh))), 128))
            ], 2)
          ], 34),
          n("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: x[7] || (x[7] = (b) => s.value = null),
            onClick: x[8] || (x[8] = (b) => d())
          }, " ✏️ 编辑备注… ", 32),
          n("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: x[9] || (x[9] = (b) => s.value = null),
            onClick: h
          }, " 创建任务 ", 32),
          i.hasRemark ? (p(), v("button", {
            key: 0,
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: x[10] || (x[10] = (b) => s.value = null),
            onClick: C
          }, " 🗑️ 清除备注 ", 32)) : P("", !0),
          n("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: x[11] || (x[11] = (b) => s.value = null),
            onClick: w
          }, " 📋 复制仓库链接 ", 32),
          n("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: x[12] || (x[12] = (b) => s.value = null),
            onClick: f
          }, " ↗ 在 GitHub 打开 ", 32),
          n("button", {
            class: "fo-cover-menu-item danger",
            type: "button",
            onMouseenter: x[13] || (x[13] = (b) => s.value = null),
            onClick: k
          }, " ⭐ 取消 Star ", 32)
        ], 36)) : P("", !0)
      ]))
    ], 64));
  }
}), oh = /* @__PURE__ */ We(th, [["__scopeId", "data-v-779e37c6"]]), ih = { class: "gh-batch-bar-left" }, nh = { class: "gh-batch-count-tip" }, rh = { id: "gh-batch-selected-count" }, sh = {
  key: 0,
  "aria-label": "批量归属列表确认"
}, ah = ["disabled"], lh = ["disabled"], ch = { class: "gh-batch-bar-right" }, dh = ["disabled"], uh = ["disabled"], ph = ["disabled"], hh = /* @__PURE__ */ se({
  __name: "GitHubBatchBar",
  props: {
    active: { type: Boolean, default: !0 }
  },
  setup(e) {
    const t = e, o = Rt(), i = j(null), s = Y(() => {
      const u = [
        { value: "", label: "未分类（清空所选仓库的所有列表所属）", icon: "🌐" }
      ];
      return vr.folders.filter((a) => a.kind === "custom").forEach((a) => {
        u.push({ value: a.title, label: a.title, icon: "📁" });
      }), u;
    });
    function l() {
      t.active && (o.value = Ge.prepareBatchMove(), i.value = null);
    }
    async function c() {
      const u = o.value, a = i.value;
      if (!t.active || !u || a === null || jt.busy) return;
      await u.submit(a) && o.value === u && (o.value = void 0);
    }
    return et(() => t.active && $t.active, (u) => {
      u || (o.value = void 0);
    }), (u, a) => (p(), v(Q, null, [
      n("div", ih, [
        n("button", {
          type: "button",
          class: "gh-batch-action-btn",
          id: "gh-batch-select-all-btn",
          onClick: a[0] || (a[0] = (y) => r(Yt).toggleSelectAll())
        }, g(r($t).allSelected ? "取消全选" : "全选"), 1),
        n("span", nh, [
          a[5] || (a[5] = Be("已选择 ", -1)),
          n("b", rh, g(r($t).selectedCount), 1),
          a[6] || (a[6] = Be(" 项", -1))
        ])
      ]),
      o.value ? (p(), v("section", sh, [
        n("p", null, "仅操作打开选择器时的 " + g(o.value.names.length) + " 个仓库；后来勾选的仓库不加入。", 1),
        n("details", null, [
          a[7] || (a[7] = n("summary", null, "查看本次仓库清单", -1)),
          n("ul", null, [
            (p(!0), v(Q, null, Ce(o.value.names, (y) => (p(), v("li", { key: y }, g(y), 1))), 128))
          ])
        ]),
        G(_n, {
          "model-value": i.value ?? "",
          options: s.value,
          disabled: r(jt).busy,
          placeholder: "请选择目标列表",
          size: "sm",
          style: { "max-width": "260px" },
          "onUpdate:modelValue": a[1] || (a[1] = (y) => i.value = String(y))
        }, null, 8, ["model-value", "options", "disabled"]),
        n("button", {
          type: "button",
          disabled: !t.active || r(jt).busy || i.value === null,
          onClick: c
        }, "确认加入列表", 8, ah),
        n("button", {
          type: "button",
          disabled: r(jt).busy,
          onClick: a[2] || (a[2] = (y) => o.value = void 0)
        }, "取消", 8, lh)
      ])) : P("", !0),
      n("div", ch, [
        n("button", {
          type: "button",
          class: "gh-batch-action-btn",
          id: "gh-batch-move-btn",
          disabled: !t.active || r(jt).busy || r($t).selectedCount === 0,
          title: "固定当前选择，批量加入所选本地分组",
          onClick: l
        }, " 📁 归入本地分组 ", 8, dh),
        n("button", {
          type: "button",
          class: "gh-batch-action-btn",
          id: "gh-batch-ai-btn",
          disabled: r($t).selectedCount === 0,
          title: "批量使用 AI 生成中文介绍",
          onClick: a[3] || (a[3] = (y) => r(Yt).analyzeAi())
        }, " ✨ 批量 AI 分析 ", 8, uh),
        n("button", {
          type: "button",
          class: "gh-batch-action-btn danger",
          id: "gh-batch-unstar-btn",
          disabled: r($t).selectedCount === 0,
          title: "从 GitHub 批量取消 Star 收藏",
          onClick: a[4] || (a[4] = (y) => r(Yt).unstar())
        }, " 🗑 取消收藏 ", 8, ph)
      ])
    ], 64));
  }
}), mh = J(() => import("./GitHubWorkspaceCard-BAaPVCLh.js")), fh = J(() => import("./TabManagerPanel-DDCPWDhm.js")), gh = J(() => import("./BookmarkNoteMenu-BQvIAxR7.js")), wh = J(() => import("./BookmarkPanel-DWPsgpCm.js")), vh = J(() => import("./SettingsDialog-DK0kZ7Fp.js")), yh = J(() => import("./SettingsView-9e3Eutpo.js").then((e) => e.S)), bh = J(() => import("./ClockSettingsMenu-C3jeqhmP.js")), kh = J(() => import("./BiliTheaterDialog-CDlwhkML.js")), _h = J(() => import("./BiliMiniPlayer-1igGmyn6.js")), Ch = J(() => import("./BiliMessagePanel-DBCU9dwp.js")), xh = J(() => import("./BilibiliWorkspace-CgO1SyCM.js")), Sh = J(() => import("./AihotFeed-C6SnwaN7.js")), Th = J(() => import("./GitHubTrending-DfpJsNaW.js")), $h = J(() => import("./AihotViewer-CVKcIvNK.js")), Lh = J(() => import("./NavWheelOverlay-mnd5TW5a.js")), Ih = J(() => import("./StandaloneHost-BOmTvzLv.js"));
function Z(e, t, o, i) {
  t.spaOwned && document.getElementById("vue-spa-root") || t.id !== "github-workspace" && t.id.startsWith("github-") && document.getElementById("vue-github-workspace-root") || e.register({
    id: t.id,
    title: t.title,
    order: t.order,
    eager: !0,
    roots: [t.root],
    capabilities: t.capabilities,
    mount: ({ getRoot: s }) => {
      const l = s(t.root);
      if (!l) return;
      if (document.getElementById("vue-spa-root") && t.id !== "spa-app")
        return i?.setMounted?.(!0), () => {
          i?.setMounted?.(!1);
        };
      const c = l.innerHTML, u = bi(o);
      u.config.errorHandler = (a, y, I) => {
        console.error(`LogicWeaver Vue feature failed: ${t.id} (${I})`, a), l.dataset.vueError = "1";
      };
      try {
        u.mount(l), i?.setMounted?.(!0);
      } catch (a) {
        throw i?.setMounted?.(!1), l.innerHTML = c, a;
      }
      return () => {
        i?.setMounted?.(!1), u.unmount();
      };
    }
  });
}
function Mh(e) {
  e.register({
    id: "intro",
    title: "启动动画",
    order: 10,
    eager: !0,
    roots: ["endfield-loader"],
    capabilities: ["ui:intro", "boot:progress"],
    mount: () => {
      const t = document.getElementById("endfield-loader");
      if (!it.enabled) {
        t?.remove(), document.body.classList.remove("is-starting");
        return;
      }
      if (!t) return;
      const o = bi(dp);
      let i = !1;
      const s = () => {
        e.stop("intro");
      };
      window.addEventListener("logicweaver:intro-complete", s, { once: !0 }), o.mount(t);
      const l = window.setTimeout(() => {
        it.finish("基础界面已就绪，在线服务继续后台加载", !0), window.setTimeout(() => {
          i || (s(), t?.remove(), document.body.classList.remove("is-starting"));
        }, 600);
      }, 8e3);
      return () => {
        i || (i = !0, clearTimeout(l), window.removeEventListener("logicweaver:intro-complete", s), o.unmount(), t.remove(), document.body.classList.remove("is-starting"));
      };
    }
  }), Z(e, { id: "spa-app", title: "纯血 SPA 单根调度器", order: 15, root: "vue-spa-root", capabilities: ["ui:spa-root", "workspace:keepalive"] }, tp), document.getElementById("vue-spa-root") || Z(e, { id: "bili-companions", title: "b站伴随窗口", order: 19, root: "vue-bili-companions-root", capabilities: ["ui:dock-companion"] }, Ih), Z(e, { id: "notifications", title: "通知中心", order: 20, root: "vue-notification-root", capabilities: ["ui:toast", "notification:dedupe"] }, qn), Z(e, { id: "profile-menu", title: "头像右键菜单", order: 21, root: "bili-profile-menu", capabilities: ["ui:profile-menu", "profile:actions"] }, up, eo), Z(e, { id: "workspace-launchers", title: "常用工作区启动项", order: 22, root: "workspace-launchers", capabilities: ["ui:workspace-launchers", "workspace:launch"] }, pp, xi), Z(e, { id: "mac-dock", title: "底部快捷应用 Dock 栏", order: 23, root: "mac-dock", capabilities: ["ui:mac-dock", "dock:navigate"] }, Gn, lt), Z(e, { id: "hero-clock", title: "首屏中央时钟", order: 26, root: "hero-clock", capabilities: ["ui:hero-clock", "clock:read"] }, Rn), Z(e, { id: "search-box", title: "首屏搜索框", order: 27, root: "search", capabilities: ["ui:search-box", "search:actions"] }, dn), Z(e, { id: "home-music", title: "首屏音乐播放器", order: 28, root: "task-thread-home", capabilities: ["ui:home-music", "music:playback"] }, Nn, Qe), Z(e, { id: "launcher-groups", title: "首页书签看板", order: 29, root: "launcher-groups", capabilities: ["ui:launcher-groups", "launcher:navigate"] }, Un), Z(e, { id: "weather-widget", title: "首屏天气小部件", order: 39, root: "weather-body", capabilities: ["ui:weather-widget", "weather:read"] }, Bn), Z(e, { id: "github-workspace", title: "GitHub 独立页 Vue 工作台", order: 49, root: "vue-github-workspace-root", capabilities: ["ui:github-workspace"] }, mh), Z(e, { id: "github-status", title: "GitHub 同步状态", order: 50, root: "vue-github-status-root", capabilities: ["ui:github-status", "github:sync-read"] }, wp, fn), Z(e, { id: "github-folders", title: "GitHub 文件夹导航", order: 55, root: "gh-folder-list", capabilities: ["ui:github-folders", "github:categorize-drop"] }, Ur, gn), Z(e, { id: "github-hero", title: "GitHub 分类摘要", order: 56, root: "gh-hero", capabilities: ["ui:github-summary", "github:actions"] }, Gr, wn), Z(e, { id: "github-repositories", title: "GitHub 仓库列表", order: 57, root: "vue-github-repositories-root", capabilities: ["ui:github-repositories", "github:repository-actions", "github:paging"] }, oh, ut), Z(e, { id: "github-batch-bar", title: "GitHub Star 批量操作工具栏", order: 58, root: "gh-batch-bar", capabilities: ["ui:github-batch-bar", "github:batch-actions"] }, hh, Yt), Z(e, { id: "tab-manager", spaOwned: !0, title: "独立标签页管理", order: 71, root: "vue-tab-manager-root", capabilities: ["ui:tab-manager", "tabs:explicit"] }, fh, Ln), Z(e, { id: "bookmark-menu", title: "书签上下文操作与备注菜单", order: 72, root: "vue-bookmark-menu-root", capabilities: ["ui:bookmark-menu", "bookmark:edit"] }, gh, yi), Z(e, { id: "bookmark-panel", title: "浏览器书签侧边滑动视窗", order: 77, root: "vue-bookmark-panel-root", capabilities: ["ui:bookmark-panel", "bookmarks:panel"] }, wh, Po), Z(e, { id: "bookmark-folder-strip", spaOwned: !0, title: "顶栏书签快捷文件夹横条", order: 78, root: "vue-bookmark-folder-strip-root", capabilities: ["ui:bookmark-folder-strip", "bookmarks:strip"] }, null, cn), Z(e, { id: "settings-page", title: "独立设置页 Vue 工作台", order: 79, root: "vue-options-root", capabilities: ["ui:settings-page"] }, yh), Z(e, { id: "settings-dialog", title: "全局设置中心视窗", order: 80, root: "vue-settings-dialog-root", capabilities: ["ui:settings-dialog", "settings:manage"] }, vh, St), Z(e, { id: "clock-settings-menu", spaOwned: !0, title: "中央时钟偏好配置菜单", order: 82, root: "vue-clock-settings-root", capabilities: ["ui:clock-settings", "clock:preference-edit"] }, bh, Ct), Z(e, { id: "bili-theater-dialog", title: "Bilibili 沉浸剧场与评论区弹窗", order: 85, root: "vue-bili-theater-root", capabilities: ["ui:bili-theater", "bili:playback"] }, kh, Xt), Z(e, { id: "bili-mini-player", title: "Bilibili 悬浮迷你播放器", order: 85, root: "vue-bili-mini-player-root", capabilities: ["ui:bili-mini-player", "bili:playback"] }, _h), Z(e, { id: "aihot-viewer", spaOwned: !0, title: "AI HOT 资讯文章阅读器", order: 88, root: "vue-aihot-viewer-root", capabilities: ["ui:aihot-viewer", "viewer:aihot"] }, $h, Ci), Z(e, { id: "nav-wheel", title: "辐射状快捷动作轮盘与悬浮球", order: 95, root: "vue-nav-wheel-root", capabilities: ["ui:nav-wheel", "nav:radial-menu"] }, Lh, ve), Z(e, { id: "bili-message-panel", spaOwned: !0, title: "Bilibili 消息与互动通知中心", order: 102, root: "vue-bili-message-panel-root", capabilities: ["ui:bili-message-panel", "bili:messages"] }, Ch, bt), Z(e, { id: "bili-favorites", spaOwned: !0, title: "b站插件 Vue 外壳", order: 110, root: "vue-bili-favorites-root", capabilities: ["ui:bili-favorites-shell", "bilibili:favorites"] }, xh, yn), Z(e, { id: "aihot-feed", spaOwned: !0, title: "AI HOT 资讯流全功能聚合看板", order: 112, root: "vue-aihot-root", capabilities: ["ui:aihot-feed", "aihot:aggregate"] }, Sh, bn), Z(e, { id: "github-trending", spaOwned: !0, title: "GitHub 趋势榜与热门流", order: 114, root: "vue-github-trending-root", capabilities: ["ui:github-trending", "github:trending"] }, Th, kn);
}
dr();
ur();
const No = cs(Bo);
Bs(Bo, No);
Rs(Bo);
Mh(No);
(async () => {
  document.getElementById("vue-bili-favorites-root") && !document.getElementById("vue-spa-root") && await import("./bilibili-channel.service-BtLRoYdZ.js"), await hs(), await No.startEager(), it.notifyBootReady(), setTimeout(() => {
    ln.loadBookmarks();
  }, 60);
})().catch((e) => console.error("[LogicWeaver] 页面启动失败", e));
window.addEventListener("pagehide", () => {
  No.stopAll();
}, { once: !0 });
export {
  Oi as C,
  su as D,
  dp as _,
  Ln as a,
  Fi as b,
  Ct as c,
  pm as d,
  Ae as e,
  ve as f,
  up as g,
  hm as h,
  on as i,
  Te as j,
  Dn as k,
  Bo as l,
  V as n,
  Co as t,
  me as w
};
