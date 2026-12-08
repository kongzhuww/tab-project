<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, reactive, watch } from "vue";
import { gitHubService, type GitHubRawRepo } from "../services/github.service";
import { starBoardController as controller, starBoardState as state } from "./stars-board-store";
import { starBoardData, getStarBoardRepoFolders } from "./stars-board-data";
import { githubRepoDetailController } from "./repo-detail-store";
import { githubTaskModalController } from "./github-task-modal-store";
import { REPOSITORY_DRAG_TYPE, readRepositoryDrag } from "./repository-drag";
import { t } from "../i18n";
import { BoardInteractionMachine } from "./stars-board-machine";
import GitHubStarsRepoCard from "./GitHubStarsRepoCard.vue";
import GitHubStarsContextMenus from "./GitHubStarsContextMenus.vue";
import BiliPaginationBar from "../bilibili/BiliPaginationBar.vue";
import { parseFolderHierarchy } from "./github-stars-helpers";
import { UNGROUPED_SECTION_NAME } from "./local-star-groups";

const props = defineProps<{
  active?: boolean;
}>();

// 看板横向滚动容器引用
const boardViewportRef = ref<HTMLElement | null>(null);
const shelfScrollRef = ref<HTMLElement | null>(null);
const ungroupedGridRef = ref<HTMLElement | null>(null);

// 「未分组」独立卡片网格分页状态
const UNGROUPED_GRID_PAGE_SIZE = 20;
const ungroupedGridPage = ref(1);
const isUngroupedSection = computed(() => starBoardData.activeSection === UNGROUPED_SECTION_NAME);
const ungroupedTotalCount = computed(() => controller.filteredUncatRepos.length);
const ungroupedTotalPages = computed(() =>
  Math.max(1, Math.ceil(ungroupedTotalCount.value / UNGROUPED_GRID_PAGE_SIZE))
);
const currentUngroupedPage = computed(() =>
  Math.min(ungroupedGridPage.value, ungroupedTotalPages.value)
);
const pagedUngroupedGridRepos = computed(() => {
  const start = (currentUngroupedPage.value - 1) * UNGROUPED_GRID_PAGE_SIZE;
  return controller.filteredUncatRepos.slice(start, start + UNGROUPED_GRID_PAGE_SIZE);
});

function goToUngroupedPage(page: number): void {
  ungroupedGridPage.value = Math.max(1, Math.min(page, ungroupedTotalPages.value));
  if (ungroupedGridRef.value) {
    ungroupedGridRef.value.scrollTop = 0;
  }
}

// 顶部托盘是否折叠
const isDefaultShelfCollapsed = ref(false);
function toggleShelfCollapse() {
  isDefaultShelfCollapsed.value = !isDefaultShelfCollapsed.value;
}

// 托盘滚轮横向滚动映射
function onShelfWheel(event: WheelEvent) {
  const el = shelfScrollRef.value;
  if (!el) return;
  if (Math.abs(event.deltaX) > Math.abs(event.deltaY) && event.deltaX !== 0) return;
  if (event.deltaY !== 0) {
    event.preventDefault();
    el.scrollLeft += event.deltaY;
  }
}

// 是否正在加载
const isLoading = computed(() => starBoardData.loading);
const showShelfSkeleton = computed(() => isLoading.value && !starBoardData.repos.length);

// 当前处于下钻模式的父文件夹名称（null 为全部视图）
const activeDrilldownParent = ref<string | null>(null);

// 判断某文件夹是否为某个现有父文件夹的子级，若是则返回父文件夹全名，否则返回 null
function getParentFolderName(name: string): string | null {
  const parsed = parseFolderHierarchy(name);
  if (!parsed) return null;
  const targetParentLower = parsed.parentPrefix.toLowerCase();
  const parent = controller.lists.find(l => l.name.trim().toLowerCase() === targetParentLower);
  return parent ? parent.name : null;
}

// 获取某个父文件夹下的所有子文件夹
function getChildLists(parentName: string): any[] {
  const targetParentLower = parentName.trim().toLowerCase();
  return controller.lists.filter(l => {
    const parsed = parseFolderHierarchy(l.name);
    return parsed !== null && parsed.parentPrefix.toLowerCase() === targetParentLower;
  });
}

