import type {
  BookmarkBoardFolder,
  BookmarkBoardLink,
  BookmarkBoardSource,
} from "./board-data";

export interface LauncherCategoryNode {
  id: string;
  parentId?: string;
  title: string;
  path: string;
  depth: number;
  directLinkCount: number;
  totalCount: number;
  children: LauncherCategoryNode[];
  isLooseRoot?: boolean;
}

export interface LauncherSearchResult {
  link: BookmarkBoardLink;
  categoryId: string;
  categoryTitle: string;
  categoryPath: string;
}

export interface DawnSectionGroup {
  id: string;
  title: string;
  path: string;
  isRootGroup: boolean;
  links: BookmarkBoardLink[];
  nestedFolders: BookmarkBoardFolder[];
}

/**
 * Normalize user-entered URLs so bare domains like "github.com" become "https://github.com/".
 * Rejects non-HTTP(S) schemes and embedded credentials.
 */
export function normalizeLauncherUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error("请输入网站地址。");
  }
  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new Error("网址格式不正确，请输入有效的 HTTP(S) 网址。");
  }
  if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password) {
    throw new Error("仅支持不含账号密码的 HTTP(S) 网址。");
  }
  return parsed.href;
}

/**
 * Derive a readable default title when user has not entered one yet.
 */
export function deriveTitleFromUrl(rawUrl: string): string {
  try {
    const parsed = new URL(normalizeLauncherUrl(rawUrl));
    const host = parsed.hostname.replace(/^www\./i, "");
    const firstSegment = parsed.pathname.split("/").filter(Boolean)[0];
    return firstSegment ? `${host} / ${firstSegment}` : host;
  } catch {
    return rawUrl.trim();
  }
}

/**
 * Extract <title> text from an HTML snippet safely without DOM parsing side effects.
 */
export function extractHtmlTitle(html: string): string {
  const match = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  if (!match) return "";
  return match[1]
    .replace(/\s+/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim()
    .slice(0, 100);
}

/**
 * Build recursive category tree from a bookmark source's sections.
 */
export function buildCategoryTree(source: BookmarkBoardSource | undefined): LauncherCategoryNode[] {
  if (!source) return [];

  function convert(folder: BookmarkBoardFolder, depth: number): LauncherCategoryNode {
    const subFolders = folder.items.filter(
      (item): item is BookmarkBoardFolder => item.kind === "folder"
    );
    const directLinks = folder.items.filter((item) => item.kind === "link");
    return {
      id: folder.id,
      parentId: folder.parentId,
      title: folder.title,
      path: folder.path,
      depth,
      directLinkCount: directLinks.length,
      totalCount: folder.count,
      isLooseRoot: folder.id === source!.id,
      children: subFolders.map((child) => convert(child, depth + 1)),
    };
  }

  return source.sections.map((section) => convert(section, 0));
}

/**
 * Flatten category tree into select-friendly options with indentation labels.
 */
export function flattenCategoryOptions(
  nodes: LauncherCategoryNode[]
): Array<{ id: string; title: string; label: string; depth: number; isLooseRoot?: boolean }> {
  const out: Array<{ id: string; title: string; label: string; depth: number; isLooseRoot?: boolean }> = [];
  function walk(list: LauncherCategoryNode[]) {
    for (const node of list) {
      const prefix = node.depth > 0 ? `${"　".repeat(node.depth)}└ ` : "";
      out.push({
        id: node.id,
        title: node.title,
        label: `${prefix}${node.title}`,
        depth: node.depth,
        isLooseRoot: node.isLooseRoot,
      });
      if (node.children.length) walk(node.children);
    }
  }
  walk(nodes);
  return out;
}

/**
 * Filter website bookmarks either within a single category or across all categories in the source.
 */
export function searchLauncherLinks(
  source: BookmarkBoardSource | undefined,
  folders: Map<string, BookmarkBoardFolder>,
  activeCategoryId: string,
  rawQuery: string,
  scope: "category" | "all"
): LauncherSearchResult[] {
  if (!source) return [];
  const query = rawQuery.trim().toLowerCase();

  if (scope === "category") {
    const activeFolder = folders.get(activeCategoryId);
    if (!activeFolder) return [];
    const results: LauncherSearchResult[] = [];
    for (const item of activeFolder.items) {
      if (item.kind !== "link") continue;
      if (
        !query ||
        item.title.toLowerCase().includes(query) ||
        item.url.toLowerCase().includes(query)
      ) {
        results.push({
          link: item,
          categoryId: activeFolder.id,
          categoryTitle: activeFolder.title,
          categoryPath: activeFolder.path,
        });
      }
    }
    return results;
  }

  const results: LauncherSearchResult[] = [];
  const seenLinkIds = new Set<string>();

  function visit(folder: BookmarkBoardFolder) {
    for (const item of folder.items) {
      if (item.kind === "link") {
        if (seenLinkIds.has(item.id)) continue;
        if (
          !query ||
          item.title.toLowerCase().includes(query) ||
          item.url.toLowerCase().includes(query) ||
          folder.title.toLowerCase().includes(query)
        ) {
          seenLinkIds.add(item.id);
          results.push({
            link: item,
            categoryId: folder.id,
            categoryTitle: folder.title,
            categoryPath: folder.path,
          });
        }
      } else {
        visit(item);
      }
    }
  }

  for (const section of source.sections) {
    visit(section);
  }
  return results;
}

/**
 * Project a top-level category folder into Dawn Launcher's stacked section groups
 * (e.g. "电子" -> sections "代码", "视觉", "PCB").
 */
export function buildDawnSectionGroups(
  category: BookmarkBoardFolder | undefined
): DawnSectionGroup[] {
  if (!category) return [];
  const directLinks = category.items.filter(
    (item): item is BookmarkBoardLink => item.kind === "link"
  );
  const subFolders = category.items.filter(
    (item): item is BookmarkBoardFolder => item.kind === "folder"
  );

  const groups: DawnSectionGroup[] = [];
  if (directLinks.length > 0 || subFolders.length === 0) {
    groups.push({
      id: category.id,
      title: subFolders.length > 0 ? "默认" : category.title,
      path: category.path,
      isRootGroup: true,
      links: directLinks,
      nestedFolders: [],
    });
  }

  for (const sub of subFolders) {
    groups.push({
      id: sub.id,
      title: sub.title,
      path: sub.path,
      isRootGroup: false,
      links: sub.items.filter((item): item is BookmarkBoardLink => item.kind === "link"),
      nestedFolders: sub.items.filter(
        (item): item is BookmarkBoardFolder => item.kind === "folder"
      ),
    });
  }
  return groups;
}

/**
 * Group search results back into Dawn section blocks by category.
 */
export function groupSearchResultsAsSections(
  results: LauncherSearchResult[]
): DawnSectionGroup[] {
  const byCategory = new Map<string, DawnSectionGroup>();
  for (const entry of results) {
    let group = byCategory.get(entry.categoryId);
    if (!group) {
      group = {
        id: entry.categoryId,
        title: entry.categoryPath || entry.categoryTitle,
        path: entry.categoryPath,
        isRootGroup: false,
        links: [],
        nestedFolders: [],
      };
      byCategory.set(entry.categoryId, group);
    }
    group.links.push(entry.link);
  }
  return [...byCategory.values()];
}
