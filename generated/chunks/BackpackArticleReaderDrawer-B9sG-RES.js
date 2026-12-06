import { d as p, w, n as v, B, e as a, y as g, z as N, f as s, g as A, u as i, h as C, i as t, t as o, l, j as f, O as x, s as $ } from "./vendor-vue-DOKIb4WN.js";
import { A as S } from "./AppIcon-CffZG8Sg.js";
import { g as z } from "./glass-surface-BAxKpsVS.js";
import { a as D } from "./nested-wheel-scroll-NKhZepcT.js";
import R from "./MessageMarkdown-D-PT5DSk.js";
import { f as y } from "./BackpackDialog-BwjP-L-e.js";
import { _ as V } from "./_plugin-vue_export-helper-ChBdJx0p.js";
const q = { class: "bp-drawer-header" }, G = { class: "bp-reader-head-info" }, I = { class: "bp-badge-pill" }, M = {
  key: 0,
  class: "bp-reader-source"
}, T = { class: "bp-reader-title" }, W = { class: "bp-reader-meta" }, j = { key: 0 }, E = { key: 1 }, O = ["href"], P = {
  key: 0,
  class: "bp-reader-quote"
}, U = { class: "bp-reader-text" }, F = { class: "bp-drawer-footer" }, H = /* @__PURE__ */ p({
  __name: "BackpackArticleReaderDrawer",
  props: {
    visible: { type: Boolean },
    embedded: { type: Boolean },
    article: {}
  },
  emits: ["close", "copy"],
  setup(e, { emit: k }) {
    const h = e, d = k, b = z({ role: "drawer", active: !0 }), n = $(null);
    let c = null;
    return w(() => h.visible, async (m) => {
      c?.(), c = null, m && (await v(), n.value && (c = D(n.value)));
    }, { immediate: !0 }), B(() => {
      c?.(), c = null;
    }), (m, r) => (a(), g(x, { name: "drawer-slide" }, {
      default: N(() => [
        e.visible ? (a(), s("aside", {
          key: 0,
          class: C(["bp-side-drawer bp-reader-drawer", [i(b).class, { "bp-integrated": e.embedded }]]),
          style: A(i(b).style)
        }, [
          t("header", q, [
            t("div", G, [
              t("span", I, o(e.embedded ? "阅读模式" : "阅读器"), 1),
              e.article?.sourceName ? (a(), s("span", M, o(e.article.sourceName), 1)) : l("", !0)
            ]),
            t("button", {
              type: "button",
              class: "bp-btn-icon",
              title: "关闭阅读器",
              "aria-label": "关闭阅读器",
              onClick: r[0] || (r[0] = (u) => d("close"))
            }, [
              f(S, {
                name: "close",
                size: 14
              })
            ])
          ]),
          t("div", {
            ref_key: "drawerBodyRef",
            ref: n,
            class: "bp-drawer-body bp-reader-body"
          }, [
            t("h2", T, o(e.article?.title), 1),
            t("div", W, [
              e.article?.sourceName ? (a(), s("span", j, o(e.embedded ? e.article.sourceName : `📰 ${e.article.sourceName}`), 1)) : l("", !0),
              e.article?.updatedAt ? (a(), s("span", E, o(e.embedded ? i(y)(e.article.updatedAt) : `🕒 ${i(y)(e.article.updatedAt)}`), 1)) : l("", !0),
              e.article?.url ? (a(), s("a", {
                key: 2,
                href: e.article.url,
                target: "_blank",
                rel: "noreferrer",
                class: "bp-reader-link"
              }, " 原文链接 ↗ ", 8, O)) : l("", !0)
            ]),
            e.article?.description ? (a(), s("blockquote", P, o(e.embedded ? e.article.description : `💡 ${e.article.description}`), 1)) : l("", !0),
            t("div", U, [
              f(R, {
                content: e.article?.content || ""
              }, null, 8, ["content"])
            ])
          ], 512),
          t("footer", F, [
            t("button", {
              type: "button",
              class: "bp-btn bp-btn-ghost",
              onClick: r[1] || (r[1] = (u) => d("close"))
            }, "关闭"),
            t("button", {
              type: "button",
              class: "bp-btn bp-btn-primary bp-btn-indigo",
              onClick: r[2] || (r[2] = (u) => e.article && d("copy", e.article))
            }, " 一键复制全文 ")
          ])
        ], 6)) : l("", !0)
      ]),
      _: 1
    }));
  }
}), _ = /* @__PURE__ */ V(H, [["__scopeId", "data-v-4498f508"]]);
export {
  _ as default
};
