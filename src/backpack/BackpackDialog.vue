<script setup lang="ts">
import { ref, reactive, computed, onMounted, onBeforeUnmount, nextTick, watch } from "vue";
import { onImeEnter } from "../core/ime-keyboard";
import { AppIcon, ContextMenuSurface, CustomSelect, SearchInput } from "../sdk/ui";
import { documents } from "../sdk/documents";
import { documentViewerController, documentViewerState } from "../viewers/document-viewer-store";
import BackpackFrame from "./BackpackFrame.vue";
import {
  backpackService,
  backpackState,
  allBackpackTags,
  extractVariables
} from "./backpack.service";
import {
  articleService,
  articleState,
  allArticleTags
} from "./article.service";
import StickerBoard from "../stickers/StickerBoard.vue";
import type { PromptItem, SavedArticleItem } from "./types";
import {
  readTextBackupFile,
  buildLibraryFolderTree,
  buildCategoryTrail,
  filterItemsForExplorerFolder,
  formatExplorerDateTime,
  formatTextCharSize,
  type LibraryFolderNode
} from "./backpack-helpers";
import BookmarkBookDialog from "../bookmarks/BookmarkBookDialog.vue";
import {
  bookmarkBooksState,
  initBookmarkBooksStore,
  listBookAssets,
  renameBookAsset,
  unmarkBookFolder,
  type BookAssetRecord,
} from "../bookmarks/bookmark-books";

type ExplorerSection = "root" | "prompts" | "articles" | "stickers" | "books";
type ExplorerViewMode = "details" | "large" | "medium";
type SortKey = "name" | "date" | "type" | "size";
type TopMenuId = "new" | "move" | "delete" | "sort" | "view" | "more" | null;

interface ExplorerLocation {
  section: ExplorerSection;
  promptFolderId: string | null;
  articleFolderId: string | null;
  stickerPath: string;
}

interface ExplorerTab {
  id: string;
  section: ExplorerSection;
  promptFolderId: string | null;
  articleFolderId: string | null;
  stickerPath: string;
  search: string;
  history: ExplorerLocation[];
  historyIndex: number;
}

interface UnifiedExplorerItem {
  key: string;
  kind: "prompt" | "article" | "book";
  id: string;
  title: string;
  content: string;
  description: string;
  category: string;
  tags: string[];
  pinned: boolean;
  updatedAt: number;
  charCount: number;
  sizeText: string;
  typeLabel: string;
  variables: string[];
  sourceName?: string;
  url?: string;
  rawPrompt?: PromptItem;
  rawArticle?: SavedArticleItem;
  rawBook?: BookAssetRecord;
}

interface UnifiedFolderRow {
  key: string;
  kind: "section" | "prompt-folder" | "article-folder";
  id: string;
  name: string;
  count: number;
  isProtected: boolean;
  targetSection?: ExplorerSection;
  accent?: "prompts" | "articles" | "stickers" | "books";
}

interface StickerNavFolder {
  name: string;
  path: string;
  depth: number;
  itemCount: number;
}

// ==================== 多标签页 & 历史导航（Windows 11 资源管理器） ====================
let tabSeed = 1;
function createExplorerTab(initial: Partial<ExplorerLocation> = {}): ExplorerTab {
  const loc: ExplorerLocation = {
    section: initial.section ?? "prompts",
    promptFolderId: initial.promptFolderId ?? null,
    articleFolderId: initial.articleFolderId ?? null,
    stickerPath: initial.stickerPath ?? ""
  };
  return {
    id: `tab-${tabSeed++}`,
    section: loc.section,
    promptFolderId: loc.promptFolderId,
    articleFolderId: loc.articleFolderId,
    stickerPath: loc.stickerPath,
    search: "",
    history: [loc],
    historyIndex: 0
  };
}

function sameLocation(a: ExplorerLocation, b: ExplorerLocation): boolean {
  return (
    a.section === b.section &&
    a.promptFolderId === b.promptFolderId &&
    a.articleFolderId === b.articleFolderId &&
    a.stickerPath === b.stickerPath
  );
}

const explorerTabs = ref<ExplorerTab[]>([
  createExplorerTab({ section: "prompts" })
]);
const activeTabId = ref(explorerTabs.value[0].id);

const currentTab = computed<ExplorerTab>(() => {
  return explorerTabs.value.find((t) => t.id === activeTabId.value) || explorerTabs.value[0];
});

// 当前激活标签页状态投影
const activeSection = computed<ExplorerSection>({
  get: () => currentTab.value.section,
  set: (v) => { currentTab.value.section = v; }
});
const activePromptFolderId = computed<string | null>({
  get: () => currentTab.value.promptFolderId,
  set: (v) => { currentTab.value.promptFolderId = v; }
});
const activeArticleFolderId = computed<string | null>({
  get: () => currentTab.value.articleFolderId,
  set: (v) => { currentTab.value.articleFolderId = v; }
});
const explorerSearch = computed<string>({
  get: () => currentTab.value.search,
  set: (v) => { currentTab.value.search = v; }
});

// 左侧「资料库目录」树展开状态（仿 Win11「此电脑」层级：子分支默认折叠，保持侧栏舒展透气）
const expandedNav = reactive({
  libraryTree: true,
  prompts: false,
  articles: false,
  stickers: false
});

// 图片（表情包）嵌入联动
const stickersVisited = ref(false);
const stickerNavFolders = ref<StickerNavFolder[]>([]);
const stickerCurrentPath = ref("");
const stickerTargetPath = ref<string | null>(null);
const stickerTotalCount = ref<number | null>(null);
const stickerRefreshSignal = ref(0);
const stickerCmdTargetRef = ref<HTMLElement | null>(null);

function onStickerFoldersChange(folders: StickerNavFolder[]) {
  stickerNavFolders.value = folders;
}
function onStickerPathChange(path: string) {
  stickerCurrentPath.value = path;
  stickerTargetPath.value = null;
  if (activeSection.value === "stickers" && currentTab.value.stickerPath !== path) {
    pushLocation({
      section: "stickers",
      promptFolderId: currentTab.value.promptFolderId,
      articleFolderId: currentTab.value.articleFolderId,
      stickerPath: path
    }, false);
  }
}
function onStickerTotalChange(count: number) {
  stickerTotalCount.value = count;
}

function getLocationLabel(loc: Pick<ExplorerLocation, "section" | "promptFolderId" | "articleFolderId" | "stickerPath">): string {
  if (loc.section === "root") return "个人文件夹";
  if (loc.section === "prompts") {
    if (!loc.promptFolderId) return "提示词";
    return backpackState.categories.find((c) => c.id === loc.promptFolderId)?.name || "提示词";
  }
  if (loc.section === "articles") {
    if (!loc.articleFolderId) return "文章";
    return articleState.categories.find((c) => c.id === loc.articleFolderId)?.name || "文章";
  }
  if (loc.section === "stickers") {
    if (!loc.stickerPath) return "图片";
    const segs = loc.stickerPath.split("/").filter(Boolean);
    return segs[segs.length - 1] || "图片";
  }
  if (loc.section === "books") return "书籍";
  return "资料库";
}

const currentLocationLabel = computed(() => getLocationLabel(currentTab.value));

function applyLocationToCurrentTab(loc: ExplorerLocation) {
  const tab = currentTab.value;
  tab.section = loc.section;
  tab.promptFolderId = loc.promptFolderId;
  tab.articleFolderId = loc.articleFolderId;
  tab.stickerPath = loc.stickerPath;
  if (loc.section === "prompts") {
    backpackState.activeCategoryId = loc.promptFolderId || "all";
  } else if (loc.section === "articles") {
    articleState.activeCategoryId = loc.articleFolderId || "all";
  } else if (loc.section === "stickers") {
    stickersVisited.value = true;
    stickerCurrentPath.value = loc.stickerPath;
    stickerTargetPath.value = loc.stickerPath;
  }
}

function pushLocation(nextLoc: ExplorerLocation, clearSearch = true) {
  const tab = currentTab.value;
  const currentLoc = tab.history[tab.historyIndex];
  if (!currentLoc || !sameLocation(currentLoc, nextLoc)) {
    const truncated = tab.history.slice(0, tab.historyIndex + 1);
    truncated.push({ ...nextLoc });
    tab.history = truncated;
    tab.historyIndex = truncated.length - 1;
  }
  applyLocationToCurrentTab(nextLoc);
  if (clearSearch) tab.search = "";
  resetViewTransientState();
}

const canGoBack = computed(() => currentTab.value.historyIndex > 0);
const canGoForward = computed(() => currentTab.value.historyIndex < currentTab.value.history.length - 1);

function navigateBack() {
  const tab = currentTab.value;
  if (tab.historyIndex <= 0) return;
  tab.historyIndex -= 1;
  applyLocationToCurrentTab(tab.history[tab.historyIndex]);
  resetViewTransientState();
}

function navigateForward() {
  const tab = currentTab.value;
  if (tab.historyIndex >= tab.history.length - 1) return;
  tab.historyIndex += 1;
  applyLocationToCurrentTab(tab.history[tab.historyIndex]);
  resetViewTransientState();
}

function addExplorerTab(initial?: Partial<ExplorerLocation>) {
  const tab = createExplorerTab(initial ?? { section: "root" });
  explorerTabs.value.push(tab);
  selectExplorerTab(tab.id);
}

function selectExplorerTab(id: string) {
  const target = explorerTabs.value.find((t) => t.id === id);
  if (!target) return;
  activeTabId.value = target.id;
  applyLocationToCurrentTab({
    section: target.section,
    promptFolderId: target.promptFolderId,
    articleFolderId: target.articleFolderId,
    stickerPath: target.stickerPath
  });
  resetViewTransientState();
}

function closeExplorerTab(id: string) {
  if (explorerTabs.value.length <= 1) return;
  const idx = explorerTabs.value.findIndex((t) => t.id === id);
  if (idx < 0) return;
  explorerTabs.value.splice(idx, 1);
  if (activeTabId.value === id) {
    const next = explorerTabs.value[Math.min(idx, explorerTabs.value.length - 1)];
    if (next) selectExplorerTab(next.id);
  }
}

async function refreshCurrentView() {
  closeTopMenus();
  if (activeSection.value === "stickers") {
    stickerRefreshSignal.value += 1;
    showNotice("已刷新图片目录");
    return;
  }
  await Promise.all([backpackService.init(), articleService.init(), initBookmarkBooksStore()]);
  showNotice("已刷新资料库");
}

// 搜索、排序、预览窗格与视图模式
const sortKey = ref<SortKey>("date");
const sortDir = ref<"asc" | "desc">("desc");
const sortOptions: Array<{ key: SortKey; label: string }> = [
  { key: "name", label: "名称" },
  { key: "date", label: "修改日期" },
  { key: "type", label: "类型" },
  { key: "size", label: "大小" }
];

function readInitialViewMode(): ExplorerViewMode {
  try {
    const saved = localStorage.getItem("lw_library_explorer_view");
    if (saved === "details" || saved === "large" || saved === "medium") return saved;
  } catch {}
  return "details";
}
const viewMode = ref<ExplorerViewMode>(readInitialViewMode());
function setViewMode(mode: ExplorerViewMode) {
  viewMode.value = mode;
  closeTopMenus();
  try { localStorage.setItem("lw_library_explorer_view", mode); } catch {}
}

function readInitialPreviewPane(): boolean {
  try {
    return localStorage.getItem("lw_library_preview_pane") === "1";
  } catch {
    return false;
  }
}
const previewPaneOpen = ref<boolean>(readInitialPreviewPane());
function togglePreviewPane() {
  previewPaneOpen.value = !previewPaneOpen.value;
  try { localStorage.setItem("lw_library_preview_pane", previewPaneOpen.value ? "1" : "0"); } catch {}
}

function setSortKey(key: SortKey) { sortKey.value = key; closeTopMenus(); }
function setSortDir(dir: "asc" | "desc") { sortDir.value = dir; closeTopMenus(); }
function onClickColumnSort(key: SortKey) {
  if (sortKey.value === key) sortDir.value = sortDir.value === "asc" ? "desc" : "asc";
  else { sortKey.value = key; sortDir.value = key === "date" || key === "size" ? "desc" : "asc"; }
}

// 顶部下拉菜单 & 状态提示
const openTopMenu = ref<TopMenuId>(null);
function toggleTopMenu(id: Exclude<TopMenuId, null>) {
  closeBlankMenu();
  closeContextMenu();
  closeFolderMenu();
  openTopMenu.value = openTopMenu.value === id ? null : id;
}
function closeTopMenus() {
  openTopMenu.value = null;
}

const notice = ref("");
const noticeBad = ref(false);
let noticeTimer: ReturnType<typeof setTimeout> | undefined;
function showNotice(message: string, bad = false) {
  notice.value = message;
  noticeBad.value = bad;
  if (noticeTimer !== undefined) clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => {
    notice.value = "";
    noticeTimer = undefined;
  }, 3200);
}

// ==================== 文件夹树与计数 ====================
const promptFolderTree = computed<LibraryFolderNode[]>(() =>
  buildLibraryFolderTree(backpackState.categories, backpackState.prompts)
);
const articleFolderTree = computed<LibraryFolderNode[]>(() =>
  buildLibraryFolderTree(articleState.categories, articleState.articles)
);

const canCreateFolderHere = computed(() =>
  activeSection.value === "prompts" || activeSection.value === "articles"
);

// 地址栏面包屑导航（覆盖全部区域，含图片子目录）
interface ExplorerCrumb {
  label: string;
  action: () => void;
}
const explorerBreadcrumbs = computed<ExplorerCrumb[]>(() => {
  const crumbs: ExplorerCrumb[] = [
    { label: "个人文件夹", action: navigateToRoot }
  ];
  if (activeSection.value === "prompts") {
    crumbs.push({ label: "提示词", action: () => navigateToPrompts(null) });
    for (const seg of buildCategoryTrail(backpackState.categories, activePromptFolderId.value)) {
      crumbs.push({ label: seg.name, action: () => navigateToPrompts(seg.id) });
    }
  } else if (activeSection.value === "articles") {
    crumbs.push({ label: "文章", action: () => navigateToArticles(null) });
    for (const seg of buildCategoryTrail(articleState.categories, activeArticleFolderId.value)) {
      crumbs.push({ label: seg.name, action: () => navigateToArticles(seg.id) });
    }
  } else if (activeSection.value === "stickers") {
    crumbs.push({ label: "图片", action: () => navigateToStickers("") });
    const parts = stickerCurrentPath.value.split("/").filter(Boolean);
    let acc = "";
    for (const part of parts) {
      acc = acc ? `${acc}/${part}` : part;
      const target = acc;
      crumbs.push({ label: part, action: () => navigateToStickers(target) });
    }
  } else if (activeSection.value === "books") {
    crumbs.push({ label: "书籍", action: navigateToBooks });
  }
  return crumbs;
});

const canGoUp = computed(() => activeSection.value !== "root");

function navigateUp() {
  if (activeSection.value === "prompts") {
    if (activePromptFolderId.value) {
      const cat = backpackState.categories.find((c) => c.id === activePromptFolderId.value);
      navigateToPrompts(cat?.parentId || null);
    } else {
      navigateToRoot();
    }
  } else if (activeSection.value === "articles") {
    if (activeArticleFolderId.value) {
      const cat = articleState.categories.find((c) => c.id === activeArticleFolderId.value);
      navigateToArticles(cat?.parentId || null);
    } else {
      navigateToRoot();
    }
  } else if (activeSection.value === "stickers") {
    if (stickerCurrentPath.value) {
      const parts = stickerCurrentPath.value.split("/").filter(Boolean);
      parts.pop();
      navigateToStickers(parts.join("/"));
    } else {
      navigateToRoot();
    }
  } else if (activeSection.value === "books") {
    navigateToRoot();
  }
}

