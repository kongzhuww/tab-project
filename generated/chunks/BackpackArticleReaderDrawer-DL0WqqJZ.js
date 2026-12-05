import { d as m, b as a, y as u, z as k, e as s, n as f, f as t, t as c, m as d, u as n, k as y, O as h } from "./vendor-vue-F3c1IavX.js";
import p from "./MessageMarkdown-B0hdn4LL.js";
import { f as l } from "./BackpackDialog-DP7_eHf9.js";
import { _ as v } from "./_plugin-vue_export-helper-BHnenOGm.js";
const w = { class: "bp-drawer-header" }, B = { class: "bp-reader-head-info" }, N = { class: "bp-badge-pill" }, g = {
  key: 0,
  class: "bp-reader-source"
}, C = { class: "bp-drawer-body bp-reader-body" }, $ = { class: "bp-reader-title" }, x = { class: "bp-reader-meta" }, A = { key: 0 }, D = { key: 1 }, V = ["href"], q = {
  key: 0,
  class: "bp-reader-quote"
}, z = { class: "bp-reader-text" }, M = { class: "bp-drawer-footer" }, R = /* @__PURE__ */ m({
  __name: "BackpackArticleReaderDrawer",
  props: {
    visible: { type: Boolean },
    embedded: { type: Boolean },
    article: {}
  },
  emits: ["close", "copy"],
  setup(e, { emit: b }) {
    const i = b;
    return (S, r) => (a(), u(h, { name: "drawer-slide" }, {
      default: k(() => [
        e.visible ? (a(), s("aside", {
          key: 0,
          class: f(["bp-side-drawer bp-reader-drawer", { "bp-integrated": e.embedded }])
        }, [
          t("header", w, [
            t("div", B, [
              t("span", N, c(e.embedded ? "阅读模式" : "📖 阅读器"), 1),
              e.article?.sourceName ? (a(), s("span", g, c(e.article.sourceName), 1)) : d("", !0)
            ]),
            t("button", {
              type: "button",
              class: "bp-btn-icon",
              title: "关闭阅读器",
              onClick: r[0] || (r[0] = (o) => i("close"))
            }, "✕")
          ]),
          t("div", C, [
            t("h2", $, c(e.article?.title), 1),
            t("div", x, [
              e.article?.sourceName ? (a(), s("span", A, c(e.embedded ? e.article.sourceName : `📰 ${e.article.sourceName}`), 1)) : d("", !0),
              e.article?.updatedAt ? (a(), s("span", D, c(e.embedded ? n(l)(e.article.updatedAt) : `🕒 ${n(l)(e.article.updatedAt)}`), 1)) : d("", !0),
              e.article?.url ? (a(), s("a", {
                key: 2,
                href: e.article.url,
                target: "_blank",
                rel: "noreferrer",
                class: "bp-reader-link"
              }, " 原文链接 ↗ ", 8, V)) : d("", !0)
            ]),
            e.article?.description ? (a(), s("blockquote", q, c(e.embedded ? e.article.description : `💡 ${e.article.description}`), 1)) : d("", !0),
            t("div", z, [
              y(p, {
                content: e.article?.content || ""
              }, null, 8, ["content"])
            ])
          ]),
          t("footer", M, [
            t("button", {
              type: "button",
              class: "bp-btn bp-btn-ghost",
              onClick: r[1] || (r[1] = (o) => i("close"))
            }, "关闭"),
            t("button", {
              type: "button",
              class: "bp-btn bp-btn-primary bp-btn-indigo",
              onClick: r[2] || (r[2] = (o) => e.article && i("copy", e.article))
            }, " 一键复制全文 ")
          ])
        ], 2)) : d("", !0)
      ]),
      _: 1
    }));
  }
}), j = /* @__PURE__ */ v(R, [["__scopeId", "data-v-3cc6ba5f"]]);
export {
  j as default
};
