/**
 * tab-project 资料库（Prompts / Articles）纯逻辑辅助函数：
 * 统一日期格式化、标签解析、文章摘要截断与本地 JSON 备份读取。
 */
import type { PromptCategory } from "./types";

export function formatBackpackShortDate(ts: number): string {
  if (!ts) return "";
  const d = new Date(ts);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}

export function formatBackpackFullDate(ts?: number): string {
  if (!ts) return "";
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseBackpackTagsInput(raw: string): string[] {
  return String(raw || "")
    .split(/[,，\s]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function excerptArticleContent(content: string, maxLength = 600): string {
  const clean = String(content || "").trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength)}\n…`;
}

export function resolveCategoryName(categories: readonly PromptCategory[], categoryId?: string): string {
  return categories.find((cat) => cat.id === categoryId)?.name || "默认分组";
}

export interface LibraryFolderNode {
  id: string;
  name: string;
  parentId?: string;
  depth: number;
  directCount: number;
  totalCount: number;
  isDefault: boolean;
}

export function getUserCategories(categories: readonly PromptCategory[]): PromptCategory[] {
  return categories.filter((cat) => !cat.isBuiltin && cat.id !== "all" && cat.id !== "starred");
}

export function collectDescendantCategoryIds(categories: readonly PromptCategory[], rootId: string): Set<string> {
  const userCats = getUserCategories(categories);
  const visited = new Set<string>([rootId]);
  const queue = [rootId];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const cat of userCats) {
      if (cat.parentId === current && !visited.has(cat.id)) {
        visited.add(cat.id);
        queue.push(cat.id);
      }
    }
  }
  return visited;
}

/**
 * 严格目录层级过滤：
 * - 未聚合（常规浏览）时，根目录（folderId === null）仅展示文件夹，不把子文件夹条目拉平到根层级；
 *   进入具体文件夹后，也只展示直接归属于该文件夹的条目。
 * - 聚合模式（搜索或按标签筛选）时，允许跨当前目录及全部子文件夹递归匹配。
 */
export function filterItemsForExplorerFolder<T extends { category?: string }>(
  categories: readonly PromptCategory[],
  items: readonly T[],
  folderId: string | null,
  includeDescendants: boolean
): T[] {
  const userCats = getUserCategories(categories);
  const validCatIds = new Set(userCats.map((c) => c.id));
  if (!folderId) {
    return includeDescendants
      ? [...items]
      : items.filter((item) => !item.category || item.category === "all");
  }
  const matchSet = includeDescendants ? collectDescendantCategoryIds(userCats, folderId) : null;
  return items.filter((item) => {
    if (!item.category || item.category === "all") return false;
    const effectiveCat = validCatIds.has(item.category) ? item.category : "default";
    return effectiveCat === folderId || Boolean(matchSet?.has(effectiveCat));
  });
}

export function buildLibraryFolderTree(
  categories: readonly PromptCategory[],
  items: ReadonlyArray<{ category?: string }>
): LibraryFolderNode[] {
  const userCats = getUserCategories(categories);
  const idSet = new Set(userCats.map((c) => c.id));
  const directCountMap = new Map<string, number>();
  for (const item of items) {
    if (!item.category || item.category === "all") continue;
    const catId = idSet.has(item.category) ? item.category : "default";
    directCountMap.set(catId, (directCountMap.get(catId) || 0) + 1);
  }

  const childrenMap = new Map<string, PromptCategory[]>();
  for (const cat of userCats) {
    const parentKey = cat.parentId && idSet.has(cat.parentId) && cat.parentId !== cat.id ? cat.parentId : "";
    const bucket = childrenMap.get(parentKey) || [];
    bucket.push(cat);
    childrenMap.set(parentKey, bucket);
  }

  const result: LibraryFolderNode[] = [];
  const visited = new Set<string>();
  const walk = (parentKey: string, depth: number) => {
    const siblings = childrenMap.get(parentKey) || [];
    for (const cat of siblings) {
      if (visited.has(cat.id)) continue;
      visited.add(cat.id);
      const descendants = collectDescendantCategoryIds(userCats, cat.id);
      let totalCount = 0;
      for (const descId of descendants) {
        totalCount += directCountMap.get(descId) || 0;
      }
      result.push({
        id: cat.id,
        name: cat.name,
        parentId: parentKey || undefined,
        depth,
        directCount: directCountMap.get(cat.id) || 0,
        totalCount,
        isDefault: cat.id === "default"
      });
      walk(cat.id, depth + 1);
    }
  };
  walk("", 0);
  return result;
}

export function buildCategoryTrail(
  categories: readonly PromptCategory[],
  folderId: string | null
): Array<{ id: string; name: string }> {
  if (!folderId) return [];
  const userCats = getUserCategories(categories);
  const map = new Map(userCats.map((c) => [c.id, c]));
  const trail: Array<{ id: string; name: string }> = [];
  const seen = new Set<string>();
  let cur = map.get(folderId);
  while (cur && !seen.has(cur.id)) {
    seen.add(cur.id);
    trail.unshift({ id: cur.id, name: cur.name });
    cur = cur.parentId ? map.get(cur.parentId) : undefined;
  }
  return trail;
}

export function formatExplorerDateTime(ts?: number): string {
  if (!ts || !Number.isFinite(ts) || ts <= 0) return "—";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "—";
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${hh}:${mm}`;
}

export function formatTextCharSize(content?: string): string {
  const len = String(content || "").trim().length;
  if (len <= 0) return "0 字";
  if (len >= 10000) return `${(len / 10000).toFixed(1)} 万字`;
  if (len >= 1000) return `${(len / 1000).toFixed(1)} 千字`;
  return `${len} 字`;
}

export function readTextBackupFile(event: Event, onLoaded: (text: string) => void): void {
  const input = event.target as HTMLInputElement | null;
  const file = input?.files?.[0];
  if (!file || typeof FileReader === "undefined") return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const text = typeof e.target?.result === "string" ? e.target.result : "";
    if (text) onLoaded(text);
    if (input) input.value = "";
  };
  reader.readAsText(file);
}
