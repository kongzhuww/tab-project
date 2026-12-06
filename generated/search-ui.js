import { d as V, w as $, b as x, n as w, o as M, e as p, f as g, l as k, i as o, t as c, q as I, m as N, j as T, u as S, y as Q, F as q, E as F, s as y, x as l, c as P } from "./chunks/vendor-vue-DOKIb4WN.js";
import { i as j, k as A, s as H, t as K, S as O, j as R, q as U } from "./chunks/drawer-store-DqG4xkyB.js";
import { e as Y } from "./chunks/_plugin-vue_export-helper-ChBdJx0p.js";
const z = {
  key: 0,
  id: "hero-background-media",
  class: "quick-wallpaper",
  "aria-hidden": "true"
}, G = { class: "sub-newtab-center" }, J = { class: "hero-clock" }, X = { id: "greeting" }, Z = {
  id: "clock",
  class: "clock"
}, ee = { id: "secs" }, ae = {
  id: "date",
  class: "date"
}, te = /* @__PURE__ */ V({
  __name: "SearchLauncher",
  setup(oe) {
    const D = F(() => import("./chunks/InPageSideDrawer-BYBYkpCU.js")), b = j(() => R.isOpen);
    let h;
    const a = y(/* @__PURE__ */ new Date());
    let m = 0;
    const t = y(!0);
    let r = !1, d = 0;
    async function s(e) {
      const n = ++d;
      if (!e) return;
      await w();
      const { WallpaperService: i } = await import("./chunks/wallpaper.service-ZSwsuQ50.js").then((E) => E.w);
      r && t.value && n === d && await i.initWallpaper({ fallbackWhenNone: !0 });
    }
    function v(e, n) {
      if (n !== "local") return;
      e.showQuickSearchWallpaper && (t.value = e.showQuickSearchWallpaper.newValue !== !1);
      const i = e.heroBackground?.newValue;
      t.value && (i === "none" || i?.type === "none") && s(!0);
    }
    $(t, (e) => {
      r && s(e);
    });
    const C = l(() => {
      const e = a.value.getHours();
      return e >= 5 && e < 9 ? "早上好" : e >= 9 && e < 12 ? "上午好" : e >= 12 && e < 14 ? "中午好" : e >= 14 && e < 18 ? "下午好" : e >= 18 && e < 23 ? "晚上好" : e >= 23 || e < 5 ? "夜深了" : "你好";
    }), W = l(() => `${String(a.value.getHours()).padStart(2, "0")}:${String(a.value.getMinutes()).padStart(2, "0")}`), L = l(() => `:${String(a.value.getSeconds()).padStart(2, "0")}`), B = l(() => `${a.value.getFullYear()}年${a.value.getMonth() + 1}月${a.value.getDate()}日 · ${["周日", "周一", "周二", "周三", "周四", "周五", "周六"][a.value.getDay()]}`);
    function u() {
      document.hidden || (a.value = /* @__PURE__ */ new Date());
    }
    function f(e) {
      e.altKey && e.key.toLowerCase() === "h" && (e.preventDefault(), location.href = "newtab.html");
    }
    return x(() => {
      r = !0, h = A(), typeof chrome < "u" && chrome.storage?.local ? (chrome.storage.onChanged.addListener(v), chrome.storage.local.get("showQuickSearchWallpaper").then((e) => {
        r && (t.value = e.showQuickSearchWallpaper !== !1, t.value && s(!0));
      })) : s(!0), m = window.setInterval(u, 1e3), document.addEventListener("visibilitychange", u), window.addEventListener("keydown", f), w(() => {
        H.focus();
      });
    }), M(() => {
      r = !1, h?.(), K.close(), d++, typeof chrome < "u" && chrome.storage?.onChanged && chrome.storage.onChanged.removeListener(v), clearInterval(m), document.removeEventListener("visibilitychange", u), window.removeEventListener("keydown", f);
    }), (e, n) => (p(), g(q, null, [
      t.value ? (p(), g("div", z)) : k("", !0),
      o("div", G, [
        o("div", J, [
          o("p", X, c(C.value), 1),
          o("p", Z, [
            I(c(W.value), 1),
            o("span", ee, c(L.value), 1)
          ]),
          o("p", ae, c(B.value), 1)
        ]),
        o("form", {
          id: "search",
          class: "search",
          onSubmit: n[0] || (n[0] = N(() => {
          }, ["prevent"]))
        }, [
          T(O)
        ], 32)
      ]),
      S(b) ? (p(), Q(S(D), { key: 1 })) : k("", !0)
    ], 64));
  }
});
U();
Y();
const _ = document.getElementById("vue-search-launcher-root");
_ && P(te).mount(_);
