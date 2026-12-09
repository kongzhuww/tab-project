import type { BookmarkBoardFolder, BookmarkBoardLink, BookmarkBoardProjection } from "../bookmarks/board-data";
import type { LauncherLink } from "../launcher/icon-source-cache";
import type { GitHubRawRepo } from "../services/github.service";
import { parseFolderHierarchy } from "./github-stars-helpers";
import type { GitHubUserList } from "./lists-client";
import { repositoryShortcut } from "./sidebar-tiles";

export const GH_DAWN_SOURCE_ID = "__gh_source__";
export const GH_DAWN_UNGROUPED_ID = "__gh_ungrouped__";
export const GH_DAWN_SECTION_PREFIX = "__gh_sec__:";
export const GH_UNGROUPED_SECTION = "未分组";

export interface GitHubDawnProjectionResult {
  projection: BookmarkBoardProjection;
  fullTitleById: Map<string, string>;
  sectionNameById: Map<string, string>;
  linkMetaById: Map<string, { fullName: string; listId: string }>;
}

export interface HomeGitHubFolderNode {
  key: string;
  kind: "folder";
  title: string;
  fullTitle: string;
  list: GitHubUserList;
  repos: GitHubRawRepo[];
  children: HomeGitHubFolderNode[];
  preview: LauncherLink[];
  count: number;
}

export interface HomeGitHubRepoTile {
  key: string;
  kind: "repo";
  title: string;
  repo: GitHubRawRepo;
}

export type HomeGitHubRootTile = HomeGitHubFolderNode | HomeGitHubRepoTile;

export interface HomeGitHubFolderTree {
  rootTiles: HomeGitHubRootTile[];
  foldersById: Map<string, HomeGitHubFolderNode>;
  parentById: Map<string, string>;
}

/**
 * Builds the strict root tile tree for a GitHub Home section:
 * - 「未分组」section: ONLY ungrouped repos (never folders)
 * - Custom sections (「默认」「具身智能」...): ONLY top-level folders of that section (never ungrouped repos)
 */
export function buildHomeGitHubFolderTree(
  repos: readonly GitHubRawRepo[],
  lists: readonly GitHubUserList[],
  memberships: ReadonlyMap<string, string[]>,
  order: readonly string[],
  activeSection?: string
): HomeGitHubFolderTree {
  const currentSec = activeSection || "默认";
  const foldersById = new Map<string, HomeGitHubFolderNode>();
  const parentById = new Map<string, string>();
  const rank = new Map(order.map((key, index) => [key, index]));

  if (currentSec === GH_UNGROUPED_SECTION) {
    const repoTiles: HomeGitHubRootTile[] = [];
    for (const repo of repos) {
      if (!memberships.get(repo.full_name.toLowerCase())?.length) {
        repoTiles.push({
          key: `repo:${repo.full_name.toLowerCase()}`,
          kind: "repo",
          title: repo.name,
          repo,
        });
      }
    }
    repoTiles.sort((a, b) => (rank.get(a.key) ?? order.length) - (rank.get(b.key) ?? order.length));
    return { rootTiles: repoTiles, foldersById, parentById };
  }

  const filteredLists = lists.filter((list) => (list.section || "默认") === currentSec);
  const byNameLower = new Map<string, HomeGitHubFolderNode>();
  const nodes: HomeGitHubFolderNode[] = [];

  for (const list of filteredLists) {
    const directRepos = repos.filter((repo) =>
      memberships.get(repo.full_name.toLowerCase())?.includes(list.name)
    );
    const node: HomeGitHubFolderNode = {
      key: `list:${list.id}`,
      kind: "folder",
      title: list.name,
      fullTitle: list.name,
      list,
      repos: directRepos,
      children: [],
      preview: [],
      count: 0,
    };
    nodes.push(node);
    foldersById.set(list.id, node);
    const nameKey = list.name.trim().toLowerCase();
    if (!byNameLower.has(nameKey)) byNameLower.set(nameKey, node);
  }

  const rootFolders: HomeGitHubFolderNode[] = [];
  for (const node of nodes) {
    const parsed = parseFolderHierarchy(node.fullTitle);
    const parent = parsed ? byNameLower.get(parsed.parentPrefix.toLowerCase()) : undefined;
    if (parent && parent !== node && !createsCycle(parent.list.id, node.list.id, parentById)) {
      node.title = parsed!.childName;
      parent.children.push(node);
      parentById.set(node.list.id, parent.list.id);
    } else {
      rootFolders.push(node);
    }
  }

  for (const root of rootFolders) {
    populateSummary(root);
  }

  const rootTiles: HomeGitHubRootTile[] = [...rootFolders];
  rootTiles.sort((a, b) => (rank.get(a.key) ?? order.length) - (rank.get(b.key) ?? order.length));
  return { rootTiles, foldersById, parentById };
}

function createsCycle(candidateParentId: string, childId: string, parentById: Map<string, string>): boolean {
  let cursor: string | undefined = candidateParentId;
  while (cursor) {
    if (cursor === childId) return true;
    cursor = parentById.get(cursor);
  }
  return false;
}

