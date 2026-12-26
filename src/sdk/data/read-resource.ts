import { shallowRef } from "vue";
import { ReadSessionSlot } from "../../core/read-session";

type ReadPhase = "idle" | "loading" | "refreshing" | "ready" | "empty" | "partial" | "error" | "unauthorized";

interface Snapshot<T> {
  readonly phase: ReadPhase;
  readonly data?: T;
  readonly error: string;
  readonly updatedAt: number;
}

interface ReadOptions<K, T> {
  load(key: K, signal: AbortSignal): Promise<T>;
  classify(data: T): "ready" | "empty" | "partial";
  failure(error: unknown, retained: boolean): { message: string; unauthorized?: boolean };
  timeoutMs: number;
  staleTime?: number;
  initial?: { scope: symbol; key: K; data: T };
}

/** 一个实例只保留当前作用域、当前查询的一份内存快照。切换账号或撤权时同步 reset。 */
export function createReadResource<K extends string | number, T>(options: ReadOptions<K, T>) {
  const { load, classify, failure: describeFailure, timeoutMs, staleTime = 0 } = options;
  const slot = new ReadSessionSlot();
  const idle: Snapshot<T> = { phase: "idle", error: "", updatedAt: 0 };
  const snapshot = shallowRef<Snapshot<T>>(idle);
  let identity: { scope: symbol; key: K } | undefined;
  let pending: Promise<void> | undefined;
  if (options.initial) {
    const { scope, key, data } = options.initial;
    identity = { scope, key };
    snapshot.value = { ...idle, phase: classify(data), data };
  }

  function reset() {
    identity = undefined;
    pending = undefined;
    slot.cancel();
    if (!identity) snapshot.value = idle;
  }

  function read(scope: symbol, key: K, force = false): Promise<void> {
    const same = identity?.scope === scope && identity.key === key;
    if (same && pending) return pending;
    const previous = same ? snapshot.value : idle;
    const retained = previous.data !== undefined;
    const age = Date.now() - previous.updatedAt;
    if (!force && retained && previous.updatedAt > 0 && previous.phase !== "error" &&
        age >= 0 && age < staleTime) return Promise.resolve();

    const owner = { scope, key };
    identity = owner;
    pending = undefined;
    // abort 监听器可能同步发起下一次加载；旧作用域的数据必须先失效。
    if (!same && snapshot.value !== idle) snapshot.value = idle;
    if (identity !== owner) return Promise.resolve();
    function fail(error: unknown) {
      const failure = describeFailure(error, retained);
      snapshot.value = failure.unauthorized
        ? { ...idle, phase: "unauthorized", error: failure.message }
        : { ...previous, phase: "error", error: failure.message };
    }
    const session = slot.begin({
      isCurrent: () => identity === owner,
      timeoutMs,
      onStop(reason) {
        if (identity !== owner || reason !== "timeout") return;
        pending = undefined;
        fail(new DOMException("Read timed out", "TimeoutError"));
      }
    });
    if (!session.current()) return Promise.resolve();

    // 先登记 Promise 再通知同步 watcher；取消后即使底层不支持 abort 也不能回写。
    const task = Promise.resolve().then(async () => {
      try {
        const data = await session.wait(() => load(key, session.signal));
        if (!session.current()) return;
        const phase = classify(data);
        pending = undefined;
        snapshot.value = { phase, data, error: "", updatedAt: Date.now() };
      } catch (error) {
        if (!session.current()) return;
        pending = undefined;
        fail(error);
      } finally {
        session.finish();
      }
    });
    pending = task;
    snapshot.value = { ...previous, phase: retained ? "refreshing" : "loading", error: "" };
    return task;
  }

  return {
    get state() { return snapshot.value; },
    get loading() { return snapshot.value.phase === "loading" || snapshot.value.phase === "refreshing"; },
    read, reset
  };
}
