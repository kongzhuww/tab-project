declare const chrome: any;

export type WorkspaceDataDomain =
  | "todoist"
  | "github"
  | "bilibili"
  | "bookmarks"
  | "resource-index"
  | "storage-cache";

export type TaskPolicy =
  | "single-flight"
  | "exclusive"
  | "latest-wins"
  | "queue"
  | "background"
  | "local-only";

export type WorkspaceRuntimeEvent =
  | {
      type: "sync:completed";
      sourceTabId: string;
      at: number;
      status: string;
      message?: string;
    }
  | {
      type: "data:updated";
      sourceTabId: string;
      at: number;
      domain: WorkspaceDataDomain;
      key?: string;
      revision?: number;
      changedModules?: readonly string[];
    }
  | {
      type: "task:completed";
      sourceTabId: string;
      at: number;
      taskKey: string;
      ok: boolean;
      revision?: number;
      error?: string;
    }
  | {
      type: "audio:leader-claimed";
      sourceTabId: string;
      at: number;
      channel: string;
      sessionId: string;
      revision: number;
    };

export interface SyncStatusSummary {
  readonly status: string;
  readonly at: number;
  readonly reason?: string;
  readonly message?: string;
}

export interface WorkspaceRuntimeStats {
  readonly tabId: string;
  readonly executedTasks: number;
  readonly deduplicatedTasks: number;
  readonly savedRequests: number;
  readonly cancelledTasks: number;
  readonly activeTasks: number;
  readonly waitingTasks: number;
  readonly avgWaitMs: number;
  readonly completionCacheSize: number;
  readonly eventsSent: number;
  readonly eventsReceived: number;
  readonly audioLeaderTabId: string | null;
  readonly audioSessionId: string;
  readonly audioRevision: number;
  readonly isAudioLeader: boolean;
  readonly lastSyncSummary: SyncStatusSummary | null;
}

export type CacheLookup<T> =
  | { hit: true; value: T }
  | { hit: false }
  | { hit: false; error: Error };

export interface CoordinatedTaskOptions<T> {
  readonly policy?: TaskPolicy;
  readonly cooldownMs?: number;
  readonly signal?: AbortSignal;
  readonly broadcastDomain?: WorkspaceDataDomain;
  readonly shareResultAcrossTabs?: boolean;
  readonly fallbackOnCooldown?: () => Promise<CacheLookup<T> | T> | CacheLookup<T> | T;
}

export interface CoordinatedTaskResult<T> {
  readonly executed: boolean;
  readonly shared: boolean;
  readonly result: T;
}

interface CompletionRecord {
  completedAt: number;
  expiresAt: number;
  revision: number;
  ok: boolean;
  sharedValue?: unknown;
}

interface InFlightEntry<T> {
  policy: TaskPolicy;
  controller: AbortController;
  waiters: Set<symbol>;
  latestSeq: number;
  promise: Promise<T>;
}

const CHANNEL_NAME = "tab-project:workspace-runtime";
const SYNC_SUMMARY_SESSION_KEY = "tab_project_last_sync_summary_v1";
const SHARED_TASK_SESSION_PREFIX = "tab_project_shared_task_v1:";
const MAX_COMPLETION_CACHE = 200;
const DEFAULT_COMPLETION_TTL_MS = 5 * 60_000;
const MAX_SESSION_SHARED_ENTRIES = 40;
const MAX_SESSION_SHARED_TOTAL_BYTES = 1024 * 1024;
const MAX_SESSION_SINGLE_VALUE_BYTES = 128 * 1024;

