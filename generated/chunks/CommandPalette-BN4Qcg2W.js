import { d as V, w as q, n as h, e as n, y as B, u as c, f as o, i as e, j as g, p as M, v as N, F as R, k as z, h as f, t as u, l as m, q as v, g as A, m as K, D as U, s as x, x as C } from "./vendor-vue-DOKIb4WN.js";
import { A as b } from "./AppIcon-CffZG8Sg.js";
import { g as $ } from "./glass-surface-BAxKpsVS.js";
import { i as F, _ as G } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { S as l, T as r, U as O } from "./main-DqqsUm3Z.js";
const j = { class: "lw-cmd-input-bar" }, L = {
  class: "lw-cmd-search-icon",
  "aria-hidden": "true"
}, Q = ["data-index", "onMouseenter", "onClick"], H = { class: "lw-cmd-item-main" }, J = { class: "lw-cmd-title" }, W = {
  key: 0,
  class: "lw-cmd-desc"
}, X = { class: "lw-cmd-item-meta" }, Y = {
  key: 0,
  class: "lw-cmd-running-dot"
}, Z = {
  key: 1,
  class: "lw-cmd-enter-hint"
}, ee = {
  key: 1,
  class: "lw-cmd-empty"
}, te = { class: "lw-cmd-footer" }, se = { class: "lw-cmd-footer-stats" }, ae = /* @__PURE__ */ V({
  __name: "CommandPalette",
  setup(le) {
    const y = $({ role: "modal", active: !0, radius: 16 }), p = x(null), w = x(null), k = C({
      get: () => l.query,
      set: (t) => r.setQuery(t)
    }), i = C(() => O.search(l.query, 40));
    q(
      () => l.isOpen,
      (t) => {
        t && h(() => {
          p.value?.focus(), p.value?.select();
        });
      }
    );
    function I() {
      l.selectedIndex = 0;
    }
    function D(t) {
      if (F(t)) return;
      const s = i.value.length;
      if (t.key === "ArrowDown")
        t.preventDefault(), r.selectNext(s), _();
      else if (t.key === "ArrowUp")
        t.preventDefault(), r.selectPrev(s), _();
      else if (t.key === "Enter") {
        t.preventDefault();
        const a = i.value[l.selectedIndex];
        a && r.executeCommand(a);
      } else t.key === "Escape" && (t.preventDefault(), r.close());
    }
    function _() {
      h(() => {
        const t = w.value;
        if (!t) return;
        const s = t.querySelector(`.lw-cmd-item[data-index="${l.selectedIndex}"]`);
        s && s.scrollIntoView({ block: "nearest", behavior: "smooth" });
      });
    }
    function S(t) {
      r.executeCommand(t);
    }
    function E() {
      r.close();
    }
    function P(t) {
      switch (t) {
        case "界面":
          return "cat-ui";
        case "音乐":
          return "cat-music";
        case "待办":
          return "cat-todoist";
        case "系统":
          return "cat-system";
        case "通知":
          return "cat-notify";
        case "课表":
          return "cat-schedule";
        case "天气":
          return "cat-weather";
        case "壁纸":
          return "cat-wallpaper";
        default:
          return "cat-default";
      }
    }
    return (t, s) => (n(), B(U, { to: "body" }, [
      c(l).isOpen ? (n(), o("div", {
        key: 0,
        class: "lw-cmd-overlay",
        onMousedown: K(E, ["self"])
      }, [
        e("div", {
          class: f(["lw-cmd-modal", c(y).class]),
          style: A(c(y).style),
          role: "dialog",
          "aria-modal": "true",
          "aria-label": "全局命令中心"
        }, [
          e("div", j, [
            e("span", L, [
              g(b, {
                name: "search",
                size: 18
              })
            ]),
            M(e("input", {
              ref_key: "inputRef",
              ref: p,
              type: "text",
              class: "lw-cmd-input",
              placeholder: "搜索全局功能、工具操作或输入命令关键词…",
              "onUpdate:modelValue": s[0] || (s[0] = (a) => k.value = a),
              onInput: I,
              onKeydown: D,
              autocomplete: "off",
              spellcheck: "false"
            }, null, 544), [
              [N, k.value]
            ]),
            s[1] || (s[1] = e("kbd", { class: "lw-cmd-badge" }, "ESC 关闭", -1))
          ]),
          e("div", {
            class: "lw-cmd-list-wrap",
            ref_key: "listRef",
            ref: w
          }, [
            i.value.length > 0 ? (n(!0), o(R, { key: 0 }, z(i.value, (a, d) => (n(), o("div", {
              key: a.id,
              class: f(["lw-cmd-item", { "is-selected": d === c(l).selectedIndex }]),
              "data-index": d,
              onMouseenter: (T) => c(l).selectedIndex = d,
              onClick: (T) => S(a)
            }, [
              e("div", H, [
                e("span", {
                  class: f(["lw-cmd-category-tag", P(a.category)])
                }, u(a.category), 3),
                e("span", J, u(a.title), 1),
                a.description ? (n(), o("span", W, u(a.description), 1)) : m("", !0)
              ]),
              e("div", X, [
                a.running ? (n(), o("span", Y, "执行中…")) : m("", !0),
                d === c(l).selectedIndex ? (n(), o("kbd", Z, "↵ 执行")) : m("", !0)
              ])
            ], 42, Q))), 128)) : (n(), o("div", ee, [
              g(b, {
                name: "search",
                size: 24
              }),
              s[2] || (s[2] = e("p", null, "未找到匹配的命令或操作", -1)),
              s[3] || (s[3] = e("small", null, "尝试搜索如“音乐”、“待办”、“刷新”、“课表”或“开屏”", -1))
            ]))
          ], 512),
          e("footer", te, [
            s[4] || (s[4] = e("div", { class: "lw-cmd-footer-tips" }, [
              e("span", null, [
                e("kbd", null, "↑"),
                e("kbd", null, "↓"),
                v(" 移动选择")
              ]),
              e("span", null, [
                e("kbd", null, "↵"),
                v(" 执行操作")
              ]),
              e("span", null, [
                e("kbd", null, "Ctrl+K"),
                v(" 唤出面板")
              ])
            ], -1)),
            e("div", se, " 共 " + u(i.value.length) + " 项操作可用 ", 1)
          ])
        ], 6)
      ], 32)) : m("", !0)
    ]));
  }
}), de = /* @__PURE__ */ G(ae, [["__scopeId", "data-v-7cb2d445"]]);
export {
  de as default
};
