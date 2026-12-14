import { workspaceRuntime, type CacheLookup, type TaskPolicy, type WorkspaceDataDomain } from './workspace-runtime';

export type TaskPriority = 'high' | 'normal' | 'low';

export interface ScheduledTaskOptions<T> {
  readonly id: string;
  readonly priority?: TaskPriority;
  readonly policy?: TaskPolicy;
  readonly concurrencyGroup?: string;
  readonly maxConcurrent?: number;
  readonly timeoutMs?: number;
  readonly retries?: number;
  readonly retryDelayMs?: number;
  readonly cooldownMs?: number;
  readonly accountScope?: string;
  readonly broadcastDomain?: WorkspaceDataDomain;
  readonly signal?: AbortSignal;
  readonly fallbackOnCooldown?: () => Promise<CacheLookup<T> | T> | CacheLookup<T> | T;
}

class Semaphore {
  private active = 0;
  private queue: Array<() => void> = [];

  constructor(private readonly limit: number) {}

  async acquire(signal?: AbortSignal): Promise<() => void> {
    if (signal?.aborted) {
      throw new DOMException('Task cancelled while waiting for concurrency slot', 'AbortError');
    }
    if (this.active < this.limit) {
      this.active += 1;
      return () => this.release();
    }
    return new Promise<() => void>((resolve, reject) => {
      let settled = false;
      const grant = () => {
        if (settled) return;
        settled = true;
        signal?.removeEventListener('abort', onAbort);
        this.active += 1;
        resolve(() => this.release());
      };
      const onAbort = () => {
        if (settled) return;
        settled = true;
        const idx = this.queue.indexOf(grant);
        if (idx >= 0) this.queue.splice(idx, 1);
        reject(new DOMException('Task cancelled while queued', 'AbortError'));
      };
      signal?.addEventListener('abort', onAbort, { once: true });
      this.queue.push(grant);
    });
  }

  private release(): void {
    this.active = Math.max(0, this.active - 1);
    const next = this.queue.shift();
    if (next) next();
  }
}

class UnifiedTaskScheduler {
  private groups = new Map<string, Semaphore>();

  private getSemaphore(group: string, maxConcurrent: number): Semaphore {
    let sem = this.groups.get(group);
    if (!sem) {
      sem = new Semaphore(Math.max(1, maxConcurrent));
      this.groups.set(group, sem);
    }
    return sem;
  }

  public async schedule<T>(
    options: ScheduledTaskOptions<T>,
    runner: (signal?: AbortSignal) => Promise<T>
  ): Promise<T> {
    const scopedKey = options.accountScope ? `${options.accountScope}:${options.id}` : options.id;
    const retries = Math.max(0, options.retries ?? 0);
    const baseDelay = Math.max(50, options.retryDelayMs ?? 250);

    const runAttempt = async (sharedSignal?: AbortSignal): Promise<T> => {
      const release = options.concurrencyGroup
        ? await this.getSemaphore(options.concurrencyGroup, options.maxConcurrent ?? 2).acquire(sharedSignal)
        : null;

      try {
        let lastError: unknown;
        for (let attempt = 0; attempt <= retries; attempt++) {
          if (sharedSignal?.aborted) {
            throw new DOMException('Scheduled task aborted', 'AbortError');
          }
          const attemptController = new AbortController();
          const onParentAbort = () => attemptController.abort(sharedSignal?.reason);
          sharedSignal?.addEventListener('abort', onParentAbort, { once: true });

          let timer: ReturnType<typeof setTimeout> | null = null;
          if (options.timeoutMs && options.timeoutMs > 0) {
            timer = setTimeout(() => {
              attemptController.abort(new DOMException(`Task ${options.id} timed out`, 'AbortError'));
            }, options.timeoutMs);
          }

          try {
            return await runner(attemptController.signal);
          } catch (err) {
            lastError = err;
            if (sharedSignal?.aborted || attempt >= retries) {
              throw err;
            }
            const waitMs = baseDelay * Math.pow(2, attempt);
            await new Promise<void>((resolve, reject) => {
              const t = setTimeout(resolve, waitMs);
              sharedSignal?.addEventListener('abort', () => {
                clearTimeout(t);
                reject(new DOMException('Scheduled task aborted during backoff', 'AbortError'));
              }, { once: true });
            });
          } finally {
            if (timer) clearTimeout(timer);
            sharedSignal?.removeEventListener('abort', onParentAbort);
          }
        }
        throw lastError;
      } finally {
        release?.();
      }
    };

    const { result } = await workspaceRuntime.runCoordinatedTask(scopedKey, runAttempt, {
      policy: options.policy ?? 'single-flight',
      cooldownMs: options.cooldownMs,
      signal: options.signal,
      broadcastDomain: options.broadcastDomain,
      fallbackOnCooldown: options.fallbackOnCooldown,
    });
    return result;
  }
}

export const taskScheduler = new UnifiedTaskScheduler();
