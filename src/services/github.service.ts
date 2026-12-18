import { notifications } from "../sdk/notifications";
import { snapshotMemberships, restoreUnchangedMemberships, type Memberships } from "../github/batch-group-undo";
/**
 * GitHubService - GitHub Star repository, category and AI-analysis business service.
 * 物理抽离并彻底归仓 newtab-github.js
 * Owns REST/cache/category state and explicit AI/Archify operations; publishes view snapshots.
 * Legacy profile/native n8n consumers are separate, not an active n8n workspace or automatic sync loop.
 */

import { githubStatusController } from "../github/store";
import { starBoardData } from "../github/stars-board-data";
import { githubFolderController } from "../github/folders";
import { githubHeroController } from "../github/hero";
import { githubRepositoryController } from "../github/repositories";
import { githubBatchBarController } from "../github/batch-bar";
import { githubRepoDetailController } from "../github/repo-detail-store";
import { categoryFeedback, type CategoryData } from "../github/category-storage";
import type { GitHubUserList } from "../github/lists-client";
import { loadLocalStarGroups, changeLocalStarGroups, projectLocalStarGroups, addLocalGroup, addLocalContainer, removeLocalGroup, renameLocalGroup, renameDefaultLocalGroup, pinLocalGroup, togglePinLocalGroup, reorderLocalGroups, moveLocalGroupNode, unwrapLocalContainer, toggleCollapsedLocalGroup, assignLocalGroup, moveLocalGroup, DEFAULT_STAR_FOLDER_NAME, type LocalStarGroups } from "../github/local-star-groups";
import { githubAiJob } from "../github/ai-job";
import { REPOSITORY_DRAG_TYPE } from "../github/repository-drag";
import { readAiReadme } from "../github/ai-request";
import { watchLocalStorageKeys } from "../core/storage-repo";
import { taskScheduler } from "../core/task-scheduler";
import { appDialog } from "../core/app-dialog.store";
import { createGitHubReadHeaders, GitHubReadError } from "../github/api-client";
import { readGitHubResponse } from "../github/read-request";
import { inspectGitHubStar, submitGitHubStar } from "../github/star-request";
import {
  applyOptimisticStarRemovalToState,
  collectUniqueStarRepos,
  fetchAllGitHubStarRepositories,
  fetchGitHubStarredWithRetry,
  rollbackOptimisticStarRemovalState,
  type OptimisticStarRemovalRecord
} from "./github-star-ops";
import {
  CancellableWriteQueue,
  PrefetchBuffer,
  ShortTtlTombstoneMap,
  runOptimisticUndoableRemoval
} from "../sdk/collections";
import { patchRemark, readRemarks, isRemarkStorageBusy, GH_REMARKS_KEY } from "../github/remark-storage";
import {
  getGitHubSearchRule,
  onGitHubSearchRuleChange,
  setGitHubSearchRule as setSharedSearchRule
} from "../github/search-rule";
import {
  GH_USED_CATEGORY,
  GH_REPO_REMARKS_KEY,
  GH_SEARCH_SYNONYMS,
  GH_AI_CONFIG_KEY,
  USER_GEMINI_MODEL,
  DEFAULT_GH_AI_CONFIG,
  type GitHubSearchRule,
  type GitHubAiConfig,
  type GitHubRawRepo
} from "../github/constants";
import {
  parseStarTotalFromLink,
  filterStarredRepos
} from "../github/star-repo-filters";
import {
  loadGitHubInitialStorage,
  persistGitHubPageCache,
  persistGitHubListsPool,
  readGitHubListsPool,
  readGitHubAccountCredentialsFromStorage,
  writeGitHubAccountCredentialsToStorage
} from "./github-cache-repo";
import {
  analyzeGitHubRepoWithAi,
  testGitHubAiConnection,
  executeGitHubAiJob
} from "./github-ai-analysis";
import {
  buildGitHubFolderViews,
  buildGitHubHeroSnapshot,
  buildGitHubRepositoriesSnapshot
} from "./github-board-publisher";
type StarWriteOutcome = "saved" | "local-failed" | "rejected" | "unknown";
type GitHubReadSession = { signal: AbortSignal; controller: AbortController; detach: () => void };

declare const chrome: any;

export {
  GH_USED_CATEGORY,
  GH_REPO_REMARKS_KEY,
  GH_SEARCH_SYNONYMS,
  GH_AI_CONFIG_KEY,
  USER_GEMINI_MODEL,
  DEFAULT_GH_AI_CONFIG
};
export type { GitHubSearchRule, GitHubAiConfig, GitHubRawRepo };

export class GitHubService {
  private static instance: GitHubService;
  private viewReadSignal?: AbortSignal;
  private readSession?: GitHubReadSession;
  private pageReadVersion = 0;
  private pageRequest?: AbortController;
  private initializing = false;
  private starWrites = 0;
  private accountRevision = 0;
  private configuredUser = "";
  private starConfirmationPending = false;
  private verifyingStars = false;
  private starVerificationSession?: GitHubReadSession;
  private uncertainStars = new Map<string, { owner: string; repo: GitHubRawRepo }>();
  private pendingInitialization?: { user: string; token: string };
  private pendingPage?: number;
  private pendingFullRead = false;
  private starWriteQueue?: CancellableWriteQueue;
  private starPrefetchTimer?: ReturnType<typeof setTimeout> | null;
  private recentlyUnstarred?: ShortTtlTombstoneMap;
  private pendingUnstars?: Set<string>;
  private nextStarBuffer?: PrefetchBuffer<GitHubRawRepo>;

  private getStarBuffer(): PrefetchBuffer<GitHubRawRepo> {
    if (!this.nextStarBuffer) {
      this.nextStarBuffer = new PrefetchBuffer<GitHubRawRepo>();
    }
    return this.nextStarBuffer;
  }

  private getTombstoneMap(): ShortTtlTombstoneMap {
    if (!this.recentlyUnstarred) this.recentlyUnstarred = new ShortTtlTombstoneMap(12_000);
    return this.recentlyUnstarred;
  }

  private getStarWriteQueue(): CancellableWriteQueue {
    if (!this.starWriteQueue) this.starWriteQueue = new CancellableWriteQueue();
    return this.starWriteQueue;
  }

  private getPendingUnstars(): Set<string> {
    if (!this.pendingUnstars) this.pendingUnstars = new Set();
    return this.pendingUnstars;
  }

  private cancelScheduledStarPrefetch(): void {
    if (this.starPrefetchTimer !== undefined && this.starPrefetchTimer !== null) {
      clearTimeout(this.starPrefetchTimer);
      this.starPrefetchTimer = null;
    }
  }

  private resetStarPrefetchBuffer(owner = this.cacheKey, nextApiPage = 2, hasMore = false): void {
    this.cancelScheduledStarPrefetch();
    this.getStarBuffer().reset(owner, 1, hasMore, nextApiPage);
  }

  private addUnstarTombstone(owner: string, fullName: string): void {
    if (!owner || !fullName) return;
    this.getTombstoneMap().mark(owner, fullName.toLowerCase());
  }

  private removeUnstarTombstone(owner: string, fullName: string): void {
    if (!owner || !fullName) return;
    this.getTombstoneMap().unmark(owner, fullName.toLowerCase());
  }

  private isUnstarTombstoned(owner: string, fullName: string): boolean {
    if (!owner || !fullName) return false;
    return this.getTombstoneMap().has(owner, fullName.toLowerCase());
  }

  private enqueueStarWrite<T>(
    taskFn: () => Promise<T>,
    minInterval = 650,
    options?: { signal?: AbortSignal; onCancelled?: () => T }
  ): Promise<T> {
    return this.getStarWriteQueue().enqueue(taskFn, minInterval, options);
  }

  public setRepositoryViewSignal(signal: AbortSignal): void { this.viewReadSignal = signal; }

  private pauseRepositoryReads(): void {
    this.cancelScheduledStarPrefetch();
    this.pageRequest?.abort(); this.pageRequest = undefined;
    this.readSession?.detach();
    this.readSession?.controller.abort();
    this.readSession = undefined;
    ++this.pageReadVersion;
    this.loadingPage = 0; this.loadingAllStars = false; this.initializing = false; this.listsLoading = false;
    this.publishBoardLoading();
  }

  private getReadSession(): GitHubReadSession | undefined {
    if (this.starWrites || this.viewReadSignal?.aborted) return;
    if (this.readSession && !this.readSession.signal.aborted) return this.readSession;
    const controller = new AbortController();
    const parent = this.viewReadSignal;
    const session: GitHubReadSession = { controller, signal: controller.signal, detach: () => parent?.removeEventListener("abort", abort) };
    const abort = () => {
      if (this.readSession === session) {
        const wasReading = this.initializing || this.loadingPage || this.loadingAllStars;
        this.pauseRepositoryReads();
        if (wasReading) {
          this.actionMessage = "仓库读取已暂停；返回后继续未完成读取。";
          this.publishStatus();
        }
      }
    };
    this.readSession = session;
    parent?.addEventListener("abort", abort, { once: true });
    return session;
  }

  private isReadCurrent(session: GitHubReadSession): boolean {
    return this.readSession === session && !session.signal.aborted && !this.starWrites;
  }

  public async resumeRepositoryReads(): Promise<void> {
    if (this.initializing || this.loadingPage || this.loadingAllStars || this.viewReadSignal?.aborted || this.starWrites || this.starVerificationSession === this.readSession && this.verifyingStars) return;
    if (this.pendingInitialization) {
      const { user, token } = this.pendingInitialization;
      await this.loadGitHub(user, token);
    } else if (this.baseUrl) {
      if (this.pendingPage !== undefined) await this.loadPage(this.pendingPage, true);
      if (this.pendingFullRead) await this.ensureAllStarsLoaded();
    }
  }

  public async refreshRepositories(): Promise<void> {
    if (this.starWrites || this.verifyingStars || this.initializing || this.viewReadSignal?.aborted) return;
    if (this.pendingInitialization) { await this.resumeRepositoryReads(); return; }
    await taskScheduler.schedule(
      { id: 'github:refresh', concurrencyGroup: 'github-refresh', maxConcurrent: 1, policy: 'local-only', signal: this.viewReadSignal },
      async () => {
        if (!await this.verifyUncertainStars()) return;
        await this.loadGitHub(this.configuredUser, this.token);
      }
    );
  }

