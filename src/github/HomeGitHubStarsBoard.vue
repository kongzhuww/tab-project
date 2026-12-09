<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue";
import HomeCollectionBoard, { type BoardSectionTab } from "../launcher/HomeCollectionBoard.vue";
import type { BoardFolderItem, BoardLinkItem, BoardNodeItem } from "../launcher/board-types";
import type { SectionMoveCommit } from "../bookmarks/section-tab-drag";
import HomeGitHubMenu from "./HomeGitHubMenu.vue";
import {
  buildGitHubDawnProjection,
  buildHomeGitHubFolderTree,
  GH_DAWN_SECTION_PREFIX,
  GH_DAWN_UNGROUPED_ID,
  type HomeGitHubFolderNode,
} from "./home-stars-tree";
import { UNGROUPED_SECTION_NAME } from "./local-star-groups";
import { buildGitHubRepoMoveTree } from "./github-move-tree";
import { validateSidebarOrder } from "./sidebar-tiles";
import {
  getGitHubFolderRepoOrderKey,
  getGitHubSidebarOrderKey,
  readGitHubFolderSizes,
  readGitHubOrderArray,
  sortItemsByOrderKey,
  writeGitHubFolderSizes,
  writeGitHubOrderArray,
  type GitHubFolderSize,
} from "./star-order-store";
import { starBoardData } from "./stars-board-data";
import { loadGitHubAccountSettings } from "./settings";
import { fullscreenCardsController } from "../core/fullscreen-cards.store";
import { fullscreenCardState } from "../core/fullscreen-card-state";
import { gitHubService, type GitHubRawRepo } from "../services/github.service";

defineProps<{ headerTarget?: string }>();

const boardRef = ref<InstanceType<typeof HomeCollectionBoard> | null>(null);
const localOrder = ref<string[]>([]);
const folderOrders = ref<Record<string, string[]>>({});
const folderSizes = shallowRef<Record<string, GitHubFolderSize>>({});
const menuRef = ref<{ canDismiss: boolean } | null>(null);
const menuState = shallowRef<{
  repo?: GitHubRawRepo;
  folder?: HomeGitHubFolderNode;
  sectionName?: string;
  blankSectionName?: string;
  blankParentTitle?: string;
  fromListId?: string;
  x: number;
  y: number;
} | null>(null);
let localReadScope: AbortController | null = null;

const sections = computed(() =>
  starBoardData.sections.length ? starBoardData.sections : [UNGROUPED_SECTION_NAME, "默认"]
);
const canDeleteSection = computed(
  () => sections.value.filter((s) => s !== UNGROUPED_SECTION_NAME).length > 1
);

const activeSection = computed(() =>
  sections.value.includes(starBoardData.activeSection)
    ? starBoardData.activeSection
    : sections.value[0]
);

const isUngroupedView = computed(() => activeSection.value === UNGROUPED_SECTION_NAME);

function sectionToTabId(sec: string): string {
  return sec === UNGROUPED_SECTION_NAME ? GH_DAWN_UNGROUPED_ID : `${GH_DAWN_SECTION_PREFIX}${sec}`;
}

const activeSectionId = computed(() => sectionToTabId(activeSection.value));

const sectionTabs = computed<BoardSectionTab[]>(() =>
  sections.value.map((sec) => ({
    id: sectionToTabId(sec),
    title: sec,
    movable: sec !== UNGROUPED_SECTION_NAME,
    tooltip: sec,
  }))
);

const projected = computed(() =>
  buildGitHubDawnProjection(
    starBoardData.repos,
    starBoardData.lists,
    starBoardData.repoListNames,
    sections.value
  )
);

const folderNodesById = computed(() => {
  const tree = buildHomeGitHubFolderTree(
    starBoardData.repos,
    starBoardData.lists,
    starBoardData.repoListNames,
    localOrder.value,
    activeSection.value
  );
  return tree.foldersById;
});

const repoByFullNameLower = computed(() => {
  const map = new Map<string, GitHubRawRepo>();
  for (const repo of starBoardData.repos) {
    map.set(repo.full_name.toLowerCase(), repo);
  }
  return map;
});

function itemOrderKey(item: BoardNodeItem, isRootSection: boolean): string {
  if (item.kind === "folder") return `list:${item.id}`;
  const fullNameLower = projected.value.linkMetaById.get(item.id)?.fullName.toLowerCase() || "";
  return isRootSection ? `repo:${fullNameLower}` : fullNameLower;
}

