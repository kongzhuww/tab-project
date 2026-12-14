import { FILE_CATALOG_MAX_QUERY_LENGTH } from '../file-catalog';
import { findDuplicateResourceGroups } from './duplicates';
import type { ResourceIndexEntry, ResourceIndexQueryOptions } from './types';

export function queryResourceIndex(
  entries: readonly ResourceIndexEntry[],
  options: ResourceIndexQueryOptions = {}
): readonly ResourceIndexEntry[] {
  const query = typeof options.query === 'string'
    ? options.query.trim().slice(0, FILE_CATALOG_MAX_QUERY_LENGTH).toLowerCase()
    : '';
  const moduleFilter = typeof options.module === 'string' && options.module ? options.module : '';
  let list = [...entries];

  if (options.duplicatesOnly) {
    const dupHashes = new Set<string>();
    for (const g of findDuplicateResourceGroups(list)) dupHashes.add(g.contentHash);
    list = list.filter((e) => e.contentHash && dupHashes.has(e.contentHash));
  }

  const filtered = list.filter((entry) => {
    if (moduleFilter && entry.module !== moduleFilter) return false;
    if (!query) return true;
    if (entry.title.toLowerCase().includes(query)) return true;
    if (entry.snippet && entry.snippet.toLowerCase().includes(query)) return true;
    if (entry.tags.some((t) => t.toLowerCase().includes(query))) return true;
    return false;
  });

  const sortBy = options.sortBy ?? 'updatedAt';
  const sortOrder = options.sortOrder ?? (sortBy === 'title' ? 'asc' : 'desc');
  const dir = sortOrder === 'asc' ? 1 : -1;

  return Object.freeze(
    filtered.sort((a, b) => {
      if (sortBy === 'title') {
        const cmp = a.title.localeCompare(b.title);
        return cmp === 0 ? 0 : cmp * dir;
      }
      if (sortBy === 'lastAccessedAt') {
        const cmp = a.lastAccessedAt - b.lastAccessedAt;
        return cmp !== 0 ? cmp * dir : b.updatedAt - a.updatedAt;
      }
      const cmp = a.updatedAt - b.updatedAt;
      return cmp === 0 ? 0 : cmp * dir;
    })
  );
}