  private async verifyUncertainStars(): Promise<boolean> {
    const pending = [...this.uncertainStars.entries()].filter(([, value]) => value.owner === this.cacheKey);
    if (!pending.length) return true;
    this.pauseRepositoryReads();
    const session = this.getReadSession();
    if (!session || !this.token) return false;
    const revision = this.accountRevision;
    const headers = { ...this.headers };
    const current = () => this.isReadCurrent(session) && revision === this.accountRevision;
    this.verifyingStars = true;
    this.starVerificationSession = session;
    this.actionMessage = "只读核对上次 Star 请求的当前状态，不重新提交…";
    this.actionError = false; this.publishStatus();
    try {
      for (const [, value] of pending) {
        const starred = await inspectGitHubStar(value.repo.full_name, headers, session.signal);
        if (!current()) return false;
        this.applyStarState(value.repo, starred);
      }
      await this.savePageCache(current, true);
      if (!current()) return false;
      for (const [key, value] of pending) if (this.uncertainStars.get(key) === value) this.uncertainStars.delete(key);
      this.actionMessage = "已按当前 API 状态核对；未重发上次请求。"; this.actionError = false;
      this.publishAll(); return true;
    } catch {
      if (current()) {
        this.actionMessage = "Star 当前状态或本地缓存仍未核对完成；请稍后刷新核对，不要重复提交。";
        this.actionError = true; this.publishAll();
      }
      return false;
    } finally { this.verifyingStars = false; this.starVerificationSession = undefined; }
  }

  public repos: GitHubRawRepo[] = [];
  public pages = new Map<number, GitHubRawRepo[]>();
  public categoryRepos: GitHubRawRepo[] = [];
  public allStarsLoaded = false;
  public loadingAllStars = false;
  public total = 0;
  public lists: GitHubUserList[] = [];
  public defaultFolderName = DEFAULT_STAR_FOLDER_NAME;
  public collapsedIds = new Set<string>();
  public get cats(): string[] { return this.lists.filter(l => l.kind !== "container").map(l => l.name); }
  public repoListNames = new Map<string, string[]>();
  public repoListIds = new Map<string, string[]>();
  public repoNodeIds = new Map<string, string>();
  private listsRevision = 0;
  private listsLoading = false;
  private localGroupMutationQueue?: Promise<unknown>;
  private lastLocalGroupSnapshot = "";
  public remarks: Record<string, any> = {};
  private remarksRevision = 0;
  private categoryRevision = 0;
  private _aiConfig: GitHubAiConfig = { ...DEFAULT_GH_AI_CONFIG };
  public get aiConfig(): GitHubAiConfig { return this._aiConfig; }
  public set aiConfig(value: GitHubAiConfig) {
    if (JSON.stringify(value) !== JSON.stringify(this._aiConfig)) this.stopAiAnalysis();
    this._aiConfig = { ...value };
  }
  private aiViewActive = false;
  private aiJobController?: AbortController;
  public aiAnalyzing = new Set<string>();
  public aiBatchRunning = false;
  public batchMode = false;
  public selectedRepos = new Set<string>();
  public active = "全部";
  public readonly UNCAT = "未分类";
  public page = 1;
  public baseUrl = "";
  public headers: Record<string, string> = {};
  public token = "";
  public loadingPage = 0;
  public cacheKey = "";
  public actionMessage = "";
  public actionError = false;
  public unstarBusy = new Set<string>();
  public searchQuery = "";
  public searchScope: "local" | "global" = "local";
  public searchRule: GitHubSearchRule = getGitHubSearchRule();

  private constructor() {
    this.bindControllerActions();
    this.bindStorageChangeListener();
    onGitHubSearchRuleChange((rule) => {
      if (this.searchRule !== rule) {
        this.searchRule = rule;
        this.page = 1;
        this.publishAll();
      }
    });
  }

  public static getInstance(): GitHubService {
    if (!GitHubService.instance) {
      GitHubService.instance = new GitHubService();
    }
    return GitHubService.instance;
  }

  private bindStorageChangeListener(): void {
    watchLocalStorageKeys(null, (changes) => {
      const owner = this.cacheKey;
      if (!owner) return;
      const key = `ghLocalStarGroupsV1:${owner}`;
      if (changes[key]?.newValue) {
        try {
          if (this.lastLocalGroupSnapshot && JSON.stringify(changes[key].newValue) === this.lastLocalGroupSnapshot) {
            return;
          }
          void this.loadLists();
        } catch (_) {}
      }
    }, { prefixes: ["ghLocalStarGroupsV1:"] });
  }

  /**
   * 将控制器的各类 UI 交互事件与服务层单向绑定
   */
  private bindControllerActions(): void {
    githubFolderController.setActions({
      select: (title) => this.selectFolder(title),
      delete: (title) => this.deleteFolder(title),
      dropRepository: (fullName, title) => this.dropRepositoryIntoFolder(fullName, title)
    });

    githubHeroController.setActions({
      createFolder: () => this.promptCreateFolder(),
      refresh: () => this.refreshRepositories(),
      analyzeAll: () => this.analyzeAllWithAi(),
      toggleBatch: () => this.toggleBatchMode()
    });

    githubRepositoryController.setActions({
      openDetail: (fullName) => {
        const repo = this.findRepository(fullName);
        if (repo) {
          githubRepoDetailController.open(repo.full_name, undefined, repo);
        } else {
          githubRepoDetailController.open(fullName);
        }
      },
      removeUsed: () => {},
      toggleSelection: (fullName) => this.toggleSelectRepo(fullName),
      setSelection: (fullName, selected) => this.setRepoSelection(fullName, selected),
      resetSearch: () => this.resetLocalSearch(),
      changePage: (page) => this.changePage(page),
      startDrag: (fullName, event) => this.startRepositoryDrag(fullName, event)
    });

    githubBatchBarController.setActions({
      toggleSelectAll: () => this.toggleSelectAllCurrentView(),
      toggleUsed: () => this.batchToggleUsed(),
      analyzeAi: () => this.batchAnalyzeWithAi(),
      unstar: () => this.batchUnstar()
    });

    if (typeof window !== "undefined") {
      window.addEventListener("logicweaver:sync-restored", (ev: any) => {
        const detail = ev?.detail;
        if (detail && typeof detail === "object" && (detail.ghLocalStarGroupsV1 || detail.ghUser)) {
          void this.loadLists();
        }
      });
    }
  }

  // ============================================================================
  // 核心数据初始化与加载 (Core Loading)
  // ============================================================================
  public async loadGitHub(user: string, token: string): Promise<void> {
    this.stopAiAnalysis();
    ++this.accountRevision;
    this.pendingInitialization = { user, token };
    if (this.starWrites || this.viewReadSignal?.aborted) {
      this.actionMessage = "账号加载待执行：请等待 Star 操作完成或返回 GitHub。";
      this.publishStatus();
      return;
    }
    this.pauseRepositoryReads();
    const session = this.getReadSession();
    if (!session) return;
    const current = () => this.isReadCurrent(session);
    const previousOwner = this.cacheKey;
    let preserveView = Boolean(previousOwner) && user === this.configuredUser && token === this.token;
    this.initializing = true;
    this.pendingPage = undefined; this.pendingFullRead = false;
    if (!preserveView) {
      this.cacheKey = "";
      this.lists = []; this.repoListNames.clear(); this.repoListIds.clear(); this.repoNodeIds.clear();
    }
    this.configuredUser = user;
    githubStatusController.update({ accountConfigured: Boolean(user.trim() || token.trim()) });
    try {
    const headers = createGitHubReadHeaders(token);

    let baseUrl = "";
    if (token) {
      baseUrl = "https://api.github.com/user/starred";
    } else if (user) {
      baseUrl = `https://api.github.com/users/${encodeURIComponent(user)}/starred`;
    } else {
      this.actionMessage = "未配置 GitHub。请到设置中填写用户名（Token 可选）。";
      this.actionError = true;
      this.baseUrl = ""; this.headers = {}; this.token = ""; this.cacheKey = ""; this.pages.clear(); this.repos = []; this.categoryRepos = []; this.total = 0;
      this.publishAll();
      this.pendingInitialization = undefined;
      return;
    }

    this.baseUrl = baseUrl;
    this.headers = headers;
    this.token = token || "";
    if (!preserveView) {
      this.pages.clear(); this.repos = []; this.categoryRepos = []; this.total = 0;
      this.selectedRepos.clear();
    }
    this.actionMessage = "正在读取 GitHub 账号与仓库…"; this.actionError = false; this.publishAll();
    if (token) {
      const identity = await readGitHubResponse("https://api.github.com/user", headers, session.signal);
      if (!current()) return;
      if (!identity.data?.id || typeof identity.data?.login !== "string") throw new Error("GitHub 账号身份无法确认");
      this.cacheKey = `github-id:${identity.data.id}`;
    } else this.cacheKey = `user:${String(user).toLowerCase()}`;
    if (preserveView && previousOwner !== this.cacheKey) {
      // Even unchanged configuration must not retain another identity's data.
      preserveView = false;
      this.pages.clear(); this.repos = []; this.categoryRepos = []; this.total = 0;
      this.lists = []; this.repoListNames.clear(); this.repoListIds.clear(); this.repoNodeIds.clear();
      this.selectedRepos.clear(); this.publishAll();
    }
    if (!preserveView) {
      this.page = 1; this.active = "全部"; this.categoryRepos = []; this.allStarsLoaded = false;
    }
    this.loadingAllStars = false;

    // 读取持久化数据
    const remarksRevision = this.remarksRevision;
    const stored: any = await loadGitHubInitialStorage();

    if (!current()) return;
    if (remarksRevision === this.remarksRevision && !isRemarkStorageBusy()) {
      this.remarks = stored[GH_REPO_REMARKS_KEY] && typeof stored[GH_REPO_REMARKS_KEY] === "object" && !Array.isArray(stored[GH_REPO_REMARKS_KEY])
        ? stored[GH_REPO_REMARKS_KEY] : {};
    }

    // Accept the string format written by the earlier module settings panel.
    let savedAiCfg = stored[GH_AI_CONFIG_KEY];
    if (typeof savedAiCfg === "string") {
      try { savedAiCfg = JSON.parse(savedAiCfg); } catch { savedAiCfg = null; }
    }
    if (!savedAiCfg || typeof savedAiCfg !== "object" || Array.isArray(savedAiCfg)) savedAiCfg = null;
    this.aiConfig = savedAiCfg ? { ...DEFAULT_GH_AI_CONFIG, ...savedAiCfg } : { ...DEFAULT_GH_AI_CONFIG };

    // Never downgrade a live same-account snapshot to a smaller disk cache.
    if (!preserveView) {
      await this.restoreListsCache(this.cacheKey, current);
      if (!current()) return;
      await this.loadLists(session);
      if (!current()) return;
      this.pages.clear(); this.repos = [];
    }

    // 恢复本地页面缓存秒开
    const cached = stored.ghStarredCache;
    if (!preserveView && (cached?.format === 3 || (!token && cached?.format === 2)) && cached.owner === this.cacheKey && cached.pages) {
      Object.entries(cached.pages).forEach(([p, items]) => {
        if (Array.isArray(items)) this.pages.set(Number(p), items as GitHubRawRepo[]);
      });
      if (Number.isFinite(Number(cached.total))) {
        this.total = Number(cached.total);
      }
    }
    this.rebuildLoadedRepos();
    this.publishAll();

    // 🌟 极速首屏：直接拉取第一页（20项）同时从其 Header 中解析总数，避免串行等待！
    const hasCache = preserveView || this.pages.has(1);
    if (!hasCache) {
      this.actionMessage = "正在读取 GitHub Star…";
      this.actionError = false;
      this.publishStatus();
    }

    try {
      if (preserveView) {
        const repositories = await this.readAllStarRepositories(baseUrl, headers, token, session.signal);
        if (!current()) return;
        this.commitStarSnapshot(repositories);
        this.pendingInitialization = undefined;
        this.actionMessage = ""; this.actionError = false;
        this.publishAll();
        await this.saveCompletedStarSnapshot(current);
        if (!current()) return;
        await this.loadLists(session);
        return;
      }
      const page1Result = await this.fetchStarredWithRetry(
        `${baseUrl}${baseUrl.includes("?") ? "&" : "?"}per_page=20&page=1`,
        headers,
        token,
        session.signal
      );
      if (!current()) return;

      this.total = this.parseStarTotal(page1Result.link, page1Result.items.length);
      if (!this.total) {
        this.commitStarSnapshot([]);
        this.pendingInitialization = undefined;
        this.actionMessage = "";
        this.actionError = false;
        this.publishAll();
        await this.saveCompletedStarSnapshot(current);
        if (!current()) return;
        return;
      }

      const hasNext = /rel="next"/.test(String(page1Result.link || ""));
      const filteredPage1 = page1Result.items.filter(item => !this.isUnstarTombstoned(this.cacheKey, item.full_name));
      this.pages.set(1, filteredPage1);
      this.page = 1;
      if (!hasNext) {
        this.allStarsLoaded = true;
      }
      this.rebuildLoadedRepos();
      await this.savePageCache(current);
      if (!current()) return;

      this.pendingInitialization = undefined;
      this.initializing = false;
      if (!this.actionError) this.actionMessage = "";
      this.resetStarPrefetchBuffer(this.cacheKey, 2, hasNext && !this.allStarsLoaded);
      this.publishAll();
      if (hasNext && !this.allStarsLoaded) {
        this.schedulePrefetchNextStarPage(120);
      }

    } catch (error: any) {
      if (!current()) return;
      if (hasCache) {
        this.actionMessage = "GitHub 刷新未完成，已保留上次内容；请稍后手动刷新。";
        this.actionError = true;
        this.pendingInitialization = undefined;
        this.publishAll();
      } else {
        this.actionMessage = "GitHub 同步失败，请检查网络、令牌或 API 额度。";
        this.actionError = true;
        this.publishStatus();
        if ((cached?.format === 3 || (!token && cached?.format === 2)) && cached.owner === this.cacheKey && Number.isFinite(Number(cached.total))) {
          this.total = Number(cached.total);
          this.publishAll();
        } else {
          this.actionMessage = `GitHub 加载失败：${error.message || "频率限制或 Token 无效"}`;
          this.actionError = true;
          this.publishStatus();
        }
      }
    }

    } catch {
      if (current()) {
        this.actionMessage = "账号或配置读取失败，请检查设置后手动刷新。";
        this.actionError = true; this.publishStatus();
      }
    } finally {
      if (current()) { this.initializing = false; this.publishStatus(); }
    }
  }

