import { d as m, u as o, b as a, e as n, f as t, t as i, n as h, F as b, l as g, m as v, A as y, p as _, j as k, x as C } from "./vendor-vue-F3c1IavX.js";
import { biliMiniPlayerController as x } from "./mini-player-store-BtXQAXvN.js";
import { W as e, X as f } from "./main-B6DaGBvP.js";
import { _ as P } from "./_plugin-vue_export-helper-BHnenOGm.js";
const B = ["onKeydown"], U = { class: "fo-up-preview-head" }, z = ["src"], F = { class: "fo-up-preview-meta" }, K = { class: "fo-up-preview-name-row" }, $ = ["href"], E = ["disabled"], V = { class: "fo-up-preview-sign" }, M = { class: "fo-up-preview-videos" }, S = {
  key: 0,
  class: "fo-up-preview-loading"
}, A = {
  key: 1,
  class: "fo-up-preview-empty"
}, D = {
  key: 2,
  class: "fo-up-preview-empty"
}, N = ["href", "title", "onClick"], j = ["src"], I = {
  key: 0,
  class: "fo-bili-duration"
}, L = { class: "fo-up-preview-video-info" }, W = ["href", "title", "onClick"], X = { class: "fo-up-preview-video-meta" }, q = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%2394a3b8'%3E%3Cpath d='M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z'/%3E%3C/svg%3E", G = /* @__PURE__ */ m({
  __name: "BiliUpPreview",
  setup(H) {
    const r = C(!1);
    function w() {
      if (!e.submitting) {
        if (!e.followed) {
          r.value = !1, f.toggleFollow();
          return;
        }
        if (!r.value) {
          r.value = !0;
          return;
        }
        r.value = !1, f.toggleFollow();
      }
    }
    function c() {
      r.value = !1, f.close();
    }
    function d(p, s) {
      p.ctrlKey || p.metaKey || (p.preventDefault(), p.stopPropagation(), s.bvid ? (x.openVideo({
        bvid: s.bvid,
        title: s.title,
        cover: s.cover,
        author: e.name,
        authorFace: e.face,
        mid: e.mid,
        url: s.url
      }), c()) : s.url && s.url !== "#" && window.open(s.url, "_blank"));
    }
    return (p, s) => o(e).open ? (a(), n("div", {
      key: 0,
      class: "fo-up-preview-backdrop",
      onPointerdown: _(c, ["self"])
    }, [
      t("aside", {
        class: "fo-up-preview-popover",
        style: k({ left: `${o(e).left}px`, top: `${o(e).top}px` }),
        onKeydown: y(_(c, ["stop", "prevent"]), ["esc"])
      }, [
        t("div", U, [
          t("img", {
            class: "fo-up-preview-avatar",
            src: o(e).face || q,
            alt: "",
            referrerpolicy: "no-referrer"
          }, null, 8, z),
          t("div", F, [
            t("div", K, [
              t("a", {
                class: "fo-up-preview-name",
                href: `https://space.bilibili.com/${o(e).mid}`,
                target: "_blank",
                rel: "noreferrer"
              }, i(o(e).name), 9, $),
              t("button", {
                type: "button",
                class: h([
                  o(e).followed ? "fo-up-preview-unfollow" : "fo-up-preview-follow",
                  { "is-armed": r.value }
                ]),
                disabled: o(e).submitting,
                onClick: w
              }, i(o(e).submitting ? "处理中…" : r.value ? "确定取消？" : o(e).followed ? "取消关注" : "＋ 关注"), 11, E)
            ]),
            t("p", V, i(o(e).sign || "暂无个人简介"), 1)
          ]),
          t("button", {
            type: "button",
            class: "fo-up-preview-close",
            "aria-label": "关闭预览",
            onClick: c
          }, "✕")
        ]),
        s[1] || (s[1] = t("div", { class: "fo-up-preview-title-tag" }, "近期投稿视频（最新 2~3 个）", -1)),
        t("div", M, [
          o(e).loading ? (a(), n("div", S, [...s[0] || (s[0] = [
            t("i", null, null, -1),
            t("span", null, "正在读取近期投稿…", -1)
          ])])) : o(e).error ? (a(), n("p", A, i(o(e).error), 1)) : o(e).videos.length ? (a(!0), n(b, { key: 3 }, g(o(e).videos, (l) => (a(), n("article", {
            key: l.bvid,
            class: "fo-up-preview-video"
          }, [
            t("a", {
              class: "fo-up-preview-thumb",
              href: l.url,
              title: `就地播放「${l.title}」（Ctrl+点击在网页打开）`,
              onClick: (u) => d(u, l)
            }, [
              t("img", {
                src: l.cover,
                alt: "",
                loading: "lazy",
                referrerpolicy: "no-referrer"
              }, null, 8, j),
              l.duration ? (a(), n("span", I, i(l.duration), 1)) : v("", !0)
            ], 8, N),
            t("div", L, [
              t("a", {
                class: "fo-up-preview-video-title",
                href: l.url,
                title: `就地播放「${l.title}」（Ctrl+点击在网页打开）`,
                onClick: (u) => d(u, l)
              }, i(l.title), 9, W),
              t("div", X, [
                t("span", null, "▣ " + i(l.playCount), 1),
                t("span", null, i(l.published), 1)
              ])
            ])
          ]))), 128)) : (a(), n("p", D, "该 UP 主近期暂无视频动态"))
        ])
      ], 44, B)
    ], 32)) : v("", !0);
  }
}), T = /* @__PURE__ */ P(G, [["__scopeId", "data-v-bf6dab49"]]);
export {
  T as default
};
