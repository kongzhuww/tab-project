import { d as Ae, b as Me, o as We, e as c, f as r, i as s, t as d, u as a, h as x, l as C, p as $, I as j, F as V, k as q, v as se, m as ne, j as Be, s as p, x as be, n as Ne } from "./vendor-vue-DOKIb4WN.js";
import { d as Oe, i as Re } from "./resilient-async-component-lAGVU5F8.js";
import { t as i, o as ae, _ as Ve } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { t as E } from "./todoist.service-Fa3TJ5CW.js";
import { s as qe } from "./runtime-protocol-C_r09aKr.js";
import { s as Ke, l as ze } from "./save-bookmark-DZJZHqIS.js";
import { n as ie } from "./system-theme-B-k5DBhe.js";
function _e(f) {
  return !!f?.id && /^https?:\/\//i.test(f.url || "");
}
function Fe(f) {
  try {
    const k = f?.url || "";
    if (!k) return "";
    const g = new URL(k);
    return g.protocol.includes("extension") ? "tab-project" : g.hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}
async function Ge() {
  for (const f of [{ active: !0, lastFocusedWindow: !0 }, { active: !0, currentWindow: !0 }])
    try {
      const k = await chrome.tabs.query(f);
      if (k?.[0]?.url) return k[0];
    } catch {
    }
  return null;
}
async function He() {
  try {
    const { rootId: f, rootTitle: k, sections: g } = await ze(), W = [], m = {};
    for (const U of g)
      W.push(U.id), m[U.id] = U.title;
    return W.push(f), m[f] = k, { pages: W, labels: m };
  } catch {
  }
  return { pages: ["1"], labels: { 1: "书签栏" } };
}
async function ye(f, k = "") {
  try {
    const g = await qe({ type: "bookmarkCurrentPage", tab: f, targetPage: k });
    if (g?.ok) return { ok: !0, existed: g.existed, error: g.error };
  } catch {
  }
  return Ke({ url: f.url || "", title: f.title, targetSection: k });
}
const Qe = { class: "sp-app-root" }, Ye = { class: "sp-global-nav" }, Xe = { class: "sp-nav-title" }, Je = { class: "sp-nav-title-text" }, Ze = { class: "sp-nav-actions" }, et = ["title", "aria-label"], tt = {
  key: 0,
  class: "sp-nav-tab-label"
}, ot = ["title", "aria-label"], st = {
  key: 0,
  class: "sp-nav-tab-label"
}, nt = {
  key: 0,
  class: "sp-nav-tab-label"
}, at = ["title"], it = { class: "sp-viewport sp-view-tools" }, lt = { class: "sp-page-card" }, ct = { class: "sp-page-ico" }, rt = ["src"], dt = { key: 1 }, ut = { class: "sp-page-meta" }, pt = ["title"], vt = { class: "sp-page-actions" }, mt = ["disabled", "title"], ht = ["title"], ft = { class: "picker-label" }, bt = { class: "picker-arrow" }, _t = { class: "sp-page-picker-dropdown" }, yt = { class: "dropdown-header" }, kt = ["title"], gt = { class: "dropdown-list" }, wt = ["onClick"], Tt = { class: "item-icon" }, Ct = { class: "item-text" }, It = {
  key: 0,
  class: "item-check"
}, xt = { class: "sp-manual-panel" }, $t = { class: "manual-head" }, Lt = ["placeholder"], St = ["placeholder"], Pt = ["disabled"], Ut = { class: "sp-tab-switcher-card" }, Dt = { class: "sp-switcher-view-content" }, jt = { class: "sp-view-subheader" }, Et = { class: "subheader-title" }, At = ["title"], Mt = {
  key: 0,
  class: "tab-status-box muted small"
}, Wt = {
  key: 1,
  class: "tab-status-box muted small"
}, Bt = {
  key: 2,
  class: "tab-group-container"
}, Nt = ["onClick"], Ot = { class: "grp-toggle-arrow" }, Rt = ["src"], Vt = {
  key: 1,
  class: "grp-favicon-fallback"
}, qt = { class: "grp-domain-title" }, Kt = {
  key: 2,
  class: "grp-domain-sub"
}, zt = { class: "grp-count-badge" }, Ft = {
  key: 0,
  class: "tab-group-items"
}, Gt = ["title", "onClick"], Ht = ["src"], Qt = {
  key: 1,
  class: "tab-favicon-fallback"
}, Yt = { class: "tab-title-text" }, Xt = {
  key: 2,
  class: "tab-current-pill"
}, Jt = ["title", "onClick"], Zt = { class: "sp-switcher-view-content todoist-view-body" }, eo = { class: "sp-view-subheader" }, to = { class: "subheader-title" }, oo = ["title"], so = { class: "sp-page-picker-dropdown todoist-section-dropdown" }, no = { class: "dropdown-header" }, ao = ["title"], io = { class: "dropdown-list" }, lo = ["onClick"], co = { class: "item-text" }, ro = {
  key: 0,
  class: "item-check"
}, uo = { class: "todoist-quick-add-row" }, po = ["placeholder"], vo = ["disabled"], mo = {
  key: 0,
  class: "todoist-tasks-scroll"
}, ho = ["title", "onClick"], fo = { key: 0 }, bo = ["title"], _o = { class: "todoist-task-title" }, yo = {
  key: 0,
  class: "todoist-task-due"
}, ko = {
  key: 1,
  class: "todoist-empty-state"
}, go = {
  key: 2,
  class: "todoist-empty-state"
}, wo = {
  key: 0,
  class: "sp-switcher-view-content sp-ai-view-wrap"
}, le = "lw_sidepanel_active_tab_v1", ke = "lw_sidepanel_todoist_mount_key", To = /* @__PURE__ */ Ae({
  __name: "SidePanelApp",
  props: {
    inDrawer: { type: Boolean, default: !1 }
  },
  emits: ["close"],
  setup(f, { emit: k }) {
    const g = f, W = k, m = p("tabs"), U = p(!1), ge = Oe(() => import("./SidePanelAiChat-jOzkFU2P.js"));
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
    async function X() {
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
    const de = p([]), B = p("inbox:"), b = p(null), N = p(!1), O = p(""), J = p(!1);
    async function $e() {
      J.value = !0;
      try {
        const o = localStorage.getItem(ke) || "inbox:";
        B.value = o;
        const [t, e] = await Promise.all([
          E.loadWorkspaceData("inbox").catch(() => null),
          E.loadWorkspaceData("today").catch(() => null)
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
        J.value = !1;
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
        l = await E.loadWorkspaceData("inbox").catch(() => null);
        const u = e || "";
        b.value = l?.columns?.find((v) => (v.sectionId || "") === u) || l?.columns?.[0] || null;
      } else if (t === "today") {
        l = await E.loadWorkspaceData("today").catch(() => null);
        const u = e || "today";
        b.value = l?.columns?.find((v) => v.sectionId === u) || l?.columns?.[0] || null;
      } else if (t === "projects") {
        const u = e, v = n || "";
        l = await E.loadWorkspaceData("projects", u).catch(() => null), b.value = l?.columns?.find((y) => (y.sectionId || "") === v) || l?.columns?.[0] || null;
      }
    }
    function Le(o) {
      N.value = !1, ue(o.key), h(`已挂载 Todoist 板块「${o.label}」`);
    }
    async function Se(o) {
      const t = !o.completed;
      o.completed = t;
      try {
        await E.toggleTaskCompletion(o.id, t), h(t ? `✓ 已完成「${o.content}」` : `已恢复「${o.content}」`), t && b.value && setTimeout(() => {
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
        const u = await E.createTask(l);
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
    const I = p(null), he = p(!1), A = p(!1), M = p(!1), F = p(""), G = p(""), H = p(null), Pe = be(() => Fe(I.value));
    async function fe() {
      try {
        I.value = await Ge();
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
        A.value = !A.value, A.value && (await Ne(), H.value?.focus());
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
        ), n.ok && (F.value = "", G.value = "", A.value = !1);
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
    function Ee() {
      try {
        Re();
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
        fe(), X();
      }, 120);
    }
    const L = () => {
      He().then(({ pages: o, labels: t }) => {
        o && o.length && (R.value = o), ve.value = t || {};
        const e = localStorage.getItem("lw_target_bookmark_page");
        e && R.value.includes(e) ? _.value = e : R.value.includes(_.value) || (_.value = R.value[0] || "1");
      });
    };
    return Me(() => {
      Ee(), fe(), typeof chrome < "u" && chrome.storage?.session && chrome.storage.session.get(le).then((o) => {
        const t = o?.[le];
        (t === "ai" || t === "todoist" || t === "tabs") && (t === "ai" && (U.value = !0), m.value = t);
      }).catch(() => {
      }), requestAnimationFrame(() => {
        setTimeout(() => {
          X(), $e(), L();
        }, 100);
      }), typeof chrome < "u" && chrome?.tabs && (chrome.tabs.onActivated?.addListener(P), chrome.tabs.onUpdated?.addListener(P), chrome.tabs.onCreated?.addListener(P), chrome.tabs.onRemoved?.addListener(P)), typeof chrome < "u" && chrome?.bookmarks && (chrome.bookmarks.onCreated?.addListener(L), chrome.bookmarks.onRemoved?.addListener(L), chrome.bookmarks.onChanged?.addListener(L), chrome.bookmarks.onMoved?.addListener(L)), typeof chrome < "u" && chrome?.storage?.onChanged && chrome.storage.onChanged.addListener((o, t) => {
        t === "local" && o?.theme?.newValue && (document.documentElement.dataset.theme = ie(o.theme.newValue));
      });
    }), We(() => {
      clearTimeout(Z), clearTimeout(te), typeof chrome < "u" && chrome?.bookmarks && (chrome.bookmarks.onCreated?.removeListener(L), chrome.bookmarks.onRemoved?.removeListener(L), chrome.bookmarks.onChanged?.removeListener(L), chrome.bookmarks.onMoved?.removeListener(L)), typeof chrome < "u" && chrome?.tabs && (chrome.tabs.onActivated?.removeListener(P), chrome.tabs.onUpdated?.removeListener(P), chrome.tabs.onCreated?.removeListener(P), chrome.tabs.onRemoved?.removeListener(P));
    }), (o, t) => (c(), r("div", Qe, [
      s("header", Ye, [
        s("div", Xe, [
          t[16] || (t[16] = s("span", { class: "sp-nav-title-icon" }, "⚡", -1)),
          s("span", Je, d(a(i)("sidepanel.title")), 1)
        ]),
        s("div", Ze, [
          s("button", {
            type: "button",
            class: x(["sp-nav-icon-btn sp-nav-tab-btn", { active: m.value === "tabs" }]),
            title: a(i)("sidepanel.tabOpen", { count: w.value.length }),
            "aria-label": a(i)("sidepanel.tabOpen", { count: w.value.length }),
            onClick: t[0] || (t[0] = (e) => Q("tabs"))
          }, [
            t[17] || (t[17] = s("span", null, "📑", -1)),
            m.value === "tabs" ? (c(), r("span", tt, "网页")) : C("", !0)
          ], 10, et),
          s("button", {
            type: "button",
            class: x(["sp-nav-icon-btn sp-nav-tab-btn", { active: m.value === "todoist" }]),
            title: a(i)("sidepanel.todoistOpen"),
            "aria-label": a(i)("sidepanel.todoistOpen"),
            onClick: t[1] || (t[1] = (e) => Q("todoist"))
          }, [
            t[18] || (t[18] = s("span", null, "📋", -1)),
            m.value === "todoist" ? (c(), r("span", st, "清单")) : C("", !0)
          ], 10, ot),
          s("button", {
            type: "button",
            class: x(["sp-nav-icon-btn sp-nav-tab-btn", { active: m.value === "ai" }]),
            title: "AI 助手",
            "aria-label": "AI 助手",
            onClick: t[2] || (t[2] = (e) => Q("ai"))
          }, [
            t[19] || (t[19] = s("span", null, "✨", -1)),
            m.value === "ai" ? (c(), r("span", nt, "AI")) : C("", !0)
          ], 2),
          s("button", {
            type: "button",
            class: "sp-nav-icon-btn",
            title: g.inDrawer ? a(i)("sidepanel.closeDrawerTip") : a(i)("sidepanel.openDashboardTip"),
            onClick: je
          }, d(g.inDrawer ? "✕" : "⌂"), 9, at)
        ])
      ]),
      s("main", it, [
        s("div", lt, [
          s("div", ct, [
            he.value && I.value?.favIconUrl ? (c(), r("img", {
              key: 0,
              src: I.value.favIconUrl,
              alt: ""
            }, null, 8, rt)) : (c(), r("span", dt, "🌐"))
          ]),
          s("div", ut, [
            s("small", null, d(a(i)("sidepanel.activeTab")), 1),
            s("strong", {
              title: I.value?.title
            }, d(I.value?.title || a(i)("sidepanel.readingPage")), 9, pt),
            s("span", null, d(Pe.value || a(i)("sidepanel.internalPage")), 1)
          ]),
          s("div", vt, [
            s("button", {
              class: "sp-collect-btn",
              type: "button",
              disabled: M.value,
              title: a(_e)(I.value) ? a(i)("sidepanel.collectTipWeb", { page: _.value }) : a(i)("sidepanel.collectTipManual", { page: _.value }),
              onClick: De
            }, d(a(i)("sidepanel.collectBtn")), 9, mt),
            s("button", {
              class: x(["sp-target-picker-btn", { active: D.value }]),
              type: "button",
              title: a(i)("sidepanel.switchTargetPartitionTip", { page: T(_.value) }),
              onClick: t[3] || (t[3] = (e) => D.value = !D.value)
            }, [
              s("span", ft, d(T(_.value)), 1),
              s("span", bt, d(D.value ? "▲" : "▼"), 1)
            ], 10, ht)
          ])
        ]),
        $(s("div", _t, [
          s("div", yt, [
            s("span", null, d(a(i)("sidepanel.switchTargetPartition")), 1),
            s("button", {
              type: "button",
              title: a(i)("common.close"),
              onClick: t[4] || (t[4] = (e) => D.value = !1)
            }, "✕", 8, kt)
          ]),
          s("div", gt, [
            (c(!0), r(V, null, q(R.value, (e) => (c(), r("button", {
              key: e,
              type: "button",
              class: x(["dropdown-item", { selected: e === _.value }]),
              onClick: (n) => Ue(e)
            }, [
              s("span", Tt, d(e === "1" ? "⭐" : T(e).includes("游戏") ? "🎮" : T(e).includes("办公") ? "💼" : T(e).includes("实验") ? "🧪" : T(e).includes("就业") ? "🎯" : T(e).includes("工具") ? "🛠️" : "📁"), 1),
              s("span", Ct, d(T(e)), 1),
              e === _.value ? (c(), r("span", It, "✓")) : C("", !0)
            ], 10, wt))), 128))
          ])
        ], 512), [
          [j, D.value]
        ]),
        $(s("div", xt, [
          s("div", $t, [
            s("span", null, d(a(i)("sidepanel.manualInputTitle")), 1),
            s("button", {
              type: "button",
              onClick: t[5] || (t[5] = (e) => A.value = !1)
            }, "✕")
          ]),
          $(s("input", {
            ref_key: "manualUrlInput",
            ref: H,
            "onUpdate:modelValue": t[6] || (t[6] = (e) => F.value = e),
            type: "text",
            placeholder: a(i)("sidepanel.manualUrlPlaceholder"),
            onKeydown: t[7] || (t[7] = (e) => a(ae)(e, ee))
          }, null, 40, Lt), [
            [se, F.value]
          ]),
          $(s("input", {
            "onUpdate:modelValue": t[8] || (t[8] = (e) => G.value = e),
            type: "text",
            placeholder: a(i)("sidepanel.manualTitlePlaceholder"),
            onKeydown: t[9] || (t[9] = (e) => a(ae)(e, ee))
          }, null, 40, St), [
            [se, G.value]
          ]),
          s("button", {
            class: "manual-submit-btn",
            type: "button",
            disabled: M.value,
            onClick: ee
          }, d(a(i)("sidepanel.manualConfirmBtn")), 9, Pt)
        ], 512), [
          [j, A.value]
        ]),
        s("div", Ut, [
          $(s("div", Dt, [
            s("div", jt, [
              s("span", Et, d(a(i)("sidepanel.aggregation", { count: re.value.length })), 1),
              s("button", {
                type: "button",
                class: "sp-tab-refresh-btn",
                title: a(i)("sidepanel.refreshTabsTip"),
                onClick: ne(X, ["stop"])
              }, d(a(i)("sidepanel.refreshTabs")), 9, At)
            ]),
            Y.value ? (c(), r("div", Mt, [
              s("span", null, d(a(i)("sidepanel.loadingTabs")), 1)
            ])) : w.value.length === 0 ? (c(), r("div", Wt, [
              s("span", null, d(a(i)("sidepanel.noTabs")), 1)
            ])) : (c(), r("div", Bt, [
              (c(!0), r(V, null, q(re.value, (e) => (c(), r("div", {
                key: e.domain,
                class: "tab-group-block"
              }, [
                s("div", {
                  class: "tab-group-header",
                  onClick: (n) => we(e.domain)
                }, [
                  s("span", Ot, d(ce(e.domain) ? "▶" : "▼"), 1),
                  e.favIconUrl && !e.favIconUrl.startsWith("chrome://") ? (c(), r("img", {
                    key: 0,
                    src: e.favIconUrl,
                    class: "grp-favicon",
                    alt: "",
                    loading: "lazy",
                    onError: t[10] || (t[10] = (n) => n.target.style.display = "none")
                  }, null, 40, Rt)) : (c(), r("span", Vt, "🌐")),
                  s("strong", qt, d(e.domainTitle), 1),
                  e.domain !== "tab-project" && e.domain !== e.domainTitle && !e.domainTitle.includes(e.domain) ? (c(), r("small", Kt, " (" + d(e.domain) + ") ", 1)) : C("", !0),
                  s("span", zt, d(e.tabs.length), 1)
                ], 8, Nt),
                ce(e.domain) ? C("", !0) : (c(), r("div", Ft, [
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
                    }, null, 40, Ht)) : (c(), r("span", Qt, "🌐")),
                    s("span", Yt, d(n.title || a(i)("sidepanel.unnamedPage")), 1),
                    n.active ? (c(), r("span", Xt, d(a(i)("sidepanel.currentTabPill")), 1)) : C("", !0),
                    s("button", {
                      type: "button",
                      class: "tab-close-btn",
                      title: a(i)("sidepanel.closeTabTip"),
                      onClick: ne((l) => xe(n.id), ["stop"])
                    }, " ✕ ", 8, Jt)
                  ], 10, Gt))), 128))
                ]))
              ]))), 128))
            ]))
          ], 512), [
            [j, m.value === "tabs"]
          ]),
          $(s("div", Zt, [
            s("div", eo, [
              s("span", to, d(b.value ? b.value.title : a(i)("common.loading")), 1),
              s("button", {
                type: "button",
                class: "todoist-switch-btn",
                title: a(i)("sidepanel.todoistSwitchTip"),
                onClick: t[12] || (t[12] = ne((e) => N.value = !N.value, ["stop"]))
              }, d(a(i)("sidepanel.todoistSwitchBtn")), 9, oo)
            ]),
            $(s("div", so, [
              s("div", no, [
                s("span", null, d(a(i)("sidepanel.todoistSectionHeader")), 1),
                s("button", {
                  type: "button",
                  title: a(i)("common.close"),
                  onClick: t[13] || (t[13] = (e) => N.value = !1)
                }, "✕", 8, ao)
              ]),
              s("div", io, [
                (c(!0), r(V, null, q(de.value, (e) => (c(), r("button", {
                  key: e.key,
                  type: "button",
                  class: x(["dropdown-item", { selected: e.key === B.value }]),
                  onClick: (n) => Le(e)
                }, [
                  s("span", co, d(e.label), 1),
                  e.key === B.value ? (c(), r("span", ro, "✓")) : C("", !0)
                ], 10, lo))), 128))
              ])
            ], 512), [
              [j, N.value]
            ]),
            s("div", uo, [
              $(s("input", {
                "onUpdate:modelValue": t[14] || (t[14] = (e) => O.value = e),
                type: "text",
                placeholder: a(i)("sidepanel.todoistQuickInput"),
                class: "todoist-quick-input",
                onKeydown: t[15] || (t[15] = (e) => a(ae)(e, pe))
              }, null, 40, po), [
                [se, O.value]
              ]),
              s("button", {
                type: "button",
                class: "todoist-quick-submit",
                disabled: !O.value.trim(),
                onClick: pe
              }, d(a(i)("sidepanel.todoistAddBtn")), 9, vo)
            ]),
            b.value && b.value.tasks.length ? (c(), r("div", mo, [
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
                  e.completed ? (c(), r("span", fo, "✓")) : C("", !0)
                ], 10, ho),
                s("div", {
                  class: "todoist-task-content",
                  title: e.content
                }, [
                  s("span", _o, d(e.content), 1),
                  e.dueText ? (c(), r("span", yo, "📅 " + d(e.dueText), 1)) : C("", !0)
                ], 8, bo)
              ], 2))), 128))
            ])) : J.value ? (c(), r("div", ko, d(a(i)("sidepanel.todoistLoading")), 1)) : (c(), r("div", go, d(a(i)("sidepanel.todoistEmpty")), 1))
          ], 512), [
            [j, m.value === "todoist"]
          ]),
          U.value ? $((c(), r("div", wo, [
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
}), Uo = /* @__PURE__ */ Ve(To, [["__scopeId", "data-v-9c225e38"]]);
export {
  Uo as S,
  Ge as g
};
