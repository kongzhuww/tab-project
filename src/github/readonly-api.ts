import { deadlineSignal } from "../core/http-timeout";
import type { GitHubJsonResult, GitHubReadOptions, GitHubReadMetadata } from "./api-client";
import { decodeReadme } from "./detail-read";

export interface ReadOnlyGitHubTab {
  url?: string;
  title?: string;
  active?: boolean;
  lastAccessed?: number;
}

export interface GitHubReadOnlyDeps {
  headers: (signal: AbortSignal) => Promise<Record<string, string>>;
  json: (path: string, options: GitHubReadOptions) => Promise<GitHubJsonResult<any>>;
  status?: (path: string, options: GitHubReadOptions) => Promise<GitHubReadMetadata>;
  trending?: (options: { topN?: number; since?: "daily" | "weekly" | "monthly"; signal?: AbortSignal }) => Promise<{ repos: any[]; sourceLabel: string }>;
  queryTabs?: (queryInfo: { active?: boolean; lastFocusedWindow?: boolean; url?: string }) => Promise<ReadOnlyGitHubTab[]>;
  readUiContext?: () => Promise<{ repo: string; kind: "repo" | "issue" | "pr" | "file"; number?: number; path?: string; ref?: string; title?: string; updatedAt: number } | null>;
}

class InputError extends Error {}
const clean = (value: unknown) => String(value ?? "").trim();
const count = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

function object(value: unknown, keys: readonly string[]): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new InputError("参数必须为对象");
  for (const key of Object.keys(value)) if (!keys.includes(key)) throw new InputError(`不支持的参数：${key}`);
  return value as Record<string, unknown>;
}

function text(value: unknown, name: string, max: number): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !value.trim() || value.length > max) throw new InputError(`${name} 必须是 1–${max} 字符的非空文本`);
  return value.trim();
}

function integer(value: unknown, fallback: number, min: number, max: number, name: string): number {
  if (value === undefined) return fallback;
  if (!Number.isSafeInteger(value) || Number(value) < min || Number(value) > max) throw new InputError(`${name} 必须在 ${min}–${max} 之间`);
  return Number(value);
}

function failure(code: string, message: string, extra: Record<string, unknown> = {}) {
  return { ok: false as const, error: { code, message }, ...extra };
}

function mapError(error: unknown) {
  if (error instanceof InputError) return failure("BAD_INPUT", error.message);
  const e = error as { name?: string; kind?: string; message?: string; status?: number };
  if (e?.name === "AbortError" || e?.name === "TimeoutError" || e?.kind === "timeout") return failure("TIMEOUT", "GitHub 读取超时；本次请求已停止");
  if (e?.kind === "auth" || e?.status === 401) return failure("NEED_LOGIN", "GitHub Token 无效、已过期或当前会话需要身份验证");
  if (e?.kind === "rate" || e?.status === 429) return failure("RATE_LIMITED", "GitHub API 额度或请求频率受限，请稍后再试");
  if (e?.kind === "forbidden" || e?.status === 403) return failure("FORBIDDEN", "GitHub 拒绝访问；请检查仓库权限、组织 SSO 或 Token 权限");
  if (e?.kind === "not-found" || e?.status === 404) return failure("NOT_FOUND", "GitHub 未找到该资源，或当前 Token 没有访问权限");
  if (e?.kind === "size") return failure("LIMIT_EXCEEDED", e.message || "GitHub 响应超过读取上限");
  if (e?.kind === "file-format") return failure("UNSUPPORTED_CONTENT", e.message || "目标内容不是可读取的 UTF-8 文本");
  if (e?.kind === "setup") return failure("NEED_SETUP", "此查询需要扩展中已配置的 GitHub Token；未发送匿名账号请求");
  if (e?.kind === "account") return failure("NEED_SETUP", "GitHub 账号设置读取失败，未改用匿名请求");
  return failure("UPSTREAM_ERROR", "GitHub 读取失败，请稍后重试或确认访问权限");
}

function repositoryRef(value: unknown): { owner: string; repo: string; fullName: string } {
  const fullName = text(value, "repo", 200);
  if (!fullName) throw new InputError("缺少 repo，格式应为 owner/name");
  const parts = fullName.split("/");
  if (parts.length !== 2 || parts.some(part => !/^[A-Za-z0-9_.-]+$/.test(part) || part === "." || part === "..")) {
    throw new InputError("repo 必须是 owner/name");
  }
  return { owner: parts[0], repo: parts[1], fullName };
}

function issueNumber(value: unknown): number {
  if (!Number.isSafeInteger(value) || Number(value) < 1 || Number(value) > 1000000000) {
    throw new InputError("number 必须是正整数");
  }
  return Number(value);
}

function safeRef(value: unknown): string | undefined {
  const ref = text(value, "ref", 200);
  if (!ref) return undefined;
  if (!/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(ref) || ref.split("/").some(part => !part || part === "." || part === "..")) {
    throw new InputError("ref 必须是安全的分支、标签或提交名");
  }
  return ref;
}

function safeRepoPath(value: unknown, name: string, required: boolean): string | undefined {
  const path = text(value, name, 500);
  if (!path) {
    if (required) throw new InputError(`缺少 ${name}`);
    return undefined;
  }
  if (path.startsWith("/") || path.includes("\\") || path.includes("\0") || path.split("/").some(part => !part || part === "." || part === "..")) {
    throw new InputError(`${name} 必须是仓库内的相对路径，不能包含空段、点段或反斜杠`);
  }
  return path;
}

function decodeUtf8Base64(data: any, label: string): string {
  if (data?.encoding !== "base64" || typeof data?.content !== "string" || data.content.length > 1500000) {
    throw Object.assign(new Error(`${label} 格式不支持或正文超过读取上限`), { kind: "file-format" });
  }
  try {
    const bytes = Uint8Array.from(atob(data.content.replace(/\s/g, "")), char => char.charCodeAt(0));
    if (bytes.length > 1048576) throw Object.assign(new Error(`${label} 超过 1 MiB 读取上限`), { kind: "size" });
    const decoded = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(decoded)) {
      throw Object.assign(new Error(`${label} 包含二进制控制字符`), { kind: "file-format" });
    }
    return decoded;
  } catch (error) {
    if (error && typeof error === "object" && "kind" in error) throw error;
    throw Object.assign(new Error(`${label} 不是有效的 UTF-8 文本`), { kind: "file-format" });
  }
}

function boundedText(value: unknown, maxChars: number) {
  const body = clean(value);
  return {
    value: body.slice(0, maxChars),
    complete: body.length <= maxChars,
    ...(body.length > maxChars ? { characters: body.length } : {})
  };
}

