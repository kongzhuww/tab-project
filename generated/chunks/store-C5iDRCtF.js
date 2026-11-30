import { b as te, s as W, r as q, w as ie, a as oe } from "./vendor-vue-DVLQ1yru.js";
import { c as re, w as L, h as C, r as y, l as F, g as se } from "./window-manager.store-6wO0iUxg.js";
import { s as A, S as ne, p as ae } from "./InlineEditStatus.vue_vue_type_style_index_0_scoped_c63d0c6d_lang-CjMccMCN.js";
import { t as U, p as ce } from "./module-state-BLQnoWPq.js";
import { N as T, c as z, d as le, H as de, s as ue } from "./history-contract-DZ4kPpbK.js";
const M = {
  bing: {
    id: "bing",
    name: "Bing 必应",
    shortName: "Bing",
    badgeClass: "badge-bing",
    buildUrl: (e) => `https://www.bing.com/search?q=${encodeURIComponent(e)}`
  },
  google: {
    id: "google",
    name: "Google 谷歌",
    shortName: "Google",
    badgeClass: "badge-google",
    buildUrl: (e) => `https://www.google.com/search?q=${encodeURIComponent(e)}`
  },
  baidu: {
    id: "baidu",
    name: "Baidu 百度",
    shortName: "百度",
    badgeClass: "badge-baidu",
    buildUrl: (e) => `https://www.baidu.com/s?wd=${encodeURIComponent(e)}`
  },
  duckduckgo: {
    id: "duckduckgo",
    name: "DuckDuckGo",
    shortName: "DDG",
    badgeClass: "badge-ddg",
    buildUrl: (e) => `https://duckduckgo.com/?q=${encodeURIComponent(e)}`
  }
};
function he() {
  try {
    const e = (typeof localStorage < "u" ? localStorage.getItem("searchEngine") : null) || "bing";
    if (e && M[e]) return M[e];
  } catch {
  }
  return M.bing;
}
const Fe = [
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
], g = [
  {
    id: "web",
    name: "网页综合",
    placeholder: "搜索，或输入网址直接打开",
    iconType: "text",
    iconValue: "⌕",
    themeColor: "#38bdf8",
    searchUrl: "https://www.bing.com/search?q={query}",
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
], w = "tab_project_search_slots", h = te(fe());
function fe() {
  if (typeof localStorage > "u")
    return JSON.parse(JSON.stringify(g));
  try {
    const e = localStorage.getItem(w);
    if (e) {
      const t = JSON.parse(e);
      if (Array.isArray(t) && t.length > 0) {
        const i = t.map((o) => {
          const r = g.find((s) => s.id === o.id);
          return r ? {
            ...r,
            ...o,
            isBuiltin: !0
          } : {
            ...o,
            isBuiltin: !1
          };
        });
        if (!i.some((o) => o.enabled))
          for (const o of i)
            o.isBuiltin && (o.enabled = !0);
        return i.some((o) => o.id === "netease") || i.push({ ...g.find((o) => o.id === "netease") }), i.length ? i : JSON.parse(JSON.stringify(g));
      }
    }
  } catch (e) {
    console.warn("[SearchSlots] Failed to parse stored slots:", e);
  }
  return JSON.parse(JSON.stringify(g));
}
typeof chrome < "u" && chrome.storage?.local && chrome.storage.local.get([w], (e) => {
  if (e?.[w] && Array.isArray(e[w])) {
    const t = e[w];
    if (t.length > 0) {
      const i = t.map((o) => {
        const r = g.find((s) => s.id === o.id);
        return r ? {
          ...r,
          ...o,
          isBuiltin: !0
        } : {
          ...o,
          isBuiltin: !1
        };
      });
      if (!i.some((o) => o.enabled))
        for (const o of i)
          o.isBuiltin && (o.enabled = !0);
      i.some((o) => o.id === "netease") || i.push({ ...g.find((o) => o.id === "netease") }), h.value = i.length ? i : JSON.parse(JSON.stringify(g));
    }
  }
});
const ze = W(() => {
  const e = h.value.filter((t) => t.enabled);
  return e.length > 0 ? e : g.slice(0, 1);
});
function V() {
  const e = JSON.parse(JSON.stringify(h.value)), t = JSON.stringify(e);
  try {
    typeof localStorage < "u" && localStorage.setItem(w, t);
  } catch {
  }
  if (typeof chrome < "u" && chrome.storage?.local)
    try {
      chrome.storage.local.set({ [w]: e });
    } catch {
    }
  typeof window < "u" && window.dispatchEvent(new CustomEvent("tab-project:search-slots-updated", {
    detail: e
  }));
}
function Qe(e) {
  const t = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, i = {
    ...e,
    id: t,
    enabled: !0,
    isBuiltin: !1
  };
  return h.value.push(i), V(), i;
}
function Ze(e) {
  const t = h.value.findIndex((i) => i.id === e);
  t !== -1 && (h.value[t].isBuiltin ? h.value[t].enabled = !1 : h.value.splice(t, 1), V());
}
function Xe(e, t) {
  const i = h.value.findIndex((s) => s.id === e);
  if (i === -1) return;
  const o = t === "up" ? i - 1 : i + 1;
  if (o < 0 || o >= h.value.length) return;
  const [r] = h.value.splice(i, 1);
  h.value.splice(o, 0, r), V();
}
function et() {
  h.value = JSON.parse(JSON.stringify(g)), V();
}
function tt(e, t) {
  if (e.id === "web")
    return he().buildUrl(t);
  const i = e.searchUrl || "https://www.bing.com/search?q={query}", o = encodeURIComponent(t.trim());
  return i.includes("{query}") ? i.replace(/\{query\}/g, o) : i.includes("%s") ? i.replace(/%s/g, o) : `${i}${i.includes("?") ? "&" : "?"}q=${o}`;
}
const ge = "https://music.163.com";
async function Y(e, t = {}, i) {
  i?.throwIfAborted();
  let o, r;
  switch (e) {
    case "/login/status":
    case "/user/account":
      o = "/api/nuser/account/get", r = {};
      break;
    case "/user/detail":
      o = `/api/v1/user/detail/${encodeURIComponent(String(t.uid))}`, r = {};
      break;
    case "/user/playlist":
      o = "/api/user/playlist", r = { uid: t.uid, limit: t.limit ?? 100, offset: 0 };
      break;
    case "/playlist/detail":
    case "/playlist/track/all":
      o = "/api/playlist/detail", r = { id: t.id, n: 1e3, s: 0 };
      break;
    case "/likelist":
      o = "/api/song/like/get", r = { uid: t.uid };
      break;
    case "/cloudsearch":
    case "/search":
      o = "/api/search/get/web", r = { s: t.keywords, type: 1, limit: t.limit ?? 60, offset: 0 };
      break;
    case "/lyric":
      o = "/api/song/lyric", r = { id: t.id, lv: -1, kv: -1, tv: -1 };
      break;
    case "/song/url":
    case "/song/url/v1":
      o = "/api/song/enhance/player/url", r = { ids: JSON.stringify([t.id]), br: 32e4 };
      break;
    default:
      throw new Error("此功能暂未接入官网会话，不会回退到第三方音乐节点。");
  }
  const s = new URLSearchParams();
  for (const [u, d] of Object.entries(r))
    d != null && s.set(u, String(d));
  let n;
  try {
    const u = new URL(ge + o);
    u.search = s.toString(), n = await fetch(u, {
      method: "GET",
      credentials: "include",
      redirect: "error",
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: i ? AbortSignal.any([i, AbortSignal.timeout(15e3)]) : AbortSignal.timeout(15e3)
    });
  } catch {
    throw i?.throwIfAborted(), new Error("网易云官网请求失败或超时，请确认官网可以访问，并检查扩展的网站访问权限。");
  }
  if (!n.ok) throw new Error(`网易云官网返回 HTTP ${n.status}，请稍后重试。`);
  let a;
  try {
    a = await n.json();
  } catch {
    throw new Error("网易云官网未返回有效数据，请在官网确认登录状态。");
  }
  if (i?.throwIfAborted(), !a || typeof a != "object") throw new Error("网易云官网响应格式无效。");
  if (Number(a.code) === 301 || Number(a.code) === 401)
    throw new Error("官网会话未登录或已失效，请先在同一浏览器的网易云官网登录。");
  if (a.code !== void 0 && Number(a.code) !== 200)
    throw new Error(`网易云官网未接受请求（状态 ${Number(a.code) || "未知"}），可能需要重新登录或遇到接口限制。`);
  if ((e === "/playlist/detail" || e === "/playlist/track/all") && !a.playlist && a.result && (a.playlist = a.result), e === "/playlist/track/all") {
    const u = a.playlist?.tracks || [], d = Number(t.offset) || 0;
    return { ...a, songs: u.slice(d, d + (Number(t.limit) || 500)) };
  }
  return a;
}
const pe = "neteaseCookie", v = "neteaseUserInfo", b = "neteaseLikedSongIds", f = "neteaseRecentPlayedSongs";
class k {
  constructor() {
    this.user = null, this.likedSongIds = /* @__PURE__ */ new Set(), this.recentSongs = [], this.playlistCache = /* @__PURE__ */ new Map(), this.pendingRequests = /* @__PURE__ */ new Map(), this.storageReady = this.initStorage();
  }
  whenReady() {
    return this.storageReady;
  }
  static getInstance() {
    return k.instance || (k.instance = new k()), k.instance;
  }
  async initStorage() {
    if (typeof chrome < "u" && chrome.storage?.local)
      try {
        const t = await chrome.storage.local.get([
          v,
          b,
          f
        ]);
        t[v] && (this.user = t[v]), Array.isArray(t[b]) && (this.likedSongIds = new Set(t[b])), Array.isArray(t[f]) && (this.recentSongs = t[f]);
      } catch (t) {
        console.warn("[NeteaseService] Init storage error:", t);
      }
    if (!this.recentSongs.length && typeof localStorage < "u")
      try {
        const t = localStorage.getItem(f);
        if (t) {
          const i = JSON.parse(t);
          Array.isArray(i) && i.length && (this.recentSongs = i);
        }
      } catch {
      }
    typeof window < "u" && window.dispatchEvent(new CustomEvent("netease:recent-updated", { detail: this.recentSongs }));
  }
  // ==========================================================================
  // HTTP 底层通用请求封装 (带时间戳、Cookie、超时防抖)
  // ==========================================================================
  async request(t, i = {}, o) {
    return Y(t, i, o);
  }
  // ==========================================================================
  // 用户鉴权与状态
  // ==========================================================================
  getUser() {
    return this.user;
  }
  async connectWebsiteAccount() {
    await this.whenReady();
    const t = await Y("/user/account"), i = t.profile || t.data?.profile, o = i?.userId;
    if (!o || typeof i?.nickname != "string")
      throw new Error("未读到官网账户，请先在同一浏览器、同一资料的网易云官网登录，再点击连接；无痕窗口的登录不会自动共用。");
    const r = {
      uid: o,
      nickname: i.nickname,
      avatarUrl: i.avatarUrl || "",
      vipType: Number(i.vipType) || 0,
      isVip: Number(i.vipType) > 0,
      loggedIn: !0
    };
    return typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [v]: r }), this.user = r, this.playlistCache.clear(), this.likedSongIds.clear(), typeof localStorage < "u" && localStorage.removeItem("netease_explicit_logout"), window.dispatchEvent(new Event("netease:account-updated")), r;
  }
  async fetchUserProfile() {
    try {
      let t = null, i = "网易云用户", o = "", r = 0;
      try {
        const s = await this.request("/login/status"), n = s?.data?.profile || s?.profile, a = s?.data?.account || s?.account;
        t = n?.userId || n?.id || a?.id || a?.userId || null, i = n?.nickname || a?.userName || "网易云用户", o = n?.avatarUrl || "", r = n?.vipType || a?.vipType || 0;
      } catch (s) {
        console.warn("[NeteaseService] /login/status warning:", s);
      }
      if (!t)
        try {
          const s = await this.request("/user/account"), n = s?.profile, a = s?.account;
          t = n?.userId || n?.id || a?.id || a?.userId || null, n?.nickname && (i = n.nickname), n?.avatarUrl && (o = n.avatarUrl), (n?.vipType || a?.vipType) && (r = n?.vipType || a?.vipType || 0);
        } catch (s) {
          console.warn("[NeteaseService] /user/account warning:", s);
        }
      if (t && (!o || i === "网易云用户"))
        try {
          const s = await this.request("/user/detail", { uid: t });
          s?.profile && (i = s.profile.nickname || i, o = s.profile.avatarUrl || o, r = s.profile.vipType || r);
        } catch {
        }
      if (t)
        return this.user = {
          uid: t,
          nickname: i,
          avatarUrl: o,
          vipType: r,
          isVip: Number(r) > 0,
          loggedIn: !0
        }, typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [v]: this.user }), await this.fetchLikedSongs(), this.user;
    } catch (t) {
      console.warn("[NeteaseService] fetchUserProfile failed:", t);
    }
    return null;
  }
  // ==========================================================================
  // Cookie 自动嗅探与应用登录
  // ==========================================================================
  async logout() {
    this.user = null, this.playlistCache.clear(), this.pendingRequests.clear(), this.likedSongIds.clear(), typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.remove([pe, v, b]), window.dispatchEvent(new Event("netease:account-updated"));
  }
  // ==========================================================================
  // 喜欢歌曲管理
  // ==========================================================================
  async fetchLikedSongs() {
    if (!this.user?.uid) return Array.from(this.likedSongIds);
    try {
      const i = (await this.request("/likelist", { uid: this.user.uid }))?.ids || [];
      return i.length && (this.likedSongIds = new Set(i.map(Number)), typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [b]: Array.from(this.likedSongIds) })), Array.from(this.likedSongIds);
    } catch (t) {
      return console.warn("[NeteaseService] fetchLikedSongs failed:", t), Array.from(this.likedSongIds);
    }
  }
  getLikedSongIds() {
    return this.likedSongIds;
  }
  isLiked(t) {
    return this.likedSongIds.has(Number(t));
  }
  async toggleLikeSong(t, i) {
    const o = Number(t);
    if (!o) return !1;
    const r = i !== void 0 ? i : !this.likedSongIds.has(o);
    try {
      return await this.request("/like", { id: o, like: r }), r ? this.likedSongIds.add(o) : this.likedSongIds.delete(o), typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [b]: Array.from(this.likedSongIds) }), !0;
    } catch (s) {
      return console.warn("[NeteaseService] toggleLikeSong failed:", s), !1;
    }
  }
  // ==========================================================================
  // 歌单与歌曲检索
  // ==========================================================================
  async getUserPlaylists(t) {
    const i = t || this.user?.uid;
    if (!i) return [];
    try {
      return (await this.request("/user/playlist", { uid: i, limit: 100 }))?.playlist || [];
    } catch (o) {
      return console.warn("[NeteaseService] getUserPlaylists failed:", o), [];
    }
  }
  async getToplists() {
    try {
      return (await this.request("/toplist"))?.list || [];
    } catch (t) {
      return console.warn("[NeteaseService] getToplists failed:", t), [];
    }
  }
  /**
   * 综合歌单获取（自动识别用户状态，登录时返回用户歌单，未登录或为空时返回官方热门榜单）
   */
  async getPlaylists() {
    if (this.user?.loggedIn) {
      const i = await this.getUserPlaylists();
      if (i && i.length) return i;
    }
    const t = await this.getToplists();
    return t && t.length ? t : [
      { id: 3778678, name: "云音乐热歌榜", trackCount: 200, coverImgUrl: "https://p1.music.126.net/Gh3G65F3eJ9vP_aQc6t2YQ==/109951165682855118.jpg" },
      { id: 3779629, name: "云音乐新歌榜", trackCount: 100, coverImgUrl: "https://p1.music.126.net/N2HO5xfYEqyvgnqfMrrKPA==/109951165682845667.jpg" },
      { id: 19723756, name: "云音乐飙升榜", trackCount: 100, coverImgUrl: "https://p1.music.126.net/sBzD11nforcuh1urispgOQ==/109951165682860472.jpg" },
      { id: 2884035, name: "网易原创歌曲榜", trackCount: 100, coverImgUrl: "https://p1.music.126.net/H4a8b79k8O9Zl_Kx_Yn16Q==/109951165682859758.jpg" }
    ];
  }
  addRecentSong(t) {
    this.recordRecentSong(t);
  }
  async autoDetectAndLogin() {
    if (this.user?.loggedIn) return this.user;
    if (typeof localStorage < "u" && localStorage.getItem("netease_explicit_logout") === "true")
      return null;
    try {
      return await this.connectWebsiteAccount();
    } catch (t) {
      console.warn("[NeteaseService] autoDetectAndLogin failed:", t);
    }
    return null;
  }
  async getPlaylistTracks(t, i = 500, o = 0) {
    if (!t) return [];
    if (this.playlistCache.has(t) && i >= 500 && o === 0) {
      const n = this.playlistCache.get(t);
      if (Date.now() - n.at < 600 * 1e3 && n.songs && n.songs.length)
        return n.songs;
    }
    const r = `${t}_${i}_${o}`;
    if (this.pendingRequests.has(r))
      return await this.pendingRequests.get(r);
    const s = (async () => {
      let n = [];
      try {
        try {
          n = (await this.request("/playlist/track/all", {
            id: t,
            limit: i,
            offset: o
          }))?.songs || [];
        } catch (a) {
          console.warn("[NeteaseService] /playlist/track/all error, fallback to detail:", a);
        }
        !n.length && o === 0 && (n = (await this.request("/playlist/detail", { id: t }))?.playlist?.tracks || []), n.length && i >= 500 && o === 0 && this.playlistCache.set(t, { songs: n, at: Date.now() });
      } finally {
        this.pendingRequests.delete(r);
      }
      return n;
    })();
    return this.pendingRequests.set(r, s), await s;
  }
  async searchSongs(t, i = 60) {
    const o = t.trim();
    if (!o) return [];
    let r = [];
    try {
      r = (await this.request("/cloudsearch", { keywords: o, type: 1, limit: i }))?.result?.songs || [];
    } catch (s) {
      console.warn("[NeteaseService] /cloudsearch failed, fallback to /search:", s);
    }
    if (!r.length)
      try {
        r = (await this.request("/search", { keywords: o, limit: i }))?.result?.songs || [];
      } catch (s) {
        console.warn("[NeteaseService] /search failed:", s);
      }
    return r;
  }
  // ==========================================================================
  // 音源 URL 与 歌词获取
  // ==========================================================================
  async getSongAudioUrl(t, i = "standard") {
    let o = "";
    try {
      o = (await this.request("/song/url/v1", { id: t, level: i }))?.data?.[0]?.url || "";
    } catch {
    }
    if (!o)
      try {
        o = (await this.request("/song/url", { id: t }))?.data?.[0]?.url || "";
      } catch {
      }
    return o || (o = `https://music.163.com/song/media/outer/url?id=${t}.mp3`), o;
  }
  async getSongLyric(t) {
    try {
      return (await this.request("/lyric", { id: t }))?.lrc?.lyric || "";
    } catch {
      return "";
    }
  }
  // ==========================================================================
  // 最近播放记录
  // ==========================================================================
  recordRecentSong(t) {
    if (!(!t || !t.id)) {
      if (this.recentSongs = this.recentSongs.filter((i) => String(i.id) !== String(t.id)), this.recentSongs.unshift(t), this.recentSongs.length > 50 && (this.recentSongs = this.recentSongs.slice(0, 50)), typeof chrome < "u" && chrome.storage?.local && chrome.storage.local.set({ [f]: this.recentSongs }), typeof localStorage < "u")
        try {
          localStorage.setItem(f, JSON.stringify(this.recentSongs));
        } catch {
        }
      typeof window < "u" && window.dispatchEvent(new CustomEvent("netease:recent-updated", { detail: this.recentSongs }));
    }
  }
  async clearRecentSongs() {
    if (await this.whenReady(), this.recentSongs = [], typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.remove(f), typeof localStorage < "u")
      try {
        localStorage.removeItem(f);
      } catch {
      }
    typeof window < "u" && window.dispatchEvent(new CustomEvent("netease:recent-updated", { detail: [] }));
  }
  getRecentSongs() {
    return [...this.recentSongs];
  }
  /**
   * 从网易云官方账户拉取真实的云端最近播放 / 听歌历史记录
   */
  async fetchAccountRecentSongs(t = 60) {
    try {
      let i = [];
      try {
        const o = await this.request("/record/recent/song", { limit: t });
        Array.isArray(o?.data?.list) && o.data.list.length > 0 && (i = o.data.list);
      } catch {
      }
      if (!i.length && this.user?.uid)
        try {
          const o = await this.request("/user/record", { uid: this.user.uid, type: 1 });
          Array.isArray(o?.weekData) && o.weekData.length > 0 ? i = o.weekData : Array.isArray(o?.allData) && o.allData.length > 0 && (i = o.allData);
        } catch {
        }
      if (i.length > 0) {
        const o = i.map((r) => {
          const s = r.data || r.song || r;
          return !s || !s.id ? null : {
            id: s.id,
            name: s.name || s.title || "未知曲目",
            artists: s.ar || s.artists || [],
            ar: s.ar || s.artists || [],
            album: s.al || s.album || {},
            al: s.al || s.album || {},
            dt: s.dt || s.duration || 0,
            duration: s.dt || s.duration || 0,
            picUrl: s.al?.picUrl || s.album?.picUrl || s.picUrl || "",
            coverUrl: s.al?.picUrl || s.album?.picUrl || s.picUrl || "",
            playTime: r.playTime || 0
          };
        }).filter(Boolean);
        if (o.length > 0) {
          const r = new Set(o.map((n) => String(n.id))), s = this.recentSongs.filter((n) => !r.has(String(n.id)));
          if (this.recentSongs = [...o, ...s].slice(0, 60), typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [f]: this.recentSongs }), typeof localStorage < "u")
            try {
              localStorage.setItem(f, JSON.stringify(this.recentSongs));
            } catch {
            }
          typeof window < "u" && window.dispatchEvent(new CustomEvent("netease:recent-updated", { detail: this.recentSongs }));
        }
      }
    } catch (i) {
      console.warn("[NeteaseService] fetchAccountRecentSongs failed:", i);
    }
    return this.recentSongs;
  }
}
const me = k.getInstance();
typeof window < "u" && (window.LogicWeaverNeteaseService = me);
const I = q({ visible: !1, pendingWrites: 0 }), x = /* @__PURE__ */ new Set();
function it(e) {
  return x.add(e), () => {
    x.delete(e);
  };
}
function we() {
  for (const e of x) e();
}
async function ot(e) {
  I.pendingWrites++;
  try {
    return await e();
  } finally {
    I.pendingWrites--;
  }
}
class rt extends Error {
  constructor(t = "设置保存结果未确认，请重读核对；未自动重试") {
    super(t), this.name = "SettingsSaveUnconfirmedError";
  }
}
function j(e, t) {
  if (Object.is(e, t)) return !0;
  if (e === null || t === null || typeof e != "object" || typeof t != "object") return !1;
  if (Array.isArray(e) || Array.isArray(t))
    return Array.isArray(e) && Array.isArray(t) && e.length === t.length && e.every((s, n) => j(s, t[n]));
  const i = e, o = t, r = Object.keys(i);
  return r.length === Object.keys(o).length && r.every((s) => Object.prototype.hasOwnProperty.call(o, s) && j(i[s], o[s]));
}
function st(e) {
  return e === void 0 ? e : JSON.parse(JSON.stringify(e));
}
const J = [
  "todoist",
  "card-github",
  "daily-aihot",
  "daily-bilibili",
  "multica"
], O = "lw_active_card";
function ye() {
  try {
    if (typeof localStorage < "u" && localStorage.removeItem(O), typeof window < "u" && window.location?.hash) {
      const e = window.location.hash.replace(/^#/, "");
      if (J.includes(e))
        return e;
    }
    if (typeof sessionStorage < "u") {
      const e = sessionStorage.getItem(O);
      if (e && J.includes(e))
        return e;
    }
  } catch {
  }
  return null;
}
const p = q({
  activeId: ye()
});
typeof window < "u" && ie(
  () => p.activeId,
  (e) => {
    try {
      e ? (sessionStorage.setItem(O, e), window.location.hash !== `#${e}` && history.replaceState(null, "", `#${e}`)) : (sessionStorage.removeItem(O), window.location.hash && history.replaceState(null, "", window.location.pathname + window.location.search));
    } catch {
    }
  },
  { immediate: !0 }
);
let R;
function nt(e) {
  R = e;
}
function B(e) {
  if (!R) throw new Error("Fullscreen card host not ready");
  R.enter(e);
}
function E(e) {
  p.activeId === e && R?.exit();
}
function ve(e) {
  typeof document > "u" || (document.documentElement?.classList.remove("has-card-fullscreen"), document.body && (document.body.classList.toggle("has-card-fullscreen", !!e), document.body.dataset.page = e ? "daily" : "home"));
}
const be = {
  "bilibili.html": "daily-bilibili",
  "github.html": "card-github",
  "aihot.html": "daily-aihot"
};
function Q() {
  return typeof location > "u" ? null : be[location.pathname.split("/").pop() || ""] || null;
}
const at = W(() => {
  const e = Q() || p.activeId;
  if (e) return e;
  const t = re.activeId;
  return t && L.isActive(t) ? t : "home";
}), Se = [
  "youtubeFavoritesV1",
  "youtubeFavGroupsV1",
  "youtubeModuleSettingsV1",
  "youtubeRssChannelsV1",
  "youtubeCustomGroupsV1",
  "youtubeRssVideosCacheV1",
  "youtubePlaylistsV1",
  "youtubeRecommendBatchV1",
  "logicweaver_youtube_explore_cache",
  "showYouTube"
];
function ke() {
  if (!(typeof localStorage > "u"))
    for (const e of Se)
      localStorage.removeItem(e), localStorage.removeItem(`logicweaver:${e}`);
}
const Ie = [
  "lw_private_chat_v1",
  "lw_chat_session_v1",
  "lw_chat_server_url",
  "lw_chat_server_explicit",
  "lw_chat_user_id",
  "lw_chat_user_name",
  "lw_chat_user_avatar",
  "lw_chat_groups",
  "lw_chat_current_group",
  "lw_chat_rooms",
  "lw_chat_friends",
  "lw_chat_friend_requests_v1",
  "lw_chat_transport_mode",
  "lw_chat_current_room"
];
function _e() {
  if (typeof localStorage > "u") return;
  for (const i of Ie)
    localStorage.removeItem(i), localStorage.removeItem(`logicweaver:${i}`);
  const e = ["lw_chat_room_history:", "lw_chat_peer_roster:"], t = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const o = localStorage.key(i);
    o && e.some((r) => o.startsWith(r)) && t.push(o);
  }
  for (const i of t)
    localStorage.removeItem(i);
}
const Te = {
  schemaVersion: 1,
  id: "card-github",
  title: "github插件",
  icon: "assets/nav-github.svg",
  presentation: "card",
  dockBefore: "daily-aihot",
  rootId: "card-github",
  settingsKeys: ["ghUser", "ghToken", "ghAiServiceConfigV1", "ghArchifyWebhookUrl"],
  capabilities: ["workspace:fullscreen", "view:retained", "github:repositories"],
  loadView: () => import("./GitHubWorkspaceCard-JfpLWacI.js").then((e) => e.default),
  lifecycle: {
    isVisible: () => p.activeId === "card-github",
    open: () => B("card-github"),
    hide: () => E("card-github"),
    // Existing card menus do not expose Quit/Reload. Do not introduce a destructive new path
    // until settings drafts and every child editor provide an aggregate unmount guard.
    canUnmount: () => !1,
    unmountBlockedMessage: "GitHub 工作区保留原有隐藏保活设计；尚未开放独立退出/重载，以免丢失草稿。"
  }
}, Ce = {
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
  loadView: () => import("./BilibiliWorkspace-w48YVN8O.js").then((e) => e.default),
  lifecycle: {
    isVisible: () => p.activeId === "daily-bilibili",
    open: () => B("daily-bilibili"),
    hide: () => E("daily-bilibili"),
    // Hide must not dispose shared radio/player state or interrupt folder/cache operations.
    canUnmount: () => !1,
    unmountBlockedMessage: "B站收藏保留原有隐藏保活设计；尚未开放独立退出/重载，以免打断播放、收藏或缓存操作。"
  }
}, Ee = {
  schemaVersion: 1,
  id: "daily-aihot",
  title: "ai hot插件",
  icon: "assets/nav-aihot.svg",
  presentation: "card",
  rootId: "daily-aihot",
  // Existing localStorage preferences; registration neither reads nor migrates them.
  settingsKeys: ["lw-info-feed-view", "lw-aihot-feed-cat", "lw-aihot-feed-window"],
  capabilities: ["workspace:fullscreen", "view:retained", "aihot:aggregate"],
  loadView: () => import("./AihotFeed-zs4-eBtY.js").then((e) => e.default),
  lifecycle: {
    isVisible: () => p.activeId === "daily-aihot",
    open: () => B("daily-aihot"),
    hide: () => E("daily-aihot"),
    // Keep the original retained card. Its view owns list activity;
    // the separate article reader is not owned or closed by this module.
    canUnmount: () => !1,
    unmountBlockedMessage: "AI HOT 保留原有隐藏保活设计；尚未开放独立退出/重载。"
  }
}, Ae = {
  schemaVersion: 1,
  id: "stickers",
  title: "表情包模块",
  emoji: "😺",
  // Keep the chat picker's library management window without a standalone Dock entry.
  showInDock: !1,
  rootId: "vue-stickers-dialog-root",
  settingsKeys: ne,
  capabilities: ["folder:explicit-permission", "image:explicit-save-delete", "image:local-preview", "image:clipboard"],
  loadView: () => import("./StickersDialog-OhZP4nFR.js").then((e) => e.default),
  lifecycle: {
    isVisible: () => A.visible,
    open: () => {
      A.visible = !0;
    },
    hide: () => {
      A.visible = !1, ae();
    },
    canUnmount: () => A.pendingWrites === 0,
    unmountBlockedMessage: "图片保存/删除、目录授权或偏好正在处理，暂不能退出/重载；可以先隐藏，已提交操作不会撤回。"
  }
}, Ue = "neteaseApiUrl", Ne = [Ue], Oe = {
  schemaVersion: 1,
  id: "music",
  title: "网易云模块",
  icon: "assets/netease.svg",
  rootId: "vue-music-workspace-root",
  settingsKeys: Ne,
  capabilities: ["catalog:read", "settings:endpoint", "account:explicit-login-logout", "playback:shared-home-controls"],
  loadView: () => import("./NeteaseWorkspaceDialog-BVfwkpxK.js").then((e) => e.default),
  lifecycle: {
    isVisible: () => I.visible,
    open: () => {
      I.visible = !0;
    },
    hide: () => {
      I.visible = !1, we();
    },
    canUnmount: () => I.pendingWrites === 0,
    unmountBlockedMessage: "节点保存、登录确认/退出或记录写入正在处理，暂不能退出/重载；可以隐藏。退出窗口不会停止首页播放。"
  }
}, Re = Object.freeze([
  "todoistToken",
  "todoistActiveProjectIdV1"
]), De = {
  schemaVersion: 1,
  id: "todoist",
  title: "todoist",
  icon: "assets/nav-todoist.svg",
  dockBefore: "stickers",
  rootId: "todoist",
  settingsKeys: Re,
  capabilities: ["view:retained", "tasks:read-write", "attachments:explicit-upload", "settings:account-rules", "calendar:shared"],
  loadView: () => import("./TodoistWorkspace-DeN-ux8R.js").then((e) => e.default),
  lifecycle: {
    isVisible: () => U.visible,
    open: () => {
      U.visible = !0;
    },
    hide: () => {
      U.visible = !1, ce();
    },
    canUnmount: () => U.pendingWrites === 0,
    unmountBlockedMessage: "任务、附件、评论或配置正在写入，暂不能退出/重载；可以隐藏。首页限时任务和独立日历不会随窗口退出停止。"
  }
};
let H = Promise.resolve();
function _(e, t) {
  const i = async () => {
    if (typeof chrome > "u" || !chrome.storage?.local)
      throw new Error("Chrome storage API unavailable");
    const r = await chrome.storage.local.get(T), s = z(r[T]);
    if (e === "list")
      return s;
    if (e === "append") {
      const n = le(t);
      n.createdAt = Date.now(), n.read = !1, s.items.some((a) => a.id === n.id) || s.items.unshift(n), s.items = s.items.slice(0, de);
    } else if (e === "read-all")
      s.items = s.items.map((n) => ({ ...n, read: !0 }));
    else if (e === "clear")
      s.items = [];
    else if (e === "read" || e === "remove") {
      if (typeof t != "string" || t.length > 200)
        throw new Error("Invalid notification id");
      e === "remove" ? s.items = s.items.filter((n) => n.id !== t) : s.items = s.items.map((n) => n.id === t ? { ...n, read: !0 } : n);
    } else
      throw new Error("Invalid history operation");
    return s.version++, await chrome.storage.local.set({ [T]: s }), s;
  }, o = H.then(async () => typeof navigator < "u" && navigator.locks ? await navigator.locks.request("tab-project:notification-history", async () => await i()) : await i());
  return H = o.catch(() => {
  }), o;
}
const c = q({
  isOpen: !1,
  loading: !1,
  saving: !1,
  error: "",
  version: -1,
  items: []
});
let $ = !1;
function S(e) {
  e.version < c.version || (c.version = e.version, c.items = e.items);
}
const ct = {
  state: c,
  start() {
    $ || ($ = !0, typeof chrome < "u" && chrome.storage?.onChanged && chrome.storage.onChanged.addListener((e, t) => {
      if (!(t !== "local" || !e[T]))
        try {
          S(z(e[T].newValue));
        } catch {
          c.error = "通知历史格式异常，未覆盖当前记录。";
        }
    }), this.refresh());
  },
  async refresh() {
    c.loading = !0;
    try {
      const e = await _("list");
      S(e), c.error = "";
    } catch {
      c.error = "通知历史读取失败。请点击“重新读取”重试。";
    } finally {
      c.loading = !1;
    }
  },
  open() {
    this.start(), c.isOpen = !0, this.refresh();
  },
  close() {
    c.isOpen = !1;
  },
  toggle() {
    c.isOpen ? this.close() : this.open();
  },
  async markRead(e) {
    if (!c.saving) {
      c.saving = !0;
      try {
        const t = await _("read", e);
        S(t), c.error = "";
      } catch {
        c.error = "标记已读未确认，请重试。";
      } finally {
        c.saving = !1;
      }
    }
  },
  async markAllRead() {
    if (!c.saving) {
      c.saving = !0;
      try {
        const e = await _("read-all");
        S(e), c.error = "";
      } catch {
        c.error = "全部标记已读未确认，请重试。";
      } finally {
        c.saving = !1;
      }
    }
  },
  async remove(e) {
    if (!c.saving) {
      c.saving = !0;
      try {
        const t = await _("remove", e);
        S(t), c.error = "";
      } catch {
        c.error = "删除通知未确认，请重试。";
      } finally {
        c.saving = !1;
      }
    }
  },
  async clear() {
    if (!c.saving) {
      c.saving = !0;
      try {
        const e = await _("clear");
        S(e), c.error = "";
      } catch {
        c.error = "清空通知未确认，请重试。";
      } finally {
        c.saving = !1;
      }
    }
  },
  async activate(e) {
    await this.markRead(e.id), e.target && await this.openTarget(e.target);
  },
  async openTarget(e) {
    const t = ue(e);
    if (t)
      try {
        if (t.type === "todoist-task") {
          const { openTodoistTask: i } = await import("./task-navigation-CfVH5-Ze.js");
          i(t.taskId);
        } else if (t.type === "github-repository") {
          const { githubRepoDetailController: i } = await import("./repo-detail-store-Dzg7hZWA.js").then((o) => o.r);
          i.open(t.fullName);
        } else if (t.type === "bili-video") {
          const { biliMiniPlayerController: i } = await import("./mini-player-store-DqMg2jiL.js");
          await i.openVideo({ bvid: t.bvid, aid: t.aid });
        } else if (t.type === "bili-messages") {
          const { biliMessagePanelController: i } = await import("./message-panel-store-D2ilw_qb.js");
          i.openPanel();
        } else {
          const { getDockModule: i } = await import("./window-manager.store-6wO0iUxg.js").then((r) => r.m);
          if (!i(t.moduleId)) throw new Error();
          const { windowManagerController: o } = await import("./window-manager.store-6wO0iUxg.js").then((r) => r.n);
          o.open(t.moduleId);
        }
        this.close();
      } catch {
        c.error = "通知对应页面暂不能打开，记录已保留。";
      }
  }
};
function qe(e) {
  return e.filter((t) => t.appType === "ai-workspace" && !t.read).length;
}
const Ve = {
  schemaVersion: 1,
  id: "multica",
  title: "AI 工作区",
  icon: "assets/nav-ai.svg",
  emoji: "✦",
  presentation: "card",
  rootId: "multica",
  settingsKeys: [],
  capabilities: ["workspace:fullscreen", "ai:native", "ai:byok"],
  badgeCount: () => qe(c.items),
  loadView: () => import("./MulticaDialog-qffM1w7a.js").then((e) => e.default),
  lifecycle: {
    isVisible: () => p.activeId === "multica",
    canOpen: () => C.isInstalled("multica"),
    open: () => {
      C.isInstalled("multica") && B("multica");
    },
    hide: () => E("multica")
  }
};
try {
  ke();
} catch (e) {
  console.warn("旧 YouTube 数据清理失败", e);
}
try {
  _e();
} catch (e) {
  console.warn("旧聊天室数据清理失败", e);
}
y(Ve);
y(De);
y(Ae);
y(Oe);
y(Ee);
y(Te);
y(Ce);
function Be(e) {
  const t = e.map((i) => ({ ...i }));
  for (const i of F()) {
    if (i.presentation !== "card" || i.showInDock === !1) continue;
    if (t.some((s) => s.id === i.id)) throw new Error("Duplicate workspace card entry");
    const o = { id: i.id, title: i.title, icon: i.icon }, r = i.dockBefore ? t.findIndex((s) => s.id === i.dockBefore) : -1;
    t.splice(r < 0 ? t.length : r, 0, o);
  }
  return t;
}
function Me(e) {
  const t = e.map((i) => ({ ...i }));
  for (const i of F()) {
    if (i.showInDock === !1 || i.presentation === "card") continue;
    if (t.some((s) => s.id === i.id)) throw new Error("Dock module duplicated in legacy tools");
    const o = { id: i.id, title: i.title, icon: i.icon, emoji: i.emoji }, r = i.dockBefore ? t.findIndex((s) => s.id === i.dockBefore) : -1;
    t.splice(r < 0 ? t.length : r, 0, o);
  }
  return t;
}
function xe(e) {
  const t = e.find((i) => i.id === "daily-bilibili");
  return t ? [t, ...e.filter((i) => i !== t)] : [...e];
}
const Le = xe(Be([])), Pe = Me([]), Z = "logicweaver_dock_custom_order", P = "logicweaver_dock_position";
function K(e) {
  return e === "bottom" || e === "left" || e === "right" || e === "top";
}
function Ke() {
  try {
    if (typeof localStorage < "u") {
      const e = localStorage.getItem(P);
      if (K(e)) return e;
    }
  } catch {
  }
  return "bottom";
}
function Ye(e) {
  try {
    typeof localStorage < "u" && localStorage.setItem(P, e);
  } catch {
  }
}
function D() {
  try {
    if (typeof localStorage < "u") {
      const e = localStorage.getItem(Z);
      if (e) return JSON.parse(e) || {};
    }
  } catch {
  }
  return {};
}
function G(e) {
  try {
    typeof localStorage < "u" && localStorage.setItem(Z, JSON.stringify(e));
  } catch {
  }
}
function X() {
  const e = Pe.filter((i) => C.isInstalled(i.id)), t = D().tools;
  if (Array.isArray(t) && t.length > 0) {
    const i = new Map(e.map((r) => [r.id, r])), o = [];
    for (const r of t) {
      const s = i.get(r);
      s && (o.push(s), i.delete(r));
    }
    for (const r of i.values())
      o.push(r);
    return o;
  }
  return e;
}
function ee() {
  const e = Le.filter((i) => C.isInstalled(i.id)), t = D().cards;
  if (Array.isArray(t) && t.length > 0) {
    const i = new Map(e.map((r) => [r.id, r])), o = [];
    for (const r of t) {
      const s = i.get(r);
      s && (o.push(s), i.delete(r));
    }
    for (const r of i.values())
      o.push(r);
    return o;
  }
  return e;
}
const je = () => ({
  mounted: !1,
  get activeTargetId() {
    return Q() || p.activeId || "";
  },
  activeTools: [],
  cards: ee(),
  tools: X(),
  position: Ke()
}), l = q(je());
typeof window < "u" && (window.addEventListener("logicweaver:dock-modules-changed", () => {
  for (const e of [...l.tools, ...l.cards])
    C.isInstalled(e.id) || se(e.id)?.lifecycle.hide();
  l.tools = X(), l.cards = ee();
}), window.addEventListener("storage", (e) => {
  e.key === P && K(e.newValue) && (l.position = e.newValue);
}));
L.onStateChange((e) => {
  l.activeTools = [...e];
});
let m = {};
function N(e, t) {
  const i = window.chrome, o = i?.runtime?.getURL ? i.runtime.getURL(t) : t, r = e.includes("newtab") || t.includes("newtab");
  if (window.location.href.includes(e) || r && (window.location.pathname.endsWith("/newtab.html") || window.location.pathname === "/newtab.html"))
    return;
  const s = (a) => {
    const d = (a.url || a.pendingUrl || "").toLowerCase();
    return r ? d.includes("newtab.html") || d.startsWith("chrome://newtab") || d.startsWith("edge://newtab") || d.startsWith("chrome-search://local-ntp") || d.includes("chrome-extension://") && d.includes("newtab") || !!(a.title && (a.title.includes("LogicWeaver 新标签页") || a.title === "新标签页" || a.title === "New Tab")) : d.includes(e.toLowerCase());
  };
  if (i?.tabs?.query) {
    i.tabs.query({ currentWindow: !0 }, (a) => {
      const u = a.find(s);
      if (u && u.id != null) {
        if (i.tabs.update(u.id, { active: !0 }), u.windowId != null && i.windows?.update)
          try {
            i.windows.update(u.windowId, { focused: !0 });
          } catch {
          }
      } else
        i.tabs.create({ url: o });
    });
    return;
  }
  const n = document.createElement("a");
  n.href = o, n.target = "_blank", n.rel = "noreferrer", document.body.appendChild(n), n.click(), n.remove();
}
const lt = {
  getSnapshot() {
    return oe(l);
  },
  update(e) {
    const { activeTargetId: t, ...i } = e;
    Object.assign(l, i);
  },
  setMounted(e) {
    l.mounted = e;
  },
  setActiveTools(e) {
    l.activeTools = [...e];
  },
  addActiveTool(e) {
    l.activeTools.includes(e) || l.activeTools.push(e);
  },
  removeActiveTool(e) {
    const t = l.activeTools.indexOf(e);
    t >= 0 && l.activeTools.splice(t, 1);
  },
  triggerItem(e, t) {
    const i = typeof window < "u" ? window.location.pathname + window.location.href : "", o = i.includes("bilibili.html") || i.includes("github.html") || i.includes("aihot.html");
    if (e === "home") {
      if (o) {
        N("newtab.html", "newtab.html");
        return;
      }
      if (m.onHomeClick) {
        m.onHomeClick();
        return;
      }
      const r = document.getElementById("daily-toggle");
      r && r.classList.contains("active") && r.classList.remove("active");
      const s = p.activeId;
      s && E(s), ve(p.activeId), typeof window < "u" && window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      return;
    }
    if (e === "target") {
      const r = {
        "daily-bilibili": "bilibili.html",
        "card-github": "github.html",
        "daily-aihot": "aihot.html"
      };
      if (o) {
        const n = r[t];
        n ? N(n, n) : N("newtab.html", "newtab.html");
        return;
      }
      if (m.onTargetClick) {
        m.onTargetClick(t);
        return;
      }
      const s = window;
      l.activeTargetId === t ? typeof s.exitFullscreenCard == "function" && s.exitFullscreenCard() : typeof s.enterFullscreenCard == "function" && s.enterFullscreenCard(t);
      return;
    }
    if (e === "tool") {
      const r = !!document.getElementById("vue-bili-companions-root");
      if (o && !r) {
        N("newtab.html", "newtab.html");
        return;
      }
      if (!["todoist", "music", "siren", "wallpaper", "stickers", "sync", "multica"].includes(t) && typeof window < "u") {
        const n = window;
        typeof n.exitFullscreenCard == "function" && n.exitFullscreenCard();
      }
      if (m.onToolClick) {
        m.onToolClick(t);
        return;
      }
      L.toggle(t);
      return;
    }
  },
  reorderCards(e) {
    const t = new Map(l.cards.map((r) => [r.id, r])), i = [];
    for (const r of e) {
      const s = t.get(r);
      s && (i.push(s), t.delete(r));
    }
    for (const r of t.values()) i.push(r);
    l.cards = i;
    const o = D();
    G({ ...o, cards: i.map((r) => r.id) });
  },
  reorderTools(e) {
    const t = new Map(l.tools.map((r) => [r.id, r])), i = [];
    for (const r of e) {
      const s = t.get(r);
      s && (i.push(s), t.delete(r));
    }
    for (const r of t.values()) i.push(r);
    l.tools = i;
    const o = D();
    G({ ...o, tools: i.map((r) => r.id) });
  },
  setPosition(e) {
    K(e) && l.position !== e && (l.position = e, Ye(e), typeof window < "u" && window.dispatchEvent(new CustomEvent("logicweaver:dock-position-changed", { detail: e })));
  },
  setActions(e) {
    m = { ...m, ...e };
  }
};
export {
  O as A,
  Fe as S,
  I as a,
  l as b,
  at as c,
  h as d,
  ze as e,
  p as f,
  me as g,
  tt as h,
  he as i,
  Xe as j,
  Ze as k,
  Qe as l,
  lt as m,
  ct as n,
  B as o,
  V as p,
  j as q,
  et as r,
  ve as s,
  rt as t,
  st as u,
  K as v,
  nt as w,
  ot as x,
  it as y,
  _ as z
};
