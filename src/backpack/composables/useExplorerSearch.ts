import { computed, ref, type Ref } from "vue";
import { allBackpackTags, backpackState } from "../backpack.service";
import { allArticleTags, articleState } from "../article.service";
import type {
  ExplorerSection,
  ExplorerSortDir,
  ExplorerSortKey,
  ExplorerTopMenuId,
  ExplorerViewMode
} from "../types";

function readInitialViewMode(): ExplorerViewMode {
  try {
    const saved = localStorage.getItem("lw_backpack_explorer_view");
    if (saved === "details" || saved === "large" || saved === "medium") return saved;
  } catch {}
  return "details";
}

function readInitialPreviewPane(): boolean {
  try {
    return localStorage.getItem("lw_backpack_preview_pane") === "1";
  } catch {
    return false;
  }
}

/**
 * 管理资料库的排序、视图模式、预览窗格开关、标签筛选与顶部下拉菜单状态。
 */
export function useExplorerSearch(activeSection: Ref<ExplorerSection>) {
  const sortKey = ref<ExplorerSortKey>("date");
  const sortDir = ref<ExplorerSortDir>("desc");
  const sortOptions: Array<{ key: ExplorerSortKey; label: string }> = [
    { key: "name", label: "名称" },
    { key: "date", label: "修改日期" },
    { key: "type", label: "类型" },
    { key: "size", label: "大小" }
  ];

  const viewMode = ref<ExplorerViewMode>(readInitialViewMode());
  const previewPaneOpen = ref<boolean>(readInitialPreviewPane());
  const openTopMenu = ref<ExplorerTopMenuId>(null);

  function closeTopMenus(): void {
    openTopMenu.value = null;
  }

  function toggleTopMenu(id: Exclude<ExplorerTopMenuId, null>): void {
    openTopMenu.value = openTopMenu.value === id ? null : id;
  }

  function setViewMode(mode: ExplorerViewMode): void {
    viewMode.value = mode;
    closeTopMenus();
    try {
      localStorage.setItem("lw_backpack_explorer_view", mode);
    } catch {}
  }

  function togglePreviewPane(): void {
    previewPaneOpen.value = !previewPaneOpen.value;
    try {
      localStorage.setItem("lw_backpack_preview_pane", previewPaneOpen.value ? "1" : "0");
    } catch {}
  }

  function setSortKey(key: ExplorerSortKey): void {
    sortKey.value = key;
    closeTopMenus();
  }

  function setSortDir(dir: ExplorerSortDir): void {
    sortDir.value = dir;
    closeTopMenus();
  }

  function onClickColumnSort(key: ExplorerSortKey): void {
    if (sortKey.value === key) {
      sortDir.value = sortDir.value === "asc" ? "desc" : "asc";
    } else {
      sortKey.value = key;
      sortDir.value = key === "date" || key === "size" ? "desc" : "asc";
    }
  }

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

  function selectPromptTag(tag: string): void {
    backpackState.selectedTag = backpackState.selectedTag === tag ? null : tag;
  }

  function selectArticleTag(tag: string): void {
    articleState.selectedTag = articleState.selectedTag === tag ? null : tag;
  }

  function selectTagForCurrentView(tag: string): void {
    if (activeSection.value === "articles") {
      selectArticleTag(tag);
    } else {
      selectPromptTag(tag);
    }
    closeTopMenus();
  }

  function clearActiveTagFilter(): void {
    backpackState.selectedTag = null;
    articleState.selectedTag = null;
  }

  return {
    sortKey,
    sortDir,
    sortOptions,
    viewMode,
    previewPaneOpen,
    openTopMenu,
    activeTagFilter,
    availableTags,
    closeTopMenus,
    toggleTopMenu,
    setViewMode,
    togglePreviewPane,
    setSortKey,
    setSortDir,
    onClickColumnSort,
    selectPromptTag,
    selectArticleTag,
    selectTagForCurrentView,
    clearActiveTagFilter
  };
}
