import {
  filterItemsForExplorerFolder,
  type LibraryFolderNode
} from "../backpack-helpers";
import { toUnifiedArticle, toUnifiedBook, toUnifiedPrompt } from "./explorer-adapter";
import type {
  BookAssetLike,
  ExplorerSection,
  ExplorerSortDir,
  ExplorerSortKey,
  PromptCategory,
  PromptItem,
  SavedArticleItem,
  UnifiedExplorerItem,
  UnifiedFolderRow
} from "../types";

export interface ComputeVisibleFoldersParams {
  section: ExplorerSection;
  search: string;
  sortKey: ExplorerSortKey;
  sortDir: ExplorerSortDir;
  activePromptFolderId: string | null;
  activeArticleFolderId: string | null;
  promptFolderTree: LibraryFolderNode[];
  articleFolderTree: LibraryFolderNode[];
  promptCount: number;
  articleCount: number;
  stickerCount: number;
  bookCount: number;
}

export interface ComputeVisibleItemsParams {
  section: ExplorerSection;
  search: string;
  activeTag: string | null;
  sortKey: ExplorerSortKey;
  sortDir: ExplorerSortDir;
  activePromptFolderId: string | null;
  activeArticleFolderId: string | null;
  promptCategories: PromptCategory[];
  articleCategories: PromptCategory[];
  prompts: PromptItem[];
  articles: SavedArticleItem[];
  books: BookAssetLike[];
}

export function matchesUnifiedSearch(item: UnifiedExplorerItem, normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  return (
    item.title.toLowerCase().includes(normalizedQuery) ||
    item.description.toLowerCase().includes(normalizedQuery) ||
    item.content.toLowerCase().includes(normalizedQuery) ||
    Boolean(item.sourceName && item.sourceName.toLowerCase().includes(normalizedQuery)) ||
    item.tags.some((t) => t.toLowerCase().includes(normalizedQuery))
  );
}

/**
 * 构建当前视图可见的文件夹列表，并按搜索词与排序规则输出。
 */
export function computeVisibleFolders(params: ComputeVisibleFoldersParams): UnifiedFolderRow[] {
  const q = params.search.trim().toLowerCase();
  let rows: UnifiedFolderRow[] = [];

  if (params.section === "root") {
    rows = [
      {
        key: "sec:prompts",
        kind: "section",
        id: "prompts",
        name: "提示词",
        count: params.promptCount,
        isProtected: true,
        targetSection: "prompts",
        accent: "prompts"
      },
      {
        key: "sec:articles",
        kind: "section",
        id: "articles",
        name: "文章",
        count: params.articleCount,
        isProtected: true,
        targetSection: "articles",
        accent: "articles"
      },
      {
        key: "sec:stickers",
        kind: "section",
        id: "stickers",
        name: "图片",
        count: params.stickerCount,
        isProtected: true,
        targetSection: "stickers",
        accent: "stickers"
      },
      {
        key: "sec:books",
        kind: "section",
        id: "books",
        name: "书籍",
        count: params.bookCount,
        isProtected: true,
        targetSection: "books",
        accent: "books"
      }
    ];
  } else if (params.section === "prompts") {
    const parentId = params.activePromptFolderId || undefined;
    rows = params.promptFolderTree
      .filter((f) => (f.parentId || undefined) === parentId)
      .map((f) => ({
        key: `pdir:${f.id}`,
        kind: "prompt-folder" as const,
        id: f.id,
        name: f.name,
        count: f.totalCount,
        isProtected: f.isDefault
      }));
  } else if (params.section === "articles") {
    const parentId = params.activeArticleFolderId || undefined;
    rows = params.articleFolderTree
      .filter((f) => (f.parentId || undefined) === parentId)
      .map((f) => ({
        key: `adir:${f.id}`,
        kind: "article-folder" as const,
        id: f.id,
        name: f.name,
        count: f.totalCount,
        isProtected: f.isDefault
      }));
  }

  if (q) {
    rows = rows.filter((r) => r.name.toLowerCase().includes(q));
  }

  if (params.section !== "root") {
    const mul = params.sortDir === "asc" ? 1 : -1;
    rows.sort((a, b) => {
      if (params.sortKey === "size") return (a.count - b.count) * mul;
      return a.name.localeCompare(b.name, "zh-CN") * mul;
    });
  }
  return rows;
}

/**
 * 构建当前视图可见的统一条目列表（支持严格目录层级、跨层搜索、标签过滤及多字段排序）。
 */
export function computeVisibleItems(params: ComputeVisibleItemsParams): UnifiedExplorerItem[] {
  const q = params.search.trim().toLowerCase();
  const tag = params.activeTag;
  const isAggregating = Boolean(q || tag);
  let items: UnifiedExplorerItem[] = [];

  if (params.section === "root") {
    if (isAggregating) {
      items = [
        ...params.prompts.map(toUnifiedPrompt),
        ...params.articles.map(toUnifiedArticle),
        ...params.books.map(toUnifiedBook)
      ];
    }
  } else if (params.section === "prompts") {
    items = filterItemsForExplorerFolder(
      params.promptCategories,
      params.prompts,
      params.activePromptFolderId,
      isAggregating
    ).map(toUnifiedPrompt);
  } else if (params.section === "articles") {
    items = filterItemsForExplorerFolder(
      params.articleCategories,
      params.articles,
      params.activeArticleFolderId,
      isAggregating
    ).map(toUnifiedArticle);
  } else if (params.section === "books") {
    items = params.books.map(toUnifiedBook);
  }

  if (tag) {
    items = items.filter((item) => item.tags.includes(tag));
  }
  if (q) {
    items = items.filter((item) => matchesUnifiedSearch(item, q));
  }

  const mul = params.sortDir === "asc" ? 1 : -1;
  items.sort((a, b) => {
    if (params.sortKey === "date") return (a.updatedAt - b.updatedAt) * mul;
    if (params.sortKey === "size") return (a.charCount - b.charCount) * mul;
    if (params.sortKey === "type") return a.typeLabel.localeCompare(b.typeLabel, "zh-CN") * mul;
    return a.title.localeCompare(b.title, "zh-CN") * mul;
  });
  return items;
}

/**
 * 批量删除资料库条目的统一执行器（支持部分失败统计与精确反馈）。
 */
export function deleteExplorerItemsBatch(
  items: readonly UnifiedExplorerItem[],
  deps: {
    deletePrompt: (id: string) => boolean | void;
    deleteArticle: (id: string) => boolean | void;
    deleteBook?: (item: UnifiedExplorerItem) => boolean | void;
    syncEntityRemoved?: (kind: "prompt" | "article", id: string) => void;
  }
): { succeededKeys: string[]; failedCount: number } {
  const succeededKeys: string[] = [];
  let failedCount = 0;

  for (const item of items) {
    try {
      if (item.kind === "prompt") {
        const res = deps.deletePrompt(item.id);
        if (res === false) {
          failedCount += 1;
        } else {
          deps.syncEntityRemoved?.("prompt", item.id);
          succeededKeys.push(item.key);
        }
      } else if (item.kind === "book") {
        const res = deps.deleteBook?.(item);
        if (res === false) {
          failedCount += 1;
        } else {
          succeededKeys.push(item.key);
        }
      } else {
        const res = deps.deleteArticle(item.id);
        if (res === false) {
          failedCount += 1;
        } else {
          deps.syncEntityRemoved?.("article", item.id);
          succeededKeys.push(item.key);
        }
      }
    } catch {
      failedCount += 1;
    }
  }

  return { succeededKeys, failedCount };
}
