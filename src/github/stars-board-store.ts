/**
 * Star Repositories Board Store
 * Star 收藏看板响应式数据模型（统一单树，无大分区）
 * - UNGROUPED_FOLDER_KEY ("__uncat__") 表示「未分组」视图
 * - null 表示「全部已分组」视图
 * - 其余字符串表示选中某个本地收藏夹名
 */

import { reactive } from "vue";
import { gitHubService, type GitHubRawRepo } from "../services/github.service";
import { starBoardData, getStarBoardRepoFolders } from "./stars-board-data";
import { resolveGitHubGroupParentMap } from "./local-star-groups";
import { notifications } from "../sdk/notifications";

export const UNGROUPED_FOLDER_KEY = "__uncat__";
export type StarBoardSortMode = "updated" | "stars" | "name";

interface StarBoardState {
  uncatPage: number;
  pageSize: number;
  /** 当前在左侧文件夹树中选中的视图：UNGROUPED_FOLDER_KEY = 未分组，null = 全部已分组，其余为本地收藏夹名 */
  selectedFolder: string | null;
  /** 排序模式：最近更新 / 最多 Star / 仓库名称 */
  sortMode: StarBoardSortMode;
  /** 语言筛选（空字符串表示全部语言） */
  languageFilter: string;
  /** 是否处于“点击左侧目标收藏夹移入”的拾取模式（对齐 B站 isTargetPickMode） */
  isTargetPickMode: boolean;
  /** 单条移动模式下的目标仓库 full_name（空字符串表示批量移动） */
  movingRepoFullName: string;
  /** 单条移动模式下的原收藏夹名（若来自具体收藏夹则移出原收藏夹） */
  movingFromList: string | null;
}

export const starBoardState = reactive<StarBoardState>({
  uncatPage: 1,
  pageSize: 10,
  selectedFolder: UNGROUPED_FOLDER_KEY,
  sortMode: "updated",
  languageFilter: "",
  isTargetPickMode: false,
  movingRepoFullName: "",
  movingFromList: null
});

function parseRepoUpdatedAt(raw: unknown): number {
  if (typeof raw !== "string" || !raw) return Number.NEGATIVE_INFINITY;
  const ts = Date.parse(raw);
  return Number.isFinite(ts) ? ts : Number.NEGATIVE_INFINITY;
}

function sortRepos(repos: readonly GitHubRawRepo[], mode: StarBoardSortMode): GitHubRawRepo[] {
  if (repos.length <= 1) return [...repos];
  if (mode === "stars") {
    return [...repos].sort(
      (a, b) => (b.stargazers_count ?? 0) - (a.stargazers_count ?? 0) ||
        parseRepoUpdatedAt(b.updated_at) - parseRepoUpdatedAt(a.updated_at)
    );
  }
  if (mode === "name") {
    return [...repos].sort((a, b) => a.full_name.localeCompare(b.full_name));
  }
  return [...repos].sort((a, b) => parseRepoUpdatedAt(b.updated_at) - parseRepoUpdatedAt(a.updated_at));
}

function filterByLanguage(repos: readonly GitHubRawRepo[], language: string): GitHubRawRepo[] {
  if (!language) return [...repos];
  return repos.filter((r) => (r.language || "") === language);
}

export class StarBoardController {
  private static instance: StarBoardController;

  public static getInstance(): StarBoardController {
    if (!StarBoardController.instance) {
      StarBoardController.instance = new StarBoardController();
    }
    return StarBoardController.instance;
  }

  public nextUncatPage(): void {
    if (this.uncatPage < this.uncatTotalPages) {
      starBoardState.uncatPage++;
    }
  }

  public prevUncatPage(): void {
    if (starBoardState.uncatPage > 1) {
      starBoardState.uncatPage--;
    }
  }

  public setUncatPage(page: number): void {
    const clamped = Math.max(1, Math.min(page, this.uncatTotalPages));
    starBoardState.uncatPage = clamped;
  }

