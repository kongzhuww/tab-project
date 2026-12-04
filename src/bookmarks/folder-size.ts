export type BookmarkFolderSize = 'small' | 'large';

export const BOOKMARK_FOLDER_SIZE_PREFIX = 'bookmarkBoardFolderSize:';
export const BOOKMARK_FOLDER_SIZES_SYNC_KEY = 'bookmarkFolderSizesV1';

export interface BookmarkFolderSizeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const ROOT_PATH_PREFIX_RE = /^(?:书签栏|收藏夹栏|bookmarks bar|favorites bar|书签|bookmarks|其他书签|其他收藏夹|other bookmarks|移动设备书签|mobile bookmarks)\s*\/\s*/i;

export function normalizeBookmarkFolderSizePath(path: string | undefined): string {
  if (!path) return '';
  return path
    .split('/')
    .map(part => part.trim())
    .filter(Boolean)
    .join(' / ');
}

function stripBookmarkRootPrefix(normalizedPath: string): string {
  return normalizedPath.replace(ROOT_PATH_PREFIX_RE, '').trim();
}

function findSyncedFolderSize(
  folder: { title: string; path?: string },
  syncedFolderSizes: Record<string, unknown> | null | undefined,
): BookmarkFolderSize | null {
  if (!syncedFolderSizes || typeof syncedFolderSizes !== 'object') return null;
  const fullPath = normalizeBookmarkFolderSizePath(folder.path);
  if (fullPath) {
    const exact = syncedFolderSizes[fullPath];
    if (exact === 'large' || exact === 'small') return exact;
    const strippedTarget = stripBookmarkRootPrefix(fullPath).toLowerCase();
    for (const [key, val] of Object.entries(syncedFolderSizes)) {
      if (val !== 'large' && val !== 'small') continue;
      const normKey = normalizeBookmarkFolderSizePath(key);
      if (normKey === fullPath) return val;
      if (strippedTarget && stripBookmarkRootPrefix(normKey).toLowerCase() === strippedTarget) return val;
    }
  }
  return null;
}

export function updateSyncedBookmarkFolderSizes(
  current: Record<string, unknown> | null | undefined,
  folderPath: string,
  size: BookmarkFolderSize,
): Record<string, BookmarkFolderSize> {
  const next: Record<string, BookmarkFolderSize> = {};
  if (current && typeof current === 'object') {
    for (const [key, val] of Object.entries(current)) {
      const norm = normalizeBookmarkFolderSizePath(key);
      if (norm && (val === 'large' || val === 'small')) next[norm] = val;
    }
  }
  const target = normalizeBookmarkFolderSizePath(folderPath);
  if (target) {
    if (size === 'large') next[target] = 'large';
    else delete next[target];
  }
  return next;
}

export function readStoredBookmarkFolderSize(
  storage: Pick<BookmarkFolderSizeStorage, 'getItem'> | null | undefined,
  folderId: string,
): BookmarkFolderSize | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(`${BOOKMARK_FOLDER_SIZE_PREFIX}${folderId}`);
    if (raw === 'large' || raw === 'small') return raw;
  } catch {}
  return null;
}

export function writeBookmarkFolderSize(
  storage: Pick<BookmarkFolderSizeStorage, 'setItem'> | null | undefined,
  folderId: string,
  size: BookmarkFolderSize,
): void {
  if (!storage) throw new Error('Storage unavailable');
  storage.setItem(`${BOOKMARK_FOLDER_SIZE_PREFIX}${folderId}`, size);
}

/**
 * 解析每个书签文件夹的显示尺寸：
 * 1. 优先读取 localStorage 中本机已明确保存的 `bookmarkBoardFolderSize:<id>`（'large' | 'small'）
 * 2. 其次读取可跨端同步的 `bookmarkFolderSizesV1`（按完整/去根路径匹配）
 * 3. 若均未记录，则继承原「常用网站」同名文件夹在 `quickLinkGroupSizes` 中的大文件夹配置
 */
export function resolveBookmarkFolderSizes(
  folders: Iterable<readonly [string, { title: string; path?: string }]>,
  storage: Pick<BookmarkFolderSizeStorage, 'getItem'> | null | undefined,
  quickLinkGroupSizes?: Record<string, unknown> | null,
  syncedFolderSizes?: Record<string, unknown> | null,
): Record<string, BookmarkFolderSize> {
  const next: Record<string, BookmarkFolderSize> = {};
  for (const [id, folder] of folders) {
    const saved = readStoredBookmarkFolderSize(storage, id);
    if (saved === 'large') {
      next[id] = 'large';
      continue;
    }
    if (saved === 'small') continue;

    const synced = findSyncedFolderSize(folder, syncedFolderSizes);
    if (synced === 'large') {
      next[id] = 'large';
      continue;
    }
    if (synced === 'small') continue;

    if (quickLinkGroupSizes?.[folder.title] === 'large') {
      next[id] = 'large';
    }
  }
  return next;
}
