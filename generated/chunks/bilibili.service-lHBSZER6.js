function $(o, t) {
  const e = new AbortController(), r = () => e.abort(o?.reason);
  o?.aborted ? r() : o?.addEventListener("abort", r, { once: !0 });
  const i = setTimeout(() => e.abort(new DOMException("视频加载超时，请手动重试", "TimeoutError")), t);
  return { signal: e.signal, dispose() {
    clearTimeout(i), o?.removeEventListener("abort", r), e.abort();
  } };
}
class et {
  start() {
    return this.cancel(), this.controller = new AbortController(), this.controller.signal;
  }
  cancel() {
    this.controller?.abort();
  }
}
const U = 3e3;
function P(o) {
  const t = Number(o);
  return t === 24 || t === 42 ? 42 : Number.isFinite(t) && t > 0 ? Math.floor(t) : 2;
}
function F(o) {
  if (typeof o == "string" && o.includes(":")) {
    const [t, e] = o.split(":");
    return `${t.trim()}:${P(e)}`;
  }
  if (o && typeof o == "object") {
    const t = String(o.aid || o.id || "").trim(), e = P(o.resourceType ?? o.type);
    return `${t}:${e}`;
  }
  return `${String(o ?? "").trim()}:2`;
}
function O(o) {
  if (typeof o == "string" && o.includes(":")) {
    const [t, e] = o.split(":");
    return {
      rid: t.trim(),
      type: String(P(e))
    };
  }
  return o && typeof o == "object" ? {
    rid: String(o.aid || o.id || "").trim(),
    type: String(P(o.resourceType ?? o.type))
  } : {
    rid: String(o ?? "").trim(),
    type: "2"
  };
}
function I(o) {
  const t = typeof o == "string" ? o.trim() : "";
  return t ? t.replace(/^http:/i, "https:") : "";
}
function L(o) {
  return o ? o.match(/\/ep(\d+)/i)?.[1] : void 0;
}
function Q(o) {
  const t = Number(o?.type) || 2, e = t === 24, r = P(t), i = e ? o?.ogv?.aid || o?.ugc?.aid || o?.aid || o?.id : o?.aid || o?.id, s = e ? o?.id : void 0, n = typeof o?.link == "string" ? o.link.trim() : "", l = e ? n.startsWith("http") ? I(n) : s ? `https://www.bilibili.com/bangumi/play/ep${s}` : n || void 0 : n ? I(n) : void 0;
  return {
    ...o,
    id: o?.id ?? i,
    aid: i,
    type: t,
    resourceType: r,
    epId: s,
    seasonId: o?.ogv?.season_id ?? o?.season_id,
    isBangumi: e,
    title: o?.title || "",
    cover: I(o?.cover || o?.pic || ""),
    duration: Number(o?.duration || 0),
    bvid: o?.bvid || o?.bv_id || "",
    ...l ? { link: l } : {}
  };
}
function J(o) {
  const t = typeof o?.redirect_url == "string" ? o.redirect_url.trim() : "", e = typeof o?.uri == "string" ? o.uri.trim() : "", r = !!(o?.pgc_label || t.includes("/bangumi/") || Number(o?.type) === 24), i = r ? 24 : Number(o?.type) || 2, s = r ? o?.ep_id || L(t) || L(e) : void 0, n = o?.aid || o?.id, l = t || e || (r && s ? `https://www.bilibili.com/bangumi/play/ep${s}` : void 0);
  return {
    id: n,
    aid: n,
    type: i,
    resourceType: P(i),
    epId: s,
    seasonId: o?.season_id,
    isBangumi: r,
    title: o?.title || "",
    cover: I(o?.pic || o?.cover || ""),
    duration: Number(o?.duration || 0),
    upper: o?.owner ? { mid: o.owner.mid, name: o.owner.name, face: o.owner.face } : void 0,
    cnt_info: {
      play: o?.stat?.view || 0,
      danmaku: o?.stat?.danmaku || 0,
      collect: o?.stat?.favorite || 0
    },
    bvid: o?.bvid || "",
    fav_time: o?.add_at || o?.progress,
    ...l ? { link: I(l) } : {}
  };
}
class G {
  constructor() {
    this.mutatedAt = /* @__PURE__ */ new Map();
  }
  markMutated(t, e = Date.now()) {
    for (const r of t) {
      const i = String(r ?? "").trim();
      !i || i === "undefined" || i === "null" || this.mutatedAt.set(i, e);
    }
  }
  getRemainingMs(t, e = U, r = Date.now()) {
    const i = String(t ?? "").trim();
    if (!i) return 0;
    const s = this.mutatedAt.get(i);
    if (!s) return 0;
    const n = e - (r - s);
    return n <= 0 ? (this.mutatedAt.delete(i), 0) : n;
  }
  async waitIfNeeded(t, e = U) {
    const r = this.getRemainingMs(t, e);
    return r > 0 && await new Promise((i) => setTimeout(i, r)), r;
  }
  reset() {
    this.mutatedAt.clear();
  }
}
function z(o, t) {
  if (!o.length) return { valid: !0 };
  let e = 1 / 0, r = -1 / 0, i = 0;
  for (const s of o) {
    const n = Number(s.from), l = Number(s.to);
    if (!Number.isFinite(n) || !Number.isFinite(l)) continue;
    i++, n < e && (e = n);
    const a = Math.max(n, l);
    a > r && (r = a);
  }
  if (!i)
    return { valid: !1, reason: "字幕时间戳格式异常，已拦截" };
  if (e < -5)
    return { valid: !1, reason: "字幕时间轴包含异常负时间戳，已拦截" };
  if (Number.isFinite(t) && t > 0) {
    if (e > t + 5)
      return { valid: !1, reason: "字幕起始时间超出视频总时长，疑似错配其他视频字幕，已拦截" };
    const s = Math.max(15, t * 0.15), n = Math.max(30, t * 0.25);
    let l = 0;
    for (const a of o) {
      const u = Math.max(Number(a.from), Number(a.to));
      Number.isFinite(u) && u > t + s && l++;
    }
    if (r > t + s && (l / i > 0.05 || r > t + n))
      return { valid: !1, reason: "字幕时间跨度超出视频实际时长，疑似错配其他视频字幕，已拦截" };
  }
  return { valid: !0 };
}
function M(o) {
  const t = {};
  if (o?.emote && typeof o.emote == "object")
    for (const [e, r] of Object.entries(o.emote)) {
      const i = r?.url || r?.gif_url;
      typeof i == "string" && i && (t[e] = i.replace(/^http:/i, "https:"));
    }
  return t;
}
function B(o) {
  const t = {};
  if (o?.at_name_to_mid && typeof o.at_name_to_mid == "object")
    for (const [e, r] of Object.entries(o.at_name_to_mid)) {
      const i = String(e || "").trim(), s = r != null ? String(r).trim() : "";
      i && /^\d+$/.test(s) && (t[i] = s);
    }
  if (Array.isArray(o?.members))
    for (const e of o.members) {
      const r = String(e?.uname || "").trim(), i = e?.mid !== void 0 && e?.mid !== null ? String(e.mid).trim() : "";
      r && /^\d+$/.test(i) && !t[r] && (t[r] = i);
    }
  return t;
}
function R(o) {
  return Array.isArray(o) ? o.flatMap((t) => {
    const e = typeof t == "string" ? t : t?.img_src;
    if (typeof e != "string" || !e.trim()) return [];
    try {
      const r = new URL(e.trim().replace(/^http:/i, "https:").replace(/^\/\//, "https://"));
      return r.protocol === "https:" && !r.username && !r.password ? [r.href] : [];
    } catch {
      return [];
    }
  }) : [];
}
function D(o) {
  function t(f, d) {
    return f << d | f >>> 32 - d;
  }
  const e = [7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21], r = new Array(64).fill(0).map((f, d) => Math.floor(Math.abs(Math.sin(d + 1)) * 2 ** 32)), i = new TextEncoder().encode(o), s = i.length * 8, n = new Uint8Array((Math.floor((i.length + 8) / 64) + 1) * 64);
  n.set(i), n[i.length] = 128;
  const l = new DataView(n.buffer);
  l.setUint32(n.length - 8, s >>> 0, !0), l.setUint32(n.length - 4, Math.floor(s / 4294967296), !0);
  let a = 1732584193, u = 4023233417, c = 2562383102, h = 271733878;
  for (let f = 0; f < n.length; f += 64) {
    const d = new Array(16);
    for (let b = 0; b < 16; b++) d[b] = l.getUint32(f + b * 4, !0);
    let m = a, y = u, g = c, w = h;
    for (let b = 0; b < 64; b++) {
      let v, A;
      b < 16 ? (v = y & g | ~y & w, A = b) : b < 32 ? (v = w & y | ~w & g, A = (5 * b + 1) % 16) : b < 48 ? (v = y ^ g ^ w, A = (3 * b + 5) % 16) : (v = g ^ (y | ~w), A = 7 * b % 16);
      const k = v + m + r[b] + d[A] >>> 0;
      m = w, w = g, g = y, y = y + t(k, e[b]) >>> 0;
    }
    a = a + m >>> 0, u = u + y >>> 0, c = c + g >>> 0, h = h + w >>> 0;
  }
  function p(f) {
    let d = "";
    for (let m = 0; m < 4; m++) d += (f >>> m * 8 & 255).toString(16).padStart(2, "0");
    return d;
  }
  return p(a) + p(u) + p(c) + p(h);
}
const E = [
  46,
  47,
  18,
  2,
  53,
  8,
  23,
  32,
  15,
  50,
  10,
  31,
  58,
  3,
  45,
  35,
  27,
  43,
  5,
  49,
  33,
  9,
  42,
  19,
  29,
  28,
  14,
  39,
  12,
  38,
  41,
  13,
  37,
  48,
  7,
  16,
  24,
  55,
  40,
  61,
  26,
  17,
  0,
  1,
  60,
  51,
  30,
  4,
  22,
  25,
  54,
  21,
  56,
  59,
  6,
  63,
  57,
  62,
  11,
  36,
  20,
  34,
  44,
  52
];
function j(o, t, e) {
  const r = E.map((u) => (t + e)[u]).join("").slice(0, 32), i = Math.round(Date.now() / 1e3), s = { ...o, wts: i }, l = Object.keys(s).sort().map((u) => encodeURIComponent(u) + "=" + encodeURIComponent(String(s[u]).replace(/[!'()*]/g, ""))).join("&"), a = D(l + r);
  return {
    signedQuery: `${l}&w_rid=${a}`,
    w_rid: a,
    wts: i
  };
}
function W(o) {
  const t = o.replace(/^\uFEFF/, "").split(/\r?\n/), e = [];
  let r = [];
  const i = () => {
    const s = r.filter((n) => !/^\d+$/.test(n) && !n.includes("-->") && !/^(WEBVTT|Kind:|Language:)/i.test(n)).join(`\r
`).trim();
    s && e.push(s), r = [];
  };
  for (const s of t) {
    const n = s.trim();
    n === "" ? i() : r.push(n);
  }
  return i(), e.join(`\r
`);
}
function H(o, t = "") {
  if ((t || "").split(".").pop()?.toLowerCase() === "json" || /^\s*[\[{]/.test(o))
    try {
      const r = JSON.parse(o), i = r?.body || r?.data?.body || (Array.isArray(r) ? r : null);
      if (Array.isArray(i) && i.length) {
        const s = i.map((n) => n && typeof n == "object" ? n.content : String(n)).filter((n) => n && String(n).trim());
        if (s.length) return s.join(`\r
`);
      }
    } catch {
    }
  if (o.includes("[Events]")) {
    const r = o.split(/\r?\n/).filter((i) => /^Dialogue:/i.test(i));
    if (r.length) {
      const i = r.map((s) => s.split(",").slice(9).join(",").replace(/\{[^}]*\}/g, "").replace(/\\N/g, `\r
`).trim()).filter(Boolean);
      if (i.length) return i.join(`\r
`);
    }
  }
  return W(o);
}
function X(o) {
  const t = Number(o);
  return t >= 120 ? "4K" : t === 116 ? "1080P60" : t === 112 ? "1080P+" : t === 80 ? "1080P" : t === 74 ? "720P60" : t === 64 ? "720P" : t === 32 ? "480P" : t === 16 ? "360P" : t > 0 ? `${t}P` : "清晰度";
}
function Y(o, t = "") {
  if (t && typeof t == "string" && t.trim()) return t.trim();
  const e = Number(o);
  return e >= 120 ? "超清 4K" : e === 116 ? "高清 1080P 60帧" : e === 112 ? "高清 1080P+ 高码率" : e === 80 ? "高清 1080P" : e === 74 ? "高码率 720P 60帧" : e === 64 ? "高清 720P" : e === 32 ? "清晰 480P" : e === 16 ? "流畅 360P" : `${e}P`;
}
class C {
  constructor() {
  }
  static getInstance() {
    return C.instance || (C.instance = new C()), C.instance;
  }
  async loadTree() {
    if (typeof chrome < "u" && chrome.storage?.local)
      try {
        const t = await chrome.storage.local.get("foTree");
        if (t?.foTree?.children) return t.foTree;
      } catch {
      }
    if (typeof localStorage < "u")
      try {
        const t = localStorage.getItem("foTree");
        if (t) {
          const e = JSON.parse(t);
          if (e?.children) return e;
        }
      } catch {
      }
    return { id: "root", type: "folder", children: [] };
  }
  async saveTree(t) {
    if (typeof chrome < "u" && chrome.storage?.local)
      try {
        await chrome.storage.local.set({ foTree: t });
      } catch {
      }
    if (typeof localStorage < "u")
      try {
        localStorage.setItem("foTree", JSON.stringify(t));
      } catch {
      }
  }
  async loadCollapsedGroups() {
    let t = [];
    if (typeof chrome < "u" && chrome.storage?.local)
      try {
        const e = await chrome.storage.local.get("foCollapsedGroupsV1");
        Array.isArray(e?.foCollapsedGroupsV1) && (t = e.foCollapsedGroupsV1.map(String));
      } catch {
      }
    if (!t.length && typeof localStorage < "u")
      try {
        const e = localStorage.getItem("foCollapsedGroupsV1");
        if (e) {
          const r = JSON.parse(e);
          Array.isArray(r) && (t = r.map(String));
        }
      } catch {
      }
    return new Set(t);
  }
  async saveCollapsedGroups(t) {
    const e = Array.from(t);
    if (typeof chrome < "u" && chrome.storage?.local)
      try {
        await chrome.storage.local.set({ foCollapsedGroupsV1: e });
      } catch {
      }
    if (typeof localStorage < "u")
      try {
        localStorage.setItem("foCollapsedGroupsV1", JSON.stringify(e));
      } catch {
      }
  }
  findNode(t, e) {
    if (!t) return null;
    if (String(t.id) === String(e)) return t;
    for (const r of t.children || []) {
      const i = this.findNode(r, e);
      if (i) return i;
    }
    return null;
  }
  findParent(t, e) {
    if (!t) return null;
    for (const r of t.children || []) {
      if (String(r.id) === String(e)) return t;
      const i = this.findParent(r, e);
      if (i) return i;
    }
    return null;
  }
  removeNodeById(t, e) {
    if (!t?.children) return !1;
    const r = t.children.findIndex((i) => String(i.id) === String(e));
    if (r >= 0)
      return t.children.splice(r, 1), !0;
    for (const i of t.children)
      if (this.removeNodeById(i, e)) return !0;
    return !1;
  }
  isDescendant(t, e) {
    if (!t) return !1;
    if (String(t.id) === String(e)) return !0;
    for (const r of t.children || [])
      if (this.isDescendant(r, e)) return !0;
    return !1;
  }
  createGroupNode(t) {
    return {
      id: "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      type: "folder",
      name: t,
      children: []
    };
  }
  unwrapGroup(t, e) {
    const r = this.findParent(t, e) || t, i = (r.children || []).findIndex((n) => String(n.id) === String(e));
    if (i < 0) return !1;
    const s = r.children[i];
    return r.children.splice(i, 1, ...s.children || []), !0;
  }
  moveNode(t, e, r, i, s) {
    let n = this.findNode(t, e);
    n || (n = { id: String(e), type: "fav", name: s || "收藏夹", children: [] });
    const l = String(r) === "root" ? t : this.findNode(t, r);
    if (!n || !l || n === l || n.type === "folder" && this.isDescendant(n, l.id))
      return !1;
    if (this.removeNodeById(t, n.id), l === t || i === "into" && l.type === "folder")
      Array.isArray(l.children) || (l.children = []), l.children.push(n);
    else {
      const a = this.findParent(t, l.id) || t;
      Array.isArray(a.children) || (a.children = []);
      const u = Math.max(0, a.children.findIndex((c) => String(c.id) === String(l.id)));
      a.children.splice(u + (i === "after" ? 1 : 0), 0, n);
    }
    return !0;
  }
  syncTreeWithFolders(t, e) {
    let r = !1;
    const i = /* @__PURE__ */ new Map();
    for (const a of e)
      i.set(String(a.id || a.fid), a);
    const s = (a) => {
      if (a.children)
        for (let u = a.children.length - 1; u >= 0; u--) {
          const c = a.children[u];
          if (c.type === "fav")
            if (!i.has(String(c.id)))
              a.children.splice(u, 1), r = !0;
            else {
              const h = i.get(String(c.id));
              h?.title && c.name !== h.title && (c.name = h.title, r = !0);
            }
          else
            s(c);
        }
    };
    s(t);
    const n = /* @__PURE__ */ new Set(), l = (a) => {
      for (const u of a.children || [])
        u.type === "fav" ? n.add(String(u.id)) : l(u);
    };
    l(t), t.children || (t.children = []);
    for (const a of e) {
      const u = String(a.id || a.fid);
      n.has(u) || (t.children.push({
        id: u,
        type: "fav",
        name: a.title || "未命名收藏夹",
        children: []
      }), r = !0);
    }
    return r;
  }
  flattenTree(t, e, r, i) {
    const s = new Map((e || []).map((c) => [String(c.id || c.fid), c])), n = [], l = /* @__PURE__ */ new Set(), a = (c) => (c.children || []).reduce(
      (h, p) => h + (p.type === "fav" ? 1 : a(p)),
      0
    ), u = (c, h = 0) => {
      for (const p of c.children || []) {
        const f = String(p.id), d = s.get(f), m = p.type === "folder";
        m || l.add(f);
        const y = m && r.has(f), g = !m && f === String(i);
        n.push({
          id: f,
          title: String(p.name || d?.title || "未命名收藏夹"),
          count: Number(m ? a(p) : d?.media_count || 0),
          kind: d?.isCollected ? "collected" : d?.isOther ? "other" : "created",
          depth: h,
          group: m,
          collapsed: y,
          selected: g,
          writable: !m && !d?.isCollected && !d?.isOther
        }), m && !y && u(p, h + 1);
      }
    };
    u(t, 0);
    for (const c of e || []) {
      const h = String(c.id || c.fid);
      n.some((p) => !p.group && p.id === h) || !c.isCollected && !c.isOther && l.has(h) || n.push({
        id: h,
        title: c.title || "未命名收藏",
        count: Number(c.media_count || 0),
        kind: c.isCollected ? "collected" : c.isOther ? "other" : "created",
        depth: 0,
        group: !1,
        collapsed: !1,
        selected: h === String(i),
        writable: !c.isCollected && !c.isOther
      });
    }
    return n;
  }
}
class N {
  constructor() {
    this.currentUser = null, this.writeQueue = Promise.resolve(), this.lastWriteTime = 0, this.wbiKeysCache = null, this.folderCooldown = new G(), this.treeManager = C.getInstance();
  }
  static getInstance() {
    return N.instance || (N.instance = new N()), N.instance;
  }
  /**
   * 底层 B站 API 请求器 (携带凭据与跨域支持)
   */
  async api(t, e = {}) {
    const r = await fetch(t, {
      ...e,
      credentials: "include",
      headers: {
        Accept: "application/json",
        ...e.headers || {}
      }
    });
    if (!r.ok)
      throw Object.assign(new Error(`Bilibili API 请求失败 [${r.status}]: ${r.statusText}`), { status: r.status });
    const i = await r.json();
    if (i.code !== 0 && i.code !== void 0)
      throw Object.assign(new Error(i.message || i.msg || `Bilibili 接口返回错误码 ${i.code}`), { code: i.code });
    return i.data !== void 0 ? i.data : i;
  }
  /**
   * 从 Chrome Cookies 或 document.cookie 中提取 bili_jct (CSRF)
   */
  async getBiliJct() {
    if (typeof chrome < "u" && chrome.cookies?.get)
      try {
        for (const t of ["https://bilibili.com", "https://www.bilibili.com", "https://api.bilibili.com"]) {
          const e = await chrome.cookies.get({ url: t, name: "bili_jct" });
          if (e?.value) return e.value;
        }
      } catch {
      }
    if (typeof document < "u") {
      const t = document.cookie.match(/(?:^|;\s*)bili_jct=([^;]+)/);
      if (t) return decodeURIComponent(t[1]);
    }
    return "";
  }
  /**
   * 写入限频队列 (默认 650ms 保护间隔)
   */
  async enqueueWrite(t, e = 650) {
    const r = async () => {
      const s = Date.now() - this.lastWriteTime;
      s < e && await new Promise((n) => setTimeout(n, e - s));
      try {
        const n = await t();
        return this.lastWriteTime = Date.now(), n;
      } catch (n) {
        throw this.lastWriteTime = Date.now(), n;
      }
    }, i = this.writeQueue.then(r, r);
    return this.writeQueue = i.catch(() => {
    }), i;
  }
  getFolderReadCooldownRemaining(t, e = U) {
    return this.folderCooldown.getRemainingMs(t, e);
  }
  async waitForFolderReadCooldown(t, e = U) {
    return this.folderCooldown.waitIfNeeded(t, e);
  }
  resetFolderReadCooldowns() {
    this.folderCooldown.reset();
  }
  formatBiliApiError(t, e) {
    return t === 11007 || t === -412 ? "操作过于频繁，请稍候再试" : t === -101 ? "账号未登录或登录态已失效" : t === 11002 ? "视频已存在于目标收藏夹" : t === 11003 ? "收藏夹不存在或已被删除" : e || `B站接口返回错误码 ${t}`;
  }
  /**
   * 获取当前登录用户信息
   */
  async getUserNav() {
    const t = await this.api("https://api.bilibili.com/x/web-interface/nav");
    return this.currentUser = {
      isLogin: !!t?.isLogin,
      mid: Number(t?.mid || 0),
      uname: String(t?.uname || ""),
      face: String(t?.face || ""),
      level: Number(t?.level_info?.current_level || 0)
    }, this.currentUser;
  }
  getCachedUser() {
    return this.currentUser;
  }
  /**
   * 获取用户创建的所有收藏夹
   */
  async getCreatedFolders(t) {
    let e = t;
    if (e || (this.currentUser || await this.getUserNav(), e = this.currentUser?.mid), !e) throw new Error("无法获取 B 站用户 MID，请先登录");
    return (await this.api(
      `https://api.bilibili.com/x/v3/fav/folder/created/list-all?up_mid=${e}&type=0`
    ))?.list || [];
  }
  /**
   * 获取用户订阅/收藏的公开收藏夹及合集
   */
  async getCollectedFolders(t = 1, e = 50, r) {
    let i = r;
    i || (this.currentUser || await this.getUserNav(), i = this.currentUser?.mid);
    const s = await this.api(
      `https://api.bilibili.com/x/v3/fav/folder/collected/list?pn=${t}&ps=${e}&up_mid=${i || ""}&platform=web`
    ), l = (s?.list || []).map((a) => ({
      id: a.id,
      fid: a.fid || a.id,
      title: a.title,
      media_count: Number(a.media_count || 0),
      cover: (a.cover || "").replace(/^http:/, "https:"),
      upper: a.upper || { name: a.owner?.name || "UP主", mid: a.mid },
      isCollected: !0,
      isSeason: a.type === 21 || !!a.season,
      type: a.type
    }));
    return {
      count: Number(s?.count || l.length),
      list: l
    };
  }
  /**
   * 获取系统虚拟收藏夹 (稍后再看、我的追番、播放历史)
   */
  getOtherFolders() {
    return [
      {
        id: "__history__",
        fid: "__history__",
        title: "播放历史",
        media_count: 0,
        icon: "📜",
        isOther: !0,
        otherType: "history"
      },
      {
        id: "__toview__",
        fid: "__toview__",
        title: "稍后再看",
        media_count: 0,
        icon: "⏱️",
        isOther: !0,
        otherType: "toview"
      },
      {
        id: "__bangumi__",
        fid: "__bangumi__",
        title: "我的追番",
        media_count: 0,
        icon: "🎬",
        isOther: !0,
        otherType: "bangumi"
      }
    ];
  }
  /**
   * 读取用户最近观看的历史记录
   */
  async getWatchHistory(t = 1, e = 24) {
    const r = await this.api(`https://api.bilibili.com/x/v2/history?pn=${t}&ps=${e}`), s = (Array.isArray(r) ? r : r?.list || []).map((n) => ({
      id: n.aid || n.history?.oid || n.id,
      type: 2,
      title: n.title || n.tag_name || "视频记录",
      cover: (n.pic || "").replace(/^http:/, "https:"),
      duration: n.duration || 0,
      upper: n.owner ? { mid: n.owner.mid, name: n.owner.name, face: n.owner.face } : n.author ? { mid: n.mid || 0, name: n.author, face: "" } : void 0,
      cnt_info: {
        play: n.stat?.view || 0,
        danmaku: n.stat?.danmaku || 0,
        collect: n.stat?.favorite || 0
      },
      bvid: n.bvid || n.history?.bvid || "",
      fav_time: n.view_at || n.progress
    }));
    return { medias: s, total: Number(r?.total || s.length) };
  }
  /**
   * 读取稍后再看列表
   */
  async getToViewVideos() {
    const t = await this.api("https://api.bilibili.com/x/v2/history/toview"), r = (t?.list || []).map((i) => J(i));
    return { medias: r, total: Number(t?.count || r.length) };
  }
  /**
   * 读取我的追番列表
   */
  async getBangumiFollows(t = 1, e = 24, r) {
    let i = r;
    i || (this.currentUser || await this.getUserNav(), i = this.currentUser?.mid);
    const s = await this.api(
      `https://api.bilibili.com/x/space/bangumi/follow/list?type=1&follow_status=0&pn=${t}&ps=${e}&vmid=${i || ""}`
    ), l = (s?.list || []).map((a) => ({
      id: a.season_id,
      type: 21,
      title: a.title,
      cover: (a.cover || "").replace(/^http:/, "https:"),
      duration: 0,
      upper: { mid: 0, name: a.season_type_name || "番剧", face: "" },
      cnt_info: {
        play: a.stat?.view || 0,
        danmaku: a.stat?.danmaku || 0,
        collect: a.stat?.follow || 0
      },
      link: a.url,
      bvid: a.new_ep?.bvid || "",
      intro: a.evaluate
    }));
    return { medias: l, total: Number(s?.total || l.length) };
  }
  /**
   * 读取合集/系列视频
   */
  async getSeasonVideos(t, e = 1, r = 24) {
    const i = await this.api(
      `https://api.bilibili.com/x/space/fav/season/list?season_id=${t}&pn=${e}&ps=${r}&platform=web`
    ), s = i?.medias || [];
    return {
      medias: s,
      total: Number(i?.info?.media_count || s.length)
    };
  }
  /**
   * 统一分页获取视频资源列表 (自动适配自建/合集/稍后再看/追番)
   */
  async getFolderVideos(t, e = 1, r = 20, i = "mtime", s = "") {
    const n = String(t);
    if (n === "__history__") {
      const f = await this.getWatchHistory(e, r);
      let d = f.medias;
      if (s.trim()) {
        const m = s.toLowerCase();
        d = d.filter((y) => y.title.toLowerCase().includes(m) || y.upper?.name && y.upper.name.toLowerCase().includes(m));
      }
      return {
        info: { title: "播放历史", media_count: f.total },
        medias: d,
        hasMore: e * r < f.total,
        total: f.total
      };
    }
    if (n === "__toview__") {
      const f = await this.getToViewVideos();
      let d = f.medias;
      if (s.trim()) {
        const m = s.toLowerCase();
        d = d.filter((y) => y.title.toLowerCase().includes(m) || y.upper?.name && y.upper.name.toLowerCase().includes(m));
      }
      return {
        info: { title: "稍后再看", media_count: f.total },
        medias: d.slice((e - 1) * r, e * r),
        hasMore: e * r < d.length,
        total: d.length
      };
    }
    if (n === "__bangumi__") {
      const f = await this.getBangumiFollows(e, r);
      return {
        info: { title: "我的追番", media_count: f.total },
        medias: f.medias,
        hasMore: e * r < f.total,
        total: f.total
      };
    }
    if (n.startsWith("season:")) {
      const f = n.replace("season:", ""), d = await this.getSeasonVideos(f, e, r);
      return {
        info: { title: "合集内容", media_count: d.total },
        medias: d.medias,
        hasMore: e * r < d.total,
        total: d.total
      };
    }
    let l = `https://api.bilibili.com/x/v3/fav/resource/list?media_id=${t}&pn=${e}&ps=${r}&order=${i}&platform=web`;
    s.trim() && (l += `&keyword=${encodeURIComponent(s.trim())}`);
    const a = await this.api(l), c = (Array.isArray(a?.medias) ? a.medias : []).map((f) => Q(f)), h = !!a?.has_more, p = Number(a?.info?.media_count || c.length);
    return {
      info: a?.info,
      medias: c,
      hasMore: h,
      total: p
    };
  }
  /**
   * 在 B站 创建新的收藏夹
   */
  async createRemoteFolder(t, e = 0) {
    const r = await this.getBiliJct();
    if (!r) return { ok: !1, reason: "没有取得 B站 CSRF 登录凭据，请先重新登录 B站" };
    try {
      const i = new URLSearchParams({ title: t, intro: "", privacy: String(e === 0 ? 0 : 1), csrf: r }), s = await fetch("https://api.bilibili.com/x/v3/fav/folder/add", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
        },
        body: i.toString()
      }), n = await s.json().catch(() => ({}));
      return n?.code === 0 && n.data ? { ok: !0, folder: n.data } : { ok: !1, reason: n?.message || `B站接口 ${n?.code ?? s.status}` };
    } catch (i) {
      return { ok: !1, reason: i?.message || "创建 B站收藏夹失败" };
    }
  }
  /**
   * 移动视频至其他收藏夹 (单项或批量)
   */
  async moveVideo(t, e, r, i) {
    return this.enqueueWrite(async () => {
      const s = await this.getBiliJct();
      if (!s) return { ok: !1, reason: "取不到 csrf（bili_jct）" };
      try {
        const n = Array.isArray(r) ? r.map((c) => F(c)).join(",") : F(r), l = new URLSearchParams({
          src_media_id: String(t),
          tar_media_id: String(e),
          mid: String(i || this.currentUser?.mid || ""),
          resources: n,
          platform: "web",
          csrf: s
        }), u = await (await fetch("https://api.bilibili.com/x/v3/fav/resource/move", {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Accept: "application/json"
          },
          body: l.toString()
        })).json();
        return u.code === 0 ? (this.folderCooldown.markMutated([t, e]), { ok: !0 }) : { ok: !1, code: u.code, reason: this.formatBiliApiError(u.code, u.message) };
      } catch (n) {
        return { ok: !1, reason: n.message || "移动视频失败" };
      }
    });
  }
  /**
   * 从收藏夹删除视频 (取消收藏)
   */
  async deleteVideo(t, e, r = 2) {
    const i = O(e);
    return this.enqueueWrite(async () => {
      let s = 0;
      for (; ; ) {
        s++;
        const n = await this.getBiliJct();
        if (!n) return { ok: !1, reason: "取不到 csrf（bili_jct）" };
        try {
          const l = new URLSearchParams({
            csrf: n,
            rid: i.rid,
            type: i.type,
            add_media_ids: "",
            del_media_ids: String(t),
            platform: "web"
          }), u = await (await fetch("https://api.bilibili.com/x/v3/fav/resource/deal", {
            method: "POST",
            credentials: "include",
            headers: {
              "Content-Type": "application/x-www-form-urlencoded",
              Accept: "application/json"
            },
            body: l.toString()
          })).json();
          if (u.code === 0)
            return this.folderCooldown.markMutated([t]), { ok: !0 };
          if ((u.code === 11007 || u.code === -412 || /频繁|稍后|频率/.test(u.message || "")) && s <= r) {
            await new Promise((h) => setTimeout(h, 850 * s));
            continue;
          }
          return { ok: !1, code: u.code, reason: this.formatBiliApiError(u.code, u.message) };
        } catch (l) {
          if (s <= r) {
            await new Promise((a) => setTimeout(a, 600));
            continue;
          }
          return { ok: !1, reason: l.message };
        }
      }
    });
  }
  /**
   * 添加视频到收藏夹
   */
  async addVideoToFavorite(t, e) {
    const r = O(e);
    return this.enqueueWrite(async () => {
      const i = await this.getBiliJct();
      if (!i) return { ok: !1, reason: "取不到 csrf（bili_jct）" };
      try {
        const s = new URLSearchParams({
          rid: r.rid,
          type: r.type,
          add_media_ids: String(t),
          del_media_ids: "",
          platform: "web",
          csrf: i
        }), l = await (await fetch("https://api.bilibili.com/x/v3/fav/resource/deal", {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Accept: "application/json"
          },
          body: s.toString()
        })).json();
        return l.code === 0 ? (this.folderCooldown.markMutated([t]), { ok: !0 }) : { ok: !1, code: l.code, reason: this.formatBiliApiError(l.code, l.message) };
      } catch (s) {
        return { ok: !1, reason: s.message };
      }
    });
  }
  /**
   * 获取视频详情与分P信息
   */
  async getVideoView(t, e) {
    return this.api(`https://api.bilibili.com/x/web-interface/view?bvid=${encodeURIComponent(t)}`, { signal: e });
  }
  /**
   * 获取视频播放流与音频流地址
   */
  async getPlayUrl(t, e) {
    return this.api(
      `https://api.bilibili.com/x/player/wbi/playurl?bvid=${encodeURIComponent(t)}&cid=${e}&qn=64&fnval=1`
    );
  }
  /**
   * 获取视频外挂字幕或 AI 智能字幕列表
   */
  async getVideoSubtitles(t, e) {
    return (await this.api(
      `https://api.bilibili.com/x/player/v2?bvid=${encodeURIComponent(t)}&cid=${e}`
    ))?.subtitle?.subtitles || [];
  }
  /**
   * 获取并缓存 Wbi 签名密钥
   */
  async getWbiKeys(t) {
    t?.throwIfAborted();
    const e = Date.now();
    if (this.wbiKeysCache && this.wbiKeysCache.expire > e)
      return { ik: this.wbiKeysCache.ik, sk: this.wbiKeysCache.sk };
    const r = await this.api("https://api.bilibili.com/x/web-interface/nav", { signal: t });
    t?.throwIfAborted();
    const i = r?.wbi_img?.img_url?.split("/").pop()?.split(".")[0] || "", s = r?.wbi_img?.sub_url?.split("/").pop()?.split(".")[0] || "";
    if (!i || !s)
      throw new Error("无法获取 B 站 WBI 鉴权密钥");
    return this.wbiKeysCache = { ik: i, sk: s, expire: e + 3600 * 1e3 }, { ik: i, sk: s };
  }
  /**
   * 获取指定清晰度的视频/音频直链播放流 (支持逐级清晰度自动降阶重试与 WBI 签名直链备用获取)
   */
  async fetchPlayStream(t, e, r = 64, i) {
    const s = $(i, 18e3), n = s.signal, l = async (u) => {
      for (let c = 0; c < 2; c++) {
        n.throwIfAborted();
        const h = $(n, 6e3);
        try {
          return await this.api(u, { signal: h.signal });
        } catch (p) {
          if (n.throwIfAborted(), !(p?.name === "TimeoutError" || p instanceof TypeError) || c === 1)
            throw ([-352, -403, -101, -111].includes(p?.code) || [403, 412].includes(p?.status)) && (this.wbiKeysCache = null), p;
        } finally {
          h.dispose();
        }
      }
    }, a = (u) => {
      if (n.throwIfAborted(), [401, 403, 412, 429].includes(u?.status) || [-101, -111, -352, -412].includes(u?.code))
        throw this.wbiKeysCache = null, u;
      if (u?.name === "AbortError") throw u;
    };
    try {
      n.throwIfAborted();
      const u = Array.from(/* @__PURE__ */ new Set([r, 64, 32, 16]));
      let c = null, h = [], p = r;
      const f = (d) => {
        if (!d) return [];
        const m = Array.isArray(d.durl) ? d.durl : Array.isArray(d.result?.durl) ? d.result.durl : [], y = [];
        for (const g of m.slice(0, 1))
          if (g?.url && y.push(String(g.url)), Array.isArray(g?.backup_url))
            for (const w of g.backup_url)
              w && y.push(String(w));
        return Array.from(new Set(y.filter(Boolean).map((g) => g.replace(/^http:/, "https:")))).filter((g) => {
          try {
            const w = new URL(g);
            return w.protocol === "https:" && !w.username && !w.password;
          } catch {
            return !1;
          }
        });
      };
      for (const d of u)
        try {
          const m = t ? `bvid=${encodeURIComponent(t)}` : "", y = await l(
            `https://api.bilibili.com/x/player/playurl?${m}&cid=${e}&qn=${d}&fnval=1&fourk=0&platform=html5&high_quality=1`
          ), g = f(y);
          if (g.length > 0) {
            c = y, h = g, p = Number(y?.quality || d);
            break;
          }
        } catch (m) {
          a(m);
        }
      if (!h.length)
        for (const d of Array.from(/* @__PURE__ */ new Set([r, 64, 32])))
          try {
            const m = $(n, 5e3);
            let y;
            try {
              y = await this.getWbiKeys(m.signal);
            } finally {
              m.dispose();
            }
            const { ik: g, sk: w } = y, b = { cid: e, qn: d, fnval: 1, fourk: 0 };
            t && (b.bvid = t);
            const { signedQuery: v } = j(b, g, w), A = await l(
              `https://api.bilibili.com/x/player/wbi/playurl?${v}`
            ), k = f(A);
            if (k.length > 0) {
              c = A, h = k, p = Number(A?.quality || d);
              break;
            }
          } catch (m) {
            a(m);
          }
      if (!h.length)
        throw new Error("未能获取到有效视频直链播放流");
      return {
        sources: h,
        quality: p,
        acceptQuality: c?.accept_quality || [80, 64, 32, 16],
        acceptDescription: c?.accept_description || ["1080P 高清", "720P 高清", "480P 清晰", "360P 流畅"]
      };
    } finally {
      s.dispose();
    }
  }
  /**
   * 获取音频流：优先提取 DASH 纯音频流 (M4A，体积仅 ~3MB，彻底消除视频冗余与限速)，若无纯音频则降级至 360P 流畅视频流 (极小体积保底)
   */
  async fetchAudioStream(t, e, r) {
    const i = $(r, 18e3), s = i.signal, n = async (u) => {
      for (let c = 0; c < 2; c++) {
        s.throwIfAborted();
        const h = $(s, 6e3);
        try {
          return await this.api(u, { signal: h.signal });
        } catch (p) {
          if (s.throwIfAborted(), !(p?.name === "TimeoutError" || p instanceof TypeError) || c === 1)
            throw ([-352, -403, -101, -111].includes(p?.code) || [403, 412].includes(p?.status)) && (this.wbiKeysCache = null), p;
        } finally {
          h.dispose();
        }
      }
    }, l = (u) => {
      if (s.throwIfAborted(), [401, 403, 412, 429].includes(u?.status) || [-101, -111, -352, -412].includes(u?.code))
        throw this.wbiKeysCache = null, u;
      if (u?.name === "AbortError") throw u;
    }, a = (u) => {
      const c = u?.dash || u?.result?.dash, h = Array.isArray(c?.audio) ? c.audio : [];
      if (!h.length) return [];
      const p = [...h].sort((d, m) => Number(m?.id || 0) - Number(d?.id || 0)), f = [];
      for (const d of p) {
        if (d?.baseUrl && f.push(String(d.baseUrl)), d?.base_url && f.push(String(d.base_url)), Array.isArray(d?.backupUrl))
          for (const m of d.backupUrl) m && f.push(String(m));
        if (Array.isArray(d?.backup_url))
          for (const m of d.backup_url) m && f.push(String(m));
      }
      return Array.from(new Set(f.filter(Boolean).map((d) => d.replace(/^http:/, "https:")))).filter((d) => {
        try {
          const m = new URL(d);
          return m.protocol === "https:" && !m.username && !m.password;
        } catch {
          return !1;
        }
      });
    };
    try {
      s.throwIfAborted();
      try {
        const c = t ? `bvid=${encodeURIComponent(t)}` : "", h = await n(
          `https://api.bilibili.com/x/player/playurl?${c}&cid=${e}&qn=16&fnval=16&fourk=0&platform=html5`
        ), p = a(h);
        if (p.length > 0)
          return { sources: p, isPureAudio: !0 };
      } catch (c) {
        l(c);
      }
      try {
        const c = $(s, 5e3);
        let h;
        try {
          h = await this.getWbiKeys(c.signal);
        } finally {
          c.dispose();
        }
        const { ik: p, sk: f } = h, d = { cid: e, qn: 16, fnval: 16, fourk: 0 };
        t && (d.bvid = t);
        const { signedQuery: m } = j(d, p, f), y = await n(`https://api.bilibili.com/x/player/wbi/playurl?${m}`), g = a(y);
        if (g.length > 0)
          return { sources: g, isPureAudio: !0 };
      } catch (c) {
        l(c);
      }
      return { sources: (await this.fetchPlayStream(t, e, 16, s)).sources, isPureAudio: !1 };
    } finally {
      i.dispose();
    }
  }
  /**
   * 现代化多源视频流与分P信息自洽解析
   */
  async resolvePlayStream(t, e = 1, r) {
    if (t.cachedSourceUrl)
      return {
        title: t.title || t.bvid || "本地缓存视频",
        poster: t.cover || "",
        sources: [t.cachedSourceUrl],
        aid: t.aid || null,
        bvid: t.bvid || "",
        cid: null,
        cached: !0,
        owner: t.owner || t.author || "UP主",
        ownerFace: t.ownerFace || t.face || "",
        ownerMid: null,
        pubdate: 0,
        desc: t.desc || "本地缓存视频",
        views: t.views || 0,
        danmaku: t.danmaku || 0,
        likes: t.likes || 0,
        currentQuality: 0,
        acceptQuality: [],
        acceptDescription: [],
        pages: [],
        currentPage: 1,
        partTitle: ""
      };
    const i = String(t.bvid || "").trim(), s = String(t.aid || "").trim(), n = i.startsWith("BV") ? i : "", l = s.replace(/^av/i, "") || (i.startsWith("BV") ? "" : i.replace(/^av/i, "")), a = n ? `bvid=${encodeURIComponent(n)}` : `aid=${encodeURIComponent(l)}`, u = $(r, 2e4), c = u.signal;
    try {
      c.throwIfAborted();
      const h = t.cid && n && e === 1 ? this.fetchPlayStream(n, t.cid, Number(t.preferredQuality || 64), c).then((_) => ({ value: _, error: null }), (_) => ({ value: null, error: _ })) : null;
      let p = null;
      try {
        const _ = $(c, 6e3);
        try {
          p = await this.api(`https://api.bilibili.com/x/web-interface/view?${a}`, { signal: _.signal });
        } finally {
          _.dispose();
        }
      } catch {
        c.throwIfAborted();
      }
      const f = p?.bvid || "", d = f.startsWith("BV") ? f : n || "", y = (Array.isArray(p?.pages) ? p.pages : []).map((_) => ({
        cid: _.cid,
        page: _.page,
        part: _.part || `第${_.page}集`,
        duration: _.duration || 0
      })), g = y.findIndex((_) => _.page === e), w = g >= 0 ? y[g] : y[0] || null, b = w?.cid || p?.cid || t.cid;
      if (!b)
        throw new Error("无法获取视频 CID 标识");
      const v = Number(t.preferredQuality || 64), A = h && String(b) === String(t.cid) ? await h : null;
      c.throwIfAborted();
      const k = A && String(b) === String(t.cid) ? A.value || (() => {
        throw A.error;
      })() : await this.fetchPlayStream(d, b, v, c);
      return {
        title: p?.title || t.title || d,
        poster: String(p?.pic || t.cover || "").replace(/^http:/, "https:"),
        sources: k.sources,
        aid: p?.aid || t.aid || null,
        bvid: d,
        cid: b || null,
        owner: p?.owner?.name || t.owner || t.author || "UP主",
        ownerFace: p?.owner?.face ? String(p.owner.face).replace(/^http:/, "https:") : t.ownerFace || t.face || "",
        ownerMid: p?.owner?.mid || null,
        pubdate: p?.pubdate || 0,
        desc: p?.desc || t.desc || "暂无简介",
        views: p?.stat?.view || t.views || 0,
        danmaku: p?.stat?.danmaku || t.danmaku || 0,
        likes: p?.stat?.like || t.likes || 0,
        currentQuality: k.quality,
        acceptQuality: k.acceptQuality,
        acceptDescription: k.acceptDescription,
        pages: y,
        currentPage: w?.page || 1,
        partTitle: w?.part || ""
      };
    } finally {
      u.dispose();
    }
  }
  /**
   * 纯数据拉取并深度解析视频字幕轨道 (支持 WBI 签名鉴权与多语言挑选)
   */
  async fetchVideoSubtitleDetails(t, e, r) {
    r?.throwIfAborted();
    const i = await this.api(`https://api.bilibili.com/x/web-interface/view?bvid=${encodeURIComponent(t)}`, { signal: r });
    if (r?.throwIfAborted(), r && !i?.cid) throw new Error("无法读取视频详情，请重试");
    if (!i?.cid) return { ok: !1, reason: "视频不存在或未登录", cues: [] };
    const s = Array.isArray(i?.pages) ? i.pages : [], n = e || i.cid, l = s.find((S) => String(S.cid) === String(n)) || s[0] || null, a = e && l?.part ? ` · P${l.page} ${l.part}` : "", u = Number(l?.duration || i?.duration || 0), { ik: c, sk: h } = await this.getWbiKeys(r);
    r?.throwIfAborted();
    const { signedQuery: p } = j({ bvid: t, cid: n }, c, h), f = await this.api(`https://api.bilibili.com/x/player/wbi/v2?${p}`, { signal: r });
    if (r?.throwIfAborted(), r && !Array.isArray(f?.subtitle?.subtitles)) throw new Error("字幕轨道返回异常或当前账号无权读取");
    const d = f?.subtitle?.subtitles || [];
    if (!d.length)
      return { ok: !1, reason: `该视频${a ? "（" + a.trim() + "）" : ""}没有可用字幕`, cues: [] };
    const m = d.find((S) => /zh|中文|汉语|漢語/i.test((S.lan || "") + " " + (S.lan_doc || ""))) || d[0], y = m.subtitle_url || "", g = y.startsWith("//") ? `https:${y}` : y.startsWith("http") ? y : `https://${y}`, w = await fetch(g, { signal: r, credentials: "include", headers: { Accept: "application/json" } });
    if (!w.ok) throw new Error(`字幕获取失败: ${w.status}`);
    const b = await w.arrayBuffer();
    r?.throwIfAborted();
    let v;
    try {
      v = JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(b));
    } catch {
      try {
        v = JSON.parse(new TextDecoder("gb18030").decode(b));
      } catch {
        v = JSON.parse(new TextDecoder("big5").decode(b));
      }
    }
    if (r && !Array.isArray(v?.body)) throw new Error("字幕正文格式异常");
    const k = (v?.body || []).map((S, K) => ({
      id: `${S.from || 0}_${K}`,
      from: Number(S.from || 0),
      to: Number(S.to || S.from || 0),
      content: String(S.content || "").trim()
    })).filter((S) => S.content), _ = z(k, u);
    if (!_.valid)
      return { ok: !1, reason: _.reason || "字幕时间轴异常，已拦截", cues: [] };
    const x = (i.title || t) + a, T = [];
    if (T.push("标题：" + x), T.push("字幕轨道：" + d.map((S) => S.lan_doc || S.lan || "未知").join(" / ") + "（已选：" + (m.lan_doc || m.lan || "默认") + "）"), i.owner?.name && T.push("UP主：" + i.owner.name), i.pubdate) {
      const S = new Date(i.pubdate * 1e3);
      T.push(`发布时间：${S.getFullYear()}-${String(S.getMonth() + 1).padStart(2, "0")}-${String(S.getDate()).padStart(2, "0")}`);
    }
    T.push("链接：https://www.bilibili.com/video/" + t + (l?.page ? `?p=${l.page}` : ""));
    const V = k.map((S) => S.content).join(`\r
`), q = T.join(`\r
`) + `\r
\r
———— 字幕正文 ————\r
\r
`;
    return {
      ok: !0,
      title: x,
      bodyText: V,
      headText: q,
      lineCount: k.length,
      cues: k,
      aid: i.aid,
      desc: i.desc || "",
      viewPoints: Array.isArray(f?.view_points) ? f.view_points : []
    };
  }
  /**
   * 拉取并解析 B站 JSON 格式字幕流为标准化 Cue 列表
   */
  async fetchSubtitleCues(t) {
    if (!t) return [];
    const e = t.startsWith("//") ? `https:${t}` : t, r = await fetch(e);
    if (!r.ok) throw new Error(`字幕获取失败: ${r.statusText}`);
    return ((await r.json()).body || []).map((n) => ({
      from: Number(n.from || 0),
      to: Number(n.to || 0),
      content: String(n.content || "").trim()
    }));
  }
  /**
   * 分页获取视频评论区列表
   */
  async getVideoComments(t, e = 1, r = 20, i = 2) {
    const s = await this.api(
      `https://api.bilibili.com/x/v2/reply?type=1&oid=${t}&pn=${e}&ps=${r}&sort=${i}`
    ), n = s?.replies || [], l = s?.top || s?.upper?.top || null, a = s?.page || {}, u = Number(a.count || 0), c = (f, d = !1) => {
      const m = M(f.content), y = B(f.content), g = Array.isArray(f.replies) ? f.replies.map((w) => ({
        rpid: w.rpid,
        mid: Number(w.mid || 0),
        uname: String(w.member?.uname || "B站用户"),
        avatar: String(w.member?.avatar || "").replace(/^http:/, "https:"),
        message: String(w.content?.message || ""),
        timeText: new Date(Number(w.ctime || 0) * 1e3).toLocaleString(),
        like: Number(w.like || 0),
        pictures: R(w.content?.pictures),
        emotes: M(w.content),
        mentions: B(w.content)
      })) : [];
      return {
        rpid: f.rpid,
        mid: Number(f.mid || 0),
        uname: String(f.member?.uname || "匿名用户"),
        avatar: String(f.member?.avatar || "").replace(/^http:/, "https:"),
        message: String(f.content?.message || ""),
        timeText: new Date(Number(f.ctime || 0) * 1e3).toLocaleString(),
        like: Number(f.like || 0),
        rcount: Number(f.rcount || 0),
        isTop: d,
        pictures: R(f.content?.pictures),
        emotes: m,
        mentions: y,
        replies: g
      };
    }, h = [];
    e === 1 && l && typeof l == "object" && l.rpid && h.push(c(l, !0));
    const p = l?.rpid ? String(l.rpid) : "";
    for (const f of n)
      p && String(f.rpid) === p || h.push(c(f, !1));
    return {
      comments: h,
      total: u,
      hasMore: e * r < u
    };
  }
  /**
   * 分页获取某条根评论下的子回复（楼中楼）
   */
  async getSubReplies(t, e, r = 1, i = 10) {
    const s = await this.api(
      `https://api.bilibili.com/x/v2/reply/reply?type=1&oid=${t}&root=${e}&pn=${r}&ps=${i}`
    ), n = s?.replies || [], l = s?.page || {}, a = Number(l.count || 0);
    return {
      replies: n.map((c) => ({
        rpid: c.rpid,
        mid: Number(c.mid || 0),
        uname: String(c.member?.uname || "B站用户"),
        avatar: String(c.member?.avatar || "").replace(/^http:/, "https:"),
        message: String(c.content?.message || ""),
        timeText: new Date(Number(c.ctime || 0) * 1e3).toLocaleString(),
        like: Number(c.like || 0),
        pictures: R(c.content?.pictures),
        emotes: M(c.content),
        mentions: B(c.content)
      })),
      total: a,
      hasMore: r * i < a
    };
  }
  /**
   * 获取视频全量弹幕 XML 并解析为结构化列表
   */
  async getVideoDanmaku(t) {
    if (!t) return [];
    try {
      const e = [
        `https://comment.bilibili.com/${t}.xml`,
        `https://api.bilibili.com/x/v1/dm/list.so?oid=${t}`
      ];
      let r = "";
      for (const a of e)
        try {
          const u = await fetch(a);
          if (u.ok && (r = await u.text(), r && r.includes("<d p=")))
            break;
        } catch {
        }
      if (!r) return [];
      const n = new DOMParser().parseFromString(r, "text/xml").querySelectorAll("d"), l = [];
      return n.forEach((a, u) => {
        const h = (a.getAttribute("p") || "").split(","), p = parseFloat(h[0]) || 0, f = parseInt(h[1], 10) || 1, d = parseInt(h[2], 10) || 25, y = `#${(parseInt(h[3], 10) || 16777215).toString(16).padStart(6, "0")}`, g = parseInt(h[4], 10) || 0, w = parseInt(h[5], 10) || 0, b = h[6] || "", v = h[7] || String(u), A = a.textContent?.trim() || "";
        if (A) {
          const k = Math.floor(p / 60), _ = Math.floor(p % 60), x = `${String(k).padStart(2, "0")}:${String(_).padStart(2, "0")}`;
          l.push({
            id: v,
            time: p,
            timeStr: x,
            mode: f,
            size: d,
            color: y,
            timestamp: g,
            pool: w,
            userHash: b,
            text: A
          });
        }
      }), l.sort((a, u) => a.time - u.time), l;
    } catch (e) {
      return console.warn("[BiliService] 弹幕解析失败:", e), [];
    }
  }
  /**
   * 格式化毫秒或秒为 mm:ss
   */
  formatDuration(t) {
    if (!Number.isFinite(t) || t <= 0) return "0:00";
    const e = Math.floor(t / 60), r = Math.floor(t % 60);
    return `${e}:${String(r).padStart(2, "0")}`;
  }
}
const Z = N.getInstance(), tt = C.getInstance(), rt = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  BilibiliFavoritesTreeManager: C,
  BilibiliService: N,
  WBI_MIXIN_TAB: E,
  biliMd5: D,
  bilibiliFavoritesManager: tt,
  bilibiliService: Z,
  calculateWbiSign: j,
  extractSubtitlesFromText: H,
  getBiliQualityFullLabel: Y,
  getBiliQualityShortLabel: X,
  parseSrtToPlainText: W
}, Symbol.toStringTag, { value: "Module" }));
export {
  et as P,
  X as a,
  Z as b,
  j as c,
  rt as d,
  Y as g
};
