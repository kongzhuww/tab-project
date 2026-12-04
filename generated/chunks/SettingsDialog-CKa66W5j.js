import { s as t } from "./store-C_scyq-g.js";
import { w as a } from "./window-manager.store-DYh1bOf9.js";
import { d as g } from "./resilient-async-component-CDHnZVNk.js";
import { t as m, _ as p } from "./_plugin-vue_export-helper-DUfK8-rK.js";
import { d as f, w as _, o as u, f as l, g as v, h as r, u as o, l as h, j as w, b as c } from "./vendor-vue-CDQTI_pw.js";
const C = ["open"], O = { class: "settings-dialog-shell" }, k = { class: "settings-dialog-body" }, x = /* @__PURE__ */ f({
  __name: "SettingsDialog",
  setup(y) {
    const d = g(() => import("./SettingsView-Dd7GV8Jg.js").then((e) => e.S), {
      loadingText: "正在加载设置…",
      errorTitle: "设置面板加载失败（扩展可能刚刚更新）",
      onClose: () => t.close()
    }), s = t.state, n = c(null), i = c(!1);
    return _(() => s.isOpen, (e) => {
      e && (i.value = !0);
    }), u(() => {
      t.setMounted(!0);
      const e = n.value;
      a.register({
        id: "settings",
        title: m("common.settings"),
        icon: "⚙",
        element: e,
        getElement: () => n.value,
        onActivate: () => {
          t.open();
        },
        onMinimize: () => {
          t.minimize();
        },
        onClose: () => (t.close(), !0)
      }), s.isOpen && a.activate("settings");
    }), (e, B) => (l(), v("dialog", {
      id: "settings-dialog",
      ref_key: "dialogRef",
      ref: n,
      class: "settings-dialog",
      open: o(s).isOpen || void 0
    }, [
      r("div", O, [
        r("div", k, [
          o(s).isOpen || i.value ? (l(), h(o(d), {
            key: 0,
            active: o(s).isOpen
          }, null, 8, ["active"])) : w("", !0)
        ])
      ])
    ], 8, C));
  }
}), b = /* @__PURE__ */ p(x, [["__scopeId", "data-v-00938a0f"]]);
export {
  b as default
};
