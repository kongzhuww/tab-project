import { A as r } from "./AppWindowFrame-cNhBoY7S.js";
import { S as d } from "./StickerBoard-NeznoGfb.js";
import { w as t } from "./api-client-DteWo2O4.js";
import { P as o, Q as s } from "./drawer-store-eweG1eZa.js";
import { d as l, o as m, D as u, e as f, k as p, z as v, g as h, A as k, u as _, s as w, q as g } from "./vendor-vue-B7rxKSVJ.js";
import { _ as b } from "./_plugin-vue_export-helper-5cqEDKY9.js";
const S = { class: "stickers-dialog-scroll-box" }, x = /* @__PURE__ */ l({
  __name: "StickersDialog",
  setup(B) {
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
        h("div", S, [
          k(d, {
            "dock-owned": "",
            active: a.value
          }, null, 8, ["active"])
        ])
      ]),
      _: 1
    }, 8, ["visible"]));
  }
}), L = /* @__PURE__ */ b(x, [["__scopeId", "data-v-17e3ce7a"]]);
export {
  L as default
};