function rateMeta(result: { rateLimit?: { remaining?: number; resetAt?: number } }) {
  const rateLimit = result.rateLimit;
  if (!rateLimit || (rateLimit.remaining === undefined && rateLimit.resetAt === undefined)) return {};
  return { rateLimit: { ...(rateLimit.remaining !== undefined ? { remaining: rateLimit.remaining } : {}), ...(rateLimit.resetAt !== undefined ? { resetAt: rateLimit.resetAt } : {}) } };
}

function nextLink(link: string | undefined) {
  return Boolean(link && /<[^>]+>;\s*rel="next"/.test(link));
}

function normalizeRepository(raw: any) {
  return {
    fullName: clean(raw?.full_name),
    owner: clean(raw?.owner?.login),
    name: clean(raw?.name),
    description: raw?.description ? clean(raw.description) : null,
    url: clean(raw?.html_url),
    homepage: raw?.homepage ? clean(raw.homepage) : null,
    language: raw?.language ? clean(raw.language) : null,
    visibility: clean(raw?.visibility) || (raw?.private ? "private" : "public"),
    archived: Boolean(raw?.archived),
    fork: Boolean(raw?.fork),
    stars: count(raw?.stargazers_count),
    forks: count(raw?.forks_count),
    openIssues: count(raw?.open_issues_count),
    topics: Array.isArray(raw?.topics) ? raw.topics.map(clean).filter(Boolean).slice(0, 20) : [],
    license: raw?.license?.spdx_id && raw.license.spdx_id !== "NOASSERTION" ? clean(raw.license.spdx_id) : null,
    defaultBranch: raw?.default_branch ? clean(raw.default_branch) : null,
    createdAt: raw?.created_at || null,
    updatedAt: raw?.updated_at || null,
    pushedAt: raw?.pushed_at || null
  };
}

function issueLabels(raw: any) {
  return (Array.isArray(raw?.labels) ? raw.labels : [])
    .map((label: any) => typeof label === "string" ? clean(label) : clean(label?.name))
    .filter(Boolean).slice(0, 20);
}

function repoFromIssue(raw: any, fallback: string) {
  const match = /\/repos\/([^/]+\/[^/]+)$/.exec(clean(raw?.repository_url));
  return match ? match[1] : fallback;
}

function normalizeIssueSummary(raw: any, repo: string) {
  const n = count(raw?.number);
  const repository = repo || repoFromIssue(raw, "");
  return {
    repository: repository || null,
    kind: raw?.pull_request ? "pull_request" : "issue",
    number: n,
    title: clean(raw?.title),
    state: clean(raw?.state),
    author: raw?.user?.login ? clean(raw.user.login) : null,
    labels: issueLabels(raw),
    commentsCount: count(raw?.comments),
    updatedAt: raw?.updated_at || null,
    url: clean(raw?.html_url) || (repository ? `https://github.com/${repository}/issues/${n}` : null)
  };
}

function normalizeIssueDetail(raw: any, repo: string) {
  const body = boundedText(raw?.body, 4000);
  const n = count(raw?.number);
  return {
    kind: raw?.pull_request ? "pull_request" : "issue",
    number: n,
    title: clean(raw?.title),
    state: clean(raw?.state),
    author: raw?.user?.login ? clean(raw.user.login) : null,
    authorAssociation: raw?.author_association ? clean(raw.author_association) : null,
    labels: issueLabels(raw),
    body: body.value,
    bodyComplete: body.complete,
    ...(body.characters !== undefined ? { bodyCharacters: body.characters } : {}),
    commentsCount: count(raw?.comments),
    createdAt: raw?.created_at || null,
    updatedAt: raw?.updated_at || null,
    closedAt: raw?.closed_at || null,
    ...(typeof raw?.draft === "boolean" ? { draft: raw.draft } : {}),
    ...(raw?.pull_request ? { mergedAt: raw.pull_request.merged_at || null } : {}),
    url: clean(raw?.html_url) || `https://github.com/${repo}/issues/${n}`
  };
}

function normalizeRelease(raw: any) {
  const body = boundedText(raw?.body, 2000);
  return {
    id: clean(raw?.id),
    tagName: clean(raw?.tag_name),
    name: raw?.name ? clean(raw.name) : null,
    draft: Boolean(raw?.draft),
    prerelease: Boolean(raw?.prerelease),
    author: raw?.author?.login ? clean(raw.author.login) : null,
    publishedAt: raw?.published_at || null,
    createdAt: raw?.created_at || null,
    url: clean(raw?.html_url) || null,
    assetsCount: Array.isArray(raw?.assets) ? raw.assets.length : 0,
    body: body.value,
    bodyComplete: body.complete,
    ...(body.characters !== undefined ? { bodyCharacters: body.characters } : {})
  };
}

function normalizeCommit(raw: any) {
  const message = boundedText(raw?.commit?.message, 2000);
  const sha = clean(raw?.sha);
  return {
    sha,
    shortSha: sha.slice(0, 7),
    message: message.value,
    messageComplete: message.complete,
    ...(message.characters !== undefined ? { messageCharacters: message.characters } : {}),
    subject: message.value.split(/\r?\n/, 1)[0] || "",
    authorName: raw?.commit?.author?.name ? clean(raw.commit.author.name) : null,
    authorLogin: raw?.author?.login ? clean(raw.author.login) : null,
    authoredAt: raw?.commit?.author?.date || null,
    committerName: raw?.commit?.committer?.name ? clean(raw.commit.committer.name) : null,
    committedAt: raw?.commit?.committer?.date || null,
    url: clean(raw?.html_url) || null
  };
}

const DISCUSSION_TYPES = ["conversation", "review-summary", "inline-review"] as const;
type DiscussionType = typeof DISCUSSION_TYPES[number];

function selection(value: unknown, allowed: readonly string[], name: string, fallback: readonly string[]): string[] {
  if (value === undefined) return [...fallback];
  if (!Array.isArray(value) || !value.length || value.length > allowed.length || value.some(v => typeof v !== "string" || !allowed.includes(v)) || new Set(value).size !== value.length) {
    throw new InputError(`${name} 必须是无重复的非空列表：${allowed.join("、")}`);
  }
  return [...value];
}

function timestamp(value: unknown): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(value)) throw new InputError("since 必须是 UTC ISO 时间");
  const time = new Date(value);
  if (!Number.isFinite(time.getTime()) || time.toISOString().replace(".000Z", "Z") !== value.replace(".000Z", "Z")) throw new InputError("since 不是有效日期");
  return value;
}

function commentCoverage(type: DiscussionType) {
  return { scope: "returned-page", includedTypes: [type], excludedTypes: DISCUSSION_TYPES.filter(t => t !== type) };
}

function normalizeComment(raw: any) {
  const body = boundedText(raw?.body, 4000);
  return {
    id: clean(raw?.id),
    author: raw?.user?.login ? clean(raw.user.login) : null,
    authorAssociation: raw?.author_association ? clean(raw.author_association) : null,
    authorType: raw?.user?.type ? clean(raw.user.type) : null,
    body: body.value,
    bodyComplete: body.complete,
    ...(body.characters !== undefined ? { bodyCharacters: body.characters } : {}),
    createdAt: raw?.created_at || null,
    updatedAt: raw?.updated_at || null,
    url: clean(raw?.html_url) || null
  };
}

