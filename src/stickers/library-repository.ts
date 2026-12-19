import { STICKER_DB_NAME, STICKER_ROOT_REVISION_KEY } from "./settings-keys";
import { readFolderLayout, projectFolderTree } from "./folder-layout";
import { loadLibraryIndex, reconcileLibraryIndex, findLibraryIndex, saveLibraryIndex, cloneLibraryIndex, type LibraryIndex } from "./library-index";
import type { StickerDirectoryNode } from "./sticker-types";
declare const chrome: any;

let sharedDbPromise: Promise<IDBDatabase> | null = null;
let sharedDbInstance: IDBDatabase | null = null;

function clearRequestHandlers(request: IDBOpenDBRequest): void {
  request.onblocked = null;
  request.onerror = null;
  request.onupgradeneeded = null;
  request.onsuccess = null;
}

/**
 * 共享受控打开 logicweaver-sticker-files-v1 数据库：
 * 合并并发打开请求，跨 Repository 实例复用同一连接，避免重复注册监听器与泄漏连接。
 */
export function openStickerLibraryDb(): Promise<IDBDatabase> {
  if (sharedDbInstance) return Promise.resolve(sharedDbInstance);
  if (sharedDbPromise) return sharedDbPromise;

  const pending = new Promise<IDBDatabase>((resolve, reject) => {
    let finished = false;
    const request = indexedDB.open(STICKER_DB_NAME, 1);

    const fail = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      clearRequestHandlers(request);
      if (sharedDbPromise === pending) sharedDbPromise = null;
      sharedDbInstance = null;
      reject(new Error("图库句柄数据库暂不可用，请关闭占用页面后重读；未重置数据"));
    };

    const timer = setTimeout(fail, 15000);
    request.onblocked = request.onerror = fail;
    request.onupgradeneeded = () => {
      if (finished) {
        request.transaction?.abort();
        return;
      }
      if (!request.result.objectStoreNames.contains("handles")) {
        request.result.createObjectStore("handles");
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      clearRequestHandlers(request);
      if (finished) {
        db.close();
        return;
      }
      finished = true;
      clearTimeout(timer);
      sharedDbInstance = db;

      const release = () => {
        if (sharedDbInstance === db) sharedDbInstance = null;
        if (sharedDbPromise === pending) sharedDbPromise = null;
        db.onversionchange = null;
        db.onclose = null;
      };
      db.onversionchange = () => {
        release();
        db.close();
      };
      db.onclose = release;
      resolve(db);
    };
  });

  sharedDbPromise = pending;
  return pending;
}

/**
 * 显式关闭并释放共享数据库连接（主要用于测试或生命周期清理）。
 */
export function closeStickerLibraryDb(): void {
  const db = sharedDbInstance;
  sharedDbInstance = null;
  sharedDbPromise = null;
  if (db) {
    db.onversionchange = null;
    db.onclose = null;
    try {
      db.close();
    } catch {}
  }
}

/** Browser metadata only. Never creates, moves or deletes a disk image.
 * Keeps the existing database/version/keys and the index revision-CAS implementation. */
export class StickerLibraryRepository {
  constructor(private readonly owner: string) {}
  open(): Promise<IDBDatabase> {
    return openStickerLibraryDb();
  }
  async readRoot(): Promise<FileSystemDirectoryHandle | null> {
    const db = await this.open();
    return new Promise<FileSystemDirectoryHandle | null>((resolve, reject) => {
      const tx = db.transaction("handles", "readonly"), request = tx.objectStore("handles").get("root");
      tx.oncomplete = () => resolve((request.result as FileSystemDirectoryHandle) || null);
      tx.onerror = tx.onabort = () => reject(new Error("图库根句柄读取失败，未改用其他图库"));
    });
  }
  async saveRoot(handle: FileSystemDirectoryHandle): Promise<void> {
    const db = await this.open();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("handles", "readwrite");
      tx.objectStore("handles").put(handle, "root");
      tx.oncomplete = () => resolve();
      tx.onerror = tx.onabort = () => reject(new Error("目录句柄保存未确认"));
    });
    if (typeof chrome !== "undefined" && chrome.storage?.local) await chrome.storage.local.set({ [STICKER_ROOT_REVISION_KEY]: crypto.randomUUID() });
  }
  async load(root: FileSystemDirectoryHandle, source: StickerDirectoryNode, signal: AbortSignal): Promise<LibraryIndex> {
    signal.throwIfAborted();
    const db = await this.open();
    signal.throwIfAborted();
    const layout = await readFolderLayout(db, root);
    signal.throwIfAborted();
    let index = await loadLibraryIndex(db, root, projectFolderTree(source, layout), this.owner);
    signal.throwIfAborted();
    index = await reconcileLibraryIndex(db, index, source, this.owner, signal);
    signal.throwIfAborted();
    return index;
  }
  async find(root: FileSystemDirectoryHandle): Promise<LibraryIndex | null> {
    const db = await this.open();
    return findLibraryIndex(db, root);
  }
  async save(next: LibraryIndex): Promise<LibraryIndex> {
    const db = await this.open();
    return saveLibraryIndex(db, next, this.owner);
  }
  /** Only after the caller has confirmed successful physical removal. No delete retry. */
  async forgetDeletedImage(root: FileSystemDirectoryHandle, expectedIndexId: string, imageId: string): Promise<void> {
    const db = await this.open();
    const latest = await findLibraryIndex(db, root);
    if (!latest || latest.id !== expectedIndexId) throw new Error("图库索引已变化");
    const next = cloneLibraryIndex(latest);
    next.images = next.images.filter(image => image.id !== imageId);
    await saveLibraryIndex(db, next, this.owner);
  }
}
