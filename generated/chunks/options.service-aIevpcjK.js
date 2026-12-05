import { e as P, S as R } from "./sync.service-C-vVoTou.js";
import { A as C } from "./api-client-CwOtWpkb.js";
class A extends Error {
  constructor(t = "设置保存结果未确认，请重读核对；未自动重试") {
    super(t), this.name = "SettingsSaveUnconfirmedError";
  }
}
function u(e, t) {
  if (Object.is(e, t)) return !0;
  if (e === null || t === null || typeof e != "object" || typeof t != "object") return !1;
  if (Array.isArray(e) || Array.isArray(t))
    return Array.isArray(e) && Array.isArray(t) && e.length === t.length && e.every((o, l) => u(o, t[l]));
  const r = e, n = t, s = Object.keys(r);
  return s.length === Object.keys(n).length && s.every((o) => Object.prototype.hasOwnProperty.call(n, o) && u(r[o], n[o]));
}
function b(e) {
  return e === void 0 ? e : JSON.parse(JSON.stringify(e));
}
const p = (e, t) => Object.prototype.hasOwnProperty.call(e, t), N = () => {
  throw new Error("其他页面已修改同一条配置，未覆盖；本页草稿保留。可重读设置后重新编辑。");
};
function O(e) {
  if (e === void 0) return {};
  if (!e || typeof e != "object" || Array.isArray(e))
    throw new Error("快捷键配置格式异常，未覆盖已有数据");
  return e;
}
function E(e, t, r) {
  return p(e, r) === p(t, r) && (!p(e, r) || u(e[r], t[r]));
}
function L(e, t, r) {
  const n = O(e), s = O(t), o = O(r), l = Object.assign(/* @__PURE__ */ Object.create(null), o);
  for (const c of /* @__PURE__ */ new Set([...Object.keys(n), ...Object.keys(s)]))
    if (!E(n, s, c)) {
      if (p(s, c) && typeof s[c] != "string")
        throw new Error("待保存的快捷键格式异常，未提交修改");
      !E(o, n, c) && !E(o, s, c) && N(), p(s, c) ? l[c] = s[c] : delete l[c];
    }
  return l;
}
function j(e) {
  if (!e || typeof e != "object" || Array.isArray(e)) return;
  const t = e.id;
  if (typeof t == "string" && t.length) return t;
  if (typeof t == "number" && Number.isFinite(t)) return String(t);
}
function k(e) {
  if (e === void 0) return [];
  if (!Array.isArray(e)) throw new Error("书签过滤配置格式异常，未覆盖已有数据");
  return e;
}
function T(e) {
  const t = /* @__PURE__ */ new Map();
  for (const r of e) {
    const n = j(r);
    if (n !== void 0) {
      if (t.has(n)) throw new Error("书签过滤中存在重复 ID，未静默去重或覆盖；请先核对已有配置");
      t.set(n, r);
    }
  }
  return t;
}
function I(e, t, r) {
  return e.has(r) === t.has(r) && (!e.has(r) || u(e.get(r), t.get(r)));
}
function F(e, t, r) {
  const n = k(e), s = k(t), o = k(r), l = (a) => a.filter((f) => j(f) === void 0);
  if (!u(l(n), l(s)))
    throw new Error("本页不支持修改旧格式过滤规则，未覆盖已有数据");
  const c = T(n), h = T(s), m = T(o), w = [...o];
  for (const a of /* @__PURE__ */ new Set([...c.keys(), ...h.keys()])) {
    if (I(c, h, a)) continue;
    !I(m, c, a) && !I(m, h, a) && N();
    const f = w.findIndex((y) => j(y) === a);
    h.has(a) ? f !== -1 ? w[f] = h.get(a) : w.push(h.get(a)) : f !== -1 && w.splice(f, 1);
  }
  return w;
}
function G(e) {
  if (!e.ok) return { ok: !1, error: e.error };
  const t = { ok: !1, error: "Git 更新状态格式未确认；未应用更新" };
  if (typeof e.hasUpdate != "boolean") return t;
  for (const r of ["localCommit", "commitDesc", "latestCommitTitle", "log", "warning"])
    if (e[r] !== void 0 && typeof e[r] != "string") return t;
  for (const r of ["behindCount", "aheadCount", "commitsBehind"]) {
    const n = e[r];
    if (n !== void 0 && (typeof n != "number" || !Number.isSafeInteger(n) || n < 0)) return t;
  }
  return { ...e, hasUpdate: e.hasUpdate };
}
const v = [
  "experimentalHome",
  "displaySize",
  "city",
  "showWeather",
  "showSites",
  "showHomeNews",
  "showHomePlayer",
  "showQuickSearchWallpaper",
  "sitesTransparency",
  "weatherTransparency",
  "newsTransparency",
  "playerTransparency",
  "showBili",
  "showTodo",
  "showLeftNavigation",
  "showNavBall",
  "showBookmarkPanel",
  "showBookmarkFoldersTop",
  "showStartupAnimation",
  "startupAnimationStyle",
  "singleNewTab",
  "enableQuickSearch",
  "autoOpenSideDrawerOnAiNav",
  "showHomeMusicVisualizer",
  "dockPosition",
  "bottomOrder"
], g = "customShortcuts", _ = "customNewtabAvatar", S = "searchIgnoredBookmarkFolders";
class d {
  constructor() {
  }
  static getInstance() {
    return d.instance || (d.instance = new d()), d.instance;
  }
  /** Global settings are explicitly scoped; community sources can contain Tokens. */
  async loadGlobalSettings() {
    if (typeof chrome > "u" || !chrome.storage?.local) throw new Error("设置存储不可用，未读取配置");
    const t = await chrome.storage.local.get([
      ...v,
      g,
      _,
      S
    ]);
    return typeof localStorage < "u" && (t.showStartupAnimation !== void 0 && (localStorage.setItem("showStartupAnimation", t.showStartupAnimation ? "1" : "0"), localStorage.setItem("logicweaverEndfieldLoader", t.showStartupAnimation ? "1" : "0")), t.startupAnimationStyle && (localStorage.setItem("startupAnimationStyle", String(t.startupAnimationStyle)), localStorage.setItem("logicweaverStartupStyle", String(t.startupAnimationStyle)))), t;
  }
  /** Save only edited keys, rejecting stale drafts under a lock shared by new settings views. */
  async saveSettings(t, r) {
    if (typeof chrome > "u" || !chrome.storage?.local) throw new Error("设置存储不可用，未保存");
    const n = /* @__PURE__ */ new Set([
      ...v,
      g,
      _,
      S
    ]), s = Object.keys(t);
    if (s.some((a) => !n.has(a) || !Object.prototype.hasOwnProperty.call(r, a)))
      throw new Error("保存范围或草稿基线无效，未提交设置");
    if (!s.length) return {};
    if (typeof navigator > "u" || !navigator.locks?.request)
      throw new Error("当前环境不支持跨标签保存保护，未提交设置");
    const o = b(t), l = b(r), c = new AbortController(), h = Date.now() + 1e4, m = setTimeout(() => c.abort(), 1e4);
    let w = !1;
    try {
      return await navigator.locks.request("logicweaver:global-settings", { signal: c.signal }, async () => {
        const a = await chrome.storage.local.get(s);
        if (c.signal.aborted || Date.now() >= h)
          throw new Error("等待设置保存超时，未提交本次修改");
        const f = {};
        for (const i of s)
          if (i === g)
            f[i] = L(l[i], o[i], a[i]);
          else if (i === S)
            f[i] = F(l[i], o[i], a[i]);
          else {
            if (!u(a[i], l[i]) && !u(a[i], o[i]))
              throw new Error("其他页面已修改同一项设置，未覆盖；本页草稿保留。可重读设置后重新编辑。");
            f[i] = o[i];
          }
        const y = {};
        for (const i of s)
          u(a[i], f[i]) || (y[i] = f[i]);
        if (Object.keys(y).length) {
          clearTimeout(m), w = !0, await chrome.storage.local.set(y);
          const i = await chrome.storage.local.get(s);
          if (s.some((B) => !u(i[B], f[B])))
            throw new Error("设置保存结果未确认，请重读核对；未自动重试");
        }
        try {
          Object.prototype.hasOwnProperty.call(o, "showStartupAnimation") && (localStorage.setItem("showStartupAnimation", o.showStartupAnimation ? "1" : "0"), localStorage.setItem("logicweaverEndfieldLoader", o.showStartupAnimation ? "1" : "0")), Object.prototype.hasOwnProperty.call(o, "startupAnimationStyle") && localStorage.setItem("startupAnimationStyle", o.startupAnimationStyle || "endfield");
        } catch {
          throw new A("设置已保存，但开屏缓存未确认；请重读核对，未自动重试");
        }
        try {
          window.parent?.postMessage?.({ type: "newtab-options-saved" }, "*");
        } catch {
        }
        return b(f);
      });
    } catch (a) {
      throw a instanceof A ? a : w ? new A() : c.signal.aborted ? new Error("等待设置保存超时，未提交本次修改") : a;
    } finally {
      clearTimeout(m);
    }
  }
  /**
   * 收集书签树中的全部文件夹路径
   */
  collectBookmarkFolders(t, r = "", n = []) {
    if (!t) return n;
    const s = !t.parentId || t.id === "0";
    let o = t.title || "";
    o || (t.id === "1" ? o = "书签栏" : t.id === "2" ? o = "其他书签" : (t.id === "mobile" || t.id === "3") && (o = "移动设备书签"));
    const l = s ? r : r ? `${r} / ${o}` : o;
    !t.url && !s && n.push({
      id: String(t.id),
      title: o || "未命名文件夹",
      path: l || o || "书签文件夹"
    });
    for (const c of t.children || [])
      c.url || this.collectBookmarkFolders(c, l, n);
    return n;
  }
  /**
   * 早期旧版伴侣进程接口存根（Git 检查旧通道已停用，不再发起原生连接）。
   * 现行本机 AI CLI Native Host 请使用 `src/services/native-bridge.service.ts`。
   */
  async callNativeHost(t) {
    if (t.command !== "git-check-update" && t.command !== "git-apply-update")
      return { ok: !1, error: "设置服务不允许此原生命令；未发送请求" };
    const r = { ok: !1, error: "旧版伴侣进程更新通道已停用；扩展已升级为纯前端模式" };
    return t.command === "git-check-update" ? G(r) : r;
  }
  /** Shared, lossless backup selection; transport limits are checked by the uploader. */
  extractSyncPayload(t) {
    return P(t);
  }
}
const x = d.getInstance(), U = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  AVAILABLE_SHORTCUT_TOOLS: C,
  CUSTOM_AVATAR_STORAGE_KEY: _,
  GLOBAL_SETTINGS_KEYS: v,
  OptionsService: d,
  SEARCH_IGNORED_BOOKMARK_FOLDERS_STORAGE_KEY: S,
  SHORTCUT_STORAGE_KEY: g,
  SYNC_WHITELIST_KEYS: R,
  optionsService: x
}, Symbol.toStringTag, { value: "Module" }));
export {
  v as G,
  g as S,
  S as a,
  A as b,
  b as c,
  U as d,
  j as i,
  x as o,
  u as s
};
