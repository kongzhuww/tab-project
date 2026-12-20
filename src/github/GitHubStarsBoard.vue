<script setup lang="ts">
import { repositoryGridOptions } from "../sdk/ui/repository-grid";
import { ref, computed, onUnmounted, reactive, watch, nextTick } from "vue";
import { useActiveListeners } from "./useActiveListeners";
import { gitHubService, type GitHubRawRepo } from "../services/github.service";
import { starBoardController as controller, starBoardState, UNGROUPED_FOLDER_KEY } from "./stars-board-store";
import { starBoardData, getStarBoardRepoFolders } from "./stars-board-data";
import { githubRepoDetailController } from "./repo-detail-store";
import { githubTaskModalController } from "./github-task-modal-store";
import { REPOSITORY_DRAG_TYPE, readRepositoryDrag } from "./repository-drag";
import { BoardInteractionMachine } from "./stars-board-machine";
import { githubBatchBarController, githubBatchBarState } from "./batch-bar";
import GitHubStarsRepoCard from "./GitHubStarsRepoCard.vue";
import GitHubStarsContextMenus from "./GitHubStarsContextMenus.vue";
import PaginationBar from "../sdk/ui/PaginationBar.vue";
import { AppIcon, BatchActionBar, EmptyState, useViewportGridPageSize } from "../sdk/ui";
import { notifications } from "../sdk/notifications";
import { BOOK_CREATE_NODE_ID, addExternalLinkToBook, createBookFromExternalLink } from "../bookmarks/bookmark-books";
import { parseFolderHierarchy } from "./github-stars-helpers";

const props = withDefaults(defineProps<{
  active?: boolean;
}>(), {
  active: true,
});

const ungroupedGridRef = ref<HTMLElement | null>(null);
const groupedGridRef = ref<HTMLElement | null>(null);

const GRID_LAYOUT_OPTIONS = { ...repositoryGridOptions };
const gridStyle = {
  "--gh-star-card-height": `${GRID_LAYOUT_OPTIONS.cardHeight}px`,
  "--gh-star-card-min-width": `${GRID_LAYOUT_OPTIONS.minCardWidth}px`,
  "--gh-star-gap-x": `${GRID_LAYOUT_OPTIONS.gapX}px`,
  "--gh-star-gap-y": `${GRID_LAYOUT_OPTIONS.gapY}px`,
};

const ungroupedLayout = useViewportGridPageSize(ungroupedGridRef, GRID_LAYOUT_OPTIONS);
const groupedLayout = useViewportGridPageSize(groupedGridRef, GRID_LAYOUT_OPTIONS);

const ungroupedGridPage = ref(1);
const groupedGridPage = ref(1);
const pageFetching = ref(false);

const isLoading = computed(() => starBoardData.loading);
const defaultFolderName = computed(() => starBoardData.defaultFolderName || "默认");
const isUngroupedView = computed(() => starBoardState.selectedFolder === UNGROUPED_FOLDER_KEY);
const batchMode = computed(() => githubBatchBarState.active);
const selectedCount = computed(() => githubBatchBarState.selectedCount);
const selectedRepoSet = computed(() => starBoardData.selectedRepos);

// 「未分组」免滚轮按屏分页数据（B站同款服务端计数 + 预取缓冲池翻页）
const groupedLoadedCount = computed(() => {
  let count = 0;
  for (const repo of starBoardData.repos) {
    if (getStarBoardRepoFolders(repo.full_name).length > 0) count++;
  }
  return count;
});
const ungroupedTotalCount = computed(() => {
  const localCount = controller.filteredUncatRepos.length;
  if (starBoardData.searchQuery.trim() || starBoardData.allStarsLoaded || !starBoardData.total) {
    return localCount;
  }
  return Math.max(localCount, Math.max(0, starBoardData.total - groupedLoadedCount.value));
});
const ungroupedTotalPages = computed(() =>
  Math.max(1, Math.ceil(ungroupedTotalCount.value / ungroupedLayout.pageSize.value))
);
const currentUngroupedPage = computed(() =>
  Math.min(ungroupedGridPage.value, ungroupedTotalPages.value)
);
const pagedUngroupedGridRepos = computed(() => {
  const size = ungroupedLayout.pageSize.value;
  const start = (currentUngroupedPage.value - 1) * size;
  return controller.filteredUncatRepos.slice(start, start + size);
});

