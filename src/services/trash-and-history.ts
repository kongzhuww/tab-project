import { hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from '../core/storage-repo';
import { canonicalJson } from './sync-schema';
import { FILE_LIFECYCLE_WRITE_LOCK } from './file-references';

export const UNIFIED_TRASH_KEY = 'unifiedTrashV1';
// Local-only recoverable revision cache: explicitly excluded from WebDAV sync to prevent snapshot bloat.
export const DOCUMENT_HISTORY_KEY = 'documentVersionHistoryV1';
export const LOCAL_HISTORY_WRITE_LOCK = 'tab-project:local-version-history';

export const DEFAULT_TRASH_TTL_MS = 30 * 24 * 60 * 60 * 1000;
export const DEFAULT_TRASH_MAX_BYTES = 16 * 1024 * 1024;
export const DEFAULT_HISTORY_MAX_BYTES = 8 * 1024 * 1024;

export class TrashConflictError extends Error {
  readonly code = 'trash-conflict';
}

export class VersionHistoryQuotaError extends Error {
  readonly code = 'version-history-quota';
}

export interface ResourceIdentity {
  readonly module: string;
  readonly id: string;
}

export interface TrashRecord<T = unknown> {
  readonly trashId: string;
  readonly origin: ResourceIdentity;
  readonly title: string;
  readonly snapshot: T;
  readonly byteLength: number;
  readonly deletedAt: number;
  readonly expiresAt: number;
}

export type RestoreResolution = 'restore-as-copy' | 'replace-existing';

export interface PreparedTrashRestore<T = unknown> {
  readonly record: TrashRecord<T>;
  readonly origin: ResourceIdentity;
  readonly snapshot: T;
  readonly replacedExisting: boolean;
}

export interface VersionRevision<T = unknown> {
  readonly revisionId: string;
  readonly origin: ResourceIdentity;
  readonly contentHash: string;
  readonly snapshot: T;
  readonly byteLength: number;
  readonly createdAt: number;
  readonly reason: 'autosave' | 'manual' | 'pre-restore' | 'milestone';
  readonly pinned: boolean;
}

export interface RecordVersionResult<T = unknown> {
  readonly revision: VersionRevision<T> | null;
  readonly evictedCount: number;
  readonly quotaWarning: string;
}

function byteSize(value: unknown): number {
  return new TextEncoder().encode(JSON.stringify(value)).length;
}

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, b => b.toString(16).padStart(2, '0')).join('');
}

function refKey(origin: ResourceIdentity): string {
  return JSON.stringify([origin.module, origin.id]);
}

function validateJsonValue(value: unknown, depth = 0): void {
  if (depth > 40) throw new Error('快照嵌套过深或包含循环引用');
  if (value === null || value === undefined || typeof value === 'string' || typeof value === 'boolean') return;
  if (typeof value === 'number' && Number.isFinite(value)) return;
  if (Array.isArray(value)) { for (const item of value) validateJsonValue(item, depth + 1); return; }
  if (typeof value === 'object' && [Object.prototype, null].includes(Object.getPrototypeOf(value))) {
    for (const [k, v] of Object.entries(value)) {
      if (['__proto__', 'constructor', 'prototype'].includes(k)) throw new Error('快照包含不安全字段');
      validateJsonValue(v, depth + 1);
    }
    return;
  }
  throw new Error('快照包含无法序列化为 JSON 的内容');
}

