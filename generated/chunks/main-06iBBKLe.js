import { b as Ko, l as mi, a as fn, s as vs, c as bs, d as xe, e as Li, f as gn, g as mn, h as wn, i as Si, j as ae, k as ht, S as yn, u as Oe, m as ks, n as _s, o as Jt, p as xs, q as Cs } from "./drawer-store-Cu8pubvh.js";
import { t as d, c as it, o as vn, _ as Re, i as Ti, e as Ls } from "./_plugin-vue_export-helper-DKoq6ovA.js";
/* empty css                */
import { c as $i, r as ue, a as Dt, w as nt, b as X, d as he, o as je, e as _t, f as c, g as w, u as s, t as u, F as ee, h as n, i as be, j as W, k as G, n as ke, l as ne, T as Pt, m as lt, p as At, v as zo, q as se, s as re, x as mt, y as ro, z as wi, A as uo, B as Q, C as Bo, D as q, E as Ee, G as ho, H as bn, I as Ss, J as Ts, K as $s } from "./vendor-vue-DVLQ1yru.js";
import { n as de, a as wo } from "./store-DvlN-gKv.js";
import { s as Jo, b as Ri, a as Ms } from "./history-contract-DZ4kPpbK.js";
import { h as ot, i as Is, a as te } from "./store-D1uMDeke.js";
import { n as po, m as gt, f as wt, a as As, s as kn, b as Ft, c as yo } from "./store-C5iDRCtF.js";
import { c as Es, a as Ds, t as Ps, b as Ws, d as Ns, e as Os, f as Vt, g as Rs } from "./calendar.service-Bn4Brqnd.js";
import { g as _n, a as xn, b as Cn, c as bt, d as ao, e as Ge, f as Je, h as fe, i as Bs, j as Ot, k as Qt, l as Hs } from "./github.service-1tnSpGCn.js";
import { W as Ho, b as Fs } from "./wallpaper.service-Cn69TU4H.js";
import { w as Me, s as Mi, P as Vs, i as Fo, D as Qo, a as Bi, g as Ve, p as js, L as Ks, b as xt, c as zs, d as Zo, t as Hi, e as Gs, f as Us, h as Tt, l as Ln } from "./window-manager.store-6wO0iUxg.js";
import { s as Et } from "./store-CUPsZuVb.js";
import { b as lo, a as Sn, c as Ys, d as qs } from "./up-group-manager-store-BtVfuXiV.js";
import { b as Fi } from "./bilibili.service-Brip_1AT.js";
import { biliMiniPlayerController as Ao, biliMiniPlayerState as Xs } from "./mini-player-store-DqMg2jiL.js";
import { biliMessagePanelController as St, biliMessagePanelState as Js } from "./message-panel-store-D2ilw_qb.js";
import { r as Qs, a as Zt } from "./radio-player-DlgMjjFj.js";
import { s as Zs, a as er } from "./stickers.service-BYqOGVhW.js";
import { a as Ii, b as tr } from "./store-M4QWY57_.js";
import { w as Ct, h as or, r as yi } from "./storage-repo-CeKQXDMh.js";
import { a as Tn, b as ir } from "./aihot.service-CV84eQ5p.js";
import { g as $n, T as nr, i as sr, a as rr, b as ar, c as lr, G as cr, d as dr } from "./github-task-modal-store-DztqnQX2.js";
import { fullscreenCardsController as $t } from "./fullscreen-cards.store-CzyxH8u6.js";
import { l as $e, f as Vi } from "./launcher.service-ilizeZAp.js";
import { k as ur, m as pr } from "./core-utils-KTt-RZby.js";
import { s as hr } from "./runtime-protocol-C_r09aKr.js";
import { L as ji, a as Ki } from "./LauncherTileContent-D4HGARlL.js";
import { u as fr } from "./InlineEditStatus.vue_vue_type_style_index_0_scoped_c63d0c6d_lang-CjMccMCN.js";
import { d as tt } from "./resilient-async-component-sI72UIo6.js";
import { e as gr, C as mr } from "./CustomSelect-DQ2C6yAy.js";
import { g as wr, a as yr } from "./repo-detail-store-Dzg7hZWA.js";
import { r as vr } from "./workspace-search-BaISzuk7.js";
import { s as br } from "./search-rule-DjIbOqdf.js";
const kr = /^[a-z][a-z0-9]*(?:[.:-][a-z0-9]+)*$/;
function _r() {
  const e = /* @__PURE__ */ new Map(), t = /* @__PURE__ */ new Map();
  function o(a) {
    if (!a || !kr.test(a.id)) throw new TypeError(`Invalid command id: ${a?.id || ""}`);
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
    const x = t.get(a);
    return x ? (x.abort(), t.delete(a), !0) : !1;
  }
  async function r(a, x, I = "api") {
    const A = e.get(a);
    if (!A) throw new Error(`Unknown command: ${a}`);
    if (A.enabled && !A.enabled()) return;
    const f = A.concurrency || "replace";
    if (t.has(a)) {
      if (f === "drop") return;
      f === "replace" && i(a);
    }
    const T = new AbortController();
    f !== "parallel" && t.set(a, T);
    try {
      return await A.run(x, { signal: T.signal, source: I });
    } finally {
      t.get(a) === T && t.delete(a);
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
  function m() {
    return Object.freeze([...e.values()].map(l).sort((a, x) => a.category.localeCompare(x.category, "zh") || a.title.localeCompare(x.title, "zh")));
  }
  function v(a, x = 20) {
    const I = String(a || "").trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    if (!I.length) return m().slice(0, x);
    const A = [...e.values()].map((f) => {
      const T = l(f), g = T.title.toLocaleLowerCase(), p = `${T.id} ${g} ${T.category} ${T.description} ${T.keywords.join(" ")}`.toLocaleLowerCase();
      if (!I.every((C) => p.includes(C))) return null;
      let b = 0;
      for (const C of I)
        T.id === C ? b += 200 : T.id.startsWith(C) && (b += 120), g === C ? b += 160 : g.startsWith(C) ? b += 100 : g.includes(C) && (b += 60), T.keywords.some((D) => D.toLocaleLowerCase().startsWith(C)) && (b += 40);
      return { item: T, score: b };
    }).filter((f) => !!f);
    return A.sort((f, T) => T.score - f.score || f.item.title.localeCompare(T.item.title, "zh")), Object.freeze(A.slice(0, Math.max(1, x)).map((f) => f.item));
  }
  return Object.freeze({ register: o, execute: r, cancel: i, has: (a) => e.has(a), list: m, search: v });
}
const Go = _r(), xr = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
function Cr(e) {
  const t = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), r = /* @__PURE__ */ new Map();
  function l(f) {
    if (!f || !xr.test(f.id)) throw new TypeError(`Invalid feature id: ${f?.id || ""}`);
    if (!f.title?.trim() || typeof f.mount != "function") throw new TypeError(`Feature ${f.id} requires title and mount()`);
    if (t.has(f.id)) throw new Error(`Feature already registered: ${f.id}`);
    return t.set(f.id, Object.freeze({
      ...f,
      order: Number(f.order) || 100,
      eager: f.eager === !0,
      roots: Object.freeze([...f.roots || []]),
      capabilities: Object.freeze([...f.capabilities || []])
    })), () => {
      a(f.id), r.delete(f.id), t.delete(f.id);
    };
  }
  function m(f) {
    return typeof f == "function" ? f : f && typeof f.unmount == "function" ? () => f.unmount() : () => {
    };
  }
  function v(f) {
    if (o.has(f)) return Promise.resolve(o.get(f)?.cleanup);
    if (i.has(f)) return i.get(f);
    const T = t.get(f);
    if (!T) return Promise.reject(new Error(`Unknown feature: ${f}`));
    r.delete(f);
    const g = new AbortController(), p = Object.freeze({
      signal: g.signal,
      commands: e,
      getRoot: (C) => document.getElementById(C)
    }), b = Promise.resolve().then(() => T.mount(p)).then((C) => (i.delete(f), o.set(f, { cleanup: C, controller: g }), C), (C) => {
      throw i.delete(f), r.set(f, C), g.abort(), C;
    });
    return i.set(f, b), b;
  }
  async function a(f) {
    const T = i.get(f);
    if (T)
      try {
        await T;
      } catch {
        return;
      }
    const g = o.get(f);
    g && (o.delete(f), g.controller.abort(), await m(g.cleanup)());
  }
  async function x() {
    const f = typeof document < "u" && !!(document.getElementById("vue-spa-root") || document.getElementById("logicweaver-spa-root")), T = [...t.values()].filter((b) => !(!b.eager || !f && b.roots && b.roots.length > 0 && !b.roots.some((D) => !!document.getElementById(D)))).sort((b, C) => (b.order || 100) - (C.order || 100)), p = (await Promise.allSettled(T.map((b) => v(b.id)))).flatMap((b, C) => b.status === "rejected" ? [{ id: T[C].id, reason: b.reason }] : []);
    p.length && console.warn("LogicWeaver Vue features failed to mount", p);
  }
  async function I() {
    const f = [...o.keys()].reverse();
    await Promise.allSettled(f.map(a));
  }
  function A() {
    return Object.freeze([...t.values()].map((f) => Object.freeze({
      id: f.id,
      title: f.title,
      order: f.order || 100,
      eager: f.eager === !0,
      roots: Object.freeze([...f.roots || []]),
      capabilities: Object.freeze([...f.capabilities || []]),
      status: i.has(f.id) ? "mounting" : o.has(f.id) ? "mounted" : r.has(f.id) ? "failed" : "registered",
      error: r.has(f.id) ? String(r.get(f.id)?.message || r.get(f.id) || "Feature mount failed") : ""
    })).sort((f, T) => f.order - T.order));
  }
  return Object.freeze({ register: l, start: v, startEager: x, stop: a, stopAll: I, has: (f) => t.has(f), list: A });
}
const Lr = localStorage.getItem("startupAnimationStyle") || localStorage.getItem("logicweaverStartupStyle") || "endfield", zi = (() => {
  try {
    const e = localStorage.getItem("showStartupAnimation"), t = localStorage.getItem("logicweaverEndfieldLoader"), o = e ?? t;
    return o === "1" || o === "true";
  } catch {
    return !1;
  }
})(), K = ue({
  enabled: zi,
  style: Lr === "rhinelab" ? "rhinelab" : "endfield",
  renderedProgress: 4,
  targetProgress: 4,
  status: "CORE SHELL...",
  finished: !zi,
  exiting: !1,
  forced: !1
});
let qt = 0, Vo = 4, Mn = performance.now(), vi = 0, Eo = null, bi = !1;
function In(e) {
  const t = e - Mn, o = vi ? Math.min(1, t / vi) : 1, i = o * o * (3 - 2 * o);
  K.renderedProgress = Vo + (K.targetProgress - Vo) * i, o < 1 && !K.finished ? qt = requestAnimationFrame(In) : qt = 0;
}
function Do(e, t) {
  if (!K.enabled || K.finished) return;
  const o = Math.max(K.targetProgress, Math.max(4, Math.min(100, Number(e) || 4)));
  t && (K.status = t), Vo = K.renderedProgress, K.targetProgress = o, Mn = performance.now(), vi = Math.max(280, Math.min(920, 220 + Math.abs(o - Vo) * 7.5)), cancelAnimationFrame(qt), qt = requestAnimationFrame(In);
}
function Uo(e = "Ready", t = !1) {
  K.finished || (K.finished = !0, K.forced = t, K.status = e, K.targetProgress = 100, cancelAnimationFrame(qt), qt = 0, K.renderedProgress = 100, Eo?.(t));
}
function Sr(e = "KEYBOARD SKIP") {
  Uo(e, !0);
}
function Tr() {
  K.enabled || Uo("BOOT COMPLETE", !0);
}
function An() {
  !K.enabled || K.finished || bi || (bi = !0, Do(38, "INITIALIZING CORE SHELL..."), setTimeout(() => {
    K.finished || Do(76, "SYNTHESIZING RUNTIME...");
  }, 400), setTimeout(() => {
    K.finished || Do(100, K.style === "rhinelab" ? "ID CONFIRMED : JOYCE MOORE" : "TERRA LINK READY / 终端就绪");
  }, 900), setTimeout(() => {
    K.finished || Uo("BOOT COMPLETE / 首页就绪", !1);
  }, 1650));
}
async function $r() {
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
const Ue = Dt(K), ct = Object.freeze({
  update: Do,
  finish: Uo,
  skip: Sr,
  notifyBootReady: Tr,
  async playIntro(e) {
    if (e?.style && (K.style = e.style), typeof document < "u" && (document.documentElement.dataset.startupStyle = K.style, document.documentElement.classList.remove("skip-endfield-loader"), document.body.classList.add("is-starting")), K.enabled = !0, K.finished = !1, K.forced = !!e?.force, K.renderedProgress = 4, K.targetProgress = 4, bi = !1, typeof document < "u") {
      let t = document.getElementById("endfield-loader");
      if (!t) {
        t = document.createElement("div"), t.id = "endfield-loader", t.className = "endfield-loader notranslate", document.body.appendChild(t);
        const { default: o } = await import("./IntroAnimation-DFGdf9-p.js"), i = $i(o), r = () => {
          window.removeEventListener("logicweaver:intro-complete", r), i.unmount(), t?.remove(), document.body.classList.remove("is-starting");
        };
        window.addEventListener("logicweaver:intro-complete", r, { once: !0 }), i.mount(t);
      }
    }
    An();
  },
  get enabled() {
    return K.enabled;
  },
  get finished() {
    return K.finished;
  }
});
function Mr(e) {
  return Eo = e, K.finished && e(K.forced), () => {
    Eo === e && (Eo = null);
  };
}
const En = [
  { date: "今天", dayName: "周四", emoji: "🌤️", condition: "多云", highTemp: 26, lowTemp: 18, rainProb: 15 },
  { date: "明天", dayName: "周五", emoji: "⛅", condition: "阴天", highTemp: 24, lowTemp: 17, rainProb: 30 },
  { date: "后天", dayName: "周六", emoji: "🌧️", condition: "小雨", highTemp: 21, lowTemp: 16, rainProb: 75 },
  { date: "周日", dayName: "周日", emoji: "🌦️", condition: "阵雨", highTemp: 23, lowTemp: 15, rainProb: 45 },
  { date: "周一", dayName: "周一", emoji: "☀️", condition: "晴天", highTemp: 27, lowTemp: 18, rainProb: 10 },
  { date: "周二", dayName: "周二", emoji: "🌤️", condition: "多云", highTemp: 28, lowTemp: 19, rainProb: 15 },
  { date: "周三", dayName: "周三", emoji: "☀️", condition: "晴天", highTemp: 29, lowTemp: 20, rainProb: 5 }
], Dn = "lw_weather_snapshot_v1";
function Ir() {
  if (typeof window > "u" || typeof localStorage > "u") return null;
  try {
    const e = localStorage.getItem(Dn);
    if (!e) return null;
    const t = JSON.parse(e);
    if (t && t.data && t.data.currentTemp !== void 0)
      return {
        state: "ready",
        city: t.city || t.data.cityName || "",
        data: t.data,
        forecastDays: Array.isArray(t.forecastDays) && t.forecastDays.length ? t.forecastDays : En,
        detailInfo: t.detailInfo || null,
        updatedAt: t.savedAt || Date.now()
      };
  } catch {
  }
  return null;
}
function vo(e) {
  if (!(typeof window > "u" || typeof localStorage > "u"))
    try {
      e.data && localStorage.setItem(
        Dn,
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
const Ar = () => {
  const e = Ir();
  return {
    state: e?.state || "loading",
    city: e?.city || "",
    errorMessage: "",
    data: e?.data || null,
    updatedAt: e?.updatedAt || null,
    forecastModalOpen: !1,
    forecastDays: e?.forecastDays || En,
    detailInfo: e?.detailInfo || {
      humidity: "62%",
      wind: "东北风 2级",
      uvIndex: "中等 (4)",
      airQuality: "优 (32)"
    }
  };
}, R = ue(Ar());
let ei = null, ti = null;
const Xe = {
  get snapshot() {
    return Dt(R);
  },
  update(e) {
    Object.assign(R, e), vo(R);
  },
  unconfigured() {
    Object.assign(R, {
      state: "unconfigured",
      city: "",
      errorMessage: "",
      data: null,
      updatedAt: Date.now()
    });
  },
  loading(e = "") {
    if (R.data) {
      e && (R.city = e);
      return;
    }
    Object.assign(R, {
      state: "loading",
      city: e,
      errorMessage: "",
      updatedAt: Date.now()
    });
  },
  ready(e, t = "") {
    Object.assign(R, {
      state: "ready",
      city: t || e.cityName,
      errorMessage: "",
      data: e,
      updatedAt: Date.now()
    }), vo(R);
  },
  notFound(e = "") {
    Object.assign(R, {
      state: "not_found",
      city: e,
      errorMessage: `找不到城市「${e}」，右键可重新选择地点。`,
      data: null,
      updatedAt: Date.now()
    });
  },
  error(e = "天气加载失败，右键此处可重新选择地点。", t = "") {
    R.data || Object.assign(R, {
      state: "error",
      city: t,
      errorMessage: e,
      data: null,
      updatedAt: Date.now()
    });
  },
  openForecastModal(e) {
    e && (R.city = e), R.forecastModalOpen = !0;
  },
  closeForecastModal() {
    R.forecastModalOpen = !1;
  },
  setForecastDays(e) {
    R.forecastDays = Array.isArray(e) ? e.map((t) => ({
      dayName: t.dayName || t.day || "",
      date: t.date || "",
      emoji: t.emoji || "🌤️",
      condition: t.condition || t.text || "",
      rainProb: t.rainProb ?? 0,
      lowTemp: t.lowTemp ?? t.tempMin ?? 0,
      highTemp: t.highTemp ?? t.tempMax ?? 0
    })) : [], vo(R);
  },
  setDetailInfo(e) {
    R.detailInfo = { ...e }, vo(R);
  },
  applyCity(e) {
    typeof window < "u" && window.dispatchEvent(new CustomEvent("logicweaver:weather-city-selected", { detail: { city: e } })), this.refresh();
  },
  refresh() {
    ei ? ei() : typeof window < "u" && window.dispatchEvent(new CustomEvent("logicweaver:weather-refresh"));
  },
  changeLocation(e) {
    ti ? ti(e) : typeof window < "u" && window.dispatchEvent(new CustomEvent("logicweaver:weather-change-location", { detail: { clientX: e?.clientX, clientY: e?.clientY } }));
  },
  setRefreshAction(e) {
    ei = e;
  },
  setChangeLocationAction(e) {
    ti = e;
  }
}, Er = () => ({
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
}), le = ue(Er());
let oi = null;
const jt = {
  get snapshot() {
    return Dt(le);
  },
  update(e) {
    Object.assign(le, e);
  },
  updateTime(e, t, o, i) {
    le.timeText = e, le.secsText = t, le.greetingText = o, le.dateText = i, le.updatedAt = Date.now();
  },
  applyConfig(e) {
    e.fontFamily !== void 0 && (le.fontFamily = e.fontFamily), e.colorHex !== void 0 && (le.colorHex = e.colorHex), e.greetColor !== void 0 && (le.greetColor = e.greetColor), e.dateColor !== void 0 && (le.dateColor = e.dateColor), e.isBlack !== void 0 && (le.isBlack = e.isBlack), e.isCustomColor !== void 0 && (le.isCustomColor = e.isCustomColor), le.updatedAt = Date.now();
  },
  openSettings(e) {
    oi ? oi(e) : window.dispatchEvent(new CustomEvent("logicweaver:clock-open-settings", { detail: { clientX: e?.clientX, clientY: e?.clientY } }));
  },
  setOpenSettingsAction(e) {
    oi = e;
  }
}, bo = ue({
  avatarUrl: "assets/bilibili.svg",
  userName: "哔哩哔哩用户",
  buttonTitle: "通知中心"
}), Dr = () => ({
  mounted: !1,
  visible: !1,
  x: 0,
  y: 0,
  avatarUrl: "assets/bilibili.svg",
  userName: "用户"
}), at = ue(Dr());
let Ye = {};
const fo = {
  getSnapshot() {
    return Dt(at);
  },
  update(e) {
    Object.assign(at, e);
  },
  setMounted(e) {
    at.mounted = e;
  },
  open(e, t) {
    at.x = e, at.y = t, at.visible = !0;
    const o = document.getElementById("bili-profile-menu");
    o && (o.hidden = !1, o.style.left = `${Math.min(window.innerWidth - 205, e)}px`, o.style.top = `${Math.min(window.innerHeight - 150, t)}px`);
  },
  close() {
    at.visible = !1;
    const e = document.getElementById("bili-profile-menu");
    e && (e.hidden = !0);
  },
  trigger(e) {
    if (fo.close(), Ye.onAction) {
      Ye.onAction(e);
      return;
    }
    e === "messages" && Ye.showInfo ? Ye.showInfo() : e === "refresh" && Ye.refresh ? Ye.refresh() : e === "switch" && Ye.switchUser ? Ye.switchUser() : e === "web" && Ye.openWeb ? Ye.openWeb() : window.dispatchEvent(new CustomEvent("logicweaver:profile-menu-action", { detail: { action: e } }));
  },
  setActions(e) {
    Ye = { ...Ye, ...e };
  }
}, Pr = [
  { id: "ai", title: "AI 助手" },
  { id: "todoist", title: "Todoist" },
  { id: "stickers", title: "表情包" },
  { id: "calcom", title: "预约" },
  { id: "wallpaper", title: "壁纸库" }
], Wr = () => ({
  mounted: !1,
  visible: !1,
  items: [...Pr]
}), ii = ue(Wr());
let ko = {};
const Ai = {
  getSnapshot() {
    return Dt(ii);
  },
  update(e) {
    Object.assign(ii, e);
  },
  setMounted(e) {
    ii.mounted = e;
  },
  openWorkspace(e, t = !1) {
    if (ko.open) {
      ko.open(e);
      return;
    }
    const o = typeof window < "u" ? window : {};
    if (e === "todoist") {
      o.LogicWeaverTodoistMainWorkspace?.open(), o.LogicWeaverWindowTabs?.bringToFront("todoist");
      return;
    }
    if (e === "ai") {
      o.LogicWeaverAiDialog?.open();
      return;
    }
    const i = o.LogicWeaverWindowTabs;
    if (i?.open) {
      i.open(e);
      return;
    }
    const r = document.getElementById(`${e}-top-open`);
    r && !t ? r.click() : window.dispatchEvent(new CustomEvent("logicweaver:open-workspace", { detail: { id: e } }));
  },
  setActions(e) {
    ko = { ...ko, ...e };
  }
}, ni = ue({ visible: !1, pendingWrites: 0 });
async function Nr(e) {
  if (ni.pendingWrites) throw new Error("壁纸操作正在处理，未自动排队");
  ni.pendingWrites++;
  try {
    return await e();
  } finally {
    ni.pendingWrites--;
  }
}
const Gi = {
  openDialog() {
    Me.open("wallpaper");
  },
  closeDialog() {
    Me.close("wallpaper");
  },
  resetDefault() {
    return Nr(() => Ho.clearWallpaper());
  }
}, Ui = [
  { id: "mono", label: "极简等宽", font: "ui-monospace, 'SF Mono', 'JetBrains Mono', Menlo, Consolas, monospace", sample: "15:50:10" },
  { id: "sans", label: "现代无衬线", font: "-apple-system, BlinkMacSystemFont, 'Segoe UI Variable Display', 'Segoe UI', Roboto, 'PingFang SC', sans-serif", sample: "15:50:10" },
  { id: "din", label: "经典几何", font: "'DIN Alternate', 'DIN Pro', 'Franklin Gothic Medium', Futura, sans-serif", sample: "15:50:10" },
  { id: "digital", label: "数码管等宽", font: "'Courier New', Courier, monospace", sample: "15:50:10" },
  { id: "impact", label: "硬派力量", font: "Impact, 'Arial Black', 'Trebuchet MS', sans-serif", sample: "15:50:10" },
  { id: "serif", label: "典雅衬线", font: "'Playfair Display', Georgia, 'Times New Roman', serif", sample: "15:50:10" },
  { id: "rounded", label: "圆润亲和", font: "'Quicksand', 'Comic Sans MS', 'Segoe UI', sans-serif", sample: "15:50:10" }
], Yi = [
  { id: "white", label: "纯净皓白 (默认)", hex: "#ffffff" },
  { id: "black", label: "曜石极黑", hex: "#0f172a" },
  { id: "gold", label: "香槟金砂", hex: "#f59e0b" },
  { id: "cyan", label: "科技青蓝", hex: "#38bdf8" },
  { id: "emerald", label: "翡翠竹绿", hex: "#10b981" },
  { id: "rose", label: "淡雅樱粉", hex: "#fb7185" }
], bf = [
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
let si = null;
const Mt = {
  state: ge,
  setMounted(e) {
    ge.mounted = e;
  },
  onAction(e) {
    si = e;
  },
  dispatch(e, t) {
    if (si)
      return si(e, t);
  },
  open(e) {
    const i = typeof window < "u" ? window.innerWidth : 1280, r = typeof window < "u" ? window.innerHeight : 800, l = e?.clientX ?? e?.x ?? i / 2, m = e?.clientY ?? e?.y ?? r / 2, v = Math.max(12, Math.min(l - 40, i - 290 - 12)), a = Math.max(12, Math.min(m + 10, r - 420 - 12));
    ge.x = v, ge.y = a, ge.isOpen = !0, this.dispatch("open", { x: v, y: a });
  },
  close() {
    ge.isOpen = !1, this.dispatch("close");
  },
  setFont(e) {
    ge.font = e;
    const t = Ui.find((o) => o.id === e);
    if (t) {
      jt.applyConfig({ fontFamily: t.font });
      try {
        localStorage.setItem("lw_clock_font", e);
      } catch {
      }
    }
    this.dispatch("change", { font: e, color: ge.color, timezone: ge.timezone });
  },
  setColor(e) {
    ge.color = e;
    const t = Yi.find((o) => o.id === e);
    if (t) {
      jt.applyConfig({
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
        const i = Ui.find((r) => r.id === e);
        i && jt.applyConfig({ fontFamily: i.font });
      }
      const t = localStorage.getItem("lw_clock_color");
      if (t) {
        ge.color = t;
        const i = Yi.find((r) => r.id === t);
        i && jt.applyConfig({ colorHex: i.hex, greetColor: i.hex, dateColor: i.hex, isCustomColor: !0 });
      }
      const o = localStorage.getItem("lw_clock_tz");
      o && (ge.timezone = o);
    } catch {
    }
  },
  syncConfig(e) {
    e.font && (ge.font = e.font), e.color && (ge.color = e.color), e.timezone && (ge.timezone = e.timezone);
  }
}, oe = ue({
  mounted: !1,
  isOpen: !1,
  model: "gemini-3.6-flash",
  statusText: "就绪 · Google Gemini 3.6 Flash（极速 · 100万上下文）",
  authHidden: !0,
  authCode: "",
  authLink: "https://auth.openai.com/codex/device",
  messages: [],
  inputText: "",
  charCountText: "0 / 60,000 字符",
  isStreaming: !1,
  kwShelfHidden: !0,
  keywords: []
});
let ri = null, Po = !1;
async function Wo(e, t = {}) {
  if (e === "poll") return { state: "ready", model: oe.model };
  if (e === "connect") return { state: "ready", model: oe.model };
  throw new Error("旧版 AI 对话桥接已退役，请使用 Multica / AI 助手开启会话。");
}
function Pn(e) {
  if (!e) return;
  const t = {
    disconnected: "未连接",
    connecting: "正在连接…",
    login: "等待你在官方页面授权…",
    ready: "就绪",
    running: "正在生成…",
    failed: "请求失败"
  };
  let o = e.error;
  o || (e.state === "connecting" ? o = "正在连接本机 Codex 与 ChatGPT…" : e.state === "disconnected" ? o = "已待命（打开面板自动连接）" : e.authenticated ? o = `就绪 · ChatGPT ${e.plan || "已登录"}` : e.state === "ready" ? o = "就绪 · 尚未登录 ChatGPT" : o = t[e.state] || e.state), oe.statusText = o, oe.authHidden = !e.loginUrl, oe.authCode = e.loginCode || "", oe.authLink = e.loginUrl || "https://auth.openai.com/codex/device", oe.isStreaming = Po || e.busy || e.state === "running";
}
async function Or() {
  try {
    const e = await Wo("poll");
    Pn(e);
  } catch {
  }
}
async function Rr(e, t) {
  if (e === "open" || e === "connect")
    try {
      oe.statusText = "正在连接本机 Codex 与 ChatGPT…";
      const o = await Wo("connect");
      Pn(o);
    } catch (o) {
      oe.statusText = o?.message || "连接失败";
    }
  else if (e === "send" && t?.text) {
    const o = t.text;
    oe.messages.push({
      id: `msg-${Date.now()}`,
      role: "user",
      content: o
    }), oe.inputText = "", oe.isStreaming = !0, Po = !0;
    try {
      await Wo("send", { text: o }), await Or();
    } catch (i) {
      oe.statusText = i?.message || "发送失败";
    } finally {
      Po = !1, oe.isStreaming = !1;
    }
  } else if (e === "stop") {
    try {
      await Wo("stop");
    } catch {
    }
    oe.isStreaming = !1, Po = !1;
  }
}
const Ei = {
  state: oe,
  setMounted(e) {
    oe.mounted = e;
  },
  onAction(e) {
    ri = e;
  },
  dispatch(e, t) {
    if (ri)
      return ri(e, t);
    Rr(e, t);
  },
  open() {
    oe.isOpen = !0, this.dispatch("open");
  },
  close() {
    oe.isOpen = !1, this.dispatch("close");
  },
  newChat() {
    oe.messages = [], oe.inputText = "", oe.kwShelfHidden = !0, oe.keywords = [], this.dispatch("newChat");
  },
  send() {
    const e = oe.inputText.trim();
    !e || oe.isStreaming || this.dispatch("send", { text: e });
  },
  stop() {
    oe.isStreaming = !1, this.dispatch("stop");
  },
  extractKeywords() {
    this.dispatch("extractKeywords");
  },
  addSummaryPrompt() {
    this.dispatch("addSummaryPrompt");
  },
  copyChat() {
    this.dispatch("copyChat");
  },
  selectAllKeywords(e) {
    oe.keywords.forEach((t) => t.selected = e), this.dispatch("selectAllKeywords", { all: e });
  },
  toggleKeyword(e) {
    oe.keywords[e] && (oe.keywords[e].selected = !oe.keywords[e].selected, this.dispatch("toggleKeyword", { index: e, selected: oe.keywords[e].selected }));
  },
  deepDiveKeywords() {
    const e = oe.keywords.filter((t) => t.selected).map((t) => t.text);
    this.dispatch("deepDiveKeywords", { selected: e });
  }
}, ai = ue({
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
}), _o = /* @__PURE__ */ new Set(), Br = {
  state: ai,
  open(e) {
    Object.assign(ai, e, { open: !0 });
  },
  update(e) {
    Object.assign(ai, e);
  },
  close() {
    _o.forEach((e) => e("close"));
  },
  save(e) {
    _o.forEach((t) => t("save", e));
  },
  onAction(e) {
    return _o.add(e), () => _o.delete(e);
  }
}, No = ue({ isOpen: !1 }), Wn = {
  state: No,
  open() {
    No.isOpen = !0;
  },
  close() {
    No.isOpen = !1;
  }
}, li = "biliProfileCacheV1", pt = "biliLocallyKnownMessageIdsV1", xo = "biliMessageUserCacheV1", eo = "githubKnownReleaseVersionsV1", Co = "customNewtabAvatar", qi = "biliToastKnownCountsV1";
class Hr {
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
    !t?.repository || !t?.version || (this.githubKnownVersions[t.repository] = t.version, await Ct({ [eo]: this.githubKnownVersions }), this.notifyGitHubListeners());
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
      let m = Array.isArray(this.locallyKnownIds?.[r]) ? this.locallyKnownIds[r] : [];
      l < m.length && (m = [], this.locallyKnownIds[r] = [], o = !0), t[r] = Math.max(0, l - m.length);
    }), o && Ct({ [pt]: this.locallyKnownIds }).catch(() => {
    }), t;
  }
  markKnown(t, o, i) {
    this.locallyKnownIds[t] || (this.locallyKnownIds[t] = []);
    let r = !1;
    o && !this.locallyKnownIds[t].includes(o) && (this.locallyKnownIds[t].push(o), r = !0), i && !this.locallyKnownIds[t].includes(i) && (this.locallyKnownIds[t].push(i), r = !0), r && Ct({ [pt]: this.locallyKnownIds }).catch(() => {
    }), this.applyBiliProfile(this.profile, this.unread);
  }
  markAllKnown(t, o = []) {
    this.locallyKnownIds[t] || (this.locallyKnownIds[t] = []);
    const i = new Set(this.locallyKnownIds[t]);
    for (const l of o) l && i.add(l);
    const r = Math.max(0, Number(this.unread?.[t] || 0));
    if (i.size < r) {
      const l = r - i.size;
      for (let m = 0; m < l; m++) i.add(`__pad_${Date.now()}_${m}`);
    }
    this.locallyKnownIds[t] = Array.from(i), Ct({ [pt]: this.locallyKnownIds }).catch(() => {
    }), this.applyBiliProfile(this.profile, this.unread);
  }
  applyBiliProfile(t, o = {}) {
    this.profile = t || null, this.unread = o || {};
    const r = this.customAvatar || String(t?.face || "assets/bilibili.svg").replace(/^http:/, "https:"), l = this.getVisibleUnread();
    if (bo.avatarUrl = r, bo.userName = t?.uname || "哔哩哔哩用户", bo.buttonTitle = "通知中心", at.avatarUrl = r, at.userName = t?.uname || "用户", at.mid = t?.mid, typeof document < "u") {
      const m = document.getElementById("bili-profile-avatar");
      m && (m.src = r);
      const v = document.getElementById("bili-profile-button");
      v && (v.title = bo.buttonTitle);
    }
    St.updateState({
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
        const i = {
          mid: o.data.mid,
          uname: o.data.uname,
          face: o.data.face
        }, [r, l, m] = await Promise.allSettled([
          fetch("https://api.bilibili.com/x/msgfeed/unread?build=0&mobi_app=web", { credentials: "include" }).then((T) => T.json()),
          fetch("https://api.vc.bilibili.com/x/im/web/msgfeed/unread", { credentials: "include" }).then((T) => T.json()),
          fetch("https://api.vc.bilibili.com/session_svr/v1/session_svr/single_unread", { credentials: "include" }).then((T) => T.json())
        ]), v = r.status === "fulfilled" ? r.value?.data || {} : {}, a = l.status === "fulfilled" ? l.value?.data || {} : {}, x = m.status === "fulfilled" ? m.value?.data || {} : {}, I = Number(a.at || 0), A = a.reply != null ? Number(a.reply || 0) : Math.max(0, Number(a.recv_reply || 0) - I), f = {
          reply: Math.max(Number(v.reply || 0), A),
          at: Math.max(Number(v.at || 0), I),
          like: Math.max(
            Number(v.like || v.praise || 0),
            Number(a.like || a.recv_like || 0)
          ),
          system: Math.max(Number(v.sys_msg || v.system || 0), Number(a.sys_msg || 0)),
          private: Number(
            v.chat || a.chat || Number(x.follow_unread || 0) + Number(x.unfollow_unread || 0) + Number(x.dustbin_push_msg || 0)
          )
        };
        this.applyBiliProfile(i, f), await Ct({ [li]: { profile: i, unread: f, savedAt: Date.now() } }), this.checkAndNotifyBiliInteractions(f);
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
      this.biliToastKnownCounts = { ...o }, Ct({ [qi]: this.biliToastKnownCounts }).catch(() => {
      });
      return;
    }
    const i = o.private - Number(this.biliToastKnownCounts.private || 0);
    o.like - Number(this.biliToastKnownCounts.like || 0);
    const r = o.reply - Number(this.biliToastKnownCounts.reply || 0), l = o.at - Number(this.biliToastKnownCounts.at || 0);
    o.system - Number(this.biliToastKnownCounts.system || 0), this.biliToastKnownCounts = { ...o }, Ct({ [qi]: this.biliToastKnownCounts }).catch(() => {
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
        St.openPanel();
      }
    }), r > 0 && de.show({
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
        St.openPanel();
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
        St.openPanel();
      }
    });
  }
  init() {
    this.initialized || (this.initialized = !0, fo.setActions({
      onAction: async (t) => {
        if (t === "messages")
          po.open();
        else if (t === "tabs")
          Wn.open();
        else if (t === "refresh")
          await this.refreshBiliProfile();
        else if (t === "switch")
          typeof chrome < "u" && chrome?.tabs?.create ? chrome.tabs.create({ url: "https://passport.bilibili.com/login?gourl=https%3A%2F%2Fwww.bilibili.com%2F", active: !0 }) : window.open("https://passport.bilibili.com/login?gourl=https%3A%2F%2Fwww.bilibili.com%2F", "_blank");
        else if (t === "web") {
          const o = this.profile?.mid, i = o ? `https://space.bilibili.com/${o}` : "https://www.bilibili.com/";
          typeof chrome < "u" && chrome?.tabs?.create ? chrome.tabs.create({ url: i, active: !0 }) : window.open(i, "_blank");
        }
      }
    }), or() && (yi([
      li,
      pt,
      xo,
      eo,
      Co
    ]).then((t) => {
      this.customAvatar = t[Co] || "", this.locallyKnownIds = t[pt] && typeof t[pt] == "object" ? t[pt] : {}, this.userCache = t[xo] && typeof t[xo] == "object" ? t[xo] : {}, this.githubKnownVersions = t[eo] && typeof t[eo] == "object" ? t[eo] : {};
      const o = t[li];
      o?.profile ? this.applyBiliProfile(o.profile, o.unread || {}) : this.applyBiliProfile(null, {});
    }).catch(() => {
    }), chrome.storage.onChanged && chrome.storage.onChanged.addListener((t, o) => {
      o === "local" && (t[Co] && (this.customAvatar = t[Co].newValue || "", this.applyBiliProfile(this.profile, this.unread)), t[pt] && (this.locallyKnownIds = t[pt].newValue || {}, this.applyBiliProfile(this.profile, this.unread)));
    })), St.onAction((t, o) => {
      t === "mark-known" ? this.markKnown(o.kind, o.id, o.talkerId) : t === "mark-all-known" && this.markAllKnown(o.kind, o.ids);
    }), this.refreshBiliProfile(), setTimeout(() => {
      this.loadGitHubUpdates();
    }, 3500));
  }
}
const Xi = new Hr(), ie = ue({ open: !1, loading: !1, error: "", mid: "", name: "", face: "", sign: "", followed: !1, submitting: !1, left: 12, top: 12, videos: [] });
let Lo = null;
const Oo = {
  state: ie,
  open(e, t) {
    Lo = t, Object.assign(ie, { open: !0, loading: !0, error: "", submitting: !1, videos: [] }, e);
  },
  update(e) {
    Object.assign(ie, e);
  },
  close() {
    ie.submitting || (ie.open = !1, Lo = null);
  },
  async toggleFollow() {
    if (!(!Lo || ie.submitting)) {
      ie.submitting = !0;
      try {
        const e = !ie.followed;
        await Lo(e) && (ie.followed = e);
      } finally {
        ie.submitting = !1;
      }
    }
  }
}, Nn = {}, Ji = /* @__PURE__ */ new Set();
function On() {
  return new Proxy(Nn, {
    get(e, t) {
      return t === "get" ? (o) => e[o] : t === "list" ? () => {
        const o = {};
        for (const [i, r] of Object.entries(e))
          o[i] = r?.state ?? r;
        return o;
      } : t === "snapshot" ? () => {
        const o = {};
        for (const [i, r] of Object.entries(e)) {
          const l = r?.history || [];
          o[i] = {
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
        for (const [i, r] of Object.entries(e)) {
          const l = r?.history || [];
          o.machines[i] = {
            state: r?.state ?? r,
            historyCount: l.length,
            history: [...l]
          };
        }
        return o;
      } : t === "subscribeAll" ? (o) => (Ji.add(o), () => {
        Ji.delete(o);
      }) : e[t];
    }
  });
}
function Qi(e, t) {
  Nn[e] = t, typeof window < "u" && (window.__TAB_MACHINES__ = On());
}
function Fr() {
  return On();
}
const ki = () => ({
  icon: "🧭",
  title: "快捷轮盘",
  desc: "移动鼠标选择",
  active: !1
}), Di = () => ({
  visible: !1,
  wedgePath: "",
  arcPath: "",
  line1: { x1: 0, y1: 0, x2: 0, y2: 0 },
  line2: { x1: 0, y1: 0, x2: 0, y2: 0 }
}), j = ue({
  mounted: !1,
  isOpen: !1,
  isExpanded: !1,
  mode: "main",
  ballPosition: { x: 0, y: 0 },
  hub: ki(),
  activeSectorId: null,
  sectors: [],
  beam: Di()
});
let Zi = null;
function Vr(e, t) {
  if (typeof e != "number" || !t)
    return Di();
  const o = 160, i = 160, r = 26, l = 154, m = 360 / t, v = e - m / 2, a = e + m / 2, x = v * Math.PI / 180, I = a * Math.PI / 180, A = o + r * Math.cos(x), f = i + r * Math.sin(x), T = o + l * Math.cos(x), g = i + l * Math.sin(x), p = o + r * Math.cos(I), b = i + r * Math.sin(I), C = o + l * Math.cos(I), D = i + l * Math.sin(I), S = m > 180 ? 1 : 0, B = `M ${A.toFixed(1)} ${f.toFixed(1)} L ${T.toFixed(1)} ${g.toFixed(1)} A ${l} ${l} 0 ${S} 1 ${C.toFixed(1)} ${D.toFixed(1)} L ${p.toFixed(1)} ${b.toFixed(1)} A ${r} ${r} 0 ${S} 0 ${A.toFixed(1)} ${f.toFixed(1)} Z`, V = `M ${T.toFixed(1)} ${g.toFixed(1)} A ${l} ${l} 0 ${S} 1 ${C.toFixed(1)} ${D.toFixed(1)}`;
  return {
    visible: !0,
    wedgePath: B,
    arcPath: V,
    line1: {
      x1: parseFloat(A.toFixed(1)),
      y1: parseFloat(f.toFixed(1)),
      x2: parseFloat(T.toFixed(1)),
      y2: parseFloat(g.toFixed(1))
    },
    line2: {
      x1: parseFloat(p.toFixed(1)),
      y1: parseFloat(b.toFixed(1)),
      x2: parseFloat(C.toFixed(1)),
      y2: parseFloat(D.toFixed(1))
    }
  };
}
const me = {
  get state() {
    return j;
  },
  getSnapshot() {
    return Dt(j);
  },
  setMounted(e) {
    j.mounted = e;
  },
  setBallPosition(e, t) {
    j.ballPosition.x = e, j.ballPosition.y = t;
  },
  setVisibility(e) {
    j.isOpen = e;
  },
  setHub(e) {
    e ? j.hub = {
      icon: e.icon || "🧭",
      title: e.title || "快捷轮盘",
      desc: e.desc || "移动鼠标选择",
      active: !!e.active
    } : j.hub = ki();
  },
  setBeam(e, t) {
    j.beam = Vr(e, t);
  },
  setActiveSector(e) {
    j.activeSectorId = e;
  },
  setSectors(e) {
    j.sectors = [...e];
  },
  expand(e, t, o = "main") {
    j.isOpen = !0, j.isExpanded = !0, j.mode = o, typeof e == "number" && typeof t == "number" && this.setBallPosition(e, t);
  },
  collapse() {
    j.isExpanded = !1, j.mode = "main", j.activeSectorId = null, j.beam = Di(), j.hub = ki();
  },
  setWheelMode(e) {
    j.mode = e;
  },
  setActionHandler(e) {
    Zi = e;
  },
  dispatch(e, t) {
    Zi?.(e, t);
  }
}, Rn = [
  { id: "daily-bilibili", title: "b站插件", desc: "B站收藏夹与追番视频", icon: "assets/bilibili.svg" },
  { id: "daily-aihot", title: "ai hot插件", desc: "全网 AI 与前沿科技资讯", icon: "assets/nav-aihot.svg" },
  { id: "folder", title: "常用网站", desc: "点击展开快捷网站子轮盘", icon: "assets/nav-folder.svg", mode: "shortcuts" },
  { id: "card-github", title: "github插件", desc: "GitHub 趋势与星标项目", icon: "assets/nav-github.svg" },
  { id: "launcher", title: "首页", desc: "返回主屏常用应用台", icon: "assets/nav-home.svg" }
];
function jr() {
  return Rn.filter((e) => e.mode || e.id === "launcher" || Fo(e.id));
}
function Kr() {
  return Vs.filter((e) => e.kind === "module" && Fo(e.id)).map((e) => ({
    id: e.id,
    title: e.title,
    desc: e.isDev ? "已启用的实验性组件" : e.categoryLabel,
    icon: e.icon || e.emoji || "🧩",
    tool: e.id
  }));
}
function en() {
  j.isExpanded && Ze();
}
let _i = [], co = Rn, ft = { x: 400, y: 300 }, Bn = !1, to = !1, ci = null, oo = null, Qe = !1;
const zr = ue(/* @__PURE__ */ new Set()), Gr = /* @__PURE__ */ new Map();
function kt() {
  return globalThis.chrome?.storage;
}
function Hn(e, t) {
  const o = j.isExpanded ? 160 : 24;
  me.setBallPosition(
    Math.max(o + 8, Math.min(window.innerWidth - o - 8, e)),
    Math.max(o + 8, Math.min(window.innerHeight - o - 8, t))
  );
}
function Ze() {
  const e = j.mode;
  let t = [];
  e === "shortcuts" && (t = [..._i], t.push({
    id: "toggle-edit-shortcuts",
    title: Qe ? d("navwheel.finishEdit") : d("navwheel.editSites"),
    desc: Qe ? d("navwheel.finishEditDesc") : d("navwheel.editSitesDesc"),
    icon: Qe ? "✅" : "✏️"
  })), co = e === "tools" ? Kr() : e === "shortcuts" ? [
    ...t,
    { id: "back-to-main", title: d("navwheel.back"), desc: d("navwheel.backDesc"), icon: "🔙", mode: "main" }
  ] : jr();
  const o = co.length, i = o > 12 ? 118 : o > 9 ? 114 : 110, r = o > 12 ? 46 : o > 9 ? 50 : 56;
  me.setSectors(co.map((l, m) => {
    const v = -90 + 360 / o * m, a = v * Math.PI / 180;
    return {
      id: l.id,
      title: l.title,
      desc: l.desc,
      icon: l.icon,
      angleDeg: v,
      x: Math.round(160 + Math.cos(a) * i),
      y: Math.round(160 + Math.sin(a) * i),
      size: r,
      isShortcut: !!l.url
    };
  })), me.setWheelMode(e), me.setActiveSector(null), me.setBeam(null, 0), me.setHub(e === "shortcuts" ? Qe ? { icon: "✏️", title: d("navwheel.editing") } : { icon: "🔙", title: d("navwheel.shortcuts") } : e === "tools" ? { icon: "🧰", title: d("navwheel.tools") } : null);
}
function jo(e) {
  j.mode = e, Ze();
}
function It() {
  me.collapse(), Hn(j.ballPosition.x, j.ballPosition.y), me.setVisibility(Bn);
}
function Bt(e = j.ballPosition.x, t = j.ballPosition.y, o = "main") {
  me.expand(void 0, void 0, o), Hn(e, t), Ze(), me.setVisibility(!0);
}
function Ur(e) {
  if (e.id === "toggle-edit-shortcuts") {
    Fn();
    return;
  }
  if (Qe && e.url) {
    de.show({
      appName: d("navwheel.appName"),
      title: d("navwheel.editingNotice"),
      message: d("navwheel.editingHint"),
      duration: 2500
    });
    return;
  }
  if (!(e.tool && !Fo(e.tool) || !e.url && !e.mode && e.id !== "launcher" && !Fo(e.id))) {
    if (e.mode) {
      jo(e.mode);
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
    e.id === "launcher" ? (typeof window < "u" && window.scrollTo({ top: 0, left: 0, behavior: "instant" }), $t.exit(), document.body && (document.body.dataset.page = "home")) : $t.enter(e.id);
  }
}
function Fn() {
  Qe = !Qe, Qe ? (de.show({
    appName: d("navwheel.appName"),
    title: d("navwheel.enterEditMode"),
    message: d("navwheel.editModeDesc"),
    duration: 5e3
  }), Ze()) : (de.show({
    appName: d("navwheel.appName"),
    title: d("navwheel.editDone"),
    message: d("navwheel.editSaved"),
    duration: 2e3
  }), Ze());
}
async function Yr(e) {
  if (!Qe || !e || !e.url) return !1;
  try {
    const t = await kt()?.local?.get(["siteShelfLinks", "logicweaverNavWheelShortcutsV1"]), o = Array.isArray(t?.siteShelfLinks) ? t.siteShelfLinks : Array.isArray(t?.logicweaverNavWheelShortcutsV1) ? t.logicweaverNavWheelShortcutsV1 : [], i = o.findIndex((m) => m.url === e.url);
    if (i >= 0) {
      const m = o.filter((v, a) => a !== i);
      return await kt()?.local?.set({ siteShelfLinks: m, logicweaverNavWheelShortcutsV1: m }), await Pe.loadShortcuts(), Ze(), de.show({
        appName: d("navwheel.appName"),
        title: d("navwheel.removedNotice"),
        message: d("navwheel.removedSite", { name: e.title || e.url }),
        duration: 2e3
      }), !0;
    }
    if (o.length >= 12)
      return de.show({
        appName: d("navwheel.appName"),
        title: d("navwheel.limitTitle"),
        message: d("navwheel.maxLimitNotice"),
        duration: 2500
      }), !0;
    const r = {
      id: String(e.id || `wheel-${Date.now()}`),
      title: e.title || d("navwheel.site"),
      url: e.url,
      icon: e.icon || "",
      customIcon: e.customIcon || ""
    }, l = [...o, r];
    return await kt()?.local?.set({ siteShelfLinks: l, logicweaverNavWheelShortcutsV1: l }), await Pe.loadShortcuts(), Ze(), de.show({
      appName: d("navwheel.appName"),
      title: d("navwheel.addedTitle"),
      message: d("navwheel.addedNotice", { name: r.title }),
      duration: 2500
    }), !0;
  } catch (t) {
    return console.warn("[NavWheel] 即时处理快捷方式失败", t), !1;
  }
}
async function qr(e) {
  try {
    const t = await kt()?.local?.get(["siteShelfLinks", "logicweaverNavWheelShortcutsV1"]), o = Array.isArray(t?.siteShelfLinks) ? t.siteShelfLinks : Array.isArray(t?.logicweaverNavWheelShortcutsV1) ? t.logicweaverNavWheelShortcutsV1 : [], i = o.find((l) => String(l.id) === String(e)), r = o.filter((l) => String(l.id) !== String(e));
    await kt()?.local?.set({ siteShelfLinks: r, logicweaverNavWheelShortcutsV1: r }), await Pe.loadShortcuts(), Ze(), i && de.show({
      appName: d("navwheel.appName"),
      title: d("navwheel.removedNotice"),
      message: d("navwheel.removedSite", { name: i.title || d("navwheel.site") }),
      duration: 2500
    });
  } catch (t) {
    console.warn("[NavWheel] 删除快捷方式失败", t);
  }
}
function tn(e) {
  ft = { x: e.clientX, y: e.clientY };
}
function on(e) {
  e.button === 1 && (e.preventDefault(), e.stopPropagation(), ft = { x: e.clientX, y: e.clientY }, j.isExpanded ? It() : Bt(e.clientX, e.clientY));
}
function nn(e) {
  e.button === 1 && e.preventDefault();
}
function sn(e) {
  if (e.key === "Escape") {
    if (Qe) {
      e.preventDefault(), e.stopPropagation(), Qe = !1, zr.clear(), Gr.clear(), Ze(), de.show({
        appName: d("navwheel.appName"),
        title: d("navwheel.exitedEditing"),
        duration: 1500
      });
      return;
    }
    if (!j.isExpanded || Mi.active) return;
    e.preventDefault(), e.stopPropagation(), j.mode === "shortcuts" ? jo("main") : It();
  }
}
function Xr(e) {
  try {
    const t = globalThis.chrome;
    if (typeof t?.runtime?.getURL == "function")
      return t.runtime.getURL("_favicon/?pageUrl=" + encodeURIComponent(e) + "&size=64");
  } catch {
  }
  return "";
}
function Jr(e) {
  const t = e.customIcon || e.icon;
  if (t && typeof t == "string" && !/google\.com\/s2\/favicons|icons\.duckduckgo/i.test(t))
    return t;
  if (e.url) {
    const o = $e.getCachedIcon(e.url);
    if (o) return o;
    const i = Xr(e.url);
    if (i) return i;
  }
  return e.icon || "🔗";
}
const Pe = {
  async start() {
    if (!to) {
      to = !0, ci = nt(it, () => {
        j.isExpanded && Ze();
      }), ft = { x: Math.round(window.innerWidth / 2), y: Math.round(window.innerHeight / 2) }, me.setActionHandler((e, t) => {
        if (e === "hub:click")
          j.isExpanded ? j.mode === "shortcuts" ? jo("main") : It() : Bt();
        else if (e === "sector:click" || e === "container:click") {
          const o = co.find((i) => i.id === t?.id || e === "container:click" && i.id === j.activeSectorId);
          o && Ur(o);
        } else if (e === "sector:hover") {
          const o = j.sectors.find((i) => i.id === t?.id);
          o && (me.setHub({ icon: o.icon, title: o.title, desc: o.desc, active: !0 }), me.setActiveSector(o.id), me.setBeam(o.angleDeg, co.length));
        } else e === "sector:leave" && (me.setActiveSector(null), me.setBeam(null, 0), me.setHub(j.mode === "shortcuts" ? { icon: "🔙", title: d("navwheel.shortcuts") } : j.mode === "tools" ? { icon: "🧰", title: d("navwheel.tools") } : null));
      }), window.addEventListener("logicweaver:dock-modules-changed", en), window.addEventListener("pointermove", tn, { passive: !0 }), window.addEventListener("mousedown", on, !0), window.addEventListener("auxclick", nn, !0), window.addEventListener("keydown", sn, !0), oo = (e, t) => {
        t === "local" && (e.siteShelfLinks || e.logicweaverNavWheelShortcutsV1) && this.loadShortcuts();
      }, kt()?.onChanged?.addListener(oo);
      try {
        if (!to) return;
        Bn = !1, me.setVisibility(!1);
      } catch {
      }
      await this.loadShortcuts(), Ze();
    }
  },
  stop() {
    to = !1, ci?.(), ci = null, me.setActionHandler(null), window.removeEventListener("logicweaver:dock-modules-changed", en), window.removeEventListener("pointermove", tn), window.removeEventListener("mousedown", on, !0), window.removeEventListener("auxclick", nn, !0), window.removeEventListener("keydown", sn, !0), oo && kt()?.onChanged?.removeListener(oo), oo = null;
  },
  async loadShortcuts() {
    try {
      const e = await kt()?.local?.get(["siteShelfLinks", "logicweaverNavWheelShortcutsV1"]);
      if (!to) return;
      const t = e?.siteShelfLinks?.length ? e.siteShelfLinks : e?.logicweaverNavWheelShortcutsV1;
      _i = (Array.isArray(t) ? t : []).map((o, i) => ({
        id: String(o.id || `wheel-${i}`),
        title: String(o.title || o.url || d("navwheel.site")),
        desc: String(o.url || ""),
        url: String(o.url || ""),
        icon: Jr(o)
      })), j.mode === "shortcuts" && Ze();
    } catch (e) {
      console.warn("[NavWheel] 读取快捷方式失败", e);
    }
  },
  open(e, t) {
    Bt(e ?? ft.x, t ?? ft.y);
  },
  close: It,
  get isEditingShortcuts() {
    return Qe;
  },
  isLinkInWheel(e) {
    return e ? _i.some((t) => t.url === e) : !1;
  },
  toggleEditingShortcuts: Fn,
  handleLinkSelection: Yr,
  removeShortcut: qr,
  toggle(e = !1) {
    j.isExpanded ? It() : e ? Bt(ft.x, ft.y) : Bt();
  },
  toggleTools(e = !0) {
    j.isExpanded && j.mode === "tools" ? It() : Bt(
      e ? ft.x : j.ballPosition.x,
      e ? ft.y : j.ballPosition.y,
      "tools"
    );
  },
  setMode(e) {
    jo(e);
  }
};
class Kt {
  constructor() {
    this.activeShortcuts = { ...Qo }, this.isListenerBound = !1, this.storageListenerBound = !1, this.shortcutReadVersion = 0, this.initShortcuts();
  }
  static getInstance() {
    return Kt.instance || (Kt.instance = new Kt()), Kt.instance;
  }
  getShortcuts() {
    return { ...this.activeShortcuts };
  }
  async setShortcut(t, o) {
    if (typeof t != "string" || !t || typeof o != "string")
      throw new Error("快捷键参数无效，未保存");
    if (typeof chrome > "u" || !chrome.storage?.local)
      throw new Error("快捷键存储不可用，未保存");
    const { optionsService: i, SHORTCUT_STORAGE_KEY: r } = await import("./options.service-CS43QBYb.js").then((I) => I.b), m = (await yi(r))[r], v = { ...m || {}, [t]: o }, a = this.shortcutReadVersion, x = await i.saveSettings(
      { [r]: v },
      { [r]: m }
    );
    a === this.shortcutReadVersion && (++this.shortcutReadVersion, this.applyShortcutOverrides(x[r]));
  }
  applyShortcutOverrides(t) {
    const o = t && typeof t == "object" && !Array.isArray(t) ? Object.entries(t).filter((i) => Object.prototype.hasOwnProperty.call(Qo, i[0]) && typeof i[1] == "string") : [];
    this.activeShortcuts = { ...Qo, ...Object.fromEntries(o) };
  }
  async initShortcuts() {
    if (!(typeof chrome > "u" || !chrome.storage?.local))
      try {
        !this.storageListenerBound && chrome.storage?.onChanged?.addListener && (chrome.storage.onChanged.addListener((i, r) => {
          r === "local" && Object.prototype.hasOwnProperty.call(i, "customShortcuts") && (++this.shortcutReadVersion, this.applyShortcutOverrides(i.customShortcuts.newValue));
        }), this.storageListenerBound = !0);
        const t = ++this.shortcutReadVersion, o = await yi("customShortcuts");
        t === this.shortcutReadVersion && this.applyShortcutOverrides(o?.customShortcuts);
      } catch {
      }
  }
  /**
   * 分发触发指定工具的快捷动作
   */
  triggerToolShortcut(t) {
    if (!t || !Bi(t)) return !1;
    if (Ve(t))
      return Me.handleToolClick(t), !0;
    switch (t) {
      case "bookmarks":
        return Ko.toggle(), !0;
      case "settings":
        return Et.open(), !0;
      case "nav-wheel":
        return Pe.toggle(!0), !0;
      case "toolbox":
        return Pe.toggleTools(!0), !0;
      case "search": {
        if (Et.state.isOpen && Et.close(), typeof document < "u") {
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
        if (Mi.active || t.defaultPrevented || t.isComposing || t.repeat || t.target && (t.target.matches("input, textarea, select") || t.target.isContentEditable) && !t.altKey && !t.ctrlKey && !t.metaKey)
          return;
        const i = js(t);
        if (!i) return;
        const r = i.toLowerCase();
        for (const [l, m] of Object.entries(this.activeShortcuts))
          if (!(!m || !Bi(l)) && m.toLowerCase().replace(/^cmd\+/, "meta+") === r) {
            t.preventDefault(), t.stopPropagation(), this.triggerToolShortcut(l);
            break;
          }
      },
      !0
    ));
  }
}
const xi = Kt.getInstance();
class zt {
  constructor() {
    this._isVisible = X(typeof document < "u" ? !document.hidden : !0), this.callbacks = /* @__PURE__ */ new Set(), this.activeIntervals = /* @__PURE__ */ new Set(), typeof document < "u" && document.addEventListener("visibilitychange", () => {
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
    return zt.instance || (zt.instance = new zt()), zt.instance;
  }
  get isVisible() {
    return Dt(this._isVisible);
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
const Qr = zt.getInstance(), rn = [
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
function So(e) {
  return e === 0 ? { emoji: "☀️", label: d("weather.condition.clear") } : e <= 2 ? { emoji: "🌤️", label: d("weather.condition.mainlyClear") } : e === 3 ? { emoji: "☁️", label: d("weather.condition.cloudy") } : e === 45 || e === 48 ? { emoji: "🌫️", label: d("weather.condition.fog") } : e >= 51 && e <= 57 ? { emoji: "🌦️", label: d("weather.condition.drizzle") } : e >= 61 && e <= 67 ? { emoji: "🌧️", label: d("weather.condition.rain") } : e >= 71 && e <= 77 ? { emoji: "🌨️", label: d("weather.condition.snow") } : e >= 80 && e <= 82 ? { emoji: "🌧️", label: d("weather.condition.rainShower") } : e >= 85 && e <= 86 ? { emoji: "🌨️", label: d("weather.condition.snowShower") } : e >= 95 ? { emoji: "⛈️", label: d("weather.condition.thunderstorm") } : { emoji: "🌡️", label: d("weather.condition.unknown") };
}
class Gt {
  constructor() {
    this.currentCity = "武汉", this.isRefreshing = !1, this.activeRequestId = 0, this.lastRawForecastData = null, this.initStorage();
  }
  static getInstance() {
    return Gt.instance || (Gt.instance = new Gt()), Gt.instance;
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
    const r = So(i.current?.weather_code ?? 0), l = Math.round(i.current?.temperature_2m ?? 0), m = i.hourly?.time || [], v = Date.now();
    let a = m.findIndex((S) => new Date(S).getTime() >= v);
    a < 0 && (a = 0);
    const x = [];
    for (let S = a; S < Math.min(a + 5, m.length); S++) {
      const B = S === a ? d("weather.now") : d("weather.hourSuffix", { hour: new Date(m[S]).getHours() }), V = So(i.hourly.weather_code[S]), M = Math.round(i.hourly.temperature_2m[S]);
      x.push({ time: B, emoji: V.emoji, temp: M });
    }
    let I = d("weather.noRain12h");
    for (let S = a; S < Math.min(a + 12, m.length); S++) {
      const B = i.hourly.weather_code[S], V = i.hourly.precipitation_probability?.[S] || 0;
      if (B >= 51 || V >= 60) {
        const M = new Date(m[S]).getHours(), _ = B >= 71 && B <= 77 || B === 85 || B === 86 ? d("weather.snow") : d("weather.rain"), P = V ? ` (${V}%)` : "";
        I = d("weather.expectPrecip", { time: `${M}:00`, type: _, prob: P });
        break;
      }
    }
    const A = [d("weather.today"), d("weather.tomorrow"), d("weather.afterTomorrow")], f = [], T = i.daily?.time?.length || 0;
    for (let S = 1; S < Math.min(3, T); S++) {
      const B = A[S] || d("weather.plusDays", { count: S }), V = So(i.daily.weather_code[S]), M = `${Math.round(i.daily.temperature_2m_max[S])}°/${Math.round(i.daily.temperature_2m_min[S])}°`;
      f.push({ label: B, emoji: V.emoji, tempRange: M });
    }
    const g = Math.round(i.daily?.temperature_2m_max?.[0] ?? l), p = Math.round(i.daily?.temperature_2m_min?.[0] ?? l), b = d("weather.tempRange", { cond: r.label, max: g, min: p }), C = {
      cityName: o.name || t,
      currentEmoji: r.emoji,
      currentTemp: l,
      subText: b,
      rainText: I,
      hours: x,
      days: f
    };
    if (Xe.ready(C, t), i.daily?.time) {
      const S = [
        d("weather.weekday.sun"),
        d("weather.weekday.mon"),
        d("weather.weekday.tue"),
        d("weather.weekday.wed"),
        d("weather.weekday.thu"),
        d("weather.weekday.fri"),
        d("weather.weekday.sat")
      ], B = [];
      for (let V = 0; V < i.daily.time.length; V++) {
        const M = new Date(i.daily.time[V]), L = V === 0 ? d("weather.today") : V === 1 ? d("weather.tomorrow") : V === 2 ? d("weather.afterTomorrow") : S[M.getDay()], _ = So(i.daily.weather_code[V]);
        B.push({
          date: `${M.getMonth() + 1}/${M.getDate()}`,
          dayName: L,
          emoji: _.emoji,
          condition: _.label,
          highTemp: Math.round(i.daily.temperature_2m_max[V]),
          lowTemp: Math.round(i.daily.temperature_2m_min[V]),
          rainProb: i.daily.precipitation_probability_max?.[V] || 0
        });
      }
      Xe.setForecastDays(B);
    }
    const D = {
      humidity: i.current?.relative_humidity_2m ? `${i.current.relative_humidity_2m}%` : "60%",
      wind: i.current?.wind_speed_10m ? `${Math.round(i.current.wind_speed_10m)} km/h` : d("weather.detail.windLight"),
      uvIndex: d("weather.detail.uvNormal"),
      airQuality: d("weather.detail.airGood")
    };
    Xe.setDetailInfo(D);
  }
  filterCities(t, o = 8) {
    const i = t.trim().toLowerCase();
    if (!i) return rn.slice(0, o);
    const r = [];
    for (const l of rn) {
      const m = l.name.toLowerCase(), v = l.pinyin.toLowerCase(), a = l.admin.toLowerCase();
      if ((m.startsWith(i) || v.startsWith(i) || m.includes(i) || v.includes(i) || a.includes(i)) && r.push(l), r.length >= o) break;
    }
    return r;
  }
  async loadWeather(t) {
    const o = (t || this.currentCity || "").trim();
    if (!o) {
      Xe.unconfigured();
      return;
    }
    if (this.isRefreshing) return;
    this.isRefreshing = !0;
    const i = ++this.activeRequestId;
    Xe.loading(o);
    try {
      const r = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(o)}&count=1&language=zh&format=json`, l = await fetch(r);
      if (i !== this.activeRequestId || R.state === "unconfigured") {
        this.isRefreshing = !1;
        return;
      }
      const v = (await l.json()).results?.[0];
      if (!v) {
        i === this.activeRequestId && R.state !== "unconfigured" && Xe.notFound(o), this.isRefreshing = !1;
        return;
      }
      const a = `https://api.open-meteo.com/v1/forecast?latitude=${v.latitude}&longitude=${v.longitude}&current=temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m&hourly=temperature_2m,weather_code,precipitation_probability&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max&forecast_days=7&timezone=auto`, x = await fetch(a);
      if (i !== this.activeRequestId || R.state === "unconfigured") {
        this.isRefreshing = !1;
        return;
      }
      const I = await x.json();
      this.lastRawForecastData = { city: o, loc: v, d: I }, i === this.activeRequestId && R.state !== "unconfigured" && this.applyForecastPayload(o, v, I);
    } catch (r) {
      i === this.activeRequestId && R.state !== "unconfigured" && Xe.error(r?.message || "天气加载失败，右键此处可重新选择地点。", o);
    } finally {
      i === this.activeRequestId && (this.isRefreshing = !1);
    }
  }
}
const Ht = Gt.getInstance();
function Zr(e, t) {
  window.LogicWeaverIntro = ct, window.LogicWeaverStartupIntro = ct, window.LogicWeaverNotifications = de, window.LogicWeaverWindowManager = Me, window.LogicWeaverWindowTabs = Me, window.LogicWeaverDomFreezer = Ks, window.LogicWeaverWallpaperService = Ho, window.LogicWeaverLauncherService = $e, window.LogicWeaverLauncherRuntime = mi, window.LogicWeaverProfileService = Xi;
  try {
    Xi.init();
  } catch (o) {
    console.error("[ProfileService] init failed:", o);
  }
  window.LogicWeaverBookmarksService = fn, window.LogicWeaverCalendarService = Es, window.LogicWeaverWeather = Xe, window.LogicWeaverWeatherService = Ht, window.LogicWeaverClock = jt, window.LogicWeaverSearch = vs, window.LogicWeaverSearchService = bs, Object.defineProperty(window, "LogicWeaverAiHotService", {
    configurable: !0,
    get: () => {
      import("./aihot.service-CV84eQ5p.js").then((o) => o.d).then(({ aiHotService: o }) => {
        window.LogicWeaverAiHotService = o;
      });
    }
  }), window.LogicWeaverHomeMusic = ot, window.LogicWeaverLauncherGroups = xe, window.LogicWeaverProfileMenu = fo, window.LogicWeaverWorkspaceLaunchers = Ai, window.LogicWeaverMacDock = gt, window.LogicWeaverFullscreen = $t, window.enterFullscreenCard = (o) => $t.enter(o), window.exitFullscreenCard = () => $t.exit(), window.cycleFullscreenCard = () => $t.cycle(), window.LogicWeaverPageVisibility = Qr, window.LogicWeaverBackgroundLibrary = Gi, window.LogicWeaverNotificationCenter = po, window.LogicWeaverBookmarkMenu = Li, window.LogicWeaverBookmarkPanel = Ko, window.LogicWeaverBookmarkFolderStrip = gn, window.LogicWeaverLauncherDialogs = mn, window.LogicWeaverLauncherFolder = wn, window.LogicWeaverLauncherMenus = Si, window.LogicWeaverSettings = Et, window.LogicWeaverClockSettings = Mt, window.LogicWeaverBiliTheater = lo, window.LogicWeaverBilibiliService = Fi, window.getBiliJct = () => Fi.getBiliJct(), window.LogicWeaverBiliMiniPlayer = Ao, window.openBiliMiniPlayer = (o) => Ao.openVideo(o), window.LogicWeaverAiDialog = Ei, window.LogicWeaverAihotViewer = Ii, window.LogicWeaverNavWheel = me, window.openNavWheel = (o, i) => Pe.open(o, i), window.closeNavWheel = () => Pe.close(), window.toggleNavWheel = (o) => Pe.toggle(o), window.toggleToolWheel = (o) => Pe.toggleTools(o), window.setNavWheelMode = (o) => Pe.setMode(o), window.LogicWeaverShortcuts = xi, window.triggerToolShortcut = (o) => xi.triggerToolShortcut(o), window.LogicWeaverCommands = e, window.LogicWeaverFeatures = t, window.LogicWeaverCalendarView = Ds, window.LogicWeaverGitHubStatus = _n, window.LogicWeaverGitHubFolders = xn, window.LogicWeaverGitHubHero = Cn, window.LogicWeaverGitHubRepositories = bt, window.LogicWeaverGitHubBatchBar = ao, window.LogicWeaverTodoistLabels = Ps, window.LogicWeaverTodoistWorkspace = Ws, window.LogicWeaverTodoistCalendarSidebar = Ns, window.LogicWeaverTodoistTaskList = Os, window.LogicWeaverBiliMessagePanel = St, window.LogicWeaverStickerBoard = Zs, window.LogicWeaverStickersService = er, window.LogicWeaverBiliFavorites = Sn, window.LogicWeaverBiliRadioTape = Qs, window.LogicWeaverBiliOrganizerDialogs = Ys, window.LogicWeaverBiliUpGroupManager = qs, window.LogicWeaverBiliUpPreview = Oo, window.LogicWeaverAihotFeed = Tn, window.LogicWeaverGitHubTrending = $n, window.LogicWeaverCalendarWorkspace = Vt, window.LogicWeaverCalendar = Vt, window.LogicWeaverTodoistMainWorkspace = Rs, window.LogicWeaverTodoistTaskDetail = Br, window.openBiliTheater = (o) => lo.openVideo(o), window.closeBiliTheater = () => lo.close(), window.showWindowsToast = (o) => {
    if (!o) return null;
    const i = Jo(o.target) || Ri(o.url) || (o.appType === "bili" ? Ms([o.title, o.subtitle, o.message].filter((r) => typeof r == "string").join(" ")) : void 0);
    return de.show({
      ...o,
      target: i,
      onClick: () => {
        if (typeof o?.onClick == "function") return o.onClick();
        if (i) return po.openTarget(i);
        if (o?.url) {
          window.open(o.url, "_blank");
          return;
        }
      }
    });
  }, window.showToast = (o, i = !1, r = 3200) => window.showWindowsToast({
    appName: "系统提醒",
    icon: i ? "assets/error.svg" : "assets/logo.png",
    title: i ? "操作提醒" : "系统提醒",
    subtitle: o,
    duration: r
  }), window.showBiliToast = (o, i = 3200, r = {}) => {
    const l = typeof i == "object" && i ? i : r, m = typeof i == "number" ? i : 3200, v = l.isError || /失败|错误|异常|未获取|未找到/i.test(o), a = l.title || (v ? "B站操作未完成" : "哔哩哔哩"), x = l.subtitle || (o.length > 36 ? "" : o), I = l.message || (l.subtitle || o.length > 36 ? o : ""), A = {
      id: l.id || `bili_toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      appType: "bili",
      appName: "哔哩哔哩",
      icon: "assets/bilibili.svg",
      title: a,
      subtitle: x || o,
      message: I && I !== x ? I : "",
      showActions: !!(l.showActions || l.actionLabel),
      actionLabel: l.actionLabel || "",
      onClick: l.onClick || null,
      target: Jo(l.target) || Ri(l.url) || Jo({ type: "bili-video", bvid: l.bvid, aid: l.aid ? String(l.aid) : void 0 }),
      url: l.url,
      duration: Math.max(3e3, m)
    };
    return window.showWindowsToast(A);
  }, window.showFetchToast = (o, i, r = "", l = "assets/logo.png", m = 3200) => window.showWindowsToast({
    appName: o,
    title: i,
    subtitle: r,
    icon: l || "assets/logo.png",
    duration: m,
    showActions: !1,
    actionLabel: "",
    appType: "fetch"
  }), window.LogicWeaverKineticDrag = ur, window.LogicWeaverMarkdownAst = pr, window.setLauncherBackground = (o) => Ho.setWallpaper(o), window.backgroundDbClear = (o) => Fs(o), window.openBackgroundHistory = () => Gi.openDialog(), Qi("biliMiniPlayer", Ao.machine), Qi("neteaseAuth", ot.authMachine), window.__TAB_MACHINES__ = Fr();
}
const Te = ue({
  isOpen: !1,
  query: "",
  selectedIndex: 0
});
let To = null;
const Vn = {
  get state() {
    return Te;
  },
  open() {
    Te.isOpen || (Te.isOpen = !0, Te.query = "", Te.selectedIndex = 0, To = Me.pushModalCloser(() => (this.close(), !0)));
  },
  close() {
    Te.isOpen && (Te.isOpen = !1, Te.query = "", Te.selectedIndex = 0, To && (To(), To = null));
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
      await Go.execute(e.id, void 0, "command-palette");
    } catch (t) {
      console.warn(`[CommandPalette] Failed to execute ${e.id}:`, t);
    }
  }
};
typeof window < "u" && window.addEventListener("keydown", (e) => {
  if (Mi.active || e.defaultPrevented || e.isComposing || e.repeat) return;
  const t = (e.key || "").toLowerCase(), o = (e.ctrlKey || e.metaKey) && t === "k", i = e.altKey && (e.code === "Space" || t === " ");
  (o || i) && (e.preventDefault(), e.stopPropagation(), Vn.toggle());
}, !0);
function ea(e) {
  e.register({
    id: "palette.toggle",
    title: "打开全局命令中心 (Spotlight)",
    category: "界面",
    keywords: ["命令", "palette", "spotlight", "raycast", "搜索", "cmd"],
    concurrency: "drop",
    run: () => Vn.toggle()
  }), e.register({
    id: "intro.skip",
    title: "跳过开屏动画",
    category: "界面",
    keywords: ["开屏", "启动", "skip"],
    concurrency: "drop",
    enabled: () => ct.enabled && !ct.finished,
    run: () => ct.skip("COMMAND SKIP")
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
    id: "launcher.next-page",
    title: "切换到下一网站分区",
    category: "常用网站",
    description: "向后切换常用网站分区标签",
    keywords: ["常用网站", "下一页", "分区", "launcher page"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverLauncherGroups?.nextPage == "function",
    run: () => window.LogicWeaverLauncherGroups?.nextPage()
  }), e.register({
    id: "launcher.prev-page",
    title: "切换到上一网站分区",
    category: "常用网站",
    description: "向前切换常用网站分区标签",
    keywords: ["常用网站", "上一页", "分区", "launcher page"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverLauncherGroups?.prevPage == "function",
    run: () => window.LogicWeaverLauncherGroups?.prevPage()
  }), e.register({
    id: "calendar.open",
    title: "打开日历",
    category: "日历",
    keywords: ["Todoist", "Google Calendar", "月历"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverCalendar?.open == "function",
    run: () => window.LogicWeaverCalendar?.open()
  }), e.register({
    id: "calendar.refresh",
    title: "刷新日历",
    category: "日历",
    keywords: ["Todoist", "Google Calendar", "同步"],
    concurrency: "drop",
    enabled: () => Vt.ready,
    run: () => Vt.refresh()
  }), e.register({
    id: "calendar.today",
    title: "日历跳转到今天",
    category: "日历",
    keywords: ["今日", "today", "日期"],
    concurrency: "drop",
    enabled: () => Vt.ready,
    run: () => Vt.goToday()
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
    id: "launcher.open-edit-dialog",
    title: "打开添加网站弹窗",
    category: "启动器",
    description: "打开添加或编辑常用网站对话框",
    keywords: ["添加网站", "编辑网站", "add launcher"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverLauncherDialogs?.openEditDialog == "function",
    run: () => window.LogicWeaverLauncherDialogs?.openEditDialog({})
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
  }), e.register({
    id: "ai.open-dialog",
    title: "打开AI助手",
    category: "AI",
    description: "呼出基于大模型的 AI 对话与知识提炼窗口",
    keywords: ["AI 对话", "ChatGPT", "Gemini", "ai assistant"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverAiDialog?.open == "function",
    run: () => window.LogicWeaverAiDialog?.open()
  }), e.register({
    id: "ai.close-dialog",
    title: "关闭AI助手",
    category: "AI",
    description: "关闭并断开当前 AI 会话窗口",
    keywords: ["关闭AI", "close ai"],
    concurrency: "drop",
    enabled: () => typeof window.LogicWeaverAiDialog?.close == "function",
    run: () => window.LogicWeaverAiDialog?.close()
  });
}
const ta = {
  key: 0,
  class: "notice"
}, oa = {
  key: 1,
  class: "muted small"
}, ia = {
  key: 2,
  class: "notice"
}, na = {
  key: 3,
  class: "notice"
}, sa = { class: "wx-cur" }, ra = { class: "wx-emoji" }, aa = { class: "wx-temp" }, la = { class: "wx-sub" }, ca = { class: "wx-rain" }, da = { class: "wx-hours" }, ua = { class: "hh" }, pa = { class: "he" }, ha = { class: "ht" }, fa = { class: "wx-days" }, ga = ["open"], ma = { class: "weather-forecast-head" }, wa = { class: "weather-forecast-city-info" }, ya = { class: "weather-forecast-icon" }, va = { id: "weather-forecast-city-title" }, ba = { class: "small muted" }, ka = { class: "weather-forecast-actions" }, _a = ["title"], xa = ["title"], Ca = {
  key: 0,
  class: "weather-metrics-grid"
}, La = { class: "weather-metric-item" }, Sa = { class: "metric-label" }, Ta = {
  class: "metric-val",
  id: "weather-forecast-humidity"
}, $a = { class: "weather-metric-item" }, Ma = { class: "metric-label" }, Ia = {
  class: "metric-val",
  id: "weather-forecast-wind"
}, Aa = { class: "weather-metric-item" }, Ea = { class: "metric-label" }, Da = {
  class: "metric-val",
  id: "weather-forecast-uv"
}, Pa = { class: "weather-metric-item" }, Wa = { class: "metric-label" }, Na = {
  class: "metric-val",
  id: "weather-forecast-aqi"
}, Oa = {
  class: "weather-forecast-list",
  id: "weather-forecast-days-list"
}, Ra = { class: "day-date-col" }, Ba = { class: "day-name" }, Ha = { class: "day-date small muted" }, Fa = { class: "day-weather-col" }, Va = { class: "day-emoji" }, ja = { class: "day-cond" }, Ka = { class: "day-rain-col" }, za = {
  key: 0,
  class: "rain-tag"
}, Ga = {
  key: 1,
  class: "rain-tag empty"
}, Ua = { class: "day-temp-bar-col" }, Ya = { class: "low-temp" }, qa = { class: "temp-track" }, Xa = { class: "high-temp" }, Ja = { class: "weather-location-head" }, Qa = { class: "weather-location-title-row" }, Za = { class: "weather-location-title" }, el = ["title"], tl = { class: "weather-input-wrapper" }, ol = ["placeholder"], il = ["title"], nl = {
  type: "submit",
  class: "weather-location-submit"
}, sl = { key: 0 }, rl = { class: "weather-section-subtitle" }, al = {
  key: 0,
  class: "weather-location-suggestions"
}, ll = ["onClick"], cl = { class: "weather-suggestion-name" }, dl = { class: "weather-suggestion-sub" }, ul = {
  key: 1,
  class: "weather-suggestion-empty"
}, pl = { key: 1 }, hl = { class: "weather-section-subtitle" }, fl = { class: "weather-quick-chips-grid" }, gl = ["onClick"], ml = /* @__PURE__ */ he({
  __name: "WeatherWidget",
  setup(e) {
    const t = X(!1), o = X({ x: 0, y: 0 }), i = X(""), r = X(null), l = X(null), m = ["深圳", "武汉", "北京", "上海", "广州", "成都", "杭州", "南京", "西安", "重庆", "苏州", "天津"], v = re(() => {
      const C = i.value.trim();
      return C ? Ht.filterCities(C, 6) : [];
    });
    function a(C) {
      const V = C?.clientX ?? window.innerWidth / 2 - 140, M = C?.clientY ?? window.innerHeight / 2 - 320 / 2, L = Math.max(12, Math.min(window.innerWidth - 280 - 12, V)), _ = Math.max(12, Math.min(window.innerHeight - 320 - 12, M));
      o.value = { x: L, y: _ }, t.value = !0, i.value = "", mt(() => {
        l.value?.focus();
      });
    }
    function x() {
      t.value = !1, i.value = "";
    }
    async function I(C) {
      const D = C.trim();
      D && (x(), await Ht.changeCity(D));
    }
    function A() {
      const C = i.value.trim();
      C && I(C);
    }
    function f(C) {
      if (!t.value) return;
      const D = C.target;
      r.value && !r.value.contains(D) && x();
    }
    function T(C) {
      t.value && C.key === "Escape" && (C.preventDefault(), x());
    }
    je(() => {
      Xe.setRefreshAction(() => {
        Ht.loadWeather();
      }), Xe.setChangeLocationAction((C) => {
        a(C);
      }), Ht.loadWeather(), nt(it, () => {
        Ht.reformatCurrentWeather();
      }), window.addEventListener("pointerdown", f, !0), window.addEventListener("keydown", T, !0);
    }), _t(() => {
      window.removeEventListener("pointerdown", f, !0), window.removeEventListener("keydown", T, !0);
    });
    function g(C) {
      C.preventDefault(), a(C);
    }
    function p() {
      Xe.closeForecastModal();
    }
    function b(C) {
      C.target?.id === "weather-forecast-dialog" && p();
    }
    return (C, D) => (c(), w("div", {
      class: "weather-widget-container",
      onContextmenu: g
    }, [
      s(R).state === "unconfigured" ? (c(), w("p", ta, u(s(d)("weather.noCitySet")), 1)) : s(R).state === "loading" ? (c(), w("p", oa, u(s(d)("common.loading")), 1)) : s(R).state === "not_found" ? (c(), w("p", ia, u(s(d)("weather.cityNotFound", { city: s(R).city })), 1)) : s(R).state === "error" ? (c(), w("p", na, u(s(R).errorMessage || s(d)("weather.loadFailed")), 1)) : s(R).state === "ready" && s(R).data ? (c(), w(ee, { key: 4 }, [
        n("div", sa, [
          n("span", ra, u(s(R).data.currentEmoji), 1),
          n("span", aa, u(s(R).data.currentTemp) + "°", 1)
        ]),
        n("p", la, u(s(R).data.subText), 1),
        n("p", ca, u(s(R).data.rainText), 1),
        n("div", da, [
          (c(!0), w(ee, null, be(s(R).data.hours, (S, B) => (c(), w("div", {
            key: B,
            class: "wx-h"
          }, [
            n("span", ua, u(S.time), 1),
            n("span", pa, u(S.emoji), 1),
            n("span", ha, u(S.temp) + "°", 1)
          ]))), 128))
        ]),
        n("div", fa, [
          (c(!0), w(ee, null, be(s(R).data.days, (S, B) => (c(), w("span", { key: B }, u(S.label) + " " + u(S.emoji) + " " + u(S.tempRange), 1))), 128))
        ])
      ], 64)) : W("", !0),
      n("dialog", {
        id: "weather-forecast-dialog",
        class: "weather-forecast-dialog",
        open: s(R).forecastModalOpen,
        onClick: b
      }, [
        n("div", {
          class: "weather-forecast-shell",
          onClick: D[1] || (D[1] = G(() => {
          }, ["stop"]))
        }, [
          n("header", ma, [
            n("div", wa, [
              n("span", ya, u(s(R).data?.currentEmoji || "🌤️"), 1),
              n("div", null, [
                n("h3", va, u(s(R).city || s(R).data?.cityName || s(d)("weather.forecastTitle")), 1),
                n("p", ba, u(s(R).data?.subText || s(d)("weather.forecastSub")), 1)
              ])
            ]),
            n("div", ka, [
              n("button", {
                id: "weather-forecast-refresh-btn",
                type: "button",
                class: "weather-forecast-btn",
                title: s(d)("weather.refreshTitle"),
                onClick: D[0] || (D[0] = (S) => s(Xe).refresh())
              }, u(s(d)("weather.refresh")), 9, _a),
              n("button", {
                id: "weather-forecast-close-btn",
                type: "button",
                class: "weather-forecast-close",
                title: s(d)("common.close"),
                onClick: p
              }, " ✕ ", 8, xa)
            ])
          ]),
          s(R).detailInfo ? (c(), w("div", Ca, [
            n("div", La, [
              n("span", Sa, u(s(d)("weather.metric.humidity")), 1),
              n("span", Ta, u(s(R).detailInfo.humidity || "50%"), 1)
            ]),
            n("div", $a, [
              n("span", Ma, u(s(d)("weather.metric.wind")), 1),
              n("span", Ia, u(s(R).detailInfo.wind || (s(it) === "en" ? "Breeze" : "微风")), 1)
            ]),
            n("div", Aa, [
              n("span", Ea, u(s(d)("weather.metric.uv")), 1),
              n("span", Da, u(s(R).detailInfo.uvIndex || (s(it) === "en" ? "Moderate" : "中等")), 1)
            ]),
            n("div", Pa, [
              n("span", Wa, u(s(d)("weather.metric.aqi")), 1),
              n("span", Na, u(s(R).detailInfo.airQuality || (s(it) === "en" ? "Good" : "良")), 1)
            ])
          ])) : W("", !0),
          n("div", Oa, [
            (c(!0), w(ee, null, be(s(R).forecastDays, (S, B) => (c(), w("div", {
              key: B,
              class: "weather-forecast-day-row forecast-day-item"
            }, [
              n("div", Ra, [
                n("span", Ba, u(S.dayName), 1),
                n("span", Ha, u(S.date), 1)
              ]),
              n("div", Fa, [
                n("span", Va, u(S.emoji), 1),
                n("span", ja, u(S.condition), 1)
              ]),
              n("div", Ka, [
                S.rainProb > 0 ? (c(), w("span", za, "☂️ " + u(S.rainProb) + "%", 1)) : (c(), w("span", Ga, u(s(d)("weather.metric.noRain")), 1))
              ]),
              n("div", Ua, [
                n("span", Ya, u(S.lowTemp) + "°", 1),
                n("div", qa, [
                  n("div", {
                    class: "temp-range-fill",
                    style: ke({
                      left: `${Math.max(0, Math.min(100, (S.lowTemp + 10) * 2))}%`,
                      width: `${Math.max(20, Math.min(80, (S.highTemp - S.lowTemp) * 6))}%`
                    })
                  }, null, 4)
                ]),
                n("span", Xa, u(S.highTemp) + "°", 1)
              ])
            ]))), 128))
          ])
        ])
      ], 8, ga),
      (c(), ne(Pt, { to: "body" }, [
        t.value ? (c(), w("div", {
          key: 0,
          ref_key: "contextMenuRef",
          ref: r,
          class: "weather-location-context-menu",
          style: ke({ left: `${o.value.x}px`, top: `${o.value.y}px` }),
          onClick: D[5] || (D[5] = G(() => {
          }, ["stop"])),
          onContextmenu: D[6] || (D[6] = G(() => {
          }, ["prevent"]))
        }, [
          n("div", Ja, [
            n("div", Qa, [
              n("span", Za, u(s(d)("weather.menu.changeLocation")), 1),
              n("span", {
                class: "weather-location-curr-badge",
                title: s(R).city
              }, [
                D[7] || (D[7] = n("span", { class: "weather-curr-dot" }, null, -1)),
                lt(" " + u(s(R).city || s(d)("weather.menu.unset")), 1)
              ], 8, el)
            ])
          ]),
          n("form", {
            class: "weather-location-form",
            onSubmit: G(A, ["prevent"])
          }, [
            n("div", tl, [
              D[8] || (D[8] = n("span", { class: "weather-input-icon" }, "🔍", -1)),
              At(n("input", {
                ref_key: "inputRef",
                ref: l,
                class: "weather-location-input",
                placeholder: s(d)("weather.menu.inputPlaceholder"),
                "onUpdate:modelValue": D[2] || (D[2] = (S) => i.value = S),
                onKeydown: D[3] || (D[3] = (S) => s(vn)(S, A)),
                autocomplete: "off"
              }, null, 40, ol), [
                [zo, i.value]
              ]),
              i.value ? (c(), w("button", {
                key: 0,
                type: "button",
                class: "weather-input-clear",
                onClick: D[4] || (D[4] = (S) => i.value = ""),
                title: s(d)("weather.menu.clearInput")
              }, "✕", 8, il)) : W("", !0)
            ]),
            n("button", nl, u(s(d)("weather.menu.submit")), 1)
          ], 32),
          i.value.trim() ? (c(), w("div", sl, [
            n("div", rl, u(s(d)("weather.menu.suggestions")), 1),
            v.value.length ? (c(), w("div", al, [
              (c(!0), w(ee, null, be(v.value, (S) => (c(), w("button", {
                key: S.name + S.admin,
                type: "button",
                class: "weather-suggestion-item",
                onClick: (B) => I(S.name)
              }, [
                n("span", cl, u(S.name), 1),
                n("span", dl, u(S.admin), 1)
              ], 8, ll))), 128))
            ])) : (c(), w("div", ul, u(s(d)("weather.menu.emptySuggestion")), 1))
          ])) : (c(), w("div", pl, [
            n("div", hl, u(s(d)("weather.menu.commonCities")), 1),
            n("div", fl, [
              (c(), w(ee, null, be(m, (S) => n("button", {
                key: S,
                type: "button",
                class: se(["weather-quick-chip", { active: s(R).city === S }]),
                onClick: (B) => I(S)
              }, u(S), 11, gl)), 64))
            ])
          ]))
        ], 36)) : W("", !0)
      ]))
    ], 32));
  }
}), jn = /* @__PURE__ */ Re(ml, [["__scopeId", "data-v-a544e8f8"]]), Ci = "heroCustomMottoV1";
function wl() {
  try {
    if (typeof localStorage < "u") {
      const e = localStorage.getItem(Ci);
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
const Rt = wl(), H = ue({
  loaded: !1,
  customText: Rt.customText,
  history: Rt.history,
  currentIndex: Rt.customText && Rt.history.length ? Rt.history.findIndex((e) => e.text === Rt.customText) : -1,
  menuOpen: !1,
  menuPos: { x: 0, y: 0 }
});
function yl(e) {
  return new Promise((t) => {
    typeof chrome < "u" && chrome?.storage?.local?.get ? chrome.storage.local.get([e], (o) => t(o?.[e])) : t(null);
  });
}
function vl(e, t) {
  try {
    typeof localStorage < "u" && localStorage.setItem(e, JSON.stringify(t));
  } catch {
  }
  return new Promise((o) => {
    typeof chrome < "u" && chrome?.storage?.local?.set ? chrome.storage.local.set({ [e]: t }, () => o()) : o();
  });
}
function bl(e) {
  const t = (r) => String(r).padStart(2, "0"), o = `${e.getFullYear()}-${t(e.getMonth() + 1)}-${t(e.getDate())}`, i = `${t(e.getHours())}:${t(e.getMinutes())}`;
  return { date: o, time: i };
}
const qe = {
  async init() {
    try {
      const e = await yl(Ci);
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
    await vl(Ci, e);
  },
  setCustomMotto(e) {
    const t = e.trim();
    if (!t) {
      this.resetToSystem();
      return;
    }
    const { date: o, time: i } = bl(/* @__PURE__ */ new Date());
    H.customText = t;
    const r = H.history.findIndex((l) => l.text === t);
    if (r !== -1) {
      const l = H.history.splice(r, 1)[0];
      l.date = o, l.time = i, H.history.unshift(l);
    } else
      H.history.unshift({
        id: `motto_${Date.now()}`,
        date: o,
        time: i,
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
}, kl = ["title"], _l = ["placeholder"], xl = { class: "motto-content" }, Cl = ["title"], Ll = { class: "motto-menu-header" }, Sl = { class: "dim" }, Tl = { class: "motto-history-label" }, $l = { class: "motto-history-list" }, Ml = {
  key: 0,
  class: "motto-history-empty dim"
}, Il = ["onClick"], Al = { class: "motto-item-date" }, El = ["title"], Dl = ["title", "onClick"], Pl = /* @__PURE__ */ he({
  __name: "HeroMotto",
  setup(e) {
    const t = X(!1), o = X(""), i = X(null), r = {
      夜深了: "clock.greeting.lateNight",
      早上好: "clock.greeting.morning",
      上午好: "clock.greeting.forenoon",
      中午好: "clock.greeting.noon",
      下午好: "clock.greeting.afternoon",
      晚上好: "clock.greeting.evening",
      你好: "clock.greeting.hello"
    };
    function l(g) {
      const p = r[g];
      return p ? d(p) : g;
    }
    const m = re(() => H.customText ? l(H.customText) : le.greetingText);
    function v() {
      qe.closeMenu(), o.value = H.customText || le.greetingText, t.value = !0, mt(() => {
        i.value?.focus(), i.value?.select();
      });
    }
    function a() {
      if (!t.value) return;
      t.value = !1;
      const g = o.value.trim();
      qe.setCustomMotto(g), g && de.fetch(d("motto.appName"), d("motto.updated", { text: g }));
    }
    function x() {
      t.value = !1;
    }
    function I(g) {
      Ti(g) || (g.key === "Enter" ? (g.preventDefault(), a()) : g.key === "Escape" && (g.preventDefault(), x()));
    }
    function A(g) {
      t.value || (g.preventDefault(), g.stopPropagation(), qe.stepHistory(g.deltaY > 0 ? 1 : -1));
    }
    function f(g) {
      g.preventDefault(), g.stopPropagation(), qe.openMenu(g.clientX, g.clientY);
    }
    function T(g) {
      H.menuOpen && (g.target.closest(".motto-context-menu") || qe.closeMenu());
    }
    return je(() => {
      qe.init(), window.addEventListener("click", T);
    }), _t(() => {
      window.removeEventListener("click", T);
    }), (g, p) => (c(), w(ee, null, [
      n("div", {
        class: "hero-motto-wrapper",
        title: s(d)("motto.hint"),
        onWheel: A,
        onContextmenu: f
      }, [
        t.value ? At((c(), w("input", {
          key: 0,
          ref_key: "mottoInputRef",
          ref: i,
          "onUpdate:modelValue": p[0] || (p[0] = (b) => o.value = b),
          class: "hero-motto-input",
          type: "text",
          placeholder: s(d)("motto.placeholder"),
          maxlength: "60",
          onBlur: a,
          onKeydown: I
        }, null, 40, _l)), [
          [zo, o.value]
        ]) : (c(), w("p", {
          key: 1,
          id: "greeting",
          class: "hero-motto-text",
          style: ke({
            color: s(le).greetColor,
            textShadow: s(le).greetColor === "#0f172a" ? "none" : "0 1px 8px rgba(0, 0, 0, 0.35)"
          }),
          onClick: v
        }, [
          n("span", xl, u(m.value), 1),
          s(H).history.length > 1 ? (c(), w("span", {
            key: 0,
            class: "motto-scroll-hint",
            title: s(d)("motto.scrollHint")
          }, "⇕", 8, Cl)) : W("", !0)
        ], 4))
      ], 40, kl),
      (c(), ne(Pt, { to: "body" }, [
        s(H).menuOpen ? (c(), w("div", {
          key: 0,
          class: "motto-context-menu",
          style: ke({ left: `${s(H).menuPos.x}px`, top: `${s(H).menuPos.y}px` }),
          onClick: p[3] || (p[3] = G(() => {
          }, ["stop"])),
          onContextmenu: p[4] || (p[4] = G(() => {
          }, ["prevent"]))
        }, [
          n("div", Ll, [
            n("span", null, u(s(d)("motto.customTitle")), 1),
            n("small", Sl, u(s(d)("motto.recordsCount", { count: s(H).history.length })), 1)
          ]),
          n("button", {
            type: "button",
            class: "motto-menu-action",
            onClick: v
          }, [
            p[5] || (p[5] = n("i", null, "✎", -1)),
            n("span", null, u(s(d)("motto.editCurrent")), 1)
          ]),
          p[8] || (p[8] = n("div", { class: "motto-menu-divider" }, null, -1)),
          n("div", Tl, u(s(d)("motto.historyLabel")), 1),
          n("div", $l, [
            s(H).history.length ? (c(!0), w(ee, { key: 1 }, be(s(H).history, (b) => (c(), w("div", {
              key: b.id,
              class: se(["motto-history-item", { active: s(H).customText === b.text }]),
              onClick: (C) => s(qe).selectHistory(b)
            }, [
              n("span", Al, u(b.date), 1),
              n("span", {
                class: "motto-item-text",
                title: l(b.text)
              }, u(l(b.text)), 9, El),
              n("button", {
                type: "button",
                class: "motto-item-del",
                title: s(d)("motto.deleteEntry"),
                onClick: G((C) => s(qe).deleteEntry(b.id), ["stop"])
              }, "×", 8, Dl)
            ], 10, Il))), 128)) : (c(), w("div", Ml, u(s(d)("motto.historyEmpty")), 1))
          ]),
          p[9] || (p[9] = n("div", { class: "motto-menu-divider" }, null, -1)),
          n("button", {
            type: "button",
            class: "motto-menu-action reset-btn",
            onClick: p[1] || (p[1] = //@ts-ignore
            (...b) => s(qe).resetToSystem && s(qe).resetToSystem(...b))
          }, [
            p[6] || (p[6] = n("i", null, "↻", -1)),
            n("span", null, u(s(d)("motto.resetGreeting")), 1)
          ]),
          s(H).history.length ? (c(), w("button", {
            key: 0,
            type: "button",
            class: "motto-menu-action danger-btn",
            onClick: p[2] || (p[2] = //@ts-ignore
            (...b) => s(qe).clearHistory && s(qe).clearHistory(...b))
          }, [
            p[7] || (p[7] = n("i", null, "🗑", -1)),
            n("span", null, u(s(d)("motto.clearAll")), 1)
          ])) : W("", !0)
        ], 36)) : W("", !0)
      ]))
    ], 64));
  }
}), Wl = /* @__PURE__ */ Re(Pl, [["__scopeId", "data-v-d112214f"]]), Nl = /* @__PURE__ */ he({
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
      return a < 5 ? d("clock.greeting.lateNight") : a < 9 ? d("clock.greeting.morning") : a < 12 ? d("clock.greeting.forenoon") : a < 14 ? d("clock.greeting.noon") : a < 18 ? d("clock.greeting.afternoon") : a < 23 ? d("clock.greeting.evening") : d("clock.greeting.lateNight");
    }
    function i() {
      const a = Mt.state.timezone;
      if (!a || a === "local") return /* @__PURE__ */ new Date();
      try {
        const x = (/* @__PURE__ */ new Date()).toLocaleString("en-US", { timeZone: a });
        return new Date(x);
      } catch {
        return /* @__PURE__ */ new Date();
      }
    }
    function r() {
      const a = (M) => String(M).padStart(2, "0"), x = i(), I = x.getHours(), A = x.getMinutes(), f = x.getSeconds(), T = x.getFullYear(), g = x.getMonth() + 1, p = x.getDate(), b = x.getDay(), C = `${a(I)}:${a(A)}`, D = `:${a(f)}`, S = o(I), B = d(t[b]), V = d("clock.datePattern", {
        year: T,
        month: g,
        day: p,
        week: B
      });
      jt.updateTime(C, D, S, V);
    }
    function l(a) {
      a.preventDefault(), Mt.open({ clientX: a.clientX, clientY: a.clientY });
    }
    function m() {
      document.hidden ? v && (clearInterval(v), v = null) : (r(), v || (v = setInterval(r, 1e3)));
    }
    let v = null;
    return Mt.initPreferences(), r(), je(() => {
      Mt.initPreferences(), nt(it, () => {
        r();
      }), wt.activeId || (r(), v = setInterval(r, 1e3)), document.addEventListener("visibilitychange", m);
    }), nt(
      () => wt.activeId,
      (a) => {
        a ? v && (clearInterval(v), v = null) : document.hidden || (r(), v || (v = setInterval(r, 1e3)));
      }
    ), _t(() => {
      v && (clearInterval(v), v = null), document.removeEventListener("visibilitychange", m);
    }), (a, x) => (c(), w("div", {
      class: "hero-clock-vue-container",
      onContextmenu: l
    }, [
      n("p", {
        id: "clock",
        class: "clock",
        style: ke({
          fontFamily: s(le).fontFamily,
          color: s(le).colorHex,
          textShadow: s(le).colorHex === "#0f172a" ? "none" : "0 2px 14px rgba(0, 0, 0, 0.45)"
        })
      }, [
        lt(u(s(le).timeText), 1),
        n("span", {
          id: "secs",
          style: ke({ color: s(le).colorHex })
        }, u(s(le).secsText), 5)
      ], 4),
      n("p", {
        id: "date",
        class: "date",
        style: ke({
          color: s(le).dateColor,
          textShadow: s(le).dateColor === "#0f172a" ? "none" : "0 1px 8px rgba(0, 0, 0, 0.35)"
        })
      }, u(s(le).dateText), 5)
    ], 32));
  }
}), Kn = /* @__PURE__ */ Re(Nl, [["__scopeId", "data-v-16c004bb"]]), Ol = {
  key: 0,
  class: "home-music-degraded-box"
}, Rl = { class: "degraded-badge-row" }, Bl = { class: "degraded-status" }, Hl = { class: "degraded-host-tag" }, Fl = { class: "degraded-title-row" }, Vl = ["title"], jl = { class: "degraded-track-artist" }, Kl = ["title"], zl = { class: "degraded-progress-bar-wrap" }, Gl = { class: "degraded-actions" }, Ul = { class: "degraded-time" }, Yl = { class: "home-vinyl-box" }, ql = ["title"], Xl = ["src", "alt"], Jl = { class: "home-music-right" }, Ql = ["title"], Zl = {
  id: "home-music-artist",
  class: "home-music-meta-artist"
}, ec = ["title"], tc = { class: "home-music-seek-row" }, oc = {
  id: "home-music-cur",
  class: "home-music-time"
}, ic = ["value"], nc = {
  id: "home-music-dur",
  class: "home-music-time"
}, sc = { class: "home-music-actions" }, rc = ["title"], ac = ["title"], lc = ["title"], cc = ["title"], dc = /* @__PURE__ */ he({
  __name: "HomeMusicCard",
  setup(e) {
    je(() => {
      setTimeout(() => {
        Is();
      }, 200);
    });
    const t = re(() => As.visible), o = re(() => !te.title || te.title === "点击播放" ? d("home.music.defaultTitle") : te.title), i = re(() => !te.artist || te.artist === "作者" ? d("home.music.defaultArtist") : te.artist), r = re(() => te.mode === "shuffle" ? "🔀" : te.mode === "one" ? "🔂" : "🔁");
    function l(v) {
      const a = v.target, x = Number(a.value);
      ot.seek(x);
    }
    function m() {
      ot.update({ coverUrl: "" });
    }
    return (v, a) => (c(), w("div", {
      id: "home-music-player-view",
      class: se(["home-music-player-view", { "is-degraded": t.value }])
    }, [
      t.value ? (c(), w("div", Ol, [
        n("div", Rl, [
          a[6] || (a[6] = n("span", { class: "degraded-icon" }, "🎧", -1)),
          n("strong", Bl, u(s(d)("home.music.backgroundListening")), 1),
          n("span", Hl, u(s(d)("home.music.workspaceReady")), 1)
        ]),
        n("div", Fl, [
          n("h3", {
            class: "degraded-track-title",
            title: o.value
          }, u(o.value || s(d)("home.music.standby")), 9, Vl),
          n("p", jl, u(i.value), 1),
          n("p", {
            class: "home-music-current-lyric",
            title: s(te).currentLyric || ""
          }, u(s(te).currentLyric || "暂无歌词"), 9, Kl)
        ]),
        n("div", zl, [
          n("div", {
            class: "degraded-progress-bar-fill",
            style: ke({ width: s(te).progressPercent + "%" })
          }, null, 4)
        ]),
        n("div", Gl, [
          n("button", {
            type: "button",
            class: "degraded-btn",
            onClick: a[0] || (a[0] = (x) => s(ot).togglePlay())
          }, u(s(te).playing ? s(d)("home.music.pause") : s(d)("home.music.play")), 1),
          n("span", Ul, u(s(te).formattedCurrent) + " / " + u(s(te).formattedDuration), 1)
        ])
      ])) : (c(), w(ee, { key: 1 }, [
        n("div", Yl, [
          n("div", {
            id: "home-vinyl-needle",
            class: se(["home-vinyl-needle", { playing: s(te).playing }])
          }, [...a[7] || (a[7] = [
            ro('<svg viewBox="0 0 32 52" fill="none" data-v-08356072><circle cx="26" cy="4" r="3.5" fill="#e2e8f0" stroke="#475569" stroke-width="1.5" data-v-08356072></circle><circle cx="26" cy="4" r="1.5" fill="#64748b" data-v-08356072></circle><path d="M26 4 L14 26 L11 44" stroke="#cbd5e1" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" data-v-08356072></path><rect x="7" y="42" width="8" height="9" rx="1.5" fill="#f43f5e" transform="rotate(-15 11 46)" data-v-08356072></rect></svg>', 1)
          ])], 2),
          n("div", {
            id: "home-vinyl-disc",
            class: se(["home-vinyl-disc", { playing: s(te).playing }]),
            title: s(d)("home.music.togglePlay"),
            onClick: a[1] || (a[1] = (x) => s(ot).togglePlay())
          }, [
            s(te).coverUrl ? (c(), w("img", {
              key: 0,
              id: "home-vinyl-cover",
              class: "home-vinyl-cover",
              referrerpolicy: "no-referrer",
              src: s(te).coverUrl,
              alt: s(d)("home.music.coverAlt"),
              onError: m
            }, null, 40, Xl)) : W("", !0),
            a[8] || (a[8] = n("div", { class: "home-vinyl-hole" }, null, -1))
          ], 10, ql)
        ]),
        n("div", Jl, [
          n("h3", {
            id: "home-music-title",
            class: "home-music-meta-title",
            title: o.value
          }, u(o.value), 9, Ql),
          n("p", Zl, u(i.value), 1),
          n("p", {
            class: "home-music-current-lyric",
            title: s(te).currentLyric || ""
          }, u(s(te).currentLyric || "暂无歌词"), 9, ec),
          n("div", tc, [
            n("span", oc, u(s(te).formattedCurrent), 1),
            n("input", {
              id: "home-music-seek",
              class: "home-music-seek-bar",
              type: "range",
              min: "0",
              max: "100",
              value: s(te).progressPercent,
              onInput: l
            }, null, 40, ic),
            n("span", nc, u(s(te).formattedDuration), 1)
          ]),
          n("div", sc, [
            n("button", {
              id: "home-music-prev",
              class: "home-music-btn",
              type: "button",
              title: s(d)("home.music.prevTrack"),
              onClick: a[2] || (a[2] = (x) => s(ot).prev())
            }, " ⏮ ", 8, rc),
            n("button", {
              id: "home-music-play",
              class: "home-music-btn play-btn",
              type: "button",
              title: s(d)("home.music.togglePlay"),
              onClick: a[3] || (a[3] = (x) => s(ot).togglePlay())
            }, u(s(te).playing ? "⏸" : "▶"), 9, ac),
            n("button", {
              id: "home-music-next",
              class: "home-music-btn",
              type: "button",
              title: s(d)("home.music.nextTrack"),
              onClick: a[4] || (a[4] = (x) => s(ot).next())
            }, " ⏭ ", 8, lc),
            n("button", {
              id: "home-music-mode",
              class: "home-music-btn",
              type: "button",
              title: s(d)("home.music.playMode"),
              onClick: a[5] || (a[5] = (x) => s(ot).cycleMode())
            }, u(r.value), 9, cc)
          ])
        ])
      ], 64))
    ], 2));
  }
}), zn = /* @__PURE__ */ Re(dc, [["__scopeId", "data-v-08356072"]]), uc = {
  class: "launcher-group launcher-aihot launcher-todoist size-large",
  id: "launcher-todoist"
}, pc = { class: "card-head aihot-home-head" }, hc = { class: "title" }, fc = {
  class: "aihot-home-body",
  id: "aihot-home-body"
}, gc = {
  key: 0,
  class: "muted small"
}, mc = {
  key: 1,
  class: "notice small"
}, wc = {
  key: 2,
  class: "muted small aihot-home-empty"
}, yc = {
  key: 3,
  class: "aihot-home-rich-list"
}, vc = ["href", "title", "onClick"], bc = { class: "aihot-home-rich-main" }, kc = { class: "aihot-home-rich-title" }, _c = {
  key: 0,
  class: "aihot-home-rich-summary"
}, xc = { class: "aihot-home-rich-meta" }, Cc = { class: "aihot-home-rich-meta-left" }, Lc = {
  key: 0,
  class: "aihot-home-rich-tag"
}, Sc = { class: "aihot-home-rich-source" }, Tc = { class: "aihot-home-rich-time" }, $c = 6, Mc = /* @__PURE__ */ he({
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
    }, o = X([]), i = X(0), r = X(!0), l = X("");
    function m(p) {
      return it.value === "en" && p.originalTitle ? p.originalTitle : p.title;
    }
    function v(p) {
      const b = p.source?.name || p.sourceName || "AI HOT";
      return it.value === "en" && b.includes("：") ? b.split("：")[0].trim() : b;
    }
    function a(p) {
      if (!p.category) return "";
      const b = t[p.category];
      if (b)
        try {
          return d(b);
        } catch {
        }
      return p.category;
    }
    const x = re(() => it.value !== "en" ? o.value : [...o.value].sort((p, b) => {
      const C = !!(p.originalTitle && /[a-zA-Z]{3,}/.test(p.originalTitle)), D = !!(b.originalTitle && /[a-zA-Z]{3,}/.test(b.originalTitle));
      return C && !D ? -1 : !C && D ? 1 : 0;
    }));
    function I(p) {
      const b = p.publishedAt || p.published || "";
      if (!b) return it.value === "en" ? "Latest" : "最新";
      const C = Number(b), D = Number.isFinite(C) && C > 0 ? new Date(C > 1e12 ? C : C * 1e3) : new Date(b);
      if (isNaN(D.getTime())) return String(b).slice(0, 16) || (it.value === "en" ? "Latest" : "最新");
      const S = (P) => String(P).padStart(2, "0"), B = D.getFullYear(), V = S(D.getMonth() + 1), M = S(D.getDate()), L = S(D.getHours()), _ = S(D.getMinutes());
      return `${B}-${V}-${M} ${L}:${_}`;
    }
    const A = [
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
    function f() {
      const b = (typeof window < "u" ? window : null)?.LogicWeaverAihotFeed?.getState?.()?.feedArticles;
      if (Array.isArray(b) && b.length)
        return b;
      const C = [
        "newtab_aihot_items_v2",
        "lw-aihot-cached-feed-all-24h-v1",
        "lw-aihot-cached-feed-v1"
      ];
      for (const D of C)
        try {
          const S = localStorage.getItem(D);
          if (S) {
            const B = JSON.parse(S);
            if (Array.isArray(B) && B.length) return B;
            if (B && Array.isArray(B.items) && B.items.length) return B.items;
          }
        } catch {
        }
      return [];
    }
    async function T(p = !1) {
      if (!p && o.value.length > 0) return;
      const b = f();
      b.length ? (o.value = b, r.value = !1) : o.value.length || (o.value = [...A], r.value = !1);
      try {
        const C = await ir.fetchQuickSelectedItems(24, AbortSignal.timeout(5e3));
        if (C.length) {
          o.value = C, i.value = 0, l.value = "";
          try {
            localStorage.setItem("newtab_aihot_items_v2", JSON.stringify(C.slice(0, 30)));
          } catch {
          }
        }
      } catch {
        o.value.length || (o.value = [...A]);
      } finally {
        r.value = !1;
      }
    }
    function g(p, b) {
      if (b.ctrlKey || b.metaKey || b.shiftKey || b.button === 1) return;
      b.preventDefault();
      const C = p.links?.original || p.links?.aihot || p.url || "#";
      Ii.openArticle(
        {
          id: p.id,
          title: m(p),
          summary: p.summary,
          sourceName: v(p),
          published: I(p),
          url: C
        },
        ""
      );
    }
    return je(() => {
      T();
    }), (p, b) => (c(), w("section", uc, [
      n("header", pc, [
        b[0] || (b[0] = n("span", { class: "bar cyan" }, null, -1)),
        n("strong", hc, u(s(d)("aihot.card.title")), 1)
      ]),
      n("div", fc, [
        r.value && !x.value.length ? (c(), w("p", gc, u(s(d)("aihot.card.loading")), 1)) : l.value && !x.value.length ? (c(), w("p", mc, u(l.value), 1)) : x.value.length ? (c(), w("div", yc, [
          (c(!0), w(ee, null, be(x.value.slice(i.value, i.value + $c), (C, D) => (c(), w("a", {
            key: C.id || C.title,
            class: "aihot-home-rich-card",
            href: C.links?.original || C.links?.aihot || C.url || "#",
            target: "_blank",
            rel: "noreferrer",
            title: `${m(C)}
${C.summary || ""}
${s(d)("aihot.card.viewInReader")}`,
            onClick: (S) => g(C, S)
          }, [
            n("span", {
              class: se(["aihot-home-rich-rank", { top: i.value + D < 3 }])
            }, u(i.value + D + 1), 3),
            n("div", bc, [
              n("h3", kc, u(m(C)), 1),
              C.summary ? (c(), w("p", _c, u(C.summary), 1)) : W("", !0),
              n("div", xc, [
                n("div", Cc, [
                  a(C) ? (c(), w("span", Lc, u(a(C)), 1)) : W("", !0),
                  n("span", Sc, u(v(C)), 1)
                ]),
                n("time", Tc, u(I(C)), 1)
              ])
            ])
          ], 8, vc))), 128))
        ])) : (c(), w("p", wc, u(s(d)("aihot.card.empty")), 1))
      ])
    ]));
  }
}), Ic = /* @__PURE__ */ Re(Mc, [["__scopeId", "data-v-81649349"]]), De = ue({
  showWeather: !0,
  showSites: !0,
  showHomeNews: !0,
  showHomePlayer: !0,
  showBili: !0,
  showTodo: !0,
  showBookmarkPanel: !0
}), Ac = ["aria-hidden", "inert"], Ec = ["aria-label"], Dc = ["disabled", "aria-pressed"], Pc = ["disabled", "aria-pressed"], Wc = ["aria-label"], Nc = ["data-page", "title", "onClick", "onContextmenu", "onDragover", "onDrop"], Oc = {
  key: 0,
  id: "bookmark-board-header",
  class: "launcher-page-tabs"
}, Rc = ["data-page"], Bc = ["href", "title", "data-launcher-id", "onPointerdown", "onClick", "onContextmenu"], Hc = ["title", "data-launcher-folder", "onPointerdown", "onDragstart", "onDrop", "onClick", "onContextmenu"], Fc = ["title", "onClick"], Vc = {
  class: "launcher-folder-count",
  hidden: ""
}, jc = {
  class: "launcher-empty",
  key: "empty-msg"
}, Kc = { class: "launcher-media-stack" }, zc = { class: "launcher-folder-preview" }, Gc = { class: "launcher-folder-label launcher-title" }, Uc = { class: "launcher-label launcher-title" }, Yc = /* @__PURE__ */ he({
  __name: "FavoriteSites",
  setup(e) {
    const t = q(() => import("./BookmarkBoard-DhskeKCn.js")), o = q(() => import("./LauncherBookGuideDialog-D8L1AiOd.js")), i = re({
      get: () => ae.sitesView || "sites",
      set: (h) => xe.setSitesView(h)
    }), r = X(!1), l = X(!1);
    function m() {
      l.value = !0;
    }
    function v() {
      l.value = !1;
    }
    function a() {
      ye(), p = !1, pe = !1;
    }
    je(() => {
      typeof chrome < "u" && chrome.storage?.local ? chrome.storage.local.get("defaultSitesView").then((y) => {
        i.value = y.defaultSitesView === "sites" ? "sites" : "bookmarks";
      }) : i.value = "bookmarks", xe.setExternalDragHandler(L), xe.setExternalDropHandler(_), window.addEventListener("blur", a), window.addEventListener("pagehide", a), document.addEventListener("visibilitychange", a);
      const h = window;
      ae.hasBili && typeof h.ensureLauncherMediaCards == "function" && h.ensureLauncherMediaCards();
    });
    const x = X(!1), I = X(""), A = X(null), f = X(null), T = X(null), g = X(null);
    let p = !1, b = 0, C = 0, D = 0, S = "", B = 0, V = "", M = 0;
    function L(h) {
      if (i.value !== "sites") return;
      if (!h || ht.isOpen) {
        g.value && (g.value = null), V = "";
        return;
      }
      const y = document.elementsFromPoint(h.clientX, h.clientY);
      if (!y.some(
        (Ae) => Ae.classList.contains("launcher-site-items") || !!Ae.closest?.(".launcher-site-items")
      )) {
        g.value && (g.value = null), V = "";
        return;
      }
      const $ = y.find((Ae) => Ae.classList.contains("launcher-link") && Ae.getAttribute("data-launcher-id") !== String(h.link.id) || Ae.classList.contains("launcher-folder"));
      if (!$) return;
      const z = $.classList.contains("launcher-link"), ce = z ? $.getAttribute("data-launcher-id") : null, Se = z ? null : $.getAttribute("data-launcher-folder"), Y = z ? `link-${ce}` : `folder-${Se}`, J = $.getBoundingClientRect(), Ne = J.left + J.width / 2, Xo = J.top + J.height / 2, Xt = Math.hypot(h.clientX - Ne, h.clientY - Xo), Wt = Date.now();
      if (Xt > Math.max(J.width, J.height) * 0.55 || Y === V && Wt - M < 180) return;
      const Nt = qo.value.filter(
        (Ae) => Ae.type !== "link" || String(Ae.link.id) !== String(h.link.id)
      ), rt = [...g.value || Nt], yt = rt.findIndex(
        (Ae) => Ae.type === "link" && String(Ae.link.id) === String(h.link.id)
      ), vt = rt.findIndex((Ae) => Ae.key === Y);
      if (vt < 0) return;
      const ze = {
        key: `link-${h.link.id}`,
        type: "link",
        link: h.link
      };
      yt >= 0 ? yt !== vt && (rt.splice(yt, 1), rt.splice(vt, 0, ze), g.value = rt, V = Y, M = Wt) : (rt.splice(vt, 0, ze), g.value = rt, V = Y, M = Wt);
    }
    async function _(h) {
      if (i.value !== "sites" || ht.isOpen) return !1;
      if (g.value) {
        const y = g.value.map((k) => ({
          type: k.type,
          id: k.type === "link" ? String(k.link.id) : void 0,
          groupName: k.type === "folder" ? k.folder.groupName : void 0
        }));
        return await $e.moveLinkTo(String(h.id), ae.activePage, "常用网站"), await $e.reorderPageItems(ae.activePage, y), g.value = null, V = "", !0;
      }
      return !1;
    }
    const P = ue({
      visible: !1,
      x: 0,
      y: 0,
      type: "link",
      link: null,
      folder: null,
      offsetX: 34,
      offsetY: 38
    });
    let _e = null, N = 0, O = 0, E = null, F = null, pe = !1;
    function we(h, y) {
      if (y.button !== 0) return;
      _e = y.pointerId, N = y.clientX, O = y.clientY, C = y.clientX, D = y.clientY, E = String(h.id), F = null, pe = !1;
      const k = y.currentTarget.getBoundingClientRect();
      P.offsetX = y.clientX - k.left, P.offsetY = y.clientY - k.top, P.type = "link", P.link = h, P.folder = null, window.addEventListener("pointermove", Ke, { passive: !1 }), window.addEventListener("pointerup", Ie), window.addEventListener("pointercancel", Ie);
    }
    function st(h, y, k) {
      if (k.button !== 0 || k.target.closest(".launcher-folder-del-btn")) return;
      _e = k.pointerId, N = k.clientX, O = k.clientY, C = k.clientX, D = k.clientY, E = null, F = h, pe = !1;
      const $ = k.currentTarget.getBoundingClientRect();
      P.offsetX = k.clientX - $.left, P.offsetY = k.clientY - $.top, P.type = "folder", P.folder = {
        groupName: h,
        size: Le(h),
        links: y?.links || []
      }, P.link = null, window.addEventListener("pointermove", Ke, { passive: !1 }), window.addEventListener("pointerup", Ie), window.addEventListener("pointercancel", Ie);
    }
    let Be = 0, dt = null;
    function ut() {
      cancelAnimationFrame(Be), Be = 0, dt = null;
    }
    function Ke(h) {
      h.pointerId === _e && (pe && h.cancelable && h.preventDefault(), dt = h, !Be && (Be = requestAnimationFrame(() => {
        Be = 0;
        const y = dt;
        dt = null, y && We(y);
      })));
    }
    function We(h) {
      if (h.pointerId !== _e || !E && !F) return;
      const y = Math.hypot(h.clientX - N, h.clientY - O);
      if (!pe && y > nr && (pe = !0, p = !0, E ? f.value = E : F && (T.value = F)), !pe) return;
      (P.link || P.folder) && (P.visible = !0, P.x = h.clientX - P.offsetX, P.y = h.clientY - P.offsetY);
      const k = document.elementsFromPoint(h.clientX, h.clientY);
      if (Oi()) {
        const Y = k.some(
          (Ne) => Ne.id === "launcher-folder-dialog" || !!Ne.closest?.("#launcher-folder-dialog")
        ), J = document.querySelector("#launcher-folder-dialog");
        if (Y && J) {
          J.classList.add("drop-hover-valid"), ht.dropHoverValid = !0;
          return;
        } else
          J?.classList.remove("drop-hover-valid"), ht.dropHoverValid = !1;
        g.value = null;
        return;
      }
      const z = g.value || qo.value, ce = E ? `link-${E}` : `folder-${F}`;
      if (z.length) {
        const Y = k.find((J) => {
          if (J.classList.contains("launcher-link")) {
            const Ne = J.getAttribute("data-launcher-id");
            return Ne && `link-${Ne}` !== ce;
          }
          if (J.classList.contains("launcher-folder")) {
            const Ne = J.getAttribute("data-launcher-folder");
            return Ne && `folder-${Ne}` !== ce;
          }
          return !1;
        });
        if (Y) {
          const J = Y.classList.contains("launcher-link"), Ne = J ? Y.getAttribute("data-launcher-id") : null, Xo = J ? null : Y.getAttribute("data-launcher-folder"), Xt = J ? `link-${Ne}` : `folder-${Xo}`, Wt = Y.getBoundingClientRect();
          let Nt = !0;
          E && !J && (sr(Wt, h.clientX, h.clientY) ? (Nt = !1, Y.classList.add("drop-target")) : Y.classList.remove("drop-target"));
          const rt = Date.now();
          if (rr(Wt, h.clientX, h.clientY) || (Nt = !1), Xt === S && rt - B < ar && (Nt = !1), Nt) {
            document.querySelectorAll(".launcher-folder.drop-target").forEach((ze) => ze.classList.remove("drop-target"));
            const yt = z.findIndex((ze) => ze.key === ce), vt = z.findIndex((ze) => ze.key === Xt);
            if (yt >= 0 && vt >= 0 && yt !== vt) {
              const ze = z.slice(), Ae = ze.splice(yt, 1)[0];
              ze.splice(vt, 0, Ae), g.value = ze, S = Xt, B = rt;
            }
          }
        }
      }
      const Se = k.find((Y) => Y.classList.contains("launcher-page-tab"));
      if (Se) {
        const Y = Se.getAttribute("data-page");
        Y && Y !== ae.activePage && Se.classList.add("drop-target");
      } else
        document.querySelectorAll(".launcher-page-tab.drop-target").forEach((Y) => Y.classList.remove("drop-target"));
    }
    async function Ie(h) {
      if (h.pointerId === _e) {
        ut(), h.type === "pointercancel" ? ye() : We(h), window.removeEventListener("pointermove", Ke), window.removeEventListener("pointerup", Ie), window.removeEventListener("pointercancel", Ie);
        try {
          if (pe) {
            b = Date.now(), p = !1;
            const y = document.elementsFromPoint(h.clientX, h.clientY);
            if (document.querySelectorAll(".launcher-page-tab.drop-target").forEach(($) => $.classList.remove("drop-target")), document.querySelectorAll(".launcher-folder.drop-target").forEach(($) => $.classList.remove("drop-target")), Oi() && ht.activeFolder) {
              if (y.some(
                (z) => z.id === "launcher-folder-dialog" || !!z.closest?.("#launcher-folder-dialog")
              )) {
                const ce = y.find((Se) => Se.hasAttribute("data-child-folder"))?.getAttribute("data-child-folder") || ht.activeFolder;
                E ? await $e.moveLinkTo(E, void 0, ce) : F && await $e.moveFolderInto(F, ce);
              }
              return;
            }
            const k = y.find(($) => $.classList.contains("launcher-page-tab"));
            if (k) {
              const $ = k.getAttribute("data-page");
              if ($) {
                E ? (await $e.moveLinkTo(E, $, "常用网站"), await $e.setPage($)) : F && await $e.moveFolderToPage(F, $), ye();
                return;
              }
            }
            if (E) {
              const $ = y.find((z) => z.classList.contains("launcher-folder"));
              if ($) {
                const z = $.getAttribute("data-launcher-folder");
                if (z) {
                  await $e.moveLinkTo(E, ae.activePage, z), ye();
                  return;
                }
              }
            }
            if (g.value) {
              const $ = g.value.map((z) => ({
                type: z.type,
                id: z.type === "link" ? String(z.link.id) : void 0,
                groupName: z.type === "folder" ? z.folder.groupName : void 0
              }));
              await $e.reorderPageItems(ae.activePage, $);
            }
          }
        } catch (y) {
          de.show({ appName: "常用网站", title: "移动未完成", message: y instanceof Error ? y.message : "请刷新核对，未自动重试。" });
        } finally {
          ye();
        }
      }
    }
    function ye() {
      ut(), _e = null, E = null, F = null, pe = !1, p = !1, f.value = null, T.value = null, g.value = null, P.visible = !1, P.link = null, P.folder = null, S = "", document.querySelector("#launcher-folder-dialog")?.classList.remove("drop-hover-valid"), ht.dropHoverValid = !1, window.removeEventListener("pointermove", Ke), window.removeEventListener("pointerup", Ie), window.removeEventListener("pointercancel", Ie);
    }
    _t(() => {
      xe.setExternalDragHandler(null), xe.setExternalDropHandler(null), ye(), window.removeEventListener("blur", a), window.removeEventListener("pagehide", a), document.removeEventListener("visibilitychange", a), window.removeEventListener("pointermove", Ke), window.removeEventListener("pointerup", Ie), window.removeEventListener("pointercancel", Ie);
    });
    function He(h) {
      const y = ae.pageLabels;
      return y && y[h] ? y[h] : h || "常用网站";
    }
    function et(h, y) {
      const k = String(h.page || "").trim(), $ = String(y).trim(), z = ae.pageLabels || {}, ce = !k || k === "常用网站" || k === "默认";
      if (!$ || $ === "常用网站" || $ === "默认") return ce;
      if (ce) return !1;
      if (k === $) return !0;
      const Y = z[k] || k, J = z[$] || $;
      return Y === J || k === J || Y === $;
    }
    function Le(h) {
      const y = ae.groupSizes;
      return y && y[h] === "large" ? "large" : "small";
    }
    function go(h) {
      return h === "large" ? 9 : 4;
    }
    function mo(h, y) {
      const k = go(y), $ = h.length > k ? k - 1 : k;
      return h.slice(0, $);
    }
    const qo = re(() => {
      const h = ae.activePage || "常用网站", k = ae.links.filter(
        (Y) => et(Y, h)
      ), $ = /* @__PURE__ */ new Map();
      k.forEach((Y) => {
        const J = Y.group || "常用网站";
        J !== "常用网站" && ($.has(J) || $.set(J, []), $.get(J).push(Y));
      });
      const z = /* @__PURE__ */ new Set(), ce = [];
      k.forEach((Y) => {
        const J = Y.group || "常用网站";
        Vi(ae.folders, J) || (J === "常用网站" ? ce.push({ key: `link-${Y.id}`, type: "link", link: Y }) : z.has(J) || (z.add(J), ce.push({
          key: `folder-${J}`,
          type: "folder",
          folder: {
            groupName: J,
            pageName: h,
            links: $.get(J) || []
          }
        })));
      });
      const Se = ae.folders;
      return Se && Object.entries(Se).forEach(([Y, J]) => {
        if (Vi(ae.folders, Y)) return;
        const Ne = J?.page || "常用网站";
        (Ne === h || h === "常用网站" && Ne === "默认") && !z.has(Y) && (z.add(Y), ce.push({
          key: `folder-${Y}`,
          type: "folder",
          folder: {
            groupName: Y,
            pageName: h,
            links: $.get(Y) || []
          }
        }));
      }), ce;
    }), Pi = re(() => g.value && g.value.length ? g.value : qo.value), Xn = re(() => {
      const h = ae.activePage || "常用网站", y = He(h);
      return y === "默认" || h === "常用网站" ? "还没有快捷入口，点击“编辑入口”后添加。" : `“${y}”还是空的，把网站拖到这里。`;
    });
    function Wi(h) {
      g.value = null, f.value = null, T.value = null, xe.switchPage(h);
    }
    function Jn() {
      x.value = !0, I.value = "", mt(() => {
        A.value?.focus();
      });
    }
    function Ni() {
      if (!x.value) return;
      const h = I.value.trim();
      x.value = !1, h && xe.addPage(h);
    }
    function Qn(h) {
      Ti(h) || (h.key === "Enter" ? (h.preventDefault(), Ni()) : h.key === "Escape" && (x.value = !1));
    }
    function Zn(h, y) {
      xe.openPageMenu(h, y);
    }
    function es(h) {
      const y = h.target;
      if (!y || y.closest(".launcher-link") || y.closest(".launcher-folder") || y.closest(".launcher-page-tab") || y.closest("button") || y.closest("input"))
        return;
      h.preventDefault();
      const k = ae.activePage || "常用网站";
      Si.openBlankMenu(k, h.clientX, h.clientY);
    }
    function ts(h) {
      i.value === "sites" && (!h.shiftKey || ae.pages.length < 2 || (h.preventDefault(), h.deltaY > 0 || h.deltaX > 0 ? xe.nextPage() : xe.prevPage()));
    }
    function os(h) {
      h.target.closest(".launcher-page-tab") || h.stopPropagation();
    }
    function is(h) {
      h.button === 0 && (C = h.clientX, D = h.clientY);
    }
    function ns(h, y) {
      if (y.preventDefault(), y.stopPropagation(), Pe.isEditingShortcuts) {
        Pe.handleLinkSelection(h);
        return;
      }
      _e || (p = !1), !(Math.hypot(y.clientX - C, y.clientY - D) >= 6 || p || Date.now() - b < 600) && xe.openLink(h, y);
    }
    function ss(h, y) {
      xe.openLinkMenu(h, y);
    }
    function rs(h, y) {
      if (_e || (p = !1), p || Date.now() - b < 450) {
        y.preventDefault(), y.stopPropagation();
        return;
      }
      xe.openFolder(h, y);
    }
    function as(h, y, k) {
      xe.openFolderMenu(h, y, k);
    }
    function ls(h) {
      xe.deleteFolder(h);
    }
    function cs(h, y) {
      const k = Array.from(y.dataTransfer?.types || []);
      if (!k.includes("application/x-newtab-launcher") && !k.includes("application/x-newtab-bookmark") && !k.includes("text/uri-list") && !k.includes("text/plain")) return;
      y.preventDefault(), y.dataTransfer && (y.dataTransfer.dropEffect = "move"), ae.activePage !== h && Wi(h), y.currentTarget?.classList.add("drop-target");
    }
    function ds(h) {
      h.currentTarget?.classList.remove("drop-target");
    }
    async function us(h, y) {
      y.currentTarget?.classList.remove("drop-target");
      let $ = "";
      const z = y.dataTransfer?.getData("application/x-newtab-launcher");
      if (z)
        try {
          $ = String(JSON.parse(z)?.id || "");
        } catch {
        }
      if (!$ && (f.value || window.__activeLauncherLink) && ($ = String(window.__activeLauncherLink?.id || f.value || "")), $) {
        y.preventDefault(), y.stopPropagation(), await $e.moveLinkTo($, h, "常用网站"), await $e.setPage(h);
        return;
      }
      const ce = window;
      typeof ce.importDroppedLauncherItem == "function" && (y.preventDefault(), y.stopPropagation(), await ce.importDroppedLauncherItem(y, "常用网站", h));
    }
    function ps(h) {
      const y = Array.from(h.dataTransfer?.types || []);
      if (!y.includes("application/x-newtab-launcher") && !y.includes("application/x-newtab-bookmark") && !y.includes("text/uri-list") && !y.includes("text/plain")) return;
      h.preventDefault(), h.dataTransfer && (h.dataTransfer.dropEffect = y.includes("application/x-newtab-launcher") ? "move" : "copy"), h.currentTarget?.classList.add("drop-target");
    }
    function hs(h) {
      const y = h.currentTarget;
      y?.contains(h.relatedTarget) || y?.classList.remove("drop-target");
    }
    async function fs(h) {
      h.currentTarget?.classList.remove("drop-target");
      let k = "";
      const $ = h.dataTransfer?.getData("application/x-newtab-launcher");
      if ($)
        try {
          k = String(JSON.parse($)?.id || "");
        } catch {
        }
      if (!k && (f.value || window.__activeLauncherLink) && (k = String(window.__activeLauncherLink?.id || f.value || "")), k) {
        h.preventDefault(), h.stopPropagation(), await $e.moveLinkTo(k, ae.activePage, "常用网站");
        return;
      }
      const z = window;
      if (typeof z.importDroppedLauncherItem == "function") {
        h.preventDefault(), h.stopPropagation(), await z.importDroppedLauncherItem(h, "常用网站", ae.activePage);
        return;
      }
      const ce = h.dataTransfer?.getData("text/plain");
      ce && /^https?:\/\//i.test(ce.trim()) && (h.preventDefault(), h.stopPropagation(), await $e.addLink({
        title: "",
        url: ce.trim(),
        page: ae.activePage
      }));
    }
    function Oi() {
      if (!ht.isOpen) return !1;
      if (typeof document < "u") {
        const h = document.querySelector("#launcher-folder-dialog");
        return !!(h && h.open);
      }
      return !1;
    }
    function gs(h, y) {
      y.preventDefault();
    }
    function ms(h) {
      h.preventDefault(), h.dataTransfer && (h.dataTransfer.dropEffect = "move"), h.currentTarget?.classList.add("drop-target");
    }
    function ws(h) {
      h.currentTarget?.classList.remove("drop-target");
    }
    async function ys(h, y) {
      y.currentTarget?.classList.remove("drop-target"), y.preventDefault(), y.stopPropagation();
      const $ = y.dataTransfer?.getData("application/x-newtab-launcher-folder");
      if ($ && $ !== h) {
        try {
          await $e.moveFolderInto($, h);
        } catch (Se) {
          de.show({ appName: "常用网站", title: "移动未完成", message: Se instanceof Error ? Se.message : "请刷新后核对。" });
        }
        return;
      }
      let z = "";
      const ce = y.dataTransfer?.getData("application/x-newtab-launcher");
      if (ce)
        try {
          z = String(JSON.parse(ce)?.id || "");
        } catch {
        }
      !z && (f.value || window.__activeLauncherLink) && (z = String(window.__activeLauncherLink?.id || f.value || "")), z && await $e.moveLinkTo(z, ae.activePage, h);
    }
    return (h, y) => (c(), w(ee, null, [
      n("section", {
        class: se(["launcher-group launcher-sites size-large", { "home-module-hidden": !s(De).showSites }]),
        "aria-hidden": !s(De).showSites,
        inert: !s(De).showSites,
        onWheel: ts
      }, [
        n("header", {
          class: "launcher-group-head launcher-sites-head",
          onPointerdown: y[5] || (y[5] = G(() => {
          }, ["stop"])),
          onContextmenu: os
        }, [
          n("div", {
            class: "sites-view-switch",
            role: "group",
            "aria-label": s(d)("home.sites.switchAria")
          }, [
            n("button", {
              type: "button",
              disabled: r.value,
              "aria-pressed": i.value === "sites",
              onClick: y[0] || (y[0] = (k) => i.value = "sites")
            }, u(s(d)("home.sites.favoriteSites")), 9, Dc),
            n("button", {
              type: "button",
              disabled: r.value,
              "aria-pressed": i.value === "bookmarks",
              onClick: y[1] || (y[1] = (k) => i.value = "bookmarks")
            }, u(s(d)("home.sites.bookmarks")), 9, Pc)
          ], 8, Ec),
          At(n("div", {
            class: "launcher-page-tabs",
            role: "tablist",
            "aria-label": s(d)("home.sites.pagesAria")
          }, [
            (c(!0), w(ee, null, be(s(ae).pages, (k) => (c(), w("button", {
              key: k,
              type: "button",
              class: se(["launcher-page-tab", { active: k === s(ae).activePage }]),
              "data-page": k,
              role: "tab",
              title: s(d)("home.sites.pageTabTitle", { label: He(k) }),
              onPointerdown: y[2] || (y[2] = G(() => {
              }, ["stop"])),
              onClick: G(($) => Wi(k), ["prevent", "stop"]),
              onContextmenu: G(($) => Zn(k, $), ["prevent", "stop"]),
              onDragover: ($) => cs(k, $),
              onDragleave: y[3] || (y[3] = ($) => ds($)),
              onDrop: ($) => us(k, $)
            }, u(He(k)), 43, Nc))), 128)),
            x.value ? At((c(), w("input", {
              key: 1,
              ref_key: "pageInputRef",
              ref: A,
              class: "launcher-page-input",
              maxlength: "12",
              placeholder: "例如：游戏区",
              "onUpdate:modelValue": y[4] || (y[4] = (k) => I.value = k),
              onKeydown: Qn,
              onBlur: Ni
            }, null, 544)), [
              [zo, I.value]
            ]) : (c(), w("button", {
              key: 0,
              class: "launcher-page-add",
              type: "button",
              title: "添加网站分区，例如游戏区",
              "aria-label": "添加网站分区",
              onClick: Jn
            }, " + "))
          ], 8, Wc), [
            [wi, i.value === "sites"]
          ]),
          i.value === "bookmarks" ? (c(), w("div", Oc)) : W("", !0),
          n("button", {
            class: "launcher-page-help",
            type: "button",
            title: "使用指南：如何创建文件夹与整理网站",
            "aria-label": "使用指南与技巧",
            onClick: m
          }, " ? ")
        ], 32),
        i.value === "bookmarks" ? (c(), ne(s(t), {
          key: 0,
          "header-target": "#bookmark-board-header",
          onBusy: y[6] || (y[6] = (k) => r.value = k)
        })) : W("", !0),
        At(n("div", {
          class: "launcher-page-panel",
          "data-page": s(ae).activePage,
          hidden: !1,
          role: "tabpanel",
          onContextmenu: es,
          onDragover: y[12] || (y[12] = (k) => ps(k)),
          onDragleave: y[13] || (y[13] = (k) => hs(k)),
          onDrop: y[14] || (y[14] = (k) => fs(k))
        }, [
          (c(), ne(Bo, {
            tag: "div",
            class: "launcher-items launcher-site-items",
            key: s(ae).activePage,
            name: f.value || T.value ? "launcher-grid" : ""
          }, {
            default: uo(() => [
              (c(!0), w(ee, null, be(Pi.value, (k) => (c(), w(ee, {
                key: k.key
              }, [
                k.type === "link" ? (c(), w("a", {
                  key: k.key,
                  class: se(["launcher-link", {
                    "is-dragging": f.value === String(k.link.id),
                    "is-wheel-picked": s(Pe).isEditingShortcuts && s(Pe).isLinkInWheel(k.link.url)
                  }]),
                  href: k.link.url,
                  title: k.link.title + (k.link.note ? `
📝 ` + k.link.note : "") + `
🔗 ` + k.link.url,
                  "data-launcher-id": String(k.link.id),
                  target: "_blank",
                  rel: "noreferrer",
                  draggable: "false",
                  onDragstart: y[7] || (y[7] = G(() => {
                  }, ["prevent"])),
                  onPointerdown: ($) => we(k.link, $),
                  onMousedown: y[8] || (y[8] = ($) => is($)),
                  onClick: G(($) => ns(k.link, $), ["prevent"]),
                  onContextmenu: G(($) => ss(k.link, $), ["prevent"])
                }, [
                  Q(ji, {
                    link: k.link
                  }, null, 8, ["link"])
                ], 42, Bc)) : k.type === "folder" ? (c(), w("div", {
                  key: k.key,
                  class: se(["launcher-folder", [
                    `size-${Le(k.folder.groupName)}`,
                    { "is-dragging": T.value === k.folder.groupName }
                  ]]),
                  title: `${k.folder.groupName}
可拖动调整位置；右键调整收藏夹大小`,
                  role: "button",
                  tabindex: "0",
                  "data-launcher-folder": String(k.folder.groupName),
                  draggable: "true",
                  onPointerdown: ($) => st(k.folder.groupName, k.folder, $),
                  onDragstart: ($) => gs(k.folder.groupName, $),
                  onDragover: y[10] || (y[10] = ($) => ms($)),
                  onDragleave: y[11] || (y[11] = ($) => ws($)),
                  onDrop: ($) => ys(k.folder.groupName, $),
                  onClick: ($) => rs(k.folder.groupName, $),
                  onContextmenu: G(($) => as(k.folder.groupName, k.folder.pageName, $), ["prevent"])
                }, [
                  Q(ji, {
                    folder: { title: k.folder.groupName, preview: k.folder.links, count: k.folder.links.length },
                    size: Le(k.folder.groupName)
                  }, {
                    default: uo(() => [
                      n("button", {
                        class: "launcher-folder-del-btn",
                        type: "button",
                        title: `删除文件夹「${k.folder.groupName}」`,
                        "aria-label": "删除文件夹",
                        onPointerdown: y[9] || (y[9] = G(() => {
                        }, ["stop"])),
                        onClick: G(($) => ls(k.folder.groupName), ["stop", "prevent"])
                      }, " ✕ ", 40, Fc)
                    ]),
                    _: 2
                  }, 1032, ["folder", "size"]),
                  n("span", Vc, u(k.folder.links.length), 1)
                ], 42, Hc)) : W("", !0)
              ], 64))), 128)),
              Pi.value.length ? W("", !0) : (c(), w("p", jc, u(Xn.value), 1))
            ]),
            _: 1
          }, 8, ["name"]))
        ], 40, Rc), [
          [wi, i.value === "sites"]
        ])
      ], 42, Ac),
      n("div", Kc, [
        s(De).showHomeNews ? (c(), ne(Ic, { key: 0 })) : W("", !0)
      ]),
      (c(), ne(Pt, { to: "body" }, [
        P.visible ? (c(), w("div", {
          key: 0,
          class: se(["launcher-drag-ghost", [
            P.type === "folder" ? `folder-ghost size-${P.folder?.size}` : "link-ghost"
          ]]),
          style: ke({
            left: `${P.x}px`,
            top: `${P.y}px`
          })
        }, [
          P.type === "folder" && P.folder ? (c(), w(ee, { key: 0 }, [
            n("div", zc, [
              (c(!0), w(ee, null, be(mo(P.folder.links, P.folder.size), (k, $) => (c(), ne(Ki, {
                key: k.id || $,
                link: k,
                mini: !0
              }, null, 8, ["link"]))), 128))
            ]),
            n("span", Gc, u(P.folder.groupName), 1)
          ], 64)) : P.link ? (c(), w(ee, { key: 1 }, [
            Q(Ki, {
              link: P.link
            }, null, 8, ["link"]),
            n("span", Uc, u(P.link.title), 1)
          ], 64)) : W("", !0)
        ], 6)) : W("", !0)
      ])),
      Q(s(o), {
        open: l.value,
        onClose: v
      }, null, 8, ["open"])
    ], 64));
  }
}), Gn = /* @__PURE__ */ Re(Yc, [["__scopeId", "data-v-d8ee25c8"]]), Ro = Object.keys(De);
let $o = !1, di = 0, io, ui;
function an(e) {
  for (const t of Ro)
    Object.prototype.hasOwnProperty.call(e, t) && (De[t] = e[t] !== !1);
}
function qc() {
  const e = De;
  xe.setPrefs(e.showSites, e.showTodo, !e.showTodo && e.showBili), document.body.classList.toggle("hide-weather", !e.showWeather), document.body.classList.toggle("hide-sites", !e.showSites), document.body.classList.toggle("hide-bili", !e.showBili), document.body.classList.toggle("hide-todo", !e.showTodo), document.body.classList.toggle("hide-bookmarks", !e.showBookmarkPanel), e.showBookmarkPanel || Ko.close();
}
const ln = {
  start() {
    if ($o) return;
    $o = !0;
    const e = ++di;
    ui = nt(() => Ro.map((o) => De[o]), qc, { immediate: !0, flush: "sync" });
    const t = globalThis.chrome;
    io = (o, i) => {
      if (i !== "local") return;
      const r = {};
      for (const l of Ro) o[l] && (r[l] = o[l].newValue);
      an(r);
    }, t?.storage?.onChanged?.addListener(io), t?.storage?.local && t.storage.local.get(Ro).then((o) => {
      $o && di === e && an(o || {});
    }).catch((o) => console.warn("[HomePrefs] 读取首页设置失败", o));
  },
  stop() {
    $o = !1, di++, ui?.(), ui = void 0, io && globalThis.chrome?.storage?.onChanged?.removeListener(io), io = void 0;
  }
}, Xc = { class: "launcher-inner" }, Jc = { class: "launcher-overview" }, Qc = ["aria-hidden", "inert", "title"], Zc = { class: "card-head" }, ed = { id: "wx-title" }, td = { id: "weather-body" }, od = { class: "launcher-center" }, id = {
  class: "hero-clock",
  id: "hero-clock"
}, nd = ["aria-hidden", "inert"], sd = { class: "card-head" }, rd = {
  id: "task-thread-home",
  class: "task-thread-home home-music-body"
}, ad = {
  id: "launcher-groups",
  class: "launcher-groups has-sites has-media"
}, ld = /* @__PURE__ */ he({
  __name: "AppLauncher",
  setup(e) {
    const t = ue({ sitesTransparency: 6, weatherTransparency: 6, newsTransparency: 6, playerTransparency: 6 }), o = Object.keys(t);
    function i(l, m) {
      t[l] = typeof m == "number" && Number.isFinite(m) ? Math.max(0, Math.min(80, m)) : 6;
    }
    function r(l, m) {
      if (m === "local")
        for (const v of o) l[v] && i(v, l[v].newValue);
    }
    return je(() => {
      Ho.initWallpaper(), typeof chrome < "u" && chrome.storage?.local && (chrome.storage.local.get(o).then((l) => {
        for (const m of o) i(m, l[m]);
      }), chrome.storage.onChanged.addListener(r));
    }), _t(() => {
      typeof chrome < "u" && chrome.storage?.onChanged && chrome.storage.onChanged.removeListener(r);
    }), (l, m) => (c(), w("section", {
      id: "launcher",
      class: "launcher",
      "aria-label": "快捷入口",
      style: ke({
        "--sites-opacity": (100 - t.sitesTransparency) / 100,
        "--weather-opacity": (100 - t.weatherTransparency) / 100,
        "--news-opacity": (100 - t.newsTransparency) / 100,
        "--player-opacity": (100 - t.playerTransparency) / 100
      })
    }, [
      m[3] || (m[3] = n("div", {
        id: "hero-background-media",
        class: "hero-background-media",
        "aria-hidden": "true"
      }, null, -1)),
      n("div", Xc, [
        n("div", Jc, [
          n("section", {
            class: se(["launcher-widget launcher-weather", { "home-module-hidden": !s(De).showWeather }]),
            "aria-hidden": !s(De).showWeather,
            inert: !s(De).showWeather,
            "data-home-module": "weather",
            title: s(d)("weather.widgetSwitchTip")
          }, [
            n("header", Zc, [
              m[1] || (m[1] = n("span", {
                class: "bar",
                style: { background: "linear-gradient(180deg,#38bdf8,#818cf8)" }
              }, null, -1)),
              n("h2", ed, u(s(d)("weather.widgetTitle")), 1)
            ]),
            n("div", td, [
              s(De).showWeather ? (c(), ne(jn, { key: 0 })) : W("", !0)
            ])
          ], 10, Qc),
          n("div", od, [
            n("div", id, [
              Q(Wl),
              Q(Kn)
            ]),
            n("form", {
              id: "search",
              class: "search",
              onSubmit: m[0] || (m[0] = G(() => {
              }, ["prevent"]))
            }, [
              Q(yn)
            ], 32)
          ]),
          n("section", {
            class: se(["launcher-widget launcher-task-threads launcher-music-card", { "home-module-hidden": !s(De).showHomePlayer }]),
            "aria-hidden": !s(De).showHomePlayer,
            inert: !s(De).showHomePlayer,
            "data-home-module": "taskThreads"
          }, [
            n("header", sd, [
              m[2] || (m[2] = n("span", { class: "bar music-purple" }, null, -1)),
              n("h2", null, u(s(d)("home.music.player")), 1)
            ]),
            n("div", rd, [
              s(De).showHomePlayer ? (c(), ne(zn, { key: 0 })) : W("", !0)
            ])
          ], 10, nd)
        ]),
        n("div", ad, [
          Q(Gn)
        ])
      ]),
      m[4] || (m[4] = n("input", {
        id: "background-input",
        type: "file",
        accept: "image/*,video/mp4,video/webm,.gif,.mp4,.webm",
        multiple: "",
        hidden: ""
      }, null, -1))
    ], 4));
  }
}), Ut = ue(/* @__PURE__ */ new Set()), Lt = ue({}), Fe = ue({});
function pi(e) {
  const t = Ve(e);
  if (!t?.lifecycle.canUnmount || t.lifecycle.canUnmount()) return { ok: !0 };
  const o = t.lifecycle.unmountBlockedMessage || "模块操作尚未结束，不能退出或重载。";
  return de.show({ appName: t.title, title: "操作进行中", message: o, showActions: !1 }), { ok: !1, error: o };
}
const Ce = {
  // 检查应用是否处于运行显示状态（驱动 Dock 上的小圆点：关闭即熄灭，不保留 macOS 风格后台悬浮绿点）
  isRunning(e) {
    return this.isVisible(e);
  },
  // 检查应用当前是否在屏幕上可见（窗口是否打开）
  isVisible(e) {
    const t = Ve(e);
    return t ? t.lifecycle.isVisible() : Zo(e) ? !!Gs[e] : Us(e);
  },
  // 标记应用启动
  markRunning(e) {
    Ut.add(e), (e in Fe || Ve(e)) && (Fe[e] = !0);
  },
  // 获取组件当前的 render key
  getRenderKey(e) {
    return Lt[e] || 0;
  },
  // 打开 / 显示应用窗口
  openApp(e) {
    const t = Ve(e);
    if (t) {
      Me.open(e), t.lifecycle.isVisible() && this.markRunning(e);
      return;
    }
    if (this.markRunning(e), Zo(e)) {
      Hi.open(e);
      return;
    }
    Me.open(e);
  },
  // 隐藏/关闭窗口：立即退出可见运行态并熄灭 Dock 指示绿点
  hideApp(e) {
    if (Ut.delete(e), Ve(e)) {
      Me.close(e);
      return;
    }
    if (Zo(e)) {
      Hi.close(e);
      return;
    }
    Me.close(e);
  },
  // 真正的关闭（Quit / 彻底从内存与 DOM 中卸载销毁，熄灭小圆点）
  async quitApp(e) {
    if (Ve(e)) {
      const r = pi(e);
      if (!r.ok) return r;
      const l = Ve(e)?.lifecycle.beforeQuit;
      if (l) {
        const a = xt(e);
        try {
          await l();
        } catch {
          const I = "后台停止未确认，窗口保留；未自动重试，请检查后台状态。";
          return de.show({ appName: Ve(e).title, title: "未退出", message: I, showActions: !1 }), { ok: !1, error: I };
        }
        if (xt(e) !== a) return { ok: !1, error: "窗口已有后续操作，未卸载。" };
        const x = pi(e);
        if (!x.ok) return x;
      }
      const m = Me.close(e), v = xt(e);
      return Ut.delete(e), Fe[e] = !1, gt.removeActiveTool(e), await m, await mt(), xt(e) === v ? { ok: !0 } : { ok: !1, error: "模块已有后续操作，退出状态已变化。" };
    }
    this.hideApp(e), Ut.delete(e), gt.removeActiveTool(e), e in Fe && (Fe[e] = !1);
    const t = zs;
    t.activeId === e && (t.activeId = "");
    const o = t.openOrder.indexOf(e);
    o >= 0 && t.openOrder.splice(o, 1);
    const i = t.activeTools.indexOf(e);
    i >= 0 && t.activeTools.splice(i, 1), Me.render();
  },
  // 重新加载（Reload / 单应用热重启，重新初始化组件）
  async reloadApp(e) {
    const t = Ve(e);
    if (t) {
      if (t.lifecycle.canOpen && !t.lifecycle.canOpen()) return { ok: !1, error: "模块当前不能打开，未重载窗口。" };
      const o = pi(e);
      if (!o.ok) return o;
      const i = Me.close(e), r = xt(e);
      return await i, xt(e) !== r ? { ok: !1, error: "模块已有后续操作，重载已取消。" } : (Fe[e] = !1, await mt(), xt(e) !== r ? { ok: !1, error: "模块已有后续操作，未重新打开。" } : (Lt[e] = (Lt[e] || 0) + 1, Me.open(e), t.lifecycle.isVisible() ? (this.markRunning(e), { ok: !0 }) : { ok: !1, error: "模块当前不能打开，未重新显示窗口。" }));
    }
    this.hideApp(e), e in Fe ? (Fe[e] = !1, await mt(), Lt[e] = (Lt[e] || 0) + 1, Fe[e] = !0) : Lt[e] = (Lt[e] || 0) + 1, await mt(), this.openApp(e);
  }
}, no = /* @__PURE__ */ he({
  __name: "DockCardModuleHost",
  props: {
    id: {}
  },
  setup(e) {
    const o = Ve(e.id);
    if (!o || o.presentation !== "card") throw new Error("Unknown registered workspace card");
    const i = o;
    i.mountPolicy === "workspace-ready" && Ce.markRunning(i.id), nt(i.lifecycle.isVisible, (x) => {
      x && Ce.markRunning(i.id);
    }, { immediate: !0, flush: "sync" });
    const r = re(() => !!Fe[i.id]);
    function l() {
      try {
        i.lifecycle.hide();
      } catch {
      }
      (wt.activeId === i.id || wt.activeId === i.rootId) && (wt.activeId = null), Ce.hideApp(i.id), kn(wt.activeId);
    }
    function m() {
      Ce.reloadApp(i.id);
    }
    function v() {
      typeof window < "u" && window.location.reload();
    }
    const a = q({
      loader: i.loadView,
      onError(x, I, A, f) {
        f <= 2 ? I() : A();
      },
      errorComponent: he({
        setup: () => () => i.lifecycle.isVisible() ? Ee("section", { class: "card wide card-fullscreen", role: "alert" }, [
          Ee("h2", i.title),
          Ee("p", "工作区切片加载受阻（可能因插件重载或切片更新）。可点击「重新加载模块」，或返回首页。"),
          Ee("div", { style: "display: flex; gap: 10px; margin-top: 14px;" }, [
            Ee("button", {
              type: "button",
              style: "padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--primary, #3b82f6); color: #fff; cursor: pointer; font-size: 12px; font-weight: 500;",
              onClick: v
            }, "⟳ 刷新标签页 (加载最新版)"),
            Ee("button", {
              type: "button",
              style: "padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
              onClick: m
            }, "↻ 重新加载模块"),
            Ee("button", {
              type: "button",
              style: "padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
              onClick: l
            }, "返回首页")
          ])
        ]) : null
      })
    });
    return ho(() => {
      l(), Ut.delete(i.id), delete Fe[i.id];
    }), (x, I) => r.value ? (c(), ne(bn(s(a)), {
      key: s(Ce).getRenderKey(s(i).id)
    })) : W("", !0);
  }
}), cd = { class: "logicweaver-workspaces-layer" }, dd = {
  key: 0,
  id: "daily-section",
  class: "wrap"
}, ud = { id: "vue-todoist-root" }, pd = { id: "vue-bili-favorites-root" }, hd = { id: "vue-aihot-root" }, fd = ["hidden"], gd = /* @__PURE__ */ he({
  __name: "AppWorkspaces",
  setup(e) {
    const t = X(!!wt.activeId);
    return je(() => {
      t.value || (typeof window < "u" && "requestIdleCallback" in window ? window.requestIdleCallback(() => {
        t.value = !0;
      }, { timeout: 80 }) : setTimeout(() => {
        t.value = !0;
      }, 40));
    }), (o, i) => (c(), w("div", cd, [
      t.value ? (c(), w("main", dd, [
        n("div", ud, [
          Q(no, { id: "todoist" })
        ]),
        n("div", pd, [
          Q(no, { id: "daily-bilibili" })
        ]),
        n("div", hd, [
          Q(no, { id: "daily-aihot" })
        ]),
        n("div", {
          id: "vue-multica-root",
          hidden: s(wt).activeId !== "multica"
        }, [
          Q(no, { id: "multica" })
        ], 8, fd),
        Q(no, { id: "card-github" })
      ])) : W("", !0)
    ]));
  }
}), md = /* @__PURE__ */ Re(gd, [["__scopeId", "data-v-0799b753"]]), wd = ["aria-label"], yd = { class: "dock-menu-head" }, vd = { class: "dock-menu-title" }, bd = ["src", "alt"], kd = {
  key: 1,
  class: "dock-menu-emoji"
}, _d = { class: "dock-menu-text" }, xd = { class: "dock-menu-text" }, Cd = { class: "dock-menu-text" }, Ld = /* @__PURE__ */ he({
  __name: "DockContextMenu",
  props: {
    target: {}
  },
  emits: ["close", "action"],
  setup(e, { emit: t }) {
    const o = e, i = t, r = re(() => !o.target || o.target.type !== "tool" ? !1 : Ce.isRunning(o.target.id)), l = re(() => !o.target || o.target.type !== "tool" ? !1 : Ce.isVisible(o.target.id)), { menuRef: m, style: v } = fr({
      visible: () => !!o.target,
      anchor: () => o.target || { x: 0, y: 0 },
      placement: Ft.position === "top" ? "below" : "above",
      align: "center",
      gap: 12,
      dismiss: () => i("close")
    });
    function a() {
      o.target && (Ce.openApp(o.target.id), i("close"));
    }
    function x() {
      o.target && (Ce.hideApp(o.target.id), i("close"));
    }
    async function I() {
      o.target && (await Ce.reloadApp(o.target.id), i("close"));
    }
    async function A() {
      if (!o.target) return;
      const g = o.target;
      if ((await Ce.quitApp(g.id))?.ok === !1) {
        i("close");
        return;
      }
      de.show({
        appName: g.title,
        title: d("dock.quitDone"),
        subtitle: d("dock.quitSubtitle"),
        icon: g.icon || "assets/logo.png",
        duration: 2800
      }), i("close");
    }
    async function f() {
      if (!o.target) return;
      const g = o.target, p = Tt.uninstall(g.id);
      i("close"), await p || de.show({
        appName: g.title,
        title: "入口停用未确认",
        subtitle: Tt.state.errorMessage || "请打开模块管理核对当前启用状态",
        icon: g.icon || "assets/logo.png",
        duration: 4e3
      });
    }
    function T() {
      if (!o.target) return;
      const p = {
        "daily-bilibili": "https://www.bilibili.com",
        "card-github": "https://github.com",
        "daily-aihot": "https://news.ycombinator.com"
      }[o.target.id] || "https://www.bilibili.com";
      window.open(p, "_blank"), i("close");
    }
    return (g, p) => (c(), ne(Pt, { to: "body" }, [
      e.target ? (c(), w("div", {
        key: 0,
        ref_key: "menuRef",
        ref: m,
        role: "group",
        "aria-label": `${e.target.title}操作`,
        class: "dock-context-menu",
        style: ke(s(v)),
        onClick: p[1] || (p[1] = G(() => {
        }, ["stop"])),
        onContextmenu: p[2] || (p[2] = G(() => {
        }, ["prevent"]))
      }, [
        n("div", yd, [
          n("div", vd, [
            e.target.icon ? (c(), w("img", {
              key: 0,
              class: "dock-menu-icon",
              src: e.target.icon,
              alt: e.target.title
            }, null, 8, bd)) : e.target.emoji ? (c(), w("span", kd, u(e.target.emoji), 1)) : W("", !0),
            n("strong", null, u(e.target.title), 1)
          ]),
          e.target.type === "tool" ? (c(), w("span", {
            key: 0,
            class: se(["dock-status-tag", { "is-running": r.value }])
          }, [
            p[3] || (p[3] = n("span", { class: "dock-status-dot" }, null, -1)),
            lt(" " + u(r.value ? s(d)("dock.menu.running") : s(d)("dock.menu.notStarted")), 1)
          ], 2)) : W("", !0)
        ]),
        p[12] || (p[12] = n("div", { class: "dock-menu-divider" }, null, -1)),
        e.target.type === "tool" ? (c(), w(ee, { key: 0 }, [
          l.value ? (c(), w("button", {
            key: 1,
            type: "button",
            class: "dock-menu-item",
            onClick: x
          }, [
            p[5] || (p[5] = n("span", { class: "dock-menu-symbol" }, "−", -1)),
            n("span", null, u(s(d)("dock.menu.hideWindow")), 1)
          ])) : (c(), w("button", {
            key: 0,
            type: "button",
            class: "dock-menu-item",
            onClick: a
          }, [
            p[4] || (p[4] = n("span", { class: "dock-menu-symbol" }, "↗", -1)),
            n("span", null, u(s(d)("dock.menu.openWindow")), 1)
          ])),
          n("button", {
            type: "button",
            class: "dock-menu-item",
            onClick: I
          }, [
            p[6] || (p[6] = n("span", { class: "dock-menu-symbol" }, "⟲", -1)),
            n("div", _d, [
              n("span", null, u(s(d)("dock.menu.reloadApp")), 1),
              n("small", null, u(s(d)("dock.menu.reloadSub")), 1)
            ])
          ]),
          p[9] || (p[9] = n("div", { class: "dock-menu-divider" }, null, -1)),
          n("button", {
            type: "button",
            class: "dock-menu-item",
            onClick: f
          }, [
            p[7] || (p[7] = n("span", { class: "dock-menu-symbol" }, "📌", -1)),
            n("div", xd, [
              n("span", null, u(s(d)("dock.menu.removeFromDock")), 1),
              n("small", null, u(s(d)("dock.menu.removeSub")), 1)
            ])
          ]),
          n("button", {
            type: "button",
            class: "dock-menu-item item-danger",
            onClick: A
          }, [
            p[8] || (p[8] = n("span", { class: "dock-menu-symbol" }, "✕", -1)),
            n("div", Cd, [
              n("span", null, u(s(d)("dock.menu.quitApp")), 1),
              n("small", null, u(s(d)("dock.menu.quitSub")), 1)
            ])
          ])
        ], 64)) : e.target.type === "card" ? (c(), w("button", {
          key: 1,
          type: "button",
          class: "dock-menu-item",
          onClick: T
        }, [
          p[10] || (p[10] = n("span", { class: "dock-menu-symbol" }, "↗", -1)),
          n("span", null, u(s(d)("dock.menu.openOfficial")), 1)
        ])) : (c(), w("button", {
          key: 2,
          type: "button",
          class: "dock-menu-item",
          onClick: p[0] || (p[0] = (b) => i("close"))
        }, [...p[11] || (p[11] = [
          n("span", { class: "dock-menu-symbol" }, "🏠", -1),
          n("span", null, "返回常用主页", -1)
        ])]))
      ], 44, wd)) : W("", !0)
    ]));
  }
}), Sd = /* @__PURE__ */ Re(Ld, [["__scopeId", "data-v-1db4d5bf"]]), Td = { class: "mac-dock-shelf" }, $d = ["data-dock-target", "title", "onPointerdown", "onClick", "onContextmenu"], Md = ["src", "alt"], Id = {
  key: 0,
  class: "mac-dock-dot",
  "aria-hidden": "true"
}, Ad = ["title"], Ed = ["alt"], Dd = ["data-dock-tool", "title", "onPointerdown", "onClick", "onContextmenu"], Pd = ["src", "alt"], Wd = {
  key: 1,
  class: "mac-dock-emoji",
  "aria-hidden": "true"
}, Nd = {
  key: 2,
  class: "mac-dock-dot",
  "aria-hidden": "true"
}, Od = {
  key: 3,
  class: "mac-dock-badge"
}, Rd = ["title"], Bd = ["src"], Hd = {
  key: 1,
  class: "mac-dock-emoji"
}, Fd = /* @__PURE__ */ he({
  __name: "MacDock",
  setup(e) {
    const t = re(() => Ft), o = X(null), i = re(() => Object.fromEntries(Ft.tools.map((N) => {
      const O = Ve(N.id)?.badgeCount?.() || 0;
      return [N.id, Number.isFinite(O) ? Math.max(0, Math.floor(O)) : 0];
    })));
    function r(N) {
      N.stopPropagation(), o.value = null, A(N.currentTarget), Tt.state.isOpen ? Tt.close() : Tt.open();
    }
    function l(N, O) {
      O.stopPropagation(), o.value = null, A(O.currentTarget), gt.triggerItem("target", N);
    }
    function m(N, O) {
      const F = O.currentTarget.getBoundingClientRect(), pe = Ft.position, we = pe === "left" || pe === "right";
      o.value = {
        type: "card",
        id: N.id,
        title: N.title,
        icon: N.icon,
        x: we ? pe === "left" ? F.right + 8 : F.left - 8 : F.left + F.width / 2,
        y: we ? F.top + F.height / 2 : pe === "top" ? F.bottom + 8 : F.top
      };
    }
    function v(N) {
      N.stopPropagation(), o.value = null, A(N.currentTarget), gt.triggerItem("home", "home-launcher");
    }
    function a(N, O) {
      O.stopPropagation(), o.value = null, A(O.currentTarget), Ve(N) || Ce.markRunning(N), gt.triggerItem("tool", N);
    }
    function x(N, O) {
      const F = O.currentTarget.getBoundingClientRect(), pe = Ft.position, we = pe === "left" || pe === "right";
      o.value = {
        type: "tool",
        id: N.id,
        title: N.title,
        icon: N.icon,
        emoji: N.emoji,
        x: we ? pe === "left" ? F.right + 8 : F.left - 8 : F.left + F.width / 2,
        y: we ? F.top + F.height / 2 : pe === "top" ? F.bottom + 8 : F.top
      };
    }
    const I = /* @__PURE__ */ new Map();
    function A(N) {
      if (!N || (I.get(N)?.cancel(), window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
      const O = N.animate([
        { translate: "0 0", offset: 0 },
        { translate: "0 -8px", offset: 0.35 },
        { translate: "0 0", offset: 0.65 },
        { translate: "0 -2px", offset: 0.85 },
        { translate: "0 0", offset: 1 }
      ], { duration: 350, easing: "ease" });
      I.set(N, O);
      const E = () => {
        I.get(N) === O && I.delete(N);
      };
      O.onfinish = E, O.oncancel = E;
    }
    const f = X(null), T = ue({
      visible: !1,
      x: 0,
      y: 0,
      width: 40,
      height: 40,
      item: null,
      type: "tool"
    }), g = X(null), p = X(null), b = re(() => g.value || t.value.cards), C = re(() => p.value || t.value.tools);
    let D = "", S = 0, B = !1, V = 0;
    function M(N, O, E) {
      if (E.button !== 0 || E.target.closest(".mac-dock-market-btn")) return;
      const we = E.currentTarget.getBoundingClientRect();
      B = !1, f.value = {
        type: N,
        id: O.id,
        item: O,
        startX: E.clientX,
        startY: E.clientY,
        initialLeft: we.left,
        initialTop: we.top,
        width: we.width,
        height: we.height
      }, window.addEventListener("pointermove", L), window.addEventListener("pointerup", _), window.addEventListener("pointercancel", _);
    }
    function L(N) {
      if (!f.value) return;
      const O = N.clientX - f.value.startX, E = N.clientY - f.value.startY, F = Math.hypot(O, E);
      if (!B && F > 5 && (B = !0, T.visible = !0, T.item = f.value.item, T.type = f.value.type, T.width = f.value.width, T.height = f.value.height, f.value.type === "card" ? g.value = [...t.value.cards] : p.value = [...t.value.tools]), !B) return;
      T.x = N.clientX - T.width / 2, T.y = N.clientY - T.height / 2;
      const we = document.elementsFromPoint(N.clientX, N.clientY).find(
        (We) => We.classList.contains("mac-dock-item") && !We.classList.contains("mac-dock-market-btn")
      );
      if (!we) return;
      const st = we.getAttribute("data-dock-target"), Be = we.getAttribute("data-dock-tool"), dt = f.value.type, ut = f.value.id, Ke = Date.now();
      if (dt === "card" && st && st !== ut && st !== "home-launcher") {
        const We = we.getBoundingClientRect(), Ie = We.left + We.width / 2;
        if (Math.abs(N.clientX - Ie) > We.width * 0.55 || st === D && Ke - S < 180) return;
        const ye = [...g.value || t.value.cards], He = ye.findIndex((Le) => Le.id === ut), et = ye.findIndex((Le) => Le.id === st);
        if (He >= 0 && et >= 0 && He !== et) {
          const Le = ye.splice(He, 1)[0];
          ye.splice(et, 0, Le), g.value = ye, D = st, S = Ke;
        }
      } else if (dt === "tool" && Be && Be !== ut) {
        const We = we.getBoundingClientRect(), Ie = We.left + We.width / 2;
        if (Math.abs(N.clientX - Ie) > We.width * 0.55 || Be === D && Ke - S < 180) return;
        const ye = [...p.value || t.value.tools], He = ye.findIndex((Le) => Le.id === ut), et = ye.findIndex((Le) => Le.id === Be);
        if (He >= 0 && et >= 0 && He !== et) {
          const Le = ye.splice(He, 1)[0];
          ye.splice(et, 0, Le), p.value = ye, D = Be, S = Ke;
        }
      }
    }
    function _() {
      window.removeEventListener("pointermove", L), window.removeEventListener("pointerup", _), window.removeEventListener("pointercancel", _), B && f.value && (V = Date.now() + 250, f.value.type === "card" && g.value ? gt.reorderCards(g.value.map((N) => N.id)) : f.value.type === "tool" && p.value && gt.reorderTools(p.value.map((N) => N.id))), T.visible = !1, T.item = null, g.value = null, p.value = null, f.value = null, B = !1, D = "";
    }
    function P(N, O) {
      Date.now() < V || l(N, O);
    }
    function _e(N, O) {
      Date.now() < V || a(N, O);
    }
    return ho(() => {
      for (const N of I.values()) N.cancel();
      I.clear(), window.removeEventListener("pointermove", L), window.removeEventListener("pointerup", _), window.removeEventListener("pointercancel", _);
    }), (N, O) => (c(), w(ee, null, [
      n("div", Td, [
        Q(Bo, {
          tag: "div",
          class: "mac-dock-group mac-dock-cards-group",
          name: "dock-item-motion"
        }, {
          default: uo(() => [
            (c(!0), w(ee, null, be(b.value, (E) => (c(), w("button", {
              key: E.id,
              class: se(["mac-dock-item", {
                "is-active": t.value.activeTargetId === E.id,
                "is-drag-origin": f.value && f.value.id === E.id
              }]),
              type: "button",
              "data-dock-target": E.id,
              title: E.title,
              onPointerdown: (F) => M("card", E, F),
              onClick: G((F) => P(E.id, F), ["stop"]),
              onContextmenu: G((F) => m(E, F), ["prevent"])
            }, [
              n("img", {
                class: "mac-dock-icon",
                src: E.icon,
                alt: E.title
              }, null, 8, Md),
              t.value.activeTargetId === E.id ? (c(), w("span", Id)) : W("", !0)
            ], 42, $d))), 128))
          ]),
          _: 1
        }),
        O[6] || (O[6] = n("div", {
          class: "mac-dock-divider",
          "aria-hidden": "true"
        }, null, -1)),
        n("button", {
          class: "mac-dock-item",
          type: "button",
          "data-dock-target": "home-launcher",
          title: s(d)("dock.home"),
          onClick: O[0] || (O[0] = G((E) => v(E), ["stop"]))
        }, [
          n("img", {
            class: "mac-dock-icon",
            src: "assets/nav-home.svg",
            alt: s(d)("dock.home")
          }, null, 8, Ed)
        ], 8, Ad),
        O[7] || (O[7] = n("div", {
          class: "mac-dock-divider mac-dock-divider-dark",
          "aria-hidden": "true"
        }, null, -1)),
        Q(Bo, {
          tag: "div",
          class: "mac-dock-group mac-dock-tools-group",
          name: "dock-item-motion"
        }, {
          default: uo(() => [
            (c(!0), w(ee, null, be(C.value, (E) => (c(), w("button", {
              key: E.id,
              class: se(["mac-dock-item", {
                "is-active": s(Ce).isRunning(E.id),
                "is-drag-origin": f.value && f.value.id === E.id
              }]),
              type: "button",
              "data-dock-tool": E.id,
              title: E.title,
              onPointerdown: (F) => M("tool", E, F),
              onClick: G((F) => _e(E.id, F), ["stop"]),
              onContextmenu: G((F) => x(E, F), ["prevent"])
            }, [
              E.icon ? (c(), w("img", {
                key: 0,
                class: "mac-dock-icon",
                src: E.icon,
                alt: E.title
              }, null, 8, Pd)) : E.emoji ? (c(), w("span", Wd, u(E.emoji), 1)) : W("", !0),
              s(Ce).isRunning(E.id) ? (c(), w("span", Nd)) : W("", !0),
              i.value[E.id] > 0 ? (c(), w("span", Od, u(i.value[E.id] > 99 ? "99+" : i.value[E.id]), 1)) : W("", !0)
            ], 42, Dd))), 128))
          ]),
          _: 1
        }),
        n("button", {
          class: "mac-dock-item",
          type: "button",
          title: "设置",
          "aria-label": "设置",
          onClick: O[1] || (O[1] = G((E) => s(Et).toggle(), ["stop"]))
        }, [...O[4] || (O[4] = [
          n("span", {
            class: "mac-dock-emoji",
            "aria-hidden": "true"
          }, "⚙️", -1)
        ])]),
        n("button", {
          class: se(["mac-dock-item mac-dock-market-btn", { "is-active": s(Tt).state.isOpen }]),
          type: "button",
          title: s(d)("dock.market"),
          onClick: O[2] || (O[2] = G((E) => r(E), ["stop"]))
        }, [...O[5] || (O[5] = [
          n("span", {
            class: "mac-dock-market-icon",
            "aria-hidden": "true"
          }, "🧩", -1)
        ])], 10, Rd)
      ]),
      (c(), ne(Pt, { to: "body" }, [
        T.visible && T.item ? (c(), w("div", {
          key: 0,
          class: "mac-dock-drag-ghost",
          style: ke({
            width: T.width + "px",
            height: T.height + "px",
            transform: "translate3d(" + T.x + "px," + T.y + "px, 0)"
          }),
          "aria-hidden": "true"
        }, [
          T.item.icon ? (c(), w("img", {
            key: 0,
            class: "mac-dock-icon",
            src: T.item.icon,
            alt: ""
          }, null, 8, Bd)) : T.item.emoji ? (c(), w("span", Hd, u(T.item.emoji), 1)) : W("", !0)
        ], 4)) : W("", !0)
      ])),
      Q(Sd, {
        target: o.value,
        onClose: O[3] || (O[3] = (E) => o.value = null)
      }, null, 8, ["target"])
    ], 64));
  }
}), Un = /* @__PURE__ */ Re(Fd, [["__scopeId", "data-v-556caabc"]]), Vd = {
  id: "win-toast-container",
  class: "win-toast-container",
  "aria-live": "polite",
  "aria-relevant": "additions"
}, jd = ["data-toast-fingerprint", "onMouseenter", "onMouseleave"], Kd = { class: "win-toast-head" }, zd = ["src"], Gd = { class: "win-toast-app" }, Ud = { class: "win-toast-time" }, Yd = ["title", "aria-label", "onClick"], qd = ["onClick"], Xd = { class: "win-toast-title" }, Jd = {
  key: 0,
  class: "win-toast-subtitle"
}, Qd = {
  key: 1,
  class: "win-toast-snippet"
}, Zd = {
  key: 0,
  class: "win-toast-actions"
}, eu = ["onClick"], tu = ["onClick"], ou = /* @__PURE__ */ he({
  __name: "NotificationHost",
  setup(e) {
    const t = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Map(), i = /* @__PURE__ */ new Map(), r = X({}), l = X({});
    let m = null;
    function v(g) {
      const p = t.get(g);
      p !== void 0 && clearTimeout(p), t.delete(g);
    }
    function a(g, p = g.duration) {
      v(g.id), i.set(g.id, p), o.set(g.id, Date.now()), l.value[g.id] = !1, r.value[g.id] = Math.max(0, Math.min(100, p / g.duration * 100)), mt(() => requestAnimationFrame(() => {
        r.value[g.id] = 0;
      })), t.set(g.id, window.setTimeout(() => {
        t.delete(g.id), de.close(g.id);
      }, p));
    }
    function x(g) {
      v(g.id);
      const p = Date.now() - (o.get(g.id) || Date.now()), b = Math.max(0, (i.get(g.id) ?? g.duration) - p);
      i.set(g.id, b), l.value[g.id] = !0, r.value[g.id] = Math.max(0, Math.min(100, b / g.duration * 100));
    }
    function I(g) {
      a(g, Math.max(1500, i.get(g.id) ?? g.duration));
    }
    function A(g) {
      v(g.id), de.close(g.id);
    }
    function f(g) {
      if (po.markRead(g.historyId || g.id), A(g), !g.onClick) {
        g.target && po.openTarget(g.target);
        return;
      }
      try {
        Promise.resolve(g.onClick()).catch((p) => console.warn("Notification action failed", p));
      } catch (p) {
        console.warn("Notification action failed", p);
      }
    }
    function T(g) {
      const p = Math.max(500, i.get(g.id) ?? g.duration);
      return {
        width: `${r.value[g.id] ?? 100}%`,
        transition: l.value[g.id] ? "none" : `width ${p}ms linear`
      };
    }
    return je(() => {
      m = new MutationObserver(() => {
        const p = new Set(wo.map((b) => b.id));
        for (const b of wo)
          !b.closing && !t.has(b.id) && !i.has(b.id) && a(b);
        for (const b of i.keys())
          p.has(b) || (v(b), i.delete(b), o.delete(b), delete r.value[b], delete l.value[b]);
      });
      const g = document.getElementById("win-toast-container");
      g && m.observe(g, { childList: !0 });
      for (const p of wo) a(p);
    }), ho(() => {
      m?.disconnect(), m = null;
      for (const g of t.values()) clearTimeout(g);
      t.clear();
    }), (g, p) => (c(), ne(Pt, { to: "body" }, [
      n("div", Vd, [
        Q(Bo, { name: "win-toast" }, {
          default: uo(() => [
            (c(!0), w(ee, null, be(s(wo), (b) => (c(), w("article", {
              key: b.id,
              class: se(["win-toast-card", [b.appType, { closing: b.closing }]]),
              "data-toast-fingerprint": b.fingerprint,
              onMouseenter: (C) => x(b),
              onMouseleave: (C) => I(b)
            }, [
              n("header", Kd, [
                n("img", {
                  src: b.icon,
                  class: "win-toast-icon",
                  alt: ""
                }, null, 8, zd),
                n("span", Gd, u(b.appName), 1),
                n("span", Ud, u(s(d)("notifications.justNow")), 1),
                n("button", {
                  type: "button",
                  class: "win-toast-close",
                  title: s(d)("common.close"),
                  "aria-label": s(d)("common.close"),
                  onClick: (C) => A(b)
                }, "✕", 8, Yd)
              ]),
              n("button", {
                type: "button",
                class: "win-toast-body win-toast-body-button",
                onClick: (C) => f(b)
              }, [
                n("span", Xd, u(b.title), 1),
                b.subtitle ? (c(), w("span", Jd, u(b.subtitle), 1)) : W("", !0),
                b.message ? (c(), w("span", Qd, u(b.message), 1)) : W("", !0)
              ], 8, qd),
              b.showActions && b.actionLabel ? (c(), w("footer", Zd, [
                n("button", {
                  type: "button",
                  class: "win-toast-btn primary",
                  onClick: (C) => f(b)
                }, u(b.actionLabel), 9, eu),
                n("button", {
                  type: "button",
                  class: "win-toast-btn",
                  onClick: (C) => A(b)
                }, u(s(d)("common.close")), 9, tu)
              ])) : W("", !0),
              n("div", {
                class: "win-toast-progress",
                style: ke(T(b))
              }, null, 4)
            ], 42, jd))), 128))
          ]),
          _: 1
        })
      ])
    ]));
  }
}), Yn = /* @__PURE__ */ Re(ou, [["__scopeId", "data-v-d1eb92c2"]]), iu = ["id"], nu = /* @__PURE__ */ he({
  __name: "DockModuleHost",
  setup(e) {
    const t = Ln().filter((o) => o.presentation !== "card").map((o) => {
      nt(o.lifecycle.isVisible, (r) => {
        r && Ce.markRunning(o.id);
      }, { immediate: !0, flush: "sync" });
      const i = he({
        setup: () => () => Ee("section", { class: "dock-module-load-error", role: "alert" }, [
          Ee("div", { style: "display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;" }, [
            Ee("strong", { style: "font-size: 13px; color: var(--heading);" }, `${o.title} 加载受阻`),
            Ee("span", { style: "font-size: 11px; padding: 2px 6px; border-radius: 4px; background: var(--surface); color: var(--muted); border: 1px solid var(--border);" }, "代码可能已更新")
          ]),
          Ee("p", { style: "font-size: 12px; line-height: 1.5; color: var(--muted); margin: 0 0 12px 0;" }, "模块分块代码未就绪。若刚才在终端编写或重新构建了扩展，点击「刷新标签页」即可立即同步最新切片。"),
          Ee("div", { style: "display: flex; gap: 8px;" }, [
            Ee("button", {
              type: "button",
              style: "padding: 5px 12px; border-radius: 6px; border: 1px solid var(--border); background: var(--primary, #3b82f6); color: #fff; cursor: pointer; font-size: 12px; font-weight: 500;",
              onClick: () => {
                typeof window < "u" && window.location.reload();
              }
            }, "⟳ 刷新标签页"),
            Ee("button", {
              type: "button",
              style: "padding: 5px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
              onClick: () => {
                Ce.reloadApp(o.id);
              }
            }, "↻ 重试"),
            Ee("button", {
              type: "button",
              style: "padding: 5px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
              onClick: () => {
                Ce.hideApp(o.id);
              }
            }, "隐藏")
          ])
        ])
      });
      return {
        definition: o,
        mounted: re(() => !!Fe[o.id]),
        view: q({
          loader: o.loadView,
          onError(r, l, m, v) {
            v <= 2 ? l() : m();
          },
          errorComponent: i
        })
      };
    });
    return ho(() => {
      for (const { definition: o } of t)
        Me.close(o.id), Ut.delete(o.id), Fe[o.id] = !1;
    }), (o, i) => (c(!0), w(ee, null, be(s(t), (r) => At((c(), w("div", {
      id: r.definition.rootId,
      key: r.definition.id
    }, [
      r.mounted.value ? (c(), ne(bn(r.view), {
        key: s(Ce).getRenderKey(r.definition.id)
      })) : W("", !0)
    ], 8, iu)), [
      [wi, r.definition.lifecycle.isVisible()]
    ])), 128));
  }
}), su = /* @__PURE__ */ Re(nu, [["__scopeId", "data-v-fc77be0a"]]);
function cn(e) {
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
function ru(e, t) {
  const o = String(e || "").trim();
  if (o)
    try {
      const i = new URL(o, t);
      return i.protocol !== "http:" && i.protocol !== "https:" ? void 0 : i.href;
    } catch {
      return;
    }
}
function qn(e) {
  return e.replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/&#(\d+);/g, (t, o) => {
    const i = Number(o);
    return Number.isFinite(i) ? String.fromCodePoint(i) : "";
  }).replace(/&#x([0-9a-f]+);/gi, (t, o) => {
    const i = parseInt(o, 16);
    return Number.isFinite(i) ? String.fromCodePoint(i) : "";
  }).replace(/\s+/g, " ").trim();
}
function Mo(e, t) {
  const o = /<meta\b[^>]*>/gi;
  let i;
  for (; (i = o.exec(e)) !== null; ) {
    const r = i[0], l = r.match(/\b(?:property|name)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i), m = (l?.[1] ?? l?.[2] ?? l?.[3] ?? "").toLowerCase();
    if (!m || !t.includes(m)) continue;
    const v = r.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i), a = v?.[1] ?? v?.[2] ?? v?.[3];
    if (a && a.trim())
      return qn(a);
  }
}
function au(e, t) {
  const o = String(e || "").slice(0, 12e4), i = o.match(/<title[^>]*>([\s\S]*?)<\/title>/i), r = Mo(o, ["og:title", "twitter:title"]), l = i ? qn(i[1]) : void 0, m = Mo(o, ["og:description", "twitter:description", "description"]), v = Mo(o, ["og:image", "twitter:image", "twitter:image:src"]), a = Mo(o, ["og:site_name", "application-name"]);
  return {
    title: r || l || void 0,
    description: m,
    imageUrl: ru(v, t),
    siteName: a
  };
}
const ve = ue({
  isOpen: !1,
  target: null,
  metaLoading: !1,
  meta: null
}), Io = /* @__PURE__ */ new Map();
let Yt, so = 0;
async function dn(e, t = !1) {
  if (!e) return;
  if (!t && Io.has(e)) {
    ve.meta = Io.get(e), ve.metaLoading = !1;
    return;
  }
  Yt?.abort();
  const o = new AbortController();
  Yt = o;
  const i = ++so;
  ve.metaLoading = !0, ve.meta = null;
  const r = setTimeout(() => o.abort(), 8e3);
  try {
    const l = await fetch(e, {
      method: "GET",
      signal: o.signal,
      credentials: "omit",
      redirect: "follow"
    });
    if (i !== so || o.signal.aborted) return;
    if (!l.ok)
      throw new Error(`HTTP ${l.status}`);
    const m = l.headers.get("content-type") || "";
    if (m && !/html|xml|text/i.test(m)) {
      const I = {
        siteName: new URL(e).hostname,
        fetchedAt: Date.now()
      };
      Io.set(e, I), ve.meta = I;
      return;
    }
    const v = await l.text();
    if (i !== so || o.signal.aborted) return;
    const x = { ...au(v, l.url || e), fetchedAt: Date.now() };
    Io.set(e, x), ve.meta = x;
  } catch (l) {
    if (i !== so || o.signal.aborted) return;
    ve.meta = {
      fetchedAt: Date.now(),
      error: l?.message || "未能读取站点元信息"
    };
  } finally {
    clearTimeout(r), Yt === o && (Yt = void 0), i === so && (ve.metaLoading = !1);
  }
}
const kf = {
  open(e) {
    const t = cn(e.url);
    ve.target = {
      ...e,
      url: t || e.url
    }, ve.isOpen = !0, t ? dn(t) : (ve.metaLoading = !1, ve.meta = { fetchedAt: Date.now(), error: "仅支持预览 HTTP/HTTPS 网址" });
  },
  refreshMeta() {
    const e = cn(ve.target?.url || "");
    e && dn(e, !0);
  },
  updateNote(e) {
    ve.target && (ve.target = { ...ve.target, note: e });
  },
  close() {
    Yt?.abort(), Yt = void 0, ve.isOpen = !1, ve.metaLoading = !1;
  }
}, lu = ["onKeydown"], cu = { class: "fo-up-preview-head" }, du = ["src"], uu = { class: "fo-up-preview-meta" }, pu = { class: "fo-up-preview-name-row" }, hu = ["href"], fu = ["disabled"], gu = { class: "fo-up-preview-sign" }, mu = { class: "fo-up-preview-videos" }, wu = {
  key: 0,
  class: "fo-up-preview-loading"
}, yu = {
  key: 1,
  class: "fo-up-preview-empty"
}, vu = {
  key: 2,
  class: "fo-up-preview-empty"
}, bu = ["href", "title", "onClick"], ku = ["src"], _u = {
  key: 0,
  class: "fo-bili-duration"
}, xu = { class: "fo-up-preview-video-info" }, Cu = ["href", "title", "onClick"], Lu = { class: "fo-up-preview-video-meta" }, Su = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%2394a3b8'%3E%3Cpath d='M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'/%3E%3C/svg%3E", Tu = /* @__PURE__ */ he({
  __name: "BiliUpPreview",
  setup(e) {
    const t = X(!1);
    function o() {
      if (!ie.submitting) {
        if (!ie.followed) {
          t.value = !1, Oo.toggleFollow();
          return;
        }
        if (!t.value) {
          t.value = !0;
          return;
        }
        t.value = !1, Oo.toggleFollow();
      }
    }
    function i() {
      t.value = !1, Oo.close();
    }
    function r(l, m) {
      l.ctrlKey || l.metaKey || (l.preventDefault(), l.stopPropagation(), m.bvid ? (Ao.openVideo({
        bvid: m.bvid,
        title: m.title,
        cover: m.cover,
        author: ie.name,
        authorFace: ie.face,
        mid: ie.mid,
        url: m.url
      }), i()) : m.url && m.url !== "#" && window.open(m.url, "_blank"));
    }
    return (l, m) => s(ie).open ? (c(), w("div", {
      key: 0,
      class: "fo-up-preview-backdrop",
      onPointerdown: G(i, ["self"])
    }, [
      n("aside", {
        class: "fo-up-preview-popover",
        style: ke({ left: `${s(ie).left}px`, top: `${s(ie).top}px` }),
        onKeydown: Ss(G(i, ["stop", "prevent"]), ["esc"])
      }, [
        n("div", cu, [
          n("img", {
            class: "fo-up-preview-avatar",
            src: s(ie).face || Su,
            alt: "",
            referrerpolicy: "no-referrer"
          }, null, 8, du),
          n("div", uu, [
            n("div", pu, [
              n("a", {
                class: "fo-up-preview-name",
                href: `https://space.bilibili.com/${s(ie).mid}`,
                target: "_blank",
                rel: "noreferrer"
              }, u(s(ie).name), 9, hu),
              n("button", {
                type: "button",
                class: se([
                  s(ie).followed ? "fo-up-preview-unfollow" : "fo-up-preview-follow",
                  { "is-armed": t.value }
                ]),
                disabled: s(ie).submitting,
                onClick: o
              }, u(s(ie).submitting ? "处理中…" : t.value ? "确定取消？" : s(ie).followed ? "取消关注" : "＋ 关注"), 11, fu)
            ]),
            n("p", gu, u(s(ie).sign || "暂无个人简介"), 1)
          ]),
          n("button", {
            type: "button",
            class: "fo-up-preview-close",
            "aria-label": "关闭预览",
            onClick: i
          }, "✕")
        ]),
        m[1] || (m[1] = n("div", { class: "fo-up-preview-title-tag" }, "近期投稿视频（最新 2~3 个）", -1)),
        n("div", mu, [
          s(ie).loading ? (c(), w("div", wu, [...m[0] || (m[0] = [
            n("i", null, null, -1),
            n("span", null, "正在读取近期投稿…", -1)
          ])])) : s(ie).error ? (c(), w("p", yu, u(s(ie).error), 1)) : s(ie).videos.length ? (c(!0), w(ee, { key: 3 }, be(s(ie).videos, (v) => (c(), w("article", {
            key: v.bvid,
            class: "fo-up-preview-video"
          }, [
            n("a", {
              class: "fo-up-preview-thumb",
              href: v.url,
              title: `就地播放「${v.title}」（Ctrl+点击在网页打开）`,
              onClick: (a) => r(a, v)
            }, [
              n("img", {
                src: v.cover,
                alt: "",
                loading: "lazy",
                referrerpolicy: "no-referrer"
              }, null, 8, ku),
              v.duration ? (c(), w("span", _u, u(v.duration), 1)) : W("", !0)
            ], 8, bu),
            n("div", xu, [
              n("a", {
                class: "fo-up-preview-video-title",
                href: v.url,
                title: `就地播放「${v.title}」（Ctrl+点击在网页打开）`,
                onClick: (a) => r(a, v)
              }, u(v.title), 9, Cu),
              n("div", Lu, [
                n("span", null, "▣ " + u(v.playCount), 1),
                n("span", null, u(v.published), 1)
              ])
            ])
          ]))), 128)) : (c(), w("p", vu, "该 UP 主近期暂无视频动态"))
        ])
      ], 44, lu)
    ], 32)) : W("", !0);
  }
}), $u = /* @__PURE__ */ Re(Tu, [["__scopeId", "data-v-bf6dab49"]]), Mu = { class: "logicweaver-overlays-layer" }, Iu = { id: "vue-notification-root" }, Au = {
  id: "bili-profile-menu",
  class: "bili-profile-menu",
  hidden: ""
}, Eu = { id: "vue-bili-message-panel-root" }, Du = { id: "vue-tab-manager-root" }, Pu = { id: "vue-bookmark-menu-root" }, Wu = { id: "vue-bookmark-panel-root" }, Nu = { id: "vue-launcher-dialogs-root" }, Ou = { id: "vue-launcher-folder-root" }, Ru = { id: "vue-launcher-menus-root" }, Bu = { id: "vue-settings-dialog-root" }, Hu = { id: "vue-clock-settings-root" }, Fu = { id: "vue-bili-theater-root" }, Vu = { id: "vue-bili-mini-player-root" }, ju = { id: "vue-ai-dialog-root" }, Ku = { id: "vue-aihot-viewer-root" }, zu = { id: "vue-nav-wheel-root" }, Gu = { id: "vue-github-detail-root" }, Uu = { id: "vue-bili-subtitle-modal-root" }, Yu = { id: "vue-bili-video-task-modal-root" }, qu = { id: "vue-github-task-modal-root" }, Xu = { id: "vue-web-task-modal-root" }, Ju = { id: "vue-web-preview-modal-root" }, Qu = { id: "vue-firecrawl-modal-root" }, Zu = { id: "vue-floating-image-viewer-root" }, ep = { id: "vue-command-palette-root" }, tp = /* @__PURE__ */ he({
  __name: "AppOverlays",
  setup(e) {
    const t = Oe(() => Tt.state.isOpen), o = Oe(() => No.isOpen), i = Oe(() => Mt.state.isOpen), r = Oe(() => tr.open), l = Oe(() => lo.state.isOpen), m = Oe(() => Xs.isOpen), v = Oe(() => Js.isOpen), a = Oe(() => Ei.state.isOpen), x = Oe(() => wr.isOpen), I = Oe(() => Te.isOpen), A = Oe(() => ks.isOpen);
    let f;
    je(() => {
      f = _s();
    }), _t(() => {
      f?.();
    });
    const T = Oe(() => Li.state.isOpen), g = Oe(() => ht.isOpen), p = Oe(() => ve.isOpen), b = Oe(() => Jt.editDialog.isOpen || Jt.linkMove.isOpen || Jt.folderMove.isOpen || Jt.groupMerge.isOpen || Jt.folderDelete.isOpen), C = q(() => import("./ProfileMenu-RpQqro73.js")), D = q(() => import("./BookmarkNoteMenu-D2GraFl_.js")), S = tt(() => import("./BookmarkPanel-D0cxcfF0.js")), B = q(() => import("./ClockSettingsMenu-CqAyKThz.js")), V = tt(() => import("./TabManagerPanel-5E3dweXl.js")), M = q(() => import("./LauncherDialogs-DSyWAo7G.js")), L = q(() => import("./LauncherFolderDialog-ChqsDcgo.js")), _ = q(() => import("./LauncherMenus-DPINtBxv.js")), P = tt(() => import("./SettingsDialog-B139mDiY.js")), _e = q(() => import("./BiliMiniPlayer-m7z7zhRa.js")), N = tt(() => import("./BiliTheaterDialog-QDbQeX5i.js")), O = q(() => import("./BiliMessagePanel-C2FD7dTP.js")), E = tt(() => import("./AiDialog-UqsU6qCy.js")), F = tt(() => import("./AihotViewer-BAWiACP9.js")), pe = q(() => import("./NavWheelOverlay-BC-uY3yV.js")), we = tt(() => import("./GitHubRepoDetailDrawer-TYkQYYNe.js")), st = tt(() => import("./InPageSideDrawer-Cj82dk2y.js")), Be = q(() => import("./BiliSubtitleModal-DQ7h7RHE.js")), dt = q(() => import("./BiliVideoTaskModal-CFvf_hlX.js")), ut = q(() => import("./GitHubTaskModal-B_TZ1kjs.js")), Ke = q(() => import("./WebSiteTaskModal-Q1PkekF-.js")), We = q(() => import("./WebSitePreviewModal-Dl3f0Mfl.js")), Ie = tt(() => import("./FirecrawlModal-Ds40GIOh.js")), ye = q(() => import("./FloatingImageViewer-i1P30pUc.js")), He = tt(() => import("./CommandPalette-DiurYQRj.js")), et = q(() => import("./AppPromptModal-BodVrT4H.js")), Le = tt(async () => {
      const [go, mo] = await Promise.all([
        import("./PluginMarketDialog-CPPBGBl1.js"),
        import("./plugin-market-Dbkvvkyi.js")
      ]);
      return gr("logicweaver-market-styles", mo.default), go.default;
    });
    return (go, mo) => (c(), w("div", Mu, [
      n("div", Iu, [
        Q(Yn)
      ]),
      n("div", Au, [
        Q(s(C))
      ]),
      n("div", Eu, [
        s(v) ? (c(), ne(s(O), { key: 0 })) : W("", !0)
      ]),
      n("div", Du, [
        s(o) ? (c(), ne(s(V), { key: 0 })) : W("", !0)
      ]),
      n("div", Pu, [
        s(T) ? (c(), ne(s(D), { key: 0 })) : W("", !0)
      ]),
      n("div", Wu, [
        Q(s(S))
      ]),
      n("div", Nu, [
        s(b) ? (c(), ne(s(M), { key: 0 })) : W("", !0)
      ]),
      n("div", Ou, [
        s(g) ? (c(), ne(s(L), { key: 0 })) : W("", !0)
      ]),
      n("div", Ru, [
        Q(s(_))
      ]),
      n("div", Bu, [
        Q(s(P))
      ]),
      n("div", Hu, [
        s(i) ? (c(), ne(s(B), { key: 0 })) : W("", !0)
      ]),
      n("div", Fu, [
        s(l) ? (c(), ne(s(N), { key: 0 })) : W("", !0)
      ]),
      n("div", Vu, [
        s(m) ? (c(), ne(s(_e), { key: 0 })) : W("", !0)
      ]),
      n("div", ju, [
        s(a) ? (c(), ne(s(E), { key: 0 })) : W("", !0)
      ]),
      n("div", Ku, [
        s(r) ? (c(), ne(s(F), { key: 0 })) : W("", !0)
      ]),
      n("div", zu, [
        Q(s(pe))
      ]),
      Q(su),
      n("div", Gu, [
        s(x) ? (c(), ne(s(we), { key: 0 })) : W("", !0)
      ]),
      n("div", Uu, [
        Q(s(Be))
      ]),
      n("div", Yu, [
        Q(s(dt))
      ]),
      n("div", qu, [
        Q(s(ut))
      ]),
      n("div", Xu, [
        Q(s(Ke))
      ]),
      n("div", Ju, [
        s(p) ? (c(), ne(s(We), { key: 0 })) : W("", !0)
      ]),
      n("div", Qu, [
        Q(s(Ie))
      ]),
      n("div", Zu, [
        Q(s(ye))
      ]),
      n("div", ep, [
        s(I) ? (c(), ne(s(He), { key: 0 })) : W("", !0)
      ]),
      s(A) ? (c(), ne(s(st), { key: 0 })) : W("", !0),
      Q($u),
      Q(s(et)),
      s(t) ? (c(), ne(s(Le), { key: 1 })) : W("", !0)
    ]));
  }
});
let hi = !1;
function op(e = 1800) {
  if (hi || typeof window > "u") return;
  const t = () => {
    if (hi) return;
    hi = !0;
    const o = Ln();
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
const ip = ["data-active-workspace"], np = /* @__PURE__ */ he({
  __name: "App",
  setup(e, { expose: t }) {
    const o = typeof document > "u" ? "" : document.title, i = {
      workbench: {
        title: "海狸工作台 · 聚焦",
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
    let r = "", l, m;
    function v(A) {
      A.target === "github" && A.githubRule && br(A.githubRule), vr(A.target, A.keyword), A.target === "netease" ? Me.open("music") : $t.enter(A.target === "github" ? "card-github" : "daily-bilibili");
    }
    function a(A, f = "image/svg+xml") {
      if (typeof document > "u") return;
      const T = typeof chrome < "u" && chrome.runtime?.getURL ? chrome.runtime.getURL(A) : A;
      if (r === T) return;
      r = T;
      const g = document.querySelectorAll("link[rel*='icon']");
      if (g.length > 0)
        g.forEach((p) => {
          p.type = f, p.href = T;
        });
      else {
        const p = document.createElement("link");
        p.rel = "icon", p.type = f, p.href = T, document.head.appendChild(p);
      }
    }
    function x() {
      if (typeof document > "u") return;
      const A = i[yo.value] || i.home;
      if (a(A.icon, A.iconType), te.playing && te.title) {
        const f = te.artist ? ` - ${te.artist}` : "";
        document.title = `▶ ${te.title}${f}`;
        return;
      }
      if (Zt.playing && Zt.title) {
        document.title = `▶ ${Zt.title} · 电台`;
        return;
      }
      document.title = A.title;
    }
    nt(
      [
        () => yo.value,
        () => te.playing,
        () => te.title,
        () => te.artist,
        () => Zt.playing,
        () => Zt.title
      ],
      () => {
        x();
      },
      { immediate: !0 }
    );
    const I = re(() => yo.value === "home" ? "" : yo.value);
    return nt(() => wt.activeId, kn, { immediate: !0, flush: "sync" }), je(() => {
      typeof chrome < "u" && chrome.runtime?.onMessage && (m = xs(v)), typeof document < "u" && (document.body.dataset.spa = "1");
      try {
        xi.bindGlobalListener(), Pe.start(), ln.start(), mi.init().catch((A) => console.warn("[Launcher] 初始化失败", A)), op(), l = setTimeout(() => {
          import("./webdav-auto-sync-FcfSoFyy.js").then(async (A) => {
            const f = await A.runWebDavAutoSync();
            f.status === "error" || f.status === "conflict" ? de.show({ appType: "sync", appName: "WebDAV 同步", title: "自动同步已暂停", message: f.message || "请检查同步设置。", level: "warning", history: !0, target: { type: "module", moduleId: "sync" }, actionLabel: "查看设置", showActions: !0, duration: 12e3, onClick: () => Et.open("sync") }) : f.status === "downloaded" && de.show({ appType: "sync", appName: "WebDAV 同步", title: "已恢复云端更新", message: "请刷新已打开的页面以查看同步后的配置。", level: "info", showActions: !1, duration: 6e3 });
          }).catch(() => {
          });
        }, 8e3), setTimeout(() => {
          hr({ type: "cleanupNativeTabs" });
        }, 400);
      } catch (A) {
        console.warn("[App] Runtime start error:", A);
      }
    }), _t(() => {
      m?.(), l && clearTimeout(l), Pe.stop(), mi.stop(), ln.stop(), document.body.classList.remove("has-card-fullscreen"), typeof document < "u" && o && (document.title = o);
    }), t({
      activeWorkspaceId: I,
      windowManagerController: Me
    }), (A, f) => (c(), w("div", {
      id: "logicweaver-spa-root",
      class: "logicweaver-spa-root",
      "data-active-workspace": I.value || ""
    }, [
      Q(ld),
      Q(md),
      n("nav", {
        id: "mac-dock",
        class: se(["mac-dock", "dock-" + s(Ft).position]),
        "aria-label": "快捷应用栏"
      }, [
        Q(Un)
      ], 2),
      Q(tp)
    ], 8, ip));
  }
}), sp = /* @__PURE__ */ Re(np, [["__scopeId", "data-v-20a7f850"]]), rp = {
  class: "endfield-stage",
  "aria-hidden": "true"
}, ap = {
  class: "rhinelab-stage",
  "aria-hidden": "true"
}, lp = { class: "rhine-scaler" }, cp = { class: "rhine-center-group" }, dp = { class: "rhine-auth-status" }, up = { class: "rhine-auth-text" }, pp = ["hidden"], hp = { class: "rhine-cinema-caption" }, fp = /* @__PURE__ */ he({
  __name: "IntroAnimation",
  setup(e) {
    const t = X(window.innerHeight), o = X(window.innerWidth), i = X(!1), r = X(!1), l = X(10), m = X(1), v = X(0), a = /* @__PURE__ */ new Set();
    let x = 0, I = () => {
    };
    const A = re(() => `${String(Math.round(Ue.renderedProgress)).padStart(2, "0")}%`), f = re(() => {
      const L = Ue.renderedProgress / 100 * t.value + 10;
      return `${Math.min(L, Math.max(0, t.value - 102)).toFixed(1)}px`;
    }), T = re(() => Ue.renderedProgress >= 75 ? "START PROCESSING..." : Ue.renderedProgress >= 35 ? "REQUEST RECEIVED" : "ID CONFIRMED : JOYCE MOORE"), g = re(() => Ue.finished ? "身份验证通过 · 欢迎进入终端" : Ue.status ? `身份信息确认 · ${Ue.status.replace(/^.*?\/\s*/, "")}` : "身份信息确认：JOYCE MOORE"), p = re(() => String(Math.max(0.35, Math.min(o.value / 1920, t.value / 1080))));
    function b(L, _) {
      const P = window.setTimeout(() => {
        a.delete(P), L();
      }, _);
      a.add(P);
    }
    function C() {
      window.dispatchEvent(new CustomEvent("logicweaver:intro-complete"));
    }
    function D(L) {
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        C();
        return;
      }
      const _ = L ? 180 : 260, P = L ? 200 : 280, _e = performance.now(), N = (O) => {
        const E = O - _e, F = Math.min(1, E / _), pe = 1 - Math.pow(1 - F, 3);
        if (l.value = 10 + pe * Math.max(0, o.value - 10), E > _ && (m.value = Math.max(0, 1 - (E - _) / P)), E >= _ + P) {
          C();
          return;
        }
        x = requestAnimationFrame(N);
      };
      b(() => {
        x = requestAnimationFrame(N);
      }, L ? 60 : 120);
    }
    function S(L) {
      L || (i.value = !0), b(() => {
        r.value = !0, v.value = 6, m.value = 0, b(C, 380);
      }, L ? 40 : 420);
    }
    function B(L) {
      Ue.style === "rhinelab" ? S(L) : D(L);
    }
    function V() {
      o.value = window.innerWidth, t.value = window.innerHeight;
    }
    function M(L) {
      Ue.finished || (L.key === "Enter" || L.key === " " || L.key === "Escape") && (L.preventDefault(), ct.skip("KEYBOARD SKIP"));
    }
    return je(() => {
      document.documentElement.dataset.startupStyle = Ue.style, document.documentElement.style.setProperty("--rhine-scale", p.value), window.addEventListener("resize", V, { passive: !0 }), window.addEventListener("keydown", M, !0), I = Mr(B), An();
    }), ho(() => {
      I(), window.removeEventListener("resize", V), window.removeEventListener("keydown", M, !0), cancelAnimationFrame(x);
      for (const L of a) clearTimeout(L);
      a.clear();
    }), (L, _) => (c(), w("div", {
      class: "intro-vue-content",
      style: ke({ "--rhine-scale": p.value, opacity: m.value, filter: `blur(${v.value}px)` })
    }, [
      n("div", rp, [
        _[2] || (_[2] = n("div", { class: "endfield-loader-texture" }, null, -1)),
        _[3] || (_[3] = n("div", { class: "endfield-loader-rail" }, null, -1)),
        n("div", {
          class: "endfield-loader-fill",
          style: ke({ height: `${s(Ue).renderedProgress}%` })
        }, null, 4),
        n("div", {
          class: "endfield-loader-meter",
          style: ke({ top: f.value })
        }, [
          _[1] || (_[1] = n("span", { class: "endfield-loader-tick" }, null, -1)),
          n("b", null, u(A.value), 1),
          n("small", null, u(s(Ue).status), 1)
        ], 4),
        _[4] || (_[4] = ro('<section class="endfield-loader-brand"><span class="endfield-loader-kicker">DEEPSEEK HARNESS</span><strong>END</strong><strong>FIELD</strong><span class="endfield-loader-detail"><i class="endfield-loader-chevron"></i><span>EDGE INTELLIGENCE THEME</span><small>TERRA RESEARCH COMMISSION / BOOT SEQUENCE</small><span class="endfield-loader-squares"><i class="on"></i><i class="on"></i><i class="on"></i><i></i><i></i><i></i><i class="on"></i><i class="on"></i><i></i><i></i><i></i><i></i></span></span><em>OVER THE FRONTIER / INTO THE FRONT</em></section>', 1)),
        n("div", {
          class: "endfield-loader-wipe",
          style: ke({ width: `${l.value}px`, opacity: l.value > 10 ? 1 : 0 })
        }, null, 4)
      ]),
      n("div", ap, [
        _[12] || (_[12] = ro('<div class="rhine-background"><svg viewBox="0 0 1920 1080" preserveAspectRatio="none"><g fill="none" stroke="#ffffff" stroke-width="2.5"><path class="rhine-drift-path1" d="M-210 705C-45 705 182 704 247 567C337 377 99 306 4 435S27 680 169 631C309 584 227 314 279 111S568-113 568-113"></path><path class="rhine-drift-path2" d="M1560-80C1374 114 1671 168 1601 323S1371 367 1431 480S1692 666 1559 787S1329 886 1498 1130"></path><circle class="rhine-drift-circle" cx="1450" cy="648" r="346"></circle><circle class="rhine-drift-circle2" cx="1450" cy="648" r="348"></circle></g></svg></div>', 1)),
        n("div", lp, [
          _[10] || (_[10] = ro('<header class="rhine-brand"><h1>RHINE LAB</h1><div class="rhine-brand-sub">SYNTHESIZE INFORMATION</div><p class="rhine-brand-os"><span class="rhine-brand-analysis"><span style="left:2px;">A</span><span style="left:28px;">N</span><span style="left:55px;">A</span><span style="left:81px;">L</span><span style="left:103px;">Y</span><span style="left:129px;">S</span><span style="left:154px;">I</span><span style="left:166px;">S</span></span><b>OS</b></p></header>', 1)),
          n("button", {
            class: "rhine-skip",
            type: "button",
            title: "点击进入系统 (或按 Enter)",
            onClick: _[0] || (_[0] = (P) => s(ct).skip("ENTER SYSTEM"))
          }, [..._[5] || (_[5] = [
            lt("ENTER SYSTEM ", -1),
            n("span", null, "↗", -1)
          ])]),
          n("div", cp, [
            _[8] || (_[8] = n("div", { class: "rhine-logo-box" }, [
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
            n("div", dp, [
              _[6] || (_[6] = n("span", { class: "rhine-auth-dot" }, "·", -1)),
              n("span", up, u(T.value), 1),
              _[7] || (_[7] = n("i", {
                class: "rhine-cursor",
                "aria-hidden": "true"
              }, null, -1))
            ])
          ]),
          n("div", {
            class: se(["rhine-scan", { active: i.value }]),
            hidden: !i.value
          }, [..._[9] || (_[9] = [
            ro('<svg viewBox="0 0 1920 1080" aria-hidden="true"><g fill="none" stroke="#080a08" stroke-linecap="round"><circle class="rhine-scan-circle ring-outer" cx="960" cy="540" r="280" stroke-width="2.5"></circle><circle class="rhine-scan-circle ring-white" cx="960" cy="540" r="260" stroke="#fff" stroke-width="3.5"></circle><circle class="rhine-scan-circle ring-inner" cx="960" cy="540" r="220" stroke-width="2"></circle><circle class="rhine-orbit-dot dot-1" cx="960" cy="260" r="8" fill="#ed821b" stroke="none"></circle><circle class="rhine-orbit-dot dot-2" cx="960" cy="820" r="8" fill="#ed821b" stroke="none"></circle><circle class="rhine-scan-core" cx="960" cy="540" r="6" fill="#080a08" stroke="none"></circle></g></svg><span class="rhine-scan-label">PERMISSION AUTHORIZED</span>', 2)
          ])], 10, pp),
          n("div", hp, u(g.value), 1),
          _[11] || (_[11] = n("div", { class: "rhine-powered" }, [
            lt("POWERED BY "),
            n("b", null, "RHINE LAB"),
            n("i")
          ], -1))
        ]),
        n("div", {
          class: se(["rhine-white", { flash: r.value }]),
          "aria-hidden": "true"
        }, null, 2)
      ])
    ], 4));
  }
}), gp = /* @__PURE__ */ he({
  __name: "ProfileMenu",
  setup(e) {
    function t(o) {
      fo.trigger(o);
    }
    return (o, i) => (c(), w(ee, null, [
      n("button", {
        type: "button",
        "data-action": "messages",
        onClick: i[0] || (i[0] = G((r) => t("messages"), ["stop"]))
      }, u(s(d)("profile.menu.notifications")), 1),
      n("button", {
        type: "button",
        "data-action": "tabs",
        onClick: i[1] || (i[1] = G((r) => t("tabs"), ["stop"]))
      }, u(s(d)("profile.menu.tabs")), 1),
      n("button", {
        type: "button",
        "data-action": "refresh",
        onClick: i[2] || (i[2] = G((r) => t("refresh"), ["stop"]))
      }, u(s(d)("profile.menu.refreshBili")), 1),
      n("button", {
        type: "button",
        "data-action": "switch",
        onClick: i[3] || (i[3] = G((r) => t("switch"), ["stop"]))
      }, u(s(d)("profile.menu.switchUser")), 1),
      n("button", {
        type: "button",
        "data-action": "web",
        onClick: i[4] || (i[4] = G((r) => t("web"), ["stop"]))
      }, u(s(d)("profile.menu.biliCenter")), 1)
    ], 64));
  }
}), mp = /* @__PURE__ */ he({
  __name: "WorkspaceLaunchers",
  setup(e) {
    function t(o) {
      Ai.openWorkspace(o, !0);
    }
    return (o, i) => (c(), w(ee, null, [
      n("button", {
        id: "ai-top-open",
        type: "button",
        onClick: i[0] || (i[0] = (r) => t("ai"))
      }, "AI 助手"),
      n("button", {
        id: "todoist-top-open",
        type: "button",
        onClick: i[1] || (i[1] = (r) => t("todoist"))
      }, "Todoist"),
      n("button", {
        id: "stickers-top-open",
        type: "button",
        onClick: i[2] || (i[2] = (r) => t("stickers"))
      }, "表情包"),
      n("button", {
        id: "calcom-top-open",
        type: "button",
        onClick: i[3] || (i[3] = (r) => t("calcom"))
      }, "预约"),
      n("button", {
        id: "wallpaper-top-open",
        type: "button",
        onClick: i[4] || (i[4] = (r) => t("wallpaper"))
      }, "壁纸库"),
      Ts(o.$slots, "default")
    ], 64));
  }
}), wp = {
  key: 0,
  "aria-label": "AI 分析任务"
}, yp = { role: "status" }, vp = ["disabled"], bp = ["disabled"], kp = /* @__PURE__ */ he({
  __name: "GitHubStatus",
  setup(e) {
    return (t, o) => s(Ge).message || s(Ge).busy ? (c(), w("section", wp, [
      n("p", yp, u(s(Ge).repo ? `原任务仓库：${s(Ge).repo}。 ` : "") + u(s(Ge).message), 1),
      s(Ge).busy ? (c(), w("button", {
        key: 0,
        type: "button",
        onClick: o[0] || (o[0] = (i) => s(Je).stopAiAnalysis())
      }, "停止后续分析 / 中断等待")) : W("", !0),
      s(Ge).uncertain ? (c(), w(ee, { key: 1 }, [
        o[5] || (o[5] = n("p", null, "AI 结果未确认，已阻止本页再次提交。请到供应商核对请求和计费；本页记录在整页关闭或重载后会丢失。", -1)),
        s(Ge).unlockConfirmation ? (c(), w(ee, { key: 1 }, [
          o[4] || (o[4] = n("p", null, "扩展不能验证供应商任务；确认只解除本页限制，不代表成功，也不会重发请求。", -1)),
          n("button", {
            type: "button",
            disabled: s(Ge).busy,
            onClick: o[2] || (o[2] = (i) => s(Je).acknowledgeAiChecked())
          }, "确认解除本页限制", 8, bp),
          n("button", {
            type: "button",
            onClick: o[3] || (o[3] = (i) => s(Ge).unlockConfirmation = !1)
          }, "保持限制")
        ], 64)) : (c(), w("button", {
          key: 0,
          type: "button",
          disabled: s(Ge).busy,
          onClick: o[1] || (o[1] = (i) => s(Ge).unlockConfirmation = !0)
        }, "我已核对供应商记录", 8, vp))
      ], 64)) : W("", !0)
    ])) : W("", !0);
  }
}), U = ue({ repo: "", text: "", baseline: "", busy: !1, message: "", storedValue: null });
function un(e, t = !1) {
  if (!e || U.busy) return;
  if (U.repo && U.text !== U.baseline) {
    U.message = "请先保存或明确取消当前草稿，再编辑或清除其它备注。";
    return;
  }
  const o = Je.remarks[e]?.userRemark, i = typeof o == "string" ? o : "";
  Object.assign(U, {
    repo: e,
    baseline: i,
    text: t ? "" : i,
    storedValue: null,
    message: t ? "清除已准备；点击保存才会清除手写备注，AI 简介不变。" : "仅点击保存或 Enter 才写入；草稿只保留在本页内存。"
  });
}
function fi() {
  U.busy || Object.assign(U, { repo: "", text: "", baseline: "", storedValue: null, message: "" });
}
async function gi() {
  if (U.busy || !U.repo) return;
  const { repo: e, text: t, baseline: o } = U;
  U.busy = !0;
  try {
    await Je.updateRepoRemark(e, { userRemark: t.trim() }, o), Object.assign(U, { repo: "", text: "", baseline: "", storedValue: null, message: `${e} 的备注已保存并回读核对。` });
  } catch (i) {
    U.message = i instanceof Error ? i.message : "保存未确认，草稿保留，请先读取已保存值核对。";
  } finally {
    U.busy = !1;
  }
}
async function pn() {
  if (U.busy || !U.repo) return;
  const e = U.repo;
  U.busy = !0;
  try {
    const o = (await Je.reloadRepoRemarks())[e]?.userRemark;
    if (o !== void 0 && typeof o != "string") throw new Error("保存值格式异常，未变更草稿或覆盖基准。");
    U.storedValue = o ?? "", U.baseline = o ?? "", U.message = "已读取保存值，草稿没有替换。请对比下方保存值；再次点击保存将以草稿替换它。";
  } catch (t) {
    U.message = t instanceof Error ? t.message : "读取失败，草稿保留。";
  } finally {
    U.busy = !1;
  }
}
const _p = ["disabled"], xp = ["disabled"], Cp = ["disabled"], Lp = ["disabled"], Sp = {
  key: 0,
  style: { width: "100%", "white-space": "pre-wrap", "overflow-wrap": "anywhere" }
}, hn = /* @__PURE__ */ he({
  __name: "GitHubRemarkEditor",
  props: {
    active: { type: Boolean }
  },
  setup(e) {
    const t = e, o = X(null);
    function i(r) {
      if (!(Ti(r) || !t.active)) {
        if (r.key === "Escape") {
          r.preventDefault(), r.stopPropagation(), fi();
          return;
        }
        vn(r, gi);
      }
    }
    return je(() => {
      mt(() => {
        t.active && !U.busy && o.value?.focus();
      });
    }), (r, l) => (c(), w("div", {
      class: "gh-inline-remark-box",
      style: { "flex-wrap": "wrap", "max-width": "100%" },
      onClick: l[4] || (l[4] = G(() => {
      }, ["stop"]))
    }, [
      At(n("input", {
        ref_key: "input",
        ref: o,
        "onUpdate:modelValue": l[0] || (l[0] = (m) => s(U).text = m),
        class: "gh-inline-remark-input",
        type: "text",
        maxlength: "100",
        "aria-label": "手写仓库备注",
        placeholder: "备注说明…",
        disabled: s(U).busy || !e.active,
        onKeydown: i
      }, null, 40, _p), [
        [zo, s(U).text]
      ]),
      n("button", {
        type: "button",
        class: "gh-inline-remark-btn save",
        title: "保存备注",
        disabled: s(U).busy || !e.active,
        onClick: l[1] || (l[1] = //@ts-ignore
        (...m) => s(gi) && s(gi)(...m))
      }, "✓", 8, xp),
      n("button", {
        type: "button",
        class: "gh-inline-remark-btn cancel",
        title: "取消草稿",
        disabled: s(U).busy || !e.active,
        onClick: l[2] || (l[2] = //@ts-ignore
        (...m) => s(fi) && s(fi)(...m))
      }, "✕", 8, Cp),
      n("button", {
        type: "button",
        disabled: s(U).busy || !e.active,
        onClick: l[3] || (l[3] = //@ts-ignore
        (...m) => s(pn) && s(pn)(...m))
      }, "读取已保存值", 8, Lp),
      s(U).storedValue !== null ? (c(), w("p", Sp, "已保存值：" + u(s(U).storedValue || "（空）"), 1)) : W("", !0)
    ]));
  }
}), Tp = {
  key: 0,
  role: "status"
}, $p = {
  key: 1,
  "aria-label": "未显示仓库的备注草稿"
}, Mp = {
  key: 2,
  class: "gh-search-options",
  style: { margin: "0 0 10px" }
}, Ip = { style: { "font-size": "12px", color: "var(--dim)" } }, Ap = {
  key: 3,
  class: "gh-repos-loading"
}, Ep = {
  key: 4,
  class: "muted small",
  style: { "text-align": "center", padding: "40px 0", "font-size": "13px" }
}, Dp = ["data-repo-name", "onClick", "onContextmenu", "onDragstart"], Pp = ["onClick"], Wp = { class: "gh-card-head" }, Np = ["checked", "onChange"], Op = ["src"], Rp = ["href", "title"], Bp = { class: "owner" }, Hp = { class: "gh-card-body" }, Fp = { class: "gh-card-badges" }, Vp = ["title", "onClick"], jp = ["onClick"], Kp = ["title", "onClick"], zp = { class: "gh-badge-remark-text" }, Gp = {
  key: 0,
  class: "desc gh-desc-analyzing",
  title: "正在使用 AI 分析仓库…"
}, Up = {
  key: 1,
  class: "desc gh-desc-ai",
  title: "AI 中文简介（点击可直接修改，右键可重新分析）"
}, Yp = ["title"], qp = {
  key: 3,
  class: "desc dim"
}, Xp = { class: "meta" }, Jp = { class: "gh-stars" }, Qp = {
  key: 0,
  class: "gh-lang"
}, Zp = {
  key: 1,
  class: "gh-updated"
}, eh = {
  key: 6,
  class: "gh-pager"
}, th = ["disabled"], oh = { class: "gh-page-info" }, ih = ["disabled"], nh = ["onClick"], sh = /* @__PURE__ */ he({
  __name: "GitHubRepositories",
  props: {
    active: { type: Boolean, default: !0 }
  },
  setup(e) {
    const t = e, o = re(() => !!U.repo && !fe.cards.some((M) => M.fullName === U.repo)), i = ue({
      visible: !1,
      x: 0,
      y: 0,
      fullName: "",
      folders: [],
      hasRemark: !1,
      url: ""
    }), r = X(null), l = X(!1);
    function m(M, L) {
      const _ = M.target;
      if (_ instanceof Element) {
        if (fe.batchMode) {
          if (_.closest(".fo-card-more,.gh-badge-folder,.gh-badge-remark,.gh-inline-remark-box")) return;
          M.preventDefault(), M.stopPropagation(), bt.toggleSelection(L.fullName);
          return;
        }
        _.closest("a,button,.gh-badge-folder,.gh-badge-remark,.fo-card-more,.gh-card-hole,.gh-card-checkbox,.gh-inline-remark-box") || (M.preventDefault(), M.stopPropagation(), yr.open(L.fullName, void 0, L));
      }
    }
    function v(M, L) {
      if (!t.active) return;
      M.preventDefault(), M.stopPropagation();
      const _ = 12, P = 160, _e = 280, N = Math.min(window.innerWidth - P - _, Math.max(_, M.clientX)), O = Math.min(window.innerHeight - _e - _, Math.max(_, M.clientY));
      i.x = N, i.y = O, i.fullName = L.fullName, i.folders = [...L.folders || (L.folder ? [L.folder] : [])], i.hasRemark = !!L.customRemark, i.url = L.url, i.visible = !0, r.value = null, l.value = N > window.innerWidth - 380;
    }
    function a(M, L) {
      v(L, M), r.value = "folder";
    }
    function x() {
      i.visible = !1, r.value = null;
    }
    function I(M) {
      i.folders.includes(M) ? i.folders = i.folders.filter((L) => L !== M) : i.folders.push(M), Je.toggleRepoList(i.fullName, M);
    }
    function A() {
      i.folders = [], Je.clearRepoLists(i.fullName), x();
    }
    function f(M) {
      if (!t.active) return;
      const L = typeof M == "string" ? M : M?.fullName || i.fullName;
      x(), un(L);
    }
    function T() {
      if (!t.active) return;
      const M = i.fullName;
      x(), un(M, !0);
    }
    async function g() {
      const M = i.url;
      if (x(), M && t.active)
        try {
          await navigator.clipboard.writeText(M);
        } catch {
        }
    }
    function p() {
      const M = Je.findRepository(i.fullName);
      x(), M && lr.open({
        fullName: M.full_name,
        description: M.description || "",
        stars: M.stargazers_count,
        language: M.language || void 0,
        updated: M.updated_at
      });
    }
    function b() {
      i.url && window.open(i.url, "_blank", "noreferrer"), x();
    }
    async function C() {
      const M = Je.findRepository(i.fullName);
      if (!M) {
        x();
        return;
      }
      x(), await Je.confirmUnstarRepository(M);
    }
    function D(M) {
      const L = M.target;
      L?.closest(".gh-repo-context-menu") || L?.closest(".gh-inline-remark-box") || x();
    }
    function S(M) {
      M.key === "Escape" && i.visible && x();
    }
    nt(() => t.active, (M) => {
      window.removeEventListener("pointerdown", D), window.removeEventListener("keydown", S), x(), M && (window.addEventListener("pointerdown", D), window.addEventListener("keydown", S));
    }, { immediate: !0 }), _t(() => {
      window.removeEventListener("pointerdown", D), window.removeEventListener("keydown", S);
    });
    function B(M, L) {
      const _ = M.target;
      if (_ instanceof Element && _.closest("button,a,input,textarea,select,[contenteditable='true']")) {
        M.preventDefault();
        return;
      }
      bt.startDrag(L, M);
    }
    const V = re(() => {
      if (fe.cards.length > 0) return !1;
      const M = Bs.actionText || "";
      return !!(M.includes("正在读取") || M.includes("正在加载") || M.includes("正在统计") || M.includes("正在同步"));
    });
    return (M, L) => (c(), w(ee, null, [
      s(U).message ? (c(), w("p", Tp, u(s(U).repo ? `${s(U).repo}：` : "") + u(s(U).message), 1)) : W("", !0),
      o.value ? (c(), w("section", $p, [
        n("p", null, "备注草稿：" + u(s(U).repo) + "（仓库不在当前列表中，草稿仍保留）", 1),
        Q(hn, {
          active: t.active
        }, null, 8, ["active"])
      ])) : W("", !0),
      s(fe).searchMessage ? (c(), w("div", Mp, [
        n("span", Ip, u(s(fe).searchMessage), 1),
        n("button", {
          type: "button",
          class: "gh-tab",
          style: { padding: "2px 8px", "font-size": "11px", "margin-left": "8px" },
          onClick: L[0] || (L[0] = (_) => s(bt).resetSearch())
        }, "清空搜索")
      ])) : W("", !0),
      V.value ? (c(), w("div", Ap, [...L[16] || (L[16] = [
        n("div", {
          class: "gh-spinner",
          "aria-hidden": "true"
        }, null, -1),
        n("span", { class: "gh-loading-label" }, "正在读取 GitHub 仓库列表中…", -1)
      ])])) : s(fe).emptyMessage ? (c(), w("p", Ep, u(s(fe).emptyMessage), 1)) : W("", !0),
      s(fe).cards.length ? (c(), w("div", {
        key: 5,
        class: se(["repos gh-grid", { "gh-batch-active": s(fe).batchMode }])
      }, [
        (c(!0), w(ee, null, be(s(fe).cards, (_) => (c(), w("article", {
          key: _.fullName,
          class: se(["repo gh-card", { selected: _.selected }]),
          "data-repo-name": _.fullName,
          draggable: "true",
          onClick: (P) => m(P, _),
          onContextmenu: (P) => v(P, _),
          onDragstart: (P) => B(P, _.fullName)
        }, [
          n("button", {
            class: "fo-card-more",
            type: "button",
            "aria-label": "更多操作",
            title: "更多操作",
            onClick: G((P) => v(P, _), ["stop"])
          }, "⋮", 8, Pp),
          n("div", Wp, [
            n("label", {
              class: "gh-card-hole",
              title: "点击勾选此仓库",
              onClick: L[1] || (L[1] = G(() => {
              }, ["stop"]))
            }, [
              n("input", {
                class: "gh-card-checkbox",
                type: "checkbox",
                checked: _.selected,
                onChange: (P) => s(bt).setSelection(_.fullName, P.target.checked)
              }, null, 40, Np),
              L[17] || (L[17] = n("span", { class: "gh-hole-inner" }, null, -1))
            ]),
            n("img", {
              class: "gh-owner-avatar",
              src: _.avatarUrl || "assets/github-star.svg",
              alt: "",
              loading: "lazy",
              referrerpolicy: "no-referrer",
              onError: L[2] || (L[2] = (P) => P.target.src = "assets/github-star.svg")
            }, null, 40, Op),
            n("a", {
              href: _.url,
              target: "_blank",
              rel: "noreferrer",
              class: "name",
              title: _.fullName
            }, [
              n("span", Bp, u(_.owner) + "/", 1),
              lt(u(_.name), 1)
            ], 8, Rp)
          ]),
          n("div", Hp, [
            n("div", Fp, [
              _.folders && _.folders.length ? (c(!0), w(ee, { key: 0 }, be(_.folders, (P) => (c(), w("span", {
                key: P,
                class: "gh-badge-folder",
                title: `本地分组：${P}（点击管理所属列表）`,
                onClick: G((_e) => a(_, _e), ["stop"])
              }, " 📁 " + u(P), 9, Vp))), 128)) : (c(), w("span", {
                key: 1,
                class: "gh-badge-folder uncat",
                title: "未分类（点击加入 本地分组）",
                onClick: G((P) => a(_, P), ["stop"])
              }, " ＋ 未分类 ", 8, jp)),
              s(U).repo === _.fullName ? (c(), ne(hn, {
                key: 2,
                active: t.active
              }, null, 8, ["active"])) : _.customRemark ? (c(), w("span", {
                key: 3,
                class: "gh-badge-remark",
                title: `备注：${_.customRemark}（点击就地修改）`,
                onClick: G((P) => f(_), ["stop"])
              }, [
                L[18] || (L[18] = n("span", { class: "gh-badge-remark-icon" }, "💬", -1)),
                n("span", zp, u(_.customRemark), 1)
              ], 8, Kp)) : W("", !0)
            ]),
            _.descriptionKind === "analyzing" ? (c(), w("p", Gp, [...L[19] || (L[19] = [
              n("span", { class: "gh-ai-sparkle" }, "✨", -1),
              lt(" 正在使用 AI 分析仓库并提炼中文介绍…", -1)
            ])])) : _.descriptionKind === "ai" ? (c(), w("p", Up, [
              L[20] || (L[20] = n("span", { class: "gh-ai-tag-flag" }, "🤖", -1)),
              lt(u(_.description), 1)
            ])) : _.descriptionKind === "plain" ? (c(), w("p", {
              key: 2,
              class: "desc",
              title: _.description
            }, u(_.description), 9, Yp)) : (c(), w("p", qp, "暂无描述"))
          ]),
          n("div", Xp, [
            n("span", Jp, "★ " + u(_.stars), 1),
            _.language ? (c(), w("span", Qp, u(_.language), 1)) : W("", !0),
            _.updated ? (c(), w("span", Zp, "更新 " + u(_.updated), 1)) : W("", !0)
          ])
        ], 42, Dp))), 128))
      ], 2)) : W("", !0),
      s(fe).totalPages > 1 ? (c(), w("div", eh, [
        n("button", {
          class: "gh-page-btn",
          type: "button",
          disabled: s(fe).page <= 1,
          onClick: L[3] || (L[3] = (_) => s(bt).changePage(s(fe).page - 1))
        }, "‹ 上一页", 8, th),
        n("span", oh, u(s(fe).page) + " / " + u(s(fe).totalPages) + " · 共 " + u(s(fe).totalItems) + " 个" + u(s(fe).serverPaged ? ` · 已加载 ${s(fe).loadedItems}` : ""), 1),
        n("button", {
          class: "gh-page-btn",
          type: "button",
          disabled: s(fe).page >= s(fe).totalPages,
          onClick: L[4] || (L[4] = (_) => s(bt).changePage(s(fe).page + 1))
        }, "下一页 ›", 8, ih)
      ])) : W("", !0),
      (c(), ne(Pt, { to: "body" }, [
        t.active && i.visible ? (c(), w("div", {
          key: 0,
          class: "fo-cover-context-menu gh-repo-context-menu",
          style: ke({ left: `${i.x}px`, top: `${i.y}px` }),
          onClick: L[14] || (L[14] = G(() => {
          }, ["stop"])),
          onContextmenu: L[15] || (L[15] = G(() => {
          }, ["prevent"]))
        }, [
          n("div", {
            class: se(["gh-menu-has-sub", { "is-active": r.value === "folder" }]),
            onMouseenter: L[6] || (L[6] = (_) => r.value = "folder")
          }, [
            L[21] || (L[21] = n("button", {
              class: "fo-cover-menu-item with-sub-arrow",
              type: "button"
            }, [
              n("span", null, "📁 所属 本地分组"),
              n("span", { class: "sub-arrow" }, "›")
            ], -1)),
            n("div", {
              class: se(["gh-sub-flyout", { "flyout-left": l.value }]),
              onClick: L[5] || (L[5] = G(() => {
              }, ["stop"]))
            }, [
              n("button", {
                class: se(["fo-cover-menu-item", { primary: i.folders.length === 0 }]),
                type: "button",
                onClick: A
              }, u(i.folders.length === 0 ? "✓ " : "  ") + "＋ 设为未分类（清空列表） ", 3),
              (c(!0), w(ee, null, be(s(Je).cats, (_) => (c(), w("button", {
                key: _,
                class: se(["fo-cover-menu-item", { primary: i.folders.includes(_) }]),
                type: "button",
                onClick: (P) => I(_)
              }, u(i.folders.includes(_) ? "✓ " : "  ") + "📁 " + u(_), 11, nh))), 128))
            ], 2)
          ], 34),
          n("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: L[7] || (L[7] = (_) => r.value = null),
            onClick: L[8] || (L[8] = (_) => f())
          }, " ✏️ 编辑备注… ", 32),
          n("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: L[9] || (L[9] = (_) => r.value = null),
            onClick: p
          }, " 创建任务 ", 32),
          i.hasRemark ? (c(), w("button", {
            key: 0,
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: L[10] || (L[10] = (_) => r.value = null),
            onClick: T
          }, " 🗑️ 清除备注 ", 32)) : W("", !0),
          n("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: L[11] || (L[11] = (_) => r.value = null),
            onClick: g
          }, " 📋 复制仓库链接 ", 32),
          n("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: L[12] || (L[12] = (_) => r.value = null),
            onClick: b
          }, " ↗ 在 GitHub 打开 ", 32),
          n("button", {
            class: "fo-cover-menu-item danger",
            type: "button",
            onMouseenter: L[13] || (L[13] = (_) => r.value = null),
            onClick: C
          }, " ⭐ 取消 Star ", 32)
        ], 36)) : W("", !0)
      ]))
    ], 64));
  }
}), rh = /* @__PURE__ */ Re(sh, [["__scopeId", "data-v-779e37c6"]]), ah = { class: "gh-batch-bar-left" }, lh = { class: "gh-batch-count-tip" }, ch = { id: "gh-batch-selected-count" }, dh = {
  key: 0,
  "aria-label": "批量归属列表确认"
}, uh = ["disabled"], ph = ["disabled"], hh = { class: "gh-batch-bar-right" }, fh = ["disabled"], gh = ["disabled"], mh = ["disabled"], wh = /* @__PURE__ */ he({
  __name: "GitHubBatchBar",
  props: {
    active: { type: Boolean, default: !0 }
  },
  setup(e) {
    const t = e, o = $s(), i = X(null), r = re(() => {
      const v = [
        { value: "", label: "未分类（清空所选仓库的所有列表所属）", icon: "🌐" }
      ];
      return Hs.folders.filter((a) => a.kind === "custom").forEach((a) => {
        v.push({ value: a.title, label: a.title, icon: "📁" });
      }), v;
    });
    function l() {
      t.active && (o.value = Je.prepareBatchMove(), i.value = null);
    }
    async function m() {
      const v = o.value, a = i.value;
      if (!t.active || !v || a === null || Qt.busy) return;
      await v.submit(a) && o.value === v && (o.value = void 0);
    }
    return nt(() => t.active && Ot.active, (v) => {
      v || (o.value = void 0);
    }), (v, a) => (c(), w(ee, null, [
      n("div", ah, [
        n("button", {
          type: "button",
          class: "gh-batch-action-btn",
          id: "gh-batch-select-all-btn",
          onClick: a[0] || (a[0] = (x) => s(ao).toggleSelectAll())
        }, u(s(Ot).allSelected ? "取消全选" : "全选"), 1),
        n("span", lh, [
          a[5] || (a[5] = lt("已选择 ", -1)),
          n("b", ch, u(s(Ot).selectedCount), 1),
          a[6] || (a[6] = lt(" 项", -1))
        ])
      ]),
      o.value ? (c(), w("section", dh, [
        n("p", null, "仅操作打开选择器时的 " + u(o.value.names.length) + " 个仓库；后来勾选的仓库不加入。", 1),
        n("details", null, [
          a[7] || (a[7] = n("summary", null, "查看本次仓库清单", -1)),
          n("ul", null, [
            (c(!0), w(ee, null, be(o.value.names, (x) => (c(), w("li", { key: x }, u(x), 1))), 128))
          ])
        ]),
        Q(mr, {
          "model-value": i.value ?? "",
          options: r.value,
          disabled: s(Qt).busy,
          placeholder: "请选择目标列表",
          size: "sm",
          style: { "max-width": "260px" },
          "onUpdate:modelValue": a[1] || (a[1] = (x) => i.value = String(x))
        }, null, 8, ["model-value", "options", "disabled"]),
        n("button", {
          type: "button",
          disabled: !t.active || s(Qt).busy || i.value === null,
          onClick: m
        }, "确认加入列表", 8, uh),
        n("button", {
          type: "button",
          disabled: s(Qt).busy,
          onClick: a[2] || (a[2] = (x) => o.value = void 0)
        }, "取消", 8, ph)
      ])) : W("", !0),
      n("div", hh, [
        n("button", {
          type: "button",
          class: "gh-batch-action-btn",
          id: "gh-batch-move-btn",
          disabled: !t.active || s(Qt).busy || s(Ot).selectedCount === 0,
          title: "固定当前选择，批量加入所选本地分组",
          onClick: l
        }, " 📁 归入本地分组 ", 8, fh),
        n("button", {
          type: "button",
          class: "gh-batch-action-btn",
          id: "gh-batch-ai-btn",
          disabled: s(Ot).selectedCount === 0,
          title: "批量使用 AI 生成中文介绍",
          onClick: a[3] || (a[3] = (x) => s(ao).analyzeAi())
        }, " ✨ 批量 AI 分析 ", 8, gh),
        n("button", {
          type: "button",
          class: "gh-batch-action-btn danger",
          id: "gh-batch-unstar-btn",
          disabled: s(Ot).selectedCount === 0,
          title: "从 GitHub 批量取消 Star 收藏",
          onClick: a[4] || (a[4] = (x) => s(ao).unstar())
        }, " 🗑 取消收藏 ", 8, mh)
      ])
    ], 64));
  }
}), yh = q(() => import("./GitHubWorkspaceCard-JfpLWacI.js")), vh = q(() => import("./TabManagerPanel-5E3dweXl.js")), bh = q(() => import("./BookmarkNoteMenu-D2GraFl_.js")), kh = q(() => import("./BookmarkPanel-D0cxcfF0.js")), _h = q(() => import("./LauncherDialogs-DSyWAo7G.js")), xh = q(() => import("./SettingsDialog-B139mDiY.js")), Ch = q(() => import("./SettingsView-DZRJIGod.js").then((e) => e.S)), Lh = q(() => import("./ClockSettingsMenu-CqAyKThz.js")), Sh = q(() => import("./BiliTheaterDialog-QDbQeX5i.js")), Th = q(() => import("./BiliMiniPlayer-m7z7zhRa.js")), $h = q(() => import("./BiliMessagePanel-C2FD7dTP.js")), Mh = q(() => import("./BilibiliWorkspace-w48YVN8O.js")), Ih = q(() => import("./AihotFeed-zs4-eBtY.js")), Ah = q(() => import("./GitHubTrending-Dt1BVHX1.js")), Eh = q(() => import("./AiDialog-UqsU6qCy.js")), Dh = q(() => import("./AihotViewer-BAWiACP9.js")), Ph = q(() => import("./NavWheelOverlay-BC-uY3yV.js")), Wh = q(() => import("./StandaloneHost-yLRCmS4Q.js")), Nh = q(() => import("./LauncherFolderDialog-ChqsDcgo.js")), Oh = q(() => import("./LauncherMenus-DPINtBxv.js"));
function Z(e, t, o, i) {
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
        return i?.setMounted?.(!0), () => {
          i?.setMounted?.(!1);
        };
      const m = l.innerHTML, v = $i(o);
      v.config.errorHandler = (a, x, I) => {
        console.error(`LogicWeaver Vue feature failed: ${t.id} (${I})`, a), l.dataset.vueError = "1";
      };
      try {
        v.mount(l), i?.setMounted?.(!0);
      } catch (a) {
        throw i?.setMounted?.(!1), l.innerHTML = m, a;
      }
      return () => {
        i?.setMounted?.(!1), v.unmount();
      };
    }
  });
}
function Rh(e) {
  e.register({
    id: "intro",
    title: "启动动画",
    order: 10,
    eager: !0,
    roots: ["endfield-loader"],
    capabilities: ["ui:intro", "boot:progress"],
    mount: () => {
      const t = document.getElementById("endfield-loader");
      if (!ct.enabled) {
        t?.remove(), document.body.classList.remove("is-starting");
        return;
      }
      if (!t) return;
      const o = $i(fp);
      let i = !1;
      const r = () => {
        e.stop("intro");
      };
      window.addEventListener("logicweaver:intro-complete", r, { once: !0 }), o.mount(t);
      const l = window.setTimeout(() => {
        ct.finish("基础界面已就绪，在线服务继续后台加载", !0), window.setTimeout(() => {
          i || (r(), t?.remove(), document.body.classList.remove("is-starting"));
        }, 600);
      }, 8e3);
      return () => {
        i || (i = !0, clearTimeout(l), window.removeEventListener("logicweaver:intro-complete", r), o.unmount(), t.remove(), document.body.classList.remove("is-starting"));
      };
    }
  }), Z(e, { id: "spa-app", title: "纯血 SPA 单根调度器", order: 15, root: "vue-spa-root", capabilities: ["ui:spa-root", "workspace:keepalive"] }, sp), document.getElementById("vue-spa-root") || Z(e, { id: "bili-companions", title: "b站伴随窗口", order: 19, root: "vue-bili-companions-root", capabilities: ["ui:dock-companion"] }, Wh), Z(e, { id: "notifications", title: "通知中心", order: 20, root: "vue-notification-root", capabilities: ["ui:toast", "notification:dedupe"] }, Yn), Z(e, { id: "profile-menu", title: "头像右键菜单", order: 21, root: "bili-profile-menu", capabilities: ["ui:profile-menu", "profile:actions"] }, gp, fo), Z(e, { id: "workspace-launchers", title: "常用工作区启动项", order: 22, root: "workspace-launchers", capabilities: ["ui:workspace-launchers", "workspace:launch"] }, mp, Ai), Z(e, { id: "mac-dock", title: "底部快捷应用 Dock 栏", order: 23, root: "mac-dock", capabilities: ["ui:mac-dock", "dock:navigate"] }, Un, gt), Z(e, { id: "hero-clock", title: "首屏中央时钟", order: 26, root: "hero-clock", capabilities: ["ui:hero-clock", "clock:read"] }, Kn), Z(e, { id: "search-box", title: "首屏搜索框", order: 27, root: "search", capabilities: ["ui:search-box", "search:actions"] }, yn), Z(e, { id: "home-music", title: "首屏音乐播放器", order: 28, root: "task-thread-home", capabilities: ["ui:home-music", "music:playback"] }, zn, ot), Z(e, { id: "launcher-groups", title: "常用网站分组架", order: 29, root: "launcher-groups", capabilities: ["ui:launcher-groups", "launcher:navigate"] }, Gn, xe), Z(e, { id: "weather-widget", title: "首屏天气小部件", order: 39, root: "weather-body", capabilities: ["ui:weather-widget", "weather:read"] }, jn), Z(e, { id: "github-workspace", title: "GitHub 独立页 Vue 工作台", order: 49, root: "vue-github-workspace-root", capabilities: ["ui:github-workspace"] }, yh), Z(e, { id: "github-status", title: "GitHub 同步状态", order: 50, root: "vue-github-status-root", capabilities: ["ui:github-status", "github:sync-read"] }, kp, _n), Z(e, { id: "github-folders", title: "GitHub 文件夹导航", order: 55, root: "gh-folder-list", capabilities: ["ui:github-folders", "github:categorize-drop"] }, cr, xn), Z(e, { id: "github-hero", title: "GitHub 分类摘要", order: 56, root: "gh-hero", capabilities: ["ui:github-summary", "github:actions"] }, dr, Cn), Z(e, { id: "github-repositories", title: "GitHub 仓库列表", order: 57, root: "vue-github-repositories-root", capabilities: ["ui:github-repositories", "github:repository-actions", "github:paging"] }, rh, bt), Z(e, { id: "github-batch-bar", title: "GitHub Star 批量操作工具栏", order: 58, root: "gh-batch-bar", capabilities: ["ui:github-batch-bar", "github:batch-actions"] }, wh, ao), Z(e, { id: "tab-manager", spaOwned: !0, title: "独立标签页管理", order: 71, root: "vue-tab-manager-root", capabilities: ["ui:tab-manager", "tabs:explicit"] }, vh, Wn), Z(e, { id: "bookmark-menu", title: "书签上下文操作与备注菜单", order: 72, root: "vue-bookmark-menu-root", capabilities: ["ui:bookmark-menu", "bookmark:edit"] }, bh, Li), Z(e, { id: "launcher-dialogs", title: "快捷启动器管理弹窗族", order: 73, root: "vue-launcher-dialogs-root", capabilities: ["ui:launcher-dialogs", "launcher:manage"] }, _h, mn), Z(e, { id: "launcher-folder-dialog", title: "大文件夹展开视窗", order: 74, root: "vue-launcher-folder-root", capabilities: ["ui:launcher-folder", "launcher:folder-dialog"] }, Nh, wn), Z(e, { id: "launcher-menus", title: "启动器快捷上下文菜单族", order: 76, root: "vue-launcher-menus-root", capabilities: ["ui:launcher-menus", "launcher:context-menu"] }, Oh, Si), Z(e, { id: "bookmark-panel", title: "浏览器书签侧边滑动视窗", order: 77, root: "vue-bookmark-panel-root", capabilities: ["ui:bookmark-panel", "bookmarks:panel"] }, kh, Ko), Z(e, { id: "bookmark-folder-strip", spaOwned: !0, title: "顶栏书签快捷文件夹横条", order: 78, root: "vue-bookmark-folder-strip-root", capabilities: ["ui:bookmark-folder-strip", "bookmarks:strip"] }, null, gn), Z(e, { id: "settings-page", title: "独立设置页 Vue 工作台", order: 79, root: "vue-options-root", capabilities: ["ui:settings-page"] }, Ch), Z(e, { id: "settings-dialog", title: "全局设置中心视窗", order: 80, root: "vue-settings-dialog-root", capabilities: ["ui:settings-dialog", "settings:manage"] }, xh, Et), Z(e, { id: "clock-settings-menu", spaOwned: !0, title: "中央时钟偏好配置菜单", order: 82, root: "vue-clock-settings-root", capabilities: ["ui:clock-settings", "clock:preference-edit"] }, Lh, Mt), Z(e, { id: "bili-theater-dialog", title: "Bilibili 沉浸剧场与评论区弹窗", order: 85, root: "vue-bili-theater-root", capabilities: ["ui:bili-theater", "bili:playback"] }, Sh, lo), Z(e, { id: "bili-mini-player", title: "Bilibili 悬浮迷你播放器", order: 85, root: "vue-bili-mini-player-root", capabilities: ["ui:bili-mini-player", "bili:playback"] }, Th), Z(e, { id: "ai-dialog", title: "AI 助手对话框与知识点抽屉", order: 86, root: "vue-ai-dialog-root", capabilities: ["ui:ai-dialog", "ai:chat"] }, Eh, Ei), Z(e, { id: "aihot-viewer", spaOwned: !0, title: "AI HOT 资讯文章阅读器", order: 88, root: "vue-aihot-viewer-root", capabilities: ["ui:aihot-viewer", "viewer:aihot"] }, Dh, Ii), Z(e, { id: "nav-wheel", title: "辐射状快捷动作轮盘与悬浮球", order: 95, root: "vue-nav-wheel-root", capabilities: ["ui:nav-wheel", "nav:radial-menu"] }, Ph, me), Z(e, { id: "bili-message-panel", spaOwned: !0, title: "Bilibili 消息与互动通知中心", order: 102, root: "vue-bili-message-panel-root", capabilities: ["ui:bili-message-panel", "bili:messages"] }, $h, St), Z(e, { id: "bili-favorites", spaOwned: !0, title: "b站插件 Vue 外壳", order: 110, root: "vue-bili-favorites-root", capabilities: ["ui:bili-favorites-shell", "bilibili:favorites"] }, Mh, Sn), Z(e, { id: "aihot-feed", spaOwned: !0, title: "AI HOT 资讯流全功能聚合看板", order: 112, root: "vue-aihot-root", capabilities: ["ui:aihot-feed", "aihot:aggregate"] }, Ih, Tn), Z(e, { id: "github-trending", spaOwned: !0, title: "GitHub 趋势榜与热门流", order: 114, root: "vue-github-trending-root", capabilities: ["ui:github-trending", "github:trending"] }, Ah, $n);
}
Cs();
Ls();
const Yo = Cr(Go);
Zr(Go, Yo);
ea(Go);
Rh(Yo);
fn.loadBookmarks();
(async () => {
  document.getElementById("vue-bili-favorites-root") && !document.getElementById("vue-spa-root") && await import("./bilibili-channel.service-MOgCU26b.js"), await $r(), await Yo.startEager(), ct.notifyBootReady();
})().catch((e) => console.error("[LogicWeaver] 页面启动失败", e));
window.addEventListener("pagehide", () => {
  Yo.stopAll();
}, { once: !0 });
export {
  Ui as C,
  su as D,
  fp as _,
  Wn as a,
  Yi as b,
  Mt as c,
  bf as d,
  Ei as e,
  Pe as f,
  me as g,
  gp as h,
  ve as i,
  cn as j,
  Te as k,
  Vn as l,
  Go as m,
  j as n,
  No as t,
  kf as w
};