function populateSummary(node: HomeGitHubFolderNode): void {
  const seen = new Set<string>();
  const preview: LauncherLink[] = [];
  for (const repo of node.repos) {
    const id = repo.full_name.toLowerCase();
    if (!seen.has(id) && preview.length < 4) {
      seen.add(id);
      preview.push(repositoryShortcut(repo));
    }
  }
  let childCount = 0;
  for (const child of node.children) {
    populateSummary(child);
    childCount += child.count;
    for (const link of child.preview) {
      const id = String(link.id ?? link.url).toLowerCase();
      if (!seen.has(id) && preview.length < 4) {
        seen.add(id);
        preview.push(link);
      }
    }
  }
  node.preview = preview;
  node.count = Math.max(node.repos.length, node.list.totalCount) + childCount;
}

function repoToBoardLink(repo: GitHubRawRepo, parentId: string): BookmarkBoardLink {
  const shortcut = repositoryShortcut(repo);
  return {
    kind: "link",
    id: `${parentId}::${repo.full_name.toLowerCase()}`,
    parentId,
    title: shortcut.title,
    url: shortcut.url,
    customIcon: shortcut.customIcon,
  };
}

/** Projects GitHub sections + default Ungrouped partition + nested folders into Dawn Launch structure. */
export function buildGitHubDawnProjection(
  repos: readonly GitHubRawRepo[],
  lists: readonly GitHubUserList[],
  memberships: ReadonlyMap<string, string[]>,
  sectionsList: readonly string[]
): GitHubDawnProjectionResult {
  const folders = new Map<string, BookmarkBoardFolder>();
  const fullTitleById = new Map<string, string>();
  const sectionNameById = new Map<string, string>();
  const linkMetaById = new Map<string, { fullName: string; listId: string }>();

  function toBoardFolder(node: HomeGitHubFolderNode, parentId: string): BookmarkBoardFolder {
    fullTitleById.set(node.list.id, node.fullTitle);
    const childFolders = node.children.map((child) => toBoardFolder(child, node.list.id));
    const directLinks = node.repos.map((repo) => {
      const link = repoToBoardLink(repo, node.list.id);
      linkMetaById.set(link.id, { fullName: repo.full_name, listId: node.list.id });
      return link;
    });
    const folder: BookmarkBoardFolder = {
      kind: "folder",
      id: node.list.id,
      parentId,
      title: node.title,
      path: node.fullTitle.replace(/[/／]/g, " / "),
      // 文件夹内部严格排序：子文件夹置前，随后为直接归属仓库（不拉平子文件夹仓库）
      items: [...childFolders, ...directLinks],
      preview: node.preview,
      count: node.count,
    };
    folders.set(folder.id, folder);
    return folder;
  }

  const ungroupedLinks: BookmarkBoardLink[] = [];
  for (const repo of repos) {
    if (!memberships.get(repo.full_name.toLowerCase())?.length) {
      const link = repoToBoardLink(repo, GH_DAWN_UNGROUPED_ID);
      linkMetaById.set(link.id, { fullName: repo.full_name, listId: GH_DAWN_UNGROUPED_ID });
      ungroupedLinks.push(link);
    }
  }

  const ungroupedFolder: BookmarkBoardFolder = {
    kind: "folder",
    id: GH_DAWN_UNGROUPED_ID,
    parentId: GH_DAWN_SOURCE_ID,
    title: "未分组",
    path: "未分组",
    items: ungroupedLinks,
    preview: ungroupedLinks.slice(0, 9),
    count: ungroupedLinks.length,
  };
  folders.set(ungroupedFolder.id, ungroupedFolder);

  const partitions: BookmarkBoardFolder[] = [];
  const rawUserSections = sectionsList
    .map((s) => s.trim())
    .filter((s) => Boolean(s) && s !== "未分组");
  const normalizedSections = [
    "未分组",
    ...(rawUserSections.length ? [...new Set(rawUserSections)] : ["默认"]),
  ];

  for (const sec of normalizedSections) {
    if (sec === "未分组") {
      partitions.push(ungroupedFolder);
      continue;
    }
    const secId = `${GH_DAWN_SECTION_PREFIX}${sec}`;
    sectionNameById.set(secId, sec);
    const tree = buildHomeGitHubFolderTree(repos, lists, memberships, [], sec);
    const rootFolderNodes = tree.rootTiles.filter(
      (tile): tile is HomeGitHubFolderNode => tile.kind === "folder"
    );
    const items = rootFolderNodes.map((node) => toBoardFolder(node, secId));
    const secFolder: BookmarkBoardFolder = {
      kind: "folder",
      id: secId,
      parentId: GH_DAWN_SOURCE_ID,
      title: sec,
      path: sec,
      items,
      preview: rootFolderNodes.flatMap((n) => n.preview).slice(0, 9),
      count: rootFolderNodes.reduce((sum, n) => sum + n.count, 0),
    };
    folders.set(secId, secFolder);
    partitions.push(secFolder);
  }

  return {
    projection: {
      sources: [{ id: GH_DAWN_SOURCE_ID, title: "GitHub 星标", sections: partitions }],
      folders,
    },
    fullTitleById,
    sectionNameById,
    linkMetaById,
  };
}
