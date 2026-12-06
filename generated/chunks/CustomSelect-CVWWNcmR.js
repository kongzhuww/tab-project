import { A as $ } from "./AppIcon-CffZG8Sg.js";
import { g as A } from "./glass-surface-BAxKpsVS.js";
import { a as D } from "./nested-wheel-scroll-NKhZepcT.js";
import { d as H, w as E, n as F, B as Q, b as X, o as Y, e as u, f as c, h as B, i as h, t as m, l as b, j as Z, g as ee, u as G, F as I, k as q, y as te, s as O, x as C } from "./vendor-vue-DOKIb4WN.js";
import { _ as le } from "./_plugin-vue_export-helper-ChBdJx0p.js";
function K(n) {
  const s = { group: "", positions: /* @__PURE__ */ Object.create(null) };
  try {
    const l = JSON.parse(n || "null");
    if (!l || typeof l != "object") return s;
    typeof l.group == "string" && (s.group = l.group);
    for (const [p, a] of Object.entries(l.positions || {})) {
      const r = a;
      !r || !Number.isFinite(r.top) || r.top < 0 || (s.positions[p] = {
        top: r.top,
        ...typeof r.anchor == "string" ? { anchor: r.anchor } : {},
        ...Number.isFinite(r.offset) ? { offset: r.offset } : {}
      });
    }
  } catch {
  }
  return s;
}
function ne(n) {
  const s = /* @__PURE__ */ new Map();
  for (const l of n)
    l.group && s.set(l.group, (s.get(l.group) || 0) + 1);
  return [...s].map(([l, p]) => ({ name: l, count: p }));
}
function oe(n, s) {
  return Math.max(0, s !== void 0 && n.offset !== void 0 ? s - n.offset : n.top);
}
const ae = ["disabled", "aria-expanded"], se = {
  key: 0,
  class: "lw-select-icon"
}, ie = {
  key: 0,
  class: "lw-select-groups",
  role: "group",
  "aria-label": "按厂商浏览"
}, re = ["aria-pressed"], ue = ["aria-pressed", "onClick"], ce = {
  key: 0,
  class: "lw-select-empty"
}, de = ["disabled", "data-select-value", "title", "aria-selected", "onClick"], ve = { class: "lw-item-content" }, fe = {
  key: 0,
  class: "lw-item-icon"
}, me = { class: "lw-item-text" }, pe = /* @__PURE__ */ H({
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
  setup(n, { emit: s }) {
    const l = n, p = s, a = O(!1), r = O(null), w = O(null), o = O("");
    let d = K(null), R = !1;
    function M() {
      try {
        d = K(l.memoryKey ? localStorage.getItem(l.memoryKey) : null);
      } catch {
        d = K(null);
      }
      o.value = d.group;
    }
    M();
    const T = typeof A == "function" ? A({ role: "menu", active: !0, radius: 8 }) : { class: ["lw-glass-surface", "lw-glass-menu", "is-glass-active"], style: { "--lw-glass-radius": "8px" } };
    let S = null;
    E(a, async (e) => {
      S?.(), S = null, e && (await F(), w.value && typeof D == "function" && (S = D(w.value)));
    });
    function g(e = l.memoryKey) {
      const i = w.value;
      if (!i || !R) return;
      const t = [...i.querySelectorAll("[data-select-value]")], f = i.getBoundingClientRect().top, y = t.find((N) => N.getBoundingClientRect().bottom > f);
      if (d.group = o.value, d.positions[o.value] = {
        top: i.scrollTop,
        anchor: y?.dataset.selectValue,
        offset: y ? y.getBoundingClientRect().top - f : void 0
      }, e)
        try {
          localStorage.setItem(e, JSON.stringify(d));
        } catch {
        }
    }
    async function _() {
      R = !1, await F();
      const e = w.value;
      if (!a.value || !e) return;
      const i = [...e.querySelectorAll("[data-select-value]")], t = d.positions[o.value], f = i.find((N) => N.dataset.selectValue === (t?.anchor ?? String(l.modelValue))), y = f ? f.getBoundingClientRect().top - e.getBoundingClientRect().top + e.scrollTop : void 0;
      e.scrollTop = t ? oe(t, y) : Math.max(0, (y ?? 0) - e.clientHeight / 2), R = z.value.length > 0;
    }
    function V() {
      g(), a.value = !1;
    }
    async function j(e) {
      e !== o.value && (g(), o.value = e, await _(), g());
    }
    const v = C(() => l.options.map((e) => typeof e == "object" && e !== null ? e : { value: e, label: String(e) })), k = C(() => l.grouped ? ne(v.value) : []), z = C(() => o.value && l.grouped ? v.value.filter((e) => e.group === o.value) : v.value);
    E(() => l.memoryKey, (e, i) => {
      g(i), M(), a.value && _();
    }), E(v, () => {
      o.value && k.value.length && !k.value.some((e) => e.name === o.value) && (o.value = ""), a.value && _();
    }, { flush: "post" }), Q(() => {
      S?.(), S = null, g();
    });
    const x = C(() => v.value.find((e) => String(e.value) === String(l.modelValue))), J = C(() => x.value?.label ?? l.placeholder);
    function U() {
      if (!l.disabled) {
        if (a.value) {
          V();
          return;
        }
        v.value.length && o.value && !k.value.some((e) => e.name === o.value) && (o.value = ""), a.value = !0, _();
      }
    }
    function W(e) {
      e.disabled || l.disabled || (V(), String(e.value) !== String(l.modelValue) && (p("update:modelValue", e.value), p("change", e.value)));
    }
    function L(e) {
      !a.value || !r.value || r.value.contains(e.target) || V();
    }
    function P(e) {
      a.value && e.key === "Escape" && V();
    }
    return X(() => {
      document.addEventListener("pointerdown", L, !0), window.addEventListener("keydown", P);
    }), Y(() => {
      document.removeEventListener("pointerdown", L, !0), window.removeEventListener("keydown", P);
    }), (e, i) => (u(), c("div", {
      ref_key: "containerRef",
      ref: r,
      class: B(["lw-custom-select", [`size-${n.size}`, { "is-open": a.value, "is-disabled": n.disabled }]])
    }, [
      h("button", {
        type: "button",
        class: "lw-select-trigger",
        disabled: n.disabled,
        "aria-expanded": a.value,
        onClick: U
      }, [
        x.value?.icon ? (u(), c("span", se, m(x.value.icon), 1)) : b("", !0),
        h("span", {
          class: B(["lw-select-label", { "is-placeholder": !x.value }])
        }, m(J.value), 3),
        Z($, {
          name: "chevron-down",
          size: 13,
          class: "lw-select-chevron"
        })
      ], 8, ae),
      a.value ? (u(), c("div", {
        key: 0,
        class: B(["lw-select-dropdown", [G(T).class, { "is-grouped": n.grouped }]]),
        style: ee(G(T).style)
      }, [
        k.value.length ? (u(), c("div", ie, [
          h("button", {
            type: "button",
            "aria-pressed": !o.value,
            onClick: i[0] || (i[0] = (t) => j(""))
          }, "全部 · " + m(v.value.length), 9, re),
          (u(!0), c(I, null, q(k.value, (t) => (u(), c("button", {
            key: t.name,
            type: "button",
            "aria-pressed": o.value === t.name,
            onClick: (f) => j(t.name)
          }, m(t.name) + " · " + m(t.count), 9, ue))), 128))
        ])) : b("", !0),
        h("div", {
          ref_key: "listRef",
          ref: w,
          class: "lw-select-list",
          role: "listbox",
          onScrollPassive: i[1] || (i[1] = (t) => g())
        }, [
          z.value.length ? b("", !0) : (u(), c("div", ce, " 暂无可用选项 ")),
          (u(!0), c(I, null, q(z.value, (t) => (u(), c("button", {
            key: String(t.value),
            type: "button",
            class: B(["lw-select-item", {
              "is-active": String(t.value) === String(n.modelValue),
              "is-disabled": t.disabled
            }]),
            disabled: t.disabled,
            "data-select-value": String(t.value),
            title: t.label,
            role: "option",
            "aria-selected": String(t.value) === String(n.modelValue),
            onClick: (f) => W(t)
          }, [
            h("span", ve, [
              t.icon ? (u(), c("span", fe, m(t.icon), 1)) : b("", !0),
              h("span", me, m(t.label), 1)
            ]),
            String(t.value) === String(n.modelValue) ? (u(), te($, {
              key: 0,
              name: "check",
              size: 13,
              class: "lw-item-check"
            })) : b("", !0)
          ], 10, de))), 128))
        ], 544)
      ], 6)) : b("", !0)
    ], 2));
  }
}), Se = /* @__PURE__ */ le(pe, [["__scopeId", "data-v-5b4ab306"]]);
export {
  Se as C
};
