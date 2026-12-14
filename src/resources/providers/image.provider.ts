import { imageKeys, imageMetadata, type ImageCatalogEntry } from '../../file-center/images';
import type { ResourceProvider, ResourceProviderMetadata } from '../../sdk/resource-provider';
import {
  getAuthoritativeRevisionKey,
  readAuthoritativeRevisionValue,
} from '../../services/resource-source-revisions';
import { getStickerDb } from '../../stickers/sticker-db';
import { sha256OrFallback } from './article.provider';

const HASH_BATCH_SIZE = 200;

async function readStickerCountQuick(): Promise<number> {
  if (typeof indexedDB === 'undefined') return -1;
  try {
    const db = await getStickerDb();
    return await new Promise<number>((resolve) => {
      const tx = db.transaction('stickers', 'readonly');
      const req = tx.objectStore('stickers').count();
      req.onsuccess = () => resolve(typeof req.result === 'number' ? req.result : -1);
      req.onerror = tx.onabort = () => resolve(-1);
    });
  } catch {
    return -1;
  }
}

export function createImageResourceProvider(
  customReadImages?: (signal: AbortSignal) => Promise<readonly ImageCatalogEntry[]>
): ResourceProvider {
  return {
    id: 'image',
    label: '图片',
    ownerModule: 'backpack',
    storageKeys: [...imageKeys, 'imageLibraryV1', getAuthoritativeRevisionKey('image')],
    async getRevision(read) {
      if (customReadImages) {
        const authRev = await readAuthoritativeRevisionValue(read, 'image');
        return authRev !== null ? `auth:${authRev}` : 'custom:0';
      }
      const [view, rootName, authRev] = await Promise.all([
        read(imageKeys[1]).catch(() => ''),
        read(imageKeys[0]).catch(() => ''),
        readAuthoritativeRevisionValue(read, 'image'),
      ]);
      if (authRev !== null) {
        return `auth:${authRev}:${String(view || '')}:${String(rootName || '')}`;
      }
      const idbCount = await readStickerCountQuick();
      return `fallback:${String(view || '')}:${String(rootName || '')}:${idbCount}`;
    },
    async listMetadata({ read, signal, includeSnippet }): Promise<readonly ResourceProviderMetadata[]> {
      if (!customReadImages && typeof indexedDB === 'undefined') {
        if (await read(imageKeys[1]) !== 'internal' && (await read(imageKeys[0]))) {
          throw new Error('图库目录不可用');
        }
        return [];
      }
      const images = customReadImages
        ? await customReadImages(signal)
        : await imageMetadata(read, signal);
      signal.throwIfAborted();
      const results: ResourceProviderMetadata[] = [];
      for (let i = 0; i < images.length; i++) {
        const img = images[i] as ImageCatalogEntry;
        const title = String(img.title || '未命名图片');
        const hasVerifiedHash = Boolean(img.hasVerifiedHash && img.contentHash);
        const contentHash = hasVerifiedHash
          ? String(img.contentHash)
          : await sha256OrFallback(`image-meta\0${title}\0${img.updatedAt || 0}\0${img.byteSize || 0}`);
        results.push({
          module: 'image',
          id: img.id,
          title,
          updatedAt: Number(img.updatedAt || 0),
          snippet: includeSnippet ? '图片库条目' : '',
          tags: [],
          contentHash,
          hasVerifiedHash,
          byteSize: Number(img.byteSize || title.length || 1),
        });
        if ((i + 1) % HASH_BATCH_SIZE === 0) {
          await new Promise<void>((r) => setTimeout(r, 0));
          signal.throwIfAborted();
        }
      }
      return results;
    },
  };
}

export const imageResourceProvider: ResourceProvider = createImageResourceProvider();
