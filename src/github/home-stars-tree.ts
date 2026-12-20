import type { BookmarkBoardFolder, BookmarkBoardLink, BookmarkBoardProjection } from "../bookmarks/board-data";
import type { LauncherLink } from "../launcher/icon-source-cache";
import type { GitHubRawRepo } from "../services/github.service";
import type { GitHubUserList } from "./lists-client";
import { buildGitHubGroupTree, type GitHubGroupTreeNode } from "./local-star-groups";
import { repositoryShortcut } from "./sidebar-tiles";

export const GH_BOARD_SOURCE_ID = "__gh_source__";
export const GH_BOARD_GROUPED_ID = "__gh_grouped__";
export const GH_BOARD_UNGROUPED_ID = "__gh_ungrouped__";
export const GH_UNGROUPED_SECTION = "未分组";
export const GH_GROUPED_SECTION = "收藏夹";

export interface GitHubBoardProjectionResult {
  projection: BookmarkBoardProjection;
  fullTitleById: Map<string, string>;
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
 * Builds the root tile tree for the GitHub Home board:
 * - 「未分组」tab: ONLY ungrouped repos (never folders)
 * - 「收藏夹」tab: unified top-level folders & directory containers with nested children
 */
export function buildHomeGitHubFolderTree(
  repos: readonly GitHubRawRepo[],
  lists: readonly GitHubUserList[],
  memberships: ReadonlyMap<string, string[]>,
  order: readonly string[],
  mode: string = GH_GROUPED_SECTION
): HomeGitHubFolderTree {
  const foldersById = new Map<string, HomeGitHubFolderNode>();
  const parentById = new Map<string, string>();
  const rank = new Map(order.map((key, index) => [key, index]));

  if (mode === GH_UNGROUPED_SECTION || mode === GH_BOARD_UNGROUPED_ID) {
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

  const groupTree = buildGitHubGroupTree(lists);

  const convert = (treeNode: GitHubGroupTreeNode<GitHubUserList>, parentId?: string): HomeGitHubFolderNode => {
    const list = treeNode.item;
    const isContainer = treeNode.isContainer;
    const directRepos = isContainer
      ? []
      : repos.filter((repo) => memberships.get(repo.full_name.toLowerCase())?.includes(list.name));
    if (parentId) parentById.set(list.id, parentId);
    const node: HomeGitHubFolderNode = {
      key: `list:${list.id}`,
      kind: "folder",
      title: treeNode.displayName,
      fullTitle: list.name,
      list,
      repos: directRepos,
      children: [],
      preview: [],
      count: 0,
    };
    foldersById.set(list.id, node);
    node.children = treeNode.children.map((child) => convert(child, list.id));
    return node;
  };

  const rootFolders = groupTree.map((root) => convert(root));
  for (const root of rootFolders) {
    populateSummary(root);
  }

  const rootTiles: HomeGitHubRootTile[] = [...rootFolders];
  rootTiles.sort((a, b) => (rank.get(a.key) ?? order.length) - (rank.get(b.key) ?? order.length));
  return { rootTiles, foldersById, parentById };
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
  node.count =
    (node.list.kind === "container" ? 0 : Math.max(node.repos.length, node.list.totalCount)) + childCount;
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

/**
 * Projects GitHub into BookmarkBoard-aligned structure:
 * - First fixed tab: 「默认」 (renamable default bucket for ungrouped stars)
 * - Following tabs: all top-level folders / directory containers (movable & creatable)
 * - Inside each tab: direct repos + nested subfolders
 */
export function buildGitHubBoardProjection(
  repos: readonly GitHubRawRepo[],
  lists: readonly GitHubUserList[],
  memberships: ReadonlyMap<string, string[]>,
  defaultFolderName: string = "默认"
): GitHubBoardProjectionResult {
  const folders = new Map<string, BookmarkBoardFolder>();
  const fullTitleById = new Map<string, string>();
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
      // 文件夹内部严格排序：子文件夹置前，随后为直接归属仓库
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
      const link = repoToBoardLink(repo, GH_BOARD_UNGROUPED_ID);
      linkMetaById.set(link.id, { fullName: repo.full_name, listId: GH_BOARD_UNGROUPED_ID });
      ungroupedLinks.push(link);
    }
  }
  const cleanDefaultName = defaultFolderName.trim() || "默认";
  fullTitleById.set(GH_BOARD_UNGROUPED_ID, cleanDefaultName);
  const ungroupedFolder: BookmarkBoardFolder = {
    kind: "folder",
    id: GH_BOARD_UNGROUPED_ID,
    parentId: GH_BOARD_SOURCE_ID,
    title: cleanDefaultName,
    path: cleanDefaultName,
    items: ungroupedLinks,
    preview: ungroupedLinks.slice(0, 9),
    count: ungroupedLinks.length,
  };
  folders.set(ungroupedFolder.id, ungroupedFolder);

  const groupedTree = buildHomeGitHubFolderTree(repos, lists, memberships, [], GH_GROUPED_SECTION);
  const rootFolderNodes = groupedTree.rootTiles.filter(
    (tile): tile is HomeGitHubFolderNode => tile.kind === "folder"
  );
  const topFolders = rootFolderNodes.map((node) => toBoardFolder(node, GH_BOARD_SOURCE_ID));

  return {
    projection: {
      sources: [{ id: GH_BOARD_SOURCE_ID, title: "GitHub 星标", sections: [ungroupedFolder, ...topFolders] }],
      folders,
    },
    fullTitleById,
    linkMetaById,
  };
}
