import { r as U, a as ee } from "./vendor-vue-DOKIb4WN.js";
import { r as ce } from "./core-utils-9NI7MY7O.js";
const D = /* @__PURE__ */ new Map(), $ = /* @__PURE__ */ new Map();
function k(e) {
  const t = ($.get(e) || 0) + 1;
  return $.set(e, t), t;
}
function le(e) {
  return $.get(e) || 0;
}
function ue(e) {
  if (e.schemaVersion !== 1 || !/^[a-z][a-z0-9-]*$/.test(e.id) || !e.rootId || !e.title)
    throw new Error("Invalid built-in Dock module definition");
  if (e.presentation === "card" && !e.icon) throw new Error("Workspace card requires its original Dock icon");
  if (D.has(e.id)) throw new Error("Duplicate built-in Dock module ID");
  D.set(e.id, Object.freeze({
    ...e,
    settingsKeys: Object.freeze([...e.settingsKeys]),
    capabilities: Object.freeze([...e.capabilities]),
    lifecycle: Object.freeze({ ...e.lifecycle })
  }));
}
function w(e) {
  return D.get(e);
}
function W() {
  return [...D.values()];
}
function de() {
  return W().map(({ schemaVersion: e, id: t, title: r, rootId: n, settingsKeys: o, capabilities: s, showInDock: c, presentation: f }) => ({
    schemaVersion: e,
    id: t,
    title: r,
    rootId: n,
    presentation: f || "window",
    showInDock: c !== !1,
    settingsKeys: [...o],
    capabilities: [...s]
  }));
}
const Te = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  getDockModule: w,
  getDockModuleTransition: le,
  listDockModuleMetadata: de,
  listDockModules: W,
  registerDockModule: ue,
  touchDockModuleTransition: k
}, Symbol.toStringTag, { value: "Module" })), A = [
  // ==================== 1. 独立模块区 (Modules) ====================
  {
    id: "multica",
    title: "AI 工作区",
    version: "v1.0.0",
    kind: "plugin",
    category: "productivity",
    categoryLabel: "全屏插件 · AI 助手",
    icon: "assets/nav-ai.svg",
    emoji: "✦",
    desc: "本机终端 Agent（Pi / Claude Code / Codex / ACP）与 DeepSeek 对话、定时自动化及资源库工作台。",
    author: "tab-project Lab",
    tags: ["本机 Agent", "DeepSeek", "自动化", "工作台"],
    builtIn: !0
  },
  {
    id: "todoist",
    title: "todoist",
    version: "v3.0.0",
    kind: "module",
    category: "productivity",
    categoryLabel: "独立模块 · 待办",
    icon: "assets/nav-todoist.svg",
    emoji: "✅",
    desc: "独立可拖动待办看板与项目协作工作台，支持日历联动、时间规划与云端标签管理。",
    author: "Doist / tab-project",
    tags: ["待办看板", "日程规划", "独立浮窗"],
    builtIn: !0
  },
  {
    id: "music",
    title: "网易云模块",
    version: "v2.0.1",
    kind: "module",
    category: "media",
    categoryLabel: "独立模块 · 多媒体",
    icon: "assets/netease.svg",
    emoji: "🎵",
    desc: "网易云音乐在线搜索、扫码安全登录、同步个人歌单与每日推荐歌曲，独立小窗便捷操控。",
    author: "Netease Cloud",
    tags: ["网易云", "在线歌单", "扫码登录"],
    builtIn: !0
  },
  {
    id: "siren",
    title: "莱茵唱片",
    version: "v1.0.0",
    kind: "module",
    category: "media",
    categoryLabel: "独立模块 · 多媒体",
    icon: "assets/siren.svg",
    emoji: "💿",
    desc: "塞壬唱片 MSR 官方原声专辑与曲库独立浏览播放窗口，支持专辑检索、曲目收藏与首页黑胶联动。",
    author: "Monster Siren / tab-project",
    tags: ["塞壬唱片", "原声专辑", "独立浮窗"],
    builtIn: !0
  },
  // ==================== 2. 全屏插件区 (Plugins) ====================
  {
    id: "daily-bilibili",
    title: "b站插件",
    version: "v2.8.0",
    kind: "plugin",
    category: "media",
    categoryLabel: "全屏插件 · 影院",
    icon: "assets/bilibili.svg",
    emoji: "📺",
    desc: "B站全屏双栏收藏夹知识库、小窗画中画影院、AI 字幕提取与原声电台一体化工作台。",
    author: "tab-project Lab",
    tags: ["核心常驻", "Bilibili", "视频整理"],
    builtIn: !0
  },
  {
    id: "card-github",
    title: "github插件",
    version: "v2.5.0",
    kind: "plugin",
    category: "productivity",
    categoryLabel: "全屏插件 · 开发",
    icon: "assets/nav-github.svg",
    emoji: "🐙",
    desc: "GitHub Star 知识库整理、本地多级分类文件夹、实时趋势发现与仓库 AI 智能分析。",
    author: "GitHub Community",
    tags: ["核心常驻", "代码仓库", "Star管理"],
    builtIn: !0
  },
  {
    id: "daily-aihot",
    title: "ai hot插件",
    version: "v1.8.0",
    kind: "plugin",
    category: "productivity",
    categoryLabel: "全屏插件 · 资讯",
    icon: "assets/nav-aihot.svg",
    emoji: "🔥",
    desc: "全网前沿 AI 科技头条、技术论文与开源爆点聚合情报站，内置沉浸式长文阅读器。",
    author: "tab-project Lab",
    tags: ["核心常驻", "AI资讯", "前沿技术"],
    builtIn: !0
  }
], E = [
  "todoist",
  "daily-bilibili",
  "card-github",
  "daily-aihot"
], M = "logicweaver_installed_dock_modules", te = "logicweaver_dev_mode";
function re() {
  try {
    return localStorage.getItem(te) === "true";
  } catch {
    return !1;
  }
}
let v = !1;
function H() {
  try {
    v = !1;
    const e = localStorage.getItem(M);
    if (e !== null) {
      const t = JSON.parse(e);
      if (!Array.isArray(t) || !t.every((r) => typeof r == "string"))
        throw new Error("Invalid enabled module preference");
      return Array.from(new Set(t)).filter((r) => r !== "daily-youtube" && r !== "chat");
    }
  } catch {
    v = !0;
  }
  return ["music"];
}
function fe(e) {
  try {
    const t = JSON.stringify(e);
    return localStorage.setItem(M, t), localStorage.getItem(M) === t;
  } catch {
    return !1;
  }
}
const a = U({
  isOpen: !1,
  isSaving: !1,
  searchQuery: "",
  selectedCategory: "all",
  kindFilter: "plugin",
  installedIds: H(),
  isDevMode: re(),
  errorMessage: v ? "启用状态读取失败，暂不允许覆盖；重新打开可重读。" : ""
});
async function C(e) {
  if (a.isSaving)
    return a.errorMessage = "启用状态正在保存，未重复提交。", !1;
  if (v)
    return a.errorMessage = "启用状态读取失败，未覆盖原数据。请重新打开商店重读。", !1;
  if (typeof navigator > "u" || !navigator.locks?.request)
    return a.errorMessage = "当前环境不支持跨标签写入保护，未保存启用状态。", !1;
  a.isSaving = !0, a.errorMessage = "";
  const t = new AbortController(), r = Date.now() + 1e4, n = setTimeout(() => t.abort(), 1e4);
  try {
    return await navigator.locks.request(
      `logicweaver:market:${M}`,
      { mode: "exclusive", signal: t.signal },
      () => {
        if (t.signal.aborted || Date.now() >= r)
          return a.errorMessage = "等待其他页面保存超时，未提交本次修改；请稍后再试。", !1;
        const o = H();
        if (v)
          return a.errorMessage = "最新启用状态读取失败，未覆盖其他页面的数据。", !1;
        const s = e(o);
        if (s === null) return !1;
        const c = Array.from(new Set(s));
        return fe(c) ? (a.installedIds = c, a.errorMessage = "", window.dispatchEvent(new CustomEvent("logicweaver:dock-modules-changed")), !0) : (v = !0, a.errorMessage = "启用状态保存结果未确认，当前 Dock 保留；请重新打开商店核对，未自动重试。", !1);
      }
    );
  } catch {
    return a.errorMessage = t.signal.aborted ? "等待其他页面保存超时，未提交本次修改；请稍后再试。" : "跨标签写入保护不可用，未自动重试；请重新打开商店核对。", !1;
  } finally {
    clearTimeout(n), a.isSaving = !1;
  }
}
typeof window < "u" && window.addEventListener("storage", (e) => {
  if (e.storageArea === localStorage) {
    if (e.key === M || e.key === null) {
      const t = H();
      v ? a.errorMessage = "其他页面的启用状态无法读取，当前入口保留，未覆盖数据。" : (a.installedIds = t, a.errorMessage = "", window.dispatchEvent(new CustomEvent("logicweaver:dock-modules-changed")));
    }
    (e.key === te || e.key === null) && (a.isDevMode = re());
  }
});
const ne = {
  get state() {
    return ee(a);
  },
  isInstalled(e) {
    return E.includes(e) ? !a.installedIds.includes(`disabled:${e}`) : a.installedIds.includes(e);
  },
  isCorePlugin(e) {
    return E.includes(e);
  },
  open() {
    a.isOpen = !0, a.searchQuery = "", this.refresh();
  },
  refresh() {
    const e = H();
    v || (a.installedIds = e, window.dispatchEvent(new CustomEvent("logicweaver:dock-modules-changed"))), a.errorMessage = v ? "启用状态读取失败，暂不允许覆盖原数据。" : "";
  },
  close() {
    a.isOpen = !1;
  },
  setKindFilter(e) {
    a.kindFilter = e;
  },
  setCategory(e) {
    a.selectedCategory = e;
  },
  setSearchQuery(e) {
    a.searchQuery = e;
  },
  toggleDevMode() {
    return !1;
  },
  install(e) {
    return A.find((r) => r.id === e) ? C((r) => [...r.filter((n) => n !== `disabled:${e}`), e]) : (a.errorMessage = "该组件不可启用。", Promise.resolve(!1));
  },
  uninstall(e) {
    return A.some((t) => t.id === e) ? C((t) => E.includes(e) ? [...t.filter((r) => r !== e), `disabled:${e}`] : t.filter((r) => r !== e)) : (a.errorMessage = "该入口不由当前商店管理，未删除旧偏好。", Promise.resolve(!1));
  },
  toggle(e) {
    return A.find((r) => r.id === e) ? this.isInstalled(e) ? this.uninstall(e) : this.install(e) : Promise.resolve(!1);
  },
  installAll() {
    const e = A.filter((t) => !t.isDev && !this.isCorePlugin(t.id)).map((t) => t.id);
    return C((t) => [...t.filter((r) => !E.some((n) => r === `disabled:${n}`)), ...e]);
  },
  uninstallAll() {
    const e = new Set(A.map((t) => t.id));
    return C((t) => [...t.filter((r) => !e.has(r)), ...E.map((r) => `disabled:${r}`)]);
  }
}, oe = [
  { id: "nav-wheel", label: "导航轮盘", defaultKey: "Alt+E", group: "navigation" },
  { id: "toolbox", label: "工具轮盘", defaultKey: "Alt+Q", group: "navigation" },
  { id: "bookmarks", label: "书签面板（新标签页内）", defaultKey: "Alt+K", group: "navigation" },
  { id: "settings", label: "设置", defaultKey: "Alt+,", group: "navigation" },
  { id: "search", label: "聚焦搜索栏", defaultKey: "/", group: "navigation" },
  { id: "todoist", label: "todoist 任务看板", defaultKey: "Alt+D", group: "components", moduleId: "todoist" },
  { id: "music", label: "网易云模块", defaultKey: "", group: "components", moduleId: "music" },
  { id: "stickers", label: "表情库", defaultKey: "", group: "components", moduleId: "stickers" }
], Oe = Object.fromEntries(
  oe.map((e) => [e.id, e.defaultKey])
), me = U({ active: !1 });
function Z(e) {
  const t = w(e);
  return !!t && t.showInDock !== !1 && ne.isInstalled(e);
}
function Le(e) {
  const t = oe.find((r) => r.id === e);
  return t ? t.moduleId ? t.enabledBy ? !!w(t.moduleId) && ne.isInstalled(t.enabledBy) : Z(t.moduleId) : !0 : Z(e);
}
function Me(e, t) {
  return Object.prototype.hasOwnProperty.call(e, t.id) && typeof e[t.id] == "string" ? e[t.id] : t.defaultKey;
}
function Ce(e) {
  const t = [];
  e.ctrlKey && t.push("Ctrl"), e.altKey && t.push("Alt"), e.shiftKey && t.push("Shift"), e.metaKey && t.push("Meta");
  const r = e.key;
  if (["Control", "Alt", "Shift", "Meta"].includes(r)) return null;
  const n = {
    Comma: ",",
    Period: ".",
    Slash: "/",
    Semicolon: ";",
    Quote: "'",
    BracketLeft: "[",
    BracketRight: "]",
    Backslash: "\\",
    Minus: "-",
    Equal: "=",
    Backquote: "`"
  };
  let o = r.toUpperCase();
  return e.code.startsWith("Key") ? o = e.code.slice(3) : e.code.startsWith("Digit") ? o = e.code.slice(5) : n[e.code] ? o = n[e.code] : r === " " ? o = "Space" : [",", ".", "/"].includes(r) && (o = r), t.push(o), t.join("+");
}
const y = {};
function he(e, t) {
  y[e] = t;
}
const R = [], ie = U({
  activeId: "",
  openOrder: [],
  highestZ: 85,
  activeTools: [],
  frozenList: []
}), i = ie, l = /* @__PURE__ */ new Map(), z = /* @__PURE__ */ new Map(), p = /* @__PURE__ */ new Set(), X = 15e3, j = /* @__PURE__ */ new Set(), T = [];
function ge() {
  const e = [...i.activeTools], t = i.activeId;
  for (const r of j)
    try {
      r(e, t);
    } catch (n) {
      console.warn("[WindowManager] subscriber error:", n);
    }
}
function g(e, t) {
  if (typeof document > "u") return null;
  if (!e && t)
    return t === "wallpaper" ? document.getElementById("wallpaper-workspace") : document.getElementById(`${t}-workspace`) || document.getElementById(`card-${t}`) || document.getElementById(t);
  if (!e) return null;
  if (typeof e.getElement == "function") {
    const r = e.getElement();
    return r && (e.element = r), r;
  }
  return !e.element && t && (t === "wallpaper" ? e.element = document.getElementById("wallpaper-workspace") : e.element = document.getElementById(`${t}-workspace`) || document.getElementById(`card-${t}`) || document.getElementById(t)), e.element || null;
}
function h(e) {
  if (typeof window > "u" || typeof document > "u") return !1;
  const t = w(e);
  if (t) return t.lifecycle.isVisible();
  if (y[e]?.isOpen)
    return !!y[e].isOpen();
  const r = l.get(e), n = g(r, e);
  return n ? n.tagName === "DIALOG" ? n.open : !n.hidden && n.style.display !== "none" : !1;
}
const d = {
  freeze(e) {
    if (d.cancelFreeze(e), !e || p.has(e) || h(e)) return;
    const t = l.get(e), r = g(t, e);
    if (r) {
      p.add(e), i.frozenList = Array.from(p), r.classList.add("workspace-frozen"), r.setAttribute("data-frozen", "true");
      try {
        r.inert = !0;
      } catch {
      }
      if (typeof t?.onFreeze == "function")
        try {
          t.onFreeze();
        } catch (n) {
          console.warn(`[DomFreezer] onFreeze error on ${e}`, n);
        }
      if (typeof window < "u")
        try {
          window.dispatchEvent(new CustomEvent("logicweaver:dom-freeze", { detail: { id: e } }));
        } catch {
        }
    }
  },
  thaw(e) {
    if (d.cancelFreeze(e), !e) return;
    const t = p.has(e);
    p.delete(e), i.frozenList = Array.from(p);
    const r = l.get(e), n = g(r, e);
    if (n) {
      n.classList.remove("workspace-frozen"), n.removeAttribute("data-frozen");
      try {
        n.inert = !1;
      } catch {
      }
      if (t && typeof r?.onThaw == "function")
        try {
          r.onThaw();
        } catch (o) {
          console.warn(`[DomFreezer] onThaw error on ${e}`, o);
        }
      if (t && typeof window < "u")
        try {
          window.dispatchEvent(new CustomEvent("logicweaver:dom-thaw", { detail: { id: e } }));
        } catch {
        }
    }
  },
  scheduleFreeze(e, t = X) {
    if (!e || p.has(e)) return;
    d.cancelFreeze(e);
    const r = setTimeout(() => {
      z.delete(e), d.freeze(e);
    }, t);
    z.set(e, r);
  },
  cancelFreeze(e) {
    z.has(e) && (clearTimeout(z.get(e)), z.delete(e));
  },
  isFrozen(e) {
    return p.has(e);
  },
  getFrozenList() {
    return Array.from(p);
  },
  IDLE_FREEZE_DELAY: X
}, x = /* @__PURE__ */ new Set(), B = /* @__PURE__ */ new Set(), b = {
  pushModalCloser(e) {
    return T.push(e), () => {
      const t = T.indexOf(e);
      t !== -1 && T.splice(t, 1);
    };
  },
  popModalCloser() {
    for (; T.length > 0; ) {
      const e = T.pop();
      if (e && e() !== !1)
        return !0;
    }
    return !1;
  },
  getSnapshot() {
    return ee(i);
  },
  register(e) {
    e?.id && (l.set(e.id, {
      title: e.title || e.id,
      icon: e.icon || "▣",
      element: e.element || null,
      getElement: typeof e.getElement == "function" ? e.getElement : null,
      onActivate: e.onActivate,
      onMinimize: e.onMinimize,
      onClose: e.onClose,
      onFreeze: e.onFreeze,
      onThaw: e.onThaw
    }), w(e.id)?.lifecycle.isVisible() && this.bringToFront(e.id), this.render());
  },
  unregister(e, t) {
    const r = l.get(e);
    !r || t && r.getElement !== t || (d.cancelFreeze(e), p.delete(e), i.frozenList = Array.from(p), l.delete(e), this.render());
  },
  render() {
    if (typeof document > "u") return;
    const e = document.getElementById("workspace-tabs");
    e && (e.replaceChildren(), e.hidden = !0), document.documentElement.classList.remove("has-workspace-tabs");
    const t = /* @__PURE__ */ new Set();
    for (const r of R)
      h(r.id) && t.add(r.id);
    for (const r of W())
      r.presentation !== "card" && r.lifecycle.isVisible() && t.add(r.id);
    for (const r of i.openOrder)
      h(r) && t.add(r);
    for (const [r] of l.entries())
      h(r) && t.add(r);
    i.activeTools = Array.from(t), ge();
  },
  releaseFocus(e) {
    i.activeId === e && (g(l.get(e), e)?.classList.remove("workspace-focused"), i.activeId = "", d.scheduleFreeze(e), this.render());
  },
  bringToFront(e) {
    if (w(e)?.presentation === "card") {
      h(e) && d.thaw(e);
      return;
    }
    const t = l.get(e), r = g(t, e);
    if (r && (r.hidden = !1, r.removeAttribute("hidden"), r.style.display === "none" && (r.style.display = ""), r.style.zIndex = String(++i.highestZ)), i.activeId !== e) {
      if (i.activeId) {
        const n = i.activeId;
        g(l.get(n), n)?.classList.remove("workspace-focused"), d.scheduleFreeze(n);
      }
      i.activeId = e, r?.classList.add("workspace-focused"), this.render();
    }
    d.thaw(e);
  },
  activate(e) {
    if (w(e)?.presentation === "card") {
      this.open(e);
      return;
    }
    const t = l.get(e);
    if (i.openOrder.includes(e) || i.openOrder.push(e), i.activeId && i.activeId !== e) {
      const n = i.activeId;
      g(l.get(n), n)?.classList.remove("workspace-focused"), d.scheduleFreeze(n);
    }
    i.activeId = e, d.thaw(e), t?.onActivate?.();
    const r = g(t, e);
    r && (r.hidden = !1, r.removeAttribute("hidden"), r.style.display === "none" && (r.style.display = ""), r.style.zIndex = String(++i.highestZ), r.classList.add("workspace-focused")), this.render(), setTimeout(() => this.render(), 80);
  },
  open(e) {
    const t = w(e);
    if (t) {
      if (t.lifecycle.canOpen && !t.lifecycle.canOpen() || (k(e), t.lifecycle.open(), !t.lifecycle.isVisible() || t.presentation === "card")) return;
      i.openOrder.includes(e) || i.openOrder.push(e), this.bringToFront(e), this.render();
      return;
    }
    this.handleToolClick(e);
  },
  handleToolClick(e) {
    const t = h(e), r = i.activeId === e && t;
    if (w(e)) {
      r ? this.close(e) : this.open(e);
      return;
    }
    if (r) {
      if (y[e]?.close) {
        y[e].close();
        const o = document.getElementById(`${e}-workspace`) || document.getElementById(e);
        o && (o.style.display = "none"), i.activeId = "";
        const s = i.activeTools.indexOf(e);
        s >= 0 && i.activeTools.splice(s, 1), this.render();
        return;
      }
      const n = l.get(e);
      if (typeof n?.onMinimize == "function")
        this.minimize(e);
      else if (typeof n?.onClose == "function")
        this.close(e);
      else {
        const o = g(n, e);
        o && (o.tagName === "DIALOG" ? o.close() : o.hidden = !0), d.freeze(e), i.activeId = "", this.render();
      }
      return;
    }
    if (t) {
      this.bringToFront(e);
      return;
    }
    if (y[e]?.open) {
      const n = document.getElementById(`${e}-workspace`) || document.getElementById(e);
      n && (n.hidden = !1, n.style.display = ""), y[e].open(), i.openOrder.includes(e) || i.openOrder.push(e), i.activeTools.includes(e) || i.activeTools.push(e), i.activeId = e, this.bringToFront(e), this.render();
      return;
    }
    if (l.has(e) && typeof l.get(e)?.onActivate == "function") {
      this.activate(e);
      return;
    }
    if (typeof document < "u") {
      const o = R.find((c) => c.id === e)?.openId || `${e}-top-open`, s = document.getElementById(o);
      if (s) {
        s.click(), setTimeout(() => {
          i.openOrder.includes(e) || i.openOrder.push(e), i.activeId = e, this.render();
        }, 50);
        return;
      }
    }
    l.has(e) && this.activate(e);
  },
  toggle(e) {
    this.handleToolClick(e);
  },
  minimize(e) {
    if (!x.has(e)) {
      x.add(e);
      try {
        const t = w(e);
        if (t?.presentation === "card") {
          k(e), t.lifecycle.hide();
          return;
        }
        if (t && (k(e), t.lifecycle.hide()), y[e]?.minimize) {
          y[e].minimize();
          const o = document.getElementById(`${e}-workspace`) || document.getElementById(e);
          o && (o.style.display = "none");
        }
        const r = l.get(e);
        t || r?.onMinimize?.();
        const n = g(r, e);
        if (n && (n.classList.remove("workspace-focused"), n.tagName === "DIALOG" ? n.open && n.close() : n.hidden = !0), d.freeze(e), i.activeId === e) {
          const o = i.openOrder.filter((s) => s !== e && h(s));
          if (i.activeId = o.length ? o[o.length - 1] : "", i.activeId) {
            const s = g(l.get(i.activeId), i.activeId);
            s && (s.style.zIndex = String(++i.highestZ), s.classList.add("workspace-focused"), d.thaw(i.activeId));
          }
        }
        this.render();
      } finally {
        x.delete(e);
      }
    }
  },
  async close(e) {
    if (!B.has(e)) {
      B.add(e);
      try {
        const t = w(e);
        if (t?.presentation === "card") {
          k(e), t.lifecycle.hide();
          return;
        }
        if (t && (k(e), t.lifecycle.hide()), y[e]?.close) {
          y[e].close();
          const f = document.getElementById(`${e}-workspace`) || document.getElementById(e);
          f && (f.style.display = "none");
        }
        const r = i.openOrder.indexOf(e), n = l.get(e);
        let o = !0;
        try {
          !t && n?.onClose && (o = await n.onClose());
        } catch (f) {
          console.warn(`[WindowManager] Could not close ${e}`, f), o = !1;
        }
        if (o === !1) return;
        d.cancelFreeze(e), d.thaw(e);
        const s = i.activeId === e, c = g(n, e);
        if (c?.classList.remove("workspace-focused"), c && (c.tagName === "DIALOG" ? c.open && c.close() : c.hidden = !0), r >= 0 && i.openOrder.splice(r, 1), s) {
          i.activeId = "";
          const f = i.openOrder.filter((S) => h(S));
          f.length ? this.bringToFront(f[f.length - 1]) : this.render();
        } else
          this.render();
      } finally {
        B.delete(e);
      }
    }
  },
  update(e, t = {}) {
    const r = l.get(e);
    r && (typeof t.title == "string" && t.title.trim() && (r.title = t.title.trim()), typeof t.icon == "string" && (r.icon = t.icon), this.render());
  },
  isOpen(e) {
    return h(e) || i.openOrder.includes(e);
  },
  isActive(e) {
    return i.activeId === e && h(e);
  },
  getActiveId() {
    return i.activeId;
  },
  getOpenOrder() {
    return [...i.openOrder];
  },
  onStateChange(e) {
    return j.add(e), e([...i.activeTools], i.activeId), () => {
      j.delete(e);
    };
  },
  freezer: d
};
typeof document < "u" && typeof window < "u" && (document.addEventListener("pointerdown", (e) => {
  const t = e.target;
  if (!(!t || t.closest("#workspace-tabs") || t.closest(".mac-dock-shelf")))
    for (const [r, n] of l.entries()) {
      const o = g(n, r);
      if (o && o.contains(t)) {
        h(r) && b.bringToFront(r);
        return;
      }
    }
}, !0), window.addEventListener("keydown", (e) => {
  if (me.active || e.defaultPrevented || e.isComposing) return;
  const t = String(e.key || "").toLowerCase(), r = t === "escape", n = (e.metaKey || e.ctrlKey) && t === "w";
  if (r) {
    if (b.popModalCloser()) {
      e.preventDefault(), e.stopPropagation();
      return;
    }
    const o = document.querySelectorAll(
      ".bili-profile-menu:not([hidden]), .bookmark-note-menu:not([hidden]), .todoist-label-popover:not([hidden])"
    );
    if (o.length > 0) {
      o[o.length - 1].hidden = !0, e.preventDefault(), e.stopPropagation();
      return;
    }
    if (i.activeId && h(i.activeId)) {
      e.preventDefault(), e.stopPropagation();
      const s = i.activeId;
      typeof l.get(s)?.onMinimize == "function" ? b.minimize(s) : b.close(s);
      return;
    }
    return;
  }
  if (n) {
    if (i.activeId && h(i.activeId)) {
      e.preventDefault(), e.stopPropagation();
      const o = i.activeId;
      typeof l.get(o)?.onMinimize == "function" ? b.minimize(o) : b.close(o);
      return;
    }
    for (let o = i.openOrder.length - 1; o >= 0; o--) {
      const s = i.openOrder[o];
      if (h(s)) {
        e.preventDefault(), e.stopPropagation(), typeof l.get(s)?.onMinimize == "function" ? b.minimize(s) : b.close(s);
        return;
      }
    }
  }
}, !0));
const _e = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  DEFAULT_WORKSPACE_TOOLS: R,
  LogicWeaverDomFreezer: d,
  isWindowVisible: h,
  registerWindowActions: he,
  windowManagerController: b,
  windowManagerState: ie
}, Symbol.toStringTag, { value: "Module" }));
let L = null, _ = null, O = !1;
async function De() {
  return O ? !0 : _ || (_ = (async () => {
    try {
      const e = await import("./fast_search-B8d547W3.js");
      let t = "";
      if (typeof chrome < "u" && chrome.runtime?.getURL)
        t = chrome.runtime.getURL("generated/fast_search_bg.wasm");
      else {
        const r = ["..", "wasm", "fast-search", "fast_search_bg.wasm"].join("/");
        t = new URL(r, import.meta.url).href;
      }
      return await e.default(t), L = e, O = !0, ce((r) => {
        if (!O || !L || !r || !r.trim() || r.includes("$$") || r.includes("[["))
          return null;
        try {
          return L.render_markdown_fast(r);
        } catch (n) {
          return console.warn("[FastSearch Wasm] render_markdown_fast 异常，降级至原生:", n), null;
        }
      }), !0;
    } catch (e) {
      return console.warn("[FastSearch Wasm] 暂未加载 Wasm 模块，平滑降级至内置 TypeScript 引擎:", e), O = !1, !1;
    }
  })(), _);
}
function Ge(e, t, r) {
  if (!O || !L) return null;
  try {
    return L.web_match_score(e, t, r);
  } catch {
    return null;
  }
}
const He = {
  ai: ["llm", "gpt", "agent", "model", "intelligence", "artificial", "大模型", "智能"],
  大模型: ["llm", "ai", "gpt", "model", "agent"],
  前端: ["frontend", "web", "vue", "react", "html", "css", "ui"],
  web: ["frontend", "vue", "react", "html", "css", "网页"],
  后端: ["backend", "server", "api", "node", "go", "python", "java"],
  cli: ["command", "terminal", "tool", "命令行"],
  工具: ["tool", "utility", "cli", "helper", "toolkit"],
  视频: ["video", "bilibili", "bili", "youtube", "media", "player"],
  音乐: ["music", "audio", "player", "sound", "song"],
  知识库: ["obsidian", "note", "wiki", "knowledge", "markdown", "笔记"],
  笔记: ["note", "obsidian", "memo", "wiki", "markdown"],
  数据库: ["db", "database", "sql", "sqlite", "mysql", "redis", "postgres"],
  爬虫: ["scraper", "crawler", "spider", "scrape"]
}, P = ["exact", "fuzzy", "topic", "smart"];
let G = "exact";
const K = /* @__PURE__ */ new Set();
function Fe() {
  return G;
}
function pe(e) {
  G = e;
  for (const t of K)
    try {
      t(e);
    } catch {
    }
}
function xe() {
  const e = (P.indexOf(G) + 1) % P.length;
  return pe(P[e]), G;
}
function Be(e) {
  return K.add(e), () => {
    K.delete(e);
  };
}
async function ye() {
  const e = typeof chrome < "u" && chrome.storage?.local ? await chrome.storage.local.get(["ghUser", "ghToken"]) : { ghUser: localStorage.getItem("ghUser"), ghToken: localStorage.getItem("ghToken") };
  return { ghUser: typeof e.ghUser == "string" ? e.ghUser : "", ghToken: typeof e.ghToken == "string" ? e.ghToken : "" };
}
class u extends Error {
  constructor(t, r, n) {
    super(r), this.kind = t, this.status = n, this.name = "GitHubReadError";
  }
  get retryable() {
    return this.kind === "network" || this.kind === "timeout" || this.kind === "http" && (this.status || 0) >= 500;
  }
}
function N(e = "") {
  const t = e.trim();
  if (t && !/^[!-~]{1,4096}$/.test(t)) throw new u("auth", "GitHub Token 格式异常，请在 github插件设置中检查。");
  const r = { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" };
  return t && (r.Authorization = `Bearer ${t}`), r;
}
async function we(e) {
  e.throwIfAborted();
  const t = AbortSignal.any([e, AbortSignal.timeout(1e4)]);
  try {
    const r = await new Promise((n, o) => {
      const s = () => o(t.reason);
      t.addEventListener("abort", s, { once: !0 }), ye().then(
        (c) => {
          t.removeEventListener("abort", s), n(c);
        },
        (c) => {
          t.removeEventListener("abort", s), o(c);
        }
      );
    });
    return t.throwIfAborted(), N(r.ghToken);
  } catch (r) {
    throw e.throwIfAborted(), r instanceof u ? r : new u("account", "GitHub 账号设置读取失败或超过10秒，未改用匿名请求；请检查浏览器存储后重读。");
  }
}
function be(e) {
  let t;
  try {
    t = new URL(e, "https://api.github.com");
  } catch {
    throw new u("endpoint", "GitHub 请求地址无效，没有发送凭据。");
  }
  if (t.origin !== "https://api.github.com" || t.username || t.password || t.hash || [...t.searchParams.keys()].some((r) => /^(?:access_token|token|client_secret|authorization)$/i.test(r)))
    throw new u("endpoint", "只允许向固定 GitHub API 发起不含 URL 凭据的读取请求。");
  return t.href;
}
function ve(e) {
  if (!e || typeof e != "object" || Array.isArray(e)) throw new u("auth", "GitHub 读取必须明确选择鉴权或匿名请求头。");
  const t = new Headers(e), r = t.get("authorization") || "";
  if (r && !r.startsWith("Bearer ")) throw new u("auth", "GitHub 鉴权格式异常，没有发送请求。");
  const n = N(r.slice(7)), o = t.get("accept");
  return o && (n.Accept = o), n;
}
function se(e) {
  const t = (n) => {
    const o = e.headers.get(n), s = Number(o);
    return o !== null && Number.isSafeInteger(s) && s >= 0 ? s : void 0;
  }, r = t("x-ratelimit-reset");
  return {
    status: e.status,
    link: e.headers.get("link") || "",
    rateLimit: { limit: t("x-ratelimit-limit"), remaining: t("x-ratelimit-remaining"), resetAt: r === void 0 ? void 0 : r * 1e3 }
  };
}
function Ie(e, t) {
  const r = e.status;
  if (r === 401) return new u("auth", t ? "GitHub Token 无效或已过期，请在 github插件设置中检查。" : "GitHub 要求身份验证，请检查账号设置。", r);
  if (r === 429 || r === 403 && e.headers.get("x-ratelimit-remaining") === "0") {
    const n = se(e).rateLimit.resetAt, o = n && n > Date.now() && n < Date.now() + 864e5 ? `，预计 ${new Date(n).toLocaleTimeString()} 后可重读` : "，请稍后重读";
    return new u("rate", (t ? "已使用配置的 Token，但 GitHub API 额度或请求频率受限" : "未使用 Token，当前网络出口的 GitHub 匿名 API 额度或请求频率受限") + o + "。", r);
  }
  return r === 403 ? new u("forbidden", "GitHub 拒绝访问（403），请检查 Token 的仓库权限、组织 SSO 或访问限制。", r) : r === 404 ? new u("not-found", "GitHub 未找到该资源（404），也可能是当前 Token 没有访问权限。", r) : new u("http", `GitHub 返回 HTTP ${r}，请稍后重读或到 GitHub 查看。`, r);
}
async function q(e, t, r) {
  t.signal?.throwIfAborted();
  const n = be(e);
  let o;
  try {
    o = ve(t.headers);
  } catch (m) {
    throw m instanceof u ? m : new u("auth", "GitHub 请求头格式异常，没有发送请求。");
  }
  const s = t.timeoutMs ?? 15e3, c = t.maxBytes ?? 4 * 1024 * 1024;
  if (!Number.isInteger(s) || s < 1 || s > 6e4 || !Number.isInteger(c) || c < 1 || c > 8 * 1024 * 1024)
    throw new u("format", "GitHub 读取预算无效，没有发送请求。");
  const f = new AbortController(), S = () => f.abort();
  t.signal?.addEventListener("abort", S, { once: !0 });
  const ae = setTimeout(S, s);
  try {
    const m = await fetch(n, { method: "GET", headers: o, signal: f.signal, credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", cache: "no-store" });
    if (!m.ok && !t.acceptedStatuses?.includes(m.status))
      throw m.body?.cancel().catch(() => {
      }), Ie(m, !!o.Authorization);
    const V = se(m);
    if (!r || m.status === 204)
      return m.body?.cancel().catch(() => {
      }), f.signal.throwIfAborted(), { ...V, data: void 0 };
    if (Number(m.headers.get("content-length")) > c)
      throw m.body?.cancel().catch(() => {
      }), new u("size", `GitHub 响应超过 ${c} 字节上限，已停止读取。`);
    if (!m.body) throw new u("format", "GitHub 返回空响应，请重读。");
    const F = m.body.getReader(), Q = new TextDecoder("utf-8", { fatal: !0 });
    let J = 0, Y = "";
    try {
      for (; ; ) {
        f.signal.throwIfAborted();
        const I = await F.read();
        if (I.done) break;
        if (J += I.value.byteLength, J > c) throw new u("size", `GitHub 响应超过 ${c} 字节上限，已停止读取。`);
        try {
          Y += Q.decode(I.value, { stream: !0 });
        } catch {
          throw new u("format", "GitHub 响应不是有效的 UTF-8 文本。");
        }
      }
      f.signal.throwIfAborted();
      try {
        const I = Y + Q.decode();
        return { ...V, data: r === "text" ? I : JSON.parse(I) };
      } catch {
        throw new u("format", "GitHub 响应不是有效的 UTF-8 JSON。");
      }
    } finally {
      F.cancel().catch(() => {
      }), F.releaseLock();
    }
  } catch (m) {
    throw t.signal?.throwIfAborted(), m instanceof u ? m : f.signal.aborted ? new u("timeout", `GitHub 请求超过 ${s / 1e3} 秒，已停止读取。`) : new u("network", "无法连接 GitHub API，或请求遇到被禁止的重定向；请检查网络后重读。");
  } finally {
    clearTimeout(ae), t.signal?.removeEventListener("abort", S);
  }
}
function ke(e, t) {
  return q(e, t, !0);
}
function Se(e, t) {
  return q(e, t, "text");
}
async function Ae(e, t) {
  const { data: r, ...n } = await q(e, t, !1);
  return n;
}
const Pe = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  GitHubReadError: u,
  createGitHubReadHeaders: N,
  loadGitHubReadHeaders: we,
  readGitHubJson: ke,
  readGitHubStatus: Ae,
  readGitHubText: Se
}, Symbol.toStringTag, { value: "Module" }));
export {
  oe as A,
  Se as B,
  Te as C,
  Oe as D,
  _e as E,
  Pe as F,
  u as G,
  d as L,
  A as P,
  Le as a,
  ne as b,
  le as c,
  ie as d,
  h as e,
  pe as f,
  w as g,
  Ge as h,
  Z as i,
  we as j,
  ke as k,
  W as l,
  Fe as m,
  He as n,
  De as o,
  Ce as p,
  xe as q,
  ue as r,
  me as s,
  ye as t,
  N as u,
  Me as v,
  b as w,
  k as x,
  Ae as y,
  Be as z
};
