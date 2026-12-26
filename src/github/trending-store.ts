import { reactive } from "vue";
import { createReadResource } from "../sdk/data/read-resource";
import { fetchRepos, type GitHubTrendingRepo } from "./trending-service";
export type { GitHubTrendingRepo } from "./trending-service";

const publicDiscovery = Symbol("public-github-discovery");
const discovery = createReadResource({
  load: fetchRepos,
  timeoutMs: 45000,
  classify: result => result.partial ? "partial" : result.repos.length ? "ready" : "empty",
  failure: (error, retained) => ({
    message: error instanceof DOMException && error.name === "TimeoutError"
      ? "数据源读取超过整体45秒上限，请手动刷新；没有继续请求备用源。"
      : retained ? "刷新失败，保留同一时间范围的上次读取结果；请检查网络或额度后手动刷新。"
        : "数据源读取失败或超时；未使用内置样例，请稍后手动刷新。"
  })
});

export interface GitHubTrendingState {
  currentTab: "stars" | "trending";
  rangeText: string;
  sinceDays: number;
  readonly phase: typeof discovery.state.phase;
  readonly repos: GitHubTrendingRepo[];
  readonly isLoading: boolean;
  readonly errorMessage: string;
  readonly sourceText: string;
  readonly fetchedAt: number;
  readonly hasLoaded: boolean;
}

export const gitHubTrendingState = reactive<GitHubTrendingState>({
  currentTab: "stars", rangeText: "近 7 天", sinceDays: 7,
  get phase() { return discovery.state.phase; },
  get repos() { return discovery.state.data?.repos ?? []; },
  get isLoading() { return discovery.loading; },
  get errorMessage() { return discovery.state.error; },
  get sourceText() { return discovery.state.data?.sourceText ?? ""; },
  get fetchedAt() { return discovery.state.updatedAt; },
  get hasLoaded() { return discovery.state.data !== undefined; }
});

export type GitHubTrendingAction = "switch-tab" | "switch-range" | "refresh" | "select-repo";
export type GitHubTrendingActionHandler = (action: GitHubTrendingAction, payload?: any) => void;
const actionHandlers = new Set<GitHubTrendingActionHandler>();
let viewSignal: AbortSignal | undefined;

export const gitHubTrendingController = {
  get state() { return gitHubTrendingState; },
  // View attachment permits starting reads; detaching does not cancel an
  // already requested read. Range changes still replace the old session.
  attachView(signal: AbortSignal): () => void {
    viewSignal = signal;
    if (!signal.aborted && !gitHubTrendingState.hasLoaded && !discovery.loading) void this.refresh();
    return () => {
      if (viewSignal === signal) viewSignal = undefined;
    };
  },
  switchTab(tab: "stars" | "trending") {
    gitHubTrendingState.currentTab = tab;
    this.dispatch("switch-tab", tab);
  },
  async switchRange(days: number, _text?: string) {
    if (!viewSignal || viewSignal.aborted || ![1, 7, 30].includes(days) || days === gitHubTrendingState.sinceDays) return;
    discovery.reset();
    Object.assign(gitHubTrendingState, { sinceDays: days, rangeText: `近 ${days} 天` });
    this.dispatch("switch-range", { days, text: gitHubTrendingState.rangeText });
    await this.refresh();
  },
  async refresh() {
    if (!viewSignal || viewSignal.aborted) return;
    const days = gitHubTrendingState.sinceDays;
    const joined = discovery.loading;
    await discovery.read(publicDiscovery, days, true);
    if (!joined && gitHubTrendingState.sinceDays === days && !discovery.loading) this.dispatch("refresh");
  },
  selectRepo(repo: GitHubTrendingRepo) { this.dispatch("select-repo", repo); },
  onAction(handler: GitHubTrendingActionHandler): () => void {
    actionHandlers.add(handler); return () => { actionHandlers.delete(handler); };
  },
  dispatch(action: GitHubTrendingAction, payload?: any) {
    for (const handler of actionHandlers) { try { handler(action, payload); } catch { /* Isolate optional compatibility observers. */ } }
  }
};