const orderedFolders = computed(() => {
  const map = new Map<string, BoardFolderItem>();
  for (const [id, folder] of projected.value.projection.folders.entries()) {
    const isActiveRoot = id === activeSectionId.value;
    const order = isActiveRoot ? localOrder.value : folderOrders.value[id] || [];
    if (!order.length) {
      map.set(id, folder);
      continue;
    }
    const sortedItems = sortItemsByOrderKey(folder.items, order, (item) =>
      itemOrderKey(item, isActiveRoot)
    );
    map.set(id, { ...folder, items: sortedItems });
  }
  return map;
});

const rootItems = computed<BoardNodeItem[]>(
  () => orderedFolders.value.get(activeSectionId.value)?.items || []
);

function closeContextMenu(): boolean {
  if (menuState.value && menuRef.value?.canDismiss === false) return false;
  menuState.value = null;
  return true;
}

function acceptsDrop(item: BoardNodeItem, targetId: string): boolean {
  if (!targetId) return false;
  if (item.parentId === targetId) return true;
  if (item.kind === "link") {
    if (targetId === GH_DAWN_UNGROUPED_ID) {
      return item.parentId !== GH_DAWN_UNGROUPED_ID;
    }
    if (projected.value.sectionNameById.has(targetId)) return false;
    return starBoardData.lists.some((l) => l.id === targetId) && item.parentId !== targetId;
  }
  // 仅允许顶层文件夹跨自定义板块移动；子文件夹随父文件夹归属，禁止单独拆离成孤儿
  if (!projected.value.sectionNameById.has(item.parentId || "")) return false;
  const targetSec = projected.value.sectionNameById.get(targetId);
  return Boolean(targetSec && targetSec !== UNGROUPED_SECTION_NAME && targetId !== item.parentId);
}

async function commitTileMove(
  item: BoardNodeItem,
  parentId: string,
  beforeId?: string,
  atEnd?: boolean
): Promise<void> {
  if (parentId !== item.parentId) {
    if (item.kind === "link") {
      const meta = projected.value.linkMetaById.get(item.id);
      if (!meta) return;
      const fromListId = meta.listId === GH_DAWN_UNGROUPED_ID ? null : meta.listId;
      if (parentId === GH_DAWN_UNGROUPED_ID) {
        await gitHubService.clearRepoLists(meta.fullName);
        return;
      }
      await gitHubService.moveRepoBetweenListsDirect(meta.fullName, fromListId, parentId);
      return;
    }

    const targetSection = projected.value.sectionNameById.get(parentId);
    if (targetSection) {
      await gitHubService.moveFolderToSectionDirect(item.id, targetSection);
    }
    return;
  }

  const current = [...(orderedFolders.value.get(parentId)?.items || [])];
  const from = current.findIndex((entry) => entry.id === item.id);
  if (from < 0) return;
  current.splice(from, 1);
  if (atEnd || !beforeId) {
    current.push(item);
  } else {
    const to = current.findIndex((entry) => entry.id === beforeId);
    if (to < 0) current.push(item);
    else current.splice(to, 0, item);
  }
  const isRoot = parentId === activeSectionId.value;
  const keys = current.map((entry) => itemOrderKey(entry, isRoot));
  const owner = starBoardData.ownerKey;
  if (isRoot) {
    const valid = validateSidebarOrder(keys);
    localOrder.value = valid;
    if (owner) {
      const secKey = isUngroupedView.value ? UNGROUPED_SECTION_NAME : activeSection.value || "默认";
      await writeGitHubOrderArray(getGitHubSidebarOrderKey(owner, secKey), valid);
    }
  } else {
    folderOrders.value = { ...folderOrders.value, [parentId]: keys };
    if (owner) {
      await writeGitHubOrderArray(getGitHubFolderRepoOrderKey(owner, parentId), keys);
    }
  }
}

async function commitTabMove(move: SectionMoveCommit<BoardSectionTab>): Promise<void> {
  const movingSec = projected.value.sectionNameById.get(move.item.id);
  if (!movingSec) return;
  const userSections = sections.value.filter((s) => s !== UNGROUPED_SECTION_NAME);
  const fromIdx = userSections.indexOf(movingSec);
  if (fromIdx < 0) return;
  const next = [...userSections];
  next.splice(fromIdx, 1);
  if (move.atEnd || !move.beforeId) {
    next.push(movingSec);
  } else {
    const beforeSec = projected.value.sectionNameById.get(move.beforeId);
    const toIdx = beforeSec ? next.indexOf(beforeSec) : -1;
    if (toIdx < 0) next.push(movingSec);
    else next.splice(toIdx, 0, movingSec);
  }
  await gitHubService.reorderSectionsDirect(next);
}

