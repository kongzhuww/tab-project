import { d as y, w as M, o as _, D as k, e as B, k as E, T as H, m as L, J as S, g as z, L as T, n as $, q as b } from "./vendor-vue-B7rxKSVJ.js";
/* empty css                                                                             */
import { _ as P } from "./_plugin-vue_export-helper-5cqEDKY9.js";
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
      const e = t.anchor.getBoundingClientRect(), l = o.value.offsetWidth, h = o.value.offsetHeight, n = 8, c = window.innerHeight - e.bottom - n * 2, f = e.top - n * 2, m = c >= Math.min(h, 280) || c >= f, p = Math.max(60, m ? c : f);
      d.value = {
        left: `${Math.max(n, Math.min(e.right - l, window.innerWidth - l - n))}px`,
        top: `${Math.max(n, m ? e.bottom + n : e.top - Math.min(h, p) - n)}px`,
        maxHeight: `${p}px`,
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
    }), k(() => {
      r = !1, u();
    }), (e, l) => (B(), E(H, { to: "body" }, [
      L(z("aside", {
        ref_key: "panel",
        ref: o,
        class: "module-settings-panel",
        style: $(d.value),
        "aria-label": a.label,
        onKeydown: x
      }, [
        T(e.$slots, "default", {}, void 0, !0)
      ], 44, C), [
        [S, a.visible]
      ])
    ]));
  }
}), q = /* @__PURE__ */ P(D, [["__scopeId", "data-v-d439b0a0"]]);
export {
  q as M
};