function resetViewTransientState() {
  clearSelection();
  cancelInlineCreateFolder();
  cancelInlineRename();
  cancelInlineFolderRename();
  closeContextMenu();
  closeFolderMenu();
  closeBlankMenu();
  closeTopMenus();
}

function navigateToRoot() {
  pushLocation({
    section: "root",
    promptFolderId: null,
    articleFolderId: null,
    stickerPath: ""
  });
}

function navigateToPrompts(folderId: string | null) {
  pushLocation({
    section: "prompts",
    promptFolderId: folderId,
    articleFolderId: currentTab.value.articleFolderId,
    stickerPath: currentTab.value.stickerPath
  });
}

function navigateToArticles(folderId: string | null) {
  pushLocation({
    section: "articles",
    promptFolderId: currentTab.value.promptFolderId,
    articleFolderId: folderId,
    stickerPath: currentTab.value.stickerPath
  });
}

function navigateToStickers(path = "") {
  stickersVisited.value = true;
  pushLocation({
    section: "stickers",
    promptFolderId: currentTab.value.promptFolderId,
    articleFolderId: currentTab.value.articleFolderId,
    stickerPath: path
  });
}

function navigateToBooks() {
  pushLocation({
    section: "books",
    promptFolderId: currentTab.value.promptFolderId,
    articleFolderId: currentTab.value.articleFolderId,
    stickerPath: currentTab.value.stickerPath
  });
}

const bookAssets = computed(() => {
  void bookmarkBooksState.value;
  return listBookAssets();
});
const openedBookId = ref<string | null>(null);
const openedBookFolder = computed(() => {
  if (!openedBookId.value) return null;
  const book = bookAssets.value.find((b) => b.id === openedBookId.value);
  if (!book) return null;
  return {
    kind: "folder" as const,
    id: book.id,
    title: book.title,
    path: book.path || `书籍 / ${book.title}`,
    count: book.items.length,
    preview: [],
    items: book.items.map((entry) => ({
      kind: "link" as const,
      id: entry.id,
      parentId: book.id,
      title: entry.title,
      url: entry.url,
    })),
  };
});

function toUnifiedBook(book: BookAssetRecord): UnifiedExplorerItem {
  const notesText = book.items.map((i) => `${i.title} ${i.url} ${i.note}`).join("\n");
  return {
    key: `book:${book.id}`,
    kind: "book",
    id: book.id,
    title: book.title,
    content: notesText,
    description: `${book.items.length} 个串联网站`,
    category: "books",
    tags: [],
    pinned: false,
    updatedAt: book.updatedAt || 0,
    charCount: book.items.length,
    sizeText: `${book.items.length} 项`,
    typeLabel: "书籍",
    variables: [],
    rawBook: book,
  };
}

// ==================== 统一文件与文件夹行 ====================
function toUnifiedPrompt(item: PromptItem): UnifiedExplorerItem {
  const vars = extractVariables(item.content);
  const text = String(item.content || "");
  return {
    key: `prompt:${item.id}`,
    kind: "prompt",
    id: item.id,
    title: item.title,
    content: text,
    description: item.description || "",
    category: item.category || "default",
    tags: Array.isArray(item.tags) ? item.tags : [],
    pinned: Boolean(item.pinned),
    updatedAt: item.updatedAt || item.createdAt || 0,
    charCount: text.trim().length,
    sizeText: formatTextCharSize(text),
    typeLabel: vars.length > 0 ? `提示词模板 (${vars.length} 变量)` : "提示词",
    variables: vars,
    rawPrompt: item
  };
}

function toUnifiedArticle(item: SavedArticleItem): UnifiedExplorerItem {
  const text = String(item.content || "");
  return {
    key: `article:${item.id}`,
    kind: "article",
    id: item.id,
    title: item.title,
    content: text,
    description: item.description || "",
    category: item.category || "default",
    tags: Array.isArray(item.tags) ? item.tags : [],
    pinned: Boolean(item.pinned),
    updatedAt: item.updatedAt || item.createdAt || 0,
    charCount: text.trim().length,
    sizeText: formatTextCharSize(text),
    typeLabel: item.sourceName ? `文章 · ${item.sourceName}` : "文章",
    variables: [],
    sourceName: item.sourceName || "",
    url: item.url || "",
    rawArticle: item
  };
}

// 标签筛选
const activeTagFilter = computed<string | null>(() => {
  if (activeSection.value === "prompts") return backpackState.selectedTag;
  if (activeSection.value === "articles") return articleState.selectedTag;
  return backpackState.selectedTag || articleState.selectedTag || null;
});

const availableTags = computed<string[]>(() => {
  if (activeSection.value === "prompts") return allBackpackTags.value;
  if (activeSection.value === "articles") return allArticleTags.value;
  return Array.from(new Set([...allBackpackTags.value, ...allArticleTags.value]));
});

function selectPromptTag(tag: string) {
  backpackState.selectedTag = backpackState.selectedTag === tag ? null : tag;
}

function selectArticleTag(tag: string) {
  articleState.selectedTag = articleState.selectedTag === tag ? null : tag;
}

function selectTagForCurrentView(tag: string) {
  if (activeSection.value === "articles") {
    selectArticleTag(tag);
  } else {
    selectPromptTag(tag);
  }
  closeTopMenus();
}

function clearActiveTagFilter() {
  backpackState.selectedTag = null;
  articleState.selectedTag = null;
}

const visibleFolders = computed<UnifiedFolderRow[]>(() => {
  const q = explorerSearch.value.trim().toLowerCase();
  let rows: UnifiedFolderRow[] = [];

  if (activeSection.value === "root") {
    rows = [
      {
        key: "sec:prompts",
        kind: "section",
        id: "prompts",
        name: "提示词",
        count: backpackState.prompts.length,
        isProtected: true,
        targetSection: "prompts",
        accent: "prompts"
      },
      {
        key: "sec:articles",
        kind: "section",
        id: "articles",
        name: "文章",
        count: articleState.articles.length,
        isProtected: true,
        targetSection: "articles",
        accent: "articles"
      },
      {
        key: "sec:stickers",
        kind: "section",
        id: "stickers",
        name: "图片",
        count: stickerTotalCount.value ?? 0,
        isProtected: true,
        targetSection: "stickers",
        accent: "stickers"
      },
      {
        key: "sec:books",
        kind: "section",
        id: "books",
        name: "书籍",
        count: bookAssets.value.length,
        isProtected: true,
        targetSection: "books",
        accent: "books"
      }
    ];
  } else if (activeSection.value === "prompts") {
    const parentId = activePromptFolderId.value || undefined;
    rows = promptFolderTree.value
      .filter((f) => (f.parentId || undefined) === parentId)
      .map((f) => ({
        key: `pdir:${f.id}`,
        kind: "prompt-folder" as const,
        id: f.id,
        name: f.name,
        count: f.totalCount,
        isProtected: f.isDefault
      }));
  } else if (activeSection.value === "articles") {
    const parentId = activeArticleFolderId.value || undefined;
    rows = articleFolderTree.value
      .filter((f) => (f.parentId || undefined) === parentId)
      .map((f) => ({
        key: `adir:${f.id}`,
        kind: "article-folder" as const,
        id: f.id,
        name: f.name,
        count: f.totalCount,
        isProtected: f.isDefault
      }));
  }

  if (q) {
    rows = rows.filter((r) => r.name.toLowerCase().includes(q));
  }

  if (activeSection.value !== "root") {
    const mul = sortDir.value === "asc" ? 1 : -1;
    rows.sort((a, b) => {
      if (sortKey.value === "size") return (a.count - b.count) * mul;
      return a.name.localeCompare(b.name, "zh-CN") * mul;
    });
  }
  return rows;
});

function matchesSearch(item: UnifiedExplorerItem, q: string): boolean {
  if (!q) return true;
  return (
    item.title.toLowerCase().includes(q) ||
    item.description.toLowerCase().includes(q) ||
    item.content.toLowerCase().includes(q) ||
    (item.sourceName && item.sourceName.toLowerCase().includes(q)) ||
    item.tags.some((t) => t.toLowerCase().includes(q))
  );
}

const visibleItems = computed<UnifiedExplorerItem[]>(() => {
  const q = explorerSearch.value.trim().toLowerCase();
  const tag = activeTagFilter.value;
  const isAggregating = Boolean(q || tag);
  let items: UnifiedExplorerItem[] = [];

  if (activeSection.value === "root") {
    if (isAggregating) {
      items = [
        ...backpackState.prompts.map(toUnifiedPrompt),
        ...articleState.articles.map(toUnifiedArticle),
        ...bookAssets.value.map(toUnifiedBook),
      ];
    }
  } else if (activeSection.value === "prompts") {
    items = filterItemsForExplorerFolder(
      backpackState.categories,
      backpackState.prompts,
      activePromptFolderId.value,
      isAggregating
    ).map(toUnifiedPrompt);
  } else if (activeSection.value === "articles") {
    items = filterItemsForExplorerFolder(
      articleState.categories,
      articleState.articles,
      activeArticleFolderId.value,
      isAggregating
    ).map(toUnifiedArticle);
  } else if (activeSection.value === "books") {
    items = bookAssets.value.map(toUnifiedBook);
  }

  if (tag) {
    items = items.filter((item) => item.tags.includes(tag));
  }
  if (q) {
    items = items.filter((item) => matchesSearch(item, q));
  }

  const mul = sortDir.value === "asc" ? 1 : -1;
  items.sort((a, b) => {
    if (sortKey.value === "date") return (a.updatedAt - b.updatedAt) * mul;
    if (sortKey.value === "size") return (a.charCount - b.charCount) * mul;
    if (sortKey.value === "type") return a.typeLabel.localeCompare(b.typeLabel, "zh-CN") * mul;
    return a.title.localeCompare(b.title, "zh-CN") * mul;
  });
  return items;
});

const totalVisibleCount = computed(() => visibleFolders.value.length + visibleItems.value.length);

// ==================== 选中态 ====================
const selectedItemKey = ref<string | null>(null);
const selectedFolderKey = ref<string | null>(null);

const selectedItem = computed(() =>
  selectedItemKey.value ? visibleItems.value.find((i) => i.key === selectedItemKey.value) || null : null
);
const selectedFolder = computed(() =>
  selectedFolderKey.value ? visibleFolders.value.find((f) => f.key === selectedFolderKey.value) || null : null
);

const canRenameSelected = computed(() => {
  if (selectedItem.value) return true;
  if (selectedFolder.value) return !selectedFolder.value.isProtected;
  return false;
});
const canDeleteSelected = computed(() => canRenameSelected.value);

const moveTargetFolders = computed<LibraryFolderNode[]>(() => {
  if (selectedItem.value?.kind === "prompt") return promptFolderTree.value;
  if (selectedItem.value?.kind === "article") return articleFolderTree.value;
  return [];
});

function selectItemRow(item: UnifiedExplorerItem) {
  selectedItemKey.value = item.key;
  selectedFolderKey.value = null;
  closeTopMenus();
  closeBlankMenu();
}
function selectFolderRow(folder: UnifiedFolderRow) {
  selectedFolderKey.value = folder.key;
  selectedItemKey.value = null;
  closeTopMenus();
  closeBlankMenu();
}
function clearSelection() {
  selectedItemKey.value = null;
  selectedFolderKey.value = null;
  closeTopMenus();
  closeBlankMenu();
}

// ==================== 打开 / 复制 / 移动 / 删除 ====================
function openFolderRow(folder: UnifiedFolderRow) {
  if (folder.kind === "section" && folder.targetSection) {
    if (folder.targetSection === "prompts") navigateToPrompts(null);
    else if (folder.targetSection === "articles") navigateToArticles(null);
    else if (folder.targetSection === "stickers") navigateToStickers("");
    else if (folder.targetSection === "books") navigateToBooks();
    return;
  }
  if (folder.kind === "prompt-folder") {
    navigateToPrompts(folder.id);
  } else if (folder.kind === "article-folder") {
    navigateToArticles(folder.id);
  }
}

function openItemRow(item: UnifiedExplorerItem) {
  if (item.kind === "article" && item.rawArticle) {
    documents.openArticle({
      id: item.rawArticle.id,
      title: item.rawArticle.title,
      content: item.rawArticle.content,
      description: item.rawArticle.description,
      category: item.rawArticle.category,
      tags: item.rawArticle.tags,
      pinned: item.rawArticle.pinned,
      url: item.rawArticle.url,
      sourceName: item.rawArticle.sourceName,
      mode: "preview"
    });
  } else if (item.kind === "prompt" && item.rawPrompt) {
    handleEditPrompt(item.rawPrompt);
  } else if (item.kind === "book" && item.rawBook) {
    openedBookId.value = item.rawBook.id;
  }
}

function isOpenInNotepad(item: UnifiedExplorerItem): boolean {
  return documentViewerState.isOpen && documentViewerState.tabs.some(
    (tab) => tab.kind === item.kind && tab.entityId === item.id
  );
}

function editSelectedItem() {
  const item = selectedItem.value;
  if (!item) return;
  if (item.kind === "prompt" && item.rawPrompt) {
    handleEditPrompt(item.rawPrompt);
  } else if (item.kind === "article" && item.rawArticle) {
    handleEditArticle(item.rawArticle);
  }
}

async function copyItemRow(item: UnifiedExplorerItem) {
  if (item.kind === "prompt" && item.rawPrompt) {
    const ok = await backpackService.copyPromptText(item.rawPrompt);
    if (ok) showNotice("已复制提示词到剪贴板");
  } else if (item.kind === "article" && item.rawArticle) {
    const ok = await articleService.copyArticleText(item.rawArticle);
    if (ok) showNotice("已复制文章全文到剪贴板");
  }
}

function moveItemToFolder(item: UnifiedExplorerItem, targetFolderId: string) {
  if (item.kind === "prompt") {
    backpackService.updatePrompt(item.id, { category: targetFolderId });
    const name = promptFolderTree.value.find((f) => f.id === targetFolderId)?.name || "默认分组";
    showNotice(`已移动提示词到「${name}」`);
  } else {
    articleService.updateArticle(item.id, { category: targetFolderId });
    const name = articleFolderTree.value.find((f) => f.id === targetFolderId)?.name || "默认分组";
    showNotice(`已移动文章到「${name}」`);
  }
}

function moveSelectedToFolder(targetFolderId: string) {
  const item = selectedItem.value;
  closeTopMenus();
  if (!item) return;
  moveItemToFolder(item, targetFolderId);
  selectedItemKey.value = null;
}

function confirmDeleteSelected() {
  const item = selectedItem.value;
  const folder = selectedFolder.value;
  closeTopMenus();
  if (item) {
    selectedItemKey.value = null;
    if (item.kind === "prompt") {
      backpackService.deletePrompt(item.id);
      documentViewerController.syncEntityRemoved("prompt", item.id);
      showNotice("已删除提示词");
    } else {
      articleService.deleteArticle(item.id);
      documentViewerController.syncEntityRemoved("article", item.id);
      showNotice("已删除文章");
    }
  } else if (folder && !folder.isProtected) {
    selectedFolderKey.value = null;
    if (folder.kind === "prompt-folder") {
      backpackService.deleteCategory(folder.id);
      if (activePromptFolderId.value === folder.id) activePromptFolderId.value = null;
      showNotice(`已删除文件夹「${folder.name}」`);
    } else if (folder.kind === "article-folder") {
      articleService.deleteCategory(folder.id);
      if (activeArticleFolderId.value === folder.id) activeArticleFolderId.value = null;
      showNotice(`已删除文件夹「${folder.name}」`);
    }
  }
}

