import { A as d } from "./AppWindowFrame-DgO3d0eX.js";
import { S as r } from "./StickerBoard-C_Kbwapz.js";
import { w as t } from "./api-client-CwOtWpkb.js";
import { P as o, Q as s } from "./drawer-store-Jz2HES9y.js";
import { d as l, o as m, B as u, b as f, y as p, z as v, f as h, k, u as _, g as w, x as b } from "./vendor-vue-F3c1IavX.js";
import { _ as g } from "./_plugin-vue_export-helper-BHnenOGm.js";
const x = { class: "stickers-dialog-scroll-box" }, B = /* @__PURE__ */ l({
  __name: "StickersDialog",
  setup(S) {
    const e = b(!document.hidden), a = w(() => s.visible && e.value);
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
    return (C, M) => (f(), p(d, {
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
          k(r, {
            "dock-owned": "",
            active: a.value
          }, null, 8, ["active"])
        ])
      ]),
      _: 1
    }, 8, ["visible"]));
  }
}), L = /* @__PURE__ */ g(B, [["__scopeId", "data-v-7a1d7b14"]]);
export {
  L as default
};
