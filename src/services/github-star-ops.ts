/**
 * Pure Star reading, snapshot rebuilding, and optimistic removal/rollback helpers for GitHubService.
 */

import { GitHubReadError } from "../github/api-client";
import { readGitHubResponse, waitGitHubRead } from "../github/read-request";
import type { PrefetchBuffer } from "../sdk/collections";
import type { GitHubRawRepo } from "../github/constants";

export interface OptimisticStarRemovalRecord {
  owner: string;
  repo: GitHubRawRepo;
  pageEntries: Array<{ page: number; index: number }>;
  categoryIndex: number;
  wasPresent: boolean;
  promoted?: { page: number; repo: GitHubRawRepo };
  rolledBack: boolean;
}

/** Fetch one page of GitHub starred repositories with retry for transient errors. */
export async function fetchGitHubStarredWithRetry(
  url: string,
  headers: Record<string, string>,
  token: string,
  signal: AbortSignal
): Promise<{ items: GitHubRawRepo[]; link: string }> {
  const max = token ? 2 : 1;
  for (let attempt = 0; attempt < max; attempt++) {
    signal.throwIfAborted();
    try {
      const { data, link } = await readGitHubResponse(url, headers, signal);
      signal.throwIfAborted();
      if (!Array.isArray(data)) throw new Error("GitHub 返回格式异常");
      return { items: data, link };
    } catch (error) {
      signal.throwIfAborted();
      if (attempt + 1 === max || (error instanceof GitHubReadError && !error.retryable) || (error instanceof Error && /HTTP 4|格式异常/.test(error.message))) throw error;
      await waitGitHubRead(900, signal);
    }
  }
  throw new Error("GitHub 读取失败");
}

/** Page through all GitHub starred repositories into a deduplicated array. */
export async function fetchAllGitHubStarRepositories(
  baseUrl: string,
  headers: Record<string, string>,
  token: string,
  signal: AbortSignal,
  fetchPage: (url: string, headers: Record<string, string>, token: string, signal: AbortSignal) => Promise<{ items: GitHubRawRepo[]; link: string }> = fetchGitHubStarredWithRetry
): Promise<GitHubRawRepo[]> {
  const repositories = new Map<string, GitHubRawRepo>();
  for (let page = 1; ; page++) {
    signal.throwIfAborted();
    const result = await fetchPage(`${baseUrl}${baseUrl.includes("?") ? "&" : "?"}per_page=100&page=${page}`, headers, token, signal);
    signal.throwIfAborted();
    result.items.forEach(repo => repositories.set(repo.full_name.toLowerCase(), repo));
    if (result.items.length < 100 || !/rel="next"/.test(String(result.link || ""))) break;
  }
  return [...repositories.values()];
}

/** Merge loaded star pages and category fallback repositories into an ordered list. */
export function collectUniqueStarRepos(
  pages: Map<number, GitHubRawRepo[]>,
  categoryRepos: GitHubRawRepo[],
  repoNodeIds: Map<string, string>
): GitHubRawRepo[] {
  const unique = new Map<string, GitHubRawRepo>();
  [...pages.keys()].sort((a, b) => a - b).forEach((p) => {
    (pages.get(p) || []).forEach((repo) => unique.set((repo.full_name || String(repo.id)).toLowerCase(), repo));
  });
  categoryRepos.forEach((repo) => {
    const key = (repo.full_name || String(repo.id)).toLowerCase();
    if (!unique.has(key)) unique.set(key, repo);
  });
  const repos = [...unique.values()];
  repos.forEach(repo => {
    if (repo.node_id && repo.full_name) {
      repoNodeIds.set(repo.full_name.toLowerCase(), repo.node_id);
    }
  });
  return repos;
}

