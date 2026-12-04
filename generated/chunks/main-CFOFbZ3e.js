import { b as Bo, a as yn, s as hr, c as mr, d as _i, e as bn, p as so, S as kn, u as Ve, f as fr, g as gr, i as wr, h as vr } from "./drawer-store-D-RiUR2L.js";
import { t as m, c as tt, o as _n, _ as De, i as xn, e as yr } from "./_plugin-vue_export-helper-DUfK8-rK.js";
/* empty css                */
import { c as xi, r as ue, a as It, w as ot, b as z, d as re, o as je, e as gt, f as p, g as y, u as r, t as g, F as Z, h as n, i as Le, j as P, k as V, n as ve, l as oe, T as ft, m as Fe, p as Do, v as Ci, q as ie, s as Y, x as ut, y as Wt, z as Qt, A as q, B as mi, C as $o, D as zt, E as Ft, G as J, H as We, I as Cn, J as br, K as kr } from "./vendor-vue-CDQTI_pw.js";
import { n as de, a as ao } from "./store-Bxhyr6qO.js";
import { s as Yo, b as ji, a as _r } from "./history-contract-DZ4kPpbK.js";
import { h as et, i as xr, a as ee } from "./store-C-A78iZh.js";
import { n as eo, m as dt, f as pt, a as Cr, s as Sr, b as Sn, c as Pt, d as lo } from "./store-B_1EGIWv.js";
import { g as Tn, a as Ln, b as In, c as ht, d as Xt, e as Ke, f as Xe, h as fe, i as Tr, j as $t, k as Vt, l as Lr } from "./github.service-CwAyYEAa.js";
import { c as Ir, t as $r, a as Mr, b as Er, d as Ar, e as Wr } from "./calendar.service-BmPmf8Dm.js";
import { W as Mo, b as Pr } from "./wallpaper.service-BkYdmLEo.js";
import { w as Ee, s as Si, P as Br, i as Eo, D as Xo, a as Vi, g as ze, p as Dr, L as Rr, b as wt, c as Nr, d as Or, e as xt, l as $n } from "./window-manager.store-DYh1bOf9.js";
import { s as Lt } from "./store-C_scyq-g.js";
import { b as Jt, a as Mn, c as Fr, d as Hr } from "./up-group-manager-store-CKODq8SX.js";
import { b as Ki } from "./bilibili.service-Brip_1AT.js";
import { biliMiniPlayerController as xo, biliMiniPlayerState as zr } from "./mini-player-store-DKYv2z8A.js";
import { biliMessagePanelController as _t, biliMessagePanelState as jr } from "./message-panel-store-DjeGKbL6.js";
import { r as Vr, a as Kt } from "./radio-player-BLw2Bs8h.js";
import { s as Kr, a as Ur } from "./stickers.service-C_zvKQDc.js";
import { a as Ti, b as Gr } from "./store-1dpGjiUr.js";
import { w as vt, h as qr, r as fi } from "./storage-repo-CeKQXDMh.js";
import { a as En, b as Yr } from "./aihot.service-D0nXaqSw.js";
import { g as An, T as Xr, i as Jr, a as Zr, b as Qr, c as es, G as ts, d as os } from "./github-task-modal-store-CZDayxQM.js";
import { fullscreenCardsController as Ct } from "./fullscreen-cards.store-Dhj6A5Uy.js";
import { g as is, L as Ao } from "./LauncherTileContent-y5xWMh8H.js";
import { k as ns, m as rs } from "./core-utils-KTt-RZby.js";
import { s as ss } from "./runtime-protocol-C_r09aKr.js";
import { C as Wn, r as Ui, u as Jo, n as as, B as Gi, a as yt, w as qi, e as ls } from "./view-styles-CZpsErcV.js";
import cs from "./LauncherBookGuideDialog-DFb4FdDK.js";
import { u as ds } from "./InlineEditStatus.vue_vue_type_style_index_0_scoped_c63d0c6d_lang-Db4hlMrS.js";
import { d as st } from "./resilient-async-component-CDHnZVNk.js";
import { g as us, a as ps } from "./repo-detail-store-C_T1YnQV.js";
import { e as hs } from "./origin-permissions-B9FToeeV.js";
import { r as ms } from "./workspace-search-DZI-xSz3.js";
import { s as fs } from "./search-rule-BdepieXP.js";
const gs = /^[a-z][a-z0-9]*(?:[.:-][a-z0-9]+)*$/;
function ws() {
  const e = /* @__PURE__ */ new Map(), t = /* @__PURE__ */ new Map();
  function o(a) {
    if (!a || !gs.test(a.id)) throw new TypeError(`Invalid command id: ${a?.id || ""}`);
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
    const w = t.get(a);
    return w ? (w.abort(), t.delete(a), !0) : !1;
  }
  async function s(a, w, $ = "api") {
    const L = e.get(a);
    if (!L) throw new Error(`Unknown command: ${a}`);
    if (L.enabled && !L.enabled()) return;
    const u = L.concurrency || "replace";
    if (t.has(a)) {
      if (u === "drop") return;
      u === "replace" && i(a);
    }
    const C = new AbortController();
    u !== "parallel" && t.set(a, C);
    try {
      return await L.run(w, { signal: C.signal, source: $ });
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
    return Object.freeze([...e.values()].map(l).sort((a, w) => a.category.localeCompare(w.category, "zh") || a.title.localeCompare(w.title, "zh")));
  }
  function d(a, w = 20) {
    const $ = String(a || "").trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    if (!$.length) return c().slice(0, w);
    const L = [...e.values()].map((u) => {
      const C = l(u), v = C.title.toLocaleLowerCase(), h = `${C.id} ${v} ${C.category} ${C.description} ${C.keywords.join(" ")}`.toLocaleLowerCase();
      if (!$.every((k) => h.includes(k))) return null;
      let f = 0;
      for (const k of $)
        C.id === k ? f += 200 : C.id.startsWith(k) && (f += 120), v === k ? f += 160 : v.startsWith(k) ? f += 100 : v.includes(k) && (f += 60), C.keywords.some((E) => E.toLocaleLowerCase().startsWith(k)) && (f += 40);
      return { item: C, score: f };
    }).filter((u) => !!u);
    return L.sort((u, C) => C.score - u.score || u.item.title.localeCompare(C.item.title, "zh")), Object.freeze(L.slice(0, Math.max(1, w)).map((u) => u.item));
  }
  return Object.freeze({ register: o, execute: s, cancel: i, has: (a) => e.has(a), list: c, search: d });
}
const Ro = ws(), vs = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
function ys(e) {
  const t = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), s = /* @__PURE__ */ new Map();
  function l(u) {
    if (!u || !vs.test(u.id)) throw new TypeError(`Invalid feature id: ${u?.id || ""}`);
    if (!u.title?.trim() || typeof u.mount != "function") throw new TypeError(`Feature ${u.id} requires title and mount()`);
    if (t.has(u.id)) throw new Error(`Feature already registered: ${u.id}`);
    return t.set(u.id, Object.freeze({
      ...u,
      order: Number(u.order) || 100,
      eager: u.eager === !0,
      roots: Object.freeze([...u.roots || []]),
      capabilities: Object.freeze([...u.capabilities || []])
    })), () => {
      a(u.id), s.delete(u.id), t.delete(u.id);
    };
  }
  function c(u) {
    return typeof u == "function" ? u : u && typeof u.unmount == "function" ? () => u.unmount() : () => {
    };
  }
  function d(u) {
    if (o.has(u)) return Promise.resolve(o.get(u)?.cleanup);
    if (i.has(u)) return i.get(u);
    const C = t.get(u);
    if (!C) return Promise.reject(new Error(`Unknown feature: ${u}`));
    s.delete(u);
    const v = new AbortController(), h = Object.freeze({
      signal: v.signal,
      commands: e,
      getRoot: (k) => document.getElementById(k)
    }), f = Promise.resolve().then(() => C.mount(h)).then((k) => (i.delete(u), o.set(u, { cleanup: k, controller: v }), k), (k) => {
      throw i.delete(u), s.set(u, k), v.abort(), k;
    });
    return i.set(u, f), f;
  }
  async function a(u) {
    const C = i.get(u);
    if (C)
      try {
        await C;
      } catch {
        return;
      }
    const v = o.get(u);
    v && (o.delete(u), v.controller.abort(), await c(v.cleanup)());
  }
  async function w() {
    const u = typeof document < "u" && !!(document.getElementById("vue-spa-root") || document.getElementById("logicweaver-spa-root")), C = [...t.values()].filter((f) => !(!f.eager || !u && f.roots && f.roots.length > 0 && !f.roots.some((E) => !!document.getElementById(E)))).sort((f, k) => (f.order || 100) - (k.order || 100)), h = (await Promise.allSettled(C.map((f) => d(f.id)))).flatMap((f, k) => f.status === "rejected" ? [{ id: C[k].id, reason: f.reason }] : []);
    h.length && console.warn("LogicWeaver Vue features failed to mount", h);
  }
  async function $() {
    const u = [...o.keys()].reverse();
    await Promise.allSettled(u.map(a));
  }
  function L() {
    return Object.freeze([...t.values()].map((u) => Object.freeze({
      id: u.id,
      title: u.title,
      order: u.order || 100,
      eager: u.eager === !0,
      roots: Object.freeze([...u.roots || []]),
      capabilities: Object.freeze([...u.capabilities || []]),
      status: i.has(u.id) ? "mounting" : o.has(u.id) ? "mounted" : s.has(u.id) ? "failed" : "registered",
      error: s.has(u.id) ? String(s.get(u.id)?.message || s.get(u.id) || "Feature mount failed") : ""
    })).sort((u, C) => u.order - C.order));
  }
  return Object.freeze({ register: l, start: d, startEager: w, stop: a, stopAll: $, has: (u) => t.has(u), list: L });
}
const bs = localStorage.getItem("startupAnimationStyle") || localStorage.getItem("logicweaverStartupStyle") || "endfield", Yi = (() => {
  try {
    const e = localStorage.getItem("showStartupAnimation"), t = localStorage.getItem("logicweaverEndfieldLoader"), o = e ?? t;
    return o === "1" || o === "true";
  } catch {
    return !1;
  }
})(), U = ue({
  enabled: Yi,
  style: bs === "rhinelab" ? "rhinelab" : "endfield",
  renderedProgress: 4,
  targetProgress: 4,
  status: "CORE SHELL...",
  finished: !Yi,
  exiting: !1,
  forced: !1
});
let Ht = 0, Wo = 4, Pn = performance.now(), gi = 0, Co = null, wi = !1;
function Bn(e) {
  const t = e - Pn, o = gi ? Math.min(1, t / gi) : 1, i = o * o * (3 - 2 * o);
  U.renderedProgress = Wo + (U.targetProgress - Wo) * i, o < 1 && !U.finished ? Ht = requestAnimationFrame(Bn) : Ht = 0;
}
function So(e, t) {
  if (!U.enabled || U.finished) return;
  const o = Math.max(U.targetProgress, Math.max(4, Math.min(100, Number(e) || 4)));
  t && (U.status = t), Wo = U.renderedProgress, U.targetProgress = o, Pn = performance.now(), gi = Math.max(280, Math.min(920, 220 + Math.abs(o - Wo) * 7.5)), cancelAnimationFrame(Ht), Ht = requestAnimationFrame(Bn);
}
function No(e = "Ready", t = !1) {
  U.finished || (U.finished = !0, U.forced = t, U.status = e, U.targetProgress = 100, cancelAnimationFrame(Ht), Ht = 0, U.renderedProgress = 100, Co?.(t));
}
function ks(e = "KEYBOARD SKIP") {
  No(e, !0);
}
function _s() {
  U.enabled || No("BOOT COMPLETE", !0);
}
function Dn() {
  !U.enabled || U.finished || wi || (wi = !0, So(38, "INITIALIZING CORE SHELL..."), setTimeout(() => {
    U.finished || So(76, "SYNTHESIZING RUNTIME...");
  }, 400), setTimeout(() => {
    U.finished || So(100, U.style === "rhinelab" ? "ID CONFIRMED : JOYCE MOORE" : "TERRA LINK READY / 终端就绪");
  }, 900), setTimeout(() => {
    U.finished || No("BOOT COMPLETE / 首页就绪", !1);
  }, 1650));
}
async function xs() {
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
const Ue = It(U), rt = Object.freeze({
  update: So,
  finish: No,
  skip: ks,
  notifyBootReady: _s,
  async playIntro(e) {
    if (e?.style && (U.style = e.style), typeof document < "u" && (document.documentElement.dataset.startupStyle = U.style, document.documentElement.classList.remove("skip-endfield-loader"), document.body.classList.add("is-starting")), U.enabled = !0, U.finished = !1, U.forced = !!e?.force, U.renderedProgress = 4, U.targetProgress = 4, wi = !1, typeof document < "u") {
      let t = document.getElementById("endfield-loader");
      if (!t) {
        t = document.createElement("div"), t.id = "endfield-loader", t.className = "endfield-loader notranslate", document.body.appendChild(t);
        const { default: o } = await import("./IntroAnimation-DzM0YNK_.js"), i = xi(o), s = () => {
          window.removeEventListener("logicweaver:intro-complete", s), i.unmount(), t?.remove(), document.body.classList.remove("is-starting");
        };
        window.addEventListener("logicweaver:intro-complete", s, { once: !0 }), i.mount(t);
      }
    }
    Dn();
  },
  get enabled() {
    return U.enabled;
  },
  get finished() {
    return U.finished;
  }
});
function Cs(e) {
  return Co = e, U.finished && e(U.forced), () => {
    Co === e && (Co = null);
  };
}
const Rn = [
  { date: "今天", dayName: "周四", emoji: "🌤️", condition: "多云", highTemp: 26, lowTemp: 18, rainProb: 15 },
  { date: "明天", dayName: "周五", emoji: "⛅", condition: "阴天", highTemp: 24, lowTemp: 17, rainProb: 30 },
  { date: "后天", dayName: "周六", emoji: "🌧️", condition: "小雨", highTemp: 21, lowTemp: 16, rainProb: 75 },
  { date: "周日", dayName: "周日", emoji: "🌦️", condition: "阵雨", highTemp: 23, lowTemp: 15, rainProb: 45 },
  { date: "周一", dayName: "周一", emoji: "☀️", condition: "晴天", highTemp: 27, lowTemp: 18, rainProb: 10 },
  { date: "周二", dayName: "周二", emoji: "🌤️", condition: "多云", highTemp: 28, lowTemp: 19, rainProb: 15 },
  { date: "周三", dayName: "周三", emoji: "☀️", condition: "晴天", highTemp: 29, lowTemp: 20, rainProb: 5 }
], Nn = "lw_weather_snapshot_v1";
function Ss() {
  if (typeof window > "u" || typeof localStorage > "u") return null;
  try {
    const e = localStorage.getItem(Nn);
    if (!e) return null;
    const t = JSON.parse(e);
    if (t && t.data && t.data.currentTemp !== void 0)
      return {
        state: "ready",
        city: t.city || t.data.cityName || "",
        data: t.data,
        forecastDays: Array.isArray(t.forecastDays) && t.forecastDays.length ? t.forecastDays : Rn,
        detailInfo: t.detailInfo || null,
        updatedAt: t.savedAt || Date.now()
      };
  } catch {
  }
  return null;
}
function co(e) {
  if (!(typeof window > "u" || typeof localStorage > "u"))
    try {
      e.data && localStorage.setItem(
        Nn,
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
const Ts = () => {
  const e = Ss();
  return {
    state: e?.state || "loading",
    city: e?.city || "",
    errorMessage: "",
    data: e?.data || null,
    updatedAt: e?.updatedAt || null,
    forecastModalOpen: !1,
    forecastDays: e?.forecastDays || Rn,
    detailInfo: e?.detailInfo || {
      humidity: "62%",
      wind: "东北风 2级",
      uvIndex: "中等 (4)",
      airQuality: "优 (32)"
    }
  };
}, O = ue(Ts());
let Zo = null, Qo = null;
const Ye = {
  get snapshot() {
    return It(O);
  },
  update(e) {
    Object.assign(O, e), co(O);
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
    }), co(O);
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
    })) : [], co(O);
  },
  setDetailInfo(e) {
    O.detailInfo = { ...e }, co(O);
  },
  applyCity(e) {
    typeof window < "u" && window.dispatchEvent(new CustomEvent("logicweaver:weather-city-selected", { detail: { city: e } })), this.refresh();
  },
  refresh() {
    Zo ? Zo() : typeof window < "u" && window.dispatchEvent(new CustomEvent("logicweaver:weather-refresh"));
  },
  changeLocation(e) {
    Qo ? Qo(e) : typeof window < "u" && window.dispatchEvent(new CustomEvent("logicweaver:weather-change-location", { detail: { clientX: e?.clientX, clientY: e?.clientY } }));
  },
  setRefreshAction(e) {
    Zo = e;
  },
  setChangeLocationAction(e) {
    Qo = e;
  }
}, Ls = () => ({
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
}), ne = ue(Ls());
let ei = null;
const Bt = {
  get snapshot() {
    return It(ne);
  },
  update(e) {
    Object.assign(ne, e);
  },
  updateTime(e, t, o, i) {
    ne.timeText = e, ne.secsText = t, ne.greetingText = o, ne.dateText = i, ne.updatedAt = Date.now();
  },
  applyConfig(e) {
    e.fontFamily !== void 0 && (ne.fontFamily = e.fontFamily), e.colorHex !== void 0 && (ne.colorHex = e.colorHex), e.greetColor !== void 0 && (ne.greetColor = e.greetColor), e.dateColor !== void 0 && (ne.dateColor = e.dateColor), e.isBlack !== void 0 && (ne.isBlack = e.isBlack), e.isCustomColor !== void 0 && (ne.isCustomColor = e.isCustomColor), ne.updatedAt = Date.now();
  },
  openSettings(e) {
    ei ? ei(e) : window.dispatchEvent(new CustomEvent("logicweaver:clock-open-settings", { detail: { clientX: e?.clientX, clientY: e?.clientY } }));
  },
  setOpenSettingsAction(e) {
    ei = e;
  }
}, uo = ue({
  avatarUrl: "assets/bilibili.svg",
  userName: "哔哩哔哩用户",
  buttonTitle: "通知中心"
}), Is = () => ({
  mounted: !1,
  visible: !1,
  x: 0,
  y: 0,
  avatarUrl: "assets/bilibili.svg",
  userName: "用户"
}), nt = ue(Is());
let Ge = {};
const oo = {
  getSnapshot() {
    return It(nt);
  },
  update(e) {
    Object.assign(nt, e);
  },
  setMounted(e) {
    nt.mounted = e;
  },
  open(e, t) {
    nt.x = e, nt.y = t, nt.visible = !0;
    const o = document.getElementById("bili-profile-menu");
    o && (o.hidden = !1, o.style.left = `${Math.min(window.innerWidth - 205, e)}px`, o.style.top = `${Math.min(window.innerHeight - 150, t)}px`);
  },
  close() {
    nt.visible = !1;
    const e = document.getElementById("bili-profile-menu");
    e && (e.hidden = !0);
  },
  trigger(e) {
    if (oo.close(), Ge.onAction) {
      Ge.onAction(e);
      return;
    }
    e === "messages" && Ge.showInfo ? Ge.showInfo() : e === "refresh" && Ge.refresh ? Ge.refresh() : e === "switch" && Ge.switchUser ? Ge.switchUser() : e === "web" && Ge.openWeb ? Ge.openWeb() : window.dispatchEvent(new CustomEvent("logicweaver:profile-menu-action", { detail: { action: e } }));
  },
  setActions(e) {
    Ge = { ...Ge, ...e };
  }
}, $s = [
  { id: "ai", title: "AI 助手" },
  { id: "todoist", title: "Todoist" },
  { id: "stickers", title: "表情包" },
  { id: "calcom", title: "预约" },
  { id: "wallpaper", title: "壁纸库" }
], Ms = () => ({
  mounted: !1,
  visible: !1,
  items: [...$s]
}), ti = ue(Ms());
let po = {};
const Li = {
  getSnapshot() {
    return It(ti);
  },
  update(e) {
    Object.assign(ti, e);
  },
  setMounted(e) {
    ti.mounted = e;
  },
  openWorkspace(e, t = !1) {
    if (po.open) {
      po.open(e);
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
    po = { ...po, ...e };
  }
}, oi = ue({ visible: !1, pendingWrites: 0 });
async function Es(e) {
  if (oi.pendingWrites) throw new Error("壁纸操作正在处理，未自动排队");
  oi.pendingWrites++;
  try {
    return await e();
  } finally {
    oi.pendingWrites--;
  }
}
const Xi = {
  openDialog() {
    Ee.open("wallpaper");
  },
  closeDialog() {
    Ee.close("wallpaper");
  },
  resetDefault() {
    return Es(() => Mo.clearWallpaper());
  }
}, Ji = [
  { id: "mono", label: "极简等宽", font: "ui-monospace, 'SF Mono', 'JetBrains Mono', Menlo, Consolas, monospace", sample: "15:50:10" },
  { id: "sans", label: "现代无衬线", font: "-apple-system, BlinkMacSystemFont, 'Segoe UI Variable Display', 'Segoe UI', Roboto, 'PingFang SC', sans-serif", sample: "15:50:10" },
  { id: "din", label: "经典几何", font: "'DIN Alternate', 'DIN Pro', 'Franklin Gothic Medium', Futura, sans-serif", sample: "15:50:10" },
  { id: "digital", label: "数码管等宽", font: "'Courier New', Courier, monospace", sample: "15:50:10" },
  { id: "impact", label: "硬派力量", font: "Impact, 'Arial Black', 'Trebuchet MS', sans-serif", sample: "15:50:10" },
  { id: "serif", label: "典雅衬线", font: "'Playfair Display', Georgia, 'Times New Roman', serif", sample: "15:50:10" },
  { id: "rounded", label: "圆润亲和", font: "'Quicksand', 'Comic Sans MS', 'Segoe UI', sans-serif", sample: "15:50:10" }
], Zi = [
  { id: "white", label: "纯净皓白 (默认)", hex: "#ffffff" },
  { id: "black", label: "曜石极黑", hex: "#0f172a" },
  { id: "gold", label: "香槟金砂", hex: "#f59e0b" },
  { id: "cyan", label: "科技青蓝", hex: "#38bdf8" },
  { id: "emerald", label: "翡翠竹绿", hex: "#10b981" },
  { id: "rose", label: "淡雅樱粉", hex: "#fb7185" }
], xm = [
  { id: "local", label: "📍 本地系统时区", offset: "Local" },
  { id: "Asia/Shanghai", label: "🇨🇳 北京 / 香港", offset: "UTC+8" },
  { id: "Asia/Tokyo", label: "🇯🇵 东京 / 首尔", offset: "UTC+9" },
  { id: "Europe/London", label: "🇬🇧 伦敦 / 格林威治", offset: "UTC+0/+1" },
  { id: "Europe/Paris", label: "🇫🇷 巴黎 / 柏林", offset: "UTC+1/+2" },
  { id: "America/New_York", label: "🇺🇸 纽约 / 东部时间", offset: "UTC-5/-4" },
  { id: "America/Los_Angeles", label: "🇺🇸 洛杉矶 / 西部时间", offset: "UTC-8/-7" },
  { id: "Australia/Sydney", label: "🇦🇺 悉尼", offset: "UTC+10/+11" },
  { id: "UTC", label: "🌐 协调世界时 (UTC)", offset: "UTC" }
], ge = ue({
  mounted: !1,
  isOpen: !1,
  x: 200,
  y: 200,
  font: "mono",
  color: "white",
  timezone: "local"
});
let ii = null;
const St = {
  state: ge,
  setMounted(e) {
    ge.mounted = e;
  },
  onAction(e) {
    ii = e;
  },
  dispatch(e, t) {
    if (ii)
      return ii(e, t);
  },
  open(e) {
    const i = typeof window < "u" ? window.innerWidth : 1280, s = typeof window < "u" ? window.innerHeight : 800, l = e?.clientX ?? e?.x ?? i / 2, c = e?.clientY ?? e?.y ?? s / 2, d = Math.max(12, Math.min(l - 40, i - 290 - 12)), a = Math.max(12, Math.min(c + 10, s - 420 - 12));
    ge.x = d, ge.y = a, ge.isOpen = !0, this.dispatch("open", { x: d, y: a });
  },
  close() {
    ge.isOpen = !1, this.dispatch("close");
  },
  setFont(e) {
    ge.font = e;
    const t = Ji.find((o) => o.id === e);
    if (t) {
      Bt.applyConfig({ fontFamily: t.font });
      try {
        localStorage.setItem("lw_clock_font", e);
      } catch {
      }
    }
    this.dispatch("change", { font: e, color: ge.color, timezone: ge.timezone });
  },
  setColor(e) {
    ge.color = e;
    const t = Zi.find((o) => o.id === e);
    if (t) {
      Bt.applyConfig({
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
    this.dispatch("change", { font: ge.font, color: e, timezone: ge.timezone });
  },
  setTimezone(e) {
    ge.timezone = e;
    try {
      localStorage.setItem("lw_clock_tz", e);
    } catch {
    }
    this.dispatch("change", { font: ge.font, color: ge.color, timezone: e });
  },
  initPreferences() {
    try {
      const e = localStorage.getItem("lw_clock_font");
      if (e) {
        ge.font = e;
        const i = Ji.find((s) => s.id === e);
        i && Bt.applyConfig({ fontFamily: i.font });
      }
      const t = localStorage.getItem("lw_clock_color");
      if (t) {
        ge.color = t;
        const i = Zi.find((s) => s.id === t);
        i && Bt.applyConfig({ colorHex: i.hex, greetColor: i.hex, dateColor: i.hex, isCustomColor: !0 });
      }
      const o = localStorage.getItem("lw_clock_tz");
      o && (ge.timezone = o);
    } catch {
    }
  },
  syncConfig(e) {
    e.font && (ge.font = e.font), e.color && (ge.color = e.color), e.timezone && (ge.timezone = e.timezone);
  }
}, ni = ue({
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
}), ho = /* @__PURE__ */ new Set(), As = {
  state: ni,
  open(e) {
    Object.assign(ni, e, { open: !0 });
  },
  update(e) {
    Object.assign(ni, e);
  },
  close() {
    ho.forEach((e) => e("close"));
  },
  save(e) {
    ho.forEach((t) => t("save", e));
  },
  onAction(e) {
    return ho.add(e), () => ho.delete(e);
  }
}, To = ue({ isOpen: !1 }), On = {
  state: To,
  open() {
    To.isOpen = !0;
  },
  close() {
    To.isOpen = !1;
  }
}, ri = "biliProfileCacheV1", at = "biliLocallyKnownMessageIdsV1", mo = "biliMessageUserCacheV1", Ut = "githubKnownReleaseVersionsV1", fo = "customNewtabAvatar", Qi = "biliToastKnownCountsV1";
class Ws {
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
    !t?.repository || !t?.version || (this.githubKnownVersions[t.repository] = t.version, await vt({ [Ut]: this.githubKnownVersions }), this.notifyGitHubListeners());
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
    }), o && vt({ [at]: this.locallyKnownIds }).catch(() => {
    }), t;
  }
  markKnown(t, o, i) {
    this.locallyKnownIds[t] || (this.locallyKnownIds[t] = []);
    let s = !1;
    o && !this.locallyKnownIds[t].includes(o) && (this.locallyKnownIds[t].push(o), s = !0), i && !this.locallyKnownIds[t].includes(i) && (this.locallyKnownIds[t].push(i), s = !0), s && vt({ [at]: this.locallyKnownIds }).catch(() => {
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
    this.locallyKnownIds[t] = Array.from(i), vt({ [at]: this.locallyKnownIds }).catch(() => {
    }), this.applyBiliProfile(this.profile, this.unread);
  }
  applyBiliProfile(t, o = {}) {
    this.profile = t || null, this.unread = o || {};
    const s = this.customAvatar || String(t?.face || "assets/bilibili.svg").replace(/^http:/, "https:"), l = this.getVisibleUnread();
    if (uo.avatarUrl = s, uo.userName = t?.uname || "哔哩哔哩用户", uo.buttonTitle = "通知中心", nt.avatarUrl = s, nt.userName = t?.uname || "用户", nt.mid = t?.mid, typeof document < "u") {
      const c = document.getElementById("bili-profile-avatar");
      c && (c.src = s);
      const d = document.getElementById("bili-profile-button");
      d && (d.title = uo.buttonTitle);
    }
    _t.updateState({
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
        ]), d = s.status === "fulfilled" ? s.value?.data || {} : {}, a = l.status === "fulfilled" ? l.value?.data || {} : {}, w = c.status === "fulfilled" ? c.value?.data || {} : {}, $ = Number(a.at || 0), L = a.reply != null ? Number(a.reply || 0) : Math.max(0, Number(a.recv_reply || 0) - $), u = {
          reply: Math.max(Number(d.reply || 0), L),
          at: Math.max(Number(d.at || 0), $),
          like: Math.max(
            Number(d.like || d.praise || 0),
            Number(a.like || a.recv_like || 0)
          ),
          system: Math.max(Number(d.sys_msg || d.system || 0), Number(a.sys_msg || 0)),
          private: Number(
            d.chat || a.chat || Number(w.follow_unread || 0) + Number(w.unfollow_unread || 0) + Number(w.dustbin_push_msg || 0)
          )
        };
        this.applyBiliProfile(i, u), await vt({ [ri]: { profile: i, unread: u, savedAt: Date.now() } }), this.checkAndNotifyBiliInteractions(u);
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
      this.biliToastKnownCounts = { ...o }, vt({ [Qi]: this.biliToastKnownCounts }).catch(() => {
      });
      return;
    }
    const i = o.private - Number(this.biliToastKnownCounts.private || 0);
    o.like - Number(this.biliToastKnownCounts.like || 0);
    const s = o.reply - Number(this.biliToastKnownCounts.reply || 0), l = o.at - Number(this.biliToastKnownCounts.at || 0);
    o.system - Number(this.biliToastKnownCounts.system || 0), this.biliToastKnownCounts = { ...o }, vt({ [Qi]: this.biliToastKnownCounts }).catch(() => {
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
        _t.openPanel();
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
        _t.openPanel();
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
        _t.openPanel();
      }
    });
  }
  init() {
    this.initialized || (this.initialized = !0, oo.setActions({
      onAction: async (t) => {
        if (t === "messages")
          eo.open();
        else if (t === "tabs")
          On.open();
        else if (t === "refresh")
          await this.refreshBiliProfile();
        else if (t === "switch")
          typeof chrome < "u" && chrome?.tabs?.create ? chrome.tabs.create({ url: "https://passport.bilibili.com/login?gourl=https%3A%2F%2Fwww.bilibili.com%2F", active: !0 }) : window.open("https://passport.bilibili.com/login?gourl=https%3A%2F%2Fwww.bilibili.com%2F", "_blank");
        else if (t === "web") {
          const o = this.profile?.mid, i = o ? `https://space.bilibili.com/${o}` : "https://www.bilibili.com/";
          typeof chrome < "u" && chrome?.tabs?.create ? chrome.tabs.create({ url: i, active: !0 }) : window.open(i, "_blank");
        }
      }
    }), qr() && (fi([
      ri,
      at,
      mo,
      Ut,
      fo
    ]).then((t) => {
      this.customAvatar = t[fo] || "", this.locallyKnownIds = t[at] && typeof t[at] == "object" ? t[at] : {}, this.userCache = t[mo] && typeof t[mo] == "object" ? t[mo] : {}, this.githubKnownVersions = t[Ut] && typeof t[Ut] == "object" ? t[Ut] : {};
      const o = t[ri];
      o?.profile ? this.applyBiliProfile(o.profile, o.unread || {}) : this.applyBiliProfile(null, {});
    }).catch(() => {
    }), chrome.storage.onChanged && chrome.storage.onChanged.addListener((t, o) => {
      o === "local" && (t[fo] && (this.customAvatar = t[fo].newValue || "", this.applyBiliProfile(this.profile, this.unread)), t[at] && (this.locallyKnownIds = t[at].newValue || {}, this.applyBiliProfile(this.profile, this.unread)));
    })), _t.onAction((t, o) => {
      t === "mark-known" ? this.markKnown(o.kind, o.id, o.talkerId) : t === "mark-all-known" && this.markAllKnown(o.kind, o.ids);
    }), this.refreshBiliProfile(), setTimeout(() => {
      this.loadGitHubUpdates();
    }, 3500));
  }
}
const en = new Ws(), te = ue({ open: !1, loading: !1, error: "", mid: "", name: "", face: "", sign: "", followed: !1, submitting: !1, left: 12, top: 12, videos: [] });
let go = null;
const Lo = {
  state: te,
  open(e, t) {
    go = t, Object.assign(te, { open: !0, loading: !0, error: "", submitting: !1, videos: [] }, e);
  },
  update(e) {
    Object.assign(te, e);
  },
  close() {
    te.submitting || (te.open = !1, go = null);
  },
  async toggleFollow() {
    if (!(!go || te.submitting)) {
      te.submitting = !0;
      try {
        const e = !te.followed;
        await go(e) && (te.followed = e);
      } finally {
        te.submitting = !1;
      }
    }
  }
}, Fn = {}, tn = /* @__PURE__ */ new Set();
function Hn() {
  return new Proxy(Fn, {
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
      } : t === "subscribeAll" ? (o) => (tn.add(o), () => {
        tn.delete(o);
      }) : e[t];
    }
  });
}
function on(e, t) {
  Fn[e] = t, typeof window < "u" && (window.__TAB_MACHINES__ = Hn());
}
function Ps() {
  return Hn();
}
const vi = () => ({
  icon: "🧭",
  title: "快捷轮盘",
  desc: "移动鼠标选择",
  active: !1
}), Ii = () => ({
  visible: !1,
  wedgePath: "",
  arcPath: "",
  line1: { x1: 0, y1: 0, x2: 0, y2: 0 },
  line2: { x1: 0, y1: 0, x2: 0, y2: 0 }
}), K = ue({
  mounted: !1,
  isOpen: !1,
  isExpanded: !1,
  mode: "main",
  ballPosition: { x: 0, y: 0 },
  hub: vi(),
  activeSectorId: null,
  sectors: [],
  beam: Ii()
});
let nn = null;
function Bs(e, t) {
  if (typeof e != "number" || !t)
    return Ii();
  const o = 160, i = 160, s = 26, l = 154, c = 360 / t, d = e - c / 2, a = e + c / 2, w = d * Math.PI / 180, $ = a * Math.PI / 180, L = o + s * Math.cos(w), u = i + s * Math.sin(w), C = o + l * Math.cos(w), v = i + l * Math.sin(w), h = o + s * Math.cos($), f = i + s * Math.sin($), k = o + l * Math.cos($), E = i + l * Math.sin($), x = c > 180 ? 1 : 0, R = `M ${L.toFixed(1)} ${u.toFixed(1)} L ${C.toFixed(1)} ${v.toFixed(1)} A ${l} ${l} 0 ${x} 1 ${k.toFixed(1)} ${E.toFixed(1)} L ${h.toFixed(1)} ${f.toFixed(1)} A ${s} ${s} 0 ${x} 0 ${L.toFixed(1)} ${u.toFixed(1)} Z`, D = `M ${C.toFixed(1)} ${v.toFixed(1)} A ${l} ${l} 0 ${x} 1 ${k.toFixed(1)} ${E.toFixed(1)}`;
  return {
    visible: !0,
    wedgePath: R,
    arcPath: D,
    line1: {
      x1: parseFloat(L.toFixed(1)),
      y1: parseFloat(u.toFixed(1)),
      x2: parseFloat(C.toFixed(1)),
      y2: parseFloat(v.toFixed(1))
    },
    line2: {
      x1: parseFloat(h.toFixed(1)),
      y1: parseFloat(f.toFixed(1)),
      x2: parseFloat(k.toFixed(1)),
      y2: parseFloat(E.toFixed(1))
    }
  };
}
const we = {
  get state() {
    return K;
  },
  getSnapshot() {
    return It(K);
  },
  setMounted(e) {
    K.mounted = e;
  },
  setBallPosition(e, t) {
    K.ballPosition.x = e, K.ballPosition.y = t;
  },
  setVisibility(e) {
    K.isOpen = e;
  },
  setHub(e) {
    e ? K.hub = {
      icon: e.icon || "🧭",
      title: e.title || "快捷轮盘",
      desc: e.desc || "移动鼠标选择",
      active: !!e.active
    } : K.hub = vi();
  },
  setBeam(e, t) {
    K.beam = Bs(e, t);
  },
  setActiveSector(e) {
    K.activeSectorId = e;
  },
  setSectors(e) {
    K.sectors = [...e];
  },
  expand(e, t, o = "main") {
    K.isOpen = !0, K.isExpanded = !0, K.mode = o, typeof e == "number" && typeof t == "number" && this.setBallPosition(e, t);
  },
  collapse() {
    K.isExpanded = !1, K.mode = "main", K.activeSectorId = null, K.beam = Ii(), K.hub = vi();
  },
  setWheelMode(e) {
    K.mode = e;
  },
  setActionHandler(e) {
    nn = e;
  },
  dispatch(e, t) {
    nn?.(e, t);
  }
}, zn = [
  { id: "daily-bilibili", title: "b站插件", desc: "B站收藏夹与追番视频", icon: "assets/bilibili.svg" },
  { id: "daily-aihot", title: "ai hot插件", desc: "全网 AI 与前沿科技资讯", icon: "assets/nav-aihot.svg" },
  { id: "folder", title: "快捷书签", desc: "点击展开快捷书签子轮盘", icon: "assets/nav-folder.svg", mode: "shortcuts" },
  { id: "card-github", title: "github插件", desc: "GitHub 趋势与星标项目", icon: "assets/nav-github.svg" },
  { id: "launcher", title: "首页", desc: "返回主屏常用应用台", icon: "assets/nav-home.svg" }
];
function Ds() {
  return zn.filter((e) => e.mode || e.id === "launcher" || Eo(e.id));
}
function Rs() {
  return Br.filter((e) => e.kind === "module" && Eo(e.id)).map((e) => ({
    id: e.id,
    title: e.title,
    desc: e.isDev ? "已启用的实验性组件" : e.categoryLabel,
    icon: e.icon || e.emoji || "🧩",
    tool: e.id
  }));
}
function rn() {
  K.isExpanded && Ze();
}
let yi = [], Zt = zn, lt = { x: 400, y: 300 }, jn = !1, Gt = !1, si = null, qt = null, Je = !1;
const Ns = ue(/* @__PURE__ */ new Set()), Os = /* @__PURE__ */ new Map();
function mt() {
  return globalThis.chrome?.storage;
}
function Vn(e, t) {
  const o = K.isExpanded ? 160 : 24;
  we.setBallPosition(
    Math.max(o + 8, Math.min(window.innerWidth - o - 8, e)),
    Math.max(o + 8, Math.min(window.innerHeight - o - 8, t))
  );
}
function Ze() {
  const e = K.mode;
  let t = [];
  e === "shortcuts" && (t = [...yi], t.push({
    id: "toggle-edit-shortcuts",
    title: Je ? m("navwheel.finishEdit") : m("navwheel.editSites"),
    desc: Je ? m("navwheel.finishEditDesc") : m("navwheel.editSitesDesc"),
    icon: Je ? "✅" : "✏️"
  })), Zt = e === "tools" ? Rs() : e === "shortcuts" ? [
    ...t,
    { id: "back-to-main", title: m("navwheel.back"), desc: m("navwheel.backDesc"), icon: "🔙", mode: "main" }
  ] : Ds();
  const o = Zt.length, i = o > 12 ? 118 : o > 9 ? 114 : 110, s = o > 12 ? 46 : o > 9 ? 50 : 56;
  we.setSectors(Zt.map((l, c) => {
    const d = -90 + 360 / o * c, a = d * Math.PI / 180;
    return {
      id: l.id,
      title: l.title,
      desc: l.desc,
      icon: l.icon,
      angleDeg: d,
      x: Math.round(160 + Math.cos(a) * i),
      y: Math.round(160 + Math.sin(a) * i),
      size: s,
      isShortcut: !!l.url
    };
  })), we.setWheelMode(e), we.setActiveSector(null), we.setBeam(null, 0), we.setHub(e === "shortcuts" ? Je ? { icon: "✏️", title: m("navwheel.editing") } : { icon: "🔙", title: m("navwheel.shortcuts") } : e === "tools" ? { icon: "🧰", title: m("navwheel.tools") } : null);
}
function Po(e) {
  K.mode = e, Ze();
}
function Tt() {
  we.collapse(), Vn(K.ballPosition.x, K.ballPosition.y), we.setVisibility(jn);
}
function Et(e = K.ballPosition.x, t = K.ballPosition.y, o = "main") {
  we.expand(void 0, void 0, o), Vn(e, t), Ze(), we.setVisibility(!0);
}
function Fs(e) {
  if (e.id === "toggle-edit-shortcuts") {
    Kn();
    return;
  }
  if (Je && e.url) {
    de.show({
      appName: m("navwheel.appName"),
      title: m("navwheel.editingNotice"),
      message: m("navwheel.editingHint"),
      duration: 2500
    });
    return;
  }
  if (!(e.tool && !Eo(e.tool) || !e.url && !e.mode && e.id !== "launcher" && !Eo(e.id))) {
    if (e.mode) {
      Po(e.mode);
      return;
    }
    if (Tt(), e.url) {
      window.open(e.url, "_blank");
      return;
    }
    if (e.tool) {
      window.triggerToolShortcut?.(e.tool);
      return;
    }
    e.id === "launcher" ? (typeof window < "u" && window.scrollTo({ top: 0, left: 0, behavior: "instant" }), Ct.exit(), document.body && (document.body.dataset.page = "home")) : Ct.enter(e.id);
  }
}
function Kn() {
  Je = !Je, Je ? (de.show({
    appName: m("navwheel.appName"),
    title: m("navwheel.enterEditMode"),
    message: m("navwheel.editModeDesc"),
    duration: 5e3
  }), Ze()) : (de.show({
    appName: m("navwheel.appName"),
    title: m("navwheel.editDone"),
    message: m("navwheel.editSaved"),
    duration: 2e3
  }), Ze());
}
async function Hs(e) {
  if (!Je || !e || !e.url) return !1;
  try {
    const t = await mt()?.local?.get(["siteShelfLinks", "logicweaverNavWheelShortcutsV1"]), o = Array.isArray(t?.siteShelfLinks) ? t.siteShelfLinks : Array.isArray(t?.logicweaverNavWheelShortcutsV1) ? t.logicweaverNavWheelShortcutsV1 : [], i = o.findIndex((c) => c.url === e.url);
    if (i >= 0) {
      const c = o.filter((d, a) => a !== i);
      return await mt()?.local?.set({ siteShelfLinks: c, logicweaverNavWheelShortcutsV1: c }), await Be.loadShortcuts(), Ze(), de.show({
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
    return await mt()?.local?.set({ siteShelfLinks: l, logicweaverNavWheelShortcutsV1: l }), await Be.loadShortcuts(), Ze(), de.show({
      appName: m("navwheel.appName"),
      title: m("navwheel.addedTitle"),
      message: m("navwheel.addedNotice", { name: s.title }),
      duration: 2500
    }), !0;
  } catch (t) {
    return console.warn("[NavWheel] 即时处理快捷方式失败", t), !1;
  }
}
async function zs(e) {
  try {
    const t = await mt()?.local?.get(["siteShelfLinks", "logicweaverNavWheelShortcutsV1"]), o = Array.isArray(t?.siteShelfLinks) ? t.siteShelfLinks : Array.isArray(t?.logicweaverNavWheelShortcutsV1) ? t.logicweaverNavWheelShortcutsV1 : [], i = o.find((l) => String(l.id) === String(e)), s = o.filter((l) => String(l.id) !== String(e));
    await mt()?.local?.set({ siteShelfLinks: s, logicweaverNavWheelShortcutsV1: s }), await Be.loadShortcuts(), Ze(), i && de.show({
      appName: m("navwheel.appName"),
      title: m("navwheel.removedNotice"),
      message: m("navwheel.removedSite", { name: i.title || m("navwheel.site") }),
      duration: 2500
    });
  } catch (t) {
    console.warn("[NavWheel] 删除快捷方式失败", t);
  }
}
function sn(e) {
  lt = { x: e.clientX, y: e.clientY };
}
function an(e) {
  e.button === 1 && (e.preventDefault(), e.stopPropagation(), lt = { x: e.clientX, y: e.clientY }, K.isExpanded ? Tt() : Et(e.clientX, e.clientY));
}
function ln(e) {
  e.button === 1 && e.preventDefault();
}
function cn(e) {
  if (e.key === "Escape") {
    if (Je) {
      e.preventDefault(), e.stopPropagation(), Je = !1, Ns.clear(), Os.clear(), Ze(), de.show({
        appName: m("navwheel.appName"),
        title: m("navwheel.exitedEditing"),
        duration: 1500
      });
      return;
    }
    if (!K.isExpanded || Si.active) return;
    e.preventDefault(), e.stopPropagation(), K.mode === "shortcuts" ? Po("main") : Tt();
  }
}
function js(e) {
  try {
    const t = globalThis.chrome;
    if (typeof t?.runtime?.getURL == "function")
      return t.runtime.getURL("_favicon/?pageUrl=" + encodeURIComponent(e) + "&size=64");
  } catch {
  }
  return "";
}
function Vs(e) {
  const t = e.customIcon || e.icon;
  if (t && typeof t == "string" && !/google\.com\/s2\/favicons|icons\.duckduckgo/i.test(t))
    return t;
  if (e.url) {
    const o = is(e.url);
    if (o) return o;
    const i = js(e.url);
    if (i) return i;
  }
  return e.icon || "🔗";
}
const Be = {
  async start() {
    if (!Gt) {
      Gt = !0, si = ot(tt, () => {
        K.isExpanded && Ze();
      }), lt = { x: Math.round(window.innerWidth / 2), y: Math.round(window.innerHeight / 2) }, we.setActionHandler((e, t) => {
        if (e === "hub:click")
          K.isExpanded ? K.mode === "shortcuts" ? Po("main") : Tt() : Et();
        else if (e === "sector:click" || e === "container:click") {
          const o = Zt.find((i) => i.id === t?.id || e === "container:click" && i.id === K.activeSectorId);
          o && Fs(o);
        } else if (e === "sector:hover") {
          const o = K.sectors.find((i) => i.id === t?.id);
          o && (we.setHub({ icon: o.icon, title: o.title, desc: o.desc, active: !0 }), we.setActiveSector(o.id), we.setBeam(o.angleDeg, Zt.length));
        } else e === "sector:leave" && (we.setActiveSector(null), we.setBeam(null, 0), we.setHub(K.mode === "shortcuts" ? { icon: "🔙", title: m("navwheel.shortcuts") } : K.mode === "tools" ? { icon: "🧰", title: m("navwheel.tools") } : null));
      }), window.addEventListener("logicweaver:dock-modules-changed", rn), window.addEventListener("pointermove", sn, { passive: !0 }), window.addEventListener("mousedown", an, !0), window.addEventListener("auxclick", ln, !0), window.addEventListener("keydown", cn, !0), qt = (e, t) => {
        t === "local" && (e.siteShelfLinks || e.logicweaverNavWheelShortcutsV1) && this.loadShortcuts();
      }, mt()?.onChanged?.addListener(qt);
      try {
        if (!Gt) return;
        jn = !1, we.setVisibility(!1);
      } catch {
      }
      await this.loadShortcuts(), Ze();
    }
  },
  stop() {
    Gt = !1, si?.(), si = null, we.setActionHandler(null), window.removeEventListener("logicweaver:dock-modules-changed", rn), window.removeEventListener("pointermove", sn), window.removeEventListener("mousedown", an, !0), window.removeEventListener("auxclick", ln, !0), window.removeEventListener("keydown", cn, !0), qt && mt()?.onChanged?.removeListener(qt), qt = null;
  },
  async loadShortcuts() {
    try {
      const e = await mt()?.local?.get(["siteShelfLinks", "logicweaverNavWheelShortcutsV1"]);
      if (!Gt) return;
      const t = e?.siteShelfLinks?.length ? e.siteShelfLinks : e?.logicweaverNavWheelShortcutsV1;
      yi = (Array.isArray(t) ? t : []).map((o, i) => ({
        id: String(o.id || `wheel-${i}`),
        title: String(o.title || o.url || m("navwheel.site")),
        desc: String(o.url || ""),
        url: String(o.url || ""),
        icon: Vs(o)
      })), K.mode === "shortcuts" && Ze();
    } catch (e) {
      console.warn("[NavWheel] 读取快捷方式失败", e);
    }
  },
  open(e, t) {
    Et(e ?? lt.x, t ?? lt.y);
  },
  close: Tt,
  get isEditingShortcuts() {
    return Je;
  },
  isLinkInWheel(e) {
    return e ? yi.some((t) => t.url === e) : !1;
  },
  toggleEditingShortcuts: Kn,
  handleLinkSelection: Hs,
  removeShortcut: zs,
  toggle(e = !1) {
    K.isExpanded ? Tt() : e ? Et(lt.x, lt.y) : Et();
  },
  toggleTools(e = !0) {
    K.isExpanded && K.mode === "tools" ? Tt() : Et(
      e ? lt.x : K.ballPosition.x,
      e ? lt.y : K.ballPosition.y,
      "tools"
    );
  },
  setMode(e) {
    Po(e);
  }
};
class Dt {
  constructor() {
    this.activeShortcuts = { ...Xo }, this.isListenerBound = !1, this.storageListenerBound = !1, this.shortcutReadVersion = 0, this.initShortcuts();
  }
  static getInstance() {
    return Dt.instance || (Dt.instance = new Dt()), Dt.instance;
  }
  getShortcuts() {
    return { ...this.activeShortcuts };
  }
  async setShortcut(t, o) {
    if (typeof t != "string" || !t || typeof o != "string")
      throw new Error("快捷键参数无效，未保存");
    if (typeof chrome > "u" || !chrome.storage?.local)
      throw new Error("快捷键存储不可用，未保存");
    const { optionsService: i, SHORTCUT_STORAGE_KEY: s } = await import("./options.service-CVEerX1V.js").then(($) => $.d), c = (await fi(s))[s], d = { ...c || {}, [t]: o }, a = this.shortcutReadVersion, w = await i.saveSettings(
      { [s]: d },
      { [s]: c }
    );
    a === this.shortcutReadVersion && (++this.shortcutReadVersion, this.applyShortcutOverrides(w[s]));
  }
  applyShortcutOverrides(t) {
    const o = t && typeof t == "object" && !Array.isArray(t) ? Object.entries(t).filter((i) => Object.prototype.hasOwnProperty.call(Xo, i[0]) && typeof i[1] == "string") : [];
    this.activeShortcuts = { ...Xo, ...Object.fromEntries(o) };
  }
  async initShortcuts() {
    if (!(typeof chrome > "u" || !chrome.storage?.local))
      try {
        !this.storageListenerBound && chrome.storage?.onChanged?.addListener && (chrome.storage.onChanged.addListener((i, s) => {
          s === "local" && Object.prototype.hasOwnProperty.call(i, "customShortcuts") && (++this.shortcutReadVersion, this.applyShortcutOverrides(i.customShortcuts.newValue));
        }), this.storageListenerBound = !0);
        const t = ++this.shortcutReadVersion, o = await fi("customShortcuts");
        t === this.shortcutReadVersion && this.applyShortcutOverrides(o?.customShortcuts);
      } catch {
      }
  }
  /**
   * 分发触发指定工具的快捷动作
   */
  triggerToolShortcut(t) {
    if (!t || !Vi(t)) return !1;
    if (ze(t))
      return Ee.handleToolClick(t), !0;
    switch (t) {
      case "bookmarks":
        return Bo.toggle(), !0;
      case "settings":
        return Lt.open(), !0;
      case "nav-wheel":
        return Be.toggle(!0), !0;
      case "toolbox":
        return Be.toggleTools(!0), !0;
      case "search": {
        if (Lt.state.isOpen && Lt.close(), typeof document < "u") {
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
        if (Si.active || t.defaultPrevented || t.isComposing || t.repeat || t.target && (t.target.matches("input, textarea, select") || t.target.isContentEditable) && !t.altKey && !t.ctrlKey && !t.metaKey)
          return;
        const i = Dr(t);
        if (!i) return;
        const s = i.toLowerCase();
        for (const [l, c] of Object.entries(this.activeShortcuts))
          if (!(!c || !Vi(l)) && c.toLowerCase().replace(/^cmd\+/, "meta+") === s) {
            t.preventDefault(), t.stopPropagation(), this.triggerToolShortcut(l);
            break;
          }
      },
      !0
    ));
  }
}
const bi = Dt.getInstance();
class Rt {
  constructor() {
    this._isVisible = z(typeof document < "u" ? !document.hidden : !0), this.callbacks = /* @__PURE__ */ new Set(), this.activeIntervals = /* @__PURE__ */ new Set(), typeof document < "u" && document.addEventListener("visibilitychange", () => {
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
    return Rt.instance || (Rt.instance = new Rt()), Rt.instance;
  }
  get isVisible() {
    return It(this._isVisible);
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
const Ks = Rt.getInstance(), dn = [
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
function wo(e) {
  return e === 0 ? { emoji: "☀️", label: m("weather.condition.clear") } : e <= 2 ? { emoji: "🌤️", label: m("weather.condition.mainlyClear") } : e === 3 ? { emoji: "☁️", label: m("weather.condition.cloudy") } : e === 45 || e === 48 ? { emoji: "🌫️", label: m("weather.condition.fog") } : e >= 51 && e <= 57 ? { emoji: "🌦️", label: m("weather.condition.drizzle") } : e >= 61 && e <= 67 ? { emoji: "🌧️", label: m("weather.condition.rain") } : e >= 71 && e <= 77 ? { emoji: "🌨️", label: m("weather.condition.snow") } : e >= 80 && e <= 82 ? { emoji: "🌧️", label: m("weather.condition.rainShower") } : e >= 85 && e <= 86 ? { emoji: "🌨️", label: m("weather.condition.snowShower") } : e >= 95 ? { emoji: "⛈️", label: m("weather.condition.thunderstorm") } : { emoji: "🌡️", label: m("weather.condition.unknown") };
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
    const { city: t, loc: o, d: i } = this.lastRawForecastData;
    this.applyForecastPayload(t, o, i);
  }
  applyForecastPayload(t, o, i) {
    const s = wo(i.current?.weather_code ?? 0), l = Math.round(i.current?.temperature_2m ?? 0), c = i.hourly?.time || [], d = Date.now();
    let a = c.findIndex((x) => new Date(x).getTime() >= d);
    a < 0 && (a = 0);
    const w = [];
    for (let x = a; x < Math.min(a + 5, c.length); x++) {
      const R = x === a ? m("weather.now") : m("weather.hourSuffix", { hour: new Date(c[x]).getHours() }), D = wo(i.hourly.weather_code[x]), I = Math.round(i.hourly.temperature_2m[x]);
      w.push({ time: R, emoji: D.emoji, temp: I });
    }
    let $ = m("weather.noRain12h");
    for (let x = a; x < Math.min(a + 12, c.length); x++) {
      const R = i.hourly.weather_code[x], D = i.hourly.precipitation_probability?.[x] || 0;
      if (R >= 51 || D >= 60) {
        const I = new Date(c[x]).getHours(), b = R >= 71 && R <= 77 || R === 85 || R === 86 ? m("weather.snow") : m("weather.rain"), H = D ? ` (${D}%)` : "";
        $ = m("weather.expectPrecip", { time: `${I}:00`, type: b, prob: H });
        break;
      }
    }
    const L = [m("weather.today"), m("weather.tomorrow"), m("weather.afterTomorrow")], u = [], C = i.daily?.time?.length || 0;
    for (let x = 1; x < Math.min(3, C); x++) {
      const R = L[x] || m("weather.plusDays", { count: x }), D = wo(i.daily.weather_code[x]), I = `${Math.round(i.daily.temperature_2m_max[x])}°/${Math.round(i.daily.temperature_2m_min[x])}°`;
      u.push({ label: R, emoji: D.emoji, tempRange: I });
    }
    const v = Math.round(i.daily?.temperature_2m_max?.[0] ?? l), h = Math.round(i.daily?.temperature_2m_min?.[0] ?? l), f = m("weather.tempRange", { cond: s.label, max: v, min: h }), k = {
      cityName: o.name || t,
      currentEmoji: s.emoji,
      currentTemp: l,
      subText: f,
      rainText: $,
      hours: w,
      days: u
    };
    if (Ye.ready(k, t), i.daily?.time) {
      const x = [
        m("weather.weekday.sun"),
        m("weather.weekday.mon"),
        m("weather.weekday.tue"),
        m("weather.weekday.wed"),
        m("weather.weekday.thu"),
        m("weather.weekday.fri"),
        m("weather.weekday.sat")
      ], R = [];
      for (let D = 0; D < i.daily.time.length; D++) {
        const I = new Date(i.daily.time[D]), T = D === 0 ? m("weather.today") : D === 1 ? m("weather.tomorrow") : D === 2 ? m("weather.afterTomorrow") : x[I.getDay()], b = wo(i.daily.weather_code[D]);
        R.push({
          date: `${I.getMonth() + 1}/${I.getDate()}`,
          dayName: T,
          emoji: b.emoji,
          condition: b.label,
          highTemp: Math.round(i.daily.temperature_2m_max[D]),
          lowTemp: Math.round(i.daily.temperature_2m_min[D]),
          rainProb: i.daily.precipitation_probability_max?.[D] || 0
        });
      }
      Ye.setForecastDays(R);
    }
    const E = {
      humidity: i.current?.relative_humidity_2m ? `${i.current.relative_humidity_2m}%` : "60%",
      wind: i.current?.wind_speed_10m ? `${Math.round(i.current.wind_speed_10m)} km/h` : m("weather.detail.windLight"),
      uvIndex: m("weather.detail.uvNormal"),
      airQuality: m("weather.detail.airGood")
    };
    Ye.setDetailInfo(E);
  }
  filterCities(t, o = 8) {
    const i = t.trim().toLowerCase();
    if (!i) return dn.slice(0, o);
    const s = [];
    for (const l of dn) {
      const c = l.name.toLowerCase(), d = l.pinyin.toLowerCase(), a = l.admin.toLowerCase();
      if ((c.startsWith(i) || d.startsWith(i) || c.includes(i) || d.includes(i) || a.includes(i)) && s.push(l), s.length >= o) break;
    }
    return s;
  }
  async loadWeather(t) {
    const o = (t || this.currentCity || "").trim();
    if (!o) {
      Ye.unconfigured();
      return;
    }
    if (this.isRefreshing) return;
    this.isRefreshing = !0;
    const i = ++this.activeRequestId;
    Ye.loading(o);
    try {
      const s = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(o)}&count=1&language=zh&format=json`, l = await fetch(s);
      if (i !== this.activeRequestId || O.state === "unconfigured") {
        this.isRefreshing = !1;
        return;
      }
      const d = (await l.json()).results?.[0];
      if (!d) {
        i === this.activeRequestId && O.state !== "unconfigured" && Ye.notFound(o), this.isRefreshing = !1;
        return;
      }
      const a = `https://api.open-meteo.com/v1/forecast?latitude=${d.latitude}&longitude=${d.longitude}&current=temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m&hourly=temperature_2m,weather_code,precipitation_probability&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max&forecast_days=7&timezone=auto`, w = await fetch(a);
      if (i !== this.activeRequestId || O.state === "unconfigured") {
        this.isRefreshing = !1;
        return;
      }
      const $ = await w.json();
      this.lastRawForecastData = { city: o, loc: d, d: $ }, i === this.activeRequestId && O.state !== "unconfigured" && this.applyForecastPayload(o, d, $);
    } catch (s) {
      i === this.activeRequestId && O.state !== "unconfigured" && Ye.error(s?.message || "天气加载失败，右键此处可重新选择地点。", o);
    } finally {
      i === this.activeRequestId && (this.isRefreshing = !1);
    }
  }
}
const At = Nt.getInstance();
function Us(e, t) {
  window.LogicWeaverIntro = rt, window.LogicWeaverStartupIntro = rt, window.LogicWeaverNotifications = de, window.LogicWeaverWindowManager = Ee, window.LogicWeaverWindowTabs = Ee, window.LogicWeaverDomFreezer = Rr, window.LogicWeaverWallpaperService = Mo, window.LogicWeaverProfileService = en;
  try {
    en.init();
  } catch (o) {
    console.error("[ProfileService] init failed:", o);
  }
  window.LogicWeaverBookmarksService = yn, window.LogicWeaverCalendarService = Ir, window.LogicWeaverWeather = Ye, window.LogicWeaverWeatherService = At, window.LogicWeaverClock = Bt, window.LogicWeaverSearch = hr, window.LogicWeaverSearchService = mr, Object.defineProperty(window, "LogicWeaverAiHotService", {
    configurable: !0,
    get: () => {
      import("./aihot.service-D0nXaqSw.js").then((o) => o.d).then(({ aiHotService: o }) => {
        window.LogicWeaverAiHotService = o;
      });
    }
  }), window.LogicWeaverHomeMusic = et, window.LogicWeaverProfileMenu = oo, window.LogicWeaverWorkspaceLaunchers = Li, window.LogicWeaverMacDock = dt, window.LogicWeaverFullscreen = Ct, window.enterFullscreenCard = (o) => Ct.enter(o), window.exitFullscreenCard = () => Ct.exit(), window.cycleFullscreenCard = () => Ct.cycle(), window.LogicWeaverPageVisibility = Ks, window.LogicWeaverBackgroundLibrary = Xi, window.LogicWeaverNotificationCenter = eo, window.LogicWeaverBookmarkMenu = _i, window.LogicWeaverBookmarkPanel = Bo, window.LogicWeaverBookmarkFolderStrip = bn, window.LogicWeaverSettings = Lt, window.LogicWeaverClockSettings = St, window.LogicWeaverBiliTheater = Jt, window.LogicWeaverBilibiliService = Ki, window.getBiliJct = () => Ki.getBiliJct(), window.LogicWeaverBiliMiniPlayer = xo, window.openBiliMiniPlayer = (o) => xo.openVideo(o), window.LogicWeaverAihotViewer = Ti, window.LogicWeaverNavWheel = we, window.openNavWheel = (o, i) => Be.open(o, i), window.closeNavWheel = () => Be.close(), window.toggleNavWheel = (o) => Be.toggle(o), window.toggleToolWheel = (o) => Be.toggleTools(o), window.setNavWheelMode = (o) => Be.setMode(o), window.LogicWeaverShortcuts = bi, window.triggerToolShortcut = (o) => bi.triggerToolShortcut(o), window.LogicWeaverCommands = e, window.LogicWeaverFeatures = t, window.LogicWeaverGitHubStatus = Tn, window.LogicWeaverGitHubFolders = Ln, window.LogicWeaverGitHubHero = In, window.LogicWeaverGitHubRepositories = ht, window.LogicWeaverGitHubBatchBar = Xt, window.LogicWeaverTodoistLabels = $r, window.LogicWeaverTodoistWorkspace = Mr, window.LogicWeaverTodoistCalendarSidebar = Er, window.LogicWeaverTodoistTaskList = Ar, window.LogicWeaverBiliMessagePanel = _t, window.LogicWeaverStickerBoard = Kr, window.LogicWeaverStickersService = Ur, window.LogicWeaverBiliFavorites = Mn, window.LogicWeaverBiliRadioTape = Vr, window.LogicWeaverBiliOrganizerDialogs = Fr, window.LogicWeaverBiliUpGroupManager = Hr, window.LogicWeaverBiliUpPreview = Lo, window.LogicWeaverAihotFeed = En, window.LogicWeaverGitHubTrending = An, window.LogicWeaverTodoistMainWorkspace = Wr, window.LogicWeaverTodoistTaskDetail = As, window.openBiliTheater = (o) => Jt.openVideo(o), window.closeBiliTheater = () => Jt.close(), window.showWindowsToast = (o) => {
    if (!o) return null;
    const i = Yo(o.target) || ji(o.url) || (o.appType === "bili" ? _r([o.title, o.subtitle, o.message].filter((s) => typeof s == "string").join(" ")) : void 0);
    return de.show({
      ...o,
      target: i,
      onClick: () => {
        if (typeof o?.onClick == "function") return o.onClick();
        if (i) return eo.openTarget(i);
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
    const l = typeof i == "object" && i ? i : s, c = typeof i == "number" ? i : 3200, d = l.isError || /失败|错误|异常|未获取|未找到/i.test(o), a = l.title || (d ? "B站操作未完成" : "哔哩哔哩"), w = l.subtitle || (o.length > 36 ? "" : o), $ = l.message || (l.subtitle || o.length > 36 ? o : ""), L = {
      id: l.id || `bili_toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      appType: "bili",
      appName: "哔哩哔哩",
      icon: "assets/bilibili.svg",
      title: a,
      subtitle: w || o,
      message: $ && $ !== w ? $ : "",
      showActions: !!(l.showActions || l.actionLabel),
      actionLabel: l.actionLabel || "",
      onClick: l.onClick || null,
      target: Yo(l.target) || ji(l.url) || Yo({ type: "bili-video", bvid: l.bvid, aid: l.aid ? String(l.aid) : void 0 }),
      url: l.url,
      duration: Math.max(3e3, c)
    };
    return window.showWindowsToast(L);
  }, window.showFetchToast = (o, i, s = "", l = "assets/logo.png", c = 3200) => window.showWindowsToast({
    appName: o,
    title: i,
    subtitle: s,
    icon: l || "assets/logo.png",
    duration: c,
    showActions: !1,
    actionLabel: "",
    appType: "fetch"
  }), window.LogicWeaverKineticDrag = ns, window.LogicWeaverMarkdownAst = rs, window.setLauncherBackground = (o) => Mo.setWallpaper(o), window.backgroundDbClear = (o) => Pr(o), window.openBackgroundHistory = () => Xi.openDialog(), on("biliMiniPlayer", xo.machine), on("neteaseAuth", et.authMachine), window.__TAB_MACHINES__ = Ps();
}
const Me = ue({
  isOpen: !1,
  query: "",
  selectedIndex: 0
});
let vo = null;
const Un = {
  get state() {
    return Me;
  },
  open() {
    Me.isOpen || (Me.isOpen = !0, Me.query = "", Me.selectedIndex = 0, vo = Ee.pushModalCloser(() => (this.close(), !0)));
  },
  close() {
    Me.isOpen && (Me.isOpen = !1, Me.query = "", Me.selectedIndex = 0, vo && (vo(), vo = null));
  },
  toggle() {
    Me.isOpen ? this.close() : this.open();
  },
  setQuery(e) {
    Me.query = e, Me.selectedIndex = 0;
  },
  selectNext(e) {
    e <= 0 || (Me.selectedIndex = (Me.selectedIndex + 1) % e);
  },
  selectPrev(e) {
    e <= 0 || (Me.selectedIndex = (Me.selectedIndex - 1 + e) % e);
  },
  async executeCommand(e) {
    this.close();
    try {
      await Ro.execute(e.id, void 0, "command-palette");
    } catch (t) {
      console.warn(`[CommandPalette] Failed to execute ${e.id}:`, t);
    }
  }
};
typeof window < "u" && window.addEventListener("keydown", (e) => {
  if (Si.active || e.defaultPrevented || e.isComposing || e.repeat) return;
  const t = (e.key || "").toLowerCase(), o = (e.ctrlKey || e.metaKey) && t === "k", i = e.altKey && (e.code === "Space" || t === " ");
  (o || i) && (e.preventDefault(), e.stopPropagation(), Un.toggle());
}, !0);
function Gs(e) {
  e.register({
    id: "palette.toggle",
    title: "打开全局命令中心 (Spotlight)",
    category: "界面",
    keywords: ["命令", "palette", "spotlight", "raycast", "搜索", "cmd"],
    concurrency: "drop",
    run: () => Un.toggle()
  }), e.register({
    id: "intro.skip",
    title: "跳过开屏动画",
    category: "界面",
    keywords: ["开屏", "启动", "skip"],
    concurrency: "drop",
    enabled: () => rt.enabled && !rt.finished,
    run: () => rt.skip("COMMAND SKIP")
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
const qs = {
  key: 0,
  class: "notice"
}, Ys = {
  key: 1,
  class: "muted small"
}, Xs = {
  key: 2,
  class: "notice"
}, Js = {
  key: 3,
  class: "notice"
}, Zs = { class: "wx-cur" }, Qs = { class: "wx-emoji" }, ea = { class: "wx-temp" }, ta = { class: "wx-sub" }, oa = { class: "wx-rain" }, ia = { class: "wx-hours" }, na = { class: "hh" }, ra = { class: "he" }, sa = { class: "ht" }, aa = { class: "wx-days" }, la = ["open"], ca = { class: "weather-forecast-head" }, da = { class: "weather-forecast-city-info" }, ua = { class: "weather-forecast-icon" }, pa = { id: "weather-forecast-city-title" }, ha = { class: "small muted" }, ma = { class: "weather-forecast-actions" }, fa = ["title"], ga = ["title"], wa = {
  key: 0,
  class: "weather-metrics-grid"
}, va = { class: "weather-metric-item" }, ya = { class: "metric-label" }, ba = {
  class: "metric-val",
  id: "weather-forecast-humidity"
}, ka = { class: "weather-metric-item" }, _a = { class: "metric-label" }, xa = {
  class: "metric-val",
  id: "weather-forecast-wind"
}, Ca = { class: "weather-metric-item" }, Sa = { class: "metric-label" }, Ta = {
  class: "metric-val",
  id: "weather-forecast-uv"
}, La = { class: "weather-metric-item" }, Ia = { class: "metric-label" }, $a = {
  class: "metric-val",
  id: "weather-forecast-aqi"
}, Ma = {
  class: "weather-forecast-list",
  id: "weather-forecast-days-list"
}, Ea = { class: "day-date-col" }, Aa = { class: "day-name" }, Wa = { class: "day-date small muted" }, Pa = { class: "day-weather-col" }, Ba = { class: "day-emoji" }, Da = { class: "day-cond" }, Ra = { class: "day-rain-col" }, Na = {
  key: 0,
  class: "rain-tag"
}, Oa = {
  key: 1,
  class: "rain-tag empty"
}, Fa = { class: "day-temp-bar-col" }, Ha = { class: "low-temp" }, za = { class: "temp-track" }, ja = { class: "high-temp" }, Va = { class: "weather-location-head" }, Ka = { class: "weather-location-title-row" }, Ua = { class: "weather-location-title" }, Ga = ["title"], qa = { class: "weather-input-wrapper" }, Ya = ["placeholder"], Xa = ["title"], Ja = {
  type: "submit",
  class: "weather-location-submit"
}, Za = { key: 0 }, Qa = { class: "weather-section-subtitle" }, el = {
  key: 0,
  class: "weather-location-suggestions"
}, tl = ["onClick"], ol = { class: "weather-suggestion-name" }, il = { class: "weather-suggestion-sub" }, nl = {
  key: 1,
  class: "weather-suggestion-empty"
}, rl = { key: 1 }, sl = { class: "weather-section-subtitle" }, al = { class: "weather-quick-chips-grid" }, ll = ["onClick"], cl = /* @__PURE__ */ re({
  __name: "WeatherWidget",
  setup(e) {
    const t = z(!1), o = z({ x: 0, y: 0 }), i = z(""), s = z(null), l = z(null), c = ["深圳", "武汉", "北京", "上海", "广州", "成都", "杭州", "南京", "西安", "重庆", "苏州", "天津"], d = Y(() => {
      const k = i.value.trim();
      return k ? At.filterCities(k, 6) : [];
    });
    function a(k) {
      const D = k?.clientX ?? window.innerWidth / 2 - 140, I = k?.clientY ?? window.innerHeight / 2 - 320 / 2, T = Math.max(12, Math.min(window.innerWidth - 280 - 12, D)), b = Math.max(12, Math.min(window.innerHeight - 320 - 12, I));
      o.value = { x: T, y: b }, t.value = !0, i.value = "", ut(() => {
        l.value?.focus();
      });
    }
    function w() {
      t.value = !1, i.value = "";
    }
    async function $(k) {
      const E = k.trim();
      E && (w(), await At.changeCity(E));
    }
    function L() {
      const k = i.value.trim();
      k && $(k);
    }
    function u(k) {
      if (!t.value) return;
      const E = k.target;
      s.value && !s.value.contains(E) && w();
    }
    function C(k) {
      t.value && k.key === "Escape" && (k.preventDefault(), w());
    }
    je(() => {
      Ye.setRefreshAction(() => {
        At.loadWeather();
      }), Ye.setChangeLocationAction((k) => {
        a(k);
      }), At.loadWeather(), ot(tt, () => {
        At.reformatCurrentWeather();
      }), window.addEventListener("pointerdown", u, !0), window.addEventListener("keydown", C, !0);
    }), gt(() => {
      window.removeEventListener("pointerdown", u, !0), window.removeEventListener("keydown", C, !0);
    });
    function v(k) {
      k.preventDefault(), a(k);
    }
    function h() {
      Ye.closeForecastModal();
    }
    function f(k) {
      k.target?.id === "weather-forecast-dialog" && h();
    }
    return (k, E) => (p(), y("div", {
      class: "weather-widget-container",
      onContextmenu: v
    }, [
      r(O).state === "unconfigured" ? (p(), y("p", qs, g(r(m)("weather.noCitySet")), 1)) : r(O).state === "loading" ? (p(), y("p", Ys, g(r(m)("common.loading")), 1)) : r(O).state === "not_found" ? (p(), y("p", Xs, g(r(m)("weather.cityNotFound", { city: r(O).city })), 1)) : r(O).state === "error" ? (p(), y("p", Js, g(r(O).errorMessage || r(m)("weather.loadFailed")), 1)) : r(O).state === "ready" && r(O).data ? (p(), y(Z, { key: 4 }, [
        n("div", Zs, [
          n("span", Qs, g(r(O).data.currentEmoji), 1),
          n("span", ea, g(r(O).data.currentTemp) + "°", 1)
        ]),
        n("p", ta, g(r(O).data.subText), 1),
        n("p", oa, g(r(O).data.rainText), 1),
        n("div", ia, [
          (p(!0), y(Z, null, Le(r(O).data.hours, (x, R) => (p(), y("div", {
            key: R,
            class: "wx-h"
          }, [
            n("span", na, g(x.time), 1),
            n("span", ra, g(x.emoji), 1),
            n("span", sa, g(x.temp) + "°", 1)
          ]))), 128))
        ]),
        n("div", aa, [
          (p(!0), y(Z, null, Le(r(O).data.days, (x, R) => (p(), y("span", { key: R }, g(x.label) + " " + g(x.emoji) + " " + g(x.tempRange), 1))), 128))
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
          onClick: E[1] || (E[1] = V(() => {
          }, ["stop"]))
        }, [
          n("header", ca, [
            n("div", da, [
              n("span", ua, g(r(O).data?.currentEmoji || "🌤️"), 1),
              n("div", null, [
                n("h3", pa, g(r(O).city || r(O).data?.cityName || r(m)("weather.forecastTitle")), 1),
                n("p", ha, g(r(O).data?.subText || r(m)("weather.forecastSub")), 1)
              ])
            ]),
            n("div", ma, [
              n("button", {
                id: "weather-forecast-refresh-btn",
                type: "button",
                class: "weather-forecast-btn",
                title: r(m)("weather.refreshTitle"),
                onClick: E[0] || (E[0] = (x) => r(Ye).refresh())
              }, g(r(m)("weather.refresh")), 9, fa),
              n("button", {
                id: "weather-forecast-close-btn",
                type: "button",
                class: "weather-forecast-close",
                title: r(m)("common.close"),
                onClick: h
              }, " ✕ ", 8, ga)
            ])
          ]),
          r(O).detailInfo ? (p(), y("div", wa, [
            n("div", va, [
              n("span", ya, g(r(m)("weather.metric.humidity")), 1),
              n("span", ba, g(r(O).detailInfo.humidity || "50%"), 1)
            ]),
            n("div", ka, [
              n("span", _a, g(r(m)("weather.metric.wind")), 1),
              n("span", xa, g(r(O).detailInfo.wind || (r(tt) === "en" ? "Breeze" : "微风")), 1)
            ]),
            n("div", Ca, [
              n("span", Sa, g(r(m)("weather.metric.uv")), 1),
              n("span", Ta, g(r(O).detailInfo.uvIndex || (r(tt) === "en" ? "Moderate" : "中等")), 1)
            ]),
            n("div", La, [
              n("span", Ia, g(r(m)("weather.metric.aqi")), 1),
              n("span", $a, g(r(O).detailInfo.airQuality || (r(tt) === "en" ? "Good" : "良")), 1)
            ])
          ])) : P("", !0),
          n("div", Ma, [
            (p(!0), y(Z, null, Le(r(O).forecastDays, (x, R) => (p(), y("div", {
              key: R,
              class: "weather-forecast-day-row forecast-day-item"
            }, [
              n("div", Ea, [
                n("span", Aa, g(x.dayName), 1),
                n("span", Wa, g(x.date), 1)
              ]),
              n("div", Pa, [
                n("span", Ba, g(x.emoji), 1),
                n("span", Da, g(x.condition), 1)
              ]),
              n("div", Ra, [
                x.rainProb > 0 ? (p(), y("span", Na, "☂️ " + g(x.rainProb) + "%", 1)) : (p(), y("span", Oa, g(r(m)("weather.metric.noRain")), 1))
              ]),
              n("div", Fa, [
                n("span", Ha, g(x.lowTemp) + "°", 1),
                n("div", za, [
                  n("div", {
                    class: "temp-range-fill",
                    style: ve({
                      left: `${Math.max(0, Math.min(100, (x.lowTemp + 10) * 2))}%`,
                      width: `${Math.max(20, Math.min(80, (x.highTemp - x.lowTemp) * 6))}%`
                    })
                  }, null, 4)
                ]),
                n("span", ja, g(x.highTemp) + "°", 1)
              ])
            ]))), 128))
          ])
        ])
      ], 8, la),
      (p(), oe(ft, { to: "body" }, [
        t.value ? (p(), y("div", {
          key: 0,
          ref_key: "contextMenuRef",
          ref: s,
          class: "weather-location-context-menu",
          style: ve({ left: `${o.value.x}px`, top: `${o.value.y}px` }),
          onClick: E[5] || (E[5] = V(() => {
          }, ["stop"])),
          onContextmenu: E[6] || (E[6] = V(() => {
          }, ["prevent"]))
        }, [
          n("div", Va, [
            n("div", Ka, [
              n("span", Ua, g(r(m)("weather.menu.changeLocation")), 1),
              n("span", {
                class: "weather-location-curr-badge",
                title: r(O).city
              }, [
                E[7] || (E[7] = n("span", { class: "weather-curr-dot" }, null, -1)),
                Fe(" " + g(r(O).city || r(m)("weather.menu.unset")), 1)
              ], 8, Ga)
            ])
          ]),
          n("form", {
            class: "weather-location-form",
            onSubmit: V(L, ["prevent"])
          }, [
            n("div", qa, [
              E[8] || (E[8] = n("span", { class: "weather-input-icon" }, "🔍", -1)),
              Do(n("input", {
                ref_key: "inputRef",
                ref: l,
                class: "weather-location-input",
                placeholder: r(m)("weather.menu.inputPlaceholder"),
                "onUpdate:modelValue": E[2] || (E[2] = (x) => i.value = x),
                onKeydown: E[3] || (E[3] = (x) => r(_n)(x, L)),
                autocomplete: "off"
              }, null, 40, Ya), [
                [Ci, i.value]
              ]),
              i.value ? (p(), y("button", {
                key: 0,
                type: "button",
                class: "weather-input-clear",
                onClick: E[4] || (E[4] = (x) => i.value = ""),
                title: r(m)("weather.menu.clearInput")
              }, "✕", 8, Xa)) : P("", !0)
            ]),
            n("button", Ja, g(r(m)("weather.menu.submit")), 1)
          ], 32),
          i.value.trim() ? (p(), y("div", Za, [
            n("div", Qa, g(r(m)("weather.menu.suggestions")), 1),
            d.value.length ? (p(), y("div", el, [
              (p(!0), y(Z, null, Le(d.value, (x) => (p(), y("button", {
                key: x.name + x.admin,
                type: "button",
                class: "weather-suggestion-item",
                onClick: (R) => $(x.name)
              }, [
                n("span", ol, g(x.name), 1),
                n("span", il, g(x.admin), 1)
              ], 8, tl))), 128))
            ])) : (p(), y("div", nl, g(r(m)("weather.menu.emptySuggestion")), 1))
          ])) : (p(), y("div", rl, [
            n("div", sl, g(r(m)("weather.menu.commonCities")), 1),
            n("div", al, [
              (p(), y(Z, null, Le(c, (x) => n("button", {
                key: x,
                type: "button",
                class: ie(["weather-quick-chip", { active: r(O).city === x }]),
                onClick: (R) => $(x)
              }, g(x), 11, ll)), 64))
            ])
          ]))
        ], 36)) : P("", !0)
      ]))
    ], 32));
  }
}), Gn = /* @__PURE__ */ De(cl, [["__scopeId", "data-v-a544e8f8"]]), ki = "heroCustomMottoV1";
function dl() {
  try {
    if (typeof localStorage < "u") {
      const e = localStorage.getItem(ki);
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
const Mt = dl(), F = ue({
  loaded: !1,
  customText: Mt.customText,
  history: Mt.history,
  currentIndex: Mt.customText && Mt.history.length ? Mt.history.findIndex((e) => e.text === Mt.customText) : -1,
  menuOpen: !1,
  menuPos: { x: 0, y: 0 }
});
function ul(e) {
  return new Promise((t) => {
    typeof chrome < "u" && chrome?.storage?.local?.get ? chrome.storage.local.get([e], (o) => t(o?.[e])) : t(null);
  });
}
function pl(e, t) {
  try {
    typeof localStorage < "u" && localStorage.setItem(e, JSON.stringify(t));
  } catch {
  }
  return new Promise((o) => {
    typeof chrome < "u" && chrome?.storage?.local?.set ? chrome.storage.local.set({ [e]: t }, () => o()) : o();
  });
}
function hl(e) {
  const t = (s) => String(s).padStart(2, "0"), o = `${e.getFullYear()}-${t(e.getMonth() + 1)}-${t(e.getDate())}`, i = `${t(e.getHours())}:${t(e.getMinutes())}`;
  return { date: o, time: i };
}
const qe = {
  async init() {
    try {
      const e = await ul(ki);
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
    await pl(ki, e);
  },
  setCustomMotto(e) {
    const t = e.trim();
    if (!t) {
      this.resetToSystem();
      return;
    }
    const { date: o, time: i } = hl(/* @__PURE__ */ new Date());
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
}, ml = ["title"], fl = ["placeholder"], gl = { class: "motto-content" }, wl = ["title"], vl = { class: "motto-menu-header" }, yl = { class: "dim" }, bl = { class: "motto-history-label" }, kl = { class: "motto-history-list" }, _l = {
  key: 0,
  class: "motto-history-empty dim"
}, xl = ["onClick"], Cl = { class: "motto-item-date" }, Sl = ["title"], Tl = ["title", "onClick"], Ll = /* @__PURE__ */ re({
  __name: "HeroMotto",
  setup(e) {
    const t = z(!1), o = z(""), i = z(null), s = {
      夜深了: "clock.greeting.lateNight",
      早上好: "clock.greeting.morning",
      上午好: "clock.greeting.forenoon",
      中午好: "clock.greeting.noon",
      下午好: "clock.greeting.afternoon",
      晚上好: "clock.greeting.evening",
      你好: "clock.greeting.hello"
    };
    function l(v) {
      const h = s[v];
      return h ? m(h) : v;
    }
    const c = Y(() => F.customText ? l(F.customText) : ne.greetingText);
    function d() {
      qe.closeMenu(), o.value = F.customText || ne.greetingText, t.value = !0, ut(() => {
        i.value?.focus(), i.value?.select();
      });
    }
    function a() {
      if (!t.value) return;
      t.value = !1;
      const v = o.value.trim();
      qe.setCustomMotto(v), v && de.fetch(m("motto.appName"), m("motto.updated", { text: v }));
    }
    function w() {
      t.value = !1;
    }
    function $(v) {
      xn(v) || (v.key === "Enter" ? (v.preventDefault(), a()) : v.key === "Escape" && (v.preventDefault(), w()));
    }
    function L(v) {
      t.value || (v.preventDefault(), v.stopPropagation(), qe.stepHistory(v.deltaY > 0 ? 1 : -1));
    }
    function u(v) {
      v.preventDefault(), v.stopPropagation(), qe.openMenu(v.clientX, v.clientY);
    }
    function C(v) {
      F.menuOpen && (v.target.closest(".motto-context-menu") || qe.closeMenu());
    }
    return je(() => {
      qe.init(), window.addEventListener("click", C);
    }), gt(() => {
      window.removeEventListener("click", C);
    }), (v, h) => (p(), y(Z, null, [
      n("div", {
        class: "hero-motto-wrapper",
        title: r(m)("motto.hint"),
        onWheel: L,
        onContextmenu: u
      }, [
        t.value ? Do((p(), y("input", {
          key: 0,
          ref_key: "mottoInputRef",
          ref: i,
          "onUpdate:modelValue": h[0] || (h[0] = (f) => o.value = f),
          class: "hero-motto-input",
          type: "text",
          placeholder: r(m)("motto.placeholder"),
          maxlength: "60",
          onBlur: a,
          onKeydown: $
        }, null, 40, fl)), [
          [Ci, o.value]
        ]) : (p(), y("p", {
          key: 1,
          id: "greeting",
          class: "hero-motto-text",
          style: ve({
            color: r(ne).greetColor,
            textShadow: r(ne).greetColor === "#0f172a" ? "none" : "0 1px 8px rgba(0, 0, 0, 0.35)"
          }),
          onClick: d
        }, [
          n("span", gl, g(c.value), 1),
          r(F).history.length > 1 ? (p(), y("span", {
            key: 0,
            class: "motto-scroll-hint",
            title: r(m)("motto.scrollHint")
          }, "⇕", 8, wl)) : P("", !0)
        ], 4))
      ], 40, ml),
      (p(), oe(ft, { to: "body" }, [
        r(F).menuOpen ? (p(), y("div", {
          key: 0,
          class: "motto-context-menu",
          style: ve({ left: `${r(F).menuPos.x}px`, top: `${r(F).menuPos.y}px` }),
          onClick: h[3] || (h[3] = V(() => {
          }, ["stop"])),
          onContextmenu: h[4] || (h[4] = V(() => {
          }, ["prevent"]))
        }, [
          n("div", vl, [
            n("span", null, g(r(m)("motto.customTitle")), 1),
            n("small", yl, g(r(m)("motto.recordsCount", { count: r(F).history.length })), 1)
          ]),
          n("button", {
            type: "button",
            class: "motto-menu-action",
            onClick: d
          }, [
            h[5] || (h[5] = n("i", null, "✎", -1)),
            n("span", null, g(r(m)("motto.editCurrent")), 1)
          ]),
          h[8] || (h[8] = n("div", { class: "motto-menu-divider" }, null, -1)),
          n("div", bl, g(r(m)("motto.historyLabel")), 1),
          n("div", kl, [
            r(F).history.length ? (p(!0), y(Z, { key: 1 }, Le(r(F).history, (f) => (p(), y("div", {
              key: f.id,
              class: ie(["motto-history-item", { active: r(F).customText === f.text }]),
              onClick: (k) => r(qe).selectHistory(f)
            }, [
              n("span", Cl, g(f.date), 1),
              n("span", {
                class: "motto-item-text",
                title: l(f.text)
              }, g(l(f.text)), 9, Sl),
              n("button", {
                type: "button",
                class: "motto-item-del",
                title: r(m)("motto.deleteEntry"),
                onClick: V((k) => r(qe).deleteEntry(f.id), ["stop"])
              }, "×", 8, Tl)
            ], 10, xl))), 128)) : (p(), y("div", _l, g(r(m)("motto.historyEmpty")), 1))
          ]),
          h[9] || (h[9] = n("div", { class: "motto-menu-divider" }, null, -1)),
          n("button", {
            type: "button",
            class: "motto-menu-action reset-btn",
            onClick: h[1] || (h[1] = //@ts-ignore
            (...f) => r(qe).resetToSystem && r(qe).resetToSystem(...f))
          }, [
            h[6] || (h[6] = n("i", null, "↻", -1)),
            n("span", null, g(r(m)("motto.resetGreeting")), 1)
          ]),
          r(F).history.length ? (p(), y("button", {
            key: 0,
            type: "button",
            class: "motto-menu-action danger-btn",
            onClick: h[2] || (h[2] = //@ts-ignore
            (...f) => r(qe).clearHistory && r(qe).clearHistory(...f))
          }, [
            h[7] || (h[7] = n("i", null, "🗑", -1)),
            n("span", null, g(r(m)("motto.clearAll")), 1)
          ])) : P("", !0)
        ], 36)) : P("", !0)
      ]))
    ], 64));
  }
}), Il = /* @__PURE__ */ De(Ll, [["__scopeId", "data-v-d112214f"]]), $l = /* @__PURE__ */ re({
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
      const a = St.state.timezone;
      if (!a || a === "local") return /* @__PURE__ */ new Date();
      try {
        const w = (/* @__PURE__ */ new Date()).toLocaleString("en-US", { timeZone: a });
        return new Date(w);
      } catch {
        return /* @__PURE__ */ new Date();
      }
    }
    function s() {
      const a = (I) => String(I).padStart(2, "0"), w = i(), $ = w.getHours(), L = w.getMinutes(), u = w.getSeconds(), C = w.getFullYear(), v = w.getMonth() + 1, h = w.getDate(), f = w.getDay(), k = `${a($)}:${a(L)}`, E = `:${a(u)}`, x = o($), R = m(t[f]), D = m("clock.datePattern", {
        year: C,
        month: v,
        day: h,
        week: R
      });
      Bt.updateTime(k, E, x, D);
    }
    function l(a) {
      a.preventDefault(), St.open({ clientX: a.clientX, clientY: a.clientY });
    }
    function c() {
      document.hidden ? d && (clearInterval(d), d = null) : (s(), d || (d = setInterval(s, 1e3)));
    }
    let d = null;
    return St.initPreferences(), s(), je(() => {
      St.initPreferences(), ot(tt, () => {
        s();
      }), pt.activeId || (s(), d = setInterval(s, 1e3)), document.addEventListener("visibilitychange", c);
    }), ot(
      () => pt.activeId,
      (a) => {
        a ? d && (clearInterval(d), d = null) : document.hidden || (s(), d || (d = setInterval(s, 1e3)));
      }
    ), gt(() => {
      d && (clearInterval(d), d = null), document.removeEventListener("visibilitychange", c);
    }), (a, w) => (p(), y("div", {
      class: "hero-clock-vue-container",
      onContextmenu: l
    }, [
      n("p", {
        id: "clock",
        class: "clock",
        style: ve({
          fontFamily: r(ne).fontFamily,
          color: r(ne).colorHex,
          textShadow: r(ne).colorHex === "#0f172a" ? "none" : "0 2px 14px rgba(0, 0, 0, 0.45)"
        })
      }, [
        Fe(g(r(ne).timeText), 1),
        n("span", {
          id: "secs",
          style: ve({ color: r(ne).colorHex })
        }, g(r(ne).secsText), 5)
      ], 4),
      n("p", {
        id: "date",
        class: "date",
        style: ve({
          color: r(ne).dateColor,
          textShadow: r(ne).dateColor === "#0f172a" ? "none" : "0 1px 8px rgba(0, 0, 0, 0.35)"
        })
      }, g(r(ne).dateText), 5)
    ], 32));
  }
}), qn = /* @__PURE__ */ De($l, [["__scopeId", "data-v-16c004bb"]]), Ml = {
  key: 0,
  class: "home-music-degraded-box"
}, El = { class: "degraded-badge-row" }, Al = { class: "degraded-status" }, Wl = { class: "degraded-host-tag" }, Pl = { class: "degraded-title-row" }, Bl = ["title"], Dl = { class: "degraded-track-artist" }, Rl = ["title"], Nl = { class: "degraded-progress-bar-wrap" }, Ol = { class: "degraded-actions" }, Fl = { class: "degraded-time" }, Hl = { class: "home-vinyl-box" }, zl = ["title"], jl = ["src", "alt"], Vl = { class: "home-music-right" }, Kl = ["title"], Ul = {
  id: "home-music-artist",
  class: "home-music-meta-artist"
}, Gl = ["title"], ql = { class: "home-music-seek-row" }, Yl = {
  id: "home-music-cur",
  class: "home-music-time"
}, Xl = ["value"], Jl = {
  id: "home-music-dur",
  class: "home-music-time"
}, Zl = { class: "home-music-actions" }, Ql = ["title"], ec = ["title"], tc = ["title"], oc = ["title"], ic = /* @__PURE__ */ re({
  __name: "HomeMusicCard",
  setup(e) {
    je(() => {
      setTimeout(() => {
        xr();
      }, 200);
    });
    const t = Y(() => Cr.visible || Sr.visible), o = Y(() => !ee.title || ee.title === "点击播放" ? m("home.music.defaultTitle") : ee.title), i = Y(() => !ee.artist || ee.artist === "作者" ? m("home.music.defaultArtist") : ee.artist), s = Y(() => ee.mode === "shuffle" ? "🔀" : ee.mode === "one" ? "🔂" : "🔁");
    function l(d) {
      const a = d.target, w = Number(a.value);
      et.seek(w);
    }
    function c() {
      et.update({ coverUrl: "" });
    }
    return (d, a) => (p(), y("div", {
      id: "home-music-player-view",
      class: ie(["home-music-player-view", { "is-degraded": t.value }])
    }, [
      t.value ? (p(), y("div", Ml, [
        n("div", El, [
          a[6] || (a[6] = n("span", { class: "degraded-icon" }, "🎧", -1)),
          n("strong", Al, g(r(m)("home.music.backgroundListening")), 1),
          n("span", Wl, g(r(m)("home.music.workspaceReady")), 1)
        ]),
        n("div", Pl, [
          n("h3", {
            class: "degraded-track-title",
            title: o.value
          }, g(o.value || r(m)("home.music.standby")), 9, Bl),
          n("p", Dl, g(i.value), 1),
          n("p", {
            class: "home-music-current-lyric",
            title: r(ee).currentLyric || ""
          }, g(r(ee).currentLyric || "暂无歌词"), 9, Rl)
        ]),
        n("div", Nl, [
          n("div", {
            class: "degraded-progress-bar-fill",
            style: ve({ width: r(ee).progressPercent + "%" })
          }, null, 4)
        ]),
        n("div", Ol, [
          n("button", {
            type: "button",
            class: "degraded-btn",
            onClick: a[0] || (a[0] = (w) => r(et).togglePlay())
          }, g(r(ee).playing ? r(m)("home.music.pause") : r(m)("home.music.play")), 1),
          n("span", Fl, g(r(ee).formattedCurrent) + " / " + g(r(ee).formattedDuration), 1)
        ])
      ])) : (p(), y(Z, { key: 1 }, [
        n("div", Hl, [
          n("div", {
            id: "home-vinyl-needle",
            class: ie(["home-vinyl-needle", { playing: r(ee).playing }])
          }, [...a[7] || (a[7] = [
            Wt('<svg viewBox="0 0 32 52" fill="none" data-v-ab9728cc><circle cx="26" cy="4" r="3.5" fill="#e2e8f0" stroke="#475569" stroke-width="1.5" data-v-ab9728cc></circle><circle cx="26" cy="4" r="1.5" fill="#64748b" data-v-ab9728cc></circle><path d="M26 4 L14 26 L11 44" stroke="#cbd5e1" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" data-v-ab9728cc></path><rect x="7" y="42" width="8" height="9" rx="1.5" fill="#f43f5e" transform="rotate(-15 11 46)" data-v-ab9728cc></rect></svg>', 1)
          ])], 2),
          n("div", {
            id: "home-vinyl-disc",
            class: ie(["home-vinyl-disc", { playing: r(ee).playing }]),
            title: r(m)("home.music.togglePlay"),
            onClick: a[1] || (a[1] = (w) => r(et).togglePlay())
          }, [
            r(ee).coverUrl ? (p(), y("img", {
              key: 0,
              id: "home-vinyl-cover",
              class: "home-vinyl-cover",
              referrerpolicy: "no-referrer",
              src: r(ee).coverUrl,
              alt: r(m)("home.music.coverAlt"),
              onError: c
            }, null, 40, jl)) : P("", !0),
            a[8] || (a[8] = n("div", { class: "home-vinyl-hole" }, null, -1))
          ], 10, zl)
        ]),
        n("div", Vl, [
          n("h3", {
            id: "home-music-title",
            class: "home-music-meta-title",
            title: o.value
          }, g(o.value), 9, Kl),
          n("p", Ul, g(i.value), 1),
          n("p", {
            class: "home-music-current-lyric",
            title: r(ee).currentLyric || ""
          }, g(r(ee).currentLyric || "暂无歌词"), 9, Gl),
          n("div", ql, [
            n("span", Yl, g(r(ee).formattedCurrent), 1),
            n("input", {
              id: "home-music-seek",
              class: "home-music-seek-bar",
              type: "range",
              min: "0",
              max: "100",
              value: r(ee).progressPercent,
              onInput: l
            }, null, 40, Xl),
            n("span", Jl, g(r(ee).formattedDuration), 1)
          ]),
          n("div", Zl, [
            n("button", {
              id: "home-music-prev",
              class: "home-music-btn",
              type: "button",
              title: r(m)("home.music.prevTrack"),
              onClick: a[2] || (a[2] = (w) => r(et).prev())
            }, " ⏮ ", 8, Ql),
            n("button", {
              id: "home-music-play",
              class: "home-music-btn play-btn",
              type: "button",
              title: r(m)("home.music.togglePlay"),
              onClick: a[3] || (a[3] = (w) => r(et).togglePlay())
            }, g(r(ee).playing ? "⏸" : "▶"), 9, ec),
            n("button", {
              id: "home-music-next",
              class: "home-music-btn",
              type: "button",
              title: r(m)("home.music.nextTrack"),
              onClick: a[4] || (a[4] = (w) => r(et).next())
            }, " ⏭ ", 8, tc),
            n("button", {
              id: "home-music-mode",
              class: "home-music-btn",
              type: "button",
              title: r(m)("home.music.playMode"),
              onClick: a[5] || (a[5] = (w) => r(et).cycleMode())
            }, g(s.value), 9, oc)
          ])
        ])
      ], 64))
    ], 2));
  }
}), Yn = /* @__PURE__ */ De(ic, [["__scopeId", "data-v-ab9728cc"]]), nc = ["href", "title", "data-bookmark-node", "onPointerdown", "onClick", "onContextmenu"], rc = ["data-bookmark-node", "title", "onPointerdown", "onClick", "onKeydown", "onContextmenu"], sc = /* @__PURE__ */ re({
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
    return (s, l) => (p(), oe($o, {
      key: e.folderId,
      tag: "div",
      class: "launcher-items launcher-site-items bookmark-tiles",
      "data-bookmark-grid": e.folderId,
      name: e.draggedId ? "launcher-grid" : "",
      css: !!e.draggedId
    }, {
      default: Qt(() => [
        (p(!0), y(Z, null, Le(e.items, (c) => (p(), y(Z, {
          key: c.id
        }, [
          c.kind === "link" ? (p(), y("a", {
            key: 0,
            class: ie(["launcher-link", {
              "is-dragging": !e.ghost && e.draggedId === c.id,
              "is-wheel-picked": !e.ghost && r(Be).isEditingShortcuts && r(Be).isLinkInWheel(c.url)
            }]),
            href: i(c.url),
            title: `${c.title}
${c.url}`,
            target: "_blank",
            rel: "noopener noreferrer",
            "data-bookmark-node": c.id,
            draggable: "false",
            onDragstart: l[0] || (l[0] = V(() => {
            }, ["prevent"])),
            onPointerdown: (d) => o("pointerDown", c, d),
            onClick: (d) => o("activate", c, d),
            onContextmenu: V((d) => o("menu", c, d), ["prevent", "stop"])
          }, [
            q(Ao, { link: c }, null, 8, ["link"])
          ], 42, nc)) : (p(), y("div", {
            key: 1,
            role: "button",
            tabindex: "0",
            class: ie(["launcher-folder", [`size-${e.sizes[c.id] || "small"}`, { "is-dragging": !e.ghost && e.draggedId === c.id, "drop-target": e.overFolder === c.id }]]),
            "data-bookmark-node": c.id,
            title: `${c.path}
${c.count} 个书签；拖动排序，右键管理`,
            draggable: "false",
            onDragstart: l[1] || (l[1] = V(() => {
            }, ["prevent"])),
            onPointerdown: (d) => o("pointerDown", c, d),
            onClick: (d) => o("activate", c, d),
            onKeydown: [
              mi(V((d) => o("activate", c, d), ["prevent"]), ["enter"]),
              mi(V((d) => o("activate", c, d), ["prevent"]), ["space"])
            ],
            onContextmenu: V((d) => o("menu", c, d), ["prevent", "stop"])
          }, [
            q(Ao, {
              folder: c,
              size: e.sizes[c.id] || "small"
            }, null, 8, ["folder", "size"])
          ], 42, rc))
        ], 64))), 128))
      ]),
      _: 1
    }, 8, ["data-bookmark-grid", "name", "css"]));
  }
}), un = /* @__PURE__ */ De(sc, [["__scopeId", "data-v-1cc916a4"]]);
function ac(e) {
  const t = z(""), o = z(""), i = Ft({}), s = Ft(null);
  let l = null, c = null, d = 0, a = 0, w = 0, $ = 0, L = 0, u = 0, C = !1, v = 0, h = "", f = 0, k = null, E = !1, x = null;
  function R() {
    window.removeEventListener("pointermove", H), window.removeEventListener("pointerup", be), window.removeEventListener("pointercancel", D), window.removeEventListener("blur", D), window.removeEventListener("keydown", I, !0), window.removeEventListener("pagehide", D), document.removeEventListener("visibilitychange", T);
    try {
      x && c !== null && x.releasePointerCapture(c);
    } catch {
    }
    x = null;
  }
  function D() {
    C && (v = Date.now() + 600), R(), l = null, c = null, C = !1, k = null, t.value = "", o.value = "", i.value = {}, s.value = null, h = "", f = 0;
  }
  function I(W) {
    W.key === "Escape" && (W.preventDefault(), W.stopImmediatePropagation(), D());
  }
  function T() {
    document.hidden && D();
  }
  function b(W, M) {
    if (M.button !== 0 || !M.isPrimary || !e.enabled() || e.beforeStart?.() === !1) return;
    D(), l = W, c = M.pointerId, d = M.clientX, a = M.clientY, x = M.currentTarget;
    const N = x.getBoundingClientRect();
    w = M.clientX - N.left, $ = M.clientY - N.top, L = N.width, u = N.height;
    try {
      x.setPointerCapture(M.pointerId);
    } catch {
    }
    window.addEventListener("pointermove", H, { passive: !1 }), window.addEventListener("pointerup", be), window.addEventListener("pointercancel", D), window.addEventListener("blur", D), window.addEventListener("keydown", I, !0), window.addEventListener("pagehide", D), document.addEventListener("visibilitychange", T);
  }
  function H(W) {
    if (!l || W.pointerId !== c) return;
    if (!e.enabled()) {
      D();
      return;
    }
    if (!C && Math.hypot(W.clientX - d, W.clientY - a) <= Xr) return;
    W.preventDefault(), C = !0, t.value = l.id, s.value = { item: l, x: W.clientX - w, y: W.clientY - $, width: L, height: u };
    const M = e.hit(W.clientX, W.clientY);
    if (!M) {
      k = null, o.value = "";
      return;
    }
    const N = M.element.getBoundingClientRect(), se = Jr(N, W.clientX, W.clientY), X = M.item && M.item.id !== l.id && e.isFolder(M.item) && se && e.accepts(l, M.item.id);
    if (M.container || X) {
      const le = X ? M.item.id : M.parentId;
      if (!e.accepts(l, le)) {
        k = null, o.value = "";
        return;
      }
      k = le, E = !0, o.value = le;
      return;
    }
    if (!e.accepts(l, M.parentId)) {
      k = null, o.value = "";
      return;
    }
    o.value = "", k = M.parentId, E = !1;
    const ae = e.parentOf(l), me = [...i.value[M.parentId] || e.items(M.parentId)], Oe = me.findIndex((le) => le.id === l.id), Ie = M.item ? me.findIndex((le) => le.id === M.item.id) : -1;
    if (M.item && M.item.id !== l.id) {
      if (!Zr(N, W.clientX, W.clientY)) return;
      const le = M.parentId + ":" + M.item.id, $e = Date.now();
      if (le === h && $e - f < Qr || Ie < 0 || Oe === Ie) return;
      Oe >= 0 && me.splice(Oe, 1), me.splice(Ie, 0, l), h = le, f = $e;
    } else if (Oe < 0) me.push(l);
    else return;
    i.value = {
      ...ae === M.parentId ? {} : { [ae]: e.items(ae).filter((le) => le.id !== l.id) },
      [M.parentId]: me
    };
  }
  async function be(W) {
    if (W.pointerId !== c) return;
    C && H(W);
    const M = l, N = k, se = C && !!M && !!N && e.enabled(), X = N && !E ? i.value[N] : void 0, ae = M && X ? X.findIndex(($e) => $e.id === M.id) + 1 : 0, me = X && ae > 0 ? X[ae]?.id : void 0, Oe = E ? N !== (M && e.parentOf(M)) : !!X, Ie = i.value, le = !E && !me;
    if (D(), se && Oe) {
      i.value = Ie;
      try {
        await e.commit(M, N, me, le);
      } finally {
        i.value = {};
      }
    } else
      i.value = {};
  }
  function B() {
    return C || Date.now() < v;
  }
  return zt(D), { start: b, cancel: D, activeId: t, overFolder: o, previews: i, ghost: s, suppressClick: B };
}
function $i(e) {
  return "bookmarkBoardIcon:" + e;
}
function lc(e) {
  try {
    return localStorage.getItem($i(e)) || "";
  } catch {
    return "";
  }
}
function Xn(e) {
  try {
    localStorage.removeItem($i(e));
  } catch {
  }
}
function cc(e) {
  if (!e || e.length > 2 * 1024 * 1024) throw new Error("头像为空或超过2MiB。");
  if (/^data:image\/(?:png|jpeg|gif|webp|svg\+xml);base64,[A-Za-z0-9+/=\s]+$/.test(e)) return e;
  try {
    const t = new URL(e);
    if (["https:", "http:"].includes(t.protocol) && !t.username && !t.password) return e;
  } catch {
  }
  throw new Error("请使用图片文件或不含账号密码的HTTP(S)图片地址。");
}
function Jn(e) {
  const t = (e.title || "").replace(/[\s_-]/g, "").toLowerCase();
  return /^(?:工作区|工作區|工作空间|工作空間|(?:microsoft)?edge工作区|(?:microsoft)?edgeworkspaces?|workspaces?)$/.test(t);
}
function ai(e) {
  return e.title ? e.title : e.id === "1" ? "书签栏" : e.id === "2" ? "其他书签" : e.id === "3" ? "移动设备书签" : "未命名文件夹";
}
function dc(e) {
  const t = /* @__PURE__ */ new Map();
  function o(s, l) {
    const c = s.title || "未命名文件夹", d = [...l, c], a = {
      kind: "folder",
      id: s.id,
      parentId: s.parentId,
      title: c,
      path: d.join(" / "),
      items: [],
      preview: [],
      count: 0
    };
    t.set(s.id, a);
    for (const w of s.children || [])
      if (w.url) {
        const $ = {
          kind: "link",
          id: w.id,
          parentId: s.id,
          title: w.title || w.url,
          url: w.url,
          customIcon: lc(w.id)
        };
        a.items.push($), a.count++, a.preview.length < 9 && a.preview.push($);
      } else {
        const $ = o(w, d);
        a.items.push($), a.count += $.count, a.preview.push(...$.preview.slice(0, 9 - a.preview.length));
      }
    return a;
  }
  const i = [];
  for (const s of e) for (const l of s.children || []) {
    if (l.url || Jn(l)) continue;
    const c = o(l, []);
    if (!c.items.length) continue;
    const d = c.items.filter((w) => w.kind === "folder"), a = c.items.filter((w) => w.kind === "link");
    if (a.length) {
      const w = { ...c, title: d.length ? "未分组书签" : c.title, items: a };
      t.set(c.id, w), d.unshift(w);
    }
    i.push({ id: l.id, title: c.title, sections: d });
  }
  return { sources: i, folders: t };
}
function ye(e) {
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
function uc() {
  return typeof chrome > "u" || !chrome.bookmarks?.getTree ? Promise.reject(new Error("当前页面无法读取浏览器书签，请在扩展新标签页打开。")) : ye((e) => chrome.bookmarks.getTree(e));
}
function pc() {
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
async function hc(e, t) {
  if (typeof chrome > "u" || !chrome.bookmarks?.getChildren && !chrome.bookmarks?.getTree)
    return Promise.reject(new Error("当前页面无法读取浏览器书签，请在扩展新标签页打开。"));
  if (e?.({ phase: "roots", currentFolder: "根目录", scannedFolders: 0, totalFolders: 0, scannedBookmarks: 0 }), typeof chrome.bookmarks?.getChildren != "function") {
    const L = await uc();
    let u = 0, C = 0;
    const v = (h) => {
      for (const f of h)
        f.url ? C++ : (f.id !== "0" && u++, f.children && v(f.children));
    };
    return v(L), e?.({
      phase: "projecting",
      currentFolder: ai(L[0]?.children?.[0] || { id: "1" }),
      scannedFolders: u,
      totalFolders: u,
      scannedBookmarks: C
    }), L;
  }
  const o = await ye((L) => chrome.bookmarks.getChildren("0", L)) || [];
  if (t?.()) return [];
  const i = [], s = [];
  for (const L of o) {
    if (t?.()) return [];
    if (L.url) {
      i.push(L);
      continue;
    }
    const u = { ...L, children: [] };
    i.push(u), Jn(u) || s.push({ node: u, path: ai(u) });
  }
  let l = 0, c = s.length, d = 0, a = Date.now();
  const w = async (L, u = "folders", C = !1) => {
    e?.({
      phase: u,
      currentFolder: L,
      scannedFolders: l,
      totalFolders: Math.max(c, l),
      scannedBookmarks: d
    }), (C || Date.now() - a >= 16) && (a = Date.now(), await pc());
  };
  await w(s[0]?.path || "书签根目录", "folders", !0);
  let $ = s;
  for (; $.length > 0; ) {
    if (t?.()) return [];
    const L = [];
    let u = 0;
    const C = Math.min(6, $.length);
    async function v() {
      for (; u < $.length; ) {
        if (t?.()) return;
        const h = $[u++];
        let f = [];
        try {
          f = await ye((E) => chrome.bookmarks.getChildren(h.node.id, E)) || [];
        } catch (E) {
          const x = E instanceof Error ? E.message : "";
          if (!/未确认|不可用/.test(x)) f = [];
          else throw E;
        }
        if (t?.()) return;
        const k = [];
        for (const E of f)
          if (E.url)
            d++, k.push(E);
          else {
            const x = { ...E, children: [] };
            k.push(x), L.push({ node: x, path: `${h.path} / ${ai(x)}` }), c++;
          }
        h.node.children = k, l++, await w(h.path, "folders");
      }
    }
    await Promise.all(Array.from({ length: C }, () => v())), $ = L;
  }
  return t?.() ? [] : (await w("正在整理书签视图…", "projecting", !0), [{ id: "0", title: "", children: i }]);
}
async function mc(e, t, o, i = !1, s) {
  const l = await ye((u) => chrome.bookmarks.get(e, u)), c = await ye((u) => chrome.bookmarks.get(t, u)), d = l[0];
  if (!d?.parentId || d.parentId === "0" || !c[0] || c[0].url || t === "0") throw new Error("书签或目标文件夹已变化，或是浏览器固定目录，请刷新后再移动。");
  if (s && d.parentId !== s) throw new Error("该节点已被其他页面移动，请刷新核对后再操作。");
  if (!d.url) {
    let u = c[0];
    const C = /* @__PURE__ */ new Set();
    for (; u; ) {
      if (u.id === e) throw new Error("不能把文件夹移入自身或子文件夹。");
      if (!u.parentId) break;
      if (C.has(u.id)) throw new Error("目录结构异常，请刷新核对。");
      C.add(u.id), u = (await ye((v) => chrome.bookmarks.get(u.parentId, v)))[0];
    }
  }
  let a;
  if (o) {
    if (o === e) return;
    const u = (await ye((C) => chrome.bookmarks.get(o, C)))[0];
    if (!u || u.parentId !== t || u.index === void 0) throw new Error("目标书签已变化，请刷新后再移动。");
    a = u.index, d.parentId === t && d.index !== void 0 && d.index < a && a--;
  } else if (d.parentId === t) {
    if (!i) return;
    const u = await ye((C) => chrome.bookmarks.getChildren(t, C));
    if (a = Math.max(0, u.length - 1), d.index === a) return;
  }
  const w = await ye((u) => chrome.bookmarks.move(e, { parentId: t, ...a === void 0 ? {} : { index: a } }, u));
  if (w?.id !== e || w.parentId !== t) throw new Error("移动结果未确认，请刷新核对，不要重复提交。");
  const $ = await ye((u) => chrome.bookmarks.getChildren(t, u)), L = $.findIndex((u) => u.id === e);
  if (L < 0 || (o ? $[L + 1]?.id !== o : L !== $.length - 1))
    throw new Error("书签排列结果未确认，请刷新核对，不要重复提交。");
}
function fc(e) {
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
function Mi(e) {
  const t = e.trim();
  try {
    const o = new URL(t);
    if (!["http:", "https:"].includes(o.protocol) || o.username || o.password) throw new Error();
  } catch {
    throw new Error("请填写不含账号密码的 HTTP(S) 网址。");
  }
  return t;
}
async function Ei(e) {
  const t = (await ye((o) => chrome.bookmarks.get(e, o)))[0];
  if (!t?.parentId || t.parentId === "0") throw new Error("浏览器固定目录不能修改。");
  return t;
}
async function gc(e, t, o) {
  const i = t === "title" ? to(o) : Mi(o), s = await Ei(e.id), l = t === "title" ? s.title || s.url || "未命名文件夹" : s.url, c = t === "title" ? e.title : e.kind === "link" ? e.url : void 0;
  if (l !== c || t === "url" && !s.url) throw new Error("该字段已在其他页面修改，请刷新核对后再编辑。");
  const d = await ye((a) => chrome.bookmarks.update(e.id, { [t]: i }, a));
  if (d?.id !== e.id || d[t] !== i) throw new Error("保存结果未确认，请刷新核对，不要重复提交。");
  return i;
}
async function Cm(e, t) {
  const o = cc(t);
  if ((await Ei(e.id)).url !== e.url) throw new Error("网站网址已变化，请刷新后重新选择头像。");
  const s = $i(e.id);
  if ((localStorage.getItem(s) || "") !== (e.customIcon || "")) throw new Error("头像已在其他页面修改，请刷新核对。");
  if (localStorage.setItem(s, o), localStorage.getItem(s) !== o) throw new Error("头像保存未确认，请刷新核对，不要重复提交。");
}
function Zn(e) {
  return JSON.stringify(e.kind === "link" ? [e.id, e.title, e.url] : [e.id, e.title, e.items.map(Zn)]);
}
function Qn(e) {
  return JSON.stringify(e.url ? [e.id, e.title || e.url, e.url] : [e.id, e.title || "未命名文件夹", (e.children || []).map(Qn)]);
}
async function wc(e) {
  const t = await Ei(e.id), o = (await ye((s) => chrome.bookmarks.getSubTree(e.id, s)))[0];
  if (!o || Zn(e) !== Qn(o)) throw new Error("书签内容已变化，已拒绝删除，请刷新核对后重新确认。");
  if (await ye((s) => e.kind === "folder" ? chrome.bookmarks.removeTree(e.id, s) : chrome.bookmarks.remove(e.id, s)), (await ye((s) => chrome.bookmarks.getChildren(t.parentId, s))).some((s) => s.id === e.id)) throw new Error("删除结果未确认，请刷新核对，不要重复提交。");
  e.kind === "link" && Xn(e.id);
}
async function vc(e, t) {
  const o = to(t), i = (await ye((l) => chrome.bookmarks.get(e, l)))[0];
  if (!i || i.url || e === "0") throw new Error("无法在该位置创建文件夹，请刷新核对。");
  const s = await ye((l) => chrome.bookmarks.create({ parentId: e, title: o }, l));
  if (!s?.id || s.parentId !== e || s.title !== o) throw new Error("创建结果未确认，请刷新核对，不要重复提交。");
  return s;
}
async function Sm(e, t, o) {
  const i = to(t), s = Mi(o), l = (await ye((d) => chrome.bookmarks.get(e, d)))[0];
  if (!l || l.url || e === "0") throw new Error("无法在该分类下添加网站，请刷新核对。");
  const c = await ye((d) => chrome.bookmarks.create({ parentId: e, title: i, url: s }, d));
  if (!c?.id || c.parentId !== e || c.url !== s) throw new Error("添加结果未确认，请刷新核对，不要重复提交。");
  return c;
}
const yc = {
  class: "launcher-page-tabs bookmark-section-tabs",
  "aria-label": "书签板块",
  role: "tablist"
}, bc = ["data-bookmark-section", "aria-selected", "disabled", "title", "onClick", "onContextmenu"], kc = {
  key: 0,
  class: "bookmark-board-tools"
}, _c = {
  key: 1,
  class: "bookmark-board-status",
  role: "status"
}, xc = ["data-bookmark-drop", "aria-busy"], Cc = {
  key: 0,
  class: "bookmark-board-progress-center",
  role: "status",
  "aria-live": "polite"
}, Sc = { class: "bookmark-progress-card" }, Tc = { class: "bookmark-progress-head" }, Lc = { class: "bookmark-progress-pct" }, Ic = ["aria-valuenow", "aria-label"], $c = ["title"], Mc = { class: "bookmark-progress-counts" }, Ec = {
  key: 1,
  class: "bookmark-board-empty"
}, Ac = ["data-bookmark-drop"], Wc = {
  key: 1,
  class: "bookmark-board-empty"
}, Pc = {
  key: 1,
  class: "launcher-link"
}, Bc = /* @__PURE__ */ re({
  __name: "BookmarkBoard",
  props: {
    headerTarget: {}
  },
  emits: ["busy"],
  setup(e, { emit: t }) {
    const o = J(() => import("./BookmarkFolderDialog-BHTt4CS4.js")), i = J(() => import("./BookmarkBoardMenu-BcAE9CkK.js")), s = e, l = t, c = z(null);
    function d() {
      if (!H || c.value || typeof document > "u") return;
      const _ = s.headerTarget ? document.querySelector(s.headerTarget) : null;
      _ && (c.value = _);
    }
    const a = Ft({ sources: [], folders: /* @__PURE__ */ new Map() }), w = z(""), $ = z(""), L = z(""), u = z(60), C = z(60), v = z(!1), h = z(!1), f = z(!1), k = z(""), E = z(""), x = z({
      phase: "roots",
      currentFolder: "",
      scannedFolders: 0,
      totalFolders: 0,
      scannedBookmarks: 0
    }), R = Y(() => {
      const { phase: _, scannedFolders: S, totalFolders: A } = x.value;
      return _ === "projecting" ? 100 : A <= 0 ? _ === "roots" ? 5 : 15 : Math.max(8, Math.min(99, Math.round(S / A * 100)));
    }), D = Ft({}), I = Ft(null), T = z(null);
    let b = 0, H = !0, be = !1, B, W = () => {
    };
    const M = Y(() => a.value.sources.map((_) => ({
      value: _.id,
      label: _.title,
      icon: "🔖"
    }))), N = Y(() => a.value.sources.find((_) => _.id === w.value)), se = Y(() => N.value?.sections || []), X = Y(() => se.value.find((_) => _.id === $.value)), ae = Y(() => a.value.folders.get(L.value)), me = Y(() => k.value || (h.value && a.value.sources.length ? "正在同步最新书签…" : E.value)), Oe = Y(() => f.value || h.value || v.value);
    function Ie(_, S) {
      if (!S || S === "0" || !a.value.folders.has(S) || !_.parentId || _.parentId === "0") return !1;
      if (_.kind === "link") return !0;
      const A = /* @__PURE__ */ new Set();
      for (let j = a.value.folders.get(S); j; j = j.parentId ? a.value.folders.get(j.parentId) : void 0) {
        if (j.id === _.id || A.has(j.id)) return !1;
        A.add(j.id);
      }
      return !0;
    }
    const le = Y(() => {
      const _ = new Map(a.value.folders);
      for (const S of a.value.folders.values()) for (const A of S.items) _.set(A.id, A);
      return _;
    });
    function $e(_) {
      return le.value.get(_);
    }
    function jt(_, S) {
      const A = document.elementsFromPoint(_, S);
      if (A.some((xe) => xe.closest(".bookmark-board-menu"))) return null;
      const j = A.map((xe) => xe.closest("[data-bookmark-section]")).find(Boolean);
      if (j) return { parentId: j.dataset.bookmarkSection, element: j, container: !0 };
      const ke = A.map((xe) => xe.closest("[data-bookmark-node]")).find(Boolean), _e = ke?.closest("[data-bookmark-grid]") || A.map((xe) => xe.closest("[data-bookmark-grid], [data-bookmark-drop]")).find(Boolean);
      return _e ? { parentId: _e.dataset.bookmarkGrid || _e.dataset.bookmarkDrop, element: ke || _e, item: ke ? $e(ke.dataset.bookmarkNode) : void 0 } : null;
    }
    function Ae() {
      return f.value || I.value && T.value?.canDismiss === !1 ? !1 : (I.value = null, !0);
    }
    const pe = ac({
      enabled: () => !Oe.value,
      parentOf: (_) => _.parentId || "",
      items: (_) => a.value.folders.get(_)?.items || [],
      isFolder: (_) => _.kind === "folder",
      accepts: Ie,
      hit: jt,
      beforeStart: Ae,
      commit: async (_, S, A, j) => {
        try {
          await Ni(_, S, A, j);
        } catch {
        }
      }
    }), Qe = pe.activeId, Re = pe.overFolder, it = pe.ghost, Ai = pe.previews, io = Y(() => X.value ? Ai.value[X.value.id] || X.value.items : []), Fo = Y(() => ae.value ? Ai.value[ae.value.id] || ae.value.items : []), nr = Y(() => {
      const _ = I.value?.item;
      return _ ? se.value.filter((S) => S.id !== _.parentId && Ie(_, S.id)).map((S) => ({ id: S.id, title: S.title, disabled: !1 })) : [];
    }), rr = Y(() => {
      const _ = I.value?.item?.parentId ? a.value.folders.get(I.value.item.parentId) : void 0;
      return _?.parentId && _.parentId !== "0" ? _.parentId : void 0;
    });
    function Ho(_) {
      f.value || !Ae() || (pe.cancel(), $.value = _, L.value = "", u.value = 60);
    }
    function sr() {
      Ho(N.value?.sections[0]?.id || se.value[0]?.id || "");
    }
    function zo(_) {
      f.value || !Ae() || (pe.cancel(), L.value = _.id, C.value = 60);
    }
    function jo() {
      !f.value && !I.value && (pe.cancel(), L.value = "");
    }
    function ar() {
      const _ = ae.value?.parentId, S = _ ? a.value.folders.get(_) : void 0;
      !S || S.id === $.value ? jo() : zo(S);
    }
    function Wi(_, S) {
      if (pe.suppressClick() || f.value) {
        S.preventDefault();
        return;
      }
      if (_.kind === "folder") {
        zo(_);
        return;
      }
      if (Be.isEditingShortcuts) {
        S.preventDefault(), Be.handleLinkSelection({ id: _.id, title: _.title, url: _.url });
        return;
      }
      try {
        if (["http:", "https:", "ftp:", "file:"].includes(new URL(_.url).protocol)) return;
      } catch {
      }
      S.preventDefault(), E.value = "该书签网址无效，请右键编辑。";
    }
    function Vo(_, S, A, j = !1) {
      A.preventDefault(), A.stopPropagation(), !(f.value || !Ae()) && (pe.cancel(), !(_ && (!_.parentId || _.parentId === "0")) && (I.value = { item: _, parentId: S, x: A.clientX, y: A.clientY, section: j }));
    }
    function Pi(_, S) {
      S.target.closest("[data-bookmark-node], button, input, .launcher-folder-title-box") || !_ || _ === "0" || !a.value.folders.has(_) || Vo(void 0, _, S);
    }
    function Bi(_, S) {
      Vo(_, _.parentId || "", S);
    }
    let no = {};
    function Di(_) {
      no = _;
      try {
        typeof localStorage < "u" && localStorage.setItem(yt, JSON.stringify(_));
      } catch {
      }
      try {
        typeof chrome < "u" && chrome.storage?.local?.set && chrome.storage.local.set({ [yt]: _ });
      } catch {
      }
    }
    function Ri(_, S) {
      if (!_) return;
      const A = Jo(no, _, S);
      Di(A);
    }
    function lr(_) {
      const S = D.value[_] === "large" ? "small" : "large";
      try {
        qi(localStorage, _, S), D.value = { ...D.value, [_]: S }, Ri(a.value.folders.get(_)?.path, S);
      } catch {
        E.value = "文件夹大小保存失败。";
      }
    }
    async function cr() {
      let _;
      try {
        const S = typeof localStorage < "u" ? localStorage.getItem(yt) : null;
        if (S) {
          const A = JSON.parse(S);
          A && typeof A == "object" && !Array.isArray(A) && (_ = A);
        }
      } catch {
      }
      try {
        if (typeof chrome > "u" || !chrome.storage?.local?.get) return { syncedFolderSizes: _ };
        const S = await Promise.race([
          new Promise((j) => {
            try {
              chrome.storage.local.get(["quickLinkGroupSizes", yt], (ke) => j(ke));
            } catch {
              j(void 0);
            }
          }),
          new Promise((j) => setTimeout(() => j(void 0), 300))
        ]), A = S?.[yt];
        return {
          quickLinkGroupSizes: S?.quickLinkGroupSizes,
          syncedFolderSizes: A && typeof A == "object" && !Array.isArray(A) ? A : _
        };
      } catch {
        return { syncedFolderSizes: _ };
      }
    }
    async function Ko() {
      await Uo();
    }
    async function Uo(_ = !1) {
      if (f.value) return;
      if (h.value && a.value.sources.length) {
        be = !0;
        return;
      }
      _ || pe.cancel();
      const S = ++b;
      be = !1, h.value = !0, k.value = "", x.value = { phase: "roots", currentFolder: "根目录", scannedFolders: 0, totalFolders: 0, scannedBookmarks: 0 };
      try {
        const [A, j] = await Promise.all([
          hc(
            (ke) => {
              H && S === b && (x.value = ke);
            },
            () => !H || S !== b
          ),
          cr()
        ]);
        if (H && S === b) {
          a.value = dc(A), a.value.sources.some((Ce) => Ce.id === w.value) || (w.value = a.value.sources.find((Ce) => Ce.id === "1")?.id || a.value.sources[0]?.id || ""), se.value.some((Ce) => Ce.id === $.value) || ($.value = se.value[0]?.id || "", L.value = ""), a.value.folders.has(L.value) || (L.value = "");
          const ke = new Set(a.value.folders.keys()), _e = Ui(
            a.value.folders.entries(),
            typeof localStorage > "u" ? void 0 : localStorage,
            j.quickLinkGroupSizes,
            j.syncedFolderSizes
          );
          D.value = _e;
          const xe = Jo(j.syncedFolderSizes, "", "small");
          let ce = !1;
          for (const [Ce, Ne] of Object.entries(_e))
            if (Ne === "large") {
              const Se = as(a.value.folders.get(Ce)?.path);
              Se && xe[Se] !== "large" && (xe[Se] = "large", ce = !0);
            }
          no = xe, ce && Di(xe), v.value = !1;
          try {
            const Ce = new Set(ke);
            for (const Ne of a.value.folders.values())
              for (const Se of Ne.items) Ce.add(Se.id);
            for (let Ne = localStorage.length - 1; Ne >= 0; Ne--) {
              const Se = localStorage.key(Ne);
              if (Se?.startsWith(Gi)) {
                const qo = Se.slice(Gi.length);
                ke.has(qo) || localStorage.removeItem(Se);
              } else if (Se?.startsWith("bookmarkBoardIcon:")) {
                const qo = Se.slice(18);
                Ce.has(qo) || localStorage.removeItem(Se);
              }
            }
          } catch {
          }
        }
      } catch (A) {
        H && S === b && (k.value = A instanceof Error ? A.message : "书签读取失败。", _ && (v.value = !0));
      } finally {
        H && S === b && (h.value = !1, be && !f.value && !v.value && (be = !1, Go()));
      }
    }
    function Go() {
      if (!(f.value || v.value)) {
        if (h.value) {
          be = !0;
          return;
        }
        clearTimeout(B), B = setTimeout(() => {
          Qe.value || h.value ? Go() : Ko();
        }, 180);
      }
    }
    async function ro(_, S = !1) {
      if (Oe.value) throw new Error("正在操作或结果未确认，请刷新核对后再操作。");
      S || pe.cancel(), clearTimeout(B), ++b, h.value = !1, f.value = !0, l("busy", !0), k.value = "", E.value = "";
      try {
        return await _();
      } catch (A) {
        throw H && (v.value = !0, E.value = "", k.value = A instanceof Error ? A.message : "保存失败，请刷新核对。"), A;
      } finally {
        f.value = !1, l("busy", !1), H && !v.value && await Uo(S);
      }
    }
    function Ni(_, S, A, j) {
      return Ie(_, S) ? ro(() => mc(_.id, S, A, j, _.parentId), !0) : Promise.reject(new Error("不能移入自身、子文件夹或浏览器固定根目录。"));
    }
    function dr(_, S, A) {
      try {
        A = S === "title" ? to(A) : Mi(A);
      } catch (j) {
        return Promise.reject(j);
      }
      return ro(() => gc(_, S, A));
    }
    function Oi(_) {
      for (const S of _.items)
        S.kind === "link" ? Xn(S.id) : Oi(S);
    }
    function ur(_, S, A = "small") {
      try {
        S = to(S);
      } catch (j) {
        return Promise.reject(j);
      }
      return ro(async () => {
        const j = await vc(_, S);
        if (A === "large") {
          try {
            qi(localStorage, j.id, "large");
          } catch {
          }
          const ke = a.value.folders.get(_)?.path, _e = ke ? `${ke} / ${j.title || S}` : j.title || S;
          Ri(_e, "large");
        }
        return j.title || S;
      });
    }
    function pr(_) {
      return ro(async () => {
        await wc(_), _.kind === "folder" && Oi(_);
      });
    }
    async function Fi(_, S) {
      a.value.sources.length || await Uo();
      let A, j = "";
      for (const [ce, Ce] of a.value.folders.entries()) {
        const Ne = Ce.items.find(
          (Se) => _ && String(Se.id) === String(_) || S && Se.kind === "link" && Se.url === S
        );
        if (Ne) {
          A = Ne, j = ce;
          break;
        }
      }
      if (!A && _ && a.value.folders.has(_) && (A = a.value.folders.get(_), j = A?.parentId || ""), !A) return !1;
      let ke = j, _e = "", xe = "";
      for (const ce of a.value.sources) {
        const Ce = ce.sections.find((Ne) => Ne.id === ke);
        if (Ce) {
          _e = Ce.id, xe = ce.id;
          break;
        }
      }
      if (!_e && ke) {
        let ce = a.value.folders.get(ke);
        for (; ce && ce.parentId && ce.parentId !== "0"; ) {
          for (const Ce of a.value.sources) {
            const Ne = Ce.sections.find((Se) => Se.id === ce.id);
            if (Ne) {
              _e = Ne.id, xe = Ce.id;
              break;
            }
          }
          if (_e) break;
          ce = a.value.folders.get(ce.parentId);
        }
      }
      return xe && w.value !== xe && (w.value = xe), _e && $.value !== _e && Ho(_e), j && j !== _e && a.value.folders.has(j) ? zo(a.value.folders.get(j)) : jo(), setTimeout(() => {
        let ce = null;
        A?.id && (ce = document.querySelector(`[data-bookmark-node="${A.id}"]`)), !ce && S && (ce = document.querySelector(`.bookmark-board [href="${S}"]`)), ce && (ce.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" }), ce.classList.remove("launcher-locate-highlight"), ce.offsetWidth, ce.classList.add("launcher-locate-highlight"), setTimeout(() => {
          ce?.classList.remove("launcher-locate-highlight");
        }, 3200));
      }, 140), !0;
    }
    function Hi(_) {
      const S = _;
      Fi(S.detail?.nodeId, S.detail?.url);
    }
    function zi(_) {
      const S = _.detail;
      if (S && Object.hasOwn(S, yt) && a.value.folders.size) {
        const A = S[yt];
        no = Jo(A, "", "small"), D.value = Ui(
          a.value.folders.entries(),
          typeof localStorage > "u" ? void 0 : localStorage,
          void 0,
          A
        );
      }
    }
    return je(() => {
      d(), c.value || ut(d), W = fc(Go), window.addEventListener("logicweaver:locate-bookmark", Hi), window.addEventListener("logicweaver:sync-restored", zi), Ko().then(() => {
        if (d(), so.timestamp && Date.now() - so.timestamp < 4e3) {
          const { nodeId: _, url: S } = so;
          so.timestamp = 0, Fi(_, S);
        }
      });
    }), gt(() => {
      H = !1, ++b, W(), window.removeEventListener("logicweaver:locate-bookmark", Hi), window.removeEventListener("logicweaver:sync-restored", zi), clearTimeout(B), pe.cancel();
    }), (_, S) => (p(), y("div", {
      class: "bookmark-board",
      onPointerdown: S[8] || (S[8] = V(() => {
      }, ["stop"])),
      onContextmenu: S[9] || (S[9] = V(() => {
      }, ["stop"])),
      onWheel: S[10] || (S[10] = V(() => {
      }, ["stop"]))
    }, [
      c.value ? (p(), oe(ft, {
        key: 0,
        to: c.value
      }, [
        n("div", {
          class: "bookmark-board-head",
          onPointerdown: S[1] || (S[1] = V(() => {
          }, ["stop"])),
          onContextmenu: S[2] || (S[2] = V(() => {
          }, ["stop"]))
        }, [
          n("nav", yc, [
            (p(!0), y(Z, null, Le(se.value, (A) => (p(), y("button", {
              key: A.id,
              "data-bookmark-section": A.id,
              type: "button",
              role: "tab",
              class: ie(["launcher-page-tab", { active: $.value === A.id, "drop-target": r(Re) === A.id }]),
              "aria-selected": $.value === A.id,
              "aria-controls": "bookmark-section-panel",
              disabled: f.value,
              title: A.title,
              onClick: (j) => Ho(A.id),
              onContextmenu: V((j) => Vo(A, A.parentId || "", j, !0), ["prevent"])
            }, g(A.title), 43, bc))), 128))
          ]),
          a.value.sources.length > 1 ? (p(), y("div", kc, [
            q(Wn, {
              modelValue: w.value,
              "onUpdate:modelValue": S[0] || (S[0] = (A) => w.value = A),
              options: M.value,
              disabled: f.value || !!I.value,
              size: "xs",
              style: { width: "110px" },
              onChange: sr
            }, null, 8, ["modelValue", "options", "disabled"])
          ])) : P("", !0)
        ], 32)
      ], 8, ["to"])) : P("", !0),
      me.value ? (p(), y("span", _c, g(me.value), 1)) : P("", !0),
      n("div", {
        id: "bookmark-section-panel",
        class: "launcher-page-panel bookmark-board-content",
        role: "tabpanel",
        "data-bookmark-drop": X.value?.id,
        "aria-busy": h.value || f.value,
        onContextmenu: S[4] || (S[4] = (A) => X.value && Pi(X.value.id, A))
      }, [
        h.value && !a.value.sources.length ? (p(), y("div", Cc, [
          n("div", Sc, [
            n("div", Tc, [
              S[11] || (S[11] = n("span", { class: "bookmark-progress-title" }, "正在读取书签…", -1)),
              n("span", Lc, g(R.value) + "%", 1)
            ]),
            n("div", {
              class: "bookmark-progress-track",
              role: "progressbar",
              "aria-valuenow": R.value,
              "aria-valuemin": "0",
              "aria-valuemax": "100",
              "aria-label": `正在读取书签：${x.value.currentFolder || "根目录"}`
            }, [
              n("div", {
                class: "bookmark-progress-fill",
                style: ve({ width: `${R.value}%` })
              }, null, 4)
            ], 8, Ic),
            n("p", {
              class: "bookmark-progress-folder",
              title: x.value.currentFolder
            }, [
              S[12] || (S[12] = Fe(" 正在扫描：", -1)),
              n("span", null, g(x.value.currentFolder || "书签根目录"), 1)
            ], 8, $c),
            n("p", Mc, [
              Fe(" 已读取 " + g(x.value.scannedFolders), 1),
              x.value.totalFolders ? (p(), y(Z, { key: 0 }, [
                Fe(" / " + g(x.value.totalFolders), 1)
              ], 64)) : P("", !0),
              Fe(" 个文件夹 · " + g(x.value.scannedBookmarks) + " 个书签 ", 1)
            ])
          ])
        ])) : (p(), y(Z, { key: 1 }, [
          q(un, {
            items: io.value.slice(0, u.value),
            "folder-id": X.value?.id || "",
            busy: f.value,
            "dragged-id": r(Qe),
            "over-folder": r(Re),
            sizes: D.value,
            onPointerDown: r(pe).start,
            onActivate: Wi,
            onMenu: Bi
          }, null, 8, ["items", "folder-id", "busy", "dragged-id", "over-folder", "sizes", "onPointerDown"]),
          io.value.length > u.value ? (p(), y("button", {
            key: 0,
            class: "bookmark-board-more",
            type: "button",
            onClick: S[3] || (S[3] = (A) => u.value += 60)
          }, "显示更多（剩余 " + g(io.value.length - u.value) + "）", 1)) : P("", !0),
          !h.value && !io.value.length ? (p(), y("p", Ec, g(k.value ? "书签读取失败，请刷新核对" : "暂无书签，右键创建文件夹或拖入网站"), 1)) : P("", !0)
        ], 64))
      ], 40, xc),
      ae.value ? (p(), oe(r(o), {
        key: 2,
        folder: ae.value,
        busy: f.value || !!I.value,
        status: me.value,
        onClose: jo,
        onUp: ar
      }, {
        default: Qt(() => [
          n("div", {
            class: "bookmark-folder-drop-area",
            "data-bookmark-drop": ae.value.id,
            onContextmenu: S[6] || (S[6] = (A) => Pi(ae.value.id, A))
          }, [
            q(un, {
              items: Fo.value.slice(0, C.value),
              "folder-id": ae.value.id,
              busy: f.value,
              "dragged-id": r(Qe),
              "over-folder": r(Re),
              sizes: D.value,
              onPointerDown: r(pe).start,
              onActivate: Wi,
              onMenu: Bi
            }, null, 8, ["items", "folder-id", "busy", "dragged-id", "over-folder", "sizes", "onPointerDown"]),
            Fo.value.length > C.value ? (p(), y("button", {
              key: 0,
              class: "bookmark-board-more",
              type: "button",
              onClick: S[5] || (S[5] = (A) => C.value += 60)
            }, "显示更多")) : P("", !0),
            Fo.value.length ? P("", !0) : (p(), y("p", Wc, "暂无书签，可从首页拖入网站"))
          ], 40, Ac)
        ]),
        _: 1
      }, 8, ["folder", "busy", "status"])) : P("", !0),
      I.value ? (p(), oe(r(i), {
        key: `${I.value.item?.id || I.value.parentId}:${I.value.x}:${I.value.y}`,
        ref_key: "menuRef",
        ref: T,
        target: I.value,
        busy: f.value,
        blocked: h.value || v.value,
        size: D.value[I.value.item?.id || ""] || "small",
        "outer-parent-id": rr.value,
        destinations: nr.value,
        "save-text": dr,
        "create-folder": ur,
        remove: pr,
        move: Ni,
        onClose: S[7] || (S[7] = (A) => I.value = null),
        onToggleSize: lr,
        onRefresh: Ko
      }, null, 8, ["target", "busy", "blocked", "size", "outer-parent-id", "destinations"])) : P("", !0),
      (p(), oe(ft, { to: "body" }, [
        r(it) ? (p(), y("div", {
          key: 0,
          class: "launcher-drag-ghost bookmark-drag-ghost",
          style: ve({ left: r(it).x + "px", top: r(it).y + "px", width: r(it).width + "px", height: r(it).height + "px" }),
          "aria-hidden": "true"
        }, [
          r(it).item.kind === "folder" ? (p(), y("div", {
            key: 0,
            class: ie(["launcher-folder", "size-" + (D.value[r(it).item.id] || "small")])
          }, [
            q(Ao, {
              folder: r(it).item,
              size: D.value[r(it).item.id] || "small"
            }, null, 8, ["folder", "size"])
          ], 2)) : (p(), y("div", Pc, [
            q(Ao, {
              link: r(it).item
            }, null, 8, ["link"])
          ]))
        ], 4)) : P("", !0)
      ]))
    ], 32));
  }
}), Dc = /* @__PURE__ */ De(Bc, [["__scopeId", "data-v-c3e4fee9"]]), Rc = {
  class: "launcher-group launcher-aihot launcher-todoist size-large",
  id: "launcher-todoist"
}, Nc = { class: "card-head aihot-home-head" }, Oc = { class: "title" }, Fc = {
  class: "aihot-home-body",
  id: "aihot-home-body"
}, Hc = {
  key: 0,
  class: "muted small"
}, zc = {
  key: 1,
  class: "notice small"
}, jc = {
  key: 2,
  class: "muted small aihot-home-empty"
}, Vc = {
  key: 3,
  class: "aihot-home-rich-list"
}, Kc = ["href", "title", "onClick"], Uc = { class: "aihot-home-rich-main" }, Gc = { class: "aihot-home-rich-title" }, qc = {
  key: 0,
  class: "aihot-home-rich-summary"
}, Yc = { class: "aihot-home-rich-meta" }, Xc = { class: "aihot-home-rich-meta-left" }, Jc = {
  key: 0,
  class: "aihot-home-rich-tag"
}, Zc = { class: "aihot-home-rich-source" }, Qc = { class: "aihot-home-rich-time" }, ed = 6, td = /* @__PURE__ */ re({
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
    }, o = z([]), i = z(0), s = z(!0), l = z("");
    function c(h) {
      return tt.value === "en" && h.originalTitle ? h.originalTitle : h.title;
    }
    function d(h) {
      const f = h.source?.name || h.sourceName || "AI HOT";
      return tt.value === "en" && f.includes("：") ? f.split("：")[0].trim() : f;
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
    const w = Y(() => tt.value !== "en" ? o.value : [...o.value].sort((h, f) => {
      const k = !!(h.originalTitle && /[a-zA-Z]{3,}/.test(h.originalTitle)), E = !!(f.originalTitle && /[a-zA-Z]{3,}/.test(f.originalTitle));
      return k && !E ? -1 : !k && E ? 1 : 0;
    }));
    function $(h) {
      const f = h.publishedAt || h.published || "";
      if (!f) return tt.value === "en" ? "Latest" : "最新";
      const k = Number(f), E = Number.isFinite(k) && k > 0 ? new Date(k > 1e12 ? k : k * 1e3) : new Date(f);
      if (isNaN(E.getTime())) return String(f).slice(0, 16) || (tt.value === "en" ? "Latest" : "最新");
      const x = (H) => String(H).padStart(2, "0"), R = E.getFullYear(), D = x(E.getMonth() + 1), I = x(E.getDate()), T = x(E.getHours()), b = x(E.getMinutes());
      return `${R}-${D}-${I} ${T}:${b}`;
    }
    const L = [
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
          const x = localStorage.getItem(E);
          if (x) {
            const R = JSON.parse(x);
            if (Array.isArray(R) && R.length) return R;
            if (R && Array.isArray(R.items) && R.items.length) return R.items;
          }
        } catch {
        }
      return [];
    }
    async function C(h = !1) {
      if (!h && o.value.length > 0) return;
      const f = u();
      f.length ? (o.value = f, s.value = !1) : o.value.length || (o.value = [...L], s.value = !1);
      try {
        const k = await Yr.fetchQuickSelectedItems(24, AbortSignal.timeout(5e3));
        if (k.length) {
          o.value = k, i.value = 0, l.value = "";
          try {
            localStorage.setItem("newtab_aihot_items_v2", JSON.stringify(k.slice(0, 30)));
          } catch {
          }
        }
      } catch {
        o.value.length || (o.value = [...L]);
      } finally {
        s.value = !1;
      }
    }
    function v(h, f) {
      if (f.ctrlKey || f.metaKey || f.shiftKey || f.button === 1) return;
      f.preventDefault();
      const k = h.links?.original || h.links?.aihot || h.url || "#";
      Ti.openArticle(
        {
          id: h.id,
          title: c(h),
          summary: h.summary,
          sourceName: d(h),
          published: $(h),
          url: k
        },
        ""
      );
    }
    return je(() => {
      C();
    }), (h, f) => (p(), y("section", Rc, [
      n("header", Nc, [
        f[0] || (f[0] = n("span", { class: "bar cyan" }, null, -1)),
        n("strong", Oc, g(r(m)("aihot.card.title")), 1)
      ]),
      n("div", Fc, [
        s.value && !w.value.length ? (p(), y("p", Hc, g(r(m)("aihot.card.loading")), 1)) : l.value && !w.value.length ? (p(), y("p", zc, g(l.value), 1)) : w.value.length ? (p(), y("div", Vc, [
          (p(!0), y(Z, null, Le(w.value.slice(i.value, i.value + ed), (k, E) => (p(), y("a", {
            key: k.id || k.title,
            class: "aihot-home-rich-card",
            href: k.links?.original || k.links?.aihot || k.url || "#",
            target: "_blank",
            rel: "noreferrer",
            title: `${c(k)}
${k.summary || ""}
${r(m)("aihot.card.viewInReader")}`,
            onClick: (x) => v(k, x)
          }, [
            n("span", {
              class: ie(["aihot-home-rich-rank", { top: i.value + E < 3 }])
            }, g(i.value + E + 1), 3),
            n("div", Uc, [
              n("h3", Gc, g(c(k)), 1),
              k.summary ? (p(), y("p", qc, g(k.summary), 1)) : P("", !0),
              n("div", Yc, [
                n("div", Xc, [
                  a(k) ? (p(), y("span", Jc, g(a(k)), 1)) : P("", !0),
                  n("span", Zc, g(d(k)), 1)
                ]),
                n("time", Qc, g($(k)), 1)
              ])
            ])
          ], 8, Kc))), 128))
        ])) : (p(), y("p", jc, g(r(m)("aihot.card.empty")), 1))
      ])
    ]));
  }
}), od = /* @__PURE__ */ De(td, [["__scopeId", "data-v-81649349"]]), Pe = ue({
  showWeather: !0,
  showSites: !0,
  showHomeNews: !0,
  showHomePlayer: !0,
  showBili: !0,
  showTodo: !0,
  showBookmarkPanel: !0
}), id = ["aria-hidden", "inert"], nd = { class: "launcher-sites-actions" }, rd = ["aria-expanded"], sd = { class: "launcher-media-stack" }, ad = /* @__PURE__ */ re({
  __name: "HomeBookmarksSection",
  setup(e) {
    const t = J(() => import("./BookmarkLauncherDialog-B1FEtKZv.js")), o = z(!1), i = z(!1);
    function s() {
      o.value = !0;
    }
    function l() {
      o.value = !1;
    }
    function c() {
      i.value = !i.value;
    }
    function d() {
      i.value = !1;
    }
    return (a, w) => (p(), y(Z, null, [
      n("section", {
        class: ie(["launcher-group launcher-sites size-large", { "home-module-hidden": !r(Pe).showSites }]),
        "aria-hidden": !r(Pe).showSites,
        inert: !r(Pe).showSites
      }, [
        n("header", {
          class: "launcher-group-head launcher-sites-head",
          onPointerdown: w[0] || (w[0] = V(() => {
          }, ["stop"]))
        }, [
          w[2] || (w[2] = n("div", {
            id: "bookmark-board-header",
            class: "launcher-page-tabs"
          }, null, -1)),
          n("div", nd, [
            n("button", {
              class: ie(["launcher-page-launch", { active: i.value }]),
              type: "button",
              title: "分类启动台：分类管理与添加网站",
              "aria-label": "打开分类启动台",
              "aria-expanded": i.value,
              onClick: c
            }, [...w[1] || (w[1] = [
              Wt('<svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true" data-v-1e85606a><rect x="2" y="2" width="5" height="5" rx="1.2" data-v-1e85606a></rect><rect x="9" y="2" width="5" height="5" rx="1.2" data-v-1e85606a></rect><rect x="2" y="9" width="5" height="5" rx="1.2" data-v-1e85606a></rect><rect x="9" y="9" width="5" height="5" rx="1.2" data-v-1e85606a></rect></svg>', 1)
            ])], 10, rd),
            n("button", {
              class: "launcher-page-help",
              type: "button",
              title: "使用指南：如何创建文件夹与整理书签",
              "aria-label": "使用指南与技巧",
              onClick: s
            }, " ? ")
          ])
        ], 32),
        q(Dc, { "header-target": "#bookmark-board-header" })
      ], 10, id),
      n("div", sd, [
        r(Pe).showHomeNews ? (p(), oe(od, { key: 0 })) : P("", !0)
      ]),
      q(cs, {
        open: o.value,
        onClose: l
      }, null, 8, ["open"]),
      i.value ? (p(), oe(r(t), {
        key: 0,
        open: i.value,
        onClose: d
      }, null, 8, ["open"])) : P("", !0)
    ], 64));
  }
}), er = /* @__PURE__ */ De(ad, [["__scopeId", "data-v-1e85606a"]]), Io = Object.keys(Pe);
let yo = !1, li = 0, Yt, ci;
function pn(e) {
  for (const t of Io)
    Object.prototype.hasOwnProperty.call(e, t) && (Pe[t] = e[t] !== !1);
}
function ld() {
  const e = Pe;
  document.body.classList.toggle("hide-weather", !e.showWeather), document.body.classList.toggle("hide-sites", !e.showSites), document.body.classList.toggle("hide-bili", !e.showBili), document.body.classList.toggle("hide-todo", !e.showTodo), document.body.classList.toggle("hide-bookmarks", !e.showBookmarkPanel), e.showBookmarkPanel || Bo.close();
}
const hn = {
  start() {
    if (yo) return;
    yo = !0;
    const e = ++li;
    ci = ot(() => Io.map((o) => Pe[o]), ld, { immediate: !0, flush: "sync" });
    const t = globalThis.chrome;
    Yt = (o, i) => {
      if (i !== "local") return;
      const s = {};
      for (const l of Io) o[l] && (s[l] = o[l].newValue);
      pn(s);
    }, t?.storage?.onChanged?.addListener(Yt), t?.storage?.local && t.storage.local.get(Io).then((o) => {
      yo && li === e && pn(o || {});
    }).catch((o) => console.warn("[HomePrefs] 读取首页设置失败", o));
  },
  stop() {
    yo = !1, li++, ci?.(), ci = void 0, Yt && globalThis.chrome?.storage?.onChanged?.removeListener(Yt), Yt = void 0;
  }
}, cd = { class: "launcher-inner" }, dd = { class: "launcher-overview" }, ud = ["aria-hidden", "inert", "title"], pd = { class: "card-head" }, hd = { id: "wx-title" }, md = { id: "weather-body" }, fd = { class: "launcher-center" }, gd = {
  class: "hero-clock",
  id: "hero-clock"
}, wd = ["aria-hidden", "inert"], vd = { class: "card-head" }, yd = {
  id: "task-thread-home",
  class: "task-thread-home home-music-body"
}, bd = {
  id: "launcher-groups",
  class: "launcher-groups has-sites has-media"
}, kd = /* @__PURE__ */ re({
  __name: "AppLauncher",
  setup(e) {
    const t = ue({ sitesTransparency: 6, weatherTransparency: 6, newsTransparency: 6, playerTransparency: 6 }), o = Object.keys(t);
    function i(l, c) {
      t[l] = typeof c == "number" && Number.isFinite(c) ? Math.max(0, Math.min(80, c)) : 6;
    }
    function s(l, c) {
      if (c === "local")
        for (const d of o) l[d] && i(d, l[d].newValue);
    }
    return je(() => {
      Mo.initWallpaper(), typeof chrome < "u" && chrome.storage?.local && (chrome.storage.local.get(o).then((l) => {
        for (const c of o) i(c, l[c]);
      }), chrome.storage.onChanged.addListener(s));
    }), gt(() => {
      typeof chrome < "u" && chrome.storage?.onChanged && chrome.storage.onChanged.removeListener(s);
    }), (l, c) => (p(), y("section", {
      id: "launcher",
      class: "launcher",
      "aria-label": "快捷入口",
      style: ve({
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
      n("div", cd, [
        n("div", dd, [
          n("section", {
            class: ie(["launcher-widget launcher-weather", { "home-module-hidden": !r(Pe).showWeather }]),
            "aria-hidden": !r(Pe).showWeather,
            inert: !r(Pe).showWeather,
            "data-home-module": "weather",
            title: r(m)("weather.widgetSwitchTip")
          }, [
            n("header", pd, [
              c[1] || (c[1] = n("span", {
                class: "bar",
                style: { background: "linear-gradient(180deg,#38bdf8,#818cf8)" }
              }, null, -1)),
              n("h2", hd, g(r(m)("weather.widgetTitle")), 1)
            ]),
            n("div", md, [
              r(Pe).showWeather ? (p(), oe(Gn, { key: 0 })) : P("", !0)
            ])
          ], 10, ud),
          n("div", fd, [
            n("div", gd, [
              q(Il),
              q(qn)
            ]),
            n("form", {
              id: "search",
              class: "search",
              onSubmit: c[0] || (c[0] = V(() => {
              }, ["prevent"]))
            }, [
              q(kn)
            ], 32)
          ]),
          n("section", {
            class: ie(["launcher-widget launcher-task-threads launcher-music-card", { "home-module-hidden": !r(Pe).showHomePlayer }]),
            "aria-hidden": !r(Pe).showHomePlayer,
            inert: !r(Pe).showHomePlayer,
            "data-home-module": "taskThreads"
          }, [
            n("header", vd, [
              c[2] || (c[2] = n("span", { class: "bar music-purple" }, null, -1)),
              n("h2", null, g(r(m)("home.music.player")), 1)
            ]),
            n("div", yd, [
              r(Pe).showHomePlayer ? (p(), oe(Yn, { key: 0 })) : P("", !0)
            ])
          ], 10, wd)
        ]),
        n("div", bd, [
          q(er)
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
}), Ot = ue(/* @__PURE__ */ new Set()), bt = ue({}), He = ue({});
function di(e) {
  const t = ze(e);
  if (!t?.lifecycle.canUnmount || t.lifecycle.canUnmount()) return { ok: !0 };
  const o = t.lifecycle.unmountBlockedMessage || "模块操作尚未结束，不能退出或重载。";
  return de.show({ appName: t.title, title: "操作进行中", message: o, showActions: !1 }), { ok: !1, error: o };
}
const Te = {
  // 检查应用是否处于运行显示状态（驱动 Dock 上的小圆点：关闭即熄灭，不保留 macOS 风格后台悬浮绿点）
  isRunning(e) {
    return this.isVisible(e);
  },
  // 检查应用当前是否在屏幕上可见（窗口是否打开）
  isVisible(e) {
    const t = ze(e);
    return t ? t.lifecycle.isVisible() : Or(e);
  },
  // 标记应用启动
  markRunning(e) {
    Ot.add(e), (e in He || ze(e)) && (He[e] = !0);
  },
  // 获取组件当前的 render key
  getRenderKey(e) {
    return bt[e] || 0;
  },
  // 打开 / 显示应用窗口
  openApp(e) {
    const t = ze(e);
    if (t) {
      Ee.open(e), t.lifecycle.isVisible() && this.markRunning(e);
      return;
    }
    this.markRunning(e), Ee.open(e);
  },
  // 隐藏/关闭窗口：立即退出可见运行态并熄灭 Dock 指示绿点
  hideApp(e) {
    if (Ot.delete(e), ze(e)) {
      Ee.close(e);
      return;
    }
    Ee.close(e);
  },
  // 真正的关闭（Quit / 彻底从内存与 DOM 中卸载销毁，熄灭小圆点）
  async quitApp(e) {
    if (ze(e)) {
      const s = di(e);
      if (!s.ok) return s;
      const l = ze(e)?.lifecycle.beforeQuit;
      if (l) {
        const a = wt(e);
        try {
          await l();
        } catch {
          const $ = "后台停止未确认，窗口保留；未自动重试，请检查后台状态。";
          return de.show({ appName: ze(e).title, title: "未退出", message: $, showActions: !1 }), { ok: !1, error: $ };
        }
        if (wt(e) !== a) return { ok: !1, error: "窗口已有后续操作，未卸载。" };
        const w = di(e);
        if (!w.ok) return w;
      }
      const c = Ee.close(e), d = wt(e);
      return Ot.delete(e), He[e] = !1, dt.removeActiveTool(e), await c, await ut(), wt(e) === d ? { ok: !0 } : { ok: !1, error: "模块已有后续操作，退出状态已变化。" };
    }
    this.hideApp(e), Ot.delete(e), dt.removeActiveTool(e), e in He && (He[e] = !1);
    const t = Nr;
    t.activeId === e && (t.activeId = "");
    const o = t.openOrder.indexOf(e);
    o >= 0 && t.openOrder.splice(o, 1);
    const i = t.activeTools.indexOf(e);
    i >= 0 && t.activeTools.splice(i, 1), Ee.render();
  },
  // 重新加载（Reload / 单应用热重启，重新初始化组件）
  async reloadApp(e) {
    const t = ze(e);
    if (t) {
      if (t.lifecycle.canOpen && !t.lifecycle.canOpen()) return { ok: !1, error: "模块当前不能打开，未重载窗口。" };
      const o = di(e);
      if (!o.ok) return o;
      const i = Ee.close(e), s = wt(e);
      return await i, wt(e) !== s ? { ok: !1, error: "模块已有后续操作，重载已取消。" } : (He[e] = !1, await ut(), wt(e) !== s ? { ok: !1, error: "模块已有后续操作，未重新打开。" } : (bt[e] = (bt[e] || 0) + 1, Ee.open(e), t.lifecycle.isVisible() ? (this.markRunning(e), { ok: !0 }) : { ok: !1, error: "模块当前不能打开，未重新显示窗口。" }));
    }
    this.hideApp(e), e in He ? (He[e] = !1, await ut(), bt[e] = (bt[e] || 0) + 1, He[e] = !0) : bt[e] = (bt[e] || 0) + 1, await ut(), this.openApp(e);
  }
}, bo = /* @__PURE__ */ re({
  __name: "DockCardModuleHost",
  props: {
    id: {}
  },
  setup(e) {
    const o = ze(e.id);
    if (!o || o.presentation !== "card") throw new Error("Unknown registered workspace card");
    const i = o;
    i.mountPolicy === "workspace-ready" && Te.markRunning(i.id), ot(i.lifecycle.isVisible, (w) => {
      w && Te.markRunning(i.id);
    }, { immediate: !0, flush: "sync" });
    const s = Y(() => !!He[i.id]);
    function l() {
      try {
        i.lifecycle.hide();
      } catch {
      }
      (pt.activeId === i.id || pt.activeId === i.rootId) && (pt.activeId = null), Te.hideApp(i.id), Sn(pt.activeId);
    }
    function c() {
      Te.reloadApp(i.id);
    }
    function d() {
      typeof window < "u" && window.location.reload();
    }
    const a = J({
      loader: i.loadView,
      onError(w, $, L, u) {
        u <= 2 ? $() : L();
      },
      errorComponent: re({
        setup: () => () => i.lifecycle.isVisible() ? We("section", { class: "card wide card-fullscreen", role: "alert" }, [
          We("h2", i.title),
          We("p", "工作区切片加载受阻（可能因插件重载或切片更新）。可点击「重新加载模块」，或返回首页。"),
          We("div", { style: "display: flex; gap: 10px; margin-top: 14px;" }, [
            We("button", {
              type: "button",
              style: "padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--primary, #3b82f6); color: #fff; cursor: pointer; font-size: 12px; font-weight: 500;",
              onClick: d
            }, "⟳ 刷新标签页 (加载最新版)"),
            We("button", {
              type: "button",
              style: "padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
              onClick: c
            }, "↻ 重新加载模块"),
            We("button", {
              type: "button",
              style: "padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
              onClick: l
            }, "返回首页")
          ])
        ]) : null
      })
    });
    return zt(() => {
      l(), Ot.delete(i.id), delete He[i.id];
    }), (w, $) => s.value ? (p(), oe(Cn(r(a)), {
      key: r(Te).getRenderKey(r(i).id)
    })) : P("", !0);
  }
}), _d = { class: "logicweaver-workspaces-layer" }, xd = {
  key: 0,
  id: "daily-section",
  class: "wrap"
}, Cd = { id: "vue-bili-favorites-root" }, Sd = { id: "vue-aihot-root" }, Td = ["hidden"], Ld = /* @__PURE__ */ re({
  __name: "AppWorkspaces",
  setup(e) {
    const t = z(!!pt.activeId);
    return je(() => {
      t.value || (typeof window < "u" && "requestIdleCallback" in window ? window.requestIdleCallback(() => {
        t.value = !0;
      }, { timeout: 80 }) : setTimeout(() => {
        t.value = !0;
      }, 40));
    }), (o, i) => (p(), y("div", _d, [
      t.value ? (p(), y("main", xd, [
        n("div", Cd, [
          q(bo, { id: "daily-bilibili" })
        ]),
        n("div", Sd, [
          q(bo, { id: "daily-aihot" })
        ]),
        n("div", {
          id: "vue-multica-root",
          hidden: r(pt).activeId !== "multica"
        }, [
          q(bo, { id: "multica" })
        ], 8, Td),
        q(bo, { id: "card-github" })
      ])) : P("", !0)
    ]));
  }
}), Id = /* @__PURE__ */ De(Ld, [["__scopeId", "data-v-f8298092"]]), $d = ["aria-label"], Md = { class: "dock-menu-head" }, Ed = { class: "dock-menu-title" }, Ad = ["src", "alt"], Wd = {
  key: 1,
  class: "dock-menu-emoji"
}, Pd = { class: "dock-menu-text" }, Bd = { class: "dock-menu-text" }, Dd = { class: "dock-menu-text" }, Rd = /* @__PURE__ */ re({
  __name: "DockContextMenu",
  props: {
    target: {}
  },
  emits: ["close", "action"],
  setup(e, { emit: t }) {
    const o = e, i = t, s = Y(() => !o.target || o.target.type !== "tool" ? !1 : Te.isRunning(o.target.id)), l = Y(() => !o.target || o.target.type !== "tool" ? !1 : Te.isVisible(o.target.id)), { menuRef: c, style: d } = ds({
      visible: () => !!o.target,
      anchor: () => o.target || { x: 0, y: 0 },
      placement: Pt.position === "top" ? "below" : "above",
      align: "center",
      gap: 12,
      dismiss: () => i("close")
    });
    function a() {
      o.target && (Te.openApp(o.target.id), i("close"));
    }
    function w() {
      o.target && (Te.hideApp(o.target.id), i("close"));
    }
    async function $() {
      o.target && (await Te.reloadApp(o.target.id), i("close"));
    }
    async function L() {
      if (!o.target) return;
      const v = o.target;
      if ((await Te.quitApp(v.id))?.ok === !1) {
        i("close");
        return;
      }
      de.show({
        appName: v.title,
        title: m("dock.quitDone"),
        subtitle: m("dock.quitSubtitle"),
        icon: v.icon || "assets/logo.png",
        duration: 2800
      }), i("close");
    }
    async function u() {
      if (!o.target) return;
      const v = o.target, h = xt.uninstall(v.id);
      i("close"), await h || de.show({
        appName: v.title,
        title: "入口停用未确认",
        subtitle: xt.state.errorMessage || "请打开模块管理核对当前启用状态",
        icon: v.icon || "assets/logo.png",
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
    return (v, h) => (p(), oe(ft, { to: "body" }, [
      e.target ? (p(), y("div", {
        key: 0,
        ref_key: "menuRef",
        ref: c,
        role: "group",
        "aria-label": `${e.target.title}操作`,
        class: "dock-context-menu",
        style: ve(r(d)),
        onClick: h[1] || (h[1] = V(() => {
        }, ["stop"])),
        onContextmenu: h[2] || (h[2] = V(() => {
        }, ["prevent"]))
      }, [
        n("div", Md, [
          n("div", Ed, [
            e.target.icon ? (p(), y("img", {
              key: 0,
              class: "dock-menu-icon",
              src: e.target.icon,
              alt: e.target.title
            }, null, 8, Ad)) : e.target.emoji ? (p(), y("span", Wd, g(e.target.emoji), 1)) : P("", !0),
            n("strong", null, g(e.target.title), 1)
          ]),
          e.target.type === "tool" ? (p(), y("span", {
            key: 0,
            class: ie(["dock-status-tag", { "is-running": s.value }])
          }, [
            h[3] || (h[3] = n("span", { class: "dock-status-dot" }, null, -1)),
            Fe(" " + g(s.value ? r(m)("dock.menu.running") : r(m)("dock.menu.notStarted")), 1)
          ], 2)) : P("", !0)
        ]),
        h[12] || (h[12] = n("div", { class: "dock-menu-divider" }, null, -1)),
        e.target.type === "tool" ? (p(), y(Z, { key: 0 }, [
          l.value ? (p(), y("button", {
            key: 1,
            type: "button",
            class: "dock-menu-item",
            onClick: w
          }, [
            h[5] || (h[5] = n("span", { class: "dock-menu-symbol" }, "−", -1)),
            n("span", null, g(r(m)("dock.menu.hideWindow")), 1)
          ])) : (p(), y("button", {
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
            onClick: $
          }, [
            h[6] || (h[6] = n("span", { class: "dock-menu-symbol" }, "⟲", -1)),
            n("div", Pd, [
              n("span", null, g(r(m)("dock.menu.reloadApp")), 1),
              n("small", null, g(r(m)("dock.menu.reloadSub")), 1)
            ])
          ]),
          h[9] || (h[9] = n("div", { class: "dock-menu-divider" }, null, -1)),
          n("button", {
            type: "button",
            class: "dock-menu-item",
            onClick: u
          }, [
            h[7] || (h[7] = n("span", { class: "dock-menu-symbol" }, "📌", -1)),
            n("div", Bd, [
              n("span", null, g(r(m)("dock.menu.removeFromDock")), 1),
              n("small", null, g(r(m)("dock.menu.removeSub")), 1)
            ])
          ]),
          n("button", {
            type: "button",
            class: "dock-menu-item item-danger",
            onClick: L
          }, [
            h[8] || (h[8] = n("span", { class: "dock-menu-symbol" }, "✕", -1)),
            n("div", Dd, [
              n("span", null, g(r(m)("dock.menu.quitApp")), 1),
              n("small", null, g(r(m)("dock.menu.quitSub")), 1)
            ])
          ])
        ], 64)) : e.target.type === "card" ? (p(), y("button", {
          key: 1,
          type: "button",
          class: "dock-menu-item",
          onClick: C
        }, [
          h[10] || (h[10] = n("span", { class: "dock-menu-symbol" }, "↗", -1)),
          n("span", null, g(r(m)("dock.menu.openOfficial")), 1)
        ])) : (p(), y("button", {
          key: 2,
          type: "button",
          class: "dock-menu-item",
          onClick: h[0] || (h[0] = (f) => i("close"))
        }, [...h[11] || (h[11] = [
          n("span", { class: "dock-menu-symbol" }, "🏠", -1),
          n("span", null, "返回常用主页", -1)
        ])]))
      ], 44, $d)) : P("", !0)
    ]));
  }
}), Nd = /* @__PURE__ */ De(Rd, [["__scopeId", "data-v-1db4d5bf"]]), Od = { class: "mac-dock-shelf" }, Fd = ["data-dock-target", "title", "onPointerdown", "onClick", "onContextmenu"], Hd = ["src", "alt"], zd = {
  key: 0,
  class: "mac-dock-dot",
  "aria-hidden": "true"
}, jd = ["title"], Vd = ["alt"], Kd = ["data-dock-tool", "title", "onPointerdown", "onClick", "onContextmenu"], Ud = ["src", "alt"], Gd = {
  key: 1,
  class: "mac-dock-emoji",
  "aria-hidden": "true"
}, qd = {
  key: 2,
  class: "mac-dock-dot",
  "aria-hidden": "true"
}, Yd = {
  key: 3,
  class: "mac-dock-badge"
}, Xd = ["title"], Jd = ["src"], Zd = {
  key: 1,
  class: "mac-dock-emoji"
}, Qd = /* @__PURE__ */ re({
  __name: "MacDock",
  setup(e) {
    const t = Y(() => Pt), o = z(null), i = Y(() => Object.fromEntries(Pt.tools.map((B) => {
      const W = ze(B.id)?.badgeCount?.() || 0;
      return [B.id, Number.isFinite(W) ? Math.max(0, Math.floor(W)) : 0];
    })));
    function s(B) {
      B.stopPropagation(), o.value = null, L(B.currentTarget), xt.state.isOpen ? xt.close() : xt.open();
    }
    function l(B, W) {
      W.stopPropagation(), o.value = null, L(W.currentTarget), dt.triggerItem("target", B);
    }
    function c(B, W) {
      const N = W.currentTarget.getBoundingClientRect(), se = Pt.position, X = se === "left" || se === "right";
      o.value = {
        type: "card",
        id: B.id,
        title: B.title,
        icon: B.icon,
        x: X ? se === "left" ? N.right + 8 : N.left - 8 : N.left + N.width / 2,
        y: X ? N.top + N.height / 2 : se === "top" ? N.bottom + 8 : N.top
      };
    }
    function d(B) {
      B.stopPropagation(), o.value = null, L(B.currentTarget), dt.triggerItem("home", "home-launcher");
    }
    function a(B, W) {
      W.stopPropagation(), o.value = null, L(W.currentTarget), ze(B) || Te.markRunning(B), dt.triggerItem("tool", B);
    }
    function w(B, W) {
      const N = W.currentTarget.getBoundingClientRect(), se = Pt.position, X = se === "left" || se === "right";
      o.value = {
        type: "tool",
        id: B.id,
        title: B.title,
        icon: B.icon,
        emoji: B.emoji,
        x: X ? se === "left" ? N.right + 8 : N.left - 8 : N.left + N.width / 2,
        y: X ? N.top + N.height / 2 : se === "top" ? N.bottom + 8 : N.top
      };
    }
    const $ = /* @__PURE__ */ new Map();
    function L(B) {
      if (!B || ($.get(B)?.cancel(), window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
      const W = B.animate([
        { translate: "0 0", offset: 0 },
        { translate: "0 -8px", offset: 0.35 },
        { translate: "0 0", offset: 0.65 },
        { translate: "0 -2px", offset: 0.85 },
        { translate: "0 0", offset: 1 }
      ], { duration: 350, easing: "ease" });
      $.set(B, W);
      const M = () => {
        $.get(B) === W && $.delete(B);
      };
      W.onfinish = M, W.oncancel = M;
    }
    const u = z(null), C = ue({
      visible: !1,
      x: 0,
      y: 0,
      width: 40,
      height: 40,
      item: null,
      type: "tool"
    }), v = z(null), h = z(null), f = Y(() => v.value || t.value.cards), k = Y(() => h.value || t.value.tools);
    let E = "", x = 0, R = !1, D = 0;
    function I(B, W, M) {
      if (M.button !== 0 || M.target.closest(".mac-dock-market-btn")) return;
      const X = M.currentTarget.getBoundingClientRect();
      R = !1, u.value = {
        type: B,
        id: W.id,
        item: W,
        startX: M.clientX,
        startY: M.clientY,
        initialLeft: X.left,
        initialTop: X.top,
        width: X.width,
        height: X.height
      }, window.addEventListener("pointermove", T), window.addEventListener("pointerup", b), window.addEventListener("pointercancel", b);
    }
    function T(B) {
      if (!u.value) return;
      const W = B.clientX - u.value.startX, M = B.clientY - u.value.startY, N = Math.hypot(W, M);
      if (!R && N > 5 && (R = !0, C.visible = !0, C.item = u.value.item, C.type = u.value.type, C.width = u.value.width, C.height = u.value.height, u.value.type === "card" ? v.value = [...t.value.cards] : h.value = [...t.value.tools]), !R) return;
      C.x = B.clientX - C.width / 2, C.y = B.clientY - C.height / 2;
      const X = document.elementsFromPoint(B.clientX, B.clientY).find(
        ($e) => $e.classList.contains("mac-dock-item") && !$e.classList.contains("mac-dock-market-btn")
      );
      if (!X) return;
      const ae = X.getAttribute("data-dock-target"), me = X.getAttribute("data-dock-tool"), Oe = u.value.type, Ie = u.value.id, le = Date.now();
      if (Oe === "card" && ae && ae !== Ie && ae !== "home-launcher") {
        const $e = X.getBoundingClientRect(), jt = $e.left + $e.width / 2;
        if (Math.abs(B.clientX - jt) > $e.width * 0.55 || ae === E && le - x < 180) return;
        const Ae = [...v.value || t.value.cards], pe = Ae.findIndex((Re) => Re.id === Ie), Qe = Ae.findIndex((Re) => Re.id === ae);
        if (pe >= 0 && Qe >= 0 && pe !== Qe) {
          const Re = Ae.splice(pe, 1)[0];
          Ae.splice(Qe, 0, Re), v.value = Ae, E = ae, x = le;
        }
      } else if (Oe === "tool" && me && me !== Ie) {
        const $e = X.getBoundingClientRect(), jt = $e.left + $e.width / 2;
        if (Math.abs(B.clientX - jt) > $e.width * 0.55 || me === E && le - x < 180) return;
        const Ae = [...h.value || t.value.tools], pe = Ae.findIndex((Re) => Re.id === Ie), Qe = Ae.findIndex((Re) => Re.id === me);
        if (pe >= 0 && Qe >= 0 && pe !== Qe) {
          const Re = Ae.splice(pe, 1)[0];
          Ae.splice(Qe, 0, Re), h.value = Ae, E = me, x = le;
        }
      }
    }
    function b() {
      window.removeEventListener("pointermove", T), window.removeEventListener("pointerup", b), window.removeEventListener("pointercancel", b), R && u.value && (D = Date.now() + 250, u.value.type === "card" && v.value ? dt.reorderCards(v.value.map((B) => B.id)) : u.value.type === "tool" && h.value && dt.reorderTools(h.value.map((B) => B.id))), C.visible = !1, C.item = null, v.value = null, h.value = null, u.value = null, R = !1, E = "";
    }
    function H(B, W) {
      Date.now() < D || l(B, W);
    }
    function be(B, W) {
      Date.now() < D || a(B, W);
    }
    return zt(() => {
      for (const B of $.values()) B.cancel();
      $.clear(), window.removeEventListener("pointermove", T), window.removeEventListener("pointerup", b), window.removeEventListener("pointercancel", b);
    }), (B, W) => (p(), y(Z, null, [
      n("div", Od, [
        q($o, {
          tag: "div",
          class: "mac-dock-group mac-dock-cards-group",
          name: "dock-item-motion"
        }, {
          default: Qt(() => [
            (p(!0), y(Z, null, Le(f.value, (M) => (p(), y("button", {
              key: M.id,
              class: ie(["mac-dock-item", {
                "is-active": t.value.activeTargetId === M.id,
                "is-drag-origin": u.value && u.value.id === M.id
              }]),
              type: "button",
              "data-dock-target": M.id,
              title: M.title,
              onPointerdown: (N) => I("card", M, N),
              onClick: V((N) => H(M.id, N), ["stop"]),
              onContextmenu: V((N) => c(M, N), ["prevent"])
            }, [
              n("img", {
                class: "mac-dock-icon",
                src: M.icon,
                alt: M.title
              }, null, 8, Hd),
              t.value.activeTargetId === M.id ? (p(), y("span", zd)) : P("", !0)
            ], 42, Fd))), 128))
          ]),
          _: 1
        }),
        W[6] || (W[6] = n("div", {
          class: "mac-dock-divider",
          "aria-hidden": "true"
        }, null, -1)),
        n("button", {
          class: "mac-dock-item",
          type: "button",
          "data-dock-target": "home-launcher",
          title: r(m)("dock.home"),
          onClick: W[0] || (W[0] = V((M) => d(M), ["stop"]))
        }, [
          n("img", {
            class: "mac-dock-icon",
            src: "assets/nav-home.svg",
            alt: r(m)("dock.home")
          }, null, 8, Vd)
        ], 8, jd),
        W[7] || (W[7] = n("div", {
          class: "mac-dock-divider mac-dock-divider-dark",
          "aria-hidden": "true"
        }, null, -1)),
        q($o, {
          tag: "div",
          class: "mac-dock-group mac-dock-tools-group",
          name: "dock-item-motion"
        }, {
          default: Qt(() => [
            (p(!0), y(Z, null, Le(k.value, (M) => (p(), y("button", {
              key: M.id,
              class: ie(["mac-dock-item", {
                "is-active": r(Te).isRunning(M.id),
                "is-drag-origin": u.value && u.value.id === M.id
              }]),
              type: "button",
              "data-dock-tool": M.id,
              title: M.title,
              onPointerdown: (N) => I("tool", M, N),
              onClick: V((N) => be(M.id, N), ["stop"]),
              onContextmenu: V((N) => w(M, N), ["prevent"])
            }, [
              M.icon ? (p(), y("img", {
                key: 0,
                class: "mac-dock-icon",
                src: M.icon,
                alt: M.title
              }, null, 8, Ud)) : M.emoji ? (p(), y("span", Gd, g(M.emoji), 1)) : P("", !0),
              r(Te).isRunning(M.id) ? (p(), y("span", qd)) : P("", !0),
              i.value[M.id] > 0 ? (p(), y("span", Yd, g(i.value[M.id] > 99 ? "99+" : i.value[M.id]), 1)) : P("", !0)
            ], 42, Kd))), 128))
          ]),
          _: 1
        }),
        n("button", {
          class: "mac-dock-item",
          type: "button",
          title: "设置",
          "aria-label": "设置",
          onClick: W[1] || (W[1] = V((M) => r(Lt).toggle(), ["stop"]))
        }, [...W[4] || (W[4] = [
          n("span", {
            class: "mac-dock-emoji",
            "aria-hidden": "true"
          }, "⚙️", -1)
        ])]),
        n("button", {
          class: ie(["mac-dock-item mac-dock-market-btn", { "is-active": r(xt).state.isOpen }]),
          type: "button",
          title: r(m)("dock.market"),
          onClick: W[2] || (W[2] = V((M) => s(M), ["stop"]))
        }, [...W[5] || (W[5] = [
          n("span", {
            class: "mac-dock-market-icon",
            "aria-hidden": "true"
          }, "🧩", -1)
        ])], 10, Xd)
      ]),
      (p(), oe(ft, { to: "body" }, [
        C.visible && C.item ? (p(), y("div", {
          key: 0,
          class: "mac-dock-drag-ghost",
          style: ve({
            width: C.width + "px",
            height: C.height + "px",
            transform: "translate3d(" + C.x + "px," + C.y + "px, 0)"
          }),
          "aria-hidden": "true"
        }, [
          C.item.icon ? (p(), y("img", {
            key: 0,
            class: "mac-dock-icon",
            src: C.item.icon,
            alt: ""
          }, null, 8, Jd)) : C.item.emoji ? (p(), y("span", Zd, g(C.item.emoji), 1)) : P("", !0)
        ], 4)) : P("", !0)
      ])),
      q(Nd, {
        target: o.value,
        onClose: W[3] || (W[3] = (M) => o.value = null)
      }, null, 8, ["target"])
    ], 64));
  }
}), tr = /* @__PURE__ */ De(Qd, [["__scopeId", "data-v-556caabc"]]), eu = {
  id: "win-toast-container",
  class: "win-toast-container",
  "aria-live": "polite",
  "aria-relevant": "additions"
}, tu = ["data-toast-fingerprint", "onMouseenter", "onMouseleave"], ou = { class: "win-toast-head" }, iu = ["src"], nu = { class: "win-toast-app" }, ru = { class: "win-toast-time" }, su = ["title", "aria-label", "onClick"], au = ["onClick"], lu = { class: "win-toast-title" }, cu = {
  key: 0,
  class: "win-toast-subtitle"
}, du = {
  key: 1,
  class: "win-toast-snippet"
}, uu = {
  key: 0,
  class: "win-toast-actions"
}, pu = ["onClick"], hu = ["onClick"], mu = /* @__PURE__ */ re({
  __name: "NotificationHost",
  setup(e) {
    const t = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), s = z({}), l = z({});
    let c = null;
    function d(v) {
      const h = t.get(v);
      h !== void 0 && clearTimeout(h), t.delete(v);
    }
    function a(v, h = v.duration) {
      d(v.id), i.set(v.id, h), o.set(v.id, Date.now()), l.value[v.id] = !1, s.value[v.id] = Math.max(0, Math.min(100, h / v.duration * 100)), ut(() => requestAnimationFrame(() => {
        s.value[v.id] = 0;
      })), t.set(v.id, window.setTimeout(() => {
        t.delete(v.id), de.close(v.id);
      }, h));
    }
    function w(v) {
      d(v.id);
      const h = Date.now() - (o.get(v.id) || Date.now()), f = Math.max(0, (i.get(v.id) ?? v.duration) - h);
      i.set(v.id, f), l.value[v.id] = !0, s.value[v.id] = Math.max(0, Math.min(100, f / v.duration * 100));
    }
    function $(v) {
      a(v, Math.max(1500, i.get(v.id) ?? v.duration));
    }
    function L(v) {
      d(v.id), de.close(v.id);
    }
    function u(v) {
      if (eo.markRead(v.historyId || v.id), L(v), !v.onClick) {
        v.target && eo.openTarget(v.target);
        return;
      }
      try {
        Promise.resolve(v.onClick()).catch((h) => console.warn("Notification action failed", h));
      } catch (h) {
        console.warn("Notification action failed", h);
      }
    }
    function C(v) {
      const h = Math.max(500, i.get(v.id) ?? v.duration);
      return {
        width: `${s.value[v.id] ?? 100}%`,
        transition: l.value[v.id] ? "none" : `width ${h}ms linear`
      };
    }
    return je(() => {
      c = new MutationObserver(() => {
        const h = new Set(ao.map((f) => f.id));
        for (const f of ao)
          !f.closing && !t.has(f.id) && !i.has(f.id) && a(f);
        for (const f of i.keys())
          h.has(f) || (d(f), i.delete(f), o.delete(f), delete s.value[f], delete l.value[f]);
      });
      const v = document.getElementById("win-toast-container");
      v && c.observe(v, { childList: !0 });
      for (const h of ao) a(h);
    }), zt(() => {
      c?.disconnect(), c = null;
      for (const v of t.values()) clearTimeout(v);
      t.clear();
    }), (v, h) => (p(), oe(ft, { to: "body" }, [
      n("div", eu, [
        q($o, { name: "win-toast" }, {
          default: Qt(() => [
            (p(!0), y(Z, null, Le(r(ao), (f) => (p(), y("article", {
              key: f.id,
              class: ie(["win-toast-card", [f.appType, { closing: f.closing }]]),
              "data-toast-fingerprint": f.fingerprint,
              onMouseenter: (k) => w(f),
              onMouseleave: (k) => $(f)
            }, [
              n("header", ou, [
                n("img", {
                  src: f.icon,
                  class: "win-toast-icon",
                  alt: ""
                }, null, 8, iu),
                n("span", nu, g(f.appName), 1),
                n("span", ru, g(r(m)("notifications.justNow")), 1),
                n("button", {
                  type: "button",
                  class: "win-toast-close",
                  title: r(m)("common.close"),
                  "aria-label": r(m)("common.close"),
                  onClick: (k) => L(f)
                }, "✕", 8, su)
              ]),
              n("button", {
                type: "button",
                class: "win-toast-body win-toast-body-button",
                onClick: (k) => u(f)
              }, [
                n("span", lu, g(f.title), 1),
                f.subtitle ? (p(), y("span", cu, g(f.subtitle), 1)) : P("", !0),
                f.message ? (p(), y("span", du, g(f.message), 1)) : P("", !0)
              ], 8, au),
              f.showActions && f.actionLabel ? (p(), y("footer", uu, [
                n("button", {
                  type: "button",
                  class: "win-toast-btn primary",
                  onClick: (k) => u(f)
                }, g(f.actionLabel), 9, pu),
                n("button", {
                  type: "button",
                  class: "win-toast-btn",
                  onClick: (k) => L(f)
                }, g(r(m)("common.close")), 9, hu)
              ])) : P("", !0),
              n("div", {
                class: "win-toast-progress",
                style: ve(C(f))
              }, null, 4)
            ], 42, tu))), 128))
          ]),
          _: 1
        })
      ])
    ]));
  }
}), or = /* @__PURE__ */ De(mu, [["__scopeId", "data-v-d1eb92c2"]]), fu = ["id"], gu = /* @__PURE__ */ re({
  __name: "DockModuleHost",
  setup(e) {
    const t = $n().filter((o) => o.presentation !== "card").map((o) => {
      ot(o.lifecycle.isVisible, (s) => {
        s && Te.markRunning(o.id);
      }, { immediate: !0, flush: "sync" });
      const i = re({
        setup: () => () => We("section", { class: "dock-module-load-error", role: "alert" }, [
          We("div", { style: "display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;" }, [
            We("strong", { style: "font-size: 13px; color: var(--heading);" }, `${o.title} 加载受阻`),
            We("span", { style: "font-size: 11px; padding: 2px 6px; border-radius: 4px; background: var(--surface); color: var(--muted); border: 1px solid var(--border);" }, "代码可能已更新")
          ]),
          We("p", { style: "font-size: 12px; line-height: 1.5; color: var(--muted); margin: 0 0 12px 0;" }, "模块分块代码未就绪。若刚才在终端编写或重新构建了扩展，点击「刷新标签页」即可立即同步最新切片。"),
          We("div", { style: "display: flex; gap: 8px;" }, [
            We("button", {
              type: "button",
              style: "padding: 5px 12px; border-radius: 6px; border: 1px solid var(--border); background: var(--primary, #3b82f6); color: #fff; cursor: pointer; font-size: 12px; font-weight: 500;",
              onClick: () => {
                typeof window < "u" && window.location.reload();
              }
            }, "⟳ 刷新标签页"),
            We("button", {
              type: "button",
              style: "padding: 5px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
              onClick: () => {
                Te.reloadApp(o.id);
              }
            }, "↻ 重试"),
            We("button", {
              type: "button",
              style: "padding: 5px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
              onClick: () => {
                Te.hideApp(o.id);
              }
            }, "隐藏")
          ])
        ])
      });
      return {
        definition: o,
        mounted: Y(() => !!He[o.id]),
        view: J({
          loader: o.loadView,
          onError(s, l, c, d) {
            d <= 2 ? l() : c();
          },
          errorComponent: i
        })
      };
    });
    return zt(() => {
      for (const { definition: o } of t)
        Ee.close(o.id), Ot.delete(o.id), He[o.id] = !1;
    }), (o, i) => (p(!0), y(Z, null, Le(r(t), (s) => Do((p(), y("div", {
      id: s.definition.rootId,
      key: s.definition.id
    }, [
      s.mounted.value ? (p(), oe(Cn(s.view), {
        key: r(Te).getRenderKey(s.definition.id)
      })) : P("", !0)
    ], 8, fu)), [
      [br, s.definition.lifecycle.isVisible()]
    ])), 128));
  }
}), wu = /* @__PURE__ */ De(gu, [["__scopeId", "data-v-fc77be0a"]]);
function mn(e) {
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
function vu(e, t) {
  const o = String(e || "").trim();
  if (o)
    try {
      const i = new URL(o, t);
      return i.protocol !== "http:" && i.protocol !== "https:" ? void 0 : i.href;
    } catch {
      return;
    }
}
function ir(e) {
  return e.replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/&#(\d+);/g, (t, o) => {
    const i = Number(o);
    return Number.isFinite(i) ? String.fromCodePoint(i) : "";
  }).replace(/&#x([0-9a-f]+);/gi, (t, o) => {
    const i = parseInt(o, 16);
    return Number.isFinite(i) ? String.fromCodePoint(i) : "";
  }).replace(/\s+/g, " ").trim();
}
function ko(e, t) {
  const o = /<meta\b[^>]*>/gi;
  let i;
  for (; (i = o.exec(e)) !== null; ) {
    const s = i[0], l = s.match(/\b(?:property|name)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i), c = (l?.[1] ?? l?.[2] ?? l?.[3] ?? "").toLowerCase();
    if (!c || !t.includes(c)) continue;
    const d = s.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i), a = d?.[1] ?? d?.[2] ?? d?.[3];
    if (a && a.trim())
      return ir(a);
  }
}
function yu(e, t) {
  const o = String(e || "").slice(0, 12e4), i = o.match(/<title[^>]*>([\s\S]*?)<\/title>/i), s = ko(o, ["og:title", "twitter:title"]), l = i ? ir(i[1]) : void 0, c = ko(o, ["og:description", "twitter:description", "description"]), d = ko(o, ["og:image", "twitter:image", "twitter:image:src"]), a = ko(o, ["og:site_name", "application-name"]);
  return {
    title: s || l || void 0,
    description: c,
    imageUrl: vu(d, t),
    siteName: a
  };
}
const he = ue({
  isOpen: !1,
  target: null,
  metaLoading: !1,
  meta: null
}), _o = /* @__PURE__ */ new Map();
let ct, kt = 0;
async function fn(e, t = !1, o = !0) {
  if (!e) return;
  if (!t && _o.has(e)) {
    he.meta = _o.get(e), he.metaLoading = !1;
    return;
  }
  ct?.abort();
  const i = new AbortController();
  ct = i;
  const s = ++kt;
  he.metaLoading = !0, he.meta = null;
  const l = await hs(e, { request: o, label: "站点预览" });
  if (s !== kt || i.signal.aborted) {
    ct === i && (ct = void 0), s === kt && (he.metaLoading = !1);
    return;
  }
  if (!l) {
    ct = void 0, he.metaLoading = !1, he.meta = {
      fetchedAt: Date.now(),
      error: "未授予该站点预览/元信息读取权限；可切换“站点名片”或点击刷新重试授权。"
    };
    return;
  }
  const c = setTimeout(() => i.abort(), 8e3);
  try {
    const d = await fetch(e, {
      method: "GET",
      signal: i.signal,
      credentials: "omit",
      redirect: "follow"
    });
    if (s !== kt || i.signal.aborted) return;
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
    const w = await d.text();
    if (s !== kt || i.signal.aborted) return;
    const L = { ...yu(w, d.url || e), fetchedAt: Date.now() };
    _o.set(e, L), he.meta = L;
  } catch (d) {
    if (s !== kt || i.signal.aborted) return;
    he.meta = {
      fetchedAt: Date.now(),
      error: d?.message || "未能读取站点元信息"
    };
  } finally {
    clearTimeout(c), ct === i && (ct = void 0), s === kt && (he.metaLoading = !1);
  }
}
const Tm = {
  open(e) {
    const t = mn(e.url);
    he.target = {
      ...e,
      url: t || e.url
    }, he.isOpen = !0, t ? fn(t) : (he.metaLoading = !1, he.meta = { fetchedAt: Date.now(), error: "仅支持预览 HTTP/HTTPS 网址" });
  },
  refreshMeta() {
    const e = mn(he.target?.url || "");
    e && fn(e, !0, !0);
  },
  updateNote(e) {
    he.target && (he.target = { ...he.target, note: e });
  },
  close() {
    ct?.abort(), ct = void 0, he.isOpen = !1, he.metaLoading = !1;
  }
}, bu = ["onKeydown"], ku = { class: "fo-up-preview-head" }, _u = ["src"], xu = { class: "fo-up-preview-meta" }, Cu = { class: "fo-up-preview-name-row" }, Su = ["href"], Tu = ["disabled"], Lu = { class: "fo-up-preview-sign" }, Iu = { class: "fo-up-preview-videos" }, $u = {
  key: 0,
  class: "fo-up-preview-loading"
}, Mu = {
  key: 1,
  class: "fo-up-preview-empty"
}, Eu = {
  key: 2,
  class: "fo-up-preview-empty"
}, Au = ["href", "title", "onClick"], Wu = ["src"], Pu = {
  key: 0,
  class: "fo-bili-duration"
}, Bu = { class: "fo-up-preview-video-info" }, Du = ["href", "title", "onClick"], Ru = { class: "fo-up-preview-video-meta" }, Nu = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%2394a3b8'%3E%3Cpath d='M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'/%3E%3C/svg%3E", Ou = /* @__PURE__ */ re({
  __name: "BiliUpPreview",
  setup(e) {
    const t = z(!1);
    function o() {
      if (!te.submitting) {
        if (!te.followed) {
          t.value = !1, Lo.toggleFollow();
          return;
        }
        if (!t.value) {
          t.value = !0;
          return;
        }
        t.value = !1, Lo.toggleFollow();
      }
    }
    function i() {
      t.value = !1, Lo.close();
    }
    function s(l, c) {
      l.ctrlKey || l.metaKey || (l.preventDefault(), l.stopPropagation(), c.bvid ? (xo.openVideo({
        bvid: c.bvid,
        title: c.title,
        cover: c.cover,
        author: te.name,
        authorFace: te.face,
        mid: te.mid,
        url: c.url
      }), i()) : c.url && c.url !== "#" && window.open(c.url, "_blank"));
    }
    return (l, c) => r(te).open ? (p(), y("div", {
      key: 0,
      class: "fo-up-preview-backdrop",
      onPointerdown: V(i, ["self"])
    }, [
      n("aside", {
        class: "fo-up-preview-popover",
        style: ve({ left: `${r(te).left}px`, top: `${r(te).top}px` }),
        onKeydown: mi(V(i, ["stop", "prevent"]), ["esc"])
      }, [
        n("div", ku, [
          n("img", {
            class: "fo-up-preview-avatar",
            src: r(te).face || Nu,
            alt: "",
            referrerpolicy: "no-referrer"
          }, null, 8, _u),
          n("div", xu, [
            n("div", Cu, [
              n("a", {
                class: "fo-up-preview-name",
                href: `https://space.bilibili.com/${r(te).mid}`,
                target: "_blank",
                rel: "noreferrer"
              }, g(r(te).name), 9, Su),
              n("button", {
                type: "button",
                class: ie([
                  r(te).followed ? "fo-up-preview-unfollow" : "fo-up-preview-follow",
                  { "is-armed": t.value }
                ]),
                disabled: r(te).submitting,
                onClick: o
              }, g(r(te).submitting ? "处理中…" : t.value ? "确定取消？" : r(te).followed ? "取消关注" : "＋ 关注"), 11, Tu)
            ]),
            n("p", Lu, g(r(te).sign || "暂无个人简介"), 1)
          ]),
          n("button", {
            type: "button",
            class: "fo-up-preview-close",
            "aria-label": "关闭预览",
            onClick: i
          }, "✕")
        ]),
        c[1] || (c[1] = n("div", { class: "fo-up-preview-title-tag" }, "近期投稿视频（最新 2~3 个）", -1)),
        n("div", Iu, [
          r(te).loading ? (p(), y("div", $u, [...c[0] || (c[0] = [
            n("i", null, null, -1),
            n("span", null, "正在读取近期投稿…", -1)
          ])])) : r(te).error ? (p(), y("p", Mu, g(r(te).error), 1)) : r(te).videos.length ? (p(!0), y(Z, { key: 3 }, Le(r(te).videos, (d) => (p(), y("article", {
            key: d.bvid,
            class: "fo-up-preview-video"
          }, [
            n("a", {
              class: "fo-up-preview-thumb",
              href: d.url,
              title: `就地播放「${d.title}」（Ctrl+点击在网页打开）`,
              onClick: (a) => s(a, d)
            }, [
              n("img", {
                src: d.cover,
                alt: "",
                loading: "lazy",
                referrerpolicy: "no-referrer"
              }, null, 8, Wu),
              d.duration ? (p(), y("span", Pu, g(d.duration), 1)) : P("", !0)
            ], 8, Au),
            n("div", Bu, [
              n("a", {
                class: "fo-up-preview-video-title",
                href: d.url,
                title: `就地播放「${d.title}」（Ctrl+点击在网页打开）`,
                onClick: (a) => s(a, d)
              }, g(d.title), 9, Du),
              n("div", Ru, [
                n("span", null, "▣ " + g(d.playCount), 1),
                n("span", null, g(d.published), 1)
              ])
            ])
          ]))), 128)) : (p(), y("p", Eu, "该 UP 主近期暂无视频动态"))
        ])
      ], 44, bu)
    ], 32)) : P("", !0);
  }
}), Fu = /* @__PURE__ */ De(Ou, [["__scopeId", "data-v-bf6dab49"]]), Hu = { class: "logicweaver-overlays-layer" }, zu = { id: "vue-notification-root" }, ju = {
  id: "bili-profile-menu",
  class: "bili-profile-menu",
  hidden: ""
}, Vu = { id: "vue-bili-message-panel-root" }, Ku = { id: "vue-tab-manager-root" }, Uu = { id: "vue-bookmark-menu-root" }, Gu = { id: "vue-bookmark-panel-root" }, qu = { id: "vue-settings-dialog-root" }, Yu = { id: "vue-clock-settings-root" }, Xu = { id: "vue-bili-theater-root" }, Ju = { id: "vue-bili-mini-player-root" }, Zu = { id: "vue-aihot-viewer-root" }, Qu = { id: "vue-nav-wheel-root" }, ep = { id: "vue-github-detail-root" }, tp = { id: "vue-bili-subtitle-modal-root" }, op = { id: "vue-bili-video-task-modal-root" }, ip = { id: "vue-github-task-modal-root" }, np = { id: "vue-web-task-modal-root" }, rp = { id: "vue-web-preview-modal-root" }, sp = { id: "vue-floating-image-viewer-root" }, ap = { id: "vue-command-palette-root" }, lp = /* @__PURE__ */ re({
  __name: "AppOverlays",
  setup(e) {
    const t = Ve(() => xt.state.isOpen), o = Ve(() => To.isOpen), i = Ve(() => St.state.isOpen), s = Ve(() => Gr.open), l = Ve(() => Jt.state.isOpen), c = Ve(() => zr.isOpen), d = Ve(() => jr.isOpen), a = Ve(() => us.isOpen), w = Ve(() => Me.isOpen), $ = Ve(() => fr.isOpen);
    let L;
    je(() => {
      L = gr();
    }), gt(() => {
      L?.();
    });
    const u = Ve(() => _i.state.isOpen), C = Ve(() => he.isOpen), v = J(() => import("./ProfileMenu-D8BdP4jy.js")), h = J(() => import("./BookmarkNoteMenu-C4WMnKfH.js")), f = st(() => import("./BookmarkPanel-B_stDaY2.js")), k = J(() => import("./ClockSettingsMenu-DIGampeO.js")), E = st(() => import("./TabManagerPanel-g9bFAdFP.js")), x = st(() => import("./SettingsDialog-DJeOOUGt.js")), R = J(() => import("./BiliMiniPlayer-COYMYMgn.js")), D = st(() => import("./BiliTheaterDialog-BWc5-yxa.js")), I = J(() => import("./BiliMessagePanel-DsGWZw0b.js")), T = st(() => import("./AihotViewer-CVKcIvNK.js")), b = J(() => import("./NavWheelOverlay-wHqwUQLU.js")), H = st(() => import("./GitHubRepoDetailDrawer-BrBNy5-o.js")), be = st(() => import("./InPageSideDrawer-RfEAJFQ4.js")), B = J(() => import("./BiliSubtitleModal-DdRyP67t.js")), W = J(() => import("./BiliVideoTaskModal-DA0eFrfY.js")), M = J(() => import("./GitHubTaskModal-CkjejRIZ.js")), N = J(() => import("./WebSiteTaskModal-ueEUXiHc.js")), se = J(() => import("./WebSitePreviewModal-kh15FR4k.js")), X = J(() => import("./FloatingImageViewer-Bs1BIv9o.js")), ae = st(() => import("./CommandPalette-B3MSOw6q.js")), me = J(() => import("./AppPromptModal-DQs39doL.js")), Oe = st(async () => {
      const [Ie, le] = await Promise.all([
        import("./PluginMarketDialog-Ctxv7WtQ.js"),
        import("./plugin-market-Dbkvvkyi.js")
      ]);
      return ls("logicweaver-market-styles", le.default), Ie.default;
    });
    return (Ie, le) => (p(), y("div", Hu, [
      n("div", zu, [
        q(or)
      ]),
      n("div", ju, [
        q(r(v))
      ]),
      n("div", Vu, [
        r(d) ? (p(), oe(r(I), { key: 0 })) : P("", !0)
      ]),
      n("div", Ku, [
        r(o) ? (p(), oe(r(E), { key: 0 })) : P("", !0)
      ]),
      n("div", Uu, [
        r(u) ? (p(), oe(r(h), { key: 0 })) : P("", !0)
      ]),
      n("div", Gu, [
        q(r(f))
      ]),
      n("div", qu, [
        q(r(x))
      ]),
      n("div", Yu, [
        r(i) ? (p(), oe(r(k), { key: 0 })) : P("", !0)
      ]),
      n("div", Xu, [
        r(l) ? (p(), oe(r(D), { key: 0 })) : P("", !0)
      ]),
      n("div", Ju, [
        r(c) ? (p(), oe(r(R), { key: 0 })) : P("", !0)
      ]),
      n("div", Zu, [
        r(s) ? (p(), oe(r(T), { key: 0 })) : P("", !0)
      ]),
      n("div", Qu, [
        q(r(b))
      ]),
      q(wu),
      n("div", ep, [
        r(a) ? (p(), oe(r(H), { key: 0 })) : P("", !0)
      ]),
      n("div", tp, [
        q(r(B))
      ]),
      n("div", op, [
        q(r(W))
      ]),
      n("div", ip, [
        q(r(M))
      ]),
      n("div", np, [
        q(r(N))
      ]),
      n("div", rp, [
        r(C) ? (p(), oe(r(se), { key: 0 })) : P("", !0)
      ]),
      n("div", sp, [
        q(r(X))
      ]),
      n("div", ap, [
        r(w) ? (p(), oe(r(ae), { key: 0 })) : P("", !0)
      ]),
      r($) ? (p(), oe(r(be), { key: 0 })) : P("", !0),
      q(Fu),
      q(r(me)),
      r(t) ? (p(), oe(r(Oe), { key: 1 })) : P("", !0)
    ]));
  }
});
let ui = !1;
function cp(e = 1800) {
  if (ui || typeof window > "u") return;
  const t = () => {
    if (ui) return;
    ui = !0;
    const o = $n();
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
const dp = ["data-active-workspace"], up = /* @__PURE__ */ re({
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
    function d(L) {
      L.target === "github" && L.githubRule && fs(L.githubRule), ms(L.target, L.keyword), L.target === "netease" ? Ee.open("music") : Ct.enter(L.target === "github" ? "card-github" : "daily-bilibili");
    }
    function a(L, u = "image/svg+xml") {
      if (typeof document > "u") return;
      const C = typeof chrome < "u" && chrome.runtime?.getURL ? chrome.runtime.getURL(L) : L;
      if (s === C) return;
      s = C;
      const v = document.querySelectorAll("link[rel*='icon']");
      if (v.length > 0)
        v.forEach((h) => {
          h.type = u, h.href = C;
        });
      else {
        const h = document.createElement("link");
        h.rel = "icon", h.type = u, h.href = C, document.head.appendChild(h);
      }
    }
    function w() {
      if (typeof document > "u") return;
      const L = i[lo.value] || i.home;
      if (a(L.icon, L.iconType), ee.playing && ee.title) {
        const u = ee.artist ? ` - ${ee.artist}` : "";
        document.title = `▶ ${ee.title}${u}`;
        return;
      }
      if (Kt.playing && Kt.title) {
        document.title = `▶ ${Kt.title} · 电台`;
        return;
      }
      document.title = L.title;
    }
    ot(
      [
        () => lo.value,
        () => ee.playing,
        () => ee.title,
        () => ee.artist,
        () => Kt.playing,
        () => Kt.title
      ],
      () => {
        w();
      },
      { immediate: !0 }
    );
    const $ = Y(() => lo.value === "home" ? "" : lo.value);
    return ot(() => pt.activeId, Sn, { immediate: !0, flush: "sync" }), je(() => {
      typeof chrome < "u" && chrome.runtime?.onMessage && (c = wr(d)), typeof document < "u" && (document.body.dataset.spa = "1");
      try {
        bi.bindGlobalListener(), Be.start(), hn.start(), cp(), l = setTimeout(() => {
          import("./webdav-auto-sync-P8tj4mX-.js").then(async (L) => {
            const u = await L.runWebDavAutoSync();
            u.status === "error" || u.status === "conflict" ? de.show({ appType: "sync", appName: "WebDAV 同步", title: "自动同步已暂停", message: u.message || "请检查同步设置。", level: "warning", history: !0, target: { type: "module", moduleId: "sync" }, actionLabel: "查看设置", showActions: !0, duration: 12e3, onClick: () => Lt.open("sync") }) : u.status === "downloaded" && de.show({ appType: "sync", appName: "WebDAV 同步", title: "已恢复云端更新", message: "请刷新已打开的页面以查看同步后的配置。", level: "info", showActions: !1, duration: 6e3 });
          }).catch(() => {
          });
        }, 8e3), setTimeout(() => {
          ss({ type: "cleanupNativeTabs" });
        }, 400);
      } catch (L) {
        console.warn("[App] Runtime start error:", L);
      }
    }), gt(() => {
      c?.(), l && clearTimeout(l), Be.stop(), hn.stop(), document.body.classList.remove("has-card-fullscreen"), typeof document < "u" && o && (document.title = o);
    }), t({
      activeWorkspaceId: $,
      windowManagerController: Ee
    }), (L, u) => (p(), y("div", {
      id: "logicweaver-spa-root",
      class: "logicweaver-spa-root",
      "data-active-workspace": $.value || ""
    }, [
      q(kd),
      q(Id),
      n("nav", {
        id: "mac-dock",
        class: ie(["mac-dock", "dock-" + r(Pt).position]),
        "aria-label": "快捷应用栏"
      }, [
        q(tr)
      ], 2),
      q(lp)
    ], 8, dp));
  }
}), pp = /* @__PURE__ */ De(up, [["__scopeId", "data-v-4b52d76e"]]), hp = {
  class: "endfield-stage",
  "aria-hidden": "true"
}, mp = {
  class: "rhinelab-stage",
  "aria-hidden": "true"
}, fp = { class: "rhine-scaler" }, gp = { class: "rhine-center-group" }, wp = { class: "rhine-auth-status" }, vp = { class: "rhine-auth-text" }, yp = ["hidden"], bp = { class: "rhine-cinema-caption" }, kp = /* @__PURE__ */ re({
  __name: "IntroAnimation",
  setup(e) {
    const t = z(window.innerHeight), o = z(window.innerWidth), i = z(!1), s = z(!1), l = z(10), c = z(1), d = z(0), a = /* @__PURE__ */ new Set();
    let w = 0, $ = () => {
    };
    const L = Y(() => `${String(Math.round(Ue.renderedProgress)).padStart(2, "0")}%`), u = Y(() => {
      const T = Ue.renderedProgress / 100 * t.value + 10;
      return `${Math.min(T, Math.max(0, t.value - 102)).toFixed(1)}px`;
    }), C = Y(() => Ue.renderedProgress >= 75 ? "START PROCESSING..." : Ue.renderedProgress >= 35 ? "REQUEST RECEIVED" : "ID CONFIRMED : JOYCE MOORE"), v = Y(() => Ue.finished ? "身份验证通过 · 欢迎进入终端" : Ue.status ? `身份信息确认 · ${Ue.status.replace(/^.*?\/\s*/, "")}` : "身份信息确认：JOYCE MOORE"), h = Y(() => String(Math.max(0.35, Math.min(o.value / 1920, t.value / 1080))));
    function f(T, b) {
      const H = window.setTimeout(() => {
        a.delete(H), T();
      }, b);
      a.add(H);
    }
    function k() {
      window.dispatchEvent(new CustomEvent("logicweaver:intro-complete"));
    }
    function E(T) {
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        k();
        return;
      }
      const b = T ? 180 : 260, H = T ? 200 : 280, be = performance.now(), B = (W) => {
        const M = W - be, N = Math.min(1, M / b), se = 1 - Math.pow(1 - N, 3);
        if (l.value = 10 + se * Math.max(0, o.value - 10), M > b && (c.value = Math.max(0, 1 - (M - b) / H)), M >= b + H) {
          k();
          return;
        }
        w = requestAnimationFrame(B);
      };
      f(() => {
        w = requestAnimationFrame(B);
      }, T ? 60 : 120);
    }
    function x(T) {
      T || (i.value = !0), f(() => {
        s.value = !0, d.value = 6, c.value = 0, f(k, 380);
      }, T ? 40 : 420);
    }
    function R(T) {
      Ue.style === "rhinelab" ? x(T) : E(T);
    }
    function D() {
      o.value = window.innerWidth, t.value = window.innerHeight;
    }
    function I(T) {
      Ue.finished || (T.key === "Enter" || T.key === " " || T.key === "Escape") && (T.preventDefault(), rt.skip("KEYBOARD SKIP"));
    }
    return je(() => {
      document.documentElement.dataset.startupStyle = Ue.style, document.documentElement.style.setProperty("--rhine-scale", h.value), window.addEventListener("resize", D, { passive: !0 }), window.addEventListener("keydown", I, !0), $ = Cs(R), Dn();
    }), zt(() => {
      $(), window.removeEventListener("resize", D), window.removeEventListener("keydown", I, !0), cancelAnimationFrame(w);
      for (const T of a) clearTimeout(T);
      a.clear();
    }), (T, b) => (p(), y("div", {
      class: "intro-vue-content",
      style: ve({ "--rhine-scale": h.value, opacity: c.value, filter: `blur(${d.value}px)` })
    }, [
      n("div", hp, [
        b[2] || (b[2] = n("div", { class: "endfield-loader-texture" }, null, -1)),
        b[3] || (b[3] = n("div", { class: "endfield-loader-rail" }, null, -1)),
        n("div", {
          class: "endfield-loader-fill",
          style: ve({ height: `${r(Ue).renderedProgress}%` })
        }, null, 4),
        n("div", {
          class: "endfield-loader-meter",
          style: ve({ top: u.value })
        }, [
          b[1] || (b[1] = n("span", { class: "endfield-loader-tick" }, null, -1)),
          n("b", null, g(L.value), 1),
          n("small", null, g(r(Ue).status), 1)
        ], 4),
        b[4] || (b[4] = Wt('<section class="endfield-loader-brand"><span class="endfield-loader-kicker">DEEPSEEK HARNESS</span><strong>END</strong><strong>FIELD</strong><span class="endfield-loader-detail"><i class="endfield-loader-chevron"></i><span>EDGE INTELLIGENCE THEME</span><small>TERRA RESEARCH COMMISSION / BOOT SEQUENCE</small><span class="endfield-loader-squares"><i class="on"></i><i class="on"></i><i class="on"></i><i></i><i></i><i></i><i class="on"></i><i class="on"></i><i></i><i></i><i></i><i></i></span></span><em>OVER THE FRONTIER / INTO THE FRONT</em></section>', 1)),
        n("div", {
          class: "endfield-loader-wipe",
          style: ve({ width: `${l.value}px`, opacity: l.value > 10 ? 1 : 0 })
        }, null, 4)
      ]),
      n("div", mp, [
        b[12] || (b[12] = Wt('<div class="rhine-background"><svg viewBox="0 0 1920 1080" preserveAspectRatio="none"><g fill="none" stroke="#ffffff" stroke-width="2.5"><path class="rhine-drift-path1" d="M-210 705C-45 705 182 704 247 567C337 377 99 306 4 435S27 680 169 631C309 584 227 314 279 111S568-113 568-113"></path><path class="rhine-drift-path2" d="M1560-80C1374 114 1671 168 1601 323S1371 367 1431 480S1692 666 1559 787S1329 886 1498 1130"></path><circle class="rhine-drift-circle" cx="1450" cy="648" r="346"></circle><circle class="rhine-drift-circle2" cx="1450" cy="648" r="348"></circle></g></svg></div>', 1)),
        n("div", fp, [
          b[10] || (b[10] = Wt('<header class="rhine-brand"><h1>RHINE LAB</h1><div class="rhine-brand-sub">SYNTHESIZE INFORMATION</div><p class="rhine-brand-os"><span class="rhine-brand-analysis"><span style="left:2px;">A</span><span style="left:28px;">N</span><span style="left:55px;">A</span><span style="left:81px;">L</span><span style="left:103px;">Y</span><span style="left:129px;">S</span><span style="left:154px;">I</span><span style="left:166px;">S</span></span><b>OS</b></p></header>', 1)),
          n("button", {
            class: "rhine-skip",
            type: "button",
            title: "点击进入系统 (或按 Enter)",
            onClick: b[0] || (b[0] = (H) => r(rt).skip("ENTER SYSTEM"))
          }, [...b[5] || (b[5] = [
            Fe("ENTER SYSTEM ", -1),
            n("span", null, "↗", -1)
          ])]),
          n("div", gp, [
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
            n("div", wp, [
              b[6] || (b[6] = n("span", { class: "rhine-auth-dot" }, "·", -1)),
              n("span", vp, g(C.value), 1),
              b[7] || (b[7] = n("i", {
                class: "rhine-cursor",
                "aria-hidden": "true"
              }, null, -1))
            ])
          ]),
          n("div", {
            class: ie(["rhine-scan", { active: i.value }]),
            hidden: !i.value
          }, [...b[9] || (b[9] = [
            Wt('<svg viewBox="0 0 1920 1080" aria-hidden="true"><g fill="none" stroke="#080a08" stroke-linecap="round"><circle class="rhine-scan-circle ring-outer" cx="960" cy="540" r="280" stroke-width="2.5"></circle><circle class="rhine-scan-circle ring-white" cx="960" cy="540" r="260" stroke="#fff" stroke-width="3.5"></circle><circle class="rhine-scan-circle ring-inner" cx="960" cy="540" r="220" stroke-width="2"></circle><circle class="rhine-orbit-dot dot-1" cx="960" cy="260" r="8" fill="#ed821b" stroke="none"></circle><circle class="rhine-orbit-dot dot-2" cx="960" cy="820" r="8" fill="#ed821b" stroke="none"></circle><circle class="rhine-scan-core" cx="960" cy="540" r="6" fill="#080a08" stroke="none"></circle></g></svg><span class="rhine-scan-label">PERMISSION AUTHORIZED</span>', 2)
          ])], 10, yp),
          n("div", bp, g(v.value), 1),
          b[11] || (b[11] = n("div", { class: "rhine-powered" }, [
            Fe("POWERED BY "),
            n("b", null, "RHINE LAB"),
            n("i")
          ], -1))
        ]),
        n("div", {
          class: ie(["rhine-white", { flash: s.value }]),
          "aria-hidden": "true"
        }, null, 2)
      ])
    ], 4));
  }
}), _p = /* @__PURE__ */ re({
  __name: "ProfileMenu",
  setup(e) {
    function t(o) {
      oo.trigger(o);
    }
    return (o, i) => (p(), y(Z, null, [
      n("button", {
        type: "button",
        "data-action": "messages",
        onClick: i[0] || (i[0] = V((s) => t("messages"), ["stop"]))
      }, g(r(m)("profile.menu.notifications")), 1),
      n("button", {
        type: "button",
        "data-action": "tabs",
        onClick: i[1] || (i[1] = V((s) => t("tabs"), ["stop"]))
      }, g(r(m)("profile.menu.tabs")), 1),
      n("button", {
        type: "button",
        "data-action": "refresh",
        onClick: i[2] || (i[2] = V((s) => t("refresh"), ["stop"]))
      }, g(r(m)("profile.menu.refreshBili")), 1),
      n("button", {
        type: "button",
        "data-action": "switch",
        onClick: i[3] || (i[3] = V((s) => t("switch"), ["stop"]))
      }, g(r(m)("profile.menu.switchUser")), 1),
      n("button", {
        type: "button",
        "data-action": "web",
        onClick: i[4] || (i[4] = V((s) => t("web"), ["stop"]))
      }, g(r(m)("profile.menu.biliCenter")), 1)
    ], 64));
  }
}), xp = /* @__PURE__ */ re({
  __name: "WorkspaceLaunchers",
  setup(e) {
    function t(o) {
      Li.openWorkspace(o, !0);
    }
    return (o, i) => (p(), y(Z, null, [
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
      kr(o.$slots, "default")
    ], 64));
  }
}), Cp = {
  key: 0,
  "aria-label": "AI 分析任务"
}, Sp = { role: "status" }, Tp = ["disabled"], Lp = ["disabled"], Ip = /* @__PURE__ */ re({
  __name: "GitHubStatus",
  setup(e) {
    return (t, o) => r(Ke).message || r(Ke).busy ? (p(), y("section", Cp, [
      n("p", Sp, g(r(Ke).repo ? `原任务仓库：${r(Ke).repo}。 ` : "") + g(r(Ke).message), 1),
      r(Ke).busy ? (p(), y("button", {
        key: 0,
        type: "button",
        onClick: o[0] || (o[0] = (i) => r(Xe).stopAiAnalysis())
      }, "停止后续分析 / 中断等待")) : P("", !0),
      r(Ke).uncertain ? (p(), y(Z, { key: 1 }, [
        o[5] || (o[5] = n("p", null, "AI 结果未确认，已阻止本页再次提交。请到供应商核对请求和计费；本页记录在整页关闭或重载后会丢失。", -1)),
        r(Ke).unlockConfirmation ? (p(), y(Z, { key: 1 }, [
          o[4] || (o[4] = n("p", null, "扩展不能验证供应商任务；确认只解除本页限制，不代表成功，也不会重发请求。", -1)),
          n("button", {
            type: "button",
            disabled: r(Ke).busy,
            onClick: o[2] || (o[2] = (i) => r(Xe).acknowledgeAiChecked())
          }, "确认解除本页限制", 8, Lp),
          n("button", {
            type: "button",
            onClick: o[3] || (o[3] = (i) => r(Ke).unlockConfirmation = !1)
          }, "保持限制")
        ], 64)) : (p(), y("button", {
          key: 0,
          type: "button",
          disabled: r(Ke).busy,
          onClick: o[1] || (o[1] = (i) => r(Ke).unlockConfirmation = !0)
        }, "我已核对供应商记录", 8, Tp))
      ], 64)) : P("", !0)
    ])) : P("", !0);
  }
}), G = ue({ repo: "", text: "", baseline: "", busy: !1, message: "", storedValue: null });
function gn(e, t = !1) {
  if (!e || G.busy) return;
  if (G.repo && G.text !== G.baseline) {
    G.message = "请先保存或明确取消当前草稿，再编辑或清除其它备注。";
    return;
  }
  const o = Xe.remarks[e]?.userRemark, i = typeof o == "string" ? o : "";
  Object.assign(G, {
    repo: e,
    baseline: i,
    text: t ? "" : i,
    storedValue: null,
    message: t ? "清除已准备；点击保存才会清除手写备注，AI 简介不变。" : "仅点击保存或 Enter 才写入；草稿只保留在本页内存。"
  });
}
function pi() {
  G.busy || Object.assign(G, { repo: "", text: "", baseline: "", storedValue: null, message: "" });
}
async function hi() {
  if (G.busy || !G.repo) return;
  const { repo: e, text: t, baseline: o } = G;
  G.busy = !0;
  try {
    await Xe.updateRepoRemark(e, { userRemark: t.trim() }, o), Object.assign(G, { repo: "", text: "", baseline: "", storedValue: null, message: `${e} 的备注已保存并回读核对。` });
  } catch (i) {
    G.message = i instanceof Error ? i.message : "保存未确认，草稿保留，请先读取已保存值核对。";
  } finally {
    G.busy = !1;
  }
}
async function wn() {
  if (G.busy || !G.repo) return;
  const e = G.repo;
  G.busy = !0;
  try {
    const o = (await Xe.reloadRepoRemarks())[e]?.userRemark;
    if (o !== void 0 && typeof o != "string") throw new Error("保存值格式异常，未变更草稿或覆盖基准。");
    G.storedValue = o ?? "", G.baseline = o ?? "", G.message = "已读取保存值，草稿没有替换。请对比下方保存值；再次点击保存将以草稿替换它。";
  } catch (t) {
    G.message = t instanceof Error ? t.message : "读取失败，草稿保留。";
  } finally {
    G.busy = !1;
  }
}
const $p = ["disabled"], Mp = ["disabled"], Ep = ["disabled"], Ap = ["disabled"], Wp = {
  key: 0,
  style: { width: "100%", "white-space": "pre-wrap", "overflow-wrap": "anywhere" }
}, vn = /* @__PURE__ */ re({
  __name: "GitHubRemarkEditor",
  props: {
    active: { type: Boolean }
  },
  setup(e) {
    const t = e, o = z(null);
    function i(s) {
      if (!(xn(s) || !t.active)) {
        if (s.key === "Escape") {
          s.preventDefault(), s.stopPropagation(), pi();
          return;
        }
        _n(s, hi);
      }
    }
    return je(() => {
      ut(() => {
        t.active && !G.busy && o.value?.focus();
      });
    }), (s, l) => (p(), y("div", {
      class: "gh-inline-remark-box",
      style: { "flex-wrap": "wrap", "max-width": "100%" },
      onClick: l[4] || (l[4] = V(() => {
      }, ["stop"]))
    }, [
      Do(n("input", {
        ref_key: "input",
        ref: o,
        "onUpdate:modelValue": l[0] || (l[0] = (c) => r(G).text = c),
        class: "gh-inline-remark-input",
        type: "text",
        maxlength: "100",
        "aria-label": "手写仓库备注",
        placeholder: "备注说明…",
        disabled: r(G).busy || !e.active,
        onKeydown: i
      }, null, 40, $p), [
        [Ci, r(G).text]
      ]),
      n("button", {
        type: "button",
        class: "gh-inline-remark-btn save",
        title: "保存备注",
        disabled: r(G).busy || !e.active,
        onClick: l[1] || (l[1] = //@ts-ignore
        (...c) => r(hi) && r(hi)(...c))
      }, "✓", 8, Mp),
      n("button", {
        type: "button",
        class: "gh-inline-remark-btn cancel",
        title: "取消草稿",
        disabled: r(G).busy || !e.active,
        onClick: l[2] || (l[2] = //@ts-ignore
        (...c) => r(pi) && r(pi)(...c))
      }, "✕", 8, Ep),
      n("button", {
        type: "button",
        disabled: r(G).busy || !e.active,
        onClick: l[3] || (l[3] = //@ts-ignore
        (...c) => r(wn) && r(wn)(...c))
      }, "读取已保存值", 8, Ap),
      r(G).storedValue !== null ? (p(), y("p", Wp, "已保存值：" + g(r(G).storedValue || "（空）"), 1)) : P("", !0)
    ]));
  }
}), Pp = {
  key: 0,
  role: "status"
}, Bp = {
  key: 1,
  "aria-label": "未显示仓库的备注草稿"
}, Dp = {
  key: 2,
  class: "gh-search-options",
  style: { margin: "0 0 10px" }
}, Rp = { style: { "font-size": "12px", color: "var(--dim)" } }, Np = {
  key: 3,
  class: "gh-repos-loading"
}, Op = {
  key: 4,
  class: "muted small",
  style: { "text-align": "center", padding: "40px 0", "font-size": "13px" }
}, Fp = ["data-repo-name", "onClick", "onContextmenu", "onDragstart"], Hp = ["onClick"], zp = { class: "gh-card-head" }, jp = ["checked", "onChange"], Vp = ["src"], Kp = ["href", "title"], Up = { class: "owner" }, Gp = { class: "gh-card-body" }, qp = { class: "gh-card-badges" }, Yp = ["title", "onClick"], Xp = ["onClick"], Jp = ["title", "onClick"], Zp = { class: "gh-badge-remark-text" }, Qp = {
  key: 0,
  class: "desc gh-desc-analyzing",
  title: "正在使用 AI 分析仓库…"
}, eh = {
  key: 1,
  class: "desc gh-desc-ai",
  title: "AI 中文简介（点击可直接修改，右键可重新分析）"
}, th = ["title"], oh = {
  key: 3,
  class: "desc dim"
}, ih = { class: "meta" }, nh = { class: "gh-stars" }, rh = {
  key: 0,
  class: "gh-lang"
}, sh = {
  key: 1,
  class: "gh-updated"
}, ah = {
  key: 6,
  class: "gh-pager"
}, lh = ["disabled"], ch = { class: "gh-page-info" }, dh = ["disabled"], uh = ["onClick"], ph = /* @__PURE__ */ re({
  __name: "GitHubRepositories",
  props: {
    active: { type: Boolean, default: !0 }
  },
  setup(e) {
    const t = e, o = Y(() => !!G.repo && !fe.cards.some((I) => I.fullName === G.repo)), i = ue({
      visible: !1,
      x: 0,
      y: 0,
      fullName: "",
      folders: [],
      hasRemark: !1,
      url: ""
    }), s = z(null), l = z(!1);
    function c(I, T) {
      const b = I.target;
      if (b instanceof Element) {
        if (fe.batchMode) {
          if (b.closest(".fo-card-more,.gh-badge-folder,.gh-badge-remark,.gh-inline-remark-box")) return;
          I.preventDefault(), I.stopPropagation(), ht.toggleSelection(T.fullName);
          return;
        }
        b.closest("a,button,.gh-badge-folder,.gh-badge-remark,.fo-card-more,.gh-card-hole,.gh-card-checkbox,.gh-inline-remark-box") || (I.preventDefault(), I.stopPropagation(), ps.open(T.fullName, void 0, T));
      }
    }
    function d(I, T) {
      if (!t.active) return;
      I.preventDefault(), I.stopPropagation();
      const b = 12, H = 160, be = 280, B = Math.min(window.innerWidth - H - b, Math.max(b, I.clientX)), W = Math.min(window.innerHeight - be - b, Math.max(b, I.clientY));
      i.x = B, i.y = W, i.fullName = T.fullName, i.folders = [...T.folders || (T.folder ? [T.folder] : [])], i.hasRemark = !!T.customRemark, i.url = T.url, i.visible = !0, s.value = null, l.value = B > window.innerWidth - 380;
    }
    function a(I, T) {
      d(T, I), s.value = "folder";
    }
    function w() {
      i.visible = !1, s.value = null;
    }
    function $(I) {
      i.folders.includes(I) ? i.folders = i.folders.filter((T) => T !== I) : i.folders.push(I), Xe.toggleRepoList(i.fullName, I);
    }
    function L() {
      i.folders = [], Xe.clearRepoLists(i.fullName), w();
    }
    function u(I) {
      if (!t.active) return;
      const T = typeof I == "string" ? I : I?.fullName || i.fullName;
      w(), gn(T);
    }
    function C() {
      if (!t.active) return;
      const I = i.fullName;
      w(), gn(I, !0);
    }
    async function v() {
      const I = i.url;
      if (w(), I && t.active)
        try {
          await navigator.clipboard.writeText(I);
        } catch {
        }
    }
    function h() {
      const I = Xe.findRepository(i.fullName);
      w(), I && es.open({
        fullName: I.full_name,
        description: I.description || "",
        stars: I.stargazers_count,
        language: I.language || void 0,
        updated: I.updated_at
      });
    }
    function f() {
      i.url && window.open(i.url, "_blank", "noreferrer"), w();
    }
    async function k() {
      const I = Xe.findRepository(i.fullName);
      if (!I) {
        w();
        return;
      }
      w(), await Xe.confirmUnstarRepository(I);
    }
    function E(I) {
      const T = I.target;
      T?.closest(".gh-repo-context-menu") || T?.closest(".gh-inline-remark-box") || w();
    }
    function x(I) {
      I.key === "Escape" && i.visible && w();
    }
    ot(() => t.active, (I) => {
      window.removeEventListener("pointerdown", E), window.removeEventListener("keydown", x), w(), I && (window.addEventListener("pointerdown", E), window.addEventListener("keydown", x));
    }, { immediate: !0 }), gt(() => {
      window.removeEventListener("pointerdown", E), window.removeEventListener("keydown", x);
    });
    function R(I, T) {
      const b = I.target;
      if (b instanceof Element && b.closest("button,a,input,textarea,select,[contenteditable='true']")) {
        I.preventDefault();
        return;
      }
      ht.startDrag(T, I);
    }
    const D = Y(() => {
      if (fe.cards.length > 0) return !1;
      const I = Tr.actionText || "";
      return !!(I.includes("正在读取") || I.includes("正在加载") || I.includes("正在统计") || I.includes("正在同步"));
    });
    return (I, T) => (p(), y(Z, null, [
      r(G).message ? (p(), y("p", Pp, g(r(G).repo ? `${r(G).repo}：` : "") + g(r(G).message), 1)) : P("", !0),
      o.value ? (p(), y("section", Bp, [
        n("p", null, "备注草稿：" + g(r(G).repo) + "（仓库不在当前列表中，草稿仍保留）", 1),
        q(vn, {
          active: t.active
        }, null, 8, ["active"])
      ])) : P("", !0),
      r(fe).searchMessage ? (p(), y("div", Dp, [
        n("span", Rp, g(r(fe).searchMessage), 1),
        n("button", {
          type: "button",
          class: "gh-tab",
          style: { padding: "2px 8px", "font-size": "11px", "margin-left": "8px" },
          onClick: T[0] || (T[0] = (b) => r(ht).resetSearch())
        }, "清空搜索")
      ])) : P("", !0),
      D.value ? (p(), y("div", Np, [...T[16] || (T[16] = [
        n("div", {
          class: "gh-spinner",
          "aria-hidden": "true"
        }, null, -1),
        n("span", { class: "gh-loading-label" }, "正在读取 GitHub 仓库列表中…", -1)
      ])])) : r(fe).emptyMessage ? (p(), y("p", Op, g(r(fe).emptyMessage), 1)) : P("", !0),
      r(fe).cards.length ? (p(), y("div", {
        key: 5,
        class: ie(["repos gh-grid", { "gh-batch-active": r(fe).batchMode }])
      }, [
        (p(!0), y(Z, null, Le(r(fe).cards, (b) => (p(), y("article", {
          key: b.fullName,
          class: ie(["repo gh-card", { selected: b.selected }]),
          "data-repo-name": b.fullName,
          draggable: "true",
          onClick: (H) => c(H, b),
          onContextmenu: (H) => d(H, b),
          onDragstart: (H) => R(H, b.fullName)
        }, [
          n("button", {
            class: "fo-card-more",
            type: "button",
            "aria-label": "更多操作",
            title: "更多操作",
            onClick: V((H) => d(H, b), ["stop"])
          }, "⋮", 8, Hp),
          n("div", zp, [
            n("label", {
              class: "gh-card-hole",
              title: "点击勾选此仓库",
              onClick: T[1] || (T[1] = V(() => {
              }, ["stop"]))
            }, [
              n("input", {
                class: "gh-card-checkbox",
                type: "checkbox",
                checked: b.selected,
                onChange: (H) => r(ht).setSelection(b.fullName, H.target.checked)
              }, null, 40, jp),
              T[17] || (T[17] = n("span", { class: "gh-hole-inner" }, null, -1))
            ]),
            n("img", {
              class: "gh-owner-avatar",
              src: b.avatarUrl || "assets/github-star.svg",
              alt: "",
              loading: "lazy",
              referrerpolicy: "no-referrer",
              onError: T[2] || (T[2] = (H) => H.target.src = "assets/github-star.svg")
            }, null, 40, Vp),
            n("a", {
              href: b.url,
              target: "_blank",
              rel: "noreferrer",
              class: "name",
              title: b.fullName
            }, [
              n("span", Up, g(b.owner) + "/", 1),
              Fe(g(b.name), 1)
            ], 8, Kp)
          ]),
          n("div", Gp, [
            n("div", qp, [
              b.folders && b.folders.length ? (p(!0), y(Z, { key: 0 }, Le(b.folders, (H) => (p(), y("span", {
                key: H,
                class: "gh-badge-folder",
                title: `本地分组：${H}（点击管理所属列表）`,
                onClick: V((be) => a(b, be), ["stop"])
              }, " 📁 " + g(H), 9, Yp))), 128)) : (p(), y("span", {
                key: 1,
                class: "gh-badge-folder uncat",
                title: "未分类（点击加入 本地分组）",
                onClick: V((H) => a(b, H), ["stop"])
              }, " ＋ 未分类 ", 8, Xp)),
              r(G).repo === b.fullName ? (p(), oe(vn, {
                key: 2,
                active: t.active
              }, null, 8, ["active"])) : b.customRemark ? (p(), y("span", {
                key: 3,
                class: "gh-badge-remark",
                title: `备注：${b.customRemark}（点击就地修改）`,
                onClick: V((H) => u(b), ["stop"])
              }, [
                T[18] || (T[18] = n("span", { class: "gh-badge-remark-icon" }, "💬", -1)),
                n("span", Zp, g(b.customRemark), 1)
              ], 8, Jp)) : P("", !0)
            ]),
            b.descriptionKind === "analyzing" ? (p(), y("p", Qp, [...T[19] || (T[19] = [
              n("span", { class: "gh-ai-sparkle" }, "✨", -1),
              Fe(" 正在使用 AI 分析仓库并提炼中文介绍…", -1)
            ])])) : b.descriptionKind === "ai" ? (p(), y("p", eh, [
              T[20] || (T[20] = n("span", { class: "gh-ai-tag-flag" }, "🤖", -1)),
              Fe(g(b.description), 1)
            ])) : b.descriptionKind === "plain" ? (p(), y("p", {
              key: 2,
              class: "desc",
              title: b.description
            }, g(b.description), 9, th)) : (p(), y("p", oh, "暂无描述"))
          ]),
          n("div", ih, [
            n("span", nh, "★ " + g(b.stars), 1),
            b.language ? (p(), y("span", rh, g(b.language), 1)) : P("", !0),
            b.updated ? (p(), y("span", sh, "更新 " + g(b.updated), 1)) : P("", !0)
          ])
        ], 42, Fp))), 128))
      ], 2)) : P("", !0),
      r(fe).totalPages > 1 ? (p(), y("div", ah, [
        n("button", {
          class: "gh-page-btn",
          type: "button",
          disabled: r(fe).page <= 1,
          onClick: T[3] || (T[3] = (b) => r(ht).changePage(r(fe).page - 1))
        }, "‹ 上一页", 8, lh),
        n("span", ch, g(r(fe).page) + " / " + g(r(fe).totalPages) + " · 共 " + g(r(fe).totalItems) + " 个" + g(r(fe).serverPaged ? ` · 已加载 ${r(fe).loadedItems}` : ""), 1),
        n("button", {
          class: "gh-page-btn",
          type: "button",
          disabled: r(fe).page >= r(fe).totalPages,
          onClick: T[4] || (T[4] = (b) => r(ht).changePage(r(fe).page + 1))
        }, "下一页 ›", 8, dh)
      ])) : P("", !0),
      (p(), oe(ft, { to: "body" }, [
        t.active && i.visible ? (p(), y("div", {
          key: 0,
          class: "fo-cover-context-menu gh-repo-context-menu",
          style: ve({ left: `${i.x}px`, top: `${i.y}px` }),
          onClick: T[14] || (T[14] = V(() => {
          }, ["stop"])),
          onContextmenu: T[15] || (T[15] = V(() => {
          }, ["prevent"]))
        }, [
          n("div", {
            class: ie(["gh-menu-has-sub", { "is-active": s.value === "folder" }]),
            onMouseenter: T[6] || (T[6] = (b) => s.value = "folder")
          }, [
            T[21] || (T[21] = n("button", {
              class: "fo-cover-menu-item with-sub-arrow",
              type: "button"
            }, [
              n("span", null, "📁 所属 本地分组"),
              n("span", { class: "sub-arrow" }, "›")
            ], -1)),
            n("div", {
              class: ie(["gh-sub-flyout", { "flyout-left": l.value }]),
              onClick: T[5] || (T[5] = V(() => {
              }, ["stop"]))
            }, [
              n("button", {
                class: ie(["fo-cover-menu-item", { primary: i.folders.length === 0 }]),
                type: "button",
                onClick: L
              }, g(i.folders.length === 0 ? "✓ " : "  ") + "＋ 设为未分类（清空列表） ", 3),
              (p(!0), y(Z, null, Le(r(Xe).cats, (b) => (p(), y("button", {
                key: b,
                class: ie(["fo-cover-menu-item", { primary: i.folders.includes(b) }]),
                type: "button",
                onClick: (H) => $(b)
              }, g(i.folders.includes(b) ? "✓ " : "  ") + "📁 " + g(b), 11, uh))), 128))
            ], 2)
          ], 34),
          n("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: T[7] || (T[7] = (b) => s.value = null),
            onClick: T[8] || (T[8] = (b) => u())
          }, " ✏️ 编辑备注… ", 32),
          n("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: T[9] || (T[9] = (b) => s.value = null),
            onClick: h
          }, " 创建任务 ", 32),
          i.hasRemark ? (p(), y("button", {
            key: 0,
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: T[10] || (T[10] = (b) => s.value = null),
            onClick: C
          }, " 🗑️ 清除备注 ", 32)) : P("", !0),
          n("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: T[11] || (T[11] = (b) => s.value = null),
            onClick: v
          }, " 📋 复制仓库链接 ", 32),
          n("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: T[12] || (T[12] = (b) => s.value = null),
            onClick: f
          }, " ↗ 在 GitHub 打开 ", 32),
          n("button", {
            class: "fo-cover-menu-item danger",
            type: "button",
            onMouseenter: T[13] || (T[13] = (b) => s.value = null),
            onClick: k
          }, " ⭐ 取消 Star ", 32)
        ], 36)) : P("", !0)
      ]))
    ], 64));
  }
}), hh = /* @__PURE__ */ De(ph, [["__scopeId", "data-v-779e37c6"]]), mh = { class: "gh-batch-bar-left" }, fh = { class: "gh-batch-count-tip" }, gh = { id: "gh-batch-selected-count" }, wh = {
  key: 0,
  "aria-label": "批量归属列表确认"
}, vh = ["disabled"], yh = ["disabled"], bh = { class: "gh-batch-bar-right" }, kh = ["disabled"], _h = ["disabled"], xh = ["disabled"], Ch = /* @__PURE__ */ re({
  __name: "GitHubBatchBar",
  props: {
    active: { type: Boolean, default: !0 }
  },
  setup(e) {
    const t = e, o = Ft(), i = z(null), s = Y(() => {
      const d = [
        { value: "", label: "未分类（清空所选仓库的所有列表所属）", icon: "🌐" }
      ];
      return Lr.folders.filter((a) => a.kind === "custom").forEach((a) => {
        d.push({ value: a.title, label: a.title, icon: "📁" });
      }), d;
    });
    function l() {
      t.active && (o.value = Xe.prepareBatchMove(), i.value = null);
    }
    async function c() {
      const d = o.value, a = i.value;
      if (!t.active || !d || a === null || Vt.busy) return;
      await d.submit(a) && o.value === d && (o.value = void 0);
    }
    return ot(() => t.active && $t.active, (d) => {
      d || (o.value = void 0);
    }), (d, a) => (p(), y(Z, null, [
      n("div", mh, [
        n("button", {
          type: "button",
          class: "gh-batch-action-btn",
          id: "gh-batch-select-all-btn",
          onClick: a[0] || (a[0] = (w) => r(Xt).toggleSelectAll())
        }, g(r($t).allSelected ? "取消全选" : "全选"), 1),
        n("span", fh, [
          a[5] || (a[5] = Fe("已选择 ", -1)),
          n("b", gh, g(r($t).selectedCount), 1),
          a[6] || (a[6] = Fe(" 项", -1))
        ])
      ]),
      o.value ? (p(), y("section", wh, [
        n("p", null, "仅操作打开选择器时的 " + g(o.value.names.length) + " 个仓库；后来勾选的仓库不加入。", 1),
        n("details", null, [
          a[7] || (a[7] = n("summary", null, "查看本次仓库清单", -1)),
          n("ul", null, [
            (p(!0), y(Z, null, Le(o.value.names, (w) => (p(), y("li", { key: w }, g(w), 1))), 128))
          ])
        ]),
        q(Wn, {
          "model-value": i.value ?? "",
          options: s.value,
          disabled: r(Vt).busy,
          placeholder: "请选择目标列表",
          size: "sm",
          style: { "max-width": "260px" },
          "onUpdate:modelValue": a[1] || (a[1] = (w) => i.value = String(w))
        }, null, 8, ["model-value", "options", "disabled"]),
        n("button", {
          type: "button",
          disabled: !t.active || r(Vt).busy || i.value === null,
          onClick: c
        }, "确认加入列表", 8, vh),
        n("button", {
          type: "button",
          disabled: r(Vt).busy,
          onClick: a[2] || (a[2] = (w) => o.value = void 0)
        }, "取消", 8, yh)
      ])) : P("", !0),
      n("div", bh, [
        n("button", {
          type: "button",
          class: "gh-batch-action-btn",
          id: "gh-batch-move-btn",
          disabled: !t.active || r(Vt).busy || r($t).selectedCount === 0,
          title: "固定当前选择，批量加入所选本地分组",
          onClick: l
        }, " 📁 归入本地分组 ", 8, kh),
        n("button", {
          type: "button",
          class: "gh-batch-action-btn",
          id: "gh-batch-ai-btn",
          disabled: r($t).selectedCount === 0,
          title: "批量使用 AI 生成中文介绍",
          onClick: a[3] || (a[3] = (w) => r(Xt).analyzeAi())
        }, " ✨ 批量 AI 分析 ", 8, _h),
        n("button", {
          type: "button",
          class: "gh-batch-action-btn danger",
          id: "gh-batch-unstar-btn",
          disabled: r($t).selectedCount === 0,
          title: "从 GitHub 批量取消 Star 收藏",
          onClick: a[4] || (a[4] = (w) => r(Xt).unstar())
        }, " 🗑 取消收藏 ", 8, xh)
      ])
    ], 64));
  }
}), Sh = J(() => import("./GitHubWorkspaceCard-_ml1aBdF.js")), Th = J(() => import("./TabManagerPanel-g9bFAdFP.js")), Lh = J(() => import("./BookmarkNoteMenu-C4WMnKfH.js")), Ih = J(() => import("./BookmarkPanel-B_stDaY2.js")), $h = J(() => import("./SettingsDialog-DJeOOUGt.js")), Mh = J(() => import("./SettingsView-BDVK44TD.js").then((e) => e.S)), Eh = J(() => import("./ClockSettingsMenu-DIGampeO.js")), Ah = J(() => import("./BiliTheaterDialog-BWc5-yxa.js")), Wh = J(() => import("./BiliMiniPlayer-COYMYMgn.js")), Ph = J(() => import("./BiliMessagePanel-DsGWZw0b.js")), Bh = J(() => import("./BilibiliWorkspace-BrzTLLRb.js")), Dh = J(() => import("./AihotFeed-Bp212mCM.js")), Rh = J(() => import("./GitHubTrending-mFkP7iK8.js")), Nh = J(() => import("./AihotViewer-CVKcIvNK.js")), Oh = J(() => import("./NavWheelOverlay-wHqwUQLU.js")), Fh = J(() => import("./StandaloneHost-CUWvv5Lb.js"));
function Q(e, t, o, i) {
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
      const c = l.innerHTML, d = xi(o);
      d.config.errorHandler = (a, w, $) => {
        console.error(`LogicWeaver Vue feature failed: ${t.id} (${$})`, a), l.dataset.vueError = "1";
      };
      try {
        d.mount(l), i?.setMounted?.(!0);
      } catch (a) {
        throw i?.setMounted?.(!1), l.innerHTML = c, a;
      }
      return () => {
        i?.setMounted?.(!1), d.unmount();
      };
    }
  });
}
function Hh(e) {
  e.register({
    id: "intro",
    title: "启动动画",
    order: 10,
    eager: !0,
    roots: ["endfield-loader"],
    capabilities: ["ui:intro", "boot:progress"],
    mount: () => {
      const t = document.getElementById("endfield-loader");
      if (!rt.enabled) {
        t?.remove(), document.body.classList.remove("is-starting");
        return;
      }
      if (!t) return;
      const o = xi(kp);
      let i = !1;
      const s = () => {
        e.stop("intro");
      };
      window.addEventListener("logicweaver:intro-complete", s, { once: !0 }), o.mount(t);
      const l = window.setTimeout(() => {
        rt.finish("基础界面已就绪，在线服务继续后台加载", !0), window.setTimeout(() => {
          i || (s(), t?.remove(), document.body.classList.remove("is-starting"));
        }, 600);
      }, 8e3);
      return () => {
        i || (i = !0, clearTimeout(l), window.removeEventListener("logicweaver:intro-complete", s), o.unmount(), t.remove(), document.body.classList.remove("is-starting"));
      };
    }
  }), Q(e, { id: "spa-app", title: "纯血 SPA 单根调度器", order: 15, root: "vue-spa-root", capabilities: ["ui:spa-root", "workspace:keepalive"] }, pp), document.getElementById("vue-spa-root") || Q(e, { id: "bili-companions", title: "b站伴随窗口", order: 19, root: "vue-bili-companions-root", capabilities: ["ui:dock-companion"] }, Fh), Q(e, { id: "notifications", title: "通知中心", order: 20, root: "vue-notification-root", capabilities: ["ui:toast", "notification:dedupe"] }, or), Q(e, { id: "profile-menu", title: "头像右键菜单", order: 21, root: "bili-profile-menu", capabilities: ["ui:profile-menu", "profile:actions"] }, _p, oo), Q(e, { id: "workspace-launchers", title: "常用工作区启动项", order: 22, root: "workspace-launchers", capabilities: ["ui:workspace-launchers", "workspace:launch"] }, xp, Li), Q(e, { id: "mac-dock", title: "底部快捷应用 Dock 栏", order: 23, root: "mac-dock", capabilities: ["ui:mac-dock", "dock:navigate"] }, tr, dt), Q(e, { id: "hero-clock", title: "首屏中央时钟", order: 26, root: "hero-clock", capabilities: ["ui:hero-clock", "clock:read"] }, qn), Q(e, { id: "search-box", title: "首屏搜索框", order: 27, root: "search", capabilities: ["ui:search-box", "search:actions"] }, kn), Q(e, { id: "home-music", title: "首屏音乐播放器", order: 28, root: "task-thread-home", capabilities: ["ui:home-music", "music:playback"] }, Yn, et), Q(e, { id: "launcher-groups", title: "首页书签看板", order: 29, root: "launcher-groups", capabilities: ["ui:launcher-groups", "launcher:navigate"] }, er), Q(e, { id: "weather-widget", title: "首屏天气小部件", order: 39, root: "weather-body", capabilities: ["ui:weather-widget", "weather:read"] }, Gn), Q(e, { id: "github-workspace", title: "GitHub 独立页 Vue 工作台", order: 49, root: "vue-github-workspace-root", capabilities: ["ui:github-workspace"] }, Sh), Q(e, { id: "github-status", title: "GitHub 同步状态", order: 50, root: "vue-github-status-root", capabilities: ["ui:github-status", "github:sync-read"] }, Ip, Tn), Q(e, { id: "github-folders", title: "GitHub 文件夹导航", order: 55, root: "gh-folder-list", capabilities: ["ui:github-folders", "github:categorize-drop"] }, ts, Ln), Q(e, { id: "github-hero", title: "GitHub 分类摘要", order: 56, root: "gh-hero", capabilities: ["ui:github-summary", "github:actions"] }, os, In), Q(e, { id: "github-repositories", title: "GitHub 仓库列表", order: 57, root: "vue-github-repositories-root", capabilities: ["ui:github-repositories", "github:repository-actions", "github:paging"] }, hh, ht), Q(e, { id: "github-batch-bar", title: "GitHub Star 批量操作工具栏", order: 58, root: "gh-batch-bar", capabilities: ["ui:github-batch-bar", "github:batch-actions"] }, Ch, Xt), Q(e, { id: "tab-manager", spaOwned: !0, title: "独立标签页管理", order: 71, root: "vue-tab-manager-root", capabilities: ["ui:tab-manager", "tabs:explicit"] }, Th, On), Q(e, { id: "bookmark-menu", title: "书签上下文操作与备注菜单", order: 72, root: "vue-bookmark-menu-root", capabilities: ["ui:bookmark-menu", "bookmark:edit"] }, Lh, _i), Q(e, { id: "bookmark-panel", title: "浏览器书签侧边滑动视窗", order: 77, root: "vue-bookmark-panel-root", capabilities: ["ui:bookmark-panel", "bookmarks:panel"] }, Ih, Bo), Q(e, { id: "bookmark-folder-strip", spaOwned: !0, title: "顶栏书签快捷文件夹横条", order: 78, root: "vue-bookmark-folder-strip-root", capabilities: ["ui:bookmark-folder-strip", "bookmarks:strip"] }, null, bn), Q(e, { id: "settings-page", title: "独立设置页 Vue 工作台", order: 79, root: "vue-options-root", capabilities: ["ui:settings-page"] }, Mh), Q(e, { id: "settings-dialog", title: "全局设置中心视窗", order: 80, root: "vue-settings-dialog-root", capabilities: ["ui:settings-dialog", "settings:manage"] }, $h, Lt), Q(e, { id: "clock-settings-menu", spaOwned: !0, title: "中央时钟偏好配置菜单", order: 82, root: "vue-clock-settings-root", capabilities: ["ui:clock-settings", "clock:preference-edit"] }, Eh, St), Q(e, { id: "bili-theater-dialog", title: "Bilibili 沉浸剧场与评论区弹窗", order: 85, root: "vue-bili-theater-root", capabilities: ["ui:bili-theater", "bili:playback"] }, Ah, Jt), Q(e, { id: "bili-mini-player", title: "Bilibili 悬浮迷你播放器", order: 85, root: "vue-bili-mini-player-root", capabilities: ["ui:bili-mini-player", "bili:playback"] }, Wh), Q(e, { id: "aihot-viewer", spaOwned: !0, title: "AI HOT 资讯文章阅读器", order: 88, root: "vue-aihot-viewer-root", capabilities: ["ui:aihot-viewer", "viewer:aihot"] }, Nh, Ti), Q(e, { id: "nav-wheel", title: "辐射状快捷动作轮盘与悬浮球", order: 95, root: "vue-nav-wheel-root", capabilities: ["ui:nav-wheel", "nav:radial-menu"] }, Oh, we), Q(e, { id: "bili-message-panel", spaOwned: !0, title: "Bilibili 消息与互动通知中心", order: 102, root: "vue-bili-message-panel-root", capabilities: ["ui:bili-message-panel", "bili:messages"] }, Ph, _t), Q(e, { id: "bili-favorites", spaOwned: !0, title: "b站插件 Vue 外壳", order: 110, root: "vue-bili-favorites-root", capabilities: ["ui:bili-favorites-shell", "bilibili:favorites"] }, Bh, Mn), Q(e, { id: "aihot-feed", spaOwned: !0, title: "AI HOT 资讯流全功能聚合看板", order: 112, root: "vue-aihot-root", capabilities: ["ui:aihot-feed", "aihot:aggregate"] }, Dh, En), Q(e, { id: "github-trending", spaOwned: !0, title: "GitHub 趋势榜与热门流", order: 114, root: "vue-github-trending-root", capabilities: ["ui:github-trending", "github:trending"] }, Rh, An);
}
vr();
yr();
const Oo = ys(Ro);
Us(Ro, Oo);
Gs(Ro);
Hh(Oo);
(async () => {
  document.getElementById("vue-bili-favorites-root") && !document.getElementById("vue-spa-root") && await import("./bilibili-channel.service-HLuxp6Yy.js"), await xs(), await Oo.startEager(), rt.notifyBootReady(), setTimeout(() => {
    yn.loadBookmarks();
  }, 60);
})().catch((e) => console.error("[LogicWeaver] 页面启动失败", e));
window.addEventListener("pagehide", () => {
  Oo.stopAll();
}, { once: !0 });
export {
  Un as A,
  Ro as B,
  Ji as C,
  wu as D,
  kp as _,
  On as a,
  Zi as b,
  St as c,
  xm as d,
  Be as e,
  we as f,
  cc as g,
  Mi as h,
  to as i,
  Sm as j,
  Cm as k,
  gc as l,
  Xn as m,
  K as n,
  mc as o,
  dc as p,
  wc as q,
  hc as r,
  fc as s,
  To as t,
  vc as u,
  _p as v,
  he as w,
  Tm as x,
  mn as y,
  Me as z
};
