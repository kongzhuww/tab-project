/**
 * Todoist 待办与日程数据服务（无 DOM 依赖）。
 * 封装 Todoist API v1、离线缓存、多视图数据聚合、日历联动与番茄钟限时管理。
 */

import type {
  TodoistTaskItem,
  TodoistColumnItem,
  TodoistProjectOption
} from "../todoist/task-list-store";
import { createTodoistChangeChannel } from "../todoist/change-channel";
import { TodoistApiError, todoistHttpError } from "../todoist/api-error";
import { TODOIST_ACTIVE_PROJECT_ID_KEY, TODOIST_TOKEN_KEY } from "../todoist/settings-keys";
import type { TodoistWorkspaceView } from "../todoist/workspace";
import { storageCache } from "./storage-cache.service";
import {
  formatDueText,
  isTodoistTaskCompleted,
  mapTodoistTasks,
  todoistResults,
  type TodoistRawProject,
  type TodoistRawSection,
  type TodoistRawTask,
  type TodoistTimedTask,
  type TodoistTimerSnapshot
} from "../todoist/task-mapping";
import { FILE_ORIGIN, todoistFileUrl, type TaskComment } from "../todoist/task-images";
import { uploadTodoistFile } from "../todoist/file-upload";
import { deadlineSignal } from "../core/http-timeout";
import {
  hasExtensionLocalStorage,
  readExtensionStorage,
  listExtensionKeys,
  removeExtensionStorage,
  writeExtensionStorage
} from "../core/storage-repo";
import { accountScopeDigest, workspaceRuntime } from "../core/workspace-runtime";
import {
  TodoistTimerManager,
  TODOIST_TIMED_TASKS_KEY,
  TODOIST_TIMER_DURATION_KEY
} from "./todoist-timers";
import {
  fetchTodoistWorkspaceOnline,
  readCachedTodoistWorkspace,
  TODOIST_WORKSPACE_CACHE_KEY
} from "./todoist-workspace-loader";

export { isTodoistTaskCompleted };
export type {
  TodoistRawTask,
  TodoistRawProject,
  TodoistRawSection,
  TodoistTimedTask,
  TodoistTimerSnapshot
};

export interface TodoistStateHooks {
  withWrite<T>(operation: () => Promise<T>): Promise<T>;
  bumpDataRevision(): void;
}

let stateHooks: TodoistStateHooks = {
  withWrite: (operation) => operation(),
  bumpDataRevision: () => {},
};

export function configureTodoistStateHooks(hooks: TodoistStateHooks): void {
  stateHooks = hooks;
}

const DEFAULT_SECTION_NAME_KEY = "todoistDefaultSectionName";

export function getDefaultSectionName(): string {
  try {
    return localStorage.getItem(DEFAULT_SECTION_NAME_KEY) || "默认板块";
  } catch {
    return "默认板块";
  }
}

export function setDefaultSectionName(name: string): void {
  const clean = String(name || "").trim() || "默认板块";
  try {
    localStorage.setItem(DEFAULT_SECTION_NAME_KEY, clean);
  } catch {}
  if (hasExtensionLocalStorage()) {
    try { void writeExtensionStorage({ [DEFAULT_SECTION_NAME_KEY]: clean }).catch(() => {}); } catch {}
  }
}

export interface TodoistWorkspaceData {
  /** Transient stale-cache warning, never persisted as a successful snapshot. */
  readWarning?: string;
  columns: TodoistColumnItem[];
  projects: TodoistProjectOption[];
  activeProjectId: string;
  activeProjectName: string;
  availableLabels: string[];
}

export { TODOIST_TIMED_TASKS_KEY, TODOIST_TIMER_DURATION_KEY, TODOIST_WORKSPACE_CACHE_KEY };
export { TODOIST_TOKEN_KEY, TODOIST_ACTIVE_PROJECT_ID_KEY };

export class TodoistService {
  private static instance: TodoistService;
  private token: string = "";
  private sessionEpoch = 0;
  private readonly timers = new TodoistTimerManager();

  // 任务变更监听器 (日历等协同)
  private taskListeners: Set<(change: { type: string; task?: any; date?: string }) => void> = new Set();

  // 项目与活动上下文缓存
  private cachedProjects: TodoistRawProject[] = [];
  private activeProjectId: string = (typeof localStorage !== "undefined" && localStorage.getItem("todoist_active_project_id")) || "";
  private inboxProjectId: string = (typeof localStorage !== "undefined" && localStorage.getItem("todoist_inbox_project_id")) || "";
  private activeProjectName: string = "";

  private readonly changeChannel: {
    publish(token: string): Promise<void>;
    markSynced?(token: string): Promise<void>;
    clear?(): void;
  } = createTodoistChangeChannel(() => this.initToken(), () => {
    this.invalidateWorkspaceSnapshots();
    stateHooks.bumpDataRevision();
  });

  private constructor() {
    this.initToken();
    void this.timers.init();
  }

