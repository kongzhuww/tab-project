export type BookmarkFolderSize = 'small' | 'large';

export const BOOKMARK_FOLDER_SIZE_PREFIX = 'bookmarkBoardFolderSize:';

export interface BookmarkFolderSizeStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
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
 * 1. 优先读取 localStorage 中已明确保存的 `bookmarkBoardFolderSize:<id>`（'large' | 'small'）
 * 2. 若未单独保存过，则继承原「常用网站」同名文件夹在 `quickLinkGroupSizes` 中的大文件夹配置
 */
export function resolveBookmarkFolderSizes(
  folders: Iterable<readonly [string, { title: string }]>,
  storage: Pick<BookmarkFolderSizeStorage, 'getItem'> | null | undefined,
  quickLinkGroupSizes?: Record<string, unknown> | null,
): Record<string, BookmarkFolderSize> {
  const next: Record<string, BookmarkFolderSize> = {};
  for (const [id, folder] of folders) {
    const saved = readStoredBookmarkFolderSize(storage, id);
    if (saved === 'large') {
      next[id] = 'large';
    } else if (saved === null && quickLinkGroupSizes?.[folder.title] === 'large') {
      next[id] = 'large';
    }
  }
  return next;
}