  public get uncatPage(): number {
    return starBoardState.uncatPage;
  }

  public get uncatTotalPages(): number {
    const total = this.filteredUncatRepos.length;
    return Math.max(1, Math.ceil(total / starBoardState.pageSize));
  }

  public setSortMode(mode: StarBoardSortMode): void {
    starBoardState.sortMode = mode;
    starBoardState.uncatPage = 1;
  }

  public setLanguageFilter(language: string): void {
    starBoardState.languageFilter = language;
    starBoardState.uncatPage = 1;
  }

  public get availableLanguages(): Array<{ name: string; count: number }> {
    const counts = new Map<string, number>();
    for (const repo of starBoardData.repos) {
      const lang = typeof repo.language === "string" ? repo.language.trim() : "";
      if (!lang) continue;
      counts.set(lang, (counts.get(lang) || 0) + 1);
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([name, count]) => ({ name, count }));
  }

  /**
   * 未分类的所有 Star 仓库（带搜索/语言过滤；全量加载或非默认排序时按所选方式排序）
   */
  public get filteredUncatRepos(): GitHubRawRepo[] {
    const q = starBoardData.searchQuery.trim().toLowerCase();
    const lang = starBoardState.languageFilter;
    const list = starBoardData.repos.filter(r => getStarBoardRepoFolders(r.full_name).length === 0);
    const searched = !q
      ? list
      : list.filter(r =>
          r.full_name.toLowerCase().includes(q) ||
          (r.description && r.description.toLowerCase().includes(q)) ||
          (r.language && r.language.toLowerCase().includes(q)) ||
          (r.topics && r.topics.some(t => t.toLowerCase().includes(q)))
        );
    const filtered = filterByLanguage(searched, lang);
    if (starBoardData.pagedByServer && !q && !lang && starBoardState.sortMode === "updated") {
      return filtered;
    }
    return sortRepos(filtered, starBoardState.sortMode);
  }

  /**
   * 当前页切片的未分类 Star 仓库
   */
  public get pagedUncatRepos(): GitHubRawRepo[] {
    const all = this.filteredUncatRepos;
    const page = Math.min(starBoardState.uncatPage, this.uncatTotalPages);
    const start = (page - 1) * starBoardState.pageSize;
    return all.slice(start, start + starBoardState.pageSize);
  }

  /**
   * 全部可容纳仓库的本地收藏夹列表（排除纯目录容器）
   */
  public get lists() {
    return starBoardData.lists.filter(l => l.kind !== "container");
  }

  /**
   * 全部树节点（含纯目录容器与收藏夹）
   */
  public get allListNodes() {
    return starBoardData.lists;
  }

  public get selectedFolder(): string | null {
    return starBoardState.selectedFolder;
  }

  public selectFolder(folderName: string | null): void {
    starBoardState.selectedFolder = folderName;
  }

  public startTargetPickMode(repoFullName?: string, fromList: string | null = null): void {
    if (repoFullName) {
      starBoardState.isTargetPickMode = true;
      starBoardState.movingRepoFullName = repoFullName;
      starBoardState.movingFromList = fromList;
      notifications.show({
        appType: "github",
        appName: "GitHub 收藏",
        title: "选择目标收藏夹",
        message: `请点击左侧收藏夹，将「${repoFullName}」移动过去（按 Esc 取消）`,
        duration: 3200,
        history: false
      });
      return;
    }
    const count = starBoardData.selectedRepos.size;
    if (!count) return;
    starBoardState.isTargetPickMode = true;
    starBoardState.movingRepoFullName = "";
    starBoardState.movingFromList = null;
    notifications.show({
      appType: "github",
      appName: "GitHub 收藏",
      title: "选择目标收藏夹",
      message: `请点击左侧目标收藏夹，将选中的 ${count} 个仓库移入（按 Esc 取消）`,
      duration: 3200,
      history: false
    });
  }

