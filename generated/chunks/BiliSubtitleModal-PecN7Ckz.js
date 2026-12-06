import { A as F } from "./AppIcon-CffZG8Sg.js";
import { s as n, f as u } from "./up-group-manager-store-C2_LKebB.js";
import { biliMiniPlayerState as X } from "./mini-player-store-9Yqz3ewp.js";
import { c as Y } from "./subtitle-follow-CMrW8CCD.js";
import { d as A, w as h, b as R, o as q, e as l, y as H, u as o, f as r, i as s, t as m, l as y, j as $, F as K, k as U, h as W, g as j, D as G, s as v, x as J, n as Q } from "./vendor-vue-DOKIb4WN.js";
import { _ as Z } from "./_plugin-vue_export-helper-ChBdJx0p.js";
const ee = {
  key: 0,
  class: "bili-sub-modal-overlay"
}, te = { class: "bili-sub-modal-title" }, ie = ["title"], oe = {
  key: 0,
  class: "bili-sub-count"
}, ne = { class: "bili-sub-modal-actions" }, se = { class: "bili-sub-modal-body" }, le = {
  key: 0,
  class: "bili-sub-loading"
}, re = {
  key: 1,
  class: "bili-sub-error"
}, ae = ["title", "onClick"], ue = { class: "bili-sub-cue-time" }, ce = { class: "bili-sub-cue-text" }, de = ["value"], me = /* @__PURE__ */ A({
  __name: "BiliSubtitleModal",
  setup(be) {
    const p = v(null), b = v(null);
    let k = !1, M = 0, C = 0, x = 0, _ = 0;
    const w = v(0);
    let c = null;
    function E() {
      const e = document.querySelector(".bili-mini-screen video, .bili-sub-screen video");
      e && Number.isFinite(e.currentTime) ? w.value = e.currentTime : Number.isFinite(X.currentTime) && (w.value = X.currentTime);
    }
    const g = J(() => {
      const e = w.value;
      if (!n.cues || !n.cues.length) return -1;
      const i = n.cues.findIndex((t) => e >= t.from && e <= t.to);
      if (i !== -1) return i;
      for (let t = n.cues.length - 1; t >= 0; t--)
        if (e >= n.cues[t].from) return t;
      return 0;
    });
    function L(e) {
      const i = Math.floor(e / 60), t = Math.floor(e % 60);
      return `${i}:${String(t).padStart(2, "0")}`;
    }
    const S = v(null), D = v(null), a = Y(() => D.value, () => S.value);
    function T(e = !0) {
      Q(() => a.follow(e));
    }
    h(g, () => {
      n.isOpen && T();
    });
    function N(e) {
      const i = document.querySelector(".bili-mini-screen video, .bili-sub-screen video");
      i && (i.currentTime = Math.max(0, e), i.paused && i.play()), w.value = e;
    }
    h(() => n.isOpen, (e) => {
      e ? (E(), c = setInterval(E, 300), setTimeout(() => {
        T(!1);
      }, 120)) : (a.reset(), c && (clearInterval(c), c = null));
    }, { immediate: !0 }), h(() => n.loading, (e) => {
      !e && n.cues.length && setTimeout(() => {
        T(!1);
      }, 120);
    });
    function O(e) {
      if (e.target.closest("button, a, input")) return;
      k = !0;
      const i = p.value;
      if (!i) return;
      const t = i.getBoundingClientRect();
      x = t.left, _ = t.top, M = e.clientX, C = e.clientY, b.value = { x, y: _ };
      const d = (I) => {
        if (!k) return;
        const z = I.clientX - M, V = I.clientY - C;
        b.value = {
          x: Math.max(10, Math.min(window.innerWidth - 100, x + z)),
          y: Math.max(10, Math.min(window.innerHeight - 80, _ + V))
        };
      }, f = () => {
        k = !1, window.removeEventListener("mousemove", d), window.removeEventListener("mouseup", f);
      };
      window.addEventListener("mousemove", d), window.addEventListener("mouseup", f);
    }
    function P(e) {
      e.key === "Escape" && n.isOpen && u.close();
    }
    function B(e) {
      if (!(!n.isOpen || !p.value) && !p.value.contains(e.target)) {
        if (e.target?.closest(".bili-mini-sub-btn, .fo-card-menu, #bili-subtitle-modal-root")) return;
        u.close();
      }
    }
    return R(() => {
      window.addEventListener("keydown", P), window.addEventListener("pointerdown", B, !0);
    }), q(() => {
      a.reset(), c && clearInterval(c), window.removeEventListener("keydown", P), window.removeEventListener("pointerdown", B, !0);
    }), (e, i) => (l(), H(G, { to: "body" }, [
      o(n).isOpen ? (l(), r("div", ee, [
        s("div", {
          ref_key: "windowRef",
          ref: p,
          class: "bili-sub-modal-window",
          style: j(b.value ? { position: "fixed", left: `${b.value.x}px`, top: `${b.value.y}px`, margin: "0" } : {}),
          role: "dialog",
          "aria-modal": "false"
        }, [
          s("header", {
            class: "bili-sub-modal-header",
            onMousedown: O
          }, [
            s("div", te, [
              s("span", {
                class: "bili-sub-title-text",
                title: o(n).title
              }, m(o(n).title) + " · 完整字幕 TXT", 9, ie),
              o(n).charCount ? (l(), r("span", oe, "(" + m(o(n).charCount) + " 字)", 1)) : y("", !0)
            ]),
            s("div", ne, [
              o(n).fullText ? (l(), r("button", {
                key: 0,
                type: "button",
                class: "bili-sub-action-btn",
                title: "复制全部字幕纯文本",
                onClick: i[0] || (i[0] = //@ts-ignore
                (...t) => o(u).copy && o(u).copy(...t))
              }, m(o(n).copied ? "✓ 已复制" : "📋 复制全部"), 1)) : y("", !0),
              o(n).fullText ? (l(), r("button", {
                key: 1,
                type: "button",
                class: "bili-sub-action-btn",
                title: "下载为 .txt 纯文本文件",
                onClick: i[1] || (i[1] = //@ts-ignore
                (...t) => o(u).downloadTxt && o(u).downloadTxt(...t))
              }, " 💾 下载 TXT ")) : y("", !0),
              s("button", {
                type: "button",
                class: "bili-sub-close-btn",
                title: "关闭字幕视窗 (Esc)",
                "aria-label": "关闭字幕视窗",
                onClick: i[2] || (i[2] = //@ts-ignore
                (...t) => o(u).close && o(u).close(...t))
              }, [
                $(F, {
                  name: "close",
                  size: 14
                })
              ])
            ])
          ], 32),
          s("div", se, [
            o(n).loading ? (l(), r("div", le, [...i[6] || (i[6] = [
              s("div", { class: "bili-sub-spinner" }, null, -1),
              s("span", null, "正在提取并解析完整字幕流…", -1)
            ])])) : o(n).error ? (l(), r("div", re, [
              $(F, {
                name: "alert-triangle",
                size: 24
              }),
              s("p", null, m(o(n).error), 1)
            ])) : o(n).cues.length ? (l(), r("div", {
              key: 2,
              ref_key: "cuesList",
              ref: D,
              class: "bili-sub-cues-list",
              tabindex: "0",
              onWheelPassive: i[3] || (i[3] = //@ts-ignore
              (...t) => o(a).interact && o(a).interact(...t)),
              onPointerdown: i[4] || (i[4] = //@ts-ignore
              (...t) => o(a).pointerDown && o(a).pointerDown(...t)),
              onKeydown: i[5] || (i[5] = //@ts-ignore
              (...t) => o(a).keyDown && o(a).keyDown(...t))
            }, [
              (l(!0), r(K, null, U(o(n).cues, (t, d) => (l(), r("div", {
                key: d,
                ref_for: !0,
                ref: (f) => {
                  d === g.value && (S.value = f);
                },
                class: W(["bili-sub-cue-row", { "is-active": d === g.value }]),
                title: `点击跳转到 ${L(t.from)} 播放`,
                onClick: (f) => N(t.from)
              }, [
                s("span", ue, m(L(t.from)), 1),
                s("span", ce, m(t.content), 1)
              ], 10, ae))), 128))
            ], 544)) : (l(), r("textarea", {
              key: 3,
              readonly: "",
              class: "bili-sub-textarea",
              value: o(n).fullText,
              placeholder: "暂无字幕内容"
            }, null, 8, de))
          ])
        ], 4)
      ])) : y("", !0)
    ]));
  }
}), xe = /* @__PURE__ */ Z(me, [["__scopeId", "data-v-ca8d6440"]]);
export {
  xe as default
};