  public async loadPage(page: number, force = false, inherited?: GitHubReadSession): Promise<void> {
    if (!this.baseUrl || (this.initializing && !inherited) || (this.verifyingStars && this.starVerificationSession === this.readSession)) return;
    const session = inherited || this.getReadSession();
    if (!session || !this.isReadCurrent(session)) return;
    const version = ++this.pageReadVersion;
    this.pageRequest?.abort(); this.pageRequest = undefined;
    const current = () => this.isReadCurrent(session) && version === this.pageReadVersion;
    const target = Math.max(1, Number(page) || 1);
    this.pendingPage = target;
    if (!force && this.pages.has(target)) {
      this.page = target; this.pendingPage = undefined; this.loadingPage = 0; this.publishAll(); return;
    }
    this.loadingPage = target;
    this.publishStatus();
    const headers = { ...this.headers }, token = this.token, baseUrl = this.baseUrl;
    const request = new AbortController();
    this.pageRequest = request;
    const abort = () => request.abort();
    session.signal.addEventListener("abort", abort, { once: true });
    try {
      const result = await this.fetchStarredWithRetry(`${baseUrl}${baseUrl.includes("?") ? "&" : "?"}per_page=20&page=${target}`, headers, token, request.signal);
      if (!current()) return;
      this.pages.set(target, result.items); this.page = target;
      this.rebuildLoadedRepos();
      await this.savePageCache(current);
      if (!current()) return;
      this.actionError = false; this.actionMessage = ""; this.publishAll();
    } catch {
      if (!current()) return;
      this.actionMessage = `GitHub 第 ${target} 页读取失败，请手动刷新。`;
      this.actionError = true; this.publishStatus();
    } finally {
      session.signal.removeEventListener("abort", abort);
      if (this.pageRequest === request) this.pageRequest = undefined;
      if (current()) { this.loadingPage = 0; this.pendingPage = undefined; this.publishStatus(); }
    }
  }

  public async ensureAllStarsLoaded(options?: { silent?: boolean }): Promise<void> {
    const silent = Boolean(options?.silent);
    if (this.initializing || this.allStarsLoaded || this.loadingAllStars || !this.baseUrl || !this.total || (this.verifyingStars && this.starVerificationSession === this.readSession)) return;
    const session = this.getReadSession();
    if (!session) return;
    const current = () => this.isReadCurrent(session);
    if (!silent) {
      this.loadingAllStars = true;
      this.pendingFullRead = true;
      if (!this.actionError) this.actionMessage = "正在补全 Star 列表…";
      this.publishStatus();
    }
    const baseUrl = this.baseUrl, headers = { ...this.headers }, token = this.token, owner = this.cacheKey;
    try {
      const repositories = await this.readAllStarRepositories(baseUrl, headers, token, session.signal);
      if (!current()) return;
      const filtered = repositories.filter(r => !this.isUnstarTombstoned(owner, r.full_name));
      this.commitStarSnapshot(filtered);
      this.resetStarPrefetchBuffer(owner, 2, false);
      if (!silent && !this.actionError) this.actionMessage = "";
      this.publishAll();
      await this.saveCompletedStarSnapshot(current);
    } catch {
      if (!silent && current()) {
        this.actionMessage = "完整 Star 列表读取失败，保留已读取内容；请手动刷新。";
        this.actionError = true; this.publishStatus();
      }
    } finally {
      if (!silent && current()) { this.loadingAllStars = false; this.pendingFullRead = false; this.publishStatus(); }
    }
  }

  private schedulePrefetchNextStarPage(delayMs = 120): void {
    this.cancelScheduledStarPrefetch();
    const buf = this.getStarBuffer();
    if (!buf.hasMore || buf.fetching || this.allStarsLoaded || !this.baseUrl || this.viewReadSignal?.aborted) return;
    this.starPrefetchTimer = setTimeout(() => {
      this.starPrefetchTimer = null;
      void taskScheduler.schedule(
        { id: 'github:prefetch-next-page', concurrencyGroup: 'github-prefetch', maxConcurrent: 1, priority: 'low', policy: 'local-only', signal: this.viewReadSignal },
        () => this.ensurePrefetchedNextPage()
      ).catch(() => {});
    }, delayMs);
    (this.starPrefetchTimer as any)?.unref?.();
  }

  private hasLoadedRepoKey(lowerName: string): boolean {
    if (this.repos.some(r => r.full_name.toLowerCase() === lowerName)) return true;
    for (const list of this.pages.values()) {
      if (list.some(r => r.full_name.toLowerCase() === lowerName)) return true;
    }
    return false;
  }

  /**
   * B站同款后台静默预取下一页缓冲池（绝不置 starBoardData.loading = true，不锁定分页与点击）
   */
  public async ensurePrefetchedNextPage(targetBufferSize = 20): Promise<void> {
    if (this.allStarsLoaded || this.initializing || !this.baseUrl || !this.total || this.starWrites > 0 || this.viewReadSignal?.aborted) {
      return;
    }
    const buf = this.getStarBuffer();
    if (buf.key !== this.cacheKey) {
      let maxPage = 1;
      for (const p of this.pages.keys()) {
        if (p > maxPage) maxPage = p;
      }
      this.resetStarPrefetchBuffer(this.cacheKey, maxPage + 1, true);
    }
    if (buf.fetching || !buf.hasMore) return;
    if (buf.items.length >= targetBufferSize) return;

    const session = this.getReadSession();
    if (!session) return;
    const generation = buf.generation;
    const owner = this.cacheKey;
    const headers = { ...this.headers }, token = this.token, baseUrl = this.baseUrl;
    buf.fetching = true;

    try {
      while (buf.items.length < targetBufferSize && buf.hasMore) {
        if (generation !== buf.generation || owner !== this.cacheKey || !this.isReadCurrent(session)) return;
        const apiPage = Math.max(2, buf.nextApiPage);
        if (this.pages.has(apiPage)) {
          buf.nextApiPage = apiPage + 1;
          continue;
        }
        const res = await this.fetchStarredWithRetry(
          `${baseUrl}${baseUrl.includes("?") ? "&" : "?"}per_page=20&page=${apiPage}`,
          headers,
          token,
          session.signal
        );
        if (generation !== buf.generation || owner !== this.cacheKey || !this.isReadCurrent(session)) return;
        buf.nextApiPage = apiPage + 1;
        const hasNext = Boolean(/rel="next"/.test(String(res.link || "")) && res.items.length > 0);
        buf.hasMore = hasNext;

        for (const item of res.items) {
          const lower = item.full_name.toLowerCase();
          if (this.isUnstarTombstoned(owner, item.full_name)) continue;
          if (this.hasLoadedRepoKey(lower)) continue;
          if (buf.items.some(existing => existing.full_name.toLowerCase() === lower)) continue;
          buf.items.push(item);
        }

        if (!hasNext && buf.items.length === 0) {
          this.allStarsLoaded = true;
          this.publishFolders();
        }
        break;
      }
    } catch {
      // 后台静默预取失败不打扰用户当前操作
    } finally {
      if (generation === buf.generation) {
        buf.fetching = false;
      }
    }
  }

  private promoteBufferedItems(count: number, targetPage?: number): GitHubRawRepo[] {
    const buf = this.getStarBuffer();
    if (count <= 0 || buf.key !== this.cacheKey || !buf.items.length) return [];
    const promoted = buf.take(count, (candidate) => {
      const lower = candidate.full_name.toLowerCase();
      return !this.isUnstarTombstoned(this.cacheKey, candidate.full_name) && !this.hasLoadedRepoKey(lower);
    });
    if (promoted.length > 0) {
      const destPage = targetPage ?? Math.max(1, ...Array.from(this.pages.keys()));
      const existing = this.pages.get(destPage) || [];
      this.pages.set(destPage, [...existing, ...promoted]);
    }
    if (buf.isLow(6)) {
      this.schedulePrefetchNextStarPage(120);
    }
    return promoted;
  }

