import { n as Zt, b as kn, a as wi, s as ds, m as dt, c as _n, f as ut, d as us, e as ps, p as ao, S as bi, g as ki, u as ms, h as Dt, i as ge, j as hs, k as fs, l as lo, o as gs, r as vs, q as ys } from "./drawer-store-eweG1eZa.js";
import { t as g, c as ot, o as _i, _ as Oe, i as xi, e as ws } from "./_plugin-vue_export-helper-5cqEDKY9.js";
/* empty css                */
import { c as xn, r as le, a as jt, w as Ke, d as re, o as Fe, b as mt, e as p, f as b, u as s, t as v, F as Q, g as i, h as Se, i as P, j as G, n as Ce, k as X, T as vt, l as Ne, m as Ro, v as Sn, p as te, q as z, s as q, x as st, y as Rt, z as Qt, A as oe, B as Kn, C as Mo, D as Lt, E as Ht, G as Z, H as De, I as Si, J as bs } from "./vendor-vue-B7rxKSVJ.js";
import { n as ue, a as co } from "./store-BmZP9wxr.js";
import { s as Uo, b as Un, a as ks } from "./history-contract-DZ4kPpbK.js";
import { h as tt, i as _s, a as ee } from "./store-DTPKS6uu.js";
import { t as xs, a as xo } from "./main-workspace-store-D2UdXRww.js";
import { W as Cn, b as Ss } from "./wallpaper.service-BzMdoOtj.js";
import { w as Be, s as Tn, P as Cs, i as Eo, D as Go, a as Gn, g as je, p as Ts, L as $s, b as bt, c as Is, d as Ls, e as Tt, l as Ci, f as Ms } from "./api-client-DteWo2O4.js";
import { b as $n, a as Ti, c as Es, d as As, s as Bs } from "./up-group-manager-store-D_1TegH2.js";
import { b as Ps } from "./bilibili.service-lHBSZER6.js";
import { biliMiniPlayerController as Ds, biliMiniPlayerState as Rs } from "./mini-player-store-Ol-TCNMm.js";
import { r as Os, a as Vt } from "./radio-player-pKkHKG7v.js";
import { biliMessagePanelController as Bt, biliMessagePanelState as Ws } from "./message-panel-store-Bhm1a6Th.js";
import { w as kt, h as Ns, r as hn } from "./storage-repo-CeKQXDMh.js";
import { a as $i, b as Fs } from "./aihot.service-C1zaOUWe.js";
import { fullscreenCardsController as eo } from "./fullscreen-cards.store-D4yONUlE.js";
import { g as Hs, L as Ao } from "./LauncherTileContent-DskQ-B-9.js";
import { k as zs, e as js } from "./core-utils-9NI7MY7O.js";
import { s as Vs } from "./runtime-protocol-C_r09aKr.js";
import { T as Ks, i as Us, a as Gs, b as qs, g as Ys, c as Xs, G as Js, d as Zs, e as Qs } from "./trending-store-BXkE4iEu.js";
import { a as Ii, b as er } from "./store-CY7uwDFZ.js";
import tr from "./LauncherBookGuideDialog-Dwt8HTEx.js";
import { d as rt } from "./resilient-async-component-Cv-d8LnW.js";
import { g as or, a as nr } from "./repo-detail-store-C-XNKt9l.js";
import { biliVideoTaskState as ir } from "./video-task-store-SJJihf-I.js";
import { i as sr } from "./image-viewer-store-BTZ0A_Zm.js";
import { a as rr } from "./app-dialog.store-BFa6OHtl.js";
import { g as Ge, a as Je, b as ve, c as Ct, d as ar, e as Et, f as So, h as Kt, i as lr, j as cr, k as dr, l as ur } from "./github.service-BBmbru2L.js";
const pr = /^[a-z][a-z0-9]*(?:[.:-][a-z0-9]+)*$/;
function mr() {
  const e = /* @__PURE__ */ new Map(), t = /* @__PURE__ */ new Map();
  function o(a) {
    if (!a || !pr.test(a.id)) throw new TypeError(`Invalid command id: ${a?.id || ""}`);
    if (!a.title?.trim() || !a.category?.trim() || typeof a.run != "function")
      throw new TypeError(`Command ${a.id} requires title, category and run()`);
    if (e.has(a.id)) throw new Error(`Command already registered: ${a.id}`);
    return e.set(a.id, Object.freeze({
      ...a,
      description: a.description || "",
      keywords: Object.freeze([...a.keywords || []]),
      concurrency: a.concurrency || "replace"
    })), () => {
      n(a.id), e.delete(a.id);
    };
  }
  function n(a) {
    const y = t.get(a);
    return y ? (y.abort(), t.delete(a), !0) : !1;
  }
  async function r(a, y, L = "api") {
    const C = e.get(a);
    if (!C) throw new Error(`Unknown command: ${a}`);
    if (C.enabled && !C.enabled()) return;
    const u = C.concurrency || "replace";
    if (t.has(a)) {
      if (u === "drop") return;
      u === "replace" && n(a);
    }
    const k = new AbortController();
    u !== "parallel" && t.set(a, k);
    try {
      return await C.run(y, { signal: k.signal, source: L });
    } finally {
      t.get(a) === k && t.delete(a);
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
  function d(a, y = 20) {
    const L = String(a || "").trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    if (!L.length) return c().slice(0, y);
    const C = [...e.values()].map((u) => {
      const k = l(u), w = k.title.toLocaleLowerCase(), m = `${k.id} ${w} ${k.category} ${k.description} ${k.keywords.join(" ")}`.toLocaleLowerCase();
      if (!L.every((T) => m.includes(T))) return null;
      let h = 0;
      for (const T of L)
        k.id === T ? h += 200 : k.id.startsWith(T) && (h += 120), w === T ? h += 160 : w.startsWith(T) ? h += 100 : w.includes(T) && (h += 60), k.keywords.some((E) => E.toLocaleLowerCase().startsWith(T)) && (h += 40);
      return { item: k, score: h };
    }).filter((u) => !!u);
    return C.sort((u, k) => k.score - u.score || u.item.title.localeCompare(k.item.title, "zh")), Object.freeze(C.slice(0, Math.max(1, y)).map((u) => u.item));
  }
  return Object.freeze({ register: o, execute: r, cancel: n, has: (a) => e.has(a), list: c, search: d });
}
const In = mr(), hr = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
function fr(e) {
  const t = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Map();
  function l(u) {
    if (!u || !hr.test(u.id)) throw new TypeError(`Invalid feature id: ${u?.id || ""}`);
    if (!u.title?.trim() || typeof u.mount != "function") throw new TypeError(`Feature ${u.id} requires title and mount()`);
    if (t.has(u.id)) throw new Error(`Feature already registered: ${u.id}`);
    return t.set(u.id, Object.freeze({
      ...u,
      order: Number(u.order) || 100,
      eager: u.eager === !0,
      roots: Object.freeze([...u.roots || []]),
      capabilities: Object.freeze([...u.capabilities || []])
    })), () => {
      a(u.id), r.delete(u.id), t.delete(u.id);
    };
  }
  function c(u) {
    return typeof u == "function" ? u : u && typeof u.unmount == "function" ? () => u.unmount() : () => {
    };
  }
  function d(u) {
    if (o.has(u)) return Promise.resolve(o.get(u)?.cleanup);
    if (n.has(u)) return n.get(u);
    const k = t.get(u);
    if (!k) return Promise.reject(new Error(`Unknown feature: ${u}`));
    r.delete(u);
    const w = new AbortController(), m = Object.freeze({
      signal: w.signal,
      commands: e,
      getRoot: (T) => document.getElementById(T)
    }), h = Promise.resolve().then(() => k.mount(m)).then((T) => (n.delete(u), o.set(u, { cleanup: T, controller: w }), T), (T) => {
      throw n.delete(u), r.set(u, T), w.abort(), T;
    });
    return n.set(u, h), h;
  }
  async function a(u) {
    const k = n.get(u);
    if (k)
      try {
        await k;
      } catch {
        return;
      }
    const w = o.get(u);
    w && (o.delete(u), w.controller.abort(), await c(w.cleanup)());
  }
  async function y() {
    const u = typeof document < "u" && !!(document.getElementById("vue-spa-root") || document.getElementById("logicweaver-spa-root")), k = [...t.values()].filter((h) => !(!h.eager || !u && h.roots && h.roots.length > 0 && !h.roots.some((E) => !!document.getElementById(E)))).sort((h, T) => (h.order || 100) - (T.order || 100)), m = (await Promise.allSettled(k.map((h) => d(h.id)))).flatMap((h, T) => h.status === "rejected" ? [{ id: k[T].id, reason: h.reason }] : []);
    m.length && console.warn("LogicWeaver Vue features failed to mount", m);
  }
  async function L() {
    const u = [...o.keys()].reverse();
    await Promise.allSettled(u.map(a));
  }
  function C() {
    return Object.freeze([...t.values()].map((u) => Object.freeze({
      id: u.id,
      title: u.title,
      order: u.order || 100,
      eager: u.eager === !0,
      roots: Object.freeze([...u.roots || []]),
      capabilities: Object.freeze([...u.capabilities || []]),
      status: n.has(u.id) ? "mounting" : o.has(u.id) ? "mounted" : r.has(u.id) ? "failed" : "registered",
      error: r.has(u.id) ? String(r.get(u.id)?.message || r.get(u.id) || "Feature mount failed") : ""
    })).sort((u, k) => u.order - k.order));
  }
  return Object.freeze({ register: l, start: d, startEager: y, stop: a, stopAll: L, has: (u) => t.has(u), list: C });
}
const gr = localStorage.getItem("startupAnimationStyle") || localStorage.getItem("logicweaverStartupStyle") || "endfield", qn = (() => {
  try {
    const e = localStorage.getItem("showStartupAnimation"), t = localStorage.getItem("logicweaverEndfieldLoader"), o = e ?? t;
    return o === "1" || o === "true";
  } catch {
    return !1;
  }
})(), U = le({
  enabled: qn,
  style: gr === "rhinelab" ? "rhinelab" : "endfield",
  renderedProgress: 4,
  targetProgress: 4,
  status: "CORE SHELL...",
  finished: !qn,
  exiting: !1,
  forced: !1
});
let zt = 0, Bo = 4, Li = performance.now(), fn = 0, Co = null, gn = !1, vn = [], qo = 0;
function Ln() {
  for (const e of vn) clearTimeout(e);
  vn = [];
}
function Mi(e) {
  const t = e - Li, o = fn ? Math.min(1, t / fn) : 1, n = o * o * (3 - 2 * o);
  U.renderedProgress = Bo + (U.targetProgress - Bo) * n, o < 1 && !U.finished ? zt = requestAnimationFrame(Mi) : zt = 0;
}
function To(e, t) {
  if (!U.enabled || U.finished) return;
  const o = Math.max(U.targetProgress, Math.max(4, Math.min(100, Number(e) || 4)));
  t && (U.status = t), Bo = U.renderedProgress, U.targetProgress = o, Li = performance.now(), fn = Math.max(280, Math.min(920, 220 + Math.abs(o - Bo) * 7.5)), cancelAnimationFrame(zt), zt = requestAnimationFrame(Mi);
}
function Oo(e = "Ready", t = !1) {
  U.finished || (Ln(), U.finished = !0, U.forced = t, U.status = e, U.targetProgress = 100, cancelAnimationFrame(zt), zt = 0, U.renderedProgress = 100, Co?.(t));
}
function vr(e = "KEYBOARD SKIP") {
  Oo(e, !0);
}
function yr() {
  U.enabled || Oo("BOOT COMPLETE", !0);
}
function Ei() {
  !U.enabled || U.finished || gn || (gn = !0, Ln(), To(38, "INITIALIZING CORE SHELL..."), vn.push(
    setTimeout(() => {
      U.finished || To(76, "SYNTHESIZING RUNTIME...");
    }, 400),
    setTimeout(() => {
      U.finished || To(100, U.style === "rhinelab" ? "ID CONFIRMED : JOYCE MOORE" : "TERRA LINK READY / 终端就绪");
    }, 900),
    setTimeout(() => {
      U.finished || Oo("BOOT COMPLETE / 首页就绪", !1);
    }, 1650)
  ));
}
async function wr() {
  if (document.getElementById("vue-spa-root")) {
    try {
      const e = await chrome.storage.local.get(["showStartupAnimation", "startupAnimationStyle"]);
      typeof e.showStartupAnimation == "boolean" && (U.enabled = e.showStartupAnimation, localStorage.setItem("showStartupAnimation", U.enabled ? "1" : "0"), localStorage.setItem("logicweaverEndfieldLoader", U.enabled ? "1" : "0")), (e.startupAnimationStyle === "endfield" || e.startupAnimationStyle === "rhinelab") && (U.style = e.startupAnimationStyle, localStorage.setItem("startupAnimationStyle", U.style));
    } catch {
      console.warn("[Intro] Startup preferences unavailable; using first-paint preference.");
    }
    U.finished = !U.enabled, document.documentElement.dataset.startupStyle = U.style, document.documentElement.classList.toggle("skip-endfield-loader", !U.enabled), document.body.classList.toggle("is-starting", U.enabled);
  }
}
const qe = jt(U), pt = Object.freeze({
  update: To,
  finish: Oo,
  skip: vr,
  notifyBootReady: yr,
  async playIntro(e) {
    const t = ++qo;
    if (Ln(), e?.style && (U.style = e.style), typeof document < "u" && (document.documentElement.dataset.startupStyle = U.style, document.documentElement.classList.remove("skip-endfield-loader"), document.body.classList.add("is-starting")), U.enabled = !0, U.finished = !1, U.forced = !!e?.force, U.renderedProgress = 4, U.targetProgress = 4, gn = !1, typeof document < "u") {
      let o = document.getElementById("endfield-loader");
      if (!o) {
        o = document.createElement("div"), o.id = "endfield-loader", o.className = "endfield-loader notranslate", document.body.appendChild(o);
        const { default: n } = await import("./IntroAnimation-B-7qcnim.js");
        if (t !== qo) {
          o.remove();
          return;
        }
        const r = xn(n), l = () => {
          window.removeEventListener("logicweaver:intro-complete", l), r.unmount(), o?.remove(), document.body.classList.remove("is-starting");
        };
        window.addEventListener("logicweaver:intro-complete", l, { once: !0 }), r.mount(o);
      }
    }
    t === qo && Ei();
  },
  get enabled() {
    return U.enabled;
  },
  get finished() {
    return U.finished;
  }
});
function br(e) {
  return Co = e, U.finished && e(U.forced), () => {
    Co === e && (Co = null);
  };
}
const Ai = [
  { date: "今天", dayName: "周四", emoji: "🌤️", condition: "多云", highTemp: 26, lowTemp: 18, rainProb: 15 },
  { date: "明天", dayName: "周五", emoji: "⛅", condition: "阴天", highTemp: 24, lowTemp: 17, rainProb: 30 },
  { date: "后天", dayName: "周六", emoji: "🌧️", condition: "小雨", highTemp: 21, lowTemp: 16, rainProb: 75 },
  { date: "周日", dayName: "周日", emoji: "🌦️", condition: "阵雨", highTemp: 23, lowTemp: 15, rainProb: 45 },
  { date: "周一", dayName: "周一", emoji: "☀️", condition: "晴天", highTemp: 27, lowTemp: 18, rainProb: 10 },
  { date: "周二", dayName: "周二", emoji: "🌤️", condition: "多云", highTemp: 28, lowTemp: 19, rainProb: 15 },
  { date: "周三", dayName: "周三", emoji: "☀️", condition: "晴天", highTemp: 29, lowTemp: 20, rainProb: 5 }
], Bi = "lw_weather_snapshot_v1";
function kr() {
  if (typeof window > "u" || typeof localStorage > "u") return null;
  try {
    const e = localStorage.getItem(Bi);
    if (!e) return null;
    const t = JSON.parse(e);
    if (t && t.data && t.data.currentTemp !== void 0)
      return {
        state: "ready",
        city: t.city || t.data.cityName || "",
        data: t.data,
        forecastDays: Array.isArray(t.forecastDays) && t.forecastDays.length ? t.forecastDays : Ai,
        detailInfo: t.detailInfo || null,
        updatedAt: t.savedAt || Date.now()
      };
  } catch {
  }
  return null;
}
function uo(e) {
  if (!(typeof window > "u" || typeof localStorage > "u"))
    try {
      e.data && localStorage.setItem(
        Bi,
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
const _r = () => {
  const e = kr();
  return {
    state: e?.state || "loading",
    city: e?.city || "",
    errorMessage: "",
    data: e?.data || null,
    updatedAt: e?.updatedAt || null,
    forecastModalOpen: !1,
    forecastDays: e?.forecastDays || Ai,
    detailInfo: e?.detailInfo || {
      humidity: "62%",
      wind: "东北风 2级",
      uvIndex: "中等 (4)",
      airQuality: "优 (32)"
    }
  };
}, F = le(_r());
let Yo = null, Xo = null;
const Ve = {
  get snapshot() {
    return jt(F);
  },
  update(e) {
    Object.assign(F, e), uo(F);
  },
  unconfigured() {
    Object.assign(F, {
      state: "unconfigured",
      city: "",
      errorMessage: "",
      data: null,
      updatedAt: Date.now()
    });
  },
  loading(e = "") {
    if (F.data) {
      e && (F.city = e);
      return;
    }
    Object.assign(F, {
      state: "loading",
      city: e,
      errorMessage: "",
      updatedAt: Date.now()
    });
  },
  ready(e, t = "") {
    Object.assign(F, {
      state: "ready",
      city: t || e.cityName,
      errorMessage: "",
      data: e,
      updatedAt: Date.now()
    }), uo(F);
  },
  notFound(e = "") {
    Object.assign(F, {
      state: "not_found",
      city: e,
      errorMessage: `找不到城市「${e}」，右键可重新选择地点。`,
      data: null,
      updatedAt: Date.now()
    });
  },
  error(e = "天气加载失败，右键此处可重新选择地点。", t = "") {
    F.data || Object.assign(F, {
      state: "error",
      city: t,
      errorMessage: e,
      data: null,
      updatedAt: Date.now()
    });
  },
  openForecastModal(e) {
    e && (F.city = e), F.forecastModalOpen = !0;
  },
  closeForecastModal() {
    F.forecastModalOpen = !1;
  },
  setForecastDays(e) {
    F.forecastDays = Array.isArray(e) ? e.map((t) => ({
      dayName: t.dayName || t.day || "",
      date: t.date || "",
      emoji: t.emoji || "🌤️",
      condition: t.condition || t.text || "",
      rainProb: t.rainProb ?? 0,
      lowTemp: t.lowTemp ?? t.tempMin ?? 0,
      highTemp: t.highTemp ?? t.tempMax ?? 0
    })) : [], uo(F);
  },
  setDetailInfo(e) {
    F.detailInfo = { ...e }, uo(F);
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
}, xr = () => ({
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
}), ie = le(xr());
let Jo = null;
const Ot = {
  get snapshot() {
    return jt(ie);
  },
  update(e) {
    Object.assign(ie, e);
  },
  updateTime(e, t, o, n) {
    ie.timeText = e, ie.secsText = t, ie.greetingText = o, ie.dateText = n, ie.updatedAt = Date.now();
  },
  applyConfig(e) {
    e.fontFamily !== void 0 && (ie.fontFamily = e.fontFamily), e.colorHex !== void 0 && (ie.colorHex = e.colorHex), e.greetColor !== void 0 && (ie.greetColor = e.greetColor), e.dateColor !== void 0 && (ie.dateColor = e.dateColor), e.isBlack !== void 0 && (ie.isBlack = e.isBlack), e.isCustomColor !== void 0 && (ie.isCustomColor = e.isCustomColor), ie.updatedAt = Date.now();
  },
  openSettings(e) {
    Jo ? Jo(e) : window.dispatchEvent(new CustomEvent("logicweaver:clock-open-settings", { detail: { clientX: e?.clientX, clientY: e?.clientY } }));
  },
  setOpenSettingsAction(e) {
    Jo = e;
  }
}, po = le({
  avatarUrl: "assets/bilibili.svg",
  userName: "哔哩哔哩用户",
  buttonTitle: "通知中心"
}), Sr = () => ({
  mounted: !1,
  visible: !1,
  x: 0,
  y: 0,
  avatarUrl: "assets/bilibili.svg",
  userName: "用户"
}), it = le(Sr());
let Ye = {};
const no = {
  getSnapshot() {
    return jt(it);
  },
  update(e) {
    Object.assign(it, e);
  },
  setMounted(e) {
    it.mounted = e;
  },
  open(e, t) {
    it.x = e, it.y = t, it.visible = !0;
    const o = document.getElementById("bili-profile-menu");
    o && (o.hidden = !1, o.style.left = `${Math.min(window.innerWidth - 205, e)}px`, o.style.top = `${Math.min(window.innerHeight - 150, t)}px`);
  },
  close() {
    it.visible = !1;
    const e = document.getElementById("bili-profile-menu");
    e && (e.hidden = !0);
  },
  trigger(e) {
    if (no.close(), Ye.onAction) {
      Ye.onAction(e);
      return;
    }
    e === "messages" && Ye.showInfo ? Ye.showInfo() : e === "refresh" && Ye.refresh ? Ye.refresh() : e === "switch" && Ye.switchUser ? Ye.switchUser() : e === "web" && Ye.openWeb ? Ye.openWeb() : window.dispatchEvent(new CustomEvent("logicweaver:profile-menu-action", { detail: { action: e } }));
  },
  setActions(e) {
    Ye = { ...Ye, ...e };
  }
}, Cr = [
  { id: "ai", title: "AI 助手" },
  { id: "todoist", title: "Todoist" },
  { id: "stickers", title: "表情包" },
  { id: "wallpaper", title: "壁纸库" }
], Tr = () => ({
  mounted: !1,
  visible: !1,
  items: [...Cr]
}), Zo = le(Tr());
let mo = {};
const $r = {
  getSnapshot() {
    return jt(Zo);
  },
  update(e) {
    Object.assign(Zo, e);
  },
  setMounted(e) {
    Zo.mounted = e;
  },
  openWorkspace(e, t = !1) {
    if (mo.open) {
      mo.open(e);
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
    const n = o.LogicWeaverWindowTabs;
    if (n?.open) {
      n.open(e);
      return;
    }
    const r = document.getElementById(`${e}-top-open`);
    r && !t ? r.click() : window.dispatchEvent(new CustomEvent("logicweaver:open-workspace", { detail: { id: e } }));
  },
  setActions(e) {
    mo = { ...mo, ...e };
  }
}, Qo = le({ visible: !1, pendingWrites: 0 });
async function Ir(e) {
  if (Qo.pendingWrites) throw new Error("壁纸操作正在处理，未自动排队");
  Qo.pendingWrites++;
  try {
    return await e();
  } finally {
    Qo.pendingWrites--;
  }
}
const Yn = {
  openDialog() {
    Be.open("wallpaper");
  },
  closeDialog() {
    Be.close("wallpaper");
  },
  resetDefault() {
    return Ir(() => Cn.clearWallpaper());
  }
}, ht = le({
  mounted: !1,
  isOpen: !1,
  frameSrc: "",
  requestedSection: null,
  sectionRequest: 0
});
let en = null;
const ft = {
  state: ht,
  setMounted(e) {
    ht.mounted = e;
  },
  onAction(e) {
    en = e;
  },
  dispatch(e, t) {
    if (en)
      return en(e, t);
  },
  open(e) {
    e && (ht.requestedSection = e, ++ht.sectionRequest), ht.isOpen = !0, this.dispatch("open");
  },
  minimize() {
    ht.isOpen = !1, this.dispatch("minimize");
  },
  close() {
    ht.isOpen = !1, this.dispatch("close");
  },
  toggle() {
    ht.isOpen ? this.minimize() : this.open();
  }
}, Xn = [
  { id: "mono", label: "极简等宽", font: "ui-monospace, 'SF Mono', 'JetBrains Mono', Menlo, Consolas, monospace", sample: "15:50:10" },
  { id: "sans", label: "现代无衬线", font: "-apple-system, BlinkMacSystemFont, 'Segoe UI Variable Display', 'Segoe UI', Roboto, 'PingFang SC', sans-serif", sample: "15:50:10" },
  { id: "din", label: "经典几何", font: "'DIN Alternate', 'DIN Pro', 'Franklin Gothic Medium', Futura, sans-serif", sample: "15:50:10" },
  { id: "digital", label: "数码管等宽", font: "'Courier New', Courier, monospace", sample: "15:50:10" },
  { id: "impact", label: "硬派力量", font: "Impact, 'Arial Black', 'Trebuchet MS', sans-serif", sample: "15:50:10" },
  { id: "serif", label: "典雅衬线", font: "'Playfair Display', Georgia, 'Times New Roman', serif", sample: "15:50:10" },
  { id: "rounded", label: "圆润亲和", font: "'Quicksand', 'Comic Sans MS', 'Segoe UI', sans-serif", sample: "15:50:10" }
], Jn = [
  { id: "white", label: "纯净皓白 (默认)", hex: "#ffffff" },
  { id: "black", label: "曜石极黑", hex: "#0f172a" },
  { id: "gold", label: "香槟金砂", hex: "#f59e0b" },
  { id: "cyan", label: "科技青蓝", hex: "#38bdf8" },
  { id: "emerald", label: "翡翠竹绿", hex: "#10b981" },
  { id: "rose", label: "淡雅樱粉", hex: "#fb7185" }
], uh = [
  { id: "local", label: "📍 本地系统时区", offset: "Local" },
  { id: "Asia/Shanghai", label: "🇨🇳 北京 / 香港", offset: "UTC+8" },
  { id: "Asia/Tokyo", label: "🇯🇵 东京 / 首尔", offset: "UTC+9" },
  { id: "Europe/London", label: "🇬🇧 伦敦 / 格林威治", offset: "UTC+0/+1" },
  { id: "Europe/Paris", label: "🇫🇷 巴黎 / 柏林", offset: "UTC+1/+2" },
  { id: "America/New_York", label: "🇺🇸 纽约 / 东部时间", offset: "UTC-5/-4" },
  { id: "America/Los_Angeles", label: "🇺🇸 洛杉矶 / 西部时间", offset: "UTC-8/-7" },
  { id: "Australia/Sydney", label: "🇦🇺 悉尼", offset: "UTC+10/+11" },
  { id: "UTC", label: "🌐 协调世界时 (UTC)", offset: "UTC" }
], ye = le({
  mounted: !1,
  isOpen: !1,
  x: 200,
  y: 200,
  font: "mono",
  color: "white",
  timezone: "local"
});
let tn = null;
const $t = {
  state: ye,
  setMounted(e) {
    ye.mounted = e;
  },
  onAction(e) {
    tn = e;
  },
  dispatch(e, t) {
    if (tn)
      return tn(e, t);
  },
  open(e) {
    const n = typeof window < "u" ? window.innerWidth : 1280, r = typeof window < "u" ? window.innerHeight : 800, l = e?.clientX ?? e?.x ?? n / 2, c = e?.clientY ?? e?.y ?? r / 2, d = Math.max(12, Math.min(l - 40, n - 290 - 12)), a = Math.max(12, Math.min(c + 10, r - 420 - 12));
    ye.x = d, ye.y = a, ye.isOpen = !0, this.dispatch("open", { x: d, y: a });
  },
  close() {
    ye.isOpen = !1, this.dispatch("close");
  },
  setFont(e) {
    ye.font = e;
    const t = Xn.find((o) => o.id === e);
    if (t) {
      Ot.applyConfig({ fontFamily: t.font });
      try {
        localStorage.setItem("lw_clock_font", e);
      } catch {
      }
    }
    this.dispatch("change", { font: e, color: ye.color, timezone: ye.timezone });
  },
  setColor(e) {
    ye.color = e;
    const t = Jn.find((o) => o.id === e);
    if (t) {
      Ot.applyConfig({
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
    this.dispatch("change", { font: ye.font, color: e, timezone: ye.timezone });
  },
  setTimezone(e) {
    ye.timezone = e;
    try {
      localStorage.setItem("lw_clock_tz", e);
    } catch {
    }
    this.dispatch("change", { font: ye.font, color: ye.color, timezone: e });
  },
  initPreferences() {
    try {
      const e = localStorage.getItem("lw_clock_font");
      if (e) {
        ye.font = e;
        const n = Xn.find((r) => r.id === e);
        n && Ot.applyConfig({ fontFamily: n.font });
      }
      const t = localStorage.getItem("lw_clock_color");
      if (t) {
        ye.color = t;
        const n = Jn.find((r) => r.id === t);
        n && Ot.applyConfig({ colorHex: n.hex, greetColor: n.hex, dateColor: n.hex, isCustomColor: !0 });
      }
      const o = localStorage.getItem("lw_clock_tz");
      o && (ye.timezone = o);
    } catch {
    }
  },
  syncConfig(e) {
    e.font && (ye.font = e.font), e.color && (ye.color = e.color), e.timezone && (ye.timezone = e.timezone);
  }
}, $o = le({ isOpen: !1 }), Pi = {
  state: $o,
  open() {
    $o.isOpen = !0;
  },
  close() {
    $o.isOpen = !1;
  }
}, on = "biliProfileCacheV1", at = "biliLocallyKnownMessageIdsV1", ho = "biliMessageUserCacheV1", Ut = "githubKnownReleaseVersionsV1", fo = "customNewtabAvatar", Zn = "biliToastKnownCountsV1";
class Lr {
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
    !t?.repository || !t?.version || (this.githubKnownVersions[t.repository] = t.version, await kt({ [Ut]: this.githubKnownVersions }), this.notifyGitHubListeners());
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
    return ["reply", "at", "like", "system", "private"].forEach((r) => {
      const l = Math.max(0, Number(this.unread?.[r] || 0));
      let c = Array.isArray(this.locallyKnownIds?.[r]) ? this.locallyKnownIds[r] : [];
      l < c.length && (c = [], this.locallyKnownIds[r] = [], o = !0), t[r] = Math.max(0, l - c.length);
    }), o && kt({ [at]: this.locallyKnownIds }).catch(() => {
    }), t;
  }
  markKnown(t, o, n) {
    this.locallyKnownIds[t] || (this.locallyKnownIds[t] = []);
    let r = !1;
    o && !this.locallyKnownIds[t].includes(o) && (this.locallyKnownIds[t].push(o), r = !0), n && !this.locallyKnownIds[t].includes(n) && (this.locallyKnownIds[t].push(n), r = !0), r && kt({ [at]: this.locallyKnownIds }).catch(() => {
    }), this.applyBiliProfile(this.profile, this.unread);
  }
  markAllKnown(t, o = []) {
    this.locallyKnownIds[t] || (this.locallyKnownIds[t] = []);
    const n = new Set(this.locallyKnownIds[t]);
    for (const l of o) l && n.add(l);
    const r = Math.max(0, Number(this.unread?.[t] || 0));
    if (n.size < r) {
      const l = r - n.size;
      for (let c = 0; c < l; c++) n.add(`__pad_${Date.now()}_${c}`);
    }
    this.locallyKnownIds[t] = Array.from(n), kt({ [at]: this.locallyKnownIds }).catch(() => {
    }), this.applyBiliProfile(this.profile, this.unread);
  }
  applyBiliProfile(t, o = {}) {
    this.profile = t || null, this.unread = o || {};
    const r = this.customAvatar || String(t?.face || "assets/bilibili.svg").replace(/^http:/, "https:"), l = this.getVisibleUnread();
    if (po.avatarUrl = r, po.userName = t?.uname || "哔哩哔哩用户", po.buttonTitle = "通知中心", it.avatarUrl = r, it.userName = t?.uname || "用户", it.mid = t?.mid, typeof document < "u") {
      const c = document.getElementById("bili-profile-avatar");
      c && (c.src = r);
      const d = document.getElementById("bili-profile-button");
      d && (d.title = po.buttonTitle);
    }
    Bt.updateState({
      userName: t?.uname || "哔哩哔哩用户",
      userMid: t?.mid ? String(t.mid) : "",
      userAvatar: r,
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
        const n = {
          mid: o.data.mid,
          uname: o.data.uname,
          face: o.data.face
        }, [r, l, c] = await Promise.allSettled([
          fetch("https://api.bilibili.com/x/msgfeed/unread?build=0&mobi_app=web", { credentials: "include" }).then((k) => k.json()),
          fetch("https://api.vc.bilibili.com/x/im/web/msgfeed/unread", { credentials: "include" }).then((k) => k.json()),
          fetch("https://api.vc.bilibili.com/session_svr/v1/session_svr/single_unread", { credentials: "include" }).then((k) => k.json())
        ]), d = r.status === "fulfilled" ? r.value?.data || {} : {}, a = l.status === "fulfilled" ? l.value?.data || {} : {}, y = c.status === "fulfilled" ? c.value?.data || {} : {}, L = Number(a.at || 0), C = a.reply != null ? Number(a.reply || 0) : Math.max(0, Number(a.recv_reply || 0) - L), u = {
          reply: Math.max(Number(d.reply || 0), C),
          at: Math.max(Number(d.at || 0), L),
          like: Math.max(
            Number(d.like || d.praise || 0),
            Number(a.like || a.recv_like || 0)
          ),
          system: Math.max(Number(d.sys_msg || d.system || 0), Number(a.sys_msg || 0)),
          private: Number(
            d.chat || a.chat || Number(y.follow_unread || 0) + Number(y.unfollow_unread || 0) + Number(y.dustbin_push_msg || 0)
          )
        };
        this.applyBiliProfile(n, u), await kt({ [on]: { profile: n, unread: u, savedAt: Date.now() } }), this.checkAndNotifyBiliInteractions(u);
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
      this.biliToastKnownCounts = { ...o }, kt({ [Zn]: this.biliToastKnownCounts }).catch(() => {
      });
      return;
    }
    const n = o.private - Number(this.biliToastKnownCounts.private || 0);
    o.like - Number(this.biliToastKnownCounts.like || 0);
    const r = o.reply - Number(this.biliToastKnownCounts.reply || 0), l = o.at - Number(this.biliToastKnownCounts.at || 0);
    o.system - Number(this.biliToastKnownCounts.system || 0), this.biliToastKnownCounts = { ...o }, kt({ [Zn]: this.biliToastKnownCounts }).catch(() => {
    }), n > 0 && ue.show({
      appType: "bili",
      appName: "哔哩哔哩",
      icon: "assets/bilibili.svg",
      title: n > 1 ? `收到 ${n} 条新私信` : "收到新的私信",
      subtitle: "B站私信消息",
      message: "有人给你发送了私信，点击查看对话",
      target: { type: "bili-messages" },
      actionLabel: "查看私信",
      showActions: !0,
      onClick: () => {
        Bt.openPanel();
      }
    }), r > 0 && ue.show({
      appType: "bili",
      appName: "哔哩哔哩",
      icon: "assets/bilibili.svg",
      title: r > 1 ? `收到 ${r} 条新回复` : "收到新的评论回复",
      subtitle: "评论回复通知",
      message: "有人在评论区回复了你",
      target: { type: "bili-messages" },
      actionLabel: "查看回复",
      showActions: !0,
      onClick: () => {
        Bt.openPanel();
      }
    }), l > 0 && ue.show({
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
        Bt.openPanel();
      }
    });
  }
  init() {
    this.initialized || (this.initialized = !0, no.setActions({
      onAction: async (t) => {
        if (t === "messages")
          Zt.open();
        else if (t === "tabs")
          Pi.open();
        else if (t === "refresh")
          await this.refreshBiliProfile();
        else if (t === "switch")
          typeof chrome < "u" && chrome?.tabs?.create ? chrome.tabs.create({ url: "https://passport.bilibili.com/login?gourl=https%3A%2F%2Fwww.bilibili.com%2F", active: !0 }) : window.open("https://passport.bilibili.com/login?gourl=https%3A%2F%2Fwww.bilibili.com%2F", "_blank");
        else if (t === "web") {
          const o = this.profile?.mid, n = o ? `https://space.bilibili.com/${o}` : "https://www.bilibili.com/";
          typeof chrome < "u" && chrome?.tabs?.create ? chrome.tabs.create({ url: n, active: !0 }) : window.open(n, "_blank");
        }
      }
    }), Ns() && (hn([
      on,
      at,
      ho,
      Ut,
      fo
    ]).then((t) => {
      this.customAvatar = t[fo] || "", this.locallyKnownIds = t[at] && typeof t[at] == "object" ? t[at] : {}, this.userCache = t[ho] && typeof t[ho] == "object" ? t[ho] : {}, this.githubKnownVersions = t[Ut] && typeof t[Ut] == "object" ? t[Ut] : {};
      const o = t[on];
      o?.profile ? this.applyBiliProfile(o.profile, o.unread || {}) : this.applyBiliProfile(null, {});
    }).catch(() => {
    }), chrome.storage.onChanged && chrome.storage.onChanged.addListener((t, o) => {
      o === "local" && (t[fo] && (this.customAvatar = t[fo].newValue || "", this.applyBiliProfile(this.profile, this.unread)), t[at] && (this.locallyKnownIds = t[at].newValue || {}, this.applyBiliProfile(this.profile, this.unread)));
    })), Bt.onAction((t, o) => {
      t === "mark-known" ? this.markKnown(o.kind, o.id, o.talkerId) : t === "mark-all-known" && this.markAllKnown(o.kind, o.ids);
    }), this.refreshBiliProfile(), setTimeout(() => {
      this.loadGitHubUpdates();
    }, 3500));
  }
}
const Mr = new Lr(), et = le({ open: !1, loading: !1, error: "", mid: "", name: "", face: "", sign: "", followed: !1, submitting: !1, left: 12, top: 12, videos: [] });
let go = null;
const Er = {
  state: et,
  open(e, t) {
    go = t, Object.assign(et, { open: !0, loading: !0, error: "", submitting: !1, videos: [] }, e);
  },
  update(e) {
    Object.assign(et, e);
  },
  close() {
    et.submitting || (et.open = !1, go = null);
  },
  async toggleFollow() {
    if (!(!go || et.submitting)) {
      et.submitting = !0;
      try {
        const e = !et.followed;
        await go(e) && (et.followed = e);
      } finally {
        et.submitting = !1;
      }
    }
  }
}, Di = {}, Qn = /* @__PURE__ */ new Set();
function Ri() {
  return new Proxy(Di, {
    get(e, t) {
      return t === "get" ? (o) => e[o] : t === "list" ? () => {
        const o = {};
        for (const [n, r] of Object.entries(e))
          o[n] = r?.state ?? r;
        return o;
      } : t === "snapshot" ? () => {
        const o = {};
        for (const [n, r] of Object.entries(e)) {
          const l = r?.history || [];
          o[n] = {
            state: r?.state ?? r,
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
        for (const [n, r] of Object.entries(e)) {
          const l = r?.history || [];
          o.machines[n] = {
            state: r?.state ?? r,
            historyCount: l.length,
            history: [...l]
          };
        }
        return o;
      } : t === "subscribeAll" ? (o) => (Qn.add(o), () => {
        Qn.delete(o);
      }) : e[t];
    }
  });
}
function ei(e, t) {
  Di[e] = t, typeof window < "u" && (window.__TAB_MACHINES__ = Ri());
}
function Ar() {
  return Ri();
}
const yn = () => ({
  icon: "🧭",
  title: "快捷轮盘",
  desc: "移动鼠标选择",
  active: !1
}), Mn = () => ({
  visible: !1,
  wedgePath: "",
  arcPath: "",
  line1: { x1: 0, y1: 0, x2: 0, y2: 0 },
  line2: { x1: 0, y1: 0, x2: 0, y2: 0 }
}), V = le({
  mounted: !1,
  isOpen: !1,
  isExpanded: !1,
  mode: "main",
  ballPosition: { x: 0, y: 0 },
  hub: yn(),
  activeSectorId: null,
  sectors: [],
  beam: Mn()
});
let ti = null;
function Br(e, t) {
  if (typeof e != "number" || !t)
    return Mn();
  const o = 160, n = 160, r = 26, l = 154, c = 360 / t, d = e - c / 2, a = e + c / 2, y = d * Math.PI / 180, L = a * Math.PI / 180, C = o + r * Math.cos(y), u = n + r * Math.sin(y), k = o + l * Math.cos(y), w = n + l * Math.sin(y), m = o + r * Math.cos(L), h = n + r * Math.sin(L), T = o + l * Math.cos(L), E = n + l * Math.sin(L), $ = c > 180 ? 1 : 0, A = `M ${C.toFixed(1)} ${u.toFixed(1)} L ${k.toFixed(1)} ${w.toFixed(1)} A ${l} ${l} 0 ${$} 1 ${T.toFixed(1)} ${E.toFixed(1)} L ${m.toFixed(1)} ${h.toFixed(1)} A ${r} ${r} 0 ${$} 0 ${C.toFixed(1)} ${u.toFixed(1)} Z`, O = `M ${k.toFixed(1)} ${w.toFixed(1)} A ${l} ${l} 0 ${$} 1 ${T.toFixed(1)} ${E.toFixed(1)}`;
  return {
    visible: !0,
    wedgePath: A,
    arcPath: O,
    line1: {
      x1: parseFloat(C.toFixed(1)),
      y1: parseFloat(u.toFixed(1)),
      x2: parseFloat(k.toFixed(1)),
      y2: parseFloat(w.toFixed(1))
    },
    line2: {
      x1: parseFloat(m.toFixed(1)),
      y1: parseFloat(h.toFixed(1)),
      x2: parseFloat(T.toFixed(1)),
      y2: parseFloat(E.toFixed(1))
    }
  };
}
const we = {
  get state() {
    return V;
  },
  getSnapshot() {
    return jt(V);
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
    } : V.hub = yn();
  },
  setBeam(e, t) {
    V.beam = Br(e, t);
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
    V.isExpanded = !1, V.mode = "main", V.activeSectorId = null, V.beam = Mn(), V.hub = yn();
  },
  setWheelMode(e) {
    V.mode = e;
  },
  setActionHandler(e) {
    ti = e;
  },
  dispatch(e, t) {
    ti?.(e, t);
  }
}, Oi = [
  { id: "daily-bilibili", title: "b站插件", desc: "B站收藏夹与追番视频", icon: "assets/bilibili.svg" },
  { id: "daily-aihot", title: "ai hot插件", desc: "全网 AI 与前沿科技资讯", icon: "assets/nav-aihot.svg" },
  { id: "folder", title: "快捷书签", desc: "点击展开快捷书签子轮盘", icon: "assets/nav-folder.svg", mode: "shortcuts" },
  { id: "card-github", title: "github插件", desc: "GitHub 趋势与星标项目", icon: "assets/nav-github.svg" },
  { id: "launcher", title: "首页", desc: "返回主屏常用应用台", icon: "assets/nav-home.svg" }
];
function Pr() {
  return Oi.filter((e) => e.mode || e.id === "launcher" || Eo(e.id));
}
function Dr() {
  return Cs.filter((e) => e.kind === "module" && Eo(e.id)).map((e) => ({
    id: e.id,
    title: e.title,
    desc: e.isDev ? "已启用的实验性组件" : e.categoryLabel,
    icon: e.icon || e.emoji || "🧩",
    tool: e.id
  }));
}
function oi() {
  V.isExpanded && Qe();
}
let wn = [], Jt = Oi, lt = { x: 400, y: 300 }, Wi = !1, Gt = !1, nn = null, qt = null, Ze = !1;
const Rr = le(/* @__PURE__ */ new Set()), Or = /* @__PURE__ */ new Map();
function gt() {
  return globalThis.chrome?.storage;
}
function Ni(e, t) {
  const o = V.isExpanded ? 160 : 24;
  we.setBallPosition(
    Math.max(o + 8, Math.min(window.innerWidth - o - 8, e)),
    Math.max(o + 8, Math.min(window.innerHeight - o - 8, t))
  );
}
function Qe() {
  const e = V.mode;
  let t = [];
  e === "shortcuts" && (t = [...wn], t.push({
    id: "toggle-edit-shortcuts",
    title: Ze ? g("navwheel.finishEdit") : g("navwheel.editSites"),
    desc: Ze ? g("navwheel.finishEditDesc") : g("navwheel.editSitesDesc"),
    icon: Ze ? "✅" : "✏️"
  })), Jt = e === "tools" ? Dr() : e === "shortcuts" ? [
    ...t,
    { id: "back-to-main", title: g("navwheel.back"), desc: g("navwheel.backDesc"), icon: "🔙", mode: "main" }
  ] : Pr();
  const o = Jt.length, n = o > 12 ? 118 : o > 9 ? 114 : 110, r = o > 12 ? 46 : o > 9 ? 50 : 56;
  we.setSectors(Jt.map((l, c) => {
    const d = -90 + 360 / o * c, a = d * Math.PI / 180;
    return {
      id: l.id,
      title: l.title,
      desc: l.desc,
      icon: l.icon,
      angleDeg: d,
      x: Math.round(160 + Math.cos(a) * n),
      y: Math.round(160 + Math.sin(a) * n),
      size: r,
      isShortcut: !!l.url
    };
  })), we.setWheelMode(e), we.setActiveSector(null), we.setBeam(null, 0), we.setHub(e === "shortcuts" ? Ze ? { icon: "✏️", title: g("navwheel.editing") } : { icon: "🔙", title: g("navwheel.shortcuts") } : e === "tools" ? { icon: "🧰", title: g("navwheel.tools") } : null);
}
function Po(e) {
  V.mode = e, Qe();
}
function It() {
  we.collapse(), Ni(V.ballPosition.x, V.ballPosition.y), we.setVisibility(Wi);
}
function Pt(e = V.ballPosition.x, t = V.ballPosition.y, o = "main") {
  we.expand(void 0, void 0, o), Ni(e, t), Qe(), we.setVisibility(!0);
}
function Wr(e) {
  if (e.id === "toggle-edit-shortcuts") {
    Fi();
    return;
  }
  if (Ze && e.url) {
    ue.show({
      appName: g("navwheel.appName"),
      title: g("navwheel.editingNotice"),
      message: g("navwheel.editingHint"),
      duration: 2500
    });
    return;
  }
  if (!(e.tool && !Eo(e.tool) || !e.url && !e.mode && e.id !== "launcher" && !Eo(e.id))) {
    if (e.mode) {
      Po(e.mode);
      return;
    }
    if (It(), e.url) {
      window.open(e.url, "_blank");
      return;
    }
    if (e.tool) {
      window.triggerToolShortcut?.(e.tool);
      return;
    }
    e.id === "launcher" ? (typeof window < "u" && window.scrollTo({ top: 0, left: 0, behavior: "instant" }), eo.exit(), document.body && (document.body.dataset.page = "home")) : eo.enter(e.id);
  }
}
function Fi() {
  Ze = !Ze, Ze ? (ue.show({
    appName: g("navwheel.appName"),
    title: g("navwheel.enterEditMode"),
    message: g("navwheel.editModeDesc"),
    duration: 5e3
  }), Qe()) : (ue.show({
    appName: g("navwheel.appName"),
    title: g("navwheel.editDone"),
    message: g("navwheel.editSaved"),
    duration: 2e3
  }), Qe());
}
async function Nr(e) {
  if (!Ze || !e || !e.url) return !1;
  try {
    const t = await gt()?.local?.get(["siteShelfLinks", "logicweaverNavWheelShortcutsV1"]), o = Array.isArray(t?.siteShelfLinks) ? t.siteShelfLinks : Array.isArray(t?.logicweaverNavWheelShortcutsV1) ? t.logicweaverNavWheelShortcutsV1 : [], n = o.findIndex((c) => c.url === e.url);
    if (n >= 0) {
      const c = o.filter((d, a) => a !== n);
      return await gt()?.local?.set({ siteShelfLinks: c, logicweaverNavWheelShortcutsV1: c }), await nt.loadShortcuts(), Qe(), ue.show({
        appName: g("navwheel.appName"),
        title: g("navwheel.removedNotice"),
        message: g("navwheel.removedSite", { name: e.title || e.url }),
        duration: 2e3
      }), !0;
    }
    if (o.length >= 12)
      return ue.show({
        appName: g("navwheel.appName"),
        title: g("navwheel.limitTitle"),
        message: g("navwheel.maxLimitNotice"),
        duration: 2500
      }), !0;
    const r = {
      id: String(e.id || `wheel-${Date.now()}`),
      title: e.title || g("navwheel.site"),
      url: e.url,
      icon: e.icon || "",
      customIcon: e.customIcon || ""
    }, l = [...o, r];
    return await gt()?.local?.set({ siteShelfLinks: l, logicweaverNavWheelShortcutsV1: l }), await nt.loadShortcuts(), Qe(), ue.show({
      appName: g("navwheel.appName"),
      title: g("navwheel.addedTitle"),
      message: g("navwheel.addedNotice", { name: r.title }),
      duration: 2500
    }), !0;
  } catch (t) {
    return console.warn("[NavWheel] 即时处理快捷方式失败", t), !1;
  }
}
async function Fr(e) {
  try {
    const t = await gt()?.local?.get(["siteShelfLinks", "logicweaverNavWheelShortcutsV1"]), o = Array.isArray(t?.siteShelfLinks) ? t.siteShelfLinks : Array.isArray(t?.logicweaverNavWheelShortcutsV1) ? t.logicweaverNavWheelShortcutsV1 : [], n = o.find((l) => String(l.id) === String(e)), r = o.filter((l) => String(l.id) !== String(e));
    await gt()?.local?.set({ siteShelfLinks: r, logicweaverNavWheelShortcutsV1: r }), await nt.loadShortcuts(), Qe(), n && ue.show({
      appName: g("navwheel.appName"),
      title: g("navwheel.removedNotice"),
      message: g("navwheel.removedSite", { name: n.title || g("navwheel.site") }),
      duration: 2500
    });
  } catch (t) {
    console.warn("[NavWheel] 删除快捷方式失败", t);
  }
}
function ni(e) {
  lt = { x: e.clientX, y: e.clientY };
}
function ii(e) {
  e.button === 1 && (e.preventDefault(), e.stopPropagation(), lt = { x: e.clientX, y: e.clientY }, V.isExpanded ? It() : Pt(e.clientX, e.clientY));
}
function si(e) {
  e.button === 1 && e.preventDefault();
}
function ri(e) {
  if (e.key === "Escape") {
    if (Ze) {
      e.preventDefault(), e.stopPropagation(), Ze = !1, Rr.clear(), Or.clear(), Qe(), ue.show({
        appName: g("navwheel.appName"),
        title: g("navwheel.exitedEditing"),
        duration: 1500
      });
      return;
    }
    if (!V.isExpanded || Tn.active) return;
    e.preventDefault(), e.stopPropagation(), V.mode === "shortcuts" ? Po("main") : It();
  }
}
function Hr(e) {
  try {
    const t = globalThis.chrome;
    if (typeof t?.runtime?.getURL == "function")
      return t.runtime.getURL("_favicon/?pageUrl=" + encodeURIComponent(e) + "&size=64");
  } catch {
  }
  return "";
}
function zr(e) {
  const t = e.customIcon || e.icon;
  if (t && typeof t == "string" && !/google\.com\/s2\/favicons|icons\.duckduckgo/i.test(t))
    return t;
  if (e.url) {
    const o = Hs(e.url);
    if (o) return o;
    const n = Hr(e.url);
    if (n) return n;
  }
  return e.icon || "🔗";
}
const nt = {
  async start() {
    if (!Gt) {
      Gt = !0, nn = Ke(ot, () => {
        V.isExpanded && Qe();
      }), lt = { x: Math.round(window.innerWidth / 2), y: Math.round(window.innerHeight / 2) }, we.setActionHandler((e, t) => {
        if (e === "hub:click")
          V.isExpanded ? V.mode === "shortcuts" ? Po("main") : It() : Pt();
        else if (e === "sector:click" || e === "container:click") {
          const o = Jt.find((n) => n.id === t?.id || e === "container:click" && n.id === V.activeSectorId);
          o && Wr(o);
        } else if (e === "sector:hover") {
          const o = V.sectors.find((n) => n.id === t?.id);
          o && (we.setHub({ icon: o.icon, title: o.title, desc: o.desc, active: !0 }), we.setActiveSector(o.id), we.setBeam(o.angleDeg, Jt.length));
        } else e === "sector:leave" && (we.setActiveSector(null), we.setBeam(null, 0), we.setHub(V.mode === "shortcuts" ? { icon: "🔙", title: g("navwheel.shortcuts") } : V.mode === "tools" ? { icon: "🧰", title: g("navwheel.tools") } : null));
      }), window.addEventListener("logicweaver:dock-modules-changed", oi), window.addEventListener("pointermove", ni, { passive: !0 }), window.addEventListener("mousedown", ii, !0), window.addEventListener("auxclick", si, !0), window.addEventListener("keydown", ri, !0), qt = (e, t) => {
        t === "local" && (e.siteShelfLinks || e.logicweaverNavWheelShortcutsV1) && this.loadShortcuts();
      }, gt()?.onChanged?.addListener(qt);
      try {
        if (!Gt) return;
        Wi = !1, we.setVisibility(!1);
      } catch {
      }
      await this.loadShortcuts(), Qe();
    }
  },
  stop() {
    Gt = !1, nn?.(), nn = null, we.setActionHandler(null), window.removeEventListener("logicweaver:dock-modules-changed", oi), window.removeEventListener("pointermove", ni), window.removeEventListener("mousedown", ii, !0), window.removeEventListener("auxclick", si, !0), window.removeEventListener("keydown", ri, !0), qt && gt()?.onChanged?.removeListener(qt), qt = null;
  },
  async loadShortcuts() {
    try {
      const e = await gt()?.local?.get(["siteShelfLinks", "logicweaverNavWheelShortcutsV1"]);
      if (!Gt) return;
      const t = e?.siteShelfLinks?.length ? e.siteShelfLinks : e?.logicweaverNavWheelShortcutsV1;
      wn = (Array.isArray(t) ? t : []).map((o, n) => ({
        id: String(o.id || `wheel-${n}`),
        title: String(o.title || o.url || g("navwheel.site")),
        desc: String(o.url || ""),
        url: String(o.url || ""),
        icon: zr(o)
      })), V.mode === "shortcuts" && Qe();
    } catch (e) {
      console.warn("[NavWheel] 读取快捷方式失败", e);
    }
  },
  open(e, t) {
    Pt(e ?? lt.x, t ?? lt.y);
  },
  close: It,
  get isEditingShortcuts() {
    return Ze;
  },
  isLinkInWheel(e) {
    return e ? wn.some((t) => t.url === e) : !1;
  },
  toggleEditingShortcuts: Fi,
  handleLinkSelection: Nr,
  removeShortcut: Fr,
  toggle(e = !1) {
    V.isExpanded ? It() : e ? Pt(lt.x, lt.y) : Pt();
  },
  toggleTools(e = !0) {
    V.isExpanded && V.mode === "tools" ? It() : Pt(
      e ? lt.x : V.ballPosition.x,
      e ? lt.y : V.ballPosition.y,
      "tools"
    );
  },
  setMode(e) {
    Po(e);
  }
};
class Wt {
  constructor() {
    this.activeShortcuts = { ...Go }, this.isListenerBound = !1, this.storageListenerBound = !1, this.shortcutReadVersion = 0, this.initShortcuts();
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
    const { optionsService: n, SHORTCUT_STORAGE_KEY: r } = await import("./options.service-Dtw0OaGr.js").then((L) => L.d), c = (await hn(r))[r], d = { ...c || {}, [t]: o }, a = this.shortcutReadVersion, y = await n.saveSettings(
      { [r]: d },
      { [r]: c }
    );
    a === this.shortcutReadVersion && (++this.shortcutReadVersion, this.applyShortcutOverrides(y[r]));
  }
  applyShortcutOverrides(t) {
    const o = t && typeof t == "object" && !Array.isArray(t) ? Object.entries(t).filter((n) => Object.prototype.hasOwnProperty.call(Go, n[0]) && typeof n[1] == "string") : [];
    this.activeShortcuts = { ...Go, ...Object.fromEntries(o) };
  }
  async initShortcuts() {
    if (!(typeof chrome > "u" || !chrome.storage?.local))
      try {
        !this.storageListenerBound && chrome.storage?.onChanged?.addListener && (chrome.storage.onChanged.addListener((n, r) => {
          r === "local" && Object.prototype.hasOwnProperty.call(n, "customShortcuts") && (++this.shortcutReadVersion, this.applyShortcutOverrides(n.customShortcuts.newValue));
        }), this.storageListenerBound = !0);
        const t = ++this.shortcutReadVersion, o = await hn("customShortcuts");
        t === this.shortcutReadVersion && this.applyShortcutOverrides(o?.customShortcuts);
      } catch {
      }
  }
  /**
   * 分发触发指定工具的快捷动作
   */
  triggerToolShortcut(t) {
    if (!t || !Gn(t)) return !1;
    if (je(t))
      return Be.handleToolClick(t), !0;
    switch (t) {
      case "bookmarks":
        return kn.toggle(), !0;
      case "settings":
        return ft.open(), !0;
      case "nav-wheel":
        return nt.toggle(!0), !0;
      case "toolbox":
        return nt.toggleTools(!0), !0;
      case "search": {
        if (ft.state.isOpen && ft.close(), typeof document < "u") {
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
        if (Tn.active || t.defaultPrevented || t.isComposing || t.repeat || t.target && (t.target.matches("input, textarea, select") || t.target.isContentEditable) && !t.altKey && !t.ctrlKey && !t.metaKey)
          return;
        const n = Ts(t);
        if (!n) return;
        const r = n.toLowerCase();
        for (const [l, c] of Object.entries(this.activeShortcuts))
          if (!(!c || !Gn(l)) && c.toLowerCase().replace(/^cmd\+/, "meta+") === r) {
            t.preventDefault(), t.stopPropagation(), this.triggerToolShortcut(l);
            break;
          }
      },
      !0
    ));
  }
}
const Hi = Wt.getInstance();
function jr(e, t) {
  window.LogicWeaverStartupIntro = pt, window.LogicWeaverNotifications = ue, window.LogicWeaverWindowManager = Be, window.LogicWeaverWindowTabs = Be, window.LogicWeaverDomFreezer = $s;
  try {
    Mr.init();
  } catch (o) {
    console.error("[ProfileService] init failed:", o);
  }
  window.LogicWeaverBookmarksService = wi, window.LogicWeaverWeather = Ve, window.LogicWeaverClock = Ot, window.LogicWeaverSearch = ds, Object.defineProperty(window, "LogicWeaverAiHotService", {
    configurable: !0,
    get: () => {
      import("./aihot.service-C1zaOUWe.js").then((o) => o.d).then(({ aiHotService: o }) => {
        Object.defineProperty(window, "LogicWeaverAiHotService", {
          value: o,
          writable: !0,
          configurable: !0
        });
      });
    }
  }), window.LogicWeaverHomeMusic = tt, window.LogicWeaverProfileMenu = no, window.LogicWeaverWorkspaceLaunchers = $r, window.LogicWeaverMacDock = dt, window.enterFullscreenCard = (o) => eo.enter(o), window.exitFullscreenCard = () => eo.exit(), window.LogicWeaverBackgroundLibrary = Yn, window.LogicWeaverNotificationCenter = Zt, window.LogicWeaverBookmarkMenu = _n, window.LogicWeaverSettings = ft, window.LogicWeaverClockSettings = $t, window.LogicWeaverBiliTheater = $n, window.getBiliJct = () => Ps.getBiliJct(), window.triggerToolShortcut = (o) => Hi.triggerToolShortcut(o), window.LogicWeaverTodoistTaskList = xs, window.LogicWeaverBiliFavorites = Ti, window.LogicWeaverBiliRadioTape = Os, window.LogicWeaverBiliOrganizerDialogs = Es, window.LogicWeaverBiliUpGroupManager = As, window.LogicWeaverBiliUpPreview = Er, window.LogicWeaverAihotFeed = $i, window.LogicWeaverTodoistMainWorkspace = xo, window.showWindowsToast = (o) => {
    if (!o) return null;
    const n = Uo(o.target) || Un(o.url) || (o.appType === "bili" ? ks([o.title, o.subtitle, o.message].filter((r) => typeof r == "string").join(" ")) : void 0);
    return ue.show({
      ...o,
      target: n,
      onClick: () => {
        if (typeof o?.onClick == "function") return o.onClick();
        if (n) return Zt.openTarget(n);
        if (o?.url) {
          window.open(o.url, "_blank");
          return;
        }
      }
    });
  }, window.showToast = (o, n = !1, r = 3200) => window.showWindowsToast({
    appName: "系统提醒",
    icon: n ? "assets/error.svg" : "assets/logo.png",
    title: n ? "操作提醒" : "系统提醒",
    subtitle: o,
    duration: r
  }), window.showBiliToast = (o, n = 3200, r = {}) => {
    const l = typeof n == "object" && n ? n : r, c = typeof n == "number" ? n : 3200, d = l.isError || /失败|错误|异常|未获取|未找到/i.test(o), a = l.title || (d ? "B站操作未完成" : "哔哩哔哩"), y = l.subtitle || (o.length > 36 ? "" : o), L = l.message || (l.subtitle || o.length > 36 ? o : ""), C = {
      id: l.id || `bili_toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      appType: "bili",
      appName: "哔哩哔哩",
      icon: "assets/bilibili.svg",
      title: a,
      subtitle: y || o,
      message: L && L !== y ? L : "",
      showActions: !!(l.showActions || l.actionLabel),
      actionLabel: l.actionLabel || "",
      onClick: l.onClick || null,
      target: Uo(l.target) || Un(l.url) || Uo({ type: "bili-video", bvid: l.bvid, aid: l.aid ? String(l.aid) : void 0 }),
      url: l.url,
      duration: Math.max(3e3, c)
    };
    return window.showWindowsToast(C);
  }, window.showFetchToast = (o, n, r = "", l = "assets/logo.png", c = 3200) => window.showWindowsToast({
    appName: o,
    title: n,
    subtitle: r,
    icon: l || "assets/logo.png",
    duration: c,
    showActions: !1,
    actionLabel: "",
    appType: "fetch"
  }), window.LogicWeaverKineticDrag = zs, window.setLauncherBackground = (o) => Cn.setWallpaper(o), window.backgroundDbClear = (o) => Ss(o), window.openBackgroundHistory = () => Yn.openDialog(), ei("biliMiniPlayer", Ds.machine), ei("neteaseAuth", tt.authMachine), window.__TAB_MACHINES__ = Ar();
}
const Ae = le({
  isOpen: !1,
  query: "",
  selectedIndex: 0
});
let vo = null;
const zi = {
  get state() {
    return Ae;
  },
  open() {
    Ae.isOpen || (Ae.isOpen = !0, Ae.query = "", Ae.selectedIndex = 0, vo = Be.pushModalCloser(() => (this.close(), !0)));
  },
  close() {
    Ae.isOpen && (Ae.isOpen = !1, Ae.query = "", Ae.selectedIndex = 0, vo && (vo(), vo = null));
  },
  toggle() {
    Ae.isOpen ? this.close() : this.open();
  },
  setQuery(e) {
    Ae.query = e, Ae.selectedIndex = 0;
  },
  selectNext(e) {
    e <= 0 || (Ae.selectedIndex = (Ae.selectedIndex + 1) % e);
  },
  selectPrev(e) {
    e <= 0 || (Ae.selectedIndex = (Ae.selectedIndex - 1 + e) % e);
  },
  async executeCommand(e) {
    this.close();
    try {
      await In.execute(e.id, void 0, "command-palette");
    } catch (t) {
      console.warn(`[CommandPalette] Failed to execute ${e.id}:`, t);
    }
  }
};
typeof window < "u" && window.addEventListener("keydown", (e) => {
  if (Tn.active || e.defaultPrevented || e.isComposing || e.repeat) return;
  const t = (e.key || "").toLowerCase(), o = (e.ctrlKey || e.metaKey) && t === "k", n = e.altKey && (e.code === "Space" || t === " ");
  (o || n) && (e.preventDefault(), e.stopPropagation(), zi.toggle());
}, !0);
function Vr(e) {
  e.register({
    id: "palette.toggle",
    title: "打开全局命令中心 (Spotlight)",
    category: "界面",
    keywords: ["命令", "palette", "spotlight", "raycast", "搜索", "cmd"],
    concurrency: "drop",
    run: () => zi.toggle()
  }), e.register({
    id: "intro.skip",
    title: "跳过开屏动画",
    category: "界面",
    keywords: ["开屏", "启动", "skip"],
    concurrency: "drop",
    enabled: () => pt.enabled && !pt.finished,
    run: () => pt.skip("COMMAND SKIP")
  }), e.register({
    id: "notifications.clear",
    title: "关闭当前 Toast",
    category: "通知",
    keywords: ["toast", "关闭"],
    description: "只关闭浮动提示，不删除通知中心历史",
    concurrency: "drop",
    enabled: () => ue.size > 0,
    run: () => ue.clear()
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
    enabled: () => !!(document.getElementById("vue-spa-root") || document.getElementById("vue-github-workspace-root")),
    run: () => {
      import("./github.service-BBmbru2L.js").then((t) => t.p).then(({ gitHubService: t }) => t.refreshRepositories());
    }
  }), e.register({
    id: "todoist.open",
    title: "打开 Todoist",
    category: "Todoist",
    keywords: ["任务", "待办", "todo"],
    concurrency: "drop",
    enabled: () => !!document.getElementById("vue-spa-root"),
    run: () => xo.open()
  }), e.register({
    id: "todoist.refresh",
    title: "刷新 Todoist",
    category: "Todoist",
    keywords: ["任务", "同步", "待办"],
    concurrency: "drop",
    enabled: () => !!document.getElementById("vue-spa-root"),
    run: () => xo.refresh()
  }), e.register({
    id: "todoist.quick-add",
    title: "快速添加 Todoist 任务",
    category: "Todoist",
    keywords: ["新建", "任务", "quick add"],
    concurrency: "drop",
    enabled: () => !!document.getElementById("vue-spa-root"),
    run: () => {
      xo.open(), window.setTimeout(() => {
        document.querySelector(".todoist-column-add")?.click();
      }, 80);
    }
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
const ai = [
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
function yo(e) {
  return e === 0 ? { emoji: "☀️", label: g("weather.condition.clear") } : e <= 2 ? { emoji: "🌤️", label: g("weather.condition.mainlyClear") } : e === 3 ? { emoji: "☁️", label: g("weather.condition.cloudy") } : e === 45 || e === 48 ? { emoji: "🌫️", label: g("weather.condition.fog") } : e >= 51 && e <= 57 ? { emoji: "🌦️", label: g("weather.condition.drizzle") } : e >= 61 && e <= 67 ? { emoji: "🌧️", label: g("weather.condition.rain") } : e >= 71 && e <= 77 ? { emoji: "🌨️", label: g("weather.condition.snow") } : e >= 80 && e <= 82 ? { emoji: "🌧️", label: g("weather.condition.rainShower") } : e >= 85 && e <= 86 ? { emoji: "🌨️", label: g("weather.condition.snowShower") } : e >= 95 ? { emoji: "⛈️", label: g("weather.condition.thunderstorm") } : { emoji: "🌡️", label: g("weather.condition.unknown") };
}
class Nt {
  constructor() {
    this.currentCity = "武汉", this.isRefreshing = !1, this.activeRequestId = 0, this.lastRawForecastData = null, this.initStorage();
  }
  static getInstance() {
    return Nt.instance || (Nt.instance = new Nt()), Nt.instance;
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
    const { city: t, loc: o, d: n } = this.lastRawForecastData;
    this.applyForecastPayload(t, o, n);
  }
  applyForecastPayload(t, o, n) {
    const r = yo(n.current?.weather_code ?? 0), l = Math.round(n.current?.temperature_2m ?? 0), c = n.hourly?.time || [], d = Date.now();
    let a = c.findIndex(($) => new Date($).getTime() >= d);
    a < 0 && (a = 0);
    const y = [];
    for (let $ = a; $ < Math.min(a + 5, c.length); $++) {
      const A = $ === a ? g("weather.now") : g("weather.hourSuffix", { hour: new Date(c[$]).getHours() }), O = yo(n.hourly.weather_code[$]), I = Math.round(n.hourly.temperature_2m[$]);
      y.push({ time: A, emoji: O.emoji, temp: I });
    }
    let L = g("weather.noRain12h");
    for (let $ = a; $ < Math.min(a + 12, c.length); $++) {
      const A = n.hourly.weather_code[$], O = n.hourly.precipitation_probability?.[$] || 0;
      if (A >= 51 || O >= 60) {
        const I = new Date(c[$]).getHours(), f = A >= 71 && A <= 77 || A === 85 || A === 86 ? g("weather.snow") : g("weather.rain"), W = O ? ` (${O}%)` : "";
        L = g("weather.expectPrecip", { time: `${I}:00`, type: f, prob: W });
        break;
      }
    }
    const C = [g("weather.today"), g("weather.tomorrow"), g("weather.afterTomorrow")], u = [], k = n.daily?.time?.length || 0;
    for (let $ = 1; $ < Math.min(3, k); $++) {
      const A = C[$] || g("weather.plusDays", { count: $ }), O = yo(n.daily.weather_code[$]), I = `${Math.round(n.daily.temperature_2m_max[$])}°/${Math.round(n.daily.temperature_2m_min[$])}°`;
      u.push({ label: A, emoji: O.emoji, tempRange: I });
    }
    const w = Math.round(n.daily?.temperature_2m_max?.[0] ?? l), m = Math.round(n.daily?.temperature_2m_min?.[0] ?? l), h = g("weather.tempRange", { cond: r.label, max: w, min: m }), T = {
      cityName: o.name || t,
      currentEmoji: r.emoji,
      currentTemp: l,
      subText: h,
      rainText: L,
      hours: y,
      days: u
    };
    if (Ve.ready(T, t), n.daily?.time) {
      const $ = [
        g("weather.weekday.sun"),
        g("weather.weekday.mon"),
        g("weather.weekday.tue"),
        g("weather.weekday.wed"),
        g("weather.weekday.thu"),
        g("weather.weekday.fri"),
        g("weather.weekday.sat")
      ], A = [];
      for (let O = 0; O < n.daily.time.length; O++) {
        const I = new Date(n.daily.time[O]), S = O === 0 ? g("weather.today") : O === 1 ? g("weather.tomorrow") : O === 2 ? g("weather.afterTomorrow") : $[I.getDay()], f = yo(n.daily.weather_code[O]);
        A.push({
          date: `${I.getMonth() + 1}/${I.getDate()}`,
          dayName: S,
          emoji: f.emoji,
          condition: f.label,
          highTemp: Math.round(n.daily.temperature_2m_max[O]),
          lowTemp: Math.round(n.daily.temperature_2m_min[O]),
          rainProb: n.daily.precipitation_probability_max?.[O] || 0
        });
      }
      Ve.setForecastDays(A);
    }
    const E = {
      humidity: n.current?.relative_humidity_2m ? `${n.current.relative_humidity_2m}%` : "60%",
      wind: n.current?.wind_speed_10m ? `${Math.round(n.current.wind_speed_10m)} km/h` : g("weather.detail.windLight"),
      uvIndex: g("weather.detail.uvNormal"),
      airQuality: g("weather.detail.airGood")
    };
    Ve.setDetailInfo(E);
  }
  filterCities(t, o = 8) {
    const n = t.trim().toLowerCase();
    if (!n) return ai.slice(0, o);
    const r = [];
    for (const l of ai) {
      const c = l.name.toLowerCase(), d = l.pinyin.toLowerCase(), a = l.admin.toLowerCase();
      if ((c.startsWith(n) || d.startsWith(n) || c.includes(n) || d.includes(n) || a.includes(n)) && r.push(l), r.length >= o) break;
    }
    return r;
  }
  async loadWeather(t) {
    const o = (t || this.currentCity || "").trim();
    if (!o) {
      Ve.unconfigured();
      return;
    }
    if (this.isRefreshing) return;
    this.isRefreshing = !0;
    const n = ++this.activeRequestId;
    Ve.loading(o);
    try {
      const r = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(o)}&count=1&language=zh&format=json`, l = await fetch(r);
      if (n !== this.activeRequestId || F.state === "unconfigured") {
        this.isRefreshing = !1;
        return;
      }
      const d = (await l.json()).results?.[0];
      if (!d) {
        n === this.activeRequestId && F.state !== "unconfigured" && Ve.notFound(o), this.isRefreshing = !1;
        return;
      }
      const a = `https://api.open-meteo.com/v1/forecast?latitude=${d.latitude}&longitude=${d.longitude}&current=temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m&hourly=temperature_2m,weather_code,precipitation_probability&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max&forecast_days=7&timezone=auto`, y = await fetch(a);
      if (n !== this.activeRequestId || F.state === "unconfigured") {
        this.isRefreshing = !1;
        return;
      }
      const L = await y.json();
      this.lastRawForecastData = { city: o, loc: d, d: L }, n === this.activeRequestId && F.state !== "unconfigured" && this.applyForecastPayload(o, d, L);
    } catch (r) {
      n === this.activeRequestId && F.state !== "unconfigured" && Ve.error(r?.message || "天气加载失败，右键此处可重新选择地点。", o);
    } finally {
      n === this.activeRequestId && (this.isRefreshing = !1);
    }
  }
}
const Yt = Nt.getInstance(), Kr = {
  key: 0,
  class: "notice"
}, Ur = {
  key: 1,
  class: "muted small"
}, Gr = {
  key: 2,
  class: "notice"
}, qr = {
  key: 3,
  class: "notice"
}, Yr = { class: "wx-cur" }, Xr = { class: "wx-emoji" }, Jr = { class: "wx-temp" }, Zr = { class: "wx-sub" }, Qr = { class: "wx-rain" }, ea = { class: "wx-hours" }, ta = { class: "hh" }, oa = { class: "he" }, na = { class: "ht" }, ia = { class: "wx-days" }, sa = ["open"], ra = { class: "weather-forecast-head" }, aa = { class: "weather-forecast-city-info" }, la = { class: "weather-forecast-icon" }, ca = { id: "weather-forecast-city-title" }, da = { class: "small muted" }, ua = { class: "weather-forecast-actions" }, pa = ["title"], ma = ["title"], ha = {
  key: 0,
  class: "weather-metrics-grid"
}, fa = { class: "weather-metric-item" }, ga = { class: "metric-label" }, va = {
  class: "metric-val",
  id: "weather-forecast-humidity"
}, ya = { class: "weather-metric-item" }, wa = { class: "metric-label" }, ba = {
  class: "metric-val",
  id: "weather-forecast-wind"
}, ka = { class: "weather-metric-item" }, _a = { class: "metric-label" }, xa = {
  class: "metric-val",
  id: "weather-forecast-uv"
}, Sa = { class: "weather-metric-item" }, Ca = { class: "metric-label" }, Ta = {
  class: "metric-val",
  id: "weather-forecast-aqi"
}, $a = {
  class: "weather-forecast-list",
  id: "weather-forecast-days-list"
}, Ia = { class: "day-date-col" }, La = { class: "day-name" }, Ma = { class: "day-date small muted" }, Ea = { class: "day-weather-col" }, Aa = { class: "day-emoji" }, Ba = { class: "day-cond" }, Pa = { class: "day-rain-col" }, Da = {
  key: 0,
  class: "rain-tag"
}, Ra = {
  key: 1,
  class: "rain-tag empty"
}, Oa = { class: "day-temp-bar-col" }, Wa = { class: "low-temp" }, Na = { class: "temp-track" }, Fa = { class: "high-temp" }, Ha = { class: "weather-location-head" }, za = { class: "weather-location-title-row" }, ja = { class: "weather-location-title" }, Va = ["title"], Ka = { class: "weather-input-wrapper" }, Ua = ["placeholder"], Ga = ["title"], qa = {
  type: "submit",
  class: "weather-location-submit"
}, Ya = { key: 0 }, Xa = { class: "weather-section-subtitle" }, Ja = {
  key: 0,
  class: "weather-location-suggestions"
}, Za = ["onClick"], Qa = { class: "weather-suggestion-name" }, el = { class: "weather-suggestion-sub" }, tl = {
  key: 1,
  class: "weather-suggestion-empty"
}, ol = { key: 1 }, nl = { class: "weather-section-subtitle" }, il = { class: "weather-quick-chips-grid" }, sl = ["onClick"], rl = /* @__PURE__ */ re({
  __name: "WeatherWidget",
  setup(e) {
    const t = z(!1), o = z({ x: 0, y: 0 }), n = z(""), r = z(null), l = z(null), c = ["深圳", "武汉", "北京", "上海", "广州", "成都", "杭州", "南京", "西安", "重庆", "苏州", "天津"], d = q(() => {
      const E = n.value.trim();
      return E ? Yt.filterCities(E, 6) : [];
    });
    function a(E) {
      const I = E?.clientX ?? window.innerWidth / 2 - 140, S = E?.clientY ?? window.innerHeight / 2 - 320 / 2, f = Math.max(12, Math.min(window.innerWidth - 280 - 12, I)), W = Math.max(12, Math.min(window.innerHeight - 320 - 12, S));
      o.value = { x: f, y: W }, t.value = !0, n.value = "", st(() => {
        l.value?.focus();
      });
    }
    function y() {
      t.value = !1, n.value = "";
    }
    async function L(E) {
      const $ = E.trim();
      $ && (y(), await Yt.changeCity($));
    }
    function C() {
      const E = n.value.trim();
      E && L(E);
    }
    function u(E) {
      if (!t.value) return;
      const $ = E.target;
      r.value && !r.value.contains($) && y();
    }
    function k(E) {
      t.value && E.key === "Escape" && (E.preventDefault(), y());
    }
    Ke(ot, () => {
      Yt.reformatCurrentWeather();
    }), Fe(() => {
      Ve.setRefreshAction(() => {
        Yt.loadWeather();
      }), Ve.setChangeLocationAction((E) => {
        a(E);
      }), Yt.loadWeather(), window.addEventListener("pointerdown", u, !0), window.addEventListener("keydown", k, !0);
    }), mt(() => {
      window.removeEventListener("pointerdown", u, !0), window.removeEventListener("keydown", k, !0);
    });
    function w(E) {
      E.target?.closest("a, button, input, .weather-location-context-menu") || Ve.openForecastModal();
    }
    function m(E) {
      E.preventDefault(), a(E);
    }
    function h() {
      Ve.closeForecastModal();
    }
    function T(E) {
      E.target?.id === "weather-forecast-dialog" && h();
    }
    return (E, $) => (p(), b("div", {
      class: "weather-widget-container",
      onClick: w,
      onContextmenu: m
    }, [
      s(F).state === "unconfigured" ? (p(), b("p", Kr, v(s(g)("weather.noCitySet")), 1)) : s(F).state === "loading" ? (p(), b("p", Ur, v(s(g)("common.loading")), 1)) : s(F).state === "not_found" ? (p(), b("p", Gr, v(s(g)("weather.cityNotFound", { city: s(F).city })), 1)) : s(F).state === "error" ? (p(), b("p", qr, v(s(F).errorMessage || s(g)("weather.loadFailed")), 1)) : s(F).state === "ready" && s(F).data ? (p(), b(Q, { key: 4 }, [
        i("div", Yr, [
          i("span", Xr, v(s(F).data.currentEmoji), 1),
          i("span", Jr, v(s(F).data.currentTemp) + "°", 1)
        ]),
        i("p", Zr, v(s(F).data.subText), 1),
        i("p", Qr, v(s(F).data.rainText), 1),
        i("div", ea, [
          (p(!0), b(Q, null, Se(s(F).data.hours, (A, O) => (p(), b("div", {
            key: O,
            class: "wx-h"
          }, [
            i("span", ta, v(A.time), 1),
            i("span", oa, v(A.emoji), 1),
            i("span", na, v(A.temp) + "°", 1)
          ]))), 128))
        ]),
        i("div", ia, [
          (p(!0), b(Q, null, Se(s(F).data.days, (A, O) => (p(), b("span", { key: O }, v(A.label) + " " + v(A.emoji) + " " + v(A.tempRange), 1))), 128))
        ])
      ], 64)) : P("", !0),
      i("dialog", {
        id: "weather-forecast-dialog",
        class: "weather-forecast-dialog",
        open: s(F).forecastModalOpen,
        onClick: T
      }, [
        i("div", {
          class: "weather-forecast-shell",
          onClick: $[1] || ($[1] = G(() => {
          }, ["stop"]))
        }, [
          i("header", ra, [
            i("div", aa, [
              i("span", la, v(s(F).data?.currentEmoji || "🌤️"), 1),
              i("div", null, [
                i("h3", ca, v(s(F).city || s(F).data?.cityName || s(g)("weather.forecastTitle")), 1),
                i("p", da, v(s(F).data?.subText || s(g)("weather.forecastSub")), 1)
              ])
            ]),
            i("div", ua, [
              i("button", {
                id: "weather-forecast-refresh-btn",
                type: "button",
                class: "weather-forecast-btn",
                title: s(g)("weather.refreshTitle"),
                onClick: $[0] || ($[0] = (A) => s(Ve).refresh())
              }, v(s(g)("weather.refresh")), 9, pa),
              i("button", {
                id: "weather-forecast-close-btn",
                type: "button",
                class: "weather-forecast-close",
                title: s(g)("common.close"),
                onClick: h
              }, " ✕ ", 8, ma)
            ])
          ]),
          s(F).detailInfo ? (p(), b("div", ha, [
            i("div", fa, [
              i("span", ga, v(s(g)("weather.metric.humidity")), 1),
              i("span", va, v(s(F).detailInfo.humidity || "50%"), 1)
            ]),
            i("div", ya, [
              i("span", wa, v(s(g)("weather.metric.wind")), 1),
              i("span", ba, v(s(F).detailInfo.wind || (s(ot) === "en" ? "Breeze" : "微风")), 1)
            ]),
            i("div", ka, [
              i("span", _a, v(s(g)("weather.metric.uv")), 1),
              i("span", xa, v(s(F).detailInfo.uvIndex || (s(ot) === "en" ? "Moderate" : "中等")), 1)
            ]),
            i("div", Sa, [
              i("span", Ca, v(s(g)("weather.metric.aqi")), 1),
              i("span", Ta, v(s(F).detailInfo.airQuality || (s(ot) === "en" ? "Good" : "良")), 1)
            ])
          ])) : P("", !0),
          i("div", $a, [
            (p(!0), b(Q, null, Se(s(F).forecastDays, (A, O) => (p(), b("div", {
              key: O,
              class: "weather-forecast-day-row forecast-day-item"
            }, [
              i("div", Ia, [
                i("span", La, v(A.dayName), 1),
                i("span", Ma, v(A.date), 1)
              ]),
              i("div", Ea, [
                i("span", Aa, v(A.emoji), 1),
                i("span", Ba, v(A.condition), 1)
              ]),
              i("div", Pa, [
                A.rainProb > 0 ? (p(), b("span", Da, "☂️ " + v(A.rainProb) + "%", 1)) : (p(), b("span", Ra, v(s(g)("weather.metric.noRain")), 1))
              ]),
              i("div", Oa, [
                i("span", Wa, v(A.lowTemp) + "°", 1),
                i("div", Na, [
                  i("div", {
                    class: "temp-range-fill",
                    style: Ce({
                      left: `${Math.max(0, Math.min(100, (A.lowTemp + 10) * 2))}%`,
                      width: `${Math.max(20, Math.min(80, (A.highTemp - A.lowTemp) * 6))}%`
                    })
                  }, null, 4)
                ]),
                i("span", Fa, v(A.highTemp) + "°", 1)
              ])
            ]))), 128))
          ])
        ])
      ], 8, sa),
      (p(), X(vt, { to: "body" }, [
        t.value ? (p(), b("div", {
          key: 0,
          ref_key: "contextMenuRef",
          ref: r,
          class: "weather-location-context-menu",
          style: Ce({ left: `${o.value.x}px`, top: `${o.value.y}px` }),
          onClick: $[5] || ($[5] = G(() => {
          }, ["stop"])),
          onContextmenu: $[6] || ($[6] = G(() => {
          }, ["prevent"]))
        }, [
          i("div", Ha, [
            i("div", za, [
              i("span", ja, v(s(g)("weather.menu.changeLocation")), 1),
              i("span", {
                class: "weather-location-curr-badge",
                title: s(F).city
              }, [
                $[7] || ($[7] = i("span", { class: "weather-curr-dot" }, null, -1)),
                Ne(" " + v(s(F).city || s(g)("weather.menu.unset")), 1)
              ], 8, Va)
            ])
          ]),
          i("form", {
            class: "weather-location-form",
            onSubmit: G(C, ["prevent"])
          }, [
            i("div", Ka, [
              $[8] || ($[8] = i("span", { class: "weather-input-icon" }, "🔍", -1)),
              Ro(i("input", {
                ref_key: "inputRef",
                ref: l,
                class: "weather-location-input",
                placeholder: s(g)("weather.menu.inputPlaceholder"),
                "onUpdate:modelValue": $[2] || ($[2] = (A) => n.value = A),
                onKeydown: $[3] || ($[3] = (A) => s(_i)(A, C)),
                autocomplete: "off"
              }, null, 40, Ua), [
                [Sn, n.value]
              ]),
              n.value ? (p(), b("button", {
                key: 0,
                type: "button",
                class: "weather-input-clear",
                onClick: $[4] || ($[4] = (A) => n.value = ""),
                title: s(g)("weather.menu.clearInput")
              }, "✕", 8, Ga)) : P("", !0)
            ]),
            i("button", qa, v(s(g)("weather.menu.submit")), 1)
          ], 32),
          n.value.trim() ? (p(), b("div", Ya, [
            i("div", Xa, v(s(g)("weather.menu.suggestions")), 1),
            d.value.length ? (p(), b("div", Ja, [
              (p(!0), b(Q, null, Se(d.value, (A) => (p(), b("button", {
                key: A.name + A.admin,
                type: "button",
                class: "weather-suggestion-item",
                onClick: (O) => L(A.name)
              }, [
                i("span", Qa, v(A.name), 1),
                i("span", el, v(A.admin), 1)
              ], 8, Za))), 128))
            ])) : (p(), b("div", tl, v(s(g)("weather.menu.emptySuggestion")), 1))
          ])) : (p(), b("div", ol, [
            i("div", nl, v(s(g)("weather.menu.commonCities")), 1),
            i("div", il, [
              (p(), b(Q, null, Se(c, (A) => i("button", {
                key: A,
                type: "button",
                class: te(["weather-quick-chip", { active: s(F).city === A }]),
                onClick: (O) => L(A)
              }, v(A), 11, sl)), 64))
            ])
          ]))
        ], 36)) : P("", !0)
      ]))
    ], 32));
  }
}), ji = /* @__PURE__ */ Oe(rl, [["__scopeId", "data-v-2f3527f2"]]), bn = "heroCustomMottoV1";
function al() {
  try {
    if (typeof localStorage < "u") {
      const e = localStorage.getItem(bn);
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
const At = al(), H = le({
  loaded: !1,
  customText: At.customText,
  history: At.history,
  currentIndex: At.customText && At.history.length ? At.history.findIndex((e) => e.text === At.customText) : -1,
  menuOpen: !1,
  menuPos: { x: 0, y: 0 }
});
function ll(e) {
  return new Promise((t) => {
    typeof chrome < "u" && chrome?.storage?.local?.get ? chrome.storage.local.get([e], (o) => t(o?.[e])) : t(null);
  });
}
function cl(e, t) {
  try {
    typeof localStorage < "u" && localStorage.setItem(e, JSON.stringify(t));
  } catch {
  }
  return new Promise((o) => {
    typeof chrome < "u" && chrome?.storage?.local?.set ? chrome.storage.local.set({ [e]: t }, () => o()) : o();
  });
}
function dl(e) {
  const t = (r) => String(r).padStart(2, "0"), o = `${e.getFullYear()}-${t(e.getMonth() + 1)}-${t(e.getDate())}`, n = `${t(e.getHours())}:${t(e.getMinutes())}`;
  return { date: o, time: n };
}
const Xe = {
  async init() {
    try {
      const e = await ll(bn);
      if (e && typeof e == "object") {
        const t = Array.isArray(e.history) ? e.history : [];
        t.length >= H.history.length && (H.history = t, e.customText !== void 0 && (H.customText = e.customText));
      }
    } catch (e) {
      console.warn("[HeroMotto] Sync chrome.storage failed:", e);
    } finally {
      H.loaded = !0, H.customText && H.history.length && (H.currentIndex = H.history.findIndex(
        (e) => e.text === H.customText
      ));
    }
  },
  async persist() {
    const e = {
      customText: H.customText,
      history: H.history
    };
    await cl(bn, e);
  },
  setCustomMotto(e) {
    const t = e.trim();
    if (!t) {
      this.resetToSystem();
      return;
    }
    const { date: o, time: n } = dl(/* @__PURE__ */ new Date());
    H.customText = t;
    const r = H.history.findIndex((l) => l.text === t);
    if (r !== -1) {
      const l = H.history.splice(r, 1)[0];
      l.date = o, l.time = n, H.history.unshift(l);
    } else
      H.history.unshift({
        id: `motto_${Date.now()}`,
        date: o,
        time: n,
        text: t,
        createdAt: Date.now()
      });
    H.history.length > 50 && (H.history = H.history.slice(0, 50)), H.currentIndex = 0, this.persist();
  },
  selectHistory(e) {
    H.customText = e.text, H.currentIndex = H.history.findIndex((t) => t.id === e.id), this.closeMenu(), this.persist();
  },
  resetToSystem() {
    H.customText = null, H.currentIndex = -1, this.closeMenu(), this.persist();
  },
  deleteEntry(e) {
    const t = H.history.findIndex((o) => o.id === e);
    t !== -1 && (H.history.splice(t, 1), H.currentIndex === t && (H.history.length > 0 ? this.selectHistory(H.history[0]) : this.resetToSystem()), this.persist());
  },
  clearHistory() {
    H.history = [], this.resetToSystem();
  },
  stepHistory(e) {
    if (!H.history.length) return;
    let t = H.currentIndex + e;
    if (t < 0) {
      this.resetToSystem();
      return;
    }
    t >= H.history.length && (t = 0), this.selectHistory(H.history[t]);
  },
  openMenu(e, t) {
    H.menuPos = { x: e, y: t }, H.menuOpen = !0;
  },
  closeMenu() {
    H.menuOpen = !1;
  }
}, ul = ["title"], pl = ["placeholder"], ml = { class: "motto-content" }, hl = ["title"], fl = { class: "motto-menu-header" }, gl = { class: "dim" }, vl = { class: "motto-history-label" }, yl = { class: "motto-history-list" }, wl = {
  key: 0,
  class: "motto-history-empty dim"
}, bl = ["onClick"], kl = { class: "motto-item-date" }, _l = ["title"], xl = ["title", "onClick"], Sl = /* @__PURE__ */ re({
  __name: "HeroMotto",
  setup(e) {
    const t = z(!1), o = z(""), n = z(null), r = {
      夜深了: "clock.greeting.lateNight",
      早上好: "clock.greeting.morning",
      上午好: "clock.greeting.forenoon",
      中午好: "clock.greeting.noon",
      下午好: "clock.greeting.afternoon",
      晚上好: "clock.greeting.evening",
      你好: "clock.greeting.hello"
    };
    function l(w) {
      const m = r[w];
      return m ? g(m) : w;
    }
    const c = q(() => H.customText ? l(H.customText) : ie.greetingText);
    function d() {
      Xe.closeMenu(), o.value = H.customText || ie.greetingText, t.value = !0, st(() => {
        n.value?.focus(), n.value?.select();
      });
    }
    function a() {
      if (!t.value) return;
      t.value = !1;
      const w = o.value.trim();
      Xe.setCustomMotto(w), w && ue.fetch(g("motto.appName"), g("motto.updated", { text: w }));
    }
    function y() {
      t.value = !1;
    }
    function L(w) {
      xi(w) || (w.key === "Enter" ? (w.preventDefault(), a()) : w.key === "Escape" && (w.preventDefault(), y()));
    }
    function C(w) {
      t.value || (w.preventDefault(), w.stopPropagation(), Xe.stepHistory(w.deltaY > 0 ? 1 : -1));
    }
    function u(w) {
      w.preventDefault(), w.stopPropagation(), Xe.openMenu(w.clientX, w.clientY);
    }
    function k(w) {
      H.menuOpen && (w.target.closest(".motto-context-menu") || Xe.closeMenu());
    }
    return Fe(() => {
      Xe.init(), window.addEventListener("click", k);
    }), mt(() => {
      window.removeEventListener("click", k);
    }), (w, m) => (p(), b(Q, null, [
      i("div", {
        class: "hero-motto-wrapper",
        title: s(g)("motto.hint"),
        onWheel: C,
        onContextmenu: u
      }, [
        t.value ? Ro((p(), b("input", {
          key: 0,
          ref_key: "mottoInputRef",
          ref: n,
          "onUpdate:modelValue": m[0] || (m[0] = (h) => o.value = h),
          class: "hero-motto-input",
          type: "text",
          placeholder: s(g)("motto.placeholder"),
          maxlength: "60",
          onBlur: a,
          onKeydown: L
        }, null, 40, pl)), [
          [Sn, o.value]
        ]) : (p(), b("p", {
          key: 1,
          id: "greeting",
          class: "hero-motto-text",
          style: Ce({
            color: s(ie).greetColor,
            textShadow: s(ie).greetColor === "#0f172a" ? "none" : "0 1px 8px rgba(0, 0, 0, 0.35)"
          }),
          onClick: d
        }, [
          i("span", ml, v(c.value), 1),
          s(H).history.length > 1 ? (p(), b("span", {
            key: 0,
            class: "motto-scroll-hint",
            title: s(g)("motto.scrollHint")
          }, "⇕", 8, hl)) : P("", !0)
        ], 4))
      ], 40, ul),
      (p(), X(vt, { to: "body" }, [
        s(H).menuOpen ? (p(), b("div", {
          key: 0,
          class: "motto-context-menu",
          style: Ce({ left: `${s(H).menuPos.x}px`, top: `${s(H).menuPos.y}px` }),
          onClick: m[3] || (m[3] = G(() => {
          }, ["stop"])),
          onContextmenu: m[4] || (m[4] = G(() => {
          }, ["prevent"]))
        }, [
          i("div", fl, [
            i("span", null, v(s(g)("motto.customTitle")), 1),
            i("small", gl, v(s(g)("motto.recordsCount", { count: s(H).history.length })), 1)
          ]),
          i("button", {
            type: "button",
            class: "motto-menu-action",
            onClick: d
          }, [
            m[5] || (m[5] = i("i", null, "✎", -1)),
            i("span", null, v(s(g)("motto.editCurrent")), 1)
          ]),
          m[8] || (m[8] = i("div", { class: "motto-menu-divider" }, null, -1)),
          i("div", vl, v(s(g)("motto.historyLabel")), 1),
          i("div", yl, [
            s(H).history.length ? (p(!0), b(Q, { key: 1 }, Se(s(H).history, (h) => (p(), b("div", {
              key: h.id,
              class: te(["motto-history-item", { active: s(H).customText === h.text }]),
              onClick: (T) => s(Xe).selectHistory(h)
            }, [
              i("span", kl, v(h.date), 1),
              i("span", {
                class: "motto-item-text",
                title: l(h.text)
              }, v(l(h.text)), 9, _l),
              i("button", {
                type: "button",
                class: "motto-item-del",
                title: s(g)("motto.deleteEntry"),
                onClick: G((T) => s(Xe).deleteEntry(h.id), ["stop"])
              }, "×", 8, xl)
            ], 10, bl))), 128)) : (p(), b("div", wl, v(s(g)("motto.historyEmpty")), 1))
          ]),
          m[9] || (m[9] = i("div", { class: "motto-menu-divider" }, null, -1)),
          i("button", {
            type: "button",
            class: "motto-menu-action reset-btn",
            onClick: m[1] || (m[1] = //@ts-ignore
            (...h) => s(Xe).resetToSystem && s(Xe).resetToSystem(...h))
          }, [
            m[6] || (m[6] = i("i", null, "↻", -1)),
            i("span", null, v(s(g)("motto.resetGreeting")), 1)
          ]),
          s(H).history.length ? (p(), b("button", {
            key: 0,
            type: "button",
            class: "motto-menu-action danger-btn",
            onClick: m[2] || (m[2] = //@ts-ignore
            (...h) => s(Xe).clearHistory && s(Xe).clearHistory(...h))
          }, [
            m[7] || (m[7] = i("i", null, "🗑", -1)),
            i("span", null, v(s(g)("motto.clearAll")), 1)
          ])) : P("", !0)
        ], 36)) : P("", !0)
      ]))
    ], 64));
  }
}), Cl = /* @__PURE__ */ Oe(Sl, [["__scopeId", "data-v-d112214f"]]), Tl = /* @__PURE__ */ re({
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
      return a < 5 ? g("clock.greeting.lateNight") : a < 9 ? g("clock.greeting.morning") : a < 12 ? g("clock.greeting.forenoon") : a < 14 ? g("clock.greeting.noon") : a < 18 ? g("clock.greeting.afternoon") : a < 23 ? g("clock.greeting.evening") : g("clock.greeting.lateNight");
    }
    function n() {
      const a = $t.state.timezone;
      if (!a || a === "local") return /* @__PURE__ */ new Date();
      try {
        const y = (/* @__PURE__ */ new Date()).toLocaleString("en-US", { timeZone: a });
        return new Date(y);
      } catch {
        return /* @__PURE__ */ new Date();
      }
    }
    function r() {
      const a = (I) => String(I).padStart(2, "0"), y = n(), L = y.getHours(), C = y.getMinutes(), u = y.getSeconds(), k = y.getFullYear(), w = y.getMonth() + 1, m = y.getDate(), h = y.getDay(), T = `${a(L)}:${a(C)}`, E = `:${a(u)}`, $ = o(L), A = g(t[h]), O = g("clock.datePattern", {
        year: k,
        month: w,
        day: m,
        week: A
      });
      Ot.updateTime(T, E, $, O);
    }
    function l(a) {
      a.preventDefault(), $t.open({ clientX: a.clientX, clientY: a.clientY });
    }
    function c() {
      document.hidden ? d && (clearInterval(d), d = null) : (r(), d || (d = setInterval(r, 1e3)));
    }
    let d = null;
    return $t.initPreferences(), r(), Fe(() => {
      $t.initPreferences(), Ke(ot, () => {
        r();
      }), ut.activeId || (r(), d = setInterval(r, 1e3)), document.addEventListener("visibilitychange", c);
    }), Ke(
      () => ut.activeId,
      (a) => {
        a ? d && (clearInterval(d), d = null) : document.hidden || (r(), d || (d = setInterval(r, 1e3)));
      }
    ), mt(() => {
      d && (clearInterval(d), d = null), document.removeEventListener("visibilitychange", c);
    }), (a, y) => (p(), b("div", {
      class: "hero-clock-vue-container",
      onContextmenu: l
    }, [
      i("p", {
        id: "clock",
        class: "clock",
        style: Ce({
          fontFamily: s(ie).fontFamily,
          color: s(ie).colorHex,
          textShadow: s(ie).colorHex === "#0f172a" ? "none" : "0 2px 14px rgba(0, 0, 0, 0.45)"
        })
      }, [
        Ne(v(s(ie).timeText), 1),
        i("span", {
          id: "secs",
          style: Ce({ color: s(ie).colorHex })
        }, v(s(ie).secsText), 5)
      ], 4),
      i("p", {
        id: "date",
        class: "date",
        style: Ce({
          color: s(ie).dateColor,
          textShadow: s(ie).dateColor === "#0f172a" ? "none" : "0 1px 8px rgba(0, 0, 0, 0.35)"
        })
      }, v(s(ie).dateText), 5)
    ], 32));
  }
}), Vi = /* @__PURE__ */ Oe(Tl, [["__scopeId", "data-v-16c004bb"]]), $l = {
  key: 0,
  class: "home-music-degraded-box"
}, Il = { class: "degraded-badge-row" }, Ll = { class: "degraded-status" }, Ml = { class: "degraded-host-tag" }, El = { class: "degraded-title-row" }, Al = ["title"], Bl = { class: "degraded-track-artist" }, Pl = ["title"], Dl = { class: "degraded-progress-bar-wrap" }, Rl = { class: "degraded-actions" }, Ol = { class: "degraded-time" }, Wl = { class: "home-vinyl-box" }, Nl = ["title"], Fl = ["src", "alt"], Hl = { class: "home-music-right" }, zl = ["title"], jl = {
  id: "home-music-artist",
  class: "home-music-meta-artist"
}, Vl = ["title"], Kl = { class: "home-music-seek-row" }, Ul = {
  id: "home-music-cur",
  class: "home-music-time"
}, Gl = ["value"], ql = {
  id: "home-music-dur",
  class: "home-music-time"
}, Yl = { class: "home-music-actions" }, Xl = ["title"], Jl = ["title"], Zl = ["title"], Ql = ["title"], ec = /* @__PURE__ */ re({
  __name: "HomeMusicCard",
  setup(e) {
    Fe(() => {
      setTimeout(() => {
        _s();
      }, 200);
    });
    const t = q(() => us.visible || ps.visible), o = q(() => !ee.title || ee.title === "点击播放" ? g("home.music.defaultTitle") : ee.title), n = q(() => !ee.artist || ee.artist === "作者" ? g("home.music.defaultArtist") : ee.artist), r = q(() => ee.mode === "shuffle" ? "🔀" : ee.mode === "one" ? "🔂" : "🔁");
    function l(d) {
      const a = d.target, y = Number(a.value);
      tt.seek(y);
    }
    function c() {
      tt.update({ coverUrl: "" });
    }
    return (d, a) => (p(), b("div", {
      id: "home-music-player-view",
      class: te(["home-music-player-view", { "is-degraded": t.value }])
    }, [
      t.value ? (p(), b("div", $l, [
        i("div", Il, [
          a[6] || (a[6] = i("span", { class: "degraded-icon" }, "🎧", -1)),
          i("strong", Ll, v(s(g)("home.music.backgroundListening")), 1),
          i("span", Ml, v(s(g)("home.music.workspaceReady")), 1)
        ]),
        i("div", El, [
          i("h3", {
            class: "degraded-track-title",
            title: o.value
          }, v(o.value || s(g)("home.music.standby")), 9, Al),
          i("p", Bl, v(n.value), 1),
          i("p", {
            class: "home-music-current-lyric",
            title: s(ee).currentLyric || ""
          }, v(s(ee).currentLyric || "暂无歌词"), 9, Pl)
        ]),
        i("div", Dl, [
          i("div", {
            class: "degraded-progress-bar-fill",
            style: Ce({ width: s(ee).progressPercent + "%" })
          }, null, 4)
        ]),
        i("div", Rl, [
          i("button", {
            type: "button",
            class: "degraded-btn",
            onClick: a[0] || (a[0] = (y) => s(tt).togglePlay())
          }, v(s(ee).playing ? s(g)("home.music.pause") : s(g)("home.music.play")), 1),
          i("span", Ol, v(s(ee).formattedCurrent) + " / " + v(s(ee).formattedDuration), 1)
        ])
      ])) : (p(), b(Q, { key: 1 }, [
        i("div", Wl, [
          i("div", {
            id: "home-vinyl-needle",
            class: te(["home-vinyl-needle", { playing: s(ee).playing }])
          }, [...a[7] || (a[7] = [
            Rt('<svg viewBox="0 0 32 52" fill="none" data-v-ab9728cc><circle cx="26" cy="4" r="3.5" fill="#e2e8f0" stroke="#475569" stroke-width="1.5" data-v-ab9728cc></circle><circle cx="26" cy="4" r="1.5" fill="#64748b" data-v-ab9728cc></circle><path d="M26 4 L14 26 L11 44" stroke="#cbd5e1" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" data-v-ab9728cc></path><rect x="7" y="42" width="8" height="9" rx="1.5" fill="#f43f5e" transform="rotate(-15 11 46)" data-v-ab9728cc></rect></svg>', 1)
          ])], 2),
          i("div", {
            id: "home-vinyl-disc",
            class: te(["home-vinyl-disc", { playing: s(ee).playing }]),
            title: s(g)("home.music.togglePlay"),
            onClick: a[1] || (a[1] = (y) => s(tt).togglePlay())
          }, [
            s(ee).coverUrl ? (p(), b("img", {
              key: 0,
              id: "home-vinyl-cover",
              class: "home-vinyl-cover",
              referrerpolicy: "no-referrer",
              src: s(ee).coverUrl,
              alt: s(g)("home.music.coverAlt"),
              onError: c
            }, null, 40, Fl)) : P("", !0),
            a[8] || (a[8] = i("div", { class: "home-vinyl-hole" }, null, -1))
          ], 10, Nl)
        ]),
        i("div", Hl, [
          i("h3", {
            id: "home-music-title",
            class: "home-music-meta-title",
            title: o.value
          }, v(o.value), 9, zl),
          i("p", jl, v(n.value), 1),
          i("p", {
            class: "home-music-current-lyric",
            title: s(ee).currentLyric || ""
          }, v(s(ee).currentLyric || "暂无歌词"), 9, Vl),
          i("div", Kl, [
            i("span", Ul, v(s(ee).formattedCurrent), 1),
            i("input", {
              id: "home-music-seek",
              class: "home-music-seek-bar",
              type: "range",
              min: "0",
              max: "100",
              value: s(ee).progressPercent,
              onInput: l
            }, null, 40, Gl),
            i("span", ql, v(s(ee).formattedDuration), 1)
          ]),
          i("div", Yl, [
            i("button", {
              id: "home-music-prev",
              class: "home-music-btn",
              type: "button",
              title: s(g)("home.music.prevTrack"),
              onClick: a[2] || (a[2] = (y) => s(tt).prev())
            }, " ⏮ ", 8, Xl),
            i("button", {
              id: "home-music-play",
              class: "home-music-btn play-btn",
              type: "button",
              title: s(g)("home.music.togglePlay"),
              onClick: a[3] || (a[3] = (y) => s(tt).togglePlay())
            }, v(s(ee).playing ? "⏸" : "▶"), 9, Jl),
            i("button", {
              id: "home-music-next",
              class: "home-music-btn",
              type: "button",
              title: s(g)("home.music.nextTrack"),
              onClick: a[4] || (a[4] = (y) => s(tt).next())
            }, " ⏭ ", 8, Zl),
            i("button", {
              id: "home-music-mode",
              class: "home-music-btn",
              type: "button",
              title: s(g)("home.music.playMode"),
              onClick: a[5] || (a[5] = (y) => s(tt).cycleMode())
            }, v(r.value), 9, Ql)
          ])
        ])
      ], 64))
    ], 2));
  }
}), Ki = /* @__PURE__ */ Oe(ec, [["__scopeId", "data-v-ab9728cc"]]), tc = ["href", "title", "data-bookmark-node", "onPointerdown", "onClick", "onContextmenu"], oc = ["data-bookmark-node", "title", "onPointerdown", "onClick", "onKeydown", "onContextmenu"], nc = /* @__PURE__ */ re({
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
    function n(r) {
      try {
        const l = new URL(r);
        return ["http:", "https:", "ftp:", "file:"].includes(l.protocol) ? r : void 0;
      } catch {
        return;
      }
    }
    return (r, l) => (p(), X(Mo, {
      key: e.folderId,
      tag: "div",
      class: "launcher-items launcher-site-items bookmark-tiles",
      "data-bookmark-grid": e.folderId,
      name: e.draggedId ? "launcher-grid" : "",
      css: !!e.draggedId
    }, {
      default: Qt(() => [
        (p(!0), b(Q, null, Se(e.items, (c) => (p(), b(Q, {
          key: c.id
        }, [
          c.kind === "link" ? (p(), b("a", {
            key: 0,
            class: te(["launcher-link", {
              "is-dragging": !e.ghost && e.draggedId === c.id,
              "is-wheel-picked": !e.ghost && s(nt).isEditingShortcuts && s(nt).isLinkInWheel(c.url)
            }]),
            href: n(c.url),
            title: `${c.title}
${c.url}`,
            target: "_blank",
            rel: "noopener noreferrer",
            "data-bookmark-node": c.id,
            draggable: "false",
            onDragstart: l[0] || (l[0] = G(() => {
            }, ["prevent"])),
            onPointerdown: (d) => o("pointerDown", c, d),
            onClick: (d) => o("activate", c, d),
            onContextmenu: G((d) => o("menu", c, d), ["prevent", "stop"])
          }, [
            oe(Ao, { link: c }, null, 8, ["link"])
          ], 42, tc)) : (p(), b("div", {
            key: 1,
            role: "button",
            tabindex: "0",
            class: te(["launcher-folder", [`size-${e.sizes[c.id] || "small"}`, { "is-dragging": !e.ghost && e.draggedId === c.id, "drop-target": e.overFolder === c.id }]]),
            "data-bookmark-node": c.id,
            title: `${c.path}
${c.count} 个书签；拖动排序，右键管理`,
            draggable: "false",
            onDragstart: l[1] || (l[1] = G(() => {
            }, ["prevent"])),
            onPointerdown: (d) => o("pointerDown", c, d),
            onClick: (d) => o("activate", c, d),
            onKeydown: [
              Kn(G((d) => o("activate", c, d), ["prevent"]), ["enter"]),
              Kn(G((d) => o("activate", c, d), ["prevent"]), ["space"])
            ],
            onContextmenu: G((d) => o("menu", c, d), ["prevent", "stop"])
          }, [
            oe(Ao, {
              folder: c,
              size: e.sizes[c.id] || "small"
            }, null, 8, ["folder", "size"])
          ], 42, oc))
        ], 64))), 128))
      ]),
      _: 1
    }, 8, ["data-bookmark-grid", "name", "css"]));
  }
}), li = /* @__PURE__ */ Oe(nc, [["__scopeId", "data-v-abc1db11"]]);
function ic(e) {
  const t = z(""), o = z(""), n = Ht({}), r = Ht(null);
  let l = null, c = null, d = 0, a = 0, y = 0, L = 0, C = 0, u = 0, k = !1, w = 0, m = "", h = 0, T = null, E = !1, $ = null;
  function A() {
    window.removeEventListener("pointermove", W), window.removeEventListener("pointerup", K), window.removeEventListener("pointercancel", O), window.removeEventListener("blur", O), window.removeEventListener("keydown", I, !0), window.removeEventListener("pagehide", O), document.removeEventListener("visibilitychange", S);
    try {
      $ && c !== null && $.releasePointerCapture(c);
    } catch {
    }
    $ = null;
  }
  function O() {
    k && (w = Date.now() + 600), A(), l = null, c = null, k = !1, T = null, t.value = "", o.value = "", n.value = {}, r.value = null, m = "", h = 0;
  }
  function I(D) {
    D.key === "Escape" && (D.preventDefault(), D.stopImmediatePropagation(), O());
  }
  function S() {
    document.hidden && O();
  }
  function f(D, M) {
    if (M.button !== 0 || !M.isPrimary || !e.enabled() || e.beforeStart?.() === !1) return;
    O(), l = D, c = M.pointerId, d = M.clientX, a = M.clientY, $ = M.currentTarget;
    const N = $.getBoundingClientRect();
    y = M.clientX - N.left, L = M.clientY - N.top, C = N.width, u = N.height;
    try {
      $.setPointerCapture(M.pointerId);
    } catch {
    }
    window.addEventListener("pointermove", W, { passive: !1 }), window.addEventListener("pointerup", K), window.addEventListener("pointercancel", O), window.addEventListener("blur", O), window.addEventListener("keydown", I, !0), window.addEventListener("pagehide", O), document.addEventListener("visibilitychange", S);
  }
  function W(D) {
    if (!l || D.pointerId !== c) return;
    if (!e.enabled()) {
      O();
      return;
    }
    if (!k && Math.hypot(D.clientX - d, D.clientY - a) <= Ks) return;
    D.preventDefault(), k = !0, t.value = l.id, r.value = { item: l, x: D.clientX - y, y: D.clientY - L, width: C, height: u };
    const M = e.hit(D.clientX, D.clientY);
    if (!M) {
      T = null, o.value = "";
      return;
    }
    const N = M.element.getBoundingClientRect(), se = Us(N, D.clientX, D.clientY), J = M.item && M.item.id !== l.id && e.isFolder(M.item) && se && e.accepts(l, M.item.id);
    if (M.container || J) {
      const pe = J ? M.item.id : M.parentId;
      if (!e.accepts(l, pe)) {
        T = null, o.value = "";
        return;
      }
      T = pe, E = !0, o.value = pe;
      return;
    }
    if (!e.accepts(l, M.parentId)) {
      T = null, o.value = "";
      return;
    }
    o.value = "", T = M.parentId, E = !1;
    const ae = e.parentOf(l), fe = [...n.value[M.parentId] || e.items(M.parentId)], We = fe.findIndex((pe) => pe.id === l.id), Pe = M.item ? fe.findIndex((pe) => pe.id === M.item.id) : -1;
    if (M.item && M.item.id !== l.id) {
      if (!Gs(N, D.clientX, D.clientY)) return;
      const pe = M.parentId + ":" + M.item.id, be = Date.now();
      if (pe === m && be - h < qs || Pe < 0 || We === Pe) return;
      We >= 0 && fe.splice(We, 1), fe.splice(Pe, 0, l), m = pe, h = be;
    } else if (We < 0) fe.push(l);
    else return;
    n.value = {
      ...ae === M.parentId ? {} : { [ae]: e.items(ae).filter((pe) => pe.id !== l.id) },
      [M.parentId]: fe
    };
  }
  async function K(D) {
    if (D.pointerId !== c) return;
    k && W(D);
    const M = l, N = T, se = k && !!M && !!N && e.enabled(), J = N && !E ? n.value[N] : void 0, ae = M && J ? J.findIndex((be) => be.id === M.id) + 1 : 0, fe = J && ae > 0 ? J[ae]?.id : void 0, We = E ? N !== (M && e.parentOf(M)) : !!J, Pe = n.value, pe = !E && !fe;
    if (O(), se && We) {
      n.value = Pe;
      try {
        await e.commit(M, N, fe, pe);
      } finally {
        n.value = {};
      }
    } else
      n.value = {};
  }
  function R() {
    return k || Date.now() < w;
  }
  return Lt(O), { start: f, cancel: O, activeId: t, overFolder: o, previews: n, ghost: r, suppressClick: R };
}
function En(e) {
  return "bookmarkBoardIcon:" + e;
}
function sc(e) {
  try {
    return localStorage.getItem(En(e)) || "";
  } catch {
    return "";
  }
}
function Ui(e) {
  try {
    localStorage.removeItem(En(e));
  } catch {
  }
}
function rc(e) {
  if (!e || e.length > 2 * 1024 * 1024) throw new Error("头像为空或超过2MiB。");
  if (/^data:image\/(?:png|jpeg|gif|webp|svg\+xml);base64,[A-Za-z0-9+/=\s]+$/.test(e)) return e;
  try {
    const t = new URL(e);
    if (["https:", "http:"].includes(t.protocol) && !t.username && !t.password) return e;
  } catch {
  }
  throw new Error("请使用图片文件或不含账号密码的HTTP(S)图片地址。");
}
function Gi(e) {
  const t = (e.title || "").replace(/[\s_-]/g, "").toLowerCase();
  return /^(?:工作区|工作區|工作空间|工作空間|(?:microsoft)?edge工作区|(?:microsoft)?edgeworkspaces?|workspaces?)$/.test(t);
}
function sn(e) {
  return e.title ? e.title : e.id === "1" ? "书签栏" : e.id === "2" ? "其他书签" : e.id === "3" ? "移动设备书签" : "未命名文件夹";
}
function ac(e) {
  const t = /* @__PURE__ */ new Map();
  function o(r, l) {
    const c = r.title || "未命名文件夹", d = [...l, c], a = {
      kind: "folder",
      id: r.id,
      parentId: r.parentId,
      title: c,
      path: d.join(" / "),
      items: [],
      preview: [],
      count: 0
    };
    t.set(r.id, a);
    for (const y of r.children || [])
      if (y.url) {
        const L = {
          kind: "link",
          id: y.id,
          parentId: r.id,
          title: y.title || y.url,
          url: y.url,
          customIcon: sc(y.id)
        };
        a.items.push(L), a.count++, a.preview.length < 9 && a.preview.push(L);
      } else {
        const L = o(y, d);
        a.items.push(L), a.count += L.count, a.preview.push(...L.preview.slice(0, 9 - a.preview.length));
      }
    return a;
  }
  const n = [];
  for (const r of e) for (const l of r.children || []) {
    if (l.url || Gi(l)) continue;
    const c = o(l, []);
    if (!c.items.length) continue;
    const d = c.items.filter((y) => y.kind === "folder"), a = c.items.filter((y) => y.kind === "link");
    if (a.length) {
      const y = { ...c, title: d.length ? "未分组书签" : c.title, items: a };
      t.set(c.id, y), d.unshift(y);
    }
    n.push({ id: l.id, title: c.title, sections: d });
  }
  return { sources: n, folders: t };
}
function xe(e) {
  return new Promise((t, o) => {
    const n = setTimeout(() => o(new Error("书签操作结果未确认，请刷新核对，不要重复提交。")), 1e4);
    try {
      e((r) => {
        const l = !!chrome.runtime?.lastError;
        clearTimeout(n), l ? o(new Error("浏览器书签操作失败，请刷新核对。")) : t(r);
      });
    } catch {
      clearTimeout(n), o(new Error("浏览器书签接口不可用。"));
    }
  });
}
function lc() {
  return typeof chrome > "u" || !chrome.bookmarks?.getTree ? Promise.reject(new Error("当前页面无法读取浏览器书签，请在扩展新标签页打开。")) : xe((e) => chrome.bookmarks.getTree(e));
}
function cc() {
  return new Promise((e) => {
    let t = !1;
    const o = () => {
      t || (t = !0, e());
    }, n = setTimeout(o, 32);
    typeof requestAnimationFrame == "function" && requestAnimationFrame(() => {
      clearTimeout(n), o();
    });
  });
}
async function dc(e, t) {
  if (typeof chrome > "u" || !chrome.bookmarks?.getChildren && !chrome.bookmarks?.getTree)
    return Promise.reject(new Error("当前页面无法读取浏览器书签，请在扩展新标签页打开。"));
  if (e?.({ phase: "roots", currentFolder: "根目录", scannedFolders: 0, totalFolders: 0, scannedBookmarks: 0 }), typeof chrome.bookmarks?.getChildren != "function") {
    const C = await lc();
    let u = 0, k = 0;
    const w = (m) => {
      for (const h of m)
        h.url ? k++ : (h.id !== "0" && u++, h.children && w(h.children));
    };
    return w(C), e?.({
      phase: "projecting",
      currentFolder: sn(C[0]?.children?.[0] || { id: "1" }),
      scannedFolders: u,
      totalFolders: u,
      scannedBookmarks: k
    }), C;
  }
  const o = await xe((C) => chrome.bookmarks.getChildren("0", C)) || [];
  if (t?.()) return [];
  const n = [], r = [];
  for (const C of o) {
    if (t?.()) return [];
    if (C.url) {
      n.push(C);
      continue;
    }
    const u = { ...C, children: [] };
    n.push(u), Gi(u) || r.push({ node: u, path: sn(u) });
  }
  let l = 0, c = r.length, d = 0, a = Date.now();
  const y = async (C, u = "folders", k = !1) => {
    e?.({
      phase: u,
      currentFolder: C,
      scannedFolders: l,
      totalFolders: Math.max(c, l),
      scannedBookmarks: d
    }), (k || Date.now() - a >= 16) && (a = Date.now(), await cc());
  };
  await y(r[0]?.path || "书签根目录", "folders", !0);
  let L = r;
  for (; L.length > 0; ) {
    if (t?.()) return [];
    const C = [];
    let u = 0;
    const k = Math.min(6, L.length);
    async function w() {
      for (; u < L.length; ) {
        if (t?.()) return;
        const m = L[u++];
        let h = [];
        try {
          h = await xe((E) => chrome.bookmarks.getChildren(m.node.id, E)) || [];
        } catch (E) {
          const $ = E instanceof Error ? E.message : "";
          if (!/未确认|不可用/.test($)) h = [];
          else throw E;
        }
        if (t?.()) return;
        const T = [];
        for (const E of h)
          if (E.url)
            d++, T.push(E);
          else {
            const $ = { ...E, children: [] };
            T.push($), C.push({ node: $, path: `${m.path} / ${sn($)}` }), c++;
          }
        m.node.children = T, l++, await y(m.path, "folders");
      }
    }
    await Promise.all(Array.from({ length: k }, () => w())), L = C;
  }
  return t?.() ? [] : (await y("正在整理书签视图…", "projecting", !0), [{ id: "0", title: "", children: n }]);
}
async function uc(e, t, o, n = !1, r) {
  const l = await xe((u) => chrome.bookmarks.get(e, u)), c = await xe((u) => chrome.bookmarks.get(t, u)), d = l[0];
  if (!d?.parentId || d.parentId === "0" || !c[0] || c[0].url || t === "0") throw new Error("书签或目标文件夹已变化，或是浏览器固定目录，请刷新后再移动。");
  if (r && d.parentId !== r) throw new Error("该节点已被其他页面移动，请刷新核对后再操作。");
  if (!d.url) {
    let u = c[0];
    const k = /* @__PURE__ */ new Set();
    for (; u; ) {
      if (u.id === e) throw new Error("不能把文件夹移入自身或子文件夹。");
      if (!u.parentId) break;
      if (k.has(u.id)) throw new Error("目录结构异常，请刷新核对。");
      k.add(u.id), u = (await xe((w) => chrome.bookmarks.get(u.parentId, w)))[0];
    }
  }
  let a;
  if (o) {
    if (o === e) return;
    const u = (await xe((k) => chrome.bookmarks.get(o, k)))[0];
    if (!u || u.parentId !== t || u.index === void 0) throw new Error("目标书签已变化，请刷新后再移动。");
    a = u.index, d.parentId === t && d.index !== void 0 && d.index < a && a--;
  } else if (d.parentId === t) {
    if (!n) return;
    const u = await xe((k) => chrome.bookmarks.getChildren(t, k));
    if (a = Math.max(0, u.length - 1), d.index === a) return;
  }
  const y = await xe((u) => chrome.bookmarks.move(e, { parentId: t, ...a === void 0 ? {} : { index: a } }, u));
  if (y?.id !== e || y.parentId !== t) throw new Error("移动结果未确认，请刷新核对，不要重复提交。");
  const L = await xe((u) => chrome.bookmarks.getChildren(t, u)), C = L.findIndex((u) => u.id === e);
  if (C < 0 || (o ? L[C + 1]?.id !== o : C !== L.length - 1))
    throw new Error("书签排列结果未确认，请刷新核对，不要重复提交。");
}
function pc(e) {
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
function to(e) {
  const t = e.trim();
  if (!t || t.length > 100) throw new Error("名称不能为空，且最多100个字符。");
  return t;
}
function An(e) {
  const t = e.trim();
  try {
    const o = new URL(t);
    if (!["http:", "https:"].includes(o.protocol) || o.username || o.password) throw new Error();
  } catch {
    throw new Error("请填写不含账号密码的 HTTP(S) 网址。");
  }
  return t;
}
async function Bn(e) {
  const t = (await xe((o) => chrome.bookmarks.get(e, o)))[0];
  if (!t?.parentId || t.parentId === "0") throw new Error("浏览器固定目录不能修改。");
  return t;
}
async function mc(e, t, o) {
  const n = t === "title" ? to(o) : An(o), r = await Bn(e.id), l = t === "title" ? r.title || r.url || "未命名文件夹" : r.url, c = t === "title" ? e.title : e.kind === "link" ? e.url : void 0;
  if (l !== c || t === "url" && !r.url) throw new Error("该字段已在其他页面修改，请刷新核对后再编辑。");
  const d = await xe((a) => chrome.bookmarks.update(e.id, { [t]: n }, a));
  if (d?.id !== e.id || d[t] !== n) throw new Error("保存结果未确认，请刷新核对，不要重复提交。");
  return n;
}
async function ph(e, t) {
  const o = rc(t);
  if ((await Bn(e.id)).url !== e.url) throw new Error("网站网址已变化，请刷新后重新选择头像。");
  const r = En(e.id);
  if ((localStorage.getItem(r) || "") !== (e.customIcon || "")) throw new Error("头像已在其他页面修改，请刷新核对。");
  if (localStorage.setItem(r, o), localStorage.getItem(r) !== o) throw new Error("头像保存未确认，请刷新核对，不要重复提交。");
}
function qi(e) {
  return JSON.stringify(e.kind === "link" ? [e.id, e.title, e.url] : [e.id, e.title, e.items.map(qi)]);
}
function Yi(e) {
  return JSON.stringify(e.url ? [e.id, e.title || e.url, e.url] : [e.id, e.title || "未命名文件夹", (e.children || []).map(Yi)]);
}
async function hc(e) {
  const t = await Bn(e.id), o = (await xe((r) => chrome.bookmarks.getSubTree(e.id, r)))[0];
  if (!o || qi(e) !== Yi(o)) throw new Error("书签内容已变化，已拒绝删除，请刷新核对后重新确认。");
  if (await xe((r) => e.kind === "folder" ? chrome.bookmarks.removeTree(e.id, r) : chrome.bookmarks.remove(e.id, r)), (await xe((r) => chrome.bookmarks.getChildren(t.parentId, r))).some((r) => r.id === e.id)) throw new Error("删除结果未确认，请刷新核对，不要重复提交。");
  e.kind === "link" && Ui(e.id);
}
async function fc(e, t) {
  const o = to(t), n = (await xe((l) => chrome.bookmarks.get(e, l)))[0];
  if (!n || n.url || e === "0") throw new Error("无法在该位置创建文件夹，请刷新核对。");
  const r = await xe((l) => chrome.bookmarks.create({ parentId: e, title: o }, l));
  if (!r?.id || r.parentId !== e || r.title !== o) throw new Error("创建结果未确认，请刷新核对，不要重复提交。");
  return r;
}
async function mh(e, t, o) {
  const n = to(t), r = An(o), l = (await xe((d) => chrome.bookmarks.get(e, d)))[0];
  if (!l || l.url || e === "0") throw new Error("无法在该分类下添加网站，请刷新核对。");
  const c = await xe((d) => chrome.bookmarks.create({ parentId: e, title: n, url: r }, d));
  if (!c?.id || c.parentId !== e || c.url !== r) throw new Error("添加结果未确认，请刷新核对，不要重复提交。");
  return c;
}
const Do = "bookmarkBoardFolderSize:", _t = "bookmarkFolderSizesV1", gc = /^(?:书签栏|收藏夹栏|bookmarks bar|favorites bar|书签|bookmarks|其他书签|其他收藏夹|other bookmarks|移动设备书签|mobile bookmarks)\s*\/\s*/i;
function oo(e) {
  return e ? e.split("/").map((t) => t.trim()).filter(Boolean).join(" / ") : "";
}
function ci(e) {
  return e.replace(gc, "").trim();
}
function vc(e, t) {
  if (!t || typeof t != "object") return null;
  const o = oo(e.path);
  if (o) {
    const n = t[o];
    if (n === "large" || n === "small") return n;
    const r = ci(o).toLowerCase();
    for (const [l, c] of Object.entries(t)) {
      if (c !== "large" && c !== "small") continue;
      const d = oo(l);
      if (d === o || r && ci(d).toLowerCase() === r) return c;
    }
  }
  return null;
}
function rn(e, t, o) {
  const n = {};
  if (e && typeof e == "object")
    for (const [l, c] of Object.entries(e)) {
      const d = oo(l);
      d && (c === "large" || c === "small") && (n[d] = c);
    }
  const r = oo(t);
  return r && (o === "large" ? n[r] = "large" : delete n[r]), n;
}
function yc(e, t) {
  if (!e) return null;
  try {
    const o = e.getItem(`${Do}${t}`);
    if (o === "large" || o === "small") return o;
  } catch {
  }
  return null;
}
function di(e, t, o) {
  if (!e) throw new Error("Storage unavailable");
  e.setItem(`${Do}${t}`, o);
}
function ui(e, t, o, n) {
  const r = {};
  for (const [l, c] of e) {
    const d = yc(t, l);
    if (d === "large") {
      r[l] = "large";
      continue;
    }
    if (d === "small") continue;
    const a = vc(c, n);
    if (a === "large") {
      r[l] = "large";
      continue;
    }
    a !== "small" && o?.[c.title] === "large" && (r[l] = "large");
  }
  return r;
}
function an(e) {
  const t = { group: "", positions: /* @__PURE__ */ Object.create(null) };
  try {
    const o = JSON.parse(e || "null");
    if (!o || typeof o != "object") return t;
    typeof o.group == "string" && (t.group = o.group);
    for (const [n, r] of Object.entries(o.positions || {})) {
      const l = r;
      !l || !Number.isFinite(l.top) || l.top < 0 || (t.positions[n] = {
        top: l.top,
        ...typeof l.anchor == "string" ? { anchor: l.anchor } : {},
        ...Number.isFinite(l.offset) ? { offset: l.offset } : {}
      });
    }
  } catch {
  }
  return t;
}
function wc(e) {
  const t = /* @__PURE__ */ new Map();
  for (const o of e)
    o.group && t.set(o.group, (t.get(o.group) || 0) + 1);
  return [...t].map(([o, n]) => ({ name: o, count: n }));
}
function bc(e, t) {
  return Math.max(0, t !== void 0 && e.offset !== void 0 ? t - e.offset : e.top);
}
const kc = ["disabled", "aria-expanded"], _c = {
  key: 0,
  class: "lw-select-icon"
}, xc = {
  key: 0,
  class: "lw-select-groups",
  role: "group",
  "aria-label": "按厂商浏览"
}, Sc = ["aria-pressed"], Cc = ["aria-pressed", "onClick"], Tc = {
  key: 0,
  class: "lw-select-empty"
}, $c = ["disabled", "data-select-value", "title", "aria-selected", "onClick"], Ic = { class: "lw-item-content" }, Lc = {
  key: 0,
  class: "lw-item-icon"
}, Mc = { class: "lw-item-text" }, Ec = {
  key: 0,
  class: "lw-item-check"
}, Ac = /* @__PURE__ */ re({
  __name: "CustomSelect",
  props: {
    modelValue: {},
    options: {},
    placeholder: { default: "请选择…" },
    disabled: { type: Boolean, default: !1 },
    size: { default: "md" },
    grouped: { type: Boolean },
    memoryKey: {}
  },
  emits: ["update:modelValue", "change"],
  setup(e, { emit: t }) {
    const o = e, n = t, r = z(!1), l = z(null), c = z(null), d = z("");
    let a = an(null), y = !1;
    function L() {
      try {
        a = an(o.memoryKey ? localStorage.getItem(o.memoryKey) : null);
      } catch {
        a = an(null);
      }
      d.value = a.group;
    }
    L();
    function C(f = o.memoryKey) {
      const W = c.value;
      if (!W || !y) return;
      const K = [...W.querySelectorAll("[data-select-value]")], R = W.getBoundingClientRect().top, D = K.find((M) => M.getBoundingClientRect().bottom > R);
      if (a.group = d.value, a.positions[d.value] = {
        top: W.scrollTop,
        anchor: D?.dataset.selectValue,
        offset: D ? D.getBoundingClientRect().top - R : void 0
      }, f)
        try {
          localStorage.setItem(f, JSON.stringify(a));
        } catch {
        }
    }
    async function u() {
      y = !1, await st();
      const f = c.value;
      if (!r.value || !f) return;
      const W = [...f.querySelectorAll("[data-select-value]")], K = a.positions[d.value], R = W.find((M) => M.dataset.selectValue === (K?.anchor ?? String(o.modelValue))), D = R ? R.getBoundingClientRect().top - f.getBoundingClientRect().top + f.scrollTop : void 0;
      f.scrollTop = K ? bc(K, D) : Math.max(0, (D ?? 0) - f.clientHeight / 2), y = T.value.length > 0;
    }
    function k() {
      C(), r.value = !1;
    }
    async function w(f) {
      f !== d.value && (C(), d.value = f, await u(), C());
    }
    const m = q(() => o.options.map((f) => typeof f == "object" && f !== null ? f : { value: f, label: String(f) })), h = q(() => o.grouped ? wc(m.value) : []), T = q(() => d.value && o.grouped ? m.value.filter((f) => f.group === d.value) : m.value);
    Ke(() => o.memoryKey, (f, W) => {
      C(W), L(), r.value && u();
    }), Ke(m, () => {
      d.value && h.value.length && !h.value.some((f) => f.name === d.value) && (d.value = ""), r.value && u();
    }, { flush: "post" }), Lt(() => C());
    const E = q(() => m.value.find((f) => String(f.value) === String(o.modelValue))), $ = q(() => E.value?.label ?? o.placeholder);
    function A() {
      if (!o.disabled) {
        if (r.value) {
          k();
          return;
        }
        m.value.length && d.value && !h.value.some((f) => f.name === d.value) && (d.value = ""), r.value = !0, u();
      }
    }
    function O(f) {
      f.disabled || o.disabled || (k(), String(f.value) !== String(o.modelValue) && (n("update:modelValue", f.value), n("change", f.value)));
    }
    function I(f) {
      !r.value || !l.value || l.value.contains(f.target) || k();
    }
    function S(f) {
      r.value && f.key === "Escape" && k();
    }
    return Fe(() => {
      document.addEventListener("pointerdown", I, !0), window.addEventListener("keydown", S);
    }), mt(() => {
      document.removeEventListener("pointerdown", I, !0), window.removeEventListener("keydown", S);
    }), (f, W) => (p(), b("div", {
      ref_key: "containerRef",
      ref: l,
      class: te(["lw-custom-select", [`size-${e.size}`, { "is-open": r.value, "is-disabled": e.disabled }]])
    }, [
      i("button", {
        type: "button",
        class: "lw-select-trigger",
        disabled: e.disabled,
        "aria-expanded": r.value,
        onClick: A
      }, [
        E.value?.icon ? (p(), b("span", _c, v(E.value.icon), 1)) : P("", !0),
        i("span", {
          class: te(["lw-select-label", { "is-placeholder": !E.value }])
        }, v($.value), 3),
        W[2] || (W[2] = i("span", {
          class: "lw-select-chevron",
          "aria-hidden": "true"
        }, "▾", -1))
      ], 8, kc),
      r.value ? (p(), b("div", {
        key: 0,
        class: te(["lw-select-dropdown", { "is-grouped": e.grouped }])
      }, [
        h.value.length ? (p(), b("div", xc, [
          i("button", {
            type: "button",
            "aria-pressed": !d.value,
            onClick: W[0] || (W[0] = (K) => w(""))
          }, "全部 · " + v(m.value.length), 9, Sc),
          (p(!0), b(Q, null, Se(h.value, (K) => (p(), b("button", {
            key: K.name,
            type: "button",
            "aria-pressed": d.value === K.name,
            onClick: (R) => w(K.name)
          }, v(K.name) + " · " + v(K.count), 9, Cc))), 128))
        ])) : P("", !0),
        i("div", {
          ref_key: "listRef",
          ref: c,
          class: "lw-select-list",
          role: "listbox",
          onScrollPassive: W[1] || (W[1] = (K) => C())
        }, [
          T.value.length ? P("", !0) : (p(), b("div", Tc, " 暂无可用选项 ")),
          (p(!0), b(Q, null, Se(T.value, (K) => (p(), b("button", {
            key: String(K.value),
            type: "button",
            class: te(["lw-select-item", {
              "is-active": String(K.value) === String(e.modelValue),
              "is-disabled": K.disabled
            }]),
            disabled: K.disabled,
            "data-select-value": String(K.value),
            title: K.label,
            role: "option",
            "aria-selected": String(K.value) === String(e.modelValue),
            onClick: (R) => O(K)
          }, [
            i("span", Ic, [
              K.icon ? (p(), b("span", Lc, v(K.icon), 1)) : P("", !0),
              i("span", Mc, v(K.label), 1)
            ]),
            String(K.value) === String(e.modelValue) ? (p(), b("span", Ec, "✓")) : P("", !0)
          ], 10, $c))), 128))
        ], 544)
      ], 2)) : P("", !0)
    ], 2));
  }
}), Xi = /* @__PURE__ */ Oe(Ac, [["__scopeId", "data-v-24f4c9d8"]]), Bc = {
  class: "launcher-page-tabs bookmark-section-tabs",
  "aria-label": "书签板块",
  role: "tablist"
}, Pc = ["data-bookmark-section", "aria-selected", "disabled", "title", "onClick", "onContextmenu"], Dc = {
  key: 0,
  class: "bookmark-board-tools"
}, Rc = {
  key: 1,
  class: "bookmark-board-status",
  role: "status"
}, Oc = ["data-bookmark-drop", "aria-busy"], Wc = {
  key: 0,
  class: "bookmark-board-progress-center",
  role: "status",
  "aria-live": "polite"
}, Nc = { class: "bookmark-progress-card" }, Fc = { class: "bookmark-progress-head" }, Hc = { class: "bookmark-progress-pct" }, zc = ["aria-valuenow", "aria-label"], jc = ["title"], Vc = { class: "bookmark-progress-counts" }, Kc = {
  key: 1,
  class: "bookmark-board-empty"
}, Uc = ["data-bookmark-drop"], Gc = {
  key: 1,
  class: "bookmark-board-empty"
}, qc = {
  key: 1,
  class: "launcher-link"
}, Yc = /* @__PURE__ */ re({
  __name: "BookmarkBoard",
  props: {
    headerTarget: {}
  },
  emits: ["busy"],
  setup(e, { emit: t }) {
    const o = Z(() => import("./BookmarkFolderDialog-CdzCSVR9.js")), n = Z(() => import("./BookmarkBoardMenu-DG_-vsw1.js")), r = e, l = t, c = z(null);
    function d() {
      if (!W || c.value || typeof document > "u") return;
      const _ = r.headerTarget ? document.querySelector(r.headerTarget) : null;
      _ && (c.value = _);
    }
    const a = Ht({ sources: [], folders: /* @__PURE__ */ new Map() }), y = z(""), L = z(""), C = z(""), u = z(60), k = z(60), w = z(!1), m = z(!1), h = z(!1), T = z(""), E = z(""), $ = z({
      phase: "roots",
      currentFolder: "",
      scannedFolders: 0,
      totalFolders: 0,
      scannedBookmarks: 0
    }), A = q(() => {
      const { phase: _, scannedFolders: x, totalFolders: B } = $.value;
      return _ === "projecting" ? 100 : B <= 0 ? _ === "roots" ? 5 : 15 : Math.max(8, Math.min(99, Math.round(x / B * 100)));
    }), O = Ht({}), I = Ht(null), S = z(null);
    let f = 0, W = !0, K = !1, R, D = () => {
    };
    const M = q(() => a.value.sources.map((_) => ({
      value: _.id,
      label: _.title,
      icon: "🔖"
    }))), N = q(() => a.value.sources.find((_) => _.id === y.value)), se = q(() => N.value?.sections || []), J = q(() => se.value.find((_) => _.id === L.value)), ae = q(() => a.value.folders.get(C.value)), fe = q(() => T.value || (m.value && a.value.sources.length ? "正在同步最新书签…" : E.value)), We = q(() => h.value || m.value || w.value);
    function Pe(_, x) {
      if (!x || x === "0" || !a.value.folders.has(x) || !_.parentId || _.parentId === "0") return !1;
      if (_.kind === "link") return !0;
      const B = /* @__PURE__ */ new Set();
      for (let j = a.value.folders.get(x); j; j = j.parentId ? a.value.folders.get(j.parentId) : void 0) {
        if (j.id === _.id || B.has(j.id)) return !1;
        B.add(j.id);
      }
      return !0;
    }
    const pe = q(() => {
      const _ = new Map(a.value.folders);
      for (const x of a.value.folders.values()) for (const B of x.items) _.set(B.id, B);
      return _;
    });
    function be(_) {
      return pe.value.get(_);
    }
    function yt(_, x) {
      const B = document.elementsFromPoint(_, x);
      if (B.some((Le) => Le.closest(".bookmark-board-menu"))) return null;
      const j = B.map((Le) => Le.closest("[data-bookmark-section]")).find(Boolean);
      if (j) return { parentId: j.dataset.bookmarkSection, element: j, container: !0 };
      const $e = B.map((Le) => Le.closest("[data-bookmark-node]")).find(Boolean), Ie = $e?.closest("[data-bookmark-grid]") || B.map((Le) => Le.closest("[data-bookmark-grid], [data-bookmark-drop]")).find(Boolean);
      return Ie ? { parentId: Ie.dataset.bookmarkGrid || Ie.dataset.bookmarkDrop, element: $e || Ie, item: $e ? be($e.dataset.bookmarkNode) : void 0 } : null;
    }
    function Te() {
      return h.value || I.value && S.value?.canDismiss === !1 ? !1 : (I.value = null, !0);
    }
    const ce = ic({
      enabled: () => !We.value,
      parentOf: (_) => _.parentId || "",
      items: (_) => a.value.folders.get(_)?.items || [],
      isFolder: (_) => _.kind === "folder",
      accepts: Pe,
      hit: yt,
      beforeStart: Te,
      commit: async (_, x, B, j) => {
        try {
          await Fn(_, x, B, j);
        } catch {
        }
      }
    }), He = ce.activeId, Ee = ce.overFolder, Ue = ce.ghost, io = ce.previews, wt = q(() => J.value ? io.value[J.value.id] || J.value.items : []), Mt = q(() => ae.value ? io.value[ae.value.id] || ae.value.items : []), ts = q(() => {
      const _ = I.value?.item;
      return _ ? se.value.filter((x) => x.id !== _.parentId && Pe(_, x.id)).map((x) => ({ id: x.id, title: x.title, disabled: !1 })) : [];
    }), os = q(() => {
      const _ = I.value?.item?.parentId ? a.value.folders.get(I.value.item.parentId) : void 0;
      return _?.parentId && _.parentId !== "0" ? _.parentId : void 0;
    });
    function Wo(_) {
      h.value || !Te() || (ce.cancel(), L.value = _, C.value = "", u.value = 60);
    }
    function ns() {
      Wo(N.value?.sections[0]?.id || se.value[0]?.id || "");
    }
    function No(_) {
      h.value || !Te() || (ce.cancel(), C.value = _.id, k.value = 60);
    }
    function Fo() {
      !h.value && !I.value && (ce.cancel(), C.value = "");
    }
    function is() {
      const _ = ae.value?.parentId, x = _ ? a.value.folders.get(_) : void 0;
      !x || x.id === L.value ? Fo() : No(x);
    }
    function Dn(_, x) {
      if (ce.suppressClick() || h.value) {
        x.preventDefault();
        return;
      }
      if (_.kind === "folder") {
        No(_);
        return;
      }
      if (nt.isEditingShortcuts) {
        x.preventDefault(), nt.handleLinkSelection({ id: _.id, title: _.title, url: _.url });
        return;
      }
      try {
        if (["http:", "https:", "ftp:", "file:"].includes(new URL(_.url).protocol)) return;
      } catch {
      }
      x.preventDefault(), E.value = "该书签网址无效，请右键编辑。";
    }
    function Ho(_, x, B, j = !1) {
      B.preventDefault(), B.stopPropagation(), !(h.value || !Te()) && (ce.cancel(), !(_ && (!_.parentId || _.parentId === "0")) && (I.value = { item: _, parentId: x, x: B.clientX, y: B.clientY, section: j }));
    }
    function Rn(_, x) {
      x.target.closest("[data-bookmark-node], button, input, .launcher-folder-title-box") || !_ || _ === "0" || !a.value.folders.has(_) || Ho(void 0, _, x);
    }
    function On(_, x) {
      Ho(_, _.parentId || "", x);
    }
    let so = {};
    function Wn(_) {
      so = _;
      try {
        typeof localStorage < "u" && localStorage.setItem(_t, JSON.stringify(_));
      } catch {
      }
      try {
        typeof chrome < "u" && chrome.storage?.local?.set && chrome.storage.local.set({ [_t]: _ });
      } catch {
      }
    }
    function Nn(_, x) {
      if (!_) return;
      const B = rn(so, _, x);
      Wn(B);
    }
    function ss(_) {
      const x = O.value[_] === "large" ? "small" : "large";
      try {
        di(localStorage, _, x), O.value = { ...O.value, [_]: x }, Nn(a.value.folders.get(_)?.path, x);
      } catch {
        E.value = "文件夹大小保存失败。";
      }
    }
    async function rs() {
      let _;
      try {
        const x = typeof localStorage < "u" ? localStorage.getItem(_t) : null;
        if (x) {
          const B = JSON.parse(x);
          B && typeof B == "object" && !Array.isArray(B) && (_ = B);
        }
      } catch {
      }
      try {
        if (typeof chrome > "u" || !chrome.storage?.local?.get) return { syncedFolderSizes: _ };
        const x = await Promise.race([
          new Promise((j) => {
            try {
              chrome.storage.local.get(["quickLinkGroupSizes", _t], ($e) => j($e));
            } catch {
              j(void 0);
            }
          }),
          new Promise((j) => setTimeout(() => j(void 0), 300))
        ]), B = x?.[_t];
        return {
          quickLinkGroupSizes: x?.quickLinkGroupSizes,
          syncedFolderSizes: B && typeof B == "object" && !Array.isArray(B) ? B : _
        };
      } catch {
        return { syncedFolderSizes: _ };
      }
    }
    async function zo() {
      await jo();
    }
    async function jo(_ = !1) {
      if (h.value) return;
      if (m.value && a.value.sources.length) {
        K = !0;
        return;
      }
      _ || ce.cancel();
      const x = ++f;
      K = !1, m.value = !0, T.value = "", $.value = { phase: "roots", currentFolder: "根目录", scannedFolders: 0, totalFolders: 0, scannedBookmarks: 0 };
      try {
        const [B, j] = await Promise.all([
          dc(
            ($e) => {
              W && x === f && ($.value = $e);
            },
            () => !W || x !== f
          ),
          rs()
        ]);
        if (W && x === f) {
          a.value = ac(B), a.value.sources.some((me) => me.id === y.value) || (y.value = a.value.sources.find((me) => me.id === "1")?.id || a.value.sources[0]?.id || ""), se.value.some((me) => me.id === L.value) || (L.value = se.value[0]?.id || "", C.value = ""), a.value.folders.has(C.value) || (C.value = "");
          const $e = new Set(a.value.folders.keys()), Ie = ui(
            a.value.folders.entries(),
            typeof localStorage > "u" ? void 0 : localStorage,
            j.quickLinkGroupSizes,
            j.syncedFolderSizes
          );
          O.value = Ie;
          const Le = rn(j.syncedFolderSizes, "", "small");
          let de = !1;
          for (const [me, ke] of Object.entries(Ie))
            if (ke === "large") {
              const _e = oo(a.value.folders.get(me)?.path);
              _e && Le[_e] !== "large" && (Le[_e] = "large", de = !0);
            }
          so = Le, de && Wn(Le), w.value = !1;
          try {
            const me = new Set($e);
            for (const ke of a.value.folders.values())
              for (const _e of ke.items) me.add(_e.id);
            for (let ke = localStorage.length - 1; ke >= 0; ke--) {
              const _e = localStorage.key(ke);
              if (_e?.startsWith(Do)) {
                const Ko = _e.slice(Do.length);
                $e.has(Ko) || localStorage.removeItem(_e);
              } else if (_e?.startsWith("bookmarkBoardIcon:")) {
                const Ko = _e.slice(18);
                me.has(Ko) || localStorage.removeItem(_e);
              }
            }
          } catch {
          }
        }
      } catch (B) {
        W && x === f && (T.value = B instanceof Error ? B.message : "书签读取失败。", _ && (w.value = !0));
      } finally {
        W && x === f && (m.value = !1, K && !h.value && !w.value && (K = !1, Vo()));
      }
    }
    function Vo() {
      if (!(h.value || w.value)) {
        if (m.value) {
          K = !0;
          return;
        }
        clearTimeout(R), R = setTimeout(() => {
          He.value || m.value ? Vo() : zo();
        }, 180);
      }
    }
    async function ro(_, x = !1) {
      if (We.value) throw new Error("正在操作或结果未确认，请刷新核对后再操作。");
      x || ce.cancel(), clearTimeout(R), ++f, m.value = !1, h.value = !0, l("busy", !0), T.value = "", E.value = "";
      try {
        return await _();
      } catch (B) {
        throw W && (w.value = !0, E.value = "", T.value = B instanceof Error ? B.message : "保存失败，请刷新核对。"), B;
      } finally {
        h.value = !1, l("busy", !1), W && !w.value && await jo(x);
      }
    }
    function Fn(_, x, B, j) {
      return Pe(_, x) ? ro(() => uc(_.id, x, B, j, _.parentId), !0) : Promise.reject(new Error("不能移入自身、子文件夹或浏览器固定根目录。"));
    }
    function as(_, x, B) {
      try {
        B = x === "title" ? to(B) : An(B);
      } catch (j) {
        return Promise.reject(j);
      }
      return ro(() => mc(_, x, B));
    }
    function Hn(_) {
      for (const x of _.items)
        x.kind === "link" ? Ui(x.id) : Hn(x);
    }
    function ls(_, x, B = "small") {
      try {
        x = to(x);
      } catch (j) {
        return Promise.reject(j);
      }
      return ro(async () => {
        const j = await fc(_, x);
        if (B === "large") {
          try {
            di(localStorage, j.id, "large");
          } catch {
          }
          const $e = a.value.folders.get(_)?.path, Ie = $e ? `${$e} / ${j.title || x}` : j.title || x;
          Nn(Ie, "large");
        }
        return j.title || x;
      });
    }
    function cs(_) {
      return ro(async () => {
        await hc(_), _.kind === "folder" && Hn(_);
      });
    }
    async function zn(_, x) {
      a.value.sources.length || await jo();
      let B, j = "";
      for (const [de, me] of a.value.folders.entries()) {
        const ke = me.items.find(
          (_e) => _ && String(_e.id) === String(_) || x && _e.kind === "link" && _e.url === x
        );
        if (ke) {
          B = ke, j = de;
          break;
        }
      }
      if (!B && _ && a.value.folders.has(_) && (B = a.value.folders.get(_), j = B?.parentId || ""), !B) return !1;
      let $e = j, Ie = "", Le = "";
      for (const de of a.value.sources) {
        const me = de.sections.find((ke) => ke.id === $e);
        if (me) {
          Ie = me.id, Le = de.id;
          break;
        }
      }
      if (!Ie && $e) {
        let de = a.value.folders.get($e);
        for (; de && de.parentId && de.parentId !== "0"; ) {
          for (const me of a.value.sources) {
            const ke = me.sections.find((_e) => _e.id === de.id);
            if (ke) {
              Ie = ke.id, Le = me.id;
              break;
            }
          }
          if (Ie) break;
          de = a.value.folders.get(de.parentId);
        }
      }
      return Le && y.value !== Le && (y.value = Le), Ie && L.value !== Ie && Wo(Ie), j && j !== Ie && a.value.folders.has(j) ? No(a.value.folders.get(j)) : Fo(), setTimeout(() => {
        let de = null;
        if (B?.id) {
          const me = typeof CSS < "u" && typeof CSS.escape == "function" ? CSS.escape(String(B.id)) : String(B.id);
          de = document.querySelector(`[data-bookmark-node="${me}"]`);
        }
        if (!de && x) {
          const me = document.querySelectorAll(".bookmark-board a[href]");
          for (const ke of Array.from(me))
            if (ke.getAttribute("href") === x || ke.href === x) {
              de = ke;
              break;
            }
        }
        de && (de.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" }), de.classList.remove("launcher-locate-highlight"), de.offsetWidth, de.classList.add("launcher-locate-highlight"), setTimeout(() => {
          de?.classList.remove("launcher-locate-highlight");
        }, 3200));
      }, 140), !0;
    }
    function jn(_) {
      const x = _;
      zn(x.detail?.nodeId, x.detail?.url);
    }
    function Vn(_) {
      const x = _.detail;
      if (x && Object.hasOwn(x, _t) && a.value.folders.size) {
        const B = x[_t];
        so = rn(B, "", "small"), O.value = ui(
          a.value.folders.entries(),
          typeof localStorage > "u" ? void 0 : localStorage,
          void 0,
          B
        );
      }
    }
    return Fe(() => {
      d(), c.value || st(d), D = pc(Vo), window.addEventListener("logicweaver:locate-bookmark", jn), window.addEventListener("logicweaver:sync-restored", Vn), zo().then(() => {
        if (d(), ao.timestamp && Date.now() - ao.timestamp < 4e3) {
          const { nodeId: _, url: x } = ao;
          ao.timestamp = 0, zn(_, x);
        }
      });
    }), mt(() => {
      W = !1, ++f, D(), window.removeEventListener("logicweaver:locate-bookmark", jn), window.removeEventListener("logicweaver:sync-restored", Vn), clearTimeout(R), ce.cancel();
    }), (_, x) => (p(), b("div", {
      class: "bookmark-board",
      onPointerdown: x[8] || (x[8] = G(() => {
      }, ["stop"])),
      onContextmenu: x[9] || (x[9] = G(() => {
      }, ["stop"])),
      onWheel: x[10] || (x[10] = G(() => {
      }, ["stop"]))
    }, [
      c.value ? (p(), X(vt, {
        key: 0,
        to: c.value
      }, [
        i("div", {
          class: "bookmark-board-head",
          onPointerdown: x[1] || (x[1] = G(() => {
          }, ["stop"])),
          onContextmenu: x[2] || (x[2] = G(() => {
          }, ["stop"]))
        }, [
          i("nav", Bc, [
            (p(!0), b(Q, null, Se(se.value, (B) => (p(), b("button", {
              key: B.id,
              "data-bookmark-section": B.id,
              type: "button",
              role: "tab",
              class: te(["launcher-page-tab", { active: L.value === B.id, "drop-target": s(Ee) === B.id }]),
              "aria-selected": L.value === B.id,
              "aria-controls": "bookmark-section-panel",
              disabled: h.value,
              title: B.title,
              onClick: (j) => Wo(B.id),
              onContextmenu: G((j) => Ho(B, B.parentId || "", j, !0), ["prevent"])
            }, v(B.title), 43, Pc))), 128))
          ]),
          a.value.sources.length > 1 ? (p(), b("div", Dc, [
            oe(Xi, {
              modelValue: y.value,
              "onUpdate:modelValue": x[0] || (x[0] = (B) => y.value = B),
              options: M.value,
              disabled: h.value || !!I.value,
              size: "xs",
              style: { width: "110px" },
              onChange: ns
            }, null, 8, ["modelValue", "options", "disabled"])
          ])) : P("", !0)
        ], 32)
      ], 8, ["to"])) : P("", !0),
      fe.value ? (p(), b("span", Rc, v(fe.value), 1)) : P("", !0),
      i("div", {
        id: "bookmark-section-panel",
        class: "launcher-page-panel bookmark-board-content",
        role: "tabpanel",
        "data-bookmark-drop": J.value?.id,
        "aria-busy": m.value || h.value,
        onContextmenu: x[4] || (x[4] = (B) => J.value && Rn(J.value.id, B))
      }, [
        m.value && !a.value.sources.length ? (p(), b("div", Wc, [
          i("div", Nc, [
            i("div", Fc, [
              x[11] || (x[11] = i("span", { class: "bookmark-progress-title" }, "正在读取书签…", -1)),
              i("span", Hc, v(A.value) + "%", 1)
            ]),
            i("div", {
              class: "bookmark-progress-track",
              role: "progressbar",
              "aria-valuenow": A.value,
              "aria-valuemin": "0",
              "aria-valuemax": "100",
              "aria-label": `正在读取书签：${$.value.currentFolder || "根目录"}`
            }, [
              i("div", {
                class: "bookmark-progress-fill",
                style: Ce({ width: `${A.value}%` })
              }, null, 4)
            ], 8, zc),
            i("p", {
              class: "bookmark-progress-folder",
              title: $.value.currentFolder
            }, [
              x[12] || (x[12] = Ne(" 正在扫描：", -1)),
              i("span", null, v($.value.currentFolder || "书签根目录"), 1)
            ], 8, jc),
            i("p", Vc, [
              Ne(" 已读取 " + v($.value.scannedFolders), 1),
              $.value.totalFolders ? (p(), b(Q, { key: 0 }, [
                Ne(" / " + v($.value.totalFolders), 1)
              ], 64)) : P("", !0),
              Ne(" 个文件夹 · " + v($.value.scannedBookmarks) + " 个书签 ", 1)
            ])
          ])
        ])) : (p(), b(Q, { key: 1 }, [
          oe(li, {
            items: wt.value.slice(0, u.value),
            "folder-id": J.value?.id || "",
            busy: h.value,
            "dragged-id": s(He),
            "over-folder": s(Ee),
            sizes: O.value,
            onPointerDown: s(ce).start,
            onActivate: Dn,
            onMenu: On
          }, null, 8, ["items", "folder-id", "busy", "dragged-id", "over-folder", "sizes", "onPointerDown"]),
          wt.value.length > u.value ? (p(), b("button", {
            key: 0,
            class: "bookmark-board-more",
            type: "button",
            onClick: x[3] || (x[3] = (B) => u.value += 60)
          }, "显示更多（剩余 " + v(wt.value.length - u.value) + "）", 1)) : P("", !0),
          !m.value && !wt.value.length ? (p(), b("p", Kc, v(T.value ? "书签读取失败，请刷新核对" : "暂无书签，右键创建文件夹或拖入网站"), 1)) : P("", !0)
        ], 64))
      ], 40, Oc),
      ae.value ? (p(), X(s(o), {
        key: 2,
        folder: ae.value,
        busy: h.value || !!I.value,
        status: fe.value,
        onClose: Fo,
        onUp: is
      }, {
        default: Qt(() => [
          i("div", {
            class: "bookmark-folder-drop-area",
            "data-bookmark-drop": ae.value.id,
            onContextmenu: x[6] || (x[6] = (B) => Rn(ae.value.id, B))
          }, [
            oe(li, {
              items: Mt.value.slice(0, k.value),
              "folder-id": ae.value.id,
              busy: h.value,
              "dragged-id": s(He),
              "over-folder": s(Ee),
              sizes: O.value,
              onPointerDown: s(ce).start,
              onActivate: Dn,
              onMenu: On
            }, null, 8, ["items", "folder-id", "busy", "dragged-id", "over-folder", "sizes", "onPointerDown"]),
            Mt.value.length > k.value ? (p(), b("button", {
              key: 0,
              class: "bookmark-board-more",
              type: "button",
              onClick: x[5] || (x[5] = (B) => k.value += 60)
            }, "显示更多")) : P("", !0),
            Mt.value.length ? P("", !0) : (p(), b("p", Gc, "暂无书签，可从首页拖入网站"))
          ], 40, Uc)
        ]),
        _: 1
      }, 8, ["folder", "busy", "status"])) : P("", !0),
      I.value ? (p(), X(s(n), {
        key: `${I.value.item?.id || I.value.parentId}:${I.value.x}:${I.value.y}`,
        ref_key: "menuRef",
        ref: S,
        target: I.value,
        busy: h.value,
        blocked: m.value || w.value,
        size: O.value[I.value.item?.id || ""] || "small",
        "outer-parent-id": os.value,
        destinations: ts.value,
        "save-text": as,
        "create-folder": ls,
        remove: cs,
        move: Fn,
        onClose: x[7] || (x[7] = (B) => I.value = null),
        onToggleSize: ss,
        onRefresh: zo
      }, null, 8, ["target", "busy", "blocked", "size", "outer-parent-id", "destinations"])) : P("", !0),
      (p(), X(vt, { to: "body" }, [
        s(Ue) ? (p(), b("div", {
          key: 0,
          class: "launcher-drag-ghost bookmark-drag-ghost",
          style: Ce({ left: s(Ue).x + "px", top: s(Ue).y + "px", width: s(Ue).width + "px", height: s(Ue).height + "px" }),
          "aria-hidden": "true"
        }, [
          s(Ue).item.kind === "folder" ? (p(), b("div", {
            key: 0,
            class: te(["launcher-folder", "size-" + (O.value[s(Ue).item.id] || "small")])
          }, [
            oe(Ao, {
              folder: s(Ue).item,
              size: O.value[s(Ue).item.id] || "small"
            }, null, 8, ["folder", "size"])
          ], 2)) : (p(), b("div", qc, [
            oe(Ao, {
              link: s(Ue).item
            }, null, 8, ["link"])
          ]))
        ], 4)) : P("", !0)
      ]))
    ], 32));
  }
}), Xc = /* @__PURE__ */ Oe(Yc, [["__scopeId", "data-v-b80b4a07"]]), Jc = {
  class: "launcher-group launcher-aihot launcher-todoist size-large",
  id: "launcher-todoist"
}, Zc = { class: "card-head aihot-home-head" }, Qc = { class: "title" }, ed = {
  class: "aihot-home-body",
  id: "aihot-home-body"
}, td = {
  key: 0,
  class: "muted small"
}, od = {
  key: 1,
  class: "notice small"
}, nd = {
  key: 2,
  class: "muted small aihot-home-empty"
}, id = {
  key: 3,
  class: "aihot-home-rich-list"
}, sd = ["href", "title", "onClick"], rd = { class: "aihot-home-rich-main" }, ad = { class: "aihot-home-rich-title" }, ld = {
  key: 0,
  class: "aihot-home-rich-summary"
}, cd = { class: "aihot-home-rich-meta" }, dd = { class: "aihot-home-rich-meta-left" }, ud = {
  key: 0,
  class: "aihot-home-rich-tag"
}, pd = { class: "aihot-home-rich-source" }, md = { class: "aihot-home-rich-time" }, hd = 6, fd = /* @__PURE__ */ re({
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
    }, o = z([]), n = z(0), r = z(!0), l = z("");
    function c(m) {
      return ot.value === "en" && m.originalTitle ? m.originalTitle : m.title;
    }
    function d(m) {
      const h = m.source?.name || m.sourceName || "AI HOT";
      return ot.value === "en" && h.includes("：") ? h.split("：")[0].trim() : h;
    }
    function a(m) {
      if (!m.category) return "";
      const h = t[m.category];
      if (h)
        try {
          return g(h);
        } catch {
        }
      return m.category;
    }
    const y = q(() => ot.value !== "en" ? o.value : [...o.value].sort((m, h) => {
      const T = !!(m.originalTitle && /[a-zA-Z]{3,}/.test(m.originalTitle)), E = !!(h.originalTitle && /[a-zA-Z]{3,}/.test(h.originalTitle));
      return T && !E ? -1 : !T && E ? 1 : 0;
    }));
    function L(m) {
      const h = m.publishedAt || m.published || "";
      if (!h) return ot.value === "en" ? "Latest" : "最新";
      const T = Number(h), E = Number.isFinite(T) && T > 0 ? new Date(T > 1e12 ? T : T * 1e3) : new Date(h);
      if (isNaN(E.getTime())) return String(h).slice(0, 16) || (ot.value === "en" ? "Latest" : "最新");
      const $ = (W) => String(W).padStart(2, "0"), A = E.getFullYear(), O = $(E.getMonth() + 1), I = $(E.getDate()), S = $(E.getHours()), f = $(E.getMinutes());
      return `${A}-${O}-${I} ${S}:${f}`;
    }
    const C = [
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
    function u() {
      const h = (typeof window < "u" ? window : null)?.LogicWeaverAihotFeed?.getState?.()?.feedArticles;
      if (Array.isArray(h) && h.length)
        return h;
      const T = [
        "newtab_aihot_items_v2",
        "lw-aihot-cached-feed-all-24h-v1",
        "lw-aihot-cached-feed-v1"
      ];
      for (const E of T)
        try {
          const $ = localStorage.getItem(E);
          if ($) {
            const A = JSON.parse($);
            if (Array.isArray(A) && A.length) return A;
            if (A && Array.isArray(A.items) && A.items.length) return A.items;
          }
        } catch {
        }
      return [];
    }
    async function k(m = !1) {
      if (!m && o.value.length > 0) return;
      const h = u();
      h.length ? (o.value = h, r.value = !1) : o.value.length || (o.value = [...C], r.value = !1);
      try {
        const T = await Fs.fetchQuickSelectedItems(24, AbortSignal.timeout(5e3));
        if (T.length) {
          o.value = T, n.value = 0, l.value = "";
          try {
            localStorage.setItem("newtab_aihot_items_v2", JSON.stringify(T.slice(0, 30)));
          } catch {
          }
        }
      } catch {
        o.value.length || (o.value = [...C]);
      } finally {
        r.value = !1;
      }
    }
    function w(m, h) {
      if (h.ctrlKey || h.metaKey || h.shiftKey || h.button === 1) return;
      h.preventDefault();
      const T = m.links?.original || m.links?.aihot || m.url || "#";
      Ii.openArticle(
        {
          id: m.id,
          title: c(m),
          summary: m.summary,
          sourceName: d(m),
          published: L(m),
          url: T
        },
        ""
      );
    }
    return Fe(() => {
      k();
    }), (m, h) => (p(), b("section", Jc, [
      i("header", Zc, [
        h[0] || (h[0] = i("span", { class: "bar cyan" }, null, -1)),
        i("strong", Qc, v(s(g)("aihot.card.title")), 1)
      ]),
      i("div", ed, [
        r.value && !y.value.length ? (p(), b("p", td, v(s(g)("aihot.card.loading")), 1)) : l.value && !y.value.length ? (p(), b("p", od, v(l.value), 1)) : y.value.length ? (p(), b("div", id, [
          (p(!0), b(Q, null, Se(y.value.slice(n.value, n.value + hd), (T, E) => (p(), b("a", {
            key: T.id || T.title,
            class: "aihot-home-rich-card",
            href: T.links?.original || T.links?.aihot || T.url || "#",
            target: "_blank",
            rel: "noreferrer",
            title: `${c(T)}
${T.summary || ""}
${s(g)("aihot.card.viewInReader")}`,
            onClick: ($) => w(T, $)
          }, [
            i("span", {
              class: te(["aihot-home-rich-rank", { top: n.value + E < 3 }])
            }, v(n.value + E + 1), 3),
            i("div", rd, [
              i("h3", ad, v(c(T)), 1),
              T.summary ? (p(), b("p", ld, v(T.summary), 1)) : P("", !0),
              i("div", cd, [
                i("div", dd, [
                  a(T) ? (p(), b("span", ud, v(a(T)), 1)) : P("", !0),
                  i("span", pd, v(d(T)), 1)
                ]),
                i("time", md, v(L(T)), 1)
              ])
            ])
          ], 8, sd))), 128))
        ])) : (p(), b("p", nd, v(s(g)("aihot.card.empty")), 1))
      ])
    ]));
  }
}), gd = /* @__PURE__ */ Oe(fd, [["__scopeId", "data-v-513cd1ab"]]), Re = le({
  showWeather: !0,
  showSites: !0,
  showHomeNews: !0,
  showHomePlayer: !0,
  showBili: !0,
  showTodo: !0,
  showBookmarkPanel: !0
}), vd = ["aria-hidden", "inert"], yd = { class: "launcher-sites-actions" }, wd = ["aria-expanded"], bd = { class: "launcher-media-stack" }, kd = /* @__PURE__ */ re({
  __name: "HomeBookmarksSection",
  setup(e) {
    const t = Z(() => import("./BookmarkLauncherDialog-DdaVtDjl.js")), o = z(!1), n = z(!1);
    function r() {
      o.value = !0;
    }
    function l() {
      o.value = !1;
    }
    function c() {
      n.value = !n.value;
    }
    function d() {
      n.value = !1;
    }
    return (a, y) => (p(), b(Q, null, [
      i("section", {
        class: te(["launcher-group launcher-sites size-large", { "home-module-hidden": !s(Re).showSites }]),
        "aria-hidden": !s(Re).showSites,
        inert: !s(Re).showSites
      }, [
        i("header", {
          class: "launcher-group-head launcher-sites-head",
          onPointerdown: y[0] || (y[0] = G(() => {
          }, ["stop"]))
        }, [
          y[2] || (y[2] = i("div", {
            id: "bookmark-board-header",
            class: "launcher-page-tabs"
          }, null, -1)),
          i("div", yd, [
            i("button", {
              class: te(["launcher-page-launch", { active: n.value }]),
              type: "button",
              title: "分类启动台：分类管理与添加网站",
              "aria-label": "打开分类启动台",
              "aria-expanded": n.value,
              onClick: c
            }, [...y[1] || (y[1] = [
              Rt('<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true" data-v-06e9e5ad><rect x="2" y="2" width="5" height="5" rx="1.2" data-v-06e9e5ad></rect><rect x="9" y="2" width="5" height="5" rx="1.2" data-v-06e9e5ad></rect><rect x="2" y="9" width="5" height="5" rx="1.2" data-v-06e9e5ad></rect><rect x="9" y="9" width="5" height="5" rx="1.2" data-v-06e9e5ad></rect></svg>', 1)
            ])], 10, wd),
            i("button", {
              class: "launcher-page-help",
              type: "button",
              title: "使用指南：如何创建文件夹与整理书签",
              "aria-label": "使用指南与技巧",
              onClick: r
            }, " ? ")
          ])
        ], 32),
        oe(Xc, { "header-target": "#bookmark-board-header" })
      ], 10, vd),
      i("div", bd, [
        s(Re).showHomeNews ? (p(), X(gd, { key: 0 })) : P("", !0)
      ]),
      oe(tr, {
        open: o.value,
        onClose: l
      }, null, 8, ["open"]),
      n.value ? (p(), X(s(t), {
        key: 0,
        open: n.value,
        onClose: d
      }, null, 8, ["open"])) : P("", !0)
    ], 64));
  }
}), Ji = /* @__PURE__ */ Oe(kd, [["__scopeId", "data-v-06e9e5ad"]]), Io = Object.keys(Re);
let wo = !1, ln = 0, Xt, cn;
function pi(e) {
  for (const t of Io)
    Object.prototype.hasOwnProperty.call(e, t) && (Re[t] = e[t] !== !1);
}
function _d() {
  const e = Re;
  document.body.classList.toggle("hide-weather", !e.showWeather), document.body.classList.toggle("hide-sites", !e.showSites), document.body.classList.toggle("hide-bili", !e.showBili), document.body.classList.toggle("hide-todo", !e.showTodo), document.body.classList.toggle("hide-bookmarks", !e.showBookmarkPanel), e.showBookmarkPanel || kn.close();
}
const mi = {
  start() {
    if (wo) return;
    wo = !0;
    const e = ++ln;
    cn = Ke(() => Io.map((o) => Re[o]), _d, { immediate: !0, flush: "sync" });
    const t = globalThis.chrome;
    Xt = (o, n) => {
      if (n !== "local") return;
      const r = {};
      for (const l of Io) o[l] && (r[l] = o[l].newValue);
      pi(r);
    }, t?.storage?.onChanged?.addListener(Xt), t?.storage?.local && t.storage.local.get(Io).then((o) => {
      wo && ln === e && pi(o || {});
    }).catch((o) => console.warn("[HomePrefs] 读取首页设置失败", o));
  },
  stop() {
    wo = !1, ln++, cn?.(), cn = void 0, Xt && globalThis.chrome?.storage?.onChanged?.removeListener(Xt), Xt = void 0;
  }
}, xd = { class: "launcher-inner" }, Sd = { class: "launcher-overview" }, Cd = ["aria-hidden", "inert", "title"], Td = { class: "card-head" }, $d = { id: "wx-title" }, Id = { id: "weather-body" }, Ld = { class: "launcher-center" }, Md = {
  class: "hero-clock",
  id: "hero-clock"
}, Ed = ["aria-hidden", "inert"], Ad = { class: "card-head" }, Bd = {
  id: "task-thread-home",
  class: "task-thread-home home-music-body"
}, Pd = {
  id: "launcher-groups",
  class: "launcher-groups has-sites has-media"
}, Dd = /* @__PURE__ */ re({
  __name: "AppLauncher",
  setup(e) {
    const t = le({ sitesTransparency: 6, weatherTransparency: 6, newsTransparency: 6, playerTransparency: 6 }), o = Object.keys(t);
    function n(l, c) {
      t[l] = typeof c == "number" && Number.isFinite(c) ? Math.max(0, Math.min(80, c)) : 6;
    }
    function r(l, c) {
      if (c === "local")
        for (const d of o) l[d] && n(d, l[d].newValue);
    }
    return Fe(() => {
      Cn.initWallpaper(), typeof chrome < "u" && chrome.storage?.local && (chrome.storage.local.get(o).then((l) => {
        for (const c of o) n(c, l[c]);
      }), chrome.storage.onChanged.addListener(r));
    }), mt(() => {
      typeof chrome < "u" && chrome.storage?.onChanged && chrome.storage.onChanged.removeListener(r);
    }), (l, c) => (p(), b("section", {
      id: "launcher",
      class: "launcher",
      "aria-label": "快捷入口",
      style: Ce({
        "--sites-opacity": (100 - t.sitesTransparency) / 100,
        "--weather-opacity": (100 - t.weatherTransparency) / 100,
        "--news-opacity": (100 - t.newsTransparency) / 100,
        "--player-opacity": (100 - t.playerTransparency) / 100
      })
    }, [
      c[3] || (c[3] = i("div", {
        id: "hero-background-media",
        class: "hero-background-media",
        "aria-hidden": "true"
      }, null, -1)),
      i("div", xd, [
        i("div", Sd, [
          i("section", {
            class: te(["launcher-widget launcher-weather", { "home-module-hidden": !s(Re).showWeather }]),
            "aria-hidden": !s(Re).showWeather,
            inert: !s(Re).showWeather,
            "data-home-module": "weather",
            title: s(g)("weather.widgetSwitchTip")
          }, [
            i("header", Td, [
              c[1] || (c[1] = i("span", {
                class: "bar",
                style: { background: "linear-gradient(180deg,#38bdf8,#818cf8)" }
              }, null, -1)),
              i("h2", $d, v(s(g)("weather.widgetTitle")), 1)
            ]),
            i("div", Id, [
              s(Re).showWeather ? (p(), X(ji, { key: 0 })) : P("", !0)
            ])
          ], 10, Cd),
          i("div", Ld, [
            i("div", Md, [
              oe(Cl),
              oe(Vi)
            ]),
            i("form", {
              id: "search",
              class: "search",
              onSubmit: c[0] || (c[0] = G(() => {
              }, ["prevent"]))
            }, [
              oe(bi)
            ], 32)
          ]),
          i("section", {
            class: te(["launcher-widget launcher-task-threads launcher-music-card", { "home-module-hidden": !s(Re).showHomePlayer }]),
            "aria-hidden": !s(Re).showHomePlayer,
            inert: !s(Re).showHomePlayer,
            "data-home-module": "taskThreads"
          }, [
            i("header", Ad, [
              c[2] || (c[2] = i("span", { class: "bar music-purple" }, null, -1)),
              i("h2", null, v(s(g)("home.music.player")), 1)
            ]),
            i("div", Bd, [
              s(Re).showHomePlayer ? (p(), X(Ki, { key: 0 })) : P("", !0)
            ])
          ], 10, Ed)
        ]),
        i("div", Pd, [
          oe(Ji)
        ])
      ]),
      c[4] || (c[4] = i("input", {
        id: "background-input",
        type: "file",
        accept: "image/*,video/mp4,video/webm,.gif,.mp4,.webm",
        multiple: "",
        hidden: ""
      }, null, -1))
    ], 4));
  }
}), Ft = le(/* @__PURE__ */ new Set()), xt = le({}), ze = le({});
function dn(e) {
  const t = je(e);
  if (!t?.lifecycle.canUnmount || t.lifecycle.canUnmount()) return { ok: !0 };
  const o = t.lifecycle.unmountBlockedMessage || "模块操作尚未结束，不能退出或重载。";
  return ue.show({ appName: t.title, title: "操作进行中", message: o, showActions: !1 }), { ok: !1, error: o };
}
const Me = {
  // 检查应用是否处于运行显示状态（驱动 Dock 上的小圆点：关闭即熄灭，不保留 macOS 风格后台悬浮绿点）
  isRunning(e) {
    return this.isVisible(e);
  },
  // 检查应用当前是否在屏幕上可见（窗口是否打开）
  isVisible(e) {
    const t = je(e);
    return t ? t.lifecycle.isVisible() : Ls(e);
  },
  // 标记应用启动
  markRunning(e) {
    Ft.add(e), (e in ze || je(e)) && (ze[e] = !0);
  },
  // 获取组件当前的 render key
  getRenderKey(e) {
    return xt[e] || 0;
  },
  // 打开 / 显示应用窗口
  openApp(e) {
    const t = je(e);
    if (t) {
      Be.open(e), t.lifecycle.isVisible() && this.markRunning(e);
      return;
    }
    this.markRunning(e), Be.open(e);
  },
  // 隐藏/关闭窗口：立即退出可见运行态并熄灭 Dock 指示绿点
  hideApp(e) {
    if (Ft.delete(e), je(e)) {
      Be.close(e);
      return;
    }
    Be.close(e);
  },
  // 真正的关闭（Quit / 彻底从内存与 DOM 中卸载销毁，熄灭小圆点）
  async quitApp(e) {
    if (je(e)) {
      const r = dn(e);
      if (!r.ok) return r;
      const l = je(e)?.lifecycle.beforeQuit;
      if (l) {
        const a = bt(e);
        try {
          await l();
        } catch {
          const L = "后台停止未确认，窗口保留；未自动重试，请检查后台状态。";
          return ue.show({ appName: je(e).title, title: "未退出", message: L, showActions: !1 }), { ok: !1, error: L };
        }
        if (bt(e) !== a) return { ok: !1, error: "窗口已有后续操作，未卸载。" };
        const y = dn(e);
        if (!y.ok) return y;
      }
      const c = Be.close(e), d = bt(e);
      return Ft.delete(e), ze[e] = !1, dt.removeActiveTool(e), await c, await st(), bt(e) === d ? { ok: !0 } : { ok: !1, error: "模块已有后续操作，退出状态已变化。" };
    }
    this.hideApp(e), Ft.delete(e), dt.removeActiveTool(e), e in ze && (ze[e] = !1);
    const t = Is;
    t.activeId === e && (t.activeId = "");
    const o = t.openOrder.indexOf(e);
    o >= 0 && t.openOrder.splice(o, 1);
    const n = t.activeTools.indexOf(e);
    n >= 0 && t.activeTools.splice(n, 1), Be.render();
  },
  // 重新加载（Reload / 单应用热重启，重新初始化组件）
  async reloadApp(e) {
    const t = je(e);
    if (t) {
      if (t.lifecycle.canOpen && !t.lifecycle.canOpen()) return { ok: !1, error: "模块当前不能打开，未重载窗口。" };
      const o = dn(e);
      if (!o.ok) return o;
      const n = Be.close(e), r = bt(e);
      return await n, bt(e) !== r ? { ok: !1, error: "模块已有后续操作，重载已取消。" } : (ze[e] = !1, await st(), bt(e) !== r ? { ok: !1, error: "模块已有后续操作，未重新打开。" } : (xt[e] = (xt[e] || 0) + 1, Be.open(e), t.lifecycle.isVisible() ? (this.markRunning(e), { ok: !0 }) : { ok: !1, error: "模块当前不能打开，未重新显示窗口。" }));
    }
    this.hideApp(e), e in ze ? (ze[e] = !1, await st(), xt[e] = (xt[e] || 0) + 1, ze[e] = !0) : xt[e] = (xt[e] || 0) + 1, await st(), this.openApp(e);
  }
}, bo = /* @__PURE__ */ re({
  __name: "DockCardModuleHost",
  props: {
    id: {}
  },
  setup(e) {
    const o = je(e.id);
    if (!o || o.presentation !== "card") throw new Error("Unknown registered workspace card");
    const n = o;
    n.mountPolicy === "workspace-ready" && Me.markRunning(n.id), Ke(n.lifecycle.isVisible, (y) => {
      y && Me.markRunning(n.id);
    }, { immediate: !0, flush: "sync" });
    const r = q(() => !!ze[n.id]);
    function l() {
      try {
        n.lifecycle.hide();
      } catch {
      }
      (ut.activeId === n.id || ut.activeId === n.rootId) && (ut.activeId = null), Me.hideApp(n.id), ki(ut.activeId);
    }
    function c() {
      Me.reloadApp(n.id);
    }
    function d() {
      typeof window < "u" && window.location.reload();
    }
    const a = Z({
      loader: n.loadView,
      onError(y, L, C, u) {
        u <= 2 ? L() : C();
      },
      errorComponent: re({
        setup: () => () => n.lifecycle.isVisible() ? De("section", { class: "card wide card-fullscreen", role: "alert" }, [
          De("h2", n.title),
          De("p", "工作区切片加载受阻（可能因插件重载或切片更新）。可点击「重新加载模块」，或返回首页。"),
          De("div", { style: "display: flex; gap: 10px; margin-top: 14px;" }, [
            De("button", {
              type: "button",
              style: "padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--primary, #3b82f6); color: #fff; cursor: pointer; font-size: 12px; font-weight: 500;",
              onClick: d
            }, "⟳ 刷新标签页 (加载最新版)"),
            De("button", {
              type: "button",
              style: "padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
              onClick: c
            }, "↻ 重新加载模块"),
            De("button", {
              type: "button",
              style: "padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
              onClick: l
            }, "返回首页")
          ])
        ]) : null
      })
    });
    return Lt(() => {
      l(), Ft.delete(n.id), delete ze[n.id];
    }), (y, L) => r.value ? (p(), X(Si(s(a)), {
      key: s(Me).getRenderKey(s(n).id)
    })) : P("", !0);
  }
}), Rd = { class: "logicweaver-workspaces-layer" }, Od = {
  key: 0,
  id: "daily-section",
  class: "wrap"
}, Wd = { id: "vue-bili-favorites-root" }, Nd = { id: "vue-aihot-root" }, Fd = ["hidden"], Hd = /* @__PURE__ */ re({
  __name: "AppWorkspaces",
  setup(e) {
    const t = z(!!ut.activeId);
    return Fe(() => {
      t.value || (typeof window < "u" && "requestIdleCallback" in window ? window.requestIdleCallback(() => {
        t.value = !0;
      }, { timeout: 80 }) : setTimeout(() => {
        t.value = !0;
      }, 40));
    }), (o, n) => (p(), b("div", Rd, [
      t.value ? (p(), b("main", Od, [
        i("div", Wd, [
          oe(bo, { id: "daily-bilibili" })
        ]),
        i("div", Nd, [
          oe(bo, { id: "daily-aihot" })
        ]),
        i("div", {
          id: "vue-multica-root",
          hidden: s(ut).activeId !== "multica"
        }, [
          oe(bo, { id: "multica" })
        ], 8, Fd),
        oe(bo, { id: "card-github" })
      ])) : P("", !0)
    ]));
  }
}), zd = /* @__PURE__ */ Oe(Hd, [["__scopeId", "data-v-f8298092"]]), jd = ["aria-label"], Vd = { class: "dock-menu-head" }, Kd = { class: "dock-menu-title" }, Ud = ["src", "alt"], Gd = {
  key: 1,
  class: "dock-menu-emoji"
}, qd = { class: "dock-menu-text" }, Yd = { class: "dock-menu-text" }, Xd = { class: "dock-menu-text" }, Jd = /* @__PURE__ */ re({
  __name: "DockContextMenu",
  props: {
    target: {}
  },
  emits: ["close", "action"],
  setup(e, { emit: t }) {
    const o = e, n = t, r = q(() => !o.target || o.target.type !== "tool" ? !1 : Me.isRunning(o.target.id)), l = q(() => !o.target || o.target.type !== "tool" ? !1 : Me.isVisible(o.target.id)), { menuRef: c, style: d } = ms({
      visible: () => !!o.target,
      anchor: () => o.target || { x: 0, y: 0 },
      placement: Dt.position === "top" ? "below" : "above",
      align: "center",
      gap: 12,
      dismiss: () => n("close")
    });
    function a() {
      o.target && (Me.openApp(o.target.id), n("close"));
    }
    function y() {
      o.target && (Me.hideApp(o.target.id), n("close"));
    }
    async function L() {
      o.target && (await Me.reloadApp(o.target.id), n("close"));
    }
    async function C() {
      if (!o.target) return;
      const w = o.target;
      if ((await Me.quitApp(w.id))?.ok === !1) {
        n("close");
        return;
      }
      ue.show({
        appName: w.title,
        title: g("dock.quitDone"),
        subtitle: g("dock.quitSubtitle"),
        icon: w.icon || "assets/logo.png",
        duration: 2800
      }), n("close");
    }
    async function u() {
      if (!o.target) return;
      const w = o.target, m = Tt.uninstall(w.id);
      n("close"), await m || ue.show({
        appName: w.title,
        title: "入口停用未确认",
        subtitle: Tt.state.errorMessage || "请打开模块管理核对当前启用状态",
        icon: w.icon || "assets/logo.png",
        duration: 4e3
      });
    }
    function k() {
      if (!o.target) return;
      const m = {
        "daily-bilibili": "https://www.bilibili.com",
        "card-github": "https://github.com",
        "daily-aihot": "https://aihot.news"
      }[o.target.id] || "https://www.bilibili.com";
      window.open(m, "_blank"), n("close");
    }
    return (w, m) => (p(), X(vt, { to: "body" }, [
      e.target ? (p(), b("div", {
        key: 0,
        ref_key: "menuRef",
        ref: c,
        role: "group",
        "aria-label": `${e.target.title}操作`,
        class: "dock-context-menu",
        style: Ce(s(d)),
        onClick: m[1] || (m[1] = G(() => {
        }, ["stop"])),
        onContextmenu: m[2] || (m[2] = G(() => {
        }, ["prevent"]))
      }, [
        i("div", Vd, [
          i("div", Kd, [
            e.target.icon ? (p(), b("img", {
              key: 0,
              class: "dock-menu-icon",
              src: e.target.icon,
              alt: e.target.title
            }, null, 8, Ud)) : e.target.emoji ? (p(), b("span", Gd, v(e.target.emoji), 1)) : P("", !0),
            i("strong", null, v(e.target.title), 1)
          ]),
          e.target.type === "tool" ? (p(), b("span", {
            key: 0,
            class: te(["dock-status-tag", { "is-running": r.value }])
          }, [
            m[3] || (m[3] = i("span", { class: "dock-status-dot" }, null, -1)),
            Ne(" " + v(r.value ? s(g)("dock.menu.running") : s(g)("dock.menu.notStarted")), 1)
          ], 2)) : P("", !0)
        ]),
        m[12] || (m[12] = i("div", { class: "dock-menu-divider" }, null, -1)),
        e.target.type === "tool" ? (p(), b(Q, { key: 0 }, [
          l.value ? (p(), b("button", {
            key: 1,
            type: "button",
            class: "dock-menu-item",
            onClick: y
          }, [
            m[5] || (m[5] = i("span", { class: "dock-menu-symbol" }, "−", -1)),
            i("span", null, v(s(g)("dock.menu.hideWindow")), 1)
          ])) : (p(), b("button", {
            key: 0,
            type: "button",
            class: "dock-menu-item",
            onClick: a
          }, [
            m[4] || (m[4] = i("span", { class: "dock-menu-symbol" }, "↗", -1)),
            i("span", null, v(s(g)("dock.menu.openWindow")), 1)
          ])),
          i("button", {
            type: "button",
            class: "dock-menu-item",
            onClick: L
          }, [
            m[6] || (m[6] = i("span", { class: "dock-menu-symbol" }, "⟲", -1)),
            i("div", qd, [
              i("span", null, v(s(g)("dock.menu.reloadApp")), 1),
              i("small", null, v(s(g)("dock.menu.reloadSub")), 1)
            ])
          ]),
          m[9] || (m[9] = i("div", { class: "dock-menu-divider" }, null, -1)),
          i("button", {
            type: "button",
            class: "dock-menu-item",
            onClick: u
          }, [
            m[7] || (m[7] = i("span", { class: "dock-menu-symbol" }, "📌", -1)),
            i("div", Yd, [
              i("span", null, v(s(g)("dock.menu.removeFromDock")), 1),
              i("small", null, v(s(g)("dock.menu.removeSub")), 1)
            ])
          ]),
          i("button", {
            type: "button",
            class: "dock-menu-item item-danger",
            onClick: C
          }, [
            m[8] || (m[8] = i("span", { class: "dock-menu-symbol" }, "✕", -1)),
            i("div", Xd, [
              i("span", null, v(s(g)("dock.menu.quitApp")), 1),
              i("small", null, v(s(g)("dock.menu.quitSub")), 1)
            ])
          ])
        ], 64)) : e.target.type === "card" ? (p(), b("button", {
          key: 1,
          type: "button",
          class: "dock-menu-item",
          onClick: k
        }, [
          m[10] || (m[10] = i("span", { class: "dock-menu-symbol" }, "↗", -1)),
          i("span", null, v(s(g)("dock.menu.openOfficial")), 1)
        ])) : (p(), b("button", {
          key: 2,
          type: "button",
          class: "dock-menu-item",
          onClick: m[0] || (m[0] = (h) => n("close"))
        }, [...m[11] || (m[11] = [
          i("span", { class: "dock-menu-symbol" }, "🏠", -1),
          i("span", null, "返回常用主页", -1)
        ])]))
      ], 44, jd)) : P("", !0)
    ]));
  }
}), Zd = /* @__PURE__ */ Oe(Jd, [["__scopeId", "data-v-65510303"]]), Qd = { class: "mac-dock-shelf" }, eu = ["data-dock-target", "title", "onPointerdown", "onClick", "onContextmenu"], tu = ["src", "alt"], ou = {
  key: 0,
  class: "mac-dock-dot",
  "aria-hidden": "true"
}, nu = ["title"], iu = ["alt"], su = ["data-dock-tool", "title", "onPointerdown", "onClick", "onContextmenu"], ru = ["src", "alt"], au = {
  key: 1,
  class: "mac-dock-emoji",
  "aria-hidden": "true"
}, lu = {
  key: 2,
  class: "mac-dock-dot",
  "aria-hidden": "true"
}, cu = {
  key: 3,
  class: "mac-dock-badge"
}, du = ["title"], uu = ["src"], pu = {
  key: 1,
  class: "mac-dock-emoji"
}, mu = /* @__PURE__ */ re({
  __name: "MacDock",
  setup(e) {
    const t = q(() => Dt), o = z(null), n = q(() => Object.fromEntries(Dt.tools.map((R) => {
      const D = je(R.id)?.badgeCount?.() || 0;
      return [R.id, Number.isFinite(D) ? Math.max(0, Math.floor(D)) : 0];
    })));
    function r(R) {
      R.stopPropagation(), o.value = null, C(R.currentTarget), Tt.state.isOpen ? Tt.close() : Tt.open();
    }
    function l(R, D) {
      D.stopPropagation(), o.value = null, C(D.currentTarget), dt.triggerItem("target", R);
    }
    function c(R, D) {
      const N = D.currentTarget.getBoundingClientRect(), se = Dt.position, J = se === "left" || se === "right";
      o.value = {
        type: "card",
        id: R.id,
        title: R.title,
        icon: R.icon,
        x: J ? se === "left" ? N.right + 8 : N.left - 8 : N.left + N.width / 2,
        y: J ? N.top + N.height / 2 : se === "top" ? N.bottom + 8 : N.top
      };
    }
    function d(R) {
      R.stopPropagation(), o.value = null, C(R.currentTarget), dt.triggerItem("home", "home-launcher");
    }
    function a(R, D) {
      D.stopPropagation(), o.value = null, C(D.currentTarget), je(R) || Me.markRunning(R), dt.triggerItem("tool", R);
    }
    function y(R, D) {
      const N = D.currentTarget.getBoundingClientRect(), se = Dt.position, J = se === "left" || se === "right";
      o.value = {
        type: "tool",
        id: R.id,
        title: R.title,
        icon: R.icon,
        emoji: R.emoji,
        x: J ? se === "left" ? N.right + 8 : N.left - 8 : N.left + N.width / 2,
        y: J ? N.top + N.height / 2 : se === "top" ? N.bottom + 8 : N.top
      };
    }
    const L = /* @__PURE__ */ new Map();
    function C(R) {
      if (!R || (L.get(R)?.cancel(), window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
      const D = R.animate([
        { translate: "0 0", offset: 0 },
        { translate: "0 -8px", offset: 0.35 },
        { translate: "0 0", offset: 0.65 },
        { translate: "0 -2px", offset: 0.85 },
        { translate: "0 0", offset: 1 }
      ], { duration: 350, easing: "ease" });
      L.set(R, D);
      const M = () => {
        L.get(R) === D && L.delete(R);
      };
      D.onfinish = M, D.oncancel = M;
    }
    const u = z(null), k = le({
      visible: !1,
      x: 0,
      y: 0,
      width: 40,
      height: 40,
      item: null,
      type: "tool"
    }), w = z(null), m = z(null), h = q(() => w.value || t.value.cards), T = q(() => m.value || t.value.tools);
    let E = "", $ = 0, A = !1, O = 0;
    function I(R, D, M) {
      if (M.button !== 0 || M.target.closest(".mac-dock-market-btn")) return;
      const J = M.currentTarget.getBoundingClientRect();
      A = !1, u.value = {
        type: R,
        id: D.id,
        item: D,
        startX: M.clientX,
        startY: M.clientY,
        initialLeft: J.left,
        initialTop: J.top,
        width: J.width,
        height: J.height
      }, window.addEventListener("pointermove", S), window.addEventListener("pointerup", f), window.addEventListener("pointercancel", f);
    }
    function S(R) {
      if (!u.value) return;
      const D = R.clientX - u.value.startX, M = R.clientY - u.value.startY, N = Math.hypot(D, M);
      if (!A && N > 5 && (A = !0, k.visible = !0, k.item = u.value.item, k.type = u.value.type, k.width = u.value.width, k.height = u.value.height, u.value.type === "card" ? w.value = [...t.value.cards] : m.value = [...t.value.tools]), !A) return;
      k.x = R.clientX - k.width / 2, k.y = R.clientY - k.height / 2;
      const J = document.elementsFromPoint(R.clientX, R.clientY).find(
        (be) => be.classList.contains("mac-dock-item") && !be.classList.contains("mac-dock-market-btn")
      );
      if (!J) return;
      const ae = J.getAttribute("data-dock-target"), fe = J.getAttribute("data-dock-tool"), We = u.value.type, Pe = u.value.id, pe = Date.now();
      if (We === "card" && ae && ae !== Pe && ae !== "home-launcher") {
        const be = J.getBoundingClientRect(), yt = be.left + be.width / 2;
        if (Math.abs(R.clientX - yt) > be.width * 0.55 || ae === E && pe - $ < 180) return;
        const Te = [...w.value || t.value.cards], ce = Te.findIndex((Ee) => Ee.id === Pe), He = Te.findIndex((Ee) => Ee.id === ae);
        if (ce >= 0 && He >= 0 && ce !== He) {
          const Ee = Te.splice(ce, 1)[0];
          Te.splice(He, 0, Ee), w.value = Te, E = ae, $ = pe;
        }
      } else if (We === "tool" && fe && fe !== Pe) {
        const be = J.getBoundingClientRect(), yt = be.left + be.width / 2;
        if (Math.abs(R.clientX - yt) > be.width * 0.55 || fe === E && pe - $ < 180) return;
        const Te = [...m.value || t.value.tools], ce = Te.findIndex((Ee) => Ee.id === Pe), He = Te.findIndex((Ee) => Ee.id === fe);
        if (ce >= 0 && He >= 0 && ce !== He) {
          const Ee = Te.splice(ce, 1)[0];
          Te.splice(He, 0, Ee), m.value = Te, E = fe, $ = pe;
        }
      }
    }
    function f() {
      window.removeEventListener("pointermove", S), window.removeEventListener("pointerup", f), window.removeEventListener("pointercancel", f), A && u.value && (O = Date.now() + 250, u.value.type === "card" && w.value ? dt.reorderCards(w.value.map((R) => R.id)) : u.value.type === "tool" && m.value && dt.reorderTools(m.value.map((R) => R.id))), k.visible = !1, k.item = null, w.value = null, m.value = null, u.value = null, A = !1, E = "";
    }
    function W(R, D) {
      Date.now() < O || l(R, D);
    }
    function K(R, D) {
      Date.now() < O || a(R, D);
    }
    return Lt(() => {
      for (const R of L.values()) R.cancel();
      L.clear(), window.removeEventListener("pointermove", S), window.removeEventListener("pointerup", f), window.removeEventListener("pointercancel", f);
    }), (R, D) => (p(), b(Q, null, [
      i("div", Qd, [
        oe(Mo, {
          tag: "div",
          class: "mac-dock-group mac-dock-cards-group",
          name: "dock-item-motion"
        }, {
          default: Qt(() => [
            (p(!0), b(Q, null, Se(h.value, (M) => (p(), b("button", {
              key: M.id,
              class: te(["mac-dock-item", {
                "is-active": t.value.activeTargetId === M.id,
                "is-drag-origin": u.value && u.value.id === M.id
              }]),
              type: "button",
              "data-dock-target": M.id,
              title: M.title,
              onPointerdown: (N) => I("card", M, N),
              onClick: G((N) => W(M.id, N), ["stop"]),
              onContextmenu: G((N) => c(M, N), ["prevent"])
            }, [
              i("img", {
                class: "mac-dock-icon",
                src: M.icon,
                alt: M.title
              }, null, 8, tu),
              t.value.activeTargetId === M.id ? (p(), b("span", ou)) : P("", !0)
            ], 42, eu))), 128))
          ]),
          _: 1
        }),
        D[6] || (D[6] = i("div", {
          class: "mac-dock-divider",
          "aria-hidden": "true"
        }, null, -1)),
        i("button", {
          class: "mac-dock-item",
          type: "button",
          "data-dock-target": "home-launcher",
          title: s(g)("dock.home"),
          onClick: D[0] || (D[0] = G((M) => d(M), ["stop"]))
        }, [
          i("img", {
            class: "mac-dock-icon",
            src: "assets/nav-home.svg",
            alt: s(g)("dock.home")
          }, null, 8, iu)
        ], 8, nu),
        D[7] || (D[7] = i("div", {
          class: "mac-dock-divider mac-dock-divider-dark",
          "aria-hidden": "true"
        }, null, -1)),
        oe(Mo, {
          tag: "div",
          class: "mac-dock-group mac-dock-tools-group",
          name: "dock-item-motion"
        }, {
          default: Qt(() => [
            (p(!0), b(Q, null, Se(T.value, (M) => (p(), b("button", {
              key: M.id,
              class: te(["mac-dock-item", {
                "is-active": s(Me).isRunning(M.id),
                "is-drag-origin": u.value && u.value.id === M.id
              }]),
              type: "button",
              "data-dock-tool": M.id,
              title: M.title,
              onPointerdown: (N) => I("tool", M, N),
              onClick: G((N) => K(M.id, N), ["stop"]),
              onContextmenu: G((N) => y(M, N), ["prevent"])
            }, [
              M.icon ? (p(), b("img", {
                key: 0,
                class: "mac-dock-icon",
                src: M.icon,
                alt: M.title
              }, null, 8, ru)) : M.emoji ? (p(), b("span", au, v(M.emoji), 1)) : P("", !0),
              s(Me).isRunning(M.id) ? (p(), b("span", lu)) : P("", !0),
              n.value[M.id] > 0 ? (p(), b("span", cu, v(n.value[M.id] > 99 ? "99+" : n.value[M.id]), 1)) : P("", !0)
            ], 42, su))), 128))
          ]),
          _: 1
        }),
        i("button", {
          class: "mac-dock-item",
          type: "button",
          title: "设置",
          "aria-label": "设置",
          onClick: D[1] || (D[1] = G((M) => s(ft).toggle(), ["stop"]))
        }, [...D[4] || (D[4] = [
          i("span", {
            class: "mac-dock-emoji",
            "aria-hidden": "true"
          }, "⚙️", -1)
        ])]),
        i("button", {
          class: te(["mac-dock-item mac-dock-market-btn", { "is-active": s(Tt).state.isOpen }]),
          type: "button",
          title: s(g)("dock.market"),
          onClick: D[2] || (D[2] = G((M) => r(M), ["stop"]))
        }, [...D[5] || (D[5] = [
          i("span", {
            class: "mac-dock-market-icon",
            "aria-hidden": "true"
          }, "🧩", -1)
        ])], 10, du)
      ]),
      (p(), X(vt, { to: "body" }, [
        k.visible && k.item ? (p(), b("div", {
          key: 0,
          class: "mac-dock-drag-ghost",
          style: Ce({
            width: k.width + "px",
            height: k.height + "px",
            transform: "translate3d(" + k.x + "px," + k.y + "px, 0)"
          }),
          "aria-hidden": "true"
        }, [
          k.item.icon ? (p(), b("img", {
            key: 0,
            class: "mac-dock-icon",
            src: k.item.icon,
            alt: ""
          }, null, 8, uu)) : k.item.emoji ? (p(), b("span", pu, v(k.item.emoji), 1)) : P("", !0)
        ], 4)) : P("", !0)
      ])),
      oe(Zd, {
        target: o.value,
        onClose: D[3] || (D[3] = (M) => o.value = null)
      }, null, 8, ["target"])
    ], 64));
  }
}), Zi = /* @__PURE__ */ Oe(mu, [["__scopeId", "data-v-556caabc"]]);
function hu(e, t) {
  if (document.getElementById(e)) return;
  const o = document.createElement("style");
  o.id = e, o.textContent = t, document.head.appendChild(o);
}
const fu = {
  id: "win-toast-container",
  class: "win-toast-container",
  "aria-live": "polite",
  "aria-relevant": "additions"
}, gu = ["data-toast-fingerprint", "onMouseenter", "onMouseleave"], vu = { class: "win-toast-head" }, yu = ["src"], wu = { class: "win-toast-app" }, bu = { class: "win-toast-time" }, ku = ["title", "aria-label", "onClick"], _u = ["onClick"], xu = { class: "win-toast-title" }, Su = {
  key: 0,
  class: "win-toast-subtitle"
}, Cu = {
  key: 1,
  class: "win-toast-snippet"
}, Tu = {
  key: 0,
  class: "win-toast-actions"
}, $u = ["onClick"], Iu = ["onClick"], Lu = /* @__PURE__ */ re({
  __name: "NotificationHost",
  setup(e) {
    const t = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map(), r = z({}), l = z({});
    let c = null;
    function d(w) {
      const m = t.get(w);
      m !== void 0 && clearTimeout(m), t.delete(w);
    }
    function a(w, m = w.duration) {
      d(w.id), n.set(w.id, m), o.set(w.id, Date.now()), l.value[w.id] = !1, r.value[w.id] = Math.max(0, Math.min(100, m / w.duration * 100)), st(() => requestAnimationFrame(() => {
        r.value[w.id] = 0;
      })), t.set(w.id, window.setTimeout(() => {
        t.delete(w.id), ue.close(w.id);
      }, m));
    }
    function y(w) {
      d(w.id);
      const m = Date.now() - (o.get(w.id) || Date.now()), h = Math.max(0, (n.get(w.id) ?? w.duration) - m);
      n.set(w.id, h), l.value[w.id] = !0, r.value[w.id] = Math.max(0, Math.min(100, h / w.duration * 100));
    }
    function L(w) {
      a(w, Math.max(1500, n.get(w.id) ?? w.duration));
    }
    function C(w) {
      d(w.id), ue.close(w.id);
    }
    function u(w) {
      if (Zt.markRead(w.historyId || w.id), C(w), !w.onClick) {
        w.target && Zt.openTarget(w.target);
        return;
      }
      try {
        Promise.resolve(w.onClick()).catch((m) => console.warn("Notification action failed", m));
      } catch (m) {
        console.warn("Notification action failed", m);
      }
    }
    function k(w) {
      const m = Math.max(500, n.get(w.id) ?? w.duration);
      return {
        width: `${r.value[w.id] ?? 100}%`,
        transition: l.value[w.id] ? "none" : `width ${m}ms linear`
      };
    }
    return Fe(() => {
      c = new MutationObserver(() => {
        const m = new Set(co.map((h) => h.id));
        for (const h of co)
          !h.closing && !t.has(h.id) && !n.has(h.id) && a(h);
        for (const h of n.keys())
          m.has(h) || (d(h), n.delete(h), o.delete(h), delete r.value[h], delete l.value[h]);
      });
      const w = document.getElementById("win-toast-container");
      w && c.observe(w, { childList: !0 });
      for (const m of co) a(m);
    }), Lt(() => {
      c?.disconnect(), c = null;
      for (const w of t.values()) clearTimeout(w);
      t.clear();
    }), (w, m) => (p(), X(vt, { to: "body" }, [
      i("div", fu, [
        oe(Mo, { name: "win-toast" }, {
          default: Qt(() => [
            (p(!0), b(Q, null, Se(s(co), (h) => (p(), b("article", {
              key: h.id,
              class: te(["win-toast-card", [h.appType, { closing: h.closing }]]),
              "data-toast-fingerprint": h.fingerprint,
              onMouseenter: (T) => y(h),
              onMouseleave: (T) => L(h)
            }, [
              i("header", vu, [
                i("img", {
                  src: h.icon,
                  class: "win-toast-icon",
                  alt: ""
                }, null, 8, yu),
                i("span", wu, v(h.appName), 1),
                i("span", bu, v(s(g)("notifications.justNow")), 1),
                i("button", {
                  type: "button",
                  class: "win-toast-close",
                  title: s(g)("common.close"),
                  "aria-label": s(g)("common.close"),
                  onClick: (T) => C(h)
                }, "✕", 8, ku)
              ]),
              i("button", {
                type: "button",
                class: "win-toast-body win-toast-body-button",
                onClick: (T) => u(h)
              }, [
                i("span", xu, v(h.title), 1),
                h.subtitle ? (p(), b("span", Su, v(h.subtitle), 1)) : P("", !0),
                h.message ? (p(), b("span", Cu, v(h.message), 1)) : P("", !0)
              ], 8, _u),
              h.showActions && h.actionLabel ? (p(), b("footer", Tu, [
                i("button", {
                  type: "button",
                  class: "win-toast-btn primary",
                  onClick: (T) => u(h)
                }, v(h.actionLabel), 9, $u),
                i("button", {
                  type: "button",
                  class: "win-toast-btn",
                  onClick: (T) => C(h)
                }, v(s(g)("common.close")), 9, Iu)
              ])) : P("", !0),
              i("div", {
                class: "win-toast-progress",
                style: Ce(k(h))
              }, null, 4)
            ], 42, gu))), 128))
          ]),
          _: 1
        })
      ])
    ]));
  }
}), Qi = /* @__PURE__ */ Oe(Lu, [["__scopeId", "data-v-d1eb92c2"]]), Mu = ["id"], Eu = /* @__PURE__ */ re({
  __name: "DockModuleHost",
  setup(e) {
    const t = Ci().filter((o) => o.presentation !== "card").map((o) => {
      Ke(o.lifecycle.isVisible, (r) => {
        r && Me.markRunning(o.id);
      }, { immediate: !0, flush: "sync" });
      const n = re({
        setup: () => () => De("section", { class: "dock-module-load-error", role: "alert" }, [
          De("div", { style: "display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;" }, [
            De("strong", { style: "font-size: 13px; color: var(--heading);" }, `${o.title} 加载受阻`),
            De("span", { style: "font-size: 11px; padding: 2px 6px; border-radius: 4px; background: var(--surface); color: var(--muted); border: 1px solid var(--border);" }, "代码可能已更新")
          ]),
          De("p", { style: "font-size: 12px; line-height: 1.5; color: var(--muted); margin: 0 0 12px 0;" }, "模块分块代码未就绪。若刚才在终端编写或重新构建了扩展，点击「刷新标签页」即可立即同步最新切片。"),
          De("div", { style: "display: flex; gap: 8px;" }, [
            De("button", {
              type: "button",
              style: "padding: 5px 12px; border-radius: 6px; border: 1px solid var(--border); background: var(--primary, #3b82f6); color: #fff; cursor: pointer; font-size: 12px; font-weight: 500;",
              onClick: () => {
                typeof window < "u" && window.location.reload();
              }
            }, "⟳ 刷新标签页"),
            De("button", {
              type: "button",
              style: "padding: 5px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
              onClick: () => {
                Me.reloadApp(o.id);
              }
            }, "↻ 重试"),
            De("button", {
              type: "button",
              style: "padding: 5px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
              onClick: () => {
                Me.hideApp(o.id);
              }
            }, "隐藏")
          ])
        ])
      });
      return {
        definition: o,
        mounted: q(() => !!ze[o.id]),
        view: Z({
          loader: o.loadView,
          onError(r, l, c, d) {
            d <= 2 ? l() : c();
          },
          errorComponent: n
        })
      };
    });
    return Lt(() => {
      for (const { definition: o } of t)
        Be.close(o.id), Ft.delete(o.id), ze[o.id] = !1;
    }), (o, n) => (p(!0), b(Q, null, Se(s(t), (r) => Ro((p(), b("div", {
      id: r.definition.rootId,
      key: r.definition.id
    }, [
      r.mounted.value ? (p(), X(Si(r.view), {
        key: s(Me).getRenderKey(r.definition.id)
      })) : P("", !0)
    ], 8, Mu)), [
      [bs, r.definition.lifecycle.isVisible()]
    ])), 128));
  }
}), Au = /* @__PURE__ */ Oe(Eu, [["__scopeId", "data-v-fc77be0a"]]);
function hi(e) {
  const t = String(e || "").trim();
  if (!t) return "";
  const o = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(t) ? t : `https://${t}`;
  try {
    const n = new URL(o);
    return n.protocol !== "http:" && n.protocol !== "https:" ? "" : n.href;
  } catch {
    return "";
  }
}
function Bu(e, t) {
  const o = String(e || "").trim();
  if (o)
    try {
      const n = new URL(o, t);
      return n.protocol !== "http:" && n.protocol !== "https:" ? void 0 : n.href;
    } catch {
      return;
    }
}
function es(e) {
  return e.replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/&#(\d+);/g, (t, o) => {
    const n = Number(o);
    return Number.isFinite(n) ? String.fromCodePoint(n) : "";
  }).replace(/&#x([0-9a-f]+);/gi, (t, o) => {
    const n = parseInt(o, 16);
    return Number.isFinite(n) ? String.fromCodePoint(n) : "";
  }).replace(/\s+/g, " ").trim();
}
function ko(e, t) {
  const o = /<meta\b[^>]*>/gi;
  let n;
  for (; (n = o.exec(e)) !== null; ) {
    const r = n[0], l = r.match(/\b(?:property|name)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i), c = (l?.[1] ?? l?.[2] ?? l?.[3] ?? "").toLowerCase();
    if (!c || !t.includes(c)) continue;
    const d = r.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i), a = d?.[1] ?? d?.[2] ?? d?.[3];
    if (a && a.trim())
      return es(a);
  }
}
function Pu(e, t) {
  const o = String(e || "").slice(0, 12e4), n = o.match(/<title[^>]*>([\s\S]*?)<\/title>/i), r = ko(o, ["og:title", "twitter:title"]), l = n ? es(n[1]) : void 0, c = ko(o, ["og:description", "twitter:description", "description"]), d = ko(o, ["og:image", "twitter:image", "twitter:image:src"]), a = ko(o, ["og:site_name", "application-name"]);
  return {
    title: r || l || void 0,
    description: c,
    imageUrl: Bu(d, t),
    siteName: a
  };
}
const he = le({
  isOpen: !1,
  target: null,
  metaLoading: !1,
  meta: null
}), _o = /* @__PURE__ */ new Map();
let ct, St = 0;
async function fi(e, t = !1, o = !0) {
  if (!e) return;
  if (!t && _o.has(e)) {
    he.meta = _o.get(e), he.metaLoading = !1;
    return;
  }
  ct?.abort();
  const n = new AbortController();
  ct = n;
  const r = ++St;
  he.metaLoading = !0, he.meta = null;
  const l = await js(e, { request: o, label: "站点预览" });
  if (r !== St || n.signal.aborted) {
    ct === n && (ct = void 0), r === St && (he.metaLoading = !1);
    return;
  }
  if (!l) {
    ct = void 0, he.metaLoading = !1, he.meta = {
      fetchedAt: Date.now(),
      error: "未授予该站点预览/元信息读取权限；可切换“站点名片”或点击刷新重试授权。"
    };
    return;
  }
  const c = setTimeout(() => n.abort(), 8e3);
  try {
    const d = await fetch(e, {
      method: "GET",
      signal: n.signal,
      credentials: "omit",
      redirect: "follow"
    });
    if (r !== St || n.signal.aborted) return;
    if (!d.ok)
      throw new Error(`HTTP ${d.status}`);
    const a = d.headers.get("content-type") || "";
    if (a && !/html|xml|text/i.test(a)) {
      const u = {
        siteName: new URL(e).hostname,
        fetchedAt: Date.now()
      };
      _o.set(e, u), he.meta = u;
      return;
    }
    const y = await d.text();
    if (r !== St || n.signal.aborted) return;
    const C = { ...Pu(y, d.url || e), fetchedAt: Date.now() };
    _o.set(e, C), he.meta = C;
  } catch (d) {
    if (r !== St || n.signal.aborted) return;
    he.meta = {
      fetchedAt: Date.now(),
      error: d?.message || "未能读取站点元信息"
    };
  } finally {
    clearTimeout(c), ct === n && (ct = void 0), r === St && (he.metaLoading = !1);
  }
}
const hh = {
  open(e) {
    const t = hi(e.url);
    he.target = {
      ...e,
      url: t || e.url
    }, he.isOpen = !0, t ? fi(t) : (he.metaLoading = !1, he.meta = { fetchedAt: Date.now(), error: "仅支持预览 HTTP/HTTPS 网址" });
  },
  refreshMeta() {
    const e = hi(he.target?.url || "");
    e && fi(e, !0, !0);
  },
  updateNote(e) {
    he.target && (he.target = { ...he.target, note: e });
  },
  close() {
    ct?.abort(), ct = void 0, he.isOpen = !1, he.metaLoading = !1;
  }
}, Lo = le({
  isOpen: !1,
  target: null
}), fh = {
  open(e) {
    Lo.target = { ...e }, Lo.isOpen = !0;
  },
  close() {
    Lo.isOpen = !1;
  }
}, Du = { class: "logicweaver-overlays-layer" }, Ru = { id: "vue-notification-root" }, Ou = {
  id: "bili-profile-menu",
  class: "bili-profile-menu",
  hidden: ""
}, Wu = { id: "vue-bili-message-panel-root" }, Nu = { id: "vue-tab-manager-root" }, Fu = { id: "vue-bookmark-menu-root" }, Hu = { id: "vue-bookmark-panel-root" }, zu = { id: "vue-settings-dialog-root" }, ju = { id: "vue-clock-settings-root" }, Vu = { id: "vue-bili-theater-root" }, Ku = { id: "vue-bili-mini-player-root" }, Uu = { id: "vue-aihot-viewer-root" }, Gu = { id: "vue-nav-wheel-root" }, qu = { id: "vue-github-detail-root" }, Yu = { id: "vue-bili-subtitle-modal-root" }, Xu = { id: "vue-bili-video-task-modal-root" }, Ju = { id: "vue-github-task-modal-root" }, Zu = { id: "vue-web-task-modal-root" }, Qu = { id: "vue-web-preview-modal-root" }, ep = { id: "vue-floating-image-viewer-root" }, tp = { id: "vue-command-palette-root" }, op = /* @__PURE__ */ re({
  __name: "AppOverlays",
  setup(e) {
    const t = ge(() => Tt.state.isOpen), o = ge(() => $o.isOpen), n = ge(() => $t.state.isOpen), r = ge(() => er.open), l = ge(() => ft.state.isOpen), c = ge(() => V.isOpen || V.isExpanded), d = ge(() => Bs.isOpen), a = ge(() => ir.isOpen), y = ge(() => Ys.isOpen), L = ge(() => Lo.isOpen), C = ge(() => sr.isOpen), u = ge(() => et.open), k = ge(() => rr.isOpen), w = ge(() => $n.state.isOpen), m = ge(() => Rs.isOpen), h = ge(() => Ws.isOpen), T = ge(() => or.isOpen), E = ge(() => Ae.isOpen), $ = ge(() => hs.isOpen);
    let A;
    Fe(() => {
      A = fs();
    }), mt(() => {
      A?.();
    });
    const O = ge(() => _n.state.isOpen), I = ge(() => he.isOpen), S = Z(() => import("./ProfileMenu-BbX6aGG1.js")), f = Z(() => import("./BookmarkNoteMenu-DBXbOAVO.js")), W = rt(() => import("./BookmarkPanel-Cj77Z1M7.js")), K = Z(() => import("./ClockSettingsMenu-kRXBrIj9.js")), R = rt(() => import("./TabManagerPanel-CrXywBGa.js")), D = rt(() => import("./SettingsDialog-BljJLfwT.js")), M = Z(() => import("./BiliMiniPlayer-DHfapvX0.js")), N = rt(() => import("./BiliTheaterDialog-BzH25QsR.js")), se = Z(() => import("./BiliMessagePanel-8MCEmtie.js")), J = rt(() => import("./AihotViewer--kh36bKg.js")), ae = Z(() => import("./NavWheelOverlay-C21Rfc5U.js")), fe = rt(() => import("./GitHubRepoDetailDrawer-D9oe3YjX.js")), We = rt(() => import("./InPageSideDrawer-S3XD89t-.js")), Pe = Z(() => import("./BiliSubtitleModal-DC3v0hyI.js")), pe = Z(() => import("./BiliVideoTaskModal-BO6mc7ze.js")), be = Z(() => import("./GitHubTaskModal-CrndtKuI.js")), yt = Z(() => import("./WebSiteTaskModal-Djl6aNPD.js")), Te = Z(() => import("./WebSitePreviewModal-Z9ak3L9O.js")), ce = Z(() => import("./FloatingImageViewer-BntJ10eh.js")), He = rt(() => import("./CommandPalette-DDLiACXx.js")), Ee = Z(() => import("./BiliUpPreview-Cjyp5r5l.js")), Ue = Z(() => import("./AppPromptModal-B-uUTQEZ.js")), io = rt(async () => {
      const [wt, Mt] = await Promise.all([
        import("./PluginMarketDialog-iRwhgnHf.js"),
        import("./plugin-market-CuHj6DVO.js")
      ]);
      return hu("logicweaver-market-styles", Mt.default), wt.default;
    });
    return (wt, Mt) => (p(), b("div", Du, [
      i("div", Ru, [
        oe(Qi)
      ]),
      i("div", Ou, [
        oe(s(S))
      ]),
      i("div", Wu, [
        s(h) ? (p(), X(s(se), { key: 0 })) : P("", !0)
      ]),
      i("div", Nu, [
        s(o) ? (p(), X(s(R), { key: 0 })) : P("", !0)
      ]),
      i("div", Fu, [
        s(O) ? (p(), X(s(f), { key: 0 })) : P("", !0)
      ]),
      i("div", Hu, [
        oe(s(W))
      ]),
      i("div", zu, [
        s(l) ? (p(), X(s(D), { key: 0 })) : P("", !0)
      ]),
      i("div", ju, [
        s(n) ? (p(), X(s(K), { key: 0 })) : P("", !0)
      ]),
      i("div", Vu, [
        s(w) ? (p(), X(s(N), { key: 0 })) : P("", !0)
      ]),
      i("div", Ku, [
        s(m) ? (p(), X(s(M), { key: 0 })) : P("", !0)
      ]),
      i("div", Uu, [
        s(r) ? (p(), X(s(J), { key: 0 })) : P("", !0)
      ]),
      i("div", Gu, [
        s(c) ? (p(), X(s(ae), { key: 0 })) : P("", !0)
      ]),
      oe(Au),
      i("div", qu, [
        s(T) ? (p(), X(s(fe), { key: 0 })) : P("", !0)
      ]),
      i("div", Yu, [
        s(d) ? (p(), X(s(Pe), { key: 0 })) : P("", !0)
      ]),
      i("div", Xu, [
        s(a) ? (p(), X(s(pe), { key: 0 })) : P("", !0)
      ]),
      i("div", Ju, [
        s(y) ? (p(), X(s(be), { key: 0 })) : P("", !0)
      ]),
      i("div", Zu, [
        s(L) ? (p(), X(s(yt), { key: 0 })) : P("", !0)
      ]),
      i("div", Qu, [
        s(I) ? (p(), X(s(Te), { key: 0 })) : P("", !0)
      ]),
      i("div", ep, [
        s(C) ? (p(), X(s(ce), { key: 0 })) : P("", !0)
      ]),
      i("div", tp, [
        s(E) ? (p(), X(s(He), { key: 0 })) : P("", !0)
      ]),
      s($) ? (p(), X(s(We), { key: 0 })) : P("", !0),
      s(u) ? (p(), X(s(Ee), { key: 1 })) : P("", !0),
      s(k) ? (p(), X(s(Ue), { key: 2 })) : P("", !0),
      s(t) ? (p(), X(s(io), { key: 3 })) : P("", !0)
    ]));
  }
});
let un = !1;
function np(e = 1800) {
  if (un || typeof window > "u") return;
  const t = () => {
    if (un) return;
    un = !0;
    const o = Ci();
    for (const n of o)
      if (typeof n.loadView == "function")
        try {
          n.loadView().catch(() => {
          });
        } catch {
        }
  };
  "requestIdleCallback" in window ? setTimeout(() => {
    window.requestIdleCallback(t, { timeout: 4e3 });
  }, e) : setTimeout(t, e);
}
const ip = ["data-active-workspace"], sp = /* @__PURE__ */ re({
  __name: "App",
  setup(e, { expose: t }) {
    const o = typeof document > "u" ? "" : document.title, n = {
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
    let r = "", l, c;
    function d(C) {
      C.target === "github" && C.githubRule && Ms(C.githubRule), vs(C.target, C.keyword), C.target === "netease" ? Be.open("music") : eo.enter(C.target === "github" ? "card-github" : "daily-bilibili");
    }
    function a(C, u = "image/svg+xml") {
      if (typeof document > "u") return;
      const k = typeof chrome < "u" && chrome.runtime?.getURL ? chrome.runtime.getURL(C) : C;
      if (r === k) return;
      r = k;
      const w = document.querySelectorAll("link[rel*='icon']");
      if (w.length > 0)
        w.forEach((m) => {
          m.type = u, m.href = k;
        });
      else {
        const m = document.createElement("link");
        m.rel = "icon", m.type = u, m.href = k, document.head.appendChild(m);
      }
    }
    function y() {
      if (typeof document > "u") return;
      const C = n[lo.value] || n.home;
      if (a(C.icon, C.iconType), ee.playing && ee.title) {
        const u = ee.artist ? ` - ${ee.artist}` : "";
        document.title = `▶ ${ee.title}${u}`;
        return;
      }
      if (Vt.playing && Vt.title) {
        document.title = `▶ ${Vt.title} · 电台`;
        return;
      }
      document.title = C.title;
    }
    Ke(
      [
        () => lo.value,
        () => ee.playing,
        () => ee.title,
        () => ee.artist,
        () => Vt.playing,
        () => Vt.title
      ],
      () => {
        y();
      },
      { immediate: !0 }
    );
    const L = q(() => lo.value === "home" ? "" : lo.value);
    return Ke(() => ut.activeId, ki, { immediate: !0, flush: "sync" }), Fe(() => {
      typeof chrome < "u" && chrome.runtime?.onMessage && (c = gs(d)), typeof document < "u" && (document.body.dataset.spa = "1");
      try {
        Hi.bindGlobalListener(), nt.start(), mi.start(), np(), l = setTimeout(() => {
          import("./webdav-auto-sync-DTNdFmJF.js").then(async (C) => {
            const u = await C.runWebDavAutoSync();
            u.status === "error" || u.status === "conflict" ? ue.show({ appType: "sync", appName: "WebDAV 同步", title: "自动同步已暂停", message: u.message || "请检查同步设置。", level: "warning", history: !0, target: { type: "module", moduleId: "sync" }, actionLabel: "查看设置", showActions: !0, duration: 12e3, onClick: () => ft.open("sync") }) : u.status === "downloaded" && ue.show({ appType: "sync", appName: "WebDAV 同步", title: "已恢复云端更新", message: "请刷新已打开的页面以查看同步后的配置。", level: "info", showActions: !1, duration: 6e3 });
          }).catch(() => {
          });
        }, 8e3), setTimeout(() => {
          Vs({ type: "cleanupNativeTabs" });
        }, 400);
      } catch (C) {
        console.warn("[App] Runtime start error:", C);
      }
    }), mt(() => {
      c?.(), l && clearTimeout(l), nt.stop(), mi.stop(), document.body.classList.remove("has-card-fullscreen"), typeof document < "u" && o && (document.title = o);
    }), t({
      activeWorkspaceId: L,
      windowManagerController: Be
    }), (C, u) => (p(), b("div", {
      id: "logicweaver-spa-root",
      class: "logicweaver-spa-root",
      "data-active-workspace": L.value || ""
    }, [
      oe(Dd),
      oe(zd),
      i("nav", {
        id: "mac-dock",
        class: te(["mac-dock", "dock-" + s(Dt).position]),
        "aria-label": "快捷应用栏"
      }, [
        oe(Zi)
      ], 2),
      oe(op)
    ], 8, ip));
  }
}), rp = /* @__PURE__ */ Oe(sp, [["__scopeId", "data-v-4b52d76e"]]), ap = {
  class: "endfield-stage",
  "aria-hidden": "true"
}, lp = {
  class: "rhinelab-stage",
  "aria-hidden": "true"
}, cp = { class: "rhine-scaler" }, dp = { class: "rhine-center-group" }, up = { class: "rhine-auth-status" }, pp = { class: "rhine-auth-text" }, mp = ["hidden"], hp = { class: "rhine-cinema-caption" }, fp = /* @__PURE__ */ re({
  __name: "IntroAnimation",
  setup(e) {
    const t = z(window.innerHeight), o = z(window.innerWidth), n = z(!1), r = z(!1), l = z(10), c = z(1), d = z(0), a = /* @__PURE__ */ new Set();
    let y = 0, L = () => {
    };
    const C = q(() => `${String(Math.round(qe.renderedProgress)).padStart(2, "0")}%`), u = q(() => {
      const S = qe.renderedProgress / 100 * t.value + 10;
      return `${Math.min(S, Math.max(0, t.value - 102)).toFixed(1)}px`;
    }), k = q(() => qe.renderedProgress >= 75 ? "START PROCESSING..." : qe.renderedProgress >= 35 ? "REQUEST RECEIVED" : "ID CONFIRMED : JOYCE MOORE"), w = q(() => qe.finished ? "身份验证通过 · 欢迎进入终端" : qe.status ? `身份信息确认 · ${qe.status.replace(/^.*?\/\s*/, "")}` : "身份信息确认：JOYCE MOORE"), m = q(() => String(Math.max(0.35, Math.min(o.value / 1920, t.value / 1080))));
    function h(S, f) {
      const W = window.setTimeout(() => {
        a.delete(W), S();
      }, f);
      a.add(W);
    }
    function T() {
      window.dispatchEvent(new CustomEvent("logicweaver:intro-complete"));
    }
    function E(S) {
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        T();
        return;
      }
      const f = S ? 180 : 260, W = S ? 200 : 280, K = performance.now(), R = (D) => {
        const M = D - K, N = Math.min(1, M / f), se = 1 - Math.pow(1 - N, 3);
        if (l.value = 10 + se * Math.max(0, o.value - 10), M > f && (c.value = Math.max(0, 1 - (M - f) / W)), M >= f + W) {
          T();
          return;
        }
        y = requestAnimationFrame(R);
      };
      h(() => {
        y = requestAnimationFrame(R);
      }, S ? 60 : 120);
    }
    function $(S) {
      S || (n.value = !0), h(() => {
        r.value = !0, d.value = 6, c.value = 0, h(T, 380);
      }, S ? 40 : 420);
    }
    function A(S) {
      qe.style === "rhinelab" ? $(S) : E(S);
    }
    function O() {
      o.value = window.innerWidth, t.value = window.innerHeight;
    }
    function I(S) {
      qe.finished || (S.key === "Enter" || S.key === " " || S.key === "Escape") && (S.preventDefault(), pt.skip("KEYBOARD SKIP"));
    }
    return Fe(() => {
      document.documentElement.dataset.startupStyle = qe.style, document.documentElement.style.setProperty("--rhine-scale", m.value), window.addEventListener("resize", O, { passive: !0 }), window.addEventListener("keydown", I, !0), L = br(A), Ei();
    }), Lt(() => {
      L(), window.removeEventListener("resize", O), window.removeEventListener("keydown", I, !0), cancelAnimationFrame(y);
      for (const S of a) clearTimeout(S);
      a.clear();
    }), (S, f) => (p(), b("div", {
      class: "intro-vue-content",
      style: Ce({ "--rhine-scale": m.value, opacity: c.value, filter: `blur(${d.value}px)` })
    }, [
      i("div", ap, [
        f[2] || (f[2] = i("div", { class: "endfield-loader-texture" }, null, -1)),
        f[3] || (f[3] = i("div", { class: "endfield-loader-rail" }, null, -1)),
        i("div", {
          class: "endfield-loader-fill",
          style: Ce({ height: `${s(qe).renderedProgress}%` })
        }, null, 4),
        i("div", {
          class: "endfield-loader-meter",
          style: Ce({ top: u.value })
        }, [
          f[1] || (f[1] = i("span", { class: "endfield-loader-tick" }, null, -1)),
          i("b", null, v(C.value), 1),
          i("small", null, v(s(qe).status), 1)
        ], 4),
        f[4] || (f[4] = Rt('<section class="endfield-loader-brand"><span class="endfield-loader-kicker">DEEPSEEK HARNESS</span><strong>END</strong><strong>FIELD</strong><span class="endfield-loader-detail"><i class="endfield-loader-chevron"></i><span>EDGE INTELLIGENCE THEME</span><small>TERRA RESEARCH COMMISSION / BOOT SEQUENCE</small><span class="endfield-loader-squares"><i class="on"></i><i class="on"></i><i class="on"></i><i></i><i></i><i></i><i class="on"></i><i class="on"></i><i></i><i></i><i></i><i></i></span></span><em>OVER THE FRONTIER / INTO THE FRONT</em></section>', 1)),
        i("div", {
          class: "endfield-loader-wipe",
          style: Ce({ width: `${l.value}px`, opacity: l.value > 10 ? 1 : 0 })
        }, null, 4)
      ]),
      i("div", lp, [
        f[12] || (f[12] = Rt('<div class="rhine-background"><svg viewBox="0 0 1920 1080" preserveAspectRatio="none"><g fill="none" stroke="#ffffff" stroke-width="2.5"><path class="rhine-drift-path1" d="M-210 705C-45 705 182 704 247 567C337 377 99 306 4 435S27 680 169 631C309 584 227 314 279 111S568-113 568-113"></path><path class="rhine-drift-path2" d="M1560-80C1374 114 1671 168 1601 323S1371 367 1431 480S1692 666 1559 787S1329 886 1498 1130"></path><circle class="rhine-drift-circle" cx="1450" cy="648" r="346"></circle><circle class="rhine-drift-circle2" cx="1450" cy="648" r="348"></circle></g></svg></div>', 1)),
        i("div", cp, [
          f[10] || (f[10] = Rt('<header class="rhine-brand"><h1>RHINE LAB</h1><div class="rhine-brand-sub">SYNTHESIZE INFORMATION</div><p class="rhine-brand-os"><span class="rhine-brand-analysis"><span style="left:2px;">A</span><span style="left:28px;">N</span><span style="left:55px;">A</span><span style="left:81px;">L</span><span style="left:103px;">Y</span><span style="left:129px;">S</span><span style="left:154px;">I</span><span style="left:166px;">S</span></span><b>OS</b></p></header>', 1)),
          i("button", {
            class: "rhine-skip",
            type: "button",
            title: "点击进入系统 (或按 Enter)",
            onClick: f[0] || (f[0] = (W) => s(pt).skip("ENTER SYSTEM"))
          }, [...f[5] || (f[5] = [
            Ne("ENTER SYSTEM ", -1),
            i("span", null, "↗", -1)
          ])]),
          i("div", dp, [
            f[8] || (f[8] = i("div", { class: "rhine-logo-box" }, [
              i("svg", {
                class: "rhine-logo-svg",
                viewBox: "0 0 310 185",
                "aria-label": "Rhine Lab",
                role: "img"
              }, [
                i("path", {
                  class: "rhine-logo-contour",
                  d: "M295 73C295 41 273 15 240 15C221 15 207 23 192 38C186 43 181 47 176 52C127 96 103 128 70 128C38 128 15 101 15 70C15 39 37 15 70 15C103 15 127 48 156 75C182 99 208 128 240 128C273 128 295 105 295 73Z",
                  fill: "none",
                  stroke: "currentColor",
                  "stroke-width": "26",
                  pathLength: "1"
                }),
                i("path", {
                  class: "rhine-logo-plus",
                  d: "M44 70h50M69 45v50",
                  fill: "none",
                  stroke: "currentColor",
                  "stroke-width": "15"
                }),
                i("path", {
                  class: "rhine-logo-minus",
                  d: "M219 70h44",
                  fill: "none",
                  stroke: "currentColor",
                  "stroke-width": "15"
                }),
                i("text", {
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
            i("div", up, [
              f[6] || (f[6] = i("span", { class: "rhine-auth-dot" }, "·", -1)),
              i("span", pp, v(k.value), 1),
              f[7] || (f[7] = i("i", {
                class: "rhine-cursor",
                "aria-hidden": "true"
              }, null, -1))
            ])
          ]),
          i("div", {
            class: te(["rhine-scan", { active: n.value }]),
            hidden: !n.value
          }, [...f[9] || (f[9] = [
            Rt('<svg viewBox="0 0 1920 1080" aria-hidden="true"><g fill="none" stroke="#080a08" stroke-linecap="round"><circle class="rhine-scan-circle ring-outer" cx="960" cy="540" r="280" stroke-width="2.5"></circle><circle class="rhine-scan-circle ring-white" cx="960" cy="540" r="260" stroke="#fff" stroke-width="3.5"></circle><circle class="rhine-scan-circle ring-inner" cx="960" cy="540" r="220" stroke-width="2"></circle><circle class="rhine-orbit-dot dot-1" cx="960" cy="260" r="8" fill="#ed821b" stroke="none"></circle><circle class="rhine-orbit-dot dot-2" cx="960" cy="820" r="8" fill="#ed821b" stroke="none"></circle><circle class="rhine-scan-core" cx="960" cy="540" r="6" fill="#080a08" stroke="none"></circle></g></svg><span class="rhine-scan-label">PERMISSION AUTHORIZED</span>', 2)
          ])], 10, mp),
          i("div", hp, v(w.value), 1),
          f[11] || (f[11] = i("div", { class: "rhine-powered" }, [
            Ne("POWERED BY "),
            i("b", null, "RHINE LAB"),
            i("i")
          ], -1))
        ]),
        i("div", {
          class: te(["rhine-white", { flash: r.value }]),
          "aria-hidden": "true"
        }, null, 2)
      ])
    ], 4));
  }
}), gp = /* @__PURE__ */ re({
  __name: "ProfileMenu",
  setup(e) {
    function t(o) {
      no.trigger(o);
    }
    return (o, n) => (p(), b(Q, null, [
      i("button", {
        type: "button",
        "data-action": "messages",
        onClick: n[0] || (n[0] = G((r) => t("messages"), ["stop"]))
      }, v(s(g)("profile.menu.notifications")), 1),
      i("button", {
        type: "button",
        "data-action": "tabs",
        onClick: n[1] || (n[1] = G((r) => t("tabs"), ["stop"]))
      }, v(s(g)("profile.menu.tabs")), 1),
      i("button", {
        type: "button",
        "data-action": "refresh",
        onClick: n[2] || (n[2] = G((r) => t("refresh"), ["stop"]))
      }, v(s(g)("profile.menu.refreshBili")), 1),
      i("button", {
        type: "button",
        "data-action": "switch",
        onClick: n[3] || (n[3] = G((r) => t("switch"), ["stop"]))
      }, v(s(g)("profile.menu.switchUser")), 1),
      i("button", {
        type: "button",
        "data-action": "web",
        onClick: n[4] || (n[4] = G((r) => t("web"), ["stop"]))
      }, v(s(g)("profile.menu.biliCenter")), 1)
    ], 64));
  }
}), vp = {
  key: 0,
  "aria-label": "AI 分析任务"
}, yp = { role: "status" }, wp = ["disabled"], bp = ["disabled"], kp = /* @__PURE__ */ re({
  __name: "GitHubStatus",
  setup(e) {
    return (t, o) => s(Ge).message || s(Ge).busy ? (p(), b("section", vp, [
      i("p", yp, v(s(Ge).repo ? `原任务仓库：${s(Ge).repo}。 ` : "") + v(s(Ge).message), 1),
      s(Ge).busy ? (p(), b("button", {
        key: 0,
        type: "button",
        onClick: o[0] || (o[0] = (n) => s(Je).stopAiAnalysis())
      }, "停止后续分析 / 中断等待")) : P("", !0),
      s(Ge).uncertain ? (p(), b(Q, { key: 1 }, [
        o[5] || (o[5] = i("p", null, "AI 结果未确认，已阻止本页再次提交。请到供应商核对请求和计费；本页记录在整页关闭或重载后会丢失。", -1)),
        s(Ge).unlockConfirmation ? (p(), b(Q, { key: 1 }, [
          o[4] || (o[4] = i("p", null, "扩展不能验证供应商任务；确认只解除本页限制，不代表成功，也不会重发请求。", -1)),
          i("button", {
            type: "button",
            disabled: s(Ge).busy,
            onClick: o[2] || (o[2] = (n) => s(Je).acknowledgeAiChecked())
          }, "确认解除本页限制", 8, bp),
          i("button", {
            type: "button",
            onClick: o[3] || (o[3] = (n) => s(Ge).unlockConfirmation = !1)
          }, "保持限制")
        ], 64)) : (p(), b("button", {
          key: 0,
          type: "button",
          disabled: s(Ge).busy,
          onClick: o[1] || (o[1] = (n) => s(Ge).unlockConfirmation = !0)
        }, "我已核对供应商记录", 8, wp))
      ], 64)) : P("", !0)
    ])) : P("", !0);
  }
}), Y = le({ repo: "", text: "", baseline: "", busy: !1, message: "", storedValue: null });
function gi(e, t = !1) {
  if (!e || Y.busy) return;
  if (Y.repo && Y.text !== Y.baseline) {
    Y.message = "请先保存或明确取消当前草稿，再编辑或清除其它备注。";
    return;
  }
  const o = Je.remarks[e]?.userRemark, n = typeof o == "string" ? o : "";
  Object.assign(Y, {
    repo: e,
    baseline: n,
    text: t ? "" : n,
    storedValue: null,
    message: t ? "清除已准备；点击保存才会清除手写备注，AI 简介不变。" : "仅点击保存或 Enter 才写入；草稿只保留在本页内存。"
  });
}
function pn() {
  Y.busy || Object.assign(Y, { repo: "", text: "", baseline: "", storedValue: null, message: "" });
}
async function mn() {
  if (Y.busy || !Y.repo) return;
  const { repo: e, text: t, baseline: o } = Y;
  Y.busy = !0;
  try {
    await Je.updateRepoRemark(e, { userRemark: t.trim() }, o), Object.assign(Y, { repo: "", text: "", baseline: "", storedValue: null, message: `${e} 的备注已保存并回读核对。` });
  } catch (n) {
    Y.message = n instanceof Error ? n.message : "保存未确认，草稿保留，请先读取已保存值核对。";
  } finally {
    Y.busy = !1;
  }
}
async function vi() {
  if (Y.busy || !Y.repo) return;
  const e = Y.repo;
  Y.busy = !0;
  try {
    const o = (await Je.reloadRepoRemarks())[e]?.userRemark;
    if (o !== void 0 && typeof o != "string") throw new Error("保存值格式异常，未变更草稿或覆盖基准。");
    Y.storedValue = o ?? "", Y.baseline = o ?? "", Y.message = "已读取保存值，草稿没有替换。请对比下方保存值；再次点击保存将以草稿替换它。";
  } catch (t) {
    Y.message = t instanceof Error ? t.message : "读取失败，草稿保留。";
  } finally {
    Y.busy = !1;
  }
}
const _p = ["disabled"], xp = ["disabled"], Sp = ["disabled"], Cp = ["disabled"], Tp = {
  key: 0,
  style: { width: "100%", "white-space": "pre-wrap", "overflow-wrap": "anywhere" }
}, yi = /* @__PURE__ */ re({
  __name: "GitHubRemarkEditor",
  props: {
    active: { type: Boolean }
  },
  setup(e) {
    const t = e, o = z(null);
    function n(r) {
      if (!(xi(r) || !t.active)) {
        if (r.key === "Escape") {
          r.preventDefault(), r.stopPropagation(), pn();
          return;
        }
        _i(r, mn);
      }
    }
    return Fe(() => {
      st(() => {
        t.active && !Y.busy && o.value?.focus();
      });
    }), (r, l) => (p(), b("div", {
      class: "gh-inline-remark-box",
      style: { "flex-wrap": "wrap", "max-width": "100%" },
      onClick: l[4] || (l[4] = G(() => {
      }, ["stop"]))
    }, [
      Ro(i("input", {
        ref_key: "input",
        ref: o,
        "onUpdate:modelValue": l[0] || (l[0] = (c) => s(Y).text = c),
        class: "gh-inline-remark-input",
        type: "text",
        maxlength: "100",
        "aria-label": "手写仓库备注",
        placeholder: "备注说明…",
        disabled: s(Y).busy || !e.active,
        onKeydown: n
      }, null, 40, _p), [
        [Sn, s(Y).text]
      ]),
      i("button", {
        type: "button",
        class: "gh-inline-remark-btn save",
        title: "保存备注",
        disabled: s(Y).busy || !e.active,
        onClick: l[1] || (l[1] = //@ts-ignore
        (...c) => s(mn) && s(mn)(...c))
      }, "✓", 8, xp),
      i("button", {
        type: "button",
        class: "gh-inline-remark-btn cancel",
        title: "取消草稿",
        disabled: s(Y).busy || !e.active,
        onClick: l[2] || (l[2] = //@ts-ignore
        (...c) => s(pn) && s(pn)(...c))
      }, "✕", 8, Sp),
      i("button", {
        type: "button",
        disabled: s(Y).busy || !e.active,
        onClick: l[3] || (l[3] = //@ts-ignore
        (...c) => s(vi) && s(vi)(...c))
      }, "读取已保存值", 8, Cp),
      s(Y).storedValue !== null ? (p(), b("p", Tp, "已保存值：" + v(s(Y).storedValue || "（空）"), 1)) : P("", !0)
    ]));
  }
}), $p = {
  key: 0,
  role: "status"
}, Ip = {
  key: 1,
  "aria-label": "未显示仓库的备注草稿"
}, Lp = {
  key: 2,
  class: "gh-search-options",
  style: { margin: "0 0 10px" }
}, Mp = { style: { "font-size": "12px", color: "var(--dim)" } }, Ep = {
  key: 3,
  class: "gh-repos-loading"
}, Ap = {
  key: 4,
  class: "muted small",
  style: { "text-align": "center", padding: "40px 0", "font-size": "13px" }
}, Bp = ["data-repo-name", "onClick", "onContextmenu", "onDragstart"], Pp = ["onClick"], Dp = { class: "gh-card-head" }, Rp = ["checked", "onChange"], Op = ["src"], Wp = ["href", "title"], Np = { class: "owner" }, Fp = { class: "gh-card-body" }, Hp = { class: "gh-card-badges" }, zp = ["title", "onClick"], jp = ["onClick"], Vp = ["title", "onClick"], Kp = { class: "gh-badge-remark-text" }, Up = {
  key: 0,
  class: "desc gh-desc-analyzing",
  title: "正在使用 AI 分析仓库…"
}, Gp = {
  key: 1,
  class: "desc gh-desc-ai",
  title: "AI 中文简介（点击可直接修改，右键可重新分析）"
}, qp = ["title"], Yp = {
  key: 3,
  class: "desc dim"
}, Xp = { class: "meta" }, Jp = { class: "gh-stars" }, Zp = {
  key: 0,
  class: "gh-lang"
}, Qp = {
  key: 1,
  class: "gh-updated"
}, em = {
  key: 6,
  class: "gh-pager"
}, tm = ["disabled"], om = { class: "gh-page-info" }, nm = ["disabled"], im = ["onClick"], sm = /* @__PURE__ */ re({
  __name: "GitHubRepositories",
  props: {
    active: { type: Boolean, default: !0 }
  },
  setup(e) {
    const t = e, o = q(() => !!Y.repo && !ve.cards.some((I) => I.fullName === Y.repo)), n = le({
      visible: !1,
      x: 0,
      y: 0,
      fullName: "",
      folders: [],
      hasRemark: !1,
      url: ""
    }), r = z(null), l = z(!1);
    function c(I, S) {
      const f = I.target;
      if (f instanceof Element) {
        if (ve.batchMode) {
          if (f.closest(".fo-card-more,.gh-badge-folder,.gh-badge-remark,.gh-inline-remark-box")) return;
          I.preventDefault(), I.stopPropagation(), Ct.toggleSelection(S.fullName);
          return;
        }
        f.closest("a,button,.gh-badge-folder,.gh-badge-remark,.fo-card-more,.gh-card-hole,.gh-card-checkbox,.gh-inline-remark-box") || (I.preventDefault(), I.stopPropagation(), nr.open(S.fullName, void 0, S));
      }
    }
    function d(I, S) {
      if (!t.active) return;
      I.preventDefault(), I.stopPropagation();
      const f = 12, W = 160, K = 280, R = Math.min(window.innerWidth - W - f, Math.max(f, I.clientX)), D = Math.min(window.innerHeight - K - f, Math.max(f, I.clientY));
      n.x = R, n.y = D, n.fullName = S.fullName, n.folders = [...S.folders || (S.folder ? [S.folder] : [])], n.hasRemark = !!S.customRemark, n.url = S.url, n.visible = !0, r.value = null, l.value = R > window.innerWidth - 380;
    }
    function a(I, S) {
      d(S, I), r.value = "folder";
    }
    function y() {
      n.visible = !1, r.value = null;
    }
    function L(I) {
      n.folders.includes(I) ? n.folders = n.folders.filter((S) => S !== I) : n.folders.push(I), Je.toggleRepoList(n.fullName, I);
    }
    function C() {
      n.folders = [], Je.clearRepoLists(n.fullName), y();
    }
    function u(I) {
      if (!t.active) return;
      const S = typeof I == "string" ? I : I?.fullName || n.fullName;
      y(), gi(S);
    }
    function k() {
      if (!t.active) return;
      const I = n.fullName;
      y(), gi(I, !0);
    }
    async function w() {
      const I = n.url;
      if (y(), I && t.active)
        try {
          await navigator.clipboard.writeText(I);
        } catch {
        }
    }
    function m() {
      const I = Je.findRepository(n.fullName);
      y(), I && Xs.open({
        fullName: I.full_name,
        description: I.description || "",
        stars: I.stargazers_count,
        language: I.language || void 0,
        updated: I.updated_at
      });
    }
    function h() {
      n.url && window.open(n.url, "_blank", "noreferrer"), y();
    }
    async function T() {
      const I = Je.findRepository(n.fullName);
      if (!I) {
        y();
        return;
      }
      y(), await Je.confirmUnstarRepository(I);
    }
    function E(I) {
      const S = I.target;
      S?.closest(".gh-repo-context-menu") || S?.closest(".gh-inline-remark-box") || y();
    }
    function $(I) {
      I.key === "Escape" && n.visible && y();
    }
    Ke(() => t.active, (I) => {
      window.removeEventListener("pointerdown", E), window.removeEventListener("keydown", $), y(), I && (window.addEventListener("pointerdown", E), window.addEventListener("keydown", $));
    }, { immediate: !0 }), mt(() => {
      window.removeEventListener("pointerdown", E), window.removeEventListener("keydown", $);
    });
    function A(I, S) {
      const f = I.target;
      if (f instanceof Element && f.closest("button,a,input,textarea,select,[contenteditable='true']")) {
        I.preventDefault();
        return;
      }
      Ct.startDrag(S, I);
    }
    const O = q(() => {
      if (ve.cards.length > 0) return !1;
      const I = ar.actionText || "";
      return !!(I.includes("正在读取") || I.includes("正在加载") || I.includes("正在统计") || I.includes("正在同步"));
    });
    return (I, S) => (p(), b(Q, null, [
      s(Y).message ? (p(), b("p", $p, v(s(Y).repo ? `${s(Y).repo}：` : "") + v(s(Y).message), 1)) : P("", !0),
      o.value ? (p(), b("section", Ip, [
        i("p", null, "备注草稿：" + v(s(Y).repo) + "（仓库不在当前列表中，草稿仍保留）", 1),
        oe(yi, {
          active: t.active
        }, null, 8, ["active"])
      ])) : P("", !0),
      s(ve).searchMessage ? (p(), b("div", Lp, [
        i("span", Mp, v(s(ve).searchMessage), 1),
        i("button", {
          type: "button",
          class: "gh-tab",
          style: { padding: "2px 8px", "font-size": "11px", "margin-left": "8px" },
          onClick: S[0] || (S[0] = (f) => s(Ct).resetSearch())
        }, "清空搜索")
      ])) : P("", !0),
      O.value ? (p(), b("div", Ep, [...S[16] || (S[16] = [
        i("div", {
          class: "gh-spinner",
          "aria-hidden": "true"
        }, null, -1),
        i("span", { class: "gh-loading-label" }, "正在读取 GitHub 仓库列表中…", -1)
      ])])) : s(ve).emptyMessage ? (p(), b("p", Ap, v(s(ve).emptyMessage), 1)) : P("", !0),
      s(ve).cards.length ? (p(), b("div", {
        key: 5,
        class: te(["repos gh-grid", { "gh-batch-active": s(ve).batchMode }])
      }, [
        (p(!0), b(Q, null, Se(s(ve).cards, (f) => (p(), b("article", {
          key: f.fullName,
          class: te(["repo gh-card", { selected: f.selected }]),
          "data-repo-name": f.fullName,
          draggable: "true",
          onClick: (W) => c(W, f),
          onContextmenu: (W) => d(W, f),
          onDragstart: (W) => A(W, f.fullName)
        }, [
          i("button", {
            class: "fo-card-more",
            type: "button",
            "aria-label": "更多操作",
            title: "更多操作",
            onClick: G((W) => d(W, f), ["stop"])
          }, "⋮", 8, Pp),
          i("div", Dp, [
            i("label", {
              class: "gh-card-hole",
              title: "点击勾选此仓库",
              onClick: S[1] || (S[1] = G(() => {
              }, ["stop"]))
            }, [
              i("input", {
                class: "gh-card-checkbox",
                type: "checkbox",
                checked: f.selected,
                onChange: (W) => s(Ct).setSelection(f.fullName, W.target.checked)
              }, null, 40, Rp),
              S[17] || (S[17] = i("span", { class: "gh-hole-inner" }, null, -1))
            ]),
            i("img", {
              class: "gh-owner-avatar",
              src: f.avatarUrl || "assets/github-star.svg",
              alt: "",
              loading: "lazy",
              referrerpolicy: "no-referrer",
              onError: S[2] || (S[2] = (W) => W.target.src = "assets/github-star.svg")
            }, null, 40, Op),
            i("a", {
              href: f.url,
              target: "_blank",
              rel: "noreferrer",
              class: "name",
              title: f.fullName
            }, [
              i("span", Np, v(f.owner) + "/", 1),
              Ne(v(f.name), 1)
            ], 8, Wp)
          ]),
          i("div", Fp, [
            i("div", Hp, [
              f.folders && f.folders.length ? (p(!0), b(Q, { key: 0 }, Se(f.folders, (W) => (p(), b("span", {
                key: W,
                class: "gh-badge-folder",
                title: `本地分组：${W}（点击管理所属列表）`,
                onClick: G((K) => a(f, K), ["stop"])
              }, " 📁 " + v(W), 9, zp))), 128)) : (p(), b("span", {
                key: 1,
                class: "gh-badge-folder uncat",
                title: "未分类（点击加入 本地分组）",
                onClick: G((W) => a(f, W), ["stop"])
              }, " ＋ 未分类 ", 8, jp)),
              s(Y).repo === f.fullName ? (p(), X(yi, {
                key: 2,
                active: t.active
              }, null, 8, ["active"])) : f.customRemark ? (p(), b("span", {
                key: 3,
                class: "gh-badge-remark",
                title: `备注：${f.customRemark}（点击就地修改）`,
                onClick: G((W) => u(f), ["stop"])
              }, [
                S[18] || (S[18] = i("span", { class: "gh-badge-remark-icon" }, "💬", -1)),
                i("span", Kp, v(f.customRemark), 1)
              ], 8, Vp)) : P("", !0)
            ]),
            f.descriptionKind === "analyzing" ? (p(), b("p", Up, [...S[19] || (S[19] = [
              i("span", { class: "gh-ai-sparkle" }, "✨", -1),
              Ne(" 正在使用 AI 分析仓库并提炼中文介绍…", -1)
            ])])) : f.descriptionKind === "ai" ? (p(), b("p", Gp, [
              S[20] || (S[20] = i("span", { class: "gh-ai-tag-flag" }, "🤖", -1)),
              Ne(v(f.description), 1)
            ])) : f.descriptionKind === "plain" ? (p(), b("p", {
              key: 2,
              class: "desc",
              title: f.description
            }, v(f.description), 9, qp)) : (p(), b("p", Yp, "暂无描述"))
          ]),
          i("div", Xp, [
            i("span", Jp, "★ " + v(f.stars), 1),
            f.language ? (p(), b("span", Zp, v(f.language), 1)) : P("", !0),
            f.updated ? (p(), b("span", Qp, "更新 " + v(f.updated), 1)) : P("", !0)
          ])
        ], 42, Bp))), 128))
      ], 2)) : P("", !0),
      s(ve).totalPages > 1 ? (p(), b("div", em, [
        i("button", {
          class: "gh-page-btn",
          type: "button",
          disabled: s(ve).page <= 1,
          onClick: S[3] || (S[3] = (f) => s(Ct).changePage(s(ve).page - 1))
        }, "‹ 上一页", 8, tm),
        i("span", om, v(s(ve).page) + " / " + v(s(ve).totalPages) + " · 共 " + v(s(ve).totalItems) + " 个" + v(s(ve).serverPaged ? ` · 已加载 ${s(ve).loadedItems}` : ""), 1),
        i("button", {
          class: "gh-page-btn",
          type: "button",
          disabled: s(ve).page >= s(ve).totalPages,
          onClick: S[4] || (S[4] = (f) => s(Ct).changePage(s(ve).page + 1))
        }, "下一页 ›", 8, nm)
      ])) : P("", !0),
      (p(), X(vt, { to: "body" }, [
        t.active && n.visible ? (p(), b("div", {
          key: 0,
          class: "fo-cover-context-menu gh-repo-context-menu",
          style: Ce({ left: `${n.x}px`, top: `${n.y}px` }),
          onClick: S[14] || (S[14] = G(() => {
          }, ["stop"])),
          onContextmenu: S[15] || (S[15] = G(() => {
          }, ["prevent"]))
        }, [
          i("div", {
            class: te(["gh-menu-has-sub", { "is-active": r.value === "folder" }]),
            onMouseenter: S[6] || (S[6] = (f) => r.value = "folder")
          }, [
            S[21] || (S[21] = i("button", {
              class: "fo-cover-menu-item with-sub-arrow",
              type: "button"
            }, [
              i("span", null, "📁 所属 本地分组"),
              i("span", { class: "sub-arrow" }, "›")
            ], -1)),
            i("div", {
              class: te(["gh-sub-flyout", { "flyout-left": l.value }]),
              onClick: S[5] || (S[5] = G(() => {
              }, ["stop"]))
            }, [
              i("button", {
                class: te(["fo-cover-menu-item", { primary: n.folders.length === 0 }]),
                type: "button",
                onClick: C
              }, v(n.folders.length === 0 ? "✓ " : "  ") + "＋ 设为未分类（清空列表） ", 3),
              (p(!0), b(Q, null, Se(s(Je).cats, (f) => (p(), b("button", {
                key: f,
                class: te(["fo-cover-menu-item", { primary: n.folders.includes(f) }]),
                type: "button",
                onClick: (W) => L(f)
              }, v(n.folders.includes(f) ? "✓ " : "  ") + "📁 " + v(f), 11, im))), 128))
            ], 2)
          ], 34),
          i("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: S[7] || (S[7] = (f) => r.value = null),
            onClick: S[8] || (S[8] = (f) => u())
          }, " ✏️ 编辑备注… ", 32),
          i("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: S[9] || (S[9] = (f) => r.value = null),
            onClick: m
          }, " 创建任务 ", 32),
          n.hasRemark ? (p(), b("button", {
            key: 0,
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: S[10] || (S[10] = (f) => r.value = null),
            onClick: k
          }, " 🗑️ 清除备注 ", 32)) : P("", !0),
          i("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: S[11] || (S[11] = (f) => r.value = null),
            onClick: w
          }, " 📋 复制仓库链接 ", 32),
          i("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: S[12] || (S[12] = (f) => r.value = null),
            onClick: h
          }, " ↗ 在 GitHub 打开 ", 32),
          i("button", {
            class: "fo-cover-menu-item danger",
            type: "button",
            onMouseenter: S[13] || (S[13] = (f) => r.value = null),
            onClick: T
          }, " ⭐ 取消 Star ", 32)
        ], 36)) : P("", !0)
      ]))
    ], 64));
  }
}), rm = /* @__PURE__ */ Oe(sm, [["__scopeId", "data-v-779e37c6"]]), am = { class: "gh-batch-bar-left" }, lm = { class: "gh-batch-count-tip" }, cm = { id: "gh-batch-selected-count" }, dm = {
  key: 0,
  "aria-label": "批量归属列表确认"
}, um = ["disabled"], pm = ["disabled"], mm = { class: "gh-batch-bar-right" }, hm = ["disabled"], fm = ["disabled"], gm = ["disabled"], vm = /* @__PURE__ */ re({
  __name: "GitHubBatchBar",
  props: {
    active: { type: Boolean, default: !0 }
  },
  setup(e) {
    const t = e, o = Ht(), n = z(null), r = q(() => {
      const d = [
        { value: "", label: "未分类（清空所选仓库的所有列表所属）", icon: "🌐" }
      ];
      return lr.folders.filter((a) => a.kind === "custom").forEach((a) => {
        d.push({ value: a.title, label: a.title, icon: "📁" });
      }), d;
    });
    function l() {
      t.active && (o.value = Je.prepareBatchMove(), n.value = null);
    }
    async function c() {
      const d = o.value, a = n.value;
      if (!t.active || !d || a === null || Kt.busy) return;
      await d.submit(a) && o.value === d && (o.value = void 0);
    }
    return Ke(() => t.active && Et.active, (d) => {
      d || (o.value = void 0);
    }), (d, a) => (p(), b(Q, null, [
      i("div", am, [
        i("button", {
          type: "button",
          class: "gh-batch-action-btn",
          id: "gh-batch-select-all-btn",
          onClick: a[0] || (a[0] = (y) => s(So).toggleSelectAll())
        }, v(s(Et).allSelected ? "取消全选" : "全选"), 1),
        i("span", lm, [
          a[5] || (a[5] = Ne("已选择 ", -1)),
          i("b", cm, v(s(Et).selectedCount), 1),
          a[6] || (a[6] = Ne(" 项", -1))
        ])
      ]),
      o.value ? (p(), b("section", dm, [
        i("p", null, "仅操作打开选择器时的 " + v(o.value.names.length) + " 个仓库；后来勾选的仓库不加入。", 1),
        i("details", null, [
          a[7] || (a[7] = i("summary", null, "查看本次仓库清单", -1)),
          i("ul", null, [
            (p(!0), b(Q, null, Se(o.value.names, (y) => (p(), b("li", { key: y }, v(y), 1))), 128))
          ])
        ]),
        oe(Xi, {
          "model-value": n.value ?? "",
          options: r.value,
          disabled: s(Kt).busy,
          placeholder: "请选择目标列表",
          size: "sm",
          style: { "max-width": "260px" },
          "onUpdate:modelValue": a[1] || (a[1] = (y) => n.value = String(y))
        }, null, 8, ["model-value", "options", "disabled"]),
        i("button", {
          type: "button",
          disabled: !t.active || s(Kt).busy || n.value === null,
          onClick: c
        }, "确认加入列表", 8, um),
        i("button", {
          type: "button",
          disabled: s(Kt).busy,
          onClick: a[2] || (a[2] = (y) => o.value = void 0)
        }, "取消", 8, pm)
      ])) : P("", !0),
      i("div", mm, [
        i("button", {
          type: "button",
          class: "gh-batch-action-btn",
          id: "gh-batch-move-btn",
          disabled: !t.active || s(Kt).busy || s(Et).selectedCount === 0,
          title: "固定当前选择，批量加入所选本地分组",
          onClick: l
        }, " 📁 归入本地分组 ", 8, hm),
        i("button", {
          type: "button",
          class: "gh-batch-action-btn",
          id: "gh-batch-ai-btn",
          disabled: s(Et).selectedCount === 0,
          title: "批量使用 AI 生成中文介绍",
          onClick: a[3] || (a[3] = (y) => s(So).analyzeAi())
        }, " ✨ 批量 AI 分析 ", 8, fm),
        i("button", {
          type: "button",
          class: "gh-batch-action-btn danger",
          id: "gh-batch-unstar-btn",
          disabled: s(Et).selectedCount === 0,
          title: "从 GitHub 批量取消 Star 收藏",
          onClick: a[4] || (a[4] = (y) => s(So).unstar())
        }, " 🗑 取消收藏 ", 8, gm)
      ])
    ], 64));
  }
}), ym = Z(() => import("./GitHubWorkspaceCard-oLIaFhGO.js")), wm = Z(() => import("./TabManagerPanel-CrXywBGa.js")), bm = Z(() => import("./BookmarkNoteMenu-DBXbOAVO.js")), km = Z(() => import("./BookmarkPanel-Cj77Z1M7.js")), _m = Z(() => import("./SettingsDialog-BljJLfwT.js")), xm = Z(() => import("./SettingsView-xM51OSv9.js").then((e) => e.S)), Sm = Z(() => import("./ClockSettingsMenu-kRXBrIj9.js")), Cm = Z(() => import("./BiliTheaterDialog-BzH25QsR.js")), Tm = Z(() => import("./BiliMiniPlayer-DHfapvX0.js")), $m = Z(() => import("./BiliMessagePanel-8MCEmtie.js")), Im = Z(() => import("./BilibiliWorkspace-Ck5WfaGg.js")), Lm = Z(() => import("./AihotFeed-BxEti5SA.js")), Mm = Z(() => import("./GitHubTrending-i2Z7PiR3.js")), Em = Z(() => import("./AihotViewer--kh36bKg.js")), Am = Z(() => import("./NavWheelOverlay-C21Rfc5U.js")), Bm = Z(() => import("./StandaloneHost-DqM9q1Yv.js"));
function ne(e, t, o, n) {
  t.spaOwned && document.getElementById("vue-spa-root") || t.id !== "github-workspace" && t.id.startsWith("github-") && document.getElementById("vue-github-workspace-root") || e.register({
    id: t.id,
    title: t.title,
    order: t.order,
    eager: !0,
    roots: [t.root],
    capabilities: t.capabilities,
    mount: ({ getRoot: r }) => {
      const l = r(t.root);
      if (!l) return;
      if (document.getElementById("vue-spa-root") && t.id !== "spa-app")
        return n?.setMounted?.(!0), () => {
          n?.setMounted?.(!1);
        };
      const c = l.innerHTML, d = xn(o);
      d.config.errorHandler = (a, y, L) => {
        console.error(`LogicWeaver Vue feature failed: ${t.id} (${L})`, a), l.dataset.vueError = "1";
      };
      try {
        d.mount(l), n?.setMounted?.(!0);
      } catch (a) {
        throw n?.setMounted?.(!1), l.innerHTML = c, a;
      }
      return () => {
        n?.setMounted?.(!1), d.unmount();
      };
    }
  });
}
function Pm(e) {
  e.register({
    id: "intro",
    title: "启动动画",
    order: 10,
    eager: !0,
    roots: ["endfield-loader"],
    capabilities: ["ui:intro", "boot:progress"],
    mount: () => {
      const t = document.getElementById("endfield-loader");
      if (!pt.enabled) {
        t?.remove(), document.body.classList.remove("is-starting");
        return;
      }
      if (!t) return;
      const o = xn(fp);
      let n = !1;
      const r = () => {
        e.stop("intro");
      };
      window.addEventListener("logicweaver:intro-complete", r, { once: !0 }), o.mount(t);
      const l = window.setTimeout(() => {
        pt.finish("基础界面已就绪，在线服务继续后台加载", !0), window.setTimeout(() => {
          n || (r(), t?.remove(), document.body.classList.remove("is-starting"));
        }, 600);
      }, 8e3);
      return () => {
        n || (n = !0, clearTimeout(l), window.removeEventListener("logicweaver:intro-complete", r), o.unmount(), t.remove(), document.body.classList.remove("is-starting"));
      };
    }
  }), ne(e, { id: "spa-app", title: "纯血 SPA 单根调度器", order: 15, root: "vue-spa-root", capabilities: ["ui:spa-root", "workspace:keepalive"] }, rp), document.getElementById("vue-spa-root") || ne(e, { id: "bili-companions", title: "b站伴随窗口", order: 19, root: "vue-bili-companions-root", capabilities: ["ui:dock-companion"] }, Bm), ne(e, { id: "notifications", title: "通知中心", order: 20, root: "vue-notification-root", capabilities: ["ui:toast", "notification:dedupe"] }, Qi), ne(e, { id: "profile-menu", title: "头像右键菜单", order: 21, root: "bili-profile-menu", capabilities: ["ui:profile-menu", "profile:actions"] }, gp, no), ne(e, { id: "mac-dock", title: "底部快捷应用 Dock 栏", order: 23, root: "mac-dock", capabilities: ["ui:mac-dock", "dock:navigate"] }, Zi, dt), ne(e, { id: "hero-clock", title: "首屏中央时钟", order: 26, root: "hero-clock", capabilities: ["ui:hero-clock", "clock:read"] }, Vi), ne(e, { id: "search-box", title: "首屏搜索框", order: 27, root: "search", capabilities: ["ui:search-box", "search:actions"] }, bi), ne(e, { id: "home-music", title: "首屏音乐播放器", order: 28, root: "task-thread-home", capabilities: ["ui:home-music", "music:playback"] }, Ki, tt), ne(e, { id: "launcher-groups", title: "首页书签看板", order: 29, root: "launcher-groups", capabilities: ["ui:launcher-groups", "launcher:navigate"] }, Ji), ne(e, { id: "weather-widget", title: "首屏天气小部件", order: 39, root: "weather-body", capabilities: ["ui:weather-widget", "weather:read"] }, ji), ne(e, { id: "github-workspace", title: "GitHub 独立页 Vue 工作台", order: 49, root: "vue-github-workspace-root", capabilities: ["ui:github-workspace"] }, ym), ne(e, { id: "github-status", title: "GitHub 同步状态", order: 50, root: "vue-github-status-root", capabilities: ["ui:github-status", "github:sync-read"] }, kp, cr), ne(e, { id: "github-folders", title: "GitHub 文件夹导航", order: 55, root: "gh-folder-list", capabilities: ["ui:github-folders", "github:categorize-drop"] }, Js, dr), ne(e, { id: "github-hero", title: "GitHub 分类摘要", order: 56, root: "gh-hero", capabilities: ["ui:github-summary", "github:actions"] }, Zs, ur), ne(e, { id: "github-repositories", title: "GitHub 仓库列表", order: 57, root: "vue-github-repositories-root", capabilities: ["ui:github-repositories", "github:repository-actions", "github:paging"] }, rm, Ct), ne(e, { id: "github-batch-bar", title: "GitHub Star 批量操作工具栏", order: 58, root: "gh-batch-bar", capabilities: ["ui:github-batch-bar", "github:batch-actions"] }, vm, So), ne(e, { id: "tab-manager", spaOwned: !0, title: "独立标签页管理", order: 71, root: "vue-tab-manager-root", capabilities: ["ui:tab-manager", "tabs:explicit"] }, wm, Pi), ne(e, { id: "bookmark-menu", title: "书签上下文操作与备注菜单", order: 72, root: "vue-bookmark-menu-root", capabilities: ["ui:bookmark-menu", "bookmark:edit"] }, bm, _n), ne(e, { id: "bookmark-panel", title: "浏览器书签侧边滑动视窗", order: 77, root: "vue-bookmark-panel-root", capabilities: ["ui:bookmark-panel", "bookmarks:panel"] }, km, kn), ne(e, { id: "settings-page", title: "独立设置页 Vue 工作台", order: 79, root: "vue-options-root", capabilities: ["ui:settings-page"] }, xm), ne(e, { id: "settings-dialog", title: "全局设置中心视窗", order: 80, root: "vue-settings-dialog-root", capabilities: ["ui:settings-dialog", "settings:manage"] }, _m, ft), ne(e, { id: "clock-settings-menu", spaOwned: !0, title: "中央时钟偏好配置菜单", order: 82, root: "vue-clock-settings-root", capabilities: ["ui:clock-settings", "clock:preference-edit"] }, Sm, $t), ne(e, { id: "bili-theater-dialog", title: "Bilibili 沉浸剧场与评论区弹窗", order: 85, root: "vue-bili-theater-root", capabilities: ["ui:bili-theater", "bili:playback"] }, Cm, $n), ne(e, { id: "bili-mini-player", title: "Bilibili 悬浮迷你播放器", order: 85, root: "vue-bili-mini-player-root", capabilities: ["ui:bili-mini-player", "bili:playback"] }, Tm), ne(e, { id: "aihot-viewer", spaOwned: !0, title: "AI HOT 资讯文章阅读器", order: 88, root: "vue-aihot-viewer-root", capabilities: ["ui:aihot-viewer", "viewer:aihot"] }, Em, Ii), ne(e, { id: "nav-wheel", title: "辐射状快捷动作轮盘与悬浮球", order: 95, root: "vue-nav-wheel-root", capabilities: ["ui:nav-wheel", "nav:radial-menu"] }, Am, we), ne(e, { id: "bili-message-panel", spaOwned: !0, title: "Bilibili 消息与互动通知中心", order: 102, root: "vue-bili-message-panel-root", capabilities: ["ui:bili-message-panel", "bili:messages"] }, $m, Bt), ne(e, { id: "bili-favorites", spaOwned: !0, title: "b站插件 Vue 外壳", order: 110, root: "vue-bili-favorites-root", capabilities: ["ui:bili-favorites-shell", "bilibili:favorites"] }, Im, Ti), ne(e, { id: "aihot-feed", spaOwned: !0, title: "AI HOT 资讯流全功能聚合看板", order: 112, root: "vue-aihot-root", capabilities: ["ui:aihot-feed", "aihot:aggregate"] }, Lm, $i), ne(e, { id: "github-trending", spaOwned: !0, title: "GitHub 趋势榜与热门流", order: 114, root: "vue-github-trending-root", capabilities: ["ui:github-trending", "github:trending"] }, Mm, Qs);
}
ys();
ws();
const Pn = fr(In);
jr();
Vr(In);
Pm(Pn);
(async () => {
  document.getElementById("vue-bili-favorites-root") && !document.getElementById("vue-spa-root") && await import("./bilibili-channel.service-DnhoP1ij.js"), await wr(), await Pn.startEager(), pt.notifyBootReady(), setTimeout(() => {
    wi.loadBookmarks();
  }, 60);
})().catch((e) => console.error("[LogicWeaver] 页面启动失败", e));
window.addEventListener("pagehide", () => {
  Pn.stopAll();
}, { once: !0 });
export {
  Lo as A,
  _t as B,
  Xi as C,
  Au as D,
  he as E,
  hh as F,
  hi as G,
  Ae as H,
  zi as I,
  In as J,
  et as K,
  Er as L,
  fp as _,
  Pi as a,
  Xn as b,
  $t as c,
  Jn as d,
  hu as e,
  uh as f,
  nt as g,
  we as h,
  rc as i,
  An as j,
  to as k,
  pc as l,
  mh as m,
  V as n,
  ph as o,
  ac as p,
  mc as q,
  dc as r,
  ft as s,
  $o as t,
  Ui as u,
  uc as v,
  fh as w,
  hc as x,
  fc as y,
  gp as z
};
