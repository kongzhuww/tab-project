import type { GitHubRawRepo } from "../services/github.service";
import type { GitHubUserList } from "./lists-client";
import type { LauncherLink } from "../launcher/icon-source-cache";

export type GitHubSidebarFolderTile = {
  key: string;
  kind: "folder";
  title: string;
  fullTitle: string;
  list: GitHubUserList;
  repos: GitHubRawRepo[];
  children: GitHubSidebarFolderTile[];
  previewRepos: GitHubRawRepo[];
  totalCount: number;
};

export type GitHubSidebarTile =
  | GitHubSidebarFolderTile
  | { key: string; kind: "repo"; title: string; repo: GitHubRawRepo };

export function repositoryShortcut(repo: GitHubRawRepo): LauncherLink {
  return {
    id: repo.full_name,
    title: repo.name,
    url: repo.html_url || `https://github.com/${repo.full_name}`,
    customIcon: repo.owner?.avatar_url || "assets/github-star.svg"
  };
}

const UNGROUPED_SECTION = "未分组";

function parseSidebarHierarchy(name: string): { parentPrefix: string; childName: string } | null {
  if (!name) return null;
  const match = name.match(/^(.+)[/／]([^/／]+)$/);
  if (!match) return null;
  const parentPrefix = match[1].trim();
  const childName = match[2].trim();
  if (!parentPrefix || !childName) return null;
  return { parentPrefix, childName };
}

function createsCycle(
  candidateParentId: string,
  childId: string,
  parentById: ReadonlyMap<string, string>
): boolean {
  let cursor: string | undefined = candidateParentId;
  const visited = new Set<string>();
  while (cursor) {
    if (cursor === childId || visited.has(cursor)) return true;
    visited.add(cursor);
    cursor = parentById.get(cursor);
  }
  return false;
}

function populateFolderSummary(
  node: GitHubSidebarFolderTile,
  rank: ReadonlyMap<string, number>,
  fallbackOrder: number
): void {
  if (node.children.length > 1) {
    node.children.sort((a, b) => (rank.get(a.key) ?? fallbackOrder) - (rank.get(b.key) ?? fallbackOrder));
  }
  const seen = new Set<string>();
  const previewRepos: GitHubRawRepo[] = [];
  for (const repo of node.repos) {
    const id = repo.full_name.toLowerCase();
    if (!seen.has(id) && previewRepos.length < 4) {
      seen.add(id);
      previewRepos.push(repo);
    }
  }
  let childTotalCount = 0;
  for (const child of node.children) {
    populateFolderSummary(child, rank, fallbackOrder);
    childTotalCount += child.totalCount;
    for (const repo of child.previewRepos) {
      const id = repo.full_name.toLowerCase();
      if (!seen.has(id) && previewRepos.length < 4) {
        seen.add(id);
        previewRepos.push(repo);
      }
    }
  }
  node.previewRepos = previewRepos;
  node.totalCount = (node.list.kind === "container" ? 0 : Math.max(node.repos.length, node.list.totalCount)) + childTotalCount;
}

export function findSidebarFolderNode(
  tiles: readonly GitHubSidebarTile[],
  listId: string
): { folder: GitHubSidebarFolderTile; parent: GitHubSidebarFolderTile | null } | null {
  if (!listId) return null;
  function walk(
    nodes: readonly GitHubSidebarTile[],
    parent: GitHubSidebarFolderTile | null
  ): { folder: GitHubSidebarFolderTile; parent: GitHubSidebarFolderTile | null } | null {
    for (const item of nodes) {
      if (item.kind !== "folder") continue;
      if (item.list.id === listId) return { folder: item, parent };
      const nested = walk(item.children, item);
      if (nested) return nested;
    }
    return null;
  }
  return walk(tiles, null);
}

export function buildSidebarTiles(
  repos: readonly GitHubRawRepo[],
  lists: readonly GitHubUserList[],
  memberships: ReadonlyMap<string, string[]>,
  order: readonly string[],
  mode: string = "收藏夹"
): GitHubSidebarTile[] {
  const isUngrouped = mode === UNGROUPED_SECTION;
  const rank = new Map(order.map((key, index) => [key, index]));

  if (isUngrouped) {
    const repoTiles: GitHubSidebarTile[] = [];
    for (const repo of repos) {
      if (!memberships.get(repo.full_name.toLowerCase())?.length) {
        repoTiles.push({ key: `repo:${repo.full_name.toLowerCase()}`, kind: "repo", title: repo.name, repo });
      }
    }
    return repoTiles.sort((a, b) => (rank.get(a.key) ?? order.length) - (rank.get(b.key) ?? order.length));
  }

  const byId = new Map<string, GitHubSidebarFolderTile>();
  const byNameLower = new Map<string, GitHubSidebarFolderTile>();
  const nodes: GitHubSidebarFolderTile[] = lists.map(list => {
    const directRepos = list.kind === "container"
      ? []
      : repos.filter(repo => memberships.get(repo.full_name.toLowerCase())?.includes(list.name));
    const node: GitHubSidebarFolderTile = {
      key: `list:${list.id}`,
      kind: "folder",
      title: list.name,
      fullTitle: list.name,
      list,
      repos: directRepos,
      children: [],
      previewRepos: [],
      totalCount: 0
    };
    byId.set(list.id, node);
    const nameKey = list.name.trim().toLowerCase();
    if (!byNameLower.has(nameKey)) byNameLower.set(nameKey, node);
    return node;
  });

  const parentById = new Map<string, string>();
  const rootFolders: GitHubSidebarFolderTile[] = [];
  for (const node of nodes) {
    let parent: GitHubSidebarFolderTile | undefined;
    if (node.list.parentId && node.list.parentId !== node.list.id) {
      parent = byId.get(node.list.parentId);
    } else if (!node.list.detached) {
      const parsed = parseSidebarHierarchy(node.fullTitle);
      if (parsed) {
        parent = byNameLower.get(parsed.parentPrefix.toLowerCase());
      }
    }
    if (parent && parent !== node && !createsCycle(parent.list.id, node.list.id, parentById)) {
      const parsed = parseSidebarHierarchy(node.fullTitle);
      if (parsed && parsed.parentPrefix.toLowerCase() === parent.fullTitle.trim().toLowerCase()) {
        node.title = parsed.childName;
      }
      parent.children.push(node);
      parentById.set(node.list.id, parent.list.id);
    } else {
      rootFolders.push(node);
    }
  }

  for (const root of rootFolders) {
    populateFolderSummary(root, rank, order.length);
  }

  return rootFolders.sort((a, b) => (rank.get(a.key) ?? order.length) - (rank.get(b.key) ?? order.length));
}

/** Reordering is local presentation only, never a membership change. */
export function reorderSidebarTiles(keys: readonly string[], source: string, target: string): string[] {
  const from = keys.indexOf(source), to = keys.indexOf(target);
  if (from < 0 || to < 0 || from === to) return [...keys];
  const next = [...keys];
  next.splice(from, 1);
  next.splice(to, 0, source);
  return next;
}

export function validateSidebarOrder(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((key): key is string => typeof key === "string" && key.length <= 300 && /^(list|repo):.+/.test(key)))].slice(0, 2000);
}
