import { g } from "./glass-surface-BAxKpsVS.js";
import { s as t } from "./main-DqqsUm3Z.js";
import { w as l } from "./api-client-BN2purJU.js";
import { d as p } from "./resilient-async-component-lAGVU5F8.js";
import { t as f, _ as u } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { d as _, w as v, b as h, e as r, f as y, i as c, u as s, y as C, l as w, g as O, h as S, s as d } from "./vendor-vue-DOKIb4WN.js";
const k = ["open"], x = { class: "settings-dialog-shell" }, z = { class: "settings-dialog-body" }, B = /* @__PURE__ */ _({
  __name: "SettingsDialog",
  setup(M) {
    const m = p(() => import("./SettingsView-CdT77Bx-.js").then((e) => e.S), {
      loadingText: "正在加载设置…",
      errorTitle: "设置面板加载失败（扩展可能刚刚更新）",
      onClose: () => t.close()
    }), i = g({ role: "modal", active: !0, radius: 18 }), o = t.state, a = d(null), n = d(!1);
    return v(() => o.isOpen, (e) => {
      e && (n.value = !0);
    }, { immediate: !0 }), h(() => {
      t.setMounted(!0);
      const e = a.value;
      l.register({
        id: "settings",
        title: f("common.settings"),
        icon: "⚙",
        element: e,
        getElement: () => a.value,
        onActivate: () => {
          t.open();
        },
        onMinimize: () => {
          t.minimize();
        },
        onClose: () => (t.close(), !0)
      }), o.isOpen && l.activate("settings");
    }), (e, b) => (r(), y("dialog", {
      id: "settings-dialog",
      ref_key: "dialogRef",
      ref: a,
      class: S(["settings-dialog", s(i).class]),
      style: O(s(i).style),
      open: s(o).isOpen || void 0
    }, [
      c("div", x, [
        c("div", z, [
          s(o).isOpen || n.value ? (r(), C(s(m), {
            key: 0,
            active: s(o).isOpen
          }, null, 8, ["active"])) : w("", !0)
        ])
      ])
    ], 14, k));
  }
}), N = /* @__PURE__ */ u(B, [["__scopeId", "data-v-df3b083a"]]);
export {
  N as default
};
