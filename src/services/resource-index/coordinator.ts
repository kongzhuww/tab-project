import { ARTICLES_STORAGE_KEY, BACKPACK_STORAGE_KEY } from '../../backpack/constants';
import { OFFICE_DOCUMENTS_KEY } from '../../office/schema';
import { createRevisionGuard } from '../../core/revision-store';
import { eventJournal } from '../../core/event-journal';
import {
  hasExtensionLocalStorage,
  readExtensionStorage,
  removeExtensionStorage,
  watchLocalStorageKeys,
  writeExtensionStorage,
} from '../../core/storage-repo';
import { taskScheduler } from '../../core/task-scheduler';
import { workspaceRuntime } from '../../core/workspace-runtime';
import type { FileCatalogEntry } from '../file-catalog';
import { imageKeys, type ImageCatalogEntry } from '../../file-center/images';
import { getResourceProvider } from '../../sdk/resource-provider';
import { registerBuiltinResourceProviders } from '../../resources/providers';
import { createImageResourceProvider } from '../../resources/providers/image.provider';
import {
  RESOURCE_SOURCE_REVISION_PREFIX,
  RESOURCE_SOURCE_REVISIONS_KEY,
  getAuthoritativeRevisionKey,
  isAuthoritativeRevisionUnverified,
} from '../resource-source-revisions';
import { findDuplicateResourceGroups } from './duplicates';
import {
  determineModulesToBuild,
  emptyBuckets,
  emptyModuleMeta,
  stripSnippetsFromBuckets,
} from './freshness';
import { queryResourceIndex } from './query';
import {
  loadResourceIndexSnapshot,
  persistResourceIndexSnapshot,
  toIndexEntry,
  writeRecentAccessSnapshot,
} from './repository';
import {
  ALL_RESOURCE_MODULES,
  MAX_INDEX_ENTRIES,
  MODULE_ENTRY_BUDGETS,
  MODULE_LABELS,
  MODULE_OWNER,
  RESOURCE_INDEX_KEY,
  RESOURCE_INDEX_SCHEMA_VERSION,
  RESOURCE_RECENT_ACCESS_KEY,
  RESOURCE_TITLE_ONLY_KEY,
  type IndexFreshness,
  type ModuleIndexMeta,
  type ResourceIndexCollectResult,
  type ResourceIndexEntry,
  type ResourceIndexSnapshot,
  type ResourceIndexStats,
  type ResourceModuleId,
} from './types';

function fallbackHexHash(text: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch ^ (i & 0xff);
    h2 = Math.imul(h2, 0x01000193);
  }
  return `fnv-${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(4, '0')}`;
}

