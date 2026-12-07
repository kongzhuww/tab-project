import { GH_SEARCH_SYNONYMS, type GitHubRawRepo } from "./constants";
import type { GitHubSearchRule } from "./search-rule";

/** Parse total star count estimate from a GitHub API `Link` pagination header. */
export function parseStarTotalFromLink(linkHeader: string, firstPageCount: number): number {
  const last = String(linkHeader || "").split(",").find((part) => /rel="last"/.test(part));
  const p = last?.match(/[?&]page=(\d+)/)?.[1];
  if (p) {
    const perPageMatch = last?.match(/[?&]per_page=(\d+)/)?.[1];
    const perPage = perPageMatch ? Number(perPageMatch) : 20;
    return Number(p) * perPage;
  }
  return Number(firstPageCount || 0);
}

/** Compact repository fields before persisting into `ghStarredCache`. */
export function compactRepoForCache(repo: GitHubRawRepo) {
  return {
    id: repo.id,
    node_id: repo.node_id,
    name: repo.name,
    full_name: repo.full_name,
    html_url: repo.html_url,
    description: repo.description,
    language: repo.language,
    stargazers_count: repo.stargazers_count,
    forks_count: repo.forks_count,
    updated_at: repo.updated_at,
    topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 10) : [],
    owner: {
      login: repo.owner?.login || "",
      avatar_url: repo.owner?.avatar_url || ""
    }
  };
}

/** Filter repositories by active folder and local search query/rule. */
export function filterStarredRepos(options: {
  repos: GitHubRawRepo[];
  active: string;
  uncatLabel: string;
  searchQuery: string;
  searchRule: GitHubSearchRule;
  remarks: Record<string, { summary?: string }>;
  getRepoFolders: (fullName: string) => string[];
}): GitHubRawRepo[] {
  const { repos, active, uncatLabel, searchQuery, searchRule, remarks, getRepoFolders } = options;
  let list: GitHubRawRepo[];
  if (active === "全部") {
    list = repos;
  } else if (active === uncatLabel) {
    list = repos.filter((r) => getRepoFolders(r.full_name).length === 0);
  } else {
    list = repos.filter((r) => getRepoFolders(r.full_name).includes(active));
  }

  if (searchQuery.trim()) {
    const q = searchQuery.trim().toLowerCase();
    const rule = searchRule || "exact";
    const tokens = rule === "fuzzy" ? q.split(/\s+/).filter(Boolean) : [];

    list = list.filter((r) => {
      const fn = r.full_name.toLowerCase();
      const desc = (r.description || "").toLowerCase();
      const remark = remarks[r.full_name];
      const summary = (remark?.summary || "").toLowerCase();
      const lang = (r.language || "").toLowerCase();
      const topics = Array.isArray(r.topics) ? r.topics.map((t: string) => t.toLowerCase()) : [];
      const folders = getRepoFolders(r.full_name).map((f) => f.toLowerCase());

      if (rule === "exact") {
        return fn.includes(q) || desc.includes(q) || summary.includes(q);
      }

      if (rule === "fuzzy") {
        if (!tokens.length) return true;
        return tokens.every((token) =>
          fn.includes(token) ||
          desc.includes(token) ||
          summary.includes(token) ||
          lang.includes(token) ||
          folders.some((f) => f.includes(token)) ||
          topics.some((t) => t.includes(token))
        );
      }

      if (rule === "topic") {
        return (
          topics.some((t) => t.includes(q)) ||
          folders.some((f) => f.includes(q)) ||
          lang.includes(q) ||
          fn.includes(q)
        );
      }

      if (rule === "smart") {
        if (fn.includes(q) || desc.includes(q) || summary.includes(q) || lang.includes(q) || folders.some((f) => f.includes(q))) {
          return true;
        }
        const synonyms = GH_SEARCH_SYNONYMS[q] || [];
        return synonyms.some((syn) =>
          fn.includes(syn) ||
          desc.includes(syn) ||
          summary.includes(syn) ||
          lang.includes(syn) ||
          topics.some((t) => t.includes(syn))
        );
      }

      return fn.includes(q) || desc.includes(q) || summary.includes(q);
    });
  }

  return list;
}

export function formatStarCount(count: number): string {
  if (!count) return "0";
  if (count >= 1000) return `${(count / 1000).toFixed(1)}k`;
  return String(count);
}

export function formatRepoUpdatedDate(iso: string): string {
  if (!iso) return "";
  try {
    const d = new Date(iso);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  } catch {
    return "";
  }
}