  public static getInstance(): TodoistService {
    if (!TodoistService.instance) {
      TodoistService.instance = new TodoistService();
    }
    return TodoistService.instance;
  }

  public async initToken(): Promise<string> {
    if (hasExtensionLocalStorage()) {
      // 迁移并清除可能残留错误任务计数的历史脏缓存
      void removeExtensionStorage([
        "todoistWorkspaceCacheV1",
        "todoistWorkspaceCacheV2",
        "lw_cache_inbox",
        "lw_cache_today",
        "lw_cache_projects:default"
      ]).catch(() => {});
      const res = await readExtensionStorage([TODOIST_TOKEN_KEY, TODOIST_ACTIVE_PROJECT_ID_KEY]);
      const nextToken = typeof res[TODOIST_TOKEN_KEY] === "string" ? res[TODOIST_TOKEN_KEY] : "";
      if (nextToken !== this.token) {
        this.sessionEpoch += 1;
        this.token = nextToken;
      }
      // 空字符串是明确清空；只有旧版本缺少该键时才沿用本地镜像。
      const project = res[TODOIST_ACTIVE_PROJECT_ID_KEY];
      if (typeof project === "string" || typeof project === "number") this.activeProjectId = String(project);
    }
    return this.token;
  }

  public setActiveProjectId(projectId: string): void {
    this.activeProjectId = String(projectId || "");
    if (typeof localStorage !== "undefined") {
      try { localStorage.setItem("todoist_active_project_id", this.activeProjectId); } catch {}
    }
    if (hasExtensionLocalStorage()) {
      const value = this.activeProjectId;
      void stateHooks.withWrite(async () => { await writeExtensionStorage({ [TODOIST_ACTIVE_PROJECT_ID_KEY]: value }); })
        .catch(() => console.warn("[Todoist] Project preference persistence failed."));
    }
  }

  public getActiveProjectId(): string {
    return this.activeProjectId;
  }

  public getActiveProjectName(): string {
    return this.activeProjectName;
  }

  public setToken(token: string): void {
    const nextToken = token.trim();
    if (nextToken !== this.token) {
      this.sessionEpoch += 1;
      workspaceRuntime.clearScope("todoist:");
    }
    this.token = nextToken;
    if (hasExtensionLocalStorage()) {
      const value = this.token;
      void stateHooks.withWrite(async () => { await writeExtensionStorage({ [TODOIST_TOKEN_KEY]: value }); })
        .catch(() => console.warn("[Todoist] Account configuration persistence failed."));
    }
  }

  public async loadAccountToken(): Promise<string> {
    if (hasExtensionLocalStorage()) {
      const data = await readExtensionStorage(TODOIST_TOKEN_KEY);
      return typeof data[TODOIST_TOKEN_KEY] === "string" ? data[TODOIST_TOKEN_KEY] : "";
    }
    return typeof localStorage !== "undefined" ? (localStorage.getItem(TODOIST_TOKEN_KEY) || "") : "";
  }