  public cancelTargetPickMode(silent = false): void {
    if (!starBoardState.isTargetPickMode) return;
    starBoardState.isTargetPickMode = false;
    starBoardState.movingRepoFullName = "";
    starBoardState.movingFromList = null;
    if (!silent) {
      notifications.show({
        appType: "github",
        appName: "GitHub 收藏",
        title: "已取消",
        message: "已退出目标选择模式",
        duration: 1800,
        history: false
      });
    }
  }

  public async pickTargetFolder(targetFolderName: string): Promise<boolean> {
    if (!starBoardState.isTargetPickMode) return false;
    const target = this.lists.find(l => l.name === targetFolderName);
    if (!target) {
      notifications.show({
        appType: "github",
        appName: "GitHub 收藏",
        title: "无法移入",
        message: "请选择具体的收藏夹（纯目录分组不能直接放入仓库）",
        level: "error",
        duration: 2400,
        history: false
      });
      return false;
    }

    const movingRepo = starBoardState.movingRepoFullName;
    const fromList = starBoardState.movingFromList;
    if (movingRepo && fromList === target.name) {
      notifications.show({
        appType: "github",
        appName: "GitHub 收藏",
        title: "提示",
        message: "所选仓库已在当前收藏夹中，请选择其他收藏夹",
        level: "error",
        duration: 2400,
        history: false
      });
      return false;
    }

    starBoardState.isTargetPickMode = false;
    starBoardState.movingRepoFullName = "";
    starBoardState.movingFromList = null;

    if (movingRepo) {
      await this.moveRepoToList(movingRepo, target.name, fromList);
      return true;
    }

    const ok = await gitHubService.batchMoveToFolder(target.name);
    if (ok) {
      gitHubService.toggleBatchMode(false);
    }
    return ok;
  }

  private matchesSearchQuery(repo: GitHubRawRepo, query: string): boolean {
    if (!query) return true;
    return (
      repo.full_name.toLowerCase().includes(query) ||
      Boolean(repo.description && repo.description.toLowerCase().includes(query)) ||
      Boolean(repo.language && repo.language.toLowerCase().includes(query)) ||
      Boolean(repo.topics && repo.topics.some(t => t.toLowerCase().includes(query)))
    );
  }

  /**
   * 获取指定父分组的直接子收藏夹（不含纯目录容器）
   */
  public getChildLists(parentName: string) {
    const parentNode = starBoardData.lists.find(
      l => l.name.trim().toLowerCase() === parentName.trim().toLowerCase()
    );
    if (!parentNode) return [];
    const parentById = resolveGitHubGroupParentMap(starBoardData.lists);
    return starBoardData.lists.filter(
      l => l.kind !== "container" && parentById.get(l.id) === parentNode.id
    );
  }

  /**
   * 判断某分组是否存在父分组
   */
  public getParentFolderName(name: string): string | null {
    const node = starBoardData.lists.find(
      l => l.name.trim().toLowerCase() === name.trim().toLowerCase()
    );
    if (!node) return null;
    const parentById = resolveGitHubGroupParentMap(starBoardData.lists);
    const parentId = parentById.get(node.id);
    if (!parentId) return null;
    return starBoardData.lists.find(l => l.id === parentId)?.name || null;
  }

  /**
   * 顶层收藏夹列表
   */
  public getTopLevelLists() {
    const parentById = resolveGitHubGroupParentMap(starBoardData.lists);
    return this.lists.filter(l => !parentById.has(l.id));
  }

  /**
   * 收集某分组及其所有后代子分组名称
   */
  public collectFolderBranchNames(rootName: string): string[] {
    const rootNode = starBoardData.lists.find(
      l => l.name.trim().toLowerCase() === rootName.trim().toLowerCase()
    );
    if (!rootNode) return [rootName];
    const parentById = resolveGitHubGroupParentMap(starBoardData.lists);
    const result: string[] = [];
    const visited = new Set<string>();
    const queue = [rootNode.id];
    while (queue.length) {
      const curId = queue.shift()!;
      if (visited.has(curId)) continue;
      visited.add(curId);
      const node = starBoardData.lists.find(l => l.id === curId);
      if (node && node.kind !== "container") {
        result.push(node.name);
      }
      for (const [childId, pId] of parentById.entries()) {
        if (pId === curId && !visited.has(childId)) {
          queue.push(childId);
        }
      }
    }
    return result.length ? result : [rootName];
  }

