import { s as t } from "./main-iV88muh8.js";
import { w as a } from "./api-client-CwOtWpkb.js";
import { d as m } from "./resilient-async-component-Bm1J0bZp.js";
import { t as g, _ as p } from "./_plugin-vue_export-helper-BHnenOGm.js";
import { d as f, w as u, o as _, b as l, e as v, f as r, u as o, y as h, m as w, x as c } from "./vendor-vue-F3c1IavX.js";
const C = ["open"], O = { class: "settings-dialog-shell" }, k = { class: "settings-dialog-body" }, x = /* @__PURE__ */ f({
  __name: "SettingsDialog",
  setup(y) {
    const d = m(() => import("./SettingsView-BG9hVzTq.js").then((e) => e.S), {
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
}), b = /* @__PURE__ */ p(x, [["__scopeId", "data-v-50e5f105"]]);
export {
  b as default
};