// ==================== 行内新建文件夹 ====================
const showInlineCreate = ref(false);
const inlineFolderName = ref("");
const inlineCreateTarget = ref<{ kind: "prompt" | "article"; parentId?: string } | null>(null);
const inlineCreateInput = ref<HTMLInputElement | null>(null);

async function openInlineCreateFolder(kind: "prompt" | "article", parentId?: string) {
  closeTopMenus();
  closeFolderMenu();
  closeBlankMenu();
  inlineCreateTarget.value = { kind, parentId };
  showInlineCreate.value = true;
  inlineFolderName.value = "";
  await nextTick();
  inlineCreateInput.value?.focus();
}

function startCreateFolderFromBar() {
  closeBlankMenu();
  if (activeSection.value === "prompts") {
    void openInlineCreateFolder("prompt", activePromptFolderId.value || undefined);
  } else if (activeSection.value === "articles") {
    void openInlineCreateFolder("article", activeArticleFolderId.value || undefined);
  }
}

function cancelInlineCreateFolder() {
  showInlineCreate.value = false;
  inlineFolderName.value = "";
  inlineCreateTarget.value = null;
}

function submitInlineCreateFolder() {
  const name = inlineFolderName.value.trim();
  const target = inlineCreateTarget.value;
  if (!name || !target) return;
  const ok = target.kind === "prompt"
    ? backpackService.addCategory(name, "📁", target.parentId)
    : articleService.addCategory(name, "📁", target.parentId);
  if (ok) {
    cancelInlineCreateFolder();
    showNotice(`已创建文件夹「${name}」`);
  } else {
    showNotice("同级已存在同名文件夹，请换一个名称。", true);
  }
}

// ==================== 行内文件与文件夹重命名 ====================
const renamingItemKey = ref<string | null>(null);
const renamingDraft = ref("");
const renameInputRef = ref<HTMLInputElement[] | HTMLInputElement | null>(null);
let renamingSubmitting = false;

async function startInlineRename(item: UnifiedExplorerItem) {
  closeContextMenu();
  closeTopMenus();
  cancelInlineFolderRename();
  renamingItemKey.value = item.key;
  renamingDraft.value = item.title;
  await nextTick();
  const input = Array.isArray(renameInputRef.value) ? renameInputRef.value[0] : renameInputRef.value;
  if (input) {
    input.focus();
    input.select();
  }
}

function cancelInlineRename() {
  renamingItemKey.value = null;
  renamingDraft.value = "";
}

function commitInlineRename(item: UnifiedExplorerItem) {
  if (renamingSubmitting || renamingItemKey.value !== item.key) return;
  const nextTitle = renamingDraft.value.trim();
  cancelInlineRename();
  if (!nextTitle || nextTitle === item.title) return;
  renamingSubmitting = true;
  try {
    if (item.kind === "prompt") {
      backpackService.updatePrompt(item.id, { title: nextTitle });
    } else if (item.kind === "book") {
      renameBookAsset(item.id, nextTitle);
    } else {
      articleService.updateArticle(item.id, { title: nextTitle });
    }
    showNotice("已重命名");
  } finally {
    renamingSubmitting = false;
  }
}

const renamingFolderKey = ref<string | null>(null);
const renamingFolderDraft = ref("");
const folderRenameInputRef = ref<HTMLInputElement[] | HTMLInputElement | null>(null);
let folderRenameSubmitting = false;

async function startInlineFolderRename(folder: UnifiedFolderRow) {
  if (folder.isProtected) return;
  closeFolderMenu();
  closeTopMenus();
  cancelInlineRename();
  renamingFolderKey.value = folder.key;
  renamingFolderDraft.value = folder.name;
  await nextTick();
  const input = Array.isArray(folderRenameInputRef.value) ? folderRenameInputRef.value[0] : folderRenameInputRef.value;
  if (input) {
    input.focus();
    input.select();
  }
}

function cancelInlineFolderRename() {
  renamingFolderKey.value = null;
  renamingFolderDraft.value = "";
}

function commitInlineFolderRename(folder: UnifiedFolderRow) {
  if (folderRenameSubmitting || renamingFolderKey.value !== folder.key) return;
  const nextName = renamingFolderDraft.value.trim();
  cancelInlineFolderRename();
  if (!nextName || nextName === folder.name) return;
  folderRenameSubmitting = true;
  try {
    const ok = folder.kind === "prompt-folder"
      ? backpackService.renameCategory(folder.id, nextName)
      : articleService.renameCategory(folder.id, nextName);
    if (ok) showNotice(`已重命名为「${nextName}」`);
    else showNotice("重命名失败，同级可能已有同名文件夹。", true);
  } finally {
    folderRenameSubmitting = false;
  }
}

function renameSelectedFromBar() {
  if (selectedItem.value) void startInlineRename(selectedItem.value);
  else if (selectedFolder.value && !selectedFolder.value.isProtected) void startInlineFolderRename(selectedFolder.value);
}

// ==================== 拖拽移动 ====================
const draggingItem = ref<UnifiedExplorerItem | null>(null);
const dragOverTargetKey = ref<string | null>(null);

function onItemDragStart(item: UnifiedExplorerItem, event: DragEvent) {
  draggingItem.value = item;
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", item.key);
  }
}
function onItemDragEnd() {
  draggingItem.value = null;
  dragOverTargetKey.value = null;
}
function canDropItemOnFolder(targetKind: "prompt" | "article"): boolean {
  const dragged = draggingItem.value;
  if (!dragged) return false;
  return dragged.kind === targetKind;
}
function onFolderDragOver(targetKey: string, targetKind: "prompt" | "article", event: DragEvent) {
  if (!canDropItemOnFolder(targetKind)) return;
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  dragOverTargetKey.value = targetKey;
}
function onFolderDragLeave(targetKey: string) {
  if (dragOverTargetKey.value === targetKey) dragOverTargetKey.value = null;
}
function onDropItemToFolder(targetKind: "prompt" | "article", targetFolderId: string) {
  const dragged = draggingItem.value;
  draggingItem.value = null;
  dragOverTargetKey.value = null;
  if (!dragged) return;
  if (dragged.kind !== targetKind) return;
  moveItemToFolder(dragged, targetFolderId);
}

// ==================== 右键菜单（空白处新建 + 文件 + 文件夹） ====================
const blankContextMenu = reactive({
  visible: false,
  x: 0,
  y: 0
});
function closeBlankMenu() {
  blankContextMenu.visible = false;
}
function openBlankContextMenu(event: MouseEvent) {
  closeContextMenu();
  closeFolderMenu();
  closeTopMenus();
  blankContextMenu.x = event.clientX;
  blankContextMenu.y = event.clientY;
  blankContextMenu.visible = true;
}

const itemContextMenu = reactive({
  visible: false,
  x: 0,
  y: 0,
  item: null as UnifiedExplorerItem | null,
  isConfirmingDelete: false
});
const contextMoveTarget = ref("__choose__");
function closeContextMenu() {
  itemContextMenu.visible = false;
  itemContextMenu.item = null;
  itemContextMenu.isConfirmingDelete = false;
}
function openItemContextMenu(item: UnifiedExplorerItem, event: MouseEvent) {
  closeFolderMenu();
  closeBlankMenu();
  closeTopMenus();
  itemContextMenu.item = item;
  itemContextMenu.isConfirmingDelete = false;
  contextMoveTarget.value = "__choose__";
  itemContextMenu.x = event.clientX;
  itemContextMenu.y = event.clientY;
  itemContextMenu.visible = true;
}
const contextMoveFolders = computed<LibraryFolderNode[]>(() => {
  if (itemContextMenu.item?.kind === "prompt") return promptFolderTree.value;
  if (itemContextMenu.item?.kind === "article") return articleFolderTree.value;
  return [];
});
function handleCtxOpen() {
  const item = itemContextMenu.item;
  closeContextMenu();
  if (item) openItemRow(item);
}
function handleCtxFillVars() {
  const item = itemContextMenu.item;
  closeContextMenu();
  if (item?.rawPrompt) handleOpenVariables(item.rawPrompt);
}
function handleCtxCopy() {
  const item = itemContextMenu.item;
  closeContextMenu();
  if (item) void copyItemRow(item);
}
function handleCtxEdit() {
  const item = itemContextMenu.item;
  closeContextMenu();
  if (!item) return;
  if (item.rawPrompt) handleEditPrompt(item.rawPrompt);
  else if (item.rawArticle) handleEditArticle(item.rawArticle);
}
function handleCtxRename() {
  const item = itemContextMenu.item;
  closeContextMenu();
  if (item) void startInlineRename(item);
}
function handleCtxMove() {
  const item = itemContextMenu.item;
  const target = contextMoveTarget.value;
  if (!item || target === "__choose__") return;
  closeContextMenu();
  moveItemToFolder(item, target);
}
function handleCtxDelete(event: MouseEvent) {
  event.stopPropagation();
  const item = itemContextMenu.item;
  if (!item) return;
  if (!itemContextMenu.isConfirmingDelete) {
    itemContextMenu.isConfirmingDelete = true;
    return;
  }
  closeContextMenu();
  if (selectedItemKey.value === item.key) selectedItemKey.value = null;
  if (item.kind === "prompt") {
    backpackService.deletePrompt(item.id);
    documentViewerController.syncEntityRemoved("prompt", item.id);
    showNotice("已删除提示词");
  } else if (item.kind === "book") {
    if (openedBookId.value === item.id) openedBookId.value = null;
    unmarkBookFolder(item.id, item.rawBook?.path);
    showNotice("已删除书籍");
  } else {
    articleService.deleteArticle(item.id);
    documentViewerController.syncEntityRemoved("article", item.id);
    showNotice("已删除文章");
  }
}

const folderContextMenu = reactive({
  visible: false,
  x: 0,
  y: 0,
  kind: "prompt" as "prompt" | "article",
  folderId: "",
  folderName: "",
  isProtected: false,
  mode: "menu" as "menu" | "rename" | "delete",
  draft: "",
  error: ""
});
const folderMenuInputRef = ref<HTMLInputElement | null>(null);
function closeFolderMenu() {
  folderContextMenu.visible = false;
  folderContextMenu.error = "";
}
function openFolderContextMenu(
  kind: "prompt" | "article",
  folder: { id: string; name: string; isProtected: boolean },
  event: MouseEvent
) {
  closeContextMenu();
  closeBlankMenu();
  closeTopMenus();
  Object.assign(folderContextMenu, {
    visible: true,
    x: event.clientX,
    y: event.clientY,
    kind,
    folderId: folder.id,
    folderName: folder.name,
    isProtected: folder.isProtected,
    mode: "menu",
    draft: folder.name,
    error: ""
  });
}
function openFolderFromCtx() {
  const { kind, folderId } = folderContextMenu;
  closeFolderMenu();
  if (kind === "prompt") navigateToPrompts(folderId);
  else navigateToArticles(folderId);
}
function createSubFolderFromCtx() {
  const { kind, folderId } = folderContextMenu;
  closeFolderMenu();
  if (kind === "prompt") navigateToPrompts(folderId);
  else navigateToArticles(folderId);
  void openInlineCreateFolder(kind, folderId);
}
async function startFolderCtxRename() {
  folderContextMenu.mode = "rename";
  folderContextMenu.error = "";
  await nextTick();
  folderMenuInputRef.value?.focus();
  folderMenuInputRef.value?.select();
}
function submitFolderCtxAction() {
  if (folderContextMenu.isProtected) return;
  const { kind, folderId, mode, draft, folderName } = folderContextMenu;
  if (mode === "rename") {
    const clean = draft.trim();
    if (!clean) {
      folderContextMenu.error = "文件夹名称不能为空";
      return;
    }
    const ok = kind === "prompt"
      ? backpackService.renameCategory(folderId, clean)
      : articleService.renameCategory(folderId, clean);
    if (!ok) {
      folderContextMenu.error = "同级已存在同名文件夹";
      return;
    }
    closeFolderMenu();
    showNotice(`已重命名为「${clean}」`);
  } else if (mode === "delete") {
    if (kind === "prompt") {
      backpackService.deleteCategory(folderId);
      if (activePromptFolderId.value === folderId) activePromptFolderId.value = null;
    } else {
      articleService.deleteCategory(folderId);
      if (activeArticleFolderId.value === folderId) activeArticleFolderId.value = null;
    }
    closeFolderMenu();
    showNotice(`已删除文件夹「${folderName}」`);
  }
}

// ==================== 快捷键 ====================
function onExplorerKeyDown(event: KeyboardEvent) {
  const tag = (event.target as HTMLElement | null)?.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
  if (event.altKey && event.key === "ArrowLeft" && canGoBack.value) {
    event.preventDefault();
    navigateBack();
    return;
  }
  if (event.altKey && event.key === "ArrowRight" && canGoForward.value) {
    event.preventDefault();
    navigateForward();
    return;
  }
  if (event.altKey && event.key === "ArrowUp" && canGoUp.value) {
    event.preventDefault();
    navigateUp();
    return;
  }
  if (activeSection.value === "stickers") return;
  if (event.key === "F2" && canRenameSelected.value) {
    event.preventDefault();
    renameSelectedFromBar();
  } else if (event.key === "Enter") {
    if (selectedFolder.value) {
      event.preventDefault();
      openFolderRow(selectedFolder.value);
    } else if (selectedItem.value) {
      event.preventDefault();
      openItemRow(selectedItem.value);
    }
  } else if (event.key === "Escape") {
    closeTopMenus();
    closeContextMenu();
    closeFolderMenu();
    closeBlankMenu();
  }
}

// ==================== 统一记事本视窗入口（新建 / 编辑 / 变量填空） ====================
function handleCreateNewPrompt() {
  closeTopMenus();
  closeBlankMenu();
  const category = activeSection.value === "prompts" && activePromptFolderId.value
    ? activePromptFolderId.value
    : (promptFolderTree.value[0]?.id || "default");
  documents.createPrompt({
    category,
    pinned: false
  });
}

function handleEditPrompt(item: PromptItem) {
  closeTopMenus();
  documents.openPrompt({
    id: item.id,
    title: item.title,
    content: item.content,
    description: item.description,
    category: item.category,
    tags: item.tags,
    pinned: item.pinned,
    mode: "edit"
  });
}

function handleOpenVariables(item: PromptItem) {
  closeTopMenus();
  documents.openPrompt({
    id: item.id,
    title: item.title,
    content: item.content,
    description: item.description,
    category: item.category,
    tags: item.tags,
    pinned: item.pinned,
    mode: "variables"
  });
}

function handleCreateNewArticle() {
  closeTopMenus();
  closeBlankMenu();
  const category = activeSection.value === "articles" && activeArticleFolderId.value
    ? activeArticleFolderId.value
    : (articleFolderTree.value[0]?.id || "default");
  documents.createArticle({
    category,
    pinned: false
  });
}

function handleEditArticle(item: SavedArticleItem) {
  closeTopMenus();
  documents.openArticle({
    id: item.id,
    title: item.title,
    content: item.content,
    description: item.description,
    category: item.category,
    tags: item.tags,
    pinned: item.pinned,
    url: item.url,
    sourceName: item.sourceName,
    mode: "edit"
  });
}

// ==================== 导入导出 ====================
const promptFileInputRef = ref<HTMLInputElement | null>(null);
const articleFileInputRef = ref<HTMLInputElement | null>(null);
const importMessage = ref("");

