import { d as S, w as g, n as k, B as V, e as n, f as c, i as t, t as s, u as i, h as C, j as v, q as B, l as h, p as I, I as R, g as W, s as f } from "./vendor-vue-DOKIb4WN.js";
import { A as w } from "./AppIcon-CffZG8Sg.js";
import { g as z } from "./glass-surface-BAxKpsVS.js";
import { a as H } from "./nested-wheel-scroll-NKhZepcT.js";
import { b as e, a as D } from "./store-UelU3czc.js";
const O = { class: "aihot-viewer-head" }, E = { class: "aihot-viewer-brand" }, G = { class: "aihot-viewer-badge" }, L = {
  id: "aihot-viewer-header-source",
  class: "aihot-viewer-source"
}, M = { class: "aihot-viewer-actions" }, P = { "aria-live": "polite" }, j = ["href"], q = { class: "aihot-detail-title" }, F = { class: "aihot-detail-meta" }, Q = { class: "aihot-detail-meta-item" }, U = {
  key: 0,
  class: "aihot-detail-meta-item"
}, J = {
  key: 1,
  class: "aihot-score-tag"
}, K = {
  key: 0,
  class: "aihot-detail-card aihot-detail-summary"
}, X = { class: "aihot-card-text" }, Y = {
  key: 1,
  class: "aihot-detail-card aihot-detail-reason"
}, Z = { class: "aihot-card-text" }, ee = {
  id: "aihot-detail-article",
  class: "aihot-article-container"
}, te = {
  key: 0,
  class: "aihot-loading-wrap"
}, ne = /* @__PURE__ */ S({
  __name: "AihotViewer",
  setup(ae) {
    const _ = z({ role: "modal", active: !0, radius: 16 }), p = f(null), r = f(null), m = f(null);
    let d = null;
    g(
      () => e.open,
      (o) => {
        d?.(), d = null, k(() => {
          const a = m.value;
          if (a) {
            if (o) {
              if (!a.open)
                try {
                  a.showModal();
                } catch {
                  a.setAttribute("open", "");
                }
              p.value && (d = H(p.value));
              const l = window;
              l.LogicWeaverWindowTabs?.activate && l.LogicWeaverWindowTabs.activate("aihot-viewer");
            } else if (a.open)
              try {
                a.close();
              } catch {
                a.removeAttribute("open");
              }
          }
        });
      },
      { immediate: !0 }
    ), V(() => {
      d?.(), d = null;
    }), g(
      () => [e.content, e.open],
      () => {
        k(() => {
          if (!r.value) return;
          r.value.replaceChildren();
          const o = e.content;
          if (o)
            try {
              const l = new DOMParser().parseFromString(o, "text/html");
              for (; l.body.firstChild; )
                r.value.appendChild(l.body.firstChild);
            } catch {
              r.value.textContent = o;
            }
        });
      },
      { immediate: !0 }
    );
    function u() {
      D.close();
    }
    function x(o) {
      o.target === m.value && u();
    }
    async function A() {
      const o = r.value?.innerText || "", a = e.title, l = e.sourceName, T = e.published, y = e.summary, b = e.reason, N = e.url, $ = `${a}

来源：${l} (${T})
${y ? `
【AI 导读】
${y}
` : ""}${b ? `
【推荐理由】
${b}
` : ""}
【正文】
${o.trim()}

原文：${N}`;
      try {
        await navigator.clipboard.writeText($), e.copied = !0, setTimeout(() => {
          e.copied = !1;
        }, 2e3);
      } catch {
        e.copied = !1;
      }
    }
    return (o, a) => (n(), c("dialog", {
      id: "aihot-viewer",
      ref_key: "dialogRef",
      ref: m,
      class: C(["aihot-viewer", i(_).class]),
      style: W(i(_).style),
      onClick: x,
      onClose: u,
      onCancel: u
    }, [
      t("header", O, [
        t("div", E, [
          t("span", G, s(i(e).isAiHot ? "AI HOT" : i(e).platformBadge || "资讯"), 1),
          t("span", L, s(i(e).sourceName), 1)
        ]),
        a[1] || (a[1] = t("span", { class: "grow" }, null, -1)),
        t("div", M, [
          t("button", {
            id: "aihot-viewer-copy",
            class: C(["aihot-viewer-action", { "is-copied": i(e).copied }]),
            type: "button",
            title: "复制文章内容",
            onClick: A
          }, [
            v(w, {
              name: i(e).copied ? "check" : "copy",
              size: 15
            }, null, 8, ["name"]),
            t("span", P, s(i(e).copied ? "已复制" : "复制"), 1)
          ], 2),
          t("a", {
            id: "aihot-viewer-open",
            class: "aihot-viewer-action",
            href: i(e).url,
            target: "_blank",
            rel: "noreferrer",
            title: "在浏览器新标签页打开原文"
          }, [
            a[0] || (a[0] = t("span", null, "原文", -1)),
            v(w, {
              name: "external-link",
              size: 15
            })
          ], 8, j)
        ]),
        t("button", {
          id: "aihot-viewer-close",
          class: "aihot-viewer-close",
          type: "button",
          title: "关闭 (Esc / Q)",
          "aria-label": "关闭",
          onClick: u
        }, [
          v(w, {
            name: "close",
            size: 15
          })
        ])
      ]),
      t("div", {
        id: "aihot-viewer-body",
        ref_key: "bodyRef",
        ref: p,
        class: "aihot-viewer-body"
      }, [
        t("h1", q, s(i(e).title), 1),
        t("div", F, [
          t("span", Q, "📰 " + s(i(e).sourceName), 1),
          i(e).published ? (n(), c("span", U, [
            a[2] || (a[2] = B("🕒 ", -1)),
            t("time", null, s(i(e).published), 1)
          ])) : h("", !0),
          i(e).score ? (n(), c("span", J, "★ AI 评分 " + s(i(e).score), 1)) : h("", !0)
        ]),
        i(e).isAiHot && i(e).summary ? (n(), c("div", K, [
          a[3] || (a[3] = t("div", { class: "aihot-card-label" }, "💡 AI 导读", -1)),
          t("p", X, s(i(e).summary), 1)
        ])) : h("", !0),
        i(e).isAiHot && i(e).reason ? (n(), c("div", Y, [
          a[4] || (a[4] = t("div", { class: "aihot-card-label" }, "🎯 推荐理由", -1)),
          t("p", Z, s(i(e).reason), 1)
        ])) : h("", !0),
        t("div", ee, [
          i(e).loading ? (n(), c("div", te, [...a[5] || (a[5] = [
            t("div", { class: "aihot-spinner" }, null, -1),
            t("span", null, "正在加载文章正文…", -1)
          ])])) : h("", !0),
          I(t("div", {
            ref_key: "articleRef",
            ref: r,
            class: "aihot-article-content"
          }, null, 512), [
            [R, !i(e).loading]
          ])
        ])
      ], 512)
    ], 38));
  }
});
export {
  ne as default
};
