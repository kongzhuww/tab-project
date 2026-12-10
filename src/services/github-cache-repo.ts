/**
 * Persistence helpers for GitHub Star caches, lists pools, remarks, and account credentials.
 */
import {
  hasExtensionLocalStorage,
  readExtensionStorage,
  writeExtensionStorage
} from "../core/storage-repo";
import { GH_AI_CONFIG_KEY, GH_REPO_REMARKS_KEY, type GitHubRawRepo } from "../github/constants";
import { compactRepoForCache } from "../github/star-repo-filters";

export async function loadGitHubInitialStorage(): Promise<Record<string, any>> {
  if (!hasExtensionLocalStorage()) return {};
  return readExtensionStorage(["ghStarredCache", GH_REPO_REMARKS_KEY, GH_AI_CONFIG_KEY]);
}

export async function persistGitHubPageCache(
  owner: string,
  total: number,
  pagesMap: Map<number, GitHubRawRepo[]>,
  strict: boolean
): Promise<void> {
  const entries = [...pagesMap.entries()].sort(([a], [b]) => a - b);
  // Keep up to 100 pages (2,000 repos) in order instead of slice(-12), which previously dropped page 2 once >240 stars existed.
  const recent = entries.slice(0, 100);
  const pages = Object.fromEntries(
    recent.map(([p, items]) => [String(p), (items || []).map((repo) => compactRepoForCache(repo))])
  );

  if (hasExtensionLocalStorage()) {
    await writeExtensionStorage({
      ghStarredCache: {
        format: 3,
        owner,
        total,
        pages,
        savedAt: Date.now()
      }
    });
  } else if (strict) {
    throw new Error("Local Star cache storage unavailable");
  }
}

export async function persistGitHubListsPool(owner: string, repos: GitHubRawRepo[]): Promise<void> {
  if (!hasExtensionLocalStorage() || !owner) return;
  await writeExtensionStorage({
    [`ghStarRepoPoolV1:${owner}`]: {
      owner,
      repos: repos.map((repo) => compactRepoForCache(repo))
    }
  });
}

export async function readGitHubListsPool(owner: string): Promise<GitHubRawRepo[] | null> {
  if (!hasExtensionLocalStorage() || !owner) return null;
  const poolKey = `ghStarRepoPoolV1:${owner}`;
  const legacyKey = `ghListsCache_${owner}`;
  const stored = (await readExtensionStorage([poolKey, legacyKey])) as Record<string, any>;
  const pool = stored[poolKey];
  const repos = pool?.owner === owner ? pool.repos : stored[legacyKey]?.cachedRepos;
  return Array.isArray(repos) ? repos : null;
}

export async function readGitHubAccountCredentialsFromStorage(): Promise<{ ghUser: string; ghToken: string }> {
  const stored = hasExtensionLocalStorage()
    ? await readExtensionStorage(["ghUser", "ghToken"])
    : { ghUser: localStorage.getItem("ghUser"), ghToken: localStorage.getItem("ghToken") };
  return {
    ghUser: typeof stored.ghUser === "string" ? stored.ghUser : "",
    ghToken: typeof stored.ghToken === "string" ? stored.ghToken : ""
  };
}

export async function writeGitHubAccountCredentialsToStorage(payload: Record<string, string>): Promise<void> {
  if (!Object.keys(payload).length) return;
  if (hasExtensionLocalStorage()) {
    await writeExtensionStorage(payload);
  } else {
    for (const [key, value] of Object.entries(payload)) {
      localStorage.setItem(key, value);
    }
  }
}