  private getLoadedUncatCount(): number {
    return this.repos.filter(r => this.getRepoFolders(r.full_name).length === 0).length;
  }

  /**
   * 按需保障看板「未分组」第 targetBoardPage 页的数据就绪（优先 0ms 命中预取缓冲池，并自动预取下一页）
   */
  public async prepareBoardUncatPage(targetBoardPage: number, boardPageSize: number, maxAdditionalPages = Number.POSITIVE_INFINITY): Promise<void> {
    if (this.allStarsLoaded || !this.baseUrl || this.initializing || this.viewReadSignal?.aborted) return;
    const neededTotal = Math.max(boardPageSize, targetBoardPage * boardPageSize);
    const buf = this.getStarBuffer();

    // 1. 优先从预取缓冲池 0ms 释放下一页数据到 pages（不设任何 loading 锁）
    if (this.getLoadedUncatCount() < neededTotal && buf.key === this.cacheKey && buf.items.length > 0) {
      const needMore = neededTotal - this.getLoadedUncatCount();
      const promoted = this.promoteBufferedItems(Math.max(needMore, 20));
      if (promoted.length > 0) {
        this.rebuildLoadedRepos();
        this.publishAll();
      }
    }

    // 2. 若仍不够（例如用户直接跳到很靠后的页码），按需拉取缺失页
    const boundedRead = Number.isFinite(maxAdditionalPages);
    if (this.getLoadedUncatCount() < neededTotal && !this.allStarsLoaded && !(boundedRead && buf.fetching)) {
      if (boundedRead) this.cancelScheduledStarPrefetch();
      const session = this.getReadSession();
      if (!session) return;
      const owner = this.cacheKey;
      const headers = { ...this.headers }, token = this.token, baseUrl = this.baseUrl;
      try {
        let fetchedPages = 0;
        while (this.getLoadedUncatCount() < neededTotal && !this.allStarsLoaded && fetchedPages < maxAdditionalPages) {
          if (!this.isReadCurrent(session) || owner !== this.cacheKey) return;
          const apiPage = Math.max(2, buf.key === owner ? buf.nextApiPage : 2);
          if (this.pages.has(apiPage)) {
            if (buf.key === owner) buf.nextApiPage = apiPage + 1;
            continue;
          }
          fetchedPages++;
          const res = await this.fetchStarredWithRetry(
            `${baseUrl}${baseUrl.includes("?") ? "&" : "?"}per_page=20&page=${apiPage}`,
            headers,
            token,
            session.signal
          );
          if (!this.isReadCurrent(session) || owner !== this.cacheKey) return;
          const fresh = res.items.filter(item => {
            const lower = item.full_name.toLowerCase();
            return !this.isUnstarTombstoned(owner, item.full_name) && !this.hasLoadedRepoKey(lower);
          });
          this.pages.set(apiPage, fresh);
          const hasNext = Boolean(/rel="next"/.test(String(res.link || "")) && res.items.length > 0);
          if (buf.key === owner) {
            buf.nextApiPage = Math.max(buf.nextApiPage, apiPage + 1);
            buf.hasMore = hasNext;
            if (buf.items.length > 0) {
              const pageKeys = new Set(fresh.map(i => i.full_name.toLowerCase()));
              buf.removeWhere(i => pageKeys.has(i.full_name.toLowerCase()));
            }
          }
          if (!hasNext) {
            this.allStarsLoaded = true;
          }
          this.rebuildLoadedRepos();
          this.publishAll();
          if (!hasNext) break;
        }
        await this.savePageCache(() => this.isReadCurrent(session) && owner === this.cacheKey);
      } catch {
        // 保持已有分页可浏览
      }
    }

    if (!this.allStarsLoaded && buf.hasMore && buf.items.length < Math.max(20, boardPageSize)) {
      this.schedulePrefetchNextStarPage(120);
    }
  }

  /** Read into a draft. A partially read collection never replaces visible cards. */
  private async readAllStarRepositories(baseUrl: string, headers: Record<string, string>, token: string, signal: AbortSignal): Promise<GitHubRawRepo[]> {
    return fetchAllGitHubStarRepositories(baseUrl, headers, token, signal, (u, h, t, s) => this.fetchStarredWithRetry(u, h, t, s));
  }

  private commitStarSnapshot(repositories: GitHubRawRepo[]): void {
    this.pages.clear();
    for (let start = 0; start < repositories.length; start += 20) {
      this.pages.set(start / 20 + 1, repositories.slice(start, start + 20));
    }
    this.categoryRepos = [...repositories];
    this.total = repositories.length;
    this.allStarsLoaded = true;
    this.page = Math.max(1, Math.min(this.page, Math.ceil(repositories.length / 20)));
    this.rebuildLoadedRepos();
  }

  private async saveCompletedStarSnapshot(current: () => boolean): Promise<void> {
    try {
      await this.savePageCache(current);
      if (!current()) return;
      await this.saveListsCache();
    } catch {
      if (current()) {
        this.actionMessage = "仓库已更新，但本地缓存保存失败；本页可继续使用。";
        this.actionError = true; this.publishStatus();
      }
    }
  }

  private async fetchStarredWithRetry(url: string, headers: Record<string, string>, token: string, signal: AbortSignal): Promise<{ items: GitHubRawRepo[]; link: string }> {
    return fetchGitHubStarredWithRetry(url, headers, token, signal);
  }

  private parseStarTotal(linkHeader: string, firstPageCount: number): number {
    return parseStarTotalFromLink(linkHeader, firstPageCount);
  }

  private rebuildLoadedRepos(): void {
    this.repos = collectUniqueStarRepos(this.pages, this.categoryRepos, this.repoNodeIds);
  }

  private async savePageCache(current: () => boolean = () => true, strict = false): Promise<void> {
    if (!current()) return;
    await persistGitHubPageCache(this.cacheKey, this.total, this.pages, strict);
  }

  // ============================================================================
  // GitHub 原生 Lists (列表) 与仓库归属管理
  // ============================================================================
  public getRepoFolders(fullName: string): string[] {
    const names = this.repoListNames.get(fullName.toLowerCase());
    return names ? [...names] : [];
  }

  public getRepoFolder(fullName: string): string {
    return this.getRepoFolders(fullName)[0] || "";
  }

  public async loadLists(inheritedSession?: GitHubReadSession): Promise<void> {
    const owner = this.cacheKey;
    if (!owner) return;
    const revision = ++this.listsRevision, session = inheritedSession || this.getReadSession();
    if (!session || !this.isReadCurrent(session)) return;
    this.listsLoading = true; categoryFeedback.busy = true; this.publishBoardLoading();
    try {
      const data = await loadLocalStarGroups(owner, { lists: this.lists, names: this.repoListNames });
      if (revision !== this.listsRevision || owner !== this.cacheKey || !this.isReadCurrent(session)) return;
      this.applyLocalGroups(data); categoryFeedback.message = ""; this.publishAll();
    } catch (error) {
      if (revision === this.listsRevision && owner === this.cacheKey && this.isReadCurrent(session)) {
        this.actionMessage = error instanceof Error ? error.message : "本地分组读取失败，请刷新核对。";
        this.actionError = true; categoryFeedback.message = this.actionMessage; this.publishStatus();
      }
    } finally {
      if (revision === this.listsRevision) { this.listsLoading = false; categoryFeedback.busy = false; this.publishBoardLoading(); }
    }
  }

  private applyLocalGroups(data: LocalStarGroups): void {
    const projected = projectLocalStarGroups(data);
    this.lists = projected.lists;
    this.repoListIds = projected.repoListIds;
    this.repoListNames = projected.repoListNames;
    this.defaultFolderName = projected.defaultFolderName;
    this.collapsedIds = projected.collapsedIds;
    if (this.active !== "全部" && this.active !== this.UNCAT && !this.cats.includes(this.active)) this.active = "全部";
  }

  private mutateLocalGroups(change: (data: LocalStarGroups) => void, message: string, owner = this.cacheKey): Promise<boolean> {
    if (!owner || owner !== this.cacheKey) return Promise.resolve(false);
    const prev = this.localGroupMutationQueue ?? Promise.resolve();
    const run = prev.catch(() => {}).then(async () => {
      if (!owner || owner !== this.cacheKey) return false;
      categoryFeedback.busy = true;
      try {
        const data = await changeLocalStarGroups(owner, change, { lists: this.lists, names: this.repoListNames });
        if (owner !== this.cacheKey) return false;
        try { this.lastLocalGroupSnapshot = JSON.stringify(data); } catch {}
        this.applyLocalGroups(data); this.actionMessage = message; this.actionError = false; categoryFeedback.message = "";
        if (!this.allStarsLoaded && this.getStarBuffer().key === owner && this.getStarBuffer().items.length > 0) {
          this.promoteBufferedItems(1);
          this.rebuildLoadedRepos();
        }
        this.publishAll(); return true;
      } catch (error) {
        if (owner === this.cacheKey) {
          this.actionMessage = error instanceof Error ? error.message : "本地分组保存失败，请刷新核对。";
          this.actionError = true; this.publishStatus();
        }
        return false;
      } finally {
        if (this.localGroupMutationQueue === run) {
          categoryFeedback.busy = false;
        }
      }
    });
    this.localGroupMutationQueue = run;
    return run;
  }

  // Keep the legacy Lists cache untouched as a one-time import/backup source.
  private async saveListsCache(): Promise<void> {
    await persistGitHubListsPool(this.cacheKey, this.repos);
  }

  private async restoreListsCache(key: string, current: () => boolean = () => true): Promise<void> {
    const repos = await readGitHubListsPool(key);
    if (!repos || !current() || key !== this.cacheKey) return;
    this.categoryRepos = repos;
    this.rebuildLoadedRepos();
  }

  public async toggleRepoList(fullName: string, listName: string): Promise<boolean> {
    const target = this.lists.find(list => list.name === listName && list.kind !== "container");
    if (!target) return false;
    return this.mutateLocalGroups(data => assignLocalGroup(data, [fullName], target.id, "toggle"), "本地分组归属已保存。");
  }

  public async clearRepoLists(fullName: string): Promise<boolean> {
    return this.mutateLocalGroups(data => assignLocalGroup(data, [fullName], null, "clear"), "已移到本地未分组，GitHub 收藏未改变。");
  }

  public async setRepoFolder(fullName: string, folder: string): Promise<boolean> {
    if (!folder || folder === this.UNCAT) {
      return this.clearRepoLists(fullName);
    }
    const target = this.lists.find(list => list.name === folder && list.kind !== "container");
    if (!target) return false;
    return this.mutateLocalGroups(data => {
      const key = fullName.toLowerCase();
      data.memberships[key] = [target.id];
    }, `已移动到本地分组「${folder}」。`);
  }

