import { d as y, w as M, b as _, B, e as k, y as E, D as H, p as L, I as S, i as z, L as $, g as P, s as b } from "./vendor-vue-DOKIb4WN.js";
/* empty css                                                                             */
import { _ as T } from "./_plugin-vue_export-helper-ChBdJx0p.js";
const C = ["aria-label"], D = /* @__PURE__ */ y({
  __name: "ModuleSettingsPanel",
  props: {
    anchor: {},
    label: {},
    visible: { type: Boolean, default: !0 }
  },
  emits: ["close"],
  setup(a, { emit: w }) {
    const t = a, g = w, d = b({ top: "0px", left: "0px", maxHeight: "70vh", visibility: "hidden" }), o = b(null);
    function i() {
      if (!t.visible || !t.anchor || !o.value) return;
      const e = t.anchor.getBoundingClientRect(), l = o.value.offsetWidth, h = o.value.offsetHeight, n = 8, c = window.innerHeight - e.bottom - n * 2, p = e.top - n * 2, f = c >= Math.min(h, 280) || c >= p, m = Math.max(60, f ? c : p);
      d.value = {
        left: `${Math.max(n, Math.min(e.right - l, window.innerWidth - l - n))}px`,
        top: `${Math.max(n, f ? e.bottom + n : e.top - Math.min(h, m) - n)}px`,
        maxHeight: `${m}px`,
        visibility: "visible"
      };
    }
    function x(e) {
      t.visible && e.key === "Escape" && o.value?.contains(e.target) && (e.stopPropagation(), g("close"), t.anchor?.focus());
    }
    let s, r = !1;
    function u() {
      s?.disconnect(), s = void 0, window.removeEventListener("resize", i), window.removeEventListener("scroll", i, !0);
    }
    function v() {
      u(), !(!r || !t.visible) && (i(), s = new ResizeObserver(i), o.value && s.observe(o.value), t.anchor && s.observe(t.anchor), window.addEventListener("resize", i), window.addEventListener("scroll", i, !0));
    }
    return M(() => t.visible, () => v(), { flush: "post" }), _(() => {
      r = !0, v();
    }), B(() => {
      r = !1, u();
    }), (e, l) => (k(), E(H, { to: "body" }, [
      L(z("aside", {
        ref_key: "panel",
        ref: o,
        class: "module-settings-panel",
        style: P(d.value),
        "aria-label": a.label,
        onKeydown: x
      }, [
        $(e.$slots, "default", {}, void 0, !0)
      ], 44, C), [
        [S, a.visible]
      ])
    ]));
  }
}), W = /* @__PURE__ */ T(D, [["__scopeId", "data-v-d439b0a0"]]);
export {
  W as M
};
