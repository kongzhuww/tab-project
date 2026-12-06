import { e as R, S as L } from "./sync.service-C95RddFG.js";
import { b as d, n as N } from "./resilient-async-component-lAGVU5F8.js";
import { A as x } from "./api-client-BN2purJU.js";
class O extends Error {
  constructor(t = "设置保存结果未确认，请重读核对；未自动重试") {
    super(t), this.name = "SettingsSaveUnconfirmedError";
  }
}
function w(e, t) {
  if (Object.is(e, t)) return !0;
  if (e === null || t === null || typeof e != "object" || typeof t != "object") return !1;
  if (Array.isArray(e) || Array.isArray(t))
    return Array.isArray(e) && Array.isArray(t) && e.length === t.length && e.every((r, l) => w(r, t[l]));
  const o = e, a = t, n = Object.keys(o);
  return n.length === Object.keys(a).length && n.every((r) => Object.prototype.hasOwnProperty.call(a, r) && w(o[r], a[r]));
}
function E(e) {
  return e === void 0 ? e : JSON.parse(JSON.stringify(e));
}
const S = (e, t) => Object.prototype.hasOwnProperty.call(e, t), P = () => {
  throw new Error("其他页面已修改同一条配置，未覆盖；本页草稿保留。可重读设置后重新编辑。");
};
function b(e) {
  if (e === void 0) return {};
  if (!e || typeof e != "object" || Array.isArray(e))
    throw new Error("快捷键配置格式异常，未覆盖已有数据");
  return e;
}
function I(e, t, o) {
  return S(e, o) === S(t, o) && (!S(e, o) || w(e[o], t[o]));
}
function C(e, t, o) {
  const a = b(e), n = b(t), r = b(o), l = Object.assign(/* @__PURE__ */ Object.create(null), r);
  for (const c of /* @__PURE__ */ new Set([...Object.keys(a), ...Object.keys(n)]))
    if (!I(a, n, c)) {
      if (S(n, c) && typeof n[c] != "string")
        throw new Error("待保存的快捷键格式异常，未提交修改");
      !I(r, a, c) && !I(r, n, c) && P(), S(n, c) ? l[c] = n[c] : delete l[c];
    }
  return l;
}
function _(e) {
  if (!e || typeof e != "object" || Array.isArray(e)) return;
  const t = e.id;
  if (typeof t == "string" && t.length) return t;
  if (typeof t == "number" && Number.isFinite(t)) return String(t);
}
function T(e) {
  if (e === void 0) return [];
  if (!Array.isArray(e)) throw new Error("书签过滤配置格式异常，未覆盖已有数据");
  return e;
}
function k(e) {
  const t = /* @__PURE__ */ new Map();
  for (const o of e) {
    const a = _(o);
    if (a !== void 0) {
      if (t.has(a)) throw new Error("书签过滤中存在重复 ID，未静默去重或覆盖；请先核对已有配置");
      t.set(a, o);
    }
  }
  return t;
}
function j(e, t, o) {
  return e.has(o) === t.has(o) && (!e.has(o) || w(e.get(o), t.get(o)));
}
function D(e, t, o) {
  const a = T(e), n = T(t), r = T(o), l = (i) => i.filter((f) => _(f) === void 0);
  if (!w(l(a), l(n)))
    throw new Error("本页不支持修改旧格式过滤规则，未覆盖已有数据");
  const c = k(a), u = k(n), m = k(r), h = [...r];
  for (const i of /* @__PURE__ */ new Set([...c.keys(), ...u.keys()])) {
    if (j(c, u, i)) continue;
    !j(m, c, i) && !j(m, u, i) && P();
    const f = h.findIndex((p) => _(p) === i);
    u.has(i) ? f !== -1 ? h[f] = u.get(i) : h.push(u.get(i)) : f !== -1 && h.splice(f, 1);
  }
  return h;
}
const v = [
  "homeSkin",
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
  "bottomOrder",
  "windowFocusColor"
], g = "customShortcuts", B = "customNewtabAvatar", A = "searchIgnoredBookmarkFolders";
class y {
  constructor() {
  }
  static getInstance() {
    return y.instance || (y.instance = new y()), y.instance;
  }
  /** Global settings are explicitly scoped; community sources can contain Tokens. */
  async loadGlobalSettings() {
    if (typeof chrome > "u" || !chrome.storage?.local) throw new Error("设置存储不可用，未读取配置");
    const t = await chrome.storage.local.get([
      ...v,
      g,
      B,
      A
    ]);
    return typeof localStorage < "u" && (t.showStartupAnimation !== void 0 && (localStorage.setItem("showStartupAnimation", t.showStartupAnimation ? "1" : "0"), localStorage.setItem("logicweaverEndfieldLoader", t.showStartupAnimation ? "1" : "0")), t.startupAnimationStyle && (localStorage.setItem("startupAnimationStyle", String(t.startupAnimationStyle)), localStorage.setItem("logicweaverStartupStyle", String(t.startupAnimationStyle))), t[d] && localStorage.setItem(d, N(t[d]))), t;
  }
  /** Save only edited keys, rejecting stale drafts under a lock shared by new settings views. */
  async saveSettings(t, o) {
    if (typeof chrome > "u" || !chrome.storage?.local) throw new Error("设置存储不可用，未保存");
    const a = /* @__PURE__ */ new Set([
      ...v,
      g,
      B,
      A
    ]), n = Object.keys(t);
    if (n.some((i) => !a.has(i) || !Object.prototype.hasOwnProperty.call(o, i)))
      throw new Error("保存范围或草稿基线无效，未提交设置");
    if (!n.length) return {};
    if (typeof navigator > "u" || !navigator.locks?.request)
      throw new Error("当前环境不支持跨标签保存保护，未提交设置");
    const r = E(t), l = E(o), c = new AbortController(), u = Date.now() + 1e4, m = setTimeout(() => c.abort(), 1e4);
    let h = !1;
    try {
      return await navigator.locks.request("logicweaver:global-settings", { signal: c.signal }, async () => {
        const i = await chrome.storage.local.get(n);
        if (c.signal.aborted || Date.now() >= u)
          throw new Error("等待设置保存超时，未提交本次修改");
        const f = {};
        for (const s of n)
          if (s === g)
            f[s] = C(l[s], r[s], i[s]);
          else if (s === A)
            f[s] = D(l[s], r[s], i[s]);
          else {
            if (!w(i[s], l[s]) && !w(i[s], r[s]))
              throw new Error("其他页面已修改同一项设置，未覆盖；本页草稿保留。可重读设置后重新编辑。");
            f[s] = r[s];
          }
        const p = {};
        for (const s of n)
          w(i[s], f[s]) || (p[s] = f[s]);
        if (Object.keys(p).length) {
          clearTimeout(m), h = !0, await chrome.storage.local.set(p);
          const s = await chrome.storage.local.get(n);
          if (n.some((F) => !w(s[F], f[F])))
            throw new Error("设置保存结果未确认，请重读核对；未自动重试");
        }
        try {
          Object.prototype.hasOwnProperty.call(r, "showStartupAnimation") && (localStorage.setItem("showStartupAnimation", r.showStartupAnimation ? "1" : "0"), localStorage.setItem("logicweaverEndfieldLoader", r.showStartupAnimation ? "1" : "0")), Object.prototype.hasOwnProperty.call(r, "startupAnimationStyle") && localStorage.setItem("startupAnimationStyle", r.startupAnimationStyle || "endfield"), Object.prototype.hasOwnProperty.call(r, d) && localStorage.setItem(d, N(r[d]));
        } catch {
          throw new O("设置已保存，但开屏缓存未确认；请重读核对，未自动重试");
        }
        try {
          window.parent?.postMessage?.({ type: "newtab-options-saved" }, "*");
        } catch {
        }
        return E(f);
      });
    } catch (i) {
      throw i instanceof O ? i : h ? new O() : c.signal.aborted ? new Error("等待设置保存超时，未提交本次修改") : i;
    } finally {
      clearTimeout(m);
    }
  }
  /**
   * 收集书签树中的全部文件夹路径
   */
  collectBookmarkFolders(t, o = "", a = []) {
    if (!t) return a;
    const n = !t.parentId || t.id === "0";
    let r = t.title || "";
    r || (t.id === "1" ? r = "书签栏" : t.id === "2" ? r = "其他书签" : (t.id === "mobile" || t.id === "3") && (r = "移动设备书签"));
    const l = n ? o : o ? `${o} / ${r}` : r;
    !t.url && !n && a.push({
      id: String(t.id),
      title: r || "未命名文件夹",
      path: l || r || "书签文件夹"
    });
    for (const c of t.children || [])
      c.url || this.collectBookmarkFolders(c, l, a);
    return a;
  }
  /** Shared, lossless backup selection; transport limits are checked by the uploader. */
  extractSyncPayload(t) {
    return R(t);
  }
}
const G = y.getInstance(), Y = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  AVAILABLE_SHORTCUT_TOOLS: x,
  CUSTOM_AVATAR_STORAGE_KEY: B,
  GLOBAL_SETTINGS_KEYS: v,
  OptionsService: y,
  SEARCH_IGNORED_BOOKMARK_FOLDERS_STORAGE_KEY: A,
  SHORTCUT_STORAGE_KEY: g,
  SYNC_WHITELIST_KEYS: L,
  optionsService: G
}, Symbol.toStringTag, { value: "Module" }));
export {
  v as G,
  g as S,
  A as a,
  O as b,
  E as c,
  Y as d,
  _ as i,
  G as o,
  w as s
};