  public selectFolder(title: string): void {
    this.active = title;
    this.page = 1;
    this.publishAll();
    // 切换到具体列表或未分类时，若全量 Star 尚未完全载入，后台自动补全拉取后续页，确保卡片数量与侧边栏计数精准对齐
    if (!this.allStarsLoaded && !this.loadingAllStars) {
      void this.ensureAllStarsLoaded();
    }
  }

  public async renameDefaultFolder(): Promise<void> {
    const owner = this.cacheKey;
    if (!owner) return;
    const oldName = this.defaultFolderName || DEFAULT_STAR_FOLDER_NAME;
    let newName: string | null;
    try {
      newName = await appDialog.prompt({
        title: "重命名默认仓库",
        message: "所有未单独归类的 Star 仓库都会集中在此默认文件夹中：",
        placeholder: "默认仓库名称…",
        defaultValue: oldName
      });
    } catch { return; }
    const trimmed = newName?.trim();
    if (!trimmed || trimmed === oldName || owner !== this.cacheKey) return;
    await this.mutateLocalGroups(data => {
      renameDefaultLocalGroup(data, trimmed);
    }, `默认仓库已重命名为「${trimmed}」。`, owner);
  }

  public async renameDefaultFolderDirect(newName: string): Promise<{ ok: boolean; name?: string; error?: string }> {
    const owner = this.cacheKey;
    if (!owner) return { ok: false, error: "请先配置 GitHub 账号并读取收藏。" };
    let saved = "";
    const ok = await this.mutateLocalGroups(data => {
      saved = renameDefaultLocalGroup(data, newName);
    }, `默认仓库已重命名为「${newName.trim()}」。`, owner);
    return ok ? { ok: true, name: saved } : { ok: false, error: this.actionMessage || "重命名默认仓库失败。" };
  }

  public async renameFolder(id: string, oldName: string): Promise<void> {
    const owner = this.cacheKey;
    if (!owner) return;
    let newName: string | null;
    try {
      newName = await appDialog.prompt({
        title: "重命名本地分组",
        message: `将「${oldName}」修改为新的分组名称：`,
        placeholder: "新分组名称…",
        defaultValue: oldName
      });
    } catch { return; }
    const trimmed = newName?.trim();
    if (!trimmed || trimmed === oldName || owner !== this.cacheKey) return;
    await this.mutateLocalGroups(data => renameLocalGroup(data, id, trimmed), `本地分组已重命名为「${trimmed}」。`, owner);
  }

  public async togglePinFolder(id: string): Promise<void> {
    const owner = this.cacheKey;
    if (!owner) return;
    let isPinned = false;
    await this.mutateLocalGroups(data => {
      isPinned = togglePinLocalGroup(data, id);
    }, "", owner);
    this.actionMessage = isPinned ? "本地分组已置顶。" : "本地分组已取消置顶。";
    this.publishStatus();
  }

  public async pinFolder(id: string): Promise<void> {
    return this.togglePinFolder(id);
  }

  public async reorderFolders(fromId: string, toId: string): Promise<void> {
    const owner = this.cacheKey;
    if (!owner || fromId === toId) return;
    await this.mutateLocalGroups(data => reorderLocalGroups(data, fromId, toId), "本地分组排序已保存。", owner);
  }

  public async moveFolderNode(
    sourceId: string,
    targetId: string,
    mode: "before" | "after" | "into"
  ): Promise<boolean> {
    const owner = this.cacheKey;
    if (!owner || !sourceId || !targetId) return false;
    let moved = false;
    const ok = await this.mutateLocalGroups(data => {
      moved = moveLocalGroupNode(data, sourceId, targetId, mode);
    }, "已更新收藏夹树结构。", owner);
    return ok && moved;
  }

  public async toggleCollapsedFolder(id: string): Promise<void> {
    const owner = this.cacheKey;
    if (!owner || !id) return;
    await this.mutateLocalGroups(data => {
      toggleCollapsedLocalGroup(data, id);
    }, "", owner);
  }

  public async unwrapContainer(id: string): Promise<void> {
    const target = this.lists.find(l => l.id === id);
    const owner = this.cacheKey;
    if (!target || !owner) return;
    const confirmed = await appDialog.confirm({
      title: "解散目录分组",
      message: `确定解散目录分组「${target.name}」吗？下级收藏夹和仓库都会完整保留并移到上一级。`,
      danger: false
    });
    if (confirmed && owner === this.cacheKey) {
      await this.mutateLocalGroups(data => {
        unwrapLocalContainer(data, id);
      }, `已解散目录分组「${target.name}」，下级收藏夹已保留。`, owner);
    }
  }

  public async deleteFolder(title: string): Promise<void> {
    const target = this.lists.find(list => list.name === title), owner = this.cacheKey;
    if (!target || !owner) return;
    const isContainer = target.kind === "container";
    const confirmed = await appDialog.confirm({
      title: isContainer ? "删除目录及下级分组" : "删除本地分组",
      message: isContainer
        ? `确定删除目录「${title}」及其下属全部子分组吗？GitHub 收藏不会被取消。`
        : `确定删除本机分组「${title}」吗？其他分组和 GitHub 收藏不会改变。`,
      danger: true
    });
    if (confirmed && owner === this.cacheKey)
      await this.mutateLocalGroups(data => removeLocalGroup(data, target.id), "本地分组已删除，GitHub 收藏未改变。", owner);
  }

  public async promptCreateContainer(parentId?: string): Promise<void> {
    const owner = this.cacheKey;
    if (!owner) { this.actionMessage = "请先配置 GitHub 账号并读取收藏。"; this.actionError = true; this.publishStatus(); return; }
    let name: string | null;
    try {
      name = await appDialog.prompt({
        title: "新建目录分组",
        message: "只用于整理左侧收藏夹树，可拖入多个收藏夹收纳（类似 B 站本地分组）。",
        placeholder: "目录分组名称（如：具身智能、AI 基础设施）…",
        defaultValue: ""
      });
    } catch { return; }
    const trimmed = name?.trim();
    if (!trimmed || owner !== this.cacheKey) return;
    await this.mutateLocalGroups(data => addLocalContainer(data, trimmed, parentId), `目录分组「${trimmed}」已创建。`, owner);
  }

  public async promptCreateFolder(parentPrefix?: string): Promise<void> {
    const owner = this.cacheKey;
    if (!owner) { this.actionMessage = "请先配置 GitHub 账号并读取收藏。"; this.actionError = true; this.publishStatus(); return; }
    let name: string | null;
    const prefix = parentPrefix?.trim();
    const matchedParent = prefix ? this.lists.find(l => l.name === prefix) : undefined;
    const isContainerParent = matchedParent?.kind === "container";
    const isSub = Boolean(prefix) && !isContainerParent;
    try {
      name = await appDialog.prompt({
        title: matchedParent ? `新建「${prefix}」的子收藏夹` : "新建本地收藏夹",
        message: isContainerParent
          ? `将在目录分组「${prefix}」下新建收藏夹。`
          : isSub
            ? `将在「${prefix}」下创建子分组，系统会自动加上前缀。`
            : "分组仅保存在本机，不创建 GitHub Lists。",
        placeholder: isSub ? `子分组名称（如：工具、论文），自动归入 ${prefix}/…` : "收藏夹名称（如：前端工具、深度学习）…",
        defaultValue: isSub ? `${prefix}/` : ""
      });
    } catch { return; }
    const raw = name?.trim();
    if (!raw || owner !== this.cacheKey) return;

    let finalName = raw;
    if (isSub && prefix) {
      const cleanRaw = raw.replace(/^[/／]+/, "").trim();
      const lowerPrefix = `${prefix.toLowerCase()}/`;
      const lowerPrefixCn = `${prefix.toLowerCase()}／`;
      if (!cleanRaw.toLowerCase().startsWith(lowerPrefix) && !cleanRaw.toLowerCase().startsWith(lowerPrefixCn)) {
        finalName = `${prefix}/${cleanRaw}`;
      } else {
        finalName = cleanRaw.replace(/^([^/／]+)[/／]/, "$1/");
      }
    }
    const parentId = isContainerParent ? matchedParent?.id : undefined;
    await this.mutateLocalGroups(data => addLocalGroup(data, finalName, parentId), `本地收藏夹「${finalName}」已创建。`, owner);
  }

  public async createLocalFolderDirect(name: string, parentId?: string): Promise<{ ok: boolean; id?: string; error?: string }> {
    const owner = this.cacheKey;
    if (!owner) return { ok: false, error: "请先配置 GitHub 账号并读取收藏。" };
    let createdId = "";
    const ok = await this.mutateLocalGroups(data => {
      addLocalGroup(data, name, parentId);
      createdId = data.groups[data.groups.length - 1]?.id || "";
    }, `本地分组「${name.trim()}」已创建。`, owner);
    return ok ? { ok: true, id: createdId } : { ok: false, error: this.actionMessage || "创建分组失败。" };
  }

  public async createLocalContainerDirect(name: string, parentId?: string): Promise<{ ok: boolean; id?: string; error?: string }> {
    const owner = this.cacheKey;
    if (!owner) return { ok: false, error: "请先配置 GitHub 账号并读取收藏。" };
    let createdId = "";
    const ok = await this.mutateLocalGroups(data => {
      addLocalContainer(data, name, parentId);
      createdId = data.groups[data.groups.length - 1]?.id || "";
    }, `目录分组「${name.trim()}」已创建。`, owner);
    return ok ? { ok: true, id: createdId } : { ok: false, error: this.actionMessage || "创建目录分组失败。" };
  }

  public async renameLocalFolderDirect(id: string, newName: string): Promise<{ ok: boolean; error?: string }> {
    const owner = this.cacheKey;
    if (!owner) return { ok: false, error: "请先配置 GitHub 账号并读取收藏。" };
    const trimmed = newName.trim();
    const ok = await this.mutateLocalGroups(data => {
      renameLocalGroup(data, id, trimmed);
    }, `本地分组已重命名为「${trimmed}」。`, owner);
    return ok ? { ok: true } : { ok: false, error: this.actionMessage || "重命名分组失败。" };
  }

  public async deleteLocalFolderDirect(id: string): Promise<{ ok: boolean; error?: string }> {
    const owner = this.cacheKey;
    if (!owner) return { ok: false, error: "请先配置 GitHub 账号并读取收藏。" };
    const ok = await this.mutateLocalGroups(data => {
      removeLocalGroup(data, id);
    }, "本地分组已删除，GitHub 收藏未改变。", owner);
    return ok ? { ok: true } : { ok: false, error: this.actionMessage || "删除分组失败。" };
  }

