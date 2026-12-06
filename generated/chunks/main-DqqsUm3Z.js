import { n as no, b as On, a as Ei, s as Cs, m as gt, c as Dn, f as vt, d as Ss, e as Ts, p as ho, S as Ai, g as Bi, u as $s, h as Ft, i as xe, j as Ms, k as Is, l as fo, o as Ls, r as Es, q as As } from "./drawer-store-DqG4xkyB.js";
import { t as h, c as tt, o as Pi, _ as Re, i as Rn, e as Bs } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { d as dt, i as Ps } from "./resilient-async-component-lAGVU5F8.js";
/* empty css                */
import { c as Fn, r as ge, a as Vt, w as Ke, d as he, o as ct, b as Ge, n as lt, e as u, f, u as s, g as X, t as g, h as K, i, j as W, F as oe, k as we, l as D, m as Z, p as co, v as Vo, q as Ye, s as H, x as z, y as ee, T as No, z as io, A as si, B as Gt, C as zt, D as jt, E as te, G as ze, H as Oi, I as Os, J as go } from "./vendor-vue-DOKIb4WN.js";
import { n as fe, a as vo } from "./store-BB1cxibH.js";
import { s as on, b as ai, a as Ds } from "./history-contract-DZ4kPpbK.js";
import { h as st, i as Rs, a as se } from "./store-B3664ZzS.js";
import { t as Fs, a as Ao } from "./main-workspace-store-BrCJTas0.js";
import { W as Nn, b as Ns } from "./wallpaper.service-ZSwsuQ50.js";
import { w as We, s as Wn, P as Ws, i as Wo, D as nn, a as ri, g as qe, p as Hs, L as zs, b as At, c as St, d as js, e as Ks, l as Di, f as Vs } from "./api-client-BN2purJU.js";
import { b as Hn, a as Ri, c as Gs, d as Us, s as qs } from "./up-group-manager-store-C2_LKebB.js";
import { b as Ys } from "./bilibili.service-lHBSZER6.js";
import { biliMiniPlayerController as Xs, biliMiniPlayerState as Js } from "./mini-player-store-9Yqz3ewp.js";
import { r as Zs, a as qt } from "./radio-player-CVaTsdZh.js";
import { biliMessagePanelController as Dt, biliMessagePanelState as Qs } from "./message-panel-store-D7p02c-P.js";
import { w as Tt, h as ea, r as $n } from "./storage-repo-CeKQXDMh.js";
import { a as Fi, b as ta } from "./aihot.service-CGMUzs5u.js";
import { fullscreenCardsController as so } from "./fullscreen-cards.store-CgLQgcUE.js";
import { g as oa, L as Ho } from "./LauncherTileContent-CmA2mniB.js";
import { k as na, e as ia } from "./core-utils-9NI7MY7O.js";
import { s as sa } from "./runtime-protocol-C_r09aKr.js";
import { e as aa, r as sn, A as ue } from "./AppIcon-CffZG8Sg.js";
import { u as ra, g as wt } from "./glass-surface-BAxKpsVS.js";
import { T as la, i as ca, a as da, b as ua, g as ma, c as pa, G as ha, d as fa, e as ga } from "./trending-store-BoF_WL8M.js";
import { C as Ni } from "./CustomSelect-CVWWNcmR.js";
import { a as Wi, b as va } from "./store-UelU3czc.js";
import ya from "./LauncherBookGuideDialog-CzommsHA.js";
import { g as wa, a as ba } from "./repo-detail-store-BlaQ8Wlm.js";
import { biliVideoTaskState as ka } from "./video-task-store-vNKKjjvx.js";
import { i as _a } from "./image-viewer-store-BZBXDEuJ.js";
import { a as xa } from "./app-dialog.store-DxLIAra7.js";
import { g as Xe, a as et, b as Ce, c as Lt, d as Ca, e as Pt, f as Bo, h as Yt, i as Sa, j as Ta, k as $a, l as Ma } from "./github.service-Ge3etkjb.js";
const Ia = /^[a-z][a-z0-9]*(?:[.:-][a-z0-9]+)*$/;
function La() {
  const e = /* @__PURE__ */ new Map(), t = /* @__PURE__ */ new Map();
  function o(l) {
    if (!l || !Ia.test(l.id)) throw new TypeError(`Invalid command id: ${l?.id || ""}`);
    if (!l.title?.trim() || !l.category?.trim() || typeof l.run != "function")
      throw new TypeError(`Command ${l.id} requires title, category and run()`);
    if (e.has(l.id)) throw new Error(`Command already registered: ${l.id}`);
    return e.set(l.id, Object.freeze({
      ...l,
      description: l.description || "",
      keywords: Object.freeze([...l.keywords || []]),
      concurrency: l.concurrency || "replace"
    })), () => {
      n(l.id), e.delete(l.id);
    };
  }
  function n(l) {
    const w = t.get(l);
    return w ? (w.abort(), t.delete(l), !0) : !1;
  }
  async function a(l, w, T = "api") {
    const x = e.get(l);
    if (!x) throw new Error(`Unknown command: ${l}`);
    if (x.enabled && !x.enabled()) return;
    const c = x.concurrency || "replace";
    if (t.has(l)) {
      if (c === "drop") return;
      c === "replace" && n(l);
    }
    const y = new AbortController();
    c !== "parallel" && t.set(l, y);
    try {
      return await x.run(w, { signal: y.signal, source: T });
    } finally {
      t.get(l) === y && t.delete(l);
    }
  }
  function r(l) {
    return Object.freeze({
      id: l.id,
      title: l.title,
      category: l.category,
      description: l.description || "",
      keywords: Object.freeze([...l.keywords || []]),
      concurrency: l.concurrency || "replace",
      enabled: l.enabled ? !!l.enabled() : !0,
      running: t.has(l.id)
    });
  }
  function d() {
    return Object.freeze([...e.values()].map(r).sort((l, w) => l.category.localeCompare(w.category, "zh") || l.title.localeCompare(w.title, "zh")));
  }
  function m(l, w = 20) {
    const T = String(l || "").trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    if (!T.length) return d().slice(0, w);
    const x = [...e.values()].map((c) => {
      const y = r(c), v = y.title.toLocaleLowerCase(), M = `${y.id} ${v} ${y.category} ${y.description} ${y.keywords.join(" ")}`.toLocaleLowerCase();
      if (!T.every(($) => M.includes($))) return null;
      let p = 0;
      for (const $ of T)
        y.id === $ ? p += 200 : y.id.startsWith($) && (p += 120), v === $ ? p += 160 : v.startsWith($) ? p += 100 : v.includes($) && (p += 60), y.keywords.some((P) => P.toLocaleLowerCase().startsWith($)) && (p += 40);
      return { item: y, score: p };
    }).filter((c) => !!c);
    return x.sort((c, y) => y.score - c.score || c.item.title.localeCompare(y.item.title, "zh")), Object.freeze(x.slice(0, Math.max(1, w)).map((c) => c.item));
  }
  return Object.freeze({ register: o, execute: a, cancel: n, has: (l) => e.has(l), list: d, search: m });
}
const zn = La(), Ea = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
function Aa(e) {
  const t = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map(), a = /* @__PURE__ */ new Map();
  function r(c) {
    if (!c || !Ea.test(c.id)) throw new TypeError(`Invalid feature id: ${c?.id || ""}`);
    if (!c.title?.trim() || typeof c.mount != "function") throw new TypeError(`Feature ${c.id} requires title and mount()`);
    if (t.has(c.id)) throw new Error(`Feature already registered: ${c.id}`);
    return t.set(c.id, Object.freeze({
      ...c,
      order: Number(c.order) || 100,
      eager: c.eager === !0,
      roots: Object.freeze([...c.roots || []]),
      capabilities: Object.freeze([...c.capabilities || []])
    })), () => {
      l(c.id), a.delete(c.id), t.delete(c.id);
    };
  }
  function d(c) {
    return typeof c == "function" ? c : c && typeof c.unmount == "function" ? () => c.unmount() : () => {
    };
  }
  function m(c) {
    if (o.has(c)) return Promise.resolve(o.get(c)?.cleanup);
    if (n.has(c)) return n.get(c);
    const y = t.get(c);
    if (!y) return Promise.reject(new Error(`Unknown feature: ${c}`));
    a.delete(c);
    const v = new AbortController(), M = Object.freeze({
      signal: v.signal,
      commands: e,
      getRoot: ($) => document.getElementById($)
    }), p = Promise.resolve().then(() => y.mount(M)).then(($) => (n.delete(c), o.set(c, { cleanup: $, controller: v }), $), ($) => {
      throw n.delete(c), a.set(c, $), v.abort(), $;
    });
    return n.set(c, p), p;
  }
  async function l(c) {
    const y = n.get(c);
    if (y)
      try {
        await y;
      } catch {
        return;
      }
    const v = o.get(c);
    v && (o.delete(c), v.controller.abort(), await d(v.cleanup)());
  }
  async function w() {
    const c = typeof document < "u" && !!(document.getElementById("vue-spa-root") || document.getElementById("logicweaver-spa-root")), y = [...t.values()].filter((p) => !(!p.eager || !c && p.roots && p.roots.length > 0 && !p.roots.some((P) => !!document.getElementById(P)))).sort((p, $) => (p.order || 100) - ($.order || 100)), M = (await Promise.allSettled(y.map((p) => m(p.id)))).flatMap((p, $) => p.status === "rejected" ? [{ id: y[$].id, reason: p.reason }] : []);
    M.length && console.warn("LogicWeaver Vue features failed to mount", M);
  }
  async function T() {
    const c = [...o.keys()].reverse();
    await Promise.allSettled(c.map(l));
  }
  function x() {
    return Object.freeze([...t.values()].map((c) => Object.freeze({
      id: c.id,
      title: c.title,
      order: c.order || 100,
      eager: c.eager === !0,
      roots: Object.freeze([...c.roots || []]),
      capabilities: Object.freeze([...c.capabilities || []]),
      status: n.has(c.id) ? "mounting" : o.has(c.id) ? "mounted" : a.has(c.id) ? "failed" : "registered",
      error: a.has(c.id) ? String(a.get(c.id)?.message || a.get(c.id) || "Feature mount failed") : ""
    })).sort((c, y) => c.order - y.order));
  }
  return Object.freeze({ register: r, start: m, startEager: w, stop: l, stopAll: T, has: (c) => t.has(c), list: x });
}
const Ba = localStorage.getItem("startupAnimationStyle") || localStorage.getItem("logicweaverStartupStyle") || "endfield", li = (() => {
  try {
    const e = localStorage.getItem("showStartupAnimation"), t = localStorage.getItem("logicweaverEndfieldLoader"), o = e ?? t;
    return o === "1" || o === "true";
  } catch {
    return !1;
  }
})(), Y = ge({
  enabled: li,
  style: Ba === "rhinelab" ? "rhinelab" : "endfield",
  renderedProgress: 4,
  targetProgress: 4,
  status: "CORE SHELL...",
  finished: !li,
  exiting: !1,
  forced: !1
});
let Kt = 0, zo = 4, Hi = performance.now(), Mn = 0, Po = null, In = !1, Ln = [], an = 0;
function jn() {
  for (const e of Ln) clearTimeout(e);
  Ln = [];
}
function zi(e) {
  const t = e - Hi, o = Mn ? Math.min(1, t / Mn) : 1, n = o * o * (3 - 2 * o);
  Y.renderedProgress = zo + (Y.targetProgress - zo) * n, o < 1 && !Y.finished ? Kt = requestAnimationFrame(zi) : Kt = 0;
}
function Oo(e, t) {
  if (!Y.enabled || Y.finished) return;
  const o = Math.max(Y.targetProgress, Math.max(4, Math.min(100, Number(e) || 4)));
  t && (Y.status = t), zo = Y.renderedProgress, Y.targetProgress = o, Hi = performance.now(), Mn = Math.max(280, Math.min(920, 220 + Math.abs(o - zo) * 7.5)), cancelAnimationFrame(Kt), Kt = requestAnimationFrame(zi);
}
function Go(e = "Ready", t = !1) {
  Y.finished || (jn(), Y.finished = !0, Y.forced = t, Y.status = e, Y.targetProgress = 100, cancelAnimationFrame(Kt), Kt = 0, Y.renderedProgress = 100, Po?.(t));
}
function Pa(e = "KEYBOARD SKIP") {
  Go(e, !0);
}
function Oa() {
  Y.enabled || Go("BOOT COMPLETE", !0);
}
function ji() {
  !Y.enabled || Y.finished || In || (In = !0, jn(), Oo(38, "INITIALIZING CORE SHELL..."), Ln.push(
    setTimeout(() => {
      Y.finished || Oo(76, "SYNTHESIZING RUNTIME...");
    }, 400),
    setTimeout(() => {
      Y.finished || Oo(100, Y.style === "rhinelab" ? "ID CONFIRMED : JOYCE MOORE" : "TERRA LINK READY / 终端就绪");
    }, 900),
    setTimeout(() => {
      Y.finished || Go("BOOT COMPLETE / 首页就绪", !1);
    }, 1650)
  ));
}
async function Da() {
  if (document.getElementById("vue-spa-root")) {
    try {
      const e = await chrome.storage.local.get(["showStartupAnimation", "startupAnimationStyle"]);
      typeof e.showStartupAnimation == "boolean" && (Y.enabled = e.showStartupAnimation, localStorage.setItem("showStartupAnimation", Y.enabled ? "1" : "0"), localStorage.setItem("logicweaverEndfieldLoader", Y.enabled ? "1" : "0")), (e.startupAnimationStyle === "endfield" || e.startupAnimationStyle === "rhinelab") && (Y.style = e.startupAnimationStyle, localStorage.setItem("startupAnimationStyle", Y.style));
    } catch {
      console.warn("[Intro] Startup preferences unavailable; using first-paint preference.");
    }
    Y.finished = !Y.enabled, document.documentElement.dataset.startupStyle = Y.style, document.documentElement.classList.toggle("skip-endfield-loader", !Y.enabled), document.body.classList.toggle("is-starting", Y.enabled);
  }
}
const Je = Vt(Y), yt = Object.freeze({
  update: Oo,
  finish: Go,
  skip: Pa,
  notifyBootReady: Oa,
  async playIntro(e) {
    const t = ++an;
    if (jn(), e?.style && (Y.style = e.style), typeof document < "u" && (document.documentElement.dataset.startupStyle = Y.style, document.documentElement.classList.remove("skip-endfield-loader"), document.body.classList.add("is-starting")), Y.enabled = !0, Y.finished = !1, Y.forced = !!e?.force, Y.renderedProgress = 4, Y.targetProgress = 4, In = !1, typeof document < "u") {
      let o = document.getElementById("endfield-loader");
      if (!o) {
        o = document.createElement("div"), o.id = "endfield-loader", o.className = "endfield-loader notranslate", document.body.appendChild(o);
        const { default: n } = await import("./IntroAnimation-CzqCVH-R.js");
        if (t !== an) {
          o.remove();
          return;
        }
        const a = Fn(n), r = () => {
          window.removeEventListener("logicweaver:intro-complete", r), a.unmount(), o?.remove(), document.body.classList.remove("is-starting");
        };
        window.addEventListener("logicweaver:intro-complete", r, { once: !0 }), a.mount(o);
      }
    }
    t === an && ji();
  },
  get enabled() {
    return Y.enabled;
  },
  get finished() {
    return Y.finished;
  }
});
function Ra(e) {
  return Po = e, Y.finished && e(Y.forced), () => {
    Po === e && (Po = null);
  };
}
const Ki = [
  { date: "今天", dayName: "周四", emoji: "🌤️", condition: "多云", highTemp: 26, lowTemp: 18, rainProb: 15 },
  { date: "明天", dayName: "周五", emoji: "⛅", condition: "阴天", highTemp: 24, lowTemp: 17, rainProb: 30 },
  { date: "后天", dayName: "周六", emoji: "🌧️", condition: "小雨", highTemp: 21, lowTemp: 16, rainProb: 75 },
  { date: "周日", dayName: "周日", emoji: "🌦️", condition: "阵雨", highTemp: 23, lowTemp: 15, rainProb: 45 },
  { date: "周一", dayName: "周一", emoji: "☀️", condition: "晴天", highTemp: 27, lowTemp: 18, rainProb: 10 },
  { date: "周二", dayName: "周二", emoji: "🌤️", condition: "多云", highTemp: 28, lowTemp: 19, rainProb: 15 },
  { date: "周三", dayName: "周三", emoji: "☀️", condition: "晴天", highTemp: 29, lowTemp: 20, rainProb: 5 }
], Vi = "lw_weather_snapshot_v1";
function Fa() {
  if (typeof window > "u" || typeof localStorage > "u") return null;
  try {
    const e = localStorage.getItem(Vi);
    if (!e) return null;
    const t = JSON.parse(e);
    if (t && t.data && t.data.currentTemp !== void 0)
      return {
        state: "ready",
        city: t.city || t.data.cityName || "",
        data: t.data,
        forecastDays: Array.isArray(t.forecastDays) && t.forecastDays.length ? t.forecastDays : Ki,
        detailInfo: t.detailInfo || null,
        updatedAt: t.savedAt || Date.now()
      };
  } catch {
  }
  return null;
}
function yo(e) {
  if (!(typeof window > "u" || typeof localStorage > "u"))
    try {
      e.data && localStorage.setItem(
        Vi,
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
const Na = () => {
  const e = Fa();
  return {
    state: e?.state || "loading",
    city: e?.city || "",
    errorMessage: "",
    data: e?.data || null,
    updatedAt: e?.updatedAt || null,
    forecastModalOpen: !1,
    forecastDays: e?.forecastDays || Ki,
    detailInfo: e?.detailInfo || {
      humidity: "62%",
      wind: "东北风 2级",
      uvIndex: "中等 (4)",
      airQuality: "优 (32)"
    }
  };
}, j = ge(Na());
let rn = null, ln = null;
const je = {
  get snapshot() {
    return Vt(j);
  },
  update(e) {
    Object.assign(j, e), yo(j);
  },
  unconfigured() {
    Object.assign(j, {
      state: "unconfigured",
      city: "",
      errorMessage: "",
      data: null,
      updatedAt: Date.now()
    });
  },
  loading(e = "") {
    if (j.data) {
      e && (j.city = e);
      return;
    }
    Object.assign(j, {
      state: "loading",
      city: e,
      errorMessage: "",
      updatedAt: Date.now()
    });
  },
  ready(e, t = "") {
    Object.assign(j, {
      state: "ready",
      city: t || e.cityName,
      errorMessage: "",
      data: e,
      updatedAt: Date.now()
    }), yo(j);
  },
  notFound(e = "") {
    Object.assign(j, {
      state: "not_found",
      city: e,
      errorMessage: `找不到城市「${e}」，右键可重新选择地点。`,
      data: null,
      updatedAt: Date.now()
    });
  },
  error(e = "天气加载失败，右键此处可重新选择地点。", t = "") {
    j.data || Object.assign(j, {
      state: "error",
      city: t,
      errorMessage: e,
      data: null,
      updatedAt: Date.now()
    });
  },
  openForecastModal(e) {
    e && (j.city = e), j.forecastModalOpen = !0;
  },
  closeForecastModal() {
    j.forecastModalOpen = !1;
  },
  setForecastDays(e) {
    j.forecastDays = Array.isArray(e) ? e.map((t) => ({
      dayName: t.dayName || t.day || "",
      date: t.date || "",
      emoji: t.emoji || "🌤️",
      condition: t.condition || t.text || "",
      rainProb: t.rainProb ?? 0,
      lowTemp: t.lowTemp ?? t.tempMin ?? 0,
      highTemp: t.highTemp ?? t.tempMax ?? 0
    })) : [], yo(j);
  },
  setDetailInfo(e) {
    j.detailInfo = { ...e }, yo(j);
  },
  applyCity(e) {
    typeof window < "u" && window.dispatchEvent(new CustomEvent("logicweaver:weather-city-selected", { detail: { city: e } })), this.refresh();
  },
  refresh() {
    rn ? rn() : typeof window < "u" && window.dispatchEvent(new CustomEvent("logicweaver:weather-refresh"));
  },
  changeLocation(e) {
    ln ? ln(e) : typeof window < "u" && window.dispatchEvent(new CustomEvent("logicweaver:weather-change-location", { detail: { clientX: e?.clientX, clientY: e?.clientY } }));
  },
  setRefreshAction(e) {
    rn = e;
  },
  setChangeLocationAction(e) {
    ln = e;
  }
}, cn = "ui-monospace, SFMono-Regular, Menlo, monospace", Wa = () => ({
  timeText: "--:--",
  secsText: ":--",
  greetingText: "你好",
  dateText: "",
  fontFamily: cn,
  colorHex: "#ffffff",
  greetColor: "#ffffff",
  dateColor: "#ffffff",
  isBlack: !1,
  isCustomColor: !1,
  side: {
    fontFamily: cn,
    colorHex: "#ffffff",
    isCustomColor: !1
  },
  bottom: {
    fontFamily: cn,
    colorHex: "#ffffff",
    isCustomColor: !1
  },
  updatedAt: null
}), G = ge(Wa());
let dn = null;
const ao = {
  get snapshot() {
    return Vt(G);
  },
  update(e) {
    Object.assign(G, e);
  },
  updateTime(e, t, o, n) {
    G.timeText = e, G.secsText = t, G.greetingText = o, G.dateText = n, G.updatedAt = Date.now();
  },
  applyConfig(e) {
    e.fontFamily !== void 0 && (G.fontFamily = e.fontFamily), e.colorHex !== void 0 && (G.colorHex = e.colorHex), e.greetColor !== void 0 && (G.greetColor = e.greetColor), e.dateColor !== void 0 && (G.dateColor = e.dateColor), e.isBlack !== void 0 && (G.isBlack = e.isBlack), e.isCustomColor !== void 0 && (G.isCustomColor = e.isCustomColor), G.updatedAt = Date.now();
  },
  applyModuleConfig(e, t) {
    if (e === "clock") {
      this.applyConfig({
        ...t,
        ...t.colorHex !== void 0 ? { greetColor: t.colorHex, dateColor: t.colorHex } : {}
      });
      return;
    }
    const o = G[e];
    t.fontFamily !== void 0 && (o.fontFamily = t.fontFamily), t.colorHex !== void 0 && (o.colorHex = t.colorHex), t.isCustomColor !== void 0 && (o.isCustomColor = t.isCustomColor), G.updatedAt = Date.now();
  },
  openSettings(e) {
    dn ? dn(e) : window.dispatchEvent(new CustomEvent("logicweaver:clock-open-settings", { detail: { clientX: e?.clientX, clientY: e?.clientY } }));
  },
  setOpenSettingsAction(e) {
    dn = e;
  }
}, wo = ge({
  avatarUrl: "assets/bilibili.svg",
  userName: "哔哩哔哩用户",
  buttonTitle: "通知中心"
}), Ha = () => ({
  mounted: !1,
  visible: !1,
  x: 0,
  y: 0,
  avatarUrl: "assets/bilibili.svg",
  userName: "用户"
}), rt = ge(Ha());
let Ze = {};
const uo = {
  getSnapshot() {
    return Vt(rt);
  },
  update(e) {
    Object.assign(rt, e);
  },
  setMounted(e) {
    rt.mounted = e;
  },
  open(e, t) {
    rt.x = e, rt.y = t, rt.visible = !0;
    const o = document.getElementById("bili-profile-menu");
    o && (o.hidden = !1, o.style.left = `${Math.min(window.innerWidth - 205, e)}px`, o.style.top = `${Math.min(window.innerHeight - 150, t)}px`);
  },
  close() {
    rt.visible = !1;
    const e = document.getElementById("bili-profile-menu");
    e && (e.hidden = !0);
  },
  trigger(e) {
    if (uo.close(), Ze.onAction) {
      Ze.onAction(e);
      return;
    }
    e === "messages" && Ze.showInfo ? Ze.showInfo() : e === "refresh" && Ze.refresh ? Ze.refresh() : e === "switch" && Ze.switchUser ? Ze.switchUser() : e === "web" && Ze.openWeb ? Ze.openWeb() : window.dispatchEvent(new CustomEvent("logicweaver:profile-menu-action", { detail: { action: e } }));
  },
  setActions(e) {
    Ze = { ...Ze, ...e };
  }
}, za = [
  { id: "ai", title: "AI 助手" },
  { id: "todoist", title: "Todoist" },
  { id: "stickers", title: "表情包" },
  { id: "wallpaper", title: "壁纸库" }
], ja = () => ({
  mounted: !1,
  visible: !1,
  items: [...za]
}), un = ge(ja());
let bo = {};
const Ka = {
  getSnapshot() {
    return Vt(un);
  },
  update(e) {
    Object.assign(un, e);
  },
  setMounted(e) {
    un.mounted = e;
  },
  openWorkspace(e, t = !1) {
    if (bo.open) {
      bo.open(e);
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
    const a = document.getElementById(`${e}-top-open`);
    a && !t ? a.click() : window.dispatchEvent(new CustomEvent("logicweaver:open-workspace", { detail: { id: e } }));
  },
  setActions(e) {
    bo = { ...bo, ...e };
  }
}, mn = ge({ visible: !1, pendingWrites: 0 });
async function Va(e) {
  if (mn.pendingWrites) throw new Error("壁纸操作正在处理，未自动排队");
  mn.pendingWrites++;
  try {
    return await e();
  } finally {
    mn.pendingWrites--;
  }
}
const ci = {
  openDialog() {
    We.open("wallpaper");
  },
  closeDialog() {
    We.close("wallpaper");
  },
  resetDefault() {
    return Va(() => Nn.clearWallpaper());
  }
}, ut = ge({
  mounted: !1,
  isOpen: !1,
  frameSrc: "",
  activeSection: "modules",
  requestedSection: null,
  sectionRequest: 0
});
let pn = null;
const kt = {
  state: ut,
  setMounted(e) {
    ut.mounted = e;
  },
  setActiveSection(e) {
    ut.activeSection = e;
  },
  onAction(e) {
    pn = e;
  },
  dispatch(e, t) {
    if (pn)
      return pn(e, t);
  },
  open(e) {
    e && (ut.requestedSection = e, ++ut.sectionRequest), ut.isOpen = !0, this.dispatch("open");
  },
  minimize() {
    ut.isOpen = !1, this.dispatch("minimize");
  },
  close() {
    ut.isOpen = !1, this.dispatch("close");
  },
  toggle() {
    ut.isOpen ? this.minimize() : this.open();
  }
}, to = [
  { id: "mono", label: "极简等宽", font: "ui-monospace, 'SF Mono', 'JetBrains Mono', Menlo, Consolas, monospace", sample: "15:50:10" },
  { id: "sans", label: "现代无衬线", font: "-apple-system, BlinkMacSystemFont, 'Segoe UI Variable Display', 'Segoe UI', Roboto, 'PingFang SC', sans-serif", sample: "15:50:10" },
  { id: "din", label: "经典几何", font: "'DIN Alternate', 'DIN Pro', 'Franklin Gothic Medium', Futura, sans-serif", sample: "15:50:10" },
  { id: "digital", label: "数码管等宽", font: "'Courier New', Courier, monospace", sample: "15:50:10" },
  { id: "impact", label: "硬派力量", font: "Impact, 'Arial Black', 'Trebuchet MS', sans-serif", sample: "15:50:10" },
  { id: "serif", label: "典雅衬线", font: "'Playfair Display', Georgia, 'Times New Roman', serif", sample: "15:50:10" },
  { id: "rounded", label: "圆润亲和", font: "'Quicksand', 'Comic Sans MS', 'Segoe UI', sans-serif", sample: "15:50:10" }
], En = [
  { id: "white", label: "纯净皓白 (默认)", hex: "#ffffff" },
  { id: "black", label: "曜石极黑", hex: "#0f172a" },
  { id: "gold", label: "香槟金砂", hex: "#f59e0b" },
  { id: "cyan", label: "科技青蓝", hex: "#38bdf8" },
  { id: "emerald", label: "翡翠竹绿", hex: "#10b981" },
  { id: "rose", label: "淡雅樱粉", hex: "#fb7185" }
], hn = [
  { id: "local", label: "📍 本地系统时区", offset: "Local" },
  { id: "Asia/Shanghai", label: "🇨🇳 北京 / 香港", offset: "UTC+8" },
  { id: "Asia/Tokyo", label: "🇯🇵 东京 / 首尔", offset: "UTC+9" },
  { id: "Europe/London", label: "🇬🇧 伦敦 / 格林威治", offset: "UTC+0/+1" },
  { id: "Europe/Paris", label: "🇫🇷 巴黎 / 柏林", offset: "UTC+1/+2" },
  { id: "America/New_York", label: "🇺🇸 纽约 / 东部时间", offset: "UTC-5/-4" },
  { id: "America/Los_Angeles", label: "🇺🇸 洛杉矶 / 西部时间", offset: "UTC-8/-7" },
  { id: "Australia/Sydney", label: "🇦🇺 悉尼", offset: "UTC+10/+11" },
  { id: "UTC", label: "🌐 协调世界时 (UTC)", offset: "UTC" }
], ie = ge({
  mounted: !1,
  isOpen: !1,
  x: 200,
  y: 200,
  font: "mono",
  color: "auto",
  timezone: "local",
  sideFont: "mono",
  sideColor: "auto",
  bottomFont: "mono",
  bottomColor: "auto"
}), mt = {
  clock: { font: "lw_clock_font", color: "lw_clock_color" },
  side: { font: "lw_side_font", color: "lw_side_color" },
  bottom: { font: "lw_bottom_font", color: "lw_bottom_color" }
};
function ko(e, t) {
  const o = to.find((n) => n.id === t);
  o && ao.applyModuleConfig(e, { fontFamily: o.font });
}
function _o(e, t) {
  if (t === "auto") {
    ao.applyModuleConfig(e, { isCustomColor: !1 });
    return;
  }
  const o = En.find((n) => n.id === t);
  o && ao.applyModuleConfig(e, { colorHex: o.hex, isCustomColor: !0 });
}
let fn = null;
const pe = {
  state: ie,
  setMounted(e) {
    ie.mounted = e;
  },
  onAction(e) {
    fn = e;
  },
  dispatch(e, t) {
    if (fn)
      return fn(e, t);
  },
  open(e) {
    const n = typeof window < "u" ? window.innerWidth : 1280, a = typeof window < "u" ? window.innerHeight : 800, r = e?.clientX ?? e?.x ?? n / 2, d = e?.clientY ?? e?.y ?? a / 2, m = Math.max(12, Math.min(r - 40, n - 290 - 12)), l = Math.max(12, Math.min(d + 10, a - 420 - 12));
    ie.x = m, ie.y = l, ie.isOpen = !0, this.dispatch("open", { x: m, y: l });
  },
  close() {
    ie.isOpen = !1, this.dispatch("close");
  },
  setModuleFont(e, t) {
    e === "clock" ? ie.font = t : e === "side" ? ie.sideFont = t : ie.bottomFont = t, ko(e, t);
    try {
      localStorage.setItem(mt[e].font, t);
    } catch {
    }
    this.dispatch("change", { font: ie.font, color: ie.color, timezone: ie.timezone });
  },
  setModuleColor(e, t) {
    e === "clock" ? ie.color = t : e === "side" ? ie.sideColor = t : ie.bottomColor = t, _o(e, t);
    try {
      localStorage.setItem(mt[e].color, t);
    } catch {
    }
    this.dispatch("change", { font: ie.font, color: ie.color, timezone: ie.timezone });
  },
  setFont(e) {
    this.setModuleFont("clock", e);
  },
  setColor(e) {
    this.setModuleColor("clock", e);
  },
  setTimezone(e) {
    ie.timezone = e;
    try {
      localStorage.setItem("lw_clock_tz", e);
    } catch {
    }
    this.dispatch("change", { font: ie.font, color: ie.color, timezone: e });
  },
  initPreferences() {
    try {
      const e = localStorage.getItem(mt.clock.font);
      e && (ie.font = e, ko("clock", e));
      let t = localStorage.getItem(mt.clock.color);
      localStorage.getItem("lw_clock_color_v2_migrated") || (localStorage.setItem("lw_clock_color_v2_migrated", "1"), t === "white" && (t = "auto", localStorage.setItem(mt.clock.color, "auto"))), t && (ie.color = t, _o("clock", t));
      const o = localStorage.getItem(mt.side.font) ?? e;
      o && (ie.sideFont = o, ko("side", o));
      const n = localStorage.getItem(mt.side.color);
      n && (ie.sideColor = n, _o("side", n));
      const a = localStorage.getItem(mt.bottom.font) ?? e;
      a && (ie.bottomFont = a, ko("bottom", a));
      const r = localStorage.getItem(mt.bottom.color);
      r && (ie.bottomColor = r, _o("bottom", r));
      const d = localStorage.getItem("lw_clock_tz");
      d && (ie.timezone = d);
    } catch {
    }
  },
  syncConfig(e) {
    e.font && (ie.font = e.font), e.color && (ie.color = e.color), e.timezone && (ie.timezone = e.timezone);
  }
}, Do = ge({ isOpen: !1 }), Gi = {
  state: Do,
  open() {
    Do.isOpen = !0;
  },
  close() {
    Do.isOpen = !1;
  }
}, gn = "biliProfileCacheV1", pt = "biliLocallyKnownMessageIdsV1", xo = "biliMessageUserCacheV1", Xt = "githubKnownReleaseVersionsV1", Co = "customNewtabAvatar", di = "biliToastKnownCountsV1";
class Ga {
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
    !t?.repository || !t?.version || (this.githubKnownVersions[t.repository] = t.version, await Tt({ [Xt]: this.githubKnownVersions }), this.notifyGitHubListeners());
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
    return ["reply", "at", "like", "system", "private"].forEach((a) => {
      const r = Math.max(0, Number(this.unread?.[a] || 0));
      let d = Array.isArray(this.locallyKnownIds?.[a]) ? this.locallyKnownIds[a] : [];
      r < d.length && (d = [], this.locallyKnownIds[a] = [], o = !0), t[a] = Math.max(0, r - d.length);
    }), o && Tt({ [pt]: this.locallyKnownIds }).catch(() => {
    }), t;
  }
  markKnown(t, o, n) {
    this.locallyKnownIds[t] || (this.locallyKnownIds[t] = []);
    let a = !1;
    o && !this.locallyKnownIds[t].includes(o) && (this.locallyKnownIds[t].push(o), a = !0), n && !this.locallyKnownIds[t].includes(n) && (this.locallyKnownIds[t].push(n), a = !0), a && Tt({ [pt]: this.locallyKnownIds }).catch(() => {
    }), this.applyBiliProfile(this.profile, this.unread);
  }
  markAllKnown(t, o = []) {
    this.locallyKnownIds[t] || (this.locallyKnownIds[t] = []);
    const n = new Set(this.locallyKnownIds[t]);
    for (const r of o) r && n.add(r);
    const a = Math.max(0, Number(this.unread?.[t] || 0));
    if (n.size < a) {
      const r = a - n.size;
      for (let d = 0; d < r; d++) n.add(`__pad_${Date.now()}_${d}`);
    }
    this.locallyKnownIds[t] = Array.from(n), Tt({ [pt]: this.locallyKnownIds }).catch(() => {
    }), this.applyBiliProfile(this.profile, this.unread);
  }
  applyBiliProfile(t, o = {}) {
    this.profile = t || null, this.unread = o || {};
    const a = this.customAvatar || String(t?.face || "assets/bilibili.svg").replace(/^http:/, "https:"), r = this.getVisibleUnread();
    if (wo.avatarUrl = a, wo.userName = t?.uname || "哔哩哔哩用户", wo.buttonTitle = "通知中心", rt.avatarUrl = a, rt.userName = t?.uname || "用户", rt.mid = t?.mid, typeof document < "u") {
      const d = document.getElementById("bili-profile-avatar");
      d && (d.src = a);
      const m = document.getElementById("bili-profile-button");
      m && (m.title = wo.buttonTitle);
    }
    Dt.updateState({
      userName: t?.uname || "哔哩哔哩用户",
      userMid: t?.mid ? String(t.mid) : "",
      userAvatar: a,
      unreadCounts: {
        reply: Number(r.reply || 0),
        at: Number(r.at || 0),
        like: Number(r.like || 0),
        system: Number(r.system || 0),
        private: Number(r.private || 0)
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
        }, [a, r, d] = await Promise.allSettled([
          fetch("https://api.bilibili.com/x/msgfeed/unread?build=0&mobi_app=web", { credentials: "include" }).then((y) => y.json()),
          fetch("https://api.vc.bilibili.com/x/im/web/msgfeed/unread", { credentials: "include" }).then((y) => y.json()),
          fetch("https://api.vc.bilibili.com/session_svr/v1/session_svr/single_unread", { credentials: "include" }).then((y) => y.json())
        ]), m = a.status === "fulfilled" ? a.value?.data || {} : {}, l = r.status === "fulfilled" ? r.value?.data || {} : {}, w = d.status === "fulfilled" ? d.value?.data || {} : {}, T = Number(l.at || 0), x = l.reply != null ? Number(l.reply || 0) : Math.max(0, Number(l.recv_reply || 0) - T), c = {
          reply: Math.max(Number(m.reply || 0), x),
          at: Math.max(Number(m.at || 0), T),
          like: Math.max(
            Number(m.like || m.praise || 0),
            Number(l.like || l.recv_like || 0)
          ),
          system: Math.max(Number(m.sys_msg || m.system || 0), Number(l.sys_msg || 0)),
          private: Number(
            m.chat || l.chat || Number(w.follow_unread || 0) + Number(w.unfollow_unread || 0) + Number(w.dustbin_push_msg || 0)
          )
        };
        this.applyBiliProfile(n, c), await Tt({ [gn]: { profile: n, unread: c, savedAt: Date.now() } }), this.checkAndNotifyBiliInteractions(c);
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
      this.biliToastKnownCounts = { ...o }, Tt({ [di]: this.biliToastKnownCounts }).catch(() => {
      });
      return;
    }
    const n = o.private - Number(this.biliToastKnownCounts.private || 0);
    o.like - Number(this.biliToastKnownCounts.like || 0);
    const a = o.reply - Number(this.biliToastKnownCounts.reply || 0), r = o.at - Number(this.biliToastKnownCounts.at || 0);
    o.system - Number(this.biliToastKnownCounts.system || 0), this.biliToastKnownCounts = { ...o }, Tt({ [di]: this.biliToastKnownCounts }).catch(() => {
    }), n > 0 && fe.show({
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
        Dt.openPanel();
      }
    }), a > 0 && fe.show({
      appType: "bili",
      appName: "哔哩哔哩",
      icon: "assets/bilibili.svg",
      title: a > 1 ? `收到 ${a} 条新回复` : "收到新的评论回复",
      subtitle: "评论回复通知",
      message: "有人在评论区回复了你",
      target: { type: "bili-messages" },
      actionLabel: "查看回复",
      showActions: !0,
      onClick: () => {
        Dt.openPanel();
      }
    }), r > 0 && fe.show({
      appType: "bili",
      appName: "哔哩哔哩",
      icon: "assets/bilibili.svg",
      title: r > 1 ? `收到 ${r} 次新提及` : "有人 @了你",
      subtitle: "提到我的通知",
      message: "有人在动态或评论中 @了你",
      target: { type: "bili-messages" },
      actionLabel: "查看提及",
      showActions: !0,
      onClick: () => {
        Dt.openPanel();
      }
    });
  }
  init() {
    this.initialized || (this.initialized = !0, uo.setActions({
      onAction: async (t) => {
        if (t === "messages")
          no.open();
        else if (t === "tabs")
          Gi.open();
        else if (t === "refresh")
          await this.refreshBiliProfile();
        else if (t === "switch")
          typeof chrome < "u" && chrome?.tabs?.create ? chrome.tabs.create({ url: "https://passport.bilibili.com/login?gourl=https%3A%2F%2Fwww.bilibili.com%2F", active: !0 }) : window.open("https://passport.bilibili.com/login?gourl=https%3A%2F%2Fwww.bilibili.com%2F", "_blank");
        else if (t === "web") {
          const o = this.profile?.mid, n = o ? `https://space.bilibili.com/${o}` : "https://www.bilibili.com/";
          typeof chrome < "u" && chrome?.tabs?.create ? chrome.tabs.create({ url: n, active: !0 }) : window.open(n, "_blank");
        }
      }
    }), ea() && ($n([
      gn,
      pt,
      xo,
      Xt,
      Co
    ]).then((t) => {
      this.customAvatar = t[Co] || "", this.locallyKnownIds = t[pt] && typeof t[pt] == "object" ? t[pt] : {}, this.userCache = t[xo] && typeof t[xo] == "object" ? t[xo] : {}, this.githubKnownVersions = t[Xt] && typeof t[Xt] == "object" ? t[Xt] : {};
      const o = t[gn];
      o?.profile ? this.applyBiliProfile(o.profile, o.unread || {}) : this.applyBiliProfile(null, {});
    }).catch(() => {
    }), chrome.storage.onChanged && chrome.storage.onChanged.addListener((t, o) => {
      o === "local" && (t[Co] && (this.customAvatar = t[Co].newValue || "", this.applyBiliProfile(this.profile, this.unread)), t[pt] && (this.locallyKnownIds = t[pt].newValue || {}, this.applyBiliProfile(this.profile, this.unread)));
    })), Dt.onAction((t, o) => {
      t === "mark-known" ? this.markKnown(o.kind, o.id, o.talkerId) : t === "mark-all-known" && this.markAllKnown(o.kind, o.ids);
    }), this.refreshBiliProfile(), setTimeout(() => {
      this.loadGitHubUpdates();
    }, 3500));
  }
}
const Ua = new Ga(), it = ge({ open: !1, loading: !1, error: "", mid: "", name: "", face: "", sign: "", followed: !1, submitting: !1, left: 12, top: 12, videos: [] });
let So = null;
const qa = {
  state: it,
  open(e, t) {
    So = t, Object.assign(it, { open: !0, loading: !0, error: "", submitting: !1, videos: [] }, e);
  },
  update(e) {
    Object.assign(it, e);
  },
  close() {
    it.submitting || (it.open = !1, So = null);
  },
  async toggleFollow() {
    if (!(!So || it.submitting)) {
      it.submitting = !0;
      try {
        const e = !it.followed;
        await So(e) && (it.followed = e);
      } finally {
        it.submitting = !1;
      }
    }
  }
}, Ui = {}, ui = /* @__PURE__ */ new Set();
function qi() {
  return new Proxy(Ui, {
    get(e, t) {
      return t === "get" ? (o) => e[o] : t === "list" ? () => {
        const o = {};
        for (const [n, a] of Object.entries(e))
          o[n] = a?.state ?? a;
        return o;
      } : t === "snapshot" ? () => {
        const o = {};
        for (const [n, a] of Object.entries(e)) {
          const r = a?.history || [];
          o[n] = {
            state: a?.state ?? a,
            historyLength: r.length,
            lastTransition: r.length ? r[r.length - 1] : void 0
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
        for (const [n, a] of Object.entries(e)) {
          const r = a?.history || [];
          o.machines[n] = {
            state: a?.state ?? a,
            historyCount: r.length,
            history: [...r]
          };
        }
        return o;
      } : t === "subscribeAll" ? (o) => (ui.add(o), () => {
        ui.delete(o);
      }) : e[t];
    }
  });
}
function mi(e, t) {
  Ui[e] = t, typeof window < "u" && (window.__TAB_MACHINES__ = qi());
}
function Ya() {
  return qi();
}
const An = () => ({
  icon: "🧭",
  title: "快捷轮盘",
  desc: "移动鼠标选择",
  active: !1
}), Kn = () => ({
  visible: !1,
  wedgePath: "",
  arcPath: "",
  line1: { x1: 0, y1: 0, x2: 0, y2: 0 },
  line2: { x1: 0, y1: 0, x2: 0, y2: 0 }
}), q = ge({
  mounted: !1,
  isOpen: !1,
  isExpanded: !1,
  mode: "main",
  ballPosition: { x: 0, y: 0 },
  hub: An(),
  activeSectorId: null,
  sectors: [],
  beam: Kn()
});
let pi = null;
function Xa(e, t) {
  if (typeof e != "number" || !t)
    return Kn();
  const o = 160, n = 160, a = 26, r = 154, d = 360 / t, m = e - d / 2, l = e + d / 2, w = m * Math.PI / 180, T = l * Math.PI / 180, x = o + a * Math.cos(w), c = n + a * Math.sin(w), y = o + r * Math.cos(w), v = n + r * Math.sin(w), M = o + a * Math.cos(T), p = n + a * Math.sin(T), $ = o + r * Math.cos(T), P = n + r * Math.sin(T), k = d > 180 ? 1 : 0, A = `M ${x.toFixed(1)} ${c.toFixed(1)} L ${y.toFixed(1)} ${v.toFixed(1)} A ${r} ${r} 0 ${k} 1 ${$.toFixed(1)} ${P.toFixed(1)} L ${M.toFixed(1)} ${p.toFixed(1)} A ${a} ${a} 0 ${k} 0 ${x.toFixed(1)} ${c.toFixed(1)} Z`, C = `M ${y.toFixed(1)} ${v.toFixed(1)} A ${r} ${r} 0 ${k} 1 ${$.toFixed(1)} ${P.toFixed(1)}`;
  return {
    visible: !0,
    wedgePath: A,
    arcPath: C,
    line1: {
      x1: parseFloat(x.toFixed(1)),
      y1: parseFloat(c.toFixed(1)),
      x2: parseFloat(y.toFixed(1)),
      y2: parseFloat(v.toFixed(1))
    },
    line2: {
      x1: parseFloat(M.toFixed(1)),
      y1: parseFloat(p.toFixed(1)),
      x2: parseFloat($.toFixed(1)),
      y2: parseFloat(P.toFixed(1))
    }
  };
}
const Te = {
  get state() {
    return q;
  },
  getSnapshot() {
    return Vt(q);
  },
  setMounted(e) {
    q.mounted = e;
  },
  setBallPosition(e, t) {
    q.ballPosition.x = e, q.ballPosition.y = t;
  },
  setVisibility(e) {
    q.isOpen = e;
  },
  setHub(e) {
    e ? q.hub = {
      icon: e.icon || "🧭",
      title: e.title || "快捷轮盘",
      desc: e.desc || "移动鼠标选择",
      active: !!e.active
    } : q.hub = An();
  },
  setBeam(e, t) {
    q.beam = Xa(e, t);
  },
  setActiveSector(e) {
    q.activeSectorId = e;
  },
  setSectors(e) {
    q.sectors = [...e];
  },
  expand(e, t, o = "main") {
    q.isOpen = !0, q.isExpanded = !0, q.mode = o, typeof e == "number" && typeof t == "number" && this.setBallPosition(e, t);
  },
  collapse() {
    q.isExpanded = !1, q.mode = "main", q.activeSectorId = null, q.beam = Kn(), q.hub = An();
  },
  setWheelMode(e) {
    q.mode = e;
  },
  setActionHandler(e) {
    pi = e;
  },
  dispatch(e, t) {
    pi?.(e, t);
  }
}, Yi = [
  { id: "daily-bilibili", title: "b站插件", desc: "B站收藏夹与追番视频", icon: "assets/bilibili.svg" },
  { id: "daily-aihot", title: "ai hot插件", desc: "全网 AI 与前沿科技资讯", icon: "assets/nav-aihot.svg" },
  { id: "folder", title: "快捷书签", desc: "点击展开快捷书签子轮盘", icon: "assets/nav-folder.svg", mode: "shortcuts" },
  { id: "card-github", title: "github插件", desc: "GitHub 趋势与星标项目", icon: "assets/nav-github.svg" },
  { id: "launcher", title: "首页", desc: "返回主屏常用应用台", icon: "assets/nav-home.svg" }
];
function Ja() {
  return Yi.filter((e) => e.mode || e.id === "launcher" || Wo(e.id));
}
function Za() {
  return Ws.filter((e) => e.kind === "module" && Wo(e.id)).map((e) => ({
    id: e.id,
    title: e.title,
    desc: e.isDev ? "已启用的实验性组件" : e.categoryLabel,
    icon: e.icon || e.emoji || "🧩",
    tool: e.id
  }));
}
function hi() {
  q.isExpanded && nt();
}
let Bn = [], oo = Yi, ht = { x: 400, y: 300 }, Xi = !1, Jt = !1, vn = null, Zt = null, ot = !1;
const Qa = ge(/* @__PURE__ */ new Set()), er = /* @__PURE__ */ new Map();
function _t() {
  return globalThis.chrome?.storage;
}
function Ji(e, t) {
  const o = q.isExpanded ? 160 : 24;
  Te.setBallPosition(
    Math.max(o + 8, Math.min(window.innerWidth - o - 8, e)),
    Math.max(o + 8, Math.min(window.innerHeight - o - 8, t))
  );
}
function nt() {
  const e = q.mode;
  let t = [];
  e === "shortcuts" && (t = [...Bn], t.push({
    id: "toggle-edit-shortcuts",
    title: ot ? h("navwheel.finishEdit") : h("navwheel.editSites"),
    desc: ot ? h("navwheel.finishEditDesc") : h("navwheel.editSitesDesc"),
    icon: ot ? "✅" : "✏️"
  })), oo = e === "tools" ? Za() : e === "shortcuts" ? [
    ...t,
    { id: "back-to-main", title: h("navwheel.back"), desc: h("navwheel.backDesc"), icon: "🔙", mode: "main" }
  ] : Ja();
  const o = oo.length, n = o > 12 ? 118 : o > 9 ? 114 : 110, a = o > 12 ? 46 : o > 9 ? 50 : 56;
  Te.setSectors(oo.map((r, d) => {
    const m = -90 + 360 / o * d, l = m * Math.PI / 180;
    return {
      id: r.id,
      title: r.title,
      desc: r.desc,
      icon: r.icon,
      angleDeg: m,
      x: Math.round(160 + Math.cos(l) * n),
      y: Math.round(160 + Math.sin(l) * n),
      size: a,
      isShortcut: !!r.url
    };
  })), Te.setWheelMode(e), Te.setActiveSector(null), Te.setBeam(null, 0), Te.setHub(e === "shortcuts" ? ot ? { icon: "✏️", title: h("navwheel.editing") } : { icon: "🔙", title: h("navwheel.shortcuts") } : e === "tools" ? { icon: "🧰", title: h("navwheel.tools") } : null);
}
function jo(e) {
  q.mode = e, nt();
}
function Et() {
  Te.collapse(), Ji(q.ballPosition.x, q.ballPosition.y), Te.setVisibility(Xi);
}
function Rt(e = q.ballPosition.x, t = q.ballPosition.y, o = "main") {
  Te.expand(void 0, void 0, o), Ji(e, t), nt(), Te.setVisibility(!0);
}
function tr(e) {
  if (e.id === "toggle-edit-shortcuts") {
    Zi();
    return;
  }
  if (ot && e.url) {
    fe.show({
      appName: h("navwheel.appName"),
      title: h("navwheel.editingNotice"),
      message: h("navwheel.editingHint"),
      duration: 2500
    });
    return;
  }
  if (!(e.tool && !Wo(e.tool) || !e.url && !e.mode && e.id !== "launcher" && !Wo(e.id))) {
    if (e.mode) {
      jo(e.mode);
      return;
    }
    if (Et(), e.url) {
      window.open(e.url, "_blank");
      return;
    }
    if (e.tool) {
      window.triggerToolShortcut?.(e.tool);
      return;
    }
    e.id === "launcher" ? (typeof window < "u" && window.scrollTo({ top: 0, left: 0, behavior: "instant" }), so.exit(), document.body && (document.body.dataset.page = "home")) : so.enter(e.id);
  }
}
function Zi() {
  ot = !ot, ot ? (fe.show({
    appName: h("navwheel.appName"),
    title: h("navwheel.enterEditMode"),
    message: h("navwheel.editModeDesc"),
    duration: 5e3
  }), nt()) : (fe.show({
    appName: h("navwheel.appName"),
    title: h("navwheel.editDone"),
    message: h("navwheel.editSaved"),
    duration: 2e3
  }), nt());
}
async function or(e) {
  if (!ot || !e || !e.url) return !1;
  try {
    const t = await _t()?.local?.get(["siteShelfLinks", "logicweaverNavWheelShortcutsV1"]), o = Array.isArray(t?.siteShelfLinks) ? t.siteShelfLinks : Array.isArray(t?.logicweaverNavWheelShortcutsV1) ? t.logicweaverNavWheelShortcutsV1 : [], n = o.findIndex((d) => d.url === e.url);
    if (n >= 0) {
      const d = o.filter((m, l) => l !== n);
      return await _t()?.local?.set({ siteShelfLinks: d, logicweaverNavWheelShortcutsV1: d }), await at.loadShortcuts(), nt(), fe.show({
        appName: h("navwheel.appName"),
        title: h("navwheel.removedNotice"),
        message: h("navwheel.removedSite", { name: e.title || e.url }),
        duration: 2e3
      }), !0;
    }
    if (o.length >= 12)
      return fe.show({
        appName: h("navwheel.appName"),
        title: h("navwheel.limitTitle"),
        message: h("navwheel.maxLimitNotice"),
        duration: 2500
      }), !0;
    const a = {
      id: String(e.id || `wheel-${Date.now()}`),
      title: e.title || h("navwheel.site"),
      url: e.url,
      icon: e.icon || "",
      customIcon: e.customIcon || ""
    }, r = [...o, a];
    return await _t()?.local?.set({ siteShelfLinks: r, logicweaverNavWheelShortcutsV1: r }), await at.loadShortcuts(), nt(), fe.show({
      appName: h("navwheel.appName"),
      title: h("navwheel.addedTitle"),
      message: h("navwheel.addedNotice", { name: a.title }),
      duration: 2500
    }), !0;
  } catch (t) {
    return console.warn("[NavWheel] 即时处理快捷方式失败", t), !1;
  }
}
async function nr(e) {
  try {
    const t = await _t()?.local?.get(["siteShelfLinks", "logicweaverNavWheelShortcutsV1"]), o = Array.isArray(t?.siteShelfLinks) ? t.siteShelfLinks : Array.isArray(t?.logicweaverNavWheelShortcutsV1) ? t.logicweaverNavWheelShortcutsV1 : [], n = o.find((r) => String(r.id) === String(e)), a = o.filter((r) => String(r.id) !== String(e));
    await _t()?.local?.set({ siteShelfLinks: a, logicweaverNavWheelShortcutsV1: a }), await at.loadShortcuts(), nt(), n && fe.show({
      appName: h("navwheel.appName"),
      title: h("navwheel.removedNotice"),
      message: h("navwheel.removedSite", { name: n.title || h("navwheel.site") }),
      duration: 2500
    });
  } catch (t) {
    console.warn("[NavWheel] 删除快捷方式失败", t);
  }
}
function fi(e) {
  ht = { x: e.clientX, y: e.clientY };
}
function gi(e) {
  e.button === 1 && (e.preventDefault(), e.stopPropagation(), ht = { x: e.clientX, y: e.clientY }, q.isExpanded ? Et() : Rt(e.clientX, e.clientY));
}
function vi(e) {
  e.button === 1 && e.preventDefault();
}
function yi(e) {
  if (e.key === "Escape") {
    if (ot) {
      e.preventDefault(), e.stopPropagation(), ot = !1, Qa.clear(), er.clear(), nt(), fe.show({
        appName: h("navwheel.appName"),
        title: h("navwheel.exitedEditing"),
        duration: 1500
      });
      return;
    }
    if (!q.isExpanded || Wn.active) return;
    e.preventDefault(), e.stopPropagation(), q.mode === "shortcuts" ? jo("main") : Et();
  }
}
function ir(e) {
  try {
    const t = globalThis.chrome;
    if (typeof t?.runtime?.getURL == "function")
      return t.runtime.getURL("_favicon/?pageUrl=" + encodeURIComponent(e) + "&size=64");
  } catch {
  }
  return "";
}
function sr(e) {
  const t = e.customIcon || e.icon;
  if (t && typeof t == "string" && !/google\.com\/s2\/favicons|icons\.duckduckgo/i.test(t))
    return t;
  if (e.url) {
    const o = oa(e.url);
    if (o) return o;
    const n = ir(e.url);
    if (n) return n;
  }
  return e.icon || "🔗";
}
const at = {
  async start() {
    if (!Jt) {
      Jt = !0, vn = Ke(tt, () => {
        q.isExpanded && nt();
      }), ht = { x: Math.round(window.innerWidth / 2), y: Math.round(window.innerHeight / 2) }, Te.setActionHandler((e, t) => {
        if (e === "hub:click")
          q.isExpanded ? q.mode === "shortcuts" ? jo("main") : Et() : Rt();
        else if (e === "sector:click" || e === "container:click") {
          const o = oo.find((n) => n.id === t?.id || e === "container:click" && n.id === q.activeSectorId);
          o && tr(o);
        } else if (e === "sector:hover") {
          const o = q.sectors.find((n) => n.id === t?.id);
          o && (Te.setHub({ icon: o.icon, title: o.title, desc: o.desc, active: !0 }), Te.setActiveSector(o.id), Te.setBeam(o.angleDeg, oo.length));
        } else e === "sector:leave" && (Te.setActiveSector(null), Te.setBeam(null, 0), Te.setHub(q.mode === "shortcuts" ? { icon: "🔙", title: h("navwheel.shortcuts") } : q.mode === "tools" ? { icon: "🧰", title: h("navwheel.tools") } : null));
      }), window.addEventListener("logicweaver:dock-modules-changed", hi), window.addEventListener("pointermove", fi, { passive: !0 }), window.addEventListener("mousedown", gi, !0), window.addEventListener("auxclick", vi, !0), window.addEventListener("keydown", yi, !0), Zt = (e, t) => {
        t === "local" && (e.siteShelfLinks || e.logicweaverNavWheelShortcutsV1) && this.loadShortcuts();
      }, _t()?.onChanged?.addListener(Zt);
      try {
        if (!Jt) return;
        Xi = !1, Te.setVisibility(!1);
      } catch {
      }
      await this.loadShortcuts(), nt();
    }
  },
  stop() {
    Jt = !1, vn?.(), vn = null, Te.setActionHandler(null), window.removeEventListener("logicweaver:dock-modules-changed", hi), window.removeEventListener("pointermove", fi), window.removeEventListener("mousedown", gi, !0), window.removeEventListener("auxclick", vi, !0), window.removeEventListener("keydown", yi, !0), Zt && _t()?.onChanged?.removeListener(Zt), Zt = null;
  },
  async loadShortcuts() {
    try {
      const e = await _t()?.local?.get(["siteShelfLinks", "logicweaverNavWheelShortcutsV1"]);
      if (!Jt) return;
      const t = e?.siteShelfLinks?.length ? e.siteShelfLinks : e?.logicweaverNavWheelShortcutsV1;
      Bn = (Array.isArray(t) ? t : []).map((o, n) => ({
        id: String(o.id || `wheel-${n}`),
        title: String(o.title || o.url || h("navwheel.site")),
        desc: String(o.url || ""),
        url: String(o.url || ""),
        icon: sr(o)
      })), q.mode === "shortcuts" && nt();
    } catch (e) {
      console.warn("[NavWheel] 读取快捷方式失败", e);
    }
  },
  open(e, t) {
    Rt(e ?? ht.x, t ?? ht.y);
  },
  close: Et,
  get isEditingShortcuts() {
    return ot;
  },
  isLinkInWheel(e) {
    return e ? Bn.some((t) => t.url === e) : !1;
  },
  toggleEditingShortcuts: Zi,
  handleLinkSelection: or,
  removeShortcut: nr,
  toggle(e = !1) {
    q.isExpanded ? Et() : e ? Rt(ht.x, ht.y) : Rt();
  },
  toggleTools(e = !0) {
    q.isExpanded && q.mode === "tools" ? Et() : Rt(
      e ? ht.x : q.ballPosition.x,
      e ? ht.y : q.ballPosition.y,
      "tools"
    );
  },
  setMode(e) {
    jo(e);
  }
};
class Nt {
  constructor() {
    this.activeShortcuts = { ...nn }, this.isListenerBound = !1, this.storageListenerBound = !1, this.shortcutReadVersion = 0, this.initShortcuts();
  }
  static getInstance() {
    return Nt.instance || (Nt.instance = new Nt()), Nt.instance;
  }
  getShortcuts() {
    return { ...this.activeShortcuts };
  }
  async setShortcut(t, o) {
    if (typeof t != "string" || !t || typeof o != "string")
      throw new Error("快捷键参数无效，未保存");
    if (typeof chrome > "u" || !chrome.storage?.local)
      throw new Error("快捷键存储不可用，未保存");
    const { optionsService: n, SHORTCUT_STORAGE_KEY: a } = await import("./options.service-CDjOTlWC.js").then((T) => T.d), d = (await $n(a))[a], m = { ...d || {}, [t]: o }, l = this.shortcutReadVersion, w = await n.saveSettings(
      { [a]: m },
      { [a]: d }
    );
    l === this.shortcutReadVersion && (++this.shortcutReadVersion, this.applyShortcutOverrides(w[a]));
  }
  applyShortcutOverrides(t) {
    const o = t && typeof t == "object" && !Array.isArray(t) ? Object.entries(t).filter((n) => Object.prototype.hasOwnProperty.call(nn, n[0]) && typeof n[1] == "string") : [];
    this.activeShortcuts = { ...nn, ...Object.fromEntries(o) };
  }
  async initShortcuts() {
    if (!(typeof chrome > "u" || !chrome.storage?.local))
      try {
        !this.storageListenerBound && chrome.storage?.onChanged?.addListener && (chrome.storage.onChanged.addListener((n, a) => {
          a === "local" && Object.prototype.hasOwnProperty.call(n, "customShortcuts") && (++this.shortcutReadVersion, this.applyShortcutOverrides(n.customShortcuts.newValue));
        }), this.storageListenerBound = !0);
        const t = ++this.shortcutReadVersion, o = await $n("customShortcuts");
        t === this.shortcutReadVersion && this.applyShortcutOverrides(o?.customShortcuts);
      } catch {
      }
  }
  /**
   * 分发触发指定工具的快捷动作
   */
  triggerToolShortcut(t) {
    if (!t || !ri(t)) return !1;
    if (qe(t))
      return We.handleToolClick(t), !0;
    switch (t) {
      case "bookmarks":
        return On.toggle(), !0;
      case "settings":
        return kt.open(), !0;
      case "nav-wheel":
        return at.toggle(!0), !0;
      case "toolbox":
        return at.toggleTools(!0), !0;
      case "search": {
        if (kt.state.isOpen && kt.close(), typeof document < "u") {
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
        if (Wn.active || t.defaultPrevented || t.isComposing || t.repeat || t.target && (t.target.matches("input, textarea, select") || t.target.isContentEditable) && !t.altKey && !t.ctrlKey && !t.metaKey)
          return;
        const n = Hs(t);
        if (!n) return;
        const a = n.toLowerCase();
        for (const [r, d] of Object.entries(this.activeShortcuts))
          if (!(!d || !ri(r)) && d.toLowerCase().replace(/^cmd\+/, "meta+") === a) {
            t.preventDefault(), t.stopPropagation(), this.triggerToolShortcut(r);
            break;
          }
      },
      !0
    ));
  }
}
const Qi = Nt.getInstance();
function ar(e, t) {
  window.LogicWeaverStartupIntro = yt, window.LogicWeaverNotifications = fe, window.LogicWeaverWindowManager = We, window.LogicWeaverWindowTabs = We, window.LogicWeaverDomFreezer = zs;
  try {
    Ua.init();
  } catch (o) {
    console.error("[ProfileService] init failed:", o);
  }
  window.LogicWeaverBookmarksService = Ei, window.LogicWeaverWeather = je, window.LogicWeaverClock = ao, window.LogicWeaverSearch = Cs, Object.defineProperty(window, "LogicWeaverAiHotService", {
    configurable: !0,
    get: () => {
      import("./aihot.service-CGMUzs5u.js").then((o) => o.d).then(({ aiHotService: o }) => {
        Object.defineProperty(window, "LogicWeaverAiHotService", {
          value: o,
          writable: !0,
          configurable: !0
        });
      });
    }
  }), window.LogicWeaverHomeMusic = st, window.LogicWeaverProfileMenu = uo, window.LogicWeaverWorkspaceLaunchers = Ka, window.LogicWeaverMacDock = gt, window.enterFullscreenCard = (o) => so.enter(o), window.exitFullscreenCard = () => so.exit(), window.LogicWeaverBackgroundLibrary = ci, window.LogicWeaverNotificationCenter = no, window.LogicWeaverBookmarkMenu = Dn, window.LogicWeaverSettings = kt, window.LogicWeaverClockSettings = pe, window.LogicWeaverBiliTheater = Hn, window.getBiliJct = () => Ys.getBiliJct(), window.triggerToolShortcut = (o) => Qi.triggerToolShortcut(o), window.LogicWeaverTodoistTaskList = Fs, window.LogicWeaverBiliFavorites = Ri, window.LogicWeaverBiliRadioTape = Zs, window.LogicWeaverBiliOrganizerDialogs = Gs, window.LogicWeaverBiliUpGroupManager = Us, window.LogicWeaverBiliUpPreview = qa, window.LogicWeaverAihotFeed = Fi, window.LogicWeaverTodoistMainWorkspace = Ao, window.showWindowsToast = (o) => {
    if (!o) return null;
    const n = on(o.target) || ai(o.url) || (o.appType === "bili" ? Ds([o.title, o.subtitle, o.message].filter((a) => typeof a == "string").join(" ")) : void 0);
    return fe.show({
      ...o,
      target: n,
      onClick: () => {
        if (typeof o?.onClick == "function") return o.onClick();
        if (n) return no.openTarget(n);
        if (o?.url) {
          window.open(o.url, "_blank");
          return;
        }
      }
    });
  }, window.showToast = (o, n = !1, a = 3200) => window.showWindowsToast({
    appName: "系统提醒",
    icon: n ? "assets/error.svg" : "assets/logo.png",
    title: n ? "操作提醒" : "系统提醒",
    subtitle: o,
    duration: a
  }), window.showBiliToast = (o, n = 3200, a = {}) => {
    const r = typeof n == "object" && n ? n : a, d = typeof n == "number" ? n : 3200, m = r.isError || /失败|错误|异常|未获取|未找到/i.test(o), l = r.title || (m ? "B站操作未完成" : "哔哩哔哩"), w = r.subtitle || (o.length > 36 ? "" : o), T = r.message || (r.subtitle || o.length > 36 ? o : ""), x = {
      id: r.id || `bili_toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      appType: "bili",
      appName: "哔哩哔哩",
      icon: "assets/bilibili.svg",
      title: l,
      subtitle: w || o,
      message: T && T !== w ? T : "",
      showActions: !!(r.showActions || r.actionLabel),
      actionLabel: r.actionLabel || "",
      onClick: r.onClick || null,
      target: on(r.target) || ai(r.url) || on({ type: "bili-video", bvid: r.bvid, aid: r.aid ? String(r.aid) : void 0 }),
      url: r.url,
      duration: Math.max(3e3, d)
    };
    return window.showWindowsToast(x);
  }, window.showFetchToast = (o, n, a = "", r = "assets/logo.png", d = 3200) => window.showWindowsToast({
    appName: o,
    title: n,
    subtitle: a,
    icon: r || "assets/logo.png",
    duration: d,
    showActions: !1,
    actionLabel: "",
    appType: "fetch"
  }), window.LogicWeaverKineticDrag = na, window.setLauncherBackground = (o) => Nn.setWallpaper(o), window.backgroundDbClear = (o) => Ns(o), window.openBackgroundHistory = () => ci.openDialog(), mi("biliMiniPlayer", Xs.machine), mi("neteaseAuth", st.authMachine), window.__TAB_MACHINES__ = Ya();
}
const Ne = ge({
  isOpen: !1,
  query: "",
  selectedIndex: 0
});
let To = null;
const es = {
  get state() {
    return Ne;
  },
  open() {
    Ne.isOpen || (Ne.isOpen = !0, Ne.query = "", Ne.selectedIndex = 0, To = We.pushModalCloser(() => (this.close(), !0)));
  },
  close() {
    Ne.isOpen && (Ne.isOpen = !1, Ne.query = "", Ne.selectedIndex = 0, To && (To(), To = null));
  },
  toggle() {
    Ne.isOpen ? this.close() : this.open();
  },
  setQuery(e) {
    Ne.query = e, Ne.selectedIndex = 0;
  },
  selectNext(e) {
    e <= 0 || (Ne.selectedIndex = (Ne.selectedIndex + 1) % e);
  },
  selectPrev(e) {
    e <= 0 || (Ne.selectedIndex = (Ne.selectedIndex - 1 + e) % e);
  },
  async executeCommand(e) {
    this.close();
    try {
      await zn.execute(e.id, void 0, "command-palette");
    } catch (t) {
      console.warn(`[CommandPalette] Failed to execute ${e.id}:`, t);
    }
  }
};
typeof window < "u" && window.addEventListener("keydown", (e) => {
  if (Wn.active || e.defaultPrevented || e.isComposing || e.repeat) return;
  const t = (e.key || "").toLowerCase(), o = (e.ctrlKey || e.metaKey) && t === "k", n = e.altKey && (e.code === "Space" || t === " ");
  (o || n) && (e.preventDefault(), e.stopPropagation(), es.toggle());
}, !0);
function rr(e) {
  e.register({
    id: "palette.toggle",
    title: "打开全局命令中心 (Spotlight)",
    category: "界面",
    keywords: ["命令", "palette", "spotlight", "raycast", "搜索", "cmd"],
    concurrency: "drop",
    run: () => es.toggle()
  }), e.register({
    id: "intro.skip",
    title: "跳过开屏动画",
    category: "界面",
    keywords: ["开屏", "启动", "skip"],
    concurrency: "drop",
    enabled: () => yt.enabled && !yt.finished,
    run: () => yt.skip("COMMAND SKIP")
  }), e.register({
    id: "notifications.clear",
    title: "关闭当前 Toast",
    category: "通知",
    keywords: ["toast", "关闭"],
    description: "只关闭浮动提示，不删除通知中心历史",
    concurrency: "drop",
    enabled: () => fe.size > 0,
    run: () => fe.clear()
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
      import("./github.service-Ge3etkjb.js").then((t) => t.p).then(({ gitHubService: t }) => t.refreshRepositories());
    }
  }), e.register({
    id: "todoist.open",
    title: "打开 Todoist",
    category: "Todoist",
    keywords: ["任务", "待办", "todo"],
    concurrency: "drop",
    enabled: () => !!document.getElementById("vue-spa-root"),
    run: () => Ao.open()
  }), e.register({
    id: "todoist.refresh",
    title: "刷新 Todoist",
    category: "Todoist",
    keywords: ["任务", "同步", "待办"],
    concurrency: "drop",
    enabled: () => !!document.getElementById("vue-spa-root"),
    run: () => Ao.refresh()
  }), e.register({
    id: "todoist.quick-add",
    title: "快速添加 Todoist 任务",
    category: "Todoist",
    keywords: ["新建", "任务", "quick add"],
    concurrency: "drop",
    enabled: () => !!document.getElementById("vue-spa-root"),
    run: () => {
      Ao.open(), window.setTimeout(() => {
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
const wi = [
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
function $o(e) {
  return e === 0 ? { emoji: "☀️", label: h("weather.condition.clear") } : e <= 2 ? { emoji: "🌤️", label: h("weather.condition.mainlyClear") } : e === 3 ? { emoji: "☁️", label: h("weather.condition.cloudy") } : e === 45 || e === 48 ? { emoji: "🌫️", label: h("weather.condition.fog") } : e >= 51 && e <= 57 ? { emoji: "🌦️", label: h("weather.condition.drizzle") } : e >= 61 && e <= 67 ? { emoji: "🌧️", label: h("weather.condition.rain") } : e >= 71 && e <= 77 ? { emoji: "🌨️", label: h("weather.condition.snow") } : e >= 80 && e <= 82 ? { emoji: "🌧️", label: h("weather.condition.rainShower") } : e >= 85 && e <= 86 ? { emoji: "🌨️", label: h("weather.condition.snowShower") } : e >= 95 ? { emoji: "⛈️", label: h("weather.condition.thunderstorm") } : { emoji: "🌡️", label: h("weather.condition.unknown") };
}
class Wt {
  constructor() {
    this.currentCity = "武汉", this.isRefreshing = !1, this.activeRequestId = 0, this.lastRawForecastData = null, this.initStorage();
  }
  static getInstance() {
    return Wt.instance || (Wt.instance = new Wt()), Wt.instance;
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
    const a = $o(n.current?.weather_code ?? 0), r = Math.round(n.current?.temperature_2m ?? 0), d = n.hourly?.time || [], m = Date.now();
    let l = d.findIndex((k) => new Date(k).getTime() >= m);
    l < 0 && (l = 0);
    const w = [];
    for (let k = l; k < Math.min(l + 12, d.length); k++) {
      const A = k === l ? h("weather.now") : h("weather.hourSuffix", { hour: new Date(d[k]).getHours() }), C = $o(n.hourly.weather_code[k]), _ = Math.round(n.hourly.temperature_2m[k]);
      w.push({ time: A, emoji: C.emoji, temp: _ });
    }
    let T = h("weather.noRain12h");
    for (let k = l; k < Math.min(l + 12, d.length); k++) {
      const A = n.hourly.weather_code[k], C = n.hourly.precipitation_probability?.[k] || 0;
      if (A >= 51 || C >= 60) {
        const _ = new Date(d[k]).getHours(), b = A >= 71 && A <= 77 || A === 85 || A === 86 ? h("weather.snow") : h("weather.rain"), F = C ? ` (${C}%)` : "";
        T = h("weather.expectPrecip", { time: `${_}:00`, type: b, prob: F });
        break;
      }
    }
    const x = [h("weather.today"), h("weather.tomorrow"), h("weather.afterTomorrow")], c = [], y = n.daily?.time?.length || 0;
    for (let k = 1; k < Math.min(3, y); k++) {
      const A = x[k] || h("weather.plusDays", { count: k }), C = $o(n.daily.weather_code[k]), _ = `${Math.round(n.daily.temperature_2m_max[k])}°/${Math.round(n.daily.temperature_2m_min[k])}°`;
      c.push({ label: A, emoji: C.emoji, tempRange: _ });
    }
    const v = Math.round(n.daily?.temperature_2m_max?.[0] ?? r), M = Math.round(n.daily?.temperature_2m_min?.[0] ?? r), p = h("weather.tempRange", { cond: a.label, max: v, min: M }), $ = {
      cityName: o.name || t,
      currentEmoji: a.emoji,
      currentTemp: r,
      subText: p,
      rainText: T,
      hours: w,
      days: c
    };
    if (je.ready($, t), n.daily?.time) {
      const k = [
        h("weather.weekday.sun"),
        h("weather.weekday.mon"),
        h("weather.weekday.tue"),
        h("weather.weekday.wed"),
        h("weather.weekday.thu"),
        h("weather.weekday.fri"),
        h("weather.weekday.sat")
      ], A = [];
      for (let C = 0; C < n.daily.time.length; C++) {
        const _ = new Date(n.daily.time[C]), L = C === 0 ? h("weather.today") : C === 1 ? h("weather.tomorrow") : C === 2 ? h("weather.afterTomorrow") : k[_.getDay()], b = $o(n.daily.weather_code[C]);
        A.push({
          date: `${_.getMonth() + 1}/${_.getDate()}`,
          dayName: L,
          emoji: b.emoji,
          condition: b.label,
          highTemp: Math.round(n.daily.temperature_2m_max[C]),
          lowTemp: Math.round(n.daily.temperature_2m_min[C]),
          rainProb: n.daily.precipitation_probability_max?.[C] || 0
        });
      }
      je.setForecastDays(A);
    }
    const P = {
      humidity: n.current?.relative_humidity_2m ? `${n.current.relative_humidity_2m}%` : "60%",
      wind: n.current?.wind_speed_10m ? `${Math.round(n.current.wind_speed_10m)} km/h` : h("weather.detail.windLight"),
      uvIndex: h("weather.detail.uvNormal"),
      airQuality: h("weather.detail.airGood")
    };
    je.setDetailInfo(P);
  }
  filterCities(t, o = 8) {
    const n = t.trim().toLowerCase();
    if (!n) return wi.slice(0, o);
    const a = [];
    for (const r of wi) {
      const d = r.name.toLowerCase(), m = r.pinyin.toLowerCase(), l = r.admin.toLowerCase();
      if ((d.startsWith(n) || m.startsWith(n) || d.includes(n) || m.includes(n) || l.includes(n)) && a.push(r), a.length >= o) break;
    }
    return a;
  }
  async loadWeather(t) {
    const o = (t || this.currentCity || "").trim();
    if (!o) {
      je.unconfigured();
      return;
    }
    if (this.isRefreshing) return;
    this.isRefreshing = !0;
    const n = ++this.activeRequestId;
    je.loading(o);
    try {
      const a = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(o)}&count=1&language=zh&format=json`, r = await fetch(a);
      if (n !== this.activeRequestId || j.state === "unconfigured") {
        this.isRefreshing = !1;
        return;
      }
      const m = (await r.json()).results?.[0];
      if (!m) {
        n === this.activeRequestId && j.state !== "unconfigured" && je.notFound(o), this.isRefreshing = !1;
        return;
      }
      const l = `https://api.open-meteo.com/v1/forecast?latitude=${m.latitude}&longitude=${m.longitude}&current=temperature_2m,weather_code,relative_humidity_2m,wind_speed_10m&hourly=temperature_2m,weather_code,precipitation_probability&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max&forecast_days=7&timezone=auto`, w = await fetch(l);
      if (n !== this.activeRequestId || j.state === "unconfigured") {
        this.isRefreshing = !1;
        return;
      }
      const T = await w.json();
      this.lastRawForecastData = { city: o, loc: m, d: T }, n === this.activeRequestId && j.state !== "unconfigured" && this.applyForecastPayload(o, m, T);
    } catch (a) {
      n === this.activeRequestId && j.state !== "unconfigured" && je.error(a?.message || "天气加载失败，右键此处可重新选择地点。", o);
    } finally {
      n === this.activeRequestId && (this.isRefreshing = !1);
    }
  }
}
const Qt = Wt.getInstance(), lr = {
  key: 0,
  class: "notice weather-compact-notice"
}, cr = {
  key: 1,
  class: "muted small weather-compact-notice"
}, dr = {
  key: 2,
  class: "notice weather-compact-notice"
}, ur = {
  key: 3,
  class: "notice weather-compact-notice"
}, mr = { class: "weather-hero-summary" }, pr = { class: "weather-hero-top" }, hr = { class: "weather-hero-icon" }, fr = { class: "weather-hero-main" }, gr = { class: "weather-hero-temp-row" }, vr = { class: "weather-hero-temp" }, yr = { class: "weather-hero-city" }, wr = { class: "weather-hero-sub" }, br = { class: "weather-hero-rain" }, kr = ["aria-hidden"], _r = { class: "weather-chart-box" }, xr = ["viewBox"], Cr = ["x1", "y1", "x2", "y2"], Sr = ["x", "y"], Tr = ["x1", "x2", "y2"], $r = ["points"], Mr = ["x", "y"], Ir = ["href", "x", "y"], Lr = ["x", "y"], Er = { class: "weather-forecast-shell" }, Ar = { class: "weather-forecast-head" }, Br = { class: "weather-forecast-section-label" }, Pr = { class: "weather-forecast-actions" }, Or = ["title"], Dr = {
  key: 0,
  class: "weather-inline-location"
}, Rr = { class: "weather-input-wrapper" }, Fr = { class: "weather-input-icon" }, Nr = ["placeholder"], Wr = {
  type: "submit",
  class: "weather-location-submit"
}, Hr = {
  key: 0,
  class: "weather-suggestions-wrap"
}, zr = {
  key: 0,
  class: "weather-suggestions-list"
}, jr = ["onClick"], Kr = { class: "weather-suggestion-name" }, Vr = { class: "weather-suggestion-sub" }, Gr = {
  key: 1,
  class: "weather-suggestion-empty"
}, Ur = { key: 1 }, qr = { class: "weather-section-subtitle" }, Yr = { class: "weather-quick-chips-grid" }, Xr = ["onClick"], Jr = {
  key: 1,
  class: "weather-metrics-grid"
}, Zr = { class: "weather-metric-item" }, Qr = { class: "metric-label" }, el = {
  class: "metric-val",
  id: "weather-forecast-humidity"
}, tl = { class: "weather-metric-item" }, ol = { class: "metric-label" }, nl = {
  class: "metric-val",
  id: "weather-forecast-wind"
}, il = { class: "weather-metric-item" }, sl = { class: "metric-label" }, al = {
  class: "metric-val",
  id: "weather-forecast-uv"
}, rl = { class: "weather-metric-item" }, ll = { class: "metric-label" }, cl = {
  class: "metric-val",
  id: "weather-forecast-aqi"
}, dl = {
  class: "weather-forecast-list",
  id: "weather-forecast-days-list"
}, ul = { class: "day-date-col" }, ml = { class: "day-name" }, pl = { class: "day-date small muted" }, hl = { class: "day-weather-col" }, fl = { class: "day-emoji" }, gl = { class: "day-cond" }, vl = { class: "day-rain-col" }, yl = {
  key: 0,
  class: "rain-tag"
}, wl = {
  key: 1,
  class: "rain-tag empty"
}, bl = { class: "day-temp-bar-col" }, kl = { class: "low-temp" }, _l = { class: "temp-track" }, xl = { class: "high-temp" }, Cl = /* @__PURE__ */ he({
  __name: "WeatherWidget",
  setup(e) {
    aa();
    const t = H(!1), o = H(null), n = H(null), a = H(void 0), r = H(void 0), {
      onEnter: d,
      onLeave: m,
      dispose: l
    } = ra((b) => {
      t.value = b;
    }, 140), w = z(
      () => wt({
        active: t.value || j.forecastModalOpen,
        dense: j.forecastModalOpen,
        radius: 18
      })
    ), T = z(() => ({
      ...w.value.style,
      fontFamily: G.side.fontFamily,
      ...G.side.isCustomColor ? { color: G.side.colorHex } : {}
    }));
    ct(() => {
      l();
    });
    const x = z(() => {
      const b = j.data?.hours || [];
      if (!b.length) return null;
      const F = b.map((Ae) => Number(Ae.temp) || 0), S = Math.min(...F), N = Math.max(...F), R = Math.max(2, N - S), B = b.length, Q = 26, ce = 14, re = 20, de = 22, _e = B > 1 ? Math.max(24, Math.min(30, 270 / (B - 1))) : 32, Ee = Math.max(200, Math.round(Q + ce + Math.max(0, B - 1) * _e)), Se = 112, ne = Se - re - de, Fe = Se - de, ye = b.map((Ae, bt) => {
        const Ct = Number(Ae.temp) || 0, Uo = (Ct - S) / R, Ut = Q + bt * _e, qo = re + (1 - Uo) * ne;
        return {
          x: Math.round(Ut * 10) / 10,
          y: Math.round(qo * 10) / 10,
          temp: Ct,
          time: Ae.time,
          icon: sn(Ae.emoji, "sun") || "sun"
        };
      }), He = ye.map((Ae) => `${Ae.x},${Ae.y}`).join(" "), me = ye[0], $e = ye[ye.length - 1], xt = ye.length > 1 ? `M ${me.x} ${Fe} L ${ye.map((Ae) => `${Ae.x} ${Ae.y}`).join(" L ")} L ${$e.x} ${Fe} Z` : "", Ve = Math.round((S + N) / 2), Bt = [
        { temp: N, y: re },
        { temp: Ve, y: re + ne / 2 },
        { temp: S, y: Fe }
      ];
      return {
        width: Ee,
        height: Se,
        padLeft: Q,
        padRight: ce,
        baseLineY: Fe,
        minTemp: S,
        maxTemp: N,
        count: B,
        nodes: ye,
        polyline: He,
        areaPath: xt,
        yTicks: Bt
      };
    }), c = H(!1), y = H(""), v = H(null), M = ["深圳", "武汉", "北京", "上海", "广州", "成都", "杭州", "南京", "西安", "重庆", "苏州", "天津"], p = z(() => {
      const b = y.value.trim();
      return b ? Qt.filterCities(b, 6) : [];
    });
    function $() {
      c.value = !c.value, y.value = "", c.value && lt(() => {
        v.value?.focus();
      });
    }
    async function P(b) {
      const F = b.trim();
      F && (c.value = !1, y.value = "", await Qt.changeCity(F));
    }
    function k() {
      const b = y.value.trim();
      b && P(b);
    }
    Ge(() => {
      je.setRefreshAction(() => {
        Qt.loadWeather();
      }), je.setChangeLocationAction(() => {
        je.openForecastModal(), c.value = !0, lt(() => {
          v.value?.focus();
        });
      }), Qt.loadWeather(), Ke(tt, () => {
        Qt.reformatCurrentWeather();
      }), window.addEventListener("keydown", A);
    }), ct(() => {
      window.removeEventListener("keydown", A);
    });
    function A(b) {
      b.key === "Escape" && j.forecastModalOpen && L();
    }
    function C(b) {
      if (b) {
        const F = n.value?.offsetHeight || o.value?.offsetHeight, S = n.value?.offsetWidth;
        a.value = F ? `${F}px` : void 0, r.value = S ? `${S}px` : void 0;
      } else
        a.value = void 0, r.value = void 0;
    }
    Ke(
      () => j.forecastModalOpen,
      (b) => {
        C(b);
      }
    );
    function _(b) {
      b.target?.closest("a, button, input, .weather-forecast-inline") || (c.value = !1, j.forecastModalOpen ? je.closeForecastModal() : (C(!0), je.openForecastModal()));
    }
    function L() {
      c.value = !1, je.closeForecastModal();
    }
    return (b, F) => (u(), f("div", {
      ref_key: "containerRef",
      ref: o,
      class: "weather-widget-container weather-hero-merged",
      style: X(a.value ? { height: a.value } : void 0),
      onClick: _,
      onMouseenter: F[4] || (F[4] = //@ts-ignore
      (...S) => s(d) && s(d)(...S)),
      onMouseleave: F[5] || (F[5] = //@ts-ignore
      (...S) => s(m) && s(m)(...S))
    }, [
      s(j).state === "unconfigured" ? (u(), f("p", lr, g(s(h)("weather.noCitySet")), 1)) : s(j).state === "loading" ? (u(), f("p", cr, g(s(h)("common.loading")), 1)) : s(j).state === "not_found" ? (u(), f("p", dr, g(s(h)("weather.cityNotFound", { city: s(j).city })), 1)) : s(j).state === "error" ? (u(), f("p", ur, g(s(j).errorMessage || s(h)("weather.loadFailed")), 1)) : s(j).state === "ready" && s(j).data ? (u(), f("div", {
        key: 4,
        class: K(["weather-hero-card", [
          ...w.value.class,
          {
            "is-expanded": t.value || s(j).forecastModalOpen,
            "is-forecast-open": s(j).forecastModalOpen
          }
        ]]),
        style: X([T.value, r.value ? { width: r.value } : void 0])
      }, [
        i("div", {
          ref_key: "topRowRef",
          ref: n,
          class: "weather-hero-top-row"
        }, [
          i("div", mr, [
            i("div", pr, [
              i("span", hr, [
                W(ue, {
                  name: s(sn)(s(j).data.currentEmoji, "sun"),
                  size: 30
                }, null, 8, ["name"])
              ]),
              i("div", fr, [
                i("div", gr, [
                  i("span", vr, g(s(j).data.currentTemp) + "°", 1),
                  i("span", yr, g(s(j).data.cityName), 1)
                ]),
                i("p", wr, g(s(j).data.subText), 1)
              ])
            ]),
            i("p", br, [
              W(ue, {
                name: "umbrella",
                size: 13
              }),
              i("span", null, g(s(j).data.rainText), 1)
            ])
          ]),
          x.value ? (u(), f("div", {
            key: 0,
            class: "weather-hourly-expand",
            "aria-hidden": !t.value && !s(j).forecastModalOpen
          }, [
            i("div", _r, [
              (u(), f("svg", {
                class: "weather-chart-svg",
                viewBox: `0 0 ${x.value.width} ${x.value.height}`,
                style: X({ maxWidth: `${x.value.width}px` })
              }, [
                (u(!0), f(oe, null, we(x.value.yTicks, (S) => (u(), f("g", {
                  key: S.temp
                }, [
                  i("line", {
                    class: "wx-grid-line",
                    x1: x.value.padLeft,
                    y1: S.y,
                    x2: x.value.width - x.value.padRight,
                    y2: S.y
                  }, null, 8, Cr),
                  i("text", {
                    class: "wx-axis-y-text",
                    x: x.value.padLeft - 4,
                    y: S.y + 3,
                    "text-anchor": "end"
                  }, g(S.temp) + "° ", 9, Sr)
                ]))), 128)),
                i("line", {
                  class: "wx-axis-line",
                  x1: x.value.padLeft,
                  y1: 12,
                  x2: x.value.padLeft,
                  y2: x.value.baseLineY
                }, null, 8, Tr),
                i("polyline", {
                  class: "wx-temp-line",
                  points: x.value.polyline,
                  fill: "none"
                }, null, 8, $r),
                (u(!0), f(oe, null, we(x.value.nodes, (S, N) => (u(), f("g", {
                  key: N,
                  class: "wx-chart-node"
                }, [
                  i("text", {
                    class: "wx-node-temp",
                    x: S.x,
                    y: S.y - 9,
                    "text-anchor": "middle"
                  }, g(S.temp) + "° ", 9, Mr),
                  i("use", {
                    href: `#lw-icon-${S.icon}`,
                    x: S.x - 7,
                    y: S.y - 7,
                    width: "14",
                    height: "14"
                  }, null, 8, Ir),
                  i("text", {
                    class: "wx-axis-x-text",
                    x: S.x,
                    y: x.value.baseLineY + 15,
                    "text-anchor": "middle"
                  }, g(S.time), 9, Lr)
                ]))), 128))
              ], 12, xr))
            ])
          ], 8, kr)) : D("", !0)
        ], 512),
        s(j).forecastModalOpen ? (u(), f("div", {
          key: 0,
          id: "weather-forecast-dialog",
          class: "weather-forecast-inline",
          onClick: F[3] || (F[3] = Z(() => {
          }, ["stop"]))
        }, [
          i("div", Er, [
            i("header", Ar, [
              i("span", Br, g(s(h)("weather.forecastTitle")), 1),
              i("div", Pr, [
                i("button", {
                  type: "button",
                  class: K(["weather-forecast-btn", { active: c.value }]),
                  onClick: $
                }, [
                  W(ue, {
                    name: "map-pin",
                    size: 14
                  }),
                  i("span", null, g(s(h)("weather.menu.changeLocation")), 1)
                ], 2),
                i("button", {
                  id: "weather-forecast-close-btn",
                  type: "button",
                  class: "weather-forecast-close",
                  title: s(h)("common.close"),
                  onClick: L
                }, " ✕ ", 8, Or)
              ])
            ]),
            c.value ? (u(), f("div", Dr, [
              i("form", {
                class: "weather-location-form",
                onSubmit: Z(k, ["prevent"])
              }, [
                i("div", Rr, [
                  i("span", Fr, [
                    W(ue, {
                      name: "search",
                      size: 14
                    })
                  ]),
                  co(i("input", {
                    ref_key: "inputRef",
                    ref: v,
                    class: "weather-location-input",
                    placeholder: s(h)("weather.menu.inputPlaceholder"),
                    "onUpdate:modelValue": F[0] || (F[0] = (S) => y.value = S),
                    onKeydown: F[1] || (F[1] = (S) => s(Pi)(S, k)),
                    autocomplete: "off"
                  }, null, 40, Nr), [
                    [Vo, y.value]
                  ]),
                  y.value ? (u(), f("button", {
                    key: 0,
                    type: "button",
                    class: "weather-input-clear",
                    onClick: F[2] || (F[2] = (S) => {
                      y.value = "", v.value?.focus();
                    })
                  }, "✕")) : D("", !0)
                ]),
                i("button", Wr, g(s(h)("common.confirm")), 1)
              ], 32),
              y.value.trim() ? (u(), f("div", Hr, [
                p.value.length ? (u(), f("div", zr, [
                  (u(!0), f(oe, null, we(p.value, (S) => (u(), f("button", {
                    key: S.name + S.admin,
                    type: "button",
                    class: "weather-suggestion-item",
                    onClick: (N) => P(S.name)
                  }, [
                    i("span", Kr, g(S.name), 1),
                    i("span", Vr, g(S.admin), 1)
                  ], 8, jr))), 128))
                ])) : (u(), f("div", Gr, g(s(h)("weather.menu.emptySuggestion")), 1))
              ])) : (u(), f("div", Ur, [
                i("div", qr, g(s(h)("weather.menu.commonCities")), 1),
                i("div", Yr, [
                  (u(), f(oe, null, we(M, (S) => i("button", {
                    key: S,
                    type: "button",
                    class: K(["weather-quick-chip", { active: s(j).city === S }]),
                    onClick: (N) => P(S)
                  }, g(S), 11, Xr)), 64))
                ])
              ]))
            ])) : D("", !0),
            s(j).detailInfo ? (u(), f("div", Jr, [
              i("div", Zr, [
                i("span", Qr, g(s(h)("weather.metric.humidity")), 1),
                i("span", el, g(s(j).detailInfo.humidity || "50%"), 1)
              ]),
              i("div", tl, [
                i("span", ol, g(s(h)("weather.metric.wind")), 1),
                i("span", nl, g(s(j).detailInfo.wind || (s(tt) === "en" ? "Breeze" : "微风")), 1)
              ]),
              i("div", il, [
                i("span", sl, g(s(h)("weather.metric.uv")), 1),
                i("span", al, g(s(j).detailInfo.uvIndex || (s(tt) === "en" ? "Moderate" : "中等")), 1)
              ]),
              i("div", rl, [
                i("span", ll, g(s(h)("weather.metric.aqi")), 1),
                i("span", cl, g(s(j).detailInfo.airQuality || (s(tt) === "en" ? "Good" : "良")), 1)
              ])
            ])) : D("", !0),
            i("div", dl, [
              (u(!0), f(oe, null, we(s(j).forecastDays, (S, N) => (u(), f("div", {
                key: N,
                class: "weather-forecast-day-row forecast-day-item"
              }, [
                i("div", ul, [
                  i("span", ml, g(S.dayName), 1),
                  i("span", pl, g(S.date), 1)
                ]),
                i("div", hl, [
                  i("span", fl, [
                    W(ue, {
                      name: s(sn)(S.emoji, "sun"),
                      size: 18
                    }, null, 8, ["name"])
                  ]),
                  i("span", gl, g(S.condition), 1)
                ]),
                i("div", vl, [
                  S.rainProb > 0 ? (u(), f("span", yl, [
                    W(ue, {
                      name: "umbrella",
                      size: 12
                    }),
                    Ye(" " + g(S.rainProb) + "%", 1)
                  ])) : (u(), f("span", wl, g(s(h)("weather.metric.noRain")), 1))
                ]),
                i("div", bl, [
                  i("span", kl, g(S.lowTemp) + "°", 1),
                  i("div", _l, [
                    i("div", {
                      class: "temp-range-fill",
                      style: X({
                        left: `${Math.max(0, Math.min(100, (S.lowTemp + 10) * 2))}%`,
                        width: `${Math.max(20, Math.min(80, (S.highTemp - S.lowTemp) * 6))}%`
                      })
                    }, null, 4)
                  ]),
                  i("span", xl, g(S.highTemp) + "°", 1)
                ])
              ]))), 128))
            ])
          ])
        ])) : D("", !0)
      ], 6)) : D("", !0)
    ], 36));
  }
}), ts = /* @__PURE__ */ Re(Cl, [["__scopeId", "data-v-64160077"]]), Pn = "heroCustomMottoV1";
function Sl() {
  try {
    if (typeof localStorage < "u") {
      const e = localStorage.getItem(Pn);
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
const Ot = Sl(), V = ge({
  loaded: !1,
  customText: Ot.customText,
  history: Ot.history,
  currentIndex: Ot.customText && Ot.history.length ? Ot.history.findIndex((e) => e.text === Ot.customText) : -1,
  menuOpen: !1,
  menuPos: { x: 0, y: 0 }
});
function Tl(e) {
  return new Promise((t) => {
    typeof chrome < "u" && chrome?.storage?.local?.get ? chrome.storage.local.get([e], (o) => t(o?.[e])) : t(null);
  });
}
function $l(e, t) {
  try {
    typeof localStorage < "u" && localStorage.setItem(e, JSON.stringify(t));
  } catch {
  }
  return new Promise((o) => {
    typeof chrome < "u" && chrome?.storage?.local?.set ? chrome.storage.local.set({ [e]: t }, () => o()) : o();
  });
}
function Ml(e) {
  const t = (a) => String(a).padStart(2, "0"), o = `${e.getFullYear()}-${t(e.getMonth() + 1)}-${t(e.getDate())}`, n = `${t(e.getHours())}:${t(e.getMinutes())}`;
  return { date: o, time: n };
}
const Qe = {
  async init() {
    try {
      const e = await Tl(Pn);
      if (e && typeof e == "object") {
        const t = Array.isArray(e.history) ? e.history : [];
        t.length >= V.history.length && (V.history = t, e.customText !== void 0 && (V.customText = e.customText));
      }
    } catch (e) {
      console.warn("[HeroMotto] Sync chrome.storage failed:", e);
    } finally {
      V.loaded = !0, V.customText && V.history.length && (V.currentIndex = V.history.findIndex(
        (e) => e.text === V.customText
      ));
    }
  },
  async persist() {
    const e = {
      customText: V.customText,
      history: V.history
    };
    await $l(Pn, e);
  },
  setCustomMotto(e) {
    const t = e.trim();
    if (!t) {
      this.resetToSystem();
      return;
    }
    const { date: o, time: n } = Ml(/* @__PURE__ */ new Date());
    V.customText = t;
    const a = V.history.findIndex((r) => r.text === t);
    if (a !== -1) {
      const r = V.history.splice(a, 1)[0];
      r.date = o, r.time = n, V.history.unshift(r);
    } else
      V.history.unshift({
        id: `motto_${Date.now()}`,
        date: o,
        time: n,
        text: t,
        createdAt: Date.now()
      });
    V.history.length > 50 && (V.history = V.history.slice(0, 50)), V.currentIndex = 0, this.persist();
  },
  selectHistory(e) {
    V.customText = e.text, V.currentIndex = V.history.findIndex((t) => t.id === e.id), this.closeMenu(), this.persist();
  },
  resetToSystem() {
    V.customText = null, V.currentIndex = -1, this.closeMenu(), this.persist();
  },
  deleteEntry(e) {
    const t = V.history.findIndex((o) => o.id === e);
    t !== -1 && (V.history.splice(t, 1), V.currentIndex === t && (V.history.length > 0 ? this.selectHistory(V.history[0]) : this.resetToSystem()), this.persist());
  },
  clearHistory() {
    V.history = [], this.resetToSystem();
  },
  stepHistory(e) {
    if (!V.history.length) return;
    let t = V.currentIndex + e;
    if (t < 0) {
      this.resetToSystem();
      return;
    }
    t >= V.history.length && (t = 0), this.selectHistory(V.history[t]);
  },
  openMenu(e, t) {
    V.menuPos = { x: e, y: t }, V.menuOpen = !0;
  },
  closeMenu() {
    V.menuOpen = !1;
  }
}, Il = ["placeholder"], Ll = { class: "motto-content" }, El = ["title"], Al = /* @__PURE__ */ he({
  __name: "HeroMotto",
  setup(e) {
    const t = H(!1), o = H(""), n = H(null), a = {
      夜深了: "clock.greeting.lateNight",
      早上好: "clock.greeting.morning",
      上午好: "clock.greeting.forenoon",
      中午好: "clock.greeting.noon",
      下午好: "clock.greeting.afternoon",
      晚上好: "clock.greeting.evening",
      你好: "clock.greeting.hello"
    };
    function r(y) {
      const v = a[y];
      return v ? h(v) : y;
    }
    const d = z(() => V.customText ? r(V.customText) : G.greetingText);
    function m() {
      Qe.closeMenu(), o.value = V.customText || G.greetingText, t.value = !0, lt(() => {
        n.value?.focus(), n.value?.select();
      });
    }
    function l() {
      if (!t.value) return;
      t.value = !1;
      const y = o.value.trim();
      Qe.setCustomMotto(y), y && fe.fetch(h("motto.appName"), h("motto.updated", { text: y }));
    }
    function w() {
      t.value = !1;
    }
    function T(y) {
      Rn(y) || (y.key === "Enter" ? (y.preventDefault(), l()) : y.key === "Escape" && (y.preventDefault(), w()));
    }
    function x(y) {
      t.value || (y.preventDefault(), y.stopPropagation(), Qe.stepHistory(y.deltaY > 0 ? 1 : -1));
    }
    function c(y) {
      if (y.preventDefault(), y.stopPropagation(), pe.state.isOpen) {
        pe.close();
        return;
      }
      pe.open({ clientX: y.clientX, clientY: y.clientY });
    }
    return Ge(() => {
      Qe.init();
    }), (y, v) => (u(), f("div", {
      class: "hero-motto-wrapper",
      onWheel: x,
      onContextmenu: c
    }, [
      t.value ? co((u(), f("input", {
        key: 0,
        ref_key: "mottoInputRef",
        ref: n,
        "onUpdate:modelValue": v[0] || (v[0] = (M) => o.value = M),
        class: "hero-motto-input",
        type: "text",
        placeholder: s(h)("motto.placeholder"),
        maxlength: "60",
        onBlur: l,
        onKeydown: T
      }, null, 40, Il)), [
        [Vo, o.value]
      ]) : (u(), f("p", {
        key: 1,
        id: "greeting",
        class: "hero-motto-text",
        style: X({
          fontFamily: s(G).fontFamily,
          ...s(G).isCustomColor ? {
            color: s(G).greetColor,
            textShadow: s(G).greetColor === "#0f172a" ? "none" : "0 1px 8px rgba(0, 0, 0, 0.35)"
          } : {}
        }),
        onClick: m
      }, [
        i("span", Ll, g(d.value), 1),
        s(V).history.length > 1 ? (u(), f("span", {
          key: 0,
          class: "motto-scroll-hint",
          title: s(h)("motto.scrollHint")
        }, "⇕", 8, El)) : D("", !0)
      ], 4))
    ], 32));
  }
}), Bl = /* @__PURE__ */ Re(Al, [["__scopeId", "data-v-e6acc0ea"]]), Pl = { class: "clock-menu-head" }, Ol = { class: "clock-menu-title" }, Dl = ["title"], Rl = { class: "clock-settings-grid" }, Fl = { class: "clock-settings-col" }, Nl = { class: "clock-settings-group-title" }, Wl = { class: "clock-menu-section-title" }, Hl = { class: "clock-select-box" }, zl = ["data-font", "onClick"], jl = { class: "clock-menu-font-preview" }, Kl = { class: "clock-menu-section-title" }, Vl = { class: "clock-menu-color-row" }, Gl = ["data-color", "title", "onClick"], Ul = { class: "clock-menu-section-title" }, ql = { class: "clock-select-box" }, Yl = { class: "clock-select-label" }, Xl = { class: "clock-select-meta" }, Jl = ["data-tz", "onClick"], Zl = { class: "clock-menu-tz-offset" }, Ql = { class: "clock-settings-group-title" }, ec = { class: "clock-menu-section-title" }, tc = { class: "clock-select-box" }, oc = ["onClick"], nc = ["data-font", "onClick"], ic = { class: "clock-menu-font-preview" }, sc = { class: "clock-menu-section-title" }, ac = ["onClick"], rc = { class: "clock-menu-color-row" }, lc = ["data-color", "title", "onClick"], cc = { class: "clock-settings-col" }, dc = { class: "clock-settings-group-title clock-motto-section-head" }, uc = ["placeholder"], mc = {
  type: "submit",
  class: "clock-motto-save-btn"
}, pc = {
  key: 0,
  class: "clock-motto-history"
}, hc = ["onClick"], fc = { class: "clock-motto-date" }, gc = ["title"], vc = ["title", "onClick"], yc = {
  key: 1,
  class: "clock-motto-empty"
}, wc = { class: "clock-motto-actions" }, bc = /* @__PURE__ */ he({
  __name: "ClockSettingsMenu",
  setup(e) {
    const t = wt({ active: !0, dense: !0, radius: 10 }), o = pe.state, n = H(null), a = H(""), r = H(null);
    function d(k) {
      return to.find((A) => A.id === k) || to[0];
    }
    const m = z(() => d(o.font)), l = z(
      () => hn.find((k) => k.id === o.timezone) || hn[0]
    ), w = z(() => [
      {
        id: "side",
        title: h("clock.moduleSide"),
        fontId: o.sideFont,
        colorId: o.sideColor,
        font: d(o.sideFont)
      },
      {
        id: "bottom",
        title: h("clock.moduleBottom"),
        fontId: o.bottomFont,
        colorId: o.bottomColor,
        font: d(o.bottomFont)
      }
    ]);
    function T(k) {
      r.value = r.value === k ? null : k;
    }
    Ke(
      () => o.isOpen,
      (k) => {
        k ? (Qe.init(), a.value = V.customText || G.greetingText) : r.value = null;
      },
      { immediate: !0 }
    );
    function x() {
      const k = a.value.trim();
      Qe.setCustomMotto(k), k && fe.fetch(h("motto.appName"), h("motto.updated", { text: k }));
    }
    function c(k) {
      Rn(k) || k.key === "Enter" && (k.preventDefault(), x());
    }
    function y() {
      pe.close();
    }
    function v(k, A) {
      pe.setModuleFont(k, A), r.value = null;
    }
    function M(k, A) {
      pe.setModuleColor(k, A);
    }
    function p(k) {
      pe.setTimezone(k), r.value = null;
    }
    function $(k) {
      const A = k.target;
      r.value && !A?.closest(".clock-select-box") && (r.value = null), o.isOpen && n.value && !n.value.contains(A) && !A?.closest(".hero-clock-card") && pe.close();
    }
    function P(k) {
      if (k.key === "Escape" && o.isOpen) {
        if (r.value) {
          r.value = null;
          return;
        }
        pe.close();
      }
    }
    return Ge(() => {
      pe.setMounted(!0), document.addEventListener("pointerdown", $, !0), document.addEventListener("keydown", P, !0);
    }), ct(() => {
      pe.setMounted(!1), document.removeEventListener("pointerdown", $, !0), document.removeEventListener("keydown", P, !0);
    }), (k, A) => s(o).isOpen ? (u(), f("div", {
      key: 0,
      ref_key: "menuRef",
      ref: n,
      class: "clock-settings-inline",
      onClick: A[6] || (A[6] = Z(() => {
      }, ["stop"]))
    }, [
      i("div", Pl, [
        i("span", Ol, g(s(h)("clock.menuTitle")), 1),
        i("button", {
          class: "clock-menu-close",
          type: "button",
          title: s(h)("common.close"),
          onClick: y
        }, "✕", 8, Dl)
      ]),
      i("div", Rl, [
        i("div", Fl, [
          i("div", Nl, g(s(h)("clock.moduleClock")), 1),
          i("div", Wl, g(s(h)("clock.fontStyle")), 1),
          i("div", Hl, [
            i("button", {
              type: "button",
              class: K(["clock-select-trigger", { open: r.value === "clock-font" }]),
              onClick: A[0] || (A[0] = (C) => T("clock-font"))
            }, [
              i("span", {
                class: "clock-select-label",
                style: X({ fontFamily: m.value.font })
              }, g(m.value.label), 5),
              i("span", {
                class: "clock-select-meta",
                style: X({ fontFamily: m.value.font })
              }, g(m.value.sample), 5),
              A[7] || (A[7] = i("span", {
                class: "clock-select-arrow",
                "aria-hidden": "true"
              }, "▾", -1))
            ], 2),
            r.value === "clock-font" ? (u(), f("div", {
              key: 0,
              class: K(["clock-select-dropdown", s(t).class]),
              style: X(s(t).style)
            }, [
              (u(!0), f(oe, null, we(s(to), (C) => (u(), f("button", {
                key: C.id,
                type: "button",
                class: K(["clock-menu-font-btn", { active: s(o).font === C.id }]),
                "data-font": C.id,
                style: X({ fontFamily: C.font }),
                onClick: (_) => v("clock", C.id)
              }, [
                i("span", null, g(C.label), 1),
                i("span", jl, g(C.sample), 1)
              ], 14, zl))), 128))
            ], 6)) : D("", !0)
          ]),
          i("div", Kl, g(s(h)("clock.clockColor")), 1),
          i("button", {
            type: "button",
            class: K(["clock-menu-auto-color-btn", { active: s(o).color === "auto" }]),
            "data-color": "auto",
            onClick: A[1] || (A[1] = (C) => M("clock", "auto"))
          }, [
            A[8] || (A[8] = i("span", { class: "clock-menu-auto-swatch" }, null, -1)),
            i("span", null, g(s(h)("clock.followTheme")), 1)
          ], 2),
          i("div", Vl, [
            (u(!0), f(oe, null, we(s(En), (C) => (u(), f("button", {
              key: C.id,
              type: "button",
              class: K(["clock-menu-color-chip", { active: s(o).color === C.id }]),
              "data-color": C.id,
              title: C.label,
              style: X({ background: C.hex, borderColor: C.id === "white" ? "#cbd5e1" : void 0 }),
              onClick: (_) => M("clock", C.id)
            }, null, 14, Gl))), 128))
          ]),
          i("div", Ul, g(s(h)("clock.timezone")), 1),
          i("div", ql, [
            i("button", {
              type: "button",
              class: K(["clock-select-trigger", { open: r.value === "clock-tz" }]),
              onClick: A[2] || (A[2] = (C) => T("clock-tz"))
            }, [
              i("span", Yl, g(l.value.label), 1),
              i("span", Xl, g(l.value.offset), 1),
              A[9] || (A[9] = i("span", {
                class: "clock-select-arrow",
                "aria-hidden": "true"
              }, "▾", -1))
            ], 2),
            r.value === "clock-tz" ? (u(), f("div", {
              key: 0,
              class: K(["clock-select-dropdown", s(t).class]),
              style: X(s(t).style)
            }, [
              (u(!0), f(oe, null, we(s(hn), (C) => (u(), f("button", {
                key: C.id,
                type: "button",
                class: K(["clock-menu-tz-btn", { active: s(o).timezone === C.id }]),
                "data-tz": C.id,
                onClick: (_) => p(C.id)
              }, [
                i("span", null, g(C.label), 1),
                i("span", Zl, g(C.offset), 1)
              ], 10, Jl))), 128))
            ], 6)) : D("", !0)
          ])
        ]),
        (u(!0), f(oe, null, we(w.value, (C) => (u(), f("div", {
          key: C.id,
          class: "clock-settings-col"
        }, [
          i("div", Ql, g(C.title), 1),
          i("div", ec, g(s(h)("clock.fontStyle")), 1),
          i("div", tc, [
            i("button", {
              type: "button",
              class: K(["clock-select-trigger", { open: r.value === `${C.id}-font` }]),
              onClick: (_) => T(`${C.id}-font`)
            }, [
              i("span", {
                class: "clock-select-label",
                style: X({ fontFamily: C.font.font })
              }, g(C.font.label), 5),
              i("span", {
                class: "clock-select-meta",
                style: X({ fontFamily: C.font.font })
              }, g(C.font.sample), 5),
              A[10] || (A[10] = i("span", {
                class: "clock-select-arrow",
                "aria-hidden": "true"
              }, "▾", -1))
            ], 10, oc),
            r.value === `${C.id}-font` ? (u(), f("div", {
              key: 0,
              class: K(["clock-select-dropdown", s(t).class]),
              style: X(s(t).style)
            }, [
              (u(!0), f(oe, null, we(s(to), (_) => (u(), f("button", {
                key: _.id,
                type: "button",
                class: K(["clock-menu-font-btn", { active: C.fontId === _.id }]),
                "data-font": _.id,
                style: X({ fontFamily: _.font }),
                onClick: (L) => v(C.id, _.id)
              }, [
                i("span", null, g(_.label), 1),
                i("span", ic, g(_.sample), 1)
              ], 14, nc))), 128))
            ], 6)) : D("", !0)
          ]),
          i("div", sc, g(s(h)("clock.clockColor")), 1),
          i("button", {
            type: "button",
            class: K(["clock-menu-auto-color-btn", { active: C.colorId === "auto" }]),
            "data-color": "auto",
            onClick: (_) => M(C.id, "auto")
          }, [
            A[11] || (A[11] = i("span", { class: "clock-menu-auto-swatch" }, null, -1)),
            i("span", null, g(s(h)("clock.followTheme")), 1)
          ], 10, ac),
          i("div", rc, [
            (u(!0), f(oe, null, we(s(En), (_) => (u(), f("button", {
              key: _.id,
              type: "button",
              class: K(["clock-menu-color-chip", { active: C.colorId === _.id }]),
              "data-color": _.id,
              title: _.label,
              style: X({ background: _.hex, borderColor: _.id === "white" ? "#cbd5e1" : void 0 }),
              onClick: (L) => M(C.id, _.id)
            }, null, 14, lc))), 128))
          ])
        ]))), 128)),
        i("div", cc, [
          i("div", dc, [
            i("span", null, g(s(h)("motto.customTitle")), 1),
            i("small", null, g(s(h)("motto.recordsCount", { count: s(V).history.length })), 1)
          ]),
          i("form", {
            class: "clock-motto-form",
            onSubmit: Z(x, ["prevent"])
          }, [
            co(i("input", {
              "onUpdate:modelValue": A[3] || (A[3] = (C) => a.value = C),
              type: "text",
              class: "clock-motto-input",
              placeholder: s(h)("motto.placeholder"),
              maxlength: "60",
              onKeydown: c
            }, null, 40, uc), [
              [Vo, a.value]
            ]),
            i("button", mc, g(s(h)("common.save")), 1)
          ], 32),
          s(V).history.length ? (u(), f("div", pc, [
            (u(!0), f(oe, null, we(s(V).history, (C) => (u(), f("div", {
              key: C.id,
              class: K(["clock-motto-history-item", { active: s(V).customText === C.text }]),
              onClick: (_) => s(Qe).selectHistory(C)
            }, [
              i("span", fc, g(C.date), 1),
              i("span", {
                class: "clock-motto-text",
                title: C.text
              }, g(C.text), 9, gc),
              i("button", {
                type: "button",
                class: "clock-motto-del",
                title: s(h)("motto.deleteEntry"),
                onClick: Z((_) => s(Qe).deleteEntry(C.id), ["stop"])
              }, "×", 8, vc)
            ], 10, hc))), 128))
          ])) : (u(), f("div", yc, g(s(h)("motto.historyEmpty")), 1)),
          i("div", wc, [
            i("button", {
              type: "button",
              class: "clock-motto-action-btn",
              onClick: A[4] || (A[4] = //@ts-ignore
              (...C) => s(Qe).resetToSystem && s(Qe).resetToSystem(...C))
            }, g(s(h)("motto.resetGreeting")), 1),
            s(V).history.length ? (u(), f("button", {
              key: 0,
              type: "button",
              class: "clock-motto-action-btn danger",
              onClick: A[5] || (A[5] = //@ts-ignore
              (...C) => s(Qe).clearHistory && s(Qe).clearHistory(...C))
            }, g(s(h)("motto.clearAll")), 1)) : D("", !0)
          ])
        ])
      ])
    ], 512)) : D("", !0);
  }
}), os = /* @__PURE__ */ Re(bc, [["__scopeId", "data-v-e8581c29"]]), kc = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: os
}, Symbol.toStringTag, { value: "Module" })), _c = { class: "hero-clock-face" }, xc = { class: "clock-time-slot" }, Cc = { class: "clock-value" }, Sc = { class: "clock-secs-value" }, Tc = /* @__PURE__ */ he({
  __name: "HeroClock",
  setup(e) {
    const t = H(null), o = H(void 0), n = H(void 0), a = z(() => pe.state.isOpen), r = z(
      () => wt({
        hover: !0,
        active: a.value,
        dense: a.value,
        radius: 18
      })
    );
    function d(v) {
      if (v) {
        const M = t.value?.offsetWidth, p = t.value?.offsetHeight;
        o.value = M ? `${M}px` : void 0, n.value = p ? `${p}px` : void 0;
      } else
        o.value = void 0, n.value = void 0;
    }
    Ke(a, (v) => {
      d(v);
    });
    const m = [
      "clock.weekday.sun",
      "clock.weekday.mon",
      "clock.weekday.tue",
      "clock.weekday.wed",
      "clock.weekday.thu",
      "clock.weekday.fri",
      "clock.weekday.sat"
    ];
    function l(v) {
      return v < 5 ? h("clock.greeting.lateNight") : v < 9 ? h("clock.greeting.morning") : v < 12 ? h("clock.greeting.forenoon") : v < 14 ? h("clock.greeting.noon") : v < 18 ? h("clock.greeting.afternoon") : v < 23 ? h("clock.greeting.evening") : h("clock.greeting.lateNight");
    }
    function w() {
      const v = pe.state.timezone;
      if (!v || v === "local") return /* @__PURE__ */ new Date();
      try {
        const M = (/* @__PURE__ */ new Date()).toLocaleString("en-US", { timeZone: v });
        return new Date(M);
      } catch {
        return /* @__PURE__ */ new Date();
      }
    }
    function T() {
      const v = (R) => String(R).padStart(2, "0"), M = w(), p = M.getHours(), $ = M.getMinutes(), P = M.getSeconds(), k = M.getFullYear(), A = M.getMonth() + 1, C = M.getDate(), _ = M.getDay(), L = `${v(p)}:${v($)}`, b = `:${v(P)}`, F = l(p), S = h(m[_]), N = h("clock.datePattern", {
        year: k,
        month: A,
        day: C,
        week: S
      });
      ao.updateTime(L, b, F, N);
    }
    function x(v) {
      if (!v.target?.closest(".clock-settings-inline")) {
        if (pe.state.isOpen) {
          pe.close();
          return;
        }
        d(!0), pe.open({ clientX: v.clientX, clientY: v.clientY });
      }
    }
    function c() {
      document.hidden ? y && (clearInterval(y), y = null) : (T(), y || (y = setInterval(T, 1e3)));
    }
    let y = null;
    return pe.initPreferences(), T(), Ge(() => {
      pe.initPreferences(), Ke(tt, () => {
        T();
      }), vt.activeId || (T(), y = setInterval(T, 1e3)), document.addEventListener("visibilitychange", c);
    }), Ke(
      () => vt.activeId,
      (v) => {
        v ? y && (clearInterval(y), y = null) : document.hidden || (T(), y || (y = setInterval(T, 1e3)));
      }
    ), ct(() => {
      y && (clearInterval(y), y = null), document.removeEventListener("visibilitychange", c);
    }), (v, M) => (u(), f("div", {
      class: K(["hero-clock-slot", { "is-settings-open": a.value }]),
      style: X(o.value && n.value ? { width: o.value, height: n.value } : void 0)
    }, [
      i("div", {
        ref_key: "cardRef",
        ref: t,
        class: K(["hero-clock-vue-container hero-clock-card", [...r.value.class, { "is-settings-open": a.value }]]),
        style: X(r.value.style),
        onClick: x
      }, [
        i("div", _c, [
          i("p", {
            id: "clock",
            class: "clock",
            style: X({
              fontFamily: s(G).fontFamily,
              ...s(G).isCustomColor ? {
                color: s(G).colorHex,
                textShadow: s(G).colorHex === "#0f172a" ? "none" : "0 2px 14px rgba(0, 0, 0, 0.45)"
              } : {}
            })
          }, [
            i("span", xc, [
              M[0] || (M[0] = i("span", {
                class: "clock-sizer",
                "aria-hidden": "true"
              }, "88:88", -1)),
              i("span", Cc, g(s(G).timeText), 1)
            ]),
            i("span", {
              id: "secs",
              style: X(s(G).isCustomColor ? { color: s(G).colorHex } : void 0)
            }, [
              M[1] || (M[1] = i("span", {
                class: "clock-sizer",
                "aria-hidden": "true"
              }, ":88", -1)),
              i("span", Sc, g(s(G).secsText), 1)
            ], 4)
          ], 4),
          i("p", {
            id: "date",
            class: "date",
            style: X(
              s(G).isCustomColor ? {
                color: s(G).dateColor,
                textShadow: s(G).dateColor === "#0f172a" ? "none" : "0 1px 8px rgba(0, 0, 0, 0.35)"
              } : void 0
            )
          }, g(s(G).dateText), 5)
        ]),
        W(os)
      ], 6)
    ], 6));
  }
}), ns = /* @__PURE__ */ Re(Tc, [["__scopeId", "data-v-69088a50"]]), $c = {
  key: 0,
  class: "home-music-degraded-box"
}, Mc = { class: "degraded-badge-row" }, Ic = { class: "degraded-icon" }, Lc = { class: "degraded-status" }, Ec = { class: "degraded-host-tag" }, Ac = { class: "degraded-title-row" }, Bc = { class: "degraded-track-title" }, Pc = { class: "degraded-track-artist" }, Oc = { class: "degraded-progress-bar-wrap" }, Dc = { class: "degraded-actions" }, Rc = { class: "degraded-time" }, Fc = { class: "hero-music-top" }, Nc = { class: "hero-music-cover-wrap" }, Wc = ["src", "alt"], Hc = {
  key: 1,
  class: "hero-music-cover-fallback"
}, zc = { class: "hero-music-meta" }, jc = {
  id: "home-music-title",
  class: "hero-music-title"
}, Kc = {
  id: "home-music-artist",
  class: "hero-music-artist"
}, Vc = { class: "hero-music-seek-row" }, Gc = {
  id: "home-music-cur",
  class: "hero-music-time"
}, Uc = ["value"], qc = {
  id: "home-music-dur",
  class: "hero-music-time"
}, Yc = { class: "hero-music-controls" }, Xc = ["aria-label"], Jc = ["aria-label"], Zc = ["aria-label"], Qc = ["aria-label"], ed = ["aria-label"], td = /* @__PURE__ */ he({
  __name: "HomeMusicCard",
  setup(e) {
    const t = wt({ hover: !0, radius: 18 }), o = z(() => ({
      ...t.style,
      fontFamily: G.side.fontFamily,
      ...G.side.isCustomColor ? { color: G.side.colorHex } : {}
    }));
    Ge(() => {
      setTimeout(() => {
        Rs();
      }, 200);
    });
    const n = z(() => Ss.visible || Ts.visible), a = z(() => !se.title || se.title === "点击播放" ? h("home.music.defaultTitle") : se.title), r = z(() => !se.artist || se.artist === "作者" ? h("home.music.defaultArtist") : se.artist), d = z(() => se.mode === "shuffle" ? "shuffle" : se.mode === "one" ? "repeat-one" : "repeat"), m = z(() => {
      const M = tt.value === "en";
      return se.isBiliRadio ? M ? "Bilibili" : "B站" : se.isNetease ? M ? "NetEase" : "网易云" : M ? "Local" : "本地";
    }), l = z(() => se.isBiliRadio ? "bili" : se.isNetease ? "netease" : "local"), w = H(null);
    let T = null;
    const x = z(() => {
      const M = w.value ?? se.progressPercent;
      return Math.max(0, Math.min(100, Number(M) || 0));
    });
    function c(M) {
      const p = M.target, $ = Number(p.value);
      T && (clearTimeout(T), T = null), w.value = $, st.seek($);
    }
    function y() {
      T && clearTimeout(T), T = setTimeout(() => {
        T = null, w.value = null;
      }, 220);
    }
    ct(() => {
      T && (clearTimeout(T), T = null);
    });
    function v() {
      st.update({ coverUrl: "" });
    }
    return (M, p) => (u(), f("div", {
      id: "home-music-player-view",
      class: K(["hero-music-card", [...s(t).class, { "is-degraded": n.value }]]),
      style: X(o.value)
    }, [
      n.value ? (u(), f("div", $c, [
        i("div", Mc, [
          i("span", Ic, [
            W(ue, {
              name: "headphones",
              size: 14
            })
          ]),
          i("strong", Lc, g(s(h)("home.music.backgroundListening")), 1),
          i("span", Ec, g(s(h)("home.music.workspaceReady")), 1)
        ]),
        i("div", Ac, [
          i("h3", Bc, g(a.value || s(h)("home.music.standby")), 1),
          i("p", Pc, g(r.value), 1)
        ]),
        i("div", Oc, [
          i("div", {
            class: "degraded-progress-bar-fill",
            style: X({ width: s(se).progressPercent + "%" })
          }, null, 4)
        ]),
        i("div", Dc, [
          i("button", {
            type: "button",
            class: "degraded-btn",
            onClick: p[0] || (p[0] = ($) => s(st).togglePlay())
          }, g(s(se).playing ? s(h)("home.music.pause") : s(h)("home.music.play")), 1),
          i("span", Rc, g(s(se).formattedCurrent) + " / " + g(s(se).formattedDuration), 1)
        ])
      ])) : (u(), f(oe, { key: 1 }, [
        i("div", Fc, [
          i("div", Nc, [
            s(se).coverUrl ? (u(), f("img", {
              key: 0,
              id: "home-music-cover",
              class: "hero-music-cover",
              referrerpolicy: "no-referrer",
              src: s(se).coverUrl,
              alt: s(h)("home.music.coverAlt"),
              onError: v
            }, null, 40, Wc)) : (u(), f("div", Hc, [
              W(ue, {
                name: "music",
                size: 20
              })
            ]))
          ]),
          i("div", zc, [
            i("h3", jc, g(a.value), 1),
            i("p", Kc, g(r.value), 1)
          ]),
          i("span", {
            class: K(["hero-music-source", `is-${l.value}`])
          }, [
            W(ue, {
              name: "music",
              size: 11
            }),
            i("span", null, g(m.value), 1)
          ], 2)
        ]),
        i("div", Vc, [
          i("span", Gc, g(s(se).formattedCurrent), 1),
          i("input", {
            id: "home-music-seek",
            class: "hero-music-seek-bar",
            type: "range",
            min: "0",
            max: "100",
            step: "0.1",
            value: x.value,
            style: X({ "--seek-progress": `${x.value}%` }),
            onInput: c,
            onChange: y
          }, null, 44, Uc),
          i("span", qc, g(s(se).formattedDuration), 1)
        ]),
        i("div", Yc, [
          i("button", {
            id: "home-music-mode",
            class: "hero-music-icon-btn",
            type: "button",
            "aria-label": s(h)("home.music.playMode"),
            onClick: p[1] || (p[1] = ($) => s(st).cycleMode())
          }, [
            W(ue, {
              name: d.value,
              size: 15
            }, null, 8, ["name"])
          ], 8, Xc),
          i("button", {
            id: "home-music-prev",
            class: "hero-music-icon-btn",
            type: "button",
            "aria-label": s(h)("home.music.prevTrack"),
            onClick: p[2] || (p[2] = ($) => s(st).prev())
          }, [
            W(ue, {
              name: "skip-back",
              size: 16
            })
          ], 8, Jc),
          i("button", {
            id: "home-music-play",
            class: "hero-music-icon-btn is-play",
            type: "button",
            "aria-label": s(h)("home.music.togglePlay"),
            onClick: p[3] || (p[3] = ($) => s(st).togglePlay())
          }, [
            W(ue, {
              name: s(se).playing ? "pause" : "play",
              size: 18
            }, null, 8, ["name"])
          ], 8, Zc),
          i("button", {
            id: "home-music-next",
            class: "hero-music-icon-btn",
            type: "button",
            "aria-label": s(h)("home.music.nextTrack"),
            onClick: p[4] || (p[4] = ($) => s(st).next())
          }, [
            W(ue, {
              name: "skip-forward",
              size: 16
            })
          ], 8, Qc),
          i("button", {
            id: "home-music-like",
            class: K(["hero-music-icon-btn", { "is-liked": s(se).liked }]),
            type: "button",
            "aria-label": s(h)("home.music.favorite"),
            onClick: p[5] || (p[5] = ($) => s(st).toggleLike())
          }, [
            W(ue, {
              name: "heart",
              size: 15
            })
          ], 10, ed)
        ])
      ], 64))
    ], 6));
  }
}), is = /* @__PURE__ */ Re(td, [["__scopeId", "data-v-01e61503"]]), od = ["href", "title", "data-bookmark-node", "onPointerdown", "onClick", "onContextmenu"], nd = ["data-bookmark-node", "title", "onPointerdown", "onClick", "onKeydown", "onContextmenu"], id = /* @__PURE__ */ he({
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
    function n(a) {
      try {
        const r = new URL(a);
        return ["http:", "https:", "ftp:", "file:"].includes(r.protocol) ? a : void 0;
      } catch {
        return;
      }
    }
    return (a, r) => (u(), ee(No, {
      key: e.folderId,
      tag: "div",
      class: "launcher-items launcher-site-items bookmark-tiles",
      "data-bookmark-grid": e.folderId,
      name: e.draggedId ? "launcher-grid" : "",
      css: !!e.draggedId
    }, {
      default: io(() => [
        (u(!0), f(oe, null, we(e.items, (d) => (u(), f(oe, {
          key: d.id
        }, [
          d.kind === "link" ? (u(), f("a", {
            key: 0,
            class: K(["launcher-link", {
              "is-dragging": !e.ghost && e.draggedId === d.id,
              "is-wheel-picked": !e.ghost && s(at).isEditingShortcuts && s(at).isLinkInWheel(d.url)
            }]),
            href: n(d.url),
            title: `${d.title}
${d.url}`,
            target: "_blank",
            rel: "noopener noreferrer",
            "data-bookmark-node": d.id,
            draggable: "false",
            onDragstart: r[0] || (r[0] = Z(() => {
            }, ["prevent"])),
            onPointerdown: (m) => o("pointerDown", d, m),
            onClick: (m) => o("activate", d, m),
            onContextmenu: Z((m) => o("menu", d, m), ["prevent", "stop"])
          }, [
            W(Ho, { link: d }, null, 8, ["link"])
          ], 42, od)) : (u(), f("div", {
            key: 1,
            role: "button",
            tabindex: "0",
            class: K(["launcher-folder", [`size-${e.sizes[d.id] || "small"}`, { "is-dragging": !e.ghost && e.draggedId === d.id, "drop-target": e.overFolder === d.id }]]),
            "data-bookmark-node": d.id,
            title: `${d.path}
${d.count} 个书签；拖动排序，右键管理`,
            draggable: "false",
            onDragstart: r[1] || (r[1] = Z(() => {
            }, ["prevent"])),
            onPointerdown: (m) => o("pointerDown", d, m),
            onClick: (m) => o("activate", d, m),
            onKeydown: [
              si(Z((m) => o("activate", d, m), ["prevent"]), ["enter"]),
              si(Z((m) => o("activate", d, m), ["prevent"]), ["space"])
            ],
            onContextmenu: Z((m) => o("menu", d, m), ["prevent", "stop"])
          }, [
            W(Ho, {
              folder: d,
              size: e.sizes[d.id] || "small"
            }, null, 8, ["folder", "size"])
          ], 42, nd))
        ], 64))), 128))
      ]),
      _: 1
    }, 8, ["data-bookmark-grid", "name", "css"]));
  }
}), bi = /* @__PURE__ */ Re(id, [["__scopeId", "data-v-abc1db11"]]);
function sd(e) {
  const t = H(""), o = H(""), n = zt({}), a = zt(null);
  let r = null, d = null, m = 0, l = 0, w = 0, T = 0, x = 0, c = 0, y = !1, v = 0, M = "", p = 0, $ = null, P = !1, k = null;
  function A() {
    window.removeEventListener("pointermove", F), window.removeEventListener("pointerup", S), window.removeEventListener("pointercancel", C), window.removeEventListener("blur", C), window.removeEventListener("keydown", _, !0), window.removeEventListener("pagehide", C), document.removeEventListener("visibilitychange", L);
    try {
      k && d !== null && k.releasePointerCapture(d);
    } catch {
    }
    k = null;
  }
  function C() {
    y && (v = Date.now() + 600), A(), r = null, d = null, y = !1, $ = null, t.value = "", o.value = "", n.value = {}, a.value = null, M = "", p = 0;
  }
  function _(R) {
    R.key === "Escape" && (R.preventDefault(), R.stopImmediatePropagation(), C());
  }
  function L() {
    document.hidden && C();
  }
  function b(R, B) {
    if (B.button !== 0 || !B.isPrimary || !e.enabled() || e.beforeStart?.() === !1) return;
    C(), r = R, d = B.pointerId, m = B.clientX, l = B.clientY, k = B.currentTarget;
    const Q = k.getBoundingClientRect();
    w = B.clientX - Q.left, T = B.clientY - Q.top, x = Q.width, c = Q.height;
    try {
      k.setPointerCapture(B.pointerId);
    } catch {
    }
    window.addEventListener("pointermove", F, { passive: !1 }), window.addEventListener("pointerup", S), window.addEventListener("pointercancel", C), window.addEventListener("blur", C), window.addEventListener("keydown", _, !0), window.addEventListener("pagehide", C), document.addEventListener("visibilitychange", L);
  }
  function F(R) {
    if (!r || R.pointerId !== d) return;
    if (!e.enabled()) {
      C();
      return;
    }
    if (!y && Math.hypot(R.clientX - m, R.clientY - l) <= la) return;
    R.preventDefault(), y = !0, t.value = r.id, a.value = { item: r, x: R.clientX - w, y: R.clientY - T, width: x, height: c };
    const B = e.hit(R.clientX, R.clientY);
    if (!B) {
      $ = null, o.value = "";
      return;
    }
    const Q = B.element.getBoundingClientRect(), ce = ca(Q, R.clientX, R.clientY), re = B.item && B.item.id !== r.id && e.isFolder(B.item) && ce && e.accepts(r, B.item.id);
    if (B.container || re) {
      const ne = re ? B.item.id : B.parentId;
      if (!e.accepts(r, ne)) {
        $ = null, o.value = "";
        return;
      }
      $ = ne, P = !0, o.value = ne;
      return;
    }
    if (!e.accepts(r, B.parentId)) {
      $ = null, o.value = "";
      return;
    }
    o.value = "", $ = B.parentId, P = !1;
    const de = e.parentOf(r), _e = [...n.value[B.parentId] || e.items(B.parentId)], Ee = _e.findIndex((ne) => ne.id === r.id), Se = B.item ? _e.findIndex((ne) => ne.id === B.item.id) : -1;
    if (B.item && B.item.id !== r.id) {
      if (!da(Q, R.clientX, R.clientY)) return;
      const ne = B.parentId + ":" + B.item.id, Fe = Date.now();
      if (ne === M && Fe - p < ua || Se < 0 || Ee === Se) return;
      Ee >= 0 && _e.splice(Ee, 1), _e.splice(Se, 0, r), M = ne, p = Fe;
    } else if (Ee < 0) _e.push(r);
    else return;
    n.value = {
      ...de === B.parentId ? {} : { [de]: e.items(de).filter((ne) => ne.id !== r.id) },
      [B.parentId]: _e
    };
  }
  async function S(R) {
    if (R.pointerId !== d) return;
    y && F(R);
    const B = r, Q = $, ce = y && !!B && !!Q && e.enabled(), re = Q && !P ? n.value[Q] : void 0, de = B && re ? re.findIndex((Fe) => Fe.id === B.id) + 1 : 0, _e = re && de > 0 ? re[de]?.id : void 0, Ee = P ? Q !== (B && e.parentOf(B)) : !!re, Se = n.value, ne = !P && !_e;
    if (C(), ce && Ee) {
      n.value = Se;
      try {
        await e.commit(B, Q, _e, ne);
      } finally {
        n.value = {};
      }
    } else
      n.value = {};
  }
  function N() {
    return y || Date.now() < v;
  }
  return Gt(C), { start: b, cancel: C, activeId: t, overFolder: o, previews: n, ghost: a, suppressClick: N };
}
function Vn(e) {
  return "bookmarkBoardIcon:" + e;
}
function ad(e) {
  try {
    return localStorage.getItem(Vn(e)) || "";
  } catch {
    return "";
  }
}
function ss(e) {
  try {
    localStorage.removeItem(Vn(e));
  } catch {
  }
}
function rd(e) {
  if (!e || e.length > 2 * 1024 * 1024) throw new Error("头像为空或超过2MiB。");
  if (/^data:image\/(?:png|jpeg|gif|webp|svg\+xml);base64,[A-Za-z0-9+/=\s]+$/.test(e)) return e;
  try {
    const t = new URL(e);
    if (["https:", "http:"].includes(t.protocol) && !t.username && !t.password) return e;
  } catch {
  }
  throw new Error("请使用图片文件或不含账号密码的HTTP(S)图片地址。");
}
function as(e) {
  const t = (e.title || "").replace(/[\s_-]/g, "").toLowerCase();
  return /^(?:工作区|工作區|工作空间|工作空間|(?:microsoft)?edge工作区|(?:microsoft)?edgeworkspaces?|workspaces?)$/.test(t);
}
function yn(e) {
  return e.title ? e.title : e.id === "1" ? "书签栏" : e.id === "2" ? "其他书签" : e.id === "3" ? "移动设备书签" : "未命名文件夹";
}
function ld(e) {
  const t = /* @__PURE__ */ new Map();
  function o(a, r) {
    const d = a.title || "未命名文件夹", m = [...r, d], l = {
      kind: "folder",
      id: a.id,
      parentId: a.parentId,
      title: d,
      path: m.join(" / "),
      items: [],
      preview: [],
      count: 0
    };
    t.set(a.id, l);
    for (const w of a.children || [])
      if (w.url) {
        const T = {
          kind: "link",
          id: w.id,
          parentId: a.id,
          title: w.title || w.url,
          url: w.url,
          customIcon: ad(w.id)
        };
        l.items.push(T), l.count++, l.preview.length < 9 && l.preview.push(T);
      } else {
        const T = o(w, m);
        l.items.push(T), l.count += T.count, l.preview.push(...T.preview.slice(0, 9 - l.preview.length));
      }
    return l;
  }
  const n = [];
  for (const a of e) for (const r of a.children || []) {
    if (r.url || as(r)) continue;
    const d = o(r, []);
    if (!d.items.length) continue;
    const m = d.items.filter((w) => w.kind === "folder"), l = d.items.filter((w) => w.kind === "link");
    if (l.length) {
      const w = { ...d, title: m.length ? "未分组书签" : d.title, items: l };
      t.set(d.id, w), m.unshift(w);
    }
    n.push({ id: r.id, title: d.title, sections: m });
  }
  return { sources: n, folders: t };
}
function Le(e) {
  return new Promise((t, o) => {
    const n = setTimeout(() => o(new Error("书签操作结果未确认，请刷新核对，不要重复提交。")), 1e4);
    try {
      e((a) => {
        const r = !!chrome.runtime?.lastError;
        clearTimeout(n), r ? o(new Error("浏览器书签操作失败，请刷新核对。")) : t(a);
      });
    } catch {
      clearTimeout(n), o(new Error("浏览器书签接口不可用。"));
    }
  });
}
function cd() {
  return typeof chrome > "u" || !chrome.bookmarks?.getTree ? Promise.reject(new Error("当前页面无法读取浏览器书签，请在扩展新标签页打开。")) : Le((e) => chrome.bookmarks.getTree(e));
}
function dd() {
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
async function ud(e, t) {
  if (typeof chrome > "u" || !chrome.bookmarks?.getChildren && !chrome.bookmarks?.getTree)
    return Promise.reject(new Error("当前页面无法读取浏览器书签，请在扩展新标签页打开。"));
  if (e?.({ phase: "roots", currentFolder: "根目录", scannedFolders: 0, totalFolders: 0, scannedBookmarks: 0 }), typeof chrome.bookmarks?.getChildren != "function") {
    const x = await cd();
    let c = 0, y = 0;
    const v = (M) => {
      for (const p of M)
        p.url ? y++ : (p.id !== "0" && c++, p.children && v(p.children));
    };
    return v(x), e?.({
      phase: "projecting",
      currentFolder: yn(x[0]?.children?.[0] || { id: "1" }),
      scannedFolders: c,
      totalFolders: c,
      scannedBookmarks: y
    }), x;
  }
  const o = await Le((x) => chrome.bookmarks.getChildren("0", x)) || [];
  if (t?.()) return [];
  const n = [], a = [];
  for (const x of o) {
    if (t?.()) return [];
    if (x.url) {
      n.push(x);
      continue;
    }
    const c = { ...x, children: [] };
    n.push(c), as(c) || a.push({ node: c, path: yn(c) });
  }
  let r = 0, d = a.length, m = 0, l = Date.now();
  const w = async (x, c = "folders", y = !1) => {
    e?.({
      phase: c,
      currentFolder: x,
      scannedFolders: r,
      totalFolders: Math.max(d, r),
      scannedBookmarks: m
    }), (y || Date.now() - l >= 16) && (l = Date.now(), await dd());
  };
  await w(a[0]?.path || "书签根目录", "folders", !0);
  let T = a;
  for (; T.length > 0; ) {
    if (t?.()) return [];
    const x = [];
    let c = 0;
    const y = Math.min(6, T.length);
    async function v() {
      for (; c < T.length; ) {
        if (t?.()) return;
        const M = T[c++];
        let p = [];
        try {
          p = await Le((P) => chrome.bookmarks.getChildren(M.node.id, P)) || [];
        } catch (P) {
          const k = P instanceof Error ? P.message : "";
          if (!/未确认|不可用/.test(k)) p = [];
          else throw P;
        }
        if (t?.()) return;
        const $ = [];
        for (const P of p)
          if (P.url)
            m++, $.push(P);
          else {
            const k = { ...P, children: [] };
            $.push(k), x.push({ node: k, path: `${M.path} / ${yn(k)}` }), d++;
          }
        M.node.children = $, r++, await w(M.path, "folders");
      }
    }
    await Promise.all(Array.from({ length: y }, () => v())), T = x;
  }
  return t?.() ? [] : (await w("正在整理书签视图…", "projecting", !0), [{ id: "0", title: "", children: n }]);
}
async function md(e, t, o, n = !1, a) {
  const r = await Le((c) => chrome.bookmarks.get(e, c)), d = await Le((c) => chrome.bookmarks.get(t, c)), m = r[0];
  if (!m?.parentId || m.parentId === "0" || !d[0] || d[0].url || t === "0") throw new Error("书签或目标文件夹已变化，或是浏览器固定目录，请刷新后再移动。");
  if (a && m.parentId !== a) throw new Error("该节点已被其他页面移动，请刷新核对后再操作。");
  if (!m.url) {
    let c = d[0];
    const y = /* @__PURE__ */ new Set();
    for (; c; ) {
      if (c.id === e) throw new Error("不能把文件夹移入自身或子文件夹。");
      if (!c.parentId) break;
      if (y.has(c.id)) throw new Error("目录结构异常，请刷新核对。");
      y.add(c.id), c = (await Le((v) => chrome.bookmarks.get(c.parentId, v)))[0];
    }
  }
  let l;
  if (o) {
    if (o === e) return;
    const c = (await Le((y) => chrome.bookmarks.get(o, y)))[0];
    if (!c || c.parentId !== t || c.index === void 0) throw new Error("目标书签已变化，请刷新后再移动。");
    l = c.index, m.parentId === t && m.index !== void 0 && m.index < l && l--;
  } else if (m.parentId === t) {
    if (!n) return;
    const c = await Le((y) => chrome.bookmarks.getChildren(t, y));
    if (l = Math.max(0, c.length - 1), m.index === l) return;
  }
  const w = await Le((c) => chrome.bookmarks.move(e, { parentId: t, ...l === void 0 ? {} : { index: l } }, c));
  if (w?.id !== e || w.parentId !== t) throw new Error("移动结果未确认，请刷新核对，不要重复提交。");
  const T = await Le((c) => chrome.bookmarks.getChildren(t, c)), x = T.findIndex((c) => c.id === e);
  if (x < 0 || (o ? T[x + 1]?.id !== o : x !== T.length - 1))
    throw new Error("书签排列结果未确认，请刷新核对，不要重复提交。");
}
function pd(e) {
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
function ro(e) {
  const t = e.trim();
  if (!t || t.length > 100) throw new Error("名称不能为空，且最多100个字符。");
  return t;
}
function Gn(e) {
  const t = e.trim();
  try {
    const o = new URL(t);
    if (!["http:", "https:"].includes(o.protocol) || o.username || o.password) throw new Error();
  } catch {
    throw new Error("请填写不含账号密码的 HTTP(S) 网址。");
  }
  return t;
}
async function Un(e) {
  const t = (await Le((o) => chrome.bookmarks.get(e, o)))[0];
  if (!t?.parentId || t.parentId === "0") throw new Error("浏览器固定目录不能修改。");
  return t;
}
async function hd(e, t, o) {
  const n = t === "title" ? ro(o) : Gn(o), a = await Un(e.id), r = t === "title" ? a.title || a.url || "未命名文件夹" : a.url, d = t === "title" ? e.title : e.kind === "link" ? e.url : void 0;
  if (r !== d || t === "url" && !a.url) throw new Error("该字段已在其他页面修改，请刷新核对后再编辑。");
  const m = await Le((l) => chrome.bookmarks.update(e.id, { [t]: n }, l));
  if (m?.id !== e.id || m[t] !== n) throw new Error("保存结果未确认，请刷新核对，不要重复提交。");
  return n;
}
async function ef(e, t) {
  const o = rd(t);
  if ((await Un(e.id)).url !== e.url) throw new Error("网站网址已变化，请刷新后重新选择头像。");
  const a = Vn(e.id);
  if ((localStorage.getItem(a) || "") !== (e.customIcon || "")) throw new Error("头像已在其他页面修改，请刷新核对。");
  if (localStorage.setItem(a, o), localStorage.getItem(a) !== o) throw new Error("头像保存未确认，请刷新核对，不要重复提交。");
}
function rs(e) {
  return JSON.stringify(e.kind === "link" ? [e.id, e.title, e.url] : [e.id, e.title, e.items.map(rs)]);
}
function ls(e) {
  return JSON.stringify(e.url ? [e.id, e.title || e.url, e.url] : [e.id, e.title || "未命名文件夹", (e.children || []).map(ls)]);
}
async function fd(e) {
  const t = await Un(e.id), o = (await Le((a) => chrome.bookmarks.getSubTree(e.id, a)))[0];
  if (!o || rs(e) !== ls(o)) throw new Error("书签内容已变化，已拒绝删除，请刷新核对后重新确认。");
  if (await Le((a) => e.kind === "folder" ? chrome.bookmarks.removeTree(e.id, a) : chrome.bookmarks.remove(e.id, a)), (await Le((a) => chrome.bookmarks.getChildren(t.parentId, a))).some((a) => a.id === e.id)) throw new Error("删除结果未确认，请刷新核对，不要重复提交。");
  e.kind === "link" && ss(e.id);
}
async function gd(e, t) {
  const o = ro(t), n = (await Le((r) => chrome.bookmarks.get(e, r)))[0];
  if (!n || n.url || e === "0") throw new Error("无法在该位置创建文件夹，请刷新核对。");
  const a = await Le((r) => chrome.bookmarks.create({ parentId: e, title: o }, r));
  if (!a?.id || a.parentId !== e || a.title !== o) throw new Error("创建结果未确认，请刷新核对，不要重复提交。");
  return a;
}
async function tf(e, t, o) {
  const n = ro(t), a = Gn(o), r = (await Le((m) => chrome.bookmarks.get(e, m)))[0];
  if (!r || r.url || e === "0") throw new Error("无法在该分类下添加网站，请刷新核对。");
  const d = await Le((m) => chrome.bookmarks.create({ parentId: e, title: n, url: a }, m));
  if (!d?.id || d.parentId !== e || d.url !== a) throw new Error("添加结果未确认，请刷新核对，不要重复提交。");
  return d;
}
const Ko = "bookmarkBoardFolderSize:", $t = "bookmarkFolderSizesV1", vd = /^(?:书签栏|收藏夹栏|bookmarks bar|favorites bar|书签|bookmarks|其他书签|其他收藏夹|other bookmarks|移动设备书签|mobile bookmarks)\s*\/\s*/i;
function lo(e) {
  return e ? e.split("/").map((t) => t.trim()).filter(Boolean).join(" / ") : "";
}
function ki(e) {
  return e.replace(vd, "").trim();
}
function yd(e, t) {
  if (!t || typeof t != "object") return null;
  const o = lo(e.path);
  if (o) {
    const n = t[o];
    if (n === "large" || n === "small") return n;
    const a = ki(o).toLowerCase();
    for (const [r, d] of Object.entries(t)) {
      if (d !== "large" && d !== "small") continue;
      const m = lo(r);
      if (m === o || a && ki(m).toLowerCase() === a) return d;
    }
  }
  return null;
}
function wn(e, t, o) {
  const n = {};
  if (e && typeof e == "object")
    for (const [r, d] of Object.entries(e)) {
      const m = lo(r);
      m && (d === "large" || d === "small") && (n[m] = d);
    }
  const a = lo(t);
  return a && (o === "large" ? n[a] = "large" : delete n[a]), n;
}
function wd(e, t) {
  if (!e) return null;
  try {
    const o = e.getItem(`${Ko}${t}`);
    if (o === "large" || o === "small") return o;
  } catch {
  }
  return null;
}
function _i(e, t, o) {
  if (!e) throw new Error("Storage unavailable");
  e.setItem(`${Ko}${t}`, o);
}
function xi(e, t, o, n) {
  const a = {};
  for (const [r, d] of e) {
    const m = wd(t, r);
    if (m === "large") {
      a[r] = "large";
      continue;
    }
    if (m === "small") continue;
    const l = yd(d, n);
    if (l === "large") {
      a[r] = "large";
      continue;
    }
    l !== "small" && o?.[d.title] === "large" && (a[r] = "large");
  }
  return a;
}
const bd = {
  class: "launcher-page-tabs bookmark-section-tabs",
  "aria-label": "书签板块",
  role: "tablist"
}, kd = ["data-bookmark-section", "aria-selected", "disabled", "title", "onClick", "onContextmenu"], _d = {
  key: 0,
  class: "bookmark-board-tools"
}, xd = {
  key: 1,
  class: "bookmark-board-status",
  role: "status"
}, Cd = ["data-bookmark-drop", "aria-busy"], Sd = {
  key: 0,
  class: "bookmark-board-progress-center",
  role: "status",
  "aria-live": "polite"
}, Td = { class: "bookmark-progress-card" }, $d = { class: "bookmark-progress-head" }, Md = { class: "bookmark-progress-pct" }, Id = ["aria-valuenow", "aria-label"], Ld = ["title"], Ed = { class: "bookmark-progress-counts" }, Ad = {
  key: 1,
  class: "bookmark-board-empty"
}, Bd = ["data-bookmark-drop"], Pd = {
  key: 1,
  class: "bookmark-board-empty"
}, Od = {
  key: 1,
  class: "launcher-link"
}, Dd = /* @__PURE__ */ he({
  __name: "BookmarkBoard",
  props: {
    headerTarget: {}
  },
  emits: ["busy"],
  setup(e, { emit: t }) {
    const o = te(() => import("./BookmarkFolderDialog-DTpUgo4V.js")), n = te(() => import("./BookmarkBoardMenu-DgNzAwLW.js")), a = e, r = t, d = H(null);
    function m() {
      if (!F || d.value || typeof document > "u") return;
      const I = a.headerTarget ? document.querySelector(a.headerTarget) : null;
      I && (d.value = I);
    }
    const l = zt({ sources: [], folders: /* @__PURE__ */ new Map() }), w = H(""), T = H(""), x = H(""), c = H(60), y = H(60), v = H(!1), M = H(!1), p = H(!1), $ = H(""), P = H(""), k = H({
      phase: "roots",
      currentFolder: "",
      scannedFolders: 0,
      totalFolders: 0,
      scannedBookmarks: 0
    }), A = z(() => {
      const { phase: I, scannedFolders: E, totalFolders: O } = k.value;
      return I === "projecting" ? 100 : O <= 0 ? I === "roots" ? 5 : 15 : Math.max(8, Math.min(99, Math.round(E / O * 100)));
    }), C = zt({}), _ = zt(null), L = H(null);
    let b = 0, F = !0, S = !1, N, R = () => {
    };
    const B = z(() => l.value.sources.map((I) => ({
      value: I.id,
      label: I.title,
      icon: "🔖"
    }))), Q = z(() => l.value.sources.find((I) => I.id === w.value)), ce = z(() => Q.value?.sections || []), re = z(() => ce.value.find((I) => I.id === T.value)), de = z(() => l.value.folders.get(x.value)), _e = z(() => $.value || (M.value && l.value.sources.length ? "正在同步最新书签…" : P.value)), Ee = z(() => p.value || M.value || v.value);
    function Se(I, E) {
      if (!E || E === "0" || !l.value.folders.has(E) || !I.parentId || I.parentId === "0") return !1;
      if (I.kind === "link") return !0;
      const O = /* @__PURE__ */ new Set();
      for (let U = l.value.folders.get(E); U; U = U.parentId ? l.value.folders.get(U.parentId) : void 0) {
        if (U.id === I.id || O.has(U.id)) return !1;
        O.add(U.id);
      }
      return !0;
    }
    const ne = z(() => {
      const I = new Map(l.value.folders);
      for (const E of l.value.folders.values()) for (const O of E.items) I.set(O.id, O);
      return I;
    });
    function Fe(I) {
      return ne.value.get(I);
    }
    function ye(I, E) {
      const O = document.elementsFromPoint(I, E);
      if (O.some((Oe) => Oe.closest(".bookmark-board-menu"))) return null;
      const U = O.map((Oe) => Oe.closest("[data-bookmark-section]")).find(Boolean);
      if (U) return { parentId: U.dataset.bookmarkSection, element: U, container: !0 };
      const Be = O.map((Oe) => Oe.closest("[data-bookmark-node]")).find(Boolean), Pe = Be?.closest("[data-bookmark-grid]") || O.map((Oe) => Oe.closest("[data-bookmark-grid], [data-bookmark-drop]")).find(Boolean);
      return Pe ? { parentId: Pe.dataset.bookmarkGrid || Pe.dataset.bookmarkDrop, element: Be || Pe, item: Be ? Fe(Be.dataset.bookmarkNode) : void 0 } : null;
    }
    function He() {
      return p.value || _.value && L.value?.canDismiss === !1 ? !1 : (_.value = null, !0);
    }
    const me = sd({
      enabled: () => !Ee.value,
      parentOf: (I) => I.parentId || "",
      items: (I) => l.value.folders.get(I)?.items || [],
      isFolder: (I) => I.kind === "folder",
      accepts: Se,
      hit: ye,
      beforeStart: He,
      commit: async (I, E, O, U) => {
        try {
          await ei(I, E, O, U);
        } catch {
        }
      }
    }), $e = me.activeId, xt = me.overFolder, Ve = me.ghost, Bt = me.previews, Ae = z(() => re.value ? Bt.value[re.value.id] || re.value.items : []), bt = z(() => de.value ? Bt.value[de.value.id] || de.value.items : []), Ct = z(() => {
      const I = _.value?.item;
      return I ? ce.value.filter((E) => E.id !== I.parentId && Se(I, E.id)).map((E) => ({ id: E.id, title: E.title, disabled: !1 })) : [];
    }), Uo = z(() => {
      const I = _.value?.item?.parentId ? l.value.folders.get(_.value.item.parentId) : void 0;
      return I?.parentId && I.parentId !== "0" ? I.parentId : void 0;
    });
    function Ut(I) {
      p.value || !He() || (me.cancel(), T.value = I, x.value = "", c.value = 60);
    }
    function qo() {
      Ut(Q.value?.sections[0]?.id || ce.value[0]?.id || "");
    }
    function Yo(I) {
      p.value || !He() || (me.cancel(), x.value = I.id, y.value = 60);
    }
    function Xo() {
      !p.value && !_.value && (me.cancel(), x.value = "");
    }
    function ys() {
      const I = de.value?.parentId, E = I ? l.value.folders.get(I) : void 0;
      !E || E.id === T.value ? Xo() : Yo(E);
    }
    function Yn(I, E) {
      if (me.suppressClick() || p.value) {
        E.preventDefault();
        return;
      }
      if (I.kind === "folder") {
        Yo(I);
        return;
      }
      if (at.isEditingShortcuts) {
        E.preventDefault(), at.handleLinkSelection({ id: I.id, title: I.title, url: I.url });
        return;
      }
      try {
        if (["http:", "https:", "ftp:", "file:"].includes(new URL(I.url).protocol)) return;
      } catch {
      }
      E.preventDefault(), P.value = "该书签网址无效，请右键编辑。";
    }
    function Jo(I, E, O, U = !1) {
      O.preventDefault(), O.stopPropagation(), !(p.value || !He()) && (me.cancel(), !(I && (!I.parentId || I.parentId === "0")) && (_.value = { item: I, parentId: E, x: O.clientX, y: O.clientY, section: U }));
    }
    function Xn(I, E) {
      E.target.closest("[data-bookmark-node], button, input, .launcher-folder-title-box") || !I || I === "0" || !l.value.folders.has(I) || Jo(void 0, I, E);
    }
    function Jn(I, E) {
      Jo(I, I.parentId || "", E);
    }
    let mo = {};
    function Zn(I) {
      mo = I;
      try {
        typeof localStorage < "u" && localStorage.setItem($t, JSON.stringify(I));
      } catch {
      }
      try {
        typeof chrome < "u" && chrome.storage?.local?.set && chrome.storage.local.set({ [$t]: I });
      } catch {
      }
    }
    function Qn(I, E) {
      if (!I) return;
      const O = wn(mo, I, E);
      Zn(O);
    }
    function ws(I) {
      const E = C.value[I] === "large" ? "small" : "large";
      try {
        _i(localStorage, I, E), C.value = { ...C.value, [I]: E }, Qn(l.value.folders.get(I)?.path, E);
      } catch {
        P.value = "文件夹大小保存失败。";
      }
    }
    async function bs() {
      let I;
      try {
        const E = typeof localStorage < "u" ? localStorage.getItem($t) : null;
        if (E) {
          const O = JSON.parse(E);
          O && typeof O == "object" && !Array.isArray(O) && (I = O);
        }
      } catch {
      }
      try {
        if (typeof chrome > "u" || !chrome.storage?.local?.get) return { syncedFolderSizes: I };
        const E = await Promise.race([
          new Promise((U) => {
            try {
              chrome.storage.local.get(["quickLinkGroupSizes", $t], (Be) => U(Be));
            } catch {
              U(void 0);
            }
          }),
          new Promise((U) => setTimeout(() => U(void 0), 300))
        ]), O = E?.[$t];
        return {
          quickLinkGroupSizes: E?.quickLinkGroupSizes,
          syncedFolderSizes: O && typeof O == "object" && !Array.isArray(O) ? O : I
        };
      } catch {
        return { syncedFolderSizes: I };
      }
    }
    async function Zo() {
      await Qo();
    }
    async function Qo(I = !1) {
      if (p.value) return;
      if (M.value && l.value.sources.length) {
        S = !0;
        return;
      }
      I || me.cancel();
      const E = ++b;
      S = !1, M.value = !0, $.value = "", k.value = { phase: "roots", currentFolder: "根目录", scannedFolders: 0, totalFolders: 0, scannedBookmarks: 0 };
      try {
        const [O, U] = await Promise.all([
          ud(
            (Be) => {
              F && E === b && (k.value = Be);
            },
            () => !F || E !== b
          ),
          bs()
        ]);
        if (F && E === b) {
          l.value = ld(O), l.value.sources.some((be) => be.id === w.value) || (w.value = l.value.sources.find((be) => be.id === "1")?.id || l.value.sources[0]?.id || ""), ce.value.some((be) => be.id === T.value) || (T.value = ce.value[0]?.id || "", x.value = ""), l.value.folders.has(x.value) || (x.value = "");
          const Be = new Set(l.value.folders.keys()), Pe = xi(
            l.value.folders.entries(),
            typeof localStorage > "u" ? void 0 : localStorage,
            U.quickLinkGroupSizes,
            U.syncedFolderSizes
          );
          C.value = Pe;
          const Oe = wn(U.syncedFolderSizes, "", "small");
          let ve = !1;
          for (const [be, Me] of Object.entries(Pe))
            if (Me === "large") {
              const Ie = lo(l.value.folders.get(be)?.path);
              Ie && Oe[Ie] !== "large" && (Oe[Ie] = "large", ve = !0);
            }
          mo = Oe, ve && Zn(Oe), v.value = !1;
          try {
            const be = new Set(Be);
            for (const Me of l.value.folders.values())
              for (const Ie of Me.items) be.add(Ie.id);
            for (let Me = localStorage.length - 1; Me >= 0; Me--) {
              const Ie = localStorage.key(Me);
              if (Ie?.startsWith(Ko)) {
                const tn = Ie.slice(Ko.length);
                Be.has(tn) || localStorage.removeItem(Ie);
              } else if (Ie?.startsWith("bookmarkBoardIcon:")) {
                const tn = Ie.slice(18);
                be.has(tn) || localStorage.removeItem(Ie);
              }
            }
          } catch {
          }
        }
      } catch (O) {
        F && E === b && ($.value = O instanceof Error ? O.message : "书签读取失败。", I && (v.value = !0));
      } finally {
        F && E === b && (M.value = !1, S && !p.value && !v.value && (S = !1, en()));
      }
    }
    function en() {
      if (!(p.value || v.value)) {
        if (M.value) {
          S = !0;
          return;
        }
        clearTimeout(N), N = setTimeout(() => {
          $e.value || M.value ? en() : Zo();
        }, 180);
      }
    }
    async function po(I, E = !1) {
      if (Ee.value) throw new Error("正在操作或结果未确认，请刷新核对后再操作。");
      E || me.cancel(), clearTimeout(N), ++b, M.value = !1, p.value = !0, r("busy", !0), $.value = "", P.value = "";
      try {
        return await I();
      } catch (O) {
        throw F && (v.value = !0, P.value = "", $.value = O instanceof Error ? O.message : "保存失败，请刷新核对。"), O;
      } finally {
        p.value = !1, r("busy", !1), F && !v.value && await Qo(E);
      }
    }
    function ei(I, E, O, U) {
      return Se(I, E) ? po(() => md(I.id, E, O, U, I.parentId), !0) : Promise.reject(new Error("不能移入自身、子文件夹或浏览器固定根目录。"));
    }
    function ks(I, E, O) {
      try {
        O = E === "title" ? ro(O) : Gn(O);
      } catch (U) {
        return Promise.reject(U);
      }
      return po(() => hd(I, E, O));
    }
    function ti(I) {
      for (const E of I.items)
        E.kind === "link" ? ss(E.id) : ti(E);
    }
    function _s(I, E, O = "small") {
      try {
        E = ro(E);
      } catch (U) {
        return Promise.reject(U);
      }
      return po(async () => {
        const U = await gd(I, E);
        if (O === "large") {
          try {
            _i(localStorage, U.id, "large");
          } catch {
          }
          const Be = l.value.folders.get(I)?.path, Pe = Be ? `${Be} / ${U.title || E}` : U.title || E;
          Qn(Pe, "large");
        }
        return U.title || E;
      });
    }
    function xs(I) {
      return po(async () => {
        await fd(I), I.kind === "folder" && ti(I);
      });
    }
    async function oi(I, E) {
      l.value.sources.length || await Qo();
      let O, U = "";
      for (const [ve, be] of l.value.folders.entries()) {
        const Me = be.items.find(
          (Ie) => I && String(Ie.id) === String(I) || E && Ie.kind === "link" && Ie.url === E
        );
        if (Me) {
          O = Me, U = ve;
          break;
        }
      }
      if (!O && I && l.value.folders.has(I) && (O = l.value.folders.get(I), U = O?.parentId || ""), !O) return !1;
      let Be = U, Pe = "", Oe = "";
      for (const ve of l.value.sources) {
        const be = ve.sections.find((Me) => Me.id === Be);
        if (be) {
          Pe = be.id, Oe = ve.id;
          break;
        }
      }
      if (!Pe && Be) {
        let ve = l.value.folders.get(Be);
        for (; ve && ve.parentId && ve.parentId !== "0"; ) {
          for (const be of l.value.sources) {
            const Me = be.sections.find((Ie) => Ie.id === ve.id);
            if (Me) {
              Pe = Me.id, Oe = be.id;
              break;
            }
          }
          if (Pe) break;
          ve = l.value.folders.get(ve.parentId);
        }
      }
      return Oe && w.value !== Oe && (w.value = Oe), Pe && T.value !== Pe && Ut(Pe), U && U !== Pe && l.value.folders.has(U) ? Yo(l.value.folders.get(U)) : Xo(), setTimeout(() => {
        let ve = null;
        if (O?.id) {
          const be = typeof CSS < "u" && typeof CSS.escape == "function" ? CSS.escape(String(O.id)) : String(O.id);
          ve = document.querySelector(`[data-bookmark-node="${be}"]`);
        }
        if (!ve && E) {
          const be = document.querySelectorAll(".bookmark-board a[href]");
          for (const Me of Array.from(be))
            if (Me.getAttribute("href") === E || Me.href === E) {
              ve = Me;
              break;
            }
        }
        ve && (ve.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" }), ve.classList.remove("launcher-locate-highlight"), ve.offsetWidth, ve.classList.add("launcher-locate-highlight"), setTimeout(() => {
          ve?.classList.remove("launcher-locate-highlight");
        }, 3200));
      }, 140), !0;
    }
    function ni(I) {
      const E = I;
      oi(E.detail?.nodeId, E.detail?.url);
    }
    function ii(I) {
      const E = I.detail;
      if (E && Object.hasOwn(E, $t) && l.value.folders.size) {
        const O = E[$t];
        mo = wn(O, "", "small"), C.value = xi(
          l.value.folders.entries(),
          typeof localStorage > "u" ? void 0 : localStorage,
          void 0,
          O
        );
      }
    }
    return Ge(() => {
      m(), d.value || lt(m), R = pd(en), window.addEventListener("logicweaver:locate-bookmark", ni), window.addEventListener("logicweaver:sync-restored", ii), Zo().then(() => {
        if (m(), ho.timestamp && Date.now() - ho.timestamp < 4e3) {
          const { nodeId: I, url: E } = ho;
          ho.timestamp = 0, oi(I, E);
        }
      });
    }), ct(() => {
      F = !1, ++b, R(), window.removeEventListener("logicweaver:locate-bookmark", ni), window.removeEventListener("logicweaver:sync-restored", ii), clearTimeout(N), me.cancel();
    }), (I, E) => (u(), f("div", {
      class: "bookmark-board",
      onPointerdown: E[8] || (E[8] = Z(() => {
      }, ["stop"])),
      onContextmenu: E[9] || (E[9] = Z(() => {
      }, ["stop"])),
      onWheel: E[10] || (E[10] = Z(() => {
      }, ["stop"]))
    }, [
      d.value ? (u(), ee(jt, {
        key: 0,
        to: d.value
      }, [
        i("div", {
          class: "bookmark-board-head",
          onPointerdown: E[1] || (E[1] = Z(() => {
          }, ["stop"])),
          onContextmenu: E[2] || (E[2] = Z(() => {
          }, ["stop"]))
        }, [
          i("nav", bd, [
            (u(!0), f(oe, null, we(ce.value, (O) => (u(), f("button", {
              key: O.id,
              "data-bookmark-section": O.id,
              type: "button",
              role: "tab",
              class: K(["launcher-page-tab", { active: T.value === O.id, "drop-target": s(xt) === O.id }]),
              "aria-selected": T.value === O.id,
              "aria-controls": "bookmark-section-panel",
              disabled: p.value,
              title: O.title,
              onClick: (U) => Ut(O.id),
              onContextmenu: Z((U) => Jo(O, O.parentId || "", U, !0), ["prevent"])
            }, g(O.title), 43, kd))), 128))
          ]),
          l.value.sources.length > 1 ? (u(), f("div", _d, [
            W(Ni, {
              modelValue: w.value,
              "onUpdate:modelValue": E[0] || (E[0] = (O) => w.value = O),
              options: B.value,
              disabled: p.value || !!_.value,
              size: "xs",
              style: { width: "110px" },
              onChange: qo
            }, null, 8, ["modelValue", "options", "disabled"])
          ])) : D("", !0)
        ], 32)
      ], 8, ["to"])) : D("", !0),
      _e.value ? (u(), f("span", xd, g(_e.value), 1)) : D("", !0),
      i("div", {
        id: "bookmark-section-panel",
        class: "launcher-page-panel bookmark-board-content",
        role: "tabpanel",
        "data-bookmark-drop": re.value?.id,
        "aria-busy": M.value || p.value,
        onContextmenu: E[4] || (E[4] = (O) => re.value && Xn(re.value.id, O))
      }, [
        M.value && !l.value.sources.length ? (u(), f("div", Sd, [
          i("div", Td, [
            i("div", $d, [
              E[11] || (E[11] = i("span", { class: "bookmark-progress-title" }, "正在读取书签…", -1)),
              i("span", Md, g(A.value) + "%", 1)
            ]),
            i("div", {
              class: "bookmark-progress-track",
              role: "progressbar",
              "aria-valuenow": A.value,
              "aria-valuemin": "0",
              "aria-valuemax": "100",
              "aria-label": `正在读取书签：${k.value.currentFolder || "根目录"}`
            }, [
              i("div", {
                class: "bookmark-progress-fill",
                style: X({ width: `${A.value}%` })
              }, null, 4)
            ], 8, Id),
            i("p", {
              class: "bookmark-progress-folder",
              title: k.value.currentFolder
            }, [
              E[12] || (E[12] = Ye(" 正在扫描：", -1)),
              i("span", null, g(k.value.currentFolder || "书签根目录"), 1)
            ], 8, Ld),
            i("p", Ed, [
              Ye(" 已读取 " + g(k.value.scannedFolders), 1),
              k.value.totalFolders ? (u(), f(oe, { key: 0 }, [
                Ye(" / " + g(k.value.totalFolders), 1)
              ], 64)) : D("", !0),
              Ye(" 个文件夹 · " + g(k.value.scannedBookmarks) + " 个书签 ", 1)
            ])
          ])
        ])) : (u(), f(oe, { key: 1 }, [
          W(bi, {
            items: Ae.value.slice(0, c.value),
            "folder-id": re.value?.id || "",
            busy: p.value,
            "dragged-id": s($e),
            "over-folder": s(xt),
            sizes: C.value,
            onPointerDown: s(me).start,
            onActivate: Yn,
            onMenu: Jn
          }, null, 8, ["items", "folder-id", "busy", "dragged-id", "over-folder", "sizes", "onPointerDown"]),
          Ae.value.length > c.value ? (u(), f("button", {
            key: 0,
            class: "bookmark-board-more",
            type: "button",
            onClick: E[3] || (E[3] = (O) => c.value += 60)
          }, "显示更多（剩余 " + g(Ae.value.length - c.value) + "）", 1)) : D("", !0),
          !M.value && !Ae.value.length ? (u(), f("p", Ad, g($.value ? "书签读取失败，请刷新核对" : "暂无书签，右键创建文件夹或拖入网站"), 1)) : D("", !0)
        ], 64))
      ], 40, Cd),
      de.value ? (u(), ee(s(o), {
        key: 2,
        folder: de.value,
        busy: p.value || !!_.value,
        status: _e.value,
        onClose: Xo,
        onUp: ys
      }, {
        default: io(() => [
          i("div", {
            class: "bookmark-folder-drop-area",
            "data-bookmark-drop": de.value.id,
            onContextmenu: E[6] || (E[6] = (O) => Xn(de.value.id, O))
          }, [
            W(bi, {
              items: bt.value.slice(0, y.value),
              "folder-id": de.value.id,
              busy: p.value,
              "dragged-id": s($e),
              "over-folder": s(xt),
              sizes: C.value,
              onPointerDown: s(me).start,
              onActivate: Yn,
              onMenu: Jn
            }, null, 8, ["items", "folder-id", "busy", "dragged-id", "over-folder", "sizes", "onPointerDown"]),
            bt.value.length > y.value ? (u(), f("button", {
              key: 0,
              class: "bookmark-board-more",
              type: "button",
              onClick: E[5] || (E[5] = (O) => y.value += 60)
            }, "显示更多")) : D("", !0),
            bt.value.length ? D("", !0) : (u(), f("p", Pd, "暂无书签，可从首页拖入网站"))
          ], 40, Bd)
        ]),
        _: 1
      }, 8, ["folder", "busy", "status"])) : D("", !0),
      _.value ? (u(), ee(s(n), {
        key: `${_.value.item?.id || _.value.parentId}:${_.value.x}:${_.value.y}`,
        ref_key: "menuRef",
        ref: L,
        target: _.value,
        busy: p.value,
        blocked: M.value || v.value,
        size: C.value[_.value.item?.id || ""] || "small",
        "outer-parent-id": Uo.value,
        destinations: Ct.value,
        "save-text": ks,
        "create-folder": _s,
        remove: xs,
        move: ei,
        onClose: E[7] || (E[7] = (O) => _.value = null),
        onToggleSize: ws,
        onRefresh: Zo
      }, null, 8, ["target", "busy", "blocked", "size", "outer-parent-id", "destinations"])) : D("", !0),
      (u(), ee(jt, { to: "body" }, [
        s(Ve) ? (u(), f("div", {
          key: 0,
          class: "launcher-drag-ghost bookmark-drag-ghost",
          style: X({ left: s(Ve).x + "px", top: s(Ve).y + "px", width: s(Ve).width + "px", height: s(Ve).height + "px" }),
          "aria-hidden": "true"
        }, [
          s(Ve).item.kind === "folder" ? (u(), f("div", {
            key: 0,
            class: K(["launcher-folder", "size-" + (C.value[s(Ve).item.id] || "small")])
          }, [
            W(Ho, {
              folder: s(Ve).item,
              size: C.value[s(Ve).item.id] || "small"
            }, null, 8, ["folder", "size"])
          ], 2)) : (u(), f("div", Od, [
            W(Ho, {
              link: s(Ve).item
            }, null, 8, ["link"])
          ]))
        ], 4)) : D("", !0)
      ]))
    ], 32));
  }
}), Rd = /* @__PURE__ */ Re(Dd, [["__scopeId", "data-v-903a2183"]]), Fd = { class: "card-head aihot-home-head" }, Nd = { class: "title" }, Wd = {
  class: "aihot-home-body",
  id: "aihot-home-body"
}, Hd = {
  key: 0,
  class: "muted small"
}, zd = {
  key: 1,
  class: "notice small"
}, jd = {
  key: 2,
  class: "muted small aihot-home-empty"
}, Kd = {
  key: 3,
  class: "aihot-home-rich-list"
}, Vd = ["href", "title", "onClick"], Gd = { class: "aihot-home-rich-main" }, Ud = { class: "aihot-home-rich-title" }, qd = {
  key: 0,
  class: "aihot-home-rich-summary"
}, Yd = { class: "aihot-home-rich-meta" }, Xd = { class: "aihot-home-rich-meta-left" }, Jd = {
  key: 0,
  class: "aihot-home-rich-tag"
}, Zd = { class: "aihot-home-rich-source" }, Qd = { class: "aihot-home-rich-time" }, eu = 6, tu = /* @__PURE__ */ he({
  __name: "LauncherAiHotCard",
  setup(e) {
    const t = wt({ active: !0, blur: 22, saturate: 165, radius: 18 }), o = z(() => ({
      ...t.style,
      fontFamily: G.bottom.fontFamily,
      ...G.bottom.isCustomColor ? { color: G.bottom.colorHex } : {}
    })), n = {
      "ai-models": "aihot.card.cat.models",
      "ai-products": "aihot.card.cat.products",
      industry: "aihot.card.cat.industry",
      paper: "aihot.card.cat.paper",
      tip: "aihot.card.cat.tip",
      code: "aihot.card.cat.code",
      hardware: "aihot.card.cat.hardware",
      robot: "aihot.card.cat.robot"
    }, a = H([]), r = H(0), d = H(!0), m = H("");
    function l($) {
      return tt.value === "en" && $.originalTitle ? $.originalTitle : $.title;
    }
    function w($) {
      const P = $.source?.name || $.sourceName || "AI HOT";
      return tt.value === "en" && P.includes("：") ? P.split("：")[0].trim() : P;
    }
    function T($) {
      if (!$.category) return "";
      const P = n[$.category];
      if (P)
        try {
          return h(P);
        } catch {
        }
      return $.category;
    }
    const x = z(() => tt.value !== "en" ? a.value : [...a.value].sort(($, P) => {
      const k = !!($.originalTitle && /[a-zA-Z]{3,}/.test($.originalTitle)), A = !!(P.originalTitle && /[a-zA-Z]{3,}/.test(P.originalTitle));
      return k && !A ? -1 : !k && A ? 1 : 0;
    }));
    function c($) {
      const P = $.publishedAt || $.published || "";
      if (!P) return tt.value === "en" ? "Latest" : "最新";
      const k = Number(P), A = Number.isFinite(k) && k > 0 ? new Date(k > 1e12 ? k : k * 1e3) : new Date(P);
      if (isNaN(A.getTime())) return String(P).slice(0, 16) || (tt.value === "en" ? "Latest" : "最新");
      const C = (N) => String(N).padStart(2, "0"), _ = A.getFullYear(), L = C(A.getMonth() + 1), b = C(A.getDate()), F = C(A.getHours()), S = C(A.getMinutes());
      return `${_}-${L}-${b} ${F}:${S}`;
    }
    const y = [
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
    function v() {
      const P = (typeof window < "u" ? window : null)?.LogicWeaverAihotFeed?.getState?.()?.feedArticles;
      if (Array.isArray(P) && P.length)
        return P;
      const k = [
        "newtab_aihot_items_v2",
        "lw-aihot-cached-feed-all-24h-v1",
        "lw-aihot-cached-feed-v1"
      ];
      for (const A of k)
        try {
          const C = localStorage.getItem(A);
          if (C) {
            const _ = JSON.parse(C);
            if (Array.isArray(_) && _.length) return _;
            if (_ && Array.isArray(_.items) && _.items.length) return _.items;
          }
        } catch {
        }
      return [];
    }
    async function M($ = !1) {
      if (!$ && a.value.length > 0) return;
      const P = v();
      P.length ? (a.value = P, d.value = !1) : a.value.length || (a.value = [...y], d.value = !1);
      try {
        const k = await ta.fetchQuickSelectedItems(24, AbortSignal.timeout(5e3));
        if (k.length) {
          a.value = k, r.value = 0, m.value = "";
          try {
            localStorage.setItem("newtab_aihot_items_v2", JSON.stringify(k.slice(0, 30)));
          } catch {
          }
        }
      } catch {
        a.value.length || (a.value = [...y]);
      } finally {
        d.value = !1;
      }
    }
    function p($, P) {
      if (P.ctrlKey || P.metaKey || P.shiftKey || P.button === 1) return;
      P.preventDefault();
      const k = $.links?.original || $.links?.aihot || $.url || "#";
      Wi.openArticle(
        {
          id: $.id,
          title: l($),
          summary: $.summary,
          sourceName: w($),
          published: c($),
          url: k
        },
        ""
      );
    }
    return Ge(() => {
      M();
    }), ($, P) => (u(), f("section", {
      class: K(["launcher-group launcher-aihot launcher-todoist size-large", s(t).class]),
      style: X(o.value),
      id: "launcher-todoist"
    }, [
      i("header", Fd, [
        P[0] || (P[0] = i("span", { class: "bar cyan" }, null, -1)),
        i("strong", Nd, g(s(h)("aihot.card.title")), 1)
      ]),
      i("div", Wd, [
        d.value && !x.value.length ? (u(), f("p", Hd, g(s(h)("aihot.card.loading")), 1)) : m.value && !x.value.length ? (u(), f("p", zd, g(m.value), 1)) : x.value.length ? (u(), f("div", Kd, [
          (u(!0), f(oe, null, we(x.value.slice(r.value, r.value + eu), (k, A) => (u(), f("a", {
            key: k.id || k.title,
            class: "aihot-home-rich-card",
            href: k.links?.original || k.links?.aihot || k.url || "#",
            target: "_blank",
            rel: "noreferrer",
            title: `${l(k)}
${k.summary || ""}
${s(h)("aihot.card.viewInReader")}`,
            onClick: (C) => p(k, C)
          }, [
            i("span", {
              class: K(["aihot-home-rich-rank", { top: r.value + A < 3 }])
            }, g(r.value + A + 1), 3),
            i("div", Gd, [
              i("h3", Ud, g(l(k)), 1),
              k.summary ? (u(), f("p", qd, g(k.summary), 1)) : D("", !0),
              i("div", Yd, [
                i("div", Xd, [
                  T(k) ? (u(), f("span", Jd, g(T(k)), 1)) : D("", !0),
                  i("span", Zd, g(w(k)), 1)
                ]),
                i("time", Qd, g(c(k)), 1)
              ])
            ])
          ], 8, Vd))), 128))
        ])) : (u(), f("p", jd, g(s(h)("aihot.card.empty")), 1))
      ])
    ], 6));
  }
}), ou = /* @__PURE__ */ Re(tu, [["__scopeId", "data-v-4788dab3"]]), cs = "glass", ds = ["sites", "media", "todo"];
function us(e, t) {
  return e === "glass" || e === "classic" ? e : t === !1 ? "classic" : cs;
}
function ms(e) {
  const t = [];
  if (Array.isArray(e))
    for (const o of e)
      (o === "sites" || o === "media" || o === "todo") && !t.includes(o) && t.push(o);
  for (const o of ds)
    t.includes(o) || t.push(o);
  return t;
}
const ae = ge({
  homeSkin: cs,
  experimentalHome: !0,
  showWeather: !0,
  showSites: !0,
  showHomeNews: !0,
  showHomePlayer: !0,
  showBili: !0,
  showTodo: !1,
  showBookmarkPanel: !0,
  bottomOrder: [...ds]
}), nu = ["aria-hidden", "inert"], iu = { class: "launcher-sites-actions" }, su = ["aria-expanded"], au = /* @__PURE__ */ he({
  __name: "HomeBookmarksSection",
  setup(e) {
    const t = wt({ active: !0, blur: 22, saturate: 165, radius: 18 }), o = z(() => ({
      ...t.style,
      fontFamily: G.bottom.fontFamily,
      ...G.bottom.isCustomColor ? { color: G.bottom.colorHex } : {}
    })), n = te(() => import("./BookmarkLauncherDialog-DqevMJHE.js")), a = te(() => import("./HomeTodoistCard-CbqfMWZS.js")), r = z(() => At.isInstalled("daily-aihot") && ae.showHomeNews), d = z(() => At.isInstalled("todoist") && ae.showTodo), m = z(
      () => ms(ae.bottomOrder).filter((p) => p === "sites" ? ae.showSites : p === "media" ? r.value : d.value)
    );
    function l(p) {
      if (m.value.length < 2) return {};
      const $ = m.value.indexOf(p) + 1;
      return $ <= 0 ? {} : { gridColumn: String($), gridRow: "1" };
    }
    const w = z(() => ({
      ...o.value,
      ...l("sites")
    })), T = H(!1), x = H(!1);
    function c() {
      T.value = !0;
    }
    function y() {
      T.value = !1;
    }
    function v() {
      x.value = !x.value;
    }
    function M() {
      x.value = !1;
    }
    return (p, $) => (u(), f(oe, null, [
      i("section", {
        class: K(["launcher-group launcher-sites size-large", [s(t).class, { "home-module-hidden": !s(ae).showSites }]]),
        style: X(w.value),
        "aria-hidden": !s(ae).showSites,
        inert: !s(ae).showSites
      }, [
        i("header", {
          class: "launcher-group-head launcher-sites-head",
          onPointerdown: $[0] || ($[0] = Z(() => {
          }, ["stop"]))
        }, [
          $[1] || ($[1] = i("div", {
            id: "bookmark-board-header",
            class: "launcher-page-tabs"
          }, null, -1)),
          i("div", iu, [
            i("button", {
              class: K(["launcher-page-launch", { active: x.value }]),
              type: "button",
              title: "分类启动台：分类管理与添加网站",
              "aria-label": "打开分类启动台",
              "aria-expanded": x.value,
              onClick: v
            }, [
              W(ue, {
                name: "grid",
                size: 13
              })
            ], 10, su),
            i("button", {
              class: "launcher-page-help",
              type: "button",
              title: "使用指南：如何创建文件夹与整理书签",
              "aria-label": "使用指南与技巧",
              onClick: c
            }, " ? ")
          ])
        ], 32),
        W(Rd, { "header-target": "#bookmark-board-header" })
      ], 14, nu),
      r.value ? (u(), f("div", {
        key: 0,
        class: "launcher-media-stack",
        style: X(l("media"))
      }, [
        W(ou)
      ], 4)) : D("", !0),
      d.value ? (u(), ee(s(a), {
        key: 1,
        style: X(l("todo"))
      }, null, 8, ["style"])) : D("", !0),
      W(ya, {
        open: T.value,
        onClose: y
      }, null, 8, ["open"]),
      x.value ? (u(), ee(s(n), {
        key: 2,
        open: x.value,
        onClose: M
      }, null, 8, ["open"])) : D("", !0)
    ], 64));
  }
}), ps = /* @__PURE__ */ Re(au, [["__scopeId", "data-v-ce86312e"]]), Ro = Object.keys(ae);
let Mo = !1, bn = 0, eo, kn, _n;
function Ci(e) {
  const t = Object.prototype.hasOwnProperty.call(e, "homeSkin"), o = Object.prototype.hasOwnProperty.call(e, "experimentalHome");
  for (const n of Ro)
    n === "homeSkin" || n === "experimentalHome" || Object.prototype.hasOwnProperty.call(e, n) && (n === "bottomOrder" ? ae.bottomOrder = ms(e.bottomOrder) : ae[n] = e[n] !== !1);
  if (t) {
    const n = us(e.homeSkin, e.experimentalHome);
    ae.homeSkin = n, ae.experimentalHome = n !== "classic";
  } else if (o) {
    const n = e.experimentalHome !== !1;
    ae.experimentalHome = n, ae.homeSkin = n ? "glass" : "classic";
  }
}
function ru() {
  const e = ae, t = us(e.homeSkin, e.experimentalHome);
  document.body.dataset && (document.body.dataset.homeSkin = t), document.body.classList.toggle("legacy-home", t === "classic"), document.body.classList.toggle("hide-weather", !e.showWeather), document.body.classList.toggle("hide-sites", !e.showSites), document.body.classList.toggle("hide-bili", !e.showBili), document.body.classList.toggle("hide-todo", !e.showTodo), document.body.classList.toggle("hide-bookmarks", !e.showBookmarkPanel), e.showBookmarkPanel || On.close();
}
const Si = {
  start() {
    if (Mo) return;
    Mo = !0;
    const e = ++bn;
    kn = Ke(() => Ro.map((o) => ae[o]), ru, { immediate: !0, flush: "sync" }), _n = Ke(
      () => ae.homeSkin,
      () => {
        pe.close(), je.closeForecastModal();
      }
    );
    const t = globalThis.chrome;
    eo = (o, n) => {
      if (n !== "local") return;
      const a = {};
      for (const r of Ro) o[r] && (a[r] = o[r].newValue);
      Ci(a);
    }, t?.storage?.onChanged?.addListener(eo), t?.storage?.local && t.storage.local.get(Ro).then((o) => {
      Mo && bn === e && Ci(o || {});
    }).catch((o) => console.warn("[HomePrefs] 读取首页设置失败", o));
  },
  stop() {
    Mo = !1, bn++, kn?.(), kn = void 0, _n?.(), _n = void 0, eo && globalThis.chrome?.storage?.onChanged?.removeListener(eo), eo = void 0;
  }
}, lu = { class: "launcher-inner" }, cu = { class: "launcher-overview" }, du = { class: "launcher-center" }, uu = { class: "hero-clock-weather-row" }, mu = ["aria-hidden", "inert"], pu = ["aria-hidden", "inert"], hu = /* @__PURE__ */ he({
  __name: "AppLauncher",
  setup(e) {
    const t = wt({ active: !0, blur: 22, saturate: 165, radius: 16 }), o = z(() => At.isInstalled("daily-aihot") && ae.showHomeNews), n = z(() => At.isInstalled("todoist") && ae.showTodo), a = ge({ sitesTransparency: 6, weatherTransparency: 6, newsTransparency: 6, playerTransparency: 6 }), r = Object.keys(a);
    function d(l, w) {
      a[l] = typeof w == "number" && Number.isFinite(w) ? Math.max(0, Math.min(80, w)) : 6;
    }
    function m(l, w) {
      if (w === "local")
        for (const T of r) l[T] && d(T, l[T].newValue);
    }
    return Ge(() => {
      Nn.initWallpaper(), typeof chrome < "u" && chrome.storage?.local && (chrome.storage.local.get(r).then((l) => {
        for (const w of r) d(w, l[w]);
      }), chrome.storage.onChanged.addListener(m));
    }), ct(() => {
      typeof chrome < "u" && chrome.storage?.onChanged && chrome.storage.onChanged.removeListener(m);
    }), (l, w) => (u(), f("section", {
      id: "launcher",
      class: "launcher",
      "aria-label": "快捷入口",
      style: X({
        "--sites-opacity": (100 - a.sitesTransparency) / 100,
        "--weather-opacity": (100 - a.weatherTransparency) / 100,
        "--news-opacity": (100 - a.newsTransparency) / 100,
        "--player-opacity": (100 - a.playerTransparency) / 100
      })
    }, [
      w[2] || (w[2] = i("div", {
        id: "hero-background-media",
        class: "hero-background-media",
        "aria-hidden": "true"
      }, null, -1)),
      i("div", lu, [
        i("div", cu, [
          i("div", du, [
            i("div", {
              class: K(["hero-clock", { "is-clock-focused": s(pe).state.isOpen }]),
              id: "hero-clock"
            }, [
              W(Bl),
              i("div", uu, [
                i("div", {
                  id: "task-thread-home",
                  class: K(["hero-music-slot", { "home-module-hidden": !s(ae).showHomePlayer }]),
                  "aria-hidden": !s(ae).showHomePlayer,
                  inert: !s(ae).showHomePlayer,
                  "data-home-module": "taskThreads"
                }, [
                  s(ae).showHomePlayer ? (u(), ee(is, { key: 0 })) : D("", !0)
                ], 10, mu),
                W(ns),
                i("div", {
                  id: "weather-body",
                  class: K(["hero-weather-slot", {
                    "home-module-hidden": !s(ae).showWeather,
                    "is-weather-focused": s(j).forecastModalOpen
                  }]),
                  "aria-hidden": !s(ae).showWeather,
                  inert: !s(ae).showWeather,
                  "data-home-module": "weather"
                }, [
                  s(ae).showWeather ? (u(), ee(ts, { key: 0 })) : D("", !0)
                ], 10, pu)
              ])
            ], 2),
            i("form", {
              id: "search",
              class: K(["search", s(t).class]),
              style: X(s(t).style),
              onSubmit: w[0] || (w[0] = Z(() => {
              }, ["prevent"]))
            }, [
              W(Ai)
            ], 38)
          ])
        ]),
        i("div", {
          id: "launcher-groups",
          class: K(["launcher-groups", {
            "has-sites": s(ae).showSites,
            "has-media": o.value,
            "has-todo": n.value
          }])
        }, [
          W(ps)
        ], 2)
      ]),
      s(j).forecastModalOpen || s(pe).state.isOpen ? (u(), f("div", {
        key: 0,
        class: "weather-focus-backdrop",
        onClick: w[1] || (w[1] = (T) => {
          s(je).closeForecastModal(), s(pe).close();
        })
      })) : D("", !0),
      w[3] || (w[3] = i("input", {
        id: "background-input",
        type: "file",
        accept: "image/*,video/mp4,video/webm,.gif,.mp4,.webm",
        multiple: "",
        hidden: ""
      }, null, -1))
    ], 4));
  }
}), fu = /* @__PURE__ */ Re(hu, [["__scopeId", "data-v-54c11c74"]]), Ht = ge(/* @__PURE__ */ new Set()), Mt = ge({}), Ue = ge({});
function xn(e) {
  const t = qe(e);
  if (!t?.lifecycle.canUnmount || t.lifecycle.canUnmount()) return { ok: !0 };
  const o = t.lifecycle.unmountBlockedMessage || "模块操作尚未结束，不能退出或重载。";
  return fe.show({ appName: t.title, title: "操作进行中", message: o, showActions: !1 }), { ok: !1, error: o };
}
const De = {
  // 检查应用是否处于运行显示状态（驱动 Dock 上的小圆点：关闭即熄灭，不保留 macOS 风格后台悬浮绿点）
  isRunning(e) {
    return this.isVisible(e);
  },
  // 检查应用当前是否在屏幕上可见（窗口是否打开）
  isVisible(e) {
    const t = qe(e);
    return t ? t.lifecycle.isVisible() : Ks(e);
  },
  // 标记应用启动
  markRunning(e) {
    Ht.add(e), (e in Ue || qe(e)) && (Ue[e] = !0);
  },
  // 获取组件当前的 render key
  getRenderKey(e) {
    return Mt[e] || 0;
  },
  // 打开 / 显示应用窗口
  openApp(e) {
    const t = qe(e);
    if (t) {
      We.open(e), t.lifecycle.isVisible() && this.markRunning(e);
      return;
    }
    this.markRunning(e), We.open(e);
  },
  // 隐藏/关闭窗口：立即退出可见运行态并熄灭 Dock 指示绿点
  hideApp(e) {
    if (Ht.delete(e), qe(e)) {
      We.close(e);
      return;
    }
    We.close(e);
  },
  // 真正的关闭（Quit / 彻底从内存与 DOM 中卸载销毁，熄灭小圆点）
  async quitApp(e) {
    if (qe(e)) {
      const a = xn(e);
      if (!a.ok) return a;
      const r = qe(e)?.lifecycle.beforeQuit;
      if (r) {
        const l = St(e);
        try {
          await r();
        } catch {
          const T = "后台停止未确认，窗口保留；未自动重试，请检查后台状态。";
          return fe.show({ appName: qe(e).title, title: "未退出", message: T, showActions: !1 }), { ok: !1, error: T };
        }
        if (St(e) !== l) return { ok: !1, error: "窗口已有后续操作，未卸载。" };
        const w = xn(e);
        if (!w.ok) return w;
      }
      const d = We.close(e), m = St(e);
      return Ht.delete(e), Ue[e] = !1, gt.removeActiveTool(e), await d, await lt(), St(e) === m ? { ok: !0 } : { ok: !1, error: "模块已有后续操作，退出状态已变化。" };
    }
    this.hideApp(e), Ht.delete(e), gt.removeActiveTool(e), e in Ue && (Ue[e] = !1);
    const t = js;
    t.activeId === e && (t.activeId = "");
    const o = t.openOrder.indexOf(e);
    o >= 0 && t.openOrder.splice(o, 1);
    const n = t.activeTools.indexOf(e);
    n >= 0 && t.activeTools.splice(n, 1), We.render();
  },
  // 重新加载（Reload / 单应用热重启，重新初始化组件）
  async reloadApp(e) {
    const t = qe(e);
    if (t) {
      if (t.lifecycle.canOpen && !t.lifecycle.canOpen()) return { ok: !1, error: "模块当前不能打开，未重载窗口。" };
      const o = xn(e);
      if (!o.ok) return o;
      const n = We.close(e), a = St(e);
      return await n, St(e) !== a ? { ok: !1, error: "模块已有后续操作，重载已取消。" } : (Ue[e] = !1, await lt(), St(e) !== a ? { ok: !1, error: "模块已有后续操作，未重新打开。" } : (Mt[e] = (Mt[e] || 0) + 1, We.open(e), t.lifecycle.isVisible() ? (this.markRunning(e), { ok: !0 }) : { ok: !1, error: "模块当前不能打开，未重新显示窗口。" }));
    }
    this.hideApp(e), e in Ue ? (Ue[e] = !1, await lt(), Mt[e] = (Mt[e] || 0) + 1, Ue[e] = !0) : Mt[e] = (Mt[e] || 0) + 1, await lt(), this.openApp(e);
  }
}, Io = /* @__PURE__ */ he({
  __name: "DockCardModuleHost",
  props: {
    id: {}
  },
  setup(e) {
    const o = qe(e.id);
    if (!o || o.presentation !== "card") throw new Error("Unknown registered workspace card");
    const n = o;
    n.mountPolicy === "workspace-ready" && De.markRunning(n.id), Ke(n.lifecycle.isVisible, (w) => {
      w && De.markRunning(n.id);
    }, { immediate: !0, flush: "sync" });
    const a = z(() => !!Ue[n.id]);
    function r() {
      try {
        n.lifecycle.hide();
      } catch {
      }
      (vt.activeId === n.id || vt.activeId === n.rootId) && (vt.activeId = null), De.hideApp(n.id), Bi(vt.activeId);
    }
    function d() {
      De.reloadApp(n.id);
    }
    function m() {
      typeof window < "u" && window.location.reload();
    }
    const l = te({
      loader: n.loadView,
      onError(w, T, x, c) {
        c <= 2 ? T() : x();
      },
      errorComponent: he({
        setup: () => () => n.lifecycle.isVisible() ? ze("section", { class: "card wide card-fullscreen", role: "alert" }, [
          ze("h2", n.title),
          ze("p", "工作区切片加载受阻（可能因插件重载或切片更新）。可点击「重新加载模块」，或返回首页。"),
          ze("div", { style: "display: flex; gap: 10px; margin-top: 14px;" }, [
            ze("button", {
              type: "button",
              style: "padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--primary, #3b82f6); color: #fff; cursor: pointer; font-size: 12px; font-weight: 500;",
              onClick: m
            }, "⟳ 刷新标签页 (加载最新版)"),
            ze("button", {
              type: "button",
              style: "padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
              onClick: d
            }, "↻ 重新加载模块"),
            ze("button", {
              type: "button",
              style: "padding: 6px 14px; border-radius: 999px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
              onClick: r
            }, "返回首页")
          ])
        ]) : null
      })
    });
    return Gt(() => {
      r(), Ht.delete(n.id), delete Ue[n.id];
    }), (w, T) => a.value ? (u(), ee(Oi(s(l)), {
      key: s(De).getRenderKey(s(n).id)
    })) : D("", !0);
  }
}), gu = { class: "logicweaver-workspaces-layer" }, vu = {
  key: 0,
  id: "daily-section",
  class: "wrap"
}, yu = { id: "vue-bili-favorites-root" }, wu = { id: "vue-aihot-root" }, bu = ["hidden"], ku = /* @__PURE__ */ he({
  __name: "AppWorkspaces",
  setup(e) {
    const t = H(!!vt.activeId);
    return Ge(() => {
      t.value || (typeof window < "u" && "requestIdleCallback" in window ? window.requestIdleCallback(() => {
        t.value = !0;
      }, { timeout: 80 }) : setTimeout(() => {
        t.value = !0;
      }, 40));
    }), (o, n) => (u(), f("div", gu, [
      t.value ? (u(), f("main", vu, [
        i("div", yu, [
          W(Io, { id: "daily-bilibili" })
        ]),
        i("div", wu, [
          W(Io, { id: "daily-aihot" })
        ]),
        i("div", {
          id: "vue-multica-root",
          hidden: s(vt).activeId !== "multica"
        }, [
          W(Io, { id: "multica" })
        ], 8, bu),
        W(Io, { id: "card-github" })
      ])) : D("", !0)
    ]));
  }
}), _u = /* @__PURE__ */ Re(ku, [["__scopeId", "data-v-f8298092"]]), xu = ["aria-label"], Cu = { class: "dock-menu-head" }, Su = { class: "dock-menu-title" }, Tu = ["src", "alt"], $u = {
  key: 1,
  class: "dock-menu-emoji"
}, Mu = { class: "dock-menu-symbol" }, Iu = { class: "dock-menu-symbol" }, Lu = { class: "dock-menu-symbol" }, Eu = { class: "dock-menu-text" }, Au = { class: "dock-menu-symbol" }, Bu = { class: "dock-menu-text" }, Pu = { class: "dock-menu-symbol" }, Ou = { class: "dock-menu-text" }, Du = { class: "dock-menu-symbol" }, Ru = { class: "dock-menu-symbol" }, Fu = /* @__PURE__ */ he({
  __name: "DockContextMenu",
  props: {
    target: {}
  },
  emits: ["close", "action"],
  setup(e, { emit: t }) {
    const o = e, n = t, a = wt({ role: "menu", active: !0, radius: 10 }), r = z(() => !o.target || o.target.type !== "tool" ? !1 : De.isRunning(o.target.id)), d = z(() => !o.target || o.target.type !== "tool" ? !1 : De.isVisible(o.target.id)), { menuRef: m, style: l } = $s({
      visible: () => !!o.target,
      anchor: () => o.target || { x: 0, y: 0 },
      placement: Ft.position === "top" ? "below" : "above",
      align: "center",
      gap: 12,
      dismiss: () => n("close")
    });
    function w() {
      o.target && (De.openApp(o.target.id), n("close"));
    }
    function T() {
      o.target && (De.hideApp(o.target.id), n("close"));
    }
    async function x() {
      o.target && (await De.reloadApp(o.target.id), n("close"));
    }
    async function c() {
      if (!o.target) return;
      const M = o.target;
      if ((await De.quitApp(M.id))?.ok === !1) {
        n("close");
        return;
      }
      fe.show({
        appName: M.title,
        title: h("dock.quitDone"),
        subtitle: h("dock.quitSubtitle"),
        icon: M.icon || "assets/logo.png",
        duration: 2800
      }), n("close");
    }
    async function y() {
      if (!o.target) return;
      const M = o.target, p = At.uninstall(M.id);
      n("close"), await p || fe.show({
        appName: M.title,
        title: "入口停用未确认",
        subtitle: At.state.errorMessage || "请打开模块管理核对当前启用状态",
        icon: M.icon || "assets/logo.png",
        duration: 4e3
      });
    }
    function v() {
      if (!o.target) return;
      const p = {
        "daily-bilibili": "https://www.bilibili.com",
        "card-github": "https://github.com",
        "daily-aihot": "https://aihot.news"
      }[o.target.id] || "https://www.bilibili.com";
      window.open(p, "_blank"), n("close");
    }
    return (M, p) => (u(), ee(jt, { to: "body" }, [
      e.target ? (u(), f("div", {
        key: 0,
        ref_key: "menuRef",
        ref: m,
        role: "group",
        "aria-label": `${e.target.title}操作`,
        class: K(["dock-context-menu", s(a).class]),
        style: X([s(a).style, s(l)]),
        onClick: p[1] || (p[1] = Z(() => {
        }, ["stop"])),
        onContextmenu: p[2] || (p[2] = Z(() => {
        }, ["prevent"]))
      }, [
        i("div", Cu, [
          i("div", Su, [
            e.target.icon ? (u(), f("img", {
              key: 0,
              class: "dock-menu-icon",
              src: e.target.icon,
              alt: e.target.title
            }, null, 8, Tu)) : e.target.emoji ? (u(), f("span", $u, g(e.target.emoji), 1)) : D("", !0),
            i("strong", null, g(e.target.title), 1)
          ]),
          e.target.type === "tool" ? (u(), f("span", {
            key: 0,
            class: K(["dock-status-tag", { "is-running": r.value }])
          }, [
            p[3] || (p[3] = i("span", { class: "dock-status-dot" }, null, -1)),
            Ye(" " + g(r.value ? s(h)("dock.menu.running") : s(h)("dock.menu.notStarted")), 1)
          ], 2)) : D("", !0)
        ]),
        p[6] || (p[6] = i("div", { class: "dock-menu-divider" }, null, -1)),
        e.target.type === "tool" ? (u(), f(oe, { key: 0 }, [
          d.value ? (u(), f("button", {
            key: 1,
            type: "button",
            class: "dock-menu-item",
            onClick: T
          }, [
            i("span", Iu, [
              W(ue, {
                name: "minus",
                size: 14
              })
            ]),
            i("span", null, g(s(h)("dock.menu.hideWindow")), 1)
          ])) : (u(), f("button", {
            key: 0,
            type: "button",
            class: "dock-menu-item",
            onClick: w
          }, [
            i("span", Mu, [
              W(ue, {
                name: "external-link",
                size: 14
              })
            ]),
            i("span", null, g(s(h)("dock.menu.openWindow")), 1)
          ])),
          i("button", {
            type: "button",
            class: "dock-menu-item",
            onClick: x
          }, [
            i("span", Lu, [
              W(ue, {
                name: "refresh",
                size: 14
              })
            ]),
            i("div", Eu, [
              i("span", null, g(s(h)("dock.menu.reloadApp")), 1),
              i("small", null, g(s(h)("dock.menu.reloadSub")), 1)
            ])
          ]),
          p[4] || (p[4] = i("div", { class: "dock-menu-divider" }, null, -1)),
          i("button", {
            type: "button",
            class: "dock-menu-item",
            onClick: y
          }, [
            i("span", Au, [
              W(ue, {
                name: "pin",
                size: 14
              })
            ]),
            i("div", Bu, [
              i("span", null, g(s(h)("dock.menu.removeFromDock")), 1),
              i("small", null, g(s(h)("dock.menu.removeSub")), 1)
            ])
          ]),
          i("button", {
            type: "button",
            class: "dock-menu-item item-danger",
            onClick: c
          }, [
            i("span", Pu, [
              W(ue, {
                name: "close",
                size: 14
              })
            ]),
            i("div", Ou, [
              i("span", null, g(s(h)("dock.menu.quitApp")), 1),
              i("small", null, g(s(h)("dock.menu.quitSub")), 1)
            ])
          ])
        ], 64)) : e.target.type === "card" ? (u(), f("button", {
          key: 1,
          type: "button",
          class: "dock-menu-item",
          onClick: v
        }, [
          i("span", Du, [
            W(ue, {
              name: "external-link",
              size: 14
            })
          ]),
          i("span", null, g(s(h)("dock.menu.openOfficial")), 1)
        ])) : (u(), f("button", {
          key: 2,
          type: "button",
          class: "dock-menu-item",
          onClick: p[0] || (p[0] = ($) => n("close"))
        }, [
          i("span", Ru, [
            W(ue, {
              name: "home",
              size: 14
            })
          ]),
          p[5] || (p[5] = i("span", null, "返回常用主页", -1))
        ]))
      ], 46, xu)) : D("", !0)
    ]));
  }
}), Nu = /* @__PURE__ */ Re(Fu, [["__scopeId", "data-v-59037618"]]), Wu = { class: "mac-dock-shelf" }, Hu = ["data-dock-target", "title", "onPointerdown", "onClick", "onContextmenu"], zu = ["src", "alt"], ju = {
  key: 0,
  class: "mac-dock-dot",
  "aria-hidden": "true"
}, Ku = ["title"], Vu = ["alt"], Gu = ["data-dock-tool", "title", "onPointerdown", "onClick", "onContextmenu"], Uu = ["src", "alt"], qu = {
  key: 1,
  class: "mac-dock-emoji",
  "aria-hidden": "true"
}, Yu = {
  key: 2,
  class: "mac-dock-dot",
  "aria-hidden": "true"
}, Xu = {
  key: 3,
  class: "mac-dock-badge"
}, Ju = ["src"], Zu = {
  key: 1,
  class: "mac-dock-emoji"
}, Qu = /* @__PURE__ */ he({
  __name: "MacDock",
  setup(e) {
    const t = z(() => Ft), o = H(null), n = z(() => Object.fromEntries(Ft.tools.map((S) => {
      const N = qe(S.id)?.badgeCount?.() || 0;
      return [S.id, Number.isFinite(N) ? Math.max(0, Math.floor(N)) : 0];
    })));
    function a(S, N) {
      N.stopPropagation(), o.value = null, T(N.currentTarget), gt.triggerItem("target", S);
    }
    function r(S, N) {
      const B = N.currentTarget.getBoundingClientRect(), Q = Ft.position, ce = Q === "left" || Q === "right";
      o.value = {
        type: "card",
        id: S.id,
        title: S.title,
        icon: S.icon,
        x: ce ? Q === "left" ? B.right + 8 : B.left - 8 : B.left + B.width / 2,
        y: ce ? B.top + B.height / 2 : Q === "top" ? B.bottom + 8 : B.top
      };
    }
    function d(S) {
      S.stopPropagation(), o.value = null, T(S.currentTarget), gt.triggerItem("home", "home-launcher");
    }
    function m(S, N) {
      N.stopPropagation(), o.value = null, T(N.currentTarget), qe(S) || De.markRunning(S), gt.triggerItem("tool", S);
    }
    function l(S, N) {
      const B = N.currentTarget.getBoundingClientRect(), Q = Ft.position, ce = Q === "left" || Q === "right";
      o.value = {
        type: "tool",
        id: S.id,
        title: S.title,
        icon: S.icon,
        emoji: S.emoji,
        x: ce ? Q === "left" ? B.right + 8 : B.left - 8 : B.left + B.width / 2,
        y: ce ? B.top + B.height / 2 : Q === "top" ? B.bottom + 8 : B.top
      };
    }
    const w = /* @__PURE__ */ new Map();
    function T(S) {
      if (!S || (w.get(S)?.cancel(), window.matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
      const N = S.animate([
        { translate: "0 0", offset: 0 },
        { translate: "0 -8px", offset: 0.35 },
        { translate: "0 0", offset: 0.65 },
        { translate: "0 -2px", offset: 0.85 },
        { translate: "0 0", offset: 1 }
      ], { duration: 350, easing: "ease" });
      w.set(S, N);
      const R = () => {
        w.get(S) === N && w.delete(S);
      };
      N.onfinish = R, N.oncancel = R;
    }
    const x = H(null), c = ge({
      visible: !1,
      x: 0,
      y: 0,
      width: 40,
      height: 40,
      item: null,
      type: "tool"
    }), y = H(null), v = H(null), M = z(() => y.value || t.value.cards), p = z(() => v.value || t.value.tools);
    let $ = "", P = 0, k = !1, A = 0;
    function C(S, N, R) {
      if (R.button !== 0) return;
      const Q = R.currentTarget.getBoundingClientRect();
      k = !1, x.value = {
        type: S,
        id: N.id,
        item: N,
        startX: R.clientX,
        startY: R.clientY,
        initialLeft: Q.left,
        initialTop: Q.top,
        width: Q.width,
        height: Q.height
      }, window.addEventListener("pointermove", _), window.addEventListener("pointerup", L), window.addEventListener("pointercancel", L);
    }
    function _(S) {
      if (!x.value) return;
      const N = S.clientX - x.value.startX, R = S.clientY - x.value.startY, B = Math.hypot(N, R);
      if (!k && B > 5 && (k = !0, c.visible = !0, c.item = x.value.item, c.type = x.value.type, c.width = x.value.width, c.height = x.value.height, x.value.type === "card" ? y.value = [...t.value.cards] : v.value = [...t.value.tools]), !k) return;
      c.x = S.clientX - c.width / 2, c.y = S.clientY - c.height / 2;
      const ce = document.elementsFromPoint(S.clientX, S.clientY).find(
        (ne) => ne.classList.contains("mac-dock-item")
      );
      if (!ce) return;
      const re = ce.getAttribute("data-dock-target"), de = ce.getAttribute("data-dock-tool"), _e = x.value.type, Ee = x.value.id, Se = Date.now();
      if (_e === "card" && re && re !== Ee && re !== "home-launcher") {
        const ne = ce.getBoundingClientRect(), Fe = ne.left + ne.width / 2;
        if (Math.abs(S.clientX - Fe) > ne.width * 0.55 || re === $ && Se - P < 180) return;
        const ye = [...y.value || t.value.cards], He = ye.findIndex(($e) => $e.id === Ee), me = ye.findIndex(($e) => $e.id === re);
        if (He >= 0 && me >= 0 && He !== me) {
          const $e = ye.splice(He, 1)[0];
          ye.splice(me, 0, $e), y.value = ye, $ = re, P = Se;
        }
      } else if (_e === "tool" && de && de !== Ee) {
        const ne = ce.getBoundingClientRect(), Fe = ne.left + ne.width / 2;
        if (Math.abs(S.clientX - Fe) > ne.width * 0.55 || de === $ && Se - P < 180) return;
        const ye = [...v.value || t.value.tools], He = ye.findIndex(($e) => $e.id === Ee), me = ye.findIndex(($e) => $e.id === de);
        if (He >= 0 && me >= 0 && He !== me) {
          const $e = ye.splice(He, 1)[0];
          ye.splice(me, 0, $e), v.value = ye, $ = de, P = Se;
        }
      }
    }
    function L() {
      window.removeEventListener("pointermove", _), window.removeEventListener("pointerup", L), window.removeEventListener("pointercancel", L), k && x.value && (A = Date.now() + 250, x.value.type === "card" && y.value ? gt.reorderCards(y.value.map((S) => S.id)) : x.value.type === "tool" && v.value && gt.reorderTools(v.value.map((S) => S.id))), c.visible = !1, c.item = null, y.value = null, v.value = null, x.value = null, k = !1, $ = "";
    }
    function b(S, N) {
      Date.now() < A || a(S, N);
    }
    function F(S, N) {
      Date.now() < A || m(S, N);
    }
    return Gt(() => {
      for (const S of w.values()) S.cancel();
      w.clear(), window.removeEventListener("pointermove", _), window.removeEventListener("pointerup", L), window.removeEventListener("pointercancel", L);
    }), (S, N) => (u(), f(oe, null, [
      i("div", Wu, [
        W(No, {
          tag: "div",
          class: "mac-dock-group mac-dock-cards-group",
          name: "dock-item-motion"
        }, {
          default: io(() => [
            (u(!0), f(oe, null, we(M.value, (R) => (u(), f("button", {
              key: R.id,
              class: K(["mac-dock-item", {
                "is-active": t.value.activeTargetId === R.id,
                "is-drag-origin": x.value && x.value.id === R.id
              }]),
              type: "button",
              "data-dock-target": R.id,
              title: R.title,
              onPointerdown: (B) => C("card", R, B),
              onClick: Z((B) => b(R.id, B), ["stop"]),
              onContextmenu: Z((B) => r(R, B), ["prevent"])
            }, [
              i("img", {
                class: "mac-dock-icon",
                src: R.icon,
                alt: R.title
              }, null, 8, zu),
              t.value.activeTargetId === R.id ? (u(), f("span", ju)) : D("", !0)
            ], 42, Hu))), 128))
          ]),
          _: 1
        }),
        N[4] || (N[4] = i("div", {
          class: "mac-dock-divider",
          "aria-hidden": "true"
        }, null, -1)),
        i("button", {
          class: "mac-dock-item",
          type: "button",
          "data-dock-target": "home-launcher",
          title: s(h)("dock.home"),
          onClick: N[0] || (N[0] = Z((R) => d(R), ["stop"]))
        }, [
          i("img", {
            class: "mac-dock-icon",
            src: "assets/nav-home.svg",
            alt: s(h)("dock.home")
          }, null, 8, Vu)
        ], 8, Ku),
        N[5] || (N[5] = i("div", {
          class: "mac-dock-divider mac-dock-divider-dark",
          "aria-hidden": "true"
        }, null, -1)),
        W(No, {
          tag: "div",
          class: "mac-dock-group mac-dock-tools-group",
          name: "dock-item-motion"
        }, {
          default: io(() => [
            (u(!0), f(oe, null, we(p.value, (R) => (u(), f("button", {
              key: R.id,
              class: K(["mac-dock-item", {
                "is-active": s(De).isRunning(R.id),
                "is-drag-origin": x.value && x.value.id === R.id
              }]),
              type: "button",
              "data-dock-tool": R.id,
              title: R.title,
              onPointerdown: (B) => C("tool", R, B),
              onClick: Z((B) => F(R.id, B), ["stop"]),
              onContextmenu: Z((B) => l(R, B), ["prevent"])
            }, [
              R.icon ? (u(), f("img", {
                key: 0,
                class: "mac-dock-icon",
                src: R.icon,
                alt: R.title
              }, null, 8, Uu)) : R.emoji ? (u(), f("span", qu, g(R.emoji), 1)) : D("", !0),
              s(De).isRunning(R.id) ? (u(), f("span", Yu)) : D("", !0),
              n.value[R.id] > 0 ? (u(), f("span", Xu, g(n.value[R.id] > 99 ? "99+" : n.value[R.id]), 1)) : D("", !0)
            ], 42, Gu))), 128))
          ]),
          _: 1
        }),
        i("button", {
          class: "mac-dock-item",
          type: "button",
          title: "设置",
          "aria-label": "设置",
          onClick: N[1] || (N[1] = Z((R) => s(kt).toggle(), ["stop"]))
        }, [...N[3] || (N[3] = [
          i("span", {
            class: "mac-dock-emoji",
            "aria-hidden": "true"
          }, "⚙️", -1)
        ])])
      ]),
      (u(), ee(jt, { to: "body" }, [
        c.visible && c.item ? (u(), f("div", {
          key: 0,
          class: "mac-dock-drag-ghost",
          style: X({
            width: c.width + "px",
            height: c.height + "px",
            transform: "translate3d(" + c.x + "px," + c.y + "px, 0)"
          }),
          "aria-hidden": "true"
        }, [
          c.item.icon ? (u(), f("img", {
            key: 0,
            class: "mac-dock-icon",
            src: c.item.icon,
            alt: ""
          }, null, 8, Ju)) : c.item.emoji ? (u(), f("span", Zu, g(c.item.emoji), 1)) : D("", !0)
        ], 4)) : D("", !0)
      ])),
      W(Nu, {
        target: o.value,
        onClose: N[2] || (N[2] = (R) => o.value = null)
      }, null, 8, ["target"])
    ], 64));
  }
}), hs = /* @__PURE__ */ Re(Qu, [["__scopeId", "data-v-4992b160"]]);
function em(e, t) {
  if (document.getElementById(e)) return;
  const o = document.createElement("style");
  o.id = e, o.textContent = t, document.head.appendChild(o);
}
const tm = {
  id: "win-toast-container",
  class: "win-toast-container",
  "aria-live": "polite",
  "aria-relevant": "additions"
}, om = ["data-toast-fingerprint", "onMouseenter", "onMouseleave"], nm = { class: "win-toast-head" }, im = ["src"], sm = { class: "win-toast-app" }, am = { class: "win-toast-time" }, rm = ["title", "aria-label", "onClick"], lm = ["onClick"], cm = { class: "win-toast-title" }, dm = {
  key: 0,
  class: "win-toast-subtitle"
}, um = {
  key: 1,
  class: "win-toast-snippet"
}, mm = {
  key: 0,
  class: "win-toast-actions"
}, pm = ["onClick"], hm = ["onClick"], fm = /* @__PURE__ */ he({
  __name: "NotificationHost",
  setup(e) {
    const t = /* @__PURE__ */ new Map(), o = /* @__PURE__ */ new Map(), n = /* @__PURE__ */ new Map(), a = H({}), r = H({});
    let d = null;
    function m(v) {
      const M = t.get(v);
      M !== void 0 && clearTimeout(M), t.delete(v);
    }
    function l(v, M = v.duration) {
      m(v.id), n.set(v.id, M), o.set(v.id, Date.now()), r.value[v.id] = !1, a.value[v.id] = Math.max(0, Math.min(100, M / v.duration * 100)), lt(() => requestAnimationFrame(() => {
        a.value[v.id] = 0;
      })), t.set(v.id, window.setTimeout(() => {
        t.delete(v.id), fe.close(v.id);
      }, M));
    }
    function w(v) {
      m(v.id);
      const M = Date.now() - (o.get(v.id) || Date.now()), p = Math.max(0, (n.get(v.id) ?? v.duration) - M);
      n.set(v.id, p), r.value[v.id] = !0, a.value[v.id] = Math.max(0, Math.min(100, p / v.duration * 100));
    }
    function T(v) {
      l(v, Math.max(1500, n.get(v.id) ?? v.duration));
    }
    function x(v) {
      m(v.id), fe.close(v.id);
    }
    function c(v) {
      if (no.markRead(v.historyId || v.id), x(v), !v.onClick) {
        v.target && no.openTarget(v.target);
        return;
      }
      try {
        Promise.resolve(v.onClick()).catch((M) => console.warn("Notification action failed", M));
      } catch (M) {
        console.warn("Notification action failed", M);
      }
    }
    function y(v) {
      const M = Math.max(500, n.get(v.id) ?? v.duration);
      return {
        width: `${a.value[v.id] ?? 100}%`,
        transition: r.value[v.id] ? "none" : `width ${M}ms linear`
      };
    }
    return Ge(() => {
      d = new MutationObserver(() => {
        const M = new Set(vo.map((p) => p.id));
        for (const p of vo)
          !p.closing && !t.has(p.id) && !n.has(p.id) && l(p);
        for (const p of n.keys())
          M.has(p) || (m(p), n.delete(p), o.delete(p), delete a.value[p], delete r.value[p]);
      });
      const v = document.getElementById("win-toast-container");
      v && d.observe(v, { childList: !0 });
      for (const M of vo) l(M);
    }), Gt(() => {
      d?.disconnect(), d = null;
      for (const v of t.values()) clearTimeout(v);
      t.clear();
    }), (v, M) => (u(), ee(jt, { to: "body" }, [
      i("div", tm, [
        W(No, { name: "win-toast" }, {
          default: io(() => [
            (u(!0), f(oe, null, we(s(vo), (p) => (u(), f("article", {
              key: p.id,
              class: K(["win-toast-card", [p.appType, { closing: p.closing }]]),
              "data-toast-fingerprint": p.fingerprint,
              onMouseenter: ($) => w(p),
              onMouseleave: ($) => T(p)
            }, [
              i("header", nm, [
                i("img", {
                  src: p.icon,
                  class: "win-toast-icon",
                  alt: ""
                }, null, 8, im),
                i("span", sm, g(p.appName), 1),
                i("span", am, g(s(h)("notifications.justNow")), 1),
                i("button", {
                  type: "button",
                  class: "win-toast-close",
                  title: s(h)("common.close"),
                  "aria-label": s(h)("common.close"),
                  onClick: ($) => x(p)
                }, "✕", 8, rm)
              ]),
              i("button", {
                type: "button",
                class: "win-toast-body win-toast-body-button",
                onClick: ($) => c(p)
              }, [
                i("span", cm, g(p.title), 1),
                p.subtitle ? (u(), f("span", dm, g(p.subtitle), 1)) : D("", !0),
                p.message ? (u(), f("span", um, g(p.message), 1)) : D("", !0)
              ], 8, lm),
              p.showActions && p.actionLabel ? (u(), f("footer", mm, [
                i("button", {
                  type: "button",
                  class: "win-toast-btn primary",
                  onClick: ($) => c(p)
                }, g(p.actionLabel), 9, pm),
                i("button", {
                  type: "button",
                  class: "win-toast-btn",
                  onClick: ($) => x(p)
                }, g(s(h)("common.close")), 9, hm)
              ])) : D("", !0),
              i("div", {
                class: "win-toast-progress",
                style: X(y(p))
              }, null, 4)
            ], 42, om))), 128))
          ]),
          _: 1
        })
      ])
    ]));
  }
}), fs = /* @__PURE__ */ Re(fm, [["__scopeId", "data-v-d1eb92c2"]]), gm = ["id"], vm = /* @__PURE__ */ he({
  __name: "DockModuleHost",
  setup(e) {
    const t = Di().filter((o) => o.presentation !== "card").map((o) => {
      Ke(o.lifecycle.isVisible, (a) => {
        a && De.markRunning(o.id);
      }, { immediate: !0, flush: "sync" });
      const n = he({
        setup: () => () => ze("section", { class: "dock-module-load-error", role: "alert" }, [
          ze("div", { style: "display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px;" }, [
            ze("strong", { style: "font-size: 13px; color: var(--heading);" }, `${o.title} 加载受阻`),
            ze("span", { style: "font-size: 11px; padding: 2px 6px; border-radius: 4px; background: var(--surface); color: var(--muted); border: 1px solid var(--border);" }, "代码可能已更新")
          ]),
          ze("p", { style: "font-size: 12px; line-height: 1.5; color: var(--muted); margin: 0 0 12px 0;" }, "模块分块代码未就绪。若刚才在终端编写或重新构建了扩展，点击「刷新标签页」即可立即同步最新切片。"),
          ze("div", { style: "display: flex; gap: 8px;" }, [
            ze("button", {
              type: "button",
              style: "padding: 5px 12px; border-radius: 6px; border: 1px solid var(--border); background: var(--primary, #3b82f6); color: #fff; cursor: pointer; font-size: 12px; font-weight: 500;",
              onClick: () => {
                typeof window < "u" && window.location.reload();
              }
            }, "⟳ 刷新标签页"),
            ze("button", {
              type: "button",
              style: "padding: 5px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
              onClick: () => {
                De.reloadApp(o.id);
              }
            }, "↻ 重试"),
            ze("button", {
              type: "button",
              style: "padding: 5px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; font-size: 12px;",
              onClick: () => {
                De.hideApp(o.id);
              }
            }, "隐藏")
          ])
        ])
      });
      return {
        definition: o,
        mounted: z(() => !!Ue[o.id]),
        view: te({
          loader: o.loadView,
          onError(a, r, d, m) {
            m <= 2 ? r() : d();
          },
          errorComponent: n
        })
      };
    });
    return Gt(() => {
      for (const { definition: o } of t)
        We.close(o.id), Ht.delete(o.id), Ue[o.id] = !1;
    }), (o, n) => (u(!0), f(oe, null, we(s(t), (a) => co((u(), f("div", {
      id: a.definition.rootId,
      key: a.definition.id
    }, [
      a.mounted.value ? (u(), ee(Oi(a.view), {
        key: s(De).getRenderKey(a.definition.id)
      })) : D("", !0)
    ], 8, gm)), [
      [Os, a.definition.lifecycle.isVisible()]
    ])), 128));
  }
}), ym = /* @__PURE__ */ Re(vm, [["__scopeId", "data-v-fc77be0a"]]);
function Ti(e) {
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
function wm(e, t) {
  const o = String(e || "").trim();
  if (o)
    try {
      const n = new URL(o, t);
      return n.protocol !== "http:" && n.protocol !== "https:" ? void 0 : n.href;
    } catch {
      return;
    }
}
function gs(e) {
  return e.replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/&#(\d+);/g, (t, o) => {
    const n = Number(o);
    return Number.isFinite(n) ? String.fromCodePoint(n) : "";
  }).replace(/&#x([0-9a-f]+);/gi, (t, o) => {
    const n = parseInt(o, 16);
    return Number.isFinite(n) ? String.fromCodePoint(n) : "";
  }).replace(/\s+/g, " ").trim();
}
function Lo(e, t) {
  const o = /<meta\b[^>]*>/gi;
  let n;
  for (; (n = o.exec(e)) !== null; ) {
    const a = n[0], r = a.match(/\b(?:property|name)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i), d = (r?.[1] ?? r?.[2] ?? r?.[3] ?? "").toLowerCase();
    if (!d || !t.includes(d)) continue;
    const m = a.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i), l = m?.[1] ?? m?.[2] ?? m?.[3];
    if (l && l.trim())
      return gs(l);
  }
}
function bm(e, t) {
  const o = String(e || "").slice(0, 12e4), n = o.match(/<title[^>]*>([\s\S]*?)<\/title>/i), a = Lo(o, ["og:title", "twitter:title"]), r = n ? gs(n[1]) : void 0, d = Lo(o, ["og:description", "twitter:description", "description"]), m = Lo(o, ["og:image", "twitter:image", "twitter:image:src"]), l = Lo(o, ["og:site_name", "application-name"]);
  return {
    title: a || r || void 0,
    description: d,
    imageUrl: wm(m, t),
    siteName: l
  };
}
const ke = ge({
  isOpen: !1,
  target: null,
  metaLoading: !1,
  meta: null
}), Eo = /* @__PURE__ */ new Map();
let ft, It = 0;
async function $i(e, t = !1, o = !0) {
  if (!e) return;
  if (!t && Eo.has(e)) {
    ke.meta = Eo.get(e), ke.metaLoading = !1;
    return;
  }
  ft?.abort();
  const n = new AbortController();
  ft = n;
  const a = ++It;
  ke.metaLoading = !0, ke.meta = null;
  const r = await ia(e, { request: o, label: "站点预览" });
  if (a !== It || n.signal.aborted) {
    ft === n && (ft = void 0), a === It && (ke.metaLoading = !1);
    return;
  }
  if (!r) {
    ft = void 0, ke.metaLoading = !1, ke.meta = {
      fetchedAt: Date.now(),
      error: "未授予该站点预览/元信息读取权限；可切换“站点名片”或点击刷新重试授权。"
    };
    return;
  }
  const d = setTimeout(() => n.abort(), 8e3);
  try {
    const m = await fetch(e, {
      method: "GET",
      signal: n.signal,
      credentials: "omit",
      redirect: "follow"
    });
    if (a !== It || n.signal.aborted) return;
    if (!m.ok)
      throw new Error(`HTTP ${m.status}`);
    const l = m.headers.get("content-type") || "";
    if (l && !/html|xml|text/i.test(l)) {
      const c = {
        siteName: new URL(e).hostname,
        fetchedAt: Date.now()
      };
      Eo.set(e, c), ke.meta = c;
      return;
    }
    const w = await m.text();
    if (a !== It || n.signal.aborted) return;
    const x = { ...bm(w, m.url || e), fetchedAt: Date.now() };
    Eo.set(e, x), ke.meta = x;
  } catch (m) {
    if (a !== It || n.signal.aborted) return;
    ke.meta = {
      fetchedAt: Date.now(),
      error: m?.message || "未能读取站点元信息"
    };
  } finally {
    clearTimeout(d), ft === n && (ft = void 0), a === It && (ke.metaLoading = !1);
  }
}
const of = {
  open(e) {
    const t = Ti(e.url);
    ke.target = {
      ...e,
      url: t || e.url
    }, ke.isOpen = !0, t ? $i(t) : (ke.metaLoading = !1, ke.meta = { fetchedAt: Date.now(), error: "仅支持预览 HTTP/HTTPS 网址" });
  },
  refreshMeta() {
    const e = Ti(ke.target?.url || "");
    e && $i(e, !0, !0);
  },
  updateNote(e) {
    ke.target && (ke.target = { ...ke.target, note: e });
  },
  close() {
    ft?.abort(), ft = void 0, ke.isOpen = !1, ke.metaLoading = !1;
  }
}, Fo = ge({
  isOpen: !1,
  target: null
}), nf = {
  open(e) {
    Fo.target = { ...e }, Fo.isOpen = !0;
  },
  close() {
    Fo.isOpen = !1;
  }
}, km = { class: "logicweaver-overlays-layer" }, _m = { id: "vue-notification-root" }, xm = { id: "vue-bili-message-panel-root" }, Cm = { id: "vue-tab-manager-root" }, Sm = { id: "vue-bookmark-menu-root" }, Tm = { id: "vue-bookmark-panel-root" }, $m = { id: "vue-settings-dialog-root" }, Mm = { id: "vue-clock-settings-root" }, Im = { id: "vue-bili-theater-root" }, Lm = { id: "vue-bili-mini-player-root" }, Em = { id: "vue-aihot-viewer-root" }, Am = { id: "vue-nav-wheel-root" }, Bm = { id: "vue-github-detail-root" }, Pm = { id: "vue-bili-subtitle-modal-root" }, Om = { id: "vue-bili-video-task-modal-root" }, Dm = { id: "vue-github-task-modal-root" }, Rm = { id: "vue-web-task-modal-root" }, Fm = { id: "vue-web-preview-modal-root" }, Nm = { id: "vue-floating-image-viewer-root" }, Wm = { id: "vue-command-palette-root" }, Hm = /* @__PURE__ */ he({
  __name: "AppOverlays",
  setup(e) {
    const t = wt({ role: "menu", active: !0, radius: 10 }), o = xe(() => At.state.isOpen), n = xe(() => Do.isOpen), a = xe(() => !ae.experimentalHome && pe.state.isOpen), r = xe(() => va.open), d = xe(() => kt.state.isOpen), m = xe(() => q.isOpen || q.isExpanded), l = xe(() => qs.isOpen), w = xe(() => ka.isOpen), T = xe(() => ma.isOpen), x = xe(() => Fo.isOpen), c = xe(() => _a.isOpen), y = xe(() => it.open), v = xe(() => xa.isOpen), M = xe(() => Hn.state.isOpen), p = xe(() => Js.isOpen), $ = xe(() => Qs.isOpen), P = xe(() => wa.isOpen), k = xe(() => Ne.isOpen), A = xe(() => Ms.isOpen);
    let C;
    Ge(() => {
      C = Is();
    }), ct(() => {
      C?.();
    });
    const _ = xe(() => Dn.state.isOpen), L = xe(() => ke.isOpen), b = te(() => Promise.resolve().then(() => op)), F = te(() => import("./BookmarkNoteMenu-7GdjVCjW.js")), S = dt(() => import("./BookmarkPanel-DCCK5amv.js")), N = te(() => import("./ClockSettingsMenuLegacy-1mVSuyZS.js")), R = dt(() => import("./TabManagerPanel-05EUrRIJ.js")), B = dt(() => import("./SettingsDialog-d2mLAcsX.js")), Q = te(() => import("./BiliMiniPlayer-AfpNuxcl.js")), ce = dt(() => import("./BiliTheaterDialog-C8TnModo.js")), re = te(() => import("./BiliMessagePanel-CEmIedFZ.js")), de = dt(() => import("./AihotViewer-DMCKbY9e.js")), _e = te(() => import("./NavWheelOverlay-CQPHt9qU.js")), Ee = dt(() => import("./GitHubRepoDetailDrawer-C60o1ciM.js")), Se = dt(() => import("./InPageSideDrawer-BYBYkpCU.js")), ne = te(() => import("./BiliSubtitleModal-PecN7Ckz.js")), Fe = te(() => import("./BiliVideoTaskModal-n1xGRKEV.js")), ye = te(() => import("./GitHubTaskModal-Cc9v99zB.js")), He = te(() => import("./WebSiteTaskModal-HGVwIHvo.js")), me = te(() => import("./WebSitePreviewModal-DLCgBD6i.js")), $e = te(() => import("./FloatingImageViewer-BN3GKWIw.js")), xt = dt(() => import("./CommandPalette-BN4Qcg2W.js")), Ve = te(() => import("./BiliUpPreview-BECFH79n.js")), Bt = te(() => import("./AppPromptModal-Ctq_q_2d.js")), Ae = dt(async () => {
      const [bt, Ct] = await Promise.all([
        import("./PluginMarketDialog-CEGyHWQu.js"),
        import("./plugin-market-CDejCFus.js")
      ]);
      return em("logicweaver-market-styles", Ct.default), bt.default;
    });
    return (bt, Ct) => (u(), f("div", km, [
      i("div", _m, [
        W(fs)
      ]),
      i("div", {
        id: "bili-profile-menu",
        class: K(["bili-profile-menu", s(t).class]),
        style: X(s(t).style),
        hidden: ""
      }, [
        W(s(b))
      ], 6),
      i("div", xm, [
        s($) ? (u(), ee(s(re), { key: 0 })) : D("", !0)
      ]),
      i("div", Cm, [
        s(n) ? (u(), ee(s(R), { key: 0 })) : D("", !0)
      ]),
      i("div", Sm, [
        s(_) ? (u(), ee(s(F), { key: 0 })) : D("", !0)
      ]),
      i("div", Tm, [
        W(s(S))
      ]),
      i("div", $m, [
        s(d) ? (u(), ee(s(B), { key: 0 })) : D("", !0)
      ]),
      i("div", Mm, [
        s(a) && s(ae).homeSkin === "classic" ? (u(), ee(s(N), { key: 0 })) : D("", !0)
      ]),
      i("div", Im, [
        s(M) ? (u(), ee(s(ce), { key: 0 })) : D("", !0)
      ]),
      i("div", Lm, [
        s(p) ? (u(), ee(s(Q), { key: 0 })) : D("", !0)
      ]),
      i("div", Em, [
        s(r) ? (u(), ee(s(de), { key: 0 })) : D("", !0)
      ]),
      i("div", Am, [
        s(m) ? (u(), ee(s(_e), { key: 0 })) : D("", !0)
      ]),
      W(ym),
      i("div", Bm, [
        s(P) ? (u(), ee(s(Ee), { key: 0 })) : D("", !0)
      ]),
      i("div", Pm, [
        s(l) ? (u(), ee(s(ne), { key: 0 })) : D("", !0)
      ]),
      i("div", Om, [
        s(w) ? (u(), ee(s(Fe), { key: 0 })) : D("", !0)
      ]),
      i("div", Dm, [
        s(T) ? (u(), ee(s(ye), { key: 0 })) : D("", !0)
      ]),
      i("div", Rm, [
        s(x) ? (u(), ee(s(He), { key: 0 })) : D("", !0)
      ]),
      i("div", Fm, [
        s(L) ? (u(), ee(s(me), { key: 0 })) : D("", !0)
      ]),
      i("div", Nm, [
        s(c) ? (u(), ee(s($e), { key: 0 })) : D("", !0)
      ]),
      i("div", Wm, [
        s(k) ? (u(), ee(s(xt), { key: 0 })) : D("", !0)
      ]),
      s(A) ? (u(), ee(s(Se), { key: 0 })) : D("", !0),
      s(y) ? (u(), ee(s(Ve), { key: 1 })) : D("", !0),
      s(v) ? (u(), ee(s(Bt), { key: 2 })) : D("", !0),
      s(o) ? (u(), ee(s(Ae), { key: 3 })) : D("", !0)
    ]));
  }
});
let Cn = !1;
function zm(e = 1800) {
  if (Cn || typeof window > "u") return;
  const t = () => {
    if (Cn) return;
    Cn = !0;
    const o = Di();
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
const jm = ["data-active-workspace"], Km = /* @__PURE__ */ he({
  __name: "App",
  setup(e, { expose: t }) {
    const o = te(() => import("./AppLauncherLegacy-DGF0PtZT.js")), n = typeof document > "u" ? "" : document.title, a = {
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
    let r = "", d, m;
    function l(c) {
      c.target === "github" && c.githubRule && Vs(c.githubRule), Es(c.target, c.keyword), c.target === "netease" ? We.open("music") : so.enter(c.target === "github" ? "card-github" : "daily-bilibili");
    }
    function w(c, y = "image/svg+xml") {
      if (typeof document > "u") return;
      const v = typeof chrome < "u" && chrome.runtime?.getURL ? chrome.runtime.getURL(c) : c;
      if (r === v) return;
      r = v;
      const M = document.querySelectorAll("link[rel*='icon']");
      if (M.length > 0)
        M.forEach((p) => {
          p.type = y, p.href = v;
        });
      else {
        const p = document.createElement("link");
        p.rel = "icon", p.type = y, p.href = v, document.head.appendChild(p);
      }
    }
    function T() {
      if (typeof document > "u") return;
      const c = a[fo.value] || a.home;
      if (w(c.icon, c.iconType), se.playing && se.title) {
        const y = se.artist ? ` - ${se.artist}` : "";
        document.title = `▶ ${se.title}${y}`;
        return;
      }
      if (qt.playing && qt.title) {
        document.title = `▶ ${qt.title} · 电台`;
        return;
      }
      document.title = c.title;
    }
    Ke(
      [
        () => fo.value,
        () => se.playing,
        () => se.title,
        () => se.artist,
        () => qt.playing,
        () => qt.title
      ],
      () => {
        T();
      },
      { immediate: !0 }
    );
    const x = z(() => fo.value === "home" ? "" : fo.value);
    return Ke(() => vt.activeId, Bi, { immediate: !0, flush: "sync" }), Ge(() => {
      typeof chrome < "u" && chrome.runtime?.onMessage && (m = Ls(l)), typeof document < "u" && (document.body.dataset.spa = "1");
      try {
        Qi.bindGlobalListener(), at.start(), Si.start(), zm(), d = setTimeout(() => {
          import("./webdav-auto-sync-CVJoHtaH.js").then(async (c) => {
            const y = await c.runWebDavAutoSync();
            y.status === "error" || y.status === "conflict" ? fe.show({ appType: "sync", appName: "WebDAV 同步", title: "自动同步已暂停", message: y.message || "请检查同步设置。", level: "warning", history: !0, target: { type: "module", moduleId: "sync" }, actionLabel: "查看设置", showActions: !0, duration: 12e3, onClick: () => kt.open("sync") }) : y.status === "downloaded" && fe.show({ appType: "sync", appName: "WebDAV 同步", title: "已恢复云端更新", message: "请刷新已打开的页面以查看同步后的配置。", level: "info", showActions: !1, duration: 6e3 });
          }).catch(() => {
          });
        }, 8e3), setTimeout(() => {
          sa({ type: "cleanupNativeTabs" });
        }, 400);
      } catch (c) {
        console.warn("[App] Runtime start error:", c);
      }
    }), ct(() => {
      m?.(), d && clearTimeout(d), at.stop(), Si.stop(), document.body.classList.remove("has-card-fullscreen"), typeof document < "u" && n && (document.title = n);
    }), t({
      activeWorkspaceId: x,
      windowManagerController: We
    }), (c, y) => (u(), f("div", {
      id: "logicweaver-spa-root",
      class: "logicweaver-spa-root",
      "data-active-workspace": x.value || ""
    }, [
      s(ae).homeSkin !== "classic" ? (u(), ee(fu, { key: 0 })) : (u(), ee(s(o), { key: 1 })),
      W(_u),
      i("nav", {
        id: "mac-dock",
        class: K(["mac-dock", "dock-" + s(Ft).position]),
        "aria-label": "快捷应用栏"
      }, [
        W(hs)
      ], 2),
      W(Hm)
    ], 8, jm));
  }
}), Vm = /* @__PURE__ */ Re(Km, [["__scopeId", "data-v-99755769"]]), Gm = {
  class: "endfield-stage",
  "aria-hidden": "true"
}, Um = {
  class: "rhinelab-stage",
  "aria-hidden": "true"
}, qm = { class: "rhine-scaler" }, Ym = { class: "rhine-center-group" }, Xm = { class: "rhine-auth-status" }, Jm = { class: "rhine-auth-text" }, Zm = ["hidden"], Qm = { class: "rhine-cinema-caption" }, ep = /* @__PURE__ */ he({
  __name: "IntroAnimation",
  setup(e) {
    const t = H(window.innerHeight), o = H(window.innerWidth), n = H(!1), a = H(!1), r = H(10), d = H(1), m = H(0), l = /* @__PURE__ */ new Set();
    let w = 0, T = () => {
    };
    const x = z(() => `${String(Math.round(Je.renderedProgress)).padStart(2, "0")}%`), c = z(() => {
      const L = Je.renderedProgress / 100 * t.value + 10;
      return `${Math.min(L, Math.max(0, t.value - 102)).toFixed(1)}px`;
    }), y = z(() => Je.renderedProgress >= 75 ? "START PROCESSING..." : Je.renderedProgress >= 35 ? "REQUEST RECEIVED" : "ID CONFIRMED : JOYCE MOORE"), v = z(() => Je.finished ? "身份验证通过 · 欢迎进入终端" : Je.status ? `身份信息确认 · ${Je.status.replace(/^.*?\/\s*/, "")}` : "身份信息确认：JOYCE MOORE"), M = z(() => String(Math.max(0.35, Math.min(o.value / 1920, t.value / 1080))));
    function p(L, b) {
      const F = window.setTimeout(() => {
        l.delete(F), L();
      }, b);
      l.add(F);
    }
    function $() {
      window.dispatchEvent(new CustomEvent("logicweaver:intro-complete"));
    }
    function P(L) {
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        $();
        return;
      }
      const b = L ? 180 : 260, F = L ? 200 : 280, S = performance.now(), N = (R) => {
        const B = R - S, Q = Math.min(1, B / b), ce = 1 - Math.pow(1 - Q, 3);
        if (r.value = 10 + ce * Math.max(0, o.value - 10), B > b && (d.value = Math.max(0, 1 - (B - b) / F)), B >= b + F) {
          $();
          return;
        }
        w = requestAnimationFrame(N);
      };
      p(() => {
        w = requestAnimationFrame(N);
      }, L ? 60 : 120);
    }
    function k(L) {
      L || (n.value = !0), p(() => {
        a.value = !0, m.value = 6, d.value = 0, p($, 380);
      }, L ? 40 : 420);
    }
    function A(L) {
      Je.style === "rhinelab" ? k(L) : P(L);
    }
    function C() {
      o.value = window.innerWidth, t.value = window.innerHeight;
    }
    function _(L) {
      Je.finished || (L.key === "Enter" || L.key === " " || L.key === "Escape") && (L.preventDefault(), yt.skip("KEYBOARD SKIP"));
    }
    return Ge(() => {
      document.documentElement.dataset.startupStyle = Je.style, document.documentElement.style.setProperty("--rhine-scale", M.value), window.addEventListener("resize", C, { passive: !0 }), window.addEventListener("keydown", _, !0), T = Ra(A), ji();
    }), Gt(() => {
      T(), window.removeEventListener("resize", C), window.removeEventListener("keydown", _, !0), cancelAnimationFrame(w);
      for (const L of l) clearTimeout(L);
      l.clear();
    }), (L, b) => (u(), f("div", {
      class: "intro-vue-content",
      style: X({ "--rhine-scale": M.value, opacity: d.value, filter: `blur(${m.value}px)` })
    }, [
      i("div", Gm, [
        b[2] || (b[2] = i("div", { class: "endfield-loader-texture" }, null, -1)),
        b[3] || (b[3] = i("div", { class: "endfield-loader-rail" }, null, -1)),
        i("div", {
          class: "endfield-loader-fill",
          style: X({ height: `${s(Je).renderedProgress}%` })
        }, null, 4),
        i("div", {
          class: "endfield-loader-meter",
          style: X({ top: c.value })
        }, [
          b[1] || (b[1] = i("span", { class: "endfield-loader-tick" }, null, -1)),
          i("b", null, g(x.value), 1),
          i("small", null, g(s(Je).status), 1)
        ], 4),
        b[4] || (b[4] = go('<section class="endfield-loader-brand"><span class="endfield-loader-kicker">DEEPSEEK HARNESS</span><strong>END</strong><strong>FIELD</strong><span class="endfield-loader-detail"><i class="endfield-loader-chevron"></i><span>EDGE INTELLIGENCE THEME</span><small>TERRA RESEARCH COMMISSION / BOOT SEQUENCE</small><span class="endfield-loader-squares"><i class="on"></i><i class="on"></i><i class="on"></i><i></i><i></i><i></i><i class="on"></i><i class="on"></i><i></i><i></i><i></i><i></i></span></span><em>OVER THE FRONTIER / INTO THE FRONT</em></section>', 1)),
        i("div", {
          class: "endfield-loader-wipe",
          style: X({ width: `${r.value}px`, opacity: r.value > 10 ? 1 : 0 })
        }, null, 4)
      ]),
      i("div", Um, [
        b[12] || (b[12] = go('<div class="rhine-background"><svg viewBox="0 0 1920 1080" preserveAspectRatio="none"><g fill="none" stroke="#ffffff" stroke-width="2.5"><path class="rhine-drift-path1" d="M-210 705C-45 705 182 704 247 567C337 377 99 306 4 435S27 680 169 631C309 584 227 314 279 111S568-113 568-113"></path><path class="rhine-drift-path2" d="M1560-80C1374 114 1671 168 1601 323S1371 367 1431 480S1692 666 1559 787S1329 886 1498 1130"></path><circle class="rhine-drift-circle" cx="1450" cy="648" r="346"></circle><circle class="rhine-drift-circle2" cx="1450" cy="648" r="348"></circle></g></svg></div>', 1)),
        i("div", qm, [
          b[10] || (b[10] = go('<header class="rhine-brand"><h1>RHINE LAB</h1><div class="rhine-brand-sub">SYNTHESIZE INFORMATION</div><p class="rhine-brand-os"><span class="rhine-brand-analysis"><span style="left:2px;">A</span><span style="left:28px;">N</span><span style="left:55px;">A</span><span style="left:81px;">L</span><span style="left:103px;">Y</span><span style="left:129px;">S</span><span style="left:154px;">I</span><span style="left:166px;">S</span></span><b>OS</b></p></header>', 1)),
          i("button", {
            class: "rhine-skip",
            type: "button",
            title: "点击进入系统 (或按 Enter)",
            onClick: b[0] || (b[0] = (F) => s(yt).skip("ENTER SYSTEM"))
          }, [...b[5] || (b[5] = [
            Ye("ENTER SYSTEM ", -1),
            i("span", null, "↗", -1)
          ])]),
          i("div", Ym, [
            b[8] || (b[8] = i("div", { class: "rhine-logo-box" }, [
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
            i("div", Xm, [
              b[6] || (b[6] = i("span", { class: "rhine-auth-dot" }, "·", -1)),
              i("span", Jm, g(y.value), 1),
              b[7] || (b[7] = i("i", {
                class: "rhine-cursor",
                "aria-hidden": "true"
              }, null, -1))
            ])
          ]),
          i("div", {
            class: K(["rhine-scan", { active: n.value }]),
            hidden: !n.value
          }, [...b[9] || (b[9] = [
            go('<svg viewBox="0 0 1920 1080" aria-hidden="true"><g fill="none" stroke="#080a08" stroke-linecap="round"><circle class="rhine-scan-circle ring-outer" cx="960" cy="540" r="280" stroke-width="2.5"></circle><circle class="rhine-scan-circle ring-white" cx="960" cy="540" r="260" stroke="#fff" stroke-width="3.5"></circle><circle class="rhine-scan-circle ring-inner" cx="960" cy="540" r="220" stroke-width="2"></circle><circle class="rhine-orbit-dot dot-1" cx="960" cy="260" r="8" fill="#ed821b" stroke="none"></circle><circle class="rhine-orbit-dot dot-2" cx="960" cy="820" r="8" fill="#ed821b" stroke="none"></circle><circle class="rhine-scan-core" cx="960" cy="540" r="6" fill="#080a08" stroke="none"></circle></g></svg><span class="rhine-scan-label">PERMISSION AUTHORIZED</span>', 2)
          ])], 10, Zm),
          i("div", Qm, g(v.value), 1),
          b[11] || (b[11] = i("div", { class: "rhine-powered" }, [
            Ye("POWERED BY "),
            i("b", null, "RHINE LAB"),
            i("i")
          ], -1))
        ]),
        i("div", {
          class: K(["rhine-white", { flash: a.value }]),
          "aria-hidden": "true"
        }, null, 2)
      ])
    ], 4));
  }
}), tp = /* @__PURE__ */ he({
  __name: "ProfileMenu",
  setup(e) {
    function t(o) {
      uo.trigger(o);
    }
    return (o, n) => (u(), f(oe, null, [
      i("button", {
        type: "button",
        "data-action": "messages",
        onClick: n[0] || (n[0] = Z((a) => t("messages"), ["stop"]))
      }, [
        W(ue, {
          name: "bell",
          size: 14
        }),
        i("span", null, g(s(h)("profile.menu.notifications")), 1)
      ]),
      i("button", {
        type: "button",
        "data-action": "tabs",
        onClick: n[1] || (n[1] = Z((a) => t("tabs"), ["stop"]))
      }, [
        W(ue, {
          name: "grid",
          size: 14
        }),
        i("span", null, g(s(h)("profile.menu.tabs")), 1)
      ]),
      i("button", {
        type: "button",
        "data-action": "refresh",
        onClick: n[2] || (n[2] = Z((a) => t("refresh"), ["stop"]))
      }, [
        W(ue, {
          name: "refresh",
          size: 14
        }),
        i("span", null, g(s(h)("profile.menu.refreshBili")), 1)
      ]),
      i("button", {
        type: "button",
        "data-action": "switch",
        onClick: n[3] || (n[3] = Z((a) => t("switch"), ["stop"]))
      }, [
        W(ue, {
          name: "user-check",
          size: 14
        }),
        i("span", null, g(s(h)("profile.menu.switchUser")), 1)
      ]),
      i("button", {
        type: "button",
        "data-action": "web",
        onClick: n[4] || (n[4] = Z((a) => t("web"), ["stop"]))
      }, [
        W(ue, {
          name: "external-link",
          size: 14
        }),
        i("span", null, g(s(h)("profile.menu.biliCenter")), 1)
      ])
    ], 64));
  }
}), vs = /* @__PURE__ */ Re(tp, [["__scopeId", "data-v-15d575dc"]]), op = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  default: vs
}, Symbol.toStringTag, { value: "Module" })), np = {
  key: 0,
  "aria-label": "AI 分析任务"
}, ip = { role: "status" }, sp = ["disabled"], ap = ["disabled"], rp = /* @__PURE__ */ he({
  __name: "GitHubStatus",
  setup(e) {
    return (t, o) => s(Xe).message || s(Xe).busy ? (u(), f("section", np, [
      i("p", ip, g(s(Xe).repo ? `原任务仓库：${s(Xe).repo}。 ` : "") + g(s(Xe).message), 1),
      s(Xe).busy ? (u(), f("button", {
        key: 0,
        type: "button",
        onClick: o[0] || (o[0] = (n) => s(et).stopAiAnalysis())
      }, "停止后续分析 / 中断等待")) : D("", !0),
      s(Xe).uncertain ? (u(), f(oe, { key: 1 }, [
        o[5] || (o[5] = i("p", null, "AI 结果未确认，已阻止本页再次提交。请到供应商核对请求和计费；本页记录在整页关闭或重载后会丢失。", -1)),
        s(Xe).unlockConfirmation ? (u(), f(oe, { key: 1 }, [
          o[4] || (o[4] = i("p", null, "扩展不能验证供应商任务；确认只解除本页限制，不代表成功，也不会重发请求。", -1)),
          i("button", {
            type: "button",
            disabled: s(Xe).busy,
            onClick: o[2] || (o[2] = (n) => s(et).acknowledgeAiChecked())
          }, "确认解除本页限制", 8, ap),
          i("button", {
            type: "button",
            onClick: o[3] || (o[3] = (n) => s(Xe).unlockConfirmation = !1)
          }, "保持限制")
        ], 64)) : (u(), f("button", {
          key: 0,
          type: "button",
          disabled: s(Xe).busy,
          onClick: o[1] || (o[1] = (n) => s(Xe).unlockConfirmation = !0)
        }, "我已核对供应商记录", 8, sp))
      ], 64)) : D("", !0)
    ])) : D("", !0);
  }
}), J = ge({ repo: "", text: "", baseline: "", busy: !1, message: "", storedValue: null });
function Mi(e, t = !1) {
  if (!e || J.busy) return;
  if (J.repo && J.text !== J.baseline) {
    J.message = "请先保存或明确取消当前草稿，再编辑或清除其它备注。";
    return;
  }
  const o = et.remarks[e]?.userRemark, n = typeof o == "string" ? o : "";
  Object.assign(J, {
    repo: e,
    baseline: n,
    text: t ? "" : n,
    storedValue: null,
    message: t ? "清除已准备；点击保存才会清除手写备注，AI 简介不变。" : "仅点击保存或 Enter 才写入；草稿只保留在本页内存。"
  });
}
function Sn() {
  J.busy || Object.assign(J, { repo: "", text: "", baseline: "", storedValue: null, message: "" });
}
async function Tn() {
  if (J.busy || !J.repo) return;
  const { repo: e, text: t, baseline: o } = J;
  J.busy = !0;
  try {
    await et.updateRepoRemark(e, { userRemark: t.trim() }, o), Object.assign(J, { repo: "", text: "", baseline: "", storedValue: null, message: `${e} 的备注已保存并回读核对。` });
  } catch (n) {
    J.message = n instanceof Error ? n.message : "保存未确认，草稿保留，请先读取已保存值核对。";
  } finally {
    J.busy = !1;
  }
}
async function Ii() {
  if (J.busy || !J.repo) return;
  const e = J.repo;
  J.busy = !0;
  try {
    const o = (await et.reloadRepoRemarks())[e]?.userRemark;
    if (o !== void 0 && typeof o != "string") throw new Error("保存值格式异常，未变更草稿或覆盖基准。");
    J.storedValue = o ?? "", J.baseline = o ?? "", J.message = "已读取保存值，草稿没有替换。请对比下方保存值；再次点击保存将以草稿替换它。";
  } catch (t) {
    J.message = t instanceof Error ? t.message : "读取失败，草稿保留。";
  } finally {
    J.busy = !1;
  }
}
const lp = ["disabled"], cp = ["disabled"], dp = ["disabled"], up = ["disabled"], mp = {
  key: 0,
  style: { width: "100%", "white-space": "pre-wrap", "overflow-wrap": "anywhere" }
}, Li = /* @__PURE__ */ he({
  __name: "GitHubRemarkEditor",
  props: {
    active: { type: Boolean }
  },
  setup(e) {
    const t = e, o = H(null);
    function n(a) {
      if (!(Rn(a) || !t.active)) {
        if (a.key === "Escape") {
          a.preventDefault(), a.stopPropagation(), Sn();
          return;
        }
        Pi(a, Tn);
      }
    }
    return Ge(() => {
      lt(() => {
        t.active && !J.busy && o.value?.focus();
      });
    }), (a, r) => (u(), f("div", {
      class: "gh-inline-remark-box",
      style: { "flex-wrap": "wrap", "max-width": "100%" },
      onClick: r[4] || (r[4] = Z(() => {
      }, ["stop"]))
    }, [
      co(i("input", {
        ref_key: "input",
        ref: o,
        "onUpdate:modelValue": r[0] || (r[0] = (d) => s(J).text = d),
        class: "gh-inline-remark-input",
        type: "text",
        maxlength: "100",
        "aria-label": "手写仓库备注",
        placeholder: "备注说明…",
        disabled: s(J).busy || !e.active,
        onKeydown: n
      }, null, 40, lp), [
        [Vo, s(J).text]
      ]),
      i("button", {
        type: "button",
        class: "gh-inline-remark-btn save",
        title: "保存备注",
        disabled: s(J).busy || !e.active,
        onClick: r[1] || (r[1] = //@ts-ignore
        (...d) => s(Tn) && s(Tn)(...d))
      }, "✓", 8, cp),
      i("button", {
        type: "button",
        class: "gh-inline-remark-btn cancel",
        title: "取消草稿",
        disabled: s(J).busy || !e.active,
        onClick: r[2] || (r[2] = //@ts-ignore
        (...d) => s(Sn) && s(Sn)(...d))
      }, "✕", 8, dp),
      i("button", {
        type: "button",
        disabled: s(J).busy || !e.active,
        onClick: r[3] || (r[3] = //@ts-ignore
        (...d) => s(Ii) && s(Ii)(...d))
      }, "读取已保存值", 8, up),
      s(J).storedValue !== null ? (u(), f("p", mp, "已保存值：" + g(s(J).storedValue || "（空）"), 1)) : D("", !0)
    ]));
  }
}), pp = {
  key: 0,
  role: "status"
}, hp = {
  key: 1,
  "aria-label": "未显示仓库的备注草稿"
}, fp = {
  key: 2,
  class: "gh-search-options",
  style: { margin: "0 0 10px" }
}, gp = { style: { "font-size": "12px", color: "var(--dim)" } }, vp = {
  key: 3,
  class: "gh-repos-loading"
}, yp = {
  key: 4,
  class: "muted small",
  style: { "text-align": "center", padding: "40px 0", "font-size": "13px" }
}, wp = ["data-repo-name", "onClick", "onContextmenu", "onDragstart"], bp = ["onClick"], kp = { class: "gh-card-head" }, _p = ["checked", "onChange"], xp = ["src"], Cp = ["href", "title"], Sp = { class: "owner" }, Tp = { class: "gh-card-body" }, $p = { class: "gh-card-badges" }, Mp = ["title", "onClick"], Ip = ["onClick"], Lp = ["title", "onClick"], Ep = { class: "gh-badge-remark-text" }, Ap = {
  key: 0,
  class: "desc gh-desc-analyzing",
  title: "正在使用 AI 分析仓库…"
}, Bp = {
  key: 1,
  class: "desc gh-desc-ai",
  title: "AI 中文简介（点击可直接修改，右键可重新分析）"
}, Pp = ["title"], Op = {
  key: 3,
  class: "desc dim"
}, Dp = { class: "meta" }, Rp = { class: "gh-stars" }, Fp = {
  key: 0,
  class: "gh-lang"
}, Np = {
  key: 1,
  class: "gh-updated"
}, Wp = {
  key: 6,
  class: "gh-pager"
}, Hp = ["disabled"], zp = { class: "gh-page-info" }, jp = ["disabled"], Kp = ["onClick"], Vp = /* @__PURE__ */ he({
  __name: "GitHubRepositories",
  props: {
    active: { type: Boolean, default: !0 }
  },
  setup(e) {
    const t = e, o = z(() => !!J.repo && !Ce.cards.some((_) => _.fullName === J.repo)), n = ge({
      visible: !1,
      x: 0,
      y: 0,
      fullName: "",
      folders: [],
      hasRemark: !1,
      url: ""
    }), a = H(null), r = H(!1);
    function d(_, L) {
      const b = _.target;
      if (b instanceof Element) {
        if (Ce.batchMode) {
          if (b.closest(".fo-card-more,.gh-badge-folder,.gh-badge-remark,.gh-inline-remark-box")) return;
          _.preventDefault(), _.stopPropagation(), Lt.toggleSelection(L.fullName);
          return;
        }
        b.closest("a,button,.gh-badge-folder,.gh-badge-remark,.fo-card-more,.gh-card-hole,.gh-card-checkbox,.gh-inline-remark-box") || (_.preventDefault(), _.stopPropagation(), ba.open(L.fullName, void 0, L));
      }
    }
    function m(_, L) {
      if (!t.active) return;
      _.preventDefault(), _.stopPropagation();
      const b = 12, F = 160, S = 280, N = Math.min(window.innerWidth - F - b, Math.max(b, _.clientX)), R = Math.min(window.innerHeight - S - b, Math.max(b, _.clientY));
      n.x = N, n.y = R, n.fullName = L.fullName, n.folders = [...L.folders || (L.folder ? [L.folder] : [])], n.hasRemark = !!L.customRemark, n.url = L.url, n.visible = !0, a.value = null, r.value = N > window.innerWidth - 380;
    }
    function l(_, L) {
      m(L, _), a.value = "folder";
    }
    function w() {
      n.visible = !1, a.value = null;
    }
    function T(_) {
      n.folders.includes(_) ? n.folders = n.folders.filter((L) => L !== _) : n.folders.push(_), et.toggleRepoList(n.fullName, _);
    }
    function x() {
      n.folders = [], et.clearRepoLists(n.fullName), w();
    }
    function c(_) {
      if (!t.active) return;
      const L = typeof _ == "string" ? _ : _?.fullName || n.fullName;
      w(), Mi(L);
    }
    function y() {
      if (!t.active) return;
      const _ = n.fullName;
      w(), Mi(_, !0);
    }
    async function v() {
      const _ = n.url;
      if (w(), _ && t.active)
        try {
          await navigator.clipboard.writeText(_);
        } catch {
        }
    }
    function M() {
      const _ = et.findRepository(n.fullName);
      w(), _ && pa.open({
        fullName: _.full_name,
        description: _.description || "",
        stars: _.stargazers_count,
        language: _.language || void 0,
        updated: _.updated_at
      });
    }
    function p() {
      n.url && window.open(n.url, "_blank", "noreferrer"), w();
    }
    async function $() {
      const _ = et.findRepository(n.fullName);
      if (!_) {
        w();
        return;
      }
      w(), await et.confirmUnstarRepository(_);
    }
    function P(_) {
      const L = _.target;
      L?.closest(".gh-repo-context-menu") || L?.closest(".gh-inline-remark-box") || w();
    }
    function k(_) {
      _.key === "Escape" && n.visible && w();
    }
    Ke(() => t.active, (_) => {
      window.removeEventListener("pointerdown", P), window.removeEventListener("keydown", k), w(), _ && (window.addEventListener("pointerdown", P), window.addEventListener("keydown", k));
    }, { immediate: !0 }), ct(() => {
      window.removeEventListener("pointerdown", P), window.removeEventListener("keydown", k);
    });
    function A(_, L) {
      const b = _.target;
      if (b instanceof Element && b.closest("button,a,input,textarea,select,[contenteditable='true']")) {
        _.preventDefault();
        return;
      }
      Lt.startDrag(L, _);
    }
    const C = z(() => {
      if (Ce.cards.length > 0) return !1;
      const _ = Ca.actionText || "";
      return !!(_.includes("正在读取") || _.includes("正在加载") || _.includes("正在统计") || _.includes("正在同步"));
    });
    return (_, L) => (u(), f(oe, null, [
      s(J).message ? (u(), f("p", pp, g(s(J).repo ? `${s(J).repo}：` : "") + g(s(J).message), 1)) : D("", !0),
      o.value ? (u(), f("section", hp, [
        i("p", null, "备注草稿：" + g(s(J).repo) + "（仓库不在当前列表中，草稿仍保留）", 1),
        W(Li, {
          active: t.active
        }, null, 8, ["active"])
      ])) : D("", !0),
      s(Ce).searchMessage ? (u(), f("div", fp, [
        i("span", gp, g(s(Ce).searchMessage), 1),
        i("button", {
          type: "button",
          class: "gh-tab",
          style: { padding: "2px 8px", "font-size": "11px", "margin-left": "8px" },
          onClick: L[0] || (L[0] = (b) => s(Lt).resetSearch())
        }, "清空搜索")
      ])) : D("", !0),
      C.value ? (u(), f("div", vp, [...L[16] || (L[16] = [
        i("div", {
          class: "gh-spinner",
          "aria-hidden": "true"
        }, null, -1),
        i("span", { class: "gh-loading-label" }, "正在读取 GitHub 仓库列表中…", -1)
      ])])) : s(Ce).emptyMessage ? (u(), f("p", yp, g(s(Ce).emptyMessage), 1)) : D("", !0),
      s(Ce).cards.length ? (u(), f("div", {
        key: 5,
        class: K(["repos gh-grid", { "gh-batch-active": s(Ce).batchMode }])
      }, [
        (u(!0), f(oe, null, we(s(Ce).cards, (b) => (u(), f("article", {
          key: b.fullName,
          class: K(["repo gh-card", { selected: b.selected }]),
          "data-repo-name": b.fullName,
          draggable: "true",
          onClick: (F) => d(F, b),
          onContextmenu: (F) => m(F, b),
          onDragstart: (F) => A(F, b.fullName)
        }, [
          i("button", {
            class: "fo-card-more",
            type: "button",
            "aria-label": "更多操作",
            title: "更多操作",
            onClick: Z((F) => m(F, b), ["stop"])
          }, "⋮", 8, bp),
          i("div", kp, [
            i("label", {
              class: "gh-card-hole",
              title: "点击勾选此仓库",
              onClick: L[1] || (L[1] = Z(() => {
              }, ["stop"]))
            }, [
              i("input", {
                class: "gh-card-checkbox",
                type: "checkbox",
                checked: b.selected,
                onChange: (F) => s(Lt).setSelection(b.fullName, F.target.checked)
              }, null, 40, _p),
              L[17] || (L[17] = i("span", { class: "gh-hole-inner" }, null, -1))
            ]),
            i("img", {
              class: "gh-owner-avatar",
              src: b.avatarUrl || "assets/github-star.svg",
              alt: "",
              loading: "lazy",
              referrerpolicy: "no-referrer",
              onError: L[2] || (L[2] = (F) => F.target.src = "assets/github-star.svg")
            }, null, 40, xp),
            i("a", {
              href: b.url,
              target: "_blank",
              rel: "noreferrer",
              class: "name",
              title: b.fullName
            }, [
              i("span", Sp, g(b.owner) + "/", 1),
              Ye(g(b.name), 1)
            ], 8, Cp)
          ]),
          i("div", Tp, [
            i("div", $p, [
              b.folders && b.folders.length ? (u(!0), f(oe, { key: 0 }, we(b.folders, (F) => (u(), f("span", {
                key: F,
                class: "gh-badge-folder",
                title: `本地分组：${F}（点击管理所属列表）`,
                onClick: Z((S) => l(b, S), ["stop"])
              }, " 📁 " + g(F), 9, Mp))), 128)) : (u(), f("span", {
                key: 1,
                class: "gh-badge-folder uncat",
                title: "未分类（点击加入 本地分组）",
                onClick: Z((F) => l(b, F), ["stop"])
              }, " ＋ 未分类 ", 8, Ip)),
              s(J).repo === b.fullName ? (u(), ee(Li, {
                key: 2,
                active: t.active
              }, null, 8, ["active"])) : b.customRemark ? (u(), f("span", {
                key: 3,
                class: "gh-badge-remark",
                title: `备注：${b.customRemark}（点击就地修改）`,
                onClick: Z((F) => c(b), ["stop"])
              }, [
                L[18] || (L[18] = i("span", { class: "gh-badge-remark-icon" }, "💬", -1)),
                i("span", Ep, g(b.customRemark), 1)
              ], 8, Lp)) : D("", !0)
            ]),
            b.descriptionKind === "analyzing" ? (u(), f("p", Ap, [...L[19] || (L[19] = [
              i("span", { class: "gh-ai-sparkle" }, "✨", -1),
              Ye(" 正在使用 AI 分析仓库并提炼中文介绍…", -1)
            ])])) : b.descriptionKind === "ai" ? (u(), f("p", Bp, [
              L[20] || (L[20] = i("span", { class: "gh-ai-tag-flag" }, "🤖", -1)),
              Ye(g(b.description), 1)
            ])) : b.descriptionKind === "plain" ? (u(), f("p", {
              key: 2,
              class: "desc",
              title: b.description
            }, g(b.description), 9, Pp)) : (u(), f("p", Op, "暂无描述"))
          ]),
          i("div", Dp, [
            i("span", Rp, "★ " + g(b.stars), 1),
            b.language ? (u(), f("span", Fp, g(b.language), 1)) : D("", !0),
            b.updated ? (u(), f("span", Np, "更新 " + g(b.updated), 1)) : D("", !0)
          ])
        ], 42, wp))), 128))
      ], 2)) : D("", !0),
      s(Ce).totalPages > 1 ? (u(), f("div", Wp, [
        i("button", {
          class: "gh-page-btn",
          type: "button",
          disabled: s(Ce).page <= 1,
          onClick: L[3] || (L[3] = (b) => s(Lt).changePage(s(Ce).page - 1))
        }, "‹ 上一页", 8, Hp),
        i("span", zp, g(s(Ce).page) + " / " + g(s(Ce).totalPages) + " · 共 " + g(s(Ce).totalItems) + " 个" + g(s(Ce).serverPaged ? ` · 已加载 ${s(Ce).loadedItems}` : ""), 1),
        i("button", {
          class: "gh-page-btn",
          type: "button",
          disabled: s(Ce).page >= s(Ce).totalPages,
          onClick: L[4] || (L[4] = (b) => s(Lt).changePage(s(Ce).page + 1))
        }, "下一页 ›", 8, jp)
      ])) : D("", !0),
      (u(), ee(jt, { to: "body" }, [
        t.active && n.visible ? (u(), f("div", {
          key: 0,
          class: "fo-cover-context-menu gh-repo-context-menu",
          style: X({ left: `${n.x}px`, top: `${n.y}px` }),
          onClick: L[14] || (L[14] = Z(() => {
          }, ["stop"])),
          onContextmenu: L[15] || (L[15] = Z(() => {
          }, ["prevent"]))
        }, [
          i("div", {
            class: K(["gh-menu-has-sub", { "is-active": a.value === "folder" }]),
            onMouseenter: L[6] || (L[6] = (b) => a.value = "folder")
          }, [
            L[21] || (L[21] = i("button", {
              class: "fo-cover-menu-item with-sub-arrow",
              type: "button"
            }, [
              i("span", null, "📁 所属 本地分组"),
              i("span", { class: "sub-arrow" }, "›")
            ], -1)),
            i("div", {
              class: K(["gh-sub-flyout", { "flyout-left": r.value }]),
              onClick: L[5] || (L[5] = Z(() => {
              }, ["stop"]))
            }, [
              i("button", {
                class: K(["fo-cover-menu-item", { primary: n.folders.length === 0 }]),
                type: "button",
                onClick: x
              }, g(n.folders.length === 0 ? "✓ " : "  ") + "＋ 设为未分类（清空列表） ", 3),
              (u(!0), f(oe, null, we(s(et).cats, (b) => (u(), f("button", {
                key: b,
                class: K(["fo-cover-menu-item", { primary: n.folders.includes(b) }]),
                type: "button",
                onClick: (F) => T(b)
              }, g(n.folders.includes(b) ? "✓ " : "  ") + "📁 " + g(b), 11, Kp))), 128))
            ], 2)
          ], 34),
          i("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: L[7] || (L[7] = (b) => a.value = null),
            onClick: L[8] || (L[8] = (b) => c())
          }, " ✏️ 编辑备注… ", 32),
          i("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: L[9] || (L[9] = (b) => a.value = null),
            onClick: M
          }, " 创建任务 ", 32),
          n.hasRemark ? (u(), f("button", {
            key: 0,
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: L[10] || (L[10] = (b) => a.value = null),
            onClick: y
          }, " 🗑️ 清除备注 ", 32)) : D("", !0),
          i("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: L[11] || (L[11] = (b) => a.value = null),
            onClick: v
          }, " 📋 复制仓库链接 ", 32),
          i("button", {
            class: "fo-cover-menu-item",
            type: "button",
            onMouseenter: L[12] || (L[12] = (b) => a.value = null),
            onClick: p
          }, " ↗ 在 GitHub 打开 ", 32),
          i("button", {
            class: "fo-cover-menu-item danger",
            type: "button",
            onMouseenter: L[13] || (L[13] = (b) => a.value = null),
            onClick: $
          }, " ⭐ 取消 Star ", 32)
        ], 36)) : D("", !0)
      ]))
    ], 64));
  }
}), Gp = /* @__PURE__ */ Re(Vp, [["__scopeId", "data-v-779e37c6"]]), Up = { class: "gh-batch-bar-left" }, qp = { class: "gh-batch-count-tip" }, Yp = { id: "gh-batch-selected-count" }, Xp = {
  key: 0,
  "aria-label": "批量归属列表确认"
}, Jp = ["disabled"], Zp = ["disabled"], Qp = { class: "gh-batch-bar-right" }, eh = ["disabled"], th = ["disabled"], oh = ["disabled"], nh = /* @__PURE__ */ he({
  __name: "GitHubBatchBar",
  props: {
    active: { type: Boolean, default: !0 }
  },
  setup(e) {
    const t = e, o = zt(), n = H(null), a = z(() => {
      const m = [
        { value: "", label: "未分类（清空所选仓库的所有列表所属）", icon: "🌐" }
      ];
      return Sa.folders.filter((l) => l.kind === "custom").forEach((l) => {
        m.push({ value: l.title, label: l.title, icon: "📁" });
      }), m;
    });
    function r() {
      t.active && (o.value = et.prepareBatchMove(), n.value = null);
    }
    async function d() {
      const m = o.value, l = n.value;
      if (!t.active || !m || l === null || Yt.busy) return;
      await m.submit(l) && o.value === m && (o.value = void 0);
    }
    return Ke(() => t.active && Pt.active, (m) => {
      m || (o.value = void 0);
    }), (m, l) => (u(), f(oe, null, [
      i("div", Up, [
        i("button", {
          type: "button",
          class: "gh-batch-action-btn",
          id: "gh-batch-select-all-btn",
          onClick: l[0] || (l[0] = (w) => s(Bo).toggleSelectAll())
        }, g(s(Pt).allSelected ? "取消全选" : "全选"), 1),
        i("span", qp, [
          l[5] || (l[5] = Ye("已选择 ", -1)),
          i("b", Yp, g(s(Pt).selectedCount), 1),
          l[6] || (l[6] = Ye(" 项", -1))
        ])
      ]),
      o.value ? (u(), f("section", Xp, [
        i("p", null, "仅操作打开选择器时的 " + g(o.value.names.length) + " 个仓库；后来勾选的仓库不加入。", 1),
        i("details", null, [
          l[7] || (l[7] = i("summary", null, "查看本次仓库清单", -1)),
          i("ul", null, [
            (u(!0), f(oe, null, we(o.value.names, (w) => (u(), f("li", { key: w }, g(w), 1))), 128))
          ])
        ]),
        W(Ni, {
          "model-value": n.value ?? "",
          options: a.value,
          disabled: s(Yt).busy,
          placeholder: "请选择目标列表",
          size: "sm",
          style: { "max-width": "260px" },
          "onUpdate:modelValue": l[1] || (l[1] = (w) => n.value = String(w))
        }, null, 8, ["model-value", "options", "disabled"]),
        i("button", {
          type: "button",
          disabled: !t.active || s(Yt).busy || n.value === null,
          onClick: d
        }, "确认加入列表", 8, Jp),
        i("button", {
          type: "button",
          disabled: s(Yt).busy,
          onClick: l[2] || (l[2] = (w) => o.value = void 0)
        }, "取消", 8, Zp)
      ])) : D("", !0),
      i("div", Qp, [
        i("button", {
          type: "button",
          class: "gh-batch-action-btn",
          id: "gh-batch-move-btn",
          disabled: !t.active || s(Yt).busy || s(Pt).selectedCount === 0,
          title: "固定当前选择，批量加入所选本地分组",
          onClick: r
        }, " 📁 归入本地分组 ", 8, eh),
        i("button", {
          type: "button",
          class: "gh-batch-action-btn",
          id: "gh-batch-ai-btn",
          disabled: s(Pt).selectedCount === 0,
          title: "批量使用 AI 生成中文介绍",
          onClick: l[3] || (l[3] = (w) => s(Bo).analyzeAi())
        }, " ✨ 批量 AI 分析 ", 8, th),
        i("button", {
          type: "button",
          class: "gh-batch-action-btn danger",
          id: "gh-batch-unstar-btn",
          disabled: s(Pt).selectedCount === 0,
          title: "从 GitHub 批量取消 Star 收藏",
          onClick: l[4] || (l[4] = (w) => s(Bo).unstar())
        }, " 🗑 取消收藏 ", 8, oh)
      ])
    ], 64));
  }
}), ih = te(() => import("./GitHubWorkspaceCard-PcmrmiIw.js")), sh = te(() => import("./TabManagerPanel-05EUrRIJ.js")), ah = te(() => import("./BookmarkNoteMenu-7GdjVCjW.js")), rh = te(() => import("./BookmarkPanel-DCCK5amv.js")), lh = te(() => import("./SettingsDialog-d2mLAcsX.js")), ch = te(() => import("./SettingsView-CdT77Bx-.js").then((e) => e.S)), dh = te(() => Promise.resolve().then(() => kc)), uh = te(() => import("./BiliTheaterDialog-C8TnModo.js")), mh = te(() => import("./BiliMiniPlayer-AfpNuxcl.js")), ph = te(() => import("./BiliMessagePanel-CEmIedFZ.js")), hh = te(() => import("./BilibiliWorkspace-CjronemP.js")), fh = te(() => import("./AihotFeed-Cw5yXIKQ.js")), gh = te(() => import("./GitHubTrending-BBPs-H5e.js")), vh = te(() => import("./AihotViewer-DMCKbY9e.js")), yh = te(() => import("./NavWheelOverlay-CQPHt9qU.js")), wh = te(() => import("./StandaloneHost-CmOlMBLF.js"));
function le(e, t, o, n) {
  t.spaOwned && document.getElementById("vue-spa-root") || t.id !== "github-workspace" && t.id.startsWith("github-") && document.getElementById("vue-github-workspace-root") || e.register({
    id: t.id,
    title: t.title,
    order: t.order,
    eager: !0,
    roots: [t.root],
    capabilities: t.capabilities,
    mount: ({ getRoot: a }) => {
      const r = a(t.root);
      if (!r) return;
      if (document.getElementById("vue-spa-root") && t.id !== "spa-app")
        return n?.setMounted?.(!0), () => {
          n?.setMounted?.(!1);
        };
      const d = r.innerHTML, m = Fn(o);
      m.config.errorHandler = (l, w, T) => {
        console.error(`LogicWeaver Vue feature failed: ${t.id} (${T})`, l), r.dataset.vueError = "1";
      };
      try {
        m.mount(r), n?.setMounted?.(!0);
      } catch (l) {
        throw n?.setMounted?.(!1), r.innerHTML = d, l;
      }
      return () => {
        n?.setMounted?.(!1), m.unmount();
      };
    }
  });
}
function bh(e) {
  e.register({
    id: "intro",
    title: "启动动画",
    order: 10,
    eager: !0,
    roots: ["endfield-loader"],
    capabilities: ["ui:intro", "boot:progress"],
    mount: () => {
      const t = document.getElementById("endfield-loader");
      if (!yt.enabled) {
        t?.remove(), document.body.classList.remove("is-starting");
        return;
      }
      if (!t) return;
      const o = Fn(ep);
      let n = !1;
      const a = () => {
        e.stop("intro");
      };
      window.addEventListener("logicweaver:intro-complete", a, { once: !0 }), o.mount(t);
      const r = window.setTimeout(() => {
        yt.finish("基础界面已就绪，在线服务继续后台加载", !0), window.setTimeout(() => {
          n || (a(), t?.remove(), document.body.classList.remove("is-starting"));
        }, 600);
      }, 8e3);
      return () => {
        n || (n = !0, clearTimeout(r), window.removeEventListener("logicweaver:intro-complete", a), o.unmount(), t.remove(), document.body.classList.remove("is-starting"));
      };
    }
  }), le(e, { id: "spa-app", title: "纯血 SPA 单根调度器", order: 15, root: "vue-spa-root", capabilities: ["ui:spa-root", "workspace:keepalive"] }, Vm), document.getElementById("vue-spa-root") || le(e, { id: "bili-companions", title: "b站伴随窗口", order: 19, root: "vue-bili-companions-root", capabilities: ["ui:dock-companion"] }, wh), le(e, { id: "notifications", title: "通知中心", order: 20, root: "vue-notification-root", capabilities: ["ui:toast", "notification:dedupe"] }, fs), le(e, { id: "profile-menu", title: "头像右键菜单", order: 21, root: "bili-profile-menu", capabilities: ["ui:profile-menu", "profile:actions"] }, vs, uo), le(e, { id: "mac-dock", title: "底部快捷应用 Dock 栏", order: 23, root: "mac-dock", capabilities: ["ui:mac-dock", "dock:navigate"] }, hs, gt), le(e, { id: "hero-clock", title: "首屏中央时钟", order: 26, root: "hero-clock", capabilities: ["ui:hero-clock", "clock:read"] }, ns), le(e, { id: "search-box", title: "首屏搜索框", order: 27, root: "search", capabilities: ["ui:search-box", "search:actions"] }, Ai), le(e, { id: "home-music", title: "首屏音乐播放器", order: 28, root: "task-thread-home", capabilities: ["ui:home-music", "music:playback"] }, is, st), le(e, { id: "launcher-groups", title: "首页书签看板", order: 29, root: "launcher-groups", capabilities: ["ui:launcher-groups", "launcher:navigate"] }, ps), le(e, { id: "weather-widget", title: "首屏天气小部件", order: 39, root: "weather-body", capabilities: ["ui:weather-widget", "weather:read"] }, ts), le(e, { id: "github-workspace", title: "GitHub 独立页 Vue 工作台", order: 49, root: "vue-github-workspace-root", capabilities: ["ui:github-workspace"] }, ih), le(e, { id: "github-status", title: "GitHub 同步状态", order: 50, root: "vue-github-status-root", capabilities: ["ui:github-status", "github:sync-read"] }, rp, Ta), le(e, { id: "github-folders", title: "GitHub 文件夹导航", order: 55, root: "gh-folder-list", capabilities: ["ui:github-folders", "github:categorize-drop"] }, ha, $a), le(e, { id: "github-hero", title: "GitHub 分类摘要", order: 56, root: "gh-hero", capabilities: ["ui:github-summary", "github:actions"] }, fa, Ma), le(e, { id: "github-repositories", title: "GitHub 仓库列表", order: 57, root: "vue-github-repositories-root", capabilities: ["ui:github-repositories", "github:repository-actions", "github:paging"] }, Gp, Lt), le(e, { id: "github-batch-bar", title: "GitHub Star 批量操作工具栏", order: 58, root: "gh-batch-bar", capabilities: ["ui:github-batch-bar", "github:batch-actions"] }, nh, Bo), le(e, { id: "tab-manager", spaOwned: !0, title: "独立标签页管理", order: 71, root: "vue-tab-manager-root", capabilities: ["ui:tab-manager", "tabs:explicit"] }, sh, Gi), le(e, { id: "bookmark-menu", title: "书签上下文操作与备注菜单", order: 72, root: "vue-bookmark-menu-root", capabilities: ["ui:bookmark-menu", "bookmark:edit"] }, ah, Dn), le(e, { id: "bookmark-panel", title: "浏览器书签侧边滑动视窗", order: 77, root: "vue-bookmark-panel-root", capabilities: ["ui:bookmark-panel", "bookmarks:panel"] }, rh, On), le(e, { id: "settings-page", title: "独立设置页 Vue 工作台", order: 79, root: "vue-options-root", capabilities: ["ui:settings-page"] }, ch), le(e, { id: "settings-dialog", title: "全局设置中心视窗", order: 80, root: "vue-settings-dialog-root", capabilities: ["ui:settings-dialog", "settings:manage"] }, lh, kt), le(e, { id: "clock-settings-menu", spaOwned: !0, title: "中央时钟偏好配置菜单", order: 82, root: "vue-clock-settings-root", capabilities: ["ui:clock-settings", "clock:preference-edit"] }, dh, pe), le(e, { id: "bili-theater-dialog", title: "Bilibili 沉浸剧场与评论区弹窗", order: 85, root: "vue-bili-theater-root", capabilities: ["ui:bili-theater", "bili:playback"] }, uh, Hn), le(e, { id: "bili-mini-player", title: "Bilibili 悬浮迷你播放器", order: 85, root: "vue-bili-mini-player-root", capabilities: ["ui:bili-mini-player", "bili:playback"] }, mh), le(e, { id: "aihot-viewer", spaOwned: !0, title: "AI HOT 资讯文章阅读器", order: 88, root: "vue-aihot-viewer-root", capabilities: ["ui:aihot-viewer", "viewer:aihot"] }, vh, Wi), le(e, { id: "nav-wheel", title: "辐射状快捷动作轮盘与悬浮球", order: 95, root: "vue-nav-wheel-root", capabilities: ["ui:nav-wheel", "nav:radial-menu"] }, yh, Te), le(e, { id: "bili-message-panel", spaOwned: !0, title: "Bilibili 消息与互动通知中心", order: 102, root: "vue-bili-message-panel-root", capabilities: ["ui:bili-message-panel", "bili:messages"] }, ph, Dt), le(e, { id: "bili-favorites", spaOwned: !0, title: "b站插件 Vue 外壳", order: 110, root: "vue-bili-favorites-root", capabilities: ["ui:bili-favorites-shell", "bilibili:favorites"] }, hh, Ri), le(e, { id: "aihot-feed", spaOwned: !0, title: "AI HOT 资讯流全功能聚合看板", order: 112, root: "vue-aihot-root", capabilities: ["ui:aihot-feed", "aihot:aggregate"] }, fh, Fi), le(e, { id: "github-trending", spaOwned: !0, title: "GitHub 趋势榜与热门流", order: 114, root: "vue-github-trending-root", capabilities: ["ui:github-trending", "github:trending"] }, gh, ga);
}
As();
Bs();
Ps();
const qn = Aa(zn);
ar();
rr(zn);
bh(qn);
(async () => {
  document.getElementById("vue-bili-favorites-root") && !document.getElementById("vue-spa-root") && await import("./bilibili-channel.service-B2i5InwE.js"), await Da(), await qn.startEager(), yt.notifyBootReady(), setTimeout(() => {
    Ei.loadBookmarks();
  }, 60);
})().catch((e) => console.error("[LogicWeaver] 页面启动失败", e));
window.addEventListener("pagehide", () => {
  qn.stopAll();
}, { once: !0 });
export {
  ud as A,
  $t as B,
  ld as C,
  ds as D,
  tf as E,
  ef as F,
  hd as G,
  ss as H,
  md as I,
  fd as J,
  gd as K,
  to as L,
  En as M,
  hn as N,
  Fo as O,
  ke as P,
  of as Q,
  Ti as R,
  Ne as S,
  es as T,
  zn as U,
  it as V,
  qa as W,
  ep as _,
  Gi as a,
  cs as b,
  us as c,
  q as d,
  em as e,
  at as f,
  Te as g,
  ym as h,
  je as i,
  Qt as j,
  j as k,
  G as l,
  Qe as m,
  ms as n,
  V as o,
  pe as p,
  ao as q,
  ae as r,
  kt as s,
  Do as t,
  Rd as u,
  rd as v,
  nf as w,
  Gn as x,
  ro as y,
  pd as z
};
