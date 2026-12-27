import { createBilibiliReadOnlyApi } from "../bilibili/readonly-api";
import { bindReadNamespace, READONLY_METHOD_DEFINITIONS, READONLY_PROTOCOL, READONLY_CONTRACT_ID } from "./catalog";
import { createHandoffReadOnlyApi } from './handoff-api';
import { readReadOnlyUiContext } from "./ui-context";

// 只在显式调用时加载站点服务；本入口不挂载工作区、不读取本地个人资料。
let githubApiPromise: Promise<ReturnType<typeof import("../github/readonly-api").createGitHubReadOnlyApi>> | undefined;
async function getGithubApi() {
  if (!githubApiPromise) {
    githubApiPromise = Promise.all([
      import("../github/readonly-api"),
      import("../github/api-client")
    ]).then(([{ createGitHubReadOnlyApi }, { loadGitHubReadHeaders, readGitHubJson, readGitHubStatus }]) =>
      createGitHubReadOnlyApi({
        headers: signal => loadGitHubReadHeaders(signal),
        json: (path, options) => readGitHubJson(path, options),
        status: (path, options) => readGitHubStatus(path, options),
        trending: async options => {
          const { fetchGitHubTrendingTopRepos } = await import("../github/trending-digest");
          return fetchGitHubTrendingTopRepos(options);
        },
        queryTabs: async queryInfo => {
          const tabsApi = (globalThis as any).chrome?.tabs;
          if (typeof tabsApi?.query !== "function") return [];
          return tabsApi.query(queryInfo);
        },
        readUiContext: async () => (await readReadOnlyUiContext()).github
      })
    );
  }
  return githubApiPromise;
}

const github = bindReadNamespace("github", getGithubApi);

let favoritesApiPromise: Promise<ReturnType<typeof import("../bilibili/readonly-favorites").createBiliFavoritesReadOnlyApi>> | undefined;
async function getFavoritesApi() {
  if (!favoritesApiPromise) {
    favoritesApiPromise = Promise.all([
      import("../bilibili/readonly-favorites"),
      import("../services/bilibili.service")
    ]).then(([{ createBiliFavoritesReadOnlyApi }, { bilibiliService }]) => createBiliFavoritesReadOnlyApi({
      json: (path, signal) => bilibiliService.api(`https://api.bilibili.com${path}`, { method: "GET", redirect: "error", signal }),
      transcript: (params, signal) => bilibiliVideos.getTranscript(params, signal)
    }));
  }
  return favoritesApiPromise;
}

const bilibiliVideos = createBilibiliReadOnlyApi({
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
  },
  async queryTabs(queryInfo) {
    const tabsApi = (globalThis as any).chrome?.tabs;
    if (typeof tabsApi?.query !== "function") return [];
    return tabsApi.query(queryInfo);
  },
  async readUiContext() {
    return (await readReadOnlyUiContext()).bilibili;
  },
  async aiSummary(params, signal) {
    const favoritesApi = await getFavoritesApi();
    signal.throwIfAborted();
    return favoritesApi.getAiSummary(params, signal);
  },
  async readPlayback(tabId, signal) {
    signal.throwIfAborted();
    const scriptingApi = (globalThis as any).chrome?.scripting;
    if (typeof scriptingApi?.executeScript !== "function") return null;
    const [res] = await scriptingApi.executeScript({
      target: { tabId },
      func: () => {
        const video = document.querySelector("video");
        if (!video) return null;
        return {
          currentTime: Number.isFinite(video.currentTime) ? Math.round(video.currentTime * 10) / 10 : null,
          duration: Number.isFinite(video.duration) ? Math.round(video.duration * 10) / 10 : null,
          paused: typeof video.paused === "boolean" ? video.paused : null
        };
      }
    });
    signal.throwIfAborted();
    return res?.result ?? null;
  }
});

const bilibili = bindReadNamespace("bilibili", async action => Object.hasOwn(bilibiliVideos, action) ? bilibiliVideos : getFavoritesApi());

let todoistApiPromise: Promise<ReturnType<typeof import("../todoist/readonly-api").createTodoistReadOnlyApi>> | undefined;
async function getTodoistApi() {
  if (!todoistApiPromise) {
    todoistApiPromise = Promise.all([
      import("../todoist/readonly-api"),
      import("../todoist/read-client")
    ]).then(([{ createTodoistReadOnlyApi }, { readTodoistJson, createTodoistReadSession }]) => createTodoistReadOnlyApi({ json: readTodoistJson, session: createTodoistReadSession }));
  }
  return todoistApiPromise;
}
const todoist = bindReadNamespace("todoist", getTodoistApi);

let resourceDepsPromise: Promise<import("./resource-common").ResourceReadDeps> | undefined;
const getResourceDeps = () => resourceDepsPromise ??= import("./resource-runtime").then(module => module.createLocalResourceReadDeps());
let libraryPromise: Promise<ReturnType<typeof import("./library-api").createLibraryReadOnlyApi>> | undefined;
let rssPromise: Promise<ReturnType<typeof import("./rss-api").createRssReadOnlyApi>> | undefined;
const library = bindReadNamespace("library", () => libraryPromise ??= Promise.all([import("./library-api"), getResourceDeps()]).then(([module, deps]) => module.createLibraryReadOnlyApi(deps)));
const rss = bindReadNamespace("rss", () => rssPromise ??= Promise.all([import("./rss-api"), getResourceDeps()]).then(([module, deps]) => module.createRssReadOnlyApi(deps)));

export const readOnlyApi = Object.freeze({
  apiVersion: 1,
  capabilities() {
    return { apiVersion: 1, readOnly: true, protocol: READONLY_PROTOCOL, contractId: READONLY_CONTRACT_ID, methods: READONLY_METHOD_DEFINITIONS };
  },
  bilibili, github, todoist, library, rss, handoff: createHandoffReadOnlyApi()
});