  public async removeRepoFromListDirect(fullName: string, listId: string): Promise<{ ok: boolean; error?: string }> {
    const owner = this.cacheKey;
    if (!owner) return { ok: false, error: "请先配置 GitHub 账号并读取收藏。" };
    const key = fullName.toLowerCase();
    const ok = await this.mutateLocalGroups(data => {
      const current = data.memberships[key] || [];
      data.memberships[key] = current.filter(id => id !== listId);
    }, "已从该本地分组移出，GitHub 收藏未改变。", owner);
    return ok ? { ok: true } : { ok: false, error: this.actionMessage || "移出仓库失败。" };
  }

  public async moveRepoBetweenListsDirect(
    fullName: string,
    fromListId: string | null,
    toListId: string | null
  ): Promise<{ ok: boolean; error?: string }> {
    const owner = this.cacheKey;
    if (!owner) return { ok: false, error: "请先配置 GitHub 账号并读取收藏。" };
    if (!toListId) {
      if (fromListId) return this.removeRepoFromListDirect(fullName, fromListId);
      const okClear = await this.clearRepoLists(fullName);
      return okClear ? { ok: true } : { ok: false, error: this.actionMessage || "移动仓库失败。" };
    }
    const ok = await this.mutateLocalGroups(data => {
      moveLocalGroup(data, [fullName], fromListId, toListId);
    }, "本地分组归属已保存。", owner);
    return ok ? { ok: true } : { ok: false, error: this.actionMessage || "移动仓库失败。" };
  }

  public async addRepoToList(fullName: string, listName: string): Promise<boolean> {
    const target = this.lists.find(list => list.name === listName && list.kind !== "container");
    if (!target) return false;
    return this.mutateLocalGroups(data => assignLocalGroup(data, [fullName], target.id, "add"), "本地分组归属已保存。");
  }

  public async dropRepositoryIntoFolder(fullName: string, folderTitle: string, fromFolderTitle?: string | null): Promise<void> {
    if (!fullName || folderTitle === "全部") return;
    if (folderTitle === this.UNCAT) {
      await this.clearRepoLists(fullName);
      return;
    }
    const targetList = this.lists.find(l => l.name === folderTitle && l.kind !== "container");
    if (!targetList) return;
    const sourceList = fromFolderTitle ? this.lists.find(l => l.name === fromFolderTitle) : undefined;
    if (sourceList && sourceList.id === targetList.id) return;

    const key = fullName.toLowerCase();
    const currentListIds = this.repoListIds.get(key) || [];
    const alreadyInTarget = currentListIds.includes(targetList.id);
    const needRemoveSource = Boolean(sourceList && currentListIds.includes(sourceList.id));
    if (alreadyInTarget && !needRemoveSource) return;

    if (sourceList) {
      await this.mutateLocalGroups(
        data => moveLocalGroup(data, [fullName], sourceList.id, targetList.id),
        `已移动到「${targetList.name}」。`
      );
      return;
    }
    await this.addRepoToList(fullName, folderTitle);
  }

  public findRepository(fullName: string): GitHubRawRepo | null {
    return this.repos.find((r) => r.full_name === fullName) || null;
  }

  // ============================================================================
  // 批量操作 (Batch Operations)
  // ============================================================================
  public toggleBatchMode(force?: boolean): void {
    this.batchMode = typeof force === "boolean" ? force : !this.batchMode;
    if (!this.batchMode) this.selectedRepos.clear();
    this.publishBatchBar();
    this.publishRepositories();
  }

  public toggleSelectRepo(fullName: string): void {
    if (this.selectedRepos.has(fullName)) this.selectedRepos.delete(fullName);
    else this.selectedRepos.add(fullName);
    this.publishBatchBar();
    this.publishRepositories();
  }

  public setRepoSelection(fullName: string, selected: boolean): void {
    if (selected) this.selectedRepos.add(fullName);
    else this.selectedRepos.delete(fullName);
    this.publishBatchBar();
    this.publishRepositories();
  }

  public toggleSelectAllCurrentView(): void {
    const visible = this.getFilteredRepositories();
    const allSelected = visible.length > 0 && visible.every((r) => this.selectedRepos.has(r.full_name));
    if (allSelected) {
      visible.forEach((r) => this.selectedRepos.delete(r.full_name));
    } else {
      visible.forEach((r) => this.selectedRepos.add(r.full_name));
    }
    this.publishBatchBar();
    this.publishRepositories();
  }

  public async batchToggleUsed(): Promise<void> {
    // 官方 Lists 模式下无需使用标记
  }

  private copyStarTarget(repo: GitHubRawRepo): GitHubRawRepo {
    return { ...repo, topics: repo.topics?.slice(), owner: repo.owner ? { ...repo.owner } : undefined };
  }

  private canStartStarWrite(): boolean {
    let message = "";
    if (!this.token) message = "请先配置并加载当前 GitHub 账号的 Token。";
    else if (this.viewReadSignal?.aborted) message = "请返回 GitHub 页面后再操作。";
    else if (this.starWrites || this.verifyingStars || this.initializing || this.pendingInitialization) message = "账号读取、核对或 Star 操作未结束；请等待完成，必要时点击刷新。";
    else if ([...this.uncertainStars.values()].some(item => item.owner === this.cacheKey)) message = "上次 Star 请求结果不确定，请先点击“刷新 / 核对”，不要重复提交。";
    if (!message) return true;
    this.actionMessage = message; this.actionError = true; this.publishStatus(); return false;
  }

  public async confirmUnstarRepository(repo: GitHubRawRepo): Promise<void> {
    await this.unstarRepositoryOptimistic(repo);
  }

  public async batchUnstar(): Promise<void> {
    const targets = [...this.selectedRepos].map(name => this.findRepository(name)).filter((repo): repo is GitHubRawRepo => !!repo).map(repo => this.copyStarTarget(repo));
    await this.confirmUnstarTargets(targets, true);
  }

  private optimisticRemoveStarForWrite(repo: GitHubRawRepo): OptimisticStarRemovalRecord {
    const owner = this.cacheKey;
    const { record, nextTotal } = applyOptimisticStarRemovalToState({
      owner,
      repoCopy: this.copyStarTarget(repo),
      pages: this.pages,
      categoryRepos: this.categoryRepos,
      repos: this.repos,
      total: this.total,
      allStarsLoaded: this.allStarsLoaded,
      selectedRepos: this.selectedRepos,
      addTombstone: (o, fullName) => this.addUnstarTombstone(o, fullName),
      promoteOne: (destPage) => this.promoteBufferedItems(1, destPage)[0]
    });
    this.total = nextTotal;
    this.rebuildLoadedRepos();
    this.publishAll();
    return record;
  }

  private rollbackOptimisticStarRemoval(record: OptimisticStarRemovalRecord): void {
    const { changed, nextTotal } = rollbackOptimisticStarRemovalState({
      record,
      currentOwner: this.cacheKey,
      pages: this.pages,
      categoryRepos: this.categoryRepos,
      total: this.total,
      buffer: this.getStarBuffer(),
      removeTombstone: (o, fullName) => this.removeUnstarTombstone(o, fullName)
    });
    if (!changed) return;
    this.total = nextTotal;
    this.rebuildLoadedRepos();
    this.publishAll();
  }

  /**
   * B站同款 0ms 乐观取消 Star：立即移出并从预取缓冲池补位，支持排队期零请求「撤销还原」与失败自动回滚
   */
  public async unstarRepositoryOptimistic(repo: GitHubRawRepo): Promise<boolean> {
    if (!this.token) {
      this.actionMessage = "请先在账号设置中配置 GitHub Token 后再取消 Star。";
      this.actionError = true;
      this.publishStatus();
      return false;
    }
    if (this.viewReadSignal?.aborted) {
      this.actionMessage = "请返回 GitHub 页面后再操作。";
      this.actionError = true;
      this.publishStatus();
      return false;
    }
    if ([...this.uncertainStars.values()].some(item => item.owner === this.cacheKey)) {
      this.actionMessage = "上次 Star 请求结果不确定，请先点击“刷新 / 核对”，不要重复提交。";
      this.actionError = true;
      this.publishStatus();
      return false;
    }

    const target = this.copyStarTarget(repo);
    const owner = this.cacheKey;
    const pendingKey = `${owner}/${target.full_name.toLowerCase()}`;
    const pendingSet = this.getPendingUnstars();
    if (pendingSet.has(pendingKey)) return false;
    pendingSet.add(pendingKey);

    const headers = { ...this.headers, Accept: "application/vnd.github+json" };

    try {
      return await runOptimisticUndoableRemoval({
        applyOptimistic: () => {
          const record = this.optimisticRemoveStarForWrite(target);
          return {
            rollback: () => this.rollbackOptimisticStarRemoval(record)
          };
        },
        executeWrite: ({ signal, markDispatched }) =>
          this.enqueueStarWrite(
            async () => {
              if (signal.aborted) return { state: "cancelled" as const };
              markDispatched();
              return submitGitHubStar(target.full_name, headers, false);
            },
            650,
            {
              signal,
              onCancelled: () => ({ state: "cancelled" as const })
            }
          ),
        classifyWrite: (res) => (res.state === "cancelled" ? "cancelled" : res.state),
        executeRestore: () => this.enqueueStarWrite(() => submitGitHubStar(target.full_name, headers, true), 650),
        classifyRestore: (res) => res.state === "confirmed",
        notifyUndo: (onUndo) => {
          githubStatusController.update({
            actionText: `已取消 Star：${target.full_name}`,
            actionError: false,
            actionLabel: "撤销还原",
            onAction: onUndo
          });
        },
        onLocalUndoSuccess: () => {
          githubStatusController.update({
            actionText: `已撤销取消 Star：${target.full_name}`,
            actionError: false,
            actionLabel: "",
            onAction: null
          });
        },
        onUndoUnknown: () => {
          this.uncertainStars.set(pendingKey, { owner, repo: target });
          this.actionMessage = `取消 Star 结果不确定，请先点击“刷新 / 核对”，暂未自动重 Star。`;
          this.actionError = true;
          this.publishStatus();
        },
        onRemoteRestoreSuccess: () => {
          void this.savePageCache(() => true, false);
          githubStatusController.update({
            actionText: `已重新 Star 还原：${target.full_name}`,
            actionError: false,
            actionLabel: "",
            onAction: null
          });
        },
        onRemoteRestoreError: () => {
          this.actionMessage = `还原 Star 失败，请手动核对：${target.full_name}`;
          this.actionError = true;
          this.publishStatus();
        },
        onWriteConfirmed: () => {
          void this.savePageCache(() => true, false);
        },
        onWriteUnknown: () => {
          this.uncertainStars.set(pendingKey, { owner, repo: target });
          this.actionMessage = `取消 Star 结果不确定，可能已在 GitHub 生效。请点击“刷新 / 核对”，不要重复提交。`;
          this.actionError = true;
          this.publishStatus();
        },
        onWriteRejected: (res) => {
          const status = "status" in res ? res.status : "unknown";
          this.actionMessage = `GitHub 拒绝本次取消 Star（HTTP ${status}），已恢复仓库卡片。`;
          this.actionError = true;
          this.publishStatus();
        }
      });
    } finally {
      pendingSet.delete(pendingKey);
    }
  }

