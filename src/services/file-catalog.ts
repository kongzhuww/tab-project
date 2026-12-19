import { hasExtensionLocalStorage, readExtensionStorage } from '../core/storage-repo';
import { OFFICE_DOCUMENTS_KEY } from '../office/schema';

export const FILE_CATALOG_MAX_QUERY_LENGTH = 120;
const INSTALLED_DOCK_MODULES_KEY = 'logicweaver_installed_dock_modules';
const OFFICE_MODULE_ID = 'office';

export interface FileCatalogEntry {
  readonly module: string;
  readonly id: string;
  readonly title: string;
  readonly updatedAt: number;
}

export interface FileCatalogSource {
  readonly module: string;
  list(signal?: AbortSignal): Promise<readonly FileCatalogEntry[]> | readonly FileCatalogEntry[];
}

export interface FileCatalogQuery {
  readonly query?: string;
  readonly module?: string;
  readonly sortBy?: 'updatedAt' | 'title';
  readonly sortOrder?: 'asc' | 'desc';
}

export interface OfficeCatalogRecord {
  readonly id: string;
  readonly name: string;
  readonly updatedAt: number;
}

export interface OfficeCatalogSourceOptions {
  readonly isEnabled?: (signal?: AbortSignal) => Promise<boolean> | boolean;
  readonly loadDocuments?: (signal?: AbortSignal) => Promise<readonly OfficeCatalogRecord[]> | readonly OfficeCatalogRecord[];
}

function projectEntry(raw: Partial<FileCatalogEntry> | null | undefined, fallbackModule?: string): FileCatalogEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const module = typeof raw.module === 'string' && raw.module.trim() ? raw.module.trim() : fallbackModule?.trim() || '';
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : '';
  if (!module || !id) return null;
  const title = typeof raw.title === 'string' ? raw.title : '';
  const updatedAt = typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt) && raw.updatedAt >= 0 ? raw.updatedAt : 0;
  return Object.freeze({ module, id, title, updatedAt });
}

/** Deduplicate by `(module, id)`, filter by module/title, and stably sort metadata entries without copying bodies. */
export function queryFileCatalog(entries: readonly FileCatalogEntry[], options: FileCatalogQuery = {}): readonly FileCatalogEntry[] {
  const deduped = new Map<string, Map<string, { entry: FileCatalogEntry; order: number }>>();
  let order = 0;

  for (const raw of entries) {
    const entry = projectEntry(raw);
    if (!entry) continue;
    let byId = deduped.get(entry.module);
    if (!byId) {
      byId = new Map();
      deduped.set(entry.module, byId);
    }
    const existing = byId.get(entry.id);
    if (!existing) {
      byId.set(entry.id, { entry, order: order++ });
    } else if (entry.updatedAt > existing.entry.updatedAt) {
      byId.set(entry.id, { entry, order: existing.order });
    }
  }

  const ordered = [...deduped.values()]
    .flatMap(byId => [...byId.values()])
    .sort((a, b) => a.order - b.order)
    .map(item => item.entry);

  const moduleFilter = typeof options.module === 'string' ? options.module.trim() : '';
  const query = typeof options.query === 'string'
    ? options.query.trim().slice(0, FILE_CATALOG_MAX_QUERY_LENGTH).toLowerCase()
    : '';

  const filtered = ordered.filter(entry => {
    if (moduleFilter && entry.module !== moduleFilter) return false;
    if (query && !entry.title.toLowerCase().includes(query)) return false;
    return true;
  });

  const sortBy = options.sortBy ?? 'updatedAt';
  const sortOrder = options.sortOrder ?? (sortBy === 'title' ? 'asc' : 'desc');
  const direction = sortOrder === 'asc' ? 1 : -1;

  return Object.freeze(filtered.sort((a, b) => {
    if (sortBy === 'title') {
      const cmp = a.title.localeCompare(b.title);
      return cmp === 0 ? 0 : cmp * direction;
    }
    const cmp = a.updatedAt - b.updatedAt;
    return cmp === 0 ? 0 : cmp * direction;
  }));
}

/** Read-only catalog facade over injected module sources; exposes no mutation, delete, or move operations. */
export function createFileCatalog(sources: readonly FileCatalogSource[]) {
  for (const source of sources) {
    if (!source || typeof source.module !== 'string' || !source.module.trim()) {
      throw new Error('文件目录数据源缺少有效模块标识');
    }
  }

  return Object.freeze({
    async list(options: FileCatalogQuery = {}, signal?: AbortSignal): Promise<readonly FileCatalogEntry[]> {
      signal?.throwIfAborted();
      const moduleFilter = typeof options.module === 'string' ? options.module.trim() : '';
      const activeSources = moduleFilter
        ? sources.filter(source => source.module === moduleFilter)
        : sources;

      const collected: FileCatalogEntry[] = [];
      for (const source of activeSources) {
        signal?.throwIfAborted();
        const items = await source.list(signal);
        signal?.throwIfAborted();
        for (const item of items) {
          const entry = projectEntry(item, source.module);
          if (entry && entry.module === source.module) collected.push(entry);
        }
      }
      return queryFileCatalog(collected, options);
    }
  });
}

async function defaultIsOfficeEnabled(): Promise<boolean> {
  if (!hasExtensionLocalStorage()) return false;
  const stored = await readExtensionStorage(INSTALLED_DOCK_MODULES_KEY);
  const installed = stored[INSTALLED_DOCK_MODULES_KEY];
  return Array.isArray(installed) && installed.includes(OFFICE_MODULE_ID);
}

async function defaultLoadOfficeDocuments(): Promise<readonly OfficeCatalogRecord[]> {
  if (!hasExtensionLocalStorage()) return [];
  const stored = await readExtensionStorage(OFFICE_DOCUMENTS_KEY);
  const raw = stored[OFFICE_DOCUMENTS_KEY];
  if (!Array.isArray(raw)) return [];
  const records: OfficeCatalogRecord[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Record<string, unknown>;
    if (typeof candidate.id !== 'string' || typeof candidate.name !== 'string' || typeof candidate.updatedAt !== 'number') continue;
    records.push({ id: candidate.id, name: candidate.name, updatedAt: candidate.updatedAt });
  }
  return records;
}

/** Read-only metadata adapter for office documents; respects opt-in module enablement and never loads workbook bodies or editor runtime. */
export function createOfficeFileCatalogSource(options: OfficeCatalogSourceOptions = {}): FileCatalogSource {
  const isEnabled = options.isEnabled ?? defaultIsOfficeEnabled;
  const loadDocuments = options.loadDocuments ?? defaultLoadOfficeDocuments;

  return Object.freeze({
    module: OFFICE_MODULE_ID,
    async list(signal?: AbortSignal): Promise<readonly FileCatalogEntry[]> {
      signal?.throwIfAborted();
      if (!(await isEnabled(signal))) return Object.freeze([]);
      signal?.throwIfAborted();
      const docs = await loadDocuments(signal);
      signal?.throwIfAborted();
      const entries: FileCatalogEntry[] = [];
      for (const doc of docs) {
        const entry = projectEntry({
          module: OFFICE_MODULE_ID,
          id: doc.id,
          title: doc.name,
          updatedAt: doc.updatedAt
        });
        if (entry) entries.push(entry);
      }
      return Object.freeze(entries);
    }
  });
}

/** Version 1 read-only prototype: registers only the office documents metadata list. */
export function createDefaultOfficeFileCatalog(options: OfficeCatalogSourceOptions = {}) {
  return createFileCatalog([createOfficeFileCatalogSource(options)]);
}
