import { d as Ee, o as Me, b as We, e as c, f as r, g as s, t as d, u as a, p as x, i as C, m as $, J as j, F as V, h as q, v as se, j as ne, A as Be, q as p, s as be, x as Ne } from "./vendor-vue-B7rxKSVJ.js";
import { d as Oe } from "./resilient-async-component-Cv-d8LnW.js";
import { t as i, o as ae, _ as Re } from "./_plugin-vue_export-helper-5cqEDKY9.js";
import { t as A } from "./todoist.service-BjNzJkCH.js";
import { s as Ve } from "./runtime-protocol-C_r09aKr.js";
import { s as qe, l as Ke } from "./save-bookmark-DZJZHqIS.js";
import { n as ie } from "./system-theme-B-k5DBhe.js";
function _e(f) {
  return !!f?.id && /^https?:\/\//i.test(f.url || "");
}
function ze(f) {
  try {
    const k = f?.url || "";
    if (!k) return "";
    const g = new URL(k);
    return g.protocol.includes("extension") ? "tab-project" : g.hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}
async function Fe() {
  for (const f of [{ active: !0, lastFocusedWindow: !0 }, { active: !0, currentWindow: !0 }])
    try {
      const k = await chrome.tabs.query(f);
      if (k?.[0]?.url) return k[0];
    } catch {
    }
  return null;
}
async function Ge() {
  try {
    const { rootId: f, rootTitle: k, sections: g } = await Ke(), W = [], m = {};
    for (const U of g)
      W.push(U.id), m[U.id] = U.title;
    return W.push(f), m[f] = k, { pages: W, labels: m };
  } catch {
  }
  return { pages: ["1"], labels: { 1: "书签栏" } };
}
async function ye(f, k = "") {
  try {
    const g = await Ve({ type: "bookmarkCurrentPage", tab: f, targetPage: k });
    if (g?.ok) return { ok: !0, existed: g.existed, error: g.error };
  } catch {
  }
  return qe({ url: f.url || "", title: f.title, targetSection: k });
}
const He = { class: "sp-app-root" }, Qe = { class: "sp-global-nav" }, Ye = { class: "sp-nav-title" }, Je = { class: "sp-nav-title-text" }, Xe = { class: "sp-nav-actions" }, Ze = ["title", "aria-label"], et = {
  key: 0,
  class: "sp-nav-tab-label"
}, tt = ["title", "aria-label"], ot = {
  key: 0,
  class: "sp-nav-tab-label"
}, st = {
  key: 0,
  class: "sp-nav-tab-label"
}, nt = ["title"], at = { class: "sp-viewport sp-view-tools" }, it = { class: "sp-page-card" }, lt = { class: "sp-page-ico" }, ct = ["src"], rt = { key: 1 }, dt = { class: "sp-page-meta" }, ut = ["title"], pt = { class: "sp-page-actions" }, vt = ["disabled", "title"], mt = ["title"], ht = { class: "picker-label" }, ft = { class: "picker-arrow" }, bt = { class: "sp-page-picker-dropdown" }, _t = { class: "dropdown-header" }, yt = ["title"], kt = { class: "dropdown-list" }, gt = ["onClick"], wt = { class: "item-icon" }, Tt = { class: "item-text" }, Ct = {
  key: 0,
  class: "item-check"
}, It = { class: "sp-manual-panel" }, xt = { class: "manual-head" }, $t = ["placeholder"], Lt = ["placeholder"], St = ["disabled"], Pt = { class: "sp-tab-switcher-card" }, Ut = { class: "sp-switcher-view-content" }, Dt = { class: "sp-view-subheader" }, jt = { class: "subheader-title" }, At = ["title"], Et = {
  key: 0,
  class: "tab-status-box muted small"
}, Mt = {
  key: 1,
  class: "tab-status-box muted small"
}, Wt = {
  key: 2,
  class: "tab-group-container"
}, Bt = ["onClick"], Nt = { class: "grp-toggle-arrow" }, Ot = ["src"], Rt = {
  key: 1,
  class: "grp-favicon-fallback"
}, Vt = { class: "grp-domain-title" }, qt = {
  key: 2,
  class: "grp-domain-sub"
}, Kt = { class: "grp-count-badge" }, zt = {
  key: 0,
  class: "tab-group-items"
}, Ft = ["title", "onClick"], Gt = ["src"], Ht = {
  key: 1,
  class: "tab-favicon-fallback"
}, Qt = { class: "tab-title-text" }, Yt = {
  key: 2,
  class: "tab-current-pill"
}, Jt = ["title", "onClick"], Xt = { class: "sp-switcher-view-content todoist-view-body" }, Zt = { class: "sp-view-subheader" }, eo = { class: "subheader-title" }, to = ["title"], oo = { class: "sp-page-picker-dropdown todoist-section-dropdown" }, so = { class: "dropdown-header" }, no = ["title"], ao = { class: "dropdown-list" }, io = ["onClick"], lo = { class: "item-text" }, co = {
  key: 0,
  class: "item-check"
}, ro = { class: "todoist-quick-add-row" }, uo = ["placeholder"], po = ["disabled"], vo = {
  key: 0,
  class: "todoist-tasks-scroll"
}, mo = ["title", "onClick"], ho = { key: 0 }, fo = ["title"], bo = { class: "todoist-task-title" }, _o = {
  key: 0,
  class: "todoist-task-due"
}, yo = {
  key: 1,
  class: "todoist-empty-state"
}, ko = {
  key: 2,
  class: "todoist-empty-state"
}, go = {
  key: 0,
  class: "sp-switcher-view-content sp-ai-view-wrap"
}, le = "lw_sidepanel_active_tab_v1", ke = "lw_sidepanel_todoist_mount_key", wo = /* @__PURE__ */ Ee({
  __name: "SidePanelApp",
  props: {
    inDrawer: { type: Boolean, default: !1 }
  },
  emits: ["close"],
  setup(f, { emit: k }) {
    const g = f, W = k, m = p("tabs"), U = p(!1), ge = Oe(() => import("./SidePanelAiChat-CF5FhNEC.js"));
    function Q(o) {
      o === "ai" && (U.value = !0), m.value = o, typeof chrome < "u" && chrome.storage?.session && chrome.storage.session.set({
        [le]: o
      }).catch(() => {
      });
    }
    const Y = p(!1), w = p([]), K = p(/* @__PURE__ */ new Set());
    function ce(o) {
      return K.value.has(o);
    }
    function we(o) {
      K.value.has(o) ? K.value.delete(o) : K.value.add(o);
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
        const e = new URL(o), n = e.hostname.toLowerCase();
        if (e.protocol.includes("extension"))
          return {
            domain: "tab-project",
            title: "tab-project",
            favIcon: "assets/bilibili.svg"
          };
        if (n === "localhost" || n === "127.0.0.1" || /^192\.168\./.test(n) || /^10\./.test(n) || /^172\.(1[6-9]|2\d|3[01])\./.test(n))
          return { domain: n, title: i("sidepanel.localService", { host: n }) };
        const u = n.split(".");
        let v = n;
        if (u.length >= 3) {
          const S = `${u[u.length - 2]}.${u[u.length - 1]}`;
          Te.has(S) ? v = `${u[u.length - 3]}.${S}` : v = `${u[u.length - 2]}.${u[u.length - 1]}`;
        } else
          v = n;
        let y = "";
        if (v === "bilibili.com") y = "哔哩哔哩 (Bilibili)";
        else if (v === "github.com") y = "GitHub 开发者";
        else if (v === "youtube.com" || v === "youtu.be") y = "YouTube 视界";
        else if (v === "google.com") y = "Google 搜索与云";
        else if (v === "zhihu.com") y = "知乎";
        else if (v === "v2ex.com") y = "V2EX 社区";
        else if (v === "chaoxing.com") y = "学习通 (超星)";
        else if (v.includes("extensions")) y = "浏览器扩展管理";
        else {
          if (t) {
            const S = t.split(/[\-_|_—|•]/);
            if (S.length > 1) {
              const oe = S[S.length - 1].trim();
              oe.length >= 2 && oe.length <= 15 && (y = oe);
            }
          }
          if (!y) {
            const S = v.split(".")[0];
            y = S.charAt(0).toUpperCase() + S.slice(1);
          }
        }
        return { domain: v, title: y };
      } catch {
        return { domain: "other", title: i("sidepanel.otherWeb") };
      }
    }
    const re = be(() => {
      const o = w.value, t = /* @__PURE__ */ new Map();
      for (const e of o) {
        const { domain: n, title: l, favIcon: u } = Ce(e.url || "", e.title || "");
        t.has(n) || t.set(n, {
          domain: n,
          domainTitle: l,
          favIconUrl: u || e.favIconUrl || "",
          tabs: []
        }), t.get(n).tabs.push(e);
      }
      return Array.from(t.values()).sort((e, n) => n.tabs.length - e.tabs.length);
    });
    async function J() {
      if (typeof chrome > "u" || !chrome.tabs?.query) {
        w.value = [
          { id: 1, title: "哔哩哔哩 (゜-゜)つロ 干杯~-bilibili", url: "https://www.bilibili.com", favIconUrl: "https://www.bilibili.com/favicon.ico", active: !1 },
          { id: 2, title: "Rewrite-番剧-全集-高清独家在线观看-bilibili", url: "https://www.bilibili.com/bangumi/play/ep...", favIconUrl: "https://www.bilibili.com/favicon.ico", active: !0 }
        ];
        return;
      }
      Y.value = !0;
      try {
        const o = await chrome.tabs.query({ currentWindow: !0 });
        w.value = o || [];
      } catch {
        w.value = [];
      } finally {
        Y.value = !1;
      }
    }
    function Ie(o) {
      typeof chrome < "u" && chrome.tabs?.update && o?.id && (Promise.resolve(chrome.tabs.update(o.id, { active: !0 })).catch(() => {
      }), o.windowId && chrome.windows?.update && Promise.resolve(chrome.windows.update(o.windowId, { focused: !0 })).catch(() => {
      }));
    }
    function xe(o) {
      typeof chrome < "u" && chrome.tabs?.remove && o ? Promise.resolve(chrome.tabs.remove(o)).then(() => {
        w.value = w.value.filter((t) => t.id !== o);
      }).catch(() => {
      }) : w.value = w.value.filter((t) => t.id !== o);
    }
    const de = p([]), B = p("inbox:"), b = p(null), N = p(!1), O = p(""), X = p(!1);
    async function $e() {
      X.value = !0;
      try {
        const o = localStorage.getItem(ke) || "inbox:";
        B.value = o;
        const [t, e] = await Promise.all([
          A.loadWorkspaceData("inbox").catch(() => null),
          A.loadWorkspaceData("today").catch(() => null)
        ]), n = [];
        if (t?.columns)
          for (const l of t.columns)
            n.push({
              key: `inbox:${l.sectionId || ""}`,
              view: "inbox",
              sectionId: l.sectionId,
              label: `📥 收件箱 · ${l.title}`
            });
        if (e?.columns)
          for (const l of e.columns)
            n.push({
              key: `today:${l.sectionId}`,
              view: "today",
              sectionId: l.sectionId,
              label: `📅 ${l.title}`
            });
        if (t?.projects)
          for (const l of t.projects)
            n.push({
              key: `projects:${l.id}:`,
              view: "projects",
              projectId: String(l.id),
              sectionId: "",
              label: `📁 ${l.name} · 默认板块`
            });
        de.value = n, await ue(o);
      } catch (o) {
        console.warn("[SidePanel] Load Todoist mount data failed:", o);
      } finally {
        X.value = !1;
      }
    }
    async function ue(o) {
      B.value = o;
      try {
        localStorage.setItem(ke, o);
      } catch {
      }
      const [t, e, n] = o.split(":");
      let l = null;
      if (t === "inbox") {
        l = await A.loadWorkspaceData("inbox").catch(() => null);
        const u = e || "";
        b.value = l?.columns?.find((v) => (v.sectionId || "") === u) || l?.columns?.[0] || null;
      } else if (t === "today") {
        l = await A.loadWorkspaceData("today").catch(() => null);
        const u = e || "today";
        b.value = l?.columns?.find((v) => v.sectionId === u) || l?.columns?.[0] || null;
      } else if (t === "projects") {
        const u = e, v = n || "";
        l = await A.loadWorkspaceData("projects", u).catch(() => null), b.value = l?.columns?.find((y) => (y.sectionId || "") === v) || l?.columns?.[0] || null;
      }
    }
    function Le(o) {
      N.value = !1, ue(o.key), h(`已挂载 Todoist 板块「${o.label}」`);
    }
    async function Se(o) {
      const t = !o.completed;
      o.completed = t;
      try {
        await A.toggleTaskCompletion(o.id, t), h(t ? `✓ 已完成「${o.content}」` : `已恢复「${o.content}」`), t && b.value && setTimeout(() => {
          b.value && (b.value.tasks = b.value.tasks.filter((e) => e.id !== o.id));
        }, 400);
      } catch (e) {
        o.completed = !t, h(e?.message || "操作失败", !0);
      }
    }
    async function pe() {
      const o = O.value.trim();
      if (!o) return;
      O.value = "", h("正在创建任务…");
      const [t, e, n] = B.value.split(":"), l = { content: o };
      t === "today" ? l.due_string = "today" : t === "projects" ? (l.project_id = e, n && (l.section_id = n)) : t === "inbox" && e && (l.section_id = e);
      try {
        const u = await A.createTask(l);
        h(`✓ 任务「${o}」创建成功！`), b.value && u && b.value.tasks.unshift({
          id: String(u.id),
          content: u.content,
          completed: !1,
          priority: u.priority || 1,
          dueDate: u.due?.date || "",
          dueText: u.due?.string || ""
        });
      } catch (u) {
        h(u?.message || "创建失败，请检查网络或 Token", !0);
      }
    }
    const R = p(["1"]), ve = p({ 1: "书签栏" }), _ = p("1");
    function T(o) {
      return ve.value[o] || (o === "1" ? "书签栏" : o);
    }
    const D = p(!1), z = p(""), me = p(!1);
    let Z = 0;
    function h(o, t = !1) {
      z.value = o, me.value = t, clearTimeout(Z), Z = window.setTimeout(() => {
        z.value = "";
      }, 3200);
    }
    const I = p(null), he = p(!1), E = p(!1), M = p(!1), F = p(""), G = p(""), H = p(null), Pe = be(() => ze(I.value));
    async function fe() {
      try {
        I.value = await Fe();
        const o = I.value?.favIconUrl || "";
        he.value = /^https?:|^data:/i.test(o);
      } catch {
      }
    }
    function Ue(o) {
      _.value = o, D.value = !1;
      try {
        localStorage.setItem("lw_target_bookmark_page", o);
      } catch {
      }
      h(`已选择目标分区「${T(o)}」`);
    }
    async function De() {
      if (!_e(I.value)) {
        E.value = !E.value, E.value && (await Ne(), H.value?.focus());
        return;
      }
      M.value = !0, h("正在保存…");
      try {
        const o = await ye(I.value, _.value), t = T(_.value);
        h(
          o.ok ? o.existed ? `该网页已在「${t}」中 ✓` : `已成功保存到「${t}」 ✓` : o.error || "保存失败",
          !o.ok
        );
      } catch (o) {
        h(o?.message || "保存失败", !0);
      } finally {
        M.value = !1;
      }
    }
    async function ee() {
      const o = F.value.trim();
      if (!o) {
        h("请输入网址", !0), H.value?.focus();
        return;
      }
      const t = /^https?:\/\//i.test(o) ? o : `https://${o}`;
      let e;
      try {
        const n = new URL(t);
        if (!/^https?:$/.test(n.protocol) || !n.hostname) throw new Error("协议不受支持");
        e = n.href;
      } catch {
        h("网址格式不正确", !0), H.value?.focus();
        return;
      }
      M.value = !0, h("正在添加…");
      try {
        const n = await ye({
          url: e,
          title: G.value.trim() || new URL(e).hostname
        }, _.value), l = T(_.value);
        h(
          n.ok ? n.existed ? `该网址已在「${l}」中 ✓` : `已成功添加到「${l}」 ✓` : n.error || "添加失败",
          !n.ok
        ), n.ok && (F.value = "", G.value = "", E.value = !1);
      } catch (n) {
        h(n?.message || "添加失败", !0);
      } finally {
        M.value = !1;
      }
    }
    function je() {
      if (g.inDrawer) {
        W("close");
        return;
      }
      chrome.tabs.create({ url: chrome.runtime.getURL("newtab.html"), active: !0 });
    }
    function Ae() {
      try {
        const o = ie(localStorage.getItem("theme"));
        document.documentElement.dataset.theme = o, typeof chrome < "u" && chrome?.storage?.local && Promise.resolve(chrome.storage.local.get("theme")).then((t) => {
          t?.theme && (document.documentElement.dataset.theme = ie(t.theme));
        }).catch(() => {
        });
      } catch {
      }
    }
    let te = null;
    function P() {
      clearTimeout(te), te = setTimeout(() => {
        fe(), J();
      }, 120);
    }
    const L = () => {
      Ge().then(({ pages: o, labels: t }) => {
        o && o.length && (R.value = o), ve.value = t || {};
        const e = localStorage.getItem("lw_target_bookmark_page");
        e && R.value.includes(e) ? _.value = e : R.value.includes(_.value) || (_.value = R.value[0] || "1");
      });
    };
    return Me(() => {
      Ae(), fe(), typeof chrome < "u" && chrome.storage?.session && chrome.storage.session.get(le).then((o) => {
        const t = o?.[le];
        (t === "ai" || t === "todoist" || t === "tabs") && (t === "ai" && (U.value = !0), m.value = t);
      }).catch(() => {
      }), requestAnimationFrame(() => {
        setTimeout(() => {
          J(), $e(), L();
        }, 100);
      }), typeof chrome < "u" && chrome?.tabs && (chrome.tabs.onActivated?.addListener(P), chrome.tabs.onUpdated?.addListener(P), chrome.tabs.onCreated?.addListener(P), chrome.tabs.onRemoved?.addListener(P)), typeof chrome < "u" && chrome?.bookmarks && (chrome.bookmarks.onCreated?.addListener(L), chrome.bookmarks.onRemoved?.addListener(L), chrome.bookmarks.onChanged?.addListener(L), chrome.bookmarks.onMoved?.addListener(L)), typeof chrome < "u" && chrome?.storage?.onChanged && chrome.storage.onChanged.addListener((o, t) => {
        t === "local" && o?.theme?.newValue && (document.documentElement.dataset.theme = ie(o.theme.newValue));
      });
    }), We(() => {
      clearTimeout(Z), clearTimeout(te), typeof chrome < "u" && chrome?.bookmarks && (chrome.bookmarks.onCreated?.removeListener(L), chrome.bookmarks.onRemoved?.removeListener(L), chrome.bookmarks.onChanged?.removeListener(L), chrome.bookmarks.onMoved?.removeListener(L)), typeof chrome < "u" && chrome?.tabs && (chrome.tabs.onActivated?.removeListener(P), chrome.tabs.onUpdated?.removeListener(P), chrome.tabs.onCreated?.removeListener(P), chrome.tabs.onRemoved?.removeListener(P));
    }), (o, t) => (c(), r("div", He, [
      s("header", Qe, [
        s("div", Ye, [
          t[16] || (t[16] = s("span", { class: "sp-nav-title-icon" }, "⚡", -1)),
          s("span", Je, d(a(i)("sidepanel.title")), 1)
        ]),
        s("div", Xe, [
          s("button", {
            type: "button",
            class: x(["sp-nav-icon-btn sp-nav-tab-btn", { active: m.value === "tabs" }]),
            title: a(i)("sidepanel.tabOpen", { count: w.value.length }),
            "aria-label": a(i)("sidepanel.tabOpen", { count: w.value.length }),
            onClick: t[0] || (t[0] = (e) => Q("tabs"))
          }, [
            t[17] || (t[17] = s("span", null, "📑", -1)),
            m.value === "tabs" ? (c(), r("span", et, "网页")) : C("", !0)
          ], 10, Ze),
          s("button", {
            type: "button",
            class: x(["sp-nav-icon-btn sp-nav-tab-btn", { active: m.value === "todoist" }]),
            title: a(i)("sidepanel.todoistOpen"),
            "aria-label": a(i)("sidepanel.todoistOpen"),
            onClick: t[1] || (t[1] = (e) => Q("todoist"))
          }, [
            t[18] || (t[18] = s("span", null, "📋", -1)),
            m.value === "todoist" ? (c(), r("span", ot, "清单")) : C("", !0)
          ], 10, tt),
          s("button", {
            type: "button",
            class: x(["sp-nav-icon-btn sp-nav-tab-btn", { active: m.value === "ai" }]),
            title: "AI 助手",
            "aria-label": "AI 助手",
            onClick: t[2] || (t[2] = (e) => Q("ai"))
          }, [
            t[19] || (t[19] = s("span", null, "✨", -1)),
            m.value === "ai" ? (c(), r("span", st, "AI")) : C("", !0)
          ], 2),
          s("button", {
            type: "button",
            class: "sp-nav-icon-btn",
            title: g.inDrawer ? a(i)("sidepanel.closeDrawerTip") : a(i)("sidepanel.openDashboardTip"),
            onClick: je
          }, d(g.inDrawer ? "✕" : "⌂"), 9, nt)
        ])
      ]),
      s("main", at, [
        s("div", it, [
          s("div", lt, [
            he.value && I.value?.favIconUrl ? (c(), r("img", {
              key: 0,
              src: I.value.favIconUrl,
              alt: ""
            }, null, 8, ct)) : (c(), r("span", rt, "🌐"))
          ]),
          s("div", dt, [
            s("small", null, d(a(i)("sidepanel.activeTab")), 1),
            s("strong", {
              title: I.value?.title
            }, d(I.value?.title || a(i)("sidepanel.readingPage")), 9, ut),
            s("span", null, d(Pe.value || a(i)("sidepanel.internalPage")), 1)
          ]),
          s("div", pt, [
            s("button", {
              class: "sp-collect-btn",
              type: "button",
              disabled: M.value,
              title: a(_e)(I.value) ? a(i)("sidepanel.collectTipWeb", { page: _.value }) : a(i)("sidepanel.collectTipManual", { page: _.value }),
              onClick: De
            }, d(a(i)("sidepanel.collectBtn")), 9, vt),
            s("button", {
              class: x(["sp-target-picker-btn", { active: D.value }]),
              type: "button",
              title: a(i)("sidepanel.switchTargetPartitionTip", { page: T(_.value) }),
              onClick: t[3] || (t[3] = (e) => D.value = !D.value)
            }, [
              s("span", ht, d(T(_.value)), 1),
              s("span", ft, d(D.value ? "▲" : "▼"), 1)
            ], 10, mt)
          ])
        ]),
        $(s("div", bt, [
          s("div", _t, [
            s("span", null, d(a(i)("sidepanel.switchTargetPartition")), 1),
            s("button", {
              type: "button",
              title: a(i)("common.close"),
              onClick: t[4] || (t[4] = (e) => D.value = !1)
            }, "✕", 8, yt)
          ]),
          s("div", kt, [
            (c(!0), r(V, null, q(R.value, (e) => (c(), r("button", {
              key: e,
              type: "button",
              class: x(["dropdown-item", { selected: e === _.value }]),
              onClick: (n) => Ue(e)
            }, [
              s("span", wt, d(e === "1" ? "⭐" : T(e).includes("游戏") ? "🎮" : T(e).includes("办公") ? "💼" : T(e).includes("实验") ? "🧪" : T(e).includes("就业") ? "🎯" : T(e).includes("工具") ? "🛠️" : "📁"), 1),
              s("span", Tt, d(T(e)), 1),
              e === _.value ? (c(), r("span", Ct, "✓")) : C("", !0)
            ], 10, gt))), 128))
          ])
        ], 512), [
          [j, D.value]
        ]),
        $(s("div", It, [
          s("div", xt, [
            s("span", null, d(a(i)("sidepanel.manualInputTitle")), 1),
            s("button", {
              type: "button",
              onClick: t[5] || (t[5] = (e) => E.value = !1)
            }, "✕")
          ]),
          $(s("input", {
            ref_key: "manualUrlInput",
            ref: H,
            "onUpdate:modelValue": t[6] || (t[6] = (e) => F.value = e),
            type: "text",
            placeholder: a(i)("sidepanel.manualUrlPlaceholder"),
            onKeydown: t[7] || (t[7] = (e) => a(ae)(e, ee))
          }, null, 40, $t), [
            [se, F.value]
          ]),
          $(s("input", {
            "onUpdate:modelValue": t[8] || (t[8] = (e) => G.value = e),
            type: "text",
            placeholder: a(i)("sidepanel.manualTitlePlaceholder"),
            onKeydown: t[9] || (t[9] = (e) => a(ae)(e, ee))
          }, null, 40, Lt), [
            [se, G.value]
          ]),
          s("button", {
            class: "manual-submit-btn",
            type: "button",
            disabled: M.value,
            onClick: ee
          }, d(a(i)("sidepanel.manualConfirmBtn")), 9, St)
        ], 512), [
          [j, E.value]
        ]),
        s("div", Pt, [
          $(s("div", Ut, [
            s("div", Dt, [
              s("span", jt, d(a(i)("sidepanel.aggregation", { count: re.value.length })), 1),
              s("button", {
                type: "button",
                class: "sp-tab-refresh-btn",
                title: a(i)("sidepanel.refreshTabsTip"),
                onClick: ne(J, ["stop"])
              }, d(a(i)("sidepanel.refreshTabs")), 9, At)
            ]),
            Y.value ? (c(), r("div", Et, [
              s("span", null, d(a(i)("sidepanel.loadingTabs")), 1)
            ])) : w.value.length === 0 ? (c(), r("div", Mt, [
              s("span", null, d(a(i)("sidepanel.noTabs")), 1)
            ])) : (c(), r("div", Wt, [
              (c(!0), r(V, null, q(re.value, (e) => (c(), r("div", {
                key: e.domain,
                class: "tab-group-block"
              }, [
                s("div", {
                  class: "tab-group-header",
                  onClick: (n) => we(e.domain)
                }, [
                  s("span", Nt, d(ce(e.domain) ? "▶" : "▼"), 1),
                  e.favIconUrl && !e.favIconUrl.startsWith("chrome://") ? (c(), r("img", {
                    key: 0,
                    src: e.favIconUrl,
                    class: "grp-favicon",
                    alt: "",
                    loading: "lazy",
                    onError: t[10] || (t[10] = (n) => n.target.style.display = "none")
                  }, null, 40, Ot)) : (c(), r("span", Rt, "🌐")),
                  s("strong", Vt, d(e.domainTitle), 1),
                  e.domain !== "tab-project" && e.domain !== e.domainTitle && !e.domainTitle.includes(e.domain) ? (c(), r("small", qt, " (" + d(e.domain) + ") ", 1)) : C("", !0),
                  s("span", Kt, d(e.tabs.length), 1)
                ], 8, Bt),
                ce(e.domain) ? C("", !0) : (c(), r("div", zt, [
                  (c(!0), r(V, null, q(e.tabs, (n) => (c(), r("div", {
                    key: n.id,
                    class: x(["tab-tree-row", { "is-active-tab": n.active }]),
                    title: `${n.title}
${n.url}`,
                    onClick: (l) => Ie(n)
                  }, [
                    n.favIconUrl && !n.favIconUrl.startsWith("chrome://") ? (c(), r("img", {
                      key: 0,
                      src: n.favIconUrl,
                      class: "tab-favicon",
                      alt: "",
                      loading: "lazy",
                      onError: t[11] || (t[11] = (l) => l.target.style.display = "none")
                    }, null, 40, Gt)) : (c(), r("span", Ht, "🌐")),
                    s("span", Qt, d(n.title || a(i)("sidepanel.unnamedPage")), 1),
                    n.active ? (c(), r("span", Yt, d(a(i)("sidepanel.currentTabPill")), 1)) : C("", !0),
                    s("button", {
                      type: "button",
                      class: "tab-close-btn",
                      title: a(i)("sidepanel.closeTabTip"),
                      onClick: ne((l) => xe(n.id), ["stop"])
                    }, " ✕ ", 8, Jt)
                  ], 10, Ft))), 128))
                ]))
              ]))), 128))
            ]))
          ], 512), [
            [j, m.value === "tabs"]
          ]),
          $(s("div", Xt, [
            s("div", Zt, [
              s("span", eo, d(b.value ? b.value.title : a(i)("common.loading")), 1),
              s("button", {
                type: "button",
                class: "todoist-switch-btn",
                title: a(i)("sidepanel.todoistSwitchTip"),
                onClick: t[12] || (t[12] = ne((e) => N.value = !N.value, ["stop"]))
              }, d(a(i)("sidepanel.todoistSwitchBtn")), 9, to)
            ]),
            $(s("div", oo, [
              s("div", so, [
                s("span", null, d(a(i)("sidepanel.todoistSectionHeader")), 1),
                s("button", {
                  type: "button",
                  title: a(i)("common.close"),
                  onClick: t[13] || (t[13] = (e) => N.value = !1)
                }, "✕", 8, no)
              ]),
              s("div", ao, [
                (c(!0), r(V, null, q(de.value, (e) => (c(), r("button", {
                  key: e.key,
                  type: "button",
                  class: x(["dropdown-item", { selected: e.key === B.value }]),
                  onClick: (n) => Le(e)
                }, [
                  s("span", lo, d(e.label), 1),
                  e.key === B.value ? (c(), r("span", co, "✓")) : C("", !0)
                ], 10, io))), 128))
              ])
            ], 512), [
              [j, N.value]
            ]),
            s("div", ro, [
              $(s("input", {
                "onUpdate:modelValue": t[14] || (t[14] = (e) => O.value = e),
                type: "text",
                placeholder: a(i)("sidepanel.todoistQuickInput"),
                class: "todoist-quick-input",
                onKeydown: t[15] || (t[15] = (e) => a(ae)(e, pe))
              }, null, 40, uo), [
                [se, O.value]
              ]),
              s("button", {
                type: "button",
                class: "todoist-quick-submit",
                disabled: !O.value.trim(),
                onClick: pe
              }, d(a(i)("sidepanel.todoistAddBtn")), 9, po)
            ]),
            b.value && b.value.tasks.length ? (c(), r("div", vo, [
              (c(!0), r(V, null, q(b.value.tasks, (e) => (c(), r("div", {
                key: e.id,
                class: x(["todoist-task-item", { completed: e.completed }])
              }, [
                s("button", {
                  type: "button",
                  class: x(["todoist-checkbox", { checked: e.completed }]),
                  title: e.completed ? a(i)("sidepanel.todoistCheckDone") : a(i)("sidepanel.todoistCheckTip"),
                  onClick: (n) => Se(e)
                }, [
                  e.completed ? (c(), r("span", ho, "✓")) : C("", !0)
                ], 10, mo),
                s("div", {
                  class: "todoist-task-content",
                  title: e.content
                }, [
                  s("span", bo, d(e.content), 1),
                  e.dueText ? (c(), r("span", _o, "📅 " + d(e.dueText), 1)) : C("", !0)
                ], 8, fo)
              ], 2))), 128))
            ])) : X.value ? (c(), r("div", yo, d(a(i)("sidepanel.todoistLoading")), 1)) : (c(), r("div", ko, d(a(i)("sidepanel.todoistEmpty")), 1))
          ], 512), [
            [j, m.value === "todoist"]
          ]),
          U.value ? $((c(), r("div", go, [
            Be(a(ge), {
              active: m.value === "ai",
              onNotify: h
            }, null, 8, ["active"])
          ], 512)), [
            [j, m.value === "ai"]
          ]) : C("", !0)
        ])
      ]),
      $(s("div", {
        class: x(["sp-toast", { bad: me.value }])
      }, d(z.value), 3), [
        [j, z.value]
      ])
    ]));
  }
}), Po = /* @__PURE__ */ Re(wo, [["__scopeId", "data-v-ccc54246"]]);
export {
  Po as S,
  Fe as g
};