  /**
   * 获取归属于指定收藏夹的 Star 仓库（带搜索过滤，按更新时间倒序）
   */
  public getReposForList(listName: string): GitHubRawRepo[] {
    const q = starBoardData.searchQuery.trim().toLowerCase();
    const list = starBoardData.repos.filter(r => getStarBoardRepoFolders(r.full_name).includes(listName));
    const searched = !q ? list : list.filter(r => this.matchesSearchQuery(r, q));
    return sortRepos(filterByLanguage(searched, starBoardState.languageFilter), starBoardState.sortMode);
  }

  /**
   * 获取归属于指定分组（可选包含其所有后代子分组）的去重仓库列表
   */
  public getReposForListTree(listName: string, includeDescendants = true): GitHubRawRepo[] {
    const names = includeDescendants ? this.collectFolderBranchNames(listName) : [listName];
    const nameSet = new Set(names);
    const q = starBoardData.searchQuery.trim().toLowerCase();
    const list = starBoardData.repos.filter(r => {
      const folders = getStarBoardRepoFolders(r.full_name);
      return folders.some(f => nameSet.has(f));
    });
    const searched = !q ? list : list.filter(r => this.matchesSearchQuery(r, q));
    return sortRepos(filterByLanguage(searched, starBoardState.languageFilter), starBoardState.sortMode);
  }

  /**
   * 获取全部已分组仓库（去重、带搜索/语言过滤与排序）
   */
  public getReposForAllGrouped(): GitHubRawRepo[] {
    const listNames = new Set(this.lists.map(l => l.name));
    if (!listNames.size) return [];
    const q = starBoardData.searchQuery.trim().toLowerCase();
    const list = starBoardData.repos.filter(r => {
      const folders = getStarBoardRepoFolders(r.full_name);
      return folders.some(f => listNames.has(f));
    });
    const searched = !q ? list : list.filter(r => this.matchesSearchQuery(r, q));
    return sortRepos(filterByLanguage(searched, starBoardState.languageFilter), starBoardState.sortMode);
  }

  /** @deprecated Keep alias for callers; returns all grouped repos. */
  public getReposForActiveSection(): GitHubRawRepo[] {
    return this.getReposForAllGrouped();
  }

  /**
   * 当查看「全部已分组」或父分组汇总时，返回该仓库最合适的展示分组名
   */
  public getDisplayFolderForRepo(fullName: string, preferredNames?: readonly string[]): string | null {
    const folders = getStarBoardRepoFolders(fullName);
    if (!folders.length) return null;
    if (preferredNames && preferredNames.length) {
      const preferredSet = new Set(preferredNames);
      const matched = folders.find(f => preferredSet.has(f));
      if (matched) return matched;
    }
    const validSet = new Set(this.lists.map(l => l.name));
    return folders.find(f => validSet.has(f)) || folders[0] || null;
  }

  /**
   * 拖拽归入指定 List（若提供 fromList 则执行剪切移动，若 target 为 '未分类' 则从所有 List 移出）
   */
  public async moveRepoToList(fullName: string, targetList: string, fromList?: string | null): Promise<void> {
    await gitHubService.dropRepositoryIntoFolder(fullName, targetList, fromList);
  }

  /**
   * 从指定 List 移出仓库
   */
  public async removeRepoFromList(fullName: string, listName: string): Promise<void> {
    await gitHubService.toggleRepoList(fullName, listName);
  }
}

export const starBoardController = StarBoardController.getInstance();
