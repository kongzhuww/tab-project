import { d as X, b as D, w as ee, o as se, D as te, f as l, g as n, u as t, h as s, t as i, F as V, i as O, j as h, k as K, p as Y, v as J, s as M, q as p, l as oe, m as j } from "./vendor-vue-CDQTI_pw.js";
import { u as re } from "./useCardActivity-C52Py8N8.js";
import { b as T, c as ie, a as H } from "./aihot.service-D0nXaqSw.js";
import { a as le } from "./store-1dpGjiUr.js";
import { f as ne } from "./store-B_1EGIWv.js";
import { t as d, _ as de, c as G } from "./_plugin-vue_export-helper-DUfK8-rK.js";
import { e as Q } from "./origin-permissions-B9FToeeV.js";
function Z(L, e) {
  try {
    const f = new URL(L, e);
    return (f.protocol === "https:" || f.protocol === "http:") && !f.username && !f.password ? f.href : "";
  } catch {
    return "";
  }
}
function N(L, e) {
  return Array.from(L.children).find((f) => f.localName.toLowerCase() === e);
}
function ue(L, e) {
  const f = new DOMParser().parseFromString(L, "application/xml");
  if (f.querySelector("parsererror")) throw new Error("RSS / Atom 格式无效");
  const P = f.documentElement, _ = P.localName.toLowerCase(), v = _ === "rss" ? N(P, "channel") : P;
  if (!v || !["rss", "feed", "rdf"].includes(_)) throw new Error("不是 RSS 或 Atom 订阅");
  return Array.from(v.children).filter((y) => ["item", "entry"].includes(y.localName.toLowerCase())).map((y) => {
    const C = Array.from(y.children).filter((k) => k.localName.toLowerCase() === "link").find((k) => !k.getAttribute("rel") || k.getAttribute("rel") === "alternate"), m = C?.getAttribute("href") || C?.textContent || "", R = Z(m.trim(), e), S = (N(y, "title")?.textContent || "").trim(), A = (N(y, "summary")?.textContent || N(y, "description")?.textContent || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim(), $ = (N(y, "published")?.textContent || N(y, "updated")?.textContent || N(y, "pubdate")?.textContent || "").trim();
    return { title: S, url: R, summary: A, published: $ };
  }).filter((y) => y.title && y.url);
}
const ce = ["aria-label"], he = { class: "rss-toolbar" }, ve = { for: "rss-channel-select" }, pe = ["value"], fe = ["value"], ye = ["disabled"], be = ["placeholder", "aria-label"], me = ["placeholder", "aria-label"], ge = { type: "submit" }, _e = {
  key: 1,
  class: "notice",
  role: "alert"
}, we = {
  key: 0,
  class: "muted small",
  role: "status"
}, ke = {
  key: 1,
  class: "aihot-grid"
}, Ce = ["href"], Se = { style: { "min-width": "0", flex: "1" } }, Ae = { class: "aihot-t" }, $e = {
  key: 0,
  class: "aihot-s"
}, Ve = { class: "aihot-m" }, Le = {
  key: 0,
  class: "muted small"
}, U = "lw-rss-channels-v1", W = "lw-rss-selected-v1", Re = /* @__PURE__ */ X({
  __name: "RssChannels",
  props: {
    active: { type: Boolean }
  },
  emits: ["custom-selected"],
  setup(L, { emit: e }) {
    const f = L, P = e;
    function _() {
      try {
        const u = JSON.parse(localStorage.getItem(U) || "[]");
        return Array.isArray(u) ? u.filter((c) => typeof c?.name == "string" && Z(c.url) === c.url) : [];
      } catch {
        return [];
      }
    }
    const v = D(_()), w = D(localStorage.getItem(W) || "");
    v.value.some((u) => u.url === w.value) || (w.value = "");
    const y = D(""), I = D(""), C = D(!1), m = D(""), R = D(!1), S = D([]), A = M(() => v.value.find((u) => u.url === w.value));
    let $ = null;
    function k(u) {
      w.value = u;
      try {
        localStorage.setItem(W, u);
      } catch {
      }
    }
    async function F() {
      const u = Z(I.value.trim());
      if (!u) {
        m.value = d("rss.invalidUrl");
        return;
      }
      if (v.value.some((o) => o.url === u)) {
        m.value = d("rss.duplicate");
        return;
      }
      if (!await Q(u, { request: !0, label: "RSS 订阅地址" })) {
        m.value = "未授予该 RSS 站点访问权限，已取消添加";
        return;
      }
      const r = { name: y.value.trim() || new URL(u).hostname, url: u }, a = [...v.value, r];
      try {
        localStorage.setItem(U, JSON.stringify(a));
      } catch {
        m.value = d("rss.saveError");
        return;
      }
      v.value = a, y.value = "", I.value = "", C.value = !1, m.value = "", k(u);
    }
    function z() {
      if (!A.value) return;
      const u = v.value.filter((c) => c.url !== w.value);
      try {
        localStorage.setItem(U, JSON.stringify(u));
      } catch {
        m.value = d("rss.saveError");
        return;
      }
      v.value = u, k("");
    }
    async function q(u = !1) {
      if ($?.abort(), !f.active || !A.value) return;
      const c = A.value.url;
      if (!await Q(c, { request: u, label: "RSS 订阅地址" })) {
        m.value = "缺少该 RSS 站点访问权限，请点击“刷新”并允许访问该站点";
        return;
      }
      const a = new AbortController();
      $ = a, R.value = !0, m.value = "", S.value = [];
      try {
        const o = await fetch(c, { signal: a.signal, credentials: "omit" });
        if (!o.ok) throw new Error(`HTTP ${o.status}`);
        const g = ue(await o.text(), o.url || c);
        a.signal.aborted || (S.value = g);
      } catch (o) {
        a.signal.aborted || (m.value = `${d("rss.loadError")}: ${o instanceof Error ? o.message : ""}`);
      } finally {
        $ === a && ($ = null, R.value = !1);
      }
    }
    ee([w, () => f.active], ([u, c]) => {
      P("custom-selected", !!u), $?.abort(), $ = null, R.value = !1, S.value = [], m.value = "", u && c && q();
    }, { immediate: !0 });
    function B() {
      v.value = _();
      const u = localStorage.getItem(W) || "";
      w.value = v.value.some((c) => c.url === u) ? u : "";
    }
    function x(u) {
      u.storageArea === localStorage && (u.key === U || u.key === W) && B();
    }
    function E(u) {
      const c = u.detail;
      c && (Object.hasOwn(c, U) || Object.hasOwn(c, W)) && B();
    }
    return se(() => {
      window.addEventListener("storage", x), window.addEventListener("logicweaver:sync-restored", E);
    }), te(() => {
      $?.abort(), window.removeEventListener("storage", x), window.removeEventListener("logicweaver:sync-restored", E);
    }), (u, c) => (l(), n("section", {
      class: "rss-channels",
      "aria-label": t(d)("rss.channels")
    }, [
      s("div", he, [
        s("label", ve, i(t(d)("rss.channels")), 1),
        s("select", {
          id: "rss-channel-select",
          value: w.value,
          onChange: c[0] || (c[0] = (r) => k(r.target.value))
        }, [
          c[5] || (c[5] = s("option", { value: "" }, "AI HOT", -1)),
          (l(!0), n(V, null, O(v.value, (r) => (l(), n("option", {
            key: r.url,
            value: r.url
          }, i(r.name), 9, fe))), 128))
        ], 40, pe),
        s("button", {
          type: "button",
          onClick: c[1] || (c[1] = (r) => C.value = !C.value)
        }, i(t(d)("rss.add")), 1),
        A.value ? (l(), n("button", {
          key: 0,
          type: "button",
          onClick: z
        }, i(t(d)("rss.remove")), 1)) : h("", !0),
        A.value ? (l(), n("button", {
          key: 1,
          type: "button",
          disabled: R.value || !L.active,
          onClick: c[2] || (c[2] = () => {
            q(!0);
          })
        }, i(t(d)("rss.refresh")), 9, ye)) : h("", !0)
      ]),
      C.value ? (l(), n("form", {
        key: 0,
        class: "rss-form",
        onSubmit: K(F, ["prevent"])
      }, [
        Y(s("input", {
          "onUpdate:modelValue": c[3] || (c[3] = (r) => y.value = r),
          placeholder: t(d)("rss.name"),
          "aria-label": t(d)("rss.name")
        }, null, 8, be), [
          [J, y.value]
        ]),
        Y(s("input", {
          "onUpdate:modelValue": c[4] || (c[4] = (r) => I.value = r),
          type: "url",
          required: "",
          placeholder: t(d)("rss.url"),
          "aria-label": t(d)("rss.url")
        }, null, 8, me), [
          [J, I.value]
        ]),
        s("button", ge, i(t(d)("rss.save")), 1)
      ], 32)) : h("", !0),
      m.value ? (l(), n("p", _e, i(m.value), 1)) : h("", !0),
      A.value ? (l(), n(V, { key: 2 }, [
        R.value ? (l(), n("p", we, i(t(d)("rss.loading")), 1)) : (l(), n("div", ke, [
          (l(!0), n(V, null, O(S.value, (r, a) => (l(), n("a", {
            key: r.url + a,
            class: "aihot-item",
            href: r.url,
            target: "_blank",
            rel: "noopener noreferrer"
          }, [
            s("div", Se, [
              s("div", Ae, i(r.title), 1),
              r.summary ? (l(), n("p", $e, i(r.summary), 1)) : h("", !0),
              s("div", Ve, [
                s("span", null, i(A.value.name), 1),
                s("time", null, i(r.published), 1)
              ])
            ])
          ], 8, Ce))), 128)),
          !S.value.length && !m.value ? (l(), n("p", Le, i(t(d)("rss.empty")), 1)) : h("", !0)
        ]))
      ], 64)) : h("", !0)
    ], 8, ce));
  }
}), xe = /* @__PURE__ */ de(Re, [["__scopeId", "data-v-070dcb5b"]]), Ee = ["inert"], De = { class: "aihot-workspace" }, Te = ["aria-label"], Pe = { class: "aihot-nav-wrap" }, Ie = ["aria-pressed"], Ne = { class: "aihot-nav-main" }, Me = { class: "aihot-nav-copy" }, Oe = { class: "aihot-nav-wrap" }, Fe = ["aria-pressed"], Be = { class: "aihot-nav-main" }, He = { class: "aihot-nav-copy" }, Ue = { class: "aihot-nav-wrap" }, We = ["aria-pressed"], qe = { class: "aihot-nav-main" }, ze = { class: "aihot-nav-copy" }, je = { class: "aihot-main" }, Ge = { class: "card-head" }, Ke = { id: "aihot-title" }, Ye = ["title", "disabled"], Je = {
  key: 1,
  id: "aihot-subbar",
  class: "aihot-subbar"
}, Ze = {
  class: "aihot-pills",
  id: "aihot-lb-provider-pills"
}, Qe = { class: "aihot-subbar-right" }, Xe = ["placeholder"], et = {
  class: "aihot-pills",
  id: "aihot-cat-pills"
}, tt = { class: "aihot-subbar-right" }, at = {
  class: "aihot-pills",
  id: "aihot-window-pills"
}, st = {
  key: 2,
  class: "muted small",
  role: "status"
}, ot = {
  key: 3,
  class: "notice",
  role: "status"
}, rt = {
  key: 4,
  id: "aihot-body"
}, it = {
  key: 0,
  class: "notice"
}, lt = {
  key: 1,
  class: "muted small"
}, nt = {
  key: 2,
  class: "aihot-lb-list"
}, dt = ["href"], ut = { class: "aihot-lb-model" }, ct = { class: "aihot-lb-name" }, ht = { class: "aihot-lb-provider" }, vt = {
  class: "aihot-lb-score",
  title: "AIHOT 共识评分"
}, pt = {
  class: "aihot-lb-date aihot-lb-col-hide-mobile",
  title: "上线日期"
}, ft = {
  class: "aihot-lb-price aihot-lb-col-hide-mobile",
  title: "API 价格（¥/百万Token）"
}, yt = {
  key: 0,
  class: "muted small"
}, bt = {
  key: 3,
  class: "aihot-grid"
}, mt = ["href", "onClick"], gt = { style: { "min-width": "0", flex: "1" } }, _t = { class: "aihot-t" }, wt = {
  key: 0,
  class: "aihot-s"
}, kt = { class: "aihot-m" }, Ct = {
  key: 0,
  class: "aihot-tag",
  style: { "margin-right": "6px" }
}, St = {
  key: 0,
  class: "muted small"
}, At = {
  key: 4,
  class: "aihot-daily-wrap"
}, $t = {
  key: 0,
  class: "daily-news-days"
}, Vt = ["onClick"], Lt = {
  key: 1,
  class: "muted small",
  role: "status"
}, Rt = {
  key: 2,
  class: "muted small"
}, xt = {
  key: 3,
  class: "aihot-daily-lead"
}, Et = { style: { display: "flex", "align-items": "center", "justify-content": "space-between", gap: "8px", "margin-bottom": "8px" } }, Dt = { style: { margin: "0" } }, Tt = ["href"], Pt = {
  key: 0,
  style: { "font-weight": "600", color: "var(--heading)", "margin-bottom": "4px" }
}, It = {
  key: 1,
  style: { "line-height": "1.6" }
}, Nt = {
  key: 2,
  class: "muted small"
}, Mt = { class: "aihot-daily-group-title" }, Ot = { class: "aihot-grid" }, Ft = ["href", "onClick"], Bt = { style: { "min-width": "0", flex: "1" } }, Ht = { class: "aihot-t" }, Ut = {
  key: 0,
  class: "aihot-s"
}, Wt = { class: "aihot-m" }, qt = { key: 0 }, Xt = /* @__PURE__ */ X({
  __name: "AihotFeed",
  setup(L) {
    const e = ie, { active: f, standalone: P } = re("daily-aihot", "/aihot.html"), _ = /* @__PURE__ */ Symbol("aihot-feed-view"), v = D(!1);
    let w = !1;
    ee(f, (r) => {
      if (!r) {
        T.pause(_);
        return;
      }
      if (!w) {
        w = !0, e.currentView = P ? "leaderboard" : "feed";
        try {
          const a = localStorage.getItem("lw-info-feed-view");
          (a === "leaderboard" || a === "feed" || a === "daily") && (e.currentView = a);
          const o = localStorage.getItem("lw-aihot-feed-cat");
          o && ["ai-models", "ai-products", "industry", "paper", "tip"].includes(o) && (e.feedCategory = o), localStorage.getItem("lw-aihot-feed-window") === "7d" && (e.feedWindow = "7d");
        } catch {
        }
      }
      (e.currentView !== "feed" || !v.value) && T.activate(_);
    }, { immediate: !0, flush: "sync" }), te(() => {
      T.pause(_);
    });
    const y = M(() => {
      switch (e.currentView) {
        case "leaderboard":
          return d("aihot.view.leaderboard");
        case "feed":
          return d("aihot.view.feed");
        case "daily":
          return d("aihot.view.daily");
        default:
          return d("aihot.view.default");
      }
    }), I = M(() => e.statusMessage === "已获取来源数据。" ? d("aihot.status.dataFetched") : e.statusMessage === "正在显示缓存，检查更新中…" ? d("aihot.status.showingCache") : e.statusMessage === "保留当前已读取的数据；没有数据时显示空列表。" ? d("aihot.status.retainedData") : e.statusMessage), C = M(() => {
      let r = e.leaderboard;
      if (e.leaderboardProvider) {
        const a = e.leaderboardProvider.toLowerCase();
        r = r.filter((o) => o.provider.toLowerCase().includes(a));
      }
      if (e.leaderboardSearch) {
        const a = e.leaderboardSearch.trim().toLowerCase();
        r = r.filter(
          (o) => o.model.toLowerCase().includes(a) || o.provider.toLowerCase().includes(a)
        );
      }
      return r;
    }), m = {
      "ai-models": "模型发布",
      "ai-products": "产品动态",
      industry: "行业动态",
      paper: "学术论文",
      tip: "观点教程"
    }, R = M(() => {
      if (!e.feedCategory) return e.feedArticles;
      const r = e.feedCategory.toLowerCase(), a = m[r] || "", o = e.feedArticles.filter((g) => {
        const b = (g.category || "").toLowerCase();
        return b === r || a && b.includes(a) || r && b.includes(r);
      });
      return o.length ? o : e.feedArticles;
    }), S = M(() => {
      const r = R.value;
      return G.value !== "en" ? r : [...r].sort((a, o) => {
        const g = !!(a.originalTitle && /[a-zA-Z]{3,}/.test(a.originalTitle)), b = !!(o.originalTitle && /[a-zA-Z]{3,}/.test(o.originalTitle));
        return g && !b ? -1 : !g && b ? 1 : 0;
      });
    });
    function A(r) {
      return G.value === "en" && r.originalTitle ? r.originalTitle : r.title;
    }
    function $(r) {
      const a = r.sourceName || "AI HOT";
      return G.value === "en" && a.includes("：") ? a.split("：")[0].trim() : a;
    }
    const k = M(() => e.currentView === "leaderboard" ? C.value.length > 0 : e.currentView === "feed" ? S.value.length > 0 : e.currentView === "daily" ? !!e.dailyReport : !1);
    function F(r) {
      r !== "feed" && v.value && (v.value = !1, T.activate(_)), T.switchView(r);
    }
    function z(r) {
      v.value = r, !(!f.value || e.currentView !== "feed") && (r ? T.pause(_) : T.activate(_));
    }
    function q() {
      T.refresh();
    }
    function B(r) {
      const a = window;
      if (typeof a.openAiHotArticle == "function") {
        a.openAiHotArticle(r.raw || r, r.url);
        return;
      }
      le.openArticle(
        {
          id: r.id,
          title: r.title,
          summary: r.summary,
          sourceName: r.sourceName,
          published: r.published,
          url: r.url
        },
        ""
      ), H.dispatch("select-article", r);
    }
    function x(r) {
      e.leaderboardProvider = r, H.dispatch("select-provider", r);
    }
    function E(r) {
      e.feedCategory = r, H.dispatch("change-category", r);
      try {
        localStorage.setItem("lw-aihot-feed-cat", r);
      } catch {
      }
    }
    function u(r) {
      e.feedWindow = r, H.dispatch("change-window", r);
      try {
        localStorage.setItem("lw-aihot-feed-window", r);
      } catch {
      }
    }
    function c(r) {
      e.activeDailyDate = r, H.dispatch("select-daily-date", r);
    }
    return (r, a) => (l(), n("div", {
      class: "vue-aihot-wrapper",
      inert: !t(f)
    }, [
      s("section", {
        id: "daily-aihot",
        class: p(["card wide", { "card-fullscreen": t(ne).activeId === "daily-aihot" }])
      }, [
        s("div", De, [
          s("nav", {
            id: "aihot-tabs",
            class: "aihot-tabs",
            "aria-label": t(d)("aihot.nav.label")
          }, [
            s("div", Pe, [
              s("button", {
                type: "button",
                "data-view": "leaderboard",
                class: p(["aihot-nav-card rank", { active: t(e).currentView === "leaderboard" }]),
                "aria-pressed": t(e).currentView === "leaderboard",
                onClick: a[0] || (a[0] = (o) => F("leaderboard"))
              }, [
                s("span", Ne, [
                  a[19] || (a[19] = s("span", {
                    class: "aihot-nav-icon",
                    "aria-hidden": "true"
                  }, "🏆", -1)),
                  s("span", Me, [
                    s("strong", null, i(t(d)("aihot.nav.rank")), 1),
                    s("small", null, i(t(d)("aihot.nav.rankDesc")), 1)
                  ])
                ]),
                a[20] || (a[20] = s("span", { class: "aihot-nav-badge" }, "RANK", -1))
              ], 10, Ie)
            ]),
            s("div", Oe, [
              s("button", {
                type: "button",
                "data-view": "feed",
                class: p(["aihot-nav-card feed", { active: t(e).currentView === "feed" }]),
                "aria-pressed": t(e).currentView === "feed",
                onClick: a[1] || (a[1] = (o) => F("feed"))
              }, [
                s("span", Be, [
                  a[21] || (a[21] = s("span", {
                    class: "aihot-nav-icon",
                    "aria-hidden": "true"
                  }, "✦", -1)),
                  s("span", He, [
                    s("strong", null, i(t(d)("aihot.nav.feed")), 1),
                    s("small", null, i(t(d)("aihot.nav.feedDesc")), 1)
                  ])
                ]),
                a[22] || (a[22] = s("span", { class: "aihot-nav-badge" }, "NEWS", -1))
              ], 10, Fe)
            ]),
            s("div", Ue, [
              s("button", {
                type: "button",
                "data-view": "daily",
                class: p(["aihot-nav-card daily", { active: t(e).currentView === "daily" }]),
                "aria-pressed": t(e).currentView === "daily",
                onClick: a[2] || (a[2] = (o) => F("daily"))
              }, [
                s("span", qe, [
                  a[23] || (a[23] = s("span", {
                    class: "aihot-nav-icon",
                    "aria-hidden": "true"
                  }, "📰", -1)),
                  s("span", ze, [
                    s("strong", null, i(t(d)("aihot.nav.daily")), 1),
                    s("small", null, i(t(d)("aihot.nav.dailyDesc")), 1)
                  ])
                ]),
                a[24] || (a[24] = s("span", { class: "aihot-nav-badge" }, "DAILY", -1))
              ], 10, We)
            ])
          ], 8, Te),
          s("main", je, [
            s("header", Ge, [
              a[25] || (a[25] = s("span", {
                class: "bar",
                style: { background: "linear-gradient(180deg,#34d399,#38bdf8)" }
              }, null, -1)),
              s("h2", Ke, i(y.value), 1),
              !v.value || t(e).currentView !== "feed" ? (l(), n("button", {
                key: 0,
                id: "aihot-refresh",
                class: "icon-btn",
                title: t(d)("aihot.refreshTip"),
                disabled: !t(f) || t(e).isLoading,
                type: "button",
                onClick: q
              }, "↻", 8, Ye)) : h("", !0)
            ]),
            t(e).currentView === "feed" ? (l(), oe(xe, {
              key: 0,
              active: t(f),
              onCustomSelected: z
            }, null, 8, ["active"])) : h("", !0),
            t(e).currentView === "leaderboard" || t(e).currentView === "feed" && !v.value ? (l(), n("div", Je, [
              t(e).currentView === "leaderboard" ? (l(), n(V, { key: 0 }, [
                s("div", Ze, [
                  s("button", {
                    type: "button",
                    class: p(["aihot-pill", { active: !t(e).leaderboardProvider }]),
                    onClick: a[3] || (a[3] = (o) => x(""))
                  }, i(t(d)("aihot.allProviders")), 3),
                  s("button", {
                    type: "button",
                    class: p(["aihot-pill", { active: t(e).leaderboardProvider === "Anthropic" }]),
                    onClick: a[4] || (a[4] = (o) => x("Anthropic"))
                  }, " Anthropic ", 2),
                  s("button", {
                    type: "button",
                    class: p(["aihot-pill", { active: t(e).leaderboardProvider === "OpenAI" }]),
                    onClick: a[5] || (a[5] = (o) => x("OpenAI"))
                  }, " OpenAI ", 2),
                  s("button", {
                    type: "button",
                    class: p(["aihot-pill", { active: t(e).leaderboardProvider === "Meta" }]),
                    onClick: a[6] || (a[6] = (o) => x("Meta"))
                  }, " Meta ", 2),
                  s("button", {
                    type: "button",
                    class: p(["aihot-pill", { active: t(e).leaderboardProvider === "Google" }]),
                    onClick: a[7] || (a[7] = (o) => x("Google"))
                  }, " Google ", 2),
                  s("button", {
                    type: "button",
                    class: p(["aihot-pill", { active: t(e).leaderboardProvider === "DeepSeek" }]),
                    onClick: a[8] || (a[8] = (o) => x("DeepSeek"))
                  }, " DeepSeek ", 2)
                ]),
                s("div", Qe, [
                  Y(s("input", {
                    type: "text",
                    class: "aihot-search-input",
                    id: "aihot-lb-search",
                    placeholder: t(d)("aihot.searchPlaceholder"),
                    "onUpdate:modelValue": a[9] || (a[9] = (o) => t(e).leaderboardSearch = o)
                  }, null, 8, Xe), [
                    [J, t(e).leaderboardSearch]
                  ])
                ])
              ], 64)) : t(e).currentView === "feed" ? (l(), n(V, { key: 1 }, [
                s("div", et, [
                  s("button", {
                    type: "button",
                    class: p(["aihot-pill", { active: !t(e).feedCategory }]),
                    onClick: a[10] || (a[10] = (o) => E(""))
                  }, i(t(d)("aihot.category.all")), 3),
                  s("button", {
                    type: "button",
                    class: p(["aihot-pill", { active: t(e).feedCategory === "ai-models" }]),
                    onClick: a[11] || (a[11] = (o) => E("ai-models"))
                  }, i(t(d)("aihot.category.models")), 3),
                  s("button", {
                    type: "button",
                    class: p(["aihot-pill", { active: t(e).feedCategory === "ai-products" }]),
                    onClick: a[12] || (a[12] = (o) => E("ai-products"))
                  }, i(t(d)("aihot.category.products")), 3),
                  s("button", {
                    type: "button",
                    class: p(["aihot-pill", { active: t(e).feedCategory === "industry" }]),
                    onClick: a[13] || (a[13] = (o) => E("industry"))
                  }, i(t(d)("aihot.category.industry")), 3),
                  s("button", {
                    type: "button",
                    class: p(["aihot-pill", { active: t(e).feedCategory === "paper" }]),
                    onClick: a[14] || (a[14] = (o) => E("paper"))
                  }, i(t(d)("aihot.category.paper")), 3),
                  s("button", {
                    type: "button",
                    class: p(["aihot-pill", { active: t(e).feedCategory === "tip" }]),
                    onClick: a[15] || (a[15] = (o) => E("tip"))
                  }, i(t(d)("aihot.category.tip")), 3)
                ]),
                s("div", tt, [
                  s("div", at, [
                    s("button", {
                      type: "button",
                      class: p(["aihot-pill", { active: t(e).feedWindow === "24h" }]),
                      onClick: a[16] || (a[16] = (o) => u("24h"))
                    }, i(t(d)("aihot.window.24h")), 3),
                    s("button", {
                      type: "button",
                      class: p(["aihot-pill", { active: t(e).feedWindow === "7d" }]),
                      onClick: a[17] || (a[17] = (o) => u("7d"))
                    }, i(t(d)("aihot.window.7d")), 3)
                  ])
                ])
              ], 64)) : h("", !0)
            ])) : h("", !0),
            !v.value && t(e).statusMessage ? (l(), n("p", st, i(I.value), 1)) : h("", !0),
            !v.value && t(e).errorMessage && k.value ? (l(), n("p", ot, i(t(e).errorMessage), 1)) : h("", !0),
            v.value ? h("", !0) : (l(), n("div", rt, [
              t(e).errorMessage && !k.value ? (l(), n("p", it, i(t(e).errorMessage), 1)) : t(e).isLoading && !k.value ? (l(), n("p", lt, i(t(d)("aihot.loading")), 1)) : t(e).currentView === "leaderboard" ? (l(), n("div", nt, [
                (l(!0), n(V, null, O(C.value, (o, g) => (l(), n("a", {
                  key: o.model + g,
                  href: o.href,
                  target: "_blank",
                  rel: "noreferrer",
                  class: "aihot-lb-row"
                }, [
                  s("div", {
                    class: p(["aihot-lb-rank", {
                      "rank-1": o.rank === "1",
                      "rank-2": o.rank === "2",
                      "rank-3": o.rank === "3"
                    }])
                  }, i(o.rank), 3),
                  s("div", ut, [
                    s("div", ct, i(o.model), 1),
                    s("div", ht, i(o.provider || "权威厂商"), 1)
                  ]),
                  s("div", vt, " ★ " + i(o.score || "-"), 1),
                  s("div", pt, i(o.releaseDate || "-"), 1),
                  s("div", ft, [
                    s("div", null, [
                      a[26] || (a[26] = j("入 ", -1)),
                      s("strong", null, i(o.inputPrice || "-"), 1)
                    ]),
                    s("div", null, [
                      a[27] || (a[27] = j("出 ", -1)),
                      s("strong", null, i(o.outputPrice || "-"), 1)
                    ])
                  ]),
                  a[28] || (a[28] = s("div", { style: { "text-align": "right" } }, [
                    s("span", {
                      class: "aihot-btn",
                      style: { "font-size": "10.5px" }
                    }, "详情 ↗")
                  ], -1))
                ], 8, dt))), 128)),
                C.value.length ? h("", !0) : (l(), n("p", yt, " 没有找到与 “" + i(t(e).leaderboardSearch) + "” 匹配的模型。 ", 1))
              ])) : t(e).currentView === "feed" ? (l(), n("div", bt, [
                (l(!0), n(V, null, O(S.value, (o, g) => (l(), n("a", {
                  key: o.id || o.title + g,
                  href: o.url,
                  target: "_blank",
                  rel: "noreferrer",
                  class: "aihot-item",
                  onClick: K((b) => B(o), ["prevent"])
                }, [
                  s("span", {
                    class: p(["aihot-rank", { top: g < 3 }])
                  }, i(g + 1), 3),
                  s("div", gt, [
                    s("div", _t, i(A(o)), 1),
                    o.summary ? (l(), n("p", wt, i(o.summary), 1)) : h("", !0),
                    s("div", kt, [
                      s("span", null, [
                        o.category ? (l(), n("span", Ct, i(o.category), 1)) : h("", !0),
                        j(" " + i($(o)), 1)
                      ]),
                      s("time", null, i(o.published), 1)
                    ])
                  ])
                ], 8, mt))), 128)),
                S.value.length ? h("", !0) : (l(), n("p", St, i(t(d)("aihot.emptyFeed")), 1))
              ])) : t(e).currentView === "daily" ? (l(), n("div", At, [
                t(e).dailyArchives.length ? (l(), n("div", $t, [
                  s("button", {
                    type: "button",
                    class: p({ active: !t(e).activeDailyDate }),
                    onClick: a[18] || (a[18] = (o) => c(""))
                  }, "最新", 2),
                  (l(!0), n(V, null, O(t(e).dailyArchives, (o) => (l(), n("button", {
                    key: o.date,
                    type: "button",
                    class: p({ active: o.date === t(e).activeDailyDate }),
                    onClick: (g) => c(o.date)
                  }, i(o.date.slice(5)), 11, Vt))), 128))
                ])) : h("", !0),
                t(e).dailyArchiveWarning ? (l(), n("p", Lt, i(t(e).dailyArchiveWarning), 1)) : h("", !0),
                !t(e).dailyReport && !t(e).isLoading ? (l(), n("p", Rt, "暂无当日日报内容。")) : h("", !0),
                t(e).dailyReport ? (l(), n("div", xt, [
                  s("div", Et, [
                    s("h3", Dt, "📅 AIHOT 官方行业晨报 · " + i(t(e).dailyReport.date), 1),
                    t(e).dailyReport.links?.aihot ? (l(), n("a", {
                      key: 0,
                      href: t(e).dailyReport.links.aihot,
                      target: "_blank",
                      rel: "noreferrer",
                      class: "aihot-btn"
                    }, " 查看官方网页 ↗ ", 8, Tt)) : h("", !0)
                  ]),
                  t(e).dailyReport.leadTitle ? (l(), n("p", Pt, i(t(e).dailyReport.leadTitle), 1)) : h("", !0),
                  t(e).dailyReport.leadParagraph ? (l(), n("p", It, i(t(e).dailyReport.leadParagraph), 1)) : t(e).dailyReport.sections.length ? h("", !0) : (l(), n("p", Nt, "官方本期暂无更多内容。"))
                ])) : h("", !0),
                (l(!0), n(V, null, O(t(e).dailyReport?.sections || [], (o, g) => (l(), n("div", {
                  key: o.label + g,
                  class: "aihot-daily-group"
                }, [
                  s("div", Mt, i(o.label), 1),
                  s("div", Ot, [
                    (l(!0), n(V, null, O(o.items, (b, ae) => (l(), n("a", {
                      key: b.id || b.title + ae,
                      href: b.url,
                      target: "_blank",
                      rel: "noreferrer",
                      class: "aihot-item",
                      onClick: K((zt) => B(b), ["prevent"])
                    }, [
                      s("div", Bt, [
                        s("div", Ht, i(b.title), 1),
                        b.summary ? (l(), n("p", Ut, i(b.summary), 1)) : h("", !0),
                        s("div", Wt, [
                          s("span", null, i(b.sourceName), 1),
                          b.published ? (l(), n("time", qt, i(b.published), 1)) : h("", !0)
                        ])
                      ])
                    ], 8, Ft))), 128))
                  ])
                ]))), 128))
              ])) : h("", !0)
            ]))
          ])
        ])
      ], 2)
    ], 8, Ee));
  }
});
export {
  Xt as default
};