function normalizeReviewComment(raw: any) {
  const comment = normalizeComment(raw);
  return {
    ...comment,
    path: clean(raw?.path).slice(0, 500),
    line: Number.isSafeInteger(raw?.line) && raw.line > 0 ? raw.line : null,
    originalLine: Number.isSafeInteger(raw?.original_line) && raw.original_line > 0 ? raw.original_line : null,
    side: ["LEFT", "RIGHT"].includes(raw?.side) ? raw.side : null,
    inReplyToId: raw?.in_reply_to_id ? clean(raw.in_reply_to_id) : null,
    commitSha: raw?.commit_id ? clean(raw.commit_id) : null,
    reviewId: raw?.pull_request_review_id ? clean(raw.pull_request_review_id) : null
  };
}

function normalizeReview(raw: any) {
  const { createdAt: _createdAt, updatedAt: _updatedAt, ...comment } = normalizeComment(raw);
  return { ...comment, state: clean(raw?.state), submittedAt: raw?.submitted_at || null, commitSha: raw?.commit_id ? clean(raw.commit_id) : null };
}

function normalizeNotification(raw: any) {
  const name = clean(raw?.repository?.full_name);
  const validRepo = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(name) && !name.split("/").some(p => p === "." || p === "..");
  const repository = validRepo ? name : null;
  const subjectPath = repository ? `/repos/${repository}/` : "";
  let number: number | null = null;
  let url: string | null = null;
  try {
    const subject = new URL(raw?.subject?.url);
    if (repository && subject.origin === "https://api.github.com" && !subject.username && !subject.password && !subject.search && !subject.hash && subject.pathname.startsWith(subjectPath)) {
      const match = /^(issues|pulls|discussions)\/([1-9][0-9]*)$/.exec(subject.pathname.slice(subjectPath.length));
      if (match && Number.isSafeInteger(Number(match[2]))) {
        number = Number(match[2]);
        url = `https://github.com/${repository}/${match[1] === "pulls" ? "pull" : match[1]}/${number}`;
      }
    }
  } catch { /* 没有可验证的站内链接时只返回标题，不转发任意 API URL。 */ }
  return {
    id: clean(raw?.id), repository, privateRepository: Boolean(raw?.repository?.private),
    reason: clean(raw?.reason).slice(0, 100), unread: Boolean(raw?.unread),
    updatedAt: raw?.updated_at || null, lastReadAt: raw?.last_read_at || null,
    subject: { title: clean(raw?.subject?.title).slice(0, 300), type: clean(raw?.subject?.type).slice(0, 50), number, url }
  };
}

const RESERVED_GITHUB_OWNERS = new Set(["settings", "explore", "notifications", "marketplace", "topics", "login", "signup", "orgs", "users", "search", "features", "pricing", "enterprise", "about", "sponsors"]);
function parseGitHubTab(tab: ReadOnlyGitHubTab) {
  if (typeof tab?.url !== "string") return null;
  let parsed: URL;
  try { parsed = new URL(tab.url); } catch { return null; }
  if (!["https:", "http:"].includes(parsed.protocol) || parsed.hostname.toLowerCase() !== "github.com") return null;
  const parts = parsed.pathname.split("/").filter(Boolean);
  if (parts.length < 2) return null;
  const [owner, rawRepo, section, fourth, ...rest] = parts;
  const repo = rawRepo.replace(/\.git$/i, "");
  if (RESERVED_GITHUB_OWNERS.has(owner.toLowerCase()) || !/^[A-Za-z0-9_.-]+$/.test(owner) || !/^[A-Za-z0-9_.-]+$/.test(repo)) return null;
  const fullName = `${owner}/${repo}`;
  const baseUrl = `https://github.com/${owner}/${repo}`;
  if ((section === "issues" || section === "pull") && fourth && /^[1-9]\d{0,8}$/.test(fourth)) {
    const kind = section === "issues" ? "issue" : "pr";
    return { kind, repo: fullName, number: Number(fourth), title: clean(tab.title), active: Boolean(tab.active), url: `${baseUrl}/${section}/${fourth}` };
  }
  if (section === "blob" && fourth && rest.length >= 1) {
    return { kind: "file", repo: fullName, ref: decodeURIComponent(fourth), path: rest.map(decodeURIComponent).join("/"), title: clean(tab.title), active: Boolean(tab.active), url: `${baseUrl}/blob/${fourth}/${rest.join("/")}` };
  }
  return { kind: "repo", repo: fullName, title: clean(tab.title), active: Boolean(tab.active), url: baseUrl };
}

