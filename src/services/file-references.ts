import { hasExtensionLocalStorage, readExtensionStorage, writeExtensionStorage } from '../core/storage-repo';

export const FILE_REFERENCES_KEY = 'fileReferencesV1';
export const FILE_LIFECYCLE_WRITE_LOCK = 'tab-project:file-lifecycle';
export const MAX_FILE_REFERENCE_EDGES = 5000;
export const MAX_FILE_REFERENCES_BYTES = 2 * 1024 * 1024;

export type ReferenceRelation = 'embeds' | 'links-to' | 'derived-from' | 'attached-to';

export interface ResourceRef {
  readonly module: string;
  readonly id: string;
}

export interface FileReferenceEdge {
  readonly id: string;
  readonly source: ResourceRef;
  readonly target: ResourceRef;
  readonly relation: ReferenceRelation;
  readonly createdAt: number;
  readonly updatedAt: number;
}

export interface DeleteImpactReport {
  readonly target: ResourceRef;
  readonly referencedBy: readonly FileReferenceEdge[];
  readonly safeToDeleteDirectly: boolean;
}

export interface ReconcileReport {
  readonly valid: readonly FileReferenceEdge[];
  readonly danglingSource: readonly FileReferenceEdge[];
  readonly danglingTarget: readonly FileReferenceEdge[];
}

export interface ReferenceStorageAdapter {
  read(): Promise<unknown>;
  write(edges: FileReferenceEdge[]): Promise<void>;
  lock<T>(operation: () => Promise<T>): Promise<T>;
  now(): number;
}

const VALID_RELATIONS = new Set<ReferenceRelation>(['embeds', 'links-to', 'derived-from', 'attached-to']);

function normalizeRef(ref: unknown): ResourceRef {
  if (!ref || typeof ref !== 'object' || Array.isArray(ref)) throw new Error('跨模块资源引用格式无效');
  const candidate = ref as Record<string, unknown>;
  const module = typeof candidate.module === 'string' ? candidate.module.trim() : '';
  const id = typeof candidate.id === 'string' ? candidate.id.trim() : '';
  if (!module || !id || module.length > 80 || id.length > 200) {
    throw new Error('跨模块资源引用缺少有效 module 或 id');
  }
  return Object.freeze({ module, id });
}

export function sameResourceRef(a: ResourceRef, b: ResourceRef): boolean {
  return a.module === b.module && a.id === b.id;
}

function refKey(ref: ResourceRef): string {
  return JSON.stringify([ref.module, ref.id]);
}

function edgeIdentity(source: ResourceRef, target: ResourceRef, relation: ReferenceRelation): string {
  return `${refKey(source)}->${relation}->${refKey(target)}`;
}

function createsCycle(edges: readonly FileReferenceEdge[], source: ResourceRef, target: ResourceRef, relation: ReferenceRelation): boolean {
  if (relation !== 'derived-from') return false;
  if (sameResourceRef(source, target)) return true;
  const visited = new Set<string>();
  const queue: ResourceRef[] = [target];
  while (queue.length) {
    const current = queue.shift()!;
    const key = refKey(current);
    if (visited.has(key)) continue;
    visited.add(key);
    if (sameResourceRef(current, source)) return true;
    for (const edge of edges) {
      if (edge.relation === 'derived-from' && sameResourceRef(edge.source, current)) {
        queue.push(edge.target);
      }
    }
  }
  return false;
}

export function validateFileReferences(raw: unknown): FileReferenceEdge[] {
  if (!Array.isArray(raw) || raw.length > MAX_FILE_REFERENCE_EDGES) {
    throw new Error('跨模块引用列表格式无效或超出上限');
  }
  const seenIds = new Set<string>();
  const seenEdges = new Set<string>();
  const validated: FileReferenceEdge[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) throw new Error('跨模块引用条目无效');
    const rec = item as Record<string, unknown>;
    const id = typeof rec.id === 'string' ? rec.id.trim() : '';
    const relation = rec.relation as ReferenceRelation;
    if (!id || id.length > 200 || seenIds.has(id) || !VALID_RELATIONS.has(relation)) {
      throw new Error('跨模块引用 ID 或关系类型无效');
    }
    const source = normalizeRef(rec.source);
    const target = normalizeRef(rec.target);
    if (sameResourceRef(source, target)) throw new Error('跨模块资源不能引用自身');
    if (!Number.isSafeInteger(rec.createdAt) || Number(rec.createdAt) < 0 || !Number.isSafeInteger(rec.updatedAt) || Number(rec.updatedAt) < 0) {
      throw new Error('跨模块引用时间戳无效');
    }
    const edgeKey = edgeIdentity(source, target, relation);
    if (seenEdges.has(edgeKey)) throw new Error('存在重复的跨模块引用边');
    if (createsCycle(validated, source, target, relation)) {
      throw new Error('跨模块衍生血缘存在循环引用');
    }
    seenIds.add(id);
    seenEdges.add(edgeKey);
    validated.push(Object.freeze({
      id,
      source,
      target,
      relation,
      createdAt: Number(rec.createdAt),
      updatedAt: Number(rec.updatedAt),
    }));
  }

  if (new TextEncoder().encode(JSON.stringify(validated)).length > MAX_FILE_REFERENCES_BYTES) {
    throw new Error('跨模块引用数据超过 2 MB 上限');
  }
  return validated;
}