const menuHasGroups = computed(() =>
  Boolean(
    menuState.value?.repo &&
    starBoardData.repoListNames.get(menuState.value.repo.full_name.toLowerCase())?.length
  )
);

const menuDestinations = computed(() => {
  const current = menuState.value;
  if (!current) return [];
  if (current.folder) {
    const boardFolder = projected.value.projection.folders.get(current.folder.list.id);
    if (!boardFolder || !projected.value.sectionNameById.has(boardFolder.parentId || "")) {
      return [];
    }
    const currentSec = current.folder.list.section || "默认";
    return sections.value
      .filter((sec) => sec !== UNGROUPED_SECTION_NAME && sec !== currentSec)
      .map((sec) => ({ id: sec, name: sec, disabled: false }));
  }
  return [];
});

// 仓库「移动到」：分区 → 文件夹 → 子文件夹（名称含 / 的只挂在父文件夹下）
const menuMoveTree = computed(() => {
  const current = menuState.value;
  if (!current?.repo) return [];
  const listNames = starBoardData.repoListNames.get(current.repo.full_name.toLowerCase()) || [];
  const fromName = current.fromListId
    ? starBoardData.lists.find((l) => l.id === current.fromListId)?.name
    : undefined;
  return buildGitHubRepoMoveTree({
    lists: starBoardData.lists,
    sections: sections.value,
    currentNames: fromName ? [...listNames, fromName] : listNames,
  });
});

function resolveFolderNode(folderId: string): HomeGitHubFolderNode | undefined {
  const direct = folderNodesById.value.get(folderId);
  if (direct) return direct;
  const sec = starBoardData.lists.find((l) => l.id === folderId)?.section;
  if (!sec) return undefined;
  return buildHomeGitHubFolderTree(
    starBoardData.repos,
    starBoardData.lists,
    starBoardData.repoListNames,
    [],
    sec
  ).foldersById.get(folderId);
}

function onTileMenu(item: BoardNodeItem, event: MouseEvent): void {
  event.preventDefault();
  event.stopPropagation();
  boardRef.value?.cancelDrag();
  if (item.kind === "link") {
    const meta = projected.value.linkMetaById.get(item.id);
    const repo = meta ? repoByFullNameLower.value.get(meta.fullName.toLowerCase()) : undefined;
    if (!repo) return;
    menuState.value = {
      repo,
      fromListId: meta?.listId === GH_DAWN_UNGROUPED_ID ? undefined : meta?.listId,
      x: event.clientX,
      y: event.clientY,
    };
  } else {
    const folderNode = resolveFolderNode(item.id);
    if (!folderNode) return;
    menuState.value = {
      folder: folderNode,
      x: event.clientX,
      y: event.clientY,
    };
  }
}

function onTabMenu(tab: BoardSectionTab, event: MouseEvent): void {
  if (tab.id === GH_DAWN_UNGROUPED_ID) return;
  event.preventDefault();
  event.stopPropagation();
  if (!closeContextMenu()) return;
  boardRef.value?.cancelDrag();
  const sectionName = projected.value.sectionNameById.get(tab.id) || tab.title;
  menuState.value = {
    sectionName,
    x: event.clientX,
    y: event.clientY,
  };
}

function onBlankMenu(parentId: string, event: MouseEvent): void {
  if (!parentId || parentId === GH_DAWN_UNGROUPED_ID) return;
  event.preventDefault();
  event.stopPropagation();
  if (!closeContextMenu()) return;
  boardRef.value?.cancelDrag();
  const secFromTab = projected.value.sectionNameById.get(parentId);
  if (secFromTab) {
    menuState.value = {
      blankSectionName: secFromTab,
      x: event.clientX,
      y: event.clientY,
    };
    return;
  }
  const fullTitle = projected.value.fullTitleById.get(parentId);
  if (!fullTitle) return;
  const folderSection =
    starBoardData.lists.find((l) => l.id === parentId)?.section || activeSection.value;
  menuState.value = {
    blankSectionName: folderSection,
    blankParentTitle: fullTitle,
    x: event.clientX,
    y: event.clientY,
  };
}

