import { d as Y, w as U, o as Z, B as ee, b as i, y as se, z as te, f as t, t as c, u as o, e as a, F as R, l as A, n as L, m as F, q as ne, v as ie, A as oe, p as I, g as _, x as b } from "./vendor-vue-F3c1IavX.js";
import { A as le } from "./AppWindowFrame-DgO3d0eX.js";
import { w as V } from "./api-client-CwOtWpkb.js";
import { t as ae, _ as re } from "./_plugin-vue_export-helper-BHnenOGm.js";
import { a as l, g as $, h as g, m as v } from "./store-Ccdiyl6P.js";
import { a0 as ce, e as N } from "./drawer-store-Jz2HES9y.js";
const de = { class: "ms-rhine-workspace" }, ue = { class: "ms-rhine-topbar" }, me = { class: "ms-rhine-head-copy" }, ve = { class: "ms-rhine-head-sub" }, he = {
  key: 0,
  class: "ms-rhine-top-pager",
  "aria-label": "专辑分页"
}, pe = { class: "ms-pagination-info" }, _e = { class: "ms-pagination-btns" }, be = ["disabled"], ge = ["disabled"], fe = ["onClick"], ye = ["disabled"], ke = ["disabled"], Ce = {
  key: 1,
  class: "ms-rhine-search-wrap"
}, we = {
  key: 0,
  class: "ms-rhine-album-detail"
}, Se = { class: "ms-rhine-detail-banner" }, Me = ["src"], xe = { class: "ms-rhine-detail-info" }, Re = { class: "ms-rhine-detail-title" }, Ae = { class: "ms-rhine-detail-sub" }, Le = {
  key: 0,
  class: "ms-rhine-loading-box"
}, $e = {
  key: 1,
  class: "ms-rhine-track-list"
}, Pe = ["onClick"], Be = { class: "ms-rhine-track-idx" }, ze = {
  key: 0,
  style: { color: "#f59e0b" }
}, De = { key: 1 }, Ee = { class: "ms-rhine-track-info" }, Ue = ["title"], Fe = { class: "ms-rhine-track-artist" }, Ie = { class: "ms-rhine-track-actions" }, Ve = ["title", "onClick", "onKeydown"], Ne = {
  key: 1,
  class: "ms-rhine-grid-wrap"
}, Ke = {
  key: 0,
  class: "ms-rhine-loading-box"
}, Qe = {
  key: 1,
  class: "ms-rhine-empty"
}, Te = {
  key: 2,
  class: "ms-rhine-album-grid"
}, je = ["onClick"], qe = { class: "ms-rhine-cover-wrap" }, Oe = ["src"], We = { class: "ms-rhine-meta" }, Ge = ["title"], He = { class: "ms-rhine-footer" }, Je = ["src"], Xe = { class: "ms-rhine-footer-progress" }, Ye = { class: "ms-rhine-footer-meta" }, Ze = { class: "ms-rhine-footer-title" }, es = { class: "ms-rhine-footer-time" }, ss = ["value"], ts = { class: "ms-rhine-footer-controls" }, ns = ["title"], is = ["title"], P = 8, os = /* @__PURE__ */ Y({
  __name: "RhineMusicDialog",
  setup(ls) {
    const B = b(!document.hidden), z = _(() => N.visible && B.value), d = b(null), f = b(!1), y = b(!1), k = b(""), r = b(1), C = _(() => {
      const n = l.albums || [], e = k.value.trim().toLowerCase();
      return e ? n.filter((s) => (s.name || "").toLowerCase().includes(e)) : n;
    }), h = _(
      () => Math.max(1, Math.ceil(C.value.length / P))
    ), K = _(() => {
      const n = (r.value - 1) * P;
      return C.value.slice(n, n + P);
    }), Q = _(() => {
      const n = h.value, e = r.value, s = [];
      let u = Math.max(1, e - 1), m = Math.min(n, u + 2);
      m - u < 2 && (u = Math.max(1, m - 2));
      for (let x = u; x <= m; x++) s.push(x);
      return s;
    });
    U(k, () => {
      r.value = 1;
    });
    const T = _(() => l.mode === "shuffle" ? "🔀" : l.mode === "one" ? "🔂" : "🔁");
    let p = 0;
    async function j() {
      if ((l.albums?.length || 0) > 0) return;
      const n = ++p;
      f.value = !0;
      try {
        const e = await v.getSirenAlbums();
        z.value && n === p && e?.length && (l.albums = e);
      } catch (e) {
        console.warn("加载莱茵唱片专辑失败", e);
      } finally {
        n === p && (f.value = !1);
      }
    }
    async function q(n) {
      if (d.value = n, !n._songs || !n._songs.length) {
        const e = ++p;
        y.value = !0;
        try {
          const s = await v.getSirenAlbumDetail(n.cid);
          if (e !== p) return;
          n._songs = s, d.value = { ...n, _songs: s };
        } catch (s) {
          console.warn("加载专辑曲目失败", s);
        } finally {
          e === p && (y.value = !1);
        }
      }
    }
    function O(n) {
      if (d.value?._songs?.length) {
        const e = d.value._songs, s = e.findIndex((u) => String(u.cid) === String(n.cid));
        v.setQueue(e, s >= 0 ? s : 0, !0), l.activeAlbum = d.value;
      } else
        v.playSong(n);
    }
    function W(n) {
      const e = n._songs || [];
      e.length > 0 && (v.setQueue(e, 0, !0), l.activeAlbum = n);
    }
    function w(n) {
      if (!l.playing) return !1;
      const e = v.getState().currentSong;
      return !!(e && String(e.cid) === String(n.cid));
    }
    function S(n) {
      return v.isLiked(n.cid);
    }
    function D(n, e) {
      e?.stopPropagation();
      const s = v.toggleLike(n);
      w(n) && (l.liked = s);
    }
    function G(n) {
      const e = Number(n.target.value);
      g.seek(e);
    }
    function H() {
      V.minimize("siren");
    }
    function J() {
      V.close("siren");
    }
    function M() {
      ++p, f.value = !1, y.value = !1;
    }
    const X = ce(M);
    function E() {
      B.value = !document.hidden;
    }
    return U(
      z,
      (n) => {
        n ? j() : M();
      },
      { immediate: !0 }
    ), Z(() => {
      document.addEventListener("visibilitychange", E);
    }), ee(() => {
      M(), X(), document.removeEventListener("visibilitychange", E);
    }), (n, e) => (i(), se(le, {
      id: "siren-workspace",
      "window-id": "siren",
      title: o(ae)("netease.rhineMusic"),
      icon: "assets/siren.svg",
      visible: o(N).visible,
      "default-width": 860,
      "default-height": 600,
      "min-width": 460,
      "min-height": 360,
      "custom-class": "ms-panel ms-source-siren",
      onMinimize: H,
      onClose: J
    }, {
      default: te(() => [
        t("div", de, [
          t("div", ue, [
            t("div", me, [
              e[11] || (e[11] = t("div", { class: "ms-rhine-head-title" }, "莱茵唱片 · 官方原声曲库", -1)),
              t("div", ve, " 塞壬唱片 MSR 出品 · 共 " + c(o(l).albums?.length || 0) + " 张官方专辑 ", 1)
            ]),
            !d.value && h.value > 1 ? (i(), a("div", he, [
              t("span", pe, c(r.value) + "/" + c(h.value) + " 页", 1),
              t("div", _e, [
                t("button", {
                  type: "button",
                  class: "ms-page-btn",
                  disabled: r.value <= 1,
                  title: "首页",
                  onClick: e[0] || (e[0] = (s) => r.value = 1)
                }, " « ", 8, be),
                t("button", {
                  type: "button",
                  class: "ms-page-btn",
                  disabled: r.value <= 1,
                  title: "上一页",
                  onClick: e[1] || (e[1] = (s) => r.value = Math.max(1, r.value - 1))
                }, " ◀ ", 8, ge),
                (i(!0), a(R, null, A(Q.value, (s) => (i(), a("button", {
                  key: "rpage-" + s,
                  type: "button",
                  class: L(["ms-page-btn", { active: s === r.value }]),
                  onClick: (u) => r.value = s
                }, c(s), 11, fe))), 128)),
                t("button", {
                  type: "button",
                  class: "ms-page-btn",
                  disabled: r.value >= h.value,
                  title: "下一页",
                  onClick: e[2] || (e[2] = (s) => r.value = Math.min(h.value, r.value + 1))
                }, " ▶ ", 8, ye),
                t("button", {
                  type: "button",
                  class: "ms-page-btn",
                  disabled: r.value >= h.value,
                  title: "尾页",
                  onClick: e[3] || (e[3] = (s) => r.value = h.value)
                }, " » ", 8, ke)
              ])
            ])) : F("", !0),
            d.value ? F("", !0) : (i(), a("div", Ce, [
              ne(t("input", {
                "onUpdate:modelValue": e[4] || (e[4] = (s) => k.value = s),
                type: "text",
                class: "ms-rhine-search-input",
                placeholder: "搜索专辑或艺术家…",
                "aria-label": "搜索莱茵唱片专辑"
              }, null, 512), [
                [ie, k.value]
              ])
            ]))
          ]),
          d.value ? (i(), a("div", we, [
            t("header", Se, [
              t("button", {
                type: "button",
                class: "ms-rhine-back-btn",
                onClick: e[5] || (e[5] = (s) => d.value = null)
              }, " ‹ 返回专辑列表 "),
              t("img", {
                src: d.value.coverUrl || o($),
                class: "ms-rhine-detail-cover",
                alt: ""
              }, null, 8, Me),
              t("div", xe, [
                e[12] || (e[12] = t("span", { class: "siren-badge" }, "OFFICIAL ALBUM", -1)),
                t("h2", Re, c(d.value.name), 1),
                t("p", Ae, " 塞壬唱片-MSR 出品 · 共 " + c(d.value._songs?.length || 0) + " 首曲目 ", 1),
                t("button", {
                  type: "button",
                  class: "ms-rhine-play-album-btn",
                  onClick: e[6] || (e[6] = (s) => W(d.value))
                }, " ▶ 播放整张专辑 ")
              ])
            ]),
            y.value ? (i(), a("div", Le, [...e[13] || (e[13] = [
              t("div", { class: "ms-rhine-spinner" }, null, -1),
              t("div", { class: "ms-rhine-loading-tip" }, "正在调取专辑曲目列表…", -1)
            ])])) : (i(), a("div", $e, [
              (i(!0), a(R, null, A(d.value._songs || [], (s, u) => (i(), a("button", {
                key: s.cid,
                type: "button",
                class: L(["ms-rhine-track-row", { playing: w(s) }]),
                onClick: (m) => O(s)
              }, [
                t("span", Be, [
                  w(s) ? (i(), a("span", ze, "▶")) : (i(), a("span", De, c(u + 1), 1))
                ]),
                t("div", Ee, [
                  t("span", {
                    class: "ms-rhine-track-name",
                    title: s.name
                  }, c(s.name), 9, Ue),
                  t("span", Fe, c((s.artists || []).join(", ") || "塞壬唱片"), 1)
                ]),
                t("div", Ie, [
                  t("span", {
                    role: "button",
                    tabindex: "0",
                    class: L(["siren-btn-icon", { liked: S(s) }]),
                    title: S(s) ? "取消收藏" : "收藏曲目",
                    onClick: I((m) => D(s, m), ["stop"]),
                    onKeydown: oe(I((m) => D(s, m), ["stop"]), ["enter"])
                  }, c(S(s) ? "♥" : "♡"), 43, Ve)
                ])
              ], 10, Pe))), 128))
            ]))
          ])) : (i(), a("div", Ne, [
            f.value ? (i(), a("div", Ke, [...e[14] || (e[14] = [
              t("div", { class: "ms-rhine-spinner" }, null, -1),
              t("div", { class: "ms-rhine-loading-tip" }, "正在加载官方专辑…", -1)
            ])])) : C.value.length ? (i(), a("div", Te, [
              (i(!0), a(R, null, A(K.value, (s) => (i(), a("div", {
                key: s.cid,
                class: "ms-rhine-album-card",
                onClick: (u) => q(s)
              }, [
                t("div", qe, [
                  t("img", {
                    src: s.coverUrl || o($),
                    class: "ms-rhine-cover",
                    alt: "",
                    loading: "lazy"
                  }, null, 8, Oe),
                  e[15] || (e[15] = t("div", { class: "ms-rhine-hover-play" }, "▶", -1))
                ]),
                t("div", We, [
                  t("span", {
                    class: "ms-rhine-album-name",
                    title: s.name
                  }, c(s.name), 9, Ge),
                  e[16] || (e[16] = t("span", { class: "ms-rhine-corp" }, "塞壬唱片 MSR", -1))
                ])
              ], 8, je))), 128))
            ])) : (i(), a("div", Qe, " 未找到匹配的官方专辑… "))
          ]))
        ]),
        t("footer", He, [
          t("img", {
            src: o(l).coverUrl || o($),
            alt: "",
            class: "ms-rhine-footer-cover"
          }, null, 8, Je),
          t("div", Xe, [
            t("div", Ye, [
              t("span", Ze, c(o(l).title || "暂无播放曲目"), 1),
              t("span", es, c(o(l).formattedCurrent) + " / " + c(o(l).formattedDuration), 1)
            ]),
            t("input", {
              type: "range",
              min: "0",
              max: "100",
              step: "0.1",
              value: o(l).progressPercent,
              class: "ms-rhine-seek",
              onInput: G
            }, null, 40, ss)
          ]),
          t("div", ts, [
            t("button", {
              type: "button",
              class: "ms-rhine-ctrl-btn",
              title: "上一首",
              onClick: e[7] || (e[7] = (s) => o(g).prev())
            }, " ⏮ "),
            t("button", {
              type: "button",
              class: "ms-rhine-ctrl-btn play",
              title: o(l).playing ? "暂停" : "播放",
              onClick: e[8] || (e[8] = (s) => o(g).togglePlay())
            }, c(o(l).playing ? "⏸" : "▶"), 9, ns),
            t("button", {
              type: "button",
              class: "ms-rhine-ctrl-btn",
              title: "下一首",
              onClick: e[9] || (e[9] = (s) => o(g).next())
            }, " ⏭ "),
            t("button", {
              type: "button",
              class: "ms-rhine-ctrl-btn",
              title: o(l).mode,
              onClick: e[10] || (e[10] = (s) => o(g).cycleMode())
            }, c(T.value), 9, is)
          ])
        ])
      ]),
      _: 1
    }, 8, ["title", "visible"]));
  }
}), vs = /* @__PURE__ */ re(os, [["__scopeId", "data-v-0a9d42da"]]);
export {
  vs as default
};
