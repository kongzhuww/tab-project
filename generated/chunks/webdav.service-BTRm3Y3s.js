import { h as Q, r as le, w as de } from "./storage-repo-CeKQXDMh.js";
import { r as T, e as I, a as Z, c as p, p as F, S as C, b as z, i as x, B as ue, d as $, f as fe, m as we } from "./sync.service-C95RddFG.js";
const W = ["webdavUrl", "webdavUsername", "webdavPassword", "webdavFilename"], g = {
  webdavUrl: "https://dav.jianguoyun.com/dav/tab-project/",
  webdavUsername: "",
  webdavPassword: "",
  webdavFilename: "tab-project-settings.json"
}, D = {
  webdavUrl: "https://dav.jianguoyun.com/dav/LogicWeaver/",
  webdavFilename: "logicweaver-settings.json"
};
async function Ue() {
  const r = Q() ? await le([...W]) : Object.fromEntries(W.map((n) => [n, localStorage.getItem(n)])), t = !!(typeof r.webdavUsername == "string" && r.webdavUsername.trim() || typeof r.webdavPassword == "string" && r.webdavPassword), e = t ? D.webdavUrl : g.webdavUrl, a = t ? D.webdavFilename : g.webdavFilename;
  return {
    webdavUrl: typeof r.webdavUrl == "string" ? r.webdavUrl : e,
    webdavUsername: typeof r.webdavUsername == "string" ? r.webdavUsername : g.webdavUsername,
    webdavPassword: typeof r.webdavPassword == "string" ? r.webdavPassword : g.webdavPassword,
    webdavFilename: typeof r.webdavFilename == "string" ? r.webdavFilename : a
  };
}
async function Se(r, t) {
  if (r.webdavUrl.trim()) {
    const a = new URL(r.webdavUrl.trim());
    if (!["https:", "http:"].includes(a.protocol) || a.username || a.password) throw new Error("invalid-url");
  }
  if (/[\\/]/.test(r.webdavFilename)) throw new Error("invalid-filename");
  const e = {};
  for (const a of W)
    r[a] !== t[a] && (e[a] = a === "webdavPassword" ? r[a] : r[a].trim());
  if (Object.keys(e).length)
    if ((e.webdavUsername !== void 0 || e.webdavPassword !== void 0) && (e.webdavUrl === void 0 && r.webdavUrl.trim() === g.webdavUrl && (e.webdavUrl = g.webdavUrl), e.webdavFilename === void 0 && r.webdavFilename.trim() === g.webdavFilename && (e.webdavFilename = g.webdavFilename)), Q()) await de(e);
    else for (const [a, n] of Object.entries(e)) localStorage.setItem(a, n);
}
function Ce(r) {
  const t = !!(r.webdavUsername.trim() || r.webdavPassword);
  return {
    url: r.webdavUrl.trim() || (t ? D.webdavUrl : g.webdavUrl),
    username: r.webdavUsername.trim(),
    password: r.webdavPassword,
    filename: r.webdavFilename.trim() || (t ? D.webdavFilename : g.webdavFilename)
  };
}
let J = Promise.resolve();
const G = 41e3, j = 41999;
function he(r) {
  const t = J.then(async () => {
    const e = new URL(r);
    if (!["https:", "http:"].includes(e.protocol) || e.username || e.password)
      throw new Error("WebDAV 地址无效");
    e.hash = "";
    const a = typeof chrome < "u" ? chrome.declarativeNetRequest : void 0, n = typeof chrome < "u" ? chrome.runtime?.id : void 0;
    if (!a?.getSessionRules || !a?.updateSessionRules || !n)
      throw new Error("WebDAV 登录弹窗保护不可用，请在扩展中操作；未发送请求");
    const o = "^" + e.href.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$", s = await a.getSessionRules();
    if (s.find((d) => d.id >= G && d.id <= j && d.condition?.regexFilter === o && JSON.stringify(d.condition?.initiatorDomains) === JSON.stringify([n]) && JSON.stringify(d.condition?.resourceTypes) === JSON.stringify(["xmlhttprequest"]) && d.action?.type === "modifyHeaders" && d.action?.responseHeaders?.some((l) => l.header.toLowerCase() === "www-authenticate" && l.operation === "remove"))) return;
    const w = new Set(s.map((d) => d.id));
    let c = G;
    for (; w.has(c) && c <= j; ) c++;
    if (c > j) throw new Error("WebDAV 登录弹窗保护规则已满；未发送请求");
    await a.updateSessionRules({ addRules: [{
      id: c,
      priority: 1,
      action: {
        type: "modifyHeaders",
        responseHeaders: [{ header: "WWW-Authenticate", operation: "remove" }]
      },
      condition: { regexFilter: o, initiatorDomains: [n], resourceTypes: ["xmlhttprequest"] }
    }] });
  });
  return J = t.catch(() => {
  }), t;
}
async function k(r, t) {
  let e;
  try {
    e = new URL(r);
  } catch {
    throw new Error("WebDAV 地址无效");
  }
  if (!["https:", "http:"].includes(e.protocol) || e.username || e.password)
    throw new Error("WebDAV 地址无效");
  if (typeof chrome < "u" && chrome.permissions?.contains && !await chrome.permissions.contains({ origins: [`${e.protocol}//${e.hostname}/*`] }).catch(() => !1))
    throw new Error(`缺少 WebDAV 站点（${e.origin}）访问授权，请在“同步设置”中点击测试连接或保存以授权`);
  return await he(r), fetch(r, { ...t, credentials: "omit", redirect: "error" });
}
const M = "tab-project-webdav-encrypted", Y = 6e5, ee = 20 * 1024 * 1024, te = new TextEncoder().encode("tab-project-webdav-encrypted:v1");
function K(r) {
  const t = [];
  for (let e = 0; e < r.length; e += 8192) {
    const a = Math.min(e + 8192, r.length);
    let n = "";
    for (let o = e; o < a; o++) n += String.fromCharCode(r[o]);
    t.push(n);
  }
  return btoa(t.join(""));
}
function O(r, t) {
  if (typeof r != "string" || r.length > Math.ceil(t / 3) * 4 + 4 || r.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(r))
    throw new Error("加密备份格式无效");
  let e;
  try {
    e = atob(r);
  } catch {
    throw new Error("加密备份格式无效");
  }
  const a = new Uint8Array(e.length);
  for (let n = 0; n < e.length; n++) a[n] = e.charCodeAt(n);
  return a;
}
async function re(r, t) {
  const e = await crypto.subtle.importKey("raw", new TextEncoder().encode(r), "PBKDF2", !1, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: t, iterations: Y }, e, { name: "AES-GCM", length: 256 }, !1, ["encrypt", "decrypt"]);
}
function me(r) {
  return !!(r && typeof r == "object" && r.kind === M);
}
async function ge(r, t) {
  if (!t || t.length < 8) throw new Error("请先设置至少 8 个字符的独立备份口令");
  const e = new TextEncoder().encode(JSON.stringify(r));
  if (e.length > ee) throw new Error("备份超过 20 MB，未上传");
  const a = crypto.getRandomValues(new Uint8Array(16)), n = crypto.getRandomValues(new Uint8Array(12)), o = await re(t, a), s = await crypto.subtle.encrypt({ name: "AES-GCM", iv: n, additionalData: te, tagLength: 128 }, o, e);
  return { kind: M, version: 1, kdf: "PBKDF2-SHA-256", iterations: Y, cipher: "AES-256-GCM", salt: K(a), iv: K(n), ciphertext: K(new Uint8Array(s)) };
}
async function pe(r, t) {
  if (!t) throw new Error("请先在同步设置中输入备份口令");
  const e = r;
  if (!e || e.kind !== M || e.version !== 1 || e.kdf !== "PBKDF2-SHA-256" || e.iterations !== Y || e.cipher !== "AES-256-GCM") throw new Error("加密备份版本或格式不受支持");
  const a = O(e.salt, 16), n = O(e.iv, 12), o = O(e.ciphertext, ee + 16);
  if (a.length !== 16 || n.length !== 12 || o.length < 16) throw new Error("加密备份格式无效");
  try {
    const s = await re(t, a), i = await crypto.subtle.decrypt({ name: "AES-GCM", iv: n, additionalData: te, tagLength: 128 }, s, o);
    return JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(i));
  } catch {
    throw new Error("备份口令错误或加密文件已损坏；未修改本地或云端数据");
  }
}
const m = "webdavBackupPassphraseV1";
function _() {
  if (typeof chrome > "u" || !chrome.storage?.local || !chrome.storage?.session) throw new Error("需要在浏览器扩展中管理备份口令");
  return { local: chrome.storage.local, session: chrome.storage.session };
}
const L = {
  async get() {
    const { local: r, session: t } = _();
    t.setAccessLevel && await t.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
    const e = (await t.get(m))[m];
    if (typeof e == "string" && e.length >= 8) return e;
    const a = (await r.get(m))[m];
    return typeof a == "string" && a.length >= 8 ? a : null;
  },
  async remember(r, t) {
    if (r.length < 8) throw new Error("备份口令至少需要 8 个字符");
    const { local: e, session: a } = _();
    a.setAccessLevel && await a.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" }), t ? (await e.set({ [m]: r }), await a.remove(m)) : (await a.set({ [m]: r }), await e.remove(m));
  },
  async forget() {
    const { local: r, session: t } = _();
    await t.remove(m), await r.remove(m);
  }
}, R = "multicaSessionV1", A = "multicaCredentialV1";
function ae() {
  if (typeof chrome > "u" || !chrome.storage?.local)
    throw new Error("需要在扩展中访问本机凭据存储");
  return chrome.storage.local;
}
function v(r) {
  const t = r;
  return !!(t && typeof t.token == "string" && t.token.trim() && typeof t.workspaceId == "string" && t.workspaceId.trim());
}
async function ye(r) {
  const t = typeof navigator < "u" ? navigator.locks : void 0;
  return t ? await t.request("tab-project:multica-credentials", r) : await r();
}
async function ne() {
  const t = (await ae().get(A))[A];
  if (t !== void 0) return v(t) ? t : null;
  const e = chrome.storage?.session;
  if (!e) return null;
  const a = (await e.get(R))[R];
  return v(a) ? a : null;
}
async function ve(r) {
  if (!v(r)) throw new Error("加密备份中的历史连接格式无效");
  return ye(async () => {
    const t = ae(), e = (await t.get(A))[A], a = chrome.storage?.session ? (await chrome.storage.session.get(R))[R] : void 0;
    return e !== void 0 || a !== void 0 ? "kept" : (await t.set({ [A]: { token: r.token, workspaceId: r.workspaceId } }), "restored");
  });
}
const H = "webdavAutoBaselineV1", N = "webdavAutoEnabledV1", be = "webdavAutoAttemptedV1";
async function oe(r) {
  const t = new TextEncoder().encode(p(r)), e = new Uint8Array(await crypto.subtle.digest("SHA-256", t));
  return Array.from(e, (a) => a.toString(16).padStart(2, "0")).join("");
}
async function se(r) {
  return oe({ url: r.url, username: r.username, filename: r.filename || "" });
}
async function E(r, t) {
  return oe({ settings: I(r).sanitized, multicaCredential: t || null });
}
async function V() {
  const r = await T(), t = await ne();
  return { settings: r, credential: t, hash: await E(r, t) };
}
function B() {
  if (typeof chrome > "u" || !chrome.storage?.local) throw new Error("本地存储不可用");
  return chrome.storage.local;
}
async function Le(r) {
  const t = (await B().get(H))[H];
  return !t || typeof t != "object" || typeof t.etag != "string" || !t.etag || typeof t.fileUrl != "string" || !t.fileUrl || !/^[a-f0-9]{64}$/.test(t.localHash || "") || t.configHash !== await se(r) ? null : t;
}
async function ke(r, t, e, a) {
  if (!/^[a-f0-9]{64}$/.test(t) || !e || !a) throw new Error("同步基准无效");
  await B().set({ [H]: { configHash: await se(r), localHash: t, etag: e, fileUrl: a } });
}
async function Te() {
  return (await B().get(N))[N] === !0;
}
async function De(r) {
  await B().set({ [N]: r }), typeof chrome < "u" && chrome.storage?.session && await chrome.storage.session.remove(be);
}
function Re(r, t, e, a) {
  for (const n of Z)
    if (n.some((o) => r[o] !== void 0 && r[o] !== null && r[o] !== "") && p(n.map((o) => r[o] ?? null)) !== p(n.map((o) => t[o] ?? null)))
      return !0;
  return !!(e && p(e) !== p(a || null));
}
function ie(r, t) {
  if (t == null || t === "") return !1;
  if (r == null || r === "") return !0;
  if (Array.isArray(t)) {
    if (!Array.isArray(r)) return !0;
    const e = new Set(r.map((a) => p(a)));
    return t.some((a) => !e.has(p(a)));
  }
  if (typeof t == "object") {
    if (!r || typeof r != "object" || Array.isArray(r)) return !0;
    const e = r, a = t;
    return Object.keys(a).some((n) => ie(e[n], a[n]));
  }
  return !1;
}
function Be(r, t, e) {
  const a = t !== r.localHash, n = e !== r.etag;
  return a ? n ? "conflict" : "upload" : n ? "download" : "unchanged";
}
function Pe(r) {
  return `检测到云端备份中有本机缺少或已被修改的背包内容。${r ? `
（云端：提示词 ${r.cloudPrompts} 条、文章 ${r.cloudArticles} 篇；本机：提示词 ${r.localPrompts} 条、文章 ${r.localArticles} 篇）` : ""}

• 若你是刚重装/换机想找回云端数据，请点「取消」，再通过「用云端覆盖本地」或导出备份。
• 若你确认本机当前内容才是最新（含在本机编辑或删除的条目），点击「确定」将以本机状态上传覆盖云端。`;
}
function ce(r, t) {
  for (const e of Z)
    if (e.some((a) => r[a] !== void 0 && r[a] !== null && r[a] !== ""))
      for (const a of e)
        r[a] !== void 0 ? t[a] = r[a] : delete t[a];
  return t;
}
function q(r, t) {
  return ce(r, we(r, t));
}
async function X(r, t, e, a) {
  if (!e || !a) return !1;
  try {
    const n = await V(), o = await E(t.settings || {}, t.multicaCredential);
    return n.hash !== o ? !1 : (await ke(r, n.hash, e, a), !0);
  } catch {
    return !1;
  }
}
class y {
  constructor() {
  }
  static getInstance() {
    return y.instance || (y.instance = new y()), y.instance;
  }
  /**
   * 生成 Base64 Basic Auth 凭据
   */
  getAuthHeader(t) {
    const e = `${t.username}:${t.password}`;
    try {
      return `Basic ${btoa(unescape(encodeURIComponent(e)))}`;
    } catch {
      return `Basic ${btoa(e)}`;
    }
  }
  /**
   * 规范化与提取坚果云可用的目录候选列表
   * 核心原因：坚果云 WebDAV 严禁在根目录 /dav/ 直接创建文件，否则服务器必然返回 HTTP 403 Forbidden！
   */
  getCandidateUrls(t) {
    let e = (t.url || "https://dav.jianguoyun.com/dav/").trim();
    e.endsWith("/") || (e += "/");
    const a = (t.filename || "tab-project-settings.json").trim().replace(/^\//, "");
    if (e.includes("dav.jianguoyun.com"))
      try {
        const o = new URL(e), s = decodeURIComponent(o.pathname.replace(/\/+$/, ""));
        if (s === "/dav" || s === "") {
          const i = o.origin;
          return [
            {
              dirUrl: `${i}/dav/tab-project/`,
              fileUrl: `${i}/dav/tab-project/${a}`
            },
            {
              dirUrl: `${i}/dav/%E6%88%91%E7%9A%84%E5%9D%9A%E6%9E%9C%E4%BA%91/`,
              fileUrl: `${i}/dav/%E6%88%91%E7%9A%84%E5%9D%9A%E6%9E%9C%E4%BA%91/${a}`
            },
            {
              dirUrl: `${i}/dav/LogicWeaver/`,
              fileUrl: `${i}/dav/LogicWeaver/${a}`
            }
          ];
        }
      } catch {
      }
    return [
      {
        dirUrl: e,
        fileUrl: e + a
      }
    ];
  }
  /**
   * 拼接最终完整的文件远程 URL（取首选候选）
   */
  getFullFileUrl(t) {
    return this.getCandidateUrls(t)[0].fileUrl;
  }
  /**
   * 确保 WebDAV 目录存在（使用 MKCOL 创建集合目录）
   */
  async ensureDirectory(t, e) {
    try {
      const a = await k(t, {
        method: "MKCOL",
        headers: { Authorization: e },
        signal: AbortSignal.timeout(6e3)
      });
      return a.status === 201 || a.status === 405 || a.ok;
    } catch {
      return !1;
    }
  }
  /**
   * 测试 WebDAV 连通性
   */
  async testConnection(t) {
    if (!t.url || !t.username || !t.password)
      return { ok: !1, message: "请完整填写 WebDAV 服务器地址、账号和应用密码" };
    const e = this.getAuthHeader(t), n = this.getCandidateUrls(t)[0].dirUrl;
    try {
      await this.ensureDirectory(n, e);
      const o = await k(n, {
        method: "PROPFIND",
        headers: {
          Authorization: e,
          Depth: "0"
        },
        signal: AbortSignal.timeout(1e4)
      });
      return o.status === 207 || o.status === 200 ? { ok: !0, message: `✓ 坚果云认证成功！同步目标目录: ${new URL(n).pathname}` } : o.status === 401 ? { ok: !1, message: "认证失败 (401): 必须在坚果云网页版【安全选项】中生成“应用专用密码”，不能用登录密码！" } : o.status === 403 ? {
        ok: !1,
        message: "坚果云返回 403: 坚果云根目录不可直接访问或本月免费流量已耗尽。请在地址后追加同步文件夹，如 /dav/我的坚果云/"
      } : o.status === 404 ? { ok: !1, message: "目录不存在 (404)，请在坚果云网页版创建对应文件夹" } : (await k(n, {
        method: "OPTIONS",
        headers: { Authorization: e },
        signal: AbortSignal.timeout(6e3)
      })).ok ? { ok: !0, message: "✓ WebDAV 服务握手成功！" } : { ok: !1, message: `服务器返回状态 HTTP ${o.status}` };
    } catch (o) {
      return { ok: !1, message: `网络连接异常: ${o?.message || "请求超时或受阻"}` };
    }
  }
  /**
   * 上传配置到 WebDAV (PUT)
   * 包含自动 MKCOL 目录创建与坚果云 403 智能回退
   */
  async upload(t, e, a = {}) {
    if (!t.url || !t.username || !t.password) return { ok: !1, error: "请先填写 WebDAV 连接设置" };
    let n = !1;
    try {
      const o = a.passphrase || await L.get();
      if (!o) return { ok: !1, errorKind: "policy", error: "请先在设置 → 同步中设置备份加密口令" };
      const s = a.preflight || await this.download(t, { passphrase: o });
      if (!s.ok && !s.notFound) return { ok: !1, error: s.error || "无法确认云端备份，未上传" };
      if (s.ok && !s.encrypted && !a.migrateLegacy) return { ok: !1, errorKind: "policy", error: "云端是旧版明文备份；请先使用「迁移旧备份并加密」，未覆盖原文件" };
      if (s.ok && F(s.data, C, { allowCredentials: s.encrypted === !0 }), s.ok && !s.etag) return { ok: !1, errorKind: "policy", error: "服务器未提供 ETag，无法安全防止并发覆盖；未上传" };
      let i;
      if (e && typeof e == "object" && e.settings && typeof e.settings == "object") {
        const { sanitized: b } = I(e.settings);
        i = { ...e, settings: b };
      } else i = await z(I(e).sanitized);
      const w = await ge(i, o), c = JSON.stringify(w), d = s.fileUrl ? this.getCandidateUrls(t).find((b) => b.fileUrl === s.fileUrl) : this.getCandidateUrls(t)[0];
      if (!d) return { ok: !1, error: "无法确定云端备份位置，未上传" };
      const l = this.getAuthHeader(t);
      if (await this.ensureDirectory(d.dirUrl, l), await L.get() !== o) return { ok: !1, error: "备份口令已在其他页面变更；未上传，请重新操作" };
      a.beforePut && await a.beforePut(), n = !0;
      const f = await k(d.fileUrl, { method: "PUT", headers: { Authorization: l, "Content-Type": "application/json; charset=utf-8", ...s.ok ? { "If-Match": s.etag } : { "If-None-Match": "*" } }, body: c, signal: AbortSignal.timeout(2e4) });
      return [200, 201, 204].includes(f.status) ? { ok: !0, byteLength: new TextEncoder().encode(c).length, etag: f.headers.get("etag") || void 0, fileUrl: d.fileUrl } : f.status === 412 || f.status === 409 ? { ok: !1, error: "云端备份已变化，请重新读取后再试；未覆盖" } : { ok: !1, error: `WebDAV 上传失败（HTTP ${f.status}），请检查权限和目录` };
    } catch (o) {
      return { ok: !1, error: n ? "上传结果未确认；可能已生效，请先刷新云端核对，勿重复上传" : o instanceof Error ? o.message : "加密上传失败；未提交云端" };
    }
  }
  /**
   * 从 WebDAV 下载配置 (GET)
   * 支持多候选目录智能查找
   */
  async download(t, e = {}) {
    if (!t.url || !t.username || !t.password)
      return { ok: !1, error: "请先在设置中填写坚果云 WebDAV 账号与应用密码" };
    const a = this.getAuthHeader(t), n = this.getCandidateUrls(t);
    let o = "";
    for (const s of n)
      try {
        const i = await k(s.fileUrl, {
          method: "GET",
          headers: {
            Authorization: a,
            Accept: "application/json, text/plain, */*"
          },
          signal: AbortSignal.timeout(15e3)
        });
        if (i.status === 200) {
          const w = await i.text();
          if (w.length > 30 * 1024 * 1024) return { ok: !1, error: "云端备份过大，未读取或修改本地数据" };
          let c;
          try {
            c = JSON.parse(w), typeof c == "string" && (c = JSON.parse(c));
          } catch {
            return { ok: !1, error: "云端备份格式无效，未修改本地数据" };
          }
          const d = me(c);
          if (d)
            try {
              const l = e.passphrase || await L.get();
              if (!l) return { ok: !1, error: "云端备份已加密；请先在设置 → 同步中输入备份口令" };
              c = await pe(c, l);
            } catch (l) {
              return { ok: !1, error: l instanceof Error ? l.message : "无法解密云端备份，未修改数据" };
            }
          return x(c) ? { ok: !0, data: c, encrypted: d, fileUrl: s.fileUrl, etag: i.headers.get("etag") } : { ok: !1, error: "云端备份格式无效，未修改本地数据" };
        }
        if (i.status === 401)
          return { ok: !1, error: "坚果云 WebDAV 鉴权失败，请核对账号与应用密码" };
        if (i.status === 403) return { ok: !1, error: "WebDAV 返回 HTTP 403，无法确认云端备份，未修改数据" };
        if (i.status === 404) {
          o = "云端未找到备份文件，请确认是否已先在另一台电脑上执行过备份";
          continue;
        }
        return { ok: !1, error: `读取云端失败（HTTP ${i.status}），未修改数据` };
      } catch {
        return { ok: !1, error: "读取云端失败或超时，未修改数据" };
      }
    return { ok: !1, notFound: !0, error: o || "未找到可恢复的备份文件" };
  }
  /**
   * 一键将本机配置与白名单数据清洗打包并推送到 WebDAV
   * 支持 mergeRemote: true 先拉取云端并集合并可合并项（冲突项自动拦截），再上传推送
   */
  async pushCurrentConfig(t, e = {}) {
    try {
      const a = await L.get();
      if (!a) return { ok: !1, errorKind: "policy", error: "请先在设置 → 同步中设置备份加密口令" };
      const n = await this.download(t, { passphrase: a });
      if (!n.ok && !n.notFound) return { ok: !1, error: n.error || "无法读取云端备份，未上传" };
      if (e.expectedRemoteEtag && (!n.ok || n.etag !== e.expectedRemoteEtag || n.fileUrl !== e.expectedRemoteUrl)) return { ok: !1, error: "云端备份已变化，请确认后再同步；未上传" };
      if (n.ok) {
        const u = F(n.data, C, { allowCredentials: n.encrypted === !0 });
        if (e.migrateLegacy && !n.encrypted) {
          const h = x(n.data.settings) ? n.data.settings : n.data, U = /* @__PURE__ */ new Set(["formatVersion", "clientDevice", "deviceId", "deviceName", "exportedAt", "backupKind", "credentialsIncluded", "changeSummary"]);
          if (Object.keys(h).some((S) => !U.has(S) && (!C.includes(S) || h[S] != null && !Object.hasOwn(u.sanitized, S)))) return { ok: !1, errorKind: "policy", error: "旧备份含未知或无法完整迁移的数据；请保留原文件并使用新文件名备份，未覆盖" };
        }
        if (!n.encrypted && !e.migrateLegacy) return { ok: !1, errorKind: "policy", error: "云端是旧版明文备份；请先使用「迁移旧备份并加密」，未覆盖原文件" };
        if (!n.etag) return { ok: !1, errorKind: "policy", error: "服务器未提供 ETag，无法安全防止并发覆盖；未上传" };
      } else if (e.migrateLegacy) return { ok: !1, error: "没有找到旧版明文备份，未上传" };
      if (e.migrateLegacy && n.encrypted) return { ok: !1, error: "云端备份已经加密，无需迁移；未上传" };
      let o = await T();
      if (n.ok && n.encrypted && !e.allowBackpackOverwrite) {
        const u = x(n.data.settings) ? n.data.settings : n.data;
        if (ue.some((h) => Array.isArray(u[h]) && ie(o[h], u[h]))) {
          const h = (U, P) => Array.isArray(U[P]) ? U[P].length : 0;
          return {
            ok: !1,
            errorKind: "policy",
            missingCloudBackpack: !0,
            backpackDiff: {
              localPrompts: h(o, "logicweaver_prompt_backpack_v1"),
              cloudPrompts: h(u, "logicweaver_prompt_backpack_v1"),
              localArticles: h(o, "logicweaver_saved_articles_v1"),
              cloudArticles: h(u, "logicweaver_saved_articles_v1")
            },
            error: "本机缺少云端已有的背包内容；未上传，以免覆盖提示词或文章。请先分别导出备份并核对。"
          };
        }
      }
      (e.mergeRemote || e.migrateLegacy) && n.ok && (o = q(o, n.data.settings || n.data));
      const s = await ne();
      if (e.expectedLocalHash && await E(await T(), s) !== e.expectedLocalHash) return { ok: !1, error: "本地配置已变化，请确认后再同步；未上传" };
      const i = n.encrypted ? n.data?.multicaCredential : void 0;
      if (i !== void 0 && !v(i)) return { ok: !1, error: "云端 Multica 凭证格式无效，未上传" };
      if (s && v(i) && (s.token !== i.token || s.workspaceId !== i.workspaceId)) return { ok: !1, error: "本机与云端 Multica 连接不同；为避免覆盖其他账号，已取消上传。可使用独立的备份文件名" };
      const w = await z(o), c = { ...w, credentialsIncluded: !0, ...s || i ? { multicaCredential: s || i } : {} }, d = e.expectedLocalHash || e.beforeAutoWrite ? async () => {
        if (e.beforeAutoWrite && await e.beforeAutoWrite(), e.expectedLocalHash && (await V()).hash !== e.expectedLocalHash) throw new Error("本地配置已变化，请确认后再同步；未上传");
      } : void 0, l = await this.upload(t, c, { preflight: n, migrateLegacy: e.migrateLegacy, passphrase: a, beforePut: d });
      if (!l.ok) return { ok: !1, error: l.error || "加密上传失败", errorKind: l.errorKind };
      let f = l.etag;
      if (!f) {
        const u = await this.download(t, { passphrase: a });
        u.ok && u.encrypted && u.etag && u.fileUrl === l.fileUrl && await E(u.data.settings || {}, u.data.multicaCredential) === await E(c.settings, c.multicaCredential) && (f = u.etag);
      }
      const b = await X(t, c, f, l.fileUrl);
      return { ok: !0, count: Object.keys(w.settings).length, byteLength: l.byteLength, etag: f, baselineRecorded: b };
    } catch (a) {
      return { ok: !1, errorKind: a instanceof $ ? "policy" : "operation", error: a instanceof Error ? a.message : "加密备份失败；未确认上传" };
    }
  }
  /**
   * 一键从 WebDAV 拉取配置并对齐恢复到本地
   */
  async pullCurrentConfig(t, e = {}) {
    try {
      const a = await this.download(t);
      if (!a.ok || !a.data)
        return { ok: !1, error: a.error || "未在服务器找到对应备份文件" };
      if (!a.encrypted) return { ok: !1, errorKind: "policy", error: "云端为旧版明文备份；请先通过「迁移旧备份并加密」确认迁移，未恢复数据" };
      if (e.expectedRemoteEtag && (a.etag !== e.expectedRemoteEtag || a.fileUrl !== e.expectedRemoteUrl)) return { ok: !1, error: "云端备份已变化，请确认后再同步；未恢复数据" };
      let n = a.data;
      const o = F(n, C, { allowCredentials: !0 }), s = a.encrypted ? n.multicaCredential : void 0;
      if (s !== void 0 && !v(s)) return { ok: !1, error: "备份中的 Multica 连接格式无效，未恢复任何数据" };
      const i = await T(), w = e.merge ? q(i, o.sanitized) : ce(i, { ...o.sanitized });
      n = { ...n, settings: w };
      const c = e.expectedLocalHash || e.beforeAutoWrite ? async () => {
        if (e.beforeAutoWrite && await e.beforeAutoWrite(), e.expectedLocalHash && (await V()).hash !== e.expectedLocalHash) throw new Error("本地配置已变化，请确认后再同步；未恢复数据");
      } : void 0, d = await fe(n, { allowCredentials: !0, beforeCommit: c });
      let l;
      if (s !== void 0)
        try {
          l = await ve(s);
        } catch {
          return { ok: !1, error: "普通配置已恢复，但历史连接凭据保存失败" };
        }
      const f = await X(t, a.data, a.etag, a.fileUrl);
      return { ok: !0, ...d, credentialResult: l, etag: a.etag || void 0, baselineRecorded: f };
    } catch (a) {
      const n = a?.message || "恢复失败";
      return {
        ok: !1,
        errorKind: a instanceof $ || a?.name === "SyncBackupError" ? "policy" : "operation",
        error: a instanceof $ || a?.name === "SyncBackupError" ? a.message : `恢复过程发生异常: ${n}`
      };
    }
  }
}
const Fe = y.getInstance();
export {
  be as A,
  g as W,
  Te as a,
  Fe as b,
  se as c,
  V as d,
  ke as e,
  Be as f,
  Re as g,
  ie as h,
  De as i,
  Se as j,
  Pe as k,
  Ue as l,
  Le as r,
  E as s,
  Ce as t,
  L as w
};
