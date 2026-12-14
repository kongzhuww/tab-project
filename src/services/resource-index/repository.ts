import {
  hasExtensionLocalStorage,
  readExtensionStorage,
  writeExtensionStorage,
} from '../../core/storage-repo';
import type { ResourceProviderMetadata } from '../../sdk/resource-provider';
import { emptyBuckets, emptyModuleMeta } from './freshness';
import {
  ALL_RESOURCE_MODULES,
  MAX_INDEX_BYTES,
  MAX_RECENT_ACCESS,
  RESOURCE_INDEX_KEY,
  RESOURCE_INDEX_SCHEMA_VERSION,
  RESOURCE_RECENT_ACCESS_KEY,
  RESOURCE_TITLE_ONLY_KEY,
  type ModuleIndexMeta,
  type ResourceIndexEntry,
  type ResourceIndexSnapshot,
  type ResourceModuleId,
} from './types';

const MAX_SNIPPET_CHARS = 160;
const MAX_TAGS_PER_ENTRY = 8;

function normalizeSnippet(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_SNIPPET_CHARS);
}

function normalizeTags(raw: unknown): readonly string[] {
  if (!Array.isArray(raw)) return [];
  const tags: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string') {
      const clean = item.trim().slice(0, 40);
      if (clean && !tags.includes(clean)) {
        tags.push(clean);
        if (tags.length >= MAX_TAGS_PER_ENTRY) break;
      }
    }
  }
  return Object.freeze(tags);
}

export function toIndexEntry(
  meta: ResourceProviderMetadata,
  accessMap: ReadonlyMap<string, number>,
  titleOnlyMode: boolean
): ResourceIndexEntry {
  return Object.freeze({
    module: meta.module,
    id: meta.id,
    title: meta.title || '未命名',
    updatedAt: Number.isFinite(meta.updatedAt) && meta.updatedAt >= 0 ? meta.updatedAt : 0,
    snippet: titleOnlyMode ? '' : normalizeSnippet(meta.snippet || ''),
    tags: normalizeTags(meta.tags),
    contentHash: meta.contentHash || '',
    hasVerifiedHash: Boolean(meta.hasVerifiedHash ?? meta.contentHash),
    byteSize: Math.max(0, Number(meta.byteSize || 0)),
    lastAccessedAt: accessMap.get(`${meta.module}:${meta.id}`) ?? 0,
  });
}

