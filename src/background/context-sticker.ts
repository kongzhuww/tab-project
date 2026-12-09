import { StickerLibraryRepository } from '../stickers/library-repository';
import { getStickerGroups, saveSticker } from '../stickers/sticker-db';
import { cloneLibraryIndex, LIBRARY_CHANGE_KEY, type LibraryGroup } from '../stickers/library-index';
import { STICKER_ROOT_NAME_KEY } from '../stickers/settings-keys';
import { readStickerOriginal, writeStickerOriginal } from '../stickers/original-files';

declare const chrome: any;

export interface ContextStickerFolderOption {
  id: string;
  name: string;
  depth: number;
}

export interface SaveContextStickerOptions {
  folder?: string;
  name?: string;
}

function sanitizeContextFileName(raw: string | undefined, extension: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[<>:"/\\|?*\u0000-\u001f]+/g, '_')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, 80);
  if (!cleaned) return `图片.${extension}`;
  const lower = cleaned.toLowerCase();
  if (/\.(png|jpe?g|gif|webp|bmp|avif)$/i.test(lower)) return cleaned;
  return `${cleaned}.${extension}`;
}

function buildDirectoryFolderOptions(groups: LibraryGroup[]): ContextStickerFolderOption[] {
  const result: ContextStickerFolderOption[] = [{ id: '', name: '默认（根目录）', depth: 0 }];
  const visit = (parentId: string, depth: number) => {
    const children = groups
      .filter((g) => g.parentId === parentId)
      .sort((a, b) => a.order - b.order);
    for (const g of children) {
      result.push({ id: g.id, name: g.name, depth });
      visit(g.id, depth + 1);
    }
  };
  visit('', 1);
  return result;
}

function buildIndexedDbFolderOptions(groups: string[]): ContextStickerFolderOption[] {
  const parentOf = (p: string) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/')) : '');
  const leafOf = (p: string) => (p.includes('/') ? p.slice(p.lastIndexOf('/') + 1) : p);
  const result: ContextStickerFolderOption[] = [];
  const visit = (parent: string, depth: number) => {
    for (const g of groups) {
      if (parentOf(g) !== parent) continue;
      result.push({ id: g, name: leafOf(g), depth });
      visit(g, depth + 1);
    }
  };
  visit('', 0);
  return result.length ? result : [{ id: '默认', name: '默认', depth: 0 }];
}

/** 列出当前图库（内置 IndexedDB 或本地目录）可供右键保存的目标文件夹 */
export async function listContextStickerFolders(): Promise<ContextStickerFolderOption[]> {
  const owner = 'context-menu';
  const repository = new StickerLibraryRepository(owner);
  try {
    const root = await repository.readRoot();
    if (!root) {
      const groups = await getStickerGroups();
      return buildIndexedDbFolderOptions(groups);
    }
    const index = await repository.find(root);
    if (!index) return [{ id: '', name: '默认（根目录）', depth: 0 }];
    return buildDirectoryFolderOptions(index.groups || []);
  } catch {
    return [{ id: '默认', name: '默认', depth: 0 }];
  }
}

/** Save to the same library used by the Agent workspace, without changing its storage mode. */
export async function saveContextSticker(
  blob: Blob,
  extension: string,
  options?: SaveContextStickerOptions
): Promise<{ folderName: string }> {
  const owner = 'context-menu';
  const repository = new StickerLibraryRepository(owner);
  const root = await repository.readRoot();
  const displayFileName = sanitizeContextFileName(options?.name, extension);

  if (!root) {
    const stored = await chrome.storage.local.get([STICKER_ROOT_NAME_KEY]);
    if (stored[STICKER_ROOT_NAME_KEY]) throw new Error('请先在表情包资料库重新授权本地图库');
    let targetGroup = String(options?.folder || '').trim() || '默认';
    if (targetGroup !== '默认') {
      try {
        const groups = await getStickerGroups();
        if (!groups.includes(targetGroup)) targetGroup = '默认';
      } catch {
        targetGroup = '默认';
      }
    }
    await saveSticker(blob, displayFileName, targetGroup, owner);
    return { folderName: targetGroup };
  }
  if (await (root as any).queryPermission({ mode: 'readwrite' }) !== 'granted') {
    throw new Error('请先在表情包资料库授予本地图库写入权限');
  }
  const index = await repository.find(root);
  if (index && index.images.length >= 20000) throw new Error('表情包图库已满');
  const { fileName, handle } = await writeStickerOriginal(root, blob, extension, blob.type, () => true);
  if (index) {
    const file = await readStickerOriginal(handle);
    const next = cloneLibraryIndex(index);
    const requestedFolder = String(options?.folder || '').trim();
    const matchedGroup = requestedFolder ? next.groups.find((g) => g.id === requestedFolder || g.name === requestedFolder) : undefined;
    const targetGroupId = matchedGroup ? matchedGroup.id : '';
    const hasCustomName = Boolean(options?.name && options.name.trim());
    next.images.push({
      id: `image_${crypto.randomUUID()}`,
      path: fileName,
      name: hasCustomName ? displayFileName : fileName,
      customName: hasCustomName ? true : undefined,
      size: file.size,
      modified: file.lastModified,
      groupId: targetGroupId,
      hidden: false,
      handle
    });
    await repository.save(next);
    return { folderName: matchedGroup?.name || '根目录' };
  } else {
    await chrome.storage.local.set({ [LIBRARY_CHANGE_KEY]: `${owner}:${crypto.randomUUID()}` });
    return { folderName: '根目录' };
  }
}
