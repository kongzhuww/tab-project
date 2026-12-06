import { d as f, w as y, n as g, e as l, y as v, j as k, z as _, u as e, f as p, A as C, m as b, i as s, g as h, h as u, t as r, l as i, p as w, R as x, O as D, D as T, s as $ } from "./vendor-vue-DOKIb4WN.js";
import { o as B, _ as M } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { a as S, b as n } from "./app-dialog.store-DxLIAra7.js";
import { g as V } from "./glass-surface-BAxKpsVS.js";
const z = { class: "app-dialog-head" }, A = { class: "app-dialog-title" }, E = { class: "app-dialog-body" }, K = {
  key: 0,
  class: "app-dialog-msg"
}, N = {
  key: 1,
  class: "app-dialog-input-wrap"
}, O = ["type", "placeholder"], P = { class: "app-dialog-foot" }, R = /* @__PURE__ */ f({
  __name: "AppPromptModal",
  setup(G) {
    const c = V({ role: "modal", active: !0, radius: 14 }), a = S, d = $(null);
    return y(
      () => a.isOpen,
      (m) => {
        m && a.type === "prompt" && g(() => {
          d.value?.focus(), d.value?.select();
        });
      },
      { immediate: !0 }
    ), (m, t) => (l(), v(T, { to: "body" }, [
      k(D, { name: "app-dialog-fade" }, {
        default: _(() => [
          e(a).isOpen ? (l(), p("div", {
            key: 0,
            class: "app-dialog-backdrop",
            onClick: t[5] || (t[5] = b((o) => e(a).type !== "alert" && e(n).handleCancel(), ["self"])),
            onKeydown: t[6] || (t[6] = C((o) => e(n).handleCancel(), ["esc"]))
          }, [
            s("div", {
              class: u(["app-dialog-card", [e(c).class, { "is-danger": e(a).danger }]]),
              style: h(e(c).style),
              role: "dialog",
              "aria-modal": "true"
            }, [
              s("header", z, [
                s("h3", A, r(e(a).title), 1),
                e(a).type !== "alert" ? (l(), p("button", {
                  key: 0,
                  type: "button",
                  class: "app-dialog-close",
                  title: "关闭 (Esc)",
                  onClick: t[0] || (t[0] = (o) => e(n).handleCancel())
                }, " ✕ ")) : i("", !0)
              ]),
              s("div", E, [
                e(a).message ? (l(), p("p", K, r(e(a).message), 1)) : i("", !0),
                e(a).type === "prompt" ? (l(), p("div", N, [
                  w(s("input", {
                    ref_key: "inputRef",
                    ref: d,
                    "onUpdate:modelValue": t[1] || (t[1] = (o) => e(a).value = o),
                    type: e(a).inputType,
                    class: "app-dialog-input",
                    placeholder: e(a).placeholder || "请输入…",
                    onKeydown: t[2] || (t[2] = (o) => e(B)(o, () => e(n).handleConfirm()))
                  }, null, 40, O), [
                    [x, e(a).value]
                  ])
                ])) : i("", !0)
              ]),
              s("footer", P, [
                e(a).type !== "alert" ? (l(), p("button", {
                  key: 0,
                  type: "button",
                  class: "app-dialog-btn cancel",
                  onClick: t[3] || (t[3] = (o) => e(n).handleCancel())
                }, r(e(a).cancelText || "取消"), 1)) : i("", !0),
                s("button", {
                  type: "button",
                  class: u(["app-dialog-btn confirm", { danger: e(a).danger }]),
                  onClick: t[4] || (t[4] = (o) => e(n).handleConfirm())
                }, r(e(a).confirmText || "确定"), 3)
              ])
            ], 6)
          ], 32)) : i("", !0)
        ]),
        _: 1
      })
    ]));
  }
}), F = /* @__PURE__ */ M(R, [["__scopeId", "data-v-73903fc0"]]);
export {
  F as default
};