// 判断某个文件夹是否包含子文件夹
function isParentList(name: string): boolean {
  return getChildLists(name).length > 0;
}

// 当前下钻视图下的子分组数量
const currentSubListsCount = computed(() => {
  if (!activeDrilldownParent.value) return 0;
  return getChildLists(activeDrilldownParent.value).length;
});

function handleDrilldown(parentName: string) {
  activeDrilldownParent.value = parentName;
  if (boardViewportRef.value) {
    boardViewportRef.value.scrollLeft = 0;
  }
}

function goBackDrilldown(): void {
  if (!activeDrilldownParent.value) return;
  activeDrilldownParent.value = getParentFolderName(activeDrilldownParent.value);
}

// 实际在看板中渲染展示的 Lists 列
const visibleLists = computed(() => {
  const allLists = controller.lists;
  if (!activeDrilldownParent.value) {
    // 默认全部视图：只展示顶层文件夹（即没有对应父文件夹的文件夹）
    // 带有父文件夹的子项在默认视图下自动归纳进父文件夹内，不平铺展示
    return allLists.filter(l => getParentFolderName(l.name) === null);
  }
  // 下钻视图：展示该父文件夹自身 + 所有子文件夹
  const targetParent = activeDrilldownParent.value.trim().toLowerCase();
  const parentList = allLists.find(l => l.name.trim().toLowerCase() === targetParent);
  const children = getChildLists(activeDrilldownParent.value);
  if (!parentList && !children.length) {
    activeDrilldownParent.value = null;
    return allLists.filter(l => getParentFolderName(l.name) === null);
  }
  return parentList ? [parentList, ...children] : children;
});

watch(() => starBoardData.activeSection, (sec) => {
  activeDrilldownParent.value = null;
  if (sec === UNGROUPED_SECTION_NAME) {
    isDefaultShelfCollapsed.value = false;
    ungroupedGridPage.value = 1;
  }
});

watch(() => starBoardData.searchQuery, () => {
  ungroupedGridPage.value = 1;
});

function handleCreateFolderInBoard(): void {
  void gitHubService.promptCreateFolder(activeDrilldownParent.value || undefined);
}

// 看板拖拽与上下文菜单显式状态机
const boardMachine = new BoardInteractionMachine();

// 拖拽状态
const activeDragRepo = ref<GitHubRawRepo | null>(boardMachine.activeDragRepo);
const activeDragFromList = ref<string | null>(boardMachine.activeDragFromList);
const hoverTargetColumn = ref<string | null>(boardMachine.hoverTargetColumn);

// 边缘自动滚动状态
let autoScrollTimer: number | null = null;
let autoScrollVelocity = 0;

function startAutoScroll() {
  if (autoScrollTimer !== null) return;
  autoScrollTimer = window.setInterval(() => {
    if (!boardViewportRef.value || autoScrollVelocity === 0) return;
    boardViewportRef.value.scrollLeft += autoScrollVelocity;
  }, 16);
}

function stopAutoScroll() {
  if (autoScrollTimer !== null) {
    clearInterval(autoScrollTimer);
    autoScrollTimer = null;
  }
  autoScrollVelocity = 0;
}

// 列表列更多操作上下文菜单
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

// 右键上下文菜单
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

const activeSubMenu = ref<string | null>(null);
const isFlyoutLeft = ref(false);

// 分组列拖拽换位
const draggingColumnId = ref<string | null>(boardMachine.draggingColumnId);
const hoverColumnId = ref<string | null>(boardMachine.hoverColumnId);

