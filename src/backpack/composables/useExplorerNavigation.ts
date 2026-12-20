import { computed, reactive, ref } from "vue";
import { backpackState } from "../backpack.service";
import { articleState } from "../article.service";
import { buildCategoryTrail } from "../backpack-helpers";
import { loadStickerNavSummary } from "../../stickers/sticker-summary";
import { pluginMarketController } from "../../modules/market-store";
import type {
  ExplorerLocation,
  ExplorerSection,
  ExplorerTab,
  StickerNavFolder
} from "../types";

export interface ExplorerBreadcrumb {
  label: string;
  action: () => void;
  dropTarget?: {
    kind: "prompt" | "article";
    folderId: string;
  };
}

export function createExplorerTab(initial: Partial<ExplorerLocation> = {}, seedId?: string): ExplorerTab {
  const loc: ExplorerLocation = {
    section: initial.section ?? "prompts",
    promptFolderId: initial.promptFolderId ?? null,
    articleFolderId: initial.articleFolderId ?? null,
    stickerPath: initial.stickerPath ?? ""
  };
  return {
    id: seedId || `tab-${Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36)}`,
    section: loc.section,
    promptFolderId: loc.promptFolderId,
    articleFolderId: loc.articleFolderId,
    stickerPath: loc.stickerPath,
    search: "",
    history: [loc],
    historyIndex: 0
  };
}

export function sameExplorerLocation(a: ExplorerLocation, b: ExplorerLocation): boolean {
  return (
    a.section === b.section &&
    a.promptFolderId === b.promptFolderId &&
    a.articleFolderId === b.articleFolderId &&
    a.stickerPath === b.stickerPath
  );
}

/**
 * 管理资料库多标签页、历史栈前进/后退/上一级、面包屑及图片库目录联动状态。
 */