function goToUngroupedPage(page: number): void {
  const target = Math.max(1, Math.min(page, ungroupedTotalPages.value));
  ungroupedGridPage.value = target;
  if (starBoardData.allStarsLoaded || starBoardData.searchQuery.trim()) return;
  const size = ungroupedLayout.pageSize.value;
  if (controller.filteredUncatRepos.length >= target * size) {
    void gitHubService.ensurePrefetchedNextPage(size);
    return;
  }
  pageFetching.value = true;
  void gitHubService.prepareBoardUncatPage(target, size).finally(() => {
    pageFetching.value = false;
  });
}

// The network's first page may be partly classified. Fill this board page once, even before anyone presses Next.
let lastAutomaticRefill = "";
watch(
  [
    () => props.active, isUngroupedView, ungroupedGridRef, ungroupedLayout.pageSize,
    currentUngroupedPage, pageFetching, () => starBoardData.ownerKey,
    () => starBoardData.loading, () => starBoardData.searchQuery,
  ],
  () => {
    if (!props.active || !isUngroupedView.value || starBoardData.searchQuery.trim()) {
      lastAutomaticRefill = "";
      return;
    }
    if (!ungroupedGridRef.value || starBoardData.loading || pageFetching.value || starBoardData.allStarsLoaded || !starBoardData.ownerKey) return;
    const size = ungroupedLayout.pageSize.value, page = currentUngroupedPage.value;
    const need = Math.min(ungroupedTotalCount.value, page * size);
    if (controller.filteredUncatRepos.length >= need) return;
    const key = JSON.stringify([starBoardData.ownerKey, page, size]);
    if (key === lastAutomaticRefill) return;
    lastAutomaticRefill = key;
    pageFetching.value = true;
    void gitHubService.prepareBoardUncatPage(page, size, 1).catch(() => {}).finally(() => {
      pageFetching.value = false;
    });
  },
  { flush: "post" }
);

// 分组板块当前选中文件夹与子分组信息
const selectedFolderName = computed(() => {
  const sel = starBoardState.selectedFolder;
  return sel && sel !== UNGROUPED_FOLDER_KEY ? sel : null;
});
const selectedListObj = computed(() => {
  const sel = selectedFolderName.value;
  if (!sel) return null;
  return controller.lists.find(l => l.name === sel) || null;
});

const selectedParentName = computed(() => {
  const sel = selectedFolderName.value;
  if (!sel) return null;
  return controller.getParentFolderName(sel);
});

const activeSubFolders = computed(() => {
  const sel = selectedFolderName.value;
  if (!sel) return [];
  const rootParent = selectedParentName.value || sel;
  return controller.getChildLists(rootParent);
});

const activeSubFolderRoot = computed(() => {
  const sel = selectedFolderName.value;
  if (!sel) return null;
  return selectedParentName.value || sel;
});

function getSubFolderLabel(name: string): string {
  return parseFolderHierarchy(name)?.childName || name;
}

const groupedRepos = computed<GitHubRawRepo[]>(() => {
  const sel = selectedFolderName.value;
  if (!sel) {
    return controller.getReposForAllGrouped();
  }
  // 严格目录边界：常规浏览仅展示当前文件夹直接归属的仓库；仅搜索时跨子文件夹递归匹配
  if (starBoardData.searchQuery.trim()) {
    return controller.getReposForListTree(sel, true);
  }
  return controller.getReposForList(sel);
});

const groupedTotalCount = computed(() => groupedRepos.value.length);
const groupedTotalPages = computed(() =>
  Math.max(1, Math.ceil(groupedTotalCount.value / groupedLayout.pageSize.value))
);
const currentGroupedPage = computed(() =>
  Math.min(groupedGridPage.value, groupedTotalPages.value)
);
const pagedGroupedGridRepos = computed(() => {
  const size = groupedLayout.pageSize.value;
  const start = (currentGroupedPage.value - 1) * size;
  return groupedRepos.value.slice(start, start + size);
});

