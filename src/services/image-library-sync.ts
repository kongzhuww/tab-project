import { readExtensionStorage, writeExtensionStorage, hasExtensionLocalStorage } from '../core/storage-repo';
import { StickerLibraryRepository } from '../stickers/library-repository';
import { groupPaths } from '../stickers/library-index';
import type { StickerRecord, StickerGroupRecord } from '../stickers/sticker-db';
import { detectStickerImageType } from '../stickers/image-transfer';
import { validateImageLibrarySnapshot, MAX_SYNC_IMAGE_BYTES, type ImageLibraryEntry, type ImageLibrarySnapshot } from './image-library-schema';
export { validateImageLibrarySnapshot, type ImageLibrarySnapshot } from './image-library-schema';

export const IMAGE_LIBRARY_SYNC_KEY = 'imageLibraryV1';
export const IMAGE_LIBRARY_ENABLED_KEY = 'webdavImageLibrarySyncEnabledV1';
export const IMAGE_LIBRARY_VIEW_KEY = 'stickerLibraryViewV1';
export async function isImageLibrarySyncEnabled(): Promise<boolean> {
  if (!hasExtensionLocalStorage()) return false;
  return (await readExtensionStorage(IMAGE_LIBRARY_ENABLED_KEY))[IMAGE_LIBRARY_ENABLED_KEY] === true;
}
export async function setImageLibrarySyncEnabled(enabled: boolean): Promise<void> {
  await writeExtensionStorage({ [IMAGE_LIBRARY_ENABLED_KEY]: enabled });
}
export async function imageDigest(blob: Blob): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2, '0')).join('');
}
async function readInternalLibrary(): Promise<{ groups: StickerGroupRecord[]; images: StickerRecord[] }> {
  const { getStickerDb } = await import('../stickers/sticker-db');
  const db = await getStickerDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['groups', 'stickers'], 'readonly');
    const groups = tx.objectStore('groups').getAll(), images = tx.objectStore('stickers').getAll();
    tx.oncomplete = () => resolve({ groups: groups.result, images: images.result });
    tx.onerror = tx.onabort = () => reject(new Error('内部图库读取失败，未上传空图库'));
  });
}
/** Only the selected, already indexed library; never recursively scans arbitrary folders or requests permission. */
export async function captureImageLibrary(): Promise<{ snapshot: ImageLibrarySnapshot; blobs: Map<string, Blob> }> {
  const settings = await readExtensionStorage([IMAGE_LIBRARY_VIEW_KEY, 'stickerRootFolderName']);
  const repository = new StickerLibraryRepository('webdav-snapshot');
  const root = settings[IMAGE_LIBRARY_VIEW_KEY] === 'internal' ? null : await repository.readRoot();
  const blobs = new Map<string, Blob>();
  const images: ImageLibraryEntry[] = [];
  let groups: ImageLibrarySnapshot['groups'];
  const add = async (entry: Omit<ImageLibraryEntry, 'hash' | 'mimeType' | 'size'>, blob: Blob) => {
    if (blob.size > MAX_SYNC_IMAGE_BYTES) throw new Error('图片超过单张 14 MB 同步限制，未生成不完整备份');
    const [, mimeType] = await detectStickerImageType(blob);
    const hash = await imageDigest(blob);
    images.push({ ...entry, hash, mimeType, size: blob.size });
    blobs.set(hash, blob);
  };
  if (root) {
    if (await (root as any).queryPermission({ mode: 'read' }) !== 'granted') throw new Error('图片库未授权读取，请先打开本地图库重新授权；未上传空图库');
    const index = await repository.find(root);
    if (!index) throw new Error('图片库尚未建立索引，请先打开图库；未上传空图库');
    const labels = new Map(index.groups.map(group => [group.id, group.name]));
    const paths = new Map([...groupPaths(index)].map(([id, path]) => [id, path.split('/').map(part => labels.get(part) || part).join('/')]));
    const folderNames = new Set(paths.values());
    let rootGroup = '默认';
    if (folderNames.has(rootGroup)) {
      rootGroup = '（根目录图片）';
      while (folderNames.has(rootGroup)) rootGroup += '_';
    }
    groups = [{ name: rootGroup, order: -1, createdAt: 0 }, ...index.groups.map(g => ({ name: paths.get(g.id) || g.name, order: g.order, createdAt: 0 }))];
    for (const image of index.images) {
      if (image.hidden) continue;
      if (!image.handle) throw new Error('图片原文件句柄缺失，未生成不完整备份');
      await add({ id: `dir:${index.id}:${image.id}`, name: image.name, group: paths.get(image.groupId) || rootGroup, createdAt: image.modified || 0 }, await image.handle.getFile());
    }
  } else {
    if (settings[IMAGE_LIBRARY_VIEW_KEY] !== 'internal' && settings.stickerRootFolderName) throw new Error('本机图库目录需要重新授权，未替换为内置空图库');
    const data = await readInternalLibrary();
    groups = data.groups;
    const names = new Set(groups.map(g => g.name));
    const ensureGroup = (path: string) => {
      const parts = path.split('/');
      for (let n = 1; n <= parts.length; n++) {
        const name = parts.slice(0, n).join('/');
        if (!names.has(name)) { groups.push({ name, order: groups.length, createdAt: 0 }); names.add(name); }
      }
    };
    ensureGroup('默认');
    for (const image of data.images) {
      ensureGroup(image.group || '默认');
      await add({ id: image.id, name: image.name, group: image.group || '默认', createdAt: image.createdAt }, image.blob);
    }
  }
  groups.sort((a, b) => a.order - b.order || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  images.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  return { snapshot: validateImageLibrarySnapshot({ version: 1, groups, images }), blobs };
}

let assetDb: Promise<IDBDatabase> | undefined;
async function assets(): Promise<IDBDatabase> {
  if (!assetDb) assetDb = new Promise((resolve, reject) => {
    const request = indexedDB.open('tab_project_sync_assets_v1', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('blobs');
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => { db.close(); assetDb = undefined; };
      resolve(db);
    };
    request.onerror = request.onblocked = () => { assetDb = undefined; reject(new Error('同步附件缓存不可用')); };
  });
  return assetDb;
}
export async function getImageAsset(hash: string): Promise<Blob | undefined> {
  const db = await assets();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('blobs', 'readonly'), req = tx.objectStore('blobs').get(hash);
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = tx.onabort = () => reject(new Error('附件读取失败'));
  });
}
export async function putImageAsset(hash: string, blob: Blob): Promise<void> {
  if (await imageDigest(blob) !== hash) throw new Error('图片附件哈希不匹配');
  const db = await assets();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction('blobs', 'readwrite'); tx.objectStore('blobs').put(blob, hash);
    tx.oncomplete = () => resolve(); tx.onerror = tx.onabort = () => reject(new Error('附件缓存空间不足或写入失败'));
  });
}
export async function prepareImageLibraryRestore(raw: unknown): Promise<() => Promise<void>> {
  const snapshot = validateImageLibrarySnapshot(raw);
  const before = await readInternalLibrary();
  const signature = (data: { groups: StickerGroupRecord[]; images: StickerRecord[] }) => JSON.stringify({
    groups: [...data.groups].sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
    images: data.images.map(({ blob: _blob, ...meta }) => meta).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
  });
  const expected = signature(before);
  const rows: StickerRecord[] = [];
  for (const i of snapshot.images) {
    const blob = await getImageAsset(i.hash);
    if (!blob || blob.size !== i.size || await imageDigest(blob) !== i.hash) throw new Error('图片原图附件缺失或损坏，请通过 WebDAV 完整下载；JSON 索引不能单独恢复原图');
    const [, detectedMime] = await detectStickerImageType(blob);
    if (detectedMime !== i.mimeType) throw new Error('图片附件格式与索引不符');
    rows.push({ id: i.id, name: i.name, group: i.group, size: i.size, mimeType: i.mimeType, createdAt: i.createdAt, syncHash: i.hash, blob: new Blob([blob], { type: i.mimeType }) });
  }
  return async () => {
    const { getStickerDb } = await import('../stickers/sticker-db');
    const db = await getStickerDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(['groups', 'stickers'], 'readwrite');
      const groups = tx.objectStore('groups'), images = tx.objectStore('stickers');
      const currentGroups = groups.getAll(), currentImages = images.getAll();
      let ready = 0;
      let failure: Error | undefined;
      const check = () => {
        if (++ready !== 2) return;
        if (signature({ groups: currentGroups.result, images: currentImages.result }) !== expected) {
          failure = new Error('内部图库在下载期间发生变化，未覆盖新改动，请重新同步');
          tx.abort(); return;
        }
        groups.clear(); images.clear();
        for (const group of snapshot.groups) groups.put(group);
        for (const image of rows) images.put(image);
      };
      currentGroups.onsuccess = currentImages.onsuccess = check;
      tx.oncomplete = () => resolve(); tx.onerror = tx.onabort = () => reject(failure || new Error('内部图库恢复失败，事务已回滚'));
    });
    await writeExtensionStorage({ [IMAGE_LIBRARY_VIEW_KEY]: 'internal', stickerLibraryIndexRevision: `webdav:${crypto.randomUUID()}` });
  };
}
