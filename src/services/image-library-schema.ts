/** Portable data only: no DOM, filesystem handles, browser credentials or transient URLs. */
export const MAX_SYNC_IMAGE_BYTES = 14 * 1024 * 1024;
export interface ImageLibraryEntry {
  id: string; name: string; group: string; hash: string; size: number; mimeType: string; createdAt: number;
}
export interface ImageLibrarySnapshot {
  version: 1;
  groups: Array<{ name: string; order: number; createdAt: number }>;
  images: ImageLibraryEntry[];
}
const safePath = (path: unknown): path is string => typeof path === 'string' && path.length <= 4096 &&
  path.split('/').every(part => part && part !== '.' && part !== '..' && !/[\\\u0000-\u001f]/.test(part));
export function validateImageLibrarySnapshot(raw: unknown): ImageLibrarySnapshot {
  const s = raw as ImageLibrarySnapshot;
  if (!s || s.version !== 1 || !Array.isArray(s.groups) || !Array.isArray(s.images) || s.images.length > 50000 || s.groups.length > 10000) throw new Error('图片库索引格式无效，未恢复');
  const names = new Set<string>();
  for (const g of s.groups) {
    if (!g || !safePath(g.name) || names.has(g.name) || !Number.isFinite(g.order) || !Number.isFinite(g.createdAt)) throw new Error('图片库文件夹无效或重复');
    names.add(g.name);
  }
  for (const path of names) {
    if (path.includes('/') && !names.has(path.slice(0, path.lastIndexOf('/')))) throw new Error('图片库缺少父文件夹');
  }
  const ids = new Set<string>();
  const hashes = new Map<string, number>();
  for (const i of s.images) {
    if (!i || typeof i.id !== 'string' || !i.id || i.id.length > 16384 || ids.has(i.id) || typeof i.name !== 'string' || !i.name || i.name.length > 1024 ||
      !names.has(i.group) || !/^[a-f0-9]{64}$/.test(i.hash) || !Number.isSafeInteger(i.size) || i.size <= 0 || i.size > MAX_SYNC_IMAGE_BYTES ||
      (hashes.has(i.hash) && hashes.get(i.hash) !== i.size) ||
      typeof i.mimeType !== 'string' || !/^image\/[a-z0-9.+-]+$/.test(i.mimeType) || !Number.isFinite(i.createdAt)) throw new Error('图片库条目无效、重复或超过 14 MB；未同步不完整图库');
    ids.add(i.id); hashes.set(i.hash, i.size);
  }
  return JSON.parse(JSON.stringify(s));
}