function goToGroupedPage(page: number): void {
  groupedGridPage.value = Math.max(1, Math.min(page, groupedTotalPages.value));
}

watch(
  () => props.active,
  (visible) => {
    if (!visible) return;
    void nextTick(() => {
      ungroupedLayout.measure();
      groupedLayout.measure();
    });
  }
);

function resolveCardListName(repo: GitHubRawRepo): string | null {
  const sel = selectedFolderName.value;
  if (!sel) {
    return controller.getDisplayFolderForRepo(repo.full_name);
  }
  if (!starBoardData.searchQuery.trim()) {
    return sel;
  }
  const branchNames = controller.collectFolderBranchNames(sel);
  return controller.getDisplayFolderForRepo(repo.full_name, branchNames) || sel;
}

watch(() => starBoardState.selectedFolder, (sel) => {
  groupedGridPage.value = 1;
  if (sel === UNGROUPED_FOLDER_KEY) {
    ungroupedGridPage.value = 1;
  }
  if (groupedGridRef.value) {
    groupedGridRef.value.scrollTop = 0;
  }
});

watch(batchMode, (active) => {
  if (!active) {
    controller.cancelTargetPickMode(true);
  }
});

watch([() => starBoardData.searchQuery, () => starBoardState.sortMode], () => {
  ungroupedGridPage.value = 1;
  groupedGridPage.value = 1;
});

// 交互状态机（拖拽 + 右键菜单）
const boardMachine = new BoardInteractionMachine();

const activeDragRepo = ref<GitHubRawRepo | null>(boardMachine.activeDragRepo);
const activeDragFromList = ref<string | null>(boardMachine.activeDragFromList);
const isGridDropActive = ref(false);

const listMenuState = reactive<{
  visible: boolean;
  x: number;
  y: number;
  list: any | null;
}>({
  visible: false,
  x: 0,
  y: 0,
  list: null
});

const contextMenuState = reactive<{
  visible: boolean;
  x: number;
  y: number;
  repo: GitHubRawRepo | null;
  fromList: string | null;
}>({
  visible: false,
  x: 0,
  y: 0,
  repo: null,
  fromList: null
});

const unsubBoardMachine = boardMachine.subscribe(s => {
  activeDragRepo.value = s.activeDragRepo;
  activeDragFromList.value = s.activeDragFromList;

  listMenuState.visible = s.mode === "column_menu" && s.columnMenu !== null;
  listMenuState.x = s.columnMenu?.x ?? 0;
  listMenuState.y = s.columnMenu?.y ?? 0;
  listMenuState.list = s.columnMenu?.list ?? null;

  contextMenuState.visible = s.mode === "repo_context_menu" && s.repoMenu !== null;
  contextMenuState.x = s.repoMenu?.x ?? 0;
  contextMenuState.y = s.repoMenu?.y ?? 0;
  contextMenuState.repo = s.repoMenu?.repo ?? null;
  contextMenuState.fromList = s.repoMenu?.fromList ?? null;
});

function closeListMenu(): void {
  boardMachine.send({ type: "CLOSE_COLUMN_MENU" });
}

function handleOpenListMenu(e: MouseEvent, list: any): void {
  e.preventDefault();
  e.stopPropagation();
  const menuWidth = 160;
  const menuHeight = 175;
  const x = Math.min(e.clientX, window.innerWidth - menuWidth - 10);
  const y = Math.min(e.clientY, window.innerHeight - menuHeight - 10);
  boardMachine.send({ type: "OPEN_COLUMN_MENU", payload: { x, y, list } });
}

async function handleCreateSubList(): Promise<void> {
  const l = listMenuState.list;
  closeListMenu();
  if (!l) return;
  await gitHubService.promptCreateFolder(l.name);
}

async function handleRenameList(): Promise<void> {
  const l = listMenuState.list;
  closeListMenu();
  if (!l) return;
  await gitHubService.renameFolder(l.id, l.name);
}

async function handlePinList(): Promise<void> {
  const l = listMenuState.list;
  closeListMenu();
  if (!l) return;
  await gitHubService.pinFolder(l.id);
}

