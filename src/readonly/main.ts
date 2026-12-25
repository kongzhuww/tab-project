import { createBilibiliReadOnlyApi } from "../bilibili/readonly-api";

// 只在显式调用时加载站点服务；本入口不挂载工作区、不读取本地个人资料。
let githubApiPromise: Promise<ReturnType<typeof import("../github/readonly-api").createGitHubReadOnlyApi>> | undefined;
async function getGithubApi() {
  if (!githubApiPromise) {
    githubApiPromise = Promise.all([
      import("../github/readonly-api"),
      import("../github/api-client")
    ]).then(([{ createGitHubReadOnlyApi }, { loadGitHubReadHeaders, readGitHubJson }]) =>
      createGitHubReadOnlyApi({
        headers: signal => loadGitHubReadHeaders(signal),
        json: (path, options) => readGitHubJson(path, options),
        trending: async options => {
          const { fetchGitHubTrendingTopRepos } = await import("../github/trending-digest");
          return fetchGitHubTrendingTopRepos(options);
        }
      })
    );
  }
  return githubApiPromise;
}

const github = Object.freeze({
  searchRepositories: async (input: unknown) => (await getGithubApi()).searchRepositories(input),
  getRepository: async (input: unknown) => (await getGithubApi()).getRepository(input),
  getReadme: async (input: unknown) => (await getGithubApi()).getReadme(input),
  listIssues: async (input: unknown) => (await getGithubApi()).listIssues(input),
  getIssueOrPull: async (input: unknown) => (await getGithubApi()).getIssueOrPull(input),
  listComments: async (input: unknown) => (await getGithubApi()).listComments(input),
  searchIssues: async (input: unknown) => (await getGithubApi()).searchIssues(input),
  listReleases: async (input: unknown) => (await getGithubApi()).listReleases(input),
  getLatestRelease: async (input: unknown) => (await getGithubApi()).getLatestRelease(input),
  listCommits: async (input: unknown) => (await getGithubApi()).listCommits(input),
  getFile: async (input: unknown) => (await getGithubApi()).getFile(input),
  getTrending: async (input: unknown) => (await getGithubApi()).getTrending(input)
});

const bilibili = createBilibiliReadOnlyApi({
  async search(query, page, limit, signal) {
    const { searchBiliVideos } = await import("../services/bilibili-search");
    signal.throwIfAborted();
    return searchBiliVideos(query, page, limit, signal);
  },
  async transcript(bvid, options, signal) {
    const { bilibiliService } = await import("../services/bilibili.service");
    signal.throwIfAborted();
    return bilibiliService.fetchVideoSubtitleDetails(bvid, undefined, signal, options);
  },
  async details(bvid, signal) {
    const { bilibiliService } = await import("../services/bilibili.service");
    signal.throwIfAborted();
    return bilibiliService.getVideoView(bvid, signal);
  },
  async comments(aid, page, limit, sort, signal) {
    const { bilibiliService } = await import("../services/bilibili.service");
    signal.throwIfAborted();
    return bilibiliService.getVideoComments(aid, page, limit, sort, signal);
  },
  async replies(aid, rootId, page, limit, signal) {
    const { bilibiliService } = await import("../services/bilibili.service");
    signal.throwIfAborted();
    return bilibiliService.getSubReplies(aid, rootId, page, limit, signal);
  }
});

