import { s as t } from "./main-DLsO4xHd.js";
import { w as a } from "./api-client-DteWo2O4.js";
import { d as m } from "./resilient-async-component-Cv-d8LnW.js";
import { t as g, _ as p } from "./_plugin-vue_export-helper-5cqEDKY9.js";
import { d as f, w as u, o as _, e as l, f as v, g as r, u as o, k as h, i as w, q as c } from "./vendor-vue-B7rxKSVJ.js";
const C = ["open"], k = { class: "settings-dialog-shell" }, O = { class: "settings-dialog-body" }, x = /* @__PURE__ */ f({
  __name: "SettingsDialog",
  setup(y) {
    const d = m(() => import("./SettingsView-xM51OSv9.js").then((e) => e.S), {
      loadingText: "正在加载设置…",
      errorTitle: "设置面板加载失败（扩展可能刚刚更新）",
      onClose: () => t.close()
    }), s = t.state, n = c(null), i = c(!1);
    return u(() => s.isOpen, (e) => {
      e && (i.value = !0);
    }, { immediate: !0 }), _(() => {
      t.setMounted(!0);
      const e = n.value;
      a.register({
        id: "settings",
        title: g("common.settings"),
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
      r("div", k, [
        r("div", O, [
          o(s).isOpen || i.value ? (l(), h(o(d), {
            key: 0,
            active: o(s).isOpen
          }, null, 8, ["active"])) : w("", !0)
        ])
      ])
    ], 8, C));
  }
}), z = /* @__PURE__ */ p(x, [["__scopeId", "data-v-50e5f105"]]);
export {
  z as default
};