function setFolderSize(folderId: string, size: GitHubFolderSize): void {
  const next = { ...folderSizes.value, [folderId]: size };
  folderSizes.value = next;
  if (starBoardData.ownerKey) {
    void writeGitHubFolderSizes(starBoardData.ownerKey, next);
  }
}

function toggleFolderSize(folderId: string): void {
  const nextSize: GitHubFolderSize = folderSizes.value[folderId] === "large" ? "small" : "large";
  setFolderSize(folderId, nextSize);
}

function onFolderCreated(folderId: string, size: GitHubFolderSize): void {
  if (size === "large") {
    setFolderSize(folderId, "large");
  }
}

async function createSection(rawName: string): Promise<void> {
  const trimmed = rawName.trim();
  if (!trimmed || trimmed.length > 30 || ["全部", "未分类", UNGROUPED_SECTION_NAME].includes(trimmed)) {
    throw new Error("请输入 1-30 字的板块名称，不能使用系统保留名称。");
  }
  const res = await gitHubService.createSectionDirect(trimmed);
  if (!res.ok) throw new Error(res.error || "新建板块失败。");
}

function selectSection(tabId: string): void {
  if (!closeContextMenu()) return;
  boardRef.value?.closeFolder();
  const secName =
    tabId === GH_DAWN_UNGROUPED_ID
      ? UNGROUPED_SECTION_NAME
      : projected.value.sectionNameById.get(tabId) || tabId;
  void gitHubService.switchSection(secName);
}

function activateLink(item: BoardLinkItem, event: MouseEvent | KeyboardEvent): void {
  try {
    if (["http:", "https:"].includes(new URL(item.url).protocol)) return;
  } catch {}
  event.preventDefault();
}

async function onFolderOpened(folderId: string): Promise<void> {
  const owner = starBoardData.ownerKey;
  if (!owner || !folderId || folderOrders.value[folderId]) return;
  const raw = await readGitHubOrderArray(getGitHubFolderRepoOrderKey(owner, folderId));
  if (starBoardData.ownerKey === owner && raw.length) {
    folderOrders.value = { ...folderOrders.value, [folderId]: raw };
  }
}

function openGitHubWorkspace(): void {
  fullscreenCardsController.enter("card-github");
}

function resolveLinkTooltip(link: BoardLinkItem): string {
  const meta = projected.value.linkMetaById.get(link.id);
  const repo = meta ? repoByFullNameLower.value.get(meta.fullName.toLowerCase()) : undefined;
  if (!repo) return `${link.title}\n${link.url}`;
  return `${repo.full_name}${repo.description ? "\n" + repo.description : ""}`;
}

function resolveFolderTooltip(folder: BoardFolderItem): string {
  const fullTitle = projected.value.fullTitleById.get(folder.id) || folder.title;
  return `${fullTitle}\n${folder.count} 个仓库；拖动排序，右键管理`;
}

watch(
  () => starBoardData.ownerKey,
  async (owner) => {
    if (!owner) {
      folderSizes.value = {};
      return;
    }
    const loaded = await readGitHubFolderSizes(owner);
    if (starBoardData.ownerKey === owner) {
      folderSizes.value = loaded;
    }
  },
  { immediate: true }
);

watch(
  () => [starBoardData.ownerKey, activeSection.value] as const,
  async ([owner, sec]) => {
    boardRef.value?.closeFolder();
    menuState.value = null;
    if (!owner) {
      localOrder.value = [];
      return;
    }
    const secKey = sec === UNGROUPED_SECTION_NAME ? UNGROUPED_SECTION_NAME : sec || "默认";
    const raw = await readGitHubOrderArray(getGitHubSidebarOrderKey(owner, secKey));
    if (starBoardData.ownerKey === owner && activeSection.value === sec) {
      localOrder.value = validateSidebarOrder(raw);
    }
  },
  { immediate: true }
);

onMounted(async () => {
  if (starBoardData.ownerKey || starBoardData.loading || gitHubService.repos.length) {
    if (
      starBoardData.ownerKey &&
      !gitHubService.allStarsLoaded &&
      !gitHubService.loadingAllStars &&
      gitHubService.baseUrl &&
      gitHubService.total
    ) {
      void gitHubService.ensureAllStarsLoaded();
    }
    return;
  }
  try {
    const account = await loadGitHubAccountSettings();
    if (!account.ghUser && !account.ghToken) return;
    localReadScope = new AbortController();
    gitHubService.setRepositoryViewSignal(localReadScope.signal);
    await gitHubService.loadGitHub(account.ghUser, account.ghToken);
    if (
      !localReadScope.signal.aborted &&
      starBoardData.ownerKey &&
      !gitHubService.allStarsLoaded &&
      !gitHubService.loadingAllStars &&
      gitHubService.baseUrl &&
      gitHubService.total
    ) {
      void gitHubService.ensureAllStarsLoaded();
    }
  } catch {}
});