  private async confirmUnstarTargets(targets: GitHubRawRepo[], batch: boolean): Promise<void> {
    if (!targets.length || this.starConfirmationPending || !this.canStartStarWrite()) return;
    const revision = this.accountRevision;
    const signal = this.viewReadSignal;
    this.starConfirmationPending = true;
    let accepted = false;
    try {
      accepted = await appDialog.confirm({
        title: batch ? "批量取消 Star 确认" : "取消收藏确认",
        message: batch ? `确定取消这 ${targets.length} 个仓库的 Star 吗？仅处理本次确认前选中的仓库；本地分类与备注保留。` : `确定取消「${targets[0].full_name}」的 Star 吗？本地分类与备注保留。`,
        danger: true
      });
    } finally { this.starConfirmationPending = false; }
    if (!accepted) return;
    if (revision !== this.accountRevision || signal?.aborted || signal !== this.viewReadSignal) {
      this.actionMessage = "账号或页面已变化，本次确认已失效；未提交取消 Star。";
      this.actionError = true; this.publishStatus(); return;
    }
    if (!this.canStartStarWrite()) return;

    this.batchMode = false;
    this.selectedRepos.clear();
    const owner = this.cacheKey;
    const headers = { ...this.headers, Accept: "application/vnd.github+json" };
    const records = targets.map(repo => this.optimisticRemoveStarForWrite(repo));
    githubStatusController.update({
      actionText: `正在后台取消 ${targets.length} 个仓库的 Star…`,
      actionError: false
    });

    let confirmed = 0;
    let uncertain = 0;
    const retryable = new Set<string>();
    const failedRecords: typeof records = [];
    for (let i = 0; i < targets.length; i++) {
      const repo = targets[i];
      if (revision !== this.accountRevision || signal?.aborted || signal !== this.viewReadSignal) {
        for (let j = i; j < records.length; j++) {
          failedRecords.push(records[j]);
          retryable.add(targets[j].full_name);
        }
        break;
      }
      const res = await this.enqueueStarWrite(() => submitGitHubStar(repo.full_name, headers, false), 650);
      if (res.state === "confirmed") {
        confirmed++;
      } else {
        if (res.state === "unknown") {
          uncertain++;
          this.uncertainStars.set(`${owner}/${repo.full_name.toLowerCase()}`, { owner, repo });
        } else retryable.add(repo.full_name);
        failedRecords.push(records[i]);
      }
    }
    for (let i = failedRecords.length - 1; i >= 0; i--) {
      this.rollbackOptimisticStarRemoval(failedRecords[i]);
    }
    void this.savePageCache(() => true, false);
    if (batch && retryable.size && this.cacheKey === owner) {
      for (const name of retryable) this.selectedRepos.add(name);
      this.batchMode = true;
    }
    this.actionMessage = "已取消 Star " + confirmed + " 项，失败或未提交 " + retryable.size + " 项，待核对 " + uncertain + " 项。" +
      (retryable.size && batch ? "失败项已保留选中。" : "") + (uncertain ? "请先刷新核对，不要重复提交。" : "");
    this.actionError = failedRecords.length > 0;
    this.publishAll();
  }

  public async unstarRepository(repo: GitHubRawRepo): Promise<boolean> {
    if (!this.canStartStarWrite()) return false;
    const target = this.copyStarTarget(repo);
    this.pauseRepositoryReads(); this.starWrites++;
    try {
      const result = await this.performStarWrite(target, false);
      return result === "saved" || result === "local-failed";
    } finally { this.starWrites--; this.publishAll(); }
  }

  public async starRepository(repo: GitHubRawRepo, silent = false): Promise<boolean> {
    if (!this.token && !silent && !this.viewReadSignal?.aborted && typeof window !== "undefined") {
      window.open(`https://github.com/${repo.full_name.split("/").map(encodeURIComponent).join("/")}`, "_blank", "noopener,noreferrer");
      this.actionMessage = "已打开仓库页面，请在 GitHub 上操作 Star。"; this.publishStatus(); return false;
    }
    if (!this.canStartStarWrite()) return false;
    const target = this.copyStarTarget(repo);
    this.pauseRepositoryReads(); this.starWrites++;
    try {
      const result = await this.performStarWrite(target, true);
      // Boolean compatibility reports the remote result, not cache durability.
      return result === "saved" || result === "local-failed";
    } finally { this.starWrites--; this.publishAll(); }
  }

  private applyStarState(repo: GitHubRawRepo, starred: boolean): void {
    const name = repo.full_name;
    const present = this.repos.some(item => item.full_name === name);
    if (starred) {
      if (!present) this.total++;
      this.categoryRepos = [repo, ...this.categoryRepos.filter(item => item.full_name !== name)];
      if (!present && this.pages.has(1)) this.pages.get(1)!.unshift(repo);
    } else {
      for (const [page, items] of this.pages) this.pages.set(page, items.filter(item => item.full_name !== name));
      this.categoryRepos = this.categoryRepos.filter(item => item.full_name !== name);
      if (present) this.total = Math.max(0, this.total - 1);
    }
    // Remote Star membership is not permission to delete local annotations.
    this.rebuildLoadedRepos();
  }

  private async performStarWrite(repo: GitHubRawRepo, starred: boolean): Promise<StarWriteOutcome> {
    const operation = starred ? "Star" : "取消 Star";
    const owner = this.cacheKey;
    const headers = { ...this.headers, Accept: "application/vnd.github+json" };
    this.unstarBusy.add(repo.full_name);
    this.actionMessage = `正在提交${operation}：${repo.full_name}…`; this.actionError = false; this.publishStatus();
    try {
      const result = await submitGitHubStar(repo.full_name, headers, starred);
      if (result.state === "unknown") {
        this.uncertainStars.set(`${owner}/${repo.full_name.toLowerCase()}`, { owner, repo });
        this.actionMessage = `${operation}结果不确定，可能已在 GitHub 生效。请点击“刷新 / 核对”，不要重复提交。`;
        this.actionError = true; return "unknown";
      }
      if (result.state === "rejected") {
        this.actionMessage = `GitHub 拒绝本次${operation}（HTTP ${result.status}），请检查权限与额度。`;
        this.actionError = true; return "rejected";
      }
      this.applyStarState(repo, starred);
      try {
        await this.savePageCache(() => true, true);
        this.actionMessage = `GitHub 已确认${operation}：${repo.full_name}。`;
        this.actionError = false; return "saved";
      } catch {
        this.actionMessage = `GitHub 已确认${operation}，但本地缓存保存未确认；请稍后刷新核对，不要重复提交远端操作。`;
        this.actionError = true; return "local-failed";
      }
    } finally { this.unstarBusy.delete(repo.full_name); this.publishAll(); }
  }

  private async batchLocalGroups(names: string[], folder: string, owner: string): Promise<boolean> {
    const target = folder ? this.lists.find(list => list.name === folder && list.kind !== "container") : undefined;
    if (!names.length || owner !== this.cacheKey || (folder && !target)) return false;
    let before: Memberships = {}, after: Memberships = {};
    const ok = await this.mutateLocalGroups(data => {
      before = snapshotMemberships(data.memberships, names);
      assignLocalGroup(data, names, target?.id || null, target ? "add" : "clear");
      after = snapshotMemberships(data.memberships, names);
    }, "已在本机整理 " + names.length + " 个仓库，GitHub Star 未改变。", owner);
    if (!ok) return false;
    const changed = Object.keys(before).filter(key => JSON.stringify(before[key]) !== JSON.stringify(after[key])).length;
    if (!changed) return true;
    const deadline = Date.now() + 10000;
    let used = false;
    notifications.show({
      appType: "github", appName: "GitHub", title: "已更新 " + changed + " 个仓库分组", actionLabel: "撤销",
      showActions: true, duration: 10000, history: false, onClick: async () => {
        if (used || Date.now() > deadline || owner !== this.cacheKey) return;
        used = true;
        let restored = 0;
        const saved = await this.mutateLocalGroups(data => {
          restored = restoreUnchangedMemberships(data.memberships, before, after, new Set(data.groups.map(group => group.id)));
        }, "", owner);
        if (saved) notifications.show({ appType: "github", appName: "GitHub", title: "已撤销 " + restored + " 项分组改动", message: restored < changed ? "跳过了已被再次修改的项目。" : undefined });
      },
    });
    return true;
  }

  public async batchAddToList(targetListTitle: string): Promise<boolean> {
    return this.batchLocalGroups([...this.selectedRepos], targetListTitle, this.cacheKey);
  }

  public prepareBatchMove(): { names: string[]; submit: (folder: string) => Promise<boolean> } | undefined {
    const names = [...this.selectedRepos], owner = this.cacheKey;
    if (!names.length || !owner) return;
    return { names: [...names], submit: folder => this.batchLocalGroups(names, folder, owner) };
  }

  public async batchMoveToFolder(folder: string): Promise<boolean> {
    const prepared = this.prepareBatchMove();
    return prepared ? prepared.submit(folder) : false;
  }

  public async updateRepoRemark(fullName: string, data: Partial<{ summary: string; aiSummary: string; userRemark: string; tags: string[]; platforms: string[]; updatedAt: number; provider: string; model: string }>, expectedUserRemark?: string, beforeWrite?: () => void): Promise<void> {
    ++this.remarksRevision;
    try {
      this.remarks = await patchRemark(fullName, data, expectedUserRemark, beforeWrite);
      this.publishRepositories();
    } finally { ++this.remarksRevision; }
  }

  public async reloadRepoRemarks(): Promise<Record<string, any>> {
    ++this.remarksRevision;
    try {
      this.remarks = await readRemarks();
      this.publishRepositories();
      return this.remarks;
    } finally { ++this.remarksRevision; }
  }

  public async fetchGitHubRepoReadme(fullName: string, signal?: AbortSignal): Promise<string> {
    return readAiReadme(fullName, { ...this.headers }, signal);
  }

  public async callAiForRepoAnalysis(repo: GitHubRawRepo, readme: string, config?: GitHubAiConfig, signal?: AbortSignal, onSubmit?: () => void): Promise<{ summary: string; tags: string[]; platforms: string[] }> {
    return analyzeGitHubRepoWithAi(repo, readme, config || this.aiConfig || DEFAULT_GH_AI_CONFIG, signal, onSubmit);
  }

  public async testAiConnection(cfg: GitHubAiConfig, signal?: AbortSignal): Promise<boolean> {
    return testGitHubAiConnection(cfg, signal);
  }

  public setAiViewActive(active: boolean): void {
    this.aiViewActive = active;
    if (!active) { githubAiJob.unlockConfirmation = false; this.stopAiAnalysis(); }
  }

