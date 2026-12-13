import { computed, ref, shallowRef } from "vue";
import {
  moveBoardNode,
  projectBookmarkBoard,
  readBookmarkBoardWithProgress,
  subscribeBookmarkBoard,
  type BookmarkBoardFolder,
  type BookmarkBoardProjection,
} from "./board-data";
import {
  cleanBookmarkTitle,
  createBookmarkFolder,
  createBookmarkLink,
  deleteBookmarkItem,
  saveBookmarkText,
} from "./board-actions";
import { removeBookmarkIcon } from "./icon-storage";
import { migrateBookSlotAssets } from "./bookmark-books";
import { countFolderDescendants } from "./dawn-launcher-utils";
import { deriveTitleFromUrl } from "./launcher-manager";
import {
  provideDawnLauncherSession,
  useDawnLauncherSession,
  useDawnLauncherSessionController,
  type DawnLauncherAdapter,
  type DawnLauncherSession,
} from "../launcher/useDawnLauncherSession";

export { provideDawnLauncherSession, useDawnLauncherSession, type DawnLauncherSession };

export function useDawnLauncherBoard(options: {
  open: () => boolean;
  onClose: () => void;
}) {
  const board = shallowRef<BookmarkBoardProjection>({ sources: [], folders: new Map() });
  const sourceId = ref("");
  const loading = ref(false);

  const activeSource = computed(
    () => board.value.sources.find((s) => s.id === sourceId.value) || board.value.sources[0]
  );

  function cleanIconsRecursive(folder: BookmarkBoardFolder) {
    for (const child of folder.items) {
      if (child.kind === "link") removeBookmarkIcon(child.id);
      else cleanIconsRecursive(child);
    }
  }

  const adapter: DawnLauncherAdapter = {
    labels: {
      rootAddButton: "+ 创建文件夹",
      rootCreateTitle: "创建顶级文件夹",
      childCreatePrefix: "创建文件夹",
      sectionEmptyText: "暂无网站，可从其他文件夹拖入",
      openLinkText: "打开网站",
      deleteLinkText: "删除网站",
      deleteLinkConfirmText: "确定删除此网站？",
      createChildActionText: "创建文件夹",
      renameCategoryActionText: "重命名文件夹",
      deleteCategoryActionText: "删除文件夹",
      deleteModalChildNoun: "子文件夹",
      deleteModalItemNoun: "网站书签",
      deleteModalListHeading: "文件夹内网站",
      deleteModalEmptyNoun: "网站或子文件夹",
      deleteModalSubtitle: (folder, stats) =>
        `${folder.path} · 共 ${stats.folderCount} 个子文件夹，${stats.linkCount} 个网站书签（可点击下方内容查看）`,
      deleteModalWarning: (_folder, stats) =>
        stats.linkCount || stats.folderCount
          ? `确认后将一并删除 ${stats.folderCount} 个子文件夹和 ${stats.linkCount} 个网站书签`
          : "确认后将移除此空文件夹",
    },
    capabilities: {
      supportsLinkMoveMenu: false,
      supportsExternalUrlDrop: true,
      isImmutableRoot: (folderId) => folderId === activeSource.value?.id,
      isLooseRoot: () => false,
      canDeleteCategory: (folder) => folder.id !== activeSource.value?.id,
    },
    board,
    activeSource,
    loading,
    onMount: ({ scheduleRefresh }) => subscribeBookmarkBoard(scheduleRefresh),
    refresh: async (isStale) => {
      loading.value = true;
      try {
        const tree = await readBookmarkBoardWithProgress(undefined, isStale);
        if (isStale()) return;
        board.value = projectBookmarkBoard(tree);
        if (!board.value.sources.some((s) => s.id === sourceId.value)) {
          sourceId.value =
            board.value.sources.find((s) => s.id === "1")?.id ||
            board.value.sources[0]?.id ||
            "";
        }
      } finally {
        if (!isStale()) loading.value = false;
      }
    },
    validateFolderName: (rawName) => cleanBookmarkTitle(rawName),
    createRootCategory: async (name) => {
      const parentId = activeSource.value?.id || "1";
      const created = await createBookmarkFolder(parentId, name);
      return { ok: Boolean(created?.id), id: created?.id };
    },
    createSubCategory: async (parent, name) => {
      const created = await createBookmarkFolder(parent.id, name);
      return { ok: Boolean(created?.id), id: created?.id };
    },
    renameFolder: async (folder, name) => {
      const saved = await saveBookmarkText(folder, "title", name);
      return { ok: Boolean(saved) };
    },
    deleteFolder: async (folder) => {
      await deleteBookmarkItem(folder);
      cleanIconsRecursive(folder);
      return { ok: true };
    },
    deleteLink: async (link) => {
      await deleteBookmarkItem(link);
      return { ok: true };
    },
    moveLink: async (link, targetId) => {
      const fromParentId = link.parentId || "";
      await moveBoardNode(link.id, targetId, undefined, true, link.parentId);
      if (fromParentId !== targetId) {
        migrateBookSlotAssets(fromParentId, targetId, link);
      }
      return { ok: true };
    },
    createLinkFromExternalDrop: async (targetId, event) => {
      const raw =
        event.dataTransfer?.getData("text/uri-list") ||
        event.dataTransfer?.getData("text/plain") ||
        "";
      const line = raw.split(/\r?\n/).find((s) => s.trim() && !s.startsWith("#"))?.trim() || "";
      if (!/^https?:\/\//i.test(line)) return null;
      const title = deriveTitleFromUrl(line);
      await createBookmarkLink(targetId, title, line);
      return { ok: true };
    },
  };

  void countFolderDescendants;
  return useDawnLauncherSessionController(options, adapter);
}
