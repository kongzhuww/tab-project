import { d as w, o as x, h as L, b as u, e as f, f as s, t as y, u as h, F as k, l as b, m as S, n as _, p as H, j as V, g as T, x as W } from "./vendor-vue-F3c1IavX.js";
import { e as n, t as C } from "./main-workspace-store-D_vm5FbA.js";
import { K as N, j as g } from "./main-Dg4m13on.js";
import { _ as F } from "./_plugin-vue_export-helper-BHnenOGm.js";
function M(t, o = 0.45) {
  const e = Number.isFinite(o) && o > 0 ? o : 0.45;
  return t * e;
}
function j(t, o, e = 1) {
  if (!t || o === 0) return !1;
  const l = t.scrollHeight - t.clientHeight;
  return l <= e ? !1 : o < 0 ? t.scrollTop > e : t.scrollTop < l - e;
}
function z(t, o, e = 1) {
  if (!t || o === 0) return !1;
  const l = t.scrollWidth - t.clientWidth;
  return l <= e ? !1 : o < 0 ? t.scrollLeft > e : t.scrollLeft < l - e;
}
function D(t, o, e, l = "vertical", a = 1) {
  const m = j(t, e, a), p = z(o, e, a);
  return l === "horizontal" ? p ? "horizontal" : m ? "vertical" : "none" : m ? "vertical" : p ? "horizontal" : "none";
}
function Y(t, o) {
  let e = t instanceof HTMLElement ? t : null;
  for (; e && e !== o; ) {
    const a = window.getComputedStyle(e).overflowY;
    if ((a === "auto" || a === "scroll" || a === "overlay") && e.scrollHeight - e.clientHeight > 1)
      return e;
    e = e.parentElement;
  }
  return null;
}
function B(t, o = {}) {
  const e = o.priority ?? "vertical", l = o.edgeTolerance ?? 1, a = o.speed ?? 0.45, m = o.resolveVerticalContainer ?? Y, p = (i) => {
    const c = Math.abs(i.deltaY) >= Math.abs(i.deltaX) ? i.deltaY : i.deltaX;
    if (c === 0) return;
    const d = m(i.target, t), r = D(d, t, c, e, l), v = M(c, a);
    r === "horizontal" ? (i.preventDefault(), t.scrollLeft += v) : r === "vertical" && d && (i.preventDefault(), d.scrollTop += v);
  };
  return t.addEventListener("wheel", p, { passive: !1 }), () => {
    t.removeEventListener("wheel", p);
  };
}
const R = { class: "card-head todoist-home-head" }, E = { class: "todoist-home-view-badge" }, G = {
  key: 0,
  class: "muted small todoist-home-status"
}, I = {
  key: 1,
  class: "muted small todoist-home-status"
}, P = {
  key: 2,
  class: "muted small todoist-home-status"
}, X = { class: "todoist-home-col-head" }, $ = { class: "todoist-home-col-title" }, A = { class: "todoist-home-col-count" }, K = { class: "todoist-home-tasks" }, O = {
  key: 0,
  class: "todoist-home-col-empty"
}, U = ["aria-label", "onClick"], q = { class: "todoist-home-task-body" }, J = { class: "todoist-home-task-title" }, Q = /* @__PURE__ */ w({
  __name: "HomeTodoistCard",
  setup(t) {
    const o = N({ active: !0, blur: 22, saturate: 165, radius: 18 }), e = T(() => ({
      ...o.style,
      fontFamily: g.bottom.fontFamily,
      ...g.bottom.isCustomColor ? { color: g.bottom.colorHex } : {}
    })), l = T(() => n.view === "projects" ? n.activeProjectName || "项目" : n.view === "today" ? "今天" : "收件箱"), a = W(null);
    let m = null;
    function p(i) {
      C.dispatch("toggle-task", { taskId: i });
    }
    return x(() => {
      n.columns.length === 0 && !n.loading && C.loadWorkspace(void 0, void 0, !1, !0), a.value && (m = B(a.value, { priority: "vertical", speed: 0.45 }));
    }), L(() => {
      m?.(), m = null;
    }), (i, c) => (u(), f("section", {
      class: _(["launcher-group launcher-todoist-home size-large", h(o).class]),
      style: V(e.value),
      "aria-label": "Todoist"
    }, [
      s("header", R, [
        c[0] || (c[0] = s("span", { class: "bar todoist-red" }, null, -1)),
        c[1] || (c[1] = s("strong", { class: "title" }, "Todoist", -1)),
        s("span", E, y(l.value), 1)
      ]),
      s("div", {
        ref_key: "sectionsRef",
        ref: a,
        class: "todoist-home-board-sections"
      }, [
        h(n).loading && !h(n).columns.length ? (u(), f("p", G, " 正在加载任务... ")) : h(n).accountConfigured === !1 && !h(n).columns.length ? (u(), f("p", I, " 未配置 Todoist 账号，请在 Todoist 面板中完成登录 ")) : h(n).columns.length ? (u(!0), f(k, { key: 3 }, b(h(n).columns, (d) => (u(), f("div", {
          key: d.sectionId || d.title,
          class: "todoist-home-col"
        }, [
          s("div", X, [
            s("span", $, y(d.title), 1),
            s("span", A, y(d.tasks.length), 1)
          ]),
          s("ul", K, [
            d.tasks.length ? S("", !0) : (u(), f("li", O, "暂无任务")),
            (u(!0), f(k, null, b(d.tasks, (r) => (u(), f("li", {
              key: r.id,
              class: _(["todoist-home-task", { completed: r.completed }])
            }, [
              s("button", {
                type: "button",
                class: "todoist-home-check",
                "aria-label": `完成任务：${r.content}`,
                onClick: H((v) => p(r.id), ["stop"])
              }, [...c[2] || (c[2] = [
                s("span", { class: "todoist-home-check-dot" }, null, -1)
              ])], 8, U),
              s("div", q, [
                s("span", J, y(r.content), 1),
                r.dueText ? (u(), f("span", {
                  key: 0,
                  class: _(["todoist-home-task-due", { overdue: r.isOverdue }])
                }, y(r.dueText), 3)) : S("", !0)
              ])
            ], 2))), 128))
          ])
        ]))), 128)) : (u(), f("p", P, y(h(n).emptyText || "当前板块暂无任务"), 1))
      ], 512)
    ], 6));
  }
}), st = /* @__PURE__ */ F(Q, [["__scopeId", "data-v-3970a889"]]);
export {
  st as default
};