async function handleDeleteList(): Promise<void> {
  const l = listMenuState.list;
  closeListMenu();
  if (!l) return;
  if (starBoardState.selectedFolder === l.name) {
    controller.selectFolder(null);
  }
  await gitHubService.deleteFolder(l.name);
}

function closeContextMenu(): void {
  boardMachine.send({ type: "CLOSE_REPO_MENU" });
}

function handleOpenContextMenu(e: MouseEvent, repo: GitHubRawRepo, fromList: string | null): void {
  e.preventDefault();
  e.stopPropagation();

  const menuWidth = 180;
  const menuHeight = 110;
  const x = Math.min(e.clientX, window.innerWidth - menuWidth - 10);
  const y = Math.min(e.clientY, window.innerHeight - menuHeight - 10);
  const existingFolders = getStarBoardRepoFolders(repo.full_name);
  const resolvedFromList = fromList || (existingFolders.length === 1 ? existingFolders[0] : null);

  boardMachine.send({
    type: "OPEN_REPO_MENU",
    payload: {
      x,
      y,
      repo,
      fromList: resolvedFromList,
      activeSubMenu: "folder",
      isFlyoutLeft: x > window.innerWidth - 380
    }
  });
}

const justMovedRepo = ref<string | null>(null);
let justMovedTimer: number | null = null;

async function locateRepo(fullName: string): Promise<boolean> {
  await nextTick();
  const source = isUngroupedView.value ? controller.filteredUncatRepos : groupedRepos.value;
  const i = source.findIndex(repo => repo.full_name.toLowerCase() === fullName);
  if (i < 0) return false;
  const page = isUngroupedView.value ? ungroupedGridPage : groupedGridPage;
  const layout = isUngroupedView.value ? ungroupedLayout : groupedLayout;
  page.value = Math.floor(i / Math.max(1, layout.pageSize.value)) + 1;
  await focusMovedCard("", source[i].full_name);
  return true;
}
defineExpose({ locateRepo });

async function focusMovedCard(_targetList: string, fullName: string): Promise<void> {
  if (justMovedTimer !== null) {
    clearTimeout(justMovedTimer);
    justMovedTimer = null;
  }
  justMovedRepo.value = fullName;
  justMovedTimer = window.setTimeout(() => {
    if (justMovedRepo.value === fullName) {
      justMovedRepo.value = null;
    }
    justMovedTimer = null;
  }, 2400);

  await nextTick();
  const root = isUngroupedView.value ? ungroupedGridRef.value : groupedGridRef.value;
  if (!root || typeof CSS === "undefined") return;
  const escapedRepo = CSS.escape(fullName);
  const cardEl = root.querySelector<HTMLElement>(`[data-repo-full-name="${escapedRepo}"]`);
  cardEl?.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
}

async function handleMoveToDefault(): Promise<void> {
  const repo = contextMenuState.repo;
  closeContextMenu();
  if (!repo) return;
  await controller.moveRepoToList(repo.full_name, gitHubService.UNCAT);
  void focusMovedCard(gitHubService.UNCAT, repo.full_name);
}

async function handleMoveToList(targetList: string): Promise<void> {
  const repo = contextMenuState.repo;
  const fromList = contextMenuState.fromList;
  closeContextMenu();
  if (!repo) return;
  await controller.moveRepoToList(repo.full_name, targetList, fromList);
  void focusMovedCard(targetList, repo.full_name);
}

async function handleAddToBook(selectionId: string): Promise<void> {
  const repo = contextMenuState.repo;
  closeContextMenu();
  if (!repo) return;
  try {
    const repoUrl = repo.html_url || `https://github.com/${repo.full_name}`;
    if (selectionId === BOOK_CREATE_NODE_ID) {
      const { bookTitle } = await createBookFromExternalLink({
        title: repo.full_name,
        url: repoUrl,
      });
      notifications.show({
        appName: "书籍",
        title: "已创建书籍",
        message: `${repo.full_name} → ${bookTitle}`,
      });
      return;
    }
    const { bookTitle } = await addExternalLinkToBook(selectionId, {
      title: repo.full_name,
      url: repoUrl,
    });
    notifications.show({
      appName: "书籍",
      title: "已添加到书籍",
      message: `${repo.full_name} → ${bookTitle}`,
    });
  } catch (err) {
    notifications.show({
      appName: "书籍",
      title: "书籍操作失败",
      message: err instanceof Error ? err.message : "请重试",
    });
  }
}

