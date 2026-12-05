import { d as m, e as a, k as u, z as k, f as s, p as f, g as t, t as d, i as c, u as n, A as h, O as y } from "./vendor-vue-B7rxKSVJ.js";
import p from "./MessageMarkdown-4G654ZN5.js";
import { f as l } from "./BackpackDialog-Dx7NPKQH.js";
import { _ as v } from "./_plugin-vue_export-helper-5cqEDKY9.js";
const w = { class: "bp-drawer-header" }, B = { class: "bp-reader-head-info" }, g = { class: "bp-badge-pill" }, N = {
  key: 0,
  class: "bp-reader-source"
}, C = { class: "bp-drawer-body bp-reader-body" }, A = { class: "bp-reader-title" }, $ = { class: "bp-reader-meta" }, x = { key: 0 }, D = { key: 1 }, V = ["href"], q = {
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
    return (S, r) => (a(), u(y, { name: "drawer-slide" }, {
      default: k(() => [
        e.visible ? (a(), s("aside", {
          key: 0,
          class: f(["bp-side-drawer bp-reader-drawer", { "bp-integrated": e.embedded }])
        }, [
          t("header", w, [
            t("div", B, [
              t("span", g, d(e.embedded ? "阅读模式" : "📖 阅读器"), 1),
              e.article?.sourceName ? (a(), s("span", N, d(e.article.sourceName), 1)) : c("", !0)
            ]),
            t("button", {
              type: "button",
              class: "bp-btn-icon",
              title: "关闭阅读器",
              onClick: r[0] || (r[0] = (o) => i("close"))
            }, "✕")
          ]),
          t("div", C, [
            t("h2", A, d(e.article?.title), 1),
            t("div", $, [
              e.article?.sourceName ? (a(), s("span", x, d(e.embedded ? e.article.sourceName : `📰 ${e.article.sourceName}`), 1)) : c("", !0),
              e.article?.updatedAt ? (a(), s("span", D, d(e.embedded ? n(l)(e.article.updatedAt) : `🕒 ${n(l)(e.article.updatedAt)}`), 1)) : c("", !0),
              e.article?.url ? (a(), s("a", {
                key: 2,
                href: e.article.url,
                target: "_blank",
                rel: "noreferrer",
                class: "bp-reader-link"
              }, " 原文链接 ↗ ", 8, V)) : c("", !0)
            ]),
            e.article?.description ? (a(), s("blockquote", q, d(e.embedded ? e.article.description : `💡 ${e.article.description}`), 1)) : c("", !0),
            t("div", z, [
              h(p, {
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
        ], 2)) : c("", !0)
      ]),
      _: 1
    }));
  }
}), j = /* @__PURE__ */ v(R, [["__scopeId", "data-v-96770e38"]]);
export {
  j as default
};
