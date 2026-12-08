import { computed } from "vue";
import type { BookmarkBoardFolder, BookmarkBoardLink } from "../bookmarks/board-data";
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
  GH_DAWN_SECTION_PREFIX,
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

/** Provides Dawn Launch folder/star management across Ungrouped and all GitHub sections. */
export function useDawnLauncherGitHub(options: {
  open: () => boolean;
  onClose: () => void;
}): DawnLauncherSession {
  let localReadScope: AbortController | null = null;

  const projected = computed(() =>
    buildGitHubDawnProjection(
      starBoardData.repos,
      starBoardData.lists,
      starBoardData.repoListNames,
      starBoardData.sections
    )
  );
  const board = computed(() => projected.value.projection);
  const activeSource = computed(() => board.value.sources[0]);
  const loading = computed(() => starBoardData.loading);

  function sectionToTopCategoryId(sectionName: string): string {
    return sectionName === UNGROUPED_SECTION_NAME
      ? GH_DAWN_UNGROUPED_ID
      : `${GH_DAWN_SECTION_PREFIX}${sectionName}`;
  }

  function findSectionNameForFolder(folderId: string): string | undefined {
    let cursor = board.value.folders.get(folderId);
    while (cursor) {
      const sec = projected.value.sectionNameById.get(cursor.id);
      if (sec) return sec;
      cursor = cursor.parentId ? board.value.folders.get(cursor.parentId) : undefined;
    }
    return undefined;
  }

  const adapter: DawnLauncherAdapter = {
    labels: {
      rootAddButton: "+ 创建板块",
      rootCreateTitle: "创建板块",
      childCreatePrefix: "创建文件夹",
      sectionEmptyText: "暂无仓库，可从其他文件夹拖入",
      openLinkText: "打开仓库",
      deleteLinkText: "从当前文件夹移出",
      deleteLinkConfirmText: "确定从当前文件夹移出？",
      createChildActionText: "创建文件夹",
      renameCategoryActionText: "重命名板块",
      deleteCategoryActionText: "删除板块",
      deleteModalChildNoun: "子文件夹",
      deleteModalItemNoun: "仓库",
      deleteModalListHeading: "文件夹内仓库",
      deleteModalEmptyNoun: "仓库或子文件夹",
      deleteModalSubtitle: (folder, stats) =>
        `${folder.path} · 共 ${stats.folderCount} 个子文件夹，${stats.linkCount} 个仓库（仅删除本机分类，GitHub 收藏不变）`,
      deleteModalWarning: (folder) =>
        folder.id.startsWith(GH_DAWN_SECTION_PREFIX)
          ? "确认后将删除此板块，里面的文件夹会自动并入默认板块，仓库不会丢失"
          : "确认后仅删除本机文件夹，GitHub 仓库与收藏状态不会改变",
    },
    capabilities: {
      supportsLinkMoveMenu: true,
      supportsExternalUrlDrop: false,
      isImmutableRoot: (id) => id === GH_DAWN_SOURCE_ID,
      isLooseRoot: (id) => id === GH_DAWN_UNGROUPED_ID,
      canDeleteCategory: (folder, topCategories) =>
        folder.id !== GH_DAWN_UNGROUPED_ID &&
        topCategories.filter((c) => c.id !== GH_DAWN_UNGROUPED_ID).length > 1,
    },
    board,
    activeSource,
    loading,
    syncSelectionWatchSources: () => starBoardData.activeSection,
    resolveTopCategoryId: (cats, currentId) => {
      const syncedId = sectionToTopCategoryId(starBoardData.activeSection);
      if (cats.some((c) => c.id === syncedId)) return syncedId;
      if (cats.some((c) => c.id === currentId)) return currentId;
      return cats[0]?.id || "";
    },
    onOpen: async () => {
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
    },
    onSelectTopCategory: (id) => {
      const secName =
        id === GH_DAWN_UNGROUPED_ID
          ? UNGROUPED_SECTION_NAME
          : projected.value.sectionNameById.get(id);
      if (secName && secName !== starBoardData.activeSection) {
        void gitHubService.switchSection(secName);
      }
    },
    onUnmount: () => {
      if (localReadScope && fullscreenCardState.activeId !== "card-github") {
        localReadScope.abort();
      }
      localReadScope = null;
    },
    validateFolderName: (rawName, mode, target) => {
      const isRootSection =
        mode === "create-root" ||
        Boolean(mode === "rename" && target && projected.value.sectionNameById.has(target.id));
      return cleanGitHubSegment(
        rawName,
        isRootSection ? 30 : 100,
        isRootSection ? "板块" : "文件夹"
      );
    },
    createRootCategory: async (name) => {
      const res = await gitHubService.createSectionDirect(name);
      return {
        ok: Boolean(res?.ok),
        id: res?.name ? `${GH_DAWN_SECTION_PREFIX}${res.name}` : undefined,
        error: res?.error,
      };
    },
    createSubCategory: async (parent, name) => {
      const isTargetSection = projected.value.sectionNameById.has(parent.id);
      const targetSection = findSectionNameForFolder(parent.id);
      const targetName = isTargetSection
        ? name
        : `${projected.value.fullTitleById.get(parent.id) || parent.title}/${name}`;
      const res = await gitHubService.createLocalFolderDirect(targetName, targetSection);
      return { ok: Boolean(res?.ok), error: res?.error };
    },
    renameFolder: async (folder, name) => {
      const sectionName = projected.value.sectionNameById.get(folder.id);
      if (sectionName) {
        const res = await gitHubService.renameSectionDirect(sectionName, name);
        return {
          ok: Boolean(res?.ok),
          id: res?.name ? `${GH_DAWN_SECTION_PREFIX}${res.name}` : undefined,
          error: res?.error,
        };
      }
      const fullBefore = projected.value.fullTitleById.get(folder.id) || folder.title;
      const parsed = parseFolderHierarchy(fullBefore);
      const hasParentFolder = Boolean(
        parsed &&
        folder.parentId &&
        folder.parentId !== GH_DAWN_SOURCE_ID &&
        !projected.value.sectionNameById.has(folder.parentId)
      );
      const nextFullName =
        hasParentFolder && parsed ? `${parsed.parentPrefix}/${name}` : name;
      const res = await gitHubService.renameLocalFolderDirect(folder.id, nextFullName);
      return { ok: Boolean(res?.ok), error: res?.error };
    },
    deleteFolder: async (folder) => {
      const sectionName = projected.value.sectionNameById.get(folder.id);
      const res = sectionName
        ? await gitHubService.deleteSectionDirect(sectionName)
        : await gitHubService.deleteLocalFolderDirect(folder.id);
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
      if (targetId === GH_DAWN_SOURCE_ID || projected.value.sectionNameById.has(targetId)) {
        return false;
      }
      return board.value.folders.has(targetId);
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
        ...starBoardData.lists.map((list) => ({
          id: list.id,
          name: list.name,
          disabled: meta.listId === list.id,
        })),
      ];
    },
  };

  void (null as unknown as BookmarkBoardFolder | null);
  return useDawnLauncherSessionController(options, adapter);
}
