export type ModuleCapability =
  | 'storage:own-keys'
  | 'storage:shared-read'
  | `network:fixed-origin:${string}`
  | 'network:optional-origin'
  | 'fs:user-picked'
  | 'native:stdio'
  | 'worker:compute'
  | 'sync:registered';

export type CapabilityDecision = 'allow' | 'ask' | 'deny';

export class CapabilityDeniedError extends Error {
  readonly code = 'capability-denied';
  constructor(readonly moduleId: string, readonly capability: string, message: string) {
    super(message);
  }
}

export interface ModulePermissionSpec {
  readonly id: string;
  readonly settingsKeys: readonly string[];
  readonly capabilities: readonly string[];
  readonly sharedReadKeys?: readonly string[];
}

export interface CapabilityPolicyContext {
  readonly isEnabled: (moduleId: string) => boolean;
  readonly promptGrant?: (moduleId: string, capability: ModuleCapability, detail?: string) => Promise<boolean> | boolean;
  readonly overrides?: Partial<Record<ModuleCapability, CapabilityDecision>>;
}

function defaultPolicyFor(capability: ModuleCapability): CapabilityDecision {
  if (capability === 'native:stdio' || capability === 'fs:user-picked' || capability === 'network:optional-origin') {
    return 'ask';
  }
  return 'allow';
}

/** Enforced runtime capability gate replacing advisory-only metadata capabilities. */
export function createModuleCapabilityBroker(spec: ModulePermissionSpec, policy: CapabilityPolicyContext) {
  const declared = new Set<string>(spec.capabilities);
  const ownedKeys = new Set<string>(spec.settingsKeys);
  const sharedReadKeys = new Set<string>(spec.sharedReadKeys || []);

  async function requireCapability(capability: ModuleCapability, detail?: string): Promise<void> {
    if (!policy.isEnabled(spec.id)) {
      throw new CapabilityDeniedError(spec.id, capability, `模块 ${spec.id} 未启用，已拒绝能力请求 ${capability}`);
    }
    if (!declared.has(capability)) {
      throw new CapabilityDeniedError(spec.id, capability, `模块 ${spec.id} 未声明权限 ${capability}`);
    }
    const mode = policy.overrides?.[capability] ?? defaultPolicyFor(capability);
    if (mode === 'deny') {
      throw new CapabilityDeniedError(spec.id, capability, `策略禁止模块 ${spec.id} 使用 ${capability}`);
    }
    if (mode === 'ask') {
      const granted = policy.promptGrant ? await policy.promptGrant(spec.id, capability, detail) : false;
      if (!granted || !policy.isEnabled(spec.id)) {
        throw new CapabilityDeniedError(spec.id, capability, `用户未授权模块 ${spec.id} 使用 ${capability}`);
      }
    }
  }

  return Object.freeze({
    async assertStorageRead(key: string): Promise<void> {
      if (ownedKeys.has(key)) {
        await requireCapability('storage:own-keys', key);
        return;
      }
      await requireCapability('storage:shared-read', key);
      if (!sharedReadKeys.has(key)) {
        throw new CapabilityDeniedError(spec.id, 'storage:shared-read', `禁止模块 ${spec.id} 读取未授权共享键 ${key}`);
      }
    },
    async assertStorageWrite(key: string): Promise<void> {
      await requireCapability('storage:own-keys', key);
      if (!ownedKeys.has(key)) {
        throw new CapabilityDeniedError(spec.id, 'storage:own-keys', `禁止模块 ${spec.id} 写入未归属存储键 ${key}`);
      }
    },
    async assertNetworkRequest(rawUrl: string): Promise<void> {
      const parsed = new URL(rawUrl);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        throw new CapabilityDeniedError(spec.id, 'network:optional-origin', `不支持的网络协议 ${parsed.protocol}`);
      }
      const fixedCap: ModuleCapability = `network:fixed-origin:${parsed.origin}`;
      if (declared.has(fixedCap)) {
        await requireCapability(fixedCap, parsed.origin);
        return;
      }
      await requireCapability('network:optional-origin', parsed.origin);
    },
    assertCapability: requireCapability,
  });
}

export type ModuleCapabilityBroker = ReturnType<typeof createModuleCapabilityBroker>;

/** Runtime storage wrapper enforcing module capability bounds on every read and write. */
export function createScopedModuleStorage(
  broker: ModuleCapabilityBroker,
  backend: {
    read(keys: string | readonly string[]): Promise<Record<string, unknown>>;
    write(values: Record<string, unknown>): Promise<void>;
  }
) {
  return Object.freeze({
    async read(keys: string | readonly string[]): Promise<Record<string, unknown>> {
      const list = typeof keys === 'string' ? [keys] : [...keys];
      if (!list.length) return {};
      for (const key of list) await broker.assertStorageRead(key);
      const data = await backend.read(list);
      return Object.fromEntries(list.filter(key => Object.hasOwn(data, key)).map(key => [key, data[key]]));
    },
    async write(values: Record<string, unknown>): Promise<void> {
      const snapshot = { ...values };
      for (const key of Object.keys(snapshot)) await broker.assertStorageWrite(key);
      await backend.write(snapshot);
    },
  });
}