export async function computeContentHash(text: string): Promise<string> {
  if (!text) return '';
  if (typeof crypto !== 'undefined' && crypto.subtle?.digest && typeof TextEncoder !== 'undefined') {
    try {
      const bytes = new TextEncoder().encode(text);
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {}
  }
  return fallbackHexHash(text);
}

const SOURCE_KEY_TO_MODULE = new Map<string, ResourceModuleId>([
  [ARTICLES_STORAGE_KEY, 'article'],
  [BACKPACK_STORAGE_KEY, 'prompt'],
  ['bookmarkBooksV1', 'book'],
  [OFFICE_DOCUMENTS_KEY, 'office'],
  ['imageLibraryV1', 'image'],
  ...imageKeys.map((k): [string, ResourceModuleId] => [k, 'image']),
  ...ALL_RESOURCE_MODULES.map((m): [string, ResourceModuleId] => [getAuthoritativeRevisionKey(m), m]),
]);

export class ResourceIndexService {
  private snapshot: ResourceIndexSnapshot | null = null;
  private moduleMeta: Record<ResourceModuleId, ModuleIndexMeta> = emptyModuleMeta();
  private generations = createRevisionGuard(0);
  private accessMap = new Map<string, number>();
  private accessWriteTimer: ReturnType<typeof setTimeout> | null = null;
  private titleOnlyMode = false;
  private watcherAttached = false;
  private liveStorageWatcherActive = false;
  private hydrated = false;
  private coldVerifiedModules = new Set<ResourceModuleId>();
  private indexHits = 0;
  private indexRebuilds = 0;

  // Lazy registration keeps home startup import graphs light.
  private ensureWatchers(): void {
    registerBuiltinResourceProviders();
    if (this.watcherAttached) return;
    this.watcherAttached = true;
    if (typeof window !== 'undefined' || hasExtensionLocalStorage()) {
      this.liveStorageWatcherActive =
        typeof chrome !== 'undefined' && Boolean((chrome as any)?.storage?.onChanged?.addListener);
      watchLocalStorageKeys([...SOURCE_KEY_TO_MODULE.keys(), RESOURCE_SOURCE_REVISIONS_KEY, RESOURCE_TITLE_ONLY_KEY], (changes) => {
        for (const key of Object.keys(changes || {})) {
          if (key === RESOURCE_TITLE_ONLY_KEY) {
            const nextTitleOnly = changes[key]?.newValue === true;
            this.titleOnlyMode = nextTitleOnly;
            if (nextTitleOnly && this.snapshot) {
              this.snapshot = {
                ...this.snapshot,
                titleOnlyMode: true,
                byModule: stripSnippetsFromBuckets(this.snapshot.byModule),
              };
            } else if (!nextTitleOnly) {
              this.markDirty();
            }
            continue;
          }
          if (key === RESOURCE_SOURCE_REVISIONS_KEY) {
            this.coldVerifiedModules.clear();
            continue;
          }
          const mod = SOURCE_KEY_TO_MODULE.get(key);
          if (mod) {
            if (key.startsWith(RESOURCE_SOURCE_REVISION_PREFIX)) {
              this.markDirty(mod);
            } else {
              this.markDirty(mod);
              eventJournal.record({ module: mod, operation: 'update' });
            }
          }
        }
      });
    }
    workspaceRuntime.subscribe((event) => {
      if (event.type === 'data:updated' && event.domain === 'resource-index') {
        if (event.sourceTabId !== workspaceRuntime.tabId) {
          this.hydrated = false;
          this.coldVerifiedModules.clear();
          void this.hydrateFromStorage(true);
        }
      }
    });
  }

  public markDirty(module?: ResourceModuleId): void {
    const targets = module ? [module] : ALL_RESOURCE_MODULES;
    for (const mod of targets) {
      this.generations.bump(mod);
      this.coldVerifiedModules.delete(mod);
      if (this.moduleMeta[mod].status !== 'disabled') {
        this.moduleMeta[mod] = {
          ...this.moduleMeta[mod],
          status: 'dirty',
          freshness: this.snapshot?.byModule[mod]?.length ? 'stale' : 'unavailable',
        };
      }
    }
  }

  public async setTitleOnlyMode(enabled: boolean): Promise<void> {
    this.ensureWatchers();
    const next = Boolean(enabled);
    this.titleOnlyMode = next;
    if (hasExtensionLocalStorage()) {
      await writeExtensionStorage({ [RESOURCE_TITLE_ONLY_KEY]: next });
    }
    if (next) {
      const runStrip = async () => {
        if (!this.snapshot) await this.hydrateFromStorage(false);
        if (this.snapshot) {
          const stripped: ResourceIndexSnapshot = {
            ...this.snapshot,
            snapshotRevision: this.snapshot.snapshotRevision + 1,
            updatedAt: Date.now(),
            titleOnlyMode: true,
            byModule: stripSnippetsFromBuckets(this.snapshot.byModule),
            moduleMeta: { ...this.moduleMeta },
          };
          const res = await persistResourceIndexSnapshot(stripped);
          this.snapshot = stripped;
          if (res.persisted) {
            workspaceRuntime.publishEvent({
              type: 'data:updated',
              domain: 'resource-index',
              revision: stripped.snapshotRevision,
              changedModules: [...ALL_RESOURCE_MODULES],
            });
          }
        }
      };
      const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
      if (locks?.request) await locks.request('tab-project:resource-index', runStrip);
      else await runStrip();
    } else {
      this.markDirty();
    }
  }

  public isTitleOnlyMode(): boolean {
    return this.titleOnlyMode;
  }

  public async clearIndex(): Promise<void> {
    if (this.accessWriteTimer) {
      clearTimeout(this.accessWriteTimer);
      this.accessWriteTimer = null;
    }
    this.snapshot = null;
    this.moduleMeta = emptyModuleMeta();
    this.accessMap.clear();
    this.hydrated = false;
    this.coldVerifiedModules.clear();
    for (const mod of ALL_RESOURCE_MODULES) this.generations.bump(mod);
    if (hasExtensionLocalStorage()) {
      await removeExtensionStorage([RESOURCE_INDEX_KEY, RESOURCE_RECENT_ACCESS_KEY]);
    }
    eventJournal.record({ module: 'resource-index', operation: 'purge' });
    workspaceRuntime.publishEvent({
      type: 'data:updated',
      domain: 'resource-index',
      revision: 0,
      changedModules: [...ALL_RESOURCE_MODULES],
    });
  }

  public async purgeModule(module: ResourceModuleId): Promise<void> {
    this.generations.bump(module);
    this.coldVerifiedModules.delete(module);
    this.moduleMeta[module] = {
      status: 'disabled',
      freshness: 'unavailable',
      sourceRevision: '',
      indexedRevision: '',
      entryCount: 0,
      updatedAt: Date.now(),
    };
    if (this.snapshot) {
      const nextSnap: ResourceIndexSnapshot = {
        ...this.snapshot,
        snapshotRevision: this.snapshot.snapshotRevision + 1,
        updatedAt: Date.now(),
        byModule: {
          ...this.snapshot.byModule,
          [module]: [],
        },
        moduleMeta: { ...this.moduleMeta },
      };
      const res = await persistResourceIndexSnapshot(nextSnap);
      this.snapshot = nextSnap;
      if (res.persisted) {
        workspaceRuntime.publishEvent({
          type: 'data:updated',
          domain: 'resource-index',
          revision: nextSnap.snapshotRevision,
          changedModules: [module],
        });
      }
    }
    eventJournal.record({ module, operation: 'purge' });
  }

  private async hydrateFromStorage(forceReload = false): Promise<void> {
    if (this.hydrated && !forceReload) return;
    this.hydrated = true;
    const loaded = await loadResourceIndexSnapshot({
      forceReload,
      currentSnapshot: this.snapshot,
      currentMeta: this.moduleMeta,
      accessMap: this.accessMap,
    });
    if (!loaded) return;
    this.titleOnlyMode = loaded.titleOnlyMode;
    this.moduleMeta = loaded.moduleMeta;
    this.snapshot = loaded.snapshot;
    this.coldVerifiedModules.clear();
    if (loaded.needsTitleOnlyScrubPersist && this.snapshot) {
      await persistResourceIndexSnapshot(this.snapshot);
    }
  }

  private getEffectiveProvider(
    mod: ResourceModuleId,
    customReadImages?: (signal: AbortSignal) => Promise<readonly (FileCatalogEntry | ImageCatalogEntry)[]>
  ) {
    if (mod === 'image' && customReadImages) {
      return createImageResourceProvider(customReadImages as (signal: AbortSignal) => Promise<readonly ImageCatalogEntry[]>);
    }
    return getResourceProvider(mod)!;
  }

  public async collect(options: {
    enabled: (owner: string) => boolean;
    modules?: readonly ResourceModuleId[];
    read: (key: string) => Promise<unknown>;
    readImages: (signal: AbortSignal) => Promise<readonly (FileCatalogEntry | ImageCatalogEntry)[]>;
    signal?: AbortSignal;
    forceRebuild?: boolean;
  }): Promise<ResourceIndexCollectResult> {
    this.ensureWatchers();
    options.signal?.throwIfAborted();

    const targetModules = options.modules?.length ? options.modules : ALL_RESOURCE_MODULES;
    const errors: string[] = [];

    if (options.forceRebuild) {
      for (const mod of targetModules) this.markDirty(mod);
    } else {
      await this.hydrateFromStorage(false);
      options.signal?.throwIfAborted();
    }

    let modulesToBuild = await determineModulesToBuild({
      targetModules,
      enabled: options.enabled,
      read: options.read,
      customReadImages: options.readImages,
      getProvider: (mod) => this.getEffectiveProvider(mod, options.readImages),
      moduleMeta: this.moduleMeta,
      snapshot: this.snapshot,
      titleOnlyMode: this.titleOnlyMode,
      coldVerifiedModules: this.coldVerifiedModules,
      liveStorageWatcherActive: this.liveStorageWatcherActive,
      generations: this.generations,
      errors,
      forceRebuild: Boolean(options.forceRebuild),
    });

    const baseBuckets: Record<ResourceModuleId, readonly ResourceIndexEntry[]> = this.snapshot
      ? { ...this.snapshot.byModule }
      : emptyBuckets();
    const changedModules: ResourceModuleId[] = [];
    const truncatedModules = new Set<ResourceModuleId>();
    let truncated = false;
    let persisted = true;
    let persistWarning: string | undefined;

    if (modulesToBuild.length === 0 && this.snapshot && errors.length === 0) {
      this.indexHits += 1;
    } else if (modulesToBuild.length > 0) {
      const executeRebuild = async () => {
        if (hasExtensionLocalStorage() && !options.forceRebuild) {
          await this.hydrateFromStorage(true);
          modulesToBuild = await determineModulesToBuild({
            targetModules,
            enabled: options.enabled,
            read: options.read,
            customReadImages: options.readImages,
            getProvider: (mod) => this.getEffectiveProvider(mod, options.readImages),
            moduleMeta: this.moduleMeta,
            snapshot: this.snapshot,
            titleOnlyMode: this.titleOnlyMode,
            coldVerifiedModules: this.coldVerifiedModules,
            liveStorageWatcherActive: this.liveStorageWatcherActive,
            generations: this.generations,
            errors,
            forceRebuild: false,
          });
          if (modulesToBuild.length === 0 && this.snapshot) {
            for (const mod of ALL_RESOURCE_MODULES) baseBuckets[mod] = this.snapshot.byModule[mod] || [];
            return;
          }
        }
        this.indexRebuilds += 1;

        for (const mod of targetModules) {
          options.signal?.throwIfAborted();
          const owner = MODULE_OWNER[mod];
          if (owner && !options.enabled(owner)) {
            baseBuckets[mod] = [];
            continue;
          }
          if (!modulesToBuild.includes(mod) && this.moduleMeta[mod].status === 'ready') {
            continue;
          }
          if (isAuthoritativeRevisionUnverified(mod)) {
            if (!errors.includes(MODULE_LABELS[mod])) errors.push(MODULE_LABELS[mod]);
            this.coldVerifiedModules.delete(mod);
            const cachedRows = baseBuckets[mod] || [];
            this.moduleMeta[mod] = {
              ...this.moduleMeta[mod],
              status: 'failed',
              freshness: cachedRows.length > 0 ? 'stale' : 'unavailable',
              lastError: '源版本写入失败，拒绝标为最新索引',
            };
            continue;
          }

          const provider = this.getEffectiveProvider(mod, options.readImages);
          const startGen = this.generations.current(mod);
          this.moduleMeta[mod] = { ...this.moduleMeta[mod], status: 'building' };
          try {
            const preRev = await provider.getRevision(options.read);
            options.signal?.throwIfAborted();
            if (owner && !options.enabled(owner)) {
              baseBuckets[mod] = [];
              this.moduleMeta[mod] = { ...this.moduleMeta[mod], status: 'disabled', freshness: 'unavailable', entryCount: 0 };
              continue;
            }
            const rawMeta = await taskScheduler.schedule(
              { id: `resource-index:build:${mod}`, concurrencyGroup: 'resource-index-build', maxConcurrent: 2, priority: 'low', policy: 'local-only', signal: options.signal },
              async () =>
                provider.listMetadata({
                  read: options.read,
                  signal: options.signal ?? new AbortController().signal,
                  includeSnippet: !this.titleOnlyMode,
                })
            );
            options.signal?.throwIfAborted();

            const cap = Math.min(MAX_INDEX_ENTRIES, MODULE_ENTRY_BUDGETS[mod] ?? MAX_INDEX_ENTRIES);
            const built: ResourceIndexEntry[] = [];
            for (let i = 0; i < rawMeta.length; i++) {
              if (built.length >= cap) {
                truncated = true;
                truncatedModules.add(mod);
                break;
              }
              built.push(toIndexEntry(rawMeta[i], this.accessMap, this.titleOnlyMode));
            }
            options.signal?.throwIfAborted();

            const postRev = mod === 'image' ? preRev : await provider.getRevision(options.read);
            const sourceStable = postRev === preRev && !isAuthoritativeRevisionUnverified(mod);
            const isStillClean = sourceStable && this.generations.isCurrent(mod, startGen);
            if (!sourceStable) this.generations.bump(mod);

            baseBuckets[mod] = Object.freeze(built);
            this.moduleMeta[mod] = {
              status: isStillClean ? 'ready' : 'dirty',
              freshness: isStillClean ? 'fresh' : 'stale',
              sourceRevision: postRev,
              indexedRevision: isStillClean ? postRev : '',
              entryCount: built.length,
              updatedAt: Date.now(),
            };
            if (isStillClean) this.coldVerifiedModules.add(mod);
            else this.coldVerifiedModules.delete(mod);
            changedModules.push(mod);
          } catch (err) {
            if (options.signal?.aborted) throw err;
            if (!errors.includes(MODULE_LABELS[mod])) errors.push(MODULE_LABELS[mod]);
            const cachedRows = baseBuckets[mod] || [];
            this.coldVerifiedModules.delete(mod);
            this.moduleMeta[mod] = {
              ...this.moduleMeta[mod],
              status: 'failed',
              freshness: cachedRows.length > 0 ? 'stale' : 'unavailable',
              lastError: err instanceof Error ? err.message : String(err),
            };
          }
        }

        if (changedModules.length > 0 || !this.snapshot) {
          const nextRevision = (this.snapshot?.snapshotRevision ?? 0) + 1;
          const now = Date.now();
          const candidateSnapshot: ResourceIndexSnapshot = {
            schemaVersion: RESOURCE_INDEX_SCHEMA_VERSION,
            snapshotRevision: nextRevision,
            updatedAt: now,
            titleOnlyMode: this.titleOnlyMode,
            byModule: baseBuckets,
            moduleMeta: { ...this.moduleMeta },
          };
          const persistOutcome = await persistResourceIndexSnapshot(candidateSnapshot);
          persisted = persistOutcome.persisted;
          persistWarning = persistOutcome.reason;
          this.snapshot = candidateSnapshot;
          if (changedModules.length > 0 && persistOutcome.persisted) {
            eventJournal.record({
              module: changedModules.join(','),
              operation: 'rebuild',
              revision: nextRevision,
            });
            workspaceRuntime.publishEvent({
              type: 'data:updated',
              domain: 'resource-index',
              revision: nextRevision,
              changedModules,
            });
          }
        }
      };

      const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
      if (locks?.request) await locks.request('tab-project:resource-index', executeRebuild);
      else await executeRebuild();
    }

    const visibleEntries: ResourceIndexEntry[] = [];
    const moduleFreshness: Record<ResourceModuleId, IndexFreshness> = {
      article: 'unavailable',
      prompt: 'unavailable',
      book: 'unavailable',
      office: 'unavailable',
      image: 'unavailable',
    };

    let overallFreshness: IndexFreshness = 'fresh';
    for (const mod of targetModules) {
      const owner = MODULE_OWNER[mod];
      const modEnabled = !owner || options.enabled(owner);
      if (modEnabled) {
        const rows = (baseBuckets[mod] || []).map((entry) => {
          const recent = this.accessMap.get(`${mod}:${entry.id}`);
          return recent && recent !== entry.lastAccessedAt
            ? Object.freeze({ ...entry, lastAccessedAt: recent })
            : entry;
        });
        visibleEntries.push(...rows);
        moduleFreshness[mod] = this.moduleMeta[mod].freshness;
        if (moduleFreshness[mod] !== 'fresh') overallFreshness = 'stale';
      }
    }
    if (errors.length > 0 && visibleEntries.length === 0) {
      overallFreshness = 'unavailable';
    }

    const capped = visibleEntries.slice(0, MAX_INDEX_ENTRIES);
    if (visibleEntries.length > MAX_INDEX_ENTRIES) truncated = true;

    return {
      entries: queryResourceIndex(capped),
      errors,
      freshness: overallFreshness,
      moduleFreshness,
      snapshotRevision: this.snapshot?.snapshotRevision ?? 0,
      indexedAt: this.snapshot?.updatedAt ?? 0,
      truncated,
      truncatedModules: Object.freeze([...truncatedModules]),
      persisted,
      ...(persistWarning ? { persistWarning } : {}),
    };
  }

  public async defaultCollect(
    enabled: (owner: string) => boolean,
    signal?: AbortSignal,
    forceRebuild = false
  ): Promise<ResourceIndexCollectResult> {
    this.ensureWatchers();
    const read = async (key: string) => (await readExtensionStorage([key]))[key];
    return this.collect({
      enabled,
      read,
      readImages: async (sig) => {
        const imgProvider = getResourceProvider('image')!;
        return imgProvider.listMetadata({ read, signal: sig, includeSnippet: !this.titleOnlyMode }) as Promise<readonly ImageCatalogEntry[]>;
      },
      signal,
      forceRebuild,
    });
  }

  public recordAccess(module: ResourceModuleId, id: string): void {
    const now = Date.now();
    this.accessMap.set(`${module}:${id}`, now);
    if (!this.accessWriteTimer) {
      this.accessWriteTimer = setTimeout(() => {
        this.accessWriteTimer = null;
        writeRecentAccessSnapshot(this.accessMap);
      }, 250);
    }
  }

  public getStats(): ResourceIndexStats {
    const byModule: Record<ResourceModuleId, number> = {
      article: 0,
      prompt: 0,
      book: 0,
      office: 0,
      image: 0,
    };
    const all: ResourceIndexEntry[] = [];
    if (this.snapshot) {
      for (const mod of ALL_RESOURCE_MODULES) {
        const list = this.snapshot.byModule[mod] || [];
        byModule[mod] = list.length;
        all.push(...list);
      }
    }
    const duplicates = findDuplicateResourceGroups(all);
    return {
      totalEntries: all.length,
      byModule,
      moduleMeta: { ...this.moduleMeta },
      duplicateGroupCount: duplicates.length,
      exactDuplicateGroupCount: duplicates.filter((g) => g.tier === 'exact-content').length,
      suspectedDuplicateGroupCount: duplicates.filter((g) => g.tier === 'suspected-metadata').length,
      wastedDuplicateBytes: duplicates.reduce((sum, g) => sum + g.wastedBytes, 0),
      lastBuiltAt: this.snapshot?.updatedAt ?? 0,
      snapshotRevision: this.snapshot?.snapshotRevision ?? 0,
      dirtyModules: ALL_RESOURCE_MODULES.filter((m) => this.moduleMeta[m].status === 'dirty' || this.moduleMeta[m].status === 'uninitialized'),
      indexHits: this.indexHits,
      indexRebuilds: this.indexRebuilds,
      recentAccessCount: this.accessMap.size,
      titleOnlyMode: this.titleOnlyMode,
    };
  }

  public resetForTests(): void {
    if (this.accessWriteTimer) {
      clearTimeout(this.accessWriteTimer);
      this.accessWriteTimer = null;
    }
    this.snapshot = null;
    this.moduleMeta = emptyModuleMeta();
    this.generations.reset();
    this.accessMap.clear();
    this.titleOnlyMode = false;
    this.hydrated = false;
    this.watcherAttached = false;
    this.liveStorageWatcherActive = false;
    this.coldVerifiedModules.clear();
    this.indexHits = 0;
    this.indexRebuilds = 0;
  }
}

export const resourceIndex = new ResourceIndexService();
