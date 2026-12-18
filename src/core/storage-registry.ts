import { BACKUP_MODULES, SENSITIVE_SYNC_KEYS } from '../services/sync-schema';

export type StorageKind =
  | 'preferences'
  | 'document'
  | 'binary-asset'
  | 'search-index'
  | 'cache'
  | 'secure'
  | 'unknown';

export type StorageBackendKind = 'chrome-storage' | 'indexeddb' | 'opfs' | 'local-storage';
export type StorageSyncPolicy = 'user-data' | 'local-only' | 'never';

export interface StorageResourceDefinition {
  readonly key: string;
  readonly isPrefix?: boolean;
  readonly owner: string;
  readonly kind: StorageKind;
  readonly backend: StorageBackendKind;
  readonly sync: StorageSyncPolicy;
  readonly encryption: 'optional' | 'required' | 'none';
  readonly retention: 'persistent' | 'lru' | 'ttl' | 'rebuildable';
  readonly migration?: number;
}

const resources = new Map<string, StorageResourceDefinition>();
const prefixResources: StorageResourceDefinition[] = [];

export function defineStorageResource(def: StorageResourceDefinition): StorageResourceDefinition {
  const frozen = Object.freeze({ ...def });
  if (frozen.isPrefix) {
    if (!prefixResources.some((p) => p.key === frozen.key)) {
      prefixResources.push(frozen);
    }
  } else {
    resources.set(frozen.key, frozen);
  }
  return frozen;
}

export function resolveStorageResource(key: string): StorageResourceDefinition | null {
  if (!key) return null;
  const exact = resources.get(key);
  if (exact) return exact;
  for (const pref of prefixResources) {
    if (key.startsWith(pref.key)) return pref;
  }
  return null;
}

export function listRegisteredStorageResources(): readonly StorageResourceDefinition[] {
  return Object.freeze([...resources.values(), ...prefixResources]);
}

// Derive synced preference & document classifications directly from BACKUP_MODULES (single source of truth).
for (const mod of BACKUP_MODULES) {
  for (const key of mod.keys) {
    if (SENSITIVE_SYNC_KEYS.has(key)) {
      defineStorageResource({
        key,
        owner: mod.id,
        kind: 'secure',
        backend: 'chrome-storage',
        sync: 'local-only',
        encryption: 'required',
        retention: 'persistent',
      });
      continue;
    }
    const kind: StorageKind =
      mod.id === 'library'
        ? 'binary-asset'
        : mod.id === 'office' || mod.id === 'backpack' || mod.id === 'file_lifecycle'
          ? 'document'
          : 'preferences';
    defineStorageResource({
      key,
      owner: mod.id,
      kind,
      backend: 'chrome-storage',
      sync: 'user-data',
      encryption: 'optional',
      retention: 'persistent',
    });
  }
}

