import { extractVariables } from "../utils";
import { formatTextCharSize } from "../backpack-helpers";
import type {
  BookAssetLike,
  PromptItem,
  SavedArticleItem,
  UnifiedExplorerItem
} from "../types";

/**
 * 将书籍资产记录转换为资源管理器统一条目模型。
 */
export function toUnifiedBook<T extends BookAssetLike>(book: T): UnifiedExplorerItem {
  const notesText = book.items.map((i) => `${i.title} ${i.url} ${i.note}`).join("\n");
  return {
    key: `book:${book.id}`,
    kind: "book",
    id: book.id,
    title: book.title,
    content: notesText,
    description: `${book.items.length} 个串联网站`,
    category: "books",
    tags: [],
    pinned: false,
    updatedAt: book.updatedAt || 0,
    charCount: book.items.length,
    sizeText: `${book.items.length} 项`,
    typeLabel: "书籍",
    variables: [],
    rawBook: book
  };
}

/**
 * 将提示词条目转换为资源管理器统一条目模型。
 */
export function toUnifiedPrompt(item: PromptItem): UnifiedExplorerItem {
  const vars = extractVariables(item.content);
  const text = String(item.content || "");
  return {
    key: `prompt:${item.id}`,
    kind: "prompt",
    id: item.id,
    title: item.title,
    content: text,
    description: item.description || "",
    category: item.category || "default",
    tags: Array.isArray(item.tags) ? item.tags : [],
    pinned: Boolean(item.pinned),
    updatedAt: item.updatedAt || item.createdAt || 0,
    charCount: text.trim().length,
    sizeText: formatTextCharSize(text),
    typeLabel: vars.length > 0 ? `提示词模板 (${vars.length} 变量)` : "提示词",
    variables: vars,
    rawPrompt: item
  };
}

/**
 * 将文章条目转换为资源管理器统一条目模型。
 */
export function toUnifiedArticle(item: SavedArticleItem): UnifiedExplorerItem {
  const text = String(item.content || "");
  return {
    key: `article:${item.id}`,
    kind: "article",
    id: item.id,
    title: item.title,
    content: text,
    description: item.description || "",
    category: item.category || "default",
    tags: Array.isArray(item.tags) ? item.tags : [],
    pinned: Boolean(item.pinned),
    updatedAt: item.updatedAt || item.createdAt || 0,
    charCount: text.trim().length,
    sizeText: formatTextCharSize(text),
    typeLabel: item.sourceName ? `文章 · ${item.sourceName}` : "文章",
    variables: [],
    sourceName: item.sourceName || "",
    url: item.url || "",
    rawArticle: item
  };
}

/**
 * 生成卡片视图的纯文本摘要预览。
 */
export function getUnifiedItemExcerpt(item: Pick<UnifiedExplorerItem, "description" | "content">): string {
  const raw = (item.description || item.content || "").replace(/\s+/g, " ").trim();
  if (!raw) return "暂无内容";
  return raw.length > 72 ? `${raw.slice(0, 72)}…` : raw;
}