const unsubBoardMachine = boardMachine.subscribe(s => {
  activeDragRepo.value = s.activeDragRepo;
  activeDragFromList.value = s.activeDragFromList;
  hoverTargetColumn.value = s.hoverTargetColumn;
  draggingColumnId.value = s.draggingColumnId;
  hoverColumnId.value = s.hoverColumnId;

  listMenuState.visible = s.mode === "column_menu" && s.columnMenu !== null;
  listMenuState.x = s.columnMenu?.x ?? 0;
  listMenuState.y = s.columnMenu?.y ?? 0;
  listMenuState.list = s.columnMenu?.list ?? null;

  contextMenuState.visible = s.mode === "repo_context_menu" && s.repoMenu !== null;
  contextMenuState.x = s.repoMenu?.x ?? 0;
  contextMenuState.y = s.repoMenu?.y ?? 0;
  contextMenuState.repo = s.repoMenu?.repo ?? null;
  contextMenuState.fromList = s.repoMenu?.fromList ?? null;
  activeSubMenu.value = s.repoMenu?.activeSubMenu ?? null;
  isFlyoutLeft.value = s.repoMenu?.isFlyoutLeft ?? false;
});

function closeListMenu(): void {
  boardMachine.send({ type: "CLOSE_COLUMN_MENU" });
}

function handleOpenListMenu(e: MouseEvent, list: any) {
  e.preventDefault();
  e.stopPropagation();
  const menuWidth = 160;
  const menuHeight = 175;
  const x = Math.min(e.clientX, window.innerWidth - menuWidth - 10);
  const y = Math.min(e.clientY, window.innerHeight - menuHeight - 10);
  boardMachine.send({ type: "OPEN_COLUMN_MENU", payload: { x, y, list } });
}

async function handleCreateSubList() {
  const l = listMenuState.list;
  closeListMenu();
  if (!l) return;
  await gitHubService.promptCreateFolder(l.name);
}

async function handleRenameList() {
  const l = listMenuState.list;
  closeListMenu();
  if (!l) return;
  await gitHubService.renameFolder(l.id, l.name);
}

async function handlePinList() {
  const l = listMenuState.list;
  closeListMenu();
  if (!l) return;
  await gitHubService.pinFolder(l.id);
}

async function handleDeleteList() {
  const l = listMenuState.list;
  closeListMenu();
  if (!l) return;
  await gitHubService.deleteFolder(l.name);
}

function onColDragStart(event: DragEvent, list: any) {
  boardMachine.send({ type: "START_DRAG_COLUMN", columnId: list.id });
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("application/x-gh-col-id", list.id);
  }
}

function onColDragEnd() {
  boardMachine.send({ type: "END_DRAG_COLUMN" });
}

function onColDragOver(event: DragEvent, targetListId: string) {
  if (!draggingColumnId.value || draggingColumnId.value === targetListId) return;
  event.preventDefault();
  if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
  boardMachine.send({ type: "HOVER_COLUMN_REORDER", columnId: targetListId });
}

function onColDragLeave(event: DragEvent, targetListId: string) {
  if (hoverColumnId.value === targetListId) {
    boardMachine.send({ type: "HOVER_COLUMN_REORDER", columnId: null });
  }
}

async function onColDrop(event: DragEvent, targetListId: string) {
  if (!draggingColumnId.value || draggingColumnId.value === targetListId) return;
  event.preventDefault();
  const fromId = draggingColumnId.value;
  onColDragEnd();
  await gitHubService.reorderFolders(fromId, targetListId);
}

function closeContextMenu(): void {
  boardMachine.send({ type: "CLOSE_REPO_MENU" });
}

function handleOpenContextMenu(e: MouseEvent, repo: GitHubRawRepo, fromList: string | null) {
  e.preventDefault();
  e.stopPropagation();

  const menuWidth = 190;
  const menuHeight = 270;
  const x = Math.min(e.clientX, window.innerWidth - menuWidth - 10);
  const y = Math.min(e.clientY, window.innerHeight - menuHeight - 10);

  boardMachine.send({
    type: "OPEN_REPO_MENU",
    payload: {
      x,
      y,
      repo,
      fromList,
      activeSubMenu: "folder",
      isFlyoutLeft: x > window.innerWidth - 380
    }
  });
}

async function handleMoveToDefault() {
  const repo = contextMenuState.repo;
  closeContextMenu();
  if (!repo) return;
  await controller.moveRepoToList(repo.full_name, gitHubService.UNCAT);
}

async function handleMoveToList(targetList: string) {
  const repo = contextMenuState.repo;
  closeContextMenu();
  if (!repo) return;
  await controller.moveRepoToList(repo.full_name, targetList);
}

