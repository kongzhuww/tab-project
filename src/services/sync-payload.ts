import { DEVICE_ONLY_SYNC_KEYS, projectStarGroups } from './sync-schema';
import { isPageTransitionStyle } from '../core/page-transition-style';
import { validateImageLibrarySnapshot } from './image-library-schema';
import { validateOfficeDocuments } from '../office/schema';
import { validateFileReferences } from './file-references';
import { validateTrashRecords } from './trash-and-history';

/** Shared backup validation. Never truncate user data to fit a transport limit. */
export const SYNC_FORMAT_VERSION = 2;
export const MAX_SAFE_SYNC_PAYLOAD_BYTES = 58 * 1024;
/** Safe, value-free validation messages that may be shown to the user. */
export class SyncBackupError extends Error {}

// 只定义开关的值类型；是否允许同步仍由 sync-schema 的白名单决定。
export const BOOLEAN_SETTING_KEYS = [
  "experimentalHome", "showStartupAnimation", "pageTransitionEnabled",
  "showMotto", "showClock", "showSearch", "showWeather", "showSites", "showHomeGitHub", "allowSitesGithubOverlap",
  "showHomeNews", "showHomePlayer", "showHomeSiren", "showQuickSearchWallpaper", "showBili", "showTodo",
  "showLeftNavigation", "showNavBall", "showBookmarkPanel", "showBookmarkFoldersTop",
  "singleNewTab", "enableQuickSearch", "autoOpenSideDrawerOnAiNav", "showHomeMusicVisualizer", "dockAutoHide", "railAutoFold"
] as const;
const booleanKeys = new Set<string>(BOOLEAN_SETTING_KEYS);
const arrayKeys = new Set([
  "bottomOrder", "searchIgnoredBookmarkFolders", "biliFollowingGroupsV1", "biliSubCustomChannelsV1", "biliRadioSeriesV1",
  "gh_my_repo_groups_v2", "heroBackgroundHistory",
  "logicweaver_prompt_backpack_v1", "logicweaver_prompt_backpack_categories_v1",
  "logicweaver_saved_articles_v1", "logicweaver_saved_article_categories_v1",
  "lw-rss-channels-v1", "digitalEmployeesV1", "tab_project_installed_web_plugins_v1",
  "tab_project_search_slots", "logicweaver_installed_dock_modules", "officeDocumentsV1",
  "unifiedTrashV1", "fileReferencesV1"
]);
const objectKeys = new Set([
  "customShortcuts",
  "bottomMatrixSizes",
  "heroGridPlacements",
  "bookmarkFolderSizesV1", "byokProviderPrefsV1", "bookmarkBooksV1", "imageLibraryV1",
  "foTree", "ghRepoRemarksV1", "ghLocalStarGroupsV1",
  "googleCalendarSessionTokenV1",
  "gh_my_repo_groups_map_v2", "msFavoriteSongs",
  "logicweaver_dock_custom_order", "heroCustomMottoV1",
  "ghSidebarTileOrderV1", "ghFolderRepoOrderV1", "ghFolderSizesV1",
  "ghAiServiceConfigV1",
  "todoist_task_start_dates", "todoist_github_task_target_v1",
  "googleTodoistCalendarLinksV1", "todoist_reminder_v2"
]);

