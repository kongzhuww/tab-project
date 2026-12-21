import { canonicalJson, isStarGroupBackupKey, projectStarGroups } from '../services/sync-schema';
import { SYNC_WHITELIST_KEYS } from "../services/sync.service";
import { runWebDavAutoSync, type AutoSyncResult } from "../services/webdav-auto-sync";
import { AUTO_INTERVAL_MINUTES_KEY, autoSyncEnabled, getAutoSyncIntervalMinutes } from "../services/webdav-baseline";
import { WALLPAPER_BLOB_SYNC_ENABLED_KEY } from "../services/webdav-blobs";
import { IMAGE_LIBRARY_ENABLED_KEY, IMAGE_LIBRARY_VIEW_KEY } from '../services/image-library-sync';
import { workspaceRuntime } from "../core/workspace-runtime";

declare const chrome: any;

export const WEBDAV_PERIODIC_ALARM = "webdav-periodic-sync";
export const WEBDAV_DEBOUNCE_ALARM = "webdav-debounced-sync";
const CONFLICT_NOTIFY_KEY = "webdavLastNotifiedConflictV1";
const DEBOUNCE_MS = 20_000;

const WHITELIST_SET = new Set<string>(SYNC_WHITELIST_KEYS);
const SYNC_PREFIXES = [
  "ghLocalStarGroupsV1:",
  "ghSidebarTileOrderV1:",
  "ghFolderRepoOrderV1:",
  "ghFolderSizesV1:",
  "todoist_reminder_v2:"
];

let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let initialized = false;
let syncInFlight = false;
let suppressUntil = 0;

export function isSyncableStorageKey(key: string): boolean {
  if (!key || isStarGroupBackupKey(key)) return false;
  if ([WALLPAPER_BLOB_SYNC_ENABLED_KEY, IMAGE_LIBRARY_ENABLED_KEY, IMAGE_LIBRARY_VIEW_KEY, 'stickerLibraryIndexRevision', 'stickerRootHandleRevision'].includes(key)) return true;
  if (WHITELIST_SET.has(key)) return true;
  return SYNC_PREFIXES.some((prefix) => key.startsWith(prefix));
}

export function isPortableChange(key: string, change: { oldValue?: unknown; newValue?: unknown }): boolean {
  if (!isSyncableStorageKey(key)) return false;
  if (key !== 'ghLocalStarGroupsV1' && !key.startsWith('ghLocalStarGroupsV1:')) return true;
  const project = (value: unknown) => projectStarGroups(key === 'ghLocalStarGroupsV1' ? value : { [key]: value });
  return canonicalJson(project(change.oldValue)) !== canonicalJson(project(change.newValue));
}

async function notifyConflictOnce(message: string): Promise<void> {
  if (typeof chrome === "undefined" || !chrome.notifications?.create) return;
  try {
    const now = Date.now();
    const session = chrome.storage?.session;
    if (session?.get && session?.set) {
      const prev = (await session.get(CONFLICT_NOTIFY_KEY))[CONFLICT_NOTIFY_KEY];
      if (prev && prev.message === message && now - Number(prev.at || 0) < 6 * 3600_000) {
        return;
      }
      await session.set({ [CONFLICT_NOTIFY_KEY]: { message, at: now } });
    }
    await chrome.notifications.create("webdav-auto-sync-conflict", {
      type: "basic",
      iconUrl: "assets/icon-128.png",
      title: "WebDAV 自动同步已暂停",
      message: message || "检测到多端冲突，请在设置 → 同步中确认。"
    });
  } catch {}
}

export async function triggerWebDavBackgroundSync(reason: "startup" | "alarm" | "debounce"): Promise<AutoSyncResult> {
  if (debounceTimer !== null) {
    clearTimeout(debounceTimer);
    debounceTimer = null;
  }
  if (typeof chrome !== "undefined" && chrome.alarms?.clear) {
    try { await chrome.alarms.clear(WEBDAV_DEBOUNCE_ALARM); } catch {}
  }

  syncInFlight = true;
  suppressUntil = Date.now() + 5000;
  try {
    const res = await runWebDavAutoSync({ force: true, managed: true });
    await workspaceRuntime.recordSyncSummary({
      status: res.status,
      at: Date.now(),
      reason,
      message: res.message
    });
    if (res.status === "conflict" && res.message) {
      await notifyConflictOnce(res.message);
    }
    return res;
  } catch {
    await workspaceRuntime.recordSyncSummary({
      status: "error",
      at: Date.now(),
      reason,
      message: "后台同步执行异常"
    });
    return { status: "error", message: "后台同步执行异常" };
  } finally {
    syncInFlight = false;
    suppressUntil = Date.now() + 2000;
  }
}

export function scheduleDebouncedBackgroundSync(): void {
  if (debounceTimer !== null) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    void triggerWebDavBackgroundSync("debounce");
  }, DEBOUNCE_MS);
  if (typeof chrome !== "undefined" && chrome.alarms?.create) {
    try {
      // MV3 safety backup alarm in case the worker suspends before setTimeout fires.
      chrome.alarms.create(WEBDAV_DEBOUNCE_ALARM, { delayInMinutes: 0.5 });
    } catch {}
  }
}

async function syncPeriodicAlarm(forceRecreate = false): Promise<void> {
  if (!chrome.alarms) return;
  const periodInMinutes = await getAutoSyncIntervalMinutes().catch(() => 30);
  chrome.alarms.get(WEBDAV_PERIODIC_ALARM, (alarm: any) => {
    if (forceRecreate || !alarm || alarm.periodInMinutes !== periodInMinutes) {
      chrome.alarms.create(WEBDAV_PERIODIC_ALARM, { periodInMinutes, delayInMinutes: forceRecreate ? periodInMinutes : 2 });
    }
  });
}

export function initWebDavBackgroundSync(): void {
  if (initialized || typeof chrome === "undefined") return;
  initialized = true;

  if (chrome.alarms) {
    void syncPeriodicAlarm();
    chrome.alarms.onAlarm?.addListener?.((alarm: any) => {
      if (alarm?.name === WEBDAV_PERIODIC_ALARM) {
        void triggerWebDavBackgroundSync("alarm");
      } else if (alarm?.name === WEBDAV_DEBOUNCE_ALARM) {
        void triggerWebDavBackgroundSync("debounce");
      }
    });
  }

  chrome.storage?.onChanged?.addListener?.((changes: Record<string, unknown>, area: string) => {
    if (area !== "local") return;
    if (Object.hasOwn(changes || {}, AUTO_INTERVAL_MINUTES_KEY)) {
      void syncPeriodicAlarm(true);
    }
    if (syncInFlight || Date.now() < suppressUntil) return;
    const changedKeys = Object.keys(changes || {});
    if (!changedKeys.some(key => isPortableChange(key, changes[key] as { oldValue?: unknown; newValue?: unknown }))) return;
    void autoSyncEnabled().then((enabled) => {
      if (enabled) scheduleDebouncedBackgroundSync();
    }).catch(() => {});
  });
}
