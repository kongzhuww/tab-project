import { x as $, g as V, r as W, a as Re, w as ge, K as Ge, B as Vt, i as Ft, d as Ht, o as Wt, h as Kt, b as x, e as B, F as ut, f as C, j as dt, u as w, t as P, m as O, n as ee, l as jt, y as zt, p as _e, D as Gt } from "./vendor-vue-F3c1IavX.js";
import { a as Se, p as Qt, t as k, i as Yt, _ as Jt } from "./_plugin-vue_export-helper-BHnenOGm.js";
import { d as Xt, w as st, b as pe, r as G, l as Mt, g as Zt, h as ei, j as ti, k as ii, G as ht, m as Ce, n as si, o as ri, q as oi } from "./api-client-CwOtWpkb.js";
import { a as ni } from "./core-utils-9NI7MY7O.js";
import { N as me, c as Tt, d as ai, H as ci, s as li } from "./history-contract-DZ4kPpbK.js";
function ft(i) {
  const e = i instanceof Element ? i : i instanceof Node ? i.parentElement : null;
  return e ? !!e.closest("input, textarea") || e instanceof HTMLElement && e.isContentEditable : !1;
}
function Bs() {
  document.documentElement.classList.contains("lw-display-copy-disabled") || (document.documentElement.classList.add("lw-display-copy-disabled"), document.addEventListener("copy", (i) => {
    ft(i.target) || (i.preventDefault(), i.stopImmediatePropagation());
  }, { capture: !0 }), document.addEventListener("selectstart", (i) => {
    ft(i.target) || i.preventDefault();
  }));
}
const _s = [
  {
    name: "YouTube",
    placeholder: "搜索 YouTube 精彩视频与博主…",
    iconType: "text",
    iconValue: "🎬",
    themeColor: "#f43f5e",
    searchUrl: "https://www.youtube.com/results?search_query={query}"
  },
  {
    name: "小红书",
    placeholder: "在小红书搜索生活笔记、经验与灵感…",
    iconType: "text",
    iconValue: "📕",
    themeColor: "#ff2442",
    searchUrl: "https://www.xiaohongshu.com/search_result?keyword={query}"
  },
  {
    name: "知乎",
    placeholder: "在知乎搜索精彩问答与深度讨论…",
    iconType: "text",
    iconValue: "💡",
    themeColor: "#0084ff",
    searchUrl: "https://www.zhihu.com/search?q={query}"
  },
  {
    name: "Google 学术",
    placeholder: "检索学术论文、期刊文献与引用…",
    iconType: "text",
    iconValue: "🎓",
    themeColor: "#4285f4",
    searchUrl: "https://scholar.google.com/scholar?q={query}"
  },
  {
    name: "DeepSeek 对话",
    placeholder: "输入 Prompt，直达 DeepSeek 开启智能对话…",
    iconType: "text",
    iconValue: "🤖",
    themeColor: "#0066ff",
    searchUrl: "https://chat.deepseek.com/?q={query}"
  },
  {
    name: "淘宝",
    placeholder: "在淘宝搜索心仪好物与好价…",
    iconType: "text",
    iconValue: "🛍️",
    themeColor: "#ff5000",
    searchUrl: "https://s.taobao.com/search?q={query}"
  }
], F = [
  {
    id: "web",
    name: "网页综合",
    placeholder: "搜索，或输入网址直接打开",
    iconType: "text",
    iconValue: "⌕",
    themeColor: "#38bdf8",
    searchUrl: "",
    enabled: !0,
    isBuiltin: !0
  },
  {
    id: "bilibili",
    name: "哔哩哔哩",
    placeholder: "搜索 B站 视频、UP主、番剧…（回车在 B站 打开）",
    iconType: "svg",
    iconValue: "assets/bilibili.svg",
    themeColor: "#fb7299",
    searchUrl: "https://search.bilibili.com/all?keyword={query}",
    enabled: !0,
    isBuiltin: !0
  },
  {
    id: "github",
    name: "GitHub",
    placeholder: "精准搜索 GitHub 仓库…",
    iconType: "svg",
    iconValue: "assets/nav-github.svg",
    themeColor: "#a855f7",
    searchUrl: "https://github.com/search?q={query}",
    enabled: !0,
    isBuiltin: !0
  },
  {
    id: "netease",
    name: "网易云音乐",
    placeholder: "搜索网易云音乐歌曲、歌手…（回车在插件内搜索）",
    iconType: "svg",
    iconValue: "assets/netease.svg",
    themeColor: "#ef4444",
    searchUrl: "https://music.163.com/#/search/m/?s={query}",
    enabled: !0,
    isBuiltin: !0
  },
  {
    id: "qcc",
    name: "企查查",
    placeholder: "搜索企业、法定代表人、统一信用代码…（回车企查查直达）",
    iconType: "text",
    iconValue: "🏢",
    themeColor: "#0284c7",
    searchUrl: "https://www.qcc.com/web/search?key={query}",
    enabled: !0,
    isBuiltin: !0
  }
], X = "tab_project_search_slots", _ = $(ui());
function ui() {
  if (typeof localStorage > "u")
    return JSON.parse(JSON.stringify(F));
  try {
    const i = localStorage.getItem(X);
    if (i) {
      const e = JSON.parse(i);
      if (Array.isArray(e) && e.length > 0) {
        const t = e.map((s) => {
          const r = F.find((o) => o.id === s.id);
          return r ? {
            ...r,
            ...s,
            isBuiltin: !0
          } : {
            ...s,
            isBuiltin: !1
          };
        });
        if (!t.some((s) => s.enabled))
          for (const s of t)
            s.isBuiltin && (s.enabled = !0);
        return t.some((s) => s.id === "netease") || t.push({ ...F.find((s) => s.id === "netease") }), t.length ? t : JSON.parse(JSON.stringify(F));
      }
    }
  } catch (i) {
    console.warn("[SearchSlots] Failed to parse stored slots:", i);
  }
  return JSON.parse(JSON.stringify(F));
}
typeof chrome < "u" && chrome.storage?.local && chrome.storage.local.get([X], (i) => {
  if (i?.[X] && Array.isArray(i[X])) {
    const e = i[X];
    if (e.length > 0) {
      const t = e.map((s) => {
        const r = F.find((o) => o.id === s.id);
        return r ? {
          ...r,
          ...s,
          isBuiltin: !0
        } : {
          ...s,
          isBuiltin: !1
        };
      });
      if (!t.some((s) => s.enabled))
        for (const s of t)
          s.isBuiltin && (s.enabled = !0);
      t.some((s) => s.id === "netease") || t.push({ ...F.find((s) => s.id === "netease") }), _.value = t.length ? t : JSON.parse(JSON.stringify(F));
    }
  }
});
const mt = V(() => {
  const i = _.value.filter((e) => e.enabled);
  return i.length > 0 ? i : F.slice(0, 1);
});
function Ae() {
  const i = JSON.parse(JSON.stringify(_.value)), e = JSON.stringify(i);
  try {
    typeof localStorage < "u" && localStorage.setItem(X, e);
  } catch {
  }
  if (typeof chrome < "u" && chrome.storage?.local)
    try {
      chrome.storage.local.set({ [X]: i });
    } catch {
    }
  typeof window < "u" && window.dispatchEvent(new CustomEvent("tab-project:search-slots-updated", {
    detail: i
  }));
}
function Ns(i) {
  const e = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, t = {
    ...i,
    id: e,
    enabled: !0,
    isBuiltin: !1
  };
  return _.value.push(t), Ae(), t;
}
function Ps(i) {
  const e = _.value.findIndex((t) => t.id === i);
  e !== -1 && (_.value[e].isBuiltin ? _.value[e].enabled = !1 : _.value.splice(e, 1), Ae());
}
function $s(i, e) {
  const t = _.value.findIndex((o) => o.id === i);
  if (t === -1) return;
  const s = e === "up" ? t - 1 : t + 1;
  if (s < 0 || s >= _.value.length) return;
  const [r] = _.value.splice(t, 1);
  _.value.splice(s, 0, r), Ae();
}
function qs() {
  _.value = JSON.parse(JSON.stringify(F)), Ae();
}
function Ne(i, e) {
  if (i.id === "web")
    return "";
  const t = i.searchUrl;
  if (!t) return "";
  const s = encodeURIComponent(e.trim());
  return t.includes("{query}") ? t.replace(/\{query\}/g, s) : t.includes("%s") ? t.replace(/%s/g, s) : `${t}${t.includes("?") ? "&" : "?"}q=${s}`;
}
const Qe = {
  web: {
    placeholder: "搜索，或输入网址直接打开",
    title: "当前为网页搜索，点击切换为 B站 搜索",
    iconSrc: "",
    iconText: "⌕"
  },
  bilibili: {
    placeholder: "搜索 B站视频…（回车在插件内查看）",
    title: "当前为 B站 搜索，点击切换为 GitHub 仓库搜索",
    iconSrc: "assets/bilibili.svg",
    iconText: ""
  },
  github: {
    placeholder: "精准搜索 GitHub 仓库…",
    title: "当前为 GitHub 仓库搜索，点击切换为网易云音乐搜索",
    iconSrc: "assets/nav-github.svg",
    iconText: ""
  },
  netease: {
    placeholder: "搜索网易云音乐歌曲、歌手…（回车在插件内搜索）",
    title: "当前为网易云音乐搜索，点击切换为企查查企业搜索",
    iconSrc: "assets/netease.svg",
    iconText: ""
  },
  qcc: {
    placeholder: "搜索企业、法定代表人、统一信用代码…（回车企查查直达）",
    title: "当前为企查查企业搜索，点击切换为网页搜索",
    iconSrc: "",
    iconText: "🏢"
  }
}, xt = "web", ue = Qe[xt], di = () => ({
  mode: xt,
  query: "",
  hasQuery: !1,
  placeholder: ue.placeholder,
  toggleTitle: ue.title,
  toggleAriaLabel: ue.title,
  modeIconSrc: ue.iconSrc,
  modeIconText: ue.iconText,
  modeColor: "#38bdf8",
  modeName: "网页",
  suggestions: [],
  isSuggestionsVisible: !1,
  updatedAt: null
}), l = W(di());
let Pe = null, $e = null, qe = null, De = null, Oe = null, Le = null;
const h = {
  get snapshot() {
    return Re(l);
  },
  update(i) {
    Object.assign(l, i), i.query !== void 0 && (l.hasQuery = !!i.query.trim());
  },
  setMode(i) {
    const e = _.value.find((s) => s.id === i);
    if (e) {
      l.mode = e.id, l.placeholder = e.placeholder, l.toggleTitle = `当前为 ${e.name} 搜索，点击切换下一个模式`, l.toggleAriaLabel = `切换搜索模式（当前：${e.name}）`, l.modeIconSrc = e.iconType === "svg" ? e.iconValue : "", l.modeIconText = e.iconType !== "svg" ? e.iconValue : "", l.modeColor = e.themeColor || "#38bdf8", l.modeName = e.name, l.updatedAt = Date.now();
      return;
    }
    const t = Qe[i] || Qe.web;
    l.mode = i, l.placeholder = t.placeholder, l.toggleTitle = t.title, l.toggleAriaLabel = t.title, l.modeIconSrc = t.iconSrc, l.modeIconText = t.iconText, l.modeColor = "#38bdf8", l.modeName = i, l.updatedAt = Date.now();
  },
  setQuery(i) {
    l.query = i, l.hasQuery = !!i.trim(), l.updatedAt = Date.now(), Le && Le(i), typeof window < "u" && window.dispatchEvent(new CustomEvent("logicweaver:search-query", { detail: { query: i } }));
  },
  setQueryAction(i) {
    Le = i;
  },
  setSuggestions(i) {
    l.suggestions = Array.isArray(i) ? [...i] : [], l.isSuggestionsVisible = l.suggestions.length > 0, l.updatedAt = Date.now();
  },
  setSuggestionsVisible(i) {
    l.isSuggestionsVisible = !!i, l.updatedAt = Date.now();
  },
  onSuggestionClick(i) {
    l.isSuggestionsVisible = !1, Oe ? Oe(i) : i.url ? window.open(i.url, "_blank") : h.submit(i.title);
  },
  setSuggestionClickAction(i) {
    Oe = i;
  },
  clear() {
    l.query = "", l.hasQuery = !1, l.suggestions = [], l.isSuggestionsVisible = !1, l.updatedAt = Date.now(), $e ? $e() : window.dispatchEvent(new CustomEvent("logicweaver:search-clear"));
  },
  submit(i) {
    const e = i !== void 0 ? i : l.query;
    l.isSuggestionsVisible = !1, qe ? qe(e) : window.dispatchEvent(new CustomEvent("logicweaver:search-submit", { detail: { query: e } }));
  },
  cycleMode() {
    Pe ? Pe() : window.dispatchEvent(new CustomEvent("logicweaver:search-cycle-mode"));
  },
  focus() {
    De ? De() : window.dispatchEvent(new CustomEvent("logicweaver:search-focus"));
  },
  setCycleModeAction(i) {
    Pe = i;
  },
  setClearAction(i) {
    $e = i;
  },
  setSubmitAction(i) {
    qe = i;
  },
  setFocusAction(i) {
    De = i;
  }
}, hi = "https://music.163.com";
async function gt(i, e = {}, t) {
  t?.throwIfAborted();
  let s, r;
  switch (i) {
    case "/login/status":
    case "/user/account":
      s = "/api/nuser/account/get", r = {};
      break;
    case "/user/detail":
      s = `/api/v1/user/detail/${encodeURIComponent(String(e.uid))}`, r = {};
      break;
    case "/user/playlist":
      s = "/api/user/playlist", r = { uid: e.uid, limit: e.limit ?? 100, offset: 0 };
      break;
    case "/playlist/detail":
    case "/playlist/track/all":
      s = "/api/playlist/detail", r = { id: e.id, n: 1e3, s: 0 };
      break;
    case "/likelist":
      s = "/api/song/like/get", r = { uid: e.uid };
      break;
    case "/cloudsearch":
    case "/search":
      s = "/api/search/get/web", r = { s: e.keywords, type: 1, limit: e.limit ?? 60, offset: 0 };
      break;
    case "/lyric":
      s = "/api/song/lyric", r = { id: e.id, lv: -1, kv: -1, tv: -1 };
      break;
    case "/song/url":
    case "/song/url/v1":
      s = "/api/song/enhance/player/url", r = { ids: JSON.stringify([e.id]), br: 32e4 };
      break;
    default:
      throw new Error("此功能暂未接入官网会话，不会回退到第三方音乐节点。");
  }
  const o = new URLSearchParams();
  for (const [c, d] of Object.entries(r))
    d != null && o.set(c, String(d));
  let n;
  try {
    const c = new URL(hi + s);
    c.search = o.toString(), n = await fetch(c, {
      method: "GET",
      credentials: "include",
      redirect: "error",
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: t ? AbortSignal.any([t, AbortSignal.timeout(15e3)]) : AbortSignal.timeout(15e3)
    });
  } catch {
    throw t?.throwIfAborted(), new Error("网易云官网请求失败或超时，请确认官网可以访问，并检查扩展的网站访问权限。");
  }
  if (!n.ok) throw new Error(`网易云官网返回 HTTP ${n.status}，请稍后重试。`);
  let a;
  try {
    a = await n.json();
  } catch {
    throw new Error("网易云官网未返回有效数据，请在官网确认登录状态。");
  }
  if (t?.throwIfAborted(), !a || typeof a != "object") throw new Error("网易云官网响应格式无效。");
  if (Number(a.code) === 301 || Number(a.code) === 401)
    throw new Error("官网会话未登录或已失效，请先在同一浏览器的网易云官网登录。");
  if (a.code !== void 0 && Number(a.code) !== 200)
    throw new Error(`网易云官网未接受请求（状态 ${Number(a.code) || "未知"}），可能需要重新登录或遇到接口限制。`);
  if ((i === "/playlist/detail" || i === "/playlist/track/all") && !a.playlist && a.result && (a.playlist = a.result), i === "/playlist/track/all") {
    const c = a.playlist?.tracks || [], d = Number(e.offset) || 0;
    return { ...a, songs: c.slice(d, d + (Number(e.limit) || 500)) };
  }
  return a;
}
const fi = "neteaseCookie", te = "neteaseUserInfo", de = "neteaseLikedSongIds", j = "neteaseRecentPlayedSongs";
class oe {
  constructor() {
    this.user = null, this.likedSongIds = /* @__PURE__ */ new Set(), this.recentSongs = [], this.playlistCache = /* @__PURE__ */ new Map(), this.pendingRequests = /* @__PURE__ */ new Map(), this.storageReady = this.initStorage();
  }
  whenReady() {
    return this.storageReady;
  }
  static getInstance() {
    return oe.instance || (oe.instance = new oe()), oe.instance;
  }
  async initStorage() {
    if (typeof chrome < "u" && chrome.storage?.local)
      try {
        const e = await chrome.storage.local.get([
          te,
          de,
          j
        ]);
        e[te] && (this.user = e[te]), Array.isArray(e[de]) && (this.likedSongIds = new Set(e[de])), Array.isArray(e[j]) && (this.recentSongs = e[j]);
      } catch (e) {
        console.warn("[NeteaseService] Init storage error:", e);
      }
    if (!this.recentSongs.length && typeof localStorage < "u")
      try {
        const e = localStorage.getItem(j);
        if (e) {
          const t = JSON.parse(e);
          Array.isArray(t) && t.length && (this.recentSongs = t);
        }
      } catch {
      }
    typeof window < "u" && window.dispatchEvent(new CustomEvent("netease:recent-updated", { detail: this.recentSongs }));
  }
  // ==========================================================================
  // HTTP 底层通用请求封装 (带时间戳、Cookie、超时防抖)
  // ==========================================================================
  async request(e, t = {}, s) {
    return gt(e, t, s);
  }
  // ==========================================================================
  // 用户鉴权与状态
  // ==========================================================================
  getUser() {
    return this.user;
  }
  async connectWebsiteAccount() {
    await this.whenReady();
    const e = await gt("/user/account"), t = e.profile || e.data?.profile, s = t?.userId;
    if (!s || typeof t?.nickname != "string")
      throw new Error("未读到官网账户，请先在同一浏览器、同一资料的网易云官网登录，再点击连接；无痕窗口的登录不会自动共用。");
    const r = {
      uid: s,
      nickname: t.nickname,
      avatarUrl: t.avatarUrl || "",
      vipType: Number(t.vipType) || 0,
      isVip: Number(t.vipType) > 0,
      loggedIn: !0
    };
    return typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [te]: r }), this.user = r, this.playlistCache.clear(), this.likedSongIds.clear(), typeof localStorage < "u" && localStorage.removeItem("netease_explicit_logout"), window.dispatchEvent(new Event("netease:account-updated")), r;
  }
  async fetchUserProfile() {
    try {
      let e = null, t = "网易云用户", s = "", r = 0;
      try {
        const o = await this.request("/login/status"), n = o?.data?.profile || o?.profile, a = o?.data?.account || o?.account;
        e = n?.userId || n?.id || a?.id || a?.userId || null, t = n?.nickname || a?.userName || "网易云用户", s = n?.avatarUrl || "", r = n?.vipType || a?.vipType || 0;
      } catch (o) {
        console.warn("[NeteaseService] /login/status warning:", o);
      }
      if (!e)
        try {
          const o = await this.request("/user/account"), n = o?.profile, a = o?.account;
          e = n?.userId || n?.id || a?.id || a?.userId || null, n?.nickname && (t = n.nickname), n?.avatarUrl && (s = n.avatarUrl), (n?.vipType || a?.vipType) && (r = n?.vipType || a?.vipType || 0);
        } catch (o) {
          console.warn("[NeteaseService] /user/account warning:", o);
        }
      if (e && (!s || t === "网易云用户"))
        try {
          const o = await this.request("/user/detail", { uid: e });
          o?.profile && (t = o.profile.nickname || t, s = o.profile.avatarUrl || s, r = o.profile.vipType || r);
        } catch {
        }
      if (e)
        return this.user = {
          uid: e,
          nickname: t,
          avatarUrl: s,
          vipType: r,
          isVip: Number(r) > 0,
          loggedIn: !0
        }, typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [te]: this.user }), await this.fetchLikedSongs(), this.user;
    } catch (e) {
      console.warn("[NeteaseService] fetchUserProfile failed:", e);
    }
    return null;
  }
  // ==========================================================================
  // Cookie 自动嗅探与应用登录
  // ==========================================================================
  async logout() {
    this.user = null, this.playlistCache.clear(), this.pendingRequests.clear(), this.likedSongIds.clear(), typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.remove([fi, te, de]), window.dispatchEvent(new Event("netease:account-updated"));
  }
  // ==========================================================================
  // 喜欢歌曲管理
  // ==========================================================================
  async fetchLikedSongs() {
    if (!this.user?.uid) return Array.from(this.likedSongIds);
    try {
      const t = (await this.request("/likelist", { uid: this.user.uid }))?.ids || [];
      return t.length && (this.likedSongIds = new Set(t.map(Number)), typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [de]: Array.from(this.likedSongIds) })), Array.from(this.likedSongIds);
    } catch (e) {
      return console.warn("[NeteaseService] fetchLikedSongs failed:", e), Array.from(this.likedSongIds);
    }
  }
  getLikedSongIds() {
    return this.likedSongIds;
  }
  isLiked(e) {
    return this.likedSongIds.has(Number(e));
  }
  async toggleLikeSong(e, t) {
    return Number(e), !1;
  }
  // ==========================================================================
  // 歌单与歌曲检索
  // ==========================================================================
  async getUserPlaylists(e) {
    const t = e || this.user?.uid;
    if (!t) return [];
    try {
      return (await this.request("/user/playlist", { uid: t, limit: 100 }))?.playlist || [];
    } catch (s) {
      return console.warn("[NeteaseService] getUserPlaylists failed:", s), [];
    }
  }
  async getToplists() {
    return [
      { id: 3778678, name: "云音乐热歌榜", trackCount: 200, coverImgUrl: "https://p1.music.126.net/Gh3G65F3eJ9vP_aQc6t2YQ==/109951165682855118.jpg" },
      { id: 3779629, name: "云音乐新歌榜", trackCount: 100, coverImgUrl: "https://p1.music.126.net/N2HO5xfYEqyvgnqfMrrKPA==/109951165682845667.jpg" },
      { id: 19723756, name: "云音乐飙升榜", trackCount: 100, coverImgUrl: "https://p1.music.126.net/sBzD11nforcuh1urispgOQ==/109951165682860472.jpg" },
      { id: 2884035, name: "网易原创歌曲榜", trackCount: 100, coverImgUrl: "https://p1.music.126.net/H4a8b79k8O9Zl_Kx_Yn16Q==/109951165682859758.jpg" }
    ];
  }
  /**
   * 综合歌单获取（自动识别用户状态，登录时返回用户歌单，未登录或为空时返回官方热门榜单）
   */
  async getPlaylists() {
    if (this.user?.loggedIn) {
      const e = await this.getUserPlaylists();
      if (e && e.length) return e;
    }
    return this.getToplists();
  }
  addRecentSong(e) {
    this.recordRecentSong(e);
  }
  async autoDetectAndLogin() {
    if (this.user?.loggedIn) return this.user;
    if (typeof localStorage < "u" && localStorage.getItem("netease_explicit_logout") === "true")
      return null;
    try {
      return await this.connectWebsiteAccount();
    } catch (e) {
      console.warn("[NeteaseService] autoDetectAndLogin failed:", e);
    }
    return null;
  }
  async getPlaylistTracks(e, t = 500, s = 0) {
    if (!e) return [];
    if (this.playlistCache.has(e) && t >= 500 && s === 0) {
      const n = this.playlistCache.get(e);
      if (Date.now() - n.at < 600 * 1e3 && n.songs && n.songs.length)
        return n.songs;
    }
    const r = `${e}_${t}_${s}`;
    if (this.pendingRequests.has(r))
      return await this.pendingRequests.get(r);
    const o = (async () => {
      let n = [];
      try {
        try {
          n = (await this.request("/playlist/track/all", {
            id: e,
            limit: t,
            offset: s
          }))?.songs || [];
        } catch (a) {
          console.warn("[NeteaseService] /playlist/track/all error, fallback to detail:", a);
        }
        !n.length && s === 0 && (n = (await this.request("/playlist/detail", { id: e }))?.playlist?.tracks || []), n.length && t >= 500 && s === 0 && this.playlistCache.set(e, { songs: n, at: Date.now() });
      } finally {
        this.pendingRequests.delete(r);
      }
      return n;
    })();
    return this.pendingRequests.set(r, o), await o;
  }
  async searchSongs(e, t = 60) {
    const s = e.trim();
    if (!s) return [];
    let r = [];
    try {
      r = (await this.request("/cloudsearch", { keywords: s, type: 1, limit: t }))?.result?.songs || [];
    } catch (o) {
      console.warn("[NeteaseService] /cloudsearch failed, fallback to /search:", o);
    }
    if (!r.length)
      try {
        r = (await this.request("/search", { keywords: s, limit: t }))?.result?.songs || [];
      } catch (o) {
        console.warn("[NeteaseService] /search failed:", o);
      }
    return r;
  }
  // ==========================================================================
  // 音源 URL 与 歌词获取
  // ==========================================================================
  async getSongAudioUrl(e, t = "standard") {
    let s = "";
    try {
      s = (await this.request("/song/url/v1", { id: e, level: t }))?.data?.[0]?.url || "";
    } catch {
    }
    if (!s)
      try {
        s = (await this.request("/song/url", { id: e }))?.data?.[0]?.url || "";
      } catch {
      }
    return s || (s = `https://music.163.com/song/media/outer/url?id=${e}.mp3`), s;
  }
  async getSongLyric(e) {
    try {
      return (await this.request("/lyric", { id: e }))?.lrc?.lyric || "";
    } catch {
      return "";
    }
  }
  // ==========================================================================
  // 最近播放记录
  // ==========================================================================
  recordRecentSong(e) {
    if (!(!e || !e.id)) {
      if (this.recentSongs = this.recentSongs.filter((t) => String(t.id) !== String(e.id)), this.recentSongs.unshift(e), this.recentSongs.length > 50 && (this.recentSongs = this.recentSongs.slice(0, 50)), typeof chrome < "u" && chrome.storage?.local && chrome.storage.local.set({ [j]: this.recentSongs }), typeof localStorage < "u")
        try {
          localStorage.setItem(j, JSON.stringify(this.recentSongs));
        } catch {
        }
      typeof window < "u" && window.dispatchEvent(new CustomEvent("netease:recent-updated", { detail: this.recentSongs }));
    }
  }
  async clearRecentSongs() {
    if (await this.whenReady(), this.recentSongs = [], typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.remove(j), typeof localStorage < "u")
      try {
        localStorage.removeItem(j);
      } catch {
      }
    typeof window < "u" && window.dispatchEvent(new CustomEvent("netease:recent-updated", { detail: [] }));
  }
  getRecentSongs() {
    return [...this.recentSongs];
  }
  /**
   * 获取最近播放列表（官网云端历史接口尚未接入，直接返回扩展本地最近播放记录）
   */
  async fetchAccountRecentSongs(e = 60) {
    return this.recentSongs.slice(0, Math.max(1, e));
  }
}
const Ye = oe.getInstance();
typeof window < "u" && (window.LogicWeaverNeteaseService = Ye);
const ne = W({ visible: !1, pendingWrites: 0 }), Je = /* @__PURE__ */ new Set();
function Ds(i) {
  return Je.add(i), () => {
    Je.delete(i);
  };
}
function mi() {
  for (const i of Je) i();
}
async function Os(i) {
  ne.pendingWrites++;
  try {
    return await i();
  } finally {
    ne.pendingWrites--;
  }
}
const pt = [
  "todoist",
  "card-github",
  "daily-aihot",
  "daily-bilibili",
  "multica"
], Me = "lw_active_card";
function gi() {
  try {
    if (typeof localStorage < "u" && localStorage.removeItem(Me), typeof window < "u" && window.location?.hash) {
      const i = window.location.hash.replace(/^#/, "");
      if (pt.includes(i))
        return i;
    }
    if (typeof sessionStorage < "u") {
      const i = sessionStorage.getItem(Me);
      if (i && pt.includes(i))
        return i;
    }
  } catch {
  }
  return null;
}
const H = W({
  activeId: gi()
});
typeof window < "u" && ge(
  () => H.activeId,
  (i) => {
    try {
      i ? (sessionStorage.setItem(Me, i), window.location.hash !== `#${i}` && history.replaceState(null, "", `#${i}`)) : (sessionStorage.removeItem(Me), window.location.hash && history.replaceState(null, "", window.location.pathname + window.location.search));
    } catch {
    }
  },
  { immediate: !0 }
);
let Te;
function Ls(i) {
  Te = i;
}
function Be(i) {
  if (!Te) throw new Error("Fullscreen card host not ready");
  Te.enter(i);
}
function be(i) {
  H.activeId === i && Te?.exit();
}
function pi(i) {
  typeof document > "u" || (document.documentElement?.classList.remove("has-card-fullscreen"), document.body && (document.body.classList.toggle("has-card-fullscreen", !!i), document.body.dataset.page = i ? "daily" : "home"));
}
const bi = {
  "bilibili.html": "daily-bilibili",
  "github.html": "card-github",
  "aihot.html": "daily-aihot"
};
function Rt() {
  return typeof location > "u" ? null : bi[location.pathname.split("/").pop() || ""] || null;
}
const Us = V(() => {
  const i = Rt() || H.activeId;
  if (i) return i;
  const e = Xt.activeId;
  return e && st.isActive(e) ? e : "home";
}), wi = {
  schemaVersion: 1,
  id: "card-github",
  title: "github插件",
  icon: "assets/nav-github.svg",
  presentation: "card",
  dockBefore: "daily-aihot",
  rootId: "card-github",
  settingsKeys: ["ghUser", "ghToken", "ghAiServiceConfigV1", "ghArchifyWebhookUrl"],
  capabilities: ["workspace:fullscreen", "view:retained", "github:repositories"],
  loadView: () => import("./GitHubWorkspaceCard-CaD-Vac1.js").then((i) => i.default),
  lifecycle: {
    isVisible: () => H.activeId === "card-github",
    open: () => Be("card-github"),
    hide: () => be("card-github"),
    // Existing card menus do not expose Quit/Reload. Do not introduce a destructive new path
    // until settings drafts and every child editor provide an aggregate unmount guard.
    canUnmount: () => !1,
    unmountBlockedMessage: "GitHub 工作区保留原有隐藏保活设计；尚未开放独立退出/重载，以免丢失草稿。"
  }
}, yi = {
  schemaVersion: 1,
  id: "daily-bilibili",
  title: "b站插件",
  icon: "assets/bilibili.svg",
  presentation: "card",
  dockBefore: "card-github",
  rootId: "daily-bilibili",
  // Preserve the existing workspace-ready mount while shared playback/startup is audited.
  mountPolicy: "workspace-ready",
  // Cache directory handles remain in the existing IndexedDB service, not chrome settings.
  settingsKeys: [],
  capabilities: ["workspace:fullscreen", "view:retained", "bilibili:favorites"],
  loadView: () => import("./BilibiliWorkspace-B5gP6SO5.js").then((i) => i.default),
  lifecycle: {
    isVisible: () => H.activeId === "daily-bilibili",
    open: () => Be("daily-bilibili"),
    hide: () => be("daily-bilibili"),
    // Hide must not dispose shared radio/player state or interrupt folder/cache operations.
    canUnmount: () => !1,
    unmountBlockedMessage: "B站收藏保留原有隐藏保活设计；尚未开放独立退出/重载，以免打断播放、收藏或缓存操作。"
  }
}, ki = {
  schemaVersion: 1,
  id: "daily-aihot",
  title: "ai hot插件",
  icon: "assets/nav-aihot.svg",
  presentation: "card",
  rootId: "daily-aihot",
  // Existing localStorage preferences; registration neither reads nor migrates them.
  settingsKeys: ["lw-info-feed-view", "lw-aihot-feed-cat", "lw-aihot-feed-window"],
  capabilities: ["workspace:fullscreen", "view:retained", "aihot:aggregate"],
  loadView: () => import("./AihotFeed-BT9Imx6i.js").then((i) => i.default),
  lifecycle: {
    isVisible: () => H.activeId === "daily-aihot",
    open: () => Be("daily-aihot"),
    hide: () => be("daily-aihot"),
    // Keep the original retained card. Its view owns list activity;
    // the separate article reader is not owned or closed by this module.
    canUnmount: () => !1,
    unmountBlockedMessage: "AI HOT 保留原有隐藏保活设计；尚未开放独立退出/重载。"
  }
}, Vs = "logicweaver-sticker-files-v1", Si = "stickerRootFolderName", vi = "stickerFolderPath", Ii = "stickerActiveFolderRelPath", Ci = "stickerExpandedFolderPaths", Ei = "stickerRootHandleRevision", Mi = [Si, vi, Ii, Ci, Ei], ae = W({ visible: !1, pendingWrites: 0 }), Xe = /* @__PURE__ */ new Set();
function Fs(i) {
  return Xe.add(i), () => {
    Xe.delete(i);
  };
}
function Ti() {
  for (const i of Xe) i();
}
async function Hs(i) {
  ae.pendingWrites++;
  try {
    return await i();
  } finally {
    ae.pendingWrites--;
  }
}
const xi = {
  schemaVersion: 1,
  id: "stickers",
  title: "表情包模块",
  emoji: "😺",
  // Keep the chat picker's library management window without a standalone Dock entry.
  showInDock: !1,
  rootId: "vue-stickers-dialog-root",
  settingsKeys: Mi,
  capabilities: ["folder:explicit-permission", "image:explicit-save-delete", "image:local-preview", "image:clipboard"],
  loadView: () => import("./StickersDialog-BRAd-qSD.js").then((i) => i.default),
  lifecycle: {
    isVisible: () => ae.visible,
    open: () => {
      ae.visible = !0;
    },
    hide: () => {
      ae.visible = !1, Ti();
    },
    canUnmount: () => ae.pendingWrites === 0,
    unmountBlockedMessage: "图片保存/删除、目录授权或偏好正在处理，暂不能退出/重载；可以先隐藏，已提交操作不会撤回。"
  }
}, Ri = [], Ai = {
  schemaVersion: 1,
  id: "music",
  title: "网易云模块",
  icon: "assets/netease.svg",
  rootId: "vue-music-workspace-root",
  settingsKeys: Ri,
  capabilities: ["catalog:read", "settings:endpoint", "account:explicit-login-logout", "playback:shared-home-controls"],
  loadView: () => import("./MusicWorkspaceDialog-C8yev1CG.js").then((i) => i.default),
  lifecycle: {
    isVisible: () => ne.visible,
    open: () => {
      ne.visible = !0;
    },
    hide: () => {
      ne.visible = !1, mi();
    },
    canUnmount: () => ne.pendingWrites === 0,
    unmountBlockedMessage: "节点保存、登录确认/退出或记录写入正在处理，暂不能退出/重载；可以隐藏。退出窗口不会停止首页播放。"
  }
}, Ue = W({
  visible: !1,
  pendingReads: 0
}), Ze = /* @__PURE__ */ new Set();
function Ws(i) {
  return Ze.add(i), () => {
    Ze.delete(i);
  };
}
function Bi() {
  for (const i of Ze)
    i();
}
const _i = {
  schemaVersion: 1,
  id: "siren",
  title: "莱茵唱片",
  icon: "assets/siren.svg",
  emoji: "💿",
  rootId: "vue-siren-workspace-root",
  settingsKeys: [],
  capabilities: ["catalog:read", "playback:shared-home-controls"],
  loadView: () => import("./RhineMusicDialog-D32Bzv_j.js").then((i) => i.default),
  lifecycle: {
    isVisible: () => Ue.visible,
    open: () => {
      Ue.visible = !0;
    },
    hide: () => {
      Ue.visible = !1, Bi();
    },
    canUnmount: () => !0
  }
}, Ni = Object.freeze([
  "todoistToken",
  "todoistActiveProjectIdV1"
]), Pi = {
  schemaVersion: 1,
  id: "todoist",
  title: "todoist",
  icon: "assets/nav-todoist.svg",
  dockBefore: "stickers",
  rootId: "todoist",
  settingsKeys: Ni,
  capabilities: ["view:retained", "tasks:read-write", "attachments:explicit-upload", "settings:account-rules", "calendar:shared"],
  loadView: () => import("./TodoistWorkspace-Dgb7OPiI.js").then((i) => i.default),
  lifecycle: {
    isVisible: () => Se.visible,
    open: () => {
      Se.visible = !0;
    },
    hide: () => {
      Se.visible = !1, Qt();
    },
    canUnmount: () => Se.pendingWrites === 0,
    unmountBlockedMessage: "任务、附件、评论或配置正在写入，暂不能退出/重载；可以隐藏。首页限时任务和独立日历不会随窗口退出停止。"
  }
};
let bt = Promise.resolve();
function he(i, e) {
  const t = async () => {
    if (typeof chrome > "u" || !chrome.storage?.local)
      throw new Error("Chrome storage API unavailable");
    const r = await chrome.storage.local.get(me), o = Tt(r[me]);
    if (i === "list")
      return o;
    if (i === "append") {
      const n = ai(e);
      n.createdAt = Date.now(), n.read = !1, o.items.some((a) => a.id === n.id) || o.items.unshift(n), o.items = o.items.slice(0, ci);
    } else if (i === "read-all")
      o.items = o.items.map((n) => ({ ...n, read: !0 }));
    else if (i === "clear")
      o.items = [];
    else if (i === "read" || i === "remove") {
      if (typeof e != "string" || e.length > 200)
        throw new Error("Invalid notification id");
      i === "remove" ? o.items = o.items.filter((n) => n.id !== e) : o.items = o.items.map((n) => n.id === e ? { ...n, read: !0 } : n);
    } else
      throw new Error("Invalid history operation");
    return o.version++, await chrome.storage.local.set({ [me]: o }), o;
  }, s = bt.then(async () => typeof navigator < "u" && navigator.locks ? await navigator.locks.request("tab-project:notification-history", async () => await t()) : await t());
  return bt = s.catch(() => {
  }), s;
}
const p = W({
  isOpen: !1,
  loading: !1,
  saving: !1,
  error: "",
  version: -1,
  items: []
});
let wt = !1;
function ie(i) {
  i.version < p.version || (p.version = i.version, p.items = i.items);
}
const Ks = {
  state: p,
  start() {
    wt || (wt = !0, typeof chrome < "u" && chrome.storage?.onChanged && chrome.storage.onChanged.addListener((i, e) => {
      if (!(e !== "local" || !i[me]))
        try {
          ie(Tt(i[me].newValue));
        } catch {
          p.error = "通知历史格式异常，未覆盖当前记录。";
        }
    }), this.refresh());
  },
  async refresh() {
    p.loading = !0;
    try {
      const i = await he("list");
      ie(i), p.error = "";
    } catch {
      p.error = "通知历史读取失败。请点击“重新读取”重试。";
    } finally {
      p.loading = !1;
    }
  },
  open() {
    this.start(), p.isOpen = !0, this.refresh();
  },
  close() {
    p.isOpen = !1;
  },
  toggle() {
    p.isOpen ? this.close() : this.open();
  },
  async markRead(i) {
    if (!p.saving) {
      p.saving = !0;
      try {
        const e = await he("read", i);
        ie(e), p.error = "";
      } catch {
        p.error = "标记已读未确认，请重试。";
      } finally {
        p.saving = !1;
      }
    }
  },
  async markAllRead() {
    if (!p.saving) {
      p.saving = !0;
      try {
        const i = await he("read-all");
        ie(i), p.error = "";
      } catch {
        p.error = "全部标记已读未确认，请重试。";
      } finally {
        p.saving = !1;
      }
    }
  },
  async remove(i) {
    if (!p.saving) {
      p.saving = !0;
      try {
        const e = await he("remove", i);
        ie(e), p.error = "";
      } catch {
        p.error = "删除通知未确认，请重试。";
      } finally {
        p.saving = !1;
      }
    }
  },
  async clear() {
    if (!p.saving) {
      p.saving = !0;
      try {
        const i = await he("clear");
        ie(i), p.error = "";
      } catch {
        p.error = "清空通知未确认，请重试。";
      } finally {
        p.saving = !1;
      }
    }
  },
  async activate(i) {
    await this.markRead(i.id), i.target && await this.openTarget(i.target);
  },
  async openTarget(i) {
    const e = li(i);
    if (e)
      try {
        if (e.type === "todoist-task") {
          const { openTodoistTask: t } = await import("./task-navigation-BdVRJpbx.js");
          t(e.taskId);
        } else if (e.type === "github-repository") {
          const { githubRepoDetailController: t } = await import("./repo-detail-store-Co8GZGZ2.js").then((s) => s.r);
          t.open(e.fullName);
        } else if (e.type === "bili-video") {
          const { biliMiniPlayerController: t } = await import("./mini-player-store-BtXQAXvN.js");
          await t.openVideo({ bvid: e.bvid, aid: e.aid });
        } else if (e.type === "bili-messages") {
          const { biliMessagePanelController: t } = await import("./message-panel-store-C6iwczI_.js");
          t.openPanel();
        } else {
          const { getDockModule: t } = await import("./api-client-CwOtWpkb.js").then((r) => r.C);
          if (!t(e.moduleId)) throw new Error();
          const { windowManagerController: s } = await import("./api-client-CwOtWpkb.js").then((r) => r.E);
          s.open(e.moduleId);
        }
        this.close();
      } catch {
        p.error = "通知对应页面暂不能打开，记录已保留。";
      }
  }
};
function $i(i) {
  return i.filter((e) => e.appType === "ai-workspace" && !e.read).length;
}
const qi = {
  schemaVersion: 1,
  id: "multica",
  title: "AI 工作区",
  icon: "assets/nav-ai.svg",
  emoji: "✦",
  presentation: "card",
  rootId: "multica",
  settingsKeys: [],
  capabilities: ["workspace:fullscreen", "ai:native", "ai:byok"],
  badgeCount: () => $i(p.items),
  loadView: () => import("./AiWorkspaceDialog-CmSHnLP5.js").then((i) => i.default),
  lifecycle: {
    isVisible: () => H.activeId === "multica",
    canOpen: () => pe.isInstalled("multica"),
    open: () => {
      pe.isInstalled("multica") && Be("multica");
    },
    hide: () => be("multica")
  }
};
G(qi);
G(Pi);
G(xi);
G(Ai);
G(_i);
G(ki);
G(wi);
G(yi);
function Di(i) {
  const e = i.map((t) => ({ ...t }));
  for (const t of Mt()) {
    if (t.presentation !== "card" || t.showInDock === !1) continue;
    if (e.some((o) => o.id === t.id)) throw new Error("Duplicate workspace card entry");
    const s = { id: t.id, title: t.title, icon: t.icon }, r = t.dockBefore ? e.findIndex((o) => o.id === t.dockBefore) : -1;
    e.splice(r < 0 ? e.length : r, 0, s);
  }
  return e;
}
function Oi(i) {
  const e = i.map((t) => ({ ...t }));
  for (const t of Mt()) {
    if (t.showInDock === !1 || t.presentation === "card") continue;
    if (e.some((o) => o.id === t.id)) throw new Error("Dock module duplicated in legacy tools");
    const s = { id: t.id, title: t.title, icon: t.icon, emoji: t.emoji }, r = t.dockBefore ? e.findIndex((o) => o.id === t.dockBefore) : -1;
    e.splice(r < 0 ? e.length : r, 0, s);
  }
  return e;
}
function Li(i) {
  const e = i.find((t) => t.id === "daily-bilibili");
  return e ? [e, ...i.filter((t) => t !== e)] : [...i];
}
const Ui = Li(Di([])), Vi = Oi([]), At = "logicweaver_dock_custom_order", rt = "logicweaver_dock_position";
function ot(i) {
  return i === "bottom" || i === "left" || i === "right" || i === "top";
}
function Fi() {
  try {
    if (typeof localStorage < "u") {
      const i = localStorage.getItem(rt);
      if (ot(i)) return i;
    }
  } catch {
  }
  return "bottom";
}
function Hi(i) {
  try {
    typeof localStorage < "u" && localStorage.setItem(rt, i);
  } catch {
  }
}
function xe() {
  try {
    if (typeof localStorage < "u") {
      const i = localStorage.getItem(At);
      if (i) return JSON.parse(i) || {};
    }
  } catch {
  }
  return {};
}
function yt(i) {
  try {
    typeof localStorage < "u" && localStorage.setItem(At, JSON.stringify(i));
  } catch {
  }
}
function Bt() {
  const i = Vi.filter((t) => pe.isInstalled(t.id)), e = xe().tools;
  if (Array.isArray(e) && e.length > 0) {
    const t = new Map(i.map((r) => [r.id, r])), s = [];
    for (const r of e) {
      const o = t.get(r);
      o && (s.push(o), t.delete(r));
    }
    for (const r of t.values())
      s.push(r);
    return s;
  }
  return i;
}
function _t() {
  const i = Ui.filter((t) => pe.isInstalled(t.id)), e = xe().cards;
  if (Array.isArray(e) && e.length > 0) {
    const t = new Map(i.map((r) => [r.id, r])), s = [];
    for (const r of e) {
      const o = t.get(r);
      o && (s.push(o), t.delete(r));
    }
    for (const r of t.values())
      s.push(r);
    return s;
  }
  return i;
}
const Wi = () => ({
  mounted: !1,
  get activeTargetId() {
    return Rt() || H.activeId || "";
  },
  activeTools: [],
  cards: _t(),
  tools: Bt(),
  position: Fi()
}), M = W(Wi());
typeof window < "u" && (window.addEventListener("logicweaver:dock-modules-changed", () => {
  for (const i of [...M.tools, ...M.cards])
    pe.isInstalled(i.id) || Zt(i.id)?.lifecycle.hide();
  M.tools = Bt(), M.cards = _t();
}), window.addEventListener("storage", (i) => {
  i.key === rt && ot(i.newValue) && (M.position = i.newValue);
}));
st.onStateChange((i) => {
  M.activeTools = [...i];
});
let z = {};
function ve(i, e) {
  const t = window.chrome, s = t?.runtime?.getURL ? t.runtime.getURL(e) : e, r = i.includes("newtab") || e.includes("newtab");
  if (window.location.href.includes(i) || r && (window.location.pathname.endsWith("/newtab.html") || window.location.pathname === "/newtab.html"))
    return;
  const o = (a) => {
    const d = (a.url || a.pendingUrl || "").toLowerCase();
    return r ? d.includes("newtab.html") || d.startsWith("chrome://newtab") || d.startsWith("edge://newtab") || d.startsWith("chrome-search://local-ntp") || d.includes("chrome-extension://") && d.includes("newtab") || !!(a.title && (a.title.includes("LogicWeaver 新标签页") || a.title === "新标签页" || a.title === "New Tab")) : d.includes(i.toLowerCase());
  };
  if (t?.tabs?.query) {
    t.tabs.query({ currentWindow: !0 }, (a) => {
      const c = a.find(o);
      if (c && c.id != null) {
        if (t.tabs.update(c.id, { active: !0 }), c.windowId != null && t.windows?.update)
          try {
            t.windows.update(c.windowId, { focused: !0 });
          } catch {
          }
      } else
        t.tabs.create({ url: s });
    });
    return;
  }
  const n = document.createElement("a");
  n.href = s, n.target = "_blank", n.rel = "noreferrer", document.body.appendChild(n), n.click(), n.remove();
}
const js = {
  getSnapshot() {
    return Re(M);
  },
  update(i) {
    const { activeTargetId: e, ...t } = i;
    Object.assign(M, t);
  },
  setMounted(i) {
    M.mounted = i;
  },
  setActiveTools(i) {
    M.activeTools = [...i];
  },
  addActiveTool(i) {
    M.activeTools.includes(i) || M.activeTools.push(i);
  },
  removeActiveTool(i) {
    const e = M.activeTools.indexOf(i);
    e >= 0 && M.activeTools.splice(e, 1);
  },
  triggerItem(i, e) {
    const t = typeof window < "u" ? window.location.pathname + window.location.href : "", s = t.includes("bilibili.html") || t.includes("github.html") || t.includes("aihot.html");
    if (i === "home") {
      if (s) {
        ve("newtab.html", "newtab.html");
        return;
      }
      if (z.onHomeClick) {
        z.onHomeClick();
        return;
      }
      const r = document.getElementById("daily-toggle");
      r && r.classList.contains("active") && r.classList.remove("active");
      const o = H.activeId;
      o && be(o), pi(H.activeId), typeof window < "u" && window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      return;
    }
    if (i === "target") {
      const r = {
        "daily-bilibili": "bilibili.html",
        "card-github": "github.html",
        "daily-aihot": "aihot.html"
      };
      if (s) {
        const n = r[e];
        n ? ve(n, n) : ve("newtab.html", "newtab.html");
        return;
      }
      if (z.onTargetClick) {
        z.onTargetClick(e);
        return;
      }
      const o = window;
      M.activeTargetId === e ? typeof o.exitFullscreenCard == "function" && o.exitFullscreenCard() : typeof o.enterFullscreenCard == "function" && o.enterFullscreenCard(e);
      return;
    }
    if (i === "tool") {
      const r = !!document.getElementById("vue-bili-companions-root");
      if (s && !r) {
        ve("newtab.html", "newtab.html");
        return;
      }
      if (!["todoist", "music", "siren", "wallpaper", "stickers", "sync", "multica"].includes(e) && typeof window < "u") {
        const n = window;
        typeof n.exitFullscreenCard == "function" && n.exitFullscreenCard();
      }
      if (z.onToolClick) {
        z.onToolClick(e);
        return;
      }
      st.toggle(e);
      return;
    }
  },
  reorderCards(i) {
    const e = new Map(M.cards.map((r) => [r.id, r])), t = [];
    for (const r of i) {
      const o = e.get(r);
      o && (t.push(o), e.delete(r));
    }
    for (const r of e.values()) t.push(r);
    M.cards = t;
    const s = xe();
    yt({ ...s, cards: t.map((r) => r.id) });
  },
  reorderTools(i) {
    const e = new Map(M.tools.map((r) => [r.id, r])), t = [];
    for (const r of i) {
      const o = e.get(r);
      o && (t.push(o), e.delete(r));
    }
    for (const r of e.values()) t.push(r);
    M.tools = t;
    const s = xe();
    yt({ ...s, tools: t.map((r) => r.id) });
  },
  setPosition(i) {
    ot(i) && M.position !== i && (M.position = i, Hi(i), typeof window < "u" && window.dispatchEvent(new CustomEvent("logicweaver:dock-position-changed", { detail: i })));
  },
  setActions(i) {
    z = { ...z, ...i };
  }
}, b = W({
  mounted: !1,
  isOpen: !1,
  left: 0,
  top: 0,
  item: null,
  isFolder: !1,
  title: "",
  hostOrCount: "",
  iconUrl: "",
  mode: "actions",
  renameValue: "",
  noteValue: "",
  statusText: "",
  statusVisible: !1
});
let Ve = null;
const U = {
  state: b,
  setMounted(i) {
    b.mounted = i;
  },
  onAction(i) {
    Ve = i;
  },
  dispatch(i, e) {
    if (Ve)
      return Ve(i, e);
  },
  openMenu(i, e, t, s) {
    b.item = i, b.isFolder = i.isFolder === !0 || !i.url, b.title = i.title || (b.isFolder ? "未命名文件夹" : i.url || ""), b.hostOrCount = s?.hostOrCount || (b.isFolder ? "浏览器文件夹" : i.url || ""), b.iconUrl = s?.iconUrl || "", b.mode = "actions", b.renameValue = i.title || "", b.noteValue = s?.note || "", b.statusVisible = !1, b.statusText = "";
    const r = Math.max(10, Math.min(e, window.innerWidth - 300)), o = Math.max(10, Math.min(t, window.innerHeight - 350));
    b.left = r, b.top = o, b.isOpen = !0, this.dispatch("open", { item: i, clientX: e, clientY: t });
  },
  closeMenu() {
    b.isOpen = !1, b.mode = "actions", b.item = null, this.dispatch("close");
  },
  setMode(i) {
    b.mode = i, b.statusVisible = !1, b.statusText = "", this.dispatch("set-mode", i);
  },
  setStatus(i) {
    b.statusText = i, b.statusVisible = !!i;
  },
  openBookmark() {
    this.dispatch("open-bookmark", b.item);
  },
  newSubFolder() {
    this.dispatch("new-folder", b.item);
  },
  saveRename() {
    if (!b.renameValue.trim()) {
      this.setStatus("名称不能为空");
      return;
    }
    this.dispatch("save-rename", {
      item: b.item,
      newTitle: b.renameValue.trim()
    });
  },
  saveNote() {
    this.dispatch("save-note", {
      item: b.item,
      note: b.noteValue.trim()
    });
  },
  confirmDelete() {
    this.dispatch("delete-bookmark", b.item);
  }
}, E = Ge({
  open: !1,
  pinned: !1,
  title: "浏览器书签",
  feedbackText: "",
  feedbackError: !1,
  feedbackVisible: !1,
  positionLeft: null,
  items: [],
  searchQuery: "",
  emptyText: "书签栏为空"
}), Fe = /* @__PURE__ */ new Set();
let Y = null;
const N = {
  state: E,
  open(i) {
    E.open = !0, i && (E.title = i);
  },
  close() {
    E.open = !1;
  },
  toggle() {
    const i = !E.open;
    E.open = i, i && E.items.length === 0 && Promise.resolve().then(() => zi).then(({ bookmarksService: e }) => e.openBookmarkPanel()).catch(() => {
    });
  },
  setPinned(i) {
    E.pinned = !!i;
  },
  setTitle(i) {
    E.title = i;
  },
  setPosition(i) {
    E.positionLeft = i;
  },
  showFeedback(i, e = !1) {
    Y && (clearTimeout(Y), Y = null), E.feedbackText = i, E.feedbackError = e, E.feedbackVisible = !0, Y = setTimeout(() => {
      E.feedbackVisible = !1, E.feedbackText = "", E.feedbackError = !1;
    }, 2600);
  },
  hideFeedback() {
    Y && (clearTimeout(Y), Y = null), E.feedbackVisible = !1, E.feedbackText = "", E.feedbackError = !1;
  },
  setBookmarks(i, e) {
    E.items = Array.isArray(i) ? [...i] : [], e !== void 0 && (E.emptyText = e);
  },
  setSearchQuery(i) {
    E.searchQuery = i;
  },
  openBookmark(i) {
    this.dispatch("open-bookmark", i);
  },
  openContextMenu(i, e, t) {
    this.dispatch("context-menu", { item: i, clientX: e, clientY: t });
  },
  updateState(i) {
    Object.assign(E, i);
  },
  onAction(i) {
    return Fe.add(i), () => {
      Fe.delete(i);
    };
  },
  dispatch(i, e) {
    for (const t of Fe)
      try {
        t(i, e);
      } catch (s) {
        console.error(`[BookmarkPanel] Handler error for action ${i}:`, s);
      }
  }
}, Nt = "bookmarkPanelPinnedV1", kt = typeof Intl < "u" ? new Intl.Collator("zh") : null;
function Ie(i, e) {
  return kt ? kt.compare(i, e) : i.localeCompare(e);
}
function se(i) {
  if (!i) return "";
  if (typeof window.hostOf == "function") return window.hostOf(i);
  try {
    return new URL(i).hostname;
  } catch {
    return i;
  }
}
function Ki(i) {
  return i ? typeof window.favi == "function" ? window.favi(i) : `chrome-extension://${chrome?.runtime?.id || ""}/_favicon/?pageUrl=${encodeURIComponent(i)}&size=32` : "";
}
function He(i) {
  return typeof window.storageGet == "function" ? window.storageGet(i) : new Promise((e) => {
    typeof chrome < "u" && chrome?.storage?.local?.get ? chrome.storage.local.get(i, e) : e({});
  });
}
function We(i) {
  return typeof window.storageSet == "function" ? window.storageSet(i) : new Promise((e) => {
    typeof chrome < "u" && chrome?.storage?.local?.set ? chrome.storage.local.set(i, () => e()) : e();
  });
}
async function ji(i, e = {}, t = 5e3) {
  if (typeof window.fetchTimeout == "function")
    return window.fetchTimeout(i, e, t);
  const s = new AbortController(), r = setTimeout(() => s.abort(), t);
  try {
    return await fetch(i, { credentials: "omit", ...e, signal: s.signal });
  } finally {
    clearTimeout(r);
  }
}
class Pt {
  constructor() {
    this.importState = {
      items: [],
      tree: null,
      loaded: !1,
      remarks: {},
      expandedFolders: /* @__PURE__ */ new Set(),
      focusFolderId: "",
      panelPosition: null,
      panelPinned: !1
    }, this.worker = null, this.workerSeq = 0, this.workerReady = null, this.workerPending = /* @__PURE__ */ new Map(), this.dataPromise = null, this.editingItem = null, this.initialized = !1, this.folderMapCache = null, this.ignoredFoldersCache = null, this.initWorker(), this.wireListeners(), this.init();
  }
  async init() {
    if (!this.initialized) {
      this.initialized = !0;
      try {
        const e = await He(["bookmarkRemarks"]).catch(() => ({}));
        this.importState.remarks = e?.bookmarkRemarks || {}, await this.ensureBookmarkData();
      } catch (e) {
        console.warn("[BookmarksService] Failed to initialize bookmarks", e);
      }
    }
  }
  initWorker() {
    if (!(typeof Worker > "u"))
      try {
        this.worker = new Worker("generated/bookmarks-worker.js"), this.worker.onmessage = (e) => {
          const { id: t, type: s, result: r, error: o } = e.data || {};
          if (!t || !this.workerPending.has(t)) return;
          const { resolve: n, reject: a } = this.workerPending.get(t);
          this.workerPending.delete(t), o ? a(new Error(o)) : n(r);
        }, this.worker.onerror = () => {
          for (const e of [...this.workerPending.values()]) e.reject(new Error("Bookmarks Worker failed"));
          this.workerPending.clear(), this.worker?.terminate?.(), this.worker = null;
        }, this.importState.loaded && (this.workerReady = this.callWorker("INDEX_BOOKMARKS", { tree: this.importState.tree ? [this.importState.tree] : [] }), this.workerReady.catch(() => {
        }));
      } catch (e) {
        console.warn("[BookmarksWorker] Failed to initialize Web Worker:", e), this.worker = null;
      }
  }
  callWorker(e, t, s = 5e3, r) {
    return r?.aborted ? Promise.reject(new DOMException("Cancelled", "AbortError")) : (this.worker || this.initWorker(), this.worker ? new Promise((o, n) => {
      const a = ++this.workerSeq, c = () => {
        clearTimeout(f), r?.removeEventListener("abort", g), this.workerPending.delete(a);
      }, d = {
        resolve: (u) => {
          c(), o(u);
        },
        reject: (u) => {
          c(), n(u);
        }
      }, g = () => d.reject(new DOMException("Cancelled", "AbortError")), f = setTimeout(() => d.reject(new Error(`Worker request timeout [${e}]`)), s);
      this.workerPending.set(a, d), r?.addEventListener("abort", g, { once: !0 });
      try {
        this.worker.postMessage({ id: a, type: e, payload: t });
      } catch (u) {
        d.reject(u);
      }
    }) : Promise.reject(new Error("Bookmarks Worker not available")));
  }
  // null means unavailable/failed; [] is a successful search with no matches.
  async searchBookmarksViaWorker(e, t = 30, s) {
    if (s?.aborted) throw new DOMException("Cancelled", "AbortError");
    if (this.worker || this.initWorker(), !this.worker) return null;
    try {
      if (await this.ensureBookmarkData(), s?.aborted) throw new DOMException("Cancelled", "AbortError");
      this.workerReady && await this.workerReady;
      const r = await this.callWorker("SEARCH_BOOKMARKS", { query: e, limit: t }, 5e3, s);
      return Array.isArray(r) ? r : null;
    } catch {
      if (s?.aborted) throw new DOMException("Cancelled", "AbortError");
      return null;
    }
  }
  collectBookmarks(e, t = [], s = [], r = []) {
    let o = e.title || "";
    !o && (e.id === "1" || e.id === "2" || e.id === "3") && (o = e.id === "1" ? "书签栏" : e.id === "2" ? "其他书签" : "移动设备书签");
    const n = o ? [...t, o] : t, a = e.id && e.id !== "0" ? [...r, String(e.id)] : r;
    for (const c of e.children || [])
      c.url ? s.push({
        id: c.id,
        parentId: c.parentId,
        index: c.index,
        title: c.title || se(c.url),
        url: c.url,
        folder: n.join(" / ") || "书签",
        folderIds: a
      }) : this.collectBookmarks(c, n, s, a);
    return s;
  }
  getBookmarkFolderMap() {
    if (this.folderMapCache && this.importState.loaded)
      return this.folderMapCache;
    const e = /* @__PURE__ */ new Map();
    for (const t of this.importState.items)
      e.set(String(t.id), { folder: t.folder, folderIds: t.folderIds });
    return this.folderMapCache = e, e;
  }
  async getIgnoredFolders() {
    const t = (await He(["searchIgnoredBookmarkFolders"]).catch(() => ({})))?.searchIgnoredBookmarkFolders;
    return this.ignoredFoldersCache = Array.isArray(t) ? t : [], this.ignoredFoldersCache;
  }
  isBookmarkIgnored(e, t, s) {
    if (!t || !t.length) return !1;
    const r = /* @__PURE__ */ new Set(), o = [], n = [], a = (u) => u ? u.toLowerCase().trim().replace(/\s*[/／]\s*/g, "/").replace(/^(书签栏|收藏夹栏|bookmarks bar|favorites bar|书签|bookmarks|其他书签|other bookmarks|移动设备书签|mobile bookmarks)\//i, "").trim() : "";
    for (const u of t)
      if (typeof u == "string") {
        r.add(u);
        const S = u.toLowerCase().trim();
        o.push(S), n.push(a(S));
      } else if (u && typeof u == "object" && (u.id && r.add(String(u.id)), u.path)) {
        const S = u.path.trim().toLowerCase();
        o.push(S), n.push(a(S));
      }
    const c = String(e.id || ""), d = String(e.parentId || "");
    if (c && r.has(c) || d && r.has(d) || e.folderIds && e.folderIds.some((u) => r.has(String(u))))
      return !0;
    const g = (u) => {
      if (!u) return !1;
      const S = u.toLowerCase().trim(), R = a(S);
      if (o.some((T) => S === T || S.startsWith(T + " /") || S.startsWith(T + "/")) || n.some((T) => T && (R === T || R.startsWith(T + "/"))))
        return !0;
      for (const T of n) {
        if (!T) continue;
        const q = T.split("/").pop();
        if (q && (R === q || R.endsWith("/" + q) || R.includes("/" + q + "/")))
          return !0;
      }
      return !1;
    }, f = s || (this.folderMapCache ?? void 0);
    if (f && c && f.has(c)) {
      const u = f.get(c);
      if (u.folderIds && u.folderIds.some((S) => r.has(String(S))) || u.folder && g(u.folder))
        return !0;
    }
    return !!(e.folder && g(e.folder));
  }
  bookmarkBarRoot(e) {
    return e && ((e.children || []).find((t) => String(t.id) === "1") || (e.children || []).find((t) => /书签栏|收藏夹栏|bookmarks bar|favorites bar/i.test(t.title || "")) || e.children?.[0]) || null;
  }
  bookmarkNodeById(e, t) {
    if (!e) return null;
    if (String(e.id) === String(t)) return e;
    for (const s of e.children || []) {
      const r = this.bookmarkNodeById(s, t);
      if (r) return r;
    }
    return null;
  }
  bookmarkNodeContains(e, t) {
    return e ? (e.children || []).some(
      (s) => String(s.id) === String(t) || this.bookmarkNodeContains(s, t)
    ) : !1;
  }
  countBookmarkLinks(e) {
    return e ? (e.children || []).reduce(
      (t, s) => t + (s.url ? 1 : this.countBookmarkLinks(s)),
      0
    ) : 0;
  }
  getChildrenOfFolder(e) {
    const t = this.bookmarkNodeById(this.importState.tree, e);
    return !t || !Array.isArray(t.children) ? [] : t.children.map((s) => ({
      id: String(s.id),
      title: s.title || s.url || "未命名",
      url: s.url,
      isFolder: !s.url,
      parentId: s.parentId
    }));
  }
  async loadBookmarks() {
    await this.ensureBookmarkData();
  }
  async ensureBookmarkData() {
    this.importState.loaded || (this.dataPromise || (this.dataPromise = (async () => {
      const e = await He(["bookmarkRemarks"]).catch(() => ({}));
      this.importState.remarks = e?.bookmarkRemarks || {};
      let t = [];
      typeof chrome < "u" && chrome?.bookmarks?.getTree && (t = await new Promise((s) => chrome.bookmarks.getTree(s))), this.importState.tree = t?.[0] || null, this.importState.tree ? this.importState.items = this.collectBookmarks(this.importState.tree, [], []).sort(
        (s, r) => Ie(s.folder, r.folder) || Ie(s.title, r.title)
      ) : this.importState.items = [], this.importState.loaded = !0, this.worker && (this.workerReady = this.callWorker("INDEX_BOOKMARKS", { tree: t || [] }), this.workerReady.catch(() => {
      }));
    })().finally(() => {
      this.dataPromise = null;
    })), await this.dataPromise);
  }
  async reloadBookmarkTree() {
    let e = [];
    typeof chrome < "u" && chrome?.bookmarks?.getTree && (e = await new Promise((t) => chrome.bookmarks.getTree(t))), this.importState.tree = e?.[0] || null, this.importState.tree ? this.importState.items = this.collectBookmarks(this.importState.tree, [], []).sort(
      (t, s) => Ie(t.folder, s.folder) || Ie(t.title, s.title)
    ) : this.importState.items = [], this.importState.loaded = !0, this.folderMapCache = null, this.worker && (this.workerReady = this.callWorker("INDEX_BOOKMARKS", { tree: e || [] }), this.workerReady.catch(() => {
    })), this.renderBookmarkImports();
  }
  toggleFolderExpand(e) {
    const t = String(e || "");
    this.importState.expandedFolders.has(t) ? this.importState.expandedFolders.delete(t) : this.importState.expandedFolders.add(t), this.renderBookmarkImports();
  }
  async renderBookmarkImports(e = "") {
    const t = e.trim().toLowerCase(), s = await this.getIgnoredFolders(), r = this.getBookmarkFolderMap(), o = this.importState.items.filter(
      (n) => !this.isBookmarkIgnored(n, s, r)
    );
    if (!o.length)
      N.setBookmarks([], "书签栏为空");
    else if (t) {
      const n = o.filter(
        (a) => `${a.title} ${a.url} ${a.folder}`.toLowerCase().includes(t)
      );
      N.setBookmarks(
        n.slice(0, 80).map((a) => ({
          id: String(a.id),
          title: a.title || a.url,
          url: a.url,
          folder: a.folder,
          isFolder: !1
        })),
        n.length ? "" : "没有匹配的书签"
      );
    } else {
      const a = (this.importState.focusFolderId ? this.bookmarkNodeById(this.importState.tree, this.importState.focusFolderId) : null)?.children || this.importState.tree?.children || [], c = (d, g = 0) => {
        const f = [];
        for (const u of d) {
          if (this.isBookmarkIgnored(u, s, r)) continue;
          const S = !u.url, R = S && this.importState.expandedFolders.has(String(u.id));
          f.push({
            id: String(u.id),
            title: u.title || u.url || "未命名",
            url: u.url,
            isFolder: S,
            level: g,
            expanded: R,
            parentId: u.parentId
          }), S && R && Array.isArray(u.children) && f.push(...c(u.children, g + 1));
        }
        return f;
      };
      N.setBookmarks(c(a));
    }
  }
  async openBookmarkFolderWindow(e) {
    await this.ensureBookmarkData();
    const t = String(e || ""), s = this.bookmarkNodeById(this.importState.tree, t);
    if (!s || s.url) {
      N.showFeedback("这个书签页不存在", !0);
      return;
    }
    if (this.importState.focusFolderId === t && N.state.open) {
      this.closeBookmarkPanel();
      return;
    }
    await this.openBookmarkPanel(t);
  }
  async openBookmarkPanel(e = "", t = null) {
    this.importState.focusFolderId = String(e || ""), this.importState.expandedFolders.clear(), this.applyBookmarkPanelPosition(this.importState.focusFolderId, t);
    const s = document.getElementById("bookmark-handle");
    s?.setAttribute("aria-expanded", "true"), s && (s.title = "收起浏览器书签");
    const r = document.getElementById("bookmark-handle-icon");
    r && (r.textContent = "📂"), await this.ensureBookmarkData();
    const o = this.importState.focusFolderId ? this.bookmarkNodeById(this.importState.tree, this.importState.focusFolderId) : null;
    this.importState.focusFolderId && !o && (this.importState.focusFolderId = "");
    const n = o ? `书签 · ${o.title || "文件夹"}` : "浏览器书签";
    N.open(n), N.setPinned(this.importState.panelPinned), this.renderBookmarkImports();
  }
  closeBookmarkPanel() {
    this.importState.expandedFolders.clear();
    const e = document.getElementById("bookmark-handle");
    e?.setAttribute("aria-expanded", "false"), e && (e.title = "展开浏览器书签");
    const t = document.getElementById("bookmark-handle-icon");
    t && (t.textContent = "📁"), N.close();
  }
  toggleBookmarkPanel() {
    N.state.open ? this.closeBookmarkPanel() : this.openBookmarkPanel();
  }
  setBookmarkPanelPinned(e, t = !0) {
    this.importState.panelPinned = !!e, t && We({ [Nt]: this.importState.panelPinned }), N.setPinned(this.importState.panelPinned);
  }
  applyBookmarkPanelPosition(e = null, t = null) {
    const s = String(e ?? this.importState.focusFolderId ?? ""), r = t || (s ? document.querySelector(`.bookmark-folder-chip[data-bookmark-folder-id="${s}"]`) : null) || document.getElementById("bookmark-handle");
    if (r && r.offsetParent !== null) {
      const o = r.getBoundingClientRect(), a = Math.max(8, Math.min(window.innerWidth - 310 - 8, Math.round(o.left)));
      N.setPosition(a);
    } else
      N.setPosition(null);
  }
  openBookmarkNoteMenu(e, t, s) {
    if (!e) return;
    const r = e.isFolder === !0 || !e.url;
    this.editingItem = { ...e, isFolder: r }, U.setMode("actions");
    const o = r ? `${this.countBookmarkLinks(this.bookmarkNodeById(this.importState.tree, e.id))} 个书签 · 浏览器文件夹` : se(e.url), n = r ? "" : Ki(e.url), a = r ? "" : this.importState.remarks?.[e.url] || "";
    U.openMenu(e, t, s, {
      hostOrCount: o,
      iconUrl: n,
      note: a
    });
  }
  async saveBookmarkRename(e) {
    const t = this.editingItem;
    if (!t) return;
    const s = (e ?? "").trim();
    if (!s) {
      U.setStatus("名称不能为空");
      return;
    }
    if (s === (t.title || "").trim()) {
      U.closeMenu();
      return;
    }
    try {
      await this.bookmarkApiUpdate(t.id, { title: s }), U.closeMenu(), await this.reloadBookmarkTree(), N.showFeedback(`已将${t.isFolder ? "文件夹" : "书签"}重命名为「${s}」`);
    } catch (r) {
      U.setStatus(r.message || `重命名${t.isFolder ? "文件夹" : "书签"}失败`);
    }
  }
  async saveBookmarkNote(e) {
    const t = this.editingItem;
    if (!t || !t.url) return;
    const s = String(e ?? "").trim();
    s ? this.importState.remarks[t.url] = s : delete this.importState.remarks[t.url], await We({ bookmarkRemarks: this.importState.remarks }), U.closeMenu(), this.renderBookmarkImports();
  }
  async deleteBookmarkFromContextMenu() {
    const e = this.editingItem;
    if (e)
      try {
        await this.bookmarkApiRemove(e.id, e.isFolder), !e.isFolder && e.url && (delete this.importState.remarks[e.url], await We({ bookmarkRemarks: this.importState.remarks })), U.closeMenu(), await this.reloadBookmarkTree(), N.showFeedback(`已删除${e.isFolder ? "文件夹" : "书签"}「${e.title || se(e.url)}」`);
      } catch (t) {
        U.setStatus(t.message || `删除${e.isFolder ? "文件夹" : "书签"}失败`);
      }
  }
  bookmarkApiMove(e, t) {
    return new Promise((s, r) => {
      if (typeof chrome > "u" || !chrome.bookmarks?.move)
        return s(null);
      chrome.bookmarks.move(String(e), t, (o) => {
        const n = chrome.runtime.lastError;
        n ? r(new Error(n.message)) : s(o);
      });
    });
  }
  bookmarkApiCreate(e) {
    return new Promise((t, s) => {
      if (typeof chrome > "u" || !chrome.bookmarks?.create)
        return t(null);
      chrome.bookmarks.create(e, (r) => {
        const o = chrome.runtime.lastError;
        o ? s(new Error(o.message)) : t(r);
      });
    });
  }
  bookmarkApiUpdate(e, t) {
    return new Promise((s, r) => {
      if (typeof chrome > "u" || !chrome.bookmarks?.update)
        return s(null);
      chrome.bookmarks.update(String(e), t, (o) => {
        const n = chrome.runtime.lastError;
        n ? r(new Error(n.message)) : s(o);
      });
    });
  }
  bookmarkApiRemove(e, t = !1) {
    return new Promise((s, r) => {
      if (typeof chrome > "u" || !chrome.bookmarks?.remove)
        return s();
      chrome.bookmarks[t ? "removeTree" : "remove"](String(e), () => {
        const o = chrome.runtime.lastError;
        o ? r(new Error(o.message)) : s();
      });
    });
  }
  compactBookmarkRemark(e, t) {
    e = String(e || "").replace(/\s+/g, " ").trim();
    const s = t.title || se(t.url), r = se(t.url), o = [], n = e.match(/^Title:\s*(.+)$/im);
    n && o.push(n[1]);
    const a = e.match(/(?:Description|摘要|简介)[:：]\s*(.{8,120})/i);
    a && o.push(a[1]);
    const c = e.split(/[。.!?\n]/).map((g) => g.trim()).filter((g) => g.length >= 8 && g.length <= 120);
    o.push(...c.slice(0, 4));
    let d = o.find((g) => !/cookie|privacy|登录|验证码|javascript|enable/i.test(g)) || `${s}：${r}`;
    return d = d.replace(/^Title:\s*/i, "").replace(/\s+/g, " ").trim(), !d.includes("：") && !d.includes(":") && (d = `${s}：${d}`), d.length > 42 ? d.slice(0, 41) + "…" : d;
  }
  async callAiForBookmarkRemark(e, t) {
    const s = e.title || se(e.url), r = String(t || "").replace(/\s+/g, " ").slice(0, 1e3), o = ["http://127.0.0.1:11434/v1/chat/completions"], n = `请为书签【${s}】（网址: ${e.url}，网页内容摘要: ${r || "无"}）写一句简明扼要的中文备注。
要求：仅用一句话概括其核心用途与特色，严格控制在 25 字以内，不要任何多余废话或引号，直接输出一句话备注。`;
    for (const a of o)
      try {
        const c = await ji(a, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "deepseek-chat",
            messages: [{ role: "user", content: n }],
            temperature: 0.3,
            max_tokens: 60
          })
        }, 3500);
        if (c.ok) {
          const g = (await c.json()).choices?.[0]?.message?.content?.trim();
          if (g && g.length >= 2 && g.length <= 45)
            return g.replace(/^["'“”‘’]|["'“”‘’]$/g, "").trim();
        }
      } catch {
      }
    return this.compactBookmarkRemark(t, e);
  }
  async analyzeBookmarkRemark(e) {
    try {
      const t = await ni(String(e?.url || ""), { maxChars: 2500, timeoutMs: 1e4 });
      return await this.callAiForBookmarkRemark(e, t);
    } catch {
      return await this.callAiForBookmarkRemark(e, "");
    }
  }
  wireListeners() {
    N.onAction((e, t) => {
      e === "toggle-pin" ? this.setBookmarkPanelPinned(t) : e === "close" ? this.closeBookmarkPanel() : e === "open-bookmark" && t ? t.isFolder ? this.toggleFolderExpand(t.id) : t.url && (typeof chrome < "u" && chrome.tabs?.create ? chrome.tabs.create({ url: t.url, active: !0 }) : window.open(t.url, "_blank")) : e === "context-menu" && t?.item && this.openBookmarkNoteMenu(t.item, t.clientX, t.clientY);
    }), U.onAction(async (e, t) => {
      if (e === "open-bookmark") {
        const s = t || this.editingItem;
        if (!s) return;
        s.isFolder ? this.openBookmarkPanel(s.id) : s.url && (typeof chrome < "u" && chrome.tabs?.create ? chrome.tabs.create({ url: s.url, active: !0 }) : window.open(s.url, "_blank")), U.closeMenu();
      } else e === "save-rename" ? await this.saveBookmarkRename(t?.newTitle) : e === "save-note" ? await this.saveBookmarkNote(t?.note) : e === "delete-bookmark" && await this.deleteBookmarkFromContextMenu();
    });
  }
}
const re = new Pt(), zi = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  BOOKMARK_PANEL_PINNED_KEY: Nt,
  BookmarksService: Pt,
  bookmarksService: re
}, Symbol.toStringTag, { value: "Module" })), L = {
  searchProviders: Ge(/* @__PURE__ */ new Map()),
  menuProviders: Ge(/* @__PURE__ */ new Map())
};
function Gi(i, e, t) {
  return new Promise((s) => {
    const r = new AbortController();
    let o = !1, n;
    const a = (d = []) => {
      o || (o = !0, clearTimeout(n), t?.removeEventListener("abort", c), s(d), r.abort());
    }, c = () => a();
    if (t?.aborted) {
      a();
      return;
    }
    t?.addEventListener("abort", c, { once: !0 }), n = setTimeout(c, 1500), Promise.resolve().then(() => o ? [] : i.provideSuggestions(e, r.signal)).then((d) => {
      if (o) return;
      const g = [];
      for (const f of Array.isArray(d) ? d.slice(0, 10) : [])
        if (!(!f || typeof f.title != "string" || typeof f.url != "string"))
          try {
            const u = new URL(f.url);
            if (!["http:", "https:"].includes(u.protocol) || u.username || u.password) continue;
            g.push({
              id: JSON.stringify(["plugin", i.id, g.length]),
              title: f.title.slice(0, 200),
              url: u.href,
              meta: typeof f.meta == "string" ? f.meta.slice(0, 300) : i.name,
              badge: { text: i.name }
            });
          } catch {
          }
      a(g);
    }).catch(() => a());
  });
}
const Qi = {
  // --- A. 搜索挂载槽 (Search Slot) ---
  registerSearchProvider(i) {
    if (!i.id.trim() || typeof i.provideSuggestions != "function") throw new Error("搜索提供者 ID 和函数不能为空");
    const e = { ...i };
    return L.searchProviders.set(i.id, e), () => {
      L.searchProviders.get(i.id) === e && L.searchProviders.delete(i.id);
    };
  },
  unregisterSearchProvider(i) {
    L.searchProviders.delete(i);
  },
  /** 聚合调用所有插件注册的搜索建议提供者 */
  async querySearchProviders(i, e) {
    const t = i.trim();
    if (!t) return [];
    const s = [...L.searchProviders.values()].sort((o, n) => (o.priority ?? 100) - (n.priority ?? 100)), r = await Promise.all(s.map(
      (o) => Gi(o, t, e)
    ));
    return e?.aborted ? [] : r.flatMap(
      (o, n) => L.searchProviders.get(s[n].id) === s[n] ? o : []
    ).slice(0, 40);
  },
  // --- B. 右键菜单挂载槽 (Context Menu Slot) ---
  registerMenuProvider(i) {
    if (!i.id.trim()) throw new Error("菜单提供者 ID 不能为空");
    const e = /* @__PURE__ */ new Set();
    for (const s of i.actions) {
      if (!s.id.trim() || e.has(s.id) || typeof s.execute != "function") throw new Error("菜单动作 ID 不能为空或重复，且须提供执行函数");
      e.add(s.id);
    }
    const t = { ...i, actions: i.actions.map((s) => ({ ...s })) };
    return L.menuProviders.set(i.id, t), () => {
      L.menuProviders.get(i.id) === t && L.menuProviders.delete(i.id);
    };
  },
  unregisterMenuProvider(i) {
    L.menuProviders.delete(i);
  },
  /** 获取适用于指定目标的插件右键菜单动作 */
  getMenuActionsForTarget(i) {
    const e = [];
    for (const t of L.menuProviders.values())
      for (const s of t.actions) {
        const r = s.targetKind || "all";
        if (r === "all" || r === i.kind) {
          const o = () => L.menuProviders.get(t.id) === t;
          e.push({
            ...s,
            id: JSON.stringify([t.id, s.id]),
            disabled: (n) => {
              if (!o()) return !0;
              try {
                return !!s.disabled?.({ ...n, source: i.source });
              } catch {
                return !0;
              }
            },
            execute: (n) => {
              const a = { ...n, source: i.source };
              if (!(!o() || s.disabled?.(a)))
                return s.execute(a);
            }
          });
        }
      }
    return e;
  }
};
function Ee(i) {
  try {
    const e = new URL(i.trim());
    return !["http:", "https:", "ftp:", "file:", "chrome:", "edge:", "about:"].includes(e.protocol) || e.username || e.password ? "" : e.href;
  } catch {
    return "";
  }
}
function Yi(i, e, t) {
  const s = ei(i, e, t);
  if (typeof s == "number" && s > 0) return s;
  const r = (u) => u.normalize("NFKC").toLowerCase().trim(), o = r(i), n = r(e), a = r(t);
  if (!o) return 0;
  const c = n === o ? 100 : n.startsWith(o) ? 85 : n.includes(o) ? 70 : 0;
  let d = "";
  try {
    d = new URL(t).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
  }
  const g = d === o ? 95 : d.startsWith(o) ? 80 : a.includes(o) ? 60 : 0;
  if (c || g) return Math.max(c, g);
  const f = o.split(/\s+/).filter(Boolean);
  return f.length > 1 && f.every((u) => n.includes(u)) ? 55 : f.length > 1 && f.every((u) => (n + " " + a).includes(u)) ? 45 : 0;
}
function Ji(i, e, t = 40) {
  const s = /* @__PURE__ */ new Map();
  for (const r of e) {
    const { item: o } = r, n = o.url ? Ee(o.url) : r.source === "plugin" ? "plugin:" + o.id : "";
    if (!n) continue;
    const a = Yi(i, o.title || "", o.url || "") || (r.fuzzyMatch ? 15 : 0);
    if (!a) continue;
    const c = s.get(n);
    c ? (c.sources.add(r.source), c.visitedAt = Math.max(c.visitedAt, r.visitedAt || 0), c.score = Math.max(c.score, a), c.candidate.source === "history" && r.source !== "history" && (c.candidate = r), r.item.bookmarkId && !c.bookmarkId && (c.bookmarkId = r.item.bookmarkId)) : s.set(n, { candidate: r, score: a, visitedAt: r.visitedAt || 0, sources: /* @__PURE__ */ new Set([r.source]), order: s.size, bookmarkId: o.bookmarkId });
  }
  return [...s.values()].sort((r, o) => o.score - r.score || o.visitedAt - r.visitedAt || r.order - o.order).slice(0, t).map(({ candidate: r, sources: o, bookmarkId: n }) => {
    const a = [o.has("bookmark") ? "书签" : "", o.has("history") ? "历史" : ""].filter(Boolean);
    return {
      ...r.item,
      badge: a.length ? { ...r.item.badge, text: a.join(" · ") } : r.item.badge,
      sources: Array.from(o),
      bookmarkId: n ?? r.item.bookmarkId
    };
  });
}
function zs(i) {
  const e = Math.max(0, Math.floor(i || 0)), t = Math.floor(e / 60), s = e % 60;
  return `${t}:${String(s).padStart(2, "0")}`;
}
function Ke(i) {
  const e = Number(i || 0);
  return !Number.isFinite(e) || e <= 0 ? "0" : e >= 1e8 ? `${(e / 1e8).toFixed(1).replace(/\.0$/, "")}亿` : e >= 1e4 ? `${(e / 1e4).toFixed(1).replace(/\.0$/, "")}万` : String(e);
}
function Gs(i) {
  const e = Math.max(0, Math.floor(i || 0)), t = Math.floor(e / 60), s = e % 60, r = (o) => String(o).padStart(2, "0");
  if (t >= 60) {
    const o = Math.floor(t / 60), n = t % 60;
    return `${r(o)}:${r(n)}:${r(s)}`;
  }
  return `${r(t)}:${r(s)}`;
}
function Qs(i) {
  if (!i) return 0;
  const e = String(i).split(":").map(Number);
  return e.length === 2 ? (e[0] || 0) * 60 + (e[1] || 0) : e.length === 3 ? (e[0] || 0) * 3600 + (e[1] || 0) * 60 + (e[2] || 0) : Number(i) || 0;
}
function Ys(i) {
  const e = String(i || "").split(/\r?\r\n/).map((o) => o.replace(/\s+/g, " ").trim()).filter(Boolean), t = e.filter((o, n) => n === 0 || o !== e[n - 1]).map((o) => /[。！？!?；;：:，,、…”’）》】）]$/.test(o) ? o : /^(为什么|为何|怎么|如何|什么|是否|谁|哪[个里])/.test(o) || /(吗|么|呢|为何|为什么|怎么|如何|多少|什么|哪[个里]|是否)$/.test(o) ? `${o}？` : `${o}。`), s = [];
  let r = "";
  return t.forEach((o) => {
    r += o, r.length >= 450 && (s.push(r), r = "");
  }), r && s.push(r), s;
}
const et = W({
  bilibili: null,
  github: null,
  netease: null
});
let Xi = 0;
function Zi(i, e) {
  const t = e.trim();
  t && (et[i] = { id: ++Xi, keyword: t });
}
function Js(i) {
  const e = et[i];
  return et[i] = null, e;
}
const $t = "tab-project:quick-workspace-search", tt = "tab-project:quick-workspace-search:v1";
function it(i) {
  if (!i || !["bilibili", "github", "netease"].includes(i.target) || typeof i.keyword != "string") return null;
  const e = i.keyword.trim();
  if (!e || e.length > 1024) return null;
  const t = { target: i.target, keyword: e };
  return i.target === "github" && ["exact", "fuzzy", "topic", "smart"].includes(i.githubRule) && (t.githubRule = i.githubRule), t;
}
function St() {
  return typeof location < "u" && location.pathname.endsWith("/newtab-search.html");
}
async function es(i) {
  const e = it(i);
  if (!e) throw new Error("搜索内容无效或过长。");
  const t = chrome.runtime.getURL("newtab.html");
  let s = [];
  try {
    s = await chrome.tabs.query({});
  } catch {
  }
  const r = s.filter((o) => Number.isInteger(o.id) && typeof o.url == "string" && o.url.split(/[?#]/, 1)[0] === t).sort((o, n) => (n.lastAccessed || 0) - (o.lastAccessed || 0));
  for (const o of r) {
    const n = Date.now() + 1500;
    let a;
    try {
      a = await Promise.race([
        chrome.runtime.sendMessage({ type: $t, targetTabId: o.id, expires: n, request: e }),
        new Promise((c) => setTimeout(() => c(null), 1500))
      ]);
    } catch {
    }
    if (a?.ok === !0) {
      try {
        o.windowId != null && await chrome.windows.update(o.windowId, { focused: !0 }), await chrome.tabs.update(o.id, { active: !0 });
      } catch {
        throw new Error("搜索已发送到主标签页，但未能切换过去；请手动打开主标签页查看。");
      }
      return;
    }
  }
  try {
    sessionStorage.setItem(tt, JSON.stringify({ request: e, expires: Date.now() + 6e4 }));
  } catch {
    throw new Error("无法保存搜索请求，请先打开主标签页重试。");
  }
  location.assign(t);
}
function Xs(i) {
  let e = !0;
  const t = (s, r, o) => {
    if (s?.type !== $t || r?.id !== chrome.runtime.id || typeof r?.url != "string" || r.url.split(/[?#]/, 1)[0] !== chrome.runtime.getURL("newtab-search.html")) return;
    const n = it(s.request);
    if (!(!n || !Number.isInteger(s.targetTabId) || typeof s.expires != "number" || s.expires <= Date.now() || s.expires > Date.now() + 5e3))
      return chrome.tabs.getCurrent().then((a) => {
        !e || a?.id !== s.targetTabId || Date.now() >= s.expires || (i(n), o({ ok: !0 }));
      }).catch(() => {
      }), !0;
  };
  chrome.runtime.onMessage.addListener(t);
  try {
    const s = sessionStorage.getItem(tt);
    if (s) {
      sessionStorage.removeItem(tt);
      const r = JSON.parse(s), o = it(r?.request);
      o && typeof r.expires == "number" && r.expires > Date.now() && r.expires <= Date.now() + 6e4 && i(o);
    }
  } catch {
  }
  return () => {
    e = !1, chrome.runtime.onMessage.removeListener(t);
  };
}
function vt(i) {
  const e = i.trim();
  if (!e) return !1;
  if (typeof chrome < "u" && typeof chrome.search?.query == "function")
    try {
      const t = chrome.search.query({ text: e, disposition: "NEW_TAB" });
      return t && typeof t.catch == "function" && t.catch((s) => {
        console.warn("[BrowserSearch] chrome.search.query failed:", s);
      }), !0;
    } catch (t) {
      console.warn("[BrowserSearch] chrome.search.query error:", t);
    }
  return !1;
}
const It = "logicweaverLauncherSearchMode", Ct = ["web", "bilibili", "github", "netease", "qcc"], Et = [
  {
    id: "slash_bm",
    title: "/bm [关键词]",
    meta: "限定范围：仅在浏览器书签中快速查找",
    type: "slash-command",
    rawCommand: "/bm ",
    badge: { className: "badge-bookmark", text: "书签限定", icon: "🔖" }
  }
], je = "logicweaver_search_click_history";
class ce {
  constructor() {
    this.currentMode = "web", this.suggestionEpoch = 0, this.suggestTimer = 0, this.abortController = null, this.biliRecCache = [], this.clickHistory = [], this.initHistory(), this.initMode(), this.bindController();
  }
  get webScope() {
    const e = l.query.trim();
    return /^\/bm[\s:]/i.test(e) ? "bookmarks" : "all";
  }
  static getInstance() {
    return ce.instance || (ce.instance = new ce()), ce.instance;
  }
  isSearchQueryUrl(e, t) {
    if (!e) return !1;
    try {
      const s = new URL(e), r = s.hostname.toLowerCase(), o = s.pathname.toLowerCase();
      if (r.includes("qcc.com") && o.includes("/search") || r.includes("bing.com") && o.includes("/search") || r.includes("google.com") && o.includes("/search") || r.includes("baidu.com") && (o.includes("/s") || o.includes("/search")) || r.includes("tianyancha.com") && o.includes("/search") || r.includes("aiqicha.baidu.com") && o.includes("/s"))
        return !0;
    } catch {
    }
    return !!(t && (/^在\s*(企查查|天眼查|爱企查|Bing|百度|Google)\s*搜索/i.test(t) || /^Bing\s*搜索/i.test(t)));
  }
  initHistory() {
    if (typeof localStorage < "u")
      try {
        const e = localStorage.getItem(je);
        if (e) {
          const t = JSON.parse(e);
          Array.isArray(t) && (this.clickHistory = t.filter((s) => s && typeof s.url == "string" && typeof s.title == "string" && Ee(s.url) && Number.isFinite(s.visitedAt) && !this.isSearchQueryUrl(s.url, s.title)).sort((s, r) => r.visitedAt - s.visitedAt).slice(0, 30), this.clickHistory.length !== t.length && localStorage.setItem(je, JSON.stringify(this.clickHistory)));
        }
      } catch {
      }
  }
  recordSearchClick(e) {
    if (!e.url || !Ee(e.url)) return;
    const t = e.url.trim();
    if (this.isSearchQueryUrl(t, e.title))
      return;
    this.clickHistory = this.clickHistory.filter((o) => o.url !== t);
    let s = "web";
    const r = e.badge?.text || "";
    if (r.includes("书签") ? s = "bookmark" : r.includes("提炼") && (s = "history"), this.clickHistory.unshift({
      url: t,
      title: e.title || t,
      iconSrc: e.iconSrc,
      sourceType: s,
      visitedAt: Date.now()
    }), this.clickHistory.length > 30 && (this.clickHistory = this.clickHistory.slice(0, 30)), typeof localStorage < "u")
      try {
        localStorage.setItem(je, JSON.stringify(this.clickHistory));
      } catch {
      }
  }
  initMode() {
    if (typeof localStorage < "u") {
      const e = localStorage.getItem(It);
      e && Ct.includes(e) && (this.currentMode = e);
    }
    h.setMode(this.currentMode);
  }
  bindController() {
    h.setCycleModeAction(() => this.cycleMode()), h.setQueryAction((e) => this.scheduleSuggestions(e)), h.setClearAction(() => this.clearSuggestions()), h.setSubmitAction((e) => this.submit(e)), h.setFocusAction(() => this.handleFocus()), h.setSuggestionClickAction((e) => this.handleSuggestionClick(e));
  }
  getMode() {
    return this.currentMode;
  }
  setMode(e) {
    !_.value.find((s) => s.id === e && s.enabled) && !Ct.includes(e) && (e = mt.value[0]?.id || "web"), this.currentMode = e, typeof localStorage < "u" && localStorage.setItem(It, e), h.setMode(e), l.query.trim() ? this.scheduleSuggestions(l.query) : this.clearSuggestions();
  }
  cycleMode() {
    const e = mt.value;
    if (!e || e.length === 0) return;
    const t = e.findIndex((r) => r.id === this.currentMode), s = e[(t + 1) % e.length] || e[0];
    this.setMode(s.id);
  }
  scheduleSuggestions(e) {
    clearTimeout(this.suggestTimer), this.abortController?.abort(), ++this.suggestionEpoch;
    const t = e.trim();
    if (!t) {
      this.clearSuggestions(), this.currentMode === "web" && this.loadWebRecentRecommendations();
      return;
    }
    h.setSuggestions([]), this.suggestTimer = window.setTimeout(() => {
      this.fetchSuggestions(t);
    }, 180);
  }
  handleFocus() {
    if (l.query.trim()) {
      this.currentMode === "web" && this.scheduleSuggestions(l.query);
      return;
    }
    l.query.trim() || (this.currentMode === "web" ? this.loadWebRecentRecommendations(!0) : this.currentMode === "bilibili" ? this.loadBilibiliRecommendations(!0) : this.currentMode === "github" ? this.loadGithubRecentRecommendations(!0) : this.currentMode === "netease" ? this.loadNeteaseRecentRecommendations(!0) : this.currentMode === "qcc" && this.loadQccRecommendations(!0));
  }
  clearSuggestions() {
    clearTimeout(this.suggestTimer), ++this.suggestionEpoch, this.abortController?.abort(), h.setSuggestions([]);
  }
  async loadWebRecentRecommendations(e = !1) {
    if (this.currentMode !== "web" || l.query.trim()) return;
    this.initHistory();
    const t = /* @__PURE__ */ new Set(), s = this.clickHistory.flatMap((r) => {
      const o = Ee(r.url);
      return !o || t.has(o) ? [] : (t.add(o), [{
        id: `hist_${encodeURIComponent(o)}`,
        title: r.title,
        meta: r.url,
        url: r.url,
        iconSrc: typeof r.iconSrc == "string" ? r.iconSrc : void 0,
        badge: {
          className: r.sourceType === "bookmark" ? "badge-bookmark" : "badge-bing",
          text: r.sourceType === "bookmark" ? "历史书签" : "历史访问",
          icon: "🕒"
        }
      }]);
    }).slice(0, 10);
    h.setSuggestions(s);
  }
  async loadNeteaseRecentRecommendations(e = !1) {
    const t = this.suggestionEpoch;
    let s = Ye.getRecentSongs();
    if (!s.length)
      try {
        s = await Ye.fetchAccountRecentSongs(10);
      } catch {
      }
    if (t !== this.suggestionEpoch || this.currentMode !== "netease" || l.query.trim()) return;
    if (!s.length) {
      this.clearSuggestions();
      return;
    }
    const r = s.slice(0, 10).map((o) => {
      const n = (o.artists || o.ar || []).map((a) => a.name).join(" / ") || "网易云音乐";
      return {
        id: `recent_${o.id}`,
        title: o.name,
        meta: n,
        iconSrc: o.al?.picUrl || o.album?.picUrl || "assets/netease.svg",
        url: `https://music.163.com/#/song?id=${o.id}`,
        type: "netease-play",
        rawSong: o,
        badge: { className: "badge-netease", text: "最近听过", icon: "🎵" }
      };
    });
    t === this.suggestionEpoch && !l.query.trim() && this.currentMode === "netease" && (h.setSuggestions(r), h.setSuggestionsVisible(!0));
  }
  async fetchSuggestions(e) {
    clearTimeout(this.suggestTimer), ++this.suggestionEpoch, this.abortController?.abort(), this.abortController = new AbortController();
    const t = this.abortController.signal;
    try {
      const s = e.trim();
      if (s.startsWith("/") && !s.includes(" ")) {
        const r = s.toLowerCase(), o = Et.filter((n) => n.rawCommand?.toLowerCase().startsWith(r) || n.title.toLowerCase().startsWith(r));
        h.setSuggestions(o.length > 0 ? o : Et), h.setSuggestionsVisible(!0);
        return;
      }
      if (s.startsWith("/bm ") || s.startsWith("/bm:")) {
        const r = s.replace(/^\/bm[\s:]*/i, "");
        await this.fetchWebSuggestions(r, t, "bookmarks");
      } else this.currentMode === "bilibili" ? await this.fetchBilibiliSuggestions(e, t) : this.currentMode === "github" ? await this.fetchGithubSuggestions(e, t) : this.currentMode === "netease" ? await this.fetchNeteaseSuggestions(e, t) : this.currentMode === "qcc" ? await this.fetchQccSuggestions(e) : this.currentMode === "web" ? await this.fetchWebSuggestions(e, t) : await this.fetchCustomSlotSuggestions(e, t);
    } catch (s) {
      s.name !== "AbortError" && console.warn("[SearchService] Fetch suggestions error:", s);
    }
  }
  async fetchBilibiliSuggestions(e, t) {
    const s = `https://api.bilibili.com/x/web-interface/search/type?search_type=video&keyword=${encodeURIComponent(e)}&page=1&page_size=10`, o = await (await fetch(s, { signal: t })).json();
    if (t.aborted) return;
    const a = (Array.isArray(o?.data?.result) ? o.data.result : []).slice(0, 8).map((c) => {
      const d = c.bvid || (c.param && String(c.param).startsWith("BV") ? c.param : ""), g = (c.title || "").replace(/<[^>]+>/g, ""), f = String(c.pic || "").replace(/^http:/, "https:"), u = f.startsWith("//") ? `https:${f}` : f;
      return {
        id: d,
        title: g,
        meta: `${c.author || ""} · ${c.play ? c.play + "播放" : ""}`,
        iconSrc: u,
        url: `https://www.bilibili.com/video/${d}`,
        badge: { className: "badge-bilibili", text: "B站", icon: "📺" }
      };
    });
    a.unshift({
      id: `search-${e}`,
      title: `在 B站 搜索 “${e}”`,
      meta: "按 Enter 或点击在插件内搜索视频",
      iconSrc: "assets/bilibili.svg",
      type: "bilibili-search-trigger",
      rawQuery: e
    }), h.setSuggestions(a);
  }
  async loadBilibiliRecommendations(e = !1) {
    const t = this.suggestionEpoch;
    if (this.biliRecCache.length) {
      t === this.suggestionEpoch && !l.query.trim() && this.currentMode === "bilibili" && (h.setSuggestions(this.biliRecCache), h.setSuggestionsVisible(!0));
      return;
    }
    try {
      const r = await (await fetch("https://api.bilibili.com/x/web-interface/index/top/rcmd?fresh_type=3&feed_version=V8&fresh_idx_1h=1&fetch_row=1&fresh_idx=1&brush=1")).json();
      if (r?.code === 0 && Array.isArray(r?.data?.item)) {
        const o = r.data.item.slice(0, 6).map((n) => {
          const a = n.bvid || "", c = String(n.pic || "").replace(/^http:/, "https:"), d = c.startsWith("//") ? `https:${c}` : c, g = n.owner?.name || "";
          return {
            id: a,
            title: n.title || "",
            meta: `${g} · 推荐视频`,
            iconSrc: d,
            url: `https://www.bilibili.com/video/${a}`,
            badge: { className: "badge-bilibili", text: "B站", icon: "📺" }
          };
        });
        this.biliRecCache = o, t === this.suggestionEpoch && !l.query.trim() && this.currentMode === "bilibili" && (h.setSuggestions(o), h.setSuggestionsVisible(!0));
      }
    } catch {
    }
  }
  async getLocalGithubRepos() {
    if (typeof chrome < "u" && chrome.storage?.local)
      try {
        const t = (await chrome.storage.local.get(["ghStarredCache"]))?.ghStarredCache;
        if (t?.pages && typeof t.pages == "object") {
          const s = [];
          return Object.values(t.pages).forEach((r) => {
            Array.isArray(r) && s.push(...r);
          }), s;
        }
      } catch {
      }
    return [];
  }
  async loadGithubRecentRecommendations(e = !1) {
    const t = this.suggestionEpoch, s = await this.getLocalGithubRepos();
    if (t !== this.suggestionEpoch || this.currentMode !== "github" || l.query.trim()) return;
    if (!s.length) {
      this.clearSuggestions();
      return;
    }
    const r = s.slice(0, 8).map((o) => ({
      id: `gh-rec-${o.id || o.name}`,
      title: o.full_name || o.name,
      meta: `${o.description || "已星标仓库"} · ⭐ ${Ke(o.stargazers_count || 0)}${o.language ? " · " + o.language : ""}`,
      iconSrc: o.owner?.avatar_url || "assets/nav-github.svg",
      url: o.html_url || `https://github.com/${o.full_name || o.name}`,
      badge: { className: "badge-github", text: "星标项目", icon: "★" }
    }));
    h.setSuggestions(r), h.setSuggestionsVisible(!0);
  }
  async fetchGithubSuggestions(e, t) {
    const s = await this.getLocalGithubRepos();
    if (t.aborted) return;
    const r = e.trim().toLowerCase(), n = s.filter((u) => (u.name || u.full_name || "").toLowerCase().includes(r) || (u.description || "").toLowerCase().includes(r)).slice(0, 6).map((u) => ({
      id: String(u.id || u.name),
      title: u.full_name || u.name,
      meta: `${u.description || "已星标仓库"} · ⭐ ${Ke(u.stargazers_count || 0)}`,
      iconSrc: u.owner?.avatar_url || "assets/nav-github.svg",
      url: u.html_url || `https://github.com/${u.full_name || u.name}`,
      badge: { className: "badge-github", text: "已星标", icon: "★" }
    })), a = Ce(), c = { exact: "精确", fuzzy: "模糊", topic: "标签", smart: "智能" }, d = { exact: "🎯", fuzzy: "🌊", topic: "🏷️", smart: "✨" }, g = c[a] || "精确", f = d[a] || "🎯";
    n.unshift({
      id: `gh-search-${e}`,
      title: `在 GitHub 搜索 “${e}”`,
      meta: "按 Enter 或点击在插件内搜索仓库",
      iconSrc: "assets/nav-github.svg",
      type: "github-search-trigger",
      rawQuery: e,
      badge: { className: "badge-github", text: g, icon: f }
    }), t.aborted || h.setSuggestions(n);
  }
  async searchGithubOnline(e) {
    const t = e.trim();
    if (!t) return;
    this.abortController?.abort();
    const s = new AbortController();
    this.abortController = s;
    const r = ++this.suggestionEpoch, o = this.currentMode, n = () => !s.signal.aborted && this.abortController === s && r === this.suggestionEpoch && o === this.currentMode && l.query.trim() === t, a = Ce(), c = { exact: "精确", fuzzy: "模糊", topic: "标签", smart: "智能" }, d = { exact: "🎯", fuzzy: "🌊", topic: "🏷️", smart: "✨" }, g = c[a] || "精确", f = d[a] || "🎯";
    h.setSuggestions([
      {
        id: "gh-search-loading",
        title: `正在以「${g}」模式搜索 GitHub 仓库…`,
        meta: `关键词：“${t}”，请稍候…`,
        iconSrc: "assets/nav-github.svg",
        badge: { className: "badge-github", text: "搜索中", icon: "⏳" }
      }
    ]), h.setSuggestionsVisible(!0);
    let u = t;
    if (a === "exact")
      u = `"${t}" in:name,description`;
    else if (a === "topic")
      u = `topic:${t.replace(/\s+/g, "-")}`;
    else if (a === "smart") {
      const S = si[t.toLowerCase()] || [];
      S.length > 0 && (u = `${t} ${S.slice(0, 3).join(" OR ")}`);
    }
    try {
      const S = await ti(s.signal);
      if (!n()) return;
      const { data: R } = await ii(`/search/repositories?q=${encodeURIComponent(u)}&sort=stars&order=desc&per_page=10`, { headers: S, signal: s.signal, maxBytes: 1024 * 1024 });
      if (!n()) return;
      if (!Array.isArray(R?.items)) throw new ht("format", "GitHub 搜索响应格式异常，没有当作空结果。");
      const T = R.items;
      if (!T.length) {
        h.setSuggestions([
          {
            id: `gh-empty-${t}`,
            title: `未找到与 “${t}” 相关的 GitHub 仓库`,
            meta: "可点击切换右侧规则（精确/模糊/标签/智能）或按 Enter 网页直达",
            iconSrc: "assets/nav-github.svg",
            url: `https://github.com/search?q=${encodeURIComponent(t)}`,
            badge: { className: "badge-github", text: "无结果", icon: "∅" }
          }
        ]);
        return;
      }
      const q = T.map((v) => ({
        id: `gh-online-${v.id}`,
        title: v.full_name || v.name,
        meta: `${v.description || "暂无描述"} · ⭐ ${Ke(v.stargazers_count || 0)}${v.language ? " · " + v.language : ""}`,
        iconSrc: v.owner?.avatar_url || "assets/nav-github.svg",
        url: v.html_url || `https://github.com/${v.full_name || v.name}`,
        badge: { className: "badge-github", text: g, icon: f }
      }));
      q.unshift({
        id: `gh-header-${t}`,
        title: `GitHub「${g}」搜索结果 (${T.length} 个)`,
        meta: "点击仓库条目直接访问 · 回车可在 GitHub 网页完整查看",
        iconSrc: "assets/nav-github.svg",
        url: `https://github.com/search?q=${encodeURIComponent(t)}`,
        badge: { className: "badge-github", text: "回车直达", icon: "↵" }
      }), h.setSuggestions(q), h.setSuggestionsVisible(!0);
    } catch (S) {
      if (!n()) return;
      h.setSuggestions([
        {
          id: `gh-error-${t}`,
          title: `GitHub 检索失败：${S instanceof ht ? S.message : "响应处理异常"}`,
          meta: "请按具体错误检查账号、权限或网络；按 Enter 可直接跳转网页版搜索",
          iconSrc: "assets/nav-github.svg",
          url: `https://github.com/search?q=${encodeURIComponent(t)}`,
          badge: { className: "badge-github", text: "网页重试", icon: "⚠" }
        }
      ]), h.setSuggestionsVisible(!0);
    }
  }
  async fetchNeteaseSuggestions(e, t) {
    try {
      const s = `https://music.163.com/api/search/get/web?csrf_token=&hlpretag=&hlposttag=&s=${encodeURIComponent(e)}&type=1&offset=0&total=true&limit=8`, o = await (await fetch(s, { signal: t })).json();
      if (t.aborted) return;
      const a = (o.result?.songs || []).map((c) => ({
        id: `ne_${c.id}`,
        title: c.name,
        meta: (c.artists || []).map((d) => d.name).join(" / ") || "网易云音乐",
        iconSrc: "assets/netease.svg",
        type: "netease-search-trigger",
        rawQuery: c.name,
        badge: { className: "badge-netease", text: "网易云", icon: "🎵" }
      }));
      a.unshift({
        id: `ne-search-${e}`,
        title: `在 网易云音乐 搜索 “${e}”`,
        meta: "按 Enter 或点击在网易云插件内搜索",
        iconSrc: "assets/netease.svg",
        type: "netease-search-trigger",
        rawQuery: e
      }), h.setSuggestions(a);
    } catch {
    }
  }
  async fetchWebSuggestions(e, t, s = "all") {
    if (!e.trim() || t.aborted) return;
    const r = [], o = (c) => {
      try {
        return chrome.runtime.getURL(`_favicon/?pageUrl=${encodeURIComponent(c)}&size=32`);
      } catch {
        return;
      }
    }, n = () => {
      if (t.aborted) return;
      const c = Ji(e, r);
      s === "all" && c.push({
        id: `browser-search-${e}`,
        title: `网页搜索 “${e}”`,
        meta: "按 Enter 使用浏览器默认搜索引擎检索",
        type: "browser-search",
        rawQuery: e,
        badge: { className: "badge-bing", text: "网页搜索", icon: "⌕" }
      }), h.setSuggestions(c);
    };
    if (s === "all") {
      this.initHistory();
      for (const c of this.clickHistory) r.push({
        source: "history",
        visitedAt: c.visitedAt,
        item: {
          id: `hist_${encodeURIComponent(c.url)}`,
          title: c.title,
          meta: c.url,
          url: c.url,
          iconSrc: typeof c.iconSrc == "string" ? c.iconSrc : o(c.url),
          badge: { className: "badge-bing", text: "历史", icon: "🕒" }
        }
      });
    }
    if (n(), (s === "all" || s === "bookmarks") && typeof chrome < "u" && chrome.bookmarks?.search)
      try {
        let c = await re.searchBookmarksViaWorker(e, 100, t);
        if (t.aborted || (c === null && (c = await chrome.bookmarks.search(e)), t.aborted)) return;
        const d = await re.getIgnoredFolders();
        if (await re.ensureBookmarkData(), t.aborted) return;
        const g = re.getBookmarkFolderMap();
        for (const f of c || [])
          !f.url || re.isBookmarkIgnored(f, d, g) || r.push({ source: "bookmark", fuzzyMatch: !0, item: {
            id: `bm_${f.id}`,
            title: f.title || f.url,
            meta: f.url,
            url: f.url,
            bookmarkId: String(f.id),
            iconSrc: o(f.url),
            badge: { className: "badge-bookmark", text: "书签", icon: "🔖" }
          } });
      } catch {
      }
    if (t.aborted || (n(), s !== "all")) return;
    const a = await Qi.querySearchProviders(e, t);
    if (!t.aborted) {
      for (const c of a) r.push({ item: c, source: "plugin", fuzzyMatch: !0 });
      a.length && n();
    }
  }
  async loadQccRecommendations(e = !1) {
    const t = [
      {
        id: "qcc-hot-1",
        title: "查知名科技企业（腾讯、阿里、字节…）",
        meta: "输入企业名称按回车直接进入企查查",
        iconSrc: "",
        url: "https://www.qcc.com/",
        badge: { className: "badge-qcc", text: "企查查", icon: "🏢" }
      },
      {
        id: "qcc-hot-2",
        title: "查法定代表人 / 股东高管",
        meta: "直接输入人名 + 公司名组合查询",
        iconSrc: "",
        url: "https://www.qcc.com/",
        badge: { className: "badge-qcc", text: "查老板", icon: "👤" }
      },
      {
        id: "qcc-hot-3",
        title: "查企业统一社会信用代码 / 税号",
        meta: "输入 18 位信用代码精准验真",
        iconSrc: "",
        url: "https://www.qcc.com/",
        badge: { className: "badge-qcc", text: "查税号", icon: "📄" }
      }
    ];
    (e || !l.query.trim() && this.currentMode === "qcc") && (h.setSuggestions(t), h.setSuggestionsVisible(!0));
  }
  async fetchQccSuggestions(e) {
    const t = e.trim();
    if (!t) {
      h.setSuggestions([]);
      return;
    }
    const s = [
      {
        id: `qcc-${t}`,
        title: `在 企查查 搜索 “${t}”`,
        meta: "按 Enter 或点击直达企查查企业结果",
        url: `https://www.qcc.com/web/search?key=${encodeURIComponent(t)}`,
        badge: { className: "badge-qcc", text: "企查查", icon: "🏢" }
      },
      {
        id: `tyc-${t}`,
        title: `在 天眼查 搜索 “${t}”`,
        meta: "天眼查企业商业征信与工商档案",
        url: `https://www.tianyancha.com/search?key=${encodeURIComponent(t)}`,
        badge: { className: "badge-tyc", text: "天眼查", icon: "👁️" }
      },
      {
        id: `aqc-${t}`,
        title: `在 爱企查 搜索 “${t}”`,
        meta: "百度爱企查免费基础工商信息查询",
        url: `https://aiqicha.baidu.com/s?q=${encodeURIComponent(t)}`,
        badge: { className: "badge-aqc", text: "爱企查", icon: "🔍" }
      }
    ];
    h.setSuggestions(s);
  }
  async fetchCustomSlotSuggestions(e, t) {
    const s = e.trim();
    if (!s) {
      h.setSuggestions([]);
      return;
    }
    const r = _.value.find((n) => n.id === this.currentMode);
    if (!r) {
      await this.fetchWebSuggestions(e, t);
      return;
    }
    const o = [];
    if (o.push({
      id: `${r.id}-${s}`,
      title: `在 ${r.name} 搜索 “${s}”`,
      meta: "按 Enter 或点击在新标签页立即检索",
      iconSrc: r.iconType === "svg" ? r.iconValue : void 0,
      url: Ne(r, s),
      badge: {
        className: "badge-custom",
        text: r.name,
        icon: r.iconType !== "svg" ? r.iconValue : "⌕"
      }
    }), r.suggestUrl)
      try {
        const n = r.suggestUrl.replace(/\{query\}/g, encodeURIComponent(s)), c = await (await fetch(n, { signal: t })).json();
        if (Array.isArray(c) && Array.isArray(c[1]))
          for (const d of c[1].slice(0, 6))
            typeof d == "string" && d.trim() && o.push({
              id: `${r.id}-sug-${d}`,
              title: d,
              meta: `${r.name} 联想词`,
              url: Ne(r, d),
              badge: {
                className: "badge-custom",
                text: r.name,
                icon: "⌕"
              }
            });
      } catch {
      }
    t.aborted || h.setSuggestions(o);
  }
  submit(e) {
    const t = (e !== void 0 ? e : l.query).trim();
    if (t) {
      if (l.suggestions.length > 0 && l.suggestions[0]?.type === "slash-command") {
        this.handleSuggestionClick(l.suggestions[0]);
        return;
      }
      if (this.currentMode === "bilibili" || this.currentMode === "github" || this.currentMode === "netease")
        this.openWorkspaceSearch(this.currentMode, t);
      else if (this.currentMode === "qcc")
        this.openUrl(`https://www.qcc.com/web/search?key=${encodeURIComponent(t)}`);
      else {
        const s = _.value.find((r) => r.id === this.currentMode);
        if (s && !s.isBuiltin) {
          this.openUrl(Ne(s, t));
          return;
        }
        if (this.webScope !== "all" && l.suggestions.length > 0 && l.suggestions[0]?.url) {
          this.openUrl(l.suggestions[0].url);
          return;
        }
        if (/^(https?:\/\/|[a-z0-9-]+\.[a-z]{2,})/i.test(t)) {
          const r = /^https?:\/\//i.test(t) ? t : `https://${t}`;
          this.openUrl(r);
        } else
          vt(t);
      }
    }
  }
  handleSuggestionClick(e) {
    if (e.type === "slash-command" && e.rawCommand) {
      h.setQuery(e.rawCommand), h.focus(), this.fetchSuggestions(e.rawCommand);
      return;
    }
    if (e.type === "browser-search" && e.rawQuery) {
      vt(e.rawQuery);
      return;
    }
    if (e.type === "open-settings") {
      import("./api-client-CwOtWpkb.js").then((t) => t.E).then(({ windowManagerController: t }) => {
        t.open("settings");
      });
      return;
    }
    if ((e.type === "github-search-trigger" || e.type === "bilibili-search-trigger") && e.rawQuery) {
      this.openWorkspaceSearch(e.type === "github-search-trigger" ? "github" : "bilibili", e.rawQuery);
      return;
    }
    if (e.type === "netease-search-trigger" && e.rawQuery) {
      this.openWorkspaceSearch("netease", e.rawQuery);
      return;
    }
    if (e.type === "netease-play" && e.rawSong) {
      if (St()) {
        this.openWorkspaceSearch("netease", e.title);
        return;
      }
      const t = typeof window < "u" ? window : null;
      if (typeof t?.LogicWeaverHomeMusic?.playNeteaseTrack == "function") {
        t.LogicWeaverHomeMusic.playNeteaseTrack(e.rawSong);
        return;
      }
    }
    e.url ? (this.recordSearchClick(e), this.openUrl(e.url)) : this.submit(e.title);
  }
  async openWorkspaceSearch(e, t) {
    if (this.abortController?.abort(), h.setSuggestionsVisible(!1), St()) {
      try {
        await es({ target: e, keyword: t, githubRule: e === "github" ? Ce() : void 0 });
      } catch (r) {
        h.setSuggestions([{ id: "workspace-search-error", title: r instanceof Error ? r.message : "打开插件搜索失败", meta: "请稍后重试", badge: { className: "badge-qcc", text: "提示", icon: "⚠" } }]);
      }
      return;
    }
    if (Zi(e, t), e === "netease") {
      const { windowManagerController: r } = await import("./api-client-CwOtWpkb.js").then((o) => o.E);
      r.open("music");
      return;
    }
    const { fullscreenCardsController: s } = await import("./fullscreen-cards.store-BEICAq14.js");
    s.enter(e === "github" ? "card-github" : "daily-bilibili");
  }
  openUrl(e) {
    typeof chrome < "u" && chrome.tabs?.create ? chrome.tabs.create({ url: e, active: !0 }) : window.open(e, "_blank");
  }
}
const J = ce.getInstance(), ze = {
  nodeId: "",
  url: "",
  timestamp: 0
};
function ts(i, e) {
  ze.nodeId = i || "", ze.url = e || "", ze.timestamp = Date.now(), window.dispatchEvent(new CustomEvent("logicweaver:locate-bookmark", {
    detail: { nodeId: i, url: e }
  }));
}
function is(i) {
  const e = $(null), t = $(8), s = $(8), r = $(!1), o = $(0), n = $(0);
  let a, c = 0, d = !1;
  const g = V(() => ({
    position: "fixed",
    left: `${t.value}px`,
    top: `${s.value}px`,
    bottom: "auto",
    maxWidth: `${Math.max(0, o.value - 16)}px`,
    maxHeight: `${Math.max(0, n.value - 16)}px`,
    overflowY: "auto",
    boxSizing: "border-box",
    visibility: r.value ? "visible" : "hidden"
  }));
  function f() {
    if (!i.visible() || !e.value) return;
    o.value = window.innerWidth, n.value = window.innerHeight;
    const v = e.value.offsetWidth, Z = e.value.offsetHeight, Q = i.anchor(), A = Number.isFinite(Q.x) ? Q.x : 8, we = Number.isFinite(Q.y) ? Q.y : 8, le = i.gap ?? 0, D = i.placement === "above" ? we - Z - le : we + le, K = i.align === "center" ? A - v / 2 : A;
    t.value = Math.max(8, Math.min(K, o.value - v - 8)), s.value = Math.max(8, Math.min(D, n.value - Z - 8)), r.value = !0;
  }
  function u(v) {
    !e.value || v.composedPath().includes(e.value) || i.dismiss();
  }
  function S(v) {
    v.key !== "Escape" || v.isComposing || v.keyCode === 229 || (v.preventDefault(), v.stopPropagation(), i.dismiss());
  }
  function R() {
    i.dismiss();
  }
  function T() {
    document.hidden && i.dismiss();
  }
  function q() {
    ++c, a?.disconnect(), a = void 0, window.removeEventListener("resize", f), document.removeEventListener("pointerdown", u, !0), window.removeEventListener("keydown", S, !0), window.removeEventListener("pagehide", R), document.removeEventListener("visibilitychange", T);
  }
  return ge(() => [i.visible(), i.anchor().x, i.anchor().y], async ([v]) => {
    if (q(), r.value = !1, !v || d) return;
    const Z = c;
    o.value = window.innerWidth, n.value = window.innerHeight, await Ft(), !(d || c !== Z || !i.visible() || !e.value) && (f(), a = new ResizeObserver(f), a.observe(e.value), window.addEventListener("resize", f), document.addEventListener("pointerdown", u, !0), window.addEventListener("keydown", S, !0), window.addEventListener("pagehide", R), document.addEventListener("visibilitychange", T));
  }, { immediate: !0, flush: "post" }), Vt(() => {
    d = !0, q();
  }), { menuRef: e, style: g };
}
const ss = ["title", "aria-label"], rs = ["src"], os = {
  key: 1,
  "aria-hidden": "true"
}, ns = ["placeholder", "value"], as = ["title"], cs = ["title", "aria-label"], ls = ["title"], us = { class: "gh-search-rule-icon" }, ds = ["title", "aria-label"], hs = ["title", "aria-label"], fs = ["title", "aria-label", "hidden"], ms = ["hidden"], gs = ["onClick", "onContextmenu", "onMouseenter"], ps = ["src", "referrerpolicy"], bs = { class: "search-suggestion-main" }, ws = { class: "search-suggestion-title" }, ys = {
  key: 0,
  class: "search-suggestion-meta"
}, ks = ["title", "onClick"], Ss = {
  key: 0,
  class: "badge-icon"
}, vs = { class: "search-suggestion-menu-header" }, Is = { key: 0 }, Cs = /* @__PURE__ */ Ht({
  __name: "SearchBox",
  setup(i) {
    const e = V(() => l.mode === "web" ? k("search.web.placeholder") : l.mode === "bilibili" ? k("search.bilibili.placeholder") : l.mode === "github" ? k("search.github.placeholder") : l.mode === "netease" ? k("search.netease.placeholder") : l.mode === "qcc" ? k("search.qcc.placeholder") : l.placeholder), t = $(Ce()), s = V(() => l.hasQuery ? /^\/bm[\s:]/i.test(l.query.trim()) ? k("search.status.bookmarks") : k("search.status.all") : k("search.status.history")), r = V(() => [
      { id: "exact", icon: "🎯", name: k("search.rule.exact"), desc: k("search.rule.exactDesc") },
      { id: "fuzzy", icon: "🔍", name: k("search.rule.fuzzy"), desc: k("search.rule.fuzzyDesc") },
      { id: "topic", icon: "🏷️", name: k("search.rule.topic"), desc: k("search.rule.topicDesc") },
      { id: "smart", icon: "✨", name: k("search.rule.smart"), desc: k("search.rule.smartDesc") }
    ]), o = V(() => r.value.find((m) => m.id === t.value) || r.value[0]);
    function n(m) {
      m.preventDefault(), m.stopPropagation();
      const y = oi();
      t.value = y, h.update({
        placeholder: k("search.placeholder.gh", { rule: o.value.name })
      }), l.query && J.scheduleSuggestions(l.query);
    }
    const a = V(() => l.mode === "netease" && l.isSuggestionsVisible && l.suggestions.length > 0), c = V(() => l.mode === "bilibili" && l.isSuggestionsVisible && l.suggestions.length > 0), d = V(() => l.mode === "qcc" && l.isSuggestionsVisible && l.suggestions.length > 0);
    function g(m) {
      m.preventDefault(), d.value ? h.setSuggestionsVisible(!1) : (l.query && h.setQuery(""), J.loadQccRecommendations(!0));
    }
    function f(m) {
      m.preventDefault(), h.cycleMode();
    }
    function u(m) {
      const y = m.target;
      h.setQuery(y.value);
    }
    function S(m) {
      m.preventDefault(), h.clear();
    }
    function R() {
      h.submit();
    }
    function T() {
      J.handleFocus();
    }
    function q() {
      l.isSuggestionsVisible || J.handleFocus();
    }
    function v(m) {
      m.preventDefault(), a.value ? h.setSuggestionsVisible(!1) : (l.query && h.setQuery(""), J.loadNeteaseRecentRecommendations(!0));
    }
    function Z(m) {
      m.preventDefault(), c.value ? h.setSuggestionsVisible(!1) : (l.query && h.setQuery(""), J.loadBilibiliRecommendations(!0));
    }
    const Q = $(null), A = $(-1);
    ge(() => l.suggestions, () => {
      A.value = -1;
    }), ge(() => l.isSuggestionsVisible, (m) => {
      m || (A.value = -1);
    });
    function we(m) {
      if (!Yt(m)) {
        if (!l.isSuggestionsVisible || !l.suggestions.length) {
          m.key === "Enter" && R();
          return;
        }
        m.key === "ArrowDown" ? (m.preventDefault(), A.value < l.suggestions.length - 1 ? A.value++ : A.value = 0, le()) : m.key === "ArrowUp" ? (m.preventDefault(), A.value > 0 ? A.value-- : A.value = l.suggestions.length - 1, le()) : m.key === "Enter" ? A.value >= 0 && A.value < l.suggestions.length ? (m.preventDefault(), ye(l.suggestions[A.value])) : R() : m.key === "Escape" && h.setSuggestionsVisible(!1);
      }
    }
    function le() {
      const m = document.getElementById("search-suggestions");
      if (!m) return;
      const I = m.querySelectorAll(".search-suggestion")[A.value];
      I && I.scrollIntoView({ block: "nearest" });
    }
    const D = $(null), K = $(!1), nt = $({ x: 0, y: 0 }), { menuRef: qt, style: Dt } = is({
      visible: () => K.value,
      anchor: () => nt.value,
      dismiss: () => {
        K.value = !1;
      }
    });
    function Ot(m, y) {
      y.preventDefault(), y.stopPropagation(), D.value = m, nt.value = { x: y.clientX, y: y.clientY }, K.value = !0;
    }
    const Lt = V(() => D.value ? !!(D.value.bookmarkId || D.value.badge?.text?.includes("书签")) : !1);
    async function at(m) {
      const y = m && "id" in m ? m : D.value;
      K.value = !1, y && (h.setSuggestionsVisible(!1), ts(y.bookmarkId, y.url));
    }
    function Ut(m) {
      m.bookmarkId || m.badge?.text?.includes("书签") ? at(m) : ye(m);
    }
    function ye(m) {
      K.value = !1, h.onSuggestionClick(m);
    }
    function ct(m) {
      m.target?.closest("#search") || h.setSuggestionsVisible(!1);
    }
    return Wt(() => {
      document.addEventListener("click", ct), h.setFocusAction(() => {
        Q.value?.focus(), J.handleFocus();
      }), ri();
    }), Kt(() => {
      document.removeEventListener("click", ct);
    }), (m, y) => (x(), B(ut, null, [
      C("button", {
        id: "search-mode-toggle",
        class: "s-icon",
        type: "button",
        title: w(l).toggleTitle,
        "aria-label": w(l).toggleAriaLabel,
        style: dt(w(l).modeColor ? { color: w(l).modeColor } : {}),
        onClick: f
      }, [
        w(l).modeIconSrc ? (x(), B("img", {
          key: 0,
          src: w(l).modeIconSrc,
          alt: "",
          style: { width: "19px", height: "19px", display: "block" }
        }, null, 8, rs)) : (x(), B("span", os, P(w(l).modeIconText || "⌕"), 1))
      ], 12, ss),
      C("input", {
        id: "search-input",
        ref_key: "inputRef",
        ref: Q,
        placeholder: e.value,
        value: w(l).query,
        autocomplete: "off",
        "aria-autocomplete": "list",
        "aria-controls": "search-suggestions",
        onInput: u,
        onFocus: T,
        onClick: q,
        onKeydown: we
      }, null, 40, ns),
      w(l).mode === "web" ? (x(), B("span", {
        key: 0,
        class: "search-web-status",
        title: w(l).hasQuery ? w(k)("search.webStatus.query") : w(k)("search.webStatus.idle")
      }, P(s.value), 9, as)) : O("", !0),
      w(l).mode === "netease" ? (x(), B("button", {
        key: 1,
        id: "search-netease-history-btn",
        class: ee(["search-history-btn", { active: a.value }]),
        type: "button",
        title: w(k)("search.historyBtnTip"),
        "aria-label": w(k)("search.historyBtn"),
        onClick: v
      }, [
        y[4] || (y[4] = C("svg", {
          class: "search-history-icon",
          viewBox: "0 0 24 24",
          width: "13",
          height: "13",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round"
        }, [
          C("circle", {
            cx: "12",
            cy: "12",
            r: "10"
          }),
          C("polyline", { points: "12 6 12 12 16 14" })
        ], -1)),
        C("span", null, P(w(k)("search.historyBtn")), 1)
      ], 10, cs)) : O("", !0),
      w(l).mode === "github" ? (x(), B("button", {
        key: 2,
        id: "search-github-rule-btn",
        class: ee(["search-history-btn search-gh-rule-btn", `rule-${o.value.id}`]),
        type: "button",
        title: `当前匹配规则：${o.value.name}（${o.value.desc}）
点击切换下一个规则`,
        "aria-label": "切换GitHub搜索规则",
        onClick: n
      }, [
        C("span", us, P(o.value.icon), 1),
        C("span", null, P(o.value.name), 1)
      ], 10, ls)) : O("", !0),
      w(l).mode === "bilibili" ? (x(), B("button", {
        key: 3,
        id: "search-bilibili-rec-btn",
        class: ee(["search-history-btn search-bili-btn", { active: c.value }]),
        type: "button",
        title: w(k)("search.biliRecBtnTip"),
        "aria-label": w(k)("search.biliRecBtn"),
        onClick: Z
      }, [
        y[5] || (y[5] = C("svg", {
          class: "search-history-icon",
          viewBox: "0 0 24 24",
          width: "13",
          height: "13",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round"
        }, [
          C("polygon", { points: "12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" })
        ], -1)),
        C("span", null, P(w(k)("search.biliRecBtn")), 1)
      ], 10, ds)) : O("", !0),
      w(l).mode === "qcc" ? (x(), B("button", {
        key: 4,
        id: "search-qcc-tips-btn",
        class: ee(["search-history-btn search-qcc-btn", { active: d.value }]),
        type: "button",
        title: w(k)("search.qccTipsBtnTip"),
        "aria-label": w(k)("search.qccTipsAria"),
        onClick: g
      }, [
        y[6] || (y[6] = C("span", { class: "gh-search-rule-icon" }, "🏢", -1)),
        C("span", null, P(w(k)("search.qccTipsBtn")), 1)
      ], 10, hs)) : O("", !0),
      C("button", {
        id: "search-clear-btn",
        class: "search-clear-btn",
        type: "button",
        title: w(k)("search.clearBtnTip"),
        "aria-label": w(k)("search.clearBtnTip"),
        hidden: !w(l).hasQuery,
        onClick: S
      }, " ✕ ", 8, fs),
      C("div", {
        id: "search-suggestions",
        class: "search-suggestions",
        role: "listbox",
        hidden: !w(l).isSuggestionsVisible || !w(l).suggestions.length
      }, [
        (x(!0), B(ut, null, jt(w(l).suggestions, (I, lt) => (x(), B("button", {
          key: I.id,
          class: ee(["search-suggestion", { "is-selected": lt === A.value }]),
          type: "button",
          role: "option",
          onClick: (ke) => ye(I),
          onContextmenu: (ke) => Ot(I, ke),
          onMouseenter: (ke) => A.value = lt
        }, [
          I.iconSrc ? (x(), B("img", {
            key: 0,
            src: I.iconSrc,
            referrerpolicy: I.badge?.className === "badge-bilibili" ? "no-referrer" : void 0,
            alt: "",
            loading: "lazy",
            decoding: "async"
          }, null, 8, ps)) : O("", !0),
          C("span", bs, [
            C("span", ws, P(I.title), 1),
            I.meta ? (x(), B("span", ys, P(I.meta), 1)) : O("", !0)
          ]),
          I.badge ? (x(), B("span", {
            key: 1,
            class: ee(["search-suggestion-badge", I.badge.className, "is-clickable"]),
            title: I.badge.title || (I.bookmarkId || I.badge.text?.includes("书签") ? "点击直接定位到书签位置" : "点击打开"),
            onClick: _e((ke) => Ut(I), ["stop"])
          }, [
            I.badge.icon ? (x(), B("i", Ss, P(I.badge.icon), 1)) : O("", !0),
            C("span", null, P(I.badge.text), 1)
          ], 10, ks)) : O("", !0)
        ], 42, gs))), 128))
      ], 8, ms),
      (x(), zt(Gt, { to: "body" }, [
        K.value ? (x(), B("div", {
          key: 0,
          ref_key: "contextMenuRef",
          ref: qt,
          class: "folder-menu search-suggestion-context-menu",
          role: "menu",
          style: dt(w(Dt)),
          onPointerdown: y[2] || (y[2] = _e(() => {
          }, ["stop"])),
          onContextmenu: y[3] || (y[3] = _e(() => {
          }, ["prevent", "stop"]))
        }, [
          C("div", vs, [
            C("strong", null, P(D.value?.title), 1),
            D.value?.url ? (x(), B("small", Is, P(D.value?.url), 1)) : O("", !0)
          ]),
          Lt.value ? (x(), B("button", {
            key: 0,
            type: "button",
            class: "search-suggestion-menu-btn highlight-locate-bookmark-btn",
            onClick: y[0] || (y[0] = (I) => at())
          }, [...y[7] || (y[7] = [
            C("span", null, "🔖 定位到书签", -1)
          ])])) : O("", !0),
          C("button", {
            type: "button",
            class: "search-suggestion-menu-btn",
            onClick: y[1] || (y[1] = (I) => ye(D.value))
          }, [
            C("span", null, P(D.value?.type === "browser-search" ? "🔍 使用浏览器默认搜索引擎搜索" : "🔗 打开此网页"), 1)
          ])
        ], 36)) : O("", !0)
      ]))
    ], 64));
  }
}), Zs = /* @__PURE__ */ Jt(Cs, [["__scopeId", "data-v-15e3ccc0"]]);
function er(i, e) {
  const t = $(!1);
  return ge(
    i,
    (s) => {
      s && (t.value = !0);
    },
    { immediate: !0, flush: "sync" }
  ), Re(t);
}
const fe = W({
  isOpen: !1
}), Es = {
  open() {
    fe.isOpen = !0;
  },
  close() {
    fe.isOpen = !1;
  },
  toggle() {
    fe.isOpen = !fe.isOpen;
  }
}, tr = Re(fe);
function ir() {
  if (typeof chrome > "u" || !chrome.runtime?.onMessage) return () => {
  };
  let i = !1, e;
  const t = (s, r, o) => {
    r.id !== chrome.runtime.id || s?.type !== "TOGGLE_SIDE_DRAWER" || e === void 0 || s.targetTabId !== e || (Es.toggle(), o({ ok: !0 }));
  };
  return chrome.tabs.getCurrent().then((s) => {
    i || (e = s?.id, chrome.runtime.onMessage.addListener(t));
  }).catch(() => console.warn("[SideDrawer] Could not bind the home-page command.")), () => {
    i = !0, chrome.runtime.onMessage.removeListener(t);
  };
}
export {
  Ds as $,
  _ as A,
  Ps as B,
  _s as C,
  Ns as D,
  Ae as E,
  qs as F,
  ot as G,
  Ke as H,
  Qs as I,
  zs as J,
  Ys as K,
  Gs as L,
  Ye as M,
  Me as N,
  Ls as O,
  Ti as P,
  ae as Q,
  Vs as R,
  Zs as S,
  Ei as T,
  vi as U,
  Si as V,
  Ii as W,
  Ci as X,
  Hs as Y,
  Fs as Z,
  Os as _,
  re as a,
  Ws as a0,
  he as a1,
  Qi as a2,
  N as b,
  U as c,
  ne as d,
  Ue as e,
  H as f,
  pi as g,
  M as h,
  er as i,
  tr as j,
  ir as k,
  Us as l,
  js as m,
  Ks as n,
  Xs as o,
  ze as p,
  Bs as q,
  Zi as r,
  h as s,
  Es as t,
  is as u,
  Be as v,
  Js as w,
  et as x,
  E as y,
  $s as z
};
