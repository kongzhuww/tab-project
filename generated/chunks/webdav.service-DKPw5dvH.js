import { h as X, r as ce, w as le } from "./storage-repo-CeKQXDMh.js";
import { c as m, e as H, r as L, a as Q, p as B, S as U, b as Y, i as O, B as ue, d as K, f as de, m as fe } from "./sync.service-CErP40Uu.js";
const T = ["webdavUrl", "webdavUsername", "webdavPassword", "webdavFilename"], W = { webdavUrl: "https://dav.jianguoyun.com/dav/LogicWeaver/", webdavUsername: "", webdavPassword: "", webdavFilename: "logicweaver-settings.json" };
async function Ee() {
  const a = X() ? await ce([...T]) : Object.fromEntries(T.map((t) => [t, localStorage.getItem(t)]));
  return Object.fromEntries(T.map((t) => [t, typeof a[t] == "string" ? a[t] : W[t]]));
}
async function Se(a, t) {
  if (a.webdavUrl.trim()) {
    const r = new URL(a.webdavUrl.trim());
    if (!["https:", "http:"].includes(r.protocol) || r.username || r.password) throw new Error("invalid-url");
  }
  if (/[\\/]/.test(a.webdavFilename)) throw new Error("invalid-filename");
  const e = {};
  for (const r of T)
    a[r] !== t[r] && (e[r] = r === "webdavPassword" ? a[r] : a[r].trim());
  if (Object.keys(e).length)
    if (X()) await le(e);
    else for (const [r, n] of Object.entries(e)) localStorage.setItem(r, n);
}
function Ue(a) {
  return {
    url: a.webdavUrl.trim() || W.webdavUrl,
    username: a.webdavUsername.trim(),
    password: a.webdavPassword,
    filename: a.webdavFilename.trim() || W.webdavFilename
  };
}
let z = Promise.resolve();
const J = 41e3, I = 41999;
function he(a) {
  const t = z.then(async () => {
    const e = new URL(a);
    if (!["https:", "http:"].includes(e.protocol) || e.username || e.password)
      throw new Error("WebDAV 地址无效");
    e.hash = "";
    const r = typeof chrome < "u" ? chrome.declarativeNetRequest : void 0, n = typeof chrome < "u" ? chrome.runtime?.id : void 0;
    if (!r?.getSessionRules || !r?.updateSessionRules || !n)
      throw new Error("WebDAV 登录弹窗保护不可用，请在扩展中操作；未发送请求");
    const o = "^" + e.href.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$", s = await r.getSessionRules();
    if (s.find((u) => u.id >= J && u.id <= I && u.condition?.regexFilter === o && JSON.stringify(u.condition?.initiatorDomains) === JSON.stringify([n]) && JSON.stringify(u.condition?.resourceTypes) === JSON.stringify(["xmlhttprequest"]) && u.action?.type === "modifyHeaders" && u.action?.responseHeaders?.some((l) => l.header.toLowerCase() === "www-authenticate" && l.operation === "remove"))) return;
    const h = new Set(s.map((u) => u.id));
    let c = J;
    for (; h.has(c) && c <= I; ) c++;
    if (c > I) throw new Error("WebDAV 登录弹窗保护规则已满；未发送请求");
    await r.updateSessionRules({ addRules: [{
      id: c,
      priority: 1,
      action: {
        type: "modifyHeaders",
        responseHeaders: [{ header: "WWW-Authenticate", operation: "remove" }]
      },
      condition: { regexFilter: o, initiatorDomains: [n], resourceTypes: ["xmlhttprequest"] }
    }] });
  });
  return z = t.catch(() => {
  }), t;
}
async function v(a, t) {
  let e;
  try {
    e = new URL(a);
  } catch {
    throw new Error("WebDAV 地址无效");
  }
  if (!["https:", "http:"].includes(e.protocol) || e.username || e.password)
    throw new Error("WebDAV 地址无效");
  if (typeof chrome < "u" && chrome.permissions?.contains && !await chrome.permissions.contains({ origins: [`${e.protocol}//${e.hostname}/*`] }).catch(() => !1))
    throw new Error(`缺少 WebDAV 站点（${e.origin}）访问授权，请在“同步设置”中点击测试连接或保存以授权`);
  return await he(a), fetch(a, { ...t, credentials: "omit", redirect: "error" });
}
const V = "tab-project-webdav-encrypted", M = 6e5, Z = 20 * 1024 * 1024, ee = new TextEncoder().encode("tab-project-webdav-encrypted:v1");
function P(a) {
  const t = [];
  for (let e = 0; e < a.length; e += 8192) {
    const r = Math.min(e + 8192, a.length);
    let n = "";
    for (let o = e; o < r; o++) n += String.fromCharCode(a[o]);
    t.push(n);
  }
  return btoa(t.join(""));
}
function $(a, t) {
  if (typeof a != "string" || a.length > Math.ceil(t / 3) * 4 + 4 || a.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(a))
    throw new Error("加密备份格式无效");
  let e;
  try {
    e = atob(a);
  } catch {
    throw new Error("加密备份格式无效");
  }
  const r = new Uint8Array(e.length);
  for (let n = 0; n < e.length; n++) r[n] = e.charCodeAt(n);
  return r;
}
async function te(a, t) {
  const e = await crypto.subtle.importKey("raw", new TextEncoder().encode(a), "PBKDF2", !1, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: t, iterations: M }, e, { name: "AES-GCM", length: 256 }, !1, ["encrypt", "decrypt"]);
}
function we(a) {
  return !!(a && typeof a == "object" && a.kind === V);
}
async function ge(a, t) {
  if (!t || t.length < 8) throw new Error("请先设置至少 8 个字符的独立备份口令");
  const e = new TextEncoder().encode(JSON.stringify(a));
  if (e.length > Z) throw new Error("备份超过 20 MB，未上传");
  const r = crypto.getRandomValues(new Uint8Array(16)), n = crypto.getRandomValues(new Uint8Array(12)), o = await te(t, r), s = await crypto.subtle.encrypt({ name: "AES-GCM", iv: n, additionalData: ee, tagLength: 128 }, o, e);
  return { kind: V, version: 1, kdf: "PBKDF2-SHA-256", iterations: M, cipher: "AES-256-GCM", salt: P(r), iv: P(n), ciphertext: P(new Uint8Array(s)) };
}
async function me(a, t) {
  if (!t) throw new Error("请先在同步设置中输入备份口令");
  const e = a;
  if (!e || e.kind !== V || e.version !== 1 || e.kdf !== "PBKDF2-SHA-256" || e.iterations !== M || e.cipher !== "AES-256-GCM") throw new Error("加密备份版本或格式不受支持");
  const r = $(e.salt, 16), n = $(e.iv, 12), o = $(e.ciphertext, Z + 16);
  if (r.length !== 16 || n.length !== 12 || o.length < 16) throw new Error("加密备份格式无效");
  try {
    const s = await te(t, r), i = await crypto.subtle.decrypt({ name: "AES-GCM", iv: n, additionalData: ee, tagLength: 128 }, s, o);
    return JSON.parse(new TextDecoder("utf-8", { fatal: !0 }).decode(i));
  } catch {
    throw new Error("备份口令错误或加密文件已损坏；未修改本地或云端数据");
  }
}
const g = "webdavBackupPassphraseV1";
function _() {
  if (typeof chrome > "u" || !chrome.storage?.local || !chrome.storage?.session) throw new Error("需要在浏览器扩展中管理备份口令");
  return { local: chrome.storage.local, session: chrome.storage.session };
}
const C = {
  async get() {
    const { local: a, session: t } = _();
    t.setAccessLevel && await t.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" });
    const e = (await t.get(g))[g];
    if (typeof e == "string" && e.length >= 8) return e;
    const r = (await a.get(g))[g];
    return typeof r == "string" && r.length >= 8 ? r : null;
  },
  async remember(a, t) {
    if (a.length < 8) throw new Error("备份口令至少需要 8 个字符");
    const { local: e, session: r } = _();
    r.setAccessLevel && await r.setAccessLevel({ accessLevel: "TRUSTED_CONTEXTS" }), t ? (await e.set({ [g]: a }), await r.remove(g)) : (await r.set({ [g]: a }), await e.remove(g));
  },
  async forget() {
    const { local: a, session: t } = _();
    await t.remove(g), await a.remove(g);
  }
}, D = "multicaSessionV1", b = "multicaCredentialV1";
function re() {
  if (typeof chrome > "u" || !chrome.storage?.local)
    throw new Error("需要在扩展中访问本机凭据存储");
  return chrome.storage.local;
}
function y(a) {
  const t = a;
  return !!(t && typeof t.token == "string" && t.token.trim() && typeof t.workspaceId == "string" && t.workspaceId.trim());
}
async function pe(a) {
  const t = typeof navigator < "u" ? navigator.locks : void 0;
  return t ? await t.request("tab-project:multica-credentials", a) : await a();
}
async function ae() {
  const t = (await re().get(b))[b];
  if (t !== void 0) return y(t) ? t : null;
  const e = chrome.storage?.session;
  if (!e) return null;
  const r = (await e.get(D))[D];
  return y(r) ? r : null;
}
async function ye(a) {
  if (!y(a)) throw new Error("加密备份中的历史连接格式无效");
  return pe(async () => {
    const t = re(), e = (await t.get(b))[b], r = chrome.storage?.session ? (await chrome.storage.session.get(D))[D] : void 0;
    return e !== void 0 || r !== void 0 ? "kept" : (await t.set({ [b]: { token: a.token, workspaceId: a.workspaceId } }), "restored");
  });
}
const j = "webdavAutoBaselineV1", N = "webdavAutoEnabledV1", ke = "webdavAutoAttemptedV1";
async function ne(a) {
  const t = new TextEncoder().encode(m(a)), e = new Uint8Array(await crypto.subtle.digest("SHA-256", t));
  return Array.from(e, (r) => r.toString(16).padStart(2, "0")).join("");
}
async function oe(a) {
  return ne({ url: a.url, username: a.username, filename: a.filename || "" });
}
async function A(a, t) {
  return ne({ settings: H(a).sanitized, multicaCredential: t || null });
}
async function F() {
  const a = await L(), t = await ae();
  return { settings: a, credential: t, hash: await A(a, t) };
}
function R() {
  if (typeof chrome > "u" || !chrome.storage?.local) throw new Error("本地存储不可用");
  return chrome.storage.local;
}
async function Ce(a) {
  const t = (await R().get(j))[j];
  return !t || typeof t != "object" || typeof t.etag != "string" || !t.etag || typeof t.fileUrl != "string" || !t.fileUrl || !/^[a-f0-9]{64}$/.test(t.localHash || "") || t.configHash !== await oe(a) ? null : t;
}
async function ve(a, t, e, r) {
  if (!/^[a-f0-9]{64}$/.test(t) || !e || !r) throw new Error("同步基准无效");
  await R().set({ [j]: { configHash: await oe(a), localHash: t, etag: e, fileUrl: r } });
}
async function Le() {
  return (await R().get(N))[N] === !0;
}
async function Te(a) {
  await R().set({ [N]: a }), typeof chrome < "u" && chrome.storage?.session && await chrome.storage.session.remove(ke);
}
function De(a, t, e, r) {
  for (const n of Q)
    if (n.some((o) => a[o] !== void 0 && a[o] !== null && a[o] !== "") && m(n.map((o) => a[o] ?? null)) !== m(n.map((o) => t[o] ?? null)))
      return !0;
  return !!(e && m(e) !== m(r || null));
}
function se(a, t) {
  if (t == null || t === "") return !1;
  if (a == null || a === "") return !0;
  if (Array.isArray(t)) {
    if (!Array.isArray(a)) return !0;
    const e = new Set(a.map((r) => m(r)));
    return t.some((r) => !e.has(m(r)));
  }
  if (typeof t == "object") {
    if (!a || typeof a != "object" || Array.isArray(a)) return !0;
    const e = a, r = t;
    return Object.keys(r).some((n) => se(e[n], r[n]));
  }
  return !1;
}
function Re(a, t, e) {
  const r = t !== a.localHash, n = e !== a.etag;
  return r ? n ? "conflict" : "upload" : n ? "download" : "unchanged";
}
function xe(a) {
  return `检测到云端备份中有本机缺少或已被修改的背包内容。${a ? `
（云端：提示词 ${a.cloudPrompts} 条、文章 ${a.cloudArticles} 篇；本机：提示词 ${a.localPrompts} 条、文章 ${a.localArticles} 篇）` : ""}

• 若你是刚重装/换机想找回云端数据，请点「取消」，再通过「用云端覆盖本地」或导出备份。
• 若你确认本机当前内容才是最新（含在本机编辑或删除的条目），点击「确定」将以本机状态上传覆盖云端。`;
}
function ie(a, t) {
  for (const e of Q)
    if (e.some((r) => a[r] !== void 0 && a[r] !== null && a[r] !== ""))
      for (const r of e)
        a[r] !== void 0 ? t[r] = a[r] : delete t[r];
  return t;
}
function G(a, t) {
  return ie(a, fe(a, t));
}
async function q(a, t, e, r) {
  if (!e || !r) return !1;
  try {
    const n = await F(), o = await A(t.settings || {}, t.multicaCredential);
    return n.hash !== o ? !1 : (await ve(a, n.hash, e, r), !0);
  } catch {
    return !1;
  }
}
class p {
  constructor() {
  }
  static getInstance() {
    return p.instance || (p.instance = new p()), p.instance;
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
    const r = (t.filename || "logicweaver-settings.json").trim().replace(/^\//, "");
    if (e.includes("dav.jianguoyun.com"))
      try {
        const o = new URL(e), s = decodeURIComponent(o.pathname.replace(/\/+$/, ""));
        if (s === "/dav" || s === "") {
          const i = o.origin;
          return [
            {
              dirUrl: `${i}/dav/%E6%88%91%E7%9A%84%E5%9D%9A%E6%9E%9C%E4%BA%91/`,
              fileUrl: `${i}/dav/%E6%88%91%E7%9A%84%E5%9D%9A%E6%9E%9C%E4%BA%91/${r}`
            },
            {
              dirUrl: `${i}/dav/LogicWeaver/`,
              fileUrl: `${i}/dav/LogicWeaver/${r}`
            }
          ];
        }
      } catch {
      }
    return [
      {
        dirUrl: e,
        fileUrl: e + r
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
      const r = await v(t, {
        method: "MKCOL",
        headers: { Authorization: e },
        signal: AbortSignal.timeout(6e3)
      });
      return r.status === 201 || r.status === 405 || r.ok;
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
      const o = await v(n, {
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
      } : o.status === 404 ? { ok: !1, message: "目录不存在 (404)，请在坚果云网页版创建对应文件夹" } : (await v(n, {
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
  async upload(t, e, r = {}) {
    if (!t.url || !t.username || !t.password) return { ok: !1, error: "请先填写 WebDAV 连接设置" };
    let n = !1;
    try {
      const o = r.passphrase || await C.get();
      if (!o) return { ok: !1, errorKind: "policy", error: "请先在设置 → 同步中设置备份加密口令" };
      const s = r.preflight || await this.download(t, { passphrase: o });
      if (!s.ok && !s.notFound) return { ok: !1, error: s.error || "无法确认云端备份，未上传" };
      if (s.ok && !s.encrypted && !r.migrateLegacy) return { ok: !1, errorKind: "policy", error: "云端是旧版明文备份；请先使用「迁移旧备份并加密」，未覆盖原文件" };
      if (s.ok && B(s.data, U, { allowCredentials: s.encrypted === !0 }), s.ok && !s.etag) return { ok: !1, errorKind: "policy", error: "服务器未提供 ETag，无法安全防止并发覆盖；未上传" };
      let i;
      if (e && typeof e == "object" && e.settings && typeof e.settings == "object") {
        const { sanitized: k } = H(e.settings);
        i = { ...e, settings: k };
      } else i = await Y(H(e).sanitized);
      const h = await ge(i, o), c = JSON.stringify(h), u = s.fileUrl ? this.getCandidateUrls(t).find((k) => k.fileUrl === s.fileUrl) : this.getCandidateUrls(t)[0];
      if (!u) return { ok: !1, error: "无法确定云端备份位置，未上传" };
      const l = this.getAuthHeader(t);
      if (await this.ensureDirectory(u.dirUrl, l), await C.get() !== o) return { ok: !1, error: "备份口令已在其他页面变更；未上传，请重新操作" };
      r.beforePut && await r.beforePut(), n = !0;
      const f = await v(u.fileUrl, { method: "PUT", headers: { Authorization: l, "Content-Type": "application/json; charset=utf-8", ...s.ok ? { "If-Match": s.etag } : { "If-None-Match": "*" } }, body: c, signal: AbortSignal.timeout(2e4) });
      return [200, 201, 204].includes(f.status) ? { ok: !0, byteLength: new TextEncoder().encode(c).length, etag: f.headers.get("etag") || void 0, fileUrl: u.fileUrl } : f.status === 412 || f.status === 409 ? { ok: !1, error: "云端备份已变化，请重新读取后再试；未覆盖" } : { ok: !1, error: `WebDAV 上传失败（HTTP ${f.status}），请检查权限和目录` };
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
    const r = this.getAuthHeader(t), n = this.getCandidateUrls(t);
    let o = "";
    for (const s of n)
      try {
        const i = await v(s.fileUrl, {
          method: "GET",
          headers: {
            Authorization: r,
            Accept: "application/json, text/plain, */*"
          },
          signal: AbortSignal.timeout(15e3)
        });
        if (i.status === 200) {
          const h = await i.text();
          if (h.length > 30 * 1024 * 1024) return { ok: !1, error: "云端备份过大，未读取或修改本地数据" };
          let c;
          try {
            c = JSON.parse(h), typeof c == "string" && (c = JSON.parse(c));
          } catch {
            return { ok: !1, error: "云端备份格式无效，未修改本地数据" };
          }
          const u = we(c);
          if (u)
            try {
              const l = e.passphrase || await C.get();
              if (!l) return { ok: !1, error: "云端备份已加密；请先在设置 → 同步中输入备份口令" };
              c = await me(c, l);
            } catch (l) {
              return { ok: !1, error: l instanceof Error ? l.message : "无法解密云端备份，未修改数据" };
            }
          return O(c) ? { ok: !0, data: c, encrypted: u, fileUrl: s.fileUrl, etag: i.headers.get("etag") } : { ok: !1, error: "云端备份格式无效，未修改本地数据" };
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
   * 一键将本机全部配置与常用网站清洗打包并推送到 WebDAV
   * 支持 mergeRemote: true 先拉取云端无损并集合并，再上传推送（双向安全合并上传）
   */
  async pushCurrentConfig(t, e = {}) {
    try {
      const r = await C.get();
      if (!r) return { ok: !1, errorKind: "policy", error: "请先在设置 → 同步中设置备份加密口令" };
      const n = await this.download(t, { passphrase: r });
      if (!n.ok && !n.notFound) return { ok: !1, error: n.error || "无法读取云端备份，未上传" };
      if (e.expectedRemoteEtag && (!n.ok || n.etag !== e.expectedRemoteEtag || n.fileUrl !== e.expectedRemoteUrl)) return { ok: !1, error: "云端备份已变化，请确认后再同步；未上传" };
      if (n.ok) {
        const d = B(n.data, U, { allowCredentials: n.encrypted === !0 });
        if (e.migrateLegacy && !n.encrypted) {
          const w = O(n.data.settings) ? n.data.settings : n.data, E = /* @__PURE__ */ new Set(["formatVersion", "clientDevice", "deviceId", "deviceName", "exportedAt", "backupKind", "credentialsIncluded", "changeSummary"]);
          if (Object.keys(w).some((S) => !E.has(S) && (!U.includes(S) || w[S] != null && !Object.hasOwn(d.sanitized, S)))) return { ok: !1, errorKind: "policy", error: "旧备份含未知或无法完整迁移的数据；请保留原文件并使用新文件名备份，未覆盖" };
        }
        if (!n.encrypted && !e.migrateLegacy) return { ok: !1, errorKind: "policy", error: "云端是旧版明文备份；请先使用「迁移旧备份并加密」，未覆盖原文件" };
        if (!n.etag) return { ok: !1, errorKind: "policy", error: "服务器未提供 ETag，无法安全防止并发覆盖；未上传" };
      } else if (e.migrateLegacy) return { ok: !1, error: "没有找到旧版明文备份，未上传" };
      if (e.migrateLegacy && n.encrypted) return { ok: !1, error: "云端备份已经加密，无需迁移；未上传" };
      let o = await L();
      if (n.ok && n.encrypted && !e.allowBackpackOverwrite) {
        const d = O(n.data.settings) ? n.data.settings : n.data;
        if (ue.some((w) => Array.isArray(d[w]) && se(o[w], d[w]))) {
          const w = (E, x) => Array.isArray(E[x]) ? E[x].length : 0;
          return {
            ok: !1,
            errorKind: "policy",
            missingCloudBackpack: !0,
            backpackDiff: {
              localPrompts: w(o, "logicweaver_prompt_backpack_v1"),
              cloudPrompts: w(d, "logicweaver_prompt_backpack_v1"),
              localArticles: w(o, "logicweaver_saved_articles_v1"),
              cloudArticles: w(d, "logicweaver_saved_articles_v1")
            },
            error: "本机缺少云端已有的背包内容；未上传，以免覆盖提示词或文章。请先分别导出备份并核对。"
          };
        }
      }
      (e.mergeRemote || e.migrateLegacy) && n.ok && (o = G(o, n.data.settings || n.data));
      const s = await ae();
      if (e.expectedLocalHash && await A(await L(), s) !== e.expectedLocalHash) return { ok: !1, error: "本地配置已变化，请确认后再同步；未上传" };
      const i = n.encrypted ? n.data?.multicaCredential : void 0;
      if (i !== void 0 && !y(i)) return { ok: !1, error: "云端 Multica 凭证格式无效，未上传" };
      if (s && y(i) && (s.token !== i.token || s.workspaceId !== i.workspaceId)) return { ok: !1, error: "本机与云端 Multica 连接不同；为避免覆盖其他账号，已取消上传。可使用独立的备份文件名" };
      const h = await Y(o), c = { ...h, credentialsIncluded: !0, ...s || i ? { multicaCredential: s || i } : {} }, u = e.expectedLocalHash || e.beforeAutoWrite ? async () => {
        if (e.beforeAutoWrite && await e.beforeAutoWrite(), e.expectedLocalHash && (await F()).hash !== e.expectedLocalHash) throw new Error("本地配置已变化，请确认后再同步；未上传");
      } : void 0, l = await this.upload(t, c, { preflight: n, migrateLegacy: e.migrateLegacy, passphrase: r, beforePut: u });
      if (!l.ok) return { ok: !1, error: l.error || "加密上传失败", errorKind: l.errorKind };
      let f = l.etag;
      if (!f) {
        const d = await this.download(t, { passphrase: r });
        d.ok && d.encrypted && d.etag && d.fileUrl === l.fileUrl && await A(d.data.settings || {}, d.data.multicaCredential) === await A(c.settings, c.multicaCredential) && (f = d.etag);
      }
      const k = await q(t, c, f, l.fileUrl);
      return { ok: !0, count: Object.keys(h.settings).length, byteLength: l.byteLength, etag: f, baselineRecorded: k };
    } catch (r) {
      return { ok: !1, errorKind: r instanceof K ? "policy" : "operation", error: r instanceof Error ? r.message : "加密备份失败；未确认上传" };
    }
  }
  /**
   * 一键从 WebDAV 拉取配置并对齐恢复到本地
   */
  async pullCurrentConfig(t, e = {}) {
    try {
      const r = await this.download(t);
      if (!r.ok || !r.data)
        return { ok: !1, error: r.error || "未在服务器找到对应备份文件" };
      if (!r.encrypted) return { ok: !1, errorKind: "policy", error: "云端为旧版明文备份；请先通过「迁移旧备份并加密」确认迁移，未恢复数据" };
      if (e.expectedRemoteEtag && (r.etag !== e.expectedRemoteEtag || r.fileUrl !== e.expectedRemoteUrl)) return { ok: !1, error: "云端备份已变化，请确认后再同步；未恢复数据" };
      let n = r.data;
      const o = B(n, U, { allowCredentials: !0 }), s = r.encrypted ? n.multicaCredential : void 0;
      if (s !== void 0 && !y(s)) return { ok: !1, error: "备份中的 Multica 连接格式无效，未恢复任何数据" };
      const i = await L(), h = e.merge ? G(i, o.sanitized) : ie(i, { ...o.sanitized });
      n = { ...n, settings: h };
      const c = e.expectedLocalHash || e.beforeAutoWrite ? async () => {
        if (e.beforeAutoWrite && await e.beforeAutoWrite(), e.expectedLocalHash && (await F()).hash !== e.expectedLocalHash) throw new Error("本地配置已变化，请确认后再同步；未恢复数据");
      } : void 0, u = await de(n, { allowCredentials: !0, beforeCommit: c });
      let l;
      if (s !== void 0)
        try {
          l = await ye(s);
        } catch {
          return { ok: !1, error: "普通配置已恢复，但历史连接凭据保存失败" };
        }
      const f = await q(t, r.data, r.etag, r.fileUrl);
      return { ok: !0, ...u, credentialResult: l, etag: r.etag || void 0, baselineRecorded: f };
    } catch (r) {
      const n = r?.message || "恢复失败";
      return {
        ok: !1,
        errorKind: r instanceof K || r?.name === "SyncBackupError" ? "policy" : "operation",
        error: r instanceof K || r?.name === "SyncBackupError" ? r.message : `恢复过程发生异常: ${n}`
      };
    }
  }
}
const Be = p.getInstance();
export {
  ke as A,
  Le as a,
  Be as b,
  oe as c,
  F as d,
  ve as e,
  Re as f,
  De as g,
  se as h,
  Te as i,
  Se as j,
  xe as k,
  Ee as l,
  Ce as r,
  A as s,
  Ue as t,
  C as w
};
