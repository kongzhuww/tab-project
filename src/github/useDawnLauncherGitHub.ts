import { computed, ref } from "vue";
import type { BookmarkBoardLink } from "../bookmarks/board-data";
import {
  useDawnLauncherSessionController,
  type DawnLauncherAdapter,
  type DawnLauncherSession,
} from "../launcher/useDawnLauncherSession";
import { fullscreenCardState } from "../core/fullscreen-card-state";
import { gitHubService } from "../services/github.service";
import { parseFolderHierarchy } from "./github-stars-helpers";
import {
  buildGitHubDawnProjection,
  GH_DAWN_SOURCE_ID,
  GH_DAWN_UNGROUPED_ID,
} from "./home-stars-tree";
import { UNGROUPED_SECTION_NAME } from "./local-star-groups";
import { loadGitHubAccountSettings } from "./settings";
import { starBoardData } from "./stars-board-data";

function cleanGitHubSegment(raw: string, maxLen: number, kindLabel: string): string {
  const title = raw.trim();
  if (!title || title.length > maxLen || ["全部", "未分类", "未分组"].includes(title)) {
    throw new Error(`请输入 1-${maxLen} 字的${kindLabel}名称，不能使用系统保留名称。`);
  }
  if (/[/／]/.test(title)) {
    throw new Error(`${kindLabel}名称不能包含“/”，请使用子文件夹管理层级。`);
  }
  return title;
}