export function validateTrashRecords(raw: unknown, maxBytes = DEFAULT_TRASH_MAX_BYTES): TrashRecord[] {
  if (!Array.isArray(raw)) throw new Error('回收站数据格式无效');
  const ids = new Set<string>();
  let total = 0;
  const output: TrashRecord[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('回收站记录无效');
    const rec = item as Record<string, unknown>;
    const trashId = typeof rec.trashId === 'string' ? rec.trashId.trim() : '';
    const origin = rec.origin as Record<string, unknown> | undefined;
    const mod = typeof origin?.module === 'string' ? origin.module.trim() : '';
    const id = typeof origin?.id === 'string' ? origin.id.trim() : '';
    if (
      !trashId || ids.has(trashId) || !mod || !id || typeof rec.title !== 'string' ||
      !Number.isSafeInteger(rec.byteLength) || Number(rec.byteLength) < 0 ||
      !Number.isSafeInteger(rec.deletedAt) || Number(rec.deletedAt) < 0 ||
      !Number.isSafeInteger(rec.expiresAt) || Number(rec.expiresAt) < 0
    ) {
      throw new Error('回收站条目缺少完整元数据或存在重复 ID');
    }
    validateJsonValue(rec.snapshot);
    total += Number(rec.byteLength);
    if (total > maxBytes) throw new Error('回收站总大小超过配额上限');
    ids.add(trashId);
    output.push(Object.freeze({
      trashId,
      origin: Object.freeze({ module: mod, id }),
      title: rec.title,
      snapshot: JSON.parse(JSON.stringify(rec.snapshot)),
      byteLength: Number(rec.byteLength),
      deletedAt: Number(rec.deletedAt),
      expiresAt: Number(rec.expiresAt),
    }));
  }
  return output;
}

/**
 * Unified trash store supporting two-phase transactional restore:
 * `prepareRestore` validates without deleting; `completeRestore` removes only after target write succeeds.
 */
export function createTrashStore<T = unknown>(options: { ttlMs?: number; maxBytes?: number; initial?: readonly TrashRecord<T>[] } = {}) {
  const ttlMs = options.ttlMs ?? DEFAULT_TRASH_TTL_MS;
  const maxBytes = options.maxBytes ?? DEFAULT_TRASH_MAX_BYTES;
  const records = new Map<string, TrashRecord<T>>();
  for (const rec of options.initial ? validateTrashRecords(options.initial, maxBytes) : []) {
    records.set(rec.trashId, rec as TrashRecord<T>);
  }
  let seq = 0;

  function totalBytes(): number {
    let sum = 0;
    for (const item of records.values()) sum += item.byteLength;
    return sum;
  }

  function evictOverflow(now: number): number {
    let purged = 0;
    for (const [id, rec] of records) {
      if (rec.expiresAt <= now) {
        records.delete(id);
        purged++;
      }
    }
    const oldestFirst = [...records.values()].sort((a, b) => a.deletedAt - b.deletedAt);
    while (totalBytes() > maxBytes && oldestFirst.length) {
      const oldest = oldestFirst.shift()!;
      if (records.delete(oldest.trashId)) purged++;
    }
    return purged;
  }

  function prepareRestore(
    trashId: string,
    opts: { activeExists: (origin: ResourceIdentity) => boolean; onConflict?: RestoreResolution; makeCopyId?: (id: string) => string },
    now = Date.now()
  ): PreparedTrashRestore<T> {
    evictOverflow(now);
    const record = records.get(trashId);
    if (!record) throw new Error('回收站记录不存在或已过期');
    const conflict = opts.activeExists(record.origin);
    if (conflict && !opts.onConflict) {
      throw new TrashConflictError('目标位置已有同 ID 活跃文档，拒绝静默覆盖；请选择恢复为副本或显式替换');
    }
    const nextOrigin: ResourceIdentity = conflict && opts.onConflict === 'restore-as-copy'
      ? Object.freeze({ module: record.origin.module, id: opts.makeCopyId ? opts.makeCopyId(record.origin.id) : `${record.origin.id}_restored_${now}` })
      : record.origin;
    const snapshot = JSON.parse(JSON.stringify(record.snapshot)) as T;
    return {
      record,
      origin: nextOrigin,
      snapshot,
      replacedExisting: conflict && opts.onConflict === 'replace-existing',
    };
  }

  function completeRestore(trashId: string, expectedRecord?: TrashRecord<T>): boolean {
    const current = records.get(trashId);
    if (!current) return false;
    if (expectedRecord && canonicalJson(current) !== canonicalJson(expectedRecord)) {
      throw new TrashConflictError('回收站记录在恢复期间发生变化，已停止清理');
    }
    return records.delete(trashId);
  }

  return {
    list(now = Date.now()): readonly TrashRecord<T>[] {
      evictOverflow(now);
      return Object.freeze([...records.values()].sort((a, b) => b.deletedAt - a.deletedAt));
    },
    moveToTrash(origin: ResourceIdentity, title: string, snapshot: T, now = Date.now()): TrashRecord<T> {
      const cloned = JSON.parse(JSON.stringify(snapshot)) as T;
      validateJsonValue(cloned);
      const bytes = byteSize(cloned);
      if (bytes > maxBytes) throw new Error('单条删除快照超过回收站配额上限');
      const record: TrashRecord<T> = Object.freeze({
        trashId: `trash_${++seq}_${now}_${Math.random().toString(36).slice(2, 7)}`,
        origin: Object.freeze({ module: origin.module, id: origin.id }),
        title,
        snapshot: cloned,
        byteLength: bytes,
        deletedAt: now,
        expiresAt: now + ttlMs,
      });
      records.set(record.trashId, record);
      evictOverflow(now);
      return record;
    },
    prepareRestore,
    completeRestore,
    restore(
      trashId: string,
      opts: { activeExists: (origin: ResourceIdentity) => boolean; onConflict?: RestoreResolution; makeCopyId?: (id: string) => string },
      now = Date.now()
    ): { origin: ResourceIdentity; snapshot: T; replacedExisting: boolean } {
      const prepared = prepareRestore(trashId, opts, now);
      completeRestore(trashId, prepared.record);
      return { origin: prepared.origin, snapshot: prepared.snapshot, replacedExisting: prepared.replacedExisting };
    },
    purge(trashId: string): boolean {
      return records.delete(trashId);
    },
  };
}

