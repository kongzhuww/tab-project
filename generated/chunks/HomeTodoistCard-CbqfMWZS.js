import { d as S, b as x, o as w, e as s, f as e, i as t, t as d, u as l, F as f, k, l as v, h as u, m as F, g as L, x as c, s as N } from "./vendor-vue-DOKIb4WN.js";
import { e as o, t as y } from "./main-workspace-store-BrCJTas0.js";
import { l as h, r as z } from "./main-DqqsUm3Z.js";
import { g as B } from "./glass-surface-BAxKpsVS.js";
import { a as H } from "./nested-wheel-scroll-NKhZepcT.js";
import { _ as P } from "./_plugin-vue_export-helper-ChBdJx0p.js";
const W = { class: "card-head todoist-home-head" }, j = { class: "todoist-home-view-badge" }, G = {
  key: 0,
  class: "muted small todoist-home-status"
}, I = {
  key: 1,
  class: "muted small todoist-home-status"
}, M = {
  key: 2,
  class: "muted small todoist-home-status"
}, R = { class: "todoist-home-col-head" }, V = { class: "todoist-home-col-title" }, $ = { class: "todoist-home-col-count" }, D = { class: "todoist-home-tasks" }, E = {
  key: 0,
  class: "todoist-home-col-empty"
}, O = ["aria-label", "onClick"], U = { class: "todoist-home-task-body" }, q = { class: "todoist-home-task-title" }, A = /* @__PURE__ */ S({
  __name: "HomeTodoistCard",
  setup(J) {
    const g = c(() => z.homeSkin === "classic"), p = c(
      () => g.value ? { class: [], style: {} } : B({ active: !0, blur: 22, saturate: 165, radius: 18 })
    ), b = c(() => ({
      ...p.value.style,
      fontFamily: h.bottom.fontFamily,
      ...h.bottom.isCustomColor ? { color: h.bottom.colorHex } : {}
    })), T = c(() => o.view === "projects" ? o.activeProjectName || "项目" : o.view === "today" ? "今天" : "收件箱"), r = N(null);
    let m = null;
    function C(_) {
      y.dispatch("toggle-task", { taskId: _ });
    }
    return x(() => {
      o.columns.length === 0 && !o.loading && y.loadWorkspace(void 0, void 0, !1, !0), r.value && (m = H(r.value, { priority: "vertical", speed: 0.45 }));
    }), w(() => {
      m?.(), m = null;
    }), (_, i) => (s(), e("section", {
      class: u(["launcher-group launcher-todoist-home size-large", p.value.class]),
      style: L(b.value),
      "aria-label": "Todoist"
    }, [
      t("header", W, [
        i[0] || (i[0] = t("span", { class: "bar todoist-red" }, null, -1)),
        i[1] || (i[1] = t("strong", { class: "title" }, "Todoist", -1)),
        t("span", j, d(T.value), 1)
      ]),
      t("div", {
        ref_key: "sectionsRef",
        ref: r,
        class: "todoist-home-board-sections"
      }, [
        l(o).loading && !l(o).columns.length ? (s(), e("p", G, " 正在加载任务... ")) : l(o).accountConfigured === !1 && !l(o).columns.length ? (s(), e("p", I, " 未配置 Todoist 账号，请在 Todoist 面板中完成登录 ")) : l(o).columns.length ? (s(!0), e(f, { key: 3 }, k(l(o).columns, (n) => (s(), e("div", {
          key: n.sectionId || n.title,
          class: "todoist-home-col"
        }, [
          t("div", R, [
            t("span", V, d(n.title), 1),
            t("span", $, d(n.tasks.length), 1)
          ]),
          t("ul", D, [
            n.tasks.length ? v("", !0) : (s(), e("li", E, "暂无任务")),
            (s(!0), e(f, null, k(n.tasks, (a) => (s(), e("li", {
              key: a.id,
              class: u(["todoist-home-task", { completed: a.completed }])
            }, [
              t("button", {
                type: "button",
                class: "todoist-home-check",
                "aria-label": `完成任务：${a.content}`,
                onClick: F((K) => C(a.id), ["stop"])
              }, [...i[2] || (i[2] = [
                t("span", { class: "todoist-home-check-dot" }, null, -1)
              ])], 8, O),
              t("div", U, [
                t("span", q, d(a.content), 1),
                a.dueText ? (s(), e("span", {
                  key: 0,
                  class: u(["todoist-home-task-due", { overdue: a.isOverdue }])
                }, d(a.dueText), 3)) : v("", !0)
              ])
            ], 2))), 128))
          ])
        ]))), 128)) : (s(), e("p", M, d(l(o).emptyText || "当前板块暂无任务"), 1))
      ], 512)
    ], 6));
  }
}), st = /* @__PURE__ */ P(A, [["__scopeId", "data-v-f9361bbb"]]);
export {
  st as default
};
