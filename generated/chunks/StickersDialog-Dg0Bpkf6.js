import { A as r } from "./AppWindowFrame-B5d1_xpo.js";
import { S as d } from "./StickerBoard-B7QhwTNs.js";
import { w as t } from "./api-client-CwOtWpkb.js";
import { P as o, Q as s } from "./drawer-store-6dYO6tLY.js";
import { d as l, o as m, B as u, b as f, y as p, z as v, f as h, k, u as _, g as w, x as g } from "./vendor-vue-F3c1IavX.js";
import { _ as b } from "./_plugin-vue_export-helper-BHnenOGm.js";
const x = { class: "stickers-dialog-scroll-box" }, B = /* @__PURE__ */ l({
  __name: "StickersDialog",
  setup(S) {
    const e = g(!document.hidden), a = w(() => s.visible && e.value);
    function i() {
      e.value = !document.hidden, document.hidden && o();
    }
    m(() => document.addEventListener("visibilitychange", i)), u(() => {
      o(), document.removeEventListener("visibilitychange", i);
    });
    function n() {
      t.close("stickers");
    }
    function c() {
      t.minimize("stickers");
    }
    return (C, M) => (f(), p(r, {
      id: "stickers-workspace-dialog",
      "window-id": "stickers",
      title: "表情包模块",
      icon: "🐱",
      visible: _(s).visible,
      "default-width": 820,
      "default-height": 520,
      "min-width": 480,
      "min-height": 360,
      "custom-class": "lw-stickers-window",
      onClose: n,
      onMinimize: c
    }, {
      default: v(() => [
        h("div", x, [
          k(d, {
            "dock-owned": "",
            active: a.value
          }, null, 8, ["active"])
        ])
      ]),
      _: 1
    }, 8, ["visible"]));
  }
}), L = /* @__PURE__ */ b(B, [["__scopeId", "data-v-17e3ce7a"]]);
export {
  L as default
};
