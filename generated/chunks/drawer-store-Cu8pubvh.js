import { r as z, a as ne, L as Ne, d as Ft, w as qe, o as It, e as xt, f as L, g as F, F as Ye, h as B, n as Xe, u as y, t as $, j as N, q as ee, i as _t, l as At, k as ye, T as Tt, s as U, b as X } from "./vendor-vue-DVLQ1yru.js";
import { t as S, i as Dt, _ as Rt } from "./_plugin-vue_export-helper-DKoq6ovA.js";
import { d as ke, e as Je, g as Ze, h as Se, i as et } from "./store-C5iDRCtF.js";
import { f as Ot, g as be, G as $t, i as Nt, c as qt } from "./search-rule-DjIbOqdf.js";
import { l as g, f as tt } from "./launcher.service-ilizeZAp.js";
import { l as Ht, r as Vt, G as ot } from "./api-client-y0dKmzkH.js";
import { f as ve } from "./channel-format-DjYQdQ-H.js";
import { r as Ut } from "./workspace-search-BaISzuk7.js";
import { a as J } from "./app-dialog.store-C_u50d7R.js";
import { u as Gt } from "./InlineEditStatus.vue_vue_type_style_index_0_scoped_c63d0c6d_lang-CjMccMCN.js";
import "./window-manager.store-6wO0iUxg.js";
function st(t) {
  const e = t instanceof Element ? t : t instanceof Node ? t.parentElement : null;
  return e ? !!e.closest("input, textarea") || e instanceof HTMLElement && e.isContentEditable : !1;
}
function Ho() {
  document.documentElement.classList.contains("lw-display-copy-disabled") || (document.documentElement.classList.add("lw-display-copy-disabled"), document.addEventListener("copy", (t) => {
    st(t.target) || (t.preventDefault(), t.stopImmediatePropagation());
  }, { capture: !0 }), document.addEventListener("selectstart", (t) => {
    st(t.target) || t.preventDefault();
  }));
}
const He = {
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
}, mt = "web", le = He[mt], Wt = () => ({
  mode: mt,
  query: "",
  hasQuery: !1,
  placeholder: le.placeholder,
  toggleTitle: le.title,
  toggleAriaLabel: le.title,
  modeIconSrc: le.iconSrc,
  modeIconText: le.iconText,
  modeColor: "#38bdf8",
  modeName: "网页",
  suggestions: [],
  isSuggestionsVisible: !1,
  updatedAt: null
}), l = z(Wt());
let Me = null, Ce = null, Ee = null, Be = null, Pe = null, Le = null;
const h = {
  get snapshot() {
    return ne(l);
  },
  update(t) {
    Object.assign(l, t), t.query !== void 0 && (l.hasQuery = !!t.query.trim());
  },
  setMode(t) {
    const e = ke.value.find((s) => s.id === t);
    if (e) {
      l.mode = e.id, l.placeholder = e.placeholder, l.toggleTitle = `当前为 ${e.name} 搜索，点击切换下一个模式`, l.toggleAriaLabel = `切换搜索模式（当前：${e.name}）`, l.modeIconSrc = e.iconType === "svg" ? e.iconValue : "", l.modeIconText = e.iconType !== "svg" ? e.iconValue : "", l.modeColor = e.themeColor || "#38bdf8", l.modeName = e.name, l.updatedAt = Date.now();
      return;
    }
    const o = He[t] || He.web;
    l.mode = t, l.placeholder = o.placeholder, l.toggleTitle = o.title, l.toggleAriaLabel = o.title, l.modeIconSrc = o.iconSrc, l.modeIconText = o.iconText, l.modeColor = "#38bdf8", l.modeName = t, l.updatedAt = Date.now();
  },
  setQuery(t) {
    l.query = t, l.hasQuery = !!t.trim(), l.updatedAt = Date.now(), Le && Le(t), typeof window < "u" && window.dispatchEvent(new CustomEvent("logicweaver:search-query", { detail: { query: t } }));
  },
  setQueryAction(t) {
    Le = t;
  },
  setSuggestions(t) {
    l.suggestions = Array.isArray(t) ? [...t] : [], l.isSuggestionsVisible = l.suggestions.length > 0, l.updatedAt = Date.now();
  },
  setSuggestionsVisible(t) {
    l.isSuggestionsVisible = !!t, l.updatedAt = Date.now();
  },
  onSuggestionClick(t) {
    l.isSuggestionsVisible = !1, Pe ? Pe(t) : t.url ? window.open(t.url, "_blank") : h.submit(t.title);
  },
  setSuggestionClickAction(t) {
    Pe = t;
  },
  clear() {
    l.query = "", l.hasQuery = !1, l.suggestions = [], l.isSuggestionsVisible = !1, l.updatedAt = Date.now(), Ce ? Ce() : window.dispatchEvent(new CustomEvent("logicweaver:search-clear"));
  },
  submit(t) {
    const e = t !== void 0 ? t : l.query;
    l.isSuggestionsVisible = !1, Ee ? Ee(e) : window.dispatchEvent(new CustomEvent("logicweaver:search-submit", { detail: { query: e } }));
  },
  cycleMode() {
    Me ? Me() : window.dispatchEvent(new CustomEvent("logicweaver:search-cycle-mode"));
  },
  focus() {
    Be ? Be() : window.dispatchEvent(new CustomEvent("logicweaver:search-focus"));
  },
  setCycleModeAction(t) {
    Me = t;
  },
  setClearAction(t) {
    Ce = t;
  },
  setSubmitAction(t) {
    Ee = t;
  },
  setFocusAction(t) {
    Be = t;
  }
}, E = z({
  mounted: !1,
  isOpen: !1,
  activeFolder: "",
  links: [],
  folders: [],
  parentFolder: "",
  position: null,
  isDragging: !1,
  dropHoverValid: !1
});
let rt = null;
const W = {
  get state() {
    return E;
  },
  getSnapshot() {
    return ne(E);
  },
  setMounted(t) {
    E.mounted = t;
  },
  openFolder(t, e, o) {
    E.isOpen = !0, E.activeFolder = t, E.links = [...e], o && (E.position = { ...o });
  },
  closeFolder() {
    E.folders = [], E.parentFolder = "", E.isOpen = !1, E.activeFolder = "", E.isDragging = !1, E.dropHoverValid = !1;
  },
  setLinks(t) {
    E.links = [...t];
  },
  setFolders(t, e) {
    E.folders = t, E.parentFolder = e || "";
  },
  setActiveFolder(t) {
    E.activeFolder = t;
  },
  setPosition(t) {
    E.position = t ? { ...t } : null;
  },
  setDragging(t) {
    E.isDragging = t;
  },
  setDropHoverValid(t) {
    E.dropHoverValid = t;
  },
  setActionHandler(t) {
    rt = t;
  },
  dispatch(t, e) {
    rt?.(t, e);
  }
}, zt = z({
  mounted: !1,
  editDialog: {
    isOpen: !1,
    id: "",
    title: "",
    url: "",
    group: "",
    note: "",
    isNew: !0
  },
  linkMove: {
    isOpen: !1,
    linkTitle: "",
    pages: [],
    folders: [],
    targetPageId: "",
    targetFolderId: "",
    showFolderSelect: !1
  },
  folderMove: {
    isOpen: !1,
    folderTitle: "",
    pages: [],
    targetPageId: ""
  },
  groupMerge: {
    isOpen: !1,
    groupTitle: "",
    groups: [],
    targetGroup: ""
  },
  folderDelete: {
    isOpen: !1,
    groupName: "",
    count: 0,
    hint: ""
  }
}), p = zt;
let Q = null, Fe = null, it = "";
const pt = {
  state: p,
  updateState(t) {
    Object.assign(p, t);
  },
  setMounted(t) {
    p.mounted = t;
  },
  onAction(t) {
    Fe = t;
  },
  dispatch(t, e, o) {
    if (Fe)
      return Fe(t, e, o);
  },
  // --- 1. 编辑/添加弹窗 ---
  openEditDialog(t) {
    p.editDialog.isOpen = !0, p.editDialog.id = t.id || "", p.editDialog.title = t.title || "", p.editDialog.url = t.url || "", p.editDialog.group = t.group || "常用网站", p.editDialog.note = t.note || "", p.editDialog.isNew = !t.id, this.dispatch("edit", "open", t);
  },
  closeEditDialog() {
    p.editDialog.isOpen = !1, this.dispatch("edit", "close");
  },
  async submitEditDialog() {
    try {
      await g.saveLink({
        id: p.editDialog.id,
        title: p.editDialog.title.trim(),
        url: p.editDialog.url.trim(),
        group: p.editDialog.group.trim(),
        note: p.editDialog.note.trim()
      }), this.closeEditDialog();
    } catch (t) {
      console.warn("[Launcher] 保存网站失败", t), J.alert({ title: "保存失败", message: "保存失败，请检查网址或存储状态后重试。" });
    }
  },
  async deleteFromEditDialog() {
    try {
      p.editDialog.id && await g.deleteLink(p.editDialog.id), this.closeEditDialog();
    } catch (t) {
      console.warn("[Launcher] 删除网站失败", t), J.alert({ title: "删除失败", message: "删除失败，请重试。" });
    }
  },
  // --- 3. 网站移动弹窗 ---
  openLinkMove(t, e, o, s, r = "") {
    it = r, p.linkMove.isOpen = !0, p.linkMove.linkTitle = t, p.linkMove.pages = [...e], p.linkMove.folders = [...o], p.linkMove.targetPageId = s || (e[0]?.id ?? ""), p.linkMove.targetFolderId = "", p.linkMove.showFolderSelect = o.length > 0, this.dispatch("link-move", "open", { title: t });
  },
  closeLinkMove() {
    p.linkMove.isOpen = !1, this.dispatch("link-move", "close");
  },
  async confirmLinkMove() {
    const t = g.getState().links.find((e) => e.id === it);
    if (!(!t || !p.linkMove.targetPageId))
      try {
        await g.moveLinkTo(t.id, p.linkMove.targetPageId, p.linkMove.targetFolderId || t.group), this.closeLinkMove();
      } catch (e) {
        console.warn("[Launcher] 移动网站失败", e);
      }
  },
  // --- 4. 文件夹跨分区移动 ---
  openFolderMove(t, e, o) {
    p.folderMove.isOpen = !0, p.folderMove.folderTitle = t, p.folderMove.pages = [...e], p.folderMove.targetPageId = o || (e[0]?.id ?? ""), this.dispatch("folder-move", "open", { title: t });
  },
  closeFolderMove() {
    p.folderMove.isOpen = !1, this.dispatch("folder-move", "close");
  },
  async confirmFolderMove() {
    if (!(!p.folderMove.folderTitle || !p.folderMove.targetPageId))
      try {
        await g.moveFolderToPage(p.folderMove.folderTitle, p.folderMove.targetPageId), this.closeFolderMove();
      } catch (t) {
        console.warn("[Launcher] 移动文件夹失败", t);
      }
  },
  // --- 5. 合并收藏夹 ---
  openGroupMerge(t, e) {
    p.groupMerge.isOpen = !0, p.groupMerge.groupTitle = t, p.groupMerge.groups = [...e], p.groupMerge.targetGroup = e[0] || "", this.dispatch("group-merge", "open", { title: t });
  },
  closeGroupMerge() {
    p.groupMerge.isOpen = !1, this.dispatch("group-merge", "close");
  },
  async confirmGroupMerge() {
    try {
      await g.mergeGroups(p.groupMerge.groupTitle, p.groupMerge.targetGroup), this.closeGroupMerge();
    } catch (t) {
      console.warn("[Launcher] 合并文件夹失败", t);
    }
  },
  // --- 6. 文件夹删除确认 ---
  openFolderDeleteDialog(t) {
    p.folderDelete.isOpen = !0, p.folderDelete.groupName = t.groupName, p.folderDelete.count = t.count, p.folderDelete.hint = t.hint || "", Q = {
      onRelease: t.onRelease,
      onDeleteAll: t.onDeleteAll,
      onCancel: t.onCancel
    }, this.dispatch("folder-delete", "open", { groupName: t.groupName, count: t.count });
  },
  closeFolderDeleteDialog() {
    p.folderDelete.isOpen = !1;
    const t = Q?.onCancel;
    Q = null, t?.(), this.dispatch("folder-delete", "close");
  },
  async releaseFolderDelete() {
    p.folderDelete.isOpen = !1;
    const t = Q?.onRelease;
    Q = null, t && await t(), this.dispatch("folder-delete", "release");
  },
  async deleteAllFolderDelete() {
    p.folderDelete.isOpen = !1;
    const t = Q?.onDeleteAll;
    Q = null, t && await t(), this.dispatch("folder-delete", "delete-all");
  }
};
function kt(t) {
  if (!t) return;
  const e = g.getState().links.filter((a) => (a.group || "常用网站") === t), o = g.getState().folders || {}, s = Object.values(o).some((a) => a?.parent === t), r = e.length;
  if (r === 0 && !s) {
    g.deleteGroup(t, "purge");
    return;
  }
  const i = e.slice(0, 4).map((a) => a.title || "未命名").join("、");
  pt.openFolderDeleteDialog({
    groupName: t,
    count: r,
    hint: r ? `包含：${i}${r > 4 ? ` 等 ${r} 个书签` : ""}` : "",
    onRelease: async () => {
      await g.deleteGroup(t, "release");
    },
    onDeleteAll: async () => {
      await g.deleteGroup(t, "purge");
    }
  });
}
async function jt(t, e) {
  const o = e?.group;
  if (t === "folder:rename" && o) {
    const s = (await J.prompt({
      title: "重命名收藏夹",
      message: `请输入收藏夹「${o}」的新名称：`,
      defaultValue: o
    }))?.trim();
    s && s !== o && await g.renameGroup(o, s);
  } else if (t === "folder:toggle-size" && o)
    await g.toggleGroupSize(o);
  else if (t === "folder:move" && o && e?.page)
    await g.moveFolderToPage(o, e.page);
  else if (t === "folder:delete" && o)
    kt(o);
  else if (t === "page:delete" && e?.page) {
    if (g.getPageNames().length <= 1) {
      await J.alert({
        title: "无法删除分区",
        message: "至少需要保留一个分区，不能删除。"
      });
      return;
    }
    await J.confirm({
      title: "删除分区确认",
      message: `确定要删除分区「${g.getPageLabel(e.page)}」吗？
该分区下的网站和文件夹将移至保留分区。`,
      danger: !0
    }) && await g.deletePage(e.page);
  } else if (t === "blank:create-large-folder")
    await g.createLargeFolder(void 0, e?.page);
  else if (t === "blank:create-medium-folder")
    await g.createMediumFolder(void 0, e?.page);
  else if (t.startsWith("link:") && e?.link) {
    const s = g.getState().links.find((r) => String(r.id) === String(e.link.id));
    if (!s) return;
    if (t === "link:rename") {
      const r = (await J.prompt({
        title: "重命名网站",
        message: `请输入网站「${s.title}」的新名称：`,
        defaultValue: s.title
      }))?.trim();
      r && r !== s.title && await g.saveLink({ ...s, title: r });
    } else t === "link:create-large-folder" || (t === "link:move" && e.page ? await g.moveLinkTo(s.id, e.page, s.group || "常用网站") : t === "link:move-out" ? await g.moveLinkTo(s.id, s.page, "常用网站") : t === "link:delete" && await g.deleteLink(s.id));
  }
}
const nt = {
  activeMenu: "none",
  confirmingDelete: "none",
  flyoutOpen: !1
};
class Qt {
  constructor() {
    this._state = { ...nt }, this._listeners = /* @__PURE__ */ new Set(), typeof window < "u" && (window.__TAB_MACHINES__ = window.__TAB_MACHINES__ || {}, window.__TAB_MACHINES__.launcherMenus = this);
  }
  get state() {
    return this._state;
  }
  get activeMenu() {
    return this._state.activeMenu;
  }
  get confirmingDelete() {
    return this._state.confirmingDelete;
  }
  get flyoutOpen() {
    return this._state.flyoutOpen;
  }
  isMenuOpen(e) {
    return this._state.activeMenu === e;
  }
  isConfirming(e) {
    return this._state.confirmingDelete === e;
  }
  subscribe(e) {
    return this._listeners.add(e), () => {
      this._listeners.delete(e);
    };
  }
  _setState(e) {
    this._state = e;
    for (const o of this._listeners)
      o(e);
  }
  send(e) {
    const o = this._state;
    switch (e.type) {
      case "OPEN_FOLDER_MENU":
        return this._setState({
          activeMenu: "folder",
          confirmingDelete: "none",
          flyoutOpen: !1
        }), !0;
      case "OPEN_LINK_MENU":
        return this._setState({
          activeMenu: "link",
          confirmingDelete: "none",
          flyoutOpen: !1
        }), !0;
      case "OPEN_PAGE_MENU":
        return this._setState({
          activeMenu: "page",
          confirmingDelete: "none",
          flyoutOpen: !1
        }), !0;
      case "OPEN_BLANK_MENU":
        return this._setState({
          activeMenu: "blank",
          confirmingDelete: "none",
          flyoutOpen: !1
        }), !0;
      case "SET_FLYOUT":
        return o.activeMenu === "none" ? !1 : (this._setState({
          ...o,
          flyoutOpen: e.open
        }), !0);
      case "REQUEST_DELETE":
        return o.activeMenu === "none" ? !1 : (this._setState({
          ...o,
          confirmingDelete: e.target
        }), !0);
      case "CANCEL_DELETE":
        return o.confirmingDelete !== "none" ? (this._setState({
          ...o,
          confirmingDelete: "none"
        }), !0) : !1;
      case "CLOSE_ALL":
        return this._setState({ ...nt }), !0;
      default:
        return !1;
    }
  }
}
const G = new Qt(), _ = z({
  mounted: !1,
  folderMenu: {
    isOpen: !1,
    groupName: "",
    sizeText: "扩大为大收藏夹",
    canMove: !0,
    pages: [],
    x: 0,
    y: 0,
    flyoutOpen: !1
  },
  linkMenu: {
    isOpen: !1,
    link: null,
    pages: [],
    x: 0,
    y: 0,
    flyoutOpen: !1
  },
  pageMenu: {
    isOpen: !1,
    pageName: "",
    pageLabel: "",
    canDelete: !0,
    x: 0,
    y: 0
  },
  blankMenu: {
    isOpen: !1,
    page: "",
    x: 0,
    y: 0
  }
}), ie = {
  get state() {
    return _;
  },
  get machine() {
    return G;
  },
  getSnapshot() {
    return ne(_);
  },
  setMounted(t) {
    _.mounted = t;
  },
  closeAll() {
    G.send({ type: "CLOSE_ALL" }), this.closeFolderMenu(), this.closeLinkMenu(), this.closePageMenu(), this.closeBlankMenu();
  },
  openFolderMenu(t, e, o, s, r) {
    this.closeAll(), G.send({ type: "OPEN_FOLDER_MENU" }), _.folderMenu = {
      isOpen: !0,
      groupName: t,
      sizeText: e,
      canMove: o.length > 0,
      pages: [...o],
      x: Math.max(8, Math.min(window.innerWidth - 220, s)),
      y: Math.max(8, Math.min(window.innerHeight - 240, r)),
      flyoutOpen: !1
    };
  },
  closeFolderMenu() {
    _.folderMenu.isOpen = !1, _.folderMenu.flyoutOpen = !1;
  },
  setFolderFlyoutOpen(t) {
    G.send({ type: "SET_FLYOUT", open: t }), _.folderMenu.flyoutOpen = t;
  },
  openLinkMenu(t, e, o, s) {
    this.closeAll(), G.send({ type: "OPEN_LINK_MENU" }), _.linkMenu = {
      isOpen: !0,
      link: { ...t },
      pages: [...e],
      x: Math.max(8, Math.min(window.innerWidth - 220, o)),
      y: Math.max(8, Math.min(window.innerHeight - 280, s)),
      flyoutOpen: !1
    };
  },
  closeLinkMenu() {
    _.linkMenu.isOpen = !1, _.linkMenu.link = null, _.linkMenu.flyoutOpen = !1;
  },
  setLinkFlyoutOpen(t) {
    G.send({ type: "SET_FLYOUT", open: t }), _.linkMenu.flyoutOpen = t;
  },
  openPageMenu(t, e, o, s, r) {
    this.closeAll(), G.send({ type: "OPEN_PAGE_MENU" }), _.pageMenu = {
      isOpen: !0,
      pageName: t,
      pageLabel: e,
      canDelete: o,
      x: Math.max(8, Math.min(window.innerWidth - 200, s)),
      y: Math.max(8, Math.min(window.innerHeight - 150, r))
    };
  },
  closePageMenu() {
    _.pageMenu.isOpen = !1;
  },
  openBlankMenu(t, e, o) {
    this.closeAll(), G.send({ type: "OPEN_BLANK_MENU" }), _.blankMenu = {
      isOpen: !0,
      page: t,
      x: Math.max(8, Math.min(window.innerWidth - 200, e)),
      y: Math.max(8, Math.min(window.innerHeight - 150, o))
    };
  },
  closeBlankMenu() {
    _.blankMenu.isOpen = !1;
  },
  dispatch(t, e) {
    jt(t, e).catch((o) => {
      console.warn("[Launcher] 菜单操作失败", o), J.alert({ title: "操作失败", message: "操作失败，请重试。" });
    });
  }
}, Kt = () => ({
  mounted: !1,
  activePage: "常用网站",
  pages: ["常用网站"],
  pageLabels: {},
  links: [],
  groupSizes: {},
  folders: {},
  showSites: !0,
  sitesView: "sites",
  hasTodo: !0,
  hasBili: !1
}), v = z(Kt());
g.subscribe((t) => {
  v.links = [...t.links], v.pages = [...t.pages], v.pageLabels = { ...t.pageLabels }, v.groupSizes = { ...t.groupSizes }, v.folders = { ...t.folders }, v.activePage = t.activePage;
});
let R = {}, at = null, Ie = null;
const ge = {
  getSnapshot() {
    return ne(v);
  },
  setExternalDragHandler(t) {
    at = t;
  },
  setExternalDropHandler(t) {
    Ie = t;
  },
  handleExternalDragHover(t) {
    at?.(t);
  },
  async handleExternalDrop(t) {
    return Ie ? Ie(t) : !1;
  },
  update(t) {
    t.folders && (v.folders = { ...t.folders }), t.links && (v.links = [...t.links]), t.pages && (v.pages = [...t.pages]), t.pageLabels && (v.pageLabels = { ...t.pageLabels }), t.groupSizes && (v.groupSizes = { ...t.groupSizes }), Object.assign(v, t), g.updateState(t);
  },
  setMounted(t) {
    v.mounted = t;
  },
  setActivePage(t) {
    v.activePage = t, g.setPage(t);
  },
  setPages(t) {
    v.pages = [...t];
  },
  setPageLabels(t) {
    v.pageLabels = { ...t };
  },
  setLinks(t) {
    v.links = [...t];
  },
  setPrefs(t, e, o) {
    v.showSites = t, v.hasTodo = e, v.hasBili = o;
  },
  setSitesView(t) {
    v.sitesView = t;
  },
  setActions(t) {
    R = { ...R, ...t };
  },
  switchPage(t) {
    v.activePage = t, g.setPage(t), window.dispatchEvent(new CustomEvent("logicweaver:launcher-switch-page", { detail: { page: t } }));
  },
  nextPage() {
    g.stepPage(1), window.dispatchEvent(new CustomEvent("logicweaver:launcher-next-page"));
  },
  prevPage() {
    g.stepPage(-1), window.dispatchEvent(new CustomEvent("logicweaver:launcher-prev-page"));
  },
  addPage(t) {
    g.addPage(t), window.dispatchEvent(new CustomEvent("logicweaver:launcher-add-page", { detail: { name: t } }));
  },
  openFolder(t, e) {
    if (R.openFolder) {
      R.openFolder(t, e);
      return;
    }
    const o = v.links.filter((s) => (s.group || "常用网站") === t);
    W.openFolder(t, o), window.dispatchEvent(new CustomEvent("logicweaver:launcher-open-folder", { detail: { groupName: t } }));
  },
  deleteFolder(t) {
    if (R.deleteFolder) {
      R.deleteFolder(t);
      return;
    }
    g.deleteGroup(t, "release"), window.dispatchEvent(new CustomEvent("logicweaver:launcher-delete-folder", { detail: { groupName: t } }));
  },
  openLink(t, e) {
    if (e && typeof e.preventDefault == "function" && e.preventDefault(), R.openLink) {
      R.openLink(t, e);
      return;
    }
    if (t?.url) {
      const o = !!(e && (e.ctrlKey || e.metaKey || e.button === 1));
      let s = !1;
      if (typeof chrome < "u" && chrome.tabs?.create)
        try {
          chrome.tabs.create({ url: t.url, active: !o }), s = !0;
        } catch {
          s = !1;
        }
      s || window.open(t.url, "_blank", "noopener,noreferrer");
    }
  },
  openLinkMenu(t, e) {
    if (R.openLinkMenu) {
      R.openLinkMenu(t, e);
      return;
    }
    const o = e?.clientX || 0, s = e?.clientY || 0, r = v.pages.map((i) => ({ id: i, name: v.pageLabels[i] || i }));
    ie.openLinkMenu(t, r, o, s);
  },
  openFolderMenu(t, e, o) {
    if (R.openFolderMenu) {
      R.openFolderMenu(t, e, o);
      return;
    }
    const s = o?.clientX || 0, r = o?.clientY || 0, a = v.groupSizes[t] === "large" ? "缩小为普通文件夹" : "扩大为大文件夹", c = v.pages.map((n) => ({ id: n, name: v.pageLabels[n] || n }));
    ie.openFolderMenu(t, a, c, s, r);
  },
  openPageMenu(t, e) {
    if (R.openPageMenu) {
      R.openPageMenu(t, e);
      return;
    }
    const o = e?.clientX || 0, s = e?.clientY || 0, r = v.pageLabels[t] || t, i = v.pages.length > 1;
    ie.openPageMenu(t, r, i, o, s);
  }
}, w = z({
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
  launcherGroups: ["常用网站"],
  selectedLauncherGroup: "常用网站",
  statusText: "",
  statusVisible: !1
});
let xe = null;
const q = {
  state: w,
  setMounted(t) {
    w.mounted = t;
  },
  onAction(t) {
    xe = t;
  },
  dispatch(t, e) {
    if (xe)
      return xe(t, e);
  },
  openMenu(t, e, o, s) {
    w.item = t, w.isFolder = t.isFolder === !0 || !t.url, w.title = t.title || (w.isFolder ? "未命名文件夹" : t.url || ""), w.hostOrCount = s?.hostOrCount || (w.isFolder ? "浏览器文件夹" : t.url || ""), w.iconUrl = s?.iconUrl || "", w.mode = "actions", w.renameValue = t.title || "", w.noteValue = s?.note || "", s?.launcherGroups?.length && (w.launcherGroups = [...s.launcherGroups], w.selectedLauncherGroup = s.launcherGroups[0]), w.statusVisible = !1, w.statusText = "";
    const r = Math.max(10, Math.min(e, window.innerWidth - 300)), i = Math.max(10, Math.min(o, window.innerHeight - 350));
    w.left = r, w.top = i, w.isOpen = !0, this.dispatch("open", { item: t, clientX: e, clientY: o });
  },
  closeMenu() {
    w.isOpen = !1, w.mode = "actions", w.item = null, this.dispatch("close");
  },
  setMode(t) {
    w.mode = t, w.statusVisible = !1, w.statusText = "", this.dispatch("set-mode", t);
  },
  setStatus(t) {
    w.statusText = t, w.statusVisible = !!t;
  },
  openBookmark() {
    this.dispatch("open-bookmark", w.item);
  },
  newSubFolder() {
    this.dispatch("new-folder", w.item);
  },
  saveToLauncher() {
    this.dispatch("save-launcher", {
      item: w.item,
      group: w.selectedLauncherGroup
    });
  },
  saveRename() {
    if (!w.renameValue.trim()) {
      this.setStatus("名称不能为空");
      return;
    }
    this.dispatch("save-rename", {
      item: w.item,
      newTitle: w.renameValue.trim()
    });
  },
  saveNote() {
    this.dispatch("save-note", {
      item: w.item,
      note: w.noteValue.trim()
    });
  },
  confirmDelete() {
    this.dispatch("delete-bookmark", w.item);
  }
}, P = Ne({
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
}), _e = /* @__PURE__ */ new Set();
let K = null;
const I = {
  state: P,
  open(t) {
    P.open = !0, t && (P.title = t);
  },
  close() {
    P.open = !1;
  },
  toggle() {
    const t = !P.open;
    P.open = t, t && P.items.length === 0 && Promise.resolve().then(() => Jt).then(({ bookmarksService: e }) => e.openBookmarkPanel()).catch(() => {
    });
  },
  setPinned(t) {
    P.pinned = !!t;
  },
  setTitle(t) {
    P.title = t;
  },
  setPosition(t) {
    P.positionLeft = t;
  },
  showFeedback(t, e = !1) {
    K && (clearTimeout(K), K = null), P.feedbackText = t, P.feedbackError = e, P.feedbackVisible = !0, K = setTimeout(() => {
      P.feedbackVisible = !1, P.feedbackText = "", P.feedbackError = !1;
    }, 2600);
  },
  hideFeedback() {
    K && (clearTimeout(K), K = null), P.feedbackVisible = !1, P.feedbackText = "", P.feedbackError = !1;
  },
  setBookmarks(t, e) {
    P.items = Array.isArray(t) ? [...t] : [], e !== void 0 && (P.emptyText = e);
  },
  setSearchQuery(t) {
    P.searchQuery = t;
  },
  openBookmark(t) {
    this.dispatch("open-bookmark", t);
  },
  openContextMenu(t, e, o) {
    this.dispatch("context-menu", { item: t, clientX: e, clientY: o });
  },
  updateState(t) {
    Object.assign(P, t);
  },
  onAction(t) {
    return _e.add(t), () => {
      _e.delete(t);
    };
  },
  dispatch(t, e) {
    for (const o of _e)
      try {
        o(t, e);
      } catch (s) {
        console.error(`[BookmarkPanel] Handler error for action ${t}:`, s);
      }
  }
}, Yt = z({
  mounted: !1,
  enabled: !1,
  folders: [],
  emptyMessage: "书签栏没有文件夹"
}), ce = Yt;
let Ae = null;
const me = {
  state: ce,
  setMounted(t) {
    ce.mounted = t;
  },
  updateState(t) {
    Object.assign(ce, t);
  },
  setEnabled(t) {
    ce.enabled = t;
  },
  setFolders(t) {
    ce.folders = Array.isArray(t) ? [...t] : [];
  },
  onAction(t) {
    Ae = t;
  },
  dispatch(t, e) {
    if (Ae)
      return Ae(t, e);
  },
  openFolder(t) {
    this.dispatch("open-folder", { id: t });
  },
  openContextMenu(t, e, o) {
    this.dispatch("context-menu", { folder: t, clientX: e, clientY: o });
  }
}, bt = "bookmarkPanelPinnedV1";
function te(t) {
  if (!t) return "";
  if (typeof window.hostOf == "function") return window.hostOf(t);
  try {
    return new URL(t).hostname;
  } catch {
    return t;
  }
}
function Xt(t) {
  return t ? typeof window.favi == "function" ? window.favi(t) : `chrome-extension://${chrome?.runtime?.id || ""}/_favicon/?pageUrl=${encodeURIComponent(t)}&size=32` : "";
}
function pe(t) {
  return typeof window.storageGet == "function" ? window.storageGet(t) : new Promise((e) => {
    typeof chrome < "u" && chrome?.storage?.local?.get ? chrome.storage.local.get(t, e) : e({});
  });
}
function Te(t) {
  return typeof window.storageSet == "function" ? window.storageSet(t) : new Promise((e) => {
    typeof chrome < "u" && chrome?.storage?.local?.set ? chrome.storage.local.set(t, () => e()) : e();
  });
}
async function lt(t, e = {}, o = 5e3) {
  if (typeof window.fetchTimeout == "function")
    return window.fetchTimeout(t, e, o);
  const s = new AbortController(), r = setTimeout(() => s.abort(), o);
  try {
    return await fetch(t, { credentials: "omit", ...e, signal: s.signal });
  } finally {
    clearTimeout(r);
  }
}
class wt {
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
        const e = await pe(["showBookmarkFoldersTop", "showBookmarkPanel", "bookmarkRemarks"]).catch(() => ({}));
        this.importState.remarks = e?.bookmarkRemarks || {};
        const o = e?.showBookmarkFoldersTop === !0, s = e?.showBookmarkPanel !== !1;
        await this.ensureBookmarkData(), await this.renderTopBookmarkFolderStrip(o && s);
      } catch (e) {
        console.warn("[BookmarksService] Failed to initialize bookmarks", e);
      }
      typeof chrome < "u" && chrome?.storage?.onChanged && chrome.storage.onChanged.addListener((e, o) => {
        o === "local" && (e.showBookmarkFoldersTop || e.showBookmarkPanel) && pe(["showBookmarkFoldersTop", "showBookmarkPanel"]).then((s) => {
          const r = s?.showBookmarkFoldersTop === !0, i = s?.showBookmarkPanel !== !1;
          this.renderTopBookmarkFolderStrip(r && i);
        });
      });
    }
  }
  initWorker() {
    if (!(typeof Worker > "u"))
      try {
        this.worker = new Worker("generated/bookmarks-worker.js"), this.worker.onmessage = (e) => {
          const { id: o, type: s, result: r, error: i } = e.data || {};
          if (!o || !this.workerPending.has(o)) return;
          const { resolve: a, reject: c } = this.workerPending.get(o);
          this.workerPending.delete(o), i ? c(new Error(i)) : a(r);
        }, this.worker.onerror = () => {
          for (const e of [...this.workerPending.values()]) e.reject(new Error("Bookmarks Worker failed"));
        }, this.importState.loaded && (this.workerReady = this.callWorker("INDEX_BOOKMARKS", { tree: this.importState.tree ? [this.importState.tree] : [] }), this.workerReady.catch(() => {
        }));
      } catch (e) {
        console.warn("[BookmarksWorker] Failed to initialize Web Worker:", e), this.worker = null;
      }
  }
  callWorker(e, o, s = 5e3, r) {
    return r?.aborted ? Promise.reject(new DOMException("Cancelled", "AbortError")) : (this.worker || this.initWorker(), this.worker ? new Promise((i, a) => {
      const c = ++this.workerSeq, n = () => {
        clearTimeout(b), r?.removeEventListener("abort", f), this.workerPending.delete(c);
      }, d = {
        resolve: (u) => {
          n(), i(u);
        },
        reject: (u) => {
          n(), a(u);
        }
      }, f = () => d.reject(new DOMException("Cancelled", "AbortError")), b = setTimeout(() => d.reject(new Error(`Worker request timeout [${e}]`)), s);
      this.workerPending.set(c, d), r?.addEventListener("abort", f, { once: !0 });
      try {
        this.worker.postMessage({ id: c, type: e, payload: o });
      } catch (u) {
        d.reject(u);
      }
    }) : Promise.reject(new Error("Bookmarks Worker not available")));
  }
  // null means unavailable/failed; [] is a successful search with no matches.
  async searchBookmarksViaWorker(e, o = 30, s) {
    if (s?.aborted) throw new DOMException("Cancelled", "AbortError");
    if (this.worker || this.initWorker(), !this.worker) return null;
    try {
      if (await this.ensureBookmarkData(), s?.aborted) throw new DOMException("Cancelled", "AbortError");
      this.workerReady && await this.workerReady;
      const r = await this.callWorker("SEARCH_BOOKMARKS", { query: e, limit: o }, 5e3, s);
      return Array.isArray(r) ? r : null;
    } catch {
      if (s?.aborted) throw new DOMException("Cancelled", "AbortError");
      return null;
    }
  }
  collectBookmarks(e, o = [], s = [], r = []) {
    let i = e.title || "";
    !i && (e.id === "1" || e.id === "2" || e.id === "3") && (i = e.id === "1" ? "书签栏" : e.id === "2" ? "其他书签" : "移动设备书签");
    const a = i ? [...o, i] : o, c = e.id && e.id !== "0" ? [...r, String(e.id)] : r;
    for (const n of e.children || [])
      n.url ? s.push({
        id: n.id,
        parentId: n.parentId,
        index: n.index,
        title: n.title || te(n.url),
        url: n.url,
        folder: a.join(" / ") || "书签",
        folderIds: c
      }) : this.collectBookmarks(n, a, s, c);
    return s;
  }
  getBookmarkFolderMap() {
    if (this.folderMapCache && this.importState.loaded)
      return this.folderMapCache;
    const e = /* @__PURE__ */ new Map();
    for (const o of this.importState.items)
      e.set(String(o.id), { folder: o.folder, folderIds: o.folderIds });
    return this.folderMapCache = e, e;
  }
  async getIgnoredFolders() {
    const o = (await pe(["searchIgnoredBookmarkFolders"]).catch(() => ({})))?.searchIgnoredBookmarkFolders;
    return this.ignoredFoldersCache = Array.isArray(o) ? o : [], this.ignoredFoldersCache;
  }
  isBookmarkIgnored(e, o, s) {
    if (!o || !o.length) return !1;
    const r = /* @__PURE__ */ new Set(), i = [], a = [], c = (u) => u ? u.toLowerCase().trim().replace(/\s*[/／]\s*/g, "/").replace(/^(书签栏|收藏夹栏|bookmarks bar|favorites bar|书签|bookmarks|其他书签|other bookmarks|移动设备书签|mobile bookmarks)\//i, "").trim() : "";
    for (const u of o)
      if (typeof u == "string") {
        r.add(u);
        const C = u.toLowerCase().trim();
        i.push(C), a.push(c(C));
      } else if (u && typeof u == "object" && (u.id && r.add(String(u.id)), u.path)) {
        const C = u.path.trim().toLowerCase();
        i.push(C), a.push(c(C));
      }
    const n = String(e.id || ""), d = String(e.parentId || "");
    if (n && r.has(n) || d && r.has(d) || e.folderIds && e.folderIds.some((u) => r.has(String(u))))
      return !0;
    const f = (u) => {
      if (!u) return !1;
      const C = u.toLowerCase().trim(), A = c(C);
      if (i.some((x) => C === x || C.startsWith(x + " /") || C.startsWith(x + "/")) || a.some((x) => x && (A === x || A.startsWith(x + "/"))))
        return !0;
      for (const x of a) {
        if (!x) continue;
        const V = x.split("/").pop();
        if (V && (A === V || A.endsWith("/" + V) || A.includes("/" + V + "/")))
          return !0;
      }
      return !1;
    }, b = s || (this.folderMapCache ?? void 0);
    if (b && n && b.has(n)) {
      const u = b.get(n);
      if (u.folderIds && u.folderIds.some((C) => r.has(String(C))) || u.folder && f(u.folder))
        return !0;
    }
    return !!(e.folder && f(e.folder));
  }
  bookmarkBarRoot(e) {
    return e && ((e.children || []).find((o) => String(o.id) === "1") || (e.children || []).find((o) => /书签栏|收藏夹栏|bookmarks bar|favorites bar/i.test(o.title || "")) || e.children?.[0]) || null;
  }
  bookmarkNodeById(e, o) {
    if (!e) return null;
    if (String(e.id) === String(o)) return e;
    for (const s of e.children || []) {
      const r = this.bookmarkNodeById(s, o);
      if (r) return r;
    }
    return null;
  }
  bookmarkNodeContains(e, o) {
    return e ? (e.children || []).some(
      (s) => String(s.id) === String(o) || this.bookmarkNodeContains(s, o)
    ) : !1;
  }
  countBookmarkLinks(e) {
    return e ? (e.children || []).reduce(
      (o, s) => o + (s.url ? 1 : this.countBookmarkLinks(s)),
      0
    ) : 0;
  }
  getChildrenOfFolder(e) {
    const o = this.bookmarkNodeById(this.importState.tree, e);
    return !o || !Array.isArray(o.children) ? [] : o.children.map((s) => ({
      id: String(s.id),
      title: s.title || s.url || "未命名",
      url: s.url,
      isFolder: !s.url,
      parentId: s.parentId
    }));
  }
  async loadBookmarks() {
    await this.ensureBookmarkData();
  }
  async ensureBookmarkData() {
    this.importState.loaded || (this.dataPromise || (this.dataPromise = (async () => {
      const e = await pe(["bookmarkRemarks"]).catch(() => ({}));
      this.importState.remarks = e?.bookmarkRemarks || {};
      let o = [];
      typeof chrome < "u" && chrome?.bookmarks?.getTree && (o = await new Promise((s) => chrome.bookmarks.getTree(s))), this.importState.tree = o?.[0] || null, this.importState.tree ? this.importState.items = this.collectBookmarks(this.importState.tree, [], []).sort(
        (s, r) => s.folder.localeCompare(r.folder, "zh") || s.title.localeCompare(r.title, "zh")
      ) : this.importState.items = [], this.importState.loaded = !0, this.worker && (this.workerReady = this.callWorker("INDEX_BOOKMARKS", { tree: o || [] }), this.workerReady.catch(() => {
      }));
    })().finally(() => {
      this.dataPromise = null;
    })), await this.dataPromise);
  }
  async reloadBookmarkTree() {
    let e = [];
    typeof chrome < "u" && chrome?.bookmarks?.getTree && (e = await new Promise((o) => chrome.bookmarks.getTree(o))), this.importState.tree = e?.[0] || null, this.importState.tree ? this.importState.items = this.collectBookmarks(this.importState.tree, [], []).sort(
      (o, s) => o.folder.localeCompare(s.folder, "zh") || o.title.localeCompare(s.title, "zh")
    ) : this.importState.items = [], this.importState.loaded = !0, this.folderMapCache = null, this.worker && (this.workerReady = this.callWorker("INDEX_BOOKMARKS", { tree: e || [] }), this.workerReady.catch(() => {
    })), this.renderBookmarkImports(), this.topBookmarkFoldersEnabled && await this.renderTopBookmarkFolderStrip(!0);
  }
  async renderTopBookmarkFolderStrip(e = this.topBookmarkFoldersEnabled) {
    this.topBookmarkFoldersEnabled = !!e, me.setEnabled(this.topBookmarkFoldersEnabled);
    const o = document.getElementById("bookmark-folder-strip"), s = document.getElementById("bookmark-handle"), r = document.querySelector(".topbar");
    if (s && (s.hidden = this.topBookmarkFoldersEnabled), o && (o.hidden = !this.topBookmarkFoldersEnabled), r?.classList.toggle("bookmark-folders-mode", this.topBookmarkFoldersEnabled), !this.topBookmarkFoldersEnabled) {
      me.setFolders([]);
      return;
    }
    let i = [];
    typeof chrome < "u" && chrome?.bookmarks?.getTree && (i = await new Promise((f) => chrome.bookmarks.getTree(f)));
    const a = this.bookmarkBarRoot(i?.[0] || null), c = await this.getIgnoredFolders(), n = this.getBookmarkFolderMap(), d = (a?.children || []).filter((f) => !(f.url || this.isBookmarkIgnored(f, c, n)));
    if (me.setFolders(
      d.map((f) => ({ id: String(f.id), title: f.title || "未命名", parentId: f.parentId }))
    ), !this.topBookmarkEventsBound && typeof chrome < "u" && chrome?.bookmarks) {
      this.topBookmarkEventsBound = !0;
      const f = () => {
        this.importState.loaded = !1, this.topBookmarkFoldersEnabled && this.renderTopBookmarkFolderStrip(!0);
      };
      chrome.bookmarks.onCreated?.addListener(f), chrome.bookmarks.onRemoved?.addListener(f), chrome.bookmarks.onMoved?.addListener(f), chrome.bookmarks.onChildrenReordered?.addListener(f);
    }
  }
  toggleFolderExpand(e) {
    const o = String(e || "");
    this.importState.expandedFolders.has(o) ? this.importState.expandedFolders.delete(o) : this.importState.expandedFolders.add(o), this.renderBookmarkImports();
  }
  async renderBookmarkImports(e = "") {
    const o = e.trim().toLowerCase(), s = await this.getIgnoredFolders(), r = this.getBookmarkFolderMap(), i = this.importState.items.filter(
      (a) => !this.isBookmarkIgnored(a, s, r)
    );
    if (!i.length)
      I.setBookmarks([], "书签栏为空");
    else if (o) {
      const a = i.filter(
        (c) => `${c.title} ${c.url} ${c.folder}`.toLowerCase().includes(o)
      );
      I.setBookmarks(
        a.slice(0, 80).map((c) => ({
          id: String(c.id),
          title: c.title || c.url,
          url: c.url,
          folder: c.folder,
          isFolder: !1
        })),
        a.length ? "" : "没有匹配的书签"
      );
    } else {
      const c = (this.importState.focusFolderId ? this.bookmarkNodeById(this.importState.tree, this.importState.focusFolderId) : null)?.children || this.importState.tree?.children || [], n = (d, f = 0) => {
        const b = [];
        for (const u of d) {
          if (this.isBookmarkIgnored(u, s, r)) continue;
          const C = !u.url, A = C && this.importState.expandedFolders.has(String(u.id));
          b.push({
            id: String(u.id),
            title: u.title || u.url || "未命名",
            url: u.url,
            isFolder: C,
            level: f,
            expanded: A,
            parentId: u.parentId
          }), C && A && Array.isArray(u.children) && b.push(...n(u.children, f + 1));
        }
        return b;
      };
      I.setBookmarks(n(c));
    }
  }
  async openBookmarkFolderWindow(e) {
    await this.ensureBookmarkData();
    const o = String(e || ""), s = this.bookmarkNodeById(this.importState.tree, o);
    if (!s || s.url) {
      I.showFeedback("这个书签页不存在", !0);
      return;
    }
    if (this.importState.focusFolderId === o && I.state.open) {
      this.closeBookmarkPanel();
      return;
    }
    await this.openBookmarkPanel(o);
  }
  async openBookmarkPanel(e = "", o = null) {
    this.importState.focusFolderId = String(e || ""), this.importState.expandedFolders.clear(), this.applyBookmarkPanelPosition(this.importState.focusFolderId, o);
    const s = document.getElementById("bookmark-handle");
    s?.setAttribute("aria-expanded", "true"), s && (s.title = "收起浏览器书签");
    const r = document.getElementById("bookmark-handle-icon");
    r && (r.textContent = "📂"), await this.ensureBookmarkData();
    const i = this.importState.focusFolderId ? this.bookmarkNodeById(this.importState.tree, this.importState.focusFolderId) : null;
    this.importState.focusFolderId && !i && (this.importState.focusFolderId = "");
    const a = i ? `书签 · ${i.title || "文件夹"}` : "浏览器书签";
    I.open(a), I.setPinned(this.importState.panelPinned), this.renderBookmarkImports();
  }
  closeBookmarkPanel() {
    this.importState.expandedFolders.clear();
    const e = document.getElementById("bookmark-handle");
    e?.setAttribute("aria-expanded", "false"), e && (e.title = "展开浏览器书签");
    const o = document.getElementById("bookmark-handle-icon");
    o && (o.textContent = "📁"), I.close();
  }
  toggleBookmarkPanel() {
    I.state.open ? this.closeBookmarkPanel() : this.openBookmarkPanel();
  }
  setBookmarkPanelPinned(e, o = !0) {
    this.importState.panelPinned = !!e, o && Te({ [bt]: this.importState.panelPinned }), I.setPinned(this.importState.panelPinned);
  }
  applyBookmarkPanelPosition(e = null, o = null) {
    const s = String(e ?? this.importState.focusFolderId ?? ""), r = o || (s ? document.querySelector(`.bookmark-folder-chip[data-bookmark-folder-id="${s}"]`) : null) || document.getElementById("bookmark-handle");
    if (r && r.offsetParent !== null) {
      const i = r.getBoundingClientRect(), c = Math.max(8, Math.min(window.innerWidth - 310 - 8, Math.round(i.left)));
      I.setPosition(c);
    } else
      I.setPosition(null);
  }
  openBookmarkNoteMenu(e, o, s) {
    if (!e) return;
    const r = e.isFolder === !0 || !e.url;
    this.editingItem = { ...e, isFolder: r }, q.setMode("actions");
    const i = g.getPageNames().map((d) => ({
      id: d,
      name: g.getPageLabel(d)
    })), a = r ? `${this.countBookmarkLinks(this.bookmarkNodeById(this.importState.tree, e.id))} 个书签 · 浏览器文件夹` : te(e.url), c = r ? "" : Xt(e.url), n = r ? "" : this.importState.remarks?.[e.url] || "";
    q.openMenu(e, o, s, {
      hostOrCount: a,
      iconUrl: c,
      note: n,
      launcherGroups: i.map((d) => d.name)
    });
  }
  async saveBookmarkRename(e) {
    const o = this.editingItem;
    if (!o) return;
    const s = (e ?? "").trim();
    if (!s) {
      q.setStatus("名称不能为空");
      return;
    }
    if (s === (o.title || "").trim()) {
      q.closeMenu();
      return;
    }
    try {
      await this.bookmarkApiUpdate(o.id, { title: s }), q.closeMenu(), await this.reloadBookmarkTree(), I.showFeedback(`已将${o.isFolder ? "文件夹" : "书签"}重命名为「${s}」`);
    } catch (r) {
      q.setStatus(r.message || `重命名${o.isFolder ? "文件夹" : "书签"}失败`);
    }
  }
  async saveBookmarkNote(e) {
    const o = this.editingItem;
    if (!o || !o.url) return;
    const s = String(e ?? "").trim();
    s ? this.importState.remarks[o.url] = s : delete this.importState.remarks[o.url], await Te({ bookmarkRemarks: this.importState.remarks }), q.closeMenu(), this.renderBookmarkImports();
  }
  async deleteBookmarkFromContextMenu() {
    const e = this.editingItem;
    if (e)
      try {
        await this.bookmarkApiRemove(e.id, e.isFolder), !e.isFolder && e.url && (delete this.importState.remarks[e.url], await Te({ bookmarkRemarks: this.importState.remarks })), q.closeMenu(), await this.reloadBookmarkTree(), I.showFeedback(`已删除${e.isFolder ? "文件夹" : "书签"}「${e.title || te(e.url)}」`);
      } catch (o) {
        q.setStatus(o.message || `删除${e.isFolder ? "文件夹" : "书签"}失败`);
      }
  }
  async saveBookmarkToLauncher(e) {
    const o = this.editingItem;
    if (!o || !o.url) return;
    const s = e || "常用网站";
    try {
      await g.ready;
      const r = new URL(g.normalizeUrl(o.url));
      if (r.protocol !== "http:" && r.protocol !== "https:") throw new Error("仅支持 HTTP/HTTPS 网站");
      await g.addLink({ title: o.title, url: r.href, group: "常用网站", page: s }), q.closeMenu(), I.showFeedback(`已将「${o.title || o.url}」添加到常用网站`);
    } catch (r) {
      I.showFeedback(r.message || "添加到常用网站失败", !0);
    }
  }
  bookmarkApiMove(e, o) {
    return new Promise((s, r) => {
      if (typeof chrome > "u" || !chrome.bookmarks?.move)
        return s(null);
      chrome.bookmarks.move(String(e), o, (i) => {
        const a = chrome.runtime.lastError;
        a ? r(new Error(a.message)) : s(i);
      });
    });
  }
  bookmarkApiCreate(e) {
    return new Promise((o, s) => {
      if (typeof chrome > "u" || !chrome.bookmarks?.create)
        return o(null);
      chrome.bookmarks.create(e, (r) => {
        const i = chrome.runtime.lastError;
        i ? s(new Error(i.message)) : o(r);
      });
    });
  }
  bookmarkApiUpdate(e, o) {
    return new Promise((s, r) => {
      if (typeof chrome > "u" || !chrome.bookmarks?.update)
        return s(null);
      chrome.bookmarks.update(String(e), o, (i) => {
        const a = chrome.runtime.lastError;
        a ? r(new Error(a.message)) : s(i);
      });
    });
  }
  bookmarkApiRemove(e, o = !1) {
    return new Promise((s, r) => {
      if (typeof chrome > "u" || !chrome.bookmarks?.remove)
        return s();
      chrome.bookmarks[o ? "removeTree" : "remove"](String(e), () => {
        const i = chrome.runtime.lastError;
        i ? r(new Error(i.message)) : s();
      });
    });
  }
  compactBookmarkRemark(e, o) {
    e = String(e || "").replace(/\s+/g, " ").trim();
    const s = o.title || te(o.url), r = te(o.url), i = [], a = e.match(/^Title:\s*(.+)$/im);
    a && i.push(a[1]);
    const c = e.match(/(?:Description|摘要|简介)[:：]\s*(.{8,120})/i);
    c && i.push(c[1]);
    const n = e.split(/[。.!?\n]/).map((f) => f.trim()).filter((f) => f.length >= 8 && f.length <= 120);
    i.push(...n.slice(0, 4));
    let d = i.find((f) => !/cookie|privacy|登录|验证码|javascript|enable/i.test(f)) || `${s}：${r}`;
    return d = d.replace(/^Title:\s*/i, "").replace(/\s+/g, " ").trim(), !d.includes("：") && !d.includes(":") && (d = `${s}：${d}`), d.length > 42 ? d.slice(0, 41) + "…" : d;
  }
  async callAiForBookmarkRemark(e, o) {
    const s = e.title || te(e.url), r = String(o || "").replace(/\s+/g, " ").slice(0, 1e3), i = ["http://127.0.0.1:11434/v1/chat/completions"], a = `请为书签【${s}】（网址: ${e.url}，网页内容摘要: ${r || "无"}）写一句简明扼要的中文备注。
要求：仅用一句话概括其核心用途与特色，严格控制在 25 字以内，不要任何多余废话或引号，直接输出一句话备注。`;
    for (const c of i)
      try {
        const n = await lt(c, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "deepseek-chat",
            messages: [{ role: "user", content: a }],
            temperature: 0.3,
            max_tokens: 60
          })
        }, 3500);
        if (n.ok) {
          const f = (await n.json()).choices?.[0]?.message?.content?.trim();
          if (f && f.length >= 2 && f.length <= 45)
            return f.replace(/^["'“”‘’]|["'“”‘’]$/g, "").trim();
        }
      } catch {
      }
    return this.compactBookmarkRemark(o, e);
  }
  async analyzeBookmarkRemark(e) {
    const o = `https://r.jina.ai/${e.url}`;
    try {
      const s = await lt(o, { headers: { Accept: "text/plain" } }, 15e3), r = s.ok ? await s.text() : "";
      return await this.callAiForBookmarkRemark(e, r.slice(0, 2500));
    } catch {
      return await this.callAiForBookmarkRemark(e, "");
    }
  }
  wireListeners() {
    me.onAction((e, o) => {
      e === "open-folder" && o?.id ? this.openBookmarkFolderWindow(o.id) : e === "context-menu" && o?.folder && this.openBookmarkNoteMenu(
        {
          id: o.folder.id,
          parentId: o.folder.parentId,
          title: o.folder.title || "未命名",
          isFolder: !0
        },
        o.clientX,
        o.clientY
      );
    }), I.onAction((e, o) => {
      e === "toggle-pin" ? this.setBookmarkPanelPinned(o) : e === "close" ? this.closeBookmarkPanel() : e === "open-bookmark" && o ? o.isFolder ? this.toggleFolderExpand(o.id) : o.url && (typeof chrome < "u" && chrome.tabs?.create ? chrome.tabs.create({ url: o.url, active: !0 }) : window.open(o.url, "_blank")) : e === "context-menu" && o?.item && this.openBookmarkNoteMenu(o.item, o.clientX, o.clientY);
    }), q.onAction(async (e, o) => {
      if (e === "open-bookmark") {
        const s = o || this.editingItem;
        if (!s) return;
        s.isFolder ? this.openBookmarkPanel(s.id) : s.url && (typeof chrome < "u" && chrome.tabs?.create ? chrome.tabs.create({ url: s.url, active: !0 }) : window.open(s.url, "_blank")), q.closeMenu();
      } else e === "save-launcher" ? await this.saveBookmarkToLauncher(o?.group) : e === "save-rename" ? await this.saveBookmarkRename(o?.newTitle) : e === "save-note" ? await this.saveBookmarkNote(o?.note) : e === "delete-bookmark" && await this.deleteBookmarkFromContextMenu();
    });
  }
}
const se = new wt(), Jt = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  BOOKMARK_PANEL_PINNED_KEY: bt,
  BookmarksService: wt,
  bookmarksService: se
}, Symbol.toStringTag, { value: "Module" })), De = () => window;
let oe = !1, ue, Re, de;
function ct(t) {
  return g.getPageNames().filter((e) => e !== t).map((e) => ({ id: e, name: g.getPageLabel(e) }));
}
function ut() {
  if (!E.isOpen || !E.activeFolder) return;
  const t = g.getState(), e = E.activeFolder;
  W.setLinks(t.links.filter((i) => (i.group || "常用网站") === e));
  const o = /* @__PURE__ */ new Map();
  for (const i of t.links) {
    const a = i.group || "常用网站";
    o.has(a) || o.set(a, []), o.get(a).push(i);
  }
  const s = new Map(Object.keys(t.folders).map((i) => [i, tt(t.folders, i)])), r = /* @__PURE__ */ new Map();
  for (const i of s.values()) i && r.set(i, (r.get(i) || 0) + 1);
  W.setFolders([...s].filter(([, i]) => i === e).map(([i]) => ({
    groupName: i,
    links: o.get(i) || [],
    count: (o.get(i)?.length || 0) + (r.get(i) || 0)
  })), tt(t.folders, e));
}
const Zt = {
  openEditor(t) {
    pt.openEditDialog(t || {});
  },
  openFolder(t = E.activeFolder) {
    if (!t) return;
    const o = g.getState().links.filter((s) => (s.group || "常用网站") === t);
    W.openFolder(t, o), ut();
  },
  openLinkMenu(t, e) {
    e?.preventDefault?.(), ie.openLinkMenu(t, ct(t.page || "常用网站"), e?.clientX || 0, e?.clientY || 0);
  },
  openFolderMenu(t, e, o) {
    e?.preventDefault?.();
    const s = g.getState(), r = o || s.activePage;
    ie.openFolderMenu(
      t,
      g.getGroupSize(t) === "small" ? "扩大为大收藏夹" : "缩小为小收藏夹",
      ct(r),
      e?.clientX || 0,
      e?.clientY || 0
    );
  },
  openPageMenu(t, e) {
    e?.preventDefault?.(), ie.openPageMenu(
      t,
      g.getPageLabel(t),
      g.getPageNames().length > 1,
      e?.clientX || 0,
      e?.clientY || 0
    );
  },
  async locateLink(t) {
    if (!t) return !1;
    await g.ready;
    const e = g.getState().links.find((r) => String(r.id) === String(t));
    if (!e) return !1;
    const o = e.page || "常用网站";
    g.getState().activePage !== o && await g.setPage(o);
    const s = e.group || "常用网站";
    return s !== "常用网站" ? this.openFolder(s) : E.isOpen && W.closeFolder(), setTimeout(() => {
      const r = `[data-launcher-id="${e.id}"]`, i = document.querySelector(r);
      i && (i.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" }), i.classList.remove("launcher-locate-highlight"), i.offsetWidth, i.classList.add("launcher-locate-highlight"), setTimeout(() => {
        i.classList.remove("launcher-locate-highlight");
      }, 3200));
    }, 120), !0;
  },
  render() {
    const t = g.getState(), e = g.getPageNames();
    ge.update({
      ...t,
      pages: e,
      activePage: e.includes(t.activePage) ? t.activePage : e[0]
    }), ut();
  },
  start() {
    oe || (oe = !0, ge.setActions({
      openFolder: (t) => this.openFolder(t),
      deleteFolder: kt,
      openLinkMenu: (t, e) => this.openLinkMenu(t, e),
      openFolderMenu: (t, e, o) => this.openFolderMenu(t, o, e),
      openPageMenu: (t, e) => this.openPageMenu(t, e)
    }), W.setActionHandler((t, e) => {
      t === "close" ? W.closeFolder() : t === "folder:open" && typeof e == "string" ? this.openFolder(e) : t === "link:contextmenu" && e?.link && this.openLinkMenu(e.link, e);
    }), Re = g.subscribe(() => {
      this.render();
    }), de = (t, e) => {
      if (e !== "local") return;
      const o = {
        quickLinks: "links",
        quickLinkGroupSizes: "groupSizes",
        launcherFolders: "folders",
        launcherPages: "pages",
        launcherPageLabels: "pageLabels",
        launcherActivePage: "activePage"
      }, s = {};
      for (const [r, i] of Object.entries(o)) {
        if (!(r in t)) continue;
        const a = t[r].newValue;
        s[i] = i === "links" ? Array.isArray(a) ? a : [] : i === "pages" ? Array.isArray(a) && a.length ? a : ["常用网站"] : i === "activePage" ? a || "常用网站" : a || {};
      }
      Object.keys(s).length && (g.updateState(s), this.render());
    }, De().chrome?.storage?.onChanged?.addListener(de));
  },
  init() {
    return this.start(), ue || (ue = (async () => {
      await g.ready;
      const t = De().chrome;
      if (!oe) return;
      const e = await t?.storage?.local?.get("quickLinksReady") || {};
      oe && (e.quickLinksReady || await t?.storage?.local?.set({ quickLinksReady: !0 }), oe && this.render());
    })().catch((t) => {
      throw ue = void 0, t;
    }), ue);
  },
  stop() {
    oe = !1, Re?.(), Re = void 0, de && De().chrome?.storage?.onChanged?.removeListener(de), de = void 0, W.setActionHandler(null), ge.setActions({
      openFolder: void 0,
      deleteFolder: void 0,
      openLinkMenu: void 0,
      openFolderMenu: void 0,
      openPageMenu: void 0
    });
  }
}, H = {
  searchProviders: Ne(/* @__PURE__ */ new Map()),
  menuProviders: Ne(/* @__PURE__ */ new Map())
};
function eo(t, e, o) {
  return new Promise((s) => {
    const r = new AbortController();
    let i = !1, a;
    const c = (d = []) => {
      i || (i = !0, clearTimeout(a), o?.removeEventListener("abort", n), s(d), r.abort());
    }, n = () => c();
    if (o?.aborted) {
      c();
      return;
    }
    o?.addEventListener("abort", n, { once: !0 }), a = setTimeout(n, 1500), Promise.resolve().then(() => i ? [] : t.provideSuggestions(e, r.signal)).then((d) => {
      if (i) return;
      const f = [];
      for (const b of Array.isArray(d) ? d.slice(0, 10) : [])
        if (!(!b || typeof b.title != "string" || typeof b.url != "string"))
          try {
            const u = new URL(b.url);
            if (!["http:", "https:"].includes(u.protocol) || u.username || u.password) continue;
            f.push({
              id: JSON.stringify(["plugin", t.id, f.length]),
              title: b.title.slice(0, 200),
              url: u.href,
              meta: typeof b.meta == "string" ? b.meta.slice(0, 300) : t.name,
              badge: { text: t.name }
            });
          } catch {
          }
      c(f);
    }).catch(() => c());
  });
}
const to = {
  // --- A. 搜索挂载槽 (Search Slot) ---
  registerSearchProvider(t) {
    if (!t.id.trim() || typeof t.provideSuggestions != "function") throw new Error("搜索提供者 ID 和函数不能为空");
    const e = { ...t };
    return H.searchProviders.set(t.id, e), () => {
      H.searchProviders.get(t.id) === e && H.searchProviders.delete(t.id);
    };
  },
  unregisterSearchProvider(t) {
    H.searchProviders.delete(t);
  },
  /** 聚合调用所有插件注册的搜索建议提供者 */
  async querySearchProviders(t, e) {
    const o = t.trim();
    if (!o) return [];
    const s = [...H.searchProviders.values()].sort((i, a) => (i.priority ?? 100) - (a.priority ?? 100)), r = await Promise.all(s.map(
      (i) => eo(i, o, e)
    ));
    return e?.aborted ? [] : r.flatMap(
      (i, a) => H.searchProviders.get(s[a].id) === s[a] ? i : []
    ).slice(0, 40);
  },
  // --- B. 右键菜单挂载槽 (Context Menu Slot) ---
  registerMenuProvider(t) {
    if (!t.id.trim()) throw new Error("菜单提供者 ID 不能为空");
    const e = /* @__PURE__ */ new Set();
    for (const s of t.actions) {
      if (!s.id.trim() || e.has(s.id) || typeof s.execute != "function") throw new Error("菜单动作 ID 不能为空或重复，且须提供执行函数");
      e.add(s.id);
    }
    const o = { ...t, actions: t.actions.map((s) => ({ ...s })) };
    return H.menuProviders.set(t.id, o), () => {
      H.menuProviders.get(t.id) === o && H.menuProviders.delete(t.id);
    };
  },
  unregisterMenuProvider(t) {
    H.menuProviders.delete(t);
  },
  /** 获取适用于指定目标的插件右键菜单动作 */
  getMenuActionsForTarget(t) {
    const e = [];
    for (const o of H.menuProviders.values())
      for (const s of o.actions) {
        const r = s.targetKind || "all";
        if (r === "all" || r === t.kind) {
          const i = () => H.menuProviders.get(o.id) === o;
          e.push({
            ...s,
            id: JSON.stringify([o.id, s.id]),
            disabled: (a) => {
              if (!i()) return !0;
              try {
                return !!s.disabled?.({ ...a, source: t.source });
              } catch {
                return !0;
              }
            },
            execute: (a) => {
              const c = { ...a, source: t.source };
              if (!(!i() || s.disabled?.(c)))
                return s.execute(c);
            }
          });
        }
      }
    return e;
  }
};
function we(t) {
  try {
    const e = new URL(t.trim());
    return !["http:", "https:", "ftp:", "file:", "chrome:", "edge:", "about:"].includes(e.protocol) || e.username || e.password ? "" : e.href;
  } catch {
    return "";
  }
}
function oo(t, e, o) {
  const s = Ot(t, e, o);
  if (typeof s == "number" && s > 0) return s;
  const r = (u) => u.normalize("NFKC").toLowerCase().trim(), i = r(t), a = r(e), c = r(o);
  if (!i) return 0;
  const n = a === i ? 100 : a.startsWith(i) ? 85 : a.includes(i) ? 70 : 0;
  let d = "";
  try {
    d = new URL(o).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
  }
  const f = d === i ? 95 : d.startsWith(i) ? 80 : c.includes(i) ? 60 : 0;
  if (n || f) return Math.max(n, f);
  const b = i.split(/\s+/).filter(Boolean);
  return b.length > 1 && b.every((u) => a.includes(u)) ? 55 : b.length > 1 && b.every((u) => (a + " " + c).includes(u)) ? 45 : 0;
}
function so(t, e, o = 40) {
  const s = /* @__PURE__ */ new Map();
  for (const r of e) {
    const { item: i } = r, a = i.url ? we(i.url) : r.source === "plugin" ? "plugin:" + i.id : "";
    if (!a) continue;
    const c = oo(t, i.title || "", i.url || "") || (r.fuzzyMatch ? 15 : 0);
    if (!c) continue;
    const n = s.get(a);
    n ? (n.sources.add(r.source), n.visitedAt = Math.max(n.visitedAt, r.visitedAt || 0), n.score = Math.max(n.score, c), n.candidate.source === "history" && r.source !== "history" && (n.candidate = r), r.item.launcherLinkId && !n.candidate.item.launcherLinkId && (n.candidate.item.launcherLinkId = r.item.launcherLinkId), r.item.bookmarkId && !n.candidate.item.bookmarkId && (n.candidate.item.bookmarkId = r.item.bookmarkId)) : s.set(a, { candidate: r, score: c, visitedAt: r.visitedAt || 0, sources: /* @__PURE__ */ new Set([r.source]), order: s.size });
  }
  return [...s.values()].sort((r, i) => i.score - r.score || i.visitedAt - r.visitedAt || r.order - i.order).slice(0, o).map(({ candidate: r, sources: i }) => {
    const a = [i.has("launcher") ? "常用网站" : "", i.has("bookmark") ? "书签" : "", i.has("history") ? "历史" : ""].filter(Boolean);
    return {
      ...r.item,
      badge: a.length ? { ...r.item.badge, text: a.join(" · ") } : r.item.badge,
      sources: Array.from(i),
      launcherLinkId: r.item.launcherLinkId,
      bookmarkId: r.item.bookmarkId
    };
  });
}
const yt = "tab-project:quick-workspace-search", Ve = "tab-project:quick-workspace-search:v1";
function Ue(t) {
  if (!t || !["bilibili", "github", "netease"].includes(t.target) || typeof t.keyword != "string") return null;
  const e = t.keyword.trim();
  if (!e || e.length > 1024) return null;
  const o = { target: t.target, keyword: e };
  return t.target === "github" && ["exact", "fuzzy", "topic", "smart"].includes(t.githubRule) && (o.githubRule = t.githubRule), o;
}
function dt() {
  return typeof location < "u" && location.pathname.endsWith("/newtab-search.html");
}
async function ro(t) {
  const e = Ue(t);
  if (!e) throw new Error("搜索内容无效或过长。");
  const o = chrome.runtime.getURL("newtab.html");
  let s = [];
  try {
    s = await chrome.tabs.query({});
  } catch {
  }
  const r = s.filter((i) => Number.isInteger(i.id) && typeof i.url == "string" && i.url.split(/[?#]/, 1)[0] === o).sort((i, a) => (a.lastAccessed || 0) - (i.lastAccessed || 0));
  for (const i of r) {
    const a = Date.now() + 1500;
    let c;
    try {
      c = await Promise.race([
        chrome.runtime.sendMessage({ type: yt, targetTabId: i.id, expires: a, request: e }),
        new Promise((n) => setTimeout(() => n(null), 1500))
      ]);
    } catch {
    }
    if (c?.ok === !0) {
      try {
        i.windowId != null && await chrome.windows.update(i.windowId, { focused: !0 }), await chrome.tabs.update(i.id, { active: !0 });
      } catch {
        throw new Error("搜索已发送到主标签页，但未能切换过去；请手动打开主标签页查看。");
      }
      return;
    }
  }
  try {
    sessionStorage.setItem(Ve, JSON.stringify({ request: e, expires: Date.now() + 6e4 }));
  } catch {
    throw new Error("无法保存搜索请求，请先打开主标签页重试。");
  }
  location.assign(o);
}
function Vo(t) {
  let e = !0;
  const o = (s, r, i) => {
    if (s?.type !== yt || r?.id !== chrome.runtime.id || typeof r?.url != "string" || r.url.split(/[?#]/, 1)[0] !== chrome.runtime.getURL("newtab-search.html")) return;
    const a = Ue(s.request);
    if (!(!a || !Number.isInteger(s.targetTabId) || typeof s.expires != "number" || s.expires <= Date.now() || s.expires > Date.now() + 5e3))
      return chrome.tabs.getCurrent().then((c) => {
        !e || c?.id !== s.targetTabId || Date.now() >= s.expires || (t(a), i({ ok: !0 }));
      }).catch(() => {
      }), !0;
  };
  chrome.runtime.onMessage.addListener(o);
  try {
    const s = sessionStorage.getItem(Ve);
    if (s) {
      sessionStorage.removeItem(Ve);
      const r = JSON.parse(s), i = Ue(r?.request);
      i && typeof r.expires == "number" && r.expires > Date.now() && r.expires <= Date.now() + 6e4 && t(i);
    }
  } catch {
  }
  return () => {
    e = !1, chrome.runtime.onMessage.removeListener(o);
  };
}
const ht = "logicweaverLauncherSearchMode", gt = ["web", "bilibili", "github", "netease", "qcc"], ft = [
  {
    id: "slash_bm",
    title: "/bm [关键词]",
    meta: "限定范围：仅在浏览器书签中快速查找",
    type: "slash-command",
    rawCommand: "/bm ",
    badge: { className: "badge-bookmark", text: "书签限定", icon: "🔖" }
  },
  {
    id: "slash_sites",
    title: "/sites [关键词]",
    meta: "限定范围：仅在首页常用网站与分类中快速查找",
    type: "slash-command",
    rawCommand: "/sites ",
    badge: { className: "badge-launcher", text: "常用网站", icon: "⭐" }
  }
];
typeof window < "u" && window.addEventListener("logicweaver:search-engine-updated", (t) => {
  if (t?.detail && typeof localStorage < "u")
    try {
      localStorage.setItem("searchEngine", t.detail);
    } catch {
    }
});
const Oe = "logicweaver_search_click_history";
class re {
  constructor() {
    this.currentMode = "web", this.suggestionEpoch = 0, this.suggestTimer = 0, this.abortController = null, this.biliRecCache = [], this.clickHistory = [], this.initHistory(), this.initMode(), this.bindController();
  }
  get webScope() {
    const e = l.query.trim();
    return /^\/bm[\s:]/i.test(e) ? "bookmarks" : /^\/sites[\s:]/i.test(e) ? "launcher" : "all";
  }
  static getInstance() {
    return re.instance || (re.instance = new re()), re.instance;
  }
  isSearchQueryUrl(e, o) {
    if (!e) return !1;
    try {
      const s = new URL(e), r = s.hostname.toLowerCase(), i = s.pathname.toLowerCase();
      if (r.includes("qcc.com") && i.includes("/search") || r.includes("bing.com") && i.includes("/search") || r.includes("google.com") && i.includes("/search") || r.includes("baidu.com") && (i.includes("/s") || i.includes("/search")) || r.includes("tianyancha.com") && i.includes("/search") || r.includes("aiqicha.baidu.com") && i.includes("/s"))
        return !0;
    } catch {
    }
    return !!(o && (/^在\s*(企查查|天眼查|爱企查|Bing|百度|Google)\s*搜索/i.test(o) || /^Bing\s*搜索/i.test(o)));
  }
  initHistory() {
    if (typeof localStorage < "u")
      try {
        const e = localStorage.getItem(Oe);
        if (e) {
          const o = JSON.parse(e);
          Array.isArray(o) && (this.clickHistory = o.filter((s) => s && typeof s.url == "string" && typeof s.title == "string" && we(s.url) && Number.isFinite(s.visitedAt) && !this.isSearchQueryUrl(s.url, s.title)).sort((s, r) => r.visitedAt - s.visitedAt).slice(0, 30), this.clickHistory.length !== o.length && localStorage.setItem(Oe, JSON.stringify(this.clickHistory)));
        }
      } catch {
      }
  }
  recordSearchClick(e) {
    if (!e.url || !we(e.url)) return;
    const o = e.url.trim();
    if (this.isSearchQueryUrl(o, e.title))
      return;
    this.clickHistory = this.clickHistory.filter((i) => i.url !== o);
    let s = "web";
    const r = e.badge?.text || "";
    if (r.includes("常用网站") ? s = "launcher" : r.includes("书签") ? s = "bookmark" : r.includes("提炼") && (s = "history"), this.clickHistory.unshift({
      url: o,
      title: e.title || o,
      iconSrc: e.iconSrc,
      sourceType: s,
      visitedAt: Date.now()
    }), this.clickHistory.length > 30 && (this.clickHistory = this.clickHistory.slice(0, 30)), typeof localStorage < "u")
      try {
        localStorage.setItem(Oe, JSON.stringify(this.clickHistory));
      } catch {
      }
  }
  initMode() {
    if (typeof localStorage < "u") {
      const e = localStorage.getItem(ht);
      e && gt.includes(e) && (this.currentMode = e);
    }
    h.setMode(this.currentMode);
  }
  bindController() {
    h.setCycleModeAction(() => this.cycleMode()), h.setQueryAction((e) => this.scheduleSuggestions(e)), h.setClearAction(() => this.clearSuggestions()), h.setSubmitAction((e) => this.submit(e)), h.setFocusAction(() => this.handleFocus()), h.setSuggestionClickAction((e) => this.handleSuggestionClick(e));
  }
  getMode() {
    return this.currentMode;
  }
  setMode(e) {
    !ke.value.find((s) => s.id === e && s.enabled) && !gt.includes(e) && (e = Je.value[0]?.id || "web"), this.currentMode = e, typeof localStorage < "u" && localStorage.setItem(ht, e), h.setMode(e), l.query.trim() ? this.scheduleSuggestions(l.query) : this.clearSuggestions();
  }
  cycleMode() {
    const e = Je.value;
    if (!e || e.length === 0) return;
    const o = e.findIndex((r) => r.id === this.currentMode), s = e[(o + 1) % e.length] || e[0];
    this.setMode(s.id);
  }
  scheduleSuggestions(e) {
    clearTimeout(this.suggestTimer), this.abortController?.abort(), ++this.suggestionEpoch;
    const o = e.trim();
    if (!o) {
      this.clearSuggestions(), this.currentMode === "web" && this.loadWebRecentRecommendations();
      return;
    }
    h.setSuggestions([]), this.suggestTimer = window.setTimeout(() => {
      this.fetchSuggestions(o);
    }, 180);
  }
  handleFocus() {
    if (l.query.trim()) {
      this.currentMode === "web" && this.scheduleSuggestions(l.query);
      return;
    }
    l.query.trim() || (this.currentMode === "web" ? this.loadWebRecentRecommendations(!0) : this.currentMode === "bilibili" ? this.loadBilibiliRecommendations(!0) : this.currentMode === "github" ? this.loadGithubRecentRecommendations(!0) : this.currentMode === "netease" ? this.loadNeteaseRecentRecommendations(!0) : this.currentMode === "qcc" && this.loadQccRecommendations(!0));
  }
  clearSuggestions() {
    clearTimeout(this.suggestTimer), ++this.suggestionEpoch, this.abortController?.abort(), h.setSuggestions([]);
  }
  async loadWebRecentRecommendations(e = !1) {
    if (this.currentMode !== "web" || l.query.trim()) return;
    this.initHistory();
    const o = /* @__PURE__ */ new Set(), s = this.clickHistory.flatMap((r) => {
      const i = we(r.url);
      return !i || o.has(i) ? [] : (o.add(i), [{
        id: `hist_${encodeURIComponent(i)}`,
        title: r.title,
        meta: r.url,
        url: r.url,
        iconSrc: typeof r.iconSrc == "string" ? r.iconSrc : void 0,
        badge: {
          className: r.sourceType === "bookmark" ? "badge-bookmark" : r.sourceType === "launcher" ? "badge-launcher" : "badge-bing",
          text: r.sourceType === "bookmark" ? "历史书签" : r.sourceType === "launcher" ? "历史网站" : "历史访问",
          icon: "🕒"
        }
      }]);
    }).slice(0, 10);
    h.setSuggestions(s);
  }
  async loadNeteaseRecentRecommendations(e = !1) {
    const o = this.suggestionEpoch;
    let s = Ze.getRecentSongs();
    if (!s.length)
      try {
        s = await Ze.fetchAccountRecentSongs(10);
      } catch {
      }
    if (o !== this.suggestionEpoch || this.currentMode !== "netease" || l.query.trim()) return;
    if (!s.length) {
      this.clearSuggestions();
      return;
    }
    const r = s.slice(0, 10).map((i) => {
      const a = (i.artists || i.ar || []).map((c) => c.name).join(" / ") || "网易云音乐";
      return {
        id: `recent_${i.id}`,
        title: i.name,
        meta: a,
        iconSrc: i.al?.picUrl || i.album?.picUrl || "assets/netease.svg",
        url: `https://music.163.com/#/song?id=${i.id}`,
        type: "netease-play",
        rawSong: i,
        badge: { className: "badge-netease", text: "最近听过", icon: "🎵" }
      };
    });
    o === this.suggestionEpoch && !l.query.trim() && this.currentMode === "netease" && (h.setSuggestions(r), h.setSuggestionsVisible(!0));
  }
  async fetchSuggestions(e) {
    clearTimeout(this.suggestTimer), ++this.suggestionEpoch, this.abortController?.abort(), this.abortController = new AbortController();
    const o = this.abortController.signal;
    try {
      const s = e.trim();
      if (s.startsWith("/") && !s.includes(" ")) {
        const r = s.toLowerCase(), i = ft.filter((a) => a.rawCommand?.toLowerCase().startsWith(r) || a.title.toLowerCase().startsWith(r));
        h.setSuggestions(i.length > 0 ? i : ft), h.setSuggestionsVisible(!0);
        return;
      }
      if (s.startsWith("/bm ") || s.startsWith("/bm:")) {
        const r = s.replace(/^\/bm[\s:]*/i, "");
        await this.fetchWebSuggestions(r, o, "bookmarks");
      } else if (s.startsWith("/sites ") || s.startsWith("/sites:")) {
        const r = s.replace(/^\/sites[\s:]*/i, "");
        await this.fetchWebSuggestions(r, o, "launcher");
      } else this.currentMode === "bilibili" ? await this.fetchBilibiliSuggestions(e, o) : this.currentMode === "github" ? await this.fetchGithubSuggestions(e, o) : this.currentMode === "netease" ? await this.fetchNeteaseSuggestions(e, o) : this.currentMode === "qcc" ? await this.fetchQccSuggestions(e) : this.currentMode === "web" ? await this.fetchWebSuggestions(e, o) : await this.fetchCustomSlotSuggestions(e, o);
    } catch (s) {
      s.name !== "AbortError" && console.warn("[SearchService] Fetch suggestions error:", s);
    }
  }
  async fetchBilibiliSuggestions(e, o) {
    const s = `https://api.bilibili.com/x/web-interface/search/type?search_type=video&keyword=${encodeURIComponent(e)}&page=1&page_size=10`, i = await (await fetch(s, { signal: o })).json();
    if (o.aborted) return;
    const c = (Array.isArray(i?.data?.result) ? i.data.result : []).slice(0, 8).map((n) => {
      const d = n.bvid || (n.param && String(n.param).startsWith("BV") ? n.param : ""), f = (n.title || "").replace(/<[^>]+>/g, ""), b = String(n.pic || "").replace(/^http:/, "https:"), u = b.startsWith("//") ? `https:${b}` : b;
      return {
        id: d,
        title: f,
        meta: `${n.author || ""} · ${n.play ? n.play + "播放" : ""}`,
        iconSrc: u,
        url: `https://www.bilibili.com/video/${d}`,
        badge: { className: "badge-bilibili", text: "B站", icon: "📺" }
      };
    });
    c.unshift({
      id: `search-${e}`,
      title: `在 B站 搜索 “${e}”`,
      meta: "按 Enter 或点击在插件内搜索视频",
      iconSrc: "assets/bilibili.svg",
      type: "bilibili-search-trigger",
      rawQuery: e
    }), h.setSuggestions(c);
  }
  async loadBilibiliRecommendations(e = !1) {
    const o = this.suggestionEpoch;
    if (this.biliRecCache.length) {
      o === this.suggestionEpoch && !l.query.trim() && this.currentMode === "bilibili" && (h.setSuggestions(this.biliRecCache), h.setSuggestionsVisible(!0));
      return;
    }
    try {
      const r = await (await fetch("https://api.bilibili.com/x/web-interface/index/top/rcmd?fresh_type=3&feed_version=V8&fresh_idx_1h=1&fetch_row=1&fresh_idx=1&brush=1")).json();
      if (r?.code === 0 && Array.isArray(r?.data?.item)) {
        const i = r.data.item.slice(0, 6).map((a) => {
          const c = a.bvid || "", n = String(a.pic || "").replace(/^http:/, "https:"), d = n.startsWith("//") ? `https:${n}` : n, f = a.owner?.name || "";
          return {
            id: c,
            title: a.title || "",
            meta: `${f} · 推荐视频`,
            iconSrc: d,
            url: `https://www.bilibili.com/video/${c}`,
            badge: { className: "badge-bilibili", text: "B站", icon: "📺" }
          };
        });
        this.biliRecCache = i, o === this.suggestionEpoch && !l.query.trim() && this.currentMode === "bilibili" && (h.setSuggestions(i), h.setSuggestionsVisible(!0));
      }
    } catch {
    }
  }
  async getLocalGithubRepos() {
    if (typeof chrome < "u" && chrome.storage?.local)
      try {
        const o = (await chrome.storage.local.get(["ghStarredCache"]))?.ghStarredCache;
        if (o?.pages && typeof o.pages == "object") {
          const s = [];
          return Object.values(o.pages).forEach((r) => {
            Array.isArray(r) && s.push(...r);
          }), s;
        }
      } catch {
      }
    return [];
  }
  async loadGithubRecentRecommendations(e = !1) {
    const o = this.suggestionEpoch, s = await this.getLocalGithubRepos();
    if (o !== this.suggestionEpoch || this.currentMode !== "github" || l.query.trim()) return;
    if (!s.length) {
      this.clearSuggestions();
      return;
    }
    const r = s.slice(0, 8).map((i) => ({
      id: `gh-rec-${i.id || i.name}`,
      title: i.full_name || i.name,
      meta: `${i.description || "已星标仓库"} · ⭐ ${ve(i.stargazers_count || 0)}${i.language ? " · " + i.language : ""}`,
      iconSrc: i.owner?.avatar_url || "assets/nav-github.svg",
      url: i.html_url || `https://github.com/${i.full_name || i.name}`,
      badge: { className: "badge-github", text: "星标项目", icon: "★" }
    }));
    h.setSuggestions(r), h.setSuggestionsVisible(!0);
  }
  async fetchGithubSuggestions(e, o) {
    const s = await this.getLocalGithubRepos();
    if (o.aborted) return;
    const r = e.trim().toLowerCase(), a = s.filter((u) => (u.name || u.full_name || "").toLowerCase().includes(r) || (u.description || "").toLowerCase().includes(r)).slice(0, 6).map((u) => ({
      id: String(u.id || u.name),
      title: u.full_name || u.name,
      meta: `${u.description || "已星标仓库"} · ⭐ ${ve(u.stargazers_count || 0)}`,
      iconSrc: u.owner?.avatar_url || "assets/nav-github.svg",
      url: u.html_url || `https://github.com/${u.full_name || u.name}`,
      badge: { className: "badge-github", text: "已星标", icon: "★" }
    })), c = be(), n = { exact: "精确", fuzzy: "模糊", topic: "标签", smart: "智能" }, d = { exact: "🎯", fuzzy: "🌊", topic: "🏷️", smart: "✨" }, f = n[c] || "精确", b = d[c] || "🎯";
    a.unshift({
      id: `gh-search-${e}`,
      title: `在 GitHub 搜索 “${e}”`,
      meta: "按 Enter 或点击在插件内搜索仓库",
      iconSrc: "assets/nav-github.svg",
      type: "github-search-trigger",
      rawQuery: e,
      badge: { className: "badge-github", text: f, icon: b }
    }), o.aborted || h.setSuggestions(a);
  }
  async searchGithubOnline(e) {
    const o = e.trim();
    if (!o) return;
    this.abortController?.abort();
    const s = new AbortController();
    this.abortController = s;
    const r = ++this.suggestionEpoch, i = this.currentMode, a = () => !s.signal.aborted && this.abortController === s && r === this.suggestionEpoch && i === this.currentMode && l.query.trim() === o, c = be(), n = { exact: "精确", fuzzy: "模糊", topic: "标签", smart: "智能" }, d = { exact: "🎯", fuzzy: "🌊", topic: "🏷️", smart: "✨" }, f = n[c] || "精确", b = d[c] || "🎯";
    h.setSuggestions([
      {
        id: "gh-search-loading",
        title: `正在以「${f}」模式搜索 GitHub 仓库…`,
        meta: `关键词：“${o}”，请稍候…`,
        iconSrc: "assets/nav-github.svg",
        badge: { className: "badge-github", text: "搜索中", icon: "⏳" }
      }
    ]), h.setSuggestionsVisible(!0);
    let u = o;
    if (c === "exact")
      u = `"${o}" in:name,description`;
    else if (c === "topic")
      u = `topic:${o.replace(/\s+/g, "-")}`;
    else if (c === "smart") {
      const C = $t[o.toLowerCase()] || [];
      C.length > 0 && (u = `${o} ${C.slice(0, 3).join(" OR ")}`);
    }
    try {
      const C = await Ht(s.signal);
      if (!a()) return;
      const { data: A } = await Vt(`/search/repositories?q=${encodeURIComponent(u)}&sort=stars&order=desc&per_page=10`, { headers: C, signal: s.signal, maxBytes: 1024 * 1024 });
      if (!a()) return;
      if (!Array.isArray(A?.items)) throw new ot("format", "GitHub 搜索响应格式异常，没有当作空结果。");
      const x = A.items;
      if (!x.length) {
        h.setSuggestions([
          {
            id: `gh-empty-${o}`,
            title: `未找到与 “${o}” 相关的 GitHub 仓库`,
            meta: "可点击切换右侧规则（精确/模糊/标签/智能）或按 Enter 网页直达",
            iconSrc: "assets/nav-github.svg",
            url: `https://github.com/search?q=${encodeURIComponent(o)}`,
            badge: { className: "badge-github", text: "无结果", icon: "∅" }
          }
        ]);
        return;
      }
      const V = x.map((O) => ({
        id: `gh-online-${O.id}`,
        title: O.full_name || O.name,
        meta: `${O.description || "暂无描述"} · ⭐ ${ve(O.stargazers_count || 0)}${O.language ? " · " + O.language : ""}`,
        iconSrc: O.owner?.avatar_url || "assets/nav-github.svg",
        url: O.html_url || `https://github.com/${O.full_name || O.name}`,
        badge: { className: "badge-github", text: f, icon: b }
      }));
      V.unshift({
        id: `gh-header-${o}`,
        title: `GitHub「${f}」搜索结果 (${x.length} 个)`,
        meta: "点击仓库条目直接访问 · 回车可在 GitHub 网页完整查看",
        iconSrc: "assets/nav-github.svg",
        url: `https://github.com/search?q=${encodeURIComponent(o)}`,
        badge: { className: "badge-github", text: "回车直达", icon: "↵" }
      }), h.setSuggestions(V), h.setSuggestionsVisible(!0);
    } catch (C) {
      if (!a()) return;
      h.setSuggestions([
        {
          id: `gh-error-${o}`,
          title: `GitHub 检索失败：${C instanceof ot ? C.message : "响应处理异常"}`,
          meta: "请按具体错误检查账号、权限或网络；按 Enter 可直接跳转网页版搜索",
          iconSrc: "assets/nav-github.svg",
          url: `https://github.com/search?q=${encodeURIComponent(o)}`,
          badge: { className: "badge-github", text: "网页重试", icon: "⚠" }
        }
      ]), h.setSuggestionsVisible(!0);
    }
  }
  async fetchNeteaseSuggestions(e, o) {
    try {
      const s = `https://music.163.com/api/search/get/web?csrf_token=&hlpretag=&hlposttag=&s=${encodeURIComponent(e)}&type=1&offset=0&total=true&limit=8`, i = await (await fetch(s, { signal: o })).json();
      if (o.aborted) return;
      const c = (i.result?.songs || []).map((n) => ({
        id: `ne_${n.id}`,
        title: n.name,
        meta: (n.artists || []).map((d) => d.name).join(" / ") || "网易云音乐",
        iconSrc: "assets/netease.svg",
        type: "netease-search-trigger",
        rawQuery: n.name,
        badge: { className: "badge-netease", text: "网易云", icon: "🎵" }
      }));
      c.unshift({
        id: `ne-search-${e}`,
        title: `在 网易云音乐 搜索 “${e}”`,
        meta: "按 Enter 或点击在网易云插件内搜索",
        iconSrc: "assets/netease.svg",
        type: "netease-search-trigger",
        rawQuery: e
      }), h.setSuggestions(c);
    } catch {
    }
  }
  async fetchWebSuggestions(e, o, s = "all") {
    if (!e.trim() || o.aborted) return;
    const r = [], i = (n) => {
      try {
        return chrome.runtime.getURL(`_favicon/?pageUrl=${encodeURIComponent(n)}&size=32`);
      } catch {
        return;
      }
    }, a = () => {
      if (o.aborted) return;
      const n = so(e, r);
      if (s === "all") {
        const d = et();
        n.push({
          id: `${d.id}-${e}`,
          title: `${d.shortName} 搜索 “${e}”`,
          meta: `按 Enter 默认使用 ${d.name} 检索`,
          url: d.buildUrl(e),
          badge: { className: d.badgeClass, text: d.shortName, icon: "⌕" }
        });
      }
      h.setSuggestions(n);
    };
    if (s === "all") {
      this.initHistory();
      for (const n of this.clickHistory) r.push({
        source: "history",
        visitedAt: n.visitedAt,
        item: {
          id: `hist_${encodeURIComponent(n.url)}`,
          title: n.title,
          meta: n.url,
          url: n.url,
          iconSrc: typeof n.iconSrc == "string" ? n.iconSrc : i(n.url),
          badge: { className: "badge-bing", text: "历史", icon: "🕒" }
        }
      });
    }
    if (s === "all" || s === "launcher")
      for (const n of g.getState().links || [])
        n.url && r.push({ source: "launcher", item: {
          id: `launcher_${n.id}`,
          title: n.title || n.url,
          meta: n.url,
          url: n.url,
          launcherLinkId: String(n.id),
          iconSrc: g.getCachedIcon(n.url) || n.customIcon || n.icon || i(n.url),
          badge: { className: "badge-launcher", text: "常用网站", icon: "⭐" }
        } });
    if (a(), (s === "all" || s === "bookmarks") && typeof chrome < "u" && chrome.bookmarks?.search)
      try {
        let n = await se.searchBookmarksViaWorker(e, 100, o);
        if (o.aborted || (n === null && (n = await chrome.bookmarks.search(e)), o.aborted)) return;
        const d = await se.getIgnoredFolders();
        if (await se.ensureBookmarkData(), o.aborted) return;
        const f = se.getBookmarkFolderMap();
        for (const b of n || [])
          !b.url || se.isBookmarkIgnored(b, d, f) || r.push({ source: "bookmark", fuzzyMatch: !0, item: {
            id: `bm_${b.id}`,
            title: b.title || b.url,
            meta: b.url,
            url: b.url,
            bookmarkId: String(b.id),
            iconSrc: i(b.url),
            badge: { className: "badge-bookmark", text: "书签", icon: "🔖" }
          } });
      } catch {
      }
    if (o.aborted || (a(), s !== "all")) return;
    const c = await to.querySearchProviders(e, o);
    if (!o.aborted) {
      for (const n of c) r.push({ item: n, source: "plugin", fuzzyMatch: !0 });
      c.length && a();
    }
  }
  async loadQccRecommendations(e = !1) {
    const o = [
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
    (e || !l.query.trim() && this.currentMode === "qcc") && (h.setSuggestions(o), h.setSuggestionsVisible(!0));
  }
  async fetchQccSuggestions(e) {
    const o = e.trim();
    if (!o) {
      h.setSuggestions([]);
      return;
    }
    const s = [
      {
        id: `qcc-${o}`,
        title: `在 企查查 搜索 “${o}”`,
        meta: "按 Enter 或点击直达企查查企业结果",
        url: `https://www.qcc.com/web/search?key=${encodeURIComponent(o)}`,
        badge: { className: "badge-qcc", text: "企查查", icon: "🏢" }
      },
      {
        id: `tyc-${o}`,
        title: `在 天眼查 搜索 “${o}”`,
        meta: "天眼查企业商业征信与工商档案",
        url: `https://www.tianyancha.com/search?key=${encodeURIComponent(o)}`,
        badge: { className: "badge-tyc", text: "天眼查", icon: "👁️" }
      },
      {
        id: `aqc-${o}`,
        title: `在 爱企查 搜索 “${o}”`,
        meta: "百度爱企查免费基础工商信息查询",
        url: `https://aiqicha.baidu.com/s?q=${encodeURIComponent(o)}`,
        badge: { className: "badge-aqc", text: "爱企查", icon: "🔍" }
      }
    ];
    h.setSuggestions(s);
  }
  async fetchCustomSlotSuggestions(e, o) {
    const s = e.trim();
    if (!s) {
      h.setSuggestions([]);
      return;
    }
    const r = ke.value.find((a) => a.id === this.currentMode);
    if (!r) {
      await this.fetchWebSuggestions(e, o);
      return;
    }
    const i = [];
    if (i.push({
      id: `${r.id}-${s}`,
      title: `在 ${r.name} 搜索 “${s}”`,
      meta: "按 Enter 或点击在新标签页立即检索",
      iconSrc: r.iconType === "svg" ? r.iconValue : void 0,
      url: Se(r, s),
      badge: {
        className: "badge-custom",
        text: r.name,
        icon: r.iconType !== "svg" ? r.iconValue : "⌕"
      }
    }), r.suggestUrl)
      try {
        const a = r.suggestUrl.replace(/\{query\}/g, encodeURIComponent(s)), n = await (await fetch(a, { signal: o })).json();
        if (Array.isArray(n) && Array.isArray(n[1]))
          for (const d of n[1].slice(0, 6))
            typeof d == "string" && d.trim() && i.push({
              id: `${r.id}-sug-${d}`,
              title: d,
              meta: `${r.name} 联想词`,
              url: Se(r, d),
              badge: {
                className: "badge-custom",
                text: r.name,
                icon: "⌕"
              }
            });
      } catch {
      }
    o.aborted || h.setSuggestions(i);
  }
  submit(e) {
    const o = (e !== void 0 ? e : l.query).trim();
    if (o) {
      if (l.suggestions.length > 0 && l.suggestions[0]?.type === "slash-command") {
        this.handleSuggestionClick(l.suggestions[0]);
        return;
      }
      if (this.currentMode === "bilibili" || this.currentMode === "github" || this.currentMode === "netease")
        this.openWorkspaceSearch(this.currentMode, o);
      else if (this.currentMode === "qcc")
        this.openUrl(`https://www.qcc.com/web/search?key=${encodeURIComponent(o)}`);
      else {
        const s = ke.value.find((r) => r.id === this.currentMode);
        if (s && !s.isBuiltin) {
          this.openUrl(Se(s, o));
          return;
        }
        if (this.webScope !== "all" && l.suggestions.length > 0 && l.suggestions[0]?.url) {
          this.openUrl(l.suggestions[0].url);
          return;
        }
        if (/^(https?:\/\/|[a-z0-9-]+\.[a-z]{2,})/i.test(o)) {
          const r = /^https?:\/\//i.test(o) ? o : `https://${o}`;
          this.openUrl(r);
        } else {
          const r = et();
          this.openUrl(r.buildUrl(o));
        }
      }
    }
  }
  handleSuggestionClick(e) {
    if (e.type === "slash-command" && e.rawCommand) {
      h.setQuery(e.rawCommand), h.focus(), this.fetchSuggestions(e.rawCommand);
      return;
    }
    if (e.type === "open-settings") {
      import("./window-manager.store-6wO0iUxg.js").then((o) => o.n).then(({ windowManagerController: o }) => {
        o.open("settings");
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
      if (dt()) {
        this.openWorkspaceSearch("netease", e.title);
        return;
      }
      const o = typeof window < "u" ? window : null;
      if (o?.LogicWeaverHomeMusic?.playNetease) {
        o.LogicWeaverHomeMusic.playNetease(e.rawSong);
        return;
      }
    }
    e.url ? (this.recordSearchClick(e), this.openUrl(e.url)) : this.submit(e.title);
  }
  async openWorkspaceSearch(e, o) {
    if (this.abortController?.abort(), h.setSuggestionsVisible(!1), dt()) {
      try {
        await ro({ target: e, keyword: o, githubRule: e === "github" ? be() : void 0 });
      } catch (r) {
        h.setSuggestions([{ id: "workspace-search-error", title: r instanceof Error ? r.message : "打开插件搜索失败", meta: "请稍后重试", badge: { className: "badge-qcc", text: "提示", icon: "⚠" } }]);
      }
      return;
    }
    if (Ut(e, o), e === "netease") {
      const { windowManagerController: r } = await import("./window-manager.store-6wO0iUxg.js").then((i) => i.n);
      r.open("music");
      return;
    }
    const { fullscreenCardsController: s } = await import("./fullscreen-cards.store-CzyxH8u6.js");
    s.enter(e === "github" ? "card-github" : "daily-bilibili");
  }
  openUrl(e) {
    typeof chrome < "u" && chrome.tabs?.create ? chrome.tabs.create({ url: e, active: !0 }) : window.open(e, "_blank");
  }
}
const Y = re.getInstance(), $e = {
  nodeId: "",
  url: "",
  timestamp: 0
};
function io(t, e) {
  $e.nodeId = t || "", $e.url = e || "", $e.timestamp = Date.now(), window.dispatchEvent(new CustomEvent("logicweaver:locate-bookmark", {
    detail: { nodeId: t, url: e }
  }));
}
const no = ["title", "aria-label"], ao = ["src"], lo = {
  key: 1,
  "aria-hidden": "true"
}, co = ["placeholder", "value"], uo = ["title"], ho = ["title", "aria-label"], go = ["title"], fo = { class: "gh-search-rule-icon" }, mo = ["title", "aria-label"], po = ["title", "aria-label"], ko = ["title", "aria-label", "hidden"], bo = ["hidden"], wo = ["onClick", "onContextmenu", "onMouseenter"], yo = ["src", "referrerpolicy"], So = { class: "search-suggestion-main" }, vo = { class: "search-suggestion-title" }, Mo = {
  key: 0,
  class: "search-suggestion-meta"
}, Co = ["title", "onClick"], Eo = {
  key: 0,
  class: "badge-icon"
}, Bo = { class: "search-suggestion-menu-header" }, Po = { key: 0 }, Lo = /* @__PURE__ */ Ft({
  __name: "SearchBox",
  setup(t) {
    const e = U(() => l.mode === "web" ? S("search.web.placeholder") : l.mode === "bilibili" ? S("search.bilibili.placeholder") : l.mode === "github" ? S("search.github.placeholder") : l.mode === "netease" ? S("search.netease.placeholder") : l.mode === "qcc" ? S("search.qcc.placeholder") : l.placeholder), o = X(be()), s = U(() => l.hasQuery ? /^\/bm[\s:]/i.test(l.query.trim()) ? S("search.status.bookmarks") : /^\/sites[\s:]/i.test(l.query.trim()) ? S("search.status.sites") : S("search.status.all") : S("search.status.history")), r = U(() => [
      { id: "exact", icon: "🎯", name: S("search.rule.exact"), desc: S("search.rule.exactDesc") },
      { id: "fuzzy", icon: "🔍", name: S("search.rule.fuzzy"), desc: S("search.rule.fuzzyDesc") },
      { id: "topic", icon: "🏷️", name: S("search.rule.topic"), desc: S("search.rule.topicDesc") },
      { id: "smart", icon: "✨", name: S("search.rule.smart"), desc: S("search.rule.smartDesc") }
    ]), i = U(() => r.value.find((m) => m.id === o.value) || r.value[0]);
    function a(m) {
      m.preventDefault(), m.stopPropagation();
      const k = qt();
      o.value = k, h.update({
        placeholder: S("search.placeholder.gh", { rule: i.value.name })
      }), l.query && Y.scheduleSuggestions(l.query);
    }
    const c = U(() => l.mode === "netease" && l.isSuggestionsVisible && l.suggestions.length > 0), n = U(() => l.mode === "bilibili" && l.isSuggestionsVisible && l.suggestions.length > 0), d = U(() => l.mode === "qcc" && l.isSuggestionsVisible && l.suggestions.length > 0);
    function f(m) {
      m.preventDefault(), d.value ? h.setSuggestionsVisible(!1) : (l.query && h.setQuery(""), Y.loadQccRecommendations(!0));
    }
    function b(m) {
      m.preventDefault(), h.cycleMode();
    }
    function u(m) {
      const k = m.target;
      h.setQuery(k.value);
    }
    function C(m) {
      m.preventDefault(), h.clear();
    }
    function A() {
      h.submit();
    }
    function x() {
      Y.handleFocus();
    }
    function V() {
      l.isSuggestionsVisible || Y.handleFocus();
    }
    function O(m) {
      m.preventDefault(), c.value ? h.setSuggestionsVisible(!1) : (l.query && h.setQuery(""), Y.loadNeteaseRecentRecommendations(!0));
    }
    function St(m) {
      m.preventDefault(), n.value ? h.setSuggestionsVisible(!1) : (l.query && h.setQuery(""), Y.loadBilibiliRecommendations(!0));
    }
    const Ge = X(null), T = X(-1);
    qe(() => l.suggestions, () => {
      T.value = -1;
    }), qe(() => l.isSuggestionsVisible, (m) => {
      m || (T.value = -1);
    });
    function vt(m) {
      if (!Dt(m)) {
        if (!l.isSuggestionsVisible || !l.suggestions.length) {
          m.key === "Enter" && A();
          return;
        }
        m.key === "ArrowDown" ? (m.preventDefault(), T.value < l.suggestions.length - 1 ? T.value++ : T.value = 0, We()) : m.key === "ArrowUp" ? (m.preventDefault(), T.value > 0 ? T.value-- : T.value = l.suggestions.length - 1, We()) : m.key === "Enter" ? T.value >= 0 && T.value < l.suggestions.length ? (m.preventDefault(), fe(l.suggestions[T.value])) : A() : m.key === "Escape" && h.setSuggestionsVisible(!1);
      }
    }
    function We() {
      const m = document.getElementById("search-suggestions");
      if (!m) return;
      const M = m.querySelectorAll(".search-suggestion")[T.value];
      M && M.scrollIntoView({ block: "nearest" });
    }
    const D = X(null), j = X(!1), ze = X({ x: 0, y: 0 }), { menuRef: Mt, style: Ct } = Gt({
      visible: () => j.value,
      anchor: () => ze.value,
      dismiss: () => {
        j.value = !1;
      }
    });
    function Et(m, k) {
      k.preventDefault(), k.stopPropagation(), D.value = m, ze.value = { x: k.clientX, y: k.clientY }, j.value = !0;
    }
    const Bt = U(() => D.value ? D.value.launcherLinkId ? !0 : D.value.url ? (g.getState().links || []).some((k) => k.url === D.value?.url) : !1 : !1), Pt = U(() => D.value ? !!(D.value.bookmarkId || D.value.badge?.text?.includes("书签")) : !1);
    async function je(m) {
      const k = m && "id" in m ? m : D.value;
      j.value = !1, k && (h.setSuggestionsVisible(!1), ge.setSitesView("bookmarks"), io(k.bookmarkId, k.url));
    }
    async function Qe(m) {
      const k = m && "id" in m ? m : D.value;
      if (j.value = !1, !k) return;
      let M = k.launcherLinkId;
      if (!M && k.url) {
        const ae = g.getState().links.find((Z) => Z.url === k.url);
        ae && (M = String(ae.id));
      }
      M && (ge.setSitesView("sites"), h.setSuggestionsVisible(!1), await Zt.locateLink(M));
    }
    function Lt(m) {
      m.launcherLinkId || m.badge?.text?.includes("常用网站") ? Qe(m) : m.bookmarkId || m.badge?.text?.includes("书签") ? je(m) : fe(m);
    }
    function fe(m) {
      j.value = !1, h.onSuggestionClick(m);
    }
    function Ke(m) {
      m.target?.closest("#search") || h.setSuggestionsVisible(!1);
    }
    return It(() => {
      document.addEventListener("click", Ke), h.setFocusAction(() => {
        Ge.value?.focus(), Y.handleFocus();
      }), Nt();
    }), xt(() => {
      document.removeEventListener("click", Ke);
    }), (m, k) => (L(), F(Ye, null, [
      B("button", {
        id: "search-mode-toggle",
        class: "s-icon",
        type: "button",
        title: y(l).toggleTitle,
        "aria-label": y(l).toggleAriaLabel,
        style: Xe(y(l).modeColor ? { color: y(l).modeColor } : {}),
        onClick: b
      }, [
        y(l).modeIconSrc ? (L(), F("img", {
          key: 0,
          src: y(l).modeIconSrc,
          alt: "",
          style: { width: "19px", height: "19px", display: "block" }
        }, null, 8, ao)) : (L(), F("span", lo, $(y(l).modeIconText || "⌕"), 1))
      ], 12, no),
      B("input", {
        id: "search-input",
        ref_key: "inputRef",
        ref: Ge,
        placeholder: e.value,
        value: y(l).query,
        autocomplete: "off",
        "aria-autocomplete": "list",
        "aria-controls": "search-suggestions",
        onInput: u,
        onFocus: x,
        onClick: V,
        onKeydown: vt
      }, null, 40, co),
      y(l).mode === "web" ? (L(), F("span", {
        key: 0,
        class: "search-web-status",
        title: y(l).hasQuery ? y(S)("search.webStatus.query") : y(S)("search.webStatus.idle")
      }, $(s.value), 9, uo)) : N("", !0),
      y(l).mode === "netease" ? (L(), F("button", {
        key: 1,
        id: "search-netease-history-btn",
        class: ee(["search-history-btn", { active: c.value }]),
        type: "button",
        title: y(S)("search.historyBtnTip"),
        "aria-label": y(S)("search.historyBtn"),
        onClick: O
      }, [
        k[5] || (k[5] = B("svg", {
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
          B("circle", {
            cx: "12",
            cy: "12",
            r: "10"
          }),
          B("polyline", { points: "12 6 12 12 16 14" })
        ], -1)),
        B("span", null, $(y(S)("search.historyBtn")), 1)
      ], 10, ho)) : N("", !0),
      y(l).mode === "github" ? (L(), F("button", {
        key: 2,
        id: "search-github-rule-btn",
        class: ee(["search-history-btn search-gh-rule-btn", `rule-${i.value.id}`]),
        type: "button",
        title: `当前匹配规则：${i.value.name}（${i.value.desc}）
点击切换下一个规则`,
        "aria-label": "切换GitHub搜索规则",
        onClick: a
      }, [
        B("span", fo, $(i.value.icon), 1),
        B("span", null, $(i.value.name), 1)
      ], 10, go)) : N("", !0),
      y(l).mode === "bilibili" ? (L(), F("button", {
        key: 3,
        id: "search-bilibili-rec-btn",
        class: ee(["search-history-btn search-bili-btn", { active: n.value }]),
        type: "button",
        title: y(S)("search.biliRecBtnTip"),
        "aria-label": y(S)("search.biliRecBtn"),
        onClick: St
      }, [
        k[6] || (k[6] = B("svg", {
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
          B("polygon", { points: "12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" })
        ], -1)),
        B("span", null, $(y(S)("search.biliRecBtn")), 1)
      ], 10, mo)) : N("", !0),
      y(l).mode === "qcc" ? (L(), F("button", {
        key: 4,
        id: "search-qcc-tips-btn",
        class: ee(["search-history-btn search-qcc-btn", { active: d.value }]),
        type: "button",
        title: y(S)("search.qccTipsBtnTip"),
        "aria-label": y(S)("search.qccTipsAria"),
        onClick: f
      }, [
        k[7] || (k[7] = B("span", { class: "gh-search-rule-icon" }, "🏢", -1)),
        B("span", null, $(y(S)("search.qccTipsBtn")), 1)
      ], 10, po)) : N("", !0),
      B("button", {
        id: "search-clear-btn",
        class: "search-clear-btn",
        type: "button",
        title: y(S)("search.clearBtnTip"),
        "aria-label": y(S)("search.clearBtnTip"),
        hidden: !y(l).hasQuery,
        onClick: C
      }, " ✕ ", 8, ko),
      B("div", {
        id: "search-suggestions",
        class: "search-suggestions",
        role: "listbox",
        hidden: !y(l).isSuggestionsVisible || !y(l).suggestions.length
      }, [
        (L(!0), F(Ye, null, _t(y(l).suggestions, (M, ae) => (L(), F("button", {
          key: M.id,
          class: ee(["search-suggestion", { "is-selected": ae === T.value }]),
          type: "button",
          role: "option",
          onClick: (Z) => fe(M),
          onContextmenu: (Z) => Et(M, Z),
          onMouseenter: (Z) => T.value = ae
        }, [
          M.iconSrc ? (L(), F("img", {
            key: 0,
            src: M.iconSrc,
            referrerpolicy: M.badge?.className === "badge-bilibili" ? "no-referrer" : void 0,
            alt: "",
            loading: "lazy",
            decoding: "async"
          }, null, 8, yo)) : N("", !0),
          B("span", So, [
            B("span", vo, $(M.title), 1),
            M.meta ? (L(), F("span", Mo, $(M.meta), 1)) : N("", !0)
          ]),
          M.badge ? (L(), F("span", {
            key: 1,
            class: ee(["search-suggestion-badge", M.badge.className, "is-clickable"]),
            title: M.badge.title || (M.launcherLinkId || M.badge.text && M.badge.text.includes("常用网站") ? "点击直接定位到常用网站位置" : "点击直接定位到书签位置"),
            onClick: ye((Z) => Lt(M), ["stop"])
          }, [
            M.badge.icon ? (L(), F("i", Eo, $(M.badge.icon), 1)) : N("", !0),
            B("span", null, $(M.badge.text), 1)
          ], 10, Co)) : N("", !0)
        ], 42, wo))), 128))
      ], 8, bo),
      (L(), At(Tt, { to: "body" }, [
        j.value ? (L(), F("div", {
          key: 0,
          ref_key: "contextMenuRef",
          ref: Mt,
          class: "folder-menu search-suggestion-context-menu",
          role: "menu",
          style: Xe(y(Ct)),
          onPointerdown: k[3] || (k[3] = ye(() => {
          }, ["stop"])),
          onContextmenu: k[4] || (k[4] = ye(() => {
          }, ["prevent", "stop"]))
        }, [
          B("div", Bo, [
            B("strong", null, $(D.value?.title), 1),
            D.value?.url ? (L(), F("small", Po, $(D.value?.url), 1)) : N("", !0)
          ]),
          Bt.value ? (L(), F("button", {
            key: 0,
            type: "button",
            class: "search-suggestion-menu-btn highlight-locate-btn",
            onClick: k[0] || (k[0] = (M) => Qe())
          }, [...k[8] || (k[8] = [
            B("span", null, "🎯 定位到常用网站", -1)
          ])])) : N("", !0),
          Pt.value ? (L(), F("button", {
            key: 1,
            type: "button",
            class: "search-suggestion-menu-btn highlight-locate-bookmark-btn",
            onClick: k[1] || (k[1] = (M) => je())
          }, [...k[9] || (k[9] = [
            B("span", null, "🔖 定位到书签", -1)
          ])])) : N("", !0),
          B("button", {
            type: "button",
            class: "search-suggestion-menu-btn",
            onClick: k[2] || (k[2] = (M) => fe(D.value))
          }, [...k[10] || (k[10] = [
            B("span", null, "🔗 打开此网页", -1)
          ])])
        ], 36)) : N("", !0)
      ]))
    ], 64));
  }
}), Uo = /* @__PURE__ */ Rt(Lo, [["__scopeId", "data-v-8d12fb0f"]]);
function Go(t, e) {
  const o = X(!1);
  return qe(
    t,
    (s) => {
      s && (o.value = !0);
    },
    { immediate: !0, flush: "sync" }
  ), ne(o);
}
const he = z({
  isOpen: !1
}), Fo = {
  open() {
    he.isOpen = !0;
  },
  close() {
    he.isOpen = !1;
  },
  toggle() {
    he.isOpen = !he.isOpen;
  }
}, Wo = ne(he);
function zo() {
  if (typeof chrome > "u" || !chrome.runtime?.onMessage) return () => {
  };
  let t = !1, e;
  const o = (s, r, i) => {
    r.id !== chrome.runtime.id || s?.type !== "TOGGLE_SIDE_DRAWER" || e === void 0 || s.targetTabId !== e || (Fo.toggle(), i({ ok: !0 }));
  };
  return chrome.tabs.getCurrent().then((s) => {
    t || (e = s?.id, chrome.runtime.onMessage.addListener(o));
  }).catch(() => console.warn("[SideDrawer] Could not bind the home-page command.")), () => {
    t = !0, chrome.runtime.onMessage.removeListener(o);
  };
}
export {
  Uo as S,
  se as a,
  I as b,
  Y as c,
  ge as d,
  q as e,
  me as f,
  pt as g,
  W as h,
  ie as i,
  v as j,
  E as k,
  Zt as l,
  Wo as m,
  zo as n,
  zt as o,
  Vo as p,
  Ho as q,
  Fo as r,
  h as s,
  P as t,
  Go as u,
  G as v,
  _ as w,
  to as x,
  $e as y
};