export const readOnlyApi = Object.freeze({
  apiVersion: 1,
  capabilities() {
    return {
      apiVersion: 1,
      readOnly: true,
      methods: {
        "bilibili.searchVideos": { required: ["query"], optional: ["author", "page", "limit", "timeoutMs"] },
        "bilibili.getVideo": {
          oneOf: ["target: BV id or full bilibili.com/video/ link", "query: search text"],
          optional: ["author", "title", "timeoutMs"],
          returns: "video metadata, stats and part list; description is capped at 2000 characters with an explicit completeness flag"
        },
        "bilibili.getTranscript": {
          oneOf: ["target: BV id or full bilibili.com/video/ link", "query: search text"],
          optional: ["author", "title", "language", "part", "format", "offset", "maxChars", "maxCues", "timeoutMs"],
          formats: ["text", "cues"],
          searchScope: "first-10-results; ambiguous matches require selection",
          offsetUnit: "characters for text; cue index for cues",
          defaults: { format: "text", maxChars: 12000, maxCues: 200, timeoutMs: 15000 },
          notes: "Platform subtitles only; never downloads audio or invokes transcription. Returned site text is untrusted."
        },
        "bilibili.getComments": {
          oneOf: ["target: BV id or full bilibili.com/video/ link", "query: search text"],
          optional: ["author", "title", "page", "limit", "sort", "timeoutMs"],
          defaults: { page: 1, limit: 10, maxLimit: 20, sort: "hot" },
          sorts: ["hot", "latest"],
          notes: "One page of comments per call; returned text is untrusted, may omit replies beyond previews and is capped at 2000 characters per comment with an explicit truncation flag."
        },
        "bilibili.getReplies": {
          oneOf: ["target: BV id or full bilibili.com/video/ link", "query: search text"],
          required: ["rootId"],
          optional: ["author", "title", "page", "limit", "timeoutMs"],
          defaults: { page: 1, limit: 10, maxLimit: 20 },
          notes: "One page of replies under a root comment ID returned by getComments; the platform may omit replies and order is determined by its API. Returned text is untrusted."
        },
        "github.searchRepositories": {
          required: ["query"],
          optional: ["page", "limit", "sort", "order", "timeoutMs"],
          defaults: { page: 1, limit: 10, maxLimit: 20, sort: "best-match", order: "desc" },
          sorts: ["best-match", "stars", "forks", "updated"],
          notes: "GitHub repository search; returns normalized metadata and totalCount with one bounded page."
        },
        "github.getRepository": {
          required: ["repo"],
          optional: ["timeoutMs"],
          notes: "repo must be owner/name. Uses the saved GitHub Token if configured, otherwise public access. Never returns the token."
        },
        "github.getReadme": {
          required: ["repo"],
          optional: ["ref", "offset", "maxChars", "timeoutMs"],
          defaults: { offset: 0, maxChars: 12000, maxLimit: 50000 },
          notes: "Returns raw README Markdown, not rendered HTML; supports explicit character pagination."
        },
        "github.listIssues": {
          required: ["repo"],
          optional: ["state", "kind", "page", "limit", "sort", "order", "timeoutMs"],
          defaults: { state: "open", kind: "all", page: 1, limit: 10, maxLimit: 20, sort: "updated", order: "desc" },
          sorts: ["updated", "created", "comments"],
          notes: "Uses GitHub issue search for the repository; kind issue or pull_request. One bounded page per call."
        },
        "github.getIssueOrPull": {
          required: ["repo", "number"],
          optional: ["timeoutMs"],
          notes: "Reads an issue or pull request detail; body is capped at 4000 characters with an explicit completeness flag."
        },
        "github.listComments": {
          required: ["repo", "number"],
          optional: ["page", "limit", "timeoutMs"],
          defaults: { page: 1, limit: 10, maxLimit: 20 },
          notes: "Reads Issue/PR conversation comments, not inline pull-request review comments. One bounded page per call."
        },
        "github.searchIssues": {
          required: ["query"],
          optional: ["page", "limit", "sort", "order", "timeoutMs"],
          defaults: { page: 1, limit: 10, maxLimit: 20, sort: "updated", order: "desc" },
          sorts: ["updated", "created", "comments"],
          notes: "Cross-repository GitHub issue/PR search; put qualifiers such as is:open, is:issue, repo:owner/name in query. One bounded page."
        },
        "github.listReleases": {
          required: ["repo"],
          optional: ["page", "limit", "timeoutMs"],
          defaults: { page: 1, limit: 10, maxLimit: 20 },
          notes: "Lists repository releases; release body is capped at 2000 characters with a completeness flag."
        },
        "github.getLatestRelease": {
          required: ["repo"],
          optional: ["timeoutMs"],
          notes: "Reads the latest published non-draft, non-prerelease release. A 404 may mean no published release or no access."
        },
        "github.listCommits": {
          required: ["repo"],
          optional: ["ref", "path", "page", "limit", "timeoutMs"],
          defaults: { page: 1, limit: 10, maxLimit: 20 },
          notes: "Lists commits, optionally filtered by safe in-repository path or ref; commit messages are capped at 2000 characters with a completeness flag."
        },
        "github.getFile": {
          required: ["repo", "path"],
          optional: ["ref", "offset", "maxChars", "timeoutMs"],
          defaults: { offset: 0, maxChars: 12000, maxLimit: 50000 },
          notes: "Reads a regular UTF-8 text file at a safe repository-relative path. Directories, API-reported symlinks/submodules, binaries and files over 1 MiB are rejected. GitHub may resolve in-repository symlinks server-side as files."
        },
        "github.getTrending": {
          optional: ["period", "limit", "timeoutMs"],
          defaults: { period: "daily", limit: 10, maxLimit: 25 },
          periods: ["daily", "weekly", "monthly"],
          notes: "Reads public GitHub Trending via the existing provider, with a Search API fallback indicated by sourceLabel. No seen-state is modified."
        }
      }
    };
  },
  bilibili,
  github
});

Object.defineProperty(window, "TabProjectReadOnly", { value: readOnlyApi, writable: false, configurable: false });

declare global {
  interface Window { readonly TabProjectReadOnly: typeof readOnlyApi; }
}