function createTabId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `tab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

/** Non-reversible short scope digest so raw tokens/secrets never enter task keys or broadcasts. */
export function accountScopeDigest(secretOrUserId: string | null | undefined): string {
  const raw = typeof secretOrUserId === "string" ? secretOrUserId.trim() : "";
  if (!raw) return "acct:anon";
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b);
  }
  return `acct:${(h1 >>> 0).toString(16).padStart(8, "0")}${(h2 >>> 0).toString(16).padStart(4, "0")}`;
}

function sessionStorageKeyForTask(taskKey: string): string {
  return `${SHARED_TASK_SESSION_PREFIX}${accountScopeDigest(taskKey)}`;
}

function isAbortError(err: unknown): boolean {
  return Boolean(err && typeof err === "object" && (err as { name?: string }).name === "AbortError");
}

function makeAbortError(message = "Aborted"): Error {
  if (typeof DOMException !== "undefined") {
    return new DOMException(message, "AbortError");
  }
  const err = new Error(message);
  err.name = "AbortError";
  return err;
}

class WorkspaceRuntimeCoordinator {
  public readonly tabId: string = createTabId();
  public readonly audioSessionId: string = createTabId();
  private channel: BroadcastChannel | null = null;
  private subscribers = new Set<(event: WorkspaceRuntimeEvent) => void>();
  private inFlight = new Map<string, InFlightEntry<any>>();
  private taskQueues = new Map<string, Promise<unknown>>();
  private latestSeqMap = new Map<string, number>();
  private recentCompletions = new Map<string, CompletionRecord>();
  private revisionCounter = 0;
  private audioLeaderTabId: string | null = null;
  private audioRevision = 0;
  private lastSyncSummary: SyncStatusSummary | null = null;
  private executedTasks = 0;
  private deduplicatedTasks = 0;
  private cancelledTasks = 0;
  private activeTasks = 0;
  private waitingTasks = 0;
  private totalWaitMs = 0;
  private waitSamples = 0;
  private eventsSent = 0;
  private eventsReceived = 0;

  private ensureChannel(): BroadcastChannel | null {
    if (this.channel) return this.channel;
    if (typeof BroadcastChannel === "undefined") return null;
    try {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
      (this.channel as unknown as { unref?: () => void })?.unref?.();
      this.channel.onmessage = (ev: MessageEvent) => {
        const data = ev?.data as WorkspaceRuntimeEvent | undefined;
        if (!data || typeof data !== "object" || typeof data.type !== "string") return;
        if (data.sourceTabId === this.tabId) return;
        this.eventsReceived += 1;
        this.handleIncomingEvent(data);
      };
      return this.channel;
    } catch {
      return null;
    }
  }

  private pruneCompletions(now = Date.now()): void {
    for (const [k, rec] of this.recentCompletions.entries()) {
      if (rec.expiresAt <= now) {
        this.recentCompletions.delete(k);
      }
    }
    while (this.recentCompletions.size > MAX_COMPLETION_CACHE) {
      const oldestKey = this.recentCompletions.keys().next().value;
      if (oldestKey === undefined) break;
      this.recentCompletions.delete(oldestKey);
    }
  }

  private setCompletion(taskKey: string, record: CompletionRecord): void {
    this.recentCompletions.delete(taskKey);
    this.recentCompletions.set(taskKey, record);
    this.pruneCompletions(record.completedAt);
  }

  private getFreshCompletion(taskKey: string, cooldownMs: number): CompletionRecord | null {
    const now = Date.now();
    const rec = this.recentCompletions.get(taskKey);
    if (!rec) return null;
    if (rec.expiresAt <= now) {
      this.recentCompletions.delete(taskKey);
      return null;
    }
    if (cooldownMs > 0 && now - rec.completedAt < cooldownMs && rec.ok) {
      // Touch LRU order.
      this.recentCompletions.delete(taskKey);
      this.recentCompletions.set(taskKey, rec);
      return rec;
    }
    return null;
  }

  private async readSessionSharedCompletion(taskKey: string, cooldownMs: number): Promise<CompletionRecord | null> {
    if (cooldownMs <= 0) return null;
    if (typeof chrome === "undefined" || !chrome.storage?.session?.get) return null;
    try {
      const key = sessionStorageKeyForTask(taskKey);
      const raw = (await chrome.storage.session.get(key))?.[key];
      if (!raw || raw.taskKey !== taskKey || !raw.ok) return null;
      const now = Date.now();
      if (now - Number(raw.completedAt || 0) < cooldownMs) {
        return {
          completedAt: Number(raw.completedAt),
          expiresAt: Number(raw.completedAt) + DEFAULT_COMPLETION_TTL_MS,
          revision: Number(raw.revision || 0),
          ok: true,
          sharedValue: raw.sharedValue,
        };
      }
    } catch {}
    return null;
  }

  private normalizeCacheLookup<T>(raw: CacheLookup<T> | T): CacheLookup<T> {
    if (
      raw &&
      typeof raw === "object" &&
      "hit" in raw &&
      typeof (raw as { hit?: unknown }).hit === "boolean"
    ) {
      return raw as CacheLookup<T>;
    }
    if (raw === undefined) {
      return { hit: false };
    }
    return { hit: true, value: raw as T };
  }

  private async pruneSessionSharedCompletions(now: number, reserveBytes = 0): Promise<void> {
    if (typeof chrome === "undefined" || !chrome.storage?.session?.get || !chrome.storage?.session?.remove) {
      return;
    }
    try {
      const all = await chrome.storage.session.get(null);
      if (!all || typeof all !== "object") return;
      const toRemove: string[] = [];
      const active: Array<{ key: string; completedAt: number; bytes: number }> = [];
      let totalBytes = 0;

      for (const [key, raw] of Object.entries(all)) {
        if (!key.startsWith(SHARED_TASK_SESSION_PREFIX)) continue;
        const completedAt = Number((raw as { completedAt?: number } | null)?.completedAt || 0);
        if (!raw || typeof raw !== "object" || completedAt <= 0 || now - completedAt >= DEFAULT_COMPLETION_TTL_MS) {
          toRemove.push(key);
          continue;
        }
        let bytes = 256;
        try {
          bytes = JSON.stringify(raw).length;
        } catch {
          toRemove.push(key);
          continue;
        }
        totalBytes += bytes;
        active.push({ key, completedAt, bytes });
      }

      if (
        active.length >= MAX_SESSION_SHARED_ENTRIES ||
        totalBytes + reserveBytes > MAX_SESSION_SHARED_TOTAL_BYTES
      ) {
        active.sort((a, b) => a.completedAt - b.completedAt);
        while (
          active.length > 0 &&
          (active.length >= MAX_SESSION_SHARED_ENTRIES ||
            totalBytes + reserveBytes > MAX_SESSION_SHARED_TOTAL_BYTES)
        ) {
          const evicted = active.shift()!;
          toRemove.push(evicted.key);
          totalBytes = Math.max(0, totalBytes - evicted.bytes);
        }
      }

      if (toRemove.length > 0) {
        await chrome.storage.session.remove(toRemove);
      }
    } catch {}
  }

  private async writeSessionSharedCompletion(
    taskKey: string,
    record: CompletionRecord,
    shareValue: boolean
  ): Promise<void> {
    if (typeof chrome === "undefined" || !chrome.storage?.session?.set) return;
    try {
      const key = sessionStorageKeyForTask(taskKey);
      const payload: Record<string, unknown> = {
        taskKey,
        completedAt: record.completedAt,
        revision: record.revision,
        ok: record.ok,
      };
      if (shareValue && record.sharedValue !== undefined) {
        const serialized = JSON.stringify(record.sharedValue);
        if (serialized && serialized.length <= MAX_SESSION_SINGLE_VALUE_BYTES) {
          payload.sharedValue = JSON.parse(serialized);
        }
      }
      const payloadBytes = JSON.stringify(payload).length;
      await this.pruneSessionSharedCompletions(record.completedAt, payloadBytes);
      await chrome.storage.session.set({ [key]: payload });
    } catch {}
  }

  private handleIncomingEvent(event: WorkspaceRuntimeEvent): void {
    if (event.type === "task:completed" && event.ok && event.taskKey) {
      this.setCompletion(event.taskKey, {
        completedAt: event.at,
        expiresAt: event.at + DEFAULT_COMPLETION_TTL_MS,
        revision: event.revision ?? 0,
        ok: true,
      });
    } else if (event.type === "audio:leader-claimed") {
      if ((event.revision ?? 0) >= this.audioRevision) {
        this.audioLeaderTabId = event.sourceTabId;
        this.audioRevision = event.revision ?? this.audioRevision;
      }
    } else if (event.type === "sync:completed") {
      this.lastSyncSummary = {
        status: event.status,
        at: event.at,
        message: event.message,
      };
    }
    for (const cb of [...this.subscribers]) {
      try {
        cb(event);
      } catch (err) {
        console.warn("[WorkspaceRuntime] Subscriber error:", err);
      }
    }
  }

  public publishEvent(
    event:
      | { type: "sync:completed"; status: string; message?: string }
      | {
          type: "data:updated";
          domain: WorkspaceDataDomain;
          key?: string;
          revision?: number;
          changedModules?: readonly string[];
        }
      | { type: "task:completed"; taskKey: string; ok: boolean; revision?: number; error?: string }
      | { type: "audio:leader-claimed"; channel: string; sessionId: string; revision: number }
  ): void {
    const fullEvent: WorkspaceRuntimeEvent = {
      ...event,
      sourceTabId: this.tabId,
      at: Date.now(),
    } as WorkspaceRuntimeEvent;

    if (fullEvent.type === "task:completed" && fullEvent.ok) {
      this.setCompletion(fullEvent.taskKey, {
        completedAt: fullEvent.at,
        expiresAt: fullEvent.at + DEFAULT_COMPLETION_TTL_MS,
        revision: fullEvent.revision ?? 0,
        ok: true,
      });
    } else if (fullEvent.type === "audio:leader-claimed") {
      this.audioLeaderTabId = this.tabId;
      this.audioRevision = Math.max(this.audioRevision, fullEvent.revision);
    } else if (fullEvent.type === "sync:completed") {
      this.lastSyncSummary = {
        status: fullEvent.status,
        at: fullEvent.at,
        message: fullEvent.message,
      };
    }

    const ch = this.ensureChannel();
    if (ch) {
      try {
        ch.postMessage(fullEvent);
        this.eventsSent += 1;
      } catch {}
    }

    for (const cb of [...this.subscribers]) {
      try {
        cb(fullEvent);
      } catch (err) {
        console.warn("[WorkspaceRuntime] Local subscriber error:", err);
      }
    }
  }

  public subscribe(handler: (event: WorkspaceRuntimeEvent) => void): () => void {
    this.ensureChannel();
    this.subscribers.add(handler);
    return () => {
      this.subscribers.delete(handler);
    };
  }

  private awaitWithCallerSignal<T>(
    entry: InFlightEntry<T>,
    callerSignal?: AbortSignal
  ): Promise<T> {
    if (callerSignal?.aborted) {
      this.cancelledTasks += 1;
      return Promise.reject(makeAbortError("Coordinated task cancelled by caller"));
    }
    const token = Symbol("waiter");
    entry.waiters.add(token);

    return new Promise<T>((resolve, reject) => {
      let settled = false;
      const cleanup = () => {
        entry.waiters.delete(token);
        callerSignal?.removeEventListener("abort", onAbort);
      };
      const onAbort = () => {
        if (settled) return;
        settled = true;
        cleanup();
        this.cancelledTasks += 1;
        // Abort the shared execution ONLY when every caller has cancelled.
        if (entry.waiters.size === 0) {
          entry.controller.abort();
        }
        reject(makeAbortError("Coordinated task cancelled by caller"));
      };
      callerSignal?.addEventListener("abort", onAbort, { once: true });

      void entry.promise.then(
        (value) => {
          if (settled) return;
          settled = true;
          cleanup();
          resolve(value);
        },
        (err) => {
          if (settled) return;
          settled = true;
          cleanup();
          reject(err);
        }
      );
    });
  }

  private async resolveReusableResult<T>(
    taskKey: string,
    cooldownMs: number,
    options: CoordinatedTaskOptions<T>
  ): Promise<{ hit: true; result: T } | { hit: false }> {
    if (cooldownMs <= 0) return { hit: false };
    const mem = this.getFreshCompletion(taskKey, cooldownMs);
    if (mem && options.shareResultAcrossTabs && mem.sharedValue !== undefined) {
      return { hit: true, result: mem.sharedValue as T };
    }

    const sessionHit = await this.readSessionSharedCompletion(taskKey, cooldownMs);
    if (sessionHit) {
      this.setCompletion(taskKey, sessionHit);
      if (options.shareResultAcrossTabs && sessionHit.sharedValue !== undefined) {
        return { hit: true, result: sessionHit.sharedValue as T };
      }
    }

    if ((mem || sessionHit) && options.fallbackOnCooldown) {
      try {
        const lookup = this.normalizeCacheLookup(await options.fallbackOnCooldown());
        if (lookup.hit) {
          return { hit: true, result: lookup.value };
        }
        if ("error" in lookup && lookup.error) {
          console.warn(`[WorkspaceRuntime] Cooldown fallback miss for ${taskKey}:`, lookup.error);
        }
      } catch (err) {
        // Cache lookup failure must fall back to executing the real task, never fail callers.
        console.warn(`[WorkspaceRuntime] Cooldown fallback failed for ${taskKey}, falling back to live execution:`, err);
      }
    }
    return { hit: false };
  }

  private resolveSynchronousCache<T>(
    taskKey: string,
    cooldownMs: number,
    options: CoordinatedTaskOptions<T>
  ): { hit: true; result: T } | { hit: false } {
    if (cooldownMs <= 0) return { hit: false };
    const mem = this.getFreshCompletion(taskKey, cooldownMs);
    if (mem && options.shareResultAcrossTabs && mem.sharedValue !== undefined) {
      return { hit: true, result: mem.sharedValue as T };
    }
    return { hit: false };
  }

  public async runCoordinatedTask<T>(
    taskKey: string,
    task: (signal?: AbortSignal) => Promise<T>,
    options: CoordinatedTaskOptions<NoInfer<T>> = {}
  ): Promise<CoordinatedTaskResult<T>> {
    this.ensureChannel();
    const policy: TaskPolicy = options.policy ?? "single-flight";
    const cooldownMs = Math.max(0, options.cooldownMs ?? 0);

    if (options.signal?.aborted) {
      this.cancelledTasks += 1;
      throw makeAbortError("Coordinated task cancelled before start");
    }

    if (policy === "local-only") {
      this.executedTasks += 1;
      this.activeTasks += 1;
      try {
        const result = await task(options.signal);
        return { executed: true, shared: false, result };
      } finally {
        this.activeTasks = Math.max(0, this.activeTasks - 1);
      }
    }

    if (policy === "single-flight") {
      const existing = this.inFlight.get(taskKey) as InFlightEntry<T> | undefined;
      if (existing) {
        this.deduplicatedTasks += 1;
        this.waitingTasks += 1;
        const waitStart = Date.now();
        try {
          const result = await this.awaitWithCallerSignal(existing, options.signal);
          return { executed: false, shared: true, result };
        } finally {
          this.waitingTasks = Math.max(0, this.waitingTasks - 1);
          this.totalWaitMs += Date.now() - waitStart;
          this.waitSamples += 1;
        }
      }
      const syncHit = this.resolveSynchronousCache(taskKey, cooldownMs, options);
      if (syncHit.hit) {
        this.deduplicatedTasks += 1;
        return { executed: false, shared: true, result: syncHit.result };
      }
    }

    if (policy === "latest-wins") {
      const prev = this.inFlight.get(taskKey);
      if (prev) {
        prev.controller.abort();
      }
    }

    const seq = (this.latestSeqMap.get(taskKey) ?? 0) + 1;
    this.latestSeqMap.set(taskKey, seq);

    let didExecute = false;
    const controller = new AbortController();
    const executeLocked = async (): Promise<{ executed: boolean; shared: boolean; result: T }> => {
      if (controller.signal.aborted) {
        throw makeAbortError("Coordinated task cancelled");
      }
      if (policy === "latest-wins" && this.latestSeqMap.get(taskKey) !== seq) {
        this.cancelledTasks += 1;
        throw makeAbortError("Superseded by newer task");
      }

      if (policy === "single-flight" || policy === "background") {
        const lockHit = await this.resolveReusableResult(taskKey, cooldownMs, options);
        if (lockHit.hit) {
          this.deduplicatedTasks += 1;
          return { executed: false, shared: true, result: lockHit.result };
        }
      }

      this.executedTasks += 1;
      didExecute = true;
      this.activeTasks += 1;
      try {
        const result = await task(controller.signal);
        const rev = ++this.revisionCounter;
        const completedAt = Date.now();
        const record: CompletionRecord = {
          completedAt,
          expiresAt: completedAt + DEFAULT_COMPLETION_TTL_MS,
          revision: rev,
          ok: true,
          ...(options.shareResultAcrossTabs ? { sharedValue: result } : {}),
        };
        this.setCompletion(taskKey, record);
        if (options.shareResultAcrossTabs || cooldownMs > 0) {
          await this.writeSessionSharedCompletion(taskKey, record, Boolean(options.shareResultAcrossTabs));
        }
        this.publishEvent({ type: "task:completed", taskKey, ok: true, revision: rev });
        if (options.broadcastDomain) {
          this.publishEvent({
            type: "data:updated",
            domain: options.broadcastDomain,
            key: taskKey,
            revision: rev,
          });
        }
        return { executed: true, shared: false, result };
      } catch (err) {
        if (!isAbortError(err)) {
          this.publishEvent({
            type: "task:completed",
            taskKey,
            ok: false,
            error: "TASK_FAILED",
          });
        }
        throw err;
      } finally {
        this.activeTasks = Math.max(0, this.activeTasks - 1);
      }
    };

    const runWithPolicy = async (): Promise<T> => {
      const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
      const runCore = async () => {
        if ((policy === "single-flight" || policy === "exclusive" || policy === "background") && locks?.request) {
          const waitStart = Date.now();
          this.waitingTasks += 1;
          try {
            const outcome = await locks.request(`tab-project:coord:${taskKey}`, executeLocked);
            return outcome.result;
          } finally {
            this.waitingTasks = Math.max(0, this.waitingTasks - 1);
            this.totalWaitMs += Date.now() - waitStart;
            this.waitSamples += 1;
          }
        }
        const outcome = await executeLocked();
        return outcome.result;
      };

      if (policy === "queue") {
        const prevQueue = this.taskQueues.get(taskKey) ?? Promise.resolve();
        const queued = prevQueue.catch(() => {}).then(runCore);
        this.taskQueues.set(taskKey, queued);
        try {
          return await queued;
        } finally {
          if (this.taskQueues.get(taskKey) === queued) {
            this.taskQueues.delete(taskKey);
          }
        }
      }

      return runCore();
    };

    const rawPromise = runWithPolicy();
    const entry: InFlightEntry<T> = {
      policy,
      controller,
      waiters: new Set<symbol>(),
      latestSeq: seq,
      promise: rawPromise,
    };

    if (policy === "single-flight" || policy === "latest-wins") {
      // Register synchronously before any await so concurrent callers coalesce immediately.
      this.inFlight.set(taskKey, entry);
      const cleanup = () => {
        if (this.inFlight.get(taskKey) === entry) {
          this.inFlight.delete(taskKey);
        }
      };
      void rawPromise.then(cleanup, cleanup);
    }

    const result = await this.awaitWithCallerSignal(entry, options.signal);
    return { executed: didExecute, shared: !didExecute, result };
  }

  public clearScope(prefix: string): void {
    if (!prefix) return;
    for (const key of [...this.recentCompletions.keys()]) {
      if (key.startsWith(prefix)) this.recentCompletions.delete(key);
    }
    for (const [key, entry] of [...this.inFlight.entries()]) {
      if (key.startsWith(prefix)) {
        entry.controller.abort();
        this.inFlight.delete(key);
      }
    }
    if (typeof chrome !== "undefined" && chrome.storage?.session?.get && chrome.storage?.session?.remove) {
      void chrome.storage.session
        .get(null)
        .then((all: Record<string, unknown>) => {
          if (!all || typeof all !== "object") return;
          const keys = Object.entries(all)
            .filter(([storageKey, raw]) => {
              if (!storageKey.startsWith(SHARED_TASK_SESSION_PREFIX)) return false;
              const tk = (raw as { taskKey?: string } | null)?.taskKey;
              return typeof tk === "string" && tk.startsWith(prefix);
            })
            .map(([storageKey]) => storageKey);
          if (keys.length > 0) {
            return chrome.storage.session.remove(keys);
          }
        })
        .catch(() => {});
    }
  }

  public claimAudioLeader(channel: string): void {
    this.audioRevision += 1;
    this.publishEvent({
      type: "audio:leader-claimed",
      channel,
      sessionId: this.audioSessionId,
      revision: this.audioRevision,
    });
  }

  public isAudioLeader(): boolean {
    return this.audioLeaderTabId === null || this.audioLeaderTabId === this.tabId;
  }

  public async recordSyncSummary(summary: SyncStatusSummary): Promise<void> {
    const clean: SyncStatusSummary = {
      status: String(summary.status || "unknown"),
      at: Number(summary.at || Date.now()),
      ...(summary.reason ? { reason: String(summary.reason) } : {}),
      ...(summary.message ? { message: String(summary.message).slice(0, 240) } : {}),
    };
    this.lastSyncSummary = clean;
    this.publishEvent({
      type: "sync:completed",
      status: clean.status,
      message: clean.message,
    });
    if (typeof chrome !== "undefined" && chrome.storage?.session?.set) {
      try {
        await chrome.storage.session.set({ [SYNC_SUMMARY_SESSION_KEY]: clean });
      } catch {}
    }
  }

  public async getLastSyncSummary(): Promise<SyncStatusSummary | null> {
    if (typeof chrome !== "undefined" && chrome.storage?.session?.get) {
      try {
        const res = await chrome.storage.session.get(SYNC_SUMMARY_SESSION_KEY);
        const stored = res?.[SYNC_SUMMARY_SESSION_KEY];
        if (stored && typeof stored === "object" && typeof stored.status === "string") {
          this.lastSyncSummary = stored as SyncStatusSummary;
        }
      } catch {}
    }
    return this.lastSyncSummary;
  }

  public getStats(): WorkspaceRuntimeStats {
    return {
      tabId: this.tabId,
      executedTasks: this.executedTasks,
      deduplicatedTasks: this.deduplicatedTasks,
      savedRequests: this.deduplicatedTasks,
      cancelledTasks: this.cancelledTasks,
      activeTasks: this.activeTasks,
      waitingTasks: this.waitingTasks,
      avgWaitMs: this.waitSamples > 0 ? Math.round(this.totalWaitMs / this.waitSamples) : 0,
      completionCacheSize: this.recentCompletions.size,
      eventsSent: this.eventsSent,
      eventsReceived: this.eventsReceived,
      audioLeaderTabId: this.audioLeaderTabId,
      audioSessionId: this.audioSessionId,
      audioRevision: this.audioRevision,
      isAudioLeader: this.isAudioLeader(),
      lastSyncSummary: this.lastSyncSummary,
    };
  }

  public closeForTests(): void {
    try {
      this.channel?.close();
    } catch {}
    for (const entry of this.inFlight.values()) {
      entry.controller.abort();
    }
    this.channel = null;
    this.subscribers.clear();
    this.inFlight.clear();
    this.taskQueues.clear();
    this.latestSeqMap.clear();
    this.recentCompletions.clear();
    this.revisionCounter = 0;
    this.audioLeaderTabId = null;
    this.audioRevision = 0;
    this.lastSyncSummary = null;
    this.executedTasks = 0;
    this.deduplicatedTasks = 0;
    this.cancelledTasks = 0;
    this.activeTasks = 0;
    this.waitingTasks = 0;
    this.totalWaitMs = 0;
    this.waitSamples = 0;
    this.eventsSent = 0;
    this.eventsReceived = 0;
  }
}

export const workspaceRuntime = new WorkspaceRuntimeCoordinator();
