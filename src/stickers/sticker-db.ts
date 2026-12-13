/**
 * Native IndexedDB Storage Engine for Stickers (tab-project)
 * 零本地文件夹依赖、零开屏常驻消耗、图片冷存储在浏览器沙箱 IndexedDB
 */

declare const chrome: any;
function changed(owner: string) {
  try { void chrome.storage.local.set({ stickerLibraryIndexRevision: `${owner}:${crypto.randomUUID()}` }).catch(() => {}); } catch {}
}

export interface StickerRecord {
  id: string;
  name: string;
  group: string;
  mimeType: string;
  blob: Blob;
  size: number;
  createdAt: number;
  /** Verified cloud original identity; local imports receive a new id instead of replacing bytes. */
  syncHash?: string;
}

export interface StickerMetadata {
  id: string;
  name: string;
  group: string;
  mimeType: string;
  size: number;
  sizeText: string;
  createdAt: number;
  url?: string;
}

export interface StickerGroupRecord {
  name: string;
  order: number;
  createdAt: number;
}

const DB_NAME = "tab_project_stickers_v2";
const DB_VERSION = 1;

let dbInstance: IDBDatabase | null = null;

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export async function getStickerDb(): Promise<IDBDatabase> {
  if (dbInstance) return dbInstance;
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (e) => {
      const db = request.result;
      if (!db.objectStoreNames.contains("stickers")) {
        const stickerStore = db.createObjectStore("stickers", { keyPath: "id" });
        stickerStore.createIndex("group", "group", { unique: false });
        stickerStore.createIndex("createdAt", "createdAt", { unique: false });
      }
      if (!db.objectStoreNames.contains("groups")) {
        const groupStore = db.createObjectStore("groups", { keyPath: "name" });
        groupStore.createIndex("order", "order", { unique: false });
      }
    };
    request.onsuccess = () => {
      dbInstance = request.result;
      dbInstance.onversionchange = () => {
        dbInstance?.close();
        dbInstance = null;
      };
      resolve(dbInstance);
    };
    request.onerror = () => reject(request.error);
  });
}

/** 获取所有分组，至少保证包含“默认”分组 */
export async function getStickerGroups(): Promise<string[]> {
  const db = await getStickerDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("groups", "readonly");
    const store = tx.objectStore("groups");
    const req = store.getAll();
    req.onsuccess = () => {
      const list = (req.result as StickerGroupRecord[] || [])
        .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, "zh-CN"))
        .map((g) => g.name);
      if (!list.includes("默认")) {
        list.unshift("默认");
      }
      resolve(list);
    };
    req.onerror = () => reject(req.error);
  });
}

/** 创建新分组 */
export async function createStickerGroup(name: string, owner = "external"): Promise<void> {
  const trimmed = name.trim();
  if (!trimmed) return;
  const db = await getStickerDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("groups", "readwrite");
    const store = tx.objectStore("groups");
    store.add({
      name: trimmed,
      order: Date.now(),
      createdAt: Date.now()
    });
    tx.oncomplete = () => { changed(owner); resolve(); };
    tx.onerror = tx.onabort = () => reject(tx.error || new Error("分类创建未完成"));
  });
}

/** 删除分组（含子文件夹），并将下属表情转移到上一级或“默认”分组 */
export async function deleteStickerGroup(groupName: string, owner = "external"): Promise<void> {
  if (groupName === "默认") return;
  const db = await getStickerDb();
  const prefix = `${groupName}/`;
  const parentPath = groupName.includes("/") ? groupName.slice(0, groupName.lastIndexOf("/")) : "";
  const fallbackGroup = parentPath || "默认";
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["groups", "stickers"], "readwrite");
    const groupStore = tx.objectStore("groups");
    const stickerStore = tx.objectStore("stickers");
    let failure: Error | undefined;
    const allGroupsReq = groupStore.getAll();
    allGroupsReq.onsuccess = () => {
      const records = (allGroupsReq.result as StickerGroupRecord[]) || [];
      const toDelete = records.filter(g => g.name === groupName || g.name.startsWith(prefix));
      if (!toDelete.length) {
        failure = new Error("文件夹已被其他页面修改，请重新打开模块核对。"); tx.abort(); return;
      }
      const deletedSet = new Set(toDelete.map(g => g.name));
      for (const rec of toDelete) {
        groupStore.delete(rec.name);
      }
      const request = stickerStore.openCursor();
      request.onsuccess = () => {
        const cursor = request.result;
        if (!cursor) return;
        const row = cursor.value as StickerRecord;
        if (deletedSet.has(row.group)) {
          cursor.update({ ...row, group: fallbackGroup });
        }
        cursor.continue();
      };
    };
    tx.oncomplete = () => { changed(owner); resolve(); };
    tx.onerror = tx.onabort = () => reject(failure || tx.error || new Error("文件夹删除未完成"));
  });
}