/** Optimistically remove a repository from star pages and backfill one buffered item. */
export function applyOptimisticStarRemovalToState(params: {
  owner: string;
  repoCopy: GitHubRawRepo;
  pages: Map<number, GitHubRawRepo[]>;
  categoryRepos: GitHubRawRepo[];
  repos: GitHubRawRepo[];
  total: number;
  allStarsLoaded: boolean;
  selectedRepos: Set<string>;
  addTombstone: (owner: string, fullName: string) => void;
  promoteOne: (destPage: number) => GitHubRawRepo | undefined;
}): { record: OptimisticStarRemovalRecord; nextTotal: number } {
  const { owner, repoCopy, pages, categoryRepos, repos, total, allStarsLoaded, selectedRepos, addTombstone, promoteOne } = params;
  const lower = repoCopy.full_name.toLowerCase();
  addTombstone(owner, repoCopy.full_name);

  const pageEntries: Array<{ page: number; index: number }> = [];
  for (const [page, items] of pages) {
    const idx = items.findIndex(item => item.full_name.toLowerCase() === lower);
    if (idx >= 0) {
      pageEntries.push({ page, index: idx });
      items.splice(idx, 1);
    }
  }

  const categoryIndex = categoryRepos.findIndex(item => item.full_name.toLowerCase() === lower);
  if (categoryIndex >= 0) {
    categoryRepos.splice(categoryIndex, 1);
  }

  const wasPresent = pageEntries.length > 0 || categoryIndex >= 0 || repos.some(item => item.full_name.toLowerCase() === lower);
  const nextTotal = wasPresent ? Math.max(0, total - 1) : total;
  selectedRepos.delete(repoCopy.full_name);

  let promoted: { page: number; repo: GitHubRawRepo } | undefined;
  if (!allStarsLoaded) {
    const destPage = Math.max(1, ...Array.from(pages.keys()));
    const promotedRepo = promoteOne(destPage);
    if (promotedRepo) {
      promoted = { page: destPage, repo: promotedRepo };
    }
  }

  return {
    record: {
      owner,
      repo: repoCopy,
      pageEntries,
      categoryIndex,
      wasPresent,
      promoted,
      rolledBack: false
    },
    nextTotal
  };
}

/** Roll back a previously applied optimistic star removal and restore any backfilled item. */
export function rollbackOptimisticStarRemovalState(params: {
  record: OptimisticStarRemovalRecord;
  currentOwner: string;
  pages: Map<number, GitHubRawRepo[]>;
  categoryRepos: GitHubRawRepo[];
  total: number;
  buffer: PrefetchBuffer<GitHubRawRepo>;
  removeTombstone: (owner: string, fullName: string) => void;
}): { changed: boolean; nextTotal: number } {
  const { record, currentOwner, pages, categoryRepos, total, buffer, removeTombstone } = params;
  if (record.rolledBack) return { changed: false, nextTotal: total };
  record.rolledBack = true;
  removeTombstone(record.owner, record.repo.full_name);
  if (record.owner !== currentOwner) return { changed: false, nextTotal: total };

  const lower = record.repo.full_name.toLowerCase();
  if (record.promoted) {
    const pLower = record.promoted.repo.full_name.toLowerCase();
    const pageList = pages.get(record.promoted.page);
    if (pageList) {
      const idx = pageList.findIndex(item => item.full_name.toLowerCase() === pLower);
      if (idx >= 0) pageList.splice(idx, 1);
    }
    if (buffer.key === record.owner) {
      buffer.unshiftUnique(record.promoted.repo, item => item.full_name.toLowerCase());
    }
  }

  if (record.pageEntries.length > 0) {
    for (const entry of record.pageEntries) {
      const list = pages.get(entry.page) || [];
      if (!list.some(item => item.full_name.toLowerCase() === lower)) {
        const insertAt = Math.min(entry.index, list.length);
        list.splice(insertAt, 0, record.repo);
        pages.set(entry.page, list);
      }
    }
  } else if (record.wasPresent && pages.has(1)) {
    const list = pages.get(1)!;
    if (!list.some(item => item.full_name.toLowerCase() === lower)) {
      list.unshift(record.repo);
    }
  }

  if (record.categoryIndex >= 0 && !categoryRepos.some(item => item.full_name.toLowerCase() === lower)) {
    const insertAt = Math.min(record.categoryIndex, categoryRepos.length);
    categoryRepos.splice(insertAt, 0, record.repo);
  }

  return {
    changed: true,
    nextTotal: record.wasPresent ? total + 1 : total
  };
}