export function createGitHubReadOnlyApi(deps: GitHubReadOnlyDeps) {
  async function read(path: string, signal: AbortSignal, maxBytes?: number, requireAuth = false, snapshot?: Record<string, string>) {
    const headers = snapshot ?? await deps.headers(signal);
    signal.throwIfAborted();
    if (requireAuth && !new Headers(headers).get("authorization")) throw Object.assign(new Error("Token required"), { kind: "setup" });
    return deps.json(path, { headers, signal, ...(maxBytes ? { maxBytes } : {}) });
  }

  function pageMeta(link: string, page: number) {
    const hasMore = nextLink(link);
    return { hasMore, nextPage: hasMore && page < 100 ? page + 1 : null, pageLimitReached: hasMore && page === 100 };
  }

  function boolean(value: unknown, fallback: boolean, name: string): boolean {
    if (value === undefined) return fallback;
    if (typeof value !== "boolean") throw new InputError(`${name} 必须是布尔值`);
    return value;
  }

  async function bounded(input: unknown, keys: string[], run: (args: Record<string, unknown>, signal: AbortSignal) => Promise<any>) {
    let deadline: ReturnType<typeof deadlineSignal> | undefined;
    let onAbort: (() => void) | undefined;
    try {
      const args = object(input, [...keys, "timeoutMs"]);
      const timeout = integer(args.timeoutMs, 15000, 100, 30000, "timeoutMs");
      deadline = deadlineSignal(timeout, { abortOnDispose: true });
      const signal = deadline.signal;
      const aborted = new Promise<never>((_, reject) => {
        onAbort = () => reject(signal.reason);
        signal.addEventListener("abort", onAbort, { once: true });
      });
      return await Promise.race([run(args, signal), aborted]);
    } catch (error) {
      return mapError(error);
    } finally {
      if (onAbort) deadline?.signal.removeEventListener("abort", onAbort);
      deadline?.dispose();
    }
  }

  async function discussionPage(type: DiscussionType, ref: ReturnType<typeof repositoryRef>, n: number, page: number, limit: number, signal: AbortSignal, headers?: Record<string, string>) {
    const base = `/repos/${encodeURIComponent(ref.owner)}/${encodeURIComponent(ref.repo)}`;
    const path = type === "conversation" ? `/issues/${n}/comments` : `/pulls/${n}/${type === "review-summary" ? "reviews" : "comments"}`;
    const result = await read(`${base}${path}?per_page=${limit}&page=${page}`, signal, undefined, false, headers);
    if (!Array.isArray(result.data) || result.data.length > limit || result.data.some(row => !row || typeof row !== "object" || Array.isArray(row) || !clean(row.id))) throw new Error("Invalid GitHub feedback response");
    return { result, pagination: pageMeta(result.link, page) };
  }

  const api = {
    searchRepositories(input: unknown) {
      return bounded(input, ["query", "page", "limit", "sort", "order"], async (args, signal) => {
        const query = text(args.query, "query", 256);
        if (!query) throw new InputError("缺少 query");
        const page = integer(args.page, 1, 1, 100, "page");
        const limit = integer(args.limit, 10, 1, 20, "limit");
        const sort = args.sort ?? "best-match";
        if (!["best-match", "stars", "forks", "updated"].includes(String(sort))) throw new InputError("sort 必须是 best-match、stars、forks 或 updated");
        const order = args.order ?? "desc";
        if (order !== "asc" && order !== "desc") throw new InputError("order 必须是 asc 或 desc");
        const params = new URLSearchParams({ q: query, per_page: String(limit), page: String(page) });
        if (sort !== "best-match") { params.set("sort", String(sort)); params.set("order", String(order)); }
        const result = await read(`/search/repositories?${params}`, signal);
        const raw = result.data || {};
        const totalCount = count(raw.total_count);
        const hasMore = page * limit < totalCount;
        return {
          ok: true, apiVersion: 1, source: "github-repositories", untrustedContent: true,
          query, page, limit, totalCount, incompleteResults: Boolean(raw.incomplete_results),
          hasMore, nextPage: hasMore ? page + 1 : null,
          repositories: (Array.isArray(raw.items) ? raw.items : []).slice(0, limit).map(normalizeRepository),
          ...rateMeta(result)
        };
      });
    },
    getRepository(input: unknown) {
      return bounded(input, ["repo"], async (args, signal) => {
        const ref = repositoryRef(args.repo);
        const result = await read(`/repos/${encodeURIComponent(ref.owner)}/${encodeURIComponent(ref.repo)}`, signal);
        return { ok: true, apiVersion: 1, source: "github-repository", untrustedContent: true, repository: normalizeRepository(result.data), ...rateMeta(result) };
      });
    },
    getReadme(input: unknown) {
      return bounded(input, ["repo", "ref", "offset", "maxChars"], async (args, signal) => {
        const ref = repositoryRef(args.repo);
        const branchRef = safeRef(args.ref);
        const offset = integer(args.offset, 0, 0, 10000000, "offset");
        const maxChars = integer(args.maxChars, 12000, 1, 50000, "maxChars");
        const suffix = branchRef ? `?ref=${encodeURIComponent(branchRef)}` : "";
        const result = await read(`/repos/${encodeURIComponent(ref.owner)}/${encodeURIComponent(ref.repo)}/readme${suffix}`, signal);
        const document = decodeReadme(result.data);
        if (offset > document.markdown.length) throw new InputError("offset 超出 README 内容范围");
        const end = Math.min(document.markdown.length, offset + maxChars);
        return {
          ok: true, apiVersion: 1, source: "github-readme", untrustedContent: true,
          repository: ref.fullName, path: document.path, ref: branchRef || null,
          totalCharacters: document.markdown.length, markdown: document.markdown.slice(offset, end),
          offset, maxChars, complete: end === document.markdown.length,
          nextOffset: end < document.markdown.length ? end : null,
          ...rateMeta(result)
        };
      });
    },
    listIssues(input: unknown) {
      return bounded(input, ["repo", "state", "kind", "page", "limit", "sort", "order"], async (args, signal) => {
        const ref = repositoryRef(args.repo);
        const state = args.state ?? "open";
        if (!["open", "closed", "all"].includes(String(state))) throw new InputError("state 必须是 open、closed 或 all");
        const kind = args.kind ?? "all";
        if (!["all", "issue", "pull_request"].includes(String(kind))) throw new InputError("kind 必须是 all、issue 或 pull_request");
        const page = integer(args.page, 1, 1, 100, "page");
        const limit = integer(args.limit, 10, 1, 20, "limit");
        const sort = args.sort ?? "updated";
        if (!["updated", "created", "comments"].includes(String(sort))) throw new InputError("sort 必须是 updated、created 或 comments");
        const order = args.order ?? "desc";
        if (order !== "asc" && order !== "desc") throw new InputError("order 必须是 asc 或 desc");
        const qualifiers = [`repo:${ref.fullName}`];
        if (state !== "all") qualifiers.push(`state:${state}`);
        if (kind === "issue") qualifiers.push("is:issue");
        if (kind === "pull_request") qualifiers.push("is:pr");
        const params = new URLSearchParams({ q: qualifiers.join(" "), sort: String(sort), order: String(order), per_page: String(limit), page: String(page) });
        const result = await read(`/search/issues?${params}`, signal);
        const raw = result.data || {};
        const totalCount = count(raw.total_count);
        const hasMore = page * limit < totalCount;
        return {
          ok: true, apiVersion: 1, source: "github-issues", untrustedContent: true,
          repository: ref.fullName, state, kind, sort, order, page, limit, totalCount,
          incompleteResults: Boolean(raw.incomplete_results), hasMore, nextPage: hasMore ? page + 1 : null,
          items: (Array.isArray(raw.items) ? raw.items : []).slice(0, limit).map((item: any) => normalizeIssueSummary(item, ref.fullName)),
          ...rateMeta(result)
        };
      });
    },
    getIssueOrPull(input: unknown) {
      return bounded(input, ["repo", "number"], async (args, signal) => {
        const ref = repositoryRef(args.repo);
        const n = issueNumber(args.number);
        const result = await read(`/repos/${encodeURIComponent(ref.owner)}/${encodeURIComponent(ref.repo)}/issues/${n}`, signal);
        return {
          ok: true, apiVersion: 1, source: "github-issue", untrustedContent: true,
          repository: ref.fullName, item: normalizeIssueDetail(result.data, ref.fullName),
          ...rateMeta(result)
        };
      });
    },
    listComments(input: unknown) {
      return bounded(input, ["repo", "number", "page", "limit"], async (args, signal) => {
        const ref = repositoryRef(args.repo);
        const n = issueNumber(args.number);
        const page = integer(args.page, 1, 1, 100, "page");
        const limit = integer(args.limit, 10, 1, 20, "limit");
        const result = await read(`/repos/${encodeURIComponent(ref.owner)}/${encodeURIComponent(ref.repo)}/issues/${n}/comments?per_page=${limit}&page=${page}`, signal);
        if (!Array.isArray(result.data)) throw new Error("Invalid GitHub comments response");
        return {
          ok: true, apiVersion: 1, source: "github-comments", untrustedContent: true,
          repository: ref.fullName, number: n, commentType: "conversation", page, limit,
          comments: result.data.slice(0, limit).map(normalizeComment),
          ...pageMeta(result.link, page), scope: "returned-page", coverage: commentCoverage("conversation"),
          ...rateMeta(result)
        };
      });
    },
    searchIssues(input: unknown) {
      return bounded(input, ["query", "page", "limit", "sort", "order"], async (args, signal) => {
        const query = text(args.query, "query", 256);
        if (!query) throw new InputError("缺少 query");
        const page = integer(args.page, 1, 1, 100, "page");
        const limit = integer(args.limit, 10, 1, 20, "limit");
        const sort = args.sort ?? "updated";
        if (!["updated", "created", "comments"].includes(String(sort))) throw new InputError("sort 必须是 updated、created 或 comments");
        const order = args.order ?? "desc";
        if (order !== "asc" && order !== "desc") throw new InputError("order 必须是 asc 或 desc");
        const params = new URLSearchParams({ q: query, sort: String(sort), order: String(order), per_page: String(limit), page: String(page) });
        const result = await read(`/search/issues?${params}`, signal);
        const raw = result.data || {};
        const totalCount = count(raw.total_count);
        const hasMore = page * limit < totalCount;
        return {
          ok: true, apiVersion: 1, source: "github-issues", untrustedContent: true,
          query, sort, order, page, limit, totalCount, incompleteResults: Boolean(raw.incomplete_results),
          hasMore, nextPage: hasMore ? page + 1 : null,
          items: (Array.isArray(raw.items) ? raw.items : []).slice(0, limit).map((item: any) => normalizeIssueSummary(item, repoFromIssue(item, ""))),
          ...rateMeta(result)
        };
      });
    },
    listReleases(input: unknown) {
      return bounded(input, ["repo", "page", "limit"], async (args, signal) => {
        const ref = repositoryRef(args.repo);
        const page = integer(args.page, 1, 1, 100, "page");
        const limit = integer(args.limit, 10, 1, 20, "limit");
        const result = await read(`/repos/${encodeURIComponent(ref.owner)}/${encodeURIComponent(ref.repo)}/releases?per_page=${limit}&page=${page}`, signal);
        if (!Array.isArray(result.data)) throw new Error("Invalid GitHub releases response");
        const hasMore = nextLink(result.link);
        return {
          ok: true, apiVersion: 1, source: "github-releases", untrustedContent: true,
          repository: ref.fullName, page, limit, releases: result.data.slice(0, limit).map(normalizeRelease),
          hasMore, nextPage: hasMore ? page + 1 : null, scope: "returned-page", ...rateMeta(result)
        };
      });
    },
    getLatestRelease(input: unknown) {
      return bounded(input, ["repo"], async (args, signal) => {
        const ref = repositoryRef(args.repo);
        const result = await read(`/repos/${encodeURIComponent(ref.owner)}/${encodeURIComponent(ref.repo)}/releases/latest`, signal);
        return { ok: true, apiVersion: 1, source: "github-release", untrustedContent: true, repository: ref.fullName, release: normalizeRelease(result.data), ...rateMeta(result) };
      });
    },
    listCommits(input: unknown) {
      return bounded(input, ["repo", "ref", "path", "page", "limit"], async (args, signal) => {
        const ref = repositoryRef(args.repo);
        const branchRef = safeRef(args.ref);
        const filePath = safeRepoPath(args.path, "path", false);
        const page = integer(args.page, 1, 1, 100, "page");
        const limit = integer(args.limit, 10, 1, 20, "limit");
        const params = new URLSearchParams({ per_page: String(limit), page: String(page) });
        if (branchRef) params.set("sha", branchRef);
        if (filePath) params.set("path", filePath);
        const result = await read(`/repos/${encodeURIComponent(ref.owner)}/${encodeURIComponent(ref.repo)}/commits?${params}`, signal);
        if (!Array.isArray(result.data)) throw new Error("Invalid GitHub commits response");
        const hasMore = nextLink(result.link);
        return {
          ok: true, apiVersion: 1, source: "github-commits", untrustedContent: true,
          repository: ref.fullName, ref: branchRef || null, path: filePath || null, page, limit,
          commits: result.data.slice(0, limit).map(normalizeCommit),
          hasMore, nextPage: hasMore ? page + 1 : null, scope: "returned-page", ...rateMeta(result)
        };
      });
    },
    getFile(input: unknown) {
      return bounded(input, ["repo", "path", "ref", "offset", "maxChars"], async (args, signal) => {
        const ref = repositoryRef(args.repo);
        const filePath = safeRepoPath(args.path, "path", true)!;
        const branchRef = safeRef(args.ref);
        const offset = integer(args.offset, 0, 0, 10000000, "offset");
        const maxChars = integer(args.maxChars, 12000, 1, 50000, "maxChars");
        const encodedPath = filePath.split("/").map(encodeURIComponent).join("/");
        const suffix = branchRef ? `?ref=${encodeURIComponent(branchRef)}` : "";
        const result = await read(`/repos/${encodeURIComponent(ref.owner)}/${encodeURIComponent(ref.repo)}/contents/${encodedPath}${suffix}`, signal, 2 * 1024 * 1024);
        const raw = result.data;
        if (!raw || Array.isArray(raw) || raw.type !== "file") {
          return failure("UNSUPPORTED_CONTENT", "目标路径不是普通文件；API 明示的目录、符号链接、子模块等不支持");
        }
        const textContent = decodeUtf8Base64(raw, "GitHub 文件");
        if (offset > textContent.length) throw new InputError("offset 超出文件内容范围");
        const end = Math.min(textContent.length, offset + maxChars);
        return {
          ok: true, apiVersion: 1, source: "github-file", untrustedContent: true,
          repository: ref.fullName, path: clean(raw.path) || filePath, ref: branchRef || null, sha: clean(raw.sha) || null,
          url: clean(raw.html_url) || null, totalCharacters: textContent.length,
          content: textContent.slice(offset, end), offset, maxChars,
          complete: end === textContent.length, nextOffset: end < textContent.length ? end : null,
          ...rateMeta(result)
        };
      });
    },
    listMyRepositories(input: unknown) {
      return bounded(input, ["page", "limit", "visibility", "affiliation", "sort", "order"], async (args, signal) => {
        const page = integer(args.page, 1, 1, 100, "page"), limit = integer(args.limit, 10, 1, 20, "limit");
        const visibility = args.visibility ?? "all", affiliation = args.affiliation ?? "owner";
        const sort = args.sort ?? "updated", order = args.order ?? "desc";
        if (typeof visibility !== "string" || !["all", "public", "private"].includes(visibility)) throw new InputError("visibility 必须是 all、public 或 private");
        if (typeof affiliation !== "string" || !["owner", "collaborator", "organization_member", "all"].includes(affiliation)) throw new InputError("affiliation 必须是 owner、collaborator、organization_member 或 all");
        if (typeof sort !== "string" || !["created", "updated", "pushed", "full_name"].includes(sort)) throw new InputError("sort 必须是 created、updated、pushed 或 full_name");
        if (order !== "asc" && order !== "desc") throw new InputError("order 必须是 asc 或 desc");
        const params = new URLSearchParams({ per_page: String(limit), page: String(page), visibility: String(visibility), affiliation: affiliation === "all" ? "owner,collaborator,organization_member" : String(affiliation), sort: String(sort), direction: order });
        const result = await read(`/user/repos?${params}`, signal, undefined, true);
        if (!Array.isArray(result.data)) throw new Error("Invalid user repositories response");
        return {
          ok: true, apiVersion: 1, source: "github-my-repositories", untrustedContent: true, personalData: true,
          scope: "authenticated-user", page, limit, visibility, affiliation, sort, order,
          repositories: result.data.slice(0, limit).map(normalizeRepository),
          ...pageMeta(result.link, page), ...rateMeta(result)
        };
      });
    },
    checkStarred(input: unknown) {
      return bounded(input, ["repo"], async (args, signal) => {
        const ref = repositoryRef(args.repo);
        const headers = await deps.headers(signal);
        signal.throwIfAborted();
        if (!new Headers(headers).get("authorization")) throw Object.assign(new Error("Token required"), { kind: "setup" });
        if (!deps.status) throw new Error("Status reader unavailable");
        const result = await deps.status(`/user/starred/${encodeURIComponent(ref.owner)}/${encodeURIComponent(ref.repo)}`, { headers, signal, acceptedStatuses: [404] });
        signal.throwIfAborted();
        if (result.status !== 204 && result.status !== 404) throw new Error("Unexpected star status");
        return {
          ok: true, apiVersion: 1, source: "github-star-status", untrustedContent: true, personalData: true,
          repository: ref.fullName, starred: result.status === 204, scope: "current-token-visible", ...rateMeta(result)
        };
      });
    },
    listMyStars(input: unknown) {
      return bounded(input, ["page", "limit", "sort", "order"], async (args, signal) => {
        const page = integer(args.page, 1, 1, 100, "page"), limit = integer(args.limit, 10, 1, 20, "limit");
        const sort = args.sort ?? "created", order = args.order ?? "desc";
        if (typeof sort !== "string" || !["created", "updated"].includes(sort)) throw new InputError("sort 必须是 created 或 updated");
        if (order !== "asc" && order !== "desc") throw new InputError("order 必须是 asc 或 desc");
        const params = new URLSearchParams({ per_page: String(limit), page: String(page), sort: String(sort), direction: order });
        const result = await read(`/user/starred?${params}`, signal, undefined, true);
        if (!Array.isArray(result.data)) throw new Error("Invalid starred repositories response");
        return {
          ok: true, apiVersion: 1, source: "github-my-stars", untrustedContent: true, personalData: true,
          scope: "authenticated-user", page, limit, sort, order, repositories: result.data.slice(0, limit).map(normalizeRepository),
          ...pageMeta(result.link, page), ...rateMeta(result)
        };
      });
    },
    listNotifications(input: unknown) {
      return bounded(input, ["page", "limit", "unreadOnly", "participating", "subjectTypes", "excludeReasons", "since"], async (args, signal) => {
        const page = integer(args.page, 1, 1, 100, "page"), limit = integer(args.limit, 10, 1, 20, "limit");
        const unreadOnly = boolean(args.unreadOnly, true, "unreadOnly"), participating = boolean(args.participating, false, "participating");
        const subjectTypes = selection(args.subjectTypes, ["Issue", "PullRequest", "Discussion", "CheckSuite", "Commit", "Release", "RepositoryVulnerabilityAlert"], "subjectTypes", []);
        const excludeReasons = selection(args.excludeReasons, ["assign", "author", "ci_activity", "comment", "invitation", "manual", "mention", "review_requested", "security_alert", "state_change", "subscribed", "team_mention"], "excludeReasons", []);
        const since = timestamp(args.since);
        const params = new URLSearchParams({ per_page: String(limit), page: String(page), all: String(!unreadOnly), participating: String(participating) });
        if (since) params.set("since", since);
        const result = await read(`/notifications?${params}`, signal, undefined, true);
        if (!Array.isArray(result.data) || result.data.length > limit) throw new Error("Invalid notifications response");
        const notifications = result.data.map(normalizeNotification).filter(row => (!subjectTypes.length || subjectTypes.includes(row.subject.type)) && !excludeReasons.includes(row.reason));
        return {
          ok: true, apiVersion: 1, source: "github-notifications", untrustedContent: true, personalData: true,
          page, limit, unreadOnly, participating, marksRead: false, replyContentRead: false,
          filterScope: "returned-page", scannedCount: result.data.length, filteredCount: result.data.length - notifications.length,
          filters: { subjectTypes, excludeReasons, ...(since ? { since } : {}) }, notifications,
          ...pageMeta(result.link, page), ...rateMeta(result)
        };
      });
    },
    listReviews(input: unknown) {
      return bounded(input, ["repo", "number", "page", "limit"], async (args, signal) => {
        const ref = repositoryRef(args.repo), n = issueNumber(args.number);
        const page = integer(args.page, 1, 1, 100, "page"), limit = integer(args.limit, 10, 1, 20, "limit");
        const { result, pagination } = await discussionPage("review-summary", ref, n, page, limit, signal);
        return {
          ok: true, apiVersion: 1, source: "github-reviews", untrustedContent: true,
          repository: ref.fullName, number: n, commentType: "review-summary", page, limit, order: "asc",
          reviews: result.data.map(normalizeReview), coverage: commentCoverage("review-summary"),
          ...pagination, ...rateMeta(result)
        };
      });
    },
    getDiscussion(input: unknown) {
      return bounded(input, ["repo", "number", "kind", "include", "pages", "limit", "maxRequests", "excludeBots", "excludeAuthor", "bodyMaxChars"], async (args, signal) => {
        const ref = repositoryRef(args.repo), n = issueNumber(args.number);
        const kind = args.kind;
        if (kind !== "issue" && kind !== "pull_request") throw new InputError("kind 必须是 issue 或 pull_request；不猜测目标类型");
        const include = selection(args.include, kind === "issue" ? ["conversation"] : DISCUSSION_TYPES, "include", kind === "issue" ? ["conversation"] : DISCUSSION_TYPES) as DiscussionType[];
        const limit = integer(args.limit, 5, 1, 20, "limit"), maxRequests = integer(args.maxRequests, 3, 1, 3, "maxRequests");
        const bodyMaxChars = integer(args.bodyMaxChars, 1200, 1, 4000, "bodyMaxChars");
        const excludeBots = boolean(args.excludeBots, true, "excludeBots");
        const excludeAuthor = text(args.excludeAuthor, "excludeAuthor", 100);
        if (excludeAuthor && !/^[A-Za-z0-9][A-Za-z0-9-]*(\[bot\])?$/.test(excludeAuthor)) throw new InputError("excludeAuthor 必须是 GitHub login");
        const requestedPages = args.pages === undefined ? {} : object(args.pages, include);
        const pages = Object.fromEntries(include.map(type => [type, integer(requestedPages[type], 1, 1, 100, `pages.${type}`)]));
        // 三种来源固定同一账号快照，避免读取期间切换设置混合账号或重复读存储。
        const headers = { ...await deps.headers(signal) };
        signal.throwIfAborted();
        const coverage: any[] = [], events: any[] = [];
        let requestsUsed = 0, stopReason = "requested-pages-read", stopped = false;
        let firstError: ReturnType<typeof mapError> | undefined;
        for (const type of include) {
          const page = pages[type];
          if (stopped || requestsUsed >= maxRequests) {
            coverage.push({ commentType: type, page, limit, status: "not-read", complete: false });
            if (!stopped) stopReason = "request-budget";
            continue;
          }
          requestsUsed++;
          try {
            const { result, pagination } = await discussionPage(type, ref, n, page, limit, signal, headers);
            const raw = result.data.filter((row: any) => !(excludeBots && (row.user?.type === "Bot" || /\[bot\]$/i.test(clean(row.user?.login)))) && !(excludeAuthor && clean(row.user?.login).toLowerCase() === excludeAuthor.toLowerCase()));
            for (const row of raw) {
              const event = type === "review-summary" ? normalizeReview(row) : type === "inline-review" ? normalizeReviewComment(row) : normalizeComment(row);
              const body = boundedText(row.body, bodyMaxChars);
              events.push({ ...event, body: body.value, bodyComplete: body.complete, ...(body.characters !== undefined ? { bodyCharacters: body.characters } : {}), commentType: type });
            }
            coverage.push({ commentType: type, page, limit, status: "read", ...pagination, complete: page === 1 && !pagination.hasMore, scannedCount: result.data.length, filteredCount: result.data.length - raw.length });
          } catch (error) {
            const mapped = mapError(error);
            firstError ??= mapped;
            stopReason = "source-error";
            coverage.push({ commentType: type, page, limit, status: "error", complete: false, error: mapped.error });
            if (["RATE_LIMITED", "NEED_LOGIN", "NEED_SETUP", "FORBIDDEN", "TIMEOUT"].includes(mapped.error.code)) { firstError = mapped; stopped = true; stopReason = mapped.error.code; }
          }
        }
        // 排序仅作用于已读的各来源页面，不把它描述为整个 PR 的最新回复。
        events.sort((a, b) => String(b.submittedAt || b.createdAt || "").localeCompare(String(a.submittedAt || a.createdAt || "")));
        return {
          ok: !firstError, ...(firstError ? { error: firstError.error } : {}), apiVersion: 1, source: "github-discussion", untrustedContent: true,
          repository: ref.fullName, number: n, kind, url: `https://github.com/${ref.fullName}/${kind === "issue" ? "issues" : "pull"}/${n}`,
          scope: "returned-source-pages", includedTypes: include, excludedTypes: DISCUSSION_TYPES.filter(type => !include.includes(type)),
          limit, maxRequests, requestsUsed, stopReason, filters: { excludeBots, ...(excludeAuthor ? { excludeAuthor } : {}) },
          complete: coverage.every(source => source.complete), coverage, events
        };
      });
    },
    listReviewComments(input: unknown) {
      return bounded(input, ["repo", "number", "page", "limit", "sort", "order"], async (args, signal) => {
        const ref = repositoryRef(args.repo), n = issueNumber(args.number);
        const page = integer(args.page, 1, 1, 100, "page"), limit = integer(args.limit, 10, 1, 20, "limit");
        const sort = args.sort ?? "created", order = args.order ?? "asc";
        if (typeof sort !== "string" || !["created", "updated"].includes(sort)) throw new InputError("sort 必须是 created 或 updated");
        if (order !== "asc" && order !== "desc") throw new InputError("order 必须是 asc 或 desc");
        const params = new URLSearchParams({ per_page: String(limit), page: String(page), sort: String(sort), direction: order });
        const result = await read(`/repos/${encodeURIComponent(ref.owner)}/${encodeURIComponent(ref.repo)}/pulls/${n}/comments?${params}`, signal);
        if (!Array.isArray(result.data)) throw new Error("Invalid review comments response");
        return {
          ok: true, apiVersion: 1, source: "github-review-comments", untrustedContent: true,
          repository: ref.fullName, number: n, commentType: "inline-review", page, limit, sort, order,
          comments: result.data.slice(0, limit).map(normalizeReviewComment), coverage: commentCoverage("inline-review"),
          ...pageMeta(result.link, page), ...rateMeta(result)
        };
      });
    },
    getTrending(input: unknown) {
      return bounded(input, ["period", "limit"], async (args, signal) => {
        const period = args.period ?? "daily";
        if (!["daily", "weekly", "monthly"].includes(String(period))) throw new InputError("period 必须是 daily、weekly 或 monthly");
        const limit = integer(args.limit, 10, 1, 25, "limit");
        if (!deps.trending) throw new Error("GitHub Trending provider unavailable");
        const result = await deps.trending({ topN: limit, since: period as "daily" | "weekly" | "monthly", signal });
        return {
          ok: true, apiVersion: 1, source: "github-trending", untrustedContent: true,
          period, limit, sourceLabel: result.sourceLabel || null,
          repositories: (Array.isArray(result.repos) ? result.repos : []).slice(0, limit).map((repo: any) => ({
            rank: count(repo.rank), fullName: clean(repo.fullName), owner: clean(repo.owner), name: clean(repo.name),
            url: clean(repo.url), description: repo.description ? clean(repo.description) : null,
            language: repo.language ? clean(repo.language) : null, stars: count(repo.stars),
            periodStars: count(repo.todayStars)
          }))
        };
      });
    },
    getCurrentPage(input: unknown) {
      return bounded(input, ["origin", "include", "maxChars", "offset", "commentsLimit"], async (args) => {
        const originFilter = args.origin === undefined ? undefined : String(args.origin);
        if (originFilter !== undefined && originFilter !== "browser-tab" && originFilter !== "tab-project") {
          throw new InputError("origin 必须是 browser-tab 或 tab-project");
        }
        const allowedInclude = new Set(["repo", "readme", "issue", "pr", "comments", "file"]);
        const rawInclude = args.include;
        if (rawInclude !== undefined && (!Array.isArray(rawInclude) || rawInclude.length < 1 || rawInclude.length > 6 || rawInclude.some((x: unknown) => typeof x !== "string" || !allowedInclude.has(x)))) {
          throw new InputError("include 必须是 repo/readme/issue/pr/comments/file 的非空数组");
        }
        const maxChars = integer(args.maxChars, 12000, 1, 50000, "maxChars");
        const offset = integer(args.offset, 0, 0, 10000000, "offset");
        const commentsLimit = integer(args.commentsLimit, 10, 1, 20, "commentsLimit");
        const canQueryTabs = typeof deps.queryTabs === "function";
        const canReadUi = typeof deps.readUiContext === "function";
        if (!canQueryTabs && !canReadUi) return failure("NEED_SETUP", "当前运行环境不支持读取浏览器标签页或 TabProject 页面状态");

        type GitHubCandidate = { origin: "browser-tab" | "tab-project"; kind: string; repo: string; number?: number; path?: string; ref?: string; url: string; active: boolean };
        const candidates: GitHubCandidate[] = [];
        const seenUrls = new Set<string>();

        if (originFilter !== "tab-project" && canQueryTabs) {
          const [activeTabs, ghTabs] = await Promise.all([
            deps.queryTabs!({ active: true, lastFocusedWindow: true }).catch(() => []),
            deps.queryTabs!({ url: "*://github.com/*" }).catch(() => [])
          ]);
          const orderedTabs = [
            ...activeTabs,
            ...[...ghTabs].sort((a, b) => Number(b.lastAccessed || 0) - Number(a.lastAccessed || 0))
          ];
          for (const tab of orderedTabs) {
            const parsed = parseGitHubTab(tab);
            if (!parsed || seenUrls.has(parsed.url)) continue;
            seenUrls.add(parsed.url);
            if (candidates.length < 10) candidates.push({ origin: "browser-tab", ...parsed });
          }
        }

        if (originFilter !== "browser-tab" && canReadUi) {
          const ui = await deps.readUiContext!().catch(() => null);
          if (ui && ui.repo) {
            const url = ui.kind === "issue" && ui.number ? `https://github.com/${ui.repo}/issues/${ui.number}`
              : ui.kind === "pr" && ui.number ? `https://github.com/${ui.repo}/pull/${ui.number}`
              : `https://github.com/${ui.repo}`;
            if (!seenUrls.has(url)) {
              seenUrls.add(url);
              candidates.push({
                origin: "tab-project",
                kind: ui.kind,
                repo: ui.repo,
                ...(ui.number ? { number: ui.number } : {}),
                ...(ui.path ? { path: ui.path } : {}),
                ...(ui.ref ? { ref: ui.ref } : {}),
                url,
                active: false
              });
            }
          }
        }

        if (!candidates.length) {
          return failure("NOT_FOUND", originFilter === "tab-project" ? "TabProject 内部当前没有打开中的 GitHub 仓库" : "当前没有打开中的 GitHub 仓库/Issue/PR/文件标签页", { searchScope: originFilter || "all-open-sources" });
        }
        if (candidates.length > 1) {
          return {
            ok: true, apiVersion: 1, source: "github-current-page", untrustedContent: true,
            needsConfirmation: true,
            candidates: candidates.map(({ origin, kind, repo, number, path, url }) => ({ origin, kind, repo, ...(number ? { number } : {}), ...(path ? { path } : {}), url })),
            message: "检测到多个打开中的 GitHub 页面，未自动拉取 README 或评论；请向用户确认或指定 origin。"
          };
        }
        const selected = candidates[0];
        const selectionScope = selected.origin;

        const defaultInclude = selected.kind === "issue" ? ["issue", "comments"]
          : selected.kind === "pr" ? ["pr", "comments"]
          : selected.kind === "file" ? ["file"]
          : ["repo", "readme"];
        const include = new Set<string>((rawInclude as string[] | undefined) ?? defaultInclude);
        const timeoutMs = args.timeoutMs;
        const opt = timeoutMs !== undefined ? { timeoutMs } : {};

        const [repoRes, readmeRes, issueRes, prRes, commentsRes, fileRes] = await Promise.all([
          include.has("repo") ? api.getRepository({ repo: selected.repo, ...opt }).catch(() => failure("UPSTREAM_ERROR", "仓库信息读取失败")) : Promise.resolve(undefined),
          include.has("readme") ? api.getReadme({ repo: selected.repo, offset, maxChars, ...opt }).catch(() => failure("UPSTREAM_ERROR", "README 读取失败")) : Promise.resolve(undefined),
          include.has("issue") && selected.number ? api.getIssueOrPull({ repo: selected.repo, number: selected.number, ...opt }).catch(() => failure("UPSTREAM_ERROR", "Issue 读取失败")) : Promise.resolve(undefined),
          include.has("pr") && selected.number ? api.getIssueOrPull({ repo: selected.repo, number: selected.number, ...opt }).catch(() => failure("UPSTREAM_ERROR", "PR 读取失败")) : Promise.resolve(undefined),
          include.has("comments") && selected.number ? api.listComments({ repo: selected.repo, number: selected.number, limit: commentsLimit, ...opt }).catch(() => failure("UPSTREAM_ERROR", "评论读取失败")) : Promise.resolve(undefined),
          include.has("file") && selected.path ? api.getFile({ repo: selected.repo, path: selected.path, ...(selected.ref ? { ref: selected.ref } : {}), offset, maxChars, ...opt }).catch(() => failure("UPSTREAM_ERROR", "文件读取失败")) : Promise.resolve(undefined)
        ]);

        const output: Record<string, any> = {
          ok: true, apiVersion: 1, source: "github-current-page", untrustedContent: true,
          origin: selected.origin, searchScope: selectionScope, tabActive: selected.active, kind: selected.kind,
          repository: selected.repo, url: selected.url,
          ...(selected.number ? { number: selected.number } : {}),
          ...(selected.path ? { path: selected.path, ref: selected.ref } : {})
        };
        if (repoRes) { if (repoRes.ok) output.item = repoRes.repository; else output.repoError = repoRes.error; }
        if (readmeRes) { if (readmeRes.ok) output.markdown = readmeRes.markdown; else output.readmeError = readmeRes.error; }
        if (issueRes) { if (issueRes.ok) output.item = issueRes.item; else output.issueError = issueRes.error; }
        if (prRes) { if (prRes.ok) output.item = prRes.item; else output.prError = prRes.error; }
        if (commentsRes) { if (commentsRes.ok) output.comments = commentsRes.comments; else output.commentsError = commentsRes.error; }
        if (fileRes) { if (fileRes.ok) output.markdown = fileRes.content; else output.fileError = fileRes.error; }
        return output;
      });
    }
  };
  return Object.freeze(api);
}
