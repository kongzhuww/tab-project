import { d as X, w as J, o as Q, f as h, g, q as Z, t as A, s as x, b as U, F as O, A as V, h as z, i as ee, l as te, j as N, K as ne } from "./vendor-vue-CDQTI_pw.js";
import { _ as Y } from "./_plugin-vue_export-helper-DUfK8-rK.js";
const L = "launcherIconCache", ae = 480, oe = 18e5, ce = 120 * 1024, f = /* @__PURE__ */ new Map(), v = /* @__PURE__ */ new Set();
let i = {}, K = !1;
const T = /* @__PURE__ */ new Set();
let B = null;
function H(a) {
  try {
    return new URL(a).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}
function re() {
  if (!K) {
    if (K = !0, typeof window < "u" && window.launcherIconCache) {
      i = { ...window.launcherIconCache };
      return;
    }
    if (typeof chrome < "u" && chrome.storage?.local?.get)
      try {
        chrome.storage.local.get(L, (a) => {
          a?.[L] && typeof a[L] == "object" && (i = { ...a[L], ...i }, typeof window < "u" && (window.launcherIconCache = i));
        });
      } catch {
      }
  }
}
function R() {
  B && clearTimeout(B), B = setTimeout(() => {
    let a = 0;
    const o = Object.entries(i).sort((r, n) => Number(n[1]?.savedAt || 0) - Number(r[1]?.savedAt || 0)).filter(([, r]) => {
      const n = String(r?.dataUrl || "").length;
      return !n || a + n > oe ? !1 : (a += n, !0);
    }).slice(0, ae), c = {};
    for (const [r, n] of o) c[r] = n;
    i = c, typeof window < "u" && (window.launcherIconCache = c);
    try {
      chrome?.storage?.local?.set?.({ [L]: c });
    } catch {
    }
  }, 1200);
}
function j(a) {
  re();
  const o = H(a);
  return o && i[o]?.dataUrl || null;
}
function le(a) {
  const o = H(a);
  o && i[o] && (delete i[o], R());
}
async function se(a, o, c) {
  const r = H(a);
  if (!(!r || !o || o.startsWith("data:") || T.has(r))) {
    T.add(r);
    try {
      let n = "";
      if (c && c.naturalWidth && c.naturalHeight)
        try {
          const u = document.createElement("canvas"), l = Math.min(64, c.naturalWidth), m = Math.min(64, c.naturalHeight);
          u.width = l, u.height = m;
          const y = u.getContext("2d");
          y && (y.drawImage(c, 0, 0, l, m), n = u.toDataURL("image/png"));
        } catch {
        }
      if (n && n.startsWith("data:image/")) {
        i[r] = { dataUrl: n, savedAt: Date.now() }, R();
        return;
      }
      if (!o.startsWith("chrome-extension:"))
        try {
          const u = await fetch(o, { credentials: "omit", cache: "force-cache" });
          if (u.ok) {
            const l = await u.blob();
            if (l.size && l.size <= ce && /^image\//i.test(l.type || "")) {
              const m = await new Promise((y, d) => {
                const s = new FileReader();
                s.onload = () => y(String(s.result || "")), s.onerror = () => d(s.error), s.readAsDataURL(l);
              });
              if (m && m.startsWith("data:image/")) {
                i[r] = { dataUrl: m, savedAt: Date.now() }, R();
                return;
              }
            }
          }
        } catch {
        }
      /^https?:\/\//i.test(o) && (i[r] = { dataUrl: o, savedAt: Date.now() }, R());
    } catch {
    } finally {
      T.delete(r);
    }
  }
}
function ie(a, o) {
  for (f.delete(a), f.set(a, o), v.delete(o), v.add(o); f.size > 512; )
    f.delete(f.keys().next().value);
  for (; v.size > 512; )
    v.delete(v.values().next().value);
}
const ue = {
  key: 0,
  class: "launcher-fallback"
}, de = ["src"], E = "lw_resolved_icon:", he = /* @__PURE__ */ X({
  __name: "LauncherFavicon",
  props: {
    link: {},
    mini: { type: Boolean, default: !1 }
  },
  setup(a) {
    function o(e) {
      try {
        return localStorage.getItem(E + e) || "";
      } catch {
        return "";
      }
    }
    function c(e, t) {
      try {
        localStorage.setItem(E + e, t);
      } catch {
      }
    }
    function r(e) {
      try {
        return localStorage.getItem("lw_sync_dataurl:" + e) || "";
      } catch {
        return "";
      }
    }
    const n = a;
    function u(e) {
      try {
        return new URL(e).hostname.replace(/^www\./, "");
      } catch {
        return e || "";
      }
    }
    function l(e) {
      try {
        return new URL(e).origin;
      } catch {
        return "";
      }
    }
    function m(e) {
      try {
        const t = window, w = typeof t.chrome < "u" ? t.chrome : globalThis.chrome;
        if (typeof w?.runtime?.getURL == "function")
          return w.runtime.getURL("_favicon/?pageUrl=" + encodeURIComponent(e) + "&size=64");
      } catch {
      }
      return "";
    }
    const y = x(() => {
      const e = n.link, t = (e.title || u(e.url)).trim();
      return t ? t.slice(0, 1).toUpperCase() : "🔗";
    }), d = U([]), s = U(0), C = U(!1), k = U(!1), b = x(() => k.value || s.value >= d.value.length ? "" : d.value[s.value] || "");
    function M() {
      const e = n.link;
      if (!e?.url) {
        d.value = [], k.value = !0, C.value = !1;
        return;
      }
      const t = [], w = r(e.url);
      w && t.push(w);
      const I = f.get(e.url) || o(e.url);
      I && !t.includes(I) && t.push(I);
      const p = ($) => $ ? /google\.com\/s2\/favicons|icons\.duckduckgo\.com|unavatar\.io|icon\.horse/i.test($) : !1;
      e.customIcon && !p(e.customIcon) && t.push(e.customIcon), e.icon && !p(e.icon) && t.push(e.icon);
      const S = m(e.url);
      S && !t.includes(S) && t.push(S);
      const W = j(e.url);
      W && !t.includes(W) && t.push(W);
      const _ = l(e.url);
      _ && !_.startsWith("http://1.") && !_.startsWith("http://192.") && !_.startsWith("http://127.") && t.push(`${_}/favicon.ico`), e.customIcon && !p(e.customIcon) && t.unshift(e.customIcon);
      const D = [...new Set(t.filter(Boolean))];
      d.value = D, s.value = 0, k.value = D.length === 0;
      const F = D[0];
      F && (F.startsWith("data:") || v.has(F)) && (C.value = !0);
    }
    J(
      () => [n.link?.url, n.link?.icon, n.link?.customIcon],
      (e, t) => {
        t && e[0] === t[0] && e[1] === t[1] && e[2] === t[2] || M();
      },
      { immediate: !0 }
    ), Q(() => {
      d.value.length === 0 && M();
    });
    function q(e) {
      C.value = !0, k.value = !1;
      const t = b.value;
      if (t) {
        const w = v.has(t), I = f.get(n.link.url);
        ie(n.link.url, t), I !== t && o(n.link.url) !== t && c(n.link.url, t);
        const p = e.target;
        if (!w && !t.startsWith("data:")) {
          const S = n.link.url;
          setTimeout(() => {
            se(S, t, p?.getAttribute("src") === t ? p : null);
          }, 0);
        }
      }
    }
    function G() {
      const e = b.value;
      if (e) {
        v.delete(e), f.get(n.link.url) === e && f.delete(n.link.url);
        try {
          localStorage.removeItem(E + n.link.url), localStorage.removeItem("lw_sync_dataurl:" + n.link.url);
        } catch {
        }
      }
      if (e && j(n.link.url) === e && le(n.link.url), s.value + 1 < d.value.length) {
        s.value += 1;
        const t = d.value[s.value];
        t && (t.startsWith("data:") || v.has(t)) && (C.value = !0);
      } else
        k.value = !0, C.value = !1;
    }
    return (e, t) => (h(), g("span", {
      class: Z(a.mini ? "launcher-folder-mini" : "launcher-favicon")
    }, [
      k.value || !b.value ? (h(), g("span", ue, A(y.value), 1)) : (h(), g("img", {
        key: 1,
        src: b.value,
        alt: "",
        draggable: "false",
        referrerpolicy: "no-referrer",
        decoding: "async",
        style: { "pointer-events": "none", "user-select": "none" },
        onLoad: q,
        onError: G
      }, null, 40, de))
    ], 2));
  }
}), P = /* @__PURE__ */ Y(he, [["__scopeId", "data-v-9eb97c0f"]]), fe = { class: "launcher-label launcher-title" }, ve = ["title"], me = {
  key: 0,
  class: "launcher-folder-more"
}, ge = {
  key: 1,
  class: "empty-folder",
  "aria-hidden": "true"
}, we = { class: "launcher-folder-label launcher-title" }, ye = /* @__PURE__ */ X({
  __name: "LauncherTileContent",
  props: {
    link: {},
    folder: {},
    size: { default: "small" }
  },
  setup(a) {
    const o = a, c = x(() => o.size === "large" ? 9 : 4), r = x(() => o.folder?.preview.slice(0, o.folder.count > c.value ? c.value - 1 : c.value) || []);
    return (n, u) => a.link ? (h(), g(O, { key: 0 }, [
      V(P, { link: a.link }, null, 8, ["link"]),
      z("span", fe, A(a.link.title), 1)
    ], 64)) : a.folder ? (h(), g(O, { key: 1 }, [
      z("div", {
        class: "launcher-folder-preview",
        title: `打开${a.folder.title}`
      }, [
        (h(!0), g(O, null, ee(r.value, (l) => (h(), te(P, {
          key: l.id,
          link: l,
          mini: !0
        }, null, 8, ["link"]))), 128)),
        a.folder.count > c.value ? (h(), g("span", me, "+" + A(a.folder.count - (c.value - 1)), 1)) : N("", !0),
        r.value.length ? N("", !0) : (h(), g("span", ge, "📁")),
        ne(n.$slots, "default", {}, void 0, !0)
      ], 8, ve),
      z("span", we, A(a.folder.title), 1)
    ], 64)) : N("", !0);
  }
}), Ce = /* @__PURE__ */ Y(ye, [["__scopeId", "data-v-01510d69"]]);
export {
  Ce as L,
  P as a,
  j as g
};
