/**
 * Star Repositories Kanban Board Store
 * Star 收藏多列看板响应式数据模型
 * - 顶部未分类 Star 仓库（单排 10 个一页，支持滑至末尾快捷卡片与顶栏翻页器）
 * - 下方各本地分组横向多列看板
 * - 收藏从 GitHub 读取，拖拽归类只保存到本机
 */

import { reactive } from "vue";
import { gitHubService, type GitHubRawRepo } from "../services/github.service";
import { starBoardData, getStarBoardRepoFolders } from "./stars-board-data";
import { parseFolderHierarchy } from "./github-stars-helpers";

interface StarBoardState {
  uncatPage: number;
  pageSize: number; // 默认 10 个一页
  /** 当前在左侧文件夹树中选中的本地分组名；null 表示当前板块下的「全部已分组」 */
  selectedFolder: string | null;
}

export const starBoardState = reactive<StarBoardState>({
  uncatPage: 1,
  pageSize: 10,
  selectedFolder: null
});

function parseRepoUpdatedAt(raw: unknown): number {
  if (typeof raw !== "string" || !raw) return Number.NEGATIVE_INFINITY;
  const ts = Date.parse(raw);
  return Number.isFinite(ts) ? ts : Number.NEGATIVE_INFINITY;
}

function sortReposByUpdatedAt(repos: readonly GitHubRawRepo[]): GitHubRawRepo[] {
  if (repos.length <= 1) return [...repos];
  return [...repos].sort((a, b) => parseRepoUpdatedAt(b.updated_at) - parseRepoUpdatedAt(a.updated_at));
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

  /**
   * 未分类的所有 Star 仓库（带搜索过滤；全量加载时按更新时间倒序，分页缓冲模式下保持服务端顺序防止跳动）
   */
  public get filteredUncatRepos(): GitHubRawRepo[] {
    const q = starBoardData.searchQuery.trim().toLowerCase();
    const list = starBoardData.repos.filter(r => getStarBoardRepoFolders(r.full_name).length === 0);
    const filtered = !q
      ? list
      : list.filter(r =>
          r.full_name.toLowerCase().includes(q) ||
          (r.description && r.description.toLowerCase().includes(q)) ||
          (r.language && r.language.toLowerCase().includes(q)) ||
          (r.topics && r.topics.some(t => t.toLowerCase().includes(q)))
        );
    if (starBoardData.pagedByServer && !q) {
      return filtered;
    }
    return sortReposByUpdatedAt(filtered);
  }

  /**
   * 当前页切片的 10 个未分类 Star 仓库
   */
  public get pagedUncatRepos(): GitHubRawRepo[] {
    const all = this.filteredUncatRepos;
    const page = Math.min(starBoardState.uncatPage, this.uncatTotalPages);
    const start = (page - 1) * starBoardState.pageSize;
    return all.slice(start, start + starBoardState.pageSize);
  }

  /**
   * 各个本地分组板块列表（根据当前激活的大分组标签过滤）
   */
  public get lists() {
    const sec = starBoardData.activeSection || "默认";
    return starBoardData.lists.filter(l => (l.section || "默认") === sec);
  }

  public get selectedFolder(): string | null {
    return starBoardState.selectedFolder;
  }

  public selectFolder(folderName: string | null): void {
    starBoardState.selectedFolder = folderName;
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
   * 获取指定父分组在当前板块下的直接子分组
   */
  public getChildLists(parentName: string) {
    const targetParentLower = parentName.trim().toLowerCase();
    return this.lists.filter(l => {
      const parsed = parseFolderHierarchy(l.name);
      return parsed !== null && parsed.parentPrefix.toLowerCase() === targetParentLower;
    });
  }

  /**
   * 判断某分组在当前板块下是否存在父分组
   */
  public getParentFolderName(name: string): string | null {
    const parsed = parseFolderHierarchy(name);
    if (!parsed) return null;
    const targetParentLower = parsed.parentPrefix.toLowerCase();
    const parent = this.lists.find(l => l.name.trim().toLowerCase() === targetParentLower);
    return parent ? parent.name : null;
  }

  /**
   * 当前板块的顶层分组列表
   */
  public getTopLevelLists() {
    return this.lists.filter(l => this.getParentFolderName(l.name) === null);
  }

  /**
   * 收集某分组及其所有后代子分组名称（在当前板块范围内）
   */
  public collectFolderBranchNames(rootName: string): string[] {
    const visited = new Set<string>();
    const queue = [rootName];
    const result: string[] = [];
    while (queue.length) {
      const current = queue.shift()!;
      const key = current.toLowerCase();
      if (visited.has(key)) continue;
      visited.add(key);
      result.push(current);
      for (const child of this.getChildLists(current)) {
        queue.push(child.name);
      }
    }
    return result;
  }

  /**
   * 获取归属于指定 GitHub List 的 Star 仓库（带搜索过滤，按更新时间倒序）
   */
  public getReposForList(listName: string): GitHubRawRepo[] {
    const q = starBoardData.searchQuery.trim().toLowerCase();
    const list = starBoardData.repos.filter(r => getStarBoardRepoFolders(r.full_name).includes(listName));
    const filtered = !q ? list : list.filter(r => this.matchesSearchQuery(r, q));
    return sortReposByUpdatedAt(filtered);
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
    const filtered = !q ? list : list.filter(r => this.matchesSearchQuery(r, q));
    return sortReposByUpdatedAt(filtered);
  }

  /**
   * 获取当前板块下所有已分组仓库（去重、带搜索过滤、按更新时间倒序）
   */
  public getReposForActiveSection(): GitHubRawRepo[] {
    const sectionListNames = new Set(this.lists.map(l => l.name));
    if (!sectionListNames.size) return [];
    const q = starBoardData.searchQuery.trim().toLowerCase();
    const list = starBoardData.repos.filter(r => {
      const folders = getStarBoardRepoFolders(r.full_name);
      return folders.some(f => sectionListNames.has(f));
    });
    const filtered = !q ? list : list.filter(r => this.matchesSearchQuery(r, q));
    return sortReposByUpdatedAt(filtered);
  }

  /**
   * 当查看当前板块「全部」或父分组汇总时，返回该仓库在当前板块下最合适的展示分组名
   */
  public getDisplayFolderForRepo(fullName: string, preferredNames?: readonly string[]): string | null {
    const folders = getStarBoardRepoFolders(fullName);
    if (!folders.length) return null;
    if (preferredNames && preferredNames.length) {
      const preferredSet = new Set(preferredNames);
      const matched = folders.find(f => preferredSet.has(f));
      if (matched) return matched;
    }
    const sectionSet = new Set(this.lists.map(l => l.name));
    return folders.find(f => sectionSet.has(f)) || folders[0] || null;
  }

  /**
   * 拖拽归入指定 List（若提供 fromList 则执行剪切移动，若 target 为 'uncategorized' 则从所有 List 移出）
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