/** Provides Dawn Launch folder/star management aligned with top-level folder tabs. */
export function useDawnLauncherGitHub(options: {
  open: () => boolean;
  onClose: () => void;
}): DawnLauncherSession {
  let localReadScope: AbortController | null = null;
  const activeTabId = ref<string>(GH_DAWN_UNGROUPED_ID);

  const projected = computed(() =>
    buildGitHubDawnProjection(
      starBoardData.repos,
      starBoardData.lists,
      starBoardData.repoListNames,
      starBoardData.defaultFolderName || "默认"
    )
  );
  const board = computed(() => projected.value.projection);
  const activeSource = computed(() => board.value.sources[0]);
  const loading = computed(() => starBoardData.loading);

  const adapter: DawnLauncherAdapter = {
    labels: {
      rootAddButton: "+ 创建收藏夹",
      rootCreateTitle: "创建收藏夹",
      childCreatePrefix: "创建文件夹",
      sectionEmptyText: "暂无仓库，可从其他文件夹拖入",
      openLinkText: "打开仓库",
      deleteLinkText: "从当前文件夹移出",
      deleteLinkConfirmText: "确定从当前文件夹移出？",
      createChildActionText: "创建文件夹",
      renameCategoryActionText: "重命名文件夹",
      deleteCategoryActionText: "删除文件夹",
      deleteModalChildNoun: "子文件夹",
      deleteModalItemNoun: "仓库",
      deleteModalListHeading: "文件夹内仓库",
      deleteModalEmptyNoun: "仓库或子文件夹",
      deleteModalSubtitle: (folder, stats) =>
        `${folder.path} · 共 ${stats.folderCount} 个子文件夹，${stats.linkCount} 个仓库（仅删除本机分类，GitHub 收藏不变）`,
      deleteModalWarning: () => "确认后仅删除本机文件夹，GitHub 仓库与收藏状态不会改变",
    },
    capabilities: {
      supportsLinkMoveMenu: true,
      supportsExternalUrlDrop: false,
      isImmutableRoot: (id) => id === GH_DAWN_SOURCE_ID,
      isLooseRoot: (id) => id === GH_DAWN_UNGROUPED_ID,
      canDeleteCategory: (folder) => folder.id !== GH_DAWN_UNGROUPED_ID,
    },
    board,
    activeSource,
    loading,
    syncSelectionWatchSources: () => activeTabId.value,
    resolveTopCategoryId: (cats, currentId) => {
      if (cats.some((c) => c.id === activeTabId.value)) return activeTabId.value;
      if (cats.some((c) => c.id === currentId)) return currentId;
      return cats[0]?.id || "";
    },
    onOpen: async () => {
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
    },
    onSelectTopCategory: (id) => {
      if (activeSource.value?.sections.some((sec) => sec.id === id)) {
        activeTabId.value = id;
      }
    },
    onUnmount: () => {
      if (localReadScope && fullscreenCardState.activeId !== "card-github") {
        localReadScope.abort();
      }
      localReadScope = null;
    },
    validateFolderName: (rawName) => cleanGitHubSegment(rawName, 100, "文件夹"),
    createRootCategory: async (name) => {
      const res = await gitHubService.createLocalFolderDirect(name);
      return {
        ok: Boolean(res?.ok),
        id: res?.id,
        error: res?.error,
      };
    },
    createSubCategory: async (parent, name) => {
      if (parent.id === GH_DAWN_UNGROUPED_ID) {
        return { ok: false, error: "默认未分组不能创建子文件夹。" };
      }
      const parentList = starBoardData.lists.find((l) => l.id === parent.id);
      const isContainer = parentList?.kind === "container";
      const targetName = isContainer
        ? name
        : `${projected.value.fullTitleById.get(parent.id) || parent.title}/${name}`;
      const res = await gitHubService.createLocalFolderDirect(targetName, parent.id);
      return { ok: Boolean(res?.ok), error: res?.error };
    },
    renameFolder: async (folder, name) => {
      if (folder.id === GH_DAWN_UNGROUPED_ID) {
        const res = await gitHubService.renameDefaultFolderDirect(name);
        return { ok: Boolean(res?.ok), error: res?.error };
      }
      const fullBefore = projected.value.fullTitleById.get(folder.id) || folder.title;
      const parsed = parseFolderHierarchy(fullBefore);
      const hasParentFolder = Boolean(
        parsed &&
        folder.parentId &&
        folder.parentId !== GH_DAWN_SOURCE_ID
      );
      const nextFullName =
        hasParentFolder && parsed ? `${parsed.parentPrefix}/${name}` : name;
      const res = await gitHubService.renameLocalFolderDirect(folder.id, nextFullName);
      return { ok: Boolean(res?.ok), error: res?.error };
    },
    deleteFolder: async (folder) => {
      if (folder.id === GH_DAWN_UNGROUPED_ID) {
        return { ok: false, error: "系统固定栏目不可删除。" };
      }
      const res = await gitHubService.deleteLocalFolderDirect(folder.id);
      return { ok: Boolean(res?.ok), error: res?.error };
    },
    deleteLink: async (link) => {
      const meta = projected.value.linkMetaById.get(link.id);
      if (!meta || meta.listId === GH_DAWN_UNGROUPED_ID) return { ok: true };
      const res = await gitHubService.removeRepoFromListDirect(meta.fullName, meta.listId);
      return { ok: Boolean(res?.ok), error: res?.error };
    },
    canDropLink: (targetId, link) => {
      if (!link || link.parentId === targetId) return false;
      if (targetId === GH_DAWN_SOURCE_ID) {
        return false;
      }
      if (targetId === GH_DAWN_UNGROUPED_ID) {
        return link.parentId !== GH_DAWN_UNGROUPED_ID;
      }
      const targetList = starBoardData.lists.find((l) => l.id === targetId);
      return Boolean(targetList && targetList.kind !== "container" && board.value.folders.has(targetId));
    },
    moveLink: async (link, destId) => {
      const meta = projected.value.linkMetaById.get(link.id);
      if (!meta) return { ok: false, error: "未找到仓库记录。" };
      const fromListId = meta.listId === GH_DAWN_UNGROUPED_ID ? null : meta.listId;
      const toListId =
        destId === UNGROUPED_SECTION_NAME || destId === GH_DAWN_UNGROUPED_ID ? null : destId;
      const res = await gitHubService.moveRepoBetweenListsDirect(
        meta.fullName,
        fromListId,
        toListId
      );
      return { ok: Boolean(res?.ok), error: res?.error };
    },
    getLinkMoveDestinations: (link: BookmarkBoardLink) => {
      const meta = projected.value.linkMetaById.get(link.id);
      if (!meta) return [];
      return [
        {
          id: UNGROUPED_SECTION_NAME,
          name: "未分组",
          disabled: meta.listId === GH_DAWN_UNGROUPED_ID,
        },
        ...starBoardData.lists
          .filter((list) => list.kind !== "container")
          .map((list) => ({
            id: list.id,
            name: list.name,
            disabled: meta.listId === list.id,
          })),
      ];
    },
  };

  return useDawnLauncherSessionController(options, adapter);
}
