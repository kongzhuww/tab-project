<script setup lang="ts">
import { nextTick } from "vue";
import { HOME_LOCATE_STAR, type HomeLocateDetail } from "./locate-star";
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from "vue";
import HomeCollectionBoard, { type BoardSectionTab } from "../launcher/HomeCollectionBoard.vue";
import { EmptyState } from "../sdk/ui";
import type { BoardFolderItem, BoardLinkItem, BoardNodeItem } from "../launcher/board-types";
import type { SectionMoveCommit } from "../bookmarks/section-tab-drag";
import HomeGitHubMenu from "./HomeGitHubMenu.vue";
import {
  buildGitHubBoardProjection,
  buildHomeGitHubFolderTree,
  GH_BOARD_SOURCE_ID,
  GH_BOARD_UNGROUPED_ID,
  GH_GROUPED_SECTION,
  type HomeGitHubFolderNode,
} from "./home-stars-tree";
import { buildGitHubRepoMoveTree } from "./github-move-tree";
import { UNGROUPED_SECTION_NAME } from "./local-star-groups";
import {
  getGitHubFolderRepoOrderKey,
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
const activeSectionId = ref<string>(GH_BOARD_UNGROUPED_ID);
const folderOrders = ref<Record<string, string[]>>({});
const folderSizes = shallowRef<Record<string, GitHubFolderSize>>({});
const menuRef = ref<{ canDismiss: boolean } | null>(null);
const menuState = shallowRef<{
  repo?: GitHubRawRepo;
  folder?: HomeGitHubFolderNode;
  isDefaultFolder?: boolean;
  defaultFolderTitle?: string;
  isTabMenu?: boolean;
  blankRoot?: boolean;
  blankParentId?: string;
  blankParentTitle?: string;
  blankParentIsContainer?: boolean;
  fromListId?: string;
  x: number;
  y: number;
} | null>(null);
let localReadScope: AbortController | null = null;

const defaultFolderName = computed(() => starBoardData.defaultFolderName || "默认");

const projected = computed(() =>
  buildGitHubBoardProjection(
    starBoardData.repos,
    starBoardData.lists,
    starBoardData.repoListNames,
    defaultFolderName.value
  )
);

const sectionTabs = computed<BoardSectionTab[]>(() =>
  (projected.value.projection.sources[0]?.sections || []).map((sec) => ({
    id: sec.id,
    title: sec.title,
    parentId: sec.parentId,
    movable: sec.id !== GH_BOARD_UNGROUPED_ID,
  }))
);

watch(
  sectionTabs,
  (tabs) => {
    if (!tabs.length) return;
    if (!tabs.some((tab) => tab.id === activeSectionId.value)) {
      activeSectionId.value = tabs[0]?.id || GH_BOARD_UNGROUPED_ID;
    }
  },
  { immediate: true }
);

const folderNodesById = computed(() => {
  const tree = buildHomeGitHubFolderTree(
    starBoardData.repos,
    starBoardData.lists,
    starBoardData.repoListNames,
    [],
    GH_GROUPED_SECTION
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

function itemOrderKey(item: BoardNodeItem): string {
  if (item.kind === "folder") return `list:${item.id}`;
  return projected.value.linkMetaById.get(item.id)?.fullName.toLowerCase() || "";
}

const orderedFolders = computed(() => {
  const map = new Map<string, BoardFolderItem>();
  for (const [id, folder] of projected.value.projection.folders.entries()) {
    const order = folderOrders.value[id] || [];
    if (!order.length) {
      map.set(id, folder);
      continue;
    }
    const sortedItems = sortItemsByOrderKey(folder.items, order, (item) => itemOrderKey(item));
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
    if (targetId === GH_BOARD_UNGROUPED_ID) {
      return item.parentId !== GH_BOARD_UNGROUPED_ID;
    }
    const targetList = starBoardData.lists.find((l) => l.id === targetId);
    return Boolean(targetList && targetList.kind !== "container" && item.parentId !== targetId);
  }
  if (targetId === GH_BOARD_UNGROUPED_ID) return false;
  if (targetId === GH_BOARD_SOURCE_ID) return item.parentId !== GH_BOARD_SOURCE_ID;
  const seen = new Set<string>();
  for (
    let curr = projected.value.projection.folders.get(targetId);
    curr;
    curr = curr.parentId ? projected.value.projection.folders.get(curr.parentId) : undefined
  ) {
    if (curr.id === item.id || seen.has(curr.id)) return false;
    seen.add(curr.id);
  }
  return starBoardData.lists.some((l) => l.id === targetId);
}

async function commitTileMove(
  item: BoardNodeItem,
  parentId: string,
  beforeId?: string,
  atEnd?: boolean
): Promise<void> {
  if (item.id === GH_BOARD_UNGROUPED_ID) return;
  if (parentId !== item.parentId) {
    if (item.kind === "link") {
      const meta = projected.value.linkMetaById.get(item.id);
      if (!meta) return;
      const fromListId = meta.listId === GH_BOARD_UNGROUPED_ID ? null : meta.listId;
      if (parentId === GH_BOARD_UNGROUPED_ID) {
        await gitHubService.clearRepoLists(meta.fullName);
        return;
      }
      await gitHubService.moveRepoBetweenListsDirect(meta.fullName, fromListId, parentId);
      return;
    }

    if (parentId === GH_BOARD_UNGROUPED_ID) return;
    const targetNodeId = parentId === GH_BOARD_SOURCE_ID ? "root" : parentId;
    await gitHubService.moveFolderNode(item.id, targetNodeId, "into");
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
  const keys = current.map((entry) => itemOrderKey(entry));
  const owner = starBoardData.ownerKey;
  folderOrders.value = { ...folderOrders.value, [parentId]: keys };
  if (owner) {
    await writeGitHubOrderArray(getGitHubFolderRepoOrderKey(owner, parentId), keys);
  }
}

function selectSection(tabId: string): void {
  if (!tabId) return;
  activeSectionId.value = tabId;
}

async function createSection(rawName: string): Promise<void> {
  const trimmed = rawName.trim();
  if (!trimmed || trimmed.length > 100 || ["全部", "未分类", UNGROUPED_SECTION_NAME].includes(trimmed)) {
    throw new Error("请输入 1-100 字的板块名称，不能使用系统保留名称。");
  }
  if (/[/／]/.test(trimmed)) {
    throw new Error("板块名称不能包含“/”。");
  }
  const res = await gitHubService.createLocalFolderDirect(trimmed);
  if (!res.ok) {
    throw new Error(res.error || "新建板块失败。");
  }
  if (res.id) {
    activeSectionId.value = res.id;
    boardRef.value?.resetPagination();
  }
}

async function commitTabMove(move: SectionMoveCommit<BoardSectionTab>): Promise<void> {
  if (!move.item.movable || move.item.id === GH_BOARD_UNGROUPED_ID) return;
  const siblings = sectionTabs.value.filter(
    (tab) => tab.id !== GH_BOARD_UNGROUPED_ID && tab.id !== move.item.id
  );
  if (!siblings.length) return;
  if (move.atEnd || !move.beforeId) {
    const lastTab = siblings[siblings.length - 1];
    if (lastTab) {
      await gitHubService.moveFolderNode(move.item.id, lastTab.id, "after");
    }
    return;
  }
  if (move.beforeId === GH_BOARD_UNGROUPED_ID) {
    const firstTab = siblings[0];
    if (firstTab) {
      await gitHubService.moveFolderNode(move.item.id, firstTab.id, "before");
    }
    return;
  }
  await gitHubService.moveFolderNode(move.item.id, move.beforeId, "before");
}

const menuHasGroups = computed(() =>
  Boolean(
    menuState.value?.repo &&
    starBoardData.repoListNames.get(menuState.value.repo.full_name.toLowerCase())?.length
  )
);

const menuMoveTree = computed(() => {
  const current = menuState.value;
  if (!current?.repo) return [];
  const listNames = starBoardData.repoListNames.get(current.repo.full_name.toLowerCase()) || [];
  const fromName = current.fromListId
    ? starBoardData.lists.find((l) => l.id === current.fromListId)?.name
    : undefined;
  return buildGitHubRepoMoveTree({
    lists: starBoardData.lists,
    currentNames: fromName ? [...listNames, fromName] : listNames,
  });
});

function resolveFolderNode(folderId: string): HomeGitHubFolderNode | undefined {
  return folderNodesById.value.get(folderId);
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
      fromListId: meta?.listId === GH_BOARD_UNGROUPED_ID ? undefined : meta?.listId,
      x: event.clientX,
      y: event.clientY,
    };
    return;
  }
  if (item.id === GH_BOARD_UNGROUPED_ID) {
    menuState.value = {
      isDefaultFolder: true,
      defaultFolderTitle: defaultFolderName.value,
      x: event.clientX,
      y: event.clientY,
    };
    return;
  }
  const folderNode = resolveFolderNode(item.id);
  if (!folderNode) return;
  menuState.value = {
    folder: folderNode,
    x: event.clientX,
    y: event.clientY,
  };
}

function onTabMenu(tab: BoardSectionTab, event: MouseEvent): void {
  event.preventDefault();
  event.stopPropagation();
  if (!closeContextMenu()) return;
  boardRef.value?.cancelDrag();
  if (tab.id === GH_BOARD_UNGROUPED_ID) {
    menuState.value = {
      isDefaultFolder: true,
      defaultFolderTitle: defaultFolderName.value,
      isTabMenu: true,
      x: event.clientX,
      y: event.clientY,
    };
    return;
  }
  const folderNode = resolveFolderNode(tab.id);
  if (!folderNode) return;
  menuState.value = {
    folder: folderNode,
    isTabMenu: true,
    blankParentId: folderNode.list.id,
    blankParentTitle: folderNode.fullTitle,
    blankParentIsContainer: folderNode.list.kind === "container",
    x: event.clientX,
    y: event.clientY,
  };
}

function onBlankMenu(parentId: string, event: MouseEvent): void {
  if (!parentId || parentId === GH_BOARD_UNGROUPED_ID) return;
  event.preventDefault();
  event.stopPropagation();
  if (!closeContextMenu()) return;
  boardRef.value?.cancelDrag();
  const fullTitle = projected.value.fullTitleById.get(parentId);
  if (!fullTitle) return;
  const parentList = starBoardData.lists.find((l) => l.id === parentId);
  menuState.value = {
    blankParentId: parentId,
    blankParentTitle: fullTitle,
    blankParentIsContainer: parentList?.kind === "container",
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
  if (folder.id === GH_BOARD_UNGROUPED_ID) {
    return `${folder.title}\n${folder.count} 个未分类仓库；点击查看，右键可改名`;
  }
  const fullTitle = projected.value.fullTitleById.get(folder.id) || folder.title;
  return `${fullTitle}\n${folder.count} 个仓库；拖动排序，右键管理`;
}

watch(
  () => starBoardData.ownerKey,
  async (owner) => {
    if (!owner) {
      folderSizes.value = {};
      folderOrders.value = {};
      return;
    }
    const loadedSizes = await readGitHubFolderSizes(owner);
    if (starBoardData.ownerKey === owner) {
      folderSizes.value = loadedSizes;
    }
  },
  { immediate: true }
);

watch(
  [() => starBoardData.ownerKey, activeSectionId],
  async ([owner, tabId]) => {
    if (!owner || !tabId || folderOrders.value[tabId]) return;
    const raw = await readGitHubOrderArray(getGitHubFolderRepoOrderKey(owner, tabId));
    if (starBoardData.ownerKey === owner && raw.length) {
      folderOrders.value = { ...folderOrders.value, [tabId]: raw };
    }
  },
  { immediate: true }
);

async function revealHomeStar(repo: string): Promise<boolean> {
  let match = [...projected.value.linkMetaById.entries()].filter(([, meta]) => meta.fullName.toLowerCase() === repo);
  if (!match.length && starBoardData.ownerKey && !gitHubService.allStarsLoaded) {
    await gitHubService.ensureAllStarsLoaded({ silent:true });
    match = [...projected.value.linkMetaById.entries()].filter(([, meta]) => meta.fullName.toLowerCase() === repo);
  }
  const entry = match.find(([, meta]) => meta.listId === activeSectionId.value) || match[0];
  if (!entry || !boardRef.value) return false;
  const [id, meta] = entry;
  if (!orderedFolders.value.has(meta.listId)) return false;
  selectSection(meta.listId);
  await nextTick();
  return await boardRef.value.revealRootItem(id);
}
function onHomeLocate(event: Event) {
  const detail = (event as CustomEvent<HomeLocateDetail>).detail;
  detail?.respond(revealHomeStar(detail.repo));
}
let locateStarChannel: BroadcastChannel | null = null;
onMounted(async () => {
  window.addEventListener(HOME_LOCATE_STAR, onHomeLocate);
  if (typeof BroadcastChannel !== "undefined") {
    locateStarChannel = new BroadcastChannel("tab-project-locate-star");
    locateStarChannel.onmessage = (e) => {
      const repo = String(e.data?.repo || "").trim().toLowerCase();
      if (repo) void revealHomeStar(repo);
    };
  }
  const initialLocate = new URLSearchParams(location.search).get("locateStar");
  if (initialLocate) {
    setTimeout(() => { void revealHomeStar(initialLocate.toLowerCase()); }, 300);
  }
  if (starBoardData.ownerKey || starBoardData.loading || gitHubService.repos.length) {
    if (
      starBoardData.ownerKey &&
      !gitHubService.allStarsLoaded &&
      gitHubService.baseUrl &&
      gitHubService.total
    ) {
      void gitHubService.ensurePrefetchedNextPage();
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
      gitHubService.baseUrl &&
      gitHubService.total
    ) {
      void gitHubService.ensurePrefetchedNextPage();
    }
  } catch {}
});

onBeforeUnmount(() => {
  window.removeEventListener(HOME_LOCATE_STAR, onHomeLocate);
  locateStarChannel?.close();
  locateStarChannel = null;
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
    tab-aria-label="GitHub 收藏夹"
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
    empty-text="暂无收藏夹，点击上方 + 新建板块或前往 GitHub 工作台整理"
    folder-empty-text="此文件夹暂无仓库"
    dialog-window-id="home-gh-folder"
    dialog-storage-prefix="lw_win_pos_home_gh_folder_"
    dialog-aria-label="GitHub 收藏夹"
    create-section-title="新建板块"
    create-section-placeholder="输入板块名称回车创建"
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
      <EmptyState
        compact
        icon-name="github"
        description="尚未读取 GitHub 收藏夹，请先配置账号或在 GitHub 工作台中登录查看。"
        action-label="打开 GitHub 工作台"
        @action="openGitHubWorkspace"
      />
    </template>

    <template #overlays>
      <HomeGitHubMenu
        v-if="menuState"
        :key="`${menuState.isDefaultFolder ? GH_BOARD_UNGROUPED_ID : menuState.folder?.list.id || menuState.blankParentId || (menuState.blankRoot ? 'root' : '') || menuState.repo?.full_name}:${menuState.x}:${menuState.y}`"
        ref="menuRef"
        :target="menuState"
        :move-tree="menuMoveTree"
        :has-groups="menuHasGroups"
        :folder-size="menuState.isDefaultFolder ? (folderSizes[GH_BOARD_UNGROUPED_ID] || 'small') : (menuState.folder ? (folderSizes[menuState.folder.list.id] || 'small') : 'small')"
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
</style>
