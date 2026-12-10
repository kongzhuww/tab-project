/**
 * Pure board state projection helpers for StickersService (directory tree, breadcrumbs, pagination).
 */
import type { StickerCardItem, StickerFolderNode, StickerSubnavPill } from "../stickers/sticker-board-store";
import type { StickerDirectoryNode, StickerFileItem } from "../stickers/sticker-types";

export function formatStickerByteSize(bytes: number): string {
  const value = Number(bytes || 0);
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${Math.round(value / 1024)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

export function buildDirectoryTreeBoardPatch(
  tree: StickerDirectoryNode | null,
  expandedPaths: Set<string>,
  activePath: string
) {
  if (!tree) {
    return {
      hasFolder: false,
      libraryImageCount: null,
      folderSummary: "0 个分类",
      folders: [] as StickerFolderNode[]
    };
  }
  const folderList: StickerFolderNode[] = [
    {
      name: `全部 / 根目录 (${tree.name})`,
      path: "",
      depth: 0,
      itemCount: tree.totalCount || 0,
      subDirs: (tree.subDirs as any) || [],
      isExpanded: true
    }
  ];

  const collectNodes = (nodes: StickerDirectoryNode[], depth: number) => {
    nodes.forEach((n) => {
      folderList.push({
        name: n.name,
        path: n.path,
        depth,
        itemCount: n.totalCount || (n.directItems ? n.directItems.length : 0),
        subDirs: (n.subDirs as any) || [],
        isExpanded: expandedPaths.has(n.path)
      });
      if (n.subDirs?.length > 0) {
        collectNodes(n.subDirs, depth + 1);
      }
    });
  };
  collectNodes(tree.subDirs, 1);

  return {
    hasFolder: true,
    libraryImageCount: tree.totalCount,
    folderSummary: `${Math.max(0, folderList.length - 1)} 个分类 · ${tree.totalCount} 张图片`,
    activePath,
    folders: folderList
  };
}

export function buildDirectoryItemsBoardPatch(params: {
  displayItems: StickerFileItem[];
  activeNode: StickerDirectoryNode;
  activePath: string;
  filterSubPath: string;
  hasRoot: boolean;
  isBoardPaging: boolean;
  currentPage: number;
  pageSize: number;
  displayLimit: number;
  getPreviewUrl: (relPath: string) => string;
}) {
  const {
    activeNode,
    activePath,
    filterSubPath,
    hasRoot,
    isBoardPaging,
    pageSize,
    displayLimit,
    getPreviewUrl
  } = params;

  const displayTitle = activeNode.path ? activeNode.name : "根目录";
  const breadcrumb = activeNode.path ? `(${activeNode.path.replace(/\//g, " > ")})` : "";
  const dropPrompt = `明确导入才写入原图库，并归入「${displayTitle}」虚拟分类`;
  const total = params.displayItems.length;

  let currentPage = params.currentPage;
  let totalPages = 1;
  let visibleItems = params.displayItems;
  if (isBoardPaging) {
    totalPages = Math.max(1, Math.ceil(total / pageSize));
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;
    const start = (currentPage - 1) * pageSize;
    visibleItems = params.displayItems.slice(start, start + pageSize);
  } else {
    visibleItems = params.displayItems.slice(0, displayLimit);
  }

  const totalCountText = isBoardPaging
    ? total > pageSize
      ? `${total} 张 · 第 ${currentPage} / ${totalPages} 页`
      : `${total} 张`
    : total > visibleItems.length
      ? `${total} 张 · 已显示 ${visibleItems.length} 张`
      : `${total} 张`;

  const breadcrumbs: { name: string; path: string }[] = [{ name: "根目录", path: "" }];
  let parentPath: string | null = null;
  if (activeNode.path) {
    const parts = activeNode.path.split("/");
    let accum = "";
    parts.forEach((p, idx) => {
      accum = accum ? `${accum}/${p}` : p;
      breadcrumbs.push({ name: p, path: accum });
      if (idx === parts.length - 2) parentPath = accum;
    });
    if (parts.length === 1) parentPath = "";
  }

  const subFolders: { name: string; path: string; count: number }[] = [];
  if (activeNode.subDirs && activeNode.subDirs.length > 0) {
    activeNode.subDirs.forEach((sub) => {
      subFolders.push({
        name: sub.name,
        path: sub.path,
        count: sub.totalCount || (sub.directItems || []).length
      });
    });
  }

  const subnavPills: StickerSubnavPill[] = [];
  if (activeNode.subDirs && activeNode.subDirs.length > 0) {
    subnavPills.push({
      name: "当前文件夹",
      path: activeNode.path,
      count: (activeNode.directItems || []).length,
      isActive: filterSubPath === ""
    });
    activeNode.subDirs.forEach((sub) => {
      subnavPills.push({
        name: sub.name,
        path: sub.path,
        count: (sub.directItems || []).length,
        isActive: filterSubPath === sub.path
      });
    });
  }

  const items: StickerCardItem[] = visibleItems.map((item) => ({
    id: item.id || item.relPath || item.file,
    file: item.file,
    relPath: item.relPath,
    folderName: item.folderName && item.folderName !== activeNode.name ? item.folderName : "",
    size: item.size || 0,
    sizeText: formatStickerByteSize(item.size),
    modified: item.modified || 0,
    url: getPreviewUrl(item.relPath)
  }));

  return {
    currentPage,
    totalPages,
    visibleItems,
    boardPatch: {
      hasFolder: hasRoot,
      activePath,
      displayTitle,
      breadcrumb,
      breadcrumbs,
      parentPath,
      subFolders,
      dropPrompt,
      totalCountText,
      hasMore: isBoardPaging ? currentPage < totalPages : total > visibleItems.length,
      currentPage,
      pageSize,
      totalPages,
      totalCount: total,
      subnavPills,
      items,
      emptyText:
        items.length || subFolders.length
          ? ""
          : hasRoot
            ? "当前文件夹暂无图片 · 可直接拖入"
            : "图片库尚未就绪，请重新加载页面或重载表情包模块后重试"
    }
  };
}

export function buildIndexedDbFolderHierarchy(
  groups: string[],
  groupCounts: Record<string, number>,
  currentGroup: string
) {
  const parentOf = (p: string) => (p.includes("/") ? p.slice(0, p.lastIndexOf("/")) : "");
  const leafOf = (p: string) => (p.includes("/") ? p.slice(p.lastIndexOf("/") + 1) : p);
  const subtreeCount = (folderPath: string): number => {
    const prefix = `${folderPath}/`;
    let sum = groupCounts[folderPath] || 0;
    for (const [k, cnt] of Object.entries(groupCounts)) {
      if (k.startsWith(prefix)) sum += cnt;
    }
    return sum;
  };

  const orderedFolders: StickerFolderNode[] = [];
  const visitGroup = (parent: string, depth: number) => {
    for (const g of groups) {
      if (parentOf(g) !== parent) continue;
      orderedFolders.push({
        name: leafOf(g),
        path: g,
        depth,
        itemCount: subtreeCount(g),
        subDirs: [],
        isExpanded: false
      });
      visitGroup(g, depth + 1);
    }
  };
  visitGroup("", 1);

  const directSubFolders = groups
    .filter((g) => parentOf(g) === currentGroup)
    .map((g) => ({
      name: leafOf(g),
      path: g,
      count: subtreeCount(g)
    }));

  const breadcrumbs: { name: string; path: string }[] = [{ name: "图片", path: "" }];
  let parentPath: string | null = null;
  if (currentGroup) {
    const parts = currentGroup.split("/");
    let accum = "";
    parts.forEach((seg, idx) => {
      accum = accum ? `${accum}/${seg}` : seg;
      breadcrumbs.push({ name: seg, path: accum });
      if (idx === parts.length - 2) parentPath = accum;
    });
    if (parts.length === 1) parentPath = "";
  }

  return {
    orderedFolders,
    directSubFolders,
    breadcrumbs,
    parentPath,
    displayTitle: currentGroup ? leafOf(currentGroup) : "图片"
  };
}
