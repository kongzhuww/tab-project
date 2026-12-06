import { d as he, w as _e, b as Se, o as Ie, e as c, y as ne, u as i, f as m, i as o, j as V, q as H, t as p, l as z, F as W, m as Te, p as ie, v as re, g as xe, h as Ce, D as je, x as I, s } from "./vendor-vue-DOKIb4WN.js";
import { A as ue } from "./AppIcon-CffZG8Sg.js";
import { g as Ee } from "./glass-surface-BAxKpsVS.js";
import { g as T, c as P } from "./trending-store-BoF_WL8M.js";
import { t as x } from "./todoist.service-Fa3TJ5CW.js";
import { n as Me } from "./store-BB1cxibH.js";
import { w as Ne, a as Ve, t as Pe, _ as Le } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { t as De } from "./main-workspace-store-BrCJTas0.js";
import { T as Oe, r as Ue, a as $e } from "./TaskRepositoryLinks-DbvTS1e1.js";
import { b as u } from "./repo-detail-store-BlaQ8Wlm.js";
import { openTodoistTask as Ae } from "./task-navigation-BNVDDE3p.js";
import { T as Be } from "./TodoistDatePickerPopover-DVGxIe2Z.js";
import { C as de } from "./CustomSelect-CVWWNcmR.js";
const Ge = {
  key: 0,
  class: "gh-task-modal-overlay"
}, Re = { class: "gh-task-header-title" }, qe = { class: "gh-task-badge" }, He = { class: "gh-task-header-actions" }, ze = ["disabled"], We = { class: "gh-task-body" }, Xe = { class: "repository-reference" }, Ye = { class: "task-destination-selector" }, Fe = { class: "selector-field" }, Je = { class: "selector-field" }, Ke = {
  key: 0,
  class: "task-feedback",
  role: "alert"
}, Qe = {
  key: 1,
  class: "task-receipt"
}, Ze = ["disabled"], et = ["disabled"], tt = { key: 0 }, at = ["disabled"], ot = ["disabled"], lt = /* @__PURE__ */ he({
  __name: "GitHubTaskModal",
  setup(st) {
    const X = Ee({ role: "modal", active: !0, radius: 12 }), f = I(() => T.repository), L = s(null), C = s(null);
    let G = !1, Y = 0, F = 0, R = 0, q = 0;
    const k = s([]), j = s([]), r = s(""), d = s(""), E = s(!1), D = s(!1), y = s(""), M = s(""), b = s(""), w = s(""), J = s(null), h = s(!1), O = s(!0), v = s(""), U = s(!1), $ = s(!1), l = s(null), S = I(() => "github_task_attempt_v1:" + (f.value?.fullName.toLowerCase() || ""));
    function K(t) {
      return !!(t.inbox_project || t.is_inbox_project || /^(Inbox|收件箱)$/i.test(t.name.trim()));
    }
    function Q(t) {
      return K(t) ? Pe("todoist.inbox") || "收件箱" : t.name;
    }
    const ve = I(() => {
      const t = k.value.find((e) => String(e.id) === r.value);
      return t ? Q(t) : "未命名项目";
    }), Z = I(() => d.value && j.value.find((t) => String(t.id) === d.value)?.name || ""), ce = I(() => k.value.map((t) => ({
      value: String(t.id),
      label: Q(t),
      icon: K(t) ? "📥" : "📁"
    }))), me = I(() => {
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
    async function pe() {
      E.value = !0;
      try {
        const t = await x.getProjects();
        k.value = (t || []).filter((a) => !a.is_deleted && !a.is_archived);
        const e = localStorage.getItem("github_task_last_project_id");
        if (e && k.value.some((a) => String(a.id) === e))
          r.value = e;
        else if (k.value.length > 0) {
          const a = k.value.find((n) => n.inbox_project || n.is_inbox_project || /^(Inbox|收件箱)$/i.test(n.name));
          r.value = String(a ? a.id : k.value[0].id);
        }
        r.value && await ee(r.value);
      } catch (t) {
        v.value = "加载 Todoist 项目失败: " + (t?.message || "请检查登录状态");
      } finally {
        E.value = !1;
      }
    }
    async function ee(t) {
      D.value = !0;
      try {
        const e = await x.getSections(t);
        j.value = (e || []).filter((n) => !!(n && n.id && n.name));
        const a = localStorage.getItem("github_task_last_section_id");
        a && j.value.some((n) => String(n.id) === a) ? d.value = a : d.value = "";
      } catch {
        j.value = [], d.value = "";
      } finally {
        D.value = !1;
      }
    }
    async function fe(t) {
      r.value = String(t), localStorage.setItem("github_task_last_project_id", r.value), d.value = "", localStorage.removeItem("github_task_last_section_id"), await ee(r.value);
    }
    function ge(t) {
      d.value = String(t), d.value ? localStorage.setItem("github_task_last_section_id", d.value) : localStorage.removeItem("github_task_last_section_id");
    }
    function te() {
      if (S.value)
        try {
          const t = localStorage.getItem(S.value);
          if (!t) return;
          const e = JSON.parse(t);
          if (!e || typeof e.requestId != "string" || typeof e.content != "string" || !e.target || typeof e.target.title != "string" || e.repository?.fullName !== f.value?.fullName || e.taskId !== void 0 && typeof e.taskId != "string") throw new Error();
          l.value = e, e.taskId && f.value && ($.value = Ue(e.taskId).some((a) => a.fullName.toLowerCase() === f.value.fullName.toLowerCase()));
        } catch {
          U.value = !0, v.value = "上次提交记录不可读，为避免重复创建已暂停。未覆盖记录。";
        }
    }
    _e(() => [T.isOpen, T.repository], ([t, e]) => {
      if (t && e) {
        const a = e;
        y.value = "", M.value = `GitHub 仓库: https://github.com/${a.fullName}
${a.description || ""}`.trim(), b.value = "", w.value = "", v.value = "", l.value = null, te(), pe();
      }
    }, { immediate: !0 });
    function ke(t) {
      if (t.target.closest("button, a, input, select, textarea")) return;
      G = !0;
      const e = L.value;
      if (!e) return;
      const a = e.getBoundingClientRect();
      R = a.left, q = a.top, Y = t.clientX, F = t.clientY, C.value = { x: R, y: q };
      const n = (_) => {
        if (!G) return;
        const A = _.clientX - Y, g = _.clientY - F;
        C.value = {
          x: Math.max(10, Math.min(window.innerWidth - 120, R + A)),
          y: Math.max(10, Math.min(window.innerHeight - 80, q + g))
        };
      }, N = () => {
        G = !1, window.removeEventListener("mousemove", n), window.removeEventListener("mouseup", N);
      };
      window.addEventListener("mousemove", n), window.addEventListener("mouseup", N);
    }
    function ae(t) {
      if (t.key === "Escape" && T.isOpen) {
        if (h.value) {
          h.value = !1;
          return;
        }
        P.close();
      }
    }
    function oe(t) {
      if (!(!T.isOpen || !L.value || h.value) && !L.value.contains(t.target)) {
        if (t.target?.closest(".fo-cover-context-menu, .todoist-date-picker-popover")) return;
        P.close();
      }
    }
    async function ye() {
      if (u.saving || l.value || U.value || !y.value.trim() || !r.value || !O.value || !f.value) return;
      const t = r.value, e = d.value || void 0, a = { ...f.value }, n = ve.value + (Z.value ? " / " + Z.value : ""), N = {
        content: y.value.trim(),
        description: M.value.trim(),
        project_id: t,
        section_id: e,
        due_string: b.value ? b.value + (w.value ? " " + w.value : "") : void 0
      };
      u.saving = !0, v.value = "";
      try {
        if (!navigator.locks) throw new Error("当前环境不支持跨标签页提交保护，尚未发送。");
        await navigator.locks.request(S.value, { ifAvailable: !0 }, async (_) => {
          if (!_) throw new Error("另一个标签页正在创建这个仓库的任务，请稍后核对。");
          te(), !(l.value || U.value) && await Ne(async () => {
            const A = await x.initToken();
            if (document.hidden || !A || A !== x.getToken())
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
                v.value = "任务已创建，但本机回执保存失败；不要重复创建。";
              }
              x.invalidateWorkspaceSnapshots(), le(), Me.show({
                appName: "Todoist",
                appType: "todoist",
                title: "任务已创建",
                message: g.content,
                level: "success",
                history: !0,
                target: { type: "todoist-task", taskId: B.id },
                actionLabel: "打开任务",
                duration: 7e3
              }), Ve.active && De.loadWorkspace(void 0, void 0, !0);
            } catch {
              v.value = l.value?.taskId ? "任务已创建，但后续界面更新未完成；不要重复创建。" : "创建结果未确认，请核对 Todoist。已保留提交记录，未自动重试。";
            }
          });
        });
      } catch (_) {
        v.value = _ instanceof Error && !l.value ? _.message : "提交记录保存失败，尚未发送创建请求。";
      } finally {
        u.saving = !1;
      }
    }
    function le() {
      const t = l.value;
      if (t?.taskId)
        try {
          $e(t.taskId, t.repository), $.value = !0;
        } catch {
          $.value = !1, v.value = "任务已创建，但关联仓库本地保存失败；可稍后在任务中手动添加。";
        }
    }
    function se() {
      if (!(u.saving || !l.value))
        try {
          localStorage.removeItem(S.value), l.value = null, v.value = "", y.value = "", M.value = "";
        } catch {
          v.value = "确认记录移除失败，请检查浏览器存储；已保留记录。";
        }
    }
    function be() {
      se();
    }
    function we(t) {
      Ae(t), P.close();
    }
    return Se(() => {
      window.addEventListener("keydown", ae), window.addEventListener("pointerdown", oe, !0);
    }), Ie(() => {
      window.removeEventListener("keydown", ae), window.removeEventListener("pointerdown", oe, !0);
    }), (t, e) => (c(), ne(je, { to: "body" }, [
      i(T).isOpen && f.value ? (c(), m("div", Ge, [
        o("aside", {
          ref_key: "windowRef",
          ref: L,
          class: Ce(["gh-task-window", i(X).class]),
          style: xe([i(X).style, C.value ? { position: "fixed", left: `${C.value.x}px`, top: `${C.value.y}px`, margin: "0" } : {}]),
          role: "dialog",
          "aria-modal": "false",
          "aria-label": "仓库关联任务与创建栏"
        }, [
          o("header", {
            class: "gh-task-header",
            onMousedown: ke
          }, [
            o("div", Re, [
              o("span", qe, [
                V(ue, {
                  name: "github",
                  size: 14
                }),
                e[11] || (e[11] = H(" 仓库任务", -1))
              ]),
              e[12] || (e[12] = o("small", null, "关联当前 GitHub 仓库", -1))
            ]),
            o("div", He, [
              o("button", {
                type: "button",
                class: "gh-task-close-btn",
                disabled: i(u).saving,
                title: "关闭 (Esc)",
                "aria-label": "关闭",
                onClick: e[0] || (e[0] = //@ts-ignore
                (...a) => i(P).close && i(P).close(...a))
              }, [
                V(ue, {
                  name: "close",
                  size: 14
                })
              ], 8, ze)
            ])
          ], 32),
          o("div", We, [
            o("div", Xe, [
              e[13] || (e[13] = o("span", null, "◇", -1)),
              o("div", null, [
                o("strong", null, p(f.value.fullName), 1),
                o("small", null, p(f.value.description || "创建后自动关联此仓库"), 1)
              ])
            ]),
            o("div", Ye, [
              o("div", Fe, [
                e[14] || (e[14] = o("span", { class: "selector-title" }, "📁 目标项目", -1)),
                V(de, {
                  modelValue: r.value,
                  "onUpdate:modelValue": e[1] || (e[1] = (a) => r.value = a),
                  options: ce.value,
                  disabled: i(u).saving || E.value,
                  placeholder: E.value ? "正在加载项目…" : "选择项目",
                  onChange: fe
                }, null, 8, ["modelValue", "options", "disabled", "placeholder"])
              ]),
              o("div", Je, [
                e[15] || (e[15] = o("span", { class: "selector-title" }, "📑 目标分组 (板块)", -1)),
                V(de, {
                  modelValue: d.value,
                  "onUpdate:modelValue": e[2] || (e[2] = (a) => d.value = a),
                  options: me.value,
                  disabled: i(u).saving || D.value,
                  placeholder: D.value ? "正在加载板块…" : "(无分组 / 默认项目根)",
                  onChange: ge
                }, null, 8, ["modelValue", "options", "disabled", "placeholder"])
              ])
            ]),
            v.value ? (c(), m("p", Ke, p(v.value), 1)) : z("", !0),
            l.value ? (c(), m("section", Qe, [
              l.value.taskId ? (c(), m(W, { key: 0 }, [
                e[16] || (e[16] = o("strong", null, "任务已创建", -1)),
                o("p", null, p(l.value.content), 1),
                o("button", {
                  type: "button",
                  class: "task-open-link",
                  disabled: i(u).saving,
                  onClick: e[3] || (e[3] = (a) => we(l.value.taskId))
                }, "在插件中打开任务 →", 8, Ze),
                V(Oe, {
                  "task-id": l.value.taskId
                }, null, 8, ["task-id"]),
                $.value ? (c(), m("button", {
                  key: 1,
                  type: "button",
                  onClick: be
                }, "继续创建")) : (c(), m("button", {
                  key: 0,
                  type: "button",
                  disabled: i(u).saving,
                  onClick: le
                }, "仅重试仓库关联", 8, et))
              ], 64)) : (c(), m(W, { key: 1 }, [
                o("strong", null, p(i(u).saving ? "正在创建任务…" : "上次提交结果未确认"), 1),
                o("p", null, p(l.value.content), 1),
                i(u).saving ? (c(), m("small", tt, "正在提交至“" + p(l.value.target.title) + "”，请稍候。", 1)) : (c(), m(W, { key: 1 }, [
                  o("small", null, "请先在 Todoist 核对“" + p(l.value.target.title) + "”。未自动重新提交，避免重复创建。", 1),
                  o("button", {
                    type: "button",
                    onClick: se
                  }, "我已核对，允许新建")
                ], 64))
              ], 64))
            ])) : (c(), m("form", {
              key: 2,
              onSubmit: Te(ye, ["prevent"])
            }, [
              o("fieldset", {
                disabled: i(u).saving || U.value
              }, [
                o("label", null, [
                  e[17] || (e[17] = H(" 任务名称 ", -1)),
                  ie(o("textarea", {
                    "onUpdate:modelValue": e[4] || (e[4] = (a) => y.value = a),
                    rows: "2",
                    maxlength: "500",
                    placeholder: "要在这个仓库上做什么？",
                    required: ""
                  }, null, 512), [
                    [re, y.value]
                  ])
                ]),
                o("label", null, [
                  e[18] || (e[18] = H(" 描述 ", -1)),
                  ie(o("textarea", {
                    "onUpdate:modelValue": e[5] || (e[5] = (a) => M.value = a),
                    rows: "3",
                    maxlength: "16000",
                    placeholder: "记录目标、步骤或想法（可选）"
                  }, null, 512), [
                    [re, M.value]
                  ])
                ]),
                e[19] || (e[19] = o("label", null, "截止日期", -1)),
                o("button", {
                  ref_key: "dateAnchor",
                  ref: J,
                  type: "button",
                  class: "task-date-button",
                  onClick: e[6] || (e[6] = (a) => h.value = !h.value)
                }, "▦ " + p(b.value ? b.value + (w.value ? " " + w.value : "") : "添加日期与时间"), 513),
                h.value ? (c(), ne(Be, {
                  key: 0,
                  modelValue: b.value,
                  "onUpdate:modelValue": e[7] || (e[7] = (a) => b.value = a),
                  "time-value": w.value,
                  "onUpdate:timeValue": e[8] || (e[8] = (a) => w.value = a),
                  "anchor-el": J.value,
                  onTimeValidity: e[9] || (e[9] = (a) => O.value = a),
                  onClose: e[10] || (e[10] = (a) => {
                    h.value = !1, O.value = !0;
                  })
                }, null, 8, ["modelValue", "time-value", "anchor-el"])) : z("", !0),
                e[20] || (e[20] = o("p", { class: "task-local-note" }, "任务名称、描述和截止日期提交至 Todoist；关联仓库双向保存在本机。", -1)),
                o("button", {
                  type: "submit",
                  class: "create-task",
                  disabled: !y.value.trim() || !r.value || !O.value || E.value
                }, p(i(u).saving ? "正在创建…" : "创建任务"), 9, ot)
              ], 8, at)
            ], 32))
          ])
        ], 6)
      ])) : z("", !0)
    ]));
  }
}), bt = /* @__PURE__ */ Le(lt, [["__scopeId", "data-v-e5d8cf60"]]);
export {
  bt as default
};