function handleCreateTask(): void {
  const repo = contextMenuState.repo;
  closeContextMenu();
  if (!repo) return;
  githubTaskModalController.open({
    fullName: repo.full_name,
    description: repo.description || "",
    stars: repo.stargazers_count,
    language: repo.language || undefined,
    updated: repo.updated_at
  });
}

function handleUnstarRepo(): void {
  const repo = contextMenuState.repo;
  closeContextMenu();
  if (!repo) return;
  void gitHubService.unstarRepositoryOptimistic(repo);
}

function toggleCardSelect(fullName: string): void {
  gitHubService.toggleSelectRepo(fullName);
}

function toggleBatchSelectPage(): void {
  const visible = isUngroupedView.value ? pagedUngroupedGridRepos.value : pagedGroupedGridRepos.value;
  if (!visible.length) return;
  const allSelected = visible.every((r) => selectedRepoSet.value.has(r.full_name));
  for (const r of visible) {
    gitHubService.setRepoSelection(r.full_name, !allSelected);
  }
}

function handleToggleBatchTargetPick(): void {
  if (!selectedCount.value) return;
  if (starBoardState.isTargetPickMode) {
    controller.cancelTargetPickMode();
  } else {
    controller.startTargetPickMode();
  }
}

async function handleBatchClearGroups(): Promise<void> {
  if (!selectedCount.value) return;
  controller.cancelTargetPickMode(true);
  await gitHubService.batchMoveToFolder("");
  gitHubService.toggleBatchMode(false);
}

function handleBatchUnstar(): void {
  controller.cancelTargetPickMode(true);
  if (!selectedCount.value) return;
  githubBatchBarController.unstar();
}

function exitBatchMode(): void {
  controller.cancelTargetPickMode(true);
  gitHubService.toggleBatchMode(false);
}

function onDragStart(event: DragEvent, repo: GitHubRawRepo, fromList: string | null): void {
  boardMachine.send({ type: "START_DRAG_REPO", repo, fromList });
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(REPOSITORY_DRAG_TYPE, repo.full_name);
    event.dataTransfer.setData("text/plain", `${repo.full_name}:${fromList || "uncategorized"}`);
  }
}

function onDragEnd(): void {
  boardMachine.send({ type: "END_DRAG_REPO" });
  isGridDropActive.value = false;
}

function isRepoDragEvent(event: DragEvent): boolean {
  return Boolean(activeDragRepo.value) || Array.from(event.dataTransfer?.types || []).includes(REPOSITORY_DRAG_TYPE);
}

function onGroupedGridDragOver(event: DragEvent): void {
  const targetFolder = selectedFolderName.value;
  if (!props.active || !targetFolder || !isRepoDragEvent(event)) return;
  if (activeDragFromList.value === targetFolder) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  isGridDropActive.value = true;
}

function onGroupedGridDragLeave(event: DragEvent): void {
  const current = event.currentTarget as HTMLElement | null;
  if (current && event.relatedTarget instanceof Node && current.contains(event.relatedTarget)) return;
  isGridDropActive.value = false;
}

async function onGroupedGridDrop(event: DragEvent): Promise<void> {
  isGridDropActive.value = false;
  const targetFolder = selectedFolderName.value;
  if (!props.active || !targetFolder) return;
  const fullName = activeDragRepo.value?.full_name || readRepositoryDrag(event.dataTransfer);
  const fromList = activeDragFromList.value;
  onDragEnd();
  if (!fullName) return;
  event.preventDefault();
  await controller.moveRepoToList(fullName, targetFolder, fromList);
  void focusMovedCard(targetFolder, fullName);
}

function openRepoDetail(repo: GitHubRawRepo): void {
  githubRepoDetailController.open(repo.full_name, undefined, repo);
}

function onGlobalKeyDown(event: KeyboardEvent): void {
  if (event.key === "Escape") {
    boardMachine.send({ type: "RESET_IDLE" });
    controller.cancelTargetPickMode();
  }
}