async function handleCopyRepoUrl() {
  const repo = contextMenuState.repo;
  closeContextMenu();
  if (!repo?.html_url) return;
  try {
    await navigator.clipboard.writeText(repo.html_url);
  } catch {}
}

async function handleCopyCloneCommand() {
  const repo = contextMenuState.repo;
  closeContextMenu();
  if (!repo?.full_name) return;
  try {
    await navigator.clipboard.writeText(`git clone https://github.com/${repo.full_name}.git`);
  } catch {}
}

function handleCreateTask() {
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

function handleOpenInGitHub() {
  const repo = contextMenuState.repo;
  closeContextMenu();
  if (!repo?.html_url) return;
  openRepoUrl(repo.html_url);
}

function onGlobalPointerDown(event: PointerEvent): void {
  const target = event.target as HTMLElement | null;
  if (!target?.closest(".fo-cover-context-menu") && !target?.closest(".col-popover-menu") && !target?.closest(".gh-list-col-menu")) {
    boardMachine.send({ type: "RESET_IDLE" });
  }
}

function onGlobalKeyDown(event: KeyboardEvent): void {
  if (event.key === "Escape") {
    if (activeDrilldownParent.value) {
      goBackDrilldown();
      return;
    }
    boardMachine.send({ type: "RESET_IDLE" });
  }
}

// 看板横向滚轮映射
function onViewportWheel(event: WheelEvent) {
  const vp = boardViewportRef.value;
  if (!vp) return;

  const target = event.target as HTMLElement | null;
  const colScroll = target?.closest(".column-cards-scroll");
  if (colScroll && colScroll.scrollHeight > colScroll.clientHeight && !event.shiftKey && event.deltaX === 0) {
    const isAtTop = colScroll.scrollTop === 0 && event.deltaY < 0;
    const isAtBottom = Math.ceil(colScroll.scrollTop + colScroll.clientHeight) >= colScroll.scrollHeight && event.deltaY > 0;
    if (!isAtTop && !isAtBottom) {
      return;
    }
  }

  if (Math.abs(event.deltaX) > Math.abs(event.deltaY) && event.deltaX !== 0) {
    return;
  }

  if (event.deltaY !== 0) {
    event.preventDefault();
    vp.scrollLeft += event.deltaY;
  }
}

function onWindowWheelWhileDragging(event: WheelEvent) {
  if (!activeDragRepo.value || !boardViewportRef.value) return;
  event.preventDefault();
  const delta = event.deltaY !== 0 ? event.deltaY : event.deltaX;
  boardViewportRef.value.scrollLeft += delta;
}

function checkEdgeAutoScroll(clientX: number) {
  const vp = boardViewportRef.value;
  if (!vp) return;

  const rect = vp.getBoundingClientRect();
  const threshold = 100;

  if (clientX > rect.right - threshold) {
    const ratio = Math.min(1, Math.max(0.1, (clientX - (rect.right - threshold)) / threshold));
    autoScrollVelocity = Math.round(ratio * 20);
    startAutoScroll();
  } else if (clientX < rect.left + threshold) {
    const ratio = Math.min(1, Math.max(0.1, ((rect.left + threshold) - clientX) / threshold));
    autoScrollVelocity = -Math.round(ratio * 20);
    startAutoScroll();
  } else {
    stopAutoScroll();
  }
}

function onViewportDragOver(event: DragEvent) {
  checkEdgeAutoScroll(event.clientX);
}

function onDragStart(event: DragEvent, repo: GitHubRawRepo, fromList: string | null) {
  boardMachine.send({ type: "START_DRAG_REPO", repo, fromList });
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(REPOSITORY_DRAG_TYPE, repo.full_name);
    event.dataTransfer.setData("text/plain", `${repo.full_name}:${fromList || "uncategorized"}`);
  }
  window.addEventListener("wheel", onWindowWheelWhileDragging, { passive: false });
}

function onDragEnd() {
  boardMachine.send({ type: "END_DRAG_REPO" });
  stopAutoScroll();
  window.removeEventListener("wheel", onWindowWheelWhileDragging);
}

