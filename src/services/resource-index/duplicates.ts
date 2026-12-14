import type { DuplicateResourceGroup, ResourceIndexEntry } from './types';

export function findDuplicateResourceGroups(entries: readonly ResourceIndexEntry[]): readonly DuplicateResourceGroup[] {
  const exactGroups = new Map<string, ResourceIndexEntry[]>();
  const suspectedGroups = new Map<string, ResourceIndexEntry[]>();

  for (const entry of entries) {
    if (!entry.contentHash || entry.byteSize <= 0) continue;
    const bucket = entry.hasVerifiedHash ? exactGroups : suspectedGroups;
    const list = bucket.get(entry.contentHash);
    if (list) list.push(entry);
    else bucket.set(entry.contentHash, [entry]);
  }

  const result: DuplicateResourceGroup[] = [];
  for (const [contentHash, list] of exactGroups.entries()) {
    if (list.length < 2) continue;
    const byteSize = list[0].byteSize;
    result.push(
      Object.freeze({
        tier: 'exact-content',
        contentHash,
        byteSize,
        wastedBytes: byteSize * (list.length - 1),
        entries: Object.freeze([...list]),
      })
    );
  }
  for (const [contentHash, list] of suspectedGroups.entries()) {
    if (list.length < 2) continue;
    const byteSize = list[0].byteSize;
    result.push(
      Object.freeze({
        tier: 'suspected-metadata',
        contentHash,
        byteSize,
        wastedBytes: 0,
        entries: Object.freeze([...list]),
      })
    );
  }

  return Object.freeze(result.sort((a, b) => b.wastedBytes - a.wastedBytes || b.entries.length - a.entries.length));
}
