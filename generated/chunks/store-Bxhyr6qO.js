import { s as $, a as v } from "./history-contract-DZ4kPpbK.js";
import { r as I, a as x } from "./vendor-vue-CDQTI_pw.js";
const i = I([]), a = /* @__PURE__ */ new Map(), b = {
  bili: { name: "哔哩哔哩", icon: "assets/bilibili.svg", action: "查看消息" },
  fetch: { name: "tab-project", icon: "assets/icon-48.png", action: "" }
};
function l(t) {
  const e = i.find((n) => n.id === t);
  !e || e.closing || (e.closing = !0, window.setTimeout(() => {
    const n = i.findIndex((c) => c.id === t);
    n >= 0 && i.splice(n, 1);
  }, 260));
}
function A() {
  for (const t of i) l(t.id);
}
function p(t) {
  if (!t) return null;
  const e = t.appType || "fetch", n = b[e] || b.fetch, c = String(t.title || "新消息通知"), s = String(t.subtitle || ""), f = String(t.message || ""), w = $(t.target) || (e === "bili" ? v(`${c} ${s} ${f}`) : void 0), d = Math.max(500, Number(t.duration) || 7e3), r = String(t.id || `${e}_${c}_${s}_${f}`).trim(), g = Date.now();
  for (const [o, S] of a)
    g - S > 3e4 && a.delete(o);
  const y = t.id ? 200 : d <= 4e3 ? 1200 : 3e3, m = a.get(r);
  if (m && g - m < y || i.some((o) => o.fingerprint === r && !o.closing)) return null;
  a.set(r, g);
  const u = `toast_${crypto.randomUUID()}`, T = {
    id: u,
    fingerprint: r,
    appType: e,
    appName: String(t.appName || n.name),
    icon: String(t.icon || n.icon),
    title: c,
    subtitle: s,
    message: f,
    actionLabel: t.actionLabel === void 0 ? n.action : String(t.actionLabel || ""),
    showActions: t.showActions !== !1,
    duration: d,
    onClick: typeof t.onClick == "function" ? t.onClick : null,
    closing: !1,
    historyId: t.historyId,
    target: w
  };
  i.push(T);
  const h = i.filter((o) => !o.closing);
  return h.length > 5 && l(h[0].id), Object.freeze({ id: u, close: () => l(u) });
}
function L(t, e, n = "", c = "assets/logo.png", s = 3200) {
  return p({ appType: "fetch", appName: t, title: e, subtitle: n, icon: c, duration: s, showActions: !1, actionLabel: "" });
}
const C = x(i), j = Object.freeze({
  show: p,
  fetch: L,
  close: l,
  clear: A,
  get size() {
    return i.filter((t) => !t.closing).length;
  }
});
export {
  C as a,
  j as n
};
