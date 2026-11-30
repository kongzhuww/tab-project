import { q as A, u as H } from "./store-C5iDRCtF.js";
class E extends Error {
  constructor() {
    super("保存结果未确认，未自动重试。请复制草稿后刷新页面核对，再决定是否修改。");
  }
}
let _ = !1;
async function G(p) {
  return new Promise((t, e) => {
    chrome.storage.local.get(p, (s) => {
      chrome.runtime.lastError ? e(new Error("无法读取网站数据，本次未提交；请稍后再试。")) : t(s);
    });
  });
}
async function T(p, t) {
  if (_) throw new E();
  if (typeof chrome > "u" || !chrome.storage?.local)
    throw new Error("浏览器存储不可用，未保存；请在扩展页面操作。");
  if (typeof navigator > "u" || !navigator.locks?.request)
    throw new Error("当前环境不支持标题保存保护，未提交修改。");
  const e = new AbortController(), s = setTimeout(() => e.abort(), 1e4);
  let i = !1;
  try {
    return await navigator.locks.request("logicweaver:launcher-titles", { signal: e.signal }, async () => {
      if (_) throw new E();
      const r = await G(p);
      if (e.signal.aborted) throw new Error("等待保存超时，本次未提交。");
      const a = t(r), c = Object.fromEntries(p.filter((n) => !A(r[n], a[n])).map((n) => [n, a[n]]));
      if (Object.keys(c).length) {
        clearTimeout(s), i = !0, await new Promise((o, h) => {
          chrome.storage.local.set(c, () => {
            chrome.runtime.lastError ? h(new E()) : o();
          });
        });
        const n = await G(p);
        if (p.some((o) => !A(n[o], a[o])))
          throw new E();
      }
      try {
        for (const n of p) a[n] !== void 0 && localStorage.setItem(`logicweaver:${n}`, JSON.stringify(a[n]));
      } catch {
      }
      return a;
    });
  } catch (r) {
    throw i || r instanceof E ? (_ = !0, new E()) : e.signal.aborted ? new Error("等待保存超时，本次未提交。") : r;
  } finally {
    clearTimeout(s);
  }
}
function x(p) {
  if (!Array.isArray(p) || p.some((t) => !t || typeof t != "object" || Array.isArray(t)))
    throw new Error("网站数据格式异常，未覆盖已有数据。");
  return p;
}
function F(p) {
  if (p === void 0) return {};
  if (!p || typeof p != "object" || Array.isArray(p))
    throw new Error("文件夹数据格式异常，未覆盖已有数据。");
  return p;
}
function I(p) {
  const t = p.trim().replace(/\s+/g, " ");
  if (!t) throw new Error("文件夹名称不能为空。");
  if (t.length > 20) throw new Error("文件夹名称最多20个字符，请缩短后再保存。");
  if (["__proto__", "constructor", "prototype"].includes(t)) throw new Error("这个名称不可用，请换一个名称。");
  return t;
}
const j = (p, t) => Object.prototype.hasOwnProperty.call(p, t);
function z(p, t) {
  if (!j(p, t)) return;
  const e = p[t]?.parent;
  if (!e || typeof e != "string" || !j(p, e)) return;
  const s = /* @__PURE__ */ new Set([t]);
  let i = e;
  for (; i; ) {
    if (s.has(i)) return;
    s.add(i), i = j(p, i) ? p[i]?.parent : void 0;
  }
  return e;
}
function R(p, t) {
  const e = /* @__PURE__ */ new Set([t]), s = /* @__PURE__ */ new Map();
  for (const r of Object.keys(p)) {
    const a = z(p, r);
    a && s.set(a, [...s.get(a) || [], r]);
  }
  const i = [t];
  for (let r = 0; r < i.length; r++) for (const a of s.get(i[r]) || [])
    e.has(a) || (e.add(a), i.push(a));
  return e;
}
const S = "quickLinks", L = "quickLinkGroupSizes", k = "launcherFolders", v = "launcherPages", C = "launcherPageLabels", P = "launcherActivePage", U = "launcherIconCache", V = 480, D = 18e5, $ = 120 * 1024, y = "常用网站", f = "常用网站";
class b {
  constructor() {
    this.state = {
      links: [],
      groupSizes: {},
      folders: {},
      pages: [y],
      pageLabels: {},
      activePage: y
    }, this.iconCache = {}, this.iconCachePending = /* @__PURE__ */ new Set(), this.iconCacheSaveTimer = null, this.listeners = [], this.isLoaded = !1, this.ready = this.initFromWindowOrStorage(), this.bindStorageChangeListener();
  }
  bindStorageChangeListener() {
    typeof chrome < "u" && chrome.storage?.onChanged && chrome.storage.onChanged.addListener((t, e) => {
      if (e !== "local") return;
      let s = !1;
      t[S] && Array.isArray(t[S].newValue) && (this.state.links = [...t[S].newValue], s = !0), t[L] && t[L].newValue && (this.state.groupSizes = { ...t[L].newValue }, s = !0), t[k] && t[k].newValue && (this.state.folders = { ...t[k].newValue }, s = !0), t[v] && Array.isArray(t[v].newValue) && t[v].newValue.length > 0 && (this.state.pages = [...t[v].newValue], s = !0), t[C] && t[C].newValue && (this.state.pageLabels = { ...t[C].newValue }, s = !0), t[P] && typeof t[P].newValue == "string" && (this.state.activePage = t[P].newValue, s = !0), s && this.notify();
    });
  }
  static getInstance() {
    return b.instance || (b.instance = new b()), b.instance;
  }
  /**
   * 规范化网址格式
   */
  normalizeUrl(t) {
    const e = String(t || "").trim();
    return e ? /^[a-zA-Z][a-zA-Z\d+\-.]*?:/i.test(e) ? e : e.startsWith("//") ? "https:" + e : "https://" + e : "";
  }
  hostOf(t) {
    try {
      return new URL(this.normalizeUrl(t)).hostname.replace(/^www\./, "");
    } catch {
      return t || "";
    }
  }
  getCacheKey(t) {
    try {
      return new URL(this.normalizeUrl(t)).origin.toLowerCase();
    } catch {
      return String(t || "").trim().toLowerCase();
    }
  }
  /**
   * 存储读写封装
   */
  async storageGet(t) {
    const e = {};
    return typeof chrome < "u" && chrome.storage && chrome.storage.local ? new Promise((s) => {
      chrome.storage.local.get(t, (i) => s(i || {}));
    }) : (typeof localStorage < "u" && t.forEach((s) => {
      const i = localStorage.getItem(`logicweaver:${s}`);
      if (i)
        try {
          e[s] = JSON.parse(i);
        } catch {
          e[s] = i;
        }
    }), e);
  }
  async storageSet(t) {
    typeof chrome < "u" && chrome.storage && chrome.storage.local && await new Promise((e) => {
      chrome.storage.local.set(t, () => e());
    }), typeof localStorage < "u" && Object.entries(t).forEach(([e, s]) => {
      try {
        localStorage.setItem(`logicweaver:${e}`, JSON.stringify(s));
      } catch {
      }
    });
  }
  /**
   * 初始化数据
   */
  async initFromWindowOrStorage() {
    const t = typeof window < "u" ? window : null;
    t && t.launcherState && (this.state.links = Array.isArray(t.launcherState.links) ? [...t.launcherState.links] : [], this.state.groupSizes = { ...t.launcherState.groupSizes || {} }, this.state.folders = { ...t.launcherState.folders || {} }, this.state.pages = Array.isArray(t.launcherState.pages) ? [...t.launcherState.pages] : [y], this.state.pageLabels = { ...t.launcherState.pageLabels || {} }, this.state.activePage = t.launcherState.activePage || y), t && t.launcherIconCache && (this.iconCache = { ...t.launcherIconCache });
    const e = [
      S,
      L,
      k,
      v,
      C,
      P,
      U
    ];
    try {
      const s = await this.storageGet(e);
      Array.isArray(s[S]) && (this.state.links = [...s[S]]), s[L] && (this.state.groupSizes = { ...s[L] }), s[k] && (this.state.folders = { ...s[k] }), Array.isArray(s[v]) && s[v].length > 0 && (this.state.pages = [...s[v]]), s[C] && (this.state.pageLabels = { ...s[C] }), s[P] && (this.state.activePage = s[P]), s[U] && (this.iconCache = { ...s[U] });
    } catch {
    }
    return this.isLoaded = !0, this.syncToWindow(), this.notify(), this.getState();
  }
  /**
   * 同步到全局 window，保证老旧模块与测试完全兼容
   */
  syncToWindow() {
    if (typeof window > "u") return;
    const t = window;
    t.launcherState || (t.launcherState = {}), t.launcherState.links = this.state.links, t.launcherState.groupSizes = this.state.groupSizes, t.launcherState.folders = this.state.folders, t.launcherState.pages = this.state.pages, t.launcherState.pageLabels = this.state.pageLabels, t.launcherState.activePage = this.state.activePage, t.launcherIconCache || (t.launcherIconCache = this.iconCache);
  }
  /**
   * 同步更新内部状态快照
   */
  updateState(t) {
    t.links && (this.state.links = [...t.links]), t.pages && (this.state.pages = [...t.pages]), t.pageLabels && (this.state.pageLabels = { ...t.pageLabels }), t.groupSizes && (this.state.groupSizes = { ...t.groupSizes }), t.folders && (this.state.folders = { ...t.folders }), t.activePage && (this.state.activePage = t.activePage), this.syncToWindow();
  }
  getState() {
    return {
      links: [...this.state.links],
      groupSizes: { ...this.state.groupSizes },
      folders: { ...this.state.folders },
      pages: [...this.state.pages],
      pageLabels: { ...this.state.pageLabels },
      activePage: this.state.activePage
    };
  }
  subscribe(t) {
    return this.listeners.push(t), () => {
      this.listeners = this.listeners.filter((e) => e !== t);
    };
  }
  notify() {
    this.syncToWindow();
    const t = this.getState();
    this.listeners.forEach((e) => {
      try {
        e(t);
      } catch {
      }
    });
  }
  /**
   * 持久化启动器状态
   */
  async save() {
    await this.storageSet({
      [S]: this.state.links,
      [L]: this.state.groupSizes,
      [k]: this.state.folders,
      [v]: this.state.pages,
      [C]: this.state.pageLabels,
      [P]: this.state.activePage,
      quickLinksReady: !0
    }), this.notify();
  }
  async saveLink(t) {
    const e = new URL(this.normalizeUrl(t.url));
    if (e.protocol !== "https:" && e.protocol !== "http:") throw new Error("仅支持 HTTP/HTTPS 网站");
    const s = this.state.links.findIndex((c) => String(c.id) === String(t.id)), i = s >= 0 ? this.state.links[s] : void 0;
    let r = t.page ? t.page.trim() : i?.page || (i ? y : this.state.activePage);
    r && !this.state.pages.includes(r) && this.state.pages.push(r);
    const a = {
      ...i,
      id: i?.id || crypto.randomUUID(),
      title: t.title.trim(),
      url: e.href,
      group: t.group?.trim() || f,
      page: r,
      note: t.note !== void 0 ? t.note.trim() : i?.note
    };
    s >= 0 ? this.state.links[s] = a : this.state.links.push(a), await this.save();
  }
  /** Title-only intent: do not resubmit a stale URL, note, group, or entire launcher snapshot. */
  async renameLinkTitle(t, e, s) {
    const i = s.trim();
    if (!i) throw new Error("网站名称不能为空。");
    if (i.length > 50) throw new Error("网站名称最多50个字符。");
    return this.saveLinkTextField(t, "title", e, i);
  }
  async editLinkUrl(t, e, s) {
    if (!s.trim()) throw new Error("网址不能为空。");
    let i;
    try {
      i = new URL(this.normalizeUrl(s));
    } catch {
      throw new Error("网址格式不正确，请检查后再保存。");
    }
    if (i.protocol !== "https:" && i.protocol !== "http:") throw new Error("仅支持 HTTP/HTTPS 网站。");
    if (i.username || i.password) throw new Error("请勿在网址中保存用户名或密码。");
    return this.saveLinkTextField(t, "url", e, i.href);
  }
  async editLinkNote(t, e, s) {
    const i = s.trim();
    if (i.length > 200) throw new Error("网站备注最多200个字符。");
    return this.saveLinkTextField(t, "note", e, i);
  }
  async saveLinkTextField(t, e, s, i) {
    await this.ready;
    const r = await T([S], (a) => {
      const c = x(a[S]), n = c.filter((g) => String(g.id) === String(t));
      if (n.length !== 1) throw new Error("网站已删除或标识重复，未提交；请重新打开菜单核对。");
      const o = n[0], h = o[e] || "";
      if (h !== (s || "") && h !== i)
        throw new Error("这一字段已被其他操作修改，未覆盖。请复制草稿，重新打开菜单核对。");
      return { [S]: c.map((g) => g === o ? { ...g, [e]: i } : g) };
    });
    return this.state.links = r[S], this.notify(), i;
  }
  async saveLinkNote(t, e) {
    const s = this.state.links.find((i) => String(i.id) === String(t));
    s && (s.note = e.trim(), await this.save());
  }
  async setLinkIcon(t, e) {
    const s = this.state.links.find((i) => String(i.id) === String(t));
    !s || !e || (s.customIcon = e, await this.save());
  }
  // ==================== 图标离屏缓存逻辑 ====================
  getCachedIcon(t) {
    const e = this.getCacheKey(t);
    return this.iconCache[e]?.dataUrl || null;
  }
  evictCachedIcon(t) {
    const e = this.getCacheKey(t);
    this.iconCache[e] && (delete this.iconCache[e], this.scheduleIconCacheSave());
  }
  scheduleIconCacheSave() {
    this.iconCacheSaveTimer && clearTimeout(this.iconCacheSaveTimer), this.iconCacheSaveTimer = setTimeout(async () => {
      let t = 0;
      const e = Object.entries(this.iconCache).sort((i, r) => Number(r[1]?.savedAt || 0) - Number(i[1]?.savedAt || 0)).filter(([, i]) => {
        const r = String(i?.dataUrl || "").length;
        return !r || t + r > D ? !1 : (t += r, !0);
      }).slice(0, V), s = {};
      e.forEach(([i, r]) => {
        s[i] = r;
      }), this.iconCache = s, typeof window < "u" && (window.launcherIconCache = s);
      try {
        await this.storageSet({ [U]: this.iconCache });
      } catch {
      }
    }, 1200);
  }
  async cacheIcon(t, e, s) {
    const i = this.getCacheKey(t);
    if (!(!i || !e || e.startsWith("data:") || this.iconCachePending.has(i))) {
      this.iconCachePending.add(i);
      try {
        let r = "";
        if (s && s.naturalWidth && s.naturalHeight)
          try {
            const a = document.createElement("canvas"), c = Math.min(64, s.naturalWidth), n = Math.min(64, s.naturalHeight);
            a.width = c, a.height = n;
            const o = a.getContext("2d");
            o && (o.drawImage(s, 0, 0, c, n), r = a.toDataURL("image/png"));
          } catch {
          }
        if (r && r.startsWith("data:image/")) {
          this.iconCache[i] = { dataUrl: r, savedAt: Date.now() }, this.scheduleIconCacheSave();
          return;
        }
        if (!e.startsWith("chrome-extension:"))
          try {
            const a = await fetch(e, { credentials: "omit", cache: "force-cache" });
            if (a.ok) {
              const c = await a.blob();
              if (c.size && c.size <= $ && /^image\//i.test(c.type || "")) {
                const n = await new Promise((o, h) => {
                  const u = new FileReader();
                  u.onload = () => o(String(u.result || "")), u.onerror = () => h(u.error), u.readAsDataURL(c);
                });
                if (n && n.startsWith("data:image/")) {
                  this.iconCache[i] = { dataUrl: n, savedAt: Date.now() }, this.scheduleIconCacheSave();
                  return;
                }
              }
            }
          } catch {
          }
        /^https?:\/\//i.test(e) && (this.iconCache[i] = { dataUrl: e, savedAt: Date.now() }, this.scheduleIconCacheSave());
      } catch {
      } finally {
        this.iconCachePending.delete(i);
      }
    }
  }
  // ==================== 分区 (Pages) 业务逻辑 ====================
  getPageNames() {
    const t = /* @__PURE__ */ new Set([
      y,
      ...this.state.pages,
      ...this.state.links.map((e) => e.page || y)
    ]);
    return Array.from(t).map((e) => String(e || "").trim()).filter(Boolean);
  }
  getPageLabel(t) {
    return String(this.state.pageLabels[t] || (t === y ? "默认" : t));
  }
  async setPage(t, e = !0) {
    const s = this.getPageNames(), i = s.includes(t) ? t : s[0] || y;
    this.state.activePage = i, e && await this.storageSet({ [P]: i }).catch(() => {
    }), this.notify();
  }
  async stepPage(t) {
    const e = this.getPageNames();
    if (e.length < 2) return;
    const s = Math.max(0, e.indexOf(this.state.activePage)), i = e[(s + t + e.length) % e.length];
    await this.setPage(i);
  }
  async addPage(t) {
    const e = String(t || "").trim().replace(/\s+/g, " ").slice(0, 12);
    if (!e) return !1;
    const s = this.getPageNames().find((r) => this.getPageLabel(r).toLowerCase() === e.toLowerCase());
    if (s)
      return await this.setPage(s), !1;
    let i = e;
    for (; this.getPageNames().includes(i); )
      i = `${e}-${crypto.randomUUID().slice(0, 4)}`;
    return this.state.pages.push(i), this.state.pageLabels[i] = e, this.state.activePage = i, await this.save(), !0;
  }
  async renamePage(t, e) {
    const s = String(e || "").trim().replace(/\s+/g, " ").slice(0, 12);
    return !s || this.getPageNames().some((r) => r !== t && this.getPageLabel(r).toLowerCase() === s.toLowerCase()) ? !1 : (this.state.pageLabels[t] = s, await this.save(), !0);
  }
  async deletePage(t) {
    const e = this.getPageNames();
    if (e.length <= 1) return !1;
    const s = e.find((i) => i !== t) || y;
    this.state.links.forEach((i) => {
      (i.page || y) === t && (i.page = s);
    });
    for (const [i, r] of Object.entries(this.state.folders)) (r.page || y) === t && (this.state.folders[i] = { ...r, page: s });
    return this.state.pages = this.state.pages.filter((i) => i !== t), delete this.state.pageLabels[t], this.state.activePage === t && (this.state.activePage = s), await this.save(), !0;
  }
  // ==================== 快捷链接 (Links) 业务逻辑 ====================
  getLinks(t) {
    return t ? this.state.links.filter((e) => (e.page || y) === t) : [...this.state.links];
  }
  async addLink(t) {
    const e = this.normalizeUrl(t.url), s = this.state.links.find((c) => this.normalizeUrl(c.url) === e), i = t.group || f, r = t.page || this.state.activePage;
    if (s)
      return s.group = i, s.page = r, !s.title && t.title && (s.title = t.title), t.customIcon && (s.customIcon = t.customIcon), t.icon && (s.icon = t.icon), await this.save(), s;
    const a = {
      id: crypto.randomUUID(),
      title: t.title || this.hostOf(e),
      url: e,
      group: i,
      page: r,
      icon: t.icon,
      customIcon: t.customIcon
    };
    return this.state.links.push(a), await this.save(), a;
  }
  async updateLink(t, e) {
    const s = this.state.links.find((i) => i.id === t);
    return s ? (Object.assign(s, e), e.url && (s.url = this.normalizeUrl(e.url)), await this.save(), !0) : !1;
  }
  async deleteLink(t) {
    const e = this.state.links.length, s = this.state.links.find((i) => i.id === t);
    return this.state.links = this.state.links.filter((i) => i.id !== t), this.state.links.length === e ? !1 : (s?.group && this.cleanUnusedGroups([s.group]), await this.save(), !0);
  }
  async moveLinkTo(t, e, s) {
    const i = this.state.links.find((a) => a.id === t);
    if (!i) return !1;
    const r = i.group || f;
    return i.group = s || f, i.page = i.group !== f ? this.getFolderPage(i.group) : e || this.state.activePage, this.cleanUnusedGroups([r]), await this.save(), e && e !== this.state.activePage && await this.setPage(e), !0;
  }
  // ==================== 分组/文件夹 (Folders / Groups) 业务逻辑 ====================
  getGroupNames() {
    return Array.from(/* @__PURE__ */ new Set([...this.state.links.map((t) => t.group || f), ...Object.keys(this.state.folders)]));
  }
  getFolderParent(t) {
    return z(this.state.folders, t);
  }
  getFolderPage(t) {
    let e = t;
    for (let s = this.getFolderParent(e); s; s = this.getFolderParent(e)) e = s;
    return this.state.folders[e]?.page || this.state.links.find((s) => s.group === e)?.page || this.state.activePage || y;
  }
  async moveFolderInto(t, e, s) {
    if (!t || t === f) throw new Error("不能移动默认分组。");
    await this.ready;
    const i = [S, k], r = s || this.getFolderPage(t), a = await T(i, (c) => {
      const n = x(c[S]), o = F(c[k]), h = /* @__PURE__ */ new Set([...Object.keys(o), ...n.map((w) => w.group || f)]);
      if (!h.has(t) || e && (!h.has(e) || e === f)) throw new Error("文件夹已变化，请重新打开后再移动。");
      I(t), e && I(e);
      const u = /* @__PURE__ */ new Set();
      for (let w = e; w; w = Object.prototype.hasOwnProperty.call(o, w) ? o[w]?.parent : void 0) {
        if (w === t || u.has(w)) throw new Error("不能移入自身、后代或层级异常的文件夹。");
        u.add(w);
      }
      const g = R(o, t);
      if (e && g.has(e)) throw new Error("不能把文件夹放入自身或自己的子文件夹。");
      let l = e;
      for (; l && z(o, l); ) l = z(o, l);
      const m = e && (o[l]?.page || n.find((w) => w.group === l)?.page) || r, d = { ...o };
      e && !Object.prototype.hasOwnProperty.call(d, e) && (d[e] = { name: e, page: m });
      for (const w of g) d[w] = { ...d[w], name: w, page: m };
      return e ? d[t] = { ...d[t], parent: e } : delete d[t].parent, {
        ...c,
        [k]: d,
        [S]: n.map((w) => g.has(w.group || f) ? { ...w, page: m } : w)
      };
    });
    return this.state.links = a[S], this.state.folders = a[k], this.notify(), !0;
  }
  getGroupSize(t) {
    return this.state.groupSizes[t] === "small" ? "small" : this.state.groupSizes[t] === "large" || t === f ? "large" : "small";
  }
  async toggleGroupSize(t) {
    const e = this.getGroupSize(t) === "large" ? "small" : "large";
    return this.state.groupSizes[t] = e, await this.save(), e;
  }
  async renameGroup(t, e) {
    const s = I(e);
    if (s === t) return !1;
    if (!t || t === f) throw new Error("默认分组不能通过文件夹重命名。");
    await this.ready;
    const i = H(this.state), r = (o, h) => Object.prototype.hasOwnProperty.call(o, h), a = (o) => o.filter((h) => (h.group || f) === t).map((h) => String(h.id)).sort(), n = await T([S, L, k], (o) => {
      const h = x(o[S]), u = F(o[L]), g = F(o[k]), l = /* @__PURE__ */ new Set([
        f,
        ...h.map((d) => d.group || f),
        ...Object.keys(u),
        ...Object.keys(g)
      ]);
      if (!l.has(t)) throw new Error("文件夹已被修改或删除，请重新打开后核对。");
      if ([...l].some((d) => typeof d == "string" && d !== t && d.toLowerCase() === s.toLowerCase()))
        throw new Error("已有同名文件夹，请换一个名称；原文件夹未修改。");
      if (!A(a(h), a(i.links)) || !A(u[t], i.groupSizes[t]) || !A(g[t], i.folders[t]))
        throw new Error("文件夹内容已被其他操作修改，未覆盖；请复制草稿，重新打开后核对。");
      const m = { ...o, [S]: h.map((d) => (d.group || f) === t ? { ...d, group: s } : d) };
      if (r(u, t)) {
        const d = { ...u, [s]: u[t] };
        delete d[t], m[L] = d;
      }
      if (r(g, t)) {
        const d = g[t];
        if (!d || typeof d != "object" || Array.isArray(d)) throw new Error("文件夹记录格式异常，未提交修改。");
        const w = { ...g, [s]: { ...d, name: s } };
        delete w[t];
        for (const O of Object.keys(w)) w[O]?.parent === t && (w[O] = { ...w[O], parent: s });
        m[k] = w;
      }
      return m;
    });
    return this.state.links = n[S], this.state.groupSizes = n[L] || {}, this.state.folders = n[k] || {}, this.notify(), !0;
  }
  async moveFolderToPage(t, e) {
    return !t || !e ? !1 : (await this.moveFolderInto(t, void 0, e), await this.setPage(e), !0);
  }
  async deleteGroup(t, e) {
    if (!t || t === f) return !1;
    const s = this.getFolderParent(t);
    for (const [i, r] of Object.entries(this.state.folders)) r.parent === t && (this.state.folders[i] = { ...r, parent: s });
    return e === "release" ? this.state.links.forEach((i) => {
      (i.group || f) === t && (i.group = s || f);
    }) : this.state.links = this.state.links.filter((i) => (i.group || f) !== t), delete this.state.groupSizes[t], this.state.folders && delete this.state.folders[t], await this.save(), !0;
  }
  async mergeGroups(t, e) {
    if (!t || !e || t === e) return !1;
    if (R(this.state.folders, t).has(e)) throw new Error("不能合并到自己的子文件夹。");
    for (const [i, r] of Object.entries(this.state.folders)) r.parent === t && (this.state.folders[i] = { ...r, parent: e === f ? void 0 : e });
    const s = /* @__PURE__ */ new Set();
    return this.state.links.filter((i) => (i.group || f) === e).forEach((i) => {
      try {
        s.add(this.normalizeUrl(i.url));
      } catch {
      }
    }), this.state.links = this.state.links.filter((i) => {
      if ((i.group || f) !== t) return !0;
      let r = i.url;
      try {
        r = this.normalizeUrl(i.url);
      } catch {
      }
      return s.has(r) ? !1 : (s.add(r), i.group = e, !0);
    }), delete this.state.groupSizes[t], this.state.folders && delete this.state.folders[t], await this.save(), !0;
  }
  async stackLinks(t, e) {
    if (!t || t === e) return;
    const s = this.state.links.find((n) => n.id === t), i = this.state.links.find((n) => n.id === e);
    if (!s || !i) return;
    const r = s.group || f, a = i.group || f;
    s.page = i.page || y;
    const c = this.state.links.filter((n) => (n.group || f) === a).length;
    if (r !== a && a !== f && c > 1)
      s.group = a, this.state.groupSizes[a] = "large", this.cleanUnusedGroups([r]);
    else if (r !== a || a === f) {
      const n = this.uniqueGroupName(i.title);
      s.group = n, i.group = n, this.state.groupSizes[n] = "small", this.cleanUnusedGroups([r, a]);
    } else
      return;
    await this.save();
  }
  async createFolder(t = "large", e, s, i) {
    const r = /* @__PURE__ */ new Set([f, ...this.getGroupNames()]);
    this.state.folders && Object.keys(this.state.folders).forEach((o) => r.add(o));
    const a = t === "large" ? "新建大文件夹" : "新建中文件夹";
    let c = (e || a).trim();
    if (r.has(c)) {
      let o = 2;
      for (; r.has(`${a} ${o}`); ) o += 1;
      c = `${a} ${o}`;
    }
    if (c = I(c), i && !this.getGroupNames().includes(i)) throw new Error("上级文件夹不存在。");
    const n = i ? this.getFolderPage(i) : s || this.state.activePage || y;
    return this.state.folders || (this.state.folders = {}), i && !Object.prototype.hasOwnProperty.call(this.state.folders, i) && (this.state.folders[i] = { name: i, page: n }), this.state.folders[c] = { name: c, page: n, ...i ? { parent: i } : {} }, this.state.groupSizes[c] = t, await this.save(), c;
  }
  async createLargeFolder(t, e) {
    return this.createFolder("large", t, e);
  }
  async createMediumFolder(t, e) {
    return this.createFolder("small", t, e);
  }
  async createLargeFolderFromLink(t, e) {
    const s = this.state.links.find((a) => String(a.id) === String(t));
    if (!s) return "";
    const i = e?.trim() || this.uniqueGroupName(s.title), r = s.group || f;
    return s.group = i, this.state.groupSizes[i] = "large", this.cleanUnusedGroups([r]), await this.save(), i;
  }
  uniqueGroupName(t) {
    const e = new Set(this.getGroupNames()), s = `${(t || "新").trim().slice(0, 14)}收藏夹`;
    if (!e.has(s)) return s;
    let i = 2;
    for (; e.has(`${s} ${i}`); ) i += 1;
    return `${s} ${i}`;
  }
  cleanUnusedGroups(t) {
    t.forEach((e) => {
      if (!this.state.links.some((s) => (s.group || f) === e)) {
        if (this.state.folders && this.state.folders[e])
          return;
        delete this.state.groupSizes[e], this.state.folders && delete this.state.folders[e];
      }
    });
  }
  // ==================== 排序与拖拽 (Tile Reorder) ====================
  async moveFolderToEnd(t) {
    const e = this.state.links.filter((s) => (s.group || f) === t);
    e.length && (this.state.links = this.state.links.filter((s) => (s.group || f) !== t).concat(e), await this.save());
  }
  async reorderLinks(t, e, s = "after") {
    const i = [...this.state.links], r = i.findIndex((h) => String(h.id) === String(t));
    if (r < 0) return !1;
    const a = i[r];
    i.splice(r, 1);
    const c = i.findIndex((h) => String(h.id) === String(e));
    if (c < 0) return !1;
    const n = i[c];
    a.page = n.page || y, a.group = n.group || f;
    const o = s === "before" ? c : c + 1;
    return i.splice(o, 0, a), this.state.links = i, await this.save(), this.notify(), !0;
  }
  async reorderFolderLinks(t, e) {
    const s = t || f, i = this.state.links.findIndex((h) => (h.group || f) === s);
    if (i < 0) return !1;
    const r = this.state.links.filter((h) => (h.group || f) === s), a = this.state.links.filter((h) => (h.group || f) !== s), c = new Map(r.map((h) => [String(h.id), h])), n = [];
    for (const h of e) {
      const u = c.get(String(h));
      u && (n.push(u), c.delete(String(h)));
    }
    for (const h of c.values())
      n.push(h);
    const o = [...a];
    return o.splice(Math.min(i, o.length), 0, ...n), this.state.links = o, await this.save(), this.notify(), !0;
  }
  async reorderTile(t, e, s = "after") {
    if (!t || !e) return;
    if (t.kind === "link" && e.kind === "link" && t.id && e.id) {
      await this.reorderLinks(t.id, e.id, s);
      return;
    }
    const i = t.kind === "folder" ? this.state.links.filter((l) => (l.group || f) === t.group) : this.state.links.filter((l) => String(l.id) === String(t.id));
    if (!i.length) return;
    if (e.kind === "folder" && e.group) {
      const m = (this.state.folders ? this.state.folders[e.group] : void 0)?.page || this.state.activePage || y;
      i.forEach((d) => {
        d.group = e.group, d.page = m;
      }), await this.save(), this.notify();
      return;
    }
    const r = new Set(i.map((l) => String(l.id))), a = this.state.links.filter((l) => String(l.id) === String(e.id));
    if (!a.length || a.some((l) => r.has(String(l.id)))) return;
    const c = a[0].page || y, n = a[0].group || f;
    i.forEach((l) => {
      l.page = c, l.group = n;
    });
    const o = new Set(a.map((l) => String(l.id))), h = this.state.links.filter((l) => !r.has(String(l.id))), u = h.map((l, m) => o.has(String(l.id)) ? m : -1).filter((l) => l >= 0);
    if (!u.length) return;
    const g = s === "before" ? Math.min(...u) : Math.max(...u) + 1;
    h.splice(g, 0, ...i), this.state.links = h, await this.save(), this.notify();
  }
  async reorderPageItems(t, e) {
    const s = String(t || y).trim(), i = !s || s === "常用网站" || s === "默认", r = this.state.pageLabels || {}, a = (u) => {
      const g = String(u.page || "").trim(), l = !g || g === "常用网站" || g === "默认";
      if (i) return l;
      if (l) return !1;
      if (g === s) return !0;
      const m = r[g] || g, d = r[s] || s;
      return m === d || g === d || m === s;
    }, c = this.state.links.filter(a), n = this.state.links.filter((u) => !a(u)), o = [], h = /* @__PURE__ */ new Set();
    for (const u of e)
      if (u.type === "link" && u.id) {
        const g = c.find((l) => String(l.id) === String(u.id));
        g && !h.has(String(g.id)) && (h.add(String(g.id)), o.push(g));
      } else if (u.type === "folder" && u.groupName) {
        const g = c.filter(
          (l) => (l.group || f) === u.groupName
        );
        for (const l of g)
          h.has(String(l.id)) || (h.add(String(l.id)), o.push(l));
      }
    for (const u of c)
      h.has(String(u.id)) || o.push(u);
    this.state.links = [...n, ...o], await this.save(), this.notify();
  }
}
const W = b.getInstance();
export {
  I as c,
  z as f,
  W as l
};
