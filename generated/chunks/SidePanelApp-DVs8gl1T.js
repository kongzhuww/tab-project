import { d as je, o as Me, e as Ne, f as c, g as d, h as s, t as r, u as n, q as T, j as g, p as C, J as S, F as N, i as O, v as ee, k as te, A as Oe, b as v, s as me, x as We } from "./vendor-vue-CDQTI_pw.js";
import { d as Ve } from "./resilient-async-component-CDHnZVNk.js";
import { t as i, o as oe, _ as Be } from "./_plugin-vue_export-helper-C2nGjmsA.js";
import { t as D } from "./todoist.service-DQ2VwTCP.js";
import { i as he, g as Re, s as be, l as Ke, t as qe } from "./quick-links-export.service-47lUQVLn.js";
import { n as se } from "./system-theme-B-k5DBhe.js";
const ze = { class: "sp-app-root" }, Ge = { class: "sp-global-nav" }, He = { class: "sp-nav-title" }, Fe = { class: "sp-nav-title-text" }, Qe = { class: "sp-nav-actions" }, Ye = ["title", "aria-label"], Je = {
  key: 0,
  class: "sp-nav-tab-label"
}, Xe = ["title", "aria-label"], Ze = {
  key: 0,
  class: "sp-nav-tab-label"
}, et = {
  key: 0,
  class: "sp-nav-tab-label"
}, tt = ["title"], ot = { class: "sp-viewport sp-view-tools" }, st = { class: "sp-page-card" }, at = { class: "sp-page-ico" }, nt = ["src"], it = { key: 1 }, lt = { class: "sp-page-meta" }, ct = ["title"], dt = { class: "sp-page-actions" }, rt = ["disabled", "title"], ut = ["title"], vt = { class: "picker-label" }, pt = { class: "picker-arrow" }, mt = { class: "sp-page-picker-dropdown" }, ht = { class: "dropdown-header" }, bt = ["title"], ft = { class: "dropdown-list" }, _t = ["onClick"], yt = { class: "item-icon" }, kt = { class: "item-text" }, gt = {
  key: 0,
  class: "item-check"
}, wt = { class: "sp-manual-panel" }, Tt = { class: "manual-head" }, Ct = ["placeholder"], It = ["placeholder"], $t = ["disabled"], xt = { class: "sp-tab-switcher-card" }, Lt = { class: "sp-switcher-view-content" }, St = { class: "sp-view-subheader" }, Dt = { class: "subheader-title" }, Ut = ["title"], Pt = {
  key: 0,
  class: "tab-status-box muted small"
}, At = {
  key: 1,
  class: "tab-status-box muted small"
}, Et = {
  key: 2,
  class: "tab-group-container"
}, jt = ["onClick"], Mt = { class: "grp-toggle-arrow" }, Nt = ["src"], Ot = {
  key: 1,
  class: "grp-favicon-fallback"
}, Wt = { class: "grp-domain-title" }, Vt = {
  key: 2,
  class: "grp-domain-sub"
}, Bt = { class: "grp-count-badge" }, Rt = {
  key: 0,
  class: "tab-group-items"
}, Kt = ["title", "onClick"], qt = ["src"], zt = {
  key: 1,
  class: "tab-favicon-fallback"
}, Gt = { class: "tab-title-text" }, Ht = {
  key: 2,
  class: "tab-current-pill"
}, Ft = ["title", "onClick"], Qt = { class: "sp-switcher-view-content todoist-view-body" }, Yt = { class: "sp-view-subheader" }, Jt = { class: "subheader-title" }, Xt = ["title"], Zt = { class: "sp-page-picker-dropdown todoist-section-dropdown" }, eo = { class: "dropdown-header" }, to = ["title"], oo = { class: "dropdown-list" }, so = ["onClick"], ao = { class: "item-text" }, no = {
  key: 0,
  class: "item-check"
}, io = { class: "todoist-quick-add-row" }, lo = ["placeholder"], co = ["disabled"], ro = {
  key: 0,
  class: "todoist-tasks-scroll"
}, uo = ["title", "onClick"], vo = { key: 0 }, po = ["title"], mo = { class: "todoist-task-title" }, ho = {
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
}, ae = "lw_sidepanel_active_tab_v1", fe = "lw_sidepanel_todoist_mount_key", yo = /* @__PURE__ */ je({
  __name: "SidePanelApp",
  props: {
    inDrawer: { type: Boolean, default: !1 }
  },
  emits: ["close"],
  setup(_e, { emit: ye }) {
    const q = _e, ke = ye, _ = v("tabs"), z = v(!1), ge = Ve(() => import("./SidePanelAiChat-CVU8PB4M.js"));
    function G(o) {
      o === "ai" && (z.value = !0), _.value = o, typeof chrome < "u" && chrome.storage?.session && chrome.storage.session.set({
        [ae]: o
      }).catch(() => {
      });
    }
    const H = v(!1), y = v([]), W = v(/* @__PURE__ */ new Set());
    function ne(o) {
      return W.value.has(o);
    }
    function we(o) {
      W.value.has(o) ? W.value.delete(o) : W.value.add(o);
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
    function Ce(o, t = "") {
      try {
        const e = new URL(o), a = e.hostname.toLowerCase();
        if (e.protocol.includes("extension"))
          return {
            domain: "tab-project",
            title: "tab-project",
            favIcon: "assets/bilibili.svg"
          };
        if (a === "localhost" || a === "127.0.0.1" || /^192\.168\./.test(a) || /^10\./.test(a) || /^172\.(1[6-9]|2\d|3[01])\./.test(a))
          return { domain: a, title: i("sidepanel.localService", { host: a }) };
        const u = a.split(".");
        let p = a;
        if (u.length >= 3) {
          const $ = `${u[u.length - 2]}.${u[u.length - 1]}`;
          Te.has($) ? p = `${u[u.length - 3]}.${$}` : p = `${u[u.length - 2]}.${u[u.length - 1]}`;
        } else
          p = a;
        let f = "";
        if (p === "bilibili.com") f = "哔哩哔哩 (Bilibili)";
        else if (p === "github.com") f = "GitHub 开发者";
        else if (p === "youtube.com" || p === "youtu.be") f = "YouTube 视界";
        else if (p === "google.com") f = "Google 搜索与云";
        else if (p === "zhihu.com") f = "知乎";
        else if (p === "v2ex.com") f = "V2EX 社区";
        else if (p === "chaoxing.com") f = "学习通 (超星)";
        else if (p.includes("extensions")) f = "浏览器扩展管理";
        else {
          if (t) {
            const $ = t.split(/[\-_|_—|•]/);
            if ($.length > 1) {
              const Z = $[$.length - 1].trim();
              Z.length >= 2 && Z.length <= 15 && (f = Z);
            }
          }
          if (!f) {
            const $ = p.split(".")[0];
            f = $.charAt(0).toUpperCase() + $.slice(1);
          }
        }
        return { domain: p, title: f };
      } catch {
        return { domain: "other", title: i("sidepanel.otherWeb") };
      }
    }
    const ie = me(() => {
      const o = y.value, t = /* @__PURE__ */ new Map();
      for (const e of o) {
        const { domain: a, title: l, favIcon: u } = Ce(e.url || "", e.title || "");
        t.has(a) || t.set(a, {
          domain: a,
          domainTitle: l,
          favIconUrl: u || e.favIconUrl || "",
          tabs: []
        }), t.get(a).tabs.push(e);
      }
      return Array.from(t.values()).sort((e, a) => a.tabs.length - e.tabs.length);
    });
    async function F() {
      if (typeof chrome > "u" || !chrome.tabs?.query) {
        y.value = [
          { id: 1, title: "哔哩哔哩 (゜-゜)つロ 干杯~-bilibili", url: "https://www.bilibili.com", favIconUrl: "https://www.bilibili.com/favicon.ico", active: !1 },
          { id: 2, title: "Rewrite-番剧-全集-高清独家在线观看-bilibili", url: "https://www.bilibili.com/bangumi/play/ep...", favIconUrl: "https://www.bilibili.com/favicon.ico", active: !0 }
        ];
        return;
      }
      H.value = !0;
      try {
        const o = await chrome.tabs.query({ currentWindow: !0 });
        y.value = o || [];
      } catch {
        y.value = [];
      } finally {
        H.value = !1;
      }
    }
    function Ie(o) {
      typeof chrome < "u" && chrome.tabs?.update && o?.id && (chrome.tabs.update(o.id, { active: !0 }), o.windowId && chrome.windows?.update && chrome.windows.update(o.windowId, { focused: !0 }));
    }
    function $e(o) {
      typeof chrome < "u" && chrome.tabs?.remove && o ? chrome.tabs.remove(o).then(() => {
        y.value = y.value.filter((t) => t.id !== o);
      }) : y.value = y.value.filter((t) => t.id !== o);
    }
    const le = v([]), A = v("inbox:"), h = v(null), E = v(!1), j = v(""), Q = v(!1);
    async function xe() {
      Q.value = !0;
      try {
        const o = localStorage.getItem(fe) || "inbox:";
        A.value = o;
        const [t, e] = await Promise.all([
          D.loadWorkspaceData("inbox").catch(() => null),
          D.loadWorkspaceData("today").catch(() => null)
        ]), a = [];
        if (t?.columns)
          for (const l of t.columns)
            a.push({
              key: `inbox:${l.sectionId || ""}`,
              view: "inbox",
              sectionId: l.sectionId,
              label: `📥 收件箱 · ${l.title}`
            });
        if (e?.columns)
          for (const l of e.columns)
            a.push({
              key: `today:${l.sectionId}`,
              view: "today",
              sectionId: l.sectionId,
              label: `📅 ${l.title}`
            });
        if (t?.projects)
          for (const l of t.projects)
            a.push({
              key: `projects:${l.id}:`,
              view: "projects",
              projectId: String(l.id),
              sectionId: "",
              label: `📁 ${l.name} · 默认板块`
            });
        le.value = a, await ce(o);
      } catch (o) {
        console.warn("[SidePanel] Load Todoist mount data failed:", o);
      } finally {
        Q.value = !1;
      }
    }
    async function ce(o) {
      A.value = o;
      try {
        localStorage.setItem(fe, o);
      } catch {
      }
      const [t, e, a] = o.split(":");
      let l = null;
      if (t === "inbox") {
        l = await D.loadWorkspaceData("inbox").catch(() => null);
        const u = e || "";
        h.value = l?.columns?.find((p) => (p.sectionId || "") === u) || l?.columns?.[0] || null;
      } else if (t === "today") {
        l = await D.loadWorkspaceData("today").catch(() => null);
        const u = e || "today";
        h.value = l?.columns?.find((p) => p.sectionId === u) || l?.columns?.[0] || null;
      } else if (t === "projects") {
        const u = e, p = a || "";
        l = await D.loadWorkspaceData("projects", u).catch(() => null), h.value = l?.columns?.find((f) => (f.sectionId || "") === p) || l?.columns?.[0] || null;
      }
    }
    function Le(o) {
      E.value = !1, ce(o.key), m(`已挂载 Todoist 板块「${o.label}」`);
    }
    async function Se(o) {
      const t = !o.completed;
      o.completed = t;
      try {
        await D.toggleTaskCompletion(o.id, t), m(t ? `✓ 已完成「${o.content}」` : `已恢复「${o.content}」`), t && h.value && setTimeout(() => {
          h.value && (h.value.tasks = h.value.tasks.filter((e) => e.id !== o.id));
        }, 400);
      } catch (e) {
        o.completed = !t, m(e?.message || "操作失败", !0);
      }
    }
    async function de() {
      const o = j.value.trim();
      if (!o) return;
      j.value = "", m("正在创建任务…");
      const [t, e, a] = A.value.split(":"), l = { content: o };
      t === "today" ? l.due_string = "today" : t === "projects" ? (l.project_id = e, a && (l.section_id = a)) : t === "inbox" && e && (l.section_id = e);
      try {
        const u = await D.createTask(l);
        m(`✓ 任务「${o}」创建成功！`), h.value && u && h.value.tasks.unshift({
          id: String(u.id),
          content: u.content,
          completed: !1,
          priority: u.priority || 1,
          dueDate: u.due?.date || "",
          dueText: u.due?.string || ""
        });
      } catch (u) {
        m(u?.message || "创建失败，请检查网络或 Token", !0);
      }
    }
    const M = v(["1"]), re = v({ 1: "书签栏" }), b = v("1");
    function k(o) {
      return re.value[o] || (o === "1" ? "书签栏" : o);
    }
    const L = v(!1), V = v(""), ue = v(!1);
    let Y = 0;
    function m(o, t = !1) {
      V.value = o, ue.value = t, clearTimeout(Y), Y = window.setTimeout(() => {
        V.value = "";
      }, 3200);
    }
    const w = v(null), ve = v(!1), U = v(!1), P = v(!1), B = v(""), R = v(""), K = v(null), De = me(() => qe(w.value));
    async function pe() {
      try {
        w.value = await Re();
        const o = w.value?.favIconUrl || "";
        ve.value = /^https?:|^data:/i.test(o);
      } catch {
      }
    }
    function Ue(o) {
      b.value = o, L.value = !1;
      try {
        localStorage.setItem("lw_target_bookmark_page", o);
      } catch {
      }
      m(`已选择目标分区「${k(o)}」`);
    }
    async function Pe() {
      if (!he(w.value)) {
        U.value = !U.value, U.value && (await We(), K.value?.focus());
        return;
      }
      P.value = !0, m("正在保存…");
      try {
        const o = await be(w.value, b.value), t = k(b.value);
        m(
          o.ok ? o.existed ? `该网页已在「${t}」中 ✓` : `已成功保存到「${t}」 ✓` : o.error || "保存失败",
          !o.ok
        );
      } catch (o) {
        m(o?.message || "保存失败", !0);
      } finally {
        P.value = !1;
      }
    }
    async function J() {
      const o = B.value.trim();
      if (!o) {
        m("请输入网址", !0), K.value?.focus();
        return;
      }
      const t = /^https?:\/\//i.test(o) ? o : `https://${o}`;
      let e;
      try {
        const a = new URL(t);
        if (!/^https?:$/.test(a.protocol) || !a.hostname) throw new Error("协议不受支持");
        e = a.href;
      } catch {
        m("网址格式不正确", !0), K.value?.focus();
        return;
      }
      P.value = !0, m("正在添加…");
      try {
        const a = await be({
          url: e,
          title: R.value.trim() || new URL(e).hostname
        }, b.value), l = k(b.value);
        m(
          a.ok ? a.existed ? `该网址已在「${l}」中 ✓` : `已成功添加到「${l}」 ✓` : a.error || "添加失败",
          !a.ok
        ), a.ok && (B.value = "", R.value = "", U.value = !1);
      } catch (a) {
        m(a?.message || "添加失败", !0);
      } finally {
        P.value = !1;
      }
    }
    function Ae() {
      if (q.inDrawer) {
        ke("close");
        return;
      }
      chrome.tabs.create({ url: chrome.runtime.getURL("newtab.html"), active: !0 });
    }
    function Ee() {
      try {
        const o = se(localStorage.getItem("theme"));
        document.documentElement.dataset.theme = o, typeof chrome < "u" && chrome?.storage?.local && chrome.storage.local.get("theme").then((t) => {
          t?.theme && (document.documentElement.dataset.theme = se(t.theme));
        });
      } catch {
      }
    }
    let X = null;
    function x() {
      clearTimeout(X), X = setTimeout(() => {
        pe(), F();
      }, 120);
    }
    const I = () => {
      Ke().then(({ pages: o, labels: t }) => {
        o && o.length && (M.value = o), re.value = t || {};
        const e = localStorage.getItem("lw_target_bookmark_page");
        e && M.value.includes(e) ? b.value = e : M.value.includes(b.value) || (b.value = M.value[0] || "1");
      });
    };
    return Me(() => {
      Ee(), pe(), typeof chrome < "u" && chrome.storage?.session && chrome.storage.session.get(ae).then((o) => {
        const t = o?.[ae];
        (t === "ai" || t === "todoist" || t === "tabs") && (t === "ai" && (z.value = !0), _.value = t);
      }).catch(() => {
      }), requestAnimationFrame(() => {
        setTimeout(() => {
          F(), xe(), I();
        }, 100);
      }), typeof chrome < "u" && chrome?.tabs && (chrome.tabs.onActivated?.addListener(x), chrome.tabs.onUpdated?.addListener(x), chrome.tabs.onCreated?.addListener(x), chrome.tabs.onRemoved?.addListener(x)), typeof chrome < "u" && chrome?.bookmarks && (chrome.bookmarks.onCreated?.addListener(I), chrome.bookmarks.onRemoved?.addListener(I), chrome.bookmarks.onChanged?.addListener(I), chrome.bookmarks.onMoved?.addListener(I)), typeof chrome < "u" && chrome?.storage?.onChanged && chrome.storage.onChanged.addListener((o, t) => {
        t === "local" && o?.theme?.newValue && (document.documentElement.dataset.theme = se(o.theme.newValue));
      });
    }), Ne(() => {
      clearTimeout(Y), clearTimeout(X), typeof chrome < "u" && chrome?.bookmarks && (chrome.bookmarks.onCreated?.removeListener(I), chrome.bookmarks.onRemoved?.removeListener(I), chrome.bookmarks.onChanged?.removeListener(I), chrome.bookmarks.onMoved?.removeListener(I)), typeof chrome < "u" && chrome?.tabs && (chrome.tabs.onActivated?.removeListener(x), chrome.tabs.onUpdated?.removeListener(x), chrome.tabs.onCreated?.removeListener(x), chrome.tabs.onRemoved?.removeListener(x));
    }), (o, t) => (c(), d("div", ze, [
      s("header", Ge, [
        s("div", He, [
          t[16] || (t[16] = s("span", { class: "sp-nav-title-icon" }, "⚡", -1)),
          s("span", Fe, r(n(i)("sidepanel.title")), 1)
        ]),
        s("div", Qe, [
          s("button", {
            type: "button",
            class: T(["sp-nav-icon-btn sp-nav-tab-btn", { active: _.value === "tabs" }]),
            title: n(i)("sidepanel.tabOpen", { count: y.value.length }),
            "aria-label": n(i)("sidepanel.tabOpen", { count: y.value.length }),
            onClick: t[0] || (t[0] = (e) => G("tabs"))
          }, [
            t[17] || (t[17] = s("span", null, "📑", -1)),
            _.value === "tabs" ? (c(), d("span", Je, "网页")) : g("", !0)
          ], 10, Ye),
          s("button", {
            type: "button",
            class: T(["sp-nav-icon-btn sp-nav-tab-btn", { active: _.value === "todoist" }]),
            title: n(i)("sidepanel.todoistOpen"),
            "aria-label": n(i)("sidepanel.todoistOpen"),
            onClick: t[1] || (t[1] = (e) => G("todoist"))
          }, [
            t[18] || (t[18] = s("span", null, "📋", -1)),
            _.value === "todoist" ? (c(), d("span", Ze, "清单")) : g("", !0)
          ], 10, Xe),
          s("button", {
            type: "button",
            class: T(["sp-nav-icon-btn sp-nav-tab-btn", { active: _.value === "ai" }]),
            title: "AI 助手",
            "aria-label": "AI 助手",
            onClick: t[2] || (t[2] = (e) => G("ai"))
          }, [
            t[19] || (t[19] = s("span", null, "✨", -1)),
            _.value === "ai" ? (c(), d("span", et, "AI")) : g("", !0)
          ], 2),
          s("button", {
            type: "button",
            class: "sp-nav-icon-btn",
            title: q.inDrawer ? n(i)("sidepanel.closeDrawerTip") : n(i)("sidepanel.openDashboardTip"),
            onClick: Ae
          }, r(q.inDrawer ? "✕" : "⌂"), 9, tt)
        ])
      ]),
      s("main", ot, [
        s("div", st, [
          s("div", at, [
            ve.value && w.value?.favIconUrl ? (c(), d("img", {
              key: 0,
              src: w.value.favIconUrl,
              alt: ""
            }, null, 8, nt)) : (c(), d("span", it, "🌐"))
          ]),
          s("div", lt, [
            s("small", null, r(n(i)("sidepanel.activeTab")), 1),
            s("strong", {
              title: w.value?.title
            }, r(w.value?.title || n(i)("sidepanel.readingPage")), 9, ct),
            s("span", null, r(De.value || n(i)("sidepanel.internalPage")), 1)
          ]),
          s("div", dt, [
            s("button", {
              class: "sp-collect-btn",
              type: "button",
              disabled: P.value,
              title: n(he)(w.value) ? n(i)("sidepanel.collectTipWeb", { page: b.value }) : n(i)("sidepanel.collectTipManual", { page: b.value }),
              onClick: Pe
            }, r(n(i)("sidepanel.collectBtn")), 9, rt),
            s("button", {
              class: T(["sp-target-picker-btn", { active: L.value }]),
              type: "button",
              title: n(i)("sidepanel.switchTargetPartitionTip", { page: k(b.value) }),
              onClick: t[3] || (t[3] = (e) => L.value = !L.value)
            }, [
              s("span", vt, r(k(b.value)), 1),
              s("span", pt, r(L.value ? "▲" : "▼"), 1)
            ], 10, ut)
          ])
        ]),
        C(s("div", mt, [
          s("div", ht, [
            s("span", null, r(n(i)("sidepanel.switchTargetPartition")), 1),
            s("button", {
              type: "button",
              title: n(i)("common.close"),
              onClick: t[4] || (t[4] = (e) => L.value = !1)
            }, "✕", 8, bt)
          ]),
          s("div", ft, [
            (c(!0), d(N, null, O(M.value, (e) => (c(), d("button", {
              key: e,
              type: "button",
              class: T(["dropdown-item", { selected: e === b.value }]),
              onClick: (a) => Ue(e)
            }, [
              s("span", yt, r(e === "1" ? "⭐" : k(e).includes("游戏") ? "🎮" : k(e).includes("办公") ? "💼" : k(e).includes("实验") ? "🧪" : k(e).includes("就业") ? "🎯" : k(e).includes("工具") ? "🛠️" : "📁"), 1),
              s("span", kt, r(k(e)), 1),
              e === b.value ? (c(), d("span", gt, "✓")) : g("", !0)
            ], 10, _t))), 128))
          ])
        ], 512), [
          [S, L.value]
        ]),
        C(s("div", wt, [
          s("div", Tt, [
            s("span", null, r(n(i)("sidepanel.manualInputTitle")), 1),
            s("button", {
              type: "button",
              onClick: t[5] || (t[5] = (e) => U.value = !1)
            }, "✕")
          ]),
          C(s("input", {
            ref_key: "manualUrlInput",
            ref: K,
            "onUpdate:modelValue": t[6] || (t[6] = (e) => B.value = e),
            type: "text",
            placeholder: n(i)("sidepanel.manualUrlPlaceholder"),
            onKeydown: t[7] || (t[7] = (e) => n(oe)(e, J))
          }, null, 40, Ct), [
            [ee, B.value]
          ]),
          C(s("input", {
            "onUpdate:modelValue": t[8] || (t[8] = (e) => R.value = e),
            type: "text",
            placeholder: n(i)("sidepanel.manualTitlePlaceholder"),
            onKeydown: t[9] || (t[9] = (e) => n(oe)(e, J))
          }, null, 40, It), [
            [ee, R.value]
          ]),
          s("button", {
            class: "manual-submit-btn",
            type: "button",
            disabled: P.value,
            onClick: J
          }, r(n(i)("sidepanel.manualConfirmBtn")), 9, $t)
        ], 512), [
          [S, U.value]
        ]),
        s("div", xt, [
          C(s("div", Lt, [
            s("div", St, [
              s("span", Dt, r(n(i)("sidepanel.aggregation", { count: ie.value.length })), 1),
              s("button", {
                type: "button",
                class: "sp-tab-refresh-btn",
                title: n(i)("sidepanel.refreshTabsTip"),
                onClick: te(F, ["stop"])
              }, r(n(i)("sidepanel.refreshTabs")), 9, Ut)
            ]),
            H.value ? (c(), d("div", Pt, [
              s("span", null, r(n(i)("sidepanel.loadingTabs")), 1)
            ])) : y.value.length === 0 ? (c(), d("div", At, [
              s("span", null, r(n(i)("sidepanel.noTabs")), 1)
            ])) : (c(), d("div", Et, [
              (c(!0), d(N, null, O(ie.value, (e) => (c(), d("div", {
                key: e.domain,
                class: "tab-group-block"
              }, [
                s("div", {
                  class: "tab-group-header",
                  onClick: (a) => we(e.domain)
                }, [
                  s("span", Mt, r(ne(e.domain) ? "▶" : "▼"), 1),
                  e.favIconUrl && !e.favIconUrl.startsWith("chrome://") ? (c(), d("img", {
                    key: 0,
                    src: e.favIconUrl,
                    class: "grp-favicon",
                    alt: "",
                    loading: "lazy",
                    onError: t[10] || (t[10] = (a) => a.target.style.display = "none")
                  }, null, 40, Nt)) : (c(), d("span", Ot, "🌐")),
                  s("strong", Wt, r(e.domainTitle), 1),
                  e.domain !== "tab-project" && e.domain !== e.domainTitle && !e.domainTitle.includes(e.domain) ? (c(), d("small", Vt, " (" + r(e.domain) + ") ", 1)) : g("", !0),
                  s("span", Bt, r(e.tabs.length), 1)
                ], 8, jt),
                ne(e.domain) ? g("", !0) : (c(), d("div", Rt, [
                  (c(!0), d(N, null, O(e.tabs, (a) => (c(), d("div", {
                    key: a.id,
                    class: T(["tab-tree-row", { "is-active-tab": a.active }]),
                    title: `${a.title}
${a.url}`,
                    onClick: (l) => Ie(a)
                  }, [
                    a.favIconUrl && !a.favIconUrl.startsWith("chrome://") ? (c(), d("img", {
                      key: 0,
                      src: a.favIconUrl,
                      class: "tab-favicon",
                      alt: "",
                      loading: "lazy",
                      onError: t[11] || (t[11] = (l) => l.target.style.display = "none")
                    }, null, 40, qt)) : (c(), d("span", zt, "🌐")),
                    s("span", Gt, r(a.title || n(i)("sidepanel.unnamedPage")), 1),
                    a.active ? (c(), d("span", Ht, r(n(i)("sidepanel.currentTabPill")), 1)) : g("", !0),
                    s("button", {
                      type: "button",
                      class: "tab-close-btn",
                      title: n(i)("sidepanel.closeTabTip"),
                      onClick: te((l) => $e(a.id), ["stop"])
                    }, " ✕ ", 8, Ft)
                  ], 10, Kt))), 128))
                ]))
              ]))), 128))
            ]))
          ], 512), [
            [S, _.value === "tabs"]
          ]),
          C(s("div", Qt, [
            s("div", Yt, [
              s("span", Jt, r(h.value ? h.value.title : n(i)("common.loading")), 1),
              s("button", {
                type: "button",
                class: "todoist-switch-btn",
                title: n(i)("sidepanel.todoistSwitchTip"),
                onClick: t[12] || (t[12] = te((e) => E.value = !E.value, ["stop"]))
              }, r(n(i)("sidepanel.todoistSwitchBtn")), 9, Xt)
            ]),
            C(s("div", Zt, [
              s("div", eo, [
                s("span", null, r(n(i)("sidepanel.todoistSectionHeader")), 1),
                s("button", {
                  type: "button",
                  title: n(i)("common.close"),
                  onClick: t[13] || (t[13] = (e) => E.value = !1)
                }, "✕", 8, to)
              ]),
              s("div", oo, [
                (c(!0), d(N, null, O(le.value, (e) => (c(), d("button", {
                  key: e.key,
                  type: "button",
                  class: T(["dropdown-item", { selected: e.key === A.value }]),
                  onClick: (a) => Le(e)
                }, [
                  s("span", ao, r(e.label), 1),
                  e.key === A.value ? (c(), d("span", no, "✓")) : g("", !0)
                ], 10, so))), 128))
              ])
            ], 512), [
              [S, E.value]
            ]),
            s("div", io, [
              C(s("input", {
                "onUpdate:modelValue": t[14] || (t[14] = (e) => j.value = e),
                type: "text",
                placeholder: n(i)("sidepanel.todoistQuickInput"),
                class: "todoist-quick-input",
                onKeydown: t[15] || (t[15] = (e) => n(oe)(e, de))
              }, null, 40, lo), [
                [ee, j.value]
              ]),
              s("button", {
                type: "button",
                class: "todoist-quick-submit",
                disabled: !j.value.trim(),
                onClick: de
              }, r(n(i)("sidepanel.todoistAddBtn")), 9, co)
            ]),
            h.value && h.value.tasks.length ? (c(), d("div", ro, [
              (c(!0), d(N, null, O(h.value.tasks, (e) => (c(), d("div", {
                key: e.id,
                class: T(["todoist-task-item", { completed: e.completed }])
              }, [
                s("button", {
                  type: "button",
                  class: T(["todoist-checkbox", { checked: e.completed }]),
                  title: e.completed ? n(i)("sidepanel.todoistCheckDone") : n(i)("sidepanel.todoistCheckTip"),
                  onClick: (a) => Se(e)
                }, [
                  e.completed ? (c(), d("span", vo, "✓")) : g("", !0)
                ], 10, uo),
                s("div", {
                  class: "todoist-task-content",
                  title: e.content
                }, [
                  s("span", mo, r(e.content), 1),
                  e.dueText ? (c(), d("span", ho, "📅 " + r(e.dueText), 1)) : g("", !0)
                ], 8, po)
              ], 2))), 128))
            ])) : Q.value ? (c(), d("div", bo, r(n(i)("sidepanel.todoistLoading")), 1)) : (c(), d("div", fo, r(n(i)("sidepanel.todoistEmpty")), 1))
          ], 512), [
            [S, _.value === "todoist"]
          ]),
          z.value ? C((c(), d("div", _o, [
            Oe(n(ge), {
              active: _.value === "ai",
              onNotify: m
            }, null, 8, ["active"])
          ], 512)), [
            [S, _.value === "ai"]
          ]) : g("", !0)
        ])
      ]),
      C(s("div", {
        class: T(["sp-toast", { bad: ue.value }])
      }, r(V.value), 3), [
        [S, V.value]
      ])
    ]));
  }
}), $o = /* @__PURE__ */ Be(yo, [["__scopeId", "data-v-8077d988"]]);
export {
  $o as S
};