/** Rename a sandbox folder (and any nested subfolders/stickers) atomically; never merge names implicitly. */
export async function renameStickerGroup(oldName: string, newName: string, owner = "external"): Promise<void> {
  const leaf = newName.trim();
  if (oldName === "默认" || !leaf || leaf === "默认" || leaf.includes("/") || leaf.includes("\\")) {
    throw new Error("默认文件夹不能重命名或覆盖，且名称不能包含路径分隔符");
  }
  const parentPath = oldName.includes("/") ? oldName.slice(0, oldName.lastIndexOf("/")) : "";
  const targetPath = parentPath ? `${parentPath}/${leaf}` : leaf;
  if (oldName === targetPath) return;
  const db = await getStickerDb();
  const oldPrefix = `${oldName}/`;
  const targetPrefix = `${targetPath}/`;
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["groups", "stickers"], "readwrite");
    const groups = tx.objectStore("groups"), stickers = tx.objectStore("stickers");
    const existing = groups.getAll(), destination = stickers.index("group").count(targetPath);
    let failure: Error | undefined;
    let ready = 0;
    const proceed = () => {
      if (++ready !== 2) return;
      const records = existing.result as StickerGroupRecord[];
      const original = records.find(group => group.name === oldName);
      if (!original || records.some(group => group.name === targetPath || group.name.startsWith(targetPrefix)) || destination.result) {
        failure = new Error("文件夹已不存在或同级已有同名文件夹，请重新打开模块核对。"); tx.abort(); return;
      }
      const affected = records.filter(g => g.name === oldName || g.name.startsWith(oldPrefix));
      for (const rec of affected) {
        const nextPath = rec.name === oldName ? targetPath : `${targetPrefix}${rec.name.slice(oldPrefix.length)}`;
        groups.delete(rec.name);
        groups.add({ ...rec, name: nextPath });
      }
      const cursor = stickers.openCursor();
      cursor.onsuccess = () => {
        const current = cursor.result;
        if (!current) return;
        const row = current.value as StickerRecord;
        if (row.group === oldName) {
          current.update({ ...row, group: targetPath });
        } else if (row.group.startsWith(oldPrefix)) {
          current.update({ ...row, group: `${targetPrefix}${row.group.slice(oldPrefix.length)}` });
        }
        current.continue();
      };
    };
    existing.onsuccess = destination.onsuccess = proceed;
    tx.oncomplete = () => { changed(owner); resolve(); };
    tx.onerror = tx.onabort = () => reject(failure || tx.error || new Error("文件夹重命名未完成"));
  });
}

/** Persist a complete same-level order, rejecting stale membership. */
export async function reorderStickerGroups(paths: string[], owner = "external", parentPath = ""): Promise<void> {
  const db = await getStickerDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("groups", "readwrite"), store = tx.objectStore("groups");
    let failure: Error | undefined;
    const request = store.getAll();
    request.onsuccess = () => {
      const records = request.result as StickerGroupRecord[];
      const siblings = records
        .map(g => g.name)
        .filter(name => {
          const parent = name.includes("/") ? name.slice(0, name.lastIndexOf("/")) : "";
          return parent === parentPath;
        });
      const names = new Set(parentPath === "" ? ["默认", ...siblings] : siblings);
      if (paths.length !== names.size || new Set(paths).size !== names.size || paths.some(path => !names.has(path))) {
        failure = new Error("文件夹列表已变化，请重新打开模块后再排序。"); tx.abort(); return;
      }
      paths.forEach((name, order) => store.put({ ...(records.find(group => group.name === name) || { createdAt: Date.now() }), name, order }));
    };
    tx.oncomplete = () => { changed(owner); resolve(); };
    tx.onerror = tx.onabort = () => reject(failure || tx.error || new Error("排序保存未完成"));
  });
}

