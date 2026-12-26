import { createGitHubReadHeaders, GitHubReadError, readGitHubJson } from "./api-client";
import { loadGitHubAccountSettings } from "./account-settings";
import { toHttpsUrl } from "../core/url-utils";

interface RepositoryPreview {
  id: number;
  fullName: string;
  description: string;
  language: string | null;
  visibility: "private" | "public" | "unknown";
  stargazersCount: number;
  avatar: string;
  updatedAt: string;
}

async function readAccount(signal: AbortSignal) {
  signal.throwIfAborted();
  const { ghUser, ghToken } = await loadGitHubAccountSettings();
  signal.throwIfAborted();
  if (!ghUser && !ghToken) throw new GitHubReadError("account", "请先在 GitHub 插件设置用户名或 Token。");
  if (ghUser && !/^[a-z0-9-]{1,39}$/i.test(ghUser)) throw new GitHubReadError("account", "GitHub 用户名格式无效，请检查设置。");
  const headers = createGitHubReadHeaders(ghToken);
  const base = ghToken ? "/user" : "/users/" + encodeURIComponent(ghUser);
  async function checkAccount() {
    const latest = await loadGitHubAccountSettings();
    signal.throwIfAborted();
    if (latest.ghUser !== ghUser || latest.ghToken !== ghToken) {
      throw new GitHubReadError("account", "GitHub 账号已切换，请重新加载。");
    }
  }
  return { base, headers, ghUser, authenticated: Boolean(ghToken), checkAccount };
}

async function readPages(url: string, headers: Record<string, string>, signal: AbortSignal) {
  const repos: RepositoryPreview[] = [];
  const seen = new Set<string>();
  let partial = false;
  for (let page = 1; page <= 10; page++) {
    const result = await readGitHubJson<unknown>(url + "per_page=100&page=" + page,
      { headers, maxBytes: 4 * 1024 * 1024, timeoutMs: 15000, signal });
    if (!Array.isArray(result.data)) throw new GitHubReadError("format", "GitHub 返回的仓库列表格式异常。");
    for (const item of result.data) {
      if (!Number.isSafeInteger(item?.id) || typeof item.full_name !== "string" ||
          !/^[a-z0-9-]+\/[a-z0-9_.-]+$/i.test(item.full_name)) continue;
      const key = item.full_name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      // 两个选择器共用最小展示投影，不在响应式状态中持有完整 API 响应。
      repos.push({
        id: item.id, fullName: item.full_name,
        description: typeof item.description === "string" ? item.description : "",
        language: typeof item.language === "string" ? item.language : null,
        visibility: item.private === true ? "private" : item.private === false ? "public" : "unknown",
        stargazersCount: Number.isSafeInteger(item.stargazers_count) ? item.stargazers_count : 0,
        avatar: typeof item.owner?.avatar_url === "string" ? toHttpsUrl(item.owner.avatar_url) : "",
        updatedAt: typeof item.updated_at === "string" ? item.updated_at : ""
      });
    }
    if (!/rel="next"/.test(result.link)) break;
    if (page === 10) partial = true;
  }
  return { repos, partial };
}

// 仅显式打开首页提问选择器时读取。Token 与用户名不合并，避免两个账号混入同一份草稿候选。
export async function loadRepositoryChoices(signal: AbortSignal) {
  const { base, authenticated, headers, checkAccount } = await readAccount(signal);
  const filter = authenticated ? "affiliation=owner" : "type=owner";
  const { repos, partial } = await readPages(base + "/repos?" + filter + "&sort=updated&", headers, signal);
  await checkAccount();
  return {
    repos: repos.flatMap(({ fullName, visibility, description, language }) =>
      visibility === "unknown" ? [] : [{ fullName, isPrivate: visibility === "private", description, language }]),
    warning: partial ? "仓库较多，当前最多显示前 1000 条。" : ""
  };
}

// AI 选材只读当前账号的 Star 与同一 owner 的本地收藏夹，不初始化、不写回分组。
export async function loadStarRepositorySnapshot(signal: AbortSignal) {
  const { base, authenticated, ghUser, headers, checkAccount } = await readAccount(signal);
  let owner = "user:" + ghUser.toLowerCase();
  if (authenticated) {
    const { data } = await readGitHubJson<{ id: number; login: string }>("/user",
      { headers, maxBytes: 256 * 1024, timeoutMs: 15000, signal });
    if (!Number.isSafeInteger(data?.id) || typeof data?.login !== "string") {
      throw new GitHubReadError("account", "GitHub 账号身份无法确认。");
    }
    owner = "github-id:" + data.id;
  }
  const { repos, partial } = await readPages(base + "/starred?", headers, signal);
  const { peekLocalStarGroups, projectLocalStarGroups } = await import("./local-star-groups");
  signal.throwIfAborted();
  let groupsWarning = "";
  let groups: Awaited<ReturnType<typeof peekLocalStarGroups>> = null;
  try { groups = await peekLocalStarGroups(owner); }
  catch { groupsWarning = "本地 Star 分组读取失败，仍可查看全部收藏。"; }
  const projected = groups ? projectLocalStarGroups(groups) : null;
  await checkAccount();
  return {
    repos: repos.map(repo => ({ ...repo, groups: projected?.repoListNames.get(repo.fullName.toLowerCase()) ?? [] })),
    lists: projected?.lists ?? [],
    warning: [partial ? "Star 收藏较多，当前最多读取 1000 条。" : "", groupsWarning].filter(Boolean).join(" ")
  };
}
