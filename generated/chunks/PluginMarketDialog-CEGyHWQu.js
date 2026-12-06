import { A as C } from "./AppIcon-CffZG8Sg.js";
import { g as P } from "./glass-surface-BAxKpsVS.js";
import { u as S } from "./useWindowDraggable-BzliLLTK.js";
import { b as r } from "./api-client-BN2purJU.js";
import M from "./PluginMarketPanel-DtIyjH06.js";
import { t as l } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { d as x, w as F, n as _, u as e, e as D, f as H, i, h as d, t as k, j as b, g as O, l as R } from "./vendor-vue-DOKIb4WN.js";
const V = ["aria-busy", "aria-label"], E = { class: "pm-header-left" }, K = { class: "pm-kind-tabs" }, L = /* @__PURE__ */ x({
  __name: "PluginMarketDialog",
  setup(W) {
    const p = P({ role: "modal", active: !0, radius: 14 }), a = r.state, u = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--topbar-height")) || 48, m = Math.min(920, Math.max(1, window.innerWidth - 40)), { panelRef: s, headerRef: w, initialStyle: y, onHeaderPointerDown: f, onHeaderClickCapture: c, restoreSavedPosition: v } = S({
      windowId: "market",
      managed: !1,
      defaultWidth: m,
      defaultHeight: Math.min(680, Math.max(260, window.innerHeight - u - 110)),
      defaultLeft: window.innerWidth - m - 20,
      defaultTop: u + 12,
      active: () => a.isOpen,
      onFocus: () => s.value?.focus({ preventScroll: !0 })
    });
    let g = 0;
    F(() => a.isOpen, async (n) => {
      const t = ++g;
      n && (await _(), !(!a.isOpen || t !== g) && (v(), s.value?.focus({ preventScroll: !0 })));
    }, { immediate: !0 });
    function h(n) {
      n.key === "Escape" && a.isOpen && (n.preventDefault(), n.stopPropagation(), r.close());
    }
    return (n, t) => e(a).isOpen ? (D(), H("div", {
      key: 0,
      ref_key: "windowRef",
      ref: s,
      class: d(["plugin-market-window", e(p).class]),
      style: O([e(p).style, e(y)]),
      "aria-busy": e(a).isSaving,
      role: "dialog",
      "aria-modal": "false",
      "aria-label": e(l)("market.dialogLabel"),
      tabindex: "-1",
      onKeydown: h
    }, [
      i("header", {
        ref_key: "headerRef",
        ref: w,
        class: "pm-header",
        onPointerdown: t[3] || (t[3] = //@ts-ignore
        (...o) => e(f) && e(f)(...o)),
        onClickCapture: t[4] || (t[4] = //@ts-ignore
        (...o) => e(c) && e(c)(...o))
      }, [
        i("div", E, [
          i("div", K, [
            i("button", {
              type: "button",
              class: d(["pm-kind-tab", { active: e(a).kindFilter === "plugin" }]),
              onClick: t[0] || (t[0] = (o) => e(r).setKindFilter("plugin"))
            }, k(e(l)("market.tab.plugins")), 3),
            i("button", {
              type: "button",
              class: d(["pm-kind-tab", { active: e(a).kindFilter === "module" }]),
              onClick: t[1] || (t[1] = (o) => e(r).setKindFilter("module"))
            }, k(e(l)("market.tab.modules")), 3)
          ])
        ]),
        i("button", {
          type: "button",
          class: "pm-close-btn",
          title: "关闭 (Esc)",
          "aria-label": "关闭",
          onClick: t[2] || (t[2] = (o) => e(r).close())
        }, [
          b(C, {
            name: "close",
            size: 15
          })
        ])
      ], 544),
      b(M)
    ], 46, V)) : R("", !0);
  }
});
export {
  L as default
};