// Explicit local-only / rebuildable / cache / secure resources.
const BUILTIN_LOCAL_RESOURCES: readonly StorageResourceDefinition[] = [
  { key: 'resourceIndexV1', owner: 'file-center', kind: 'search-index', backend: 'chrome-storage', sync: 'never', encryption: 'none', retention: 'rebuildable', migration: 2 },
  { key: 'resourceSourceRevisionsV1', owner: 'file-center', kind: 'search-index', backend: 'chrome-storage', sync: 'never', encryption: 'none', retention: 'rebuildable', migration: 1 },
  { key: 'resourceSourceRevisionV1:', isPrefix: true, owner: 'file-center', kind: 'search-index', backend: 'chrome-storage', sync: 'never', encryption: 'none', retention: 'rebuildable', migration: 1 },
  { key: 'resourceRecentAccessV1', owner: 'file-center', kind: 'search-index', backend: 'chrome-storage', sync: 'never', encryption: 'none', retention: 'lru', migration: 1 },
  { key: 'resourceFavoritesV1', owner: 'file-center', kind: 'preferences', backend: 'chrome-storage', sync: 'local-only', encryption: 'none', retention: 'persistent', migration: 1 },
  { key: 'resourceIndexTitleOnlyV1', owner: 'file-center', kind: 'preferences', backend: 'chrome-storage', sync: 'local-only', encryption: 'none', retention: 'persistent' },
  { key: 'aiCrossModuleRetrievalEnabled', owner: 'multica', kind: 'preferences', backend: 'chrome-storage', sync: 'never', encryption: 'none', retention: 'persistent' },
  { key: 'aiCrossModuleRetrievalPolicyV1', owner: 'multica', kind: 'preferences', backend: 'chrome-storage', sync: 'never', encryption: 'none', retention: 'persistent' },
  { key: 'aiCrossModuleRetrievalAuthRevV1', owner: 'multica', kind: 'preferences', backend: 'chrome-storage', sync: 'never', encryption: 'none', retention: 'persistent' },
  { key: 'diagnosticsPrefsV1', owner: 'diagnostics', kind: 'preferences', backend: 'chrome-storage', sync: 'never', encryption: 'none', retention: 'persistent' },
  { key: 'logicweaver_installed_dock_modules', owner: 'market', kind: 'preferences', backend: 'chrome-storage', sync: 'local-only', encryption: 'none', retention: 'persistent' },
  { key: 'workspaceWindowLayoutV1', owner: 'workspace', kind: 'preferences', backend: 'chrome-storage', sync: 'local-only', encryption: 'none', retention: 'persistent' },
  { key: 'officeActiveDocumentV1', owner: 'office', kind: 'preferences', backend: 'chrome-storage', sync: 'never', encryption: 'none', retention: 'persistent' },
  { key: 'documentVersionHistoryV1', owner: 'office', kind: 'cache', backend: 'chrome-storage', sync: 'never', encryption: 'none', retention: 'lru' },
  { key: 'heroBackground', owner: 'wallpaper', kind: 'binary-asset', backend: 'chrome-storage', sync: 'user-data', encryption: 'optional', retention: 'persistent' },
  { key: 'heroBackgroundHistory', owner: 'wallpaper', kind: 'binary-asset', backend: 'chrome-storage', sync: 'user-data', encryption: 'optional', retention: 'lru' },
  { key: 'stickerLibraryIndexV1', owner: 'stickers', kind: 'binary-asset', backend: 'indexeddb', sync: 'local-only', encryption: 'none', retention: 'persistent' },
  { key: 'byokConfigV1', owner: 'multica', kind: 'secure', backend: 'chrome-storage', sync: 'never', encryption: 'required', retention: 'persistent' },
  { key: 'webdavConfig', owner: 'sync', kind: 'secure', backend: 'chrome-storage', sync: 'never', encryption: 'required', retention: 'persistent' },
  { key: 'webdavConfigV1', owner: 'sync', kind: 'secure', backend: 'chrome-storage', sync: 'never', encryption: 'required', retention: 'persistent' },
  { key: 'webdavProfilesV1', owner: 'sync', kind: 'secure', backend: 'chrome-storage', sync: 'never', encryption: 'required', retention: 'persistent' },
  { key: 'webdavVaultV1', owner: 'sync', kind: 'secure', backend: 'chrome-storage', sync: 'never', encryption: 'required', retention: 'persistent' },
  { key: 'biliProfileCacheV1', owner: 'daily-bilibili', kind: 'cache', backend: 'chrome-storage', sync: 'never', encryption: 'none', retention: 'ttl' },
  { key: 'biliMessageUserCacheV1', owner: 'daily-bilibili', kind: 'cache', backend: 'chrome-storage', sync: 'never', encryption: 'none', retention: 'ttl' },
  { key: 'githubKnownReleaseVersionsV1', owner: 'card-github', kind: 'cache', backend: 'chrome-storage', sync: 'never', encryption: 'none', retention: 'ttl' },
  { key: 'ghStarredCache', owner: 'card-github', kind: 'cache', backend: 'chrome-storage', sync: 'never', encryption: 'none', retention: 'ttl' },
  { key: 'lw_cache_', isPrefix: true, owner: 'cache', kind: 'cache', backend: 'chrome-storage', sync: 'never', encryption: 'none', retention: 'ttl' },
  { key: 'todoist_workspace_cache_', isPrefix: true, owner: 'todoist', kind: 'cache', backend: 'chrome-storage', sync: 'never', encryption: 'none', retention: 'ttl' },
  { key: 'ghStarRepoPoolV1:', isPrefix: true, owner: 'card-github', kind: 'cache', backend: 'chrome-storage', sync: 'never', encryption: 'none', retention: 'ttl' },
  { key: 'ghLocalStarGroupsV1:', isPrefix: true, owner: 'card-github', kind: 'document', backend: 'chrome-storage', sync: 'user-data', encryption: 'optional', retention: 'persistent' },
  { key: 'ghSidebarTileOrderV1:', isPrefix: true, owner: 'card-github', kind: 'preferences', backend: 'chrome-storage', sync: 'user-data', encryption: 'optional', retention: 'persistent' },
  { key: 'ghFolderRepoOrderV1:', isPrefix: true, owner: 'card-github', kind: 'preferences', backend: 'chrome-storage', sync: 'user-data', encryption: 'optional', retention: 'persistent' },
  { key: 'ghFolderSizesV1:', isPrefix: true, owner: 'card-github', kind: 'preferences', backend: 'chrome-storage', sync: 'user-data', encryption: 'optional', retention: 'persistent' },
  { key: 'todoist_reminder_v2:', isPrefix: true, owner: 'todoist', kind: 'preferences', backend: 'chrome-storage', sync: 'user-data', encryption: 'optional', retention: 'persistent' },
  { key: 'workspaceWallpaper:', isPrefix: true, owner: 'wallpaper', kind: 'binary-asset', backend: 'chrome-storage', sync: 'local-only', encryption: 'none', retention: 'persistent' },
];

for (const res of BUILTIN_LOCAL_RESOURCES) {
  if (!resolveStorageResource(res.key)) {
    defineStorageResource(res);
  }
}
