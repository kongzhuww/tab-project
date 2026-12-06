import { d as Ge, w as j, o as Rt, e as o, f as l, F as R, p as re, I as ei, i as e, h as L, k as O, g as ke, t as n, m as S, s as k, u as r, j as Ie, l as g, x as N, b as Bt, y as Dt, v as Me, n as Lt, N as Ht, B as zt, q as _e, M as vi, A as bt } from "./vendor-vue-DOKIb4WN.js";
import { e as W, a as ze, c as be, g as Mt, h as f, d as ye, i as Se, f as pi, L as Tt, j as bi, k as fi } from "./up-group-manager-store-C2_LKebB.js";
import { biliMiniPlayerState as Ce, biliMiniPlayerController as ft } from "./mini-player-store-9Yqz3ewp.js";
import "./fullscreen-cards.store-CgLQgcUE.js";
import { u as gi } from "./useCardActivity-BUkUIkLY.js";
import { _ as ot, o as Et, t as z } from "./_plugin-vue_export-helper-ChBdJx0p.js";
import { b as gt } from "./bilibili.service-lHBSZER6.js";
import { d as mi, a as hi } from "./playback-sync-HNC0SXQ5.js";
import { B as at, e as Xt, a as Jt } from "./BiliRichText-Cx0YT-A1.js";
import { s as Ne } from "./subtitle-follow-CMrW8CCD.js";
import { a as yi } from "./image-viewer-store-BZBXDEuJ.js";
import { g as _i, s as ki } from "./cache-directory-CBBZXa5n.js";
import { a as ee, r as $i, b as Ci } from "./radio-player-CVaTsdZh.js";
import { u as wi, w as xi, x as Si, f as Mi, I as Ti } from "./drawer-store-DqG4xkyB.js";
import { biliMessagePanelState as Pi, biliMessagePanelController as Ii } from "./message-panel-store-D7p02c-P.js";
import { bilibiliChannelService as fe } from "./bilibili-channel.service-B2i5InwE.js";
import { n as Pt } from "./store-BB1cxibH.js";
import { u as Di } from "./workspace-wallpaper-Du8jvldo.js";
import { W as Li } from "./WorkspaceWallpaperLayer-zijPA7T1.js";
function Ri(V, c) {
  let v = 0, _ = V.length;
  for (; v < _; ) {
    const w = Math.floor((v + _) / 2);
    V[w].time < c ? v = w + 1 : _ = w;
  }
  return v;
}
function Bi(V, c, v) {
  const _ = [];
  let w = c;
  for (; w < V.length && V[w].time <= v; )
    v - V[w].time <= 1.2 && _.push(V[w]), w++;
  return { items: _, index: w };
}
const zi = ["onAnimationend"], Ei = ["aria-pressed"], Fi = /* @__PURE__ */ Ge({
  __name: "BiliSubscriptionDanmaku",
  props: {
    bvid: {},
    cid: {},
    video: {}
  },
  setup(V) {
    const c = V, v = k(!0), _ = k(!0), w = k([]);
    let a = [], I = 0, P = 0, y = 0, C = 0;
    const E = Array(8).fill(0);
    function F(A = 0) {
      w.value = [], E.fill(0), I = Ri(a, Math.max(0, A)), P = A;
    }
    function Y() {
      const A = c.video;
      if (!A || !v.value || !a.length) return;
      const te = A.currentTime;
      if (Math.abs(te - P) > 1.5) {
        F(te);
        return;
      }
      const G = Bi(a, I, te);
      I = G.index;
      const oe = performance.now(), ge = Math.max(3, Math.min(8, Math.floor(((A.parentElement?.clientHeight || 240) - 45) / 26)));
      for (const ie of G.items) {
        let le = 0;
        for (let m = 0; m < ge; m++) {
          if (E[m] <= oe) {
            le = m;
            break;
          }
          E[m] < E[le] && (le = m);
        }
        E[le] = oe + Math.max(1e3, ie.text.length * 110), w.value.push({ id: `${++C}`, text: ie.text, color: ie.color, top: le * 26 + 8, mode: ie.mode });
      }
      P = te;
    }
    function U() {
      F(c.video?.currentTime || 0);
    }
    function ce() {
      _.value = !1;
    }
    function ue() {
      _.value = !0;
    }
    function B(A) {
      w.value = w.value.filter((te) => te.id !== A);
    }
    function K() {
      v.value = !v.value, F(c.video?.currentTime || 0);
    }
    return j(() => [c.bvid, c.cid], async ([A, te], G, oe) => {
      const ge = ++y;
      if (oe(() => {
        y++;
      }), a = [], F(), !!A)
        try {
          const ie = te || (await gt.getVideoView(A))?.cid;
          if (!ie || ge !== y) return;
          const le = await gt.getVideoDanmaku(ie);
          if (ge !== y) return;
          a = le, F(c.video?.currentTime || 0);
        } catch (ie) {
          console.warn("[BiliSubscriptionDanmaku] 弹幕读取失败", ie);
        }
    }, { immediate: !0 }), j(() => c.video, (A, te, G) => {
      A && (_.value = A.paused, A.addEventListener("timeupdate", Y), A.addEventListener("seeked", U), A.addEventListener("play", ce), A.addEventListener("pause", ue), A.addEventListener("ended", ue), G(() => {
        A.removeEventListener("timeupdate", Y), A.removeEventListener("seeked", U), A.removeEventListener("play", ce), A.removeEventListener("pause", ue), A.removeEventListener("ended", ue);
      }));
    }, { immediate: !0 }), Rt(() => {
      y++;
    }), (A, te) => (o(), l(R, null, [
      re(e("div", {
        class: L(["bili-danmaku-stage", { "is-paused": _.value }]),
        "aria-hidden": "true"
      }, [
        (o(!0), l(R, null, O(w.value, (G) => (o(), l("div", {
          key: G.id,
          class: L(["bili-danmaku-bullet", { "is-top": G.mode === 5, "is-bottom": G.mode === 4 }]),
          style: ke({ top: `${G.top}px`, color: G.color, animationDuration: "5.5s" }),
          onAnimationend: (oe) => B(G.id)
        }, n(G.text), 47, zi))), 128))
      ], 2), [
        [ei, v.value]
      ]),
      e("button", {
        class: "bili-sub-danmaku-toggle",
        type: "button",
        "aria-pressed": v.value,
        onClick: S(K, ["stop"])
      }, " 弹幕 " + n(v.value ? "开" : "关"), 9, Ei)
    ], 64));
  }
});
function Ai(V) {
  return V.filter((c) => Array.isArray(c?.emote) && c.emote.length).map((c) => {
    const v = String(c.text || "B站表情");
    return {
      text: v,
      emote: c.emote.map((_) => ({
        text: String(_?.text || ""),
        url: String(_?.url || "").replace(/^http:/, "https:"),
        textOnly: v.includes("颜文字"),
        failed: !1
      })).filter((_) => _.text)
    };
  }).filter((c) => c.emote.length);
}
const Vi = { class: "bili-sub-transcript-column bili-sub-vue-transcript-column" }, Ui = { class: "bili-sub-article-wrap" }, Ni = {
  key: 0,
  class: "bili-sub-description-copy",
  title: "当前为放大简介视图"
}, Gi = {
  key: 0,
  class: "muted"
}, qi = {
  key: 0,
  class: "bili-sub-srt-list"
}, Wi = ["data-idx", "data-from", "data-to", "title", "onClick"], Oi = { class: "bili-sub-srt-time" }, Yi = { class: "bili-sub-srt-text" }, Ki = {
  key: 1,
  class: "bili-sub-no-transcript-wrap"
}, ji = {
  key: 0,
  class: "bili-sub-description-copy"
}, Hi = {
  key: 2,
  class: "bili-sub-vue-empty-hint"
}, Xi = /* @__PURE__ */ Ge({
  __name: "BiliSubscriptionTranscript",
  setup(V) {
    Rt(() => Ne.reset());
    const c = N(() => W.organizer), v = N(() => c.value.subscriptionChapters.length > 0 || c.value.subscriptionCues.length > 0);
    function _(w, a) {
      ze.dispatch(w, a);
    }
    return (w, a) => (o(), l("section", Vi, [
      e("article", Ui, [
        e("div", {
          class: "bili-sub-transcript-body",
          tabindex: "0",
          onWheelPassive: a[1] || (a[1] = //@ts-ignore
          (...I) => r(Ne).interact && r(Ne).interact(...I)),
          onPointerdown: a[2] || (a[2] = //@ts-ignore
          (...I) => r(Ne).pointerDown && r(Ne).pointerDown(...I)),
          onKeydown: a[3] || (a[3] = //@ts-ignore
          (...I) => r(Ne).keyDown && r(Ne).keyDown(...I))
        }, [
          c.value.showFullDescInRightPanel ? (o(), l("section", Ni, [
            e("header", null, [
              a[4] || (a[4] = e("h5", null, "视频简介", -1)),
              e("button", {
                type: "button",
                class: "bili-copy-desc-btn",
                title: "切回台词展示",
                onClick: a[0] || (a[0] = (I) => _("subscription-toggle-desc-panel"))
              }, "缩小简介")
            ]),
            (o(!0), l(R, null, O(c.value.subscriptionDescription, (I, P) => (o(), l("p", { key: P }, [
              Ie(at, { text: I }, null, 8, ["text"])
            ]))), 128)),
            c.value.subscriptionDescription.length ? g("", !0) : (o(), l("p", Gi, "该视频暂无可用的文字简介。"))
          ])) : (o(), l(R, { key: 1 }, [
            c.value.subscriptionCues.length ? (o(), l("div", qi, [
              (o(!0), l(R, null, O(c.value.subscriptionCues, (I) => (o(), l("button", {
                key: `${I.from}:${I.index}`,
                type: "button",
                class: "bili-sub-srt-row",
                "data-idx": I.index,
                "data-from": I.from,
                "data-to": I.to,
                title: `点击跳转至 ${I.timeText}`,
                onClick: (P) => _("subscription-seek", { from: I.from, index: I.index, mode: "lyrics" })
              }, [
                e("span", Oi, n(I.timeText), 1),
                e("span", Yi, n(I.content), 1)
              ], 8, Wi))), 128))
            ])) : (o(), l("div", Ki, [
              e("div", {
                class: L(["bili-sub-no-transcript-box", { compact: c.value.subscriptionDescription.length > 0 }])
              }, [...a[5] || (a[5] = [
                e("div", { class: "bili-sub-no-transcript-icon" }, "🎙️", -1),
                e("h5", null, "暂无实时台词字幕", -1),
                e("p", { class: "muted" }, "当前视频未提供 CC / AI 字幕，可在下方查看简介或直接观看视频与评论。", -1)
              ])], 2),
              c.value.subscriptionDescription.length ? (o(), l("section", ji, [
                a[6] || (a[6] = e("header", null, [
                  e("h5", null, "视频简介")
                ], -1)),
                (o(!0), l(R, null, O(c.value.subscriptionDescription, (I, P) => (o(), l("p", { key: P }, [
                  Ie(at, { text: I }, null, 8, ["text"])
                ]))), 128))
              ])) : g("", !0)
            ]))
          ], 64)),
          !c.value.showFullDescInRightPanel && !v.value && !c.value.subscriptionDescription.length ? (o(), l("p", Hi, "字幕不可用时仍可在左侧播放和查看评论。")) : g("", !0)
        ], 32)
      ])
    ]));
  }
}), Ji = /* @__PURE__ */ ot(Xi, [["__scopeId", "data-v-7f189afb"]]), Qi = {
  key: 0,
  class: "bili-sub-layout bili-sub-vue-layout"
}, Zi = { class: "bili-sub-player-column" }, eo = { class: "bili-sub-sticky-player" }, to = { class: "bili-sub-player-card" }, io = { class: "bili-sub-video-box" }, oo = ["poster", "hidden"], lo = ["src"], so = {
  key: 2,
  class: "bili-sub-video-loading"
}, no = { class: "bili-sub-video-meta" }, ao = { class: "bili-sub-video-meta-actions" }, ro = ["title"], uo = { class: "bili-sub-meta-stats" }, co = { class: "bili-sub-meta-desc" }, vo = { class: "bili-sub-comments-column" }, po = {
  class: "bili-sub-comments-section bili-sub-comments-panel",
  id: "bili-sub-comments-section"
}, bo = { class: "bili-mini-comments-head" }, fo = { class: "bili-mini-comments-meta" }, go = { class: "bili-mini-comments-count bili-sub-comments-count" }, mo = { class: "bili-sub-comments-head-right" }, ho = { class: "bili-mini-comments-sort" }, yo = { class: "bili-sub-comment-composer" }, _o = ["disabled"], ko = {
  key: 0,
  class: "bili-sub-emote-picker"
}, $o = {
  key: 0,
  class: "fo-bili-loading"
}, Co = { key: 1 }, wo = ["title", "onClick"], xo = ["src", "alt", "onError"], So = { key: 1 }, Mo = { class: "bili-mini-comments-body bili-sub-comments-body" }, To = {
  key: 0,
  class: "muted small",
  style: { "text-align": "center", padding: "16px 0" }
}, Po = {
  key: 1,
  class: "muted small",
  style: { "text-align": "center", padding: "16px 0" }
}, Io = ["src"], Do = { class: "bili-comment-main" }, Lo = { class: "bili-comment-user-row" }, Ro = { class: "bili-comment-uname" }, Bo = {
  key: 0,
  class: "bili-comment-level"
}, zo = { class: "bili-comment-time" }, Eo = { class: "bili-comment-text" }, Fo = {
  key: 0,
  class: "bili-comment-pictures"
}, Ao = ["href", "onClick"], Vo = ["src"], Uo = { class: "bili-comment-actions" }, No = { key: 0 }, Go = { key: 1 }, qo = {
  key: 1,
  class: "bili-comment-sub-list"
}, Wo = { class: "bili-comment-sub-uname" }, Oo = { class: "bili-comment-sub-more" }, Yo = ["disabled", "onClick"], Ko = ["disabled", "onClick"], jo = ["onClick"], Ho = { class: "bili-sub-comments-infinite-trigger" }, Xo = {
  key: 0,
  class: "muted small",
  style: { "text-align": "center", padding: "12px 0" }
}, Jo = {
  key: 1,
  class: "muted small",
  style: { "text-align": "center", padding: "12px 0", opacity: "0.6" }
}, Qo = {
  key: 1,
  class: "fo-bili-empty"
}, Zo = /* @__PURE__ */ Ge({
  __name: "BiliSubscriptionPlayer",
  setup(V) {
    const c = N(() => W.organizer.subscriptionCurrent), v = k(null), _ = k(!1), w = k(!1), a = k(""), I = k(null), P = k(""), y = k(1), C = k(1), E = k([]), F = k("0 条"), Y = k(!1), U = k(!1), ce = k(""), ue = k(!1), B = k(""), K = k(null), A = k(!1), te = k(""), G = k(!1), oe = k(!1), ge = k(!1), ie = k([]);
    let le = null, m = null;
    function ae(M, h = !1) {
      te.value = M, G.value = h, le && clearTimeout(le), le = setTimeout(() => {
        te.value = "";
      }, 3500);
    }
    function me() {
      ze.dispatch("subscription-open-player");
    }
    function de() {
      ze.dispatch("subscription-toggle-desc-panel");
    }
    function $e() {
      ze.dispatch(
        W.organizer.showFullDescInRightPanel ? "subscription-copy-description" : "subscription-copy-script"
      );
    }
    function Ee() {
      ze.dispatch("organizer-open");
    }
    function Ye(M) {
      const h = M.currentTarget;
      h && h.scrollHeight - h.scrollTop - h.clientHeight < 180 && !U.value && ue.value && qe();
    }
    function Ke(M, h) {
      const p = M[h];
      p && yi.open(p, c.value?.title ? `${c.value.title} · 评论图片` : "评论图片");
    }
    function je(M) {
      if (!M) return "";
      const h = new Date(M * 1e3), p = /* @__PURE__ */ new Date(), T = Math.floor((p.getTime() - h.getTime()) / 1e3);
      if (T < 60) return "刚刚";
      if (T < 3600) return `${Math.floor(T / 60)} 分钟前`;
      if (T < 86400) return `${Math.floor(T / 3600)} 小时前`;
      const q = h.getFullYear(), H = String(h.getMonth() + 1).padStart(2, "0"), X = String(h.getDate()).padStart(2, "0");
      return q === p.getFullYear() ? `${H}-${X}` : `${q}-${H}-${X}`;
    }
    function $(M) {
      return M ? M >= 1e4 ? (M / 1e4).toFixed(1).replace(/\.0$/, "") + "万" : String(M) : "0";
    }
    async function u(M = !1) {
      if (P.value) {
        M ? U.value = !0 : (Y.value = !0, ce.value = "");
        try {
          const h = `https://api.bilibili.com/x/v2/reply?type=1&oid=${P.value}&pn=${C.value}&ps=20&sort=${y.value}`, T = await (await fetch(h, { credentials: "include" })).json();
          if (T?.code !== 0 || !T?.data) {
            M || (ce.value = T?.message || "评论加载失败或该视频已关闭评论", E.value = []), ue.value = !1;
            return;
          }
          const q = T.data, H = q.page?.count || 0;
          F.value = `${$(H)} 条`;
          const Ve = (Array.isArray(q.replies) ? q.replies : []).map((J) => {
            const Ue = Xt(J.content), Xe = Jt(J.content), Je = String(J.content?.message || ""), Qe = Array.isArray(J.content?.pictures) ? J.content.pictures.map((ve) => String(ve?.img_src || ve).replace(/^http:/, "https:")).filter(Boolean) : [], Ze = Array.isArray(J.replies) ? J.replies.map((ve) => ({
              id: ve.rpid || Math.random(),
              userName: ve.member?.uname || "B站用户",
              message: String(ve.content?.message || ""),
              emotes: Xt(ve.content),
              mentions: Jt(ve.content)
            })) : [];
            return {
              id: J.rpid || Math.random(),
              userName: J.member?.uname || "B站用户",
              avatar: String(J.member?.avatar || "").replace(/^http:/, "https:"),
              level: Number(J.member?.level_info?.current_level || 0),
              message: Je,
              emotes: Ue,
              mentions: Xe,
              timeStr: je(J.ctime),
              likeCount: Number(J.like || 0),
              replyCount: Number(J.rcount || 0),
              pictures: Qe,
              replies: Ze
            };
          });
          M ? E.value = [...E.value, ...Ve] : E.value = Ve, ue.value = E.value.length < H;
        } catch (h) {
          M || (ce.value = h?.message || "网络异常，未能加载评论");
        } finally {
          Y.value = !1, U.value = !1;
        }
      }
    }
    async function b(M) {
      const h = E.value.find((p) => String(p.id) === String(M));
      if (!(!h || h.subRepliesLoading || !P.value)) {
        h.subRepliesPage ? h.subRepliesPage++ : h.subRepliesPage = 1, h.subRepliesLoading = !0, h.subRepliesExpanded = !0;
        try {
          const p = await gt.getSubReplies(P.value, M, h.subRepliesPage, 10), T = (p.replies || []).map((X) => ({
            id: String(X.rpid),
            userName: X.uname,
            message: X.message,
            emotes: X.emotes,
            mentions: X.mentions
          })), q = new Set((h.replies || []).map((X) => String(X.id))), H = T.filter((X) => !q.has(String(X.id)));
          h.replies = [...h.replies || [], ...H], h.subRepliesHasMore = p.hasMore;
        } catch {
          ae("子回复加载失败", !0);
        } finally {
          h.subRepliesLoading = !1;
        }
      }
    }
    function D(M) {
      const h = E.value.find((p) => String(p.id) === String(M));
      h && (h.subRepliesExpanded = !1);
    }
    function se(M) {
      y.value !== M && (y.value = M, C.value = 1, u(!1));
    }
    function qe() {
      U.value || !ue.value || (C.value += 1, u(!0));
    }
    async function He() {
      if (oe.value = !oe.value, oe.value && !ie.value.length && !ge.value) {
        ge.value = !0;
        try {
          const h = await (await fetch("https://api.bilibili.com/x/emote/user/panel/web?business=reply", { credentials: "include" })).json();
          h?.code === 0 && Array.isArray(h?.data?.packages) && (ie.value = Ai(h.data.packages));
        } catch {
        } finally {
          ge.value = !1;
        }
      }
    }
    function De(M) {
      const h = K.value;
      if (!h)
        B.value += M;
      else {
        const p = h.selectionStart ?? h.value.length, T = h.selectionEnd ?? p;
        B.value = B.value.slice(0, p) + M + B.value.slice(T), Lt(() => {
          h.focus();
          const q = p + M.length;
          h.setSelectionRange(q, q);
        });
      }
      oe.value = !1;
    }
    async function Fe() {
      const M = B.value.trim();
      if (!M) {
        ae("请输入评论内容", !0);
        return;
      }
      if (!P.value) {
        ae("未能识别视频 ID，无法发表评论", !0);
        return;
      }
      const h = window.getBiliJct;
      let p = "";
      if (typeof h == "function")
        p = await h();
      else
        try {
          p = (await window.chrome?.cookies?.get?.({ url: "https://api.bilibili.com", name: "bili_jct" }))?.value || "";
        } catch {
          p = "";
        }
      if (!p) {
        ae("未检测到 B站 登录态，请先登录 bilibili.com", !0);
        return;
      }
      A.value = !0;
      try {
        const T = new URLSearchParams({
          oid: String(P.value),
          type: "1",
          message: M,
          plat: "1",
          csrf: p,
          csrf_token: p
        }), H = await (await fetch("https://api.bilibili.com/x/v2/reply/add", {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Accept: "application/json"
          },
          body: T.toString()
        })).json();
        H?.code === 0 ? (B.value = "", ae("✓ 评论发表成功！", !1), C.value = 1, u(!1)) : ae(`❌ 发送失败：${H?.message || H?.code}`, !0);
      } catch (T) {
        ae(`❌ 发送出错：${T?.message || "网络异常"}`, !0);
      } finally {
        A.value = !1;
      }
    }
    async function Te(M) {
      if (!M?.bvid) return;
      if (typeof document < "u" && (document.querySelectorAll("video, audio").forEach((p) => {
        if (p !== v.value && !p.paused)
          try {
            p.pause();
          } catch {
          }
      }), document.querySelectorAll(".bili-mini-player video, #bili-theater-video, #bili-radio-audio").forEach((p) => {
        try {
          p.pause();
        } catch {
        }
      })), v.value && !v.value.paused)
        try {
          v.value.pause();
        } catch {
        }
      _.value = !0, w.value = !1, a.value = "", I.value = null, Ae = null;
      let h = M.aid;
      if (!h)
        try {
          const T = await (await fetch(`https://api.bilibili.com/x/web-interface/view?bvid=${M.bvid}`, { credentials: "include" })).json();
          T?.data?.aid && (h = T.data.aid);
        } catch {
        }
      if (c.value?.bvid === M.bvid) {
        P.value = h || "", C.value = 1, u(!1);
        try {
          const p = await gt.resolvePlayStream(M);
          if (c.value?.bvid !== M.bvid) return;
          if (p?.sources?.length) {
            I.value = p.cid, v.value && (typeof document < "u" && document.querySelectorAll(".bili-mini-player video, #bili-theater-video, #bili-radio-audio").forEach((T) => {
              try {
                T.pause();
              } catch {
              }
            }), v.value.src = p.sources[0], v.value.play().catch(() => {
            }), hi({ bvid: M.bvid, title: M.title, cover: M.cover }, v.value)), _.value = !1;
            return;
          }
        } catch (p) {
          console.warn("[BiliSubscriptionPlayer] 本地视频流解析失败，使用 iframe 备用:", p);
        }
        c.value?.bvid === M.bvid && (w.value = !0, a.value = `https://player.bilibili.com/player.html?bvid=${encodeURIComponent(M.bvid)}&autoplay=1&danmaku=1`, _.value = !1);
      }
    }
    let Ae = null;
    function ne() {
      if (!v.value) return;
      const M = v.value.currentTime, h = document.querySelectorAll(".bili-sub-srt-row");
      let p = !1, T = null;
      for (let q = h.length - 1; q >= 0; q--) {
        const H = h[q], X = Number(H.getAttribute("data-from") || 0);
        !p && M >= X ? (H.classList.add("active"), p = !0, T = H) : H.classList.remove("active");
      }
      T && T !== Ae && (Ae = T, Ne.follow());
    }
    function we() {
      ne();
    }
    function he() {
      ne();
    }
    return j(
      () => c.value?.bvid,
      () => {
        c.value && Te(c.value);
      },
      { immediate: !0 }
    ), Bt(() => {
      m = ze.onAction((M, h) => {
        if (M === "subscription-seek") {
          const p = Number(h?.from);
          v.value && Number.isFinite(p) && (v.value.currentTime = Math.max(0, p - 0.1), v.value.play().catch(() => {
          }));
        }
      });
    }), Rt(() => {
      if (v.value) {
        mi(v.value);
        try {
          v.value.pause(), v.value.src = "", v.value.load();
        } catch {
        }
      }
      m && m(), le && clearTimeout(le);
    }), (M, h) => c.value ? (o(), l("div", Qi, [
      e("aside", Zi, [
        e("div", eo, [
          e("div", to, [
            e("div", {
              class: "bili-sub-vue-comment-handoff",
              hidden: "",
              style: { display: "none !important" }
            }, [
              h[4] || (h[4] = e("strong", null, "播放器与评论区已统一到 Vue 本地影院", -1)),
              e("button", {
                type: "button",
                onClick: me
              }, "打开播放器与评论区")
            ]),
            e("div", io, [
              e("video", {
                ref_key: "videoRef",
                ref: v,
                class: "bili-sub-native-video",
                controls: "",
                playsinline: "",
                poster: c.value.cover,
                hidden: w.value,
                onTimeupdate: ne,
                onSeeked: we,
                onPlay: he
              }, null, 40, oo),
              !w.value && !_.value ? (o(), Dt(Fi, {
                key: 0,
                bvid: c.value.bvid,
                cid: I.value,
                video: v.value
              }, null, 8, ["bvid", "cid", "video"])) : g("", !0),
              w.value ? (o(), l("iframe", {
                key: 1,
                class: "bili-sub-native-iframe",
                allowfullscreen: "true",
                allow: "autoplay; fullscreen",
                src: a.value
              }, null, 8, lo)) : g("", !0),
              _.value ? (o(), l("div", so, [...h[5] || (h[5] = [
                e("i", null, null, -1),
                e("span", null, "正在解析登录高清视频流…", -1)
              ])])) : g("", !0)
            ]),
            e("div", no, [
              e("div", ao, [
                e("button", {
                  type: "button",
                  class: "bili-copy-desc-btn",
                  onClick: $e
                }, n(r(W).organizer.showFullDescInRightPanel ? "复制简介" : "复制稿子"), 1),
                e("button", {
                  type: "button",
                  class: "bili-copy-desc-btn",
                  title: r(W).organizer.showFullDescInRightPanel ? "切回台词展示" : "展开完整视频简介",
                  onClick: de
                }, n(r(W).organizer.showFullDescInRightPanel ? "缩小简介" : "放大简介"), 9, ro)
              ]),
              e("h4", null, n(c.value.title), 1),
              e("div", uo, [
                e("span", null, "▣ 播放: " + n(c.value.playCount), 1),
                e("span", null, "💬 弹幕: " + n(c.value.danmakuCount), 1),
                e("span", null, "⏱ " + n(c.value.duration), 1)
              ]),
              e("p", co, [
                Ie(at, {
                  text: c.value.description || "暂无简介"
                }, null, 8, ["text"])
              ])
            ]),
            Ie(Ji, { class: "bili-sub-inline-transcript" })
          ])
        ])
      ]),
      e("section", vo, [
        e("div", po, [
          e("div", bo, [
            e("div", fo, [
              h[6] || (h[6] = e("span", null, "💬 评论", -1)),
              e("span", go, n(F.value), 1)
            ]),
            e("div", mo, [
              e("div", ho, [
                e("button", {
                  type: "button",
                  class: L(["bili-mini-sort-btn", { active: y.value === 1 }]),
                  onClick: h[0] || (h[0] = (p) => se(1))
                }, "按热度", 2),
                e("button", {
                  type: "button",
                  class: L(["bili-mini-sort-btn", { active: y.value === 0 }]),
                  onClick: h[1] || (h[1] = (p) => se(0))
                }, "按时间", 2)
              ]),
              e("button", {
                type: "button",
                class: "bili-sub-close-btn",
                title: "退出全屏返回",
                "aria-label": "关闭全屏播放",
                onClick: Ee
              }, "✕")
            ])
          ]),
          e("div", yo, [
            e("button", {
              type: "button",
              class: L(["bili-sub-emote-button", { on: oe.value }]),
              title: "选择 B站 表情",
              onClick: He
            }, "☺", 2),
            re(e("input", {
              ref_key: "commentInputRef",
              ref: K,
              "onUpdate:modelValue": h[2] || (h[2] = (p) => B.value = p),
              type: "text",
              class: "bili-sub-comment-input",
              placeholder: "发一条友善的评论吧…（Enter 发送）",
              maxlength: "500",
              onKeydown: h[3] || (h[3] = (p) => r(Et)(p, Fe))
            }, null, 544), [
              [Me, B.value]
            ]),
            e("button", {
              type: "button",
              class: "bili-sub-comment-send-btn",
              disabled: A.value || !B.value.trim(),
              onClick: Fe
            }, n(A.value ? "发送中…" : "发送"), 9, _o)
          ]),
          oe.value ? (o(), l("div", ko, [
            ge.value ? (o(), l("div", $o, [...h[7] || (h[7] = [
              e("i", null, null, -1),
              e("span", null, "正在读取 B站 表情包…", -1)
            ])])) : (o(), l("div", Co, [
              (o(!0), l(R, null, O(ie.value, (p) => (o(), l("section", {
                key: p.text,
                class: "bili-sub-emote-group"
              }, [
                e("h5", null, n(p.text || "B站表情"), 1),
                e("div", {
                  class: L({ "bili-sub-text-emotes": p.text.includes("颜文字") })
                }, [
                  (o(!0), l(R, null, O(p.emote, (T) => (o(), l("button", {
                    key: T.text,
                    type: "button",
                    class: "bili-sub-emote-item",
                    title: T.text,
                    onClick: (q) => De(T.text)
                  }, [
                    T.url && !T.textOnly && !T.failed ? (o(), l("img", {
                      key: 0,
                      src: T.url,
                      alt: T.text,
                      referrerpolicy: "no-referrer",
                      onError: (q) => T.failed = !0
                    }, null, 40, xo)) : (o(), l("span", So, n(T.text), 1))
                  ], 8, wo))), 128))
                ], 2)
              ]))), 128))
            ]))
          ])) : g("", !0),
          te.value ? (o(), l("div", {
            key: 1,
            class: L(["bili-sub-comment-tip", { error: G.value }])
          }, n(te.value), 3)) : g("", !0),
          e("div", {
            class: "bili-sub-scroll-stage bili-sub-comments-scroll",
            onScrollPassive: Ye
          }, [
            e("div", Mo, [
              Y.value && !E.value.length ? (o(), l("p", To, "正在加载评论…")) : ce.value && !E.value.length ? (o(), l("p", Po, n(ce.value), 1)) : g("", !0),
              (o(!0), l(R, null, O(E.value, (p) => (o(), l("div", {
                key: p.id,
                class: "bili-comment-item"
              }, [
                e("img", {
                  class: "bili-comment-avatar",
                  src: p.avatar,
                  alt: "",
                  loading: "lazy",
                  referrerpolicy: "no-referrer"
                }, null, 8, Io),
                e("div", Do, [
                  e("div", Lo, [
                    e("span", Ro, n(p.userName), 1),
                    p.level ? (o(), l("span", Bo, "LV" + n(p.level), 1)) : g("", !0),
                    e("span", zo, n(p.timeStr), 1)
                  ]),
                  e("div", Eo, [
                    Ie(at, {
                      text: p.message,
                      emotes: p.emotes,
                      mentions: p.mentions
                    }, null, 8, ["text", "emotes", "mentions"])
                  ]),
                  p.pictures?.length ? (o(), l("div", Fo, [
                    (o(!0), l(R, null, O(p.pictures, (T, q) => (o(), l("a", {
                      key: q,
                      class: "bili-comment-pic-link",
                      href: T,
                      onClick: S((H) => Ke(p.pictures, q), ["stop", "prevent"])
                    }, [
                      e("img", {
                        class: "bili-comment-pic",
                        src: T,
                        alt: "评论图片",
                        loading: "lazy",
                        referrerpolicy: "no-referrer"
                      }, null, 8, Vo)
                    ], 8, Ao))), 128))
                  ])) : g("", !0),
                  e("div", Uo, [
                    p.likeCount ? (o(), l("span", No, "👍 " + n(p.likeCount), 1)) : g("", !0),
                    p.replyCount ? (o(), l("span", Go, "💬 " + n(p.replyCount), 1)) : g("", !0)
                  ]),
                  p.replies?.length ? (o(), l("div", qo, [
                    (o(!0), l(R, null, O(p.replies, (T) => (o(), l("div", {
                      key: T.id,
                      class: "bili-comment-sub-item"
                    }, [
                      e("span", Wo, n(T.userName) + ":", 1),
                      Ie(at, {
                        text: T.message,
                        emotes: T.emotes,
                        mentions: T.mentions
                      }, null, 8, ["text", "emotes", "mentions"])
                    ]))), 128)),
                    e("div", Oo, [
                      !p.subRepliesExpanded && (p.replyCount || 0) > p.replies.length ? (o(), l(R, { key: 0 }, [
                        e("span", null, "共 " + n(p.replyCount) + " 条回复，", 1),
                        e("button", {
                          type: "button",
                          class: "bili-comment-sub-expand-btn",
                          disabled: p.subRepliesLoading,
                          onClick: S((T) => b(p.id), ["stop"])
                        }, n(p.subRepliesLoading ? "正在加载回复…" : "点击查看 ›"), 9, Yo)
                      ], 64)) : p.subRepliesExpanded ? (o(), l(R, { key: 1 }, [
                        p.subRepliesHasMore ? (o(), l("button", {
                          key: 0,
                          type: "button",
                          class: "bili-comment-sub-expand-btn",
                          disabled: p.subRepliesLoading,
                          onClick: S((T) => b(p.id), ["stop"])
                        }, n(p.subRepliesLoading ? "正在加载更多…" : "加载更多回复 ›"), 9, Ko)) : g("", !0),
                        e("button", {
                          type: "button",
                          class: "bili-comment-sub-collapse-btn",
                          onClick: S((T) => D(p.id), ["stop"])
                        }, " 收起 ▴ ", 8, jo)
                      ], 64)) : g("", !0)
                    ])
                  ])) : g("", !0)
                ])
              ]))), 128))
            ]),
            e("div", Ho, [
              U.value ? (o(), l("p", Xo, "正在加载更多评论…")) : !ue.value && E.value.length ? (o(), l("p", Jo, "已显示全部评论")) : g("", !0)
            ])
          ], 32)
        ])
      ])
    ])) : (o(), l("p", Qo, "暂无可播放的视频。"));
  }
}), el = /* @__PURE__ */ ot(Zo, [["__scopeId", "data-v-f211efe5"]]), tl = ["disabled"], il = ["disabled"], ol = { key: 0 }, ll = ["disabled"], sl = ["disabled"], nl = ["disabled"], al = ["disabled"], rl = { class: "bili-sub-add-shell" }, ul = ["disabled"], dl = { class: "bili-sub-add-toolbar" }, cl = { class: "bili-sub-add-groups" }, vl = ["onClick"], pl = { class: "bili-sub-add-list" }, bl = {
  key: 0,
  class: "fo-bili-loading"
}, fl = {
  key: 1,
  class: "fo-bili-empty"
}, gl = {
  key: 2,
  class: "fo-bili-empty"
}, ml = ["disabled", "onClick"], hl = ["src"], yl = {
  key: 1,
  class: "bili-sub-add-avatar"
}, _l = {
  class: "fo-custom-confirm-modal",
  role: "dialog",
  "aria-modal": "true"
}, kl = { class: "fo-custom-confirm-head" }, $l = { class: "fo-custom-confirm-body" }, Cl = { class: "fo-custom-confirm-actions" }, wl = ["disabled"], xl = ["disabled"], Sl = /* @__PURE__ */ Ge({
  __name: "BiliOrganizerDialogs",
  setup(V) {
    const c = N(() => Mt.create), v = N(() => Mt.confirm), _ = N(() => Mt.channelPicker), w = N(() => c.value.kind === "bili"), a = N(() => {
      const P = _.value, y = P.query.trim().toLowerCase(), C = P.groups.find((F) => F.id === P.activeGroupId), E = C ? new Set(C.mids) : null;
      return P.items.filter((F) => (!E || E.has(F.mid)) && (!y || F.name.toLowerCase().includes(y) || F.mid.includes(y)));
    });
    function I() {
      const P = c.value.name.trim();
      if (!P) {
        be.updateCreate({ status: "请输入名称", error: !0 });
        return;
      }
      be.submitCreate({ name: P, privacy: c.value.privacy });
    }
    return (P, y) => (o(), l(R, null, [
      c.value.open ? (o(), l("dialog", {
        key: 0,
        class: "fo-create-dialog",
        open: "",
        onClick: y[5] || (y[5] = S((C) => r(be).closeCreate(), ["self"])),
        onCancel: y[6] || (y[6] = S((C) => r(be).closeCreate(), ["prevent"]))
      }, [
        e("form", {
          onSubmit: S(I, ["prevent"])
        }, [
          e("header", null, [
            e("div", null, [
              y[14] || (y[14] = e("i", { class: "fo-folder-icon" }, null, -1)),
              e("span", null, [
                e("b", null, n(w.value ? "新建 B站收藏夹" : "新建插件分组"), 1),
                e("small", null, n(w.value ? "会同步创建到你的 B站账号" : "只整理左侧收藏夹，不修改 B站数据"), 1)
              ])
            ]),
            e("button", {
              type: "button",
              "aria-label": "关闭",
              disabled: c.value.submitting,
              onClick: y[0] || (y[0] = (C) => r(be).closeCreate())
            }, "×", 8, tl)
          ]),
          e("label", null, [
            e("span", null, n(w.value ? "收藏夹名称" : "分组名称"), 1),
            re(e("input", {
              "onUpdate:modelValue": y[1] || (y[1] = (C) => c.value.name = C),
              maxlength: "48",
              autocomplete: "off",
              placeholder: "输入名称",
              required: "",
              disabled: c.value.submitting,
              autofocus: ""
            }, null, 8, il), [
              [Me, c.value.name]
            ])
          ]),
          w.value ? (o(), l("fieldset", ol, [
            y[17] || (y[17] = e("legend", null, "可见范围", -1)),
            e("label", null, [
              re(e("input", {
                "onUpdate:modelValue": y[2] || (y[2] = (C) => c.value.privacy = C),
                type: "radio",
                value: 0,
                disabled: c.value.submitting
              }, null, 8, ll), [
                [
                  Ht,
                  c.value.privacy,
                  void 0,
                  { number: !0 }
                ]
              ]),
              y[15] || (y[15] = e("span", null, [
                e("b", null, "公开"),
                e("small", null, "其他人可以看到")
              ], -1))
            ]),
            e("label", null, [
              re(e("input", {
                "onUpdate:modelValue": y[3] || (y[3] = (C) => c.value.privacy = C),
                type: "radio",
                value: 1,
                disabled: c.value.submitting
              }, null, 8, sl), [
                [
                  Ht,
                  c.value.privacy,
                  void 0,
                  { number: !0 }
                ]
              ]),
              y[16] || (y[16] = e("span", null, [
                e("b", null, "私密"),
                e("small", null, "仅自己可见")
              ], -1))
            ])
          ])) : g("", !0),
          e("p", {
            class: L(["fo-create-status", { error: c.value.error }]),
            role: "status"
          }, n(c.value.status), 3),
          e("footer", null, [
            e("button", {
              type: "button",
              disabled: c.value.submitting,
              onClick: y[4] || (y[4] = (C) => r(be).closeCreate())
            }, "取消", 8, nl),
            e("button", {
              class: "primary",
              type: "submit",
              disabled: c.value.submitting
            }, n(c.value.submitting ? "创建中…" : w.value ? "创建收藏夹" : "创建分组"), 9, al)
          ])
        ], 32)
      ], 32)) : g("", !0),
      _.value.open ? (o(), l("dialog", {
        key: 1,
        class: "bili-sub-add-dialog",
        open: "",
        onCancel: y[10] || (y[10] = S((C) => r(be).closeChannelPicker(), ["prevent"]))
      }, [
        e("div", rl, [
          e("header", null, [
            y[18] || (y[18] = e("div", null, [
              e("b", null, "从我的关注中添加 UP 主"),
              e("small", null, "沿用“正在关注”的本地分组，只能添加已关注的 UP 主")
            ], -1)),
            e("button", {
              type: "button",
              "aria-label": "关闭",
              disabled: !!_.value.submittingMid,
              onClick: y[7] || (y[7] = (C) => r(be).closeChannelPicker())
            }, "×", 8, ul)
          ]),
          e("div", dl, [
            e("div", cl, [
              e("button", {
                type: "button",
                class: L(["bili-sub-add-group", { on: _.value.activeGroupId === "__all__" }]),
                onClick: y[8] || (y[8] = (C) => r(be).updateChannelPicker({ activeGroupId: "__all__" }))
              }, "全部关注", 2),
              (o(!0), l(R, null, O(_.value.groups, (C) => (o(), l("button", {
                key: C.id,
                type: "button",
                class: L(["bili-sub-add-group", { on: _.value.activeGroupId === C.id }]),
                onClick: (E) => r(be).updateChannelPicker({ activeGroupId: C.id })
              }, n(C.name), 11, vl))), 128))
            ]),
            re(e("input", {
              "onUpdate:modelValue": y[9] || (y[9] = (C) => _.value.query = C),
              type: "search",
              placeholder: "搜索关注的 UP 主"
            }, null, 512), [
              [Me, _.value.query]
            ])
          ]),
          e("div", pl, [
            _.value.loading ? (o(), l("div", bl, [...y[19] || (y[19] = [
              e("i", null, null, -1),
              e("span", null, "正在读取关注分组…", -1)
            ])])) : _.value.error ? (o(), l("p", fl, n(_.value.error), 1)) : a.value.length ? (o(!0), l(R, { key: 3 }, O(a.value, (C) => (o(), l("button", {
              key: C.mid,
              type: "button",
              class: "bili-sub-add-up",
              disabled: C.added || !!_.value.submittingMid,
              onClick: (E) => r(be).selectChannel(C.mid)
            }, [
              C.face ? (o(), l("img", {
                key: 0,
                src: C.face,
                alt: "",
                referrerpolicy: "no-referrer"
              }, null, 8, hl)) : (o(), l("span", yl, "UP")),
              e("span", null, [
                e("b", null, n(C.name), 1),
                e("small", null, "UID " + n(C.mid), 1)
              ]),
              e("i", null, n(C.added ? "已添加" : _.value.submittingMid === C.mid ? "添加中…" : "＋ 添加"), 1)
            ], 8, ml))), 128)) : (o(), l("p", gl, "该分组中没有匹配的已关注 UP 主。"))
          ])
        ])
      ], 32)) : g("", !0),
      v.value.open ? (o(), l("div", {
        key: 2,
        class: "fo-custom-confirm-overlay",
        onClick: y[13] || (y[13] = S((C) => r(be).closeConfirm(), ["self"]))
      }, [
        e("div", _l, [
          e("div", kl, [
            e("h4", null, n(v.value.title), 1)
          ]),
          e("div", $l, [
            e("p", null, n(v.value.message), 1)
          ]),
          e("div", Cl, [
            e("button", {
              type: "button",
              class: "fo-confirm-btn cancel",
              disabled: v.value.submitting,
              onClick: y[11] || (y[11] = (C) => r(be).closeConfirm())
            }, n(v.value.cancelText), 9, wl),
            e("button", {
              type: "button",
              class: L(["fo-confirm-btn confirm", { danger: v.value.danger }]),
              disabled: v.value.submitting,
              onClick: y[12] || (y[12] = (C) => r(be).submitConfirm())
            }, n(v.value.submitting ? "处理中…" : v.value.confirmText), 11, xl)
          ])
        ])
      ])) : g("", !0)
    ], 64));
  }
}), Ml = ["aria-busy"], Tl = { class: "field full-width" }, Pl = { class: "cache-directory-name" }, Il = { class: "cache-directory-actions" }, Dl = ["disabled"], Ll = ["disabled"], Rl = /* @__PURE__ */ Ge({
  __name: "BiliSettingsPanel",
  props: {
    active: { type: Boolean }
  },
  setup(V) {
    const c = V, v = k(!1), _ = k(!1), w = k(""), a = k(!1), I = k(null), P = k("尚未选择缓存目录");
    let y = !0, C = 0;
    async function E() {
      if (!c.active || v.value) return;
      const Y = ++C;
      _.value = !0;
      try {
        const U = await _i();
        if (!y || Y !== C) return;
        I.value = U, P.value = U?.name || "尚未选择缓存目录";
      } catch {
        y && Y === C && (I.value = null, P.value = "缓存目录读取失败，请重试");
      } finally {
        y && Y === C && (_.value = !1);
      }
    }
    async function F() {
      if (v.value || !c.active) return;
      const Y = window.showDirectoryPicker;
      if (typeof Y != "function") {
        w.value = "当前浏览器不支持目录选择，请使用支持此功能的 Edge 或 Chrome。", a.value = !0;
        return;
      }
      ++C, _.value = !1, v.value = !0, w.value = "";
      try {
        const U = await Y.call(window, {
          id: "logicweaver-bili-cache",
          mode: "readwrite",
          startIn: I.value || "videos"
        });
        if (await ki(U), !y) return;
        I.value = U, P.value = U.name, a.value = !1, w.value = "目录已保存，新缓存将存入这里；已有视频不会移动或删除。";
      } catch (U) {
        y && U?.name !== "AbortError" && (a.value = !0, w.value = "目录选择或保存未确认，请重读目录核对后再试。");
      } finally {
        y && (v.value = !1);
      }
    }
    return j(() => c.active, (Y) => {
      Y ? E() : ++C;
    }, { immediate: !0 }), Bt(() => window.addEventListener("focus", E)), zt(() => {
      y = !1, ++C, window.removeEventListener("focus", E);
    }), (Y, U) => (o(), l("div", {
      class: "settings-subgroup bili-cache-settings",
      "aria-busy": v.value || _.value
    }, [
      e("div", Tl, [
        e("p", Pl, n(_.value ? "正在读取缓存目录…" : P.value), 1),
        e("div", Il, [
          e("button", {
            type: "button",
            class: "btn-secondary",
            disabled: !c.active || v.value || _.value,
            onClick: F
          }, n(v.value ? "正在保存…" : "选择或重新授权目录"), 9, Dl),
          e("button", {
            type: "button",
            class: "btn-secondary",
            disabled: !c.active || v.value || _.value,
            onClick: E
          }, "重读目录", 8, Ll)
        ]),
        U[0] || (U[0] = e("p", { class: "hint" }, "仅更改之后的缓存位置；新缓存保留原目录关联，旧版记录需选择其实际所在目录后播放。不会自动扫描或搬移已有文件。", -1)),
        w.value ? (o(), l("p", {
          key: 0,
          class: L(["hint cache-directory-message", { "is-error": a.value }]),
          role: "status"
        }, n(w.value), 3)) : g("", !0)
      ])
    ], 8, Ml));
  }
}), Bl = /* @__PURE__ */ ot(Rl, [["__scopeId", "data-v-ccf6929a"]]), zl = {
  class: "bili-cache-settings-view",
  "aria-labelledby": "bili-cache-settings-title"
}, El = { class: "cache-settings-header" }, Fl = { class: "cache-settings-card" }, Al = /* @__PURE__ */ Ge({
  __name: "BiliCacheSettingsView",
  props: {
    active: { type: Boolean }
  },
  emits: ["back"],
  setup(V, { emit: c }) {
    const v = c;
    return (_, w) => (o(), l("section", zl, [
      e("header", El, [
        w[1] || (w[1] = e("div", null, [
          e("h3", { id: "bili-cache-settings-title" }, "缓存设置"),
          e("p", null, "管理 B站视频的本地缓存目录")
        ], -1)),
        e("button", {
          type: "button",
          class: "cache-settings-back",
          onClick: w[0] || (w[0] = (a) => v("back"))
        }, "返回缓存视频")
      ]),
      e("div", Fl, [
        w[2] || (w[2] = e("h4", null, "视频缓存目录", -1)),
        w[3] || (w[3] = e("p", { class: "cache-settings-note" }, "选择后立即保存，无需到全局设置中操作。浏览器只提供文件夹名称，不显示完整磁盘路径。", -1)),
        Ie(Bl, { active: V.active }, null, 8, ["active"])
      ])
    ]));
  }
}), Vl = /* @__PURE__ */ ot(Al, [["__scopeId", "data-v-43d869dd"]]), Ul = { class: "fo-upg-shell" }, Nl = { class: "fo-upg-body" }, Gl = { class: "fo-upg-sidebar" }, ql = { class: "fo-upg-sidebar-head" }, Wl = { class: "fo-upg-group-items" }, Ol = ["onDragstart", "onDrop", "onClick"], Yl = {
  key: 0,
  class: "fo-upg-tree-branch"
}, Kl = {
  key: 1,
  class: "fo-folder-icon"
}, jl = { class: "fo-upg-group-name" }, Hl = { class: "fo-upg-vue-group-actions" }, Xl = ["onClick"], Jl = ["onClick"], Ql = ["onClick"], Zl = ["placeholder"], es = {
  key: 1,
  class: "muted small"
}, ts = { class: "fo-upg-main" }, is = { class: "fo-upg-main-head" }, os = { class: "fo-upg-main-title" }, ls = { key: 0 }, ss = { class: "fo-upg-head-actions" }, ns = { class: "fo-upg-filter-tabs" }, as = { class: "fo-upg-batch-wrap" }, rs = { class: "fo-upg-batch-count" }, us = ["disabled"], ds = ["disabled"], cs = { class: "fo-upg-toolbar" }, vs = { class: "fo-upg-search" }, ps = ["disabled"], bs = {
  key: 0,
  class: "fo-bili-loading"
}, fs = {
  key: 1,
  class: "fo-bili-empty"
}, gs = {
  key: 2,
  class: "fo-bili-empty"
}, ms = {
  key: 3,
  class: "fo-bili-empty"
}, hs = ["title", "onContextmenu", "onClick"], ys = ["src"], _s = { class: "fo-upg-info" }, ks = { class: "fo-upg-name" }, $s = { class: "fo-upg-sign" }, Cs = ["disabled", "onClick"], ws = {
  key: 1,
  class: "fo-upg-move-wrap"
}, xs = ["disabled"], Ss = { class: "fo-upg-move-dropdown" }, Ms = ["disabled", "onClick"], Ts = { key: 0 }, Ps = {
  key: 0,
  class: "muted small",
  style: { padding: "6px 10px" }
}, Is = ["disabled", "onClick"], Ds = { class: "fo-upg-pagination" }, Ls = { class: "fo-upg-page-info" }, Rs = {
  key: 0,
  class: "fo-upg-page-btns"
}, Bs = ["disabled"], zs = ["disabled"], Es = { class: "fo-upg-page-cur" }, Fs = ["disabled"], As = ["disabled"], Vs = /* @__PURE__ */ Ge({
  __name: "BiliUpGroupManager",
  setup(V) {
    const c = k(void 0), v = k(""), _ = k(""), w = k(""), a = k(""), I = k(!1), P = k(/* @__PURE__ */ new Set()), y = k(null);
    function C($) {
      if ($.button !== 0 || $.target.closest("button,input")) return;
      const u = y.value;
      if (!u) return;
      const b = u.getBoundingClientRect(), D = b.left, se = b.top, qe = $.clientX, He = $.clientY;
      u.style.position = "fixed", u.style.left = `${D}px`, u.style.top = `${se}px`, u.style.right = "auto", u.style.bottom = "auto", u.style.margin = "0", u.style.transform = "none";
      const De = (Ae) => {
        const ne = Ae.clientX - qe, we = Ae.clientY - He, he = Math.max(8, Math.min(window.innerWidth - 120, D + ne)), M = Math.max(8, Math.min(window.innerHeight - 80, se + we));
        u.style.left = `${he}px`, u.style.top = `${M}px`;
      };
      let Fe = null;
      const Te = () => {
        window.removeEventListener("pointermove", De), window.removeEventListener("pointerup", Te), Fe = null;
      };
      Fe = Te, E = () => Fe?.(), window.addEventListener("pointermove", De), window.addEventListener("pointerup", Te);
    }
    let E = null;
    zt(() => {
      E?.(), E = null;
    });
    const F = N(() => f.groups.find(($) => $.id === f.activeGroupId) || null), Y = N(() => {
      const $ = f.query.trim().toLowerCase(), u = f.activeGroupId;
      return f.followings.filter((b) => {
        if ($ && !b.name.toLowerCase().includes($) && !b.sign.toLowerCase().includes($) && !b.mid.includes($)) return !1;
        const D = b.groupIds.includes(u);
        return f.filter === "ingroup" ? D : f.onlyUngrouped ? !b.groupIds || b.groupIds.length === 0 : !0;
      });
    }), U = N(() => Math.max(1, Math.ceil(Y.value.length / f.pageSize))), ce = N(() => {
      const u = (Math.min(f.page, U.value) - 1) * f.pageSize;
      return Y.value.slice(u, u + f.pageSize);
    }), ue = N(() => f.followings.filter(($) => $.groupIds.length === 0).length), B = k(null), K = /* @__PURE__ */ new Map();
    function A($) {
      const u = Math.max(1, Math.min(U.value, $));
      f.page = u, B.value && (B.value.scrollTop = 0);
    }
    j(() => [f.query, f.filter, f.onlyUngrouped], () => {
      f.page = 1, B.value && (B.value.scrollTop = 0);
    }), j(() => f.activeGroupId, ($, u) => {
      if (u && B.value) {
        const se = `${u}_${f.filter}_${f.onlyUngrouped}`;
        K.set(se, {
          page: f.page,
          scrollTop: B.value.scrollTop
        });
      }
      if (f.filter === "all")
        return;
      const b = `${$}_${f.filter}_${f.onlyUngrouped}`, D = K.get(b);
      D ? (f.page = Math.min(D.page, U.value), Lt(() => {
        B.value && (B.value.scrollTop = D.scrollTop);
      })) : (f.page = 1, Lt(() => {
        B.value && (B.value.scrollTop = 0);
      }));
    }), j(U, ($) => {
      f.page > $ && (f.page = $);
    }), j(I, ($) => {
      $ || P.value.clear();
    });
    function te($) {
      c.value = $, v.value = "";
    }
    function G() {
      c.value = void 0, v.value = "";
    }
    function oe() {
      const $ = v.value.trim();
      $ && (ye.dispatch("create-group", { name: $, parentId: c.value || "" }), G());
    }
    function ge($) {
      _.value = $.id, w.value = $.name;
    }
    function ie() {
      const $ = w.value.trim();
      _.value && $ && ye.dispatch("rename-group", { id: _.value, name: $ }), _.value = "", w.value = "";
    }
    function le($, u) {
      a.value = u, $.dataTransfer?.setData("application/x-logicweaver-up-group", u), $.dataTransfer && ($.dataTransfer.effectAllowed = "move");
    }
    function m($, u) {
      const b = $.dataTransfer?.getData("application/x-logicweaver-up-group") || a.value;
      if (a.value = "", !b || b === u) return;
      const D = $.currentTarget?.getBoundingClientRect(), se = D ? $.clientY - D.top : 0, qe = D ? se < D.height * 0.25 ? "before" : se > D.height * 0.75 ? "after" : "into" : "into";
      ye.dispatch("move-group", { sourceId: b, targetId: u, mode: qe });
    }
    function ae($) {
      const u = $.dataTransfer?.getData("application/x-logicweaver-up-group") || a.value;
      a.value = "", u && ye.dispatch("move-group", { sourceId: u, targetId: "", mode: "root" });
    }
    function me($, u) {
      !u || f.busyMid || ye.dispatch("move-member", { groupId: u, mid: $ });
    }
    function de($) {
      !f.activeGroupId || f.busyMid || ye.dispatch("toggle-member", { groupId: f.activeGroupId, mid: $ });
    }
    function $e($, u) {
      ye.dispatch("preview-up", { mid: u, clientX: $.clientX, clientY: $.clientY });
    }
    function Ee($) {
      const u = P.value;
      u.has($) ? u.delete($) : u.add($);
    }
    function Ye() {
      if (!f.activeGroupId || f.busyMid) return;
      const $ = Array.from(P.value);
      if (!$.length) return;
      const u = $.filter((b) => {
        const D = f.followings.find((se) => se.mid === b);
        return D && !D.groupIds.includes(f.activeGroupId);
      });
      u.length && (ye.dispatch("batch-members", { groupId: f.activeGroupId, mids: u, mode: "add" }), P.value.clear());
    }
    function Ke() {
      if (!f.activeGroupId || f.busyMid) return;
      const $ = Array.from(P.value);
      if (!$.length) return;
      const u = $.filter((b) => {
        const D = f.followings.find((se) => se.mid === b);
        return D && D.groupIds.includes(f.activeGroupId);
      });
      u.length && (ye.dispatch("batch-members", { groupId: f.activeGroupId, mids: u, mode: "remove" }), P.value.clear());
    }
    function je() {
      for (const $ of ce.value) P.value.add($.mid);
    }
    return ($, u) => r(f).open ? (o(), l("dialog", {
      key: 0,
      ref_key: "dialogEl",
      ref: y,
      class: "fo-up-group-dialog",
      open: "",
      onCancel: u[21] || (u[21] = S((b) => r(ye).close(), ["prevent"]))
    }, [
      e("div", Ul, [
        e("header", {
          class: "fo-upg-head",
          onPointerdown: C
        }, [
          u[22] || (u[22] = e("h3", null, [
            e("span", null, "👥"),
            _e(" 关注分组与 UP 主管理")
          ], -1)),
          e("button", {
            type: "button",
            class: "fo-upg-close-btn",
            "aria-label": "关闭",
            title: "关闭管理面板",
            onClick: u[0] || (u[0] = (b) => r(ye).close())
          }, "✕")
        ], 32),
        e("div", Nl, [
          e("aside", Gl, [
            e("div", ql, [
              u[23] || (u[23] = e("span", null, "我的分组", -1)),
              e("button", {
                type: "button",
                onClick: u[1] || (u[1] = (b) => te(null))
              }, "＋ 新建")
            ]),
            e("div", Wl, [
              e("div", {
                class: "fo-upg-root-dropzone",
                onDragover: u[2] || (u[2] = S(() => {
                }, ["prevent"])),
                onDrop: S(ae, ["prevent"])
              }, "⇣ 拖至此处变为顶级分组", 32),
              c.value === null ? (o(), l("form", {
                key: 0,
                class: "fo-upg-create-box",
                onSubmit: S(oe, ["prevent"])
              }, [
                re(e("input", {
                  "onUpdate:modelValue": u[3] || (u[3] = (b) => v.value = b),
                  maxlength: "20",
                  placeholder: "输入分组名称…",
                  autofocus: ""
                }, null, 512), [
                  [Me, v.value]
                ]),
                e("div", { class: "fo-upg-create-btns" }, [
                  e("button", {
                    type: "button",
                    class: "cancel",
                    onClick: G
                  }, "取消"),
                  u[24] || (u[24] = e("button", {
                    class: "confirm",
                    type: "submit"
                  }, "确定", -1))
                ])
              ], 32)) : g("", !0),
              (o(!0), l(R, null, O(r(f).groups, (b) => (o(), l(R, {
                key: b.id
              }, [
                e("div", {
                  class: L(["fo-upg-group-item", { on: b.id === r(f).activeGroupId, "is-subgroup": b.depth > 0 }]),
                  style: ke({ paddingLeft: `${8 + b.depth * 18}px` }),
                  draggable: "true",
                  onDragstart: (D) => le(D, b.id),
                  onDragover: u[8] || (u[8] = S(() => {
                  }, ["prevent"])),
                  onDrop: S((D) => m(D, b.id), ["prevent"]),
                  onClick: (D) => r(f).activeGroupId = b.id
                }, [
                  _.value === b.id ? (o(), l(R, { key: 0 }, [
                    re(e("input", {
                      "onUpdate:modelValue": u[4] || (u[4] = (D) => w.value = D),
                      class: "fo-upg-rename-input",
                      maxlength: "20",
                      onClick: u[5] || (u[5] = S(() => {
                      }, ["stop"])),
                      onKeydown: u[6] || (u[6] = (D) => r(Et)(D, ie))
                    }, null, 544), [
                      [Me, w.value]
                    ]),
                    e("button", {
                      type: "button",
                      onClick: S(ie, ["stop"])
                    }, "✓"),
                    e("button", {
                      type: "button",
                      onClick: u[7] || (u[7] = S((D) => _.value = "", ["stop"]))
                    }, "✕")
                  ], 64)) : (o(), l(R, { key: 1 }, [
                    b.depth ? (o(), l("span", Yl, "↳")) : (o(), l("i", Kl)),
                    e("span", jl, n(b.name), 1),
                    e("small", null, n(b.upMids.length), 1),
                    e("span", Hl, [
                      e("button", {
                        type: "button",
                        title: "添加子分组",
                        onClick: S((D) => te(b.id), ["stop"])
                      }, "＋", 8, Xl),
                      e("button", {
                        type: "button",
                        title: "重命名",
                        onClick: S((D) => ge(b), ["stop"])
                      }, "✎", 8, Jl),
                      e("button", {
                        type: "button",
                        class: "danger",
                        title: "删除",
                        onClick: S((D) => r(ye).dispatch("delete-group", b.id), ["stop"])
                      }, "×", 8, Ql)
                    ])
                  ], 64))
                ], 46, Ol),
                c.value === b.id ? (o(), l("form", {
                  key: 0,
                  class: "fo-upg-create-box",
                  style: ke({ marginLeft: `${18 + b.depth * 18}px` }),
                  onSubmit: S(oe, ["prevent"])
                }, [
                  re(e("input", {
                    "onUpdate:modelValue": u[9] || (u[9] = (D) => v.value = D),
                    maxlength: "20",
                    placeholder: `输入「${b.name}」的子分组名称…`,
                    autofocus: ""
                  }, null, 8, Zl), [
                    [Me, v.value]
                  ]),
                  e("div", { class: "fo-upg-create-btns" }, [
                    e("button", {
                      type: "button",
                      class: "cancel",
                      onClick: G
                    }, "取消"),
                    u[25] || (u[25] = e("button", {
                      class: "confirm",
                      type: "submit"
                    }, "确定", -1))
                  ])
                ], 36)) : g("", !0)
              ], 64))), 128)),
              !r(f).groups.length && !r(f).loading ? (o(), l("p", es, '暂无分组，请点击"＋ 新建"。')) : g("", !0)
            ])
          ]),
          e("section", ts, [
            e("div", is, [
              e("div", os, [
                e("h4", null, n(F.value ? `分组：「${F.value.name}」` : "请先选择或新建分组"), 1),
                F.value ? (o(), l("span", ls, "（本组 " + n(F.value.upMids.length) + " 位 · 共 " + n(r(f).followings.length) + " 位关注 · 未分组 " + n(ue.value) + " 位）", 1)) : g("", !0)
              ]),
              e("div", ss, [
                e("div", ns, [
                  e("button", {
                    type: "button",
                    class: L(["fo-upg-filter-tab", { on: r(f).filter === "all" }]),
                    onClick: u[10] || (u[10] = (b) => r(f).filter = "all")
                  }, "全部关注", 2),
                  e("button", {
                    type: "button",
                    class: L(["fo-upg-filter-tab", { on: r(f).filter === "ingroup" }]),
                    onClick: u[11] || (u[11] = (b) => r(f).filter = "ingroup")
                  }, "本组已加", 2)
                ]),
                e("div", as, [
                  e("button", {
                    type: "button",
                    class: L(["fo-upg-batch-toggle", { on: I.value }]),
                    onClick: u[12] || (u[12] = (b) => I.value = !I.value)
                  }, n(I.value ? "退出批量" : "批量操作"), 3),
                  I.value && P.value.size > 0 ? (o(), l(R, { key: 0 }, [
                    e("span", rs, "已选 " + n(P.value.size), 1),
                    e("button", {
                      type: "button",
                      class: "fo-upg-batch-action add",
                      disabled: !F.value,
                      onClick: Ye
                    }, "＋ 加入本组", 8, us),
                    e("button", {
                      type: "button",
                      class: "fo-upg-batch-action remove",
                      disabled: !F.value,
                      onClick: Ke
                    }, "− 移出本组", 8, ds),
                    e("button", {
                      type: "button",
                      class: "fo-upg-batch-action",
                      onClick: je
                    }, "全选当页"),
                    e("button", {
                      type: "button",
                      class: "fo-upg-batch-action",
                      onClick: u[13] || (u[13] = (b) => P.value.clear())
                    }, "清除")
                  ], 64)) : g("", !0)
                ]),
                r(f).filter === "all" ? (o(), l("label", {
                  key: 0,
                  class: L(["fo-upg-switch", { on: r(f).onlyUngrouped }])
                }, [
                  re(e("input", {
                    "onUpdate:modelValue": u[14] || (u[14] = (b) => r(f).onlyUngrouped = b),
                    type: "checkbox"
                  }, null, 512), [
                    [vi, r(f).onlyUngrouped]
                  ]),
                  u[26] || (u[26] = e("span", { class: "fo-upg-switch-track" }, [
                    e("span", { class: "fo-upg-switch-thumb" })
                  ], -1)),
                  u[27] || (u[27] = e("span", { class: "fo-upg-switch-text" }, "仅未分组 UP", -1))
                ], 2)) : g("", !0)
              ])
            ]),
            e("div", cs, [
              e("div", vs, [
                u[28] || (u[28] = e("span", null, "🔍", -1)),
                re(e("input", {
                  "onUpdate:modelValue": u[15] || (u[15] = (b) => r(f).query = b),
                  type: "search",
                  placeholder: "搜索关注的 UP 主…"
                }, null, 512), [
                  [Me, r(f).query]
                ])
              ]),
              e("button", {
                type: "button",
                class: "fo-upg-refresh-btn",
                disabled: r(f).refreshing,
                onClick: u[16] || (u[16] = (b) => r(ye).dispatch("refresh"))
              }, n(r(f).refreshing ? "刷新中…" : "↻ 刷新关注"), 9, ps)
            ]),
            e("div", {
              ref_key: "listRef",
              ref: B,
              class: "fo-upg-list"
            }, [
              r(f).loading ? (o(), l("div", bs, [...u[29] || (u[29] = [
                e("i", null, null, -1),
                e("span", null, "正在加载关注的 UP 主列表…", -1)
              ])])) : r(f).error ? (o(), l("p", fs, n(r(f).error), 1)) : F.value ? ce.value.length ? (o(!0), l(R, { key: 4 }, O(ce.value, (b) => (o(), l("article", {
                key: b.mid,
                class: L(["fo-upg-card", { selected: I.value && P.value.has(b.mid) }]),
                title: `右键查看「${b.name}」近期投稿`,
                onContextmenu: S((D) => $e(D, b.mid), ["prevent"]),
                onClick: (D) => I.value ? Ee(b.mid) : void 0
              }, [
                e("img", {
                  src: b.face,
                  alt: "",
                  loading: "lazy",
                  referrerpolicy: "no-referrer"
                }, null, 8, ys),
                e("div", _s, [
                  e("div", ks, n(b.name), 1),
                  e("div", $s, n(b.sign || "暂无签名"), 1)
                ]),
                I.value ? (o(), l("div", {
                  key: 1,
                  class: L(["fo-upg-batch-check", { checked: P.value.has(b.mid) }])
                }, n(P.value.has(b.mid) ? "✓" : ""), 3)) : (o(), l(R, { key: 0 }, [
                  b.groupIds.includes(r(f).activeGroupId) ? (o(), l("button", {
                    key: 0,
                    type: "button",
                    class: "fo-upg-toggle-btn in-group",
                    disabled: r(f).busyMid === b.mid,
                    onClick: S((D) => de(b.mid), ["stop"])
                  }, n(r(f).busyMid === b.mid ? "处理中…" : `移出 ${F.value?.name || ""}`), 9, Cs)) : b.groupIds.length > 0 ? (o(), l("div", ws, [
                    e("button", {
                      type: "button",
                      class: "fo-upg-toggle-btn belongs-other fo-upg-move-trigger",
                      disabled: r(f).busyMid === b.mid
                    }, n(r(f).busyMid === b.mid ? "处理中…" : `📁 ${b.groupName || "已分组"}`), 9, xs),
                    e("div", Ss, [
                      u[31] || (u[31] = e("div", { class: "fo-upg-move-title" }, "移动到分组", -1)),
                      (o(!0), l(R, null, O(r(f).groups, (D) => (o(), l("button", {
                        key: D.id,
                        type: "button",
                        class: L(["fo-upg-move-item", { active: b.groupIds.includes(D.id) }]),
                        disabled: r(f).busyMid === b.mid,
                        onClick: S((se) => me(b.mid, D.id), ["stop"])
                      }, [
                        u[30] || (u[30] = e("i", { class: "fo-folder-icon small" }, null, -1)),
                        e("span", null, n(D.name), 1),
                        b.groupIds.includes(D.id) ? (o(), l("small", Ts, "✓ 已加入")) : g("", !0)
                      ], 10, Ms))), 128)),
                      r(f).groups.length ? g("", !0) : (o(), l("p", Ps, "暂无分组"))
                    ])
                  ])) : r(f).activeGroupId ? (o(), l("button", {
                    key: 2,
                    type: "button",
                    class: "fo-upg-toggle-btn",
                    disabled: r(f).busyMid === b.mid,
                    onClick: S((D) => de(b.mid), ["stop"])
                  }, n(r(f).busyMid === b.mid ? "处理中…" : "＋ 加入"), 9, Is)) : g("", !0)
                ], 64))
              ], 42, hs))), 128)) : (o(), l("p", ms, "没有符合条件的 UP 主。")) : (o(), l("p", gs, "请先新建或选择一个分组。"))
            ], 512),
            e("div", Ds, [
              e("div", Ls, "共 " + n(Y.value.length) + " 位 UP 主 · 每页 " + n(r(f).pageSize) + " 位", 1),
              U.value > 1 ? (o(), l("div", Rs, [
                e("button", {
                  type: "button",
                  class: "fo-upg-page-btn",
                  disabled: r(f).page <= 1,
                  onClick: u[17] || (u[17] = (b) => A(1))
                }, "« 首页", 8, Bs),
                e("button", {
                  type: "button",
                  class: "fo-upg-page-btn",
                  disabled: r(f).page <= 1,
                  onClick: u[18] || (u[18] = (b) => A(r(f).page - 1))
                }, "‹ 上一页", 8, zs),
                e("span", Es, n(r(f).page) + " / " + n(U.value), 1),
                e("button", {
                  type: "button",
                  class: "fo-upg-page-btn",
                  disabled: r(f).page >= U.value,
                  onClick: u[19] || (u[19] = (b) => A(r(f).page + 1))
                }, "下一页 ›", 8, Fs),
                e("button", {
                  type: "button",
                  class: "fo-upg-page-btn",
                  disabled: r(f).page >= U.value,
                  onClick: u[20] || (u[20] = (b) => A(U.value))
                }, "末页 »", 8, As)
              ])) : g("", !0)
            ])
          ])
        ])
      ])
    ], 544)) : g("", !0);
  }
}), Us = /* @__PURE__ */ ot(Vs, [["__scopeId", "data-v-c7e0e397"]]);
function Qt(V) {
  if (V.ctrlKey || V.metaKey || V.shiftKey || Math.abs(V.deltaX) >= Math.abs(V.deltaY)) return;
  const c = V.currentTarget, v = V.deltaY * (V.deltaMode === 1 ? 16 : V.deltaMode === 2 ? c.clientWidth : 1), _ = c.scrollWidth - c.clientWidth;
  (v > 0 && c.scrollLeft < _ || v < 0 && c.scrollLeft > 0) && (V.preventDefault(), V.stopPropagation(), c.scrollLeft += v);
}
function Ns(V, c) {
  const v = Math.max(1, Math.floor(Number(c) || 1)), _ = Math.min(v, Math.max(1, Math.floor(Number(V) || 1)));
  return v <= 9 ? Array.from({ length: v }, (w, a) => a + 1) : _ <= 5 ? [1, 2, 3, 4, 5, 6, 7, "ellipsis-right", v] : _ >= v - 4 ? [1, "ellipsis-left", v - 6, v - 5, v - 4, v - 3, v - 2, v - 1, v] : [1, "ellipsis-left", _ - 2, _ - 1, _, _ + 1, _ + 2, "ellipsis-right", v];
}
function Gs(V, c) {
  const v = Math.max(1, Math.floor(Number(c) || 1)), _ = String(V ?? "").trim();
  if (!_ || !/^\d+$/.test(_)) return null;
  const w = Number.parseInt(_, 10);
  return !Number.isFinite(w) || w < 1 ? null : Math.min(v, w);
}
const qs = {
  class: "fm-pane",
  id: "pane-organizer"
}, Ws = { id: "fo-body" }, Os = { class: "fo-bili-sidebar" }, Ys = ["title"], Ks = { class: "fo-sidebar-toggle-title" }, js = {
  key: 0,
  class: "fo-sidebar-toggle-pill"
}, Hs = ["aria-expanded", "title"], Xs = { class: "fo-sidebar-toggle-chevron" }, Js = { class: "fo-sidebar-features-wrap" }, Qs = { class: "fo-sidebar-sub-wrap fo-sidebar-cache-wrap" }, Zs = ["title"], en = { class: "fo-sidebar-sub-main" }, tn = { class: "fo-sidebar-sub-text" }, on = { class: "fo-sidebar-sub-wrap fo-sidebar-following-wrap" }, ln = ["title"], sn = { class: "fo-sidebar-sub-main" }, nn = { class: "fo-sidebar-sub-text" }, an = { class: "fo-sidebar-sub-wrap fo-sidebar-recommend-wrap" }, rn = ["title"], un = { class: "fo-sidebar-sub-main" }, dn = { class: "fo-sidebar-sub-text" }, cn = { class: "fo-sidebar-sub-wrap fo-sidebar-radio-wrap" }, vn = ["title"], pn = { class: "fo-sidebar-sub-main" }, bn = { class: "fo-sidebar-sub-text" }, fn = { class: "fo-sidebar-favorite-hub" }, gn = { class: "fo-sidebar-sub-main" }, mn = { class: "fo-sidebar-sub-text" }, hn = ["title", "aria-label"], yn = {
  key: 0,
  class: "fo-move-target-banner"
}, _n = {
  class: "fo-bili-folder-list",
  "aria-label": "B站收藏夹"
}, kn = {
  key: 0,
  class: "fo-bili-section-divider"
}, $n = ["onDragover", "onDragleave", "onDrop"], Cn = { class: "fo-bili-section-title" }, wn = ["data-folder-id", "data-folder-kind", "draggable", "onClick", "onKeydown", "onDragstart", "onDragover", "onDragleave", "onDrop"], xn = ["aria-expanded", "onClick", "onKeydown", "onDragstart", "onDragover", "onDragleave", "onDrop"], Sn = {
  class: "fo-group-caret",
  "aria-hidden": "true"
}, Mn = {
  key: 0,
  class: "muted small"
}, Tn = {
  key: 0,
  class: "fo-bili-loading"
}, Pn = {
  key: 1,
  class: "fo-bili-empty fo-bili-login-guide"
}, In = { class: "fo-bili-login-card" }, Dn = { class: "fo-bili-login-actions" }, Ln = {
  key: 2,
  class: "fo-bili-empty"
}, Rn = { class: "fo-bili-hero fo-hero-persistent" }, Bn = { class: "fo-hero-left" }, zn = ["src"], En = {
  key: 1,
  class: "fo-folder-icon"
}, Fn = { class: "fo-hero-folder-info" }, An = ["placeholder", "aria-label"], Vn = ["title"], Un = {
  key: 0,
  class: "card-fullscreen-bili-suggestions",
  role: "listbox"
}, Nn = { class: "card-fullscreen-bili-suggest-head" }, Gn = {
  key: 0,
  class: "card-fullscreen-bili-suggest-status"
}, qn = {
  key: 1,
  class: "card-fullscreen-bili-suggest-status"
}, Wn = ["onClick", "onContextmenu"], On = { class: "card-fullscreen-bili-thumb" }, Yn = ["src"], Kn = { key: 0 }, jn = { class: "card-fullscreen-bili-video-copy" }, Hn = { class: "fo-bili-actions" }, Xn = ["title"], Jn = { class: "bili-header-msg-label" }, Qn = ["disabled"], Zn = { class: "fo-bili-toolbar" }, ea = {
  key: 0,
  class: "fo-bili-sort"
}, ta = ["onClick"], ia = {
  class: "fo-mini-dock-anchor",
  "aria-label": "视频标签页"
}, oa = ["title"], la = { class: "fo-video-tab-title" }, sa = { class: "fo-video-tab-actions" }, na = ["title"], aa = {
  key: 2,
  class: "fo-bili-batch-actions"
}, ra = { class: "fo-batch-count" }, ua = {
  key: 0,
  class: "muted small",
  role: "status"
}, da = ["aria-busy"], ca = {
  key: 0,
  class: "fo-bili-empty"
}, va = ["data-batch-id", "onContextmenu"], pa = { class: "fo-bili-thumb" }, ba = {
  key: 0,
  class: "fo-batch-check",
  title: "选择此视频"
}, fa = ["checked", "onChange"], ga = ["href", "onClick"], ma = ["src"], ha = { class: "fo-bili-count" }, ya = { class: "fo-bili-duration" }, _a = { class: "fo-bili-title-row" }, ka = ["href", "onClick"], $a = ["aria-expanded", "onClick"], Ca = {
  key: 0,
  class: "fo-card-menu"
}, wa = ["onClick"], xa = ["onClick"], Sa = ["onClick"], Ma = { class: "fo-bili-meta" }, Ta = ["onClick"], Pa = {
  key: 1,
  class: "fo-bili-pagination",
  "aria-label": "收藏夹分页"
}, Ia = { class: "fo-bili-page-list" }, Da = ["disabled"], La = {
  key: 0,
  class: "fo-bili-page-ellipsis",
  "aria-hidden": "true"
}, Ra = ["aria-current", "disabled", "onClick"], Ba = ["disabled"], za = { class: "fo-bili-page-jumper" }, Ea = ["disabled"], Fa = { class: "fo-bili-hero fo-hero-persistent fo-cached-hero" }, Aa = { class: "fo-hero-left" }, Va = { class: "fo-hero-folder-info" }, Ua = { class: "fo-bili-actions" }, Na = {
  key: 0,
  class: "fo-bili-loading"
}, Ga = {
  key: 0,
  class: "fo-bili-empty"
}, qa = { class: "fo-bili-thumb" }, Wa = ["onClick"], Oa = ["src"], Ya = { class: "fo-bili-title-row" }, Ka = ["onClick"], ja = ["onClick"], Ha = { class: "fo-bili-meta" }, Xa = {
  key: 2,
  class: "fo-pager"
}, Ja = ["disabled"], Qa = { class: "fo-page-num" }, Za = ["disabled"], er = { class: "fo-bili-hero" }, tr = { class: "fo-bili-heading" }, ir = { class: "fo-feed-hero-title" }, or = ["placeholder", "aria-label"], lr = ["title"], sr = {
  key: 0,
  class: "card-fullscreen-bili-suggestions",
  role: "listbox"
}, nr = { class: "card-fullscreen-bili-suggest-head" }, ar = {
  key: 0,
  class: "card-fullscreen-bili-suggest-status"
}, rr = {
  key: 1,
  class: "card-fullscreen-bili-suggest-status"
}, ur = ["onClick", "onContextmenu"], dr = { class: "card-fullscreen-bili-thumb" }, cr = ["src"], vr = { key: 0 }, pr = { class: "card-fullscreen-bili-video-copy" }, br = { class: "fo-bili-actions" }, fr = { class: "fo-bili-toolbar" }, gr = { class: "fo-bili-sort" }, mr = { class: "fo-vue-feed-label" }, hr = {
  key: 0,
  class: "fo-bili-loading",
  role: "status"
}, yr = {
  key: 1,
  class: "fo-bili-empty",
  role: "alert"
}, _r = { class: "fo-bili-grid" }, kr = {
  key: 0,
  class: "fo-bili-empty"
}, $r = ["onContextmenu"], Cr = { class: "fo-bili-thumb" }, wr = ["href", "onClick"], xr = ["src"], Sr = { class: "fo-bili-count" }, Mr = { class: "fo-bili-duration" }, Tr = { class: "fo-bili-title-row" }, Pr = ["href", "onClick"], Ir = { class: "fo-bili-meta" }, Dr = {
  key: 0,
  class: "fo-pager"
}, Lr = ["disabled"], Rr = { class: "fo-page-num" }, Br = ["disabled"], zr = { class: "fo-bili-toolbar" }, Er = { class: "fo-feed-count-tag" }, Fr = {
  key: 0,
  class: "fo-bili-loading"
}, Ar = {
  key: 1,
  class: "fo-bili-empty"
}, Vr = {
  key: 0,
  class: "fo-bili-empty"
}, Ur = { class: "fo-bili-thumb" }, Nr = ["href", "onClick"], Gr = ["src"], qr = { class: "fo-bili-count" }, Wr = { class: "fo-bili-duration" }, Or = { class: "fo-bili-title-row" }, Yr = ["href", "onClick"], Kr = ["aria-expanded", "onClick"], jr = {
  key: 0,
  class: "fo-card-menu"
}, Hr = ["onClick"], Xr = ["onClick"], Jr = ["onClick"], Qr = ["onClick"], Zr = ["onClick"], eu = { class: "fo-bili-meta" }, tu = ["onClick"], iu = { class: "fo-pager" }, ou = ["disabled"], lu = { class: "fo-page-num" }, su = ["disabled"], nu = { class: "fo-bili-hero fo-following-hero" }, au = { class: "fo-bili-heading" }, ru = { class: "fo-feed-hero-title" }, uu = {
  key: 0,
  class: "fo-feed-badge"
}, du = { class: "fo-up-groups-bar" }, cu = ["onClick"], vu = { class: "count" }, pu = { class: "fo-up-groups-actions" }, bu = ["title"], fu = { class: "fo-bili-actions" }, gu = {
  key: 0,
  class: "fo-up-members-strip"
}, mu = { class: "fo-up-members-label" }, hu = { class: "fo-up-members-list" }, yu = ["title", "onClick", "onContextmenu"], _u = ["src"], ku = { class: "fo-bili-toolbar" }, $u = { class: "fo-feed-count-tag" }, Cu = {
  key: 1,
  class: "fo-bili-loading"
}, wu = {
  key: 2,
  class: "fo-bili-empty"
}, xu = {
  key: 0,
  class: "fo-bili-empty"
}, Su = { class: "fo-bili-thumb" }, Mu = ["href", "onClick"], Tu = ["src"], Pu = { class: "fo-bili-count" }, Iu = { class: "fo-bili-duration" }, Du = { class: "fo-bili-title-row" }, Lu = ["href", "onClick"], Ru = ["aria-expanded", "onClick"], Bu = {
  key: 0,
  class: "fo-card-menu"
}, zu = ["onClick"], Eu = ["onClick"], Fu = ["onClick"], Au = ["onClick"], Vu = { class: "fo-bili-meta" }, Uu = ["onClick"], Nu = { class: "fo-pager" }, Gu = ["disabled"], qu = { class: "fo-page-num" }, Wu = ["disabled"], Ou = {
  key: 4,
  id: "fo-vue-subscription-main",
  class: "fo-bili-main fo-vue-subscription-main"
}, Yu = { class: "bili-sub-vue-shell" }, Ku = {
  key: 0,
  class: "fo-bili-loading"
}, ju = {
  key: 1,
  class: "fo-bili-empty"
}, Hu = {
  key: 2,
  class: "fo-bili-empty"
}, Xu = {
  key: 5,
  id: "fo-vue-radio-main",
  class: "fo-bili-main fo-vue-radio-main"
}, Ju = { class: "fo-bili-hero fo-radio-hero" }, Qu = { class: "fo-hero-left" }, Zu = { class: "fo-hero-folder-info" }, ed = { class: "fo-radio-title-line" }, td = { class: "fo-bili-actions" }, id = { class: "bili-radio-layout fo-vue-radio-layout" }, od = { class: "bili-radio-folders" }, ld = { id: "bili-radio-folders" }, sd = ["onClick"], nd = {
  key: 0,
  class: "muted small"
}, ad = { class: "bili-radio-library" }, rd = { class: "bili-radio-library-head" }, ud = {
  key: 0,
  class: "bili-radio-lib-pager"
}, dd = ["disabled"], cd = ["disabled"], vd = {
  key: 0,
  role: "alert",
  class: "muted small"
}, pd = {
  id: "bili-radio-videos",
  class: "bili-radio-videos two-col bili-radio-card-grid"
}, bd = ["title", "onClick"], fd = { class: "fo-bili-thumb" }, gd = ["src"], md = {
  key: 1,
  class: "bili-radio-cover-ph"
}, hd = {
  key: 2,
  class: "fo-bili-duration"
}, yd = { class: "bili-radio-card-body" }, _d = { class: "fo-bili-title-row" }, kd = { class: "fo-title-link fo-bili-title" }, $d = ["title", "aria-label", "onClick"], Cd = { class: "fo-bili-meta" }, wd = {
  key: 0,
  class: "bili-radio-in-queue-tag"
}, xd = {
  key: 1,
  class: "bili-radio-hint-add"
}, Sd = {
  key: 0,
  class: "muted small"
}, Md = { class: "bili-radio-editor" }, Td = { class: "bili-radio-name-row" }, Pd = ["title"], Id = {
  class: "bili-radio-cover-stage",
  "aria-label": "电台封面播放器"
}, Dd = { class: "bili-radio-stage-body" }, Ld = ["title"], Rd = ["src", "alt"], Bd = {
  key: 1,
  class: "bili-radio-cover-ph bili-radio-stage-ph"
}, zd = { class: "bili-radio-stage-cover-overlay" }, Ed = { class: "bili-radio-stage-play-pill" }, Fd = {
  key: 2,
  class: "bili-radio-stage-live-badge"
}, Ad = {
  key: 3,
  class: "fo-bili-duration"
}, Vd = { class: "bili-radio-stage-meta" }, Ud = ["title"], Nd = { class: "bili-radio-stage-sub" }, Gd = {
  key: 0,
  class: "count-pill"
}, qd = {
  key: 0,
  class: "bili-radio-stage-progress"
}, Wd = { class: "bili-radio-stage-bar" }, Od = { class: "bili-radio-stage-time" }, Yd = {
  class: "bili-radio-stage-controls",
  role: "group",
  "aria-label": "封面播放器控制"
}, Kd = ["disabled"], jd = ["title", "aria-label"], Hd = ["disabled"], Xd = ["title", "aria-label"], Jd = {
  key: 1,
  class: "muted small bili-radio-queue-empty"
}, Qd = { class: "bili-radio-actions" }, Zd = ["disabled"], ec = ["disabled"], tc = ["title"], ic = {
  key: 2,
  class: "fo-context-divider"
}, Zt = "lw-bili-active-mode", It = 14, oc = /* @__PURE__ */ Ge({
  __name: "BilibiliWorkspace",
  setup(V) {
    const { style: c, media: v } = Di("bilibili");
    function _(s, t) {
      !t.mid && !t.name || fe.showUpRecentVideosPreview(
        {
          preventDefault: () => s.preventDefault(),
          stopPropagation: () => s.stopPropagation(),
          clientX: s.clientX,
          clientY: s.clientY
        },
        {
          mid: t.mid || "",
          name: t.name || "UP主",
          face: t.face || "",
          sign: t.sign || ""
        }
      );
    }
    function w() {
      Ii.togglePanel();
    }
    const a = N(() => W.organizer), I = k(!1), { active: P } = gi("daily-bilibili", "/bilibili.html");
    j(() => P.value && a.value.mode === "recommendations", (s) => {
      fe.setRecommendationsActive(s);
    }, { immediate: !0, flush: "sync" }), j(() => P.value && a.value.mode === "following", (s) => {
      fe.setFollowingActive(s);
    }, { immediate: !0, flush: "sync" }), j(() => P.value && a.value.mode === "subscription", (s) => {
      fe.setSubscriptionActive(s);
    }, { immediate: !0, flush: "sync" }), j(() => P.value && a.value.mode === "cache", (s) => {
      s || (I.value = !1);
    });
    const y = k(a.value.query), C = k(null), E = k(7), F = k(1), Y = N(() => E.value * 3), U = N(() => Math.max(1, Math.ceil(a.value.cachedVideos.length / Y.value))), ce = N(() => a.value.cachedVideos.slice((F.value - 1) * Y.value, F.value * Y.value));
    j(U, (s) => {
      F.value = Math.min(F.value, s);
    });
    const ue = N(() => !!a.value.loadedFolderId && a.value.loadedFolderId === W.activeFolderId), B = k(""), K = k({ visible: !1, x: 0, y: 0, video: null, folder: null }), { menuRef: A, style: te } = wi({
      visible: () => K.value.visible,
      anchor: () => K.value,
      dismiss: () => {
        K.value.visible = !1;
      }
    }), G = k(
      typeof localStorage < "u" && localStorage.getItem("bili_sidebar_features_collapsed") === "true"
    );
    function oe() {
      G.value = !G.value;
      try {
        localStorage.setItem("bili_sidebar_features_collapsed", String(G.value));
      } catch {
      }
    }
    function ge() {
      Ce.bvid && pi.open({
        bvid: Ce.bvid,
        cid: Ce.cid,
        title: Ce.title
      });
    }
    function ie() {
      Ce.collapsed && ft.toggleCollapse(), ft.bringToFront();
    }
    function le() {
      ft.close();
    }
    j(() => a.value.query, (s) => {
      y.value = s;
    }), j(y, (s) => {
      (!s || !s.trim()) && a.value.query && m("organizer-search", "");
    });
    function m(s, t) {
      ze.dispatch(s, t);
    }
    function ae(s) {
      s.group || kt(), m(s.group ? "toggle-folder-group" : "select-folder", { id: s.id, kind: s.kind });
    }
    const me = k(""), de = k(""), $e = k("before"), Ee = k(!1);
    function Ye(s, t) {
      t.kind === "created" && (me.value = t.id, s.dataTransfer?.setData("application/x-logicweaver-favorite-node", t.id), s.dataTransfer?.setData("text/plain", t.id), s.dataTransfer && (s.dataTransfer.effectAllowed = "move"));
    }
    function Ke(s, t) {
      if (t.kind !== "created" || !me.value || me.value === t.id) return;
      s.preventDefault(), s.dataTransfer && (s.dataTransfer.dropEffect = "move");
      const i = s.currentTarget;
      if (!i) return;
      const d = i.getBoundingClientRect(), x = (s.clientY - d.top) / Math.max(1, d.height), Z = t.group && x > 0.25 && x < 0.75 ? "into" : x >= 0.5 ? "after" : "before";
      de.value = t.id, $e.value = Z;
    }
    function je(s, t) {
      const i = s.relatedTarget, d = s.currentTarget;
      d && i && d.contains(i) || de.value === t.id && (de.value = "");
    }
    function $() {
      me.value = "", de.value = "", Ee.value = !1;
    }
    function u(s, t) {
      s.preventDefault();
      const i = me.value || s.dataTransfer?.getData("application/x-logicweaver-favorite-node") || "", d = $e.value || (t.group ? "into" : "after");
      $(), !(!i || i === t.id || t.kind !== "created") && m("move-folder-node", { sourceId: i, targetId: t.id, mode: d });
    }
    function b(s) {
      me.value && (s.preventDefault(), s.dataTransfer && (s.dataTransfer.dropEffect = "move"), Ee.value = !0);
    }
    function D(s) {
      const t = s.relatedTarget, i = s.currentTarget;
      i && t && i.contains(t) || (Ee.value = !1);
    }
    function se(s) {
      s.preventDefault();
      const t = me.value || s.dataTransfer?.getData("application/x-logicweaver-favorite-node") || "";
      $(), t && m("move-folder-node", { sourceId: t, targetId: "root", mode: "into" });
    }
    function qe() {
      const s = y.value.trim();
      m("organizer-search", s);
    }
    function He() {
      !y.value.trim() && a.value.query && m("organizer-search", "");
    }
    const De = k(""), Fe = N(
      () => Ns(a.value.page, a.value.totalPages)
    );
    function Te(s) {
      const t = Math.min(a.value.totalPages, Math.max(1, Math.floor(s)));
      a.value.loading || t === a.value.page || (C.value?.scrollTo({ top: 0, behavior: "smooth" }), m("organizer-page", t));
    }
    function Ae() {
      const s = Gs(De.value, a.value.totalPages);
      De.value = "", s !== null && Te(s);
    }
    const ne = k(""), we = k(!1), he = k(!1), M = k("hot"), h = k(""), p = N(() => M.value === "live" ? z("bili.searchLiveTitle", { keyword: h.value }) : z("bili.searchSuggestTitle")), T = N(() => M.value === "live" ? z("bili.searchLiveSubtitle") : z("bili.searchSuggestSubtitle")), q = k([]), H = k(null), X = k(!1), Ve = k(""), J = k(1), Ue = k(0), Xe = k(!1), Je = k(!1), Qe = k(""), Ze = k([]);
    let ve = 0, lt = 0;
    j(() => a.value.mode, (s) => {
      s !== "recommendations" && kt();
    });
    const mt = k([]);
    let Ft = 0, rt = null;
    function ht(s) {
      if (!s) return null;
      const t = s.bvid || (String(s.param || "").startsWith("BV") ? s.param : "");
      if (!t && !s.aid && !s.id) return null;
      const i = String(s.pic || s.cover || "").replace(/^http:/, "https:"), d = i.startsWith("//") ? `https:${i}` : i, x = String(s.title || "").replace(/<[^>]+>/g, ""), Z = Number(s.duration || 0), pe = Z > 0 ? `${Math.floor(Z / 60)}:${String(Z % 60).padStart(2, "0")}` : String(s.duration || ""), Pe = s.stat?.view || s.play || 0, di = Number(Pe) >= 1e4 ? `${(Number(Pe) / 1e4).toFixed(1)}万` : String(Number(Pe || 0)), ci = s.owner?.name || s.name || s.author || z("bili.upDefault");
      return {
        bvid: t,
        aid: String(s.aid || s.id || ""),
        title: x,
        cover: d,
        durationText: pe,
        playText: di,
        upper: ci
      };
    }
    async function yt() {
      if (M.value = "hot", we.value = !0, mt.value.length && Date.now() - Ft < 9e4) {
        q.value = mt.value;
        return;
      }
      he.value = !0;
      try {
        const t = await (await fetch("https://api.bilibili.com/x/web-interface/index/top/feed/rcmd?ps=8&fresh_idx=1", { credentials: "include" })).json();
        let i = Array.isArray(t.data?.item) ? t.data.item : [];
        if (!i.length) {
          const Z = await (await fetch("https://api.bilibili.com/x/web-interface/popular?ps=8&pn=1", { credentials: "include" })).json();
          i = Array.isArray(Z.data?.list) ? Z.data.list : [];
        }
        const d = i.map(ht).filter(Boolean);
        mt.value = d, Ft = Date.now(), ne.value.trim() || (q.value = d);
      } catch {
        q.value = [];
      } finally {
        he.value = !1;
      }
    }
    function At() {
      ne.value.trim() ? Ut(ne.value.trim()) : yt();
    }
    function Vt() {
      const s = ne.value.trim();
      if (clearTimeout(rt), !s) {
        yt();
        return;
      }
      rt = setTimeout(() => {
        Ut(s);
      }, 320);
    }
    async function Ut(s) {
      const t = ++lt;
      we.value = !0, M.value = "live", h.value = s, he.value = !0;
      try {
        let i = null;
        if (window.LogicWeaverBiliSearchActions?.search)
          try {
            i = await window.LogicWeaverBiliSearchActions.search(s);
          } catch {
          }
        if (!i || i.code !== 0) {
          const x = `search_type=video&keyword=${encodeURIComponent(s)}&page=1&page_size=12`;
          i = await (await fetch(`https://api.bilibili.com/x/web-interface/search/type?${x}`, { credentials: "include" })).json();
        }
        if (t !== lt || ne.value.trim() !== s) return;
        const d = Array.isArray(i?.data?.result) ? i.data.result : [];
        q.value = d.slice(0, 10).map(ht).filter(Boolean);
      } catch {
        t === lt && (q.value = []);
      } finally {
        t === lt && (he.value = !1);
      }
    }
    function ut(s) {
      we.value = !1;
      const t = s.bvid || (String(s.param || s.id || "").startsWith("BV") ? s.param || s.id : "");
      t || s.aid ? ft.openVideo({
        bvid: t,
        aid: s.aid,
        title: s.title,
        cover: s.cover,
        author: s.upper
      }) : window.LogicWeaverBiliSearchActions?.local ? window.LogicWeaverBiliSearchActions.local(s) : window.open(`https://www.bilibili.com/video/${t || s.bvid || s.id}`, "_blank");
    }
    function _t(s, t) {
      Gt(s, {
        id: t.bvid || t.aid,
        aid: t.aid,
        bvid: t.bvid,
        title: t.title,
        cover: t.cover,
        url: t.bvid ? `https://www.bilibili.com/video/${t.bvid}` : "#",
        duration: t.durationText,
        playCount: t.playText,
        author: t.upper,
        authorMid: "",
        authorFace: "",
        favoriteDate: "搜索结果",
        selected: !1,
        writable: !1
      }, !1);
    }
    function kt() {
      X.value = !1, ve++, Je.value = !1;
    }
    async function dt(s, t) {
      const i = ++ve;
      X.value = !0, Ve.value = s, J.value = t, Je.value = !0, Qe.value = "", Ze.value = [], Ue.value = 0, Xe.value = !1;
      try {
        let d;
        try {
          d = await fe.searchActions.search(s, t, 20);
        } catch {
        }
        if (!d || d.code !== 0) {
          const pe = new URLSearchParams({ search_type: "video", keyword: s, page: String(t), page_size: "20" }), Pe = await fetch(`https://api.bilibili.com/x/web-interface/search/type?${pe}`, { credentials: "include" });
          if (!Pe.ok) throw new Error(`HTTP ${Pe.status}`);
          d = await Pe.json();
        }
        if (d?.code !== 0 || !Array.isArray(d?.data?.result))
          throw new Error(d?.message || "B站没有返回有效的搜索结果");
        if (i !== ve) return;
        const x = d.data.result;
        Ze.value = x.map(ht).filter(Boolean);
        const Z = Number(d.data.numPages || d.data.num_pages || 0);
        Ue.value = Number.isFinite(Z) && Z > 0 ? Math.floor(Z) : 0, Xe.value = Ue.value ? t < Ue.value : x.length >= 20;
      } catch (d) {
        i === ve && (Qe.value = `搜索失败：${d instanceof Error ? d.message : "请稍后重试"}`);
      } finally {
        i === ve && (Je.value = !1);
      }
    }
    function $t() {
      const s = ne.value.trim();
      if (clearTimeout(rt), lt++, he.value = !1, we.value = !1, !s) {
        yt();
        return;
      }
      dt(s, 1);
    }
    j(() => [P.value, Si.bilibili?.id], ([s, t]) => {
      if (!s || !t) return;
      const i = xi("bilibili");
      i && (m("open-recommendations"), ne.value = i.keyword, $t());
    }, { immediate: !0 });
    function Nt(s) {
      H.value && !H.value.contains(s.target) && (we.value = !1);
    }
    function Ct(s) {
      K.value.visible = !1, B.value = B.value === s ? "" : s;
    }
    function Gt(s, t, i = !0) {
      B.value = "", K.value = {
        visible: !0,
        x: s.clientX,
        y: s.clientY,
        video: t,
        folder: i && W.activeFolderId ? { id: String(W.activeFolderId), title: a.value.folderTitle } : null
      };
    }
    function ct(s) {
      if (s instanceof KeyboardEvent) {
        s.key === "Escape" && (B.value = "", K.value.visible = !1, a.value.isTargetPickMode && m("organizer-cancel-move-target"));
        return;
      }
      const t = s.target;
      t?.closest(".fo-card-menu, .fo-card-more") || (B.value = ""), t?.closest(".fo-context-menu") || (K.value.visible = !1);
    }
    const ti = typeof document < "u" && document.body.classList.contains("bili-standalone-body");
    function wt() {
      const s = C.value;
      if (!s || !s.clientWidth) return;
      const t = getComputedStyle(s), i = s.clientWidth - parseFloat(t.paddingLeft) - parseFloat(t.paddingRight), d = parseFloat(t.getPropertyValue("--favorite-card-min")) || 168, x = bi(i, d);
      if (x !== E.value) {
        const pe = (F.value - 1) * Y.value;
        E.value = x, F.value = Math.floor(pe / Y.value) + 1;
      }
      a.value.mode === "organizer" && ze.setOrganizerColumns(x);
      const Z = x * 3;
      a.value.mode === "recommendations" && fe.rcmdState.pageSize !== Z && (fe.rcmdState.pageSize = Z, fe.loadRecommendations(!0)), a.value.mode === "following" && fe.feedState.pageSize !== Z && (fe.feedState.pageSize = Z, fe.loadFollowing(!0));
    }
    j(C, (s, t, i) => {
      if (!s) return;
      let d;
      const x = new ResizeObserver(() => {
        clearTimeout(d), d = setTimeout(wt, 180);
      });
      x.observe(s), i(() => {
        clearTimeout(d), x.disconnect();
      });
    }, { flush: "post" }), j(() => a.value.loading, (s) => {
      s || wt();
    });
    const ii = ["organizer", "cache", "recommendations", "following", "radio"];
    let xt = !1;
    function oi() {
      try {
        const s = sessionStorage.getItem(Zt);
        return s && ii.includes(s) ? s : "organizer";
      } catch {
        return "organizer";
      }
    }
    function qt() {
      if (xt || !P.value) return;
      xt = !0;
      const s = oi();
      s === "recommendations" ? m("open-recommendations") : s === "following" ? m("open-following") : s === "subscription" ? m("open-sub-video") : s === "cache" ? m("open-cache") : s === "radio" && m("open-radio");
    }
    j(() => a.value.mode, (s) => {
      if (!(!xt && !P.value))
        try {
          sessionStorage.setItem(Zt, s);
        } catch {
        }
    }), j(P, (s) => {
      s && qt();
    }), Bt(() => {
      import("./bilibili-channel.service-B2i5InwE.js").catch((s) => console.error("[Bilibili] 频道动作服务加载失败", s)), wt(), ze.loadOrganizer(), qt(), document.addEventListener("pointerdown", ct, !0), document.addEventListener("pointerdown", Nt), window.addEventListener("keydown", ct), window.setBiliMiniDockVisible?.(!0), requestAnimationFrame(() => {
        window.positionBiliMiniDock?.();
      });
    }), j(() => [a.value.videos, a.value.mode], () => {
      requestAnimationFrame(() => {
        window.positionBiliMiniDock?.();
      });
    }, { flush: "post" }), zt(() => {
      clearTimeout(rt), fe.setRecommendationsActive(!1), fe.setFollowingActive(!1), fe.setSubscriptionActive(!1), document.removeEventListener("pointerdown", ct, !0), document.removeEventListener("pointerdown", Nt), window.removeEventListener("keydown", ct);
    });
    function St(s, t) {
      B.value = "", K.value.visible = !1;
      const i = String(typeof s == "object" ? s.id || s.bvid || s.aid || "" : s), d = typeof s == "object" ? s : a.value.videos.find((x) => String(x.id) === i);
      m("organizer-video-action", { id: i, video: d, action: t });
    }
    async function Le(s) {
      const { video: t, folder: i } = K.value;
      if (K.value.visible = !1, s === "add-radio" && t) {
        try {
          const d = await Se.addToDefaultSeries({
            bvid: t.bvid || (t.id.startsWith("BV") ? t.id : ""),
            title: t.title,
            author: t.author,
            cover: t.cover,
            duration: Ti(t.duration)
          });
          Pt.fetch("B站电台", d ? "已添加到默认系列" : "已在默认系列中");
        } catch {
          Pt.fetch("B站电台", "添加失败，请重试");
        }
        return;
      }
      t && m("organizer-video-action", { id: t.id || "", video: t, action: s });
    }
    function li(s) {
      if (!a.value.isTargetPickMode) return;
      const t = s.target;
      if (!t?.closest(".bili-sub-transcript-body, .bili-sub-scroll-stage") && !t?.closest(".fo-bili-folder-list")) {
        const i = document.querySelector(".fo-bili-folder-list");
        i && (s.preventDefault(), i.scrollTop += s.deltaY);
      }
    }
    const Re = k(1), st = k(""), We = k("folder"), et = N(
      () => Math.max(1, Math.ceil(W.radioVideos.length / It))
    ), si = N(() => {
      const t = (Math.min(Re.value, et.value) - 1) * It;
      return W.radioVideos.slice(t, t + It);
    }), nt = N(() => W.radioSeries.find(
      (t) => t.id === fi || t.name === Tt
    )?.items || []), ni = N(() => nt.value.length), Wt = N(() => W.radioFolders.find(
      (t) => Number(t.id) === Number(W.radioActiveFolderId)
    )?.title || "当前收藏夹"), Be = N(
      () => We.value === "liked" ? Tt : Wt.value
    ), xe = N(() => We.value === "liked" && nt.value.length > 0 ? nt.value : W.radioVideos), Q = N(() => {
      const s = xe.value;
      if (ee.active && ee.bvid) {
        const t = s.find((i) => i.bvid === ee.bvid) || W.radioVideos.find((i) => i.bvid === ee.bvid);
        return t || {
          bvid: ee.bvid,
          title: ee.title || "B站电台",
          cover: ee.coverUrl || "",
          author: ee.author || ee.seriesName || "Bilibili",
          duration: Number(ee.duration || 0)
        };
      }
      if (st.value) {
        const t = s.find((i) => i.bvid === st.value);
        if (t) return t;
      }
      return s[0] || null;
    }), tt = N(
      () => !!(ee.active && Q.value?.bvid && ee.bvid === Q.value.bvid)
    ), Oe = N(
      () => !!(tt.value && ee.playing)
    ), vt = N(() => {
      const s = Q.value;
      return s ? xe.value.findIndex((t) => t.bvid === s.bvid) : -1;
    }), Ot = N(() => {
      const s = xe.value.length;
      if (!s) return "";
      const t = vt.value;
      return t >= 0 ? `${t + 1} / ${s}` : `${s} 首`;
    });
    function it(s, t, i = !1, d) {
      if (!s.length) return;
      const x = s.map((pe) => ({ ...pe, upper: pe.author }));
      let Z = Math.max(0, Math.min(x.length - 1, t));
      if (i) {
        for (let pe = x.length - 1; pe > 0; pe--) {
          const Pe = Math.floor(Math.random() * (pe + 1));
          [x[pe], x[Pe]] = [x[Pe], x[pe]];
        }
        Z = 0;
      }
      st.value = x[Z]?.bvid || "", Ci.playQueue({
        name: d || Be.value || "B站电台",
        items: x,
        startIndex: Z
      });
    }
    function ai(s) {
      We.value = "folder", st.value = "", m("radio-select-folder", s);
    }
    function ri(s) {
      We.value = "folder", st.value = s.bvid;
      const t = W.radioVideos.findIndex((i) => i.bvid === s.bvid);
      it(W.radioVideos, t >= 0 ? t : 0, !1, Wt.value);
    }
    function ui() {
      if (!nt.value.length) {
        Pt.fetch("哔哩哔哩电台", "还没有喜欢的曲目，点击视频旁的 ♡ 即可收藏");
        return;
      }
      We.value = "liked", it(nt.value, 0, !1, Tt);
    }
    function Yt(s) {
      const t = xe.value;
      if (!t.length) return;
      const i = vt.value, d = i >= 0 ? (i + s + t.length) % t.length : s > 0 ? 0 : t.length - 1;
      it(t, d, !1, Be.value);
    }
    function Kt() {
      const s = Q.value;
      if (!s) return;
      if (tt.value) {
        $i.togglePlay();
        return;
      }
      const t = xe.value, i = t.findIndex((d) => d.bvid === s.bvid);
      if (i >= 0) {
        it(t, i, !1, Be.value);
        return;
      }
      it([s], 0, !1, Be.value);
    }
    function jt(s = !1) {
      const t = xe.value;
      if (!t.length) return;
      const i = vt.value >= 0 ? vt.value : 0;
      it(t, i, s, s ? `${Be.value} · 随机` : Be.value);
    }
    function pt(s) {
      const t = Math.max(0, Math.floor(Number(s) || 0));
      if (!t) return "";
      const i = Math.floor(t / 60), d = t % 60;
      return `${String(i).padStart(2, "0")}:${String(d).padStart(2, "0")}`;
    }
    return j(
      () => W.radioActiveFolderId,
      (s, t) => {
        s !== t ? Re.value = 1 : Re.value > et.value && (Re.value = et.value);
      }
    ), (s, t) => (o(), l("section", {
      id: "daily-bilibili",
      class: L(["card wide", { "card-fullscreen": r(ti) || r(Mi).activeId === "daily-bilibili" }])
    }, [
      e("div", qs, [
        e("div", Ws, [
          e("div", {
            class: L(["fo-bili-layout", { "fo-picking-move-target": a.value.isTargetPickMode, "has-workspace-wallpaper": !!r(c) }]),
            style: ke(r(c)),
            "data-vue-organizer-shell": "true",
            onWheel: li
          }, [
            Ie(Li, { media: r(v) }, null, 8, ["media"]),
            e("aside", Os, [
              e("div", {
                class: L(["fo-sidebar-toggle-bar", { "is-collapsed": G.value }]),
                title: G.value ? r(z)("bili.channel.expandTip") : r(z)("bili.channel.collapseTip"),
                onClick: oe
              }, [
                e("div", Ks, [
                  t[56] || (t[56] = e("span", { class: "fo-sidebar-toggle-icon" }, "⚡", -1)),
                  e("span", null, n(r(z)("bili.channel.title")), 1),
                  G.value ? (o(), l("span", js, "5")) : g("", !0)
                ]),
                e("button", {
                  type: "button",
                  class: "fo-sidebar-toggle-action",
                  "aria-expanded": !G.value,
                  title: G.value ? r(z)("bili.channel.expand") : r(z)("bili.channel.collapse")
                }, [
                  e("span", null, n(G.value ? r(z)("bili.channel.expand") : r(z)("bili.channel.collapse")), 1),
                  e("span", Xs, n(G.value ? "▾" : "▴"), 1)
                ], 8, Hs)
              ], 10, Ys),
              re(e("div", Js, [
                e("div", Qs, [
                  e("button", {
                    id: "fo-sidebar-cache-btn",
                    type: "button",
                    class: L(["fo-sidebar-sub-btn", { on: a.value.mode === "cache" }]),
                    title: r(z)("bili.channel.cacheVideoTip"),
                    onClick: t[0] || (t[0] = (i) => m("open-cache"))
                  }, [
                    e("div", en, [
                      t[57] || (t[57] = e("span", { class: "fo-sidebar-sub-icon" }, "💾", -1)),
                      e("div", tn, [
                        e("strong", null, n(r(z)("bili.channel.cacheVideo")), 1),
                        e("small", null, n(r(z)("bili.channel.cacheVideoSub")), 1)
                      ])
                    ]),
                    t[58] || (t[58] = e("span", { class: "fo-sidebar-sub-badge" }, "LOCAL", -1))
                  ], 10, Zs)
                ]),
                e("div", on, [
                  e("button", {
                    id: "fo-sidebar-following-btn",
                    type: "button",
                    class: L(["fo-sidebar-sub-btn", { on: a.value.mode === "following" }]),
                    title: r(z)("bili.channel.followingTip"),
                    onClick: t[1] || (t[1] = (i) => m("open-following"))
                  }, [
                    e("div", sn, [
                      t[59] || (t[59] = e("span", { class: "fo-sidebar-sub-icon" }, "📺", -1)),
                      e("div", nn, [
                        e("strong", null, n(r(z)("bili.channel.following")), 1),
                        e("small", null, n(r(z)("bili.channel.followingSub")), 1)
                      ])
                    ]),
                    t[60] || (t[60] = e("span", { class: "fo-sidebar-sub-badge" }, "FEED", -1))
                  ], 10, ln)
                ]),
                e("div", an, [
                  e("button", {
                    id: "fo-sidebar-recommend-btn",
                    type: "button",
                    class: L(["fo-sidebar-sub-btn", { on: a.value.mode === "recommendations" }]),
                    title: r(z)("bili.channel.forYouTip"),
                    onClick: t[2] || (t[2] = (i) => m("open-recommendations"))
                  }, [
                    e("div", un, [
                      t[61] || (t[61] = e("span", { class: "fo-sidebar-sub-icon" }, "✨", -1)),
                      e("div", dn, [
                        e("strong", null, n(r(z)("bili.channel.forYou")), 1),
                        e("small", null, n(r(z)("bili.channel.forYouSub")), 1)
                      ])
                    ]),
                    t[62] || (t[62] = e("span", { class: "fo-sidebar-sub-badge" }, "FOR YOU", -1))
                  ], 10, rn)
                ]),
                e("div", cn, [
                  e("button", {
                    id: "fo-sidebar-radio-btn",
                    type: "button",
                    class: L(["fo-sidebar-sub-btn", { on: a.value.mode === "radio" }]),
                    title: r(z)("bili.channel.radioTip"),
                    onClick: t[3] || (t[3] = (i) => m("open-radio"))
                  }, [
                    e("div", pn, [
                      t[63] || (t[63] = e("span", { class: "fo-sidebar-sub-icon" }, "📻", -1)),
                      e("div", bn, [
                        e("strong", null, n(r(z)("bili.channel.radio")), 1),
                        e("small", null, n(r(z)("bili.channel.radioSub")), 1)
                      ])
                    ]),
                    t[64] || (t[64] = e("span", { class: "fo-sidebar-sub-badge" }, "RADIO", -1))
                  ], 10, vn)
                ])
              ], 512), [
                [ei, !G.value]
              ]),
              e("div", fn, [
                e("div", gn, [
                  t[65] || (t[65] = e("span", { class: "fo-sidebar-sub-icon" }, "📁", -1)),
                  e("div", mn, [
                    e("strong", null, n(r(z)("bili.channel.foldersHub")), 1),
                    e("small", null, n(r(z)("bili.channel.foldersHubSub")), 1)
                  ])
                ]),
                e("button", {
                  class: "fo-sidebar-hub-add",
                  type: "button",
                  title: r(z)("bili.channel.createFolderTip"),
                  "aria-label": r(z)("bili.channel.createFolderTip"),
                  onClick: t[4] || (t[4] = (i) => m("create-bili-folder"))
                }, "＋", 8, hn)
              ]),
              a.value.isTargetPickMode ? (o(), l("div", yn, [
                t[66] || (t[66] = e("div", { class: "fo-move-target-tip" }, [
                  e("span", { class: "fo-move-target-dot" }),
                  e("span", null, [
                    _e("请点击"),
                    e("strong", null, "自建收藏夹"),
                    _e("移入")
                  ])
                ], -1)),
                e("button", {
                  type: "button",
                  class: "fo-move-target-cancel",
                  title: "取消移动 (按 Esc 也可取消)",
                  onClick: t[5] || (t[5] = (i) => m("organizer-cancel-move-target"))
                }, " ✕ 取消 ")
              ])) : g("", !0),
              e("nav", _n, [
                (o(!0), l(R, null, O(a.value.folders, (i, d) => (o(), l(R, {
                  key: `${i.group ? "group" : "folder"}:${i.id}`
                }, [
                  d > 0 && a.value.folders[d - 1]?.kind !== i.kind ? (o(), l("div", kn)) : g("", !0),
                  d === 0 || a.value.folders[d - 1]?.kind !== i.kind ? (o(), l("div", {
                    key: 1,
                    class: L(["fo-bili-section-head fo-vue-section-head", { "drag-into": i.kind === "created" && Ee.value }]),
                    onDragover: (x) => i.kind === "created" ? b(x) : void 0,
                    onDragleave: (x) => i.kind === "created" ? D(x) : void 0,
                    onDrop: (x) => i.kind === "created" ? se(x) : void 0
                  }, [
                    e("span", Cn, [
                      e("b", null, n(i.kind === "collected" ? "我追的合集/收藏夹" : i.kind === "other" ? "其他收藏" : "我创建的收藏夹"), 1)
                    ]),
                    i.kind === "created" ? (o(), l("button", {
                      key: 0,
                      class: "fo-bili-section-add-btn",
                      type: "button",
                      title: "新建插件分组",
                      "aria-label": "新建插件分组",
                      onClick: t[6] || (t[6] = S((x) => m("create-local-group"), ["stop"]))
                    }, "＋")) : g("", !0)
                  ], 42, $n)) : g("", !0),
                  i.group ? (o(), l("div", {
                    key: 3,
                    class: L(["fo-bili-group-label", {
                      collapsed: i.collapsed,
                      dragging: me.value === i.id,
                      "drag-before": de.value === i.id && $e.value === "before",
                      "drag-after": de.value === i.id && $e.value === "after",
                      "drag-into": de.value === i.id && $e.value === "into"
                    }]),
                    style: ke({ "--fo-depth": i.depth }),
                    role: "button",
                    tabindex: "0",
                    "aria-expanded": !i.collapsed,
                    draggable: !0,
                    onClick: (x) => ae(i),
                    onKeydown: [
                      bt(S((x) => ae(i), ["prevent"]), ["enter"]),
                      bt(S((x) => ae(i), ["prevent"]), ["space"])
                    ],
                    onDragstart: (x) => Ye(x, i),
                    onDragover: (x) => Ke(x, i),
                    onDragleave: (x) => je(x, i),
                    onDrop: (x) => u(x, i),
                    onDragend: $
                  }, [
                    e("i", Sn, n(i.collapsed ? "›" : "⌄"), 1),
                    t[68] || (t[68] = e("i", {
                      class: "fo-folder-icon",
                      "aria-hidden": "true"
                    }, null, -1)),
                    e("span", null, n(i.title), 1),
                    e("small", null, n(i.count), 1)
                  ], 46, xn)) : (o(), l("div", {
                    key: 2,
                    role: "button",
                    tabindex: "0",
                    class: L(["fo-bili-folder", {
                      on: i.selected,
                      dragging: me.value === i.id,
                      "drag-before": de.value === i.id && $e.value === "before",
                      "drag-after": de.value === i.id && $e.value === "after",
                      "drag-into": de.value === i.id && $e.value === "into",
                      "target-candidate": a.value.isTargetPickMode && i.kind === "created" && !i.selected
                    }]),
                    "data-folder-id": i.id,
                    "data-folder-kind": i.kind,
                    style: ke({ "--fo-depth": i.depth }),
                    draggable: i.kind === "created",
                    onClick: (x) => ae(i),
                    onKeydown: [
                      bt(S((x) => ae(i), ["prevent"]), ["enter"]),
                      bt(S((x) => ae(i), ["prevent"]), ["space"])
                    ],
                    onDragstart: (x) => Ye(x, i),
                    onDragover: (x) => Ke(x, i),
                    onDragleave: (x) => je(x, i),
                    onDrop: (x) => u(x, i),
                    onDragend: $
                  }, [
                    t[67] || (t[67] = e("i", {
                      class: "fo-folder-icon",
                      "aria-hidden": "true"
                    }, null, -1)),
                    e("span", null, n(i.title), 1),
                    e("small", null, n(i.count), 1)
                  ], 46, wn))
                ], 64))), 128)),
                !a.value.loading && !a.value.error && !a.value.folders.length ? (o(), l("p", Mn, "暂无可用收藏夹。")) : g("", !0)
              ])
            ]),
            a.value.mode === "organizer" ? (o(), l("section", {
              key: 0,
              id: "fo-vue-main",
              ref_key: "organizerMain",
              ref: C,
              class: "fo-bili-main"
            }, [
              a.value.loading && !X.value && !ue.value ? (o(), l("div", Tn, [...t[69] || (t[69] = [
                e("i", null, null, -1),
                e("span", null, "正在读取 B站收藏内容…", -1)
              ])])) : !X.value && a.value.error && a.value.error.includes("未登录") ? (o(), l("div", Pn, [
                e("div", In, [
                  t[71] || (t[71] = e("span", { class: "fo-bili-login-icon" }, "📺", -1)),
                  t[72] || (t[72] = e("h3", null, "未检测到哔哩哔哩登录状态", -1)),
                  t[73] || (t[73] = e("p", null, "tab-Project 直接复用当前浏览器的 B站 网页会话，无需输入账号密码或扫码授权。", -1)),
                  e("div", Dn, [
                    t[70] || (t[70] = e("a", {
                      class: "fo-bili-btn-login",
                      href: "https://passport.bilibili.com/login",
                      target: "_blank",
                      rel: "noreferrer"
                    }, "前往 bilibili.com 登录 ↗", -1)),
                    e("button", {
                      type: "button",
                      class: "fo-bili-btn-refresh",
                      onClick: t[7] || (t[7] = (i) => m("organizer-refresh"))
                    }, "已登录，点击刷新 ↻")
                  ])
                ])
              ])) : !X.value && a.value.error && !ue.value ? (o(), l("p", Ln, n(a.value.error), 1)) : (o(), l(R, { key: 3 }, [
                e("header", Rn, [
                  e("div", Bn, [
                    e("div", {
                      class: L(["fo-bili-cover", { "fo-vue-cover-image": a.value.folderCover }])
                    }, [
                      a.value.folderCover ? (o(), l("img", {
                        key: 0,
                        src: a.value.folderCover,
                        alt: "",
                        referrerpolicy: "no-referrer"
                      }, null, 8, zn)) : (o(), l("i", En))
                    ], 2),
                    e("div", Fn, [
                      e("h3", null, n(a.value.folderTitle), 1),
                      e("p", null, n(a.value.folderSubtitle), 1)
                    ])
                  ]),
                  e("div", {
                    class: "card-fullscreen-bili-search fo-hero-bili-search",
                    ref_key: "searchHostRef",
                    ref: H
                  }, [
                    e("form", {
                      class: "card-fullscreen-bili-searchbar",
                      role: "search",
                      onSubmit: S($t, ["prevent"])
                    }, [
                      re(e("input", {
                        "onUpdate:modelValue": t[8] || (t[8] = (i) => ne.value = i),
                        type: "search",
                        autocomplete: "off",
                        placeholder: r(z)("bili.workspace.searchPlaceholder"),
                        "aria-label": r(z)("bili.workspace.searchAria"),
                        onFocus: At,
                        onInput: Vt
                      }, null, 40, An), [
                        [Me, ne.value]
                      ]),
                      e("button", {
                        type: "submit",
                        title: r(z)("bili.workspace.searchBtnTip")
                      }, "⌕", 8, Vn)
                    ], 32),
                    we.value ? (o(), l("div", Un, [
                      e("div", Nn, [
                        e("span", null, n(p.value), 1),
                        e("small", null, n(T.value), 1)
                      ]),
                      he.value ? (o(), l("p", Gn, "正在获取推荐 / 搜索中…")) : !q.value.length && !he.value ? (o(), l("p", qn, "暂无联想结果，按回车在插件内搜索")) : (o(!0), l(R, { key: 2 }, O(q.value, (i) => (o(), l("button", {
                        key: i.bvid || i.aid,
                        type: "button",
                        class: "card-fullscreen-bili-video-row",
                        role: "option",
                        onClick: (d) => ut(i),
                        onContextmenu: S((d) => _t(d, i), ["prevent"])
                      }, [
                        e("span", On, [
                          e("img", {
                            src: i.cover,
                            alt: "",
                            referrerpolicy: "no-referrer",
                            loading: "lazy"
                          }, null, 8, Yn),
                          i.durationText ? (o(), l("i", Kn, n(i.durationText), 1)) : g("", !0)
                        ]),
                        e("span", jn, [
                          e("strong", null, n(i.title), 1),
                          e("small", null, n(i.upper) + " · " + n(i.playText) + "播放", 1)
                        ])
                      ], 40, Wn))), 128))
                    ])) : g("", !0)
                  ], 512),
                  e("div", Hn, [
                    e("button", {
                      id: "bili-header-msg-center-btn",
                      class: L(["fm-tab bili-header-msg-btn hero-action-btn", { "is-active": r(Pi).isOpen }]),
                      type: "button",
                      title: r(z)("bili.workspace.msgCenterTip"),
                      onClick: w
                    }, [
                      t[74] || (t[74] = e("span", { class: "bili-header-msg-icon" }, "🔔", -1)),
                      e("span", Jn, n(r(z)("bili.workspace.msgBtn")), 1)
                    ], 10, Xn),
                    e("button", {
                      type: "button",
                      class: "primary hero-action-btn",
                      disabled: !a.value.videos.length,
                      onClick: t[9] || (t[9] = (i) => m("organizer-batch-toggle"))
                    }, n(a.value.batchMode ? r(z)("bili.workspace.batchBack") : r(z)("bili.workspace.batch")), 9, Qn)
                  ])
                ]),
                e("div", Zn, [
                  a.value.batchMode ? g("", !0) : (o(), l("div", ea, [
                    (o(!0), l(R, null, O([{ id: "fav_time", text: r(z)("bili.sort.favTime") }, { id: "view", text: r(z)("bili.sort.view") }, { id: "pubtime", text: r(z)("bili.sort.pubTime") }], (i) => (o(), l("button", {
                      key: i.id,
                      type: "button",
                      class: L({ on: a.value.sort === i.id }),
                      onClick: (d) => m("organizer-sort", i.id)
                    }, n(i.text), 11, ta))), 128))
                  ])),
                  e("div", ia, [
                    r(Ce).isOpen && r(Ce).bvid ? (o(), l("div", {
                      key: 0,
                      class: L(["fo-video-tab-item", { "is-collapsed": r(Ce).collapsed }]),
                      title: r(Ce).title
                    }, [
                      e("div", {
                        class: "fo-video-tab-meta",
                        onClick: ie
                      }, [
                        e("span", {
                          class: L(["fo-video-tab-pulse", { playing: r(Ce).isPlaying }])
                        }, null, 2),
                        e("span", la, n(r(Ce).title), 1)
                      ]),
                      e("div", sa, [
                        e("button", {
                          type: "button",
                          class: "fo-vtab-btn fo-vtab-close",
                          title: "关闭视频",
                          onClick: S(le, ["stop"])
                        }, " ✕ "),
                        e("button", {
                          type: "button",
                          class: "fo-vtab-btn fo-vtab-sub",
                          title: "查看该视频完整纯文本字幕",
                          onClick: S(ge, ["stop"])
                        }, " 字幕 "),
                        e("button", {
                          type: "button",
                          class: "fo-vtab-btn fo-vtab-expand",
                          title: r(Ce).collapsed ? "放大恢复视频小窗" : "聚焦视频小窗",
                          onClick: S(ie, ["stop"])
                        }, " 放大 ", 8, na)
                      ])
                    ], 10, oa)) : g("", !0)
                  ]),
                  a.value.batchMode ? (o(), l("div", aa, [
                    e("span", ra, "已选择 " + n(a.value.selectedCount) + " 项", 1),
                    e("button", {
                      type: "button",
                      onClick: t[11] || (t[11] = (i) => m("organizer-batch-all"))
                    }, "全选/取消全选"),
                    e("button", {
                      type: "button",
                      class: L({ "picking-target": a.value.isTargetPickMode }),
                      onClick: t[12] || (t[12] = (i) => a.value.isTargetPickMode ? m("organizer-cancel-move-target") : m("organizer-batch-move"))
                    }, n(a.value.isTargetPickMode ? "✕ 取消移动" : "移动到"), 3),
                    e("button", {
                      type: "button",
                      onClick: t[13] || (t[13] = (i) => m("organizer-batch-cache"))
                    }, "缓存所选"),
                    e("button", {
                      type: "button",
                      onClick: t[14] || (t[14] = (i) => m("organizer-batch-unfavorite"))
                    }, "取消收藏")
                  ])) : (o(), l("form", {
                    key: 1,
                    class: "fo-bili-search",
                    onSubmit: S(qe, ["prevent"])
                  }, [
                    re(e("input", {
                      "onUpdate:modelValue": t[10] || (t[10] = (i) => y.value = i),
                      type: "search",
                      placeholder: "请输入关键词",
                      "aria-label": "搜索当前收藏夹",
                      onInput: He,
                      onSearch: He
                    }, null, 544), [
                      [Me, y.value]
                    ]),
                    t[75] || (t[75] = e("button", {
                      type: "submit",
                      title: "搜索"
                    }, "⌕", -1))
                  ], 32))
                ]),
                a.value.error ? (o(), l("p", ua, n(a.value.error), 1)) : g("", !0),
                e("div", {
                  class: "fo-bili-grid fo-favorites-grid",
                  style: ke({ "--favorite-columns": a.value.pageSize / 3 }),
                  "aria-busy": a.value.loading
                }, [
                  a.value.videos.length ? g("", !0) : (o(), l("p", ca, n(a.value.query ? "没有找到匹配的视频。" : "这个收藏夹是空的。"), 1)),
                  (o(!0), l(R, null, O(a.value.videos, (i) => (o(), l("article", {
                    key: i.id,
                    class: L(["fo-bili-card", { "batch-selected": i.selected, "fo-single-moving": a.value.movingVideoId === i.id }]),
                    "data-batch-id": i.id,
                    onContextmenu: S((d) => Gt(d, i), ["prevent", "stop"])
                  }, [
                    e("div", pa, [
                      a.value.batchMode ? (o(), l("label", ba, [
                        e("input", {
                          type: "checkbox",
                          checked: i.selected,
                          onChange: (d) => m("organizer-batch-select", i.id)
                        }, null, 40, fa),
                        t[76] || (t[76] = e("span", null, "✓", -1))
                      ])) : g("", !0),
                      e("a", {
                        class: "fo-cover-link",
                        draggable: "false",
                        href: i.url,
                        target: "_blank",
                        rel: "noreferrer",
                        onClick: S((d) => m("organizer-play-video", i), ["prevent"])
                      }, [
                        e("img", {
                          draggable: "false",
                          loading: "lazy",
                          decoding: "async",
                          referrerpolicy: "no-referrer",
                          src: i.cover ? i.cover.replace(/^http:/, "https:") : "",
                          alt: ""
                        }, null, 8, ma)
                      ], 8, ga),
                      e("span", ha, "▣ " + n(i.playCount), 1),
                      e("span", ya, n(i.duration), 1)
                    ]),
                    e("div", _a, [
                      e("a", {
                        class: "fo-title-link fo-bili-title",
                        href: i.url,
                        target: "_blank",
                        rel: "noreferrer",
                        onClick: S((d) => m("organizer-play-video", i), ["prevent"])
                      }, n(i.title), 9, ka),
                      e("button", {
                        class: "fo-card-more",
                        type: "button",
                        "aria-label": "更多操作",
                        "aria-expanded": B.value === i.id,
                        onClick: S((d) => Ct(i.id), ["stop"])
                      }, "⋮", 8, $a),
                      B.value === i.id ? (o(), l("div", Ca, [
                        i.writable ? (o(), l("button", {
                          key: 0,
                          type: "button",
                          class: "danger",
                          onClick: (d) => St(i.id, "delete")
                        }, "取消收藏", 8, wa)) : g("", !0),
                        i.writable ? (o(), l("button", {
                          key: 1,
                          type: "button",
                          onClick: (d) => St(i.id, "move")
                        }, "移动到", 8, xa)) : g("", !0),
                        e("button", {
                          type: "button",
                          onClick: (d) => St(i.id, "subtitle")
                        }, "字幕", 8, Sa)
                      ])) : g("", !0)
                    ]),
                    e("div", Ma, [
                      e("span", {
                        class: "fo-bili-author clickable",
                        title: "点击查看 UP 主详情与近期投稿",
                        onClick: S((d) => _(d, { mid: i.authorMid, name: i.author, face: i.authorFace }), ["stop", "prevent"])
                      }, n(i.author), 9, Ta),
                      e("span", null, "收藏于 " + n(i.favoriteDate), 1)
                    ])
                  ], 42, va))), 128))
                ], 12, da),
                a.value.totalPages > 1 ? (o(), l("nav", Pa, [
                  e("div", Ia, [
                    a.value.page > 1 ? (o(), l("button", {
                      key: 0,
                      type: "button",
                      class: "fo-bili-page-btn fo-bili-page-nav",
                      disabled: a.value.loading,
                      onClick: t[15] || (t[15] = (i) => Te(a.value.page - 1))
                    }, "上一页", 8, Da)) : g("", !0),
                    (o(!0), l(R, null, O(Fe.value, (i, d) => (o(), l(R, {
                      key: `${i}-${d}`
                    }, [
                      i === "ellipsis-left" || i === "ellipsis-right" ? (o(), l("span", La, "...")) : (o(), l("button", {
                        key: 1,
                        type: "button",
                        class: L(["fo-bili-page-btn", { active: i === a.value.page }]),
                        "aria-current": i === a.value.page ? "page" : void 0,
                        disabled: a.value.loading,
                        onClick: (x) => Te(i)
                      }, n(i), 11, Ra))
                    ], 64))), 128)),
                    a.value.page < a.value.totalPages ? (o(), l("button", {
                      key: 1,
                      type: "button",
                      class: "fo-bili-page-btn fo-bili-page-nav",
                      disabled: a.value.loading,
                      onClick: t[16] || (t[16] = (i) => Te(a.value.page + 1))
                    }, "下一页", 8, Ba)) : g("", !0)
                  ]),
                  e("div", za, [
                    e("span", null, "共 " + n(a.value.totalPages) + " 页 / " + n(a.value.totalItems) + " 个，跳至", 1),
                    re(e("input", {
                      "onUpdate:modelValue": t[17] || (t[17] = (i) => De.value = i),
                      type: "text",
                      inputmode: "numeric",
                      class: "fo-bili-page-input",
                      disabled: a.value.loading,
                      "aria-label": "跳转页码",
                      onKeydown: t[18] || (t[18] = (i) => r(Et)(i, Ae))
                    }, null, 40, Ea), [
                      [Me, De.value]
                    ]),
                    t[77] || (t[77] = e("span", null, "页", -1))
                  ])
                ])) : g("", !0)
              ], 64))
            ], 512)) : a.value.mode === "cache" ? (o(), l("section", {
              key: 1,
              id: "fo-vue-cache-main",
              ref_key: "organizerMain",
              ref: C,
              class: "fo-bili-main"
            }, [
              I.value ? (o(), Dt(Vl, {
                key: 0,
                active: r(P),
                onBack: t[19] || (t[19] = (i) => I.value = !1)
              }, null, 8, ["active"])) : (o(), l(R, { key: 1 }, [
                e("header", Fa, [
                  e("div", Aa, [
                    t[79] || (t[79] = e("div", { class: "fo-bili-cover" }, "💾", -1)),
                    e("div", Va, [
                      t[78] || (t[78] = e("h3", null, "缓存视频", -1)),
                      e("p", null, n(a.value.cachedVideos.length) + " 个缓存记录 · 点击缓存设置管理存放目录", 1)
                    ])
                  ]),
                  e("div", Ua, [
                    e("button", {
                      type: "button",
                      class: "primary",
                      onClick: t[20] || (t[20] = (i) => m("organizer-open"))
                    }, "返回收藏夹"),
                    e("button", {
                      type: "button",
                      onClick: t[21] || (t[21] = (i) => I.value = !0)
                    }, "缓存设置")
                  ])
                ]),
                a.value.cacheLoading ? (o(), l("div", Na, [...t[80] || (t[80] = [
                  e("i", null, null, -1),
                  e("span", null, "正在读取本地缓存…", -1)
                ])])) : (o(), l("div", {
                  key: 1,
                  class: "fo-bili-grid fo-favorites-grid fo-cached-video-grid",
                  style: ke({ "--favorite-columns": E.value })
                }, [
                  a.value.cachedVideos.length ? g("", !0) : (o(), l("p", Ga, "还没有缓存视频。可从视频卡片的“更多操作”中选择“缓存视频”。")),
                  (o(!0), l(R, null, O(ce.value, (i) => (o(), l("article", {
                    key: i.id,
                    class: "fo-bili-card fo-cached-video-card"
                  }, [
                    e("div", qa, [
                      e("button", {
                        class: "fo-cached-play",
                        type: "button",
                        onClick: (d) => m("cache-play", i.id)
                      }, [
                        e("img", {
                          loading: "lazy",
                          referrerpolicy: "no-referrer",
                          src: i.cover,
                          alt: ""
                        }, null, 8, Oa),
                        t[81] || (t[81] = e("span", { class: "fo-cached-local-badge" }, "LOCAL", -1))
                      ], 8, Wa)
                    ]),
                    e("div", Ya, [
                      e("button", {
                        class: "fo-title-link fo-bili-title fo-cached-title",
                        type: "button",
                        onClick: (d) => m("cache-play", i.id)
                      }, n(i.title), 9, Ka),
                      e("button", {
                        class: "fo-card-more",
                        type: "button",
                        "aria-label": "删除缓存",
                        onClick: (d) => m("cache-delete", i.id)
                      }, "×", 8, ja)
                    ]),
                    e("div", Ha, [
                      e("span", null, n(i.sizeText), 1),
                      e("span", null, "缓存于 " + n(i.cachedDate), 1)
                    ])
                  ]))), 128))
                ], 4)),
                U.value > 1 ? (o(), l("div", Xa, [
                  e("button", {
                    type: "button",
                    class: "fo-btn",
                    disabled: F.value <= 1,
                    onClick: t[22] || (t[22] = (i) => F.value--)
                  }, "‹ 上一页", 8, Ja),
                  e("span", Qa, n(F.value) + " / " + n(U.value), 1),
                  e("button", {
                    type: "button",
                    class: "fo-btn",
                    disabled: F.value >= U.value,
                    onClick: t[23] || (t[23] = (i) => F.value++)
                  }, "下一页 ›", 8, Za)
                ])) : g("", !0)
              ], 64))
            ], 512)) : a.value.mode === "recommendations" ? (o(), l("section", {
              key: 2,
              id: "fo-vue-recommend-main",
              ref_key: "organizerMain",
              ref: C,
              class: "fo-bili-main"
            }, [
              e("header", er, [
                t[82] || (t[82] = e("div", { class: "fo-bili-cover fo-vue-recommend-cover" }, [
                  e("span", null, "✨")
                ], -1)),
                e("div", tr, [
                  e("div", ir, [
                    e("h3", null, n(a.value.specialTitle), 1)
                  ]),
                  e("p", null, n(a.value.specialSubtitle), 1)
                ]),
                e("div", {
                  class: "card-fullscreen-bili-search fo-hero-bili-search",
                  ref_key: "searchHostRef",
                  ref: H
                }, [
                  e("form", {
                    class: "card-fullscreen-bili-searchbar",
                    role: "search",
                    onSubmit: S($t, ["prevent"])
                  }, [
                    re(e("input", {
                      "onUpdate:modelValue": t[24] || (t[24] = (i) => ne.value = i),
                      type: "search",
                      autocomplete: "off",
                      placeholder: r(z)("bili.workspace.searchPlaceholder"),
                      "aria-label": r(z)("bili.workspace.searchAria"),
                      onFocus: At,
                      onInput: Vt
                    }, null, 40, or), [
                      [Me, ne.value]
                    ]),
                    e("button", {
                      type: "submit",
                      title: r(z)("bili.workspace.searchBtnTip")
                    }, "⌕", 8, lr)
                  ], 32),
                  we.value ? (o(), l("div", sr, [
                    e("div", nr, [
                      e("span", null, n(p.value), 1),
                      e("small", null, n(T.value), 1)
                    ]),
                    he.value ? (o(), l("p", ar, "正在获取推荐 / 搜索中…")) : !q.value.length && !he.value ? (o(), l("p", rr, "暂无联想结果，按回车在插件内搜索")) : (o(!0), l(R, { key: 2 }, O(q.value, (i) => (o(), l("button", {
                      key: i.bvid || i.aid,
                      type: "button",
                      class: "card-fullscreen-bili-video-row",
                      role: "option",
                      onClick: (d) => ut(i),
                      onContextmenu: S((d) => _t(d, i), ["prevent"])
                    }, [
                      e("span", dr, [
                        e("img", {
                          src: i.cover,
                          alt: "",
                          referrerpolicy: "no-referrer",
                          loading: "lazy"
                        }, null, 8, cr),
                        i.durationText ? (o(), l("i", vr, n(i.durationText), 1)) : g("", !0)
                      ]),
                      e("span", pr, [
                        e("strong", null, n(i.title), 1),
                        e("small", null, n(i.upper) + " · " + n(i.playText) + "播放", 1)
                      ])
                    ], 40, ur))), 128))
                  ])) : g("", !0)
                ], 512),
                e("div", br, [
                  e("button", {
                    type: "button",
                    onClick: t[25] || (t[25] = (i) => m("organizer-open"))
                  }, "返回收藏夹")
                ])
              ]),
              X.value ? (o(), l(R, { key: 0 }, [
                e("div", fr, [
                  e("div", gr, [
                    e("span", mr, "搜索结果：" + n(Ve.value), 1)
                  ]),
                  e("div", { class: "fo-bili-actions" }, [
                    e("button", {
                      type: "button",
                      onClick: kt
                    }, "返回个性推荐")
                  ])
                ]),
                Je.value ? (o(), l("div", hr, [...t[83] || (t[83] = [
                  e("i", null, null, -1),
                  e("span", null, "正在搜索 B站视频…", -1)
                ])])) : Qe.value ? (o(), l("div", yr, [
                  e("p", null, n(Qe.value), 1),
                  e("button", {
                    type: "button",
                    class: "fo-btn",
                    onClick: t[26] || (t[26] = (i) => dt(Ve.value, J.value))
                  }, "重试")
                ])) : (o(), l(R, { key: 2 }, [
                  e("div", _r, [
                    Ze.value.length ? g("", !0) : (o(), l("p", kr, "没有找到相关视频，换个关键词试试。")),
                    (o(!0), l(R, null, O(Ze.value, (i) => (o(), l("article", {
                      key: i.bvid || i.aid,
                      class: "fo-bili-card",
                      onContextmenu: S((d) => _t(d, i), ["prevent", "stop"])
                    }, [
                      e("div", Cr, [
                        e("a", {
                          class: "fo-cover-link",
                          href: `https://www.bilibili.com/video/${i.bvid || `av${i.aid}`}`,
                          onClick: S((d) => ut(i), ["prevent"])
                        }, [
                          e("img", {
                            loading: "lazy",
                            decoding: "async",
                            referrerpolicy: "no-referrer",
                            src: i.cover,
                            alt: ""
                          }, null, 8, xr)
                        ], 8, wr),
                        e("span", Sr, "▣ " + n(i.playText), 1),
                        e("span", Mr, n(i.durationText), 1)
                      ]),
                      e("div", Tr, [
                        e("a", {
                          class: "fo-title-link fo-bili-title",
                          href: `https://www.bilibili.com/video/${i.bvid || `av${i.aid}`}`,
                          onClick: S((d) => ut(i), ["prevent"])
                        }, n(i.title), 9, Pr)
                      ]),
                      e("div", Ir, [
                        e("span", null, n(i.upper), 1)
                      ])
                    ], 40, $r))), 128))
                  ]),
                  J.value > 1 || Xe.value ? (o(), l("div", Dr, [
                    e("button", {
                      type: "button",
                      class: "fo-btn",
                      disabled: J.value <= 1,
                      onClick: t[27] || (t[27] = (i) => dt(Ve.value, J.value - 1))
                    }, "‹ 上一页", 8, Lr),
                    e("span", Rr, n(J.value) + n(Ue.value ? ` / ${Ue.value}` : ""), 1),
                    e("button", {
                      type: "button",
                      class: "fo-btn",
                      disabled: !Xe.value,
                      onClick: t[28] || (t[28] = (i) => dt(Ve.value, J.value + 1))
                    }, "下一页 ›", 8, Br)
                  ])) : g("", !0)
                ], 64))
              ], 64)) : (o(), l(R, { key: 1 }, [
                e("div", zr, [
                  t[84] || (t[84] = e("div", { class: "fo-bili-sort" }, [
                    e("span", { class: "fo-vue-feed-label" }, "🔥 猜你喜欢与热门精选")
                  ], -1)),
                  e("div", Er, "本页共 " + n(a.value.specialVideos.length) + " 个视频", 1)
                ]),
                a.value.specialLoading ? (o(), l("div", Fr, [...t[85] || (t[85] = [
                  e("i", null, null, -1),
                  e("span", null, "正在加载个性化推荐视频…", -1)
                ])])) : a.value.specialError ? (o(), l("p", Ar, n(a.value.specialError), 1)) : (o(), l("div", {
                  key: 2,
                  class: "fo-bili-grid fo-favorites-grid",
                  style: ke({ "--favorite-columns": E.value })
                }, [
                  a.value.specialVideos.length ? g("", !0) : (o(), l("p", Vr, "暂无推荐视频。")),
                  (o(!0), l(R, null, O(a.value.specialVideos, (i) => (o(), l("article", {
                    key: i.id,
                    class: "fo-bili-card"
                  }, [
                    e("div", Ur, [
                      e("a", {
                        class: "fo-cover-link",
                        draggable: "false",
                        href: i.url,
                        target: "_blank",
                        rel: "noreferrer",
                        onClick: S((d) => m("special-play-video", i), ["prevent"])
                      }, [
                        e("img", {
                          draggable: "false",
                          loading: "lazy",
                          decoding: "async",
                          referrerpolicy: "no-referrer",
                          src: i.cover ? i.cover.replace(/^http:/, "https:") : "",
                          alt: ""
                        }, null, 8, Gr)
                      ], 8, Nr),
                      e("span", qr, "▣ " + n(i.playCount), 1),
                      e("span", Wr, n(i.duration), 1)
                    ]),
                    e("div", Or, [
                      e("a", {
                        class: "fo-title-link fo-bili-title",
                        href: i.url,
                        target: "_blank",
                        rel: "noreferrer",
                        onClick: S((d) => m("special-play-video", i), ["prevent"])
                      }, n(i.title), 9, Yr),
                      e("button", {
                        class: "fo-card-more",
                        type: "button",
                        "aria-label": "更多操作",
                        "aria-expanded": B.value === i.id,
                        onClick: S((d) => Ct(i.id), ["stop"])
                      }, "⋮", 8, Kr),
                      B.value === i.id ? (o(), l("div", jr, [
                        e("button", {
                          type: "button",
                          onClick: (d) => {
                            m("special-video-action", { video: i, id: i.id, action: "collect-inbox" }), B.value = "";
                          }
                        }, "📥 添加到收集箱", 8, Hr),
                        e("button", {
                          type: "button",
                          onClick: (d) => {
                            m("special-video-action", { id: i.id, action: "play" }), B.value = "";
                          }
                        }, "本地播放与评论", 8, Xr),
                        e("button", {
                          type: "button",
                          onClick: (d) => {
                            m("special-video-action", { id: i.id, action: "subtitle" }), B.value = "";
                          }
                        }, "字幕提取", 8, Jr),
                        e("button", {
                          type: "button",
                          onClick: (d) => {
                            m("special-video-action", { id: i.id, action: "cache" }), B.value = "";
                          }
                        }, "缓存视频", 8, Qr),
                        e("button", {
                          type: "button",
                          onClick: (d) => {
                            m("special-video-action", { id: i.id, action: "open" }), B.value = "";
                          }
                        }, "打开网页", 8, Zr)
                      ])) : g("", !0)
                    ]),
                    e("div", eu, [
                      e("span", {
                        class: "fo-bili-author clickable",
                        title: "点击查看 UP 主详情与近期投稿",
                        onClick: S((d) => _(d, { mid: i.authorMid, name: i.author, face: i.authorFace }), ["stop", "prevent"])
                      }, n(i.author), 9, tu),
                      e("span", null, n(i.favoriteDate), 1)
                    ])
                  ]))), 128))
                ], 4)),
                e("div", iu, [
                  e("button", {
                    type: "button",
                    class: "fo-btn",
                    disabled: a.value.specialLoading || a.value.specialPage <= 1,
                    onClick: t[29] || (t[29] = (i) => m("recommendations-page", a.value.specialPage - 1))
                  }, "‹ 上一页", 8, ou),
                  e("span", lu, "第 " + n(a.value.specialPage) + " 页", 1),
                  e("button", {
                    type: "button",
                    class: "fo-btn",
                    disabled: a.value.specialLoading,
                    onClick: t[30] || (t[30] = (i) => m("recommendations-page", a.value.specialPage + 1))
                  }, "下一页 ›", 8, su)
                ])
              ], 64))
            ], 512)) : a.value.mode === "following" ? (o(), l("section", {
              key: 3,
              id: "fo-vue-following-main",
              ref_key: "organizerMain",
              ref: C,
              class: "fo-bili-main"
            }, [
              e("header", nu, [
                t[86] || (t[86] = e("div", { class: "fo-bili-cover fo-vue-following-cover" }, [
                  e("span", null, "📺")
                ], -1)),
                e("div", au, [
                  e("div", ru, [
                    e("h3", null, n(a.value.specialTitle), 1),
                    a.value.specialBadge !== `第 ${a.value.specialPage} 页` ? (o(), l("span", uu, n(a.value.specialBadge), 1)) : g("", !0)
                  ]),
                  e("p", null, n(a.value.specialSubtitle), 1)
                ]),
                e("div", du, [
                  e("div", {
                    class: "fo-up-groups-list",
                    onWheel: t[31] || (t[31] = //@ts-ignore
                    (...i) => r(Qt) && r(Qt)(...i))
                  }, [
                    (o(!0), l(R, null, O(a.value.followingGroups, (i) => (o(), l("button", {
                      key: i.id,
                      type: "button",
                      class: L(["fo-up-group-chip", { active: i.active }]),
                      onClick: (d) => m("following-group", i.id)
                    }, [
                      _e(n(i.child ? "↳ " : "") + n(i.name) + " ", 1),
                      e("small", vu, n(i.count), 1)
                    ], 10, cu))), 128))
                  ], 32),
                  e("div", pu, [
                    e("button", {
                      id: "bili-following-up-group-manager",
                      type: "button",
                      title: r(z)("bili.workspace.upGroupManagerTip"),
                      onClick: t[32] || (t[32] = (i) => m("manage-up-groups"))
                    }, n(r(z)("bili.workspace.upGroupManager")), 9, bu)
                  ])
                ]),
                e("div", fu, [
                  e("button", {
                    type: "button",
                    onClick: t[33] || (t[33] = (i) => m("organizer-open"))
                  }, "返回收藏夹")
                ])
              ]),
              a.value.followingMembers.length ? (o(), l("div", gu, [
                e("div", mu, [
                  e("b", null, n(a.value.specialBadge), 1),
                  e("small", null, "共 " + n(a.value.followingMembers.length) + " 位 UP 主", 1)
                ]),
                e("div", hu, [
                  e("button", {
                    type: "button",
                    class: L(["fo-up-member-chip", { active: !a.value.followingMembers.some((i) => i.active) }]),
                    onClick: t[34] || (t[34] = (i) => m("following-member", ""))
                  }, "全部UP", 2),
                  (o(!0), l(R, null, O(a.value.followingMembers, (i) => (o(), l("button", {
                    key: i.id,
                    type: "button",
                    class: L(["fo-up-member-chip", { active: i.active }]),
                    title: `左键筛选「${i.name}」，右键预览近期投稿`,
                    onClick: (d) => m("following-member", i.id),
                    onContextmenu: S((d) => m("following-preview-member", { id: i.id, clientX: d.clientX, clientY: d.clientY }), ["prevent"])
                  }, [
                    i.face ? (o(), l("img", {
                      key: 0,
                      loading: "lazy",
                      referrerpolicy: "no-referrer",
                      src: i.face,
                      alt: ""
                    }, null, 8, _u)) : g("", !0),
                    e("span", null, n(i.name), 1)
                  ], 42, yu))), 128))
                ]),
                e("button", {
                  type: "button",
                  class: "fo-btn-manage-members",
                  onClick: t[35] || (t[35] = (i) => m("following-manage-groups", "members"))
                }, "＋ 管理成员")
              ])) : g("", !0),
              e("div", ku, [
                t[87] || (t[87] = e("div", { class: "fo-bili-sort" }, [
                  e("span", { class: "fo-vue-feed-label" }, "⚡ UP 主最新投稿动态")
                ], -1)),
                e("div", $u, "本页共 " + n(a.value.specialVideos.length) + " 个视频", 1)
              ]),
              a.value.specialLoading ? (o(), l("div", Cu, [...t[88] || (t[88] = [
                e("i", null, null, -1),
                e("span", null, "正在读取关注 UP 主更新…", -1)
              ])])) : a.value.specialError ? (o(), l("p", wu, n(a.value.specialError), 1)) : (o(), l("div", {
                key: 3,
                class: "fo-bili-grid fo-favorites-grid",
                style: ke({ "--favorite-columns": E.value })
              }, [
                a.value.specialVideos.length ? g("", !0) : (o(), l("p", xu, "暂无最新关注视频动态。")),
                (o(!0), l(R, null, O(a.value.specialVideos, (i) => (o(), l("article", {
                  key: i.id,
                  class: "fo-bili-card"
                }, [
                  e("div", Su, [
                    e("a", {
                      class: "fo-cover-link",
                      draggable: "false",
                      href: i.url,
                      target: "_blank",
                      rel: "noreferrer",
                      onClick: S((d) => m("special-play-video", i), ["prevent"])
                    }, [
                      e("img", {
                        draggable: "false",
                        loading: "lazy",
                        decoding: "async",
                        referrerpolicy: "no-referrer",
                        src: i.cover,
                        alt: ""
                      }, null, 8, Tu)
                    ], 8, Mu),
                    e("span", Pu, "▣ " + n(i.playCount), 1),
                    e("span", Iu, n(i.duration), 1)
                  ]),
                  e("div", Du, [
                    e("a", {
                      class: "fo-title-link fo-bili-title",
                      href: i.url,
                      target: "_blank",
                      rel: "noreferrer",
                      onClick: S((d) => m("special-play-video", i), ["prevent"])
                    }, n(i.title), 9, Lu),
                    e("button", {
                      class: "fo-card-more",
                      type: "button",
                      "aria-label": "更多操作",
                      "aria-expanded": B.value === i.id,
                      onClick: S((d) => Ct(i.id), ["stop"])
                    }, "⋮", 8, Ru),
                    B.value === i.id ? (o(), l("div", Bu, [
                      e("button", {
                        type: "button",
                        onClick: (d) => {
                          m("special-video-action", { video: i, id: i.id, action: "play" }), B.value = "";
                        }
                      }, "本地播放与评论", 8, zu),
                      e("button", {
                        type: "button",
                        onClick: (d) => {
                          m("special-video-action", { video: i, id: i.id, action: "subtitle" }), B.value = "";
                        }
                      }, "字幕提取", 8, Eu),
                      e("button", {
                        type: "button",
                        onClick: (d) => {
                          m("special-video-action", { video: i, id: i.id, action: "cache" }), B.value = "";
                        }
                      }, "缓存视频", 8, Fu),
                      e("button", {
                        type: "button",
                        onClick: (d) => {
                          m("special-video-action", { video: i, id: i.id, action: "open" }), B.value = "";
                        }
                      }, "打开网页", 8, Au)
                    ])) : g("", !0)
                  ]),
                  e("div", Vu, [
                    e("span", {
                      class: "fo-bili-author clickable",
                      title: "点击查看 UP 主详情与近期投稿",
                      onClick: S((d) => _(d, { mid: i.authorMid, name: i.author, face: i.authorFace }), ["stop", "prevent"])
                    }, n(i.author), 9, Uu),
                    e("span", null, n(i.favoriteDate), 1)
                  ])
                ]))), 128))
              ], 4)),
              e("div", Nu, [
                e("button", {
                  type: "button",
                  class: "fo-btn",
                  disabled: a.value.specialLoading || a.value.specialPage <= 1,
                  onClick: t[36] || (t[36] = (i) => m("following-page", a.value.specialPage - 1))
                }, "‹ 上一页", 8, Gu),
                e("span", qu, "第 " + n(a.value.specialPage) + " 页", 1),
                e("button", {
                  type: "button",
                  class: "fo-btn",
                  disabled: a.value.specialLoading || !a.value.followingHasMore,
                  onClick: t[37] || (t[37] = (i) => m("following-page", a.value.specialPage + 1))
                }, "下一页 ›", 8, Wu)
              ])
            ], 512)) : a.value.mode === "subscription" ? (o(), l("section", Ou, [
              e("div", Yu, [
                a.value.subscriptionLoading ? (o(), l("div", Ku, [...t[89] || (t[89] = [
                  e("i", null, null, -1),
                  e("span", null, "正在读取视频与 AI 字幕稿…", -1)
                ])])) : a.value.subscriptionError ? (o(), l("p", ju, "读取失败：" + n(a.value.subscriptionError), 1)) : !a.value.subscriptionCurrent && !a.value.subscriptionChannels.length ? (o(), l("div", Hu, "暂无正在播放的视频。")) : (o(), Dt(el, { key: 3 }))
              ])
            ])) : a.value.mode === "radio" ? (o(), l("section", Xu, [
              e("header", Ju, [
                e("div", Qu, [
                  e("div", {
                    class: L(["fo-bili-cover fo-vue-radio-cover", { spinning: r(ee).playing }])
                  }, [...t[90] || (t[90] = [
                    e("span", null, "📻", -1)
                  ])], 2),
                  e("div", Zu, [
                    e("div", ed, [
                      t[92] || (t[92] = e("h3", null, "B站电台", -1)),
                      r(ee).active ? (o(), l("span", {
                        key: 0,
                        class: L(["fo-radio-live-pill", { playing: r(ee).playing }])
                      }, [
                        t[91] || (t[91] = e("i", {
                          class: "eq-bars",
                          "aria-hidden": "true"
                        }, [
                          e("b"),
                          e("b"),
                          e("b")
                        ], -1)),
                        e("span", null, n(r(ee).playing ? "正在播" : "已暂停") + " · " + n(r(ee).title), 1)
                      ], 2)) : g("", !0)
                    ]),
                    t[93] || (t[93] = e("p", null, "直接选择左侧 B 站收藏夹与视频播放音频，支持封面舞台上下曲切换与跨刷新不断声", -1))
                  ])
                ]),
                e("div", td, [
                  e("button", {
                    type: "button",
                    onClick: t[38] || (t[38] = (i) => m("organizer-open"))
                  }, "← 返回收藏夹")
                ])
              ]),
              e("div", id, [
                e("aside", od, [
                  t[94] || (t[94] = e("p", { class: "sw-title" }, "收藏夹", -1)),
                  e("div", ld, [
                    (o(!0), l(R, null, O(r(W).radioFolders, (i) => (o(), l("button", {
                      key: i.id,
                      type: "button",
                      class: L(["bili-radio-folder", { on: We.value === "folder" && i.id === r(W).radioActiveFolderId }]),
                      onClick: (d) => ai(i.id)
                    }, [
                      e("span", null, n(i.title), 1),
                      e("span", null, n(i.count), 1)
                    ], 10, sd))), 128)),
                    r(W).radioFolders.length ? g("", !0) : (o(), l("p", nd, n(r(W).radioLoading ? "加载中…" : "暂无收藏夹"), 1))
                  ])
                ]),
                e("section", ad, [
                  e("div", rd, [
                    t[95] || (t[95] = e("p", {
                      id: "bili-radio-library-title",
                      class: "sw-title"
                    }, "收藏夹视频", -1)),
                    et.value > 1 ? (o(), l("div", ud, [
                      e("button", {
                        type: "button",
                        disabled: Re.value <= 1,
                        "aria-label": "上一页",
                        onClick: t[39] || (t[39] = (i) => Re.value--)
                      }, "‹", 8, dd),
                      e("span", null, n(Re.value) + " / " + n(et.value), 1),
                      e("button", {
                        type: "button",
                        disabled: Re.value >= et.value,
                        "aria-label": "下一页",
                        onClick: t[40] || (t[40] = (i) => Re.value++)
                      }, "›", 8, cd)
                    ])) : g("", !0)
                  ]),
                  r(W).radioError ? (o(), l("p", vd, n(r(W).radioError), 1)) : g("", !0),
                  e("div", pd, [
                    (o(!0), l(R, null, O(si.value, (i) => (o(), l("article", {
                      key: i.bvid,
                      class: L(["fo-bili-card bili-radio-card", { "is-playing": Q.value?.bvid === i.bvid && tt.value }]),
                      title: `${i.title} (点击直接播放，点击 ♥ 喜欢)`,
                      onClick: (d) => ri(i)
                    }, [
                      e("div", fd, [
                        i.cover ? (o(), l("img", {
                          key: 0,
                          src: i.cover,
                          alt: "",
                          loading: "lazy",
                          referrerpolicy: "no-referrer"
                        }, null, 8, gd)) : (o(), l("span", md)),
                        pt(i.duration) ? (o(), l("span", hd, n(pt(i.duration)), 1)) : g("", !0)
                      ]),
                      e("div", yd, [
                        e("div", _d, [
                          e("span", kd, n(i.title), 1),
                          e("button", {
                            type: "button",
                            class: L(["fo-card-more bili-radio-like-btn", { liked: r(Se).isLiked(i.bvid) }]),
                            title: r(Se).isLiked(i.bvid) ? "取消喜欢" : "添加到我喜欢的电台",
                            "aria-label": r(Se).isLiked(i.bvid) ? "取消喜欢" : "喜欢",
                            onClick: S((d) => {
                              r(Se).toggleLike(i);
                            }, ["stop"])
                          }, n(r(Se).isLiked(i.bvid) ? "♥" : "♡"), 11, $d)
                        ]),
                        e("div", Cd, [
                          e("span", null, n(i.author || "Bilibili"), 1),
                          Q.value?.bvid === i.bvid && tt.value ? (o(), l("span", wd, "♪ 播放中")) : (o(), l("span", xd, "▶ 播放"))
                        ])
                      ])
                    ], 10, bd))), 128)),
                    r(W).radioVideos.length ? g("", !0) : (o(), l("p", Sd, n(r(W).radioLoading ? "读取视频中…" : "此收藏夹暂无可播放视频"), 1))
                  ])
                ]),
                e("section", Md, [
                  e("div", Td, [
                    e("button", {
                      type: "button",
                      class: L(["bili-radio-liked-pill", { active: We.value === "liked" }]),
                      title: "播放「我喜欢的电台」中收藏的视频",
                      onClick: ui
                    }, [
                      t[96] || (t[96] = e("span", { class: "heart" }, "♥", -1)),
                      t[97] || (t[97] = e("span", null, "我喜欢的电台", -1)),
                      e("small", null, n(ni.value), 1)
                    ], 2),
                    e("span", {
                      class: "bili-radio-folder-chip",
                      title: Be.value
                    }, " 📂 " + n(Be.value) + "（" + n(xe.value.length) + "） ", 9, Pd)
                  ]),
                  e("div", Id, [
                    Q.value ? (o(), l(R, { key: 0 }, [
                      Q.value.cover ? (o(), l("div", {
                        key: 0,
                        class: "bili-radio-stage-backdrop",
                        style: ke({ backgroundImage: `url('${Q.value.cover}')` })
                      }, null, 4)) : g("", !0),
                      e("div", Dd, [
                        e("button", {
                          type: "button",
                          class: L(["bili-radio-stage-cover-btn", { playing: Oe.value }]),
                          title: Oe.value ? "暂停播放" : "点击播放当前封面曲目",
                          onClick: Kt
                        }, [
                          Q.value.cover ? (o(), l("img", {
                            key: 0,
                            src: Q.value.cover,
                            alt: Q.value.title,
                            referrerpolicy: "no-referrer"
                          }, null, 8, Rd)) : (o(), l("span", Bd, "📻")),
                          e("span", zd, [
                            e("span", Ed, n(tt.value && r(ee).loading ? "读取音轨…" : Oe.value ? "⏸ 暂停" : "▶ 播放"), 1)
                          ]),
                          Oe.value ? (o(), l("span", Fd, "♪ 播放中")) : pt(Q.value.duration) ? (o(), l("span", Ad, n(pt(Q.value.duration)), 1)) : g("", !0)
                        ], 10, Ld),
                        e("div", Vd, [
                          e("h4", {
                            class: "bili-radio-stage-title",
                            title: Q.value.title
                          }, n(Q.value.title), 9, Ud),
                          e("div", Nd, [
                            e("span", null, n(Q.value.author || "Bilibili"), 1),
                            t[98] || (t[98] = e("span", { class: "dot" }, "·", -1)),
                            e("span", null, n(Be.value), 1),
                            Ot.value ? (o(), l("span", Gd, n(Ot.value), 1)) : g("", !0)
                          ]),
                          tt.value ? (o(), l("div", qd, [
                            e("div", Wd, [
                              e("span", {
                                style: ke({ width: `${r(ee).progressPercent || 0}%` })
                              }, null, 4)
                            ]),
                            e("div", Od, [
                              e("span", null, n(r(ee).formattedCurrent), 1),
                              e("span", null, n(r(ee).formattedDuration), 1)
                            ])
                          ])) : g("", !0)
                        ]),
                        e("div", Yd, [
                          e("button", {
                            type: "button",
                            class: "bili-radio-ctrl-btn",
                            disabled: xe.value.length <= 1,
                            title: "文件夹上一首",
                            "aria-label": "文件夹上一首",
                            onClick: t[41] || (t[41] = (i) => Yt(-1))
                          }, " ⏮ ", 8, Kd),
                          e("button", {
                            type: "button",
                            class: "bili-radio-ctrl-btn primary",
                            title: Oe.value ? "暂停" : "播放",
                            "aria-label": Oe.value ? "暂停" : "播放",
                            onClick: Kt
                          }, n(Oe.value ? "⏸" : "▶"), 9, jd),
                          e("button", {
                            type: "button",
                            class: "bili-radio-ctrl-btn",
                            disabled: xe.value.length <= 1,
                            title: "文件夹下一首",
                            "aria-label": "文件夹下一首",
                            onClick: t[42] || (t[42] = (i) => Yt(1))
                          }, " ⏭ ", 8, Hd),
                          e("button", {
                            type: "button",
                            class: L(["bili-radio-ctrl-btn like", { liked: r(Se).isLiked(Q.value.bvid) }]),
                            title: r(Se).isLiked(Q.value.bvid) ? "取消喜欢" : "添加到我喜欢的电台",
                            "aria-label": r(Se).isLiked(Q.value.bvid) ? "取消喜欢" : "喜欢",
                            onClick: t[43] || (t[43] = (i) => {
                              r(Se).toggleLike(Q.value);
                            })
                          }, n(r(Se).isLiked(Q.value.bvid) ? "♥" : "♡"), 11, Xd)
                        ])
                      ])
                    ], 64)) : (o(), l("p", Jd, n(r(W).radioLoading ? "正在读取收藏夹封面…" : "选择左侧 B 站收藏夹，即可显示封面并直接连播。"), 1))
                  ]),
                  e("div", Qd, [
                    e("button", {
                      id: "bili-radio-play",
                      type: "button",
                      disabled: !xe.value.length,
                      onClick: t[44] || (t[44] = (i) => jt(!1))
                    }, "▶ 顺序播放", 8, Zd),
                    e("button", {
                      id: "bili-radio-shuffle",
                      type: "button",
                      disabled: !xe.value.length,
                      onClick: t[45] || (t[45] = (i) => jt(!0))
                    }, "🔀 随机播放", 8, ec)
                  ])
                ])
              ])
            ])) : g("", !0)
          ], 38)
        ])
      ]),
      t[111] || (t[111] = e("div", {
        class: "fm-pane",
        id: "pane-sub-video",
        hidden: "",
        style: { display: "none !important" }
      }, null, -1)),
      Ie(Sl),
      Ie(Us),
      K.value.visible && K.value.video ? (o(), l("div", {
        key: 0,
        ref_key: "videoMenuRef",
        ref: A,
        class: "fo-context-menu",
        role: "menu",
        style: ke(r(te)),
        onClick: t[55] || (t[55] = S(() => {
        }, ["stop"]))
      }, [
        e("div", {
          class: "fo-context-header",
          title: K.value.video.title
        }, n(K.value.video.title), 9, tc),
        t[108] || (t[108] = e("div", { class: "fo-context-divider" }, null, -1)),
        e("button", {
          type: "button",
          class: "fo-context-item",
          onClick: t[46] || (t[46] = (i) => Le("play"))
        }, [...t[99] || (t[99] = [
          e("span", { class: "fo-context-icon" }, "▶", -1),
          _e(" 小窗播放视频 ", -1)
        ])]),
        t[109] || (t[109] = e("div", { class: "fo-context-divider" }, null, -1)),
        K.value.video.writable ? (o(), l("button", {
          key: 0,
          type: "button",
          class: "fo-context-item danger",
          onClick: t[47] || (t[47] = (i) => Le("delete"))
        }, [...t[100] || (t[100] = [
          e("span", { class: "fo-context-icon" }, "🗑", -1),
          _e(" 取消收藏 ", -1)
        ])])) : g("", !0),
        K.value.video.writable ? (o(), l("button", {
          key: 1,
          type: "button",
          class: "fo-context-item",
          onClick: t[48] || (t[48] = (i) => Le("move"))
        }, [...t[101] || (t[101] = [
          e("span", { class: "fo-context-icon" }, "📁", -1),
          _e(" 移动到… ", -1)
        ])])) : g("", !0),
        K.value.video.writable ? (o(), l("div", ic)) : g("", !0),
        e("button", {
          type: "button",
          class: "fo-context-item",
          onClick: t[49] || (t[49] = (i) => Le("open"))
        }, [...t[102] || (t[102] = [
          e("span", { class: "fo-context-icon" }, "↗", -1),
          _e(" 跳转到 B站 ", -1)
        ])]),
        e("button", {
          type: "button",
          class: "fo-context-item",
          onClick: t[50] || (t[50] = (i) => Le("copy-link"))
        }, [...t[103] || (t[103] = [
          e("span", { class: "fo-context-icon" }, "📋", -1),
          _e(" 复制链接 ", -1)
        ])]),
        e("button", {
          type: "button",
          class: "fo-context-item",
          onClick: t[51] || (t[51] = (i) => Le("cache"))
        }, [...t[104] || (t[104] = [
          e("span", { class: "fo-context-icon" }, "💾", -1),
          _e(" 缓存视频 ", -1)
        ])]),
        e("button", {
          type: "button",
          class: "fo-context-item",
          onClick: t[52] || (t[52] = (i) => Le("add-radio"))
        }, [...t[105] || (t[105] = [
          e("span", { class: "fo-context-icon" }, "📻", -1),
          _e(" 添加到电台 ", -1)
        ])]),
        t[110] || (t[110] = e("div", { class: "fo-context-divider" }, null, -1)),
        e("button", {
          type: "button",
          class: "fo-context-item",
          onClick: t[53] || (t[53] = (i) => Le("create-task"))
        }, [...t[106] || (t[106] = [
          e("span", { class: "fo-context-icon" }, "📋", -1),
          _e(" 创建任务 ", -1)
        ])]),
        e("button", {
          type: "button",
          class: "fo-context-item",
          onClick: t[54] || (t[54] = (i) => Le("subtitle"))
        }, [...t[107] || (t[107] = [
          e("span", { class: "fo-context-icon" }, "▤", -1),
          _e(" 字幕转文本 ", -1)
        ])])
      ], 4)) : g("", !0)
    ], 2));
  }
}), Cc = /* @__PURE__ */ ot(oc, [["__scopeId", "data-v-91e46c7d"]]);
export {
  Cc as default
};
