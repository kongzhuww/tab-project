import { ARTICLES_STORAGE_KEY, BACKPACK_STORAGE_KEY } from '../../backpack/constants';
import { OFFICE_DOCUMENTS_KEY } from '../../office/schema';
import type { FileCatalogEntry } from '../file-catalog';

export const RESOURCE_INDEX_KEY = 'resourceIndexV1';
export const RESOURCE_RECENT_ACCESS_KEY = 'resourceRecentAccessV1';
export const RESOURCE_FAVORITES_KEY = 'resourceFavoritesV1';
export const RESOURCE_TITLE_ONLY_KEY = 'resourceIndexTitleOnlyV1';
export const RESOURCE_INDEX_SCHEMA_VERSION = 2;

export const MAX_INDEX_ENTRIES = 60_000;
export const MAX_INDEX_BYTES = 16 * 1024 * 1024;
export const MAX_RECENT_ACCESS = 400;

export type ResourceModuleId = 'article' | 'prompt' | 'book' | 'office' | 'image';
export type IndexStatus = 'uninitialized' | 'ready' | 'disabled' | 'dirty' | 'building' | 'failed';
export type IndexFreshness = 'fresh' | 'stale' | 'unavailable';
export type DuplicateTier = 'exact-content' | 'suspected-metadata';

export const ALL_RESOURCE_MODULES: readonly ResourceModuleId[] = ['article', 'prompt', 'book', 'office', 'image'];

export const MODULE_ENTRY_BUDGETS: Readonly<Record<ResourceModuleId, number>> = {
  article: 5_000,
  prompt: 10_000,
  book: 2_000,
  office: 1_000,
  image: 50_000,
};

export const MODULE_LABELS: Readonly<Record<ResourceModuleId, string>> = {
  article: '背包文章',
  prompt: '背包提示词',
  book: '书籍',
  office: '表格',
  image: '图片库',
};

export const MODULE_OWNER: Readonly<Record<ResourceModuleId, string>> = {
  article: 'backpack',
  prompt: 'backpack',
  book: '',
  office: 'office',
  image: 'backpack',
};

export interface ResourceIndexEntry extends FileCatalogEntry {
  readonly module: ResourceModuleId;
  readonly snippet: string;
  readonly tags: readonly string[];
  readonly contentHash: string;
  readonly hasVerifiedHash: boolean;
  readonly byteSize: number;
  readonly lastAccessedAt: number;
}

export interface DuplicateResourceGroup {
  readonly tier: DuplicateTier;
  readonly contentHash: string;
  readonly byteSize: number;
  readonly wastedBytes: number;
  readonly entries: readonly ResourceIndexEntry[];
}

export interface ModuleIndexMeta {
  readonly status: IndexStatus;
  readonly freshness: IndexFreshness;
  readonly sourceRevision: string;
  readonly indexedRevision: string;
  readonly entryCount: number;
  readonly updatedAt: number;
  readonly lastError?: string;
}

export interface ResourceIndexSnapshot {
  readonly schemaVersion: number;
  readonly snapshotRevision: number;
  readonly updatedAt: number;
  readonly titleOnlyMode?: boolean;
  readonly byModule: Readonly<Record<ResourceModuleId, readonly ResourceIndexEntry[]>>;
  readonly moduleMeta: Readonly<Record<ResourceModuleId, ModuleIndexMeta>>;
}

export interface ResourceIndexCollectResult {
  readonly entries: readonly ResourceIndexEntry[];
  readonly errors: readonly string[];
  readonly freshness: IndexFreshness;
  readonly moduleFreshness: Readonly<Record<ResourceModuleId, IndexFreshness>>;
  readonly snapshotRevision: number;
  readonly indexedAt: number;
  readonly truncated: boolean;
  readonly truncatedModules: readonly ResourceModuleId[];
  readonly persisted: boolean;
  readonly persistWarning?: string;
}

export interface ResourceIndexStats {
  readonly totalEntries: number;
  readonly byModule: Readonly<Record<ResourceModuleId, number>>;
  readonly moduleMeta: Readonly<Record<ResourceModuleId, ModuleIndexMeta>>;
  readonly duplicateGroupCount: number;
  readonly exactDuplicateGroupCount: number;
  readonly suspectedDuplicateGroupCount: number;
  readonly wastedDuplicateBytes: number;
  readonly lastBuiltAt: number;
  readonly snapshotRevision: number;
  readonly dirtyModules: readonly ResourceModuleId[];
  readonly indexHits: number;
  readonly indexRebuilds: number;
  readonly recentAccessCount: number;
  readonly titleOnlyMode: boolean;
}

export interface ResourceIndexQueryOptions {
  readonly query?: string;
  readonly module?: string;
  readonly duplicatesOnly?: boolean;
  readonly sortBy?: 'updatedAt' | 'title' | 'lastAccessedAt';
  readonly sortOrder?: 'asc' | 'desc';
}

export interface ResourceSourceSpec {
  readonly module: ResourceModuleId;
  readonly key: string;
  readonly label: string;
  readonly owner: string;
}

export const RESOURCE_SOURCES: readonly ResourceSourceSpec[] = [
  { module: 'article', key: ARTICLES_STORAGE_KEY, label: '背包文章', owner: 'backpack' },
  { module: 'prompt', key: BACKPACK_STORAGE_KEY, label: '背包提示词', owner: 'backpack' },
  { module: 'book', key: 'bookmarkBooksV1', label: '书籍', owner: '' },
  { module: 'office', key: OFFICE_DOCUMENTS_KEY, label: '表格', owner: 'office' },
];