  public stopAiAnalysis(): void {
    this.aiJobController?.abort();
  }

  public acknowledgeAiChecked(): void {
    if (!this.aiViewActive || githubAiJob.busy || !githubAiJob.uncertain || !githubAiJob.unlockConfirmation) return;
    githubAiJob.uncertain = false; githubAiJob.unlockConfirmation = false;
    githubAiJob.message += " 用户声明已核对供应商记录，仅解除本页提交限制，未重新发送请求。";
  }

  public batchAnalyzeWithAi(): void {
    void this.analyzeAllWithAi([...this.selectedRepos]);
  }

  public async analyzeAllWithAi(filterRepos?: string[]): Promise<void> {
    // An explicitly empty selection must not fall back to the entire category.
    const selected = filterRepos === undefined ? undefined : new Set(filterRepos);
    const candidates = selected ? this.repos.filter(repo => selected.has(repo.full_name)) : this.getFilteredRepositories();
    const targets = candidates.filter(repo => !this.remarks[repo.full_name]?.summary).map(repo => this.copyStarTarget(repo));
    await this.runAiJob(targets);
  }

  private async runAiJob(targets: GitHubRawRepo[]): Promise<void> {
    if (!this.aiViewActive || this.initializing || this.pendingInitialization || this.viewReadSignal?.aborted || githubAiJob.busy) return;
    if (githubAiJob.uncertain) return;
    const cfg = { ...this.aiConfig };
    if (typeof cfg.apiKey !== "string" || !cfg.apiKey.trim()) {
      githubAiJob.message = "请先在 GitHub 设置中配置 AI 服务，没有提交请求。"; return;
    }
    if (!targets.length) {
      githubAiJob.message = "当前已加载清单中没有待分析仓库，没有提交请求。"; return;
    }
    const request = new AbortController(), revision = this.accountRevision, view = this.viewReadSignal;
    const cfgSnapshot = JSON.stringify(cfg);
    this.aiJobController = request; this.aiBatchRunning = targets.length > 1;
    await executeGitHubAiJob({
      targets,
      cfg,
      headers: { ...this.headers },
      request,
      viewSignal: view,
      isCurrent: () => this.aiJobController === request && !request.signal.aborted && this.aiViewActive
        && this.accountRevision === revision && this.viewReadSignal === view && !view?.aborted && JSON.stringify(this.aiConfig) === cfgSnapshot,
      onAnalyzingChange: (fullName, active) => {
        if (active) this.aiAnalyzing.add(fullName);
        else this.aiAnalyzing.delete(fullName);
        this.publishRepositories();
      },
      saveRemark: (fullName, data, beforeWrite) => this.updateRepoRemark(fullName, data, undefined, beforeWrite),
      onFinish: () => {
        if (this.aiJobController === request) this.aiJobController = undefined;
        this.aiBatchRunning = false;
      }
    });
  }

  public setSearchQuery(query: string): void {
    this.searchQuery = query;
    this.page = 1;
    this.publishAll();
    // 🌟 按需静默补全：仅当用户主动输入搜索词时，在后台静默补全全量 Star（绝不锁分页与点击）
    if (query.trim() && !this.allStarsLoaded && !this.loadingAllStars) {
      void this.ensureAllStarsLoaded({ silent: true });
    }
  }

  public startRepositoryDrag(fullName: string, event: DragEvent): void {
    if (!event.dataTransfer || this.viewReadSignal?.aborted) { event.preventDefault(); return; }
    event.dataTransfer.setData(REPOSITORY_DRAG_TYPE, fullName);
    event.dataTransfer.setData("text/plain", fullName);
    event.dataTransfer.effectAllowed = "move";
  }

  public resetLocalSearch(): void {
    this.searchQuery = "";
    this.page = 1;
    this.publishAll();
  }

  public setSearchRule(rule: GitHubSearchRule): void {
    this.searchRule = rule;
    if (getGitHubSearchRule() !== rule) setSharedSearchRule(rule);
    this.page = 1;
    this.publishAll();
  }

  public cycleSearchRule(): GitHubSearchRule {
    const rules: GitHubSearchRule[] = ["exact", "fuzzy", "topic", "smart"];
    const nextIdx = (rules.indexOf(this.searchRule) + 1) % rules.length;
    this.setSearchRule(rules[nextIdx]);
    return this.searchRule;
  }

  public changePage(p: number): void {
    this.page = Math.max(1, p);
    this.publishRepositories();
  }

  // ============================================================================
  // 视图派发中心 (Publishing to Controllers)
  // ============================================================================
  public publishAll(): void {
    this.publishStatus();
    this.publishFolders();
    const filtered = this.getFilteredRepositories();
    this.publishHero(filtered);
    this.publishRepositories(filtered);
    this.publishBatchBar(filtered);
  }

  private publishBoardLoading(): void {
    starBoardData.loading = this.initializing || this.loadingPage > 0 || this.loadingAllStars || this.listsLoading;
  }

  public publishStatus(): void {
    this.publishBoardLoading();
    const uncertain = [...this.uncertainStars.values()].some(item => item.owner === this.cacheKey);
    githubStatusController.update({
      actionText: this.actionMessage + (uncertain ? " [存在未确认的 Star 操作，请使用“刷新 / 核对”。]" : ""),
      actionError: this.actionError || uncertain
    });
  }

  public publishFolders(): void {
    // Publish replaced snapshots, including membership edits made in-place in Maps.
    starBoardData.ownerKey = this.cacheKey;
    starBoardData.searchQuery = this.searchQuery;
    starBoardData.defaultFolderName = this.defaultFolderName;
    starBoardData.repos = [...this.repos];
    starBoardData.lists = [...this.lists];
    starBoardData.repoListNames = new Map([...this.repoListNames].map(([name, lists]) => [name, [...lists]]));
    starBoardData.collapsedIds = new Set(this.collapsedIds);
    starBoardData.total = this.total;
    starBoardData.allStarsLoaded = this.allStarsLoaded;
    starBoardData.pagedByServer = this.pages.size > 0 && !this.allStarsLoaded && !this.searchQuery.trim();
    this.publishBoardLoading();
    const sourceRepos = this.allStarsLoaded && this.categoryRepos.length ? this.categoryRepos : this.repos;
    const folderViews = buildGitHubFolderViews({
      sourceRepos,
      totalCount: this.total || this.repos.length,
      active: this.active,
      uncatLabel: this.UNCAT,
      cats: this.cats,
      lists: this.lists.filter(l => l.kind !== "container"),
      getRepoFolders: (fullName) => this.getRepoFolders(fullName)
    });

    githubFolderController.update(folderViews);
  }

  public publishHero(filtered = this.getFilteredRepositories()): void {
    githubHeroController.update(buildGitHubHeroSnapshot({
      active: this.active,
      uncatLabel: this.UNCAT,
      filteredCount: filtered.length,
      batchMode: this.batchMode
    }));
  }

  public publishRepositories(filtered = this.getFilteredRepositories()): void {
    githubRepositoryController.update(buildGitHubRepositoriesSnapshot({
      filtered,
      page: this.page,
      loadedCount: this.repos.length,
      batchMode: this.batchMode,
      initializing: this.initializing,
      actionMessage: this.actionMessage,
      searchQuery: this.searchQuery,
      remarks: this.remarks,
      aiAnalyzing: this.aiAnalyzing,
      selectedRepos: this.selectedRepos,
      getRepoFolder: (fullName) => this.getRepoFolder(fullName),
      getRepoFolders: (fullName) => this.getRepoFolders(fullName)
    }));
  }

  public publishBatchBar(visible = this.getFilteredRepositories()): void {
    const allSelected = visible.length > 0 && visible.every((r) => this.selectedRepos.has(r.full_name));
    starBoardData.selectedRepos = new Set(this.selectedRepos);
    githubBatchBarController.update({
      active: this.batchMode,
      selectedCount: this.selectedRepos.size,
      allSelected
    });
  }

  /** Same category and search-rule semantics used by the Star workspace. */
  public getDashboardSearchResults(): GitHubRawRepo[] {
    return filterStarredRepos({
      repos: this.allStarsLoaded && this.categoryRepos.length ? this.categoryRepos : this.repos,
      active: "全部", uncatLabel: this.UNCAT, searchQuery: this.searchQuery, searchRule: this.searchRule,
      remarks: this.remarks, getRepoFolders: (fullName) => this.getRepoFolders(fullName),
    });
  }

  private getFilteredRepositories(): GitHubRawRepo[] {
    return filterStarredRepos({
      repos: this.repos,
      active: this.active,
      uncatLabel: this.UNCAT,
      searchQuery: this.searchQuery,
      searchRule: this.searchRule,
      remarks: this.remarks,
      getRepoFolders: (fullName) => this.getRepoFolders(fullName)
    });
  }

  public async loadAccountCredentials(): Promise<{ ghUser: string; ghToken: string }> {
    return readGitHubAccountCredentialsFromStorage();
  }

  public async verifyAccountCredentials(
    rawUser: string,
    rawToken: string,
    signal: AbortSignal
  ): Promise<{ login: string; rateLimit?: { remaining?: number; limit?: number } }> {
    const user = rawUser.trim();
    const token = rawToken.trim();
    const headers = createGitHubReadHeaders(token);
    const path = token ? "https://api.github.com/user" : `https://api.github.com/users/${encodeURIComponent(user)}`;
    const res: any = await readGitHubResponse(path, headers, signal);
    const data = res?.data;
    if (!data || typeof data.login !== "string" || !data.login || data.login.length > 100 || typeof data.id !== "number") {
      throw new GitHubReadError("format", "GitHub 身份响应格式无效。");
    }
    return {
      login: data.login,
      rateLimit: res?.rateLimit
        ? { remaining: res.rateLimit.remaining ?? 0, limit: res.rateLimit.limit ?? 0 }
        : undefined
    };
  }

  public async saveAccountCredentials(
    draft: { ghUser: string; ghToken: string },
    initial: { ghUser: string; ghToken: string }
  ): Promise<{ accountChanged: boolean; credentials: { ghUser: string; ghToken: string } }> {
    const latest = await this.loadAccountCredentials();
    const payload: Record<string, string> = {};
    for (const key of ["ghUser", "ghToken"] as const) {
      if (draft[key] !== initial[key]) {
        if (latest[key] !== initial[key]) {
          throw new Error("账号配置已在其他页面被修改，请重试读取后再保存。");
        }
        latest[key] = draft[key].trim();
        payload[key] = latest[key];
      }
    }
    await writeGitHubAccountCredentialsToStorage(payload);
    const accountChanged = "ghUser" in payload || "ghToken" in payload;
    if (accountChanged) {
      await this.loadGitHub(latest.ghUser, latest.ghToken);
    }
    return { accountChanged, credentials: latest };
  }
}

export const gitHubService = GitHubService.getInstance();
