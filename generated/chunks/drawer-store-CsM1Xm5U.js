import { r as re, a as Ce, L as we, d as tt, w as ye, o as ot, e as rt, f as C, g as M, F as Pe, h as v, n as Fe, u as b, t as R, j as F, q as W, i as st, l as it, k as se, T as nt, s as N, b as H } from "./vendor-vue-CDQTI_pw.js";
import { t as w, i as at, _ as ct } from "./_plugin-vue_export-helper-C2nGjmsA.js";
import { d as ee, e as Te, g as $e, h as ie } from "./store-k69o2OC2.js";
import { f as lt, g as te, G as ut, i as dt, c as ht } from "./search-rule-BdepieXP.js";
import { l as mt, r as gt, G as _e } from "./api-client-y0dKmzkH.js";
import { f as ne } from "./channel-format-DjYQdQ-H.js";
import { r as ft } from "./workspace-search-DZI-xSz3.js";
import { u as pt } from "./InlineEditStatus.vue_vue_type_style_index_0_scoped_c63d0c6d_lang-Db4hlMrS.js";
import "./window-manager.store-C3q1GGxz.js";
function qe(r) {
  const e = r instanceof Element ? r : r instanceof Node ? r.parentElement : null;
  return e ? !!e.closest("input, textarea") || e instanceof HTMLElement && e.isContentEditable : !1;
}
function io() {
  document.documentElement.classList.contains("lw-display-copy-disabled") || (document.documentElement.classList.add("lw-display-copy-disabled"), document.addEventListener("copy", (r) => {
    qe(r.target) || (r.preventDefault(), r.stopImmediatePropagation());
  }, { capture: !0 }), document.addEventListener("selectstart", (r) => {
    qe(r.target) || r.preventDefault();
  }));
}
const Se = {
  web: {
    placeholder: "搜索，或输入网址直接打开",
    title: "当前为网页搜索，点击切换为 B站 搜索",
    iconSrc: "",
    iconText: "⌕"
  },
  bilibili: {
    placeholder: "搜索 B站视频…（回车在插件内查看）",
    title: "当前为 B站 搜索，点击切换为 GitHub 仓库搜索",
    iconSrc: "assets/bilibili.svg",
    iconText: ""
  },
  github: {
    placeholder: "精准搜索 GitHub 仓库…",
    title: "当前为 GitHub 仓库搜索，点击切换为网易云音乐搜索",
    iconSrc: "assets/nav-github.svg",
    iconText: ""
  },
  netease: {
    placeholder: "搜索网易云音乐歌曲、歌手…（回车在插件内搜索）",
    title: "当前为网易云音乐搜索，点击切换为企查查企业搜索",
    iconSrc: "assets/netease.svg",
    iconText: ""
  },
  qcc: {
    placeholder: "搜索企业、法定代表人、统一信用代码…（回车企查查直达）",
    title: "当前为企查查企业搜索，点击切换为网页搜索",
    iconSrc: "",
    iconText: "🏢"
  }
}, Ue = "web", Q = Se[Ue], bt = () => ({
  mode: Ue,
  query: "",
  hasQuery: !1,
  placeholder: Q.placeholder,
  toggleTitle: Q.title,
  toggleAriaLabel: Q.title,
  modeIconSrc: Q.iconSrc,
  modeIconText: Q.iconText,
  modeColor: "#38bdf8",
  modeName: "网页",
  suggestions: [],
  isSuggestionsVisible: !1,
  updatedAt: null
}), n = re(bt());
let ae = null, ce = null, le = null, ue = null, de = null, he = null;
const d = {
  get snapshot() {
    return Ce(n);
  },
  update(r) {
    Object.assign(n, r), r.query !== void 0 && (n.hasQuery = !!r.query.trim());
  },
  setMode(r) {
    const e = ee.value.find((o) => o.id === r);
    if (e) {
      n.mode = e.id, n.placeholder = e.placeholder, n.toggleTitle = `当前为 ${e.name} 搜索，点击切换下一个模式`, n.toggleAriaLabel = `切换搜索模式（当前：${e.name}）`, n.modeIconSrc = e.iconType === "svg" ? e.iconValue : "", n.modeIconText = e.iconType !== "svg" ? e.iconValue : "", n.modeColor = e.themeColor || "#38bdf8", n.modeName = e.name, n.updatedAt = Date.now();
      return;
    }
    const t = Se[r] || Se.web;
    n.mode = r, n.placeholder = t.placeholder, n.toggleTitle = t.title, n.toggleAriaLabel = t.title, n.modeIconSrc = t.iconSrc, n.modeIconText = t.iconText, n.modeColor = "#38bdf8", n.modeName = r, n.updatedAt = Date.now();
  },
  setQuery(r) {
    n.query = r, n.hasQuery = !!r.trim(), n.updatedAt = Date.now(), he && he(r), typeof window < "u" && window.dispatchEvent(new CustomEvent("logicweaver:search-query", { detail: { query: r } }));
  },
  setQueryAction(r) {
    he = r;
  },
  setSuggestions(r) {
    n.suggestions = Array.isArray(r) ? [...r] : [], n.isSuggestionsVisible = n.suggestions.length > 0, n.updatedAt = Date.now();
  },
  setSuggestionsVisible(r) {
    n.isSuggestionsVisible = !!r, n.updatedAt = Date.now();
  },
  onSuggestionClick(r) {
    n.isSuggestionsVisible = !1, de ? de(r) : r.url ? window.open(r.url, "_blank") : d.submit(r.title);
  },
  setSuggestionClickAction(r) {
    de = r;
  },
  clear() {
    n.query = "", n.hasQuery = !1, n.suggestions = [], n.isSuggestionsVisible = !1, n.updatedAt = Date.now(), ce ? ce() : window.dispatchEvent(new CustomEvent("logicweaver:search-clear"));
  },
  submit(r) {
    const e = r !== void 0 ? r : n.query;
    n.isSuggestionsVisible = !1, le ? le(e) : window.dispatchEvent(new CustomEvent("logicweaver:search-submit", { detail: { query: e } }));
  },
  cycleMode() {
    ae ? ae() : window.dispatchEvent(new CustomEvent("logicweaver:search-cycle-mode"));
  },
  focus() {
    ue ? ue() : window.dispatchEvent(new CustomEvent("logicweaver:search-focus"));
  },
  setCycleModeAction(r) {
    ae = r;
  },
  setClearAction(r) {
    ce = r;
  },
  setSubmitAction(r) {
    le = r;
  },
  setFocusAction(r) {
    ue = r;
  }
}, p = re({
  mounted: !1,
  isOpen: !1,
  left: 0,
  top: 0,
  item: null,
  isFolder: !1,
  title: "",
  hostOrCount: "",
  iconUrl: "",
  mode: "actions",
  renameValue: "",
  noteValue: "",
  statusText: "",
  statusVisible: !1
});
let me = null;
const $ = {
  state: p,
  setMounted(r) {
    p.mounted = r;
  },
  onAction(r) {
    me = r;
  },
  dispatch(r, e) {
    if (me)
      return me(r, e);
  },
  openMenu(r, e, t, o) {
    p.item = r, p.isFolder = r.isFolder === !0 || !r.url, p.title = r.title || (p.isFolder ? "未命名文件夹" : r.url || ""), p.hostOrCount = o?.hostOrCount || (p.isFolder ? "浏览器文件夹" : r.url || ""), p.iconUrl = o?.iconUrl || "", p.mode = "actions", p.renameValue = r.title || "", p.noteValue = o?.note || "", p.statusVisible = !1, p.statusText = "";
    const s = Math.max(10, Math.min(e, window.innerWidth - 300)), i = Math.max(10, Math.min(t, window.innerHeight - 350));
    p.left = s, p.top = i, p.isOpen = !0, this.dispatch("open", { item: r, clientX: e, clientY: t });
  },
  closeMenu() {
    p.isOpen = !1, p.mode = "actions", p.item = null, this.dispatch("close");
  },
  setMode(r) {
    p.mode = r, p.statusVisible = !1, p.statusText = "", this.dispatch("set-mode", r);
  },
  setStatus(r) {
    p.statusText = r, p.statusVisible = !!r;
  },
  openBookmark() {
    this.dispatch("open-bookmark", p.item);
  },
  newSubFolder() {
    this.dispatch("new-folder", p.item);
  },
  saveRename() {
    if (!p.renameValue.trim()) {
      this.setStatus("名称不能为空");
      return;
    }
    this.dispatch("save-rename", {
      item: p.item,
      newTitle: p.renameValue.trim()
    });
  },
  saveNote() {
    this.dispatch("save-note", {
      item: p.item,
      note: p.noteValue.trim()
    });
  },
  confirmDelete() {
    this.dispatch("delete-bookmark", p.item);
  }
}, B = we({
  open: !1,
  pinned: !1,
  title: "浏览器书签",
  feedbackText: "",
  feedbackError: !1,
  feedbackVisible: !1,
  positionLeft: null,
  items: [],
  searchQuery: "",
  emptyText: "书签栏为空"
}), ge = /* @__PURE__ */ new Set();
let L = null;
const x = {
  state: B,
  open(r) {
    B.open = !0, r && (B.title = r);
  },
  close() {
    B.open = !1;
  },
  toggle() {
    const r = !B.open;
    B.open = r, r && B.items.length === 0 && Promise.resolve().then(() => yt).then(({ bookmarksService: e }) => e.openBookmarkPanel()).catch(() => {
    });
  },
  setPinned(r) {
    B.pinned = !!r;
  },
  setTitle(r) {
    B.title = r;
  },
  setPosition(r) {
    B.positionLeft = r;
  },
  showFeedback(r, e = !1) {
    L && (clearTimeout(L), L = null), B.feedbackText = r, B.feedbackError = e, B.feedbackVisible = !0, L = setTimeout(() => {
      B.feedbackVisible = !1, B.feedbackText = "", B.feedbackError = !1;
    }, 2600);
  },
  hideFeedback() {
    L && (clearTimeout(L), L = null), B.feedbackVisible = !1, B.feedbackText = "", B.feedbackError = !1;
  },
  setBookmarks(r, e) {
    B.items = Array.isArray(r) ? [...r] : [], e !== void 0 && (B.emptyText = e);
  },
  setSearchQuery(r) {
    B.searchQuery = r;
  },
  openBookmark(r) {
    this.dispatch("open-bookmark", r);
  },
  openContextMenu(r, e, t) {
    this.dispatch("context-menu", { item: r, clientX: e, clientY: t });
  },
  updateState(r) {
    Object.assign(B, r);
  },
  onAction(r) {
    return ge.add(r), () => {
      ge.delete(r);
    };
  },
  dispatch(r, e) {
    for (const t of ge)
      try {
        t(r, e);
      } catch (o) {
        console.error(`[BookmarkPanel] Handler error for action ${r}:`, o);
      }
  }
}, kt = re({
  mounted: !1,
  enabled: !1,
  folders: [],
  emptyMessage: "书签栏没有文件夹"
}), j = kt;
let fe = null;
const J = {
  state: j,
  setMounted(r) {
    j.mounted = r;
  },
  updateState(r) {
    Object.assign(j, r);
  },
  setEnabled(r) {
    j.enabled = r;
  },
  setFolders(r) {
    j.folders = Array.isArray(r) ? [...r] : [];
  },
  onAction(r) {
    fe = r;
  },
  dispatch(r, e) {
    if (fe)
      return fe(r, e);
  },
  openFolder(r) {
    this.dispatch("open-folder", { id: r });
  },
  openContextMenu(r, e, t) {
    this.dispatch("context-menu", { folder: r, clientX: e, clientY: t });
  }
}, ze = "bookmarkPanelPinnedV1", Ne = typeof Intl < "u" ? new Intl.Collator("zh") : null;
function X(r, e) {
  return Ne ? Ne.compare(r, e) : r.localeCompare(e);
}
function O(r) {
  if (!r) return "";
  if (typeof window.hostOf == "function") return window.hostOf(r);
  try {
    return new URL(r).hostname;
  } catch {
    return r;
  }
}
function wt(r) {
  return r ? typeof window.favi == "function" ? window.favi(r) : `chrome-extension://${chrome?.runtime?.id || ""}/_favicon/?pageUrl=${encodeURIComponent(r)}&size=32` : "";
}
function Z(r) {
  return typeof window.storageGet == "function" ? window.storageGet(r) : new Promise((e) => {
    typeof chrome < "u" && chrome?.storage?.local?.get ? chrome.storage.local.get(r, e) : e({});
  });
}
function pe(r) {
  return typeof window.storageSet == "function" ? window.storageSet(r) : new Promise((e) => {
    typeof chrome < "u" && chrome?.storage?.local?.set ? chrome.storage.local.set(r, () => e()) : e();
  });
}
async function Le(r, e = {}, t = 5e3) {
  if (typeof window.fetchTimeout == "function")
    return window.fetchTimeout(r, e, t);
  const o = new AbortController(), s = setTimeout(() => o.abort(), t);
  try {
    return await fetch(r, { credentials: "omit", ...e, signal: o.signal });
  } finally {
    clearTimeout(s);
  }
}
class Qe {
  constructor() {
    this.importState = {
      items: [],
      tree: null,
      loaded: !1,
      remarks: {},
      expandedFolders: /* @__PURE__ */ new Set(),
      focusFolderId: "",
      panelPosition: null,
      panelPinned: !1
    }, this.worker = null, this.workerSeq = 0, this.workerReady = null, this.workerPending = /* @__PURE__ */ new Map(), this.dataPromise = null, this.topBookmarkFoldersEnabled = !1, this.topBookmarkEventsBound = !1, this.editingItem = null, this.initialized = !1, this.folderMapCache = null, this.ignoredFoldersCache = null, this.initWorker(), this.wireListeners(), this.init();
  }
  async init() {
    if (!this.initialized) {
      this.initialized = !0;
      try {
        const e = await Z(["showBookmarkFoldersTop", "showBookmarkPanel", "bookmarkRemarks"]).catch(() => ({}));
        this.importState.remarks = e?.bookmarkRemarks || {};
        const t = e?.showBookmarkFoldersTop === !0, o = e?.showBookmarkPanel !== !1;
        await this.ensureBookmarkData(), await this.renderTopBookmarkFolderStrip(t && o);
      } catch (e) {
        console.warn("[BookmarksService] Failed to initialize bookmarks", e);
      }
      typeof chrome < "u" && chrome?.storage?.onChanged && chrome.storage.onChanged.addListener((e, t) => {
        t === "local" && (e.showBookmarkFoldersTop || e.showBookmarkPanel) && Z(["showBookmarkFoldersTop", "showBookmarkPanel"]).then((o) => {
          const s = o?.showBookmarkFoldersTop === !0, i = o?.showBookmarkPanel !== !1;
          this.renderTopBookmarkFolderStrip(s && i);
        });
      });
    }
  }
  initWorker() {
    if (!(typeof Worker > "u"))
      try {
        this.worker = new Worker("generated/bookmarks-worker.js"), this.worker.onmessage = (e) => {
          const { id: t, type: o, result: s, error: i } = e.data || {};
          if (!t || !this.workerPending.has(t)) return;
          const { resolve: c, reject: l } = this.workerPending.get(t);
          this.workerPending.delete(t), i ? l(new Error(i)) : c(s);
        }, this.worker.onerror = () => {
          for (const e of [...this.workerPending.values()]) e.reject(new Error("Bookmarks Worker failed"));
        }, this.importState.loaded && (this.workerReady = this.callWorker("INDEX_BOOKMARKS", { tree: this.importState.tree ? [this.importState.tree] : [] }), this.workerReady.catch(() => {
        }));
      } catch (e) {
        console.warn("[BookmarksWorker] Failed to initialize Web Worker:", e), this.worker = null;
      }
  }
  callWorker(e, t, o = 5e3, s) {
    return s?.aborted ? Promise.reject(new DOMException("Cancelled", "AbortError")) : (this.worker || this.initWorker(), this.worker ? new Promise((i, c) => {
      const l = ++this.workerSeq, a = () => {
        clearTimeout(f), s?.removeEventListener("abort", h), this.workerPending.delete(l);
      }, m = {
        resolve: (u) => {
          a(), i(u);
        },
        reject: (u) => {
          a(), c(u);
        }
      }, h = () => m.reject(new DOMException("Cancelled", "AbortError")), f = setTimeout(() => m.reject(new Error(`Worker request timeout [${e}]`)), o);
      this.workerPending.set(l, m), s?.addEventListener("abort", h, { once: !0 });
      try {
        this.worker.postMessage({ id: l, type: e, payload: t });
      } catch (u) {
        m.reject(u);
      }
    }) : Promise.reject(new Error("Bookmarks Worker not available")));
  }
  // null means unavailable/failed; [] is a successful search with no matches.
  async searchBookmarksViaWorker(e, t = 30, o) {
    if (o?.aborted) throw new DOMException("Cancelled", "AbortError");
    if (this.worker || this.initWorker(), !this.worker) return null;
    try {
      if (await this.ensureBookmarkData(), o?.aborted) throw new DOMException("Cancelled", "AbortError");
      this.workerReady && await this.workerReady;
      const s = await this.callWorker("SEARCH_BOOKMARKS", { query: e, limit: t }, 5e3, o);
      return Array.isArray(s) ? s : null;
    } catch {
      if (o?.aborted) throw new DOMException("Cancelled", "AbortError");
      return null;
    }
  }
  collectBookmarks(e, t = [], o = [], s = []) {
    let i = e.title || "";
    !i && (e.id === "1" || e.id === "2" || e.id === "3") && (i = e.id === "1" ? "书签栏" : e.id === "2" ? "其他书签" : "移动设备书签");
    const c = i ? [...t, i] : t, l = e.id && e.id !== "0" ? [...s, String(e.id)] : s;
    for (const a of e.children || [])
      a.url ? o.push({
        id: a.id,
        parentId: a.parentId,
        index: a.index,
        title: a.title || O(a.url),
        url: a.url,
        folder: c.join(" / ") || "书签",
        folderIds: l
      }) : this.collectBookmarks(a, c, o, l);
    return o;
  }
  getBookmarkFolderMap() {
    if (this.folderMapCache && this.importState.loaded)
      return this.folderMapCache;
    const e = /* @__PURE__ */ new Map();
    for (const t of this.importState.items)
      e.set(String(t.id), { folder: t.folder, folderIds: t.folderIds });
    return this.folderMapCache = e, e;
  }
  async getIgnoredFolders() {
    const t = (await Z(["searchIgnoredBookmarkFolders"]).catch(() => ({})))?.searchIgnoredBookmarkFolders;
    return this.ignoredFoldersCache = Array.isArray(t) ? t : [], this.ignoredFoldersCache;
  }
  isBookmarkIgnored(e, t, o) {
    if (!t || !t.length) return !1;
    const s = /* @__PURE__ */ new Set(), i = [], c = [], l = (u) => u ? u.toLowerCase().trim().replace(/\s*[/／]\s*/g, "/").replace(/^(书签栏|收藏夹栏|bookmarks bar|favorites bar|书签|bookmarks|其他书签|other bookmarks|移动设备书签|mobile bookmarks)\//i, "").trim() : "";
    for (const u of t)
      if (typeof u == "string") {
        s.add(u);
        const y = u.toLowerCase().trim();
        i.push(y), c.push(l(y));
      } else if (u && typeof u == "object" && (u.id && s.add(String(u.id)), u.path)) {
        const y = u.path.trim().toLowerCase();
        i.push(y), c.push(l(y));
      }
    const a = String(e.id || ""), m = String(e.parentId || "");
    if (a && s.has(a) || m && s.has(m) || e.folderIds && e.folderIds.some((u) => s.has(String(u))))
      return !0;
    const h = (u) => {
      if (!u) return !1;
      const y = u.toLowerCase().trim(), E = l(y);
      if (i.some((I) => y === I || y.startsWith(I + " /") || y.startsWith(I + "/")) || c.some((I) => I && (E === I || E.startsWith(I + "/"))))
        return !0;
      for (const I of c) {
        if (!I) continue;
        const q = I.split("/").pop();
        if (q && (E === q || E.endsWith("/" + q) || E.includes("/" + q + "/")))
          return !0;
      }
      return !1;
    }, f = o || (this.folderMapCache ?? void 0);
    if (f && a && f.has(a)) {
      const u = f.get(a);
      if (u.folderIds && u.folderIds.some((y) => s.has(String(y))) || u.folder && h(u.folder))
        return !0;
    }
    return !!(e.folder && h(e.folder));
  }
  bookmarkBarRoot(e) {
    return e && ((e.children || []).find((t) => String(t.id) === "1") || (e.children || []).find((t) => /书签栏|收藏夹栏|bookmarks bar|favorites bar/i.test(t.title || "")) || e.children?.[0]) || null;
  }
  bookmarkNodeById(e, t) {
    if (!e) return null;
    if (String(e.id) === String(t)) return e;
    for (const o of e.children || []) {
      const s = this.bookmarkNodeById(o, t);
      if (s) return s;
    }
    return null;
  }
  bookmarkNodeContains(e, t) {
    return e ? (e.children || []).some(
      (o) => String(o.id) === String(t) || this.bookmarkNodeContains(o, t)
    ) : !1;
  }
  countBookmarkLinks(e) {
    return e ? (e.children || []).reduce(
      (t, o) => t + (o.url ? 1 : this.countBookmarkLinks(o)),
      0
    ) : 0;
  }
  getChildrenOfFolder(e) {
    const t = this.bookmarkNodeById(this.importState.tree, e);
    return !t || !Array.isArray(t.children) ? [] : t.children.map((o) => ({
      id: String(o.id),
      title: o.title || o.url || "未命名",
      url: o.url,
      isFolder: !o.url,
      parentId: o.parentId
    }));
  }
  async loadBookmarks() {
    await this.ensureBookmarkData();
  }
  async ensureBookmarkData() {
    this.importState.loaded || (this.dataPromise || (this.dataPromise = (async () => {
      const e = await Z(["bookmarkRemarks"]).catch(() => ({}));
      this.importState.remarks = e?.bookmarkRemarks || {};
      let t = [];
      typeof chrome < "u" && chrome?.bookmarks?.getTree && (t = await new Promise((o) => chrome.bookmarks.getTree(o))), this.importState.tree = t?.[0] || null, this.importState.tree ? this.importState.items = this.collectBookmarks(this.importState.tree, [], []).sort(
        (o, s) => X(o.folder, s.folder) || X(o.title, s.title)
      ) : this.importState.items = [], this.importState.loaded = !0, this.worker && (this.workerReady = this.callWorker("INDEX_BOOKMARKS", { tree: t || [] }), this.workerReady.catch(() => {
      }));
    })().finally(() => {
      this.dataPromise = null;
    })), await this.dataPromise);
  }
  async reloadBookmarkTree() {
    let e = [];
    typeof chrome < "u" && chrome?.bookmarks?.getTree && (e = await new Promise((t) => chrome.bookmarks.getTree(t))), this.importState.tree = e?.[0] || null, this.importState.tree ? this.importState.items = this.collectBookmarks(this.importState.tree, [], []).sort(
      (t, o) => X(t.folder, o.folder) || X(t.title, o.title)
    ) : this.importState.items = [], this.importState.loaded = !0, this.folderMapCache = null, this.worker && (this.workerReady = this.callWorker("INDEX_BOOKMARKS", { tree: e || [] }), this.workerReady.catch(() => {
    })), this.renderBookmarkImports(), this.topBookmarkFoldersEnabled && await this.renderTopBookmarkFolderStrip(!0);
  }
  async renderTopBookmarkFolderStrip(e = this.topBookmarkFoldersEnabled) {
    this.topBookmarkFoldersEnabled = !!e, J.setEnabled(this.topBookmarkFoldersEnabled);
    const t = document.getElementById("bookmark-folder-strip"), o = document.getElementById("bookmark-handle"), s = document.querySelector(".topbar");
    if (o && (o.hidden = this.topBookmarkFoldersEnabled), t && (t.hidden = !this.topBookmarkFoldersEnabled), s?.classList.toggle("bookmark-folders-mode", this.topBookmarkFoldersEnabled), !this.topBookmarkFoldersEnabled) {
      J.setFolders([]);
      return;
    }
    let i = [];
    typeof chrome < "u" && chrome?.bookmarks?.getTree && (i = await new Promise((h) => chrome.bookmarks.getTree(h)));
    const c = this.bookmarkBarRoot(i?.[0] || null), l = await this.getIgnoredFolders(), a = this.getBookmarkFolderMap(), m = (c?.children || []).filter((h) => !(h.url || this.isBookmarkIgnored(h, l, a)));
    if (J.setFolders(
      m.map((h) => ({ id: String(h.id), title: h.title || "未命名", parentId: h.parentId }))
    ), !this.topBookmarkEventsBound && typeof chrome < "u" && chrome?.bookmarks) {
      this.topBookmarkEventsBound = !0;
      const h = () => {
        this.importState.loaded = !1, this.topBookmarkFoldersEnabled && this.renderTopBookmarkFolderStrip(!0);
      };
      chrome.bookmarks.onCreated?.addListener(h), chrome.bookmarks.onRemoved?.addListener(h), chrome.bookmarks.onMoved?.addListener(h), chrome.bookmarks.onChildrenReordered?.addListener(h);
    }
  }
  toggleFolderExpand(e) {
    const t = String(e || "");
    this.importState.expandedFolders.has(t) ? this.importState.expandedFolders.delete(t) : this.importState.expandedFolders.add(t), this.renderBookmarkImports();
  }
  async renderBookmarkImports(e = "") {
    const t = e.trim().toLowerCase(), o = await this.getIgnoredFolders(), s = this.getBookmarkFolderMap(), i = this.importState.items.filter(
      (c) => !this.isBookmarkIgnored(c, o, s)
    );
    if (!i.length)
      x.setBookmarks([], "书签栏为空");
    else if (t) {
      const c = i.filter(
        (l) => `${l.title} ${l.url} ${l.folder}`.toLowerCase().includes(t)
      );
      x.setBookmarks(
        c.slice(0, 80).map((l) => ({
          id: String(l.id),
          title: l.title || l.url,
          url: l.url,
          folder: l.folder,
          isFolder: !1
        })),
        c.length ? "" : "没有匹配的书签"
      );
    } else {
      const l = (this.importState.focusFolderId ? this.bookmarkNodeById(this.importState.tree, this.importState.focusFolderId) : null)?.children || this.importState.tree?.children || [], a = (m, h = 0) => {
        const f = [];
        for (const u of m) {
          if (this.isBookmarkIgnored(u, o, s)) continue;
          const y = !u.url, E = y && this.importState.expandedFolders.has(String(u.id));
          f.push({
            id: String(u.id),
            title: u.title || u.url || "未命名",
            url: u.url,
            isFolder: y,
            level: h,
            expanded: E,
            parentId: u.parentId
          }), y && E && Array.isArray(u.children) && f.push(...a(u.children, h + 1));
        }
        return f;
      };
      x.setBookmarks(a(l));
    }
  }
  async openBookmarkFolderWindow(e) {
    await this.ensureBookmarkData();
    const t = String(e || ""), o = this.bookmarkNodeById(this.importState.tree, t);
    if (!o || o.url) {
      x.showFeedback("这个书签页不存在", !0);
      return;
    }
    if (this.importState.focusFolderId === t && x.state.open) {
      this.closeBookmarkPanel();
      return;
    }
    await this.openBookmarkPanel(t);
  }
  async openBookmarkPanel(e = "", t = null) {
    this.importState.focusFolderId = String(e || ""), this.importState.expandedFolders.clear(), this.applyBookmarkPanelPosition(this.importState.focusFolderId, t);
    const o = document.getElementById("bookmark-handle");
    o?.setAttribute("aria-expanded", "true"), o && (o.title = "收起浏览器书签");
    const s = document.getElementById("bookmark-handle-icon");
    s && (s.textContent = "📂"), await this.ensureBookmarkData();
    const i = this.importState.focusFolderId ? this.bookmarkNodeById(this.importState.tree, this.importState.focusFolderId) : null;
    this.importState.focusFolderId && !i && (this.importState.focusFolderId = "");
    const c = i ? `书签 · ${i.title || "文件夹"}` : "浏览器书签";
    x.open(c), x.setPinned(this.importState.panelPinned), this.renderBookmarkImports();
  }
  closeBookmarkPanel() {
    this.importState.expandedFolders.clear();
    const e = document.getElementById("bookmark-handle");
    e?.setAttribute("aria-expanded", "false"), e && (e.title = "展开浏览器书签");
    const t = document.getElementById("bookmark-handle-icon");
    t && (t.textContent = "📁"), x.close();
  }
  toggleBookmarkPanel() {
    x.state.open ? this.closeBookmarkPanel() : this.openBookmarkPanel();
  }
  setBookmarkPanelPinned(e, t = !0) {
    this.importState.panelPinned = !!e, t && pe({ [ze]: this.importState.panelPinned }), x.setPinned(this.importState.panelPinned);
  }
  applyBookmarkPanelPosition(e = null, t = null) {
    const o = String(e ?? this.importState.focusFolderId ?? ""), s = t || (o ? document.querySelector(`.bookmark-folder-chip[data-bookmark-folder-id="${o}"]`) : null) || document.getElementById("bookmark-handle");
    if (s && s.offsetParent !== null) {
      const i = s.getBoundingClientRect(), l = Math.max(8, Math.min(window.innerWidth - 310 - 8, Math.round(i.left)));
      x.setPosition(l);
    } else
      x.setPosition(null);
  }
  openBookmarkNoteMenu(e, t, o) {
    if (!e) return;
    const s = e.isFolder === !0 || !e.url;
    this.editingItem = { ...e, isFolder: s }, $.setMode("actions");
    const i = s ? `${this.countBookmarkLinks(this.bookmarkNodeById(this.importState.tree, e.id))} 个书签 · 浏览器文件夹` : O(e.url), c = s ? "" : wt(e.url), l = s ? "" : this.importState.remarks?.[e.url] || "";
    $.openMenu(e, t, o, {
      hostOrCount: i,
      iconUrl: c,
      note: l
    });
  }
  async saveBookmarkRename(e) {
    const t = this.editingItem;
    if (!t) return;
    const o = (e ?? "").trim();
    if (!o) {
      $.setStatus("名称不能为空");
      return;
    }
    if (o === (t.title || "").trim()) {
      $.closeMenu();
      return;
    }
    try {
      await this.bookmarkApiUpdate(t.id, { title: o }), $.closeMenu(), await this.reloadBookmarkTree(), x.showFeedback(`已将${t.isFolder ? "文件夹" : "书签"}重命名为「${o}」`);
    } catch (s) {
      $.setStatus(s.message || `重命名${t.isFolder ? "文件夹" : "书签"}失败`);
    }
  }
  async saveBookmarkNote(e) {
    const t = this.editingItem;
    if (!t || !t.url) return;
    const o = String(e ?? "").trim();
    o ? this.importState.remarks[t.url] = o : delete this.importState.remarks[t.url], await pe({ bookmarkRemarks: this.importState.remarks }), $.closeMenu(), this.renderBookmarkImports();
  }
  async deleteBookmarkFromContextMenu() {
    const e = this.editingItem;
    if (e)
      try {
        await this.bookmarkApiRemove(e.id, e.isFolder), !e.isFolder && e.url && (delete this.importState.remarks[e.url], await pe({ bookmarkRemarks: this.importState.remarks })), $.closeMenu(), await this.reloadBookmarkTree(), x.showFeedback(`已删除${e.isFolder ? "文件夹" : "书签"}「${e.title || O(e.url)}」`);
      } catch (t) {
        $.setStatus(t.message || `删除${e.isFolder ? "文件夹" : "书签"}失败`);
      }
  }
  bookmarkApiMove(e, t) {
    return new Promise((o, s) => {
      if (typeof chrome > "u" || !chrome.bookmarks?.move)
        return o(null);
      chrome.bookmarks.move(String(e), t, (i) => {
        const c = chrome.runtime.lastError;
        c ? s(new Error(c.message)) : o(i);
      });
    });
  }
  bookmarkApiCreate(e) {
    return new Promise((t, o) => {
      if (typeof chrome > "u" || !chrome.bookmarks?.create)
        return t(null);
      chrome.bookmarks.create(e, (s) => {
        const i = chrome.runtime.lastError;
        i ? o(new Error(i.message)) : t(s);
      });
    });
  }
  bookmarkApiUpdate(e, t) {
    return new Promise((o, s) => {
      if (typeof chrome > "u" || !chrome.bookmarks?.update)
        return o(null);
      chrome.bookmarks.update(String(e), t, (i) => {
        const c = chrome.runtime.lastError;
        c ? s(new Error(c.message)) : o(i);
      });
    });
  }
  bookmarkApiRemove(e, t = !1) {
    return new Promise((o, s) => {
      if (typeof chrome > "u" || !chrome.bookmarks?.remove)
        return o();
      chrome.bookmarks[t ? "removeTree" : "remove"](String(e), () => {
        const i = chrome.runtime.lastError;
        i ? s(new Error(i.message)) : o();
      });
    });
  }
  compactBookmarkRemark(e, t) {
    e = String(e || "").replace(/\s+/g, " ").trim();
    const o = t.title || O(t.url), s = O(t.url), i = [], c = e.match(/^Title:\s*(.+)$/im);
    c && i.push(c[1]);
    const l = e.match(/(?:Description|摘要|简介)[:：]\s*(.{8,120})/i);
    l && i.push(l[1]);
    const a = e.split(/[。.!?\n]/).map((h) => h.trim()).filter((h) => h.length >= 8 && h.length <= 120);
    i.push(...a.slice(0, 4));
    let m = i.find((h) => !/cookie|privacy|登录|验证码|javascript|enable/i.test(h)) || `${o}：${s}`;
    return m = m.replace(/^Title:\s*/i, "").replace(/\s+/g, " ").trim(), !m.includes("：") && !m.includes(":") && (m = `${o}：${m}`), m.length > 42 ? m.slice(0, 41) + "…" : m;
  }
  async callAiForBookmarkRemark(e, t) {
    const o = e.title || O(e.url), s = String(t || "").replace(/\s+/g, " ").slice(0, 1e3), i = ["http://127.0.0.1:11434/v1/chat/completions"], c = `请为书签【${o}】（网址: ${e.url}，网页内容摘要: ${s || "无"}）写一句简明扼要的中文备注。
要求：仅用一句话概括其核心用途与特色，严格控制在 25 字以内，不要任何多余废话或引号，直接输出一句话备注。`;
    for (const l of i)
      try {
        const a = await Le(l, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "deepseek-chat",
            messages: [{ role: "user", content: c }],
            temperature: 0.3,
            max_tokens: 60
          })
        }, 3500);
        if (a.ok) {
          const h = (await a.json()).choices?.[0]?.message?.content?.trim();
          if (h && h.length >= 2 && h.length <= 45)
            return h.replace(/^["'“”‘’]|["'“”‘’]$/g, "").trim();
        }
      } catch {
      }
    return this.compactBookmarkRemark(t, e);
  }
  async analyzeBookmarkRemark(e) {
    const t = `https://r.jina.ai/${e.url}`;
    try {
      const o = await Le(t, { headers: { Accept: "text/plain" } }, 15e3), s = o.ok ? await o.text() : "";
      return await this.callAiForBookmarkRemark(e, s.slice(0, 2500));
    } catch {
      return await this.callAiForBookmarkRemark(e, "");
    }
  }
  wireListeners() {
    J.onAction((e, t) => {
      e === "open-folder" && t?.id ? this.openBookmarkFolderWindow(t.id) : e === "context-menu" && t?.folder && this.openBookmarkNoteMenu(
        {
          id: t.folder.id,
          parentId: t.folder.parentId,
          title: t.folder.title || "未命名",
          isFolder: !0
        },
        t.clientX,
        t.clientY
      );
    }), x.onAction((e, t) => {
      e === "toggle-pin" ? this.setBookmarkPanelPinned(t) : e === "close" ? this.closeBookmarkPanel() : e === "open-bookmark" && t ? t.isFolder ? this.toggleFolderExpand(t.id) : t.url && (typeof chrome < "u" && chrome.tabs?.create ? chrome.tabs.create({ url: t.url, active: !0 }) : window.open(t.url, "_blank")) : e === "context-menu" && t?.item && this.openBookmarkNoteMenu(t.item, t.clientX, t.clientY);
    }), $.onAction(async (e, t) => {
      if (e === "open-bookmark") {
        const o = t || this.editingItem;
        if (!o) return;
        o.isFolder ? this.openBookmarkPanel(o.id) : o.url && (typeof chrome < "u" && chrome.tabs?.create ? chrome.tabs.create({ url: o.url, active: !0 }) : window.open(o.url, "_blank")), $.closeMenu();
      } else e === "save-rename" ? await this.saveBookmarkRename(t?.newTitle) : e === "save-note" ? await this.saveBookmarkNote(t?.note) : e === "delete-bookmark" && await this.deleteBookmarkFromContextMenu();
    });
  }
}
const U = new Qe(), yt = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  BOOKMARK_PANEL_PINNED_KEY: ze,
  BookmarksService: Qe,
  bookmarksService: U
}, Symbol.toStringTag, { value: "Module" })), T = {
  searchProviders: we(/* @__PURE__ */ new Map()),
  menuProviders: we(/* @__PURE__ */ new Map())
};
function St(r, e, t) {
  return new Promise((o) => {
    const s = new AbortController();
    let i = !1, c;
    const l = (m = []) => {
      i || (i = !0, clearTimeout(c), t?.removeEventListener("abort", a), o(m), s.abort());
    }, a = () => l();
    if (t?.aborted) {
      l();
      return;
    }
    t?.addEventListener("abort", a, { once: !0 }), c = setTimeout(a, 1500), Promise.resolve().then(() => i ? [] : r.provideSuggestions(e, s.signal)).then((m) => {
      if (i) return;
      const h = [];
      for (const f of Array.isArray(m) ? m.slice(0, 10) : [])
        if (!(!f || typeof f.title != "string" || typeof f.url != "string"))
          try {
            const u = new URL(f.url);
            if (!["http:", "https:"].includes(u.protocol) || u.username || u.password) continue;
            h.push({
              id: JSON.stringify(["plugin", r.id, h.length]),
              title: f.title.slice(0, 200),
              url: u.href,
              meta: typeof f.meta == "string" ? f.meta.slice(0, 300) : r.name,
              badge: { text: r.name }
            });
          } catch {
          }
      l(h);
    }).catch(() => l());
  });
}
const vt = {
  // --- A. 搜索挂载槽 (Search Slot) ---
  registerSearchProvider(r) {
    if (!r.id.trim() || typeof r.provideSuggestions != "function") throw new Error("搜索提供者 ID 和函数不能为空");
    const e = { ...r };
    return T.searchProviders.set(r.id, e), () => {
      T.searchProviders.get(r.id) === e && T.searchProviders.delete(r.id);
    };
  },
  unregisterSearchProvider(r) {
    T.searchProviders.delete(r);
  },
  /** 聚合调用所有插件注册的搜索建议提供者 */
  async querySearchProviders(r, e) {
    const t = r.trim();
    if (!t) return [];
    const o = [...T.searchProviders.values()].sort((i, c) => (i.priority ?? 100) - (c.priority ?? 100)), s = await Promise.all(o.map(
      (i) => St(i, t, e)
    ));
    return e?.aborted ? [] : s.flatMap(
      (i, c) => T.searchProviders.get(o[c].id) === o[c] ? i : []
    ).slice(0, 40);
  },
  // --- B. 右键菜单挂载槽 (Context Menu Slot) ---
  registerMenuProvider(r) {
    if (!r.id.trim()) throw new Error("菜单提供者 ID 不能为空");
    const e = /* @__PURE__ */ new Set();
    for (const o of r.actions) {
      if (!o.id.trim() || e.has(o.id) || typeof o.execute != "function") throw new Error("菜单动作 ID 不能为空或重复，且须提供执行函数");
      e.add(o.id);
    }
    const t = { ...r, actions: r.actions.map((o) => ({ ...o })) };
    return T.menuProviders.set(r.id, t), () => {
      T.menuProviders.get(r.id) === t && T.menuProviders.delete(r.id);
    };
  },
  unregisterMenuProvider(r) {
    T.menuProviders.delete(r);
  },
  /** 获取适用于指定目标的插件右键菜单动作 */
  getMenuActionsForTarget(r) {
    const e = [];
    for (const t of T.menuProviders.values())
      for (const o of t.actions) {
        const s = o.targetKind || "all";
        if (s === "all" || s === r.kind) {
          const i = () => T.menuProviders.get(t.id) === t;
          e.push({
            ...o,
            id: JSON.stringify([t.id, o.id]),
            disabled: (c) => {
              if (!i()) return !0;
              try {
                return !!o.disabled?.({ ...c, source: r.source });
              } catch {
                return !0;
              }
            },
            execute: (c) => {
              const l = { ...c, source: r.source };
              if (!(!i() || o.disabled?.(l)))
                return o.execute(l);
            }
          });
        }
      }
    return e;
  }
};
function oe(r) {
  try {
    const e = new URL(r.trim());
    return !["http:", "https:", "ftp:", "file:", "chrome:", "edge:", "about:"].includes(e.protocol) || e.username || e.password ? "" : e.href;
  } catch {
    return "";
  }
}
function Bt(r, e, t) {
  const o = lt(r, e, t);
  if (typeof o == "number" && o > 0) return o;
  const s = (u) => u.normalize("NFKC").toLowerCase().trim(), i = s(r), c = s(e), l = s(t);
  if (!i) return 0;
  const a = c === i ? 100 : c.startsWith(i) ? 85 : c.includes(i) ? 70 : 0;
  let m = "";
  try {
    m = new URL(t).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
  }
  const h = m === i ? 95 : m.startsWith(i) ? 80 : l.includes(i) ? 60 : 0;
  if (a || h) return Math.max(a, h);
  const f = i.split(/\s+/).filter(Boolean);
  return f.length > 1 && f.every((u) => c.includes(u)) ? 55 : f.length > 1 && f.every((u) => (c + " " + l).includes(u)) ? 45 : 0;
}
function Ct(r, e, t = 40) {
  const o = /* @__PURE__ */ new Map();
  for (const s of e) {
    const { item: i } = s, c = i.url ? oe(i.url) : s.source === "plugin" ? "plugin:" + i.id : "";
    if (!c) continue;
    const l = Bt(r, i.title || "", i.url || "") || (s.fuzzyMatch ? 15 : 0);
    if (!l) continue;
    const a = o.get(c);
    a ? (a.sources.add(s.source), a.visitedAt = Math.max(a.visitedAt, s.visitedAt || 0), a.score = Math.max(a.score, l), a.candidate.source === "history" && s.source !== "history" && (a.candidate = s), s.item.bookmarkId && !a.candidate.item.bookmarkId && (a.candidate.item.bookmarkId = s.item.bookmarkId)) : o.set(c, { candidate: s, score: l, visitedAt: s.visitedAt || 0, sources: /* @__PURE__ */ new Set([s.source]), order: o.size });
  }
  return [...o.values()].sort((s, i) => i.score - s.score || i.visitedAt - s.visitedAt || s.order - i.order).slice(0, t).map(({ candidate: s, sources: i }) => {
    const c = [i.has("bookmark") ? "书签" : "", i.has("history") ? "历史" : ""].filter(Boolean);
    return {
      ...s.item,
      badge: c.length ? { ...s.item.badge, text: c.join(" · ") } : s.item.badge,
      sources: Array.from(i),
      bookmarkId: s.item.bookmarkId
    };
  });
}
const je = "tab-project:quick-workspace-search", ve = "tab-project:quick-workspace-search:v1";
function Be(r) {
  if (!r || !["bilibili", "github", "netease"].includes(r.target) || typeof r.keyword != "string") return null;
  const e = r.keyword.trim();
  if (!e || e.length > 1024) return null;
  const t = { target: r.target, keyword: e };
  return r.target === "github" && ["exact", "fuzzy", "topic", "smart"].includes(r.githubRule) && (t.githubRule = r.githubRule), t;
}
function De() {
  return typeof location < "u" && location.pathname.endsWith("/newtab-search.html");
}
async function Mt(r) {
  const e = Be(r);
  if (!e) throw new Error("搜索内容无效或过长。");
  const t = chrome.runtime.getURL("newtab.html");
  let o = [];
  try {
    o = await chrome.tabs.query({});
  } catch {
  }
  const s = o.filter((i) => Number.isInteger(i.id) && typeof i.url == "string" && i.url.split(/[?#]/, 1)[0] === t).sort((i, c) => (c.lastAccessed || 0) - (i.lastAccessed || 0));
  for (const i of s) {
    const c = Date.now() + 1500;
    let l;
    try {
      l = await Promise.race([
        chrome.runtime.sendMessage({ type: je, targetTabId: i.id, expires: c, request: e }),
        new Promise((a) => setTimeout(() => a(null), 1500))
      ]);
    } catch {
    }
    if (l?.ok === !0) {
      try {
        i.windowId != null && await chrome.windows.update(i.windowId, { focused: !0 }), await chrome.tabs.update(i.id, { active: !0 });
      } catch {
        throw new Error("搜索已发送到主标签页，但未能切换过去；请手动打开主标签页查看。");
      }
      return;
    }
  }
  try {
    sessionStorage.setItem(ve, JSON.stringify({ request: e, expires: Date.now() + 6e4 }));
  } catch {
    throw new Error("无法保存搜索请求，请先打开主标签页重试。");
  }
  location.assign(t);
}
function no(r) {
  let e = !0;
  const t = (o, s, i) => {
    if (o?.type !== je || s?.id !== chrome.runtime.id || typeof s?.url != "string" || s.url.split(/[?#]/, 1)[0] !== chrome.runtime.getURL("newtab-search.html")) return;
    const c = Be(o.request);
    if (!(!c || !Number.isInteger(o.targetTabId) || typeof o.expires != "number" || o.expires <= Date.now() || o.expires > Date.now() + 5e3))
      return chrome.tabs.getCurrent().then((l) => {
        !e || l?.id !== o.targetTabId || Date.now() >= o.expires || (r(c), i({ ok: !0 }));
      }).catch(() => {
      }), !0;
  };
  chrome.runtime.onMessage.addListener(t);
  try {
    const o = sessionStorage.getItem(ve);
    if (o) {
      sessionStorage.removeItem(ve);
      const s = JSON.parse(o), i = Be(s?.request);
      i && typeof s.expires == "number" && s.expires > Date.now() && s.expires <= Date.now() + 6e4 && r(i);
    }
  } catch {
  }
  return () => {
    e = !1, chrome.runtime.onMessage.removeListener(t);
  };
}
function He(r) {
  const e = r.trim();
  if (!e) return !1;
  if (typeof chrome < "u" && typeof chrome.search?.query == "function")
    try {
      const t = chrome.search.query({ text: e, disposition: "NEW_TAB" });
      return t && typeof t.catch == "function" && t.catch((o) => {
        console.warn("[BrowserSearch] chrome.search.query failed:", o);
      }), !0;
    } catch (t) {
      console.warn("[BrowserSearch] chrome.search.query error:", t);
    }
  return !1;
}
const Ve = "logicweaverLauncherSearchMode", We = ["web", "bilibili", "github", "netease", "qcc"], Oe = [
  {
    id: "slash_bm",
    title: "/bm [关键词]",
    meta: "限定范围：仅在浏览器书签中快速查找",
    type: "slash-command",
    rawCommand: "/bm ",
    badge: { className: "badge-bookmark", text: "书签限定", icon: "🔖" }
  }
], be = "logicweaver_search_click_history";
class z {
  constructor() {
    this.currentMode = "web", this.suggestionEpoch = 0, this.suggestTimer = 0, this.abortController = null, this.biliRecCache = [], this.clickHistory = [], this.initHistory(), this.initMode(), this.bindController();
  }
  get webScope() {
    const e = n.query.trim();
    return /^\/bm[\s:]/i.test(e) ? "bookmarks" : "all";
  }
  static getInstance() {
    return z.instance || (z.instance = new z()), z.instance;
  }
  isSearchQueryUrl(e, t) {
    if (!e) return !1;
    try {
      const o = new URL(e), s = o.hostname.toLowerCase(), i = o.pathname.toLowerCase();
      if (s.includes("qcc.com") && i.includes("/search") || s.includes("bing.com") && i.includes("/search") || s.includes("google.com") && i.includes("/search") || s.includes("baidu.com") && (i.includes("/s") || i.includes("/search")) || s.includes("tianyancha.com") && i.includes("/search") || s.includes("aiqicha.baidu.com") && i.includes("/s"))
        return !0;
    } catch {
    }
    return !!(t && (/^在\s*(企查查|天眼查|爱企查|Bing|百度|Google)\s*搜索/i.test(t) || /^Bing\s*搜索/i.test(t)));
  }
  initHistory() {
    if (typeof localStorage < "u")
      try {
        const e = localStorage.getItem(be);
        if (e) {
          const t = JSON.parse(e);
          Array.isArray(t) && (this.clickHistory = t.filter((o) => o && typeof o.url == "string" && typeof o.title == "string" && oe(o.url) && Number.isFinite(o.visitedAt) && !this.isSearchQueryUrl(o.url, o.title)).sort((o, s) => s.visitedAt - o.visitedAt).slice(0, 30), this.clickHistory.length !== t.length && localStorage.setItem(be, JSON.stringify(this.clickHistory)));
        }
      } catch {
      }
  }
  recordSearchClick(e) {
    if (!e.url || !oe(e.url)) return;
    const t = e.url.trim();
    if (this.isSearchQueryUrl(t, e.title))
      return;
    this.clickHistory = this.clickHistory.filter((i) => i.url !== t);
    let o = "web";
    const s = e.badge?.text || "";
    if (s.includes("书签") ? o = "bookmark" : s.includes("提炼") && (o = "history"), this.clickHistory.unshift({
      url: t,
      title: e.title || t,
      iconSrc: e.iconSrc,
      sourceType: o,
      visitedAt: Date.now()
    }), this.clickHistory.length > 30 && (this.clickHistory = this.clickHistory.slice(0, 30)), typeof localStorage < "u")
      try {
        localStorage.setItem(be, JSON.stringify(this.clickHistory));
      } catch {
      }
  }
  initMode() {
    if (typeof localStorage < "u") {
      const e = localStorage.getItem(Ve);
      e && We.includes(e) && (this.currentMode = e);
    }
    d.setMode(this.currentMode);
  }
  bindController() {
    d.setCycleModeAction(() => this.cycleMode()), d.setQueryAction((e) => this.scheduleSuggestions(e)), d.setClearAction(() => this.clearSuggestions()), d.setSubmitAction((e) => this.submit(e)), d.setFocusAction(() => this.handleFocus()), d.setSuggestionClickAction((e) => this.handleSuggestionClick(e));
  }
  getMode() {
    return this.currentMode;
  }
  setMode(e) {
    !ee.value.find((o) => o.id === e && o.enabled) && !We.includes(e) && (e = Te.value[0]?.id || "web"), this.currentMode = e, typeof localStorage < "u" && localStorage.setItem(Ve, e), d.setMode(e), n.query.trim() ? this.scheduleSuggestions(n.query) : this.clearSuggestions();
  }
  cycleMode() {
    const e = Te.value;
    if (!e || e.length === 0) return;
    const t = e.findIndex((s) => s.id === this.currentMode), o = e[(t + 1) % e.length] || e[0];
    this.setMode(o.id);
  }
  scheduleSuggestions(e) {
    clearTimeout(this.suggestTimer), this.abortController?.abort(), ++this.suggestionEpoch;
    const t = e.trim();
    if (!t) {
      this.clearSuggestions(), this.currentMode === "web" && this.loadWebRecentRecommendations();
      return;
    }
    d.setSuggestions([]), this.suggestTimer = window.setTimeout(() => {
      this.fetchSuggestions(t);
    }, 180);
  }
  handleFocus() {
    if (n.query.trim()) {
      this.currentMode === "web" && this.scheduleSuggestions(n.query);
      return;
    }
    n.query.trim() || (this.currentMode === "web" ? this.loadWebRecentRecommendations(!0) : this.currentMode === "bilibili" ? this.loadBilibiliRecommendations(!0) : this.currentMode === "github" ? this.loadGithubRecentRecommendations(!0) : this.currentMode === "netease" ? this.loadNeteaseRecentRecommendations(!0) : this.currentMode === "qcc" && this.loadQccRecommendations(!0));
  }
  clearSuggestions() {
    clearTimeout(this.suggestTimer), ++this.suggestionEpoch, this.abortController?.abort(), d.setSuggestions([]);
  }
  async loadWebRecentRecommendations(e = !1) {
    if (this.currentMode !== "web" || n.query.trim()) return;
    this.initHistory();
    const t = /* @__PURE__ */ new Set(), o = this.clickHistory.flatMap((s) => {
      const i = oe(s.url);
      return !i || t.has(i) ? [] : (t.add(i), [{
        id: `hist_${encodeURIComponent(i)}`,
        title: s.title,
        meta: s.url,
        url: s.url,
        iconSrc: typeof s.iconSrc == "string" ? s.iconSrc : void 0,
        badge: {
          className: s.sourceType === "bookmark" ? "badge-bookmark" : "badge-bing",
          text: s.sourceType === "bookmark" ? "历史书签" : "历史访问",
          icon: "🕒"
        }
      }]);
    }).slice(0, 10);
    d.setSuggestions(o);
  }
  async loadNeteaseRecentRecommendations(e = !1) {
    const t = this.suggestionEpoch;
    let o = $e.getRecentSongs();
    if (!o.length)
      try {
        o = await $e.fetchAccountRecentSongs(10);
      } catch {
      }
    if (t !== this.suggestionEpoch || this.currentMode !== "netease" || n.query.trim()) return;
    if (!o.length) {
      this.clearSuggestions();
      return;
    }
    const s = o.slice(0, 10).map((i) => {
      const c = (i.artists || i.ar || []).map((l) => l.name).join(" / ") || "网易云音乐";
      return {
        id: `recent_${i.id}`,
        title: i.name,
        meta: c,
        iconSrc: i.al?.picUrl || i.album?.picUrl || "assets/netease.svg",
        url: `https://music.163.com/#/song?id=${i.id}`,
        type: "netease-play",
        rawSong: i,
        badge: { className: "badge-netease", text: "最近听过", icon: "🎵" }
      };
    });
    t === this.suggestionEpoch && !n.query.trim() && this.currentMode === "netease" && (d.setSuggestions(s), d.setSuggestionsVisible(!0));
  }
  async fetchSuggestions(e) {
    clearTimeout(this.suggestTimer), ++this.suggestionEpoch, this.abortController?.abort(), this.abortController = new AbortController();
    const t = this.abortController.signal;
    try {
      const o = e.trim();
      if (o.startsWith("/") && !o.includes(" ")) {
        const s = o.toLowerCase(), i = Oe.filter((c) => c.rawCommand?.toLowerCase().startsWith(s) || c.title.toLowerCase().startsWith(s));
        d.setSuggestions(i.length > 0 ? i : Oe), d.setSuggestionsVisible(!0);
        return;
      }
      if (o.startsWith("/bm ") || o.startsWith("/bm:")) {
        const s = o.replace(/^\/bm[\s:]*/i, "");
        await this.fetchWebSuggestions(s, t, "bookmarks");
      } else this.currentMode === "bilibili" ? await this.fetchBilibiliSuggestions(e, t) : this.currentMode === "github" ? await this.fetchGithubSuggestions(e, t) : this.currentMode === "netease" ? await this.fetchNeteaseSuggestions(e, t) : this.currentMode === "qcc" ? await this.fetchQccSuggestions(e) : this.currentMode === "web" ? await this.fetchWebSuggestions(e, t) : await this.fetchCustomSlotSuggestions(e, t);
    } catch (o) {
      o.name !== "AbortError" && console.warn("[SearchService] Fetch suggestions error:", o);
    }
  }
  async fetchBilibiliSuggestions(e, t) {
    const o = `https://api.bilibili.com/x/web-interface/search/type?search_type=video&keyword=${encodeURIComponent(e)}&page=1&page_size=10`, i = await (await fetch(o, { signal: t })).json();
    if (t.aborted) return;
    const l = (Array.isArray(i?.data?.result) ? i.data.result : []).slice(0, 8).map((a) => {
      const m = a.bvid || (a.param && String(a.param).startsWith("BV") ? a.param : ""), h = (a.title || "").replace(/<[^>]+>/g, ""), f = String(a.pic || "").replace(/^http:/, "https:"), u = f.startsWith("//") ? `https:${f}` : f;
      return {
        id: m,
        title: h,
        meta: `${a.author || ""} · ${a.play ? a.play + "播放" : ""}`,
        iconSrc: u,
        url: `https://www.bilibili.com/video/${m}`,
        badge: { className: "badge-bilibili", text: "B站", icon: "📺" }
      };
    });
    l.unshift({
      id: `search-${e}`,
      title: `在 B站 搜索 “${e}”`,
      meta: "按 Enter 或点击在插件内搜索视频",
      iconSrc: "assets/bilibili.svg",
      type: "bilibili-search-trigger",
      rawQuery: e
    }), d.setSuggestions(l);
  }
  async loadBilibiliRecommendations(e = !1) {
    const t = this.suggestionEpoch;
    if (this.biliRecCache.length) {
      t === this.suggestionEpoch && !n.query.trim() && this.currentMode === "bilibili" && (d.setSuggestions(this.biliRecCache), d.setSuggestionsVisible(!0));
      return;
    }
    try {
      const s = await (await fetch("https://api.bilibili.com/x/web-interface/index/top/rcmd?fresh_type=3&feed_version=V8&fresh_idx_1h=1&fetch_row=1&fresh_idx=1&brush=1")).json();
      if (s?.code === 0 && Array.isArray(s?.data?.item)) {
        const i = s.data.item.slice(0, 6).map((c) => {
          const l = c.bvid || "", a = String(c.pic || "").replace(/^http:/, "https:"), m = a.startsWith("//") ? `https:${a}` : a, h = c.owner?.name || "";
          return {
            id: l,
            title: c.title || "",
            meta: `${h} · 推荐视频`,
            iconSrc: m,
            url: `https://www.bilibili.com/video/${l}`,
            badge: { className: "badge-bilibili", text: "B站", icon: "📺" }
          };
        });
        this.biliRecCache = i, t === this.suggestionEpoch && !n.query.trim() && this.currentMode === "bilibili" && (d.setSuggestions(i), d.setSuggestionsVisible(!0));
      }
    } catch {
    }
  }
  async getLocalGithubRepos() {
    if (typeof chrome < "u" && chrome.storage?.local)
      try {
        const t = (await chrome.storage.local.get(["ghStarredCache"]))?.ghStarredCache;
        if (t?.pages && typeof t.pages == "object") {
          const o = [];
          return Object.values(t.pages).forEach((s) => {
            Array.isArray(s) && o.push(...s);
          }), o;
        }
      } catch {
      }
    return [];
  }
  async loadGithubRecentRecommendations(e = !1) {
    const t = this.suggestionEpoch, o = await this.getLocalGithubRepos();
    if (t !== this.suggestionEpoch || this.currentMode !== "github" || n.query.trim()) return;
    if (!o.length) {
      this.clearSuggestions();
      return;
    }
    const s = o.slice(0, 8).map((i) => ({
      id: `gh-rec-${i.id || i.name}`,
      title: i.full_name || i.name,
      meta: `${i.description || "已星标仓库"} · ⭐ ${ne(i.stargazers_count || 0)}${i.language ? " · " + i.language : ""}`,
      iconSrc: i.owner?.avatar_url || "assets/nav-github.svg",
      url: i.html_url || `https://github.com/${i.full_name || i.name}`,
      badge: { className: "badge-github", text: "星标项目", icon: "★" }
    }));
    d.setSuggestions(s), d.setSuggestionsVisible(!0);
  }
  async fetchGithubSuggestions(e, t) {
    const o = await this.getLocalGithubRepos();
    if (t.aborted) return;
    const s = e.trim().toLowerCase(), c = o.filter((u) => (u.name || u.full_name || "").toLowerCase().includes(s) || (u.description || "").toLowerCase().includes(s)).slice(0, 6).map((u) => ({
      id: String(u.id || u.name),
      title: u.full_name || u.name,
      meta: `${u.description || "已星标仓库"} · ⭐ ${ne(u.stargazers_count || 0)}`,
      iconSrc: u.owner?.avatar_url || "assets/nav-github.svg",
      url: u.html_url || `https://github.com/${u.full_name || u.name}`,
      badge: { className: "badge-github", text: "已星标", icon: "★" }
    })), l = te(), a = { exact: "精确", fuzzy: "模糊", topic: "标签", smart: "智能" }, m = { exact: "🎯", fuzzy: "🌊", topic: "🏷️", smart: "✨" }, h = a[l] || "精确", f = m[l] || "🎯";
    c.unshift({
      id: `gh-search-${e}`,
      title: `在 GitHub 搜索 “${e}”`,
      meta: "按 Enter 或点击在插件内搜索仓库",
      iconSrc: "assets/nav-github.svg",
      type: "github-search-trigger",
      rawQuery: e,
      badge: { className: "badge-github", text: h, icon: f }
    }), t.aborted || d.setSuggestions(c);
  }
  async searchGithubOnline(e) {
    const t = e.trim();
    if (!t) return;
    this.abortController?.abort();
    const o = new AbortController();
    this.abortController = o;
    const s = ++this.suggestionEpoch, i = this.currentMode, c = () => !o.signal.aborted && this.abortController === o && s === this.suggestionEpoch && i === this.currentMode && n.query.trim() === t, l = te(), a = { exact: "精确", fuzzy: "模糊", topic: "标签", smart: "智能" }, m = { exact: "🎯", fuzzy: "🌊", topic: "🏷️", smart: "✨" }, h = a[l] || "精确", f = m[l] || "🎯";
    d.setSuggestions([
      {
        id: "gh-search-loading",
        title: `正在以「${h}」模式搜索 GitHub 仓库…`,
        meta: `关键词：“${t}”，请稍候…`,
        iconSrc: "assets/nav-github.svg",
        badge: { className: "badge-github", text: "搜索中", icon: "⏳" }
      }
    ]), d.setSuggestionsVisible(!0);
    let u = t;
    if (l === "exact")
      u = `"${t}" in:name,description`;
    else if (l === "topic")
      u = `topic:${t.replace(/\s+/g, "-")}`;
    else if (l === "smart") {
      const y = ut[t.toLowerCase()] || [];
      y.length > 0 && (u = `${t} ${y.slice(0, 3).join(" OR ")}`);
    }
    try {
      const y = await mt(o.signal);
      if (!c()) return;
      const { data: E } = await gt(`/search/repositories?q=${encodeURIComponent(u)}&sort=stars&order=desc&per_page=10`, { headers: y, signal: o.signal, maxBytes: 1024 * 1024 });
      if (!c()) return;
      if (!Array.isArray(E?.items)) throw new _e("format", "GitHub 搜索响应格式异常，没有当作空结果。");
      const I = E.items;
      if (!I.length) {
        d.setSuggestions([
          {
            id: `gh-empty-${t}`,
            title: `未找到与 “${t}” 相关的 GitHub 仓库`,
            meta: "可点击切换右侧规则（精确/模糊/标签/智能）或按 Enter 网页直达",
            iconSrc: "assets/nav-github.svg",
            url: `https://github.com/search?q=${encodeURIComponent(t)}`,
            badge: { className: "badge-github", text: "无结果", icon: "∅" }
          }
        ]);
        return;
      }
      const q = I.map((P) => ({
        id: `gh-online-${P.id}`,
        title: P.full_name || P.name,
        meta: `${P.description || "暂无描述"} · ⭐ ${ne(P.stargazers_count || 0)}${P.language ? " · " + P.language : ""}`,
        iconSrc: P.owner?.avatar_url || "assets/nav-github.svg",
        url: P.html_url || `https://github.com/${P.full_name || P.name}`,
        badge: { className: "badge-github", text: h, icon: f }
      }));
      q.unshift({
        id: `gh-header-${t}`,
        title: `GitHub「${h}」搜索结果 (${I.length} 个)`,
        meta: "点击仓库条目直接访问 · 回车可在 GitHub 网页完整查看",
        iconSrc: "assets/nav-github.svg",
        url: `https://github.com/search?q=${encodeURIComponent(t)}`,
        badge: { className: "badge-github", text: "回车直达", icon: "↵" }
      }), d.setSuggestions(q), d.setSuggestionsVisible(!0);
    } catch (y) {
      if (!c()) return;
      d.setSuggestions([
        {
          id: `gh-error-${t}`,
          title: `GitHub 检索失败：${y instanceof _e ? y.message : "响应处理异常"}`,
          meta: "请按具体错误检查账号、权限或网络；按 Enter 可直接跳转网页版搜索",
          iconSrc: "assets/nav-github.svg",
          url: `https://github.com/search?q=${encodeURIComponent(t)}`,
          badge: { className: "badge-github", text: "网页重试", icon: "⚠" }
        }
      ]), d.setSuggestionsVisible(!0);
    }
  }
  async fetchNeteaseSuggestions(e, t) {
    try {
      const o = `https://music.163.com/api/search/get/web?csrf_token=&hlpretag=&hlposttag=&s=${encodeURIComponent(e)}&type=1&offset=0&total=true&limit=8`, i = await (await fetch(o, { signal: t })).json();
      if (t.aborted) return;
      const l = (i.result?.songs || []).map((a) => ({
        id: `ne_${a.id}`,
        title: a.name,
        meta: (a.artists || []).map((m) => m.name).join(" / ") || "网易云音乐",
        iconSrc: "assets/netease.svg",
        type: "netease-search-trigger",
        rawQuery: a.name,
        badge: { className: "badge-netease", text: "网易云", icon: "🎵" }
      }));
      l.unshift({
        id: `ne-search-${e}`,
        title: `在 网易云音乐 搜索 “${e}”`,
        meta: "按 Enter 或点击在网易云插件内搜索",
        iconSrc: "assets/netease.svg",
        type: "netease-search-trigger",
        rawQuery: e
      }), d.setSuggestions(l);
    } catch {
    }
  }
  async fetchWebSuggestions(e, t, o = "all") {
    if (!e.trim() || t.aborted) return;
    const s = [], i = (a) => {
      try {
        return chrome.runtime.getURL(`_favicon/?pageUrl=${encodeURIComponent(a)}&size=32`);
      } catch {
        return;
      }
    }, c = () => {
      if (t.aborted) return;
      const a = Ct(e, s);
      o === "all" && a.push({
        id: `browser-search-${e}`,
        title: `网页搜索 “${e}”`,
        meta: "按 Enter 使用浏览器默认搜索引擎检索",
        type: "browser-search",
        rawQuery: e,
        badge: { className: "badge-bing", text: "网页搜索", icon: "⌕" }
      }), d.setSuggestions(a);
    };
    if (o === "all") {
      this.initHistory();
      for (const a of this.clickHistory) s.push({
        source: "history",
        visitedAt: a.visitedAt,
        item: {
          id: `hist_${encodeURIComponent(a.url)}`,
          title: a.title,
          meta: a.url,
          url: a.url,
          iconSrc: typeof a.iconSrc == "string" ? a.iconSrc : i(a.url),
          badge: { className: "badge-bing", text: "历史", icon: "🕒" }
        }
      });
    }
    if (c(), (o === "all" || o === "bookmarks") && typeof chrome < "u" && chrome.bookmarks?.search)
      try {
        let a = await U.searchBookmarksViaWorker(e, 100, t);
        if (t.aborted || (a === null && (a = await chrome.bookmarks.search(e)), t.aborted)) return;
        const m = await U.getIgnoredFolders();
        if (await U.ensureBookmarkData(), t.aborted) return;
        const h = U.getBookmarkFolderMap();
        for (const f of a || [])
          !f.url || U.isBookmarkIgnored(f, m, h) || s.push({ source: "bookmark", fuzzyMatch: !0, item: {
            id: `bm_${f.id}`,
            title: f.title || f.url,
            meta: f.url,
            url: f.url,
            bookmarkId: String(f.id),
            iconSrc: i(f.url),
            badge: { className: "badge-bookmark", text: "书签", icon: "🔖" }
          } });
      } catch {
      }
    if (t.aborted || (c(), o !== "all")) return;
    const l = await vt.querySearchProviders(e, t);
    if (!t.aborted) {
      for (const a of l) s.push({ item: a, source: "plugin", fuzzyMatch: !0 });
      l.length && c();
    }
  }
  async loadQccRecommendations(e = !1) {
    const t = [
      {
        id: "qcc-hot-1",
        title: "查知名科技企业（腾讯、阿里、字节…）",
        meta: "输入企业名称按回车直接进入企查查",
        iconSrc: "",
        url: "https://www.qcc.com/",
        badge: { className: "badge-qcc", text: "企查查", icon: "🏢" }
      },
      {
        id: "qcc-hot-2",
        title: "查法定代表人 / 股东高管",
        meta: "直接输入人名 + 公司名组合查询",
        iconSrc: "",
        url: "https://www.qcc.com/",
        badge: { className: "badge-qcc", text: "查老板", icon: "👤" }
      },
      {
        id: "qcc-hot-3",
        title: "查企业统一社会信用代码 / 税号",
        meta: "输入 18 位信用代码精准验真",
        iconSrc: "",
        url: "https://www.qcc.com/",
        badge: { className: "badge-qcc", text: "查税号", icon: "📄" }
      }
    ];
    (e || !n.query.trim() && this.currentMode === "qcc") && (d.setSuggestions(t), d.setSuggestionsVisible(!0));
  }
  async fetchQccSuggestions(e) {
    const t = e.trim();
    if (!t) {
      d.setSuggestions([]);
      return;
    }
    const o = [
      {
        id: `qcc-${t}`,
        title: `在 企查查 搜索 “${t}”`,
        meta: "按 Enter 或点击直达企查查企业结果",
        url: `https://www.qcc.com/web/search?key=${encodeURIComponent(t)}`,
        badge: { className: "badge-qcc", text: "企查查", icon: "🏢" }
      },
      {
        id: `tyc-${t}`,
        title: `在 天眼查 搜索 “${t}”`,
        meta: "天眼查企业商业征信与工商档案",
        url: `https://www.tianyancha.com/search?key=${encodeURIComponent(t)}`,
        badge: { className: "badge-tyc", text: "天眼查", icon: "👁️" }
      },
      {
        id: `aqc-${t}`,
        title: `在 爱企查 搜索 “${t}”`,
        meta: "百度爱企查免费基础工商信息查询",
        url: `https://aiqicha.baidu.com/s?q=${encodeURIComponent(t)}`,
        badge: { className: "badge-aqc", text: "爱企查", icon: "🔍" }
      }
    ];
    d.setSuggestions(o);
  }
  async fetchCustomSlotSuggestions(e, t) {
    const o = e.trim();
    if (!o) {
      d.setSuggestions([]);
      return;
    }
    const s = ee.value.find((c) => c.id === this.currentMode);
    if (!s) {
      await this.fetchWebSuggestions(e, t);
      return;
    }
    const i = [];
    if (i.push({
      id: `${s.id}-${o}`,
      title: `在 ${s.name} 搜索 “${o}”`,
      meta: "按 Enter 或点击在新标签页立即检索",
      iconSrc: s.iconType === "svg" ? s.iconValue : void 0,
      url: ie(s, o),
      badge: {
        className: "badge-custom",
        text: s.name,
        icon: s.iconType !== "svg" ? s.iconValue : "⌕"
      }
    }), s.suggestUrl)
      try {
        const c = s.suggestUrl.replace(/\{query\}/g, encodeURIComponent(o)), a = await (await fetch(c, { signal: t })).json();
        if (Array.isArray(a) && Array.isArray(a[1]))
          for (const m of a[1].slice(0, 6))
            typeof m == "string" && m.trim() && i.push({
              id: `${s.id}-sug-${m}`,
              title: m,
              meta: `${s.name} 联想词`,
              url: ie(s, m),
              badge: {
                className: "badge-custom",
                text: s.name,
                icon: "⌕"
              }
            });
      } catch {
      }
    t.aborted || d.setSuggestions(i);
  }
  submit(e) {
    const t = (e !== void 0 ? e : n.query).trim();
    if (t) {
      if (n.suggestions.length > 0 && n.suggestions[0]?.type === "slash-command") {
        this.handleSuggestionClick(n.suggestions[0]);
        return;
      }
      if (this.currentMode === "bilibili" || this.currentMode === "github" || this.currentMode === "netease")
        this.openWorkspaceSearch(this.currentMode, t);
      else if (this.currentMode === "qcc")
        this.openUrl(`https://www.qcc.com/web/search?key=${encodeURIComponent(t)}`);
      else {
        const o = ee.value.find((s) => s.id === this.currentMode);
        if (o && !o.isBuiltin) {
          this.openUrl(ie(o, t));
          return;
        }
        if (this.webScope !== "all" && n.suggestions.length > 0 && n.suggestions[0]?.url) {
          this.openUrl(n.suggestions[0].url);
          return;
        }
        if (/^(https?:\/\/|[a-z0-9-]+\.[a-z]{2,})/i.test(t)) {
          const s = /^https?:\/\//i.test(t) ? t : `https://${t}`;
          this.openUrl(s);
        } else
          He(t);
      }
    }
  }
  handleSuggestionClick(e) {
    if (e.type === "slash-command" && e.rawCommand) {
      d.setQuery(e.rawCommand), d.focus(), this.fetchSuggestions(e.rawCommand);
      return;
    }
    if (e.type === "browser-search" && e.rawQuery) {
      He(e.rawQuery);
      return;
    }
    if (e.type === "open-settings") {
      import("./window-manager.store-C3q1GGxz.js").then((t) => t.j).then(({ windowManagerController: t }) => {
        t.open("settings");
      });
      return;
    }
    if ((e.type === "github-search-trigger" || e.type === "bilibili-search-trigger") && e.rawQuery) {
      this.openWorkspaceSearch(e.type === "github-search-trigger" ? "github" : "bilibili", e.rawQuery);
      return;
    }
    if (e.type === "netease-search-trigger" && e.rawQuery) {
      this.openWorkspaceSearch("netease", e.rawQuery);
      return;
    }
    if (e.type === "netease-play" && e.rawSong) {
      if (De()) {
        this.openWorkspaceSearch("netease", e.title);
        return;
      }
      const t = typeof window < "u" ? window : null;
      if (t?.LogicWeaverHomeMusic?.playNetease) {
        t.LogicWeaverHomeMusic.playNetease(e.rawSong);
        return;
      }
    }
    e.url ? (this.recordSearchClick(e), this.openUrl(e.url)) : this.submit(e.title);
  }
  async openWorkspaceSearch(e, t) {
    if (this.abortController?.abort(), d.setSuggestionsVisible(!1), De()) {
      try {
        await Mt({ target: e, keyword: t, githubRule: e === "github" ? te() : void 0 });
      } catch (s) {
        d.setSuggestions([{ id: "workspace-search-error", title: s instanceof Error ? s.message : "打开插件搜索失败", meta: "请稍后重试", badge: { className: "badge-qcc", text: "提示", icon: "⚠" } }]);
      }
      return;
    }
    if (ft(e, t), e === "netease") {
      const { windowManagerController: s } = await import("./window-manager.store-C3q1GGxz.js").then((i) => i.j);
      s.open("music");
      return;
    }
    const { fullscreenCardsController: o } = await import("./fullscreen-cards.store-BMJAsPu0.js");
    o.enter(e === "github" ? "card-github" : "daily-bilibili");
  }
  openUrl(e) {
    typeof chrome < "u" && chrome.tabs?.create ? chrome.tabs.create({ url: e, active: !0 }) : window.open(e, "_blank");
  }
}
const D = z.getInstance(), ke = {
  nodeId: "",
  url: "",
  timestamp: 0
};
function It(r, e) {
  ke.nodeId = r || "", ke.url = e || "", ke.timestamp = Date.now(), window.dispatchEvent(new CustomEvent("logicweaver:locate-bookmark", {
    detail: { nodeId: r, url: e }
  }));
}
const xt = ["title", "aria-label"], Et = ["src"], At = {
  key: 1,
  "aria-hidden": "true"
}, Rt = ["placeholder", "value"], Pt = ["title"], Ft = ["title", "aria-label"], Tt = ["title"], $t = { class: "gh-search-rule-icon" }, _t = ["title", "aria-label"], qt = ["title", "aria-label"], Nt = ["title", "aria-label", "hidden"], Lt = ["hidden"], Dt = ["onClick", "onContextmenu", "onMouseenter"], Ht = ["src", "referrerpolicy"], Vt = { class: "search-suggestion-main" }, Wt = { class: "search-suggestion-title" }, Ot = {
  key: 0,
  class: "search-suggestion-meta"
}, Ut = ["title", "onClick"], zt = {
  key: 0,
  class: "badge-icon"
}, Qt = { class: "search-suggestion-menu-header" }, jt = { key: 0 }, Gt = /* @__PURE__ */ tt({
  __name: "SearchBox",
  setup(r) {
    const e = N(() => n.mode === "web" ? w("search.web.placeholder") : n.mode === "bilibili" ? w("search.bilibili.placeholder") : n.mode === "github" ? w("search.github.placeholder") : n.mode === "netease" ? w("search.netease.placeholder") : n.mode === "qcc" ? w("search.qcc.placeholder") : n.placeholder), t = H(te()), o = N(() => n.hasQuery ? /^\/bm[\s:]/i.test(n.query.trim()) ? w("search.status.bookmarks") : w("search.status.all") : w("search.status.history")), s = N(() => [
      { id: "exact", icon: "🎯", name: w("search.rule.exact"), desc: w("search.rule.exactDesc") },
      { id: "fuzzy", icon: "🔍", name: w("search.rule.fuzzy"), desc: w("search.rule.fuzzyDesc") },
      { id: "topic", icon: "🏷️", name: w("search.rule.topic"), desc: w("search.rule.topicDesc") },
      { id: "smart", icon: "✨", name: w("search.rule.smart"), desc: w("search.rule.smartDesc") }
    ]), i = N(() => s.value.find((g) => g.id === t.value) || s.value[0]);
    function c(g) {
      g.preventDefault(), g.stopPropagation();
      const k = ht();
      t.value = k, d.update({
        placeholder: w("search.placeholder.gh", { rule: i.value.name })
      }), n.query && D.scheduleSuggestions(n.query);
    }
    const l = N(() => n.mode === "netease" && n.isSuggestionsVisible && n.suggestions.length > 0), a = N(() => n.mode === "bilibili" && n.isSuggestionsVisible && n.suggestions.length > 0), m = N(() => n.mode === "qcc" && n.isSuggestionsVisible && n.suggestions.length > 0);
    function h(g) {
      g.preventDefault(), m.value ? d.setSuggestionsVisible(!1) : (n.query && d.setQuery(""), D.loadQccRecommendations(!0));
    }
    function f(g) {
      g.preventDefault(), d.cycleMode();
    }
    function u(g) {
      const k = g.target;
      d.setQuery(k.value);
    }
    function y(g) {
      g.preventDefault(), d.clear();
    }
    function E() {
      d.submit();
    }
    function I() {
      D.handleFocus();
    }
    function q() {
      n.isSuggestionsVisible || D.handleFocus();
    }
    function P(g) {
      g.preventDefault(), l.value ? d.setSuggestionsVisible(!1) : (n.query && d.setQuery(""), D.loadNeteaseRecentRecommendations(!0));
    }
    function Ge(g) {
      g.preventDefault(), a.value ? d.setSuggestionsVisible(!1) : (n.query && d.setQuery(""), D.loadBilibiliRecommendations(!0));
    }
    const Me = H(null), A = H(-1);
    ye(() => n.suggestions, () => {
      A.value = -1;
    }), ye(() => n.isSuggestionsVisible, (g) => {
      g || (A.value = -1);
    });
    function Ke(g) {
      if (!at(g)) {
        if (!n.isSuggestionsVisible || !n.suggestions.length) {
          g.key === "Enter" && E();
          return;
        }
        g.key === "ArrowDown" ? (g.preventDefault(), A.value < n.suggestions.length - 1 ? A.value++ : A.value = 0, Ie()) : g.key === "ArrowUp" ? (g.preventDefault(), A.value > 0 ? A.value-- : A.value = n.suggestions.length - 1, Ie()) : g.key === "Enter" ? A.value >= 0 && A.value < n.suggestions.length ? (g.preventDefault(), K(n.suggestions[A.value])) : E() : g.key === "Escape" && d.setSuggestionsVisible(!1);
      }
    }
    function Ie() {
      const g = document.getElementById("search-suggestions");
      if (!g) return;
      const S = g.querySelectorAll(".search-suggestion")[A.value];
      S && S.scrollIntoView({ block: "nearest" });
    }
    const _ = H(null), V = H(!1), xe = H({ x: 0, y: 0 }), { menuRef: Ye, style: Je } = pt({
      visible: () => V.value,
      anchor: () => xe.value,
      dismiss: () => {
        V.value = !1;
      }
    });
    function Xe(g, k) {
      k.preventDefault(), k.stopPropagation(), _.value = g, xe.value = { x: k.clientX, y: k.clientY }, V.value = !0;
    }
    const Ze = N(() => _.value ? !!(_.value.bookmarkId || _.value.badge?.text?.includes("书签")) : !1);
    async function Ee(g) {
      const k = g && "id" in g ? g : _.value;
      V.value = !1, k && (d.setSuggestionsVisible(!1), It(k.bookmarkId, k.url));
    }
    function et(g) {
      g.bookmarkId || g.badge?.text?.includes("书签") ? Ee(g) : K(g);
    }
    function K(g) {
      V.value = !1, d.onSuggestionClick(g);
    }
    function Ae(g) {
      g.target?.closest("#search") || d.setSuggestionsVisible(!1);
    }
    return ot(() => {
      document.addEventListener("click", Ae), d.setFocusAction(() => {
        Me.value?.focus(), D.handleFocus();
      }), dt();
    }), rt(() => {
      document.removeEventListener("click", Ae);
    }), (g, k) => (C(), M(Pe, null, [
      v("button", {
        id: "search-mode-toggle",
        class: "s-icon",
        type: "button",
        title: b(n).toggleTitle,
        "aria-label": b(n).toggleAriaLabel,
        style: Fe(b(n).modeColor ? { color: b(n).modeColor } : {}),
        onClick: f
      }, [
        b(n).modeIconSrc ? (C(), M("img", {
          key: 0,
          src: b(n).modeIconSrc,
          alt: "",
          style: { width: "19px", height: "19px", display: "block" }
        }, null, 8, Et)) : (C(), M("span", At, R(b(n).modeIconText || "⌕"), 1))
      ], 12, xt),
      v("input", {
        id: "search-input",
        ref_key: "inputRef",
        ref: Me,
        placeholder: e.value,
        value: b(n).query,
        autocomplete: "off",
        "aria-autocomplete": "list",
        "aria-controls": "search-suggestions",
        onInput: u,
        onFocus: I,
        onClick: q,
        onKeydown: Ke
      }, null, 40, Rt),
      b(n).mode === "web" ? (C(), M("span", {
        key: 0,
        class: "search-web-status",
        title: b(n).hasQuery ? b(w)("search.webStatus.query") : b(w)("search.webStatus.idle")
      }, R(o.value), 9, Pt)) : F("", !0),
      b(n).mode === "netease" ? (C(), M("button", {
        key: 1,
        id: "search-netease-history-btn",
        class: W(["search-history-btn", { active: l.value }]),
        type: "button",
        title: b(w)("search.historyBtnTip"),
        "aria-label": b(w)("search.historyBtn"),
        onClick: P
      }, [
        k[4] || (k[4] = v("svg", {
          class: "search-history-icon",
          viewBox: "0 0 24 24",
          width: "13",
          height: "13",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round"
        }, [
          v("circle", {
            cx: "12",
            cy: "12",
            r: "10"
          }),
          v("polyline", { points: "12 6 12 12 16 14" })
        ], -1)),
        v("span", null, R(b(w)("search.historyBtn")), 1)
      ], 10, Ft)) : F("", !0),
      b(n).mode === "github" ? (C(), M("button", {
        key: 2,
        id: "search-github-rule-btn",
        class: W(["search-history-btn search-gh-rule-btn", `rule-${i.value.id}`]),
        type: "button",
        title: `当前匹配规则：${i.value.name}（${i.value.desc}）
点击切换下一个规则`,
        "aria-label": "切换GitHub搜索规则",
        onClick: c
      }, [
        v("span", $t, R(i.value.icon), 1),
        v("span", null, R(i.value.name), 1)
      ], 10, Tt)) : F("", !0),
      b(n).mode === "bilibili" ? (C(), M("button", {
        key: 3,
        id: "search-bilibili-rec-btn",
        class: W(["search-history-btn search-bili-btn", { active: a.value }]),
        type: "button",
        title: b(w)("search.biliRecBtnTip"),
        "aria-label": b(w)("search.biliRecBtn"),
        onClick: Ge
      }, [
        k[5] || (k[5] = v("svg", {
          class: "search-history-icon",
          viewBox: "0 0 24 24",
          width: "13",
          height: "13",
          fill: "none",
          stroke: "currentColor",
          "stroke-width": "2",
          "stroke-linecap": "round",
          "stroke-linejoin": "round"
        }, [
          v("polygon", { points: "12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" })
        ], -1)),
        v("span", null, R(b(w)("search.biliRecBtn")), 1)
      ], 10, _t)) : F("", !0),
      b(n).mode === "qcc" ? (C(), M("button", {
        key: 4,
        id: "search-qcc-tips-btn",
        class: W(["search-history-btn search-qcc-btn", { active: m.value }]),
        type: "button",
        title: b(w)("search.qccTipsBtnTip"),
        "aria-label": b(w)("search.qccTipsAria"),
        onClick: h
      }, [
        k[6] || (k[6] = v("span", { class: "gh-search-rule-icon" }, "🏢", -1)),
        v("span", null, R(b(w)("search.qccTipsBtn")), 1)
      ], 10, qt)) : F("", !0),
      v("button", {
        id: "search-clear-btn",
        class: "search-clear-btn",
        type: "button",
        title: b(w)("search.clearBtnTip"),
        "aria-label": b(w)("search.clearBtnTip"),
        hidden: !b(n).hasQuery,
        onClick: y
      }, " ✕ ", 8, Nt),
      v("div", {
        id: "search-suggestions",
        class: "search-suggestions",
        role: "listbox",
        hidden: !b(n).isSuggestionsVisible || !b(n).suggestions.length
      }, [
        (C(!0), M(Pe, null, st(b(n).suggestions, (S, Re) => (C(), M("button", {
          key: S.id,
          class: W(["search-suggestion", { "is-selected": Re === A.value }]),
          type: "button",
          role: "option",
          onClick: (Y) => K(S),
          onContextmenu: (Y) => Xe(S, Y),
          onMouseenter: (Y) => A.value = Re
        }, [
          S.iconSrc ? (C(), M("img", {
            key: 0,
            src: S.iconSrc,
            referrerpolicy: S.badge?.className === "badge-bilibili" ? "no-referrer" : void 0,
            alt: "",
            loading: "lazy",
            decoding: "async"
          }, null, 8, Ht)) : F("", !0),
          v("span", Vt, [
            v("span", Wt, R(S.title), 1),
            S.meta ? (C(), M("span", Ot, R(S.meta), 1)) : F("", !0)
          ]),
          S.badge ? (C(), M("span", {
            key: 1,
            class: W(["search-suggestion-badge", S.badge.className, "is-clickable"]),
            title: S.badge.title || (S.bookmarkId || S.badge.text?.includes("书签") ? "点击直接定位到书签位置" : "点击打开"),
            onClick: se((Y) => et(S), ["stop"])
          }, [
            S.badge.icon ? (C(), M("i", zt, R(S.badge.icon), 1)) : F("", !0),
            v("span", null, R(S.badge.text), 1)
          ], 10, Ut)) : F("", !0)
        ], 42, Dt))), 128))
      ], 8, Lt),
      (C(), it(nt, { to: "body" }, [
        V.value ? (C(), M("div", {
          key: 0,
          ref_key: "contextMenuRef",
          ref: Ye,
          class: "folder-menu search-suggestion-context-menu",
          role: "menu",
          style: Fe(b(Je)),
          onPointerdown: k[2] || (k[2] = se(() => {
          }, ["stop"])),
          onContextmenu: k[3] || (k[3] = se(() => {
          }, ["prevent", "stop"]))
        }, [
          v("div", Qt, [
            v("strong", null, R(_.value?.title), 1),
            _.value?.url ? (C(), M("small", jt, R(_.value?.url), 1)) : F("", !0)
          ]),
          Ze.value ? (C(), M("button", {
            key: 0,
            type: "button",
            class: "search-suggestion-menu-btn highlight-locate-bookmark-btn",
            onClick: k[0] || (k[0] = (S) => Ee())
          }, [...k[7] || (k[7] = [
            v("span", null, "🔖 定位到书签", -1)
          ])])) : F("", !0),
          v("button", {
            type: "button",
            class: "search-suggestion-menu-btn",
            onClick: k[1] || (k[1] = (S) => K(_.value))
          }, [
            v("span", null, R(_.value?.type === "browser-search" ? "🔍 使用浏览器默认搜索引擎搜索" : "🔗 打开此网页"), 1)
          ])
        ], 36)) : F("", !0)
      ]))
    ], 64));
  }
}), ao = /* @__PURE__ */ ct(Gt, [["__scopeId", "data-v-623f45a0"]]);
function co(r, e) {
  const t = H(!1);
  return ye(
    r,
    (o) => {
      o && (t.value = !0);
    },
    { immediate: !0, flush: "sync" }
  ), Ce(t);
}
const G = re({
  isOpen: !1
}), Kt = {
  open() {
    G.isOpen = !0;
  },
  close() {
    G.isOpen = !1;
  },
  toggle() {
    G.isOpen = !G.isOpen;
  }
}, lo = Ce(G);
function uo() {
  if (typeof chrome > "u" || !chrome.runtime?.onMessage) return () => {
  };
  let r = !1, e;
  const t = (o, s, i) => {
    s.id !== chrome.runtime.id || o?.type !== "TOGGLE_SIDE_DRAWER" || e === void 0 || o.targetTabId !== e || (Kt.toggle(), i({ ok: !0 }));
  };
  return chrome.tabs.getCurrent().then((o) => {
    r || (e = o?.id, chrome.runtime.onMessage.addListener(t));
  }).catch(() => console.warn("[SideDrawer] Could not bind the home-page command.")), () => {
    r = !0, chrome.runtime.onMessage.removeListener(t);
  };
}
export {
  ao as S,
  U as a,
  x as b,
  D as c,
  $ as d,
  J as e,
  lo as f,
  uo as g,
  io as h,
  no as i,
  Kt as j,
  B as k,
  vt as l,
  ke as p,
  d as s,
  co as u
};
