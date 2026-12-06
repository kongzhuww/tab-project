import { d as ue, w as de, b as ce, o as ve, e as m, y as F, u as S, f as x, i as a, j as $, q as W, t as p, l as D, m as me, p as K, v as J, g as pe, h as fe, D as we, x as N, s } from "./vendor-vue-DOKIb4WN.js";
import { A as Q } from "./AppIcon-CffZG8Sg.js";
import { g as be } from "./glass-surface-BAxKpsVS.js";
import { O as k, w as j } from "./main-DqqsUm3Z.js";
import { t as T } from "./todoist.service-Fa3TJ5CW.js";
import { n as ge } from "./store-BB1cxibH.js";
import { w as ke, a as _e, t as ye, _ as he } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { t as Se } from "./main-workspace-store-BrCJTas0.js";
import { C as Z } from "./CustomSelect-CVWWNcmR.js";
import { T as xe } from "./TodoistDatePickerPopover-DVGxIe2Z.js";
import { a as je } from "./web-site-links-BSIympLj.js";
const Te = {
  key: 0,
  class: "web-task-modal-overlay"
}, Ie = ["aria-label"], Ee = { class: "web-task-header-title" }, Ve = { class: "web-task-badge" }, Ce = { class: "web-task-header-actions" }, Me = ["disabled"], Pe = { class: "web-task-body" }, $e = { class: "website-preview-card" }, De = ["src"], Le = {
  key: 1,
  class: "website-preview-fallback"
}, Oe = { class: "website-preview-info" }, Ue = ["title"], Be = ["title"], We = {
  key: 0,
  class: "website-preview-note"
}, Ne = { class: "task-destination-selector" }, Ae = { class: "selector-field" }, ze = { class: "selector-field" }, Xe = {
  key: 0,
  class: "task-feedback",
  role: "alert"
}, Ye = ["disabled"], Ge = ["disabled"], Re = /* @__PURE__ */ ue({
  __name: "WebSiteTaskModal",
  setup(qe) {
    const A = be({ role: "modal", active: !0, radius: 12 }), n = N(() => k.target), I = s(null), _ = s(null);
    let L = !1, z = 0, X = 0, O = 0, U = 0;
    const f = s([]), E = s([]), i = s(""), u = s(""), y = s(!1), V = s(!1), w = s(""), C = s(""), d = s(""), c = s(""), Y = s(null), v = s(!1), M = s(!0), r = s(!1), b = s("");
    function G(t) {
      return !!(t.inbox_project || t.is_inbox_project || /^(Inbox|收件箱)$/i.test(t.name.trim()));
    }
    function ee(t) {
      return G(t) ? ye("todoist.inbox") || "收件箱" : t.name;
    }
    const te = N(() => f.value.map((t) => ({
      value: String(t.id),
      label: ee(t),
      icon: G(t) ? "📥" : "📁"
    }))), oe = N(() => {
      const t = [
        { value: "", label: "(无分组 / 默认项目根)", icon: "📑" }
      ];
      return E.value.forEach((e) => {
        t.push({
          value: String(e.id),
          label: e.name,
          icon: "📑"
        });
      }), t;
    });
    async function ae() {
      y.value = !0;
      try {
        const t = await T.getProjects();
        f.value = (t || []).filter((o) => !o.is_deleted && !o.is_archived);
        const e = localStorage.getItem("web_task_last_project_id") || localStorage.getItem("github_task_last_project_id");
        if (e && f.value.some((o) => String(o.id) === e))
          i.value = e;
        else if (f.value.length > 0) {
          const o = f.value.find((l) => l.inbox_project || l.is_inbox_project || /^(Inbox|收件箱)$/i.test(l.name));
          i.value = String(o ? o.id : f.value[0].id);
        }
        i.value && await R(i.value);
      } catch (t) {
        b.value = "加载 Todoist 项目失败: " + (t?.message || "请检查登录状态");
      } finally {
        y.value = !1;
      }
    }
    async function R(t) {
      V.value = !0;
      try {
        const e = await T.getSections(t);
        E.value = (e || []).filter((l) => !!(l && l.id && l.name));
        const o = localStorage.getItem("web_task_last_section_id");
        o && E.value.some((l) => String(l.id) === o) ? u.value = o : u.value = "";
      } catch {
        E.value = [], u.value = "";
      } finally {
        V.value = !1;
      }
    }
    async function le(t) {
      i.value = String(t);
      try {
        localStorage.setItem("web_task_last_project_id", i.value);
      } catch {
      }
      u.value = "";
      try {
        localStorage.removeItem("web_task_last_section_id");
      } catch {
      }
      await R(i.value);
    }
    function se(t) {
      u.value = String(t);
      try {
        u.value ? localStorage.setItem("web_task_last_section_id", u.value) : localStorage.removeItem("web_task_last_section_id");
      } catch {
      }
    }
    function ne(t) {
      const e = t.target;
      e && (e.style.display = "none");
    }
    de(() => [k.isOpen, k.target], ([t, e]) => {
      if (t && e) {
        const o = e;
        w.value = o.title ? `浏览: ${o.title}` : `访问: ${o.url}`;
        const l = [];
        o.url && l.push(`网址: ${o.url}`), o.note && l.push(`备注: ${o.note}`), o.category && l.push(`分类: ${o.category}`), C.value = l.join(`
`).trim(), d.value = "", c.value = "", b.value = "", ae();
      }
    }, { immediate: !0 });
    function ie(t) {
      if (t.target.closest("button, a, input, select, textarea")) return;
      L = !0;
      const e = I.value;
      if (!e) return;
      const o = e.getBoundingClientRect();
      O = o.left, U = o.top, z = t.clientX, X = t.clientY, _.value = { x: O, y: U };
      const l = (h) => {
        if (!L) return;
        const B = h.clientX - z, g = h.clientY - X;
        _.value = {
          x: Math.max(10, Math.min(window.innerWidth - 120, O + B)),
          y: Math.max(10, Math.min(window.innerHeight - 80, U + g))
        };
      }, P = () => {
        L = !1, window.removeEventListener("mousemove", l), window.removeEventListener("mouseup", P);
      };
      window.addEventListener("mousemove", l), window.addEventListener("mouseup", P);
    }
    function q(t) {
      if (t.key === "Escape" && k.isOpen) {
        if (v.value) {
          v.value = !1;
          return;
        }
        r.value || j.close();
      }
    }
    function H(t) {
      if (!(!k.isOpen || !I.value || v.value || r.value) && !I.value.contains(t.target)) {
        if (t.target?.closest(".folder-menu, .bookmark-note-menu, .todoist-date-picker-popover")) return;
        j.close();
      }
    }
    async function re() {
      if (r.value || !w.value.trim() || !i.value || !M.value || !n.value) return;
      const t = { ...n.value }, e = i.value, o = u.value || void 0, l = w.value.trim(), P = C.value.trim();
      r.value = !0, b.value = "";
      try {
        await ke(async () => {
          if (!await T.initToken())
            throw new Error("Todoist 未登录，请先在设置中绑定或登录 Todoist。");
          const B = {
            content: l,
            description: P,
            project_id: e,
            section_id: o,
            due_string: d.value ? d.value + (c.value ? " " + c.value : "") : void 0
          }, g = await T.createTask(B);
          if (!g || typeof g.id != "string")
            throw new Error("创建任务返回数据异常");
          try {
            je(g.id, {
              title: t.title || t.url,
              url: t.url,
              icon: t.icon,
              note: t.note,
              source: t.source
            });
          } catch {
          }
          T.invalidateWorkspaceSnapshots(), ge.show({
            appName: "Todoist",
            appType: "todoist",
            title: "任务已创建",
            message: l,
            level: "success",
            history: !0,
            target: { type: "todoist-task", taskId: g.id },
            actionLabel: "打开任务",
            duration: 7e3
          }), _e.active && Se.loadWorkspace(void 0, void 0, !0), j.close();
        });
      } catch (h) {
        b.value = h?.message || "创建任务失败，请重试";
      } finally {
        r.value = !1;
      }
    }
    return ce(() => {
      window.addEventListener("keydown", q), window.addEventListener("pointerdown", H, !0);
    }), ve(() => {
      window.removeEventListener("keydown", q), window.removeEventListener("pointerdown", H, !0);
    }), (t, e) => (m(), F(we, { to: "body" }, [
      S(k).isOpen && n.value ? (m(), x("div", Te, [
        a("aside", {
          ref_key: "windowRef",
          ref: I,
          class: fe(["web-task-window", S(A).class]),
          style: pe([S(A).style, _.value ? { position: "fixed", left: `${_.value.x}px`, top: `${_.value.y}px`, margin: "0" } : {}]),
          role: "dialog",
          "aria-modal": "false",
          "aria-label": "网站创建任务 - " + n.value.title
        }, [
          a("header", {
            class: "web-task-header",
            onMousedown: ie
          }, [
            a("div", Ee, [
              a("span", Ve, [
                $(Q, {
                  name: n.value.source === "bookmark" ? "bookmark" : "link",
                  size: 14
                }, null, 8, ["name"]),
                W(" " + p(n.value.source === "bookmark" ? "书签任务" : "网站任务"), 1)
              ]),
              e[10] || (e[10] = a("small", null, "关联当前网页链接", -1))
            ]),
            a("div", Ce, [
              a("button", {
                type: "button",
                class: "web-task-close-btn",
                disabled: r.value,
                title: "关闭视窗 (Esc)",
                "aria-label": "关闭视窗",
                onClick: e[0] || (e[0] = //@ts-ignore
                (...o) => S(j).close && S(j).close(...o))
              }, [
                $(Q, {
                  name: "close",
                  size: 14
                })
              ], 8, Me)
            ])
          ], 32),
          a("div", Pe, [
            a("div", $e, [
              n.value.icon ? (m(), x("img", {
                key: 0,
                src: n.value.icon,
                alt: "",
                class: "website-preview-icon",
                onError: ne
              }, null, 40, De)) : (m(), x("span", Le, "🌐")),
              a("div", Oe, [
                a("strong", {
                  class: "website-preview-title",
                  title: n.value.title
                }, p(n.value.title || n.value.url), 9, Ue),
                a("small", {
                  class: "website-preview-url",
                  title: n.value.url
                }, p(n.value.url), 9, Be),
                n.value.note ? (m(), x("div", We, "备注: " + p(n.value.note), 1)) : D("", !0)
              ])
            ]),
            a("div", Ne, [
              a("div", Ae, [
                e[11] || (e[11] = a("span", { class: "selector-title" }, "📁 目标项目", -1)),
                $(Z, {
                  modelValue: i.value,
                  "onUpdate:modelValue": e[1] || (e[1] = (o) => i.value = o),
                  options: te.value,
                  disabled: r.value || y.value,
                  placeholder: y.value ? "正在加载项目…" : "选择项目",
                  onChange: le
                }, null, 8, ["modelValue", "options", "disabled", "placeholder"])
              ]),
              a("div", ze, [
                e[12] || (e[12] = a("span", { class: "selector-title" }, "📑 目标分组 (板块)", -1)),
                $(Z, {
                  modelValue: u.value,
                  "onUpdate:modelValue": e[2] || (e[2] = (o) => u.value = o),
                  options: oe.value,
                  disabled: r.value || V.value,
                  placeholder: V.value ? "正在加载板块…" : "(无分组 / 默认项目根)",
                  onChange: se
                }, null, 8, ["modelValue", "options", "disabled", "placeholder"])
              ])
            ]),
            b.value ? (m(), x("p", Xe, p(b.value), 1)) : D("", !0),
            a("form", {
              onSubmit: me(re, ["prevent"])
            }, [
              a("fieldset", { disabled: r.value }, [
                a("label", null, [
                  e[13] || (e[13] = W(" 任务名称 ", -1)),
                  K(a("textarea", {
                    "onUpdate:modelValue": e[3] || (e[3] = (o) => w.value = o),
                    rows: "2",
                    maxlength: "500",
                    placeholder: "关于这个网站需要做什么？",
                    required: ""
                  }, null, 512), [
                    [J, w.value]
                  ])
                ]),
                a("label", null, [
                  e[14] || (e[14] = W(" 描述 ", -1)),
                  K(a("textarea", {
                    "onUpdate:modelValue": e[4] || (e[4] = (o) => C.value = o),
                    rows: "3",
                    maxlength: "16000",
                    placeholder: "记录网页内容、目标或备注（可选）"
                  }, null, 512), [
                    [J, C.value]
                  ])
                ]),
                e[15] || (e[15] = a("label", null, "截止日期", -1)),
                a("button", {
                  ref_key: "dateAnchor",
                  ref: Y,
                  type: "button",
                  class: "task-date-button",
                  onClick: e[5] || (e[5] = (o) => v.value = !v.value)
                }, " ▦ " + p(d.value ? d.value + (c.value ? " " + c.value : "") : "添加日期与时间"), 513),
                v.value ? (m(), F(xe, {
                  key: 0,
                  modelValue: d.value,
                  "onUpdate:modelValue": e[6] || (e[6] = (o) => d.value = o),
                  "time-value": c.value,
                  "onUpdate:timeValue": e[7] || (e[7] = (o) => c.value = o),
                  "anchor-el": Y.value,
                  onTimeValidity: e[8] || (e[8] = (o) => M.value = o),
                  onClose: e[9] || (e[9] = (o) => {
                    v.value = !1, M.value = !0;
                  })
                }, null, 8, ["modelValue", "time-value", "anchor-el"])) : D("", !0),
                e[16] || (e[16] = a("p", { class: "task-local-note" }, " 任务提交至 Todoist，网站链接与标题将写入任务描述，便于在看板和详情中直接点击访问。 ", -1)),
                a("button", {
                  type: "submit",
                  class: "create-task",
                  disabled: !w.value.trim() || !i.value || !M.value || y.value || r.value
                }, p(r.value ? "正在创建…" : "创建任务"), 9, Ge)
              ], 8, Ye)
            ], 32)
          ])
        ], 14, Ie)
      ])) : D("", !0)
    ]));
  }
}), st = /* @__PURE__ */ he(Re, [["__scopeId", "data-v-479e40d1"]]);
export {
  st as default
};