/**
 * Local-only deduplicated revision ring per `(module, id)` with strict hard byte and count caps.
 * Even pinned milestones obey hard quota ceilings so storage cannot grow unbounded.
 */
export function createVersionHistoryStore<T = unknown>(options: {
  maxPerDocument?: number;
  maxPinnedPerDocument?: number;
  maxTotalBytes?: number;
  initial?: Record<string, VersionRevision<T>[]>;
} = {}) {
  const maxPerDocument = Math.max(1, options.maxPerDocument ?? 20);
  const maxPinnedPerDocument = Math.min(maxPerDocument, Math.max(1, options.maxPinnedPerDocument ?? Math.max(1, Math.floor(maxPerDocument / 2))));
  const maxTotalBytes = Math.max(256, options.maxTotalBytes ?? DEFAULT_HISTORY_MAX_BYTES);
  const histories = new Map<string, VersionRevision<T>[]>();
  if (options.initial && typeof options.initial === 'object') {
    for (const [k, list] of Object.entries(options.initial)) {
      if (Array.isArray(list)) histories.set(k, [...list]);
    }
  }
  let seq = 0;

  function computeTotalBytes(): number {
    let total = 0;
    for (const list of histories.values()) for (const item of list) total += item.byteLength;
    return total;
  }

  function findOldestGlobalIndex(list: VersionRevision<T>[], pinned: boolean, protectedId?: string): number {
    for (let i = 0; i < list.length; i++) {
      if (list[i].revisionId !== protectedId && list[i].pinned === pinned) return i;
    }
    return -1;
  }

  function evictGlobalEntry(pinned: boolean, protectedId?: string): number {
    let oldestKey = '';
    let oldestIdx = -1;
    let oldestTs = Infinity;
    for (const [key, list] of histories.entries()) {
      for (let i = 0; i < list.length; i++) {
        const item = list[i];
        if (item.revisionId === protectedId || item.pinned !== pinned) continue;
        if (item.createdAt < oldestTs) {
          oldestTs = item.createdAt;
          oldestKey = key;
          oldestIdx = i;
        }
      }
    }
    if (oldestIdx === -1) return 0;
    const list = histories.get(oldestKey)!;
    const [removed] = list.splice(oldestIdx, 1);
    if (!list.length) histories.delete(oldestKey);
    return removed.byteLength;
  }

  function enforceQuotas(docKey: string, protectedId: string): { evictedCount: number; evictedPinned: boolean } {
    let evictedCount = 0;
    let evictedPinned = false;
    const list = histories.get(docKey);

    if (list) {
      // 1. Per-document pinned ceiling (excluding newest protected revision if needed)
      while (list.filter(item => item.pinned).length > maxPinnedPerDocument) {
        const idx = findOldestGlobalIndex(list, true, protectedId);
        if (idx === -1) break;
        list.splice(idx, 1);
        evictedCount++;
        evictedPinned = true;
      }
      // 2. Per-document total count ceiling: drop unpinned first, then oldest pinned if still over maxPerDocument
      while (list.length > maxPerDocument) {
        let idx = findOldestGlobalIndex(list, false, protectedId);
        if (idx === -1) {
          idx = findOldestGlobalIndex(list, true, protectedId);
          if (idx !== -1) evictedPinned = true;
        }
        if (idx === -1) break;
        list.splice(idx, 1);
        evictedCount++;
      }
    }

    // 3. Global byte budget ceiling: drop oldest unpinned globally first, then oldest pinned globally
    let total = computeTotalBytes();
    while (total > maxTotalBytes) {
      let freed = evictGlobalEntry(false, protectedId);
      if (!freed) {
        freed = evictGlobalEntry(true, protectedId);
        if (freed) evictedPinned = true;
      }
      if (!freed) break;
      total -= freed;
      evictedCount++;
    }
    return { evictedCount, evictedPinned };
  }

  async function recordWithReport(
    origin: ResourceIdentity,
    snapshot: T,
    meta: { reason?: VersionRevision['reason']; pinned?: boolean; now?: number } = {}
  ): Promise<RecordVersionResult<T>> {
    const key = refKey(origin);
    const cloned = JSON.parse(JSON.stringify(snapshot)) as T;
    validateJsonValue(cloned);
    const bytes = byteSize(cloned);
    if (bytes > maxTotalBytes) {
      throw new VersionHistoryQuotaError(`单条版本快照（${bytes} B）超过版本历史总容量上限（${maxTotalBytes} B）`);
    }
    const hash = await sha256Hex(canonicalJson(cloned));
    const list = histories.get(key) || [];
    const latest = list[list.length - 1];
    if (latest && latest.contentHash === hash && !meta.pinned) {
      return { revision: null, evictedCount: 0, quotaWarning: '' };
    }

    const rev: VersionRevision<T> = Object.freeze({
      revisionId: `rev_${++seq}_${Date.now().toString(36)}`,
      origin: Object.freeze({ module: origin.module, id: origin.id }),
      contentHash: hash,
      snapshot: cloned,
      byteLength: bytes,
      createdAt: meta.now ?? Date.now(),
      reason: meta.reason ?? 'autosave',
      pinned: Boolean(meta.pinned),
    });
    list.push(rev);
    histories.set(key, list);

    const { evictedCount, evictedPinned } = enforceQuotas(key, rev.revisionId);
    const quotaWarning = evictedPinned
      ? `版本历史已达上限，已自动淘汰 ${evictedCount} 条较早快照（含固定里程碑）以控制本机占用`
      : '';
    return { revision: rev, evictedCount, quotaWarning };
  }

  return {
    exportMap(): Record<string, VersionRevision<T>[]> {
      return Object.fromEntries([...histories.entries()]);
    },
    totalBytes(): number {
      return computeTotalBytes();
    },
    list(origin: ResourceIdentity): readonly VersionRevision<T>[] {
      return Object.freeze([...(histories.get(refKey(origin)) || [])].reverse());
    },
    recordWithReport,
    async record(
      origin: ResourceIdentity,
      snapshot: T,
      meta: { reason?: VersionRevision['reason']; pinned?: boolean; now?: number } = {}
    ): Promise<VersionRevision<T> | null> {
      return (await recordWithReport(origin, snapshot, meta)).revision;
    },
    removeRevision(origin: ResourceIdentity, revisionId: string): boolean {
      const key = refKey(origin);
      const list = histories.get(key);
      if (!list) return false;
      const idx = list.findIndex(item => item.revisionId === revisionId);
      if (idx === -1) return false;
      list.splice(idx, 1);
      if (!list.length) histories.delete(key);
      return true;
    },
    clearDocument(origin: ResourceIdentity): boolean {
      return histories.delete(refKey(origin));
    },
    async rollbackTo(
      origin: ResourceIdentity,
      revisionId: string,
      currentSnapshot: T,
      now = Date.now()
    ): Promise<{ restoredSnapshot: T; safetyCheckpoint: VersionRevision<T> | null; quotaWarning: string }> {
      const list = histories.get(refKey(origin)) || [];
      const target = list.find(item => item.revisionId === revisionId);
      if (!target) throw new Error('目标历史版本不存在');
      const targetSnapshot = JSON.parse(JSON.stringify(target.snapshot)) as T;
      const checkpointResult = await recordWithReport(origin, currentSnapshot, { reason: 'pre-restore', pinned: true, now });
      return {
        restoredSnapshot: targetSnapshot,
        safetyCheckpoint: checkpointResult.revision,
        quotaWarning: checkpointResult.quotaWarning,
      };
    },
  };
}