/**
 * In-memory zero-migration cross-module reference graph.
 * Never mutates target modules directly; inspects impact before deletes.
 */
export function createReferenceGraph(initial: readonly FileReferenceEdge[] = []) {
  const edges = new Map<string, FileReferenceEdge>();
  for (const raw of validateFileReferences(initial)) {
    edges.set(edgeIdentity(raw.source, raw.target, raw.relation), raw);
  }

  return {
    list(): readonly FileReferenceEdge[] {
      return Object.freeze([...edges.values()]);
    },
    link(
      sourceInput: ResourceRef,
      targetInput: ResourceRef,
      relation: ReferenceRelation,
      now = Date.now()
    ): FileReferenceEdge {
      if (!VALID_RELATIONS.has(relation)) throw new Error('不支持的跨模块引用关系类型');
      const source = normalizeRef(sourceInput);
      const target = normalizeRef(targetInput);
      if (sameResourceRef(source, target)) throw new Error('资源不能引用自身');
      if (createsCycle([...edges.values()], source, target, relation)) {
        throw new Error('衍生血缘关系存在循环引用，已阻止写入');
      }
      const key = edgeIdentity(source, target, relation);
      const existing = edges.get(key);
      const edge: FileReferenceEdge = Object.freeze({
        id: existing?.id ?? `ref_${crypto.randomUUID()}`,
        source,
        target,
        relation,
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      });
      edges.set(key, edge);
      return edge;
    },
    unlink(sourceInput: ResourceRef, targetInput: ResourceRef, relation: ReferenceRelation): boolean {
      const key = edgeIdentity(normalizeRef(sourceInput), normalizeRef(targetInput), relation);
      return edges.delete(key);
    },
    analyzeDeleteImpact(targetInput: ResourceRef): DeleteImpactReport {
      const target = normalizeRef(targetInput);
      const referencedBy = Object.freeze(
        [...edges.values()].filter(edge => sameResourceRef(edge.target, target))
      );
      return Object.freeze({
        target,
        referencedBy,
        safeToDeleteDirectly: referencedBy.length === 0,
      });
    },
    reconcile(exists: (ref: ResourceRef) => boolean): ReconcileReport {
      const valid: FileReferenceEdge[] = [];
      const danglingSource: FileReferenceEdge[] = [];
      const danglingTarget: FileReferenceEdge[] = [];
      for (const edge of edges.values()) {
        const hasSource = exists(edge.source);
        const hasTarget = exists(edge.target);
        if (!hasSource) danglingSource.push(edge);
        if (!hasTarget) danglingTarget.push(edge);
        if (hasSource && hasTarget) valid.push(edge);
      }
      return Object.freeze({
        valid: Object.freeze(valid),
        danglingSource: Object.freeze(danglingSource),
        danglingTarget: Object.freeze(danglingTarget),
      });
    },
  };
}

const browserReferenceStorage: ReferenceStorageAdapter = {
  async read() {
    if (!hasExtensionLocalStorage()) return [];
    return (await readExtensionStorage(FILE_REFERENCES_KEY))[FILE_REFERENCES_KEY];
  },
  async write(edges) {
    if (!hasExtensionLocalStorage()) throw new Error('扩展本地存储不可用');
    await writeExtensionStorage({ [FILE_REFERENCES_KEY]: edges });
  },
  async lock(operation) {
    if (typeof navigator === 'undefined' || !navigator.locks) throw new Error('浏览器不支持跨页面写入锁');
    return navigator.locks.request(FILE_LIFECYCLE_WRITE_LOCK, { signal: AbortSignal.timeout(10000) }, operation);
  },
  now: () => Date.now(),
};

export function createFileReferenceRepository(storage: ReferenceStorageAdapter = browserReferenceStorage) {
  const load = async (): Promise<FileReferenceEdge[]> => {
    const raw = await storage.read();
    return raw === undefined ? [] : validateFileReferences(raw);
  };

  return {
    load,
    async link(source: ResourceRef, target: ResourceRef, relation: ReferenceRelation): Promise<FileReferenceEdge> {
      return storage.lock(async () => {
        const graph = createReferenceGraph(await load());
        const edge = graph.link(source, target, relation, storage.now());
        await storage.write(validateFileReferences([...graph.list()]));
        return edge;
      });
    },
    async unlink(source: ResourceRef, target: ResourceRef, relation: ReferenceRelation): Promise<boolean> {
      return storage.lock(async () => {
        const graph = createReferenceGraph(await load());
        const removed = graph.unlink(source, target, relation);
        if (removed) await storage.write(validateFileReferences([...graph.list()]));
        return removed;
      });
    },
    async analyzeDeleteImpact(target: ResourceRef): Promise<DeleteImpactReport> {
      const graph = createReferenceGraph(await load());
      return graph.analyzeDeleteImpact(target);
    },
    async reconcile(exists: (ref: ResourceRef) => boolean): Promise<ReconcileReport> {
      const graph = createReferenceGraph(await load());
      return graph.reconcile(exists);
    },
  };
}
