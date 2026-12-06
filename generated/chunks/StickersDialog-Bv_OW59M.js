import { A as r } from "./AppWindowFrame-CRjij9yL.js";
import { S as d } from "./StickerBoard-LrrQCgip.js";
import { w as t } from "./api-client-BN2purJU.js";
import { P as s, Q as o } from "./drawer-store-DqG4xkyB.js";
import { d as l, b as m, B as u, e as f, y as p, z as v, i as h, j as _, u as k, x as w, s as b } from "./vendor-vue-DOKIb4WN.js";
import { _ as g } from "./_plugin-vue_export-helper-ChBdJx0p.js";
const x = { class: "stickers-dialog-scroll-box" }, B = /* @__PURE__ */ l({
  __name: "StickersDialog",
  setup(S) {
    const e = b(!document.hidden), a = w(() => o.visible && e.value);
    function i() {
      e.value = !document.hidden, document.hidden && s();
    }
    m(() => document.addEventListener("visibilitychange", i)), u(() => {
      s(), document.removeEventListener("visibilitychange", i);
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
      visible: k(o).visible,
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
          _(d, {
            "dock-owned": "",
            active: a.value
          }, null, 8, ["active"])
        ])
      ]),
      _: 1
    }, 8, ["visible"]));
  }
}), L = /* @__PURE__ */ g(B, [["__scopeId", "data-v-17e3ce7a"]]);
export {
  L as default
};
