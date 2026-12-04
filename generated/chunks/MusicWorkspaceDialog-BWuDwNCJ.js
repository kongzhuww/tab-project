import { r as Ie, d as We, w as J, o as $e, D as Ne, f as v, l as De, z as Oe, h as e, u as i, g as m, F as $, m as fe, t as r, j as P, p as qe, v as ze, k as pe, i as K, q as H, s as U, b as T } from "./vendor-vue-CDQTI_pw.js";
import { t as M, o as Fe, _ as Ve } from "./_plugin-vue_export-helper-DUfK8-rK.js";
import { u as He } from "./useMachine-BDPeAhyP.js";
import { h as f, a as Z, w as Be, u as je } from "./store-B_1EGIWv.js";
import { r as ge, C as Y, d as G, e as Q, w as he, n as B, a as k, D as ye, h as N, m as _e } from "./store-C-A78iZh.js";
import { A as Je } from "./AppWindowFrame-0zygMZBI.js";
import { w as be } from "./window-manager.store-DYh1bOf9.js";
import { c as Ke, w as Ye } from "./workspace-search-DZI-xSz3.js";
function Ge(I) {
  const n = Ie({
    neteaseUser: null,
    neteasePlaylists: [],
    neteaseActivePlaylist: null,
    neteaseSongs: [],
    neteaseSearchResults: [],
    neteaseRecentSongs: [],
    neteaseLoading: !1,
    message: ""
  });
  let g = !1, d = 0, o, D;
  function R() {
    if (!g) {
      if (n.neteaseUser = f.getUser(), n.neteaseRecentSongs = f.getRecentSongs(), !n.neteasePlaylists.length)
        try {
          const l = ge(Y);
          if (l.length && Array.isArray(l) && l.length) {
            n.neteasePlaylists = l;
            const c = l.find((p) => p.name?.includes("喜欢的音乐") || p.specialType === 5) || l[0];
            c && !n.neteaseActivePlaylist && (n.neteaseActivePlaylist = c);
          }
        } catch {
        }
      if (!n.neteaseSongs.length)
        try {
          const l = ge(G);
          l.length && Array.isArray(l) && l.length && (n.neteaseSongs = l);
        } catch {
        }
    }
  }
  function C() {
    d++, o?.abort(), o = void 0, n.neteaseLoading = !1, D !== void 0 && clearTimeout(D), D = void 0;
  }
  async function O(l) {
    if (g || !I()) return;
    if (Z.pendingWrites) {
      n.message = "音乐操作正在处理，请稍候；未自动排队。";
      return;
    }
    C();
    const c = new AbortController(), p = d;
    o = c, n.neteaseLoading = !0, n.message = "";
    const y = () => !g && I() && d === p && !c.signal.aborted;
    try {
      await f.whenReady(), y() && await l(c.signal, y);
    } catch (u) {
      y() && (n.message = u?.message || "读取失败，请检查节点设置或网络后手动重试。");
    } finally {
      o === c && (o = void 0, n.neteaseLoading = !1);
    }
  }
  async function W(l, c, p = 500, y = 0) {
    try {
      const u = await f.request("/playlist/track/all", { id: l, limit: p, offset: y }, c);
      if (u.songs?.length) return u.songs;
    } catch {
      c.throwIfAborted();
    }
    return y === 0 ? (await f.request("/playlist/detail", { id: l }, c)).playlist?.tracks || [] : [];
  }
  async function q() {
    await O(async (l, c) => {
      R();
      const y = n.neteaseUser?.uid;
      let u = [];
      if (y)
        try {
          u = (await f.request("/user/playlist", { uid: y, limit: 100 }, l)).playlist || [];
        } catch (_) {
          c() && (n.message = _?.message || "官网歌单读取失败，请重新连接账户。");
          return;
        }
      if (!u.length)
        try {
          u = (await f.request("/toplist", {}, l)).list || [];
        } catch {
        }
      if (!c()) return;
      if (u.length) {
        n.neteasePlaylists = u;
        try {
          he(Y, u);
        } catch {
        }
      }
      const S = u.find((_) => _.id === n.neteaseActivePlaylist?.id) || u.find((_) => _.name?.includes("喜欢的音乐") || _.specialType === 5) || u[0];
      if (!S) return;
      if (!n.neteaseSongs.length)
        try {
          const _ = await W(S.id, l, 10, 0);
          c() && !n.neteaseSongs.length && (n.neteaseActivePlaylist = S, n.neteaseSongs = _, n.neteaseLoading = !1);
        } catch {
        }
      const E = await W(S.id, l, 500, 0);
      if (c() && (n.neteaseActivePlaylist = S, n.neteaseSongs = E, S.name?.includes("喜欢的音乐") || S.specialType === 5))
        try {
          he(G, E);
        } catch {
        }
    });
  }
  async function ee(l) {
    await O(async (c, p) => {
      const y = f.getUser()?.uid;
      if (n.neteaseActivePlaylist = l, !n.neteaseSongs.length || n.neteaseActivePlaylist?.id !== l.id)
        try {
          const S = await W(l.id, c, 10, 0);
          p() && y === f.getUser()?.uid && (!n.neteaseSongs.length || n.neteaseActivePlaylist?.id !== l.id) && (n.neteaseSongs = S, n.neteaseLoading = !1);
        } catch {
        }
      const u = await W(l.id, c, 500, 0);
      p() && y === f.getUser()?.uid && (n.neteaseActivePlaylist = l, n.neteaseSongs = u);
    });
  }
  async function b(l) {
    if (!l.trim()) {
      C(), n.neteaseSearchResults = [];
      return;
    }
    await O(async (c, p) => {
      n.neteaseSearchResults = [];
      const y = f.getUser()?.uid, u = await f.request("/cloudsearch", { keywords: l.trim(), type: 1, limit: 60 }, c);
      if (!Array.isArray(u?.result?.songs) && u?.result?.songs != null) throw new Error("网易云搜索结果格式异常，请稍后重试。");
      const S = u?.result?.songs || [];
      p() && y === f.getUser()?.uid && (n.neteaseSearchResults = S);
    });
  }
  async function x(l) {
    if (!(g || !I())) {
      if (Z.pendingWrites) {
        n.message = "音乐操作正在处理，请稍候；未自动排队。";
        return;
      }
      try {
        await Be(l);
      } catch {
        g || (n.message = "操作未完整完成，部分变更可能已保存，请重读核对；未自动重试。");
      }
    }
  }
  async function h() {
    if (g || !I()) throw new Error("请先打开网易云模块。");
    C(), await f.connectWebsiteAccount(), Q(Y), Q(G), !(g || !I()) && (R(), await q());
  }
  async function w() {
    if (C(), typeof localStorage < "u")
      try {
        localStorage.setItem("netease_explicit_logout", "true"), Q(G), Q(Y);
      } catch {
      }
    await x(async () => {
      await f.logout(), n.neteaseUser = null, n.neteasePlaylists = [], n.neteaseActivePlaylist = null, n.neteaseSongs = [], n.neteaseSearchResults = [], n.message = "已断开插件账户；可点击「连接官网账户」重新连接，不影响官网登录。";
    });
  }
  async function z() {
    await x(async () => {
      await f.connectWebsiteAccount(), await f.fetchAccountRecentSongs(60), R(), q(), n.message = "✓ 账号历史与歌单已同步刷新！";
    });
  }
  async function te() {
    await x(async () => {
      await f.clearRecentSongs(), R();
    });
  }
  function se() {
    g || (C(), R(), n.neteasePlaylists = [], n.neteaseSongs = [], n.neteaseSearchResults = [], n.neteaseActivePlaylist = null, n.message = "账号资料发生变化，请核对；需要时手动刷新歌单。");
  }
  function ne() {
    g = !0, C();
  }
  return { state: n, refresh: q, selectPlaylist: ee, search: b, connectWebsite: h, logout: w, clearRecent: te, syncLocal: R, pause: C, dispose: ne, accountChanged: se, syncHistory: z };
}
const Qe = { class: "ms-source-pane ms-netease-source" }, Xe = { class: "ms-netease-user-bar" }, Ze = { class: "ms-netease-user-info" }, et = ["src"], tt = { class: "ms-netease-meta" }, st = { class: "ms-netease-name" }, nt = {
  key: 0,
  class: "ms-netease-vip-badge"
}, at = { class: "ms-netease-status-text" }, it = {
  key: 1,
  class: "ms-netease-meta"
}, ot = { class: "ms-netease-name" }, lt = { class: "ms-netease-status-text" }, ct = { class: "ms-netease-search-box" }, rt = {
  key: 0,
  class: "ms-dropdown-section"
}, ut = { class: "ms-search-history-tags" }, dt = ["onClick"], vt = ["onClick"], mt = {
  key: 1,
  class: "ms-dropdown-section"
}, ft = { class: "ms-dropdown-head" }, pt = { class: "ms-recent-dropdown-list" }, gt = ["onClick"], ht = { class: "ms-drop-play" }, yt = { class: "ms-drop-title" }, _t = { class: "ms-drop-artist" }, bt = { class: "ms-drop-dur" }, wt = {
  key: 2,
  class: "ms-dropdown-empty"
}, St = {
  class: "ms-netease-user-actions",
  style: { display: "flex", gap: "8px", "align-items": "center" }
}, kt = ["disabled"], Ct = { class: "ms-netease-body" }, xt = { class: "ms-netease-playlists" }, At = { class: "ms-netease-pl-info" }, Pt = { class: "ms-netease-pl-count" }, Rt = { class: "ms-netease-pl-info" }, Et = { class: "ms-netease-pl-count" }, Ut = ["onClick"], Lt = ["src"], Tt = { class: "ms-netease-pl-info" }, Mt = { class: "ms-netease-pl-name" }, It = { class: "ms-netease-pl-count" }, Wt = { class: "ms-netease-tracks" }, $t = {
  key: 0,
  class: "ms-netease-msg-banner"
}, Nt = { class: "ms-netease-tracks-head" }, Dt = { class: "ms-netease-tracks-title" }, Ot = { class: "ms-netease-tracks-sub" }, qt = {
  key: 1,
  class: "ms-netease-loading-box"
}, zt = ["onClick"], Ft = { class: "ms-netease-track-idx" }, Vt = ["src"], Ht = { class: "ms-netease-track-info" }, Bt = { class: "ms-netease-track-name" }, jt = { class: "ms-netease-track-artist" }, Jt = { class: "ms-netease-track-dur" }, Kt = {
  key: 0,
  style: { padding: "30px", "text-align": "center", color: "var(--muted)", "font-size": "13px" }
}, Yt = {
  key: 1,
  class: "ms-netease-pagination-bar"
}, Gt = { class: "ms-pagination-info" }, Qt = { class: "ms-pagination-btns" }, Xt = ["disabled"], Zt = ["disabled"], es = { style: { display: "flex", "align-items": "center", gap: "12px", padding: "10px 16px", "border-top": "1px solid var(--border)", background: "var(--panel)" } }, ts = ["src"], ss = { style: { flex: "1", "min-width": "0", display: "flex", "flex-direction": "column", gap: "4px" } }, ns = { style: { display: "flex", "justify-content": "space-between", "font-size": "12px" } }, as = { style: { "font-weight": "600", "white-space": "nowrap", overflow: "hidden", "text-overflow": "ellipsis", color: "var(--heading)" } }, is = { style: { color: "var(--muted)", "font-size": "11px" } }, os = ["value"], ls = { style: { display: "flex", "align-items": "center", gap: "6px" } }, cs = ["title"], rs = ["title"], us = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Ccircle cx='32' cy='32' r='30' fill='%23334155'/%3E%3Ccircle cx='32' cy='24' r='10' fill='%2364748b'/%3E%3Cpath d='M16 52c0-8.8 7.2-16 16-16s16 7.2 16 16' fill='%2364748b'/%3E%3C/svg%3E", X = 10, ds = /* @__PURE__ */ We({
  __name: "MusicWorkspaceDialog",
  setup(I) {
    const n = T(!document.hidden), g = U(() => Z.visible && n.value), d = Ge(() => g.value), o = d.state, D = He(B), R = U(() => D.value.phase === "connecting"), C = T("先在同一浏览器的网易云官网登录，再点击「连接官网账户」。无需音乐节点；插件断开不会退出官网。");
    function O() {
      typeof chrome < "u" && chrome.tabs?.create ? chrome.tabs.create({ url: "https://music.163.com/" }) : window.open("https://music.163.com/", "_blank", "noopener,noreferrer");
    }
    async function W() {
      if (!R.value && B.send({ type: "START_CONNECT" })) {
        C.value = "正在使用浏览器官网会话读取账户…";
        try {
          await d.connectWebsite();
          const t = f.getUser();
          B.send({ type: "CONNECT_SUCCESS", user: t }), C.value = "官网账户已连接。若歌单读取失败，请查看列表提示。";
        } catch (t) {
          const s = t?.message || "官网账户连接失败，请确认已登录。";
          B.send({ type: "CONNECT_FAILURE", message: s }), C.value = s;
        }
      }
    }
    async function q() {
      await d.logout(), B.send({ type: "LOGOUT" }), k.neteaseUser = null, k.neteaseSongs = [], k.neteasePlaylists = [], C.value = "已断开插件账户，官网仍保持登录。";
    }
    const ee = T(null), b = T(""), x = T(!1);
    let h = null;
    const w = T([]);
    try {
      const t = localStorage.getItem("netease_search_history");
      if (t) {
        const s = JSON.parse(t);
        Array.isArray(s) && (w.value = s.slice(0, 15));
      }
    } catch {
    }
    function z(t) {
      const s = t.trim();
      if (s) {
        w.value = [s, ...w.value.filter((a) => a !== s)].slice(0, 15);
        try {
          localStorage.setItem("netease_search_history", JSON.stringify(w.value));
        } catch {
        }
      }
    }
    function te(t) {
      w.value = w.value.filter((s) => s !== t);
      try {
        localStorage.setItem("netease_search_history", JSON.stringify(w.value));
      } catch {
      }
    }
    function se() {
      w.value = [];
      try {
        localStorage.removeItem("netease_search_history");
      } catch {
      }
    }
    function ne(t) {
      b.value = t, x.value = !1, d.search(t);
    }
    function l(t) {
      t.target?.closest(".ms-netease-search-wrap") || (x.value = !1);
    }
    const c = T(!1), p = U(() => o.neteasePlaylists.find((t) => t.name?.includes("喜欢的音乐") || t.specialType === 5)), y = U(() => {
      const t = p.value;
      return t ? o.neteasePlaylists.filter((s) => s.id !== t.id) : o.neteasePlaylists;
    }), u = U(() => c.value || E.value ? !1 : p.value && o.neteaseActivePlaylist?.id === p.value.id);
    function S() {
      V(), c.value = !1;
      const t = p.value;
      t ? d.selectPlaylist(t) : o.neteasePlaylists[0] && d.selectPlaylist(o.neteasePlaylists[0]);
    }
    const E = U(() => b.value.trim().length > 0), _ = U(() => E.value ? o.neteaseSearchResults : c.value ? o.neteaseRecentSongs : o.neteaseSongs), A = T(1), F = U(() => Math.max(1, Math.ceil(_.value.length / X))), we = U(() => {
      const t = (A.value - 1) * X;
      return _.value.slice(t, t + X);
    });
    J(
      () => [o.neteaseActivePlaylist?.id, E.value, c.value],
      () => {
        A.value = 1;
      }
    ), J(F, (t) => {
      A.value > t && (A.value = Math.max(1, t));
    });
    function Se() {
      A.value > 1 && A.value--;
    }
    function ke() {
      A.value < F.value && A.value++;
    }
    const Ce = U(() => k.mode === "shuffle" ? "🔀" : k.mode === "one" ? "🔂" : "🔁");
    function xe() {
      be.minimize("music");
    }
    function Ae() {
      be.close("music");
    }
    function Pe() {
      V(), c.value = !0, o.neteaseActivePlaylist = null;
    }
    function Re(t) {
      V(), c.value = !1, d.selectPlaylist(t);
    }
    function Ee() {
      d.pause(), o.neteaseSearchResults = [], h && clearTimeout(h), h = setTimeout(() => {
        if (!g.value) return;
        const t = b.value.trim();
        t && z(t), d.search(b.value);
      }, 400);
    }
    function Ue() {
      h && clearTimeout(h);
      const t = b.value.trim();
      t && z(t), x.value = !1, d.search(b.value);
    }
    function V() {
      h && (clearTimeout(h), h = null), d.pause(), b.value = "", o.neteaseSearchResults = [];
    }
    function ie(t) {
      N.playNeteaseTrack(t, _.value);
    }
    function j(t) {
      return !!(t.id && String(t.id) === String(_e.getState().currentSong?.neteaseId) || t.cid && String(t.cid) === String(_e.getState().currentSong?.cid));
    }
    function Le(t) {
      return t.picUrl || t.coverUrl || t.al?.picUrl || t.album?.picUrl || ye;
    }
    function oe(t) {
      const s = t.ar || t.artists;
      return Array.isArray(s) && s.length ? s.map((a) => a.name).join(", ") : "未知歌手";
    }
    function le(t) {
      const s = t.dt || t.duration || 0, a = Math.floor(s > 1e3 ? s / 1e3 : s), L = Math.floor(a / 60), me = a % 60;
      return `${L}:${String(me).padStart(2, "0")}`;
    }
    function Te(t) {
      const s = Number(t.target.value);
      N.seek(s);
    }
    function ae() {
      d.pause(), h && clearTimeout(h), h = null, x.value = !1, document.removeEventListener("click", l);
    }
    const Me = je(ae);
    let ce = !1;
    function re() {
      ce || !g.value || (ce = !0, b.value.trim() || d.refresh());
    }
    function ue() {
      n.value = !document.hidden;
    }
    function de() {
      d.syncLocal();
    }
    function ve() {
      d.accountChanged();
    }
    return J(() => [g.value, Ye.netease?.id], ([t, s]) => {
      if (!t || !s) return;
      const a = Ke("netease");
      a && (h && (clearTimeout(h), h = null), c.value = !1, x.value = !1, b.value = a.keyword, z(a.keyword), d.search(a.keyword));
    }, { immediate: !0, flush: "post" }), J(g, (t) => {
      t ? (d.syncLocal(), document.addEventListener("click", l), re()) : ae();
    }, { flush: "sync" }), $e(() => {
      document.addEventListener("visibilitychange", ue), window.addEventListener("netease:recent-updated", de), window.addEventListener("netease:account-updated", ve), d.syncLocal(), g.value && (document.addEventListener("click", l), re());
    }), Ne(() => {
      ae(), Me(), d.dispose(), document.removeEventListener("visibilitychange", ue), window.removeEventListener("netease:recent-updated", de), window.removeEventListener("netease:account-updated", ve);
    }), (t, s) => (v(), De(Je, {
      id: "music-workspace",
      "window-id": "music",
      title: i(M)("netease.title"),
      icon: "🎵",
      visible: i(Z).visible,
      "default-width": 960,
      "default-height": 640,
      "min-width": 480,
      "min-height": 360,
      "custom-class": "ms-panel ms-source-netease",
      onMinimize: xe,
      onClose: Ae
    }, {
      default: Oe(() => [
        e("div", Qe, [
          e("div", Xe, [
            e("div", Ze, [
              i(o).neteaseUser?.nickname ? (v(), m($, { key: 0 }, [
                e("img", {
                  class: "ms-netease-avatar",
                  src: i(o).neteaseUser.avatarUrl || us,
                  alt: "avatar"
                }, null, 8, et),
                e("div", tt, [
                  e("span", st, [
                    fe(r(i(o).neteaseUser.nickname) + " ", 1),
                    i(o).neteaseUser.isVip ? (v(), m("span", nt, "VIP")) : P("", !0)
                  ]),
                  e("span", at, r(i(M)("netease.connected")), 1)
                ])
              ], 64)) : (v(), m("div", it, [
                e("span", ot, r(i(M)("netease.guestMode")), 1),
                e("span", lt, r(i(M)("netease.guestSub")), 1)
              ]))
            ]),
            e("div", {
              class: "ms-netease-search-wrap ms-netease-top-search",
              ref_key: "searchWrapRef",
              ref: ee
            }, [
              e("div", ct, [
                qe(e("input", {
                  type: "text",
                  class: "ms-netease-search-input",
                  placeholder: "搜索网易云歌曲或歌手…",
                  "onUpdate:modelValue": s[0] || (s[0] = (a) => b.value = a),
                  onKeydown: s[1] || (s[1] = (a) => i(Fe)(a, Ue)),
                  onInput: Ee,
                  onFocus: s[2] || (s[2] = (a) => x.value = !0)
                }, null, 544), [
                  [ze, b.value]
                ]),
                b.value ? (v(), m("button", {
                  key: 0,
                  type: "button",
                  class: "ms-netease-search-clear",
                  title: "清除搜索",
                  "aria-label": "清除搜索",
                  onClick: V
                }, "✕")) : P("", !0)
              ]),
              x.value && !b.value.trim() ? (v(), m("div", {
                key: 0,
                class: "ms-netease-search-dropdown",
                onMousedown: s[4] || (s[4] = pe(() => {
                }, ["prevent"]))
              }, [
                w.value.length > 0 ? (v(), m("div", rt, [
                  e("div", { class: "ms-dropdown-head" }, [
                    s[10] || (s[10] = e("span", { class: "ms-dropdown-title" }, "🔍 搜索历史", -1)),
                    e("button", {
                      type: "button",
                      class: "ms-dropdown-clear",
                      onClick: se
                    }, "清空")
                  ]),
                  e("div", ut, [
                    (v(!0), m($, null, K(w.value, (a) => (v(), m("span", {
                      key: "hist-" + a,
                      class: "ms-search-tag",
                      onClick: (L) => ne(a)
                    }, [
                      fe(r(a) + " ", 1),
                      e("b", {
                        class: "ms-tag-del",
                        onClick: pe((L) => te(a), ["stop"])
                      }, "×", 8, vt)
                    ], 8, dt))), 128))
                  ])
                ])) : P("", !0),
                i(o).neteaseRecentSongs.length > 0 ? (v(), m("div", mt, [
                  e("div", ft, [
                    s[11] || (s[11] = e("span", { class: "ms-dropdown-title" }, "🕒 历史听歌记录", -1)),
                    e("button", {
                      type: "button",
                      class: "ms-dropdown-clear",
                      onClick: s[3] || (s[3] = (a) => i(d).clearRecent())
                    }, "清空")
                  ]),
                  e("div", pt, [
                    (v(!0), m($, null, K(i(o).neteaseRecentSongs.slice(0, 8), (a) => (v(), m("div", {
                      key: "drop-rec-" + a.id,
                      class: H(["ms-recent-dropdown-item", { playing: j(a) }]),
                      onClick: (L) => {
                        ie(a), x.value = !1;
                      }
                    }, [
                      e("span", ht, r(j(a) ? "▶" : "♫"), 1),
                      e("span", yt, r(a.name), 1),
                      e("span", _t, r(oe(a)), 1),
                      e("span", bt, r(le(a)), 1)
                    ], 10, gt))), 128))
                  ])
                ])) : P("", !0),
                !w.value.length && !i(o).neteaseRecentSongs.length ? (v(), m("div", wt, " 暂无搜索与播放历史，输入歌名或歌手即可开始畅听 ")) : P("", !0)
              ], 32)) : P("", !0)
            ], 512),
            e("div", St, [
              e("button", {
                type: "button",
                class: "ms-netease-logout-btn",
                style: { color: "#f43f5e", "border-color": "rgba(244, 63, 94, 0.4)", "font-weight": "600" },
                onClick: O
              }, r(i(M)("netease.webLogin")), 1),
              e("button", {
                type: "button",
                class: "ms-netease-logout-btn",
                disabled: R.value,
                onClick: W
              }, r(R.value ? i(M)("netease.connecting") : i(M)("netease.connectWebsite")), 9, kt),
              i(o).neteaseUser?.nickname ? (v(), m("button", {
                key: 0,
                type: "button",
                class: "ms-netease-logout-btn",
                onClick: q
              }, r(i(M)("netease.logout")), 1)) : P("", !0)
            ])
          ]),
          e("div", Ct, [
            e("div", xt, [
              s[16] || (s[16] = e("div", { class: "ms-netease-section-title" }, "我的歌单 & 精选推荐", -1)),
              e("button", {
                type: "button",
                class: H(["ms-netease-pl-item ms-netease-pl-favorites", { active: u.value }]),
                onClick: S
              }, [
                s[13] || (s[13] = e("div", {
                  class: "ms-netease-pl-icon-box",
                  style: { background: "rgba(244, 63, 94, 0.15)", color: "#f43f5e" }
                }, "❤️", -1)),
                e("div", At, [
                  s[12] || (s[12] = e("div", { class: "ms-netease-pl-name" }, "我喜欢的音乐", -1)),
                  e("div", Pt, r((p.value?.trackCount ?? i(o).neteaseSongs.length) || 0) + " 首曲目", 1)
                ])
              ], 2),
              e("button", {
                type: "button",
                class: H(["ms-netease-pl-item ms-netease-pl-recent", { active: c.value }]),
                onClick: Pe
              }, [
                s[15] || (s[15] = e("div", { class: "ms-netease-pl-icon-box" }, "🕒", -1)),
                e("div", Rt, [
                  s[14] || (s[14] = e("div", { class: "ms-netease-pl-name" }, "最近播放记录", -1)),
                  e("div", Et, r(i(o).neteaseRecentSongs.length) + " 首曲目", 1)
                ])
              ], 2),
              (v(!0), m($, null, K(y.value, (a) => (v(), m("button", {
                key: a.id,
                type: "button",
                class: H(["ms-netease-pl-item", { active: !c.value && !u.value && i(o).neteaseActivePlaylist?.id === a.id }]),
                onClick: (L) => Re(a)
              }, [
                e("img", {
                  class: "ms-netease-pl-cover",
                  src: a.coverImgUrl,
                  alt: "",
                  loading: "lazy"
                }, null, 8, Lt),
                e("div", Tt, [
                  e("div", Mt, r(a.name), 1),
                  e("div", It, r(a.trackCount || 0) + " 首曲目", 1)
                ])
              ], 10, Ut))), 128))
            ]),
            e("div", Wt, [
              i(o).message ? (v(), m("div", $t, [
                e("span", null, r(i(o).message), 1)
              ])) : P("", !0),
              e("div", Nt, [
                e("div", null, [
                  e("div", Dt, r(E.value ? `搜索结果 (${i(o).neteaseSearchResults.length})` : c.value ? `最近播放记录 (${i(o).neteaseRecentSongs.length})` : u.value ? `我喜欢的音乐 (${i(o).neteaseSongs.length})` : i(o).neteaseActivePlaylist?.name || "我喜欢的音乐"), 1),
                  e("div", Ot, r(E.value ? "网易云曲库实时检索" : c.value ? "近期点播收听的历史歌曲" : u.value ? "个人云端红心曲库，点击即可一键开始高保真串流播放" : "点击歌曲即可一键开始高保真串流播放"), 1)
                ]),
                E.value ? (v(), m("button", {
                  key: 0,
                  type: "button",
                  class: "ms-netease-logout-btn",
                  onClick: V
                }, "清除搜索")) : c.value && i(o).neteaseRecentSongs.length > 0 ? (v(), m("button", {
                  key: 1,
                  type: "button",
                  class: "ms-netease-logout-btn",
                  onClick: s[5] || (s[5] = (a) => i(d).clearRecent())
                }, "清空记录")) : P("", !0)
              ]),
              i(o).neteaseLoading ? (v(), m("div", qt, [...s[17] || (s[17] = [
                e("div", { class: "ms-netease-spinner" }, null, -1),
                e("div", { class: "ms-netease-loading-tip" }, "正在同步网易云音源与歌单…", -1)
              ])])) : (v(), m($, { key: 2 }, [
                (v(!0), m($, null, K(we.value, (a, L) => (v(), m("div", {
                  key: a.id || L,
                  class: H(["ms-netease-track-row", { playing: j(a) }]),
                  onClick: (me) => ie(a)
                }, [
                  e("span", Ft, r(j(a) ? "▶" : (A.value - 1) * X + L + 1), 1),
                  e("img", {
                    class: "ms-netease-track-cover",
                    src: Le(a),
                    alt: "",
                    loading: "lazy"
                  }, null, 8, Vt),
                  e("div", Ht, [
                    e("div", Bt, r(a.name), 1),
                    e("div", jt, r(oe(a)), 1)
                  ]),
                  e("span", Jt, r(le(a)), 1)
                ], 10, zt))), 128)),
                _.value.length ? P("", !0) : (v(), m("div", Kt, r(i(o).message ? "搜索未完成，请查看上方提示。" : E.value ? "未找到匹配的歌曲，请尝试其他关键词。" : "暂无曲目，可尝试在上方搜索框输入关键词。"), 1)),
                F.value > 1 ? (v(), m("div", Yt, [
                  e("span", Gt, " 第 " + r(A.value) + " / " + r(F.value) + " 页 · 共 " + r(_.value.length) + " 首 ", 1),
                  e("div", Qt, [
                    e("button", {
                      type: "button",
                      class: "ms-page-btn",
                      disabled: A.value <= 1,
                      title: "上一页",
                      onClick: Se
                    }, " ◀ 上一页 ", 8, Xt),
                    e("button", {
                      type: "button",
                      class: "ms-page-btn",
                      disabled: A.value >= F.value,
                      title: "下一页",
                      onClick: ke
                    }, " 下一页 ▶ ", 8, Zt)
                  ])
                ])) : P("", !0)
              ], 64))
            ])
          ])
        ]),
        e("footer", es, [
          e("img", {
            src: i(k).coverUrl || i(ye),
            alt: "",
            style: { width: "42px", height: "42px", "border-radius": "8px", "object-fit": "cover", "flex-shrink": "0" }
          }, null, 8, ts),
          e("div", ss, [
            e("div", ns, [
              e("span", as, r(i(k).title || "暂无播放曲目"), 1),
              e("span", is, r(i(k).formattedCurrent) + " / " + r(i(k).formattedDuration), 1)
            ]),
            e("input", {
              type: "range",
              min: "0",
              max: "100",
              step: "0.1",
              value: i(k).progressPercent,
              onInput: Te,
              style: { width: "100%", height: "4px", "accent-color": "#f43f5e", cursor: "pointer" }
            }, null, 40, os)
          ]),
          e("div", ls, [
            e("button", {
              type: "button",
              class: "ms-netease-logout-btn",
              onClick: s[6] || (s[6] = (a) => i(N).prev()),
              title: "上一首"
            }, "⏮"),
            e("button", {
              type: "button",
              class: "ms-netease-logout-btn",
              style: { background: "#f43f5e", color: "#fff", "border-color": "#f43f5e" },
              onClick: s[7] || (s[7] = (a) => i(N).togglePlay()),
              title: i(k).playing ? "暂停" : "播放"
            }, r(i(k).playing ? "⏸" : "▶"), 9, cs),
            e("button", {
              type: "button",
              class: "ms-netease-logout-btn",
              onClick: s[8] || (s[8] = (a) => i(N).next()),
              title: "下一首"
            }, "⏭"),
            e("button", {
              type: "button",
              class: "ms-netease-logout-btn",
              onClick: s[9] || (s[9] = (a) => i(N).cycleMode()),
              title: i(k).mode
            }, r(Ce.value), 9, rs)
          ])
        ])
      ]),
      _: 1
    }, 8, ["title", "visible"]));
  }
}), bs = /* @__PURE__ */ Ve(ds, [["__scopeId", "data-v-8cf3b4e8"]]);
export {
  bs as default
};