export function useExplorerNavigation(onBeforeLocationChange?: () => void) {
  let tabSeed = 1;
  const explorerTabs = ref<ExplorerTab[]>([
    createExplorerTab({ section: "prompts" }, `tab-${tabSeed++}`)
  ]);
  const activeTabId = ref(explorerTabs.value[0].id);

  const currentTab = computed<ExplorerTab>(
    () => explorerTabs.value.find((t) => t.id === activeTabId.value) || explorerTabs.value[0]
  );

  const activeSection = computed<ExplorerSection>({
    get: () => currentTab.value.section,
    set: (v) => {
      currentTab.value.section = v;
    }
  });
  const activePromptFolderId = computed<string | null>({
    get: () => currentTab.value.promptFolderId,
    set: (v) => {
      currentTab.value.promptFolderId = v;
    }
  });
  const activeArticleFolderId = computed<string | null>({
    get: () => currentTab.value.articleFolderId,
    set: (v) => {
      currentTab.value.articleFolderId = v;
    }
  });
  const explorerSearch = computed<string>({
    get: () => currentTab.value.search,
    set: (v) => {
      currentTab.value.search = v;
    }
  });

  const expandedNav = reactive({
    libraryTree: true,
    prompts: false,
    articles: false,
    stickers: false
  });

  const stickersVisited = ref(false);
  const stickerNavFolders = ref<StickerNavFolder[]>([]);
  const stickerCurrentPath = ref("");
  const stickerTargetPath = ref<string | null>(null);
  const stickerTotalCount = ref<number | null>(null);
  const stickerRefreshSignal = ref(0);
  const stickerCmdTargetRef = ref<HTMLElement | null>(null);
  let stickerSummarySeq = 0;

  async function refreshStickerSummary(): Promise<void> {
    const seq = ++stickerSummarySeq;
    const summary = await loadStickerNavSummary(() => pluginMarketController.isInstalled("backpack"));
    if (seq !== stickerSummarySeq) return;
    if (stickersVisited.value && activeSection.value === "stickers") return;
    stickerTotalCount.value = summary.total;
    stickerNavFolders.value = summary.folders;
  }

  function onStickerFoldersChange(folders: StickerNavFolder[]): void {
    stickerSummarySeq += 1;
    stickerNavFolders.value = folders;
  }

  function onStickerPathChange(path: string): void {
    stickerCurrentPath.value = path;
    stickerTargetPath.value = null;
    if (activeSection.value === "stickers" && currentTab.value.stickerPath !== path) {
      pushLocation(
        {
          section: "stickers",
          promptFolderId: currentTab.value.promptFolderId,
          articleFolderId: currentTab.value.articleFolderId,
          stickerPath: path
        },
        false
      );
    }
  }

  function onStickerTotalChange(count: number): void {
    stickerSummarySeq += 1;
    stickerTotalCount.value = count;
  }

  function getLocationLabel(
    loc: Pick<ExplorerLocation, "section" | "promptFolderId" | "articleFolderId" | "stickerPath">
  ): string {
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
    return "书籍";
  }

  const currentLocationLabel = computed(() => getLocationLabel(currentTab.value));

  function applyLocationToCurrentTab(loc: ExplorerLocation): void {
    const tab = currentTab.value;
    tab.section = loc.section;
    tab.promptFolderId = loc.promptFolderId;
    tab.articleFolderId = loc.articleFolderId;
    tab.stickerPath = loc.stickerPath;
    if (loc.section === "stickers") {
      stickersVisited.value = true;
      stickerTargetPath.value = loc.stickerPath;
      stickerCurrentPath.value = loc.stickerPath;
    } else if (loc.section === "prompts") {
      expandedNav.prompts = true;
    } else if (loc.section === "articles") {
      expandedNav.articles = true;
    }
  }

  function pushLocation(nextLoc: ExplorerLocation, clearSearch = true): void {
    onBeforeLocationChange?.();
    const tab = currentTab.value;
    if (clearSearch) tab.search = "";
    const current = tab.history[tab.historyIndex];
    if (current && sameExplorerLocation(current, nextLoc)) {
      applyLocationToCurrentTab(nextLoc);
      return;
    }
    tab.history = tab.history.slice(0, tab.historyIndex + 1);
    tab.history.push({ ...nextLoc });
    tab.historyIndex = tab.history.length - 1;
    applyLocationToCurrentTab(nextLoc);
  }

  const canGoBack = computed(() => currentTab.value.historyIndex > 0);
  const canGoForward = computed(
    () => currentTab.value.historyIndex < currentTab.value.history.length - 1
  );

  function navigateBack(): void {
    const tab = currentTab.value;
    if (tab.historyIndex <= 0) return;
    onBeforeLocationChange?.();
    tab.historyIndex -= 1;
    applyLocationToCurrentTab(tab.history[tab.historyIndex]);
  }

  function navigateForward(): void {
    const tab = currentTab.value;
    if (tab.historyIndex >= tab.history.length - 1) return;
    onBeforeLocationChange?.();
    tab.historyIndex += 1;
    applyLocationToCurrentTab(tab.history[tab.historyIndex]);
  }

  function addExplorerTab(initial?: Partial<ExplorerLocation>): void {
    onBeforeLocationChange?.();
    const tab = createExplorerTab(initial ?? { section: "root" }, `tab-${tabSeed++}`);
    explorerTabs.value.push(tab);
    activeTabId.value = tab.id;
    applyLocationToCurrentTab(tab.history[0]);
  }

  function selectExplorerTab(id: string): void {
    if (activeTabId.value === id) return;
    const found = explorerTabs.value.find((t) => t.id === id);
    if (!found) return;
    onBeforeLocationChange?.();
    activeTabId.value = id;
    if (found.section === "stickers") {
      stickersVisited.value = true;
      stickerTargetPath.value = found.stickerPath;
      stickerCurrentPath.value = found.stickerPath;
    }
  }

  function closeExplorerTab(id: string): void {
    if (explorerTabs.value.length <= 1) {
      navigateToRoot();
      return;
    }
    const idx = explorerTabs.value.findIndex((t) => t.id === id);
    if (idx < 0) return;
    explorerTabs.value.splice(idx, 1);
    if (activeTabId.value === id) {
      const next = explorerTabs.value[Math.min(idx, explorerTabs.value.length - 1)];
      activeTabId.value = next.id;
      applyLocationToCurrentTab(next.history[next.historyIndex]);
    }
  }

  function navigateToRoot(): void {
    pushLocation({
      section: "root",
      promptFolderId: null,
      articleFolderId: null,
      stickerPath: ""
    });
  }

  function navigateToPrompts(folderId: string | null): void {
    pushLocation({
      section: "prompts",
      promptFolderId: folderId,
      articleFolderId: currentTab.value.articleFolderId,
      stickerPath: currentTab.value.stickerPath
    });
  }

  function navigateToArticles(folderId: string | null): void {
    pushLocation({
      section: "articles",
      promptFolderId: currentTab.value.promptFolderId,
      articleFolderId: folderId,
      stickerPath: currentTab.value.stickerPath
    });
  }

  function navigateToStickers(path = ""): void {
    stickersVisited.value = true;
    pushLocation({
      section: "stickers",
      promptFolderId: currentTab.value.promptFolderId,
      articleFolderId: currentTab.value.articleFolderId,
      stickerPath: path
    });
  }

  function navigateToBooks(): void {
    pushLocation({
      section: "books",
      promptFolderId: currentTab.value.promptFolderId,
      articleFolderId: currentTab.value.articleFolderId,
      stickerPath: currentTab.value.stickerPath
    });
  }

  const canGoUp = computed(() => activeSection.value !== "root");
  const lastExitedFolderKey = ref<string | null>(null);

  function navigateUp(): void {
    if (activeSection.value === "prompts") {
      if (activePromptFolderId.value) {
        lastExitedFolderKey.value = `pdir:${activePromptFolderId.value}`;
        const cat = backpackState.categories.find((c) => c.id === activePromptFolderId.value);
        navigateToPrompts(cat?.parentId || null);
      } else {
        lastExitedFolderKey.value = "sec:prompts";
        navigateToRoot();
      }
    } else if (activeSection.value === "articles") {
      if (activeArticleFolderId.value) {
        lastExitedFolderKey.value = `adir:${activeArticleFolderId.value}`;
        const cat = articleState.categories.find((c) => c.id === activeArticleFolderId.value);
        navigateToArticles(cat?.parentId || null);
      } else {
        lastExitedFolderKey.value = "sec:articles";
        navigateToRoot();
      }
    } else if (activeSection.value === "stickers") {
      if (stickerCurrentPath.value) {
        const parts = stickerCurrentPath.value.split("/").filter(Boolean);
        parts.pop();
        navigateToStickers(parts.join("/"));
      } else {
        lastExitedFolderKey.value = "sec:stickers";
        navigateToRoot();
      }
    } else if (activeSection.value === "books") {
      lastExitedFolderKey.value = "sec:books";
      navigateToRoot();
    }
  }

  const explorerBreadcrumbs = computed<ExplorerBreadcrumb[]>(() => {
    const crumbs: ExplorerBreadcrumb[] = [{ label: "个人文件夹", action: navigateToRoot }];
    if (activeSection.value === "prompts") {
      crumbs.push({ label: "提示词", action: () => navigateToPrompts(null), dropTarget: { kind: "prompt", folderId: "" } });
      for (const seg of buildCategoryTrail(backpackState.categories, activePromptFolderId.value)) {
        crumbs.push({ label: seg.name, action: () => navigateToPrompts(seg.id), dropTarget: { kind: "prompt", folderId: seg.id } });
      }
    } else if (activeSection.value === "articles") {
      crumbs.push({ label: "文章", action: () => navigateToArticles(null), dropTarget: { kind: "article", folderId: "" } });
      for (const seg of buildCategoryTrail(articleState.categories, activeArticleFolderId.value)) {
        crumbs.push({ label: seg.name, action: () => navigateToArticles(seg.id), dropTarget: { kind: "article", folderId: seg.id } });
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

  return {
    explorerTabs,
    activeTabId,
    currentTab,
    activeSection,
    activePromptFolderId,
    activeArticleFolderId,
    explorerSearch,
    expandedNav,
    stickersVisited,
    stickerNavFolders,
    stickerCurrentPath,
    stickerTargetPath,
    stickerTotalCount,
    stickerRefreshSignal,
    stickerCmdTargetRef,
    currentLocationLabel,
    canGoBack,
    canGoForward,
    canGoUp,
    lastExitedFolderKey,
    explorerBreadcrumbs,
    getLocationLabel,
    refreshStickerSummary,
    onStickerFoldersChange,
    onStickerPathChange,
    onStickerTotalChange,
    pushLocation,
    navigateBack,
    navigateForward,
    navigateUp,
    addExplorerTab,
    selectExplorerTab,
    closeExplorerTab,
    navigateToRoot,
    navigateToPrompts,
    navigateToArticles,
    navigateToStickers,
    navigateToBooks
  };
}