  /** Module settings await persistence before switching the active credential. */
  public async saveAccountToken(token: string): Promise<void> {
    const value = token.trim();
    if (!value) throw new Error("请填写 Todoist Token");
    if (hasExtensionLocalStorage()) {
      const previous = await readExtensionStorage(TODOIST_TOKEN_KEY);
      await writeExtensionStorage({ [TODOIST_TOKEN_KEY]: value });
      if (previous[TODOIST_TOKEN_KEY] !== value) {
        const keys = (await listExtensionKeys())
          .filter(key => key.startsWith("todoistSnapshot:"));
        await removeExtensionStorage([TODOIST_WORKSPACE_CACHE_KEY, ...keys]);
        if (typeof localStorage !== "undefined") {
          try {
            Object.keys(localStorage)
              .filter(k => k.startsWith("todoist_fast_snapshot:") || k === "todoist_calendar_cache_v1" || k === "todoist_labels_cache_v1")
              .forEach(k => localStorage.removeItem(k));
          } catch {}
        }
        this.changeChannel.clear?.();
        this.invalidateWorkspaceSnapshots();
      }
    } else {
      localStorage.setItem(TODOIST_TOKEN_KEY, value);
      if (value !== this.token) this.workspaceMemoryCache.clear();
    }
    if (value !== this.token) {
      this.sessionEpoch += 1;
      workspaceRuntime.clearScope("todoist:");
    }
    this.token = value;
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("todoist:account-updated"));
    }
  }

  public getToken(): string {
    return this.token;
  }

  /**
   * API v1 请求器（仅只读 404 可回退 rest/v2，写操作不重发）
   */
  private rateLimit: { token: string; until: number } | undefined;
  public async api<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const deadline = deadlineSignal(15000, { parent: options.signal ?? undefined });
    let submitted = false;
    try {
      deadline.signal.throwIfAborted();
      if (!this.token) {
        try { await this.initToken(); } catch { throw new TodoistApiError("configuration"); }
        deadline.signal.throwIfAborted();
        if (!this.token) throw new TodoistApiError("configuration");
      }
      const requestToken = this.token;
      if (this.rateLimit?.token === requestToken && this.rateLimit.until > Date.now())
        throw new TodoistApiError("rate-limit", 429, this.rateLimit.until - Date.now());
      const headers = new Headers(options.headers || {});
      headers.set("Authorization", `Bearer ${requestToken}`);
      if (options.body && typeof options.body === "string" && !headers.has("Content-Type"))
        headers.set("Content-Type", "application/json");
      const base = "https://api.todoist.com/api/v1";
      const url = endpoint.startsWith("http") ? endpoint : `${base}${endpoint}`;
      const target = new URL(url);
      if (target.origin !== "https://api.todoist.com" || target.username || target.password)
        throw new TodoistApiError("configuration");
      const method = String(options.method || "GET").toUpperCase();
      const writing = !["GET", "HEAD"].includes(method);
      const init = { ...options, headers, signal: deadline.signal, credentials: "omit" as const, redirect: "error" as const };
      submitted = true;
      let resp = await fetch(url, init);
      if (resp.status === 404 && !endpoint.startsWith("http") && !writing) {
        // Only an unsupported read endpoint may fall back; auth/rate limits never do.
        await resp.body?.cancel();
        resp = await fetch(`https://api.todoist.com/rest/v2${endpoint}`, init);
      }
      if (!resp.ok) {
        const error = todoistHttpError(resp, submitted);
        if (error.kind === "rate-limit")
          this.rateLimit = { token: requestToken, until: Date.now() + (error.retryAfterMs || 60000) };
        await resp.body?.cancel();
        throw error;
      }
      if (writing) {
        if (requestToken === this.token) {
          this.invalidateWorkspaceSnapshots();
          stateHooks.bumpDataRevision();
        }
        void this.changeChannel.publish(requestToken);
      }
      if (resp.status === 204) return null as T;
      try { return await resp.json(); } catch (error) {
        if (deadline.signal.aborted) throw error;
        throw new TodoistApiError("invalid-response", resp.status, undefined, submitted);
      }
    } catch (error) {
      if (error instanceof TodoistApiError) throw error;
      if (deadline.signal.aborted) throw new TodoistApiError(
        deadline.wasExternallyAborted() ? "cancelled" : deadline.timedOut() ? "timeout" : "cancelled", undefined, undefined, submitted);
      throw new TodoistApiError("network", undefined, undefined, submitted);
    } finally {
      deadline.dispose();
    }
  }

  // ==========================================================================
  // 工作区加载与数据驱动：内存 + 持久化离线双层缓存，实现秒开。
  // ==========================================================================

  private workspaceMemoryCache = new Map<string, { data: TodoistWorkspaceData; timestamp: number }>();
  private workspaceMutationVersion = 0;
  private workspaceCacheInvalidated = false;

  public isWorkspaceCacheInvalidated(): boolean {
    return this.workspaceCacheInvalidated;
  }

  public invalidateWorkspaceSnapshots(): void {
    ++this.workspaceMutationVersion;
    this.workspaceCacheInvalidated = true;
    this.workspaceMemoryCache.clear();
  }

  public updateLocalCacheOnTaskCreated(task: TodoistRawTask, view: string, projectId?: string, targetSectionId?: string) {
    const key = this.getWorkspaceCacheKey(view, projectId);
    const mem = this.workspaceMemoryCache.get(key);
    if (mem && mem.data && Array.isArray(mem.data.columns) && mem.data.columns.length > 0) {
      let col = mem.data.columns.find((c) => {
        if (targetSectionId !== undefined) return c.sectionId === targetSectionId;
        if (task.section_id) return c.sectionId === task.section_id;
        return false;
      });
      if (!col) {
        col = mem.data.columns.find((c) => !c.sectionId) || mem.data.columns[0];
      }
      if (col) {
        const mapped = this.mapTasks([task], new Date().toISOString().slice(0, 10))[0];
        if (mapped && !col.tasks.some((t) => t.id === String(task.id))) {
          col.tasks.push(mapped);
        }
      }
    }
  }

  public getFastSnapshot(
    view: TodoistWorkspaceView = "inbox",
    targetProjectId?: string
  ): TodoistWorkspaceData | null {
    if (this.workspaceCacheInvalidated) return null;
    const key = this.getWorkspaceCacheKey(view, targetProjectId);
    const mem = this.workspaceMemoryCache.get(key);
    if (mem?.data?.columns && Array.isArray(mem.data.columns) && mem.data.columns.length > 0) {
      return mem.data;
    }
    if (typeof localStorage !== "undefined") {
      try {
        const raw = localStorage.getItem(`todoist_fast_snapshot:${key}`);
        if (raw) {
          const entry = JSON.parse(raw);
          if (entry?.data?.columns && Array.isArray(entry.data.columns) && entry.data.columns.length > 0) {
            this.workspaceMemoryCache.set(key, entry);
            return entry.data;
          }
        }
      } catch {}
    }
    return null;
  }

  public getWorkspaceCacheKey(view: string, projectId?: string): string {
    if (view === "projects") {
      return `v3:projects:${projectId || this.activeProjectId || "default"}`;
    }
    return `v3:${view}`;
  }

  public async getCachedWorkspaceData(
    view: TodoistWorkspaceView = "inbox",
    targetProjectId?: string
  ): Promise<TodoistWorkspaceData | null> {
    const key = this.getWorkspaceCacheKey(view, targetProjectId);
    return readCachedTodoistWorkspace({
      view,
      targetProjectId,
      cacheKey: key,
      activeProjectId: this.activeProjectId,
      activeProjectName: this.activeProjectName,
      memoryCache: this.workspaceMemoryCache,
      isCacheInvalidated: () => this.workspaceCacheInvalidated,
      getMutationVersion: () => this.workspaceMutationVersion
    });
  }

  public async loadWorkspaceData(
    view: TodoistWorkspaceView = "inbox",
    targetProjectId?: string,
    force = false,
    signal?: AbortSignal
  ): Promise<TodoistWorkspaceData> {
    await this.initToken();
    signal?.throwIfAborted();
    if (!this.token) {
      const cached = await this.getCachedWorkspaceData(view, targetProjectId);
      signal?.throwIfAborted();
      return cached || { columns: [], projects: [], activeProjectId: "", activeProjectName: "", availableLabels: [] };
    }
    if (!force && !this.workspaceCacheInvalidated) {
      const key = this.getWorkspaceCacheKey(view, targetProjectId);
      const cached = await this.getCachedWorkspaceData(view, targetProjectId);
      const mem = this.workspaceMemoryCache.get(key);
      const todayStr = new Date().toLocaleDateString("en-CA");
      const staleTodayRollover = view === "today" && mem?.timestamp
        ? new Date(mem.timestamp).toLocaleDateString("en-CA") !== todayStr
        : false;
      if (cached && cached.columns?.length && !staleTodayRollover) {
        return cached;
      }
    }
    // The window already paints its cloned cache. No detached SWR callback may write its store.
    return this.fetchWorkspaceDataOnline(view, targetProjectId, signal, { force });
  }

  public async fetchWorkspaceDataOnline(
    view: TodoistWorkspaceView = "inbox",
    targetProjectId?: string,
    signal?: AbortSignal,
    options: { force?: boolean } = {}
  ): Promise<TodoistWorkspaceData> {
    const startEpoch = this.sessionEpoch;
    const startScope = accountScopeDigest(this.token);
    const isSameAccountSession = () => this.sessionEpoch === startEpoch && accountScopeDigest(this.token) === startScope;
    const projectKey = targetProjectId || this.activeProjectId || "default";
    const taskKey = `todoist:${startScope}:${startEpoch}:${view}:${projectKey}`;

    let result: TodoistWorkspaceData;
    try {
      const coordinated = await workspaceRuntime.runCoordinatedTask(
        taskKey,
        (sharedSignal) => fetchTodoistWorkspaceOnline({
          view,
          targetProjectId,
          signal: sharedSignal,
          getWorkspaceCacheKey: (v, p) => this.getWorkspaceCacheKey(v, p),
          getMutationVersion: () => this.workspaceMutationVersion,
          isCacheInvalidated: () => this.workspaceCacheInvalidated,
          setCacheInvalidated: (val) => {
            if (isSameAccountSession()) this.workspaceCacheInvalidated = val;
          },
          setMemoryCache: (k, entry) => {
            if (isSameAccountSession()) this.workspaceMemoryCache.set(k, entry);
          },
          getActiveProjectId: () => this.activeProjectId,
          getActiveProjectName: () => this.activeProjectName,
          setActiveProject: (id, name) => {
            if (!isSameAccountSession()) return;
            this.setActiveProjectId(id);
            this.activeProjectName = name;
          },
          getInboxProjectId: () => this.inboxProjectId,
          setInboxProjectId: (id) => {
            if (isSameAccountSession()) this.inboxProjectId = id;
          },
          setCachedProjects: (projects) => {
            if (isSameAccountSession()) this.cachedProjects = projects;
          },
          getDefaultSectionName: () => this.getDefaultSectionName(),
          getProjects: (sig) => this.getProjects(sig),
          getSections: (pid, sig) => this.getSections(pid, sig),
          getTasks: (filter, sig) => this.getTasks(filter, sig),
          getTasksByProject: (pid, sig) => this.getTasksByProject(pid, sig),
          mapTasks: (rawTasks, nowStr, orderField) => this.mapTasks(rawTasks, nowStr, orderField),
          markSynced: () => {
            if (isSameAccountSession()) void this.changeChannel.markSynced?.(this.token);
          },
          getCachedWorkspaceData: (v, p) => this.getCachedWorkspaceData(v, p)
        }),
        {
          policy: "single-flight",
          signal,
          cooldownMs: options.force ? 0 : 1500,
          shareResultAcrossTabs: !options.force,
          broadcastDomain: "todoist",
          fallbackOnCooldown: async () => {
            try {
              const cached = await this.getCachedWorkspaceData(view, targetProjectId);
              if (cached) {
                return { hit: true as const, value: cached };
              }
              return { hit: false as const };
            } catch (error) {
              return {
                hit: false as const,
                error: error instanceof Error ? error : new Error(String(error)),
              };
            }
          },
        }
      );
      result = coordinated.result;
    } catch (err) {
      if (!isSameAccountSession()) {
        throw new Error("Todoist 账号会话已切换，已丢弃旧账号响应");
      }
      throw err;
    }
    if (!isSameAccountSession()) {
      throw new Error("Todoist 账号会话已切换，已丢弃旧账号响应");
    }
    return result;
  }

  public mapTasks(rawTasks: TodoistRawTask[], nowStr: string, orderField: "child_order" | "day_order" = "child_order"): TodoistTaskItem[] {
    return mapTodoistTasks(rawTasks, nowStr, orderField, this.timers.timedTasks, (timed) => this.timers.formatDeadline(timed));
  }

  // ==========================================================================
  // 日历模块协同与事件广播 (`window.LogicWeaverTodoistTasks`)
  // ==========================================================================

  public async listCalendarTasks(signal?: AbortSignal): Promise<TodoistRawTask[]> {
    signal?.throwIfAborted();
    await this.initToken();
    signal?.throwIfAborted();
    if (!this.token) throw new Error("Todoist 尚未配置，未读取日历任务");
    const tasks = new Map<string, TodoistRawTask>();
    const cursors = new Set<string>();
    let cursor = "";
    for (let page = 0; page < 100; page++) {
      signal?.throwIfAborted();
      const query = new URLSearchParams({ limit: "200" });
      if (cursor) query.set("cursor", cursor);
      const response = await this.api<any>(`/tasks?${query}`, { signal });
      const results = todoistResults<TodoistRawTask>(response);
      for (const task of results) if (task?.id && !isTodoistTaskCompleted(task)) tasks.set(String(task.id), task);
      const next = String(response?.next_cursor || "");
      if (!next) return [...tasks.values()];
      if (cursors.has(next)) throw new Error("日历任务分页游标重复");
      cursors.add(next); cursor = next;
    }
    throw new Error("日历任务分页超出上限，未应用不完整列表");
  }

  public async setTaskDueDate(taskId: string, date: string): Promise<TodoistRawTask> {
    const dueDate = String(date || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) throw new Error("截止日期格式无效");
    const updated = await this.updateTask(taskId, { due_string: dueDate });
    this.broadcastTaskChange({ type: "due", task: updated, date: dueDate });
    return updated;
  }

  public subscribeTasks(listener: (change: { type: string; task?: any; date?: string }) => void): () => void {
    this.taskListeners.add(listener);
    return () => this.taskListeners.delete(listener);
  }

  private broadcastTaskChange(change: { type: string; task?: any; date?: string }): void {
    this.taskListeners.forEach((l) => {
      try { l(change); } catch {}
    });
  }

  // ==========================================================================
  // 番茄钟与限时任务管理 (`window.LogicWeaverTodoistTimer`)
  // ==========================================================================

  public getTimerSnapshot(): TodoistTimerSnapshot {
    return this.timers.getSnapshot();
  }

  public async setTimerDuration(minutes: number): Promise<number> {
    return this.timers.setDuration(minutes);
  }

  public async createTimer(title: string, duration = this.timers.duration): Promise<TodoistTimedTask> {
    return this.timers.createTimer(title, duration, (payload) => this.createTask(payload));
  }

  public async completeTimer(timerId: string): Promise<void> {
    return this.timers.completeTimer(
      timerId,
      (taskId) => this.toggleTaskCompletion(taskId, true),
      (taskId) => this.broadcastTaskChange({ type: "removed", task: { id: taskId } })
    );
  }

  public async snoozeTimer(timerId: string, minutes = 5): Promise<TodoistTimedTask> {
    return this.timers.snoozeTimer(timerId, minutes);
  }

  public async claimExpiredTimer(timerId: string): Promise<TodoistTimedTask | null> {
    return this.timers.claimExpiredTimer(timerId);
  }

  public subscribeTimer(listener: (snapshot: TodoistTimerSnapshot) => void): () => void {
    return this.timers.subscribe(listener);
  }

  // ==========================================================================
  // 标准 REST API 原生 CRUD
  // ==========================================================================

  public getDefaultSectionName(): string {
    return getDefaultSectionName();
  }

  public setDefaultSectionName(name: string): void {
    setDefaultSectionName(name);
  }

  public async getProjects(signal?: AbortSignal): Promise<TodoistRawProject[]> {
    const res = await this.api<any>("/projects?limit=200", { signal });
    return todoistResults<TodoistRawProject>(res);
  }

  public async getSections(projectId: string, signal?: AbortSignal): Promise<TodoistRawSection[]> {
    const res = await this.api<any>(`/sections?project_id=${encodeURIComponent(projectId)}&limit=200`, { signal });
    return todoistResults<TodoistRawSection>(res);
  }

  public async getTasks(filter?: string, signal?: AbortSignal): Promise<TodoistRawTask[]> {
    if (filter) {
      try {
        const res = await this.api<any>(`/tasks/filter?query=${encodeURIComponent(filter)}`, { signal });
        return todoistResults<TodoistRawTask>(res);
      } catch (error) {
        signal?.throwIfAborted();
        if (!(error instanceof TodoistApiError) || error.kind !== "not-found") throw error;
        try {
          const res = await this.api<any>(`/tasks?filter=${encodeURIComponent(filter)}`, { signal });
          return todoistResults<TodoistRawTask>(res);
        } catch (error) {
          signal?.throwIfAborted();
          if (!(error instanceof TodoistApiError) || error.kind !== "not-found") throw error;
          const fallback = await this.api<any>("/tasks?limit=200", { signal });
          return todoistResults<TodoistRawTask>(fallback);
        }
      }
    }
    const res = await this.api<any>("/tasks?limit=200", { signal });
    return todoistResults<TodoistRawTask>(res);
  }

  public async getTasksByProject(projectId: string, signal?: AbortSignal): Promise<TodoistRawTask[]> {
    const res = await this.api<any>(`/tasks?project_id=${encodeURIComponent(projectId)}&limit=200`, { signal });
    return todoistResults<TodoistRawTask>(res);
  }

  public async toggleTaskCompletion(taskId: string, completed: boolean): Promise<void> {
    const endpoint = completed
      ? `/tasks/${encodeURIComponent(taskId)}/close`
      : `/tasks/${encodeURIComponent(taskId)}/reopen`;
    await this.api(endpoint, { method: "POST" });
  }

  public async reopenTask(taskId: string): Promise<void> {
    await this.api(`/tasks/${encodeURIComponent(taskId)}/reopen`, { method: "POST" });
    this.broadcastTaskChange({ type: "updated", task: { id: taskId, checked: false, is_completed: false } });
  }

  public async updateTask(
    taskId: string,
    updates: {
      content?: string;
      description?: string;
      priority?: number;
      due_string?: string;
      due_date?: string;
      labels?: string[];
      child_order?: number;
      day_order?: number;
    }
  ): Promise<TodoistRawTask> {
    return this.api<TodoistRawTask>(`/tasks/${encodeURIComponent(taskId)}`, {
      method: "POST",
      body: JSON.stringify(updates)
    });
  }

  public async createTask(payload: {
    content: string;
    description?: string;
    project_id?: string;
    section_id?: string;
    due_string?: string;
    due_date?: string;
    due_datetime?: string;
    priority?: number;
    labels?: string[];
  }, requestId?: string): Promise<TodoistRawTask> {
    return this.api<TodoistRawTask>("/tasks", {
      method: "POST",
      headers: requestId ? { "X-Request-Id": requestId } : undefined,
      body: JSON.stringify(payload)
    });
  }

  /**
   * 上传二进制文件/图片至 Todoist 官方云端存储 (Sync API v9 uploads)
   */
  public async uploadFile(file: File | Blob, fileName = "image.png"): Promise<{
    file_name: string;
    file_size: number;
    file_type: string;
    file_url: string;
    upload_state: string;
  }> {
    if (!this.token) {
      await this.initToken();
      if (!this.token) throw new Error("请先在设置中配置 Todoist Token");
    }

    return uploadTodoistFile(this.token, file, fileName);
  }

  /**
   * 为任务添加评论与附件
   */
  public async addComment(payload: {
    task_id: string;
    content?: string;
    attachment?: {
      resource_type: "file";
      file_url: string;
      file_name: string;
      file_type: string;
    };
  }): Promise<any> {
    return this.api("/comments", {
      method: "POST",
      body: JSON.stringify(payload)
    });
  }

  /**
   * 创建任务并附带上传好的图片附件（同时在 description 注入 Markdown 预览并在评论区关联附件）
   */
  public async createTaskWithAttachments(payload: {
    content: string;
    description?: string;
    project_id?: string;
    section_id?: string;
    due_string?: string;
    due_date?: string;
    due_datetime?: string;
    priority?: number;
    labels?: string[];
    attachments?: Array<{
      file_url: string;
      file_name: string;
      file_type: string;
    }>;
  }): Promise<TodoistRawTask> {
    let description = payload.description || "";
    const attachments = payload.attachments || [];

    // 在描述中追加图片预览
    if (attachments.length > 0) {
      for (const att of attachments) {
        description += `\n\n![${att.file_name}](${att.file_url})`;
      }
    }

    const createdTask = await this.createTask({
      content: payload.content,
      description: description.trim() || undefined,
      project_id: payload.project_id,
      section_id: payload.section_id,
      due_string: payload.due_string,
      due_date: payload.due_date,
      due_datetime: payload.due_datetime,
      priority: payload.priority,
      labels: payload.labels
    });

    // 关联官方 Comment 附件
    if (createdTask && createdTask.id && attachments.length > 0) {
      for (const att of attachments) {
        try {
          await this.addComment({
            task_id: String(createdTask.id),
            content: `📎 附件图片: ${att.file_name}`,
            attachment: {
              resource_type: "file",
              file_url: att.file_url,
              file_name: att.file_name,
              file_type: att.file_type
            }
          });
        } catch (err) {
          console.warn("[Todoist] Add comment attachment failed:", err);
        }
      }
    }

    return createdTask;
  }

  public async deleteTask(taskId: string): Promise<void> {
    await this.api(`/tasks/${encodeURIComponent(taskId)}`, { method: "DELETE" });
  }

  public async moveTask(taskId: string, target: { projectId: string; sectionId: string }): Promise<TodoistRawTask> {
    if (!taskId || taskId.startsWith("optimistic-") || !target.projectId) throw new Error("任务或目标项目尚未就绪");
    // Exactly one destination; project destination moves to its root (no section).
    const destination = target.sectionId ? { section_id: target.sectionId } : { project_id: target.projectId };
    try {
      const task = await this.api<TodoistRawTask>(`/tasks/${encodeURIComponent(taskId)}/move`, {
        method: "POST", body: JSON.stringify(destination)
      });
      if (!task || String(task.id) !== taskId || String(task.project_id) !== target.projectId ||
          String(task.section_id || "") !== target.sectionId) throw new Error("任务移动回复未确认目标，请刷新核对");
      return task;
    } finally { this.invalidateWorkspaceSnapshots(); }
  }

  public async moveTaskToProject(taskId: string, projectId: string): Promise<TodoistRawTask> {
    return this.moveTask(taskId, { projectId, sectionId: "" });
  }

  public async reorderTask(taskId: string, order: number, today = false): Promise<TodoistRawTask> {
    if (!taskId || taskId.startsWith("optimistic-") || !Number.isInteger(order) || order < 1) {
      throw new Error("任务排序参数无效");
    }
    try {
      const task = await this.updateTask(taskId, today ? { day_order: order } : { child_order: order });
      if (!task || String(task.id) !== taskId || Number(task[today ? "day_order" : "child_order"]) !== order) {
        throw new Error("任务排序回复未确认，请刷新核对");
      }
      return task;
    } finally { this.invalidateWorkspaceSnapshots(); }
  }

  public async createSection(name: string, projectId: string): Promise<TodoistRawSection> {
    return this.api<TodoistRawSection>("/sections", {
      method: "POST",
      body: JSON.stringify({ name: name.trim(), project_id: projectId })
    });
  }

  public async renameSection(sectionId: string, newName: string): Promise<TodoistRawSection> {
    return this.api<TodoistRawSection>(`/sections/${encodeURIComponent(sectionId)}`, {
      method: "POST",
      body: JSON.stringify({ name: newName.trim() })
    });
  }

  public async deleteSection(sectionId: string): Promise<void> {
    const cleanId = String(sectionId || "").trim();
    if (!cleanId) return;

    // Do not fall back to a pre-deletion in-memory or persistent snapshot.
    this.invalidateWorkspaceSnapshots();

    // 1. 调用 Todoist 官方删除 Section 接口
    await this.api(`/sections/${encodeURIComponent(cleanId)}`, { method: "DELETE" });

    // 2. 清理工作区各视图的本地持久化缓存，确保下次强制拉取最新云端数据
    const snapshotKeys = [
      this.getWorkspaceCacheKey("inbox"),
      this.getWorkspaceCacheKey("today"),
      this.getWorkspaceCacheKey("projects", this.activeProjectId),
      "v3:projects:default",
    ];
    try {
      await Promise.all(snapshotKeys.map(k => storageCache.remove(k)));
      if (typeof localStorage !== "undefined") {
        for (const k of snapshotKeys) {
          try { localStorage.removeItem(`todoist_fast_snapshot:${k}`); } catch {}
        }
      }
      if (hasExtensionLocalStorage()) {
        await removeExtensionStorage(snapshotKeys.map(k => `todoistSnapshot:${k}`));
      }
    } catch (_) {}
  }

  public async createProject(name: string): Promise<TodoistRawProject> {
    return this.api<TodoistRawProject>("/projects", {
      method: "POST",
      body: JSON.stringify({ name: name.trim() })
    });
  }

  public async renameProject(projectId: string, newName: string): Promise<TodoistRawProject> {
    return this.api<TodoistRawProject>(`/projects/${encodeURIComponent(projectId)}`, {
      method: "POST",
      body: JSON.stringify({ name: newName.trim() })
    });
  }

  public async deleteProject(projectId: string): Promise<void> {
    await this.api(`/projects/${encodeURIComponent(projectId)}`, { method: "DELETE" });
  }

  /**
   * 评论按页返回；首屏之外的旧附件同样可能需要更新签名。
   */
  public async getComments(taskId: string, signal?: AbortSignal): Promise<TaskComment[]> {
    const comments: TaskComment[] = [];
    if (!this.token) await this.initToken();
    const epoch = this.sessionEpoch;
    const query = new URLSearchParams({ task_id: taskId, limit: "100" });
    const cursors = new Set<string>();
    for (let page = 0; page < 5; page++) {
      const res = await this.api(`/comments?${query}`, { signal });
      if (epoch !== this.sessionEpoch) throw new TodoistApiError("configuration");
      comments.push(...todoistResults<TaskComment>(res));
      const cursor = res?.next_cursor;
      if (!cursor || typeof cursor !== "string" || cursors.has(cursor)) break;
      cursors.add(cursor);
      query.set("cursor", cursor);
    }
    return comments;
  }

  // 仅此文件站接收认证。使用浏览器原生 fetch，跨源重定向到 CDN 时由浏览器移除 Authorization。
  public async readTaskImage(raw: string, signal: AbortSignal): Promise<Blob> {
    const url = todoistFileUrl(raw);
    if (url?.origin !== FILE_ORIGIN) throw new Error("非 Todoist 文件地址");
    signal.throwIfAborted();
    if (!this.token) await this.initToken();
    const epoch = this.sessionEpoch;
    const token = await this.loadAccountToken();
    signal.throwIfAborted();
    if (!token || epoch !== this.sessionEpoch || token !== this.token) throw new TodoistApiError("configuration");
    const deadline = deadlineSignal(15000, { parent: signal });
    try {
      const response = await fetch(url.href, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", signal: deadline.signal
      });
      if (!response.ok || !todoistFileUrl(response.url) ||
          Number(response.headers.get("content-length")) > 32 * 1024 * 1024) {
        await response.body?.cancel();
        throw new Error("附件下载失败");
      }
      const blob = await response.blob();
      if (!blob.size || blob.size > 32 * 1024 * 1024 || !/^image\//i.test(blob.type) ||
          this.sessionEpoch !== epoch || token !== this.token) throw new Error("附件不可用");
      return blob;
    } finally {
      deadline.dispose();
    }
  }

  /**
   * 查询历史已完成任务列表 (Sync API v9 /completed/get_all)
   */
  public async getCompletedTasks(params: {
    since?: string; until?: string; project_id?: string; limit?: number;
  } = {}, signal?: AbortSignal): Promise<{
    items: Array<TodoistRawTask & { task_id: string; completed_at: string }>;
  }> {
    signal?.throwIfAborted();
    await this.initToken();
    signal?.throwIfAborted();
    if (!this.token) throw new Error("请先配置 Todoist 账户");
    const until = params.until || new Date().toISOString();
    const since = params.since || new Date(Date.parse(until) - 30 * 86400000).toISOString();
    if (!Number.isFinite(Date.parse(since)) || !Number.isFinite(Date.parse(until)) || Date.parse(since) >= Date.parse(until))
      throw new Error("完成历史日期范围无效");
    const items: Array<TodoistRawTask & { task_id: string; completed_at: string }> = [];
    const cursors = new Set<string>();
    let cursor = "";
    for (let page = 0; page < 100; page++) {
      const query = new URLSearchParams({
        since, until, limit: String(Math.max(1, Math.min(200, params.limit || 200)))
      });
      if (params.project_id) query.set("project_id", params.project_id);
      if (cursor) query.set("cursor", cursor);
      // Official v1 endpoint and snake_case wire format; never retry the retired Sync v9 route.
      const response = await this.api<any>(`https://api.todoist.com/api/v1/tasks/completed/by_completion_date?${query}`, { signal });
      signal?.throwIfAborted();
      if (!Array.isArray(response?.items)) throw new Error("完成历史返回格式无效");
      for (const task of response.items) {
        if (!task || typeof task.id !== "string" || typeof task.content !== "string" ||
            typeof task.completed_at !== "string" || !Number.isFinite(Date.parse(task.completed_at)))
          throw new Error("完成历史任务格式无效");
        items.push({ ...task, task_id: task.id, completed_at: task.completed_at });
      }
      const next = response.next_cursor;
      if (next == null || next === "") return { items };
      if (typeof next !== "string" || cursors.has(next)) throw new Error("完成历史分页无效");
      cursors.add(next); cursor = next;
    }
    throw new Error("完成历史分页超出上限，未应用不完整列表");
  }
  /**
   * 获取 Todoist 云端个人标签库 (REST API v2 /labels)
   */
  public async getLabels(signal?: AbortSignal): Promise<Array<{
    id: string;
    name: string;
    color: string;
    order: number;
    is_favorite: boolean;
  }>> {
    const res = await this.api<any>("/labels", { signal });
    return todoistResults(res);
  }

  /**
   * 在云端创建新标签
   */
  public async createLabel(name: string, color?: string): Promise<{
    id: string;
    name: string;
    color: string;
    order: number;
    is_favorite: boolean;
  }> {
    return this.api("/labels", {
      method: "POST",
      body: JSON.stringify({ name: name.trim(), color })
    });
  }

  /**
   * 在云端删除标签
   */
  public async deleteLabel(labelId: string): Promise<void> {
    await this.api(`/labels/${encodeURIComponent(labelId)}`, { method: "DELETE" });
  }
}
