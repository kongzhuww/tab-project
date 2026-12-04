import { b as te, s as F, r as A, w as ie, a as se } from "./vendor-vue-CDQTI_pw.js";
import { c as oe, w as P, e as E, r as w, l as G, g as ne } from "./window-manager.store-DYh1bOf9.js";
import { s as N, S as re, p as ae } from "./InlineEditStatus.vue_vue_type_style_index_0_scoped_c63d0c6d_lang-Db4hlMrS.js";
import { t as O, p as ce } from "./module-state-B3YxSGkG.js";
import { N as C, c as Q, d as le, H as de, s as ue } from "./history-contract-DZ4kPpbK.js";
const We = [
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
], y = "tab_project_search_slots", f = te(fe());
function fe() {
  if (typeof localStorage > "u")
    return JSON.parse(JSON.stringify(g));
  try {
    const e = localStorage.getItem(y);
    if (e) {
      const t = JSON.parse(e);
      if (Array.isArray(t) && t.length > 0) {
        const i = t.map((s) => {
          const o = g.find((n) => n.id === s.id);
          return o ? {
            ...o,
            ...s,
            isBuiltin: !0
          } : {
            ...s,
            isBuiltin: !1
          };
        });
        if (!i.some((s) => s.enabled))
          for (const s of i)
            s.isBuiltin && (s.enabled = !0);
        return i.some((s) => s.id === "netease") || i.push({ ...g.find((s) => s.id === "netease") }), i.length ? i : JSON.parse(JSON.stringify(g));
      }
    }
  } catch (e) {
    console.warn("[SearchSlots] Failed to parse stored slots:", e);
  }
  return JSON.parse(JSON.stringify(g));
}
typeof chrome < "u" && chrome.storage?.local && chrome.storage.local.get([y], (e) => {
  if (e?.[y] && Array.isArray(e[y])) {
    const t = e[y];
    if (t.length > 0) {
      const i = t.map((s) => {
        const o = g.find((n) => n.id === s.id);
        return o ? {
          ...o,
          ...s,
          isBuiltin: !0
        } : {
          ...s,
          isBuiltin: !1
        };
      });
      if (!i.some((s) => s.enabled))
        for (const s of i)
          s.isBuiltin && (s.enabled = !0);
      i.some((s) => s.id === "netease") || i.push({ ...g.find((s) => s.id === "netease") }), f.value = i.length ? i : JSON.parse(JSON.stringify(g));
    }
  }
});
const $e = F(() => {
  const e = f.value.filter((t) => t.enabled);
  return e.length > 0 ? e : g.slice(0, 1);
});
function V() {
  const e = JSON.parse(JSON.stringify(f.value)), t = JSON.stringify(e);
  try {
    typeof localStorage < "u" && localStorage.setItem(y, t);
  } catch {
  }
  if (typeof chrome < "u" && chrome.storage?.local)
    try {
      chrome.storage.local.set({ [y]: e });
    } catch {
    }
  typeof window < "u" && window.dispatchEvent(new CustomEvent("tab-project:search-slots-updated", {
    detail: e
  }));
}
function Fe(e) {
  const t = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, i = {
    ...e,
    id: t,
    enabled: !0,
    isBuiltin: !1
  };
  return f.value.push(i), V(), i;
}
function Ge(e) {
  const t = f.value.findIndex((i) => i.id === e);
  t !== -1 && (f.value[t].isBuiltin ? f.value[t].enabled = !1 : f.value.splice(t, 1), V());
}
function Qe(e, t) {
  const i = f.value.findIndex((n) => n.id === e);
  if (i === -1) return;
  const s = t === "up" ? i - 1 : i + 1;
  if (s < 0 || s >= f.value.length) return;
  const [o] = f.value.splice(i, 1);
  f.value.splice(s, 0, o), V();
}
function ze() {
  f.value = JSON.parse(JSON.stringify(g)), V();
}
function Ze(e, t) {
  if (e.id === "web")
    return "";
  const i = e.searchUrl;
  if (!i) return "";
  const s = encodeURIComponent(t.trim());
  return i.includes("{query}") ? i.replace(/\{query\}/g, s) : i.includes("%s") ? i.replace(/%s/g, s) : `${i}${i.includes("?") ? "&" : "?"}q=${s}`;
}
const he = "https://music.163.com";
async function J(e, t = {}, i) {
  i?.throwIfAborted();
  let s, o;
  switch (e) {
    case "/login/status":
    case "/user/account":
      s = "/api/nuser/account/get", o = {};
      break;
    case "/user/detail":
      s = `/api/v1/user/detail/${encodeURIComponent(String(t.uid))}`, o = {};
      break;
    case "/user/playlist":
      s = "/api/user/playlist", o = { uid: t.uid, limit: t.limit ?? 100, offset: 0 };
      break;
    case "/playlist/detail":
    case "/playlist/track/all":
      s = "/api/playlist/detail", o = { id: t.id, n: 1e3, s: 0 };
      break;
    case "/likelist":
      s = "/api/song/like/get", o = { uid: t.uid };
      break;
    case "/cloudsearch":
    case "/search":
      s = "/api/search/get/web", o = { s: t.keywords, type: 1, limit: t.limit ?? 60, offset: 0 };
      break;
    case "/lyric":
      s = "/api/song/lyric", o = { id: t.id, lv: -1, kv: -1, tv: -1 };
      break;
    case "/song/url":
    case "/song/url/v1":
      s = "/api/song/enhance/player/url", o = { ids: JSON.stringify([t.id]), br: 32e4 };
      break;
    default:
      throw new Error("此功能暂未接入官网会话，不会回退到第三方音乐节点。");
  }
  const n = new URLSearchParams();
  for (const [u, d] of Object.entries(o))
    d != null && n.set(u, String(d));
  let r;
  try {
    const u = new URL(he + s);
    u.search = n.toString(), r = await fetch(u, {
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
  if (!r.ok) throw new Error(`网易云官网返回 HTTP ${r.status}，请稍后重试。`);
  let a;
  try {
    a = await r.json();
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
const ge = "neteaseCookie", v = "neteaseUserInfo", S = "neteaseLikedSongIds", h = "neteaseRecentPlayedSongs";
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
          S,
          h
        ]);
        t[v] && (this.user = t[v]), Array.isArray(t[S]) && (this.likedSongIds = new Set(t[S])), Array.isArray(t[h]) && (this.recentSongs = t[h]);
      } catch (t) {
        console.warn("[NeteaseService] Init storage error:", t);
      }
    if (!this.recentSongs.length && typeof localStorage < "u")
      try {
        const t = localStorage.getItem(h);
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
  async request(t, i = {}, s) {
    return J(t, i, s);
  }
  // ==========================================================================
  // 用户鉴权与状态
  // ==========================================================================
  getUser() {
    return this.user;
  }
  async connectWebsiteAccount() {
    await this.whenReady();
    const t = await J("/user/account"), i = t.profile || t.data?.profile, s = i?.userId;
    if (!s || typeof i?.nickname != "string")
      throw new Error("未读到官网账户，请先在同一浏览器、同一资料的网易云官网登录，再点击连接；无痕窗口的登录不会自动共用。");
    const o = {
      uid: s,
      nickname: i.nickname,
      avatarUrl: i.avatarUrl || "",
      vipType: Number(i.vipType) || 0,
      isVip: Number(i.vipType) > 0,
      loggedIn: !0
    };
    return typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [v]: o }), this.user = o, this.playlistCache.clear(), this.likedSongIds.clear(), typeof localStorage < "u" && localStorage.removeItem("netease_explicit_logout"), window.dispatchEvent(new Event("netease:account-updated")), o;
  }
  async fetchUserProfile() {
    try {
      let t = null, i = "网易云用户", s = "", o = 0;
      try {
        const n = await this.request("/login/status"), r = n?.data?.profile || n?.profile, a = n?.data?.account || n?.account;
        t = r?.userId || r?.id || a?.id || a?.userId || null, i = r?.nickname || a?.userName || "网易云用户", s = r?.avatarUrl || "", o = r?.vipType || a?.vipType || 0;
      } catch (n) {
        console.warn("[NeteaseService] /login/status warning:", n);
      }
      if (!t)
        try {
          const n = await this.request("/user/account"), r = n?.profile, a = n?.account;
          t = r?.userId || r?.id || a?.id || a?.userId || null, r?.nickname && (i = r.nickname), r?.avatarUrl && (s = r.avatarUrl), (r?.vipType || a?.vipType) && (o = r?.vipType || a?.vipType || 0);
        } catch (n) {
          console.warn("[NeteaseService] /user/account warning:", n);
        }
      if (t && (!s || i === "网易云用户"))
        try {
          const n = await this.request("/user/detail", { uid: t });
          n?.profile && (i = n.profile.nickname || i, s = n.profile.avatarUrl || s, o = n.profile.vipType || o);
        } catch {
        }
      if (t)
        return this.user = {
          uid: t,
          nickname: i,
          avatarUrl: s,
          vipType: o,
          isVip: Number(o) > 0,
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
    this.user = null, this.playlistCache.clear(), this.pendingRequests.clear(), this.likedSongIds.clear(), typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.remove([ge, v, S]), window.dispatchEvent(new Event("netease:account-updated"));
  }
  // ==========================================================================
  // 喜欢歌曲管理
  // ==========================================================================
  async fetchLikedSongs() {
    if (!this.user?.uid) return Array.from(this.likedSongIds);
    try {
      const i = (await this.request("/likelist", { uid: this.user.uid }))?.ids || [];
      return i.length && (this.likedSongIds = new Set(i.map(Number)), typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [S]: Array.from(this.likedSongIds) })), Array.from(this.likedSongIds);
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
    const s = Number(t);
    if (!s) return !1;
    const o = i !== void 0 ? i : !this.likedSongIds.has(s);
    try {
      return await this.request("/like", { id: s, like: o }), o ? this.likedSongIds.add(s) : this.likedSongIds.delete(s), typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [S]: Array.from(this.likedSongIds) }), !0;
    } catch (n) {
      return console.warn("[NeteaseService] toggleLikeSong failed:", n), !1;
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
    } catch (s) {
      return console.warn("[NeteaseService] getUserPlaylists failed:", s), [];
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
  async getPlaylistTracks(t, i = 500, s = 0) {
    if (!t) return [];
    if (this.playlistCache.has(t) && i >= 500 && s === 0) {
      const r = this.playlistCache.get(t);
      if (Date.now() - r.at < 600 * 1e3 && r.songs && r.songs.length)
        return r.songs;
    }
    const o = `${t}_${i}_${s}`;
    if (this.pendingRequests.has(o))
      return await this.pendingRequests.get(o);
    const n = (async () => {
      let r = [];
      try {
        try {
          r = (await this.request("/playlist/track/all", {
            id: t,
            limit: i,
            offset: s
          }))?.songs || [];
        } catch (a) {
          console.warn("[NeteaseService] /playlist/track/all error, fallback to detail:", a);
        }
        !r.length && s === 0 && (r = (await this.request("/playlist/detail", { id: t }))?.playlist?.tracks || []), r.length && i >= 500 && s === 0 && this.playlistCache.set(t, { songs: r, at: Date.now() });
      } finally {
        this.pendingRequests.delete(o);
      }
      return r;
    })();
    return this.pendingRequests.set(o, n), await n;
  }
  async searchSongs(t, i = 60) {
    const s = t.trim();
    if (!s) return [];
    let o = [];
    try {
      o = (await this.request("/cloudsearch", { keywords: s, type: 1, limit: i }))?.result?.songs || [];
    } catch (n) {
      console.warn("[NeteaseService] /cloudsearch failed, fallback to /search:", n);
    }
    if (!o.length)
      try {
        o = (await this.request("/search", { keywords: s, limit: i }))?.result?.songs || [];
      } catch (n) {
        console.warn("[NeteaseService] /search failed:", n);
      }
    return o;
  }
  // ==========================================================================
  // 音源 URL 与 歌词获取
  // ==========================================================================
  async getSongAudioUrl(t, i = "standard") {
    let s = "";
    try {
      s = (await this.request("/song/url/v1", { id: t, level: i }))?.data?.[0]?.url || "";
    } catch {
    }
    if (!s)
      try {
        s = (await this.request("/song/url", { id: t }))?.data?.[0]?.url || "";
      } catch {
      }
    return s || (s = `https://music.163.com/song/media/outer/url?id=${t}.mp3`), s;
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
      if (this.recentSongs = this.recentSongs.filter((i) => String(i.id) !== String(t.id)), this.recentSongs.unshift(t), this.recentSongs.length > 50 && (this.recentSongs = this.recentSongs.slice(0, 50)), typeof chrome < "u" && chrome.storage?.local && chrome.storage.local.set({ [h]: this.recentSongs }), typeof localStorage < "u")
        try {
          localStorage.setItem(h, JSON.stringify(this.recentSongs));
        } catch {
        }
      typeof window < "u" && window.dispatchEvent(new CustomEvent("netease:recent-updated", { detail: this.recentSongs }));
    }
  }
  async clearRecentSongs() {
    if (await this.whenReady(), this.recentSongs = [], typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.remove(h), typeof localStorage < "u")
      try {
        localStorage.removeItem(h);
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
        const s = await this.request("/record/recent/song", { limit: t });
        Array.isArray(s?.data?.list) && s.data.list.length > 0 && (i = s.data.list);
      } catch {
      }
      if (!i.length && this.user?.uid)
        try {
          const s = await this.request("/user/record", { uid: this.user.uid, type: 1 });
          Array.isArray(s?.weekData) && s.weekData.length > 0 ? i = s.weekData : Array.isArray(s?.allData) && s.allData.length > 0 && (i = s.allData);
        } catch {
        }
      if (i.length > 0) {
        const s = i.map((o) => {
          const n = o.data || o.song || o;
          return !n || !n.id ? null : {
            id: n.id,
            name: n.name || n.title || "未知曲目",
            artists: n.ar || n.artists || [],
            ar: n.ar || n.artists || [],
            album: n.al || n.album || {},
            al: n.al || n.album || {},
            dt: n.dt || n.duration || 0,
            duration: n.dt || n.duration || 0,
            picUrl: n.al?.picUrl || n.album?.picUrl || n.picUrl || "",
            coverUrl: n.al?.picUrl || n.album?.picUrl || n.picUrl || "",
            playTime: o.playTime || 0
          };
        }).filter(Boolean);
        if (s.length > 0) {
          const o = new Set(s.map((r) => String(r.id))), n = this.recentSongs.filter((r) => !o.has(String(r.id)));
          if (this.recentSongs = [...s, ...n].slice(0, 60), typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [h]: this.recentSongs }), typeof localStorage < "u")
            try {
              localStorage.setItem(h, JSON.stringify(this.recentSongs));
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
const pe = k.getInstance();
typeof window < "u" && (window.LogicWeaverNeteaseService = pe);
const I = A({ visible: !1, pendingWrites: 0 }), x = /* @__PURE__ */ new Set();
function Xe(e) {
  return x.add(e), () => {
    x.delete(e);
  };
}
function me() {
  for (const e of x) e();
}
async function et(e) {
  I.pendingWrites++;
  try {
    return await e();
  } finally {
    I.pendingWrites--;
  }
}
const Y = [
  "todoist",
  "card-github",
  "daily-aihot",
  "daily-bilibili",
  "multica"
], _ = "lw_active_card";
function we() {
  try {
    if (typeof localStorage < "u" && localStorage.removeItem(_), typeof window < "u" && window.location?.hash) {
      const e = window.location.hash.replace(/^#/, "");
      if (Y.includes(e))
        return e;
    }
    if (typeof sessionStorage < "u") {
      const e = sessionStorage.getItem(_);
      if (e && Y.includes(e))
        return e;
    }
  } catch {
  }
  return null;
}
const p = A({
  activeId: we()
});
typeof window < "u" && ie(
  () => p.activeId,
  (e) => {
    try {
      e ? (sessionStorage.setItem(_, e), window.location.hash !== `#${e}` && history.replaceState(null, "", `#${e}`)) : (sessionStorage.removeItem(_), window.location.hash && history.replaceState(null, "", window.location.pathname + window.location.search));
    } catch {
    }
  },
  { immediate: !0 }
);
let D;
function tt(e) {
  D = e;
}
function M(e) {
  if (!D) throw new Error("Fullscreen card host not ready");
  D.enter(e);
}
function U(e) {
  p.activeId === e && D?.exit();
}
function ye(e) {
  typeof document > "u" || (document.documentElement?.classList.remove("has-card-fullscreen"), document.body && (document.body.classList.toggle("has-card-fullscreen", !!e), document.body.dataset.page = e ? "daily" : "home"));
}
const ve = {
  "bilibili.html": "daily-bilibili",
  "github.html": "card-github",
  "aihot.html": "daily-aihot"
};
function z() {
  return typeof location > "u" ? null : ve[location.pathname.split("/").pop() || ""] || null;
}
const it = F(() => {
  const e = z() || p.activeId;
  if (e) return e;
  const t = oe.activeId;
  return t && P.isActive(t) ? t : "home";
}), Se = {
  schemaVersion: 1,
  id: "card-github",
  title: "github插件",
  icon: "assets/nav-github.svg",
  presentation: "card",
  dockBefore: "daily-aihot",
  rootId: "card-github",
  settingsKeys: ["ghUser", "ghToken", "ghAiServiceConfigV1", "ghArchifyWebhookUrl"],
  capabilities: ["workspace:fullscreen", "view:retained", "github:repositories"],
  loadView: () => import("./GitHubWorkspaceCard-_ml1aBdF.js").then((e) => e.default),
  lifecycle: {
    isVisible: () => p.activeId === "card-github",
    open: () => M("card-github"),
    hide: () => U("card-github"),
    // Existing card menus do not expose Quit/Reload. Do not introduce a destructive new path
    // until settings drafts and every child editor provide an aggregate unmount guard.
    canUnmount: () => !1,
    unmountBlockedMessage: "GitHub 工作区保留原有隐藏保活设计；尚未开放独立退出/重载，以免丢失草稿。"
  }
}, be = {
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
  loadView: () => import("./BilibiliWorkspace-BrzTLLRb.js").then((e) => e.default),
  lifecycle: {
    isVisible: () => p.activeId === "daily-bilibili",
    open: () => M("daily-bilibili"),
    hide: () => U("daily-bilibili"),
    // Hide must not dispose shared radio/player state or interrupt folder/cache operations.
    canUnmount: () => !1,
    unmountBlockedMessage: "B站收藏保留原有隐藏保活设计；尚未开放独立退出/重载，以免打断播放、收藏或缓存操作。"
  }
}, ke = {
  schemaVersion: 1,
  id: "daily-aihot",
  title: "ai hot插件",
  icon: "assets/nav-aihot.svg",
  presentation: "card",
  rootId: "daily-aihot",
  // Existing localStorage preferences; registration neither reads nor migrates them.
  settingsKeys: ["lw-info-feed-view", "lw-aihot-feed-cat", "lw-aihot-feed-window"],
  capabilities: ["workspace:fullscreen", "view:retained", "aihot:aggregate"],
  loadView: () => import("./AihotFeed-Bp212mCM.js").then((e) => e.default),
  lifecycle: {
    isVisible: () => p.activeId === "daily-aihot",
    open: () => M("daily-aihot"),
    hide: () => U("daily-aihot"),
    // Keep the original retained card. Its view owns list activity;
    // the separate article reader is not owned or closed by this module.
    canUnmount: () => !1,
    unmountBlockedMessage: "AI HOT 保留原有隐藏保活设计；尚未开放独立退出/重载。"
  }
}, Ie = {
  schemaVersion: 1,
  id: "stickers",
  title: "表情包模块",
  emoji: "😺",
  // Keep the chat picker's library management window without a standalone Dock entry.
  showInDock: !1,
  rootId: "vue-stickers-dialog-root",
  settingsKeys: re,
  capabilities: ["folder:explicit-permission", "image:explicit-save-delete", "image:local-preview", "image:clipboard"],
  loadView: () => import("./StickersDialog-DCHEwTrc.js").then((e) => e.default),
  lifecycle: {
    isVisible: () => N.visible,
    open: () => {
      N.visible = !0;
    },
    hide: () => {
      N.visible = !1, ae();
    },
    canUnmount: () => N.pendingWrites === 0,
    unmountBlockedMessage: "图片保存/删除、目录授权或偏好正在处理，暂不能退出/重载；可以先隐藏，已提交操作不会撤回。"
  }
}, Te = "neteaseApiUrl", Ce = [Te], Ee = {
  schemaVersion: 1,
  id: "music",
  title: "网易云模块",
  icon: "assets/netease.svg",
  rootId: "vue-music-workspace-root",
  settingsKeys: Ce,
  capabilities: ["catalog:read", "settings:endpoint", "account:explicit-login-logout", "playback:shared-home-controls"],
  loadView: () => import("./MusicWorkspaceDialog-BWuDwNCJ.js").then((e) => e.default),
  lifecycle: {
    isVisible: () => I.visible,
    open: () => {
      I.visible = !0;
    },
    hide: () => {
      I.visible = !1, me();
    },
    canUnmount: () => I.pendingWrites === 0,
    unmountBlockedMessage: "节点保存、登录确认/退出或记录写入正在处理，暂不能退出/重载；可以隐藏。退出窗口不会停止首页播放。"
  }
}, L = A({
  visible: !1,
  pendingReads: 0
}), B = /* @__PURE__ */ new Set();
function st(e) {
  return B.add(e), () => {
    B.delete(e);
  };
}
function Ae() {
  for (const e of B)
    e();
}
const Ue = {
  schemaVersion: 1,
  id: "siren",
  title: "莱茵唱片",
  icon: "assets/siren.svg",
  emoji: "💿",
  rootId: "vue-siren-workspace-root",
  settingsKeys: [],
  capabilities: ["catalog:read", "playback:shared-home-controls"],
  loadView: () => import("./RhineMusicDialog-DBstMXjG.js").then((e) => e.default),
  lifecycle: {
    isVisible: () => L.visible,
    open: () => {
      L.visible = !0;
    },
    hide: () => {
      L.visible = !1, Ae();
    },
    canUnmount: () => !0
  }
}, Ne = Object.freeze([
  "todoistToken",
  "todoistActiveProjectIdV1"
]), Oe = {
  schemaVersion: 1,
  id: "todoist",
  title: "todoist",
  icon: "assets/nav-todoist.svg",
  dockBefore: "stickers",
  rootId: "todoist",
  settingsKeys: Ne,
  capabilities: ["view:retained", "tasks:read-write", "attachments:explicit-upload", "settings:account-rules", "calendar:shared"],
  loadView: () => import("./TodoistWorkspace-BkUuxHj4.js").then((e) => e.default),
  lifecycle: {
    isVisible: () => O.visible,
    open: () => {
      O.visible = !0;
    },
    hide: () => {
      O.visible = !1, ce();
    },
    canUnmount: () => O.pendingWrites === 0,
    unmountBlockedMessage: "任务、附件、评论或配置正在写入，暂不能退出/重载；可以隐藏。首页限时任务和独立日历不会随窗口退出停止。"
  }
};
let H = Promise.resolve();
function T(e, t) {
  const i = async () => {
    if (typeof chrome > "u" || !chrome.storage?.local)
      throw new Error("Chrome storage API unavailable");
    const o = await chrome.storage.local.get(C), n = Q(o[C]);
    if (e === "list")
      return n;
    if (e === "append") {
      const r = le(t);
      r.createdAt = Date.now(), r.read = !1, n.items.some((a) => a.id === r.id) || n.items.unshift(r), n.items = n.items.slice(0, de);
    } else if (e === "read-all")
      n.items = n.items.map((r) => ({ ...r, read: !0 }));
    else if (e === "clear")
      n.items = [];
    else if (e === "read" || e === "remove") {
      if (typeof t != "string" || t.length > 200)
        throw new Error("Invalid notification id");
      e === "remove" ? n.items = n.items.filter((r) => r.id !== t) : n.items = n.items.map((r) => r.id === t ? { ...r, read: !0 } : r);
    } else
      throw new Error("Invalid history operation");
    return n.version++, await chrome.storage.local.set({ [C]: n }), n;
  }, s = H.then(async () => typeof navigator < "u" && navigator.locks ? await navigator.locks.request("tab-project:notification-history", async () => await i()) : await i());
  return H = s.catch(() => {
  }), s;
}
const c = A({
  isOpen: !1,
  loading: !1,
  saving: !1,
  error: "",
  version: -1,
  items: []
});
let W = !1;
function b(e) {
  e.version < c.version || (c.version = e.version, c.items = e.items);
}
const ot = {
  state: c,
  start() {
    W || (W = !0, typeof chrome < "u" && chrome.storage?.onChanged && chrome.storage.onChanged.addListener((e, t) => {
      if (!(t !== "local" || !e[C]))
        try {
          b(Q(e[C].newValue));
        } catch {
          c.error = "通知历史格式异常，未覆盖当前记录。";
        }
    }), this.refresh());
  },
  async refresh() {
    c.loading = !0;
    try {
      const e = await T("list");
      b(e), c.error = "";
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
        const t = await T("read", e);
        b(t), c.error = "";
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
        const e = await T("read-all");
        b(e), c.error = "";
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
        const t = await T("remove", e);
        b(t), c.error = "";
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
        const e = await T("clear");
        b(e), c.error = "";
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
          const { openTodoistTask: i } = await import("./task-navigation-ea-3eXwS.js");
          i(t.taskId);
        } else if (t.type === "github-repository") {
          const { githubRepoDetailController: i } = await import("./repo-detail-store-C_T1YnQV.js").then((s) => s.r);
          i.open(t.fullName);
        } else if (t.type === "bili-video") {
          const { biliMiniPlayerController: i } = await import("./mini-player-store-DKYv2z8A.js");
          await i.openVideo({ bvid: t.bvid, aid: t.aid });
        } else if (t.type === "bili-messages") {
          const { biliMessagePanelController: i } = await import("./message-panel-store-DjeGKbL6.js");
          i.openPanel();
        } else {
          const { getDockModule: i } = await import("./window-manager.store-DYh1bOf9.js").then((o) => o.h);
          if (!i(t.moduleId)) throw new Error();
          const { windowManagerController: s } = await import("./window-manager.store-DYh1bOf9.js").then((o) => o.j);
          s.open(t.moduleId);
        }
        this.close();
      } catch {
        c.error = "通知对应页面暂不能打开，记录已保留。";
      }
  }
};
function Re(e) {
  return e.filter((t) => t.appType === "ai-workspace" && !t.read).length;
}
const _e = {
  schemaVersion: 1,
  id: "multica",
  title: "AI 工作区",
  icon: "assets/nav-ai.svg",
  emoji: "✦",
  presentation: "card",
  rootId: "multica",
  settingsKeys: [],
  capabilities: ["workspace:fullscreen", "ai:native", "ai:byok"],
  badgeCount: () => Re(c.items),
  loadView: () => import("./AiWorkspaceDialog-BXytL1xM.js").then((e) => e.default),
  lifecycle: {
    isVisible: () => p.activeId === "multica",
    canOpen: () => E.isInstalled("multica"),
    open: () => {
      E.isInstalled("multica") && M("multica");
    },
    hide: () => U("multica")
  }
};
w(_e);
w(Oe);
w(Ie);
w(Ee);
w(Ue);
w(ke);
w(Se);
w(be);
function De(e) {
  const t = e.map((i) => ({ ...i }));
  for (const i of G()) {
    if (i.presentation !== "card" || i.showInDock === !1) continue;
    if (t.some((n) => n.id === i.id)) throw new Error("Duplicate workspace card entry");
    const s = { id: i.id, title: i.title, icon: i.icon }, o = i.dockBefore ? t.findIndex((n) => n.id === i.dockBefore) : -1;
    t.splice(o < 0 ? t.length : o, 0, s);
  }
  return t;
}
function qe(e) {
  const t = e.map((i) => ({ ...i }));
  for (const i of G()) {
    if (i.showInDock === !1 || i.presentation === "card") continue;
    if (t.some((n) => n.id === i.id)) throw new Error("Dock module duplicated in legacy tools");
    const s = { id: i.id, title: i.title, icon: i.icon, emoji: i.emoji }, o = i.dockBefore ? t.findIndex((n) => n.id === i.dockBefore) : -1;
    t.splice(o < 0 ? t.length : o, 0, s);
  }
  return t;
}
function Ve(e) {
  const t = e.find((i) => i.id === "daily-bilibili");
  return t ? [t, ...e.filter((i) => i !== t)] : [...e];
}
const Me = Ve(De([])), Le = qe([]), Z = "logicweaver_dock_custom_order", K = "logicweaver_dock_position";
function j(e) {
  return e === "bottom" || e === "left" || e === "right" || e === "top";
}
function xe() {
  try {
    if (typeof localStorage < "u") {
      const e = localStorage.getItem(K);
      if (j(e)) return e;
    }
  } catch {
  }
  return "bottom";
}
function Be(e) {
  try {
    typeof localStorage < "u" && localStorage.setItem(K, e);
  } catch {
  }
}
function q() {
  try {
    if (typeof localStorage < "u") {
      const e = localStorage.getItem(Z);
      if (e) return JSON.parse(e) || {};
    }
  } catch {
  }
  return {};
}
function $(e) {
  try {
    typeof localStorage < "u" && localStorage.setItem(Z, JSON.stringify(e));
  } catch {
  }
}
function X() {
  const e = Le.filter((i) => E.isInstalled(i.id)), t = q().tools;
  if (Array.isArray(t) && t.length > 0) {
    const i = new Map(e.map((o) => [o.id, o])), s = [];
    for (const o of t) {
      const n = i.get(o);
      n && (s.push(n), i.delete(o));
    }
    for (const o of i.values())
      s.push(o);
    return s;
  }
  return e;
}
function ee() {
  const e = Me.filter((i) => E.isInstalled(i.id)), t = q().cards;
  if (Array.isArray(t) && t.length > 0) {
    const i = new Map(e.map((o) => [o.id, o])), s = [];
    for (const o of t) {
      const n = i.get(o);
      n && (s.push(n), i.delete(o));
    }
    for (const o of i.values())
      s.push(o);
    return s;
  }
  return e;
}
const Pe = () => ({
  mounted: !1,
  get activeTargetId() {
    return z() || p.activeId || "";
  },
  activeTools: [],
  cards: ee(),
  tools: X(),
  position: xe()
}), l = A(Pe());
typeof window < "u" && (window.addEventListener("logicweaver:dock-modules-changed", () => {
  for (const e of [...l.tools, ...l.cards])
    E.isInstalled(e.id) || ne(e.id)?.lifecycle.hide();
  l.tools = X(), l.cards = ee();
}), window.addEventListener("storage", (e) => {
  e.key === K && j(e.newValue) && (l.position = e.newValue);
}));
P.onStateChange((e) => {
  l.activeTools = [...e];
});
let m = {};
function R(e, t) {
  const i = window.chrome, s = i?.runtime?.getURL ? i.runtime.getURL(t) : t, o = e.includes("newtab") || t.includes("newtab");
  if (window.location.href.includes(e) || o && (window.location.pathname.endsWith("/newtab.html") || window.location.pathname === "/newtab.html"))
    return;
  const n = (a) => {
    const d = (a.url || a.pendingUrl || "").toLowerCase();
    return o ? d.includes("newtab.html") || d.startsWith("chrome://newtab") || d.startsWith("edge://newtab") || d.startsWith("chrome-search://local-ntp") || d.includes("chrome-extension://") && d.includes("newtab") || !!(a.title && (a.title.includes("LogicWeaver 新标签页") || a.title === "新标签页" || a.title === "New Tab")) : d.includes(e.toLowerCase());
  };
  if (i?.tabs?.query) {
    i.tabs.query({ currentWindow: !0 }, (a) => {
      const u = a.find(n);
      if (u && u.id != null) {
        if (i.tabs.update(u.id, { active: !0 }), u.windowId != null && i.windows?.update)
          try {
            i.windows.update(u.windowId, { focused: !0 });
          } catch {
          }
      } else
        i.tabs.create({ url: s });
    });
    return;
  }
  const r = document.createElement("a");
  r.href = s, r.target = "_blank", r.rel = "noreferrer", document.body.appendChild(r), r.click(), r.remove();
}
const nt = {
  getSnapshot() {
    return se(l);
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
    const i = typeof window < "u" ? window.location.pathname + window.location.href : "", s = i.includes("bilibili.html") || i.includes("github.html") || i.includes("aihot.html");
    if (e === "home") {
      if (s) {
        R("newtab.html", "newtab.html");
        return;
      }
      if (m.onHomeClick) {
        m.onHomeClick();
        return;
      }
      const o = document.getElementById("daily-toggle");
      o && o.classList.contains("active") && o.classList.remove("active");
      const n = p.activeId;
      n && U(n), ye(p.activeId), typeof window < "u" && window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      return;
    }
    if (e === "target") {
      const o = {
        "daily-bilibili": "bilibili.html",
        "card-github": "github.html",
        "daily-aihot": "aihot.html"
      };
      if (s) {
        const r = o[t];
        r ? R(r, r) : R("newtab.html", "newtab.html");
        return;
      }
      if (m.onTargetClick) {
        m.onTargetClick(t);
        return;
      }
      const n = window;
      l.activeTargetId === t ? typeof n.exitFullscreenCard == "function" && n.exitFullscreenCard() : typeof n.enterFullscreenCard == "function" && n.enterFullscreenCard(t);
      return;
    }
    if (e === "tool") {
      const o = !!document.getElementById("vue-bili-companions-root");
      if (s && !o) {
        R("newtab.html", "newtab.html");
        return;
      }
      if (!["todoist", "music", "siren", "wallpaper", "stickers", "sync", "multica"].includes(t) && typeof window < "u") {
        const r = window;
        typeof r.exitFullscreenCard == "function" && r.exitFullscreenCard();
      }
      if (m.onToolClick) {
        m.onToolClick(t);
        return;
      }
      P.toggle(t);
      return;
    }
  },
  reorderCards(e) {
    const t = new Map(l.cards.map((o) => [o.id, o])), i = [];
    for (const o of e) {
      const n = t.get(o);
      n && (i.push(n), t.delete(o));
    }
    for (const o of t.values()) i.push(o);
    l.cards = i;
    const s = q();
    $({ ...s, cards: i.map((o) => o.id) });
  },
  reorderTools(e) {
    const t = new Map(l.tools.map((o) => [o.id, o])), i = [];
    for (const o of e) {
      const n = t.get(o);
      n && (i.push(n), t.delete(o));
    }
    for (const o of t.values()) i.push(o);
    l.tools = i;
    const s = q();
    $({ ...s, tools: i.map((o) => o.id) });
  },
  setPosition(e) {
    j(e) && l.position !== e && (l.position = e, Be(e), typeof window < "u" && window.dispatchEvent(new CustomEvent("logicweaver:dock-position-changed", { detail: e })));
  },
  setActions(e) {
    m = { ...m, ...e };
  }
};
export {
  _ as A,
  We as S,
  I as a,
  ye as b,
  l as c,
  it as d,
  f as e,
  p as f,
  $e as g,
  pe as h,
  Ze as i,
  Qe as j,
  Ge as k,
  Fe as l,
  nt as m,
  ot as n,
  M as o,
  V as p,
  j as q,
  ze as r,
  L as s,
  tt as t,
  Xe as u,
  st as v,
  et as w,
  T as x
};