/** 添加表情包（支持 File / Blob） */
export async function saveSticker(file: File | Blob, name: string, group = "默认", owner = "external"): Promise<StickerMetadata> {
  const db = await getStickerDb();
  const id = `stk_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const mimeType = file.type || "image/png";
  const size = file.size;
  const record: StickerRecord = {
    id,
    name: name || `表情_${Date.now().toString().slice(-4)}`,
    group: group || "默认",
    mimeType,
    blob: file,
    size,
    createdAt: Date.now()
  };

  return new Promise((resolve, reject) => {
    const tx = db.transaction("stickers", "readwrite");
    const store = tx.objectStore("stickers");
    store.put(record);
    tx.oncomplete = () => {
      changed(owner);
      resolve({
        id: record.id,
        name: record.name,
        group: record.group,
        mimeType: record.mimeType,
        size: record.size,
        sizeText: formatBytes(record.size),
        createdAt: record.createdAt
      });
    };
    tx.onerror = () => reject(tx.error);
  });
}

/** 获取指定分组的表情包列表（默认不携带 Blob URL，由展示层按需生成） */
export async function listStickersByGroup(group?: string): Promise<StickerRecord[]> {
  const db = await getStickerDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("stickers", "readonly");
    const store = tx.objectStore("stickers");
    let req: IDBRequest<StickerRecord[]>;
    if (group && group !== "全部") {
      const idx = store.index("group");
      req = idx.getAll(group);
    } else {
      req = store.getAll();
    }
    req.onsuccess = () => {
      const list = req.result || [];
      // 按创建时间倒序排
      list.sort((a, b) => b.createdAt - a.createdAt);
      resolve(list);
    };
    req.onerror = () => reject(req.error);
  });
}

/** Fetch only one original for explicit preview/copy, never from a thumbnail URL. */
export async function getStickerRecord(id: string): Promise<StickerRecord | undefined> {
  const db = await getStickerDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("stickers", "readonly"), request = tx.objectStore("stickers").get(id);
    tx.oncomplete = () => resolve(request.result);
    tx.onerror = tx.onabort = () => reject(tx.error || new Error("图片读取失败"));
  });
}

/** Read visible sandbox rows only. The existing createdAt index needs no schema upgrade. */
export async function readStickerPage(group: string | undefined, offset: number, limit: number): Promise<StickerRecord[]> {
  if (limit <= 0) return [];
  const db = await getStickerDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("stickers", "readonly");
    const request = tx.objectStore("stickers").index("createdAt").openCursor(null, "prev");
    const rows: StickerRecord[] = [];
    let skip = Math.max(0, offset);
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor || rows.length >= limit) return;
      const row = cursor.value as StickerRecord;
      if (group === undefined || row.group === group) {
        if (skip) skip--; else rows.push(row);
      }
      if (rows.length < limit) cursor.continue();
    };
    tx.oncomplete = () => resolve(rows);
    tx.onerror = tx.onabort = () => reject(tx.error || new Error("图片分页读取失败"));
  });
}

/** Recursively search sandbox stickers within groupPrefix (or all groups when empty). */
export async function searchStickerPage(
  groupPrefix: string,
  query: string,
  offset: number,
  limit: number
): Promise<{ rows: StickerRecord[]; total: number }> {
  const q = String(query || "").trim().toLowerCase();
  if (!q || limit <= 0) return { rows: [], total: 0 };
  const prefix = groupPrefix ? `${groupPrefix}/` : "";
  const db = await getStickerDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("stickers", "readonly");
    const request = tx.objectStore("stickers").index("createdAt").openCursor(null, "prev");
    const rows: StickerRecord[] = [];
    let total = 0;
    const start = Math.max(0, offset);
    const end = start + limit;
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;
      const row = cursor.value as StickerRecord;
      const inScope = !groupPrefix || row.group === groupPrefix || row.group.startsWith(prefix);
      if (inScope) {
        const nameMatch = (row.name || "").toLowerCase().includes(q);
        const groupMatch = (row.group || "").toLowerCase().includes(q);
        if (nameMatch || groupMatch) {
          if (total >= start && total < end) rows.push(row);
          total++;
        }
      }
      cursor.continue();
    };
    tx.oncomplete = () => resolve({ rows, total });
    tx.onerror = tx.onabort = () => reject(tx.error || new Error("图片搜索失败"));
  });
}

/** 删除单个表情包 */
export async function deleteStickerRecord(id: string, owner = "external"): Promise<void> {
  const db = await getStickerDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("stickers", "readwrite");
    const store = tx.objectStore("stickers");
    store.delete(id);
    tx.oncomplete = () => { changed(owner); resolve(); };
    tx.onerror = () => reject(tx.error);
  });
}

/** 重命名单个表情包文件（不改文件字节内容） */
export async function renameStickerRecord(id: string, newName: string, owner = "external"): Promise<void> {
  const trimmed = String(newName || "").trim();
  if (!trimmed || trimmed.length > 120 || /[<>:"/\\|?*\u0000-\u001f]/.test(trimmed) || trimmed === "." || trimmed === "..") {
    throw new Error("文件名无效，不能包含路径分隔符或特殊字符。");
  }
  const db = await getStickerDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("stickers", "readwrite");
    const store = tx.objectStore("stickers");
    let failure: Error | undefined;
    const req = store.get(id);
    req.onsuccess = () => {
      const existing = req.result as StickerRecord | undefined;
      if (!existing) {
        failure = new Error("文件已不存在，请刷新后重试。");
        tx.abort();
        return;
      }
      store.put({ ...existing, name: trimmed });
    };
    tx.oncomplete = () => { changed(owner); resolve(); };
    tx.onerror = tx.onabort = () => reject(failure || tx.error || new Error("文件重命名未完成"));
  });
}

/** 移动单个表情包到指定文件夹 */
export async function moveStickerRecord(id: string, targetGroup: string, owner = "external"): Promise<void> {
  const group = String(targetGroup || "").trim() || "默认";
  const db = await getStickerDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(["groups", "stickers"], "readwrite");
    const groupsStore = tx.objectStore("groups");
    const stickersStore = tx.objectStore("stickers");
    let failure: Error | undefined;
    const groupCheck = group === "默认" ? null : groupsStore.get(group);
    const stickerReq = stickersStore.get(id);
    let ready = groupCheck ? 0 : 1;
    const proceed = () => {
      if (++ready !== 2) return;
      const existing = stickerReq.result as StickerRecord | undefined;
      if (!existing) {
        failure = new Error("文件已不存在，请刷新后重试。");
        tx.abort();
        return;
      }
      if (groupCheck && !groupCheck.result) {
        failure = new Error("目标文件夹已不存在，请刷新后重试。");
        tx.abort();
        return;
      }
      stickersStore.put({ ...existing, group });
    };
    if (groupCheck) groupCheck.onsuccess = proceed;
    stickerReq.onsuccess = proceed;
    tx.oncomplete = () => { changed(owner); resolve(); };
    tx.onerror = tx.onabort = () => reject(failure || tx.error || new Error("文件移动未完成"));
  });
}

/** 获取表情包总数量与各分组数量统计 */
export async function getStickersCountSummary(): Promise<{ total: number; groupCounts: Record<string, number> }> {
  const db = await getStickerDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("stickers", "readonly");
    const store = tx.objectStore("stickers");
    const counts: Record<string, number> = Object.create(null);
    const totalRequest = store.count(), groups = store.index("group");
    const request = groups.openKeyCursor(null, "nextunique");
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;
      const name = String(cursor.key), count = groups.count(cursor.key);
      count.onsuccess = () => { counts[name] = count.result; };
      cursor.continue();
    };
    tx.oncomplete = () => resolve({ total: totalRequest.result, groupCounts: counts });
    tx.onerror = tx.onabort = () => reject(tx.error || new Error("图片统计读取失败"));
  });
}