export interface LifecycleStorageAdapter<T> {
  read(): Promise<unknown>;
  write(value: T): Promise<void>;
  lock<R>(operation: () => Promise<R>): Promise<R>;
  now(): number;
}

function makeBrowserStorage<T>(key: string, lockName: string): LifecycleStorageAdapter<T> {
  return {
    async read() {
      if (!hasExtensionLocalStorage()) return undefined;
      return (await readExtensionStorage(key))[key];
    },
    async write(value) {
      if (!hasExtensionLocalStorage()) throw new Error('扩展本地存储不可用');
      await writeExtensionStorage({ [key]: value });
    },
    async lock(operation) {
      if (typeof navigator === 'undefined' || !navigator.locks) throw new Error('浏览器不支持跨页面写入锁');
      return navigator.locks.request(lockName, { signal: AbortSignal.timeout(10000) }, operation);
    },
    now: () => Date.now(),
  };
}

export function createUnifiedTrashRepository<T = unknown>(
  storage: LifecycleStorageAdapter<TrashRecord<T>[]> = makeBrowserStorage(UNIFIED_TRASH_KEY, FILE_LIFECYCLE_WRITE_LOCK)
) {
  const inFlightRestores = new Set<string>();
  const load = async (): Promise<TrashRecord<T>[]> => {
    const raw = await storage.read();
    return raw === undefined ? [] : (validateTrashRecords(raw) as TrashRecord<T>[]);
  };
  return {
    async list(): Promise<readonly TrashRecord<T>[]> {
      const store = createTrashStore<T>({ initial: await load() });
      return store.list(storage.now());
    },
    async moveToTrash(origin: ResourceIdentity, title: string, snapshot: T): Promise<TrashRecord<T>> {
      return storage.lock(async () => {
        const now = storage.now();
        const store = createTrashStore<T>({ initial: await load() });
        const record = store.moveToTrash(origin, title, snapshot, now);
        await storage.write([...store.list(now)]);
        return record;
      });
    },
    /**
     * Transactional two-phase restore:
     * 1) Validates record & checks active conflict without deleting from trash.
     * 2) Awaits caller's `commitTarget` persistence.
     * 3) Deletes from trash ONLY AFTER `commitTarget` succeeds, guarding against concurrent restores.
     */
    async restoreTransactional(
      trashId: string,
      options: {
        activeExists: (origin: ResourceIdentity) => Promise<boolean> | boolean;
        onConflict?: RestoreResolution;
        makeCopyId?: (id: string) => string;
        commitTarget: (payload: {
          origin: ResourceIdentity;
          originalOrigin: ResourceIdentity;
          snapshot: T;
          replacedExisting: boolean;
        }) => Promise<void>;
      }
    ): Promise<{ origin: ResourceIdentity; replacedExisting: boolean }> {
      if (inFlightRestores.has(trashId)) {
        throw new TrashConflictError('该回收站记录正在恢复中，请勿重复操作');
      }
      inFlightRestores.add(trashId);
      try {
        const prepared = await storage.lock(async () => {
          const now = storage.now();
          const store = createTrashStore<T>({ initial: await load() });
          const listed = store.list(now);
          const candidate = listed.find(item => item.trashId === trashId);
          if (!candidate) throw new Error('回收站记录不存在或已过期');
          const exists = await options.activeExists(candidate.origin);
          return store.prepareRestore(
            trashId,
            {
              activeExists: () => exists,
              onConflict: options.onConflict,
              makeCopyId: options.makeCopyId,
            },
            now
          );
        });

        // Target commit happens BEFORE removing from trash; any failure preserves trash intact.
        await options.commitTarget({
          origin: prepared.origin,
          originalOrigin: prepared.record.origin,
          snapshot: prepared.snapshot,
          replacedExisting: prepared.replacedExisting,
        });

        await storage.lock(async () => {
          const now = storage.now();
          const store = createTrashStore<T>({ initial: await load() });
          if (store.completeRestore(trashId, prepared.record)) {
            await storage.write([...store.list(now)]);
          }
        });

        return { origin: prepared.origin, replacedExisting: prepared.replacedExisting };
      } finally {
        inFlightRestores.delete(trashId);
      }
    },
    async purge(trashId: string): Promise<boolean> {
      return storage.lock(async () => {
        const now = storage.now();
        const store = createTrashStore<T>({ initial: await load() });
        const removed = store.purge(trashId);
        if (removed) await storage.write([...store.list(now)]);
        return removed;
      });
    },
  };
}

