export const BACKGROUND_DB_NAME = "leaf-newtab-backgrounds";
export const BACKGROUND_DB_VERSION = 1;
export const BACKGROUND_CURRENT_KEY = "current-background";

export function openBackgroundDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not supported in this environment"));
      return;
    }
    const request = indexedDB.open(BACKGROUND_DB_NAME, BACKGROUND_DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("files")) {
        db.createObjectStore("files");
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function backgroundDbPut(value: any, key: string = BACKGROUND_CURRENT_KEY): Promise<void> {
  const db = await openBackgroundDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("files", "readwrite");
    tx.objectStore("files").put(value, key);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
    tx.onabort = tx.onerror;
  });
}

export async function openLegacyBackgroundDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB is not supported"));
      return;
    }
    const request = indexedDB.open("my-newtab-background", 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains("files")) {
        db.createObjectStore("files");
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function legacyBackgroundDbGet<T = any>(key: string = "hero"): Promise<T | null> {
  try {
    const db = await openLegacyBackgroundDb();
    return new Promise((resolve) => {
      const tx = db.transaction("files", "readonly");
      const request = tx.objectStore("files").get(key);
      request.onsuccess = () => {
        db.close();
        resolve((request.result as T) || null);
      };
      request.onerror = () => {
        db.close();
        resolve(null);
      };
      tx.oncomplete = () => db.close();
    });
  } catch {
    return null;
  }
}

export async function backgroundDbGet<T = any>(key: string = BACKGROUND_CURRENT_KEY): Promise<T | null> {
  try {
    const db = await openBackgroundDb();
    const result = await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction("files", "readonly");
      const request = tx.objectStore("files").get(key);
      request.onsuccess = () => resolve((request.result as T) || null);
      tx.oncomplete = () => db.close();
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
    if (result) return result;
  } catch {
    // ignore primary db error and fallback
  }

  const legacyVal = await legacyBackgroundDbGet<T>(key);
  if (legacyVal) return legacyVal;
  if (key === BACKGROUND_CURRENT_KEY) {
    return legacyBackgroundDbGet<T>("hero");
  }
  return null;
}

export async function backgroundDbClear(key: string = BACKGROUND_CURRENT_KEY): Promise<void> {
  const db = await openBackgroundDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction("files", "readwrite");
    tx.objectStore("files").delete(key);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
    tx.onabort = tx.onerror;
  });
}
