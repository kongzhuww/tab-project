import { d as be, w as we, o as he, h as _e, b as v, y as le, u as c, e as m, f as o, t as p, k as H, m as G, F as W, p as Se, s as se, q as ne, v as ie, j as Ie, D as Te, g as I, x as s } from "./vendor-vue-F3c1IavX.js";
import { g as T, c as V } from "./trending-store-BsIelLgY.js";
import { t as x } from "./todoist.service-B0IjUgQn.js";
import { n as xe } from "./store-BVpMc6vJ.js";
import { w as Ce, a as je, t as Ee, _ as Me } from "./_plugin-vue_export-helper-BHnenOGm.js";
import { t as Ne } from "./main-workspace-store-D_vm5FbA.js";
import { T as Ve, r as Le, a as Pe } from "./TaskRepositoryLinks-CraYSMVq.js";
import { b as r } from "./repo-detail-store-Co8GZGZ2.js";
import { openTodoistTask as De } from "./task-navigation-BdVRJpbx.js";
import { T as Oe } from "./TodoistDatePickerPopover-C4lGi6bR.js";
import { C as re } from "./main-B6DaGBvP.js";
const Ue = {
  key: 0,
  class: "gh-task-modal-overlay"
}, $e = { class: "gh-task-header-actions" }, Be = ["disabled"], Re = { class: "gh-task-body" }, qe = { class: "repository-reference" }, Ae = { class: "task-destination-selector" }, He = { class: "selector-field" }, Ge = { class: "selector-field" }, We = {
  key: 0,
  class: "task-feedback",
  role: "alert"
}, Xe = {
  key: 1,
  class: "task-receipt"
}, Ye = ["disabled"], Fe = ["disabled"], Je = { key: 0 }, ze = ["disabled"], Ke = ["disabled"], Qe = /* @__PURE__ */ be({
  __name: "GitHubTaskModal",
  setup(Ze) {
    const f = I(() => T.repository), L = s(null), C = s(null);
    let R = !1, X = 0, Y = 0, q = 0, A = 0;
    const k = s([]), j = s([]), i = s(""), u = s(""), E = s(!1), P = s(!1), y = s(""), M = s(""), b = s(""), w = s(""), F = s(null), h = s(!1), D = s(!0), d = s(""), O = s(!1), U = s(!1), l = s(null), S = I(() => "github_task_attempt_v1:" + (f.value?.fullName.toLowerCase() || ""));
    function J(t) {
      return !!(t.inbox_project || t.is_inbox_project || /^(Inbox|收件箱)$/i.test(t.name.trim()));
    }
    function z(t) {
      return J(t) ? Ee("todoist.inbox") || "收件箱" : t.name;
    }
    const ue = I(() => {
      const t = k.value.find((e) => String(e.id) === i.value);
      return t ? z(t) : "未命名项目";
    }), K = I(() => u.value && j.value.find((t) => String(t.id) === u.value)?.name || ""), de = I(() => k.value.map((t) => ({
      value: String(t.id),
      label: z(t),
      icon: J(t) ? "📥" : "📁"
    }))), ve = I(() => {
      const t = [
        { value: "", label: "(无分组 / 默认项目根)", icon: "📑" }
      ];
      return j.value.forEach((e) => {
        t.push({
          value: String(e.id),
          label: e.name,
          icon: "📑"
        });
      }), t;
    });
    async function ce() {
      E.value = !0;
      try {
        const t = await x.getProjects();
        k.value = (t || []).filter((a) => !a.is_deleted && !a.is_archived);
        const e = localStorage.getItem("github_task_last_project_id");
        if (e && k.value.some((a) => String(a.id) === e))
          i.value = e;
        else if (k.value.length > 0) {
          const a = k.value.find((n) => n.inbox_project || n.is_inbox_project || /^(Inbox|收件箱)$/i.test(n.name));
          i.value = String(a ? a.id : k.value[0].id);
        }
        i.value && await Q(i.value);
      } catch (t) {
        d.value = "加载 Todoist 项目失败: " + (t?.message || "请检查登录状态");
      } finally {
        E.value = !1;
      }
    }
    async function Q(t) {
      P.value = !0;
      try {
        const e = await x.getSections(t);
        j.value = (e || []).filter((n) => !!(n && n.id && n.name));
        const a = localStorage.getItem("github_task_last_section_id");
        a && j.value.some((n) => String(n.id) === a) ? u.value = a : u.value = "";
      } catch {
        j.value = [], u.value = "";
      } finally {
        P.value = !1;
      }
    }
    async function me(t) {
      i.value = String(t), localStorage.setItem("github_task_last_project_id", i.value), u.value = "", localStorage.removeItem("github_task_last_section_id"), await Q(i.value);
    }
    function pe(t) {
      u.value = String(t), u.value ? localStorage.setItem("github_task_last_section_id", u.value) : localStorage.removeItem("github_task_last_section_id");
    }
    function Z() {
      if (S.value)
        try {
          const t = localStorage.getItem(S.value);
          if (!t) return;
          const e = JSON.parse(t);
          if (!e || typeof e.requestId != "string" || typeof e.content != "string" || !e.target || typeof e.target.title != "string" || e.repository?.fullName !== f.value?.fullName || e.taskId !== void 0 && typeof e.taskId != "string") throw new Error();
          l.value = e, e.taskId && f.value && (U.value = Le(e.taskId).some((a) => a.fullName.toLowerCase() === f.value.fullName.toLowerCase()));
        } catch {
          O.value = !0, d.value = "上次提交记录不可读，为避免重复创建已暂停。未覆盖记录。";
        }
    }
    we(() => [T.isOpen, T.repository], ([t, e]) => {
      if (t && e) {
        const a = e;
        y.value = "", M.value = `GitHub 仓库: https://github.com/${a.fullName}
${a.description || ""}`.trim(), b.value = "", w.value = "", d.value = "", l.value = null, Z(), ce();
      }
    }, { immediate: !0 });
    function fe(t) {
      if (t.target.closest("button, a, input, select, textarea")) return;
      R = !0;
      const e = L.value;
      if (!e) return;
      const a = e.getBoundingClientRect();
      q = a.left, A = a.top, X = t.clientX, Y = t.clientY, C.value = { x: q, y: A };
      const n = (_) => {
        if (!R) return;
        const $ = _.clientX - X, g = _.clientY - Y;
        C.value = {
          x: Math.max(10, Math.min(window.innerWidth - 120, q + $)),
          y: Math.max(10, Math.min(window.innerHeight - 80, A + g))
        };
      }, N = () => {
        R = !1, window.removeEventListener("mousemove", n), window.removeEventListener("mouseup", N);
      };
      window.addEventListener("mousemove", n), window.addEventListener("mouseup", N);
    }
    function ee(t) {
      if (t.key === "Escape" && T.isOpen) {
        if (h.value) {
          h.value = !1;
          return;
        }
        V.close();
      }
    }
    function te(t) {
      if (!(!T.isOpen || !L.value || h.value) && !L.value.contains(t.target)) {
        if (t.target?.closest(".fo-cover-context-menu, .todoist-date-picker-popover")) return;
        V.close();
      }
    }
    async function ge() {
      if (r.saving || l.value || O.value || !y.value.trim() || !i.value || !D.value || !f.value) return;
      const t = i.value, e = u.value || void 0, a = { ...f.value }, n = ue.value + (K.value ? " / " + K.value : ""), N = {
        content: y.value.trim(),
        description: M.value.trim(),
        project_id: t,
        section_id: e,
        due_string: b.value ? b.value + (w.value ? " " + w.value : "") : void 0
      };
      r.saving = !0, d.value = "";
      try {
        if (!navigator.locks) throw new Error("当前环境不支持跨标签页提交保护，尚未发送。");
        await navigator.locks.request(S.value, { ifAvailable: !0 }, async (_) => {
          if (!_) throw new Error("另一个标签页正在创建这个仓库的任务，请稍后核对。");
          Z(), !(l.value || O.value) && await Ce(async () => {
            const $ = await x.initToken();
            if (document.hidden || !$ || $ !== x.getToken())
              throw new Error("Todoist 未登录或 Token 已变更，请检查账号设置。");
            const g = {
              requestId: crypto.randomUUID(),
              repository: a,
              target: { projectId: t, sectionId: e || "", title: n },
              content: N.content
            };
            localStorage.setItem(S.value, JSON.stringify(g)), l.value = g;
            try {
              const B = await x.createTask(N, g.requestId);
              if (!B || typeof B.id != "string") throw new Error("创建任务返回数据异常");
              g.taskId = B.id, l.value = { ...g };
              try {
                localStorage.setItem(S.value, JSON.stringify(g));
              } catch {
                d.value = "任务已创建，但本机回执保存失败；不要重复创建。";
              }
              x.invalidateWorkspaceSnapshots(), ae(), xe.show({
                appName: "Todoist",
                appType: "todoist",
                title: "任务已创建",
                message: g.content,
                level: "success",
                history: !0,
                target: { type: "todoist-task", taskId: B.id },
                actionLabel: "打开任务",
                duration: 7e3
              }), je.active && Ne.loadWorkspace(void 0, void 0, !0);
            } catch {
              d.value = l.value?.taskId ? "任务已创建，但后续界面更新未完成；不要重复创建。" : "创建结果未确认，请核对 Todoist。已保留提交记录，未自动重试。";
            }
          });
        });
      } catch (_) {
        d.value = _ instanceof Error && !l.value ? _.message : "提交记录保存失败，尚未发送创建请求。";
      } finally {
        r.saving = !1;
      }
    }
    function ae() {
      const t = l.value;
      if (t?.taskId)
        try {
          Pe(t.taskId, t.repository), U.value = !0;
        } catch {
          U.value = !1, d.value = "任务已创建，但关联仓库本地保存失败；可稍后在任务中手动添加。";
        }
    }
    function oe() {
      if (!(r.saving || !l.value))
        try {
          localStorage.removeItem(S.value), l.value = null, d.value = "", y.value = "", M.value = "";
        } catch {
          d.value = "确认记录移除失败，请检查浏览器存储；已保留记录。";
        }
    }
    function ke() {
      oe();
    }
    function ye(t) {
      De(t), V.close();
    }
    return he(() => {
      window.addEventListener("keydown", ee), window.addEventListener("pointerdown", te, !0);
    }), _e(() => {
      window.removeEventListener("keydown", ee), window.removeEventListener("pointerdown", te, !0);
    }), (t, e) => (v(), le(Te, { to: "body" }, [
      c(T).isOpen && f.value ? (v(), m("div", Ue, [
        o("aside", {
          ref_key: "windowRef",
          ref: L,
          class: "gh-task-window",
          style: Ie(C.value ? { position: "fixed", left: `${C.value.x}px`, top: `${C.value.y}px`, margin: "0" } : {}),
          role: "dialog",
          "aria-modal": "false",
          "aria-label": "仓库关联任务与创建栏"
        }, [
          o("header", {
            class: "gh-task-header",
            onMousedown: fe
          }, [
            e[11] || (e[11] = o("div", { class: "gh-task-header-title" }, [
              o("span", { class: "gh-task-badge" }, "🐙 仓库任务"),
              o("small", null, "关联当前 GitHub 仓库")
            ], -1)),
            o("div", $e, [
              o("button", {
                type: "button",
                class: "gh-task-close-btn",
                disabled: c(r).saving,
                title: "关闭 (Esc)",
                onClick: e[0] || (e[0] = //@ts-ignore
                (...a) => c(V).close && c(V).close(...a))
              }, " ✕ ", 8, Be)
            ])
          ], 32),
          o("div", Re, [
            o("div", qe, [
              e[12] || (e[12] = o("span", null, "◇", -1)),
              o("div", null, [
                o("strong", null, p(f.value.fullName), 1),
                o("small", null, p(f.value.description || "创建后自动关联此仓库"), 1)
              ])
            ]),
            o("div", Ae, [
              o("div", He, [
                e[13] || (e[13] = o("span", { class: "selector-title" }, "📁 目标项目", -1)),
                H(re, {
                  modelValue: i.value,
                  "onUpdate:modelValue": e[1] || (e[1] = (a) => i.value = a),
                  options: de.value,
                  disabled: c(r).saving || E.value,
                  placeholder: E.value ? "正在加载项目…" : "选择项目",
                  onChange: me
                }, null, 8, ["modelValue", "options", "disabled", "placeholder"])
              ]),
              o("div", Ge, [
                e[14] || (e[14] = o("span", { class: "selector-title" }, "📑 目标分组 (板块)", -1)),
                H(re, {
                  modelValue: u.value,
                  "onUpdate:modelValue": e[2] || (e[2] = (a) => u.value = a),
                  options: ve.value,
                  disabled: c(r).saving || P.value,
                  placeholder: P.value ? "正在加载板块…" : "(无分组 / 默认项目根)",
                  onChange: pe
                }, null, 8, ["modelValue", "options", "disabled", "placeholder"])
              ])
            ]),
            d.value ? (v(), m("p", We, p(d.value), 1)) : G("", !0),
            l.value ? (v(), m("section", Xe, [
              l.value.taskId ? (v(), m(W, { key: 0 }, [
                e[15] || (e[15] = o("strong", null, "任务已创建", -1)),
                o("p", null, p(l.value.content), 1),
                o("button", {
                  type: "button",
                  class: "task-open-link",
                  disabled: c(r).saving,
                  onClick: e[3] || (e[3] = (a) => ye(l.value.taskId))
                }, "在插件中打开任务 →", 8, Ye),
                H(Ve, {
                  "task-id": l.value.taskId
                }, null, 8, ["task-id"]),
                U.value ? (v(), m("button", {
                  key: 1,
                  type: "button",
                  onClick: ke
                }, "继续创建")) : (v(), m("button", {
                  key: 0,
                  type: "button",
                  disabled: c(r).saving,
                  onClick: ae
                }, "仅重试仓库关联", 8, Fe))
              ], 64)) : (v(), m(W, { key: 1 }, [
                o("strong", null, p(c(r).saving ? "正在创建任务…" : "上次提交结果未确认"), 1),
                o("p", null, p(l.value.content), 1),
                c(r).saving ? (v(), m("small", Je, "正在提交至“" + p(l.value.target.title) + "”，请稍候。", 1)) : (v(), m(W, { key: 1 }, [
                  o("small", null, "请先在 Todoist 核对“" + p(l.value.target.title) + "”。未自动重新提交，避免重复创建。", 1),
                  o("button", {
                    type: "button",
                    onClick: oe
                  }, "我已核对，允许新建")
                ], 64))
              ], 64))
            ])) : (v(), m("form", {
              key: 2,
              onSubmit: Se(ge, ["prevent"])
            }, [
              o("fieldset", {
                disabled: c(r).saving || O.value
              }, [
                o("label", null, [
                  e[16] || (e[16] = se(" 任务名称 ", -1)),
                  ne(o("textarea", {
                    "onUpdate:modelValue": e[4] || (e[4] = (a) => y.value = a),
                    rows: "2",
                    maxlength: "500",
                    placeholder: "要在这个仓库上做什么？",
                    required: ""
                  }, null, 512), [
                    [ie, y.value]
                  ])
                ]),
                o("label", null, [
                  e[17] || (e[17] = se(" 描述 ", -1)),
                  ne(o("textarea", {
                    "onUpdate:modelValue": e[5] || (e[5] = (a) => M.value = a),
                    rows: "3",
                    maxlength: "16000",
                    placeholder: "记录目标、步骤或想法（可选）"
                  }, null, 512), [
                    [ie, M.value]
                  ])
                ]),
                e[18] || (e[18] = o("label", null, "截止日期", -1)),
                o("button", {
                  ref_key: "dateAnchor",
                  ref: F,
                  type: "button",
                  class: "task-date-button",
                  onClick: e[6] || (e[6] = (a) => h.value = !h.value)
                }, "▦ " + p(b.value ? b.value + (w.value ? " " + w.value : "") : "添加日期与时间"), 513),
                h.value ? (v(), le(Oe, {
                  key: 0,
                  modelValue: b.value,
                  "onUpdate:modelValue": e[7] || (e[7] = (a) => b.value = a),
                  "time-value": w.value,
                  "onUpdate:timeValue": e[8] || (e[8] = (a) => w.value = a),
                  "anchor-el": F.value,
                  onTimeValidity: e[9] || (e[9] = (a) => D.value = a),
                  onClose: e[10] || (e[10] = (a) => {
                    h.value = !1, D.value = !0;
                  })
                }, null, 8, ["modelValue", "time-value", "anchor-el"])) : G("", !0),
                e[19] || (e[19] = o("p", { class: "task-local-note" }, "任务名称、描述和截止日期提交至 Todoist；关联仓库双向保存在本机。", -1)),
                o("button", {
                  type: "submit",
                  class: "create-task",
                  disabled: !y.value.trim() || !i.value || !D.value || E.value
                }, p(c(r).saving ? "正在创建…" : "创建任务"), 9, Ke)
              ], 8, ze)
            ], 32))
          ])
        ], 4)
      ])) : G("", !0)
    ]));
  }
}), vt = /* @__PURE__ */ Me(Qe, [["__scopeId", "data-v-417f3202"]]);
export {
  vt as default
};
