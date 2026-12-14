import type { FileCatalogEntry } from '../file-catalog';
import type { ImageCatalogEntry } from '../../file-center/images';
import { createRevisionGuard } from '../../core/revision-store';
import type { ResourceProvider } from '../../sdk/resource-provider';
import { isAuthoritativeRevisionUnverified } from '../resource-source-revisions';
import {
  ALL_RESOURCE_MODULES,
  MODULE_LABELS,
  MODULE_OWNER,
  type ModuleIndexMeta,
  type ResourceIndexSnapshot,
  type ResourceModuleId,
} from './types';

export function emptyBuckets(): Record<ResourceModuleId, readonly any[]> {
  return { article: [], prompt: [], book: [], office: [], image: [] };
}

export function emptyModuleMeta(): Record<ResourceModuleId, ModuleIndexMeta> {
  const mk = (): ModuleIndexMeta => ({
    status: 'uninitialized',
    freshness: 'unavailable',
    sourceRevision: '',
    indexedRevision: '',
    entryCount: 0,
    updatedAt: 0,
  });
  return { article: mk(), prompt: mk(), book: mk(), office: mk(), image: mk() };
}

export async function determineModulesToBuild(params: {
  targetModules: readonly ResourceModuleId[];
  enabled: (owner: string) => boolean;
  read: (key: string) => Promise<unknown>;
  customReadImages?: (signal: AbortSignal) => Promise<readonly (FileCatalogEntry | ImageCatalogEntry)[]>;
  getProvider: (mod: ResourceModuleId) => ResourceProvider;
  moduleMeta: Record<ResourceModuleId, ModuleIndexMeta>;
  snapshot: ResourceIndexSnapshot | null;
  titleOnlyMode: boolean;
  coldVerifiedModules: Set<ResourceModuleId>;
  liveStorageWatcherActive: boolean;
  generations: ReturnType<typeof createRevisionGuard>;
  errors: string[];
  forceRebuild: boolean;
}): Promise<ResourceModuleId[]> {
  const toBuild: ResourceModuleId[] = [];
  for (const mod of params.targetModules) {
    const owner = MODULE_OWNER[mod];
    const modEnabled = !owner || params.enabled(owner);
    const curMeta = params.moduleMeta[mod];

    if (!modEnabled) {
      params.moduleMeta[mod] = {
        ...curMeta,
        status: 'disabled',
        freshness: 'unavailable',
        entryCount: 0,
      };
      params.coldVerifiedModules.delete(mod);
      continue;
    }

    if (curMeta.status === 'disabled') {
      params.generations.bump(mod);
      params.coldVerifiedModules.delete(mod);
    }

    if (isAuthoritativeRevisionUnverified(mod)) {
      const cachedRows = params.snapshot?.byModule[mod] || [];
      if (!params.errors.includes(MODULE_LABELS[mod])) params.errors.push(MODULE_LABELS[mod]);
      params.coldVerifiedModules.delete(mod);
      params.moduleMeta[mod] = {
        ...curMeta,
        status: 'failed',
        freshness: cachedRows.length > 0 ? 'stale' : 'unavailable',
        lastError: '源版本写入失败，拒绝标为最新索引',
      };
      continue;
    }

    if (
      params.forceRebuild ||
      curMeta.status !== 'ready' ||
      !curMeta.indexedRevision ||
      (params.snapshot?.titleOnlyMode ?? false) !== params.titleOnlyMode
    ) {
      toBuild.push(mod);
      continue;
    }

    if ((!params.coldVerifiedModules.has(mod) || !params.liveStorageWatcherActive) && !(mod === 'image' && params.customReadImages)) {
      try {
        const provider = params.getProvider(mod);
        const liveRev = await provider.getRevision(params.read);
        if (liveRev !== curMeta.indexedRevision) {
          params.generations.bump(mod);
          params.moduleMeta[mod] = {
            ...curMeta,
            status: 'dirty',
            sourceRevision: liveRev,
            freshness: params.snapshot?.byModule[mod]?.length ? 'stale' : 'unavailable',
          };
          toBuild.push(mod);
        } else {
          params.coldVerifiedModules.add(mod);
        }
      } catch (err) {
        if (!params.errors.includes(MODULE_LABELS[mod])) params.errors.push(MODULE_LABELS[mod]);
        const cachedRows = params.snapshot?.byModule[mod] || [];
        params.moduleMeta[mod] = {
          ...curMeta,
          status: 'failed',
          freshness: cachedRows.length > 0 ? 'stale' : 'unavailable',
          lastError: err instanceof Error ? err.message : String(err),
        };
      }
    }
  }
  return toBuild;
}

export function stripSnippetsFromBuckets<T extends { snippet: string }>(
  buckets: Record<ResourceModuleId, readonly T[]>
): Record<ResourceModuleId, readonly T[]> {
  const cleaned: Record<ResourceModuleId, readonly T[]> = emptyBuckets();
  for (const mod of ALL_RESOURCE_MODULES) {
    cleaned[mod] = Object.freeze(
      (buckets[mod] || []).map((entry) => (entry.snippet ? Object.freeze({ ...entry, snippet: '' }) : entry))
    );
  }
  return cleaned;
}