export function createLocalVersionHistoryRepository<T = unknown>(
  storage: LifecycleStorageAdapter<Record<string, VersionRevision<T>[]>> = makeBrowserStorage(DOCUMENT_HISTORY_KEY, LOCAL_HISTORY_WRITE_LOCK),
  options: { maxPerDocument?: number; maxPinnedPerDocument?: number; maxTotalBytes?: number } = {}
) {
  const loadMap = async (): Promise<Record<string, VersionRevision<T>[]>> => {
    const raw = await storage.read();
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Record<string, VersionRevision<T>[]>) : {};
  };
  return {
    async list(origin: ResourceIdentity): Promise<readonly VersionRevision<T>[]> {
      const store = createVersionHistoryStore<T>({ ...options, initial: await loadMap() });
      return store.list(origin);
    },
    async recordWithReport(origin: ResourceIdentity, snapshot: T, meta: { reason?: VersionRevision['reason']; pinned?: boolean } = {}) {
      return storage.lock(async () => {
        const store = createVersionHistoryStore<T>({ ...options, initial: await loadMap() });
        const result = await store.recordWithReport(origin, snapshot, { ...meta, now: storage.now() });
        if (result.revision) await storage.write(store.exportMap());
        return result;
      });
    },
    async record(origin: ResourceIdentity, snapshot: T, meta: { reason?: VersionRevision['reason']; pinned?: boolean } = {}) {
      return (await this.recordWithReport(origin, snapshot, meta)).revision;
    },
    async removeRevision(origin: ResourceIdentity, revisionId: string): Promise<boolean> {
      return storage.lock(async () => {
        const store = createVersionHistoryStore<T>({ ...options, initial: await loadMap() });
        const removed = store.removeRevision(origin, revisionId);
        if (removed) await storage.write(store.exportMap());
        return removed;
      });
    },
    async clearDocument(origin: ResourceIdentity): Promise<boolean> {
      return storage.lock(async () => {
        const store = createVersionHistoryStore<T>({ ...options, initial: await loadMap() });
        const cleared = store.clearDocument(origin);
        if (cleared) await storage.write(store.exportMap());
        return cleared;
      });
    },
    async rollbackTo(origin: ResourceIdentity, revisionId: string, currentSnapshot: T) {
      return storage.lock(async () => {
        const store = createVersionHistoryStore<T>({ ...options, initial: await loadMap() });
        const res = await store.rollbackTo(origin, revisionId, currentSnapshot, storage.now());
        await storage.write(store.exportMap());
        return res;
      });
    },
  };
}