export async function loadResourceIndexSnapshot(params: {
  forceReload: boolean;
  currentSnapshot: ResourceIndexSnapshot | null;
  currentMeta: Record<ResourceModuleId, ModuleIndexMeta>;
  accessMap: Map<string, number>;
}): Promise<{
  snapshot: ResourceIndexSnapshot | null;
  moduleMeta: Record<ResourceModuleId, ModuleIndexMeta>;
  titleOnlyMode: boolean;
  needsTitleOnlyScrubPersist: boolean;
} | null> {
  if (!hasExtensionLocalStorage()) return null;
  try {
    const stored = await readExtensionStorage([
      RESOURCE_INDEX_KEY,
      RESOURCE_RECENT_ACCESS_KEY,
      RESOURCE_TITLE_ONLY_KEY,
    ]);
    const titleOnlyMode = stored?.[RESOURCE_TITLE_ONLY_KEY] === true;

    const recentRaw = stored?.[RESOURCE_RECENT_ACCESS_KEY] as Record<string, number> | undefined;
    if (recentRaw && typeof recentRaw === 'object') {
      for (const [k, ts] of Object.entries(recentRaw)) {
        if (typeof ts === 'number' && Number.isFinite(ts) && ts > 0) {
          params.accessMap.set(k, ts);
        }
      }
    }

    const raw = stored?.[RESOURCE_INDEX_KEY] as ResourceIndexSnapshot | undefined;
    if (!raw || raw.schemaVersion !== RESOURCE_INDEX_SCHEMA_VERSION || !raw.byModule) {
      return {
        snapshot: params.currentSnapshot,
        moduleMeta: params.currentMeta,
        titleOnlyMode,
        needsTitleOnlyScrubPersist: false,
      };
    }

    if (params.currentSnapshot && raw.snapshotRevision <= params.currentSnapshot.snapshotRevision && params.forceReload) {
      return null;
    }

    const needsTitleOnlyScrubPersist = titleOnlyMode && raw.titleOnlyMode !== true;
    const buckets: Record<ResourceModuleId, readonly ResourceIndexEntry[]> = emptyBuckets();
    const meta = emptyModuleMeta();

    for (const mod of ALL_RESOURCE_MODULES) {
      const rows = Array.isArray(raw.byModule[mod]) ? raw.byModule[mod] : [];
      buckets[mod] = Object.freeze(
        rows.map((r) =>
          Object.freeze({
            ...r,
            snippet: titleOnlyMode ? '' : (r.snippet || ''),
            hasVerifiedHash: Boolean((r as Partial<ResourceIndexEntry>).hasVerifiedHash ?? r.contentHash),
            tags: Object.freeze([...(r.tags || [])]),
            lastAccessedAt: params.accessMap.get(`${mod}:${r.id}`) ?? Number(r.lastAccessedAt || 0),
          })
        )
      );
      const storedMeta = raw.moduleMeta?.[mod];
      if (storedMeta && (params.currentMeta[mod].status === 'uninitialized' || params.forceReload)) {
        meta[mod] = {
          ...storedMeta,
          ...(!titleOnlyMode && raw.titleOnlyMode === true && storedMeta.status === 'ready'
            ? { status: 'dirty' as const, freshness: 'stale' as const }
            : {}),
        };
      } else if (params.currentMeta[mod].status !== 'uninitialized') {
        meta[mod] = { ...params.currentMeta[mod] };
      } else {
        meta[mod] = {
          status: 'dirty',
          freshness: 'stale',
          sourceRevision: '',
          indexedRevision: '',
          entryCount: buckets[mod].length,
          updatedAt: Number(raw.updatedAt || 0),
        };
      }
    }

    return {
      titleOnlyMode,
      needsTitleOnlyScrubPersist,
      moduleMeta: meta,
      snapshot: {
        schemaVersion: RESOURCE_INDEX_SCHEMA_VERSION,
        snapshotRevision: Number(raw.snapshotRevision || 1),
        updatedAt: Number(raw.updatedAt || 0),
        titleOnlyMode,
        byModule: buckets,
        moduleMeta: meta,
      },
    };
  } catch {
    return null;
  }
}

export async function persistResourceIndexSnapshot(
  target: ResourceIndexSnapshot | null
): Promise<{ persisted: boolean; bytes: number; reason?: string }> {
  if (!target) return { persisted: false, bytes: 0, reason: 'EMPTY_SNAPSHOT' };
  if (!hasExtensionLocalStorage()) return { persisted: true, bytes: 0 };
  try {
    const approxBytes = JSON.stringify(target).length;
    if (approxBytes > MAX_INDEX_BYTES) {
      const reason = `索引体积 (${Math.round(approxBytes / 1024)} KiB) 超过上限，仅保留内存索引`;
      console.warn('[ResourceIndex] Snapshot exceeds byte ceiling, skipping persistence');
      return { persisted: false, bytes: approxBytes, reason };
    }
    await writeExtensionStorage({ [RESOURCE_INDEX_KEY]: target });
    return { persisted: true, bytes: approxBytes };
  } catch (err) {
    return {
      persisted: false,
      bytes: 0,
      reason: err instanceof Error ? err.message : String(err),
    };
  }
}

export function writeRecentAccessSnapshot(accessMap: Map<string, number>): void {
  if (!hasExtensionLocalStorage()) return;
  const sorted = [...accessMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_RECENT_ACCESS);
  accessMap.clear();
  for (const [k, v] of sorted) accessMap.set(k, v);
  void writeExtensionStorage({
    [RESOURCE_RECENT_ACCESS_KEY]: Object.fromEntries(sorted),
  }).catch(() => {});
}
