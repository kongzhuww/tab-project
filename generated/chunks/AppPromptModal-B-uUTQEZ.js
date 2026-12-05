import { d as m, w as f, x as g, e as l, k as y, A as k, z as v, u as e, f as p, B as _, j as C, g as s, p as u, t as d, i, m as b, R as h, O as w, T as x, q as T } from "./vendor-vue-B7rxKSVJ.js";
import { o as B, _ as D } from "./_plugin-vue_export-helper-5cqEDKY9.js";
import { a as $, b as n } from "./app-dialog.store-BFa6OHtl.js";
const M = { class: "app-dialog-head" }, V = { class: "app-dialog-title" }, A = { class: "app-dialog-body" }, E = {
  key: 0,
  class: "app-dialog-msg"
}, K = {
  key: 1,
  class: "app-dialog-input-wrap"
}, N = ["type", "placeholder"], O = { class: "app-dialog-foot" }, R = /* @__PURE__ */ m({
  __name: "AppPromptModal",
  setup(z) {
    const a = $, r = T(null);
    return f(
      () => a.isOpen,
      (c) => {
        c && a.type === "prompt" && g(() => {
          r.value?.focus(), r.value?.select();
        });
      },
      { immediate: !0 }
    ), (c, t) => (l(), y(x, { to: "body" }, [
      k(w, { name: "app-dialog-fade" }, {
        default: v(() => [
          e(a).isOpen ? (l(), p("div", {
            key: 0,
            class: "app-dialog-backdrop",
            onClick: t[5] || (t[5] = C((o) => e(a).type !== "alert" && e(n).handleCancel(), ["self"])),
            onKeydown: t[6] || (t[6] = _((o) => e(n).handleCancel(), ["esc"]))
          }, [
            s("div", {
              class: u(["app-dialog-card", { "is-danger": e(a).danger }]),
              role: "dialog",
              "aria-modal": "true"
            }, [
              s("header", M, [
                s("h3", V, d(e(a).title), 1),
                e(a).type !== "alert" ? (l(), p("button", {
                  key: 0,
                  type: "button",
                  class: "app-dialog-close",
                  title: "关闭 (Esc)",
                  onClick: t[0] || (t[0] = (o) => e(n).handleCancel())
                }, " ✕ ")) : i("", !0)
              ]),
              s("div", A, [
                e(a).message ? (l(), p("p", E, d(e(a).message), 1)) : i("", !0),
                e(a).type === "prompt" ? (l(), p("div", K, [
                  b(s("input", {
                    ref_key: "inputRef",
                    ref: r,
                    "onUpdate:modelValue": t[1] || (t[1] = (o) => e(a).value = o),
                    type: e(a).inputType,
                    class: "app-dialog-input",
                    placeholder: e(a).placeholder || "请输入…",
                    onKeydown: t[2] || (t[2] = (o) => e(B)(o, () => e(n).handleConfirm()))
                  }, null, 40, N), [
                    [h, e(a).value]
                  ])
                ])) : i("", !0)
              ]),
              s("footer", O, [
                e(a).type !== "alert" ? (l(), p("button", {
                  key: 0,
                  type: "button",
                  class: "app-dialog-btn cancel",
                  onClick: t[3] || (t[3] = (o) => e(n).handleCancel())
                }, d(e(a).cancelText || "取消"), 1)) : i("", !0),
                s("button", {
                  type: "button",
                  class: u(["app-dialog-btn confirm", { danger: e(a).danger }]),
                  onClick: t[4] || (t[4] = (o) => e(n).handleConfirm())
                }, d(e(a).confirmText || "确定"), 3)
              ])
            ], 2)
          ], 32)) : i("", !0)
        ]),
        _: 1
      })
    ]));
  }
}), j = /* @__PURE__ */ D(R, [["__scopeId", "data-v-3cf28766"]]);
export {
  j as default
};