onBeforeUnmount(() => {
  menuState.value = null;
  if (localReadScope && fullscreenCardState.activeId !== "card-github") {
    localReadScope.abort();
  }
  localReadScope = null;
});
</script>

<template>
  <HomeCollectionBoard
    ref="boardRef"
    :header-target="headerTarget"
    tab-aria-label="GitHub 收藏分组板块"
    :sections="sectionTabs"
    :active-section-id="activeSectionId"
    :root-drop-id="activeSectionId"
    :root-items="rootItems"
    :folders="orderedFolders"
    :sizes="folderSizes"
    :loading="starBoardData.loading"
    :busy="false"
    :write-blocked="starBoardData.loading"
    :has-data="Boolean(starBoardData.ownerKey)"
    :empty-text="isUngroupedView ? '当前暂无未分组 GitHub 仓库' : '暂无文件夹，右键空白处创建文件夹'"
    folder-empty-text="此文件夹暂无仓库"
    dialog-window-id="home-gh-folder"
    dialog-storage-prefix="lw_win_pos_home_gh_folder_"
    dialog-aria-label="GitHub 收藏夹"
    create-section-title="新建板块"
    create-section-placeholder="输入板块名称回车创建"
    :create-section-maxlength="30"
    :create-section="starBoardData.ownerKey ? createSection : undefined"
    :folder-title="resolveFolderTooltip"
    :link-title="resolveLinkTooltip"
    :accepts-drop="acceptsDrop"
    :before-interaction="closeContextMenu"
    :commit-tile-move="commitTileMove"
    :commit-tab-move="commitTabMove"
    @select-section="selectSection"
    @activate-link="activateLink"
    @tile-menu="onTileMenu"
    @blank-menu="onBlankMenu"
    @tab-menu="onTabMenu"
    @folder-opened="onFolderOpened"
  >
    <template #loading>
      <div class="bookmark-progress-card">
        <div class="bookmark-progress-head">
          <span class="bookmark-progress-title">正在读取 GitHub 收藏夹…</span>
        </div>
        <p class="bookmark-progress-folder">正在同步本地分组与 Star 仓库</p>
      </div>
    </template>

    <template #empty>
      <div class="home-gh-empty">
        <p>尚未读取 GitHub 收藏夹，请先配置账号或在 GitHub 工作台中登录查看。</p>
        <button type="button" class="home-gh-action-btn" @click="openGitHubWorkspace">
          打开 GitHub 工作台
        </button>
      </div>
    </template>

    <template #overlays>
      <HomeGitHubMenu
        v-if="menuState"
        :key="`${menuState.folder?.list.id || menuState.sectionName || menuState.blankSectionName || menuState.repo?.full_name}:${menuState.x}:${menuState.y}`"
        ref="menuRef"
        :target="menuState"
        :destinations="menuDestinations"
        :move-tree="menuMoveTree"
        :has-groups="menuHasGroups"
        :folder-size="menuState.folder ? (folderSizes[menuState.folder.list.id] || 'small') : 'small'"
        :can-delete-section="canDeleteSection"
        @close="menuState = null"
        @toggle-size="toggleFolderSize"
        @folder-created="onFolderCreated"
      />
    </template>
  </HomeCollectionBoard>
</template>

<style scoped>
.bookmark-progress-card {
  width: min(360px, 100%);
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 16px 18px;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--surface);
  box-shadow: 0 8px 24px rgba(15, 23, 42, 0.06);
}
.bookmark-progress-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  font-size: 13px;
  font-weight: 600;
  color: var(--heading);
}
.bookmark-progress-folder {
  margin: 0;
  font-size: 12px;
  color: var(--text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.home-gh-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 28px 16px;
  color: var(--muted);
  font-size: 12px;
  text-align: center;
}
.home-gh-empty p {
  margin: 0;
}
.home-gh-action-btn {
  padding: 6px 14px;
  border-radius: 8px;
  border: 1px solid var(--brand-accent, #0284c7);
  background: var(--brand-accent-soft, rgba(2, 132, 199, 0.12));
  color: var(--brand-accent, #0284c7);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
}
</style>
