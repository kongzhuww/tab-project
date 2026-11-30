import { d as Ae, o as Me, e as Oe, f as c, g as d, h as s, t as u, u as n, q as k, j as g, p as T, z as S, F as M, i as O, v as Z, k as ee, B as We, b as p, s as me, x as Ve } from "./vendor-vue-DVLQ1yru.js";
import { d as Be } from "./resilient-async-component-sI72UIo6.js";
import { t as l, o as te, _ as Ne } from "./_plugin-vue_export-helper-DKoq6ovA.js";
import { t as D } from "./todoist.service-BaOAilfB.js";
import { i as he, g as Re, s as be, l as qe, t as Ke } from "./quick-links-export.service-BSSTNgxD.js";
import { n as oe } from "./system-theme-B-k5DBhe.js";
const ze = { class: "sp-app-root" }, Ge = { class: "sp-global-nav" }, He = { class: "sp-nav-title" }, Fe = { class: "sp-nav-title-text" }, Qe = { class: "sp-nav-actions" }, Ye = ["title", "aria-label"], Xe = {
  key: 0,
  class: "sp-nav-tab-label"
}, Je = ["title", "aria-label"], Ze = {
  key: 0,
  class: "sp-nav-tab-label"
}, et = {
  key: 0,
  class: "sp-nav-tab-label"
}, tt = ["title"], ot = { class: "sp-viewport sp-view-tools" }, st = { class: "sp-page-card" }, at = { class: "sp-page-ico" }, nt = ["src"], lt = { key: 1 }, it = { class: "sp-page-meta" }, ct = ["title"], dt = { class: "sp-page-actions" }, ut = ["disabled", "title"], rt = ["title"], pt = { class: "picker-label" }, vt = { class: "picker-arrow" }, mt = { class: "sp-page-picker-dropdown" }, ht = { class: "dropdown-header" }, bt = ["title"], ft = { class: "dropdown-list" }, _t = ["onClick"], yt = { class: "item-icon" }, gt = { class: "item-text" }, wt = {
  key: 0,
  class: "item-check"
}, kt = { class: "sp-manual-panel" }, Tt = { class: "manual-head" }, Ct = ["placeholder"], It = ["placeholder"], $t = ["disabled"], xt = { class: "sp-tab-switcher-card" }, St = { class: "sp-switcher-view-content" }, Dt = { class: "sp-view-subheader" }, Lt = { class: "subheader-title" }, Ut = ["title"], Pt = {
  key: 0,
  class: "tab-status-box muted small"
}, Et = {
  key: 1,
  class: "tab-status-box muted small"
}, jt = {
  key: 2,
  class: "tab-group-container"
}, At = ["onClick"], Mt = { class: "grp-toggle-arrow" }, Ot = ["src"], Wt = {
  key: 1,
  class: "grp-favicon-fallback"
}, Vt = { class: "grp-domain-title" }, Bt = {
  key: 2,
  class: "grp-domain-sub"
}, Nt = { class: "grp-count-badge" }, Rt = {
  key: 0,
  class: "tab-group-items"
}, qt = ["title", "onClick"], Kt = ["src"], zt = {
  key: 1,
  class: "tab-favicon-fallback"
}, Gt = { class: "tab-title-text" }, Ht = {
  key: 2,
  class: "tab-current-pill"
}, Ft = ["title", "onClick"], Qt = { class: "sp-switcher-view-content todoist-view-body" }, Yt = { class: "sp-view-subheader" }, Xt = { class: "subheader-title" }, Jt = ["title"], Zt = { class: "sp-page-picker-dropdown todoist-section-dropdown" }, eo = { class: "dropdown-header" }, to = ["title"], oo = { class: "dropdown-list" }, so = ["onClick"], ao = { class: "item-text" }, no = {
  key: 0,
  class: "item-check"
}, lo = { class: "todoist-quick-add-row" }, io = ["placeholder"], co = ["disabled"], uo = {
  key: 0,
  class: "todoist-tasks-scroll"
}, ro = ["title", "onClick"], po = { key: 0 }, vo = ["title"], mo = { class: "todoist-task-title" }, ho = {
  key: 0,
  class: "todoist-task-due"
}, bo = {
  key: 1,
  class: "todoist-empty-state"
}, fo = {
  key: 2,
  class: "todoist-empty-state"
}, _o = {
  key: 0,
  class: "sp-switcher-view-content sp-ai-view-wrap"
}, se = "lw_sidepanel_active_tab_v1", fe = "lw_sidepanel_todoist_mount_key", yo = /* @__PURE__ */ Ae({
  __name: "SidePanelApp",
  props: {
    inDrawer: { type: Boolean, default: !1 }
  },
  emits: ["close"],
  setup(_e, { emit: ye }) {
    const q = _e, ge = ye, _ = p("tabs"), K = p(!1), we = Be(() => import("./SidePanelAiChat-BjgVNlhr.js"));
    function z(t) {
      t === "ai" && (K.value = !0), _.value = t, typeof chrome < "u" && chrome.storage?.session && chrome.storage.session.set({
        [se]: t
      }).catch(() => {
      });
    }
    const G = p(!1), y = p([]), W = p(/* @__PURE__ */ new Set());
    function ae(t) {
      return W.value.has(t);
    }
    function ke(t) {
      W.value.has(t) ? W.value.delete(t) : W.value.add(t);
    }
    const Te = /* @__PURE__ */ new Set([
      "com.cn",
      "org.cn",
      "net.cn",
      "gov.cn",
      "edu.cn",
      "co.uk",
      "org.uk",
      "gov.uk",
      "ac.uk",
      "co.jp",
      "ne.jp",
      "ac.jp",
      "go.jp",
      "com.hk",
      "org.hk",
      "edu.hk",
      "com.tw",
      "org.tw",
      "club.tw"
    ]);
    function Ce(t, o = "") {
      try {
        const e = new URL(t), a = e.hostname.toLowerCase();
        if (e.protocol.includes("extension"))
          return {
            domain: "tab-project",
            title: "tab-project",
            favIcon: "assets/bilibili.svg"
          };
        if (a === "localhost" || a === "127.0.0.1" || /^192\.168\./.test(a) || /^10\./.test(a) || /^172\.(1[6-9]|2\d|3[01])\./.test(a))
          return { domain: a, title: l("sidepanel.localService", { host: a }) };
        const r = a.split(".");
        let v = a;
        if (r.length >= 3) {
          const I = `${r[r.length - 2]}.${r[r.length - 1]}`;
          Te.has(I) ? v = `${r[r.length - 3]}.${I}` : v = `${r[r.length - 2]}.${r[r.length - 1]}`;
        } else
          v = a;
        let f = "";
        if (v === "bilibili.com") f = "哔哩哔哩 (Bilibili)";
        else if (v === "github.com") f = "GitHub 开发者";
        else if (v === "youtube.com" || v === "youtu.be") f = "YouTube 视界";
        else if (v === "google.com") f = "Google 搜索与云";
        else if (v === "zhihu.com") f = "知乎";
        else if (v === "v2ex.com") f = "V2EX 社区";
        else if (v === "chaoxing.com") f = "学习通 (超星)";
        else if (v.includes("extensions")) f = "浏览器扩展管理";
        else {
          if (o) {
            const I = o.split(/[\-_|_—|•]/);
            if (I.length > 1) {
              const J = I[I.length - 1].trim();
              J.length >= 2 && J.length <= 15 && (f = J);
            }
          }
          if (!f) {
            const I = v.split(".")[0];
            f = I.charAt(0).toUpperCase() + I.slice(1);
          }
        }
        return { domain: v, title: f };
      } catch {
        return { domain: "other", title: l("sidepanel.otherWeb") };
      }
    }
    const ne = me(() => {
      const t = y.value, o = /* @__PURE__ */ new Map();
      for (const e of t) {
        const { domain: a, title: i, favIcon: r } = Ce(e.url || "", e.title || "");
        o.has(a) || o.set(a, {
          domain: a,
          domainTitle: i,
          favIconUrl: r || e.favIconUrl || "",
          tabs: []
        }), o.get(a).tabs.push(e);
      }
      return Array.from(o.values()).sort((e, a) => a.tabs.length - e.tabs.length);
    });
    async function H() {
      if (typeof chrome > "u" || !chrome.tabs?.query) {
        y.value = [
          { id: 1, title: "哔哩哔哩 (゜-゜)つロ 干杯~-bilibili", url: "https://www.bilibili.com", favIconUrl: "https://www.bilibili.com/favicon.ico", active: !1 },
          { id: 2, title: "Rewrite-番剧-全集-高清独家在线观看-bilibili", url: "https://www.bilibili.com/bangumi/play/ep...", favIconUrl: "https://www.bilibili.com/favicon.ico", active: !0 }
        ];
        return;
      }
      G.value = !0;
      try {
        const t = await chrome.tabs.query({ currentWindow: !0 });
        y.value = t || [];
      } catch {
        y.value = [];
      } finally {
        G.value = !1;
      }
    }
    function Ie(t) {
      typeof chrome < "u" && chrome.tabs?.update && t?.id && (chrome.tabs.update(t.id, { active: !0 }), t.windowId && chrome.windows?.update && chrome.windows.update(t.windowId, { focused: !0 }));
    }
    function $e(t) {
      typeof chrome < "u" && chrome.tabs?.remove && t ? chrome.tabs.remove(t).then(() => {
        y.value = y.value.filter((o) => o.id !== t);
      }) : y.value = y.value.filter((o) => o.id !== t);
    }
    const le = p([]), P = p("inbox:"), b = p(null), E = p(!1), j = p(""), F = p(!1);
    async function xe() {
      F.value = !0;
      try {
        const t = localStorage.getItem(fe) || "inbox:";
        P.value = t;
        const [o, e] = await Promise.all([
          D.loadWorkspaceData("inbox").catch(() => null),
          D.loadWorkspaceData("today").catch(() => null)
        ]), a = [];
        if (o?.columns)
          for (const i of o.columns)
            a.push({
              key: `inbox:${i.sectionId || ""}`,
              view: "inbox",
              sectionId: i.sectionId,
              label: `📥 收件箱 · ${i.title}`
            });
        if (e?.columns)
          for (const i of e.columns)
            a.push({
              key: `today:${i.sectionId}`,
              view: "today",
              sectionId: i.sectionId,
              label: `📅 ${i.title}`
            });
        if (o?.projects)
          for (const i of o.projects)
            a.push({
              key: `projects:${i.id}:`,
              view: "projects",
              projectId: String(i.id),
              sectionId: "",
              label: `📁 ${i.name} · 默认板块`
            });
        le.value = a, await ie(t);
      } catch (t) {
        console.warn("[SidePanel] Load Todoist mount data failed:", t);
      } finally {
        F.value = !1;
      }
    }
    async function ie(t) {
      P.value = t;
      try {
        localStorage.setItem(fe, t);
      } catch {
      }
      const [o, e, a] = t.split(":");
      let i = null;
      if (o === "inbox") {
        i = await D.loadWorkspaceData("inbox").catch(() => null);
        const r = e || "";
        b.value = i?.columns?.find((v) => (v.sectionId || "") === r) || i?.columns?.[0] || null;
      } else if (o === "today") {
        i = await D.loadWorkspaceData("today").catch(() => null);
        const r = e || "today";
        b.value = i?.columns?.find((v) => v.sectionId === r) || i?.columns?.[0] || null;
      } else if (o === "projects") {
        const r = e, v = a || "";
        i = await D.loadWorkspaceData("projects", r).catch(() => null), b.value = i?.columns?.find((f) => (f.sectionId || "") === v) || i?.columns?.[0] || null;
      }
    }
    function Se(t) {
      E.value = !1, ie(t.key), h(`已挂载 Todoist 板块「${t.label}」`);
    }
    async function De(t) {
      const o = !t.completed;
      t.completed = o;
      try {
        await D.toggleTaskCompletion(t.id, o), h(o ? `✓ 已完成「${t.content}」` : `已恢复「${t.content}」`), o && b.value && setTimeout(() => {
          b.value && (b.value.tasks = b.value.tasks.filter((e) => e.id !== t.id));
        }, 400);
      } catch (e) {
        t.completed = !o, h(e?.message || "操作失败", !0);
      }
    }
    async function ce() {
      const t = j.value.trim();
      if (!t) return;
      j.value = "", h("正在创建任务…");
      const [o, e, a] = P.value.split(":"), i = { content: t };
      o === "today" ? i.due_string = "today" : o === "projects" ? (i.project_id = e, a && (i.section_id = a)) : o === "inbox" && e && (i.section_id = e);
      try {
        const r = await D.createTask(i);
        h(`✓ 任务「${t}」创建成功！`), b.value && r && b.value.tasks.unshift({
          id: String(r.id),
          content: r.content,
          completed: !1,
          priority: r.priority || 1,
          dueDate: r.due?.date || "",
          dueText: r.due?.string || ""
        });
      } catch (r) {
        h(r?.message || "创建失败，请检查网络或 Token", !0);
      }
    }
    const A = p(["常用网站"]), de = p({}), m = p("常用网站");
    function C(t) {
      return de.value[t] || (t === "常用网站" ? "常用网站" : t);
    }
    const x = p(!1), V = p(""), ue = p(!1);
    let Q = 0;
    function h(t, o = !1) {
      V.value = t, ue.value = o, clearTimeout(Q), Q = window.setTimeout(() => {
        V.value = "";
      }, 3200);
    }
    const w = p(null), re = p(!1), L = p(!1), U = p(!1), B = p(""), N = p(""), R = p(null), Le = me(() => Ke(w.value));
    async function pe() {
      try {
        w.value = await Re();
        const t = w.value?.favIconUrl || "";
        re.value = /^https?:|^data:/i.test(t);
      } catch {
      }
    }
    function Ue(t) {
      m.value = t, x.value = !1;
      try {
        localStorage.setItem("lw_target_bookmark_page", t);
      } catch {
      }
      h(`已选择目标分区「${C(t)}」`);
    }
    async function Pe() {
      if (!he(w.value)) {
        L.value = !L.value, L.value && (await Ve(), R.value?.focus());
        return;
      }
      U.value = !0, h("正在保存…");
      try {
        const t = await be(w.value, m.value);
        h(
          t.ok ? t.existed ? `该网页已在「${m.value}」中 ✓` : `已成功保存到「${m.value}」 ✓` : t.error || "保存失败",
          !t.ok
        );
      } catch (t) {
        h(t?.message || "保存失败", !0);
      } finally {
        U.value = !1;
      }
    }
    async function Y() {
      const t = B.value.trim();
      if (!t) {
        h("请输入网址", !0), R.value?.focus();
        return;
      }
      const o = /^https?:\/\//i.test(t) ? t : `https://${t}`;
      let e;
      try {
        const a = new URL(o);
        if (!/^https?:$/.test(a.protocol) || !a.hostname) throw new Error("协议不受支持");
        e = a.href;
      } catch {
        h("网址格式不正确", !0), R.value?.focus();
        return;
      }
      U.value = !0, h("正在添加…");
      try {
        const a = await be({
          url: e,
          title: N.value.trim() || new URL(e).hostname
        }, m.value);
        h(
          a.ok ? a.existed ? `该网址已在「${m.value}」中 ✓` : `已成功添加到「${m.value}」 ✓` : a.error || "添加失败",
          !a.ok
        ), a.ok && (B.value = "", N.value = "", L.value = !1);
      } catch (a) {
        h(a?.message || "添加失败", !0);
      } finally {
        U.value = !1;
      }
    }
    function Ee() {
      if (q.inDrawer) {
        ge("close");
        return;
      }
      chrome.tabs.create({ url: chrome.runtime.getURL("newtab.html"), active: !0 });
    }
    function je() {
      try {
        const t = oe(localStorage.getItem("theme"));
        document.documentElement.dataset.theme = t, typeof chrome < "u" && chrome?.storage?.local && chrome.storage.local.get("theme").then((o) => {
          o?.theme && (document.documentElement.dataset.theme = oe(o.theme));
        });
      } catch {
      }
    }
    let X = null;
    function $() {
      clearTimeout(X), X = setTimeout(() => {
        pe(), H();
      }, 120);
    }
    const ve = () => {
      qe().then(({ pages: t, labels: o }) => {
        t && t.length && (A.value = t), de.value = o || {};
        const e = localStorage.getItem("lw_target_bookmark_page");
        e && A.value.includes(e) ? m.value = e : A.value.includes(m.value) || (m.value = A.value[0] || "常用网站");
      });
    };
    return Me(() => {
      je(), pe(), typeof chrome < "u" && chrome.storage?.session && chrome.storage.session.get(se).then((t) => {
        const o = t?.[se];
        (o === "ai" || o === "todoist" || o === "tabs") && (o === "ai" && (K.value = !0), _.value = o);
      }).catch(() => {
      }), requestAnimationFrame(() => {
        setTimeout(() => {
          H(), xe(), ve();
        }, 100);
      }), typeof chrome < "u" && chrome?.tabs && (chrome.tabs.onActivated?.addListener($), chrome.tabs.onUpdated?.addListener($), chrome.tabs.onCreated?.addListener($), chrome.tabs.onRemoved?.addListener($)), typeof chrome < "u" && chrome?.storage?.onChanged && chrome.storage.onChanged.addListener((t, o) => {
        o === "local" && (t?.theme?.newValue && (document.documentElement.dataset.theme = oe(t.theme.newValue)), (t?.launcherPages || t?.pages || t?.launcherPageLabels || t?.quickLinks) && ve());
      });
    }), Oe(() => {
      clearTimeout(Q), clearTimeout(X), typeof chrome < "u" && chrome?.tabs && (chrome.tabs.onActivated?.removeListener($), chrome.tabs.onUpdated?.removeListener($), chrome.tabs.onCreated?.removeListener($), chrome.tabs.onRemoved?.removeListener($));
    }), (t, o) => (c(), d("div", ze, [
      s("header", Ge, [
        s("div", He, [
          o[16] || (o[16] = s("span", { class: "sp-nav-title-icon" }, "⚡", -1)),
          s("span", Fe, u(n(l)("sidepanel.title")), 1)
        ]),
        s("div", Qe, [
          s("button", {
            type: "button",
            class: k(["sp-nav-icon-btn sp-nav-tab-btn", { active: _.value === "tabs" }]),
            title: n(l)("sidepanel.tabOpen", { count: y.value.length }),
            "aria-label": n(l)("sidepanel.tabOpen", { count: y.value.length }),
            onClick: o[0] || (o[0] = (e) => z("tabs"))
          }, [
            o[17] || (o[17] = s("span", null, "📑", -1)),
            _.value === "tabs" ? (c(), d("span", Xe, "网页")) : g("", !0)
          ], 10, Ye),
          s("button", {
            type: "button",
            class: k(["sp-nav-icon-btn sp-nav-tab-btn", { active: _.value === "todoist" }]),
            title: n(l)("sidepanel.todoistOpen"),
            "aria-label": n(l)("sidepanel.todoistOpen"),
            onClick: o[1] || (o[1] = (e) => z("todoist"))
          }, [
            o[18] || (o[18] = s("span", null, "📋", -1)),
            _.value === "todoist" ? (c(), d("span", Ze, "清单")) : g("", !0)
          ], 10, Je),
          s("button", {
            type: "button",
            class: k(["sp-nav-icon-btn sp-nav-tab-btn", { active: _.value === "ai" }]),
            title: "AI 助手",
            "aria-label": "AI 助手",
            onClick: o[2] || (o[2] = (e) => z("ai"))
          }, [
            o[19] || (o[19] = s("span", null, "✨", -1)),
            _.value === "ai" ? (c(), d("span", et, "AI")) : g("", !0)
          ], 2),
          s("button", {
            type: "button",
            class: "sp-nav-icon-btn",
            title: q.inDrawer ? n(l)("sidepanel.closeDrawerTip") : n(l)("sidepanel.openDashboardTip"),
            onClick: Ee
          }, u(q.inDrawer ? "✕" : "⌂"), 9, tt)
        ])
      ]),
      s("main", ot, [
        s("div", st, [
          s("div", at, [
            re.value && w.value?.favIconUrl ? (c(), d("img", {
              key: 0,
              src: w.value.favIconUrl,
              alt: ""
            }, null, 8, nt)) : (c(), d("span", lt, "🌐"))
          ]),
          s("div", it, [
            s("small", null, u(n(l)("sidepanel.activeTab")), 1),
            s("strong", {
              title: w.value?.title
            }, u(w.value?.title || n(l)("sidepanel.readingPage")), 9, ct),
            s("span", null, u(Le.value || n(l)("sidepanel.internalPage")), 1)
          ]),
          s("div", dt, [
            s("button", {
              class: "sp-collect-btn",
              type: "button",
              disabled: U.value,
              title: n(he)(w.value) ? n(l)("sidepanel.collectTipWeb", { page: m.value }) : n(l)("sidepanel.collectTipManual", { page: m.value }),
              onClick: Pe
            }, u(n(l)("sidepanel.collectBtn")), 9, ut),
            s("button", {
              class: k(["sp-target-picker-btn", { active: x.value }]),
              type: "button",
              title: n(l)("sidepanel.switchTargetPartitionTip", { page: C(m.value) }),
              onClick: o[3] || (o[3] = (e) => x.value = !x.value)
            }, [
              s("span", pt, u(C(m.value)), 1),
              s("span", vt, u(x.value ? "▲" : "▼"), 1)
            ], 10, rt)
          ])
        ]),
        T(s("div", mt, [
          s("div", ht, [
            s("span", null, u(n(l)("sidepanel.switchTargetPartition")), 1),
            s("button", {
              type: "button",
              title: n(l)("common.close"),
              onClick: o[4] || (o[4] = (e) => x.value = !1)
            }, "✕", 8, bt)
          ]),
          s("div", ft, [
            (c(!0), d(M, null, O(A.value, (e) => (c(), d("button", {
              key: e,
              type: "button",
              class: k(["dropdown-item", { selected: e === m.value }]),
              onClick: (a) => Ue(e)
            }, [
              s("span", yt, u(e === "常用网站" ? "⭐" : C(e).includes("游戏") ? "🎮" : C(e).includes("办公") ? "💼" : C(e).includes("实验") ? "🧪" : C(e).includes("就业") ? "🎯" : C(e).includes("工具") ? "🛠️" : "📁"), 1),
              s("span", gt, u(C(e)), 1),
              e === m.value ? (c(), d("span", wt, "✓")) : g("", !0)
            ], 10, _t))), 128))
          ])
        ], 512), [
          [S, x.value]
        ]),
        T(s("div", kt, [
          s("div", Tt, [
            s("span", null, u(n(l)("sidepanel.manualInputTitle")), 1),
            s("button", {
              type: "button",
              onClick: o[5] || (o[5] = (e) => L.value = !1)
            }, "✕")
          ]),
          T(s("input", {
            ref_key: "manualUrlInput",
            ref: R,
            "onUpdate:modelValue": o[6] || (o[6] = (e) => B.value = e),
            type: "text",
            placeholder: n(l)("sidepanel.manualUrlPlaceholder"),
            onKeydown: o[7] || (o[7] = (e) => n(te)(e, Y))
          }, null, 40, Ct), [
            [Z, B.value]
          ]),
          T(s("input", {
            "onUpdate:modelValue": o[8] || (o[8] = (e) => N.value = e),
            type: "text",
            placeholder: n(l)("sidepanel.manualTitlePlaceholder"),
            onKeydown: o[9] || (o[9] = (e) => n(te)(e, Y))
          }, null, 40, It), [
            [Z, N.value]
          ]),
          s("button", {
            class: "manual-submit-btn",
            type: "button",
            disabled: U.value,
            onClick: Y
          }, u(n(l)("sidepanel.manualConfirmBtn")), 9, $t)
        ], 512), [
          [S, L.value]
        ]),
        s("div", xt, [
          T(s("div", St, [
            s("div", Dt, [
              s("span", Lt, u(n(l)("sidepanel.aggregation", { count: ne.value.length })), 1),
              s("button", {
                type: "button",
                class: "sp-tab-refresh-btn",
                title: n(l)("sidepanel.refreshTabsTip"),
                onClick: ee(H, ["stop"])
              }, u(n(l)("sidepanel.refreshTabs")), 9, Ut)
            ]),
            G.value ? (c(), d("div", Pt, [
              s("span", null, u(n(l)("sidepanel.loadingTabs")), 1)
            ])) : y.value.length === 0 ? (c(), d("div", Et, [
              s("span", null, u(n(l)("sidepanel.noTabs")), 1)
            ])) : (c(), d("div", jt, [
              (c(!0), d(M, null, O(ne.value, (e) => (c(), d("div", {
                key: e.domain,
                class: "tab-group-block"
              }, [
                s("div", {
                  class: "tab-group-header",
                  onClick: (a) => ke(e.domain)
                }, [
                  s("span", Mt, u(ae(e.domain) ? "▶" : "▼"), 1),
                  e.favIconUrl && !e.favIconUrl.startsWith("chrome://") ? (c(), d("img", {
                    key: 0,
                    src: e.favIconUrl,
                    class: "grp-favicon",
                    alt: "",
                    loading: "lazy",
                    onError: o[10] || (o[10] = (a) => a.target.style.display = "none")
                  }, null, 40, Ot)) : (c(), d("span", Wt, "🌐")),
                  s("strong", Vt, u(e.domainTitle), 1),
                  e.domain !== "tab-project" && e.domain !== e.domainTitle && !e.domainTitle.includes(e.domain) ? (c(), d("small", Bt, " (" + u(e.domain) + ") ", 1)) : g("", !0),
                  s("span", Nt, u(e.tabs.length), 1)
                ], 8, At),
                ae(e.domain) ? g("", !0) : (c(), d("div", Rt, [
                  (c(!0), d(M, null, O(e.tabs, (a) => (c(), d("div", {
                    key: a.id,
                    class: k(["tab-tree-row", { "is-active-tab": a.active }]),
                    title: `${a.title}
${a.url}`,
                    onClick: (i) => Ie(a)
                  }, [
                    a.favIconUrl && !a.favIconUrl.startsWith("chrome://") ? (c(), d("img", {
                      key: 0,
                      src: a.favIconUrl,
                      class: "tab-favicon",
                      alt: "",
                      loading: "lazy",
                      onError: o[11] || (o[11] = (i) => i.target.style.display = "none")
                    }, null, 40, Kt)) : (c(), d("span", zt, "🌐")),
                    s("span", Gt, u(a.title || n(l)("sidepanel.unnamedPage")), 1),
                    a.active ? (c(), d("span", Ht, u(n(l)("sidepanel.currentTabPill")), 1)) : g("", !0),
                    s("button", {
                      type: "button",
                      class: "tab-close-btn",
                      title: n(l)("sidepanel.closeTabTip"),
                      onClick: ee((i) => $e(a.id), ["stop"])
                    }, " ✕ ", 8, Ft)
                  ], 10, qt))), 128))
                ]))
              ]))), 128))
            ]))
          ], 512), [
            [S, _.value === "tabs"]
          ]),
          T(s("div", Qt, [
            s("div", Yt, [
              s("span", Xt, u(b.value ? b.value.title : n(l)("common.loading")), 1),
              s("button", {
                type: "button",
                class: "todoist-switch-btn",
                title: n(l)("sidepanel.todoistSwitchTip"),
                onClick: o[12] || (o[12] = ee((e) => E.value = !E.value, ["stop"]))
              }, u(n(l)("sidepanel.todoistSwitchBtn")), 9, Jt)
            ]),
            T(s("div", Zt, [
              s("div", eo, [
                s("span", null, u(n(l)("sidepanel.todoistSectionHeader")), 1),
                s("button", {
                  type: "button",
                  title: n(l)("common.close"),
                  onClick: o[13] || (o[13] = (e) => E.value = !1)
                }, "✕", 8, to)
              ]),
              s("div", oo, [
                (c(!0), d(M, null, O(le.value, (e) => (c(), d("button", {
                  key: e.key,
                  type: "button",
                  class: k(["dropdown-item", { selected: e.key === P.value }]),
                  onClick: (a) => Se(e)
                }, [
                  s("span", ao, u(e.label), 1),
                  e.key === P.value ? (c(), d("span", no, "✓")) : g("", !0)
                ], 10, so))), 128))
              ])
            ], 512), [
              [S, E.value]
            ]),
            s("div", lo, [
              T(s("input", {
                "onUpdate:modelValue": o[14] || (o[14] = (e) => j.value = e),
                type: "text",
                placeholder: n(l)("sidepanel.todoistQuickInput"),
                class: "todoist-quick-input",
                onKeydown: o[15] || (o[15] = (e) => n(te)(e, ce))
              }, null, 40, io), [
                [Z, j.value]
              ]),
              s("button", {
                type: "button",
                class: "todoist-quick-submit",
                disabled: !j.value.trim(),
                onClick: ce
              }, u(n(l)("sidepanel.todoistAddBtn")), 9, co)
            ]),
            b.value && b.value.tasks.length ? (c(), d("div", uo, [
              (c(!0), d(M, null, O(b.value.tasks, (e) => (c(), d("div", {
                key: e.id,
                class: k(["todoist-task-item", { completed: e.completed }])
              }, [
                s("button", {
                  type: "button",
                  class: k(["todoist-checkbox", { checked: e.completed }]),
                  title: e.completed ? n(l)("sidepanel.todoistCheckDone") : n(l)("sidepanel.todoistCheckTip"),
                  onClick: (a) => De(e)
                }, [
                  e.completed ? (c(), d("span", po, "✓")) : g("", !0)
                ], 10, ro),
                s("div", {
                  class: "todoist-task-content",
                  title: e.content
                }, [
                  s("span", mo, u(e.content), 1),
                  e.dueText ? (c(), d("span", ho, "📅 " + u(e.dueText), 1)) : g("", !0)
                ], 8, vo)
              ], 2))), 128))
            ])) : F.value ? (c(), d("div", bo, u(n(l)("sidepanel.todoistLoading")), 1)) : (c(), d("div", fo, u(n(l)("sidepanel.todoistEmpty")), 1))
          ], 512), [
            [S, _.value === "todoist"]
          ]),
          K.value ? T((c(), d("div", _o, [
            We(n(we), {
              active: _.value === "ai",
              onNotify: h
            }, null, 8, ["active"])
          ], 512)), [
            [S, _.value === "ai"]
          ]) : g("", !0)
        ])
      ]),
      T(s("div", {
        class: k(["sp-toast", { bad: ue.value }])
      }, u(V.value), 3), [
        [S, V.value]
      ])
    ]));
  }
}), $o = /* @__PURE__ */ Ne(yo, [["__scopeId", "data-v-b63b7149"]]);
export {
  $o as S
};