function onDragOver(event: DragEvent, columnId: string) {
  if (!props.active || (!activeDragRepo.value && !Array.from(event.dataTransfer?.types || []).includes(REPOSITORY_DRAG_TYPE))) return;
  const isSameColumn =
    (columnId === "uncategorized" && activeDragFromList.value === null) ||
    (activeDragFromList.value !== null && activeDragFromList.value === columnId);
  if (isSameColumn) return;
  event.preventDefault();
  if (event.dataTransfer) {
    event.dataTransfer.dropEffect = "move";
  }
  boardMachine.send({ type: "HOVER_TARGET_COLUMN", columnId });
}

function onDragLeave(event: DragEvent, columnId: string) {
  const current = event.currentTarget as HTMLElement | null;
  if (current && event.relatedTarget instanceof Node && current.contains(event.relatedTarget)) {
    return;
  }
  if (hoverTargetColumn.value === columnId) {
    boardMachine.send({ type: "HOVER_TARGET_COLUMN", columnId: null });
  }
}

async function onDropToColumn(event: DragEvent, targetList: string) {
  event.preventDefault();
  const fullName = activeDragRepo.value?.full_name || readRepositoryDrag(event.dataTransfer);
  const fromList = activeDragFromList.value;
  onDragEnd();
  if (!props.active || !fullName) return;
  await controller.moveRepoToList(fullName, targetList === "uncategorized" ? gitHubService.UNCAT : targetList, fromList);
}

function openRepoDetail(repo: GitHubRawRepo) {
  githubRepoDetailController.open(repo.full_name, undefined, repo);
}

function openRepoUrl(url: string) {
  window.open(url, "_blank", "noopener,noreferrer");
}

function getListBadgeText(list: any): string {
  const visible = controller.getReposForList(list.name).length;
  const saved = Number(list?.totalCount || 0);
  if (!starBoardData.searchQuery.trim() && saved > visible) {
    return `${visible}/${saved}`;
  }
  return String(visible);
}

function getListBadgeTitle(list: any): string {
  const visible = controller.getReposForList(list.name).length;
  const saved = Number(list?.totalCount || 0);
  if (!starBoardData.searchQuery.trim() && saved > visible) {
    return starBoardData.loading
      ? `已加载 ${visible} 个，本地共记录 ${saved} 个（正在补全 Star 列表…）`
      : `已显示 ${visible} 个，本地共记录 ${saved} 个（其余可能尚未拉取或已在 GitHub 取消 Star）`;
  }
  return `共 ${visible} 个仓库`;
}

onMounted(() => {
  window.addEventListener("pointerdown", onGlobalPointerDown);
  window.addEventListener("keydown", onGlobalKeyDown);
});

onUnmounted(() => {
  unsubBoardMachine();
  boardMachine.send({ type: "RESET_IDLE" });
  stopAutoScroll();
  window.removeEventListener("wheel", onWindowWheelWhileDragging);
  window.removeEventListener("pointerdown", onGlobalPointerDown);
  window.removeEventListener("keydown", onGlobalKeyDown);
});
</script>