export function isRecord(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function isCredentialField(key: string): boolean {
  return /(?:token|password|passwd|secret|cookie|apikey|authorization|credentials?|signature|privatekey|secretkey|sessionid|jwt|bearer)$/.test(key.toLowerCase().replace(/[^a-z0-9]/g, ""));
}
function validateBackupString(value: string): void {
  if (!/^(?:https?|wss?):\/\//i.test(value.trim())) return;
  try { new URL(value.trim()); }
  catch { throw new SyncBackupError("备份包含无效链接，请先修正；没有删除或截断数据"); }
  // Trust the user: URL query params, authentication strings, or hash fragments
  // are user-owned preferences and will not block local or WebDAV backups.
}
function validateJson(value: unknown, depth = 0): void {
  if (depth > 40) throw new SyncBackupError("备份数据嵌套过深或存在循环引用");
  if (typeof value === "string") { validateBackupString(value); return; }
  if (value === null || typeof value === "boolean") return;
  if (typeof value === "number" && Number.isFinite(value)) return;
  if (Array.isArray(value)) {
    value.forEach((item) => validateJson(item, depth + 1));
    return;
  }
  if (isRecord(value)) {
    for (const [key, item] of Object.entries(value)) {
      if (["__proto__", "prototype", "constructor"].includes(key)) {
        throw new SyncBackupError("备份包含不安全的对象字段");
      }
      // Trust the user: do not block nested fields.
      validateJson(item, depth + 1);
    }
    return;
  }
  throw new SyncBackupError("备份包含无法完整保存为 JSON 的数据");
}

function validateSetting(key: string, value: unknown): void {
  const fail = (detail?: string) => { throw new SyncBackupError(`配置项 ${key} 格式无效${detail ? ` (${detail})` : ""}，操作已取消`); };
  if (key === "heroBackground") {
    if (typeof value !== "string" && !isRecord(value)) fail("非字符串或对象");
  } else if (key === "pageTransitionStyle") {
    if (!isPageTransitionStyle(value)) fail("页面切换动画风格无效");
  } else if (booleanKeys.has(key)) {
    if (typeof value !== "boolean") fail("非布尔值");
  } else if (arrayKeys.has(key)) {
    if (!Array.isArray(value)) fail("非数组");
  } else if (objectKeys.has(key)) {
    if (!isRecord(value)) fail("非对象");
  } else if (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean") {
    fail("非基本类型");
  }
  if (key === 'imageLibraryV1') validateImageLibrarySnapshot(value);
  if (key === 'officeDocumentsV1') validateOfficeDocuments(value);
  if (key === 'unifiedTrashV1') validateTrashRecords(value);
  if (key === 'fileReferencesV1') validateFileReferences(value);
  if (key === 'bookmarkBooksV1') {
    const books = value as Record<string, unknown>;
    if (!Array.isArray(books.bookIds) || !Array.isArray(books.bookPaths) || !isRecord(books.books) || !isRecord(books.notes) || !isRecord(books.images) || !isRecord(books.slots)) fail('书籍快照缺少完整数据');
    if (!(books.bookIds as unknown[]).every(id => typeof id === 'string') || !(books.bookPaths as unknown[]).every(path => typeof path === 'string') ||
      !Object.values(books.notes as object).every(note => typeof note === 'string') ||
      !Object.values(books.images as object).every(image => typeof image === 'string' && (image === '' || image.startsWith('data:image/'))) ||
      !Object.values(books.slots as object).every(slot => Number.isSafeInteger(slot) && Number(slot) >= 0)) fail('书籍素材格式无效');
    if (books.pageTitles !== undefined && (!isRecord(books.pageTitles) || !Object.values(books.pageTitles as object).every(title => typeof title === 'string'))) fail('书籍页标题格式无效');
    const portableIds = new Set<string>();
    for (const [id, raw] of Object.entries(books.books as object)) {
      const book = raw as Record<string, unknown>;
      if (!isRecord(book) || book.id !== id || typeof book.title !== 'string' || typeof book.path !== 'string' || !Number.isFinite(book.updatedAt) || !Array.isArray(book.items) ||
        !book.items.every(item => isRecord(item) && typeof item.id === 'string' && typeof item.title === 'string' && typeof item.url === 'string' && typeof item.note === 'string')) fail('书籍条目格式无效');
      for (const item of book.items as { id: string }[]) {
        if (!item.id.startsWith('sync-item:')) continue;
        if (portableIds.has(item.id)) fail('书籍条目标识重复');
        portableIds.add(item.id);
      }
    }
  }
  if (key === "customShortcuts"
    && isRecord(value)
    && !Object.values(value).every((item) => typeof item === "string" || typeof item === "number" || typeof item === "boolean")) {
    fail("字典属性值非基本类型");
  }
  if (key === "bookmarkFolderSizesV1"
    && isRecord(value)
    && !Object.values(value).every((item) => item === "large" || item === "small")) {
    fail("文件夹尺寸值必须为 large 或 small");
  }
  if (key === "byokProviderPrefsV1" && isRecord(value)) {
    for (const k of Object.keys(value)) {
      if (isCredentialField(k)) throw new SyncBackupError("AI 模型偏好配置中不允许包含密钥字段，操作已取消");
    }
    if (value.presetId !== undefined && typeof value.presetId !== "string") fail("presetId 非字符串");
    if (value.label !== undefined && typeof value.label !== "string") fail("label 非字符串");
    if (value.baseUrl !== undefined && typeof value.baseUrl !== "string") fail("baseUrl 非字符串");
    if (value.model !== undefined && typeof value.model !== "string") fail("model 非字符串");
    if (value.models !== undefined && (!Array.isArray(value.models) || !value.models.every((m) => typeof m === "string"))) {
      fail("models 必须为字符串数组");
    }
  }
  if (key === "tab_project_installed_web_plugins_v1" && Array.isArray(value)) {
    for (const entry of value) {
      if (!isRecord(entry) || !isRecord(entry.manifest)) fail("外部网页插件条目格式无效");
      const m = entry.manifest;
      if (typeof m.id !== "string" || !m.id.trim() || typeof m.name !== "string" || !m.name.trim() || typeof m.entry !== "string") {
        fail("外部网页插件缺少必要元数据");
      }
      try {
        const parsed = new URL(m.entry);
        const isLocal = parsed.protocol === "http:" && (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1");
        if (parsed.protocol !== "https:" && !isLocal) fail("外部网页插件入口仅支持 HTTPS 或 localhost");
      } catch {
        fail("外部网页插件入口 URL 无效");
      }
    }
  }
  validateJson(value);
}

export interface SyncPayloadResult {
  sanitized: Record<string, unknown>;
  count: number;
  byteLength: number;
}

export function selectSyncSettings(data: unknown, keys: readonly string[]): SyncPayloadResult {
  if (!isRecord(data)) throw new SyncBackupError("备份配置必须是对象，操作已取消");
  const selected: Record<string, unknown> = {};
  for (const key of keys) {
    if (DEVICE_ONLY_SYNC_KEYS.has(key) || !Object.hasOwn(data, key) || data[key] === undefined || data[key] === null) continue;
    try {
      validateJson(data[key]);
      // Validation may fill legacy defaults; never mutate the caller or an in-flight snapshot.
      const value = JSON.parse(JSON.stringify(data[key]));
      validateSetting(key, value);
      selected[key] = key === "ghLocalStarGroupsV1" ? projectStarGroups(value) : value;
    } catch (err) {
      // 如果本地或远端某单个历史配置项格式不合规（如残留的旧版本缓存或空字符串），跳过该脏字段，绝不因单个脏字段导致整个备份崩溃！
      if (["officeDocumentsV1", "unifiedTrashV1", "fileReferencesV1", "bookmarkBooksV1", "imageLibraryV1", "logicweaver_prompt_backpack_v1", "logicweaver_prompt_backpack_categories_v1", "logicweaver_saved_articles_v1", "logicweaver_saved_article_categories_v1", "lw-rss-channels-v1", "msFavoriteSongs", "digitalEmployeesV1", "tab_project_installed_web_plugins_v1"].includes(key)) {
        throw new SyncBackupError(`收藏或背包数据 ${key} 格式无效；未生成不完整的备份`);
      }
      console.warn(`[SyncPayload] 跳过格式不匹配的配置项 "${key}":`, err);
    }
  }
  // Detach the snapshot so later UI changes cannot change an in-flight backup.
  const json = JSON.stringify(selected);
  return {
    sanitized: JSON.parse(json) as Record<string, unknown>,
    count: Object.keys(selected).length,
    byteLength: new TextEncoder().encode(json).length
  };
}

export function parseSyncBackup(data: unknown, keys: readonly string[], options: { allowCredentials?: boolean } = {}) {
  if (typeof data === "string") {
    try { data = JSON.parse(data); } catch {}
  }
  if (!isRecord(data)) throw new SyncBackupError("云端备份格式无效，未写入本地数据");
  if (Object.hasOwn(data, "formatVersion") && data.formatVersion !== 1 && data.formatVersion !== SYNC_FORMAT_VERSION) {
    throw new SyncBackupError("不支持此备份版本，请先更新插件；未写入本地数据");
  }
  if ((data as any).credentialsIncluded === true && !options.allowCredentials) {
    throw new SyncBackupError("备份中包含凭据信息，拒绝恢复到普通配置；未写入本地数据");
  }
  // Legacy backups use the same whitelist; encrypted WebDAV restores explicitly opt in above.
  const rawSettings = (Object.hasOwn(data, "settings") && isRecord(data.settings)) ? data.settings : data;
  const result = selectSyncSettings(rawSettings, keys);
  if (!result.count) throw new SyncBackupError("云端备份中未包含有效的设置数据");
  return {
    ...result,
    clientDevice: ["Windows", "macOS", "PC"].includes(String(data.clientDevice)) ? String(data.clientDevice) : "其他设备"
  };
}
