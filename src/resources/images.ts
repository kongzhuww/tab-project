import { StickerLibraryRepository } from '../stickers/library-repository';
import { STICKER_ROOT_NAME_KEY } from '../stickers/settings-keys';
import { IMAGE_LIBRARY_VIEW_KEY } from '../services/image-library-sync';
import type { FileCatalogEntry } from '../services/file-catalog';

export interface ImageCatalogEntry extends FileCatalogEntry {
  readonly byteSize?: number;
  readonly contentHash?: string;
  readonly hasVerifiedHash?: boolean;
}

export const imageKeys = [STICKER_ROOT_NAME_KEY, IMAGE_LIBRARY_VIEW_KEY];
export async function imageMetadata(read: (key: string) => Promise<unknown>, signal: AbortSignal): Promise<ImageCatalogEntry[]> {
  const repo = new StickerLibraryRepository('resources-images');
  if (await read(IMAGE_LIBRARY_VIEW_KEY) !== 'internal') {
    const root = await repo.readRoot();
    if (root) {
      const index = await repo.find(root);
      if (!index) throw new Error('图片库尚未建立索引');
      return index.images.filter(image => !image.hidden).map(image => ({
        module: 'image',
        id: JSON.stringify([index.id, image.id]),
        title: image.name,
        updatedAt: image.modified,
        byteSize: typeof (image as { size?: number }).size === 'number' ? (image as { size?: number }).size : 0,
        contentHash: typeof (image as { sha256?: string }).sha256 === 'string' ? (image as { sha256?: string }).sha256 : '',
        hasVerifiedHash: Boolean((image as { sha256?: string }).sha256),
      }));
    }
    if (await read(STICKER_ROOT_NAME_KEY)) throw new Error('图库目录不可用');
  }
  signal.throwIfAborted();
  const { getStickerDb } = await import('../stickers/sticker-db');
  const db = await getStickerDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('stickers', 'readonly');
    const rows: ImageCatalogEntry[] = [];
    const request = tx.objectStore('stickers').openCursor();
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor || signal.aborted) return;
      const { id, name, createdAt, size, syncHash } = cursor.value;
      rows.push({
        module: 'image',
        id,
        title: name,
        updatedAt: createdAt,
        byteSize: typeof size === 'number' ? size : 0,
        contentHash: typeof syncHash === 'string' ? syncHash : '',
        hasVerifiedHash: Boolean(syncHash),
      });
      cursor.continue();
    };
    tx.oncomplete = () => signal.aborted ? reject(signal.reason) : resolve(rows);
    tx.onabort = tx.onerror = () => reject(new Error('图片库读取失败'));
  });
}
