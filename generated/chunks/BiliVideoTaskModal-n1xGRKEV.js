import { d as we, w as he, b as ye, o as Se, e as d, y as te, u as V, f as p, i as o, j as D, q as Te, t as f, F as xe, k as Ve, l as h, m as Ce, p as ie, v as oe, g as je, h as Ie, D as Pe, s as l, x as P } from "./vendor-vue-DOKIb4WN.js";
import { A as ae } from "./AppIcon-CffZG8Sg.js";
import { g as $e } from "./glass-surface-BAxKpsVS.js";
import { biliVideoTaskState as C, biliVideoTaskController as $ } from "./video-task-store-vNKKjjvx.js";
import { t as b, i as Le } from "./todoist.service-Fa3TJ5CW.js";
import { w as le, a as se, t as Me, _ as Ee } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { t as ne } from "./main-workspace-store-BrCJTas0.js";
import { openTodoistTask as Be } from "./task-navigation-BNVDDE3p.js";
import { n as R } from "./store-BB1cxibH.js";
import { T as Ue } from "./TodoistDatePickerPopover-DVGxIe2Z.js";
import { C as re } from "./CustomSelect-CVWWNcmR.js";
import { a as De } from "./bili-video-links-DXpyplJq.js";
const Ne = {
  key: 0,
  class: "bili-task-modal-overlay"
}, Oe = { class: "bili-task-header-title" }, Ae = { class: "bili-task-badge" }, We = { class: "bili-task-header-actions" }, ze = ["disabled"], Re = { class: "bili-task-body" }, Xe = {
  key: 0,
  class: "bili-linked-tasks-section"
}, Ye = { class: "bili-linked-header" }, Fe = ["disabled"], Ge = {
  key: 0,
  class: "bili-linked-list"
}, Ke = ["onClick"], qe = { class: "bili-linked-meta" }, He = ["title", "onClick"], Je = {
  key: 0,
  class: "bili-linked-due"
}, Qe = {
  key: 1,
  class: "bili-no-linked"
}, Ze = { class: "bili-video-reference" }, et = ["src"], tt = { class: "bili-ref-info" }, it = ["title"], ot = { class: "bili-destination-selector" }, at = { class: "bili-selector-field" }, lt = { class: "bili-selector-field" }, st = {
  key: 1,
  class: "bili-task-feedback",
  role: "alert"
}, nt = ["disabled"], rt = { class: "bili-field-group" }, dt = { class: "bili-field-group" }, ut = { class: "bili-field-group" }, ct = ["disabled"], vt = /* @__PURE__ */ we({
  __name: "BiliVideoTaskModal",
  setup(mt) {
    const X = $e({ role: "modal", active: !0, radius: 12 }), L = l(null), j = l(null);
    let N = !1, Y = 0, F = 0, O = 0, A = 0;
    const y = l([]), M = l([]), r = l(""), u = l(""), I = l(!1), E = l(!1), S = l(""), B = l(""), k = l(""), g = l(""), G = l(null), _ = l(!1), U = l(!0), c = l(!1), T = l(""), x = l([]), w = l(!1), v = P(() => C.video), K = P(() => {
      const i = v.value;
      return i ? (i.bvid || i.aid || "").toString() : "";
    });
    function q(i) {
      return `bili_video_tasks_v1:${i}`;
    }
    function H(i) {
      if (!i) return [];
      try {
        const e = localStorage.getItem(q(i));
        if (!e) return [];
        const t = JSON.parse(e);
        return Array.isArray(t) ? t.filter((a) => typeof a == "string") : [];
      } catch {
        return [];
      }
    }
    function de(i, e) {
      if (!i || !e) return;
      const t = H(i);
      t.includes(e) || (t.unshift(e), localStorage.setItem(q(i), JSON.stringify(t)));
    }
    async function W() {
      const i = K.value;
      if (!i) {
        x.value = [];
        return;
      }
      const e = H(i);
      if (!e.length) {
        x.value = [];
        return;
      }
      w.value = !0, x.value = e.map((t) => ({ id: t }));
      try {
        if (!await b.initToken()) {
          w.value = !1;
          return;
        }
        const a = async (s, m) => {
          try {
            const n = await b.api(`/tasks/${encodeURIComponent(s)}`);
            n && typeof n == "object" && String(n.id) === s && (x.value[m] = { id: s, task: n });
          } catch (n) {
            x.value[m] = { id: s, error: n?.message || "读取失败" };
          }
        };
        await Promise.allSettled(e.slice(0, 8).map((s, m) => a(s, m)));
      } finally {
        w.value = !1;
      }
    }
    const z = P(() => x.value.filter((i) => !i.task || !Le(i.task)));
    async function ue(i) {
      if (!i.task || c.value) return;
      const e = i.id;
      try {
        await le(async () => {
          await b.toggleTaskCompletion(e, !0), b.invalidateWorkspaceSnapshots(), i.task && (i.task.checked = !0, i.task.is_completed = !0), R.show({
            appName: "Todoist",
            appType: "todoist",
            title: "任务已完成",
            message: i.task?.content || e,
            level: "success",
            duration: 4e3
          }), se.active && ne.loadWorkspace(void 0, void 0, !0);
        });
      } catch (t) {
        R.fetch("Todoist", `标记完成失败: ${t?.message || "网络错误"}`);
      }
    }
    function ce(i) {
      if (i.target.closest("button, a, input, select, textarea")) return;
      N = !0;
      const e = L.value;
      if (!e) return;
      const t = e.getBoundingClientRect();
      O = t.left, A = t.top, Y = i.clientX, F = i.clientY, j.value = { x: O, y: A };
      const a = (m) => {
        if (!N) return;
        const n = m.clientX - Y, _e = m.clientY - F;
        j.value = {
          x: Math.max(10, Math.min(window.innerWidth - 120, O + n)),
          y: Math.max(10, Math.min(window.innerHeight - 80, A + _e))
        };
      }, s = () => {
        N = !1, window.removeEventListener("mousemove", a), window.removeEventListener("mouseup", s);
      };
      window.addEventListener("mousemove", a), window.addEventListener("mouseup", s);
    }
    function J(i) {
      if (i.key === "Escape" && C.isOpen) {
        if (_.value) {
          _.value = !1;
          return;
        }
        $.close();
      }
    }
    function Q(i) {
      if (!(!C.isOpen || !L.value || _.value) && !L.value.contains(i.target)) {
        if (i.target?.closest(".fo-context-menu, .todoist-date-picker-popover")) return;
        $.close();
      }
    }
    async function ve() {
      I.value = !0;
      try {
        const i = await b.getProjects();
        y.value = (i || []).filter((t) => !t.is_deleted && !t.is_archived);
        const e = localStorage.getItem("bili_task_last_project_id") || localStorage.getItem("github_task_last_project_id");
        if (e && y.value.some((t) => String(t.id) === e))
          r.value = e;
        else if (y.value.length > 0) {
          const t = y.value.find((a) => a.inbox_project || a.is_inbox_project || /^(Inbox|收件箱)$/i.test(a.name));
          r.value = String(t ? t.id : y.value[0].id);
        }
        r.value && await Z(r.value);
      } catch (i) {
        T.value = "加载 Todoist 项目失败: " + (i?.message || "请检查登录状态");
      } finally {
        I.value = !1;
      }
    }
    async function Z(i) {
      E.value = !0;
      try {
        const e = await b.getSections(i);
        M.value = (e || []).filter((a) => !!(a && a.id && a.name));
        const t = localStorage.getItem("bili_task_last_section_id");
        t && M.value.some((a) => String(a.id) === t) ? u.value = t : u.value = "";
      } catch {
        M.value = [], u.value = "";
      } finally {
        E.value = !1;
      }
    }
    function ee(i) {
      return !!(i.inbox_project || i.is_inbox_project || /^(Inbox|收件箱)$/i.test(i.name.trim()));
    }
    function me(i) {
      return ee(i) ? Me("todoist.inbox") || "收件箱" : i.name;
    }
    const pe = P(() => y.value.map((i) => ({
      value: String(i.id),
      label: me(i),
      icon: ee(i) ? "📥" : "📁"
    }))), fe = P(() => {
      const i = [
        { value: "", label: "(无分组 / 默认项目根)", icon: "📑" }
      ];
      return M.value.forEach((e) => {
        i.push({
          value: String(e.id),
          label: e.name,
          icon: "📑"
        });
      }), i;
    });
    async function be(i) {
      r.value = String(i), localStorage.setItem("bili_task_last_project_id", r.value), u.value = "", localStorage.removeItem("bili_task_last_section_id"), await Z(r.value);
    }
    function ke(i) {
      u.value = String(i), u.value ? localStorage.setItem("bili_task_last_section_id", u.value) : localStorage.removeItem("bili_task_last_section_id");
    }
    he(() => [C.isOpen, C.video], ([i, e]) => {
      if (i && e) {
        T.value = "";
        const t = e;
        S.value = `观看视频: ${t.title}`;
        const a = t.author ? `UP主: ${t.author}
` : "", s = t.url ? `视频地址: ${t.url}
` : "";
        B.value = `${a}${s}`.trim(), k.value = "", g.value = "", ve(), W();
      }
    }, { immediate: !0 });
    async function ge() {
      if (c.value || !S.value.trim() || !r.value || !U.value) return;
      const i = r.value, e = u.value || void 0, t = K.value, a = v.value, s = {
        content: S.value.trim(),
        description: B.value.trim(),
        project_id: i,
        section_id: e,
        due_string: k.value ? k.value + (g.value ? " " + g.value : "") : void 0
      };
      c.value = !0, T.value = "";
      try {
        await le(async () => {
          if (!await b.initToken())
            throw new Error("请先登录 Todoist");
          const n = await b.createTask(s);
          if (!n || typeof n.id != "string")
            throw new Error("创建任务返回异常");
          t && de(t, n.id), a && De(n.id, {
            bvid: a.bvid || (t.startsWith("BV") ? t : ""),
            aid: a.aid,
            title: a.title,
            cover: a.cover,
            author: a.author,
            url: a.url || (a.bvid ? `https://www.bilibili.com/video/${a.bvid}` : "")
          }), b.invalidateWorkspaceSnapshots(), R.show({
            appName: "Todoist",
            appType: "todoist",
            title: "B站视频任务已创建",
            message: s.content,
            level: "success",
            target: { type: "todoist-task", taskId: n.id },
            actionLabel: "查看任务",
            duration: 7e3
          }), se.active && ne.loadWorkspace(void 0, void 0, !0), W(), $.close();
        });
      } catch (m) {
        T.value = m?.message || "创建任务失败，请检查网络或配置";
      } finally {
        c.value = !1;
      }
    }
    return ye(() => {
      window.addEventListener("keydown", J), window.addEventListener("pointerdown", Q, !0);
    }), Se(() => {
      window.removeEventListener("keydown", J), window.removeEventListener("pointerdown", Q, !0);
    }), (i, e) => (d(), te(Pe, { to: "body" }, [
      V(C).isOpen && v.value ? (d(), p("div", Ne, [
        o("aside", {
          ref_key: "windowRef",
          ref: L,
          class: Ie(["bili-task-window", V(X).class]),
          style: je([V(X).style, j.value ? { position: "fixed", left: `${j.value.x}px`, top: `${j.value.y}px`, margin: "0" } : {}]),
          role: "dialog",
          "aria-modal": "false",
          "aria-label": "创建 B站 视频任务"
        }, [
          o("header", {
            class: "bili-task-header",
            onMousedown: ce
          }, [
            o("div", Oe, [
              o("span", Ae, [
                D(ae, {
                  name: "play",
                  size: 14
                }),
                e[10] || (e[10] = Te(" 视频任务", -1))
              ]),
              e[11] || (e[11] = o("small", null, "关联当前 B站 视频", -1))
            ]),
            o("div", We, [
              o("button", {
                type: "button",
                class: "bili-task-close-btn",
                title: "关闭 (Esc)",
                "aria-label": "关闭",
                disabled: c.value,
                onClick: e[0] || (e[0] = //@ts-ignore
                (...t) => V($).close && V($).close(...t))
              }, [
                D(ae, {
                  name: "close",
                  size: 14
                })
              ], 8, ze)
            ])
          ], 32),
          o("div", Re, [
            w.value || z.value.length > 0 ? (d(), p("section", Xe, [
              o("div", Ye, [
                e[12] || (e[12] = o("strong", null, "关联任务", -1)),
                o("button", {
                  type: "button",
                  class: "bili-refresh-link-btn",
                  disabled: w.value,
                  onClick: W
                }, f(w.value ? "读取中…" : "刷新"), 9, Fe)
              ]),
              z.value.length ? (d(), p("ul", Ge, [
                (d(!0), p(xe, null, Ve(z.value, (t) => (d(), p("li", {
                  key: t.id,
                  class: "bili-linked-item"
                }, [
                  o("button", {
                    type: "button",
                    class: "bili-complete-circle-btn",
                    title: "标记为完成",
                    onClick: (a) => ue(t)
                  }, " ○ ", 8, Ke),
                  o("div", qe, [
                    o("span", {
                      class: "bili-linked-name",
                      title: t.task?.content || t.id,
                      onClick: (a) => V(Be)(t.id)
                    }, f(t.task?.content || `任务 #${t.id}`), 9, He),
                    t.task?.due?.date ? (d(), p("small", Je, " 📅 " + f(t.task.due.date), 1)) : h("", !0)
                  ])
                ]))), 128))
              ])) : w.value ? h("", !0) : (d(), p("p", Qe, "暂无未完成的关联任务"))
            ])) : h("", !0),
            e[19] || (e[19] = o("h3", { class: "bili-create-heading" }, "创建任务", -1)),
            o("div", Ze, [
              v.value.cover ? (d(), p("img", {
                key: 0,
                src: v.value.cover.replace(/^http:/, "https:"),
                class: "bili-ref-cover",
                alt: "",
                referrerpolicy: "no-referrer"
              }, null, 8, et)) : h("", !0),
              o("div", tt, [
                o("strong", {
                  title: v.value.title
                }, f(v.value.title), 9, it),
                o("small", null, f(v.value.author ? `UP主: ${v.value.author}` : "") + " " + f(v.value.bvid || ""), 1)
              ])
            ]),
            o("div", ot, [
              o("div", at, [
                e[13] || (e[13] = o("span", { class: "bili-selector-title" }, "📁 目标项目", -1)),
                D(re, {
                  modelValue: r.value,
                  "onUpdate:modelValue": e[1] || (e[1] = (t) => r.value = t),
                  options: pe.value,
                  disabled: c.value || I.value,
                  placeholder: I.value ? "正在加载项目…" : "选择项目",
                  onChange: be
                }, null, 8, ["modelValue", "options", "disabled", "placeholder"])
              ]),
              o("div", lt, [
                e[14] || (e[14] = o("span", { class: "bili-selector-title" }, "📑 目标分组 (板块)", -1)),
                D(re, {
                  modelValue: u.value,
                  "onUpdate:modelValue": e[2] || (e[2] = (t) => u.value = t),
                  options: fe.value,
                  disabled: c.value || E.value,
                  placeholder: E.value ? "正在加载板块…" : "(无分组 / 默认项目根)",
                  onChange: ke
                }, null, 8, ["modelValue", "options", "disabled", "placeholder"])
              ])
            ]),
            T.value ? (d(), p("p", st, f(T.value), 1)) : h("", !0),
            o("form", {
              class: "bili-task-form",
              onSubmit: Ce(ge, ["prevent"])
            }, [
              o("fieldset", { disabled: c.value }, [
                o("div", rt, [
                  e[15] || (e[15] = o("label", {
                    for: "bili-task-title-input",
                    class: "bili-field-label"
                  }, "任务名称", -1)),
                  ie(o("textarea", {
                    id: "bili-task-title-input",
                    "onUpdate:modelValue": e[3] || (e[3] = (t) => S.value = t),
                    rows: "2",
                    maxlength: "500",
                    class: "bili-task-input",
                    placeholder: "要针对这个视频做什么？",
                    required: ""
                  }, null, 512), [
                    [oe, S.value]
                  ])
                ]),
                o("div", dt, [
                  e[16] || (e[16] = o("label", {
                    for: "bili-task-desc-input",
                    class: "bili-field-label"
                  }, "描述", -1)),
                  ie(o("textarea", {
                    id: "bili-task-desc-input",
                    "onUpdate:modelValue": e[4] || (e[4] = (t) => B.value = t),
                    rows: "3",
                    maxlength: "16000",
                    class: "bili-task-input",
                    placeholder: "记录目标、笔记或备忘（可选）"
                  }, null, 512), [
                    [oe, B.value]
                  ])
                ]),
                o("div", ut, [
                  e[17] || (e[17] = o("label", { class: "bili-field-label" }, "截止日期", -1)),
                  o("button", {
                    ref_key: "dateAnchor",
                    ref: G,
                    type: "button",
                    class: "bili-task-date-button",
                    onClick: e[5] || (e[5] = (t) => _.value = !_.value)
                  }, " ▦ " + f(k.value ? k.value + (g.value ? " " + g.value : "") : "添加日期与时间"), 513),
                  _.value ? (d(), te(Ue, {
                    key: 0,
                    modelValue: k.value,
                    "onUpdate:modelValue": e[6] || (e[6] = (t) => k.value = t),
                    "time-value": g.value,
                    "onUpdate:timeValue": e[7] || (e[7] = (t) => g.value = t),
                    "anchor-el": G.value,
                    onTimeValidity: e[8] || (e[8] = (t) => U.value = t),
                    onClose: e[9] || (e[9] = (t) => {
                      _.value = !1, U.value = !0;
                    })
                  }, null, 8, ["modelValue", "time-value", "anchor-el"])) : h("", !0)
                ]),
                e[18] || (e[18] = o("p", { class: "bili-task-local-note" }, "任务名称、描述和截止日期将同步提交至 Todoist，并在本地与该视频绑定。", -1)),
                o("button", {
                  type: "submit",
                  class: "bili-task-submit-btn",
                  disabled: !S.value.trim() || !r.value || !U.value || I.value || c.value
                }, f(c.value ? "正在创建…" : "创建任务"), 9, ct)
              ], 8, nt)
            ], 32)
          ])
        ], 6)
      ])) : h("", !0)
    ]));
  }
}), Vt = /* @__PURE__ */ Ee(vt, [["__scopeId", "data-v-8dbde932"]]);
export {
  Vt as default
};
