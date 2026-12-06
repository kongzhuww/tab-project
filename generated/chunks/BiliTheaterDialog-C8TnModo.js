import { d as I, e as o, f as l, i as t, t as n, u as s, y as M, l as c, j as h, h as f, F as u, k as b, q as g, m as p, s as z, x as A } from "./vendor-vue-DOKIb4WN.js";
import { A as N } from "./AppIcon-CffZG8Sg.js";
import { u as Q } from "./use-video-failover-CPYNTbtC.js";
import { b as a } from "./up-group-manager-store-C2_LKebB.js";
import { B as k } from "./BiliRichText-Cx0YT-A1.js";
import { C as V } from "./CustomSelect-CVWWNcmR.js";
import { _ as $ } from "./_plugin-vue_export-helper-ChBdJx0p.js";
const D = ["open"], E = { class: "bili-theater-header" }, F = { class: "bili-theater-meta" }, q = {
  id: "bili-theater-title",
  class: "bili-theater-title"
}, O = {
  id: "bili-theater-author",
  class: "bili-theater-author"
}, P = { class: "bili-theater-controls" }, H = ["title"], j = ["href"], U = { class: "bili-theater-content-wrapper" }, W = { class: "bili-theater-body" }, G = { class: "bili-theater-player-box" }, J = ["src", "poster", "hidden"], K = ["src", "hidden"], X = { class: "bili-theater-comments-section" }, Y = { class: "bili-theater-comments-head" }, Z = { class: "bili-theater-comments-title" }, tt = {
  id: "bili-theater-comments-count",
  class: "muted small"
}, et = { class: "bili-theater-comments-sort" }, st = {
  id: "bili-theater-comments-list",
  class: "bili-theater-comments-list"
}, it = {
  key: 0,
  class: "muted small",
  style: { padding: "12px 0" }
}, ot = {
  key: 1,
  class: "muted small",
  style: { padding: "12px 0" }
}, lt = ["src"], nt = { class: "bili-theater-comment-main" }, at = { class: "bili-theater-comment-user" }, rt = { key: 0 }, dt = { class: "bili-theater-comment-text" }, ct = {
  key: 0,
  class: "bili-comment-picture-grid"
}, mt = ["href"], ut = ["src"], bt = { class: "bili-theater-comment-meta muted small" }, ht = { key: 0 }, pt = { key: 1 }, _t = {
  key: 1,
  class: "bili-comment-sub-list"
}, yt = { class: "bili-comment-sub-uname" }, vt = { class: "bili-comment-sub-more" }, ft = ["disabled", "onClick"], gt = ["disabled", "onClick"], kt = ["onClick"], Ct = { class: "bili-theater-comments-more" }, xt = ["hidden"], St = ["hidden"], Rt = { class: "bili-srt-head" }, Lt = { class: "bili-srt-meta" }, Bt = {
  id: "bili-srt-count",
  class: "muted small"
}, Tt = {
  id: "bili-srt-list",
  class: "bili-srt-list",
  tabindex: "0"
}, wt = {
  key: 0,
  class: "muted small bili-srt-placeholder",
  style: { padding: "12px 6px" }
}, It = ["data-from", "data-to", "onClick"], Mt = { class: "bili-srt-time muted" }, zt = { class: "bili-srt-text" }, At = /* @__PURE__ */ I({
  __name: "BiliTheaterDialog",
  setup(Nt) {
    const i = a.state, _ = z(null);
    Q(i, _, () => a.playbackFailed());
    const C = A(() => i.acceptQualities.map((m) => ({
      value: m.qn,
      label: m.label
    })));
    function x() {
      a.close();
    }
    function y() {
      a.toggleSrt();
    }
    function S() {
      a.togglePlayerMode();
    }
    function R(m) {
      a.switchQuality(Number(m));
    }
    function v(m) {
      a.setSort(m);
    }
    function L() {
      a.loadMoreComments();
    }
    function B() {
      a.analyzeSrtWithAi();
    }
    function T() {
      a.copySrt();
    }
    function w(m) {
      a.seekSrt(m);
    }
    return (m, d) => (o(), l("dialog", {
      id: "bili-theater-dialog",
      class: "bili-theater-dialog",
      open: s(i).isOpen || void 0
    }, [
      t("header", E, [
        t("div", F, [
          t("button", {
            id: "bili-theater-srt-toggle",
            class: "bili-theater-btn bili-theater-srt-toggle-btn",
            type: "button",
            title: "展开/收起字幕抽屉面板 (快捷键 S)",
            onClick: y
          }, " 📝 字幕 "),
          d[2] || (d[2] = t("span", { class: "bili-theater-badge" }, "本地播放", -1)),
          t("h3", q, n(s(i).title), 1),
          t("span", O, n(s(i).author), 1)
        ]),
        t("div", P, [
          !s(i).useIframe && s(i).acceptQualities.length ? (o(), M(V, {
            key: 0,
            class: "bili-theater-quality-select",
            "model-value": s(i).currentQuality,
            options: C.value,
            size: "sm",
            style: { width: "105px" },
            onChange: R
          }, null, 8, ["model-value", "options"])) : c("", !0),
          s(i).canDirectPlay ? (o(), l("button", {
            key: 1,
            class: "bili-theater-btn",
            type: "button",
            title: s(i).useIframe ? "切换至原生 HTML5 直链播放器" : "切换至官方 iframe 内嵌播放器",
            onClick: S
          }, n(s(i).useIframe ? "直链播放" : "官方内嵌"), 9, H)) : c("", !0),
          t("a", {
            id: "bili-theater-open-bili",
            class: "bili-theater-btn",
            target: "_blank",
            rel: "noreferrer",
            title: "在 B站 网页中打开",
            href: s(i).openBiliUrl || void 0
          }, " B站播放 ↗ ", 8, j),
          t("button", {
            id: "bili-theater-close",
            class: "bili-theater-btn close",
            type: "button",
            title: "关闭 (Esc / Q)",
            "aria-label": "关闭",
            onClick: x
          }, [
            h(N, {
              name: "close",
              size: 14
            })
          ])
        ])
      ]),
      t("div", U, [
        t("div", W, [
          t("div", G, [
            t("video", {
              id: "bili-theater-video",
              ref_key: "videoRef",
              ref: _,
              class: "bili-theater-video",
              controls: "",
              autoplay: "",
              playsinline: "",
              preload: "metadata",
              src: s(i).videoSrc || void 0,
              poster: s(i).cover || void 0,
              hidden: s(i).useIframe
            }, null, 8, J),
            t("iframe", {
              id: "bili-theater-iframe",
              class: "bili-theater-iframe",
              allowfullscreen: "true",
              allow: "autoplay; fullscreen; encrypted-media",
              src: s(i).iframeSrc || void 0,
              hidden: !s(i).useIframe
            }, null, 8, K)
          ]),
          t("div", X, [
            t("div", Y, [
              t("div", Z, [
                d[3] || (d[3] = t("strong", null, "💬 评论区", -1)),
                t("span", tt, n(s(i).commentsCountText), 1)
              ]),
              t("div", et, [
                t("button", {
                  type: "button",
                  class: f(["bili-comments-sort-btn", { active: s(i).commentsSort === 1 }]),
                  "data-sort": "1",
                  onClick: d[0] || (d[0] = (e) => v(1))
                }, " 按热度 ", 2),
                t("button", {
                  type: "button",
                  class: f(["bili-comments-sort-btn", { active: s(i).commentsSort === 0 }]),
                  "data-sort": "0",
                  onClick: d[1] || (d[1] = (e) => v(0))
                }, " 按最新 ", 2)
              ])
            ]),
            t("div", st, [
              s(i).commentsLoading && !s(i).comments.length ? (o(), l("p", it, "正在加载评论…")) : s(i).commentsStatus && !s(i).comments.length ? (o(), l("p", ot, n(s(i).commentsStatus), 1)) : c("", !0),
              (o(!0), l(u, null, b(s(i).comments, (e) => (o(), l("div", {
                key: e.id,
                class: "bili-theater-comment-item"
              }, [
                e.avatar ? (o(), l("img", {
                  key: 0,
                  class: "bili-theater-comment-avatar",
                  src: e.avatar,
                  alt: "",
                  loading: "lazy"
                }, null, 8, lt)) : c("", !0),
                t("div", nt, [
                  t("div", at, [
                    g(n(e.userName) + " ", 1),
                    e.level ? (o(), l("small", rt, "LV" + n(e.level), 1)) : c("", !0)
                  ]),
                  t("div", dt, [
                    h(k, {
                      text: e.message,
                      emotes: e.emotes,
                      mentions: e.mentions
                    }, null, 8, ["text", "emotes", "mentions"])
                  ]),
                  e.pictures?.length ? (o(), l("div", ct, [
                    (o(!0), l(u, null, b(e.pictures, (r) => (o(), l("a", {
                      key: r,
                      href: r,
                      target: "_blank",
                      rel: "noreferrer"
                    }, [
                      t("img", {
                        src: r,
                        alt: "评论图片",
                        loading: "lazy",
                        referrerpolicy: "no-referrer"
                      }, null, 8, ut)
                    ], 8, mt))), 128))
                  ])) : c("", !0),
                  t("div", bt, [
                    t("span", null, n(e.timeStr || ""), 1),
                    e.likeCount ? (o(), l("span", ht, "👍 " + n(e.likeCount), 1)) : c("", !0),
                    e.replyCount ? (o(), l("span", pt, "💬 " + n(e.replyCount), 1)) : c("", !0)
                  ]),
                  e.replies?.length ? (o(), l("div", _t, [
                    (o(!0), l(u, null, b(e.replies, (r) => (o(), l("div", {
                      key: r.id,
                      class: "bili-comment-sub-item"
                    }, [
                      t("strong", yt, n(r.userName) + ":", 1),
                      d[4] || (d[4] = g()),
                      h(k, {
                        text: r.message,
                        emotes: r.emotes,
                        mentions: r.mentions
                      }, null, 8, ["text", "emotes", "mentions"])
                    ]))), 128)),
                    t("div", vt, [
                      !e.subRepliesExpanded && (e.replyCount || 0) > e.replies.length ? (o(), l(u, { key: 0 }, [
                        t("span", null, "共 " + n(e.replyCount) + " 条回复，", 1),
                        t("button", {
                          type: "button",
                          class: "bili-comment-sub-expand-btn",
                          disabled: e.subRepliesLoading,
                          onClick: p((r) => s(a).expandSubReplies(e.id), ["stop"])
                        }, n(e.subRepliesLoading ? "正在加载回复…" : "点击查看 ›"), 9, ft)
                      ], 64)) : e.subRepliesExpanded ? (o(), l(u, { key: 1 }, [
                        e.subRepliesHasMore ? (o(), l("button", {
                          key: 0,
                          type: "button",
                          class: "bili-comment-sub-expand-btn",
                          disabled: e.subRepliesLoading,
                          onClick: p((r) => s(a).expandSubReplies(e.id), ["stop"])
                        }, n(e.subRepliesLoading ? "正在加载更多…" : "加载更多回复 ›"), 9, gt)) : c("", !0),
                        t("button", {
                          type: "button",
                          class: "bili-comment-sub-collapse-btn",
                          onClick: p((r) => s(a).collapseSubReplies(e.id), ["stop"])
                        }, " 收起 ▴ ", 8, kt)
                      ], 64)) : c("", !0)
                    ])
                  ])) : c("", !0)
                ])
              ]))), 128))
            ]),
            t("div", Ct, [
              t("button", {
                id: "bili-theater-comments-more",
                class: "bili-theater-load-more",
                type: "button",
                hidden: !s(i).hasMoreComments,
                onClick: L
              }, " 加载更多评论 ", 8, xt)
            ])
          ])
        ]),
        t("aside", {
          id: "bili-theater-srt-drawer",
          class: "bili-theater-srt-drawer",
          hidden: !s(i).srtDrawerOpen
        }, [
          t("div", Rt, [
            t("div", Lt, [
              d[5] || (d[5] = t("strong", { class: "bili-srt-title" }, "📝 视频字幕 (SRT)", -1)),
              t("span", Bt, n(s(i).srtCountText), 1)
            ]),
            t("div", { class: "bili-srt-actions" }, [
              t("button", {
                id: "bili-srt-ai",
                class: "bili-theater-btn",
                type: "button",
                title: "把字幕填入 AI 草稿，发送前不会上传",
                onClick: B
              }, " ✦ AI 分析 "),
              t("button", {
                id: "bili-srt-copy",
                class: "bili-theater-btn",
                type: "button",
                title: "复制纯文本字幕",
                onClick: T
              }, " 📋 复制 "),
              t("button", {
                id: "bili-srt-close",
                class: "bili-theater-btn close",
                type: "button",
                title: "收起字幕面板",
                onClick: y
              }, " ✕ ")
            ])
          ]),
          t("div", Tt, [
            !s(i).srtLines.length && !s(i).srtLoading ? (o(), l("p", wt, " 点击左上方“📝 字幕”即可获取该视频的字幕稿… ")) : c("", !0),
            (o(!0), l(u, null, b(s(i).srtLines, (e) => (o(), l("div", {
              key: e.id,
              class: "bili-srt-line",
              "data-from": e.from,
              "data-to": e.to,
              onClick: (r) => w(e.from)
            }, [
              t("span", Mt, n(Math.floor(e.from)) + "s", 1),
              t("span", zt, n(e.content), 1)
            ], 8, It))), 128))
          ])
        ], 8, St)
      ])
    ], 8, D));
  }
}), Ot = /* @__PURE__ */ $(At, [["__scopeId", "data-v-c9ab1866"]]);
export {
  Ot as default
};
