/**
 * Pure snapshot builders for GitHub Star sidebar folders, hero header, and repository cards.
 */
import type { GitHubRawRepo } from "../github/constants";
import type { GitHubFolderView } from "../github/folders";
import type { GitHubUserList } from "../github/lists-client";
import type { GitHubRepositoryCardView } from "../github/repositories";
import { formatRepoUpdatedDate, formatStarCount } from "../github/star-repo-filters";

export function buildGitHubFolderViews(params: {
  sourceRepos: GitHubRawRepo[];
  totalCount: number;
  active: string;
  uncatLabel: string;
  cats: string[];
  lists: GitHubUserList[];
  getRepoFolders: (fullName: string) => string[];
}): GitHubFolderView[] {
  const { sourceRepos, totalCount, active, uncatLabel, cats, lists, getRepoFolders } = params;
  const counts: Record<string, number> = { [uncatLabel]: 0 };
  cats.forEach((c) => {
    counts[c] = 0;
  });

  sourceRepos.forEach((repo) => {
    const folders = getRepoFolders(repo.full_name);
    if (folders.length === 0) {
      counts[uncatLabel]++;
    } else {
      folders.forEach((f) => {
        if (counts[f] !== undefined) counts[f]++;
      });
    }
  });

  return [
    {
      title: "全部",
      count: totalCount,
      kind: "all",
      active: active === "全部"
    },
    {
      title: uncatLabel,
      count: counts[uncatLabel] || 0,
      kind: "uncategorized",
      active: active === uncatLabel
    },
    ...lists.map((list) => ({
      title: list.name,
      count: list.totalCount > 0 ? list.totalCount : counts[list.name] || 0,
      kind: "custom" as const,
      active: active === list.name
    }))
  ];
}

export function buildGitHubHeroSnapshot(params: {
  active: string;
  uncatLabel: string;
  filteredCount: number;
  batchMode: boolean;
}) {
  let kind: "all" | "uncategorized" | "custom" = "custom";
  if (params.active === "全部") kind = "all";
  else if (params.active === params.uncatLabel) kind = "uncategorized";

  return {
    title: params.active,
    description: `${params.filteredCount} 个 GitHub 收藏 · 分组仅保存在本机`,
    kind,
    batchMode: params.batchMode
  };
}

export function buildGitHubRepositoriesSnapshot(params: {
  filtered: GitHubRawRepo[];
  page: number;
  pageSize?: number;
  loadedCount: number;
  batchMode: boolean;
  initializing: boolean;
  actionMessage: string;
  searchQuery: string;
  remarks: Record<string, any>;
  aiAnalyzing: Set<string>;
  selectedRepos: Set<string>;
  getRepoFolder: (fullName: string) => string;
  getRepoFolders: (fullName: string) => string[];
}) {
  const {
    filtered,
    page,
    pageSize = 20,
    loadedCount,
    batchMode,
    initializing,
    actionMessage,
    searchQuery,
    remarks,
    aiAnalyzing,
    selectedRepos,
    getRepoFolder,
    getRepoFolders
  } = params;

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const pagedRepos = filtered.slice(start, start + pageSize);

  const cards: GitHubRepositoryCardView[] = pagedRepos.map((repo) => {
    const fn = repo.full_name;
    const remark = remarks[fn] || {};
    const aiDesc = remark.aiSummary || remark.summary || "";
    const desc = aiDesc || repo.description || "暂无描述";
    const isAnalyzing = aiAnalyzing.has(fn);

    return {
      fullName: fn,
      name: repo.name,
      owner: repo.owner?.login || fn.split("/")[0] || "",
      avatarUrl: repo.owner?.avatar_url || "",
      url: repo.html_url,
      folder: getRepoFolder(fn),
      folders: getRepoFolders(fn),
      used: false,
      showUsedStatus: false,
      selected: selectedRepos.has(fn),
      stars: formatStarCount(repo.stargazers_count),
      language: repo.language || "",
      updated: formatRepoUpdatedDate(repo.updated_at),
      description: isAnalyzing ? "正在使用 AI 分析仓库…" : desc,
      descriptionKind: isAnalyzing ? "analyzing" : aiDesc ? "ai" : repo.description ? "plain" : "empty",
      tags: Array.isArray(remark.tags) ? remark.tags : Array.isArray(repo.topics) ? repo.topics.slice(0, 5) : [],
      platforms: Array.isArray(remark.platforms) ? remark.platforms : [],
      releaseKind: "none",
      releaseText: "",
      releaseUrl: "",
      customRemark: remark.userRemark || ""
    };
  });

  return {
    cards,
    batchMode,
    emptyMessage:
      initializing || actionMessage.includes("正在读取") || actionMessage.includes("正在统计")
        ? ""
        : totalItems === 0
          ? "当前分类下暂无仓库"
          : "",
    searchMessage: searchQuery ? `包含 “${searchQuery}” 的搜索结果` : "",
    page: currentPage,
    totalPages,
    totalItems,
    loadedItems: loadedCount,
    serverPaged: false
  };
}