function triggerPromptImport() {
  closeTopMenus();
  promptFileInputRef.value?.click();
}
function triggerArticleImport() {
  closeTopMenus();
  articleFileInputRef.value?.click();
}
function exportPromptBackup() {
  closeTopMenus();
  backpackService.exportBackup();
}
function exportArticleBackup() {
  closeTopMenus();
  articleService.exportBackup();
}

function showImportStatus(res: { success: boolean; count?: number; error?: string }, unit: string) {
  importMessage.value = res.success ? `成功导入 ${res.count} ${unit}！` : (res.error || "导入失败");
  setTimeout(() => { importMessage.value = ""; }, 3500);
}
function handlePromptFileChange(event: Event) {
  readTextBackupFile(event, (text) => showImportStatus(backpackService.importBackup(text), "条提示词"));
}
function handleArticleFileChange(event: Event) {
  readTextBackupFile(event, (text) => showImportStatus(articleService.importBackup(text), "篇文章"));
}

// 窄屏适配
const isNarrow = ref(false);
function checkNarrow() {
  isNarrow.value = window.innerWidth < 740;
}

watch(() => activeSection.value, () => {
  closeTopMenus();
});

onMounted(() => {
  void backpackService.init();
  void articleService.init();
  void initBookmarkBooksStore();
  checkNarrow();
  window.addEventListener("resize", checkNarrow);
});

onBeforeUnmount(() => {
  if (noticeTimer !== undefined) clearTimeout(noticeTimer);
  window.removeEventListener("resize", checkNarrow);
});

function isItemCopied(item: UnifiedExplorerItem): boolean {
  return item.kind === "prompt"
    ? backpackState.copySuccessId === item.id
    : articleState.copySuccessId === item.id;
}

function getExcerpt(item: UnifiedExplorerItem): string {
  const raw = (item.description || item.content || "").replace(/\s+/g, " ").trim();
  if (!raw) return "暂无内容";
  return raw.length > 72 ? `${raw.slice(0, 72)}…` : raw;
}
</script>