/** Runtime fetch wrapper enforcing declared origin capabilities before dispatching network calls. */
export function createScopedModuleFetch(
  broker: ModuleCapabilityBroker,
  fetcher: typeof fetch = (...args) => fetch(...args)
) {
  return async (input: string | URL, init?: RequestInit): Promise<Response> => {
    const rawUrl = typeof input === 'string' ? input : input.toString();
    await broker.assertNetworkRequest(rawUrl);
    return fetcher(input, init);
  };
}

export type ModuleLifecycleState = 'unloaded' | 'loading' | 'active' | 'hidden' | 'unloading' | 'error';

export interface ManagedLifecycleHooks {
  readonly canOpen?: () => boolean;
  readonly loadView: (signal: AbortSignal) => Promise<void>;
  readonly onShow?: () => void;
  readonly onHide?: () => void;
  readonly canUnmount?: () => boolean;
  readonly beforeQuit?: (signal: AbortSignal) => Promise<void>;
  readonly dispose?: () => void;
}

/**
 * Race-safe module lifecycle state machine with monotonic transition generation,
 * AbortSignal cancellation, and dirty-draft unmount protection.
 */
export function createModuleLifecycleController(moduleId: string, hooks: ManagedLifecycleHooks, options: { quitTimeoutMs?: number } = {}) {
  const quitTimeoutMs = options.quitTimeoutMs ?? 5000;
  let state: ModuleLifecycleState = 'unloaded';
  let generation = 0;
  let activeAbort: AbortController | null = null;
  let lastError = '';

  function beginTransition(): { gen: number; signal: AbortSignal } {
    activeAbort?.abort(new DOMException('模块状态已切换', 'AbortError'));
    const ctrl = new AbortController();
    activeAbort = ctrl;
    return { gen: ++generation, signal: ctrl.signal };
  }

  return {
    get state(): ModuleLifecycleState { return state; },
    get transitionVersion(): number { return generation; },
    get error(): string { return lastError; },

    async open(): Promise<boolean> {
      if (hooks.canOpen && !hooks.canOpen()) return false;
      if (state === 'active') { hooks.onShow?.(); return true; }
      if (state === 'hidden') {
        ++generation;
        state = 'active';
        hooks.onShow?.();
        return true;
      }

      const { gen, signal } = beginTransition();
      state = 'loading';
      lastError = '';
      try {
        await hooks.loadView(signal);
        if (gen !== generation || signal.aborted) return false;
        if (hooks.canOpen && !hooks.canOpen()) {
          hooks.dispose?.(); state = 'unloaded'; return false;
        }
        state = 'active';
        hooks.onShow?.();
        return true;
      } catch (err) {
        if (gen !== generation || (err as { name?: string })?.name === 'AbortError') return false;
        state = 'error';
        lastError = err instanceof Error ? err.message : `模块 ${moduleId} 加载失败`;
        return false;
      }
    },

    hide(): void {
      if (state === 'loading') {
        beginTransition();
        hooks.dispose?.();
        state = 'unloaded';
        return;
      }
      if (state === 'active') {
        ++generation;
        state = 'hidden';
        hooks.onHide?.();
      }
    },

    async quit(): Promise<{ unmounted: boolean; reason?: string }> {
      if (state === 'unloaded') return { unmounted: true };
      if (hooks.canUnmount && !hooks.canUnmount()) {
        return { unmounted: false, reason: '存在未保存草稿或正在保存，已阻止卸载' };
      }
      if (state === 'unloading') return { unmounted: false, reason: '模块正在退出' };
      const previousState = state;
      const { gen, signal } = beginTransition();
      state = 'unloading';
      const transition = activeAbort!;
      const timer = setTimeout(() => transition.abort(new Error('退出清理超时，已保留现场')), quitTimeoutMs);
      try {
        if (hooks.beforeQuit) {
          const cancelled = new Promise<never>((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
          await Promise.race([cancelled, hooks.beforeQuit(signal)]);
        }
        if (gen !== generation || signal.aborted || (hooks.canUnmount && !hooks.canUnmount())) {
          if (gen === generation) state = previousState === 'loading' ? 'error' : previousState;
          return { unmounted: false, reason: '卸载已中止，现场已保留' };
        }
        hooks.dispose?.();
        state = 'unloaded';
        lastError = '';
        return { unmounted: true };
      } catch (err) {
        if (gen === generation) state = previousState === 'loading' ? 'error' : previousState;
        return { unmounted: false, reason: err instanceof Error ? err.message : '退出清理失败，草稿未丢失' };
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
