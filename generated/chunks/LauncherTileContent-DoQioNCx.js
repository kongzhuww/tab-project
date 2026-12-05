import { d as q, w as V, o as Z, b as v, e as w, n as ee, t as A, g as W, x as R, F as M, k as te, f as N, l as ne, y as ae, m as z, L as oe } from "./vendor-vue-F3c1IavX.js";
import { _ as G } from "./_plugin-vue_export-helper-BHnenOGm.js";
const b = "launcherIconCache", ce = 480, re = 18e5, le = 120 * 1024, g = /* @__PURE__ */ new Map(), y = /* @__PURE__ */ new Set();
let d = {}, P = !1;
const T = /* @__PURE__ */ new Set();
let B = null;
function $(n) {
  try {
    return new URL(n).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}
function se() {
  if (!P) {
    if (P = !0, typeof window < "u" && window.launcherIconCache) {
      d = { ...window.launcherIconCache };
      return;
    }
    if (typeof chrome < "u" && chrome.storage?.local?.get)
      try {
        chrome.storage.local.get(b, (n) => {
          n?.[b] && typeof n[b] == "object" && (d = { ...n[b], ...d }, typeof window < "u" && (window.launcherIconCache = d));
        });
      } catch {
      }
  }
}
function x() {
  B && clearTimeout(B), B = setTimeout(() => {
    let n = 0;
    const a = Object.entries(d).sort((l, s) => Number(s[1]?.savedAt || 0) - Number(l[1]?.savedAt || 0)).filter(([, l]) => {
      const s = String(l?.dataUrl || "").length;
      return !s || n + s > re ? !1 : (n += s, !0);
    }).slice(0, ce), c = {};
    for (const [l, s] of a) c[l] = s;
    d = c, typeof window < "u" && (window.launcherIconCache = c);
    try {
      chrome?.storage?.local?.set?.({ [b]: c });
    } catch {
    }
  }, 1200);
}
function Y(n) {
  se();
  const a = $(n);
  return a && d[a]?.dataUrl || null;
}
function ie(n) {
  const a = $(n);
  a && d[a] && (delete d[a], x());
}
async function ue(n, a, c) {
  const l = $(n);
  if (!(!l || !a || a.startsWith("data:") || T.has(l))) {
    T.add(l);
    try {
      let s = "";
      if (c && c.naturalWidth && c.naturalHeight)
        try {
          const o = document.createElement("canvas"), u = Math.min(64, c.naturalWidth), k = Math.min(64, c.naturalHeight);
          o.width = u, o.height = k;
          const p = o.getContext("2d");
          p && (p.drawImage(c, 0, 0, u, k), s = o.toDataURL("image/png"));
        } catch {
        }
      if (s && s.startsWith("data:image/")) {
        d[l] = { dataUrl: s, savedAt: Date.now() }, x();
        return;
      }
      if (!a.startsWith("chrome-extension:"))
        try {
          const o = await fetch(a, { credentials: "omit", cache: "force-cache" });
          if (o.ok) {
            const u = await o.blob();
            if (u.size && u.size <= le && /^image\//i.test(u.type || "")) {
              const k = await new Promise((p, D) => {
                const i = new FileReader();
                i.onload = () => p(String(i.result || "")), i.onerror = () => D(i.error), i.readAsDataURL(u);
              });
              if (k && k.startsWith("data:image/")) {
                d[l] = { dataUrl: k, savedAt: Date.now() }, x();
                return;
              }
            }
          }
        } catch {
        }
      /^https?:\/\//i.test(a) && (d[l] = { dataUrl: a, savedAt: Date.now() }, x());
    } catch {
    } finally {
      T.delete(l);
    }
  }
}
function de(n, a) {
  for (g.delete(n), g.set(n, a), y.delete(a), y.add(a); g.size > 512; )
    g.delete(g.keys().next().value);
  for (; y.size > 512; )
    y.delete(y.values().next().value);
}
const he = {
  key: 0,
  class: "launcher-fallback"
}, fe = ["src"], L = "lw_resolved_icon:", H = 400, me = /* @__PURE__ */ q({
  __name: "LauncherFavicon",
  props: {
    link: {},
    mini: { type: Boolean, default: !1 }
  },
  setup(n) {
    function a(e) {
      try {
        const t = [];
        for (let r = 0; r < localStorage.length; r++) {
          const h = localStorage.key(r);
          h && h.startsWith(L) && t.push(h);
        }
        for (let r = 0; r < Math.min(e, t.length); r++)
          localStorage.removeItem(t[r]);
      } catch {
      }
    }
    function c(e) {
      try {
        return localStorage.getItem(L + e) || "";
      } catch {
        return "";
      }
    }
    function l(e, t) {
      const r = L + e;
      try {
        if (!(localStorage.getItem(r) !== null)) {
          let f = 0;
          for (let m = 0; m < localStorage.length; m++)
            localStorage.key(m)?.startsWith(L) && f++;
          f >= H && a(f - H + 1);
        }
        localStorage.setItem(r, t);
      } catch {
        a(Math.floor(H / 2));
        try {
          localStorage.setItem(r, t);
        } catch {
        }
      }
    }
    function s(e) {
      try {
        return localStorage.getItem("lw_sync_dataurl:" + e) || "";
      } catch {
        return "";
      }
    }
    const o = n;
    function u(e) {
      try {
        return new URL(e).hostname.replace(/^www\./, "");
      } catch {
        return e || "";
      }
    }
    function k(e) {
      try {
        return new URL(e).origin;
      } catch {
        return "";
      }
    }
    function p(e) {
      try {
        const t = window, r = typeof t.chrome < "u" ? t.chrome : globalThis.chrome;
        if (typeof r?.runtime?.getURL == "function")
          return r.runtime.getURL("_favicon/?pageUrl=" + encodeURIComponent(e) + "&size=64");
      } catch {
      }
      return "";
    }
    const D = W(() => {
      const e = o.link, t = (e.title || u(e.url)).trim();
      return t ? t.slice(0, 1).toUpperCase() : "🔗";
    }), i = R([]), I = R(0), S = R(!1), C = R(!1), U = W(() => C.value || I.value >= i.value.length ? "" : i.value[I.value] || "");
    function X() {
      const e = o.link;
      if (!e?.url) {
        i.value = [], C.value = !0, S.value = !1;
        return;
      }
      const t = [], r = s(e.url);
      r && t.push(r);
      const h = g.get(e.url) || c(e.url);
      h && !t.includes(h) && t.push(h);
      const f = (K) => K ? /google\.com\/s2\/favicons|icons\.duckduckgo\.com|unavatar\.io|icon\.horse/i.test(K) : !1;
      e.customIcon && !f(e.customIcon) && t.push(e.customIcon), e.icon && !f(e.icon) && t.push(e.icon);
      const m = p(e.url);
      m && !t.includes(m) && t.push(m);
      const O = Y(e.url);
      O && !t.includes(O) && t.push(O);
      const _ = k(e.url);
      _ && !_.startsWith("http://1.") && !_.startsWith("http://192.") && !_.startsWith("http://127.") && t.push(`${_}/favicon.ico`), e.customIcon && !f(e.customIcon) && t.unshift(e.customIcon);
      const E = [...new Set(t.filter(Boolean))];
      i.value = E, I.value = 0, C.value = E.length === 0;
      const F = E[0];
      F && (F.startsWith("data:") || y.has(F)) && (S.value = !0);
    }
    V(
      () => [o.link?.url, o.link?.icon, o.link?.customIcon],
      (e, t) => {
        t && e[0] === t[0] && e[1] === t[1] && e[2] === t[2] || X();
      },
      { immediate: !0 }
    ), Z(() => {
      i.value.length === 0 && X();
    });
    function J(e) {
      S.value = !0, C.value = !1;
      const t = U.value;
      if (t) {
        const r = y.has(t), h = g.get(o.link.url);
        de(o.link.url, t), h !== t && c(o.link.url) !== t && l(o.link.url, t);
        const f = e.target;
        if (!r && !t.startsWith("data:")) {
          const m = o.link.url;
          setTimeout(() => {
            ue(m, t, f?.getAttribute("src") === t ? f : null);
          }, 0);
        }
      }
    }
    function Q() {
      const e = U.value;
      if (e) {
        y.delete(e), g.get(o.link.url) === e && g.delete(o.link.url);
        try {
          localStorage.removeItem(L + o.link.url), localStorage.removeItem("lw_sync_dataurl:" + o.link.url);
        } catch {
        }
      }
      if (e && Y(o.link.url) === e && ie(o.link.url), I.value + 1 < i.value.length) {
        I.value += 1;
        const t = i.value[I.value];
        t && (t.startsWith("data:") || y.has(t)) && (S.value = !0);
      } else
        C.value = !0, S.value = !1;
    }
    return (e, t) => (v(), w("span", {
      class: ee(n.mini ? "launcher-folder-mini" : "launcher-favicon")
    }, [
      C.value || !U.value ? (v(), w("span", he, A(D.value), 1)) : (v(), w("img", {
        key: 1,
        src: U.value,
        alt: "",
        draggable: "false",
        referrerpolicy: "no-referrer",
        decoding: "async",
        style: { "pointer-events": "none", "user-select": "none" },
        onLoad: J,
        onError: Q
      }, null, 40, fe))
    ], 2));
  }
}), j = /* @__PURE__ */ G(me, [["__scopeId", "data-v-837f2a33"]]), ve = { class: "launcher-label launcher-title" }, ge = ["title"], ye = {
  key: 0,
  class: "launcher-folder-more"
}, ke = {
  key: 1,
  class: "empty-folder",
  "aria-hidden": "true"
}, we = { class: "launcher-folder-label launcher-title" }, pe = /* @__PURE__ */ q({
  __name: "LauncherTileContent",
  props: {
    link: {},
    folder: {},
    size: { default: "small" }
  },
  setup(n) {
    const a = n, c = W(() => a.size === "large" ? 9 : 4), l = W(() => a.folder?.preview.slice(0, a.folder.count > c.value ? c.value - 1 : c.value) || []);
    return (s, o) => n.link ? (v(), w(M, { key: 0 }, [
      te(j, { link: n.link }, null, 8, ["link"]),
      N("span", ve, A(n.link.title), 1)
    ], 64)) : n.folder ? (v(), w(M, { key: 1 }, [
      N("div", {
        class: "launcher-folder-preview",
        title: `打开${n.folder.title}`
      }, [
        (v(!0), w(M, null, ne(l.value, (u) => (v(), ae(j, {
          key: u.id,
          link: u,
          mini: !0
        }, null, 8, ["link"]))), 128)),
        n.folder.count > c.value ? (v(), w("span", ye, "+" + A(n.folder.count - (c.value - 1)), 1)) : z("", !0),
        l.value.length ? z("", !0) : (v(), w("span", ke, "📁")),
        oe(s.$slots, "default", {}, void 0, !0)
      ], 8, ge),
      N("span", we, A(n.folder.title), 1)
    ], 64)) : z("", !0);
  }
}), Se = /* @__PURE__ */ G(pe, [["__scopeId", "data-v-cb24cdb3"]]);
export {
  Se as L,
  j as a,
  Y as g
};
