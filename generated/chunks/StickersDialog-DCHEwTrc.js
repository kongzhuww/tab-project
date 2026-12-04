import { A as r } from "./AppWindowFrame-0zygMZBI.js";
import { S as d } from "./StickerBoard-CnNdwT_N.js";
import { w as s } from "./window-manager.store-DYh1bOf9.js";
import { p as t, s as o } from "./InlineEditStatus.vue_vue_type_style_index_0_scoped_c63d0c6d_lang-Db4hlMrS.js";
import { d as l, o as m, D as u, f, l as p, z as v, h, A as _, u as k, s as w, b } from "./vendor-vue-CDQTI_pw.js";
import { _ as g } from "./_plugin-vue_export-helper-DUfK8-rK.js";
const S = { class: "stickers-dialog-scroll-box" }, x = /* @__PURE__ */ l({
  __name: "StickersDialog",
  setup(B) {
    const e = b(!document.hidden), a = w(() => o.visible && e.value);
    function i() {
      e.value = !document.hidden, document.hidden && t();
    }
    m(() => document.addEventListener("visibilitychange", i)), u(() => {
      t(), document.removeEventListener("visibilitychange", i);
    });
    function n() {
      s.close("stickers");
    }
    function c() {
      s.minimize("stickers");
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
        h("div", S, [
          _(d, {
            "dock-owned": "",
            active: a.value
          }, null, 8, ["active"])
        ])
      ]),
      _: 1
    }, 8, ["visible"]));
  }
}), L = /* @__PURE__ */ g(x, [["__scopeId", "data-v-17e3ce7a"]]);
export {
  L as default
};
