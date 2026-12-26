import { readGitHubJson, loadGitHubReadHeaders, GitHubReadError } from "./api-client";

export interface GitHubTrendingRepo {
  id?: number | string;
  name: string;
  full_name?: string;
  owner?: { login: string; avatar_url?: string };
  description?: string;
  language?: string;
  stargazers_count?: number;
  forks_count?: number;
  html_url: string;
}

async function readThirdPartyJson(url: string, parent: AbortSignal): Promise<any> {
  parent.throwIfAborted();
  if (new URL(url).origin !== "https://ghapi.h11.dev") throw new Error("Unexpected public source");
  const controller = new AbortController();
  const abort = () => controller.abort();
  parent.addEventListener("abort", abort, { once: true });
  const timer = setTimeout(abort, 15000);
  try {
    const response = await fetch(url, {
      signal: controller.signal, credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", cache: "no-store",
      headers: { Accept: "application/json" }
    });
    if (!response.ok) { void response.body?.cancel().catch(() => undefined); throw new Error("Source unavailable"); }
    if (!response.body) throw new Error("Empty public source");
    const reader = response.body.getReader(), decoder = new TextDecoder("utf-8", { fatal: true });
    let size = 0, text = "";
    try {
      for (;;) {
        controller.signal.throwIfAborted();
        const part = await reader.read(); if (part.done) break;
        size += part.value.byteLength;
        if (size > 2 * 1024 * 1024) throw new Error("Public source exceeds limit");
        text += decoder.decode(part.value, { stream: true });
      }
      controller.signal.throwIfAborted();
      return JSON.parse(text + decoder.decode());
    } finally { void reader.cancel().catch(() => undefined); reader.releaseLock(); }
  } finally { clearTimeout(timer); parent.removeEventListener("abort", abort); }
}

function normalizeRepo(item: any, thirdParty: boolean): GitHubTrendingRepo {
  const candidate = item?.name || item?.repository;
  const fullName = thirdParty
    ? (item?.full_name || (typeof candidate === "string" && candidate.includes("/") ? candidate : item?.author && candidate ? `${item.author}/${candidate}` : ""))
    : item?.full_name;
  if (typeof fullName !== "string" || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(fullName) || fullName.split("/").some(part => part === "." || part === "..")) throw new Error("Invalid repository");
  const [owner, name] = fullName.split("/");
  const count = (value: unknown) => typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined;
  return {
    name, full_name: fullName, owner: { login: owner },
    description: typeof item.description === "string" ? item.description : "",
    language: typeof item.language === "string" ? item.language : "",
    stargazers_count: count(thirdParty ? item.stars ?? item.stargazers_count : item.stargazers_count),
    forks_count: count(thirdParty ? item.forks ?? item.forks_count : item.forks_count),
    html_url: `https://github.com/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`
  };
}

export async function fetchRepos(days: number, signal: AbortSignal): Promise<{ repos: GitHubTrendingRepo[]; sourceText: string; partial?: boolean }> {
  const date = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
  let primaryError = "";
  try {
    const headers = await loadGitHubReadHeaders(signal);
    const { data } = await readGitHubJson<{ items?: unknown; incomplete_results?: boolean }>(`/search/repositories?q=${encodeURIComponent(`is:public created:>${date}`)}&sort=stars&order=desc&per_page=30`, { headers, signal, maxBytes: 2 * 1024 * 1024 });
    signal.throwIfAborted();
    if (!Array.isArray(data?.items)) throw new Error("Invalid search response");
    return {
      partial: Boolean(data.incomplete_results),
      repos: data.items.slice(0, 30).map((item: any) => normalizeRepo(item, false)),
      sourceText: `GitHub Search：UTC 日期 ${date} 之后新建的仓库，按累计 Star 排序；不是官方 Trending 榜。${data.incomplete_results ? " API 标记为不完整结果。" : ""}`
    };
  } catch (error) {
    signal.throwIfAborted(); // Selecting another range must not start a fallback.
    primaryError = error instanceof GitHubReadError ? error.message : "主源响应格式无效。";
  }
  const period = days === 1 ? "daily" : days === 7 ? "weekly" : "monthly";
  const list = await readThirdPartyJson(`https://ghapi.h11.dev/repositories?since=${period}`, signal);
  signal.throwIfAborted();
  if (!Array.isArray(list)) throw new Error("Invalid fallback response");
  return {
    repos: list.slice(0, 30).map(item => normalizeRepo(item, true)),
    sourceText: `GitHub Search 不可用：${primaryError} 改用第三方 ghapi.h11.dev 的 ${period} 趋势快照（不发送账号凭据）；口径与新建仓库搜索不同，源更新时间未提供。`
  };
}
