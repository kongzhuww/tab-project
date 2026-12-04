import { b as X, s as W, r as q, w as ee, a as te } from "./vendor-vue-CDQTI_pw.js";
import { c as ie, w as B, e as E, r as y, l as $, g as se } from "./window-manager.store-C3q1GGxz.js";
import { s as U, S as oe, p as re } from "./InlineEditStatus.vue_vue_type_style_index_0_scoped_c63d0c6d_lang-Db4hlMrS.js";
import { t as N, p as ne } from "./module-state-B3YxSGkG.js";
import { N as C, c as F, d as ae, H as ce, s as le } from "./history-contract-DZ4kPpbK.js";
const Je = [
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
], w = "tab_project_search_slots", f = X(de());
function de() {
  if (typeof localStorage > "u")
    return JSON.parse(JSON.stringify(g));
  try {
    const t = localStorage.getItem(w);
    if (t) {
      const e = JSON.parse(t);
      if (Array.isArray(e) && e.length > 0) {
        const i = e.map((s) => {
          const o = g.find((r) => r.id === s.id);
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
  } catch (t) {
    console.warn("[SearchSlots] Failed to parse stored slots:", t);
  }
  return JSON.parse(JSON.stringify(g));
}
typeof chrome < "u" && chrome.storage?.local && chrome.storage.local.get([w], (t) => {
  if (t?.[w] && Array.isArray(t[w])) {
    const e = t[w];
    if (e.length > 0) {
      const i = e.map((s) => {
        const o = g.find((r) => r.id === s.id);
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
const je = W(() => {
  const t = f.value.filter((e) => e.enabled);
  return t.length > 0 ? t : g.slice(0, 1);
});
function V() {
  const t = JSON.parse(JSON.stringify(f.value)), e = JSON.stringify(t);
  try {
    typeof localStorage < "u" && localStorage.setItem(w, e);
  } catch {
  }
  if (typeof chrome < "u" && chrome.storage?.local)
    try {
      chrome.storage.local.set({ [w]: t });
    } catch {
    }
  typeof window < "u" && window.dispatchEvent(new CustomEvent("tab-project:search-slots-updated", {
    detail: t
  }));
}
function Ye(t) {
  const e = `custom_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`, i = {
    ...t,
    id: e,
    enabled: !0,
    isBuiltin: !1
  };
  return f.value.push(i), V(), i;
}
function He(t) {
  const e = f.value.findIndex((i) => i.id === t);
  e !== -1 && (f.value[e].isBuiltin ? f.value[e].enabled = !1 : f.value.splice(e, 1), V());
}
function We(t, e) {
  const i = f.value.findIndex((r) => r.id === t);
  if (i === -1) return;
  const s = e === "up" ? i - 1 : i + 1;
  if (s < 0 || s >= f.value.length) return;
  const [o] = f.value.splice(i, 1);
  f.value.splice(s, 0, o), V();
}
function $e() {
  f.value = JSON.parse(JSON.stringify(g)), V();
}
function Fe(t, e) {
  if (t.id === "web")
    return "";
  const i = t.searchUrl;
  if (!i) return "";
  const s = encodeURIComponent(e.trim());
  return i.includes("{query}") ? i.replace(/\{query\}/g, s) : i.includes("%s") ? i.replace(/%s/g, s) : `${i}${i.includes("?") ? "&" : "?"}q=${s}`;
}
const ue = "https://music.163.com";
async function K(t, e = {}, i) {
  i?.throwIfAborted();
  let s, o;
  switch (t) {
    case "/login/status":
    case "/user/account":
      s = "/api/nuser/account/get", o = {};
      break;
    case "/user/detail":
      s = `/api/v1/user/detail/${encodeURIComponent(String(e.uid))}`, o = {};
      break;
    case "/user/playlist":
      s = "/api/user/playlist", o = { uid: e.uid, limit: e.limit ?? 100, offset: 0 };
      break;
    case "/playlist/detail":
    case "/playlist/track/all":
      s = "/api/playlist/detail", o = { id: e.id, n: 1e3, s: 0 };
      break;
    case "/likelist":
      s = "/api/song/like/get", o = { uid: e.uid };
      break;
    case "/cloudsearch":
    case "/search":
      s = "/api/search/get/web", o = { s: e.keywords, type: 1, limit: e.limit ?? 60, offset: 0 };
      break;
    case "/lyric":
      s = "/api/song/lyric", o = { id: e.id, lv: -1, kv: -1, tv: -1 };
      break;
    case "/song/url":
    case "/song/url/v1":
      s = "/api/song/enhance/player/url", o = { ids: JSON.stringify([e.id]), br: 32e4 };
      break;
    default:
      throw new Error("此功能暂未接入官网会话，不会回退到第三方音乐节点。");
  }
  const r = new URLSearchParams();
  for (const [u, d] of Object.entries(o))
    d != null && r.set(u, String(d));
  let n;
  try {
    const u = new URL(ue + s);
    u.search = r.toString(), n = await fetch(u, {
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
  if ((t === "/playlist/detail" || t === "/playlist/track/all") && !a.playlist && a.result && (a.playlist = a.result), t === "/playlist/track/all") {
    const u = a.playlist?.tracks || [], d = Number(e.offset) || 0;
    return { ...a, songs: u.slice(d, d + (Number(e.limit) || 500)) };
  }
  return a;
}
const fe = "neteaseCookie", v = "neteaseUserInfo", S = "neteaseLikedSongIds", h = "neteaseRecentPlayedSongs";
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
        const e = await chrome.storage.local.get([
          v,
          S,
          h
        ]);
        e[v] && (this.user = e[v]), Array.isArray(e[S]) && (this.likedSongIds = new Set(e[S])), Array.isArray(e[h]) && (this.recentSongs = e[h]);
      } catch (e) {
        console.warn("[NeteaseService] Init storage error:", e);
      }
    if (!this.recentSongs.length && typeof localStorage < "u")
      try {
        const e = localStorage.getItem(h);
        if (e) {
          const i = JSON.parse(e);
          Array.isArray(i) && i.length && (this.recentSongs = i);
        }
      } catch {
      }
    typeof window < "u" && window.dispatchEvent(new CustomEvent("netease:recent-updated", { detail: this.recentSongs }));
  }
  // ==========================================================================
  // HTTP 底层通用请求封装 (带时间戳、Cookie、超时防抖)
  // ==========================================================================
  async request(e, i = {}, s) {
    return K(e, i, s);
  }
  // ==========================================================================
  // 用户鉴权与状态
  // ==========================================================================
  getUser() {
    return this.user;
  }
  async connectWebsiteAccount() {
    await this.whenReady();
    const e = await K("/user/account"), i = e.profile || e.data?.profile, s = i?.userId;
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
      let e = null, i = "网易云用户", s = "", o = 0;
      try {
        const r = await this.request("/login/status"), n = r?.data?.profile || r?.profile, a = r?.data?.account || r?.account;
        e = n?.userId || n?.id || a?.id || a?.userId || null, i = n?.nickname || a?.userName || "网易云用户", s = n?.avatarUrl || "", o = n?.vipType || a?.vipType || 0;
      } catch (r) {
        console.warn("[NeteaseService] /login/status warning:", r);
      }
      if (!e)
        try {
          const r = await this.request("/user/account"), n = r?.profile, a = r?.account;
          e = n?.userId || n?.id || a?.id || a?.userId || null, n?.nickname && (i = n.nickname), n?.avatarUrl && (s = n.avatarUrl), (n?.vipType || a?.vipType) && (o = n?.vipType || a?.vipType || 0);
        } catch (r) {
          console.warn("[NeteaseService] /user/account warning:", r);
        }
      if (e && (!s || i === "网易云用户"))
        try {
          const r = await this.request("/user/detail", { uid: e });
          r?.profile && (i = r.profile.nickname || i, s = r.profile.avatarUrl || s, o = r.profile.vipType || o);
        } catch {
        }
      if (e)
        return this.user = {
          uid: e,
          nickname: i,
          avatarUrl: s,
          vipType: o,
          isVip: Number(o) > 0,
          loggedIn: !0
        }, typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [v]: this.user }), await this.fetchLikedSongs(), this.user;
    } catch (e) {
      console.warn("[NeteaseService] fetchUserProfile failed:", e);
    }
    return null;
  }
  // ==========================================================================
  // Cookie 自动嗅探与应用登录
  // ==========================================================================
  async logout() {
    this.user = null, this.playlistCache.clear(), this.pendingRequests.clear(), this.likedSongIds.clear(), typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.remove([fe, v, S]), window.dispatchEvent(new Event("netease:account-updated"));
  }
  // ==========================================================================
  // 喜欢歌曲管理
  // ==========================================================================
  async fetchLikedSongs() {
    if (!this.user?.uid) return Array.from(this.likedSongIds);
    try {
      const i = (await this.request("/likelist", { uid: this.user.uid }))?.ids || [];
      return i.length && (this.likedSongIds = new Set(i.map(Number)), typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [S]: Array.from(this.likedSongIds) })), Array.from(this.likedSongIds);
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
  async toggleLikeSong(e, i) {
    const s = Number(e);
    if (!s) return !1;
    const o = i !== void 0 ? i : !this.likedSongIds.has(s);
    try {
      return await this.request("/like", { id: s, like: o }), o ? this.likedSongIds.add(s) : this.likedSongIds.delete(s), typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [S]: Array.from(this.likedSongIds) }), !0;
    } catch (r) {
      return console.warn("[NeteaseService] toggleLikeSong failed:", r), !1;
    }
  }
  // ==========================================================================
  // 歌单与歌曲检索
  // ==========================================================================
  async getUserPlaylists(e) {
    const i = e || this.user?.uid;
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
    } catch (e) {
      return console.warn("[NeteaseService] getToplists failed:", e), [];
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
    const e = await this.getToplists();
    return e && e.length ? e : [
      { id: 3778678, name: "云音乐热歌榜", trackCount: 200, coverImgUrl: "https://p1.music.126.net/Gh3G65F3eJ9vP_aQc6t2YQ==/109951165682855118.jpg" },
      { id: 3779629, name: "云音乐新歌榜", trackCount: 100, coverImgUrl: "https://p1.music.126.net/N2HO5xfYEqyvgnqfMrrKPA==/109951165682845667.jpg" },
      { id: 19723756, name: "云音乐飙升榜", trackCount: 100, coverImgUrl: "https://p1.music.126.net/sBzD11nforcuh1urispgOQ==/109951165682860472.jpg" },
      { id: 2884035, name: "网易原创歌曲榜", trackCount: 100, coverImgUrl: "https://p1.music.126.net/H4a8b79k8O9Zl_Kx_Yn16Q==/109951165682859758.jpg" }
    ];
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
  async getPlaylistTracks(e, i = 500, s = 0) {
    if (!e) return [];
    if (this.playlistCache.has(e) && i >= 500 && s === 0) {
      const n = this.playlistCache.get(e);
      if (Date.now() - n.at < 600 * 1e3 && n.songs && n.songs.length)
        return n.songs;
    }
    const o = `${e}_${i}_${s}`;
    if (this.pendingRequests.has(o))
      return await this.pendingRequests.get(o);
    const r = (async () => {
      let n = [];
      try {
        try {
          n = (await this.request("/playlist/track/all", {
            id: e,
            limit: i,
            offset: s
          }))?.songs || [];
        } catch (a) {
          console.warn("[NeteaseService] /playlist/track/all error, fallback to detail:", a);
        }
        !n.length && s === 0 && (n = (await this.request("/playlist/detail", { id: e }))?.playlist?.tracks || []), n.length && i >= 500 && s === 0 && this.playlistCache.set(e, { songs: n, at: Date.now() });
      } finally {
        this.pendingRequests.delete(o);
      }
      return n;
    })();
    return this.pendingRequests.set(o, r), await r;
  }
  async searchSongs(e, i = 60) {
    const s = e.trim();
    if (!s) return [];
    let o = [];
    try {
      o = (await this.request("/cloudsearch", { keywords: s, type: 1, limit: i }))?.result?.songs || [];
    } catch (r) {
      console.warn("[NeteaseService] /cloudsearch failed, fallback to /search:", r);
    }
    if (!o.length)
      try {
        o = (await this.request("/search", { keywords: s, limit: i }))?.result?.songs || [];
      } catch (r) {
        console.warn("[NeteaseService] /search failed:", r);
      }
    return o;
  }
  // ==========================================================================
  // 音源 URL 与 歌词获取
  // ==========================================================================
  async getSongAudioUrl(e, i = "standard") {
    let s = "";
    try {
      s = (await this.request("/song/url/v1", { id: e, level: i }))?.data?.[0]?.url || "";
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
      if (this.recentSongs = this.recentSongs.filter((i) => String(i.id) !== String(e.id)), this.recentSongs.unshift(e), this.recentSongs.length > 50 && (this.recentSongs = this.recentSongs.slice(0, 50)), typeof chrome < "u" && chrome.storage?.local && chrome.storage.local.set({ [h]: this.recentSongs }), typeof localStorage < "u")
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
  async fetchAccountRecentSongs(e = 60) {
    try {
      let i = [];
      try {
        const s = await this.request("/record/recent/song", { limit: e });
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
          const r = o.data || o.song || o;
          return !r || !r.id ? null : {
            id: r.id,
            name: r.name || r.title || "未知曲目",
            artists: r.ar || r.artists || [],
            ar: r.ar || r.artists || [],
            album: r.al || r.album || {},
            al: r.al || r.album || {},
            dt: r.dt || r.duration || 0,
            duration: r.dt || r.duration || 0,
            picUrl: r.al?.picUrl || r.album?.picUrl || r.picUrl || "",
            coverUrl: r.al?.picUrl || r.album?.picUrl || r.picUrl || "",
            playTime: o.playTime || 0
          };
        }).filter(Boolean);
        if (s.length > 0) {
          const o = new Set(s.map((n) => String(n.id))), r = this.recentSongs.filter((n) => !o.has(String(n.id)));
          if (this.recentSongs = [...s, ...r].slice(0, 60), typeof chrome < "u" && chrome.storage?.local && await chrome.storage.local.set({ [h]: this.recentSongs }), typeof localStorage < "u")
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
const he = k.getInstance();
typeof window < "u" && (window.LogicWeaverNeteaseService = he);
const I = q({ visible: !1, pendingWrites: 0 }), L = /* @__PURE__ */ new Set();
function Ge(t) {
  return L.add(t), () => {
    L.delete(t);
  };
}
function ge() {
  for (const t of L) t();
}
async function Qe(t) {
  I.pendingWrites++;
  try {
    return await t();
  } finally {
    I.pendingWrites--;
  }
}
const J = [
  "todoist",
  "card-github",
  "daily-aihot",
  "daily-bilibili",
  "multica"
], _ = "lw_active_card";
function pe() {
  try {
    if (typeof localStorage < "u" && localStorage.removeItem(_), typeof window < "u" && window.location?.hash) {
      const t = window.location.hash.replace(/^#/, "");
      if (J.includes(t))
        return t;
    }
    if (typeof sessionStorage < "u") {
      const t = sessionStorage.getItem(_);
      if (t && J.includes(t))
        return t;
    }
  } catch {
  }
  return null;
}
const p = q({
  activeId: pe()
});
typeof window < "u" && ee(
  () => p.activeId,
  (t) => {
    try {
      t ? (sessionStorage.setItem(_, t), window.location.hash !== `#${t}` && history.replaceState(null, "", `#${t}`)) : (sessionStorage.removeItem(_), window.location.hash && history.replaceState(null, "", window.location.pathname + window.location.search));
    } catch {
    }
  },
  { immediate: !0 }
);
let R;
function ze(t) {
  R = t;
}
function M(t) {
  if (!R) throw new Error("Fullscreen card host not ready");
  R.enter(t);
}
function A(t) {
  p.activeId === t && R?.exit();
}
function me(t) {
  typeof document > "u" || (document.documentElement?.classList.remove("has-card-fullscreen"), document.body && (document.body.classList.toggle("has-card-fullscreen", !!t), document.body.dataset.page = t ? "daily" : "home"));
}
const we = {
  "bilibili.html": "daily-bilibili",
  "github.html": "card-github",
  "aihot.html": "daily-aihot"
};
function G() {
  return typeof location > "u" ? null : we[location.pathname.split("/").pop() || ""] || null;
}
const Ze = W(() => {
  const t = G() || p.activeId;
  if (t) return t;
  const e = ie.activeId;
  return e && B.isActive(e) ? e : "home";
}), ye = {
  schemaVersion: 1,
  id: "card-github",
  title: "github插件",
  icon: "assets/nav-github.svg",
  presentation: "card",
  dockBefore: "daily-aihot",
  rootId: "card-github",
  settingsKeys: ["ghUser", "ghToken", "ghAiServiceConfigV1", "ghArchifyWebhookUrl"],
  capabilities: ["workspace:fullscreen", "view:retained", "github:repositories"],
  loadView: () => import("./GitHubWorkspaceCard-BAaPVCLh.js").then((t) => t.default),
  lifecycle: {
    isVisible: () => p.activeId === "card-github",
    open: () => M("card-github"),
    hide: () => A("card-github"),
    // Existing card menus do not expose Quit/Reload. Do not introduce a destructive new path
    // until settings drafts and every child editor provide an aggregate unmount guard.
    canUnmount: () => !1,
    unmountBlockedMessage: "GitHub 工作区保留原有隐藏保活设计；尚未开放独立退出/重载，以免丢失草稿。"
  }
}, ve = {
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
  loadView: () => import("./BilibiliWorkspace-CgO1SyCM.js").then((t) => t.default),
  lifecycle: {
    isVisible: () => p.activeId === "daily-bilibili",
    open: () => M("daily-bilibili"),
    hide: () => A("daily-bilibili"),
    // Hide must not dispose shared radio/player state or interrupt folder/cache operations.
    canUnmount: () => !1,
    unmountBlockedMessage: "B站收藏保留原有隐藏保活设计；尚未开放独立退出/重载，以免打断播放、收藏或缓存操作。"
  }
}, Se = {
  schemaVersion: 1,
  id: "daily-aihot",
  title: "ai hot插件",
  icon: "assets/nav-aihot.svg",
  presentation: "card",
  rootId: "daily-aihot",
  // Existing localStorage preferences; registration neither reads nor migrates them.
  settingsKeys: ["lw-info-feed-view", "lw-aihot-feed-cat", "lw-aihot-feed-window"],
  capabilities: ["workspace:fullscreen", "view:retained", "aihot:aggregate"],
  loadView: () => import("./AihotFeed-C6SnwaN7.js").then((t) => t.default),
  lifecycle: {
    isVisible: () => p.activeId === "daily-aihot",
    open: () => M("daily-aihot"),
    hide: () => A("daily-aihot"),
    // Keep the original retained card. Its view owns list activity;
    // the separate article reader is not owned or closed by this module.
    canUnmount: () => !1,
    unmountBlockedMessage: "AI HOT 保留原有隐藏保活设计；尚未开放独立退出/重载。"
  }
}, be = {
  schemaVersion: 1,
  id: "stickers",
  title: "表情包模块",
  emoji: "😺",
  // Keep the chat picker's library management window without a standalone Dock entry.
  showInDock: !1,
  rootId: "vue-stickers-dialog-root",
  settingsKeys: oe,
  capabilities: ["folder:explicit-permission", "image:explicit-save-delete", "image:local-preview", "image:clipboard"],
  loadView: () => import("./StickersDialog-lX6S8jN3.js").then((t) => t.default),
  lifecycle: {
    isVisible: () => U.visible,
    open: () => {
      U.visible = !0;
    },
    hide: () => {
      U.visible = !1, re();
    },
    canUnmount: () => U.pendingWrites === 0,
    unmountBlockedMessage: "图片保存/删除、目录授权或偏好正在处理，暂不能退出/重载；可以先隐藏，已提交操作不会撤回。"
  }
}, ke = "neteaseApiUrl", Ie = [ke], Te = {
  schemaVersion: 1,
  id: "music",
  title: "网易云模块",
  icon: "assets/netease.svg",
  rootId: "vue-music-workspace-root",
  settingsKeys: Ie,
  capabilities: ["catalog:read", "settings:endpoint", "account:explicit-login-logout", "playback:shared-home-controls"],
  loadView: () => import("./MusicWorkspaceDialog-COVICi1G.js").then((t) => t.default),
  lifecycle: {
    isVisible: () => I.visible,
    open: () => {
      I.visible = !0;
    },
    hide: () => {
      I.visible = !1, ge();
    },
    canUnmount: () => I.pendingWrites === 0,
    unmountBlockedMessage: "节点保存、登录确认/退出或记录写入正在处理，暂不能退出/重载；可以隐藏。退出窗口不会停止首页播放。"
  }
}, Ce = Object.freeze([
  "todoistToken",
  "todoistActiveProjectIdV1"
]), Ee = {
  schemaVersion: 1,
  id: "todoist",
  title: "todoist",
  icon: "assets/nav-todoist.svg",
  dockBefore: "stickers",
  rootId: "todoist",
  settingsKeys: Ce,
  capabilities: ["view:retained", "tasks:read-write", "attachments:explicit-upload", "settings:account-rules", "calendar:shared"],
  loadView: () => import("./TodoistWorkspace-CVh88-BR.js").then((t) => t.default),
  lifecycle: {
    isVisible: () => N.visible,
    open: () => {
      N.visible = !0;
    },
    hide: () => {
      N.visible = !1, ne();
    },
    canUnmount: () => N.pendingWrites === 0,
    unmountBlockedMessage: "任务、附件、评论或配置正在写入，暂不能退出/重载；可以隐藏。首页限时任务和独立日历不会随窗口退出停止。"
  }
};
let j = Promise.resolve();
function T(t, e) {
  const i = async () => {
    if (typeof chrome > "u" || !chrome.storage?.local)
      throw new Error("Chrome storage API unavailable");
    const o = await chrome.storage.local.get(C), r = F(o[C]);
    if (t === "list")
      return r;
    if (t === "append") {
      const n = ae(e);
      n.createdAt = Date.now(), n.read = !1, r.items.some((a) => a.id === n.id) || r.items.unshift(n), r.items = r.items.slice(0, ce);
    } else if (t === "read-all")
      r.items = r.items.map((n) => ({ ...n, read: !0 }));
    else if (t === "clear")
      r.items = [];
    else if (t === "read" || t === "remove") {
      if (typeof e != "string" || e.length > 200)
        throw new Error("Invalid notification id");
      t === "remove" ? r.items = r.items.filter((n) => n.id !== e) : r.items = r.items.map((n) => n.id === e ? { ...n, read: !0 } : n);
    } else
      throw new Error("Invalid history operation");
    return r.version++, await chrome.storage.local.set({ [C]: r }), r;
  }, s = j.then(async () => typeof navigator < "u" && navigator.locks ? await navigator.locks.request("tab-project:notification-history", async () => await i()) : await i());
  return j = s.catch(() => {
  }), s;
}
const c = q({
  isOpen: !1,
  loading: !1,
  saving: !1,
  error: "",
  version: -1,
  items: []
});
let Y = !1;
function b(t) {
  t.version < c.version || (c.version = t.version, c.items = t.items);
}
const Xe = {
  state: c,
  start() {
    Y || (Y = !0, typeof chrome < "u" && chrome.storage?.onChanged && chrome.storage.onChanged.addListener((t, e) => {
      if (!(e !== "local" || !t[C]))
        try {
          b(F(t[C].newValue));
        } catch {
          c.error = "通知历史格式异常，未覆盖当前记录。";
        }
    }), this.refresh());
  },
  async refresh() {
    c.loading = !0;
    try {
      const t = await T("list");
      b(t), c.error = "";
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
  async markRead(t) {
    if (!c.saving) {
      c.saving = !0;
      try {
        const e = await T("read", t);
        b(e), c.error = "";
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
        const t = await T("read-all");
        b(t), c.error = "";
      } catch {
        c.error = "全部标记已读未确认，请重试。";
      } finally {
        c.saving = !1;
      }
    }
  },
  async remove(t) {
    if (!c.saving) {
      c.saving = !0;
      try {
        const e = await T("remove", t);
        b(e), c.error = "";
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
        const t = await T("clear");
        b(t), c.error = "";
      } catch {
        c.error = "清空通知未确认，请重试。";
      } finally {
        c.saving = !1;
      }
    }
  },
  async activate(t) {
    await this.markRead(t.id), t.target && await this.openTarget(t.target);
  },
  async openTarget(t) {
    const e = le(t);
    if (e)
      try {
        if (e.type === "todoist-task") {
          const { openTodoistTask: i } = await import("./task-navigation-G4pl-Xov.js");
          i(e.taskId);
        } else if (e.type === "github-repository") {
          const { githubRepoDetailController: i } = await import("./repo-detail-store-C_T1YnQV.js").then((s) => s.r);
          i.open(e.fullName);
        } else if (e.type === "bili-video") {
          const { biliMiniPlayerController: i } = await import("./mini-player-store-DKYv2z8A.js");
          await i.openVideo({ bvid: e.bvid, aid: e.aid });
        } else if (e.type === "bili-messages") {
          const { biliMessagePanelController: i } = await import("./message-panel-store-DjeGKbL6.js");
          i.openPanel();
        } else {
          const { getDockModule: i } = await import("./window-manager.store-C3q1GGxz.js").then((o) => o.h);
          if (!i(e.moduleId)) throw new Error();
          const { windowManagerController: s } = await import("./window-manager.store-C3q1GGxz.js").then((o) => o.j);
          s.open(e.moduleId);
        }
        this.close();
      } catch {
        c.error = "通知对应页面暂不能打开，记录已保留。";
      }
  }
};
function Ae(t) {
  return t.filter((e) => e.appType === "ai-workspace" && !e.read).length;
}
const Ue = {
  schemaVersion: 1,
  id: "multica",
  title: "AI 工作区",
  icon: "assets/nav-ai.svg",
  emoji: "✦",
  presentation: "card",
  rootId: "multica",
  settingsKeys: [],
  capabilities: ["workspace:fullscreen", "ai:native", "ai:byok"],
  badgeCount: () => Ae(c.items),
  loadView: () => import("./AiWorkspaceDialog-hv21_77f.js").then((t) => t.default),
  lifecycle: {
    isVisible: () => p.activeId === "multica",
    canOpen: () => E.isInstalled("multica"),
    open: () => {
      E.isInstalled("multica") && M("multica");
    },
    hide: () => A("multica")
  }
};
y(Ue);
y(Ee);
y(be);
y(Te);
y(Se);
y(ye);
y(ve);
function Ne(t) {
  const e = t.map((i) => ({ ...i }));
  for (const i of $()) {
    if (i.presentation !== "card" || i.showInDock === !1) continue;
    if (e.some((r) => r.id === i.id)) throw new Error("Duplicate workspace card entry");
    const s = { id: i.id, title: i.title, icon: i.icon }, o = i.dockBefore ? e.findIndex((r) => r.id === i.dockBefore) : -1;
    e.splice(o < 0 ? e.length : o, 0, s);
  }
  return e;
}
function Oe(t) {
  const e = t.map((i) => ({ ...i }));
  for (const i of $()) {
    if (i.showInDock === !1 || i.presentation === "card") continue;
    if (e.some((r) => r.id === i.id)) throw new Error("Dock module duplicated in legacy tools");
    const s = { id: i.id, title: i.title, icon: i.icon, emoji: i.emoji }, o = i.dockBefore ? e.findIndex((r) => r.id === i.dockBefore) : -1;
    e.splice(o < 0 ? e.length : o, 0, s);
  }
  return e;
}
function _e(t) {
  const e = t.find((i) => i.id === "daily-bilibili");
  return e ? [e, ...t.filter((i) => i !== e)] : [...t];
}
const Re = _e(Ne([])), De = Oe([]), Q = "logicweaver_dock_custom_order", x = "logicweaver_dock_position";
function P(t) {
  return t === "bottom" || t === "left" || t === "right" || t === "top";
}
function qe() {
  try {
    if (typeof localStorage < "u") {
      const t = localStorage.getItem(x);
      if (P(t)) return t;
    }
  } catch {
  }
  return "bottom";
}
function Ve(t) {
  try {
    typeof localStorage < "u" && localStorage.setItem(x, t);
  } catch {
  }
}
function D() {
  try {
    if (typeof localStorage < "u") {
      const t = localStorage.getItem(Q);
      if (t) return JSON.parse(t) || {};
    }
  } catch {
  }
  return {};
}
function H(t) {
  try {
    typeof localStorage < "u" && localStorage.setItem(Q, JSON.stringify(t));
  } catch {
  }
}
function z() {
  const t = De.filter((i) => E.isInstalled(i.id)), e = D().tools;
  if (Array.isArray(e) && e.length > 0) {
    const i = new Map(t.map((o) => [o.id, o])), s = [];
    for (const o of e) {
      const r = i.get(o);
      r && (s.push(r), i.delete(o));
    }
    for (const o of i.values())
      s.push(o);
    return s;
  }
  return t;
}
function Z() {
  const t = Re.filter((i) => E.isInstalled(i.id)), e = D().cards;
  if (Array.isArray(e) && e.length > 0) {
    const i = new Map(t.map((o) => [o.id, o])), s = [];
    for (const o of e) {
      const r = i.get(o);
      r && (s.push(r), i.delete(o));
    }
    for (const o of i.values())
      s.push(o);
    return s;
  }
  return t;
}
const Me = () => ({
  mounted: !1,
  get activeTargetId() {
    return G() || p.activeId || "";
  },
  activeTools: [],
  cards: Z(),
  tools: z(),
  position: qe()
}), l = q(Me());
typeof window < "u" && (window.addEventListener("logicweaver:dock-modules-changed", () => {
  for (const t of [...l.tools, ...l.cards])
    E.isInstalled(t.id) || se(t.id)?.lifecycle.hide();
  l.tools = z(), l.cards = Z();
}), window.addEventListener("storage", (t) => {
  t.key === x && P(t.newValue) && (l.position = t.newValue);
}));
B.onStateChange((t) => {
  l.activeTools = [...t];
});
let m = {};
function O(t, e) {
  const i = window.chrome, s = i?.runtime?.getURL ? i.runtime.getURL(e) : e, o = t.includes("newtab") || e.includes("newtab");
  if (window.location.href.includes(t) || o && (window.location.pathname.endsWith("/newtab.html") || window.location.pathname === "/newtab.html"))
    return;
  const r = (a) => {
    const d = (a.url || a.pendingUrl || "").toLowerCase();
    return o ? d.includes("newtab.html") || d.startsWith("chrome://newtab") || d.startsWith("edge://newtab") || d.startsWith("chrome-search://local-ntp") || d.includes("chrome-extension://") && d.includes("newtab") || !!(a.title && (a.title.includes("LogicWeaver 新标签页") || a.title === "新标签页" || a.title === "New Tab")) : d.includes(t.toLowerCase());
  };
  if (i?.tabs?.query) {
    i.tabs.query({ currentWindow: !0 }, (a) => {
      const u = a.find(r);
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
  const n = document.createElement("a");
  n.href = s, n.target = "_blank", n.rel = "noreferrer", document.body.appendChild(n), n.click(), n.remove();
}
const et = {
  getSnapshot() {
    return te(l);
  },
  update(t) {
    const { activeTargetId: e, ...i } = t;
    Object.assign(l, i);
  },
  setMounted(t) {
    l.mounted = t;
  },
  setActiveTools(t) {
    l.activeTools = [...t];
  },
  addActiveTool(t) {
    l.activeTools.includes(t) || l.activeTools.push(t);
  },
  removeActiveTool(t) {
    const e = l.activeTools.indexOf(t);
    e >= 0 && l.activeTools.splice(e, 1);
  },
  triggerItem(t, e) {
    const i = typeof window < "u" ? window.location.pathname + window.location.href : "", s = i.includes("bilibili.html") || i.includes("github.html") || i.includes("aihot.html");
    if (t === "home") {
      if (s) {
        O("newtab.html", "newtab.html");
        return;
      }
      if (m.onHomeClick) {
        m.onHomeClick();
        return;
      }
      const o = document.getElementById("daily-toggle");
      o && o.classList.contains("active") && o.classList.remove("active");
      const r = p.activeId;
      r && A(r), me(p.activeId), typeof window < "u" && window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      return;
    }
    if (t === "target") {
      const o = {
        "daily-bilibili": "bilibili.html",
        "card-github": "github.html",
        "daily-aihot": "aihot.html"
      };
      if (s) {
        const n = o[e];
        n ? O(n, n) : O("newtab.html", "newtab.html");
        return;
      }
      if (m.onTargetClick) {
        m.onTargetClick(e);
        return;
      }
      const r = window;
      l.activeTargetId === e ? typeof r.exitFullscreenCard == "function" && r.exitFullscreenCard() : typeof r.enterFullscreenCard == "function" && r.enterFullscreenCard(e);
      return;
    }
    if (t === "tool") {
      const o = !!document.getElementById("vue-bili-companions-root");
      if (s && !o) {
        O("newtab.html", "newtab.html");
        return;
      }
      if (!["todoist", "music", "siren", "wallpaper", "stickers", "sync", "multica"].includes(e) && typeof window < "u") {
        const n = window;
        typeof n.exitFullscreenCard == "function" && n.exitFullscreenCard();
      }
      if (m.onToolClick) {
        m.onToolClick(e);
        return;
      }
      B.toggle(e);
      return;
    }
  },
  reorderCards(t) {
    const e = new Map(l.cards.map((o) => [o.id, o])), i = [];
    for (const o of t) {
      const r = e.get(o);
      r && (i.push(r), e.delete(o));
    }
    for (const o of e.values()) i.push(o);
    l.cards = i;
    const s = D();
    H({ ...s, cards: i.map((o) => o.id) });
  },
  reorderTools(t) {
    const e = new Map(l.tools.map((o) => [o.id, o])), i = [];
    for (const o of t) {
      const r = e.get(o);
      r && (i.push(r), e.delete(o));
    }
    for (const o of e.values()) i.push(o);
    l.tools = i;
    const s = D();
    H({ ...s, tools: i.map((o) => o.id) });
  },
  setPosition(t) {
    P(t) && l.position !== t && (l.position = t, Ve(t), typeof window < "u" && window.dispatchEvent(new CustomEvent("logicweaver:dock-position-changed", { detail: t })));
  },
  setActions(t) {
    m = { ...m, ...t };
  }
};
export {
  _ as A,
  Je as S,
  I as a,
  l as b,
  Ze as c,
  f as d,
  je as e,
  p as f,
  he as g,
  Fe as h,
  We as i,
  He as j,
  Ye as k,
  P as l,
  et as m,
  Xe as n,
  M as o,
  V as p,
  ze as q,
  $e as r,
  me as s,
  Ge as t,
  T as u,
  Qe as w
};