function onGlobalDragFinish(): void {
  isGridDropActive.value = false;
}

const windowTarget = typeof window !== "undefined" ? window : null;

useActiveListeners(
  () => props.active,
  [
    { target: windowTarget, type: "keydown", listener: onGlobalKeyDown as EventListener },
    { target: windowTarget, type: "dragend", listener: onGlobalDragFinish },
    { target: windowTarget, type: "drop", listener: onGlobalDragFinish },
  ],
  () => {
    if (boardMachine.isDraggingRepo || isGridDropActive.value) {
      onDragEnd();
    }
    if (boardMachine.isDraggingColumn) {
      boardMachine.send({ type: "END_DRAG_COLUMN" });
    }
  }
);

onUnmounted(() => {
  unsubBoardMachine();
  boardMachine.send({ type: "RESET_IDLE" });
  if (justMovedTimer !== null) {
    clearTimeout(justMovedTimer);
    justMovedTimer = null;
  }
});
</script>

<template>
  <div class="stars-board-workspace" :style="gridStyle">
    <!-- 0. 「未分组」专属视图：纯卡片网格 + 分页栏 -->
    <section v-if="isUngroupedView" class="ungrouped-grid-view">
      <header v-if="batchMode" class="ungrouped-grid-head">
        <BatchActionBar
          v-if="batchMode"
          :selected-count="selectedCount"
          :all-selected="pagedUngroupedGridRepos.length > 0 && pagedUngroupedGridRepos.every((r) => selectedRepoSet.has(r.full_name))"
          select-all-label="全选当前页"
          show-exit
          @toggle-select-all="toggleBatchSelectPage"
          @exit="exitBatchMode"
        >
          <button
            type="button"
            :class="{ 'picking-target': starBoardState.isTargetPickMode }"
            :disabled="!selectedCount && !starBoardState.isTargetPickMode"
            @click="handleToggleBatchTargetPick"
          >
            <AppIcon :name="starBoardState.isTargetPickMode ? 'close' : 'folder'" :size="12" />
            <span>{{ starBoardState.isTargetPickMode ? "取消移动" : "移动到" }}</span>
          </button>
          <button type="button" class="danger" :disabled="!selectedCount" @click="handleBatchUnstar">取消 Star</button>
        </BatchActionBar>
      </header>

      <div ref="ungroupedGridRef" class="ungrouped-grid-scroll">
        <div
          v-if="(isLoading && !ungroupedTotalCount) || (pageFetching && !pagedUngroupedGridRepos.length)"
          class="ungrouped-cards-grid"
          :style="{ gridTemplateColumns: `repeat(${ungroupedLayout.columns.value}, minmax(0, 1fr))` }"
        >
          <div v-for="i in ungroupedLayout.pageSize.value" :key="'skel-ungrouped-' + i" class="repo gh-card skel-card">
            <div class="skel-line skel-title"></div>
            <div class="skel-line skel-desc"></div>
            <div class="skel-line skel-meta"></div>
          </div>
        </div>

        <div
          v-else-if="pagedUngroupedGridRepos.length"
          class="ungrouped-cards-grid"
          :style="{ gridTemplateColumns: `repeat(${ungroupedLayout.columns.value}, minmax(0, 1fr))` }"
        >
          <GitHubStarsRepoCard
            v-for="repo in pagedUngroupedGridRepos"
            :key="repo.full_name"
            :repo="repo"
            :list-name="null"
            :batch-mode="batchMode"
            :selected="selectedRepoSet.has(repo.full_name)"
            :is-dragging="activeDragRepo?.full_name === repo.full_name"
            :is-just-moved="justMovedRepo === repo.full_name"
            @open-detail="openRepoDetail"
            @drag-start="onDragStart"
            @drag-end="onDragEnd"
            @context-menu="handleOpenContextMenu"
            @toggle-select="toggleCardSelect"
          />
        </div>

        <EmptyState
          v-else
          compact
          icon-name="star"
          :title="starBoardData.searchQuery ? '没有匹配的仓库' : `「${defaultFolderName}」暂无待整理仓库`"
          :description="starBoardData.searchQuery ? '请尝试更换关键词' : '所有 Star 均已归入自建收藏夹'"
        />
      </div>

      <footer v-if="ungroupedTotalPages > 1" class="ungrouped-grid-foot">
        <PaginationBar
          aria-label="未分组 Star 仓库分页"
          :current-page="currentUngroupedPage"
          :total-pages="ungroupedTotalPages"
          :loading="pageFetching || (isLoading && !ungroupedTotalCount)"
          show-jumper
          :jumper-prefix="`共 ${ungroupedTotalPages} 页 / ${ungroupedTotalCount} 个，跳至`"
          jumper-aria-label="跳转页码"
          @page="goToUngroupedPage"
        />
      </footer>
    </section>

    <!-- 1. 分组板块视图：左侧文件夹树联动 + 宽敞 4 列卡片网格 + 分页 -->
    <section
      v-else
      class="ungrouped-grid-view grouped-grid-view"
      :class="{ 'is-drop-active': isGridDropActive }"
      @dragover="onGroupedGridDragOver"
      @dragleave="onGroupedGridDragLeave"
      @drop="onGroupedGridDrop"
    >
      <header class="ungrouped-grid-head grouped-grid-head">
        <div class="shelf-left">
          <i class="fo-folder-icon" aria-hidden="true"></i>
          <template v-if="selectedParentName">
            <button
              type="button"
              class="gh-grid-crumb-btn"
              :title="`返回父分组「${selectedParentName}」`"
              @click="controller.selectFolder(selectedParentName)"
            >
              {{ selectedParentName }}
            </button>
            <span class="gh-grid-crumb-sep">/</span>
            <span class="shelf-title">{{ getSubFolderLabel(selectedFolderName || "") }}</span>
          </template>
          <span v-else class="shelf-title">
            {{ selectedFolderName || "全部已分组" }}
          </span>
          <span v-if="selectedListObj?.pinned" class="col-pinned-icon" title="已置顶分组"><AppIcon name="pin" :size="12" /></span>
          <span class="shelf-badge">{{ groupedTotalCount }}</span>
          <span v-if="isGridDropActive && selectedFolderName" class="gh-grid-drop-hint">
            释放即可移入「{{ selectedFolderName }}」
          </span>
          <span v-else class="shelf-sub-tip">
            {{ selectedFolderName ? "点击查看详情 · 可拖到左侧其他文件夹或右键移动" : "点击左侧文件夹树快速切换分组 · 右侧专注浏览仓库" }}
          </span>
        </div>

        <div class="grouped-head-actions">
          <BatchActionBar
            v-if="batchMode"
            :selected-count="selectedCount"
            :all-selected="pagedGroupedGridRepos.length > 0 && pagedGroupedGridRepos.every((r) => selectedRepoSet.has(r.full_name))"
            select-all-label="全选当前页"
            show-exit
            @toggle-select-all="toggleBatchSelectPage"
            @exit="exitBatchMode"
          >
            <button
              type="button"
              :class="{ 'picking-target': starBoardState.isTargetPickMode }"
              :disabled="!selectedCount && !starBoardState.isTargetPickMode"
              @click="handleToggleBatchTargetPick"
            >
              <AppIcon :name="starBoardState.isTargetPickMode ? 'close' : 'folder'" :size="12" />
              <span>{{ starBoardState.isTargetPickMode ? "取消移动" : "移动到" }}</span>
            </button>
            <button type="button" :disabled="!selectedCount" @click="handleBatchClearGroups">移出分组</button>
            <button type="button" class="danger" :disabled="!selectedCount" @click="handleBatchUnstar">取消 Star</button>
          </BatchActionBar>
          <button
            v-if="selectedFolderName"
            type="button"
            class="gh-grid-head-btn"
            title="返回全部已分组仓库"
            @click="controller.selectFolder(null)"
          >
            查看全部
          </button>
          <button
            v-if="selectedListObj"
            type="button"
            class="gh-grid-head-btn icon-only"
            title="管理此分组（新建子分组 / 重命名 / 置顶 / 删除）"
            aria-label="管理当前分组"
            @click.stop="handleOpenListMenu($event, selectedListObj)"
          >
            <AppIcon name="more-vertical" :size="15" />
          </button>
        </div>
      </header>

      <div ref="groupedGridRef" class="ungrouped-grid-scroll">
        <div
          v-if="isLoading && !groupedTotalCount"
          class="ungrouped-cards-grid"
          :style="{ gridTemplateColumns: `repeat(${groupedLayout.columns.value}, minmax(0, 1fr))` }"
        >
          <div v-for="i in groupedLayout.pageSize.value" :key="'skel-grouped-' + i" class="repo gh-card skel-card">
            <div class="skel-line skel-title"></div>
            <div class="skel-line skel-desc"></div>
            <div class="skel-line skel-meta"></div>
          </div>
        </div>

        <div
          v-else-if="pagedGroupedGridRepos.length"
          class="ungrouped-cards-grid"
          :style="{ gridTemplateColumns: `repeat(${groupedLayout.columns.value}, minmax(0, 1fr))` }"
        >
          <GitHubStarsRepoCard
            v-for="repo in pagedGroupedGridRepos"
            :key="repo.full_name"
            :repo="repo"
            :list-name="resolveCardListName(repo)"
            :batch-mode="batchMode"
            :selected="selectedRepoSet.has(repo.full_name)"
            :is-dragging="activeDragRepo?.full_name === repo.full_name"
            :is-just-moved="justMovedRepo === repo.full_name"
            @open-detail="openRepoDetail"
            @drag-start="onDragStart"
            @drag-end="onDragEnd"
            @context-menu="handleOpenContextMenu"
            @remove-from-list="controller.removeRepoFromList"
            @toggle-select="toggleCardSelect"
          />
        </div>

        <EmptyState
          v-else
          compact
          icon-name="folder"
          :title="starBoardData.searchQuery
            ? '没有匹配的仓库'
            : !controller.lists.length
              ? '尚未创建收藏夹'
              : selectedFolderName && activeSubFolders.length && selectedFolderName === activeSubFolderRoot
                ? `「${selectedFolderName}」当前目录无直接归属仓库`
                : selectedFolderName
                  ? `「${selectedFolderName}」暂无仓库`
                  : '暂无已归类仓库'"
          :description="starBoardData.searchQuery
            ? '请尝试更换关键词'
            : !controller.lists.length
              ? '点击左侧「我创建的分组」旁的「＋」新建'
              : selectedFolderName && activeSubFolders.length && selectedFolderName === activeSubFolderRoot
                ? '请点击上方子分组标签或左侧子文件夹查看'
                : selectedFolderName
                  ? `可从「${defaultFolderName}」拖入或右键仓库卡片移动至此`
                  : `可前往「${defaultFolderName}」整理收藏`"
        />
      </div>

      <footer v-if="groupedTotalPages > 1" class="ungrouped-grid-foot">
        <PaginationBar
          aria-label="分组 Star 仓库分页"
          :current-page="currentGroupedPage"
          :total-pages="groupedTotalPages"
          :loading="isLoading && !groupedTotalCount"
          show-jumper
          :jumper-prefix="`共 ${groupedTotalPages} 页 / ${groupedTotalCount} 个，跳至`"
          jumper-aria-label="跳转页码"
          @page="goToGroupedPage"
        />
      </footer>
    </section>

    <GitHubStarsContextMenus
      :context-menu-state="contextMenuState"
      :list-menu-state="listMenuState"
      :lists="controller.lists"
      :all-lists="starBoardData.lists"
      :default-folder-name="defaultFolderName"
      :get-repo-folders="getStarBoardRepoFolders"
      @close-context="closeContextMenu"
      @close-list="closeListMenu"
      @move-to-default="handleMoveToDefault"
      @move-to-list="handleMoveToList"
      @add-to-book="handleAddToBook"
      @create-task="handleCreateTask"
      @unstar="handleUnstarRepo"
      @create-sub-list="handleCreateSubList"
      @rename-list="handleRenameList"
      @pin-list="handlePinList"
      @delete-list="handleDeleteList"
    />
  </div>
</template>

<style scoped src="./github-stars-board.css"></style>