<template>
  <BackpackFrame>
    <!-- Row 1：Windows 11 资源管理器顶部多标签栏 -->
    <template #tabs>
      <div class="win-tab-strip" role="tablist" aria-label="资料库标签页">
        <div
          v-for="tab in explorerTabs"
          :key="tab.id"
          class="win-tab no-drag"
          :class="{ active: tab.id === activeTabId }"
          role="tab"
          :aria-selected="tab.id === activeTabId"
          @click="selectExplorerTab(tab.id)"
          @auxclick.middle.prevent="closeExplorerTab(tab.id)"
        >
          <span class="win-tab-icon" aria-hidden="true">
            <svg v-if="tab.section === 'prompts'" viewBox="0 0 18 18" fill="none">
              <path d="M2.5 5A1.5 1.5 0 0 1 4 3.5h3.1l1.55 1.55H14A1.5 1.5 0 0 1 15.5 6.55v6.95A1.5 1.5 0 0 1 14 15H4a1.5 1.5 0 0 1-1.5-1.5V5Z" fill="#38bdf8" fill-opacity="0.22" stroke="#0284c7" stroke-width="1.25" />
              <path d="M6.2 9.2h5.6M6.2 11.7h3.6" stroke="#0284c7" stroke-width="1.2" stroke-linecap="round" />
            </svg>
            <svg v-else-if="tab.section === 'articles'" viewBox="0 0 18 18" fill="none">
              <path d="M2.5 5A1.5 1.5 0 0 1 4 3.5h3.1l1.55 1.55H14A1.5 1.5 0 0 1 15.5 6.55v6.95A1.5 1.5 0 0 1 14 15H4a1.5 1.5 0 0 1-1.5-1.5V5Z" fill="#34d399" fill-opacity="0.22" stroke="#059669" stroke-width="1.25" />
              <path d="M6.2 9.2h5.6M6.2 11.7h4.2" stroke="#059669" stroke-width="1.2" stroke-linecap="round" />
            </svg>
            <svg v-else-if="tab.section === 'stickers'" viewBox="0 0 18 18" fill="none">
              <path d="M2.5 5A1.5 1.5 0 0 1 4 3.5h3.1l1.55 1.55H14A1.5 1.5 0 0 1 15.5 6.55v6.95A1.5 1.5 0 0 1 14 15H4a1.5 1.5 0 0 1-1.5-1.5V5Z" fill="#818cf8" fill-opacity="0.24" stroke="#6366f1" stroke-width="1.25" />
              <circle cx="7" cy="9.3" r="1.1" fill="#6366f1" />
              <path d="m5.5 12.8 2.4-2.2 1.8 1.6 1.6-1.5 1.7 2.1" stroke="#6366f1" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <svg v-else viewBox="0 0 18 18" fill="none">
              <path d="M2.5 5A1.5 1.5 0 0 1 4 3.5h3.2l1.6 1.6H14A1.5 1.5 0 0 1 15.5 6.6v6.9A1.5 1.5 0 0 1 14 15H4a1.5 1.5 0 0 1-1.5-1.5V5Z" fill="#facc15" stroke="#ca8a04" stroke-width="1.15" />
            </svg>
          </span>
          <span class="win-tab-title">{{ getLocationLabel(tab) }}</span>
          <button
            v-if="explorerTabs.length > 1"
            type="button"
            class="win-tab-close"
            title="关闭标签页"
            aria-label="关闭标签页"
            @click.stop="closeExplorerTab(tab.id)"
          >
            <AppIcon name="close" :size="11" />
          </button>
        </div>
        <button
          type="button"
          class="win-tab-add"
          title="新建标签页"
          aria-label="新建标签页"
          @click="addExplorerTab()"
        >
          <AppIcon name="plus" :size="13" />
        </button>
      </div>
    </template>

    <div
      class="bp-container"
      tabindex="-1"
      @keydown="onExplorerKeyDown"
      @click="closeTopMenus"
    >
      <div v-if="importMessage" class="bp-alert-tip-bar">{{ importMessage }}</div>
      <div v-if="backpackState.statusMessage" class="bp-alert-tip-bar" role="alert">{{ backpackState.statusMessage }}</div>
      <div v-if="articleState.statusMessage" class="bp-alert-tip-bar" role="alert">{{ articleState.statusMessage }}</div>

      <input ref="promptFileInputRef" type="file" accept=".json" style="display: none" @change="handlePromptFileChange" />
      <input ref="articleFileInputRef" type="file" accept=".json" style="display: none" @change="handleArticleFileChange" />

      <!-- Row 2：独立导航栏 + 完整宽幅地址栏 + 搜索框（跨所有分组与图片目录统一） -->
      <div class="win-nav-toolbar" @click.stop>
        <div class="win-nav-arrows">
          <button
            type="button"
            class="win-nav-arrow-btn"
            title="后退 (Alt+←)"
            aria-label="后退"
            :disabled="!canGoBack"
            @click="navigateBack"
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45">
              <path d="M13 8H3.5M7 4.5 3.5 8 7 11.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            class="win-nav-arrow-btn"
            title="前进 (Alt+→)"
            aria-label="前进"
            :disabled="!canGoForward"
            @click="navigateForward"
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45">
              <path d="M3 8h9.5M9 4.5 12.5 8 9 11.5" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            class="win-nav-arrow-btn"
            title="返回上一级 (Alt+↑)"
            aria-label="返回上一级"
            :disabled="!canGoUp"
            @click="navigateUp"
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45">
              <path d="M8 13V3.5M4.5 7 8 3.5 11.5 7" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
          <button
            type="button"
            class="win-nav-arrow-btn"
            title="刷新"
            aria-label="刷新"
            @click="refreshCurrentView"
          >
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
              <path d="M13 8a5 5 0 1 1-1.35-3.42M13 3.2v2.7h-2.7" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </button>
        </div>

        <nav class="win-address-bar" aria-label="资料库路径">
          <span class="win-addr-root-ico" aria-hidden="true">
            <svg viewBox="0 0 18 18" fill="none">
              <path d="M2.5 5A1.5 1.5 0 0 1 4 3.5h3.2l1.6 1.6H14A1.5 1.5 0 0 1 15.5 6.6v6.9A1.5 1.5 0 0 1 14 15H4a1.5 1.5 0 0 1-1.5-1.5V5Z" stroke="#c89228" stroke-width="1.35" fill="rgba(234, 179, 8, 0.14)" />
            </svg>
          </span>
          <template v-for="(crumb, idx) in explorerBreadcrumbs" :key="`${idx}:${crumb.label}`">
            <svg class="win-addr-sep" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
              <path d="M4.5 2.8 7.8 6 4.5 9.2" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
            <button
              type="button"
              class="win-addr-crumb"
              :class="{ current: idx === explorerBreadcrumbs.length - 1 }"
              :title="crumb.label"
              @click="crumb.action()"
            >{{ crumb.label }}</button>
          </template>
        </nav>

        <div class="win-search-box">
          <SearchInput
            v-model="explorerSearch"
            size="sm"
            :stop-keydown="true"
            :placeholder="`在${currentLocationLabel}中搜索`"
            :aria-label="`在${currentLocationLabel}中搜索`"
          />
        </div>
      </div>

      <!-- Row 3：独立命令栏（非图片视图由资料库渲染；图片视图由 StickerBoard 无缝投送到全宽槽位） -->
      <div v-show="activeSection === 'stickers'" ref="stickerCmdTargetRef" class="win-stickers-cmd-slot" @click.stop />
      <header v-if="activeSection !== 'stickers'" class="win-cmd-bar" @click.stop>
        <div class="win-cmd-group">
          <!-- + 新建 ▾ -->
          <div class="win-cmd-dropdown-wrap">
            <button
              type="button"
              class="win-cmd-btn win-cmd-primary"
              @click="toggleTopMenu('new')"
            >
              <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M8 3.2v9.6M3.2 8h9.6" stroke-linecap="round" />
              </svg>
              <span>新建</span>
              <svg class="win-caret" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M3 4.5 6 7.5 9 4.5" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
            <div v-if="openTopMenu === 'new'" class="win-popover-menu win-new-menu">
              <button
                type="button"
                class="win-popover-item"
                :disabled="!canCreateFolderHere"
                :title="canCreateFolderHere ? '在当前目录下新建文件夹' : '请先进入「提示词」或「文章」目录后再新建文件夹'"
                @click="startCreateFolderFromBar"
              >
                <span class="win-menu-ico is-folder" aria-hidden="true">
                  <svg viewBox="0 0 20 20" fill="none">
                    <path d="M2.5 5.6A1.6 1.6 0 0 1 4.1 4h3.5l1.65 1.65H15.9A1.6 1.6 0 0 1 17.5 7.25v7.15A1.6 1.6 0 0 1 15.9 16H4.1a1.6 1.6 0 0 1-1.6-1.6V5.6Z" fill="#facc15" stroke="#ca8a04" stroke-width="1.35" stroke-linejoin="round" />
                    <path d="M2.8 8.3h14.4" stroke="#ca8a04" stroke-opacity="0.45" stroke-width="1.1" />
                  </svg>
                </span>
                <span class="win-popover-label">新建文件夹</span>
              </button>
              <button type="button" class="win-popover-item" @click="handleCreateNewPrompt">
                <span class="win-menu-ico is-prompt" aria-hidden="true">
                  <svg viewBox="0 0 20 20" fill="none">
                    <path d="M3.5 5.2A1.7 1.7 0 0 1 5.2 3.5h9.6a1.7 1.7 0 0 1 1.7 1.7v7.1a1.7 1.7 0 0 1-1.7 1.7H8.8l-3.4 2.5a.4.4 0 0 1-.65-.32V14H5.2a1.7 1.7 0 0 1-1.7-1.7V5.2Z" fill="#38bdf8" fill-opacity="0.22" stroke="#0284c7" stroke-width="1.45" stroke-linejoin="round" />
                    <path d="M6.8 7.7h6.4M6.8 10.4h4.2" stroke="#0284c7" stroke-width="1.35" stroke-linecap="round" />
                  </svg>
                </span>
                <span class="win-popover-label">新建提示词</span>
              </button>
              <button type="button" class="win-popover-item" @click="handleCreateNewArticle">
                <span class="win-menu-ico is-article" aria-hidden="true">
                  <svg viewBox="0 0 20 20" fill="none">
                    <path d="M5 3.3h6.4L15.6 7.5v8.9a1.6 1.6 0 0 1-1.6 1.6H5a1.6 1.6 0 0 1-1.6-1.6V4.9A1.6 1.6 0 0 1 5 3.3Z" fill="#34d399" fill-opacity="0.22" stroke="#059669" stroke-width="1.45" stroke-linejoin="round" />
                    <path d="M11.2 3.5v4h4M6.8 10.7h6.4M6.8 13.7h4.4" stroke="#059669" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </span>
                <span class="win-popover-label">保存新文章</span>
              </button>
            </div>
          </div>

          <span class="win-cmd-sep" aria-hidden="true" />

          <!-- 剪切 / 移动到文件夹 -->
          <div class="win-cmd-dropdown-wrap">
            <button
              type="button"
              class="win-cmd-icon-btn"
              title="移动到文件夹"
              aria-label="移动到文件夹"
              :disabled="!selectedItem"
              @click="toggleTopMenu('move')"
            >
              <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
                <circle cx="4.5" cy="11.5" r="2" />
                <circle cx="11.5" cy="11.5" r="2" />
                <path d="M5.7 9.9 11 3M10.3 9.9 5 3" stroke-linecap="round" />
              </svg>
            </button>
            <div v-if="openTopMenu === 'move' && selectedItem" class="win-popover-menu win-popover-scroll">
              <div class="win-popover-title">移动到{{ selectedItem.kind === 'prompt' ? '提示词' : '文章' }}文件夹</div>
              <button
                v-for="folder in moveTargetFolders"
                :key="folder.id"
                type="button"
                class="win-popover-item"
                :style="{ paddingLeft: `${10 + Math.min(folder.depth, 4) * 12}px` }"
                @click="moveSelectedToFolder(folder.id)"
              >
                <span class="win-menu-ico is-folder is-sm" aria-hidden="true">
                  <svg viewBox="0 0 20 20" fill="none">
                    <path d="M2.5 5.6A1.6 1.6 0 0 1 4.1 4h3.5l1.65 1.65H15.9A1.6 1.6 0 0 1 17.5 7.25v7.15A1.6 1.6 0 0 1 15.9 16H4.1a1.6 1.6 0 0 1-1.6-1.6V5.6Z" fill="#facc15" stroke="#ca8a04" stroke-width="1.35" />
                  </svg>
                </span>
                <span class="win-popover-label">{{ folder.name }}</span>
              </button>
            </div>
          </div>

          <!-- 复制内容 -->
          <button
            type="button"
            class="win-cmd-icon-btn"
            title="复制内容"
            aria-label="复制内容"
            :disabled="!selectedItem"
            @click="selectedItem && copyItemRow(selectedItem)"
          >
            <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
              <rect x="5.5" y="5.5" width="7.5" height="8" rx="1.2" />
              <path d="M10.5 5.5V3.7A1.2 1.2 0 0 0 9.3 2.5H3.7A1.2 1.2 0 0 0 2.5 3.7v6.6a1.2 1.2 0 0 0 1.2 1.2h1.8" />
            </svg>
          </button>

          <!-- 重命名 (F2) -->
          <button
            type="button"
            class="win-cmd-icon-btn"
            title="重命名 (F2)"
            aria-label="重命名"
            :disabled="!canRenameSelected"
            @click="renameSelectedFromBar"
          >
            <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35">
              <path d="M9.5 2.5h2M9.5 13.5h2M10.5 2.5v11" stroke-linecap="round" />
              <rect x="2" y="4.5" width="6.5" height="7" rx="1" />
              <path d="M12.5 4.5H14a.8.8 0 0 1 .8.8v5.4a.8.8 0 0 1-.8.8h-1.5" stroke-linecap="round" />
            </svg>
          </button>

          <!-- 编辑 -->
          <button
            type="button"
            class="win-cmd-icon-btn"
            title="编辑"
            aria-label="编辑"
            :disabled="!selectedItem"
            @click="editSelectedItem"
          >
            <AppIcon name="edit" :size="15" />
          </button>

          <!-- 删除（无模态内联确认弹层） -->
          <div class="win-cmd-dropdown-wrap">
            <button
              type="button"
              class="win-cmd-icon-btn win-cmd-danger"
              title="删除"
              aria-label="删除"
              :disabled="!canDeleteSelected"
              @click="toggleTopMenu('delete')"
            >
              <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
                <path d="M3 4.5h10M6 4.5V3.2c0-.4.3-.7.7-.7h2.6c.4 0 .7.3.7.7v1.3M4.5 4.5l.6 8.3c0 .4.4.7.8.7h4.2c.4 0 .8-.3.8-.7l.6-8.3" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
            <div v-if="openTopMenu === 'delete' && canDeleteSelected" class="win-popover-menu win-confirm-popover">
              <p class="win-confirm-text">
                确定删除「{{ selectedItem ? selectedItem.title : selectedFolder?.name }}」？
              </p>
              <p v-if="selectedFolder" class="win-confirm-sub">
                文件夹内的条目和子文件夹将保留并移至上一级或默认分组。
              </p>
              <div class="win-confirm-actions">
                <button type="button" class="win-confirm-btn danger" @click="confirmDeleteSelected">确认删除</button>
                <button type="button" class="win-confirm-btn" @click="closeTopMenus">取消</button>
              </div>
            </div>
          </div>

          <span class="win-cmd-sep" aria-hidden="true" />

          <!-- ⇅ 排序 ▾ -->
          <div class="win-cmd-dropdown-wrap">
            <button type="button" class="win-cmd-btn" @click="toggleTopMenu('sort')">
              <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
                <path d="M5 3v10M5 13l-2-2M5 13l2-2M11 13V3M11 3 9 5M11 3l2 2" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
              <span>排序</span>
              <svg class="win-caret" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M3 4.5 6 7.5 9 4.5" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
            <div v-if="openTopMenu === 'sort'" class="win-popover-menu">
              <button
                v-for="opt in sortOptions"
                :key="opt.key"
                type="button"
                class="win-popover-item"
                :class="{ active: sortKey === opt.key }"
                @click="setSortKey(opt.key)"
              >
                <span class="win-radio-dot">{{ sortKey === opt.key ? '●' : '' }}</span>
                <span>{{ opt.label }}</span>
              </button>
              <div class="win-popover-sep" />
              <button type="button" class="win-popover-item" :class="{ active: sortDir === 'asc' }" @click="setSortDir('asc')">
                <span class="win-radio-dot">{{ sortDir === 'asc' ? '●' : '' }}</span>
                <span>递增</span>
              </button>
              <button type="button" class="win-popover-item" :class="{ active: sortDir === 'desc' }" @click="setSortDir('desc')">
                <span class="win-radio-dot">{{ sortDir === 'desc' ? '●' : '' }}</span>
                <span>递减</span>
              </button>
            </div>
          </div>

          <!-- ☰ 查看 ▾ -->
          <div class="win-cmd-dropdown-wrap">
            <button type="button" class="win-cmd-btn" @click="toggleTopMenu('view')">
              <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
                <path d="M2.5 4h11M2.5 8h11M2.5 12h11" stroke-linecap="round" />
              </svg>
              <span>查看</span>
              <svg class="win-caret" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5">
                <path d="M3 4.5 6 7.5 9 4.5" stroke-linecap="round" stroke-linejoin="round" />
              </svg>
            </button>
            <div v-if="openTopMenu === 'view'" class="win-popover-menu">
              <button type="button" class="win-popover-item" :class="{ active: viewMode === 'details' }" @click="setViewMode('details')">
                <span class="win-radio-dot">{{ viewMode === 'details' ? '●' : '' }}</span>
                <span>详细信息</span>
              </button>
              <button type="button" class="win-popover-item" :class="{ active: viewMode === 'large' }" @click="setViewMode('large')">
                <span class="win-radio-dot">{{ viewMode === 'large' ? '●' : '' }}</span>
                <span>大图标</span>
              </button>
              <button type="button" class="win-popover-item" :class="{ active: viewMode === 'medium' }" @click="setViewMode('medium')">
                <span class="win-radio-dot">{{ viewMode === 'medium' ? '●' : '' }}</span>
                <span>中图标</span>
              </button>
            </div>
          </div>

          <!-- ··· 更多 -->
          <div class="win-cmd-dropdown-wrap">
            <button type="button" class="win-cmd-icon-btn" title="更多操作" aria-label="更多操作" @click="toggleTopMenu('more')">
              <svg class="win-ico" viewBox="0 0 16 16" fill="currentColor">
                <circle cx="3.5" cy="8" r="1.2" />
                <circle cx="8" cy="8" r="1.2" />
                <circle cx="12.5" cy="8" r="1.2" />
              </svg>
            </button>
            <div v-if="openTopMenu === 'more'" class="win-popover-menu win-popover-more">
              <template v-if="selectedItem?.rawPrompt && selectedItem.variables.length > 0">
                <button type="button" class="win-popover-item" @click="handleOpenVariables(selectedItem.rawPrompt)">
                  <span class="win-menu-ico is-amber is-sm" aria-hidden="true">
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45">
                      <path d="M9.2 1.8 3.8 8.7h4.1l-1.1 5.5 5.4-6.9H8.1l1.1-5.5Z" stroke-linejoin="round" />
                    </svg>
                  </span>
                  <span>填充变量并使用</span>
                </button>
                <div class="win-popover-sep" />
              </template>
              <template v-if="availableTags.length > 0">
                <div class="win-popover-title">按标签筛选</div>
                <div class="win-popover-tag-wrap">
                  <button
                    v-for="tag in availableTags.slice(0, 14)"
                    :key="tag"
                    type="button"
                    class="win-popover-tag"
                    :class="{ active: activeTagFilter === tag }"
                    @click="selectTagForCurrentView(tag)"
                  >#{{ tag }}</button>
                </div>
                <div class="win-popover-sep" />
              </template>
              <div class="win-popover-title">备份与迁移</div>
              <button type="button" class="win-popover-item" @click="triggerPromptImport">
                <span class="win-menu-ico is-prompt is-sm" aria-hidden="true">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45">
                    <path d="M8 2.5v7.5m0 0 2.6-2.6M8 10 5.4 7.4M2.8 11.2v1.3a1 1 0 0 0 1 1h8.4a1 1 0 0 0 1-1v-1.3" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </span>
                <span>导入提示词 (.json)</span>
              </button>
              <button type="button" class="win-popover-item" @click="exportPromptBackup">
                <span class="win-menu-ico is-prompt is-sm" aria-hidden="true">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45">
                    <path d="M8 10V2.5m0 0 2.6 2.6M8 2.5 5.4 5.1M2.8 11.2v1.3a1 1 0 0 0 1 1h8.4a1 1 0 0 0 1-1v-1.3" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </span>
                <span>导出提示词备份</span>
              </button>
              <button type="button" class="win-popover-item" @click="triggerArticleImport">
                <span class="win-menu-ico is-article is-sm" aria-hidden="true">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45">
                    <path d="M8 2.5v7.5m0 0 2.6-2.6M8 10 5.4 7.4M2.8 11.2v1.3a1 1 0 0 0 1 1h8.4a1 1 0 0 0 1-1v-1.3" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </span>
                <span>导入文章 (.json)</span>
              </button>
              <button type="button" class="win-popover-item" @click="exportArticleBackup">
                <span class="win-menu-ico is-article is-sm" aria-hidden="true">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45">
                    <path d="M8 10V2.5m0 0 2.6 2.6M8 2.5 5.4 5.1M2.8 11.2v1.3a1 1 0 0 0 1 1h8.4a1 1 0 0 0 1-1v-1.3" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </span>
                <span>导出文章备份</span>
              </button>
            </div>
          </div>
        </div>

        <!-- 命令栏右侧：标签筛选胶囊 + Win11 预览窗格开关 -->
        <div class="win-cmd-right">
          <span v-if="activeTagFilter" class="win-filter-chip">
            <span>#{{ activeTagFilter }}</span>
            <button type="button" class="win-filter-chip-x" title="清除标签筛选" aria-label="清除标签筛选" @click="clearActiveTagFilter">
              <AppIcon name="close" :size="10" />
            </button>
          </span>
          <button
            type="button"
            class="win-cmd-btn win-preview-toggle"
            :class="{ active: previewPaneOpen }"
            :aria-pressed="previewPaneOpen"
            title="显示或隐藏右侧预览窗格"
            @click="togglePreviewPane"
          >
            <svg class="win-ico" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35">
              <rect x="2" y="2.5" width="12" height="11" rx="1.5" />
              <path d="M9.5 2.5v11" />
            </svg>
            <span>预览</span>
          </button>
        </div>
      </header>

      <!-- 主体分栏：左侧导航树 + 中间主内容区 + 可选右侧预览窗格 -->
      <section class="bp-explorer-shell" :class="{ 'is-narrow': isNarrow }">
        <!-- 1. 左侧导航栏（精简聚焦：仅保留可折叠「资料库目录」树） -->
        <aside class="win-nav-pane" aria-label="资料库文件夹导航">
          <div class="win-nav-list">
            <div class="win-nav-tree-root">
              <div class="win-nav-branch-row">
                <button
                  type="button"
                  class="win-nav-chevron-btn"
                  :aria-label="expandedNav.libraryTree ? '收起资料库目录' : '展开资料库目录'"
                  @click.stop="expandedNav.libraryTree = !expandedNav.libraryTree"
                >
                  <svg class="win-chevron-svg" :class="{ open: expandedNav.libraryTree }" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6">
                    <path d="M4.5 3 7.5 6 4.5 9" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </button>
                <button
                  type="button"
                  class="win-nav-item win-nav-tree-head"
                  :class="{ active: activeSection === 'root' }"
                  @click="navigateToRoot"
                >
                  <span class="win-nav-ico-wrap is-root" aria-hidden="true">
                    <svg class="win-nav-ico" viewBox="0 0 20 20" fill="none">
                      <rect x="3" y="4" width="14" height="10" rx="1.8" stroke="#0284c7" stroke-width="1.45" fill="rgba(2, 132, 199, 0.14)" />
                      <path d="M7.5 16.5h5M10 14v2.5" stroke="#0284c7" stroke-width="1.45" stroke-linecap="round" />
                    </svg>
                  </span>
                  <span class="win-nav-label">资料库目录</span>
                </button>
              </div>

              <div v-show="expandedNav.libraryTree" class="win-nav-tree-body">
                <!-- 提示词子文件夹分支 -->
                <div class="win-nav-group">
                  <div class="win-nav-branch-row win-nav-branch-indent">
                    <button
                      type="button"
                      class="win-nav-chevron-btn"
                      :aria-label="expandedNav.prompts ? '收起提示词子文件夹' : '展开提示词子文件夹'"
                      @click.stop="expandedNav.prompts = !expandedNav.prompts"
                    >
                      <svg class="win-chevron-svg" :class="{ open: expandedNav.prompts }" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6">
                        <path d="M4.5 3 7.5 6 4.5 9" stroke-linecap="round" stroke-linejoin="round" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      class="win-nav-item win-nav-sub is-section-prompts"
                      :class="{ active: activeSection === 'prompts' && !activePromptFolderId }"
                      @click="navigateToPrompts(null)"
                    >
                      <svg class="win-nav-sub-ico" viewBox="0 0 20 20" fill="none">
                        <path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h3.6l1.7 1.8H16A1.5 1.5 0 0 1 17.5 7.3v7.2A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5v-9Z" stroke="#0284c7" stroke-width="1.4" fill="rgba(56, 189, 248, 0.2)" />
                      </svg>
                      <span class="win-nav-label">提示词</span>
                      <span class="win-nav-count">{{ backpackState.prompts.length }}</span>
                    </button>
                  </div>
                  <div v-show="expandedNav.prompts" class="win-nav-children">
                    <button
                      v-for="folder in promptFolderTree"
                      :key="`nav-p:${folder.id}`"
                      type="button"
                      class="win-nav-item win-nav-sub win-nav-leaf"
                      :class="{
                        active: activeSection === 'prompts' && activePromptFolderId === folder.id,
                        'is-drop-target': dragOverTargetKey === `nav-p:${folder.id}`
                      }"
                      :style="{ paddingLeft: `${42 + Math.min(folder.depth, 4) * 14}px` }"
                      :title="folder.name"
                      @click="navigateToPrompts(folder.id)"
                      @contextmenu.prevent.stop="openFolderContextMenu('prompt', { id: folder.id, name: folder.name, isProtected: folder.isDefault }, $event)"
                      @dragover.prevent="onFolderDragOver(`nav-p:${folder.id}`, 'prompt', $event)"
                      @dragleave="onFolderDragLeave(`nav-p:${folder.id}`)"
                      @drop.prevent="onDropItemToFolder('prompt', folder.id)"
                    >
                      <svg class="win-nav-sub-ico" viewBox="0 0 20 20" fill="none">
                        <path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h3.6l1.7 1.8H16A1.5 1.5 0 0 1 17.5 7.3v7.2A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5v-9Z" stroke="#ca8a04" stroke-width="1.3" fill="rgba(250, 204, 21, 0.34)" />
                      </svg>
                      <span class="win-nav-label">{{ folder.name }}</span>
                      <span v-if="folder.totalCount > 0" class="win-nav-count">{{ folder.totalCount }}</span>
                    </button>
                  </div>
                </div>

                <!-- 文章子文件夹分支 -->
                <div class="win-nav-group">
                  <div class="win-nav-branch-row win-nav-branch-indent">
                    <button
                      type="button"
                      class="win-nav-chevron-btn"
                      :aria-label="expandedNav.articles ? '收起文章子文件夹' : '展开文章子文件夹'"
                      @click.stop="expandedNav.articles = !expandedNav.articles"
                    >
                      <svg class="win-chevron-svg" :class="{ open: expandedNav.articles }" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6">
                        <path d="M4.5 3 7.5 6 4.5 9" stroke-linecap="round" stroke-linejoin="round" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      class="win-nav-item win-nav-sub is-section-articles"
                      :class="{ active: activeSection === 'articles' && !activeArticleFolderId }"
                      @click="navigateToArticles(null)"
                    >
                      <svg class="win-nav-sub-ico" viewBox="0 0 20 20" fill="none">
                        <path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h3.6l1.7 1.8H16A1.5 1.5 0 0 1 17.5 7.3v7.2A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5v-9Z" stroke="#059669" stroke-width="1.4" fill="rgba(52, 211, 153, 0.2)" />
                      </svg>
                      <span class="win-nav-label">文章</span>
                      <span class="win-nav-count">{{ articleState.articles.length }}</span>
                    </button>
                  </div>
                  <div v-show="expandedNav.articles" class="win-nav-children">
                    <button
                      v-for="folder in articleFolderTree"
                      :key="`nav-a:${folder.id}`"
                      type="button"
                      class="win-nav-item win-nav-sub win-nav-leaf"
                      :class="{
                        active: activeSection === 'articles' && activeArticleFolderId === folder.id,
                        'is-drop-target': dragOverTargetKey === `nav-a:${folder.id}`
                      }"
                      :style="{ paddingLeft: `${42 + Math.min(folder.depth, 4) * 14}px` }"
                      :title="folder.name"
                      @click="navigateToArticles(folder.id)"
                      @contextmenu.prevent.stop="openFolderContextMenu('article', { id: folder.id, name: folder.name, isProtected: folder.isDefault }, $event)"
                      @dragover.prevent="onFolderDragOver(`nav-a:${folder.id}`, 'article', $event)"
                      @dragleave="onFolderDragLeave(`nav-a:${folder.id}`)"
                      @drop.prevent="onDropItemToFolder('article', folder.id)"
                    >
                      <svg class="win-nav-sub-ico" viewBox="0 0 20 20" fill="none">
                        <path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h3.6l1.7 1.8H16A1.5 1.5 0 0 1 17.5 7.3v7.2A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5v-9Z" stroke="#ca8a04" stroke-width="1.3" fill="rgba(250, 204, 21, 0.34)" />
                      </svg>
                      <span class="win-nav-label">{{ folder.name }}</span>
                      <span v-if="folder.totalCount > 0" class="win-nav-count">{{ folder.totalCount }}</span>
                    </button>
                  </div>
                </div>

                <!-- 图片子文件夹分支 -->
                <div class="win-nav-group">
                  <div class="win-nav-branch-row win-nav-branch-indent">
                    <button
                      type="button"
                      class="win-nav-chevron-btn"
                      :disabled="stickerNavFolders.length === 0"
                      :aria-label="expandedNav.stickers ? '收起图片子文件夹' : '展开图片子文件夹'"
                      @click.stop="expandedNav.stickers = !expandedNav.stickers"
                    >
                      <svg
                        v-if="stickerNavFolders.length > 0"
                        class="win-chevron-svg"
                        :class="{ open: expandedNav.stickers }"
                        viewBox="0 0 12 12"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.6"
                      >
                        <path d="M4.5 3 7.5 6 4.5 9" stroke-linecap="round" stroke-linejoin="round" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      class="win-nav-item win-nav-sub is-section-stickers"
                      :class="{ active: activeSection === 'stickers' && stickerCurrentPath === '' }"
                      @click="navigateToStickers('')"
                    >
                      <svg class="win-nav-sub-ico" viewBox="0 0 20 20" fill="none">
                        <path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h3.6l1.7 1.8H16A1.5 1.5 0 0 1 17.5 7.3v7.2A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5v-9Z" stroke="#6366f1" stroke-width="1.4" fill="rgba(129, 140, 248, 0.22)" />
                      </svg>
                      <span class="win-nav-label">图片</span>
                      <span v-if="stickerTotalCount !== null" class="win-nav-count">{{ stickerTotalCount }}</span>
                    </button>
                  </div>
                  <div v-show="expandedNav.stickers && stickerNavFolders.length > 0" class="win-nav-children">
                    <button
                      v-for="folder in stickerNavFolders"
                      :key="`nav-s:${folder.path}`"
                      type="button"
                      class="win-nav-item win-nav-sub win-nav-leaf"
                      :class="{ active: activeSection === 'stickers' && stickerCurrentPath === folder.path }"
                      :style="{ paddingLeft: `${42 + Math.max(0, folder.depth - 1) * 14}px` }"
                      :title="folder.path"
                      @click="navigateToStickers(folder.path)"
                    >
                      <svg class="win-nav-sub-ico" viewBox="0 0 20 20" fill="none">
                        <path d="M2.5 5.5A1.5 1.5 0 0 1 4 4h3.6l1.7 1.8H16A1.5 1.5 0 0 1 17.5 7.3v7.2A1.5 1.5 0 0 1 16 16H4a1.5 1.5 0 0 1-1.5-1.5v-9Z" stroke="#ca8a04" stroke-width="1.3" fill="rgba(250, 204, 21, 0.34)" />
                      </svg>
                      <span class="win-nav-label">{{ folder.name }}</span>
                      <span v-if="folder.itemCount > 0" class="win-nav-count">{{ folder.itemCount }}</span>
                    </button>
                  </div>
                </div>

                <!-- 书籍分支 -->
                <div class="win-nav-branch">
                  <div class="win-nav-row">
                    <span class="win-nav-chevron" aria-hidden="true" />
                    <button
                      type="button"
                      class="win-nav-item win-nav-sub is-section-books"
                      :class="{ active: activeSection === 'books' }"
                      @click="navigateToBooks"
                    >
                      <svg class="win-nav-sub-ico" viewBox="0 0 20 20" fill="none">
                        <path d="M4 3.5h10.5A1.5 1.5 0 0 1 16 5v11.5H5.5A1.5 1.5 0 0 1 4 15V3.5Z" stroke="#d97706" stroke-width="1.4" fill="rgba(251, 191, 36, 0.24)" />
                        <path d="M7 3.5v13" stroke="#d97706" stroke-width="1.2" />
                      </svg>
                      <span class="win-nav-label">书籍</span>
                      <span class="win-nav-count">{{ bookAssets.length }}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </aside>

        <!-- 2. 右侧工作区：图片（表情包）视图（复用 Row 2 地址栏与搜索框） -->
        <div v-if="stickersVisited" v-show="activeSection === 'stickers'" class="bp-right-stage bp-stickers-stage">
          <StickerBoard
            dock-owned
            hide-nav-pane
            :active="activeSection === 'stickers'"
            :external-path="stickerTargetPath"
            :external-search="explorerSearch"
            :refresh-signal="stickerRefreshSignal"
            :cmd-bar-target="stickerCmdTargetRef"
            @folders-change="onStickerFoldersChange"
            @path-change="onStickerPathChange"
            @total-change="onStickerTotalChange"
            @navigate-root="navigateToRoot"
          />
        </div>

        <!-- 3. 右侧工作区：统一的 个人文件夹 / 提示词 / 文章 -->
        <div v-show="activeSection !== 'stickers'" class="bp-right-stage">
          <div class="win-workspace-split">
            <!-- 主文件区（空白处右键打开与「新建」一致的三项菜单） -->
            <main
              class="win-main-pane"
              @click="clearSelection"
              @contextmenu.prevent="openBlankContextMenu($event)"
            >
              <!-- 视图 A：详细信息（Windows 11 默认表格视图） -->
              <div v-if="viewMode === 'details'" class="win-details-view">
                <div class="win-details-head" role="row">
                  <button type="button" class="win-col-head win-col-name" @click.stop="onClickColumnSort('name')">
                    <span>名称</span>
                    <svg v-if="sortKey === 'name'" class="win-sort-arrow" :class="{ desc: sortDir === 'desc' }" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6">
                      <path d="M3 7.5 6 4.5l3 3" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                  </button>
                  <button type="button" class="win-col-head win-col-date" @click.stop="onClickColumnSort('date')">
                    <span>修改日期</span>
                    <svg v-if="sortKey === 'date'" class="win-sort-arrow" :class="{ desc: sortDir === 'desc' }" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6">
                      <path d="M3 7.5 6 4.5l3 3" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                  </button>
                  <button type="button" class="win-col-head win-col-type" @click.stop="onClickColumnSort('type')">
                    <span>类型</span>
                    <svg v-if="sortKey === 'type'" class="win-sort-arrow" :class="{ desc: sortDir === 'desc' }" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6">
                      <path d="M3 7.5 6 4.5l3 3" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                  </button>
                  <button type="button" class="win-col-head win-col-size" @click.stop="onClickColumnSort('size')">
                    <span>大小</span>
                    <svg v-if="sortKey === 'size'" class="win-sort-arrow" :class="{ desc: sortDir === 'desc' }" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.6">
                      <path d="M3 7.5 6 4.5l3 3" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                  </button>
                </div>

                <!-- 行内新建文件夹 -->
                <div v-if="showInlineCreate" class="win-details-row win-new-folder-row" @click.stop>
                  <div class="win-cell-name">
                    <svg class="win-row-folder-svg" viewBox="0 0 24 24" fill="none">
                      <path d="M3 7.2A2.2 2.2 0 0 1 5.2 5h4l1.8 1.9h7.8A2.2 2.2 0 0 1 21 9.1v8.7a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.8V7.2Z" fill="#f59e0b" />
                      <path d="M3 9.6A1.6 1.6 0 0 1 4.6 8h14.8A1.6 1.6 0 0 1 21 9.6v8.2a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.8V9.6Z" fill="#facc15" stroke="#ca8a04" stroke-width="1" />
                    </svg>
                    <input
                      ref="inlineCreateInput"
                      v-model="inlineFolderName"
                      type="text"
                      class="win-inline-input"
                      placeholder="新建文件夹名称，按 Enter 确认"
                      maxlength="32"
                      @keydown="onImeEnter($event, submitInlineCreateFolder)"
                      @keydown.esc.prevent="cancelInlineCreateFolder"
                      @keydown.stop
                    />
                    <button type="button" class="win-inline-btn primary" :disabled="!inlineFolderName.trim()" @click="submitInlineCreateFolder">创建</button>
                    <button type="button" class="win-inline-btn" @click="cancelInlineCreateFolder">取消</button>
                  </div>
                  <div class="win-cell-date">—</div>
                  <div class="win-cell-type">文件夹</div>
                  <div class="win-cell-size">—</div>
                </div>

                <!-- 文件夹行 -->
                <div
                  v-for="folder in visibleFolders"
                  :key="folder.key"
                  class="win-details-row explorer-folder-row"
                  :class="{
                    selected: selectedFolderKey === folder.key,
                    'is-drop-target': dragOverTargetKey === folder.key
                  }"
                  role="row"
                  @click.stop="selectFolderRow(folder)"
                  @dblclick.stop="renamingFolderKey !== folder.key && openFolderRow(folder)"
                  @contextmenu.prevent.stop="folder.kind !== 'section' && (selectFolderRow(folder), openFolderContextMenu(folder.kind === 'prompt-folder' ? 'prompt' : 'article', { id: folder.id, name: folder.name, isProtected: folder.isProtected }, $event))"
                  @dragover.prevent="folder.kind !== 'section' && onFolderDragOver(folder.key, folder.kind === 'prompt-folder' ? 'prompt' : 'article', $event)"
                  @dragleave="onFolderDragLeave(folder.key)"
                  @drop.prevent="folder.kind !== 'section' && onDropItemToFolder(folder.kind === 'prompt-folder' ? 'prompt' : 'article', folder.id)"
                >
                  <div class="win-cell-name">
                    <svg v-if="folder.accent === 'prompts'" class="win-row-folder-svg" viewBox="0 0 24 24" fill="none">
                      <path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-7.2L6.6 19.6a.5.5 0 0 1-.8-.4v-2.7H6a2 2 0 0 1-2-2V6Z" stroke="#0284c7" stroke-width="1.5" fill="rgba(56, 189, 248, 0.2)" />
                      <path d="M8 9.2h8M8 12.4h5.2" stroke="#0284c7" stroke-width="1.4" stroke-linecap="round" />
                    </svg>
                    <svg v-else-if="folder.accent === 'articles'" class="win-row-folder-svg" viewBox="0 0 24 24" fill="none">
                      <path d="M6 4h8l4 4v12a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 20V5.5A1.5 1.5 0 0 1 6 4Z" stroke="#059669" stroke-width="1.5" fill="rgba(52, 211, 153, 0.2)" />
                      <path d="M8 12h8M8 15.5h5.5" stroke="#059669" stroke-width="1.4" stroke-linecap="round" />
                    </svg>
                    <svg v-else-if="folder.accent === 'stickers'" class="win-row-folder-svg" viewBox="0 0 24 24" fill="none">
                      <rect x="3.5" y="4.5" width="17" height="15" rx="2.2" stroke="#6366f1" stroke-width="1.5" fill="rgba(129, 140, 248, 0.2)" />
                      <circle cx="8.8" cy="9.5" r="1.4" fill="#6366f1" />
                      <path d="m5.5 17 4.2-4.2 3 2.8 2.4-2.4 3.4 3.8" stroke="#6366f1" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>
                    <svg v-else-if="folder.accent === 'books'" class="win-row-folder-svg" viewBox="0 0 24 24" fill="none">
                      <path d="M5 4.5h12a2 2 0 0 1 2 2v13H6.5A1.5 1.5 0 0 1 5 18V4.5Z" stroke="#d97706" stroke-width="1.5" fill="rgba(251, 191, 36, 0.24)" />
                      <path d="M8.5 4.5v15" stroke="#d97706" stroke-width="1.3" />
                    </svg>
                    <svg v-else class="win-row-folder-svg" viewBox="0 0 24 24" fill="none">
                      <path d="M3 7.2A2.2 2.2 0 0 1 5.2 5h4l1.8 1.9h7.8A2.2 2.2 0 0 1 21 9.1v8.7a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.8V7.2Z" fill="#eab308" />
                      <path d="M3 9.7A1.5 1.5 0 0 1 4.5 8.2h15a1.5 1.5 0 0 1 1.5 1.5v8.1a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.8V9.7Z" fill="#facc15" stroke="#ca8a04" stroke-width="0.9" />
                    </svg>

                    <input
                      v-if="renamingFolderKey === folder.key"
                      ref="folderRenameInputRef"
                      v-model="renamingFolderDraft"
                      type="text"
                      class="win-inline-input"
                      maxlength="32"
                      @click.stop
                      @dblclick.stop
                      @keydown="onImeEnter($event, () => commitInlineFolderRename(folder))"
                      @keydown.esc.prevent="cancelInlineFolderRename"
                      @keydown.stop
                      @blur="commitInlineFolderRename(folder)"
                    />
                    <span v-else class="win-name-text" :title="folder.name">{{ folder.name }}</span>
                  </div>
                  <div class="win-cell-date">—</div>
                  <div class="win-cell-type">{{ folder.kind === 'section' ? '资料库文件夹' : '文件夹' }}</div>
                  <div class="win-cell-size">
                    <span class="win-count-pill">{{ folder.count }} 项</span>
                  </div>
                </div>

                <!-- 统一提示词 & 文章条目行 -->
                <div
                  v-for="item in visibleItems"
                  :key="item.key"
                  class="win-details-row explorer-file-row"
                  :class="{
                    selected: selectedItemKey === item.key,
                    'is-active-drawer': isOpenInNotepad(item)
                  }"
                  role="row"
                  draggable="true"
                  @click.stop="selectItemRow(item)"
                  @dblclick.stop="renamingItemKey !== item.key && openItemRow(item)"
                  @contextmenu.prevent.stop="selectItemRow(item); openItemContextMenu(item, $event)"
                  @dragstart="onItemDragStart(item, $event)"
                  @dragend="onItemDragEnd"
                >
                  <div class="win-cell-name">
                    <span class="win-file-badge" :class="item.kind === 'prompt' ? 'is-prompt' : (item.kind === 'book' ? 'is-book' : 'is-article')" aria-hidden="true">
                      <svg v-if="item.kind === 'prompt'" viewBox="0 0 16 16" fill="none">
                        <path d="M2.5 4.2A1.7 1.7 0 0 1 4.2 2.5h7.6a1.7 1.7 0 0 1 1.7 1.7v5.4a1.7 1.7 0 0 1-1.7 1.7H7.2l-2.8 2a.35.35 0 0 1-.55-.28V11.3h-.65a1.7 1.7 0 0 1-1.7-1.7V4.2Z" stroke="currentColor" stroke-width="1.35" />
                      </svg>
                      <svg v-else-if="item.kind === 'book'" viewBox="0 0 16 16" fill="none">
                        <path d="M3.5 2.5h8.2A1.3 1.3 0 0 1 13 3.8v9.7H4.8A1.3 1.3 0 0 1 3.5 12.2V2.5Z" stroke="currentColor" stroke-width="1.35" />
                        <path d="M5.8 2.5v11" stroke="currentColor" stroke-width="1.2" />
                      </svg>
                      <svg v-else viewBox="0 0 16 16" fill="none">
                        <path d="M4 2.5h5.2L12.5 5.8v7.7a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-10a1 1 0 0 1 1-1Z" stroke="currentColor" stroke-width="1.35" />
                        <path d="M5.5 8.5h5M5.5 11h3.5" stroke="currentColor" stroke-width="1.25" stroke-linecap="round" />
                      </svg>
                    </span>

                    <input
                      v-if="renamingItemKey === item.key"
                      ref="renameInputRef"
                      v-model="renamingDraft"
                      type="text"
                      class="win-inline-input"
                      maxlength="128"
                      @click.stop
                      @dblclick.stop
                      @keydown="onImeEnter($event, () => commitInlineRename(item))"
                      @keydown.esc.prevent="cancelInlineRename"
                      @keydown.stop
                      @blur="commitInlineRename(item)"
                    />
                    <template v-else>
                      <span class="win-name-text" :title="item.title">{{ item.title }}</span>
                      <button
                        v-if="item.variables.length > 0 && item.rawPrompt"
                        type="button"
                        class="win-row-var-pill"
                        :title="`包含变量: ${item.variables.join(', ')}，点击填充并使用`"
                        @click.stop="handleOpenVariables(item.rawPrompt)"
                      >&#123;&#123;{{ item.variables.length }}&#125;&#125;</button>
                      <button
                        v-for="tag in item.tags.slice(0, 2)"
                        :key="tag"
                        type="button"
                        class="win-row-tag-pill"
                        @click.stop="item.kind === 'prompt' ? selectPromptTag(tag) : selectArticleTag(tag)"
                      >#{{ tag }}</button>
                      <span v-if="isItemCopied(item)" class="win-copied-pill">已复制</span>
                    </template>
                  </div>
                  <div class="win-cell-date">{{ formatExplorerDateTime(item.updatedAt) }}</div>
                  <div class="win-cell-type" :title="item.typeLabel">{{ item.typeLabel }}</div>
                  <div class="win-cell-size">{{ item.sizeText }}</div>
                </div>

                <!-- 空状态 -->
                <div v-if="visibleFolders.length === 0 && visibleItems.length === 0 && !showInlineCreate" class="win-empty-state">
                  <div class="win-empty-illustration" aria-hidden="true">
                    <svg viewBox="0 0 64 64" fill="none">
                      <rect x="8" y="16" width="48" height="36" rx="8" fill="rgba(250, 204, 21, 0.16)" />
                      <path d="M13 22.5A3.5 3.5 0 0 1 16.5 19h9.8l3.6 3.6h17.6a3.5 3.5 0 0 1 3.5 3.5v19.4a3.5 3.5 0 0 1-3.5 3.5h-31a3.5 3.5 0 0 1-3.5-3.5v-23Z" fill="#eab308" />
                      <path d="M13 27a2.5 2.5 0 0 1 2.5-2.5h33A2.5 2.5 0 0 1 51 27v18.5a3.5 3.5 0 0 1-3.5 3.5h-31a3.5 3.5 0 0 1-3.5-3.5V27Z" fill="#fde047" stroke="#ca8a04" stroke-width="1.4" />
                    </svg>
                  </div>
                  <p class="win-empty-title">{{ explorerSearch || activeTagFilter ? '没有匹配的资料' : '此文件夹为空' }}</p>
                  <p class="win-empty-sub">
                    {{ explorerSearch || activeTagFilter ? '试试更换搜索关键词或清除标签筛选' : '右键空白处或点击下方快捷按钮开始整理资料' }}
                  </p>
                  <div v-if="!explorerSearch && !activeTagFilter" class="win-empty-actions" @click.stop>
                    <button v-if="canCreateFolderHere" type="button" class="win-empty-cta is-folder" @click="startCreateFolderFromBar">
                      新建文件夹
                    </button>
                    <button type="button" class="win-empty-cta is-prompt" @click="handleCreateNewPrompt">
                      新建提示词
                    </button>
                    <button type="button" class="win-empty-cta is-article" @click="handleCreateNewArticle">
                      保存新文章
                    </button>
                  </div>
                </div>
              </div>

              <!-- 视图 B/C：大图标 / 中图标 卡片网格视图 -->
              <div v-else class="win-icon-view" :class="`is-${viewMode}-icons`">
                <div v-if="showInlineCreate" class="win-grid-create-bar" @click.stop>
                  <svg class="win-row-folder-svg" viewBox="0 0 24 24" fill="none">
                    <path d="M3 7.2A2.2 2.2 0 0 1 5.2 5h4l1.8 1.9h7.8A2.2 2.2 0 0 1 21 9.1v8.7a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.8V7.2Z" fill="#eab308" />
                    <path d="M3 9.7A1.5 1.5 0 0 1 4.5 8.2h15a1.5 1.5 0 0 1 1.5 1.5v8.1a2.2 2.2 0 0 1-2.2 2.2H5.2A2.2 2.2 0 0 1 3 17.8V9.7Z" fill="#facc15" stroke="#ca8a04" stroke-width="0.9" />
                  </svg>
                  <input
                    ref="inlineCreateInput"
                    v-model="inlineFolderName"
                    type="text"
                    class="win-inline-input"
                    placeholder="输入新建文件夹名称，按 Enter 确认"
                    maxlength="32"
                    @keydown="onImeEnter($event, submitInlineCreateFolder)"
                    @keydown.esc.prevent="cancelInlineCreateFolder"
                    @keydown.stop
                  />
                  <button type="button" class="win-inline-btn primary" :disabled="!inlineFolderName.trim()" @click="submitInlineCreateFolder">创建</button>
                  <button type="button" class="win-inline-btn" @click="cancelInlineCreateFolder">取消</button>
                </div>

                <div class="win-icon-grid">
                  <!-- 文件夹磁贴 -->
                  <div
                    v-for="folder in visibleFolders"
                    :key="`g:${folder.key}`"
                    class="win-icon-tile explorer-folder-tile"
                    :class="[
                      folder.accent ? `is-accent-${folder.accent}` : 'is-folder-tile',
                      {
                        selected: selectedFolderKey === folder.key,
                        'is-drop-target': dragOverTargetKey === folder.key
                      }
                    ]"
                    @click.stop="selectFolderRow(folder)"
                    @dblclick.stop="renamingFolderKey !== folder.key && openFolderRow(folder)"
                    @contextmenu.prevent.stop="folder.kind !== 'section' && (selectFolderRow(folder), openFolderContextMenu(folder.kind === 'prompt-folder' ? 'prompt' : 'article', { id: folder.id, name: folder.name, isProtected: folder.isProtected }, $event))"
                    @dragover.prevent="folder.kind !== 'section' && onFolderDragOver(folder.key, folder.kind === 'prompt-folder' ? 'prompt' : 'article', $event)"
                    @dragleave="onFolderDragLeave(folder.key)"
                    @drop.prevent="folder.kind !== 'section' && onDropItemToFolder(folder.kind === 'prompt-folder' ? 'prompt' : 'article', folder.id)"
                  >
                    <div class="win-tile-head">
                      <svg v-if="folder.accent === 'prompts'" class="win-tile-folder-svg" viewBox="0 0 48 48" fill="none">
                        <rect x="6" y="8" width="36" height="30" rx="7" fill="rgba(56, 189, 248, 0.16)" stroke="#0284c7" stroke-width="2" />
                        <path d="M15 19h18M15 26h12" stroke="#0284c7" stroke-width="2.4" stroke-linecap="round" />
                      </svg>
                      <svg v-else-if="folder.accent === 'articles'" class="win-tile-folder-svg" viewBox="0 0 48 48" fill="none">
                        <path d="M12 7h15l10 10v22a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3V10a3 3 0 0 1 3-3Z" fill="rgba(52, 211, 153, 0.16)" stroke="#059669" stroke-width="2" stroke-linejoin="round" />
                        <path d="M27 7v10h10M16 25h16M16 32h11" stroke="#059669" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
                      </svg>
                      <svg v-else-if="folder.accent === 'stickers'" class="win-tile-folder-svg" viewBox="0 0 48 48" fill="none">
                        <rect x="7" y="9" width="34" height="30" rx="5" fill="rgba(129, 140, 248, 0.18)" stroke="#6366f1" stroke-width="2" />
                        <circle cx="17.5" cy="19" r="3" fill="#6366f1" />
                        <path d="m11 34 8.5-8.5 6 5.5 5-5 6.5 8" stroke="#6366f1" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
                      </svg>
                      <svg v-else class="win-tile-folder-svg" viewBox="0 0 48 48" fill="none">
                        <path d="M5 14a4 4 0 0 1 4-4h9.2l4 4H39a4 4 0 0 1 4 4v17a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V14Z" fill="#eab308" />
                        <path d="M5 19a3 3 0 0 1 3-3h32a3 3 0 0 1 3 3v16a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V19Z" fill="#fde047" stroke="#ca8a04" stroke-width="1.5" />
                      </svg>
                      <span class="win-tile-badge">{{ folder.count }} 项</span>
                    </div>
                    <input
                      v-if="renamingFolderKey === folder.key"
                      ref="folderRenameInputRef"
                      v-model="renamingFolderDraft"
                      type="text"
                      class="win-inline-input win-tile-input"
                      maxlength="32"
                      @click.stop
                      @dblclick.stop
                      @keydown="onImeEnter($event, () => commitInlineFolderRename(folder))"
                      @keydown.esc.prevent="cancelInlineFolderRename"
                      @keydown.stop
                      @blur="commitInlineFolderRename(folder)"
                    />
                    <div v-else class="win-tile-title" :title="folder.name">{{ folder.name }}</div>
                    <div class="win-tile-meta">{{ folder.kind === 'section' ? '资料库文件夹' : '文件夹' }}</div>
                  </div>

                  <!-- 提示词 / 文章磁贴 -->
                  <div
                    v-for="item in visibleItems"
                    :key="`g:${item.key}`"
                    class="win-icon-tile explorer-doc-tile"
                    :class="[
                      item.kind === 'prompt' ? 'is-prompt-tile' : 'is-article-tile',
                      { selected: selectedItemKey === item.key }
                    ]"
                    draggable="true"
                    @click.stop="selectItemRow(item)"
                    @dblclick.stop="renamingItemKey !== item.key && openItemRow(item)"
                    @contextmenu.prevent.stop="selectItemRow(item); openItemContextMenu(item, $event)"
                    @dragstart="onItemDragStart(item, $event)"
                    @dragend="onItemDragEnd"
                  >
                    <div class="win-tile-head">
                      <span class="win-file-badge" :class="item.kind === 'prompt' ? 'is-prompt' : 'is-article'">
                        {{ item.kind === 'prompt' ? 'Prompt' : '文章' }}
                      </span>
                      <span v-if="isItemCopied(item)" class="win-copied-pill">已复制</span>
                    </div>
                    <input
                      v-if="renamingItemKey === item.key"
                      ref="renameInputRef"
                      v-model="renamingDraft"
                      type="text"
                      class="win-inline-input win-tile-input"
                      maxlength="128"
                      @click.stop
                      @dblclick.stop
                      @keydown="onImeEnter($event, () => commitInlineRename(item))"
                      @keydown.esc.prevent="cancelInlineRename"
                      @keydown.stop
                      @blur="commitInlineRename(item)"
                    />
                    <div v-else class="win-tile-title" :title="item.title">{{ item.title }}</div>
                    <p v-if="viewMode === 'large'" class="win-tile-excerpt">{{ getExcerpt(item) }}</p>
                    <div class="win-tile-meta">
                      <span>{{ item.sizeText }}</span>
                      <span>{{ formatExplorerDateTime(item.updatedAt) }}</span>
                    </div>
                  </div>
                </div>

                <div v-if="visibleFolders.length === 0 && visibleItems.length === 0 && !showInlineCreate" class="win-empty-state">
                  <div class="win-empty-illustration" aria-hidden="true">
                    <svg viewBox="0 0 64 64" fill="none">
                      <rect x="8" y="16" width="48" height="36" rx="8" fill="rgba(250, 204, 21, 0.16)" />
                      <path d="M13 22.5A3.5 3.5 0 0 1 16.5 19h9.8l3.6 3.6h17.6a3.5 3.5 0 0 1 3.5 3.5v19.4a3.5 3.5 0 0 1-3.5 3.5h-31a3.5 3.5 0 0 1-3.5-3.5v-23Z" fill="#eab308" />
                      <path d="M13 27a2.5 2.5 0 0 1 2.5-2.5h33A2.5 2.5 0 0 1 51 27v18.5a3.5 3.5 0 0 1-3.5 3.5h-31a3.5 3.5 0 0 1-3.5-3.5V27Z" fill="#fde047" stroke="#ca8a04" stroke-width="1.4" />
                    </svg>
                  </div>
                  <p class="win-empty-title">{{ explorerSearch || activeTagFilter ? '没有匹配的资料' : '此文件夹为空' }}</p>
                  <p class="win-empty-sub">{{ explorerSearch || activeTagFilter ? '请尝试更换关键词' : '右键空白处或点击下方快捷按钮开始整理资料库' }}</p>
                  <div v-if="!explorerSearch && !activeTagFilter" class="win-empty-actions" @click.stop>
                    <button v-if="canCreateFolderHere" type="button" class="win-empty-cta is-folder" @click="startCreateFolderFromBar">
                      新建文件夹
                    </button>
                    <button type="button" class="win-empty-cta is-prompt" @click="handleCreateNewPrompt">
                      新建提示词
                    </button>
                    <button type="button" class="win-empty-cta is-article" @click="handleCreateNewArticle">
                      保存新文章
                    </button>
                  </div>
                </div>
              </div>
            </main>

            <!-- 右侧 Win11 风格预览窗格（点击命令栏「预览」开关切换） -->
            <aside v-if="previewPaneOpen" class="win-preview-pane" aria-label="文件预览窗格" @click.stop>
              <template v-if="selectedItem">
                <div class="win-preview-head" :class="selectedItem.kind === 'prompt' ? 'is-prompt' : 'is-article'">
                  <span class="win-file-badge" :class="selectedItem.kind === 'prompt' ? 'is-prompt' : 'is-article'">
                    {{ selectedItem.kind === 'prompt' ? '提示词' : '文章' }}
                  </span>
                  <h3 class="win-preview-title">{{ selectedItem.title }}</h3>
                  <div class="win-preview-meta">
                    <span>{{ formatExplorerDateTime(selectedItem.updatedAt) }}</span>
                    <span>·</span>
                    <span>{{ selectedItem.sizeText }}</span>
                  </div>
                  <div v-if="selectedItem.tags.length" class="win-preview-tags">
                    <span v-for="tag in selectedItem.tags" :key="tag" class="win-preview-tag">#{{ tag }}</span>
                  </div>
                </div>
                <div class="win-preview-body">
                  <p v-if="selectedItem.description" class="win-preview-desc">{{ selectedItem.description }}</p>
                  <pre class="win-preview-content">{{ selectedItem.content || '暂无正文内容' }}</pre>
                </div>
                <div class="win-preview-actions">
                  <button type="button" class="win-preview-btn primary" @click="openItemRow(selectedItem)">
                    在记事本中打开
                  </button>
                  <button type="button" class="win-preview-btn" @click="copyItemRow(selectedItem)">
                    复制内容
                  </button>
                </div>
              </template>
              <template v-else-if="selectedFolder">
                <div class="win-preview-empty">
                  <svg class="win-preview-folder-ico" viewBox="0 0 48 48" fill="none">
                    <path d="M5 14a4 4 0 0 1 4-4h9.2l4 4H39a4 4 0 0 1 4 4v17a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V14Z" fill="#eab308" />
                    <path d="M5 19a3 3 0 0 1 3-3h32a3 3 0 0 1 3 3v16a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V19Z" fill="#fde047" stroke="#ca8a04" stroke-width="1.6" />
                  </svg>
                  <strong>{{ selectedFolder.name }}</strong>
                  <p>{{ selectedFolder.count }} 个项目</p>
                  <button type="button" class="win-preview-btn primary" @click="openFolderRow(selectedFolder)">打开文件夹</button>
                </div>
              </template>
              <template v-else>
                <div class="win-preview-empty">
                  <span class="win-preview-placeholder-ico" aria-hidden="true">
                    <svg viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.5">
                      <rect x="4" y="6" width="28" height="24" rx="4" />
                      <path d="M19 6v24M23 13h5M23 18h4M23 23h5" stroke-linecap="round" />
                    </svg>
                  </span>
                  <p>选择要预览的提示词或文章</p>
                </div>
              </template>
            </aside>
          </div>

          <!-- 底部状态栏 -->
          <footer class="win-status-bar">
            <div class="win-status-left">
              <span>{{ totalVisibleCount }} 个项目</span>
              <template v-if="selectedItem">
                <span class="win-status-sep">|</span>
                <span>已选择 1 个项目（{{ selectedItem.typeLabel }} · {{ selectedItem.sizeText }}）</span>
              </template>
              <template v-else-if="selectedFolder">
                <span class="win-status-sep">|</span>
                <span>已选择文件夹「{{ selectedFolder.name }}」</span>
              </template>
              <span v-if="notice" class="win-status-notice" :class="{ bad: noticeBad }">{{ notice }}</span>
            </div>
            <div class="win-status-right">
              <div class="win-quick-views" role="group" aria-label="视图切换">
                <button
                  type="button"
                  class="win-qv-btn"
                  :class="{ active: viewMode === 'details' }"
                  title="详细信息"
                  aria-label="详细信息视图"
                  @click="setViewMode('details')"
                >
                  <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.4">
                    <path d="M2 3.5h10M2 7h10M2 10.5h10" stroke-linecap="round" />
                  </svg>
                </button>
                <button
                  type="button"
                  class="win-qv-btn"
                  :class="{ active: viewMode !== 'details' }"
                  title="图标网格"
                  aria-label="图标网格视图"
                  @click="setViewMode('large')"
                >
                  <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="1.35">
                    <rect x="2" y="2" width="4" height="4" rx="0.8" />
                    <rect x="8" y="2" width="4" height="4" rx="0.8" />
                    <rect x="2" y="8" width="4" height="4" rx="0.8" />
                    <rect x="8" y="8" width="4" height="4" rx="0.8" />
                  </svg>
                </button>
              </div>
            </div>
          </footer>

          <!-- 空白处右键菜单（与顶部「+ 新建」菜单完全一致的三项） -->
          <ContextMenuSurface
            v-if="blankContextMenu.visible"
            :anchor="blankContextMenu"
            :min-width="196"
            class="win-context-menu win-blank-context-menu"
            @click.stop
            @close="closeBlankMenu"
          >
            <button
              type="button"
              class="win-ctx-item"
              :disabled="!canCreateFolderHere"
              :title="canCreateFolderHere ? '在当前目录下新建文件夹' : '请先进入「提示词」或「文章」目录后再新建文件夹'"
              @click="startCreateFolderFromBar"
            >
              <span class="win-menu-ico is-folder" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none">
                  <path d="M2.5 5.6A1.6 1.6 0 0 1 4.1 4h3.5l1.65 1.65H15.9A1.6 1.6 0 0 1 17.5 7.25v7.15A1.6 1.6 0 0 1 15.9 16H4.1a1.6 1.6 0 0 1-1.6-1.6V5.6Z" fill="#facc15" stroke="#ca8a04" stroke-width="1.35" stroke-linejoin="round" />
                  <path d="M2.8 8.3h14.4" stroke="#ca8a04" stroke-opacity="0.45" stroke-width="1.1" />
                </svg>
              </span>
              <span>新建文件夹</span>
            </button>
            <button type="button" class="win-ctx-item" @click="handleCreateNewPrompt">
              <span class="win-menu-ico is-prompt" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none">
                  <path d="M3.5 5.2A1.7 1.7 0 0 1 5.2 3.5h9.6a1.7 1.7 0 0 1 1.7 1.7v7.1a1.7 1.7 0 0 1-1.7 1.7H8.8l-3.4 2.5a.4.4 0 0 1-.65-.32V14H5.2a1.7 1.7 0 0 1-1.7-1.7V5.2Z" fill="#38bdf8" fill-opacity="0.22" stroke="#0284c7" stroke-width="1.45" stroke-linejoin="round" />
                  <path d="M6.8 7.7h6.4M6.8 10.4h4.2" stroke="#0284c7" stroke-width="1.35" stroke-linecap="round" />
                </svg>
              </span>
              <span>新建提示词</span>
            </button>
            <button type="button" class="win-ctx-item" @click="handleCreateNewArticle">
              <span class="win-menu-ico is-article" aria-hidden="true">
                <svg viewBox="0 0 20 20" fill="none">
                  <path d="M5 3.3h6.4L15.6 7.5v8.9a1.6 1.6 0 0 1-1.6 1.6H5a1.6 1.6 0 0 1-1.6-1.6V4.9A1.6 1.6 0 0 1 5 3.3Z" fill="#34d399" fill-opacity="0.22" stroke="#059669" stroke-width="1.45" stroke-linejoin="round" />
                  <path d="M11.2 3.5v4h4M6.8 10.7h6.4M6.8 13.7h4.4" stroke="#059669" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </span>
              <span>保存新文章</span>
            </button>
          </ContextMenuSurface>

          <!-- 条目右键菜单 -->
          <ContextMenuSurface
            v-if="itemContextMenu.visible && itemContextMenu.item"
            :anchor="itemContextMenu"
            :min-width="196"
            class="win-context-menu"
            @click.stop
            @close="closeContextMenu"
          >
            <button type="button" class="win-ctx-item" @click="handleCtxOpen">
              <span class="win-menu-ico is-sm" :class="itemContextMenu.item.kind === 'article' ? 'is-article' : 'is-prompt'" aria-hidden="true">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
                  <path d="M3 3.2h4.2a1.8 1.8 0 0 1 1.8 1.8v8.2a1.5 1.5 0 0 0-1.5-1.5H3V3.2Zm10 0H8.8A1.8 1.8 0 0 0 7 5v8.2a1.5 1.5 0 0 1 1.5-1.5H13V3.2Z" stroke-linejoin="round" />
                </svg>
              </span>
              <span>{{ itemContextMenu.item.kind === 'article' ? '阅读全文' : '打开 / 编辑' }}</span>
            </button>
            <button
              v-if="itemContextMenu.item.variables.length > 0"
              type="button"
              class="win-ctx-item"
              @click="handleCtxFillVars"
            >
              <span class="win-menu-ico is-amber is-sm" aria-hidden="true">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45">
                  <path d="M9.2 1.8 3.8 8.7h4.1l-1.1 5.5 5.4-6.9H8.1l1.1-5.5Z" stroke-linejoin="round" />
                </svg>
              </span>
              <span>填充变量并使用</span>
            </button>
            <button type="button" class="win-ctx-item" @click="handleCtxCopy">
              <span class="win-menu-ico is-neutral is-sm" aria-hidden="true">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
                  <rect x="5.5" y="5.5" width="7.5" height="8" rx="1.2" />
                  <path d="M10.5 5.5V3.7A1.2 1.2 0 0 0 9.3 2.5H3.7A1.2 1.2 0 0 0 2.5 3.7v6.6a1.2 1.2 0 0 0 1.2 1.2h1.8" />
                </svg>
              </span>
              <span>复制全文</span>
            </button>
            <button type="button" class="win-ctx-item" @click="handleCtxEdit">
              <span class="win-menu-ico is-prompt is-sm" aria-hidden="true">
                <AppIcon name="edit" :size="13" />
              </span>
              <span>编辑详情</span>
            </button>
            <button type="button" class="win-ctx-item" @click="handleCtxRename">
              <span class="win-menu-ico is-neutral is-sm" aria-hidden="true">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35">
                  <path d="M9.5 2.5h2M9.5 13.5h2M10.5 2.5v11" stroke-linecap="round" />
                  <rect x="2" y="4.5" width="6.5" height="7" rx="1" />
                  <path d="M12.5 4.5H14a.8.8 0 0 1 .8.8v5.4a.8.8 0 0 1-.8.8h-1.5" stroke-linecap="round" />
                </svg>
              </span>
              <span>重命名 (F2)</span>
            </button>
            <a
              v-if="itemContextMenu.item.url"
              :href="itemContextMenu.item.url"
              target="_blank"
              rel="noreferrer"
              class="win-ctx-item"
              @click="closeContextMenu"
            >
              <span class="win-menu-ico is-prompt is-sm" aria-hidden="true">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45">
                  <path d="M6.5 3.5h6v6M12.5 3.5l-7 7" stroke-linecap="round" stroke-linejoin="round" />
                  <path d="M11 9.5v2.3a1.2 1.2 0 0 1-1.2 1.2H4.2A1.2 1.2 0 0 1 3 11.8V6.2A1.2 1.2 0 0 1 4.2 5h2.3" stroke-linecap="round" />
                </svg>
              </span>
              <span>打开原文链接</span>
            </a>
            <div class="win-popover-sep" />
            <div class="win-ctx-move-box">
              <label class="win-ctx-move-label">移动到文件夹</label>
              <CustomSelect
                class="win-ctx-select"
                size="xs"
                :model-value="contextMoveTarget"
                :options="[
                  { value: '__choose__', label: '选择目标文件夹…' },
                  ...contextMoveFolders.map((folder) => ({
                    value: folder.id,
                    label: `${'　'.repeat(Math.min(folder.depth, 4))}${folder.name}`
                  }))
                ]"
                @update:model-value="(val) => { contextMoveTarget = String(val); handleCtxMove(); }"
              />
            </div>
            <div class="win-popover-sep" />
            <button type="button" class="win-ctx-item danger" @click="handleCtxDelete($event)">
              <span class="win-menu-ico is-danger is-sm" aria-hidden="true">
                <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
                  <path d="M3 4.5h10M6 4.5V3.2c0-.4.3-.7.7-.7h2.6c.4 0 .7.3.7.7v1.3M4.5 4.5l.6 8.3c0 .4.4.7.8.7h4.2c.4 0 .8-.3.8-.7l.6-8.3" stroke-linecap="round" stroke-linejoin="round" />
                </svg>
              </span>
              <span>{{ itemContextMenu.isConfirmingDelete ? '再次点击确认删除' : '删除' }}</span>
            </button>
          </ContextMenuSurface>

          <!-- 文件夹右键菜单 -->
          <ContextMenuSurface
            v-if="folderContextMenu.visible"
            :anchor="folderContextMenu"
            :min-width="196"
            class="win-context-menu"
            @click.stop
            @close="closeFolderMenu"
          >
            <template v-if="folderContextMenu.mode === 'menu'">
              <button type="button" class="win-ctx-item" @click="openFolderFromCtx">
                <span class="win-menu-ico is-folder is-sm" aria-hidden="true">
                  <svg viewBox="0 0 20 20" fill="none">
                    <path d="M2.5 5.6A1.6 1.6 0 0 1 4.1 4h3.5l1.65 1.65H15.9A1.6 1.6 0 0 1 17.5 7.25v7.15A1.6 1.6 0 0 1 15.9 16H4.1a1.6 1.6 0 0 1-1.6-1.6V5.6Z" fill="#facc15" stroke="#ca8a04" stroke-width="1.35" />
                  </svg>
                </span>
                <span>打开</span>
              </button>
              <button type="button" class="win-ctx-item" @click="createSubFolderFromCtx">
                <span class="win-menu-ico is-folder is-sm" aria-hidden="true">
                  <svg viewBox="0 0 20 20" fill="none">
                    <path d="M2.5 5.6A1.6 1.6 0 0 1 4.1 4h3.5l1.65 1.65H15.9A1.6 1.6 0 0 1 17.5 7.25v7.15A1.6 1.6 0 0 1 15.9 16H4.1a1.6 1.6 0 0 1-1.6-1.6V5.6Z" fill="#fde047" stroke="#ca8a04" stroke-width="1.35" />
                    <path d="M10 8.5v4.5M7.75 10.75h4.5" stroke="#a16207" stroke-width="1.5" stroke-linecap="round" />
                  </svg>
                </span>
                <span>在此新建子文件夹</span>
              </button>
              <button v-if="!folderContextMenu.isProtected" type="button" class="win-ctx-item" @click="startFolderCtxRename">
                <span class="win-menu-ico is-prompt is-sm" aria-hidden="true">
                  <AppIcon name="edit" :size="13" />
                </span>
                <span>重命名文件夹</span>
              </button>
              <button v-if="!folderContextMenu.isProtected" type="button" class="win-ctx-item danger" @click="folderContextMenu.mode = 'delete'">
                <span class="win-menu-ico is-danger is-sm" aria-hidden="true">
                  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4">
                    <path d="M3 4.5h10M6 4.5V3.2c0-.4.3-.7.7-.7h2.6c.4 0 .7.3.7.7v1.3M4.5 4.5l.6 8.3c0 .4.4.7.8.7h4.2c.4 0 .8-.3.8-.7l.6-8.3" stroke-linecap="round" stroke-linejoin="round" />
                  </svg>
                </span>
                <span>删除文件夹</span>
              </button>
            </template>
            <template v-else-if="folderContextMenu.mode === 'rename'">
              <div class="win-ctx-form">
                <div class="win-ctx-form-title">重命名文件夹</div>
                <input
                  ref="folderMenuInputRef"
                  v-model="folderContextMenu.draft"
                  type="text"
                  class="win-inline-input"
                  maxlength="32"
                  @keydown="onImeEnter($event, submitFolderCtxAction)"
                  @keydown.esc.prevent="closeFolderMenu"
                  @keydown.stop
                />
                <p v-if="folderContextMenu.error" class="win-ctx-err">{{ folderContextMenu.error }}</p>
                <div class="win-confirm-actions">
                  <button type="button" class="win-confirm-btn primary" @click="submitFolderCtxAction">保存</button>
                  <button type="button" class="win-confirm-btn" @click="closeFolderMenu">取消</button>
                </div>
              </div>
            </template>
            <template v-else>
              <div class="win-ctx-form">
                <div class="win-ctx-form-title">删除「{{ folderContextMenu.folderName }}」？</div>
                <p class="win-confirm-sub">下属条目和子文件夹将自动移至上一级或默认分组。</p>
                <div class="win-confirm-actions">
                  <button type="button" class="win-confirm-btn danger" @click="submitFolderCtxAction">确认删除</button>
                  <button type="button" class="win-confirm-btn" @click="closeFolderMenu">取消</button>
                </div>
              </div>
            </template>
          </ContextMenuSurface>
        </div>
      </section>
    </div>
  <BookmarkBookDialog
    v-if="openedBookFolder"
    :folder="openedBookFolder"
    :busy="false"
    @close="openedBookId = null"
  />
  </BackpackFrame>
</template>

<style scoped src="./backpack-dialog.css"></style>
