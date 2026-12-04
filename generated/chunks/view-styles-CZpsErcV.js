import { d as G, w as L, D as H, o as J, e as U, f as d, g as f, q as O, h as g, t as y, j as h, F as T, i as $, b as R, s as S, x as X } from "./vendor-vue-CDQTI_pw.js";
import { _ as Y } from "./_plugin-vue_export-helper-DUfK8-rK.js";
const D = "bookmarkBoardFolderSize:", ge = "bookmarkFolderSizesV1", Z = /^(?:书签栏|收藏夹栏|bookmarks bar|favorites bar|书签|bookmarks|其他书签|其他收藏夹|other bookmarks|移动设备书签|mobile bookmarks)\s*\/\s*/i;
function x(t) {
  return t ? t.split("/").map((n) => n.trim()).filter(Boolean).join(" / ") : "";
}
function M(t) {
  return t.replace(Z, "").trim();
}
function Q(t, n) {
  if (!n || typeof n != "object") return null;
  const e = x(t.path);
  if (e) {
    const i = n[e];
    if (i === "large" || i === "small") return i;
    const a = M(e).toLowerCase();
    for (const [r, u] of Object.entries(n)) {
      if (u !== "large" && u !== "small") continue;
      const s = x(r);
      if (s === e || a && M(s).toLowerCase() === a) return u;
    }
  }
  return null;
}
function ye(t, n, e) {
  const i = {};
  if (t && typeof t == "object")
    for (const [r, u] of Object.entries(t)) {
      const s = x(r);
      s && (u === "large" || u === "small") && (i[s] = u);
    }
  const a = x(n);
  return a && (e === "large" ? i[a] = "large" : delete i[a]), i;
}
function W(t, n) {
  if (!t) return null;
  try {
    const e = t.getItem(`${D}${n}`);
    if (e === "large" || e === "small") return e;
  } catch {
  }
  return null;
}
function be(t, n, e) {
  if (!t) throw new Error("Storage unavailable");
  t.setItem(`${D}${n}`, e);
}
function ke(t, n, e, i) {
  const a = {};
  for (const [r, u] of t) {
    const s = W(n, r);
    if (s === "large") {
      a[r] = "large";
      continue;
    }
    if (s === "small") continue;
    const m = Q(u, i);
    if (m === "large") {
      a[r] = "large";
      continue;
    }
    m !== "small" && e?.[u.title] === "large" && (a[r] = "large");
  }
  return a;
}
function K(t) {
  const n = { group: "", positions: /* @__PURE__ */ Object.create(null) };
  try {
    const e = JSON.parse(t || "null");
    if (!e || typeof e != "object") return n;
    typeof e.group == "string" && (n.group = e.group);
    for (const [i, a] of Object.entries(e.positions || {})) {
      const r = a;
      !r || !Number.isFinite(r.top) || r.top < 0 || (n.positions[i] = {
        top: r.top,
        ...typeof r.anchor == "string" ? { anchor: r.anchor } : {},
        ...Number.isFinite(r.offset) ? { offset: r.offset } : {}
      });
    }
  } catch {
  }
  return n;
}
function ee(t) {
  const n = /* @__PURE__ */ new Map();
  for (const e of t)
    e.group && n.set(e.group, (n.get(e.group) || 0) + 1);
  return [...n].map(([e, i]) => ({ name: e, count: i }));
}
function te(t, n) {
  return Math.max(0, n !== void 0 && t.offset !== void 0 ? n - t.offset : t.top);
}
const oe = ["disabled", "aria-expanded"], ne = {
  key: 0,
  class: "lw-select-icon"
}, le = {
  key: 0,
  class: "lw-select-groups",
  role: "group",
  "aria-label": "按厂商浏览"
}, ae = ["aria-pressed"], se = ["aria-pressed", "onClick"], re = {
  key: 0,
  class: "lw-select-empty"
}, ie = ["disabled", "data-select-value", "title", "aria-selected", "onClick"], ue = { class: "lw-item-content" }, ce = {
  key: 0,
  class: "lw-item-icon"
}, de = { class: "lw-item-text" }, fe = {
  key: 0,
  class: "lw-item-check"
}, me = /* @__PURE__ */ G({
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
  setup(t, { emit: n }) {
    const e = t, i = n, a = R(!1), r = R(null), u = R(null), s = R("");
    let m = K(null), E = !1;
    function z() {
      try {
        m = K(e.memoryKey ? localStorage.getItem(e.memoryKey) : null);
      } catch {
        m = K(null);
      }
      s.value = m.group;
    }
    z();
    function b(o = e.memoryKey) {
      const c = u.value;
      if (!c || !E) return;
      const l = [...c.querySelectorAll("[data-select-value]")], p = c.getBoundingClientRect().top, k = l.find((F) => F.getBoundingClientRect().bottom > p);
      if (m.group = s.value, m.positions[s.value] = {
        top: c.scrollTop,
        anchor: k?.dataset.selectValue,
        offset: k ? k.getBoundingClientRect().top - p : void 0
      }, o)
        try {
          localStorage.setItem(o, JSON.stringify(m));
        } catch {
        }
    }
    async function _() {
      E = !1, await X();
      const o = u.value;
      if (!a.value || !o) return;
      const c = [...o.querySelectorAll("[data-select-value]")], l = m.positions[s.value], p = c.find((F) => F.dataset.selectValue === (l?.anchor ?? String(e.modelValue))), k = p ? p.getBoundingClientRect().top - o.getBoundingClientRect().top + o.scrollTop : void 0;
      o.scrollTop = l ? te(l, k) : Math.max(0, (k ?? 0) - o.clientHeight / 2), E = V.value.length > 0;
    }
    function B() {
      b(), a.value = !1;
    }
    async function j(o) {
      o !== s.value && (b(), s.value = o, await _(), b());
    }
    const v = S(() => e.options.map((o) => typeof o == "object" && o !== null ? o : { value: o, label: String(o) })), w = S(() => e.grouped ? ee(v.value) : []), V = S(() => s.value && e.grouped ? v.value.filter((o) => o.group === s.value) : v.value);
    L(() => e.memoryKey, (o, c) => {
      b(c), z(), a.value && _();
    }), L(v, () => {
      s.value && w.value.length && !w.value.some((o) => o.name === s.value) && (s.value = ""), a.value && _();
    }, { flush: "post" }), H(() => b());
    const C = S(() => v.value.find((o) => String(o.value) === String(e.modelValue))), N = S(() => C.value?.label ?? e.placeholder);
    function A() {
      if (!e.disabled) {
        if (a.value) {
          B();
          return;
        }
        v.value.length && s.value && !w.value.some((o) => o.name === s.value) && (s.value = ""), a.value = !0, _();
      }
    }
    function q(o) {
      o.disabled || e.disabled || (B(), String(o.value) !== String(e.modelValue) && (i("update:modelValue", o.value), i("change", o.value)));
    }
    function I(o) {
      !a.value || !r.value || r.value.contains(o.target) || B();
    }
    function P(o) {
      a.value && o.key === "Escape" && B();
    }
    return J(() => {
      document.addEventListener("pointerdown", I, !0), window.addEventListener("keydown", P);
    }), U(() => {
      document.removeEventListener("pointerdown", I, !0), window.removeEventListener("keydown", P);
    }), (o, c) => (d(), f("div", {
      ref_key: "containerRef",
      ref: r,
      class: O(["lw-custom-select", [`size-${t.size}`, { "is-open": a.value, "is-disabled": t.disabled }]])
    }, [
      g("button", {
        type: "button",
        class: "lw-select-trigger",
        disabled: t.disabled,
        "aria-expanded": a.value,
        onClick: A
      }, [
        C.value?.icon ? (d(), f("span", ne, y(C.value.icon), 1)) : h("", !0),
        g("span", {
          class: O(["lw-select-label", { "is-placeholder": !C.value }])
        }, y(N.value), 3),
        c[2] || (c[2] = g("span", {
          class: "lw-select-chevron",
          "aria-hidden": "true"
        }, "▾", -1))
      ], 8, oe),
      a.value ? (d(), f("div", {
        key: 0,
        class: O(["lw-select-dropdown", { "is-grouped": t.grouped }])
      }, [
        w.value.length ? (d(), f("div", le, [
          g("button", {
            type: "button",
            "aria-pressed": !s.value,
            onClick: c[0] || (c[0] = (l) => j(""))
          }, "全部 · " + y(v.value.length), 9, ae),
          (d(!0), f(T, null, $(w.value, (l) => (d(), f("button", {
            key: l.name,
            type: "button",
            "aria-pressed": s.value === l.name,
            onClick: (p) => j(l.name)
          }, y(l.name) + " · " + y(l.count), 9, se))), 128))
        ])) : h("", !0),
        g("div", {
          ref_key: "listRef",
          ref: u,
          class: "lw-select-list",
          role: "listbox",
          onScrollPassive: c[1] || (c[1] = (l) => b())
        }, [
          V.value.length ? h("", !0) : (d(), f("div", re, " 暂无可用选项 ")),
          (d(!0), f(T, null, $(V.value, (l) => (d(), f("button", {
            key: String(l.value),
            type: "button",
            class: O(["lw-select-item", {
              "is-active": String(l.value) === String(t.modelValue),
              "is-disabled": l.disabled
            }]),
            disabled: l.disabled,
            "data-select-value": String(l.value),
            title: l.label,
            role: "option",
            "aria-selected": String(l.value) === String(t.modelValue),
            onClick: (p) => q(l)
          }, [
            g("span", ue, [
              l.icon ? (d(), f("span", ce, y(l.icon), 1)) : h("", !0),
              g("span", de, y(l.label), 1)
            ]),
            String(l.value) === String(t.modelValue) ? (d(), f("span", fe, "✓")) : h("", !0)
          ], 10, ie))), 128))
        ], 544)
      ], 2)) : h("", !0)
    ], 2));
  }
}), he = /* @__PURE__ */ Y(me, [["__scopeId", "data-v-24f4c9d8"]]);
function we(t, n) {
  if (document.getElementById(t)) return;
  const e = document.createElement("style");
  e.id = t, e.textContent = n, document.head.appendChild(e);
}
export {
  D as B,
  he as C,
  ge as a,
  we as e,
  x as n,
  ke as r,
  ye as u,
  be as w
};