<template>
  <div class="stars-board-workspace">
    <!-- 0. 「未分组」专属视图：纯卡片网格 + 分页栏，不显示创建分组区域 -->
    <section v-if="isUngroupedSection" class="ungrouped-grid-view">
      <header class="ungrouped-grid-head">
        <div class="shelf-left">
          <span class="shelf-icon">📁</span>
          <span class="shelf-title">未分组 Star 收藏</span>
          <span class="shelf-badge">{{ ungroupedTotalCount }}</span>
          <span class="shelf-sub-tip">尚未归入任何本地分组 · 点击查看详情，右键可分配到其他分区</span>
        </div>
      </header>

      <div ref="ungroupedGridRef" class="ungrouped-grid-scroll">
        <div v-if="isLoading && !ungroupedTotalCount" class="ungrouped-cards-grid">
          <div v-for="i in 12" :key="'skel-ungrouped-' + i" class="repo gh-card skel-card">
            <div class="skel-line skel-title"></div>
            <div class="skel-line skel-desc"></div>
            <div class="skel-line skel-meta"></div>
          </div>
        </div>

        <div v-else-if="pagedUngroupedGridRepos.length" class="ungrouped-cards-grid">
          <GitHubStarsRepoCard
            v-for="repo in pagedUngroupedGridRepos"
            :key="repo.full_name"
            :repo="repo"
            :list-name="null"
            :is-dragging="activeDragRepo?.full_name === repo.full_name"
            @open-detail="openRepoDetail"
            @drag-start="onDragStart"
            @drag-end="onDragEnd"
            @context-menu="handleOpenContextMenu"
          />
        </div>

        <p v-else class="ungrouped-grid-empty" role="status">
          {{ starBoardData.searchQuery ? "没有匹配的未分组仓库" : "暂无未分组 Star 仓库，所有收藏已归入本地分组" }}
        </p>
      </div>

      <footer v-if="ungroupedTotalPages > 1" class="ungrouped-grid-foot">
        <BiliPaginationBar
          aria-label="未分组 Star 仓库分页"
          :current-page="currentUngroupedPage"
          :total-pages="ungroupedTotalPages"
          :loading="isLoading"
          show-jumper
          :jumper-prefix="`共 ${ungroupedTotalPages} 页 / ${ungroupedTotalCount} 个，跳至`"
          jumper-aria-label="跳转页码"
          @page="goToUngroupedPage"
        />
      </footer>
    </section>

    <!-- 1. 其他分区：上方未分类托盘 + 下方多列看板 -->
    <template v-else>
    <!-- 1. 上方：未分类 Star 仓库全宽长方形单排托盘 -->
    <section
      class="default-shelf-area"
      :data-gh-list-drop="gitHubService.UNCAT"
      :class="{ 'is-collapsed': isDefaultShelfCollapsed, 'drop-active': hoverTargetColumn === 'uncategorized' }"
      @dragover="onDragOver($event, 'uncategorized')"
      @dragleave="onDragLeave($event, 'uncategorized')"
      @drop="onDropToColumn($event, 'uncategorized')"
    >
      <header class="shelf-header">
        <div class="shelf-left">
          <span class="shelf-icon">📁</span>
          <span class="shelf-title">未分类 Star 收藏</span>
          <span class="shelf-badge">{{ controller.filteredUncatRepos.length }}</span>
          <span class="shelf-sub-tip">（拖入此处即可取消本地分组归属；单排 10 个一页）</span>
        </div>

        <div class="shelf-right">
          <!-- 顶栏分页器：[ < 1/5页 > ] -->
          <div v-if="controller.filteredUncatRepos.length > state.pageSize" class="shelf-pager">
            <button
              type="button"
              class="pager-btn"
              :disabled="controller.uncatPage <= 1"
              title="上一页"
              @click="controller.prevUncatPage"
            >‹</button>
            <span class="pager-text">{{ controller.uncatPage }} / {{ controller.uncatTotalPages }} 页</span>
            <button
              type="button"
              class="pager-btn"
              :disabled="controller.uncatPage >= controller.uncatTotalPages"
              title="下一页"
              @click="controller.nextUncatPage"
            >›</button>
          </div>

          <!-- 折叠切换 -->
          <button
            v-if="controller.filteredUncatRepos.length"
            type="button"
            class="shelf-toggle-btn"
            :title="isDefaultShelfCollapsed ? '展开托盘' : '收起托盘'"
            @click="toggleShelfCollapse"
          >
            {{ isDefaultShelfCollapsed ? '展开 ▼' : '收起 ▲' }}
          </button>
        </div>
      </header>

      <!-- 骨架屏占位（当加载中且暂无卡片时展示） -->
      <div
        v-if="showShelfSkeleton"
        v-show="!isDefaultShelfCollapsed"
        class="shelf-cards-scroll"
      >
        <div v-for="i in 6" :key="'skel-shelf-' + i" class="repo gh-card shelf-card skel-card">
          <div class="skel-line skel-title"></div>
          <div class="skel-line skel-desc"></div>
          <div class="skel-line skel-meta"></div>
        </div>
      </div>

      <!-- 单排横向切片容器：严格标准 126px 高度卡片 -->
      <div
        v-else-if="controller.filteredUncatRepos.length"
        v-show="!isDefaultShelfCollapsed"
        ref="shelfScrollRef"
        class="shelf-cards-scroll"
        @wheel="onShelfWheel"
      >
        <GitHubStarsRepoCard
          v-for="repo in controller.pagedUncatRepos"
          :key="repo.full_name"
          :repo="repo"
          :list-name="null"
          :shelf-card="true"
          :is-dragging="activeDragRepo?.full_name === repo.full_name"
          @open-detail="openRepoDetail"
          @drag-start="onDragStart"
          @drag-end="onDragEnd"
          @context-menu="handleOpenContextMenu"
        />

        <!-- 末尾快捷翻页卡片：直接点击翻到下一页，高度严格与标准卡片对齐 -->
        <div
          v-if="controller.uncatPage < controller.uncatTotalPages"
          class="repo gh-card shelf-card shelf-next-card"
          title="点击翻到下一页"
          @click="controller.nextUncatPage"
        >
          <div class="shelf-next-content">
            <span class="shelf-next-icon">➔</span>
            <span class="shelf-next-title">下一页</span>
            <span class="shelf-next-sub">{{ controller.uncatPage + 1 }} / {{ controller.uncatTotalPages }} 页</span>
          </div>
        </div>
      </div>
      <p v-else-if="!isDefaultShelfCollapsed" class="shelf-empty" role="status">
        {{ starBoardData.searchQuery ? "没有匹配的未分类仓库" : "暂无未分类 Star 仓库" }}
      </p>
    </section>

    <!-- 2. 下方：各个 GitHub 原生 Lists 看板横向多列滚动区 -->
    <!-- 🌟 子分组下钻面包屑导航栏 -->
    <div v-if="activeDrilldownParent" class="gh-drilldown-header">
      <button
        type="button"
        class="gh-drilldown-back-btn"
        title="返回上一级分组 (Esc)"
        @click="goBackDrilldown"
      >
        {{ getParentFolderName(activeDrilldownParent) ? '‹ 返回上一级' : '‹ 返回全部' }}
      </button>
      <span class="gh-drilldown-sep">/</span>
      <span class="gh-drilldown-current">📁 {{ activeDrilldownParent }}</span>
      <span class="gh-drilldown-sub-count">
        (含 {{ currentSubListsCount }} 个子分组)
      </span>
      <button
        type="button"
        class="gh-drilldown-exit-btn"
        title="退出下钻视图"
        @click="activeDrilldownParent = null"
      >
        ✕
      </button>
    </div>

    <div
      ref="boardViewportRef"
      class="board-viewport"
      @wheel="onViewportWheel"
      @dragover="onViewportDragOver"
    >
      <!-- 骨架屏占位（当加载中且暂无 Lists 时展示） -->
      <div v-if="isLoading && !visibleLists.length" class="board-columns-track">
        <div v-for="c in 4" :key="'skel-col-' + c" class="board-column skel-column">
          <div class="column-header">
            <div class="skel-line" style="width: 120px; height: 16px;"></div>
          </div>
          <div class="column-cards-scroll">
            <div v-for="r in 3" :key="'skel-col-card-' + r" class="repo gh-card skel-card">
              <div class="skel-line skel-title"></div>
              <div class="skel-line skel-desc"></div>
              <div class="skel-line skel-meta"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- 真实各 Lists 看板列 -->
      <div v-else class="board-columns-track">
        <section
          v-for="list in visibleLists"
          :key="list.id"
          class="board-column list-column"
          :data-gh-list-drop="list.name"
          :class="{
            'drop-active': hoverTargetColumn === list.name,
            'col-dragging': draggingColumnId === list.id,
            'col-hover-target': hoverColumnId === list.id
          }"
          @dragover="activeDragRepo ? onDragOver($event, list.name) : onColDragOver($event, list.id)"
          @dragleave="activeDragRepo ? onDragLeave($event, list.name) : onColDragLeave($event, list.id)"
          @drop="activeDragRepo ? onDropToColumn($event, list.name) : onColDrop($event, list.id)"
        >
          <header
            class="column-header"
            :title="isParentList(list.name) && list.name !== activeDrilldownParent
              ? `📁 ${list.name}（包含 ${getChildLists(list.name).length} 个子分组，点击下钻进入）`
              : '拖动此列可调换位置；右侧更多可创建子分类、重命名、置顶或删除'"
          >
            <div
              class="column-title-group"
              :class="{ 'is-parent-folder': isParentList(list.name) && list.name !== activeDrilldownParent }"
              @click="isParentList(list.name) && list.name !== activeDrilldownParent && handleDrilldown(list.name)"
            >
              <span class="col-dot list-dot"></span>
              <h3
                class="column-title"
                :class="{ 'title-clickable': isParentList(list.name) && list.name !== activeDrilldownParent }"
                :title="list.description || ('本地分组: ' + list.name)"
              >
                📁 {{ list.name }}
              </h3>
              <span v-if="list.pinned" class="col-pinned-icon" title="已置顶分组">📌</span>
              <span class="badge-count" :title="getListBadgeTitle(list)">{{ getListBadgeText(list) }}</span>
              <span
                v-if="isParentList(list.name) && list.name !== activeDrilldownParent"
                class="col-sub-badge"
                :title="`点击下钻查看 ${getChildLists(list.name).length} 个子分组（当前列仅显示直接归属「${list.name}」的仓库）`"
              >
                {{ getChildLists(list.name).length }}个子分组 ›
              </span>
            </div>

            <div class="column-actions">
              <button
                type="button"
                class="col-more-btn col-drag-handle"
                title="按住拖动可调换分组位置；点击打开更多操作"
                draggable="true"
                aria-label="分组操作与拖拽手柄"
                @dragstart="onColDragStart($event, list)"
                @dragend="onColDragEnd"
                @click.stop="handleOpenListMenu($event, list)"
              >⋮</button>
            </div>
          </header>

          <div class="column-cards-scroll">
            <GitHubStarsRepoCard
              v-for="repo in controller.getReposForList(list.name)"
              :key="repo.full_name"
              :repo="repo"
              :list-name="list.name"
              :is-dragging="activeDragRepo?.full_name === repo.full_name"
              @open-detail="openRepoDetail"
              @drag-start="onDragStart"
              @drag-end="onDragEnd"
              @context-menu="handleOpenContextMenu"
              @remove-from-list="controller.removeRepoFromList"
            />

            <div v-if="!controller.getReposForList(list.name).length" class="empty-column-dropzone">
              <span>暂无仓库，可从上方或其它列拖入</span>
            </div>
          </div>
        </section>

        <!-- 新建本地分组卡片列 -->
        <section class="board-column add-column-panel">
          <button
            type="button"
            class="btn-trigger-add-col"
            :title="activeDrilldownParent ? `在「${activeDrilldownParent}」下新建子分组` : '新建本地分组'"
            @click="handleCreateFolderInBoard"
          >
            <span class="plus-icon">＋</span>
            <span>{{ activeDrilldownParent ? `新建 ${activeDrilldownParent} 子分组` : '新建本地分组' }}</span>
          </button>
        </section>
      </div>
    </div>
    </template>

    <GitHubStarsContextMenus
      v-model:active-sub-menu="activeSubMenu"
      :context-menu-state="contextMenuState"
      :list-menu-state="listMenuState"
      :lists="isUngroupedSection ? starBoardData.lists : controller.lists"
      :is-flyout-left="isFlyoutLeft"
      :get-repo-folders="getStarBoardRepoFolders"
      @move-to-default="handleMoveToDefault"
      @move-to-list="handleMoveToList"
      @open-detail="openRepoDetail"
      @copy-url="handleCopyRepoUrl"
      @copy-clone="handleCopyCloneCommand"
      @create-task="handleCreateTask"
      @open-github="handleOpenInGitHub"
      @create-sub-list="handleCreateSubList"
      @rename-list="handleRenameList"
      @pin-list="handlePinList"
      @delete-list="handleDeleteList"
    />
  </div>
</template>

<style scoped src="./github-stars-board.css"></style>
